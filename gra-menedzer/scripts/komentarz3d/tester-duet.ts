// Tester duetu komentatorów (K1): sprawozdawca + ekspert na KAŻDYM meczu.
//  • każdy rodzaj meczu (klasy C–A, okręgówka, IV–II liga, I liga, Ekstraklasa, puchary, UEFA, kadra, młodzież, hala, plaża) ma 2 różne osoby;
//  • DNA i osoby stałe między dniami (klucz duetu bez daty, kolejki i sezonu), stały duet lokalny klubu (liga = puchar);
//  • wymyśleni Polacy: polskie imiona z puli gry, nazwisko z puli gry (także żeńska forma), żadnych prawdziwych komentatorów i dziennikarzy;
//  • cechy 1–20, dwa różne profile mowy (sprawozdawca żwawiej i wyżej, ekspert wolniej i niżej), różne powiedzonka;
//  • w meczu mówią obie osoby: ekspert ocenia gole, rozmawiają w ciszy, każda wypowiedź ma oznaczenie mówiącego;
//  • głos: ranking polskich głosów urządzenia, drugi równie dobry głos dla eksperta.
// Uruchom: npx tsx scripts/komentarz3d/tester-duet.ts
import "../../src/engine/osobyGenerowane/realne"; // bariera prawdziwych osób z danych gry (w grze wczytuje ją swiat.ts)
import { duetMeczu, grupaMeczu, czyPrawdziwaOsobaMediow, PROFILE, profilMeczu, rodzajZMeczu, szczebelLigi, osobaKomentatora, type MeczDoPrzydzialu, type OsobaKomentatora } from "../../src/ui/komentarz3d/duet";
import { PRZYKLADY_FILTRA } from "../../src/ui/komentarz3d/duet/prawdziwi";
import { Komentator, type Wypowiedz } from "../../src/ui/komentarz3d/komentator";
import { glosyDuetu, parametryWypowiedzi } from "../../src/ui/komentarz3d/wyborGlosu";
import { IMIONA_K_MLODE, IMIONA_K_STARE, IMIONA_M_MLODE, IMIONA_M_SREDNIE, IMIONA_M_STARE } from "../../src/engine/generatorSwiata/slowniki";
import { NAZWISKA, NAZWISKA_GORALSKIE, NAZWISKA_KASZUBSKIE, NAZWISKA_MAZURSKIE, NAZWISKA_PODLASKIE, NAZWISKA_SLASKIE } from "../../src/data/nazwy";
import { nazwiskoZenskie } from "../../src/engine/generatorSwiata/osoby";
import { losZ } from "../../src/ui/komentarz3d/bezPowtorzen";
import { FRAZY_DUETU } from "../../src/ui/komentarz3d/frazyDuetu";
import { SCIEZKI } from "../../src/data/sciezki";

let bledy = 0, testy = 0;
const ok = (w: boolean, opis: string) => { testy++; if (!w) { bledy++; console.log("  ✗", opis); } };

const IMIONA = new Set([...IMIONA_K_MLODE, ...IMIONA_K_STARE, ...IMIONA_M_MLODE, ...IMIONA_M_SREDNIE, ...IMIONA_M_STARE]);
const NAZW = new Set([...NAZWISKA, ...NAZWISKA_GORALSKIE, ...NAZWISKA_KASZUBSKIE, ...NAZWISKA_MAZURSKIE, ...NAZWISKA_PODLASKIE, ...NAZWISKA_SLASKIE].flatMap((n) => [n, nazwiskoZenskie(n)]));
const WOJ = ["śląskie", "małopolskie", "pomorskie", "podlaskie", "warmińsko-mazurskie", "mazowieckie", "opolskie", undefined];

