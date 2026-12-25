// Tester opaski kapitana (sesja 7, G41): żadne rozgrywki w grze nie mają opaski sprzecznej z tabelą przepisów.
//   npx tsx scripts/opaska-kapitana/tester.ts [--sciezek N]
// 1. TABELA — PRZEPISY_OPASKI (kod) = docs/OPASKA_KAPITANA_PRZEPISY.md (kod kategorii, status, herb/znak).
// 2. KATALOG — każde rozgrywki: liga 1–9, baraż, STS PP, Superpuchar, PP ZPN, superpuchar ZPN, sparing, LM/LE/LK × każda faza,
//    reprezentacje × każdy rodzaj meczu (Polska i kadra zagraniczna), futsal i plaża (PZPN, UEFA, FIFA, BSWW), 11.11:
//    herb / znak rozgrywek / znak wodny dokładnie jak w tabeli; ZAKAZ nigdy nie trafia na opaskę.
// 3. ŚWIAT — wszystkie kluby świata gry × ich liga, STS PP, PP ZPN, UEFA el. i faza ligowa, sparing: opaska zgodna z tabelą, „C” ≥ 4,5:1,
//    opaska do rękawa (oba komplety) ≥ 3:1 (z krawędzią), znak rozgrywek ma źródło — naszywkę prawego rękawa (naszywkaMeczu).
// 4. AWANS — ten sam klub przed i po awansie: naszywka (a więc i znak na opasce) zmienia się sama, opaska dalej z herbem i znakiem.
import { readFileSync } from "node:fs";
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { naszywkaMeczu, rozgrywkiMeczu } from "../../src/engine/generatorNaszywek";
import type { FazaUefa, PucharUefa, ReprRodzaj, Rozgrywki } from "../../src/engine/generatorNaszywek/typy";
import { opaskaKapitana, opaskaZalobna, type Opaska } from "../../src/engine/generatorBrandinguLig/edycje";
import { PRZEPISY_OPASKI, regulaOpaski, type KategoriaOpaski } from "../../src/engine/generatorBrandinguLig/opaskaPrzepisy";
import { kontrast, napisNa, opaskaNaRekaw } from "../../src/engine/generatorNaszywek/rekawy";
import { barwyKlubu } from "../../src/data/barwy";
import type { StanGry } from "../../src/engine/types";

console.warn = () => {};
const argv = process.argv.slice(2);
const opt = (n: string, d: number) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? Number(argv[i + 1]) : d; };
let bledy = 0, testy = 0; const pierwsze: string[] = [];
const ok = (w: boolean, t: string) => { testy++; if (!w) { bledy++; if (pierwsze.length < 30) pierwsze.push(t); } };
const widziane = new Set<KategoriaOpaski>();

/** Opaska zgodna z tabelą? (dla 11.11 w rozgrywkach krajowych — biało-czerwona, bez herbu i znaku) */
function sprawdz(r: Rozgrywki, op: Opaska, opis: string, o: { niep?: boolean; dysc?: "futsal" | "plaza" } = {}) {
  const reg = regulaOpaski(r, o.dysc); widziane.add(reg.kategoria);
  ok(op.regula === reg.kategoria && op.status === reg.status, `${opis}: reguła ${op.regula}/${op.status} ≠ tabela ${reg.kategoria}/${reg.status}`);
  if (reg.herb === "brak") ok(!op.herb, `${opis}: herb na opasce, a tabela zabrania (${reg.kategoria})`);
  else if (!o.niep) ok(op.herb === reg.herb || !op.herb, `${opis}: herb ${op.herb} ≠ tabela ${reg.herb}`);
  if (!reg.znakRozgrywek) ok(!op.znakRozgrywek, `${opis}: znak rozgrywek na opasce, a tabela zabrania (${reg.kategoria})`);
  else if (!o.niep) ok(!!op.znakRozgrywek, `${opis}: brak znaku rozgrywek, a projekt go wymaga (${reg.kategoria})`);
  if (reg.herb !== "wodny") ok(!op.znak, `${opis}: znak wodny (monogram) w rozgrywkach, które zabraniają ozdób (${reg.kategoria})`);
  if (o.niep) ok(op.kolor === "#ffffff" && !op.herb && !op.znakRozgrywek, `${opis}: 11.11 — biało-czerwona bez znaków`);
  ok(kontrast(napisNa(op.kolor), op.kolor) >= 4.5, `${opis}: „C” kontrast < 4,5 na ${op.kolor}`);
  ok(!/polit|relig|hasło/i.test(op.opis.replace(/bez haseł/g, "")), `${opis}: opis opaski z hasłem`);
}

