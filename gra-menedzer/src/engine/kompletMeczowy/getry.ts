// Komplet meczowy — nogi zawodnika: getry (zrolowane / do kolana / nad kolano), taśma, nagolenniki i buty. Deterministycznie
// z DNA osoby (ten sam zwyczaj w każdej scenie i w każdym meczu) + warunki meczu (mróz, deszcz, nawierzchnia).
//
// Realia (źródła w zrodla.ts): nagolenniki OBOWIĄZKOWE i zakryte getrem (IFAB 4.2); taśma na getrze w kolorze getra albo
// przezroczysta (IFAB 4.2, UEFA 42.01d); getry bez stopy + skarpeta antypoślizgowa (generatorUbioru); 2.1.11: także przy getrze
// zrolowanym ochraniacz jest cały pod dzianiną (nic nie wystaje, jeden pas podtrzymujący na dole); getry naciągnięte nad kolano
// to zwyczaj części zawodników (i wielu bramkarzy). Korki: FG na suchej trawie, SG (wkręty) w deszczu i na błocie, AG/TF na
// sztucznej murawie (orliki, boiska ze sztuczną trawą w niższych ligach). Kolory butów z kolekcji producentów (neon, biel,
// czerń…); w niższych ligach częściej czarne/klasyczne.
import { profilWygladu } from "../dna";
import { butyKompletu, akcesoriaZawodnika, markaUmowyButow } from "../generatorKorkow";
import { MARKI } from "../generatorKorkow/marki";
import { ochraniaczeZawodnika, type Ochraniacze } from "./ochraniacze";
import { wyborSprzetu, KOLORY_OPASKI_WLOSOW } from "../wygladOsoby"; // P21: wybory gracza z zakładki „Sprzęt” (getry, podtrzymanie ochraniaczy)
export * from "./ochraniacze";

export type WariantGetrow = "zrolowane" | "doKolana" | "nadKolano";
/** 2.1.11: wysokości górnej krawędzi getra (m modelu 3D; kolano — staw 0,544, rzepka ≈ 0,52–0,60, dół spodenek od 0,638): siatka getra
 *  kończy się na 0,506 — wyżej kolor getra rysuje skóra (bielizna3d) / rękaw getra (wyglad3d2110). nadKolano: od tej wysokości +0–8 mm. */
export const WYSOKOSC_GETRA = { siatka: 0.506, doKolana: 0.53, nadKolano: 0.6, zrolowaneOd: 0.34, zrolowaneDo: 0.42 } as const; // 2.2.0: opuszczone wyraźnie niżej niż „do kolana” (brzeg 0,48 m; dawniej 0,36–0,47 — różnica bywała 1 cm) // 2.3.0: nad kolano 0,600–0,608 m — nad rzepką i ≥ 3 cm pod dłuższymi spodenkami (brzeg od 0,638 m, krojStroju)
export type Korki = "FG" | "SG" | "AG" | "MG" | "TF" | "IC";
export interface NogiZawodnika {
  getry: { wariant: WariantGetrow; /** wysokość górnej krawędzi getra w metrach modelu 3D (kolano ≈ 0,50) */ gora: number };
  /** taśma na getrach pod kolanem (IFAB 4.2: kolor części getra, którą zakrywa) — zgodność wstecz: to samo co `opaski.kolano` rodzaju „tasma” */ tasma: { kolor: string; miejsce: "podKolanem" | "kostka" } | null;
  /** 1.6.3: opaski podtrzymujące ochraniacz (sock tie) albo owinięta taśma — zawsze w kolorze getra w tym miejscu (Przepis 4).
   *  P20c: JEDEN pas na nogę, tylko na dole (opaska na rzep ~65% / taśma ~35%, DNA); pod kolanem nic. */
  opaski: { kostka: OpaskaGetra; kolano: OpaskaGetra | null };
  /** P20: marka opasek na ochraniacze (i paska ochraniacza) — osobisty dostawca sprzętu z DNA, stała dla zawodnika (markaOpasek) */
  markaOpasek?: string;
  /** ochraniacze (obowiązkowe — IFAB 4.2, PZPN unifikacja od Skrzata do Juniora): nawyk z ochraniacze.ts + jak wystają spod
   *  zrolowanego getra (wystajeCm > 0 — przepis każe je zakryć; sędzia zwraca uwagę) */
  nagolenniki: Ochraniacze & { rodzaj: "standard" | "zKostka"; /** widoczne nad zrolowanym getrem */ widoczne: boolean; wystajeCm: number };
  /** getry cięte nad kostką + skarpeta antypoślizgowa (grip socks) albo klasyczne getry ze stopą — nawyk z DNA (łatka 1.4) */ skarpety: SkarpetyZawodnika;
  buty: { kolor: string; akcent: string; korki: Korki; opis: string;
    /** generatorKorkow (#1156): marka, model, podeszwa FG/SG/AG/TF/MG/IC, wygląd 3D (znak marki, wzór, krój), dopasowanie do boiska */
    marka?: string; model?: string; podeszwa?: import("../generatorKorkow").Podeszwa; wzor?: import("../generatorKorkow").WzorButa3d; dopasowanie?: import("../generatorKorkow").Dopasowanie; drugaPara?: import("../generatorKorkow").Podeszwa | null };
}
/** Opaska/taśma na getrze: `y` — dolna krawędź (m modelu 3D, jak `getry.gora`), szerokość w cm, `zwoje` taśmy, `koniec` — kąt zakładki (rad). */
export interface OpaskaGetra { rodzaj: "opaska" | "tasma"; kolor: string; y: number; szerCm: number; zwoje: number; koniec: number;
  /** P20: logo producenta na opasce (tylko rodzaj „opaska”; taśma — gładka, bez napisów) */ marka?: string | null;
  /** P20: opaska zapinana na rzep (zakładka z tyłu łydki) */ rzep?: boolean }

