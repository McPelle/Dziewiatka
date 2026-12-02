// Motyw w barwach klubu (#57, rozbudowa 2026-12): w KARIERZE (po wybraniu/wczytaniu klubu) akcenty, nagłówki sekcji, paski,
// aktywne zakładki, przyciski główne i tło ekranów przyjmują barwy klubu gracza, a herb klubu stoi w tle jako znak wodny.
// Menu główne i ekrany wyboru (nowa gra, województwo/liga/klub, wczytaj) zostają w motywie gry — zmienne CSS ustawiamy
// na <html> tylko na czas kariery (App → zastosujMotyw), a style czytają je z wartościami domyślnymi = motyw gry.
// Opcja w Więcej → Grafika („Motyw w barwach klubu”), domyślnie włączona.
import { Platform } from "react-native";
import { barwyKlubu } from "../data/barwy";
import { HERBY } from "../data/herby";
import { kluczHerbu, nazwaPierwszejDruzyny } from "./Herb";
import type { Klub } from "../engine/types";
import { K } from "./styl";

const ls = () => (typeof window !== "undefined" ? window.localStorage : undefined);
export const motywKlubu = () => ls()?.getItem("dz_motyw") !== "0";
export const ustawMotywKlubu = (v: boolean) => ls()?.setItem("dz_motyw", v ? "1" : "0");
const znakWodnyWl = () => ls()?.getItem("dz_znakWodny") !== "0";
export const znakWodny = znakWodnyWl;
export const ustawZnakWodny = (v: boolean) => ls()?.setItem("dz_znakWodny", v ? "1" : "0");

