# ar-menu: runbook

Proof of concept of a restaurant AR menu (Marek, 2026-12-05): every dish on the menu has a
QR code; scanning it on a phone opens the dish in 3D, and one tap places it on the table
in augmented reality at its real size. The demo uses three real dishes from the public
menu of Czerwony Wieprz (Warsaw, March 2026 card). It is an unofficial concept demo, not
affiliated with the restaurant: no logo, `noindex`, a note on every page.

Scope of the PoC, in Marek's words: make the mechanics work ("zespawnuje mi talerz z byle
placeholderem"), not model quality. Real models would be professional photogrammetry
scans of the actual dishes. Keep everything hardcoded until he asks for more.

## Live

- Menu: https://starljos.github.io/ar-menu/
- Dish page: `https://starljos.github.io/ar-menu/dish.html?d=<id>` (`golonka`, `schabowy`, `pierogi`)
- GitHub Pages serves `docs/` from `main` (public repo; Pages on a private repo needs a
  paid plan, and Scene Viewer fetches the GLB without cookies anyway). A push to `main`
  is live in about 30 s.

## How it works

- `docs/dish.html` uses `<model-viewer>` 4.0.0 with `ar ar-modes="scene-viewer webxr quick-look"`
  and `ar-scale="fixed"`, so the dish cannot be pinch-resized: size stays 1:1. Android opens
  Google Scene Viewer (needs ARCore / Google Play Services for AR); iPhone gets Quick Look
  from a USDZ model-viewer generates on the fly. The page also has a direct Scene Viewer
  `intent://` link as a fallback.
- AR needs a user tap: a QR can open the page, not the camera view directly.
- `docs/dishes.js` holds the dish names, prices, descriptions (hardcoded).
- `docs/models/<id>.glb`: placeholder dishes built from simple shapes by
  `tools/build-models.mjs` (three.js geometry -> glTF-Transform). Units are metres, origin
  at the table surface, plate 27 cm, board 36 x 25 cm; the script prints each bounding box.
  Keep GLBs plain core glTF (no Draco, meshopt, KTX2 or WebP) so Scene Viewer accepts them.
- `docs/qr/<id>.svg|png`: QR codes to the dish pages, from `tools/build-qr.mjs`.

## Build

```
cd tools; npm install
node build-models.mjs   # docs/models/*.glb
node build-qr.mjs       # docs/qr/*
node validate.mjs       # Khronos glTF validator: must report 0 errors
```

The validator matters: three.js renders files Scene Viewer refuses ("couldn't load
object"). The first build had zero-length normals that only the validator caught.

### Realistic models from a photo (2026-12-05)

Marek asked for realistic models after the placeholders worked. Without a Sketchfab login
(the vm-ai profile has none; its download API needs a token) the path that worked is:
a CC-licensed photo of the dish from Wikimedia Commons -> the public TRELLIS Space on
Hugging Face (`tools/gen/trellis.py name=photo.jpg`, about 45 s, textured GLB) ->
`node tools/fit-model.mjs in.glb docs/models/<id>.glb <food width m> --plate 0.27`, which
makes the flat axis vertical, scales to real size, sets it on the table and adds a white
plate (TRELLIS's background removal cuts a patterned plate away) -> `validate.mjs`.
Credit the photo in `dishes.js` (`credit`), as CC BY requires.

- Pierogi: from "Pierogi ruskie ze skwarkami - 2026.08.19.jpg" (Aw58, CC BY 4.0).
- Anonymous ZeroGPU quota on Hugging Face ran out after one model ("Try again in
  23:59"); `stabilityai/stable-fast-3d` (`tools/gen/sf3d.py`) failed the same moment.
  More needs a Hugging Face token (a free account gives more quota), the next day, or
  Sketchfab scans downloaded from a signed-in profile (candidates: "Schweinhaxe"
  `7cffbabb5a144699836235ffdaa76c07`, Standard licence; "Chicken Cutlet 03 —
  Photogrammetry" `87f45fcd68eb4a1494775818a05962e1`, CC BY).
- Photos picked for the other two: `Golonka_Poznan.JPG` (MOs810, CC BY-SA 4.0) and
  `Kotlet_Schabowy.jpg` (Dmitry Dzema, CC BY-SA 4.0).

### Ready-made models without a login: Objaverse (2026-12-05)

Objaverse (`huggingface.co/datasets/allenai/objaverse`, public, no token) mirrors about
800k CC-licensed Sketchfab models up to about 2022 as GLB. Find candidates with the
public Sketchfab search API (`downloadable=true`, sorted by likes), keep the uids that
appear in `object-paths.json.gz`, download `resolve/main/<path>`. Newer uploads (the
"Schweinhaxe" scan, the 2023 cutlet scans) are not in it.

Ready models come with floors and tables and in any unit: `fit-model.mjs <in> <out>
<width> --keep --drop "<floor regex>" --ref "<plate or glass node>" --tex 1024`
(`inspect-nodes.mjs` lists node names and sizes). Spec/gloss materials are converted to
metal/rough for Scene Viewer. Used so far (all CC BY 4.0, credited on the page):
kaczka = "Roast chicken" (daidaiaoko, a stand-in), creme = "Crème brûlée" (Loïc
Norgeot), melba = "Ice Cream Sundae" (Discover), tort = "Fruit Cream Cake" (Francesco
Coldesina). Melba is 10 MB (150 meshes); simplify it if it loads slowly.

### Real scans from the restaurant (RealityScan, 2026-12-05)

The target pipeline. Marek scanned a burger with RealityScan on his phone and put the
export (`model.glb` + 8K diffuse/normal JPGs, in a zip) in his Google Drive folder `3d`.
This session had no Drive connector and no Drive mount on kuna-ai; the vm-ai Chrome
profile is signed in to Drive, so the file came down through it into `~/Downloads`.

`node tools/crop-scan.mjs model.glb docs/models/<id>.glb --scale s [--radius r --dx --dz]`
fits the table plane (RANSAC), levels the scan, keeps the plate inside a circle, centres
it on y=0 and shrinks textures to 2K (8K textures are too big for phones).

- **The scan was not metric**: about 2.1x too big (a 56 cm plate, a 26 cm bun). Check it
  on a top-down height map (plate and bun outlines against a 5 cm grid) and scale to a
  known size; without a measurement a standard 27 cm plate was assumed (`--scale 0.48`,
  bun then 12 cm). Ask for the plate diameter at the next scan.
- The automatic plate radius (97th percentile of points above the table) caught table
  noise; the circle was set by hand from the height map (`--radius 0.285 --dx -0.01
  --dz 0.04`, in the scan's own units).

A new dish: add it to `dishes.js`, to the list in `build-qr.mjs`, and a model in
`build-models.mjs` (or drop a real-scale GLB into `docs/models/`).

## Verify

Desktop can show the page and the 3D render (the AR button is hidden where AR is not
supported, which includes desktop and headless Chrome). AR placement can only be checked
on a phone. Recording and how-to: `docs/howto/`.

Phones cache files for up to 10 minutes (GitHub Pages `max-age=600`) and the GLB URL
never changed, so a new model did not show. Bump `v` on the dish in `dishes.js` when its
model changes, and the `?v=` on `dishes.js` and the menu links when the pages change.
