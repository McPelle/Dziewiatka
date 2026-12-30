// RYSUNEK naszywek i logo edycji turniejów reprezentacji — czyste SVG (wektor: ostre w każdej skali), BEZ TŁA: poza kształtem
// znaku wszystko przezroczyste (żadnej plakietki, prostokąta ani kafelka). Czytelność na każdej koszulce: napisy i znaki mają
// obwódkę haftu (paint-order: stroke) w kolorze kontrastowym, kształty — krawędź. Deterministyczne: ten sam wpis i ta sama
// edycja (rok, gospodarze, kategoria) → ten sam rysunek bajt w bajt.
//  • tryb „naszywka” — zwarty znak na rękaw (≤ 50 cm²): jak prawdziwe odznaki — logo turnieju bez długich napisów;
//  • tryb „logo” — pełne logo edycji (ekran turnieju, karta meczu, belka): znak + nazwa + rok + gospodarze.
import type { RozgrywkaR } from "./katalog";
import { barwyGospodarzy, jasnosc, motywKraju, najkontrastowsza, type Motyw } from "./motywy";
import type { TozWizualna } from "./tozsamosc";

export interface EdycjaRys {
  rok?: number;
  /** kody FIFA gospodarzy (kolejność: główny pierwszy) */ gosp?: string[];
  /** nazwy gospodarzy do napisu w logo (np. „POLSKA”) */ nazwyGosp?: string[];
  kat?: string;
  wariant?: "finaly" | "obronca" | "playoff";
  /** prawdziwa edycja z ręcznie odtworzonym wyglądem (MŚ 2026) */ real?: boolean;
  /** cel eliminacji w logo („EURO 2032”, „WORLD CUP 2030”) */ cel?: string;
  /** tożsamość wizualna wygenerowanej edycji (tozsamosc.ts): wariant układu, wzór wypełnienia, paleta i motyw gospodarza */ toz?: TozWizualna;
}
export type Tryb = "naszywka" | "logo";
export interface Rysunek { svg: string; w: number; h: number }

