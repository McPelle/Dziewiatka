// TWARZ W MECZU — czysta logika (bez three.js): emocje meczowe, rzut mimiki na morfy modelu, mruganie, wzrok, LOD.
// Model meczowy (PILKARZ_GLB / CYWIL_GLB) ma 12 morfów mimiki (e_usmL/P, e_szczeka, e_brwiDL/DP, e_brwiWew, e_smutek,
// e_mrugL/P, e_szerOczy, e_rozciag, e_zacisk). Portret ma ich więcej (mrużenie, marszczenie nosa, unoszenie policzków
// i wargi, broda) — tu są „rzutowane” na to, co model umie (morfy) i na farbę skóry w shaderze (zmarszczki mimiczne,
// powieki malowanego oka). Dzięki temu radość mruży oczy, złość marszczy nos i czoło, a ból zaciska powieki — bez nowych
// atrybutów wierzchołków (limit 16 atrybutów WebGL na iOS) i bez nowych siatek.
// Wszystko deterministyczne z ziarna osoby (bez Math.random) — ta sama osoba mruga i rozgląda się zawsze tak samo.
import type { EmocjaTwarzy } from "../twarzParametry";

/** Emocja meczowa: składowe mimiki (jak portret) + to, czego nie da się pokazać morfami (skóra, oczy, oddech). */
export interface EmocjaZywa extends EmocjaTwarzy {
  /** zaciśnięte powieki i grymas (kontuzja) 0..1 */ bol?: number;
  /** zaczerwienienie twarzy (złość, krzyk, wysiłek) 0..1 */ rumieniec?: number;
  /** wzrok w dół (rozpacz, wstyd) 0..1 */ wzrokDol?: number;
  /** wpatrzenie w cel — rzadkie mruganie, bez rozglądania (karny, mur) 0..1 */ wpatrzenie?: number;
  /** nie śledzi piłki (cieszynka, ból, rozpacz) */ bezPilki?: boolean;
  /** E5: wydech przez ściągnięte wargi (po pudle, rozpacz; oddech przez zęby przy bólu) 0..1 */ wydech?: number;
  /** E5: przebieg w czasie (przebiegEmocji.PRZEBIEGI): narastanie → szczyt → wygaszenie z mikroruchami; brak — stała mina */ przebieg?: string;
}

/** Emocje zdarzeń meczowych (nazwy używane przez zawodnik3d.emocja i Mecz3D). Stare nazwy zostają (rozmowy, konferencje). */
export const EMOCJE_MECZU: Record<string, EmocjaZywa> = {
  neutralna: {},
  /** strzelec po golu: krzyk radości, szeroko otwarte usta, zmrużone oczy, czerwona twarz */
  gol: { radosc: 1, krzyk: 0.75, rumieniec: 0.55, bezPilki: true, przebieg: "gol" },
  /** euforia (cieszynka z krzykiem do trybun) */
  krzyk: { zlosc: 0.25, krzyk: 1, radosc: 0.35, rumieniec: 0.7, bezPilki: true, przebieg: "krzyk" },
  radosc: { radosc: 0.85, rumieniec: 0.2 },
  /** kartka: złość i protest — zmarszczone brwi i nos, zaciśnięte zęby, wyraźna lwia zmarszczka */
  kartka: { zlosc: 1, krzyk: 0.25, rumieniec: 0.45 },
  zlosc: { zlosc: 0.9, rumieniec: 0.35 },
  /** zmarnowana okazja: grymas niedowierzania — brwi do środka w górę, zaciśnięte usta, złość na siebie */
  frustracja: { zlosc: 0.55, smutek: 0.5, zdziwienie: 0.25, rumieniec: 0.3, bezPilki: true, przebieg: "frustracja" },
  /** stracony gol: rozpacz — opadające kąciki, brwi w górę do środka, wzrok w dół */
  rozpacz: { smutek: 1, zmeczenie: 0.35, zdziwienie: 0.2, krzyk: 0.12, wzrokDol: 0.8, bezPilki: true, przebieg: "rozpacz" },
  porazka: { smutek: 0.9, zmeczenie: 0.3, wzrokDol: 0.4 },
  /** końcówka meczu: ciężkie powieki, usta otwarte do oddechu (oddech dokłada mowa ciała z wysiłku rig.wysilek) */
  zmeczenie: { zmeczenie: 1, rumieniec: 0.35 },
  /** kontuzja: zaciśnięte oczy, grymas, odsłonięte zęby, blada twarz */
  bol: { bol: 1, zlosc: 0.35, smutek: 0.45, krzyk: 0.25, bezPilki: true, przebieg: "bol" },
  /** przed karnym / przy murze: wpatrzenie, zmrużone oczy, zaciśnięte usta, rzadkie mruganie */
  skupienie: { skupienie: 1, wpatrzenie: 1 },
  zdziwienie: { zdziwienie: 1 },
};