// ——— 1. tabela kod ↔ dokument ———
const DOK = readFileSync(new URL("../../docs/OPASKA_KAPITANA_PRZEPISY.md", import.meta.url), "utf8");
for (const [k, r] of Object.entries(PRZEPISY_OPASKI)) {
  const w = DOK.split("\n").find((l) => l.startsWith(`| \`${k}\` |`));
  ok(!!w, `dokument: brak wiersza ${k}`); if (!w) continue;
  const kol = w.split("|").map((x) => x.trim());
  ok(kol[6]?.startsWith(r.status), `dokument ${k}: status „${kol[6]}” ≠ kod ${r.status}`);
  ok((r.wylaczone.length > 0) === (kol[7] !== "—"), `dokument ${k}: kolumna ZAKAZ niezgodna z kodem (${r.wylaczone.length})`);
  ok(r.herb !== "wodny" || /herb wodny/.test(kol[5]), `dokument ${k}: kod — herb wodny, dokument nie`);
  ok(r.herb !== "ostry" || /herb ostry|godło.*ostre|\(ostry\)/.test(kol[5]) || /jak `kadraUefa`/.test(kol[5]), `dokument ${k}: kod — herb ostry, dokument nie`);
}
console.log(`1. tabela: ${Object.keys(PRZEPISY_OPASKI).length} kategorii w kodzie i w dokumencie`);

// ——— 2. katalog rozgrywek ———
const B: Rozgrywki = { rodzaj: "liga", nazwa: "x", poziom: 1, organizator: "PZPN", sezon: 2026 };
const D = { id: "lech", nazwa: "Lech Poznań" }, BAR: [string, string] = ["#003b8e", "#ffffff"];
const kat: [Rozgrywki, string, ("futsal" | "plaza")?][] = [];
for (let p = 1; p <= 9; p++) { kat.push([{ ...B, poziom: p }, `liga ${p}`]); kat.push([{ ...B, rodzaj: "baraz", poziom: p }, `baraż ${p}`]); }
for (const rodzaj of ["pucharPolski", "superpuchar", "pucharZPN", "superpucharZPN", "sparing"] as const) kat.push([{ ...B, rodzaj, poziom: 5 }, rodzaj]);
for (const u of ["LM", "LE", "LK"] as PucharUefa[]) for (const f of ["eliminacje", "playoff", "ligowa", "pucharowa", "final", "superpuchar"] as FazaUefa[]) kat.push([{ ...B, rodzaj: "uefa", uefa: u, fazaUefa: f, organizator: "UEFA" }, `${u} ${f}`]);
const REPR: ReprRodzaj[] = ["towarzyski", "ligaNarodow", "ligaNarodowFinaly", "eliminacjeME", "turniejME", "eliminacjeMS", "turniejMS", "turniej", "eliminacjeU21", "turniejU21", "eliminacjeU19", "turniejU19", "eliminacjeU17", "turniejU17", "msU20", "msU17", "kontynentalny", "eliminacjeKontynentalne", "olimpijski"];
for (const repr of REPR) kat.push([{ ...B, rodzaj: "reprezentacja", repr, organizator: /^(turniejMS|msU)/.test(repr) ? "FIFA" : "UEFA" }, `kadra ${repr}`]);
for (const d of ["futsal", "plaza"] as const) {
  kat.push([{ ...B, poziom: 5, nazwaLigi: `${d}:${d === "futsal" ? "fEkstra" : "pEkstra"}|2026|pl` }, `${d} PZPN (z nazwaLigi, jak futsalPlaza/umowy.naszywkiFP)`]);
  kat.push([{ ...B, poziom: 6, organizator: "UEFA", nazwa: d === "futsal" ? "UEFA Futsal Champions League" : "Euro Beach Soccer League" }, `${d} UEFA/BSWW`, d]);
  kat.push([{ ...B, poziom: 6, organizator: "FIFA", nazwa: "Puchar Świata FIFA" }, `${d} FIFA`, d]);
}
kat.push([{ ...B, poziom: 6, nazwa: "Euro Winners Cup", organizator: "ZPN" }, "plaża BSWW (nazwa)", "plaza"]);
let nKat = 0;
for (const [r, opis, dysc] of kat) {
  for (const druzyna of [D, { id: "kadra-ger", nazwa: "Niemcy", kraj: "GER" }, { id: "kadra-pol", nazwa: "Polska", kraj: "POL" }]) {
    if (druzyna.id !== "lech" && r.rodzaj !== "reprezentacja") continue;
    sprawdz(r, opaskaKapitana(r, { barwy: druzyna.id === "kadra-ger" ? ["#ffffff", "#111111"] : BAR, druzyna, dyscyplina: dysc }), `${opis} / ${druzyna.nazwa}`, { dysc }); nKat++;
    sprawdz(r, opaskaKapitana(r, { barwy: BAR, dyscyplina: dysc }), `${opis} / bez drużyny`, { dysc }); nKat++;
  }
  // 11.11 tylko w rozgrywkach krajowych (UEFA, kadry, FIFA/BSWW — bez wariantu niepodległościowego)
  const reg = regulaOpaski(r, dysc); const op = opaskaKapitana(r, { barwy: BAR, druzyna: D, dyscyplina: dysc, data: new Date(2026, 10, 11) });
  if (reg.status === "MODEL" && reg.herb === "wodny") sprawdz(r, op, `${opis} / 11.11`, { niep: true, dysc }); else sprawdz(r, op, `${opis} / 11.11 (bez wariantu)`, { dysc });
  nKat++;
}
ok(opaskaZalobna("pamięć kibica")?.kolor === "#111111", "opaska żałobna bez zmian (czarna)");
console.log(`2. katalog: ${kat.length} rozgrywek, ${nKat} opasek; kategorie: ${widziane.size}/${Object.keys(PRZEPISY_OPASKI).length}`);
ok(widziane.size === Object.keys(PRZEPISY_OPASKI).length, `kategorie bez pokrycia: ${Object.keys(PRZEPISY_OPASKI).filter((k) => !widziane.has(k as KategoriaOpaski)).join(", ")}`);

