// Dopasowanie nazw klubów i osób między źródłami a danymi gry.
// Klub: słowa bez form prawnych i ogonków; rezerwy („II”, „2”, „(rezerwy)”) muszą się zgadzać; aliasy z konfig/aliasy.json.
// Osoba: imię + nazwisko bez ogonków i znaków diakrytycznych obcych alfabetów („Alomerović” = „Alomerovic”).
import { existsSync, readFileSync } from "fs";
import { join } from "path";
import { KATALOG_PROGRAMU } from "./sciezki";

const FORMY = new Set(["ks", "lks", "gks", "mks", "uks", "lzs", "glks", "gls", "ts", "kp", "sks", "mlks", "mgks", "klub", "sportowy", "sa", "s", "a", "fc", "sp", "z", "o", "oo", "rks", "aks", "oks", "pks", "zks", "mzks", "kks", "ssa", "mosir", "osir", "cf", "sc", "ac", "club", "football", "futbol", "pilkarski", "pilka", "nozna", "sportowa", "spolka", "akcyjna", "stowarzyszenie", "sk", "fk", "nk", "hnk", "sv", "vfl", "vfb", "tsv", "if", "ifk", "bk", "afc", "cd", "ud", "rc", "us", "as", "ssc", "acf", "fcv", "pfc", "ofk", "csm", "cs", "kv", "kvc", "rsc", "sl", "ae", "ao", "gfs"]);
const REZ: Record<string, string> = { ii: "2", iii: "3", iv: "4", "2": "2", "3": "3", "4": "4", rezerwy: "2", u19: "u19", u21: "u21", u23: "u23", j: "jun" };

export const bezOgonkow = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ł/g, "l").replace(/Ł/g, "L").replace(/ø/g, "o").replace(/Ø/g, "O").replace(/ß/g, "ss").replace(/đ/g, "d").replace(/Đ/g, "D").replace(/æ/g, "ae").replace(/þ/g, "th").replace(/ð/g, "d");

export interface Tokeny { t: Set<string>; rez: string }
export function tokenyKlubu(n: string): Tokeny {
  const s = bezOgonkow(n).toLowerCase().replace(/\(rezerwy\)/g, " rezerwy ").replace(/\(j\)/g, " j ").replace(/["'„”.,()\-–/]/g, " ");
  const t = new Set<string>(); let rez = "";
  for (const w of s.split(/\s+/).filter(Boolean)) {
    if (REZ[w] !== undefined && (w.length <= 3 || w === "rezerwy")) { if (!/^\d{4}$/.test(w)) { rez = REZ[w]; continue; } }
    if (/^(18|19|20)\d\d$/.test(w)) continue; // rok w nazwie („KS 1909”) nie rozróżnia klubów
    if (FORMY.has(w)) continue;
    t.add(w);
  }
  return { t, rez };
}

export function podobienstwoKlubow(a: string, b: string): number {
  const A = tokenyKlubu(a), B = tokenyKlubu(b);
  if (A.rez !== B.rez || !A.t.size || !B.t.size) return 0;
  let wsp = 0; for (const x of A.t) if (B.t.has(x)) wsp++;
  return wsp / Math.max(A.t.size, B.t.size);
}

let ALIASY: Record<string, string> | null = null;
function aliasy(): Record<string, string> {
  if (ALIASY) return ALIASY;
  const p = join(KATALOG_PROGRAMU, "konfig", "aliasy.json");
  const surowe = existsSync(p) ? (JSON.parse(readFileSync(p, "utf8")) as { kluby: Record<string, string> }).kluby : {};
  ALIASY = Object.fromEntries(Object.entries(surowe).map(([k, v]) => [bezOgonkow(k).toLowerCase(), v]));
  return ALIASY;
}

/** Nazwa klubu ze źródła → nazwa klubu w grze (spośród `kandydaci`), albo null. Próg 0,75 i jednoznaczność. */
export function dopasujKlub(nazwaZrodla: string, kandydaci: Iterable<string>): string | null {
  const lista = [...kandydaci];
  const al = aliasy()[bezOgonkow(nazwaZrodla).toLowerCase()];
  if (al && lista.includes(al)) return al;
  if (lista.includes(nazwaZrodla)) return nazwaZrodla;
  let best: string | null = null, bp = 0, drugi = 0;
  for (const k of lista) {
    const p = podobienstwoKlubow(nazwaZrodla, k);
    if (p > bp) { drugi = bp; bp = p; best = k; } else if (p > drugi) drugi = p;
  }
  return bp >= 0.75 && bp - drugi >= 0.2 ? best : null;
}

export const kluczOsoby = (imie: string, nazwisko: string) => bezOgonkow(`${imie} ${nazwisko}`).toLowerCase().replace(/[^a-z ]/g, "").replace(/\s+/g, " ").trim();
export const kluczPelny = (pelne: string) => bezOgonkow(pelne).toLowerCase().replace(/[^a-z ]/g, "").replace(/\s+/g, " ").trim();

/** Podział „Imię Nazwisko” (źródła podają całość) — wieloczłonowe nazwiska zostają razem. */
export function rozdzielOsobe(pelne: string): { imie: string; nazwisko: string } {
  const s = pelne.trim().split(/\s+/);
  if (s.length === 1) return { imie: "", nazwisko: s[0] };
  return { imie: s[0], nazwisko: s.slice(1).join(" ") };
}
