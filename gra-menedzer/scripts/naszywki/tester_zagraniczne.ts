// Tester naszywek lig zagranicznych klubów UEFA (#84, łatka 1.7 — engine/generatorNaszywek/zagraniczne.ts, ui/naszywkiZagraniczne.ts):
//   npx tsx scripts/naszywki/tester_zagraniczne.ts
// • pliki   — każdy plik rejestru UI istnieje, proporcja w kodzie = PNG (±1%), dłuższy bok ≤ 512 px; katalog silnika (plik: true) = rejestr UI
// • kluby   — KAŻDY klub europejski × liga / baraż / krajowy puchar / UEFA (wszystkie fazy) / sparing: zero polskich znaków (Ekstraklasa,
//             Betclic, ZPN, STS, śliniak, mistrz Polski, 11.11); liga z oryginałem → dokładnie jedna naszywka jej ligi na prawym rękawie
//             i obraz (nie null); liga bez oryginału → brak naszywki + opis braku; UEFA bez zmian (odznaki UEFA)
// • napisy  — numer z przodu tylko w LaLiga / Ligue 1 (mecz ligi), nie w UEFA
// • polskie — kluby polskie bez zmian (Ekstraklasa, Betclic, ZPN) — id bez kodu federacji nie są brane za zagraniczne
import "../naszywki-meczu/atrapaRN";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { klubyEuropejskie } from "../../src/data/kluby-europejskie";
import { LIGI_ZAGRANICZNE, krajKlubuZagranicznego, naszywkaMeczu, naszywkiDlaRozgrywek, rozgrywkiMeczu } from "../../src/engine/generatorNaszywek";
import { LIGI_Z_PLIKIEM } from "../../src/ui/naszywkiZagraniczne";
import { naszywkiProjektu, obrazEmblematu } from "../../src/ui/naszywkiObraz";

const KAT = join(__dirname, "../../assets/naszywki");
let bledy = 0, testy = 0;
const ok = (w: boolean, opis: string) => { testy++; if (!w) { bledy++; if (bledy < 40) console.log("  BŁĄD:", opis); } };
const rozmiarPng = (p: string) => { const b = readFileSync(p); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) }; };

console.log("== pliki");
const src = readFileSync(join(__dirname, "../../src/ui/naszywkiZagraniczne.ts"), "utf8");
for (const m of src.matchAll(/require\("\.\.\/\.\.\/assets\/naszywki\/(liga_[a-z]+\.png)"\), ([0-9 /.]+),/g)) {
  const p = join(KAT, m[1]); const prop = Function(`return ${m[2]}`)() as number;
  ok(existsSync(p), `brak pliku ${m[1]}`); if (!existsSync(p)) continue;
  const { w, h } = rozmiarPng(p);
  ok(Math.abs(w / h - prop) / prop < 0.01, `${m[1]}: proporcja ${(w / h).toFixed(3)} ≠ ${prop.toFixed(3)}`);
  ok(Math.max(w, h) <= 512, `${m[1]}: za duży (${w}×${h})`);
  console.log(`  ${m[1].padEnd(16)} ${w}×${h}`);
}
const zPlikiem = Object.values(LIGI_ZAGRANICZNE).filter((l) => l.plik).map((l) => l.kraj).sort().join(",");
ok(zPlikiem === [...LIGI_Z_PLIKIEM].sort().join(","), `katalog silnika (${zPlikiem}) ≠ rejestr UI (${LIGI_Z_PLIKIEM.join(",")})`);

