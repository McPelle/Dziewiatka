// Tester K7 + K8 komentarza: kontekst z danych gry (tabela, forma, serie, rewanż, nowi, kariera gracza, taktyka menedżera)
// i przepisy ze źródłem (IFAB / PZPN), akumulacja żółtych z ewidencji silnika (K8). Uruchom: npx tsx scripts/komentarz3d/tester-kontekst.ts  (GADAJ=1 — każda kontrola)
import { ustawZiarno } from "../testy-gry/srodowisko";
import "../../src/engine/osobyGenerowane/realne";
import { nowaGra, tabelaLigi } from "../../src/engine/swiat";
import { ustawPorePowitania, wieczorPowitania } from "../../src/ui/komentarz3d/poraPowitania";
import { skutekZoltejLigowej } from "../../src/engine/przepisyPzpn/kartki";
import { PAUZA_ZA_NAPOMNIENIA } from "../../src/engine/generatorDyscypliny/przepisy";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { SCIEZKI } from "../../src/data/sciezki";
import { duetMeczu, faktyKadry, faktyMeczu, jubileusz, stawkaRozgrywek, type FaktMeczu } from "../../src/ui/komentarz3d/duet";
import { Komentator, type Wypowiedz } from "../../src/ui/komentarz3d/komentator";
import { ZDANIA_DUETU } from "../../src/ui/komentarz3d/frazyOdmiana";
import { ZRODLA_ZDAN, TWIERDZENIE_O_PRZEPISIE } from "../../src/ui/komentarz3d/zrodla";
import { wymowaNazwiska, tekstDoWymowy } from "../../src/ui/komentarz3d/wymowa";
import { skladObsady, rundaPP } from "../../src/engine/generatorSedziow/zasady";
import { reakcjaTrybun, emocjaZTrybunami } from "../../src/ui/komentarz3d/trybuny";
import { trybGlosuB, neuronowoWTrybie } from "../../src/ui/komentarz3d/etapGlosuB";
import { readFileSync } from "node:fs";
import { glosDlaOsoby, parametryWypowiedzi, SPOKOJNE } from "../../src/ui/komentarz3d/wyborGlosu";
import type { StanGry } from "../../src/engine/types";
import type { Zdarzenie3D } from "../../src/ui/three/zdarzenia3d";
import * as fs from "node:fs";

let testy = 0, bledy = 0;
const ok = (w: boolean, opis: string) => { testy++; if (!w) { bledy++; console.log("  ✗", opis); } else if (process.env.GADAJ) console.log("  ✓", opis); };

/** Mecz syntetyczny: 90 minut, zdarzenia z listy (minuta → zdarzenie), tik zegara jak w widoku. */
function mecz(o: { poziom?: number; fakty?: FaktMeczu[]; puchar?: ConstructorParameters<typeof Komentator>[0]["puchar"]; var?: boolean; kraje?: Record<string, string>; przerwa?: boolean; widzow?: number; derby?: boolean; dyscyplina?: "futsal" | "plaza"; konc?: [number, number]; zd?: Record<number, Zdarzenie3D[]>; ziarno?: number; rozgrywki?: "liga" | "uefa"; osoby?: Record<string, "dom" | "gosc"> }) {
  const duet = duetMeczu({ dom: "Lech Poznań", gosc: "Pogoń Szczecin", poziom: o.poziom ?? 1, rozgrywki: o.rozgrywki ?? "liga", dyscyplina: o.dyscyplina });
  const wyp: Wypowiedz[] = [];
  const kom = new Komentator({ osoba: (id) => (o.osoby?.[id] ? { imie: "Jan", nazwisko: id === "z1" ? "Nowak" : id === "z3" ? "Schweinsteiger" : "Kowal", kraj: o.kraje?.[id], strona: o.osoby[id] } : undefined), bramkarz: () => undefined,
    druzyny: { dom: "Lech Poznań", gosc: "Pogoń Szczecin" }, poziom: o.poziom ?? 1, widzow: o.widzow ?? 5000, derby: o.derby, pojemnosc: 10000, ziarno: o.ziarno ?? 7, duet, fakty: o.fakty, liniowi: true, puchar: o.puchar, var: o.var }, (w) => wyp.push(w));
  let t = 0, gd = 0, gg = 0;
  kom.przyjmij({ typ: "gwizdek", rodzaj: "start" }, t);
  for (let min = 1; min <= 90; min++) {
    t += 9000;
    kom.przyjmij({ typ: "minuta", min, polowa: min > 45 ? 2 : 1, gd, gg, dom: "", gosc: "" }, t);
    if (min === 45 && o.przerwa) { t += 1000; kom.przyjmij({ typ: "minuta", min, polowa: 1, gd, gg, dom: "", gosc: "", wazne: "przerwa" }, t); }
    for (const z of o.zd?.[min] ?? []) { if (z.typ === "gol") { gd = z.gd; gg = z.gg; } kom.przyjmij(z, t); }
    for (let k = 0; k < 36; k++) { t += 250; kom.tik(t); }
  }
  kom.przyjmij({ typ: "minuta", min: 90, polowa: 2, gd, gg, dom: "", gosc: "", wazne: "koniec" }, t + 1000);
  for (let k = 0; k < 100; k++) { t += 250; kom.tik(t + 1000); }
  return wyp;
}

