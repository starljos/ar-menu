// Writes one QR SVG per dish (docs/qr/<id>.svg) pointing at the dish page on GitHub Pages.
import QRCode from 'qrcode';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../docs');
const SITE = 'https://starljos.github.io/ar-menu/';
for (const id of ['burger', 'golonka', 'schabowy', 'pierogi', 'kaczka', 'creme', 'melba', 'tort']) {
  const url = `${SITE}dish.html?d=${id}`; // no ?v here: printed QRs must keep working
  fs.writeFileSync(path.join(root, 'qr', `${id}.svg`), await QRCode.toString(url, { type: 'svg', margin: 1, color: { dark: '#1d1412', light: '#ffffff' } }));
  await QRCode.toFile(path.join(root, 'qr', `${id}.png`), url, { width: 600, margin: 2 });
  console.log(id, url);
}
