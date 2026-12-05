// Runs the Khronos glTF validator on every docs/models/*.glb (Scene Viewer is stricter than three.js).
import validator from 'gltf-validator';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../docs/models');
let bad = 0;
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.glb'))) {
  const r = await validator.validateBytes(new Uint8Array(fs.readFileSync(path.join(dir, f))));
  const { numErrors, numWarnings, messages } = r.issues;
  bad += numErrors;
  console.log(`${f}: ${numErrors} errors, ${numWarnings} warnings`, messages.slice(0, 4).map(m => `${m.code} ${m.pointer || ''}`).join('; '));
}
process.exit(bad ? 1 : 0);
