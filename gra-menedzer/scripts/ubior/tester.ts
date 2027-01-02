// Tester generatora ubioru (src/engine/generatorUbioru): warstwy pogodowe, getry bez stopy + skarpety, ławka i sztab.
// Uruchom: npx tsx scripts/ubior/tester.ts [zawodnicy|progi|determinizm|lawka|kolory|rozklad|wszystko] [--sciezek=N]
//  • kolory: WSZYSTKIE kluby (+ ścieżki), reprezentacje, komplety sędziów — każdy komplet, 7 temperatur, cała kadra meczowa:
//    termo = kolorBielizny (dominujący kolor rękawa, nigdy spoza barw kompletu), nigdy termo pod długim rękawem, lajkry u KAŻDEGO
//    zawodnika meczowego (poza bramkarzem w spodniach) w kolorze spodenek, skarpeta i taśma w kolorze getra, jeden kolor w drużynie;
//  • rozklad: odsetek długiego rękawa / termo / rękawiczek / długich lajkr / spodni bramkarza w 8 temperaturach + klimat (ESP, NOR).
// Sprawdza na WSZYSTKICH klubach świata (+ ścieżki), reprezentacjach (Polska + zagraniczne) i kompletach (pole + bramkarskie):
//  • zgodność kolorów z IFAB 4 (termo = kolor rękawa, lajkry = kolor spodenek, taśma = kolor getra, UEFA: skarpeta w kolorze getra),
//  • getry cięte + skarpeta antypoślizgowa = nawyk z DNA (łatka 1.4: ta sama częstość na każdym szczeblu); widoczna skarpeta
//    w kolorze getra tam, gdzie przepis (UEFA/FIFA, PZPN do III ligi), w ligach ZPN dowolna; rękawiczki ≠ kolor rękawa; 0 kominów,
//  • progi temperatur (upał → bez warstw; mróz → większość w warstwach), determinizm (ten sam wynik 2×),
//  • ławka: limity regulaminowe, kolory sztabu odróżnialne od zawodników i sędziów, znaczniki inne niż obie drużyny i sędziowie,
//    jedna osoba instruuje, brak źródeł w tekstach widocznych dla gracza.
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import { kity } from "../../src/ui/strojeDane";
import { KOMPLETY_2026 } from "../../src/engine/generatorReprezentacji/stroje";
import { STROJE_RYWALI } from "../../src/data/reprezentacje-zagraniczne/stroje";
import {
  ubiorZawodnika, ubiorDruzyny, zgodnoscZPrzepisami, kontrolaUbioru, opisUbioru, lawkaDruzyny, regulaminLawki, rozgrywkiLawki, znacznikiMeczu,
  zdarzenieStrefy, ubiorSztabu, instruujacy, ZASADY_STREFY, wierzchRezerwowego, type StrojUbioru, type WarunkiUbioru, type RolaUbioru, type Organizator, type RozgrywkiLawki,
} from "../../src/engine/generatorUbioru";
import { roznica } from "../../src/engine/generatorUbioru/wspolne";
import { kolorBielizny, nawykRekawa } from "../../src/engine/generatorUbioru";
import { KOMPLETY_UEFA, KOMPLETY_PZPN, KOMPLETY_ZPN } from "../../src/engine/generatorSedziow/stroje";
import { kontrastRekawiczek, KONTRAST_REKAWICZEK, widocznePrzyDloni } from "../../src/engine/generatorUbioru/rekawiczki";
import fs from "node:fs";
import { sprawdzMaske } from "./test_maska";
import { testLotny } from "./test_lotny";
import { sprawdzRekawice } from "./test_rekawice";
import { sprawdzOdziez } from "./test_odziez";
import { sprawdzWymiane } from "./test_wymiana";
import { sprawdzNadgarstek } from "./test_nadgarstek";
import { sprawdzKostke } from "./test_kostka";
import { sprawdzBarwyFP } from "./test_barwyFP";
import { sprawdzBrud } from "./test_brud";
import { sprawdzRece } from "./test_rece";
import { sprawdzFete } from "./test_feta";
import { sprawdzDopasowanie } from "./test_dopasowanie";
import { sprawdzSponsorow } from "./test_sponsorzy";
import { sprawdzSedziegoINapisy } from "./test_sedziaINapisy";
import { sprawdzPrzodStroju } from "./test_przodStroju";
import { sprawdzPrzyleganie } from "./test_przyleganie";
import { sprawdzPasKoszulki } from "./test_pasKoszulki";
import { sprawdzLuzSpodenek } from "./test_luzSpodenek";
import { sprawdzRuchStroju } from "./test_ruchStroju";
import { sprawdzBielizneFP } from "./test_bieliznaFP";
import { sprawdzKontrast } from "./test_kontrast";
import { sprawdzLajkryRuch } from "./test_lajkryRuch"; // BL6
import { sprawdzRzutKlatki } from "./test_rzutKlatki"; // 2.3.0
import { sprawdzZnaki } from "./test_znaki"; // BL4
import { sprawdzKompletyFP } from "./test_kompletyFP"; // SK1
import { sprawdzKolnierzSzyja } from "./test_kolnierzSzyja"; // 2.4.0
import { sprawdzBramkarzeKadr } from "./test_bramkarzeKadr"; // SK1, 2.4.0
import { sprawdzStrojeEuro } from "./test_strojeEuro"; // SK1, 2.4.0
import { sprawdzWzoryMeczu } from "./test_wzoryMeczu"; // SK1, 2.4.0
import { sprawdzPiersLekka } from "./test_piersLekka"; // 2.4.0
import { przepisKoloruSkarpet } from "../../src/engine/kompletMeczowy/getry";

