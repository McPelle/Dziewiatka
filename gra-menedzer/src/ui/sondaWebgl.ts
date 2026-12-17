// Jedna, wspólna próba WebGL na całą grę (2.1.6).
// Wcześniej stroje 3D, twarze 3D (leniwe i właściwe), podgląd 360°, mecz na żywo i auto-jakość robiły każdy własny próbny
// kontekst — na ekranie biura trenera dawało to 5–6 kontekstów WebGL (iOS/Android trzymają ich niewiele, bramka grafiki: ≤ 4).
// Teraz: najwyżej JEDEN próbny kontekst na całe uruchomienie gry, od razu oddawany (WEBGL_lose_context); wynik zapamiętany.
export interface WynikSondy { webgl2: boolean; webgl: boolean; renderer: string }

let wynik: WynikSondy | null = null;

export function sondaWebgl(): WynikSondy {
  if (wynik) return wynik;
  if (typeof document === "undefined" || typeof window === "undefined") return (wynik = { webgl2: false, webgl: false, renderer: "brak" });
  let webgl2 = false, webgl = false, renderer = "brak";
  try {
    const c = document.createElement("canvas");
    let g = c.getContext("webgl2") as WebGLRenderingContext | null;
    webgl2 = !!g;
    if (!g) g = (c.getContext("webgl") || c.getContext("experimental-webgl")) as WebGLRenderingContext | null;
    webgl = !!g;
    if (g) {
      try { const e = g.getExtension("WEBGL_debug_renderer_info"); renderer = e ? String(g.getParameter(e.UNMASKED_RENDERER_WEBGL)) : String(g.getParameter(g.RENDERER)); } catch { /* nic */ }
      (g.getExtension("WEBGL_lose_context") as { loseContext?: () => void } | null)?.loseContext?.(); // od razu oddajemy kontekst
    }
  } catch { /* brak WebGL */ }
  return (wynik = { webgl2, webgl, renderer });
}

/** Czy przeglądarka da kontekst WebGL2 (sprawdzane raz na całą grę). */
export const webgl2Dostepny = (): boolean => sondaWebgl().webgl2;
/** Czy przeglądarka da jakikolwiek kontekst WebGL (2 albo 1). */
export const webglJakikolwiek = (): boolean => sondaWebgl().webgl;
