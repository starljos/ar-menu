// Cuts a dish out of a phone photogrammetry scan (RealityScan): fits the table plane (RANSAC),
// levels the scan so the table is y=0, keeps what stands on it inside a circle around the
// plate, keeps the scan's own metric scale (or --scale), and shrinks textures for phones.
// Usage: node crop-scan.mjs <in.glb> <out.glb> [--lift m] [--radius m] [--dx m --dz m] [--tex px] [--scale s]
// Phone scans are not always metric: check the plate on a top-down height map and pass --scale.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, dedup, textureCompress, compactPrimitive, getBounds } from '@gltf-transform/functions';
import * as THREE from 'three';
import sharp from 'sharp';

const [inp, out, ...flags] = process.argv.slice(2);
const opt = (n, d) => { const i = flags.indexOf(n); return i < 0 ? d : Number(flags[i + 1]); };
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(inp);
const scene = doc.getRoot().getDefaultScene() || doc.getRoot().listScenes()[0];
const prims = doc.getRoot().listMeshes().flatMap(m => m.listPrimitives());
const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
for (const n of doc.getRoot().listNodes()) if (n.getMesh() && n.getWorldMatrix().some((v, i) => Math.abs(v - I[i]) > 1e-9)) throw new Error('mesh node has a transform; not handled');

// 1. Table plane by RANSAC on a sample of vertices (the table is the largest flat surface).
const all = prims.map(p => p.getAttribute('POSITION').getArray());
const sample = [];
let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (const a of all) for (let k = 0; k < 20000; k++) { const i = Math.floor(rnd() * (a.length / 3)) * 3; sample.push(new THREE.Vector3(a[i], a[i + 1], a[i + 2])); }
let best = { n: null, d: 0, count: -1 };
for (let it = 0; it < 500; it++) {
  const [p1, p2, p3] = [0, 1, 2].map(() => sample[Math.floor(rnd() * sample.length)]);
  const n = new THREE.Vector3().subVectors(p2, p1).cross(new THREE.Vector3().subVectors(p3, p1));
  if (n.length() < 1e-9) continue; n.normalize(); if (n.y < 0) n.negate();
  if (n.y < 0.7) continue; // the table is roughly horizontal
  const d = -n.dot(p1); let c = 0;
  for (const p of sample) if (Math.abs(n.dot(p) + d) < 0.003) c++;
  if (c > best.count) best = { n, d, count: c };
}
const tilt = THREE.MathUtils.radToDeg(Math.acos(best.n.y));
console.log(`table plane: ${(100 * best.count / sample.length).toFixed(0)}% of points, tilt ${tilt.toFixed(1)} deg`);

// 2. Level it: bake rotation (plane normal -> +Y) and height offset into the vertices.
const q = new THREE.Quaternion().setFromUnitVectors(best.n, new THREE.Vector3(0, 1, 0));
const v = new THREE.Vector3();
for (const p of prims) {
  for (const sem of ['POSITION', 'NORMAL', 'TANGENT']) {
    const acc = p.getAttribute(sem); if (!acc) continue;
    const a = acc.getArray(), st = acc.getElementSize();
    for (let i = 0; i < a.length; i += st) {
      v.set(a[i], a[i + 1], a[i + 2]);
      if (sem === 'POSITION') { v.applyQuaternion(q); v.y += best.d; } else v.applyQuaternion(q);
      a[i] = v.x; a[i + 1] = v.y; a[i + 2] = v.z;
    }
    acc.setArray(a);
  }
}

// 3. Plate: points above the table; centre = median, radius = 97th percentile.
const lift = opt('--lift', 0.004);
const band = []; for (const p of prims) { const a = p.getAttribute('POSITION').getArray(); for (let i = 0; i < a.length; i += 3) if (a[i + 1] > lift) band.push([a[i], a[i + 2]]); }
const med = k => band.map(b => b[k]).sort((x, y) => x - y)[band.length >> 1];
const cx = med(0) + opt('--dx', 0), cz = med(1) + opt('--dz', 0); // --dx/--dz nudge the circle onto the plate
const ds = band.map(([x, z]) => Math.hypot(x - cx, z - cz)).sort((x, y) => x - y);
const R = opt('--radius', ds[Math.floor(ds.length * 0.97)] + 0.005);
console.log(`centre=(${cx.toFixed(3)}, ${cz.toFixed(3)}) radius=${(R * 100).toFixed(1)} cm`);

// 4. Keep triangles inside the circle and above the table.
for (const p of prims) {
  const a = p.getAttribute('POSITION').getArray(), idx = p.getIndices().getArray(), keep = [];
  const ok = i => a[i * 3 + 1] > lift * 0.5 && Math.hypot(a[i * 3] - cx, a[i * 3 + 2] - cz) < R;
  for (let t = 0; t < idx.length; t += 3) if (ok(idx[t]) && ok(idx[t + 1]) && ok(idx[t + 2])) keep.push(idx[t], idx[t + 1], idx[t + 2]);
  p.getIndices().setArray(new Uint32Array(keep));
  compactPrimitive(p);
}

// 5. Centre on the table, optional scale; shrink textures.
const s = opt('--scale', 1);
const root = doc.createNode('scan');
for (const n of scene.listChildren()) { scene.removeChild(n); root.addChild(n); }
scene.addChild(root);
root.setScale([s, s, s]).setTranslation([-cx * s, 0, -cz * s]);
await doc.transform(prune(), dedup(), textureCompress({ encoder: sharp, resize: [opt('--tex', 2048), opt('--tex', 2048)] }));
const b = getBounds(scene), sz = b.max.map((x, i) => ((x - b.min[i]) * 100).toFixed(1));
console.log(`${out}: ${sz[0]} x ${sz[2]} cm, ${sz[1]} cm tall, min y ${b.min[1].toFixed(3)}`);
await io.write(out, doc);
