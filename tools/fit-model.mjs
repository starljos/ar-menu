// Fits a generated GLB to real size: the thinnest axis becomes up, the widest horizontal
// extent is scaled to <width_m>, the model is centred and set on the table (min Y = 0).
// Usage: node fit-model.mjs <in.glb> <out.glb> <width_m> [--flip] [--rotx deg] [--rotz deg]
//   --keep            keep the model's own up axis (ready-made models are already Y-up)
//   --drop <regex>    remove mesh nodes whose name matches (backdrops, floors, tables)
//   --ref <regex>     scale so the nodes matching it (e.g. the plate) are <width_m> across
//   --tex <px>        resize textures to at most px (needs sharp); --plate <m> adds a plate
import { NodeIO } from '@gltf-transform/core';
import { getBounds, prune, dedup, metalRough, textureCompress } from '@gltf-transform/functions';
import sharp from 'sharp';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import * as THREE from 'three';

const [inp, out, widthArg, ...flags] = process.argv.slice(2);
const width = Number(widthArg);
const flag = n => { const i = flags.indexOf(n); return i < 0 ? null : (flags[i + 1] && !flags[i + 1].startsWith('--') ? Number(flags[i + 1]) : true); };
const sflag = n => { const i = flags.indexOf(n); return i < 0 ? null : flags[i + 1]; };
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(inp);
const scene = doc.getRoot().getDefaultScene() || doc.getRoot().listScenes()[0];
if (sflag('--drop')) {
  const re = new RegExp(sflag('--drop'), 'i');
  for (const n of doc.getRoot().listNodes()) if (n.getMesh() && re.test(n.getName())) { console.log('drop', n.getName()); n.dispose(); }
}
// Scene Viewer wants metal/rough PBR; convert spec/gloss materials.
if (doc.getRoot().listExtensionsUsed().some(e => e.extensionName === 'KHR_materials_pbrSpecularGlossiness')) await doc.transform(metalRough());
await doc.transform(prune(), dedup());
if (flag('--tex')) await doc.transform(textureCompress({ encoder: sharp, resize: [flag('--tex'), flag('--tex')] }));

// Wrap everything in one root node we can transform.
const root = doc.createNode('fit');
for (const n of scene.listChildren()) { scene.removeChild(n); root.addChild(n); }
scene.addChild(root);

const q = (axis, deg) => { const h = (deg * Math.PI) / 360, s = Math.sin(h); return axis === 'x' ? [s, 0, 0, Math.cos(h)] : [0, 0, s, Math.cos(h)]; };
const mul = (a, b) => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];

let b = getBounds(scene);
let size = b.max.map((v, i) => v - b.min[i]);
let rot = [0, 0, 0, 1];
// Auto: make the thinnest axis vertical (a plate photographed from above is flat).
const thin = flag('--keep') ? 1 : size.indexOf(Math.min(...size));
if (thin === 0) rot = q('z', 90); else if (thin === 2) rot = q('x', -90);
if (flag('--rotx')) rot = mul(q('x', flag('--rotx')), rot);
if (flag('--rotz')) rot = mul(q('z', flag('--rotz')), rot);
if (flag('--flip')) rot = mul(q('x', 180), rot);
root.setRotation(rot);

b = getBounds(scene); size = b.max.map((v, i) => v - b.min[i]);
let refB = b;
if (sflag('--ref')) {
  const re = new RegExp(sflag('--ref'), 'i');
  const hits = doc.getRoot().listNodes().filter(n => n.getMesh() && re.test(n.getName()));
  if (!hits.length) throw new Error('no node matches --ref');
  refB = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
  for (const n of hits) { const nb = getBounds(n); for (let i = 0; i < 3; i++) { refB.min[i] = Math.min(refB.min[i], nb.min[i]); refB.max[i] = Math.max(refB.max[i], nb.max[i]); } }
}
const s = width / Math.max(refB.max[0] - refB.min[0], refB.max[2] - refB.min[2]);
root.setScale([s, s, s]);
b = getBounds(scene);
const c = [(b.min[0] + b.max[0]) / 2, b.min[1], (b.min[2] + b.max[2]) / 2];
root.setTranslation([-c[0], -c[1], -c[2]]);
// --plate <diameter_m>: generators often cut the plate away with the background; add a white one.
if (flag('--plate')) {
  const R = flag('--plate') / 2, k = R / 0.135;
  const pts = [[0, 0.004], [0.085, 0.004], [0.09, 0], [0.097, 0.006], [0.135, 0.019], [0.135, 0.021], [0.131, 0.021], [0.095, 0.010], [0.088, 0.008], [0, 0.008]]
    .map(([x, y]) => new THREE.Vector2(x * k, y));
  const geo = new THREE.LatheGeometry(pts, 64); geo.computeVertexNormals();
  const n = geo.attributes.normal.array;
  for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]); if (!(l > 1e-6)) { n[i] = 0; n[i + 1] = 1; n[i + 2] = 0; } else { n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; } }
  const buf = doc.getRoot().listBuffers()[0];
  const prim = doc.createPrimitive()
    .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(new Float32Array(geo.attributes.position.array)).setBuffer(buf))
    .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(new Float32Array(n)).setBuffer(buf))
    .setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(geo.index.array)).setBuffer(buf))
    .setMaterial(doc.createMaterial('talerz').setBaseColorFactor([0.93, 0.93, 0.9, 1]).setRoughnessFactor(0.15).setMetallicFactor(0).setDoubleSided(true));
  scene.addChild(doc.createNode('talerz').setMesh(doc.createMesh('talerz').addPrimitive(prim)));
  const t = root.getTranslation(); root.setTranslation([t[0], t[1] + 0.006, t[2]]); // food sits in the plate's well
}
b = getBounds(scene); size = b.max.map((v, i) => v - b.min[i]);
console.log(`${out}: ${(size[0] * 100).toFixed(1)} x ${(size[2] * 100).toFixed(1)} cm, ${(size[1] * 100).toFixed(1)} cm tall, thin axis was ${'xyz'[thin]}`);
await io.write(out, doc);
