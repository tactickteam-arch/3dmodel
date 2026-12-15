// Checks the catalogue's brand and spec filters (index.html, filter groups):
// - every shown product is under "All", and hidden ones give no option; it prints what each rule could not place;
// - in every category, each option's count is the number of cards pressing it shows, and no option shows 0;
// - options add up within a group and narrow across groups, the category and the search; a category change drops
//   the options it has no place for;
// - the address keeps the search, category and filters: opening it again, and back from a product, give the same list;
//   a bad address shows everything;
// - the keyboard stays on a pressed option; on a phone (390 px) the groups fold into one Filters sheet that Escape
//   closes, what is chosen shows under the bar, and nothing is wider than the screen.
// - the search finds every colour's Sangeetha item code (also another colour's, and the long form), and a card found
//   by a later colour's code opens that colour.
// Emulation only: headless Chrome, not a real phone.
// usage: node test_filters.mjs <base url> <out dir>   (PORT: the browser's debugging port)
import fs from "node:fs";
import { launch, sleep } from "./cdp.mjs";

const [base, out] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
let failed = 0, passed = 0;
const check = (ok, msg) => { console.log(`  ${ok ? "ok  " : "FAIL"} ${msg}`); if (ok) passed++; else failed++; };
const all = (await (await fetch(`${base}/products.json`)).json()).products;
const shown = all.filter((p) => !p.hidden);
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1";
const b = await launch({ profile: `${out}/prof`, port: +(process.env.PORT || 9841) });
const ready = () => b.waitFor("document.querySelectorAll('#grid .card').length > 0 && !!window.__filters", 20000);
const cards = () => b.evalJS("[...document.querySelectorAll('#grid .card')].map((a) => a.getAttribute('href').slice(3))");
const opts = (box = "#filters") => b.evalJS(`[...document.querySelectorAll('${box} .fchip')].map((c) => ({ key: c.dataset.key, value: c.dataset.value, n: +c.querySelector('.n').firstChild.textContent, on: c.getAttribute('aria-pressed') === 'true' }))`);
const press = (key, value, box = "#filters") => b.evalJS(`document.querySelector('${box} .fchip[data-key="${key}"][data-value="${value}"]').click()`);
const chip = (label) => b.evalJS(`[...document.querySelectorAll('.chip')].find((c) => c.textContent.startsWith(${JSON.stringify(label)})).click()`);

await b.viewport(1440, 900);
await b.go(`${base}/`);
await ready();
await sleep(500);

console.log("[every product placed, or under All]");
const F = await b.evalJS("window.__filters");
check((await cards()).length === shown.length, `All shows the ${shown.length} shown products`);
for (const g of F.groups) console.log(`    ${g.cat || "every category"} / ${g.label}: ${g.options.join(", ")}; not placed: ${g.unplaced.length}${g.unplaced.length ? ` (${g.unplaced.join(", ")})` : ""}`);
const hiddenOnly = [...new Set(all.filter((p) => p.hidden).map((p) => p.brand))].filter((br) => !shown.some((p) => p.brand === br));
check(!hiddenOnly.some((br) => F.groups.find((g) => g.key === "brand").options.includes(br)), `no option for a brand only hidden products have${hiddenOnly.length ? ` (${hiddenOnly.join(", ")})` : ""}`);
check(!/\u20B9|\bMOP\b|price/i.test(await b.evalJS("document.getElementById('filters').innerText + document.getElementById('sheetFilters').innerText")), "no prices in the filters");

console.log("\n[each option's count is what it shows, in every category]");
for (const label of ["All", "Refrigerators", "Washing machines", "Air conditioners", "Dishwashers"]) {
  await chip(label); await sleep(150);
  const before = (await cards()).length, list = await opts();
  const groups = [...new Set(list.map((o) => o.key))];
  let bad = [];
  for (const o of list) {
    await press(o.key, o.value); await sleep(60);
    const n = (await cards()).length;
    if (n !== o.n || o.n === 0) bad.push(`${o.key}=${o.value} says ${o.n}, shows ${n}`);
    await press(o.key, o.value); await sleep(60);
  }
  check(!bad.length && (await cards()).length === before, `${label}: groups ${groups.join(", ") || "none"}; ${list.length} options, each count right and above 0${bad.length ? ": " + bad.join("; ") : ""}`);
}

