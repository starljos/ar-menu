// Lists mesh nodes with their world-space size, to spot backdrops and props: node inspect-nodes.mjs a.glb
import { NodeIO } from '@gltf-transform/core';
import { getBounds } from '@gltf-transform/functions';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';

const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(process.argv[2]);
const rows = [];
for (const n of doc.getRoot().listNodes()) {
  if (!n.getMesh()) continue;
  const b = getBounds(n);
  rows.push([n.getName(), n.getMesh().listPrimitives().map(p => p.getMaterial()?.getName()).join('/'), b.max.map((v, i) => (v - b.min[i]).toFixed(2)).join('x'), b.min[1].toFixed(2)]);
}
const lim = Number(process.argv[3] || 40);
for (const r of rows.slice(0, lim)) console.log(r.join(' | '));
if (rows.length > lim) console.log('...', rows.length, 'mesh nodes');
