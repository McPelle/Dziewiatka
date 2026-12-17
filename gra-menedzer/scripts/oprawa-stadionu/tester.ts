// Tester OPRAWY STADIONU (src/engine/oprawaStadionu + reklamyStadionu): symulacja kilku sezonów kariery (dalejDzien) dla
// Ekstraklasy, III ligi i klasy B oraz macierz rozgrywek. Sprawdza:
//  • każde rozgrywki mają kompletny plan (bandy, plansze „§…” zdefiniowane, elementy wymagane dla szczebla wg podręcznika PZPN
//    i regulaminów UEFA: tablica centralna 1.–3. Ligi, łuk/koło/kubiki/dywany/jamniki 1. Ligi, 2. Liga — tylko mecz TV,
//    IV liga–klasa C bez plansz rozgrywek, klasy A–C 0–5 banerów),
//  • po awansie i spadku plan się zmienia (zmiana ligi w sezonie gry i wymuszony awans/spadek),
//  • mecz UEFA od play-off, Superpuchar, PP od 1/4 i reprezentacja — bez reklam klubowych (bandy, nośniki, ścianka),
//    eliminacje UEFA — bandy gospodarza + flagi UEFA i Respect,
//  • brak prawdziwych marek wśród generowanych partnerów, determinizm.
// Uruchom: npx tsx scripts/oprawa-stadionu/tester.ts [--sezony 2] [--pokaz]
import "../testy-gry/srodowisko";
import { ustawZiarno } from "../testy-gry/srodowisko";
import { nowaGra } from "../../src/engine/swiat";
import { nowySezon, rozpocznijKariere } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { nazwaPodejrzana } from "../../src/engine/poprawkiGracza/nazwySponsorow";
import { planOprawyStadionu, type PlanOprawyStadionu } from "../../src/engine/oprawaStadionu";
import { planReklamStadionu } from "../../src/engine/reklamyStadionu";
import type { MeczOpis } from "../../src/engine/generatorNaszywek/typy";
import type { Klub, StanGry } from "../../src/engine/types";
import { SCENARIUSZE } from "./scenariusze.mjs";

const argv = process.argv.slice(2);
const arg = (n: string, d: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : d; };
const SEZONY = Number(arg("sezony", "2")), POKAZ = argv.includes("--pokaz");
const log = console.log; console.log = () => {}; console.warn = () => {};
let bledy = 0, testy = 0;
const sprawdz = (ok: boolean, t: string) => { testy++; if (!ok) { bledy++; if (bledy < 80) log(`  ✘ ${t}`); } else if (POKAZ) log(`  ✔ ${t}`); return ok; };
const LOKALNE = ["Piekarnia Kłos", "Auto-Serwis Nowak", "Sklep u Basi", "Okna Sokół", "Hurtownia Budowlana Mur", "Apteka Pod Lipą", "Kwiaciarnia Róża", "Transport Wiśniewski", "Masarnia Gródek", "Pizzeria Roma", "Stacja Paliw Orlik", "Zakład Stolarski Dąb"];

