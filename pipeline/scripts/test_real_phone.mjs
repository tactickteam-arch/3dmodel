// AR as a person meets it on a real phone: the first visit, on mobile data, with a tap as soon as the button shows.
// The other AR tests open a product, wait until all of it has loaded, then tap: on 28 Dec 2026 they all passed while
// some products opened in AR for real people and others did not. The line here is slow (250 ms, 4 Mbps by default), the
// phone is half as fast as this Mac, taps are real touches, and nothing the test does counts as another tap.
//
// Android (Chrome's camera view, xr_phone.js as the phone):
//  - a tap as soon as the button shows opens the camera, says how far the product has got, and the outline and Place
//    here come by themselves once it is in, even if the phone stops the page's own frames while the camera is on;
//  - Place here stands (or hangs) it exactly on the spot under the dot, at real size;
//  - a plain or shiny floor, where the phone finds nothing: after a few seconds Place here works on an estimate, and the
//    product settles onto the real floor, where it was pointed, once the phone finds it;
//  - a floor that was found and lost again keeps working; a plain wall is marked at its foot;
//  - a floor the phone puts 0.94 m too low (an iPhone did, on 29 Dec 2026, and Apple's own view stood a fridge on it: it
//    looked a metre tall): it is never used, for a product on the floor or for the wall above it, and the height is right;
//  - leaving before the product is in, and a camera that is refused, leave the next tap working.
// iPhone (Safari; the link that opens Apple's AR view is caught, not followed):
//  - an early tap shows its progress on the button, then opens Apple's view once, with the finished file;
//  - a tap once the page has settled opens it at once; a colour picked is the colour that opens;
//  - a download that fails still opens it, from the plain address.
// It writes pictures of the camera view to the out folder: look at them.
// usage: node test_real_phone.mjs <base url> <out dir> <product id> [...]   (PORT and PORT+1: the two browsers)
//   ONLY=android|iphone; NET=ms,Mbps (250,4) and CPU=times slower (2) set the phone and its line;
//   STEPS=first does only the first visit with its early tap, on both phones: quick enough to run over every product
//   (with GPU=1, which draws on this Mac's own graphics chip: about 5 s a product)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { launch, sleep } from "./cdp.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const [base, outArg, ...ids] = process.argv.slice(2);
if (!base || !outArg || !ids.length) { console.error("usage: node test_real_phone.mjs <base url> <out dir> <product id> [...]"); process.exit(2); }
const out = path.resolve(outArg);
fs.mkdirSync(out, { recursive: true });
const ONLY = process.env.ONLY || "";
const [LAT, MBPS] = (process.env.NET || "250,4").split(",").map(Number), CPU = Number(process.env.CPU || 2), FIRST = process.env.STEPS === "first";
const { products } = await (await fetch(`${base}/products.json`)).json();

let failed = 0, passed = 0;
const lines = [];
const log = (s) => { console.log(s); lines.push(s); };
const check = (ok, msg) => { log(`  ${ok ? "ok  " : "FAIL"} ${msg}`); if (ok) passed++; else failed++; return !!ok; };

