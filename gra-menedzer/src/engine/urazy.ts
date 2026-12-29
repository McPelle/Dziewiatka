// KONTUZJE W DNIACH — realne typy urazów i czasy przerwy, etapy powrotu (leczenie → indywidualny trening → pełny trening),
// ryzyko nawrotu tuż po powrocie, wpływ fizjoterapeuty/sztabu medycznego, bazy treningowej i naturalnej sprawności.
//
// Kalendarz gry jest dzienny (dzien.ts), więc uraz trzyma DATĘ (numer dnia, extranet.nrDnia) powrotu: `z.uraz.do`.
// Pole `z.kontuzja` (kolejki) zostaje jako wskaźnik niedostępności dla całej reszty silnika — jest SYNCHRONIZOWANE
// z datą (≈ tygodnie do powrotu, min. 1), a zeruje się dokładnie w dniu powrotu. Stare zapisy (i drobne urazy
// zadawane w innych modułach w kolejkach) przechodzą na dni przy najbliższej synchronizacji (kolejki × 7 dni).
import { dataGry, dataZNr, nrDnia } from "./extranet";
import { los, szansa, wybierzWazone } from "./losuj";
import { poziomSztabu } from "./sztab";
import type { StanGry, Zawodnik } from "./types";
import { detale, IDX } from "./umiejetnosci";
import { imieINazwisko } from "./odmiana";
import { dniUrazu, wagaCiezkiegoUrazu } from "./trudnosc/haki";
import { sladUrazu } from "./historiaOsob";
import { przyNowejGrze } from "./resetModulow";

export interface Uraz {
  typ: string;    // nazwa urazu
  od: number;     // dzień urazu (nrDnia)
  do: number;     // dzień pełnej gotowości do gry
  indyw?: number; // od tego dnia trening indywidualny
  pelny?: number; // od tego dnia pełny trening z drużyną
  ciezki?: boolean;
  decyzja?: "pelna" | "szybka" | "operacja" | "zachowawcza"; spec?: boolean; // P56: decyzja o rehabilitacji, konsultacja u specjalisty
  mech?: string;  // P55 (2.1.20): mechanizm urazu (zderzenie głową, wślizg, sprint, zmęczenie, przeciążenie)
  kol?: number;   // ostatnio zsynchronizowana wartość z.kontuzja (zmiany z innych modułów przesuwają datę powrotu o 7 dni/kolejkę)
}

interface TypUrazu { typ: string; dni: [number, number]; waga: number; ciezki?: boolean; lekki?: boolean; tylkoSztuczna?: boolean }
/** Typy urazów z realnymi przerwami (dni). Wagi ≈ częstość w piłce (urazy mięśniowe i stawu skokowego najczęstsze). */
export const TYPY_URAZOW: TypUrazu[] = [
  { typ: "stłuczenie", dni: [3, 7], waga: 22, lekki: true },
  { typ: "otarcie skóry od sztucznej murawy (zakażenie rany)", dni: [2, 5], waga: 6, lekki: true, tylkoSztuczna: true },
  { typ: "skurcz / przeciążenie mięśnia", dni: [3, 9], waga: 14, lekki: true },
  { typ: "naciągnięcie mięśnia", dni: [7, 21], waga: 14, lekki: true },
  { typ: "uraz pachwiny", dni: [10, 35], waga: 6 },
  { typ: "skręcenie stawu skokowego", dni: [7, 42], waga: 12 },
  { typ: "naderwanie mięśnia dwugłowego uda", dni: [14, 42], waga: 10 },
  { typ: "zapalenie ścięgna", dni: [10, 28], waga: 4 },
  { typ: "wstrząśnienie mózgu", dni: [7, 14], waga: 2 },
  { typ: "naderwanie więzadła pobocznego kolana", dni: [21, 56], waga: 5 },
  { typ: "uszkodzenie łąkotki", dni: [28, 84], waga: 3, ciezki: true },
  { typ: "złamanie kości (śródstopie / obojczyk)", dni: [42, 84], waga: 2.5, ciezki: true },
  { typ: "zerwanie więzadła krzyżowego przedniego", dni: [180, 270], waga: 1.2, ciezki: true },
  { typ: "zerwanie ścięgna Achillesa", dni: [180, 300], waga: 0.6, ciezki: true },
];

