// Emblemat oprawy Superpucharu UEFA (paczka P3) — ORYGINALNY projekt gry: tarcza z sylwetką pucharu i dwiema gwiazdami
// (dwa trofea, które spotykają się w tym meczu: LM i LE), barwy z identyfikacji LM (granat, srebro) i LE (pomarańcz).
// Bez logotypu UEFA i bez kopii znaku rozgrywek. Czysty TS: zwraca gotowe SVG jako data-URI (działa w UI web i natywnym przez
// react-native-svg / Image, w belce TV, na nośnikach stadionu i w tabeli map oznaczeń).
const GRANAT = "#050a2b", GRANAT2 = "#14204f", SREBRO = "#c9d3e3", POMARANCZ = "#f14d04";

/** P6: położenie i szerokość napisów emblematu (linia bazowa y, szerokość tekstu) — pole ochronne wewnątrz lamówki tarczy. */
export const POLE_NAPISU_SUPERPUCHARU = { y1: 141, szer1: 80, wys1: 9, y2: 156, szer2: 62, wys2: 8 } as const;
/** P6: x wewnętrznej lamówki tarczy (prawa strona) na wysokości y — ta sama krzywa co w SVG (C146 140 118 168 82 185). */
export function brzegLamowkiSuperpucharu(y: number): number {
  if (y <= 98) return 146;
  const b = (p0: number, p1: number, p2: number, p3: number, t: number) => (1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t * t * p2 + t ** 3 * p3;
  let lo = 0, hi = 1; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (b(98, 140, 168, 185, m) < y) lo = m; else hi = m; }
  return b(146, 146, 118, 82, (lo + hi) / 2);
}
const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;");
/** SVG emblematu (proporcja 0,82). `rok` — rok edycji pod nazwą. */
export function svgEmblematuSuperpucharuUefa(rok?: number): string {
  const W = 164, H = 200;
  const gw = (cx: number, cy: number, r: number) => { const p: string[] = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r; p.push(`${(cx + Math.cos(a) * rr).toFixed(1)},${(cy + Math.sin(a) * rr).toFixed(1)}`); } return `<polygon points="${p.join(" ")}" fill="${POMARANCZ}"/>`; };
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`
    + `<defs><linearGradient id="t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${GRANAT2}"/><stop offset="1" stop-color="${GRANAT}"/></linearGradient>`
    + `<linearGradient id="s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="${SREBRO}"/><stop offset="1" stop-color="#8a97ad"/></linearGradient></defs>`
    // tarcza
    + `<path d="M82 4 L156 24 L156 98 C156 146 124 178 82 196 C40 178 8 146 8 98 L8 24 Z" fill="url(#t)" stroke="url(#s)" stroke-width="5"/>`
    + `<path d="M82 14 L146 31 L146 98 C146 140 118 168 82 185 C46 168 18 140 18 98 L18 31 Z" fill="none" stroke="${POMARANCZ}" stroke-width="1.6" opacity=".9"/>`
    // puchar (oryginalna sylwetka: czasza z dwoma uchwytami-łukami, smukła noga, dwustopniowa podstawa)
    + `<path d="M58 46 H106 C106 74 98 90 82 96 C66 90 58 74 58 46 Z" fill="url(#s)"/>`
    + `<path d="M58 52 C42 52 40 74 60 80" fill="none" stroke="url(#s)" stroke-width="5" stroke-linecap="round"/>`
    + `<path d="M106 52 C122 52 124 74 104 80" fill="none" stroke="url(#s)" stroke-width="5" stroke-linecap="round"/>`
    + `<rect x="78" y="95" width="8" height="18" fill="url(#s)"/><rect x="68" y="112" width="28" height="6" rx="1.5" fill="url(#s)"/><rect x="62" y="118" width="40" height="7" rx="1.5" fill="url(#s)"/>`
    + gw(40, 46, 7) + gw(124, 46, 7)
    // P6 (punkt 59): napisy w POLU OCHRONNYM tarczy — wewnętrzna lamówka na wysokości napisu ma x ≈ 134–139 (krzywa Béziera
    // dolnej części tarczy), więc „SUPERPUCHAR” ma stałą szerokość 80 (42–122) i stoi wyżej; „UEFA rok” węższy (≤ 64: 50–114).
    // Margines ≥ 10 jednostek od lamówki sprawdza scripts/paczka-p6/tester.ts (POLE_NAPISU_SUPERPUCHARU).
    + `<text x="82" y="${POLE_NAPISU_SUPERPUCHARU.y1}" text-anchor="middle" font-family="Arial Black,Arial,Helvetica,sans-serif" font-weight="900" font-size="11.5" letter-spacing=".2" textLength="${POLE_NAPISU_SUPERPUCHARU.szer1}" lengthAdjust="spacingAndGlyphs" fill="#ffffff">SUPERPUCHAR</text>`
    + `<text x="82" y="${POLE_NAPISU_SUPERPUCHARU.y2}" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="700" font-size="10.5" letter-spacing="1.5"${rok ? ` textLength="${POLE_NAPISU_SUPERPUCHARU.szer2}" lengthAdjust="spacingAndGlyphs"` : ""} fill="${SREBRO}">UEFA${rok ? ` ${esc(String(rok))}` : ""}</text>`
    + `</svg>`;
}
export function uriEmblematuSuperpucharuUefa(rok?: number): { uri: string; prop: number } {
  return { uri: "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgEmblematuSuperpucharuUefa(rok)), prop: 164 / 200 };
}
export const BARWY_SUPERPUCHARU_UEFA = { granat: GRANAT, granat2: GRANAT2, srebro: SREBRO, pomarancz: POMARANCZ };
