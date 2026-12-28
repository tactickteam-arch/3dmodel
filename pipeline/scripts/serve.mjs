// Static server for the demo site with the same rewrites as vercel.json: /p/<id> is p/<id>.html when
// make_pages.mjs has written one (Vercel serves a file before it rewrites), otherwise product.html; a short link
// under /id/ with no page of its own is the catalogue; /compare and /showroom are
// their pages (cleanUrls), and so is any address under them (/showroom/<id> opens with that product in front).
// Range requests are answered (206) as the real server does. NETSIM="ttfb=1200,rate=1500000,fast=1400000,slow=25000,p=1"
// imitates the bad connection of 21 Dec 2026 for each file response: ttfb ms before the first byte, then `rate` bytes/s
// for the first `fast` bytes of the response and `slow` bytes/s after that, in a share `p` (0..1) of the responses, or in
// every `nth` one.
// (only the .glb files under /models/ are slowed, and with usdz=1 the iPhone files too; pages, scripts and the manifest are not.)
// NORANGE=1 ignores Range (sends 200 and everything), as a server or proxy without range support does.
// usage: node serve.mjs <siteDir> <port> [extraDir mounted at /__test]
import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const [root, port, extra] = process.argv.slice(2);
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript", ".mjs": "application/octet-stream" /* as the live server (nginx) sends it: a page must never import a .mjs, the browser refuses it there */, ".json": "application/json", ".glb": "model/gltf-binary", ".gltf": "model/gltf+json", ".usdz": "model/vnd.usdz+zip", ".jpg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml" };
const SIM = process.env.NETSIM ? Object.fromEntries(process.env.NETSIM.split(",").map((kv) => kv.split("="))) : null;
let answers = 0;
const sim = SIM && { ttfb: +(SIM.ttfb || 0), rate: +(SIM.rate || 1.5e6), fast: +(SIM.fast || 1.4e6), slow: +(SIM.slow || 25000), p: SIM.p === undefined ? 1 : +SIM.p };
function send(req, res, file, p) {
  const size = fs.statSync(file).size, type = TYPES[path.extname(file)] || "application/octet-stream";
  let start = 0, end = size - 1, status = 200;
  const m = process.env.NORANGE ? null : /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || ""); // NORANGE=1: a server that ignores Range
  if (m && (m[1] || m[2])) {
    start = m[1] ? +m[1] : Math.max(0, size - +m[2]);
    end = m[1] && m[2] ? Math.min(+m[2], size - 1) : size - 1;
    if (start > end || start >= size) { res.writeHead(416, { "Content-Range": `bytes */${size}` }); res.end(); return; }
    status = 206;
  }
  const headers = { "Content-Type": type, "Accept-Ranges": "bytes", "Content-Length": end - start + 1, "Cache-Control": "public, max-age=0, must-revalidate" };
  if (status === 206) headers["Content-Range"] = `bytes ${start}-${end}/${size}`;
  const slowed = sim && p.startsWith("/models/") && (p.endsWith(".glb") || SIM.usdz && p.endsWith(".usdz")) && (SIM.nth ? ++answers % +SIM.nth === 0 : Math.random() < sim.p);
  if (!slowed) { res.writeHead(status, headers); fs.createReadStream(file, { start, end }).pipe(res); return; }
  setTimeout(() => {
    if (res.destroyed) return;
    res.writeHead(status, headers);
    const data = fs.readFileSync(file).subarray(start, end + 1);
    let at = 0;
    const tick = () => {
      if (res.destroyed || res.writableEnded) return;
      const rate = at < sim.fast ? sim.rate : sim.slow, n = Math.min(at < sim.fast ? 16384 : 4096, data.length - at);
      res.write(data.subarray(at, at + n));
      at += n;
      if (at >= data.length) { res.end(); return; }
      setTimeout(tick, (n / rate) * 1000);
    };
    tick();
  }, sim.ttfb);
}
// PRODUCTS: its products' pages are made here from that catalogue, as make_pages.mjs makes the real ones (a page carries
// its own product's data, so the published page of a product being rebuilt would show the old one)
let staged = { at: 0, files: null };
async function stagedPage(p) {
  const at = fs.statSync(process.env.PRODUCTS).mtimeMs;
  if (staged.at !== at) {
    const { pagesOf } = await import("./make_pages.mjs");
    staged = { at, files: (await pagesOf(JSON.parse(fs.readFileSync(process.env.PRODUCTS, "utf8")).products)).files };
  }
  return staged.files.get(`p/${p.slice(3).replace(/\/$/, "")}.html`);
}
const HERE = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
http.createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  let base = root;
  if (process.env.PRODUCTS && /^\/p\/.+$/.test(p) && path.resolve(root) === HERE) {
    const html = await stagedPage(p).catch((err) => { console.error("staged page:", err.message); return null; });
    if (html) { res.writeHead(200, { "Content-Type": TYPES[".html"], "Cache-Control": "public, max-age=0, must-revalidate" }); res.end(html); return; }
    p = "/product.html";
  }
  // PRODUCTS=<file> serves another catalogue in place of /products.json (to test a new product alone), and its pages (above)
  if (p === "/products.json" && process.env.PRODUCTS) { res.writeHead(200, { "Content-Type": TYPES[".json"] }); fs.createReadStream(process.env.PRODUCTS).pipe(res); return; }
  // SITE_CONFIG=<file> serves another /site-config.js (test_store_bridge.mjs: the store app bridge switched on)
  if (p === "/site-config.js" && process.env.SITE_CONFIG) { res.writeHead(200, { "Content-Type": TYPES[".js"] }); fs.createReadStream(process.env.SITE_CONFIG).pipe(res); return; }
  if (extra && p.startsWith("/__test/")) { base = extra; p = p.slice(7); }
  else if (/^\/p\/.+$/.test(p)) { const own = `/p/${p.slice(3).replace(/\/$/, "")}.html`; p = fs.existsSync(path.join(root, own)) ? own : "/product.html"; }
  else if (p === "/") p = "/index.html";
  else if (/^\/(compare|showroom)\/[^.]*$/.test(p)) p = `/${p.split("/")[1]}.html`;
  else if (!path.extname(p) && fs.existsSync(path.join(root, p + ".html"))) p += ".html";
  else if (/^\/id(\/|$)/.test(p) && !p.endsWith(".html")) p = "/index.html";
  const file = path.join(base, path.normalize(p));
  if (!file.startsWith(base) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end("not found"); return; }
  send(req, res, file, p);
}).listen(+port, () => console.log("serving", root, "on", port));
