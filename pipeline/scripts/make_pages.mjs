// Writes the pages made from other files, and keeps the site's address in step with site-config.js.
// 1. p/<id>.html for every product on show: product.html with that product's title, description and
//    link-preview tags. Each colour gets one too at its item code, exactly as written: Sangeetha's item code from
//    its listing (`itemCode`) and the maker's code (`code`) when they differ (p/HRB-3752BNSA-P.html,
//    p/RR24H2823HT/NL.html), so the store's link is always /p/<item code>; product.html finds the product and
//    colour from it. WhatsApp and other link previews read only the HTML, not what the page's script sets
//    later, so a shared /p/<id> link otherwise showed "Product in 3D and AR" with no picture.
//    Vercel serves /p/<id> from p/<id>.html (cleanUrls); any other id still falls through to product.html
//    (vercel.json), and so does serve.mjs locally.
//    The light web file (models/manifest.json, made by make_web.mjs) is started with the page too: modelload.js is
//    put into the head as it is, with a call that begins that product's download at once, so it is under way before
//    the page's own scripts have loaded. A product with no light file yet preloads its full GLB, as before.
//    And each page carries its own product, as products.json has it, with the hash and size of each colour's iPhone
//    file (window.s3dPage), so its AR button doesn't wait for the whole list (1.3 MB) to arrive. So run this after any
//    change to a product or to its .usdz files, too.
// 2. Short links by Sangeetha's Product ID, for the store app's AR link field and QR codes. Each is a tiny page
//    that sends the visitor on, keeping the query string (?embed and the rest):
//      id/<Sangeetha Product ID>.html → /p/<id>, for each product on show whose sangeethaUrl ends in its ID, and
//                                       /p/<id>?finish=<slug> for each colour (finish) whose own sangeethaUrl does
//    Any other address under /id/ falls through to the catalogue (vercel.json, and serve.mjs locally), which says
//    kindly that it couldn't find the product.
// 3. The og:url of index.html, compare.html and showroom.html (/, /compare, /showroom: cleanUrls on Vercel, serve.mjs
//    locally), and vercel.json's frame-ancestors header, which is there only while site-config.js lists frameParents.
//    vercel.json is kept in JSON.stringify's two-space layout.
// Run it after any change to product.html, modelload.js or site-config.js, to a product in products.json, or to a
// product's iPhone files (models/usdz/).
// --check writes nothing and exits 1 if anything is missing, stale or left over (the test suite runs it).
// SITE_CONFIG=<file> reads that file in place of the real one. test_store_bridge.mjs calls build().
// usage: node pipeline/scripts/make_pages.mjs [--check]
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { finishSlug, finishPath, productIdOf } from "../../site.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const attr = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const OWNED = ["p", "id"]; // the folders this script owns: a page in them it didn't make is removed
const HEAD = /<title>[^<]*<\/title>\n<meta name="description" content="[^"]*">\n/;
const OG_URL = /<meta property="og:url" content="[^"]*">/;
const PAGES = [["index.html", "/"], ["compare.html", "/compare"], ["showroom.html", "/showroom"]]; // pages with a fixed address
const FRAME_RULE = (h) => h.source === "/(.*)" && h.headers?.length === 1 && h.headers[0].key === "Content-Security-Policy" && /^frame-ancestors /.test(h.headers[0].value);

// site-config.js, checked here: a mistyped address would otherwise fail quietly in the browser
export function checkSite(site) {
  const origin = (o, where) => {
    let u; try { u = new URL(o); } catch {}
    const local = u && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(u.hostname);
    if (!u || u.origin !== o || !(u.protocol === "https:" || (local && u.protocol === "http:")))
      throw new Error(`site-config.js ${where}: "${o}" should be an address like https://host, with no path and no trailing slash`);
  };
  origin(site.publicOrigin, "publicOrigin");
  for (const k of ["alsoServedAt", "storeAppOrigins", "frameParents"]) {
    if (!Array.isArray(site[k])) throw new Error(`site-config.js ${k}: should be a list, [] when empty`);
    site[k].forEach((o) => origin(o, k));
  }
  return site;
}

