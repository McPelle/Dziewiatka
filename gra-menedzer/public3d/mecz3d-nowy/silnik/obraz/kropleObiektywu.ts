// KROPLE NA OBIEKTYWIE (2.11): w deszczu kamera przy murawie (zbliżenia, powtórki, scenki) ma na szkle kilka kropli: rozmywają i rozjaśniają obraz pod sobą, dwie powoli
// spływają. Kamera TV stoi wysoko pod dachem — bez kropli. Zwykłe elementy strony nad obrazem, tylko gdy je widać, więc na boisku nic nie kosztują.
const ILE = 13;
export class KropleObiektywu {
  private el: HTMLDivElement | null = null; private k: { e: HTMLDivElement; x: number; y: number; r: number; v: number }[] = []; private jest = false; private t = 0; private ziarno = 7;
  constructor(private host: HTMLElement | null | undefined, private deszcz: boolean) {}
  private los() { this.ziarno = (this.ziarno * 16807) % 2147483647; return this.ziarno / 2147483647; }
  private zbuduj() {
    const w = document.createElement("div"); w.setAttribute("data-testid", "krople"); w.style.cssText = "position:absolute;inset:0;overflow:hidden;pointer-events:none;opacity:0;transition:opacity .25s"; this.host!.append(w); this.el = w;
    for (let i = 0; i < ILE; i++) { const e = document.createElement("div"), r = 0.9 + this.los() ** 2.2 * 3.4, x = this.los() * 100, y = this.los() * 100; // średnica w % wysokości obrazu: dużo małych, kilka większych
      e.style.cssText = `position:absolute;left:0;top:0;border-radius:${48 + this.los() * 8}% ${44 + this.los() * 12}% ${50 + this.los() * 6}% ${46 + this.los() * 10}%;background:radial-gradient(circle at 34% 28%, rgba(255,255,255,.42), rgba(255,255,255,.07) 42%, rgba(10,16,24,.13) 80%, rgba(10,16,24,.02));backdrop-filter:blur(2.4px) brightness(1.13);-webkit-backdrop-filter:blur(2.4px) brightness(1.13)`; w.append(e); this.k.push({ e, x, y, r, v: i < 2 ? 1.6 + this.los() * 2 : 0 }); }
  }
  /** Co klatkę: `nisko` — kamera przy murawie; `t` — zegar obrazu [s]. */
  klatka(nisko: boolean, t: number): void {
    const widac = this.deszcz && nisko && !!this.host; if (!widac && !this.jest) return; if (!this.el) this.zbuduj(); if (widac !== this.jest) { this.jest = widac; this.el!.style.opacity = widac ? "1" : "0"; if (widac) for (const q of this.k) if (this.los() < 0.4) { q.x = this.los() * 100; q.y = this.los() * 92; } }
    if (!widac) return; const dt = Math.min(0.1, Math.max(0, t - this.t)), w = this.el!.offsetWidth, h = this.el!.offsetHeight; this.t = t; for (const q of this.k) { if (q.v) { q.y += q.v * dt * (0.4 + 0.6 * Math.abs(Math.sin(t * 0.7 + q.r))); if (q.y > 104) { q.y = -4; q.x = this.los() * 100; } } const d = (q.r / 100) * h; q.e.style.width = `${d.toFixed(1)}px`; q.e.style.height = `${(d * (q.v ? 1.25 : 1.04)).toFixed(1)}px`; q.e.style.transform = `translate(${((q.x / 100) * w).toFixed(1)}px, ${((q.y / 100) * h).toFixed(1)}px)`; }
  }
}
