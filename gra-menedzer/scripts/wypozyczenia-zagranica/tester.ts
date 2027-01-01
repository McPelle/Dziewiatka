// Wypożyczenia Z ZAGRANICY (FIFA RSTP art. 10) — kluby AI Ekstraklasy i I ligi biorą zawodników z klubów zagranicznych
// tym samym kodem co klub gracza (przepisyKadrowe/wypozyczenia: kandydat, warunki, limity, wykonanie, powrót, wykup).
// Sprawdza: AI bierze wypożyczenia w sezonie (tylko w oknie), przestrzega limitów FIFA (6 i 3 z jednym klubem; poza limitem wychowankowie klubu wypożyczającego do 21 lat)
// i kadry, zawodnik nie odchodzi w trakcie umowy (zakaz podwypożyczenia), po sezonie wraca za granicę albo zostaje wykupiony,
// rejestr transferów i kronika widzą ruch, gracz może sam szukać wypożyczenia, kariera zawodnika = ten sam kod, determinizm.
//   npx tsx scripts/wypozyczenia-zagranica/tester.ts
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import * as fs from "fs";
import * as path from "path";
import type { StanGry } from "../../src/engine/types";
import { nowaGra } from "../../src/engine/swiat";
import { nowySezon, rozpocznijKariere } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { SCIEZKI } from "../../src/data/sciezki";
import { wpisyTransferow } from "../../src/engine/rejestrTransferow";
import { przegladSwiata } from "../../src/engine/kronikaSwiata";
import { oknoSzczebla, oknoWDniu } from "../../src/engine/generatorRynku/okna";
import { przepisyKadry } from "../../src/engine/kadryLimity";
import { rng } from "../../src/engine/generatorWydarzen/los";
import { stanPK, stanPKJesli, wypozyczeniZZagr, type UmowaWypozyczenia } from "../../src/engine/przepisyKadrowe/stan";
import {
  blokadaZagr, zwolnionyZagr, koniecWypozyczenZZagr, licznikFIFA, ofertyZagr, przyjmijOferteZagr, szukajWypozyczeniaZagr, wypozyczenieZZagrAI, zagrDoKlubu,
} from "../../src/engine/przepisyKadrowe/wypozyczenia";
import { limitFIFA, LIMIT_FIFA_JEDEN_KLUB } from "../../src/engine/rynekTransferowy/przepisy";
import { dataGry, nrDnia } from "../../src/engine/extranet";
import { swiatDlaKreatora, klubyStartowe, stworzKariereZawodnika, dalejDzienZawodnika } from "../../src/engine/karieraZawodnika";

const bledy: string[] = [];
const ok = (w: boolean, opis: string) => { if (w) console.log(`✓ ${opis}`); else { bledy.push(opis); console.log(`✗ ${opis}`); } };
const cisza = <T,>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
const GRA = path.resolve(__dirname, "../..");
const SCIEZKA = "krakow-i";
const dzis = (s: StanGry) => nrDnia(dataGry(s));
const umowyZagr = (s: StanGry): UmowaWypozyczenia[] => (stanPKJesli(s)?.umowy ?? []).filter((u) => !!u.zagr);

/** Kariera menedżera w III lidze (klub gracza poza Ekstraklasą i I ligą — nie miesza się z klubami AI). */
function karieraMenedzera(ziarno: number): StanGry {
  ustawZiarno(ziarno);
  const s = nowaGra("Trener Testowy", SCIEZKI.find((x) => x.id === SCIEZKA)!);
  const kl = Object.values(s.kluby).find((k) => k.poziom === 4 && !k.rezerwaDla && !k.pozaPiramida)!;
  rozpocznijKariere(s, kl.id);
  s.taktyka.auto = true; s.taktyka.asystent = { zakres: "wszystko", tryb: "auto" };
  return s;
}

