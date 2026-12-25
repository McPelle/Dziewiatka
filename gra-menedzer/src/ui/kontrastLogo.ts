// Kontrast emblematu ligi z tłem interfejsu — dobór plakietki (tło + obrys + ewentualna poświata) dla LogoLigi `plakietka`.
// Źródło: src/data/kontrastLogoLig.ts, generowany przez scripts/loga-lig/kontrast.py (WCAG ≥ 3:1 względem kolorów sylwetki logo).
// Logo bez wpisu (nowy emblemat, generator jeszcze nie puszczony): na webie pomiar canvasem (raz na plik, cache),
// a gdy się nie da — bezpieczna jasna plakietka z ciemnym obrysem.
import { useEffect, useState } from "react";
import { Platform } from "react-native";
import { KONTRAST_LOGO_LIG, PLIK_LOGO_KLUCZA, PLIK_LOGO_NAZWY, PLIK_LOGO_WZORU, type KontrastLogo } from "../data/kontrastLogoLig";
import { uriZasobu } from "./uriZasobu";
import { HALO_HERBOW_GRUPY } from "../data/kontrastHerbow"; // Z17

export type { KontrastLogo };
// zapas: emblemat bez tła z jasną poświatą (czytelny na ciemnym UI niezależnie od barw); tlo/obrys — dla naszywek
export const PLAKIETKA_ZAPAS: KontrastLogo = { tlo: "#f6f1e4", obrys: "rgba(15,26,46,0.55)", k: 0, jasne: true, halo: "rgba(255,255,255,0.8)", hs: 1 };
const JASNE = "#f6f1e4", CIEMNE = "#0f1a2e";

/** Plik emblematu (bez .png) dla gałęzi doboru LogoLigi: dokładna nazwa / wzór nazwy / klucz zasobu. */
export function plikLogo(o: { nazwa?: string; wzor?: RegExp; klucz?: string }): string | undefined {
  if (o.nazwa && PLIK_LOGO_NAZWY[o.nazwa]) return PLIK_LOGO_NAZWY[o.nazwa];
  if (o.wzor && PLIK_LOGO_WZORU[o.wzor.source]) return PLIK_LOGO_WZORU[o.wzor.source];
  if (o.klucz && PLIK_LOGO_KLUCZA[o.klucz]) return PLIK_LOGO_KLUCZA[o.klucz];
  return undefined;
}

/** Wpis z generatora (albo z pomiaru w przeglądarce, jeśli już był). */
export function kontrastLogo(plik: string | undefined, src?: unknown): KontrastLogo | undefined {
  if (plik && KONTRAST_LOGO_LIG[plik]) return KONTRAST_LOGO_LIG[plik];
  const u = src != null ? uriZasobu(src) : undefined;
  return u ? POMIARY.get(u) : undefined;
}

// --- pomiar w przeglądarce (zapas dla logo bez wpisu) ----------------------------------------------------------------
const POMIARY = new Map<string, KontrastLogo>();
const W_TOKU = new Map<string, Promise<KontrastLogo>>();
const lin = (c: number) => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const lum = (r: number, g: number, b: number) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const kontrast = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
const L_JASNE = lum(246, 241, 228), L_CIEMNE = lum(15, 26, 46);

/** Ten sam dobór co kontrast.py (uproszczony): udział pikseli sylwetki i całości z kontrastem ≥ 3:1 na tle jasnym vs ciemnym. */
export function dobierzZPikseli(d: Uint8ClampedArray | number[], w: number, h: number): KontrastLogo {
  let pokJ = 0, pokC = 0, n = 0, minJ = 21, minC = 21, kr = 0, krUI = 0; // krUI: piksele sylwetki z ≥ 3:1 względem ciemnego UI (logo bez tła)
  const widz = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] >= 128;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4; if (d[i + 3] < 128) continue;
    const krawedz = !widz(x - 2, y) || !widz(x + 2, y) || !widz(x, y - 2) || !widz(x, y + 2);
    const waga = krawedz ? 3 : 1; // sylwetka liczy się bardziej — to ona odcina logo od plakietki
    const l = lum(d[i], d[i + 1], d[i + 2]); const kj = kontrast(l, L_JASNE), kc = kontrast(l, L_CIEMNE);
    n += waga; if (kj >= 3) pokJ += waga; if (kc >= 3) pokC += waga;
    if (krawedz) { minJ = Math.min(minJ, kj); minC = Math.min(minC, kc); kr++; if (kc >= 3) krUI++; }
  }
  if (!n) return PLAKIETKA_ZAPAS;
  const jasne = pokJ >= pokC;
  const k = Math.round((jasne ? minJ : minC) * 100) / 100;
  const pk = kr ? krUI / kr : 1; // jak kontrast.py: poświata, gdy sylwetka zlewa się z granatem UI
  const halo = pk < 0.85 ? { halo: pk < 0.5 ? "rgba(255,255,255,0.9)" : "rgba(255,255,255,0.75)", hs: pk < 0.3 ? 3 : pk < 0.6 ? 2 : 1 } : {};
  return { tlo: jasne ? JASNE : CIEMNE, obrys: jasne ? "rgba(15,26,46,0.55)" : "rgba(255,255,255,0.45)", k, jasne, ...halo };
}

