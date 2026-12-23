// Łatka 1.9 — Kibice, część 1: relacje kibiców pierwszych drużyn (zgody, układy i sojusze, kosy). Sprawdza:
//  1. dane: relacja symetryczna, brak sprzeczności zgoda+kosa, pary tylko pierwszych drużyn (rezerwy dziedziczą je w silniku), nazwy grup na flagach
//     prawdziwe (z danych) i neutralne (nigdy grupy chuligańskie, zero zakazanych słów);
//  2. wpływ na mecz: kategoria, ryzyko, policja i stewardzi (ludzie świata), frekwencja i sektory — zgoda vs zwykły vs kosa;
//  3. pełna kolejka silnika w OBU trybach: prawdziwa kariera zawodnika (kreator 2.0) i widok menedżera tego samego świata
//     krok w krok (każdy dzień z tym samym ziarnem): te same wpisy o meczu kosy / zgody, te same liczniki i ten sam stan;
//  4. transfer do klubu z kosą: transparent, gwizdy przy meczu tych klubów; transfer bez kosy — nic;
//  5. determinizm (dwa przebiegi z tym samym ziarnem), zapis i wczytanie, migracja starego i uszkodzonego zapisu;
//  6. jeden silnik: moduł nie zna trybu gry; wołany ze wspólnych punktów silnika.
//   npx tsx scripts/latka19/tester.ts
import { swiat, swiatKariery, paraWSwiecie, kolejkaZRelacja } from "./scenariusz"; // (ładuje środowisko testów jako pierwsze)
import fs from "node:fs"; import path from "node:path";
import { zapewnijLudziKlubu } from "../../src/engine/ludzieSwiata";
import { planZabezpieczenia, ryzykoIncydentow } from "../../src/engine/bezpieczenstwo";
import { zapiszTransfer } from "../../src/engine/rejestrTransferow";
import { zapisZTekstu } from "../../src/ui/zapis";
import { RELACJE_KIBICOW } from "../../src/data/relacjeKibicow";
import { GRUPY_KIBICOW } from "../../src/data/grupyKibicow";
import {
  statystykaSieci, paryDanych, relacjaDanych, relacjaKlubow, toRezerwy, nazwaGrupyNaFlage, nazwaNeutralna, profilKibicowMeczu,
  gwizdyZaTransfer, zapewnijKibiceRelacji, mnoznikRecydywy, zapiszKareKibicow, TRANSPARENTY_TRANSFER, paraKibicow,
} from "../../src/engine/kibiceRelacje";

const GRA = path.resolve(__dirname, "../..");
let bledy = 0, testy = 0;
const ok = (w: boolean, t: string) => { testy++; console.log(`${w ? "✓" : "✗"} ${t}`); if (!w) bledy++; };
const ZAKAZANE = /kurw|jeb|chuj|pierd|hool|chulig|nienawi|zabij|żyd|zyd|88|jude|white power/i;

// ——— 1. dane ———
function sekcjaDane() {
  console.log("1. Dane relacji (pierwsze drużyny)");
  const st = statystykaSieci();
  console.log(`   kluby z danymi: ${st.kluby}, zgody: ${st.zgody}, układy (pary): ${st.uklady}, sojusze ≥3: ${st.sojusze}, kosy: ${st.kosy}`);
  ok(st.kluby > 100 && st.zgody > 50 && st.kosy > 50, "sieć relacji niepusta (kluby, zgody, kosy)");
  const pary = paryDanych();
  ok(pary.every(([a, b, t]) => relacjaDanych(a, b) === t && relacjaDanych(b, a) === t), `relacja symetryczna (${pary.length} par: A–B = B–A)`);
  ok(st.sprzeczne.length === 0, `brak sprzeczności zgoda + kosa w danych (${st.sprzeczne.slice(0, 3).join("; ") || "0"})`);
  // surowe dane gry: żadna para nie jest jednocześnie zgodą/układem i kosą
  const typy = new Map<string, Set<string>>();
  for (const r of RELACJE_KIBICOW) { const k = paraKibicow(r.a, r.b); (typy.get(k) ?? typy.set(k, new Set()).get(k)!).add(r.typ === "kosa" ? "kosa" : "przyjazn"); }
  const sprz = [...typy].filter(([, t]) => t.size > 1).map(([k]) => k.replace("\n", " – "));
  ok(sprz.length === 0, `RELACJE_KIBICOW: żadna para nie ma naraz zgody i kosy (${sprz.slice(0, 3).join("; ") || "0"})`);
  ok(RELACJE_KIBICOW.every((r) => !toRezerwy(r.a) && !toRezerwy(r.b)), "tylko pierwsze drużyny — żadnej pary z drużyną rezerw");
  ok(pary.every(([a, b]) => a !== b), "brak relacji klubu z samym sobą");
  ok(st.listaSojuszy.every((s) => s.length >= 3 && s.every((a) => s.every((b) => a === b || ["zgoda", "uklad"].includes(relacjaDanych(a, b) ?? "")))), `sojusze (${st.sojusze}) to kliki ≥3 klubów wzajemnie w zgodzie/układzie`);
  // nazwy grup na flagach: prawdziwe (z danych) i neutralne
  const kluby = new Set(pary.flatMap(([a, b]) => [a, b]));
  let z = 0, zle = 0, chul = 0;
  for (const k of kluby) {
    const n = nazwaGrupyNaFlage(k); if (!n) continue; z++;
    const g = GRUPY_KIBICOW[k];
    if (![...(g?.ultras ?? []), ...(g?.flagi ?? []), ...(g?.fanklub ?? [])].includes(n) || !nazwaNeutralna(n) || ZAKAZANE.test(n)) zle++;
    if ((g?.chuligani ?? []).includes(n)) chul++;
  }
  ok(z > 20 && zle === 0 && chul === 0, `nazwy grup na flagach: ${z} klubów, wszystkie z danych i neutralne (złych ${zle}, chuligańskich ${chul})`);
  ok(TRANSPARENTY_TRANSFER.every((t) => !ZAKAZANE.test(t)), "hasła transparentów po transferze neutralne");
}

