// Accessibility: axe-core's automatic WCAG 2.2 A and AA rules on every kind of page, at phone and laptop width.
// Found on 15 Dec 2026: the dark orange text (4.0-4.2:1 on the page greys), the "Built by" line and the admin's
// sidebar headings were below 4.5:1, the Filters and Full screen buttons lost their names on a phone (their label
// was display:none), and the showroom search had aria-expanded without the combobox role. This keeps them fixed.
// It catches what a machine can check (contrast, names, roles, ARIA); it is no substitute for a person with a screen
// reader. axe is read from a local copy, so nothing is fetched from the internet.
// setup once: cd .work/a11y && npm i --no-save axe-core@4.10.2      (the work folder is gitignored)
// usage: node pipeline/scripts/test_a11y.mjs <base url> <out dir>      (PORT: the browser's debugging port)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { launch, sleep } from "./cdp.mjs";

const [base, out] = process.argv.slice(2);
if (!base || !out) { console.error("usage: node test_a11y.mjs <base url> <out dir>"); process.exit(2); }
fs.mkdirSync(out, { recursive: true });
const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const axeFile = path.join(site, ".work/a11y/node_modules/axe-core/axe.min.js");
if (!fs.existsSync(axeFile)) { console.error(`axe-core not found at ${axeFile}\nsetup once: cd .work/a11y && npm i --no-save axe-core@4.10.2`); process.exit(2); }
const AXE = fs.readFileSync(axeFile, "utf8");

let failed = 0, passed = 0;
const check = (ok, msg) => { console.log(`  ${ok ? "ok  " : "FAIL"} ${msg}`); if (ok) passed++; else failed++; };
const products = (await (await fetch(`${base}/products.json`)).json()).products.filter((p) => !p.hidden);
// a product with more than one colour, and one of its later colours' own address (/p/<item code>...)
const many = products.find((p) => p.finishes.length > 1) || products[0];
const [a, b2] = products;
const PAGES = [
  ["catalogue", "/", "document.querySelectorAll('#grid .card').length > 0"],
  ["product", `/p/${many.id}`, "document.querySelector('model-viewer')?.loaded === true"],
  // the box Sangeetha Connect and sangeetha.com show the customer, with its colour dots on the 3D view
  ["product box (?embed)", `/p/${many.id}?embed`, "document.querySelector('model-viewer')?.loaded === true"],
  ["compare", `/compare?a=${a.id}&b=${b2.id}`, "window.__compare && window.__compare.sides.every((s) => !s.mv || s.mv.loaded)"],
  ["showroom", "/showroom?cap=4", "!!window.__showroom && !document.getElementById('loading')"],
  ["admin (demo)", "/admin?demo=1#/dashboard", "window.__admin?.page === 'dashboard'"],
  ["admin Milestones", "/admin#/orders", "document.getElementById('page')?.dataset.ready === 'orders'"],
  ["kiosk", `/kiosk?items=${a.id},${b2.id}&seconds=8&show=turn`, "!!window.__kiosk?.state()?.playing"],
  ["a product that isn't there", "/p/not-a-product", "document.readyState === 'complete'"],
];
const WIDTHS = [[390, 844, true, "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1"],
  [1366, 900, false, "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36"]];

const b = await launch({ profile: `${out}/prof`, port: +(process.env.PORT || 9631) });
for (const [w, h, mobile, ua] of WIDTHS) {
  console.log(`\n[${mobile ? "phone" : "laptop"} ${w}×${h}]`);
  await b.viewport(w, h, mobile, ua);
  for (const [name, at, ready] of PAGES) {
    await b.go(`${base}${at}`);
    const up = await b.waitFor(ready, 90000);
    await sleep(1200);
    if (!up) { check(false, `${name}: the page came up (${at})`); continue; }
    if (!(await b.evalJS("typeof window.axe"))?.startsWith("object")) await b.evalJS(AXE + "\n;0");
    const found = JSON.parse(await b.evalJS(`axe.run(document, { resultTypes: ["violations"], runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] } })
      .then((r) => JSON.stringify(r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.slice(0, 4).map((n) => n.target.join(" ") + ": " + n.failureSummary.replace(/\\s+/g, " ").slice(0, 160)) }))))
      .catch((e) => JSON.stringify([{ id: "axe-error", impact: "", nodes: [String(e)] }]))`));
    check(found.length === 0, `${name}: no WCAG A/AA problems axe can find${found.length ? "\n      " + found.map((v) => `${v.impact} ${v.id}: ${v.nodes.join(" | ")}`).join("\n      ") : ""}`);
  }
}
b.close();
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
