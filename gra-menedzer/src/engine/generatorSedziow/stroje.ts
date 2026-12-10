// Stroje sędziowskie wg rozgrywek (studio sędziów). Dane czyta UI (MeczNaZywo → Mecz3D przez ui/three/strojSedziego3d.ts).
//
// CO JEST POTWIERDZONE ŹRÓDŁEM (zrodla.ts):
// • UEFA 2025/26–2026/27 (uefa.com, 13.08.2025 — nowe stroje sędziów UEFA na dwa sezony): 4 zestawy koszulek — fluorescencyjny
//   niebieski, fluorescencyjny żółty, jaskrawoczerwony, całkowicie czarny; spodenki ZAWSZE czarne; getry w kolorze koszulki z czarnym
//   „V” na łydce; dzianinowa koszulka z okrągłym dekoltem, błyszczące trójkątne wstawki na piersi. Logo producenta i sponsora rękawa
//   NIE są pokazywane (zasada gry: bez prawdziwych marek) — w ich miejscu nic.
// • Postanowienia PZPN do Przepisów Gry 2026/27 pkt 37: cały zespół sędziowski w koszulkach jednego koloru i z tą samą długością
//   rękawa; pkt 40–41: na piersi odznaka (FIFA — dla sędziów z listy FIFA, w grze jako własny emblemat). Postanowienia art. 6 pkt 10:
//   klubowy sędzia asystent — w stroju sportowym klubu (nie sędziowskim), z chorągiewką.
// • KS ZZPN 2026/27: partner techniczny kolegium — polski producent odzieży sportowej (sedzia.net, 13.08.2026; marki nie pokazujemy).
//
// CZEGO ŹRÓDŁA NIE PODAJĄ (oznaczone `potwierdzony: false` i w opisie „model”): kolorów kompletów sędziów PZPN na sezon 2026/27
// (PZPN nie opublikował prezentacji strojów 2026/27 — gra zostaje przy dotychczasowej palecie czterech kompletów: czarny z limonką,
// żółty neon, turkusowy, pomarańczowy) i kompletów kolegiów ZPN (niższe ligi — typowe zestawy kolegiów: czarny, żółty, czerwony,
// zielony; spodenki czarne). Naszywki rozgrywek — WŁASNE emblematy gry (logotypy rozgrywek są chronione).
import { szczebelLigi, type Szczebel } from "../obsadaSedziowska";
import type { RozgrywkiUefa } from "./uefa";
import { MARKI } from "../generatorKorkow/marki";

export interface KompletSedziego {
  nazwa: string;
  /** koszulka */ baza: string;
  /** wykończenia (kołnierz, mankiety, wstawki) */ dodatek: string;
  wzor: "rekaw" | "jednolity";
  spodenki: string; getry: string;
  /** detal getrów (UEFA: czarne „V” na łydce) */ getryDetal?: { kolor: string; ksztalt: "V" };
  /** krój: dekolt i wstawki */ kroj: string;
  /** naszywka rozgrywek (własny emblemat gry) i odznaka na piersi */ naszywka: string;
  potwierdzony: boolean; zrodlo: string;
  /** 1.6.3: partner techniczny organu (fikcyjna marka z logo bez tła) — wieloletnia umowa; z niego termo, lajkry, rękawiczki */
  producent?: string; organ?: string; umowa?: { od: number; do: number };
  /** sezon uszycia kompletu — niższe ligi grają w starszych kompletach (z poprzedniej umowy) */ sezonKompletu?: number;
}

export type KontekstStroju = (
  | { typ: "uefa"; rozgrywki: RozgrywkiUefa }
  | { typ: "pzpn"; szczebel: Szczebel; puchar?: "polski" | "woj" | "superpuchar" | "superpuchar-woj" | "podokreg"; fifa?: boolean; /** kolegium ZPN (województwo) */ zpn?: string }
  /** 1.6.3: mecze reprezentacji (eliminacje, Liga Narodów, turnieje) — sędziowie z listy FIFA w kompletach organizatora */
  | { typ: "reprezentacje"; organizator: "UEFA" | "FIFA" }) & { /** sezon (początek, np. 2026) — umowy partnerów */ sezon?: number };

const UEFA_ZRODLO = "uefa.com (13.08.2025): stroje sędziów UEFA 2025/26–2026/27";
const UEFA_KROJ = "dzianinowa koszulka z okrągłym dekoltem, błyszczące trójkątne wstawki na piersi";
const uefa = (nazwa: string, baza: string, dodatek: string): KompletSedziego =>
  ({ nazwa, baza, dodatek, wzor: "jednolity", spodenki: "#101010", getry: baza, getryDetal: { kolor: "#101010", ksztalt: "V" }, kroj: UEFA_KROJ, naszywka: "", potwierdzony: true, zrodlo: UEFA_ZRODLO });