/** Kontrola kompletności planu i zgodności z realiami szczebla. */
function kontrola(p: PlanOprawyStadionu, et: string) {
  for (const id of p.bandy.sekwencja.filter((x) => x.startsWith("§"))) sprawdz(!!p.plansze[id]?.tytul, `${et}: plansza ${id} zdefiniowana`);
  for (const id of [p.tablicaCentralna, p.kolo?.plansza, p.luk?.plansza, p.postument?.plansza, p.tunel?.plansza, p.oslonyTrybun, p.kubiki?.plansza, p.camCarpety?.plansza, ...p.flagi, ...p.jamniki, ...p.banery.map((b) => b.plansza)]) if (id) sprawdz(!!p.plansze[id], `${et}: nośnik ${id} ma planszę`);
  sprawdz(!!p.rozgrywki.nazwa && p.opis.length > 0, `${et}: nazwa rozgrywek i opis`);
  for (const n of p.bandy.sekwencja.filter((x) => !x.startsWith("§"))) sprawdz(!nazwaPodejrzana(n), `${et}: „${n}” nie przypomina prawdziwej marki`);
  const spec = p.bandy.sekwencja.filter((x) => x.startsWith("§")).length;
  switch (p.szczebel) {
    case "1liga": sprawdz(!!p.tablicaCentralna && !!p.luk && !!p.kolo && !!p.postument && p.kubiki?.ile === 2 && p.camCarpety?.ile === 4 && p.jamniki.length > 0 && p.bandy.doliczonyDlaRozgrywek && spec > 0, `${et}: 1. Liga — pełny pakiet ligi`); break;
    case "2liga": sprawdz(!!p.tablicaCentralna && !!p.postument, `${et}: 2. Liga — tablica centralna i ekspozytor zawsze`);
      sprawdz(p.transmisjaTV ? !!p.luk && !!p.kolo && p.camCarpety?.ile === 2 : !p.luk && !p.kolo && !spec, `${et}: 2. Liga — łuk/koło tylko w meczu TV (TV: ${p.transmisjaTV})`); break;
    case "3liga": sprawdz(!!p.tablicaCentralna && !!p.postument && !p.luk && !p.kolo && !spec, `${et}: 3. Liga — tablica centralna i ekspozytor, reszta klubowa`); sprawdz(/Betclic 3\. Liga/.test(p.rozgrywki.nazwa), `${et}: 3. Liga z nazwą handlową`); break;
    case "ekstraklasa": sprawdz(!!p.kolo && !!p.postument && !p.luk && !p.tablicaCentralna && spec > 0, `${et}: Ekstraklasa — koło i piłka, bez łuku`); break;
    case "regionalna": sprawdz(!spec && !p.kolo && !p.postument && !p.tablicaCentralna && p.bandy.sekwencja.length > 0, `${et}: IV liga–okręgówka — tylko reklamy lokalne`); break;
    case "lokalna": sprawdz(!spec && p.bandy.sekwencja.length <= 5 && !p.kolo && !p.postument, `${et}: klasy A–C — 0–5 banerów, bez plansz rozgrywek`); break;
    case "uefa": case "uefaFinal": case "reprezentacja": case "reprezentacjaTurniej": case "superpuchar": case "pucharPolskiCzysty": case "pucharPolskiFinal":
      sprawdz(p.czystyStadion && p.bandy.klubowe.length === 0 && spec > 0, `${et}: czysty stadion — bez reklam klubowych`);
      sprawdz(!!p.kolo && !!p.postument, `${et}: ceremonia (koło, postument)`); break;
    case "uefaEliminacje": sprawdz(!p.czystyStadion && p.flagi.some((f) => f === "§org:UEFA") && p.flagi.includes("§kam:respect") && !spec, `${et}: eliminacje UEFA — bandy gospodarza, flagi UEFA i Respect`); break;
    case "sparing": sprawdz(!spec && !p.kolo && !p.tablicaCentralna, `${et}: sparing bez oprawy rozgrywek`); break;
    default: break;
  }
  if (p.rozgrywki.rodzaj === "uefa" && p.szczebel !== "uefaEliminacje") sprawdz(p.nazwaNeutralna && !p.luk, `${et}: UEFA — neutralna nazwa stadionu, bez łuku`);
}