const arg = process.argv.slice(2), tryb = arg.find((a) => !a.startsWith("--")) ?? "wszystko";
const opt = (n: string, d: number) => { const a = arg.find((x) => x.startsWith(`--${n}=`)); return a ? +a.split("=")[1] : d; };
let testy = 0, bledy = 0; const przyklady: string[] = [];
const ok = (w: boolean, opis: string) => { testy++; if (!w) { bledy++; if (przyklady.length < 25) przyklady.push(opis); } };
const ZRODLO_W_UI = /IFAB|UEFA\s*\d|art\.\s*\d|regulamin\w*\s+\d|http|źródło|potwierdzon/i;

const SEDZIOWIE = ["#111111", "#f5d000", "#e53935", "#1565c0"];
const POGODY: WarunkiUbioru[] = [
  { temp: -8, opad: "snieg", wiatr: 6 }, { temp: -2, wiatr: 3 }, { temp: 3, opad: "deszcz", wiatr: 8 }, { temp: 8, opad: "deszcz" },
  { temp: 12, wiatr: 2 }, { temp: 18 }, { temp: 24 }, { temp: 31 }, { temp: 35, wiatr: 1 },
];
const ORG: Organizator[] = ["ZPN", "PZPN", "UEFA", "FIFA", "towarzyski"];
const ROLE: RolaUbioru[] = ["pole", "bramkarz", "rezerwowy", "rezerwowyBramkarz", "rozgrzewka", "trening", "portret"];

type Kompl = { opis: string; st: StrojUbioru; br: boolean; id: string };
function komplety(): Kompl[] {
  const out: Kompl[] = []; const widz = new Set<string>();
  const sw = [nowaGra("Tester"), ...SCIEZKI.slice(0, opt("sciezek", 12)).map((sc) => { try { return nowaGra("Tester", sc); } catch { return null; } })].filter(Boolean) as any[];
  for (const s of sw) for (const id of Object.keys(s.kluby)) {
    const k = s.kluby[id]; if (widz.has(k.nazwa)) continue; widz.add(k.nazwa);
    const kk = kity(k);
    for (const [br, kit] of [...kk.pole.map((x) => [false, x] as const), ...kk.bramkarz.map((x) => [true, x] as const)])
      out.push({ opis: `${k.nazwa} ${kit.nazwa}`, br, id, st: { koszulka: kit.baza, dodatek: kit.dodatek, wzor: kit.wzorSvg ?? kit.wzor, spodenki: kit.spodenki ?? kit.baza, getry: kit.getry ?? kit.dodatek } });
  }
  for (const kp of KOMPLETY_2026 as any[]) out.push({ opis: `Polska ${kp.nazwa}`, br: !!kp.bramkarz, id: "repr:POL", st: { koszulka: kp.baza, dodatek: kp.dodatek, wzor: kp.wzor, spodenki: kp.spodenki ?? kp.baza, getry: kp.getry ?? kp.dodatek } });
  for (const [kraj, kat] of Object.entries(STROJE_RYWALI as any)) for (const lista of Object.values(kat as any)) (lista as any[]).forEach((kp, i) =>
    out.push({ opis: `${kraj} ${i}`, br: i >= 3, id: `repr:${kraj}`, st: { koszulka: kp.koszulka, dodatek: kp.kolor2 ?? kp.spodenki, wzor: kp.wzor, spodenki: kp.spodenki ?? kp.koszulka, getry: kp.getry ?? kp.spodenki ?? kp.koszulka } }));
  return out;
}

