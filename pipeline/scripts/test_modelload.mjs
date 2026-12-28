// The download of a light model file (modelload.js) in a real browser, against servers that misbehave the way the
// real one does: the file must arrive whole and identical to the one on disk each time.
//   - a normal server: a file over 1 MB comes as parallel Range requests that really run at the same time (Chrome's own
//     cache made pieces of one file wait for each other), a smaller one as one; the second time it is found in Cache
//     Storage and nothing is fetched;
//   - a server that ignores Range (sends 200 and everything): still the right bytes;
//   - a server whose transfers send the first 300 KB fast and then crawl at 20 KB/s (NETSIM): the stall is seen, the rest
//     asked for on a new connection, and the whole file is in within seconds, not minutes;
//   - an iPhone file (USDZ), its size not told: six pieces, the right bytes, as model/vnd.usdz+zip;
//   - one crawling connection among fast ones: the others take over its piece;
//   - a file wanted this moment (an iPhone's file, at the tap) has the line to itself, asked for then or already on its
//     way: the 3D view's file stops, asks for nothing until it is in, then carries on and still arrives whole;
//   - a product with no light file: its full GLB.
// usage: node pipeline/scripts/test_modelload.mjs <site dir> <out dir>      (PORT: first of 7 free ports; PORT+4: the browser's)
import fs from "node:fs";
import crypto from "node:crypto";
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { launch, sleep } from "./cdp.mjs";

const [site, out] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const HERE = path.dirname(fileURLToPath(import.meta.url));
const P = +(process.env.PORT || 10420);
const man = JSON.parse(fs.readFileSync(`${site}/models/manifest.json`, "utf8"));
const pick = (min, max) => Object.entries(man.web).find(([, [, bytes]]) => bytes >= min && bytes <= max);
const big = pick(1.1e6, 1.9e6), small = pick(380e3, 499e3);
if (!big || !small) { console.log("FAIL need one light file over 1.1 MB and one of 380 to 499 KB in the manifest"); process.exit(1); }
let fails = 0;
const check = (ok, what) => { console.log(`${ok ? "ok  " : "FAIL"} ${what}`); if (!ok) fails++; };
const servers = [], start = (port, env) => { const s = spawn("node", [`${HERE}/serve.mjs`, path.resolve(site), String(port), path.resolve(HERE, "../testpages")], { env: { ...process.env, ...env }, stdio: "ignore" }); servers.push(s); return `http://127.0.0.1:${port}`; };
const normal = start(P, {}), noRange = start(P + 1, { NORANGE: "1" }), stalls = start(P + 2, { NETSIM: "ttfb=200,rate=1500000,fast=300000,slow=20000,p=1" }), slowAnswer = start(P + 3, { NETSIM: "ttfb=700,rate=20000000,fast=90000000,slow=90000000,p=1" }), oneCrawls = start(P + 5, { NETSIM: "ttfb=200,rate=1000000,fast=2000,slow=20000,nth=4" }),
  slowLine = start(P + 6, { NETSIM: "ttfb=150,rate=500000,fast=90000000,slow=90000000,p=1,usdz=1" });
