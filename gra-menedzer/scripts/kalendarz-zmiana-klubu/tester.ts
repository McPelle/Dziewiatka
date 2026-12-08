// Test regresji: zmiana klubu przez trenera w trakcie sezonu nie może cofać ani przeskakiwać kalendarza.
// Błąd z testów gry (08.12.2026, kariera Miedzi Legnica): trener przyjął ofertę klubu Ekstraklasy w tygodniu 19. kolejki
// I ligi (pon. 15.02.2027), a data liczona z terminarza Ekstraklasy (19. kolejka w tygodniu od 8.02) cofnęła się o tydzień;
// przejście do II ligi przeskakiwało z kolei dwa tygodnie. Naprawa: dzien.ts → wyrownajKalendarzPoZmianieKlubu
// (hak w sezon.ts → rozpocznijKariere).
//
// Przebieg: kariery w Ekstraklasie, III lidze i klasie B (prawdziwy silnik, dalejDzien + nowySezon, bot z testów gry
// tylko na koniec sezonu). W punktach kontrolnych sezonu (początek jesieni, koniec rundy jesiennej, wiosna, finisz) na
// kopii stanu trener przechodzi do klubu z każdego szczebla (Ekstraklasa, I, II liga, własny ± 1, najniższy) przez
// przejmijKlub i przyjmijOferteTrenera. Sprawdzane: data tuż po zmianie = data sprzed zmiany, kolejne dni rosną o 1
// (bez cofania i dziur > 3 dni), numer kolejki nie maleje, nowa drużyna rozgrywa mecz ligowy w ciągu 5 tygodni.
//
//   npx tsx scripts/kalendarz-zmiana-klubu/tester.ts                 # 3 kariery × 1 sezon
//   npx tsx scripts/kalendarz-zmiana-klubu/tester.ts --sezony 3      # kilka sezonów
//   npx tsx scripts/kalendarz-zmiana-klubu/tester.ts --tylko ekstraklasa
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze (zaślepki react-native/AsyncStorage)
import { SCIEZKI } from "../../src/data/sciezki";
import { dalejDzien, dataBiezaca } from "../../src/engine/dzien";
import { nowySezon, przejmijKlub, wolneKlubyDlaZwolnionego } from "../../src/engine/sezon";
import { przyjmijOferte } from "../../src/engine/ofertyPracy";
import { startKariery } from "../testy-gry/kariera";
import { Bot } from "../testy-gry/bot";
import type { Scenariusz } from "../testy-gry/scenariusze";
import type { StanGry } from "../../src/engine/types";

const arg = (n: string) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] : undefined; };
const SEZONY = Number(arg("--sezony") ?? 1);
const TYLKO = arg("--tylko");

const nr = (d: Date) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
const txt = (d: Date) => `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.${d.getFullYear()}`;
const kopia = (s: StanGry): StanGry => JSON.parse(JSON.stringify(s));
const ileKol = (s: StanGry) => s.ligi[(s.kluby[s.mojKlub]?.poziom ?? 1) - 1]?.terminarz.length ?? 30;

const sciezka = (pref: string) => SCIEZKI.find((x) => x.id.startsWith(pref))?.id ?? SCIEZKI[0].id;
const KARIERY: { nazwa: string; sc: Scenariusz; poziom: (s: StanGry) => number }[] = [
  { nazwa: "ekstraklasa", sc: { nr: 0, ziarno: 1201, woj: "", sciezkaId: sciezka("dolnoslaskie"), poziom: 1, typ: "istniejacy", tryb: "kariera", klubIdx: 3 }, poziom: () => 1 },
  { nazwa: "iii-liga", sc: { nr: 1, ziarno: 1202, woj: "", sciezkaId: sciezka("kujawsko-pomorskie"), poziom: 4, typ: "istniejacy", tryb: "kariera", klubIdx: 5 }, poziom: () => 4 },
  { nazwa: "klasa-b", sc: { nr: 2, ziarno: 1203, woj: "", sciezkaId: sciezka("mazowieckie"), poziom: 99, typ: "istniejacy", tryb: "kariera", klubIdx: 2 }, poziom: (s) => s.ligi.length },
];

let bledy = 0, przypadki = 0;
const blad = (t: string) => { bledy++; console.log(`  ❌ ${t}`); };

/** Docelowe kluby: po jednym z każdego wybranego szczebla (bez klubu gracza, rezerw i klubów spoza gry). */
function cele(s: StanGry): string[] {
  const moj = s.kluby[s.mojKlub].poziom, n = s.ligi.length;
  const poziomy = [...new Set([1, 2, 3, moj - 1, moj, moj + 1, n].filter((p) => p >= 1 && p <= n))];
  const out: string[] = [];
  for (const p of poziomy) {
    const id = s.ligi[p - 1].kluby.find((k) => { const x = s.kluby[k]; return k !== s.mojKlub && x && !x.rezerwaDla && !x.pozaPiramida && !x.pozaLiga && !x.wycofany && !x.polaczonyZ; });
    if (id) out.push(id);
  }
  return out;
}