console.log("• K7: fakty z danych gry (świat po 8 kolejkach)");
let s: StanGry;
{
  ustawZiarno(4242);
  s = nowaGra("Tester", SCIEZKI.find((x) => x.id === "krakow-i")!);
  const lg = s.ligi[2];
  rozpocznijKariere(s, lg.kluby[0]);
  for (let i = 0; i < 80 && s.kolejka < 8 && !s.koniecSezonu; i++) dalejDzien(s);
  const liga = s.ligi.find((l) => l.kluby.includes(s.mojKlub))!;
  const tab = tabelaLigi(s, liga);
  const para = liga.terminarz[s.kolejka]?.find(([d, g]) => s.kluby[d] && s.kluby[g])!;
  const [dom, gosc] = para;
  const f = faktyMeczu(s, dom, gosc);
  ok(s.kolejka >= 6 && f.length >= 2, `fakty meczu po ${s.kolejka} kolejkach: ${f.map((x) => x.kat).join(", ")}`);
  ok(JSON.stringify(f) === JSON.stringify(faktyMeczu(s, dom, gosc)), "fakty deterministyczne (bez losowania)");
  // tabela: miejsce = indeks w tabeli silnika
  for (const x of f.filter((x) => x.kat === "kTabela" || x.kat === "kLider" || x.kat === "kOstatni")) {
    const id = x.strona === "dom" ? dom : gosc, i = tab.findIndex((w) => w.klubId === id);
    ok(x.kat === "kLider" ? i === 0 : x.kat === "kOstatni" ? i === tab.length - 1 : x.pola.m === String(i + 1), `tabela z silnika: ${x.kat} ${x.pola.m ?? ""} = miejsce ${i + 1}`);
  }
  // forma i serie z wyników ligi (przeliczone niezależnie)
  const formaW = (liga: (typeof s.ligi)[number], id: string) => { const out: string[] = []; for (let k = s.kolejka - 1; k >= 0; k--) { const w = liga.wyniki[k]?.find((x) => x && (x.dom === id || x.gosc === id)); if (!w || w.anulowany) continue; const a = w.dom === id ? w.gd : w.gg, b = w.dom === id ? w.gg : w.gd; out.push(a > b ? "W" : a === b ? "R" : "P"); } return out; };
  let serii = 0;
  // próba: wszystkie ligi świata (jedna liga po 7–8 kolejkach może akurat nie mieć serii — zależy od wylosowanych wyników)
  for (const liga of s.ligi) for (const kl of liga.kluby) {
    const fk = faktyMeczu(s, kl, liga.kluby.find((x) => x !== kl)!), fr = formaW(liga, kl);
    const sw = fk.find((x) => x.kat === "kSeriaW" && x.strona === "dom");
    if (sw) { serii++; ok(fr.slice(0, Number(sw.pola.n)).every((x) => x === "W") && fr[Number(sw.pola.n)] !== "W", `seria zwycięstw z wyników (${sw.pola.n})`); }
    const sp = fk.find((x) => x.kat === "kSeriaP" && x.strona === "dom");
    if (sp) { serii++; ok(fr.slice(0, Number(sp.pola.n)).every((x) => x === "P") && fr[Number(sp.pola.n)] !== "P", `seria porażek z wyników (${sp.pola.n})`); }
  }
  ok(serii >= 1, `serie wykryte w ligach świata (${serii})`);
  // bieżąca kolejka nie zdradza wyniku: fakty liczą tylko mecze przed nią
  const zKolejka = structuredClone(s); for (const l of zKolejka.ligi) l.wyniki = [];
  ok(faktyMeczu(zKolejka, dom, gosc).every((x) => !/^k(Seria|Forma|Rewanz|Lider|Ostatni|Tabela)/.test(x.kat)), "bez rozegranych meczów brak faktów z tabeli i wyników (nic nie zmyślamy)");
  // taktyka menedżera (kariera menedżera) i kariera zawodnika
  const mojRywal = liga.kluby.find((x) => x !== s.mojKlub)!;
  const fm = faktyMeczu(s, s.mojKlub, mojRywal);
  ok(fm.some((x) => x.kat === "kTaktyka" && x.pola.f === s.taktyka.formacja && x.strona === "dom"), `menedżer: ustawienie z taktyki gracza (${s.taktyka.formacja})`);
  const sz = structuredClone(s) as StanGry; const zid = Object.values(sz.zawodnicy).find((z) => z.klubId === sz.mojKlub && z.mecze > 0)!.id;
  sz.karieraZawodnika = { zawodnikId: zid } as never;
  const fz = faktyMeczu(sz, sz.mojKlub, mojRywal);
  const kg = fz.find((x) => x.kat === "kGracz");
  ok(!!kg && kg.osoba === zid && kg.pola.n === String(sz.zawodnicy[zid].mecze) && kg.pola.t === String(sz.zawodnicy[zid].gole) && !fz.some((x) => x.kat === "kTaktyka"), `zawodnik: bilans piłkarza gracza z silnika (mecze ${kg?.pola.n}, gole ${kg?.pola.t}), bez taktyki menedżera`);
  // komentator mówi fakty i nie mówi o zawodniku spoza kadry meczu
  const wyp = mecz({ poziom: 3, fakty: [...f, { kat: "kNowy", strona: "dom", osoba: "spoza", pola: {}, waga: 99 }] });
  const k7 = wyp.filter((w) => /^k[A-Z]/.test(w.kat));
  ok(k7.length >= 2 && k7.length <= f.length, `komentarz używa faktów z gry: ${k7.length} (${k7.map((w) => w.tekst).slice(0, 3).join(" | ")})`);
  ok(!k7.some((w) => w.kat === "kNowy"), "fakt o zawodniku spoza kadry meczu pominięty");
  ok(new Set(k7.map((w) => w.kat + (w.tekst))).size === k7.length, "każdy fakt najwyżej raz w meczu");
  const wypZ = mecz({ poziom: 3, fakty: [{ kat: "kGracz", strona: "dom", osoba: "z1", pola: { n: "7", t: "3" }, waga: 9 }], osoby: { z1: "dom" } });
  const g = wypZ.find((w) => w.kat === "kGracz");
  ok(!!g && /Nowak/.test(g.tekst) && /7/.test(g.tekst) && /3/.test(g.tekst), `kariera zawodnika: komentarz o piłkarzu gracza z liczbami z silnika (${g?.tekst})`);
  const liczbyObce = k7.filter((w) => (w.tekst.match(/\d+/g) ?? []).some((n) => !f.some((x) => Object.values(x.pola).some((v) => v.includes(n)))));
  ok(!liczbyObce.length, `liczby w zdaniach K7 tylko z pól silnika${liczbyObce.length ? ": " + liczbyObce[0].tekst : ""}`);
}

