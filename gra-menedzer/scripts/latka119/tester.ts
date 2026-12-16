// Tester łatki 1.19, część B (silnik i balans). JEDEN SILNIK: kariera menedżera, kariera zawodnika i kadry — te same moduły.
//  17. Telebim i bandy LED: koszt sprzętu nie spada razem ze szczeblem (klasa C ≠ ~700 zł).
//  19. Selekcjoner kadry A pracuje tylko dla PZPN: brak oferty / przyjęcia przy prowadzeniu klubu, stary zapis rozdzielony,
//      nowy selekcjoner AI nie nosi imienia i nazwiska trenera klubu.
//  20. CLJ: bez kary, dopóki trwa decyzja o trenerze; koordynator z licencją w protokole; walkower naprawdę w tabeli.
//  21. Pamięć modułów: nowe rejestracje w resetModulow (delegaci, agenci, rejestry osób, korki, …) czyszczą się przy nowej grze.
//  18. Smaczki: kluby AI dostają średni skutek smaczków kadry gracza (rownowaga/smaczkiAI).
//  39. Pula mediów bez prawdziwych tytułów (strażnik mediaFikcyjne).
//   npx tsx scripts/latka119/tester.ts
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import fs from "node:fs";
import path from "node:path";
import type { StanGry, Klub } from "../../src/engine/types";
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import { rozpocznijKariere, kosztObiektuKlubu, bazaKosztuObiektu } from "../../src/engine/sezon";
import { moznaProwadzic, przyjmijOfertePZPN } from "../../src/engine/generatorReprezentacji";
import { stanReprezentacji } from "../../src/engine/generatorReprezentacji/studio";
import { prowadziKlub, rozdzielKadreAOdKlubu, trenerzyKlubow, KADRA_A_WYLACZNOSC } from "../../src/engine/generatorReprezentacji/selekcjoner";
import { akademiaL2R, stanL2R, tydzienL2R, walkowerCLJ, zastepcaWProtokole, licencjaSpelnia } from "../../src/engine/lista2Reszta";
import { ileModulowZPamiecia, wyczyscPamiecModulow } from "../../src/engine/resetModulow";
import { profilAgenta } from "../../src/engine/generatorRynku/agenci";
import { ustawWygladOsoby, wygladOsoby } from "../../src/engine/wygladOsoby";
import { zapamietajWiek, wiekZRejestru } from "../../src/engine/generatorStarzenia/rejestr";
import { notujSmaczekKadry, bilansSmaczkowKadry, smaczkiTygodniaAI } from "../../src/engine/rownowaga/smaczkiAI";
import { stanSmaczkow } from "../../src/engine/smaczki/stan";
import { prawdziweMedium } from "../../src/engine/mediaFikcyjne";
import { GAZETY_LOKALNE, MEDIA_KRAJOWE, MEDIA_REGIONALNE, RADIA_LOKALNE, PORTALE_LOKALNE } from "../../src/engine/generatorSwiata/slowniki";
import { MEDIA_REGIONU } from "../../src/engine/region";
import { STACJE_TV } from "../../src/engine/generatorTransmisji/media";

const GRA = path.resolve(__dirname, "../..");
const bledy: string[] = [];
const ok = (w: boolean, opis: string) => { if (w) console.log(`✓ ${opis}`); else { bledy.push(opis); console.log(`✗ ${opis}`); } return w; };
const cisza = <T,>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
const czytaj = (f: string) => fs.readFileSync(path.join(GRA, f), "utf8");
const sc = (id: string) => SCIEZKI.find((x) => x.id === id)!;

function swiat(ziarno: number, poziom: number): StanGry {
  ustawZiarno(ziarno);
  const s = cisza(() => nowaGra("Tester 1.19", sc("krakow-i")));
  const l = s.ligi.find((x) => x.poziom === poziom) ?? s.ligi[0];
  cisza(() => rozpocznijKariere(s, l.kluby.find((id) => !s.kluby[id].rezerwaDla) ?? l.kluby[0]));
  return s;
}