// ——— 2. wpływ na mecz (funkcje silnika) ———
function sekcjaWplyw() {
  console.log("\n2. Wpływ relacji na mecz (kategoria, służby, frekwencja, sektory)");
  const s = swiat(1901);
  const kosa = paraWSwiecie(s, "kosa"), zgoda = paraWSwiecie(s, "zgoda");
  ok(!!kosa && !!zgoda, `w świecie gry są pary z danych: kosa ${kosa ? s.kluby[kosa[0]].nazwa + " – " + s.kluby[kosa[1]].nazwa : "—"}, zgoda ${zgoda ? s.kluby[zgoda[0]].nazwa + " – " + s.kluby[zgoda[1]].nazwa : "—"}`);
  if (!kosa || !zgoda) return;
  zapewnijLudziKlubu(s, kosa[0]); // klub spoza ligi gracza: ludzie świata obsadzani na żądanie (jak w pucharze)
  const pk = profilKibicowMeczu(s, kosa[0], kosa[1]), pz = profilKibicowMeczu(s, zgoda[0], zgoda[1]);
  // zwykły mecz: gospodarz kosy z klubem bez relacji
  const bez = Object.values(s.kluby).find((k) => k && !k.rezerwaDla && k.id !== kosa[0] && !relacjaKlubow(s, kosa[0], k.id))!;
  const pn = profilKibicowMeczu(s, kosa[0], bez.id);
  ok(pk.kategoria === 3 && pz.kategoria === 1 && pn.kategoria === 2, `kategorie: kosa ${pk.kategoria} (podwyższone ryzyko), zgoda ${pz.kategoria} (przyjaźń), zwykły ${pn.kategoria}`);
  ok(pk.ryzyko > pn.ryzyko && pz.ryzyko < pn.ryzyko, `ryzyko: kosa ×${pk.ryzyko} > zwykły ×${pn.ryzyko} > zgoda ×${pz.ryzyko}`);
  ok(pz.wspolnyDoping && pz.mieszaneSektory && !!pz.transparent && !pk.wspolnyDoping && !pk.mieszaneSektory, `zgoda: wspólny doping, mieszane sektory, transparent „${pz.transparent}”; kosa: osobno`);
  ok(pk.atmosfera > pn.atmosfera && pz.atmosfera > pn.atmosfera && pk.frekwencja > 1 && pz.frekwencja > 1, `atmosfera (${pk.atmosfera}/${pz.atmosfera} vs ${pn.atmosfera}) i frekwencja wyższe na kosie i zgodzie`);
  ok(!!(pk.ludzie.kierownikOchrony || pk.ludzie.policjant || pk.ludzie.steward), `ludzie świata na meczu kosy: ochrona ${pk.ludzie.kierownikOchrony ?? "—"}, steward ${pk.ludzie.steward ?? "—"}, policja ${pk.ludzie.policjant ?? "—"}, rzecznik ${pk.ludzie.rzecznik ?? "—"}`);
  // służby: ta sama widownia, gospodarz kosy (żeby porównać tylko relację)
  const kd = s.kluby[kosa[0]];
  const W = Math.max(3000, Math.round((kd.pojemnosc || 5000) * 0.6)); kd.pojemnosc = Math.max(kd.pojemnosc, W + 500);
  const zK = planZabezpieczenia(s, kd, W, true, s.kluby[kosa[1]]), zN = planZabezpieczenia(s, kd, W, true, bez);
  const zZ = planZabezpieczenia(s, kd, W, false, zgoda[0] === kd.id ? s.kluby[zgoda[1]] : (s.relacjeDyn = [{ a: kd.nazwa, b: bez.nazwa, typ: "zgoda", od: s.sezon }], bez));
  const zN2 = planZabezpieczenia(s, kd, W, false, undefined);
  ok(zK.policja > zN.policja, `kosa: więcej policji (${zK.policja} vs ${zN.policja} przy tej samej kategorii ustawowej)`);
  ok(zK.ochroniarze >= zN.ochroniarze && zK.ochroniarze >= zK.minimum, `kosa: stewardzi ${zK.ochroniarze} ≥ ${zN.ochroniarze} (minimum ${zK.minimum})`);
  ok(zZ.policja < zN2.policja && zZ.ochroniarze <= zN2.ochroniarze && zZ.ochroniarze >= Math.min(zN2.ochroniarze, zZ.minimum), `zgoda: mniej policji (${zZ.policja} vs ${zN2.policja}) i ochrony (${zZ.ochroniarze} vs ${zN2.ochroniarze}), nie poniżej minimum ${zZ.minimum}`);
  s.relacjeDyn = [];
  const kg = s.kluby[kosa[1]], rK = ryzykoIncydentow(s, kd, kg, W, false);
  s.relacjeDyn = [{ a: kd.nazwa, b: kg.nazwa, typ: "zgoda", od: s.sezon }]; const rZ = ryzykoIncydentow(s, kd, kg, W, false);
  s.relacjeDyn = [];
  ok(rK > rZ, `ryzyko incydentów tej samej pary: kosa ${rK.toFixed(3)} > po zgodzie ${rZ.toFixed(3)}`);
  // rezerwy (2.1.22, decyzja gracza — przywrócone sprzed łatki 1.9): relacje pierwszej drużyny 1:1, z własną 1. drużyną — brak
  const rez = Object.values(s.kluby).find((k) => k?.rezerwaDla && Object.values(s.kluby).some((o) => o && relacjaKlubow(s, k.rezerwaDla!, o.id)));
  if (rez) { const o = Object.values(s.kluby).find((x) => x && x.id !== rez.id && relacjaKlubow(s, rez.rezerwaDla!, x.id))!; ok(relacjaKlubow(s, rez.id, o.id)?.typ === relacjaKlubow(s, rez.rezerwaDla!, o.id)?.typ && profilKibicowMeczu(s, rez.id, o.id).kategoria === profilKibicowMeczu(s, rez.rezerwaDla!, o.id).kategoria && !relacjaKlubow(s, rez.id, rez.rezerwaDla!), `rezerwy (${rez.nazwa}) mają relację pierwszej drużyny z ${o.nazwa}; z własną pierwszą drużyną — brak`); }
  else ok(true, "rezerwy: w tym świecie brak rezerw klubów z relacjami (sprawdzone na danych)");
  // kary: recydywa (Regulamin dyscyplinarny PZPN — powrót do przewinienia obciąża)
  const m0 = mnoznikRecydywy(s, kd.id); zapiszKareKibicow(s, kd.id, 10000); zapiszKareKibicow(s, kd.id, 10000);
  ok(m0 === 1 && mnoznikRecydywy(s, kd.id) === 1.5, `kary za kibiców: recydywa w sezonie podnosi karę (×${m0} → ×${mnoznikRecydywy(s, kd.id)})`);
}

