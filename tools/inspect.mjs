// Prints size (m), bounds, meshes, textures and extensions of GLB files: node inspect.mjs a.glb b.glb
import { NodeIO } from '@gltf-transform/core';
import { getBounds } from '@gltf-transform/functions';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
for (const f of process.argv.slice(2)) {
  const doc = await io.read(f); const r = doc.getRoot();
  const b = getBounds(r.getDefaultScene() || r.listScenes()[0]);
  const sz = b.max.map((v, i) => (v - b.min[i]).toFixed(3));
  const tex = r.listTextures().map(t => (t.getSize() || []).join('x') + ' ' + t.getMimeType());
  console.log(f.split(/[\\/]/).pop(), '| size', sz.join(' x '), '| min', b.min.map(v => v.toFixed(3)).join(','),
    '| meshes', r.listMeshes().length, '| tex', tex.join(', '), '| ext', r.listExtensionsUsed().map(e => e.extensionName).join(','),
    '| anims', r.listAnimations().length);
}
