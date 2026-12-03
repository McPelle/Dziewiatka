// Emblemat federacji — WŁASNY rysunek gry (wektor SVG) wg opisu oryginału (EmblematZ w data/reprezentacje-zagraniczne/typy.ts):
// kształt tarczy, pola i podziały w barwach federacji, motyw główny (orzeł, lew, kogut, smok, lilie, krzyż, gwiazdy…), skrót
// federacji, gwiazdki za mistrzostwa. Zasada gry dla herbów: znak ma być rozpoznawalny i wierny w barwach i układzie, ale NIE jest
// kopią pliku logo (rysunek uproszczony, własne kontury). Czysta funkcja → tekst SVG (SvgXml w UI, PNG w testerze przez Inkscape).
import type { EmblematZ, MotywEmblematu } from "../../data/reprezentacje-zagraniczne/typy";

const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Kontury tarcz w polu 100×120 (x 4–96, y 4–116). */
const KSZTALT: Record<Exclude<EmblematZ["ksztalt"], "bez">, string> = {
  tarcza: "M8 8 H92 V58 C92 88 72 104 50 114 C28 104 8 88 8 58 Z",
  tarczaOstra: "M8 8 H92 V48 C92 76 76 96 50 114 C24 96 8 76 8 48 Z",
  tarczaHiszp: "M10 8 H90 V70 A40 40 0 0 1 10 70 Z",
  kolo: "M50 12 A48 48 0 1 1 49.99 12 Z",
  owal: "M50 6 C80 6 94 32 94 60 C94 90 76 114 50 114 C24 114 6 90 6 60 C6 32 20 6 50 6 Z",
  kwadrat: "M10 14 H90 V106 H10 Z",
  romb: "M50 6 L94 60 L50 114 L6 60 Z",
  szesciokat: "M50 6 L92 30 V90 L50 114 L8 90 V30 Z",
};
/** Środek i skala motywu dla kształtu (motywy rysowane w polu 100×100). */
const POLE: Record<EmblematZ["ksztalt"], { x: number; y: number; s: number }> = {
  tarcza: { x: 50, y: 56, s: 0.62 }, tarczaOstra: { x: 50, y: 54, s: 0.6 }, tarczaHiszp: { x: 50, y: 58, s: 0.62 }, kolo: { x: 50, y: 60, s: 0.6 },
  owal: { x: 50, y: 60, s: 0.62 }, kwadrat: { x: 50, y: 60, s: 0.64 }, romb: { x: 50, y: 60, s: 0.48 }, szesciokat: { x: 50, y: 60, s: 0.6 }, bez: { x: 50, y: 58, s: 0.86 },
};

