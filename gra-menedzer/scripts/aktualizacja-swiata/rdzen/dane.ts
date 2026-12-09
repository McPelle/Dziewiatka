// Odczyt i zapis danych gry, które program aktualizuje. Zapis jest PUNKTOWY (tekstowo, bez przepisywania całych plików
// TS), żeby nie ruszać komentarzy ze źródłami i ręcznych korekt innych agentów:
//  • assets/rostery-pelne.json — prawdziwe kadry Ekstraklasy, I i II ligi
//    (wiersz: [imię, nazwisko, pozS, dataUr, numer, kraj, noga, kontraktDoSezon, wartośćEUR, wzrost]),
//  • src/data/trenerzy.ts — TRENERZY (tylko poziomy 1–3; od III ligi w dół trenerzy są generowani),
//  • src/data/kluby.ts — KLUBY_PRAWDZIWE[1..3] (skład lig centralnych w sezonie startowym gry),
//  • src/data/nazwyLigOficjalne.ts — NAZWY_OFICJALNE (nazwy lig ze sponsorem tytularnym).
import { existsSync, readFileSync, writeFileSync } from "fs";
import { PLIKI, plikGry } from "./sciezki";

export type WierszKadry = [string, string, string, string, number, string, string, number, number, number];
export type Rostery = Record<string, WierszKadry[]>;

export const czytajRostery = (): Rostery => JSON.parse(readFileSync(plikGry(PLIKI.rostery), "utf8"));
export function zapiszRostery(r: Rostery): void {
  // format jak scripts/dane/kadry-tm-zbuduj.py: jedna linia, bez spacji, bez \u-escapowania
  writeFileSync(plikGry(PLIKI.rostery), JSON.stringify(r));
}

// ——— Trenerzy ———
export interface WpisTrenera { klub: string; imie: string; nazwisko: string; od?: number; odMiesiac?: string; kraj?: string; linia: number; tekst: string }

function zakresTrenerow(t: string): { od: number; do: number } {
  const i = t.indexOf("export const TRENERZY");
  const j = t.indexOf("\n};", i);
  if (i < 0 || j < 0) throw new Error("Nie znaleziono TRENERZY w trenerzy.ts");
  return { od: i, do: j };
}

export function czytajTrenerow(): Record<string, WpisTrenera> {
  const t = readFileSync(plikGry(PLIKI.trenerzy), "utf8");
  const { od, do: koniec } = zakresTrenerow(t);
  const blok = t.slice(od, koniec);
  const przed = t.slice(0, od).split("\n").length - 1;
  const out: Record<string, WpisTrenera> = {};
  blok.split("\n").forEach((l, i) => {
    const m = l.match(/^\s*"([^"]+)":\s*\{(.*)\},?\s*(\/\/.*)?$/);
    if (!m) return;
    const pole = (n: string) => m[2].match(new RegExp(`${n}:\\s*"([^"]*)"`))?.[1];
    const od2 = m[2].match(/\bod:\s*(\d{4})/)?.[1];
    out[m[1]] = { klub: m[1], imie: pole("imie") ?? "", nazwisko: pole("nazwisko") ?? "", od: od2 ? +od2 : undefined, odMiesiac: pole("odMiesiac"), kraj: pole("kraj"), linia: przed + i, tekst: l };
  });
  return out;
}

const MIESIAC = ["styczeń", "luty", "marzec", "kwiecień", "maj", "czerwiec", "lipiec", "sierpień", "wrzesień", "październik", "listopad", "grudzień"];

/** Nowy/zmieniony trener klubu (zastępuje linię klubu albo dopisuje ją na końcu TRENERZY). Historia: poprzedni trener
 *  nie jest kasowany z gry — gra trzyma historię trenerów w zapisie kariery; w danych zostaje tylko obecny. */
export function ustawTrenera(klub: string, imie: string, nazwisko: string, odData?: string, kraj?: string, poprzedniHistoria?: string): void {
  const p = plikGry(PLIKI.trenerzy);
  const t = readFileSync(p, "utf8");
  const { od, do: koniec } = zakresTrenerow(t);
  const rok = odData ? +odData.slice(0, 4) : undefined;
  const mies = odData ? MIESIAC[+odData.slice(5, 7) - 1] : undefined;
  const pola = [`imie: ${JSON.stringify(imie)}`, `nazwisko: ${JSON.stringify(nazwisko)}`, ...(rok ? [`od: ${rok}`] : []), ...(mies ? [`odMiesiac: ${JSON.stringify(mies)}`] : []), ...(kraj ? [`kraj: ${JSON.stringify(kraj)}`] : []), ...(poprzedniHistoria ? [poprzedniHistoria] : [])];
  const linia = `  ${JSON.stringify(klub)}: { ${pola.join(", ")} }, // aktualizacja świata ${new Date().toISOString().slice(0, 10)}`;
  const blok = t.slice(od, koniec);
  const re = new RegExp(`^\\s*${JSON.stringify(klub).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}:\\s*\\{.*$`, "m");
  const nowy = re.test(blok) ? blok.replace(re, linia) : blok + "\n" + linia;
  writeFileSync(p, t.slice(0, od) + nowy + t.slice(koniec));
}