// ——— 1. Sezon kariery menedżera: AI bierze wypożyczenia z zagranicy, limity, brak odejść w trakcie umowy ———
console.log("1. Sezon kariery menedżera — kluby AI Ekstraklasy i I ligi");
const s = karieraMenedzera(2026);
const nowe: { u: UmowaWypozyczenia; poziom: number; okno: boolean; wiek: number; kadra: number; limitKadry: number; fifa: number; zJednego: number }[] = [];
const widziane = new Set<string>();
let odeszlyWTrakcie = 0, dni = 0;
// gracz sam szuka wypożyczenia z zagranicy (okno letnie na starcie kariery)
let zapytanie = "", przyjeta: string | null = "brak oferty", zawGracza: string | null = null;
for (let d = 0; d < 600 && !s.koniecSezonu; d++) {
  if (!zawGracza && przyjeta && d < 60) {
    zapytanie = szukajWypozyczeniaZagr(s);
    const o = ofertyZagr(s)[0];
    if (o) { przyjeta = przyjmijOferteZagr(s, o.id); if (!przyjeta) zawGracza = o.z; }
  }
  const przed = dataGry(s); cisza(() => dalejDzien(s)); dni++;
  for (const u of umowyZagr(s)) {
    const klucz = `${u.z}|${u.start}`;
    if (u.pl === s.mojKlub || widziane.has(klucz)) continue;
    widziane.add(klucz);
    const k = s.kluby[u.pl]; const z = s.zawodnicy[u.z];
    nowe.push({ u, poziom: k.poziom, okno: !!oknoWDniu(u.start === nrDnia(przed) ? przed : dataGry(s), k.poziom) /* dzień podpisania umowy: ostatni dzień okna też się liczy */, wiek: z?.wiek ?? 0, kadra: k.zawodnicy.length, limitKadry: przepisyKadry(s, k.poziom).limit,
      fifa: zagrDoKlubu(s, k.id), zJednego: zagrDoKlubu(s, k.id, u.wl) });
  }
  for (const u of umowyZagr(s)) if (!u.koniec && s.zawodnicy[u.z] && s.zawodnicy[u.z].klubId !== u.pl) odeszlyWTrakcie++;
}
const ai = nowe.length;
console.log(`   sezon ${s.sezon}: ${dni} dni, wypożyczeń z zagranicy do klubów AI: ${ai} (Ekstraklasa ${nowe.filter((x) => x.poziom === 1).length}, I liga ${nowe.filter((x) => x.poziom === 2).length})`);
ok(ai >= 4, `kluby AI biorą zawodników z zagranicy na wypożyczenie w sezonie (${ai} ≥ 4)`);
ok(nowe.every((x) => x.poziom <= 2), "tylko kluby Ekstraklasy i I ligi");
ok(nowe.every((x) => x.okno), "każde wypożyczenie zarejestrowane w oknie transferowym szczebla klubu");
ok(nowe.every((x) => x.wiek >= 18), "tylko pełnoletni (RSTP art. 19 — ruch międzynarodowy)");
ok(nowe.every((x) => x.fifa <= limitFIFA(s.sezon) && x.zJednego <= LIMIT_FIFA_JEDEN_KLUB), `limit FIFA: najwyżej ${limitFIFA(s.sezon)} wypożyczonych z zagranicy liczonych do limitu, z jednym klubem najwyżej ${LIMIT_FIFA_JEDEN_KLUB}`);
ok(nowe.every((x) => x.kadra <= x.limitKadry), "limit kadry szczebla (kadryLimity) po przyjęciu zachowany");
ok(odeszlyWTrakcie === 0, `w trakcie umowy zawodnik nie odchodzi z klubu wypożyczającego — bez sprzedaży i podwypożyczenia (${odeszlyWTrakcie})`);
const wpisy = wpisyTransferow(s).filter((w) => w.s === s.sezon && w.t === "wypozyczenie" && nowe.some((x) => x.u.z === w.z));
ok(wpisy.length === ai && wpisy.every((w) => /\(.+\)$/.test(w.od ?? "") && !!w.do), `rejestr transferów: każde wypożyczenie z zagranicy zapisane (${wpisy.length}/${ai}, „Klub (Kraj)” → klub AI)`);
const kron = przegladSwiata(s, s.sezon);
ok(kron.wypozyczeniaLato + kron.wypozyczeniaZima >= ai, `kronika żywego świata liczy te ruchy (wypożyczenia lato+zima: ${kron.wypozyczeniaLato + kron.wypozyczeniaZima})`);
ok(!!zawGracza, `gracz sam szuka wypożyczenia z zagranicy i je przyjmuje tą samą ścieżką (${zawGracza ? "przyjęte" : `${zapytanie} / ${przyjeta}`})`);
const ug = umowyZagr(s).find((u) => u.z === zawGracza);
ok(!!ug && ug.pl === s.mojKlub && !!ug.zagr, "umowa gracza w tym samym rejestrze wypożyczeń (klub zagraniczny jako właściciel)");

