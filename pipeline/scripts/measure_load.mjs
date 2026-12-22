// How long the 3D takes to show, and how many bytes it costs, on a product page and in the showroom, with the browser
// held to a given connection (Chrome's own throttle: --down MB/s --rtt ms). A fresh browser profile each run, no cache.
//   node pipeline/scripts/measure_load.mjs <base url> product <id> [--down 1.25] [--rtt 230] [--runs 3] [--full]   (--down 0: no limit, latency only)
//   node pipeline/scripts/measure_load.mjs <base url> showroom [--down 1.25] [--rtt 230] [--runs 3] [--phone] [--cap 10]
//   --full: the product page asks for the full GLB (?model=full), as it did before the light files (product page only)
//   --phone: an iPhone-sized screen and user agent (the showroom loads fewer, smaller things there)
// To imitate the bad connection start the server with NETSIM (pipeline/scripts/serve.mjs); to compare with the code
// before the light files, serve an older checkout. PORT: the browser's debugging port (default 10412).
// Product page: seconds from the address being opened to model-viewer's "load" event (the 3D standing there, textures in),
// and the bytes of the model files (.glb) over the wire. Showroom: seconds until 1, 3 and all of the models near you
// are in (window.__showroom.loader(); 'all' is when the last one landed, once nothing more came for 3 s), and the .glb bytes.
// The first one comes only after the page's own start (the hall is built in software GL here, about 14 s), so what
// the files cost is the gap between 'first' and 'all'.
import fs from "node:fs";
import { launch, sleep } from "./cdp.mjs";

const args = process.argv.slice(2);
const [base, page, ...rest] = args;
const flag = (f) => rest.includes(f), val = (f, d) => (rest.includes(f) ? rest[rest.indexOf(f) + 1] : d);
const id = page === "product" ? rest[0] : null;
const down = +val("--down", 1.25) * 1e6, rtt = +val("--rtt", 230), runs = +val("--runs", 3), cap = val("--cap", null);
const PHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1";
const out = [];
for (let run = 0; run < runs; run++) {
  const prof = `${process.env.SCRATCH || "/private/tmp/claude-501/-Users-apple-Documents-REL-Tactick-3D/a7bd74e3-b187-46d0-90ec-8f9c4f4f4ac6/scratchpad/perf"}/prof-measure-${process.pid}-${run}`;
  const b = await launch({ profile: prof, port: +(process.env.PORT || 10412) });
  if (flag("--phone")) await b.viewport(390, 844, true, PHONE); else await b.viewport(1280, 800);
  await b.send("Network.enable");
  await b.send("Network.setCacheDisabled", { cacheDisabled: true });
  if (down || rtt) await b.send("Network.emulateNetworkConditions", { offline: false, latency: rtt, downloadThroughput: down || -1, uploadThroughput: down || -1 }); // --down 0: latency only
  const files = new Map();
  b.on("Network.responseReceived", (e) => { if (/\.glb(\?|$)/.test(e.response.url)) files.set(e.requestId, { url: e.response.url.replace(/^.*\/models\//, "models/"), status: e.response.status, bytes: 0 }); });
  b.on("Network.loadingFinished", (e) => { const f = files.get(e.requestId); if (f) f.bytes = e.encodedDataLength; });
  const t0 = Date.now();
  const r = { run };
  if (page === "product") {
    await b.go(`${base}/p/${id}${flag("--full") ? "?model=full" : ""}`);
    const ok = await b.waitFor("document.querySelector('model-viewer')?.loaded === true", 300000);
    r.ok = ok; r.loadMs = Math.round(await b.evalJS("performance.now()")); r.wallMs = Date.now() - t0;
    r.stalls = await b.evalJS("(window.s3dModel?.log || []).filter((e) => e.type === 'stall' || e.type === 'error').length");
  } else {
    await b.go(`${base}/showroom${cap ? `?cap=${cap}` : ""}`);
    await b.waitFor("!!window.__showroom?.loader", 120000);
    const marks = {};
    let last = -1, steady = 0;
    for (let t = 0; t < 300000; t += 100) {
      const l = await b.evalJS("JSON.stringify(window.__showroom.loader())");
      const { loaded, loading } = JSON.parse(l);
      const ms = Date.now() - t0;
      for (const k of [1, 3, 5, 10]) if (loaded >= k && !marks[k]) marks[k] = ms;
      // all in: nothing loading and the count unchanged for 3 s (the next batch is planned a moment after one lands)
      if (loaded !== last) { last = loaded; steady = 0; marks.all = ms; marks.count = loaded; } else if (!loading) steady++; else steady = 0;
      if (loaded > 0 && steady >= 30) break;
      await sleep(100);
    }
    r.marks = marks;
  }
  r.glbBytes = [...files.values()].reduce((a, f) => a + f.bytes, 0);
  r.glbFiles = files.size;
  r.files = [...files.values()].map((f) => `${f.url} ${f.bytes}`);
  out.push(r);
  console.log(JSON.stringify(r));
  b.close();
  await sleep(500);
  fs.rmSync(prof, { recursive: true, force: true });
}
const med = (a) => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
console.log("median", JSON.stringify(page === "product" ? { loadMs: med(out.map((r) => r.loadMs)), glbBytes: med(out.map((r) => r.glbBytes)) } : { first: med(out.map((r) => r.marks[1] || 0)), three: med(out.map((r) => r.marks[3] || 0)), all: med(out.map((r) => r.marks.all || 0)), glbBytes: med(out.map((r) => r.glbBytes)) }));
