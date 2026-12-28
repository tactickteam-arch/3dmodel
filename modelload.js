// How the pages get a product's 3D files: the light web or showroom file from the manifest, the iPhone's file, and a
// download that can't hang. One classic script (no import or export) so make_pages.mjs can put its text straight into
// each p/<id>.html head: the download then starts while the page is still being read, before any module has loaded.
// Everything else asks for it through window.s3dModel (loading this file again does nothing).
//
//   models/manifest.json (pipeline/scripts/make_web.mjs): { web: { <id>: [hash, bytes, src] }, show: { ... } }
//   a product in it opens models/web/<id>.<hash>.glb (product page, room view, headsets) or models/show/<id>.<hash>.glb
//   (showroom); a product not in it opens its full GLB, so a product added today works before its light files exist.
//   The iPhone's file is models/usdz/<name>.usdz?v=<hash> (the hash is written into the page by make_pages.mjs).
//   The hash is in the address, so a file is never stale: it is kept in Cache Storage for the next visit (at most 80
//   3D files and 40 iPhone files), and then opens with no round trip to the server.
//
// The download. The server is in Finland, 0.2 s away from India with 1 to 2 packets in 100 lost, so one connection
// gives anything from 40 KB/s to 1 MB/s, at random (28 Dec 2026: the same 7 MB file took 3 s, then 90 s):
//   - a file is fetched as several Range requests at once, one connection each. They bypass the browser's own cache:
//     Chrome lets only one request at a time write a file to it, so pieces of one file waited for each other;
//   - when a connection has finished its piece it takes over half of what the slowest piece still has to fetch, so one
//     crawling connection can't hold the file up;
//   - a connection that goes quiet (QUIET_MS), gives no answer (NO_ANSWER_MS) or drops to a crawl beside what the
//     others manage is dropped, and what its piece still needs is asked for again on a new one;
//   - a file wanted this moment (priority "high": the iPhone's file, at the tap) has the line to itself: the others stop
//     where they are, keep what they have, and carry on once it is in;
//   - a server that ignores Range sends the whole file as one answer, and that is used.
// load() gives the file as an ArrayBuffer (GLTFLoader.parse takes it), blobUrl() as a URL for <model-viewer> or Quick Look.
(function () {
  "use strict";
  if (window.s3dModel) return;
  var WHOLE = 500000, PIECE = 350000, CONNS = 4, SPLIT_MIN = 160 * 1024;
  var QUIET_MS = 3000, NO_ANSWER_MS = 8000, CRAWL = 60 * 1024, CRAWL_MS = 2000, RETRIES = 7;
  var HASHED = /^\/models\/(web|show)\/[^/]+\.[0-9a-f]{10}\.glb$|^\/models\/usdz\/[^/?]+\.usdz\?v=[0-9a-f]{10}$/;
  var USDZ = /\.usdz(\?|$)/;
  var log = [];
  var note = function (type, info) { log.push(Object.assign({ t: Math.round(performance.now()), type: type }, info)); };

  var manifestP = null, known = {}; // known: files this page was told about when it was made, so it needn't wait for the manifest
  function manifest() {
    if (!manifestP) {
      manifestP = fetch("/models/manifest.json").then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .catch(function () { return { web: {}, show: {} }; });
    }
    return manifestP;
  }
  var baseName = function (glb) { return String(glb).replace(/^.*\//, "").replace(/\.glb$/, ""); };
  // the address and size of a product's file of this kind, or its full GLB when the manifest has none for it
  function pick(m, kind, glb, v) {
    var e = m && m[kind] && m[kind][baseName(glb)];
    if (e) return { url: "/models/" + kind + "/" + baseName(glb) + "." + e[0] + ".glb", bytes: e[1], light: true };
    return { url: glb + "?v=" + (v || 7), bytes: 0, light: false };
  }
  function resolve(product, kind, v) {
    var k = known[kind + "/" + baseName(product.glb)];
    return k ? Promise.resolve(k) : manifest().then(function (m) { return pick(m, kind, product.glb, v); });
  }

  // ── Cache Storage: the finished files, by their hashed address ──
  var store = function (url) { return USDZ.test(url) ? ["s3d-usdz-v1", 40, "model/vnd.usdz+zip"] : ["s3d-models-v1", 80, "model/gltf-binary"]; };
  function cacheGet(url) {
    if (!HASHED.test(url) || !window.caches) return Promise.resolve(null);
    return caches.open(store(url)[0]).then(function (c) { return c.match(url); }).then(function (r) { return r ? r.arrayBuffer() : null; }).catch(function () { return null; });
  }
  function cachePut(url, buf) {
    if (!HASHED.test(url) || !window.caches) return;
    var s = store(url);
    caches.open(s[0]).then(function (c) {
      return c.put(url, new Response(buf.slice(0), { headers: { "Content-Type": s[2] } })).then(function () { return c.keys(); }).then(function (keys) {
        return Promise.all(keys.slice(0, Math.max(0, keys.length - s[1])).map(function (k) { return c.delete(k); }));
      });
    }).catch(function () {});
  }

  // ── who has the line ──
  var active = [], waiting = []; // downloads under way; pieces held back until the urgent file is in
  var urgent = function () { return active.some(function (d) { return d.opt.priority === "high"; }); };
  var wake = function () { var w = waiting; waiting = []; w.forEach(function (f) { f(); }); };
  function rush(opt) {
    opt.priority = "high";
    active.forEach(function (d) { if (d.opt.priority !== "high") d.hold(); });
    wake(); // (one that was itself held back; the rest wait again)
  }

  // ── one file, in pieces ──
  var NO_RANGE = new Error("the server ignores Range"), CHANGED = new Error("the file's size has changed");
  // Resolves to the file's bytes. bytes: its size, when known; without it the first piece's answer tells.
  function pieces(url, bytes, conns, opt, onProgress) {
    var total = bytes || 0, out = null, got = 0, segs = [], planned = 0, best = 0, over = false, live = [];
    return new Promise(function (resolve, reject) {
      var me = { opt: opt, hold: function () { live.slice().forEach(function (a) { a.held = true; a.abort(); }); } };
      active.push(me);
      if (opt.priority === "high") rush(opt);
      function leave() { active.splice(active.indexOf(me), 1); wake(); }
      function fail(err) { if (over) return; over = true; live.slice().forEach(function (a) { a.abort(); }); leave(); reject(err); }
      var gone = function () { fail(new Error("aborted")); };
      if (opt.signal) { if (opt.signal.aborted) return gone(); opt.signal.addEventListener("abort", gone, { once: true }); }
      function add(at, to) { var s = { at: at, to: to, tries: 0 }; segs.push(s); run(s); }
      // the pieces from `from` to the end
      function plan(from) {
        out = new Uint8Array(total);
        var left = total - from, n = total < WHOLE ? 1 : Math.max(1, Math.min(conns, Math.ceil(left / PIECE))), size = Math.ceil(left / n);
        planned = n + (from ? 1 : 0);
        for (var i = 0; i < n && left > 0; i++) add(from + i * size, Math.min(total, from + (i + 1) * size));
      }
      function run(seg) {
        ask(seg).then(function () {
          if (over) return;
          if (out && segs.every(function (s) { return s.at >= s.to; })) {
            over = true;
            if (opt.signal) opt.signal.removeEventListener("abort", gone);
            leave();
            return resolve({ buf: out.buffer, parts: planned });
          }
          // this connection is free: it takes over half of what the slowest piece still has to fetch
          var big = null;
          segs.forEach(function (s) { if (s !== seg && s.to - s.at > 2 * SPLIT_MIN && (!big || s.to - s.at > big.to - big.at)) big = s; });
          if (big) { var mid = big.at + Math.ceil((big.to - big.at) / 2), end = big.to; big.to = mid; add(mid, end); }
        }, fail);
      }
      // one Range request for what a piece still needs, asked again when it breaks or stalls
      function ask(seg) {
        if (opt.priority !== "high" && urgent()) return new Promise(function (ok) { waiting.push(ok); }).then(function () { return over ? undefined : ask(seg); });
        var ac = new AbortController(), begin = performance.now(), last = begin, answered = false, why = "", samples = [], asked = seg.to;
        live.push(ac);
        var timer = setInterval(function () {
          var now = performance.now();
          if (seg.tries >= RETRIES) return; // the last try is left alone
          if (now - last > (answered ? QUIET_MS : NO_ANSWER_MS)) { why = "quiet"; return ac.abort(); }
          if (!answered) return;
          samples.push([now, seg.at]);
          while (samples.length > 1 && now - samples[1][0] >= CRAWL_MS) samples.shift();
          var a = samples[0], rate = (seg.at - a[1]) * 1000 / Math.max(1, now - a[0]);
          if (now - a[0] < 750) return;
          best = Math.max(best, rate);
          // a crawl: slow in itself, and far below what this download has managed (a phone on a slow line is just slow)
          if (now - a[0] >= CRAWL_MS && rate < CRAWL && rate < best / 4 && seg.to - seg.at > 16384) { why = "crawl"; best /= 2; ac.abort(); }
        }, 250);
        var end = function () { clearInterval(timer); live.splice(live.indexOf(ac), 1); };
        var first = !out;
        return fetch(url, { headers: { Range: "bytes=" + seg.at + "-" + (seg.to - 1) }, signal: ac.signal, cache: "no-store", priority: opt.priority || "auto" }).then(function (r) {
          if (!r.ok) throw new Error("HTTP " + r.status);
          if (r.status !== 206) throw NO_RANGE;
          var size = +((/\/(\d+)$/.exec(r.headers.get("Content-Range") || "") || [])[1] || 0);
          if (first && !out) { if (!size) throw NO_RANGE; total = size; asked = seg.to = Math.min(seg.to, total); plan(seg.to); }
          else if (size && size !== total) throw CHANGED;
          answered = true; last = performance.now(); samples.push([last, seg.at]);
          var reader = r.body.getReader();
          var pump = function () {
            return reader.read().then(function (x) {
              if (x.done || over) return;
              last = performance.now();
              var v = x.value, room = seg.to - seg.at;
              if (v.length > room) v = v.subarray(0, room);
              out.set(v, seg.at); seg.at += v.length; got += v.length;
              if (onProgress) onProgress(got, total);
              if (seg.at < seg.to) return pump();
              // the rest of this piece went to another connection
              if (seg.to < asked) { reader.cancel().catch(function () {}); return; }
              // all of it: its end is read as well, so that the connection can be used for the next piece
              return Promise.race([reader.read().catch(function () {}), new Promise(function (ok) { setTimeout(ok, 150); })]);
            });
          };
          return pump();
        }).then(function () {
          end();
          if (!over && seg.at < seg.to) throw new TypeError("the transfer ended early");
        }).catch(function (err) {
          end();
          if (over || seg.at >= seg.to && out) return;
          if (ac.held) { note("held", { url: url, at: seg.at }); return ask(seg); }
          if (err === NO_RANGE || err === CHANGED || /HTTP 4/.test(String(err)) || seg.tries >= RETRIES) throw err;
          seg.tries++;
          note(why ? "stall" : "error", { url: url, at: seg.at, why: why || String(err).slice(0, 80), ms: Math.round(performance.now() - begin) });
          return new Promise(function (ok) { setTimeout(ok, why ? 0 : Math.min(3000, 250 * seg.tries * seg.tries)); }).then(function () { return over ? undefined : ask(seg); });
        });
      }
      if (total) plan(0); else add(0, PIECE);
    });
  }
  // the whole file as one answer, for a server that ignores Range
  function whole(url, opt, onProgress) {
    return fetch(url, { signal: opt.signal, cache: HASHED.test(url) ? "force-cache" : "default" }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.arrayBuffer();
    }).then(function (buf) { if (onProgress) onProgress(buf.byteLength, buf.byteLength); return { buf: buf, parts: 1 }; });
  }
  // a GLB says its own length in its header; a USDZ (a zip) begins with a file record and ends with the zip's end record
  function check(url, buf) {
    var v = new DataView(buf), n = buf.byteLength;
    var ok = USDZ.test(url) ? n > 60 && v.getUint32(0, true) === 0x04034b50 && v.getUint32(n - 22, true) === 0x06054b50
      : n >= 20 && v.getUint32(0, true) === 0x46546c67 && v.getUint32(8, true) === n;
    if (!ok) throw new Error("model file is incomplete");
  }
  function download(url, opt, onProgress) {
    var t0 = performance.now(), conns = opt.conns || (USDZ.test(url) ? 6 : CONNS);
    return pieces(url, opt.bytes, conns, opt, onProgress).catch(function (err) {
      if (err === NO_RANGE) { note("no-range", { url: url }); return whole(url, opt, onProgress); }
      if (err === CHANGED) { note("changed", { url: url }); return pieces(url, 0, conns, opt, onProgress); }
      throw err;
    }).then(function (r) {
      check(url, r.buf);
      note("done", { url: url, bytes: r.buf.byteLength, ms: Math.round(performance.now() - t0), parts: r.parts });
      return r.buf;
    });
  }

  // ── what the pages call ──
  var pending = new Map(); // address → { promise, keep, blob }
  // The file at url as an ArrayBuffer. keep: hold the bytes for the next asker (the product page does; the showroom
  // doesn't, it has many). bytes: its size, when known. priority: "low" for one fetched ahead of need, "high" for one
  // wanted this moment (also when it is already on its way).
  function load(url, opts) {
    opts = Object.assign({}, opts);
    var hit = pending.get(url);
    if (hit) {
      if (opts.priority === "high") rush(hit.opt);
      if (opts.onProgress) { hit.listeners.push(opts.onProgress); if (hit.last) opts.onProgress(hit.last[0], hit.last[1]); }
      return hit.promise.then(function (b) { return b.slice(0); });
    }
    var entry = { keep: opts.keep !== false, listeners: [], last: null, opt: opts };
    var tell = function (n, total) { entry.last = [n, total]; entry.listeners.forEach(function (f) { f(n, total); }); };
    if (opts.onProgress) entry.listeners.push(opts.onProgress);
    entry.promise = cacheGet(url).then(function (cached) {
      if (cached) { note("cached", { url: url, bytes: cached.byteLength }); tell(cached.byteLength, cached.byteLength); return cached; }
      return download(url, opts, tell).then(function (buf) { cachePut(url, buf); return buf; });
    });
    pending.set(url, entry);
    var settle = function () { if (!entry.keep || entry.failed) pending.delete(url); };
    entry.promise.then(settle, function () { entry.failed = true; pending.delete(url); });
    return entry.promise.then(function (b) { return b.slice(0); });
  }
  // the same file as a blob: address, for <model-viewer> or for Quick Look, made once and never let go
  function blobUrl(url, opts) {
    var hit = pending.get(url);
    if (hit && hit.blob) {
      if (opts && opts.priority === "high") rush(hit.opt);
      if (opts && opts.onProgress) { hit.listeners.push(opts.onProgress); if (hit.last) opts.onProgress(hit.last[0], hit.last[1]); }
      return hit.blob;
    }
    var p = load(url, Object.assign({ keep: true }, opts)).then(function (buf) { return URL.createObjectURL(new Blob([buf], { type: store(url)[2] })); });
    var e = pending.get(url);
    if (e) e.blob = p;
    return p;
  }
  // starts a download now, for whoever asks for it later (a page made for one product knows its light file already)
  function early(url, bytes) {
    var m = /^\/models\/(web|show)\/(.+)\.[0-9a-f]{10}\.glb$/.exec(url);
    if (m) known[m[1] + "/" + m[2]] = { url: url, bytes: bytes, light: true };
    if (/[?&]model=full(&|$)/.test(location.search)) return; // ?model=full asks for the full GLB (to compare)
    blobUrl(url, { bytes: bytes }).catch(function () {});
  }
  // the meshopt decoder for <model-viewer> (it loads the script itself, and only when a file needs it)
  function useDecoder(ModelViewerElement) {
    var C = ModelViewerElement || (window.customElements && customElements.get("model-viewer"));
    if (C && !C.meshoptDecoderLocation) C.meshoptDecoderLocation = "/vendor/meshopt_decoder.js";
  }

  window.s3dModel = { manifest: manifest, pick: pick, resolve: resolve, load: load, blobUrl: blobUrl, early: early, useDecoder: useDecoder, log: log, HASHED: HASHED };
  // asked for ahead of need, unless this page was made for one product and already knows its file
  setTimeout(function () { for (var k in known) return; manifest(); }, 0);
})();
