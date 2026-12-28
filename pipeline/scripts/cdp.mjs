// Minimal Chrome DevTools Protocol driver around Playwright's headless Chromium.
import { spawn } from "node:child_process";
import fs from "node:fs";

const BIN = "/Users/apple/Library/Caches/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-mac-arm64/chrome-headless-shell";
// 3D is drawn in software, which works on any Mac and draws the same on each. GPU=1 draws it with this Mac's own graphics
// chip: many times faster, for a run over every product, where several browsers drawing in software only slow each other
const DRAW = process.env.GPU ? ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] : ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"];
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// is something already serving DevTools on this port (on 127.0.0.1 or ::1)? A second browser on a busy port binds the
// other address and the test then drives the first browser's page, so two tests end up fighting over one page
const answers = async (port) => {
  for (const host of ["127.0.0.1", "[::1]"]) {
    try { const r = await fetch(`http://${host}:${port}/json/version`, { signal: AbortSignal.timeout(1500) }); if (r.ok) return host; } catch {}
  }
  return null;
};

export async function launch({ port = 9444, profile, flags = [] } = {}) {
  for (let i = 0; i < 60 && (await answers(port)); i++) await sleep(1000);
  const busy = await answers(port);
  if (busy) throw new Error(`port ${port} is already in use by another browser (${busy}); pick another PORT`);
  const proc = spawn(BIN, [`--remote-debugging-port=${port}`, ...DRAW, "--hide-scrollbars", "--autoplay-policy=no-user-gesture-required", `--user-data-dir=${profile}`, ...flags, "about:blank"], { stdio: "ignore" });
  // a test stopped by its time limit, the gate's timeout or a crash must take its browser with it: left running,
  // they piled up for days and slowed every later run
  process.on("exit", () => proc.kill());
  for (const sig of ["SIGTERM", "SIGINT", "SIGHUP", "SIGALRM"]) process.once(sig, () => process.exit(1));
  // a Mac short of memory can take well over 10 s to start the browser: wait up to a minute, and say so plainly if it
  // never came up, instead of failing with "reading 'webSocketDebuggerUrl'" of undefined
  let page;
  for (let i = 0; i < 240 && !page && proc.exitCode === null; i++) {
    await sleep(250);
    try { page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page"); } catch {}
  }
  if (!page) {
    proc.kill();
    throw new Error(`the browser on port ${port} ${proc.exitCode !== null ? `exited (code ${proc.exitCode}) before it` : "never"} opened a page in 60 s (out of memory?)`);
  }
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  let id = 0;
  const pending = new Map();
  const logs = [];
  const listeners = {};
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.method && listeners[m.method]) listeners[m.method].forEach((fn) => fn(m.params));
    if (m.id && pending.has(m.id)) { pending.get(m.id).ok(m); pending.delete(m.id); }
    if (m.method === "Runtime.consoleAPICalled") logs.push(`[${m.params.type}] ` + m.params.args.map((a) => a.value ?? a.description).join(" "));
    if (m.method === "Runtime.exceptionThrown") logs.push("EXCEPTION " + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
    // /prices.json is on Sangeetha's server only, and absent until the prices arrive (prices.js shows the placeholder):
    // its 404 is expected, not an error of the page
    if (m.method === "Log.entryAdded" && m.params.entry.level === "error" && /\/prices\.json(\?|$)/.test(m.params.entry.url || "") && /404/.test(m.params.entry.text)) return;
    if (m.method === "Log.entryAdded" && m.params.entry.level === "error") logs.push("LOG " + m.params.entry.text + " " + (m.params.entry.url || ""));
  };
  await new Promise((r) => (ws.onopen = r));
  // the browser went away (killed, crashed, or the Mac slept and dropped it): fail every waiting call with a clear
  // message, instead of the test quietly exiting with code 13 and no result
  ws.onclose = () => { for (const [i, p] of pending) { pending.delete(i); p.fail(new Error("the browser closed its connection (killed, crashed or the Mac slept)")); } };
  // a reply that never comes (a screenshot on a Mac swapping hard) fails the test after 5 minutes instead of hanging the gate
  const send = (method, params = {}) => new Promise((r, j) => {
    const i = ++id;
    const t = setTimeout(() => { pending.delete(i); j(new Error(`${method} got no reply in 300 s`)); }, 300000);
    t.unref?.();
    pending.set(i, { ok: (m) => { clearTimeout(t); r(m); }, fail: (e) => { clearTimeout(t); j(e); } });
    ws.send(JSON.stringify({ id: i, method, params }));
  });
  await send("Runtime.enable");
  await send("Page.enable");
  // the product page's slow turn would move every view a test shoots or taps; a test that wants it adds ?spin=1
  await send("Page.addScriptToEvaluateOnNewDocument", { source: "window.__noSpin = true;" });
  await send("Log.enable");
  const evalJS = async (expression) => {
    const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true, userGesture: true });
    if (r.result?.exceptionDetails) return { __error: r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text };
    return r.result?.result?.value;
  };
  const shot = async (file, clip) => {
    const r = await send("Page.captureScreenshot", { format: file.endsWith(".jpg") ? "jpeg" : "png", quality: file.endsWith(".jpg") ? 86 : undefined, clip });
    fs.writeFileSync(file, Buffer.from(r.result.data, "base64"));
  };
  const viewport = (width, height, mobile = false, ua) => Promise.all([
    send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: mobile ? 2 : 1, mobile }),
    ua ? send("Emulation.setUserAgentOverride", { userAgent: ua }) : null,
    send("Emulation.setTouchEmulationEnabled", { enabled: mobile }),
  ]);
  const go = async (url) => { await send("Page.navigate", { url }); await sleep(300); };
  const waitFor = async (expr, ms = 30000) => { for (let t = 0; t < ms; t += 250) { if (await evalJS(expr)) return true; await sleep(250); } return false; };
  const click = async (x, y) => {
    for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 });
  };
  const close = () => { ws.close(); proc.kill(); };
  const on = (method, fn) => (listeners[method] ||= []).push(fn);
  return { send, evalJS, shot, viewport, go, waitFor, click, logs, close, on };
}
