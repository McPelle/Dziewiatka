// Generator awansów i spadków 2026/27 — przepisy KAŻDEJ ligi gry: od PKO BP Ekstraklasy po najniższą klasę w każdym województwie
// i podokręgu. Składa w jeden opis (z cytatem źródła) to, co silnik i tak stosuje:
//   • szczebel centralny — Regulamin Ekstraklasy, Regulamin 1./2./3. Ligi 2026/27 (VI/78), awans z 4. ligi (VI/85);
//   • szczebel wojewódzki — regulaminy 16 ZPN i podokręgów (engine/regulyZpn.ts + data/wojewodztwaGen.ts — REGULY_GEN);
//   • przepisy ogólne PZPN — kolejność przy równej liczbie punktów, wycofanie, walkower, rezerwy (IX/140), uzupełnianie lig (XII/183),
//     licencje (System licencyjny 2026/27);
//   • nagrody ligowe — data/nagrodyCentralne.ts, data/nagrodyZpn.ts, podział praw TV Ekstraklasy (model gry).
// Deterministyczny (bez losowania), czysty (nie zmienia stanu). Ile i KTO awansuje/spada liczy silnik (sezon.ts nowySezon,
// strefyTabeli); do której GRUPY trafia klub — generatorPrzynaleznosci (osobny agent). Nowe województwo z generatora województw
// dostaje opis automatycznie (reguły REGULY_GEN, ZPN_GEN), wystarczy wpis źródła w ZRODLA_ZPN.
import { naturalnie } from "./tekst";
import type { StanGry } from "../types";
import { regulaGranicy, typLigi, type RegulaGranicy, type BarazRegionalny } from "../regulyZpn";
import { zpnSciezki, podokregSciezki } from "../zpn";
import { wojLigi, wojSciezki } from "../regiony";
import { minPojemnoscLicencji } from "../licencjaKlubu";
import { TROFEA_CENTRALNE } from "../../data/nagrodyCentralne";
import { NAGRODY_ZPN } from "../../data/nagrodyZpn";
import { GRUPY_III_LIGI, grupaIIILigi, PZPN, ZRODLA_ZPN, type ZrodloPrzepisu } from "./zrodla";
import { LICZEBNOSC_STALA } from "./liczebnosc";

export { GRUPY_III_LIGI, grupaIIILigi, PZPN, ZRODLA_ZPN, LICZEBNOSC_STALA };
export type { ZrodloPrzepisu };

export type Szczebel = "E" | "1L" | "2L" | "3L" | "IV" | "V" | "OKR" | "A" | "B" | "C";
export interface EtapBarazu { etap: string; uczestnicy: string; format: "mecz" | "dwumecz" | "turniej"; gospodarz: string; remis: string }
export interface PrzepisyLigi {
  poziom: number;
  nazwa: string;
  szczebel: Szczebel;
  organizator: string;
  liczebnosc: string;
  awans: string[];
  spadek: string[];
  /** Ścieżka baraży: o awans (z tej ligi) i o utrzymanie (w tej lidze). */
  baraze: { oAwans: EtapBarazu[]; oUtrzymanie: EtapBarazu[] };
  kryteria: string[];
  inne: { rezerwy: string; wycofanie: string; walkower: string; kary: string; uzupelnianie: string; licencja: string };
  nagrody: string[];
  zrodla: ZrodloPrzepisu[];
}

const SZCZ_DOP: Record<Szczebel, string> = { E: "Ekstraklasy", "1L": "1. Ligi", "2L": "2. Ligi", "3L": "3. Ligi", IV: "IV ligi", V: "V ligi", OKR: "klasy okręgowej", A: "klasy A", B: "klasy B", C: "klasy C" };
const SZCZ_NAZWA: Record<Szczebel, string> = { E: "Ekstraklasa", "1L": "1. Liga", "2L": "2. Liga", "3L": "3. Liga", IV: "IV liga", V: "V liga", OKR: "klasa okręgowa", A: "klasa A", B: "klasa B", C: "klasa C" };
const zl = (x: number) => `${Math.round(x).toLocaleString("pl-PL")} zł`;