/** 4 komplety UEFA (kolejność = preferencja). */
export const KOMPLETY_UEFA: KompletSedziego[] = [
  uefa("fluorescencyjny niebieski", "#1e6bff", "#0b2a66"),
  uefa("fluorescencyjny żółty", "#e8ff1a", "#3a4200"),
  uefa("jaskrawoczerwony", "#ff1f3d", "#5c0010"),
  uefa("czarny", "#111111", "#2a2a2a"),
];
const EMBLEMAT_UEFA: Record<RozgrywkiUefa, string> = {
  LM: "emblemat rozgrywek: srebrna gwiaździsta kula (własny wzór gry)",
  LE: "emblemat rozgrywek: pomarańczowy pierścień (własny wzór gry)",
  LK: "emblemat rozgrywek: zielony pierścień (własny wzór gry)",
};

/** Komplety FIFA (mecze reprezentacji poza UEFA, turnieje FIFA) — MODEL: kolorów na 2026/27 nie potwierdzamy. */
const FIFA_ZRODLO = "MODEL: komplety sędziów FIFA (kolory przyjęte w grze, bez potwierdzenia na 2026/27)";
const fifa = (nazwa: string, baza: string, dodatek: string): KompletSedziego =>
  ({ nazwa, baza, dodatek, wzor: "jednolity", spodenki: "#101010", getry: "#101010", kroj: "koszulka z okrągłym dekoltem, wstawki boczne", naszywka: "", potwierdzony: false, zrodlo: FIFA_ZRODLO });
export const KOMPLETY_FIFA: KompletSedziego[] = [
  fifa("różowy neon", "#ff3d9a", "#3a0b22"), fifa("seledynowy", "#b8f53a", "#1f2a06"), fifa("błękitny", "#2fb4ff", "#06283a"), fifa("czarny", "#121212", "#3a3a3a"),
];
/** 16 kolegiów ZPN (wojewódzkie związki piłki nożnej). */
export const KOLEGIA_ZPN = ["Dolnośląski", "Kujawsko-Pomorski", "Lubelski", "Lubuski", "Łódzki", "Małopolski", "Mazowiecki", "Opolski", "Podkarpacki", "Podlaski", "Pomorski", "Śląski", "Świętokrzyski", "Warmińsko-Mazurski", "Wielkopolski", "Zachodniopomorski"].map((w) => `${w} ZPN`);
/** Kolegium ZPN z województwa klubu gospodarza („mazowieckie”, „Śląskie”…). */
export function kolegiumZWoj(woj?: string): string | undefined {
  if (!woj) return undefined; const n = woj.toLowerCase().slice(0, 5);
  return KOLEGIA_ZPN.find((k) => k.toLowerCase().startsWith(n));
}
const hS = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619) >>> 0; return h; };
/** Marki, które szyją odzież sędziowską (giganci „strojowi” z rejestru 50 marek — fikcyjne, logo bez tła). */
export const MARKI_SEDZIOWSKIE = MARKI.filter((m) => m.strojowa).map((m) => m.nazwa);
/** 1.6.3: partner techniczny organu (PZPN, kolegium ZPN, UEFA, FIFA) — umowa wieloletnia (PZPN/UEFA/FIFA 4 sezony, ZPN 3),
 *  faza okresu z nazwy organu; po umowie partner może się zmienić (ten sam z p. ~45%). */
export function partnerSedziow(organ: string, sezon: number): { marka: string; od: number; do: number } {
  const dl = organ !== "PZPN" && /ZPN$/.test(organ) ? 3 : 4, faza = hS(organ + "|faza") % dl, nr = Math.floor((sezon + faza) / dl), od = nr * dl - faza;
  const wybor = (n: number) => MARKI_SEDZIOWSKIE[hS(`${organ}|partner|${n}`) % MARKI_SEDZIOWSKIE.length];
  const marka = hS(`${organ}|przedluz|${nr}`) % 100 < 45 ? wybor(nr - 1) : wybor(nr);
  return { marka, od, do: od + dl - 1 };
}
const PZPN_ZRODLO = "MODEL: kolory kompletów KS PZPN 2026/27 niepublikowane (krój i zasady — Postanowienia PZPN do Przepisów Gry 2026/27 pkt 37, 40–41)";
const pzpn = (nazwa: string, baza: string, dodatek: string): KompletSedziego =>
  ({ nazwa, baza, dodatek, wzor: "rekaw", spodenki: "#111111", getry: "#111111", kroj: "koszulka z kołnierzykiem, kontrastowe rękawy", naszywka: "", potwierdzony: false, zrodlo: PZPN_ZRODLO });
