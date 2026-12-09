// Herb fikcyjnego nowego klubu (#1160) — projekt w konwencji polskich klubów amatorskich (tarcza hiszpańska / zwieńczona /
// ostrołukowa / owalna albo okrągła odznaka z napisem w otoku), podział heraldyczny w barwach klubu, godło (piłka klasyczna,
// kłos, słońce, wieża, świerk, fale, podkowa — dobrane do miejscowości), wstęga z nazwą miejscowości i rokiem założenia,
// podwójny obrys i światłocień. Wynik: SVG (tekst) — trafia jako data URI do `klub.herbWlasny`, więc działa wszędzie tam,
// gdzie herby z pliku: Herb.tsx (2D), Herb3D (emaliowana odznaka), tekstury strojów 3D (uriHerbu). Deterministyczny z DNA.
import { Los } from "../generatorSwiata/los";

export type Tarcza = "hiszpanska" | "zwienczona" | "ostrolukowa" | "owalna" | "odznaka";
export type Podzial = "pole" | "pas" | "slup" | "skos" | "polowa" | "glowica" | "szachownica" | "krokiew";
export type Godlo = "pilka" | "klos" | "slonce" | "wieza" | "swierk" | "fale" | "podkowa" | "gwiazda";

export interface ProjektHerbu { tarcza: Tarcza; podzial: Podzial; godlo: Godlo; pilkaZGodlem: boolean; forma: string; miejscowosc: string; rok: number; barwy: [string, string]; zloto: boolean }