const UEFA: MeczOpis[] = [
  { rodzaj: "uefa", uefa: "LM", fazaUefa: "eliminacje", nazwa: "Liga Mistrzów — 1. runda eliminacji" }, { rodzaj: "uefa", uefa: "LM", fazaUefa: "playoff", nazwa: "Liga Mistrzów — Runda play-off eliminacji" },
  { rodzaj: "uefa", uefa: "LM", fazaUefa: "ligowa", nazwa: "Liga Mistrzów — Faza ligowa" }, { rodzaj: "uefa", uefa: "LE", fazaUefa: "pucharowa", nazwa: "Liga Europy — 1/8 finału" },
  { rodzaj: "uefa", uefa: "LK", fazaUefa: "final", nazwa: "Liga Konferencji — Finał" }, { rodzaj: "uefa", uefa: "LK", fazaUefa: "eliminacje", nazwa: "Liga Konferencji — 2. runda eliminacji" },
];
const INNE: MeczOpis[] = [
  { rodzaj: "pucharPolski", nazwa: "STS Puchar Polski — Runda wstępna" }, { rodzaj: "pucharPolski", nazwa: "STS Puchar Polski — 1/32 finału" }, { rodzaj: "pucharPolski", nazwa: "STS Puchar Polski — 1/8 finału" },
  { rodzaj: "pucharPolski", nazwa: "STS Puchar Polski — 1/4 finału", cwiercfinalPlus: true }, { rodzaj: "pucharPolski", nazwa: "STS Puchar Polski — Finał", cwiercfinalPlus: true },
  { rodzaj: "superpuchar", nazwa: "STS Superpuchar Polski" }, { rodzaj: "pucharZPN", nazwa: "Puchar Polski (ZPN) — I runda" }, { rodzaj: "pucharZPN", nazwa: "Puchar Polski (ZPN) — Finał" },
  { rodzaj: "sparing", nazwa: "Sparing" },
  { rodzaj: "reprezentacja", repr: "ligaNarodow", kraj: "POL", kat: "A", nazwa: "Liga Narodów UEFA" }, { rodzaj: "reprezentacja", repr: "eliminacjeMS", kraj: "POL", kat: "A", rok: 2030, nazwa: "Eliminacje Mistrzostw Świata 2030" },
  { rodzaj: "reprezentacja", repr: "turniejMS", kraj: "POL", kat: "A", rok: 2030, nazwa: "Mistrzostwa Świata 2030" }, { rodzaj: "reprezentacja", repr: "turniejME", kraj: "POL", kat: "A", rok: 2028, nazwa: "Mistrzostwa Europy 2028" },
  { rodzaj: "reprezentacja", repr: "towarzyski", kraj: "POL", kat: "A", nazwa: "Mecz towarzyski" }, { rodzaj: "reprezentacja", repr: "kontynentalny", kraj: "BRA", kat: "A", rok: 2028, skrot: "Copa América", konf: "CONMEBOL", nazwa: "Copa América 2028" },
];

function macierz(s: StanGry, k: Klub, et: string) {
  const p0 = planOprawyStadionu(s, k, null, { lokalne: LOKALNE });
  kontrola(p0, `${et} liga`);
  sprawdz(JSON.stringify(p0) === JSON.stringify(planOprawyStadionu(s, k, null, { lokalne: LOKALNE })), `${et}: plan deterministyczny`);
  if (k.poziom <= 2) for (const u of UEFA) {
    const p = planOprawyStadionu(s, k, u, { lokalne: LOKALNE }); kontrola(p, `${et} ${(u as { nazwa: string }).nazwa}`);
    const rek = planReklamStadionu(s, k, u); const faza = (u as { fazaUefa: string }).fazaUefa;
    if (faza !== "eliminacje") { sprawdz(!!rek.czysty && !rek.nosniki.length && rek.bandy.lista.length === 0, `${et} ${faza}: brak nośników i band klubowych (reklamyStadionu)`); sprawdz(!p.bandy.sekwencja.some((x) => LOKALNE.includes(x) || p0.bandy.klubowe.includes(x)), `${et} ${faza}: na bandach UEFA żadnej reklamy klubowej`); sprawdz(!p.scianka || p.scianka.neutralna, `${et} ${faza}: ścianka UEFA`); }
  }
  for (const m of INNE) { const p = planOprawyStadionu(s, k, m, { lokalne: LOKALNE }); kontrola(p, `${et} ${(m as { nazwa: string }).nazwa}`);
    if (p.czystyStadion) sprawdz(!p.bandy.sekwencja.some((x) => LOKALNE.includes(x)), `${et} ${(m as { nazwa: string }).nazwa}: czysty stadion bez reklam klubowych`); }
  return p0;
}

/** Wymuszony awans/spadek: klub przenoszony do ligi szczebla wyżej/niżej — plan musi się zmienić. */
function przenies(s: StanGry, k: Klub, cel: number): boolean {
  const z = s.ligi.find((l) => l.kluby.includes(k.id)), d = s.ligi[cel - 1]; if (!z || !d) return false;
  z.kluby = z.kluby.filter((x) => x !== k.id); d.kluby = [...d.kluby, k.id]; k.poziom = cel; return true;
}

