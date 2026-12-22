// How the pages get a product's 3D file: the light web or showroom file from the manifest, and a download that
// can't hang. One classic script (no import or export) so make_pages.mjs can put its text straight into each
// p/<id>.html head: the download then starts while the page is still being read, before any module has loaded.
// Everything else asks for it through window.s3dModel (loading this file again does nothing).
//
//   models/manifest.json (pipeline/scripts/make_web.mjs): { web: { <id>: [hash, bytes, src] }, show: { ... } }
//   a product in it opens models/web/<id>.<hash>.glb (product page, room view, headsets) or models/show/<id>.<hash>.glb
//   (showroom); a product not in it opens its full GLB, so a product added today works before its light files exist.
//   The hash is in the name, so a file is never stale: it is fetched with the browser's cache preferred, and kept
//   in Cache Storage (at most KEEP files) for the next visit, with no round trip to the server.
//
// The download (the server this runs against answers slowly, 0.8 to 2 s before the first byte, and some transfers
// send about 1.4 MB at full speed and then crawl at 20 KB/s):
//   - a file over SPLIT bytes is fetched as 2 or 3 parallel Range requests, one connection each, so no connection
//     carries more than a fast first part;
//   - any transfer that runs under STALL_RATE for STALL_MS (or gives no answer for NO_ANSWER_MS) is dropped and the
//     rest asked for again with a Range request, on a new connection;
//   - a server that ignores Range sends the whole file as one answer, and that is used;
//   - after RETRIES drops the last try is left to run to the end.
// load() gives the file as an ArrayBuffer (GLTFLoader.parse takes it), blobUrl() as a URL for <model-viewer>.
(function () {
  "use strict";
  if (window.s3dModel) return;
  var SPLIT = 1000000, PART = 650000, MAX_PARTS = 3;
  var STALL_RATE = 60 * 1024, STALL_MS = 2000, NO_ANSWER_MS = 8000, RETRIES = 5;
  var CACHE = "s3d-models-v1", KEEP = 80;
  var HASHED = /^\/models\/(web|show)\/[^/]+\.[0-9a-f]{10}\.glb$/;
  var log = [];
  var note = function (type, info) { log.push(Object.assign({ t: Math.round(performance.now()), type: type }, info)); };

  var manifestP = null;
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
  function resolve(product, kind, v) { return manifest().then(function (m) { return pick(m, kind, product.glb, v); }); }

  // ── Cache Storage: the finished files, by their hashed address ──
  function cacheGet(url) {
    if (!HASHED.test(url) || !window.caches) return Promise.resolve(null);
    return caches.open(CACHE).then(function (c) { return c.match(url); }).then(function (r) { return r ? r.arrayBuffer() : null; }).catch(function () { return null; });
  }
  function cachePut(url, buf) {
    if (!HASHED.test(url) || !window.caches) return;
    caches.open(CACHE).then(function (c) {
      return c.put(url, new Response(buf.slice(0), { headers: { "Content-Type": "model/gltf-binary" } })).then(function () { return c.keys(); }).then(function (keys) {
        return Promise.all(keys.slice(0, Math.max(0, keys.length - KEEP)).map(function (k) { return c.delete(k); }));
      });
    }).catch(function () {});
  }

  // ── one range of the file, with the stall watch ──
  // Bytes [from, to) (to == null: to the end) as { chunks, length }. A transfer that stalls is dropped and the rest
  // asked for with a Range request, so what has arrived is kept.
  var NO_RANGE = new Error("the server ignores Range");
  function part(url, from, to, ctx) {
    var chunks = [], got = 0, attempt = 0;
    function once() {
      var sig = ctx.signal;
      if (sig && sig.aborted) return Promise.reject(new Error("aborted"));
      var ac = new AbortController();
      var drop = function () { ac.abort(); };
      if (sig) sig.addEventListener("abort", drop, { once: true });
      var begin = performance.now(), body = 0, stalled = false, samples = [];
      var last = attempt >= RETRIES; // the last try is left alone
      var start = from + got, ranged = start > 0 || to != null;
      var headers = ranged ? { Range: "bytes=" + start + "-" + (to != null ? to - 1 : "") } : {};
      var timer = setInterval(function () {
        if (last) return;
        var now = performance.now();
        if (!body) { if (now - begin > NO_ANSWER_MS) { stalled = true; ac.abort(); } return; }
        samples.push([now, got]);
        while (samples.length > 1 && now - samples[1][0] >= STALL_MS) samples.shift();
        var a = samples[0];
        if (now - a[0] >= STALL_MS && (got - a[1]) * 1000 / (now - a[0]) < STALL_RATE) { stalled = true; ac.abort(); }
      }, 250);
      var cleanup = function () { clearInterval(timer); if (sig) sig.removeEventListener("abort", drop); };
      // a hashed file never changes, so the browser's copy is used without asking the server (0.8 to 2 s to answer);
      // a full GLB under its old address can change, so that one is asked for as usual
      return fetch(url, { headers: headers, signal: ac.signal, cache: HASHED.test(url) ? "force-cache" : "default" }).then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        if (r.status === 200 && ranged && to != null) throw NO_RANGE;
        body = performance.now();
        samples.push([body, got]);
        var skip = r.status === 200 ? start : 0; // a server that ignores Range sends it all again
        var reader = r.body.getReader();
        var pump = function () {
          return reader.read().then(function (x) {
            if (x.done) return;
            var v = x.value;
            if (skip) { if (v.length <= skip) { skip -= v.length; return pump(); } v = v.subarray(skip); skip = 0; }
            chunks.push(v); got += v.length; ctx.onBytes(v.length);
            return pump();
          });
        };
        return pump();
      }).then(function () {
        cleanup();
        if (to != null && from + got < to) throw new TypeError("the transfer ended early");
        return { chunks: chunks, length: got };
      }, function (err) {
        cleanup();
        if (err === NO_RANGE || (sig && sig.aborted)) throw err;
        if (attempt >= RETRIES + 1 || /HTTP 4/.test(String(err))) throw err;
        note(stalled ? "stall" : "error", { url: url, at: from + got, attempt: attempt, ms: Math.round(performance.now() - begin) });
        attempt++;
        return once();
      });
    }
    return once();
  }

  function planParts(bytes) {
    if (!bytes || bytes < SPLIT) return [];
    var n = Math.min(MAX_PARTS, Math.ceil(bytes / PART)), size = Math.ceil(bytes / n), out = [];
    for (var i = 0; i < n; i++) out.push([i * size, Math.min(bytes, (i + 1) * size)]);
    return out;
  }
  function join(parts) {
    var len = 0, at = 0, i, j;
    for (i = 0; i < parts.length; i++) len += parts[i].length;
    var out = new Uint8Array(len);
    for (i = 0; i < parts.length; i++) for (j = 0; j < parts[i].chunks.length; j++) { out.set(parts[i].chunks[j], at); at += parts[i].chunks[j].length; }
    return out.buffer;
  }

  function download(url, bytes, onProgress, signal) {
    var total = 0, t0 = performance.now(), plan = planParts(bytes);
    var ctx = { signal: signal, onBytes: function (n) { total += n; if (onProgress) onProgress(total, bytes || 0); } };
    var single = function () { total = 0; return part(url, 0, null, ctx).then(function (p) { return join([p]); }); };
    var run;
    if (plan.length < 2) run = single();
    else {
      // all the parts at once, each on its own connection; a server that ignores Range gets the one request instead
      run = Promise.all(plan.map(function (pr) { return part(url, pr[0], pr[1], ctx); })).then(join, function (err) {
        if (err !== NO_RANGE) throw err;
        note("no-range", { url: url });
        return single();
      });
    }
    return run.then(function (buf) {
      var v = new DataView(buf);
      if (buf.byteLength < 20 || v.getUint32(0, true) !== 0x46546c67 || v.getUint32(8, true) !== buf.byteLength) throw new Error("model file is incomplete");
      note("done", { url: url, bytes: buf.byteLength, ms: Math.round(performance.now() - t0), parts: Math.max(1, plan.length) });
      return buf;
    });
  }

  // ── what the pages call ──
  var pending = new Map(); // address → { promise, keep, blob }
  // The file at url as an ArrayBuffer. keep: hold the bytes for the next asker (the product page does; the showroom
  // doesn't, it has many).
  function load(url, opts) {
    opts = opts || {};
    var hit = pending.get(url);
    if (hit) {
      if (opts.onProgress) { hit.listeners.push(opts.onProgress); if (hit.last) opts.onProgress(hit.last[0], hit.last[1]); }
      return hit.promise.then(function (b) { return b.slice(0); });
    }
    var entry = { keep: opts.keep !== false, listeners: [], last: null };
    var tell = function (n, total) { entry.last = [n, total]; entry.listeners.forEach(function (f) { f(n, total); }); };
    if (opts.onProgress) entry.listeners.push(opts.onProgress);
    entry.promise = cacheGet(url).then(function (cached) {
      if (cached) { note("cached", { url: url, bytes: cached.byteLength }); tell(cached.byteLength, cached.byteLength); return cached; }
      return download(url, opts.bytes || 0, tell, opts.signal).then(function (buf) { cachePut(url, buf); return buf; });
    });
    pending.set(url, entry);
    var settle = function () { if (!entry.keep || entry.failed) pending.delete(url); };
    entry.promise.then(settle, function () { entry.failed = true; pending.delete(url); });
    return entry.promise.then(function (b) { return b.slice(0); });
  }
  // the same file as a blob: address for <model-viewer>, made once
  function blobUrl(url, opts) {
    var hit = pending.get(url);
    if (hit && hit.blob) {
      if (opts && opts.onProgress) { hit.listeners.push(opts.onProgress); if (hit.last) opts.onProgress(hit.last[0], hit.last[1]); }
      return hit.blob;
    }
    var p = load(url, Object.assign({ keep: true }, opts)).then(function (buf) { return URL.createObjectURL(new Blob([buf], { type: "model/gltf-binary" })); });
    var e = pending.get(url);
    if (e) e.blob = p;
    return p;
  }
  // starts a download now, for whoever asks for it later
  function early(url, bytes) {
    if (/[?&]model=full(&|$)/.test(location.search)) return; // ?model=full asks for the full GLB (to compare)
    blobUrl(url, { bytes: bytes }).catch(function () {});
  }
  // the meshopt decoder for <model-viewer> (it loads the script itself, and only when a file needs it)
  function useDecoder(ModelViewerElement) {
    var C = ModelViewerElement || (window.customElements && customElements.get("model-viewer"));
    if (C && !C.meshoptDecoderLocation) C.meshoptDecoderLocation = "/vendor/meshopt_decoder.js";
  }

  window.s3dModel = { manifest: manifest, pick: pick, resolve: resolve, load: load, blobUrl: blobUrl, early: early, useDecoder: useDecoder, log: log, HASHED: HASHED };
  manifest(); // asked for now: the pages need it as soon as products.json is in
})();
