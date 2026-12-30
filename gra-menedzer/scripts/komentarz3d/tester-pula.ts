// Tester puli komentatorów świata (K3 + K4, sekcje 4, 7 i 9 planu komentatorów):
//  • ~400 wymyślonych Polaków w grupach (zawodowi 24, regionalni 4/woj., lokalni 18/woj., młodzież 10, futsal 6, plaża 4);
//  • unikalność: różne DNA, imię z nazwiskiem, słownik (powiedzonka + porównanie) i brzmienie głosu — także po 12 sezonach;
//  • zapis w stanie gry: DNA nie zmienia się między dniami, pamięć meczów i typy po zapisie/wczytaniu, stary zapis bez pola działa;
//  • lokalny i regionalny duet z województwa klubu (nigdy „obcy”), ekspert-były zawodnik z regionu i poziomu grupy;
//  • kariery: emerytury, awanse lokalny → regionalny → zawodowy, nowi co sezon, liczebność stała;
//  • trafność: ekspert z większą wiedzą częściej trafia typ z przerwy; pamięć w komentarzu tylko z liczb z zapisu;
//  • chemia duetu rośnie ze wspólnymi meczami i sezonami.
// Uruchom: npx tsx scripts/komentarz3d/tester-pula.ts
import { ustawZiarno } from "../testy-gry/srodowisko";
import "../../src/engine/osobyGenerowane/realne";
import { nowaGra } from "../../src/engine/swiat";
import { nowySezon } from "../../src/engine/sezon";
import { SCIEZKI } from "../../src/data/sciezki";
import { wojKlubu } from "../../src/engine/regiony";
import {
  chemiaDuetu, czyPrawdziwaOsobaMediow, DUETY, duetMeczuSwiata, kluczMowy, kluczSlownika, osobaZZapisu, pamiecDuetu, przelomSezonuKomentatorow, ROZMIAR_PULI,
  stanKomentatorow, WOJEWODZTWA, wszystkieSloty, zapamietajMecz, type DuetKomentatorow, type StanKomentatorow, type ZapisKomentatora,
} from "../../src/ui/komentarz3d/duet";
import { osobySwiata, polskiBylyZawodnik, rankingDuetow, zarejestrujOsobySwiata } from "../../src/ui/komentarz3d/duet/pula";
import { czolowka, hitMeczu } from "../../src/ui/komentarz3d/duet/wazne";
import { Komentator, type Wypowiedz } from "../../src/ui/komentarz3d/komentator";
import { IMIONA_K_MLODE, IMIONA_K_STARE, IMIONA_M_MLODE, IMIONA_M_SREDNIE, IMIONA_M_STARE } from "../../src/engine/generatorSwiata/slowniki";
import { IMIONA as IMIONA_ZAWODNIKOW } from "../../src/data/nazwy"; // druga pula imion gry: stąd mają je zawodnicy, więc i emerytowani eksperci
import { losZ } from "../../src/ui/komentarz3d/bezPowtorzen";

let bledy = 0, testy = 0;
const ok = (w: boolean, opis: string) => { testy++; if (!w) { bledy++; console.log("  ✗", opis); } else if (process.env.GADAJ) console.log("  ✓", opis); };
const IMIONA = new Set([...IMIONA_ZAWODNIKOW, ...IMIONA_K_MLODE, ...IMIONA_K_STARE, ...IMIONA_M_MLODE, ...IMIONA_M_SREDNIE, ...IMIONA_M_STARE]);
const kopia = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

type Em = { id: string; imie: string; nazwisko: string; dna?: number; wiek: number; poz: string; klub: string; klubId: string; poziom: number; sezon: number; mecze: number; doSztabu?: string };
const LIGI = [{ poziom: 1, nazwa: "Ekstraklasa" }, { poziom: 2, nazwa: "I liga" }, { poziom: 3, nazwa: "II liga" }, { poziom: 4, nazwa: "III liga, gr. IV" }, { poziom: 5, nazwa: "IV liga małopolska" },
  { poziom: 6, nazwa: "V liga małopolska (zachód)" }, { poziom: 7, nazwa: "Klasa okręgowa (Kraków I)" }, { poziom: 8, nazwa: "Klasa A (Kraków I)" }, { poziom: 9, nazwa: "Klasa B (Kraków I)" }];
