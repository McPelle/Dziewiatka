// P78: sprzedaż z przymusu — klub AI z długiem / zaległościami zagrażającymi licencji w oknie transferowym sprzedaje
// zawodników (aiKlubu/sprzedazZPrzymusu), z poszanowaniem minimum kadry, bramkarzy i 8 Polaków; klub bez długu — bez
// przymusu; klub menedżera-gracza — tylko ostrzeżenie zarządu; determinizm (to samo ziarno → te same sprzedaże).
//   npx tsx scripts/sprzedaz-z-przymusu/tester.ts
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import type { Klub, StanGry } from "../../src/engine/types";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { SCIEZKI } from "../../src/data/sciezki";
import { oknoSzczebla } from "../../src/engine/generatorRynku/okna";
import { przepisyKadry } from "../../src/engine/kadryLimity/przepisy";
import { kadraProtokolu } from "../../src/engine/zmiany";
import { ilePolakow, MIN_POLAKOW } from "../../src/engine/mecz";
import { budzetKlubu } from "../../src/engine/generatorFinansow/budzet";
import { dzienSprzedazyZPrzymusu, PRZYMUS, presjaSprzedazy, sprzedazZPrzymusuKlubu, STAT_PRZYMUS } from "../../src/engine/aiKlubu/sprzedazZPrzymusu";

const bledy: string[] = [];
const ok = (w: boolean, opis: string) => { if (w) console.log(`✓ ${opis}`); else { bledy.push(opis); console.log(`✗ ${opis}`); } };

function swiat(ziarno: number): StanGry {
  ustawZiarno(ziarno);
  const s = nowaGra("Trener Testowy", SCIEZKI.find((x) => x.id === "krakow-i")!);
  const moj = Object.values(s.kluby).find((k) => k.poziom === 3 && !k.rezerwaDla && !k.pozaPiramida)!; // klub gracza w 2. Lidze
  rozpocznijKariere(s, moj.id);
  s.taktyka.auto = true;
  for (let d = 0; d < 30 && !oknoSzczebla(s, 1); d++) dalejDzien(s); // start kariery pod koniec czerwca — okno letnie od 1 lipca
  return s;
}
const aktywne = (s: StanGry, poziom: number) => Object.values(s.kluby).filter((k) => k.poziom === poziom && k.id !== s.mojKlub && !k.rezerwaDla && !k.pozaLiga && !k.pozaPiramida && !k.wycofany);
const bramkarze = (s: StanGry, k: Klub) => k.zawodnicy.filter((id) => s.zawodnicy[id]?.poz === "BR").length;

/** Zadłuża klub (dług = `ulamek` rocznych przychodów) i prowadzi `dni` prób sprzedaży (wymus — jak każdy dzień okna). */
function scenariusz(ziarno: number, poziom: number, ulamek: number, dni = 12) {
  const s = swiat(ziarno);
  const k = aktywne(s, poziom).sort((a, b) => b.zawodnicy.length - a.zawodnicy.length)[0];
  const przych = budzetKlubu(s, k).przychodyRazem;
  k.kasa = -Math.round(przych * ulamek);
  const kasa0 = k.kasa, n0 = k.zawodnicy.length;
  const sprzedani: string[] = []; let suma = 0;
  for (let d = 0; d < dni; d++) {
    const przed = new Set(k.zawodnicy);
    const kw = sprzedazZPrzymusuKlubu(s, k, true);
    suma += kw;
    for (const id of przed) if (!k.zawodnicy.includes(id)) sprzedani.push(id);
    s.licznikDni = (s.licznikDni ?? 0) + 1; // kolejny dzień (los dnia z klucza)
  }
  return { s, k, kasa0, n0, sprzedani, suma };
}

// 0) start kariery — lato, okno otwarte na szczeblach 1–4
{ const s = swiat(2026); ok([1, 2, 3].every((p) => !!oknoSzczebla(s, p)), "pierwsze dni lipca: okno transferowe otwarte (szczeble 1, 2, 3)"); }

