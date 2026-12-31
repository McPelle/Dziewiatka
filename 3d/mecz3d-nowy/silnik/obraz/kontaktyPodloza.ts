// Kontakt z podłożem: stopy, ciało i piłka — dla żywej nawierzchni (trawa ugina się pod butem, piasek się zapada i sypie, smugi na parkiecie)
// i dla brudu na stroju. Czyta to, co widać na ekranie (poza już policzona, także w powtórce), więc ślad jest dokładnie pod butem.
// Tylko odczyt: bez wpływu na grę i losowość; w trakcie meczu nie powstaje żaden nowy obiekt. Opis: DO_PODPIECIA.md, „Kontakt z podłożem”.
import type { Postac } from "../../../../src/ui/three/zawodnik3d";

export type CzescCiala = "stopa" | "kolano" | "biodro" | "plecy" | "bark" | "dlon" | "glowa" | "pilka";
export type Nawierzchnia = "trawa" | "trawaMokra" | "bloto" | "snieg" | "piasek" | "parkiet";
/** Jedno dotknięcie albo oderwanie. Miejsce i kierunek w układzie sceny [m]; siła 0..1; poślizg — prędkość po podłożu w chwili kontaktu [m/s]. */
export interface KontaktPodloza { nr: number; /** czas [s] zegara strony */ t: number; kto: string; czesc: CzescCiala; strona: "l" | "p" | ""; faza: "dotyk" | "oderwanie"; x: number; z: number; /** kierunek ruchu (jednostkowy; przy stopie w miejscu — dokąd patrzy but) */ kx: number; kz: number; /** obrót buta wokół pionu [rad] */ kat: number; sila: number; poslizg: number; /** przy oderwaniu: ile trwał kontakt [s] i ile stopa się przesunęła [m] */ trwal: number; droga: number }

const ILE = 512, MAKS_STOP = 64, zdarzenia: KontaktPodloza[] = Array.from({ length: ILE }, () => ({ nr: -1, t: 0, kto: "", czesc: "stopa", strona: "", faza: "dotyk", x: 0, z: 0, kx: 0, kz: 0, kat: 0, sila: 0, poslizg: 0, trwal: 0, droga: 0 }));
type Zabrudz = (osoba: string, czesc: CzescCiala, strona: "l" | "p" | "", rodzaj: Nawierzchnia, sila: number) => void;
export const kontakty = {
  /** numer następnego zdarzenia (rośnie przez cały mecz; w pamięci ostatnie 512) */ licznik: 0,
  /** stopy stojące teraz na podłożu: x, z, obrót buta, nacisk 0..1 — gotowe do wysłania jako uniform */ stopy: new Float32Array(MAKS_STOP * 4), ileStop: 0,
  /** piłka tocząca się po podłożu: x, z, prędkość x, z [m/s]; `toczy` — czy dotyka */ pilka: new Float32Array(4), toczy: false,
  nawierzchnia: "trawa" as Nawierzchnia,
  /** Zdarzenia od numeru `od`; zwraca numer do następnego wywołania. `let nr = K.licznik; … nr = K.nowe(nr, (k) => slad(k))` */
  nowe(od: number, fn: (k: KontaktPodloza) => void): number { for (let i = Math.max(od, this.licznik - ILE); i < this.licznik; i++) fn(zdarzenia[i % ILE]); return this.licznik; },
  /** Odbiorca brudu na stroju (sesja strojów): wołany raz przy każdym dotknięciu ciałem — zabrudz(osoba, część, strona, rodzaj, siła). */ zabrudz: null as Zabrudz | null,
  wylaczone: false,
};
if (typeof window !== "undefined") (window as unknown as { __kontaktyPodloza?: typeof kontakty }).__kontaktyPodloza = kontakty;