// ——— P20: opaski na ochraniacze (sock stays) i taśma — marka i reguła koloru ———
// Przepis 4 Przepisów Gry (IFAB; PZPN — tłumaczenie, UEFA — przepisy sprzętowe): taśma lub inny materiał nałożony na zewnątrz
// getrów musi mieć KOLOR TEJ CZĘŚCI GETRA, na którą jest nałożony (albo być przezroczysty). Dlatego opaska i taśma pod kolanem
// biorą kolor góry getra, a nad kostką — kolor dołu getra (getry dwukolorowe); generator nie zna innego koloru opaski.
// Oznaczenia: na sprzęcie dopuszczalne jest wyłącznie logo producenta w rozsądnym rozmiarze — opaska ma tylko znak i nazwę
// marki (nadruk ok. 1–1,5 cm wysokości), taśma jest gładka. Marka: osobisty dostawca sprzętu zawodnika (DNA), wybierana spośród
// NASZYCH wymyślonych marek, które robią akcesoria piłkarskie (generatorKorkow/marki: marki o realnym udziale w zawodowej piłce —
// czterej giganci, marki średnie i giganci „strojowi”), losowana z wagą udziału: kilka dużych marek dominuje, więc w meczu jest
// zwykle kilka tekstur nadruku (jedna na markę, wspólna dla wszystkich postaci).
const OPASKI_ZRODLO = MARKI.filter((m) => m.segment !== "budzet" && m.segment !== "dzieciecy" && m.udzial[0] >= 2);
/** P20c: jedna szerokość opaski na rzep i jedna szerokość pasa taśmy — u każdego zawodnika ta sama. */
export const SZER_OPASKI_CM = 4.5, SZER_TASMY_CM = 5;
/** Marki, które robią opaski na ochraniacze (akcesoria piłkarskie) — wyłącznie fikcyjne marki gry. */
export const MARKI_OPASEK: string[] = OPASKI_ZRODLO.map((m) => m.nazwa);
const WAGI_OPASEK = OPASKI_ZRODLO.map((m) => m.udzial[0]), SUMA_OPASEK = WAGI_OPASEK.reduce((a, b) => a + b, 0);
/** Marka opasek zawodnika: stała z DNA/klucza osoby (ten sam wynik w każdym trybie, scenie i meczu), z wagą udziału marki. */
export function markaOpasek(id: string, dna?: number): string {
  let x = ((h32(`${dna ?? ""}:${id}:markaOpasek`) % 100000) / 100000) * SUMA_OPASEK;
  for (let i = 0; i < WAGI_OPASEK.length; i++) { x -= WAGI_OPASEK[i]; if (x < 0) return MARKI_OPASEK[i]; }
  return MARKI_OPASEK[MARKI_OPASEK.length - 1];
}
/** Kolor opaski/taśmy na getrze wg Przepisu 4: zawsze kolor części getra, na której leży (nad kostką — dół getra, pod kolanem
 *  i pod wałkiem zrolowanego getra — góra/korpus getra). Jedyne miejsce, w którym generator wybiera ten kolor. */
export function kolorOpaskiGetra(czesc: "gora" | "dol", getry: string, getryDol?: string): string { return czesc === "dol" ? getryDol ?? getry : getry; }
/** Kontrola Przepisu 4 dla nóg zawodnika (sędzia przy kontroli sprzętu, testery): opaski i taśma w kolorze części getra, na której
 *  leżą, taśma na skarpecie w kolorze dołu getra; nadruk na opasce tylko z marki gry (MARKI_OPASEK), taśma gładka. Lista uchybień
 *  (pusta = zgodnie z przepisem). */