/** Paleta KS PZPN (Ekstraklasa–III liga, STS Puchar Polski od 1/32, Superpuchar) — model, bez potwierdzenia na 2026/27. */
export const KOMPLETY_PZPN: KompletSedziego[] = [
  pzpn("czarny z limonkowymi wykończeniami", "#141414", "#b5f23a"), pzpn("żółty neon", "#e6f52a", "#141414"),
  pzpn("turkusowy", "#16b6b0", "#141414"), pzpn("pomarańczowy", "#ff7a1a", "#16b6b0"),
];
const ZPN_ZRODLO = "MODEL: typowe komplety kolegiów ZPN (listy kompletów kolegiów nie są publikowane); spodenki i getry czarne";
const zpn = (nazwa: string, baza: string, dodatek: string): KompletSedziego =>
  ({ nazwa, baza, dodatek, wzor: "jednolity", spodenki: "#111111", getry: "#111111", kroj: "koszulka z kołnierzykiem", naszywka: "", potwierdzony: false, zrodlo: ZPN_ZRODLO });
export const KOMPLETY_ZPN: KompletSedziego[] = [
  zpn("czarny", "#151515", "#d8d8d8"), zpn("żółty", "#f2e21b", "#151515"), zpn("czerwony", "#d4202a", "#151515"), zpn("zielony", "#1f9d55", "#151515"), zpn("niebieski", "#1f5fbf", "#151515"),
];
/** Klubowy sędzia asystent (art. 6 pkt 10 Postanowień): strój sportowy/dres klubu, chorągiewka — kolory z barw klubu. */
export const klubowyAsystent = (barwa: string): KompletSedziego =>
  ({ nazwa: "dres klubowy (asystent klubowy)", baza: barwa, dodatek: "#1d2536", wzor: "jednolity", spodenki: "#1d2536", getry: "#1d2536", kroj: "dres klubowy", naszywka: "bez naszywki kolegium", potwierdzony: true, zrodlo: "Postanowienia PZPN do Przepisów Gry 2026/27, art. 6 pkt 10" });

function rgb(h: string): [number, number, number] {
  const x = h.replace("#", ""); const f = x.length === 3 ? x.split("").map((c) => c + c).join("") : x;
  return [parseInt(f.slice(0, 2), 16), parseInt(f.slice(2, 4), 16), parseInt(f.slice(4, 6), 16)];
}
/** Różnica kolorów (ta sama ważona metryka RGB co ui/strojeDane.roznicaKolorow). */
export function roznica(a: string, b: string): number {
  const [r1, g1, b1] = rgb(a), [r2, g2, b2] = rgb(b); const rm = (r1 + r2) / 2;
  return Math.sqrt((2 + rm / 256) * (r1 - r2) ** 2 + 4 * (g1 - g2) ** 2 + (2 + (255 - rm) / 256) * (b1 - b2) ** 2);
}
export const PROG_KONTRASTU = 150;

/** Komplety dostępne w rozgrywkach (z naszywką). */
export function kompletyRozgrywek(k: KontekstStroju): KompletSedziego[] {
  const sezon = k.sezon ?? 2026;
  const zPartnerem = (l: KompletSedziego[], organ: string, starszy = 0) => {
    const p = partnerSedziow(organ, sezon - starszy);
    return l.map((x) => ({ ...x, producent: p.marka, organ, umowa: { od: p.od, do: p.do }, sezonKompletu: sezon - starszy }));
  };
  if (k.typ === "reprezentacje") return k.organizator === "UEFA"
    ? zPartnerem(KOMPLETY_UEFA.map((x) => ({ ...x, naszywka: "emblemat rozgrywek reprezentacji UEFA (własny wzór gry); na piersi odznaka sędziego FIFA (własny emblemat gry)" })), "UEFA")
    : zPartnerem(KOMPLETY_FIFA.map((x) => ({ ...x, naszywka: "emblemat rozgrywek FIFA (własny wzór gry); na piersi odznaka sędziego FIFA (własny emblemat gry)" })), "FIFA");
  if (k.typ === "uefa") return zPartnerem(KOMPLETY_UEFA.map((x) => ({ ...x, naszywka: `${EMBLEMAT_UEFA[k.rozgrywki]}; na piersi odznaka sędziego FIFA (własny emblemat gry)` })), "UEFA");
  const centralny = ["ekstraklasa", "1liga", "2liga", "3liga"].includes(k.szczebel) || k.puchar === "polski" || k.puchar === "superpuchar";
  const odznaka = k.fifa ? "; na piersi odznaka sędziego FIFA (własny emblemat gry)" : "; na piersi emblemat Kolegium Sędziów (własny wzór gry)";
  const em = k.puchar === "polski" ? "emblemat Pucharu Polski: biało-czerwona tarcza z pucharem (własny wzór gry)"
    : k.puchar === "superpuchar" ? "emblemat Superpucharu: złota gwiazda na biało-czerwonym tle (własny wzór gry)"
    : k.puchar === "woj" || k.puchar === "superpuchar-woj" || k.puchar === "podokreg" ? "emblemat kolegium ZPN (własny wzór gry)"
    : k.szczebel === "ekstraklasa" ? "emblemat ligi: korona z piłką (własny wzór gry)" : "emblemat kolegium (własny wzór gry)";
  // niższe ligi (okręgówka i niżej, puchary podokręgów) — komplety starsze o 1–3 sezony (z poprzedniej umowy kolegium)
  const organ = centralny ? "PZPN" : k.zpn && KOLEGIA_ZPN.includes(k.zpn) ? k.zpn : KOLEGIA_ZPN[0];
  const nisko = !centralny && (["okregowa", "A", "B", "C"].includes(k.szczebel) || k.puchar === "podokreg");
  const starszy = nisko ? 1 + (hS(`${organ}|${k.szczebel}|${sezon}`) % 3) : 0;
  return zPartnerem((centralny ? KOMPLETY_PZPN : KOMPLETY_ZPN).map((x) => ({ ...x, naszywka: em + odznaka })), organ, starszy);
}

