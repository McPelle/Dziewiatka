// Tester generatora ubioru (src/engine/generatorUbioru): warstwy pogodowe, getry bez stopy + skarpety, ławka i sztab.
// Uruchom: npx tsx scripts/ubior/tester.ts [zawodnicy|progi|determinizm|lawka|wszystko] [--sciezek=N]
// Sprawdza na WSZYSTKICH klubach świata (+ ścieżki), reprezentacjach (Polska + zagraniczne) i kompletach (pole + bramkarskie):
//  • zgodność kolorów z IFAB 4 (termo = kolor rękawa, lajkry = kolor spodenek, taśma = kolor getra, UEFA: skarpeta w kolorze getra),
//  • 100% getrów bez stopy + widoczna skarpeta antypoślizgowa, 0 kominów (zakaz od 2011),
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
  zdarzenieStrefy, instruujacy, ZASADY_STREFY, wierzchRezerwowego, type StrojUbioru, type WarunkiUbioru, type RolaUbioru, type Organizator, type RozgrywkiLawki,
} from "../../src/engine/generatorUbioru";
import { roznica } from "../../src/engine/generatorUbioru/wspolne";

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
      ok(ub.getry.bezStopy && ub.skarpety.widoczne && ub.skarpety.antyposlizgowe, `${k.opis}: brak getrów bez stopy/skarpety`);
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

const K = komplety();
const T: Record<string, (k: Kompl[]) => void> = { zawodnicy, progi, determinizm, lawka };
for (const [nz, f] of Object.entries(T)) if (tryb === "wszystko" || tryb === nz) f(K);
for (const p of przyklady) console.log("  ✗ " + p);
console.log(`\n${bledy ? "✗" : "✓"} testów: ${testy}, błędów: ${bledy}`);
process.exit(bledy ? 1 : 0);