export function uchybieniaPrzepisu4(n: NogiZawodnika, getry: string, getryDol?: string): string[] {
  const r: string[] = [], rowne = (a: string | null | undefined, b: string) => (a ?? "").toLowerCase() === b.toLowerCase();
  const sprawdz = (o: OpaskaGetra | null, czesc: "gora" | "dol", gdzie: string) => {
    if (!o) return;
    if (!rowne(o.kolor, kolorOpaskiGetra(czesc, getry, getryDol))) r.push(`${o.rodzaj === "opaska" ? "opaska" : "taśma"} ${gdzie} w innym kolorze niż getr (${o.kolor})`);
    if (o.rodzaj === "tasma" && o.marka) r.push(`taśma ${gdzie} z nadrukiem`);
    if (o.marka && !MARKI_OPASEK.includes(o.marka)) r.push(`opaska ${gdzie}: marka spoza gry (${o.marka})`);
  };
  sprawdz(n.opaski.kolano, "gora", "pod kolanem"); sprawdz(n.opaski.kostka, "dol", "nad kostką");
  if (n.tasma && !rowne(n.tasma.kolor, getry)) r.push(`taśma pod kolanem w innym kolorze niż getr (${n.tasma.kolor})`);
  if (n.skarpety.tasma && !rowne(n.skarpety.kolor, getryDol ?? getry)) r.push(`taśma na skarpecie w innym kolorze niż dół getra (${n.skarpety.kolor})`);
  return r;
}
// ——— P20b: ochraniacz i opaski — opaska/taśma ma realne zadanie: trzyma płytkę ochraniacza, żeby nie zjeżdżała ———
// Wysokości w metrach modelu 3D (poza spoczynkowa; kostka ≈ 0,1, kolano ≈ 0,5, obręb getra ciętego 0,19, góra getra 0,506).
/** Płytka ochraniacza pod getrem: od–do (m) i — przy zrolowanym getrze — pas wystający nad wałek. `prog` — górna krawędź
 *  zrolowanego getra w modelu (DNA postaci; domyślnie `getry.gora`), ≥ 1 — getr nie jest zrolowany. */
export function zakresOchraniacza(n: Pick<NogiZawodnika, "getry" | "nagolenniki">, prog?: number): { od: number; do: number; krawedz: [number, number] | null } {
  const p = prog ?? (n.getry.wariant === "zrolowane" ? n.getry.gora : 9);
  const h = (n.nagolenniki.wysokoscCm ?? 16) / 100; // płytka wg rozmiaru (model ≈ 1:1 w metrach)
  // 2.1.11 (zgłoszenie gracza + Przepis 4: ochraniacze ZAKRYTE getrem): przy zrolowanym getrze płytka jest CAŁA pod dzianiną —
  // górna krawędź 1,2 cm pod wałkiem, dół nie niżej niż DOL_PLYTKI_ZROLOWANEJ (nad jedynym pasem podtrzymującym); nic nie wystaje
  // nad wałek (dawniej płytka z paskiem/rękawem i nadrukiem wystawała 3–7,5 cm — wyglądała jak druga opaska pod kolanem)
  if (n.getry.wariant === "zrolowane" && p < 1) { const top = p - ODSTEP_POD_WALKIEM; return { od: Math.min(top - 0.06, Math.max(top - h, DOL_PLYTKI_ZROLOWANEJ)), do: top, krawedz: null }; }
  if (n.nagolenniki.rodzaj === "zKostka") return { od: 0.085, do: Math.max(0.36, 0.13 + h + 0.05, DOL_PLYTKI_ZROLOWANEJ + h), krawedz: null }; // 2.1.11: płytka nad pasem // osłona kostki + płytka
  // płytka kończy się ~6 cm pod kolanem; 2.1.11: bardzo długa płytka (≥ 19 cm) sięga wyżej (do 0,457), żeby jej dół leżał NAD jedynym
  // pasem podtrzymującym (pas nigdy nie wchodzi na płytkę)
  { const top = Math.max(0.445, DOL_PLYTKI_ZROLOWANEJ + h); return { od: top - h, do: top, krawedz: null }; }
}
/** 2.1.11: górna krawędź płytki pod wałkiem zrolowanego getra (m) i najniższy dół płytki przy zrolowanym getrze (nad pasem na dole:
 *  0,205 m — najniższy pas nad obrębem getra ciętego + najszerszy pas 5 cm − podparcie 3 mm). */