/**
 * Komplet sędziów na mecz: pierwszy z rozgrywek, który kontrastuje z koszulkami obu drużyn i obu bramkarzy (gospodarz zgłasza,
 * sędzia wybiera kolor różny od wszystkich — § 13 uchwały PZPN IX/140; UEFA — ta sama zasada). `koszulki` — kolory baz (i pasów).
 * Gdy żaden nie kontrastuje z wszystkimi — ten o największej minimalnej różnicy.
 */
export function wybierzKomplet(k: KontekstStroju, koszulki: string[]): KompletSedziego {
  const l = kompletyRozgrywek(k);
  const min = (x: KompletSedziego) => Math.min(...koszulki.map((c) => roznica(x.baza, c)));
  return l.find((x) => min(x) >= PROG_KONTRASTU) ?? l.reduce((a, b) => (min(b) > min(a) ? b : a));
}

/** Kontekst stroju z nazwy ligi / pucharu (mecz na żywo). */
export function kontekstMeczu(nazwaLigi: string, poziom: number, puchar?: string, fifa?: boolean, zpn?: string, sezon?: number): KontekstStroju {
  const k = kontekstMeczuBez(nazwaLigi, poziom, puchar, fifa);
  return { ...k, ...(k.typ === "pzpn" && zpn ? { zpn } : {}), ...(sezon ? { sezon } : {}) } as KontekstStroju;
}
function kontekstMeczuBez(nazwaLigi: string, poziom: number, puchar?: string, fifa?: boolean): KontekstStroju {
  const sz = szczebelLigi(nazwaLigi, poziom);
  if (!puchar) return { typ: "pzpn", szczebel: sz, fifa };
  const n = puchar.toLowerCase();
  if (/mistrzostw świata|mistrzostwa świata|\bfifa\b|eliminacje ms|mundial/.test(n)) return { typ: "reprezentacje", organizator: "FIFA" };
  if (/euro\b|mistrzostw europy|mistrzostwa europy|liga narodów|eliminacje euro|reprezent/.test(n)) return { typ: "reprezentacje", organizator: "UEFA" };
  if (/liga mistrz/.test(n)) return { typ: "uefa", rozgrywki: "LM" };
  if (/liga europy/.test(n)) return { typ: "uefa", rozgrywki: "LE" };
  if (/liga konferencji/.test(n)) return { typ: "uefa", rozgrywki: "LK" };
  if (/superpuchar polski/.test(n)) return { typ: "pzpn", szczebel: "ekstraklasa", puchar: "superpuchar", fifa };
  if (/superpuchar/.test(n)) return { typ: "pzpn", szczebel: sz, puchar: "superpuchar-woj", fifa };
  if (/puchar polski|sts/.test(n) && !/zpn|okręg|podokr|wojew/.test(n)) return { typ: "pzpn", szczebel: sz, puchar: "polski", fifa };
  if (/podokr|okręg/.test(n)) return { typ: "pzpn", szczebel: sz, puchar: "podokreg", fifa };
  return { typ: "pzpn", szczebel: sz, puchar: "woj", fifa };
}