const ANDROID = "Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1";
// what the page shows and what model-viewer's camera view holds, read without touching either
const SEE = `window.__see = () => {
  const $ = (id) => document.getElementById(id), mv = document.querySelector("model-viewer"), up = (id) => !!$(id) && !$(id).classList.contains("hide");
  const sym = (o, n) => { for (; o; o = Object.getPrototypeOf(o)) { const s = Object.getOwnPropertySymbols(o).find((x) => x.description === n); if (s) return s; } };
  const R = mv?.[sym(mv, "renderer")]?.arRenderer, S = R?.presentedScene, x = window.__phone?.state;
  // where the product itself is: the middle of its feet (or of its back, on a wall), and its size in cm
  const B = S?.model && S.boundingBox, mid = (k) => (B.min[k] + B.max[k]) / 2, W = R?.placeOnWall;
  const v = B && S.target.localToWorld(S.target.position.clone().set(mid("x"), W ? mid("y") : B.min.y, W ? B.min.z : mid("z"))), k = B && S.target.getWorldScale(S.target.position.clone());
  return { t: performance.now(), session: !!x?.session, asked: x?.asked || 0, ar: mv?.getAttribute("ar-status") || "", in: !!mv?.loaded,
    aiming: !!$("arUi")?.classList.contains("aiming"), placed: !!$("arUi")?.classList.contains("placed"),
    place: $("arPlace")?.disabled === false ? $("arPlace").textContent : "", say: $("arStatus")?.classList.contains("gone") ? "" : $("arStatus")?.textContent || "",
    model: !!S?.model, shown: !!S?.model?.visible, box: (R?.placementBox?.goalOpacity || 0) > 0, scale: R?.goalScale ?? null, light: !!S?.environment,
    goal: R?.goalPosition ? [R.goalPosition.x, R.goalPosition.y, R.goalPosition.z] : null, at: S?.pivot ? [S.pivot.position.x, S.pivot.position.y, S.pivot.position.z] : null, yaw: R?.goalYaw ?? null,
    base: v ? [v.x, v.y, v.z] : null, size: B ? ["x", "y", "z"].map((a) => (B.max[a] - B.min[a]) * k[a] * 100) : null,
    btn: $("btnAR")?.innerText.trim() || "", prompt: up("arPrompt") ? $("arPromptTitle").textContent + " / " + $("arPromptGo").innerText.trim() : "", sheet: up("sheet") ? $("sheetTitle")?.textContent || "sheet" : "",
    toast: $("toast")?.classList.contains("show") ? $("toast").textContent : "", sv: window.__sceneViewer || "", links: window.__arLinks || [], said, ready: !!window.__demo };
};
// everything the AR button has said, noted inside the page as it changes: asked from outside, a busy Mac misses some of it
const said = [];
new MutationObserver(() => { const t = document.getElementById("btnAR")?.textContent.replace(/\\s+/g, " ").trim(); if (t && said.at(-1) !== t) said.push(t); }).observe(document, { subtree: true, childList: true, characterData: true });`;
// Safari on an iPhone, and the link it would open Apple's AR view with
const SAFARI = `(() => {
  const orig = DOMTokenList.prototype.supports;
  DOMTokenList.prototype.supports = function (t) { return t === "ar" ? true : orig.call(this, t); };
  Object.defineProperty(navigator, "platform", { get: () => "iPhone" });
  Object.defineProperty(navigator, "maxTouchPoints", { get: () => 5 });
  Object.defineProperty(navigator, "xr", { value: undefined, configurable: true });
  window.__arLinks = [];
  const click = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () { if (this.rel !== "ar") return click.call(this); window.__arLinks.push({ t: performance.now(), href: this.href, usdz: this.dataset.usdz || "", download: this.download || "", img: this.children.length === 1 && this.firstElementChild.tagName === "IMG" }); };
})();`;