// ——— motywy (pole 100×100, środek 50,50) — własne, uproszczone kontury ———
const ORZEL = "M50 14 C45.5 14 43.5 18 44.5 22 L39 24.5 L44 26 C40.5 30 38.5 36 40 42 L24 27 L8 27 L19 33 L6 35 L19 39.5 L8 44 L23 45.5 L14 52 L31 51.5 L38.5 49 C40 57 44 63 46 67 L39 80 L45.5 77.5 L50 86 L54.5 77.5 L61 80 L54 67 C56 63 60 57 61.5 49 L69 51.5 L86 52 L77 45.5 L92 44 L81 39.5 L94 35 L81 33 L92 27 L76 27 L60 42 C61.5 36 59.5 30 56 26 L61 24.5 L55.5 22 C56.5 18 54.5 14 50 14 Z";
const ORZEL2 = "M50 30 C47 30 45 32 45 35 L42 26 C43 21 40 17 36 17 C32 17 30 20 31 23 L26 24 L31 26.5 C30 30 31.5 33 34 35 L40 41 L24 27 L8 27 L19 33 L6 35 L19 39.5 L8 44 L23 45.5 L14 52 L31 51.5 L38.5 49 C40 57 44 63 46 67 L39 80 L45.5 77.5 L50 86 L54.5 77.5 L61 80 L54 67 C56 63 60 57 61.5 49 L69 51.5 L86 52 L77 45.5 L92 44 L81 39.5 L94 35 L81 33 L92 27 L76 27 L60 41 L66 35 C68.5 33 70 30 69 26.5 L74 24 L69 23 C70 20 68 17 64 17 C60 17 57 21 58 26 L55 35 C55 32 53 30 50 30 Z";
const LEW = "M60 12 C54 12 50 16 50 21 L44 20 L47 25 C42 26 40 30 41 34 L36 36 L41 39 C38 44 38 50 41 54 L30 50 C24 48 20 52 22 57 L32 60 L26 66 C22 70 22 76 26 80 L22 90 L34 90 L36 82 L44 76 L50 82 L48 90 L60 90 L60 80 C66 76 70 68 68 60 L76 64 C80 66 84 64 84 60 L78 56 L80 50 C82 44 78 38 72 37 L76 32 L70 30 L72 25 L66 24 C67 17 65 12 60 12 Z M70 60 C78 62 86 66 90 74 C92 80 88 86 82 84 C86 80 84 74 78 72 L70 68 Z";
const LEW_KROCZACY = "M14 50 L20 44 C18 40 20 36 24 36 L28 32 L30 36 C34 36 36 40 34 44 L56 44 C62 44 66 40 72 40 L80 34 L78 40 L84 42 L78 46 C76 50 72 54 70 56 L72 64 L66 64 L64 58 L46 58 L44 64 L38 64 L38 58 C32 58 28 56 26 52 L22 54 Z";
const KOGUT = "M42 18 L46 12 L48 18 L52 12 L53 19 L57 15 L56 22 C60 24 61 29 59 33 L64 34 L58 37 C58 42 62 46 68 46 C70 38 74 30 82 26 C80 34 82 40 88 44 C84 46 80 46 78 50 C82 52 86 56 86 62 C80 60 76 60 72 62 C72 70 66 76 58 78 L56 88 L62 90 L50 90 L52 78 L46 78 L44 88 L50 90 L38 90 L40 78 C30 74 24 66 26 56 C28 46 36 40 46 38 C44 34 44 30 46 26 L40 24 Z";
const SMOK = "M20 70 C14 64 16 54 24 52 L30 54 C30 46 36 40 44 40 L40 32 L46 34 L44 26 L52 32 L58 28 L58 36 C64 36 68 40 70 46 L80 40 L78 48 L86 48 L80 54 C82 60 80 66 74 70 L80 78 L72 78 L66 72 L56 74 L58 84 L50 80 L46 72 L36 72 L36 82 L28 78 L30 70 C26 72 22 72 20 70 Z M70 46 L82 26 L84 34 L90 30 L88 40 L94 40 L84 48 Z M16 56 C8 52 6 44 10 38 C12 46 16 50 22 50 Z";
const LILIA = "M50 10 C44 20 42 30 46 40 C40 36 32 36 28 42 C34 42 38 46 40 52 L30 52 L30 58 L46 58 L44 72 L50 90 L56 72 L54 58 L70 58 L70 52 L60 52 C62 46 66 42 72 42 C68 36 60 36 54 40 C58 30 56 20 50 10 Z";
const KRZYZ = "M42 14 H58 V42 H86 V58 H58 V86 H42 V58 H14 V42 H42 Z";
const KRZYZ_MALT = "M50 50 L36 16 L50 28 L64 16 Z M50 50 L84 36 L72 50 L84 64 Z M50 50 L64 84 L50 72 L36 84 Z M50 50 L16 64 L28 50 L16 36 Z";
const GWIAZDA = "M50 12 L60.6 38.5 L89 39.3 L67 57 L74.7 84.5 L50 68.8 L25.3 84.5 L33 57 L11 39.3 L39.4 38.5 Z";
const KORONA = "M16 70 L12 34 L30 50 L40 26 L50 44 L60 26 L70 50 L88 34 L84 70 Z M16 76 H84 V86 H16 Z";
const SOKOL = "M58 14 C50 14 46 20 47 26 L40 28 L46 31 C36 38 28 50 24 66 L14 74 L28 72 L22 86 L34 76 L36 88 L44 74 C54 72 62 64 66 54 L82 44 L70 44 C70 36 68 30 64 26 L70 22 L64 20 C64 16 62 14 58 14 Z";
const KONICZYNA = "M50 46 C40 30 26 34 28 44 C30 52 42 52 50 48 Z M50 46 C60 30 74 34 72 44 C70 52 58 52 50 48 Z M50 50 C38 56 36 70 46 72 C54 72 54 60 50 50 Z M49 52 L46 88 L52 88 L51 52 Z";
const LISC = "M50 8 L56 22 L64 18 L62 36 L74 26 L78 34 L90 32 L86 46 L94 50 L76 62 L80 68 L56 64 L54 90 L46 90 L44 64 L20 68 L24 62 L6 50 L14 46 L10 32 L22 34 L26 26 L38 36 L36 18 L44 22 Z";
const SLONCE = "M50 30 A20 20 0 1 1 49.99 30 Z M48 6 H52 L51 24 H49 Z M48 76 H52 L51 94 H49 Z M6 48 V52 L24 51 V49 Z M76 48 V52 L94 51 V49 Z M18 15 L21 12 L33 29 L30 32 Z M82 85 L79 88 L67 71 L70 68 Z M85 18 L88 21 L71 33 L68 30 Z M15 82 L12 79 L29 67 L32 70 Z";
const POLKSIEZYC = "M44 18 A32 32 0 1 0 72 72 A26 26 0 1 1 44 18 Z M74 34 L77.5 43.5 L87.6 43.8 L79.6 50 L82.5 59.7 L74 54 L65.6 59.7 L68.5 50 L60.5 43.8 L70.6 43.5 Z";
const WILK = "M30 20 L38 34 C44 32 56 32 62 34 L70 20 L74 38 C80 46 80 56 74 64 L60 84 L50 88 L40 84 L26 64 C20 56 20 46 26 38 Z";
const WIEZA = "M24 88 V40 H30 V30 H38 V40 H46 V24 H54 V40 H62 V30 H70 V40 H76 V88 H58 V70 C58 64 42 64 42 70 V88 Z";
const KOZICA = "M30 24 C28 16 34 12 36 18 L38 26 C42 22 46 22 48 26 L60 30 C66 32 72 40 74 48 L80 46 L76 56 L78 86 L70 86 L68 62 L52 62 L46 86 L38 86 L40 60 C34 56 30 46 32 38 L26 40 L26 32 Z";
const BYK = "M18 30 C22 40 30 42 36 40 C40 46 40 54 44 60 L46 82 L54 82 L56 60 C60 54 60 46 64 40 C70 42 78 40 82 30 C76 34 70 34 66 32 C60 28 40 28 34 32 C30 34 24 34 18 30 Z";
const KANGUR = "M70 16 L74 26 C78 28 80 32 78 36 L70 36 C66 44 66 52 70 58 L80 72 L88 74 L72 76 L60 64 C54 70 44 72 36 70 L20 84 L28 70 C22 64 24 52 32 46 C40 40 50 40 56 44 L62 30 Z";
const JAGUAR = "M14 56 C14 46 22 40 32 42 L42 38 C48 34 56 34 62 38 L76 40 L82 34 L86 40 L84 48 C86 56 82 62 76 64 L74 78 L68 78 L66 66 L44 66 L42 78 L36 78 L34 64 C26 64 18 62 14 56 Z";
const RAK = "M30 44 C30 30 70 30 70 44 C70 58 30 58 30 44 Z M30 44 C20 40 14 30 16 20 C24 24 26 32 30 36 Z M70 44 C80 40 86 30 84 20 C76 24 74 32 70 36 Z M34 56 L24 70 M66 56 L76 70";
const CZAPLA = "M54 14 C48 14 46 20 50 24 L40 44 C30 50 26 60 30 70 L48 72 L50 90 L52 72 C62 70 66 60 62 50 L56 44 L58 24 L72 20 L58 18 C58 16 56 14 54 14 Z";
const SLON = "M20 50 C20 34 36 26 54 28 C70 30 80 42 80 56 L80 80 L70 80 L70 66 L56 66 L56 80 L46 80 L46 66 C40 70 34 72 30 80 C24 76 24 68 28 62 C22 60 20 56 20 50 Z";
const KON = "M30 86 L36 60 C30 54 30 44 36 38 L46 22 L44 12 L52 18 C62 18 72 26 76 36 L80 50 L72 52 L66 44 L62 54 L66 86 L58 86 L54 64 L44 66 L40 86 Z";
const GRYF = "M44 14 L40 26 L32 26 L38 32 C34 40 34 50 40 56 L30 64 L34 86 L42 86 L40 70 L52 64 L56 86 L64 86 L62 64 C70 60 74 52 72 44 L86 30 L74 32 L82 20 L68 26 C64 20 56 16 50 16 Z";
const OSET = "M50 90 V50 M50 50 C40 50 36 40 38 30 L50 36 L62 30 C64 40 60 50 50 50 Z M38 30 L42 14 L46 26 L50 10 L54 26 L58 14 L62 30 Z M50 64 L34 56 M50 72 L66 62";
const TROJNOG = "M50 50 L50 18 L58 14 M50 50 L22 66 L18 58 M50 50 L78 66 L82 74";
const HARFA = "M30 86 L30 20 C46 18 60 26 72 40 C80 50 82 64 78 76 Z M36 30 V80 M44 28 V80 M52 32 V80 M60 38 V80 M68 48 V80";