function zawodnicy(K: Kompl[]) {
  console.log("════════ ZAWODNICY: kolory IFAB, getry bez stopy, skarpety, kominy ════════");
  let n = 0;
  for (const [i, k] of K.entries()) {
    const w = { ...POGODY[i % POGODY.length], organizator: ORG[i % ORG.length], klucz: `t${i}` };
    const osoby = Array.from({ length: 18 }, (_, j) => ({ osoba: { id: `${k.id}:${j}`, wiek: 17 + ((i + j * 7) % 19), dna: i * 31 + j }, rola: (k.br ? (j ? "rezerwowyBramkarz" : "bramkarz") : ROLE[j % ROLE.length]) as RolaUbioru }));
    for (const ub of ubiorDruzyny(osoby, w, k.st)) {
      n++;
      const nar = zgodnoscZPrzepisami(ub, k.st, w);
      ok(nar.length === 0, `${k.opis}: ${nar.map((x) => x.opis).join("; ")}`);
      ok(ub.getry.bezStopy === ub.skarpety.widoczne && ub.skarpety.antyposlizgowe && (ub.skarpety.styl === "ciete") === ub.skarpety.widoczne, `${k.opis}: niespójne getry cięte / skarpety`);
      if (ub.rekawiczki) ok(kontrastRekawiczek(ub.rekawiczki.kolor, widocznePrzyDloni(ub)) >= KONTRAST_REKAWICZEK, `${k.opis}: rękawiczki ${ub.rekawiczki.kolor} zlewają się z rękawem ${ub.koszulka.kolorRekawa}`);
      ok(ub.komin === false, `${k.opis}: komin`);
      ok(!ZRODLO_W_UI.test(opisUbioru(ub)) && !ub.uwagi.some((u) => ZRODLO_W_UI.test(u)) && !ZRODLO_W_UI.test(ub.skarpety.zasada), `${k.opis}: źródło w tekście dla gracza: ${opisUbioru(ub)}`);
      if (ub.wierzch?.rodzaj === "znacznik") ok(roznica(ub.wierzch.kolor, k.st.koszulka) >= 120, `${k.opis}: znacznik zbyt podobny do koszulki`);
    }
    for (const z of kontrolaUbioru(osoby.map((o, j) => ({ id: o.osoba.id, nazwisko: `Z${j}`, ubior: ubiorZawodnika(o.osoba, w, k.st, o.rola) })), k.st, w)) ok(!ZRODLO_W_UI.test(z.tekst), `kontrola: źródło w tekście: ${z.tekst}`);
  }
  console.log(`  kompletów: ${K.length} (kluby + reprezentacje, pole i bramkarskie), ubiorów: ${n}`);
}

function progi(K: Kompl[]) {
  console.log("════════ PROGI TEMPERATUR ════════");
  const osoby = Array.from({ length: 400 }, (_, j) => ({ id: `p${j}`, wiek: 18 + (j % 17), dna: j }));
  const st = K[0].st;
  const udz = (t: number, f: (u: ReturnType<typeof ubiorZawodnika>) => boolean) => osoby.filter((o) => f(ubiorZawodnika(o, { temp: t }, st, "pole"))).length / osoby.length;
  const warstwa = (u: ReturnType<typeof ubiorZawodnika>) => !!u.termo || u.koszulka.rekaw === "dlugi";
  const lajkryDl = (u: ReturnType<typeof ubiorZawodnika>) => !!u.lajkry && (u.lajkry.dlugosc === "kolano" || u.lajkry.dlugosc === "lydka"); // „udo” (spodenki kolarskie) bywa też w upale
  const tab: [number, number, number][] = [-6, 2, 7, 12, 18, 25, 32].map((t) => [t, udz(t, warstwa), udz(t, lajkryDl)]);
  for (const [t, a, b] of tab) console.log(`  ${String(t).padStart(3)}°C: warstwa na rękach ${(a * 100).toFixed(0).padStart(3)}%, długie lajkry ${(b * 100).toFixed(0).padStart(3)}%`);
  ok(tab[0][1] > 0.7, "mróz: za mało warstw"); ok(tab[6][1] === 0, "upał: warstwy na rękach"); ok(tab[6][2] === 0, "upał: długie lajkry");
  ok(tab[4][1] < 0.15, "18°C: za dużo warstw");
  for (let i = 1; i < tab.length; i++) ok(tab[i][1] <= tab[i - 1][1] + 0.02, `warstwy rosną z temperaturą (${tab[i][0]}°C)`);
  // wierzch rezerwowych: parka w mrozie, brak w upale
  const wz = (t: number, opad?: "deszcz") => osoby.slice(0, 100).map((o) => wierzchRezerwowego(o, { temp: t, opad }, st)?.rodzaj ?? "brak");
  ok(wz(30).every((x) => x === "brak"), "upał: rezerwowi w kurtkach"); ok(wz(-3).filter((x) => x === "parka").length > 50, "mróz: rezerwowi bez parek");
  ok(wz(9, "deszcz").includes("przeciwdeszczowa"), "deszcz: brak kurtek przeciwdeszczowych");
}