console.log("• K8: przepisy ze źródłem (IFAB / PZPN), raz w meczu, bez hali i plaży");
{
  const k8 = ["ePrzepisSpalony", "ePrzepisMur", "ePrzepisRozny", "ePrzepisAut", "ePrzepisKarny", "eDrugaZolta", "eVar"];
  const zd = ZDANIA_DUETU as Record<string, readonly string[]>;
  ok(k8.every((k) => !!ZRODLA_ZDAN[k] && /IFAB|PZPN/.test(ZRODLA_ZDAN[k].organ) && zd[k]?.length >= 2), "każdy przepis K8: organ, źródło i co najmniej 2 zdania");
  ok(k8.every((k) => zd[k].every((t) => TWIERDZENIE_O_PRZEPISIE.test(t))), "zdania K8 rozpoznawane jako twierdzenia o przepisach (test KROK 0)");
  const readme = fs.readFileSync("src/ui/komentarz3d/README.md", "utf8");
  ok(k8.every((k) => readme.includes(k)), "README: KROK 0 — każdy przepis K8 z organem i źródłem");
  const zdarzenia = (): Record<number, Zdarzenie3D[]> => {
    const o: Record<number, Zdarzenie3D[]> = {};
    for (let m = 5; m <= 85; m += 4) o[m] = [
      { typ: "odcinek", zd: "spalony", kto: "z1", poprzedni: "z1", strona: "dom", x: 0, z: 0 },
      { typ: "odcinek", zd: "wolny", strona: "gosc", x: 0, z: 0, dystans: 22 },
      { typ: "odcinek", zd: "rozny", strona: "dom", x: 0, z: 0 },
    ];
    o[21].push({ typ: "kartka", kolor: "zolta", kto: "z2", strona: "gosc" }); o[61].push({ typ: "kartka", kolor: "czerwona", kto: "z2", strona: "gosc" });
    o[33].push({ typ: "gol", strona: "dom", kto: "z1", karny: false, glowka: false, dystans: 10, gd: 1, gg: 0, min: 33 });
    return o;
  };
  let razy = 0, var1 = 0, var4 = 0, druga = 0, wiele = 0;
  for (let z = 1; z <= 30; z++) {
    const w = mecz({ poziom: 1, zd: zdarzenia(), ziarno: z, osoby: { z1: "dom", z2: "gosc" } });
    const p = w.filter((x) => k8.includes(x.kat)); razy += p.length;
    if (p.some((x) => x.kat === "eVar")) var1++;
    if (p.some((x) => x.kat === "eDrugaZolta")) druga++;
    if (new Set(p.map((x) => x.kat)).size !== p.length) wiele++;
    if (mecz({ poziom: 4, zd: zdarzenia(), ziarno: z, osoby: { z1: "dom", z2: "gosc" } }).some((x) => x.kat === "eVar")) var4++;
  }
  ok(razy >= 30, `ekspert wyjaśnia przepisy po zdarzeniach (${razy} wyjaśnień w 30 meczach)`);
  ok(!wiele, "każdy przepis najwyżej raz w meczu (bez wykładu)");
  ok(var1 >= 5 && var4 === 0, `VAR tylko w lidze na szczeblu 1 (${var1}/30 na szczeblu 1, ${var4} niżej)`);
  ok(druga >= 10, `druga żółta → wyjaśnienie (${druga}/30)`);
  const hala = duetMeczu({ dom: "Lech Poznań", gosc: "Pogoń Szczecin", poziom: 1, rozgrywki: "liga", dyscyplina: "futsal" });
  const wh: Wypowiedz[] = []; const kh = new Komentator({ osoba: () => undefined, bramkarz: () => undefined, druzyny: { dom: "A", gosc: "B" }, poziom: 1, widzow: 1, pojemnosc: 1, ziarno: 1, duet: hala }, (w) => wh.push(w));
  kh.przyjmij({ typ: "gwizdek", rodzaj: "start" }, 0);
  for (let i = 1; i < 200; i++) { kh.przyjmij({ typ: "odcinek", zd: "spalony", kto: "x", strona: "dom", x: 0, z: 0 }, i * 9000); for (let k = 0; k < 36; k++) kh.tik(i * 9000 + k * 250); }
  ok(hala.profil.oprawa.streszczony ? !wh.some((x) => k8.includes(x.kat)) : true, "hala i plaża: bez przepisów piłki 11-osobowej");
}

console.log("• K8: akumulacja żółtych kartek — liczba i pauza tylko z ewidencji silnika (liga gracza)");
{
  // progi zgodne z rozliczeniem meczu na żywo (mecz.ts: z.kartki % 4 === 0 → pauza, od 12. — 2 mecze)
  ok(Array.from({ length: 20 }, (_, i) => i + 1).every((n) => PAUZA_ZA_NAPOMNIENIA.pauza(n) === (n % 4 === 0 ? (n >= 12 ? 2 : 1) : 0)), "progi PAUZA_ZA_NAPOMNIENIA = rozliczenie meczu (mecz.ts)");
  const kadra = s.kluby[s.mojKlub].zawodnicy.slice(0, 3); const [a, b, c] = kadra; const zA = s.zawodnicy[a], zB = s.zawodnicy[b], zC = s.zawodnicy[c];
  const kop = [zA.kartki, zB.kartki, zC.kartki];
  zA.kartki = 3; zB.kartki = 2; zC.kartki = 0;
  const eA = skutekZoltejLigowej(s, a), eB = skutekZoltejLigowej(s, b), eC = skutekZoltejLigowej(s, c);
  ok(eA?.n === 4 && eA.pauza === 1 && eB?.n === 3 && eB.pauza === 0 && eB.nastepna === 1 && eC?.n === 1 && eC.pauza === 0 && eC.nastepna === 0, `silnik: 3 ŻK + żółta → 4. i pauza 1; 2 ŻK → 3. bez pauzy (${JSON.stringify([eA, eB, eC])})`);
  zA.kartki = 11; ok(skutekZoltejLigowej(s, a)?.pauza === 2, "12. napomnienie — 2 mecze pauzy");
  zA.kartki = 3;
  const strony: Record<string, "dom" | "gosc"> = { [a]: "dom", [b]: "dom", [c]: "gosc" }, nazw: Record<string, string> = { [a]: "Nowak", [b]: "Kowal", [c]: "Wiśniewski" };
  const graj = (zs: ((id: string) => ReturnType<typeof skutekZoltejLigowej>) | undefined, kto: string, ziarno: number) => {
    const w: Wypowiedz[] = [];
    const kom = new Komentator({ osoba: (id) => (strony[id] ? { imie: "Jan", nazwisko: nazw[id], strona: strony[id] } : undefined), bramkarz: () => undefined,
      druzyny: { dom: "Lech Poznań", gosc: "Pogoń Szczecin" }, poziom: 3, widzow: 3000, pojemnosc: 8000, ziarno, duet: duetMeczu({ dom: "Lech Poznań", gosc: "Pogoń Szczecin", poziom: 3, rozgrywki: "liga" }), zolteSezonu: zs }, (x) => w.push(x));
    let t = 0; kom.przyjmij({ typ: "gwizdek", rodzaj: "start" }, t);
    for (let min = 1; min <= 30; min++) { t += 9000; kom.przyjmij({ typ: "minuta", min, polowa: 1, gd: 0, gg: 0, dom: "", gosc: "" }, t);
      if (min === 20) kom.przyjmij({ typ: "kartka", kolor: "zolta", kto, strona: strony[kto] }, t);
      for (let k = 0; k < 36; k++) { t += 250; kom.tik(t); } }
    return w;
  };
  const zs = (id: string) => skutekZoltejLigowej(s, id);
  let pauz = 0, zla = 0, krawedz = 0, bez = 0, bezDanych = 0;
  for (let z = 1; z <= 20; z++) {
    const wA = graj(zs, a, z), p = wA.find((x) => x.kat === "kPauzaZolte");
    if (p) { pauz++; if (!/\b4\./.test(p.tekst) || !/następnym meczu/.test(p.tekst) || !/Now/.test(p.tekst)) zla++; }
    const wB = graj(zs, b, z), kb = wB.find((x) => x.kat === "kZolteKrawedz");
    if (kb && /\b3\./.test(kb.tekst) && !wB.some((x) => x.kat === "kPauzaZolte")) krawedz++;
    if (graj(zs, c, z).some((x) => x.kat === "kPauzaZolte" || x.kat === "kZolteKrawedz")) bez++;
    if (graj(undefined, a, z).some((x) => x.kat === "kPauzaZolte" || x.kat === "kZolteKrawedz") || graj(() => null, a, z).some((x) => x.kat === "kPauzaZolte")) bezDanych++;
  }
  ok(pauz === 20 && !zla, `4. żółta → zdanie z liczbą z silnika i skutkiem „pauza w następnym meczu” (${pauz}/20, złych ${zla})`);
  ok(krawedz === 20, `3. żółta → „kolejna oznacza pauzę”, bez zdania o pauzie (${krawedz}/20)`);
  ok(bez === 0, `1. żółta (bez progu) → brak zdania o pauzie (${bez})`);
  ok(bezDanych === 0, `bez ewidencji ligowej (puchar, UEFA, kadra, hala) albo klasa bez pauz za żółte → nic o akumulacji (${bezDanych})`);
  const nk = readFileSync("src/ui/komentarz3d/NapisyKomentarza.tsx", "utf8");
  ok(/const ligowy = !m\.puchar && !m\.juniorzy && !o\.uefa && rodzaj\.rozgrywki === "liga"/.test(nk) && /zolteSezonu = ligowy \?/.test(nk), "NapisyKomentarza: ewidencja żółtych tylko w meczu ligowym ligi gracza");
  zA.kartki = kop[0]; zB.kartki = kop[1]; zC.kartki = kop[2];
}

