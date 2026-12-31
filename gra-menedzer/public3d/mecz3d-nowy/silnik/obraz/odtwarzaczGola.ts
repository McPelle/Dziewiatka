// Powtórki gola w rytmie transmisji: plansza „GOL” 1,6 s (0,4 wjazd, 0,8 stoi, 0,4 zjazd), pierwsza powtórka 3,6 s z góry albo zza strzelca, druga 1,8 s nisko przy bramce, zwolnienie ok. 0,5–0,6×,
// potem cięcie na ustawienie do wznowienia. Liczby: silnik/rytmGola.ts. Powtórki na żądanie i krótkie powtórki w grze zostają przy odtwarzaczu gry (powtorkaKamery.ts).
import type { FazaPowtorki, OdcinekUjecia } from "../../../../src/ui/mecz3d/powtorkaKamery";
import { RYTM_GOLA } from "../rytmGola";
import { UJECIE_SEDZIEGO } from "./widokSedziego";

const WE = 0.4, STOI = 0.8, gladko = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
/** Tempo w klatce `i`: stałe, przy strzale i przy linii bramki trochę wolniej. */
const tempo = (o: OdcinekUjecia, i: number, fps: number) => { const x = (i - o.klucz) / (0.3 * fps); return o.tempo - (o.tempo - o.wolno) * Math.exp(-x * x); };

/** To samo API co OdtwarzaczPowtorki, inna plansza wejścia i brak planszy na końcu. */
export class OdtwarzaczGola {
  faza: FazaPowtorki = "we"; ujI = 0; i: number; tP = 0; ciecie = true; tempo = 0; private tS = 0;
  constructor(readonly plan: OdcinekUjecia[], readonly fps = 60) { this.i = plan[0]?.od ?? 0; }
  get odcinek(): OdcinekUjecia | undefined { return this.plan[this.ujI]; }
  get pokazuje() { return (this.faza === "we" && this.tP >= WE + STOI * 0.5) || this.faza === "ujecie"; }
  get plansza(): number | null { if (this.faza !== "we") return null; const t = this.tP; return t < WE ? 1 - gladko(t / WE) : t < WE + STOI ? 0 : -gladko((t - WE - STOI) / WE); }
  /** plansza dopiero wjeżdża: pod nią nadal trwa cieszynka (gra i kamera biegną) */ get nadJeszcze() { return this.faza === "we" && !this.pokazuje; }
  /** zostało najwyżej kilka klatek ostatniego ujęcia: pora zachować obraz do przeniknięcia w ustawienie do wznowienia */ get zarazKoniec() { const o = this.odcinek; return !!o && this.faza === "ujecie" && this.ujI === this.plan.length - 1 && o.do - this.i < this.fps * 0.05; }
  get postep() { const o = this.odcinek; return o ? Math.max(0, Math.min(1, (this.i - o.od) / Math.max(1, o.do - o.od))) : 1; }
  get naZywo() { return this.faza === "koniec"; }
  get numerKlatki() { return Math.floor(Math.min(this.odcinek?.do ?? this.i, this.i)); }
  krok(dt: number) {
    this.ciecie = false; this.tS += dt; if (this.faza === "koniec") return; if (this.faza === "we") { const byl = this.pokazuje; this.tP += dt; if (this.pokazuje && !byl) this.ciecie = true; if (this.tP >= RYTM_GOLA.plansza) this.faza = "ujecie"; if (this.tP < WE + STOI) return; } // akcja rusza, gdy plansza zaczyna zjeżdżać
    const o = this.odcinek; if (!o) { this.faza = "koniec"; return; } this.tempo = tempo(o, this.i, this.fps); this.i += dt * this.fps * this.tempo;
    if (this.i >= o.do) { if (this.ujI < this.plan.length - 1) { this.ujI++; this.i = this.plan[this.ujI].od; this.ciecie = true; } else { this.i = o.do; this.faza = "koniec"; } }
  }
  /** dotknięcie: od razu do wznowienia */ pomin() { if (this.tS >= 0.25) this.faza = "koniec"; }
}

