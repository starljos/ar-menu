// Demo take: node ~/.claude/skills/demo-recording/scripts/browser/record.mjs docs/howto/ar-menu-demo.mjs --out docs/howto/media
export const meta = {
  title: 'Menu AR – prototyp',
  start: 'https://starljos.github.io/ar-menu/',
};

// Headless Chrome has no AR, so model-viewer hides its button; show the same button as a labelled preview.
const MOCK = `(() => { if (document.getElementById('mock')) return;
  const b = document.createElement('button'); b.id = 'mock'; b.textContent = 'Postaw na stole';
  b.style.cssText = 'position:fixed;left:50%;top:60%;transform:translateX(-50%);border:0;border-radius:999px;background:#c62828;color:#fff;font:700 18px system-ui;padding:14px 26px;box-shadow:0 4px 16px #0008;z-index:9';
  document.body.appendChild(b); })()`;

export default async function (rec) {
  await rec.card('Menu w rozszerzonej rzeczywistości', 'prototyp: QR przy daniu → danie na stole', 2400);
  await rec.card(null);
  await rec.say('Menu z kodem QR przy każdym daniu', 2200);
  await rec.caption('Skanujesz QR albo dotykasz dania');
  await rec.click({ text: 'Golonka Ericha' }, { moveMs: 900, after: 1500 });
  await rec.say('Danie w 3D, w prawdziwym rozmiarze: deska 36 × 25 cm', 3000);
  await rec.eval(MOCK);
  await rec.caption('Podgląd: na telefonie jest tu przycisk');
  await rec.click({ css: '#mock' }, { moveMs: 800, after: 600, visualOnly: true });
  await rec.say('Kamera się włącza, a golonka staje na Twoim stole 1:1', 3000);
  await rec.caption('Wracamy do menu');
  await rec.click({ text: '← menu' }, { moveMs: 700, after: 1200 });
  await rec.click({ text: 'Pierogi ukraińskie' }, { moveMs: 900, after: 1500 });
  await rec.say('Pierogi na talerzu 27 cm – modele to na razie placeholdery', 3200);
  await rec.caption('');
  await rec.card('Wypróbuj na telefonie', 'starljos.github.io/ar-menu', 2400);
}
