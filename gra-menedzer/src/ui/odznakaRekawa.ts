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
  const id = `kp${Math.round(cx)}x${Math.round(cy)}`;
  return `<g clip-path="url(#${id})"><clipPath id="${id}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath>${s}</g>`;
}

/** Odznaka rozgrywek reprezentacji: tarcza 100×120. */
function odznakaReprezentacji(tekst: string, tlo: string, kolor: string, wiersz2?: string): { uri: string; prop: number } {
  const W = 100, H = 118;
  const opis: Record<string, [string, string, number]> = {
    "EL. ME": ["ELIMINACJE", "EURO", 12],
    "EL. MŚ": ["ELIMINACJE", "MUNDIAL", 10],
    "LIGA NARODÓW": ["LIGA", "NARODÓW", 8],
    "TURNIEJ": ["TURNIEJ", "FINAŁOWY", 12],
  };
  const [w1, w2d, n] = opis[tekst] ?? [tekst.split(" ")[0], tekst.split(" ").slice(1).join(" ") || "", 10];
  const w2 = wiersz2 ?? w2d;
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
/** P3 (pkt 52) — opis meczu finałowego UEFA na piersi nad herbem (UEFA Equipment Regulations 2026 art. 34.01–34.02: data, miasto,
 *  oznaczenia obu drużyn; ≤50 cm², litery ≤2 cm). Haft metaliczny bez tła: u góry drużyny, pod linią z gwiazdką — miasto i data.
 *  Wejście: „FINAŁ · MIASTO · DD.MM.RRRR · A – B” (generatorNaszywek, uefa:final). Ciemny kontur — czytelny na każdej koszulce. */
function opisFinalu(tekst: string, kolor: string): { uri: string; prop: number } {
  const cz = tekst.split(" · ").slice(1);
  const druz = cz.find((x) => x.includes(" – ")) ?? "";
  const reszta = cz.filter((x) => x !== druz).join(" · ");
  const W = 240, H = druz ? 78 : 50, zl = kolor && kolor !== "transparent" ? kolor : ZLOTO;
  const obrys = `stroke="#1a1408" stroke-width="1.6" stroke-linejoin="round" paint-order="stroke"`;
  let s = svgOtw(W, H);
  s += `<defs><linearGradient id="zf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4dc8a"/><stop offset="0.55" stop-color="${zl}"/><stop offset="1" stop-color="${ZLOTO_C}"/></linearGradient></defs>`;
  let y = 4;
  if (druz) { const f = dopasuj(druz, W - 16, 26, 0.74); y += f; s += `<text x="${W / 2}" y="${y.toFixed(1)}" text-anchor="middle" ${FONT} font-size="${f.toFixed(1)}" letter-spacing="0.6" fill="url(#zf)" ${obrys}>${esc(druz)}</text>`; y += 7; }
  // linia z gwiazdką (motyw finału) i napis FINAŁ
  s += `<rect x="14" y="${(y + 4).toFixed(1)}" width="${W / 2 - 40}" height="2" fill="url(#zf)"/><rect x="${W / 2 + 26}" y="${(y + 4).toFixed(1)}" width="${W / 2 - 40}" height="2" fill="url(#zf)"/>`;
  s += `<text x="${W / 2}" y="${(y + 9).toFixed(1)}" text-anchor="middle" ${FONT} font-size="11" letter-spacing="2" fill="url(#zf)" ${obrys}>FINAŁ</text>`;
  y += 14;
  if (reszta) { const f = dopasuj(reszta, W - 30, 19, 0.7); y += f; s += `<text x="${W / 2}" y="${y.toFixed(1)}" text-anchor="middle" ${FONT2} font-size="${f.toFixed(1)}" letter-spacing="1.2" fill="url(#zf)" ${obrys}>${esc(reszta)}</text>`; }
  s += `</svg>`;
  return { uri: uri(s), prop: W / H };
}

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
  if (/^FINAŁ( ·|$)/.test(t)) return opisFinalu(t, kolor);
  if (/^\d{1,2}\.\d{1,2}$/.test(t)) return odznakaDaty(t, tlo, k);
  return odznakaLigi(t, tlo, k);
}