await sleep(1500);
const urlOf = (id, [h]) => `/models/web/${id}.${h}.glb`;
const disk = (u) => crypto.createHash("sha1").update(fs.readFileSync(`${site}${u}`)).digest("hex");
const b = await launch({ profile: `${out}/prof`, port: P + 4 });
await b.send("Network.enable");
async function run(base, id, entry, { clear = true } = {}) {
  await b.go(`${base}/__test/modelload.html`);
  await b.waitFor("!!window.s3dModel", 10000);
  if (clear) await b.evalJS("caches.delete('s3d-models-v1')");
  const u = urlOf(id, entry);
  const r = await b.evalJS(`(async () => { const t = performance.now(); const buf = await s3dModel.load(${JSON.stringify(u)}, { bytes: ${entry[1]} }); return JSON.stringify({ ms: Math.round(performance.now() - t), sha: await sha1(buf), n: buf.byteLength, log: s3dModel.log }); })()`);
  if (r?.__error) throw new Error(r.__error);
  const x = JSON.parse(r);
  return { ...x, u, want: disk(u), wantN: fs.statSync(`${site}${u}`).size };
}
try {
  // a normal server
  let r = await run(normal, ...big);
  check(r.sha === r.want && r.n === r.wantN, `${big[0]} (${(r.n / 1e6).toFixed(2)} MB): the bytes are the file's`);
  check(r.log.some((e) => e.type === "done" && e.parts >= 2), `${big[0]}: fetched as ${r.log.find((e) => e.type === "done")?.parts} parallel ranges`);
  check(!r.log.some((e) => e.type === "stall" || e.type === "error"), `${big[0]}: no stall or error on a normal server`);
  // really at the same time: on a server that takes 700 ms to answer, all the pieces are in well under two answers' time
  r = await run(slowAnswer, ...big);
  check(r.sha === r.want && r.ms < 1900, `${big[0]}: its pieces run at the same time (${r.ms} ms with 700 ms per answer; one after another would take over ${700 * r.log.find((e) => e.type === "done")?.parts} ms)`);
  r = await run(normal, ...small);
  check(r.sha === r.want && r.log.some((e) => e.type === "done" && e.parts === 1), `${small[0]} (${(r.n / 1e3).toFixed(0)} KB): one request, the file's bytes`);
  // again: from Cache Storage, no request for it
  await b.go(`${normal}/__test/modelload.html`);
  await b.waitFor("!!window.s3dModel", 10000);
  const hits = [];
  b.on("Network.requestWillBeSent", (e) => { if (/\.glb/.test(e.request.url)) hits.push(e.request.url); });
  const again = JSON.parse(await b.evalJS(`(async () => { const buf = await s3dModel.load(${JSON.stringify(urlOf(small[0], small[1]))}, { bytes: ${small[1][1]} }); return JSON.stringify({ sha: await sha1(buf), log: s3dModel.log }); })()`));
  check(again.sha === r.want && again.log.some((e) => e.type === "cached") && hits.length === 0, "the second time it comes from Cache Storage and nothing is fetched");
  // no Range support
  r = await run(noRange, ...big);
  check(r.sha === r.want && r.n === r.wantN, `a server that ignores Range: ${big[0]} still arrives whole`);
  check(r.log.some((e) => e.type === "no-range"), "  and the page noticed (no-range)");
  // transfers that crawl after 300 KB
  r = await run(stalls, ...small);
  check(r.sha === r.want && r.n === r.wantN, `${small[0]} (${(r.n / 1e3).toFixed(0)} KB) arrives whole when each transfer crawls after 300 KB`);
  check(r.log.some((e) => e.type === "stall"), `  the stall was seen and the rest asked for again (${r.log.filter((e) => e.type === "stall").length}x)`);
  check(r.ms < 20000, `  in ${(r.ms / 1000).toFixed(1)} s (a crawl at 20 KB/s would take ${(r.wantN / 20000).toFixed(0)} s)`);
  r = await run(stalls, ...big);
  check(r.sha === r.want && r.n === r.wantN, `${big[0]} (${(r.n / 1e6).toFixed(2)} MB) arrives whole on the crawling server too`);
  check(r.ms < 25000, `  in ${(r.ms / 1000).toFixed(1)} s over ${r.log.find((e) => e.type === "done")?.parts} parallel ranges`);
  // an iPhone file: its size not told, then as a blob: address of the type Safari needs for Quick Look
  const usdz = fs.readdirSync(`${site}/models/usdz`).filter((f) => f.endsWith(".usdz") && !/-free/.test(f)).map((f) => [f, fs.statSync(`${site}/models/usdz/${f}`).size]).sort((a, b) => b[1] - a[1])[0];
  await b.go(`${normal}/__test/modelload.html`);
  await b.waitFor("!!window.s3dModel", 10000);
  const uu = `/models/usdz/${usdz[0]}?v=0123456789`;
  const uz = JSON.parse(await b.evalJS(`(async () => { await caches.delete("s3d-usdz-v1"); const url = await s3dModel.blobUrl(${JSON.stringify(uu)}); const bl = await (await fetch(url)).blob(); return JSON.stringify({ sha: await sha1(await bl.arrayBuffer()), n: bl.size, type: bl.type, blob: /^blob:/.test(url), log: s3dModel.log, cached: (await (await caches.open("s3d-usdz-v1")).keys()).length }); })()`));
  check(uz.sha === disk(`/models/usdz/${usdz[0]}`) && uz.n === usdz[1] && uz.type === "model/vnd.usdz+zip" && uz.blob, `${usdz[0]} (${(uz.n / 1e6).toFixed(1)} MB): the file's bytes, as a blob: address of type ${uz.type}`);
  check(uz.log.find((e) => e.type === "done")?.parts >= 5, `  in ${uz.log.find((e) => e.type === "done")?.parts} pieces, its size learnt from the first answer`);
  // one connection in four crawls from the start: its piece is taken over
  r = await run(oneCrawls, ...big);
  check(r.sha === r.want && r.ms > 200 && r.ms < 9000, `${big[0]} with one connection in four at 20 KB/s: whole in ${(r.ms / 1000).toFixed(1)} s (its piece alone would take ${(r.wantN / 4 / 20000).toFixed(0)} s)`);
  // both files on a slow line (500 KB/s a connection) when View in AR is tapped
  for (const already of [false, true]) {
    await b.go(`${slowLine}/__test/modelload.html`);
    await b.waitFor("!!window.s3dModel", 10000);
    const g = urlOf(...big);
    const h = JSON.parse(await b.evalJS(`(async () => {
      for (const c of await caches.keys()) await caches.delete(c);
      const g = ${JSON.stringify(g)}, u = ${JSON.stringify(uu)}, wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
      const glb = s3dModel.load(g, { bytes: ${big[1][1]} });
      if (${already}) s3dModel.blobUrl(u, { priority: "low" });
      await wait(450);
      const tap = performance.now(), bl = await (await fetch(await s3dModel.blobUrl(u, { priority: "high" }))).blob(), buf = await glb;
      const done = (f) => s3dModel.log.find((e) => e.type === "done" && e.url === f).t, held = (f) => s3dModel.log.filter((e) => e.type === "held" && e.url === f).length;
      return JSON.stringify({ g: await sha1(buf), u: await sha1(await bl.arrayBuffer()), tap: Math.round(tap), gDone: done(g), uDone: done(u), gHeld: held(g), uHeld: held(u),
        between: performance.getEntriesByType("resource").filter((e) => e.name.endsWith(g) && e.startTime > tap && e.startTime < done(u) - 5).length });
    })()`));
    const how = already ? "already on its way at the tap" : "asked for at the tap";
    check(h.gHeld > 0 && h.uHeld === 0 && h.between === 0 && h.uDone < h.gDone, `an iPhone file ${how} has the line to itself: in ${h.uDone - h.tap} ms after the tap, the 3D view's file ${h.gDone - h.uDone} ms later (${h.gHeld} of its pieces held, ${h.between} asked for meanwhile)`);
    check(h.g === disk(g) && h.u === disk(`/models/usdz/${usdz[0]}`), "  and both arrive whole");
  }
  // a product with no light file, and the manifest's own entries
  await b.go(`${normal}/__test/modelload.html`);
  await b.waitFor("!!window.s3dModel", 10000);
  const pk = JSON.parse(await b.evalJS(`(async () => JSON.stringify([await s3dModel.resolve({ glb: "/models/nope-1234.glb" }, "web"), await s3dModel.resolve({ glb: "/models/${big[0]}.glb" }, "show")]))()`));
  check(pk[0].light === false && pk[0].url === "/models/nope-1234.glb?v=7", "a product that isn't in the manifest asks for its full GLB");
  check(pk[1].light === true && pk[1].url === `/models/show/${big[0]}.${man.show[big[0]][0]}.glb` && pk[1].bytes === man.show[big[0]][1], "one that is gets its showroom file by hash, with its size");
} catch (e) { console.log("FAIL", e.message); fails++; }
const errs = b.logs.filter((l) => /EXC|rror/i.test(l)).filter((l) => !/Failed to load resource/.test(l));
check(errs.length === 0, `no console errors ${errs.slice(0, 2).join(" | ")}`);
b.close();
servers.forEach((s) => s.kill());
console.log(fails ? `${fails} FAILED` : "all passed");
process.exit(fails ? 1 : 0);
