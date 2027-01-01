// Testy w przeglądarce klikające w menu główne: działają na dawnym menu (zakładki „Menedżer / Zawodnik”) i na nowym wejściu (EW1, od 2.4.0), gdzie „Kontynuuj karierę zawodnika”
// i „Nowy zawodnik” stoją od razu na ekranie, gdy nie ma kariery menedżera. Ekran startowy testy pomijają same (navigator.webdriver, Wejscie.tsx).
/** Przejście do kariery zawodnika: dawna zakładka „Zawodnik”, a w nowym menu nic (albo okno „Kariera zawodnika”, gdy na karcie jest menedżer). */
export async function kartaZawodnika(p, limit = 60000) {
  const widac = (l) => l.first().isVisible().catch(() => false), dawna = p.getByText("Zawodnik", { exact: true }), wprost = p.getByText(/^(Kontynuuj karierę zawodnika|Nowy zawodnik)$/), okno = p.locator('[data-dzw="wybor"][aria-label^="Kariera zawodnika"]');
  for (const t0 = Date.now(); Date.now() - t0 < limit; await p.waitForTimeout(200)) {
    if (await widac(dawna)) { await dawna.first().click({ timeout: 6000 }); await p.waitForTimeout(600); return "zakładka"; }
    if (await widac(wprost)) return "na ekranie";
    if (await widac(okno)) { await okno.first().click({ timeout: 6000 }); await wprost.last().waitFor({ state: "visible", timeout: 15000 }); await p.waitForTimeout(500); return "okno"; }
  }
  throw new Error("menu: nie ma wejścia do kariery zawodnika");
}
