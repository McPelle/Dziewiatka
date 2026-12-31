// Geometria dźwięku: gdzie stoją trybuny, młyn, klatka gości, ławki, sędzia i piłka — i jak słyszy je kamera.
// Czysta matematyka (bez Web Audio): ten sam kod ustawia PannerNode w grze i liczy panoramę/tłumienie w testerze
// oraz w trybie awaryjnym (stereo/mono bez HRTF). Deterministyczne z klucza stadionu.
import { Los, zakres } from "../dsp";
import type { Sektor, Sluchacz, UkladStadionu, Wektor } from "./typy";

export const DL_BOISKA = 105, SZ_BOISKA = 68;
const PD = DL_BOISKA / 2, PS = SZ_BOISKA / 2;

export const dodaj = (a: Wektor, b: Wektor): Wektor => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const odejmij = (a: Wektor, b: Wektor): Wektor => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dlugoscW = (a: Wektor) => Math.hypot(a[0], a[1], a[2]);
export const normuj = (a: Wektor): Wektor => { const d = dlugoscW(a) || 1; return [a[0] / d, a[1] / d, a[2] / d]; };
export const iloczynW = (a: Wektor, b: Wektor): Wektor => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const skalarny = (a: Wektor, b: Wektor) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Strona trybuny z projektu (projektTrybuny: Zachodnia = główna) → sektor dźwięku. */
const STRONA: Record<string, Sektor["id"]> = { zachodnia: "glowna", wschodnia: "naprzeciw", polnocna: "zaBramkaL", poludniowa: "zaBramkaP", naroznik: "naroznik" };

export interface WejscieUkladu { klucz: string; pojemnosc: number; poziom: number; trybuny?: { strona: string; sektor?: string; miejsca: number }[]; gosci?: number; /** strona młyna z obrazu 3D; brak — losowana */ mlynZa?: "zaBramkaL" | "zaBramkaP" }

/** Układ stadionu: na B-klasie ludzie stoją przy barierce wzdłuż jednej strony, na Ekstraklasie — cztery trybuny wokół. */
export function ukladStadionu(w: WejscieUkladu): UkladStadionu {
  const r = new Los(`uklad-dzwieku:${w.klucz}`);
  const poj = Math.max(50, w.pojemnosc), poz = zakres(w.poziom || 9, 1, 9);
  const skala = zakres((Math.log10(poj) - 2.2) / 2.6, 0, 1);
  // odsunięcie od linii: barierka 2–4 m na wsi, bieżnia lekkoatletyczna albo fosa 8–25 m na dużych obiektach
  const odsuniecie = poz >= 7 ? r.od(2, 4) : r.od(4, 9) + skala * r.od(2, 14);
  const wysokosc = 1.2 + skala * 14;
  const glebokosc = 2 + skala * 18; // środek trybuny = połowa jej głębokości od pierwszego rzędu
  const d = odsuniecie + glebokosc / 2;
  const baza: Record<Sektor["id"], Omit<Sektor, "udzial">> = {
    glowna: { id: "glowna", poz: [0, wysokosc, PS + d], dl: 50 + skala * 50 },
    naprzeciw: { id: "naprzeciw", poz: [0, wysokosc, -(PS + d)], dl: 50 + skala * 50 },
    zaBramkaL: { id: "zaBramkaL", poz: [-(PD + d), wysokosc, 0], dl: 30 + skala * 40 },
    zaBramkaP: { id: "zaBramkaP", poz: [PD + d, wysokosc, 0], dl: 30 + skala * 40 },
    naroznik: { id: "naroznik", poz: [-(PD + d * 0.7), wysokosc, PS + d * 0.7], dl: 25 },
  };
  const udz: Partial<Record<Sektor["id"], number>> = {};
  let mlynId: Sektor["id"] | null = null;
  const tr = w.trybuny ?? [];
  if (tr.length) {
    for (const t of tr) { const id = STRONA[t.strona] ?? "glowna"; udz[id] = (udz[id] ?? 0) + Math.max(1, t.miejsca); if (t.sektor === "kibice") mlynId = id; }
    if (!udz.glowna) udz.glowna = poj * 0.25; // zawsze ktoś stoi przy linii od strony budynku klubowego
  } else if (poz >= 7 || poj < 600) { udz.glowna = 0.8; udz.naroznik = 0.2; }
  else if (poz >= 5 || poj < 3000) { udz.glowna = 0.6; udz.naprzeciw = 0.25; udz[r.szansa(0.5) ? "zaBramkaL" : "zaBramkaP"] = 0.15; }
  else { udz.glowna = 0.32; udz.naprzeciw = 0.3; udz.zaBramkaL = 0.19; udz.zaBramkaP = 0.19; }
  const suma = Object.values(udz).reduce((a, b) => a + (b ?? 0), 0) || 1;
  // młyn: za bramką (na dużych) albo w narożniku/na łuku naprzeciw (na mniejszych)
  mlynId ??= udz.zaBramkaL && udz.zaBramkaP ? w.mlynZa ?? (r.szansa(0.5) ? "zaBramkaL" : "zaBramkaP") : udz.naprzeciw ? "naprzeciw" : "glowna";
  const sektory: Sektor[] = (Object.keys(udz) as Sektor["id"][]).map((id) => ({ ...baza[id], udzial: (udz[id] ?? 0) / suma, mlyn: id === mlynId || undefined }));
  const mlynS = sektory.find((s) => s.mlyn)!;
  // młyn na długiej trybunie — przesunięty ku jednej bramce (tak stoją grupy na stadionach bez trybun za bramkami)
  const mlyn: Wektor = mlynS.id === "glowna" || mlynS.id === "naprzeciw" ? [r.z() * 25, mlynS.poz[1], mlynS.poz[2]] : mlynS.poz;
  // klatka gości: narożnik po przeciwnej stronie niż młyn (separacja kibiców), na małych obiektach — kąt boiska
  const gosci: Wektor | null = (w.gosci ?? 0) > 0 ? [mlyn[0] >= 0 ? -(PD + d * 0.6) : PD + d * 0.6, wysokosc, (mlyn[2] >= 0 ? -1 : 1) * (PS * 0.6 + d * 0.5)] : null;
  return { sektory, gosci, mlyn, laweczki: { dom: [-6, 1, PS + 3.5], gosc: [6, 1, PS + 3.5] }, odsuniecie, wysokosc };
}

