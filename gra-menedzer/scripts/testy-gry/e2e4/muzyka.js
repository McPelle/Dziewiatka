// Test regresji muzyki (2.1.22): jeden globalny menedżer — start przy pierwszym geście, muzyka gra nieprzerwanie przez
// ≥ 30 ekranów, wyłączenie/włączenie w ustawieniach (i trwałość po przeładowaniu), tło → pierwszy plan.
// NODE_PATH=$(npm root -g) node muzyka.js <katalog_zrzutow>   (strona na http://localhost:8765)
const L = require('./lib'); const W = require('./wspolne'); const ms = require('./men_start');
(async () => {
  const T = await L.start(process.argv[2]); const { p, zrzut } = T; const bledy = [];
  const stan = () => p.evaluate(() => (window.__dzMuzyka ? window.__dzMuzyka() : null));
  const gra = async (gdzie) => { const s = await stan(); if (!s || !s.gra || s.kontekst !== 'running') bledy.push(`${gdzie}: ${JSON.stringify(s)}`); return s; };
  await p.goto('http://localhost:8765/', { waitUntil: 'load', timeout: 120000 }); await p.getByText('Nowa kariera').first().waitFor({ timeout: 90000 });
  const przed = await stan(); console.log('przed gestem:', JSON.stringify(przed));
  await p.mouse.click(220, 200); await p.waitForTimeout(600); await gra('po pierwszym dotknięciu (tytuł)'); await zrzut('muzyka start');
  // ekrany: menu → nowa kariera → lista → kariera → zakładki → Więcej (pozycje) → dni
  let ekrany = 0; const krok = async (n) => { ekrany++; await p.waitForTimeout(350); await gra(`ekran ${ekrany}: ${n}`); };
  await ms(T, () => {}); await krok('kariera'); await W.nakladki(T);
  for (let r = 0; r < 3; r++) for (const z of ['Skład', 'Tabela', 'Mecze', 'Transfery', 'Więcej', 'Klub']) { await p.getByText(z, { exact: true }).last().click().catch(() => {}); await W.nakladki(T); await krok(z); }
  await p.getByText('Więcej', { exact: true }).last().click();
  for (const poz of ['Trening', 'Akademia', 'Sztab', 'Stroje', 'Album kart', 'Zdjęcia drużyny']) { await p.getByText(poz, { exact: true }).first().click().catch(() => {}); await krok(`Więcej › ${poz}`); await p.keyboard.press('Escape').catch(() => {}); await W.nakladki(T); await p.getByText('Więcej', { exact: true }).last().click().catch(() => {}); }
  await p.getByText('Klub', { exact: true }).last().click();
  for (let i = 0; i < 8; i++) { await W.nakladki(T); await p.getByText(/^Dalej ›/).first().click({ timeout: 5000 }).catch(() => {}); await krok(`dzień ${i + 1}`); }
  console.log('ekranów:', ekrany);
  // tło → pierwszy plan
  await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); });
  await p.waitForTimeout(800); const wTle = await stan(); console.log('w tle:', JSON.stringify(wTle));
  await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' }); document.dispatchEvent(new Event('visibilitychange')); });
  await p.waitForTimeout(800); await gra('po powrocie z tła');
  // wyłączenie w ustawieniach (menu) → zostaje wyłączona przy gestach i po przeładowaniu; włączenie → gra
  await p.getByText(/^(‹ Menu|Menu)$/).first().click(); await p.waitForTimeout(1500); await W.nakladki(T);
  await p.getByText('Muzyka: wł.').first().click(); await p.waitForTimeout(500); await p.mouse.click(220, 200); await p.waitForTimeout(500);
  const wyl = await stan(); if (!wyl || wyl.gra || wyl.wlaczona) bledy.push(`po wyłączeniu gra dalej: ${JSON.stringify(wyl)}`);
  await p.reload({ waitUntil: 'load' }); await p.getByText('Nowa kariera').first().waitFor({ timeout: 90000 }); await p.mouse.click(220, 200); await p.waitForTimeout(600);
  const poPrzel = await stan(); if (!poPrzel || poPrzel.gra || poPrzel.wlaczona) bledy.push(`wyłączona muzyka wróciła po przeładowaniu: ${JSON.stringify(poPrzel)}`);
  await p.getByText('Muzyka: wył.').first().click(); await p.waitForTimeout(600); await gra('po włączeniu w ustawieniach');
  console.log(`WYNIK: ${bledy.length ? 'BŁĘDY' : 'OK'} (${ekrany} ekranów)\n  ${bledy.join('\n  ')}`);
  console.log('BŁĘDY JS:', T.bledy.slice(0, 10));
  await T.b.close(); process.exit(bledy.length ? 1 : 0);
})();
