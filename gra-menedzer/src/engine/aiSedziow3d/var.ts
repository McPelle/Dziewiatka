// Przebieg VAR w 3D — IFAB, „Video Assistant Referee (VAR) protocol” (theifab.com/laws/latest/video-assistant-referee-var-protocol)
// i Przepis 6.5: VAR tylko przy „clear and obvious error” / „serious missed incident” w 4 kategoriach (gol/brak gola, karny,
// bezpośrednia czerwona, pomyłka co do osoby; od 2026/27 też wyraźnie błędna druga żółta — IFAB, zmiany 2026/27).
// • „check” — VAR sprawdza automatycznie; cichy, gdy nie trzeba wstrzymać gry; gdy trzeba opóźnić wznowienie — sędzia trzyma palec
//   przy słuchawce i wyciąga drugą rękę (sygnał „Check” z grafiki Przepisu 5), do końca sprawdzenia;
// • „review” — tylko sędzia może go rozpocząć: VAR-only dla decyzji faktycznych (pozycja przy spalonym, miejsce przewinienia,
//   w/poza polem karnym, piłka poza boiskiem), on-field review (OFR) dla ocen subiektywnych;
// • „At the end of both review processes, the referee must show the ‘TV signal’ immediately followed by the final decision”.
// Kiedy VAR był i co zdecydował — Z SILNIKA (wpis „var” w relacji minuty, klasyfikacja opisVar z realizmMeczu/oprawaTV, bez
// dublowania). Czasy: przegląd VAR-only 62 s — średnia pierwszych przeglądów PL 2019/20 (PGMOL); OFR 80 s — średni czas decyzji
// zmienionej (doniesienia prasowe, sezon niepotwierdzony); cicha weryfikacja z wstrzymaniem 20 s i proporcje faz — MODEL GRY
// (brak danych na pojedyncze sprawdzenie; PL podaje tylko średnie opóźnienie na mecz: 64 s w 2023/24, ~40 s w 2024/25).
// Gol nieuznany ze spalonego przy VAR: silnik dolicza 1,2 min (72 s) — przyjmujemy całość przebiegu = 72 s (jeden organizm).
import type { MeczLive } from "../meczNaZywo";
import { opisVar } from "../realizmMeczu/oprawaTV/zdarzenia";
import type { StanVar, ZdarzenieVar } from "./typy";

export const CZASY_VAR = { wstrzymanie: 20, var: 62, ofr: 80, spalonyGol: 72, skrot: 0.08 } as const;

/** Wpisy VAR silnika z bieżącej minuty → zdarzenia VAR dla 3D (t = 0: początek minuty, rdzeń przesuwa na chwilę zdarzenia). */
export function varZMeczu(m: Pick<MeczLive, "var" | "komentarz">, minTxt: string): ZdarzenieVar[] {
  if (!m.var) return [];
  const out: ZdarzenieVar[] = [];
  for (const c of m.komentarz) {
    if (c.min !== minTxt || c.typ !== "var" || !/VAR|nieuznan|spalon|weryfik|check complete/i.test(c.tekst)) continue;
    if (/^📏/u.test(c.tekst)) continue; // linie spalonego — dopisek do tej samej akcji
    const t = c.tekst.toLowerCase();
    if (/innemu zawodnikowi/.test(t)) { out.push({ t: 0, rodzaj: "tozsamosc", przeglad: "var", zmiana: true }); continue; }
    if (/drugą żółtą/.test(t)) { out.push({ t: 0, rodzaj: "drugaZolta", przeglad: "ofr", zmiana: /anuluje/.test(t) }); continue; }
    const { incydent, decyzja } = opisVar(c.tekst);
    if (incydent === "MOŻLIWY SPALONY") out.push({ t: 0, rodzaj: "spalonyGol", przeglad: "var", zmiana: false });
    else if (incydent === "MOŻLIWY RZUT KARNY") out.push({ t: 0, rodzaj: "karny", przeglad: decyzja === "BEZ RZUTU KARNEGO" ? "ofr" : "brak", zmiana: decyzja === "BEZ RZUTU KARNEGO" });
    else if (incydent === "MOŻLIWA CZERWONA KARTKA") out.push({ t: 0, rodzaj: "czerwona", przeglad: "ofr", zmiana: true });
    else if (incydent === "MOŻLIWE ZAGRANIE RĘKĄ" || incydent === "MOŻLIWY FAUL W ATAKU") out.push({ t: 0, rodzaj: "gol", przeglad: decyzja === "GOL NIEUZNANY" ? "ofr" : "brak", zmiana: decyzja === "GOL NIEUZNANY" });
    else out.push({ t: 0, rodzaj: "gol", przeglad: "brak", zmiana: false });
  }
  return out;
}

/** Fazy przebiegu VAR (czasy bezwzględne). Pusta lista = VAR nie ingeruje (lub go nie ma). */
export function fazyVar(z: ZdarzenieVar, tryb: "pelny" | "skrot" = "pelny"): StanVar[] {
  const k = tryb === "skrot" ? CZASY_VAR.skrot : 1;
  const t0 = z.t;
  const f = (faza: StanVar["faza"], od: number, dl: number): StanVar => ({ faza, od, do: od + dl, rodzaj: z.rodzaj, przeglad: z.przeglad });
  if (z.przeglad === "brak") {
    const w = CZASY_VAR.wstrzymanie * k;
    return [f("sprawdzenie", t0, w * 0.15), f("wstrzymanie", t0 + w * 0.15, w * 0.85)];
  }
  const cal = (z.rodzaj === "spalonyGol" ? CZASY_VAR.spalonyGol : z.przeglad === "ofr" ? CZASY_VAR.ofr : CZASY_VAR.var) * k;
  // MODEL proporcji: sprawdzenie 30%, przegląd 60%, decyzja (sygnał TV + decyzja) 10%
  const a = cal * 0.3, b = cal * 0.6, c = cal * 0.1;
  return [f("sprawdzenie", t0, a), f(z.przeglad === "ofr" ? "ofr" : "przeglad", t0 + a, b), f("decyzja", t0 + a + b, c)];
}

/** Stan VAR w chwili t (najpóźniej rozpoczęty przebieg). */
export function stanVar(zd: ZdarzenieVar[] | undefined, t: number, tryb: "pelny" | "skrot" = "pelny"): StanVar | undefined {
  let wyn: StanVar | undefined;
  for (const z of zd ?? []) for (const f of fazyVar(z, tryb)) if (t >= f.od && t < f.do) wyn = f;
  return wyn;
}
