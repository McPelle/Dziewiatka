// G2-A (sesja 2): przegląd wszystkich ekranów kariery menedżera na telefonie — zakładki i każda pozycja „Więcej”.
// Na każdym ekranie (DOM, bez zgadywania z obrazu): przewijanie w poziomie, tekst poza ekranem, tekst ucięty (wielokropek),
// słowa złamane w środku (zakresy tekstu na >1 linii), kontrast WCAG AA (tło złożone z warstw półprzezroczystych; tła
// z gradientem/obrazem — pomijane), czcionki < 11 px i zestaw krojów. Raport JSON + zrzut każdego ekranu.
// NODE_PATH=$(npm root -g) DZ_URL=http://localhost:8766/ DZ_PROFIL=pro|se2 node przeglad.js <katalog> <przedrostek>
// Z8 (2.1.26): dowolny ekran DZ_W=320 DZ_H=640 (też poziomo, np. 844×390) i liga startu DZ_POZIOM='^Betclic 1\\. Liga$' (najdłuższe nazwy)
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const W = require('./wspolne'); const ms = require('./men_start'); const { PROFILE } = require('./lib');
const WIECEJ = (() => { try { return [...fs.readFileSync(path.join(__dirname, '../../../src/ui/Wiecej.tsx'), 'utf8').matchAll(/\{ key: "([a-zA-Z]+)", ikona: "[^"]*", nazwa: "([^"]+)"[^}]*tryb: "([a-z]+)"/g)].map((m) => ({ key: m[1], nazwa: m[2], tryb: m[3] })); } catch { return []; } })();
const ZAKLADKI = ['Klub', 'Skład', 'Tabela', 'Mecze', 'Transfery'];
function analiza() {
  const W = innerWidth, H = innerHeight, out = { poziomo: document.scrollingElement.scrollWidth > W + 1, poza: [], uciete: [], lamane: [], kontrast: [], male: [], kroje: {} };
  const rgba = (s) => { const m = s.match(/rgba?\(([^)]+)\)/); if (!m) return null; const v = m[1].split(',').map((x) => parseFloat(x)); return { r: v[0], g: v[1], b: v[2], a: v.length > 3 ? v[3] : 1 }; };
  const lum = (c) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const mix = (top, bot) => ({ r: top.r * top.a + bot.r * (1 - top.a), g: top.g * top.a + bot.g * (1 - top.a), b: top.b * top.a + bot.b * (1 - top.a), a: 1 });
  const tlo = (el) => { const stos = []; for (let x = el; x; x = x.parentElement) { const cs = getComputedStyle(x); if (cs.backgroundImage && cs.backgroundImage !== 'none') return null; const c = rgba(cs.backgroundColor); if (c && c.a > 0) { stos.push(c); if (c.a >= 0.99) break; } } let b = { r: 0, g: 0, b: 0, a: 1 }; for (let i = stos.length - 1; i >= 0; i--) b = mix(stos[i], b); return b; };
  const dodaj = (lista, t) => { if (lista.length < 25 && !lista.includes(t)) lista.push(t); };
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n, licz = 0;
  while ((n = tw.nextNode()) && licz < 12000) {
    const pelny = n.textContent, t = pelny.trim(); if (t.length < 2) continue; const el = n.parentElement; if (!el) continue;
    const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue; // cały ułożony dokument (też poniżej pierwszego ekranu)
    if (el.closest('svg')) continue; // etykiety SVG (mapy, wykresy) — tło to kształty SVG, nie CSS
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || +cs.opacity === 0) continue; licz++;
    const wPoziomie = (() => { for (let x = el.parentElement; x; x = x.parentElement) { const o = getComputedStyle(x).overflowX; if (o === 'auto' || o === 'scroll') return true; } return false; })();
    if ((r.right > W + 2 || r.left < -2) && !wPoziomie) dodaj(out.poza, t.slice(0, 40)); // paski przewijane w poziomie — celowo
    if (el.scrollWidth > el.clientWidth + 2 && (cs.textOverflow === 'ellipsis' || cs.webkitLineClamp !== 'none' && cs.webkitLineClamp)) { const r = el.getBoundingClientRect(), hit = r.width && r.bottom > 0 && r.top < H ? document.elementFromPoint(Math.min(W - 1, r.left + 4), Math.min(H - 1, Math.max(0, r.top + r.height / 2))) : null;
        let a = el, ctx = ''; for (let i = 0; i < 8 && a && !ctx; i++, a = a.parentElement) ctx = a.getAttribute && (a.getAttribute('aria-label') || '') || '';
        dodaj(out.uciete, t.slice(0, 40) + ` ⟨${ctx.slice(0, 40)}${hit && (el === hit || el.contains(hit)) ? '' : ' · niewidoczny/pod spodem'}⟩`); }
    for (const m of pelny.matchAll(/[\p{L}\d]{5,}/gu)) { const rg = document.createRange(); rg.setStart(n, m.index); rg.setEnd(n, m.index + m[0].length); const rs = [...rg.getClientRects()].filter((q) => q.width > 0); if (rs.length > 1 && Math.abs(rs[0].top - rs[rs.length - 1].top) > 2) dodaj(out.lamane, m[0]); }
    const k = cs.fontFamily.split(',')[0].replace(/["']/g, '').trim(); out.kroje[k] = (out.kroje[k] || 0) + 1;
    const fsz = parseFloat(cs.fontSize); if (fsz < 11) dodaj(out.male, `${t.slice(0, 30)} @${fsz}px`);
    // emoji bez liter — ich kolor nie pochodzi z CSS, więc kontrast liczymy tylko dla tekstu z literami/cyframi
    const fg = rgba(cs.color), bg = tlo(el); if (fg && bg && /[\p{L}\d]/u.test(t)) { const f = fg.a < 1 ? mix(fg, bg) : fg; const L1 = lum(f), L2 = lum(bg); const kr = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05); const duzy = fsz >= 24 || (fsz >= 18.66 && +cs.fontWeight >= 700); if (kr < (duzy ? 3 : 4.5)) dodaj(out.kontrast, `${t.slice(0, 30)} ${kr.toFixed(2)}:1`); }
  }
  out.tekstow = licz; return out;
}
(async () => {
  const kat = process.argv[2], prz = process.argv[3] || 'p'; fs.mkdirSync(kat, { recursive: true });
  const URL = process.env.DZ_URL || 'http://localhost:8766/'; const PR = process.env.DZ_W ? { w: +process.env.DZ_W, h: +(process.env.DZ_H || 640) } : (PROFILE[process.env.DZ_PROFIL || 'pro'] || PROFILE.pro);
  const b = await chromium.launch({ args: ['--disable-dev-shm-usage'] });
  const ctx = await b.newContext({ viewport: { width: PR.w, height: PR.h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'pl-PL', serviceWorkers: 'block' });
  await ctx.addInitScript(() => { try { localStorage.setItem('dz_3d', '0'); } catch {} });
  const p = await ctx.newPage(); const bledy = []; p.on('pageerror', (e) => bledy.push(e.message.slice(0, 200)));
  const T = { p, zrzut: async () => {}, klik: async (re, o = {}) => { const l = p.getByText(re).nth(o.nth ?? 0); await l.waitFor({ state: 'visible', timeout: 30000 }); await l.click(); await p.waitForTimeout(600); } };
  const goto = p.goto.bind(p); p.goto = (u, o) => goto(URL, o);
  await ms(T, () => {}, process.env.DZ_POZIOM ? new RegExp(process.env.DZ_POZIOM) : undefined); await p.waitForTimeout(1500); await W.nakladki(T);
  const raport = {}; let nr = 0;
  const zbadaj = async (nazwa) => { nr++; const plik = `${prz}-${String(nr).padStart(2, '0')}-${nazwa.replace(/[^\p{L}\d]+/gu, '_')}.png`; await p.waitForTimeout(900); await p.screenshot({ path: path.join(kat, plik) }); const a = await p.evaluate(analiza).catch((e) => ({ blad: e.message })); raport[nazwa] = { plik, ...a }; const ile = (a.poza?.length ?? 0) + (a.uciete?.length ?? 0) + (a.lamane?.length ?? 0) + (a.kontrast?.length ?? 0) + (a.poziomo ? 1 : 0); console.log(`${nazwa}: ${ile ? `uwag ${ile}` : 'OK'}${a.poziomo ? ' · przewijanie w poziomie' : ''}`); };
  for (const z of ZAKLADKI) { await p.getByText(z, { exact: true }).last().click().catch(() => {}); await p.waitForTimeout(1200); await W.nakladki(T); await zbadaj(`zakładka ${z}`); }
  // podgląd klubu z tabeli i profil zawodnika (wspólne okna obu karier)
  await p.getByText('Tabela', { exact: true }).last().click().catch(() => {}); await p.waitForTimeout(1200);
  if (await p.getByLabel(/^\d+\. .+, \d+ pkt$/).nth(2).click({ timeout: 5000 }).then(() => true, () => false)) {
    await p.waitForTimeout(2500); await zbadaj('podgląd klubu');
    if (await p.getByLabel(/^Zawodnik /).nth(3).click({ timeout: 5000 }).then(() => true, () => false)) { await p.waitForTimeout(2500); await zbadaj('profil zawodnika'); await p.keyboard.press('Escape').catch(() => {}); await p.waitForTimeout(600); }
    await p.keyboard.press('Escape').catch(() => {}); await p.waitForTimeout(600);
  }
  for (const it of WIECEJ) {
    await p.keyboard.press('Escape').catch(() => {}); await p.waitForTimeout(300);
    await p.getByText('Więcej', { exact: true }).last().click().catch(() => {}); await p.waitForTimeout(900);
    const el = p.getByText(it.nazwa, { exact: true }).first(); if (!(await el.isVisible().catch(() => false))) { await el.scrollIntoViewIfNeeded().catch(() => {}); }
    if (!(await el.click({ timeout: 5000 }).then(() => true, () => false))) { raport[`więcej ${it.nazwa}`] = { pominiete: true }; continue; }
    await p.waitForTimeout(2200); await zbadaj(`więcej ${it.nazwa}`);
    if (it.tryb === 'modal') { await p.keyboard.press('Escape').catch(() => {}); await p.waitForTimeout(700); } else { await p.getByText(it.nazwa, { exact: true }).first().click().catch(() => {}); await p.waitForTimeout(500); }
  }
  fs.writeFileSync(path.join(kat, `${prz}-raport.json`), JSON.stringify({ profil: process.env.DZ_W ? `${PR.w}x${PR.h}` : (process.env.DZ_PROFIL || 'pro'), bledyStrony: bledy, ekrany: raport }, null, 1));
  console.log('błędy strony:', bledy.length ? bledy : 'brak'); await b.close();
})().catch((e) => { console.error('BŁĄD', e.message); process.exit(1); });
