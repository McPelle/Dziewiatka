// Krótkie i średnie fryzury (krótko, dłuższa góra, undercut, zaczesane, z przedziałkiem, grzywka, pixie) jako zestaw cech z ziarna osoby: dwie osoby
// w tym samym stylu mają inny kierunek, długość, uniesienie, falę, kępki i wysokość cieniowania boków. Długość włosa rośnie płynnie od karku i skroni
// ku czubkowi — fryzura nie kończy się półką jak kask. Czysty TS: używa go generator kart (karty.ts) i strefa farby pod kartami (liniaWlosow4k.ts).
export interface FryzKrotka {
  /** kierunek góry względem przodu [rad]: 0 na czoło, ±π do tyłu */ kat: number; /** ile z góry idzie za tym kierunkiem (reszta — naturalnie od wiru na czubku) */ styl: number;
  /** długość góry [m], mnożnik z przodu */ dl: number; przod: number; /** długość boków nad cieniowaniem [m] */ bok: number; /** elewacja [rad], od której boki mają pełną długość */ cien: number;
  /** przejście boki → góra: 0 płynne, 1 ostre (undercut) */ prog: number; /** uniesienie u nasady */ lift: number; /** grubość masy włosów na górze [m] */ masa: number;
  /** fala 0–1 */ fala: number; /** zbieganie się włosów w kępki 0–1 i rozrzut ich kierunku [rad] */ kepki: number; rozrzut: number; /** przedziałek: położenie [m] albo brak */ xp: number | null;
  /** opadanie końców (na czoło, w dół) */ opad: number; /** wir na czubku: strona */ wir: 1 | -1; /** boki czesane do tyłu 0–1 */ bokiTyl: number; /** loki: promień zwoju i skok [m] */ loki?: { r: number; skok: number };
}
const KROTKIE = new Set(["krotkie", "boki", "undercut", "zaczes", "przedzialek", "grzywka", "pixie", "kreconeM"]);
export const jestKrotka = (styl: string | null | undefined): boolean => !!styl && KROTKIE.has(styl);
const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const pamiec = new Map<string, FryzKrotka>();
/** Cechy fryzury osoby. `dlugosc` — mnożnik długości góry (kreator, dane osoby). */
export function fryzKrotka(styl: string, ziarno: number, dlugosc = 1): FryzKrotka {
  const kl = `${styl}|${ziarno.toFixed(5)}|${dlugosc.toFixed(2)}`, z0 = pamiec.get(kl); if (z0) return z0;
  let a = (Math.floor(ziarno * 1e6) ^ [...styl].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261)) >>> 0;
  const r = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, l = (x: number, y: number) => x + (y - x) * r();
  const st = r() < 0.5 ? -1 : 1, wir = (r() < 0.5 ? -1 : 1) as 1 | -1, x = r(), mm = (p: number, q: number) => l(p, q) / 1000; let f: FryzKrotka;
  switch (styl) {
    case "krotkie": f = { kat: st * l(0, 1.1), styl: l(0.3, 0.8), dl: mm(9, 16), przod: l(1, 1.3), bok: mm(4.5, 8), cien: l(-0.35, 0.05), prog: 0, lift: l(0.35, 0.65), masa: mm(1.5, 3), fala: l(0, 0.25), kepki: l(0.3, 0.7), rozrzut: 0.35, xp: null, opad: 0.05, wir, bokiTyl: l(0, 0.4) }; break;
    case "kreconeM": f = { kat: st * l(0, 0.8), styl: l(0.3, 0.6), dl: mm(34, 58), przod: l(1, 1.3), bok: mm(4, 8), cien: l(-0.05, 0.3), prog: l(0.2, 0.5), lift: l(0.5, 0.7), masa: mm(9, 18), fala: 0, kepki: 0.85, rozrzut: 0.7, xp: null, opad: l(0.08, 0.26), wir, bokiTyl: 0, loki: { r: mm(1.9, 3.8), skok: mm(8, 14) } }; break;
    case "undercut": f = { kat: st * l(1.9, 3.0), styl: 0.95, dl: mm(50, 74), przod: l(1, 1.2), bok: mm(1.8, 3.4), cien: l(0.15, 0.35), prog: l(0.55, 0.85), lift: l(0.42, 0.62), masa: mm(6, 11), fala: l(0, 0.5), kepki: l(0.35, 0.6), rozrzut: 0.22, xp: null, opad: 0.12, wir, bokiTyl: 0.2 }; break;
    case "zaczes": f = { kat: Math.PI + l(-0.35, 0.35), styl: 0.95, dl: mm(42, 66), przod: l(1, 1.15), bok: mm(11, 20), cien: l(-0.5, -0.2), prog: 0.1, lift: l(0.22, 0.42), masa: mm(4, 8), fala: l(0, 0.6), kepki: l(0.25, 0.5), rozrzut: 0.18, xp: null, opad: 0.2, wir, bokiTyl: 1 }; break;
    case "przedzialek": f = { kat: st * l(1.0, 1.5), styl: 0.95, dl: mm(38, 60), przod: l(1, 1.2), bok: mm(9, 17), cien: l(-0.45, -0.1), prog: 0.15, lift: l(0.28, 0.45), masa: mm(4, 8), fala: l(0, 0.55), kepki: l(0.25, 0.5), rozrzut: 0.18, xp: -st * l(0.018, 0.034), opad: 0.22, wir, bokiTyl: 0.5 }; break;
    case "grzywka": f = { kat: st * l(0, 0.5), styl: 0.9, dl: mm(32, 52), przod: l(1, 1.15), bok: mm(6, 13), cien: l(-0.35, 0.05), prog: 0.1, lift: l(0.22, 0.4), masa: mm(3, 6.5), fala: l(0, 0.7), kepki: l(0.55, 0.85), rozrzut: 0.35, xp: null, opad: l(0.35, 0.6), wir, bokiTyl: 0.1 }; break;
    case "pixie": f = { kat: st * l(0.5, 1.1), styl: 0.85, dl: mm(34, 48), przod: l(1.05, 1.25), bok: mm(12, 20), cien: -0.5, prog: 0, lift: l(0.25, 0.4), masa: mm(4, 7), fala: l(0, 0.6), kepki: l(0.4, 0.7), rozrzut: 0.3, xp: null, opad: 0.35, wir, bokiTyl: 0.2 }; break;
    default: { // „boki”: krótkie boki, dłuższa góra — ku czołu, na bok albo do góry
      const kat = x < 0.45 ? st * l(0, 0.45) : x < 0.75 ? st * l(0.7, 1.35) : st * l(2.3, 3.0), quiff = x >= 0.75;
      f = { kat, styl: l(0.75, 0.95), dl: mm(20, 38), przod: quiff ? l(1.2, 1.5) : l(1, 1.25), bok: mm(3, 8), cien: l(-0.1, 0.28), prog: l(0.1, 0.5), lift: quiff ? l(0.6, 0.8) : l(0.3, 0.55), masa: mm(3, 6.5), fala: l(0, 0.6), kepki: l(0.45, 0.85), rozrzut: 0.4, xp: null, opad: quiff ? 0.04 : l(0.12, 0.3), wir, bokiTyl: l(0, 0.4) }; }
  }
  const mn = Math.max(0.42, Math.min(1.5, dlugosc)); f.dl *= mn; f.bok *= Math.min(1, 0.3 + 0.7 * mn); f.masa *= Math.min(1, mn); if (styl === "krotkie" && mn < 0.8) f.lift = 0.34 + 0.3 * (f.lift - 0.35) / 0.3 * 0.6; /* maszynka: włos odchylony o 30–45°, zgodnie z kierunkiem wzrostu — prostopadłe włoski robiły z konturu głowy szczotkę */ pamiec.set(kl, f); if (pamiec.size > 256) pamiec.delete(pamiec.keys().next().value!); return f;
}
/** Progi przejścia boki → góra: elewacja [rad] i |x| kierunku od środka czaszki. */
export const progiGory = (f: FryzKrotka): [number, number, number, number] => { const a = 0.16 + 0.22 * f.prog, sz = 0.62 - 0.44 * f.prog; return [a, a + sz, 0.56 + 0.06 * f.prog, 0.90 - 0.12 * f.prog]; };
/** 0 — boki i tył, 1 — czubek (pełna długość góry). */
export function goraFryzury(f: FryzKrotka, el: number, ux: number): number { const [a, b, c, d] = progiGory(f); return ss(a, b, el) * (1 - ss(c, d, Math.abs(ux))); }
const KARK = [[105, -1.5], [120, -25.5], [135, -32], [150, -36.3], [165, -38.3], [180, -39.5]] as const;
/** Linia włosów na karku: elewacja [rad] od azymutu [rad]. Ta sama, na której kończy się farba z wypieku (liniaWlosow4k, połowa pokrycia włoskami) —
 *  nasady kart sięgały ok. 1 cm niżej i pasma wisiały pojedynczo na gołej skórze szyi. */