function sekcjaTryby() {
  console.log("\n3. Mecz z kosą i mecz przyjaźni — pełna kolejka silnika w obu trybach");
  for (const typ of ["kosa", "zgoda"] as const) {
    const { m, z, rozne, dni, innyLos, stanZgodny } = kolejkaZRelacja(typ);
    ok(m.zagrany && z.zagrany, `${typ}: kolejka rozegrana w obu trybach (prawdziwa kariera zawodnika, ${dni} dni krok w krok)`);
    ok(m.kat === (typ === "kosa" ? 3 : 1) && z.kat === m.kat, `${typ}: kategoria meczu ${m.kat} w obu trybach`);
    const znak = typ === "kosa" ? /Kategoria meczu: mecz podwyższonego ryzyka/ : /Mecz przyjaźni/;
    ok(m.teksty.some((t) => znak.test(t)), `${typ}: wpis w skrzynce (${(m.teksty.find((t) => znak.test(t)) ?? "brak").slice(0, 110)}…)`);
    ok(JSON.stringify(m.teksty) === JSON.stringify(z.teksty) && stanZgodny && rozne === 0, `${typ}: te same wpisy (${m.teksty.length}) i ten sam stan relacji w karierze menedżera i zawodnika (dni z innym strumieniem losowań: ${innyLos})`);
    ok(m.teksty.every((t) => !ZAKAZANE.test(t)), `${typ}: wpisy bez zakazanych słów`);
    const st = JSON.parse(m.stan || "{}");
    ok(typ === "kosa" ? st.mecze?.kosy >= 1 : st.mecze?.zgody >= 1, `${typ}: licznik meczów w stanie (${m.stan.slice(0, 80)})`);
  }
}

