// Every way into AR on a phone (24 Dec 2026: "when I press AR nothing is happening"), with stand-in phones
// (xr_phone.js), not real devices or ARCore/ARKit:
//  - Android Chrome, the page on its own: View in AR opens the camera, the dot, the real-size outline, Place here;
//  - opened with #ar (from a frame or the App Clip): a View in AR card, one tap into the same AR;
//  - inside a store app's frame on another origin (pipeline/testpages/frame-*.html): AR starts right there when the
//    frame allows camera AR and full screen; otherwise the product opens in a new tab with AR one tap away, and in an
//    app that can't open tabs (window.open gives nothing) the app's own page moves to the product;
//  - iPhone inside Needle's App Clip (WebXR on ARKit; here the stand-in with an iPhone user agent): the same point-and-place;
//    the App Clip says "sessiongranted", before or after the page's code is in, and the camera then opens without a tap,
//    also when its WebXR lacks the parts model-viewer takes for granted; an AR that can't start says why;
//  - iPhone Safari in a frame: Quick Look straight from the frame; if nothing took the screen, a card offers the page;
//  - iPhone Safari: ?ar=appclip goes to the App Clip, by Apple's own link, with the product's plain address and the colour
//    chosen, and comes back to this page after it; the normal link opens Quick Look as before.
// usage: node test_ar_entry.mjs <site base url> <second origin of the same server, for the frames> <out dir> [product id]
//   e.g. node serve.mjs <repo> 8783 <repo>/pipeline/testpages, then http://localhost:8783 http://127.0.0.1:8783
import fs from "node:fs";
import { launch, sleep } from "./cdp.mjs";
import { finishPath, finishSlug } from "../../site.js";
const REPO = new URL("../..", import.meta.url).pathname.replace(/\/$/, "");
const [base, alt, out, id = "samsung-rt34hg5a42bxhl"] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const product = JSON.parse(fs.readFileSync(`${REPO}/products.json`, "utf8")).products.find((p) => p.id === id);
const at = encodeURI(finishPath(product, 0));
const wall = product.placement === "wall", where = wall ? "wall" : "floor";
const XR = fs.readFileSync(`${REPO}/pipeline/scripts/xr_phone.js`, "utf8");
const ANDROID = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1";
let failed = 0;
const check = (ok, msg) => { console.log(`  ${ok ? "ok  " : "FAIL"} ${msg}`); if (!ok) failed++; return ok; };
const b = await launch({ profile: `${out}/prof`, port: +(process.env.PORT || 9561), flags: ["--disable-site-isolation-trials"] });
const opened = [];
for (const ev of ["Target.targetCreated", "Target.targetInfoChanged"]) b.on(ev, (p) => { if (p.targetInfo.type === "page" && p.targetInfo.url && !p.targetInfo.url.startsWith(alt)) opened.push(p.targetInfo.url); });
await b.send("Target.setDiscoverTargets", { discover: true });
const ctx = new Map(); // frame id -> its page's own script world
b.on("Runtime.executionContextCreated", (p) => { if (p.context.auxData?.isDefault) ctx.set(p.context.auxData.frameId, p.context.id); });
const needle = [];
await b.send("Fetch.enable", { patterns: [{ urlPattern: "https://appclip.apple.com/*" }, { urlPattern: "https://appclip.needle.tools/*" }] });
b.on("Fetch.requestPaused", (p) => { needle.push(p.request.url); b.send("Fetch.fulfillRequest", { requestId: p.requestId, responseCode: 200, responseHeaders: [{ name: "Content-Type", value: "text/html" }], body: Buffer.from("<p>App Clip stand-in</p>").toString("base64") }); });
let scripts = [];
const setup = async (ua, extra = []) => {
  for (const s of scripts) await b.send("Page.removeScriptToEvaluateOnNewDocument", { identifier: s });
  scripts = [];
  for (const src of extra) scripts.push((await b.send("Page.addScriptToEvaluateOnNewDocument", { source: src })).result.identifier);
  await b.viewport(390, 844, true, ua);
};
const status = (e = "") => b.evalJS(`document.querySelector('model-viewer')?.getAttribute('ar-status')`);
const loaded = () => b.waitFor("document.querySelector('model-viewer')?.loaded === true && !!window.__demo", 90000);
const childFrame = async () => { for (let t = 0; t < 80; t++) { const f = (await b.send("Page.getFrameTree")).result.frameTree.childFrames?.[0]?.frame; if (f?.url?.includes("/p/")) return f; await sleep(500); } };
const inFrame = async (f, expr) => (await b.send("Runtime.evaluate", { expression: expr, contextId: ctx.get(f.id), returnByValue: true, userGesture: true, awaitPromise: true })).result?.result?.value;
const leave = () => b.evalJS("document.querySelector('model-viewer').shadowRoot.querySelector('.slot.exit-webxr-ar-button')?.click()");
const placeFlow = async (label, look = null) => {
  check(await b.waitFor("document.querySelector('model-viewer').getAttribute('ar-status') === 'session-started'", 12000), `${label}: AR starts (camera view)`);
  check(await b.waitFor("document.getElementById('arUi').classList.contains('aiming')", 8000), `${label}: the dot and "Point the dot at the ${where}" show`);
  // a unit that hangs is aimed at a wall, the rest at the floor
  await b.evalJS(wall ? "window.__phone.state.wall = -2.2; window.__phone.aim([0,0,0],[0.15,0.55,-2.2]); window.__phone.state.floorFound = true"
    : "window.__phone.aim([0,0,0],[0.2,-1.35,-1.6]); window.__phone.state.floorFound = true");
  check(await b.waitFor("!document.getElementById('arPlace').disabled", 8000), `${label}: the ${where} is found, the real-size outline follows the dot, Place here lights up`);
  await b.shot(`${out}/${label.replace(/\W+/g, "-")}-aim.png`);
  await look?.("aim");
  await b.evalJS("document.getElementById('arPlace').click()");
  check(await b.waitFor("document.getElementById('arUi').classList.contains('placed')", 6000), `${label}: Place here ${wall ? "hangs" : "stands"} it on that spot`);
  await b.shot(`${out}/${label.replace(/\W+/g, "-")}-placed.png`);
  await look?.("placed");
  if (await b.evalJS("!!document.getElementById('clipClose')")) await b.evalJS("document.getElementById('clipClose').click()"); // (the App Clip's own way out)
  else await leave();
  await b.waitFor("document.querySelector('model-viewer').getAttribute('ar-status') === 'not-presenting'", 6000);
};

