// Builds placeholder dish GLBs (metres, origin at the table surface) into docs/models.
// PoC only: simple shapes at real size. Real dishes would be photogrammetry scans.
import * as THREE from 'three';
import { Document, NodeIO } from '@gltf-transform/core';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../docs/models');

function addMesh(doc, scene, buffer, geo, color, { rough = 0.6, name = 'part', double = false } = {}) {
  geo.computeVertexNormals();
  const n = geo.attributes.normal.array; // degenerate spots (lathe axis, poles) give zero normals: glTF wants unit length
  for (let i = 0; i < n.length; i += 3) {
    const l = Math.hypot(n[i], n[i + 1], n[i + 2]);
    if (!(l > 1e-6)) { n[i] = 0; n[i + 1] = 1; n[i + 2] = 0; } else { n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; }
  }
  const pos = doc.createAccessor().setType('VEC3').setArray(new Float32Array(geo.attributes.position.array)).setBuffer(buffer);
  const nor = doc.createAccessor().setType('VEC3').setArray(new Float32Array(geo.attributes.normal.array)).setBuffer(buffer);
  const prim = doc.createPrimitive().setAttribute('POSITION', pos).setAttribute('NORMAL', nor);
  if (geo.index) prim.setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(geo.index.array)).setBuffer(buffer));
  const c = new THREE.Color(color); // sRGB hex -> linear
  const mat = doc.createMaterial(name).setBaseColorFactor([c.r, c.g, c.b, 1]).setRoughnessFactor(rough).setMetallicFactor(0).setDoubleSided(double);
  prim.setMaterial(mat);
  scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(prim)));
}

const g = (geo, { s = [1, 1, 1], r = [0, 0, 0], t = [0, 0, 0] } = {}) => {
  geo.scale(...s); geo.rotateX(r[0]); geo.rotateY(r[1]); geo.rotateZ(r[2]); geo.translate(...t); return geo;
};

function plate() { // flat dinner plate, 27 cm across, 2 cm tall
  const pts = [[0, 0.004], [0.085, 0.004], [0.09, 0], [0.097, 0.006], [0.135, 0.019], [0.135, 0.021], [0.131, 0.021], [0.095, 0.010], [0.088, 0.008], [0, 0.008]]
    .map(([x, y]) => new THREE.Vector2(x, y));
  return new THREE.LatheGeometry(pts, 64);
}

async function build(name, parts) {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const scene = doc.createScene(name);
  doc.getRoot().setDefaultScene(scene);
  const box = new THREE.Box3();
  for (const [geo, color, opts] of parts) { geo.computeBoundingBox(); box.union(geo.boundingBox); addMesh(doc, scene, buffer, geo, color, opts); }
  const sz = box.getSize(new THREE.Vector3());
  console.log(`${name}: ${(sz.x * 100).toFixed(1)} x ${(sz.z * 100).toFixed(1)} cm, ${(sz.y * 100).toFixed(1)} cm tall, minY=${box.min.y.toFixed(3)}`);
  await new NodeIO().write(path.join(OUT, `${name}.glb`), doc);
}

const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();

// 1. Golonka Ericha: knuckle on a wooden board with fried cabbage.
await build('golonka', [
  [g(new THREE.BoxGeometry(0.36, 0.022, 0.25), { t: [0, 0.011, 0] }), '#9a6b3f', { name: 'deska', rough: 0.8 }],
  [g(new THREE.SphereGeometry(1, 40, 28), { s: [0.08, 0.065, 0.068], t: [-0.04, 0.022 + 0.06, 0] }), '#7a3f16', { name: 'golonka', rough: 0.35 }],
  [g(new THREE.CylinderGeometry(0.012, 0.016, 0.07, 20), { r: [0, 0, Math.PI / 2.6], t: [0.05, 0.022 + 0.085, 0] }), '#efe6d2', { name: 'kosc', rough: 0.5 }],
  [g(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), { s: [0.055, 0.03, 0.05], t: [0.1, 0.022, 0.05] }), '#d9c46a', { name: 'kapusta', rough: 0.7 }],
]);

// 2. Proletariacki kotlet schabowy: big breaded cutlet, potatoes, mizeria.
const potatoes = [[0.05, -0.065], [0.075, -0.035], [0.03, -0.085]].map(([x, z]) =>
  [g(new THREE.SphereGeometry(1, 20, 14), { s: [0.022, 0.018, 0.02], t: [x, 0.008 + 0.015, z] }), '#f1d36b', { name: 'ziemniak', rough: 0.55 }]);
await build('schabowy', [
  [plate(), '#f7f7f2', { name: 'talerz', rough: 0.15, double: true }],
  [g(new THREE.CylinderGeometry(1, 1, 0.014, 48), { s: [0.1, 1, 0.07], r: [0, 0.3, 0], t: [-0.025, 0.008 + 0.007, 0.02] }), '#c8862f', { name: 'kotlet', rough: 0.85 }],
  ...potatoes,
  [g(new THREE.CylinderGeometry(0.045, 0.035, 0.045, 32, 1, true), { t: [0.21, 0.0225, 0] }), '#ffffff', { name: 'miseczka', rough: 0.15, double: true }],
  [g(new THREE.CylinderGeometry(0.043, 0.043, 0.004, 32), { t: [0.21, 0.035, 0] }), '#cfe0b0', { name: 'mizeria', rough: 0.6 }],
]);

// 3. Pierogi ukraińskie: 7 half-moon dumplings with fried onion.
const pierogi = [];
for (let i = 0; i < 7; i++) {
  const a = (i / 6) * Math.PI * 2, rr = i === 6 ? 0 : 0.065;
  const geo = new THREE.CylinderGeometry(0.035, 0.035, 1, 24, 1, false, 0, Math.PI);
  geo.scale(1, 0.016, 1);
  pierogi.push([g(geo, { r: [0, a + 1.2 + rnd(), 0], t: [Math.cos(a) * rr, 0.008 + 0.008, Math.sin(a) * rr] }), '#f3e6c4', { name: 'pierog', rough: 0.6 }]);
}
const onion = [];
for (let i = 0; i < 14; i++) onion.push([g(new THREE.SphereGeometry(0.006, 8, 6), { s: [1.4, 0.6, 1], t: [(rnd() - 0.5) * 0.14, 0.026, (rnd() - 0.5) * 0.14] }), '#8a5320', { name: 'cebulka', rough: 0.5 }]);
await build('pierogi', [[plate(), '#f7f7f2', { name: 'talerz', rough: 0.15, double: true }], ...pierogi, ...onion]);