// modelload.js without its comments and indentation, to sit in every product page's head
function minify(js) {
  return js.split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("//")).map((l) => l.replace(/\s\/\/ [^"'`]*$/, "")).join("\n");
}

// a page that sends a short link on to its page here, with the visitor's query string and #part
const redirect = (to) => `<!doctype html>
<!-- made by pipeline/scripts/make_pages.mjs: a short link, sent on to its page here -->
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Sangeetha 3D and AR</title>
<script>var to = ${JSON.stringify(to).replace(/</g, "\\u003c")}, q = location.search.slice(1); location.replace(to + (q ? (to.indexOf("?") < 0 ? "?" : "&") + q : "") + location.hash);</script>
<noscript><meta http-equiv="refresh" content="0; url=${attr(to)}"></noscript>
</head>
<body><p><a href="${attr(to)}">Open the page</a></p></body>
</html>
`;

// Sangeetha's Product IDs and the page each one opens. A product's own sangeethaUrl opens /p/<id> (its first colour);
// a colour's own sangeethaUrl opens /p/<id>?finish=<slug>. The same ID on a product and on one of its later colours
// opens that colour. The same ID on two products, or on two colours, opens the first and is reported.
// pipeline/integration/make_links.mjs lists the same links for the store app.
export function productIds(shown) {
  const byPid = new Map(), notes = [];
  const add = (pid, p, finish) => {
    const to = finish ? `/p/${p.id}?finish=${finishSlug(finish.name)}` : `/p/${p.id}`;
    const had = byPid.get(pid);
    if (!had) return byPid.set(pid, { p, finish, to });
    if (had.p === p && !had.finish && finish) { if (p.finishes.indexOf(finish) > 0) byPid.set(pid, { p, finish, to }); return; }
    const name = (x) => (x.finish ? `${x.p.id} (${x.finish.name})` : x.p.id);
    notes.push(`Product ID ${pid} is on both ${name(had)} and ${name({ p, finish })}; /id/${pid} opens ${name(had)}`);
  };
  for (const p of shown) { const pid = productIdOf(p.sangeethaUrl); if (pid) add(pid, p, null); }
  for (const p of shown) for (const f of p.finishes || []) { const pid = productIdOf(f.sangeethaUrl); if (pid) add(pid, p, f); }
  return { byPid, notes };
}

// What every made file should hold, as a map of path (from the site's root) → text, plus notes for the person
// running it. It reads and writes nothing, so the tests can call it with a made-up config.
// compareHtml and showroomHtml are left alone when not given.
// manifest and modelLoad (the text of modelload.js) are optional: without them a page preloads the full GLB.
// usdzOf(address) gives an iPhone file's [hash, bytes], or null; without it the page asks for the file by its plain address
export function build({ site, products, productHtml, indexHtml, compareHtml, showroomHtml, vercelJson, manifest = null, modelLoad = null, usdzOf = () => null }) {
  const ORIGIN = site.publicOrigin;
  const files = new Map(), notes = [], taken = new Set(); // taken: lower-case paths (the Mac's disk ignores case, the server doesn't)
  const shown = products.filter((p) => !p.hidden);

  // 1. a page per product on show
  if (!HEAD.test(productHtml)) throw new Error("product.html: the <title> and description lines have changed; update make_pages.mjs");
  // the model's address as product.html asks for it (its ?v= cache-breaker), so the page's own early fetch is the one used
  const modelV = productHtml.match(/const model = \(url\) => `\$\{url\}\?v=(\w+)`;/)?.[1];
  if (!modelV) throw new Error("product.html: the model address (const model = ...?v=) has changed; update make_pages.mjs");
  if (!productHtml.includes('<model-viewer id="viewer"\n')) throw new Error("product.html: the <model-viewer id=\"viewer\" line has changed; update make_pages.mjs");
  const LOAD_TAG = '<script src="/modelload.js"></script>';
  if (modelLoad && !productHtml.includes(LOAD_TAG)) throw new Error("product.html: the modelload.js script line has changed; update make_pages.mjs");
  const LIST_TAG = '<link rel="preload" href="/products.json" as="fetch" crossorigin>\n';
  if (!productHtml.includes(LIST_TAG)) throw new Error("product.html: the line that preloads products.json has changed; update make_pages.mjs");
  const loadText = modelLoad && minify(modelLoad);
  // the page's own product, for its script: JSON that can't end the script it stands in
  const ownData = new Map();
  const own = (p) => {
    if (!ownData.has(p)) {
      const usdz = {};
      for (const f of p.finishes || []) for (const u of [f.usdz, f.usdz?.replace(/\.usdz$/, "-free.usdz")]) { const k = u && usdzOf(u); if (k) usdz[path.posix.basename(u)] = k; }
      ownData.set(p, `<script>window.s3dPage = ${JSON.stringify({ product: p, usdz }).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029")};</script>\n`);
    }
    return ownData.get(p);
  };
  const page = (p, at, model, colour = 0) => {
    const web = manifest?.web?.[p.glb.replace(/^.*\//, "").replace(/\.glb$/, "")];
    const webUrl = web ? `/models/web/${p.glb.replace(/^.*\//, "").replace(/\.glb$/, "")}.${web[0]}.glb` : null;
    const url = `${ORIGIN}/p/${encodeURI(at)}`;
    const tags = [
      `<title>${attr(`${p.brand} ${model} in 3D and AR`)}</title>`,
      `<meta name="description" content="${attr(p.summary)}">`,
      `<link rel="canonical" href="${url}">`,
      `<meta property="og:type" content="website">`,
      `<meta property="og:site_name" content="Sangeetha 3D and AR">`,
      `<meta property="og:title" content="${attr(`${p.brand} ${p.shortName} in 3D and AR`)}">`,
      `<meta property="og:description" content="${attr(p.summary)}">`,
      `<meta property="og:url" content="${url}">`,
      `<meta property="og:image" content="${ORIGIN}${p.thumb}">`,
      `<meta property="og:image:alt" content="${attr(p.name)}">`,
      `<meta name="twitter:card" content="summary">`, // the photos are square
      // speed: the model and its photo start downloading with the page, not after its scripts and products.json
      ...(webUrl ? [] : [`<link rel="preload" href="${attr(`${p.glb}?v=${modelV}`)}" as="fetch" crossorigin>`]),
      `<link rel="preload" href="${attr(p.thumb)}" as="image">`,
    ];
    const f = `p/${at}.html`;
    if (files.has(f)) return notes.push(`/p/${at} is both ${p.id} and another product or colour; it opens the first`);
    if (taken.has(f.toLowerCase())) return notes.push(`/p/${at} differs from another address only in case; left out (one file on this Mac)`);
    taken.add(f.toLowerCase());
    files.set(f, productHtml
      .replace("<!doctype html>\n", "<!doctype html>\n<!-- made from product.html by pipeline/scripts/make_pages.mjs: edit product.html, then run it -->\n")
      .replace(HEAD, tags.join("\n") + "\n")
      .replace(LIST_TAG, "")
      .replace(LOAD_TAG, () => own(p) + (colour ? `<script>s3dPage.finish = ${colour};</script>\n` : "") + (webUrl && loadText ? `<script>${loadText}\ns3dModel.early(${JSON.stringify(webUrl)}, ${web[1]});</script>` : LOAD_TAG))
      // the photo shows in the viewer from the first paint until the model is in
      .replace('<model-viewer id="viewer"\n', `<model-viewer id="viewer" poster="${attr(p.thumb)}"\n`));
  };
  for (const p of shown) page(p, p.id, p.model);
  // and one per colour at its item code; a code with anything but letters, digits, spaces (a no-break space too: Sangeetha has
  // one in "CE10T IDU Plus ODU"), "." "-" "_" "+" (Godrej "WTEON ADR+ 70 5.0") and "/" is left out
  // (Sangeetha's own item code, `itemCode`, from its listing; the maker's `code`; and `altCodes`, other codes Sangeetha's
  // sheets give for that row)
  for (const p of shown) for (const fin of p.finishes || []) for (const code of new Set([fin.itemCode, fin.code, ...(fin.altCodes || [])].map((c) => String(c || "").trim()).filter(Boolean))) {
    if (!/^[\w .:+\-\u00a0]+(\/[\w .:+\-\u00a0]+)*$/.test(code) || /(^|\/)\.\.?(\/|$)/.test(code)) { notes.push(`item code "${code}" can't be a link; left out`); continue; }
    page(p, code, code, p.finishes.indexOf(fin));
  }
  // and one per colour that isn't in Sangeetha's item master, at its product's item code and its name
  // (/p/RR21H2H25BR/HL/begonia-blue; finishPath in site.js); its own maker's code above still opens it
  for (const p of shown) for (const [i, fin] of (p.finishes || []).entries()) {
    const at = finishPath(p, i);
    if (!fin.itemCode && at && at.split("/").length > 3) page(p, at.slice(3), fin.code || p.model, i);
  }

  // 2. short links by Sangeetha's Product ID (a product's, and each colour's)
  const { byPid, notes: idNotes } = productIds(shown);
  notes.push(...idNotes);
  for (const [pid, { to }] of byPid) files.set(`id/${pid}.html`, redirect(to));

  // 3. the address in the link previews of the pages with a fixed address, and who may frame us
  const fixed = { "index.html": indexHtml, "compare.html": compareHtml, "showroom.html": showroomHtml };
  for (const [f, at] of PAGES) {
    if (fixed[f] === undefined) continue;
    if (!OG_URL.test(fixed[f])) throw new Error(`${f}: the og:url line has changed; update make_pages.mjs`);
    files.set(f, fixed[f].replace(OG_URL, `<meta property="og:url" content="${attr(ORIGIN)}${at}">`));
  }
  const v = JSON.parse(vercelJson);
  const headers = (v.headers || []).filter((h) => !FRAME_RULE(h));
  if (site.frameParents.length) {
    const allow = [...new Set([...site.frameParents, ...site.storeAppOrigins])];
    headers.push({ source: "/(.*)", headers: [{ key: "Content-Security-Policy", value: `frame-ancestors 'self' ${allow.join(" ")}` }] });
  }
  if (headers.length || v.headers) v.headers = headers;
  files.set("vercel.json", JSON.stringify(v, null, 2) + "\n");
  return { files, notes };
}

// build() for the site on this disk; serve.mjs passes the products of a catalogue under test, so that the pages it
// serves carry that product's data and not what the published page says
export async function pagesOf(products = null) {
  const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
  const { SITE } = await import(pathToFileURL(process.env.SITE_CONFIG || path.join(root, "site-config.js")).href);
  return build({
    site: checkSite(SITE),
    products: products || JSON.parse(read("products.json")).products,
    productHtml: read("product.html"),
    indexHtml: read("index.html"),
    compareHtml: read("compare.html"),
    showroomHtml: read("showroom.html"),
    vercelJson: read("vercel.json"),
    manifest: fs.existsSync(path.join(root, "models/manifest.json")) ? JSON.parse(read("models/manifest.json")) : null,
    modelLoad: read("modelload.js"),
    usdzOf: (u) => {
      const f = path.join(root, u);
      if (!fs.existsSync(f)) return null;
      const data = fs.readFileSync(f);
      return [crypto.createHash("sha1").update(data).digest("hex").slice(0, 10), data.length];
    },
  });
}

async function main() {
  const check = process.argv.includes("--check");
  const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
  const { files, notes } = await pagesOf();
  const stale = [...files].filter(([f, text]) => !fs.existsSync(path.join(root, f)) || read(f) !== text).map(([f]) => f);
  const extra = OWNED.flatMap((d) => (fs.existsSync(path.join(root, d)) ? fs.readdirSync(path.join(root, d), { recursive: true }) : [])
    .filter((f) => f.endsWith(".html")).map((f) => `${d}/${f.split(path.sep).join("/")}`)).filter((f) => !files.has(f));
  const count = OWNED.map((d) => `${d}/ ${[...files.keys()].filter((f) => f.startsWith(`${d}/`)).length}`).join(", ");
  for (const n of notes) console.log(`note: ${n}`);
  if (check) {
    if (stale.length || extra.length) {
      console.log(`out of date: ${[...stale, ...extra.map((f) => `${f} (no longer made)`)].join(", ")}. Run node pipeline/scripts/make_pages.mjs`);
      process.exit(1);
    }
    console.log(`pages up to date (${count}); index.html, compare.html, showroom.html and vercel.json match site-config.js`);
  } else {
    for (const f of stale) { fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true }); fs.writeFileSync(path.join(root, f), files.get(f)); }
    for (const f of extra) fs.unlinkSync(path.join(root, f));
    console.log(`wrote ${stale.length}, removed ${extra.length} (${count})`);
  }
}
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