console.log("• 2.1.27: powitanie wg pory sceny (dzień dobry / dobry wieczór) i kolejność: powitanie → pierwszy gwizdek");
{
  const PROF: [string, Parameters<typeof duetMeczu>[0]][] = [
    ["11×11 Ekstraklasa", { dom: "Lech Poznań", gosc: "Jagiellonia Białystok", poziom: 1, rozgrywki: "liga" }],
    ["11×11 klasa okręgowa", { dom: "Lech Poznań", gosc: "Pogoń Szczecin", poziom: 6, rozgrywki: "liga" }],
    ["11×11 UEFA", { dom: "Lech Poznań", gosc: "Pogoń Szczecin", poziom: 1, rozgrywki: "uefa" }],
    ["11×11 Puchar Polski", { dom: "Lech Poznań", gosc: "Pogoń Szczecin", poziom: 1, rozgrywki: "puchar", puchar: "STS Puchar Polski — 1/16 finału" }],
    ["hala", { dom: "Lech Poznań", gosc: "Pogoń Szczecin", poziom: 1, rozgrywki: "liga", dyscyplina: "futsal" }],
    ["plaża", { dom: "Lech Poznań", gosc: "Pogoń Szczecin", poziom: 1, rozgrywki: "liga", dyscyplina: "plaza" }],
  ];
  const start = (mp: Parameters<typeof duetMeczu>[0], wieczor: boolean | undefined, ziarno: number) => {
    const w: Wypowiedz[] = [];
    const kom = new Komentator({ osoba: () => undefined, bramkarz: () => undefined, druzyny: { dom: mp.dom, gosc: mp.gosc }, poziom: mp.poziom, widzow: 5000, pojemnosc: 10000, ziarno, duet: duetMeczu(mp), wieczor }, (x) => w.push(x));
    let t = 0; kom.przyjmij({ typ: "gwizdek", rodzaj: "start" }, t);
    for (let k = 0; k < 40; k++) { t += 250; kom.tik(t); }
    return w;
  };
  let zlaKolejnosc = 0, wieczorWDzien = 0, dzienWieczorem = 0, bezPory = 0, wieczorOk = 0, dzienOk = 0, startow = 0;
  for (const [, mp] of PROF) for (let z = 1; z <= 40; z++) for (const wcz of [true, false, undefined]) {
    const w = start(mp, wcz, z); const iz = w.findIndex((x) => x.kat.startsWith("zap_")), is = w.findIndex((x) => x.kat === "start");
    if (is >= 0) startow++;
    if (iz >= 0 && is >= 0 && iz > is) zlaKolejnosc++;
    const txt = w.map((x) => x.tekst).join(" ");
    if (wcz === false && /Dobry wieczór|wieczór/i.test(txt)) wieczorWDzien++;
    if (wcz === true && /Dzień dobry/.test(txt)) dzienWieczorem++;
    if (wcz === undefined && /Dobry wieczór|Dzień dobry/.test(txt)) bezPory++;
    if (wcz === true && /Dobry wieczór/.test(txt)) wieczorOk++;
    if (wcz === false && /Dzień dobry/.test(txt)) dzienOk++;
  }
  ok(startow === PROF.length * 120 && !zlaKolejnosc, `powitanie przed „Pierwszym gwizdkiem” we wszystkich dyscyplinach (${startow} startów, zła kolejność ${zlaKolejnosc})`);
  ok(!wieczorWDzien && !dzienWieczorem && !bezPory, `pora powitania zgodna ze sceną (wieczór w dzień ${wieczorWDzien}, dzień wieczorem ${dzienWieczorem}, bez pory ${bezPory})`);
  ok(wieczorOk > 0 && dzienOk > 0, `oba powitania występują (dobry wieczór ${wieczorOk}, dzień dobry ${dzienOk})`);
  // kariery: menedżer / własny klub / zawodnik — NapisyKomentarza (pora z warunków meczu na żywo), hala/plaża — kontekstKomentarzaFP
  const [d0, g0] = [s.mojKlub, Object.keys(s.kluby).find((k) => k !== s.mojKlub)!];
  const mm = { dom: { klubId: d0 }, gosc: { klubId: g0 } } as never;
  const zgrubna = wieczorPowitania(s, mm);
  ustawPorePowitania(d0, g0, { noc: false, wieczor: false }); const a1 = wieczorPowitania(s, mm);
  ustawPorePowitania(d0, g0, { noc: true, wieczor: false }); const a2 = wieczorPowitania(s, mm);
  ustawPorePowitania(d0, g0, { noc: false, wieczor: true }); const a3 = wieczorPowitania(s, mm);
  ok(typeof zgrubna === "boolean" && a1 === false && a2 === true && a3 === true && wieczorPowitania(s, mm, false) === false, `pora powitania z warunków meczu (dzień → false, noc/zachód → true; zapas z poraMeczu: ${zgrubna})`);
  const src = (f: string) => readFileSync(f, "utf8");
  ok(/ustawPorePowitania\(para\[0\], para\[1\], ust\)/.test(src("src/ui/MeczNaZywo.tsx")) && /wieczor: wieczorPowitania\(s, m, o\.wieczor\)/.test(src("src/ui/komentarz3d/NapisyKomentarza.tsx")), "MeczNaZywo → NapisyKomentarza: pora sceny w powitaniu (kariera menedżera, własny klub, zawodnik)");
  ok(!/wieczór|dzień dobry/i.test([...(ZDANIA_DUETU as Record<string, readonly string[]>).zap_futsal, ...(ZDANIA_DUETU as Record<string, readonly string[]>).zap_plaza].join(" ")), "hala i plaża: zapowiedź bez pory dnia");
  const nk = src("src/ui/komentarz3d/NapisyKomentarza.tsx");
  ok(/const niski = wys < 520/.test(nk) && /linie\.slice\(-1\)/.test(nk) && /numberOfLines=\{niski \? 1 : 2\}/.test(nk), "napisy na telefonie poziomo: jedno zdanie, mniejsza czcionka, przy dolnej krawędzi pola napisów");
}

