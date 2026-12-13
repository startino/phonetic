import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
const [, , D, brandPath, repoRoot] = process.argv;
const brand = JSON.parse(fs.readFileSync(brandPath, 'utf8'));
const cards = JSON.parse(fs.readFileSync(path.join(D, 'cards.json'), 'utf8'));
const footer = JSON.parse(fs.readFileSync(path.join(D, 'footer.json'), 'utf8'));
const font = fs.readFileSync(path.join(repoRoot, brand.font)).toString('base64');
const logo = fs.readFileSync(path.join(repoRoot, brand.logo)).toString('base64');
const css = `
@font-face{font-family:'${brand.fontFamily}';src:url(data:font/woff2;base64,${font}) format('woff2');font-weight:300 900;font-display:block}
:root{--surface:${brand.surface};--border:${brand.border};--text:${brand.text};--text2:${brand.text2};--subtle:${brand.subtle};--accent:${brand.accent};--accent2:${brand.accent2};--ok:${brand.ok};--warn:${brand.warn};--bad:${brand.bad}}
*{box-sizing:border-box;margin:0}
html,body{width:1440px;height:900px;background:${brand.background};color:var(--text);font-family:'${brand.fontFamily}',sans-serif;overflow:hidden}
.brand{position:absolute;left:120px;top:64px;display:flex;align-items:center;gap:12px;font-size:22px;font-weight:700;color:var(--text)}
.brand img{width:30px;height:30px}
.wrap{height:100%;padding:150px 120px 110px;display:flex;flex-direction:column;justify-content:center;gap:28px}
.kicker{font-size:20px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--accent)}
h1{font-size:70px;font-weight:700;line-height:1.05;letter-spacing:-.02em}
h1 small{display:block;font-size:30px;font-weight:500;color:var(--subtle);margin-top:20px;letter-spacing:0;line-height:1.4}
.sub{font-size:28px;color:var(--subtle);line-height:1.45;max-width:1040px}
.chip{display:inline-flex;align-items:center;gap:12px;background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:14px 22px;font-size:24px;color:var(--text2)}
.row{display:flex;gap:16px;flex-wrap:wrap}
.dot{width:14px;height:14px;border-radius:50%;background:var(--accent)}
.dot.ok{background:var(--ok)} .dot.warn{background:var(--warn)} .dot.bad{background:var(--bad)}
ol{counter-reset:s;list-style:none;display:flex;flex-direction:column;gap:20px;font-size:31px;line-height:1.35;color:var(--text2)}
ol li{display:flex;gap:22px;align-items:flex-start}
ol li::before{counter-increment:s;content:counter(s);flex:0 0 52px;height:52px;border-radius:12px;background:linear-gradient(135deg,var(--accent) 0%,var(--accent2) 100%);color:#0a0e1a;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:26px}
.ok{color:var(--ok)} .muted{color:var(--subtle)} .warn{color:var(--warn)}
.foot{position:absolute;left:120px;bottom:56px;font-size:20px;color:var(--subtle);display:flex;gap:14px;align-items:center}
.foot b{color:var(--text2);font-weight:600}
.badge{position:absolute;right:120px;top:72px;font-size:18px;font-weight:700;color:var(--subtle);letter-spacing:.1em;text-transform:uppercase}
`;
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/run/current-system/sw/bin/google-chrome', args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
fs.mkdirSync(path.join(D, 'cards'), { recursive: true });
for (const card of cards) {
	await page.setContent(`<!doctype html><html><head><style>${css}</style></head><body><div class="brand"><img src="data:image/png;base64,${logo}" alt=""><span>${brand.name}</span></div>${card.html}<div class="foot"><b>${footer.title}</b><span>${footer.note}</span></div><div class="badge">${card.badge ?? ''}</div></body></html>`, { waitUntil: 'load' });
	await page.evaluate(() => document.fonts.ready);
	await page.waitForTimeout(300);
	await page.screenshot({ path: path.join(D, 'cards', `${card.id}.png`) });
	console.log('card', card.id);
}
await browser.close();
