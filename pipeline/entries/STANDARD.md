# The product standard

Every product goes through the same steps and passes the same gate. It starts as one row of Sangeetha's product sheet and ends as the same finished product as the four on show on 4 Nov 2026:

| Category | Reference product |
|---|---|
| Fridge | LG 343 L (GLT3426SNPZ) |
| Front-load washer | LG 12 kg (FHP1412Z9B) |
| Top-load washer | Samsung 7 kg (WA70BG4441BYTL) |
| Split AC | Haier 1.5 ton (HSO52KUCAI3NB) |

A product is done when it has everything its reference has (section 2), every automatic check passes (section 5) and a person has ticked the review (section 7).

This file is the rule book. `BENCHMARK.md` keeps the detailed lessons and the reasons behind each rule, and `BRIEF.md` is the brief a build agent works from. Where they disagree, this file wins.

## 1. What goes in: one row of the sheet

The sheet (kept in `private/`, never committed) has one row per product. Each column is used like this:

| Column | Used for |
|---|---|
| Model code | **The product's identity.** If the description, the reference link and the code disagree, the code wins. Find the maker's own page for that exact code, and write the disagreement in NOTES.md. |
| Product ID | Sangeetha's listing, through the product API in `BRIEF.md`: title, colour, specs, photos and `sangeethaUrl`. "Share product ID" or "Product not found in catalog" means there is no listing: use the maker's page and leave `sangeethaUrl` out. |
| Description | Capacity and features, to cross-check only. It is never a source for a number. |
| Reference link | Only to identify the product. A retailer's page (not the maker's or Sangeetha's) is never a source for a spec. |
| 3D model link | Another provider's model. Not used. |
| AR link / comments | Whether Sangeetha shows AR for it today. Rows marked "Mark as unavailable in ERP Master" are built last, and only after Sangeetha confirms them. |

The slug (folder names) is `<brand>_<short model>`, for example `lg_glt3426`. The id (file names, URLs) is `<brand>-<model code in lower case>`, for example `lg-glt3426snpz`.

## 2. What comes out: the same as the reference

**The link (17 Nov 2026, for every product and every colour).** Sangeetha's item master (`Item Model Master List.xlsx`, kept private) decides what exists: a code that isn't in it doesn't exist for Sangeetha.
- **A colour in the master** links as `https://3d.sangeetha.com/p/<item code>`, with its master Item Code written exactly as there: capitals, spaces, `.` and `/` included (`/p/HRB-3752BNSA-P`, `/p/RR24H2823HT/NL`, `/p/GLT3426SNPZ.APZZEBN`). It is the colour's `itemCode` in `products.json`. A split AC goes by its outdoor unit (`… ODU`; the `… IDU` code is in `altCodes`). A `… D` code (Sangeetha's display units) counts only when it is the colour's one entry in the master.
- **A colour that isn't in the master** has no `itemCode` and no link of its own. It opens under its product's master code and its name: `/p/<item code>/<colour>` (`/p/RR21H2H25BR/HL/begonia-blue`). `finishPath` in `site.js` makes every colour's address, for the page, `make_pages.mjs`, the gate and the tests.
- Every colour also carries the maker's exact `code`, and any other code a Sangeetha sheet gives for it in `altCodes`. Those links still open that colour, then show its address above, so an old link never breaks.
- a code is never guessed, tidied or completed. If no source gives a colour's code, that colour has no item link, and NOTES.md says so;
- the page shows that link in the address bar however the visitor arrived (`/p/<id>`, `/id/<Product ID>`, an old link), and picking another colour switches it to that colour's link;
- `make_pages.mjs` writes `p/<item code>.html` for each code and `p/<item code>/<colour>.html` for each colour outside the master, with its link preview, and lists any code it can't use;
- a product is not done until every one of its item links opens that product in that colour on the live site.