type RGB = [number, number, number];
const hex = (c: string): RGB => { const h = c.replace("#", ""); const f = h.length === 3 ? h.split("").map((x) => x + x).join("") : h.slice(0, 6); return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) || 0) as RGB; };
const toHex = (r: number[]) => "#" + r.map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, "0")).join("");
const rgba = (c: RGB, a: number) => `rgba(${c.map(Math.round).join(",")},${a})`;
const jasnosc = ([r, g, b]: number[]) => (0.299 * r + 0.587 * g + 0.114 * b) / 255;
/** Luminancja względna (WCAG). */
const lum = (c: number[]) => { const f = (v: number) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
const kontrast = (a: number[], b: number[]) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const nasycenie = ([r, g, b]: number[]) => { const mx = Math.max(r, g, b), mn = Math.min(r, g, b); return mx === 0 ? 0 : (mx - mn) / mx; };
const miesz = (c: number[], cel: number, t: number): RGB => c.map((x) => x + (cel - x) * t) as RGB;
const TLO_GRY: RGB = [11, 18, 30]; // typowe tło kart

/** Rozjaśnia kolor (zachowując odcień), aż będzie czytelny na ciemnym tle (kontrast ≥ 4.5 z tłem kart). */
function czytelny(c: RGB): RGB {
  let k = c;
  // czyste, ciemne barwy (granat, bordo, butelkowa zieleń) najpierw „podkręcamy” w jasności HSV, potem mieszamy z bielą
  const mx = Math.max(...k);
  if (mx > 0 && mx < 200) k = k.map((x) => (x * 200) / mx) as RGB;
  for (let i = 0; i < 12 && kontrast(k, TLO_GRY) < 4.5; i++) k = miesz(k, 255, 0.12);
  return k;
}

export interface PaletaKlubu {
  /** główny akcent (czytelny na ciemnym tle) */ akcent: string;
  /** drugi akcent (nagłówki sekcji, paski) */ akcent2: string;
  /** tekst na przycisku w kolorze akcentu */ naAkcencie: string;
  /** przyciemniony kolor klubu (tła pasków, nagłówka) */ tlo: string;
  /** surowe barwy klubu */ barwy: [string, string];
}

/** Paleta z barw klubu z dbałością o kontrast: z dwóch barw akcentem zostaje ta bardziej „kolorowa” (biel/czerń słabo
 *  nadają się na akcent), ciemna barwa jest rozjaśniana, a tekst na przyciskach dobierany wg kontrastu WCAG. */
export function paletaKlubu(nazwa: string, wlasne?: [string, string]): PaletaKlubu {
  const baza = nazwaPierwszejDruzyny(nazwa) ?? nazwa;
  const [pa, pb] = wlasne ?? barwyKlubu(baza);
  const a = hex(pa), b = hex(pb);
  const chrom = (c: RGB) => nasycenie(c) > 0.28 && Math.max(...c) > 50;
  let glowny: RGB, drugi: RGB;
  if (chrom(a)) { glowny = a; drugi = b; } else if (chrom(b)) { glowny = b; drugi = a; } else { glowny = jasnosc(a) >= jasnosc(b) ? a : b; drugi = glowny === a ? b : a; }
  let akc = chrom(glowny) ? czytelny(glowny) : ([226, 232, 240] as RGB); // biało-czarne → srebro
  // drugi akcent: druga barwa, jeśli kolorowa i odróżnialna; biel → jasny błękit-biel; czerń → jaśniejsza wersja głównego
  let ak2: RGB;
  if (chrom(drugi) && Math.abs(lum(czytelny(drugi)) - lum(akc)) + nasycenie(drugi) > 0.2) ak2 = czytelny(drugi);
  else if (jasnosc(drugi) > 0.75) ak2 = [236, 242, 250];
  else ak2 = miesz(akc, 255, 0.35);
  if (kontrast(akc, ak2) < 1.15 && chrom(glowny)) ak2 = [236, 242, 250];
  // tło: przyciemniona barwa klubu (bardziej „kolorowa” z dwóch), żeby pasek miał jej odcień
  const zrodloTla = chrom(glowny) ? glowny : drugi;
  const mx = Math.max(...zrodloTla) || 1;
  const tlo = zrodloTla.map((x) => (x / mx) * 62 + 6);
  const naAk = kontrast(akc, [17, 17, 17]) >= kontrast(akc, [255, 255, 255]) ? "#111418" : "#ffffff";
  return { akcent: toHex(akc), akcent2: toHex(ak2), naAkcencie: naAk, tlo: toHex(tlo), barwy: [pa, pb] };
}

/** Kolory motywu (zgodność wstecz): tło paska i akcent. Wyłączony motyw → kolory gry. */
export function koloryMotywu(nazwa: string): { tlo: string; akcent: string } {
  if (!motywKlubu()) return { tlo: K.murawa, akcent: K.akcent };
  const p = paletaKlubu(nazwa);
  return { tlo: p.tlo, akcent: p.akcent };
}

/** Kolor akcentu motywu jako zmienna CSS (web) — do stylów `color`/`borderColor`/`backgroundColor` w ekranach kariery.
 *  Poza karierą (zmienne nieustawione) daje złoto gry. NIE doklejać do niego kanału alfa — do tego służą M.akcentMiekki itp. */
const W = Platform.OS === "web";
const v = (nazwa: string, dom: string) => (W ? `var(${nazwa}, ${dom})` : dom);
export const M = {
  akcent: v("--dz-akc", K.akcent),
  akcent2: v("--dz-akc2", K.akcent2),
  naAkcencie: v("--dz-akc-txt", K.naZlocie),
  akcentMiekki: v("--dz-akc-soft", "rgba(255,206,71,0.12)"),
  akcentBrzeg: v("--dz-akc-brzeg", "rgba(255,206,71,0.45)"),
  akcentPoswiata: v("--dz-akc-glow", "rgba(255,206,71,0.35)"),
  tloKlubu: v("--dz-klub-tlo", "#0c1a2c"),
};

/** Akcent motywu z przezroczystością (zamiast doklejania kanału alfa do hexa): w karierze kolor klubu, poza nią złoto gry.
 *  Zaczyna się od var(…), bo react-native-web przepuszcza takie wartości kolorów bez parsowania. */
export const akcentA = (a: number) => (W ? `var(--dz-brak, rgba(var(--dz-akc-rgb, 255,206,71), ${a}))` : `rgba(255,206,71,${a})`);

const uriObrazka = (src: unknown): string | undefined => {
  if (!src) return undefined;
  if (typeof src === "string") return src;
  const o = src as { uri?: string; default?: string };
  return o.uri ?? (typeof o.default === "string" ? o.default : undefined);
};
const escXml = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

/** Znak wodny: herb klubu (obrazek albo prosty proceduralny emblemat w barwach) lekko obrócony, 7% krycia — jako warstwa tła CSS
 *  (jedno tło na ekran: żadnych dodatkowych elementów ani backdrop-filter). */
function warstwaZnakuWodnego(klub: Klub, p: PaletaKlubu): string {
  const uri = klub.herbWlasny || uriObrazka(HERBY[kluczHerbu(klub) ?? ""]);
  let srodek: string;
  if (uri) {
    srodek = `<image href="${escXml(uri)}" x="0" y="0" width="100" height="100" preserveAspectRatio="xMidYMid meet"/>`;
  } else {
    const mono = (klub.skrot || klub.nazwa).replace(/[^A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż0-9]/g, "").slice(0, 3).toUpperCase();
    srodek = `<path d="M50 4 L92 16 V48 C92 74 72 90 50 98 C28 90 8 74 8 48 V16 Z" fill="${p.barwy[0]}" stroke="${p.barwy[1]}" stroke-width="5"/>`
      + `<path d="M50 4 L50 98 C28 90 8 74 8 48 V16 Z" fill="${p.barwy[1]}" opacity="0.55"/>`
      + `<text x="50" y="62" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="28" text-anchor="middle" fill="#fff">${escXml(mono)}</text>`;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><g opacity="0.075" transform="rotate(-14 50 50)">${srodek}</g></svg>`;
  return `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}")`;
}

const ZMIENNE = ["--dz-akc-rgb", "--dz-akc", "--dz-akc2", "--dz-akc-txt", "--dz-akc-soft", "--dz-akc-brzeg", "--dz-akc-glow", "--dz-klub-tlo", "--dz-btn", "--dz-btn-cien", "--dz-btn-brzeg", "--dz-btn-txt-cien", "--dz-chip-cien", "--dz-tint", "--dz-wm", "--dz-wm-size", "--dz-wm-pos"];
let ostatni = "";
/** Ustawia (klub) albo zdejmuje (null) zmienne CSS motywu kariery na <html>. Wywoływane z App przy wejściu/wyjściu z kariery. */
export function zastosujMotyw(klub: Klub | null): void {
  if (!W || typeof document === "undefined") return;
  const el = document.documentElement;
  const klucz = klub && motywKlubu() ? `${klub.nazwa}|${klub.barwyWlasne?.join() ?? ""}|${klub.herb ?? ""}|${(klub.herbWlasny ?? "").length}|${znakWodnyWl() ? 1 : 0}` : "";
  if (klucz === ostatni) return;
  ostatni = klucz;
  for (const z of ZMIENNE) el.style.removeProperty(z);
  if (!klucz || !klub) return;
  const p = paletaKlubu(klub.nazwa, klub.barwyWlasne);
  const a = hex(p.akcent), t = hex(p.tlo);
  const ciemny = miesz(a, 0, 0.32), jasny = miesz(a, 255, 0.35);
  const set = (k: string, val: string) => el.style.setProperty(k, val);
  set("--dz-akc-rgb", a.map(Math.round).join(","));
  set("--dz-akc", p.akcent); set("--dz-akc2", p.akcent2); set("--dz-akc-txt", p.naAkcencie);
  set("--dz-akc-soft", rgba(a, 0.13)); set("--dz-akc-brzeg", rgba(a, 0.5)); set("--dz-akc-glow", rgba(a, 0.4));
  set("--dz-klub-tlo", p.tlo);
  set("--dz-btn", `linear-gradient(180deg, ${toHex(jasny)} 0%, ${p.akcent} 34%, ${toHex(miesz(a, 0, 0.12))} 68%, ${toHex(ciemny)} 100%)`);
  set("--dz-btn-cien", `0 5px 0 ${toHex(miesz(a, 0, 0.55))}, 0 12px 20px rgba(0,0,0,0.45), inset 0 2px 0 rgba(255,255,255,0.55), inset 0 -2px 0 rgba(0,0,0,0.18)`);
  set("--dz-btn-brzeg", toHex(miesz(a, 0, 0.4)));
  set("--dz-btn-txt-cien", p.naAkcencie === "#ffffff" ? "0 1px 2px rgba(0,0,0,0.55)" : "0 1px 0 rgba(255,255,255,0.45)");
  set("--dz-chip-cien", `0 2px 0 ${toHex(miesz(a, 0, 0.55))}, 0 0 12px ${rgba(a, 0.45)}, inset 0 1px 0 rgba(255,255,255,0.6)`);
  // poświata w barwach klubu u góry ekranu (pod treścią, nad zdjęciem stadionu)
  set("--dz-tint", `radial-gradient(120% 55% at 50% -8%, ${rgba(t, 0.85)} 0%, ${rgba(t, 0.35)} 45%, rgba(5,8,14,0) 75%)`);
  if (znakWodnyWl()) {
    set("--dz-wm", warstwaZnakuWodnego(klub, p));
    set("--dz-wm-size", "min(118vw, 620px) min(118vw, 620px)");
    set("--dz-wm-pos", "right -22vw bottom 6%");
  }
}
