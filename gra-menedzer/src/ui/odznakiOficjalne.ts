// Odznaki rozgrywek na rękaw i śliniak WIERNE oryginałom tam, gdzie kształt da się pewnie odtworzyć (8.12, polecenie użytkownika):
//  • Liga Mistrzów — starball z pliku Wikimedia Commons (src/data/znakiRozgrywek.ts) na białej odznace z czarną krawędzią
//    (od 2024/25 odznaka dostała czarną obwódkę dla kontrastu); obrońca trofeum / wielokrotny zwycięzca — liczba triumfów nad
//    starballem (od 2021/22 liczba tytułów na odznace zamiast osobnej odznaki na lewym rękawie);
//  • Liga Konferencji — trofeum z zielonymi łukami z logo 2024 (Commons) na białej odznace;
//  • Liga Europy — trofeum z pomarańczowym sześciokątem z logo 2024 (Commons) na białej odznace (bez pliku — sam napis);
//  • kampania UEFA w rozgrywkach klubowych — UEFA Foundation for Children (zastąpiła RESPECT od 2021/22), poziomy pasek pod
//    odznaką rozgrywek na prawym rękawie;
//  • STS Puchar Polski / Superpuchar Polski / śliniak STS — PRAWDZIWE logotypy (zgłoszenie #1161: wymyślony znak na rękawie),
//    wycięte bez tła z publikacji PZPN: logo STS PP i znak STS z komunikatu PZPN 19.08.2025 (pzpn.pl, art. 13050, grafika 17818),
//    zgodne z księgą znaku PP PZPN (sygnet piłki z wstęgami); Superpuchar — forma podstawowa (pion) z Księgi znaku Superpuchar
//    Polski PZPN 2021, ten sam znak na paterze STS Superpucharu 2026 (pzpn.pl 23.06.2026). Pliki: assets/naszywki/*.png
//    (scripts/naszywki-wektor/README.md → „Logotypy z publikacji PZPN”). Od 1.6 logo STS PP (Superpuchar: jego logo) także NA
//    PRZODZIE pod kołnierzykiem — PZPN: „updated logos … on the sleeve and front of the shirt”; sam znak STS (sts_znak.png)
//    zostaje tylko jako zapas dla emblematu typu „sponsor STS”. Weryfikacja na 2026/27 (15.12.2026): brak nowej grafiki —
//    pzpn.pl/en art. 2025-08-19 „STS Becomes Title Sponsor…” (umowa na 3 sezony → 2025/26–2027/28, nazwa „STS Puchar Polski”
//    w rozgrywkach 2026/27), Księga znaku PP PZPN (site_content/903/6711, 06.2025 — ten sam sygnet), Superpuchar: księga
//    znaku 4221 nadal jedyna na pzpn.pl/federacja/ksiega-znakow-pzpn; pliki bez zmian;
//  • odznaka zwycięzcy EURO (UEFA Equipment Regulations 2026 art. 39.01);
//  • reprezentacje — Liga Narodów (obrońca: TITLE HOLDER, finały: FINALS), European Qualifiers, EURO, el. i turniej MŚ FIFA:
//    oficjalne napisy rozgrywek (po angielsku, jak na odznakach) w barwach rozgrywek; bez wymyślonych symboli (logotypy LN,
//    European Qualifiers i MŚ 2030 niedostępne do pewnego odtworzenia).
// Każda odznaka to kształt znaku z jego własnym polem — bez dodatkowej plakietki; SVG ostre w każdej skali.
// Źródła: scripts/naszywki-wektor/README.md (lista), generatorNaszywek/zrodla.ts.
import type { Emblemat } from "../engine/generatorNaszywek";
import { PUCHAR_LE, PUCHAR_LK, STARBALL, type ZnakWarstw } from "../data/znakiRozgrywek";
import { uriZasobu } from "./uriZasobu";

