// Zapis kariery do zrzutów ekranu „Rezerwy” (punkt 36) i widoków sekcji rezerw (punkt 17).
//   npx tsx scripts/rezerwy/zapis.ts <plik.json> [--tryb E|REZ] [--kolejki 6] [--ziarno 2026]
//   E   — trener klubu Ekstraklasy z drużyną rezerw: ręczny plan na kolejkę (propozycja asystenta), stałe przesunięcia,
//         dziennik meczów rezerw → zakładka Skład → „Rezerwy” (pierwszy zespół);
//   REZ — trener drużyny rezerw (sekcja klubu): budżet z przydziału, brak sponsorów/sklepu → „Rezerwy” (sekcja),
//         Więcej → Sponsorzy / Sklep kibica (karta sekcji zamiast własnego sponsora).
import "../testy-gry/srodowisko";
import fs from "node:fs";
import { ustawZiarno, przywrocLosowosc } from "../testy-gry/srodowisko";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };

async function main() {
  const plik = process.argv[2];
  if (!plik || plik.startsWith("--")) { console.error("użycie: zapis.ts <plik.json> [--tryb E|REZ] [--kolejki 6]"); process.exit(2); }
  const { nowaGra } = await import("../../src/engine/swiat");
  const { rozpocznijKariere, przejmijKlub, wolneKlubyDlaZwolnionego } = await import("../../src/engine/sezon");
  const { dalejDzien } = await import("../../src/engine/dzien");
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const { sciezkaDlaKlubu } = await import("../../src/engine/regiony");
  const RK = await import("../../src/engine/rezerwyKlubu");
  const tryb = arg("--tryb", "E"); const kolejki = Number(arg("--kolejki", "6")); const ziarno = Number(arg("--ziarno", "2026"));
  ustawZiarno(ziarno);
  const log = console.log; console.log = () => {};
  let s = nowaGra("Tester Rezerw", SCIEZKI.find((x) => x.id === (tryb === "REZ" ? "opolskie-b5" : "krakow-i")));
  const wsz = () => Object.values(s.kluby).filter((k) => !k.pozaPiramida && !k.pozaLiga && s.ligi[k.poziom - 1]?.kluby.includes(k.id));
  let klub = tryb === "REZ"
    ? wsz().filter((k) => k.rezerwaDla && s.kluby[k.rezerwaDla] && k.poziom >= 6).sort((a, b) => b.poziom - a.poziom)[0]
    : wsz().filter((k) => k.poziom === 1 && k.rezerwaId && s.kluby[k.rezerwaId]).sort((a, b) => a.nazwa.localeCompare(b.nazwa))[0];
  if (!klub) { console.log = log; console.error("brak klubu dla trybu", tryb); process.exit(1); }
  if (tryb === "REZ") { const sc2 = sciezkaDlaKlubu(klub, klub.poziom - 1); if (sc2) { ustawZiarno(ziarno); const n = nowaGra("Tester Rezerw", sc2); const k2 = Object.values(n.kluby).find((x) => x.nazwa === klub!.nazwa); if (k2) { s = n; klub = k2; } } }
  rozpocznijKariere(s, klub.id);
  let ost = -1, ruchy = false;
  for (let d = 0; d < 400 && s.kolejka < kolejki && !s.koniecSezonu; d++) {
    if (s.zwolniony) { const w = wolneKlubyDlaZwolnionego(s); if (!w.length) break; przejmijKlub(s, w[0]); }
    if (s.kolejka !== ost) {
      ost = s.kolejka;
      if (tryb === "E" && s.kolejka >= 2) {
        RK.ustawTrybRezerw(s, "reczny"); RK.przyjmijPropozycje(s);
        if (!ruchy) {
          ruchy = true;
          const najm = RK.kadryNizszych(s)[0]?.zawodnicy.filter((z) => z.wiek >= 17).sort((a, b) => a.wiek - b.wiek)[0];
          if (najm) RK.przesunDoPierwszej(s, najm.id);
        }
      }
    }
    dalejDzien(s);
  }
  // na zrzut: plan na najbliższy mecz ustawiony
  if (tryb === "E") { RK.ustawTrybRezerw(s, "reczny"); RK.przyjmijPropozycje(s); }
  s.samouczekZrobiony = true; s.konferencja = undefined; // samouczek i zaległa konferencja zasłoniłaby ekran na zrzutach
  przywrocLosowosc();
  fs.writeFileSync(plik, JSON.stringify(s));
  console.log = log;
  const st = s.rezerwyKlubu;
  console.log(`${plik}: ${s.kluby[s.mojKlub].nazwa} (${s.ligi[s.kluby[s.mojKlub].poziom - 1]?.nazwa}), kolejka ${s.kolejka}; plan ${st?.plan?.doRezerw.length ?? 0}, mecze rezerw ${st?.mecze?.length ?? 0}, ruchy ${st?.ruchy?.length ?? 0}, sekcja ${st?.sekcja ? "tak" : "nie"}`);
}
main();
