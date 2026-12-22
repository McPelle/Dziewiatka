// Tester duetu komentatorów (K1): sprawozdawca + ekspert na KAŻDYM meczu.
//  • każdy rodzaj meczu (klasy C–A, okręgówka, IV–II liga, I liga, Ekstraklasa, puchary, UEFA, kadra, młodzież, hala, plaża) ma 2 różne osoby;
//  • DNA i osoby stałe między dniami (klucz duetu bez daty, kolejki i sezonu), stały duet lokalny klubu (liga = puchar);
//  • wymyśleni Polacy: polskie imiona z puli gry, nazwisko z puli gry (także żeńska forma), żadnych prawdziwych komentatorów i dziennikarzy;
//  • cechy 1–20, dwa różne profile mowy (sprawozdawca żwawiej i wyżej, ekspert wolniej i niżej), różne powiedzonka;
//  • w meczu mówią obie osoby: ekspert ocenia gole, rozmawiają w ciszy, każda wypowiedź ma oznaczenie mówiącego;
//  • głos: ranking polskich głosów urządzenia, drugi równie dobry głos dla eksperta.
// Uruchom: npx tsx scripts/komentarz3d/tester-duet.ts
import "../../src/engine/osobyGenerowane/realne"; // bariera prawdziwych osób z danych gry (w grze wczytuje ją swiat.ts)
import { duetMeczu, grupaMeczu, czyPrawdziwaOsobaMediow, osobaKomentatora, type MeczDoPrzydzialu, type OsobaKomentatora } from "../../src/ui/komentarz3d/duet";
import { PRZYKLADY_FILTRA } from "../../src/ui/komentarz3d/duet/prawdziwi";
import { Komentator, type Wypowiedz } from "../../src/ui/komentarz3d/komentator";
import { glosyDuetu, parametryWypowiedzi } from "../../src/ui/komentarz3d/wyborGlosu";
import { IMIONA_K_MLODE, IMIONA_K_STARE, IMIONA_M_MLODE, IMIONA_M_SREDNIE, IMIONA_M_STARE } from "../../src/engine/generatorSwiata/slowniki";
import { NAZWISKA, NAZWISKA_GORALSKIE, NAZWISKA_KASZUBSKIE, NAZWISKA_MAZURSKIE, NAZWISKA_PODLASKIE, NAZWISKA_SLASKIE } from "../../src/data/nazwy";
import { nazwiskoZenskie } from "../../src/engine/generatorSwiata/osoby";
import { losZ } from "../../src/ui/komentarz3d/bezPowtorzen";

let bledy = 0, testy = 0;
const ok = (w: boolean, opis: string) => { testy++; if (!w) { bledy++; console.log("  ✗", opis); } };

const IMIONA = new Set([...IMIONA_K_MLODE, ...IMIONA_K_STARE, ...IMIONA_M_MLODE, ...IMIONA_M_SREDNIE, ...IMIONA_M_STARE]);
const NAZW = new Set([...NAZWISKA, ...NAZWISKA_GORALSKIE, ...NAZWISKA_KASZUBSKIE, ...NAZWISKA_MAZURSKIE, ...NAZWISKA_PODLASKIE, ...NAZWISKA_SLASKIE].flatMap((n) => [n, nazwiskoZenskie(n)]));
const WOJ = ["śląskie", "małopolskie", "pomorskie", "podlaskie", "warmińsko-mazurskie", "mazowieckie", "opolskie", undefined];

const RODZAJE: (Omit<MeczDoPrzydzialu, "dom" | "gosc"> & { opis: string })[] = [
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((poziom) => ({ opis: `liga poziom ${poziom}`, poziom })),
  { opis: "rezerwy w IV lidze", poziom: 5 },
  { opis: "wojewódzki PP", poziom: 7, rozgrywki: "puchar" as const, puchar: "Puchar Polski — ZPN" },
  { opis: "STS Puchar Polski", poziom: 2, rozgrywki: "puchar" as const, puchar: "Puchar Polski" },
  { opis: "Superpuchar", poziom: 1, rozgrywki: "puchar" as const, puchar: "Superpuchar" },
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
ok(grupaMeczu({ poziom: 3 }) === "zawodowi" && grupaMeczu({ poziom: 4 }) === "regionalni" && grupaMeczu({ poziom: 6 }) === "regionalni" && grupaMeczu({ poziom: 7 }) === "lokalni" && grupaMeczu({ poziom: 9 }) === "lokalni",
  "grupy: II liga i wyżej zawodowi, III liga–okręgówka regionalni, klasy A–C lokalni");
ok(grupaMeczu({ poziom: 8, rozgrywki: "uefa" }) === "zawodowi" && grupaMeczu({ poziom: 1, dyscyplina: "futsal" }) === "futsal" && grupaMeczu({ poziom: 1, mlodziez: true }) === "mlodziez", "UEFA zawodowo, hala, młodzież");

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
  const c = osobyD(duetMeczu({ ...m, rozgrywki: "puchar", puchar: "Puchar Polski — ZPN" }));
  ok(a === JSON.stringify(duetMeczu({ ...m })), "ten sam mecz (inny dzień, inna kolejka, inny sezon) → identyczny duet i DNA");
  ok(a === b, "lokalnie: ten sam duet gospodarza bez względu na rywala");
  ok(osobyD(duetMeczu(m)) === c, "lokalnie: stały duet klubu także w pucharze");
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

console.log(`\n${testy - bledy}/${testy} OK${bledy ? ` — ${bledy} BŁĘDÓW` : ""}`);
process.exit(bledy ? 1 : 0);
