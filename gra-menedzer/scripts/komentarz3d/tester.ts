// Tester komentarza meczu 3D (łatka 1.8): symuluje 90 minut zdarzeń silnika 3D (kopnięcia, okazje, strzały, parady,
// słupki, gole, faule, kartki, zmiany, przerwa, koniec) i sprawdza, czy komentarz:
//  • komentuje każdego gola, kartkę czerwoną, karny, przerwę i koniec (ważne chwile zawsze),
//  • nie powtarza tego samego zdania w oknie 30 wypowiedzi i ma dużo różnych zdań,
//  • nie zostawia dziur w zdaniach ({pole}, „undefined”, podwójne spacje),
//  • odmienia nazwiska (dopełniacz/narzędnik) i nazwy drużyn,
//  • nie zagaduje meczu (średni odstęp między zdaniami ≥ 4 s, drobiazgi nie zagłuszają ważnych chwil),
//  • działa tak samo z wyłącznikiem trybu i bez nazwisk (szablony bez pól).
// Do tego test „atmosfery” dźwięku wg szczebla (ui/dzwiek/atmosfera.ts) i wyboru głosu (ui/komentarz3d/wyborGlosu.ts).
// Uruchom: npx tsx scripts/komentarz3d/tester.ts [--pokaz]
import { Komentator, type OsobaKomentarza, type Wypowiedz } from "../../src/ui/komentarz3d/komentator";
import { FRAZY } from "../../src/ui/komentarz3d/frazy";
import { BezPowtorzen, losZ } from "../../src/ui/komentarz3d/bezPowtorzen";
import { ocenGlos, wybierzGlos } from "../../src/ui/komentarz3d/wyborGlosu";
import { atmosferaMeczu } from "../../src/ui/dzwiek/atmosfera";
import type { Strona, Zdarzenie3D } from "../../src/ui/three/zdarzenia3d";

let bledy = 0, testy = 0;
const ok = (w: boolean, opis: string) => { testy++; if (!w) { bledy++; console.log("  ✗", opis); } };
const POKAZ = process.argv.includes("--pokaz");

const NAZW = ["Kowalski", "Wieczorek", "Nowak", "Zieliński", "Stępień", "Kozieł", "Kubala", "Lewandowski", "Mróz", "Wójcik", "Dudek", "Szymański", "Kamiński", "Pawlak", "Sobczak", "Wróbel", "Majewski", "Olszewski", "Jabłoński", "Krawczyk", "Grabowski", "Silva"];
const osoby = new Map<string, OsobaKomentarza>();
NAZW.forEach((n, i) => osoby.set(`z${i}`, { imie: "Jan", nazwisko: n, kraj: n === "Silva" ? "Brazylia" : "Polska", strona: i < 11 ? "dom" : "gosc", bramkarz: i === 0 || i === 11 }));
const druzyna = (s: Strona) => [...osoby.entries()].filter(([, o]) => o.strona === s && !o.bramkarz).map(([id]) => id);

