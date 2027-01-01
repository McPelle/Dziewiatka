// Studio graficzne — logo sponsora generowane z „DNA” nazwy (oryginalne, deterministyczne, bez znaków towarowych).
// Każda marka dostaje: znak (geometryczny symbol z ~14 rodzin, zawsze abstrakcyjny — nie naśladuje realnych logotypów),
// typografię (krój, grubość, światło między literami, wersaliki / kapitaliki, opcjonalny podpis branży) i kolorystykę
// (paleta marki: kolor główny, akcent, tło). Wyjście to wektor (SVG jako napis): ostry w każdej rozdzielczości.
// Warianty: „pelny” (kolor), „mono” (jeden kolor — nadruk na koszulce w kontrze do materiału), układy: poziomy (znak + napis),
// pionowy (znak nad napisem), sam znak (kwadrat: ikona na liście sponsorów), sam napis (wordmark na rękaw/kark).
// Czysty TypeScript (bez React i three.js) — używany przez LogoMarki (UI), stroje 3D (tekstura nadruku) i może przez bandy.

export type UkladLogo = "poziomy" | "pionowy" | "znak" | "napis";
export interface OpcjeLogo { /** napis w dwóch wierszach (układ „napis”, nazwa z odstępem) */ dwaWiersze?: boolean; uklad?: UkladLogo; /** jeden kolor (nadruk) — np. "#ffffff" */ mono?: string; /** tło (prostokąt pod logo); brak = przezroczyste */ tlo?: string | null;
  /** 1.6.3: marka sprzętu (buty, rękawice, stroje) — bez rodzin znaku kojarzonych z prawdziwymi producentami (pochylone belki, liść) */ sprzet?: boolean }
export interface LogoSvg { svg: string; w: number; h: number }