function p17() {
  console.log("17. Telebim i bandy LED — koszt sprzętu");
  const k = (poziom: number) => ({ poziom, obiekty: {} } as unknown as Klub);
  const c = kosztObiektuKlubu(k(9), "telebim"), iv = kosztObiektuKlubu(k(5), "telebim"), e = kosztObiektuKlubu(k(1), "telebim");
  ok(c >= 30_000 && c === iv, `klasa C: telebim ${c} zł = IV liga ${iv} zł (dolna granica sprzętu, było ok. 700 zł)`);
  ok(e > c && kosztObiektuKlubu(k(1), "parking") === Math.round(bazaKosztuObiektu(1, "parking") * 0.8 / 100) * 100, `Ekstraklasa nadal droższa (${e} zł); pozostałe obiekty bez zmian`);
  ok(kosztObiektuKlubu(k(9), "parking") < 5_000, "praca budowlana (parking) w klasie C nadal tania — granica tylko dla sprzętu");
  ok(kosztObiektuKlubu(k(12), "telebim") === c, "poziom spoza tabeli kosztów nie wywraca obliczenia");
}

function p19() {
  console.log("19. Selekcjoner kadry A ≠ trener klubu");
  const s = swiat(1919, 1); s.trenerLicencja = "PRO";
  s.trenerKariera = [{ tytuly: 5, awanse: 2 }] as never;
  const st = stanReprezentacji(s);
  ok(prowadziKlub(s) && !moznaProwadzic(s, "A").ok && moznaProwadzic(s, "A").powod === KADRA_A_WYLACZNOSC, "trener klubu nie dostaje oferty na kadrę A (praca tylko dla PZPN)");
  ok(moznaProwadzic(s, "U21").ok, "kadra młodzieżowa nadal możliwa jako praca łączona z klubem");
  st.oferta = { kat: "A", data: "2026-09-01", wazna: "2026-09-15", pensja: 0, cele: [], powod: "" } as never;
  const t = przyjmijOfertePZPN(s, st);
  ok(!st.gracz && !st.oferta && !!t && /wycofuje/.test(t), "stara oferta na kadrę A z zapisu nie zostaje przyjęta — PZPN ją wycofuje");
  st.gracz = { kat: "A", od: "2026-07-01", cele: [], mecze: 3, w: 2, r: 0, p: 1, ocena: 60, reczne: {} } as never;
  const r = rozdzielKadreAOdKlubu(s, st);
  ok(!st.gracz && !!st.selekcjonerzy?.A && st.selekcjonerzy.A !== s.trener && !!r, `stary zapis „kadra A + klub” rozdzielony: nowy selekcjoner ${st.selekcjonerzy?.A}`);
  ok(!trenerzyKlubow(s).has(st.selekcjonerzy!.A!), "nowy selekcjoner AI nie jest trenerem żadnego klubu");
  st.gracz = { kat: "U19", od: "2026-07-01", cele: [], mecze: 0, w: 0, r: 0, p: 0, ocena: 60, reczne: {} } as never;
  ok(rozdzielKadreAOdKlubu(s, st) === null && st.gracz?.kat === "U19", "kadra U-19 zostaje (praca łączona)");
}