const RODZAJE: (Omit<MeczDoPrzydzialu, "dom" | "gosc"> & { opis: string })[] = [
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((poziom) => ({ opis: `liga poziom ${poziom}`, poziom })),
  { opis: "rezerwy w IV lidze", poziom: 5 },
  { opis: "wojewódzki PP", poziom: 7, rozgrywki: "puchar" as const, puchar: "Puchar Polski (ZPN) — Runda wstępna" },
  { opis: "STS Puchar Polski", poziom: 2, rozgrywki: "puchar" as const, puchar: "STS Puchar Polski — 1/8 finału" },
  { opis: "Superpuchar", poziom: 1, rozgrywki: "puchar" as const, puchar: "STS Superpuchar Polski" },
  { opis: "rezerwy (nazwa ligi)", poziom: 6, liga: "IV liga śląska", rezerwy: true },
  { opis: "puchary UEFA", poziom: 1, rozgrywki: "uefa" as const },
  { opis: "reprezentacja", poziom: 1, rozgrywki: "kadra" as const },
  { opis: "młodzież (CLJ, U15–U21)", poziom: 1, mlodziez: true },
  { opis: "futsal", poziom: 1, dyscyplina: "futsal" as const },
  { opis: "plaża", poziom: 1, dyscyplina: "plaza" as const },
];

console.log("• każdy rodzaj meczu: 2 różne osoby (sprawozdawca + ekspert)");
const wszyscy: OsobaKomentatora[] = [];
for (const r of RODZAJE) for (let k = 0; k < 60; k++) {
  const woj = WOJ[k % WOJ.length];
  const d = duetMeczu({ ...r, dom: `k${k}`, gosc: `k${k + 1}`, woj });
  const ludzie = [d.sprawozdawca, d.ekspert];
  ok(ludzie.length === 2 && d.sprawozdawca.rola === "sprawozdawca" && d.ekspert.rola === "ekspert", `${r.opis}: duet = sprawozdawca + ekspert`);
  ok(d.sprawozdawca.dna !== d.ekspert.dna && d.sprawozdawca.id !== d.ekspert.id, `${r.opis}: dwie różne osoby (DNA)`);
  ok(d.sprawozdawca.nazwisko !== d.ekspert.nazwisko && d.sprawozdawca.imie !== d.ekspert.imie, `${r.opis}: różne imiona i nazwiska w duecie (${d.sprawozdawca.imie} ${d.sprawozdawca.nazwisko} / ${d.ekspert.imie} ${d.ekspert.nazwisko})`);
  ok(d.sprawozdawca.mowa.tempo > d.ekspert.mowa.tempo && d.sprawozdawca.mowa.ton > d.ekspert.mowa.ton, `${r.opis}: dwa różne profile mowy`);
  ok(d.sprawozdawca.powiedzonka.every((x) => !d.ekspert.powiedzonka.includes(x)), `${r.opis}: różne powiedzonka`);
  wszyscy.push(...ludzie);
}
ok(grupaMeczu({ poziom: 8, rozgrywki: "uefa" }) === "zawodowi" && grupaMeczu({ poziom: 1, dyscyplina: "futsal" }) === "futsal" && grupaMeczu({ poziom: 1, mlodziez: true }) === "mlodziez", "UEFA zawodowo, hala, młodzież");

console.log("• K2: szczebel z nazwy ligi wg struktury województwa (wszystkie ścieżki gry)");
{
  // oczekiwanie niezależne od implementacji: głowa nazwy ligi z danych
  const oczek = (n: string) => /Ekstraklasa|^Betclic [12]\. Liga/.test(n) ? "zawodowi" : /^Betclic 3\. Liga|^III liga|^IV liga|^V liga|^Klasa okręgowa/.test(n) ? "regionalni" : /^Klasa [ABC]\b/.test(n) ? "lokalni" : "?";
  let n = 0; const nazwy = new Set<string>();
  for (const sc of SCIEZKI) {
    const grupy = sc.ligi.map((l, i) => { nazwy.add(l.nazwa); n++; const g = grupaMeczu({ poziom: i + 1, liga: l.nazwa }); ok(oczek(l.nazwa) !== "?" && g === oczek(l.nazwa), `${sc.id}: „${l.nazwa}” (poziom ${i + 1}) → ${g}`); return g; });
    ok(grupy.includes("regionalni") && grupy.includes("lokalni"), `${sc.id}: ścieżka ma szczeble regionalne i lokalne`);
    ok(grupy.every((g, i) => i === 0 || ["zawodowi", "regionalni", "lokalni"].indexOf(g) >= ["zawodowi", "regionalni", "lokalni"].indexOf(grupy[i - 1])), `${sc.id}: grupy nie „przeskakują” w górę idąc w dół drabiny`);
  }
  console.log(`  ${SCIEZKI.length} ścieżek, ${n} lig (${nazwy.size} nazw)`);
  ok(SCIEZKI.length >= 190, "wszystkie ścieżki 16 województw");
  ok(grupaMeczu({ poziom: 7, liga: "Klasa okręgowa — śląska (Bytom-Zabrze)" }) === "regionalni" && grupaMeczu({ poziom: 6, liga: "V liga — śląska (północ)" }) === "regionalni"
    && grupaMeczu({ poziom: 10, liga: "Klasa C — śląska (Zabrze)" }) === "lokalni" && grupaMeczu({ poziom: 5, liga: "IV liga śląska" }) === "regionalni", "układ śląski: IV, V liga i okręgówka regionalnie, klasa C (10. poziom) lokalnie");
  ok(grupaMeczu({ poziom: 7, liga: "Klasa okręgowa (Kraków I)" }) === "regionalni" && grupaMeczu({ poziom: 6, liga: "Klasa A pomorska (Gdańsk I)" }) === "lokalni", "ten sam numer poziomu, inna struktura: okręgówka 7. poziomu regionalnie, klasa A 6. poziomu lokalnie");
  ok(szczebelLigi(undefined, 3) === "II" && szczebelLigi(undefined, 9) === "C" && szczebelLigi("Betclic 2. Liga") === "II", "bez nazwy — rezerwowo numer poziomu");
}