/** Numer dzisiejszego dnia gry. Kalendarz okresu przygotowawczego i kolejek — bierzemy późniejszy (symulacja bez
 *  kalendarza dziennego, np. skrypty testowe, też przesuwa czas o tydzień na kolejkę). */
let memo: { k: string; v: number } | null = null;
przyNowejGrze(() => { memo = null; }); // łatka 1.19 (pkt 21): bez pamięci poprzedniej gry (klucz bez ziarna świata)
export function dzisiaj(s: StanGry): number {
  const k = `${s.sezon}|${s.kolejka}|${s.dzien ?? 0}|${s.okres ? `${s.okres.start}+${s.okres.dzien}` : ""}|${s.koniecSezonu ? 1 : 0}|${s.niedzielaPo ?? ""}|${s.mojKlub}`;
  if (memo?.k === k) return memo.v;
  const a = nrDnia(dataGry(s));
  const b = s.okres ? nrDnia(dataGry({ ...s, okres: undefined })) : a;
  memo = { k, v: Math.max(a, b) };
  return memo.v;
}

// P53 (2.1.18 / 2.1.20): obciążenia → rodzaj urazu. Skoki obciążeń (ACWR) wiążą się z urazami bezkontaktowymi tkanek miękkich
// (Gabbett T.J., „The training–injury prevention paradox”, Br J Sports Med 2016;50:273–280: strefa 0,8–1,3, ryzyko > 1,5).
// Mnożnik = ten sam, którym obciążenia podnoszą ryzyko urazu na treningu (generatorTreningu/obciazenia: ryzykoObciazen —
// rejestruje się sam, bez cyklu importów); działa w każdym losowaniu urazu (mecz symulowany, na żywo, trening), obie kariery.
let wplywObciazen: ((s: StanGry, z: Zawodnik) => number) | null = null;
export function ustawWplywObciazen(f: ((s: StanGry, z: Zawodnik) => number) | null) { wplywObciazen = f; }
/** Urazy bezkontaktowe tkanek miękkich (mięśnie, ścięgna, pachwina) — na nie działa przeciążenie. */
export const URAZ_PRZECIAZENIOWY = /mięśnia|pachwiny|ścięgna|dwugłowego|Achillesa/;
export const mnoznikPrzeciazenia = (s: StanGry, z: Zawodnik) => Math.max(1, wplywObciazen?.(s, z) ?? 1);