// ————————————————————————— ODZNAKI ROZGRYWEK (własne wzory gry, bez logotypów organizatorów) —————————————————————————
// Każde rozgrywki mają inny kształt, kolor i napis, rozpoznawalne nawet jako kilka pikseli na rękawie miniatury:
//  klubowe: Puchar Polski (biało-czerwona tarcza z pucharem), PP ZPN (granatowy proporczyk ze skrótem związku), Superpuchar (złoty
//  medal z czerwoną szarfą), Liga Mistrzów (granatowy sześciokąt, srebrny puchar i łuk gwiazd), Liga Europy (czarny ośmiokąt,
//  pomarańczowy wazon-puchar), Liga Konferencji (białe koło z zielonym pierścieniem i monogramem), Klubowy MŚ (złoty owal z globem);
//  warianty obrońcy trofeum (złoto + liczba triumfów) i honorowy (wawrzyn + liczba);
//  reprezentacje: Liga Narodów (grafitowy kwadrat z turkusowym pierścieniem; finały — złota wstęga; obrońca — złoty), eliminacje EURO
//  (granatowa tarcza z wieńcem gwiazd), EURO (błękitne koło ze złotym rokiem), eliminacje MŚ (zielony łuk z globem), MŚ (bordowy owal
//  ze złotym globem i pucharem), młodzieżowe ME (proporczyki eliminacji / kapsuły turniejów w barwach kategorii: U-21 fiolet, U-19
//  morski, U-17 pomarańcz), MŚ U-20/U-17 (owale błękitny/limonkowy), kontynentalne (romb w barwach konfederacji z generowanym skrótem),
//  olimpijski (wawrzyn), złota odznaka mistrza świata i gwiazdki nad herbem.
type Obraz = { uri: string; prop: number };
const svgOtw = (W: number, H: number) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`;
const ZLOTO = "#d9b54a", ZLOTO_C = "#8a6a14", SREBRO = "#d6dbe3";
const tekstSr = (x: number, y: number, t: string, fs: number, kolor: string, gruby = true, ls = 0.4) =>
  `<text x="${x}" y="${y.toFixed(1)}" text-anchor="middle" ${gruby ? FONT : FONT2} font-size="${fs.toFixed(1)}" letter-spacing="${ls}" fill="${kolor}">${esc(t)}</text>`;

/** Puchar (dwa ucha, czara, nóżka, cokół) — ogólny kształt trofeum. */
function puchar(cx: number, cy: number, h: number, kolor: string, cien = "rgba(0,0,0,0.25)"): string {
  const w = h * 0.62, top = cy - h / 2;
  let s = `<path d="M${cx - w / 2},${top} H${cx + w / 2} Q${cx + w / 2},${cy + h * 0.06} ${cx},${cy + h * 0.14} Q${cx - w / 2},${cy + h * 0.06} ${cx - w / 2},${top} Z" fill="${kolor}"/>`;
  s += `<path d="M${cx - w / 2},${top + h * 0.06} q${-w * 0.32},0 ${-w * 0.24},${h * 0.2} q${w * 0.05},${h * 0.1} ${w * 0.3},${h * 0.13}" fill="none" stroke="${kolor}" stroke-width="${(h * 0.06).toFixed(2)}"/>`;
  s += `<path d="M${cx + w / 2},${top + h * 0.06} q${w * 0.32},0 ${w * 0.24},${h * 0.2} q${-w * 0.05},${h * 0.1} ${-w * 0.3},${h * 0.13}" fill="none" stroke="${kolor}" stroke-width="${(h * 0.06).toFixed(2)}"/>`;
  s += `<rect x="${cx - h * 0.05}" y="${cy + h * 0.13}" width="${h * 0.1}" height="${h * 0.2}" fill="${kolor}"/>`;
  s += `<rect x="${cx - w * 0.36}" y="${cy + h * 0.33}" width="${w * 0.72}" height="${h * 0.15}" rx="${h * 0.03}" fill="${kolor}"/>`;
  s += `<path d="M${cx - w * 0.3},${top + h * 0.05} Q${cx - w * 0.26},${cy} ${cx - w * 0.05},${cy + h * 0.1}" fill="none" stroke="${cien}" stroke-width="${(h * 0.04).toFixed(2)}"/>`;
  return s;
}
/** Wysoki puchar-wazon (smukły, bez uszu po bokach — z „płomieniami” uchwytów). */
function wazon(cx: number, cy: number, h: number, kolor: string): string {
  const w = h * 0.36, top = cy - h / 2;
  let s = `<path d="M${cx - w / 2},${top} L${cx + w / 2},${top} L${cx + w * 0.18},${cy + h * 0.18} L${cx - w * 0.18},${cy + h * 0.18} Z" fill="${kolor}"/>`;
  s += `<path d="M${cx - w / 2},${top + h * 0.02} C${cx - w * 1.3},${top + h * 0.1} ${cx - w * 1.1},${cy} ${cx - w * 0.3},${cy + h * 0.08}" fill="none" stroke="${kolor}" stroke-width="${(h * 0.05).toFixed(2)}"/>`;
  s += `<path d="M${cx + w / 2},${top + h * 0.02} C${cx + w * 1.3},${top + h * 0.1} ${cx + w * 1.1},${cy} ${cx + w * 0.3},${cy + h * 0.08}" fill="none" stroke="${kolor}" stroke-width="${(h * 0.05).toFixed(2)}"/>`;
  s += `<rect x="${cx - h * 0.04}" y="${cy + h * 0.18}" width="${h * 0.08}" height="${h * 0.16}" fill="${kolor}"/><rect x="${cx - w * 0.6}" y="${cy + h * 0.34}" width="${w * 1.2}" height="${h * 0.14}" rx="${h * 0.03}" fill="${kolor}"/>`;
  return s;
}
/** Glob (południki i równoleżniki). */
function globus(cx: number, cy: number, r: number, kolor: string, tlo: string): string {
  const sw = (r * 0.09).toFixed(2);
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${tlo}" stroke="${kolor}" stroke-width="${sw}"/>` +
    `<ellipse cx="${cx}" cy="${cy}" rx="${r * 0.42}" ry="${r}" fill="none" stroke="${kolor}" stroke-width="${sw}"/>` +
    `<line x1="${cx}" y1="${cy - r}" x2="${cx}" y2="${cy + r}" stroke="${kolor}" stroke-width="${sw}"/>` +
    `<line x1="${cx - r}" y1="${cy}" x2="${cx + r}" y2="${cy}" stroke="${kolor}" stroke-width="${sw}"/>` +
    `<path d="M${cx - r * 0.87},${cy - r * 0.5} Q${cx},${cy - r * 0.62} ${cx + r * 0.87},${cy - r * 0.5} M${cx - r * 0.87},${cy + r * 0.5} Q${cx},${cy + r * 0.38} ${cx + r * 0.87},${cy + r * 0.5}" fill="none" stroke="${kolor}" stroke-width="${sw}"/>`;
}
/** Wawrzyn z obu stron (łuk listków). */
function wawrzyn(cx: number, cy: number, R: number, kolor: string, n = 7): string {
  let s = "";
  for (const str of [-1, 1]) for (let i = 0; i < n; i++) {
    const a = Math.PI / 2 + str * (0.5 + i * 0.32), x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R;
    s += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${(R * 0.08).toFixed(2)}" ry="${(R * 0.18).toFixed(2)}" fill="${kolor}" transform="rotate(${((a * 180) / Math.PI + 90 + str * 25).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
  }
  return s;
}
const wielokat = (cx: number, cy: number, r: number, n: number, obr: number, ry = r) =>
  Array.from({ length: n }, (_, i) => { const a = obr + (i * 2 * Math.PI) / n; return `${(cx + Math.cos(a) * r).toFixed(2)},${(cy + Math.sin(a) * ry).toFixed(2)}`; }).join(" ");
/** Łuk gwiazd nad środkiem. */
const lukGwiazd = (cx: number, cy: number, R: number, n: number, r: number, kolor: string, od = -Math.PI * 0.85, doK = -Math.PI * 0.15) =>
  Array.from({ length: n }, (_, i) => { const a = n === 1 ? -Math.PI / 2 : od + (i * (doK - od)) / (n - 1); return gwiazda(cx + Math.cos(a) * R, cy + Math.sin(a) * R, r, kolor); }).join("");

/** Liczba triumfów / obrońca — plakietka z liczbą („×15”) w dolnej części odznaki. */
const liczbaTriumfow = (cx: number, y: number, n: number | undefined, tlo: string, kolor: string) =>
  n ? `<rect x="${cx - 15}" y="${y - 10}" width="30" height="15" rx="7" fill="${tlo}" stroke="${kolor}" stroke-width="1.5"/>` + tekstSr(cx, y + 1.5, `×${n}`, 11, kolor) : "";

function odzLM(wariant?: string, liczba?: number): Obraz {
  const W = 100, H = 112, zl = wariant === "obronca", hon = wariant === "honor";
  const tlo = zl ? "#2a1f05" : "#0a1f5c", met = zl ? ZLOTO : SREBRO;
  let s = svgOtw(W, H);
  s += `<polygon points="${wielokat(50, 56, 50, 6, -Math.PI / 2, 55)}" fill="${met}"/><polygon points="${wielokat(50, 56, 45, 6, -Math.PI / 2, 50)}" fill="${tlo}"/>`;
  if (hon) s += wawrzyn(50, 40, 27, met);
  s += lukGwiazd(50, 40, 27, 5, 3.4, met) + puchar(50, 38, 27, met);
  s += tekstSr(50, 69, "LIGA", 9, met, false, 1.5) + tekstSr(50, 83, "MISTRZÓW", dopasuj("MISTRZÓW", 62, 13), "#ffffff");
  if (zl || hon) s += liczbaTriumfow(50, 98, liczba, tlo, met);
  return { uri: uri(s + "</svg>"), prop: W / H };
}
function odzLE(wariant?: string, liczba?: number): Obraz {
  const W = 100, H = 110, zl = wariant === "obronca", akc = zl ? ZLOTO : "#ff6b1a";
  const c = 18; const osm = `M${c},2 H${W - c} L${W - 2},${c} V${H - c} L${W - c},${H - 2} H${c} L2,${H - c} V${c} Z`;
  let s = svgOtw(W, H) + `<path d="${osm}" fill="#141414" stroke="${akc}" stroke-width="4"/>`;
  s += `<path d="M${c + 6},10 H${W - c - 6} M${c + 6},${H - 10} H${W - c - 6}" stroke="${akc}" stroke-width="2"/>`;
  s += wazon(50, 42, 38, akc);
  s += tekstSr(50, 77, "LIGA", 10, akc, false, 2) + tekstSr(50, 94, "EUROPY", dopasuj("EUROPY", 70, 17), "#ffffff");
  if (zl) s += liczbaTriumfow(50, 62, liczba, "#141414", akc);
  return { uri: uri(s + "</svg>"), prop: W / H };
}
function odzLK(wariant?: string, liczba?: number): Obraz {
  const W = 100, zl = wariant === "obronca", akc = zl ? ZLOTO_C : "#00a651";
  let s = svgOtw(W, W) + `<circle cx="50" cy="50" r="48" fill="${akc}"/><circle cx="50" cy="50" r="38" fill="#ffffff"/>`;
  s += `<circle cx="50" cy="50" r="43" fill="none" stroke="#ffffff" stroke-width="1.5" stroke-dasharray="3 3"/>`;
  s += tekstSr(50, 52, "LK", 30, akc) + puchar(50, 22, 18, akc);
  s += tekstSr(50, 70, "KONFERENCJI", dopasuj("KONFERENCJI", 58, 9), akc, false, 0.3);
  if (zl) s += liczbaTriumfow(50, 85, liczba, "#ffffff", akc);
  return { uri: uri(s + "</svg>"), prop: 1 };
}
function odzPP(): Obraz {
  const W = 90, H = 108, cz = "#d4213d";
  const tarcza = `M4,4 H86 V58 C86,86 66,98 45,104 C24,98 4,86 4,58 Z`;
  let s = svgOtw(W, H) + `<path d="${tarcza}" fill="${cz}"/><path d="M9,30 H81 V58 C81,82 63,93 45,98 C27,93 9,82 9,58 Z" fill="#ffffff"/>`;
  s += tekstSr(45, 22, "PUCHAR", dopasuj("PUCHAR", 66, 15), "#ffffff");
  s += puchar(45, 54, 30, ZLOTO, "rgba(120,80,0,0.4)") + tekstSr(45, 85, "POLSKI", 11, cz);
  return { uri: uri(s + "</svg>"), prop: W / H };
}
function odzPPZpn(podpis = "ZPN"): Obraz {
  const W = 90, H = 110, gr = "#1d3d8f";
  const prop = `M4,4 H86 V78 L45,106 L4,78 Z`;
  let s = svgOtw(W, H) + `<path d="${prop}" fill="${gr}"/><path d="M9,9 H81 V75 L45,99 L9,75 Z" fill="#ffffff"/>`;
  s += `<rect x="9" y="9" width="72" height="7" fill="#ffffff"/><rect x="9" y="16" width="72" height="7" fill="#d4213d"/>`;
  s += puchar(45, 42, 22, gr) + tekstSr(45, 68, "PUCHAR POLSKI", dopasuj("PUCHAR POLSKI", 66, 9), gr, false, 0.2);
  const p = podpis.toUpperCase(); s += tekstSr(45, 84, p, dopasuj(p, 50, 13), "#d4213d");
  return { uri: uri(s + "</svg>"), prop: W / H };
}
function odzSuperpuchar(): Obraz {
  const W = 100;
  let s = svgOtw(W, W) + `<circle cx="50" cy="50" r="48" fill="${ZLOTO_C}"/><circle cx="50" cy="50" r="44" fill="${ZLOTO}"/>`;
  s += `<path d="M2,40 L98,40 L98,64 L2,64 Z" fill="#b01c2e" transform="rotate(-12 50 52)"/>`;
  s += `<g transform="rotate(-12 50 52)">${tekstSr(50, 51, "SUPER", 12, "#ffffff")}${tekstSr(50, 62, "PUCHAR", 10, "#ffffff", false, 1)}</g>`;
  s += gwiazda(50, 20, 8, "#b01c2e") + gwiazda(30, 82, 5, "#b01c2e") + gwiazda(70, 82, 5, "#b01c2e");
  return { uri: uri(s + "</svg>"), prop: 1 };
}
function odzKlubowyMS(rok?: number): Obraz {
  const W = 100, H = 80;
  let s = svgOtw(W, H) + `<ellipse cx="50" cy="40" rx="48" ry="38" fill="${ZLOTO}"/><ellipse cx="50" cy="40" rx="43" ry="33" fill="#ffffff"/>`;
  s += globus(50, 30, 13, ZLOTO_C, "#ffffff") + tekstSr(50, 56, "KLUBOWY MŚ", dopasuj("KLUBOWY MŚ", 68, 12), ZLOTO_C);
  if (rok) s += tekstSr(50, 69, String(rok), 9, ZLOTO_C, false, 1);
  return { uri: uri(s + "</svg>"), prop: W / H };
}
function odzLN(zl: boolean, finaly: boolean, rok?: number): Obraz {
  const W = 100, H = finaly ? 112 : 100;
  const tlo = zl ? ZLOTO : "#1d1f24", akc = zl ? "#1d1f24" : "#14b8a6", nap = zl ? "#1d1f24" : "#ffffff";
  let s = svgOtw(W, H) + `<rect x="2" y="2" width="96" height="96" rx="18" fill="${tlo}" stroke="${zl ? ZLOTO_C : "#9aa3ad"}" stroke-width="3"/>`;
  for (let i = 0; i < 4; i++) { const a0 = (i * Math.PI) / 2 + 0.18, a1 = ((i + 1) * Math.PI) / 2 - 0.18, R = 25, cx = 50, cy = 38;
    s += `<path d="M${(cx + Math.cos(a0) * R).toFixed(2)},${(cy + Math.sin(a0) * R).toFixed(2)} A${R},${R} 0 0 1 ${(cx + Math.cos(a1) * R).toFixed(2)},${(cy + Math.sin(a1) * R).toFixed(2)}" fill="none" stroke="${akc}" stroke-width="7" stroke-linecap="round"/>`; }
  s += pilka(50, 38, 14, "#ffffff", zl ? "#1d1f24" : "#1d1f24");
  s += tekstSr(50, 76, zl ? "ZWYCIĘZCA" : "LIGA", zl ? 10 : 11, zl ? "#1d1f24" : akc, false, 1.2) + tekstSr(50, 91, zl ? `LN ${rok ?? ""}`.trim() : "NARODÓW", dopasuj("NARODÓW", 74, 15), nap);
  if (finaly) s += `<path d="M10,96 H90 L84,104 L90,111 H10 L16,104 Z" fill="${zl ? "#1d1f24" : ZLOTO}"/>` + tekstSr(50, 107.5, "FINAŁY", 9, zl ? ZLOTO : "#1d1f24", true, 1.5);
  return { uri: uri(s + "</svg>"), prop: W / H };
}
function odzElMs(rok?: number): Obraz {
  const W = 96, H = 112, zl = "#0b5d3b";
  const luk = `M4,108 V48 A44,44 0 0 1 92,48 V108 Z`;
  let s = svgOtw(W, H) + `<path d="${luk}" fill="${SREBRO}"/><path d="M9,103 V48 A39,39 0 0 1 87,48 V103 Z" fill="${zl}"/>`;
  s += globus(48, 40, 18, "#ffffff", zl) + tekstSr(48, 76, "ELIMINACJE", dopasuj("ELIMINACJE", 70, 11), "#ffffff", false, 0.5);
  s += tekstSr(48, 95, `MŚ${rok ? ` ${rok}` : ""}`, dopasuj(`MŚ ${rok ?? ""}`, 72, 17, 0.75), ZLOTO);
  return { uri: uri(s + "</svg>"), prop: W / H };
}
function odzEuro(rok?: number): Obraz {
  const W = 100, nieb = "#1d3fa8";
  let s = svgOtw(W, W) + `<circle cx="50" cy="50" r="48" fill="${ZLOTO}"/><circle cx="50" cy="50" r="43" fill="${nieb}"/>`;
  s += lukGwiazd(50, 50, 35, 6, 3.4, ZLOTO, Math.PI * 0.18, Math.PI * 0.82);
  s += tekstSr(50, 50, "EURO", 25, "#ffffff") + (rok ? tekstSr(50, 67, String(rok), 13, ZLOTO, true, 1) : "");
  s += pilka(50, 20, 8, "#ffffff", nieb);
  return { uri: uri(s + "</svg>"), prop: 1 };
}
function odzMs(rok?: number): Obraz {
  const W = 86, H = 112, bord = "#6d0f2a";
  let s = svgOtw(W, H) + `<ellipse cx="43" cy="56" rx="41" ry="54" fill="${ZLOTO}"/><ellipse cx="43" cy="56" rx="36" ry="49" fill="${bord}"/>`;
  s += globus(43, 32, 14, ZLOTO, bord) + puchar(43, 58, 18, ZLOTO);
  s += tekstSr(43, 86, "MŚ", 17, "#ffffff") + (rok ? tekstSr(43, 99, String(rok), 10, ZLOTO, true, 1) : "");
  return { uri: uri(s + "</svg>"), prop: W / H };
}
const KOLOR_KAT: Record<string, [string, string]> = { U21: ["#4b2a7b", "#f2c94c"], U19: ["#00796b", "#ffffff"], U17: ["#d9480f", "#ffffff"], U20: ["#1c7ed6", "#ffffff"], "U17F": ["#5c940d", "#ffffff"] };
function odzElMlodziez(kat: string): Obraz {
  const W = 84, H = 112, [k, a] = KOLOR_KAT[kat];
  let s = svgOtw(W, H) + `<path d="M3,3 H81 V84 L42,109 L3,84 Z" fill="${k}" stroke="${a}" stroke-width="3"/>`;
  s += tekstSr(42, 24, "ELIMINACJE", dopasuj("ELIMINACJE", 66, 10), a, false, 0.3) + tekstSr(42, 40, "ME", 14, "#ffffff");
  s += tekstSr(42, 70, kat.replace("U", "U-"), dopasuj("U-21", 66, 24, 0.78), "#ffffff") + pilka(42, 89, 7, "#ffffff", k);
  return { uri: uri(s + "</svg>"), prop: W / H };
}
function odzMlodziez(kat: string, rok?: number): Obraz {
  const W = 84, H = 112, [k, a] = KOLOR_KAT[kat];
  let s = svgOtw(W, H) + `<rect x="3" y="3" width="78" height="106" rx="39" fill="${k}" stroke="${a}" stroke-width="4"/>`;
  s += lukGwiazd(42, 42, 26, 5, 3.2, a) + tekstSr(42, 50, "ME", 20, "#ffffff");
  s += tekstSr(42, 74, kat.replace("U", "U-"), dopasuj("U-21", 62, 22, 0.78), a) + (rok ? tekstSr(42, 92, String(rok), 11, "#ffffff", false, 1) : "");
  return { uri: uri(s + "</svg>"), prop: W / H };
}
function odzMsMlodziez(kat: "U20" | "U17", rok?: number): Obraz {
  const W = 86, H = 112, [k, a] = KOLOR_KAT[kat === "U20" ? "U20" : "U17F"];
  let s = svgOtw(W, H) + `<ellipse cx="43" cy="56" rx="41" ry="54" fill="${ZLOTO}"/><ellipse cx="43" cy="56" rx="36" ry="49" fill="${k}"/>`;
  s += globus(43, 32, 14, a, k) + tekstSr(43, 66, "MŚ", 17, "#ffffff") + tekstSr(43, 86, kat.replace("U", "U-"), 15, ZLOTO);
  if (rok) s += tekstSr(43, 99, String(rok), 9, "#ffffff", false, 1);
  return { uri: uri(s + "</svg>"), prop: W / H };
}
/** Barwy konfederacji (odznaki rozgrywek kontynentalnych): tło i akcent. */
const KONF: [RegExp, string, string][] = [[/CONMEBOL/, "#003da5", "#f5c400"], [/CAF/, "#138808", "#fcd116"], [/AFC/, "#0a3d7a", "#d4af37"], [/CONCACAF/, "#1b365d", "#e4002b"], [/OFC/, "#0093c9", "#ffffff"], [/UEFA/, "#0b1d4f", SREBRO]];
function odzKontynentalny(podpis: string, konf: string | undefined, elim: boolean): Obraz {
  const W = 104, H = 104, [, t, a] = KONF.find(([r]) => r.test(konf ?? "")) ?? [/x/, `hsl(${parseInt(hasz(podpis), 36) % 360} 55% 30%)`, "#ffffff"];
  const romb = `M52,2 L102,52 L52,102 L2,52 Z`;
  let s = svgOtw(W, H) + (elim ? `<path d="${romb}" fill="#ffffff" stroke="${t}" stroke-width="5"/>` : `<path d="${romb}" fill="${t}" stroke="${a}" stroke-width="4"/>`);
  const kol = elim ? t : "#ffffff";
  const w = wierszeOdznaki(podpis.toUpperCase(), 8).slice(0, 2);
  const fs = Math.min(...w.map((x) => dopasuj(x, 60, 14)));
  if (elim) s += tekstSr(52, 30, "EL.", 11, t);
  else s += gwiazda(52, 24, 7, a);
  w.forEach((x, i) => { s += tekstSr(52, 52 + (i - (w.length - 1) / 2) * fs * 1.1 + fs * 0.35, x, fs, kol); });
  s += pilka(52, 80, 7, "#ffffff", t);
  return { uri: uri(s + "</svg>"), prop: 1 };
}
function odzOlimpijski(rok?: number): Obraz {
  const W = 100;
  let s = svgOtw(W, W) + `<circle cx="50" cy="50" r="48" fill="#ffffff" stroke="#0b1d4f" stroke-width="3"/>` + wawrzyn(50, 50, 38, "#3a7d2c", 8);
  s += tekstSr(50, 52, "IO", 26, "#0b1d4f") + (rok ? tekstSr(50, 68, String(rok), 11, "#0b1d4f", true, 1) : "") + pilka(50, 24, 7, "#ffffff", "#0b1d4f");
  return { uri: uri(s + "</svg>"), prop: 1 };
}
function odzMistrzSwiata(rok?: number): Obraz {
  const W = 84, H = 100;
  let s = svgOtw(W, H) + `<path d="M4,4 H80 V54 C80,78 62,90 42,96 C22,90 4,78 4,54 Z" fill="${ZLOTO_C}"/><path d="M8,8 H76 V54 C76,75 60,86 42,91 C24,86 8,75 8,54 Z" fill="${ZLOTO}"/>`;
  s += puchar(42, 34, 30, "#ffffff", "rgba(120,80,0,0.4)") + tekstSr(42, 66, "MISTRZ", 10, "#ffffff") + tekstSr(42, 77, "ŚWIATA", 10, "#ffffff");
  if (rok) s += tekstSr(42, 87, String(rok), 7, "#5a420a", true, 0.6);
  return { uri: uri(s + "</svg>"), prop: W / H };
}
function odzGwiazdki(n: number): Obraz {
  const k = Math.max(1, Math.min(6, n)), W = Math.max(28, k * 24 + 6), H = 28;
  let s = svgOtw(W, H);
  for (let i = 0; i < k; i++) { const x = W / 2 + (i - (k - 1) / 2) * 24, y = 15 + Math.abs(i - (k - 1) / 2) * 2.2; s += gwiazda(x, y, 11.5, "#5a420a") + gwiazda(x, y - 0.3, 10, ZLOTO); }
  return { uri: uri(s + "</svg>"), prop: W / H };
}

/** Odznaka z eliminacji EURO — dawny wzór (granatowa tarcza z wieńcem gwiazd) z rokiem turnieju. */
function odzElEuro(rok?: number): Obraz { return odznakaReprezentacji("EL. ME", "#0b1d4f", "#ffffff", rok ? `EURO ${rok}` : undefined); }

/** Obraz własnej odznaki rozgrywek (Emblemat „odznaka” z generatora naszywek). */
export function uriOdznakiRozgrywek(e: Extract<Emblemat, { typ: "odznaka" }>): Obraz {
  switch (e.wzor) {
    case "lm": return odzLM(e.wariant, e.liczba);
    case "le": return odzLE(e.wariant, e.liczba);
    case "lk": return odzLK(e.wariant, e.liczba);
    case "pp": return odzPP();
    case "ppZpn": return odzPPZpn(e.podpis);
    case "superpuchar": return odzSuperpuchar();
    case "klubowyMS": return odzKlubowyMS(e.rok);
    case "ln": return odzLN(e.wariant === "obronca", false, e.rok);
    case "lnFinaly": return odzLN(e.wariant === "obronca", true, e.rok);
    case "elEuro": return odzElEuro(e.rok);
    case "euro": return odzEuro(e.rok);
    case "elMs": return odzElMs(e.rok);
    case "ms": return odzMs(e.rok);
    case "elU21": return odzElMlodziez("U21");
    case "u21": return odzMlodziez("U21", e.rok);
    case "elU19": return odzElMlodziez("U19");
    case "u19": return odzMlodziez("U19", e.rok);
    case "elU17": return odzElMlodziez("U17");
    case "u17": return odzMlodziez("U17", e.rok);
    case "msU20": return odzMsMlodziez("U20", e.rok);
    case "msU17": return odzMsMlodziez("U17", e.rok);
    case "kontynentalny": return odzKontynentalny(e.podpis ?? "TURNIEJ", e.konf, false);
    case "elKontynentalny": return odzKontynentalny(e.podpis ?? "TURNIEJ", e.konf, true);
    case "olimpijski": return odzOlimpijski(e.rok);
    case "mistrzSwiata": return odzMistrzSwiata(e.rok);
    case "gwiazdki": return odzGwiazdki(e.liczba ?? 1);
    case "uefaFundacja": return uriOdznakiTekstowej("UEFA FOUNDATION", "#ffffff", "#0b1d4f"); // zapas (obraz wierny: odznakiOficjalne)
    case "zwyciezcaEuro": return odzEuro(e.rok);
    // liga zagraniczna: tylko prawdziwy znak (ui/naszywkiZagraniczne.ts) — nigdy rysowana odznaka zastępcza; tu pusty obraz
    case "ligaZagraniczna": return { uri: "data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1' height='1'/%3E", prop: 1 };
  }
}
