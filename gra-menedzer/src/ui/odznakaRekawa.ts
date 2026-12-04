// Generator odznak tekstowych na rękaw/pierś (SVG, własne oryginalne wzory — bez chronionych logotypów rozgrywek).
// Rodzaje dobierane z treści naszywki:
//  • rozgrywki reprezentacji (EL. ME, EL. MŚ, LIGA NARODÓW, TURNIEJ) — granatowy herb-tarcza z wieńcem gwiazd, piłką i 2 wierszami;
//  • kampania (RESPECT) — plakietka z wordmarkiem i wielobarwną belką (układ jak odznaki kampanii UEFA, wzór własny);
//  • jubileusz („100 LAT”) — złota rozeta z wawrzynem;
//  • data okolicznościowa („11.11”) — biało-czerwona tarcza;
//  • rozgrywki bez emblematu w zasobach (np. „KLASA B”) — plakietka ligowa z piłką i nazwą w 1–2 wierszach.
// Wszystko deterministyczne (bez losowości), czytelne na rękawie: tekst główny ≥ 26% wysokości odznaki, kontrast WCAG ≥ 4.5.
import { kontrast, type Emblemat } from "../engine/generatorNaszywek";

const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const FONT = `font-family="Arial Black,Arial,Helvetica,sans-serif" font-weight="900"`;
const FONT2 = `font-family="Arial,Helvetica,sans-serif" font-weight="700"`;
/** FNV-1a — znacznik treści doklejany na końcu obrazu (komentarz po elemencie głównym SVG): klucze pamięci podręcznej strojów 3D
 *  biorą KOŃCÓWKĘ uri, a wszystkie odznaki kończyły się tak samo („</text></svg>”) — różniły się tylko długością. */
const hasz = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
const uri = (svg: string) => "data:image/svg+xml;charset=utf-8," + encodeURIComponent(`${svg}<!--o${hasz(svg)}-->`);
const napisNa = (tlo: string) => (kontrast(tlo, "#ffffff") >= kontrast(tlo, "#111111") ? "#ffffff" : "#111111");

/** Szerokość tekstu Arial Black (przybliżenie, em ≈ 0.72 dla wersalików). */
const szer = (t: string, fs: number, gr = 0.72) => t.length * fs * gr;
/** Rozmiar czcionki, by tekst zmieścił się w szerokości w. */
const dopasuj = (t: string, w: number, max: number, gr = 0.72) => Math.max(6, Math.min(max, w / Math.max(1, t.length * gr)));

function gwiazda(cx: number, cy: number, r: number, kolor: string): string {
  const p: string[] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.42 : r;
    p.push(`${(cx + Math.cos(a) * rr).toFixed(2)},${(cy + Math.sin(a) * rr).toFixed(2)}`);
  }
  return `<polygon points="${p.join(" ")}" fill="${kolor}"/>`;
}

/** Piłka (klasyczna łaciata) — ikona odznak. */
function pilka(cx: number, cy: number, r: number, jasna: string, ciemna: string): string {
  const pent = (x: number, y: number, rr: number, obr: number) => {
    const p: string[] = [];
    for (let i = 0; i < 5; i++) { const a = obr + (i * 2 * Math.PI) / 5; p.push(`${(x + Math.cos(a) * rr).toFixed(2)},${(y + Math.sin(a) * rr).toFixed(2)}`); }
    return `<polygon points="${p.join(" ")}" fill="${ciemna}"/>`;
  };
  let s = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${jasna}" stroke="${ciemna}" stroke-width="${(r * 0.08).toFixed(2)}"/>`;
  s += pent(cx, cy, r * 0.32, -Math.PI / 2);
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
    s += pent(cx + Math.cos(a) * r * 0.86, cy + Math.sin(a) * r * 0.86, r * 0.26, a + Math.PI);
  }
  return `<g clip-path="url(#kp)"><clipPath id="kp"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath>${s}</g>`;
}

/** Odznaka rozgrywek reprezentacji: tarcza 100×120. */
function odznakaReprezentacji(tekst: string, tlo: string, kolor: string): { uri: string; prop: number } {
  const W = 100, H = 118;
  const opis: Record<string, [string, string, number]> = {
    "EL. ME": ["ELIMINACJE", "EURO", 12],
    "EL. MŚ": ["ELIMINACJE", "MUNDIAL", 10],
    "LIGA NARODÓW": ["LIGA", "NARODÓW", 8],
    "TURNIEJ": ["TURNIEJ", "FINAŁOWY", 12],
  };
  const [w1, w2, n] = opis[tekst] ?? [tekst.split(" ")[0], tekst.split(" ").slice(1).join(" ") || "", 10];
  const zloto = "#d9b54a";
  const tarcza = `M6,6 H94 V62 C94,92 72,106 50,114 C28,106 6,92 6,62 Z`;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`;
  s += `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${tlo}"/><stop offset="1" stop-color="#050d26"/></linearGradient></defs>`;
  s += `<path d="${tarcza}" fill="#c0c6d0"/><path d="M10,10 H90 V62 C90,88 70,101 50,109 C30,101 10,88 10,62 Z" fill="url(#g)"/>`;
  // wieniec gwiazd wokół piłki
  const cx = 50, cy = 36, R = 21;
  for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i * 2 * Math.PI) / n; s += gwiazda(cx + Math.cos(a) * R, cy + Math.sin(a) * R, 3.4, zloto); }
  s += pilka(cx, cy, 12, "#ffffff", tlo);
  const f1 = dopasuj(w1, 66, 13), f2 = dopasuj(w2, 58, 17, 0.78);
  s += `<text x="50" y="${71 + f1 * 0.35}" text-anchor="middle" ${FONT2} font-size="${f1.toFixed(1)}" letter-spacing="0.6" fill="${zloto}">${esc(w1)}</text>`;
  if (w2) s += `<text x="50" y="${88 + f2 * 0.36}" text-anchor="middle" ${FONT} font-size="${f2.toFixed(1)}" fill="${kolor}">${esc(w2)}</text>`;
  s += `</svg>`;
  return { uri: uri(s), prop: W / H };
}