async function phone(kind, port) {
  const b = await launch({ port, profile: `${out}/prof-${kind}-${port}` });
  // look without counting as a touch: Runtime.evaluate with userGesture (evalJS) would keep Chrome's tap permission alive
  const peek = async (expression) => {
    const r = await b.send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true, userGesture: false });
    if (r.result?.exceptionDetails) return { __error: r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text };
    return r.result?.result?.value;
  };
  const see = () => peek("window.__see ? __see() : {}");
  const until = async (test, ms, every = 100) => { const t0 = Date.now(); for (;;) { const s = await see(); if (s && !s.__error && test(s)) return { ...s, ms: Date.now() - t0 }; if (Date.now() - t0 > ms) return null; await sleep(every); } };
  // once it has stopped gliding to its spot (model-viewer eases it there)
  const still = async () => { let a = await see(); for (let i = 0; i < 25; i++) { await sleep(200); const c = await see(); if (c.base && a.base && off(c.base, a.base) < 0.0005) return c; a = c; } return a; };
  const tap = async (id) => {
    await peek(`document.getElementById(${JSON.stringify(id)}).scrollIntoView({ block: "center", behavior: "instant" })`);
    await sleep(120);
    const r = await peek(`(() => { const r = document.getElementById(${JSON.stringify(id)}).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, r.height]; })()`);
    if (!(r?.[2] > 0)) return false;
    await b.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: r[0], y: r[1] }] });
    await b.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    return true;
  };
  await b.send("Network.enable");
  if (kind === "android") await b.send("Page.addScriptToEvaluateOnNewDocument", { source: fs.readFileSync(`${HERE}/xr_phone.js`, "utf8") });
  await b.send("Page.addScriptToEvaluateOnNewDocument", { source: (kind === "iphone" ? SAFARI : "") + SEE });
  await b.viewport(390, 844, true, kind === "android" ? ANDROID : IPHONE);
  // a first visit on mobile data: nothing kept from before
  const firstVisit = async (url) => {
    await b.send("Page.navigate", { url: "about:blank" });
    await b.send("Network.clearBrowserCache");
    await b.send("Storage.clearDataForOrigin", { origin: new URL(base).origin, storageTypes: "all" });
    await b.send("Network.emulateNetworkConditions", { offline: false, latency: LAT, downloadThroughput: MBPS * 1e6 / 8, uploadThroughput: 1e6 / 8 });
    await b.send("Emulation.setCPUThrottlingRate", { rate: CPU });
    b.logs.length = 0;
    await b.send("Page.navigate", { url });
    const t0 = Date.now();
    for (let i = 0; i < 300; i++) { if (await peek("(() => { const e = document.getElementById('btnAR'); return !!e && e.getBoundingClientRect().height > 0; })()")) break; await sleep(50); }
    return Date.now() - t0;
  };
  const fast = async () => { await b.send("Network.emulateNetworkConditions", { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }); await b.send("Emulation.setCPUThrottlingRate", { rate: 1 }); };
  return { ...b, peek, see, until, still, tap, firstVisit, fast };
}
const s1 = (ms) => `${(ms / 1000).toFixed(1)} s`;
const off = (a, b) => (a && b ? Math.hypot(...a.map((v, i) => v - b[i])) : Infinity);
const errorsOf = (b) => b.logs.filter((l) => /EXCEPTION|TypeError|ReferenceError/.test(l) && !/^\[warning\] iPhone file/.test(l)); // (the test's own failed download)

