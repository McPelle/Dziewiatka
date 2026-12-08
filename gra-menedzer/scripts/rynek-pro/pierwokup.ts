// Scenariusz testowy: prawo pierwokupu i klauzula odkupu po sprzedaży (src/engine/rynekTransferowy).
// 1) gracz sprzedaje zawodnika z prawem pierwokupu i odkupu, 2) nowy klub wystawia go na licytację (wstrzyknięta oferta),
// 3) gracz dostaje powiadomienie i wyrównuje ofertę — sprawdza: kasa obu klubów, kadry, brak duplikatów, wygaszenie praw,
// zamknięcie licytacji; 4) wariant „odkup” na drugim zawodniku (stała kwota).
//   npx tsx scripts/rynek-pro/pierwokup.ts [--ziarno 3] [--poziom 4]
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere, oknoOtwarte } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { stanRynku } from "../../src/engine/generatorRynku/stan";
import { dzienRynkuTr, prawoGracza, skorzystajZPierwokupu, stanRynkuTr, wykonajOdkup, zaproponujSprzedaz } from "../../src/engine/rynekTransferowy";
import type { StanGry } from "../../src/engine/types";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
ustawZiarno(+arg("--ziarno", "3"));
const POZIOM = +arg("--poziom", "4"); // Ekstraklasa zaczyna z kadrą 30 > limitu 26 — powrót zawodnika wymaga najpierw miejsca
const log = console.log; console.log = () => {}; console.warn = () => {};
const bledy: string[] = [];
const sprawdz = (w: boolean, t: string) => { if (!w) bledy.push(t); log(`  ${w ? "✓" : "✗"} ${t}`); };

const s: StanGry = nowaGra("Tester", SCIEZKI.find((x) => x.id === "krakow-i")!);
rozpocznijKariere(s, s.ligi[POZIOM - 1].kluby[0]);
for (let i = 0; i < 200 && !oknoOtwarte(s); i++) dalejDzien(s);
const m = s.kluby[s.mojKlub];
m.kasa += 50_000_000; // test logiki, nie budżetu

/** Sprzedaż z klauzulami: szuka klubu, który przyjmie (cena 60% wartości), i czeka na odpowiedź. */
function sprzedajZPrawem(zId: string, opcje: { pierwokup?: boolean; odkup?: number }): string | null {
  for (const k of Object.values(s.kluby).filter((k) => k.id !== m.id && !k.pozaLiga && k.poziom <= POZIOM + 1 && k.poziom >= POZIOM - 2 && k.kasa > 5_000).slice(0, 30)) {
    const b = zaproponujSprzedaz(s, zId, k.id, 1000, opcje); if (b) continue;
    for (let d = 0; d < 4; d++) { dalejDzien(s); const p = stanRynkuTr(s).prop.find((x) => x.z === zId && x.typ === "sprzedaz"); if (p && p.st !== "czeka") break; }
    if (s.zawodnicy[zId]?.klubId === k.id) return k.id;
    stanRynkuTr(s).prop = stanRynkuTr(s).prop.filter((x) => x.z !== zId);
  }
  return null;
}

log("== Prawo pierwokupu");
const kand = m.zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && !z.macierzysty).sort((a, b) => a.umiej - b.umiej);
const cel = Object.values(s.kluby).find((k) => k.id !== m.id && !k.pozaLiga)!;
const bAm = zaproponujSprzedaz(s, kand[0].id, cel.id, 1000, { pierwokup: true });
if (bAm?.startsWith("Amator")) { // klasa B / A: umowy amatorskie — odejście za zgodą i ekwiwalentem, bez klauzul (tak ma być)
  sprawdz(true, `amator: klauzule odrzucone („${bAm}”)`);
  log(`\n@@WYNIK bledy=${bledy.length}`); process.exit(bledy.length ? 1 : 0);
}
stanRynkuTr(s).prop = [];
const z1 = kand[0];
const u1 = sprzedajZPrawem(z1.id, { pierwokup: true });
sprawdz(!!u1, `sprzedaż ${z1.imie} ${z1.nazwisko} z prawem pierwokupu (${u1 ? s.kluby[u1].nazwa : "brak kupca"})`);
if (u1) {
  sprawdz(!!prawoGracza(s, z1.id, "pierwokup"), "prawo pierwokupu zapisane");
  const kupiec = Object.values(s.kluby).find((k) => k.id !== m.id && k.id !== u1 && !k.pozaLiga)!;
  const dzis = s.licznikDni ?? 0;
  stanRynku(s).lic.push({ id: "test-pk", z: z1.id, sprz: u1, start: dzis, rozstrz: dzis + 1, kl: [kupiec.id], of: [{ k: kupiec.id, kw: 123_000 }], faza: "oferty" });
  dzienRynkuTr(s);
  const p = stanRynkuTr(s).prop.find((x) => x.typ === "pierwokup" && x.z === z1.id);
  sprawdz(!!p && p.kw === 123_000, "powiadomienie o pierwokupie z kwotą najlepszej oferty");
  sprawdz((stanRynku(s).lic.find((l) => l.id === "test-pk")?.rozstrz ?? 0) >= dzis + 3, "licytacja wstrzymana na 3 dni decyzji");
  if (p) {
    const k0 = m.kasa, u0 = s.kluby[u1].kasa;
    const b = skorzystajZPierwokupu(s, p.id);
    sprawdz(!b, `wyrównanie oferty${b ? ` — ${b}` : ""}`);
    sprawdz(z1.klubId === m.id && m.zawodnicy.includes(z1.id) && !s.kluby[u1].zawodnicy.includes(z1.id), "zawodnik wrócił (kadry spójne)");
    sprawdz(k0 - m.kasa === 123_000 && s.kluby[u1].kasa - u0 === 123_000, "kasa: −123 000 zł u gracza, +123 000 zł u sprzedającego");
    sprawdz(stanRynku(s).lic.find((l) => l.id === "test-pk")?.faza === "koniec", "licytacja zamknięta");
    sprawdz(!prawoGracza(s, z1.id), "prawo wygasło po skorzystaniu");
    sprawdz(skorzystajZPierwokupu(s, p.id) !== null, "drugie wyrównanie odrzucone");
  }
}

log("== Klauzula odkupu");
const z2 = kand.find((z) => z.id !== z1.id && z.klubId === m.id)!;
const u2 = sprzedajZPrawem(z2.id, { odkup: 50_000 });
sprawdz(!!u2, `sprzedaż ${z2.imie} ${z2.nazwisko} z klauzulą odkupu 50 000 zł`);
if (u2) {
  const k0 = m.kasa, u0 = s.kluby[u2].kasa;
  const b = wykonajOdkup(s, z2.id);
  sprawdz(!b, `odkup${b ? ` — ${b}` : ""}`);
  sprawdz(z2.klubId === m.id && !s.kluby[u2].zawodnicy.includes(z2.id), "zawodnik wrócił po odkupie");
  sprawdz(k0 - m.kasa === 50_000 && s.kluby[u2].kasa - u0 === 50_000, "kasa: −50 000 / +50 000 zł");
  sprawdz(wykonajOdkup(s, z2.id) !== null, "drugi odkup odrzucony");
}

const wszyscy = Object.values(s.kluby).flatMap((k) => k.zawodnicy);
sprawdz(new Set(wszyscy).size === wszyscy.length, "brak duplikatów w kadrach");
log(`\n@@WYNIK bledy=${bledy.length}`);
process.exit(bledy.length ? 1 : 0);