export const ODSTEP_POD_WALKIEM = 0.012, DOL_PLYTKI_ZROLOWANEJ = 0.252;
/** Wysokość brzegu płytki przykryta opaską od krawędzi (m): pas leży na brzegu płytki i dociska go do goleni. */
export const ZAKLADKA_OPASKI = 0.012;
/** P20c: pas na dole leży POD ochraniaczem (nad kostką) i podpiera go od dołu — górna krawędź pasa 3 mm nad dolnym brzegiem płytki. */
export const PODPARCIE_OPASKI = 0.003;
/** Dolne krawędzie opasek (m): pod kolanem — opaska/taśma na GÓRNYM brzegu płytki (górna krawędź pasa 12 mm pod krawędzią
 *  płytki — dociska płytkę do goleni, płytka nie zjeżdża), przy zrolowanym getrze tuż pod wałkiem; nad kostką — na DOLNYM
 *  brzegu płytki (osłona kostki: na dole płytki, nad stawem), nie niżej niż 1,5 cm nad obrębem getra ciętego.
 *  Jedyne miejsce, w którym liczone są wysokości opasek. */
export function pozycjeOpasek(n: Pick<NogiZawodnika, "getry" | "nagolenniki" | "opaski">, prog?: number): { kolano: number | null; kostka: number } {
  const p = prog ?? (n.getry.wariant === "zrolowane" ? n.getry.gora : 9);
  const z = zakresOchraniacza(n, p), h = (n.nagolenniki.wysokoscCm ?? 16) / 100, r3 = (x: number) => Math.round(x * 1000) / 1000;
  const zr = n.getry.wariant === "zrolowane" && p < 1;
  const dolPlytki = n.nagolenniki.rodzaj === "zKostka" && !zr ? z.do - h : z.od; // 2.1.11: pod zrolowanym getrem — dół płytki z zakresu (przycięty nad pasem)
  const k = n.opaski.kostka, sk = k.szerCm / 100, kostka = r3(Math.max(0.205, dolPlytki + PODPARCIE_OPASKI - sk)); // P20c: pas POD płytką — górna krawędź pasa podpiera dolny brzeg ochraniacza
  const o = n.opaski.kolano; if (!o) return { kolano: null, kostka };
  const s = o.szerCm / 100, gora = zr ? p - 0.016 : Math.min(n.getry.gora, WYSOKOSC_GETRA.siatka) - 0.028; // pas kończy się pod wałkiem / 2,8 cm pod brzegiem getra
  const y = Math.min(gora - s, Math.max(kostka + sk + 0.02, z.do - ZAKLADKA_OPASKI - s));
  return { kolano: y >= kostka + sk + 0.008 ? r3(y) : null, kostka }; // bardzo nisko zrolowany getr: płytkę trzyma jeden pas
}
export interface WarunkiNog { /** organizator rozgrywek (zasady koloru skarpet) — generatorUbioru.Organizator */ organizator?: string; temp: number; opad?: "deszcz" | "snieg" | null; /** nawierzchnia boiska meczu */ nawierzchnia?: "naturalna" | "sztuczna"; /** szczebel (1 = Ekstraklasa … 10 = klasa C) */ poziom?: number }

const h32 = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const u = (id: string, dna: number | undefined, cecha: string) => (h32(`${dna ?? ""}:${id}:${cecha}`) % 10000) / 10000;

/** Kolekcje butów (kolor główny, akcent) — realne trendy kolorystyczne, bez marek. */
const BUTY_KOLEKCJE: [string, string, string][] = [
  ["#111111", "#f4f4f4", "czarne"], ["#f4f4f4", "#111111", "białe"], ["#d4ff1e", "#111111", "neonowo-żółte"], ["#ff5a1f", "#111111", "pomarańczowe"],
  ["#ff3d8b", "#1b1b1b", "różowe"], ["#1e88e5", "#f4f4f4", "niebieskie"], ["#d81e2a", "#f4f4f4", "czerwone"], ["#c9a227", "#111111", "złote"],
  ["#b9bec4", "#1e88e5", "srebrne"], ["#14c8c0", "#111111", "turkusowe"], ["#6a2cd8", "#d4ff1e", "fioletowe"], ["#ffe600", "#111111", "żółte"],
];

/** Wariant getrów osoby: zrolowane — ten sam zwyczaj z DNA co w modelu 3D (dna.ts zwyczaje.getry, pilkarzModel), nad kolano —
 *  osobny zwyczaj (≈6% z pola, ≈18% bramkarzy, w mrozie częściej). Wysokość krawędzi spójna z siatką 3D. */