function mecz(ziarno: number, o: { bezNazwisk?: boolean; poziom?: number; widzow?: number; pojemnosc?: number; uefa?: boolean } = {}) {
  const wyp: Wypowiedz[] = [];
  const k = new Komentator({
    osoba: (id) => (o.bezNazwisk ? undefined : osoby.get(id)), bramkarz: (s) => (s === "dom" ? "z0" : "z11"),
    druzyny: { dom: "Lech Poznań", gosc: "Pogoń Szczecin" }, poziom: o.poziom ?? 1, widzow: o.widzow ?? 38000, pojemnosc: o.pojemnosc ?? 42000, uefa: o.uefa, ziarno, liniowi: true,
  }, (w) => wyp.push(w));
  const L = losZ(ziarno * 7 + 1);
  const wybierz = <T,>(t: T[]) => t[Math.floor(L() * t.length)];
  let t = 0, gd = 0, gg = 0, gole = 0, czerwone = 0, karne = 0;
  const nad = (z: Zdarzenie3D) => k.przyjmij(z, t);
  nad({ typ: "gwizdek", rodzaj: "start" });
  for (let min = 1; min <= 90; min++) {
    const polowa = min > 45 ? 2 : 1;
    nad({ typ: "minuta", min, polowa, gd, gg, dom: "Lech Poznań", gosc: "Pogoń Szczecin", wazne: min === 46 ? undefined : undefined });
    if (min === 45) { t += 1000; nad({ typ: "minuta", min: 45, polowa: 1, gd, gg, dom: "", gosc: "", wazne: "przerwa" }); }
    let s: Strona = L() < 0.5 ? "dom" : "gosc";
    const n = 3 + Math.floor(L() * 9);
    let kto = wybierz(druzyna(s));
    for (let i = 0; i < n; i++) {
      t += 600 + L() * 2200; k.tik(t);
      if (L() < 0.14) { s = s === "dom" ? "gosc" : "dom"; }
      const doKogo = wybierz(druzyna(s));
      const r = L();
      nad({ typ: "kopniecie", rodzaj: r < 0.12 ? "dlugie" : r < 0.3 ? "prowadzenie" : "podanie", kto, strona: s, x: 0, z: 0, sila: 0.4, doKogo });
      kto = doKogo;
    }
    const z = L();
    t += 800;
    if (z < 0.22) { // akcja pod bramką
      nad({ typ: "okazja", kto, strona: s, x: 40, z: 0, dystans: 14 }); t += 700;
      nad({ typ: "kopniecie", rodzaj: "strzal", kto, strona: s, x: 40, z: 0, sila: 1 }); t += 600;
      const w = L();
      if (w < 0.2) { if (s === "dom") gd++; else gg++; gole++; nad({ typ: "gol", strona: s, kto, asysta: wybierz(druzyna(s)), karny: false, glowka: L() < 0.2, dystans: L() * 28, gd, gg, min }); t += 9000; }
      else if (w < 0.45) nad({ typ: "odcinek", zd: "obrona", kto: s === "dom" ? "z11" : "z0", poprzedni: kto, strona: s, x: 50, z: 0 });
      else if (w < 0.55) { nad({ typ: "kontakt", powierzchnia: L() < 0.5 ? "slupek" : "poprzeczka", x: 52, y: 1, z: 3, v: 20 }); nad({ typ: "odcinek", zd: "slupek", kto, poprzedni: kto, strona: s, x: 52, z: 0 }); }
      else nad({ typ: "odcinek", zd: "strzal", kto, poprzedni: kto, strona: s, x: 52, z: 0, dystans: L() * 30 });
    } else if (z < 0.32) { nad({ typ: "odcinek", zd: "faul", kto, strona: s, x: 10, z: 0 }); t += 500; nad({ typ: "odcinek", zd: "wolny", strona: s, x: 10, z: 0, dystans: 20 + L() * 40 }); }
    else if (z < 0.38) nad({ typ: "odcinek", zd: "rozny", strona: s, x: 52, z: 30 });
    else if (z < 0.45) nad({ typ: "odcinek", zd: "aut", strona: s, x: 0, z: 34 });
    else if (z < 0.5) nad({ typ: "odcinek", zd: "spalony", kto, poprzedni: kto, strona: s, x: 30, z: 0 });
    else if (z < 0.53) nad({ typ: "kartka", kolor: "zolta", kto, strona: s });
    else if (z < 0.535) { czerwone++; nad({ typ: "kartka", kolor: "czerwona", kto, strona: s }); }
    else if (z < 0.545) { karne++; nad({ typ: "odcinek", zd: "karny", strona: s, x: 41, z: 0 }); }
    else if (z < 0.56 && min > 55) nad({ typ: "zmiana", wchodzi: wybierz(druzyna(s)), schodzi: kto, strona: s, kontuzja: L() < 0.3 });
    t += 2000 + L() * 4000; k.tik(t);
  }
  t += 1500; nad({ typ: "minuta", min: 90, polowa: 2, gd, gg, dom: "", gosc: "", wazne: "koniec" });
  return { wyp, k, gole, czerwone, karne, czas: t };
}