console.log("\n[options add up, groups narrow, a category change drops what doesn't fit]");
await chip("Washing machines"); await sleep(150);
const w = shown.filter((p) => p.category === "Washing machine");
await press("brand", "lg"); await sleep(100);
const lg = (await cards()).length;
await press("brand", "samsung"); await sleep(100);
const lgSam = (await cards()).length;
check(lg === w.filter((p) => p.brand === "LG").length && lgSam === w.filter((p) => ["LG", "Samsung"].includes(p.brand)).length, `LG ${lg}, LG or Samsung ${lgSam} washing machines`);
await press("type", "front-load"); await sleep(100);
const front = await cards();
check(front.length > 0 && front.length < lgSam && front.every((id) => /front/i.test(JSON.stringify(shown.find((p) => p.id === id).specs.find(([k]) => k === "Type") || shown.find((p) => p.id === id).name))), `front load narrows it to ${front.length}, all front loaders`);
const zero = (await opts()).filter((o) => !o.on && o.n === 0);
check(!zero.length, "no option left showing 0");
check(await b.evalJS("location.search") === "?cat=washing-machine&brand=lg,samsung&type=front-load", `the address says so: ${await b.evalJS("location.search")}`);
await b.evalJS("(() => { const q = document.getElementById('q'); q.value = 'fhb'; q.dispatchEvent(new Event('input')); })()"); await sleep(700);
const withQ = await cards();
check(withQ.length > 0 && withQ.every((id) => id.includes("fhb")) && /q=fhb/.test(await b.evalJS("location.search")), `the search narrows them too (${withQ.join(", ")}), and joins the address after a pause`);
await b.shot(`${out}/filters-desktop.png`);
const url = await b.evalJS("location.href");
check(await b.evalJS("[...document.querySelectorAll('.chip')].filter((c) => !c.hidden).map((c) => c.textContent).join()") === `All${withQ.length},Washing machines${withQ.length}`, "the category chips count the search and brands, and the empty ones step aside");
await b.evalJS("(() => { const q = document.getElementById('q'); q.value = ''; q.dispatchEvent(new Event('input')); })()"); await sleep(700);
await chip("Refrigerators"); await sleep(150);
check(await b.evalJS("location.search") === "?cat=refrigerator&brand=lg,samsung", `Refrigerators keeps the brands and drops the washer type: ${await b.evalJS("location.search")}`);
await b.evalJS("document.querySelector('#filters [data-clear]')?.click()"); await sleep(100);
check(await b.evalJS("location.search") === "?cat=refrigerator" && !(await opts()).some((o) => o.on), "Clear filters takes them all off and keeps the category");

console.log("\n[the address restores the list; back from a product too; a bad address shows all]");
await b.go(url); await ready(); await sleep(300);
const pressed = (await opts()).filter((o) => o.on).map((o) => `${o.key}=${o.value}`).join(" ");
check(JSON.stringify(await cards()) === JSON.stringify(withQ) && pressed === "brand=lg brand=samsung type=front-load" && await b.evalJS("document.getElementById('q').value") === "fhb"
  && await b.evalJS("document.querySelector('.chip[aria-pressed=\"true\"]').textContent.startsWith('Washing machines')"), `a shared link opens the same ${withQ.length} cards, options pressed: ${pressed}`);
await b.go(`${base}/?cat=washing-machine&type=front-load`); await ready(); await sleep(300);
await b.evalJS("document.querySelector('#grid .card').click()");
await b.waitFor("location.pathname.startsWith('/p/')", 15000); await sleep(1500);
await b.evalJS("history.back()");
await b.waitFor("location.pathname === '/' && document.querySelectorAll('#grid .card').length > 0", 20000); await sleep(600);
const frontAll = w.filter((p) => /front[- ]?load/i.test((p.specs.find(([k]) => k === "Type") || [])[1] || p.name)).length;
check(await b.evalJS("location.search") === "?cat=washing-machine&type=front-load" && (await cards()).length === frontAll
  && (await opts()).some((o) => o.key === "type" && o.value === "front-load" && o.on), `back from a product: the same ${frontAll} front loaders, Front load still pressed`);
// the product page's "All products" link goes back to that same filtered list, not the whole catalogue
await b.evalJS("document.querySelector('#grid .card').click()");
await b.waitFor("location.pathname.startsWith('/p/') && !!document.querySelector('header .back')", 15000); await sleep(800);
const backHref = await b.evalJS("document.querySelector('header .back').getAttribute('href')");
await b.evalJS("document.querySelector('header .back').click()");
await b.waitFor("location.pathname === '/' && document.querySelectorAll('#grid .card').length > 0", 20000); await sleep(600);
check(backHref === "/?cat=washing-machine&type=front-load" && await b.evalJS("location.search") === "?cat=washing-machine&type=front-load" && (await cards()).length === frontAll,
  `"All products" on the product page goes back to the filtered list (${backHref}): ${frontAll} front loaders`);
