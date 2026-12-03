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

/** Zdanie zaczyna się od zwrotu do rozmówcy — nie doklejamy przed nim wtrąceń ani gwarowych „Panie,”. */
const ADRES = /^(trenerze|panie|pani|szefie|szefowo|coach|trener|prezesie|doktorze)(?!\p{L})/iu;

/** Akcent regionalny — rzadko i lekko (nie karykatura). */
export function gwara(t: string, os: Osobowosc, r: Los): string {
  if (!os.gwara || os.gwaraSila <= 0.05) return t;
  const g = GWARY[os.gwara];
  let out = t;
  for (const [re, zam] of g.podmiany) if (czy(r, os.gwaraSila * 0.55)) out = out.replace(re, () => wez(r, zam));
  if (t.length > 30 && czy(r, os.gwaraSila * 0.12) && !/^[(*„]/.test(out) && !ADRES.test(out) && !/(?<!\p{L})(trenerze|panie|pani|szefie|szefowo|coach)(?!\p{L})/iu.test(out.slice(0, 40))) { const w = wez(r, g.wstep); if (w) out = w + out.charAt(0).toLowerCase() + out.slice(1); }
  if (czy(r, os.gwaraSila * 0.15)) { const k = wez(r, g.koniec); if (k) out = out.replace(/[.!]$/, "") + k; }
  return out;
}

/** Osobiste wtrącenia (głos postaci) — z prawdopodobieństwem zależnym od gadatliwości. */
export function wtracenia(t: string, os: Osobowosc, r: Los): string {
  if (t.length < 40 || /^[^,.!?]{0,25}!/.test(t)) return t;
  if (!os.wtracenia.length || !czy(r, 0.12 + os.gadatliwosc * 0.25)) return t;
  const w = wez(r, os.wtracenia);
  if (t.toLowerCase().includes(w.toLowerCase())) return t;
  // na początku wypowiedzi albo na początku jednego ze zdań (nie w środku zdania)
  const zd = t.split(/(?<=[.!?])\s+/);
  const i = zd.length > 1 && czy(r, 0.5) ? 1 + Math.floor(r() * (zd.length - 1)) : 0;
  const z = zd[i];
  if (!z || z.length < 12 || ADRES.test(z)) return t;
  zd[i] = w.charAt(0).toUpperCase() + w.slice(1) + ", " + z.charAt(0).toLowerCase() + z.slice(1);
  return zd.join(" ");
}

/** Zawahania i pauzy w środku zdania przy niepewności, smutku, zakłopotaniu. */
export function zawahania(t: string, e: Emocja, os: Osobowosc, r: Los): string {
  const p = e === "niepewnosc" || e === "zawstydzenie" ? 0.55 : e === "smutek" ? 0.4 : e === "rozczarowanie" || e === "niepokoj" ? 0.2 : 0;
  if (!p || t.length < 40 || t.includes("…") || !czy(r, p)) return t;
  const m = t.match(/^([^,.!?]{6,40}?),\s/);
  if (m && czy(r, 0.6)) return t.slice(0, m[1].length) + "…" + t.slice(m[1].length).replace(/^,/, "");
  const start = os.rejestr === "prosty" || os.rejestr === "potoczny" ? wez(r, ["No… ", "Eee… ", "Wie pan… ", "Bo… ", "Ja… "]) : wez(r, ["Cóż… ", "Hm… ", "No cóż… ", "Jak by to powiedzieć… "]);
  return start + t.charAt(0).toLowerCase() + t.slice(1);
}

/** Maskowane przekleństwo — tylko w szatni/autokarze, przy złości i wybuchowym temperamencie. */
export function przeklenstwo(t: string, e: Emocja, os: Osobowosc, r: Los, publicznie: boolean): string {
  if (!publicznie || (e !== "zlosc" && e !== "frustracja") || os.temperament < 0.55 || os.rejestr === "elokwentny" || !czy(r, 0.45)) return t;
  const m = wez(r, ["K***a, ", "Do ch***ry, ", "Cholera jasna, ", "Kur*e, ", "Cholera, "]);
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

/** Łamana polszczyzna z zachowaniem sensu wypowiedzi: typowe błędy cudzoziemca (bezokolicznik, brak „się”, brak odmiany). */
const BLEDY: [RegExp, string][] = [
  [/(?<!\p{L})nie (mogę|chcę|wiem|jestem|będę|muszę|rozumiem)(?!\p{L})/gu, "ja nie $1"],
  [/(?<!\p{L})(ja )?jestem(?!\p{L})/gu, "ja jest"], [/(?<!\p{L})(ja )?chcę(?!\p{L})/gu, "ja chce"], [/(?<!\p{L})(ja )?mogę(?!\p{L})/gu, "ja może"], [/(?<!\p{L})rozumiem(?!\p{L})/gu, "rozumie"],
  [/(?<!\p{L})(ja )?wiem(?!\p{L})/gu, "ja wie"], [/(?<!\p{L})trenerze(?!\p{L})/gu, "trener"], [/(?<!\p{L})panie trener(?!\p{L})/gu, "trener"],
  [/(?<!\p{L})się(?!\p{L})\s?/gu, ""], [/(?<!\p{L})(ja )?będę(?!\p{L})/gu, "ja będzie"], [/(?<!\p{L})(ja )?muszę(?!\p{L})/gu, "ja musi"], [/(?<!\p{L})zagram(?!\p{L})/gu, "ja grać"],
  [/(?<!\p{L})dziękuję(?!\p{L})/gu, "dziękuje"], [/(?<!\p{L})myślę(?!\p{L})/gu, "ja myśli"], [/(?<!\p{L})grać(?!\p{L})/gu, "grać"], [/(?<!\p{L})mnie(?!\p{L})/gu, "ja"],
  [/(?<!\p{L})mi(?!\p{L})/gu, "dla mnie"], [/(?<!\p{L})pan(?!\p{L})(?!\s+tren)/gu, "ty"], [/(?<!\p{L})pani(?!\p{L})(?!\s+tren)/gu, "ty"], [/ą(?!\p{L})/gu, "a"],
];
export function polamPolski(t: string, poziomPl: number, r: Los): string {
  let out = t.replace(/\[[^\]]*\]/g, "");
  const p = 0.85 - (poziomPl - 25) / 60;
  for (const [re, z] of BLEDY) if (czy(r, p)) out = out.replace(re, z);
  return out.replace(/\s+/g, " ").replace(/\s+([,.!?…])/g, "$1").trim();
}

/** Zwroty do trenerki: „mówił pan” → „mówiła pani”, „panu” → „pani”, „pana” → „pani”. */
export function naPania(t: string): string {
  return t
    .replace(/(\p{L}+)ł(?=\s+pan(?!\p{L}))/gu, "$1ła")
    .replace(/((?<!\p{L})[Pp]an\s+)(\p{L}+)ł(?!\p{L})/gu, "$1$2ła")
    .replace(/(?<!\p{L})Pański(?!\p{L})/gu, "Pani").replace(/(?<!\p{L})pański(?!\p{L})/gu, "pani")
    .replace(/(?<!\p{L})([Pp])anem(?!\p{L})/gu, "$1anią").replace(/(?<!\p{L})([Pp])an(u|a)?(?!\p{L})/gu, "$1ani")
    .replace(/(?<!\p{L})([Pp])anie trenerze(?!\p{L})/gu, "$1ani trener");
}

/** Pierwsza osoba w rodzaju żeńskim: „przyszedłem” → „przyszłam”, „chciałem” → „chciałam”, „jestem gotowy” → „jestem gotowa”. */
export function naKobiete(t: string): string {
  return t
    .replace(/(\p{L}*)szedłem(?!\p{L})/gu, "$1szłam").replace(/(\p{L}*)ziąłem(?!\p{L})/gu, "$1zięłam").replace(/(\p{L}*)niosłem(?!\p{L})/gu, "$1niosłam")
    .replace(/(\p{L}+)łem(?!\p{L})/gu, "$1łam").replace(/(\p{L}+)łbym(?!\p{L})/gu, "$1łabym")
    .replace(/((?:jestem|byłam|będę|czuję się)\s+)(\p{L}+)y(?!\p{L})/gu, "$1$2a")
    .replace(/(?<!\p{L})sam(?=\s+(?:nie|muszę|wiem|to))/gu, "sama");
}
/** Biernik „pana” → „panią” po typowych czasownikach (dla trenerki). */
export function biernikPani(t: string): string {
  return t.replace(/(?<!\p{L})((?:złapię|zapytam|przepraszam|proszę|trzymam|zapraszam|szanuję|popieram|cenię|rozumiem|wołam|złapać|zapytać|łapię|widzę|zawiodę)\s+)pana(?!\p{L})/giu, "$1panią");
}
