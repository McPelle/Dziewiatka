// Tester 2.0.0 — starzenie zawodnika z kreatora w karierze zawodnika: TEN SAM mechanizm co w karierze menedżera
// (engine/generatorStarzenia przez ui/three/twarzParametry.parametryTwarzy i engine/dna.profilWygladu). Zawodnik z kreatora
// (wygląd i geny z edytora) gra N sezonów dzień po dniu; po 0, 5, 10, 15, 20 sezonach zapis i wczytanie (rejestry czyszczone
// jak przy nowym uruchomieniu), kontrola: wiek, siwizna i Norwood niemalejące, ta sama twarz w tym samym wieku przed i po
// wczytaniu, brak przymusowej emerytury, realny spadek atrybutów po 33 l., weteran w niższych ligach.
// Wynik dla arkusza portretów: $KZ_TMP/starzenie_zawodnika.json (scripts/kariera-zawodnika/arkusz_starzenia.mjs).
//   npx tsx scripts/kariera-zawodnika/test_starzenie.ts [--sezony 20] [--start amator|akademiaU17] [--sciezka krakow-i] [--dataUr 15.03.2003]
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import fs from "node:fs"; import path from "node:path";
import { performance } from "node:perf_hooks";
import type { StanGry } from "../../src/engine/types";
import { swiatDlaKreatora, klubyStartowe, propozycjeTwarzy, stworzKariereZawodnika, dalejDzienZawodnika, mojZawodnik, kzStan, type TypStartu } from "../../src/engine/karieraZawodnika";
import { przygotujZTekstu } from "../../src/ui/zapis";
import { parametryTwarzy } from "../../src/ui/three/twarzParametry";
import { starzenieTwarzy } from "../../src/engine/generatorStarzenia";
import { ustawWygladOsoby } from "../../src/engine/wygladOsoby";
import { zakresUmiej } from "../../src/engine/zakresUmiej";
import { gotoweUstawienie, tylkoZmiany, wartosciBazowe } from "../../src/ui/zawodnik/wygladSchemat";