await b.go(`${base}/p/${shown[0].id}`); await b.waitFor("!!document.querySelector('header .back')", 15000);
check(await b.evalJS("document.querySelector('header .back').getAttribute('href')") === "/", `opened from outside the catalogue, "All products" goes to the whole catalogue`);
await b.go(`${base}/?cat=nope&type=xyz&brand=nobody`); await ready(); await sleep(300);
check((await cards()).length === shown.length && !(await opts()).some((o) => o.on), "a bad address shows every product, nothing pressed");

console.log("\n[keyboard]");
await chip("Refrigerators"); await sleep(150);
await b.evalJS(`document.querySelector('#filters .fchip[data-key="type"]').focus()`);
const k0 = await b.evalJS("document.activeElement.dataset.value");
for (const type of ["keyDown", "keyUp"]) await b.send("Input.dispatchKeyEvent", { type, key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, ...(type === "keyDown" ? { text: "\r" } : {}) });
await sleep(200);
check(await b.evalJS(`document.activeElement.dataset.value === "${k0}" && document.activeElement.getAttribute("aria-pressed") === "true"`), `Enter presses ${k0} and the keyboard stays on it`);
check(await b.evalJS(`[...document.querySelectorAll('#filters .fgroup')].every((g) => g.getAttribute('role') === 'group' && document.getElementById(g.getAttribute('aria-labelledby'))?.textContent)`), "each group is a labelled group of toggle buttons");