console.log("• K2: profil transmisji dla każdego rodzaju meczu");
{
  const R = (o: Parameters<typeof rodzajZMeczu>[0], poziom = 1, liga?: string) => profilMeczu({ poziom, liga, ...rodzajZMeczu(o) }).id;
  ok(R({ dom: "a", gosc: "b", puchar: "STS Puchar Polski — 1/8 finału" }) === "pucharKrajowy" && R({ dom: "a", gosc: "b", puchar: "STS Superpuchar Polski" }) === "pucharKrajowy", "STS PP i Superpuchar → profil krajowy");
  ok(R({ dom: "a", gosc: "b", puchar: "Puchar Polski (ZPN) — Runda wstępna" }, 8) === "pucharWojewodzki" && R({ dom: "a", gosc: "b", puchar: "Superpuchar Dolnego Śląska" }, 5) === "pucharWojewodzki", "wojewódzki PP i superpuchar ZPN → mały kontra duży");
  ok(R({ dom: "a", gosc: "b", puchar: "Liga Mistrzów — III runda el." }) === "uefa" && R({ dom: "a", gosc: "b", uefa: true }) === "uefa", "puchary UEFA");
  ok(R({ dom: "kadra-pl", gosc: "kadra-rywal", puchar: "Liga Narodów UEFA 2026/27" }) === "kadra", "kadra seniorów (także w Lidze Narodów UEFA)");
  ok(R({ dom: "kadra-rywal", gosc: "kadra-pl", puchar: "Eliminacje ME U-21 2027" }) === "mlodziez" && R({ dom: "a", gosc: "b", puchar: "Puchar Polski juniorów" }) === "mlodziez", "kadry U i juniorzy → młodzież");
  ok(R({ dom: "a", gosc: "b", puchar: "Sparing — Wisła" }, 8, "Klasa A (Kraków I)") === "lokalna" && R({ dom: "a", gosc: "b" }, 5, "IV liga pomorska") === "regionalna" && R({ dom: "a", gosc: "b" }, 2, "Betclic 1. Liga") === "ligaZawodowa", "liga i sparing: profil szczebla");
  ok(profilMeczu({ poziom: 6, liga: "IV liga śląska", rezerwy: true }).id === "rezerwy" && profilMeczu({ poziom: 6, liga: "IV liga śląska", rezerwy: true }).grupa === "regionalni", "rezerwy: profil rezerw, komentatorzy szczebla");
  ok(profilMeczu({ poziom: 1, dyscyplina: "futsal" }).oprawa.streszczony && profilMeczu({ poziom: 1, dyscyplina: "plaza" }).oprawa.streszczony, "hala i plaża: streszczone");
  ok(PROFILE.kadra.oprawa.hymn && PROFILE.uefa.oprawa.slownikWymowy && PROFILE.ligaZawodowa.oprawa.studio && !PROFILE.mlodziez.styl.krytyka, "oprawa: hymn kadry, słownik wymowy UEFA, studio TV, młodzież bez ostrej krytyki");
  for (const p of Object.values(PROFILE)) {
    ok((FRAZY_DUETU[p.zapowiedz]?.length ?? 0) >= 1 && (FRAZY_DUETU[p.cisza]?.length ?? 0) >= 2, `profil ${p.id}: zapowiedź i tematy w ciszy`);
    ok(p.tematy.length >= 1 && !!p.klimat, `profil ${p.id}: klimat i tematy z tabeli planu`);
  }
  for (const r of RODZAJE) { const d = duetMeczu({ ...r, dom: "x", gosc: "y" }); ok(!!d.profil && !!d.sprawozdawca && !!d.ekspert, `${r.opis}: profil ${d.profil.id} i 2 komentatorów`); }
  const d1 = duetMeczu({ dom: "lech", gosc: "x", poziom: 1, rozgrywki: "puchar", puchar: "STS Puchar Polski — 1/16 finału" }), d2 = duetMeczu({ dom: "lech", gosc: "y", poziom: 1, rozgrywki: "puchar", puchar: "STS Puchar Polski — Finał" });
  ok(d1.sprawozdawca.dna === d2.sprawozdawca.dna, "puchar: ten sam duet w kolejnych rundach");
  const k1 = duetMeczu({ dom: "kadra-pl", gosc: "kadra-rywal", poziom: 1, rozgrywki: "kadra" }), k2 = duetMeczu({ dom: "kadra-rywal", gosc: "kadra-pl", poziom: 1, rozgrywki: "kadra" });
  ok(k1.sprawozdawca.dna === k2.sprawozdawca.dna, "kadra: ten sam duet u siebie i na wyjeździe");
}