// ——— 4. transfer do klubu z kosą ———
function sekcjaTransfer() {
  console.log("\n4. Transfer do klubu z kosą — reakcja kibiców");
  for (const tryb of ["menedzer", "zawodnik"] as const) {
    const s = swiatKariery(1977, tryb); // kariera zawodnika: prawdziwa (kreator 2.0), ten sam klub co menedżer
    const moj = s.kluby[s.mojKlub];
    const inny = Object.values(s.kluby).find((k) => k && !k.rezerwaDla && k.id !== moj.id && k.poziom === moj.poziom)!;
    const trzeci = Object.values(s.kluby).find((k) => k && !k.rezerwaDla && k.id !== moj.id && k.id !== inny.id && !relacjaKlubow(s, moj.id, k.id))!;
    s.relacjeDyn = [{ a: moj.nazwa, b: inny.nazwa, typ: "kosa", od: s.sezon }];
    const zId = moj.zawodnicy[2], z = s.zawodnicy[zId]; const m0 = z.morale;
    const n0 = s.wiadomosci.length;
    zapiszTransfer(s, z, moj.nazwa, inny.nazwa, "kupno", 100000); z.klubId = inny.id;
    const st = zapewnijKibiceRelacji(s);
    ok(st.transfery.some((t) => t.z === zId && t.od === moj.id && t.do === inny.id), `${tryb}: transfer do klubu z kosą zapisany`);
    ok(s.wiadomosci.length > n0 && /transparent/.test(s.wiadomosci[0].tekst), `${tryb}: wiadomość z transparentem (${s.wiadomosci[0].tekst.slice(0, 90)}…)`);
    ok(z.morale === m0 - 3, `${tryb}: morale zawodnika −3 (presja trybun)`);
    const g = gwizdyZaTransfer(s, inny.id, moj.id, [zId]);
    ok(g.length === 1 && /Gwizdy/.test(g[0]), `${tryb}: gwizdy przy meczu tych klubów (${(g[0] ?? "").slice(0, 80)}…)`);
    const z2 = s.zawodnicy[moj.zawodnicy[3]]; const n1 = st.transfery.length;
    zapiszTransfer(s, z2, moj.nazwa, trzeci.nazwa, "kupno", 50000);
    ok(zapewnijKibiceRelacji(s).transfery.length === n1, `${tryb}: transfer bez kosy — bez reakcji`);
  }
}