function p20() {
  console.log("20. CLJ — licencja trenera, decyzja domyślna i walkower");
  const s = swiat(2020, 1); const ak = akademiaL2R(s)!;
  ok(!!ak, "klub Ekstraklasy ma akademię objętą wymogami");
  const u19 = ak.trenerzy.find((t) => t.rola === "U19")!; const koord = ak.trenerzy.find((t) => t.rola === "koordynator")!;
  u19.licencja = "UEFA B"; u19.kurs = undefined; u19.zwloka = 0;
  koord.licencja = "UEFA B"; // bez zastępcy
  for (const t of ak.trenerzy) if (t !== u19 && t !== koord) t.licencja = t.rola === "U13" || t.rola === "U10" ? "UEFA C" : "UEFA Elite Youth A";
  ak.trenerzy = [u19, ...ak.trenerzy.filter((t) => t !== u19)]; // decyzja (jedna naraz) dotyczy trenera U-19
  const st = stanL2R(s); st.decyzje = [];
  const kasa0 = s.kluby[s.mojKlub].kasa;
  // tydzień 1: powstaje decyzja; kontrola nie karze, dopóki trwa decyzja
  let kary = 0;
  for (let r = 1; r <= 2; r++) { const w = cisza(() => tydzienL2R(s, r, 34)); kary += w.filter((x) => /Wydział Gier|walkower/.test(x)).length; }
  ok(st.decyzje.some((d) => d.kod === "licencjaAkademii") && kary === 0 && s.kluby[s.mojKlub].kasa === kasa0, "dopóki trwa decyzja o trenerze (termin 2 tyg.), mecz CLJ nie kończy się karą");
  // koordynator z licencją → wpisany do protokołu, bez kar
  koord.licencja = "UEFA Elite Youth A"; st.decyzje = []; u19.zwloka = 0;
  ok(zastepcaWProtokole(ak, u19)?.id === koord.id && licencjaSpelnia("U19", koord.licencja), "koordynator z UEFA Elite Youth A może być w protokole meczu U-19");
  ak.naruszenia = 0; kary = 0;
  for (let r = 3; r <= 30; r++) { st.decyzje = []; u19.zwloka = 0; u19.kurs = undefined; const w = cisza(() => tydzienL2R(s, r, 34)); kary += w.filter((x) => /Wydział Gier|walkower/.test(x)).length; }
  ok(kary === 0 && ak.naruszenia === 0, "z koordynatorem w protokole — żadnej kary ani walkowera przez cały sezon");
  // walkower trafia do tabeli
  const liga = s.juniorRozgrywki?.ligi.find((l) => l.kat === "U19" && l.kluby.includes(s.mojKlub));
  if (liga) {
    let i = -1, w: { dom: string; gosc: string; gd: number; gg: number } | undefined;
    for (let k = 0; k < liga.terminarz.length && !w; k++) { const p = liga.terminarz[k].find(([a, b]) => a === s.mojKlub || b === s.mojKlub); if (p) { i = k; w = { dom: p[0], gosc: p[1], gd: 2, gg: 0 }; } }
    if (w) { liga.wyniki[i] = [...(liga.wyniki[i] ?? []), w]; for (let k = i + 1; k < liga.wyniki.length; k++) liga.wyniki[k] = (liga.wyniki[k] ?? []).filter((x) => x.dom !== s.mojKlub && x.gosc !== s.mojKlub); }
    const opis = walkowerCLJ(s, "U19");
    const moj = w && (w.dom === s.mojKlub ? w.gd : w.gg), ich = w && (w.dom === s.mojKlub ? w.gg : w.gd);
    ok(!!opis && moj === 0 && ich === 3, `walkower 0:3 wpisany do tabeli CLJ U-19 (${opis})`);
  } else ok(walkowerCLJ(s, "U19") === null, "klub bez ligi CLJ U-19 w świecie — walkower nie zmyśla wyniku");
  ok(walkowerCLJ(s, "U15") === null, "CLJ U-15 (nie rozgrywana w grze) — bez zmyślonego wyniku");
}

