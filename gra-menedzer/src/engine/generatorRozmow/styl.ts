// Warstwa stylu mówiącego: osobiste wtrącenia, lekkie akcenty gwarowe, zawahania, maskowane przekleństwa (tylko
// w szatni / przy kolegach i przy dużych emocjach), łamana polszczyzna cudzoziemców.
import type { Los } from "./los";
import { czy, wez } from "./los";
import type { Emocja, Gwara, Osobowosc } from "./typy";

type Podmiana = [RegExp, string[]];
const GWARY: Record<Exclude<Gwara, null>, { podmiany: Podmiana[]; wstep: string[]; koniec: string[] }> = {
  slask: { podmiany: [[/(?<!\p{L})fajnie(?!\p{L})/gu, ["gryfnie"]], [/(?<!\p{L})ładnie(?!\p{L})/gu, ["gryfnie"]], [/(?<!\p{L})bardzo(?!\p{L})/gu, ["fest", "pierońsko"]], [/(?<!\p{L})chłopaki(?!\p{L})/gu, ["chopy", "synki"]], [/^Tak\b/, ["Ja"]]], wstep: ["Pieronie, ", "No ja, ", "Ja, "], koniec: [""] },
  malopolska: { podmiany: [[/na dworze/g, ["na polu"]], [/(?<!\p{L})ziemniaki(?!\p{L})/gu, ["grule"]]], wstep: ["No to ", "Panie, ", ""], koniec: [""] },
  podhale: { podmiany: [[/(?<!\p{L})bardzo(?!\p{L})/gu, ["sakramencko", "kapecke"]], [/^Tak\b/, ["Ano"]], [/(?<!\p{L})chłopaki(?!\p{L})/gu, ["chłopcy", "chłopoki"]]], wstep: ["Hej, ", "Ano, "], koniec: [""] },
  poznan: { podmiany: [[/(?<!\p{L})pieniądze(?!\p{L})/gu, ["bejmy"]], [/(?<!\p{L})ziemniaki(?!\p{L})/gu, ["pyry"]], [/(?<!\p{L})bardzo(?!\p{L})/gu, ["fest"]]], wstep: ["Tej, ", "Ej, tej, "], koniec: [""] },
  pomorze: { podmiany: [[/^Tak\b/, ["Jo"]]], wstep: ["No jo, ", ""], koniec: [""] },
  podlasie: { podmiany: [], wstep: ["A no, ", "Ot, "], koniec: [", ot co.", ""] },
  warszawa: { podmiany: [[/(?<!\p{L})fajnie(?!\p{L})/gu, ["elegancko"]], [/(?<!\p{L})dobrze(?!\p{L})/gu, ["git"]]], wstep: ["Panie, ", "No, panie, "], koniec: [""] },
};