function motywSvg(typ: MotywEmblematu, kolor: string, kolor2 = "#ffffff"): string {
  const P = (d: string, k = kolor) => `<path d="${d}" fill="${k}"/>`;
  const L = (d: string, k = kolor, w = 4) => `<path d="${d}" fill="none" stroke="${k}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  switch (typ) {
    case "orzel": return P(ORZEL) + `<circle cx="47.6" cy="20" r="1.4" fill="${kolor2}"/>`;
    case "orzelDwuglowy": return P(ORZEL2) + `<circle cx="35" cy="21" r="1.4" fill="${kolor2}"/><circle cx="65" cy="21" r="1.4" fill="${kolor2}"/>`;
    case "orzelGlowa": return P("M64 18 C48 14 30 24 28 44 C26 62 36 80 52 88 L56 70 C48 66 46 56 52 50 L72 50 L88 40 L76 36 C76 28 72 22 64 18 Z") + `<circle cx="64" cy="32" r="3" fill="${kolor2}"/>`;
    case "lew": case "lewWstajacy": return P(LEW) + `<circle cx="58" cy="22" r="1.5" fill="${kolor2}"/>`;
    case "lwy3": return [16, 46, 76].map((y) => `<g transform="translate(6 ${y - 50}) scale(0.88 0.62) translate(0 ${(y - 50) * 0.1})">${P(LEW_KROCZACY)}</g>`).join("");
    case "kogut": return P(KOGUT) + `<circle cx="51" cy="25" r="1.6" fill="${kolor2}"/>`;
    case "smok": return P(SMOK);
    case "lilia": return P(LILIA);
    case "krzyz": return P(KRZYZ);
    case "krzyzMaltanski": return P(KRZYZ_MALT);
    case "gwiazda": return P(GWIAZDA);
    case "korona": return P(KORONA) + [30, 50, 70].map((x) => `<circle cx="${x}" cy="62" r="3" fill="${kolor2}"/>`).join("");
    case "sokol": return P(SOKOL) + `<circle cx="56" cy="21" r="1.5" fill="${kolor2}"/>`;
    case "kwiat": case "lisc": return P(typ === "lisc" ? LISC : KONICZYNA);
    case "slonce": return P(SLONCE);
    case "polksiezyc": return P(POLKSIEZYC);
    case "wilk": return P(WILK) + `<path d="M40 50 L46 54 M60 50 L54 54" stroke="${kolor2}" stroke-width="3"/>`;
    case "wieza": return P(WIEZA);
    case "kozica": return P(KOZICA);
    case "byk": return P(BYK);
    case "kangur": return P(KANGUR);
    case "jaguar": return P(JAGUAR);
    case "rak": return P(RAK) + L("M34 56 L24 70 M66 56 L76 70");
    case "czapla": return P(CZAPLA);
    case "slon": return P(SLON);
    case "kon": return P(KON);
    case "gryf": return P(GRYF);
    case "oset": return L("M50 90 V50 M50 64 L34 56 M50 72 L66 62", kolor2 === "#ffffff" ? kolor : kolor2) + P(OSET.split(" M50 64")[0].replace("M50 90 V50 ", ""));
    case "trojnog": return L(TROJNOG, kolor, 9);
    case "harfa": return L(HARFA, kolor, 3.5);
    case "pilka": return `<circle cx="50" cy="50" r="34" fill="${kolor2}" stroke="${kolor}" stroke-width="4"/>` + P("M50 36 L62 45 L57.5 59 L42.5 59 L38 45 Z") +
      L("M50 36 V18 M62 45 L80 40 M57.5 59 L68 74 M42.5 59 L32 74 M38 45 L20 40", kolor, 3);
    case "krzyzPodwojny": return P("M45 10 H55 V28 H72 V37 H55 V48 H78 V57 H55 V90 H45 V57 H22 V48 H45 V37 H28 V28 H45 Z");
    case "trojzab": return P("M46 12 H54 V58 C58 50 60 40 58 30 L66 24 C72 40 70 58 60 70 L56 76 H54 V82 H46 V76 H44 L40 70 C30 58 28 40 34 24 L42 30 C40 40 42 50 46 58 Z M20 26 L28 22 C28 44 34 62 44 72 L40 80 C26 70 20 50 20 26 Z M80 26 L72 22 C72 44 66 62 56 72 L60 80 C74 70 80 50 80 26 Z M40 84 H60 V90 H40 Z");
    case "krzyzCeltycki": return `<circle cx="50" cy="50" r="22" fill="none" stroke="${kolor}" stroke-width="7"/>` + P("M43 8 H57 V43 H92 V57 H57 V92 H43 V57 H8 V43 H43 Z");
    case "ocila": return P(KRZYZ) + [[28, 28], [72, 28], [28, 72], [72, 72]].map(([x, y]) => `<path d="M${x - 9} ${y - 9} h7 v18 h-7 z M${x + 2} ${y - 9} h7 v18 h-7 z" fill="${kolor}"/>`).join("");
    case "barwy": case "monogram": return "";
  }
  return "";
}

function podzialSvg(e: EmblematZ, klip: string): string {
  const [a, b = a, c = b] = e.tlo;
  const R = (x: number, y: number, w: number, h: number, k: string) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${k}"/>`;
  let s = R(0, 0, 100, 120, a);
  switch (e.podzial) {
    case "pionowy": s += R(50, 0, 50, 120, b); break;
    case "poziomy": s += R(0, 60, 100, 60, b); break;
    case "gora": s += R(0, 0, 100, 34, b); break;
    case "pasyPion": for (let i = 0; i < 5; i++) if (i % 2) s += R(i * 20, 0, 20, 120, b); if (e.tlo.length > 2) s += R(40, 0, 20, 120, c); break;
    case "pasyPoz": if (e.tlo.length > 2) { s += R(0, 40, 100, 40, b) + R(0, 80, 100, 40, c); } else for (let i = 0; i < 6; i++) if (i % 2) s += R(0, i * 20, 100, 20, b); break;
    case "krzyz": s += R(40, 0, 20, 120, b) + R(0, 50, 100, 20, b); break;
    case "krzyzSkand": s += R(30, 0, 18, 120, b) + R(0, 50, 100, 18, b); if (e.tlo.length > 2) s += R(34, 0, 10, 120, c) + R(0, 54, 100, 10, c); break;
    case "szachownica": for (let y = 0; y < 6; y++) for (let x = 0; x < 5; x++) if ((x + y) % 2) s += R(x * 20, y * 20, 20, 20, b); break;
    case "skos": s += `<path d="M0 0 L100 120 L100 0 Z" fill="${b}"/>`; break;
    case "trzyPion": s += R(33.3, 0, 33.4, 120, b) + R(66.7, 0, 33.3, 120, c); break;
    case "trzyPoz": s += R(0, 40, 100, 40, b) + R(0, 80, 100, 40, c); break;
    case "szewron": s += `<path d="M0 120 L50 62 L100 120 V96 L50 38 L0 96 Z" fill="${b}"/>`; break;
    case "dol": s += R(0, 78, 100, 42, b); break;
  }
  if (e.pasGorny) s += R(0, 0, 100, 30, e.pasGorny);
  return `<g clip-path="url(#${klip})">${s}</g>`;
}

