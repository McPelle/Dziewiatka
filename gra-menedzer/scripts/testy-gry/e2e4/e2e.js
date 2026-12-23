// E2E 4 karier (MS/MG menedżer, ZS/ZG zawodnik): start przez UI, ~DNI dni gry (mecze symulowane albo oglądane na żywo),
// każda zakładka raz (zrzut), zapis → menu → wczytanie. Zbiera błędy JS i dziwne stany.
const L = require('./lib'); const W = require('./wspolne'); const ms = require('./men_start'); const zs = require('./zaw_start');
const [, , tryb, katalog, DNI_S] = process.argv; const DNI = Number(DNI_S ?? 60);
const uwagi = [];
(async () => {
  const T = await L.start(katalog); const { p, zrzut, teksty } = T; const log = (x) => console.log(`[${tryb}] ${x}`);
  const zaw = tryb[0] === 'Z', live = tryb[1] === 'G';
  try {
    if (zaw) await zs(T, log); else await ms(T, log);
    await W.nakladki(T); await zrzut(`${tryb} pulpit start`);
    // płynność menu: klatki animacji w 3 s na pulpicie (requestAnimationFrame)
    const fps = await p.evaluate(() => new Promise((ok) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else ok(Math.round(n / ((performance.now() - t0) / 1000))); }; requestAnimationFrame(f); }));
    log(`fps menu (pulpit): ${fps}`); if (fps < 30) uwagi.push(`płynność menu: ${fps} kl./s (< 30)`);
    // pasek zakładek: klikalne elementy w dolnych 90 px
    const pasek = async () => p.evaluate(() => { const h = innerHeight; const out = []; for (const el of document.querySelectorAll('[role="button"],[tabindex="0"],a,button')) { const r = el.getBoundingClientRect(); const t = (el.innerText || '').trim().split('\n').pop(); if (r.top > h - 95 && r.height > 20 && t && t.length < 20 && !out.includes(t)) out.push(t); } return out; });
    const zakladki = zaw ? ['Kalendarz', 'Profil', 'Tabela', 'Mecze', 'Kontrakt', 'Więcej'] : ['Klub', 'Skład', 'Tabela', 'Mecze', 'Transfery', 'Więcej']; log(`zakładki: ${zakladki.join(', ')}`);
    const obejdz = async (etykieta) => {
      for (const z of zakladki) {
        try { await W.nakladki(T); const l = p.getByText(z, { exact: true }).last(); await l.click({ timeout: 6000 }); await p.waitForTimeout(900); await W.nakladki(T); await zrzut(`${tryb} ${etykieta} ${z}`);
          const t = await teksty(); if (t.some((x) => /undefined|NaN|\[object Object\]|null zł|Infinity|\b0 z 0\b/.test(x))) uwagi.push(`${etykieta}/${z}: tekst z undefined/NaN: ${t.filter((x) => /undefined|NaN|\[object Object\]|null zł|Infinity/.test(x)).slice(0, 3).join(' ¦ ')}`);
        } catch (e) { uwagi.push(`${etykieta}/${z}: nie da się otworzyć (${e.message.split('\n')[0].slice(0, 120)})`); }
      }
    };
    await p.waitForTimeout(1500); await W.nakladki(T); // ekran wczytywania kariery (do 1 s) przesuwa wejście samouczka
    await obejdz('start');
    // pierwsza zakładka = pulpit/kalendarz
    await p.getByText(zakladki[0], { exact: true }).last().click().catch(() => {});
    let dni = 0, mecze = 0, live_ok = 0, stoj = 0;
    for (let i = 0; i < DNI * 3 && dni < DNI; i++) {
      await W.nakladki(T);
      const b = p.getByText(/^(Dalej ›|⚽ Rozegraj mecz ›|🏆 Rozegraj mecz pucharowy ›|⭐ Rozegraj mecz europejski ›|Następny dzień ›|Zagraj mecz ›)/).first();
      if (!(await b.isVisible().catch(() => false))) {
        stoj++; if (stoj === 1 || stoj % 5 === 0) { await zrzut(`${tryb} brak przycisku dnia ${dni}`); log(`brak przycisku dnia (dzień ${dni}): ${(await teksty()).slice(0, 25).join(' | ').slice(0, 300)}`); }
        if (stoj > 12) { uwagi.push(`utknięcie: brak przycisku „Dalej” po ${dni} dniach`); break; }
        await p.keyboard.press('Escape').catch(() => {}); await p.getByText(zakladki[0], { exact: true }).last().click().catch(() => {}); await p.waitForTimeout(800); continue;
      }
      stoj = 0;
      const tx = await b.innerText();
      if (/Rozegraj|Zagraj/.test(tx)) {
        mecze++;
        const nz = p.getByText(/^📺 Na żywo$/).first();
        if (live && await nz.isVisible().catch(() => false)) {
          await nz.click(); await p.waitForTimeout(3000); await zrzut(`${tryb} mecz na żywo ${mecze} start`);
          for (let k = 0; k < 20; k++) {
            for (const re of [/Zasymuluj przedmecz/, /^🚶 Do tunelu ›$/, /^▶ Rozpocznij mecz$/]) { const x = p.getByText(re).first(); if (await x.isVisible().catch(() => false)) { if (k < 3) await zrzut(`${tryb} mecz na żywo ${mecze} etap ${k}`); await x.click({ timeout: 8000 }).catch(() => {}); await p.waitForTimeout(2500); } }
            const dog = p.getByText(/⏭⏭ Dograj do końca/).first(); if (await dog.isVisible().catch(() => false)) { await dog.click().catch(() => {}); await p.waitForTimeout(4000); }
            const wr = p.getByText(/(Zakończ i zap|^Wróć$|^Zakończ$|^Zamknij relację$|^Do kariery ›$|^Zatwierdź wynik)/).first();
            if (await wr.isVisible().catch(() => false)) { await zrzut(`${tryb} mecz na żywo ${mecze} koniec`); await wr.click().catch(() => {}); await p.waitForTimeout(1500); live_ok++; break; }
            await p.waitForTimeout(1500);
            if (k === 19) { await zrzut(`${tryb} mecz na żywo ${mecze} UTKNIĘCIE`); uwagi.push(`mecz na żywo ${mecze}: nie udało się dograć/wyjść — ${(await teksty()).slice(0, 15).join(' | ').slice(0, 200)}`); }
          }
          dni++; continue;
        }
        await b.click({ timeout: 8000 }).catch(() => {}); await p.waitForTimeout(2500); await W.nakladki(T); if (mecze <= 3) await zrzut(`${tryb} po meczu ${mecze}`);
        // kariera zawodnika: mecz może otworzyć się „z oczu zawodnika” — dograj
        const dog = p.getByText(/⏭⏭ Dograj do końca/).first(); if (await dog.isVisible().catch(() => false)) { await dog.click().catch(() => {}); await p.waitForTimeout(4000); const wr = p.getByText(/^(Wróć|Zakończ|Dalej ›)$/).first(); if (await wr.isVisible().catch(() => false)) await wr.click().catch(() => {}); }
        dni++; continue;
      }
      await b.click({ timeout: 8000 }).catch(() => {}); await p.waitForTimeout(700); dni++;
      if (dni % 15 === 0) await zrzut(`${tryb} dzień ${dni}`);
    }
    log(`dni ${dni}, mecze ${mecze}, na żywo ${live_ok}`);
    await obejdz(`po ${dni} dniach`);
    // zapis → menu → wczytanie
    try {
      await p.getByText(zakladki[0], { exact: true }).last().click().catch(() => {});
      const menu = p.getByText(/^(‹ Menu|Menu)$/).first(); await menu.click({ timeout: 8000 }); await p.waitForTimeout(2000); await W.nakladki(T); await zrzut(`${tryb} menu po grze`);
      const wcz = p.getByText(zaw ? /^(Kontynuuj karierę|Wczytaj zawodnika)$/ : /^(Kontynuuj karierę|Wczytaj grę)$/).first(); await wcz.click({ timeout: 8000 }); await p.waitForTimeout(2500); await zrzut(`${tryb} wczytywanie`);
      const slot = p.getByText(/^(Wczytaj|Kontynuuj|Graj dalej)( ›)?$/).first(); if (await slot.isVisible().catch(() => false)) { await slot.click(); await p.waitForTimeout(4000); }
      await W.nakladki(T); await zrzut(`${tryb} po wczytaniu`);
      const t = await teksty(); log(`po wczytaniu: ${t.slice(0, 12).join(' | ').slice(0, 250)}`);
    } catch (e) { uwagi.push(`zapis/wczytanie: ${e.message.split('\n')[0].slice(0, 150)}`); await zrzut(`${tryb} zapis BŁĄD`); }
  } catch (e) { uwagi.push(`AWARIA scenariusza: ${e.message.split('\n')[0].slice(0, 200)}`); await zrzut(`${tryb} AWARIA`).catch(() => {}); }
  log(`UWAGI (${uwagi.length}):\n  ${uwagi.join('\n  ')}`);
  log(`BŁĘDY JS (${T.bledy.length}):\n  ${[...new Set(T.bledy)].slice(0, 25).join('\n  ')}`);
  await T.b.close();
})();