async function android(b, p) {
  const wall = p.placement === "wall", W = -2.4, F = -1.35;
  const aim = (from, to) => b.peek(`__phone.aim(${JSON.stringify(from)}, ${JSON.stringify(to)})`);
  const state = (o) => b.peek(`Object.assign(__phone.state, ${JSON.stringify(o)})`);
  const spot = wall ? [0.25, 0.55, W] : [0.2, F, -2.1];
  const eye = [0, 0, 0];

  // 1. first visit on mobile data, a tap as soon as the button shows, and a phone that stops the page's own frames
  const shown = await b.firstVisit(`${base}/p/${p.id}`);
  await state({ pageFrames: false, wall: wall ? W : null });
  await aim(eye, spot);
  await b.tap("btnAR");
  let open = await b.until((s) => s.session || s.prompt || s.sheet || s.sv, 20000);
  if (open?.prompt) { log(`       (asked for one more tap: ${open.prompt})`); await b.tap("arPromptGo"); open = await b.until((s) => s.session, 5000); }
  if (!check(open?.session, `a tap as soon as the button shows (${s1(shown)} into the first visit) opens the camera${open ? `, ${s1(open.ms)} after the tap` : ""}${open?.sheet || open?.sv ? `: instead it opened "${open.sheet || open.sv.slice(0, 60)}"` : ""}`)) return;
  let s = await b.see();
  if (!s.in) {
    const w = await b.until((x) => /Bringing in/.test(x.say) || x.in, 4000);
    check(/Bringing in the .+Point the phone at the (wall|floor)/s.test(w?.say || "") || w?.in, `while it is on its way the camera view says so ("${(w?.say || "").split("\n")[0]}") and Place here waits`);
    await b.shot(`${out}/${p.id}-1-wait.jpg`);
  }
  s = await b.until((x) => x.in && x.aiming && x.place === "Place here" && x.box, 60000);
  if (!check(s, `the outline and Place here come by themselves${s ? `, ${s1(s.ms)} after the camera opened` : ""} (with the page's own frames stopped)`)) { log(`       ${JSON.stringify(await b.see()).slice(0, 400)}`); return; }
  check(s.light && !s.shown, `it has its light, and only its outline shows until it is placed`);
  await b.fast();
  await sleep(500);
  await b.shot(`${out}/${p.id}-2-aim.jpg`);
  const hit = await b.peek("__phone.centreHit()"), cm = ["w", "h"].map((k) => parseFloat(p.size[k]));
  await b.tap("arPlace");
  s = await b.until((x) => x.placed, 3000);
  s = await b.still();
  check(s.placed && s.shown && off(s.base, hit) < 0.01, `Place here ${wall ? "hangs it on" : "stands it on"} the spot under the dot, ${(off(s.base, hit) * 1000).toFixed(0)} mm off`);
  check(cm.every((c, i) => Math.abs(s.size[i] - c) < 0.03 * c + 1), `at real size: ${s.size.slice(0, 2).map((x) => x.toFixed(1)).join(" × ")} cm wide and high, ${cm.join(" × ")} cm by its maker`);
  await b.shot(`${out}/${p.id}-3-placed.jpg`);
  if (FIRST) { await b.peek("__phone.state.session?.end()"); const e = errorsOf(b); return void check(!e.length, `no errors on the page${e.length ? `: ${e[0].slice(0, 200)}` : ""}`); }
  await b.peek("__phone.state.session.end()");
  await sleep(900);
  await b.peek("document.querySelector('model-viewer').scrollIntoView({ block: 'center', behavior: 'instant' })");
  await sleep(500);
  const view = await b.peek("(() => { const mv = document.querySelector('model-viewer'), t = mv.getCameraTarget(), c = mv.getBoundingBoxCenter(); return Math.hypot(t.x - c.x, t.y - c.y, t.z - c.z); })()");
  check(view < 0.05, `back on the page, the 3D view is centred on the product (${(view * 100).toFixed(0)} cm off)`);
  await b.shot(`${out}/${p.id}-3b-back.jpg`);

  // 2. the camera refused once: a card that says why, and the next try works
  await state({ refuse: "NotAllowedError", pageFrames: true });
  await b.tap("btnAR");
  s = await b.until((x) => x.prompt, 4000);
  check(/didn.t open/.test(s?.prompt || "") && !s.session, `a refused camera says why and offers another try ("${s?.prompt || "nothing"}")`);
  await state({ refuse: null });
  if (s?.prompt) await b.tap("arPromptGo");
  s = await b.until((x) => x.session && x.aiming && x.in, 5000);
  check(s, "and that try opens the camera, with the dot");

  if (!wall) {
    // 3. a plain floor: nothing is found, the phone is held higher than the estimate, then the real floor turns up
    await b.peek("__phone.state.session?.end()");
    await sleep(500);
    await state({ floorFound: false });
    const high = [0, 0.2, 0];
    await aim(high, [0.3, F, -2]);
    await b.tap("btnAR");
    s = await b.until((x) => x.session && x.aiming, 5000);
    check(s && !s.place, "a floor the phone can't see: it asks to move the phone slowly first");
    s = await b.until((x) => x.place === "Place here" && x.box, 8000);
    check(s && /estimate/.test(s.say), `then Place here works all the same${s ? `, after ${s1(s.ms)}` : ""}, and says it is an estimate`);
    await sleep(300);
    await b.shot(`${out}/${p.id}-4-estimate.jpg`);
    await b.tap("arPlace");
    s = await b.until((x) => x.placed && x.shown, 3000);
    check(s, "it stands there");
    await state({ floorFound: true });
    await sleep(300);
    s = await b.still();
    check(off(s.base, [0.3, F, -2]) < 0.02, `and settles on the real floor, where it was pointed, once the phone finds it (${(off(s.base, [0.3, F, -2]) * 1000).toFixed(0)} mm off)`);
    // 4. found, then lost: a bright patch or a hand in the way
    await b.tap("arMove");
    await sleep(400);
    await state({ floorFound: false });
    await aim(high, [-0.4, F, -2.4]);
    await sleep(300);
    s = await b.still();
    check(s.place === "Place here" && s.box && off(s.base, [-0.4, F, -2.4]) < 0.02, `a floor found and lost again: the outline still follows the dot (${(off(s.base, [-0.4, F, -2.4]) * 1000).toFixed(0)} mm off)`);
    // 5. a floor found far too low: the phone in a hand 1.29 m above the real floor says it is 2.23 m above it
    await b.peek("__phone.state.session?.end()");
    await sleep(500);
    const hand = [0, F + 1.29, 0], tall = parseFloat(p.size.h) / 100;
    // how tall the product looks next to the room: its height over its distance, against the same product on the real floor
    const looks = (x) => { const real = hand[1] - F, d = hand[1] - x.base[1]; return (real / d) * 100; };
    await state({ floorFound: true, floorLow: 0.94 });
    await aim(hand, [0.2, F, -1.7]);
    await b.tap("btnAR");
    s = await b.until((x) => x.session && x.aiming, 5000);
    const early = await b.until((x) => x.place === "Place here", 2500);
    check(s && !early, `a floor 2.23 m under a phone in the hand can't be right: Place here waits instead of using it${early ? ` (it lit up, ${((hand[1] - early.goal[1])).toFixed(2)} m down)` : ""}`);
    s = early || await b.until((x) => x.place === "Place here" && x.box, 8000);
    if (s) { await sleep(300); await b.shot(`${out}/${p.id}-5-toolow.jpg`); await b.tap("arPlace"); s = await b.until((x) => x.placed && x.shown, 3000); s = await b.still(); }
    check(s && Math.abs(s.base[1] - F) < 0.1, `placed all the same, its feet are ${s ? Math.abs((s.base[1] - F) * 100).toFixed(0) : "?"} cm from the real floor: the ${(tall * 100).toFixed(0)} cm product looks ${s ? (tall * looks(s)).toFixed(0) : "?"} cm tall`);
    await sleep(600);
    s = await b.still();
    check(Math.abs(s.base[1] - F) < 0.1, "and it doesn't drop to the wrong floor afterwards");
    await state({ floorLow: 0 });
    await sleep(300);
    s = await b.still();
    check(off(s.base, [0.2, F, -1.7]) < 0.02, `once the phone has its floor right, it settles on it, where it was pointed (${(off(s.base, [0.2, F, -1.7]) * 1000).toFixed(0)} mm off)`);
  } else {
    // 3. a plain wall: marked at its foot, then the outline goes up it
    await b.peek("__phone.state.session?.end()");
    await sleep(500);
    await state({ wallFound: false });
    await aim(eye, spot);
    await b.tap("btnAR");
    s = await b.until((x) => /hard for the phone to see/.test(x.say) && /wall/.test(x.say), 10000);
    check(s, `a wall the phone can't see: after ${s ? s1(s.ms) : "10 s"} it asks for the line where the wall meets the floor`);
    await b.shot(`${out}/${p.id}-4-mark.jpg`);
    await aim(eye, [0, F, W]);
    s = await b.until((x) => x.place === "Mark the wall", 3000);
    check(s && !s.box, "with the dot on that line, Mark the wall lights up");
    await b.shot(`${out}/${p.id}-5-foot.jpg`);
    await b.tap("arPlace");
    await aim(eye, spot);
    s = await b.until((x) => x.place === "Place here" && x.box, 3000);
    if (s) s = await b.still();
    check(s && off(s.base, spot) < 0.03, `then its outline is on the wall under the dot (${s ? (off(s.base, spot) * 1000).toFixed(0) : "?"} mm off)`);
    await sleep(300);
    await b.shot(`${out}/${p.id}-6-marked.jpg`);
    await b.tap("arPlace");
    s = await b.until((x) => x.placed && x.shown, 3000);
    await state({ wallFound: true });
    await sleep(300);
    s = await b.still();
    check(s.placed && off(s.base, spot) < 0.02, `and it hangs there (${(off(s.base, spot) * 1000).toFixed(0)} mm off)`);
    // 4. the same wall, over a floor the phone puts far too low: marked on that floor it would be 1.7 m too far off
    await b.peek("__phone.state.session?.end()");
    await sleep(500);
    await state({ wallFound: false, floorLow: 0.94 });
    await aim(eye, [0, F, -1.2]);
    await b.tap("btnAR");
    s = await b.until((x) => /hard for the phone to see|line where it meets the floor/.test(x.say) || x.place === "Mark the wall", 10000);
    await aim(eye, [0, F, W]);
    s = await b.until((x) => x.place === "Mark the wall", 3000);
    if (s) await b.tap("arPlace");
    await aim(eye, spot);
    s = s && await b.until((x) => x.place === "Place here" && x.box, 3000);
    if (s) s = await b.still();
    check(s && off(s.base, spot) < 0.03, `a floor 0.94 m too low is not used to find the wall: its outline is where the dot points (${s ? (off(s.base, spot) * 100).toFixed(0) : "?"} cm off)`);
    await state({ wallFound: true, floorLow: 0 });
  }
  await b.peek("__phone.state.session?.end()");
  await sleep(300);

  // 5. left before the product was in, then opened again
  await b.firstVisit(`${base}/p/${p.id}`);
  await state({ wall: wall ? W : null });
  await aim(eye, spot);
  await b.tap("btnAR");
  open = await b.until((x) => x.session, 12000);
  if (open?.session && !open.in) {
    await b.peek("__phone.state.session.end()");
    await sleep(500);
    s = await b.see();
    check(!s.session && !s.aiming, "leaving the camera before the product is in goes back to the page");
    await b.tap("btnAR");
    s = await b.until((x) => x.session && x.aiming && x.place === "Place here" && x.box, 60000);
    check(s, `and the next tap opens it again and gets to Place here${s ? ` (${s1(s.ms)})` : ""}`);
  }
  await b.peek("__phone.state.session?.end()");
  const errs = errorsOf(b);
  check(!errs.length, `no errors on the page${errs.length ? `: ${errs[0].slice(0, 200)}` : ""}`);
}