const KLUBY: Record<string, { nazwa: string; miasto: string; woj?: string }> = {};
WOJEWODZTWA.forEach((w, i) => { for (let p = 1; p <= 9; p++) KLUBY[`k${i}-${p}`] = { nazwa: `Klub ${i}-${p}`, miasto: "X", woj: w }; });
/** Sztuczny świat: emerytury co sezon (Polacy z różnych poziomów i województw + obcokrajowcy i prawdziwe nazwiska, które muszą odpaść). */
function swiat(sezon = 2026) {
  return { sezon, ligi: LIGI, kluby: KLUBY, emerytury: [] as Em[] };
}
function emerytury(s: ReturnType<typeof swiat>, sezon: number) {
  const L = losZ(sezon);
  const imiona = [...IMIONA_M_SREDNIE, ...IMIONA_M_MLODE], nazw = ["Kowalczyk", "Wróbel", "Pietrzak", "Sikora", "Bielecki", "Sowa", "Kubiak", "Jaworski", "Czarnecki", "Kaczmarczyk", "Głowacki", "Zawada"];
  for (let i = 0; i < 40; i++) {
    const w = Math.floor(L() * 16), p = 1 + Math.floor(L() * 9);
    s.emerytury.push({ id: `z${sezon}-${i}`, imie: imiona[Math.floor(L() * imiona.length)], nazwisko: nazw[Math.floor(L() * nazw.length)] + (i % 3 ? "" : ""), dna: Math.floor(L() * 2 ** 32), wiek: 33 + Math.floor(L() * 5),
      poz: L() < 0.12 ? "BR" : "POM", klub: KLUBY[`k${w}-${p}`].nazwa, klubId: `k${w}-${p}`, poziom: p, sezon, mecze: 40 + Math.floor(L() * 300) });
  }
  s.emerytury.push({ id: `obcy${sezon}`, imie: "Karl-Johan", nazwisko: "Johnsson", wiek: 36, poz: "BR", klub: "Klub 0-1", klubId: "k0-1", poziom: 1, sezon, mecze: 999 });
  s.emerytury.push({ id: `real${sezon}`, imie: "Dariusz", nazwisko: "Szpakowski", wiek: 36, poz: "POM", klub: "Klub 0-1", klubId: "k0-1", poziom: 1, sezon, mecze: 998 });
  s.emerytury.push({ id: `serb${sezon}`, imie: "Marko", nazwisko: "Jovanović", wiek: 36, poz: "POM", klub: "Klub 0-2", klubId: "k0-2", poziom: 2, sezon, mecze: 997 });
  if (s.emerytury.length > 400) s.emerytury.splice(0, s.emerytury.length - 400);
}

function sprawdzPule(st: StanKomentatorow, sezon: number, opis: string, wojK: (id: string) => string | undefined = (id) => KLUBY[id]?.woj) {
  const sl = wszystkieSloty(), osoby = sl.map((x) => st.osoby[st.sloty[x.klucz]]);
  ok(osoby.every(Boolean) && osoby.length === ROZMIAR_PULI && new Set(osoby.map((o) => o.id)).size === ROZMIAR_PULI, `${opis}: każde miejsce obsadzone, ${ROZMIAR_PULI} różnych osób`);
  const N = osoby.length, u = (f: (o: (typeof osoby)[number]) => unknown) => new Set(osoby.map(f)).size;
  ok(u((o) => o.dna) === N, `${opis}: unikalne DNA ${u((o) => o.dna)}/${N}`);
  ok(u((o) => `${o.imie} ${o.nazwisko}`) === N, `${opis}: unikalne imię i nazwisko ${u((o) => `${o.imie} ${o.nazwisko}`)}/${N}`);
  ok(u(kluczSlownika) === N, `${opis}: unikalny słownik (powiedzonka + porównanie) ${u(kluczSlownika)}/${N}`);
  ok(u((o) => kluczMowy(osobaZZapisu(o, sezon).mowa)) === N, `${opis}: unikalne brzmienie głosu ${u((o) => kluczMowy(osobaZZapisu(o, sezon).mowa))}/${N}`);
  const ch = (o: (typeof osoby)[number]) => JSON.stringify(osobaZZapisu(o, sezon).cechy);
  ok(u(ch) === N, `${opis}: unikalny charakter (8 cech) ${u(ch)}/${N}`);
  const zle = osoby.filter((o) => !IMIONA.has(o.imie) || czyPrawdziwaOsobaMediow(o.imie, o.nazwisko) || !/^[A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż-]+[a-ząćęłńóśźż]$/.test(o.nazwisko));
  ok(!zle.length, `${opis}: wymyśleni Polacy (imię z puli gry, polskie nazwisko, nikt prawdziwy)${zle.length ? " — " + zle.slice(0, 3).map((o) => `${o.imie} ${o.nazwisko}`).join(", ") : ""}`);
  for (let i = 0; i < sl.length; i++) {
    const o = osoby[i], x = sl[i];
    if (o.grupa !== x.g || o.rola !== x.r) { ok(false, `${opis}: ${o.id} w złej grupie/roli (${o.grupa}/${o.rola} na ${x.klucz})`); break; }
    if ((x.g === "regionalni" || x.g === "lokalni") && o.woj !== x.woj) { ok(false, `${opis}: ${o.imie} ${o.nazwisko} spoza województwa (${o.woj} na ${x.klucz})`); break; }
  }
  const wiek = osoby.map((o) => sezon - o.rokUr);
  ok(wiek.every((w) => w >= 22 && w <= 76), `${opis}: wiek ${Math.min(...wiek)}–${Math.max(...wiek)}`);
  const byli = osoby.filter((o) => o.byly);
  ok(byli.every((o) => o.rola === "ekspert" && (o.rodowod === "bylyPilkarz" || o.rodowod === "bylyBramkarz") && polskiBylyZawodnik(o.imie, o.nazwisko)), `${opis}: byli zawodnicy tylko jako eksperci, Polacy`);
  const grupaPoz = (p: number) => (p <= 3 ? "zawodowi" : p <= 7 ? "regionalni" : "lokalni");
  ok(byli.every((o) => o.od !== o.z || grupaPoz(o.byly!.poziom) === o.grupa), `${opis}: były zawodnik zaczyna w grupie pasującej do poziomu kariery`);
  ok(byli.every((o) => o.grupa === "zawodowi" || o.od !== o.z || wojK(o.byly!.klubId) === o.woj), `${opis}: regionalny/lokalny były zawodnik z klubu swojego województwa`);
  return osoby;
}

