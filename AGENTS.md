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

A new dish: add it to `dishes.js`, to the list in `build-qr.mjs`, and a model in
`build-models.mjs` (or drop a real-scale GLB into `docs/models/`).

## Verify

Desktop can show the page and the 3D render (the AR button is hidden where AR is not
supported, which includes desktop and headless Chrome). AR placement can only be checked
on a phone. Recording and how-to: `docs/howto/`.