// 1) klub AI Ekstraklasy z długiem 30% przychodów sprzedaje, kasa rośnie, limity zachowane
for (const poziom of [1, 2, 3]) {
  const r = scenariusz(2026, poziom, 0.3);
  const { s, k } = r;
  const minK = Math.max(przepisyKadry(s, k.poziom).minimum, kadraProtokolu(s, k.poziom));
  ok(presjaSprzedazy(s, { ...k, kasa: r.kasa0 } as Klub) != null, `szczebel ${poziom}: dług 30% przychodów = presja sprzedaży`);
  ok(r.sprzedani.length >= 1 && r.sprzedani.length <= PRZYMUS.maxNaOkno, `szczebel ${poziom}: ${k.nazwa} sprzedał ${r.sprzedani.length} zawodników (1…${PRZYMUS.maxNaOkno} w oknie)`);
  ok(k.kasa > r.kasa0 && r.suma > 0, `szczebel ${poziom}: kasa rośnie (${Math.round(r.kasa0)} → ${Math.round(k.kasa)} zł, wpływy ${Math.round(r.suma)} zł)`);
  ok(r.n0 > minK && k.zawodnicy.length >= minK, `szczebel ${poziom}: kadra ${r.n0} → ${k.zawodnicy.length} ≥ minimum ${minK}`);
  ok(bramkarze(s, k) >= 2, `szczebel ${poziom}: co najmniej 2 bramkarzy (${bramkarze(s, k)})`);
  ok(ilePolakow(s, k.id) >= MIN_POLAKOW, `szczebel ${poziom}: co najmniej ${MIN_POLAKOW} Polaków (${ilePolakow(s, k.id)})`);
  const kupcy = Object.values(s.kluby).filter((c) => r.sprzedani.some((id) => c.zawodnicy.includes(id)));
  ok(kupcy.every((c) => c.id !== s.mojKlub && c.zawodnicy.length <= przepisyKadry(s, c.poziom).limit), `szczebel ${poziom}: kupcy w limicie kadry, bez klubu gracza (${kupcy.length} kupców w kraju, reszta za granicą)`);
}

// 2) klub bez długu — bez przymusu
{
  const s = swiat(2026);
  const k = aktywne(s, 1)[0]; k.kasa = Math.max(k.kasa, 100_000); const n0 = k.zawodnicy.length;
  let kw = 0; for (let d = 0; d < 12; d++) { kw += sprzedazZPrzymusuKlubu(s, k, true); s.licznikDni = (s.licznikDni ?? 0) + 1; }
  ok(presjaSprzedazy(s, k) == null && kw === 0 && k.zawodnicy.length === n0, "klub z dodatnią kasą: brak presji, brak sprzedaży");
  const k2 = aktywne(s, 6)[0]; k2.kasa = -Math.round(budzetKlubu(s, k2).przychodyRazem * PRZYMUS.progDlugu * 0.5);
  ok(presjaSprzedazy(s, k2) == null || presjaSprzedazy(s, k2)!.powod !== "dlug", "klub bez licencji z małym debetem (poniżej progu długu): bez przymusu z tytułu długu");
}

// 3) klub menedżera-gracza: tylko ostrzeżenie zarządu, zawodnicy zostają
{
  const s = swiat(2026); const moj = s.kluby[s.mojKlub];
  moj.kasa = -Math.round(budzetKlubu(s, moj).przychodyRazem * 0.4); const kadra0 = [...moj.zawodnicy];
  const w0 = STAT_PRZYMUS.ostrzezenia;
  for (let d = 0; d < 5; d++) { dzienSprzedazyZPrzymusu(s); s.licznikDni = (s.licznikDni ?? 0) + 1; }
  ok(STAT_PRZYMUS.ostrzezenia === w0 + 1 && s.wiadomosci.some((w) => /^🏛 Zarząd: .*Decyzja należy do Ciebie/.test(w.tekst)), "klub gracza: jedno ostrzeżenie zarządu w oknie (decyzja gracza)");
  ok(kadra0.every((id) => moj.zawodnicy.includes(id)), "klub gracza: żaden zawodnik nie sprzedany automatycznie");
}

// 4) wiadomość w lidze gracza (klub AI z 2. Ligi gracza)
{
  const r = scenariusz(2026, 3, 0.3);
  ok(r.s.wiadomosci.some((w) => /^🏷 Sprzedaż z przymusu/.test(w.tekst)), "sprzedaż z przymusu w lidze gracza trafia do wiadomości");
}

// 5) determinizm
{
  const a = scenariusz(2026, 1, 0.3), b = scenariusz(2026, 1, 0.3);
  ok(a.sprzedani.join(",") === b.sprzedani.join(",") && a.suma === b.suma && a.k.kasa === b.k.kasa, `determinizm: to samo ziarno → te same sprzedaże (${a.sprzedani.length}, ${Math.round(a.suma)} zł)`);
}

if (bledy.length) { console.log(`\n✗ ${bledy.length} błędów`); process.exit(1); }
console.log("\nOK — sprzedaż z przymusu: klub AI sprzedaje pod presją długu, gracz decyduje sam");