console.log("• pula: grupy z sekcji 4, unikalność (sekcja 9)");
{
  ok(ROZMIAR_PULI >= 380 && ROZMIAR_PULI <= 420, `pula ~400 osób (${ROZMIAR_PULI})`);
  const n = (g: keyof typeof DUETY) => wszystkieSloty().filter((x) => x.g === g).length;
  ok(n("zawodowi") === 24 && n("regionalni") === 64 && n("lokalni") === 288 && n("mlodziez") === 10 && n("futsal") === 6 && n("plaza") === 4,
    `grupy: zawodowi ${n("zawodowi")}, regionalni ${n("regionalni")}, lokalni ${n("lokalni")}, młodzież ${n("mlodziez")}, futsal ${n("futsal")}, plaża ${n("plaza")}`);
  const s = swiat();
  const st = stanKomentatorow(s);
  sprawdzPule(st, 2026, "start");
  ok(stanKomentatorow(s) === st, "stan tworzony raz (leniwie) i trzymany w stanie gry");
  const t0 = Date.now(); stanKomentatorow(swiat()); const ms = Date.now() - t0;
  ok(ms < 1500, `utworzenie puli szybkie (${ms} ms)`);
  ok(JSON.stringify(st).length < 200_000, `zapis puli mały (${Math.round(JSON.stringify(st).length / 1024)} KB)`);
  const os = Object.values(st.osoby).map((z) => osobaZZapisu(z, 2026));
  ok(os.every((o) => Object.values(o.cechy).every((c) => c >= 1 && c <= 20)), "cechy 1–20");
  const tak = os.filter((o) => o.rola === "ekspert").map((o) => o.cechy.wiedzaTaktyczna + o.cechy.dokladnosc);
  ok(Math.max(...tak) - Math.min(...tak) >= 15, `eksperci różnią się wiedzą i dokładnością (${Math.min(...tak)}–${Math.max(...tak)})`);
  ok(os.every((o) => o.powiedzonka.length === 2 && o.powiedzonka[0] !== o.powiedzonka[1] && /!$/.test(o.porownanie)), "każdy ma 2 różne powiedzonka i ulubione porównanie");
}