/** Szczebel ligi z nazwy i poziomu ścieżki (1–4 centralne, niżej wg nazwy). */
export function szczebelLigi(nazwa: string, poziom: number): Szczebel {
  if (poziom === 1 || /Ekstraklasa/i.test(nazwa)) return "E";
  if (/\b1\.? ?Liga\b|^I liga/i.test(nazwa) && poziom <= 2) return "1L";
  if (/\b2\.? ?Liga\b|^II liga/i.test(nazwa) && poziom <= 3) return "2L";
  if (/\b3\.? ?Liga\b|^III liga/i.test(nazwa)) return "3L";
  const t = typLigi(nazwa);
  if (t) return t;
  return (["E", "1L", "2L", "3L", "IV", "OKR", "A", "B", "C"] as Szczebel[])[Math.min(8, poziom - 1)];
}

// ——— przepisy ogólne ———
const KRYT_PZPN = [
  "punkty w meczach między zainteresowanymi drużynami (przy ≥ 3 drużynach — „mała tabela”)",
  "różnica bramek w tych meczach",
  "różnica bramek w całym sezonie",
  "więcej bramek zdobytych w sezonie",
  "więcej zwycięstw w sezonie",
  "więcej zwycięstw na wyjeździe",
];
const KRYT_ESA = [
  "punkty w meczach bezpośrednich", "różnica bramek w meczach bezpośrednich", "(przy ≥ 3 klubach) więcej bramek w meczach między nimi",
  "różnica bramek w całym cyklu", "więcej bramek zdobytych", "więcej zwycięstw", "więcej zwycięstw na wyjeździe",
  "mniej punktów karnych za kartki (żółta 1, czerwona 3, dwie żółte 3)", "wyższe miejsce w klasyfikacji Fair Play", "losowanie (Ekstraklasa SA)",
];
const INNE_ZPN = {
  rezerwy: "Rezerwy (II, III…) grają tylko w klasie niższej niż pierwszy zespół; gdy pierwszy zespół spadnie do klasy rezerw albo rezerwy wywalczą awans do klasy pierwszego zespołu, rezerwy są automatycznie przesuwane klasę niżej, a awans przechodzi na kolejną drużynę (IX/140 § 2 ust. 6–8; XII/183 § 2–3).",
  wycofanie: "Drużyna, która zrezygnuje z rozgrywek albo nie rozegra z własnej winy 3 meczów, jest przesuwana o dwie klasy niżej; gdy rozegrała < 50% meczów — jej wyniki są anulowane, przy ≥ 50% — w pozostałych meczach walkowery dla rywali (IX/140 § 19).",
  walkower: "Walkower 0:3 na niekorzyść drużyny winnej (IX/140 § 7); niestawienie się — także kara finansowa wg regulaminu ZPN.",
  kary: "Kara ujemnych punktów (np. za zadłużenie lub decyzję komisji dyscyplinarnej) odejmowana od dorobku — dorobek może być ujemny.",
  uzupelnianie: "Miejsce klubu bez licencji / rezygnującego zajmuje kolejna drużyna tabeli ligi niżej, a gdy jej brak — najwyżej sklasyfikowany spadkowicz (XII/183 § 1–3). Liczebność grup stała wg regulaminu (spadki zależne od liczby spadkowiczów z ligi wyżej).",
};