console.log("• komentarz: długi mecz, ważne chwile, różnorodność, poprawność zdań");
let wszystkie = 0, rozne = new Set<string>();
for (const ziarno of [1, 2, 3, 4, 5, 6, 7, 8]) {
  const { wyp, k, gole, czerwone, karne, czas } = mecz(ziarno);
  const kat = (c: string) => wyp.filter((w) => w.kat === c).length;
  const golKat = ["gol", "golBez", "golGlowka", "golDaleko", "golKarny", "dublet", "hattrick", "golKrzyk", "golSwoi", "golGosciChlodno"].reduce((s, c) => s + kat(c), 0);
  ok(golKat === gole, `ziarno ${ziarno}: każdy gol skomentowany (${golKat}/${gole})`);
  ok(kat("czerwona") === czerwone, `ziarno ${ziarno}: czerwone kartki (${kat("czerwona")}/${czerwone})`);
  ok(kat("karny") === karne, `ziarno ${ziarno}: rzuty karne (${kat("karny")}/${karne})`);
  ok(kat("przerwa") === 1 && kat("koniecWygrana") + kat("koniecRemis") === 1 && kat("start") === 1, `ziarno ${ziarno}: start, przerwa i koniec`);
  for (const w of wyp) {
    ok(!/[{}]|undefined|null|NaN|\s{2}|\s[,.!?]/.test(w.tekst), `zdanie bez dziur: „${w.tekst}”`);
    ok(w.tekst.length <= 70, `zdanie krótkie (napis ≤ 70 znaków): „${w.tekst}”`);
  }
  // bez powtórek w oknie 30 wypowiedzi
  let powt = 0;
  wyp.forEach((w, i) => { if (wyp.slice(Math.max(0, i - 30), i).some((x) => x.tekst === w.tekst)) powt++; });
  if (powt) wyp.forEach((w, i) => { if (wyp.slice(Math.max(0, i - 30), i).some((x) => x.tekst === w.tekst)) console.log("    powt:", w.kat, w.tekst); });
  ok(powt === 0, `ziarno ${ziarno}: brak powtórzeń w oknie 30 zdań (powtórzeń: ${powt})`);
  // tempo: nie zagaduje
  const sr = czas / 1000 / Math.max(1, wyp.length);
  ok(sr >= 4, `ziarno ${ziarno}: średni odstęp ${sr.toFixed(1)} s ≥ 4 s`);
  ok(wyp.length >= 60, `ziarno ${ziarno}: komentarz żyje (${wyp.length} zdań w meczu)`);
  // kolejne zdania nie zaczynają się tym samym słowem (poza ważnymi chwilami)
  let tenSam = 0; for (let i = 1; i < wyp.length; i++) { const a = wyp[i - 1].tekst.split(/\s/)[0].toLowerCase(), b = wyp[i].tekst.split(/\s/)[0].toLowerCase(); if (a === b && wyp[i].prio < 8) tenSam++; }
  ok(tenSam <= 1, `ziarno ${ziarno}: różne początki kolejnych zdań (${tenSam} wyjątków)`);
  wszystkie += wyp.length; wyp.forEach((w) => rozne.add(w.tekst));
  if (ziarno === 1) console.log(`  ziarno 1: ${wyp.length} zdań, ${new Set(wyp.map((w) => w.tekst)).size} różnych, kategorie: ${JSON.stringify(k.statystyka)}`);
  if (POKAZ && ziarno === 1) for (const w of wyp.slice(0, 60)) console.log(`   [${(w.t / 1000).toFixed(0).padStart(4)} s p${w.prio}] ${w.tekst}`);
}
console.log(`  8 meczów: ${wszystkie} zdań, ${rozne.size} różnych (${(rozne.size / wszystkie * 100).toFixed(0)}%)`);
ok(rozne.size / wszystkie > 0.35, "różnorodność > 35% różnych zdań w 8 meczach");

