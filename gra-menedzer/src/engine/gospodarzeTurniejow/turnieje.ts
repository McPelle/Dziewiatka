// Definicje cykli turniejów: kto organizuje, które konfederacje mogą gościć, lata edycji, wymogi infrastruktury,
// wyprzedzenie decyzji, rotacja, wspólne kandydatury i zasada awansu gospodarza. Zasady federacji (opis — README):
// FIFA: MŚ — konfederacje gospodarzy dwóch poprzednich edycji wykluczone (statut FIFA, procedura 2030/2034); 48 drużyn —
// min. 14 stadionów ≥ 40 000, otwarcie i finał ≥ 80 000; decyzja Kongresu ok. 7 lat przed turniejem. UEFA: EURO (24 drużyny)
// — 10 stadionów ≥ 30 000, w tym ≥ 60 000 na finał; decyzja Komitetu Wykonawczego ok. 5 lat przed; współgospodarze —
// przy więcej niż dwóch gospodarzach awans z urzędu najwyżej dwóch (EURO 2028). Młodzież: decyzja 1–3 lata przed.
import type { Konf } from "../generatorSwiataReprezentacji/kraje";
import type { AutoAwans, KluczT, Organizator } from "./typy";

export interface DefCyklu {
  k: KluczT; nazwa: string; dop: string; org: Organizator;
  /** konfederacje gospodarzy (null — wszystkie) */
  konf: Konf[] | null;
  /** czy w danym roku jest edycja */
  rok: (r: number) => boolean;
  /** decyzja: [lata przed, „MM-DD”] */
  decyzja: [number, string];
  /** wymogi: n stadionów o pojemności ≥ min, największy ≥ duzy */
  n: number; min: number; duzy: number;
  maxGosp: number;
  /** konfederacje gospodarzy z tylu poprzednich edycji wykluczone (rotacja FIFA) */
  rotKonf?: number;
  /** kraje-gospodarze z tylu poprzednich edycji wykluczone */
  bezPowt: number;
  /** waga dużej federacji (siła/zamożność ↔ infrastruktura): 0 — młodzież (liczy się tylko „kolej” i obiekty) */
  wagaDuzych: number;
  auto: AutoAwans;
  /** jeden stadion (finały klubowe, Superpuchar) */
  jeden?: boolean;
  /** blok kolejnych edycji u jednego gospodarza (MŚ U-17: 5 lat) */
  blok?: number;
  /** tylko te kraje mogą gościć (Puchar Arabski FIFA — członkowie Związku Arabskich Federacji, UAFA) */
  tylko?: string[];
  /** grupy w kilku krajach (eliminacje CONCACAF U-17: gospodarz każdej grupy) */
  grupy?: number;
  /** szansa wspólnej kandydatury, gdy jeden kraj też spełnia wymogi */
  wspolna: number;
  /** pierwszy rok generowany (wcześniej — tylko znane) */
  od: number;
  wiadomosc: "zawsze" | "polska" | "nie";
}

/** Członkowie Związku Arabskich Federacji Piłkarskich (UAFA) — ta sama lista co REG.UAFA w generatorSwiataReprezentacji/katalog.ts. */
export const UAFA = ["ALG", "BHR", "COM", "DJI", "EGY", "IRQ", "JOR", "KUW", "LBN", "LBY", "MTN", "MAR", "OMA", "PLE", "QAT", "KSA", "SOM", "SDN", "SYR", "TUN", "UAE", "YEM"];
const co = (n: number, r0: number) => (r: number) => r >= r0 && (r - r0) % n === 0;
const D = (o: Partial<DefCyklu> & Pick<DefCyklu, "k" | "nazwa" | "dop" | "org" | "rok" | "decyzja" | "n" | "min">): DefCyklu =>
  ({ konf: null, duzy: 0, maxGosp: 2, bezPowt: 3, wagaDuzych: 0.3, auto: "wszyscy", wspolna: 0.15, od: 2027, wiadomosc: "polska", ...o });

