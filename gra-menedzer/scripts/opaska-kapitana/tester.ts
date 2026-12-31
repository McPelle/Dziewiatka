// Tester opaski kapitana (sesja 7, G41): żadne rozgrywki w grze nie mają opaski sprzecznej z tabelą przepisów.
//   npx tsx scripts/opaska-kapitana/tester.ts [--sciezek N]
// 1. TABELA — PRZEPISY_OPASKI (kod) = docs/OPASKA_KAPITANA_PRZEPISY.md (kod kategorii, status, herb/znak).
// 2. KATALOG — każde rozgrywki: liga 1–9, baraż, STS PP, Superpuchar, PP ZPN, superpuchar ZPN, sparing, LM/LE/LK × każda faza,
//    reprezentacje × każdy rodzaj meczu (Polska i kadra zagraniczna), futsal i plaża (PZPN, UEFA, FIFA, BSWW), 11.11:
//    herb / znak rozgrywek / znak wodny dokładnie jak w tabeli; ZAKAZ nigdy nie trafia na opaskę.
// 3. ŚWIAT — wszystkie kluby świata gry × ich liga, STS PP, PP ZPN, UEFA el. i faza ligowa, sparing: opaska zgodna z tabelą, „C” ≥ 4,5:1,
//    opaska do rękawa (oba komplety) ≥ 3:1 (z krawędzią), znak rozgrywek ma źródło — naszywkę prawego rękawa (naszywkaMeczu).
// 4. AWANS — ten sam klub przed i po awansie: naszywka (a więc i znak na opasce) zmienia się sama, opaska dalej z herbem i znakiem.
// 5. WZÓR GRACZA (25.12): tło w OBU barwach drużyny — każdy klub × każdy komplet (rękaw z kompletu) × rozgrywki: 0 opasek
//    jednobarwnych tam, gdzie przepis pozwala na dwie barwy; 0 opasek z bielą/czernią spoza barw klubu; „C” ≥ 4,5:1 do obu barw tła
//    (albo do obwódki); opaska do rękawu ≥ 3:1 (albo krawędź). Kadry: każda federacja z danymi strojów × rodzaj meczu (A i młodzież)
//    — tło w 2 barwach narodowych (gdzie przepis pozwala), jednokolorowa z przepisu — w barwie narodowej (Polska nie biała).
// 6. ZNAK I GODŁO — Lech (mistrz) i Cracovia: znak na opasce = naszywka prawego rękawu (naszywkaMeczu); godło kadry = herbKadryUri().
// 8. KADRY JAK KLUBY (G53/G60) — jedenZnak.ts: 211 federacji × A/U-21/U-19/U-17 × rodzaj meczu + hala/plaża (A, U-19, kobiety).
// 7. JEDEN ZNAK (sesja 7, gracz 25.12) — jedenZnak.ts: 4 kariery (menedżer, własny klub, zawodnik, hala/plaża) + światy 5 województw:
//    plik znaku na opasce == plik naszywki na rękawie i jeden plik na rozgrywki (Ekstraklasa u 18 klubów, ligi ZPN, PP ZPN wg woj.).
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { naszywkaMeczu, rozgrywkiMeczu } from "../../src/engine/generatorNaszywek";
import type { FazaUefa, PucharUefa, ReprRodzaj, Rozgrywki } from "../../src/engine/generatorNaszywek/typy";
import { opaskaKapitana, opaskaZalobna, type Opaska } from "../../src/engine/generatorBrandinguLig/edycje";
import { PRZEPISY_OPASKI, regulaOpaski, type KategoriaOpaski } from "../../src/engine/generatorBrandinguLig/opaskaPrzepisy";
import { kontrast, napisNa, napisNaTle, opaskaNaRekaw, luminancja } from "../../src/engine/generatorNaszywek/rekawy";
import { barwyNarodowe } from "../../src/engine/generatorBrandinguLig/opaskaKlubowa";
import { STROJE_RYWALI } from "../../src/data/reprezentacje-zagraniczne/stroje";
import { kodKraju } from "../../src/engine/generatorSwiataReprezentacji/kraje";
import { KOMPLETY_2026, herbKadryUri } from "../../src/engine/generatorReprezentacji/stroje";
import { kity } from "../../src/ui/strojeDane";
import { kolorRekawa } from "../../src/engine/generatorUbioru";
import { barwyKlubu } from "../../src/data/barwy";
import type { StanGry } from "../../src/engine/types";

