// Twarze na podobieństwo — krok 1: lista REALNYCH osób z danych gry (Ekstraklasa, 1. i 2. Liga, kadry Polski i sztaby,
// trenerzy E–II liga, kadry reprezentacji rywali). Od III ligi w dół osoby są generowane — nie trafiają tutaj.
// Wynik: scripts/twarze-podobienstwo/cache/osoby.json (lista; tylko na potrzeby skryptów — nie trafia do gry).
//   npx tsx scripts/twarze-podobienstwo/eksport_osob.ts
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import ROSTERY from "../../assets/rostery-pelne.json";
import { KLUBY_PRAWDZIWE } from "../../src/data/kluby";
import { TRENERZY } from "../../src/data/trenerzy";
import { budowaRealna } from "../../src/data/budowaRealna";
import { KADROWICZE_REALNI } from "../../src/engine/generatorReprezentacji/kadrowiczeRealne";
import { SZTABY } from "../../src/engine/generatorReprezentacji/dane";
import { BIOGRAMY } from "../../src/engine/generatorReprezentacji/sztabOsoby";
import { KADRY_Z } from "../../src/data/reprezentacje-zagraniczne/kadry";
import TRENERZY_BUDOWA from "../../assets/budowa-realna/trenerzy.json";

export interface OsobaEksport {
  nazwa: string; // „Imię Nazwisko” jak w grze (seed twarzy = imię + nazwisko)
  ur?: string; // RRRR-MM-DD
  kraj: string; // narodowość w grze
  rola: "zawodnik" | "trener" | "sztab";
  grupa: string; // ekstraklasa | i-liga | ii-liga | kadra-pl | trener | sztab-pl | kadra-<kraj>
  klub?: string;
  wzrost?: number; waga?: number;
  wiki?: string; // znany link do biogramu (sztaby PZPN)
}

const DOCEL = path.join(path.dirname(fileURLToPath(import.meta.url)), "cache", "osoby.json");
const iso = (d: string) => { const m = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(d); return m ? `${m[3]}-${m[2]}-${m[1]}` : /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : undefined; };
const poziom = new Map<string, number>();
for (const lvl of [1, 2, 3]) for (const k of KLUBY_PRAWDZIWE[lvl] ?? []) poziom.set(k.nazwa, lvl);
const GRUPA = ["", "ekstraklasa", "i-liga", "ii-liga"];
const nk = (t: string) => t.toLowerCase().replace(/ł/g, "l").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim();
/** wzrost/waga i data ur. trenerów z budowy realnej (klucz „Imię Nazwisko|DD.MM.RRRR”) — po samym imieniu i nazwisku */
const BUD_TR = new Map<string, { ur?: string; w?: number; k?: number }>();
for (const [k, v] of Object.entries(TRENERZY_BUDOWA as Record<string, { w?: number; k?: number }>)) {
  const [n, d] = k.split("|"); BUD_TR.set(nk(n), { ur: d ? iso(d) : undefined, w: v.w, k: v.k });
}

/** Wszystkie realne osoby z danych gry (bez powtórzeń: nazwa + data ur. + rola). */
export function osobyRealne(): OsobaEksport[] {
  const osoby: OsobaEksport[] = [];
  const klucze = new Set<string>();
  const dodaj = (o: OsobaEksport) => { const k = o.nazwa + "|" + (o.ur ?? "") + "|" + o.rola; if (klucze.has(k)) return; klucze.add(k); osoby.push(o); };

  // kadry klubów E–II liga (rostery-pelne: [imię, nazwisko, poz, data, nr, kraj, noga, kontrakt, wartość, wzrost])
  for (const [klub, kadra] of Object.entries(ROSTERY as unknown as Record<string, unknown[][]>)) {
    const lvl = poziom.get(klub); if (!lvl) continue;
    for (const w of kadra) {
      const [imie, nazwisko, , data, , kraj, , , , wzrost] = w as [string, string, string, string, number, string, string, number, number, number];
      const b = budowaRealna(imie, nazwisko, { dataUr: data, klub });
      dodaj({ nazwa: `${imie} ${nazwisko}`, ur: iso(data), kraj: kraj || "Polska", rola: "zawodnik", grupa: GRUPA[lvl], klub,
        wzrost: b?.w ?? (wzrost > 0 ? wzrost : undefined), waga: b?.k });
    }
  }
  // kadrowicze Polski (A, U-21, U-20, U-17) — także grający za granicą
  for (const [nazwa, data, , klub] of KADROWICZE_REALNI) dodaj({ nazwa, ur: iso(data), kraj: "Polska", rola: "zawodnik", grupa: "kadra-pl", klub });
  // trenerzy E–II liga
  for (const [klub, t] of Object.entries(TRENERZY)) {
    const lvl = poziom.get(klub); if (!lvl) continue;
    const b = budowaRealna(t.imie, t.nazwisko, { klub }), bt = BUD_TR.get(nk(`${t.imie} ${t.nazwisko}`));
    dodaj({ nazwa: `${t.imie} ${t.nazwisko}`, ur: bt?.ur, kraj: t.kraj ?? "Polska", rola: "trener", grupa: "trener", klub, wzrost: b?.w ?? bt?.w, waga: b?.k ?? bt?.k });
  }
  // selekcjonerzy i sztaby PZPN (biogramy z datą urodzenia)
  for (const [kat, sz] of Object.entries(SZTABY)) {
    for (const [funkcja, nazwa] of [["selekcjoner", sz.selekcjoner], ...sz.sztab] as [string, string][]) {
      if (!/selekcjoner|trener|asystent/i.test(funkcja)) continue; // lekarze, fizjo, analitycy — bez publicznych biogramów
      const bio = BIOGRAMY[nazwa];
      const bt = BUD_TR.get(nk(nazwa));
    dodaj({ nazwa, ur: bio?.ur ?? bt?.ur, wzrost: bt?.w, waga: bt?.k, kraj: "Polska", rola: /selekcjoner|^trener$|II trener/.test(funkcja) ? "trener" : "sztab", grupa: "sztab-pl", klub: "Polska " + kat, wiki: bio?.wiki });
    }
  }
  // kadry reprezentacji rywali (prawdziwe osoby, kraj = reprezentacja)
  for (const [kraj, kat] of Object.entries(KADRY_Z)) {
    for (const [k, wiersze] of Object.entries(kat ?? {})) {
      for (const w of wiersze ?? []) {
        const [, , imie, nazwisko, data, , , wz, wg] = w;
        if (!nazwisko) continue;
        dodaj({ nazwa: `${imie} ${nazwisko}`.trim(), ur: iso(data), kraj, rola: "zawodnik", grupa: "kadra-" + (k === "A" ? "zagr" : "zagr-mlodziez"), wzrost: wz > 0 ? wz : undefined, waga: wg > 0 ? wg : undefined });
      }
    }
  }
  return osoby;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const osoby = osobyRealne();
  fs.mkdirSync(path.dirname(DOCEL), { recursive: true });
  fs.writeFileSync(DOCEL, JSON.stringify(osoby, null, 0));
  const gr: Record<string, number> = {};
  for (const o of osoby) gr[o.grupa] = (gr[o.grupa] ?? 0) + 1;
  console.log(`osób: ${osoby.length}`, gr, `z datą ur.: ${osoby.filter((o) => o.ur).length}`, `z wagą: ${osoby.filter((o) => o.waga).length}`);
}