console.log("\n[phone, 390 px]");
await b.viewport(390, 844, true, IPHONE);
await b.go(`${base}/?cat=refrigerator`); await ready(); await sleep(600);
const ph = await b.evalJS(`({ inline: !!document.querySelector('.wrap > .filters').offsetParent, btn: !!document.getElementById('fbtn').offsetParent, over: document.documentElement.scrollWidth > innerWidth })`);
check(!ph.inline && ph.btn, "the groups fold into one Filters button");
check(!ph.over, "nothing wider than the screen");
await b.evalJS("document.getElementById('fbtn').click()"); await sleep(400);
check(await b.evalJS("document.getElementById('fsheet').open && document.querySelectorAll('#sheetFilters .fgroup').length >= 2"), `the sheet opens with ${await b.evalJS("[...document.querySelectorAll('#sheetFilters .flabel')].map((l) => l.textContent).join(', ')")}`);
const so = (await opts("#sheetFilters")).find((o) => o.key === "type" && o.value === "double-door");
await press("type", "double-door", "#sheetFilters"); await sleep(200);
const done = await b.evalJS("document.getElementById('fsheetDone').textContent");
check(done === `Show ${so.n} models` && (await cards()).length === so.n, `the sheet's button says "${done}"`);
check(!(await b.evalJS("document.documentElement.scrollWidth > innerWidth")) && await b.evalJS("(() => { const r = document.getElementById('fsheet').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth + 0.5; })()"), "the sheet fits the screen");
await b.shot(`${out}/filters-390-sheet.png`);
for (const type of ["keyDown", "keyUp"]) await b.send("Input.dispatchKeyEvent", { type, key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
await sleep(300);
check(!(await b.evalJS("document.getElementById('fsheet').open")), "Escape closes the sheet");
const ap = await b.evalJS(`({ pills: [...document.querySelectorAll('#applied [data-key]')].map((x) => x.textContent), badge: document.getElementById('fbtnN').textContent, label: document.getElementById('fbtn').getAttribute('aria-label') })`);
check(ap.pills.join() === "Double door" && ap.badge === "1" && ap.label === "Filters, 1 chosen", `under the bar: ${ap.pills.join(", ")}; the button says ${ap.label}`);
check(!(await b.evalJS("document.documentElement.scrollWidth > innerWidth")), "still nothing wider than the screen");
await b.shot(`${out}/filters-390.png`);
await b.evalJS("document.querySelector('#applied [data-key]').click()"); await sleep(200);
check((await cards()).length === shown.filter((p) => p.category === "Refrigerator").length && !(await b.evalJS("document.getElementById('applied').innerHTML")), "a tap on it takes it off");
// the search box's hint is read whole on the narrowest phone (the longer one of 14 Dec was cut off at 390 px)
for (const w of [360, 390]) {
  await b.viewport(w, 780, true, IPHONE); await sleep(300);
  const fit = JSON.parse(await b.evalJS(`JSON.stringify((() => { const q = document.getElementById('q'), s = getComputedStyle(q), g = document.createElement('canvas').getContext('2d');
    g.font = s.font; const room = q.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
    return { text: q.placeholder, need: Math.ceil(g.measureText(q.placeholder).width), room: Math.floor(room) }; })())`));
  check(fit.need <= fit.room, `at ${w} px the search hint fits its box ("${fit.text}": ${fit.need} of ${fit.room} px)`);
}

// ── search by Sangeetha's item code (14 Dec 2026: 147 codes found nothing) ──
// Staff type the code from Sangeetha's system: often another colour's (HES-690SS), or the long form with its suffix
// (GLT3426SNPZ.APZZEBN). Every colour's every code must find its product, and a code of a colour other than the
// first must open that colour.
console.log("\n[search by Sangeetha item code]");
await b.viewport(1440, 900);
await b.go(`${base}/`);
await ready();
const codeRun = JSON.parse(await b.evalJS(`(async () => {
  const { finishPath } = await import('/site.js');
  const P = (await (await fetch('/products.json')).json()).products.filter((p) => !p.hidden);
  const q = document.getElementById('q'), miss = [], wrongLink = [];
  let n = 0;
  for (const p of P) (p.finishes || []).forEach((f, i) => {
    for (const code of [f.itemCode, f.code, ...(f.altCodes || [])].filter(Boolean).map(String)) {
      n++;
      q.value = code; q.dispatchEvent(new Event('input'));
      const hrefs = [...document.querySelectorAll('#grid .card')].map((a) => a.getAttribute('href'));
      const own = new Set(['/p/' + p.id, ...(p.finishes || []).map((_, k) => finishPath(p, k)).filter(Boolean)]);
      if (!hrefs.some((h) => own.has(h))) miss.push(p.id + ' <- ' + code);
    }
  });
  q.value = ''; q.dispatchEvent(new Event('input'));
  return JSON.stringify({ n, miss });
})()`));
check(codeRun.n > 0 && codeRun.miss.length === 0, `each of the ${codeRun.n} item codes finds its product${codeRun.miss.length ? `; not found: ${codeRun.miss.slice(0, 6).join(", ")}${codeRun.miss.length > 6 ? ` and ${codeRun.miss.length - 6} more` : ""}` : ""}`);
const hes = shown.find((p) => (p.finishes || []).some((f, i) => i > 0 && String(f.itemCode || "").trim()));
if (hes) {
  const k = hes.finishes.findIndex((f, i) => i > 0 && String(f.itemCode || "").trim()), f = hes.finishes[k];
  await b.evalJS(`(() => { const q = document.getElementById('q'); q.focus(); q.value = ${JSON.stringify(f.itemCode)}; q.dispatchEvent(new Event('input')); })()`);
  await sleep(200);
  const c = JSON.parse(await b.evalJS(`JSON.stringify([...document.querySelectorAll('#grid .card')].map((a) => ({ href: a.getAttribute('href'), text: a.innerText })))`));
  const want = await b.evalJS(`import('/site.js').then((m) => m.finishPath(${JSON.stringify(hes)}, ${k}))`);
  const card = c.find((x) => x.href === want);
  check(!!card, `${f.itemCode} (${hes.id}'s colour ${k + 1}) gives a card that opens that colour: ${want}`);
  check(!!card && card.text.includes(`Item code ${f.itemCode}`) && card.text.includes(f.name), `that card says "Item code ${f.itemCode} · ${f.name}"`);
  if (card) {
    for (const type of ["keyDown", "keyUp"]) await b.send("Input.dispatchKeyEvent", { type, key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
    await b.waitFor("!!window.__demo?.product", 30000);
    await sleep(800);
    const got = await b.evalJS(`({ path: decodeURIComponent(location.pathname), id: window.__demo.product.id, pressed: [...document.querySelectorAll('.swatch')].filter((x) => x.getAttribute('aria-pressed') === 'true').map((x) => x.getAttribute('aria-label') || x.title || x.textContent).join() })`);
    check(got.id === hes.id && got.path === decodeURIComponent(want) && got.pressed.includes(f.name), `Enter opens ${got.path} with "${got.pressed}" chosen`);
  }
} else console.log("    (no product has a second colour with its own item code; the open-that-colour check was skipped)");
await b.go(`${base}/`);
await ready();
await b.evalJS("(() => { const q = document.getElementById('q'); q.value = 'GLT3426SNPZ.APZZEBN'; q.dispatchEvent(new Event('input')); })()");
await sleep(200);
const longForm = await cards();
check(longForm.length >= 1 && longForm.every((h) => h.toLowerCase().includes("glt3426")), `the long form GLT3426SNPZ.APZZEBN finds ${longForm.join(", ") || "nothing"}`);

const errs = b.logs.filter((l) => /EXCEPTION|\[error\]|Uncaught/.test(l));
check(errs.length === 0, errs.length ? `console errors: ${errs.slice(0, 3).join(" | ")}` : "no console errors");
b.close();
console.log(`\n${passed} passed, ${failed} failed checks`);
process.exit(failed ? 1 : 0);