export function liniaKarku(az: number): number {
  const a = Math.abs(az) * 57.29578; let h: number = KARK[0][1]; for (let i = 1; i < KARK.length; i++) { const [a0, h0] = KARK[i - 1], [a1, h1] = KARK[i]; if (a >= a0) h = h0 + (h1 - h0) * Math.min(1, (a - a0) / (a1 - a0)); } return h / 57.29578;
}
/** Cieniowanie karku opada łukiem ku środkowi [rad]: równa wysokość dookoła głowy wyglądała jak cięcie od linijki. Ta sama liczba w farbie (twarzModelu, uCienW). */
export const nizejZTylu = (uz: number): number => 0.11 * ss(0.5, 0.95, -uz);
/** Długość włosa [m] w kierunku `u` od środka czaszki (bez losowego rozrzutu). */
export function dlugoscWlosa(f: FryzKrotka, u: readonly number[]): number {
  const el = Math.asin(Math.max(-1, Math.min(1, u[1]))), g = goraFryzury(f, el, u[0]), a0 = progiGory(f)[0], bok = f.bok * ss(f.cien - 0.34, f.cien + 0.14, el + nizejZTylu(u[2])) + (f.loki ? 0.011 * ss(a0 - 0.34, a0 + 0.04, el) : 0) /* loki: boki rosną ku czuprynie, bez progu między nią a krótkim bokiem */, gora = f.dl * (1 + (f.przod - 1) * ss(0.1, 0.7, u[2])) * (1 - 0.35 * ss(0.25, 0.85, -u[2]));
  return bok + (gora - bok) * g;
}
/** Mnożnik długości krótkiej fryzury osoby — ten sam w kartach i w farbie na skórze; ostrzyżeni maszynką mają kilka milimetrów. */
export const dlugoscKrotkiej = (p: { fryzura: number; dlugosc: number }): number => (p.fryzura === 7 || p.fryzura === 2 ? 0.75 + p.dlugosc * 0.15 : p.fryzura === 1 ? 0.45 : 1);
/** Na modelu włosy 3D ma każdy, kto ma czym je czesać: ostrzyżeni maszynką i osoby z zakolami (dotąd sama farba — gładki obrys jak czepek). Linia włosów i czubek z tej samej maski co farba;
 *  malowane zostają tylko głowy ogolone i mocno łysiejące. */
export const zMaszynka = <T extends { fryzura: number; fryzura3d: string | null; lysina: number; plec?: string }>(p: T): T => (p.fryzura3d || p.fryzura === 3 || p.lysina > 0.5 || p.plec === "K" ? p : { ...p, fryzura3d: p.fryzura === 7 && p.lysina < 0.2 ? "zaczes" : "krotkie", zFarby: true /* farba skóry głowy z maski maszynki: jej linia leży niżej na czole (karty.pasPrzod) */ });