const SZCZEBLE = [1, 4, 8];
for (const poz of SZCZEBLE) {
  ustawZiarno(3100 + poz);
  const s = nowaGra("Tester oprawy");
  const liga = s.ligi[poz - 1]; rozpocznijKariere(s, liga.kluby[2]);
  const k = s.kluby[s.mojKlub];
  log(`\n=== ${k.nazwa} — ${liga.nazwa} (poziom ${k.poziom}) ===`);
  let p = macierz(s, k, `${k.nazwa} s${s.sezon}`);
  log(`  ${p.opisRozgrywek} · ${p.szczebel} · bandy ${p.bandy.rodzaj}: ${p.bandy.sekwencja.map((x) => p.plansze[x]?.tytul ?? x).join(", ")}`);
  const sezon0 = s.sezon; let poz0 = k.poziom, klucz0 = p.klucz;
  for (let dzien = 0; dzien < 420 * SEZONY && s.sezon < sezon0 + SEZONY; dzien++) {
    if (s.koniecSezonu) {
      nowySezon(s);
      const p2 = macierz(s, k, `${k.nazwa} s${s.sezon}`);
      if (k.poziom !== poz0) { sprawdz(p2.klucz !== klucz0 && p2.rozgrywki.klucz !== p.rozgrywki.klucz, `${k.nazwa}: po zmianie szczebla ${poz0}→${k.poziom} plan oprawy inny`); log(`  sezon ${s.sezon}: ${poz0 < k.poziom ? "SPADEK" : "AWANS"} → ${p2.opisRozgrywek} · ${p2.szczebel}`); }
      else log(`  sezon ${s.sezon}: bez zmiany szczebla → ${p2.opisRozgrywek} · ${p2.szczebel}`);
      poz0 = k.poziom; klucz0 = p2.klucz; p = p2; continue;
    }
    dalejDzien(s);
  }
  // wymuszony awans i spadek (niezależnie od wyniku symulacji)
  for (const cel of [k.poziom - 1, k.poziom + 1]) {
    if (cel < 1 || cel > s.ligi.length) continue;
    const kopia = JSON.parse(JSON.stringify(s)) as StanGry, kk = kopia.kluby[k.id];
    const przed = planOprawyStadionu(kopia, kk, null, { lokalne: LOKALNE });
    if (!przenies(kopia, kk, cel)) continue;
    const po = planOprawyStadionu(kopia, kk, null, { lokalne: LOKALNE }); kontrola(po, `${kk.nazwa} → poziom ${cel}`);
    sprawdz(po.klucz !== przed.klucz && po.rozgrywki.nazwa !== przed.rozgrywki.nazwa, `${kk.nazwa}: ${cel < k.poziom ? "awans" : "spadek"} ${przed.rozgrywki.nazwa} → ${po.rozgrywki.nazwa} zmienia oprawę`);
    log(`  wymuszony ${cel < k.poziom ? "awans" : "spadek"}: ${przed.opisRozgrywek} (${przed.szczebel}) → ${po.opisRozgrywek} (${po.szczebel})`);
  }
}

// wszystkie ligi świata: plan dla klubów każdej grupy
{ const s = nowaGra("Tester oprawy — świat"); let n = 0;
  for (const l of s.ligi) for (const id of l.kluby.slice(0, 4)) { const k = s.kluby[id]; try { kontrola(planOprawyStadionu(s, k, null, { lokalne: LOKALNE }), `${l.nazwa}: ${k.nazwa}`); n++; } catch (e) { sprawdz(false, `${k.nazwa}: plan rzuca ${(e as Error).message}`); } }
  for (const sc of SCENARIUSZE as { id: string; poziom: number; klub?: string; opis?: MeczOpis }[]) { const k = (sc.klub ? Object.values(s.kluby).find((x) => x.nazwa === sc.klub) : undefined) ?? s.kluby[s.ligi[sc.poziom - 1].kluby[3]]; kontrola(planOprawyStadionu(s, k, sc.opis ?? null, { lokalne: LOKALNE }), `arkusz ${sc.id}`); }
  log(`\nświat: ${n} klubów, ${SCENARIUSZE.length} scenariuszy arkusza`); }

log(`\nOPRAWA STADIONU: ${testy} testów, ${bledy} błędów`);
process.exit(bledy ? 1 : 0);