console.log("• wymyśleni Polacy, bez prawdziwych komentatorów i dziennikarzy");
for (const o of wszyscy) {
  ok(IMIONA.has(o.imie), `polskie imię z puli gry: ${o.imie}`);
  ok(NAZW.has(o.nazwisko), `polskie nazwisko z puli gry: ${o.nazwisko}`);
  ok(!czyPrawdziwaOsobaMediow(o.imie, o.nazwisko), `nie prawdziwa osoba: ${o.imie} ${o.nazwisko}`);
  ok(o.plec === "M" || o.nazwisko === nazwiskoZenskie(o.nazwisko), `żeńska forma nazwiska: ${o.imie} ${o.nazwisko}`);
  ok(Object.values(o.cechy).every((v) => Number.isInteger(v) && v >= 1 && v <= 20), "cechy w skali 1–20");
  ok(o.wiek >= 26 && o.wiek <= 71, `wiek ${o.wiek}`);
}
ok(PRZYKLADY_FILTRA.every(([i, n]) => czyPrawdziwaOsobaMediow(i, n)), "filtr łapie wszystkie wpisy listy prawdziwych komentatorów");
ok(czyPrawdziwaOsobaMediow("Anna", "Szpakowska") && czyPrawdziwaOsobaMediow("Piotr", "Borek"), "filtr: rzadkie nazwiska z mediów blokowane w całości (także żeńska forma)");
ok(czyPrawdziwaOsobaMediow("Robert", "Lewandowski"), "filtr: wspólna bariera prawdziwych osób z danych gry (np. kadrowicz)");
let duzaPula = 0, prawdziwych = 0;
for (let k = 0; k < 4000; k++) { const o = osobaKomentatora(`proba|${k}`, k % 2 ? "ekspert" : "sprawozdawca", k % 3 ? "lokalni" : "zawodowi", { woj: WOJ[k % WOJ.length] }); duzaPula++; if (czyPrawdziwaOsobaMediow(o.imie, o.nazwisko)) prawdziwych++; }
ok(prawdziwych === 0, `4000 wygenerowanych osób — 0 prawdziwych (${prawdziwych}/${duzaPula})`);
const ekspTypy = new Set(wszyscy.filter((o) => o.rola === "ekspert").map((o) => o.rodowod));
ok(ekspTypy.has("bylyPilkarz") && ekspTypy.has("bylyTrener") && ekspTypy.has("bylyBramkarz"), `eksperci to także byli piłkarze, bramkarze i trenerzy (${[...ekspTypy].join(", ")})`);