/** Odcinek nagrania, który trwa dokładnie `ile` sekund, a chwila `klucz` wypada w `kiedy` (0..1); `najpozniej` — klatka, którą trzeba jeszcze pokazać na początku (strzał). */
function odcinek(uj: string, klucz: number, ile: number, kiedy: number, t: number, wolno: number, g: { pierwszy: number; ostatni: number }, fps: number, najpozniej?: number): OdcinekUjecia {
  const o: OdcinekUjecia = { uj: uj as OdcinekUjecia["uj"], od: klucz, do: klucz, tempo: t, wolno, klucz }, idz = (s: number, znak: 1 | -1) => { let i = klucz; for (let x = 0; x < s; x += 1 / 120) i += (znak * fps * tempo(o, i, fps)) / 120; return i; };
  for (let n = 0; n < 12; n++) { o.od = idz(ile * kiedy, -1); if (najpozniej === undefined || o.od <= najpozniej || o.tempo > 0.95) break; o.tempo += 0.04; o.wolno += 0.03; } // długi lot: trochę szybciej, żeby strzał był w kadrze
  o.do = idz(ile * (1 - kiedy), 1); if (o.do > g.ostatni) { const d = o.do - g.ostatni; o.do = g.ostatni; o.od -= d; } o.od = Math.max(g.pierwszy, Math.round(o.od)); o.do = Math.round(Math.max(o.od + 20, o.do)); return o;
}
/** Dwie powtórki gola. `nr` — który to gol i czyj (żeby ujęcia się nie powtarzały). */
export function planGola(k: { pierwszy: number; ostatni: number; strzal: number; gol: number; nr: number; fps?: number }): OdcinekUjecia[] {
  const fps = k.fps ?? 60, R = RYTM_GOLA; return [
    odcinek(k.nr % 3 === 1 ? "zaStrzelcem" : "wysokoZBoku", k.gol, R.powtorka1, 0.72, 0.62, 0.5, k, fps, k.strzal - 0.3 * fps),
    odcinek(k.nr % 2 ? "pilkaWSiatce" : "zaBramka", k.gol, R.powtorka2, 0.62, 0.6, 0.48, k, fps)];
}
/** Kamera sędziego dołączona do planu (widokSedziego) zastępuje drugą powtórkę i trwa tyle co ona. */
export function zSedzia(plan: OdcinekUjecia[], k: { pierwszy: number; ostatni: number; gol: number; fps?: number }): void { const i = plan.findIndex((o) => o.uj === (UJECIE_SEDZIEGO as string)); if (i < 0) return; const o = odcinek(UJECIE_SEDZIEGO, k.gol, RYTM_GOLA.powtorka2, 0.7, 0.62, 0.5, k, k.fps ?? 60); o.od = Math.max(o.od, plan[i].od); o.do = Math.min(o.do, plan[i].do); plan.splice(i, 1); plan.splice(1, 1, o); }

/** Treść planszy: „GOL!”, strzelec z minutą i wynik; bez gola zostaje znak gry i napis „POWTÓRKA”. */
export function trescPlanszy(pl: HTMLElement | null, g: { nazwisko: string; minuta: string; wynik: string; barwa?: string } | null): void {
  if (!pl) return; let e = pl.querySelector<HTMLElement>("[data-testid='plansza-gola']"); const klucz = g ? `${g.nazwisko}|${g.minuta}|${g.wynik}` : ""; if (pl.dataset.gol === klucz) return; pl.dataset.gol = klucz; for (const x of Array.from(pl.children).slice(1) as HTMLElement[]) if (x !== e) x.style.visibility = g ? "hidden" : "visible"; if (!g) { if (e) e.style.display = "none"; return; }
  if (!e) { e = document.createElement("div"); e.setAttribute("data-testid", "plansza-gola"); e.style.cssText = "position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;font-family:system-ui,sans-serif;text-align:center"; pl.appendChild(e); }
  const w = (t: string, css: string) => { const d = document.createElement("div"); d.textContent = t; d.style.cssText = css; return d; }; e.style.display = "flex"; e.replaceChildren(w("GOL!", "font-weight:900;font-size:clamp(48px,27vh,150px);line-height:1;letter-spacing:6px;color:#f3d27a;text-shadow:0 4px 0 #0b1622"), w(`${g.nazwisko} ${g.minuta}`, "font-weight:800;font-size:clamp(18px,7.5vh,44px);letter-spacing:1px;margin-top:1.2vh"), w(g.wynik, "font-weight:700;font-size:clamp(14px,5vh,30px);letter-spacing:1px;margin-top:0.8vh;color:#cfe0f2"));
}
/** Do kiedy (czas silnika) trwa cieszynka po ostatnim golu; −1 — nie ma jej. */
export const cieszynkaDo = (od: unknown): number => (od as { przerwy?: { cieszynkaDo?: number } }).przerwy?.cieszynkaDo ?? -1;
/** Po golu kamera TV powoli dojeżdża (+10% w 1,5 s), zanim przeniknie w zbliżenie. `t` — sekundy od gola, −1: nic. */
export const dojazdPoGolu = <T extends { rodzaj?: string; fov: number }>(uj: T, t: number): T => (uj.rodzaj === "tv" && t >= 0 && t < 5 ? { ...uj, fov: uj.fov * (1 - 0.1 * gladko(t / 1.5)) } : uj);
