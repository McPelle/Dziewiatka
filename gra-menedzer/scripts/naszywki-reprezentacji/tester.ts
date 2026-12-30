// Tester naszywek reprezentacji (src/engine/naszywkiReprezentacji):
//   npx tsx scripts/naszywki-reprezentacji/tester.ts [--lata 4] [--dekady 4] [--bez-swiata] [--tlo]
// 1) MACIERZ: każda reprezentacja świata (217 federacji) × każda kategoria (A, U-23 … U-15, kobiety) × każda rozgrywka, w której
//    gra (katalog) → naszywka na prawym rękawie + obraz SVG (bez braków), kampanie na lewym, poprawne SVG.
// 2) EDYCJE: kilka dekad edycji (2026 → 2026+10·dekady) × wszystkie turnieje × kategorie → logo i naszywka z gospodarzami;
//    stabilność (ta sama edycja = ten sam bajt), dwa różne ziarna kariery → (zwykle) inni gospodarze przyszłych edycji.
// 3) GRA: nowa kariera, świat reprezentacji i kadry PZPN przez --lata → każdy rozegrany i zaplanowany mecz (obie drużyny).
// 4) --tlo: raster (cairosvg) każdego obrazu — przezroczyste rogi, brak prostokątnej plakietki (python3 tlo.py).
import { writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { KATALOG, KATEGORIE_WSZYSTKIE, rozgrywkiDla, obrazEdycji, gospodarzeR, obrazNaszywkiReprezentacji } from "../../src/engine/naszywkiReprezentacji";
import { naszywkaMeczu, reprZEdycji, reprZRodzajuR, type Naszywka } from "../../src/engine/generatorNaszywek";
import { KRAJE_SWIATA } from "../../src/engine/generatorSwiataReprezentacji/kraje";
import { CYKL } from "../../src/engine/gospodarzeTurniejow/turnieje";
import { decyzja, nowyCtx } from "../../src/engine/gospodarzeTurniejow/generator";
import type { KluczT } from "../../src/engine/gospodarzeTurniejow/typy";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { reprezentacjeDo, stanReprezentacji } from "../../src/engine/generatorReprezentacji";
import { stanSwiata, swiatDo, isoZNr, kodKraju } from "../../src/engine/generatorSwiataReprezentacji";
import { nrDnia } from "../../src/engine/extranet";

const argv = process.argv.slice(2);
const opt = (n: string, d: string) => { const i = argv.indexOf(`--${n}`); return i < 0 ? d : argv[i + 1]; };
const LATA = Number(opt("lata", "4")), DEKADY = Number(opt("dekady", "4"));
const SCR = (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad") + "/naszywki-reprezentacji";
console.warn = () => {};
const bledy: string[] = [], uwagi: string[] = [];
const blad = (t: string) => { if (bledy.length < 400) bledy.push(t); else if (bledy.length === 400) bledy.push("… (więcej błędów pominięto)"); };
const obrazy = new Map<string, string>(); // klucz → svg (do testu tła)

// stan minimalny (bez kariery): generator naszywek potrzebuje lig/klubów tylko dla klubów
const S0 = { ligi: [], kluby: {}, sezon: 2026, mojKlub: "x" } as never;
const BEZ_ODZNAKI = new Set(["fifa:tow", "uefa:elU21", "uefa:elU19", "uefa:elU17"]);
function sprawdzNaszywki(etyk: string, lista: Naszywka[], oczekKlucz?: string) {
  const prawy = lista.filter((n) => n.miejsce === "rekawPrawy");
  // #1162 C: towarzyski (poza FIFA Series) i eliminacje młodzieżowe UEFA — bez odznaki rozgrywek i bez kampanii (regulaminy)
  if (prawy.length === 0 && (oczekKlucz ? BEZ_ODZNAKI.has(oczekKlucz) : true)) { if (lista.some((n) => n.miejsce === "rekawLewy")) blad(`${etyk}: kampania na lewym rękawie bez odznaki rozgrywek`); return; }
  if (prawy.length !== 1) { blad(`${etyk}: prawy rękaw ma ${prawy.length} naszywek`); return; }
  for (const n of lista) {
    if (n.emblemat.typ === "odznaka" && n.emblemat.wzor === "gwiazdki") continue; // gwiazdki nad herbem — rysunek herbu
    const o = obrazNaszywkiReprezentacji(n.emblemat);
    if (!o) { blad(`${etyk}: brak obrazu „${n.nazwa}” (${JSON.stringify(n.emblemat).slice(0, 80)})`); continue; }
    if (!/^<svg [^>]*viewBox="0 0 [\d.]+ [\d.]+"/.test(o.svg) || !o.svg.endsWith("</svg>")) blad(`${etyk}: niepoprawne SVG ${n.id}`);
    if (/<rect[^>]*x="0"[^>]*y="0"[^>]*width="100%"|<rect width="\d+" height="\d+" fill=/.test(o.svg)) blad(`${etyk}: plakietka/tło w SVG ${n.id}`);
    obrazy.set(n.id + "|" + o.uri.slice(-14), o.svg);
  }
  const k = (prawy[0].emblemat as { klucz?: string }).klucz;
  if (oczekKlucz && k !== oczekKlucz && !(oczekKlucz === "uefa:ln" && k === "uefa:lnO") && !(oczekKlucz === "uefa:lnF" && k === "uefa:lnO")) blad(`${etyk}: naszywka ${k ?? "(bez klucza)"} zamiast ${oczekKlucz}`);
}

// ——— 1) macierz: reprezentacje × kategorie × rozgrywki ———
let komb = 0, kombOk = 0;
const naRozgrywke = new Map<string, number>();
for (const kraj of KRAJE_SWIATA) for (const kat of KATEGORIE_WSZYSTKIE) {
  for (const r of rozgrywkiDla(kat, kraj.konf)) {
    komb++; const b0 = bledy.length;
    const nm = naszywkaMeczu(S0, { rodzaj: "reprezentacja", repr: r.repr, skrot: r.skrot, konf: r.konf.includes("*") ? kraj.konf : kraj.konf, kat, kraj: kraj.kod, nazwa: r.nazwa }, "x", { data: new Date(2027, 2, 25) });
    sprawdzNaszywki(`${kraj.kod} ${kat} ${r.klucz}`, nm.naszywki, r.klucz);
    if (bledy.length === b0) { kombOk++; naRozgrywke.set(r.klucz, (naRozgrywke.get(r.klucz) ?? 0) + 1); }
  }
}
// futsal i plaża grają w osobnym świecie (engine/futsalPlaza) — ich edycje sprawdza scripts/pilki-edycji/tester.ts
const nieuzyte = KATALOG.filter((r) => !r.dysc && r.typ !== "kampania" && r.typ !== "wyroznienie" && r.klucz !== "uefa:lnO" && !naRozgrywke.has(r.klucz)).map((r) => r.klucz);
if (nieuzyte.length) blad(`rozgrywki katalogu bez żadnej reprezentacji: ${nieuzyte.join(", ")}`);
console.log(`1) Macierz: ${KRAJE_SWIATA.length} reprezentacji × ${KATEGORIE_WSZYSTKIE.length} kategorii → ${komb} par (reprezentacja, kategoria, rozgrywka); z kompletem naszywek: ${kombOk}; braków: ${komb - kombOk}`);

// ——— 2) edycje przez dekady ———
let edycji = 0, bezGosp = 0; const bezGospL: string[] = [];
const ROK_DO = 2026 + 10 * DEKADY;
for (const r of KATALOG.filter((x) => x.cykl)) {
  const def = CYKL[r.cykl as KluczT];
  for (let rok = 2026; rok <= ROK_DO; rok++) {
    if (def && !def.rok(rok)) continue;
    if (!def && rok % 2) continue; // Final Four LN — co dwa lata (gospodarz wybierany w trakcie gry)
    for (const kat of r.kat) {
      edycji++;
      const g = gospodarzeR(r, rok);
      if (!g.length && r.typ === "turniej") { bezGosp++; if (bezGospL.length < 12) bezGospL.push(`${r.klucz} ${rok}`); }
      for (const tryb of ["naszywka", "logo"] as const) {
        const a = obrazEdycji({ klucz: r.klucz, rok, gosp: g, kat }, tryb), b = obrazEdycji({ klucz: r.klucz, rok, gosp: [...g], kat }, tryb);
        if (!a) { blad(`edycja ${r.klucz} ${rok} ${kat}: brak ${tryb}`); continue; }
        // stabilność: drugi rysunek bez pamięci podręcznej (inny obiekt gospodarzy) i ponowne wyliczenie gospodarzy
        if (a.svg !== b?.svg || gospodarzeR(r, rok).join() !== g.join()) blad(`edycja ${r.klucz} ${rok}: niestabilna`);
        if (tryb === "logo" && rok >= 2032 && r.typ === "turniej" && g.length && !a.svg.includes(String(rok))) blad(`logo ${r.klucz} ${rok}: brak roku`);
        if (rok % 8 === 0 && kat === r.kat[0]) obrazy.set(`${tryb}|${r.klucz}|${rok}`, a.svg);
      }
    }
  }
}
// różne kariery → różni gospodarze przyszłych MŚ (rotacja z ziarna), te same dla prawdziwych edycji
const cA = nowyCtx("kariera-A"), cB = nowyCtx("kariera-B"); let rozne = 0, msLat = 0;
for (let rok = 2034; rok <= ROK_DO; rok += 4) { msLat++; const a = decyzja(cA, "ms", rok)?.kraje.join(), b = decyzja(cB, "ms", rok)?.kraje.join(); if (a !== b) rozne++; }
const prawdziwe = ["2026", "2030"].every((y) => decyzja(cA, "ms", +y)?.kraje.join() === decyzja(cB, "ms", +y)?.kraje.join());
if (!prawdziwe) blad("gospodarze prawdziwych MŚ zależą od ziarna kariery");
if (bezGosp) uwagi.push(`turnieje bez ustalonego gospodarza (logo bez motywu kraju — barwy organizatora): ${bezGosp}, np. ${bezGospL.join("; ")}`);
console.log(`2) Edycje ${2026}–${ROK_DO}: ${edycji} (rozgrywka × rok × kategoria) × 2 (naszywka, logo); różni gospodarze MŚ w dwóch karierach: ${rozne}/${msLat}; prawdziwe edycje stałe: ${prawdziwe ? "tak" : "NIE"}`);

// ——— 3) gra: świat reprezentacji i kadry PZPN ———
if (!argv.includes("--bez-swiata")) {
  const s = nowaGra("Tester naszywek"); rozpocznijKariere(s, s.ligi[0].kluby[3]);
  for (let r = 2026; r < 2026 + LATA; r++) for (const m of [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18]) { const d = new Date(r, m, 1); reprezentacjeDo(s, d); swiatDo(s, isoZNr(nrDnia(d))); }
  let mS = 0, mOk = 0; const rodzaje = new Map<string, number>();
  for (const e of Object.values(stanSwiata(s).edycje)) for (const m of e.mecze) for (const kraj of [m.a, m.b]) {
    if (!kraj) continue;
    mS++; const b0 = bledy.length; const x = reprZEdycji(e, m.f);
    const nm = naszywkaMeczu(s, { rodzaj: "reprezentacja", repr: x.repr, skrot: x.skrot, konf: x.konf, nazwa: `${e.nazwa} — ${m.f}`, kraj, kat: e.kat === "U23" ? "U21" : e.kat, rok: e.rok }, s.mojKlub, { data: new Date(m.d) });
    sprawdzNaszywki(`świat ${e.id} ${m.d} ${kraj}`, nm.naszywki);
    const k = (nm.naszywki.find((n) => n.miejsce === "rekawPrawy")?.emblemat as { klucz?: string })?.klucz ?? "?";
    if (k.startsWith("inne:")) uwagi.push(`rozgrywki spoza katalogu (odznaka zastępcza): ${e.id} „${e.skrot}”`);
    rodzaje.set(k, (rodzaje.get(k) ?? 0) + 1);
    if (bledy.length === b0) mOk++;
  }
  const st = stanReprezentacji(s); let mP = 0, mPOk = 0;
  for (const m of Object.values(st.mecze)) for (const kraj of [m.dom, m.gosc]) {
    mP++; const b0 = bledy.length; const roz = st.rozgrywki[m.roz];
    const nm = naszywkaMeczu(s, { rodzaj: "reprezentacja", repr: reprZRodzajuR(roz?.rodzaj ?? "TOW", m.faza, m.kat), kraj: kodKraju(kraj) ?? (kraj === "Polska" ? "POL" : undefined), kat: m.kat, nazwa: m.faza }, s.mojKlub, { data: new Date(m.data) });
    sprawdzNaszywki(`PZPN ${m.kat} ${roz?.rodzaj} ${m.data} ${kraj}`, nm.naszywki);
    const k = (nm.naszywki.find((n) => n.miejsce === "rekawPrawy")?.emblemat as { klucz?: string })?.klucz ?? "?";
    rodzaje.set(k, (rodzaje.get(k) ?? 0) + 1);
    if (bledy.length === b0) mPOk++;
  }
  console.log(`3) Gra (${LATA} lat): mecze świata × drużyny ${mOk}/${mS}, mecze kadr PZPN × drużyny ${mPOk}/${mP} z kompletem naszywek`);
  console.log(`   naszywki w meczach: ${[...rodzaje].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(", ")}`);
}

// ——— 4) tło ———
if (argv.includes("--tlo")) {
  const plik = join(SCR, "obrazy_tester.json"); writeFileSync(plik, JSON.stringify(Object.fromEntries(obrazy)));
  try { console.log(execFileSync("python3", ["-I", join(__dirname, "tlo.py"), plik], { encoding: "utf-8" }).trim()); }
  catch (e) { blad(`test tła: ${String((e as { stdout?: string }).stdout ?? e).slice(0, 2000)}`); }
}

for (const u of [...new Set(uwagi)].slice(0, 20)) console.log(`UWAGA: ${u}`);
console.log(bledy.length ? `\nBŁĘDY (${bledy.length}):\n${bledy.slice(0, 80).join("\n")}` : "\nBłędy: 0");
process.exit(bledy.length ? 1 : 0);