function p21() {
  console.log("21. Pamięć modułów przy nowej grze / wczytaniu");
  ok(ileModulowZPamiecia() >= 30, `zarejestrowanych czyszczeń: ${ileModulowZPamiecia()} (1.14: 16)`);
  const pliki = ["przepisyPzpn/delegat.ts", "generatorRynku/agenci.ts", "generatorZyciaKlubu/ustroj.ts", "generatorStarzenia/geny.ts", "generatorStarzenia/rejestr.ts", "generatorStarzenia/historia.ts",
    "generatorUbioru/lawka.ts", "regiony.ts", "przyspiewki.ts", "wygladOsoby.ts", "rezerwyKlubu/minuty.ts", "generatorSpolecznosci/autorzy.ts", "generatorKorkow/buty.ts", "generatorKorkow/index.ts",
    "generatorKorkow/wplyw.ts", "kompletMeczowy/nadruki.ts", "generatorRozmow/rejestr.ts", "sezon.ts", "urazy.ts", "smaczkiB/boisko.ts"];
  const brak = pliki.filter((f) => !/przyNowejGrze\(/.test(czytaj(`src/engine/${f}`)));
  ok(!brak.length, `każdy przejrzany moduł z pamięcią stanu gry rejestruje czyszczenie${brak.length ? ` (brak: ${brak.join(", ")})` : ""}`);
  const a = profilAgenta("Jan Testowy"); ustawWygladOsoby(123456, { wersja: 1, v: { m_nos: 0.5 } } as never); zapamietajWiek(123456, 33);
  wyczyscPamiecModulow();
  ok(wygladOsoby(123456) === undefined && wiekZRejestru(123456) === undefined, "wygląd i wiek osoby z poprzedniej gry znikają (odtwarza je zapis)");
  ok(JSON.stringify(profilAgenta("Jan Testowy")) === JSON.stringify(a), "profil agenta po czyszczeniu liczony od nowa — ten sam (deterministyczny z nazwy)");
}

function p18() {
  console.log("18. Smaczki a kluby AI (bot za często mistrzem)");
  const s = swiat(1818, 1); stanSmaczkow(s);
  const moj = s.kluby[s.mojKlub]; const z = s.zawodnicy[moj.zawodnicy[0]];
  notujSmaczekKadry(s, z, 6, 0.2);
  const b = bilansSmaczkowKadry(s); const n = Math.max(11, moj.zawodnicy.length);
  ok(Math.abs(b.morale - 6 / n) < 1e-9 && Math.abs(b.forma - 0.2 / n) < 1e-9, `bilans smaczków kadry gracza: ${b.morale.toFixed(3)} morale, ${b.forma.toFixed(4)} formy na zawodnika`);
  const ai = s.kluby[s.ligi[0].kluby.find((id) => id !== s.mojKlub)!]; const zai = s.zawodnicy[ai.zawodnicy[0]];
  const m0 = zai.morale, f0 = zai.forma;
  smaczkiTygodniaAI(s, ai);
  ok(Math.abs(zai.morale - Math.min(100, m0 + b.morale)) < 0.11 && Math.abs(zai.forma - Math.max(-5, Math.min(5, f0 + b.forma))) < 0.011, "klub AI dostaje ten sam średni skutek");
  const m1 = zai.morale; smaczkiTygodniaAI(s, ai);
  ok(zai.morale === m1, "drugi raz w tym samym stanie — bez podwójnego naliczenia");
  const obcy = s.zawodnicy[ai.zawodnicy[1]]; notujSmaczekKadry(s, obcy, 10, 1);
  ok(bilansSmaczkowKadry(s).morale === b.morale, "smaczki zawodników spoza kadry gracza nie liczą się do bilansu");
  ok(/smaczkiTygodniaAI\(s, k\)/.test(czytaj("src/engine/rownowaga/morale.ts")) && !/nowySezon/.test(czytaj("src/engine/rownowaga/smaczkiAI.ts").replace(/\/\/.*$/gm, "")), "wyrównanie w tygodniu klubu AI — bez zmian w nowySezon");
}

function p39() {
  console.log("39. Pula mediów — tylko nazwy wymyślone");
  ok(prawdziweMedium("Przegląd Sportowy") && prawdziweMedium("TVP Sport") && prawdziweMedium("Fakt") && !prawdziweMedium("Nowiny spod Poprzeczki") && !prawdziweMedium("monety"), "strażnik rozpoznaje prawdziwe tytuły i nie łapie wymyślonych");
  const pula = [...GAZETY_LOKALNE, ...MEDIA_KRAJOWE, ...MEDIA_REGIONALNE, ...RADIA_LOKALNE, ...PORTALE_LOKALNE("Kraków", "krakow"), ...STACJE_TV,
    ...Object.values(MEDIA_REGIONU).flatMap((m) => [m.gazeta, m.tv, m.radio, m.portal])];
  const zle = pula.filter(prawdziweMedium);
  ok(!zle.length, `pula mediów (${pula.length} nazw) bez prawdziwych tytułów${zle.length ? `: ${zle.join(", ")}` : ""}`);
  const redakcje = [czytaj("src/engine/rozglos/media.ts"), czytaj("src/engine/generatorRozmow/meczZawodnika.ts"), czytaj("src/engine/generatorRynku/plotki.ts")]
    .flatMap((t) => [...t.matchAll(/const (?:REDAKCJE|MEDIA_KRAJ|MEDIA_REGION) = \[([^\]]*)\]/g)].flatMap((m) => [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1])));
  ok(redakcje.length > 10 && !redakcje.some(prawdziweMedium) && !redakcje.includes("Przegląd Piłkarski"), `redakcje dziennikarzy i plotek (${redakcje.length}) wymyślone`);
}

function main() {
  p17(); p19(); p20(); p21(); p18(); p39();
  if (bledy.length) { console.log(`\nBŁĘDY (${bledy.length}):\n  ${bledy.join("\n  ")}`); process.exit(1); }
  console.log("\nOK — łatka 1.19 (silnik i balans)"); process.exit(0);
}
main();
