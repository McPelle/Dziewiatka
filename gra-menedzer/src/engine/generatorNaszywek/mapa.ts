// Paczka P3 (pkt 14 i 26) — MAPA OZNACZEŃ STROJÓW: jedna, uporządkowana mapa naszywek i napisów dla wszystkich rozgrywek świata gry.
//   A — Polska, szczebel centralny (PKO BP Ekstraklasa, Betclic 1.–3. Liga, STS Puchar Polski, STS Superpuchar Polski)
//   B — Polska, szczebel regionalny (16 ZPN: IV liga, V liga, okręgowa, klasy A–C, Puchar Polski ZPN, superpuchary ZPN)
//   C — puchary europejskie (Liga Mistrzów, Liga Europy, Liga Konferencji — każda faza; Superpuchar UEFA)
//   D — reprezentacje i turnieje (Liga Narodów, eliminacje i turnieje EURO / MŚ, kategorie młodzieżowe, igrzyska, kontynentalne)
//   E — pozostałe ligi świata (ligi krajowe klubów zagranicznych w grze; reszta świata — udokumentowany brak oryginału)
// Mapa NIE jest osobną tabelą danych: każda pozycja jest liczona tym samym generatorem, którego używa mecz (naszywkiDlaRozgrywek
// + napisKoszulki.zasadyNapisu + kompletMeczowy/nadruki), więc mapa i strój w meczu nie mogą się rozjechać (JEDEN SILNIK).
import { ZPN, type DaneZpn } from "../zpn";
import { zasadyNapisu } from "../napisKoszulki";
import { naszywkiDlaRozgrywek, type StanNaszywek } from "./naszywki";
import { LIGI_ZAGRANICZNE } from "./zagraniczne";
import type { FazaUefa, MiejsceNaszywki, Organizator, PucharUefa, ReprRodzaj, Rozgrywki, WersjaStroju } from "./typy";

export type CzescMapy = "A" | "B" | "C" | "D" | "E";
export const CZESCI_MAPY: Record<CzescMapy, string> = {
  A: "Polska — szczebel centralny",
  B: "Polska — ligi i puchary ZPN",
  C: "Puchary europejskie",
  D: "Reprezentacje i turnieje",
  E: "Pozostałe ligi świata",
};
export interface ElementMapy { miejsce: MiejsceNaszywki; nazwa: string; id: string }
export interface NapisyMapy { /** nazwisko nad numerem obowiązkowe */ wymagany: boolean; numery: string; opis: string; numerPrzod?: boolean }
export interface PozycjaMapy {
  czesc: CzescMapy; klucz: string; tytul: string; rozgrywki: Rozgrywki; wersja: WersjaStroju;
  elementy: ElementMapy[];
  /** dlaczego czegoś nie ma (np. sparing, liga bez oryginału) — bez źródeł */ brak?: string;
  napisy: NapisyMapy;
}

const SEZON = 2026;
const r0 = (p: Partial<Rozgrywki> & Pick<Rozgrywki, "rodzaj" | "nazwa" | "poziom" | "organizator">): Rozgrywki => ({ sezon: SEZON, ...p });
/** Minimalny świat dla generatora: jeden klub (województwo wg ZPN), bez historii trofeów. */
function swiat(woj?: string): StanNaszywek {
  return { ligi: [], sezon: SEZON, kluby: { mapa: { id: "mapa", nazwa: "Klub", miasto: "", woj, poziom: 1, zawodnicy: [] } as never } } as StanNaszywek;
}
const NUMERY_CENTRALNE = "stałe numery 1–99 na cały sezon";
function napisyKlubu(poziom: number, uefa = false): NapisyMapy {
  const z = zasadyNapisu(poziom, { uefa });
  return { wymagany: z.wymagany, numery: uefa ? "numery 1–99 z listy zawodników UEFA" : poziom <= 4 ? NUMERY_CENTRALNE : "numery zgodnie z protokołem (stałe — zalecane)", opis: z.opis };
}

function pozycja(czesc: CzescMapy, klucz: string, tytul: string, r: Rozgrywki, napisy: NapisyMapy, woj?: string): PozycjaMapy {
  const nm = naszywkiDlaRozgrywek(swiat(woj), r, "mapa");
  return { czesc, klucz, tytul, rozgrywki: r, wersja: nm.wersja, elementy: nm.naszywki.map((n) => ({ miejsce: n.miejsce, nazwa: n.nazwa, id: n.id })), brak: nm.brak, napisy };
}