console.log("• K9: puchary i kadry — runda, finał, Superpuchar, dwumecz z silnika; słownik wymowy; VAR wg składu obsady");
{
  ok(wymowaNazwiska("Schweinsteiger", "Niemcy") === "Szwajnsztajger" && wymowaNazwiska("Nowak", "Polska") === "Nowak" && wymowaNazwiska("Guillermo", "Hiszpania") === "Gijermo", `słownik wymowy: ${wymowaNazwiska("Schweinsteiger", "Niemcy")}, ${wymowaNazwiska("Guillermo", "Hiszpania")}`);
  ok(tekstDoWymowy("Strzał Schweinsteigera!", [{ nazwisko: "Schweinsteiger", kraj: "Niemcy" }]) === "Strzał Szwajnsztajgera!", "wymowa także w formach odmienionych (końcówka zostaje)");
  const zd: Record<number, Zdarzenie3D[]> = {}; for (let m = 6; m <= 86; m += 5) zd[m] = [{ typ: "odcinek", zd: "strzal", kto: "z3", poprzedni: "z3", strona: "dom", x: 0, z: 0, dystans: 12 }];
  zd[40] = [{ typ: "gol", strona: "dom", kto: "z3", karny: false, glowka: false, dystans: 10, gd: 1, gg: 0, min: 40 }];
  const w = mecz({ poziom: 2, zd, osoby: { z3: "dom" }, kraje: { z3: "Niemcy" }, puchar: { nazwa: "STS Puchar Polski — 1/16 finału", dogrywka: true } });
  const zW = w.filter((x) => x.wymowa); ok(zW.length >= 1 && zW.every((x) => /Szwajnsztajger/.test(x.wymowa!) && /Schweinsteiger/.test(x.tekst)), `głos czyta obce nazwisko wg wymowy, napis w oryginale (${zW.length})`);
  const r = w.find((x) => x.kat === "pRunda"); ok(!!r && /1\/16 finału/.test(r.tekst), `runda pucharu z nazwy meczu w silniku (${r?.tekst})`);
  ok(mecz({ puchar: { nazwa: "STS Puchar Polski — Finał", dogrywka: true } }).some((x) => x.kat === "pFinal"), "finał pucharu");
  const sp = mecz({ puchar: { nazwa: "Superpuchar Polski", dogrywka: false } }).find((x) => x.kat === "pSuperpuchar");
  ok(!!sp && !!ZRODLA_ZDAN.pSuperpuchar && /PZPN/.test(ZRODLA_ZDAN.pSuperpuchar.organ), `Superpuchar — zdanie z regulaminu PZPN ze źródłem (${sp?.tekst})`);
  ok(mecz({ puchar: { nazwa: "Liga Konferencji — eliminacje", remis: true } }).some((x) => x.kat === "pDwumeczPierwszy"), "pierwszy mecz dwumeczu");
  const zg: Record<number, Zdarzenie3D[]> = { 50: [{ typ: "gol", strona: "gosc", kto: "z2", karny: false, glowka: false, dystans: 10, gd: 0, gg: 1, min: 50 }] };
  const rw = mecz({ puchar: { nazwa: "Liga Konferencji — eliminacje", bilans: { d: 2, g: 0 } }, zd: zg, osoby: { z2: "gosc" } });
  const pr = rw.find((x) => x.kat === "pDwumeczRewanz"), dw = rw.find((x) => x.kat === "pDwumecz");
  ok(!!pr && /2:0/.test(pr.tekst) && /Lecha/.test(pr.tekst), `rewanż: wynik 1. meczu z silnika (${pr?.tekst})`);
  ok(!!dw && /2:1/.test(dw.tekst) && /Lecha/.test(dw.tekst), `stan dwumeczu po golu: 2:0 + 0:1 = 2:1 (${dw?.tekst})`);
  ok(skladObsady("1liga").var && !skladObsady("2liga").var && skladObsady("4liga", "polski", rundaPP("STS Puchar Polski — 1/32 finału")).var && !skladObsady("4liga", "polski", rundaPP("STS Puchar Polski — runda wstępna")).var, "VAR wg Konwencji Sędziowskiej PZPN: Ekstraklasa, I liga, PP od 1/32 — nie II liga, nie runda wstępna");
  const gol: Record<number, Zdarzenie3D[]> = { 30: [{ typ: "gol", strona: "dom", kto: "z1", karny: false, glowka: false, dystans: 10, gd: 1, gg: 0, min: 30 }] };
  let zVar = 0, bezVar = 0; for (let z = 1; z <= 20; z++) { if (mecz({ poziom: 2, var: true, zd: gol, ziarno: z, osoby: { z1: "dom" } }).some((x) => x.kat === "eVar")) zVar++; if (mecz({ poziom: 1, var: false, zd: gol, ziarno: z, osoby: { z1: "dom" } }).some((x) => x.kat === "eVar")) bezVar++; }
  ok(zVar >= 4 && bezVar === 0, `VAR w komentarzu tylko, gdy obsada ma VAR (${zVar}/20 z VAR, ${bezVar} bez)`);
}