// ——— narzędzia ———
const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const F = `font-family="Arial Black,Arial,Helvetica,sans-serif" font-weight="900"`;
const f = (n: number) => (Math.round(n * 100) / 100).toString();
export function hasz(t: string): number { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
/** Napis z obwódką haftu; zbyt długi — ściśnięty do `maxW` (textLength), nigdy poza znak. */
function napis(x: number, y: number, t: string, fs: number, kolor: string, o: { obw?: string; sw?: number; maxW?: number; ls?: number; anchor?: string } = {}): string {
  const szac = t.length * fs * 0.7 + Math.max(0, t.length - 1) * (o.ls ?? 0);
  const tl = o.maxW && szac > o.maxW ? ` textLength="${f(o.maxW)}" lengthAdjust="spacingAndGlyphs"` : "";
  const obw = o.obw ? ` stroke="${o.obw}" stroke-width="${f(o.sw ?? fs * 0.18)}" stroke-linejoin="round" paint-order="stroke"` : "";
  return `<text x="${f(x)}" y="${f(y)}" text-anchor="${o.anchor ?? "middle"}" ${F} font-size="${f(fs)}" letter-spacing="${o.ls ?? 0}" fill="${kolor}"${obw}${tl}>${esc(t)}</text>`;
}
const obwodkaDla = (kolor: string) => (jasnosc(kolor) > 0.45 ? "#111111" : "#ffffff");
const svg = (w: number, h: number, tresc: string, defs = ""): Rysunek => ({ w, h, svg: `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${defs ? `<defs>${defs}</defs>` : ""}${tresc}</svg>` });
const g = (tx: number, ty: number, s: number, t: string) => `<g transform="translate(${f(tx)} ${f(ty)}) scale(${f(s)})">${t}</g>`;

// ——— znaki (puchary, symbole) w polu 100×100 ———
const ZLOTO = "#d4af37", ZLOTO_C = "#7a5c12", SREBRO = "#d5dae1", SREBRO_C = "#4a5462";
function puchar(rodz: RozgrywkaR["znak"], kol = ZLOTO, cien = ZLOTO_C, sw = 3): string {
  const st = `stroke="${cien}" stroke-width="${sw}" stroke-linejoin="round"`;
  switch (rodz) {
    case "kula": // puchar świata: kula ziemska na spirali postaci, dwa pasy u podstawy
      return `<path d="M33,97 H67 L64,86 C70,72 72,54 60,40 L50,45 L40,40 C28,54 30,72 36,86 Z" fill="${kol}" ${st}/>` +
        `<circle cx="50" cy="25" r="19" fill="${kol}" ${st}/><path d="M33,20 Q50,30 67,20 M31,30 Q50,40 69,30 M50,6 Q40,25 50,44 M50,6 Q60,25 50,44" fill="none" stroke="${cien}" stroke-width="1.6"/>` +
        `<path d="M35,86 H65 M34,91 H66" stroke="#1f6b3a" stroke-width="3.4"/>`;
    case "uszy": // puchar Henri Delaunay / młodzieżowe UEFA: wysoka waza z uszami
      return `<path d="M36,6 H64 L62,18 C62,40 58,58 55,68 V82 H66 V94 H34 V82 H45 V68 C42,58 38,40 38,18 Z" fill="${kol}" ${st}/>` +
        `<path d="M38,12 C22,14 22,42 42,48 M62,12 C78,14 78,42 58,48" fill="none" stroke="${kol}" stroke-width="6" stroke-linecap="round"/>` +
        `<path d="M38,12 C22,14 22,42 42,48 M62,12 C78,14 78,42 58,48" fill="none" stroke="${cien}" stroke-width="1.4" stroke-linecap="round"/>`;
    case "waza": // Copa América / Finalissima: srebrny puchar na stopniowanej podstawie
      return `<path d="M28,8 H72 C72,34 62,46 54,50 V62 H62 L66,74 H34 L38,62 H46 V50 C38,46 28,34 28,8 Z" fill="${kol}" ${st}/>` +
        `<path d="M30,76 H70 V84 H30 Z M26,86 H74 V95 H26 Z" fill="${kol}" ${st}/><path d="M34,16 H66" stroke="${cien}" stroke-width="1.6"/>`;
    case "czara": // puchary kontynentalne: szeroka czara z uszami
      return `<path d="M24,10 H76 C76,38 64,52 55,56 V70 H64 V80 H70 V94 H30 V80 H36 V70 H45 V56 C36,52 24,38 24,10 Z" fill="${kol}" ${st}/>` +
        `<path d="M25,16 C8,16 10,40 30,42 M75,16 C92,16 90,40 70,42" fill="none" stroke="${kol}" stroke-width="6" stroke-linecap="round"/>` +
        `<path d="M25,16 C8,16 10,40 30,42 M75,16 C92,16 90,40 70,42" fill="none" stroke="${cien}" stroke-width="1.4" stroke-linecap="round"/>`;
    case "laur": return laur(kol, cien) + pilka(32, 30, 36, "#ffffff", "#111111");
    case "fala": return `<path d="M26,10 H74 C74,36 62,50 54,54 V70 H64 V94 H36 V70 H46 V54 C38,50 26,36 26,10 Z" fill="${kol}" ${st}/>` +
      `<path d="M30,24 Q40,16 50,24 T70,24" fill="none" stroke="${cien}" stroke-width="2.4"/>`;
    case "pilka": return pilka(10, 10, 80, "#ffffff", "#111111");
    default: return gwiazdaP(50, 50, 44, 18, kol, cien);
  }
}
function pilka(x: number, y: number, d: number, k: string, c: string): string {
  const r = d / 2, cx = x + r, cy = y + r, p = (a: number, rr: number) => `${f(cx + Math.cos(a) * rr)},${f(cy + Math.sin(a) * rr)}`;
  const pent = [0, 1, 2, 3, 4].map((i) => p(-Math.PI / 2 + (i * 2 * Math.PI) / 5, r * 0.34)).join(" ");
  const szwy = [0, 1, 2, 3, 4].map((i) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5; return `M${p(a, r * 0.34)} L${p(a, r * 0.72)}`; }).join(" ");
  return `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="${k}" stroke="${c}" stroke-width="${f(d * 0.05)}"/><polygon points="${pent}" fill="${c}"/><path d="${szwy}" stroke="${c}" stroke-width="${f(d * 0.035)}"/>`;
}
function gwiazdaP(cx: number, cy: number, R: number, r: number, k: string, c?: string): string {
  const pts = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r : R; return `${f(cx + Math.cos(a) * q)},${f(cy + Math.sin(a) * q)}`; }).join(" ");
  return `<polygon points="${pts}" fill="${k}"${c ? ` stroke="${c}" stroke-width="2" stroke-linejoin="round"` : ""}/>`;
}
function laur(kol: string, cien: string): string {
  let t = "";
  for (const strona of [-1, 1]) for (let i = 0; i < 7; i++) {
    const a = Math.PI * (0.62 + i * 0.075), x = 50 + strona * Math.cos(a) * -40, y = 56 - Math.sin(a) * 40 + 30;
    t += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="5" ry="10" transform="rotate(${f(strona * (i * 14 - 20))} ${f(x)} ${f(y)})" fill="${kol}" stroke="${cien}" stroke-width="1.2"/>`;
  }
  return t;
}
/** Symbol motywu kraju-gospodarza w polu 100×100. */
function symbolMotywu(m: Motyw, k: string, c: string): string {
  const st = `stroke="${c}" stroke-width="3" stroke-linejoin="round"`;
  switch (m) {
    case "slonce": return Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6; return `<path d="M${f(50 + Math.cos(a) * 26)},${f(50 + Math.sin(a) * 26)} L${f(50 + Math.cos(a + 0.13) * 46)},${f(50 + Math.sin(a + 0.13) * 46)} L${f(50 + Math.cos(a - 0.13) * 46)},${f(50 + Math.sin(a - 0.13) * 46)} Z" fill="${k}" ${st}/>`; }).join("") + `<circle cx="50" cy="50" r="22" fill="${k}" ${st}/>`;
    case "ksiezyc": return `<path d="M58,8 A42,42 0 1 0 58,92 A34,34 0 1 1 58,8 Z" fill="${k}" ${st}/>` + gwiazdaP(70, 50, 15, 6, k, c);
    case "krzyz": return `<path d="M30,6 H48 V38 H94 V56 H48 V94 H30 V56 H6 V38 H30 Z" fill="${k}" ${st}/>`;
    case "lisc": return `<path d="M50,4 L57,20 L66,14 L64,36 L80,26 L76,40 L94,42 L84,52 L92,60 L70,62 L72,74 L54,66 V96 H46 V66 L28,74 L30,62 L8,60 L16,52 L6,42 L24,40 L20,26 L36,36 L34,14 L43,20 Z" fill="${k}" ${st}/>`;
    case "dysk": return `<circle cx="50" cy="50" r="40" fill="${k}" ${st}/>`;
    case "orzel": return `<path d="M50,14 C56,14 60,20 58,26 L72,20 L94,18 L80,30 L92,34 L74,40 L84,46 L64,48 L60,60 L70,82 L58,74 L50,92 L42,74 L30,82 L40,60 L36,48 L16,46 L26,40 L8,34 L20,30 L6,18 L28,20 L42,26 C40,20 44,14 50,14 Z" fill="${k}" ${st}/>`;
    case "gory": return `<path d="M4,86 L34,30 L48,54 L64,18 L96,86 Z" fill="${k}" ${st}/><path d="M56,34 L64,18 L72,34 L64,30 Z" fill="${c}"/>`;
    case "korona": return `<path d="M10,80 L14,30 L32,52 L50,16 L68,52 L86,30 L90,80 Z" fill="${k}" ${st}/><path d="M10,88 H90" stroke="${k}" stroke-width="8"/><path d="M10,88 H90" stroke="${c}" stroke-width="1.6"/>`;
    case "fala": return `<path d="M4,62 Q20,36 36,56 T68,52 T96,48 V90 H4 Z" fill="${k}" ${st}/><path d="M4,40 Q20,14 36,34 T68,30 T96,26" fill="none" stroke="${k}" stroke-width="9" stroke-linecap="round"/><path d="M4,40 Q20,14 36,34 T68,30 T96,26" fill="none" stroke="${c}" stroke-width="2"/>`;
    default: return gwiazdaP(50, 50, 46, 19, k, c);
  }
}

// ——— kształty znaków (pole 100 × 110) ———
const KSZTALT: Record<string, string> = {
  tarcza: "M8,6 H92 V52 C92,80 70,96 50,106 C30,96 8,80 8,52 Z",
  kolo: "M50,4 A51,51 0 1 1 49.9,4 Z",
  szesciokat: "M50,2 L95,28 V82 L50,108 L5,82 V28 Z",
  romb: "M50,2 L98,55 L50,108 L2,55 Z",
  proporzec: "M6,6 H94 V74 L50,106 L6,74 Z",
  luk: "M8,108 V44 C8,18 28,4 50,4 C72,4 92,18 92,44 V108 Z",
  serce: "M50,104 C22,82 4,62 4,38 C4,18 18,6 33,6 C42,6 47,11 50,18 C53,11 58,6 67,6 C82,6 96,18 96,38 C96,62 78,82 50,104 Z",
};
/** Pasy barw gospodarzy przycięte do kształtu (ukośne — „flaga w ruchu”). */
function pasy(id: string, ksztalt: string, barwy: string[], y0: number, h: number, kat = -12): string {
  const n = barwy.length, w = h / n;
  return `<clipPath id="${id}"><path d="${ksztalt}"/></clipPath><g clip-path="url(#${id})"><g transform="rotate(${kat} 50 ${f(y0 + h / 2)})">${barwy.map((b, i) => `<rect x="-30" y="${f(y0 + i * w)}" width="160" height="${f(w + 0.4)}" fill="${b}"/>`).join("")}</g></g>`;
}

// ——— rysunki wg stylu ———
const dwieCyfry = (rok?: number) => String((rok ?? 2026) % 100).padStart(2, "0");
const nazwyLinia = (e: EdycjaRys) => (e.nazwyGosp ?? []).map((n) => n.toUpperCase()).join(" · ");

/** Znak MŚ: puchar przed dwiema cyframi roku (styl FIFA od 2026); przyszłe edycje — cyfry w barwach gospodarzy. */
function znakMs(e: EdycjaRys, id: string, zloty = false, kolPucharu = ZLOTO): { t: string; defs: string } {
  const cyfry = dwieCyfry(e.rok);
  let fill = zloty ? ZLOTO : "#111111", defs = "";
  if (!e.real && !zloty && e.gosp?.length) {
    const b = barwyGospodarzy(e.gosp, ["#111111"], 4).filter((c) => jasnosc(c) < 0.85);
    if (b.length) { defs = wypelnienie(`${id}g`, b, e.toz); fill = `url(#${id}g)`; }
  }
  const t = napis(24, 94, cyfry[0], 72, fill, { obw: "#ffffff", sw: 7 }) + napis(76, 94, cyfry[1], 72, fill, { obw: "#ffffff", sw: 7 }) +
    `<g transform="translate(27 1) scale(0.46 0.94)">${puchar("kula", kolPucharu, zloty ? "#6e5410" : ZLOTO_C, 4)}</g>`;
  return { t, defs };
}

/** Wypełnienie w barwach gospodarza wg wzoru edycji: ukośne pasy (kąt z wariantu), pionowe pasy, fale, mozaika trójkątów. */
function wypelnienie(id: string, b: string[], toz?: TozWizualna): string {
  const stopy = (l: string[]) => l.map((c, i) => `<stop offset="${f(i / l.length)}" stop-color="${c}"/><stop offset="${f((i + 1) / l.length)}" stop-color="${c}"/>`).join("");
  const w = toz?.wzor ?? "pasy", war = toz?.wariant ?? 0;
  if (w === "pionowe" || b.length < 2) return `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0">${stopy(b)}</linearGradient>`;
  if (w === "fala") {
    const h = 30, pas = h / b.length;
    return `<pattern id="${id}" patternUnits="userSpaceOnUse" width="40" height="${h}"><rect width="40" height="${h}" fill="${b[b.length - 1]}"/>${b.map((c, i) => `<path d="M-2,${f(i * pas + pas)} Q10,${f(i * pas + pas - 6)} 20,${f(i * pas + pas)} T42,${f(i * pas + pas)} V${f(i * pas - 6)} H-2 Z" fill="${c}"/>`).reverse().join("")}</pattern>`;
  }
  if (w === "mozaika") {
    const s = 14, c = (i: number) => b[i % b.length];
    return `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${s * 2}" height="${s * 2}"><rect width="${s * 2}" height="${s * 2}" fill="${c(0)}"/><path d="M0,0 L${s},0 L0,${s} Z M${s},${s} L${s * 2},${s} L${s},${s * 2} Z" fill="${c(1)}"/><path d="M${s},0 L${s * 2},0 L${s * 2},${s} Z M0,${s} L${s},${s * 2} L0,${s * 2} Z" fill="${c(2)}"/></pattern>`;
  }
  const kat = [[0, 0, 1, 1], [0, 1, 1, 0], [0, 0, 0.6, 1], [0.2, 0, 1, 0.9]][war];
  return `<linearGradient id="${id}" x1="${kat[0]}" y1="${kat[1]}" x2="${kat[2]}" y2="${kat[3]}">${stopy(b)}</linearGradient>`;
}

function rysujFifaMs(r: RozgrywkaR, e: EdycjaRys, tryb: Tryb, zloty = false): Rysunek {
  const id = `ms${e.rok ?? 0}${hasz((e.gosp ?? []).join()) % 997}`;
  const z = znakMs(e, id, zloty);
  if (tryb === "naszywka") {
    if (zloty) return svg(100, 112, z.t + napis(50, 109, "CHAMPIONS", 11, ZLOTO, { obw: "#3a2a05", sw: 2.4, maxW: 92 }), z.defs);
    // dwie cyfry roku wracają po stu latach (2030 i 2130) — od 2126 pod znakiem pełny rok, więc naszywka nigdy się nie powtarza
    if ((e.rok ?? 0) > 2125) return svg(100, 114, z.t + napis(50, 110, String(e.rok), 12, "#ffffff", { obw: "#111111", sw: 3 }), z.defs);
    return svg(100, 100, z.t, z.defs);
  }
  const t = napis(50, 14, "FIFA WORLD CUP", 12, "#111111", { obw: "#ffffff", sw: 2.2, maxW: 90 }) + g(0, 18, 1, z.t) + napis(50, 132, String(e.rok ?? ""), 13, ZLOTO, { obw: "#111111", sw: 3 }) +
    (nazwyLinia(e) ? napis(50, 148, nazwyLinia(e), 9, "#ffffff", { obw: "#111111", sw: 2.4, maxW: 96 }) : "");
  return svg(100, 154, t, z.defs);
}
function rysujFifaEl(r: RozgrywkaR, e: EdycjaRys, tryb: Tryb): Rysunek {
  // „box within box”: logo MŚ w dwóch zaokrąglonych ramkach (same ramki — środek przezroczysty), pod nim QUALIFIERS / PLAY-OFF
  const id = `el${e.rok ?? 0}`;
  const z = znakMs(e, id);
  const ramki = `<rect x="3" y="3" width="94" height="114" rx="14" fill="none" stroke="#ffffff" stroke-width="7"/><rect x="3" y="3" width="94" height="114" rx="14" fill="none" stroke="#111111" stroke-width="3"/>` +
    `<rect x="11" y="11" width="78" height="98" rx="9" fill="none" stroke="#ffffff" stroke-width="5"/><rect x="11" y="11" width="78" height="98" rx="9" fill="none" stroke="#111111" stroke-width="1.6"/>`;
  const dol = `${e.wariant === "playoff" ? "PLAY-OFF" : "QUALIFIERS"}${(e.rok ?? 0) > 2125 ? ` ${e.rok}` : ""}`;
  const t = ramki + g(18, 14, 0.64, z.t) + napis(50, 100, dol, 10, "#111111", { obw: "#ffffff", sw: 3, maxW: 70 });
  if (tryb === "naszywka") return svg(100, 120, t, z.defs);
  return svg(100, 150, t + napis(50, 136, `WORLD CUP ${e.rok ?? ""}`, 11, "#ffffff", { obw: "#111111", sw: 3, maxW: 96 }), z.defs);
}
/** Turnieje FIFA młodzieżowe / kobiece: puchar na tle pierścienia w barwach gospodarzy (otwartego u dołu) i plakietka kategorii. */
function rysujFifaMl(r: RozgrywkaR, e: EdycjaRys, tryb: Tryb, etyk: string): Rysunek {
  const barwy = barwyGospodarzy(e.gosp, [r.barwy[0], r.barwy[2]], 5);
  const n = e.toz ? [16, 18, 20, 22][e.toz.wariant] : 18, seg: string[] = [], przes = e.toz ? e.toz.ziarno % barwy.length : 0;
  for (let i = 0; i < n; i++) {
    const a0 = Math.PI * (0.75 + (i * 1.5) / n), a1 = Math.PI * (0.75 + ((i + 1) * 1.5) / n) - 0.03;
    const p = (a: number, rr: number) => `${f(50 + Math.cos(a) * rr)},${f(50 + Math.sin(a) * rr)}`;
    seg.push(`<path d="M${p(a0, 46)} A46,46 0 0 1 ${p(a1, 46)} L${p(a1, 36)} A36,36 0 0 0 ${p(a0, 36)} Z" fill="${barwy[(i + przes) % barwy.length]}" stroke="#111111" stroke-width="0.8"/>`);
  }
  if (e.toz && e.gosp?.[0]) seg.push(g(41, 77, 0.18, symbolMotywu(e.toz.motyw, najkontrastowsza(barwy, "#111111"), "#111111")));
  const kp = r.klucz === "fifa:msK" ? "#d4af37" : SREBRO, kc = r.klucz === "fifa:msK" ? ZLOTO_C : SREBRO_C;
  let t = seg.join("") + g(27, 16, 0.46, puchar("kula", kp, kc, 4)) + napis(50, 98, etyk, 15, r.barwy[0], { obw: "#ffffff", sw: 4.5, maxW: 64 });
  if (tryb === "logo") t += napis(50, 116, r.napis.join(" "), 9, "#ffffff", { obw: "#111111", sw: 2.4, maxW: 98 }) + napis(50, 130, `${e.rok ?? ""}${nazwyLinia(e) ? " · " + nazwyLinia(e) : ""}`, 8.5, "#ffffff", { obw: "#111111", sw: 2.2, maxW: 98 });
  else if (e.rok) t += napis(50, 114, String(e.rok), 11, "#ffffff", { obw: "#111111", sw: 3 });
  return svg(100, tryb === "logo" ? 136 : 118, t);
}
function rysujIo(r: RozgrywkaR, e: EdycjaRys, tryb: Tryb): Rysunek {
  const barwy = barwyGospodarzy(e.gosp, ["#0b3d91", "#d4af37"], 3);
  let t = laur(ZLOTO, ZLOTO_C) + pilka(32, 26, 36, "#ffffff", "#111111") + barwy.map((b, i) => `<circle cx="${f(50 + (i - (barwy.length - 1) / 2) * 11)}" cy="76" r="4.6" fill="${b}" stroke="#111111" stroke-width="1"/>`).join("");
  t += napis(50, 102, e.rok ? String(e.rok) : "OLYMPIC", 15, "#ffffff", { obw: "#111111", sw: 4, maxW: 80 });
  if (tryb === "logo") t += napis(50, 120, "OLYMPIC FOOTBALL", 9, "#ffffff", { obw: "#111111", sw: 2.4, maxW: 98 }) + (nazwyLinia(e) ? napis(50, 133, nazwyLinia(e), 8, "#ffffff", { obw: "#111111", sw: 2, maxW: 98 }) : "");
  return svg(100, tryb === "logo" ? 138 : 108, t);
}
function rysujSeria(r: RozgrywkaR, e: EdycjaRys): Rysunek {
  return svg(100, 100, pilka(24, 4, 52, "#ffffff", "#111111") + napis(50, 74, "FIFA", 18, "#326295", { obw: "#ffffff", sw: 5 }) + napis(50, 94, "SERIES", 16, "#326295", { obw: "#ffffff", sw: 5, maxW: 90 }) +
    (e.rok ? "" : ""));
}
/** FIFA „Football Unites the World”: okrągła niebieska odznaka, napis po okręgu, kula ziemska z południkami. */
function rysujFutw(r: RozgrywkaR): Rysunek {
  const B = r.barwy[0];
  const t = `<circle cx="50" cy="50" r="48" fill="${B}" stroke="#ffffff" stroke-width="2.5"/><circle cx="50" cy="50" r="31" fill="none" stroke="#ffffff" stroke-width="1.6"/>` +
    `<path id="futwG" d="M50,50 m-39,0 a39,39 0 1 1 78,0" fill="none"/><path id="futwD" d="M50,50 m-40.5,0 a40.5,40.5 0 0 0 81,0" fill="none"/>` +
    `<text ${F} font-size="9.6" fill="#ffffff" letter-spacing="0.6"><textPath href="#futwG" xlink:href="#futwG" startOffset="50%" text-anchor="middle">FOOTBALL UNITES</textPath></text>` +
    `<text ${F} font-size="9.6" fill="#ffffff" letter-spacing="0.6"><textPath href="#futwD" xlink:href="#futwD" startOffset="50%" text-anchor="middle">THE WORLD</textPath></text>` +
    `<circle cx="50" cy="50" r="22" fill="#ffffff"/><path d="M28,50 H72 M50,28 V72 M31,39 Q50,46 69,39 M31,61 Q50,54 69,61 M50,28 Q36,50 50,72 M50,28 Q64,50 50,72" fill="none" stroke="${B}" stroke-width="2.2"/>`;
  return svg(100, 100, t);
}
/** Liga Narodów UEFA: „flagowa” część logo — trójkąty w barwach flag (ruch w górę i w dół). Finały — wstęga FINALS; obrońca —
 *  złote trójkąty i wstęga TITLE HOLDER. */
function rysujLn(r: RozgrywkaR, e: EdycjaRys, tryb: Tryb): Rysunek {
  const zloto = e.wariant === "obronca";
  const PALETA = ["#c8102e", "#ffffff", "#0b3d91", "#13a3e0", "#2bb673", "#f2c500", "#111111", "#f28c28"];
  const baza = zloto ? ["#d9b54a", "#f3d98a", "#b8922f", "#fff4cf"] : e.gosp?.length ? [...barwyGospodarzy(e.gosp, PALETA, 4), ...PALETA] : PALETA;
  const ziarno = hasz(`ln|${e.rok ?? 0}|${(e.gosp ?? []).join()}|${e.wariant ?? ""}`);
  let t = ""; const W = 13, H = 22, rzedy = 3, kol = 7;
  for (let rz = 0; rz < rzedy; rz++) for (let c = 0; c < kol; c++) {
    const x = 50 - (kol * W) / 2 + c * W + rz * 2, y = 10 + rz * H + (c % 2 ? 3 : 0) - Math.sin(c / 2) * 4, gora = (c + rz) % 2 === 0;
    // do edycji 2027 układ barw jak dotąd; od następnej każda flaga z osobnego losu, więc żadne dwie edycje nie są takie same
    const k = (e.rok ?? 0) > 2027 ? baza[((h2) => ((h2 ^ (h2 >>> 15)) >>> 4) % baza.length)(hasz(`${rz}|${c}|${ziarno}|${rz * 7 + c}`))] : baza[(ziarno >> ((rz * kol + c) % 24)) % baza.length ^ 0] ?? baza[(rz + c) % baza.length];
    const d = gora ? `M${f(x)},${f(y + H)} L${f(x + W)},${f(y + H)} L${f(x + W / 2)},${f(y)} Z` : `M${f(x)},${f(y)} L${f(x + W)},${f(y)} L${f(x + W / 2)},${f(y + H)} Z`;
    t += `<path d="${d}" fill="${k}" stroke="#10182a" stroke-width="1.1" stroke-linejoin="round"/>`;
  }
  let h = 80;
  const wstega = e.wariant === "obronca" ? (r.typ === "finaly" ? "FINALS · HOLDER" : "TITLE HOLDER") : e.wariant === "finaly" ? "FINALS" : "";
  if (wstega) { const kw = zloto ? "#1d1f24" : "#0b1d4f"; t += `<path d="M4,80 H96 L90,89 L96,98 H4 L10,89 Z" fill="${kw}" stroke="#ffffff" stroke-width="1.4"/>` + napis(50, 93.5, wstega, 9, zloto ? "#f3d98a" : "#ffffff", { maxW: 74, ls: 0.8 }); h = 100; }
  if (tryb === "logo") { t += napis(50, h + 14, "UEFA NATIONS LEAGUE", 9.5, "#ffffff", { obw: "#0b1d4f", sw: 2.6, maxW: 98 }) + (e.rok ? napis(50, h + 28, `${e.rok - 1}/${String(e.rok).slice(2)}`, 9, "#13a3e0", { obw: "#0b1d4f", sw: 2.4 }) : "") + (nazwyLinia(e) ? napis(50, h + 41, `FINALS · ${nazwyLinia(e)}`, 8, "#ffffff", { obw: "#0b1d4f", sw: 2, maxW: 98 }) : ""); h += nazwyLinia(e) ? 46 : 32; }
  return svg(100, h, t);
}
/** European Qualifiers: serce („Play with heart”) — granat z białym obrysem i pasmem błękitu. */
function rysujEq(r: RozgrywkaR, e: EdycjaRys, tryb: Tryb): Rysunek {
  let t = `<path d="${KSZTALT.serce}" fill="#0b1d4f" stroke="#ffffff" stroke-width="3.5"/>` +
    `<path d="M50,86 C30,70 18,56 18,40 C18,27 27,19 36,19 C43,19 47,24 50,30 C53,24 57,19 64,19 C73,19 82,27 82,40 C82,56 70,70 50,86 Z" fill="none" stroke="#13a3e0" stroke-width="4"/>` +
    `<path d="M50,68 C40,60 32,52 32,42 C32,36 36,32 41,32 C45,32 48,35 50,39 C52,35 55,32 59,32 C64,32 68,36 68,42 C68,52 60,60 50,68 Z" fill="#ffffff"/>`;
  // naszywka: pod sercem cel kampanii (EURO / WORLD CUP + rok) — w grze odróżnia eliminacje EURO od eliminacji MŚ (prawdziwa
  // odznaka European Qualifiers jest wspólna; wstęga z celem to konwencja gry)
  if (tryb === "naszywka") return e.cel ? svg(100, 124, t + napis(50, 118, e.cel, 10, "#ffffff", { obw: "#0b1d4f", sw: 3, maxW: 96 })) : svg(100, 110, t);
  t += napis(50, 124, "EUROPEAN QUALIFIERS", 9.5, "#ffffff", { obw: "#0b1d4f", sw: 2.6, maxW: 98 }) + (e.cel ? napis(50, 138, e.cel, 9, "#13a3e0", { obw: "#0b1d4f", sw: 2.4, maxW: 98 }) : "");
  return svg(100, 144, t);
}
/** EURO: puchar Henri Delaunay w pierścieniu z segmentów (styl logo EURO 2024) — segmenty w barwach gospodarzy edycji. */
function rysujEuro(r: RozgrywkaR, e: EdycjaRys, tryb: Tryb, zloty = false): Rysunek {
  const barwy = zloty ? ["#d9b54a", "#f3d98a", "#b8922f"] : barwyGospodarzy(e.gosp, ["#143cdb", "#c8102e", "#ffffff", "#2bb673", "#f2c500"], 5);
  const n = e.toz && !zloty ? [16, 20, 24, 28][e.toz.wariant] : 24, p = (a: number, rr: number) => `${f(50 + Math.cos(a) * rr)},${f(50 + Math.sin(a) * rr)}`;
  let t = "";
  // wygenerowana edycja: wewnętrzny pierścień kropek w barwach gospodarza (wzór „mozaika” / „fala”) albo cienki pierścień
  if (e.toz && !zloty) {
    const pal = e.toz.paleta;
    if (e.toz.wzor === "mozaika" || e.toz.wzor === "fala") for (let i = 0; i < n; i++) { const a = (i + 0.5) * 2 * Math.PI / n - Math.PI / 2; t += `<circle cx="${f(50 + Math.cos(a) * 33)}" cy="${f(50 + Math.sin(a) * 33)}" r="1.9" fill="${pal[i % pal.length]}" stroke="#111111" stroke-width="0.4"/>`; }
    else t += `<circle cx="50" cy="50" r="33.5" fill="none" stroke="${pal[0]}" stroke-width="1.6"/>`;
  }
  for (let i = 0; i < n; i++) { const a0 = (i * 2 * Math.PI) / n - Math.PI / 2, a1 = a0 + (2 * Math.PI) / n - 0.035; t += `<path d="M${p(a0, 48)} A48,48 0 0 1 ${p(a1, 48)} L${p(a1, 37)} A37,37 0 0 0 ${p(a0, 37)} Z" fill="${barwy[(i + hasz(String(e.rok)) ) % barwy.length]}" stroke="#111111" stroke-width="0.7"/>`; }
  t += g(24, 20, 0.52, puchar("uszy", zloty ? ZLOTO : SREBRO, zloty ? ZLOTO_C : SREBRO_C, 4));
  let h = 100;
  if (zloty) { t += napis(50, 112, `WINNER ${e.rok ?? ""}`.trim(), 11, ZLOTO, { obw: "#3a2a05", sw: 2.6, maxW: 96 }); h = 116; }
  // wygenerowana edycja: rok pod pierścieniem na naszywce — ten sam gospodarz po latach nie dostaje identycznej naszywki
  else if (tryb === "naszywka" && e.toz && e.rok) { t += napis(50, 112, String(e.rok), 11, "#ffffff", { obw: "#111111", sw: 3 }); h = 116; }
  if (tryb === "logo") { t += napis(50, h + 14, `${r.klucz === "uefa:euk" ? "WOMEN'S EURO" : "UEFA EURO"} ${e.rok ?? ""}`.trim(), 11, "#ffffff", { obw: "#143cdb", sw: 3, maxW: 98 }) + (nazwyLinia(e) ? napis(50, h + 28, nazwyLinia(e), 8, "#ffffff", { obw: "#111111", sw: 2, maxW: 98 }) : ""); h += nazwyLinia(e) ? 34 : 20; }
  return svg(100, h, t);
}
/** Młodzieżowe UEFA (U-21, U-19, U-17): puchar w półpierścieniu barw gospodarzy + duży napis kategorii; eliminacje — granatowy
 *  półpierścień i wstęga QUALIFYING. */
function rysujUefaMl(r: RozgrywkaR, e: EdycjaRys, tryb: Tryb): Rysunek {
  const el = r.typ === "eliminacje";
  const barwy = el ? [r.barwy[0], r.barwy[2], "#ffffff"] : barwyGospodarzy(e.gosp, [r.barwy[0], r.barwy[2], "#ffffff"], 5);
  const n = 12, p = (a: number, rr: number) => `${f(50 + Math.cos(a) * rr)},${f(46 + Math.sin(a) * rr)}`;
  let t = "";
  const przes = el ? (e.rok ?? 0) % barwy.length : e.toz ? e.toz.ziarno % barwy.length : 0;
  for (let i = 0; i < n; i++) { const a0 = Math.PI + (i * Math.PI) / n, a1 = a0 + Math.PI / n - 0.04; t += `<path d="M${p(a0, 44)} A44,44 0 0 1 ${p(a1, 44)} L${p(a1, 35)} A35,35 0 0 0 ${p(a0, 35)} Z" fill="${barwy[(i + przes) % barwy.length]}" stroke="#111111" stroke-width="0.7"/>`; }
  t += g(31, 8, 0.38, puchar("uszy", SREBRO, SREBRO_C, 4));
  const kat = (r.kat.includes("K") ? "W" : "") + (r.napis.find((x) => /UNDER/.test(x))?.replace("UNDER-", "U") ?? "U21");
  t += napis(50, 76, kat, 24, r.barwy[0], { obw: "#ffffff", sw: 5, maxW: 80 });
  let h = 84;
  if (el) { t += `<path d="M6,82 H94 L88,90 L94,98 H6 L12,90 Z" fill="${r.barwy[0]}" stroke="#ffffff" stroke-width="1.4"/>` + napis(50, 94, e.rok ? `QUALIFYING ${e.rok}` : "QUALIFYING", 8.5, "#ffffff", { maxW: 70, ls: 0.6 }); h = 100; }
  else if (e.rok) { t += napis(50, 96, String(e.rok), 11, "#ffffff", { obw: r.barwy[0], sw: 3 }); h = 100; }
  if (tryb === "logo") { t += napis(50, h + 13, `UEFA ${r.kat.includes("K") ? "WOMEN'S" : "EUROPEAN"} ${r.napis.find((x) => /UNDER/.test(x)) ?? ""}`, 8, "#ffffff", { obw: r.barwy[0], sw: 2.2, maxW: 98 }) + (nazwyLinia(e) && !el ? napis(50, h + 26, nazwyLinia(e), 8, "#ffffff", { obw: "#111111", sw: 2, maxW: 98 }) : ""); h += 32; }
  return svg(100, h, t);
}
/** Kampanie (RESPECT, NO TO RACISM, #EQUALGAME): sam znak słowny z obwódką haftu — bez plakietki. */
function rysujKampanie(r: RozgrywkaR): Rysunek {
  const [k, b] = [r.barwy[0], r.barwy[2]];
  if (r.napis.length === 1) return svg(120, 40, napis(60, 29, r.napis[0], 22, k, { obw: "#ffffff", sw: 5, maxW: 112, ls: 1 }) + `<path d="M14,35 H106" stroke="${b}" stroke-width="3" stroke-linecap="round"/>`);
  return svg(110, 56, napis(55, 23, r.napis[0], 19, k, { obw: "#ffffff", sw: 5, maxW: 100 }) + napis(55, 48, r.napis[1], 19, b, { obw: "#ffffff", sw: 5, maxW: 100 }));
}
/** Złota odznaka mistrza świata (od finału do finału): znak MŚ w złocie + CHAMPIONS. */
const rysujMistrza = (r: RozgrywkaR, e: EdycjaRys, tryb: Tryb) => rysujFifaMs(r, { ...e, real: true }, tryb, true);

/** Turnieje i eliminacje konfederacji, regionalne, Puchar Arabski, Finalissima, LN CONCACAF: kształt w stylu organizatora, pas
 *  barw gospodarzy (motyw kraju), puchar organizatora, nazwa i rok. */
const KSZTALT_ORG: Record<string, keyof typeof KSZTALT> = { CONMEBOL: "tarcza", CAF: "kolo", AFC: "szesciokat", CONCACAF: "tarcza", OFC: "kolo", "UEFA-CONMEBOL": "tarcza", FIFA: "luk", UEFA: "tarcza", MKOl: "kolo" };
function rysujKonf(r: RozgrywkaR, e: EdycjaRys, tryb: Tryb): Rysunek {
  const el = r.styl === "konfEl", reg = r.styl === "region", liga = r.styl === "konfLiga";
  if (!el && !liga && e.toz && e.gosp?.length) return rysujGosp(r, e, tryb);
  const ks = KSZTALT[reg ? (hasz(r.klucz) % 2 ? "romb" : "proporzec") : r.styl === "fifaPuchar" ? "luk" : liga ? "szesciokat" : KSZTALT_ORG[r.org] ?? "tarcza"];
  const [B, A] = r.barwy;
  const host = !el && !liga && e.gosp?.length ? barwyGospodarzy(e.gosp, [r.barwy[2], A], 4) : null;
  const id = `k${hasz(`${r.klucz}|${e.rok ?? 0}|${(e.gosp ?? []).join()}|${e.kat ?? ""}`) % 100000}`;
  let t = `<path d="${ks}" fill="${B}"/>`;
  // pas barw: gospodarzy (motyw edycji) albo organizatora (eliminacje, liga)
  t += pasy(id, ks, host ?? [A, r.barwy[2]], 70, 20, host ? -14 + (hasz(id) % 9) : -10);
  // motyw kraju-gospodarza w tle pola (półprzezroczysty, duży) — każda edycja inna, zawsze ta sama dla tych samych gospodarzy
  if (host && e.gosp?.[0]) t += `<g clip-path="url(#${id})" opacity="0.22">${g(48, 4, 0.5, symbolMotywu(motywKraju(e.gosp[0], r.org), "#ffffff", "#ffffff"))}</g>`;
  if (host && e.toz) t += ornament(id, e.toz, host);
  t += `<path d="${ks}" fill="none" stroke="${A}" stroke-width="4"/>`;
  // wariant 1 i 3: podwójna krawędź (wewnętrzny obrys w barwie gospodarza) — jak odświeżane co edycję logotypy konfederacji
  if (host && e.toz && e.toz.wariant % 2 === 1) t += `<g transform="translate(50 55) scale(0.9) translate(-50 -55)"><path d="${ks}" fill="none" stroke="${najkontrastowsza(host, B)}" stroke-width="1.6"/></g>`;
  // znak
  if (liga) t += `<path d="M24,58 L50,34 L76,58 M24,44 L50,20 L76,44" fill="none" stroke="${r.barwy[1]}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path d="M24,58 L50,34 L76,58" fill="none" stroke="${r.barwy[2]}" stroke-width="3" stroke-linecap="round"/>`;
  else t += g(28, 10, 0.44, puchar(r.znak, r.klucz === "conmebol:copa" || r.klucz === "fifa:finalissima" ? SREBRO : ZLOTO, r.klucz === "conmebol:copa" || r.klucz === "fifa:finalissima" ? SREBRO_C : ZLOTO_C, 4));
  if (host && e.gosp?.[0]) t += g(8, 8, 0.18, symbolMotywu(motywKraju(e.gosp[0], r.org), najkontrastowsza(host, B), "#111111"));
  // napis organizatora / rozgrywek
  const ORG_SKR = /^(CAF|AFC|OFC|FIFA|CONMEBOL|CONCACAF)$/;
  const glowny = el && r.napis.length > 1 ? r.napis[0] : r.napis.length > 1 && !ORG_SKR.test(r.napis[0]) && !el ? r.napis.join(" ") : r.napis[r.napis.length - 1];
  t += napis(50, 66, glowny, glowny.length > 9 ? 10 : 13, "#ffffff", { obw: B, sw: 3, maxW: 74 });
  const dol = el ? `${r.napis[1] ?? "QUALIFIERS"}${e.rok ? ` ${e.rok}` : ""}` : liga ? (e.rok ? `${e.rok - 1}/${String(e.rok).slice(2)}` : "") : e.rok ? String(e.rok) : r.napis[0] !== glowny ? r.napis[0] : "";
  if (dol) t += napis(50, 86, dol, 11, "#ffffff", { obw: "#111111", sw: 3, maxW: 60 });
  let h = 110;
  if (tryb === "logo") { t += napis(50, 124, r.napis.join(" "), 8.5, "#ffffff", { obw: B, sw: 2.4, maxW: 98 }) + (nazwyLinia(e) ? napis(50, 137, nazwyLinia(e), 8, "#ffffff", { obw: "#111111", sw: 2, maxW: 98 }) : ""); h = nazwyLinia(e) ? 142 : 130; }
  return svg(100, h, t, "");
}

/** Kształty rodzin: każda rozgrywka ma swój stały kształt i układ (styl), każda edycja — barwy, motyw i ornament gospodarza. */
const KSZTALT_R: Record<string, string> = {
  tarcza: KSZTALT.tarcza, kolo: KSZTALT.kolo, szesciokat: KSZTALT.szesciokat, proporzec: KSZTALT.proporzec, luk: KSZTALT.luk,
  herbowa: "M50,2 C62,9 78,10 92,8 C95,30 94,58 84,78 C76,92 62,101 50,108 C38,101 24,92 16,78 C6,58 5,30 8,8 C22,10 38,9 50,2 Z",
  osmiokat: "M30,4 H70 L96,31 V79 L70,106 H30 L4,79 V31 Z",
  kropla: "M50,2 C74,2 95,20 95,46 C95,76 66,92 50,109 C34,92 5,76 5,46 C5,20 26,2 50,2 Z",
  wstega: "M8,8 Q50,-2 92,8 V88 Q50,122 8,88 Z",
  kwadrat: "M22,4 H78 Q96,4 96,22 V88 Q96,106 78,106 H22 Q4,106 4,88 V22 Q4,4 22,4 Z",
  skrzydlo: "M4,18 L50,3 L96,18 L90,72 L50,108 L10,72 Z",
};
const NAZWY_K = Object.keys(KSZTALT_R);
const mieszaj = (a: string, b: string, t: number) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0")).join("");
const nasycenie = (c: string) => { const v = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); return Math.max(...v) - Math.min(...v); };

