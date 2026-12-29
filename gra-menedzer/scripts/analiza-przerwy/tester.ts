// P48 (audyt listy 150): analiza w przerwie meczu — strefy strat piłki i xG obu drużyn (strefy, okresy) i osobista analiza
// zawodnika (kariera zawodnika; menedżer „śledź zawodnika”). Sprawdza: spójność z liczbami meczu (suma xG stref i okresów =
// m.staty.xg do przerwy, straty = zdarzenia toru piłki i przechwyty rywala w statystykach zawodników, osobiste liczby =
// statystykiMeczu), obie kariery (menedżer, zawodnik), determinizm (ten sam świat i ziarno → ta sama analiza), ten sam
// generator po meczu (realizmMeczu/analizaMeczu) i podłączenie w UI (ekran przerwy, analiza po meczu).
//   npx tsx scripts/analiza-przerwy/tester.ts
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { StanGry } from "../../src/engine/types";
import { swiatDlaKreatora, klubyStartowe, stworzKariereZawodnika, dalejDzienZawodnika, mojZawodnik, meczNaZywoDnia } from "../../src/engine/karieraZawodnika";
import { krokMinuty, decyzjaAuto, rozpocznijMeczNaZywo, sledzZawodnika, przerwa, paraMojegoMeczu, dograjDoKonca, type MeczLive } from "../../src/engine/meczNaZywo";
import { analizyPrzerwy, analizaStref, OKRESY_MECZU } from "../../src/engine/analizaPrzerwy";
import { PZ, statyZawodnikaWMeczu, STREFY_STRZALU } from "../../src/engine/statystykiMeczu";
import { analizaMeczu } from "../../src/engine/realizmMeczu";
import { nowaGra } from "../../src/engine/swiat";
import { autoSklad } from "../../src/engine/mecz";
import { SCIEZKI } from "../../src/data/sciezki";

let bledy = 0, testy = 0;
function ok(w: boolean, opis: string) { testy++; if (w) console.log(`  ✓ ${opis}`); else { bledy++; console.log(`  ✗ ${opis}`); } }
const czytaj = (p: string) => readFileSync(resolve(__dirname, "../..", p), "utf8");
const suma = (a: number[]) => a.reduce((x, y) => x + y, 0);
const blisko = (a: number, b: number, tol = 0.015) => Math.abs(a - b) <= tol;

function swiatMenedzera(z: number): StanGry {
  ustawZiarno(z); const s = nowaGra("Przerwa", SCIEZKI.find((x) => x.id === "krakow-i")!);
  if (!s.kluby[s.mojKlub]) s.mojKlub = s.ligi[0].kluby[0];
  if (!s.taktyka.sklad.length) s.taktyka.sklad = autoSklad(s, s.mojKlub, s.taktyka.formacja ?? "4-4-2");
  return s;
}
function swiatZawodnika(z: number): StanGry {
  ustawZiarno(z); const s = swiatDlaKreatora("krakow-i"); const kl = klubyStartowe(s, "amator");
  stworzKariereZawodnika(s, { imie: "Adam", nazwisko: "Kowal", dataUr: `01.03.${s.sezon - 23}`, pozS: "NAP" as never, noga: "prawa", wzrost: 180, start: "amator", klubId: kl[0].klubId } as never);
  for (let d = 0; d < 60; d++) { const md = meczNaZywoDnia(s); if (md && !md.puchar && mojZawodnik(s).kontuzja <= 0) break; dalejDzienZawodnika(s); }
  const id = mojZawodnik(s).id;
  if (!s.taktyka.sklad.includes(id)) { const i = s.taktyka.sklad.findIndex((x) => s.zawodnicy[x]?.poz === s.zawodnicy[id].poz && x !== id); if (i >= 0) s.taktyka.sklad[i] = id; }
  return s;
}
/** Mecz do przerwy (kariera zawodnika: oczy zawodnika i decyzje AI, jak w UI po AUTO). */
function doPrzerwy(s: StanGry, kz: boolean, z: number): MeczLive {
  let m: MeczLive;
  if (kz) { const md = meczNaZywoDnia(s)!; ustawZiarno(z + 7); m = rozpocznijMeczNaZywo(s, md.para[0], md.para[1]); sledzZawodnika(m, mojZawodnik(s).id, "zawodnik", true); }
  else { const p = paraMojegoMeczu(s)!; ustawZiarno(z + 7); m = rozpocznijMeczNaZywo(s, p[0], p[1]); }
  let n = 0; while (!m.koniec && !przerwa(m) && n++ < 200) { krokMinuty(s, m); if (m.oczy?.moment) decyzjaAuto(m); }
  return m;
}

