#!/usr/bin/env node
// node narzedzia/pelny-mecz.mjs [--ekran] [--hash=…] [--krok=0.6] [--okno=320x160] [--limit=280] — pełny mecz w przeglądarce (rysowanie programowe, czas gry przyspieszony na klatkę):
// od pierwszego do ostatniego gwizdka; wypisuje przebieg, pamięć JS i błędy strony. Bez --ekran: sama scena; z --ekran: cały MeczNaZywo (przedmecz, przerwa, zmiany).
import { otworz, UA, wejdz } from "./przegladarka.mjs";
const arg = (n, d) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d, EKRAN = process.argv.includes("--ekran"), [w, h] = arg("okno", EKRAN ? "640x300" : "320x160").split("x").map(Number), LIMIT = Number(arg("limit", "280")) * 1000, t0 = Date.now(), T = (...x) => console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(4) + " s ", ...x);
const g = await otworz({ ua: UA[arg("ua", "android")], hash: (EKRAN ? "" : "tylko=scena&profil=slaby&") + arg("hash", "minuty=3"), okno: { width: w, height: h } }), p = g.p; let kod = 1;
try {
  await p.evaluate((k) => { window.__czasNaKlatke = k; }, Number(arg("krok", "0.6"))); if (EKRAN) await wejdz(p); await p.waitForFunction(() => window.__boisko?.t > 0, null, { timeout: 90000 }); T("gra ruszyła");
  let ost = "", js0 = 0; while (Date.now() - t0 < LIMIT) {
    const q = await p.evaluate(() => { const o = __boisko, m = o.o.m, S = m.staty; return { t: Math.round(o.t), min: m.min, pol: m.polowa, wynik: `${m.gd}:${m.gg}`, koniec: !!m.koniec, faza: o.g.faza, gole: m.gole.length, zmiany: m.dom.zmiany + m.gosc.zmiany, strz: S.strz.join(":"), rozne: S.rozne.join(":"), faule: S.faule.join(":"), js: Math.round(performance.memory.usedJSHeapSize / 1048576) }; }); js0 ||= q.js;
    const k = `${q.pol}|${q.wynik}|${q.zmiany}|${Math.floor(q.min / 15)}|${q.koniec}`; if (k !== ost) { ost = k; T(`${q.min}' połowa ${q.pol} · ${q.wynik} · strzały ${q.strz} · rożne ${q.rozne} · faule ${q.faule} · zmiany ${q.zmiany} · JS ${q.js} MB · czas gry ${q.t} s`); }
    if (q.koniec) { T(`KONIEC MECZU ${q.wynik} · JS ${js0} → ${q.js} MB`); kod = g.bledy.length ? 1 : 0; break; }
    if (EKRAN) for (const n of ["Graj 2. połowę", "Druga połowa", "Rozpocznij 2. połowę", "Graj dalej", "Wznów"]) { const l = p.getByText(n, { exact: false }); if (await l.count().catch(() => 0)) await l.first().click({ timeout: 800, force: true }).then(() => T("klik:", n)).catch(() => undefined); }
    await p.waitForTimeout(700);
  }
  if (kod && !g.bledy.length) T("nie dobiegł końca w limicie");
} catch (e) { T("BŁĄD", String(e).slice(0, 300)); }
if (EKRAN) await p.screenshot({ path: arg("zrzut", "/tmp/mecz3d-pelny.jpg"), type: "jpeg", quality: 70, timeout: 20000 }).catch(() => undefined);
console.log("błędy strony:", g.bledy.length, g.bledy.slice(0, 5)); await g.zamknij(); process.exit(kod);