/** Edycja z gospodarzem (seniorzy, młodzież, kobiety, regiony; trawa, futsal, plaża): pole w barwach gospodarza, znak dyscypliny. */
function rysujGosp(r: RozgrywkaR, e: EdycjaRys, tryb: Tryb): Rysunek {
  const toz = e.toz as TozWizualna, zr = hasz(`rodzina|${r.klucz}`), id = `n${(hasz(`${r.klucz}|${e.rok ?? 0}|${(e.gosp ?? []).join()}|${e.kat ?? ""}`) >>> 0).toString(36)}`;
  const ks = KSZTALT_R[r.styl === "konf" && !r.dysc && !r.kat.includes("K") ? KSZTALT_ORG[r.org] ?? "tarcza" : NAZWY_K[zr % NAZWY_K.length]];
  const host = barwyGospodarzy(e.gosp, [r.barwy[0], r.barwy[2]], 4).map((c) => (/^#[0-9a-f]{6}$/i.test(c) ? c : r.barwy[0]));
  // pole: najmocniejsza ciemniejsza barwa gospodarza (co drugi wariant — druga), nigdy biel; jasna flaga → barwa organizatora
  const ciemne = host.filter((c) => jasnosc(c) < 0.4 && nasycenie(c) > 60), P = ciemne[toz.wariant % 2 && ciemne.length > 1 ? 1 : 0] ?? r.barwy[0];
  const G1 = mieszaj(P, "#ffffff", 0.14), G2 = mieszaj(P, "#000000", 0.45), inne = host.filter((c) => c !== P), A = najkontrastowsza(inne.length ? inne : ["#ffffff"], P), Z = r.barwy[1];
  const met = jasnosc(Z) > 0.18 ? Z : ZLOTO, mCien = mieszaj(met, "#000000", 0.5), pasB = inne.length > 1 ? inne : [A, "#ffffff"].filter((c, i, l) => l.indexOf(c) === i);
  const defs = `<linearGradient id="${id}g" x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" stop-color="${G1}"/><stop offset="0.5" stop-color="${P}"/><stop offset="1" stop-color="${G2}"/></linearGradient><linearGradient id="${id}m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${mieszaj(met, "#ffffff", 0.55)}"/><stop offset="0.45" stop-color="${met}"/><stop offset="1" stop-color="${mCien}"/></linearGradient><clipPath id="${id}"><path d="${ks}"/></clipPath>`;
  let w = `<path d="${ks}" fill="url(#${id}g)"/>` + ornament(id, toz, [A, ...inne]).replace(/ clip-path="[^"]*"/, "");
  // motyw kraju w tle, duży, przycięty
  const mot = motywKraju(e.gosp?.[0] ?? "", r.org), uk = (zr >>> 6) % 3;
  w += `<g opacity="0.3">${g(uk === 1 ? 2 : 46, uk === 2 ? -4 : 2, 0.56, symbolMotywu(mot, A, A))}</g>`;
  // podłoże dyscypliny i znak: trawa — puchar, futsal — parkiet z linią i mała piłka z klepką, plaża — słońce, fala, piasek i piłka
  if (r.dysc === "plaza") {
    w += `<circle cx="${uk === 1 ? 68 : 32}" cy="25" r="12" fill="#ffd34d" stroke="#fff3c4" stroke-width="1.6"/><path d="M-2,50 Q12,38 26,49 T54,48 T82,48 T110,46 V80 H-2 Z" fill="#1fa3c4"/><path d="M-2,50 Q12,38 26,49 T54,48 T82,48 T110,46" fill="none" stroke="#ffffff" stroke-width="2.4"/><path d="M-2,62 Q25,53 50,60 T102,57 V112 H-2 Z" fill="#ecc98a"/><path d="M4,68 q6,-3 12,0 M78,67 q6,-3 12,0" stroke="#c99a55" stroke-width="1.4" fill="none"/>` + pilka(31, 21, 38, "#ffffff", A === "#ffffff" ? P : mieszaj(A, "#000000", 0.25));
  } else if (r.dysc === "futsal") {
    w += `<path d="M-2,50 H102 V112 H-2 Z" fill="#c98d4e"/>` + [-40, -20, 0, 20, 40].map((x) => `<path d="M${50 + x * 0.6},50 L${50 + x * 2.2},112" stroke="#9c6530" stroke-width="1"/>`).join("") + `<path d="M8,50 C20,67 80,67 92,50" fill="none" stroke="#ffffff" stroke-width="2.6"/><path d="M-2,50 H102" stroke="#ffffff" stroke-width="2"/>` +
      `<path d="M12,14 Q24,24 36,30 M8,24 Q22,33 35,37 M9,36 Q22,42 35,43" stroke="${A}" stroke-width="3" stroke-linecap="round" fill="none"/>` + pilka(32, 14, 40, "#ffffff", A === "#ffffff" ? P : mieszaj(A, "#000000", 0.25));
  } else {
    w += `<ellipse cx="50" cy="34" rx="25" ry="27" fill="#ffffff" opacity="0.13"/>` + g(26, 7, 0.48, puchar(r.znak, `url(#${id}m)`, mCien, 3.4));
  }
  // wstęga barw gospodarza pod napisem
  const kat = [-9, 0, 7][(zr >>> 9) % 3], hp = 5.5;
  w += `<g transform="rotate(${kat} 50 82)"><rect x="-30" y="56" width="160" height="26" fill="${G2}"/>${pasB.slice(0, 3).map((c, i, l) => `<rect x="-30" y="${f(56 - (i + 1) * hp / l.length)}" width="160" height="${f(hp / l.length + 0.2)}" fill="${c}"/><rect x="-30" y="${f(82 + i * hp / l.length)}" width="160" height="${f(hp / l.length + 0.2)}" fill="${c}"/>`).join("")}</g><rect y="84.5" width="100" height="28" fill="${G2}" opacity="${kat ? 0 : 0.9}"/>`;
  let t = `<g clip-path="url(#${id})">${w}</g><path d="${ks}" fill="none" stroke="${mieszaj(met, "#000000", 0.62)}" stroke-width="6"/><path d="${ks}" fill="none" stroke="url(#${id}m)" stroke-width="4"/>` +
    `<g transform="translate(50 55) scale(0.915) translate(-50 -55)"><path d="${ks}" fill="none" stroke="${toz.wariant % 2 ? A : "#ffffff"}" stroke-width="1" opacity="0.85"/></g>`;
  // napis: rozgrywki w dwóch wierszach (krótszy organizator/kategoria nad główną nazwą), rok na metalowej tabliczce
  const n = r.napis.filter(Boolean), dwa = n.length > 1, gl = dwa ? n.slice(1).join(" ") : n[0], T = "#ffffff";
  const sz = KSZTALT_R.skrzydlo === ks || KSZTALT_R.kropla === ks ? 60 : KSZTALT_R.kolo === ks ? 70 : 66;
  t += `<g transform="rotate(${kat} 50 72)">${dwa ? napis(50, 65, n[0], 7.6, A === P ? T : jasnosc(A) > 0.35 ? A : T, { maxW: sz - 6 }) : ""}${napis(50, dwa ? 77 : 73.5, gl, gl.length > 12 ? 9.6 : gl.length > 7 ? 11 : 13, T, { obw: "#0a0f18", sw: 1.6, maxW: sz })}</g>`;
  t += `<path d="M31,85 H69 L65,97.5 H35 Z" fill="url(#${id}m)" stroke="${mCien}" stroke-width="1.2" stroke-linejoin="round"/>` + napis(50, 95.2, String(e.rok ?? ""), 10.5, "#10151f", { maxW: 27 });
  let h = 112;
  if (tryb === "logo") { t += napis(50, 124, r.napis.join(" "), 8.5, "#ffffff", { obw: "#0a0f18", sw: 2.4, maxW: 98 }) + (nazwyLinia(e) ? napis(50, 137, nazwyLinia(e), 8, "#ffffff", { obw: "#111111", sw: 2, maxW: 98 }) : ""); h = nazwyLinia(e) ? 142 : 130; }
  return svg(100, h, t, defs);
}

/** Ornament edycji w górnej części znaku (przycięty do kształtu `id`): promienie, pionowe smugi, fale albo mozaika. */
function ornament(id: string, toz: TozWizualna, host: string[]): string {
  let o = "";
  if (toz.wzor === "pasy") for (let i = 0; i < 9; i++) { const a = Math.PI * (1.08 + i * 0.105); o += `<path d="M50,58 L${f(50 + Math.cos(a) * 90)},${f(58 + Math.sin(a) * 90)} L${f(50 + Math.cos(a + 0.05) * 90)},${f(58 + Math.sin(a + 0.05) * 90)} Z" fill="${host[i % host.length]}"/>`; }
  else if (toz.wzor === "pionowe") for (let i = 0; i < 6; i++) o += `<rect x="${f(8 + i * 15)}" y="0" width="5" height="60" fill="${host[i % host.length]}"/>`;
  else if (toz.wzor === "fala") for (let i = 0; i < 3; i++) o += `<path d="M0,${12 + i * 14} Q25,${4 + i * 14} 50,${12 + i * 14} T100,${12 + i * 14}" fill="none" stroke="${host[i % host.length]}" stroke-width="3.5"/>`;
  else for (let x = 0; x < 6; x++) for (let y = 0; y < 3; y++) o += `<path d="M${f(4 + x * 16)},${f(4 + y * 16)} l8,14 l-16,0 Z" fill="${host[(x + y) % host.length]}"/>`;
  return `<g clip-path="url(#${id})" opacity="0.3">${o}</g>`;
}

/** Rysunek wpisu katalogu w danej edycji. */
export function rysuj(r: RozgrywkaR, e: EdycjaRys = {}, tryb: Tryb = "naszywka"): Rysunek {
  const ed: EdycjaRys = { ...e, wariant: e.wariant ?? r.wariant };
  switch (r.styl) {
    case "fifaMs": return rysujFifaMs(r, ed, tryb);
    case "fifaEl": return rysujFifaEl(r, ed, tryb);
    case "fifaMl": return rysujFifaMl(r, ed, tryb, r.napis.join(" ").match(/U-\d\d/)?.[0] ?? "U-20");
    case "fifaK": return rysujFifaMl(r, ed, tryb, "WOMEN'S");
    case "io": return rysujIo(r, ed, tryb);
    case "fifaSeria": return rysujSeria(r, ed);
    case "futw": return rysujFutw(r);
    case "uefaLn": return rysujLn(r, ed, tryb);
    case "uefaEq": return rysujEq(r, ed, tryb);
    case "uefaEuro": return rysujEuro(r, ed, tryb);
    case "uefaZwyciezca": return rysujEuro(r, ed, tryb, true);
    case "uefaMl": return rysujUefaMl(r, ed, tryb);
    case "fifaMistrz": return rysujMistrza(r, ed, tryb);
    case "kampania": return rysujKampanie(r);
    default: return rysujKonf(r, ed, tryb);
  }
}
export { obwodkaDla };
