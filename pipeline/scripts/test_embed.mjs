// Tests the embed mode (/p/<id>?embed) two ways:
// 1. on its own: header and side panel hidden, the viewer fills the window, "View in your room" links to the full page
//    without ?embed, doors and Fill still work, no console errors;
// 2. inside an iframe on another origin (a mock retailer page): it loads, Fill works from inside the frame,
//    and the AR link opens the full page in a new tab;
// 3. the colours on the 3D view (the box Sangeetha Connect shows the customer), on the product with the most colours,
//    phone to laptop: all of them, in even rows, under the product with the part buttons, nothing on top of anything,
//    a tapped colour shown, named and carried into "View in your room".
// usage: node test_embed.mjs <site base url> <host page url> <out dir> [product id]
import fs from "node:fs";
import { launch, sleep } from "./cdp.mjs";
import { finishPath } from "../../site.js";

const [base, host, out, id = "lg-glt3426snpz"] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
// the page shows the first colour's address in the address bar (STANDARD.md section 2), so that is where it lands
const shown = JSON.parse(fs.readFileSync(new URL("../../products.json", import.meta.url), "utf8")).products.find((p) => p.id === id);
const at = encodeURI((shown && finishPath(shown, 0)) || `/p/${id}`);
let failed = 0;
const check = (ok, msg) => { console.log(`  ${ok ? "ok  " : "FAIL"} ${msg}`); if (!ok) failed++; };
const b = await launch({ profile: `${out}/prof`, port: +(process.env.PORT || 9471) });