/** Opis jednego baraży wojewódzkiego (regulyZpn) jako etapy ścieżki. */
function etapyZpn(r: RegulaGranicy, nazwaWyzszej: string, b: BarazRegionalny): EtapBarazu[] {
  const remis = b.format === "dwumecz" ? (b.dogrywka ? "po rewanżu remis w dwumeczu → dogrywka 2×15 i rzuty karne" : "remis w dwumeczu → od razu rzuty karne") : b.dogrywka ? "dogrywka 2×15, potem rzuty karne" : "od razu rzuty karne";
  const miejsca = b.od === b.do ? `${b.od}. drużyna` : `drużyny z miejsc ${b.od}.–${b.do}.`;
  if (b.vsWyzsza) {
    const rywal = Array.isArray(b.vsWyzsza) ? `drużyny z miejsc ${b.vsWyzsza.join(". i ")}. (${nazwaWyzszej})` : b.vsWyzsza === "przedostatni" ? `przedostatnia drużyna ${nazwaWyzszej}` : b.vsWyzsza === "pierwszySpadkowy" ? `najwyżej sklasyfikowany spadkowicz ${nazwaWyzszej}` : `najniżej sklasyfikowana utrzymana drużyna ${nazwaWyzszej}`;
    const out: EtapBarazu[] = [];
    if (b.uczestnikow > (Array.isArray(b.vsWyzsza) ? b.vsWyzsza.length : 1) * 2) out.push({ etap: "I runda", uczestnicy: `${miejsca} grup (łącznie ${b.uczestnikow - (Array.isArray(b.vsWyzsza) ? b.vsWyzsza.length : 1)})`, format: b.format === "dwumecz" ? "dwumecz" : "mecz", gospodarz: "losowanie / wyżej sklasyfikowany", remis });
    out.push({ etap: "Baraż z ligą wyższą", uczestnicy: `${miejsca} vs ${rywal}`, format: b.format === "dwumecz" ? "dwumecz" : "mecz", gospodarz: "pierwszy (lub jedyny) mecz u drużyny z ligi niższej", remis });
    return out;
  }
  if (b.format === "turniej") {
    const rundy = Math.max(1, Math.round(Math.log2(b.uczestnikow / Math.max(1, b.awansuje))));
    const out: EtapBarazu[] = [];
    for (let k = 0; k < rundy; k++) out.push({ etap: k === rundy - 1 ? "Finał baraży" : rundy - k === 2 ? "Półfinały" : `Runda ${k + 1}`, uczestnicy: k === 0 ? `${miejsca} (łącznie ${b.uczestnikow} drużyn)` : "zwycięzcy poprzedniej rundy", format: "mecz", gospodarz: "wyżej sklasyfikowany (lub losowanie)", remis });
    return out;
  }
  return [{ etap: b.uczestnikow > 2 ? `Baraże (${b.uczestnikow} drużyn, ${b.awansuje} awans${b.awansuje > 1 ? "e" : ""})` : "Baraż", uczestnicy: `${miejsca} grup${b.uczestnikow > 2 ? "" : " (para grup)"}`, format: b.format, gospodarz: b.format === "dwumecz" ? "pierwszy mecz — losowanie / niżej sklasyfikowany" : "wyżej sklasyfikowany", remis }];
}

/** Pseudostan wystarczający do odczytu reguł ZPN (nazwy lig ścieżki + nazwa ścieżki). */
function stanReguly(ligi: string[], sciezka: string): StanGry {
  return { ligi: ligi.map((nazwa, i) => ({ nazwa, poziom: i + 1 })), sciezka } as unknown as StanGry;
}

/** Przepisy ligi na poziomie `poziom` ścieżki o nazwach lig `ligi` (Ekstraklasa = ligi[0]). Bez stanu gry — działa dla każdej
 *  ścieżki z danych (także do macierzy 16 województw w testerze). */