// ——— 2. Koniec sezonu: powrót za granicę albo wykup ———
console.log("\n2. Przełom sezonu — powrót za granicę albo wykup (opcja w umowie)");
const aktywneAI = umowyZagr(s).filter((u) => !u.koniec && u.pl !== s.mojKlub);
const dzienStartu = new Map(aktywneAI.map((u) => [u.z, u.start] as const));
const sezonPrzed = s.sezon;
const dzienKonca = dzis(s);
cisza(() => nowySezon(s));
const poAI = umowyZagr(s).filter((u) => dzienStartu.has(u.z) && dzienStartu.get(u.z) === u.start);
const powroty = poAI.filter((u) => u.koniec === "koniec"), wykupy = poAI.filter((u) => u.koniec === "wykup");
console.log(`   umów AI na koniec sezonu ${aktywneAI.length}: powroty ${powroty.length}, wykupy ${wykupy.length}`);
ok(aktywneAI.length > 0 && poAI.length === aktywneAI.length && poAI.every((u) => !!u.koniec), "wszystkie umowy wypożyczeń z zagranicy rozliczone z końcem sezonu");
ok(powroty.every((u) => !s.zawodnicy[u.z]), "po powrocie zawodnik opuszcza świat gry (wraca do klubu zagranicznego)");
const wpPow = wpisyTransferow(s).filter((w) => w.t === "powrot" && powroty.some((u) => u.z === w.z));
ok(wpPow.length === powroty.length, `rejestr: powrót za granicę zapisany (${wpPow.length}/${powroty.length})`);
// wykup = zwykły zawodnik klubu: zostaje z nową umową, chyba że potem (ten sam przełom sezonu) odszedł zwykłą drogą rynku
// (np. exodus spadkowicza, przebudowa kadry AI) — wtedy z wpisem w rejestrze po „kupno”
const poWykupie = (id: string) => { const t = wpisyTransferow(s).filter((w) => w.z === id).map((w) => w.t); const i = t.lastIndexOf("kupno"); return i >= 0 && t[i - 1] === "wypozyczenie" ? t.slice(i + 1) : null; };
ok(wykupy.every((u) => { const z = s.zawodnicy[u.z]; const dalej = poWykupie(u.z); return !!dalej && (dalej.length ? true : !!z && z.klubId === u.pl && z.kontraktDo >= s.sezon); }), `wykup: wpis „kupno” po wypożyczeniu, zawodnik zostaje z nową umową albo odchodzi już zwykłą drogą rynku (${wykupy.map((u) => [poWykupie(u.z)?.join("+") || "zostaje"]).join(", ")})`);
const czasy = aktywneAI.map((u) => dzienKonca - u.start);
console.log(`   czas trwania umów (dni): min ${Math.min(...czasy)}, max ${Math.max(...czasy)}`);
ok(czasy.every((d) => d > 0 && d <= 366), "czas trwania umowy najwyżej 1 rok (RSTP art. 10), koniec z końcem sezonu");
ok(s.sezon === sezonPrzed + 1 && !stanPK(s).umowy.some((u) => u.zagr && !u.koniec && u.sezon < s.sezon), "w nowym sezonie żadna umowa z poprzedniego nie jest aktywna");
ok(!!ug && !!ug.koniec && !s.zawodnicy[ug.z], "zawodnik wypożyczony przez gracza też wraca za granicę (gracz nie wykupił)");