/** Morfy mimiki obecne w modelu meczowym. */
export const MORFY_MIMIKI_MODELU = ["e_usmL", "e_usmP", "e_szczeka", "e_brwiDL", "e_brwiDP", "e_brwiWew", "e_smutek", "e_mrugL", "e_mrugP", "e_szerOczy", "e_rozciag", "e_zacisk"] as const;

const cl = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);

/** Farba skóry z mimiki (to, czego model nie ma w morfach): zmarszczki mimiczne i powieki malowanego oka. */
export interface MimikaSkory {
  /** poziome zmarszczki czoła (uniesione brwi) */ czolo: number;
  /** lwia zmarszczka (zmarszczone brwi, nos) */ lwia: number;
  /** kurze łapki (mrużenie, uniesione policzki) */ kurze: number;
  /** pogłębione bruzdy nosowo-wargowe (uśmiech, grymas) */ bruzdy: number;
  /** mrużenie (dolna powieka w górę, górna w dół) 0..1 */ mruz: number;
  /** szerokie otwarcie oczu 0..1 */ szer: number;
}

/**
 * Rzut wag mimiki portretu (morfyMimiki — z mrużeniem, nosem, policzkami…) na 12 morfów modelu i farbę skóry.
 * `w` — wagi z morfyMimiki (zmieniane w miejscu: zostają tylko morfy modelu, wzmocnione o brakujące składowe);
 * `wzmocnienie` — czytelność z odległości (1 w zbliżeniu, do ~1,25 w planie średnim).
 */
export function rzutMimiki(w: Record<string, number>, wzmocnienie = 1, skora?: MimikaSkory, pelneMorfy = false): MimikaSkory {
  const g = (k: string) => w[k] ?? 0;
  const mruz = Math.max(g("e_mruzL"), g("e_mruzP")), nos = g("e_nosZmarszcz"), pol = g("e_policzkiUn"), warga = g("e_wargaGora"), broda = g("e_brodaUn"), dol = g("e_warDolDol");
  const k = wzmocnienie;
  // brakujące składowe przez morfy, które model ma: warga górna → rozciągnięcie ust, broda → zaciśnięcie, warga dolna → szczęka
  // (E5) postać 4K ma te morfy (pelneMorfy) — bez rzutu, który dublowałby ruch (szerokie kąciki, opuszczona żuchwa przy uśmiechu)
  const z = pelneMorfy ? 0 : 1;
  w.e_rozciag = cl((g("e_rozciag") + warga * 0.35 * z) * k, 0, 1);
  w.e_zacisk = cl((g("e_zacisk") + (broda * 0.4 + nos * 0.15) * z) * k, 0, 1);
  w.e_szczeka = cl((g("e_szczeka") + dol * 0.15 * z) * k, 0, 1);
  w.e_brwiDL = cl((g("e_brwiDL") + nos * 0.25 * z) * k, 0, 1); w.e_brwiDP = cl((g("e_brwiDP") + nos * 0.25 * z) * k, 0, 1);
  for (const n of ["e_usmL", "e_usmP", "e_brwiWew", "e_smutek", "e_szerOczy"]) w[n] = cl(g(n) * k, 0, 1.1);
  const s = skora ?? { czolo: 0, lwia: 0, kurze: 0, bruzdy: 0, mruz: 0, szer: 0 };
  const brwiD = (g("e_brwiDL") + g("e_brwiDP")) / 2, usm = (g("e_usmL") + g("e_usmP")) / 2;
  s.czolo = cl((g("e_brwiWew") * 0.8 + Math.max(g("e_brwiZewL"), g("e_brwiZewP")) * 0.9 + g("e_szerOczy") * 0.5) * k);
  s.lwia = cl((brwiD * 0.9 + nos * 0.7) * k);
  s.kurze = cl((mruz * 0.8 + pol * 0.7) * k);
  s.bruzdy = cl((usm * 0.7 + pol * 0.4 + g("e_rozciag") * 0.5 + nos * 0.4) * k);
  s.mruz = cl(mruz * k); s.szer = cl(g("e_szerOczy") * k);
  return s;
}