console.log("• DNA stałe między dniami, stały duet klubu");
{
  const m: MeczDoPrzydzialu = { dom: "klubA", gosc: "klubB", poziom: 8, woj: "małopolskie" };
  const a = JSON.stringify(duetMeczu(m)), b = JSON.stringify(duetMeczu({ ...m, gosc: "klubC" }));
  const osobyD = (d: ReturnType<typeof duetMeczu>) => JSON.stringify([d.klucz, d.sprawozdawca, d.ekspert, d.chemia]);
  const c = osobyD(duetMeczu({ ...m, ...rodzajZMeczu({ dom: "klubA", gosc: "klubB", puchar: "Sparing — Klub B" }) }));
  ok(a === JSON.stringify(duetMeczu({ ...m })), "ten sam mecz (inny dzień, inna kolejka, inny sezon) → identyczny duet i DNA");
  ok(a === b, "lokalnie: ten sam duet gospodarza bez względu na rywala");
  ok(osobyD(duetMeczu(m)) === c, "lokalnie: stały duet klubu także w sparingu");
  const e: MeczDoPrzydzialu = { dom: "lech", gosc: "pogon", poziom: 1 };
  ok(JSON.stringify(duetMeczu(e)) === JSON.stringify(duetMeczu({ ...e, gosc: "legia" })), "Ekstraklasa: stały duet gospodarza w lidze");
  ok(duetMeczu(e).klucz !== duetMeczu({ ...e, rozgrywki: "uefa" }).klucz, "Ekstraklasa: inny duet w Europie niż w lidze");
  // „dni”: komentator meczu tworzony od nowa (kolejne dni, wczytanie zapisu) → ta sama para
  const osoby = [1, 2, 3].map((d) => new Komentator({ osoba: () => undefined, bramkarz: () => undefined, druzyny: { dom: "Lech Poznań", gosc: "Pogoń Szczecin" }, poziom: 1, widzow: 1, pojemnosc: 1, ziarno: d, duet: duetMeczu(e) }, () => {}).duet);
  ok(osoby.every((x) => x.sprawozdawca.dna === osoby[0].sprawozdawca.dna && x.ekspert.dna === osoby[0].ekspert.dna), "komentator kolejnych dni: to samo DNA obu osób");
  const bez = new Komentator({ osoba: () => undefined, bramkarz: () => undefined, druzyny: { dom: "A", gosc: "B" }, poziom: 9, widzow: 1, pojemnosc: 1, ziarno: 1 }, () => {});
  ok(!!bez.duet.sprawozdawca && !!bez.duet.ekspert, "komentator bez podanego duetu i tak ma 2 osoby (nigdy sam spiker)");
}