function spojnosc(tag: string, s: StanGry, m: MeczLive) {
  ok(przerwa(m), `${tag}: mecz zatrzymany na przerwie (${m.gd}:${m.gg}, xG ${m.staty.xg.map((x) => x.toFixed(2)).join(":")})`);
  const a = analizyPrzerwy(s, m), st = a.strefy;
  for (const sd of [0, 1] as const) {
    const xgMeczu = m.staty.xg[sd];
    ok(blisko(st.sumaXg[sd], xgMeczu, 0.006), `${tag}: suma xG ${sd ? "gości" : "gospodarzy"} w analizie ${st.sumaXg[sd]} = xG meczu do przerwy ${xgMeczu.toFixed(3)}`);
    ok(blisko(suma(st.xg[sd]), xgMeczu) && blisko(suma(st.xgOkresy[sd]), xgMeczu), `${tag}: xG wg stref strzału (${st.xg[sd].join("/")}) i wg okresów (${st.xgOkresy[sd].slice(0, 3).join("/")}) sumują się do xG meczu`);
    ok(suma(st.xgOkresy[sd].slice(3)) === 0 && suma(st.stratyOkresy[sd].slice(3)) === 0, `${tag}: do przerwy nic w okresach 2. połowy`);
    const zd = (m.stP?.straty ?? []).filter((x) => x.sd === sd);
    ok(st.sumaStrat[sd] === zd.length && suma(st.straty[sd]) === zd.length && suma(st.stratyOkresy[sd]) === zd.length, `${tag}: straty ${sd ? "gości" : "gospodarzy"} ${st.sumaStrat[sd]} = zdarzenia toru piłki (tercje ${st.straty[sd].join("/")})`);
    const druzyna = new Set(sd ? [...m.gosc.zagrali, ...m.gosc.naBoisku] : [...m.dom.zagrali, ...m.dom.naBoisku]);
    const rywal = new Set(sd ? [...m.dom.zagrali, ...m.dom.naBoisku] : [...m.gosc.zagrali, ...m.gosc.naBoisku]);
    ok(zd.every((x) => druzyna.has(x.kto) && rywal.has(x.przez)), `${tag}: każda strata — zawodnik drużyny, przejmuje rywal`);
    const przechwyty = [...rywal].reduce((acc, id) => acc + (m.stP?.zaw[id]?.[PZ.prz] ?? 0), 0);
    ok(zd.filter((x) => x.ziemia).length === przechwyty, `${tag}: straty po ziemi ${zd.filter((x) => x.ziemia).length} = przechwyty rywala w statystykach zawodników ${przechwyty}`);
  }
  ok(st.okresy.join(",") === "0,1,2", `${tag}: okresy 1. połowy (${st.okresy.map((o) => OKRESY_MECZU[o]).join(", ")})`);
  ok(m.staty.xg[0] + m.staty.xg[1] === 0 || suma(st.xg[0].slice(0, 3)) + suma(st.xg[1].slice(0, 3)) > 0, `${tag}: strefy strzału z mapy strzałów (${STREFY_STRZALU.join(" / ")})`);
  return a;
}

console.log("P48 — analiza w przerwie: strefy strat i xG, osobista analiza zawodnika");
const ZM = 4801, ZZ = 4802;
// ——— menedżer ———
const sM = swiatMenedzera(ZM); const mM = doPrzerwy(sM, false, ZM);
const aM = spojnosc("menedżer", sM, mM);
ok(!aM.osobista, "menedżer bez śledzenia zawodnika — bez sekcji osobistej");
{ const id = (mM.moja === "gosc" ? mM.gosc : mM.dom).naBoisku[5]; sledzZawodnika(mM, id, "menedzer", false); const o = analizyPrzerwy(sM, mM).osobista;
  ok(!!o && o.id === id && JSON.stringify(o.staty) === JSON.stringify(statyZawodnikaWMeczu(mM, id)), "menedżer „śledź zawodnika” — ta sama analiza osobista"); sledzZawodnika(mM, null); }