function fnv(s: string): number { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; }
function los(z: number) { let a = z >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const f = (x: number) => (Math.round(x * 100) / 100).toString();

// Palety marek (kolor główny, akcent) — nasycone barwy korporacyjne, bez kopiowania konkretnych firm.
const PALETY: [string, string][] = [
  ["#0b3d91", "#f2a900"], ["#c8102e", "#1a1a1a"], ["#00695c", "#9ccc65"], ["#1d2b53", "#ff6f3c"], ["#5e2ca5", "#2ec4b6"], ["#0a7e8c", "#ffd23f"],
  ["#b3001b", "#f7b801"], ["#14213d", "#fca311"], ["#2a9d8f", "#264653"], ["#e76f51", "#264653"], ["#3a0ca3", "#4cc9f0"], ["#006d77", "#e29578"],
  ["#283618", "#dda15e"], ["#9b2226", "#ee9b00"], ["#023e8a", "#00b4d8"], ["#4a4e69", "#f2e9e4"], ["#1b4332", "#d8f3dc"], ["#7b2cbf", "#ff9e00"],
  ["#d62828", "#003049"], ["#0f4c5c", "#e36414"], ["#22223b", "#c9ada7"], ["#005f73", "#94d2bd"], ["#bc4749", "#386641"], ["#212529", "#e9c46a"],
];
const KROJE = [
  // sz — średnia szerokość wersalika w em (do układu; napis i tak jest dociągany do tej szerokości atrybutem textLength)
  { r: "'Arial Black', 'Helvetica Neue', Arial, sans-serif", w: 900, sz: 0.84 },
  { r: "'Trebuchet MS', 'Segoe UI', Arial, sans-serif", w: 700, sz: 0.66 },
  { r: "Georgia, 'Times New Roman', serif", w: 700, sz: 0.74 },
  { r: "Verdana, Tahoma, Arial, sans-serif", w: 700, sz: 0.76 },
  { r: "'Arial Narrow', 'Helvetica Neue', Arial, sans-serif", w: 700, sz: 0.56 },
  { r: "Tahoma, Verdana, Arial, sans-serif", w: 800, sz: 0.68 },
];

/** Parametry marki z nazwy — stałe dla danej nazwy (DNA logo). */
/** Rodziny znaku zakazane dla marek sprzętu: 2 — trzy pochylone belki, 9 — liść (ZAKAZANE_MOTYWY w generatorKorkow/marki.ts). */
export const ZNAKI_ZAKAZANE_SPRZET = [2, 9];
export function dnaLogo(nazwa: string, sprzet = false) {
  const h = fnv("logo:" + nazwa.trim().toLowerCase()), R = los(h);
  const [kolor, akcent] = PALETY[h % PALETY.length];
  return {
    kolor, akcent, znak: ((z) => sprzet && ZNAKI_ZAKAZANE_SPRZET.includes(z) ? [0, 1, 3, 4, 5, 6, 7, 8, 10, 11, 12, 13][h % 12] : z)(Math.floor(R() * 14)), kroj: KROJE[Math.floor(R() * KROJE.length)], wersaliki: R() < 0.68, rozstaw: R() < 0.4 ? 0.12 : R() < 0.5 ? 0.04 : 0,
    obrot: Math.floor(R() * 4), proporcja: 0.85 + R() * 0.3, akcentLitera: R() < 0.3, kreska: R() < 0.35, ziarno: R(),
  };
}

/** Inicjały marki (1–2 litery) do znaku. */
function inicjaly(n: string): string {
  const s = n.replace(/[„”"'.]/g, "").split(/[\s\-–&+]+/).filter((w) => w.length > 0 && !/^(i|w|z|na|sp|s\.?a|sa|grupa)$/i.test(w));
  if (!s.length) return n.slice(0, 1).toUpperCase();
  return (s.length >= 2 ? s[0][0] + s[1][0] : s[0][0]).toUpperCase();
}

/** Znak (symbol) w kwadracie 0..100 — abstrakcyjna geometria. k1 = kolor główny, k2 = akcent, kt = kolor „wycięć” (tło/przezroczystość). */
function znakSvg(nazwa: string, d: ReturnType<typeof dnaLogo>, k1: string, k2: string, kt: string, obrys?: string): string {
  // obrys (maska wersji mono): akcent leżący NA kolorze głównym dostaje szczelinę w kolorze wycięcia, a akcent-kreska staje się
  // wycięciem — bez tego znak jednokolorowy zlewał się w pełną plamę (zgłoszenie: czarny sześciokąt producenta na żółtej koszulce)
  const A = obrys ? `fill="${k2}" stroke="${obrys}" stroke-width="6" stroke-linejoin="round"` : `fill="${k2}"`, S = obrys ?? k2;
  const R = los(fnv("znak:" + nazwa)); const ini = esc(inicjaly(nazwa));
  const tekstZnaku = (kol: string, sz = 46, y = 64) => `<text x="50" y="${y}" text-anchor="middle" font-family="${d.kroj.r}" font-weight="900" font-size="${sz}" fill="${kol}">${ini}</text>`;
  const rot = d.obrot * 90;
  switch (d.znak) {
    case 0: return `<circle cx="50" cy="50" r="46" fill="${k1}"/><circle cx="50" cy="50" r="37" fill="none" stroke="${S}" stroke-width="5"/>${tekstZnaku(kt, ini.length > 1 ? 36 : 46, ini.length > 1 ? 63 : 66)}`;
    case 1: { // sześciokąt z wpisanym trójkątem
      const p = Array.from({ length: 6 }, (_, i) => { const a = Math.PI / 3 * i + Math.PI / 6; return `${f(50 + 46 * Math.cos(a))},${f(50 + 46 * Math.sin(a))}`; }).join(" ");
      return `<polygon points="${p}" fill="${k1}"/><polygon points="50,24 74,66 26,66" ${A} transform="rotate(${rot % 180} 50 50)"/>`;
    }
    case 2: // trzy pochylone belki (dynamika)
      return [0, 1, 2].map((i) => `<polygon points="${f(14 + i * 24)},86 ${f(30 + i * 24)},86 ${f(52 + i * 24)},${f(14 + (2 - i) * 14)} ${f(36 + i * 24)},${f(14 + (2 - i) * 14)}" fill="${i === 1 ? k2 : k1}"/>`).join("");
    case 3: // romb z cięciem
      return `<polygon points="50,4 96,50 50,96 4,50" fill="${k1}"/><polygon points="50,22 78,50 50,78 22,50" fill="${kt}"/><polygon points="50,34 66,50 50,66 34,50" ${A}/>`;
    case 4: // pierścień z wycinkami (segmenty)
      return [0, 1, 2, 3].map((i) => { const a0 = (i * 90 + 8 + rot) * Math.PI / 180, a1 = (i * 90 + 82 + rot) * Math.PI / 180; const r1 = 44, r2 = 26;
        return `<path d="M${f(50 + r1 * Math.cos(a0))},${f(50 + r1 * Math.sin(a0))} A${r1},${r1} 0 0 1 ${f(50 + r1 * Math.cos(a1))},${f(50 + r1 * Math.sin(a1))} L${f(50 + r2 * Math.cos(a1))},${f(50 + r2 * Math.sin(a1))} A${r2},${r2} 0 0 0 ${f(50 + r2 * Math.cos(a0))},${f(50 + r2 * Math.sin(a0))} Z" fill="${i % 2 ? k2 : k1}"/>`; }).join("") + `<circle cx="50" cy="50" r="12" fill="${k1}"/>`;
    case 5: // tarcza z monogramem
      return `<path d="M10,10 L90,10 L90,52 Q90,80 50,95 Q10,80 10,52 Z" fill="${k1}"/><path d="M10,10 L90,10 L90,24 L10,24 Z" ${A}/>${tekstZnaku(kt, ini.length > 1 ? 34 : 42, 72)}`;
    case 6: // fala (dwie wstęgi)
      return `<path d="M4,62 C24,30 40,30 54,50 C66,68 80,66 96,38 L96,58 C80,86 62,86 50,68 C38,52 26,52 4,82 Z" fill="${k1}"/><path d="M4,40 C22,14 40,14 54,32 C64,46 78,46 96,20 L96,32 C80,58 62,58 50,44 C38,30 24,32 4,56 Z" ${A}/>`;
    case 7: // kwadrat z literą i narożnikiem
      return `<rect x="6" y="6" width="88" height="88" rx="${f(8 + d.ziarno * 18)}" fill="${k1}"/><polygon points="94,6 94,40 60,6" ${A}/>${tekstZnaku(kt, ini.length > 1 ? 40 : 52, ini.length > 1 ? 65 : 69)}`;
    case 8: // gwiazda wieloramienna (rozbłysk)
      { const n = 6 + Math.floor(R() * 4); const pts: string[] = []; for (let i = 0; i < n * 2; i++) { const a = Math.PI * i / n - Math.PI / 2, r = i % 2 ? 22 : 46; pts.push(`${f(50 + r * Math.cos(a))},${f(50 + r * Math.sin(a))}`); }
        return `<polygon points="${pts.join(" ")}" fill="${k1}"/><circle cx="50" cy="50" r="15" ${A}/>`; }
    case 9: // liść / kropla
      return `<path d="M50,4 C82,26 92,58 72,82 C60,96 40,96 28,82 C8,58 18,26 50,4 Z" fill="${k1}"/><path d="M50,22 L50,88" stroke="${S}" stroke-width="6"/><path d="M50,52 L70,38 M50,68 L32,54" stroke="${S}" stroke-width="5" stroke-linecap="round"/>`;
    case 10: // szewrony (strzałka w górę)
      return [0, 1, 2].map((i) => `<polygon points="10,${f(74 - i * 22)} 50,${f(42 - i * 22)} 90,${f(74 - i * 22)} 90,${f(90 - i * 22)} 50,${f(58 - i * 22)} 10,${f(90 - i * 22)}" fill="${i === 0 ? k2 : k1}"/>`).join("");
    case 11: // koło przecięte (połówki)
      return `<circle cx="50" cy="50" r="46" fill="${k1}"/><path d="M50,4 A46,46 0 0 1 50,96 Z" ${A} transform="rotate(${rot} 50 50)"/><circle cx="50" cy="50" r="18" fill="${kt}"/>`;
    case 12: // stos poziomych kresek (słupki)
      return [0, 1, 2, 3].map((i) => `<rect x="${f(8 + (i % 2) * 10)}" y="${f(12 + i * 20)}" width="${f(84 - (i % 2) * 20 - i * 6)}" height="14" rx="7" fill="${i === 1 ? k2 : k1}"/>`).join("");
    default: // trójkąty w układzie wiatraka
      return [0, 1, 2, 3].map((i) => `<polygon points="50,50 ${i % 2 ? "50,6 92,6" : "50,6 8,6"}" fill="${i % 2 ? k2 : k1}" transform="rotate(${i * 90} 50 50)"/>`).join("");
  }
}

/** Szerokość napisu (przybliżenie metryk kroju) — do układu bez pomiaru w przeglądarce. */
function szerokoscNapisu(t: string, sz: number, d: ReturnType<typeof dnaLogo>): number {
  let w = 0; for (const c of t) w += /[MWŚŻĆ@]/.test(c) ? 1.22 : /[IJ1.!,' ]/.test(c) ? 0.42 : /[a-ząęółżźćńfrt]/.test(c) ? (/[ilj]/.test(c) ? 0.42 : 0.82) : 1;
  return w * sz * d.kroj.sz + t.length * d.rozstaw * sz;
}

/** Logo sponsora jako SVG. Domyślnie układ poziomy, kolor, przezroczyste tło. */
export function logoSponsora(nazwa: string, o: OpcjeLogo = {}): LogoSvg {
  const d = dnaLogo(nazwa, !!o.sprzet); const uklad = o.uklad ?? "poziomy";
  const mono = o.mono ?? null;
  const k1 = mono ?? d.kolor, k2 = mono ? mono : d.akcent;
  // w wersji jednokolorowej wycięcia są przezroczyste (maska) — na koszulce prześwituje materiał
  const kt = mono ? "none" : o.tlo ?? "#ffffff";
  const napis = esc(d.wersaliki ? nazwa.toUpperCase() : nazwa);
  const H = 100;
  const sz = 54 * d.proporcja;
  const tekstW = szerokoscNapisu(d.wersaliki ? nazwa.toUpperCase() : nazwa, sz, d);
  const znak = (x: number, y: number, s: number) => `<g transform="translate(${f(x)} ${f(y)}) scale(${f(s / 100)})">${mono ? znakMono(nazwa, d, mono) : znakSvg(nazwa, d, k1, k2, kt)}</g>`;
  const kolNapisu = mono ?? d.kolor, kolAk = mono ?? d.akcent;
  const ls = d.rozstaw ? ` letter-spacing="${f(d.rozstaw * sz)}"` : "";
  const txt = (x: number, y: number, anchor: string, s = sz) => {
    // akcent: pierwsza litera w kolorze akcentu (część marek), kreska pod napisem (część marek)
    const tt = d.akcentLitera && !mono && napis.length > 2 ? `<tspan fill="${kolAk}">${napis.slice(0, 1)}</tspan>${napis.slice(1)}` : napis;
    const dl = szerokoscNapisu(d.wersaliki ? nazwa.toUpperCase() : nazwa, s, d);
    return `<text x="${f(x)}" y="${f(y)}" text-anchor="${anchor}" font-family="${d.kroj.r}" font-weight="${d.kroj.w}" font-size="${f(s)}"${ls} textLength="${f(dl)}" lengthAdjust="spacingAndGlyphs" fill="${kolNapisu}">${tt}</text>`;
  };
  let w: number, h: number, body: string;
  if (uklad === "znak") { w = 100; h = 100; body = o.tlo ? znak(11, 11, 78) : znak(0, 0, 100); }
  else if (uklad === "napis" && o.dwaWiersze && nazwa.trim().includes(" ")) {
    const T = (d.wersaliki ? nazwa.toUpperCase() : nazwa).trim().split(/\s+/), szer = (t: string) => szerokoscNapisu(t, sz, d); let naj: [string, string] = [T[0], T.slice(1).join(" ")]; for (let i = 1; i < T.length; i++) { const q: [string, string] = [T.slice(0, i).join(" "), T.slice(i).join(" ")]; if (Math.max(...q.map(szer)) < Math.max(...naj.map(szer))) naj = q; }
    w = Math.ceil(Math.max(...naj.map(szer)) + 16); h = Math.ceil(sz * 2.12);
    body = naj.map((t, i) => `<text x="${f(w / 2)}" y="${f(sz * (0.92 + i * 1.02))}" text-anchor="middle" font-family="${d.kroj.r}" font-weight="${d.kroj.w}" font-size="${f(sz)}"${ls} textLength="${f(szer(t))}" lengthAdjust="spacingAndGlyphs" fill="${kolNapisu}">${esc(t)}</text>`).join("");
  } else if (uklad === "napis") {
    w = Math.ceil(tekstW + 16); h = Math.ceil(sz * 1.25);
    body = txt(w / 2, sz * 0.98, "middle") + (d.kreska ? `<rect x="${f(w * 0.2)}" y="${f(sz * 1.08)}" width="${f(w * 0.6)}" height="${f(sz * 0.09)}" fill="${kolAk}"/>` : "");
  } else if (uklad === "pionowy") {
    const s = 70; w = Math.ceil(Math.max(s, tekstW * 0.72) + 16); h = Math.ceil(s + sz * 0.72 * 1.35 + 12);
    body = znak((w - s) / 2, 4, s) + txt(w / 2, s + sz * 0.72 * 1.05 + 6, "middle", sz * 0.72);
  } else {
    w = Math.ceil(H + 14 + tekstW + 12); h = H;
    body = znak(4, 4, 92) + txt(H + 12, H / 2 + sz * 0.36, "start") + (d.kreska ? `<rect x="${H + 12}" y="${f(H / 2 + sz * 0.5)}" width="${f(tekstW * 0.55)}" height="${f(sz * 0.08)}" fill="${kolAk}"/>` : "");
  }
  const tlo = o.tlo ? `<rect width="${w}" height="${h}" rx="${f(h * 0.08)}" fill="${o.tlo}"/>` : "";
  return { w, h, svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${tlo}${body}</svg>` };
}

/** Znak w jednym kolorze: wycięcia jako maska (przezroczyste), żeby na koszulce prześwitywał materiał. */
function znakMono(nazwa: string, d: ReturnType<typeof dnaLogo>, kol: string): string {
  const id = "m" + (fnv(nazwa) % 100000);
  // maska: biel = farba; czerń (kolor wycięcia) = materiał; drugi kolor (akcent) jako farba
  return `<defs><mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100"><rect width="100" height="100" fill="black"/>${znakSvg(nazwa, d, "white", "white", "black", "black")}</mask></defs><rect width="100" height="100" fill="${kol}" mask="url(#${id})"/>`;
}

/** Logo jako data URI (do <Image> i tekstur). */
export function uriLogo(nazwa: string, o: OpcjeLogo = {}): string {
  const l = logoSponsora(nazwa, o);
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(l.svg);
}

/** Kolor nadruku w kontrze do materiału: biały na ciemnym, ciemny na jasnym; na kolorowym — kolor marki, jeśli dość kontrastowy. */
export function kolorNadruku(tlo: string, nazwa?: string): string {
  const jas = (h: string) => { const x = h.replace("#", ""); const n = parseInt(x.length === 3 ? x.split("").map((c) => c + c).join("") : x.slice(0, 6), 16) || 0; return (((n >> 16) & 255) * 0.2126 + ((n >> 8) & 255) * 0.7152 + (n & 255) * 0.0722) / 255; };
  const L = jas(tlo);
  if (nazwa) { const k = dnaLogo(nazwa).kolor; if (Math.abs(jas(k) - L) > 0.45) return k; }
  return L > 0.55 ? "#141414" : "#ffffff";
}