console.warn = () => {};
const argv = process.argv.slice(2);
const opt = (n: string, d: number) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? Number(argv[i + 1]) : d; };
let bledy = 0, testy = 0; const pierwsze: string[] = [];
const ok = (w: boolean, t: string) => { testy++; if (!w) { bledy++; if (pierwsze.length < 30) pierwsze.push(t); } };
const widziane = new Set<KategoriaOpaski>();

/** Opaska zgodna z tabelą? (dla 11.11 w rozgrywkach krajowych — biało-czerwona, bez herbu i znaku) */
/** Kategorie, w których przepis nie każe opaski jednokolorowej / opaski organizatora — tło w obu barwach drużyny (wzór gracza). */
const DWIE = new Set<KategoriaOpaski>((Object.keys(PRZEPISY_OPASKI) as KategoriaOpaski[]).filter((k) => !PRZEPISY_OPASKI[k].odOrganizatora && k !== "plazaBsww"));
function sprawdz(r: Rozgrywki, op: Opaska, opis: string, o: { niep?: boolean; dysc?: "futsal" | "plaza"; barwy?: [string, string] } = {}) {
  const reg = regulaOpaski(r, o.dysc); widziane.add(reg.kategoria);
  ok(op.regula === reg.kategoria && op.status === reg.status, `${opis}: reguła ${op.regula}/${op.status} ≠ tabela ${reg.kategoria}/${reg.status}`);
  if (reg.herb === "brak") ok(!op.herb, `${opis}: herb na opasce, a tabela zabrania (${reg.kategoria})`);
  else if (!o.niep) ok(op.herb === reg.herb || !op.herb, `${opis}: herb ${op.herb} ≠ tabela ${reg.herb}`);
  if (!reg.znakRozgrywek) ok(!op.znakRozgrywek, `${opis}: znak rozgrywek na opasce, a tabela zabrania (${reg.kategoria})`);
  else if (!o.niep) ok(!!op.znakRozgrywek, `${opis}: brak znaku rozgrywek, a projekt go wymaga (${reg.kategoria})`);
  if (reg.herb !== "wodny") ok(!op.znak, `${opis}: znak wodny (monogram) w rozgrywkach, które zabraniają ozdób (${reg.kategoria})`);
  if (o.niep) ok(op.kolor === "#ffffff" && !op.herb && !op.znakRozgrywek, `${opis}: 11.11 — biało-czerwona bez znaków`);
  { const n = op.tlo ? napisNaTle(op.tlo[0], op.tlo[1]) : { kolor: napisNa(op.kolor) } as { kolor: string; obwodka?: string };
    ok(n.obwodka ? kontrast(n.kolor, n.obwodka) >= 4.5 : kontrast(n.kolor, op.kolor) >= 4.5 && (!op.tlo || op.tlo.every((b) => kontrast(n.kolor, b) >= 4.5)), `${opis}: „C” kontrast < 4,5 na ${op.tlo?.join("/") ?? op.kolor}`); }
  if (DWIE.has(reg.kategoria) && !o.niep && o.barwy && o.barwy[0].toLowerCase() !== o.barwy[1].toLowerCase()) ok(!!op.tlo && op.tlo.length === 2 && op.tlo.every((b) => o.barwy!.map((x) => x.toLowerCase()).includes(b.toLowerCase())), `${opis}: tło nie w obu barwach drużyny (${op.tlo?.join("/") ?? op.kolor})`);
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
    const bd: [string, string] = druzyna.id === "kadra-ger" ? ["#ffffff", "#111111"] : druzyna.id === "kadra-pol" ? ["#ffffff", "#d7112b"] : BAR;
    sprawdz(r, opaskaKapitana(r, { barwy: bd, druzyna, dyscyplina: dysc }), `${opis} / ${druzyna.nazwa}`, { dysc, barwy: bd }); nKat++;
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
    sprawdz(r, op, `${k.nazwa} / ${mecz ?? "liga"}`, { barwy });
    if (op.znakRozgrywek && !nm.naszywki.some((n) => n.miejsce === "rekawPrawy")) bezZnaku++;
    for (const rekaw of barwy) { const nr = opaskaNaRekaw({ ...op, znak: op.znak ?? (op.herb ? {} : undefined) }, rekaw);
      ok(nr.kontrast >= 3 || (nr.krawedz === true && (nr.kontrastKrawedzi ?? 0) >= 3), `${k.nazwa}: opaska ${nr.kolor} na rękawie ${rekaw} — kontrast ${nr.kontrast.toFixed(2)}`);
      ok(nr.obwodkaNapisu ? kontrast(nr.kolorNapisu, nr.obwodkaNapisu) >= 4.5 : [nr.kolor, nr.kolor2].every((x) => !x || kontrast(nr.kolorNapisu, x) >= 4.5), `${k.nazwa}: „C” ${nr.kolorNapisu} na ${nr.kolor}/${nr.kolor2 ?? "—"} < 4,5`); }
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

// ——— 5. wzór gracza: tło w obu barwach drużyny (każdy komplet, rękaw z kompletu) ———
{ const bw = (h: string) => luminancja(h) > 0.85 || luminancja(h) < 0.012; const w = (b: string[], k: string) => b.some((x) => kontrast(x, k) < 1.15);
  let n = 0, jedno = 0, spoza = 0, slabe = 0, klJedno = new Set<string>(), klSpoza = new Set<string>(), nK = 0; const zle: string[] = [];
  const ocen = (nazwa: string, barwy: [string, string], op: Opaska, rekaw: string, kat: KategoriaOpaski) => {
    const nr = opaskaNaRekaw({ ...op, znak: op.znak ?? (op.herb ? {} : undefined) }, rekaw); n++;
    const dwie = barwy[0].toLowerCase() !== barwy[1].toLowerCase();
    if (DWIE.has(kat) && dwie && !nr.kolor2) { jedno++; klJedno.add(nazwa); if (zle.length < 8) zle.push(`${nazwa}: jednobarwna ${nr.kolor} (${kat})`); }
    for (const k of [nr.kolor, nr.kolor2].filter((x): x is string => !!x)) if (bw(k) && !w(barwy, k)) { spoza++; klSpoza.add(nazwa); if (zle.length < 8) zle.push(`${nazwa}: ${k} spoza barw ${barwy.join("/")} na rękawie ${rekaw} (${kat})`); }
    const tla = [nr.kolor, ...(nr.kolor2 ? [nr.kolor2] : [])];
    const cOk = nr.obwodkaNapisu ? kontrast(nr.kolorNapisu, nr.obwodkaNapisu) >= 4.5 : tla.every((b) => kontrast(nr.kolorNapisu, b) >= 4.5);
    const rOk = nr.kontrast >= 3 || (!!nr.krawedz && (nr.kontrastKrawedzi ?? 0) >= 3);
    if (!cOk || !rOk) { slabe++; if (zle.length < 8) zle.push(`${nazwa}: „C” ${cOk ? "ok" : "< 4,5"}, rękaw ${nr.kontrast.toFixed(2)} (${kat})`); }
  };
  for (const s of swiaty) for (const [id, k] of Object.entries(s.kluby)) {
    const barwy = (k as { barwyWlasne?: [string, string] }).barwyWlasne ?? barwyKlubu(k.nazwa); nK++;
    for (const kit of kity(k as never).pole) for (const mecz of [undefined, "STS Puchar Polski — 1/16 finału", "Liga Konferencji UEFA — 2. runda eliminacji", "Liga Mistrzów UEFA — Faza ligowa"]) {
      let r: Rozgrywki; try { r = rozgrywkiMeczu(s, mecz as never, id); } catch { continue; }
      const op = opaskaKapitana(r, { barwy, druzyna: { id, nazwa: k.nazwa } });
      ocen(k.nazwa, barwy, op, kolorRekawa({ koszulka: kit.baza, dodatek: kit.dodatek, wzor: kit.wzor, spodenki: kit.baza, getry: kit.baza, rekaw: kit.wyglad?.rekawy?.kolor } as never), op.regula!);
    }
  }
  console.log(`5. kluby: ${nK} klubów, ${n} opasek (każdy komplet × liga, STS PP, UEFA el. i faza ligowa): jednobarwne tam, gdzie wolno dwie barwy — ${klJedno.size} klubów (${jedno} opasek); biel/czerń spoza barw — ${klSpoza.size} klubów (${spoza}); kontrast poniżej progu — ${slabe}`);
  ok(jedno === 0 && spoza === 0 && slabe === 0, `wzór gracza (kluby): ${zle.join("; ")}`);
  // kadry: każda federacja z danymi strojów (A) × rodzaj meczu, w tym młodzież (te same barwy narodowe)
  const kraje = ["POL", ...Object.keys(STROJE_RYWALI).map((n) => kodKraju(n)).filter((x): x is string => !!x)];
  const rodzaje: ReprRodzaj[] = ["towarzyski", "eliminacjeMS", "ligaNarodow", "turniejMS", "eliminacjeME", "eliminacjeU21", "turniejU19", "msU20"];
  let nKr = 0; const zleK: string[] = []; const n0 = n, j0 = jedno, s0 = spoza, w0 = slabe; zle.length = 0;
  for (const kod of [...new Set(kraje)]) { const b = barwyNarodowe(kod); if (!b) continue; nKr++;
    const rekawy = kod === "POL" ? KOMPLETY_2026.filter((x) => !x.bramkarz).map((x) => x.baza) : (STROJE_RYWALI[Object.keys(STROJE_RYWALI).find((n) => kodKraju(n) === kod)!]?.A ?? []).map((x) => x.koszulka);
    for (const repr of rodzaje) { const r: Rozgrywki = { ...B, rodzaj: "reprezentacja", repr, kraj: kod, organizator: /^(turniejMS|msU)/.test(repr) ? "FIFA" : "UEFA", poziom: 0 };
      const op = opaskaKapitana(r, { barwy: b, druzyna: { id: `kadra:${kod}`, nazwa: kod, kraj: kod } });
      if (kod === "POL" && op.regula === "kadraFifaFinal") ok(op.kolor.toLowerCase() !== "#ffffff", `Polska ${repr}: opaska jednokolorowa biała zamiast barwy narodowej`);
      if (op.regula && DWIE.has(op.regula) && b[0].toLowerCase() !== b[1].toLowerCase() && !op.tlo) zleK.push(`${kod} ${repr}: bez dwóch barw narodowych`);
      ok(op.regula === "kadraFifaFinal" || op.herb === "ostry", `${kod} ${repr}: bez herbu związku (ostry)`);
      for (const rk of rekawy) ocen(`${kod} ${repr}`, b, op, rk, op.regula!); } }
  console.log(`   kadry: ${nKr} federacji × ${rodzaje.length} rodzajów meczu (A i młodzież), ${n - n0} opasek: jednobarwne tam, gdzie wolno dwie barwy — ${jedno - j0}; biel/czerń spoza barw — ${spoza - s0}; kontrast poniżej progu — ${slabe - w0}`);
  ok(!zleK.length && jedno === j0 && spoza === s0 && slabe === w0, `wzór gracza (kadry): ${[...zleK, ...zle].slice(0, 8).join("; ")}`);
  ok(barwyNarodowe("POL")?.map((x) => x.toLowerCase()).join("/") === "#ffffff/#d7112b", `Polska: barwy narodowe ${barwyNarodowe("POL")?.join("/")} ≠ biel/czerwień kompletu domowego`);
}
// ——— 6. znak rozgrywek = naszywka prawego rękawu; godło kadry = koszulka ———
{ const s = swiaty[0]; const po = (n: string) => Object.keys(s.kluby).find((id) => s.kluby[id].nazwa === n)!;
  const nL = naszywkaMeczu(s, undefined as never, po("Lech Poznań")).naszywki.find((x) => x.miejsce === "rekawPrawy"), nC = naszywkaMeczu(s, undefined as never, po("Cracovia")).naszywki.find((x) => x.miejsce === "rekawPrawy");
  console.log(`6. Lech: ${nL?.id} („${nL?.nazwa}”) · Cracovia: ${nC?.id} („${nC?.nazwa}”) — znak na opasce = projekt.prawy[0] (naszywkiObraz.znakiOpaski; sprawdza też arkusz)`);
  ok(!!nL && !!nC, "Lech i Cracovia mają naszywkę prawego rękawu");
  ok(nL?.id === nC?.id && JSON.stringify(nL?.emblemat) === JSON.stringify(nC?.emblemat), `Lech (mistrz) i Cracovia — różne naszywki Ekstraklasy: ${nL?.id} / ${nC?.id} (jedne rozgrywki = jeden znak; smaczki.NASZYWKA_MISTRZA_NA_REKAWIE)`);
  const NO = readFileSync(new URL("../../src/ui/naszywkiObraz.ts", import.meta.url), "utf8");
  ok(/const n = kap\.znakRozgrywek \? projekt\.prawy\[0\]/.test(NO), "znak rozgrywek opaski = projekt.prawy[0] (ta sama naszywka co rękaw)");
  ok(/if \(\/\^\(POL\|polska\)\$\/i\.test\(kod\)\) return herbKadryUri\(\);/.test(NO) && /kadra \? herbKadry\(r\.kraj!/.test(NO) && /^data:image\/(svg\+xml|png)/.test(herbKadryUri()) /* G60 (2.1.26): godło RP w PNG */, "godło na opasce kadry Polski = herbKadryUri() — ten sam obraz co na koszulce (StrojeKadry, NaszywkiMeczuR)"); }

// ——— 7. jeden znak na rozgrywki: opaska = naszywka rękawu 1:1, u wszystkich drużyn tych samych rozgrywek ten sam plik ———
// (osobny proces: moduły UI — naszywkiObraz — potrzebują atrapy react-native i zaślepek środowiska testów karier)
{
  const w = spawnSync("npx", ["tsx", path.join(__dirname, "jedenZnak.ts")], { encoding: "utf8", maxBuffer: 1 << 26 });
  const out = (w.stdout ?? "").trim(); console.log(out.split("\n").filter((l) => !/^\d+ błędów$/.test(l)).join("\n"));
  ok(w.status === 0, `7. jeden znak na rozgrywki / opaska = naszywka rękawu: kod ${w.status} (${out.split("\n").find((l) => l.includes("✗"))?.trim() ?? (w.stderr ?? "").slice(0, 200)})`); }

{ const w = spawnSync("npx", ["tsx", path.join(__dirname, "tester220.ts")], { encoding: "utf8", maxBuffer: 1 << 26 }); console.log((w.stdout ?? "").trim());
  ok(w.status === 0, `9. 2.2.0 (barwy kompletu, wykończenie, herb z kreatora, proporcje, przekazanie): kod ${w.status} ${(w.stderr ?? "").slice(0, 200)}`); }
{ const w = spawnSync("npx", ["tsx", path.join(__dirname, "wszystkieKluby.ts")], { encoding: "utf8", maxBuffer: 1 << 26 }); console.log((w.stdout ?? "").trim());
  ok(w.status === 0, `10. opaska każdego klubu (16 województw, rezerwy, juniorzy, kreator, nowe kluby, bez herbu, hala, plaża): kod ${w.status} ${(w.stderr ?? "").slice(0, 200)}`); }
for (const t of pierwsze) console.log(`  ✗ ${t}`);
console.log(`\n${testy} testów, ${bledy} błędów`);
process.exit(bledy ? 1 : 0);