/** Odznaki kampanii — każda inna (kolor, układ): RESPECT — biała plakietka z wielobarwną belką; NO TO RACISM — czarna z czerwonym
 *  paskiem i przekreślonym kołem; #EQUALGAME — biała z dużym krzyżykiem „#” w barwach; FAIR PLAY — zielona z uściskiem dłoni (dwie piłki);
 *  NO DISCRIMINATION — niebieska. Wzory własne (bez znaków kampanii organizatorów). */
function odznakaKampanii(tekst: string, tlo: string, kolor: string): { uri: string; prop: number } {
  const W = 150, H = 54;
  const pas = ["#e4002b", "#ff8200", "#ffd100", "#43b02a", "#0085ca", "#6d2077"];
  const war: Record<string, { tlo: string; kolor: string; ikona?: "kolo" | "hasz" | "rece" }> = {
    "NO TO RACISM": { tlo: "#111111", kolor: "#ffffff", ikona: "kolo" }, "#EQUALGAME": { tlo: "#ffffff", kolor: "#111111", ikona: "hasz" },
    "FAIR PLAY": { tlo: "#1f7a3a", kolor: "#ffffff", ikona: "rece" }, "NO DISCRIMINATION": { tlo: "#0b4ea2", kolor: "#ffffff" },
  };
  const v = war[tekst] ?? { tlo, kolor };
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`;
  s += `<rect x="1.5" y="1.5" width="${W - 3}" height="${H - 3}" rx="9" fill="${v.tlo}" stroke="${v.kolor}" stroke-width="3"/>`;
  const x0 = v.ikona ? 42 : 13, szerT = W - x0 - 12;
  if (v.ikona === "kolo") s += `<circle cx="24" cy="${H / 2}" r="13" fill="none" stroke="#e4002b" stroke-width="4"/><line x1="15" y1="${H / 2 + 9}" x2="33" y2="${H / 2 - 9}" stroke="#e4002b" stroke-width="4"/>`;
  if (v.ikona === "hasz") ["#e4002b", "#0085ca", "#43b02a", "#ffd100"].forEach((c, i) => { s += i < 2 ? `<rect x="${15 + i * 10}" y="12" width="5" height="30" fill="${c}"/>` : `<rect x="9" y="${18 + (i - 2) * 12}" width="32" height="5" fill="${c}"/>`; });
  if (v.ikona === "rece") s += pilka(17, H / 2, 9, "#ffffff", "#1f7a3a") + pilka(31, H / 2, 9, "#ffffff", "#1f7a3a");
  const t = tekst.replace(/^#/, v.ikona === "hasz" ? "" : "#");
  const wiersze = t.length > 11 && t.includes(" ") ? wierszeOdznaki(t, 9) : [t];
  const fs = Math.min(...wiersze.map((w) => dopasuj(w, szerT, wiersze.length > 1 ? 17 : 30, 0.78)));
  wiersze.forEach((w, i) => { s += `<text x="${x0 + szerT / 2}" y="${(wiersze.length > 1 ? 22 + i * fs * 1.05 : 10 + fs * 0.92).toFixed(1)}" text-anchor="middle" ${FONT} font-size="${fs.toFixed(1)}" letter-spacing="0.5" fill="${v.kolor}">${esc(w)}</text>`; });
  if (tekst === "RESPECT" || !war[tekst]) { const bw = (W - 30) / pas.length; pas.forEach((c, i) => { s += `<rect x="${(15 + i * bw).toFixed(2)}" y="${H - 13}" width="${(bw + 0.3).toFixed(2)}" height="5" fill="${c}"/>`; }); }
  if (tekst === "NO TO RACISM") s += `<rect x="${x0}" y="${H - 12}" width="${szerT}" height="4" fill="#e4002b"/>`;
  s += `</svg>`;
  return { uri: uri(s), prop: W / H };
}

/** Jubileusz („100 LAT”): złota rozeta z wawrzynem, 100×100. */
function odznakaJubileuszu(tekst: string, tlo: string, kolor: string): { uri: string; prop: number } {
  const [liczba, ...reszta] = tekst.split(" ");
  const W = 100;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${W}" viewBox="0 0 ${W} ${W}">`;
  s += `<circle cx="50" cy="50" r="48" fill="#7a5c10"/><circle cx="50" cy="50" r="44" fill="${tlo}"/>`;
  // wawrzyn: listki po łuku z obu stron
  for (const str of [-1, 1]) for (let i = 0; i < 7; i++) {
    const a = Math.PI / 2 + str * (0.5 + i * 0.32), x = 50 + Math.cos(a) * 36, y = 50 + Math.sin(a) * 36;
    s += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="3" ry="6.5" fill="#5a420a" transform="rotate(${((a * 180) / Math.PI + 90 + str * 25).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
  }
  const f = dopasuj(liczba, 52, 34, 0.7);
  s += `<text x="50" y="${50 + f * 0.25}" text-anchor="middle" ${FONT} font-size="${f.toFixed(1)}" fill="${kolor}">${esc(liczba)}</text>`;
  if (reszta.length) s += `<text x="50" y="76" text-anchor="middle" ${FONT} font-size="13" letter-spacing="1.5" fill="${kolor}">${esc(reszta.join(" "))}</text>`;
  s += gwiazda(50, 17, 5, kolor) + `</svg>`;
  return { uri: uri(s), prop: 1 };
}