export function wariantGetrow(id: string, dna: number | undefined, w: Pick<WarunkiNog, "temp">, bramkarz = false, wiek?: number, wymus?: WariantGetrow): { wariant: WariantGetrow; gora: number } {
  if (wymus) return wymuszonyWariant(id, dna, wymus); // chip podglądu 360° („Getry: nad kolano / do kolana / opuszczone”)
  // dzieci (≤12): getry za duże „na wyrost” zsuwają się w trakcie meczu — częściej opuszczone (trener podciąga w przerwie)
  // P21: wybór gracza (kreator — zakładka „Sprzęt”) nadpisuje nawyk; wysokość krawędzi z tej samej osi co nawyk
  const wyb = wyborSprzetu(dna).getry;
  if (wyb) return wymuszonyWariant(id, dna, wyb);
  const zw = (dna != null ? profilWygladu(dna >>> 0, "zawodnik").zwyczaje.getry : u(id, dna, "getryZw") < 0.25 ? 1 : 0) || (wiek != null && wiek <= 12 && u(id, dna, "getryZsuw") < 0.15 ? 1 : 0);
  if (zw) return wymuszonyWariant(id, dna, "zrolowane");
  const pNad = (bramkarz ? 0.18 : 0.06) + (w.temp < 3 ? 0.08 : 0);
  if (u(id, dna, "nadKolano") < pNad) return wymuszonyWariant(id, dna, "nadKolano");
  return wymuszonyWariant(id, dna, "doKolana");
}

/** Wariant getrów wymuszony (wybór gracza w kreatorze, chip podglądu 360°): nad kolano — nad rzepką, do kolana — tuż pod rzepką,
 *  opuszczone — wałek na wysokości łydki z DNA (jak nawyk). Jedno źródło wysokości dla silnika i podglądu. */
export function wymuszonyWariant(id: string, dna: number | undefined, wariant: WariantGetrow): { wariant: WariantGetrow; gora: number } {
  // 2.1.11 (zgłoszenie gracza): trzy wyraźnie różne wysokości z jednego źródła (WYSOKOSC_GETRA) — nad kolano: nad rzepką, kilka cm
  // pod nogawką spodenek (współczesny krój, dół od 0,638 m); do kolana: tuż pod rzepką; zrolowane: wałek na łydce
  if (wariant === "nadKolano") return { wariant, gora: WYSOKOSC_GETRA.nadKolano + u(id, dna, "nadKolanoWys") * 0.008 };
  if (wariant === "zrolowane") return { wariant, gora: WYSOKOSC_GETRA.zrolowaneOd + u(id, dna, "getryWys") * (WYSOKOSC_GETRA.zrolowaneDo - WYSOKOSC_GETRA.zrolowaneOd) };
  return { wariant: "doKolana", gora: WYSOKOSC_GETRA.doKolana };
}