// P55 (2.1.20): rodzaj urazu zależy od mechanizmu — gra głową (zderzenia głową), odbiór (wślizgi → staw skokowy, kolano),
// szybkość (sprinty → mięśnie dwugłowe, Achilles), zmęczenie (kondycja < 75 — ten sam próg i spadek 1,2%/pkt co ocena na mecz
// w mecz.ts: ocenaNaMecz) i przeciążenie (P53). Waga typu × (0,5 + umiejętność/100) — przy przeciętnej umiejętności (50)
// bez zmian, więc łączna częstość urazów się nie zmienia, tylko ich rodzaj. Źródła jakościowe (README): UEFA Elite Club Injury
// Study — Ekstrand J., Hägglund M., Waldén M., Br J Sports Med 2011;45:553–558 (urazy mięśniowe ~1/3, najczęściej mięśnie
// dwugłowe uda; więcej urazów pod koniec połów meczu — zmęczenie). Pogoda w meczu: luka (wymaga haka w mecz.ts).
const MECHANIZMY: { mech: string; re: RegExp; um: "glow" | "odb" | "szyb" }[] = [
  { mech: "zderzenie głową", re: /wstrząśnienie/, um: "glow" },
  { mech: "wślizg / starcie", re: /stawu skokowego|więzadła|łąkotki/, um: "odb" },
  { mech: "sprint", re: /dwugłowego|naciągnięcie|Achillesa/, um: "szyb" },
];
// P55: mechanizm z losowania urazu → nadajUraz TEGO SAMEGO dnia. 2.1.23 (sesja 2): wpis z dniem losowania — uraz nadany innego
// dnia (np. okres przygotowawczy AI: losowanie w obozie, nadanie przy starcie rundy) nie dostaje mechanizmu z pamięci modułu,
// bo po wczytaniu zapisu tej pamięci już nie ma (gra z zapisem ≠ gra bez przerwy); wpisy z innych dni usuwane przy losowaniu.
const ostatniMech = new Map<string, { dzien: string; mech: string }>();
/** Dzień gry (zmienia się każdego dnia, także w okresie przygotowawczym — tam dzisiaj() stoi na dniu startu rundy). */
const dzienGry = (s: StanGry) => `${s.sezon}|${s.kolejka}|${s.dzien ?? 0}|${s.okres ? `${s.okres.start}+${s.okres.dzien}` : ""}|${s.koniecSezonu ? 1 : 0}${s.niedzielaPo ? "|nd" : ""}`;
przyNowejGrze(() => ostatniMech.clear());
const mnZmeczenia = (z: Zawodnik) => (z.kondycja < 75 ? 1 + (75 - z.kondycja) * 0.012 : 1);

/** Losuje typ i długość urazu (dni) — ciężkość, podatność, wiek, naturalna sprawność; sztab medyczny i baza skracają (klub gracza). */
/** 2.1.21 (sesja 2): wpływ aury i stanu boiska na CZĘSTOŚĆ urazów w meczu — ta sama formuła co w zagrajMecz (mecz.ts:
 *  `kontuzjaMn` = pogoda < 1 → 1 + (1 − pogoda)·2,2; boisko → 1 + (boisko − 1)·0,6), teraz również w meczu na żywo
 *  (kariery grane = symulowane). Przy normalnej aurze i boisku = 1 (kalibracja bez zmian). */
export function mnoznikUrazuWarunkow(pogodaGole = 1, boisko = 1): number {
  return (pogodaGole < 1 ? 1 + (1 - pogodaGole) * 2.2 : 1) * (1 + (boisko - 1) * 0.6);
}