type Obraz = { uri: string; prop: number };
const hasz = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
/** znacznik treści na końcu (klucze pamięci tekstur strojów 3D biorą końcówkę uri) */
const uri = (svg: string) => "data:image/svg+xml;charset=utf-8," + encodeURIComponent(`${svg}<!--of${hasz(svg)}-->`);
const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const FONT = `font-family="Arial Black,Arial,Helvetica,sans-serif" font-weight="900"`;
const FONT2 = `font-family="Arial,Helvetica,sans-serif" font-weight="700"`;
const svg = (W: number, H: number, tresc: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${tresc}</svg>`;
const napis = (x: number, y: number, t: string, fs: number, kolor: string, gruby = true, ls = 0) =>
  `<text x="${x}" y="${y.toFixed(1)}" text-anchor="middle" ${gruby ? FONT : FONT2} font-size="${fs.toFixed(1)}" letter-spacing="${ls}" fill="${kolor}">${esc(t)}</text>`;
/** rozmiar czcionki mieszczący tekst w szerokości (wersaliki Arial Black ≈ 0,72 em) */
const dopasuj = (t: string, w: number, max: number, gr = 0.72) => Math.max(5, Math.min(max, w / Math.max(1, t.length * gr)));
const PAMIEC = new Map<string, Obraz>();
const zPamieci = (k: string, f: () => Obraz) => { let o = PAMIEC.get(k); if (!o) { o = f(); PAMIEC.set(k, o); } return o; };

/** Znak z warstw (trofeum) wpisany w prostokąt (x, y, w, h), wyśrodkowany. */
function znakWarstw(z: ZnakWarstw, x: number, y: number, w: number, h: number): string {
  const s = Math.min(w / z.w, h / z.h), dx = x + (w - z.w * s) / 2, dy = y + (h - z.h * s) / 2;
  return `<g transform="translate(${dx.toFixed(2)} ${dy.toFixed(2)}) scale(${s.toFixed(4)})">${z.warstwy.map(([k, d]) => `<path fill="${k}" fill-rule="evenodd" d="${d}"/>`).join("")}</g>`;
}
/** Plakietka liczby triumfów nad odznaką (obrońca / wielokrotny zwycięzca). */
const tabLiczby = (W: number, n: number, tlo: string, kolor: string, obw: string) =>
  `<rect x="${W / 2 - 17}" y="1.5" width="34" height="21" rx="10.5" fill="${tlo}" stroke="${obw}" stroke-width="2.5"/>` + napis(W / 2, 17.6, String(n), n > 9 ? 14 : 15, kolor);

/** Liga Mistrzów: OKRĄGŁA odznaka — piłka z czarnymi gwiazdami na bieli w czarnym brzegu; u wielokrotnego zwycięzcy liczba na środku piłki (biała, czarny kontur). 2.2.0 (5.20): dotąd był to
 *  zaokrąglony kwadrat z małym granatowym znakiem — wygląd ze zdjęć odznak 2026/27 (uefa.com, „Champions League debut patch to be introduced for 2026/27 season”). */
function odzLM(liczba?: number, debiut = false): Obraz {
  return zPamieci(`lm:${liczba ?? ""}${debiut ? ":debiut" : ""}`, () => {
    // P3 (pkt 52): debiut w LM od 2026/27 — niebieski element „DEBUT” zachodzący na dół piłki (tylko w pierwszym występie zawodnika w LM, potem zdejmowany)
    const W = 100, s = 90 / STARBALL.w, o = (W - STARBALL.w * s) / 2;
    const kolo = `<circle cx="50" cy="50" r="48.4" fill="#ffffff" stroke="#0c0c0c" stroke-width="3.2"/><path fill="#0c0c0c" transform="translate(${o.toFixed(2)} ${o.toFixed(2)}) scale(${s.toFixed(4)})" d="${STARBALL.d}"/>`;
    const nr = liczba ? `<text x="50" y="${liczba > 9 ? 62 : 64}" text-anchor="middle" ${FONT} font-size="${liczba > 9 ? 34 : 40}" fill="#ffffff" stroke="#0c0c0c" stroke-width="3.4" paint-order="stroke" stroke-linejoin="round">${liczba}</text>` : "";
    const deb = debiut ? `<path d="M27 70 H73 Q79 70 78.6 76 L78 84 Q77.4 88 73 90 Q50 99 27 90 Q22.6 88 22 84 L21.4 76 Q21 70 27 70 Z" fill="#123f8f"/><path d="M29 73.2 H71 Q75.4 73.2 75.1 77 L74.7 83 Q74.3 86 71 87.4 Q50 95.4 29 87.4 Q25.7 86 25.3 83 L24.9 77 Q24.6 73.2 29 73.2 Z" fill="#1f9be8" stroke="#8fd3ff" stroke-width="0.9"/>`
      + `<text x="50" y="87" text-anchor="middle" ${FONT} font-style="italic" font-size="14.5" textLength="38" lengthAdjust="spacingAndGlyphs" fill="#ffffff" stroke="#123f8f" stroke-width="1.6" paint-order="stroke">DEBUT</text>` : "";
    return { uri: uri(svg(W, W, kolo + nr + deb)), prop: 1 };
  });
}
/** Liga Europy (logo 2024: czarne trofeum i pomarańczowy sześciokąt) — jak LK: znak na białej odznace z czarną krawędzią. */
function odzLE(liczba?: number): Obraz {
  return zPamieci(`le:${liczba ?? ""}`, () => {
    const W = 100, top = liczba ? 12 : 0, H = 100 + top, POM = "#ff6900";
    let t = `<rect x="1.75" y="${top + 1.75}" width="96.5" height="96.5" rx="16" fill="#ffffff" stroke="#111111" stroke-width="3.5"/>`;
    t += PUCHAR_LE ? znakWarstw(PUCHAR_LE, 12, top + 9, 76, 82) : napis(50, top + 34, "UEFA", 13, POM, true, 2) + napis(50, top + 58, "EUROPA", dopasuj("EUROPA", 80, 20), "#111111") + napis(50, top + 80, "LEAGUE", dopasuj("LEAGUE", 80, 20), "#111111");
    if (liczba) t += tabLiczby(W, liczba, POM, "#111111", "#111111");
    return { uri: uri(svg(W, H, t)), prop: W / H };
  });
}
/** Liga Konferencji (logo 2024: czarne trofeum i zielone łuki). */
function odzLK(liczba?: number): Obraz {
  return zPamieci(`lk:${liczba ?? ""}`, () => {
    const W = 100, top = liczba ? 12 : 0, H = 100 + top;
    let t = `<rect x="1.75" y="${top + 1.75}" width="96.5" height="96.5" rx="16" fill="#ffffff" stroke="#111111" stroke-width="3.5"/>`;
    t += PUCHAR_LK ? znakWarstw(PUCHAR_LK, 12, top + 9, 76, 82) : napis(50, top + 46, "CONFERENCE", dopasuj("CONFERENCE", 84, 14), "#111111") + napis(50, top + 66, "LEAGUE", 16, "#01b223");
    if (liczba) t += tabLiczby(W, liczba, "#01b223", "#ffffff", "#111111");
    return { uri: uri(svg(W, H, t)), prop: W / H };
  });
}
/** Kampania UEFA w rozgrywkach klubowych: UEFA Foundation for Children (pasek ≈ 100 × 31 mm pod odznaką rozgrywek). */
function odzFundacja(): Obraz {
  return zPamieci("fund", () => {
    const W = 160, H = 50, GR = "#0b1d4f";
    const t = `<rect x="1.5" y="1.5" width="${W - 3}" height="${H - 3}" rx="9" fill="#ffffff" stroke="${GR}" stroke-width="3"/>` +
      napis(W / 2, 24, "UEFA FOUNDATION", dopasuj("UEFA FOUNDATION", W - 22, 15), GR, true, 0.4) + napis(W / 2, 40, "for children", 12, GR, false, 0.6);
    return { uri: uri(svg(W, H, t)), prop: W / H };
  });
}
/** Prawdziwe logotypy z publikacji PZPN i UEFA (PNG bez tła; z własnym polem znaku, poza znakiem PZPN). */
const PNG_OFICJALNE = {
  pp: [require("../../assets/naszywki/sts_puchar_polski.png"), 229 / 400],
  superpuchar: [require("../../assets/naszywki/superpuchar_polski.png"), 351 / 400],
  sts: [require("../../assets/naszywki/sts_znak.png"), 1],
  // znak PZPN (bordowy, z PDF „LOGO PZPN Bordowe”, pzpn.pl → Materiały do pobrania → Logotypy PZPN; zgodny z Księgą znaku PZPN 2023)
  pzpn: [require("../../assets/naszywki/pzpn_znak.png"), 265 / 400],
  // UEFA Foundation for Children — prawdziwe logo z uefafoundation.org (plik fondationuefa.org, 205×73) na białym polu naszywki
  fundacja: [require("../../assets/naszywki/uefa_foundation.png"), 442 / 178],
} as const;
/** Kolor znaku PZPN (bordo z PDF związku) — obwódka haftu na tkaninie w tym samym kolorze. */
export const KOLOR_PZPN = "#8d181c";
/** Znak PZPN bez tła (zapas: rozgrywki bez emblematu ligi i bez znaku wojewódzkiego ZPN). */
export const logoPzpnZnak = (): Obraz | null => logoPliku("pzpn");
function logoPliku(k: keyof typeof PNG_OFICJALNE): Obraz | null {
  const [src, prop] = PNG_OFICJALNE[k]; const u = uriZasobu(src); return u ? { uri: u, prop } : null;
}
/** Odznaka zwycięzcy EURO (art. 39.01): złota, z rokiem turnieju. */
function odzZwyciezcaEuro(rok?: number): Obraz {
  return zPamieci(`zwE:${rok ?? ""}`, () => {
    const W = 100, H = 100, ZL = "#d9b54a", ZC = "#6e5410";
    const t = `<circle cx="50" cy="50" r="47.5" fill="${ZL}" stroke="${ZC}" stroke-width="4"/><circle cx="50" cy="50" r="38" fill="none" stroke="${ZC}" stroke-width="1.5"/>` +
      napis(50, 40, "UEFA EURO", 12.5, ZC, true, 0.5) + napis(50, 62, rok ? String(rok) : "", 21, "#ffffff") + napis(50, 77, "WINNER", 11, ZC, true, 1.2);
    return { uri: uri(svg(W, H, t)), prop: 1 };
  });
}

/** Odznaka reprezentacji z oficjalnym napisem rozgrywek (napisy jak na prawdziwych odznakach — po angielsku; bez wymyślonych
 *  symboli): pole w barwach rozgrywek, krawędź, 2–3 wiersze, rok turnieju; wariant — wstęga (FINALS / TITLE HOLDER / WINNER). */
function odzKadry(klucz: string, wiersze: string[], tlo: string, akcent: string, napisK: string, rok?: number, wstega?: string): Obraz {
  return zPamieci(`k:${klucz}:${rok ?? ""}:${wstega ?? ""}`, () => {
    const W = 100, H = wstega ? 112 : 100;
    let t = `<rect x="1.75" y="1.75" width="96.5" height="96.5" rx="16" fill="${tlo}" stroke="${akcent}" stroke-width="3.5"/>`;
    const n = wiersze.length + (rok ? 1 : 0), krok = n >= 4 ? 17 : 20, y0 = 50 - ((n - 1) * krok) / 2 + 6;
    wiersze.forEach((w, i) => { t += napis(50, y0 + i * krok, w, i === 0 && wiersze.length > 1 ? Math.min(12, dopasuj(w, 78, 12)) : dopasuj(w, 82, 17), i === 0 && wiersze.length > 1 ? akcent : napisK, true, i === 0 ? 1 : 0.3); });
    if (rok) t += napis(50, y0 + wiersze.length * krok, String(rok), 15, akcent, true, 1);
    if (wstega) t += `<path d="M6,96 H94 L88,104 L94,111 H6 L12,104 Z" fill="${akcent}"/>` + napis(50, 107.6, wstega, dopasuj(wstega, 70, 9), tlo, true, 1);
    return { uri: uri(svg(W, H, t)), prop: W / H };
  });
}

/** Odznaka rozgrywek wierna oryginałowi albo null (wtedy obraz z odznakaRekawa — własne wzory pozostałych rozgrywek). */
export function uriZnakuOficjalnego(e: Extract<Emblemat, { typ: "odznaka" }>): Obraz | null {
  const n = e.wariant ? e.liczba ?? 1 : undefined;
  switch (e.wzor) {
    case "lm": return odzLM(n, !!e.debiut);
    case "le": return odzLE(n);
    case "lk": return odzLK(n);
    case "uefaFundacja": return logoPliku("fundacja") ?? odzFundacja();
    case "pp": return logoPliku("pp");
    case "superpuchar": return logoPliku("superpuchar");
    case "zwyciezcaEuro": return odzZwyciezcaEuro(e.rok);
    // reprezentacje (kadra A): barwy rozgrywek jak dotąd w grze, napisy oficjalne
    case "ln": return e.wariant === "obronca" ? odzKadry("lnO", ["UEFA", "NATIONS", "LEAGUE"], "#d9b54a", "#1d1f24", "#1d1f24", e.rok, "TITLE HOLDER") : odzKadry("ln", ["UEFA", "NATIONS", "LEAGUE"], "#1d1f24", "#14b8a6", "#ffffff");
    case "lnFinaly": return odzKadry("lnF", ["UEFA", "NATIONS", "LEAGUE"], e.wariant === "obronca" ? "#d9b54a" : "#1d1f24", e.wariant === "obronca" ? "#1d1f24" : "#14b8a6", e.wariant === "obronca" ? "#1d1f24" : "#ffffff", undefined, "FINALS");
    case "elEuro": return odzKadry("elE", ["UEFA", "EUROPEAN", "QUALIFIERS"], "#0b1d4f", "#c0c6d0", "#ffffff", e.rok);
    case "euro": return odzKadry("euro", ["UEFA", "EURO"], "#1d3fa8", "#d9b54a", "#ffffff", e.rok);
    case "elMs": return odzKadry("elMs", ["FIFA", "WORLD CUP", "QUALIFIERS"], "#0b5d3b", "#d9b54a", "#ffffff", e.rok);
    case "ms": return odzKadry("ms", ["FIFA", "WORLD CUP"], "#6d0f2a", "#d9b54a", "#ffffff", e.rok);
    default: return null;
  }
}
/** Znak prawdziwego sponsora rozgrywek na śliniak (STS) albo null. */
export function znakOficjalnySponsora(nazwa: string): Obraz | null {
  return /^sts$/i.test(nazwa.trim()) ? logoPliku("sts") : null;
}