console.log("== kluby");
const s = { ligi: [], kluby: {}, sezon: 2026 } as never;
const POLSKIE = /^(ekstraklasa|l1|l2|l3|zpn:|ppzpn:|pp:|superpuchar|mistrz|jubileusz|1111|11\.11)/;
const FAZY = ["eliminacje", "playoff", "ligowa", "pucharowa", "final"] as const;
let kluby = 0, zNaszywka = 0, bezOryg = 0; const kraje = new Set<string>();
for (const ke of klubyEuropejskie()) {
  const id = `euro:${ke.id}`; kluby++; kraje.add(ke.kraj);
  ok(krajKlubuZagranicznego(id) === ke.kraj, `${ke.nazwa}: kod ${krajKlubuZagranicznego(id)} ≠ ${ke.kraj}`);
  const l = LIGI_ZAGRANICZNE[ke.kraj];
  for (const mecz of [null, "Liga — 12. kolejka", { rodzaj: "baraz" as const, nazwa: "Baraż" }, "Puchar Polski — 1/8 finału", { rodzaj: "pucharZPN" as const }, { rodzaj: "superpuchar" as const }]) {
    const nm = naszywkaMeczu(s, mecz, id, { data: new Date("2026-11-11T12:00:00") });
    for (const n of nm.naszywki) ok(!POLSKIE.test(n.id) && n.miejsce !== "sliniak", `${ke.nazwa} ${JSON.stringify(mecz)}: polski znak ${n.id}`);
    ok(nm.rozgrywki.krajKlubu === ke.kraj && nm.rozgrywki.poziom === 1, `${ke.nazwa}: rozgrywki ${nm.rozgrywki.krajKlubu}/${nm.rozgrywki.poziom}`);
    const ligowy = nm.rozgrywki.rodzaj === "liga" || nm.rozgrywki.rodzaj === "baraz";
    if (ligowy && l?.plik) {
      const r = nm.naszywki.filter((n) => n.miejsce === "rekawPrawy");
      ok(r.length === 1 && r[0].id === `zagr:${ke.kraj}`, `${ke.nazwa}: naszywka ligi ${r.map((n) => n.id)}`);
      ok(!!r[0] && !!obrazEmblematu(r[0].emblemat), `${ke.nazwa}: brak obrazu naszywki ligi`);
      ok(naszywkiProjektu(nm).prawy.length === 1, `${ke.nazwa}: projekt bez naszywki`);
      if (mecz === null) zNaszywka++;
    } else {
      ok(!nm.naszywki.some((n) => n.id.startsWith("zagr:")), `${ke.nazwa} ${JSON.stringify(mecz)}: naszywka ligi bez oryginału / w pucharze`);
      ok(!!nm.brak, `${ke.nazwa} ${JSON.stringify(mecz)}: brak opisu braku`);
      if (mecz === null) bezOryg++;
    }
    ok(!nm.brak || !/https?:|źródł|Wikipedia/i.test(nm.brak), `${ke.nazwa}: źródło w tekście UI`);
    // napisy: numer z przodu tylko LaLiga / Ligue 1 w lidze
    ok(!!naszywkiProjektu(nm).numerPrzod === (ligowy && !!l?.numerPrzod), `${ke.nazwa} ${JSON.stringify(mecz)}: numer z przodu`);
  }
  for (const u of ["LM", "LE", "LK"] as const) for (const f of FAZY) {
    const nm = naszywkiDlaRozgrywek(s, rozgrywkiMeczu(s, { rodzaj: "uefa", uefa: u, fazaUefa: f }, id), id);
    ok(!nm.naszywki.some((n) => n.id.startsWith("zagr:") || POLSKIE.test(n.id)), `${ke.nazwa} ${u} ${f}: znak ligi krajowej w meczu UEFA`);
    ok(!naszywkiProjektu(nm).numerPrzod, `${ke.nazwa} ${u}: numer z przodu w UEFA`);
  }
  const sp = naszywkaMeczu(s, "Sparing", id);
  ok(!sp.naszywki.some((n) => n.miejsce === "rekawPrawy"), `${ke.nazwa}: sparing z naszywką`);
  if (/chelsea/i.test(ke.id)) ok(naszywkaMeczu(s, null, id).naszywki.some((n) => n.id === "klubowyMS"), "Chelsea: brak odznaki Klubowego Mistrza Świata w lidze");
}
console.log(`  ${kluby} klubów z ${kraje.size} federacji; liga z oryginalną naszywką: ${zNaszywka}, bez oryginału (bez naszywki): ${bezOryg}`);

console.log("== polskie");
const sp = { ligi: [{ nazwa: "Ekstraklasa", poziom: 1, kluby: ["leg"] }, { nazwa: "I liga", poziom: 2, kluby: ["gks"] }], kluby: { leg: { id: "leg", nazwa: "Legia Warszawa", poziom: 1 }, gks: { id: "gks", nazwa: "GKS Tychy", poziom: 2 }, "ENG-x": { id: "ENG-x", nazwa: "Polski klub o dziwnym id", poziom: 1 } }, sezon: 2026 } as never;
ok(naszywkaMeczu(sp, null, "leg").naszywki.some((n) => n.id === "ekstraklasa" || n.id === "mistrz"), "Legia: brak naszywki Ekstraklasy");
ok(naszywkaMeczu(sp, null, "gks").naszywki.some((n) => n.id === "l1"), "GKS: brak naszywki Betclic 1. Ligi");
ok(!naszywkaMeczu(sp, null, "ENG-x").rozgrywki.krajKlubu, "klub z s.kluby wzięty za zagraniczny");

console.log(`\n${testy} sprawdzeń, ${bledy} błędów`);
process.exit(bledy ? 1 : 0);
