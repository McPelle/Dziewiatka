// Sesja 7: paczka aktualizacji świata z OFICJALNYCH komunikatów (np. paczka 2 — transfery zimowe po 25.02.2027).
// Wejście: reczne/<katalog>/komunikaty.csv (wzór: reczne/_wzor/komunikaty.csv). Wyjście: wpis paczki (TS) — na sucho wypisany,
// z --zastosuj dopisany na koniec PACZKI_SWIATA w src/engine/aktualizacjaSwiata/rocznik/paczki.ts (po kopii .bak).
// Walidacja: url https, daty RRRR-MM-DD, typ, transfery w oknie (konfig/sezony/RRRR-RR.json: okna zawodowe/amatorskie zimowe),
// powtórki, kluby i zawodnicy w świecie nowej gry (ostrzeżenia — świat gry mógł pójść inną drogą); błąd = wiersz pominięty.
//   npx tsx scripts/aktualizacja-swiata/komunikaty.ts <katalog|plik.csv> --numer 2 --sezon 2026 [--okno zima] [--opis "…"] [--zastosuj] [--bez-swiata]
import { readFileSync, writeFileSync, copyFileSync, existsSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import type { PaczkaSwiata, ZmianaSwiata, ZrodloAktualizacji } from "../../src/engine/aktualizacjaSwiata/rocznik/typy";
const TU = dirname(fileURLToPath(import.meta.url));
export interface Wiersz { nr: number; data: string; typ: string; osoba: string; z: string; do: string; kraj: string; organ: string; tytul: string; url: string; opublikowano: string }
export interface WynikKomunikatow { paczka: PaczkaSwiata; bledy: string[]; ostrzezenia: string[] }
const DATA = /^\d{4}-\d{2}-\d{2}$/, TYPY = new Set(["transfer", "wypozyczenie", "powrot", "odejscie", "trener"]);
export function czytajCsv(tekst: string): Wiersz[] {
  const out: Wiersz[] = []; let nag: string[] | null = null;
  tekst.split(/\r?\n/).forEach((l, i) => {
    if (!l.trim() || l.trim().startsWith("#")) return;
    const p = l.split(";").map((x) => x.trim());
    if (!nag) { nag = p; return; }
    const o = Object.fromEntries(nag.map((k, j) => [k, p[j] ?? ""])) as Record<string, string>;
    out.push({ nr: i + 1, data: o.data, typ: o.typ, osoba: o.osoba, z: o.z, do: o.do, kraj: o.kraj, organ: o.organ, tytul: o.tytul, url: o.url, opublikowano: o.opublikowano });
  });
  return out;
}
/** Okno zimowe sezonu z konfiguracji (zawodowe: E–II, amatorskie: III i niżej). */
export function oknaZimowe(sezon: number): { zawodowe: [string, string]; amatorskie: [string, string] } | null {
  const f = join(TU, "konfig/sezony", `${sezon}-${String((sezon + 1) % 100).padStart(2, "0")}.json`);
  if (!existsSync(f)) return null; const o = JSON.parse(readFileSync(f, "utf8")).okna; return o ? { zawodowe: o.zawodowe.zima, amatorskie: o.amatorskie.zima } : null;
}
/** Wiersze → paczka. `swiat` (opcjonalnie): nazwy klubów i składy do ostrzeżeń; `poziomKlubu` — szczebel do wyboru okna. */
export function paczkaZKomunikatow(w: Wiersz[], o: { numer: number; sezon: number; opis: string; okno?: "zima" | "lato"; swiat?: { kluby: Map<string, { poziom: number; zawodnicy: Set<string> }> } }): WynikKomunikatow {
  const bledy: string[] = [], ostrzezenia: string[] = [], zrodla: ZrodloAktualizacji[] = [], zmiany: ZmianaSwiata[] = [];
  const okna = o.okno === "zima" ? oknaZimowe(o.sezon) : null; if (o.okno === "zima" && !okna) ostrzezenia.push(`brak konfiguracji okien sezonu ${o.sezon} — bez kontroli okna`);
  const byly = new Set<string>();
  for (const r of w) {
    const gdzie = `wiersz ${r.nr}`;
    if (!TYPY.has(r.typ)) { bledy.push(`${gdzie}: typ „${r.typ}” spoza listy`); continue; }
    if (!DATA.test(r.data) || !DATA.test(r.opublikowano)) { bledy.push(`${gdzie}: data / opublikowano nie w formacie RRRR-MM-DD`); continue; }
    if (!/^https:\/\/[^\s]+\.[^\s]+/.test(r.url)) { bledy.push(`${gdzie}: źródło bez adresu https — zmiana bez źródła nie wchodzi`); continue; }
    if (!r.organ || !r.tytul) { bledy.push(`${gdzie}: brak organu / tytułu komunikatu`); continue; }
    if (!r.osoba || !r.do || (r.typ !== "trener" && !r.z)) { bledy.push(`${gdzie}: brak osoby / klubów`); continue; }
    const klucz = `${r.typ}|${r.osoba}|${r.z}|${r.do}`; if (byly.has(klucz)) { bledy.push(`${gdzie}: powtórzony komunikat`); continue; } byly.add(klucz);
    if (r.typ !== "trener" && okna && o.swiat) {
      const kz = o.swiat.kluby.get(r.typ === "odejscie" ? r.z : r.do) ?? o.swiat.kluby.get(r.z);
      const [od, doo] = (kz?.poziom ?? 9) <= 3 ? okna.zawodowe : okna.amatorskie;
      if (r.typ !== "odejscie" && (r.data < od || r.data > doo)) { bledy.push(`${gdzie}: ${r.data} poza zimowym oknem (${od}–${doo}) — rejestracja PZPN niemożliwa`); continue; }
    }
    if (o.swiat) {
      for (const n of r.typ === "trener" ? [r.do] : r.typ === "odejscie" ? [r.z] : [r.z, r.do]) if (!o.swiat.kluby.has(n)) ostrzezenia.push(`${gdzie}: klub „${n}” nie występuje w świecie gry (zmiana zostanie pominięta w grze)`);
      const kz = o.swiat.kluby.get(r.z); if (r.typ !== "trener" && kz && !kz.zawodnicy.has(r.osoba)) ostrzezenia.push(`${gdzie}: „${r.osoba}” nie ma w kadrze ${r.z} w danych gry`);
    }
    let zr = zrodla.find((x) => x.url === r.url); if (!zr) { zr = { id: `p${o.numer}-${zrodla.length + 1}`, organ: r.organ, tytul: r.tytul, url: r.url, data: r.opublikowano }; zrodla.push(zr); }
    if (r.typ === "trener") { const [imie, ...naz] = r.osoba.split(/\s+/); zmiany.push({ typ: "trener", zrodlo: zr.id, klub: r.do, imie, nazwisko: naz.join(" "), ...(r.kraj ? { kraj: r.kraj } : {}), data: r.data }); }
    else if (r.typ === "odejscie") zmiany.push({ typ: "odejscie", zrodlo: zr.id, zawodnik: r.osoba, z: r.z, dokad: r.do, data: r.data });
    else zmiany.push({ typ: "transfer", zrodlo: zr.id, zawodnik: r.osoba, z: r.z, do: r.do, data: r.data, ...(r.typ !== "transfer" ? { rodzaj: r.typ as "wypozyczenie" | "powrot" } : {}) });
  }
  const daty = zmiany.map((z) => ("data" in z ? z.data : "")).filter(Boolean).sort();
  return { paczka: { numer: o.numer, dataStanu: daty.at(-1) ?? `${o.sezon}-12-31`, sezon: o.sezon, opis: o.opis, zrodla, zmiany, luki: [] }, bledy, ostrzezenia };
}
/** Tekst wpisu paczki do paczki.ts. */
export const wpisTs = (p: PaczkaSwiata) => `  ${JSON.stringify(p, null, 2).replace(/\n/g, "\n  ")},\n`;

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const a = process.argv.slice(2), arg = (k: string) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : undefined; };
  const wej = a[0]; if (!wej) { console.log("użycie: komunikaty.ts <katalog|plik.csv> --numer N --sezon RRRR [--okno zima] [--zastosuj]"); process.exit(1); }
  const plik = existsSync(wej) && statSync(wej).isDirectory() ? join(wej, "komunikaty.csv") : wej;
  const numer = Number(arg("--numer")), sezon = Number(arg("--sezon")); if (!numer || !sezon) { console.log("podaj --numer i --sezon"); process.exit(1); }
  (async () => {
    let swiat: { kluby: Map<string, { poziom: number; zawodnicy: Set<string> }> } | undefined;
    if (!a.includes("--bez-swiata")) {
      const { ustawZiarno } = await import("../testy-gry/srodowisko"); ustawZiarno(2026);
      const { nowaGra } = await import("../../src/engine/swiat"); const { SCIEZKI } = await import("../../src/data/sciezki");
      const log = console.log; console.log = () => {}; const s = nowaGra("Komunikaty", SCIEZKI[0]); console.log = log;
      swiat = { kluby: new Map(Object.values(s.kluby).map((k) => [k.nazwa, { poziom: k.poziom, zawodnicy: new Set(k.zawodnicy.map((id) => `${s.zawodnicy[id]?.imie} ${s.zawodnicy[id]?.nazwisko}`.replace(/\s+/g, " ").trim())) }])) };
    }
    const w = paczkaZKomunikatow(czytajCsv(readFileSync(plik, "utf8")), { numer, sezon, opis: arg("--opis") ?? `Paczka ${numer}: oficjalne komunikaty (${plik})`, okno: arg("--okno") as "zima" | undefined, swiat });
    for (const b of w.bledy) console.log("✗ " + b); for (const o of w.ostrzezenia) console.log("! " + o);
    console.log(`paczka ${numer}: ${w.paczka.zmiany.length} zmian, ${w.paczka.zrodla.length} źródeł, błędów ${w.bledy.length}, ostrzeżeń ${w.ostrzezenia.length}`);
    const P = join(TU, "../../src/engine/aktualizacjaSwiata/rocznik/paczki.ts");
    if (!a.includes("--zastosuj")) { console.log("\n(na sucho) wpis do paczki.ts:\n" + wpisTs(w.paczka)); return; }
    const t = readFileSync(P, "utf8"); if (new RegExp(`numer: ${numer},`).test(t) || t.includes(`"numer": ${numer},`)) { console.log(`paczka ${numer} już jest w paczki.ts — bez zmian`); process.exit(1); }
    copyFileSync(P, P + ".bak"); writeFileSync(P, t.replace(/\n\];\s*$/, `\n${wpisTs(w.paczka)}];\n`)); console.log(`dopisano do ${P} (kopia: paczki.ts.bak). Teraz: parytet --tylko 215 i e2e.ts`);
  })();
}
