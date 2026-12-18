// Łatka 2.1.10 — krój napisu na plecach (nazwisko nad numerem i numer): JEDEN rysunek dla tekstury projektu stroju (wzorStroju:
// mecz 3D, podgląd 360°, obrazy strojów) i dla naszywki pleców modelu (pilkarzModel.teksturaPlecow — szatnia, rozmowy, ceremonie).
// Kroje to nasze stylizacje na ogólnych rodzinach fontów urządzenia (bez cudzych krojów w paczce gry):
//   blokowy — gruby, prosty (jak dotąd); zaokrąglony — ten sam szkielet obrysowany okrągłym złączem (zaokrąglone narożniki);
//   wąski — zwężony o 26% (więcej liter mieści się na plecach); szeryfowy klasyczny — rodzina szeryfowa, pogrubiona, z lekkim rozstrzeleniem.
import type { KrojNapisu } from "../../engine/wygladDodatki";

const RODZINA_SANS = "'Arial Black', 'Helvetica Neue', Arial, sans-serif";
export function fontKroju(kroj: KrojNapisu | undefined, H: number): string {
  switch (kroj) {
    case "zaokraglony": return `800 ${H}px 'Arial Rounded MT Bold', 'Nunito', 'Varela Round', 'Trebuchet MS', Arial, sans-serif`;
    case "waski": return `700 ${H}px 'Arial Narrow', 'Roboto Condensed', 'Helvetica Neue', Arial, sans-serif`;
    case "szeryfowy": return `700 ${H}px Georgia, 'Times New Roman', 'DejaVu Serif', serif`;
    default: return `900 ${H}px ${RODZINA_SANS}`;
  }
}
/** Zwężenie poziome kroju (wąski). */
export const ZWEZENIE_KROJU = (k: KrojNapisu | undefined) => (k === "waski" ? 0.74 : 1);

/** Tekst w kroju na płótnie, wyśrodkowany w (x, y) (wcześniejsze translate/scale zostają). `obw` — obwódka kontrastowa. */
export function tekstKrojem(g: CanvasRenderingContext2D, t: string, x: number, y: number, H: number, kroj: KrojNapisu | undefined, kol: string, o: { obw?: string | null; grubObw?: number; maxW?: number } = {}) {
  g.save(); g.font = fontKroju(kroj, H); g.textAlign = "center"; g.textBaseline = "middle";
  if (kroj === "szeryfowy" && "letterSpacing" in g) (g as unknown as { letterSpacing: string }).letterSpacing = `${Math.round(H * 0.04)}px`;
  const zw = ZWEZENIE_KROJU(kroj), w = g.measureText(t).width * zw;
  const sk = o.maxW && w > o.maxW ? o.maxW / w : 1;
  g.translate(x, y); g.scale(zw * sk, 1);
  g.lineJoin = "round"; g.lineCap = "round";
  if (o.obw) { g.lineWidth = H * (o.grubObw ?? 0.12) + (kroj === "zaokraglony" ? H * 0.08 : 0); g.strokeStyle = o.obw; g.strokeText(t, 0, 0); }
  if (kroj === "zaokraglony") { g.lineWidth = H * 0.08; g.strokeStyle = kol; g.strokeText(t, 0, 0); } // zaokrąglone narożniki liter
  g.fillStyle = kol; g.fillText(t, 0, 0); g.restore();
}