function determinizm(K: Kompl[]) {
  console.log("════════ DETERMINIZM ════════");
  for (const [i, k] of K.slice(0, 400).entries()) {
    const w = { ...POGODY[i % POGODY.length], klucz: `d${i}` };
    const a = JSON.stringify(ubiorZawodnika({ id: `${k.id}:d`, dna: i }, w, k.st, k.br ? "bramkarz" : "pole"));
    const b = JSON.stringify(ubiorZawodnika({ id: `${k.id}:d`, dna: i }, w, k.st, k.br ? "bramkarz" : "pole"));
    ok(a === b, `${k.opis}: niedeterministyczny ubiór`);
    const l1 = JSON.stringify(lawkaDruzyny({ klubId: k.id, barwy: [k.st.koszulka, k.st.dodatek], stroj: k.st, rywal: K[(i + 7) % K.length].st, sedziowie: SEDZIOWIE, warunki: w, szczebel: "IV liga", klucz: `d${i}` }));
    const l2 = JSON.stringify(lawkaDruzyny({ klubId: k.id, barwy: [k.st.koszulka, k.st.dodatek], stroj: k.st, rywal: K[(i + 7) % K.length].st, sedziowie: SEDZIOWIE, warunki: w, szczebel: "IV liga", klucz: `d${i}` }));
    ok(l1 === l2, `${k.opis}: niedeterministyczna ławka`);
  }
}