/** Deterministyczny generator liczb (mulberry32) z ziarna osoby. */
export function losowa(ziarno: number): () => number {
  let a = (Math.floor(ziarno * 0x7fffffff) ^ 0x9e3779b9) >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ——— mruganie ———
/** Stan mrugania: odliczanie do mrugnięcia, faza bieżącego mrugnięcia (s), czy po nim drugie (podwójne mrugnięcie). */
export interface Mruganie { doMrug: number; faza: number; podwojne: boolean; los: () => number }
/** Kształt mrugnięcia (s): szybkie zamknięcie ~70 ms, chwila zamknięcia ~40 ms, wolniejsze otwarcie ~150 ms. */
export const MRUG_CZAS = 0.26;
export function nowyMruganie(ziarno: number): Mruganie { const los = losowa(ziarno + 0.137); return { doMrug: 0.5 + los() * 3, faza: -1, podwojne: false, los }; }
/** Zamknięcie powiek 0..1 w fazie mrugnięcia. */
export function ksztaltMrug(f: number): number {
  if (f < 0 || f > MRUG_CZAS) return 0;
  if (f < 0.07) return f / 0.07; if (f < 0.11) return 1; const t = (f - 0.11) / (MRUG_CZAS - 0.11); return 1 - t * t * (3 - 2 * t);
}
/**
 * Krok mrugania. `naMinute` — tempo osoby (8–26/min, StylMimiki.mruganie); modyfikatory: wpatrzenie (karny) rzadziej,
 * zmęczenie i złość częściej. `wymus` — mrugnięcie przy dużym skoku wzroku. Zwraca zamknięcie powiek 0..1.
 */
export function krokMrugania(m: Mruganie, dt: number, naMinute: number, e: { wpatrzenie?: number; zmeczenie?: number; zlosc?: number }, wymus = false): number {
  const tempo = naMinute * (1 - 0.6 * (e.wpatrzenie ?? 0)) * (1 + 0.6 * (e.zmeczenie ?? 0) + 0.3 * (e.zlosc ?? 0));
  if (m.faza >= 0) { m.faza += dt; if (m.faza > MRUG_CZAS) { m.faza = -1; if (m.podwojne) { m.podwojne = false; m.doMrug = 0.12; } } }
  else { m.doMrug -= dt; if (m.doMrug <= 0 || (wymus && m.doMrug > 0.6)) { m.faza = 0; m.podwojne = m.los() < 0.12; m.doMrug = (60 / Math.max(3, tempo)) * (0.4 + m.los() * 1.2); } }
  return ksztaltMrug(m.faza);
}

// ——— wzrok ———
/** Ruch gałek: kąty [rad] względem przodu twarzy (yaw + w lewo postaci, pitch + w górę), sakkady i śledzenie płynne. */
export interface Wzrok { yaw: number; pitch: number; celYaw: number; celPitch: number; mikroT: number; mikroY: number; mikroP: number; los: () => number; skok: boolean }
export function nowyWzrok(ziarno: number): Wzrok { const los = losowa(ziarno + 0.613); return { yaw: 0, pitch: 0, celYaw: 0, celPitch: 0, mikroT: los(), mikroY: 0, mikroP: 0, los, skok: false }; }
/** Zakres obrotu oka, który jeszcze wygląda naturalnie (dalej — głowa). */
export const ZAKRES_OKA = { yaw: 0.55, pitch: 0.32 };
/**
 * Krok wzroku: cel (kąty do piłki) albo null — przed siebie z rozglądaniem. Duża różnica (> ~6°) to sakkada (oko „skacze”
 * w ~40 ms, często z mrugnięciem), mała — śledzenie płynne (piłka w ruchu). Mikrosakkady co 0,3–1,5 s.
 * Zwraca, czy był skok (do wymuszenia mrugnięcia).
 */
export function krokWzroku(w: Wzrok, dt: number, cel: { yaw: number; pitch: number } | null, e: { wzrokDol?: number; wpatrzenie?: number }): boolean {
  let cy = cel ? cel.yaw : 0, cp = cel ? cel.pitch : -0.05;
  cp -= (e.wzrokDol ?? 0) * 0.45; // rozpacz: wzrok w murawę
  cy = cl(cy, -ZAKRES_OKA.yaw, ZAKRES_OKA.yaw); cp = cl(cp, -ZAKRES_OKA.pitch, ZAKRES_OKA.pitch);
  w.mikroT -= dt;
  if (w.mikroT <= 0) { const wp = e.wpatrzenie ?? 0; w.mikroT = (0.3 + w.los() * 1.2) * (1 + wp * 1.5); const a = cel ? 0.025 : 0.12; w.mikroY = (w.los() - 0.5) * a * (1 - wp * 0.7); w.mikroP = (w.los() - 0.5) * a * 0.5 * (1 - wp * 0.7); }
  cy += w.mikroY; cp += w.mikroP;
  const d = Math.hypot(cy - w.celYaw, cp - w.celPitch); w.celYaw = cy; w.celPitch = cp;
  const blad = Math.hypot(cy - w.yaw, cp - w.pitch);
  const skok = blad > 0.1; // sakkada
  const a = 1 - Math.exp(-dt * (skok ? 45 : 9));
  w.yaw += (cy - w.yaw) * a; w.pitch += (cp - w.pitch) * a;
  w.skok = skok && d > 0.1;
  return blad > 0.26;
}
/** Przesunięcie tęczówki malowanego oka (układ głowy portretu, m) z kątów wzroku. */
export function przesuniecieTeczowki(yaw: number, pitch: number): [number, number] {
  return [Math.sin(cl(yaw, -0.7, 0.7)) * 0.0072, Math.sin(cl(pitch, -0.45, 0.45)) * 0.0042];
}

// ——— LOD twarzy ———
/** Poziomy szczegółu twarzy: 0 — plan ogólny (bez mimiki, bez morfów tożsamości — tani shader wierzchołków), 1 — plan średni
 *  (morfy, mimika wzmocniona, mruganie, wzrok co drugą klatkę), 2 — zbliżenie (zmarszczki mimiczne, pieprzyki, piegi, pot,
 *  rumieniec, ruch gałek z sakkadami, oddech ustami, lekki skręt głowy za piłką). */
export type LodTwarzy = 0 | 1 | 2;
/** Progi w pikselach wysokości głowy na ekranie (z histerezą ±20%). */
export const PROGI_LOD = { sredni: 36, blisko: 90 };
export function poziomLod(pxGlowy: number, poprzedni: LodTwarzy): LodTwarzy {
  const h = (prog: number, wyzej: boolean) => (wyzej ? prog * 0.8 : prog * 1.2);
  if (pxGlowy >= h(PROGI_LOD.blisko, poprzedni === 2)) return 2;
  if (pxGlowy >= h(PROGI_LOD.sredni, poprzedni >= 1)) return 1;
  return 0;
}
/** Wysokość głowy na ekranie [px]: głowa ~0,25 m × skala postaci, kamera perspektywiczna o kącie `fovDeg` (pion), ekran `hPx`. */
export function pikseleGlowy(odl: number, fovDeg: number, hPx: number, skala = 1): number {
  return (0.25 * skala) / (2 * Math.max(0.05, odl) * Math.tan((fovDeg * Math.PI) / 360)) * hPx;
}
/** Kąt widzenia kamery w pionie [°] z macierzy rzutu (razem z przybliżeniem), nie z pola `fov`: kamera odbicia w parkiecie czy kałuży dostaje od głównej samą macierz, a kąt ma zawsze 50°. */
export const katObrazu = (kam: { projectionMatrix: { elements: ArrayLike<number> } }): number => { const e = kam.projectionMatrix.elements; return e[15] === 0 && e[5] > 0 ? (Math.atan(1 / e[5]) * 360) / Math.PI : 30; };
/** Wzmocnienie mimiki wg LOD (czytelność w planie średnim — jak w transmisji: emocja widoczna z 15–20 m). */
export const wzmocnienieLod = (lod: LodTwarzy) => (lod === 1 ? 1.3 : 1.15);

// ——— skóra pod wysiłkiem ———
/** Rumieniec, pot i bladość z emocji, wysiłku (rig.wysilek — średnia prędkości) i zmęczenia (rig.zmeczenie — kondycja i minuta). */
export function skoraWysilku(e: EmocjaZywa, wysilek: number, zmeczenie: number, ciemna: number): { rumieniec: number; pot: number; bladosc: number } {
  const rum = cl((e.rumieniec ?? 0) * 0.8 + wysilek * 0.45 + zmeczenie * 0.25) * (1 - ciemna * 0.6);
  const pot = cl(0.1 + wysilek * 0.5 + zmeczenie * 0.85);
  const blad = cl((e.bol ?? 0) * 0.25); // 2.1.24 (uwaga koordynatora): przy kontuzji lekkie blednięcie — było ×0,6 (skóra „biała jak papier”)
  return { rumieniec: rum, pot, bladosc: blad };
}
/** Oddech ustami przy zadyszce: otwarcie szczęki w rytmie oddechu (faza z rig.oddechF). */
export function oddechUst(wysilek: number, zmeczenie: number, fazaOddechu: number): number {
  const z = cl((wysilek - 0.45) * 1.4 + zmeczenie * 0.6); if (z <= 0) return 0;
  return z * (0.12 + 0.16 * Math.max(0, Math.sin(fazaOddechu)));
}