export function losujUraz(s: StanGry, z: Zawodnik, o: { ciezki?: boolean; lekki?: boolean; murawa?: "podgrzewana" | "naturalna" | "sztuczna" } = {}): { typ: string; dni: number; ciezki: boolean } {
  const pula = TYPY_URAZOW.filter((t) => (o.ciezki ? t.ciezki || t.dni[1] >= 42 : o.lekki ? t.lekki : true) && (!t.tylkoSztuczna || o.murawa === "sztuczna"));
  const pod = z.podatnosc ?? 1;
  // R161: sztuczna murawa — więcej skręceń stawu skokowego i urazów kolan (większa przyczepność korków), otarcia skóry
  const sztuczna = (x: TypUrazu) => (o.murawa !== "sztuczna" ? 1 : /stawu skokowego|kolana|krzyżowego/.test(x.typ) ? 1.5 : 1);
  const moj = z.klubId === s.mojKlub;
  const prz = mnoznikPrzeciazenia(s, z); // P53: przeciążenie → więcej urazów mięśniowych i ścięgien
  const d = detale(z);
  const mech = (x: TypUrazu) => { const m = MECHANIZMY.find((q) => q.re.test(x.typ)); return m ? 0.5 + d[IDX[m.um]] / 100 : 1; };
  const zm = mnZmeczenia(z);
  const t = wybierzWazone(pula, (x) => x.waga * (x.ciezki ? Math.min(1.8, pod) * (moj ? wagaCiezkiegoUrazu(s) : 1) : 1) * sztuczna(x) * (URAZ_PRZECIAZENIOWY.test(x.typ) ? prz * zm : 1) * mech(x));
  const dz = dzienGry(s); for (const [k, v] of ostatniMech) if (v.dzien !== dz) ostatniMech.delete(k);
  ostatniMech.set(z.id, { dzien: dz, mech: MECHANIZMY.find((q) => q.re.test(t.typ))?.mech ?? (URAZ_PRZECIAZENIOWY.test(t.typ) ? (zm > 1 ? "zmęczenie" : prz > 1 ? "przeciążenie" : "bez kontaktu") : o.murawa === "sztuczna" && t.tylkoSztuczna ? "sztuczna murawa" : "starcie") }); // trudnosc: ciężkie urazy rzadziej na Łatwym
  let dni = los(t.dni[0], t.dni[1]);
  const spraw = detale(z)[IDX.spraw];
  dni *= (1.15 - spraw / 330) * (z.wiek >= 31 ? 1.1 : 1) * (pod >= 1.2 ? 1.1 : 1);
  if (z.klubId === s.mojKlub) {
    const fizjo = poziomSztabu(s, "fizjo");
    const baza = s.kluby[s.mojKlub]?.obiekty?.baza ?? 0;
    dni *= 1 - fizjo * 0.045 - baza * 0.015;
    dni = dniUrazu(s, dni); // trudnosc (#1159): krótsze przerwy na Łatwym, dłuższe na trudniejszych
  }
  return { typ: t.typ, dni: Math.max(2, Math.round(dni)), ciezki: !!t.ciezki };
}

/** Nadaje zawodnikowi uraz na `dni` dni (z etapami powrotu). Ustawia też `z.kontuzja` (≈ tygodnie, min. 1). */
export function nadajUraz(s: StanGry, z: Zawodnik, typ: string, dni: number, ciezki = dni >= 42): void {
  const od = dzisiaj(s);
  const u: Uraz = { typ, od, do: od + dni, ciezki };
  const mech = ostatniMech.get(z.id); if (mech) { if (mech.dzien === dzienGry(s)) u.mech = mech.mech; ostatniMech.delete(z.id); } // P55: mechanizm z losowania urazu (tego samego dnia)
  z.skrotRehab = 0; // P56: nowy uraz — nowa decyzja o rehabilitacji
  if (dni >= 10) { u.indyw = od + Math.round(dni * 0.6); u.pelny = od + Math.round(dni * 0.85); }
  z.kontuzja = Math.max(1, Math.ceil(dni / 7));
  u.kol = z.kontuzja;
  z.uraz = u;
  sladUrazu(s, z, typ, u.od); // 2.0.0: trwały ślad (złamany nos, blizna) — deterministycznie z DNA, wspólny generator starzenia
}

/** Synchronizacja urazów z kalendarzem (codziennie i co kolejkę): powrót w dniu `do`, stare/obce urazy w kolejkach → dni.
 *  Zwraca komunikaty o powrotach zawodników klubu gracza. */