// ——— kariera zawodnika ———
const sZ = swiatZawodnika(ZZ); const mZ = doPrzerwy(sZ, true, ZZ);
const aZ = spojnosc("zawodnik", sZ, mZ);
const id = mojZawodnik(sZ).id, o = aZ.osobista;
ok(!!o && o.id === id, "kariera zawodnika: osobista analiza mojego zawodnika");
if (o) {
  ok(JSON.stringify(o.staty) === JSON.stringify(statyZawodnikaWMeczu(mZ, id)), `osobiste podania ${o.staty.podaniaCelne}/${o.staty.podania}, strzały ${o.staty.strzaly}, xG ${o.staty.xg} = statystyki zawodnika w meczu`);
  ok(o.straty === (mZ.stP?.straty ?? []).filter((x) => x.kto === id).length && suma(o.stratyTercje) === o.straty, `osobiste straty ${o.straty} = zdarzenia toru (tercje ${o.stratyTercje.join("/")})`);
  ok(o.nota === (mZ.oceny[id] != null ? Math.round(mZ.oceny[id] * 10) / 10 : undefined), `nota ${o.nota} = nota meczu`);
  ok(o.decyzje[1] === (mZ.oczy?.historia.length ?? 0) && o.uwagi.length === (mZ.oczy?.glosy ?? []).filter((g) => g.rodzaj === "lawka").length, `decyzje ${o.decyzje.join("/")} i uwagi trenera (${o.uwagi.length}) z oczu zawodnika`);
}
// ——— determinizm ———
{ const s2 = swiatMenedzera(ZM); const m2 = doPrzerwy(s2, false, ZM); ok(JSON.stringify(analizyPrzerwy(s2, m2).strefy) === JSON.stringify(aM.strefy), "determinizm: menedżer — ten sam świat i ziarno → te same strefy");
  const s3 = swiatZawodnika(ZZ); const m3 = doPrzerwy(s3, true, ZZ); const a3 = analizyPrzerwy(s3, m3);
  ok(JSON.stringify(a3.strefy) === JSON.stringify(aZ.strefy) && JSON.stringify(a3.osobista) === JSON.stringify(aZ.osobista), "determinizm: zawodnik — te same strefy i analiza osobista");
  ok(JSON.stringify(analizyPrzerwy(sZ, mZ)) === JSON.stringify(aZ), "analiza czysta: drugie wywołanie na tym samym meczu — to samo"); }
// ——— po meczu: ten sam generator ———
{ dograjDoKonca(sM, mM); const am = analizaMeczu(sM, mM); const st = analizaStref(mM);
  ok(JSON.stringify(am.strefy) === JSON.stringify(st), "analiza po meczu (realizmMeczu/analizaMeczu) — ten sam generator stref");
  ok(blisko(st.sumaXg[0], mM.staty.xg[0], 0.006) && blisko(st.sumaXg[1], mM.staty.xg[1], 0.006), `po meczu: suma xG ${st.sumaXg.join(":")} = xG meczu ${mM.staty.xg.map((x) => x.toFixed(2)).join(":")}`);
  ok(st.okresy.length >= 6 && suma(st.xgOkresy[0].slice(3)) + suma(st.xgOkresy[1].slice(3)) + suma(st.stratyOkresy[0].slice(3)) > 0, "po meczu: okresy 2. połowy wypełnione"); }
// ——— UI: ekran przerwy obu karier i analiza po meczu ———
{ const ap = czytaj("src/ui/mecz/AnalizaPrzerwy.tsx"), mz = czytaj("src/ui/MeczNaZywo.tsx"), am = czytaj("src/ui/realizm/AnalizaMeczu.tsx");
  ok(/<StrefyMeczu a=\{a\.strefy\}/.test(ap) && /a\.osobista \? <AnalizaOsobistaWidok/.test(ap), "ekran przerwy: sekcja stref i sekcja osobista");
  ok(/\{przerwa\(m\) \? <AnalizaPrzerwy s=\{s\} m=\{m\} decyduje=\{!trenerAI && !kz\}/.test(mz), "ekran przerwy wspólny dla obu karier (MeczNaZywo)");
  ok(/<StrefyMeczu a=\{a\.strefy\}/.test(am), "analiza po meczu: zakładka stref (ten sam widok)"); }

console.log(`\n${bledy ? `✗ BŁĘDY: ${bledy} z ${testy}` : `OK — ${testy} sprawdzeń`}`);
process.exit(bledy ? 1 : 0);