console.log("• mecz: mówią obie osoby, ekspert ocenia, rozmowa w ciszy");
{
  const wyp: Wypowiedz[] = [];
  const kom = new Komentator({ osoba: (id) => ({ imie: "Jan", nazwisko: id === "a" ? "Kowalski" : "Nowak", strona: id === "a" ? "dom" : "gosc", bramkarz: id === "b" }), bramkarz: (s) => (s === "dom" ? "a" : "b"),
    druzyny: { dom: "Lech Poznań", gosc: "Pogoń Szczecin" }, poziom: 1, widzow: 30000, pojemnosc: 40000, ziarno: 7, duet: duetMeczu({ dom: "lech", gosc: "pogon", poziom: 1 }) }, (w) => wyp.push(w));
  const L = losZ(3); let t = 0, gd = 0;
  kom.przyjmij({ typ: "gwizdek", rodzaj: "start" }, t);
  for (let min = 1; min <= 90; min++) {
    t += 8000 + L() * 30000; kom.przyjmij({ typ: "minuta", min, polowa: min > 45 ? 2 : 1, gd, gg: 0, dom: "", gosc: "" }, t);
    if (min === 45) { t += 1000; kom.przyjmij({ typ: "minuta", min, polowa: 1, gd, gg: 0, dom: "", gosc: "", wazne: "przerwa" }, t); }
    if (min % 15 === 0) { gd++; t += 500; kom.przyjmij({ typ: "gol", strona: "dom", kto: "a", karny: false, glowka: false, dystans: 10, gd, gg: 0, min }, t); }
    for (let k = 0; k < 40; k++) { t += 250; kom.tik(t); }
  }
  t += 1000; kom.przyjmij({ typ: "minuta", min: 90, polowa: 2, gd, gg: 0, dom: "", gosc: "", wazne: "koniec" }, t);
  for (let k = 0; k < 40; k++) { t += 250; kom.tik(t); }
  const spr = wyp.filter((w) => w.mowca === "sprawozdawca"), eks = wyp.filter((w) => w.mowca === "ekspert");
  ok(wyp.every((w) => (w.mowca === "sprawozdawca" || w.mowca === "ekspert") && !!w.osoba && w.osoba === kom.duet[w.mowca!]), "każda wypowiedź ma mówiącego z duetu");
  ok(spr.length > 10 && eks.length >= 6, `mówią obie osoby (sprawozdawca ${spr.length}, ekspert ${eks.length})`);
  ok(eks.some((w) => /^eGol/.test(w.kat)), "ekspert ocenia gole");
  ok(eks.some((w) => w.kat === "ePrzerwa" || w.kat === "ePrzerwaPrzewaga") && eks.some((w) => /^eKoniec/.test(w.kat)), "ekspert w przerwie i po meczu");
  ok(wyp.some((w) => w.kat === "sPytanie") || eks.some((w) => /^eCisza|eOdpowiedz|ePrzewaga/.test(w.kat)), "rozmowa w ciszy (pytanie i odpowiedź albo uwaga eksperta)");
  ok(wyp.every((w) => !/[{}]|undefined|null|NaN/.test(w.tekst) && w.tekst.length <= 70), "zdania pełne i krótkie");
  ok(wyp.filter((w) => w.kat === "ePrzewaga" || w.kat === "ePrzerwaPrzewaga" || w.kat === "eKoniecZasluzone").every((w) => /Lech/.test(w.tekst)), "wnioski o przewadze tylko z policzonych zdarzeń (tu nikt nie oddał strzału — żadnej przewagi gości)");
}

console.log("• K2: profil w meczu — zapowiedź, streszczenie hali i plaży, młodzież bez ostrej krytyki");
{
  const graj = (m: MeczDoPrzydzialu, z = 5) => {
    const wyp: Wypowiedz[] = [];
    const kom = new Komentator({ osoba: (id) => ({ imie: "Jan", nazwisko: id.startsWith("d") ? "Kowalski" : "Nowak", strona: id.startsWith("d") ? "dom" : "gosc", bramkarz: id.endsWith("0") }), bramkarz: (s) => (s === "dom" ? "d0" : "g0"),
      druzyny: { dom: "Lech Poznań", gosc: "Pogoń Szczecin" }, poziom: m.poziom, widzow: 500, pojemnosc: 2000, ziarno: z, duet: duetMeczu(m) }, (w) => wyp.push(w));
    const L = losZ(z); let t = 0;
    kom.przyjmij({ typ: "gwizdek", rodzaj: "start" }, t);
    for (let min = 1; min <= 90; min++) {
      kom.przyjmij({ typ: "minuta", min, polowa: min > 45 ? 2 : 1, gd: 0, gg: 0, dom: "", gosc: "" }, t);
      for (let i = 0; i < 12; i++) { t += 1500 + L() * 2500; const s = L() < 0.5 ? "dom" : "gosc", p = s === "dom" ? "d" : "g"; kom.przyjmij({ typ: "kopniecie", rodzaj: L() < 0.3 ? "prowadzenie" : "podanie", kto: `${p}${1 + Math.floor(L() * 9)}`, doKogo: `${p}${1 + Math.floor(L() * 9)}`, strona: s, x: 0, z: 0, sila: 0.4 }, t); kom.tik(t); }
      if (min % 3 === 0) { t += 700; kom.przyjmij({ typ: "odcinek", zd: "strzal", kto: "d5", poprzedni: "d5", strona: "dom", x: 50, z: 0, dystans: 12 }, t); }
      if (min % 9 === 0) { t += 500; kom.przyjmij({ typ: "kartka", kolor: "zolta", kto: "g4", strona: "gosc" }, t); }
    }
    return wyp;
  };
  const e = graj({ dom: "lech", gosc: "pogon", poziom: 1, liga: "PKO BP Ekstraklasa" });
  ok(e.some((w) => w.kat === "zap_ligaZawodowa"), "zapowiedź profilu po pierwszym gwizdku (Ekstraklasa: telewizja)");
  ok(e.some((w) => w.kat === "podanie" || w.kat === "prowadzenie"), "pełny komentarz w lidze (drobne akcje też)");
  const f = graj({ dom: "lech", gosc: "pogon", poziom: 1, dyscyplina: "futsal" });
  ok(f.some((w) => w.kat === "zap_futsal") && !f.some((w) => ["podanie", "seria", "dlugie", "prowadzenie", "odbior", "aut"].includes(w.kat)), "hala: streszczony — bez drobnych akcji, z zapowiedzią");
  ok(f.length < e.length, `hala: mniej zdań niż w lidze (${f.length} < ${e.length})`);
  let ostre = 0;
  for (const z of [1, 2, 3, 4, 5, 6]) ostre += graj({ dom: `j${z}`, gosc: "y", poziom: 1, mlodziez: true }, z).filter((w) => ["eGolKrytyka", "ePudloKrytyka", "eKartkaSpor"].includes(w.kat)).length;
  ok(ostre === 0, "młodzież: ekspert bez ostrej krytyki nieletnich (6 meczów)");
  const lok = graj({ dom: "wies", gosc: "y", poziom: 8, liga: "Klasa A (Kraków I)" }, 9);
  ok(lok.some((w) => w.kat === "zap_lokalna"), "klasa A: lokalna transmisja klubowa");
}