/** Domyślny słuchacz, gdy widok 3D nie podał kamery: kamera TV na trybunie głównej, prowadzi piłkę. */
export function kameraTV(u: UkladStadionu, pilka: Wektor): Sluchacz {
  return { poz: [zakres(pilka[0] * 0.55, -30, 30), 10 + u.wysokosc * 0.8, PS + u.odsuniecie + 14], cel: [pilka[0], 0, pilka[2] * 0.5] };
}

/** Odległość odniesienia źródła powierzchniowego (sektor, młyn, klatka): przy typowym ujęciu TV poziom ≈ jak w miksie
 *  bez przestrzeni, bliżej — nie głośniej (model „inverse” nie wzmacnia poniżej ref), dalej — ciszej. */
export function refObszaru(u: UkladStadionu, poz: Wektor): number {
  const k = kameraTV(u, [0, 0, 0]).poz;
  return Math.max(14, Math.hypot(poz[0] - k[0], poz[1] - k[1], poz[2] - k[2]) * 0.8);
}

/** Sędzia: kilkanaście metrów od piłki, po przekątnej (system diagonalny), nie wchodzi w pole karne. */
export function pozycjaSedziego(pilka: Wektor, ziarno = 0): Wektor {
  const strona = pilka[0] >= 0 ? 1 : -1;
  return [zakres(pilka[0] - strona * 14 + Math.sin(ziarno) * 3, -PD + 18, PD - 18), 1.7, zakres(pilka[2] - 10 + Math.cos(ziarno) * 4, -PS + 4, PS - 4)];
}
/** Bramka po stronie piłki (słupek, siatka, bramkarz). */
export const pozycjaBramki = (x: number): Wektor => [x >= 0 ? PD : -PD, 1.2, 0];

/** Kierunki słuchacza: przód, prawo, góra (prawoskrętny układ jak w three.js / Web Audio). */
export function osieSluchacza(s: Sluchacz) {
  const przod = normuj(odejmij(s.cel, s.poz));
  let prawo = iloczynW(przod, [0, 1, 0]); if (dlugoscW(prawo) < 1e-6) prawo = [1, 0, 0]; prawo = normuj(prawo);
  const gora = iloczynW(prawo, przod);
  return { przod, prawo, gora };
}

/** Model odległości jak PannerNode „inverse” (ref, rolloff) — z ograniczeniem do 0..1. */
export const tlumienieOdl = (d: number, ref: number, rolloff = 1) => ref / (ref + rolloff * (Math.max(ref, d) - ref));

/** Względem słuchacza: kąt (rad, + w prawo), odległość, panorama stałej mocy, wzmocnienie odległości, odcięcie powietrza. */
export function wzgledem(zrodlo: Wektor, s: Sluchacz, o: { ref?: number; rolloff?: number; powietrze?: number } = {}) {
  const { przod, prawo } = osieSluchacza(s);
  const v = odejmij(zrodlo, s.poz), d = dlugoscW(v), k = d > 1e-6 ? normuj(v) : przod;
  const azymut = Math.atan2(skalarny(k, prawo), skalarny(k, przod));
  const pan = zakres(Math.sin(azymut), -1, 1);
  const g = tlumienieOdl(d, o.ref ?? 10, o.rolloff ?? 1);
  // pochłanianie powietrza: ok. 20 kHz przy 5 m → ~3 kHz przy 150 m; wilgoć/mróz/wiatr (powietrze > 1) przyspieszają
  const odciecie = zakres(22000 / Math.pow(Math.max(1, d) / 4, 0.62 * (o.powietrze ?? 1)), 900, 20000);
  return { azymut, d, pan, g, odciecie, z_tylu: Math.abs(azymut) > Math.PI / 2 };
}

/** Pozycja źródła „kibic w sektorze” (rozrzut wzdłuż trybuny). */
export function punktWSektorze(s: Sektor, los: Los): Wektor {
  const wzdluz = s.id === "glowna" || s.id === "naprzeciw" || s.id === "naroznik";
  const o = los.z() * s.dl * 0.45;
  return wzdluz ? [s.poz[0] + o, s.poz[1] + los.z() * 2, s.poz[2] + los.z() * 3] : [s.poz[0] + los.z() * 3, s.poz[1] + los.z() * 2, s.poz[2] + o];
}