const kl = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
function zapisz(t: number, kto: string, czesc: CzescCiala, strona: "l" | "p" | "", faza: "dotyk" | "oderwanie", x: number, z: number, kx: number, kz: number, kat: number, sila: number, poslizg: number, trwal: number, droga: number) {
  const k = zdarzenia[kontakty.licznik % ILE]; k.nr = kontakty.licznik++; k.t = t; k.kto = kto; k.czesc = czesc; k.strona = strona; k.faza = faza; k.x = x; k.z = z; k.kx = kx; k.kz = kz; k.kat = kat; k.sila = sila; k.poslizg = poslizg; k.trwal = trwal; k.droga = droga;
  if (faza === "dotyk" && czesc !== "stopa" && czesc !== "pilka") kontakty.zabrudz?.(kto, czesc, strona, kontakty.nawierzchnia, sila);
}
/** Punkty ciała: kość, część, strona, wysokość kości nad podłożem, gdy część leży [m]. */
const PUNKTY: readonly [string, CzescCiala, "l" | "p" | "", number][] = [["calf_l", "kolano", "l", 0.075], ["calf_r", "kolano", "p", 0.075], ["pelvis", "biodro", "", 0.15], ["spine_03", "plecy", "", 0.16], ["upperarm_l", "bark", "l", 0.12], ["upperarm_r", "bark", "p", 0.12], ["hand_l", "dlon", "l", 0.05], ["hand_r", "dlon", "p", 0.05], ["head", "glowa", "", 0.1]];
const NP = PUNKTY.length + 2, STOPA = PUNKTY.length;
/** na punkt: x, y, z poprzedniej klatki, czas dotknięcia (<0 — w powietrzu), miejsce dotknięcia x, z */
interface Stan { t: number; d: Float64Array } const stany = new WeakMap<object, Stan>();
/** Po policzeniu pozy (cialo3d.policzPoze). `kto` — id zawodnika, sędziego albo osoby ze sztabu. */
export function kontaktyPostaci(p: Postac, kto: string) {
  const r = p.rig; if (!r || kontakty.wylaczone) return; const t = performance.now() / 1000; let s = stany.get(r); const nowy = !s; if (!s) { s = { t, d: new Float64Array(NP * 6) }; for (let i = 0; i < NP; i++) s.d[i * 6 + 3] = -1; stany.set(r, s); }
  const dt = t - s.t, sk = p.g.scale.y || 1, y0 = Math.min(0, p.g.position.y), D = s.d; if (!nowy && dt < 0.003) return; s.t = t; const przerwa = nowy || dt > 0.25; // po cięciu albo gdy postać była poza kadrem — bez zdarzeń z różnicy położeń
  for (let i = 0; i < NP; i++) { const noga = i >= STOPA, L = i === STOPA, k = noga ? r.kosci[L ? "foot_l" : "foot_r"] : r.kosci[PUNKTY[i][0]]; if (!k) continue; const e = k.matrixWorld.elements; let x = e[12], y = e[13] - y0, z = e[14], kat = 0; const o = i * 6;
    if (noga) { const b = r.kosci[L ? "ball_l" : "ball_r"]?.matrixWorld.elements; kat = p.g.rotation.y; y -= 0.085 * sk; if (b) { const px = b[12] - x, pz = b[14] - z; if (px * px + pz * pz > 1e-4) kat = Math.atan2(px, pz); y = Math.min(y, b[13] - y0 - 0.022 * sk); x += px * 0.55; z += pz * 0.55; } } else y -= PUNKTY[i][3] * sk;
    const vx = przerwa ? 0 : (x - D[o]) / dt, vy = przerwa ? 0 : (y - D[o + 1]) / dt, vz = przerwa ? 0 : (z - D[o + 2]) / dt, v = Math.hypot(vx, vz); D[o] = x; D[o + 1] = y; D[o + 2] = z; if (v > 16) { D[o + 3] = -1; continue; }
    const byl = D[o + 3] >= 0, jest = byl ? y < 0.045 : y < 0.018, czesc: CzescCiala = noga ? "stopa" : PUNKTY[i][1], str = noga ? (L ? "l" : "p") : PUNKTY[i][2], n = v > 0.3 ? v : 0, kx = n ? vx / v : Math.sin(kat), kz = n ? vz / v : Math.cos(kat);
    if (jest && noga && kontakty.ileStop < MAKS_STOP) { const q = kontakty.ileStop++ * 4; kontakty.stopy[q] = x; kontakty.stopy[q + 1] = z; kontakty.stopy[q + 2] = kat; kontakty.stopy[q + 3] = kl(1 - y / 0.045, 0.2, 1); }
    if (jest === byl) continue;
    if (jest) { D[o + 3] = t; D[o + 4] = x; D[o + 5] = z; if (!przerwa) zapisz(t, kto, czesc, str, "dotyk", x, z, kx, kz, kat, noga ? kl(0.18 + (p.vS ?? 0) * 0.075 + Math.max(0, -vy) * 0.12, 0, 1) : kl(Math.max(0, -vy) * 0.16 + v * 0.11, 0.08, 1), v, 0, 0); }
    else { const od = D[o + 3]; D[o + 3] = -1; if (!przerwa) zapisz(t, kto, czesc, str, "oderwanie", x, z, kx, kz, kat, noga ? kl(0.2 + (p.vS ?? 0) * 0.09, 0, 1) : 0.1, v, t - od, Math.hypot(x - D[o + 4], z - D[o + 5])); }
  }
}
const B = { t: -1, x: 0, y: 0, z: 0, vy: 0, na: false };
/** Raz na klatkę: zapisuje odbicia i toczenie piłki (`y` — wysokość środka, `R` — promień z przepisów). */
export function kontaktyPilki(x: number, y: number, z: number, R: number) {
  const t = performance.now() / 1000, dt = t - B.t; if (kontakty.wylaczone || dt < 0.003) return; const vx = (x - B.x) / dt, vy = (y - B.y) / dt, vz = (z - B.z) / dt, v = Math.hypot(vx, vz), ciecie = B.t < 0 || dt > 0.25 || v > 45; const byla = B.na, na = y - R < (byla ? 0.05 : 0.03); B.t = t; B.x = x; B.y = y; B.z = z;
  if (!ciecie && na && !byla) zapisz(t, "pilka", "pilka", "", "dotyk", x, z, v > 0.2 ? vx / v : 0, v > 0.2 ? vz / v : 0, 0, kl(-Math.min(vy, B.vy) / 9, 0.03, 1), v, 0, 0); if (!ciecie && !na && byla) zapisz(t, "pilka", "pilka", "", "oderwanie", x, z, v > 0.2 ? vx / v : 0, v > 0.2 ? vz / v : 0, 0, kl(vy / 9, 0, 1), v, 0, 0);
  B.vy = vy; B.na = na; kontakty.toczy = na && !ciecie; kontakty.pilka[0] = x; kontakty.pilka[1] = z; kontakty.pilka[2] = ciecie ? 0 : vx; kontakty.pilka[3] = ciecie ? 0 : vz;
}