// ——— 3. Limity FIFA wymuszone: klub na limicie bierze tylko zwolnionych (do 21 lat i wychowanek klubu wypożyczającego) ———
console.log("\n3. Limit FIFA wymuszony (każdy klub Ekstraklasy i I ligi ma już 6 wypożyczonych z zagranicy powyżej 21 lat)");
{
  const t = karieraMenedzera(77);
  for (let d = 0; d < 200 && !oknoSzczebla(t, 1); d++) cisza(() => dalejDzien(t)); // do okna letniego
  const st = stanPK(t);
  for (const k of Object.values(t.kluby).filter((x) => x.poziom <= 2)) {
    const starsi = k.zawodnicy.map((id) => t.zawodnicy[id]).filter((z) => z && z.wiek > 21).slice(0, limitFIFA(t.sezon));
    for (const [i, z] of starsi.entries()) st.umowy.push({ z: z.id, wl: `zagr:Test ${i}`, pl: k.id, sezon: t.sezon, start: dzis(t), minuty: 0, mecze0: 0, meczeOst: 0, ovr0: 0, raporty: 0, zagr: { klub: `Test ${i}`, kraj: "Czechy" } });
  }
  const przed = new Set(Object.keys(t.zawodnicy));
  const wzieci = [];
  for (let i = 0; i < 400; i++) { const z = wypozyczenieZZagrAI(t, rng(`limit|${i}`)); if (z) wzieci.push(z); }
  const zwol = (z: { id: string; wiek: number; wychowanek?: string }) => { const u = st.umowy.find((x) => x.z === z.id && x.zagr); return !!u && zwolnionyZagr(z, u.wl.slice(5)); };
  ok(wzieci.every(zwol), `na limicie FIFA klub AI bierze tylko zwolnionych (do 21 lat i wychowanek klubu wypożyczającego, RSTP art. 10): przyjętych ${wzieci.length}, niezwolnionych ${wzieci.filter((z) => !zwol(z)).length}`);
  const k1 = Object.values(t.kluby).find((x) => x.poziom === 1)!;
  ok(!!blokadaZagr(t, { wiek: 25, wychowanek: "Inny" }, "Inny", k1.id) && !!blokadaZagr(t, { wiek: 20 }, "Inny", k1.id) && !blokadaZagr(t, { wiek: 20, wychowanek: "Inny" }, "Inny", k1.id) && !!blokadaZagr(t, { wiek: 17, wychowanek: "Inny" }, "Inny", k1.id),
    "blokadaZagr dla klubu AI: 25-letni wychowanek i 20-latek spoza akademii — limit; 20-letni wychowanek klubu wypożyczającego — zwolniony; 17-latek — niepełnoletni");
  ok(licznikFIFA(t, k1.id).zagr === limitFIFA(t.sezon), "licznikFIFA liczy wypożyczenia międzynarodowe dowolnego klubu (nie tylko gracza)");
  const duchy = Object.keys(t.zawodnicy).filter((id) => !przed.has(id) && !t.zawodnicy[id].klubId);
  ok(duchy.length === 0, `odrzuceni kandydaci nie zostają w świecie gry (${duchy.length})`);
}

// ——— 4. Determinizm: ten sam świat, to samo ziarno → te same wypożyczenia ———
console.log("\n4. Determinizm");
{
  const przebieg = (ziarno: number) => { const t = karieraMenedzera(ziarno); for (let d = 0; d < 90; d++) cisza(() => dalejDzien(t)); return JSON.stringify([umowyZagr(t).map((u) => [u.z, u.pl, u.wl, u.start, u.wykup ?? 0, u.minMinut ?? 0]), wpisyTransferow(t).filter((w) => w.t === "wypozyczenie" && /\)$/.test(w.od ?? "")).map((w) => [w.n, w.od, w.do])]); };
  const a = przebieg(4040), b = przebieg(4040);
  ok(a === b && a.length > 20, `90 dni z ziarnem 4040 dwa razy → identyczne umowy i wpisy rejestru (${JSON.parse(a)[0].length} umów)`);
  const r1 = karieraMenedzera(5), r2 = karieraMenedzera(5);
  const x = [] as string[], y = [] as string[];
  for (let i = 0; i < 60; i++) { x.push(wypozyczenieZZagrAI(r1, rng(`det|${i}`))?.id ?? "-"); y.push(wypozyczenieZZagrAI(r2, rng(`det|${i}`))?.id ?? "-"); }
  ok(x.join() === y.join(), "wypozyczenieZZagrAI: to samo ziarno losu → te same decyzje");
}