/** Akcent regionalny — rzadko i lekko (nie karykatura). */
export function gwara(t: string, os: Osobowosc, r: Los): string {
  if (!os.gwara || os.gwaraSila <= 0.05) return t;
  const g = GWARY[os.gwara];
  let out = t;
  for (const [re, zam] of g.podmiany) if (czy(r, os.gwaraSila * 0.55)) out = out.replace(re, () => wez(r, zam));
  if (czy(r, os.gwaraSila * 0.22) && !/^[(*„]/.test(out)) { const w = wez(r, g.wstep); if (w) out = w + out.charAt(0).toLowerCase() + out.slice(1); }
  if (czy(r, os.gwaraSila * 0.15)) { const k = wez(r, g.koniec); if (k) out = out.replace(/[.!]$/, "") + k; }
  return out;
}

/** Osobiste wtrącenia (głos postaci) — z prawdopodobieństwem zależnym od gadatliwości. */
export function wtracenia(t: string, os: Osobowosc, r: Los): string {
  if (!os.wtracenia.length || !czy(r, 0.12 + os.gadatliwosc * 0.25)) return t;
  const w = wez(r, os.wtracenia);
  if (t.toLowerCase().includes(w.toLowerCase())) return t;
  // wstaw po pierwszym przecinku albo na początku
  const i = t.indexOf(", ");
  if (i > 3 && i < 60 && czy(r, 0.5)) return t.slice(0, i) + ", " + w + t.slice(i);
  return w.charAt(0).toUpperCase() + w.slice(1) + ", " + t.charAt(0).toLowerCase() + t.slice(1);
}

/** Zawahania i pauzy w środku zdania przy niepewności, smutku, zakłopotaniu. */
export function zawahania(t: string, e: Emocja, os: Osobowosc, r: Los): string {
  const p = e === "niepewnosc" || e === "zawstydzenie" ? 0.6 : e === "smutek" || e === "rozczarowanie" ? 0.4 : e === "niepokoj" ? 0.3 : 0;
  if (!p || !czy(r, p)) return t;
  const m = t.match(/^([^,.!?]{6,40}?)( |, )/);
  if (m && czy(r, 0.6)) return t.slice(0, m[1].length) + "…" + t.slice(m[1].length).replace(/^,/, "");
  const start = os.rejestr === "prosty" || os.rejestr === "potoczny" ? wez(r, ["No… ", "Eee… ", "Wie pan… ", "Bo… ", "Ja… "]) : wez(r, ["Cóż… ", "Hm… ", "No cóż… ", "Jak by to powiedzieć… "]);
  return start + t.charAt(0).toLowerCase() + t.slice(1);
}

/** Maskowane przekleństwo — tylko w szatni/autokarze, przy złości i wybuchowym temperamencie. */
export function przeklenstwo(t: string, e: Emocja, os: Osobowosc, r: Los, publicznie: boolean): string {
  if (!publicznie || (e !== "zlosc" && e !== "frustracja") || os.temperament < 0.55 || os.rejestr === "elokwentny" || !czy(r, 0.45)) return t;
  const m = wez(r, ["K***a, ", "Ja pier***lę, ", "Do ch***ry, ", "Cholera jasna, ", "Kur*e, "]);
  return m + t.charAt(0).toLowerCase() + t.slice(1);
}

// ——— łamana polszczyzna cudzoziemca (poziom „podstawy”) ———
const LAMANE: Record<string, string[]> = {
  zgoda: ["Dobrze, trener. Ja rozumie.", "Okej, okej. Ja robić.", "Tak, tak. Ja wiem, co pan mówi.", "Rozumie. Ja pracować więcej."],
  radosc: ["Dziękuje, trener! Ja bardzo szczęśliwy!", "Super, super! Dziękuje!", "To dobre słowa. Ja zadowolony."],
  zal: ["Ja… nie wiem. To trudne dla mnie.", "Ja smutny, trener. Ja chce grać.", "Hm… to nie dobrze dla mnie."],
  zlosc: ["Nie! To nie fair, trener!", "Ja nie rozumie, dlaczego tak!", "Ja daję wszystko, i co? Nic!"],
  prosba: ["Trener, ja chce grać. Proszę.", "Ja gotowy, trener. Daj mi szansa.", "Ja trenuję dobrze. Ja chcę minuty."],
  pytanie: ["Ale… kiedy? W sobota?", "To znaczy co, trener? Ja nie rozumie dobrze.", "Ale jak długo ja czekać?"],
  kontuzja: ["Noga boli, trener. Ale ja wrócić szybko.", "Ja robić rehabilitacja codziennie. Niedługo gotowy."],
  zart: ["Haha! Pan śmieszny, trener!", "Haha, dobra, dobra!"],
  powitanie: ["Dzień dobry, trener. Można?", "Trener, mam pytanie. Minuta?", "Cześć, trener. Ja chce rozmawiać."],
  pozegnanie: ["Dziękuje, trener. Do jutro!", "Okej, ja idzie. Do widzenia!", "Dobrze. Na razie, trener!"],
};
export function lamanyPolski(intencja: string, r: Los): string { return wez(r, LAMANE[intencja] ?? LAMANE.zgoda); }
/** Intencja kwestii (dla cudzoziemców i tłumacza) z emocji. */
export function intencjaZEmocji(e: Emocja): string {
  if (e === "radosc" || e === "wdziecznosc" || e === "ulga" || e === "duma") return "radosc";
  if (e === "zlosc" || e === "frustracja") return "zlosc";
  if (e === "smutek" || e === "rozczarowanie" || e === "chlod") return "zal";
  if (e === "niepewnosc" || e === "zaskoczenie") return "pytanie";
  if (e === "rozbawienie") return "zart";
  return "zgoda";
}