console.log("• K10: studio — statystyki w przerwie i po meczu, bohater, kluczowy moment (liczby z policzonych zdarzeń)");
{
  const zd: Record<number, Zdarzenie3D[]> = {};
  const ev = (min: number, e: Zdarzenie3D) => { (zd[min] ??= []).push(e); };
  // pierwsza połowa: gospodarze 3 strzały (1 obrona), goście 1 strzał; 2 rożne gospodarzy
  ev(10, { typ: "odcinek", zd: "strzal", kto: "z1", poprzedni: "z1", strona: "dom", x: 0, z: 0, dystans: 15 });
  ev(20, { typ: "odcinek", zd: "obrona", kto: "z1", poprzedni: "z1", strona: "dom", x: 0, z: 0 });
  ev(25, { typ: "odcinek", zd: "rozny", strona: "dom", x: 0, z: 0 }); ev(28, { typ: "odcinek", zd: "rozny", strona: "dom", x: 0, z: 0 });
  ev(30, { typ: "odcinek", zd: "strzal", kto: "z2", poprzedni: "z2", strona: "gosc", x: 0, z: 0, dystans: 20 });
  ev(40, { typ: "gol", strona: "dom", kto: "z1", karny: false, glowka: false, dystans: 9, gd: 1, gg: 0, min: 40 });
  ev(70, { typ: "gol", strona: "dom", kto: "z1", karny: false, glowka: false, dystans: 9, gd: 2, gg: 0, min: 70 });
  const w = mecz({ poziom: 1, zd, przerwa: true, osoby: { z1: "dom", z2: "gosc" } });
  const p = w.find((x) => x.kat === "sStudioPrzerwa"), k = w.find((x) => x.kat === "sStudioKoniec"), b = w.find((x) => x.kat === "eBohater");
  ok(!!p && /3:1/.test(p.tekst) && /2:0/.test(p.tekst), `przerwa w studiu: strzały 3:1, celne 2:0 z policzonych zdarzeń (${p?.tekst})`);
  ok(!!k && /4:1/.test(k.tekst), `po meczu: strzały 4:1 (${k?.tekst})`);
  ok(!!b && /Nowak/.test(b.tekst) && /2/.test(b.tekst), `bohater: dwa gole z silnika (${b?.tekst})`);
  const zk: Record<number, Zdarzenie3D[]> = { 20: [{ typ: "gol", strona: "gosc", kto: "z2", karny: false, glowka: false, dystans: 9, gd: 0, gg: 1, min: 20 }], 50: [{ typ: "gol", strona: "dom", kto: "z1", karny: false, glowka: false, dystans: 9, gd: 1, gg: 1, min: 50 }], 77: [{ typ: "gol", strona: "dom", kto: "z3", karny: false, glowka: false, dystans: 9, gd: 2, gg: 1, min: 77 }] };
  const km = mecz({ poziom: 1, zd: zk, osoby: { z1: "dom", z2: "gosc", z3: "dom" } }).find((x) => x.kat === "eKluczowyMoment");
  ok(!!km && /77/.test(km.tekst) && /Lecha/.test(km.tekst), `kluczowy moment: gol na prowadzenie do końca (${km?.tekst})`);
  ok(!mecz({ poziom: 8, zd, przerwa: true, osoby: { z1: "dom", z2: "gosc" } }).some((x) => /^sStudio/.test(x.kat)), "studio tylko w transmisjach ze studiem (bez klasy A–C)");
}

console.log("• K11: głos etap A — najlepszy polski głos, płeć osoby, ton i tempo wg emocji i rodzaju wypowiedzi");
{
  const v = (name: string, lang = "pl-PL") => ({ name, lang });
  const edge = [v("Microsoft Marek Online (Natural) - Polish (Poland)"), v("Microsoft Zofia Online (Natural) - Polish (Poland)"), v("Microsoft Paulina - Polish (Poland)"), v("Google polski")];
  ok(glosDlaOsoby(edge, { plec: "M" })!.glos.name.includes("Marek") && glosDlaOsoby(edge, { plec: "K" })!.glos.name.includes("Zofia"), "komentatorka — kobiecy głos, komentator — męski (tej samej, najlepszej jakości)");
  const jeden = [v("Microsoft Marek Online (Natural) - Polish (Poland)"), v("Microsoft Paulina - Polish (Poland)")];
  ok(glosDlaOsoby(jeden, { plec: "K" })!.glos.name.includes("Marek"), "kobiecy głos gorszej jakości nie wygrywa z najlepszym (jakość przed płcią)");
  ok(glosDlaOsoby([v("Samantha", "en-US")], { plec: "M" }) === null, "brak polskiego głosu → tylko napisy");
  const gol = parametryWypowiedzi(null, 1, 1, undefined, "gol"), spok = parametryWypowiedzi(null, 0.3, 1, undefined, "sStudioKoniec"), zwykle = parametryWypowiedzi(null, 0.3, 1, undefined, "podanie");
  ok(gol.rate > zwykle.rate && spok.rate < zwykle.rate && spok.pitch < zwykle.pitch, `ton i tempo: gol ${gol.rate.toFixed(2)} > relacja ${zwykle.rate.toFixed(2)} > studio ${spok.rate.toFixed(2)}`);
  ok(["sStudioPrzerwa", "ePrzepisMur", "kTabela", "pDwumecz", "eBohater"].every((k) => SPOKOJNE.test(k)) && !["gol", "karny", "strzal"].some((k) => SPOKOJNE.test(k)), "spokojne kategorie: studio, przepisy, kontekst, puchar — nie akcje");
}

console.log("• K12: głos etap B — pobrane głosy gry (licencja, offline), tryb wg szybkości urządzenia");
{
  ok(trybGlosuB([400, 600, 500]) === "pelny" && trybGlosuB([2500, 2200, 1900]) === "oszczedny" && trybGlosuB([5000, 6000, 4500]) === "systemowy", "tryb z mediany czasu pierwszej frazy: pełny / oszczędny / systemowy");
  ok(trybGlosuB([], { rdzenie: 2 }) === "oszczedny" && trybGlosuB([], { rdzenie: 8, pamiecGB: 8 }) === "pelny" && trybGlosuB([300, 300, 300], { pamiecGB: 2 }) === "oszczedny", "słaby telefon (≤ 2 rdzenie albo ≤ 2 GB) — od startu oszczędnie");
  ok(neuronowoWTrybie("oszczedny", 9) && neuronowoWTrybie("oszczedny", 6) && !neuronowoWTrybie("oszczedny", 4) && !neuronowoWTrybie("systemowy", 10) && neuronowoWTrybie("pelny", 1), "oszczędny: głosem neuronowym tylko ważne kwestie (prio ≥ 6), reszta głosem systemowym lub napisem");
  const lic = readFileSync(new URL("../../src/ui/glosy/licencje.ts", import.meta.url), "utf8");
  ok(/MIT/.test(lic) && /CC BY 4\.0/.test(lic) && /int8/.test(lic), "licencje modeli (MIT, CC BY 4.0) i kompresja int8 opisane na ekranie licencji");
  const gk = readFileSync(new URL("../../src/ui/komentarz3d/glosKomentatora.ts", import.meta.url), "utf8");
  ok(/neuronowoWTrybie\(this\.trybB, w\.prio\)/.test(gk) && /rozgrzej\(\)/.test(gk), "komentarz: tryb B w kolejce głosu i rozgrzanie modeli przed meczem");
}