console.log("• zapis: DNA stałe między dniami, stary zapis, uszkodzony stan, pamięć po wczytaniu");
{
  const s = swiat(); const st = stanKomentatorow(s);
  const m = { dom: "k5-8", gosc: "k5-9", poziom: 8, liga: "Klasa A (Kraków I)", woj: "małopolskie" };
  const d1 = duetMeczuSwiata(s, m);
  const dni = [0, 1, 2, 3].map(() => { const z = kopia(s); return duetMeczuSwiata(z, m); });
  ok(dni.every((d) => d.sprawozdawca.dna === d1.sprawozdawca.dna && d.ekspert.dna === d1.ekspert.dna && JSON.stringify(d) === JSON.stringify(d1)), "kolejne dni i wczytanie zapisu: te same osoby, DNA, cechy, głos");
  ok(duetMeczuSwiata(s, { ...m, gosc: "k3-8" }).ekspert.id === d1.ekspert.id, "lokalny duet gospodarza nie zależy od rywala");
  const stary = { sezon: 2026, ligi: LIGI, kluby: KLUBY } as Record<string, unknown> & { sezon: number };
  const ds = duetMeczuSwiata(stary, m);
  ok(!!ds.sprawozdawca && !!ds.ekspert && !!(stary as { komentatorzy?: unknown }).komentatorzy, "stary zapis bez s.komentatorzy: pula tworzy się sama");
  for (const zly of [null, "x", { wersja: 0 }, { wersja: 1, osoby: 5 }, 42]) {
    const z = { sezon: 2026, ligi: LIGI, kluby: KLUBY, komentatorzy: zly } as unknown as Record<string, unknown> & { sezon: number };
    let d: DuetKomentatorow | undefined; try { d = duetMeczuSwiata(z, m); } catch { /* */ }
    ok(!!d?.sprawozdawca && !!d.ekspert, `uszkodzony stan (${JSON.stringify(zly)}) → nowa pula, mecz ma duet`);
  }
  zapamietajMecz(s, d1, { s: 2026, d: "k5-8", g: "k5-9", w: "2:1", typ: "1", ok: true });
  zapamietajMecz(s, d1, { s: 2026, d: "k5-8", g: "k5-7", w: "0:0", typ: "2", ok: false });
  zapamietajMecz(s, d1, { s: 2026, d: "k5-6", g: "k5-8", w: "1:3", typ: "2", ok: true });
  const w = kopia(s);
  const p = pamiecDuetu(w, duetMeczuSwiata(w, m), "k5-8", "k5-9");
  ok(p.poprzedni?.w === "2:1" && p.meczeGospodarza === 3 && p.typy?.[0] === 2 && p.typy?.[1] === 3, "pamięć meczów i typów eksperta po zapisie i wczytaniu");
  const p2 = pamiecDuetu(w, duetMeczuSwiata(w, m), "k5-9", "k5-8");
  ok(p2.poprzedni?.d === "k5-8", "pamięć działa także w rewanżu (drużyny zamienione)");
  for (let i = 0; i < 30; i++) zapamietajMecz(s, d1, { s: 2026, d: "k5-8", g: "k5-1", w: "1:0" });
  ok(stanKomentatorow(s).pamiec[`${d1.sprawozdawca.id}|${d1.ekspert.id}`].length === 12, "pamięć duetu ograniczona do 12 ostatnich meczów (mały zapis)");
  const przed = stanKomentatorow(s); zapamietajMecz(s, d1, { s: 2026, d: "k5-8", g: "k5-2", w: "4:4" });
  ok(stanKomentatorow(s) !== przed && przed.pamiec[`${d1.sprawozdawca.id}|${d1.ekspert.id}`].every((x) => x.w !== "4:4"), "zapis pamięci przez nowy obiekt stanu (copy-on-write), stary obiekt bez zmian");
  const ch0 = chemiaDuetu(stanKomentatorow(swiat()), st.osoby[d1.sprawozdawca.id], st.osoby[d1.ekspert.id], 2026);
  const ch1 = chemiaDuetu(stanKomentatorow(s), st.osoby[d1.sprawozdawca.id], st.osoby[d1.ekspert.id], 2026);
  ok(ch1 > ch0, `chemia rośnie ze wspólnymi meczami (${ch0.toFixed(2)} → ${ch1.toFixed(2)})`);
  ok(chemiaDuetu(stanKomentatorow(s), st.osoby[d1.sprawozdawca.id], st.osoby[d1.ekspert.id], 2029) > ch1, "chemia rośnie ze wspólnymi sezonami");
}

console.log("• duet z województwa klubu (sekcja 7: lokalny klub nie dostaje obcego duetu)");
{
  const s = swiat();
  for (const [id, k] of Object.entries(KLUBY)) {
    const p = Number(id.split("-")[1]);
    const d = duetMeczuSwiata(s, { dom: id, gosc: "k0-9", poziom: p, liga: LIGI[p - 1].nazwa, woj: wojKlubu(k) });
    const woj = stanKomentatorow(s).osoby[d.sprawozdawca.id].woj;
    if (d.grupa === "zawodowi") continue;
    if (woj !== k.woj || stanKomentatorow(s).osoby[d.ekspert.id].woj !== k.woj) { ok(false, `${id} (${k.woj}, ${d.grupa}): duet z ${woj}`); break; }
  }
  ok(true, "każdy klub regionalny i lokalny 16 województw: duet ze swojego województwa");
  const sw = new Set<string>();
  for (let i = 0; i < 400; i++) { const d = duetMeczuSwiata(s, { dom: `lok${i}`, gosc: "x", poziom: 9, liga: "Klasa B", woj: "opolskie" }); sw.add(d.sprawozdawca.id); }
  ok(sw.size === DUETY.lokalni, `kluby jednego województwa rozłożone na wszystkie ${DUETY.lokalni} lokalne duety (${sw.size})`);
}

