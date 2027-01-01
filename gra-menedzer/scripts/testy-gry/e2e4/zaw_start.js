// wspólny start kariery zawodnika przez kreator (używany przez e2e ZS/ZG)
module.exports = async (T, log) => {
  const { p, zrzut, teksty, klik } = T;
  await p.goto('http://localhost:8765/', { waitUntil: 'load', timeout: 120000 });
  await p.getByText('Nowa kariera').first().waitFor({ timeout: 90000 });
  await zrzut('Z menu'); if (await p.getByText(/^Zawodnik$/).count()) await klik(/^Zawodnik$/); /* dawne menu; od 2.4.0 „Nowy zawodnik” jest od razu na ekranie */ await klik('Nowy zawodnik'); await p.waitForTimeout(2000);
  await zrzut('Z kreator 1 start'); await klik('Amator w klasie A–C'); await klik(/^Małopolskie$/); await p.waitForTimeout(800);
  await klik(/^Kraków I$/); await p.waitForTimeout(3000);
  for (let krok = 2; krok <= 9; krok++) {
    await zrzut(`Z kreator krok ${krok}`);
    const t = await teksty(); log(`krok ${krok}: ${t.slice(0, 30).join(' | ').slice(0, 400)}`);
    // klub: pierwsza karta „Wybierz” na liście klubów
    if (t.some((x) => /^KLUB/.test(x)) || (await p.getByText(/^Wybierz$/).count()) > 3) { await p.getByText(/^Wybierz$/).first().click().catch(() => {}); await p.waitForTimeout(600); }
    // pola tekstowe (imię, nazwisko, wiek)
    const inp = p.locator('input:visible'); const n = await inp.count();
    for (let i = 0; i < n; i++) { const el = inp.nth(i); const v = await el.inputValue().catch(() => ''); if (!v) { const ph = (await el.getAttribute('placeholder')) ?? ''; await el.fill(/nazw/i.test(ph) ? 'Testowy' : /wiek|lat/i.test(ph) ? '19' : /dzie|data|ur/i.test(ph) ? '01.05.2007' : 'Jan').catch(() => {}); } }
    const start = p.getByText(/^Rozpocznij karierę$/).first();
    if (await start.isVisible().catch(() => false)) { await start.click(); await p.waitForTimeout(8000); return true; }
    const d = p.getByText(/^Dalej ›$/).first();
    if (await d.isVisible().catch(() => false)) { await d.click({ timeout: 5000 }).catch((e) => log('Dalej nieaktywne: ' + e.message.split('\n')[0])); await p.waitForTimeout(1200); }
  }
  return false;
};