// ——— 5. determinizm, zapis, migracja ———
function sekcjaZapis() {
  console.log("\n5. Determinizm, zapis i wczytanie, migracja");
  const a = kolejkaZRelacja("kosa"), b = kolejkaZRelacja("kosa");
  ok(a.z.teksty.length > 0 && a.z.stan === b.z.stan && JSON.stringify(a.z.teksty) === JSON.stringify(b.z.teksty) && JSON.stringify(a.m.teksty) === JSON.stringify(b.m.teksty),
    `ten sam przebieg dwa razy = te same wpisy (${a.z.teksty.length}) i stan (determinizm)`);
  const s = swiat(1999);
  const kosa = paraWSwiecie(s, "kosa")!;
  const p1 = JSON.stringify(profilKibicowMeczu(s, kosa[0], kosa[1])), p2 = JSON.stringify(profilKibicowMeczu(s, kosa[0], kosa[1]));
  ok(p1 === p2, "profil meczu deterministyczny (ludzie świata, transparent)");
  const st = zapewnijKibiceRelacji(s); st.transfery.push({ z: s.kluby[s.mojKlub].zawodnicy[0], od: kosa[0], do: kosa[1], sezon: s.sezon }); zapiszKareKibicow(s, kosa[0], 5000);
  const przed = JSON.stringify(s.kibiceRelacje), nTr = st.transfery.length;
  const s2 = zapisZTekstu(JSON.stringify(s));
  ok(JSON.stringify(s2.kibiceRelacje) === przed, "zapis i wczytanie: stan relacji bez zmian");
  ok(JSON.stringify(profilKibicowMeczu(s2, kosa[0], kosa[1])) === p1, "po wczytaniu ten sam profil meczu");
  // stary zapis (sprzed 1.9): brak pola → czysty stan
  const stary = JSON.parse(JSON.stringify(s)); delete stary.kibiceRelacje;
  const s3 = zapisZTekstu(JSON.stringify(stary));
  ok(!!s3.kibiceRelacje && s3.kibiceRelacje.wersja === 1 && s3.kibiceRelacje.transfery.length === 0, "migracja starego zapisu: stan utworzony");
  ok(profilKibicowMeczu(s3, kosa[0], kosa[1]).kategoria === 3, "stary zapis: relacje z danych działają od razu");
  // uszkodzony zapis
  const zly = JSON.parse(JSON.stringify(s)); zly.kibiceRelacje = { wersja: 1, sezon: "x", kary: [], transfery: "?", mecze: null };
  const s4 = zapisZTekstu(JSON.stringify(zly));
  ok(Array.isArray(s4.kibiceRelacje?.transfery) && !Array.isArray(s4.kibiceRelacje?.kary) && typeof s4.kibiceRelacje?.mecze?.kosy === "number", "uszkodzony stan naprawiony przy wczytaniu");
  // nowy sezon: recydywa od zera, transfery zostają
  const s5 = zapisZTekstu(JSON.stringify(s)); s5.sezon++; const st5 = zapewnijKibiceRelacji(s5);
  ok(Object.keys(st5.kary).length === 0 && st5.transfery.length === nTr, "nowy sezon: kary (recydywa) od zera, pamięć transferów zostaje");
}

// ——— 6. jeden silnik ———
function sekcjaSilnik() {
  console.log("\n6. Jeden silnik (oba tryby, wspólne moduły)");
  const dir = path.join(GRA, "src/engine/kibiceRelacje");
  const kod = fs.readdirSync(dir).filter((f) => f.endsWith(".ts")).map((f) => fs.readFileSync(path.join(dir, f), "utf8").replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, "")).join("\n");
  ok(!/karieraZawodnika|trybGry|czyKarieraZawodnika/.test(kod), "engine/kibiceRelacje nie rozróżnia trybów");
  ok(!/Math\.random/.test(kod), "engine/kibiceRelacje bez Math.random (ziarna z sezonu, kolejki i klubów)");
  ok(!/chuligani\s*\?\?\s*\[\]\)\s*,\s*\.\.\./.test(kod) && /chul\.has\(n\)/.test(kod), "engine/kibiceRelacje: nazwy grup chuligańskich tylko jako lista wykluczeń");
  for (const [f, fn] of [["src/engine/sezon.ts", "profilKibicowMeczu"], ["src/engine/sezon.ts", "poMeczuKibicow"], ["src/engine/bezpieczenstwo.ts", "sluzbyMeczu"], ["src/engine/rejestrTransferow.ts", "reakcjaNaTransfer"], ["src/ui/zapis.ts", "zapewnijKibiceRelacji"], ["src/engine/generatorZyciaKlubu/zdarzenia/kibice.ts", "relacjaZNajblizszym"]])
    ok(fs.readFileSync(path.join(GRA, f), "utf8").includes(fn), `wspólny punkt ${f} woła ${fn}`);
  const kz = path.join(GRA, "src/engine/karieraZawodnika");
  if (fs.existsSync(kz)) { const t = fs.readdirSync(kz).filter((f) => f.endsWith(".ts")).map((f) => fs.readFileSync(path.join(kz, f), "utf8")).join("\n"); ok(!/function\s+(profilKibicowMeczu|relacjaKlubow|reakcjaNaTransfer)\b/.test(t), "karieraZawodnika bez kopii funkcji relacji kibiców"); }
}

sekcjaDane();
sekcjaWplyw();
sekcjaTryby();
sekcjaTransfer();
sekcjaZapis();
sekcjaSilnik();
console.log(`\n${bledy ? `BŁĘDY: ${bledy}/${testy}` : `OK — ${testy} testów`}`);
process.exit(bledy ? 1 : 0);
