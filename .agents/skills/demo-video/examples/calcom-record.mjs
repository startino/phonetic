import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const D = process.argv[2];
const email = process.env.DEMO_EMAIL;
const password = process.env.DEMO_PASSWORD;
const adminEmail = process.env.ADMIN_EMAIL;
const adminPassword = process.env.ADMIN_PASSWORD;
const marks = [];
const t0 = Date.now();
const mark = (name) => { marks.push({ name, at: (Date.now() - t0) / 1000 }); console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s] ${name}`); };
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const rand = (a, b) => a + Math.random() * (b - a);

const CURSOR_SCRIPT = `(() => {
	if (window.__demoCursor) return;
	const make = () => {
		if (!document.body || document.getElementById('__demo_cursor')) return;
		const c = document.createElement('div');
		c.id = '__demo_cursor';
		c.innerHTML = '<svg width="26" height="30" viewBox="0 0 26 30" xmlns="http://www.w3.org/2000/svg"><path d="M2 2 L2 24 L8 18.5 L12.5 28 L16.5 26.2 L12 17 L20 17 Z" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/></svg>';
		Object.assign(c.style, { position: 'fixed', left: '0px', top: '0px', zIndex: '2147483647', pointerEvents: 'none', filter: 'drop-shadow(0 2px 3px rgba(0,0,0,.45))', transform: 'translate(-2px,-2px)', transition: 'none' });
		const r = document.createElement('div');
		r.id = '__demo_ripple';
		Object.assign(r.style, { position: 'fixed', width: '36px', height: '36px', borderRadius: '50%', border: '3px solid #45dfa4', zIndex: '2147483646', pointerEvents: 'none', opacity: '0', transform: 'translate(-50%,-50%) scale(.3)' });
		document.body.appendChild(c); document.body.appendChild(r);
		const saved = sessionStorage.getItem('__demo_cursor_pos');
		if (saved) { const [x, y] = saved.split(',').map(Number); c.style.left = x + 'px'; c.style.top = y + 'px'; }
		window.addEventListener('mousemove', (e) => { c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px'; sessionStorage.setItem('__demo_cursor_pos', e.clientX + ',' + e.clientY); }, true);
		window.addEventListener('mousedown', (e) => { r.style.left = e.clientX + 'px'; r.style.top = e.clientY + 'px'; r.style.transition = 'none'; r.style.opacity = '0.9'; r.style.transform = 'translate(-50%,-50%) scale(.3)'; requestAnimationFrame(() => { r.style.transition = 'opacity .45s ease-out, transform .45s ease-out'; r.style.opacity = '0'; r.style.transform = 'translate(-50%,-50%) scale(1.4)'; }); }, true);
	};
	window.__demoCursor = true;
	if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', make); else make();
	new MutationObserver(make).observe(document.documentElement, { childList: true });
})();`;

const browser = await chromium.launch({ headless: true, executablePath: '/run/current-system/sw/bin/google-chrome', args: ['--no-sandbox'] });
const context = await browser.newContext({
	viewport: { width: 1440, height: 900 },
	deviceScaleFactor: 1,
	recordVideo: { dir: path.join(D, 'raw'), size: { width: 1440, height: 900 } },
});
await context.addInitScript(CURSOR_SCRIPT);
const page = await context.newPage();
const cursor = { x: 720, y: 450 };

const humanMove = async (x, y) => {
	const dx = x - cursor.x, dy = y - cursor.y;
	const dist = Math.hypot(dx, dy);
	const steps = Math.max(18, Math.min(48, Math.round(dist / 18)));
	const cx = cursor.x + dx * rand(0.3, 0.5) + rand(-60, 60) * (dist / 600);
	const cy = cursor.y + dy * rand(0.3, 0.5) + rand(-60, 60) * (dist / 600);
	const sx = cursor.x, sy = cursor.y;
	for (let i = 1; i <= steps; i += 1) {
		const t = i / steps;
		const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
		const px = (1 - e) * (1 - e) * sx + 2 * (1 - e) * e * cx + e * e * x;
		const py = (1 - e) * (1 - e) * sy + 2 * (1 - e) * e * cy + e * e * y;
		await page.mouse.move(px, py);
		await pause(rand(9, 18));
	}
	cursor.x = x; cursor.y = y;
};
const humanClick = async (locator) => {
	await locator.scrollIntoViewIfNeeded();
	await pause(150);
	const box = await locator.boundingBox();
	if (!box) throw new Error('target has no box');
	await humanMove(box.x + box.width * rand(0.35, 0.65), box.y + box.height * rand(0.4, 0.6));
	await pause(rand(180, 320));
	await page.mouse.down(); await pause(rand(60, 110)); await page.mouse.up();
};
const typeSlow = async (locator, text) => { await humanClick(locator); await locator.fill(''); await locator.pressSequentially(text, { delay: 55 }); };
const resync = async () => { await page.mouse.move(cursor.x, cursor.y); };
const settle = async (ms = 1800) => { await page.waitForLoadState('networkidle').catch(() => {}); await resync(); await pause(ms); };
const dismissConsent = async () => {
	const choice = page.getByRole('button', { name: 'Analytics only' });
	await pause(900);
	if (await choice.isVisible().catch(() => false)) { await humanClick(choice); await pause(1500); await page.waitForLoadState('networkidle').catch(() => {}); await resync(); }
};
const healAuthRace = async () => {
	for (let i = 0; i < 3; i += 1) {
		await pause(1500);
		if (!(await page.getByText('Server Error').first().isVisible().catch(() => false))) return;
		await page.reload({ waitUntil: 'networkidle' });
	}
	await resync();
};
const waitLoaded = async (text) => {
	await page.getByText(text).first().waitFor({ state: 'visible', timeout: 45000 });
	await page.getByText('Loading...').first().waitFor({ state: 'hidden', timeout: 20000 }).catch(() => {});
	await pause(700);
};
const login = async (who, pass) => {
	await page.goto('https://gtmbud.com/login', { waitUntil: 'networkidle' });
	await resync();
	await pause(600);
	await typeSlow(page.getByTestId('login-email-input'), who);
	await pause(400);
	const pw = page.getByTestId('login-password-input');
	if (!(await pw.isVisible().catch(() => false))) { await page.getByTestId('login-email-input').press('Enter'); await pw.waitFor({ state: 'visible', timeout: 15000 }); }
	await humanClick(pw);
	await pw.pressSequentially(pass, { delay: 35 });
	await pause(400);
	await pw.press('Enter');
	await page.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 30000 });
	await page.waitForLoadState('networkidle');
	await resync();
};
const smoothScrollTo = async (locator, block = 'center') => { await locator.evaluate((el, b) => el.scrollIntoView({ block: b, behavior: 'smooth' }), block); await pause(1200); };

mark('start');
await login(email, password);
mark('logged_in');
await page.goto('https://gtmbud.com/account', { waitUntil: 'networkidle' });
await healAuthRace();
await dismissConsent();
await healAuthRace();
const step = page.getByLabel('Cal.com connection');
await step.waitFor({ timeout: 30000 });
await pause(800);
mark('account_ready');
await smoothScrollTo(step);
await pause(1800);
mark('account_connection_step');
await humanClick(step.getByRole('link', { name: 'Continue with Cal.com' }));
await page.waitForURL('**/account/calcom**');
await page.getByTestId('calcom-booking-event').waitFor({ timeout: 90000 });
await settle(1500);
await humanMove(rand(500, 560), rand(300, 340));
await pause(1200);
const editBtn = page.getByRole('link', { name: 'Edit in Cal.com' });
const editBox = await editBtn.boundingBox();
await humanMove(editBox.x + editBox.width / 2, editBox.y + editBox.height / 2);
await pause(1600);
mark('calendar_page_connected');

const bookingLink = page.locator('a[href^="https://cal.com/"]').first();
fs.writeFileSync(path.join(D, 'booking-url.txt'), (await bookingLink.getAttribute('href')) ?? '');
const popupPromise = context.waitForEvent('page');
await humanClick(bookingLink);
mark('booking_link_clicked');
const pub = await popupPromise;
await pub.waitForLoadState('networkidle').catch(() => {});
await pub.setViewportSize({ width: 1440, height: 900 }).catch(() => {});
await pause(2500);
const pcur = { x: 300, y: 500 };
const pubMove = async (x, y) => { const sx = pcur.x, sy = pcur.y; const n = 26; for (let i = 1; i <= n; i += 1) { const t = i / n; const e = 1 - Math.pow(1 - t, 3); await pub.mouse.move(sx + (x - sx) * e + Math.sin(t * Math.PI) * 18, sy + (y - sy) * e); await pause(14); } pcur.x = x; pcur.y = y; };
const pubClick = async (loc) => { const b = await loc.boundingBox(); if (!b) throw new Error('no box'); await pubMove(b.x + b.width / 2, b.y + b.height / 2); await pause(350); await pub.mouse.down(); await pause(90); await pub.mouse.up(); };
const day = pub.locator('button[data-testid="day"][data-disabled="false"]').first();
await pubClick(day);
await pause(2500);
const slot = pub.locator('[data-testid="time"]').first();
await pubClick(slot);
await pub.locator('input[name="name"]').waitFor({ timeout: 20000 });
await pause(1200);
mark('booking_form_shown');
await pubClick(pub.locator('input[name="name"]'));
await pub.locator('input[name="name"]').pressSequentially('Priya Natarajan', { delay: 70 });
await pause(600);
await pubClick(pub.locator('input[name="email"]'));
await pub.locator('input[name="email"]').pressSequentially('jorgelewis74+priya@gmail.com', { delay: 55 });
await pause(900);
if (process.env.DRY === '1') { await pub.screenshot({ path: path.join(D, 'dry-form.png') }); mark('dry_stop'); fs.writeFileSync(path.join(D, 'marks.json'), JSON.stringify(marks, null, 2)); await context.close(); await browser.close(); console.log('dry done'); process.exit(0); }
await pubClick(pub.getByTestId('confirm-book-button'));
await pub.waitForURL((u) => u.pathname.includes('/booking/'), { timeout: 60000 });
await pub.waitForLoadState('networkidle').catch(() => {});
await pause(3500);
await pub.screenshot({ path: path.join(D, 'calcom-confirmed.png') });
mark('booking_confirmed');
await pause(1500);
await pub.close();
await page.bringToFront();
await resync();
await pause(600);

await page.goto('https://gtmbud.com/account', { waitUntil: 'networkidle' });
await healAuthRace();
await dismissConsent();
await healAuthRace();
await waitLoaded('Calls booked');
for (let i = 0; i < 12; i += 1) {
	if (await page.getByText('Calls booked: 1 of 2').first().isVisible().catch(() => false)) break;
	await pause(7000);
	await page.reload({ waitUntil: 'networkidle' });
	await healAuthRace();
	await dismissConsent();
	await waitLoaded('Calls booked');
}
console.log('count visible', await page.getByText('Calls booked: 1 of 2').first().isVisible().catch(() => false));
await pause(600);
mark('account_ready_2');
await smoothScrollTo(page.getByTestId('account-billing-section'));
const calls = page.getByText('Calls booked').first();
const cb = await calls.boundingBox();
if (cb) await humanMove(cb.x + cb.width * 0.3, cb.y + cb.height / 2 + 30);
await pause(4000);
mark('billing_card');

await context.clearCookies();
await login(adminEmail, adminPassword);
mark('admin_logged_in');
await page.goto('https://gtmbud.com/admin/billing', { waitUntil: 'networkidle' });
await pause(1200);
await dismissConsent();
await page.getByPlaceholder('Owner email, Workspace id, or slug').waitFor({ timeout: 30000 });
await pause(900);
mark('admin_page_ready');
await typeSlow(page.getByPlaceholder('Owner email, Workspace id, or slug'), email);
await page.getByPlaceholder('Owner email, Workspace id, or slug').press('Enter');
await waitLoaded('Calls booked');
await smoothScrollTo(page.getByText('Calls booked').first());
const ab = await page.getByText('Calls booked').first().boundingBox();
if (ab) await humanMove(ab.x + ab.width * 0.4, ab.y + ab.height / 2 + 24);
await pause(4500);
mark('admin_billing');

fs.writeFileSync(path.join(D, 'marks.json'), JSON.stringify(marks, null, 2));
const video = page.video();
await context.close();
fs.renameSync(await video.path(), path.join(D, 'raw', 'demo.webm'));
await browser.close();
console.log('done');