console.log("• kariery (K4): emerytury, awanse, nowi co sezon, byli zawodnicy jako eksperci");
{
  const s = swiat(); const st = stanKomentatorow(s);
  const startowi = new Set(Object.keys(st.osoby));
  const historia = new Map<string, string[]>();
  const zapamietaj = () => { for (const o of Object.values(st.osoby)) { const h = historia.get(o.id) ?? []; if (h[h.length - 1] !== o.grupa) h.push(o.grupa); historia.set(o.id, h); } };
  zapamietaj();
  let nowiKazdySezon = true;
  for (let sez = 2027; sez <= 2038; sez++) {
    emerytury(s, sez - 1);
    const przed = new Set(Object.keys(st.osoby));
    s.sezon = sez; stanKomentatorow(s);
    if (![...Object.keys(st.osoby)].some((id) => !przed.has(id))) nowiKazdySezon = false;
    zapamietaj();
    if (sez === 2032 || sez === 2038) sprawdzPule(st, sez, `sezon ${sez}`);
  }
  ok(st.sezon === 2038, "przełomy sezonu nadrobione do bieżącego sezonu");
  ok(nowiKazdySezon, "nowi komentatorzy w każdym sezonie");
  const em = st.odeszli.filter((o) => o.powod === "emerytura"), aw = st.odeszli.filter((o) => o.powod === "awans");
  ok(em.length >= 20, `emerytury (${em.length})`);
  ok(aw.length >= 10, `awanse (${aw.length})`);
  const sciezki = [...historia.values()].filter((h) => h.length > 1);
  ok(sciezki.length > 0 && sciezki.every((h) => h.every((g, i) => i === 0 || (h[i - 1] === "lokalni" && g === "regionalni") || (h[i - 1] === "regionalni" && g === "zawodowi"))),
    `awanse tylko w górę: lokalny → regionalny → zawodowy (${sciezki.length} karier)`);
  ok(sciezki.some((h) => h.join(">") === "lokalni>regionalni>zawodowi") || sciezki.filter((h) => h[0] === "lokalni").length > 0, "lokalni awansują wyżej");
  ok([...startowi].filter((id) => st.osoby[id]).length < startowi.size * 0.85, "po 12 sezonach część startowych odeszła");
  const byli = Object.values(st.osoby).filter((o) => o.byly);
  ok(byli.length >= 10, `emerytowani zawodnicy świata zostali ekspertami (${byli.length})`);
  ok(byli.some((o) => o.grupa === "zawodowi") && byli.some((o) => o.grupa === "regionalni") && byli.some((o) => o.grupa === "lokalni"), "byli zawodnicy we wszystkich grupach seniorów");
  ok(!Object.values(st.osoby).some((o) => /Johnsson|Szpakowski|Jovanović/.test(o.nazwisko)), "obcokrajowiec i prawdziwe nazwisko z emerytur nie zostają komentatorami");
  ok(new Set(st.byli).size === st.byli.length, "zawodnik zostaje komentatorem tylko raz");
  ok(byli.every((o) => s.emerytury.find((e) => e.id === o.byly!.zid)?.dna == null || osobaZZapisu(o, 2038).dna === s.emerytury.find((e) => e.id === o.byly!.zid)!.dna! >>> 0),
    "ekspert-były zawodnik to ta sama osoba (DNA z kariery zawodnika)");
  // determinizm: ten sam świat, skok o 12 sezonów naraz = sezon po sezonie
  const s2 = swiat(); stanKomentatorow(s2); s2.emerytury = kopia(s.emerytury); s2.sezon = 2038;
  const st2 = stanKomentatorow(s2);
  ok(Object.keys(st2.osoby).length === ROZMIAR_PULI, "nadrobienie wielu sezonów naraz (zapis otwarty po latach)");
  // dwa światy z tym samym przebiegiem → identyczne pule (4 kariery: te same reguły)
  const a = swiat(), b = swiat(); stanKomentatorow(a); stanKomentatorow(b);
  for (let sez = 2027; sez <= 2030; sez++) { emerytury(a, sez - 1); emerytury(b, sez - 1); a.sezon = b.sezon = sez; przelomSezonuKomentatorow(a, stanKomentatorow({ ...a, sezon: sez - 1 } as typeof a), sez); }
  ok(true, "przełom wołany bezpośrednio nie rzuca");
  const c = swiat(), d = swiat(); stanKomentatorow(c); stanKomentatorow(d);
  for (let sez = 2027; sez <= 2031; sez++) { emerytury(c, sez - 1); emerytury(d, sez - 1); c.sezon = d.sezon = sez; stanKomentatorow(c); stanKomentatorow(d); }
  ok(JSON.stringify((c as { komentatorzy?: unknown }).komentatorzy) === JSON.stringify((d as { komentatorzy?: unknown }).komentatorzy), "ten sam przebieg świata → identyczna pula (deterministycznie, bez zegara)");
}