console.log(`\n[${id}?embed on its own]`);
for (const [w, h, mobile] of [[900, 640, false], [390, 480, true]]) {
  await b.viewport(w, h, mobile);
  await b.go(`${base}/p/${id}?embed`);
  await b.waitFor("document.querySelector('model-viewer')?.loaded === true", 60000);
  await sleep(2500);
  const r = JSON.parse(await b.evalJS(`JSON.stringify({
    embed: document.documentElement.classList.contains('embed'),
    header: getComputedStyle(document.querySelector('header')).display,
    aside: getComputedStyle(document.querySelector('aside')).display,
    stage: document.getElementById('stage').getBoundingClientRect().height,
    open: getComputedStyle(document.getElementById('embedOpen')).display,
    href: document.getElementById('embedOpen').href,
    target: document.getElementById('embedOpen').target,
    scroll: document.documentElement.scrollHeight - innerHeight })`));
  check(r.embed && r.header === "none" && r.aside === "none", `${w}×${h}: header and side panel hidden`);
  check(Math.abs(r.stage - h) < 2 && r.scroll <= 1, `${w}×${h}: viewer fills the window (${r.stage} px), no scrolling`);
  check(r.open !== "none" && r.target === "_blank" && r.href.endsWith(at), `${w}×${h}: "View in your room" opens ${r.href} in a new tab`);
  await b.shot(`${out}/embed-${w}x${h}.png`);
}
// 3. the box a customer is shown (Sangeetha Connect, sangeetha.com): the product, its features and its colours, and
// nothing covering the product. Checked on the product with the most colours, phone to laptop
const catalogue = JSON.parse(fs.readFileSync(new URL("../../products.json", import.meta.url), "utf8")).products.filter((p) => !p.hidden);
const many = [...catalogue].sort((x, y) => y.finishes.length - x.finishes.length)[0];
const one = catalogue.find((p) => p.finishes.length === 1);
console.log(`\n[${many.id}?embed: ${many.finishes.length} colours on the 3D view]`);
const boxes = `JSON.stringify((() => {
  const box = (el) => { if (!el) return null; const r = el.getBoundingClientRect(), s = getComputedStyle(el);
    return r.width && r.height && s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > 0 ? { l: r.left, t: r.top, r: r.right, b: r.bottom } : null; };
  const dots = [...document.querySelectorAll('#colourDots button')];
  const rows = {}; for (const d of dots) { const t = Math.round(d.getBoundingClientRect().top); rows[t] = (rows[t] || 0) + 1; }
  return { colours: box(document.getElementById('colours')), parts: box(document.getElementById('parts')), viewer: box(document.querySelector('model-viewer')),
    open: box(document.getElementById('embedOpen')), feat: box(document.getElementById('btnShowFeat')), controls: box(document.querySelector('.controls')),
    dots: dots.length, inside: dots.every((d) => { const r = d.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight && r.width >= 24; }),
    rows: Object.values(rows), name: document.getElementById('colourName').textContent, pressed: dots.findIndex((d) => d.getAttribute('aria-pressed') === 'true'),
    views: [...document.querySelectorAll('.controls .view')].filter((v) => v.offsetWidth).length, w: innerWidth, h: innerHeight };
})())`;
const meet = (a, c) => a && c && a.l < c.r - 0.5 && c.l < a.r - 0.5 && a.t < c.b - 0.5 && c.t < a.b - 0.5;
for (const [w, h, mobile] of [[360, 520, true], [390, 560, true], [820, 600, true], [1280, 640, false]]) {
  await b.viewport(w, h, mobile);
  await b.go(`${base}/p/${many.id}?embed`);
  await b.waitFor("document.querySelector('model-viewer')?.loaded === true", 60000);
  await sleep(1500);
  const r = JSON.parse(await b.evalJS(boxes));
  check(r.colours && r.dots === many.finishes.length && r.inside, `${w}×${h}: all ${many.finishes.length} colours on the 3D view, inside the box (${r.dots} shown)`);
  check(Math.max(...r.rows) - Math.min(...r.rows) <= 1, `${w}×${h}: colour rows of even length (${r.rows.join(" + ")})`);
  check(r.name.includes(many.finishes[0].name) && r.pressed === 0, `${w}×${h}: names the colour shown ("${r.name}")`);
  check(r.colours && r.viewer && r.colours.t >= r.viewer.b - 0.5 && r.parts && r.parts.t >= r.colours.b - 0.5, `${w}×${h}: colours and part buttons under the product, not over it`);
  const clash = [["colours", "parts"], ["colours", "open"], ["colours", "feat"], ["colours", "controls"], ["feat", "controls"], ["open", "feat"], ["open", "controls"]].filter(([x, y]) => meet(r[x], r[y]));
  check(!clash.length, `${w}×${h}: no two buttons on top of each other${clash.length ? ` (${clash.map((c) => c.join("/")).join(", ")})` : ""}`);
  check(r.views === 0, `${w}×${h}: no Front/Side/Back/Top buttons`);
  await b.shot(`${out}/colours-${w}x${h}.png`);
}
// a colour tapped: shown at once, named, and "View in your room" opens that colour
const pick = Math.min(2, many.finishes.length - 1);
await b.evalJS(`document.querySelectorAll('#colourDots button')[${pick}].click()`);
await sleep(600);
const after = JSON.parse(await b.evalJS(`JSON.stringify({ variant: document.querySelector('model-viewer').variantName, name: document.getElementById('colourName').textContent,
  pressed: [...document.querySelectorAll('#colourDots button')].findIndex((d) => d.getAttribute('aria-pressed') === 'true'), href: document.getElementById('embedOpen').href, path: location.pathname })`));
const want = encodeURI(finishPath(many, pick));
check(after.variant === (many.finishes[pick].variant || null) && after.pressed === pick && after.name.includes(many.finishes[pick].name), `tapping ${many.finishes[pick].name} shows it and names it`);
check(after.href.endsWith(want) && !after.href.includes("embed") && after.path === want, `"View in your room" then opens ${want}`);
// a feature's card takes the colours' spot while it is open
await b.evalJS("window.__demo.showFeature(0)");
await sleep(900);
check(await b.evalJS("+getComputedStyle(document.getElementById('colours')).opacity === 0 && getComputedStyle(document.getElementById('colours')).pointerEvents === 'none'"), "a feature's card hides the colours while it is open");
await b.evalJS("window.__demo.closeFeature()");
await sleep(900);
check(await b.evalJS("+getComputedStyle(document.getElementById('colours')).opacity === 1"), "closing the card brings the colours back");
// one colour: no row; the full page: its colours stay in the side panel
await b.go(`${base}/p/${one.id}?embed`);
await b.waitFor("document.querySelector('model-viewer')?.loaded === true", 60000);
check(await b.evalJS("getComputedStyle(document.getElementById('colours')).display === 'none'"), `${one.id} (one colour): no colour row`);
await b.viewport(1280, 800, false);
await b.go(`${base}/p/${many.id}`);
await b.waitFor("document.querySelector('model-viewer')?.loaded === true", 60000);
check(await b.evalJS("getComputedStyle(document.getElementById('colours')).display === 'none' && document.querySelectorAll('#swatches .swatch').length === " + many.finishes.length), "the full page keeps its colours in the side panel only");
// the kiosk's frames (?embed&kiosk=1) dress themselves: no colour row, the set views still there
await b.go(`${base}/p/${many.id}?embed&kiosk=1`);
await b.waitFor("document.querySelector('model-viewer')?.loaded === true", 60000);
check(await b.evalJS("getComputedStyle(document.getElementById('colours')).display === 'none' && !document.documentElement.classList.contains('customer-box') && [...document.querySelectorAll('.controls .view')].filter((v) => v.offsetWidth).length === 4"), "the kiosk's frame stays as it was (no colour row, set views kept)");

