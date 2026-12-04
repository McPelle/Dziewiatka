// Piłka meczowa wg rozgrywek: oficjalna piłka ligi/pucharu (producent i model z umów organizatora), a tam, gdzie oficjalnej
// nie ma (IV liga i niżej w większości ZPN), piłka gospodarza z atestem FIFA Quality (Przepisy Gry, Przepis 2; regulaminy ZPN).
// Wygląd w grze: autorski wzór z Blendera przebarwiony na kolory danej piłki — bez logotypów i grafik producentów.
// W nazwach widocznych w grze NIE ma marek producentów (zasada gry: bez prawdziwych marek) — producent i model tylko w komentarzach-źródłach.
// Zimą (śnieg) — wersja zimowa (pomarańczowa/żółta), jeśli producent ją ma; inaczej pomarańczowe barwienie.
import type { StanGry } from "./types";
import { szczebelPoziomu, type Szczebel } from "./obsadaSedziowska";
import { wojKlubu, type Woj } from "./regiony";
import type { Klub } from "./types";

export interface PilkaMeczu { nazwa: string; baza: string; pas1: string; pas2: string; szwy: string; zimowa?: { baza: string; pas1: string; pas2: string }; oficjalna: boolean }

/** Oficjalne piłki rozgrywek — uzupełniane z badań (źródła w komentarzach); brak wpisu = piłka gospodarza. */
export const PILKI_ROZGRYWEK: Partial<Record<Szczebel | "puchar" | "superpuchar", PilkaMeczu>> = {
  // PKO BP Ekstraklasa — adidas „Ekstraklasa PRO” (pokazana 2.06.2026 na 100-lecie ligi; umowa 2025/26–2029/30); biel z odcieniami niebieskiego
  ekstraklasa: { nazwa: "oficjalna piłka PKO BP Ekstraklasy — wzór na 100-lecie ligi", baza: "#f6f7fa", pas1: "#1d4fa0", pas2: "#8fc0ee", szwy: "#b8c4d6", oficjalna: true },
  // Betclic 1. Liga — Select Brillant Super TB w wersji ligowej (umowa przedłużona w lipcu 2026 o 3 sezony); biel, czerwień, pomarańcz
  "1liga": { nazwa: "oficjalna piłka meczowa Betclic 1. Ligi", baza: "#f6f6f6", pas1: "#d81e2a", pas2: "#ff7a1a", szwy: "#a9a9ad", oficjalna: true },
  // Betclic 2. Liga — Select Brillant Super FIFA w wersji ligowej (wg sklepów; kolorystyki 26/27 brak — neutralna)
  "2liga": { nazwa: "oficjalna piłka meczowa Betclic 2. Ligi", baza: "#f6f6f6", pas1: "#111111", pas2: "#7a7d85", szwy: "#a9a9ad", oficjalna: true },
  // Betclic 3. Liga — „oficjalne piłki dostarczane przez PZPN/PLP” (podręcznik marketingowy), marki nie podano
  "3liga": { nazwa: "oficjalna piłka Betclic 3. Ligi (dostarcza PZPN)", baza: "#f6f6f6", pas1: "#1e6fd8", pas2: "#111111", szwy: "#a9a9ad", oficjalna: true },
};
/** Oficjalne piłki wojewódzkich ZPN — województwo + szczeble, na których obowiązuje (źródła w scratch: pilki.md). */
const TIRO: Omit<PilkaMeczu, "nazwa"> = { baza: "#f6f6f6", pas1: "#111111", pas2: "#c8102e", szwy: "#a9a9ad", oficjalna: true };
export const PILKI_ZPN: { woj: Woj; szczeble: Szczebel[]; pilka: PilkaMeczu }[] = [
  // Zachodniopomorski ZPN — KEEZA Cyclone obowiązkowo od IV ligi do klasy B (kluby dostają piłki co sezon)
  { woj: "zachodniopomorskie", szczeble: ["4liga", "5liga", "okregowa", "A", "B"], pilka: { nazwa: "oficjalna piłka ZZPN (kluby dostają komplet co sezon)", baza: "#f6f6f6", pas1: "#0f4c9e", pas2: "#ffcc00", szwy: "#a9a9ad", oficjalna: true } },
  // Warmińsko-Mazurski ZPN — adidas Tiro Pro z logo IV ligi (R-GOL.com, umowa 3-letnia)
  { woj: "warmińsko-mazurskie", szczeble: ["4liga"], pilka: { nazwa: "oficjalna piłka IV ligi W-M ZPN", ...TIRO } },
  // Pomorski ZPN — IV liga: adidas Tiro Pro (R-GOL.com)
  { woj: "pomorskie", szczeble: ["4liga"], pilka: { nazwa: "oficjalna piłka IV ligi Pomorskiego ZPN", ...TIRO } },
  // Dolnośląski ZPN — od 26/27 IV liga jednym modelem adidas Tiro (R-GOL/Unisport)
  { woj: "dolnośląskie", szczeble: ["4liga"], pilka: { nazwa: "oficjalna piłka IV ligi DZPN", ...TIRO } },
  // Małopolski ZPN — od 26/27 ERIMA Senzor Star Pro dla IV i V ligi
  { woj: "małopolskie", szczeble: ["4liga", "5liga"], pilka: { nazwa: "oficjalna piłka IV i V ligi MZPN", baza: "#f6f6f6", pas1: "#e3001b", pas2: "#1a1a1a", szwy: "#a9a9ad", oficjalna: true } },
];