// ——— skarpety antypoślizgowe (grip socks) pod getrem ciętym nad kostką (łatka 1.4) ———
// Moda ostatnich sezonów: getr meczowy w barwach klubu obcięty nad kostką („cut socks”), pod nim krótka skarpeta antypoślizgowa
// z gumowymi kropkami na podeszwie (i pod piętą). Nawyk zawodnika z DNA — TA SAMA częstość na każdym szczeblu, od Ekstraklasy
// po klasę C (polecenie gracza). Kolor (IFAB Prawo 4, ust. 2: taśma lub materiał noszony na zewnątrz getra w kolorze tej części
// getra, którą zakrywa; UEFA Equipment Regulations art. 42.01c.ii: widoczne skarpety spodnie w kolorze odpowiadającej części
// getra): w UEFA/FIFA i rozgrywkach centralnych PZPN (Ekstraklasa–III liga, sędziowie z kontrolą sprzętu) skarpeta w kolorze
// dołu getra albo owinięta taśmą w tym kolorze; w ligach ZPN (IV liga i niżej) i sparingach — dowolność (najczęściej białe).
// Źródła (tylko w kodzie): theifab.com/laws/latest/the-players-equipment, thefa.com Law 4 2026/27, UEFA Equipment Regulations.
export type StylSkarpet = "ciete" | "klasyczne";
export interface SkarpetyZawodnika {
  styl: StylSkarpet;
  /** kolor WIDOCZNY nad butem (skarpeta albo taśma na niej); przy klasycznych — kolor getra */ kolor: string;
  /** kolor samej skarpety antypoślizgowej (ulubiony zawodnika) — pod taśmą może być inny niż widoczny */ wlasny: string;
  /** skarpeta owinięta taśmą w kolorze getra (przepis ligi, a zawodnik gra w swoich białych/czarnych) */ tasma: boolean;
  /** w tych rozgrywkach obowiązuje zgodność koloru z getrem */ przepisKoloru: boolean;
  opis: string;
  /** 2.1.14: marka skarpety antypoślizgowej — ZAWSZE marka butów z osobistej umowy zawodnika (nie producent strojów klubu) */ marka?: string;
}
export const SKARPETA_BIALA = "#f4f4f4", SKARPETA_CZARNA = "#141414";
/** Najniższy szczebel z kontrolą koloru skarpet jak w UEFA (1 Ekstraklasa … 4 III liga — rozgrywki centralne PZPN). */
export const SZCZEBEL_PRZEPISU_SKARPET = 4;
/** Czy w tych rozgrywkach widoczna skarpeta musi mieć kolor getra (UEFA/FIFA i szczeble centralne PZPN). */
export function przepisKoloruSkarpet(w: { organizator?: string; poziom?: number }): boolean {
  if (w.organizator === "UEFA" || w.organizator === "FIFA") return true;
  if (w.organizator === "ZPN" || w.organizator === "towarzyski") return false;
  return (w.poziom ?? 1) <= SZCZEBEL_PRZEPISU_SKARPET;
}
/** Udział zawodników z getrami ciętymi + skarpetami antypoślizgowymi (ten sam na każdym szczeblu). */
export function udzialCietychGetrow(bramkarz: boolean, wiek = 25): number { return (bramkarz ? 0.45 : 0.66) * (wiek >= 34 ? 0.7 : wiek <= 12 ? 0.35 : wiek <= 16 ? 0.8 : 1); } // dzieci: rodzice kupują komplet getr ze stopą
/** Nawyk skarpet zawodnika (stały z DNA): styl i ulubiony kolor skarpety antypoślizgowej. */
export function nawykSkarpet(o: { id: string; dna?: number; wiek?: number }, bramkarz = false): { styl: StylSkarpet; ulubiony: "biale" | "czarne" | "wKolorGetra" } {
  // łatka 1.6.2 (polecenie gracza): KAŻDY zawodnik gra w getrach bez stopy (rękaw getra, „cut socks”) + krótkie skarpety
  // antypoślizgowe — tak dziś gra prawie cała zawodowa piłka; dawny podział cięte/klasyczne (udzialCietychGetrow) został w API
  void bramkarz; const styl: StylSkarpet = "ciete";
  // 2.1.14: skarpety antypoślizgowe nosi ZAWSZE każdy zawodnik — kreator wybiera tylko kolor (bez wyboru: nawyk z DNA)
  const wyb = wyborSprzetu(o.dna).skarpetyKolor;
  if (wyb) return { styl, ulubiony: wyb === "biale" ? "biale" : wyb === "czarne" ? "czarne" : "wKolorGetra" };
  const x = u(o.id, o.dna, "kolorGrip");
  return { styl, ulubiony: x < 0.5 ? "biale" : x < 0.72 ? "czarne" : "wKolorGetra" };
}
/** Skarpety zawodnika na mecz: nawyk z DNA + przepis koloru rozgrywek. `getryDol` — kolor dolnej części getra. */
export function skarpetyZawodnika(o: { id: string; dna?: number; wiek?: number }, w: { organizator?: string; poziom?: number }, getryDol: string, bramkarz = false): SkarpetyZawodnika {
  const n = nawykSkarpet(o, bramkarz), przepis = przepisKoloruSkarpet(w);
  if (n.styl === "klasyczne") return { styl: "klasyczne", kolor: getryDol, wlasny: getryDol, tasma: false, przepisKoloru: true, opis: "klasyczne getry ze stopą" };
  const wlasny = n.ulubiony === "biale" ? SKARPETA_BIALA : n.ulubiony === "czarne" ? SKARPETA_CZARNA : getryDol;
  const nazwa = n.ulubiony === "biale" ? "białe" : n.ulubiony === "czarne" ? "czarne" : "w kolorze getrów";
  // IFAB Przepis 4 (PZPN, UEFA 42.01c): widoczna skarpeta w kolorze getra (części, którą przedłuża), a taśma/materiał na zewnątrz —
  // w kolorze tej części getra. Łatka 1.6.2: obowiązuje na KAŻDYM szczeblu (wcześniej ligi ZPN i sparingi — dowolny kolor, co
  // łamało przepis). Różnorodność zostaje tylko zgodna z przepisem: własne białe/czarne skarpety zawodnika pod taśmą w kolorze getra.
  void przepis;
  if (wlasny.toLowerCase() === getryDol.toLowerCase()) return { styl: "ciete", kolor: wlasny, wlasny, tasma: false, przepisKoloru: true, opis: `getry cięte nad kostką, skarpety antypoślizgowe ${nazwa}` };
  // przepis: klub daje skarpety antypoślizgowe w kolorze getrów (częściej) albo zawodnik zostaje przy swoich i kierownik owija je taśmą
  if (u(o.id, o.dna, "gripTasma") < 0.3 || wyborSprzetu(o.dna).skarpetyKolor) return { styl: "ciete", kolor: getryDol, wlasny, tasma: true, przepisKoloru: true, opis: `getry cięte nad kostką, ${nazwa} skarpety antypoślizgowe owinięte taśmą w kolorze getrów` };
  return { styl: "ciete", kolor: getryDol, wlasny: getryDol, tasma: false, przepisKoloru: true, opis: "getry cięte nad kostką, klubowe skarpety antypoślizgowe w kolorze getrów" };
}

