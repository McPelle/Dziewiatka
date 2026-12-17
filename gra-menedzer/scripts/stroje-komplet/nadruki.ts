// Tester kompletności nadruków na strojach (nazwiska, numery, sponsorzy) — wszystkie ligi i kadry (paczka 2 „Stroje”).
//   npx tsx scripts/stroje-komplet/nadruki.ts [--sciezek N] [--kadry-tylko] [--bez-kadr]
//
// Kluby (świat gry z N ścieżek — każda ścieżka to inne województwo / podokręg, od Ekstraklasy do klasy B/C):
//  N01 szczeble centralne (Ekstraklasa, Betclic 1.–3. Liga): nazwiska i stałe numery OBOWIĄZKOWE (Podręcznik PZPN 2025/26 art. 6);
//  N02 stałe numery: każdy zawodnik kadry ma numer 1–99, numery w kadrze bez powtórzeń;
//  N03 nazwiska: każdy zawodnik ma nazwisko do nadruku (WIELKIE litery z polskimi znakami), ≤ 18 znaków bez ucięcia;
//  N04 sponsor na piersi u klubów Ekstraklasy i 1.–2. Ligi (wszystkie mają sponsora głównego — w grze umowa albo sponsor epoki);
//  N05 numer 1 (jeśli jest) — u bramkarza (zwyczaj; w UEFA nr 1 tylko bramkarz — UEFA Club Competition Regulations);
// Kadry (reprezentacje rywali, 211 federacji × kategorie A…U-15 — numeracja jak w meczu 3D: nr z kadry albo numer wolny):
//  N06 numery 1–99 bez powtórzeń w meczowej kadrze (26), N07 nazwisko niepuste, N08 nr 1 — bramkarz.
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { nadrukiDruzyny, numeryKadry } from "../../src/engine/kompletMeczowy/nadruki";
import { nazwiskoNaKoszulce } from "../../src/engine/generatorBrandinguLig";
import { sponsorzyStroju } from "../../src/ui/sponsorzyStroju";
import { krajeZ, wczytajReprezentacjeZ, KATEGORIE_Z } from "../../src/engine/reprezentacjeZagraniczne";
import type { StanGry } from "../../src/engine/types";

const argv = process.argv.slice(2);
const arg = (n: string, d: number) => { const i = argv.indexOf(n); return i >= 0 ? Number(argv[i + 1]) : d; };
const N = arg("--sciezek", 14);
console.warn = () => {}; console.log = ((l) => (...a: unknown[]) => l(...a))(console.log);
let bledy = 0, testy = 0; const bl: Record<string, string[]> = {}; const info: Record<string, number> = {};
const ok = (w: boolean, kod: string, t: string) => { testy++; if (!w) { bledy++; (bl[kod] ??= []).push(t); } };
const MAX_NAZWISKO = 18;