// ——— A: Polska, szczebel centralny ———
function czescA(): PozycjaMapy[] {
  const out: PozycjaMapy[] = [];
  const ligi: [string, number][] = [["PKO BP Ekstraklasa", 1], ["Betclic 1. Liga", 2], ["Betclic 2. Liga", 3], ["Betclic 3. Liga", 4]];
  for (const [n, p] of ligi) out.push(pozycja("A", `liga:${p}`, n, r0({ rodzaj: "liga", nazwa: n, poziom: p, nazwaLigi: n, organizator: p === 1 ? "Ekstraklasa S.A." : "PZPN" }), napisyKlubu(p)));
  out.push(pozycja("A", "pp:rundy", "STS Puchar Polski — do 1/8 finału", r0({ rodzaj: "pucharPolski", nazwa: "STS Puchar Polski", poziom: 1, organizator: "PZPN" }), napisyKlubu(1)));
  out.push(pozycja("A", "pp:cwiercfinal", "STS Puchar Polski — od ćwierćfinału (z finałem)", r0({ rodzaj: "pucharPolski", nazwa: "STS Puchar Polski — finał", poziom: 1, organizator: "PZPN", cwiercfinalPlus: true }), napisyKlubu(1)));
  out.push(pozycja("A", "sp", "STS Superpuchar Polski", r0({ rodzaj: "superpuchar", nazwa: "STS Superpuchar Polski", poziom: 1, organizator: "PZPN" }), napisyKlubu(1)));
  return out;
}

// ——— B: Polska, ZPN ———
const SZCZEBLE_B: [string, string, number][] = [["IV", "IV liga", 5], ["V", "V liga", 6], ["OKR", "klasa okręgowa", 6], ["A", "klasa A", 7], ["B", "klasa B", 8], ["C", "klasa C", 9]];
function czescB(): PozycjaMapy[] {
  const out: PozycjaMapy[] = [];
  const zpny = (Object.values(ZPN) as DaneZpn[]).slice().sort((a, b) => a.woj.localeCompare(b.woj, "pl"));
  for (const z of zpny) {
    for (const [k, n, p] of SZCZEBLE_B) {
      if (k === "V" && z.mlodziezowcy.V === undefined) continue; // V liga tylko tam, gdzie jest osobnym szczeblem
      const nazwa = `${n} — ${z.mian}`;
      out.push(pozycja("B", `liga:${z.kod}:${k}`, nazwa, r0({ rodzaj: "liga", nazwa, poziom: p, nazwaLigi: `${n} ${z.woj}`, organizator: "ZPN" }), napisyKlubu(p), z.woj));
    }
    out.push(pozycja("B", `ppzpn:${z.kod}`, `Puchar Polski — etap ${z.dop}`, r0({ rodzaj: "pucharZPN", nazwa: `Puchar Polski ${z.dop}`, poziom: 5, organizator: "ZPN" }), napisyKlubu(5), z.woj));
    out.push(pozycja("B", `spzpn:${z.kod}`, `Superpuchar ${z.dop}`, r0({ rodzaj: "superpucharZPN", nazwa: `Superpuchar ${z.dop}`, poziom: 5, organizator: "ZPN" }), napisyKlubu(5), z.woj));
  }
  return out;
}

// ——— C: puchary europejskie ———
const NAZWY_UEFA: Record<PucharUefa, string> = { LM: "Liga Mistrzów UEFA", LE: "Liga Europy UEFA", LK: "Liga Konferencji UEFA" };
const FAZY: [FazaUefa, string][] = [["eliminacje", "eliminacje"], ["playoff", "play-off"], ["ligowa", "faza ligowa"], ["pucharowa", "faza pucharowa"], ["final", "finał"]];
function czescC(): PozycjaMapy[] {
  const out: PozycjaMapy[] = [];
  for (const u of ["LM", "LE", "LK"] as PucharUefa[]) for (const [f, fn] of FAZY)
    out.push(pozycja("C", `uefa:${u}:${f}`, `${NAZWY_UEFA[u]} — ${fn}`, r0({ rodzaj: "uefa", uefa: u, fazaUefa: f, nazwa: `${NAZWY_UEFA[u].replace(" UEFA", "")} — ${fn}`, poziom: 1, organizator: "UEFA" }), napisyKlubu(1, true)));
  for (const u of ["LM", "LE"] as PucharUefa[])
    out.push(pozycja("C", `uefa:SUP:${u}`, `Superpuchar UEFA — zwycięzca ${u === "LM" ? "Ligi Mistrzów" : "Ligi Europy"}`, r0({ rodzaj: "uefa", uefa: u, fazaUefa: "superpuchar", nazwa: "Superpuchar UEFA", poziom: 1, organizator: "UEFA" }), napisyKlubu(1, true)));
  return out;
}