console.log("• głos: dwa profile mowy urządzenia");
{
  const v = (name: string) => ({ name, lang: "pl-PL", localService: false, voiceURI: name, default: false });
  const dwa = glosyDuetu([v("Microsoft Marek Online (Natural) - Polish (Poland)"), v("Microsoft Zofia Online (Natural) - Polish (Poland)"), v("Google polski")]);
  ok(!!dwa && dwa[0].glos.name !== dwa[1].glos.name, `dwa równie dobre głosy → dwa różne (${dwa?.map((x) => x.glos.name).join(" / ")})`);
  const jeden = glosyDuetu([v("Microsoft Marek Online (Natural) - Polish (Poland)"), v("eSpeak Polish")]);
  ok(!!jeden && jeden[0] === jeden[1], "drugi głos gorszy → ten sam głos, różnicuje profil mowy");
  ok(glosyDuetu([{ ...v("Samantha"), lang: "en-US" }]) === null, "brak polskiego głosu → napisy");
  const d = duetMeczu({ dom: "x", gosc: "y", poziom: 2 });
  const ps = parametryWypowiedzi(null, 0.5, 1, d.sprawozdawca.mowa), pe = parametryWypowiedzi(null, 0.5, 1, d.ekspert.mowa);
  ok(ps.rate > pe.rate && ps.pitch > pe.pitch, `sprawozdawca szybciej i wyżej (${ps.rate.toFixed(2)}/${ps.pitch.toFixed(2)} vs ${pe.rate.toFixed(2)}/${pe.pitch.toFixed(2)})`);
}

// pkt 48 (sesja 7): skład komentarza wg realizacji szczebla — EK…II liga, UEFA i kadry duet; III–IV jeden głos; niżej amator; nigdy zero
console.log("• skład komentarza wg szczebla (duet / jeden / amator)");
{ const sk = (poziom: number, rozgrywki?: MeczDoPrzydzialu["rozgrywki"]) => duetMeczu({ dom: "a", gosc: "b", poziom, rozgrywki } as MeczDoPrzydzialu).sklad;
  ok(sk(1) === "duet" && sk(2) === "duet" && sk(3) === "duet", "Ekstraklasa–II liga: duet");
  ok(sk(4) === "jeden" && sk(5) === "jeden", "III–IV liga: jeden głos");
  ok(sk(6) === "amator" && sk(9) === "amator", "V liga i niżej: amatorski głos");
  ok(sk(7, "uefa") === "duet" && sk(8, "kadra") === "duet", "UEFA i kadry: zawsze duet");
}

console.log(`\n${testy - bledy}/${testy} OK${bledy ? ` — ${bledy} BŁĘDÓW` : ""}`);
process.exit(bledy ? 1 : 0);