/** Komplet „nóg” zawodnika na mecz. `getry` — kolor getrów kompletu (taśma w tym samym kolorze). */
export function nogiZawodnika(o: { id: string; dna?: number; wiek?: number; wzrost?: number }, w: WarunkiNog, getry: string, bramkarz = false, getryDol?: string, wymus?: WariantGetrow): NogiZawodnika {
  const g = wariantGetrow(o.id, o.dna, w, bramkarz, o.wiek, wymus);
  const och = ochraniaczeZawodnika({ id: o.id, dna: o.dna, wiek: o.wiek, wzrost: o.wzrost, poziom: w.poziom, bramkarz });
  // taśma: część zawodników podtrzymuje getr pod kolanem (częściej przy getrze do kolana i płytce wsuwanej bez paska — taśma trzyma ochraniacz) albo przy kostce
  // zrolowany getr: najczęściej owinięty taśmą tuż pod wałkiem (trzyma ochraniacz pod wałkiem — moda ostatnich sezonów)
  // P20c: jeden pas na dole — opaska na rzep (~65%) albo taśma (~35%); pod kolanem nic
  const marka = markaOpasek(o.id, o.dna);
  // ochraniacze: KAŻDY zawodnik (nawyk: model, rozmiar wg wzrostu, kolor, nadruk, klasa sprzętu); 2.1.11: zawsze CAŁE pod getrem
  // (Przepis 4) — także przy zrolowanym getrze (płytka pod wałkiem, zakresOchraniacza), nic nie wystaje
  const nag: NogiZawodnika["nagolenniki"] = { ...och, rodzaj: och.model === "zKostka" ? "zKostka" : "standard", widoczne: false, wystajeCm: 0 };
  // P20b: opaska/taśma PODTRZYMUJE ochraniacz — leży na jego krawędzi (pod kolanem: górna krawędź płytki, nad kostką: dolna),
  // wysokość liczona z płytki (pozycjeOpasek), nie na sztywno
  const opaska = (rodzaj: "opaska" | "tasma", czesc: "gora" | "dol", kl: string): OpaskaGetra => ({ rodzaj, kolor: kolorOpaskiGetra(czesc, getry, getryDol), marka: rodzaj === "opaska" ? marka : null, rzep: rodzaj === "opaska",
    y: 0,
    // P20c (zdjęcia gracza): JEDEN pas na nogę, tylko na dole — szeroka opaska na rzep (~4–5 cm) albo jeden szeroki pas taśmy (~5 cm)
    szerCm: rodzaj === "opaska" ? SZER_OPASKI_CM : SZER_TASMY_CM, // jedna szerokość dla wszystkich (polecenie gracza)
    zwoje: 1, koniec: Math.round((u(o.id, o.dna, kl + "k") * 2 - 1) * 314) / 100 });
  const xk = u(o.id, o.dna, "opaskaKostka");
  // P21: „Podtrzymanie ochraniaczy” z kreatora nadpisuje nawyk — zawsze DOKŁADNIE jeden pas na nodze (opaska albo taśma)
  const podtrz = wyborSprzetu(o.dna).podtrzymanie;
  const kostka = opaska(podtrz ?? (xk < 0.65 ? "opaska" : "tasma"), "dol", "ok"); // nad obrębem getra ciętego (0,19 m), na dolnej krawędzi płytki
  // P20c: pod kolanem nic — ochraniacz trzyma jeden pas na dole (opaska albo taśma), jak na zdjęciach gracza
  const kolano = null as OpaskaGetra | null;
  kostka.y = pozycjeOpasek({ getry: g, nagolenniki: nag, opaski: { kostka, kolano } }).kostka;
  const tasma = kolano?.rodzaj === "tasma" ? { kolor: getry, miejsce: "podKolanem" as const } : null;
  // buty: generatorKorkow (#1156) — marka, model, kolorystyka unikalna w drużynie (rejestr), podeszwa wg nawierzchni i pogody
  const bk = butyKompletu({ id: o.id, dna: o.dna, wiek: o.wiek, bramkarz }, { nawierzchnia: w.nawierzchnia ?? (w.poziom != null && w.poziom >= 5 ? "sztuczna" : "naturalna"), opad: w.opad ?? null, temp: w.temp, twardo: w.temp < -1, poziom: w.poziom });
  // 2.1.14: jedna osobista umowa na buty — skarpety antypoślizgowe w marce butów (zmiana butów = zmiana marki skarpet)
  return { getry: g, tasma, opaski: { kostka, kolano }, markaOpasek: marka, nagolenniki: nag, buty: bk, skarpety: { ...skarpetyZawodnika(o, w, getryDol ?? getry, bramkarz), marka: bk.marka } };
}

