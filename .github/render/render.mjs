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
await page.waitForTimeout(2000);
await save(() => tap('[data-act=pngPlan]'), '00-planta');
await tap('[data-tab=high]');
await page.waitForSelector('#views button[data-view=pia]', { timeout: 900000 });
await page.waitForTimeout(25000);
const views = ['pia', 'piaDetalhe', 'piaDireita', 'piaPorta', 'piaCima', 'cozinha', 'isometrica'];
let i = 1;
for (const v of views) {
  await tap(`#views button[data-view=${v}]`);
  await page.waitForTimeout(6000);
  await save(() => tap('#shotBtn'), `${String(i++).padStart(2, '0')}-${v}`);
}
await browser.close();