const GOSPODARZ: [string, string, string][] = [
  ["#f4f4f4", "#d81e2a", "#1d2a5a"], ["#f4f4f4", "#1e6fd8", "#0c1a3a"], ["#f4f4f4", "#ffcc00", "#111111"], ["#f4f4f4", "#2bb673", "#0f3b2a"],
  ["#f4f4f4", "#ff6a00", "#222222"], ["#f4f4f4", "#7a2cd8", "#ff3d8b"], ["#f4f4f4", "#111111", "#c8c8c8"], ["#fff6d8", "#c8102e", "#111111"],
];
function hash(t: string) { let h = 2166136261; for (const c of t) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

export function pilkaMeczu(s: StanGry, poziom: number, opcje: { puchar?: "polski" | "woj" | "superpuchar"; gospodarz?: string; nazwaLigi?: string; klubGosp?: Klub }): PilkaMeczu {
  const sz = szczebelPoziomu(s, poziom);
  const klucz = opcje.puchar === "superpuchar" ? "superpuchar" : opcje.puchar === "polski" ? "puchar" : sz;
  const ofic = PILKI_ROZGRYWEK[klucz];
  if (ofic) return ofic;
  const kl = opcje.klubGosp ?? Object.values(s.kluby).find((k) => k.nazwa === opcje.gospodarz);
  const woj = kl ? wojKlubu(kl) : undefined;
  if (woj && opcje.puchar !== "woj") for (const z of PILKI_ZPN) if (z.woj === woj && z.szczeble.includes(sz)) return z.pilka;
  const [b, a, c] = GOSPODARZ[hash(opcje.gospodarz ?? "?") % GOSPODARZ.length];
  return { nazwa: "piłka gospodarza (z atestem meczowym)", baza: b, pas1: a, pas2: c, szwy: "#9a9ca3", oficjalna: false };
}

/** Rodzaj pucharu dla piłki meczu z nazwy rozgrywek meczu na żywo (jedno źródło dla sceny 3D i relacji — ta sama piłka zimowa).
 *  Sparing/towarzyski — piłka ligi gospodarza; Superpuchar; puchar na szczeblu regionalnym — wojewódzki; inaczej Puchar Polski. */
export function pucharPilki(s: StanGry, nazwaPucharu: string | undefined): "polski" | "woj" | "superpuchar" | undefined {
  if (!nazwaPucharu || /sparing|towarzysk/i.test(nazwaPucharu)) return undefined;
  if (/super/i.test(nazwaPucharu)) return "superpuchar";
  return s.puchar?.faza === "regionalny" ? "woj" : "polski";
}