// ——— D: reprezentacje ———
const REPR: [ReprRodzaj, string, string, Organizator][] = [
  ["towarzyski", "Mecz towarzyski", "A", "UEFA"], ["ligaNarodow", "Liga Narodów UEFA", "A", "UEFA"], ["ligaNarodowFinaly", "Liga Narodów UEFA — turniej finałowy", "A", "UEFA"],
  ["eliminacjeME", "Eliminacje Mistrzostw Europy", "A", "UEFA"], ["turniejME", "Mistrzostwa Europy UEFA", "A", "UEFA"],
  ["eliminacjeMS", "Eliminacje Mistrzostw Świata", "A", "FIFA"], ["turniejMS", "Mistrzostwa Świata FIFA", "A", "FIFA"],
  ["eliminacjeU21", "Eliminacje ME U-21", "U21", "UEFA"], ["turniejU21", "Mistrzostwa Europy U-21", "U21", "UEFA"],
  ["eliminacjeU19", "Eliminacje ME U-19", "U19", "UEFA"], ["turniejU19", "Mistrzostwa Europy U-19", "U19", "UEFA"],
  ["eliminacjeU17", "Eliminacje ME U-17", "U17", "UEFA"], ["turniejU17", "Mistrzostwa Europy U-17", "U17", "UEFA"],
  ["msU20", "Mistrzostwa Świata FIFA U-20", "U20", "FIFA"], ["msU17", "Mistrzostwa Świata FIFA U-17", "U17", "FIFA"],
  ["olimpijski", "Turniej olimpijski", "U23", "FIFA"],
];
function czescD(): PozycjaMapy[] {
  const out = REPR.map(([repr, n, kat, org]) => pozycja("D", `repr:${repr}`, n, r0({ rodzaj: "reprezentacja", repr, kat, kraj: "POL", nazwa: n, poziom: 1, organizator: org }),
    { ...napisyKlubu(1, true), numery: "numery wg zgłoszenia kadry na mecz / turniej", numerPrzod: true }));
  for (const [skrot, konf] of [["Copa América", "CONMEBOL"], ["Puchar Narodów Afryki", "CAF"], ["Puchar Azji", "AFC"], ["Złoty Puchar CONCACAF", "CONCACAF"], ["Puchar Narodów Oceanii", "OFC"]] as const)
    out.push(pozycja("D", `repr:kontynentalny:${konf}`, skrot, r0({ rodzaj: "reprezentacja", repr: "kontynentalny", kat: "A", skrot, konf, nazwa: skrot, poziom: 1, organizator: "FIFA" }),
      { ...napisyKlubu(1, true), numery: "numery wg zgłoszenia kadry na turniej", numerPrzod: true }));
  return out;
}

// ——— E: pozostałe ligi świata ———
function czescE(): PozycjaMapy[] {
  const out: PozycjaMapy[] = [];
  for (const L of Object.values(LIGI_ZAGRANICZNE)) {
    const nap: NapisyMapy = { wymagany: L.nazwisko, numery: "stałe numery na cały sezon (regulamin ligi)", opis: L.nazwisko ? `${L.nazwa}: nazwisko nad numerem obowiązkowe${L.numerPrzod ? ", numer także z przodu koszulki" : ""}.` : `${L.nazwa}: nazwisko nad numerem nieobowiązkowe.`, numerPrzod: L.numerPrzod };
    out.push(pozycja("E", `zagr:${L.kraj}:liga`, `${L.nazwa} (${L.kraj})`, r0({ rodzaj: "liga", nazwa: L.nazwa, poziom: 1, organizator: "klub", krajKlubu: L.kraj }), nap));
    if (L.puchar) out.push(pozycja("E", `zagr:${L.kraj}:puchar`, `${L.puchar} (${L.kraj})`, r0({ rodzaj: "pucharPolski", nazwa: L.puchar, poziom: 1, organizator: "klub", krajKlubu: L.kraj }), nap));
  }
  return out;
}

/** Pełna mapa A–E (deterministyczna; liczona generatorem naszywek — ta sama ścieżka co strój w meczu). */
export function mapaOznaczen(czesci: CzescMapy[] = ["A", "B", "C", "D", "E"]): PozycjaMapy[] {
  const f: Record<CzescMapy, () => PozycjaMapy[]> = { A: czescA, B: czescB, C: czescC, D: czescD, E: czescE };
  return czesci.flatMap((c) => f[c]());
}

/** Etykiety miejsc na stroju (UI mapy). */
export const NAZWY_MIEJSC: Record<MiejsceNaszywki, string> = {
  rekawPrawy: "prawy rękaw", rekawPrawyPod: "prawy rękaw (pod odznaką)", rekawLewy: "lewy rękaw", sliniak: "przód pod kołnierzem", piersSrodek: "środek piersi",
  plecyNadNazwiskiem: "plecy nad nazwiskiem", piersNadHerbem: "pierś nad herbem",
} as Record<MiejsceNaszywki, string>;