**Every product has:**
- a GLB (the full file: Android's Scene Viewer file, downloads and the gate are made from it);
- its two light files, `models/web/<id>.<hash>.glb` (the product page, room view, headsets, Chrome's AR) and `models/show/<id>.<hash>.glb` (the showroom), made from the GLB by `make_web.mjs`, and its entry in `models/manifest.json`;
- for each colour, a USDZ and a `-free` copy (floor products only);
- a Quick Look banner, 4 photos and the brand logo;
- a complete `products.json` entry and `p/<id>.html`.

From those, the page gives it the studio-lit 3D view, a button per moving part, tap to open, Show features (4 callouts), Will it fit, See it in your room, the close-up zoom, AR, the embed box, and links and QR codes that preview. No per-product page code is allowed.

| | Fridge | Front-load washer | Top-load washer | Split AC |
|---|---|---|---|---|
| **Moving parts** | Each door, hinged on its real side, opening to the maker's angle, on its own button (every part moves the same way on the page, in AR, in the headsets and in the showroom, and never into the body: gate check parts-motion): four doors are four parts, and French doors or a pair of freezer doors open one at a time, as on the real one (never one button for two doors). The ice tray if it has one (`needs` its door). The trays as one part that slides out (`needs` the fridge door, with its own button words; crispers that span both French doors need both: `"needs": ["fridgeL", "fridge"]`). | The door at its real hinge and angle, the detergent drawer, and the pump-filter flap if the maker shows it. | The lid hinged at the back to the maker's angle, and the detergent box inside (`needs` the lid). | The louvre on its real axis, and the front panel if the maker shows it lifted. |
| **Inside** | Every shelf, bin, drawer, light, vent and label in the maker's open-door photos, with the maker's names. | Drum pattern, lifters, gasket folds, and the drawer's real compartments. | Drum, pulsator, lint filter, and the box's compartments. | Filters, coil fins, and the display window. |
| **Stock** | South Indian kitchen: vegetarian plus eggs, real brands' packs, food from `food.mjs`. Fitted to its trays (BENCHMARK 13). Every item tagged, so Fill and Empty work. Empty in the web view, full in AR. | none | none | none |
| **Back and underside** | Cord with Indian 3-pin plug, compressor bay, rating plate, feet and rollers. | Cord and plug, inlet and hose, drain hose, transit bolts, feet. | Cord and plug, valves, drain hose, feet. | Pipe bundle as a showroom unit has it, mounting-plate hooks. |
| **Controls and text** | Raised 3D knobs and buttons. Every word, number and icon re-set sharp from the photo and the manual's drawing. The model's own energy label (its BEE star label, cut out by `tex_bee_label.py` and stuck on by `add_label.mjs` from `entries/labels.json`; the units in Sangeetha's stores all carry one), or none until that model's own label is confirmed. | same | same | same |
| **Surface** | Grain chosen from the maker's finish name (BENCHMARK 10): hairline plus clear coat on steel film, soft peel on paint, none on panels with print. Fridge shelves, bins and covers get the shared clear tint (`clear_look.mjs`, applied in `exportGLB`) so they read against a white liner. | same | same | same |

## 3. The steps, in this order, every time

1. **Identity.** Read the row and settle the model code (section 1). Start `private/research/<slug>/NOTES.md`.
2. **Research** (BENCHMARK 1): Sangeetha's listing and photos, the maker's page and its largest images, the maker's manual PDF, the energy label. In NOTES.md, tag every number VERIFIED (a published source, named), ESTIMATED (measured off a photo; say how) or UNVERIFIED.
3. **Textures:** `pipeline/scripts/tex_<slug>.py` writes to `pipeline/tex/<slug>/`. Re-set all text sharp. Look at each texture next to its source.
4. **Builder:** `pipeline/build3d/make_<slug>.mjs`, copied from its category's reference builder, writing `pipeline/entries/<id>.json`. Fridges stock through `stock_lg.mjs` and `food.mjs`, with `fit: true`. Never run a builder against the real `products.json`.
5. **Apple files:** `make_usdz.mjs` then `package_usdz.py`, for each colour and its `-free` copy. `build_product.sh` does steps 4 and 5 (and the label, 5a) in one go. The scene inside is packed in binary, which makes the file about 60% smaller; to read one, `tools/usdenv/bin/python -I pipeline/scripts/usd_scene.py text <file>`. Run `make_pages.mjs` afterwards: each page carries its Apple files' sizes and hashes.
5-web. **Light files.** `node pipeline/scripts/make_web.mjs <id>` (run it after the GLB is installed, at the end of `build_product.sh --install`, and again after any change to the GLB) makes the two light files and rewrites `models/manifest.json` from the files. The pages ask the manifest for a product's files by its id and fall back to the full GLB when it isn't in it. The gate's `web-files` checks (`check_web.mjs`) hold each file to its GLB: same nodes, names, extras, colours, clips, every moving node's own pose, vertices within 0.1 mm (web) or 1 mm (show). Commit the new files, the product's old ones (deleted) and the manifest with the product; a ship script that commits one product at a time runs `make_web.mjs --manifest --tracked <id>` first, so the manifest lists only what is committed and this product. A fridge whose back is the maker's rear photo is listed in `pipeline/scripts/web_backs.json` (its rear material's name and the photo's median tone): its light files light that material by its own photo, so the back reads like the photo on the page, where the studio light reaches it at about 0.7; the full GLB, USDZ and Android files keep the physical material. Add a new fridge with a rear photo there, then run make_web.
5a. **Energy label** (17 Nov 2026, Sangeetha: "stickers not showing"). Find this model's own BEE star label: the maker's gallery, Sangeetha's listing images, BEE's register (beestarlabel.com). Use it only if its Model line names this model (per colour when the colours have their own codes) and its label period is current. When none of those has it, a label image the brand put on a marketplace listing may be used if BEE's register confirms its figures (Haier HW70, 18 Nov); name only the brand in committed files.
    - Cut it out with `tex_bee_label.py` (64-colour PNG) into `pipeline/tex/<slug>/bee_label*.png`, or redraw it from the register with a same-series template only when the register has every field the label prints (`tex_godrej_eon366_label.py`).
    - Add `<id>` to `pipeline/entries/labels.json`: the part it sits on, size (fridge labels 90 mm wide, washer labels 64 mm, AC labels from the photo), and where. Put it where a maker, Sangeetha or store photo shows it; otherwise the top door's upper corner (fridge) or the front's top right clear of the door (washer), and say so in NOTES.md.
    - No current label of this model: no label, and the note says what is missing (a store photo of the sticker settles it).
5b. **Looks that come with every product, nothing to do:** the studio light that turns with the product and the grey stage (`light.js`, the pages); the clear tint on shelves, bins and covers (`clear_look.mjs` in `exportGLB`; name clear parts `Glass`/`TemperedGlass`, `Bin`/`ClearPlastic`, `ClearLight`/`ClearPlasticLight`, `Frosted` so they get it); the item-code address (`finishPath`, section 2). Check them in the renders.
6. **Page files:** 4 photos, the banner and the logo (if it's a new brand).
7. **Gate:** `node pipeline/scripts/gate.mjs <id>` (section 5). Repeat steps 3 to 7 until nothing fails.
8. **Review:** tick every line of the gate's REVIEW.md (section 7). Anything wrong goes back to step 3.
9. **Notes:** write what was estimated and what was left out in NOTES.md, `private/FIDELITY_NOTES.md` and `private/HANDOFF.md`. Nothing is dropped without a note.
10. **Promote:**
    - Insert the entry into `products.json` with a `json.dumps(indent=2, ensure_ascii=False)` round trip.
    - Run `make_pages.mjs`, then the site suite (section 6).
    - A product already on show whose size changes: `promote.py <id> --show` and `make_banners.mjs` (the strip under Apple's AR
      view) come before the gate, which reads its size from `products.json`. Sizes marked ESTIMATED are looked up again at
      Sangeetha and the maker now and then: one was published after its product was built (29 Dec 2026).
    - Update the tracker and the master sheet: `EXCEL FOR MODELS/TRACKER/make_tracker.py` (private) rewrites "3D Model Progress Tracker.xlsx" and "Item Master List by Category.xlsx" from `products.json`; the admin tracker imports the same Excel.
    - Commit. Push only when told.

## 4. The rules that never bend

1. **Never invent a fact.** Every size, spec, label and part comes from the maker or Sangeetha, or from a photo of this exact model. If it can't be found, the product goes without it and the note says so.
2. **Never use another model's picture.** A label, panel or drawing is used only if it names this model.
3. **The repo is public.** No prices, no vendor or competitor names, and no client-internal data in committed files. `private/` and `tools/` are never committed.
4. **AR and VR quality come first.** That means real size within 3 mm, standing on the floor, few meshes, and the same look as the web model.
5. **Say plainly what was only tested in emulators.** Nothing here has run on a real iPhone, Android phone, Quest or Vision Pro unless a note says so.
6. **Fix shared code once, for every product.** A product never gets its own page code. A change to `lib.mjs`, `food.mjs`, `make_usdz.mjs` or the pages is made once, then every product is rebuilt and gated again.

## 5. The gate: the automatic checks

`node pipeline/scripts/gate.mjs <id> [out dir] [--fast]` runs every check below and writes `REPORT.md` and `REVIEW.md`. It exits 1 if anything fails.
- `--fast` skips the page tests and renders. A fast run is never a pass.
- `GATE_PORT` lets several gates run at once.
- The page tests run on a staging catalogue with only this product on show, so a product can be gated before it's promoted.

| Check | Passes when |
|---|---|
| entry, specs, hotspots, parts, source | All entry fields are present. There are at least 8 spec rows, exactly 4 complete feature callouts, 1 to 5 parts (each door its own part; each with its node, axis or slide and zones, and one marked `hint`) and the maker's page as `source`. |
| photos, files | 4 photos at 900 × 900, plus the model, thumbnail, logo, Quick Look banner and every Apple file, including the `-free` copies. |
| glb-size, usdz-size | Within the budget (section 10). |
| web-files, web-files-web, web-files-show, web-size, show-size | The light files exist, are made from this GLB as it is now, and hold the same product (`check_web.mjs`): parts, names, extras, colours, clips and places as the GLB's. The web file is within 1.2 MB (warning up to 2.4 MB, a fridge with its food is about 1.5 MB), the show file within 0.4 MB (warning up to 0.8 MB). |
| gltf-valid | The GLB has 0 errors in the Khronos glTF validator, which reads it as Android's viewer and WebXR do. Missing tangents are only warnings. |
| dims | No point is more than 3 mm outside the published W × H × D, and the body is no more than 3 mm short of it. Parts that really stick out are listed with their source (section 8). |
| stands | Lowest point within 2 mm of the floor. A floor product is centred within 5 mm on x and 2 cm on z. A wall unit's back is at z 0. |
| clips | `Rest` comes first, then the one-part moves. |
| parts-motion | Every moving part moves the same way in every viewer, and the way the real one does (`parts_motion.mjs`; one line per part; `node pipeline/scripts/parts_motion.mjs <id>\|--all` runs it alone). **Same everywhere:** the entry's `angle` or `slide`, applied to the GLB node's own pivot as the headsets (`xr.js`) and the showroom do, matches every GLB clip (start, end, 25/50/75 %) within 0.5° and 2 mm, and the open and closed poses in every Apple file, `-free` copies included. The tap zones hold the part, closed and open, within 1 cm. **The right way, at 25/50/75/100 % open:** a door's free edge comes forward, a lid's rises, an AC louvre's goes out and/or down (never back or up into the outlet), an AC front panel lifts up and out, a slide never goes back into the body. **Nothing goes in:** the closed product (with the parts this one needs open) is filled solid at 5 mm; no more than 1 % of the part's surface may be 10 mm or more inside it where it wasn't when shut, and none 30 mm or more. Hinges, gaskets and seals may touch; a slide is checked against the body without it. |
| slide-clear | Every sliding part (trays, drawers, ice makers) clears the doors it needs open, all the way out: with the doors at their entry angles, no sample of the part (every 3 mm of its surfaces, its food left out) is inside any bin, lip, end or panel of the open door at any 10 % step (`slide_clear.mjs`; one line per sliding part; `node pipeline/scripts/slide_clear.mjs [ids]` runs it alone). Fix a clash the way the real fridge avoids it: the lowest door bin above the crisper and the bins between shelf heights (estimated heights within the photos), a drawer that stops before the bins (a shorter slide), or the door's real full opening angle; never by removing or thinning a bin. |
| android-sceneviewer, page-android | Android without WebXR AR (in-app browsers, Samsung Internet, phones without WebXR) gets Google's Scene Viewer, which takes one file: each colour's `models/android/<id>/<colour>.gltf` (`make_android.mjs`; `build_product.sh --install` makes them; `node pipeline/scripts/check_android.mjs <id>\|--all` runs the check alone). Each is made from the GLB as it is now, has 0 Khronos validator errors, that colour's materials on every mesh, nothing Scene Viewer doesn't support in `extensionsRequired`, Rest as its only clip, one UV set, no picture over 2048 px, at most 100,000 triangles and 160 MB of decoded pictures, at most 15 MB to load, and every point where the GLB has it at rest: the published size, standing on the floor (a wall unit's back at z 0). The page opens it AR first, locked to real size, on the wall for a wall unit, with the colour in the title and a link back. It is only for a phone whose Chrome has no camera AR. Another browser on the phone, or an app's own, can't show the dot and Place here, so the tap goes to Chrome with AR one tap away (`?ar=now`), the same for every product, and the guide opens only if nothing took over (`test_android_fallback.mjs`, no console errors). |
| grain | At least one material has surface grain. |
| flicker | No two surfaces in the same plane overlap by 5 cm² or more (`zfight.mjs`). A smaller pair is a warning to look at. |
| stock, fit-trays, compartments, trays | Fridges only: every stock item is tagged, none is outside the fridge, `qa_fit` finds 0 problems and 0 door clashes, `qa_bounds` finds 0 items outside their compartment, and there is a trays part. |
| usd-valid, realitykit, meshes, textures | Each Apple file has 0 validation issues and loads in RealityKit, with entities and meshes within budget. Every texture matches its GLB's. |
| rk-grain, rk-size | RealityKit finds the grain. It places the product at the published W × H within 3.5 mm, with its lowest point at 0. |
| ql-scene, ql-textures, ql-taps | What Apple's AR Quick Look (iPhone, iPad, Vision Pro) does with each Apple file, `-free` copies included (`ql_check.py`, which says why for each rule). **Scene:** packed in binary, with its `sceneName` stored as a string (RealityKit refuses the file otherwise); metres, Y up, one active scene; a floor product's own file anchored to the floor (horizontal plane), a wall unit's and every `-free` copy not anchored. **Textures:** JPEG or PNG only, 8-bit, no CMYK, each file what its name says, none missing or unused, no side over 8192 px (over 4096 is a warning), and at most 160 MB once decoded with mipmaps. **Taps:** tap to open played out from the file's own behaviours through every order of taps: each part shows exactly one copy at all times, a part that `needs` another can't be opened (or nudged by the start hint) while that one is shut and goes back in before it closes, one tap moves one part, and every part opens and shuts again with a swing, using only Transform, Group and Wait. |
| ql-size | The Apple file is the GLB at real size: its whole extent as USD reads it, and as RealityKit places it, equals the GLB's at rest within 1 mm (1.5 mm for RealityKit) in W, H and D. |
| apple-render | Apple's renderer draws each colour closed and open. `tools/bin/rk_render <usdz> <png> closed\|open` (from `rk_render.swift`) draws it with RealityKit, the engine Quick Look itself uses, and says if any part shows twice or not at all. |
| page-quicklook | iPhone, iPad (also in desktop mode), Vision Pro and the iOS browsers each get Apple's AR view with the right file for every colour, from the swatch, the help sheet and a colour's own link; the link asks for real size (`allowsContentScaling=0`), the banner at `/banners/<id>` and the colour's public address as the page to share (one query parameter at most). Safari is handed the finished file, which the page has fetched itself, and the button shows its progress; the other iOS browsers get the plain address. In an app's own browser (Instagram, Facebook, a shop's app) the tap goes to Safari, and Open in Safari and Copy link show if it stays (`test_quicklook.mjs`, no console errors). |
| page-realphone | A first visit on mobile data, tapped the moment the button shows, on an Android phone and an iPhone (`test_real_phone.mjs`; with `GPU=1 STEPS=first`, four side by side do every product in about 4 minutes). It taps with a real touch and then only looks, because asking the page anything through the test's own channel counts as a tap and hides Chrome's rule that the camera opens only within 5 s of one. **Android:** the camera opens at the tap, not when the 3D file is in; the file's progress shows over it; the outline follows the dot; Place here puts the product on that spot within 1 cm, feet on the floor (or back on the wall), at its published size; a plain floor or wall can still be placed on; a floor the phone puts 0.94 m too low is never used (the full run, not `STEPS=first`); a refused camera says why and can be tried again. **iPhone:** the button says how far the file has got, and Apple's AR view gets the right file, whole, once. Look at the pictures in `page-realphone/` as well: a fridge half sunk in the floor passed every number until the picture was opened. |
| page-site, page-features, page-controls, page-arphone, page-room, page-xr | The page tests for this product, each with 0 failures and no console errors. |
| item-links | Every colour has an address: `/p/<master item code>`, or `/p/<product's item code>/<colour>` for a colour outside the master (`finishPath` in `site.js`), none repeated. (`test_finish.mjs` and `test_store_bridge.mjs` check that such a link opens that colour and stays in the address bar.) |
| page-organise, page-trays | Fridges: Fill and Empty, and the trays. |
| renders | The views for the review, in `look/`. |

A warning (no Sangeetha listing, no published clearances, a small flicker pair) is allowed, but its reason goes in NOTES.md.

## 6. Before any push: the site suite

Run the gate for every product that changed, then the site-wide tests:
- `make_pages.mjs --check`;
- `test_customer.mjs`;
- `test_embed.mjs`;
- `test_site`, `test_features`, `test_controls` and `test_arphone`, across all products on show;
- after a change to a size, or to the models or Apple files of many products: `check_sizes.mjs --all` (each GLB, and each Apple
  file as RealityKit places it, against the published size; about 2.5 minutes, so split the ids into three parts), with
  `check_android.mjs` and `check_web.mjs` for the Android and light files;
- after a change to the AR buttons, `modelload.js` or the Apple files: `test_real_phone.mjs` with `GPU=1 STEPS=first NET=100,12` across all products on show (two parts at once, each with its own `PORT`: more only
  overloads the Mac and fails on time), `test_ar_entry.mjs` and `test_modelload.mjs`;
- after a change to the showroom, xr.js or the AR buttons: `test_showroom.mjs` and `test_xr.mjs ... all` (every product in
  passthrough and VR, its Apple files, and what each phone, tablet and headset is offered).

Everything must have 0 failures. After the push, run the same tests against the live site.

## 7. The review a person signs

The tests can't judge looks: the Samsung peel grain and the Haier logo passed every test and were still wrong. A person opens each picture in REVIEW.md next to the maker's photo at the same angle, and ticks only what matches:
- the default view, front, 3/4, side, back and top;
- each part open;
- Apple's closed and open renders;
- every word sharp at the 4-degree close-up;
- the grain, switched on and off;
- for a fridge, every shelf after Fill, close up;
- the back and underside;
- with every door open, each inside part (shelves, crispers, baskets, trays, lamp, vents, switches) against the maker's interior photos of this exact model: the same count, place, material and colour, and every word printed or moulded inside spelled and placed as on the real one;
- real size on a real phone, next to the real product in a store: same floor, same distance, both bases in view. A visible mismatch is a bug until it is explained.

The filled REVIEW.md is kept in `private/research/<slug>/`.

## 8. Parts that stick out, and waivers

**Parts that stick out.** Parts that really stand past the published size (a front-loader's door, a dial) are listed with the source that shows it, for example "Bosch's manual gives 59.0 cm, 63.6 cm with the door". They go in `pipeline/entries/<id>.gate.json` as `{"sticksOut": {"<node name pattern>": "<reason and source>"}}`, written by the builder. The cord, plug, hoses and transit bolts are already allowed for every product in `gate.json`.

**A part that really moves another way.** If the real part does move the way parts-motion calls wrong, or really does pass into the body (shown by the maker), that part's direction and intrusion tests can be excused in `pipeline/entries/<id>.gate.json` as `{"motion": {"<part key>": {"reason": "<what the real one does>", "source": "<maker's page, manual page or photo>"}}}`. Both fields are required, and the report prints it as WAIVED. The same-everywhere tests are never excused: the viewers must always agree.

**Waivers.** Waiving any other check is a person's decision (Tanmay or Sudeeksha), never the builder's. Waivers are written only in `pipeline/entries/gate.json`, each with its reason, and the gate prints every waiver in the report.

## 9. The order of work for the sheet

1. Products Sangeetha lists (they have a Product ID and an AR link).
2. Products marked "Product not found in catalog".
3. Products marked "Mark as unavailable in ERP Master", only once Sangeetha confirms them.

Within each group, any product that needs shared code changed goes first, so the change lands once.

## 10. Budgets

Set from the reference products, with headroom:

| Category | GLB | Each USDZ | Meshes per USDZ | RealityKit entities |
|---|---|---|---|---|
| Fridge (with stock) | 3.8 MB | 8.0 MB | 450 | 520 |
| Washing machine | 2.5 MB | 3.5 MB | 80 | 130 |
| Split AC | 1.2 MB | 1.5 MB | 40 | 70 |

Going over a budget is a FAIL. Cut segment counts and texture sizes first, and never cut real detail.

**What a budget Android phone (about 4 GB) holds in AR**, checked by `test_arphone.mjs` (gate check page-arphone) from the GLB itself (`glb_load.mjs`), for every product:

| Textures once decoded (every colour, with mipmaps) | Largest image side | Triangles | Draw calls (stock shown) |
|---|---|---|---|
| 256 MB | 4096 px | 100,000 | 1,000 |

The reasons and sources are written next to the numbers in `test_arphone.mjs`.
