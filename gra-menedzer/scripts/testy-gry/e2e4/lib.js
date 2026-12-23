const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path');
exports.start = async (katalog) => {
  fs.mkdirSync(katalog, { recursive: true });
  const b = await chromium.launch({ args: ['--disable-dev-shm-usage'] });
  // iPhone 17 Pro Max ≈ 440×956 pt (pion)
  const ctx = await b.newContext({ viewport: { width: 440, height: 956 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, locale: 'pl-PL', serviceWorkers: 'block' });
  await ctx.addInitScript(() => { try { localStorage.setItem('dz_3d', '0'); } catch {} });
  const p = await ctx.newPage(); const bledy = [];
  let ekran = 'start';
  p.on('pageerror', (e) => bledy.push(`[${ekran}] pageerror: ${e.message.slice(0, 300)}`));
  p.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource.*(mp3|ogg|woff)/i.test(m.text())) bledy.push(`[${ekran}] console: ${m.text().slice(0, 300)}`); });
  let n = 0;
  const zrzut = async (nazwa) => { ekran = nazwa; n++; const f = path.join(katalog, `${String(n).padStart(3, '0')}-${nazwa.replace(/[^\p{L}\p{N}]+/gu, '_').slice(0, 50)}.png`); await p.waitForTimeout(400); await p.screenshot({ path: f }); return f; };
  const teksty = async () => (await p.locator('body').innerText()).split('\n').map((x) => x.trim()).filter(Boolean);
  const klik = async (re, opt = {}) => { const l = p.getByText(re).nth(opt.nth ?? 0); await l.waitFor({ state: 'visible', timeout: opt.timeout ?? 15000 }); await l.click({ timeout: opt.timeout ?? 15000 }); await p.waitForTimeout(opt.po ?? 500); };
  const jest = async (re) => p.getByText(re).first().isVisible().catch(() => false);
  return { b, ctx, p, bledy, zrzut, teksty, klik, jest, ustawEkran: (e) => { ekran = e; } };
};