console.log("• K13: emocje w rytm trybun — ten sam scenariusz reakcji co dźwięk meczu");
{
  const golD: Zdarzenie3D = { typ: "gol", strona: "dom", kto: "z1", karny: false, glowka: false, dystans: 9, gd: 1, gg: 0, min: 30 };
  const golG: Zdarzenie3D = { typ: "gol", strona: "gosc", kto: "z2", karny: false, glowka: false, dystans: 9, gd: 0, gg: 1, min: 30 };
  const rd = reakcjaTrybun(golD, { widzow: 15000, wynik: 1, min: 30 })!, rg = reakcjaTrybun(golG, { widzow: 15000, wynik: -1, min: 30 })!;
  ok(rd.wybuch && !rd.zawod && rg.zawod && !rg.wybuch && rd.emocja > rg.emocja, "gol gospodarzy: wybuch trybun; gol gości: pomruk zawodu (scenariusz dźwięku)");
  ok(!reakcjaTrybun(golD, { widzow: 300, wynik: 1, min: 30 })!.wybuch, "garstka widzów — bez zdań o wybuchu stadionu");
  const przerwaPrzegr = reakcjaTrybun({ typ: "minuta", min: 45, polowa: 1, gd: 0, gg: 2, dom: "", gosc: "", wazne: "przerwa" }, { widzow: 15000, wynik: -2, min: 45 })!;
  const przerwaProw = reakcjaTrybun({ typ: "minuta", min: 45, polowa: 1, gd: 2, gg: 0, dom: "", gosc: "", wazne: "przerwa" }, { widzow: 15000, wynik: 2, min: 45 })!;
  ok(przerwaPrzegr.gwizdy && !przerwaProw.gwizdy, "gwizdy na przerwę tylko, gdy gospodarze przegrywają (jak w dźwięku)");
  ok(emocjaZTrybunami(0.6, 1) > 0.6 && emocjaZTrybunami(0.6, 0.3) < 0.6, "emocja zdań: głośne trybuny — żywiej, zawód — spokojniej");
  let wyb = 0, zaw = 0, falsz = 0;
  for (let z = 1; z <= 20; z++) {
    const a = mecz({ widzow: 15000, ziarno: z, zd: { 30: [golD] }, osoby: { z1: "dom" } }), b = mecz({ widzow: 15000, ziarno: z, zd: { 30: [golG] }, osoby: { z2: "gosc" } });
    if (a.some((x) => x.kat === "tWybuch")) wyb++; if (b.some((x) => x.kat === "tZawod")) zaw++;
    if (a.some((x) => x.kat === "tZawod") || b.some((x) => x.kat === "tWybuch") || mecz({ widzow: 200, ziarno: z, zd: { 30: [golD] }, osoby: { z1: "dom" } }).some((x) => /^t[A-Z]/.test(x.kat))) falsz++;
  }
  ok(wyb >= 4 && zaw >= 4 && falsz === 0, `zdania o trybunach zgodne z dźwiękiem (wybuch ${wyb}/20, zawód ${zaw}/20, sprzeczne ${falsz})`);
}

console.log("• K14: hala i plaża — duety, faule akumulowane (futsal), remis na piasku (dogrywka, karne)");
{
  const fa = (strona: "dom" | "gosc"): Zdarzenie3D => ({ typ: "odcinek", zd: "faul", kto: strona === "dom" ? "z1" : "z2", poprzedni: strona === "dom" ? "z2" : "z1", strona, x: 0, z: 0 });
  const zd: Record<number, Zdarzenie3D[]> = {}; for (const m of [3, 6, 9, 12, 15, 18]) zd[m] = [fa("dom")]; // 6 fauli gości w 1. połowie (faulowani gospodarze)
  zd[50] = [fa("dom")]; // 2. połowa: licznik od nowa
  const w = mecz({ dyscyplina: "futsal", zd, osoby: { z1: "dom", z2: "gosc" } });
  const f5 = w.filter((x) => x.kat === "fFaul5"), f6 = w.filter((x) => x.kat === "fFaul6");
  ok(f5.length === 1 && /Pogoni/.test(f5[0].tekst) && f6.length === 1 && /6\./.test(f6[0].tekst) || (f6.length === 1 && /numer 6/.test(f6[0].tekst)), `futsal: 5. faul — ostrzeżenie, 6. — rzut z 10 m, dla faulującej drużyny (${f5[0]?.tekst} / ${f6[0]?.tekst})`);
  ok(!mecz({ zd, osoby: { z1: "dom", z2: "gosc" } }).some((x) => /^fFaul/.test(x.kat)), "piłka 11-osobowa — bez fauli akumulowanych");
  ok(!!ZRODLA_ZDAN.fFaul5 && !!ZRODLA_ZDAN.fFaul6 && !!ZRODLA_ZDAN.plRemis && /Futsal Laws/.test(ZRODLA_ZDAN.fFaul6.zrodlo) && /Beach Soccer Laws/.test(ZRODLA_ZDAN.plRemis.zrodlo), "przepisy hali i plaży ze źródłem (FIFA, BSWW)");
  const p = mecz({ dyscyplina: "plaza" }), p2 = mecz({ dyscyplina: "plaza", zd: { 20: [{ typ: "gol", strona: "dom", kto: "z1", karny: false, glowka: false, dystans: 9, gd: 1, gg: 0, min: 20 }] }, osoby: { z1: "dom" } });
  ok(p.some((x) => x.kat === "plRemis") && !p.some((x) => /^koniecRemis|^eKoniecRemis/.test(x.kat)) && !p2.some((x) => x.kat === "plRemis") && !mecz({}).some((x) => x.kat === "plRemis"), "plaża: remis po czasie — dogrywka 3 min i karne; nie przy wygranej, nie w 11-osobowej");
  const df = duetMeczu({ dom: "A", gosc: "B", poziom: 1, rozgrywki: "liga", dyscyplina: "futsal" }), dp = duetMeczu({ dom: "A", gosc: "B", poziom: 1, rozgrywki: "liga", dyscyplina: "plaza" });
  ok(df.profil.id === "futsal" && dp.profil.id === "plaza" && df.profil.oprawa.streszczony && dp.profil.oprawa.streszczony && df.sprawozdawca.grupa === "futsal" && dp.sprawozdawca.grupa === "plaza", "osobne duety hali i plaży, komentarz streszczony");
}