function zmierz(uri: string): Promise<KontrastLogo> {
  const jest = W_TOKU.get(uri); if (jest) return jest;
  const p = new Promise<KontrastLogo>((ok) => {
    try {
      const D = (globalThis as unknown as { document?: { createElement: (t: string) => unknown } }).document;
      const Img = (globalThis as unknown as { Image?: new () => { crossOrigin: string; onload: () => void; onerror: () => void; src: string; naturalWidth: number; naturalHeight: number } }).Image;
      if (!D || !Img) return ok(PLAKIETKA_ZAPAS);
      const im = new Img(); im.crossOrigin = "anonymous";
      im.onerror = () => ok(PLAKIETKA_ZAPAS);
      im.onload = () => {
        try {
          const s = Math.min(1, 96 / Math.max(1, im.naturalWidth, im.naturalHeight));
          const w = Math.max(1, Math.round(im.naturalWidth * s)), h = Math.max(1, Math.round(im.naturalHeight * s));
          const c = D.createElement("canvas") as { width: number; height: number; getContext: (t: string) => { drawImage: (...a: unknown[]) => void; getImageData: (x: number, y: number, w: number, h: number) => { data: Uint8ClampedArray } } | null };
          c.width = w; c.height = h; const g = c.getContext("2d"); if (!g) return ok(PLAKIETKA_ZAPAS);
          g.drawImage(im, 0, 0, w, h);
          ok(dobierzZPikseli(g.getImageData(0, 0, w, h).data, w, h));
        } catch { ok(PLAKIETKA_ZAPAS); } // np. canvas „skażony” (inne źródło)
      };
      im.src = uri;
    } catch { ok(PLAKIETKA_ZAPAS); }
  }).then((k) => { POMIARY.set(uri, k); return k; });
  W_TOKU.set(uri, p); return p;
}

/** Plakietka dla logo: wpis generatora → pomiar w przeglądarce (async, cache) → bezpieczna jasna plakietka. */
export function useKontrastLogo(plik: string | undefined, src: unknown, wlaczony: boolean): KontrastLogo {
  const gotowy = wlaczony ? kontrastLogo(plik, src) : undefined;
  const [pom, setPom] = useState<KontrastLogo | undefined>(undefined);
  const uri = wlaczony && !gotowy && Platform.OS === "web" && src != null ? uriZasobu(src) : undefined;
  useEffect(() => {
    if (!uri) return;
    let zyje = true; zmierz(uri).then((k) => { if (zyje) setPom(k); });
    return () => { zyje = false; };
  }, [uri]);
  return gotowy ?? pom ?? PLAKIETKA_ZAPAS;
}

/** Luminancja koloru #rrggbb (0–1) — do sprawdzenia, czy narzucone tło (np. naszywki) zgadza się z plakietką. */
export function jasnyKolor(hex: string | undefined): boolean | undefined {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i.exec(hex ?? ""); if (!m) return undefined;
  return lum(parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)) > 0.35;
}

// --- Z17 (2.1.26): herby klubów — ta sama reguła poświaty (scripts/herby-kontrast/kontrast.py → src/data/kontrastHerbow.ts) ---
let HALO_HERBOW: Map<string, { halo: string; hs: number }> | null = null;
/** Poświata herbu (klucz z src/data/herby.ts), gdy jego sylwetka zlewa się z ciemnym tłem UI; brak — herb czytelny bez niej. */
export function haloHerbu(klucz: string | null | undefined): { halo: string; hs: number } | undefined {
  if (!klucz) return undefined;
  if (!HALO_HERBOW) { HALO_HERBOW = new Map(); for (const [g, ks] of Object.entries(HALO_HERBOW_GRUPY)) { const [a, h] = g.split(",").map(Number); for (const k of ks.split("|")) HALO_HERBOW.set(k, { halo: `rgba(255,255,255,${a})`, hs: h }); } }
  return HALO_HERBOW.get(klucz);
}
/** Filtr poświaty na webie — jak plakietka emblematu ligi (LogoLigi: drop-shadow po kształcie, 1–2 warstwy). */
export const filtrHalo = (halo: string, hs = 1) => Array.from({ length: Math.min(2, hs + 1) }, () => `drop-shadow(0 0 0.7px ${halo})`).join(" ");