/** Data okolicznościowa („11.11”): tarcza biało-czerwona, 90×100. */
function odznakaDaty(tekst: string, tlo: string, kolor: string): { uri: string; prop: number } {
  const W = 90, H = 100;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`;
  s += `<path d="M4,4 H86 V56 C86,80 66,92 45,97 C24,92 4,80 4,56 Z" fill="${kolor}"/>`;
  s += `<path d="M9,9 H81 V40 H9 Z" fill="${tlo}"/>`;
  const f = dopasuj(tekst, 64, 26, 0.7);
  s += `<text x="45" y="${33}" text-anchor="middle" ${FONT} font-size="${f.toFixed(1)}" fill="${kolor}">${esc(tekst)}</text>`;
  s += gwiazda(45, 66, 12, tlo) + `</svg>`;
  return { uri: uri(s), prop: W / H };
}

/** Dzieli nazwę na 1–2 wiersze (najrówniejszy podział po spacji). */
export function wierszeOdznaki(t: string, maks = 10): string[] {
  if (t.length <= maks || !t.includes(" ")) return [t];
  const sl = t.split(" ");
  let naj: string[] = [t], roz = Infinity;
  for (let i = 1; i < sl.length; i++) {
    const a = sl.slice(0, i).join(" "), b = sl.slice(i).join(" "), r = Math.max(a.length, b.length);
    if (r < roz) { roz = r; naj = [a, b]; }
  }
  return naj;
}

/** Plakietka ligowa (rozgrywki bez emblematu w zasobach): tarcza z piłką i nazwą. */
export function odznakaLigi(nazwa: string, tlo = "#ffffff", kolor = "#1d3557"): { uri: string; prop: number } {
  const w = wierszeOdznaki(nazwa, 9);
  const W = 120, H = 100;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`;
  s += `<rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="14" fill="${tlo}" stroke="${kolor}" stroke-width="4"/>`;
  s += `<rect x="2" y="2" width="${W - 4}" height="30" rx="14" fill="${kolor}"/><rect x="2" y="18" width="${W - 4}" height="14" fill="${kolor}"/>`;
  s += pilka(W / 2, 17, 11, "#ffffff", kolor);
  const fs = Math.min(...w.map((x) => dopasuj(x, W - 18, w.length > 1 ? 24 : 32)));
  const y0 = w.length > 1 ? 58 : 66 + fs * 0.1;
  w.forEach((x, i) => { s += `<text x="${W / 2}" y="${(y0 + i * fs * 1.08).toFixed(1)}" text-anchor="middle" ${FONT} font-size="${fs.toFixed(1)}" fill="${kolor}">${esc(x)}</text>`; });
  s += `</svg>`;
  return { uri: uri(s), prop: W / H };
}

/** Odznaka z tekstu naszywki: dobór wzoru z treści. Kolor napisu korygowany, gdy kontrast < 4.5. */
export function uriOdznakiTekstowej(tekst: string, tlo: string, kolor: string): { uri: string; prop: number } {
  const k = kontrast(tlo, kolor) >= 4.5 ? kolor : napisNa(tlo);
  const t = tekst.trim().toUpperCase();
  if (/^(EL\. ME|EL\. MŚ|LIGA NARODÓW|TURNIEJ)$/.test(t)) return odznakaReprezentacji(t, tlo, k);
  if (t === "RESPECT" || t === "FAIR PLAY" || t === "NO TO RACISM" || t === "#EQUALGAME" || t === "NO DISCRIMINATION") return odznakaKampanii(t, tlo, k);
  if (/^\d+ LAT$/.test(t)) return odznakaJubileuszu(t, tlo, k);
  if (/^\d{1,2}\.\d{1,2}$/.test(t)) return odznakaDaty(t, tlo, k);
  return odznakaLigi(t, tlo, k);
}