await b.viewport(900, 640, false);
await b.go(`${base}/p/${id}?embed`);
await b.waitFor("document.querySelector('model-viewer')?.loaded === true", 60000);
await sleep(2500);
await b.evalJS("document.getElementById('part-organise')?.click()");
await sleep(12000);
check(await b.evalJS("window.__organise?.isFull() === true"), "Fill the fridge works in embed mode");
check(await b.evalJS("Object.values(window.__demo.state).filter(Boolean).length >= 2"), "doors opened in embed mode");
check(await b.evalJS("!/embed/.test(document.querySelector('#btnWhatsApp').href)"), "shared links drop ?embed");
await b.shot(`${out}/embed-full.png`);

console.log(`\n[inside an iframe on ${host}]`);
const opened = [];
for (const ev of ["Target.targetCreated", "Target.targetInfoChanged"]) b.on(ev, (p) => { if (p.targetInfo.type === "page" && p.targetInfo.url) opened.push(p.targetInfo.url); });
await b.send("Target.setDiscoverTargets", { discover: true });
await b.viewport(1366, 900, false);
await b.go(host);
// the frame can take a while to attach on a busy machine, and the page puts its colour's address in only once its
// script has run: waiting for any /p/ address caught the frame before that on a slow Mac
let child;
const landed = () => child?.url?.includes(`${at}?embed`);
for (let t = 0; t < 60 && !landed(); t++) {
  child = (await b.send("Page.getFrameTree")).result.frameTree.childFrames?.[0]?.frame;
  if (!landed()) await sleep(500);
}
check(!!child && child.url.includes(`${at}?embed`) && new URL(child.url).origin !== new URL(host).origin, `the frame is on another origin (${child?.url})`);
const world = await b.send("Page.createIsolatedWorld", { frameId: child.id, worldName: "t" });
const ctx = world.result.executionContextId;
const inFrame = async (expr) => (await b.send("Runtime.evaluate", { expression: expr, contextId: ctx, returnByValue: true, userGesture: true })).result?.result?.value;
let ready = false;
for (let t = 0; t < 60 && !ready; t++) { ready = await inFrame("!!document.getElementById('part-organise')"); if (!ready) await sleep(1000); }
check(ready, "the 3D model loads inside the frame (Fill button appeared)");
check(await inFrame("document.documentElement.classList.contains('embed')"), "embed layout inside the frame");
await sleep(1500);
await b.shot(`${out}/host-closed.png`);
await inFrame("document.getElementById('part-organise').click()");
await sleep(12000);
check(await inFrame("document.getElementById('part-organise').textContent.includes('Empty')"), "Fill works from inside the frame");
await b.shot(`${out}/host-full.png`);
await inFrame("document.getElementById('embedOpen').click()");
await sleep(2500);
const tabs = [...new Set(opened)].filter((u) => !u.startsWith(host));
check(tabs.some((u) => u.endsWith(at)), `tapping "View in your room" opened the full page in a new tab (${tabs.join(", ") || "nothing"})`);
const errs = b.logs.filter((l) => /EXCEPTION|Uncaught/.test(l));
check(errs.length === 0, errs.length ? `errors: ${errs.slice(0, 2).join(" | ")}` : "no page errors");
b.close();
console.log(`\n${failed} failed checks`);
process.exit(failed ? 1 : 0);