export const CYKLE: DefCyklu[] = [
  // ——— FIFA / MKOl ———
  D({ k: "ms", nazwa: "Mistrzostwa Świata", dop: "Mistrzostw Świata", org: "FIFA", rok: co(4, 2026), decyzja: [7, "05-15"], n: 14, min: 40000, duzy: 80000, maxGosp: 3, rotKonf: 2, bezPowt: 6, wagaDuzych: 1, wspolna: 0.35, od: 2038, wiadomosc: "zawsze" }),
  D({ k: "msu20", nazwa: "MŚ U-20", dop: "MŚ U-20", org: "FIFA", rok: co(2, 2025), decyzja: [3, "04-28"], n: 4, min: 12000, duzy: 25000, bezPowt: 6, wagaDuzych: 0.2, wspolna: 0.25, od: 2031, wiadomosc: "zawsze" }),
  D({ k: "msu17", nazwa: "MŚ U-17", dop: "MŚ U-17", org: "FIFA", rok: (r) => r >= 2025, decyzja: [4, "03-14"], n: 6, min: 8000, duzy: 20000, maxGosp: 1, bezPowt: 1, wagaDuzych: 0.4, blok: 5, wspolna: 0, od: 2030, wiadomosc: "zawsze" }),
  D({ k: "msk", nazwa: "MŚ kobiet", dop: "MŚ kobiet", org: "FIFA", rok: co(4, 2027), decyzja: [8, "05-15"], n: 10, min: 25000, duzy: 60000, maxGosp: 4, rotKonf: 1, bezPowt: 5, wagaDuzych: 0.8, wspolna: 0.4, od: 2039 }),
  D({ k: "msu20k", nazwa: "MŚ U-20 kobiet", dop: "MŚ U-20 kobiet", org: "FIFA", rok: co(2, 2026), decyzja: [3, "12-15"], n: 4, min: 8000, duzy: 15000, bezPowt: 6, wagaDuzych: 0.1, od: 2028, wiadomosc: "polska" }),
  D({ k: "msu17k", nazwa: "MŚ U-17 kobiet", dop: "MŚ U-17 kobiet", org: "FIFA", rok: (r) => r >= 2025, decyzja: [4, "03-14"], n: 4, min: 8000, duzy: 15000, maxGosp: 1, bezPowt: 1, wagaDuzych: 0.2, blok: 5, wspolna: 0, od: 2030 }),
  D({ k: "kms", nazwa: "Klubowe Mistrzostwa Świata", dop: "Klubowych Mistrzostw Świata", org: "FIFA", rok: co(4, 2025), decyzja: [2, "12-10"], n: 10, min: 40000, duzy: 70000, maxGosp: 2, bezPowt: 2, wagaDuzych: 1, wspolna: 0.2, od: 2029, wiadomosc: "zawsze" }),
  D({ k: "kmsk", nazwa: "Klubowe Mistrzostwa Świata kobiet", dop: "Klubowych Mistrzostw Świata kobiet", org: "FIFA", rok: co(4, 2028), decyzja: [2, "12-10"], n: 4, min: 25000, duzy: 40000, bezPowt: 2, wagaDuzych: 0.8, od: 2032 }),
  // Puchar Arabski FIFA: od 2021 turniej FIFA dla członków UAFA; Katar gospodarzem 2021, 2025, 2029 i 2033 (decyzja FIFA) — dalej
  // generator wśród członków UAFA z obiektami (zawsze jeden gospodarz, jak dotąd), bez Kataru tuż po jego czterech edycjach.
  D({ k: "arab", nazwa: "Puchar Arabski FIFA", dop: "Pucharu Arabskiego FIFA", org: "FIFA", konf: ["AFC", "CAF"], tylko: UAFA, rok: co(4, 2021), decyzja: [4, "12-10"], n: 5, min: 25000, duzy: 45000, maxGosp: 1, bezPowt: 1, wagaDuzych: 0.7, wspolna: 0, od: 2037, wiadomosc: "nie" }),
  D({ k: "io", nazwa: "Igrzyska olimpijskie", dop: "igrzysk olimpijskich", org: "MKOl", rok: co(4, 2028), decyzja: [9, "07-21"], n: 6, min: 20000, duzy: 50000, maxGosp: 1, rotKonf: 1, bezPowt: 6, wagaDuzych: 1, wspolna: 0, od: 2036, wiadomosc: "zawsze" }),
  // ——— UEFA ———
  D({ k: "euro", nazwa: "EURO", dop: "EURO", org: "UEFA", konf: ["UEFA"], rok: co(4, 2028), decyzja: [5, "10-10"], n: 10, min: 30000, duzy: 60000, maxGosp: 4, bezPowt: 3, wagaDuzych: 1, wspolna: 0.35, od: 2036, wiadomosc: "zawsze" }),
  D({ k: "euk", nazwa: "EURO kobiet", dop: "EURO kobiet", org: "UEFA", konf: ["UEFA"], rok: co(4, 2025), decyzja: [4, "12-03"], n: 8, min: 15000, duzy: 40000, maxGosp: 2, bezPowt: 4, wagaDuzych: 0.6, od: 2033 }),
  D({ k: "meu21", nazwa: "ME U-21", dop: "ME U-21", org: "UEFA", konf: ["UEFA"], rok: co(2, 2025), decyzja: [3, "12-06"], n: 6, min: 10000, duzy: 25000, bezPowt: 5, wagaDuzych: 0.15, wspolna: 0.25, od: 2031, wiadomosc: "zawsze" }),
  D({ k: "meu19", nazwa: "ME U-19", dop: "ME U-19", org: "UEFA", konf: ["UEFA"], rok: (r) => r >= 2026, decyzja: [3, "12-03"], n: 2, min: 8000, duzy: 8000, maxGosp: 1, bezPowt: 8, wagaDuzych: -0.2, wspolna: 0, od: 2030 }),
  D({ k: "meu17", nazwa: "ME U-17", dop: "ME U-17", org: "UEFA", konf: ["UEFA"], rok: (r) => r >= 2026, decyzja: [3, "12-03"], n: 2, min: 8000, duzy: 8000, maxGosp: 1, bezPowt: 8, wagaDuzych: -0.3, wspolna: 0, od: 2030 }),
  D({ k: "meu19k", nazwa: "ME U-19 kobiet", dop: "ME U-19 kobiet", org: "UEFA", konf: ["UEFA"], rok: (r) => r >= 2026, decyzja: [3, "12-03"], n: 2, min: 8000, duzy: 8000, maxGosp: 1, bezPowt: 8, wagaDuzych: -0.2, wspolna: 0, od: 2030, wiadomosc: "polska" }),
  D({ k: "meu17k", nazwa: "ME U-17 kobiet", dop: "ME U-17 kobiet", org: "UEFA", konf: ["UEFA"], rok: (r) => r >= 2026, decyzja: [3, "12-03"], n: 2, min: 8000, duzy: 8000, maxGosp: 1, bezPowt: 8, wagaDuzych: -0.3, wspolna: 0, od: 2030, wiadomosc: "polska" }),
  D({ k: "spuefa", nazwa: "Superpuchar UEFA", dop: "Superpucharu UEFA", org: "UEFA", konf: ["UEFA"], rok: (r) => r >= 2026, decyzja: [2, "09-15"], n: 1, min: 12000, duzy: 12000, maxGosp: 1, bezPowt: 10, wagaDuzych: -0.5, jeden: true, wspolna: 0, od: 2029, wiadomosc: "polska" }),
  D({ k: "flm", nazwa: "Finał Ligi Mistrzów", dop: "finału Ligi Mistrzów", org: "UEFA", konf: ["UEFA"], rok: (r) => r >= 2027, decyzja: [2, "09-15"], n: 1, min: 60000, duzy: 60000, maxGosp: 1, bezPowt: 3, wagaDuzych: 0.6, jeden: true, wspolna: 0, od: 2030, wiadomosc: "polska" }),
  D({ k: "fle", nazwa: "Finał Ligi Europy", dop: "finału Ligi Europy", org: "UEFA", konf: ["UEFA"], rok: (r) => r >= 2027, decyzja: [2, "09-15"], n: 1, min: 40000, duzy: 40000, maxGosp: 1, bezPowt: 4, wagaDuzych: 0.1, jeden: true, wspolna: 0, od: 2030, wiadomosc: "polska" }),
  D({ k: "flk", nazwa: "Finał Ligi Konferencji", dop: "finału Ligi Konferencji", org: "UEFA", konf: ["UEFA"], rok: (r) => r >= 2027, decyzja: [2, "09-15"], n: 1, min: 25000, duzy: 25000, maxGosp: 1, bezPowt: 5, wagaDuzych: -0.3, jeden: true, wspolna: 0, od: 2030, wiadomosc: "polska" }),
  // ——— CONMEBOL ———
  D({ k: "copa", nazwa: "Copa América", dop: "Copa América", org: "CONMEBOL", konf: ["CONMEBOL"], rok: (r) => r === 2024 || r === 2028 || (r > 2028 && r % 4 === 0), decyzja: [3, "11-24"], n: 6, min: 25000, duzy: 40000, maxGosp: 3, bezPowt: 4, wagaDuzych: 0.4, wspolna: 0.2, od: 2032, wiadomosc: "zawsze" }),
  D({ k: "sudu20", nazwa: "Sudamericano Sub-20", dop: "Sudamericano Sub-20", org: "CONMEBOL", konf: ["CONMEBOL"], rok: co(2, 2027), decyzja: [1, "11-03"], n: 2, min: 10000, duzy: 20000, maxGosp: 1, bezPowt: 3, wagaDuzych: 0, wspolna: 0, od: 2029 }),
  D({ k: "sudu17", nazwa: "Sudamericano Sub-17", dop: "Sudamericano Sub-17", org: "CONMEBOL", konf: ["CONMEBOL"], rok: (r) => r >= 2027, decyzja: [1, "10-20"], n: 2, min: 8000, duzy: 15000, maxGosp: 1, bezPowt: 3, wagaDuzych: 0, wspolna: 0, od: 2027 }),
  D({ k: "preo", nazwa: "Preolímpico", dop: "Preolímpico", org: "CONMEBOL", konf: ["CONMEBOL"], rok: co(4, 2027), decyzja: [1, "08-01"], n: 2, min: 10000, duzy: 20000, maxGosp: 1, bezPowt: 3, wagaDuzych: 0, wspolna: 0, od: 2028 }),
  // ——— CAF ———
  D({ k: "pna", nazwa: "Puchar Narodów Afryki", dop: "Pucharu Narodów Afryki", org: "CAF", konf: ["CAF"], rok: (r) => r === 2025 || r === 2027 || r === 2028 || (r >= 2031 && r % 2 === 1), decyzja: [4, "02-15"], n: 6, min: 20000, duzy: 40000, maxGosp: 4, bezPowt: 4, wagaDuzych: 0.4, wspolna: 0.2, od: 2028, wiadomosc: "zawsze" }),
  D({ k: "pnau23", nazwa: "Puchar Narodów Afryki U-23", dop: "Pucharu Narodów Afryki U-23", org: "CAF", konf: ["CAF"], rok: co(4, 2027), decyzja: [2, "08-10"], n: 2, min: 15000, duzy: 20000, maxGosp: 1, bezPowt: 4, wagaDuzych: 0.1, wspolna: 0, od: 2031 }),
  D({ k: "pnau20", nazwa: "Puchar Narodów Afryki U-20", dop: "Pucharu Narodów Afryki U-20", org: "CAF", konf: ["CAF"], rok: co(2, 2027), decyzja: [1, "04-28"], n: 2, min: 10000, duzy: 20000, maxGosp: 1, bezPowt: 4, wagaDuzych: 0, wspolna: 0, od: 2029 }),
  D({ k: "pnau17", nazwa: "Puchar Narodów Afryki U-17", dop: "Pucharu Narodów Afryki U-17", org: "CAF", konf: ["CAF"], rok: (r) => r >= 2027, decyzja: [1, "06-01"], n: 2, min: 8000, duzy: 15000, maxGosp: 1, bezPowt: 3, wagaDuzych: 0, wspolna: 0, od: 2028 }),
  D({ k: "chan", nazwa: "Mistrzostwa Afryki Narodów (CHAN)", dop: "Mistrzostw Afryki Narodów (CHAN)", org: "CAF", konf: ["CAF"], rok: co(2, 2027), decyzja: [2, "06-01"], n: 4, min: 15000, duzy: 30000, maxGosp: 3, bezPowt: 4, wagaDuzych: 0.2, wspolna: 0.2, od: 2027, wiadomosc: "nie" }),
  // ——— AFC ———
  D({ k: "pa", nazwa: "Puchar Azji", dop: "Pucharu Azji", org: "AFC", konf: ["AFC"], rok: (r) => r === 2023 || r === 2027 || (r >= 2032 && r % 4 === 0), decyzja: [5, "02-01"], n: 8, min: 20000, duzy: 40000, maxGosp: 3, bezPowt: 4, wagaDuzych: 0.5, wspolna: 0.15, od: 2032, wiadomosc: "zawsze" }),
  D({ k: "pau23", nazwa: "Puchar Azji U-23", dop: "Pucharu Azji U-23", org: "AFC", konf: ["AFC"], rok: (r) => r === 2026 || co(4, 2028)(r), decyzja: [2, "07-30"], n: 3, min: 10000, duzy: 20000, maxGosp: 1, bezPowt: 4, wagaDuzych: 0.1, wspolna: 0, od: 2030 }),
  D({ k: "pau20", nazwa: "Puchar Azji U-20", dop: "Pucharu Azji U-20", org: "AFC", konf: ["AFC"], rok: co(2, 2025), decyzja: [2, "12-03"], n: 3, min: 10000, duzy: 15000, maxGosp: 1, bezPowt: 3, wagaDuzych: 0, wspolna: 0, od: 2029 }),
  D({ k: "pau17", nazwa: "Puchar Azji U-17", dop: "Pucharu Azji U-17", org: "AFC", konf: ["AFC"], rok: (r) => r >= 2026, decyzja: [2, "07-30"], n: 2, min: 8000, duzy: 15000, maxGosp: 1, bezPowt: 3, wagaDuzych: 0, wspolna: 0, od: 2028 }),
  // ——— CONCACAF ———
  D({ k: "gc", nazwa: "Złoty Puchar CONCACAF", dop: "Złotego Pucharu CONCACAF", org: "CONCACAF", konf: ["CONCACAF"], rok: co(2, 2025), decyzja: [1, "12-15"], n: 8, min: 25000, duzy: 60000, maxGosp: 2, bezPowt: 0, wagaDuzych: 1, wspolna: 0.45, od: 2027, wiadomosc: "nie" }),
  D({ k: "concu20", nazwa: "Mistrzostwa CONCACAF U-20", dop: "Mistrzostw CONCACAF U-20", org: "CONCACAF", konf: ["CONCACAF"], rok: co(2, 2026), decyzja: [1, "10-01"], n: 2, min: 10000, duzy: 20000, maxGosp: 1, bezPowt: 2, wagaDuzych: 0.1, wspolna: 0, od: 2028 }),
  D({ k: "concu17", nazwa: "Eliminacje MŚ U-17 (CONCACAF)", dop: "eliminacji MŚ U-17 (CONCACAF)", org: "CONCACAF", konf: ["CONCACAF"], rok: (r) => r >= 2027, decyzja: [1, "09-01"], n: 1, min: 3000, duzy: 3000, maxGosp: 1, bezPowt: 1, wagaDuzych: 0, grupy: 8, wspolna: 0, od: 2027, wiadomosc: "nie" }),
  // ——— OFC ———
  D({ k: "ofc", nazwa: "Puchar Narodów OFC", dop: "Pucharu Narodów OFC", org: "OFC", konf: ["OFC"], rok: co(4, 2024), decyzja: [2, "04-24"], n: 2, min: 5000, duzy: 10000, maxGosp: 1, bezPowt: 2, wagaDuzych: 0.2, wspolna: 0, od: 2028 }),
  D({ k: "ofcu19", nazwa: "Mistrzostwa OFC U-19", dop: "Mistrzostw OFC U-19", org: "OFC", konf: ["OFC"], rok: co(2, 2028), decyzja: [1, "04-24"], n: 1, min: 3000, duzy: 3000, maxGosp: 1, bezPowt: 2, wagaDuzych: 0, wspolna: 0, od: 2028 }),
  D({ k: "ofcu16", nazwa: "Mistrzostwa OFC U-16", dop: "Mistrzostw OFC U-16", org: "OFC", konf: ["OFC"], rok: co(2, 2027), decyzja: [1, "04-24"], n: 1, min: 3000, duzy: 3000, maxGosp: 1, bezPowt: 2, wagaDuzych: 0, wspolna: 0, od: 2029 }),
];
export const CYKL: Record<KluczT, DefCyklu> = Object.fromEntries(CYKLE.map((d) => [d.k, d])) as Record<KluczT, DefCyklu>;