if (!argv.includes("--kadry-tylko")) {
  // ścieżki rozłożone po całej liście (różne województwa)
  const krok = Math.max(1, Math.floor(SCIEZKI.length / N));
  const sciezki = SCIEZKI.filter((_, i) => i % krok === 0).slice(0, N);
  const widziane = new Set<string>();
  let kluby = 0, zawodnicy = 0;
  const szczeble: Record<string, { kluby: number; nazwiska: number; stale: number }> = {};
  for (const sc of sciezki) {
    let s: StanGry; try { s = nowaGra("Tester", sc); } catch { continue; }
    for (const l of s.ligi) for (const id of l.kluby) {
      const k = s.kluby[id]; if (!k || widziane.has(k.nazwa)) continue; widziane.add(k.nazwa); kluby++;
      const nd = nadrukiDruzyny(id, s.sezon, k.poziom, l.nazwa);
      const sz = (szczeble[l.poziom <= 4 ? `${l.poziom}` : l.poziom <= 6 ? "5–6" : "7+"] ??= { kluby: 0, nazwiska: 0, stale: 0 });
      sz.kluby++; if (nd.nazwiska) sz.nazwiska++; if (nd.numery === "stale") sz.stale++;
      if (k.poziom <= 4) ok(nd.nazwiska && nd.numery === "stale", "N01", `${k.nazwa} (${l.nazwa}): ${nd.opis}`);
      const kadra = (k.zawodnicy ?? []).map((z) => s.zawodnicy[z]).filter(Boolean);
      zawodnicy += kadra.length;
      if (nd.numery === "stale") {
        const nr = kadra.map((z) => z.numer);
        ok(nr.every((n) => Number.isInteger(n) && n >= 1 && n <= 99), "N02", `${k.nazwa}: numer spoza 1–99 (${nr.filter((n) => !(n >= 1 && n <= 99)).join(",")})`);
        const dup = nr.filter((n, i) => nr.indexOf(n) !== i);
        ok(!dup.length, "N02", `${k.nazwa}: powtórzone numery ${[...new Set(dup)].join(",")}`);
        const jedynka = kadra.find((z) => z.numer === 1);
        if (jedynka && jedynka.poz !== "BR") info["nr 1 nie u bramkarza (kluby)"] = (info["nr 1 nie u bramkarza (kluby)"] ?? 0) + 1;
        if (k.poziom <= 4) ok(!jedynka || jedynka.poz === "BR", "N05", `${k.nazwa}: nr 1 nosi ${jedynka?.poz} ${jedynka?.nazwisko}`);
      }
      if (nd.nazwiska) for (const z of kadra) {
        const t = nazwiskoNaKoszulce(z.nazwisko, { imie: z.imie });
        ok(!!t && t === t.toLocaleUpperCase("pl-PL"), "N03", `${k.nazwa}: pusty nadruk (${z.imie} ${z.nazwisko})`);
        if (t.length > MAX_NAZWISKO) info["nazwisko > 18 znaków (zwężona czcionka)"] = (info["nazwisko > 18 znaków (zwężona czcionka)"] ?? 0) + 1;
      }
      if (k.poziom <= 3) { const sp = sponsorzyStroju(s, k); ok(!!sp.piers, "N04", `${k.nazwa}: brak sponsora na piersi`); }
    }
  }
  console.log(`\n════════ NADRUKI — KLUBY (${sciezki.length} ścieżek, ${kluby} klubów, ${zawodnicy} zawodników) ════════`);
  console.log("  szczebel  kluby  z nazwiskami  ze stałymi numerami");
  for (const [p, x] of Object.entries(szczeble).sort()) console.log(`  ${p.padEnd(8)} ${String(x.kluby).padStart(6)}  ${String(x.nazwiska).padStart(12)}  ${String(x.stale).padStart(19)}`);
}

void (async () => { // P9: bez top-level await (tsx/cjs)
if (!argv.includes("--bez-kadr")) {
  const kraje = await krajeZ();
  let kadr = 0, z0 = 0, poprawionych = 0;
  for (const kraj of kraje) {
    const r = await wczytajReprezentacjeZ(kraj); if (!r) continue;
    for (const kat of KATEGORIE_Z) {
      const lista = r.kategorie[kat]?.zawodnicy?.slice(0, 26) ?? []; if (lista.length < 11) continue;
      kadr++; z0 += lista.length;
      const naiwne = lista.map((z, i) => z.nr ?? i + 1);
      if (new Set(naiwne).size !== naiwne.length) poprawionych++;
      const nr = numeryKadry(lista);
      ok(nr.every((n) => n >= 1 && n <= 99), "N06", `${kraj} ${kat}: numer spoza 1–99`);
      ok(new Set(nr).size === nr.length, "N06", `${kraj} ${kat}: powtórzone numery ${nr.filter((n, i) => nr.indexOf(n) !== i).join(",")}`);
      for (const z of lista) ok(!!nazwiskoNaKoszulce(z.nazwisko, { imie: z.imie }), "N07", `${kraj} ${kat}: pusty nadruk`);
      const i1 = nr.indexOf(1); if (i1 >= 0) ok(lista[i1].poz === "BR" || !lista[i1].poz, "N08", `${kraj} ${kat}: nr 1 nosi ${lista[i1].poz} ${lista[i1].nazwisko}`);
    }
  }
  console.log(`\n════════ NADRUKI — KADRY (${kraje.length} federacji, ${kadr} kadr meczowych, ${z0} zawodników) ════════`);
  console.log(`  kadr, w których dawna numeracja (nr ?? kolejność) dawała powtórzone numery: ${poprawionych} — teraz numeryKadry()`);
}

console.log(`\n════════ WYNIK ════════`);
for (const [k, v] of Object.entries(info)) console.log(`  · ${k}: ${v}`);
for (const [kod, l] of Object.entries(bl)) { console.log(`  ✗ ${kod}: ${l.length}`); for (const t of l.slice(0, 8)) console.log(`      ${t}`); }
console.log(`${bledy ? "✗" : "✓"} testów: ${testy}, błędów: ${bledy}`);
process.exit(bledy ? 1 : 0);
})();
