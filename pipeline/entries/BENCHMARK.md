# The benchmark every product must meet (read this before building any product)

This is the standard the three live products (Samsung RT34HG5A42BXHL, LG FHP1412Z9B, Carrier 19K XCEED EDGE GXi) were brought
to, and the one every new product is held to. `BRIEF.md` says how to add an entry; this says how good it has to be and how we get there.
The owner's words: *"exactly like the original, every intricate detail, delivery worthy, text clear and readable, moving parts as the
appliance has them, the interior decorated, Indian (south Indian) contents, evidence for every number."*

## 0. The rules that never bend
1. **Never invent a fact.** Every size, spec and label comes from the maker, Sangeetha's listing, the maker's manual or a photo.
   Each number is tagged in `private/` notes as VERIFIED (a published source or a test that ran), ESTIMATED (read off photos,
   method written down) or UNVERIFIED. Never present an estimate as a published figure.
2. **Sources beat memory.** The Sangeetha listing for the exact product id, the maker's product page, the maker's support page (the
   owner's manual PDF, linked from it), the maker's gallery images at their largest size, the energy label. Check the *variant*:
   makers publish one table for several sizes (Carrier's 1-ton, 1.5-ton and 2-ton rows are on one page). A wrong row gave us a wrong model once.
3. **Do not use another model's picture.** A label or panel photo is only used if it names this exact model.
4. Public repo: no prices, no competitor or vendor names, no client-internal data in committed files. `private/` and `tools/` are never committed.
5. Say plainly what was only tested in emulators. Nothing here has run on a real iPhone, Android phone, Quest or Vision Pro unless a note says so.
6. Never push or deploy without being told to. Push as `tanmayagr2021`.

## 1. Research (do all of it before modelling)
- The product list (the spreadsheet in `private/`): brand, model code, description, product id, links. The product id fetches the listing:
  `POST https://www.sangeetha.com/b/customer/api/v3/product-details {"type":"desktop","product_id":"<ID>","pinCode":"560068","user_id":""}`.
  If it answers "not published", the product is not in the catalogue yet: use the maker's page and say so.
- Maker's product page, loaded in headless Chrome (`pipeline/scripts/cdp.mjs`) to list every image request; download the largest rendition
  (LG: the `2010x1334` gallery set, `-DZ-` shots, `spec` drawing, rear and open views; Samsung: Scene7 `?$ORIGIN_JPG$`).
- Maker's support page for the model -> owner's manual PDF. It gives: the parts diagram, the control-panel diagram (vector, perfect for
  text), installation clearances, door swing angles, drawer and shelf names. Samsung posts its manual as a 2-page poster: render at 600 dpi and crop.
- Sangeetha's own photos of the exact product (7-8 images, 1080 px), usually including its energy label and a control-panel close-up.
- Do not bypass bot protection on manual sites. If a site blocks, note it and use the maker's own copy.
- Keep everything in `private/research/<slug>/` and the downloads in `pipeline/sources/photos/<slug>/` (photos only, small; no manuals or PDFs in git).

## 2. What "exactly like the original" means
**Shape and size**
- Body at the published W x H x D in metres, front +Z, floor y=0, centred on x and z (wall units: back at z=0). Measure the exported GLB and USDZ
  programmatically (`private/` scratch `dims.mjs`) and compare with the published figure. A bevel grows a solid: shrink the extruded outline by the bevel.
- Silhouette, door thickness and gaps, handle shape or recess, hinges and covers, corner radii, feet and rollers, vents and grilles, side panel
  embossing, top plate, back and underside. From the photos at known mm scale; for each fitting, say if it is measured or estimated.
- The back: power cord with its Indian plug, hose and drain, compressor bay, back panel shape, rating plate. Modelled in 3D where the real one stands out.

**Materials**
- Door fronts, sides, plastics, glass, rubber, metal each get their own material with sensible metalness and roughness. No mirror-chrome on steel.
- Photo textures for printed surfaces only. Brushed metal is generated in the model's own colours, matched to the photo.

**Text and graphics (the readability rule)**
- Every word, number and icon on the product must be sharp when zoomed in. Photos are too soft to enlarge, so: erase each word from an upscaled copy of
  the photo and set it again, fitted to the box it has in the photo (`pipeline/scripts/tex_lg_panel.py` is the reference). Icons come from the vector
  control-panel diagram in the manual; seven-segment digits are drawn as polygons.
- Check at the zoom a customer would use (field of view 9 degrees, 2x pixel ratio), not just at the default view.
- Texture size: 7.2 px/mm for control panels, 2-4 px/mm elsewhere. Budget: GLB about 1.5 MB, USDZ about 2.5 MB. Say so when over.
- The energy label sticker uses this model's label. If the label in hand is another model's, do not use it; say it is missing.

**Controls are physical**
- Knobs, buttons and touch bars are raised 3D parts (a knob has a skirt, ring and brushed top; a button has a ring and a cap), not flat pictures.

**Moving parts are the appliance's own**
- A double-door fridge has two doors, each hinged on its real side, opening to the maker's published angle. A top-load washer has a lid hinged at the back.
  A drawer slides; a flap swings; a louvre pivots on its real axis. A door rotates round its hinge, never its centre.
- At most three parts (`BRIEF.md`); name the most important `hint`. Part order: top to bottom, left to right.
- Closed, open and every mix must be correct. The GLB has 2^n state clips plus `Rest` first; the USDZ uses the closed/open copy swap with
  parked copies (no visibility toggling). Never rename or reorder clips. Verify with the page test and the Apple importer.

**The inside is decorated, and decorated for the buyer**
- Appliance interiors are modelled from the open-door photos: every shelf, bin, drawer, light, vent, filter, knob and label the photo shows, with
  real names ("Fresh Zone", "Convertible").
- Refrigerators are stocked for the Indian, and especially south Indian, kitchen: an egg tray with eggs in the egg bin (the 6- or 12-slot tray);
  curd/dahi tubs and a steel tiffin; idli and dosa batter in a tub; coconut chutney pot; filter-coffee decoction bottle; milk sachets; buttermilk
  packets; ghee and pickle jars; fresh curry leaves, coriander, green chillies, drumsticks, brinjal, ladies' finger, tomato, onion, banana, coconut halves;
  water bottles (1 L and 2 L), soft-drink cans, fruit in the crisper; ice-cream tubs and frozen parathas, peas, corn and mixed-vegetable packs in the freezer.
  **Vegetarian only, plus eggs: no meat, fish or poultry anywhere in the stock, and no photo of any in the product pictures.** Juices, water and soft drinks are fine.
  Anything that shows in the maker's own stocked photo is kept where the photo puts it.
- If the product makes ice (a dispenser or a twist/slide tray), that part works: the tray slides or the maker is a visible, animated part, with ice cubes in it.
- Washing machines: the drum with its real hole or diamond pattern, the pulsator or the lifters, the filter, the detergent drawer or box with its real
  compartments, the door gasket. Air conditioners: filters, coil, vanes, louvres, pipe bundle only where a photo shows it.
- Stock moves with the part it sits in (door bins swing with the door).

## 3. Everything a product page needs
- `products.json` entry (shape of the existing ones): finishes with a USDZ per colour, `parts` with `zone` boxes (written by `saveZones`),
  `fit` (front, sides, back, top and a source note, only what the maker publishes), `specs` rows, 4 `hotspots` with copy from the maker's feature list,
  `orbit`, `arTip`, `summary`, `sizeNote`, `source`, `sangeethaUrl` (if listed).
- 4 photos at `photos/<id>/0-3.jpg` (900x900, white, centred, 0 = hero), taken from Sangeetha's and the maker's own photos.
- `logos/<brand>.png` (exists for LG, Samsung, Carrier, Bosch, Haier, Voltas).
- Quick Look banner via `make_banners.mjs`; Apple USDZ via `make_usdz.mjs` + `package_usdz.py`.
- The textures script for the product (`pipeline/scripts/tex_<slug>.py`) so the textures can be rebuilt.

## 4. How a product is built and checked (same every time)
1. Research (section 1) and write `private/research/<slug>/NOTES.md`: facts, sources, VERIFIED / ESTIMATED / UNVERIFIED.
2. Textures script -> `pipeline/tex/<slug>/`. Look at each texture next to its source.
3. Builder `pipeline/build3d/make_<slug>.mjs` (copy the nearest existing product). Build into a **staging copy of the site**, never over the live files:
   a scratch folder with symlinks to the site's pages and its own `models/`, a copy of `products.json`, and a server on another port.
4. Look at it: front, 3/4, side, back, top, close-ups of every text area (field of view 9 degrees), every part open, in the web viewer; then the USDZ in
   `tools/bin/render_usdz` (closed and open). Compare each against the maker's photo at the same angle.
5. Measure the GLB and USDZ bounds against the published size.
6. Fix, repeat. Promote the staged files only when they pass. `products.json` changes are small text edits in the file's own format (use `tidyJSON`).
7. Tests, all with 0 failures and no console errors: `test_site.mjs`, `test_features.mjs`, `test_xr.mjs` (Quest emulator, every product), `test_room.mjs`
   (photo tool), plus USDZ validation (0 issues).
8. Write what was estimated and what was left out (nothing is silently dropped) into `private/FIDELITY_NOTES.md` and `private/HANDOFF.md`.
9. Commit with a plain message; push only when told.

## 5. What we still cannot claim
Real-device behaviour (scale, floor contact, taps in Quick Look and Scene Viewer, Quest in a room), the maker's own typeface where we retypeset text,
and any figure marked ESTIMATED. Higher-resolution sources do not exist for most products; where a photo is soft we redraw, we do not invent.

## 6. Lessons from the first two builds under this benchmark (LG GLT2526XWPZ fridge, Samsung WA70BG4441BYTL top-loader)
- **A part inside another part.** The ice tray lives behind the freezer door and the detergent box sits under the lid. Give such a part `"needs": "<outer part key>"` in its products.json entry. The product page, the Quest scene and the tap test all open the outer part first and close the inner part before the outer one. Quick Look cannot enforce it (each part is independent there), but the inner part cannot be tapped while hidden.
- **Check a flat part's tap point.** Test taps use the middle of the closed part's front face; a flat lid is tapped on its top surface (test_features.mjs does this automatically).
- **Test scale by width.** `test_room.mjs` checks the drawn front width against the pinhole prediction, because a sloped or stepped top recedes and changes the silhouette's height.
- **Building from the manual.** Maker manuals give the part names, the door swing (an angle or a plan-view dimension), the clearances and a vector panel drawing. Render the drawing at 1000+ dpi and reuse its ink for icons and text (`tex_lg_panel.py`, `tex_samsung_wa70.py`). Its callout discs and frame must be removed.
- **Interiors.** Stock is separate small meshes grouped with the shelf or door they sit on, so it swings with the door. Printed labels on tubs and jars are wrapped round the cylinder (an open cylinder segment), never a flat plane. Keep the glass clear enough that the food shows.
- **Never rewrite products.json with a different formatter.** The file is `json.dumps(indent=2)`; builders that call `saveZones` run against a staging copy and the zones are copied back (see how `setzones.py` was used in this session), otherwise the whole file shows as changed.
- **Size budget.** About 1.5 MB GLB and 2.5 MB USDZ. The fridge came to 1.4 MB and 2.8 MB (about 1,000 small meshes, and each door is stored twice for Quick Look); lower segment counts on food items first.

## 7. Lessons from the third batch (LG GLT3426SNPZ fridge, Bosch WGA1420PIN washer, Voltas 183INV AC)
- **Fridge stock is Indian and recognisable** (owner's rule): eggs in the egg basket, idli batter and dosa batter in separate labelled tubs, curd, sambar, chutney, ghee, pickle, filter coffee, and Coke, Fanta, Thums Up and Sprite in cans (wrapped print on each can) and 2.25 L bottles. Labels are drawn by `tex_lg_glt3426.py` (`can_*.jpg`, `bottle_*.jpg`, `lbl_*.jpg`) and reused by the other fridge builders. Keep label words inside their box (check PAROTTA, GREEN PEAS, ICE CREAM).
- **A hotspot dot on a part blocks the headset tap.** In `xr.js` a hotspot ("spot") is picked before the part under it, so never put a hotspot at the centre of a part (the flap's centre). Offset it sideways.
- **Colour-neutral 360 frames** (Bosch sides) are recoloured from their luminance to the maker's colour; textures render about 25% brighter in the viewer, so darken (`SHADE`).
- **Avenir Next Condensed** matches the print width of Bosch's panel; Avenir Next suits the Voltas front.
- **Hinged flaps must stay above the floor** when open (Bosch pump flap: 90 degrees, not 105).
- **When the maker shows no photo of a part open, do not invent it.** Voltas gave no photo of the lifted front, so only the flap moves.
- **Never run a builder against the real products.json**: `saveZones` rewrites it with `tidyJSON` and the diff explodes. Build against `pipeline/entries/<id>.json`, then insert the entry with a python `json.dumps(indent=2, ensure_ascii=False)` round trip.
- **Cut-outs of maker graphics** (Voltas photos): mask by low saturation on the purple backdrop, close and keep the largest piece (cv2); clean the energy label of its callout dots.
- Fridge sizes: with the full stock the GLB is about 1.7 MB and the USDZ about 3.3 MB.

## 8. Realistic stock and "Organise" (26 Oct 2026)
- **The stock must look real, not like toys.** All fridge food comes from `pipeline/build3d/food.mjs` (lumpy noise-shaped tomatoes, onions, potatoes, apples, oranges, lemons, bananas, carrots, brinjals, capsicums, okra, drumsticks, chillies, coriander and curry leaves, cabbage, cauliflower, grapes, coconut halves, watermelon, eggs; lathe-turned cans and PET bottles; juice cartons and milk sachets) with skins from `pipeline/scripts/tex_food.py`, then photo crops from `tex_food_photos.py`. The LG and Samsung fridges share the layouts in `stock_lg.mjs`; only the shelf and basket heights are parameters.
- **Look at the vegetable drawer up close, next to a real photo of each item.** Check its colour, its size next to its neighbours and its shape. On 2 Nov the onions were called "very artificial". Their photo crop had come out a pink smear, and they were pointed teardrops, bigger than the tomatoes. They are now drawn by `tex_onion.py` (maroon, veins from root to neck, coppery dry skin) and shaped as a flattened globe 6 cm wide with a short neck, lying tipped over. Bake a tilt into the geometry, not a node rotation: `qa_fit` boxes each part before its rotation, so a rotated node reports a false cut.
- **Tag every stock item** (`userData.stock = true`, done by the food builders and by `stock_lg.mjs`'s own tubs, jars and blocks). The product page (`organise.js`) finds those nodes, starts the fridge **empty**, and the "Fill the fridge" button opens the doors and flies each item in from a pile in front. Anything not tagged stays in the empty fridge, so no loose old items.
- **Size cost:** realistic stock adds about 1 MB to the GLB (about 2.5 to 2.8 MB) and more to the Apple file. Segment counts are already low; do not add more detail without cutting elsewhere.
- **Never pass the real `products.json` to a builder** (`saveZones` rewrites it). The Samsung builder has no entry file: give it a copy.
- In AR, Apple Quick Look and Scene Viewer the fridge is shown full; only the web 3D view starts empty.

## 9. Real brands, the showcase set and testing (27 Oct 2026)
- **Real brands on the packs.** Fridge packaging wears the real brands' own pack photos (Open Food Facts, CC-BY-SA; see `pipeline/tex/brands/manifest.json` and `CREDITS.md`): iD, Amul, Nandini, Aavin, Real, Coca-Cola, Fanta, Thums Up, Sprite, Bisleri, Mother's Recipe and more. Flat packs are pouches or cartons sized from the manifest; cans and bottles wear the label photo over the arc it covers (`arcFor`). Door items face -z (`face()`), so the open door shows their labels. Keep downsized copies in `pipeline/tex/brands/small/` for the GLB (about 0.9 MB for all).
- **Restaurant packaging** (Nandhana Palace paper tub, RNR Biryani tin and box) uses only logos and official art, never photos of food, so the fridge stays vegetarian. Marks are shown with the owner's permission; confirm it in writing before the demo goes public.
- **Showcase set.** Products can be hidden with `"hidden": true` in products.json (index and product page skip them; their files stay). The current showcase shows one fridge (LG 343 L), one washer (LG 12 kg) and one air conditioner (Haier). Hidden products are not covered by the page tests: test them on a staging copy of the site with the flag stripped.
- **Testing is the main work.** Run before any push: `make_pages.mjs --check`, `test_site`, `test_features`, `test_controls`, `test_xr` (each visible id), `test_room`, `test_organise` (fridge), `test_trays`, `test_customer`, `build3d/qa_bounds.mjs <glb>` (0 stock items outside their compartment), `defight.mjs findFights` (look at any pair above 5 cm2 that is not at the 0.8 mm safe gap), the Apple importer render of each USDZ, and a customer walk-through with screenshots of every step (doors closed, open, Fill, Empty, drawer, baskets, close-ups at a 9 degree field of view).

## 10. Surface grain, studio light, laptop controls and exact AR size (29 Oct 2026)
The client asked to "feel each grain of the panel", for easier control on a laptop, and for AR at exactly the real size every time.
- **Find out what each panel is, from the maker.** Read the finish name and material on the maker's page and manual, then look at its close-up photos. Shiny Steel and similar door films (LG) are a printed hairline under a gloss coat: `hairline` plus `clearcoat`. A brushed-look front that runs across, or a washer door frame: `hairline_soft`, `dir: "h"`. Painted steel cabinets and sides: `peel_soft`, because factory paint is smooth. The full `peel` looked like embossed leather up close on the light Samsung WA70 body and the LG GLT3426 sides; it stays only on the dark LG washer body, where it reads as fine texture. Moulded plastic: `peel_strong`. Gloss white plastic: `peel_soft`, and **no grain at all on a panel that carries print** (logo, display, badge). Even the soft ripple mottled the Haier logo's dark ink from the default angle. When the maker does not publish the material (Haier HSO52 panel), pick the gentlest grain that matches the photos and write it down as ESTIMATED.
- **Grain maps.** `pipeline/scripts/tex_grain.py pipeline/tex/grain` makes tiled normal and roughness maps from filtered noise that wraps, so they tile without seams. Hairline covers 100 mm per tile with lines 0.1 to 0.3 mm wide; peel covers 128 mm per tile with 1 to 3 mm bumps. Each depth is its own file, because Apple's AR view wants normal maps at the standard scale (2, -1). Any other scale fails USD validation (`NonCompliantScaleValues`). To get a new depth, add a file; never set a strength.
- **How a builder uses them.** `lib.mjs` `GRAIN` lists the types. Pass `{ <material>: { type, dir, clearcoat: [amount, roughness] } }` as the 5th argument of `exportGLB`, with `dir: \`${TEX}/grain\``. `grainUVs` lays a second UV set in real metres, box-projected (so the grain is the same size on every face). `applyGrain` adds the normal and roughness maps on that set (glTF `texCoord 1`) and the clear coat (`KHR_materials_clearcoat`). `make_usdz.mjs` writes the second set as `primvars:st1`, plus the normal, roughness and clear-coat inputs. Builders without grain give byte-identical USD.
- **Look at every grain at the 4 degree lens, from the default angle as well as straight on, with the grain on and off.** model-viewer's `normalTexture.setTexture(null)` turns it off in the page. The tests can't judge this: the Samsung peel and the Haier logo passed every test and were still wrong.
- **Check it in Apple's engine.** `tools/bin/rk_materials <file.usdz> [out.png] [yaw] [zoom]` (from `pipeline/scripts/rk_materials.swift`) loads the file with RealityKit, the engine of Quick Look. It lists every material whose normal map, roughness map and clear coat RealityKit picked up, and can render a close-up. If a material is missing from the list, Quick Look won't show its grain.
- **Studio light for the web view.** `pipeline/scripts/make_studio_env.py env/studio.hdr` builds a neutral grey room with a big key light, two tall strip lights beside the front, a side strip, an overhead light and a rim light. The strips lay long highlights down a door, so the grain shows as the model turns. The room is mid grey, not white, so black glass and plastic stay black. `product.html` uses it with `environment-image="/env/studio.hdr" exposure="1.05"`. AR uses the real room's light.
- **Close-ups.** model-viewer will not bring the camera closer than 2.2 times the model's radius. Past that, `product.html` narrows the lens instead, down to 4 degrees (`min-field-of-view="4deg"`), which is close enough to see the grain. Zoom moves toward the point under the pointer. Zooming out brings the view back to the middle of the model. A double-click (double-tap on a phone) flies to that spot and faces its panel head-on, about 20 cm across, so nobody has to zoom and tilt; a single tap still opens a door, after a 320 ms wait to see whether a second tap follows.
- **Laptop controls.** model-viewer zoomed on every scroll, so a two-finger swipe zoomed instead of turning, and a click on the background re-centred or zoomed all the way out. Now `disable-tap` is set; a trackpad swipe turns the model; a pinch (or Ctrl and the wheel, or Safari's gesture events) zooms toward the pointer; a mouse wheel zooms. The arrow keys turn, + and - zoom and 0 resets, until the customer clicks or tabs into the side panel, where the arrows scroll it again. A Mac mouse wheel also reports `wheelDeltaY = -3 × deltaY`, like a trackpad. Chrome and Safari move it in exact steps of 4.000244140625 (the number mapbox-gl uses), so that is checked first, and each click zooms one step. The control rail has Front, Side, Back and Top buttons (hidden on phones). `pipeline/scripts/test_controls.mjs <base> <out> [ids]` tests all of this with real input events (`deltaX` for a swipe, the `ctrl` modifier for a pinch) and joins the list of tests to run before a push.
- **Exact AR size.** Scale is locked everywhere: `#allowsContentScaling=0` on the Quick Look link, `ar-scale="fixed"` for Android. The model stands on y = 0 in metres. Measure every promoted GLB and USDZ against the maker's width, height and depth. They must agree within 3 mm, apart from parts that really stick out (the rear cord and hoses, a handle). The Quick Look banner says "Real size, locked: W × H × D cm" (`make_banners.mjs`). The AR guide tells the customer to point the middle of the screen at the floor spot and move slowly; the model lands there at real size.
- **Open parts must stay in view.** The camera steps back while any part that swings 90 degrees or more is open (fridge and washer doors, the top-loader's lid). The Samsung lid used to run off the top of the view.
- **model-viewer's `toBlob` can crop.** After slow frames (the page's light loading, a big model), model-viewer lowers its render scale and keeps it low until something moves. `toBlob` on a still model then cuts a smaller piece out of the full-size picture. The photo tool sets `minimumRenderScale = 1` while it is open; `test_room` caught it, because the fridge's drawn width came out 25% too big.
- **Size cost.** Grain adds about 0.1 to 0.25 MB per GLB and per USDZ, because the maps are shared and small (44 to 89 KB each).
- Not yet given grain: the seven hidden products. Add it when each is brought back.

## 11. Point, place, and it stays (29 Oct 2026)
The client: staff start AR and point at a spot; the product must come to exactly that spot, stay there, and let the customer see it at real size. Usability first, no showing off.
- **Android (Chrome WebXR).** model-viewer put the product about 2 m along the camera's line of sight and only took the floor's height from the first hit, so pointing at a spot 3 m away left it 1.2 m short. One finger also slid it 30 cm. `product.html` now takes over floor placement (wall units keep model-viewer's own placement): the product is hidden and its real footprint (model-viewer's placement outline) follows a dot in the middle of the screen; **Place here**, or a tap on the camera view, stands the middle of its footprint on that spot, facing the phone. After that a finger can't slide it (two fingers still turn it where it stands) and its spot is re-applied every frame. **Move to another spot** starts again. It works by wrapping `moveToFloor` and `processInput` of model-viewer 4.0.0's AR renderer, found through the element's `renderer` symbol. If those are ever missing, model-viewer's own placement runs. Keep model-viewer pinned at 4.0.0 unless this is re-checked.
- **iPhone (Quick Look).** Apple stands the model by its origin on "the first detected plane" (WWDC19); it does not document putting it where the middle of the screen points, and a table counts as a plane too. Every floor model has its origin in the middle of its body at floor level (checked: x 0, bottom 0, within 2 cm front to back). The AC's origin is at its back, for the wall. Placement and dragging can't be changed from the page, so the guide says how to use it. To compare on a real iPhone, `?ql=free` on a product link opens a copy of the file without the floor anchor (`make_usdz.mjs … free` writes `<id>-<finish>-free.usdz`). True point-and-place on iPhone needs WebXR on iOS (a paid App Clip service) or our own app.
- **The guide before AR** is three numbered steps for staff: point at the spot, it stands there at real size (with W × H × D), walk around it. The note keeps iPhone users on AR (Object shrinks it). No gesture lists.
- **Test without a phone.** `pipeline/scripts/xr_phone.js` stands in for phone AR in Chrome: a flat floor 1.35 m below the start, hit tests, screen touches, and Chrome's full-screen overlay. `pipeline/scripts/test_arphone.mjs <base> <out> [ids]` aims it, checks the product lands within 1 mm of the spot, faces the phone, is scale 1, survives a finger drag and five taps, moves, and comes back after leaving AR. It is not ARCore: tracking, drift and shiny floors still need a real phone.

## 12. The iPhone file must look like the web model (30 Oct 2026)
RealityKit (Quick Look's engine) and three.js read the same numbers differently. `make_usdz.mjs` now corrects for it; check every USDZ after a build.
- **Part-metal turns dark.** A base colour with metallic between 0 and 0.5 (brushed steel doors, satin panels) renders far darker in RealityKit. The converter writes these as metallic 0 and lifts the base colour by 1 + 0.4 × metallic. The fridge door against its energy label went from 0.20 to 0.37 in room light and 0.47 in studio light (web 0.49, LG's photo 0.46).
- **Decals need their alpha wired.** A logo or print with alpha must connect `opacity` to the texture's alpha and set `opacityThreshold` (the glTF mask cutoff, or 0.05). Without the link the LG logo showed as a dark box; without the threshold it had a faint halo.
- **Each product writes its textures to its own folder** (`textures/<id>/`), with unique names. Before, products built into one folder overwrote each other's same-named images: the LG washer's file carried the Samsung top-loader's light grey front, sides and top.
- **Few meshes, or it stutters (2 Nov 2026).** Quick Look draws each mesh on its own, and again for its shadow. The LG 343 L with its stock had 1,262 meshes and 2,767 RealityKit entities, and a client found it "super laggy" on an iPhone. `make_usdz.mjs` now joins everything that moves together into one mesh per material: a whole part, or a group with no part inside. It is now 422 meshes and 453 entities, with the same triangles, and 7.4 MB instead of 9.0. See-through pieces stay one mesh each. Joined, a basket's middle sits further back, so it was drawn before the bottles in it and hid them. Count meshes and entities (`rk_load`) after every build. Diff RealityKit renders, closed and open, against the previous file: they must differ only at edges.
- **Check.** Every texture in a USDZ must match one in its own GLB (hash compare), `rk_materials` must give the published W × H and lowest point 0, and a RealityKit render under `env/studio.hdr` must match the web view and the maker's photo. Compare brightness as a ratio to the energy label's white, not in absolute terms: the Samsung front reads 0.86 in RealityKit against 0.82 in Samsung's photo, while the web shows it lighter (0.95).

## 13. Food fitted to its trays, and trays that come out (30 Oct 2026)
The food must fit the tray it sits in, and the trays must come out. LG's manual for the GLT3426 says the shelves, the vegetable drawer and the door baskets all lift out ("Lift the shelf up and remove it by pulling it out").
- **Shelf heights come from the maker's photo.** Measure the shelf fronts on the maker's open-fridge photo, scaled by a known part (the drawer cover), and check the scale against a second part (the control plate: 0.912 m measured, 0.905 m in the model). The LG 343 L shelves moved from 0.785 / 0.690 / 0.585 m to 0.834 / 0.711 / 0.587 m.
- **With the doors shut, nothing clashes.** Door baskets sit on the face of the door's liner and reach into the cabinet when the door is shut (105 mm for the LG bottle basket). The shelves end 1 cm short of them, and the drawer and freezer shelf end short of the baskets in front of them. `qa_fit.mjs` lists every overlap between a shut door and the cabinet, and it must list none. The LG 343 L had 36.
- **Stock each tray the way the maker stocks its photo.** Mostly one layer on each glass shelf (sachets can be piled, as people do), in rows spaced by each item's real size (`lineUp` in stock_lg.mjs). Tall cartons and bottles go in the door basket deep enough for them, and cans and frozen packs inside their baskets. Leave at least 1 cm of air under the shelf above. An item that doesn't fit goes somewhere else or is left out. Never scale it to fit.
- **Everything rests on something.** `settle` drops each item until it touches its tray or an item below it. It tests contact both ways: the item's points down, and the points below up into it. For a heap (the vegetable drawer), it tries 30 spots per item and keeps the lowest one where the item rests across its middle. An item that would come within 1 cm of the glass cover is left out. Long vegetables go in first and lie sideways, as in LG's photo.
- **Check with `qa_fit.mjs`** (pipeline/build3d). It measures from the meshes:
  - each item's gap to what it rests on, at most 3 mm;
  - its overlap with anything, at most 3 mm;
  - that it rests across its middle;
  - at least 1 cm of air above it;
  - no door clashes.
  Bounding boxes aren't enough for round food: a rotated grape's box hangs 5 mm below the grape. The LG 343 L went from 38 problems in 133 items to 0 in 125.
- **Faces point outward.** A one-sided mesh built inside out shows its far inner wall, and rays pass through its near side. `sweep()` in food.mjs built drumsticks, okra, chillies and banana fingers that way; it is fixed. Check a new food builder's meshes with a signed-volume test (positive means the faces point outward).
- **Trays that come out are one part.** `FridgeTrays` slides out with `needs: "fridge"`, and its button words come from `text`. The page, the room view and the headsets open the door first, and put the trays back before the door shuts. In the iPhone file, tapping the door shut snaps the trays back first (`make_usdz.mjs`; it does the same for the ice tray). Sentences that list the parts to open ("Open the freezer or fridge") skip parts that have `text`.
- **Clips only for one part moving.** `stateClips` writes Rest plus one clip per single-part move: 2^n × n clips (64 for four parts) instead of 2^n × (2^n − 1) (240). Every page moves one part at a time, and a part waits for the part it sits inside.
- **A clip starts only when the last one has ended.** If a new clip starts while the last is still running, model-viewer cross-fades between them, and setting `currentTime` to 0 rewinds that fade too. The new clip then stays hidden behind the old one, and a door the page calls open is drawn shut or half-open. This happened after Fill, after "Take out trays" with the door shut, and whenever the second press came within the 1 s clip. `togglePart` (product.html and room.js) now waits for the clip's `finished` event, then pauses the element before changing `animationName`.
- **Tests.** `test_trays.mjs` checks the button and the tap, the door opening first, the trays going back when the door shuts, Fill with the trays out, and a second press 930 ms after the first. After each step it checks that every part is drawn the way the page says: fully moved if open, at rest if shut. `test_organise.mjs` makes the same check after Fill. Run both with the rest of the suite.

## 14. Customer-view tests (1–2 Nov 2026)
Before a demo, send testers to the live site as real customers, each on their own device and with their own aims. The 1 Nov round:
- a 58-year-old choosing a fridge on an iPhone;
- a first-time buyer on a budget Android phone with a slow link;
- a salesperson demonstrating on an iPad;
- an engineer on a laptop.
Each judged from screenshots, not from the page's state alone. What they found, and the rule that came out of it:
- **No press is lost.** For 0.9 s after a press the page ignored the next one, and all four testers took that for a broken button. A press while a part moves now waits its turn (`pressPart` in product.html, `press` in room.js), and a second press on the same part meanwhile does nothing, so a double tap doesn't open and shut it. Fill waits for a moving door, and presses wait while Fill opens the doors.
- **Every button fits on every screen.** The fridge's five part buttons ran off a 1024 px laptop and a sideways iPad, and "Fill the fridge" couldn't be reached. When the buttons don't fit across the 3D view in one row they go under it (`fitParts`), measured again when Fill joins and when the words change. A sideways phone fits the 3D view and its buttons on the screen, and the AR bar scrolls with the page instead of covering the product.
- **A close-up keeps something to hold on to.** At 20 cm a double-tap on a plain washer front filled the screen with white. It is now 30 cm, with a "See all of it" button, and a second double-tap goes back.
- **What looks tappable is tappable.** The grey feature numbers (spot behind a shut door) shared the size labels' `dim` class, which turns clicks off. Keep class names apart; the feature labels use `away`.
- **A wall unit doesn't turn to its back.** A flat AC back read as broken. Wall units turn ±100° and have no Back view.
- **A shared link shows the product.** Link previews (WhatsApp) read only the HTML, so every product shared as "Product in 3D and AR" with no picture. `pipeline/scripts/make_pages.mjs` writes `p/<id>.html` for each product on show, with its title, summary and photo. Run it after any change to product.html or to a product's name, summary, photo or `hidden` flag. `--check` is part of the suite.
- **Back means back.** The catalogue keeps its search, filter and scroll position across a visit to a product.
- **Plain words.** The iPhone guide explains Quick Look's "AR" and "Object" switch, and its button says "Open in your room" or "Open on your wall". Tips say "click" on a laptop and "iPad" on an iPad. Cards give W, H and D.
- **Bad links.** An unknown product says so, without a console error. The model number works in capitals, and a trailing slash redirects.
`test_customer.mjs` checks all of these.

## 15. View in AR opens every time (28 Dec 2026)
"Some products open in AR, some don't", on real phones, while every test passed. No product was at fault. Whether AR opened depended on when the button was tapped and how the network behaved in that minute, so it looked like the product. The tests waited for the 3D view before they tapped and ran on a fast line. What was wrong, and the rule that came out of each:
- **The button answers from the moment it shows.** It was on the screen 5 to 8 s before the page's code was, and a tap in between did nothing. A small script beside the button now keeps the tap, and the page carries on with it.
- **Ask for the camera at the tap, not after the file.** Chrome opens the camera only within about 5 s of a tap. model-viewer waits for the 3D file first, so on a slow line it was refused, and then sent every later tap to Google's viewer, with no dot. The page opens the camera at once and brings the product in there.
- **What arrives with the camera on has to be set up by hand.** model-viewer takes a product down to its feet on the first camera frame, and frames the page's own view as it loads. A product that came in later stood 86 cm too low, and was half its size back on the page (`centre`, `reframe`).
- **Pieces of one file need `cache: "no-store"`.** Chrome lets one request at a time write a file to its cache, so the "parallel" pieces came one after another.
- **The page fetches the iPhone's file, not Quick Look.** On its own one connection the same 7 MB took 3 s or 90 s. The page fetches it in pieces, shows how far it has got and hands over the finished file. Packing the scene in binary took the typical file from 6 MB to 2.
- **What the person is waiting for gets the line.** On 4 Mbps, a 3 MB iPhone file took 15 s beside the 3D view's file and 7 s alone.
- **There is always a way to place it.** A plain or shiny floor may never be found, and Place here stayed dark. After 4 s the outline follows the dot at an estimated height and settles when the floor is found; a plain wall is marked where it meets the floor.
- **A floor can be found and still be wrong (29 Dec 2026).** "The height is wrong", with two photos from an iPhone. The product was exactly its size; the phone had put its floor 0.94 m under the real one, and Apple's own view stands a product on "the first detected plane" wherever that is. So a 178 cm fridge stood 0.9 m down and looked a metre tall. A page can't correct Apple's view. Our own placement trusted such a floor too: with the same numbers it showed the fridge 103 cm tall. A phone in a hand is not 2.2 m up, so a floor more than 1.9 m below the phone is never used; the estimate stands in (170 cm tall in that test) and the product settles when the phone corrects itself. A floor that is wrong by less than about half a metre still can't be told from a right one.
- **The clock can start before zero (29 Dec 2026).** A phone's first camera frame can carry a time from a few ms before AR was ready. model-viewer then played a door backwards from its start, which counts as finished: a door told to open in that moment was drawn shut while its button said Close. The page never lets that clock go back (`hookAR`), and `test_arphone.mjs` makes the first frame come early every time.
- **Measure an AR photo before changing a size.** The product's own corners are known to the millimetre, so four or more of them in the picture give the camera's place. If the phone comes out higher above the product's feet than a hand can be (about 1.9 m), or a real table's top higher than a table is, the phone's floor is wrong, not the product. Quick sign: you look down on the top of something taller than the phone.
- **Point-and-place on an iPhone runs in an App Clip, and that isn't Safari (29 Dec 2026, on trial).** Safari has no camera AR of its own for a web page, so `?ar=appclip` opens the page in Needle's App Clip. The first try on a real iPhone showed that App Clip's own sample room: it and its AR run on that phone, but our page hadn't reached it. The page now goes in Apple's own link for the App Clip, opened in the tap itself, by the product's plain address (an item code can hold a space, which was escaped twice inside the link). Inside, everything but the overlay element AR was asked to keep is hidden, and that element has to lie straight in the body, so the dot and the buttons move there for the time (`clipRoot` in product.html). The page's canvas is the picture, so its size is the sharpness. Ask for no feature as required, give the hit test no ray, bring your own close button. The stand-in in `test_ar_entry.mjs` hides and refuses the same things. Not yet seen working on a real iPhone.
- **Test like a stranger in a shop.** A first visit, mobile data, a tap as soon as the button shows, a stand-in phone that keeps the real one's rules. `test_real_phone.mjs` does this and is in the gate (page-realphone). Run it on the live site too, on a slow line (`NET=500,2`): there the page's code comes seconds later than from this Mac. That showed the button saying only "Opening AR…" for 12 s; the small script beside it now shows the progress from the start.