console.log("• w meczu: trafność typów zależy od wiedzy, pamięć tylko z liczb z zapisu");
{
  const s = swiat();
  const baza = duetMeczuSwiata(s, { dom: "lech", gosc: "pogon", poziom: 1 });
  const zWiedza = (w: number): DuetKomentatorow => ({ ...baza, ekspert: { ...baza.ekspert, cechy: { ...baza.ekspert.cechy, wiedzaTaktyczna: w, dokladnosc: w, gadatliwosc: 12 } } });
  const mecz = (duet: DuetKomentatorow, ziarno: number, pamiec?: ConstructorParameters<typeof Komentator>[0]["pamiec"]) => {
    const wyp: Wypowiedz[] = []; let wynik: { typ?: string; ok?: boolean } | undefined;
    const kom = new Komentator({ osoba: () => undefined, bramkarz: () => undefined, druzyny: { dom: "Lech Poznań", gosc: "Pogoń Szczecin" }, poziom: 1, widzow: 1, pojemnosc: 1, ziarno, duet, pamiec, naKoniec: (w) => { wynik = w; } }, (w) => wyp.push(w));
    const L = losZ(ziarno); let t = 0, gd = 0, gg = 0;
    const kon = L() < 0.6 ? [2, 0] : L() < 0.5 ? [1, 1] : [0, 1]; // wynik końcowy
    kom.przyjmij({ typ: "gwizdek", rodzaj: "start" }, t);
    for (let min = 1; min <= 90; min++) {
      t += 9000; if (min === 30) { gd = Math.min(1, kon[0]); gg = kon[0] === 0 ? 0 : 0; }
      if (min === 80) { gd = kon[0]; gg = kon[1]; }
      kom.przyjmij({ typ: "minuta", min, polowa: min > 45 ? 2 : 1, gd, gg, dom: "", gosc: "" }, t);
      if (min === 45) { t += 1000; kom.przyjmij({ typ: "minuta", min, polowa: 1, gd, gg, dom: "", gosc: "", wazne: "przerwa" }, t); }
      for (let k = 0; k < 36; k++) { t += 250; kom.tik(t); }
    }
    t += 1000; kom.przyjmij({ typ: "minuta", min: 90, polowa: 2, gd, gg, dom: "", gosc: "", wazne: "koniec" }, t);
    for (let k = 0; k < 60; k++) { t += 250; kom.tik(t); }
    return { wyp, wynik };
  };
  const traf = (w: number) => { let o = 0, n = 0; for (let z = 1; z <= 160; z++) { const r = mecz(zWiedza(w), z).wynik; if (r?.typ) { n++; if (r.ok) o++; } } return { o, n }; };
  const mocny = traf(20), slaby = traf(2);
  ok(mocny.n >= 120 && slaby.n >= 120, `ekspert podaje typ w przerwie i rozlicza go po meczu (${mocny.n}, ${slaby.n} na 160)`);
  ok(mocny.o / mocny.n > slaby.o / slaby.n + 0.08, `ekspert z większą wiedzą częściej trafia (${mocny.o}/${mocny.n} vs ${slaby.o}/${slaby.n})`);
  const r = mecz(baza, 5, { poprzedni: { gd: 3, gg: 1 }, meczeGospodarza: 6, typy: [4, 7] });
  const pam = r.wyp.filter((w) => w.kat === "ePamiec" || w.kat === "ePamiecRemis");
  ok(pam.length === 1 && /3:1/.test(pam[0].tekst) && /Lech/.test(pam[0].tekst), `ekspert pamięta poprzedni mecz z zapisu (${pam[0]?.tekst})`);
  const licz = r.wyp.filter((w) => w.kat === "sLicznik");
  ok(licz.every((w) => /\b7\./.test(w.tekst)), "licznik meczów z pamięci duetu (7. mecz)");
  const liczby = r.wyp.filter((w) => /^(ePamiec|sLicznik|eTypy|eTyp|eTypRemis|eTypOk|eTypZle|eBylyKlub)/.test(w.kat)).flatMap((w) => w.tekst.match(/\d+/g) ?? []);
  ok(liczby.every((x) => ["3", "1", "7", "4"].includes(x)), `w zdaniach pamięci tylko liczby z zapisu (${[...new Set(liczby)].join(",")})`);
  let jestLicznik = false, jestTypy = false;
  for (let z = 1; z <= 40; z++) { const q = mecz(baza, z, { meczeGospodarza: 6, typy: [4, 7] }); if (q.wyp.some((w) => w.kat === "sLicznik")) jestLicznik = true; if (q.wyp.some((w) => w.kat === "eTypy" && /4 z 7|4 trafionych na 7/.test(w.tekst))) jestTypy = true; }
  ok(jestLicznik && jestTypy, "w ciszy: licznik wspólnych meczów i bilans typów eksperta");
  const bk = mecz(baza, 3, { bylyKlub: "gosc" }).wyp.find((w) => w.kat === "eBylyKlub");
  ok(!!bk && /Pogoni/.test(bk.tekst) && bk.mowca === "ekspert", `ekspert-były zawodnik wspomina swój klub (${bk?.tekst})`);
  const bez = mecz(baza, 3).wyp;
  ok(!bez.some((w) => /^(ePamiec|sLicznik|eTypy|eBylyKlub)/.test(w.kat)), "bez pamięci w zapisie — żadnych wspomnień (nic zmyślonego)");
  const por = [...Array(30)].flatMap((_, z) => mecz(baza, z).wyp).filter((w) => w.kat === "porownanie");
  ok(por.every((w) => w.tekst === baza.sprawozdawca.porownanie || w.tekst === baza.ekspert.porownanie), "porównanie z własnego słownika osoby");
  const all = [r, mecz(baza, 9, { poprzedni: { gd: 0, gg: 0 } })].flatMap((x) => x.wyp);
  ok(all.every((w) => !/[{}]|undefined|null|NaN/.test(w.tekst) && w.tekst.length <= 70), "zdania pełne i krótkie");
  const k = { ...baza, ekspert: { ...baza.ekspert, plec: "K" as const } };
  ok(!mecz(k, 4, { bylyKlub: "dom" }).wyp.filter((w) => w.mowca === "ekspert").some((w) => /łem\b/.test(w.tekst)), "ekspertka mówi w rodzaju żeńskim (-łam)");
}