console.log("• Reprezentacje: rozgrywki, tabela grupy, stawka (zasady UEFA w grze), ranking, debiut, jubileusz, kapitan, dwumecz");
{
  const zas = ["Dywizja B, grupa czterozespołowa, mecz i rewanż (6 kolejek, wrzesień–listopad 2026).", "1. miejsce — awans do Dywizji A; 2. — baraż o Dywizję A (marzec 2027); 3. — utrzymanie; 4. — baraż o utrzymanie z wiceliderem Dywizji C."];
  const zaw = (id: string, nazwisko: string, mecze?: number) => ({ id, imie: "Jan", nazwisko, kadry: mecze == null ? undefined : [{ druzyna: "Polska", do: null, mecze, gole: 0 }] });
  const st = {
    wersja: 1, sezon: 2026, dzien: 0, archiwum: [], n: 0, zadania: [], poza: { "rz:obcy": { id: "rz:obcy", dna: 1, imie: "Adam", nazwisko: "Zagraniczny", dataUr: "01.01.2000", poz: "POM", klub: "X", umiej: 70, realny: false, czapki: { A: [49, 3] } } },
    ranking: { pkt: 1506, miejsce: 38, data: "2026-11-18", hist: [] }, kapitan: "z9",
    rozgrywki: { ln: { id: "ln", kat: "A", typ: "liga-narodow", nazwa: "Liga Narodów UEFA 2026/27 — Dywizja B", skrot: "Liga Narodów", sezon: 2026, grupy: [{ nazwa: "B4", druzyny: ["Szwecja", "Bośnia i Hercegowina", "Polska", "Rumunia"] }], mecze: ["m1", "m2", "m3"], zasady: zas, stan: "trwa", rodzaj: "LN", rok: 2027 } },
    mecze: {
      m1: { id: "m1", kat: "A", roz: "ln", faza: "Liga Narodów B4 — 1. kolejka", data: "2026-09-25", dom: "Polska", gosc: "Rumunia", gd: 2, gg: 0 },
      m2: { id: "m2", kat: "A", roz: "ln", faza: "Liga Narodów B4 — 2. kolejka", data: "2026-09-28", dom: "Szwecja", gosc: "Polska", gd: 1, gg: 1 },
      m3: { id: "m3", kat: "A", roz: "ln", faza: "Liga Narodów B4 — 3. kolejka", data: "2026-10-09", dom: "Polska", gosc: "Szwecja" },
    },
    zgrupowania: [{ id: "zg2", kat: "A", od: "2026-10-05", do: "2026-10-14", ogloszenie: "2026-10-01", mecze: ["m3"], obowiazkowe: true, powolani: [{ id: "z1", poz: "POM", klub: "A" }, { id: "z2", poz: "NAP", klub: "A" }, { id: "rz:obcy", poz: "POM", klub: "X" }, { id: "z9", poz: "OBR", klub: "A" }, { id: "z5", poz: "BR", klub: "A", rez: true }] }],
  };
  const s = { okres: { start: "2026-10-09T12:00:00", dzien: 0 }, kluby: {}, ligi: [], zawodnicy: { z1: zaw("z1", "Nowak"), z2: zaw("z2", "Kowal", 9), z9: zaw("z9", "Wiśniewski", 70), z5: zaw("z5", "Rezerwowy") }, reprezentacjePZPN: st } as never;
  const fk = faktyKadry(s, "Szwecja", "dom")!;
  const kat = (k: string) => fk.fakty.find((x) => x.kat === k);
  ok(!!kat("kKadraLN") && kat("kKadraLN")!.pola.f === "Liga Narodów B4 — 3. kolejka", "rozgrywki i faza z meczu kadry w grze");
  ok(kat("kKadraTabela")?.pola.m === "1" && kat("kKadraTabela")?.pola.n === "4", `tabela grupy przed meczem: Polska 1., 4 pkt (${JSON.stringify(kat("kKadraTabela")?.pola)})`);
  ok(kat("kKadraStawka")?.pola.f === "1. miejsce — awans do Dywizji A" && /UEFA Nations League/.test(ZRODLA_ZDAN.kKadraStawka!.zrodlo), `stawka z zasad rozgrywek (UEFA) ze źródłem (${kat("kKadraStawka")?.pola.f})`);
  ok(kat("kKadraRanking")?.pola.m === "38", "ranking FIFA ze stanu kadry");
  const deb = fk.fakty.filter((x) => x.kat === "kDebiut").map((x) => x.osoba), jub = fk.fakty.filter((x) => x.kat === "kJubileusz");
  ok(deb.length === 1 && deb[0] === "z1" && !deb.includes("z5"), "debiutant: zawodnik bez występu (rezerwowa lista pominięta)");
  ok(jub.length === 2 && jub.some((x) => x.osoba === "z2" && x.pola.n === "10") && jub.some((x) => x.osoba === "rz:obcy" && x.pola.n === "50"), "jubileusze: 10. i 50. występ (kadrowicz spoza ligi — czapki)");
  ok(kat("kKapitan")?.osoba === "z9" && jubileusz(100) && jubileusz(25) && !jubileusz(30), "kapitan ostatniego meczu; jubileusze 10/25/50/75/100");
  ok(!fk.dwumecz, "mecz grupy — bez dwumeczu (nie „pierwszy mecz dwumeczu”)");
  // rewanż baraży
  const st2 = JSON.parse(JSON.stringify(st)); st2.rozgrywki.ln.typ = "baraze"; st2.mecze.m2 = { ...st2.mecze.m2, faza: "baraż — 1. mecz", gd: 2, gg: 1, pucharowy: true }; st2.mecze.m3 = { ...st2.mecze.m3, faza: "baraż — rewanż", pucharowy: true, rewanzZa: "m2" };
  const fk2 = faktyKadry({ ...(s as object), reprezentacjePZPN: st2 } as never, "Szwecja", "dom")!;
  ok(fk2.dwumecz?.bilans?.d === 1 && fk2.dwumecz.bilans.g === 2 && fk2.fakty.some((x) => x.kat === "kKadraBaraz"), "rewanż: bilans 1. meczu z perspektywy gospodarza rewanżu (Polska 1:2)");
  ok(stawkaRozgrywek({ zasady: ["Awans: zwycięzcy grup i 8 najlepszych drużyn z 2. miejsc; baraże (marzec 2028)."] } as never) === "awans: zwycięzcy grup i 8 najlepszych drużyn z 2. miejsc", "stawka eliminacji EURO z zasad");
  // komentarz: debiut dopiero, gdy zawodnik zagra
  const fakty = fk.fakty;
  const bezGry = mecz({ fakty, rozgrywki: "kadra", osoby: { z1: "dom", z2: "dom", z9: "dom" } });
  const zd: Record<number, Zdarzenie3D[]> = { 30: [{ typ: "kopniecie", rodzaj: "podanie", kto: "z1", strona: "dom", x: 0, z: 0, sila: 0.5 }] };
  const zGra = mecz({ fakty, rozgrywki: "kadra", zd, osoby: { z1: "dom", z2: "dom", z9: "dom" } });
  ok(!bezGry.some((x) => x.kat === "kDebiut") && zGra.some((x) => x.kat === "kDebiut" && /Nowak/.test(x.tekst)), "debiut mówiony dopiero po pojawieniu się zawodnika na boisku");
  ok(zGra.some((x) => x.kat === "kKadraLN"), "zapowiedź rozgrywek kadry w komentarzu");
}

console.log(`\n${testy - bledy}/${testy} ${bledy ? "BŁĘDY" : "OK"}`);
process.exit(bledy ? 1 : 0);
