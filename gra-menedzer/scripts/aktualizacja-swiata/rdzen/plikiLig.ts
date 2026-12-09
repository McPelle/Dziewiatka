// Indeks i edycja składów lig w plikach danych gry (src/data/*.ts) — TEKSTOWO, więc działa też na kopii danych (--gra).
// Rozpoznaje trzy zapisy grup:
//   • stała:   export const OPO_A_1: KlubDane[] = [ k("Klub", "Miasto", "SKR", …), … ];  + odwołanie { nazwa: "Klasa A — …", kluby: OPO_A_1 }
//   • wstawka: { nazwa: "Betclic 3. Liga, gr. IV", kluby: [ { nazwa: "Klub", skrot: "…", miasto: "…" }, … ] },
//   • ligi centralne (kluby.ts, KLUBY_PRAWDZIWE) — osobno: rdzen/dane.ts (czytajLigiCentralne / zapiszLigeCentralna).
// Pliki wygenerowane przez scripts/wojewodztwa/generuj.py NIE są edytowane — zmiany idą przez ponowne uruchomienie generatora.
import { readdirSync, readFileSync, writeFileSync } from "fs";
import { join } from "path";
import { plikGry } from "./sciezki";

export interface GrupaGry {
  liga: string;         // nazwa ligi w grze („Klasa A — opolska gr. 1”)
  plik: string;         // względna ścieżka pliku z listą klubów
  stala?: string;       // nazwa stałej (zapis „stała”)
  styl: "k" | "obiekt";
  parametry: string[];  // kolejność argumentów fabryki k(...) w tym pliku
  generowany: boolean;  // plik z generatora województw (nie edytować)
  kluby: string[];
  plikiOdwolan: string[]; // pliki, w których liga jest wpięta w ścieżki (województwa)
}

const KAT = "src/data";
const MARKER_GEN = "scripts/wojewodztwa/generuj.py";
const ESC = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function plikiDanych(): string[] {
  return readdirSync(plikGry(KAT)).filter((f) => f.endsWith(".ts") && !/^(kluby|nazwy|herby|barwy|stroje|sciezki|zalozenie|pojemnosci)/.test(f)).map((f) => `${KAT}/${f}`);
}
const czytaj = (rel: string) => readFileSync(plikGry(rel), "utf8");

/** Nazwa klubu z linii listy (k("…" albo { nazwa: "…"). */
export function nazwaZLinii(l: string): string | null {
  const m = l.match(/^\s*k\(\s*"((?:[^"\\]|\\.)+)"/) ?? l.match(/^\s*\{\s*nazwa:\s*"((?:[^"\\]|\\.)+)"/);
  return m ? JSON.parse(`"${m[1]}"`) : null;
}

/** Zakres linii [od, do) bloku listy: od linii otwierającej „[” do linii zamykającej. */
function zakresBloku(linie: string[], start: number): [number, number] {
  let gl = 0;
  for (let i = start; i < linie.length; i++) {
    for (const c of linie[i].replace(/"(?:[^"\\]|\\.)*"/g, "")) { if (c === "[") gl++; else if (c === "]") gl--; }
    if (gl <= 0 && i > start) return [start, i];
    if (gl <= 0 && i === start && linie[i].includes("]")) return [start, i];
  }
  return [start, linie.length - 1];
}

export function indeksGrup(): GrupaGry[] {
  const pliki = plikiDanych();
  const stale = new Map<string, { plik: string; kluby: string[]; styl: "k" | "obiekt"; parametry: string[]; gen: boolean }>();
  const tresci = new Map(pliki.map((p) => [p, czytaj(p)]));
  for (const [p, t] of tresci) {
    const linie = t.split("\n");
    const parametry = (t.match(/const k = \(([^)]*)\)/)?.[1] ?? "").split(",").map((x) => x.trim().split(/[?:]/)[0]).filter(Boolean);
    linie.forEach((l, i) => {
      const m = l.match(/^export const (\w+): KlubDane\[\] = \[/);
      if (!m) return;
      const [a, b] = zakresBloku(linie, i);
      const kl = linie.slice(a + 1, b).map(nazwaZLinii).filter((x): x is string => !!x);
      stale.set(m[1], { plik: p, kluby: kl, styl: linie.slice(a + 1, b).some((x) => /^\s*k\(/.test(x)) ? "k" : "obiekt", parametry, gen: t.includes(MARKER_GEN) });
    });
  }
  const grupy = new Map<string, GrupaGry>();
  for (const [p, t] of tresci) {
    const linie = t.split("\n");
    const gen = t.includes(MARKER_GEN);
    linie.forEach((l, i) => {
      for (const m of l.matchAll(/\{\s*nazwa:\s*"((?:[^"\\]|\\.)+)",\s*kluby:\s*(\w+)\s*\}/g)) {
        const s = stale.get(m[2]); if (!s) continue;
        const klucz = `${m[1]}|${s.plik}|${m[2]}`;
        const g = grupy.get(klucz) ?? { liga: m[1], plik: s.plik, stala: m[2], styl: s.styl, parametry: s.parametry, generowany: s.gen, kluby: s.kluby, plikiOdwolan: [] };
        if (!g.plikiOdwolan.includes(p)) g.plikiOdwolan.push(p);
        grupy.set(klucz, g);
      }
      const w = l.match(/^\s*\{\s*nazwa:\s*"((?:[^"\\]|\\.)+)",\s*kluby:\s*\[\s*$/);
      if (w) {
        const [a, b] = zakresBloku(linie, i);
        const klucz = `${w[1]}|${p}|@${i}`;
        if ([...grupy.values()].some((g) => g.liga === w[1] && g.plik === p && !g.stala)) return; // ta sama wstawka powtórzona (np. wspólna „góra” ścieżek)
        grupy.set(klucz, { liga: w[1], plik: p, styl: "obiekt", parametry: [], generowany: gen, kluby: linie.slice(a + 1, b).map(nazwaZLinii).filter((x): x is string => !!x), plikiOdwolan: [p] });
      }
    });
  }
  return [...grupy.values()];
}

