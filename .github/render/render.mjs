// Gera PNGs das vistas 3D da pia (usado só pelo workflow render-pia).
import { chromium } from 'playwright';
import fs from 'node:fs';
const out = process.argv[2] || 'renders';
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, acceptDownloads: true });
page.setDefaultTimeout(900000);
const tap = (sel) => page.evaluate((s) => { setTimeout(() => document.querySelector(s).click(), 0); }, sel);
page.on('console', (m) => console.log('[page]', m.type(), m.text()));
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto('http://localhost:8765/', { waitUntil: 'networkidle' });
const save = async (trigger, name) => {
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 900000 }), trigger()]);
  await dl.saveAs(`${out}/${name}.png`); console.log('saved', name);
};
await tap('[data-tab=high]');
await page.waitForSelector('#views button[data-view=pia]', { timeout: 900000 });
await page.waitForTimeout(25000);
const views = [['piaPorta', 4], ['piaCima', 5], ['cozinha', 6]];
for (const [v, i] of views) {
  // vista instantânea: a animação de 700 ms não termina a tempo com o render por software
  await page.evaluate((n) => { setTimeout(() => window.__app.viewers.high.setView(n, true), 0); }, v);
  await page.waitForTimeout(12000);
  await save(() => tap('#shotBtn'), `${String(i).padStart(2, '0')}-${v}`);
}
await browser.close();