export function przepisyNaSciezce(ligi: string[], sciezka: string, poziom: number, rozmiar?: number): PrzepisyLigi {
  const nazwa = ligi[poziom - 1] ?? "";
  const sz = szczebelLigi(nazwa, poziom);
  const s = stanReguly(ligi, sciezka);
  const woj = wojLigi(nazwa)?.length === 1 ? wojLigi(nazwa)![0] : wojSciezki(sciezka);
  const zpn = zpnSciezki(sciezka);
  const n = rozmiar ?? (sz === "E" || sz === "1L" || sz === "2L" || sz === "3L" ? 18 : 0);
  const p: PrzepisyLigi = { poziom, nazwa, szczebel: sz, organizator: "", liczebnosc: "", awans: [], spadek: [], baraze: { oAwans: [], oUtrzymanie: [] },
    kryteria: KRYT_PZPN, inne: { ...INNE_ZPN, licencja: "" }, nagrody: [], zrodla: [] };
  const licAwans = (cel: number) => minPojemnoscLicencji(cel) ? `Awans i baraże tylko z licencją na wyższy szczebel (stadion min. ${minPojemnoscLicencji(cel).toLocaleString("pl-PL")} miejsc siedzących — albo umowa na stadion zastępczy w województwie); bez licencji miejsce przechodzi na kolejną drużynę (XII/183).` : "Licencja ZPN na sezon (wymogi organizacyjne ZPN) — bez kryterium pojemności stadionu w grze.";
  const pzpnInne = { ...INNE_ZPN,
    wycofanie: "Rezygnacja przed lub w trakcie sezonu albo 3 niestawiennictwa z własnej winy — przesunięcie o dwie klasy niżej i kara (1. Liga 8000 zł, 2./3. Liga 5000 zł); < 50% meczów — wyniki anulowane, ≥ 50% — walkowery w pozostałych (VI/78 art. 12 ust. 2–4).",
    walkower: "Walkower 0:3; za niestawienie się kara: 1. Liga 100 000 zł, 2. Liga 30 000 zł, 3. Liga 10 000 zł (VI/78 art. 10 ust. 7, art. 12 ust. 1).",
  };

  if (sz === "E") {
    p.organizator = "Ekstraklasa SA (z upoważnienia PZPN)";
    p.liczebnosc = "18 drużyn, mecz i rewanż (34 kolejki).";
    p.awans = ["1. miejsce — Mistrz Polski, eliminacje Ligi Mistrzów UEFA; dalsze miejsca i zdobywca Pucharu Polski — eliminacje Ligi Europy / Ligi Konferencji (lista dostępu UEFA)."];
    p.spadek = ["16., 17. i 18. miejsce spadają do Betclic 1. Ligi — bez baraży o utrzymanie (art. 7.1)."];
    p.kryteria = KRYT_ESA;
    p.inne = { ...pzpnInne, rezerwy: "Rezerwy klubów Ekstraklasy grają w niższych ligach (najwyżej 2. Liga w grze); nigdy w lidze pierwszego zespołu (IX/140 § 2 ust. 7).",
      walkower: "Walkower orzeka Komisja Ligi Ekstraklasy SA (art. 5.6).", licencja: `Licencja na Ekstraklasę: stadion min. ${minPojemnoscLicencji(1).toLocaleString("pl-PL")} miejsc siedzących (1000 zadaszonych), kryteria sportowe, finansowe, prawne, personalne.` };
    const t1 = TROFEA_CENTRALNE["ekstraklasa-1"];
    p.nagrody = [`${t1?.nazwa ?? "Trofeum Mistrza Polski"} + 45 złotych medali (art. 6.1); 2. miejsce — 45 srebrnych, 3. — brązowe medale.`,
      "Prawa TV (model gry wg zasad podziału Ekstraklasy SA, rozliczenie 2025/26 — pula ok. 301 mln zł): 50% po równo, 33,5% wg miejsca w tabeli, 14% ranking historyczny.",
      "Młodzieżowiec 2.0 (uchwała PZPN V/65): pula 10 mln zł za minuty młodzieżowców.", "Gala Ekstraklasy: Piłkarz, Trener, Bramkarz, Obrońca, Pomocnik, Napastnik, Młodzieżowiec Sezonu, Król strzelców."];
    p.zrodla = [{ ...PZPN.ekstraklasa, paragraf: "art. 5.2, 6, 7.1" }, PZPN.licencje];
    return p;
  }
  if (sz === "1L" || sz === "2L") {
    const jedynka = sz === "1L";
    p.organizator = "PZPN — Departament Rozgrywek Krajowych";
    p.liczebnosc = "18 drużyn w jednej grupie, mecz i rewanż (VI/78 art. 1 ust. " + (jedynka ? "1" : "2") + ").";
    p.awans = [`1. i 2. miejsce — awans do ${jedynka ? "Ekstraklasy" : "1. Ligi"}.`, `3.–6. miejsce — baraże o 1 miejsce w ${jedynka ? "Ekstraklasie" : "1. Lidze"} (art. 11 ${jedynka ? "I" : "II"} ust. 2).`];
    p.baraze.oAwans = [
      { etap: "Półfinały", uczestnicy: "3. vs 6. oraz 4. vs 5.", format: "mecz", gospodarz: "3. i 4. drużyna tabeli", remis: "dogrywka 2×15, potem rzuty karne" },
      { etap: "Finał", uczestnicy: "zwycięzcy półfinałów", format: "mecz", gospodarz: "drużyna wyżej sklasyfikowana w tabeli", remis: "dogrywka 2×15, potem rzuty karne" },
    ];
    p.spadek = jedynka ? ["16.–18. miejsce spada do 2. Ligi (art. 11 I ust. 4); baraż o utrzymanie zniesiony."]
      : ["15.–18. miejsce spada do właściwej terytorialnie grupy 3. Ligi (art. 11 II ust. 4).", "13. i 14. miejsce — baraż o utrzymanie: dwumecz ze zwycięzcami I etapu baraży wicemistrzów grup 3. Ligi (art. 11 II ust. 5, IV)."];
    if (!jedynka) p.baraze.oUtrzymanie = [{ etap: "II etap baraży o 2. Ligę", uczestnicy: "13. drużyna vs zwycięzca pary nr 1 I etapu, 14. vs zwycięzca pary nr 2 (wicemistrzowie grup 3. Ligi)", format: "dwumecz", gospodarz: "pierwszy mecz u drużyny z 3. Ligi", remis: "dogrywka i rzuty karne po rewanżu" }];
    p.inne = { ...pzpnInne, licencja: `Licencja na ${jedynka ? "1. Ligę" : "2. Ligę"} (stadion min. ${minPojemnoscLicencji(jedynka ? 2 : 3).toLocaleString("pl-PL")} miejsc). ${licAwans(jedynka ? 1 : 2)}`,
      rezerwy: jedynka ? "Rezerwy nie mogą grać w 1. Lidze (w grze: najwyżej 2. Liga) ani w lidze pierwszego zespołu (IX/140 § 2 ust. 7)." : INNE_ZPN.rezerwy };
    const t = TROFEA_CENTRALNE[jedynka ? "liga1-1" : "liga2-1"];
    p.nagrody = [t ? `${t.nazwa}${t.medale ? " + złote medale" : ""}.` : "Tytuł mistrza ligi.", jedynka ? (TROFEA_CENTRALNE["liga1-awans"]?.nazwa ?? "") + " dla drużyn awansujących." : "", "Młodzieżowiec 2.0: pula 18 mln zł dla 1. i 2. Ligi (punkty za minuty młodzieżowców)."].filter(Boolean);
    p.zrodla = [{ ...PZPN.regulamin123, paragraf: `art. 1, art. 10–12 (art. 11 ${jedynka ? "I" : "II i IV"})` }, PZPN.licencje];
    return p;
  }
  if (sz === "3L") {
    const g = (/gr\.?\s*(IV|III|II|I|\d)/i.exec(nazwa)?.[1] ?? "").toUpperCase();
    const nr = ({ I: 1, II: 2, III: 3, IV: 4, "1": 1, "2": 2, "3": 3, "4": 4 } as Record<string, 1 | 2 | 3 | 4>)[g];
    p.organizator = "PZPN — Departament Rozgrywek Krajowych";
    p.liczebnosc = `72 drużyny w 4 grupach po 18; ta grupa${nr ? ` (gr. ${nr})` : ""}: kluby z województw ${nr ? GRUPY_III_LIGI[nr].join(", ") : "wg siedziby"} (VI/78 art. 1 ust. 3).`;
    p.awans = ["1. miejsce każdej grupy — awans do 2. Ligi (art. 11 III ust. 1).", "2. miejsce — baraże o 2. Ligę: I etap wicemistrzów 4 grup, II etap — dwumecz z 13./14. drużyną 2. Ligi (art. 11 III ust. 2, IV)."];
    p.baraze.oAwans = [
      { etap: "I etap", uczestnicy: "wicemistrzowie 4 grup 3. Ligi — 2 pary", format: "mecz", gospodarz: "układ par i gospodarzy losowany", remis: "dogrywka 2×15, potem rzuty karne" },
      { etap: "II etap", uczestnicy: "zwycięzca pary nr 1 vs 13. drużyna 2. Ligi, zwycięzca pary nr 2 vs 14. drużyna 2. Ligi", format: "dwumecz", gospodarz: "pierwszy mecz u drużyny z 3. Ligi", remis: "dogrywka i rzuty karne po rewanżu" },
    ];
    p.spadek = ["Bazowo 15.–18. miejsce spada do właściwej terytorialnie 4. ligi (art. 11 III ust. 3).",
      "Spadki zależne: liczba spadkowiczów z grupy rośnie o każdego spadkowicza z 2. Ligi (i przegranego baraż 13./14.) z województw tej grupy i maleje, gdy jej wicemistrz wygra baraże (art. 11 III ust. 4). Do grupy awansują mistrzowie 4. lig jej 4 województw + zwycięzca baraży wicemistrzów 4. lig (VI/85)."];
    p.inne = { ...pzpnInne, licencja: `Licencja na 3. Ligę (stadion min. ${minPojemnoscLicencji(4)} miejsc). ${licAwans(3)}` };
    p.nagrody = [`${TROFEA_CENTRALNE["liga3-1"]?.nazwa ?? "Mistrzostwo grupy"} — regulamin nie przewiduje trofeum (w grze tytuł + patera bez logo).`];
    p.zrodla = [{ ...PZPN.regulamin123, paragraf: "art. 1 ust. 3, art. 11 III–IV, art. 12" }, PZPN.vi85, PZPN.licencje];
    return p;
  }

  // ——— szczebel wojewódzki ———
  const podokreg = podokregSciezki(sciezka);
  const zr = ZRODLA_ZPN[zpn.kod];
  p.organizator = `${zpn.mian}${podokreg && sz !== "IV" ? ` — ${podokreg}` : ""}`;
  p.liczebnosc = n ? `${n} drużyn w grupie — po sezonie spada tyle drużyn, żeby w nowym sezonie grupa znów liczyła ${n}.` : `Liczebność grupy ustala wydział gier ${zpn.skrot} przed sezonem.`;
  const rGora = poziom >= 2 ? regulaGranicy(s, poziom - 2) : null;
  const rDol = regulaGranicy(s, poziom - 1);
  const wyzsza = ligi[poziom - 2] ?? "", nizsza = ligi[poziom] ?? "";
  if (sz === "IV") {
    const g = woj ? grupaIIILigi(woj) : undefined;
    p.awans = [`1. miejsce — awans do 3. Ligi${g ? ` gr. ${g}` : ""} (VI/85; ${zr?.dokument ?? "regulamin ZPN"}).`,
      `2. miejsce — baraże wicemistrzów 4. lig województw grupy${g ? ` ${g} (${GRUPY_III_LIGI[g].join(", ")})` : ""} o 1 miejsce w 3. Lidze (VI/85).`];
    p.baraze.oAwans = [
      { etap: "I etap (półfinały)", uczestnicy: "wicemistrzowie 4. lig 4 województw grupy 3. Ligi (z licencją na 3. Ligę; przy kilku grupach 4. ligi w województwie uczestnika wyłania WZPN) — 2 pary, po 1 meczu (VI/85 art. 6 ust. 1–2, 4–5)", format: "mecz", gospodarz: "układ par i gospodarzy — losowanie (art. 6 ust. 2c)", remis: "dogrywka, potem rzuty karne (VI/78 art. 7 — 6. zmiana i 4. przerwa w dogrywce meczu barażowego)" },
      { etap: "II etap (finał)", uczestnicy: "zwycięzcy I etapu — 1 mecz; zwycięzca gra w 3. Lidze (art. 6 ust. 3–4). Baraże prowadzi WZPN właściwy dla grupy 3. Ligi, prowadzący jej procedurę licencyjną", format: "mecz", gospodarz: "losowanie (art. 6 ust. 4b)", remis: "dogrywka, potem rzuty karne" },
    ];
    p.inne = { ...INNE_ZPN, licencja: `Licencja na 3. Ligę — proces nadzwyczajny: wniosek do 5 dni od wezwania po sezonie (System licencyjny 2026/27 pkt 3.6). ${licAwans(4)}` };
    p.zrodla.push(PZPN.vi85, { ...PZPN.regulamin123, paragraf: "art. 1 ust. 3, art. 11 III" }, { ...PZPN.licencje, paragraf: "pkt 3.6" });
  } else if (rGora) {
    p.awans = [`Do ${wyzsza} ${rGora.awans === 1 ? "awansuje bezpośrednio mistrz grupy" : rGora.awans ? `awansują bezpośrednio drużyny z miejsc 1.–${rGora.awans}.` : "awans wyłania grupa finałowa albo baraż"}${rGora.baraz ? `, a o kolejne miejsce gra się ${rGora.baraz.format === "dwumecz" ? "dwumecz barażowy" : rGora.baraz.format === "turniej" ? "turniej barażowy" : "mecz barażowy"}` : ""}. ${rGora.opis}`];
    if (rGora.baraz && !rGora.baraz.vsWyzsza) p.baraze.oAwans = etapyZpn(rGora, wyzsza, rGora.baraz);
    if (rGora.baraz?.vsWyzsza) p.baraze.oAwans = etapyZpn(rGora, wyzsza, rGora.baraz);
  } else if (wyzsza) p.awans = [`Awans do ${wyzsza} wg regulaminu ${zpn.skrot} (silnik: wymiana ścieżki).`];
  if (rDol) {
    const k = rDol.spadekMin;
    const sp = k ? `Do ${nizsza} spada${k === 1 ? " co najmniej ostatnia drużyna" : `ją co najmniej ${k} ostatnie drużyny${n ? ` (${n - k + 1}.–${n}.)` : ""}`}. ${rDol.opis}` : `Do ${nizsza} spada się tylko wtedy, gdy z ligi wyżej spadnie więcej drużyn z okręgu. ${rDol.opis}`;
    p.spadek = [sp, "Spadki zależne: liczba spadkowiczów rośnie o każdego spadkowicza z ligi wyższej z tego okręgu i maleje, gdy z ligi awansuje więcej drużyn (kaskada do najniższej klasy) — liga zachowuje regulaminową liczebność."];
    if (rDol.baraz?.vsWyzsza) p.baraze.oUtrzymanie = etapyZpn(rDol, nazwa, rDol.baraz).slice(-1).map((e) => ({ ...e, etap: "Baraż o utrzymanie" }));
    const bu = rDol.barazUtrzymania;
    if (bu) p.baraze.oUtrzymanie = [...p.baraze.oUtrzymanie, { etap: `Baraż o utrzymanie ${bu.miejsce}. drużyn grup (warunkowy)`, uczestnicy: `${bu.miejsce}. drużyny równoległych grup ${nazwa} — rozgrywany tylko, gdy łączna liczba spadkowiczów z grup jest nieparzysta (spadli z ligi wyżej + awanse z klas niżej − awanse wyżej); przegrany spada`, format: bu.format, gospodarz: bu.format === "dwumecz" ? "rewanż u drużyny z lepszym bilansem w tabeli" : "wg losowania", remis: bu.dogrywka ? "dogrywka i rzuty karne" : "rzuty karne" }];
  } else if (nizsza) p.spadek = [`Spadek do ${nizsza} wg regulaminu ${zpn.skrot}.`];
  else p.spadek = ["Najniższa klasa — bez spadków. Nowe kluby i reaktywowane drużyny zaczynają tu (IX/140 § 17)."];
  if (sz !== "IV") p.inne.licencja = licAwans(poziom - 1);
  if (zr) p.zrodla.unshift(zr);
  p.zrodla.push({ ...PZPN.ix140, paragraf: "§ 2 ust. 6–8, § 16 ust. 3, § 17, § 19" }, PZPN.xii183);
  // nagrody ZPN
  const nz = Object.values(NAGRODY_ZPN).find((x) => x.kod === zpn.kod);
  const nag = (nz?.ligi ?? []).filter((x) => x.szczebel.includes(sz as never) && (!x.podokreg || new RegExp(x.podokreg, "i").test(sciezka)));
  p.nagrody = nag.length ? nag.map((x) => `${x.nazwa}${x.medale ? " + medale" : ""}${x.voucher ? ` + voucher ${zl(x.voucher)}` : ""}${x.pucharZaAwans ? " + puchar za awans" : ""}${x.kiedy ? ` (${x.kiedy})` : ""}.`)
    : [`Tytuł mistrza ${SZCZ_DOP[sz]}${podokreg ? ` (${podokreg})` : ""} — dekoracja na ostatnim meczu sezonu, z udziałem przedstawiciela związku.`]; // nz.uwagi = notatki badawcze, nie do UI
  return p;
}