function lawka(K: Kompl[]) {
  console.log("════════ ŁAWKA I SZTAB: limity, kolory, strefa ════════");
  const SZ: [string, { uefa?: boolean; reprezentacja?: boolean; sparing?: boolean }][] = [["Ekstraklasa", {}], ["1. Liga", {}], ["2. Liga", {}], ["III liga", {}], ["IV liga", {}], ["Klasa B", {}], ["Ekstraklasa", { uefa: true }], ["", { reprezentacja: true }], ["Klasa A", { sparing: true }]];
  const ocz: Record<RozgrywkiLawki, [number, number]> = { uefa: [12, 15], reprezentacja: [12, 15], ekstraklasa: [9, 7], "1liga": [9, 7], "2liga": [9, 7], "3liga": [9, 7], zpn: [9, 7], sparing: [14, 8] };
  for (const [sz, o] of SZ) { const r = rozgrywkiLawki(sz, o), reg = regulaminLawki(r); ok(reg.rezerwowych === ocz[r][0] && reg.osobFunkcyjnych === ocz[r][1], `${sz || "repr"}: limity ${reg.rezerwowych}+${reg.osobFunkcyjnych}`); ok(reg.rozgrzewkaNaraz <= reg.rozgrzewkaMaks, `${r}: rozgrzewka`); ok(!reg.uwagi.some((u) => ZRODLO_W_UI.test(u)), `${r}: źródło w uwagach`); }
  let n = 0;
  for (const [i, k] of K.entries()) {
    if (k.br) continue;
    const rywal = K[(i * 13 + 5) % K.length].st;
    const [sz, o] = SZ[i % SZ.length];
    const lw = lawkaDruzyny({ klubId: k.id, barwy: [k.st.koszulka, k.st.dodatek], stroj: k.st, rywal, sedziowie: SEDZIOWIE, bramkarze: [], warunki: { ...POGODY[i % POGODY.length], klucz: `l${i}` }, szczebel: sz, ...o, klucz: `l${i}` });
    n++;
    ok(lw.sztab.length <= lw.regulamin.osobFunkcyjnych + lw.regulamin.dodatkoweMiejsca, `${k.opis}: sztab ${lw.sztab.length} > limit`);
    ok(lw.sztab.some((x) => x.rola === "trener"), `${k.opis}: brak trenera na ławce`);
    const zaw = [k.st.koszulka, rywal.koszulka];
    for (const x of lw.sztab) {
      if (x.ubior.gora === "garnitur" || x.ubior.gora === "plaszcz") continue; // ciemny garnitur — niezależnie od barw (ok w praktyce)
      ok(Math.min(...zaw.map((z) => roznica(z, x.ubior.kolor))) >= 100 || lw.kolorSztabu.kolor === x.ubior.kolor, `${k.opis}: sztab ${x.rola} ${x.ubior.kolor} zlewa się z zawodnikami`);
      if (x.rola === "lekarz" || x.rola === "fizjoterapeuta") ok(x.ubior.akcesoria.includes("torbaMedyczna") && !!x.ubior.napis, `${k.opis}: ${x.rola} bez oznaczenia/torby`);
    }
    const zn = znacznikiMeczu(k.st, rywal, SEDZIOWIE, o.uefa ? "UEFA" : "PZPN");
    for (const c of [k.st.koszulka, rywal.koszulka, ...SEDZIOWIE.slice(0, 2)]) ok(roznica(zn.dom, c) >= 90 && roznica(zn.gosc, c) >= 90, `${k.opis}: znacznik ${zn.dom}/${zn.gosc} podobny do ${c}`);
    if (o.uefa) ok(![zn.dom, zn.gosc].some((c) => /^#(ccff00|c6ff00|d4ff00|ff6d00|ff8f00)$/i.test(c)), `${k.opis}: UEFA — znacznik fluo`);
    for (let m = 0; m < 95; m += 7) { ok(["trener", "asystent"].includes(instruujacy(k.id, m)), "instruujący"); const z = zdarzenieStrefy(`l${i}`, k.id, m, 0.9); if (z) ok(!ZRODLO_W_UI.test(z.tekst), `strefa: źródło w tekście: ${z.tekst}`); }
  }
  for (const z of ZASADY_STREFY) ok(!ZRODLO_W_UI.test(z.zasada), `ZASADY_STREFY: ${z.zasada}`);
  console.log(`  ławek: ${n}`);
}

function kolory(K: Kompl[]) {
  console.log("════════ KOLORY BIELIZNY (IFAB 4, UEFA 42, PZPN): termo, lajkry, skarpety, taśma — wszystkie komplety ════════");
  const sedz: Kompl[] = [...KOMPLETY_UEFA, ...KOMPLETY_PZPN, ...KOMPLETY_ZPN].map((k, i) => ({ opis: `sędziowie ${k.nazwa}`, br: false, id: `sedz:${i}`, st: { koszulka: k.baza, dodatek: k.dodatek, wzor: k.wzor, spodenki: k.spodenki, getry: k.getry } }));
  const wsz = [...K, ...sedz];
  const TEMPY = [-8, -3, 2, 8, 15, 25, 31];
  let n = 0, zle = 0;
  const low = (x?: string | null) => (x ?? "").toLowerCase();
  for (const [i, k] of wsz.entries()) {
    const kb = kolorBielizny(k.st), barwy = new Set([k.st.koszulka, k.st.dodatek, k.st.spodenki, k.st.getry, k.st.rekaw].filter(Boolean).map((x) => low(x)));
    ok(barwy.has(low(kb.termo)), `${k.opis}: termo ${kb.termo} spoza barw kompletu`);
    for (const t of TEMPY) {
      const w: WarunkiUbioru = { temp: t, opad: t < 0 ? "snieg" : t < 9 ? "deszcz" : null, wiatr: 5, organizator: ORG[i % ORG.length], klucz: `k${i}:${t}` };
      const osoby = Array.from({ length: 22 }, (_, j) => ({ osoba: { id: `${k.id}:${j}`, wiek: 17 + ((i + j * 7) % 19), dna: i * 131 + j * 17, kraj: j % 5 === 0 ? "ESP" : undefined }, rola: (k.br ? (j ? "rezerwowyBramkarz" : "bramkarz") : j < 11 ? "pole" : j < 18 ? "rezerwowy" : "rozgrzewka") as RolaUbioru }));
      const ubs = ubiorDruzyny(osoby, w, k.st);
      const kolT = new Set<string>(), kolL = new Set<string>();
      for (const ub of ubs) {
        n++;
        const bl: string[] = [];
        if (ub.termo && low(ub.termo.kolor) !== low(kb.termo)) bl.push(`termo ${ub.termo.kolor} ≠ ${kb.termo}`);
        if (ub.termo && ub.koszulka.rekaw === "dlugi") bl.push("termo pod długim rękawem");
        if (!ub.lajkry && !ub.spodnieBramkarza) bl.push("brak lajkr");
        if (ub.lajkry && low(ub.lajkry.kolor) !== low(kb.lajkry)) bl.push(`lajkry ${ub.lajkry.kolor} ≠ spodenki ${kb.lajkry}`);
        if (ub.spodnieBramkarza && low(ub.spodnieBramkarza.kolor) !== low(kb.lajkry)) bl.push(`spodnie bramkarza ${ub.spodnieBramkarza.kolor} ≠ ${kb.lajkry}`);
        if (ub.skarpety.widoczne && przepisKoloruSkarpet(w) && low(ub.skarpety.kolor) !== low(kb.skarpety)) bl.push(`skarpeta ${ub.skarpety.kolor} ≠ getr ${kb.skarpety}`);
        if (ub.getry.tasma && low(ub.getry.tasma) !== low(kb.tasma)) bl.push(`taśma ${ub.getry.tasma} ≠ getr ${kb.tasma}`);
        if (ub.nogi?.tasma && low(ub.nogi.tasma.kolor) !== low(kb.tasma)) bl.push(`taśma nóg ${ub.nogi.tasma.kolor}`);
        if (ub.komin) bl.push("komin");
        if (zgodnoscZPrzepisami(ub, k.st, w).length) bl.push(zgodnoscZPrzepisami(ub, k.st, w)[0].opis);
        if (ub.termo) kolT.add(low(ub.termo.kolor)); if (ub.lajkry) kolL.add(low(ub.lajkry.kolor));
        if (bl.length) zle++;
        ok(!bl.length, `${k.opis} ${t}°C: ${bl.join("; ")}`);
      }
      ok(kolT.size <= 1 && kolL.size <= 1, `${k.opis} ${t}°C: różne kolory termo/lajkr w drużynie`);
    }
  }
  console.log(`  kompletów: ${wsz.length} (kluby, reprezentacje, sędziowie), ubiorów: ${n}, niezgodnych: ${zle}`);
}

function rozklad(K: Kompl[]) {
  console.log("════════ ROZKŁAD UBIORU (nawyk z DNA + pogoda) — 1000 zawodników z pola / 300 bramkarzy ════════");
  const st = K[0].st;
  const osoby = (kraj?: string) => Array.from({ length: 1000 }, (_, j) => ({ id: `r${j}`, wiek: 18 + (j % 17), dna: j * 7919, kraj }));
  const pr = (x: number) => `${(x * 100).toFixed(0).padStart(3)}%`;
  const wiersz = (t: number, kraj?: string, br = false) => {
    const os = osoby(kraj).slice(0, br ? 300 : 1000);
    const u = os.map((o) => ubiorZawodnika(o, { temp: t, wiatr: 3, organizator: "PZPN" }, st, br ? "bramkarz" : "pole"));
    const f = (g: (x: (typeof u)[number]) => boolean) => u.filter(g).length / u.length;
    return { dl: f((x) => x.koszulka.rekaw === "dlugi"), termo: f((x) => !!x.termo), krotki: f((x) => x.koszulka.rekaw === "krotki" && !x.termo), rek: f((x) => !!x.rekawiczki && !x.rekawiczki.bramkarskie), lajD: f((x) => !!x.lajkry && x.lajkry.dlugosc !== "krotkie"), lajK: f((x) => !!x.lajkry && x.lajkry.dlugosc === "krotkie"), spodnie: f((x) => !!x.spodnieBramkarza) };
  };
  const R: Record<number, ReturnType<typeof wiersz>> = {};
  for (const t of [-8, -3, 2, 8, 12, 18, 25, 31]) {
    const r = (R[t] = wiersz(t)), b = wiersz(t, undefined, true), e = wiersz(t, "ESP"), nr = wiersz(t, "NOR");
    console.log(`  ${String(t).padStart(3)}°C pole: długi ${pr(r.dl)} termo ${pr(r.termo)} krótki ${pr(r.krotki)} rękawiczki ${pr(r.rek)} lajkry dł. ${pr(r.lajD)} kr. ${pr(r.lajK)} | z Hiszpanii warstwa ${pr(e.dl + e.termo)}, z Norwegii ${pr(nr.dl + nr.termo)} | bramkarz: długi ${pr(b.dl)} spodnie ${pr(b.spodnie)}`);
    ok(r.lajD + r.lajK > 0.999, `${t}°C: zawodnik bez lajkr`);
    ok(e.dl + e.termo >= nr.dl + nr.termo - 0.001, `${t}°C: klimat — Hiszpanie nie cieplej ubrani niż Norwegowie`);
  }
  ok(R[25].dl < 0.03 && R[31].dl === 0 && R[31].termo === 0, "25–31°C: długi rękaw/termo w upale");
  ok(R[-3].dl + R[-3].termo > 0.8, "−3°C: większość z długim rękawem/termo");
  ok(R[-3].rek > 0.5, "−3°C: większość w rękawiczkach");
  ok(R[-8].lajD > 0.8, "−8°C: długie lajkry");
  ok(R[-3].krotki > 0.02, "−3°C: brak „twardzieli” w krótkim rękawie");
  const naw = osoby().map((o) => nawykRekawa(o)); const ileZ = naw.filter((x) => x === "zawszeDlugi").length / naw.length;
  console.log(`  nawyk „zawsze długi rękaw”: ${pr(ileZ)}, „termo”: ${pr(naw.filter((x) => x === "termo").length / naw.length)}, „twardziel”: ${pr(naw.filter((x) => x === "krotkiMimoChlodu").length / naw.length)}`);
  ok(ileZ > 0.03 && ileZ < 0.1, "nawyk zawsze długi rękaw — realna skala");
  // czapka bramkarza (IFAB 4.4): tylko bramkarz na boisku, tylko w razącym słońcu i bez opadu; ~70% bramkarzy
  const st0 = K[0].st, os = osoby();
  const cz = (w: any, rola: any) => os.filter((o) => ubiorZawodnika(o, w, st0, rola).czapka).length / os.length;
  const brS = cz({ temp: 22, slonceNisko: true, organizator: "PZPN" }, "bramkarz"), brC = cz({ temp: 22, organizator: "PZPN" }, "bramkarz"), brD = cz({ temp: 12, slonceNisko: true, opad: "deszcz", organizator: "PZPN" }, "bramkarz");
  console.log(`  czapka bramkarza: słońce nisko ${pr(brS)}, pochmurno ${pr(brC)}, deszcz ${pr(brD)}, zawodnik z pola ${pr(cz({ temp: 22, slonceNisko: true, organizator: "PZPN" }, "pole"))}`);
  ok(brS > 0.5 && brS < 0.9 && brC === 0 && brD === 0, "czapka bramkarza: zły rozkład");
  // 2.2.0: służba medyczna w chłodzie i opadzie zawsze w kurtce (na każdym szczeblu), w cieple bez kurtki
  for (const [w, zimna] of [[{ temp: -4, opad: "snieg" }, true], [{ temp: 3 }, true], [{ temp: 12, opad: "deszcz" }, true], [{ temp: 24 }, false]] as const) for (const sz of ["Ekstraklasa", "I Liga", "Klasa A"]) for (const rola of ["lekarz", "fizjoterapeuta"] as const) for (let i = 0; i < 20; i++) {
    const g = ubiorSztabu({ id: `med${i}` }, rola, { ...w, organizator: "PZPN" }, regulaminLawki(rozgrywkiLawki(sz, {})), { kolor: "#444444", dodatek: "#c8102e" }).gora; ok((g === "kurtkaMedyczna") === zimna, `${rola} (${sz}, ${w.temp}°): ${g}`); }
  // 2.2.0 hala: spodnie tylko u części bramkarzy, nigdy u zawodnika z pola; pod dachem bez rękawiczek i termo z zimna
  const H = { temp: 18, hala: true, organizator: "PZPN" as const }, ub = (rola: any) => os.map((o) => ubiorZawodnika(o, H, st0, rola)), sp = ub("bramkarz").filter((x) => x.spodnieBramkarza).length / os.length;
  ok(sp > 0.25 && sp < 0.55, `hala: spodnie bramkarza ${pr(sp)} (nawyk ~40%)`); ok(ub("pole").every((x) => !x.spodnieBramkarza), "hala: zawodnik z pola w spodniach bramkarza");
  { const B = ub("bramkarz"), t = B.filter((x) => x.termo).length / os.length; ok(t > 0.4 && t < 0.7, `hala: bramkarz w termo ${pr(t)} (~55%)`); ok(B.every((x) => !x.termo || (x.termo.kolor === st0.koszulka && x.koszulka.rekaw === "krotki")), "hala: termo bramkarza ≠ koszulka"); }
  ok(ub("pole").filter((x) => x.rekawiczki).length / os.length < 0.05, "hala: rękawiczki zimowe pod dachem");
  ok(cz({ temp: 22, slonceNisko: true, organizator: "PZPN" }, "pole") === 0 && cz({ temp: 22, slonceNisko: true, organizator: "PZPN" }, "rezerwowyBramkarz") === 0, "czapka poza bramkarzem na boisku");
}

const K = komplety();
const T: Record<string, (k: Kompl[]) => void> = { zawodnicy, progi, determinizm, lawka, kolory, rozklad };
if (tryb === "wszystko" || tryb === "kontrast") { const w = sprawdzKontrast(); console.log(`════════ KONTRAST KOMPLETÓW (3 dyscypliny): ${w.linia} ════════`); ok(w.bledy.length === 0, `kontrast: ${w.bledy.slice(0, 5).join("; ")}`); }
if (tryb === "wszystko" || tryb === "znaki") console.log(`════════ ${sprawdzZnaki(ok)} ════════`);
if (tryb === "wszystko" || tryb === "lotny") { const n = testy; testLotny(ok); console.log(`════════ LOTNY BRAMKARZ (hala): ${testy - n} sprawdzeń ════════`); }
if (tryb === "wszystko" || tryb === "rekawice") console.log(`════════ ${sprawdzRekawice(ok)} ════════`);
if (tryb === "wszystko" || tryb === "sponsorzy") console.log(`════════ ${sprawdzSponsorow(ok)} ════════`);
if (tryb === "wszystko" || tryb === "bielizna") console.log(`════════ ${sprawdzBielizneFP(ok)} ════════`);
for (const [nz, f] of Object.entries(T)) if (tryb === "wszystko" || tryb === nz) f(K);
// 2.2.0: maska ochronna (reguła i skorupa 3D), brak biżuterii na modelach meczu, getr nad brzegiem znika także w deszczu
async function stroj3d() {
  if (tryb === "wszystko" || tryb === "kompletyFP") console.log(`════════ ${await sprawdzKompletyFP(ok)} ════════`);
  if (tryb === "wszystko" || tryb === "lajkryRuch") console.log(`════════ ${await sprawdzLajkryRuch(ok)} ════════`);
  if (tryb === "wszystko" || tryb === "strojeEuro") console.log(`════════ ${sprawdzStrojeEuro(ok)} ════════`);
  if (tryb === "wszystko" || tryb === "wzoryMeczu") console.log(`════════ ${await sprawdzWzoryMeczu(ok)} ════════`); // SK1: wzór z danych = wzór na koszulce w trzech dyscyplinach
  if (tryb === "wszystko" || tryb === "kolnierzSzyja") console.log(`════════ ${await sprawdzKolnierzSzyja(ok)} ════════`);
  if (tryb === "wszystko" || tryb === "bramkarzeKadr") console.log(`════════ ${await sprawdzBramkarzeKadr(ok)} ════════`);
  if (tryb === "wszystko" || tryb === "piersLekka") console.log(`════════ ${await sprawdzPiersLekka(ok)} ════════`);
  if (tryb === "wszystko" || tryb === "rzutKlatki") console.log(`════════ ${await sprawdzRzutKlatki(ok)} ════════`);
  if (tryb === "wszystko" || tryb === "wymiana") console.log(`════════ ${await sprawdzWymiane(ok)} ════════`);
  if (tryb === "wszystko" || tryb === "nadgarstek") console.log(`════════ ${await sprawdzNadgarstek(ok)} ════════`);
  if (tryb === "wszystko" || tryb === "kostka") console.log(`════════ ${await sprawdzKostke(ok)} ════════`);
  if (tryb === "wszystko" || tryb === "barwyFP") console.log(`════════ ${sprawdzBarwyFP(ok)} ════════`);
  if (tryb === "wszystko" || tryb === "odziez") console.log(`════════ ${await sprawdzOdziez(ok)} ════════`);
  if (tryb === "wszystko" || tryb === "brud") console.log(`════════ ${await sprawdzBrud(ok)} ════════`);
  if (tryb === "wszystko" || tryb === "feta") console.log(`════════ ${await sprawdzFete(ok)} ════════`);
  if (tryb === "wszystko" || tryb === "dopasowanie") console.log(`════════ ${await sprawdzDopasowanie(ok)} ════════`);
  if (tryb === "wszystko" || tryb === "rece") console.log(`════════ ${await sprawdzRece(ok)} ════════`);
  if (tryb === "wszystko" || tryb === "przodStroju") console.log(`════════ ${await sprawdzPrzodStroju(ok)} ════════`);
  if (tryb === "wszystko" || tryb === "sedziaNapisy") console.log(`════════ ${await sprawdzSedziegoINapisy(ok)} ════════`);
  if (tryb === "wszystko" || tryb === "pas") console.log(`════════ ${await sprawdzPasKoszulki(ok, tryb === "pas" ? 200 : 60)} ════════`); // BL2
  if (tryb === "wszystko" || tryb === "ruchStroju") sprawdzRuchStroju(ok);
  if (tryb === "wszystko" || tryb === "pas") console.log(`════════ ${await sprawdzLuzSpodenek(ok)} ════════`); // luźny krój spodenek
  if (tryb === "wszystko" || tryb === "przyleganie") console.log(`════════ ${await sprawdzPrzyleganie(ok)} ════════`);
  if (tryb !== "wszystko" && tryb !== "maska") return;
  console.log(`════════ ${await sprawdzMaske(ok)} ════════`);
  const zr = (f: string) => fs.readFileSync(new URL(`../../src/ui/three/${f}`, import.meta.url), "utf8");
  ok(!/kolczyk|lancuszek|obraczk/i.test(zr("twarzModelu.ts") + zr("sprzet3d.ts") + zr("pilkarzModel.ts")), "biżuteria na modelu meczowym (kolczyki tylko na portrecie)");
  ok(/if \(getrSkora\) discard;/.test(zr("pilkarzModel.ts")) && !/vec3\(-1\.0\)/.test(zr("pilkarzModel.ts")), "getr: znacznik odsłonięcia skóry nie może być kolorem (mokra tkanina: pow z liczby ujemnej = biała plama na kolanie)");
}
void stroj3d().then(() => {
for (const p of przyklady) console.log("  ✗ " + p);
console.log(`\n${bledy ? "✗" : "✓"} testów: ${testy}, błędów: ${bledy}`);
process.exit(bledy ? 1 : 0);
});