/** Jedna zmiana klubu na kopii stanu + kilka tygodni gry; zwraca opis. */
function sprawdzZmiane(s0: StanGry, cel: string, sposob: "przejmij" | "oferta", etykieta: string) {
  przypadki++; const bledyPrzed = bledy;
  const s = kopia(s0);
  const przed = dataBiezaca(s), kolPrzed = s.kolejka;
  const nazwa = `${s.kluby[cel].nazwa} (${s.ligi[s.kluby[cel].poziom - 1]?.nazwa})`;
  if (sposob === "oferta") { s.ofertyTrenera = [{ klubId: cel, sezon: s.sezon, pensja: 10000, lata: 2, kiedy: "teraz" }]; s.trenerLicencja = "PRO"; const e = przyjmijOferte(s, 0); if (e) { przypadki--; return; } }
  else przejmijKlub(s, cel);
  if (s.mojKlub !== cel) { blad(`${etykieta}: ${nazwa} — klub nie został przejęty`); return; }
  if (s.koniecSezonu) { console.log(`  ✓ ${etykieta} → ${nazwa} [${sposob}]: liga nowego klubu skończyła już sezon (kolejka ${kolPrzed + 1})`); return; }
  const po = dataBiezaca(s);
  if (nr(po) !== nr(przed)) blad(`${etykieta} → ${nazwa} [${sposob}]: data po zmianie ${txt(po)}, przed ${txt(przed)} (${nr(po) - nr(przed)} dni)`);
  if (s.kolejka < kolPrzed) blad(`${etykieta} → ${nazwa}: kolejka spadła ${kolPrzed} → ${s.kolejka}`);
  let pop = nr(po), kol = s.kolejka, mecz = s.kolejka > kolPrzed;
  for (let i = 0; i < 63 && !s.koniecSezonu && !s.zwolniony; i++) {
    const okresPrzed = !!s.okres;
    dalejDzien(s);
    const d = dataBiezaca(s), t = nr(d);
    if (t < pop) { blad(`${etykieta} → ${nazwa}: dzień ${i + 1} cofa kalendarz o ${pop - t} dni (→ ${txt(d)}, kolejka ${s.kolejka}, dzień ${s.dzien})`); break; }
    if (t - pop > 3 && !(okresPrzed && !s.okres)) { blad(`${etykieta} → ${nazwa}: dzień ${i + 1} — dziura ${t - pop} dni (→ ${txt(d)})`); break; }
    if (s.kolejka < kol) { blad(`${etykieta} → ${nazwa}: kolejka spadła ${kol} → ${s.kolejka}`); break; }
    if (s.kolejka > kol) mecz = true;
    pop = t; kol = s.kolejka;
    if (mecz && i >= 7) break;
  }
  if (!mecz && !s.koniecSezonu && !s.okres && !(s.przerwaPoZmianieKlubu && (s.tydzienPrzerwy ?? 0) > 0)) blad(`${etykieta} → ${nazwa}: przez 9 tygodni nowa drużyna nie rozegrała meczu ligowego (kolejka ${s.kolejka}, dzień ${s.dzien}, przerwa ${s.tydzienPrzerwy ?? 0})`);
  if (bledy === bledyPrzed) console.log(`  ✓ ${etykieta} → ${nazwa} [${sposob}]: ${txt(przed)} → ${txt(po)}, kolejka ${kolPrzed + 1} → ${s.kolejka + 1}`);
}

for (const k of KARIERY) {
  if (TYLKO && k.nazwa !== TYLKO) continue;
  ustawZiarno(k.sc.ziarno);
  const sc0 = { ...k.sc };
  // poziom startowy: klasa B = najniższa liga ścieżki (startKariery bierze ostatnią ligę, gdy poziom > liczby lig)
  const s = startKariery(sc0);
  console.log(`▶ ${k.nazwa}: ${s.kluby[s.mojKlub].nazwa} · ${s.ligi[s.kluby[s.mojKlub].poziom - 1].nazwa} (${s.sciezka})`);
  const bot = new Bot(k.sc.ziarno);
  for (let sez = 0; sez < SEZONY; sez++) {
    const n = ileKol(s), pol = Math.ceil(n / 2);
    const punkty = new Set([2, pol - 1, pol + 2, n - 2].filter((x) => x > 0 && x < n));
    const zrobione = new Set<string>();
    let g = 0;
    while (!s.koniecSezonu && g++ < 600) {
      const klucz = `${s.kolejka}:${s.dzien}`;
      if (!s.okres && !s.zwolniony && punkty.has(s.kolejka) && (s.dzien === 0 || s.dzien === 4) && !zrobione.has(klucz)) {
        zrobione.add(klucz);
        const et = `${s.sezon}/${String(s.sezon + 1).slice(2)} kolejka ${s.kolejka + 1}, ${txt(dataBiezaca(s))}`;
        for (const [i, cel] of cele(s).entries()) sprawdzZmiane(s, cel, i % 2 ? "oferta" : "przejmij", et);
      }
      if (s.zwolniony) { const w = wolneKlubyDlaZwolnionego(s)[0]; if (w) { console.log(`  · trener zwolniony — przejmuje ${s.kluby[w].nazwa}`); przejmijKlub(s, w); } }
      dalejDzien(s);
    }
    bot.koniecSezonu(s);
    nowySezon(s);
    console.log(`  — sezon zakończony: ${s.historia?.[s.historia.length - 1]?.liga} ${s.historia?.[s.historia.length - 1]?.miejsce}.`);
  }
}
console.log(`\n${bledy ? "❌" : "✅"} zmiana klubu w trakcie sezonu: ${przypadki} przypadków, ${bledy} błędów`);
process.exit(bledy ? 1 : 0);
