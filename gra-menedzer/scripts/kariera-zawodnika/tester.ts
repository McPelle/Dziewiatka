// Tester łatki 2.0.0 — kariera zawodnika (silnik): kreator (walidacja, twarze), start w akademii U-17/U-19 i jako amator klasy A–C
// w różnych województwach, ≥ 2 pełne sezony dzień po dniu (dalejDzienZawodnika), zapis i wczytanie W TRAKCIE (JSON → migracje
// ui/zapis.ts → dalsza gra na wczytanym stanie), selektory dla ekranów co tydzień, inwarianty zawodnika i tekstów.
//   npx tsx scripts/kariera-zawodnika/tester.ts [--sezony 2] [--scenariusz 0,1] [--ziarno 2026]
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze (zaślepki react-native/AsyncStorage)
import { performance } from "node:perf_hooks";
import type { StanGry } from "../../src/engine/types";
import {
  swiatDlaKreatora, klubyStartowe, propozycjeTwarzy, walidujKreator, stworzKariereZawodnika, dalejDzienZawodnika, doNastepnegoMeczu,
  profilZawodnika, statystykiSezonu, statystykiKariery, ostatnieMecze, dziennikZawodnika, najblizszeMecze, kalendarzTygodnia, postepCelow,
  decyzjaTrenera, wolneNumery, wybierzNumer, porownanieZRowiesnikami, wygladZawodnika, naglowek, ustawAktywnosc, ustawAktywnoscDnia,
  przepisyKariery, mojZawodnik, czyKarieraZawodnika, type DaneKreatora, type TypStartu, type RaportDnia,
} from "../../src/engine/karieraZawodnika";
import { przygotujZTekstu, zapisz, wczytaj, zapiszSlot, listaZapisow, wczytajSlot, wczytajKarieraZawodnika, listaZapisowZawodnika, wczytajSlotZawodnika } from "../../src/ui/zapis";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { SCIEZKI } from "../../src/data/sciezki";
import { sprawdzTekst } from "../lowca-bledow/korektor";

const argv = process.argv.slice(2);
const arg = (n: string, d: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : d; };
const SEZONY = Number(arg("sezony", "2"));
const ZIARNO = Number(arg("ziarno", "2026"));

interface Scen { nazwa: string; sciezka: string; start: TypStartu; wybor: "najwyzszy" | "srodek" | "najnizszy"; pozS: DaneKreatora["pozS"]; dataUr: string; noga: DaneKreatora["noga"] }
const SCEN: Scen[] = [
  { nazwa: "akademia U-17 — Pomorskie (najwyższy klub)", sciezka: "pomorskie-gdansk", start: "akademiaU17", wybor: "najwyzszy", pozS: "NAP", dataUr: "14.03.2011", noga: "prawa" },
  { nazwa: "akademia U-19 — Małopolska (klub środka)", sciezka: "krakow-i", start: "akademiaU19", wybor: "srodek", pozS: "SO", dataUr: "02.11.2008", noga: "lewa" },
  { nazwa: "amator klasa C/B — Śląskie", sciezka: "slaskie-b-bytom", start: "amator", wybor: "najnizszy", pozS: "SP", dataUr: "21.05.2009", noga: "obie" },
  { nazwa: "amator klasa A — Lubelskie", sciezka: "lubelskie-lublin-i", start: "amator", wybor: "najwyzszy", pozS: "BR", dataUr: "09.09.2007", noga: "prawa" },
  { nazwa: "akademia U-19 — Wielkopolskie (najniższa akademia)", sciezka: "wielkopolskie-poznan-klasa-b-gr-iii", start: "akademiaU19", wybor: "najnizszy", pozS: "PS", dataUr: "30.06.2009", noga: "lewa" },
];
const wybrane = arg("scenariusz", "").split(",").filter(Boolean).map(Number);