console.log("\n[Android Chrome, the page on its own]");
await setup(ANDROID, [XR]);
await b.go(`${base}${at}`); await loaded(); await sleep(1500);
await b.evalJS("document.getElementById('btnAR').click()");
await placeFlow("android");

console.log("\n[Android Chrome, opened with #ar (from Connect): AR one tap away]");
await b.go("about:blank"); await b.go(`${base}${at}#ar`); await loaded(); await sleep(1500);
check(await b.evalJS("!document.getElementById('arPrompt').classList.contains('hide')") === true, "the View in AR card shows over the page");
check(await b.evalJS("location.hash === ''"), "the #ar is taken off the address (a reload or a shared link doesn't ask again)");
await b.shot(`${out}/android-prompt.png`);
await b.evalJS("document.getElementById('arPromptGo').click()");
check(await b.evalJS("document.getElementById('arPrompt').classList.contains('hide')") === true, "the card closes on the tap");
await placeFlow("android-from-card");

for (const [page, frameAR] of [["frame-plain.html", false], ["frame-full.html", true]]) {
  console.log(`\n[Android Chrome, inside a store app's frame on another origin: ${page}]`);
  opened.length = 0;
  await b.go(`${alt}/__test/${page}?src=${encodeURIComponent(`${base}/p/${id}?embed`)}`);
  const f = await childFrame();
  check(!!f && new URL(f.url).origin !== new URL(alt).origin, `the frame is on another origin (${f?.url})`);
  let ready = false;
  for (let t = 0; t < 90 && !ready; t++) { ready = await inFrame(f, "document.querySelector('model-viewer')?.loaded === true && !!window.__demo"); if (!ready) await sleep(1000); }
  check(ready, "the product loads in the frame");
  await sleep(1500);
  await inFrame(f, "document.getElementById('embedOpen').click()");
  await sleep(2500);
  if (frameAR) {
    check(await inFrame(f, "document.querySelector('model-viewer').getAttribute('ar-status')") === "session-started", "frame allows camera AR and full screen: AR starts right there in the frame");
    check(!opened.some((u) => u.includes("#ar")), "no new tab opened");
    await inFrame(f, "document.querySelector('model-viewer').shadowRoot.querySelector('.slot.exit-webxr-ar-button')?.click()");
  } else {
    const asked = await inFrame(f, "window.__openedForAR || ''");
    check(asked.endsWith(`${at}#ar`) && opened.some((u) => u.replace(/#ar$/, "").endsWith(at)), `frame without full screen: the product opens in a new tab with AR one tap away (${asked} → ${[...new Set(opened)].join(", ") || "nothing"})`);
    // an app that shows pages in its own view can't open tabs: window.open gives nothing back
    await inFrame(f, "window.open = () => null; document.getElementById('embedOpen').click()");
    await sleep(2500);
    const top = (await b.send("Page.getFrameTree")).result.frameTree.frame.url;
    check(top.endsWith(`${at}#ar`) || top.endsWith(at), `no tabs (an app's own web view): the app's page moves to the product with AR one tap away (${top})`);
  }
}
for (const t of (await b.send("Target.getTargets")).result.targetInfos) if (t.type === "page" && t.url.includes("#ar")) await b.send("Target.closeTarget", { targetId: t.targetId });

console.log("\n[iPhone inside Needle's App Clip (WebXR on ARKit), stand-in]");
await setup(IPHONE, [XR]);
await b.go(`${base}${at}#ar`); await loaded(); await sleep(1500);
check(await b.evalJS("!document.getElementById('arPrompt').classList.contains('hide')") === true, "opened from the App Clip link: the View in AR card shows");
await b.evalJS("document.getElementById('arPromptGo').click()");
await placeFlow("iphone-appclip");

// the App Clip itself: its own user agent, an app's web view, no tap needed, and a WebXR with parts missing
const CLIP = `${IPHONE} NeedleAppClip/1.9`;
const INCLIP = (granted) => `window.webkit = { messageHandlers: {} };
  __phone.state.tapRule = false;
  delete window.XRRay;
  // only what Needle's own scenes use is there: no feature may be required, no ray given to the hit test, and the picture
  // is as sharp as the page's canvas
  { const L = window.XRWebGLLayer; window.XRWebGLLayer = class extends L {
    constructor(s, gl, o) { super(s, gl, o); this.c = gl.canvas; this.framebufferWidth = Math.round(innerWidth * devicePixelRatio); this.framebufferHeight = Math.round(innerHeight * devicePixelRatio); }
    getViewport() { return { x: 0, y: 0, width: this.c.width, height: this.c.height }; }
  }; }
  // as Needle's own code describes it: everything in the body but the overlay root is hidden, and the canvas is moved into
  // a full-screen layer over the camera, which is gone, canvas and all, when AR ends
  { const ask = navigator.xr.requestSession; navigator.xr.requestSession = async (mode, init) => {
    if (init.requiredFeatures?.length) throw new DOMException("required: " + init.requiredFeatures, "NotSupportedError");
    const s = await ask(mode, init), root = init.domOverlay?.root, wrap = document.createElement("div"), css = document.createElement("style"), hid = [];
    delete s.interactionMode; s.requestHitTestSourceForTransientInput = undefined;
    { const look = s.requestHitTestSource; s.requestHitTestSource = (o) => { if ("offsetRay" in o) throw new TypeError("offsetRay"); return look.call(s, o); }; }
    css.textContent = "html.xr-overlay [data-xr-overlay]{background:none!important} .clipwrap{position:fixed!important;inset:0;z-index:1;background:linear-gradient(#cfc8bd,#80786c)} html.xr-overlay .clipwrap,html.xr-overlay .clipwrap *{visibility:visible!important}";
    wrap.className = "clipwrap"; document.head.append(css);
    for (const el of document.body.children) if (el !== root) { hid.push([el, el.style.display]); el.style.display = "none"; }
    document.body.append(wrap);
    const t = setInterval(() => { if (s.canvas) { clearInterval(t); s.canvas.style.cssText += ";width:100%;height:100%"; wrap.append(s.canvas); } }, 10);
    s.addEventListener("end", () => { clearInterval(t); for (const [el, d] of hid) el.style.display = d; s.canvas?.remove(); wrap.remove(); css.remove(); });
    return s;
  }; }
  window.__grant = () => navigator.xr.dispatchEvent(new Event("sessiongranted"));
  ${granted === "early" ? "document.addEventListener('DOMContentLoaded', () => window.__grant());" : ""}`;
// is it on the screen, with nothing over it?
const onScreen = (id) => b.evalJS(`(() => { const el = document.getElementById("${id}"), r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest("button") === el; })()`);
for (const when of ["early", "late"]) {
  console.log(`\n[iPhone inside the App Clip, its camera ready ${when === "early" ? "before" : "after"} the page's code is in: no tap]`);
  await setup(CLIP, [XR, INCLIP(when)]);
  await b.go("about:blank"); await b.go(`${base}/p/${id}?ar=now`); // the address the trial link carries
  if (when === "late") { await loaded(); await sleep(1500); check(await b.evalJS("!document.getElementById('arPrompt').classList.contains('hide')") === true, "until then the View in AR card is there to tap"); await b.evalJS("window.__grant()"); }
  await placeFlow(`iphone-clip-${when}`, async (stage) => {
    if (stage === "aim") {
      check(await onScreen("arPlace"), "Place here is on the screen and can be tapped, with the rest of the page hidden");
      check(await onScreen("clipClose"), "so is the button to close AR");
      check(await b.evalJS("document.getElementById('clipClose').getBoundingClientRect().left - document.getElementById('arStatus').getBoundingClientRect().right >= 8"), "the message keeps clear of it");
      check(await b.evalJS("(() => { const c = document.querySelector('.clipwrap canvas'), k = Math.min(2, devicePixelRatio); return !!c && c.width === Math.floor(innerWidth * k) && c.height === Math.floor(innerHeight * k); })()"), "the camera view is drawn as sharp as Needle draws its own");
    }
    else {
      check(await onScreen("arMove"), "so is Move to another spot once it stands there");
      const btn = await b.evalJS("(() => { const x = document.querySelector('#arParts button'); x?.click(); return x?.textContent.trim() || ''; })()");
      if (btn) { await sleep(1800); check(await b.evalJS("(() => { const mv = document.querySelector('model-viewer'); return mv.currentTime > 0 && Object.values(window.__demo.state).some(Boolean); })()"), `"${btn}" moves it while the 3D view itself is hidden`); await b.shot(`${out}/iphone-clip-${when}-open.png`); }
    }
  });
  await sleep(600);
  check(await b.evalJS("document.querySelector('model-viewer').getAttribute('ar-status') === 'not-presenting' && !__phone.state.session"), "the close button ends AR");
  check(await b.evalJS("(() => { const mv = document.querySelector('model-viewer'), c = [...mv.shadowRoot.querySelectorAll('canvas')]; return document.getElementById('arUi').parentNode === mv && !document.getElementById('clipRoot') && c.some((x) => x.getBoundingClientRect().width > 200); })()"), "after AR the page has its 3D view and its buttons back");
  check(await b.evalJS("document.getElementById('arPrompt').classList.contains('hide')") === true, "the card is gone");
}
console.log("\n[iPhone inside the App Clip, the camera refused: it says why]");
await setup(CLIP, [XR, INCLIP("late")]);
await b.go("about:blank"); await b.go(`${base}${at}#ar`); await loaded(); await sleep(1500);
await b.evalJS("__phone.state.refuse = 'NotSupportedError'; window.__grant()");
await sleep(1500);
check(/AR didn.t start.*NotSupportedError/s.test(await b.evalJS("document.getElementById('arPrompt').classList.contains('hide') ? '' : document.getElementById('arPrompt').innerText")), "the card gives the reason, to send a picture of");
await b.shot(`${out}/iphone-clip-refused.png`);

console.log("\n[iPhone Safari inside the store app's frame: Quick Look straight from the frame, one tap]");
const RELAR0 = "(() => { const s = DOMTokenList.prototype.supports; DOMTokenList.prototype.supports = function (t) { return t === 'ar' || s.call(this, t); }; const c = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.rel === 'ar') window.__ql = this.dataset.usdz || this.href; else c.call(this); }; })();";
await setup(IPHONE, [RELAR0]);
opened.length = 0;
await b.go(`${alt}/__test/frame-plain.html?src=${encodeURIComponent(`${base}/p/${id}?embed`)}`);
{
  const f = await childFrame();
  let ready = false;
  for (let t = 0; t < 90 && !ready; t++) { ready = await inFrame(f, "document.querySelector('model-viewer')?.loaded === true && !!window.__demo"); if (!ready) await sleep(1000); }
  check(ready, "the product loads in the frame");
  await sleep(1000);
  await inFrame(f, "document.getElementById('embedOpen').click()");
  for (let t = 0; t < 40 && !(await inFrame(f, "window.__ql || ''")); t++) await sleep(500); // (the page fetches the file first)
  check(/\.usdz/.test(await inFrame(f, "window.__ql || ''")) && !opened.some((u) => u.includes("/p/")), "View in your room opens Quick Look from inside the frame, no new tab");
  await sleep(3200);
  check(await inFrame(f, "!document.getElementById('arPrompt').classList.contains('hide')") === true, "nothing took the screen (the stand-in has no Quick Look): after 3 s the card offers the product on its own page");
  await b.shot(`${out}/iphone-frame-fallback.png`);
  await inFrame(f, "document.getElementById('arPromptGo').click()");
  await sleep(2500);
  check((await inFrame(f, "window.__openedForAR || ''")).endsWith(`${at}#ar`) && opened.some((u) => u.replace(/#ar$/, "").endsWith(at)), "its Open AR opens the product in a new tab with AR one tap away");
}
for (const t of (await b.send("Target.getTargets")).result.targetInfos) if (t.type === "page" && t.url.includes("/p/")) await b.send("Target.closeTarget", { targetId: t.targetId });

console.log("\n[iPhone Safari, trial link ?ar=appclip]");
const RELAR = "(() => { const s = DOMTokenList.prototype.supports; DOMTokenList.prototype.supports = function (t) { return t === 'ar' || s.call(this, t); }; })();";
await setup(IPHONE, [RELAR]);
needle.length = 0;
await b.go(`${base}${at}?ar=appclip`); await loaded(); await sleep(1500);
await b.evalJS("document.getElementById('btnAR').click()");
await sleep(2500);
const u = needle[0] && new URL(needle[0]);
const inner = u && u.searchParams.get("url"), back = u && u.searchParams.get("returnTo"), ours = (x) => [base, "https://3d.sangeetha.com"].includes(new URL(x).origin) && new URL(x).pathname === `/p/${id}`;
check(!!u && u.origin === "https://appclip.apple.com" && u.searchParams.get("p") === "tools.needle.launch-app.Clip" && !!inner && ours(inner) && new URL(inner).searchParams.get("ar") === "now", `View in AR opens the App Clip by Apple's own link, with this page (${needle[0] || "nothing"})`);
check(!!back && ours(back) && new URL(back).searchParams.get("ar") === "appclip", "and Safari comes back to this page after it");
check(!!u && !/%25/.test(u.href), "nothing in that link is escaped twice (an item code can hold a space)");
if (product.finishes.length > 1) { // a colour chosen on the page is the colour the App Clip opens
  needle.length = 0;
  await b.go("about:blank"); await b.go(`${base}${at}?ar=appclip`); await loaded(); await sleep(1500);
  await b.evalJS("document.querySelectorAll('#swatches button')[1].click()"); await sleep(1500);
  await b.evalJS("document.getElementById('btnAR').click()"); await sleep(2500);
  const c = needle[0] && new URL(new URL(needle[0]).searchParams.get("url")), want = finishSlug(product.finishes[1].name);
  check(!!c && c.searchParams.get("finish") === want && c.pathname === `/p/${id}`, `with the second colour chosen it carries that colour (${c?.search || "nothing"})`);
}

console.log("\n[iPhone Safari, the normal link: Quick Look as before]");
needle.length = 0;
await b.go(`${base}${at}`); await loaded(); await sleep(1500);
await b.evalJS("window.__ql = null; const c = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.rel === 'ar') window.__ql = this.dataset.usdz || this.href; else c.call(this); }; document.getElementById('btnAR').click()");
await b.waitFor("!!window.__ql", 20000);
check(needle.length === 0 && /\.usdz/.test(await b.evalJS("window.__ql || ''")), "View in AR opens Quick Look (the App Clip only on the trial link)");

const errs = b.logs.filter((l) => /EXCEPTION|Uncaught/.test(l));
check(errs.length === 0, errs.length ? `errors: ${errs.slice(0, 3).join(" | ")}` : "no page errors");
b.close();
console.log(`\n${failed} failed checks`);
process.exit(failed ? 1 : 0);
