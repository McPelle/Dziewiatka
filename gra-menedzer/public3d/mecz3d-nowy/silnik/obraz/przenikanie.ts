// Przenikanie kamery TV w zbliżenie (8 klatek przy 30 na sekundę). Ostatnia klatka poprzedniego ujęcia zostaje na chwilę jako obraz nad sceną i znika — bez rysowania sceny dwa razy.
import { RYTM_GOLA } from "../rytmGola";

export class Przenikanie {
  private el: HTMLCanvasElement | null = null; private t = -1; private nr = -1; private czeka = false; private stoi = 0; private zPowt = false;
  constructor(private plotno: HTMLCanvasElement) {}
  /** `zamow` — chwila cięcia, które zaraz nastąpi (null: nic); `trwa` — nowe ujęcie już jest na ekranie. */
  krok(zamow: number | null, trwa: boolean, dt: number, /** koniec powtórki: `zamow` to numer powtórki, a nowe ujęcie jest od chwili, gdy ona zniknie */ powtorka: boolean | null = null): void {
    if (zamow !== null && zamow !== this.nr) { this.nr = zamow; this.czeka = true; this.zPowt = !!powtorka; } if (this.zPowt) trwa = !powtorka; if (this.t < 0 || !this.el) return; this.stoi += dt; if (!trwa && this.stoi < 0.35) return; this.t += dt; const u = this.t / RYTM_GOLA.przenika; if (u >= 1) { this.t = -1; this.el.style.display = "none"; this.el.width = this.el.height = 1; } else this.el.style.opacity = String(1 - u);
  }
  /** Zaraz po narysowaniu klatki (obraz płótna WebGL jest wtedy jeszcze w pamięci). */
  poKlatce(): void {
    if (!this.czeka) return; this.czeka = false; const W = this.plotno.width, H = this.plotno.height, s = Math.min(1, 1434 / W); if (!W || !H || !this.plotno.parentElement) return; const e = (this.el ??= document.createElement("canvas")); if (!e.parentElement) { e.setAttribute("data-testid", "przenikanie"); e.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none"; this.plotno.insertAdjacentElement("afterend", e); }
    try { e.width = Math.round(W * s); e.height = Math.round(H * s); e.getContext("2d")!.drawImage(this.plotno, 0, 0, e.width, e.height); e.style.opacity = "1"; e.style.display = "block"; this.t = 0; this.stoi = 0; } catch { this.t = -1; }
  }
}