export function synchronizujUrazy(s: StanGry): string[] {
  const dzis = dzisiaj(s);
  const msg: string[] = [];
  for (const z of Object.values(s.zawodnicy)) {
    if (!z) continue;
    if (!z.uraz) {
      if (z.kontuzja > 0 && z.kontuzja < 90) { // uraz w kolejkach (stary zapis / inny moduł) → dni
        const dni = Math.max(2, Math.round(z.kontuzja * 7 - los(0, 3)));
        z.uraz = { typ: "uraz", od: dzis, do: dzis + dni, kol: z.kontuzja, ...(dni >= 10 ? { indyw: dzis + Math.round(dni * 0.6), pelny: dzis + Math.round(dni * 0.85) } : {}) };
      }
      continue;
    }
    if (z.uraz.kol != null && z.kontuzja !== z.uraz.kol) { // inny moduł skrócił (rehabilitacja) albo wydłużył uraz — w kolejkach
      if (z.kontuzja >= 90) { z.uraz = undefined; continue; } // koniec kariery
      z.uraz.do += (z.kontuzja - z.uraz.kol) * 7;
    }
    const zost = z.uraz.do - dzis;
    if (zost <= 0) {
      const byl = z.uraz;
      z.uraz = undefined; z.kontuzja = 0;
      z.powrotPoUrazie = dzis; // okno ryzyka nawrotu (3 tygodnie)
      z.forma = Math.max(-5, z.forma - (byl.ciezki ? 2.5 : 1)); z.kondycja = Math.min(z.kondycja, byl.ciezki ? 60 : 75); // brak rytmu meczowego
      if (z.klubId === s.mojKlub) msg.push(`💪 ${imieINazwisko(z)} wraca po urazie (${byl.typ}) — ${byl.ciezki ? "długa przerwa, potrzebuje minut, by złapać rytm" : "gotowy do gry"}.`);
    } else { z.kontuzja = Math.max(1, Math.ceil(zost / 7)); z.uraz.kol = z.kontuzja; }
  }
  return msg;
}

/** Mnożnik ryzyka urazu (nawrót): przez 21 dni po powrocie ryzyko wyższe — fizjoterapeuta je zmniejsza. */
export function ryzykoNawrotu(s: StanGry, z: Zawodnik): number {
  if (!z.powrotPoUrazie) return 1;
  return ryzykoNawrotuWDniu(s, z, dzisiaj(s) - z.powrotPoUrazie);
}
/** Ten sam mnożnik w dniu `ile` okna po powrocie (0 = dzień powrotu; G2-D: wykres ryzyka nawrotu w szatni). */
export function ryzykoNawrotuWDniu(s: StanGry, z: Zawodnik, ile: number): number {
  if (ile > 21 || ile < 0) return 1;
  const fizjo = z.klubId === s.mojKlub ? poziomSztabu(s, "fizjo") : 2;
  return 1 + (1.2 - fizjo * 0.15) * (1 - ile / 21) * (1 + (z.skrotRehab ?? 0) / 21); // P56: skrócona rehabilitacja — wyższe ryzyko w tym samym oknie
}

/** Etap powrotu po urazie (do UI). */
export function etapUrazu(s: StanGry, z: Zawodnik): { etap: "leczenie" | "trening indywidualny" | "pełny trening"; dni: number; data: string } | null {
  const u = z.uraz; if (!u) return null;
  const dzis = dzisiaj(s);
  const etap = u.pelny != null && dzis >= u.pelny ? "pełny trening" : u.indyw != null && dzis >= u.indyw ? "trening indywidualny" : "leczenie";
  return { etap, dni: Math.max(0, u.do - dzis), data: dataZNr(u.do) };
}
/** „wróci za ok. N dni (DD.MM.RRRR)” */
export function opisPowrotu(s: StanGry, z: Zawodnik): string {
  const e = etapUrazu(s, z);
  if (!e) return z.kontuzja > 0 ? `${z.kontuzja} kol.` : "zdrowy";
  return `${z.uraz!.typ}${z.uraz!.mech ? ` (${z.uraz!.mech})` : ""} — ${e.dni <= 0 ? "wraca dziś" : `wróci za ok. ${e.dni} ${e.dni === 1 ? "dzień" : "dni"} (${e.data})`} · etap: ${e.etap}`;
}
/** Szansa (rzadko), że lekki uraz przedłuży się przy pośpiechu — wołane, gdy zawodnik gra krótko po powrocie. */
export function czyNawrot(s: StanGry, z: Zawodnik): boolean { return szansa(0.02 * (ryzykoNawrotu(s, z) - 1)); }