// ——— Skład lig centralnych (KLUBY_PRAWDZIWE) ———
export interface KlubCentralny { nazwa: string; skrot: string; miasto: string; linia: string }
export function czytajLigiCentralne(): Record<1 | 2 | 3, KlubCentralny[]> {
  const t = readFileSync(plikGry(PLIKI.kluby), "utf8");
  const out = { 1: [], 2: [], 3: [] } as Record<1 | 2 | 3, KlubCentralny[]>;
  for (const poz of [1, 2, 3] as const) {
    const i = t.indexOf(`\n  ${poz}: [`);
    if (i < 0) continue;
    const j = t.indexOf("\n  ],", i);
    for (const l of t.slice(i, j).split("\n")) {
      const m = l.match(/k\("([^"]+)",\s*"([^"]*)",\s*"([^"]+)"\)/);
      if (m) out[poz].push({ nazwa: m[1], skrot: m[2], miasto: m[3], linia: l });
    }
  }
  return out;
}

/** Nowy skład ligi centralnej: istniejące linie są przenoszone bez zmian, nowe kluby dostają linię k(nazwa, skrót, miasto). */
export function zapiszLigeCentralna(poziom: 1 | 2 | 3, kluby: { nazwa: string; skrot: string; miasto: string }[], komentarz: string): void {
  const p = plikGry(PLIKI.kluby);
  const t = readFileSync(p, "utf8");
  const i = t.indexOf(`\n  ${poziom}: [`);
  const j = t.indexOf("\n  ],", i);
  if (i < 0 || j < 0) throw new Error(`Brak bloku ${poziom} w kluby.ts`);
  // komentarz nad blokiem (linie // bezpośrednio przed „N: [”) zastępujemy nowym opisem sezonu
  let start = i;
  const przed = t.slice(0, i).split("\n");
  while (przed.length && /^\s*\/\//.test(przed[przed.length - 1])) { start -= przed.pop()!.length + 1; }
  const linie = kluby.map((k) => `    k(${JSON.stringify(k.nazwa)}, ${JSON.stringify(k.skrot)}, ${JSON.stringify(k.miasto)}),`);
  const blok = `\n  // ${komentarz}\n  ${poziom}: [\n${linie.join("\n")}`;
  writeFileSync(p, t.slice(0, start) + blok + t.slice(j));
}

// ——— Nazwy lig ———
export function czytajNazwyLig(): Record<string, string> {
  const t = readFileSync(plikGry(PLIKI.nazwyLig), "utf8");
  const i = t.indexOf("export const NAZWY_OFICJALNE"), j = t.indexOf("\n};", i);
  const out: Record<string, string> = {};
  for (const m of t.slice(i, j).matchAll(/^\s*"((?:[^"\\]|\\.)+)":\s*"((?:[^"\\]|\\.)*)"/gm)) out[JSON.parse(`"${m[1]}"`)] = JSON.parse(`"${m[2]}"`);
  return out;
}
export function ustawNazweLigi(wewn: string, oficjalna: string): void {
  const p = plikGry(PLIKI.nazwyLig);
  const t = readFileSync(p, "utf8");
  const i = t.indexOf("export const NAZWY_OFICJALNE"), j = t.indexOf("\n};", i);
  const blok = t.slice(i, j);
  const kl = JSON.stringify(wewn);
  const re = new RegExp(`^(\\s*)${kl.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}:\\s*"(?:[^"\\\\]|\\\\.)*"`, "m");
  const linia = `${kl}: ${JSON.stringify(oficjalna)}`;
  const nowy = re.test(blok) ? blok.replace(re, (_, wc) => wc + linia) : blok + `\n ${linia}, // aktualizacja świata ${new Date().toISOString().slice(0, 10)}`;
  writeFileSync(p, t.slice(0, i) + nowy + t.slice(j));
}

export const istnieje = (rel: string) => existsSync(plikGry(rel));