console.log("• odmiana nazwisk i drużyn");
{
  const { wyp } = mecz(11);
  const teksty = wyp.map((w) => w.tekst).join(" | ");
  ok(/Lecha|Pogoni/.test(teksty), "dopełniacz drużyn (Lecha / Pogoni)");
  ok(/Kowalskiego|Wieczorka|Nowaka|Zielińskiego|Stępnia|Kozła|Kubali|Lewandowskiego|Wójcika|Dudka|Szymańskiego|Kamińskiego|Pawlaka|Sobczaka|Wróbla|Majewskiego|Olszewskiego|Jabłońskiego|Krawczyka|Grabowskiego|Silvy/.test(teksty), "dopełniacz nazwisk");
  ok(!/Lech Poznania|Kowalskia|Nowaka Nowak/.test(teksty), "bez błędnych form");
}
console.log("• bez nazwisk (np. zawodnik spoza bazy) — szablony bez pól");
{
  const { wyp, gole } = mecz(21, { bezNazwisk: true });
  ok(wyp.every((w) => !/[{}]|undefined/.test(w.tekst)), "zdania pełne bez nazwisk");
  const golKat = wyp.filter((w) => /^gol|dublet|hattrick/.test(w.kat)).length;
  ok(golKat === gole, `gole skomentowane bez nazwisk (${golKat}/${gole})`);
}
console.log("• atmosfera wg szczebla w ciszy (klasa C, Ekstraklasa, UEFA)");
{
  const c = mecz(31, { poziom: 9, widzow: 40, pojemnosc: 200 }).wyp.map((w) => w.kat);
  const e = mecz(31, { poziom: 1, widzow: 40000, pojemnosc: 42000 }).wyp.map((w) => w.kat);
  const u = mecz(31, { poziom: 1, widzow: 40000, pojemnosc: 42000, uefa: true }).wyp.map((w) => w.kat);
  ok(c.includes("ciszaNiskie") && !c.includes("ciszaPelne"), "klasa C: kameralnie, bez „pełnych trybun”");
  ok(e.includes("ciszaPelne") && !e.includes("ciszaNiskie"), "Ekstraklasa przy komplecie: pełne trybuny");
  const u2 = [32, 33].flatMap((z) => mecz(z, { poziom: 1, widzow: 40000, pojemnosc: 42000, uefa: true }).wyp.map((w) => w.kat)); // K6: większy słownik zmienia strumień losowy — 3 mecze
  ok([...u, ...u2].includes("ciszaUefa"), "puchary UEFA: pucharowy wieczór");
}
console.log("• moduł bez powtórzeń");
{
  const b = new BezPowtorzen(5);
  const pula = ["A {x}", "B {x}", "C {x}", "D", "E {y}"];
  const w: string[] = []; for (let i = 0; i < 8; i++) w.push(b.wybierz("t", pula, { x: "1" }) ?? "—");
  ok(new Set(w.slice(0, 4)).size === 4, `pierwsze 4 różne (${w.slice(0, 4).join(", ")})`);
  ok(!w.includes("E"), "szablon bez danych ({y}) nie wypada");
  ok(new BezPowtorzen(1).wybierz("x", FRAZY.gol, {}) === null, "kategoria z samymi polami bez danych → null (bez pustego zdania)");
}
console.log("• wybór polskiego głosu");
{
  const v = (name: string, lang = "pl-PL", localService = true) => ({ name, lang, localService, voiceURI: name, default: false });
  const glosy = [v("Microsoft Paulina - Polish (Poland)"), v("Google polski", "pl-PL", false), v("Microsoft Marek Online (Natural) - Polish (Poland)", "pl-PL", false), v("Samantha", "en-US"), v("eSpeak Polish", "pl")];
  const w = wybierzGlos(glosy);
  ok(w?.glos.name.includes("Marek Online (Natural)") === true, `najlepszy: naturalny męski (${w?.glos.name})`);
  ok(w?.jakosc === "dobra", "naturalny głos oceniony jako dobry");
  ok(ocenGlos(v("eSpeak Polish", "pl")).jakosc === "slaba", "eSpeak — słaby");
  ok(ocenGlos(v("Microsoft Paulina - Polish (Poland)")).jakosc === "slaba", "Paulina (stary SAPI) — słaby");
  ok(wybierzGlos([v("Samantha", "en-US")]) === null, "brak polskiego → brak głosu (napisy)");
  const z = wybierzGlos([v("Zosia", "pl-PL"), v("Zosia (ulepszona)", "pl-PL")]);
  ok(z?.glos.name === "Zosia (ulepszona)" && z.jakosc === "dobra", "iOS: wersja ulepszona przed podstawową");
}
console.log("• atmosfera dźwięku wg szczebla i frekwencji");
{
  const C = atmosferaMeczu({ poziom: 9, pojemnosc: 200, widzow: 35 });
  const A = atmosferaMeczu({ poziom: 6, pojemnosc: 1500, widzow: 400 });
  const E = atmosferaMeczu({ poziom: 1, pojemnosc: 42000, widzow: 38000 });
  const U = atmosferaMeczu({ poziom: 1, pojemnosc: 42000, widzow: 41000, uefa: true });
  const P = atmosferaMeczu({ poziom: 1, pojemnosc: 42000, widzow: 3000 });
  ok(C.kategoria === "kameralna" && !C.mlyn && C.zapal < 0.15, `klasa C: kameralnie (${JSON.stringify(C)})`);
  ok(A.zapal > C.zapal && A.zapal < E.zapal, "A-klasa między C a Ekstraklasą");
  ok(E.mlyn && E.kategoria === "pelna", `Ekstraklasa przy komplecie: młyn, pełna (${E.kategoria})`);
  ok(U.zapal > E.zapal && U.kategoria === "europejska", `UEFA głośniej niż liga (${U.zapal.toFixed(2)} > ${E.zapal.toFixed(2)})`);
  ok(P.zapal < E.zapal && P.kategoria === "pustawa", `pusta Ekstraklasa ciszej (${P.kategoria})`);
}
console.log(`\n${testy - bledy}/${testy} OK${bledy ? ` — ${bledy} BŁĘDÓW` : ""}`);
process.exit(bledy ? 1 : 0);
