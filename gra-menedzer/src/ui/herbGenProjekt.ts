// Projekt emblematu gry (herb zastępczy klubu bez oryginału) — decyzje BEZ rysowania: kształt (tarcza/koło), wzór heraldyczny,
// monogram, kolory. Wspólne dla HerbGen.tsx (widok RN) i three/herb3dObraz.ts (płótno → herb 3D) — ten sam emblemat w UI i w 3D.
// Bez react-native (działa w Node).
// ——— Pomocnicze (kolory, hasz, monogram) ———
export function jasnosc(hex: string): number {
  const h = hex.replace("#", "");
  const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}
function rgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
function hx(r: number, g: number, b: number): string {
  const c = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
  return "#" + c(r) + c(g) + c(b);
}
function zmieszaj(hex: string, cel: number, t: number): string {
  const [r, g, b] = rgb(hex);
  return hx(r + (cel - r) * t, g + (cel - g) * t, b + (cel - b) * t);
}
export const przyciemnij = (h: string, t = 0.28) => zmieszaj(h, 0, t);
export const rozjasnij = (h: string, t = 0.32) => zmieszaj(h, 255, t);
export function kontrast(tlo: string): string {
  return jasnosc(tlo) > 0.6 ? "#16181d" : "#ffffff";
}
/** Akcent czytelny na tle — gdy za podobny, pochodna tła. */
function akcentCzytelny(tlo: string, akcent: string): string {
  if (Math.abs(jasnosc(tlo) - jasnosc(akcent)) >= 0.22) return akcent;
  return jasnosc(tlo) > 0.5 ? przyciemnij(tlo, 0.45) : rozjasnij(tlo, 0.5);
}
export function hasz(s: string): number {
  let h = 2166136261;
  for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
const POMIN = new Set(["FC", "AC", "AS", "RB", "SC", "SK", "US", "KS", "GKS", "MKS", "LKS", "AP", "UKS", "KP", "MKP", "WKS", "GLKS", "GTS", "LZS", "TS"]);
function monogram(nazwa: string): string {
  const slowa = nazwa.split(/[\s/.-]+/).filter((w) => w && !POMIN.has(w.toUpperCase()) && !/^(I|II|III|IV|V|VI|VII|VIII)$/i.test(w) && !/^\d+$/.test(w));
  if (slowa.length >= 2) return (slowa[0][0] + slowa[1][0]).toUpperCase();
  const w = slowa[0] ?? nazwa.replace(/[^A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż]/g, "");
  return w.slice(0, 3).toUpperCase();
}
/** Numer rezerw (II/III/IV) jako dopisek do monogramu, jeśli jest. */
function sufiksRezerw(nazwa: string): string {
  const m = nazwa.match(/\b(II|III|IV)\b/);
  return m ? m[1] : "";
}


export const WZORY_HERBU = ["pas", "slupy", "skos", "szewron", "polowa", "cwiartki", "solid", "gwiazda", "luk"] as const;
export type WzorHerbu = (typeof WZORY_HERBU)[number];
export interface ProjektHerbuWlasny { kolo?: boolean; wzor?: string; mono?: string; gwiazdy?: number; rokNaWstedze?: boolean; symbol?: string }

/** Decyzje projektu emblematu (deterministyczne z nazwy; `projekt` — wybór gracza z kreatora klubu). */
export function projektHerbuGen(o: { nazwa: string; tlo: string; akcent: string; rok?: number; rozmiar: number; projekt?: ProjektHerbuWlasny }) {
  const { nazwa, tlo, akcent, rok, rozmiar: R, projekt } = o;
  const h = hasz(nazwa);
  const ak = akcentCzytelny(tlo, akcent);
  const akCiemny = przyciemnij(ak, 0.22);
  const kolo = projekt?.kolo ?? (h >>> 5) % 3 === 0;            // ~1/3 klubów: okrągła odznaka (projektant: wybór gracza)
  const wzor = (projekt?.wzor as WzorHerbu | undefined) ?? WZORY_HERBU[h % WZORY_HERBU.length];
  const mono = projekt?.mono?.trim() ? projekt.mono.trim().toUpperCase().slice(0, 3) : monogram(nazwa);
  const maly = R < 30;
  return {
    tlo, ak, akCiemny, kolo, wzor, mono, tekst: kontrast(tlo),
    sufiks: sufiksRezerw(nazwa),
    rokWstega: !kolo && !maly && R >= 44 && typeof rok === "number" && projekt?.rokNaWstedze !== false,
    rok, symbol: projekt?.symbol, // 2.0.0 kreator klubu: godło zamiast monogramu
    gw: Math.max(0, Math.min(3, Math.round(projekt?.gwiazdy ?? 0))),
  };
}
export type ProjektHerbuGen = ReturnType<typeof projektHerbuGen>;