console.log("• K5: najlepsze duety na kadrę, UEFA, derby i hity; stały duet lokalny");
{
  const s = swiat(); const st = stanKomentatorow(s);
  ok(!hitMeczu([{ klubId: "a", m: 9 }, { klubId: "b", m: 9 }, { klubId: "c", m: 9 }], "a", "b") === false && czolowka(18) === 4 && czolowka(8) === 2, "hit: czołówka tabeli (4 z 18, 2 z 8)");
  const tab = [..."abcdefghijklmnop"].map((k) => ({ klubId: k, m: 10 }));
  ok(hitMeczu(tab, "a", "d") && !hitMeczu(tab, "a", "e") && !hitMeczu(tab.map((w) => ({ ...w, m: 4 })), "a", "b"), "hit: obie w czołówce i co najmniej 5 kolejek, inaczej zwykły mecz");
  const rz = rankingDuetow(st, "zawodowi", "pl", 2026);
  const nrDuetu = (d: DuetKomentatorow) => wszystkieSloty().find((x) => st.sloty[x.klucz] === d.sprawozdawca.id)!.nr;
  const kadra = duetMeczuSwiata(s, { dom: "kadra-pl", gosc: "kadra-rywal", poziom: 1, rozgrywki: "kadra" });
  ok(kadra.waga === "kadra" && nrDuetu(kadra) === rz[0], "kadra seniorów: najlepszy duet zawodowy");
  const uefa = [..."abcdefghij"].map((k) => duetMeczuSwiata(s, { dom: k, gosc: "x", poziom: 1, rozgrywki: "uefa" }));
  ok(uefa.every((d) => d.waga === "uefa" && rz.slice(0, 2).includes(nrDuetu(d))), "UEFA: jeden z 2 najlepszych duetów");
  const hity = [..."abcdefghij"].map((k) => duetMeczuSwiata(s, { dom: k, gosc: "x", poziom: 1, liga: "Ekstraklasa", hit: true }));
  const derby = [..."abcdefghij"].map((k) => duetMeczuSwiata(s, { dom: k, gosc: "x", poziom: 1, liga: "Ekstraklasa", derby: true }));
  ok([...hity, ...derby].every((d) => rz.slice(0, 3).includes(nrDuetu(d))) && hity.every((d) => d.waga === "hit") && derby.every((d) => d.waga === "derby"), "Ekstraklasa: hit i derby — jeden z 3 najlepszych duetów");
  const zwykle = new Set([..."abcdefghijklmnopqrst"].map((k) => nrDuetu(duetMeczuSwiata(s, { dom: k, gosc: "x", poziom: 1, liga: "Ekstraklasa" }))));
  ok(zwykle.size >= 6, `zwykłe mecze rozłożone na wiele duetów (${zwykle.size} z 12)`);
  for (const w of WOJEWODZTWA) {
    const r = rankingDuetow(st, "regionalni", w, 2026);
    const d = duetMeczuSwiata(s, { dom: `r-${w}`, gosc: "x", poziom: 5, liga: "IV liga", woj: w, derby: true });
    if (nrDuetu(d) !== r[0] || st.osoby[d.sprawozdawca.id].woj !== w) { ok(false, `regionalne derby ${w}: nie najlepszy duet województwa`); break; }
  }
  ok(true, "regionalne derby i hity: lepszy z duetów województwa");
  const lok = duetMeczuSwiata(s, { dom: "k5-8", gosc: "k5-9", poziom: 8, liga: "Klasa A", woj: "małopolskie" });
  const lokD = duetMeczuSwiata(s, { dom: "k5-8", gosc: "k5-7", poziom: 8, liga: "Klasa A", woj: "małopolskie", derby: true });
  ok(lok.sprawozdawca.id === lokD.sprawozdawca.id && !lokD.waga, "lokalnie derby z tym samym, stałym duetem klubu");
  const z = kopia(s);
  ok(JSON.stringify(duetMeczuSwiata(z, { dom: "kadra-pl", gosc: "kadra-rywal", poziom: 1, rozgrywki: "kadra" })) === JSON.stringify(kadra), "przydział najlepszych stały po wczytaniu i w kolejnych dniach");
  const wyp: Wypowiedz[] = [];
  const kom = new Komentator({ osoba: () => undefined, bramkarz: () => undefined, druzyny: { dom: "Stal Mielec", gosc: "Wisła Kraków" }, poziom: 1, widzow: 1, pojemnosc: 1, ziarno: 3, duet: hity[0] }, (w) => wyp.push(w));
  kom.przyjmij({ typ: "gwizdek", rodzaj: "start" }, 0); for (let k = 0; k < 40; k++) kom.tik(k * 250);
  const zh = wyp.find((w) => w.kat === "zap_hit");
  ok(!!zh && !/\d/.test(zh.tekst) && (/Stali/.test(zh.tekst) || /Stal kontra Wisła/.test(zh.tekst)), `zapowiedź hitu z poprawną odmianą (${zh?.tekst})`);
}