/** SVG emblematu (viewBox 0 0 100 120). `id` — unikalny przedrostek (kilka emblematów na jednej stronie). */
export function emblematSvg(e: EmblematZ, id = "e"): string {
  const klip = `${id.replace(/[^a-zA-Z0-9]/g, "")}k`;
  const p = POLE[e.ksztalt];
  const kontur = e.ksztalt === "bez" ? "" : KSZTALT[e.ksztalt];
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 120">`;
  if (kontur) {
    s += `<defs><clipPath id="${klip}"><path d="${kontur}"/></clipPath></defs>`;
    s += podzialSvg(e, klip);
  }
  const tekstGora = e.tekst?.miejsce === "gora", tekstDol = e.tekst?.miejsce === "dol" || e.tekst?.miejsce === "pasDol";
  const dy = tekstGora ? 7 : tekstDol ? -7 : e.tekst?.miejsce === "srodek" ? -10 : 0;
  if (e.motyw && e.motyw.typ !== "barwy" && e.motyw.typ !== "monogram") {
    const sk = p.s * (e.tekst ? 0.86 : 1) * (e.gwiazdy ? 0.94 : 1);
    s += `<g transform="translate(${p.x - 50 * sk} ${p.y + dy - 50 * sk}) scale(${sk})">${motywSvg(e.motyw.typ, e.motyw.kolor, e.motyw.kolor2)}</g>`;
  }
  if (e.tekst) {
    const t = esc(e.tekst.t);
    const gora = e.tekst.miejsce === "gora", fs = Math.min(gora ? 14 : e.motyw && e.motyw.typ !== "monogram" ? 15 : 30, (e.ksztalt === "romb" ? 40 : gora || e.ksztalt.startsWith("tarcza") ? 58 : 70) / Math.max(2, t.length * 0.62));
    const y = e.tekst.miejsce === "gora" ? (e.pasGorny ? 24 : 26) : e.tekst.miejsce === "srodek" || !e.motyw || e.motyw.typ === "monogram" ? (e.motyw && e.motyw.typ !== "monogram" ? 92 : 66) : e.ksztalt === "kolo" ? 96 : 96;
    if (e.tekst.miejsce === "pasDol" || e.tekst.tlo) s += `<rect x="6" y="${y - fs * 0.95}" width="88" height="${fs * 1.3}" fill="${e.tekst.tlo ?? e.obwodka}"${kontur ? ` clip-path="url(#${klip})"` : ""}/>`;
    s += `<text x="50" y="${y}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="${fs.toFixed(1)}" fill="${e.tekst.kolor}" letter-spacing="0.5">${t}</text>`;
  }
  if (e.rok) s += `<text x="50" y="${e.ksztalt === "kolo" ? 104 : 106}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="9" fill="${e.rok.kolor}">${esc(e.rok.t)}</text>`;
  if (e.gwiazdy?.n) {
    const n = e.gwiazdy.n, w = Math.min(14, 70 / n), y0 = e.ksztalt === "bez" ? 6 : 1;
    for (let i = 0; i < n; i++) {
      const cx = 50 + (i - (n - 1) / 2) * w;
      s += `<g transform="translate(${cx - w * 0.4} ${y0}) scale(${(w * 0.8) / 100})"><path d="${GWIAZDA}" fill="${e.gwiazdy.kolor}"/></g>`;
    }
  }
  if (kontur) {
    s += `<path d="${kontur}" fill="none" stroke="${e.obwodka}" stroke-width="5"/>`;
    if (e.obwodka2) s += `<path d="${kontur}" fill="none" stroke="${e.obwodka2}" stroke-width="1.6"/>`;
  }
  if (e.korona) s += `<g transform="translate(36 0) scale(0.28 0.16)">${motywSvg("korona", e.korona, e.korona)}</g>`;
  return s + `</svg>`;
}