const CIEMNY = "#16181d", ZLOTO = "#d4a72c", BIEL = "#ffffff";
const jasnosc = (h: string) => { const n = parseInt(h.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
const mieszaj = (h: string, cel: number, t: number) => "#" + [16, 8, 0].map((s) => { const c = (parseInt(h.slice(1), 16) >> s) & 255; return Math.round(c + (cel - c) * t).toString(16).padStart(2, "0"); }).join("");
const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Dobór projektu: forma prawna z nazwy (LKS, GKS, KS, UKS…), godło z charakteru miejscowości, barwy klubu. */
export function projektHerbu(dna: number, nazwa: string, miejscowosc: string, rok: number, barwy: [string, string], typMiejscowosci = "village"): ProjektHerbu {
  const los = new Los(dna, "herb-nowy");
  const forma = (nazwa.match(/^(LKS|GKS|KS|UKS|LZS|GLKS|MKS|TS|AP|SKS|KP|GLZS|LUKS)\b/) ?? [""])[0];
  const szkolny = /^(UKS|AP|LUKS|SKS)\b/.test(nazwa) || /Akademia/.test(nazwa);
  const tarcza = los.wazone<Tarcza>(["hiszpanska", "zwienczona", "ostrolukowa", "owalna", "odznaka"], (t) => (t === "odznaka" ? (szkolny ? 5 : 2) : t === "hiszpanska" ? 4 : t === "zwienczona" ? 3 : t === "ostrolukowa" ? 2 : 1));
  const wiejskie: Godlo[] = ["klos", "slonce", "swierk", "podkowa", "fale", "pilka", "gwiazda"];
  const miejskie: Godlo[] = ["wieza", "pilka", "gwiazda", "slonce", "fale"];
  const nazwaGodla: [RegExp, Godlo][] = [[/Orze|Sok|Jastrz|Sęp/i, "gwiazda"], [/Plon|Kłos|Ziarno/i, "klos"], [/Iskra|Zryw|Start|Grom|Błysk/i, "slonce"], [/Las|Bór|Dąb|Jod|Świerk/i, "swierk"], [/Wisł|Odra|Wart|Fala|Zdrój|Potok|Nurt/i, "fale"], [/Stal|Kuźni|Hutnik/i, "podkowa"], [/Zamek|Grod|Wież/i, "wieza"]];
  const godlo = nazwaGodla.find(([r]) => r.test(nazwa))?.[1] ?? los.z(typMiejscowosci === "town" ? miejskie : wiejskie);
  const podzial = los.wazone<Podzial>(["pole", "pas", "slup", "skos", "polowa", "glowica", "szachownica", "krokiew"], (p) => (p === "glowica" ? 3 : p === "polowa" ? 2.5 : p === "pas" || p === "skos" ? 2 : p === "szachownica" ? 0.8 : 1.5));
  return { tarcza, podzial, godlo, pilkaZGodlem: godlo !== "pilka" && los.szansa(0.55), forma, miejscowosc, rok, barwy, zloto: los.szansa(0.35) };
}

// ——— kształty tarcz (viewBox 0 0 200 240) ———
const TARCZE: Record<Exclude<Tarcza, "odznaka">, string> = {
  hiszpanska: "M22 22 H178 V128 C178 182 146 210 100 228 C54 210 22 182 22 128 Z",
  zwienczona: "M22 34 L58 34 L78 18 L100 30 L122 18 L142 34 L178 34 V130 C178 184 146 210 100 228 C54 210 22 184 22 130 Z",
  ostrolukowa: "M22 22 H178 V112 C178 168 142 204 100 228 C58 204 22 168 22 112 Z",
  owalna: "M100 14 C160 14 182 66 182 122 C182 182 146 226 100 226 C54 226 18 182 18 122 C18 66 40 14 100 14 Z",
};

function pilka(cx: number, cy: number, r: number, obrys: string): string {
  // piłka klasyczna: biała sfera, centralny pięciokąt + 5 łat przy krawędzi, szwy
  const pent = (x: number, y: number, rr: number, obr = 0) => Array.from({ length: 5 }, (_, i) => { const a = obr + (-90 + i * 72) * Math.PI / 180; return `${(x + rr * Math.cos(a)).toFixed(1)},${(y + rr * Math.sin(a)).toFixed(1)}`; }).join(" ");
  let s = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${BIEL}" stroke="${obrys}" stroke-width="${(r * 0.09).toFixed(1)}"/>`;
  s += `<polygon points="${pent(cx, cy, r * 0.33)}" fill="${obrys}"/>`;
  for (let i = 0; i < 5; i++) {
    const a = (-90 + i * 72) * Math.PI / 180, x = cx + r * 0.8 * Math.cos(a), y = cy + r * 0.8 * Math.sin(a);
    s += `<line x1="${(cx + r * 0.33 * Math.cos(a)).toFixed(1)}" y1="${(cy + r * 0.33 * Math.sin(a)).toFixed(1)}" x2="${(cx + r * 0.62 * Math.cos(a)).toFixed(1)}" y2="${(cy + r * 0.62 * Math.sin(a)).toFixed(1)}" stroke="${obrys}" stroke-width="${(r * 0.06).toFixed(1)}"/>`;
    s += `<polygon points="${pent(x, y, r * 0.24, a + Math.PI / 2 + Math.PI)}" fill="${obrys}" clip-path="url(#kp)"/>`;
  }
  return `<clipPath id="kp"><circle cx="${cx}" cy="${cy}" r="${r * 0.96}"/></clipPath>` + s + `<ellipse cx="${cx - r * 0.32}" cy="${cy - r * 0.38}" rx="${r * 0.28}" ry="${r * 0.14}" fill="#ffffff" opacity="0.55" transform="rotate(-35 ${cx - r * 0.32} ${cy - r * 0.38})"/>`;
}

function godloSvg(g: Godlo, cx: number, cy: number, sk: number, kolor: string, obrys: string): string {
  const t = `transform="translate(${cx} ${cy}) scale(${sk})"`;
  const st = `stroke="${obrys}" stroke-width="2.2" stroke-linejoin="round"`;
  switch (g) {
    case "klos": {
      let z = "";
      for (let i = 0; i < 6; i++) { const y = -30 + i * 10; z += `<ellipse cx="-7" cy="${y}" rx="5.5" ry="9" transform="rotate(-28 -7 ${y})" fill="${kolor}" ${st}/><ellipse cx="7" cy="${y}" rx="5.5" ry="9" transform="rotate(28 7 ${y})" fill="${kolor}" ${st}/>`; }
      return `<g ${t}><path d="M0 -44 L0 46" stroke="${obrys}" stroke-width="5" stroke-linecap="round"/><path d="M0 -44 L0 46" stroke="${kolor}" stroke-width="2.4"/>${z}<ellipse cx="0" cy="-40" rx="5" ry="9" fill="${kolor}" ${st}/></g>`;
    }
    case "slonce": {
      let p = "";
      for (let i = 0; i < 16; i++) { const a = i * 22.5 * Math.PI / 180, r1 = 24, r2 = i % 2 ? 36 : 44; p += `<polygon points="${(r1 * Math.cos(a - 0.12)).toFixed(1)},${(r1 * Math.sin(a - 0.12)).toFixed(1)} ${(r2 * Math.cos(a)).toFixed(1)},${(r2 * Math.sin(a)).toFixed(1)} ${(r1 * Math.cos(a + 0.12)).toFixed(1)},${(r1 * Math.sin(a + 0.12)).toFixed(1)}" fill="${kolor}" ${st}/>`; }
      return `<g ${t}>${p}<circle r="24" fill="${kolor}" ${st}/></g>`;
    }
    case "wieza":
      return `<g ${t}><path d="M-26 44 V-18 H-30 V-40 H-20 V-32 H-10 V-40 H0 V-32 H10 V-40 H20 V-32 H30 V-40 H30 V-18 H26 V44 Z" fill="${kolor}" ${st}/><path d="M-9 44 V22 C-9 12 9 12 9 22 V44 Z" fill="${obrys}"/><rect x="-5" y="-12" width="10" height="16" rx="5" fill="${obrys}"/></g>`;
    case "swierk":
      return `<g ${t}><path d="M0 -46 L18 -20 H9 L26 4 H14 L32 28 H-32 L-14 4 H-26 L-9 -20 H-18 Z" fill="${kolor}" ${st}/><rect x="-5" y="28" width="10" height="16" fill="${obrys}"/></g>`;
    case "fale":
      return `<g ${t} fill="none" stroke-linecap="round">${[-22, 0, 22].map((y) => `<path d="M-40 ${y} C-30 ${y - 12} -20 ${y - 12} -10 ${y} S10 ${y + 12} 20 ${y} S40 ${y - 12} 44 ${y}" stroke="${obrys}" stroke-width="12"/><path d="M-40 ${y} C-30 ${y - 12} -20 ${y - 12} -10 ${y} S10 ${y + 12} 20 ${y} S40 ${y - 12} 44 ${y}" stroke="${kolor}" stroke-width="7"/>`).join("")}</g>`;
    case "podkowa":
      return `<g ${t}><path d="M-30 -30 C-38 10 -22 42 0 42 C22 42 38 10 30 -30 L18 -30 C24 2 14 28 0 28 C-14 28 -24 2 -18 -30 Z" fill="${kolor}" ${st}/>${[-1, 1].map((sx) => [-16, 0, 16].map((y) => `<circle cx="${sx * (24 - Math.abs(y) * 0.2)}" cy="${y}" r="2.6" fill="${obrys}"/>`).join("")).join("")}</g>`;
    case "gwiazda": {
      const pk = Array.from({ length: 10 }, (_, i) => { const a = (-90 + i * 36) * Math.PI / 180, r = i % 2 ? 17 : 42; return `${(r * Math.cos(a)).toFixed(1)},${(r * Math.sin(a)).toFixed(1)}`; }).join(" ");
      return `<g ${t}><polygon points="${pk}" fill="${kolor}" ${st}/></g>`;
    }
    default: return "";
  }
}

function podzialSvg(p: Podzial, a: string): string {
  switch (p) {
    case "pas": return `<rect x="0" y="92" width="200" height="56" fill="${a}"/>`;
    case "slup": return `<rect x="72" y="0" width="56" height="240" fill="${a}"/>`;
    case "skos": return `<polygon points="0,40 40,0 200,160 200,240 160,240 0,80" fill="${a}"/>`;
    case "polowa": return `<rect x="100" y="0" width="100" height="240" fill="${a}"/>`;
    case "glowica": return `<rect x="0" y="0" width="200" height="74" fill="${a}"/>`;
    case "szachownica": { let s = ""; for (let r = 0; r < 2; r++) for (let c = 0; c < 8; c++) if ((r + c) % 2) s += `<rect x="${c * 25}" y="${16 + r * 25}" width="25" height="25" fill="${a}"/>`; return s; }
    case "krokiew": return `<polygon points="0,170 100,84 200,170 200,214 100,128 0,214" fill="${a}"/>`;
    default: return "";
  }
}


/** Napis po łuku bez textPath (litera po literze, każda obrócona) — renderuje się identycznie w przeglądarce, Inkscape i react-native-svg. */
function napisLuk(t: string, cx: number, cy: number, r: number, srodekDeg: number, rozmiar: number, kolor: string, font: string, dol = false): string {
  // szerokości liter (Arial Black, w ułamkach rozmiaru) — równe odstępy optyczne
  const szer = (ch: string) => (/[IJ1Ł|]/.test(ch) ? 0.42 : ch === " " ? 0.38 : /[MWŚ]/.test(ch) ? 1.0 : /[0-9]/.test(ch) ? 0.68 : 0.76) * rozmiar + 1;
  const w = [...t].map(szer), suma = w.reduce((a, b) => a + b, 0);
  const rozpietosc = (suma / r) * 180 / Math.PI;
  let s = "", acc = 0;
  for (let i = 0; i < t.length; i++) {
    const srodekLit = acc + w[i] / 2; acc += w[i];
    if (t[i] === " ") continue;
    const off = (srodekLit / suma) * rozpietosc - rozpietosc / 2;
    const deg = dol ? srodekDeg - off : srodekDeg + off;
    const a = deg * Math.PI / 180, x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
    const obrot = dol ? deg - 90 : deg + 90;
    s += `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" dominant-baseline="central" ${font} font-size="${rozmiar}" fill="${kolor}" transform="rotate(${obrot.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})">${esc(t[i])}</text>`;
  }
  return s;
}

/** SVG herbu (200 × 240). */
export function svgHerbu(p: ProjektHerbu): string {
  let [tlo, ak] = p.barwy;
  if (Math.abs(jasnosc(tlo) - jasnosc(ak)) < 0.18) ak = jasnosc(tlo) > 0.5 ? mieszaj(tlo, 0, 0.55) : BIEL;
  const obrys = CIEMNY;
  const detal = p.zloto ? ZLOTO : BIEL;
  const godloKolor = jasnosc(tlo) > 0.75 && p.podzial === "pole" ? ak : detal;
  const rokTxt = String(p.rok);
  const miej = p.miejscowosc.toUpperCase();
  const font = `font-family="Arial Black, Arial, Helvetica, sans-serif" font-weight="900"`;
  const defs = `<defs><linearGradient id="gl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.28"/><stop offset="0.45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.22"/></linearGradient></defs>`;

  if (p.tarcza === "odznaka") {
    const napisGora = (p.forma ? `${p.forma} ` : "") + miej;
    const sr = 120;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 240" width="200" height="240">${defs}
<circle cx="100" cy="${sr}" r="96" fill="${obrys}"/><circle cx="100" cy="${sr}" r="91" fill="${tlo}"/><circle cx="100" cy="${sr}" r="88" fill="none" stroke="${detal}" stroke-width="2"/>
<circle cx="100" cy="${sr}" r="62" fill="${ak}" stroke="${detal}" stroke-width="3"/>
${napisLuk(napisGora, 100, sr, 76, -90, napisGora.length > 16 ? 12 : 15, jasnosc(tlo) > 0.6 ? obrys : BIEL, font)}
${napisLuk(rokTxt, 100, sr, 76, 90, 14, jasnosc(tlo) > 0.6 ? obrys : BIEL, font, true)}
<circle cx="28" cy="${sr}" r="4" fill="${detal}"/><circle cx="172" cy="${sr}" r="4" fill="${detal}"/>
<g clip-path="url(#wn)"><clipPath id="wn"><circle cx="100" cy="${sr}" r="60"/></clipPath>${p.godlo === "pilka" ? pilka(100, sr, 38, obrys) : godloSvg(p.godlo, 100, sr - (p.pilkaZGodlem ? 8 : 0), 0.95, godloKolor, obrys) + (p.pilkaZGodlem ? pilka(100, sr + 32, 17, obrys) : "")}</g>
<circle cx="100" cy="${sr}" r="96" fill="url(#gl)"/></svg>`;
  }

  const ksztalt = TARCZE[p.tarcza];
  const gornaKrawedz = p.tarcza === "zwienczona" ? 34 : p.tarcza === "owalna" ? 40 : 22;
  const tloGora = p.podzial === "slup" || p.podzial === "glowica" ? ak : tlo;
  const mieszane = p.podzial === "skos" || p.podzial === "polowa" || p.podzial === "szachownica";
  const formaKolor = mieszane ? BIEL : jasnosc(tloGora) > 0.6 ? obrys : BIEL;
  const formaTxt = p.forma ? `<text x="100" y="${gornaKrawedz + 38}" text-anchor="middle" ${font} font-size="30" fill="${formaKolor}" stroke="${obrys}" stroke-width="${mieszane || formaKolor === BIEL ? 4 : 0}" stroke-linejoin="round" paint-order="stroke">${esc(p.forma)}</text>` : "";
  const cy = p.forma ? 134 : 118;
  const emblemat = p.godlo === "pilka" ? pilka(100, cy, 36, obrys) : godloSvg(p.godlo, 100, cy - (p.pilkaZGodlem ? 10 : 0), p.pilkaZGodlem ? 0.78 : 0.9, godloKolor, obrys) + (p.pilkaZGodlem ? pilka(100, cy + 38, 14, obrys) : "");
  const wstegaTxt = miej.length > 14 ? miej.slice(0, 14).replace(/\s+\S*$/, "") || miej.slice(0, 14) : miej;
  const wstega = `<path d="M8 196 L30 188 L30 214 L8 222 L16 205 Z" fill="${mieszaj(ak, 0, 0.35)}" stroke="${obrys}" stroke-width="2.5"/><path d="M192 196 L170 188 L170 214 L192 222 L184 205 Z" fill="${mieszaj(ak, 0, 0.35)}" stroke="${obrys}" stroke-width="2.5"/>
<path d="M28 186 Q100 204 172 186 L172 212 Q100 230 28 212 Z" fill="${ak}" stroke="${obrys}" stroke-width="3"/>
<text x="100" y="211" text-anchor="middle" ${font} font-size="${wstegaTxt.length > 11 ? 12 : 14}" fill="${jasnosc(ak) > 0.6 ? obrys : BIEL}" letter-spacing="0.5">${esc(wstegaTxt)}</text>`;
  const ry = p.tarcza === "owalna" ? 176 : 172;
  const rokS = (x: number, t: string) => `<text x="${x}" y="${ry}" text-anchor="middle" ${font} font-size="17" fill="${detal}" stroke="${obrys}" stroke-width="3" paint-order="stroke">${t}</text>`;
  const rok = rokS(56, rokTxt.slice(0, 2)) + rokS(144, rokTxt.slice(2));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 240" width="200" height="240">${defs}
<clipPath id="tc"><path d="${ksztalt}"/></clipPath>
<path d="${ksztalt}" fill="${obrys}" transform="translate(100 120) scale(1.06) translate(-100 -120)"/>
<g clip-path="url(#tc)"><rect width="200" height="240" fill="${tlo}"/>${podzialSvg(p.podzial, ak)}<path d="${ksztalt}" fill="url(#gl)"/></g>
<path d="${ksztalt}" fill="none" stroke="${detal}" stroke-width="3" transform="translate(100 120) scale(0.94) translate(-100 -120)"/>
<path d="${ksztalt}" fill="none" stroke="${obrys}" stroke-width="4"/>
${formaTxt}${emblemat}${rok}${wstega}</svg>`;
}

/** Data URI (do `klub.herbWlasny`) — base64 z UTF-8 przez TextEncoder + btoa (przeglądarka, React Native, Node ≥ 16). */
export function uriSvg(svg: string): string {
  const b = new TextEncoder().encode(svg);
  let bin = "";
  for (let i = 0; i < b.length; i++) bin += String.fromCharCode(b[i]);
  return "data:image/svg+xml;base64," + btoa(bin);
}