const argv = process.argv.slice(2);
const arg = (n: string, d: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : d; };
const SEZONY = Number(arg("sezony", "20"));
const START = arg("start", "akademiaU17") as TypStartu;
const SCIEZKA = arg("sciezka", "krakow-i");
const KONTROLE = new Set([0, 5, 10, 15, 20, 25, 30].filter((x) => x <= SEZONY));
const TMP = process.env.KZ_TMP || (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad") + "/kz200";
fs.mkdirSync(TMP, { recursive: true });

const bledy: string[] = [];
const ok = (w: boolean, opis: string) => { if (!w) { bledy.push(opis); console.log(`✗ ${opis}`); } else console.log(`✓ ${opis}`); };
const r6 = (x: unknown) => JSON.stringify(x, (_k, v) => (typeof v === "number" ? Math.round(v * 1e6) / 1e6 : v));

ustawZiarno(2027);
let s: StanGry = swiatDlaKreatora(SCIEZKA);
const kluby = klubyStartowe(s, START);
const kl = kluby[Math.floor(kluby.length / 2)];
const dna = propozycjeTwarzy(s, 1, "starzenie")[0];
const baza = wartosciBazowe(dna, 181);
const v = gotoweUstawienie("twarz", dna, baza, 11, 181);
Object.assign(v, { fryzura: 6, kolorWlosow: 3, zarost: 1, siwienieOd: 31, tempoSiwienia: 22, wzorSiwienia: 0, lysienie: 0.62, lysienieOd: 27, odCzubka: 0, zmarszczkiGeny: 1.15, tycieGeny: 0.7 });
const dataUr = arg("dataUr", START === "amator" ? `15.03.${s.sezon - 23}` : `15.03.${s.sezon - 15}`);
stworzKariereZawodnika(s, { imie: "Tomasz", nazwisko: "Starzejący", dataUr, pozS: "SO", noga: "prawa", wzrost: 181, start: START, klubId: kl.klubId, dna, wyglad: tylkoZmiany(v, baza) });
const id = kzStan(s).zawodnikId;
console.log(`Starzenie zawodnika z kreatora: ${SEZONY} sezonów, start ${START} (${kl.nazwa}), ${mojZawodnik(s).wiek} l., DNA ${dna}`);

type Wpis = { sezonGry: number; sezon: number; wiek: number; ovr: number; klub: string; poziom: number; siwizna: number; norwood: number; zmarszczki: number; slady: unknown; wyglad: unknown; dna: number; atr: Record<string, number> };
const wpisy: Wpis[] = [];
const twarz = (st: StanGry, wiek: number) => { const z = st.zawodnicy[id]; return parametryTwarzy({ dna: z.dna!, seed: z.imie + z.nazwisko, wiek, rola: wiek < 19 ? "junior" : "zawodnik" }); };

function kontrola(n: number) {
  const z = s.zawodnicy[id];
  const przed = twarz(s, z.wiek);
  // zapis → nowe uruchomienie (rejestry wyglądu puste) → wczytanie
  const t = JSON.stringify(s);
  ustawWygladOsoby(z.dna!, null);
  s = przygotujZTekstu(t);
  const z2 = s.zawodnicy[id];
  ok(!!z2 && z2.wiek === z.wiek && z2.dna === z.dna, `po ${n} sezonach: zapis i wczytanie — ten sam zawodnik (${z2?.wiek} l.)`);
  ok(r6(twarz(s, z2.wiek)) === r6(przed), `po ${n} sezonach: twarz po wczytaniu identyczna (wiek ${z2.wiek})`);
  const S = starzenieTwarzy(z2.dna!, z2.wiek, { plec: "M", rola: "zawodnik" });
  const k = s.kluby[s.mojKlub];
  wpisy.push({ sezonGry: n, sezon: s.sezon, wiek: z2.wiek, ovr: Math.round(z2.umiej * 10) / 10, klub: k.nazwa, poziom: k.poziom, siwizna: S.siwizna, norwood: S.norwood, zmarszczki: S.zmarszczkiOgolne, slady: z2.slady ?? null, wyglad: z2.wyglad, dna: z2.dna!, atr: { ...z2.atrybuty } as Record<string, number> });
  console.log(`   ${n} sez.: ${s.sezon}/${(s.sezon + 1) % 100} · ${z2.wiek} l. · OVR ${z2.umiej.toFixed(1)} · ${k.nazwa} (poziom ${k.poziom}) · siwizna ${(S.siwizna * 100).toFixed(0)}% · Norwood ${S.norwood.toFixed(1)} · zmarszczki ${S.zmarszczkiOgolne.toFixed(2)}${z2.slady ? ` · ślady ${JSON.stringify(z2.slady)}` : ""}`);
}

const t0 = performance.now();
kontrola(0);
for (let n = 1; n <= SEZONY; n++) {
  let dni = 0;
  for (;;) {
    const r = dalejDzienZawodnika(s); dni++;
    if (r.typ === "nowySezon") break;
    if (dni > 500) { ok(false, `sezon ${n}: brak przełomu po 500 dniach`); break; }
  }
  ok(!!s.zawodnicy[id] && !kzStan(s).koniec, `sezon ${n}: zawodnik gra dalej (${s.zawodnicy[id]?.wiek} l., ${dni} dni)`);
  { const kk = s.kluby[s.mojKlub]; ok(kk.zawodnicy.length >= 16, `sezon ${n}: kadra klubu zawodnika prowadzona jak w klubie AI (${kk.zawodnicy.length} zawodników)`); }
  if (KONTROLE.has(n)) kontrola(n);
}
const odt = kzStan(s).odtworzenia?.length ?? 0;
ok(odt === 0, `strażnik: ${odt} odtworzeń zawodnika (świat nie usuwał go na emeryturę)${odt ? ": " + kzStan(s).odtworzenia!.map((o) => `${o.data} ${o.powod}`).join("; ") : ""}`);
for (let i = 1; i < wpisy.length; i++) {
  const a = wpisy[i - 1], b = wpisy[i];
  ok(b.wiek - a.wiek === b.sezonGry - a.sezonGry, `wiek rośnie o 1 na sezon (${a.wiek} → ${b.wiek})`);
  ok(b.siwizna >= a.siwizna - 1e-9 && b.norwood >= a.norwood - 1e-9, `siwizna i Norwood niemalejące (${a.wiek}→${b.wiek} l.)`);
}
const szczyt = wpisy.reduce((m, w) => (w.ovr > m.ovr ? w : m), wpisy[0]);
const ost = wpisy[wpisy.length - 1];
// 2.0.0 (engine/spadekWiekowy): spadek stopniowy i względny — sprawny weteran gra w klasach A–C do 45–50 l.
{ // migawki co 5 sezonów — sprawdzamy każdą od 38. r.ż. (próg zależny od wieku)
  for (const x of wpisy.filter((q) => q.wiek >= 38)) { const wiek = x.wiek; ok(x.ovr >= zakresUmiej(11)[0] && x.ovr >= szczyt.ovr * (wiek <= 40 ? 0.7 : wiek <= 45 ? 0.55 : 0.45), `${wiek} l.: OVR ${x.ovr} — weteran grywalny w klasach A–C (szczyt ${szczyt.ovr}, min. klasy C ${zakresUmiej(11)[0]})`); }
  for (let i = 1; i < wpisy.length; i++) { const a = wpisy[i - 1], b = wpisy[i]; if (a.wiek >= 30 && b.sezonGry - a.sezonGry > 0) { const r = (a.ovr - b.ovr) / (b.sezonGry - a.sezonGry); ok(r <= Math.max(1.5, a.ovr * 0.09), `spadek stopniowy ${a.wiek}→${b.wiek} l.: ${r.toFixed(1)} OVR/rok`); } } }
if (ost.wiek >= 36) ok(ost.ovr < szczyt.ovr, `realny spadek atrybutów po szczycie (${szczyt.wiek} l.: ${szczyt.ovr} → ${ost.wiek} l.: ${ost.ovr})`);
fs.writeFileSync(path.join(TMP, `starzenie_zawodnika${START === "amator" ? "_weteran" : ""}.json`), JSON.stringify({ imie: "Tomasz", nazwisko: "Starzejący", wpisy }, null, 1));
console.log(`\nczas: ${((performance.now() - t0) / 1000).toFixed(0)} s`);
if (bledy.length) { console.log(`BŁĘDY: ${bledy.length}`); process.exit(1); }
console.log("OK — starzenie zawodnika z kreatora: ten sam generator, zapis i wczytanie po drodze, bez przymusowej emerytury");