// ——— 5. Kariera zawodnika = ten sam kod ———
console.log("\n5. Kariera zawodnika — klub postaci prowadzi trener AI tym samym kodem");
{
  ustawZiarno(4343);
  let zs = swiatDlaKreatora(SCIEZKA);
  // klub Ekstraklasy z najkrótszą kadrą (wolne miejsca na liście A), przy remisie najsłabszy — tam wypożyczenie jest wzmocnieniem
  const sr = (id: string) => { const k = zs.kluby[id]; return k.zawodnicy.reduce((a, x) => a + zs.zawodnicy[x].umiej, 0) / k.zawodnicy.length; };
  const kl = klubyStartowe(zs, "akademiaU19").filter((k) => k.poziom === 1).sort((a, b) => zs.kluby[a.klubId].zawodnicy.length - zs.kluby[b.klubId].zawodnicy.length || sr(a.klubId) - sr(b.klubId))[0];
  zs = cisza(() => stworzKariereZawodnika(zs, { imie: "Olek", nazwisko: "Zagraniczny", dataUr: `03.03.${zs.sezon - 18}`, pozS: "SP", noga: "prawa", wzrost: 180, start: "akademiaU19", klubId: kl.klubId }));
  for (let d = 0; d < 200 && !oknoSzczebla(zs, 1); d++) cisza(() => dalejDzienZawodnika(zs)); // do okna letniego (dzień kariery zawodnika)
  const ms = JSON.parse(JSON.stringify(zs)) as StanGry; delete ms.karieraZawodnika;
  const okno = !!oknoSzczebla(zs, 1);
  const dlaMoj = (t: StanGry) => { let n = 0; for (let i = 0; i < 1500; i++) { const z = wypozyczenieZZagrAI(t, rng(`kz|${i}`)); if (z?.klubId === t.mojKlub) n++; } return n; };
  const nKZ = dlaMoj(zs), nM = dlaMoj(ms);
  ok(okno && nKZ > 0, `kariera zawodnika: klub postaci (Ekstraklasa) bierze zawodników z zagranicy jak każdy klub AI (${nKZ})`);
  ok(nM === 0, "kariera menedżera: klubem gracza AI nie decyduje (oferty i zapytania — przyjmuje menedżer)");
  ok(/karierze zawodnika/.test(szukajWypozyczeniaZagr(zs)), "kariera zawodnika: zapytanie gracza o wypożyczenie zablokowane (decyduje klub)");
  const [pw] = koniecWypozyczenZZagr(zs);
  ok(pw > 0 && !umowyZagr(zs).some((u) => !u.koniec), `ta sama funkcja końca umów w karierze zawodnika (powroty ${pw})`);
  ok(wypozyczeniZZagr(zs).size === 0, "po rozliczeniu nikt nie jest już wypożyczony z zagranicy");
  const pliki = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? pliki(path.join(d, e.name)) : /\.tsx?$/.test(e.name) ? [path.join(d, e.name)] : []));
  const KZ = [...pliki(path.join(GRA, "src/engine/karieraZawodnika")), ...pliki(path.join(GRA, "src/ui/zawodnik"))];
  ok(!KZ.some((f) => /function\s+(wypozyczenieZZagrAI|koniecWypozyczenZZagr|wykonajWypZagr|warunkiZagr|blokadaZagr)\b/.test(fs.readFileSync(f, "utf8"))), "kariera zawodnika nie ma własnych kopii tych reguł");
  const rynek = fs.readFileSync(path.join(GRA, "src/engine/generatorRynku/index.ts"), "utf8");
  ok(/wypozyczenieZZagrAI\(s, /.test(rynek) && /koniecWypozyczenZZagr\(s\)/.test(rynek), "jedno wejście: dzień rynku (dzienRynku → zagranicaDnia) i koniec sezonu (koniecSezonuRynku) — wspólne dla obu trybów");
}

if (bledy.length) { console.log(`\n✗ ${bledy.length} błędów`); for (const b of bledy) console.log(`  - ${b}`); process.exit(1); }
console.log("\nOK — wypożyczenia z zagranicy: kluby AI i gracz, jeden silnik");