/** Linia klubu (do przeniesienia) z grupy. */
function znajdzLinie(g: GrupaGry, nazwa: string): { linie: string[]; od: number; do: number; i: number } | null {
  const linie = czytaj(g.plik).split("\n");
  const start = g.stala ? linie.findIndex((l) => l.startsWith(`export const ${g.stala}: KlubDane[] = [`)) : linie.findIndex((l) => new RegExp(`^\\s*\\{\\s*nazwa:\\s*${ESC(JSON.stringify(g.liga))},\\s*kluby:\\s*\\[\\s*$`).test(l));
  if (start < 0) return null;
  const [od, doo] = zakresBloku(linie, start);
  const i = linie.findIndex((l, j) => j > od && j < doo && nazwaZLinii(l) === nazwa);
  return { linie, od, do: doo, i };
}

export interface DaneKlubu { nazwa: string; miasto: string; skrot: string; stadion?: string; adres?: string; herb?: string }

/** Rozbiór linii klubu na pola (dowolny styl) — do przeniesienia między plikami o różnych zapisach. */
export function daneZLinii(l: string, parametry: string[]): DaneKlubu | null {
  if (/^\s*k\(/.test(l)) {
    const args = [...l.slice(l.indexOf("(") + 1).matchAll(/"((?:[^"\\]|\\.)*)"|undefined/g)].map((m) => (m[1] !== undefined ? JSON.parse(`"${m[1]}"`) : undefined));
    const o: Record<string, string | undefined> = {};
    (parametry.length ? parametry : ["nazwa", "miasto", "skrot", "stadion", "adres", "herb"]).forEach((p, i) => { o[p] = args[i]; });
    return o.nazwa ? (o as unknown as DaneKlubu) : null;
  }
  const o: Record<string, string> = {};
  for (const m of l.matchAll(/(\w+):\s*"((?:[^"\\]|\\.)*)"/g)) o[m[1]] = JSON.parse(`"${m[2]}"`);
  return o.nazwa ? (o as unknown as DaneKlubu) : null;
}

/** Linia klubu w stylu grupy docelowej (wcięcie 2 albo 4 spacje jak sąsiednie linie). */
export function liniaKlubu(g: GrupaGry, d: DaneKlubu, wciecie = "  "): string {
  if (g.styl === "k") {
    const p = g.parametry.length ? g.parametry : ["nazwa", "miasto", "skrot", "stadion", "adres"];
    const wart = p.map((x) => (d as unknown as Record<string, string | undefined>)[x]);
    while (wart.length && wart[wart.length - 1] === undefined) wart.pop();
    return `${wciecie}k(${wart.map((v) => (v === undefined ? "undefined" : JSON.stringify(v))).join(", ")}),`;
  }
  const pola = (["nazwa", "skrot", "miasto", "herb", "stadion", "adres"] as const).filter((k) => d[k]).map((k) => `${k}: ${JSON.stringify(d[k])}`);
  return `${wciecie}{ ${pola.join(", ")} },`;
}

/** Usuwa klub z grupy; zwraca dane klubu (do przeniesienia) albo null. */
export function usunZGrupy(g: GrupaGry, nazwa: string): DaneKlubu | null {
  const z = znajdzLinie(g, nazwa);
  if (!z || z.i < 0) return null;
  const [l] = z.linie.splice(z.i, 1);
  writeFileSync(plikGry(g.plik), z.linie.join("\n"));
  g.kluby = g.kluby.filter((k) => k !== nazwa);
  return daneZLinii(l, g.parametry);
}

/** Dopisuje klub na koniec grupy (z komentarzem, skąd zmiana). */
export function dodajDoGrupy(g: GrupaGry, d: DaneKlubu, komentarz: string): boolean {
  const z = znajdzLinie(g, d.nazwa);
  if (!z) return false;
  if (z.i >= 0) return true; // już jest
  const wz = z.linie.slice(z.od + 1, z.do).find((l) => nazwaZLinii(l))?.match(/^\s*/)?.[0] ?? "  ";
  z.linie.splice(z.do, 0, liniaKlubu(g, d, wz).replace(/,$/, `, // ${komentarz}`));
  writeFileSync(plikGry(g.plik), z.linie.join("\n"));
  g.kluby.push(d.nazwa);
  return true;
}

/** Skrót klubu jak w danych gry: inicjały członów nazwy bez form prawnych („Odra Bytom Odrzański” → „OBO”). */
export function skrotKlubu(nazwa: string): string {
  const FORMY = /^(ks|lks|gks|mks|uks|luks|lzs|kp|fc|sks|ts|rks|mlks|glks|ap|zks|oks|klub|sportowy|gminny|ludowy|\d+)$/i;
  const cz = nazwa.split(/[\s-]+/).filter((x) => x && !FORMY.test(x) && !/^(II|III|IV)$/.test(x));
  return (cz.map((x) => x[0]).join("").toUpperCase() || nazwa.slice(0, 3).toUpperCase()).slice(0, 4);
}