// ——— 3. świat gry ———
const sciezek = opt("sciezek", 3);
let nSw = 0, bezZnaku = 0, nKlubow = 0;
const swiaty: StanGry[] = [];
{ const s = nowaGra("Tester"); rozpocznijKariere(s, s.ligi[0].kluby[0]); swiaty.push(s); }
for (const sc of SCIEZKI.slice(0, sciezek)) { try { swiaty.push(nowaGra("Tester", sc)); } catch { /* ścieżka bez świata */ } }
for (const s of swiaty) for (const [id, k] of Object.entries(s.kluby)) {
  nKlubow++;
  const barwy = (k as { barwyWlasne?: [string, string] }).barwyWlasne ?? barwyKlubu(k.nazwa);
  for (const mecz of [undefined, "STS Puchar Polski — 1/16 finału", "Puchar Polski (ZPN) — 1. runda", "Liga Konferencji UEFA — 2. runda eliminacji", "Liga Mistrzów UEFA — Faza ligowa", "Sparing"]) {
    let nm, r: Rozgrywki; try { nm = naszywkaMeczu(s, mecz as never, id); r = rozgrywkiMeczu(s, mecz as never, id); } catch { continue; }
    const op = opaskaKapitana(r, { barwy, druzyna: { id, nazwa: k.nazwa } }); nSw++;
    sprawdz(r, op, `${k.nazwa} / ${mecz ?? "liga"}`);
    if (op.znakRozgrywek && !nm.naszywki.some((n) => n.miejsce === "rekawPrawy")) bezZnaku++;
    for (const rekaw of barwy) { const nr = opaskaNaRekaw({ ...op, znak: op.znak ?? (op.herb ? {} : undefined) }, rekaw);
      ok(nr.kontrast >= 3 || (nr.krawedz === true && (nr.kontrastKrawedzi ?? 0) >= 3), `${k.nazwa}: opaska ${nr.kolor} na rękawie ${rekaw} — kontrast ${nr.kontrast.toFixed(2)}`);
      ok(kontrast(nr.kolorNapisu, nr.kolor) >= 4.5, `${k.nazwa}: „C” ${nr.kolorNapisu} na ${nr.kolor} < 4,5`); }
  }
}
console.log(`3. świat: ${swiaty.length} światów, ${nKlubow} klubów, ${nSw} opasek; znak rozgrywek bez naszywki rękawa: ${bezZnaku} (mecze bez naszywki rękawa — sparing: na opasce samo „C”, 1:1 jak rękaw)`);

// ——— 4. awans: ta sama opaska, nowy znak ———
{ const s = swiaty[0]; const lg = s.ligi.find((l) => l.poziom === 4)!; const id = lg.kluby[0]; const k = s.kluby[id];
  const przed = naszywkaMeczu(s, undefined as never, id).klucz; const opP = opaskaKapitana(rozgrywkiMeczu(s, undefined as never, id), { druzyna: { id, nazwa: k.nazwa }, barwy: barwyKlubu(k.nazwa) });
  const l3 = s.ligi.find((l) => l.poziom === 3)!; lg.kluby = lg.kluby.filter((x) => x !== id); l3.kluby.push(id); const pz = k.poziom; k.poziom = 3;
  const po = naszywkaMeczu(s, undefined as never, id).klucz; const opA = opaskaKapitana(rozgrywkiMeczu(s, undefined as never, id), { druzyna: { id, nazwa: k.nazwa }, barwy: barwyKlubu(k.nazwa) });
  ok(przed !== po, `awans ${k.nazwa}: naszywka (znak na opasce) nie zmieniła się (${przed})`);
  ok(!!opP.znakRozgrywek && !!opA.znakRozgrywek && opP.herb === "wodny" && opA.herb === "wodny", `awans ${k.nazwa}: opaska bez herbu/znaku`);
  console.log(`4. awans: ${k.nazwa} — naszywka ${przed} → ${po}`);
  l3.kluby = l3.kluby.filter((x) => x !== id); lg.kluby.unshift(id); k.poziom = pz; }

for (const t of pierwsze) console.log(`  ✗ ${t}`);
console.log(`\n${testy} testów, ${bledy} błędów`);
process.exit(bledy ? 1 : 0);