let bledyRazem = 0;
const TEKSTY_ZAKAZANE = /undefined|NaN|null|\[object|\$\{/;

function sprawdzTeksty(etykieta: string, teksty: string[], dodaj: (o: string) => void) {
  for (const t of teksty) {
    if (TEKSTY_ZAKAZANE.test(t)) dodaj(`${etykieta}: pusta wstawka „${t.slice(0, 140)}”`);
    for (const u of sprawdzTekst(t)) if (u.waga === "blad") dodaj(`${etykieta}: ${u.opis} — „${u.fragment}” w „${t.slice(0, 120)}”`);
  }
}

function jedenScenariusz(nr: number, sc: Scen) {
  const t0 = performance.now();
  ustawZiarno(ZIARNO + nr * 101);
  const bledy: string[] = []; const ost: string[] = [];
  let opisStartu = "";
  const dodaj = (o: string) => { if (bledy.length < 60 && !bledy.includes(o)) bledy.push(o); };
  let s: StanGry = swiatDlaKreatora(sc.sciezka);
  const kluby = klubyStartowe(s, sc.start);
  if (!kluby.length) { dodaj(`brak klubów startowych (${sc.start}) w ścieżce ${sc.sciezka}`); return finish(); }
  const klub = sc.wybor === "najwyzszy" ? kluby[0] : sc.wybor === "najnizszy" ? kluby[kluby.length - 1] : kluby[Math.floor(kluby.length / 2)];
  const twarze = propozycjeTwarzy(s, 6, `${nr}`);
  if (twarze.length !== 6 || new Set(twarze).size !== 6) dodaj(`propozycje twarzy: ${twarze.length} (unikalnych ${new Set(twarze).size})`);
  const dane: DaneKreatora = { imie: "Jakub", nazwisko: `Testowski${"ABCDE"[nr]}`, dataUr: sc.dataUr, pozS: sc.pozS, noga: sc.noga, wzrost: 178 + nr, cechy: sc.pozS === "BR" ? { br: 6, szy: -3, str: -3 } : { szy: 5, str: 3, obr: -4 }, dna: twarze[0], start: sc.start, klubId: klub.klubId, numer: 9 };
  // walidacja — przypadki błędne
  const zle: [string, Partial<DaneKreatora>][] = [["imię", { imie: "J" }], ["data", { dataUr: "31.02.2009" }], ["wiek", { dataUr: "01.01.1990" }], ["wzrost", { wzrost: 230 }], ["cechy", { cechy: { szy: 10, str: 10 } }], ["numer", { numer: 120 }], ["klub", { klubId: "nie-ma" }]];
  for (const [co, zmiana] of zle) if (!walidujKreator(s, { ...dane, ...zmiana }).length) dodaj(`walidacja nie odrzuciła błędnego pola: ${co}`);
  const w0 = walidujKreator(s, dane);
  if (w0.length) { dodaj(`walidacja odrzuciła poprawne dane: ${w0.join(" | ")}`); return finish(); }
  s = stworzKariereZawodnika(s, dane);
  if (!czyKarieraZawodnika(s)) dodaj("brak stanu kariery zawodnika po starcie");
  const id = s.karieraZawodnika!.zawodnikId;
  const z0 = mojZawodnik(s);
  if (z0.dna !== twarze[0]) dodaj(`DNA twarzy nie z kreatora (${z0.dna} ≠ ${twarze[0]})`);
  if (z0.imie !== "Jakub" || z0.pozS !== sc.pozS || z0.noga !== sc.noga || z0.wzrost !== 178 + nr) dodaj("dane z kreatora nie trafiły do zawodnika");
  opisStartu = `${klub.nazwa} (${klub.liga}), ${sc.start}, OVR ${z0.umiej.toFixed(1)}, pot. ${z0.potencjal}, wiek ${z0.wiek}`;

  let dni = 0, sezonyZamkniete = 0, zapisy = 0, maxDzien = 0, sumaDni = 0; let mecze = 0, minuty = 0, gole = 0, treningi = 0;
  const statusy: Record<string, number> = {};
  let zapisanoWSrodku = false;
  const limit = 400 * (SEZONY + 1);
  while (sezonyZamkniete < SEZONY && dni < limit) {
    let r: RaportDnia;
    const tD = performance.now();
    // 2.0.0: raport dnia i liczniki ligi juniorów muszą się zgadzać (junior grający tego samego dnia w U-17 i U-19 → dwa mecze)
    const junM = (x: StanGry) => { const zz = x.zawodnicy[id]; const sz = x.sezon; return (zz?.junKariera ?? []).filter((q) => q.sezon === sz).reduce((a, q) => a + q.m, 0) + (zz?.jun && zz.jun.sezon === sz ? zz.jun.m : 0); };
    const junPrzed = junM(s), sezPrzed = s.sezon;
    try { r = dalejDzienZawodnika(s); }
    catch (e) { dodaj(`wyjątek w dniu ${dni} (sezon ${s.sezon}, kolejka ${s.kolejka}): ${(e as Error).stack?.split("\n").slice(0, 4).join(" ← ")}`); break; }
    const dt = performance.now() - tD; sumaDni += dt; maxDzien = Math.max(maxDzien, dt);
    dni++;
    if (r.typ === "nowySezon") {
      sezonyZamkniete++;
      // zapis i wczytanie po przełomie sezonu
      s = zapiszWczytaj(s, dodaj, `po sezonie ${sezonyZamkniete}`); zapisy++;
    }
    // inwarianty zawodnika
    const z = s.zawodnicy[id];
    if (!z) { dodaj(`dzień ${dni}: zawodnik zniknął`); break; }
    if (z.klubId !== s.mojKlub) dodaj(`dzień ${dni}: klub zawodnika ${z.klubId} ≠ klub kariery ${s.mojKlub}`);
    const k = s.kluby[s.mojKlub];
    const wK = k.zawodnicy.includes(id), wA = (k.juniorzy ?? []).includes(id);
    if (wK === wA) dodaj(`dzień ${dni}: zawodnik w kadrze=${wK}, w akademii=${wA}`);
    if ((s.karieraZawodnika!.druzyna === "seniorzy") !== wK) dodaj(`dzień ${dni}: drużyna ${s.karieraZawodnika!.druzyna} niezgodna z listą klubu`);
    if (z.kontraktTyp !== "amator" && z.wiek < 16) dodaj(`dzień ${dni}: kontrakt ${z.kontraktTyp} przed 16. urodzinami (2.0.2: kontrakt od 16 lat)`);
    if (z.kontraktTyp === "amator" && z.pensja > 0) dodaj(`dzień ${dni}: amator z pensją ${z.pensja}`);
    if (!(z.kondycja >= 0 && z.kondycja <= 100) || !(z.morale >= 0 && z.morale <= 100) || !(z.forma >= -5 && z.forma <= 5)) dodaj(`dzień ${dni}: kondycja/morale/forma poza zakresem (${z.kondycja}/${z.morale}/${z.forma})`);
    if (!(z.umiej > 0 && z.umiej <= z.potencjal + 0.5)) dodaj(`dzień ${dni}: OVR ${z.umiej} poza (0, potencjał ${z.potencjal}]`);
    if (z.imie !== "Jakub") dodaj(`dzień ${dni}: zmieniło się imię zawodnika (${z.imie})`);
    if (s.sezon === sezPrzed && r.typ !== "nowySezon") {
      const wRaporcie = (r.mecze ?? (r.mecz ? [r.mecz] : [])).filter((m) => m.druzyna !== "seniorzy" && m.minuty > 0).length, dJun = junM(s) - junPrzed;
      if (dJun !== wRaporcie && !(r.typ !== "mecz" && wRaporcie === 0)) dodaj(`dzień ${r.data}: liczniki juniorów +${dJun}, raport pokazuje ${wRaporcie} mecz(e) juniorów`);
      if (dJun > 0 && r.typ !== "mecz") statusy.junPozaRaportem = (statusy.junPozaRaportem ?? 0) + dJun;
      if (wRaporcie > 1) statusy.dwaMeczeJuniorow = (statusy.dwaMeczeJuniorow ?? 0) + 1;
    }
    let dwaMecze = 0;
    for (const m of r.mecze ?? (r.mecz ? [r.mecz] : [])) {
      if (r.mecze) dwaMecze++;
      mecze += m.minuty > 0 ? 1 : 0; minuty += m.minuty; gole += m.gole;
      statusy[m.rola] = (statusy[m.rola] ?? 0) + 1;
      if (m.nota != null && !(m.nota >= 1 && m.nota <= 10)) dodaj(`nota poza 1–10: ${m.nota}`);
      if (m.minuty < 0 || m.minuty > 120) dodaj(`minuty poza 0–120: ${m.minuty}`);
      if ((m.minuty > 0) !== (m.nota != null)) dodaj(`mecz ${m.data}: minuty ${m.minuty}, nota ${m.nota} — niespójne`);
      if (m.gole < 0 || m.asysty < 0 || m.gole > 6) dodaj(`mecz ${m.data}: gole/asysty ${m.gole}/${m.asysty}`);
      if (!/^\d+:\d+$/.test(m.wynik)) dodaj(`mecz ${m.data}: wynik „${m.wynik}”`);
    }
    if (dwaMecze) { statusy.dwaMeczeDnia = (statusy.dwaMeczeDnia ?? 0) + 1; if (dwaMecze !== 2 || !r.mecze!.includes(r.mecz!)) dodaj(`dzień ${r.data}: raport z dwoma meczami niespójny`); }
    if (r.trening && r.trening.przyrostOvr > 0) treningi++;
    sprawdzTeksty(`raport ${r.data}`, [r.tytul, ...r.wpisy, ...(r.decyzja?.powody ?? [])], dodaj);
    // selektory co tydzień + akcje
    if (dni % 7 === 0) {
      try {
        const p = profilZawodnika(s); statystykiSezonu(s); statystykiKariery(s); ostatnieMecze(s); najblizszeMecze(s); kalendarzTygodnia(s); porownanieZRowiesnikami(s); wygladZawodnika(s);
        const c = postepCelow(s); const d = decyzjaTrenera(s); const n = naglowek(s);
        sprawdzTeksty("selektory", [n, p.umowa, p.status, p.liga, p.druzyna, ...c.map((x) => `${x.tekst} ${x.stan}`), ...d.powody], dodaj);
        if (!(p.potencjal.od <= p.potencjal.do)) dodaj(`potencjał: przedział ${p.potencjal.od}–${p.potencjal.do}`);
        statusy[`decyzja:${d.status}`] = (statusy[`decyzja:${d.status}`] ?? 0) + 1;
        if (dni % 28 === 0) ustawAktywnosc(s, dni % 56 === 0 ? { rodzaj: "trening1na1", fokus: { umiej: "wyk" }, intensywnosc: "mocna" } : { rodzaj: "trening1na1", fokus: { grupa: "szy" }, intensywnosc: "normalna" });
        if (dni % 35 === 0) { const kal = kalendarzTygodnia(s); if (kal[6]) ustawAktywnoscDnia(s, kal[6].iso, { rodzaj: "odpoczynek" }); }
        if (dni % 49 === 0) { const wolne = wolneNumery(s); if (wolne.length) { const e = wybierzNumer(s, wolne[wolne.length - 1]); if (e) dodaj(`wybór wolnego numeru: ${e}`); } }
      } catch (e) { dodaj(`selektor rzucił wyjątek (dzień ${dni}): ${(e as Error).stack?.split("\n").slice(0, 3).join(" ← ")}`); }
    }
    // zapis i wczytanie w środku pierwszego sezonu (jesień)
    if (!zapisanoWSrodku && dni === 120) { s = zapiszWczytaj(s, dodaj, "w trakcie sezonu"); zapisy++; zapisanoWSrodku = true; }
  }
  if (sezonyZamkniete < SEZONY) dodaj(`rozegrano tylko ${sezonyZamkniete}/${SEZONY} sezonów w ${dni} dni`);
  // szybki mecz na końcu
  try { const q = doNastepnegoMeczu(s); if (q.mecz && (q.mecz.minuty < 0 || q.mecz.minuty > 120 || (q.mecz.minuty > 0) !== (q.mecz.nota != null))) dodaj(`szybki mecz: minuty ${q.mecz.minuty}, nota ${q.mecz.nota}`); if (!q.mecz) ost.push(`szybki mecz: brak meczu w ${q.raporty.length} dniach`); } catch (e) { dodaj(`doNastepnegoMeczu: ${(e as Error).message}`); }
  const kz = s.karieraZawodnika!;
  for (const o of kz.odtworzenia ?? []) dodaj(`strażnik musiał odtworzyć zawodnika: ${o.data} — ${o.powod}`);
  const kar = statystykiKariery(s).suma;
  if (kar.mecze === 0) ost.push("zawodnik nie zagrał ani jednego meczu w 2 sezony");
  sprawdzTeksty("dziennik", dziennikZawodnika(s, 80).map((w) => w.tekst), dodaj);
  if (przepisyKariery().some((p) => !p.zrodlo)) dodaj("przepis bez źródła");
  return finish();

  function finish() {
    const z = s.karieraZawodnika ? mojZawodnik(s) : undefined;
    console.log(`\n${bledy.length ? "✗" : "✓"} [${nr}] ${sc.nazwa}`);
    console.log(`   start: ${opisStartu || "—"}`);
    if (z) {
      const kar = statystykiKariery(s).suma;
      console.log(`   po ${dni} dniach (${sezonyZamkniete} sez., ${zapisy} zapisów/wczytań): ${z.wiek} l., OVR ${z.umiej.toFixed(1)}/${z.potencjal}, ${s.kluby[s.mojKlub].nazwa} (${s.karieraZawodnika!.druzyna}) · kariera: ${kar.mecze} m., ${kar.minuty} min, ${kar.gole} g., ${kar.asysty} as., śr. noty ${kar.srNota ?? "—"} · treningi 1:1 z przyrostem: ${treningi}`);
      console.log(`   role/decyzje: ${Object.entries(statusy).map(([k, v]) => `${k} ${v}`).join(", ")}`);
      console.log(`   czas dnia: śr. ${(sumaDni / Math.max(1, dni)).toFixed(0)} ms, max ${maxDzien.toFixed(0)} ms, całość ${((performance.now() - t0) / 1000).toFixed(0)} s`);
    }
    for (const o of ost) console.log(`   ⚠ ${o}`);
    for (const b of bledy) console.log(`   ✗ ${b}`);
    bledyRazem += bledy.length;
  }
}

function zapiszWczytaj(s: StanGry, dodaj: (o: string) => void, kiedy: string): StanGry {
  const przed = { id: s.karieraZawodnika!.zawodnikId, sezon: s.sezon, dni: s.licznikDni, mecze: s.karieraZawodnika!.mecze.length, ovr: mojZawodnik(s).umiej, klub: s.mojKlub };
  const t = JSON.stringify(s);
  let w: StanGry;
  try { w = przygotujZTekstu(t); } catch (e) { dodaj(`wczytanie (${kiedy}) rzuciło: ${(e as Error).message}`); return s; }
  if (!czyKarieraZawodnika(w)) { dodaj(`wczytanie (${kiedy}): stan nie jest karierą zawodnika`); return s; }
  const z = w.zawodnicy[przed.id];
  if (!z || w.sezon !== przed.sezon || w.licznikDni !== przed.dni || w.karieraZawodnika!.mecze.length !== przed.mecze || w.mojKlub !== przed.klub || Math.abs(z.umiej - przed.ovr) > 0.01)
    dodaj(`wczytanie (${kiedy}): stan po wczytaniu różni się od zapisanego`);
  return w;
}

/** Magazyn zapisów: kariera menedżera i kariera zawodnika pod osobnymi kluczami — żadna nie nadpisuje drugiej. */
async function testMagazynu() {
  ustawZiarno(ZIARNO);
  const b: string[] = [];
  const m = nowaGra("Trener Testowy", SCIEZKI.find((x) => x.id === "krakow-i")!); rozpocznijKariere(m, m.ligi[6].kluby[0]);
  const kz = swiatDlaKreatora("krakow-i"); const kl = klubyStartowe(kz, "amator")[0];
  stworzKariereZawodnika(kz, { imie: "Adam", nazwisko: "Magazynowy", dataUr: "01.01.2009", pozS: "NAP", noga: "prawa", wzrost: 180, start: "amator", klubId: kl.klubId });
  await zapisz(m); await zapisz(kz); // autozapis: menedżer, potem zawodnik
  const wm = await wczytaj(), wz = await wczytajKarieraZawodnika();
  if (!wm || czyKarieraZawodnika(wm) || wm.mojKlub !== m.mojKlub) b.push("autozapis menedżera nadpisany albo uszkodzony przez zapis zawodnika");
  if (!wz || !czyKarieraZawodnika(wz) || mojZawodnik(wz).nazwisko !== "Magazynowy") b.push("autozapis zawodnika nie wczytał się");
  const sm = await zapiszSlot(m, { nowy: true }); const sz = await zapiszSlot(kz, { nowy: true });
  const lm = await listaZapisow(), lz = await listaZapisowZawodnika();
  if (!lm.some((x) => x.id === sm.id) || lm.some((x) => x.id === sz.id && x.nazwa === sz.nazwa && x.nazwa.includes("Magazynowy"))) b.push("lista zapisów menedżera zawiera slot zawodnika albo nie ma swojego");
  if (!lz.some((x) => x.id === sz.id) || lz.some((x) => x.id === sm.id && x.nazwa === sm.nazwa)) b.push("lista zapisów zawodnika niepoprawna");
  if (czyKarieraZawodnika(await wczytajSlot(sm.id))) b.push("slot menedżera wczytał się jako kariera zawodnika");
  if (!czyKarieraZawodnika(await wczytajSlotZawodnika(sz.id))) b.push("slot zawodnika nie wczytał się");
  console.log(`${b.length ? "✗" : "✓"} magazyn: autozapis i sloty menedżera/zawodnika rozdzielone (${lm.length} + ${lz.length} slotów)`);
  for (const x of b) console.log(`   ✗ ${x}`);
  bledyRazem += b.length;
}

(async () => {
console.log(`Tester kariery zawodnika (2.0.0): ${SEZONY} sezony, ziarno ${ZIARNO}`);
await testMagazynu();
SCEN.forEach((sc, i) => { if (!wybrane.length || wybrane.includes(i)) jedenScenariusz(i, sc); });
console.log(`\n${bledyRazem ? `✗ błędów: ${bledyRazem}` : "✓ bez błędów"}`);
process.exit(bledyRazem ? 1 : 0);
})();