async function iphone(b, p) {
  const n = (p.finishes || []).length;
  const right = (l, i) => l.usdz.replace(/^.*\/models/, "/models").startsWith(p.finishes[i].usdz) && /#allowsContentScaling=0&custom=https/.test(l.href) && l.img;
  // 1. first visit on mobile data, a tap as soon as the button shows
  const shown = await b.firstVisit(`${base}/p/${p.id}`);
  await b.tap("btnAR");
  let s = await b.until((x) => x.links.length || x.sheet || x.prompt, 90000, 60);
  if (!check(s?.links.length, `a tap as soon as the button shows (${s1(shown)} into the first visit) opens Apple's AR view${s ? `, ${s1(s.ms)} after the tap` : ""}`)) { log(`       ${JSON.stringify(await b.see()).slice(0, 300)}`); return; }
  const small = (Object.values(await b.peek("window.s3dPage?.usdz || {}"))[0]?.[1] || 0) < 500000; // in one piece, too quick for a percentage
  // (open within half a second, there was nothing to say)
  const seen = s.said.filter((t) => /^Opening AR…/.test(t));
  check(s.ms < 500 || seen.some((x) => small || s.ms < 4000 || /\d+%/.test(x)), `meanwhile the button says ${s.ms < 4000 ? "it is opening" : "how far it has got"} (${seen.slice(0, 2).join(", ")} … ${seen.at(-1) || "nothing"})`);
  await sleep(800);
  s = await b.see();
  check(s.links.length === 1 && s.links[0].href.startsWith("blob:") && s.links[0].download && right(s.links[0], 0), `one opening, with the finished file, real size and the banner (${s.links[0].href.slice(0, 5)}…)`);
  check(!/Opening/.test(s.btn), `the button says "${s.btn}" again`);
  // the file handed over is the file on the server, whole
  const same = await b.peek(`(async () => { const l = __arLinks[0]; const [a, c] = await Promise.all([fetch(l.href.split("#")[0]), fetch(l.usdz)].map((q) => q.then((r) => r.blob()))); const h = async (x) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", await x.arrayBuffer()))].join(); return { type: a.type, size: a.size, same: (await h(a)) === (await h(c)) }; })()`);
  check(same?.same && same.type === "model/vnd.usdz+zip", `the file is whole and is the server's (${same ? `${(same.size / 1048576).toFixed(1)} MB, ${same.type}` : "unreadable"})`);
  if (FIRST) { const e = errorsOf(b); return void check(!e.length, `no errors on the page${e.length ? `: ${e[0].slice(0, 200)}` : ""}`); }
  // 2. a second tap, and a colour picked, once the page has settled
  await b.fast();
  await b.tap("btnAR");
  s = await b.until((x) => x.links.length === 2, 3000);
  check(s, `a second tap opens it at once${s ? ` (${s.ms} ms)` : ""}`);
  if (n > 1) {
    await b.peek(`__demo.chooseFinish(${n - 1})`);
    await sleep(2500);
    await b.tap("btnAR");
    s = await b.until((x) => x.links.length === 3, 8000);
    check(s && s.links[2].href.startsWith("blob:") && right(s.links[2], n - 1), `the colour picked (${p.finishes[n - 1].name}) is the one that opens${s ? ` (${s.ms} ms after the tap)` : ""}`);
  }
  // 3. the page can't fetch the file: Safari gets the plain address and fetches it itself
  await b.send("Network.setBlockedURLs", { urls: ["*/models/usdz/*"] });
  await b.firstVisit(`${base}/p/${p.id}`);
  await b.fast();
  await b.until((x) => x.ready && x.in, 30000);
  await b.tap("btnAR");
  s = await b.until((x) => x.links.length, 60000);
  check(s && /^https?:/.test(s.links[0].href) && s.links[0].href.includes(p.finishes[0].usdz), `a download that fails still opens it, from the plain address${s ? ` (${s1(s.ms)})` : ""}`);
  await b.send("Network.setBlockedURLs", { urls: [] });
  const errs = errorsOf(b);
  check(!errs.length, `no errors on the page${errs.length ? `: ${errs[0].slice(0, 200)}` : ""}`);
}

const PORT = Number(process.env.PORT || 9470);
const runs = [ONLY !== "iphone" && ["android", android, PORT], ONLY !== "android" && ["iphone", iphone, PORT + 1]].filter(Boolean);
// the two phones are separate browsers, so they run side by side, each keeping its own notes
await Promise.all(runs.map(async ([kind, fn, port]) => {
  const b = await phone(kind, port);
  for (const id of ids) {
    const p = products.find((x) => x.id === id);
    log(`${kind === "android" ? "Android" : "iPhone"} · ${id}`);
    if (!p) { check(false, "no such product"); continue; }
    try { await fn(b, p); } catch (err) { check(false, `the test stopped: ${err.message}`); }
  }
  b.close();
}));
log(`\n${passed} passed, ${failed} failed`);
fs.writeFileSync(`${out}/report.txt`, lines.join("\n") + "\n");
process.exit(failed ? 1 : 0);