export const NAZWA_WARIANTU_GETROW: Record<WariantGetrow, string> = { zrolowane: "getry zrolowane w dół", doKolana: "getry do kolana", nadKolano: "getry naciągnięte nad kolano" };

/** 2.1.12: opis getrów i skarpet w profilu (Sprzęt) — najpierw wysokość getra z wyboru gracza (kreator, zakładka „Sprzęt”) albo
 *  z nawyku, potem styl skarpet. Wcześniej opis znał tylko styl („getry cięte nad kostką…”) i pomijał wybór „nad kolano”. */
export function opisGetrowISkarpet(o: { id: string; dna?: number; wiek?: number; bramkarz?: boolean; poziom?: number }): string {
  const g = wariantGetrow(o.id, o.dna, { temp: 15 }, !!o.bramkarz, o.wiek);
  const wybor = !!wyborSprzetu(o.dna).getry;
  const ns = nawykSkarpet({ id: o.id, dna: o.dna, wiek: o.wiek }, !!o.bramkarz), scisle = przepisKoloruSkarpet({ poziom: o.poziom ?? 8 });
  const wys = `${NAZWA_WARIANTU_GETROW[g.wariant]}${wybor ? " (Twój wybór)" : ""}`;
  return ns.styl === "klasyczne" ? `${wys}, klasyczne ze stopą`
    : `${wys}, przycięte nad kostką, pod nimi skarpety antypoślizgowe ${ns.ulubiony === "biale" ? "białe" : ns.ulubiony === "czarne" ? "czarne" : "w kolorze getrów"}${scisle && ns.ulubiony !== "wKolorGetra" ? " (w lidze: w kolorze getrów albo pod taśmą)" : ""}`;
}

/** 2.1.14: JEDNA osobista umowa na buty — opis dla karty sprzętu (Profil → Sprzęt), edytora wyglądu i kreatora (to samo źródło co
 *  mecz 3D i widok 360°: markaUmowyButow, nawykSkarpet, akcesoriaZawodnika). Buty, skarpety antypoślizgowe (zawsze), frotki
 *  i opaska na włosy — jedna marka. */
export interface UmowaButowOsoby { marka: string; skarpety: string; frotki: string | null; opaska: string | null; linie: string[] }
const nazwaKoloru = (k: string): string => KOLORY_OPASKI_WLOSOW.find((x) => x.kolor.toLowerCase() === k.toLowerCase())?.nazwa ?? (k.toLowerCase() === SKARPETA_BIALA ? "biała" : "w kolorze własnym");
export function umowaButowOsoby(o: { id: string; dna?: number; wiek?: number; bramkarz?: boolean; poziom?: number }): UmowaButowOsoby {
  const marka = markaUmowyButow(o);
  const ns = nawykSkarpet(o, !!o.bramkarz);
  const skarpety = `zawsze — ${ns.ulubiony === "biale" ? "białe" : ns.ulubiony === "czarne" ? "czarne" : "w kolorze getrów"}, logo ${marka}`;
  const ak = akcesoriaZawodnika({ id: o.id, dna: o.dna, wiek: o.wiek, bramkarz: o.bramkarz, poziom: o.poziom }, { sezon: 0 });
  const fr = ak.opaskaNadgarstek && ak.opaskaNadgarstek.rodzaj !== "tasma" ? ak.opaskaNadgarstek : null;
  const frotki = fr ? `${fr.reka === "obie" ? "oba nadgarstki" : fr.reka === "lewa" ? "lewy nadgarstek" : "prawy nadgarstek"}, ${nazwaKoloru(fr.kolor)}, logo ${fr.marka ?? marka}` : null;
  const opaska = ak.opaskaWlosy ? `${ak.opaskaWlosy.rodzaj === "gumka" ? "frotka" : "opaska"} ${nazwaKoloru(ak.opaskaWlosy.kolor)}, logo ${ak.opaskaWlosy.marka ?? marka}` : null;
  return { marka, skarpety, frotki, opaska, linie: [`Marka umowy: ${marka} — buty, skarpety antypoślizgowe, frotki i opaska na włosy`, `Skarpety antypoślizgowe: ${skarpety}`, `Frotki: ${frotki ?? "brak"}`, `Opaska na włosy: ${opaska ?? "brak"}`] };
}