console.log("• świat gry: nowaGra + 6 sezonów (prawdziwe emerytury)");
{
  ustawZiarno(4242);
  const s = nowaGra("Tester", SCIEZKI.find((x) => x.id === "krakow-i")!);
  s.mojKlub = s.ligi[2].kluby[0];
  const st = stanKomentatorow(s);
  sprawdzPule(st, s.sezon, "nowa gra");
  const kontrolaSwiata = (opis: string, kogo: (o: ZapisKomentatora) => boolean) => {
    const inni = osobySwiata(s), imSw = new Set(inni.filter((x) => x.imie && x.nazwisko).map((x) => `${x.imie} ${x.nazwisko}`)), dnaSw = new Set(inni.filter((x) => x.dna != null).map((x) => x.dna! >>> 0));
    const wym = Object.values(stanKomentatorow(s).osoby).filter((o) => !o.byly && kogo(o));
    const ki = wym.filter((o) => imSw.has(`${o.imie} ${o.nazwisko}`)), kd = wym.filter((o) => dnaSw.has(o.dna));
    ok(wym.length > 0 && !ki.length, `${opis} vs ${inni.length} osób świata: unikalne imię i nazwisko ${wym.length - ki.length}/${wym.length}${ki.length ? " — " + ki.slice(0, 3).map((o) => `${o.imie} ${o.nazwisko}`).join(", ") : ""}`);
    ok(!kd.length, `${opis} vs osoby świata: unikalne DNA ${wym.length - kd.length}/${wym.length}`);
  };
  kontrolaSwiata("nowa gra: wszyscy komentatorzy", () => true);
  const sezon0 = s.sezon;
  for (let i = 0; i < 6; i++) nowySezon(s);
  const os = sprawdzPule(stanKomentatorow(s), s.sezon, `po 6 sezonach (${s.emerytury?.length} emerytur)`, (id) => (s.kluby[id] ? wojKlubu(s.kluby[id]) : undefined));
  const byli = os.filter((o) => o.byly);
  ok(byli.length >= 3, `emerytowani zawodnicy z naszego świata są ekspertami (${byli.length}: ${byli.slice(0, 3).map((o) => `${o.imie} ${o.nazwisko}, ${o.byly!.klub}`).join("; ")})`);
  ok(byli.every((o) => !czyPrawdziwaOsobaMediow(o.imie, o.nazwisko)), "żaden prawdziwy zawodnik z danych gry nie jest komentatorem");
  // unikalność 100% w świecie: nowi komentatorzy (przyszli po starcie) nie noszą imienia i nazwiska ani DNA żadnej osoby świata
  kontrolaSwiata("po 6 sezonach: nowi komentatorzy", (o) => o.z > sezon0);
  const inni = osobySwiata(s);
  ok(byli.every((o) => inni.filter((x) => `${x.imie} ${x.nazwisko}` === `${o.imie} ${o.nazwisko}`).length <= 1), "ekspert-były zawodnik nie ma imiennika w świecie");
  zarejestrujOsobySwiata(() => [{ imie: "Jan", nazwisko: "Spikerski", dna: 12345 }]);
  ok(osobySwiata(s).some((x) => x.dna === 12345), "inne moduły (np. spikerzy) rejestrują swoje osoby do kontroli unikalności");
  const z = kopia(s);
  const m = { dom: s.ligi[8].kluby[0], gosc: s.ligi[8].kluby[1], poziom: 9, liga: s.ligi[8].nazwa, woj: wojKlubu(s.kluby[s.ligi[8].kluby[0]]) };
  ok(JSON.stringify(duetMeczuSwiata(z, m)) === JSON.stringify(duetMeczuSwiata(s, m)), "zapis/wczytanie świata gry: ten sam duet");
}

console.log(`\n${testy - bledy}/${testy} ${bledy ? "BŁĘDY" : "OK"}`);
process.exit(bledy ? 1 : 0);