/** Przepisy ligi na poziomie `poziom` ścieżki gracza (UI: tabela ligi). */
export function przepisyLigi(s: StanGry, poziom: number): PrzepisyLigi {
  const ligi = s.ligi.map((l) => l.nazwa);
  return naturalnePrzepisy(przepisyNaSciezce(ligi, s.sciezka ?? "", poziom, s.ligi[poziom - 1]?.kluby.length));
}

/** Wersja dla gracza: te same zasady opisane naturalnie, bez numerów uchwał/artykułów (źródła zostają w `zrodla` — UI ich nie pokazuje). */
export function naturalnePrzepisy(p: PrzepisyLigi): PrzepisyLigi {
  const n = (x: string) => naturalnie(x);
  const e = (x: EtapBarazu): EtapBarazu => ({ ...x, etap: n(x.etap), uczestnicy: n(x.uczestnicy), gospodarz: n(x.gospodarz), remis: n(x.remis) });
  return { ...p, organizator: n(p.organizator), liczebnosc: n(p.liczebnosc), awans: p.awans.map(n), spadek: p.spadek.map(n),
    baraze: { oAwans: p.baraze.oAwans.map(e), oUtrzymanie: p.baraze.oUtrzymanie.map(e) }, kryteria: p.kryteria.map(n),
    inne: Object.fromEntries(Object.entries(p.inne).map(([k, v]) => [k, n(v)])) as PrzepisyLigi["inne"], nagrody: p.nagrody.map(n) };
}

/** Krótki opis zasad ligi do UI (jeden akapit + źródło). */
export function opisZasadLigi(s: StanGry, poziom: number): { tekst: string; zrodlo: string } {
  const p = przepisyLigi(s, poziom);
  const zr = p.zrodla[0];
  return { tekst: [...p.awans, ...p.spadek].join(" "), /* tylko dla skryptów — nie wyświetlać w grze */ zrodlo: zr ? `${zr.dokument}${zr.paragraf ? `, ${zr.paragraf}` : ""}` : "" };
}