/** Klucz i rok z id edycji świata reprezentacji (katalog generatorSwiataReprezentacji) albo generatora PZPN. */
const WZORY: [RegExp, KluczT][] = [
  [/^ms(\d{4,})$/, "ms"], [/^msu20-(\d{4,})$/, "msu20"], [/^msu17-(\d{4,})$/, "msu17"], [/^msk(\d{4,})$/, "msk"], [/^io(\d{4,})$/, "io"], [/^arab(\d{4,})$/, "arab"],
  [/^euro(\d{4,})$/, "euro"], [/^ln(\d{4,})$/, "lnf"], [/^meu21-(\d{4,})$/, "meu21"], [/^meu19-(\d{4,})$/, "meu19"], [/^meu17-(\d{4,})$/, "meu17"],
  [/^copa(\d{4,})$/, "copa"], [/^sudu20-(\d{4,})$/, "sudu20"], [/^sudu17-(\d{4,})$/, "sudu17"], [/^preo(\d{4,})$/, "preo"],
  [/^pna(\d{4,})$/, "pna"], [/^pnau23-(\d{4,})$/, "pnau23"], [/^pnau20-(\d{4,})$/, "pnau20"], [/^pnau17-(\d{4,})$/, "pnau17"], [/^chan(\d{4,})$/, "chan"],
  [/^pa(\d{4,})$/, "pa"], [/^pau23-(\d{4,})$/, "pau23"], [/^pau20-(\d{4,})$/, "pau20"], [/^pau17-(\d{4,})$/, "pau17"],
  [/^gc(\d{4,})$/, "gc"], [/^concu20-(\d{4,})$/, "concu20"], [/^concu17-(\d{4,})$/, "concu17"], [/^ofc(\d{4,})$/, "ofc"], [/^ofcu19-(\d{4,})$/, "ofcu19"], [/^ofcu16-(\d{4,})$/, "ofcu16"],
];
export function kluczZId(id: string): { k: KluczT; rok: number } | null {
  for (const [w, k] of WZORY) { const m = w.exec(id); if (m) return { k, rok: Number(m[1]) }; }
  return null;
}
