// Tester łatki 2.0.2 „Kontrakty i transfery” — wspólny moduł engine/kontrakty w OBU trybach (zasada jednego silnika):
//  A. przepisy: typy umów, kontrakt od 16 lat, maks. 5 lat (niepełnoletni 3), amator bez pensji, ekwiwalent PZPN (E = L × W × M),
//     rekompensata FIFA i 5% wkładu solidarnościowego, umowa z agentem najwyżej 2 lata, ta sama walidacja w negocjacjach menedżera.
//  B. kariera zawodnika: ≥ 3 sezony dzień po dniu — amator z najniższej ligi i wychowanek akademii; gracz odpowiada na oferty
//     (testy, transfery, nowe umowy, negocjacje), podpisuje agenta, prosi o kontrakt / zgodę na transfer; inwarianty: zawodnik
//     tylko w jednym klubie, transfer tylko w oknie (wolny — zawsze), długość i rodzaj umowy wg wieku, strażnik bez cofnięć.
//  C. wypożyczenie zawodnika kariery i powrót po sezonie; transfer poza oknem czeka na okno.
//  D. kariera menedżera: 1 sezon — powroty z wypożyczeń, nikt w dwóch klubach, prośby o transfer i kontrakt, izba sporów.
//  E. determinizm (dwa procesy, to samo ziarno) i parytet (ten sam świat w obu trybach → te same wyniki funkcji modułu).
//  F. rozmowy kontraktowe przez generator rozmów (rejestr 2.0.1): negocjacje, agent, testy, prezentacja, giełda plotek,
//     Izba PZPN — każdy system przez 10 sezonów w obu trybach: 0 powtórek, korektor, fakty w tekście, parytet systemów.
//   npx tsx scripts/latka202/tester.ts [--sezony 3] [--ziarno 2026] [--szybko]
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { performance } from "node:perf_hooks";
import { execFileSync } from "node:child_process";
import type { StanGry, Zawodnik } from "../../src/engine/types";
import { swiatDlaKreatora, klubyStartowe, stworzKariereZawodnika, dalejDzienZawodnika, mojZawodnik, kzStan, type TypStartu } from "../../src/engine/karieraZawodnika";
import {
  walidujWarunki, maksLat, typKontraktu, typUmowyKlubu, ekwiwalentDla, rozliczenieSzkoleniowe, oknoKlubu, ofertyZawodnika, przyjmijOferte, negocjujOferte,
  kandydaciNaAgenta, podpiszMandat, mandatAgenta, wygasanieMandatow, zlozOferteZawodnikowi, warunkiKlubu, ocenaRozmowyKontraktowej, zlozSpor, rozpatrzSpory,
  portfelZawodnika, WIEK_KONTRAKTU, MAKS_LAT, MAKS_LAT_MALOLETNI, ZASADY_KONTRAKTOW, type OfertaZawodnika,
} from "../../src/engine/kontrakty";
import { losK } from "../../src/engine/kontrakty/stan";
import { ocenProsbe, zastosujDecyzjeProsby, rozpatrzProsbe, type ProsbaZawodnika } from "../../src/engine/szatnia";
import { ekwiwalentPZPN, rozpocznijKariere, nowySezon } from "../../src/engine/sezon";
import { wkladSolidarnosciowy } from "../../src/engine/rynekTransferowy/przepisy";
import { nowaGra } from "../../src/engine/swiat";
import { dalejDzien } from "../../src/engine/dzien";
import { zaproponujKontrakt } from "../../src/engine/transfery";
import { SCIEZKI } from "../../src/data/sciezki";
import { przygotujZTekstu } from "../../src/ui/zapis";
import { sprawdzTekst } from "../lowca-bledow/korektor";
import { maZrodlo } from "../../src/engine/bezZrodel";
import { rozmowaKontraktowa, systemSceny, STAT_KONTRAKTOW, type ScenaKontraktu, type DaneKontraktu } from "../../src/engine/generatorRozmow/kontrakty";
import { licznikSystemow, wyzerujLicznikSystemow } from "../../src/engine/generatorRozmow/rejestr";
import { tekstZainteresowania, tekstLicytacji, tekstPrzecieku, tekstWyjazdu } from "../../src/engine/generatorRynku/plotki";
import { scenariuszPrezentacji, wiadomoscPrezentacji } from "../../src/engine/prezentacja";
import { rng } from "../../src/engine/generatorWydarzen/los";
import { zl } from "../../src/engine/losuj";
import { zlMies } from "../../src/engine/przepisyKadrowe/pensje";

const argv = process.argv.slice(2);
const arg = (n: string, d: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : d; };
const SEZONY = Number(arg("sezony", "3"));
const ZIARNO = Number(arg("ziarno", "2026"));
const SZYBKO = argv.includes("--szybko");
let bledyRazem = 0;
const ZAKAZANE = /undefined|NaN|null|\[object|\$\{/;

function nowyRaport(nazwa: string) {
  const bledy: string[] = []; const info: string[] = [];
  const dodaj = (o: string) => { if (bledy.length < 40 && !bledy.includes(o)) bledy.push(o); };
  const koniec = () => { console.log(`\n${bledy.length ? "✗" : "✓"} ${nazwa}`); for (const i of info) console.log(`   ${i}`); for (const b of bledy) console.log(`   ✗ ${b}`); bledyRazem += bledy.length; };
  return { bledy, info, dodaj, koniec };
}
function teksty(et: string, t: string[], dodaj: (o: string) => void) {
  for (const x of t) {
    if (ZAKAZANE.test(x)) dodaj(`${et}: pusta wstawka „${x.slice(0, 120)}”`);
    for (const u of sprawdzTekst(x)) if (u.waga === "blad") dodaj(`${et}: ${u.opis} — „${u.fragment}” w „${x.slice(0, 100)}”`);
  }
}
/** Zawodnicy zapisani w więcej niż jednym klubie (kadra lub akademia). */
function wDwochKlubach(s: StanGry): string[] {
  const n = new Map<string, number>();
  for (const k of Object.values(s.kluby)) for (const id of new Set([...k.zawodnicy, ...(k.juniorzy ?? [])])) n.set(id, (n.get(id) ?? 0) + 1);
  return [...n].filter(([, c]) => c > 1).map(([id]) => id);
}
/** Ile sezonów obejmuje umowa podpisana dziś (koniecUmowy: w trakcie sezonu bieżący sezon się liczy). */
const sezonyUmowy = (s: StanGry, z: Zawodnik) => z.kontraktDo - (s.koniecSezonu ? s.sezon + 1 : s.sezon) + 1;

// ——— A. przepisy ———
function przepisy() {
  const R = nowyRaport("przepisy: rodzaje umów, długość, wiek, ekwiwalent PZPN, FIFA (rekompensata + 5% solidarności)");
  const w = (lata: number, pensja = 1000, klauzula = 0) => ({ lata, pensja, premia: 0, bonusGol: 0, bonusMecz: 0, klauzula, udzial: 0 });
  const ok = (x: string | null, e: string) => { if (x) R.dodaj(`${e}: odrzucone („${x}”)`); };
  const nie = (x: string | null, e: string) => { if (!x) R.dodaj(`${e}: przepuszczone`); };
  nie(walidujWarunki(15, "zawodowy", w(1)), "kontrakt zawodowy 15-latka");
  nie(walidujWarunki(15, "kontraktowy", w(1)), "umowa kontraktowa 15-latka");
  ok(walidujWarunki(16, "kontraktowy", w(2)), "umowa kontraktowa 16-latka na 2 lata");
  ok(walidujWarunki(17, "zawodowy", w(3)), "kontrakt 17-latka na 3 lata");
  nie(walidujWarunki(17, "zawodowy", w(4)), "kontrakt 17-latka na 4 lata");
  ok(walidujWarunki(18, "zawodowy", w(5)), "kontrakt 18-latka na 5 lat");
  nie(walidujWarunki(25, "zawodowy", w(6)), "kontrakt na 6 lat");
  nie(walidujWarunki(20, "amator", w(1, 500)), "amator z pensją");
  ok(walidujWarunki(20, "amator", w(1, 0)), "deklaracja amatora");
  nie(walidujWarunki(20, "kontraktowy", w(2, 1000, 50000)), "odstępne w umowie kontraktowej");
  nie(walidujWarunki(20, "zawodowy", { ...w(2), udzial: 30 }), "udział 30% w transferze");
  if (maksLat(17) !== MAKS_LAT_MALOLETNI || maksLat(18) !== MAKS_LAT || WIEK_KONTRAKTU !== 16) R.dodaj("stałe długości / wieku kontraktu");
  if (typUmowyKlubu(1, 15) !== "amator" || typUmowyKlubu(1, 17) !== "zawodowy" || typUmowyKlubu(8, 25) !== "amator") R.dodaj(`typUmowyKlubu: ${typUmowyKlubu(1, 15)} / ${typUmowyKlubu(1, 17)} / ${typUmowyKlubu(8, 25)}`);
  // ekwiwalent PZPN: E = L × W × M (W: 500 zł 12–14 l., 2000 zł 15–18, 3000 zł 19–21; M: Ekstraklasa 6, I–II liga 3, III liga 1, IV liga 0,5)
  const E = [[18, 1, 57000], [20, 2, 46500], [16, 4, 5500], [17, 5, 3800], [23, 1, 55500], [24, 1, 0]] as const;
  for (const [wiek, p, oczek] of E) { const x = ekwiwalentPZPN(wiek, p); if (x !== oczek) R.dodaj(`ekwiwalent ${wiek} l., poziom ${p}: ${x} (oczekiwane ${oczek})`); }
  if (ekwiwalentPZPN(19, 8, "Klasa A") !== 0) R.dodaj("ekwiwalent dla klubu klasy A ≠ 0");
  // solidarność FIFA: 0,25% za sezon 12–15 i 0,5% za sezon 16–23 = 5% kwoty
  if (wkladSolidarnosciowy(1_000_000, 12, 23) !== 50000) R.dodaj(`solidarność 12–23 l.: ${wkladSolidarnosciowy(1_000_000, 12, 23)} (oczekiwane 50 000)`);
  if (wkladSolidarnosciowy(1_000_000, 12, 15) !== 10000) R.dodaj(`solidarność 12–15 l.: ${wkladSolidarnosciowy(1_000_000, 12, 15)} (oczekiwane 10 000)`);
  // rozliczenie transferu zagranicznego (ta sama funkcja, której używa rozliczWyjazdFIFA)
  ustawZiarno(ZIARNO + 3); const s = nowaGra("Tester Przepisów", SCIEZKI.find((x) => x.id === "krakow-i")!);
  const z = Object.values(s.zawodnicy).find((x) => x.wiek === 22 && x.klubId)!;
  const sp = s.kluby[z.klubId!].nazwa;
  z.kariera = [{ klub: "UKS Orlik", od: s.sezon - 10, do: s.sezon - 6, mecze: 0, gole: 0 }, { klub: "KS Akademia", od: s.sezon - 6, do: s.sezon - 3, mecze: 0, gole: 0 }, { klub: sp, od: s.sezon - 3, do: null, mecze: 0, gole: 0 }];
  z.wychowanek = "UKS Orlik";
  const kw = 2_000_000; const roz = rozliczenieSzkoleniowe(s, z, kw, 2, sp);
  if (roz.razemSolid > kw * 0.05 + 1) R.dodaj(`solidarność ponad 5% (${roz.razemSolid} z ${kw})`);
  if (!roz.solidarnosc.length || roz.solidarnosc.some((x) => x.klub === sp)) R.dodaj("solidarność: brak klubów szkolących albo udział sprzedającego");
  if (!roz.rekompensata.length || roz.razemRek <= 0) R.dodaj("rekompensata za wyszkolenie dla 22-latka = 0");
  R.info.push(`ekwiwalent: ${E.length} przypadków · solidarność ${roz.solidarnosc.map((x) => `${x.klub} ${x.kwota}`).join(", ")} (razem ${roz.razemSolid} = ${(roz.razemSolid / kw * 100).toFixed(2)}%) · rekompensata ${roz.razemRek}`);
  // negocjacje menedżera: ta sama walidacja (niepełnoletni — najwyżej 3 lata)
  const mlody = Object.values(s.zawodnicy).find((x) => x.wiek === 17)!;
  s.negocjacje = [{ id: "t1", zawodnikId: mlody.id, etap: "zawodnik", odpowiedz: 0, oferta: { kwota: 0, pensja: 1000, lata: 1 } as never, rundyKlub: 0, rundyZaw: 0, dziennik: [] }];
  const b = zaproponujKontrakt(s, "t1", { pensja: 1000, lata: 4, premia: 0, bonusGol: 0, bonusMecz: 0, klauzula: 0, rola: "rotacja" });
  if (!b || !/niepełnolet/.test(b)) R.dodaj(`menedżer: kontrakt 17-latka na 4 lata nie odrzucony (${b})`);
  // agent: umowa najwyżej 2 lata, wygasa
  const a = Object.values(s.zawodnicy).find((x) => x.wiek >= 19 && x.klubId && !x.mandat)!;
  const kand = kandydaciNaAgenta(s, a); if (kand.length < 2 || !kand.some((k) => !k.licencja) || !kand.some((k) => k.licencja)) R.dodaj("kandydaci na agenta: brak wyboru licencja / bez licencji");
  if (!podpiszMandat(s, a, kand[0], 3)) R.dodaj("umowa z agentem na 3 lata przepuszczona");
  if (podpiszMandat(s, a, kand[0], 2) || !mandatAgenta(s, a)) R.dodaj("umowa z agentem na 2 lata odrzucona");
  wygasanieMandatow(s, [a.id], a.mandat!.do + 1); if (mandatAgenta(s, a)) R.dodaj("umowa z agentem nie wygasła");
  teksty("zasady", ZASADY_KONTRAKTOW, R.dodaj);
  for (const t of ZASADY_KONTRAKTOW) if (maZrodlo(t)) R.dodaj(`zasady w UI ze źródłem: „${t.slice(0, 60)}”`);
  R.koniec();
}

// ——— B. kariera zawodnika ———
interface Licz { oferty: Record<string, number>; transfery: number; wyp: number; testy: number; umowy: string[]; prosby: Record<string, number>; agent: number; ekw: number; czekalo: number }

/** Gracz odpowiada na oferty: testy — jedzie; umowy — raz negocjuje (+15% pensji), potem przyjmuje. */
function odpowiedzNaOferty(s: StanGry, L: Licz, R: ReturnType<typeof nowyRaport>, dzien: number) {
  const z = mojZawodnik(s);
  for (const o of ofertyZawodnika(s, z.id, false).filter((x) => x.etap === "nowa")) {
    const k = s.kluby[o.klubId];
    // wybredność: nie schodzi niżej niż obecny klub (poza wolnym zawodnikiem i wypożyczeniem na ogranie)
    if (o.typ === "transfer" && k.poziom > s.kluby[s.mojKlub].poziom) continue;
    if (o.typ !== "test" && o.typ !== "wypozyczenie" && o.rundy === 0 && o.kontrakt !== "amator") {
      const b = negocjujOferte(s, o.id, { ...o.warunki, pensja: Math.round(o.warunki.pensja * 1.15 / 10) * 10, udzial: o.kontrakt === "zawodowy" ? 5 : 0 });
      if (b) R.dodaj(`dzień ${dzien}: negocjacje odrzucone przez walidację: ${b}`);
      continue;
    }
    const b = przyjmijOferte(s, o.id);
    if (b && !/innego transferu/.test(b)) R.dodaj(`dzień ${dzien}: nie można przyjąć oferty (${o.typ}): ${b}`);
  }
}

function karieraZawodnika(nazwa: string, sciezka: string, start: TypStartu, wybor: "najwyzszy" | "najnizszy", pozS: "NAP" | "SO" | "SP", dataUr: string, opcje: { sezony?: number; dni?: number; ziarno: number; cichy?: boolean; wypozyczenie?: boolean }) {
  const R = nowyRaport(nazwa); const t0 = performance.now();
  ustawZiarno(opcje.ziarno);
  let s = swiatDlaKreatora(sciezka);
  const kl = klubyStartowe(s, start); const klub = wybor === "najwyzszy" ? kl[0] : kl[kl.length - 1];
  s = stworzKariereZawodnika(s, { imie: "Kamil", nazwisko: "Kontraktowy", dataUr, pozS, noga: "prawa", wzrost: 182, start, klubId: klub.klubId, numer: 9 });
  const id = s.karieraZawodnika!.zawodnikId;
  const L: Licz = { oferty: {}, transfery: 0, wyp: 0, testy: 0, umowy: [], prosby: {}, agent: 0, ekw: 0, czekalo: 0 };
  const limit = opcje.dni ?? 420 * ((opcje.sezony ?? 1) + 1);
  let dni = 0, sezony = 0;
  const odcisk: string[] = [];
  const kluby: string[] = [s.kluby[s.mojKlub].nazwa];
  let wypDo: string | null = null; let wypMacierzysty: string | null = null;
  const widziane = new Set<string>();
  while (dni < limit && sezony < (opcje.sezony ?? 99)) {
    let z = mojZawodnik(s);
    const przed = { klub: s.mojKlub, typ: typKontraktu(z), do: z.kontraktDo, pensja: z.pensja, wiek: z.wiek, odtw: kzStan(s).odtworzenia?.length ?? 0, mac: z.macierzysty };
    // C. wymuszone wypożyczenie w pierwszym oknie (sprawdza ścieżkę wypożyczenia i powrotu)
    if (opcje.wypozyczenie && !wypDo && dni > 3 && oknoKlubu(s, s.mojKlub) && s.kluby[s.mojKlub].zawodnicy.includes(id) && s.kluby[s.mojKlub].zawodnicy.length > 15) {
      const cel = Object.values(s.kluby).find((k) => k.id !== s.mojKlub && k.poziom === s.kluby[s.mojKlub].poziom + 1 && s.ligi.some((l) => l.kluby.includes(k.id)) && oknoKlubu(s, k.id));
      if (cel) { const o = zlozOferteZawodnikowi(s, z, cel.id, "wypozyczenie", 0, "zarzad", losK(s, "test-wyp"), { procPensji: 100 }); if (o) { const b = przyjmijOferte(s, o.id); if (b) R.dodaj(`wypożyczenie: ${b}`); else { wypDo = cel.id; wypMacierzysty = s.mojKlub; } } }
    }
    // C. transfer poza oknem: oferta przyjęta poza oknem nie może się zrealizować przed oknem
    if (!SZYBKO && dni === 140 && !oknoKlubu(s, s.mojKlub) && s.kluby[s.mojKlub].zawodnicy.includes(id) && !z.macierzysty) {
      const cel = Object.values(s.kluby).find((k) => k.id !== s.mojKlub && k.poziom === s.kluby[s.mojKlub].poziom && s.ligi.some((l) => l.kluby.includes(k.id)) && !oknoKlubu(s, k.id));
      if (cel) { const o = zlozOferteZawodnikowi(s, z, cel.id, "transfer", 0, "rynek", losK(s, "test-okno")); if (o) { o.warunki = { ...o.max }; przyjmijOferte(s, o.id); L.czekalo++; } }
    }
    // agent: od drugiego sezonu, jeśli wolno
    if (sezony >= 1 && !mandatAgenta(s, z) && z.wiek >= 16 && dni % 50 === 0) { const c = kandydaciNaAgenta(s, z).find((x) => x.licencja); if (c && !podpiszMandat(s, z, c, 2)) L.agent++; }
    // rozmowa o kontrakcie / transferze (wspólne prośby szatni)
    if (dni % 45 === 20 && kzStan(s).druzyna === "seniorzy") {
      const p: ProsbaZawodnika = { temat: dni % 90 === 20 ? "kontrakt" : "transfer" };
      const w = rozpatrzProsbe(s, id, p, "spokojnie");
      if (typeof w === "string") L.prosby.blokada = (L.prosby.blokada ?? 0) + 1;
      else { L.prosby[`${p.temat}:${w.decyzja}`] = (L.prosby[`${p.temat}:${w.decyzja}`] ?? 0) + 1; teksty("rozmowa", [w.odpowiedz, ...w.skutki], R.dodaj); }
    }
    odpowiedzNaOferty(s, L, R, dni);
    let r;
    try { r = dalejDzienZawodnika(s); } catch (e) { R.dodaj(`wyjątek dnia ${dni}: ${(e as Error).stack?.split("\n").slice(0, 4).join(" ← ")}`); break; }
    dni++;
    z = mojZawodnik(s);
    teksty("raport dnia", r.wpisy, R.dodaj);
    if (r.typ === "nowySezon") {
      sezony++;
      const t = JSON.stringify(s); const w2 = przygotujZTekstu(t);
      if (JSON.stringify(w2.kontrakty ?? null) !== JSON.stringify(s.kontrakty ?? null)) R.dodaj("zapis/wczytanie zmienia stan kontraktów"); s = w2; z = mojZawodnik(s);
      // powrót z wypożyczenia
      if (wypDo && wypMacierzysty) {
        if (z.macierzysty || s.mojKlub !== wypMacierzysty) R.dodaj(`po sezonie zawodnik nie wrócił z wypożyczenia (klub ${s.kluby[s.mojKlub]?.nazwa}, macierzysty ${z.macierzysty})`);
        else L.wyp++;
        wypDo = null; wypMacierzysty = null;
      }
    }
    // inwarianty
    const kz = kzStan(s);
    if ((kz.odtworzenia?.length ?? 0) > przed.odtw) R.dodaj(`dzień ${dni}: strażnik cofnął zmianę — ${kz.odtworzenia!.at(-1)!.powod}`);
    if (z.klubId !== s.mojKlub) R.dodaj(`dzień ${dni}: zawodnik nie w klubie gry (${z.klubId} ≠ ${s.mojKlub})`);
    const gdzie = Object.values(s.kluby).filter((k) => k.zawodnicy.includes(id) || (k.juniorzy ?? []).includes(id));
    if (gdzie.length !== 1) R.dodaj(`dzień ${dni}: zawodnik kariery w ${gdzie.length} klubach (${gdzie.map((k) => k.nazwa).join(", ")})`);
    const dup = wDwochKlubach(s); if (dup.length) R.dodaj(`dzień ${dni}: ${dup.length} zawodników w dwóch klubach naraz (np. ${dup.slice(0, 3).join(", ")})`);
    const t = typKontraktu(z);
    if (t === "amator" && z.pensja > 0) R.dodaj(`dzień ${dni}: amator z pensją ${z.pensja}`);
    if (t !== "amator" && z.wiek < WIEK_KONTRAKTU) R.dodaj(`dzień ${dni}: kontrakt (${t}) w wieku ${z.wiek}`);
    if (s.mojKlub !== przed.klub && !(przed.mac && s.mojKlub === przed.mac)) {
      L.transfery++; kluby.push(s.kluby[s.mojKlub].nazwa);
      const okno = oknoKlubu(s, s.mojKlub) || oknoKlubu(s, przed.klub);
      const bylWolny = (przed.typ !== "amator" && przed.do < s.sezon) || (s.kontrakty?.spory ?? []).some((x) => x.zid === id && x.st === "uwzgledniony" && x.powod === "rozwiazanie");
      if (!okno && !bylWolny && r.typ !== "nowySezon") R.dodaj(`dzień ${dni}: zmiana klubu poza oknem (${s.kluby[przed.klub]?.nazwa} → ${s.kluby[s.mojKlub].nazwa})`);
    }
    if ((t !== przed.typ || z.kontraktDo !== przed.do) && t !== "amator") {
      const lat = sezonyUmowy(s, z); L.umowy.push(`${t} ${z.wiek} l. ${lat} sez.`);
      if (lat > maksLat(Math.min(przed.wiek, z.wiek)) + (s.koniecSezonu ? 0 : 0)) R.dodaj(`dzień ${dni}: umowa ${t} na ${lat} sez. w wieku ${z.wiek} (maks. ${maksLat(z.wiek)})`);
    }
    for (const o of ofertyZawodnika(s, id)) {
      if (widziane.has(o.id + o.etap)) continue; widziane.add(o.id + o.etap);
      if (o.etap === "nowa" && !widziane.has(o.id)) { widziane.add(o.id); L.oferty[o.typ] = (L.oferty[o.typ] ?? 0) + 1; teksty("oferta", o.dziennik, R.dodaj); }
      if (o.etap === "zrealizowana" && o.typ === "test") L.testy++;
      if (o.etap === "zrealizowana" && (o as OfertaZawodnika & { typT?: string }).typT === "ekwiwalent") {
        L.ekw++; const k = s.kluby[o.klubId]; const e1 = ekwiwalentDla(s, z, o.klubId), e0 = ekwiwalentPZPN(z.wiek - 1, k.poziom, s.ligi[k.poziom - 1]?.nazwa ?? "");
        if (o.kwota !== e1 && o.kwota !== e0) R.dodaj(`ekwiwalent ${o.kwota} ≠ wzór PZPN (${e1})`);
      }
      if (o.etap === "zrealizowana" && o.warunki.lata > maksLat(z.wiek)) R.dodaj(`oferta na ${o.warunki.lata} lat dla ${z.wiek}-latka`);
    }
    if (dni % 30 === 0) odcisk.push(JSON.stringify([s.sezon, s.kolejka, s.mojKlub, z.kontraktTyp, z.kontraktDo, z.pensja, z.umiej.toFixed(4), (s.kontrakty?.oferty ?? []).map((o) => [o.klubId, o.typ, o.etap, o.kwota, o.warunki.pensja]), portfelZawodnika(s, id).saldo]));
  }
  if (opcje.sezony && sezony < opcje.sezony) R.dodaj(`rozegrano ${sezony}/${opcje.sezony} sezonów w ${dni} dniach`);
  if (opcje.wypozyczenie && L.wyp < 1) R.dodaj("wypożyczenie zawodnika kariery nie zostało sprawdzone (brak wypożyczenia albo powrotu)");
  if (L.czekalo && !SZYBKO) {
    const o = (s.kontrakty?.oferty ?? []).find((x) => x.zrodlo === "rynek" && x.dziennik.some((d) => /najbliższym oknie/.test(d)));
    if (!o && L.czekalo) R.info.push("transfer poza oknem: klub nie doszedł do porozumienia przed oknem (bez rejestracji poza oknem)");
  }
  const z = mojZawodnik(s);
  R.info.push(`${kluby.join(" → ")} · ${dni} dni, ${sezony} sez. · ${z.wiek} l., OVR ${z.umiej.toFixed(1)}, ${typKontraktu(z)}${z.pensja ? ` ${z.pensja} zł/kol.` : ""}`);
  R.info.push(`oferty: ${Object.entries(L.oferty).map(([k, v]) => `${k} ${v}`).join(", ") || "—"} · zmiany klubu ${L.transfery} · testy udane ${L.testy} · z ekwiwalentem ${L.ekw} · wypożyczenia z powrotem ${L.wyp} · agent ${L.agent ? "tak" : "nie"} · portfel ${portfelZawodnika(s, id).saldo} zł`);
  R.info.push(`umowy: ${L.umowy.slice(0, 6).join("; ") || "—"} · rozmowy: ${Object.entries(L.prosby).map(([k, v]) => `${k} ${v}`).join(", ") || "—"} · ${((performance.now() - t0) / 1000).toFixed(0)} s`);
  if (!opcje.cichy) R.koniec(); else bledyRazem += R.bledy.length;
  return { odcisk, bledy: R.bledy };
}

// ——— D. kariera menedżera ———
function karieraMenedzera(sciezka: string, poziom: number) {
  const R = nowyRaport(`kariera menedżera — ${sciezka}, poziom ${poziom + 1} (1 sezon)`); const t0 = performance.now();
  ustawZiarno(ZIARNO + 7);
  const s = nowaGra("Trener Kontraktów", SCIEZKI.find((x) => x.id === sciezka)!);
  const kid = s.ligi[Math.min(poziom, s.ligi.length - 1)].kluby[0]; rozpocznijKariere(s, kid);
  s.taktyka.auto = true;
  const sezon0 = s.sezon; let dni = 0, prosby = 0, zgody = 0, spory = 0;
  while (s.sezon === sezon0 && dni < 420) {
    if (s.koniecSezonu) { nowySezon(s); break; }
    try { dalejDzien(s); } catch (e) { R.dodaj(`wyjątek dnia ${dni}: ${(e as Error).message}`); break; }
    dni++;
    if (dni % 15 === 0) { const dup = wDwochKlubach(s); if (dup.length) R.dodaj(`dzień ${dni}: ${dup.length} zawodników w dwóch klubach (np. ${dup.slice(0, 3).join(", ")})`); }
    if (dni % 25 === 0) {
      const kadra = s.kluby[s.mojKlub].zawodnicy;
      const zid = kadra[(dni / 25) % kadra.length];
      for (const temat of ["transfer", "kontrakt"] as const) {
        const p: ProsbaZawodnika = { temat };
        const oc = ocenProsbe(s, zid, p, "spokojnie");
        if (oc.blokada) continue;
        const w = zastosujDecyzjeProsby(s, zid, p, "spokojnie", oc.zalecenie); prosby++;
        if (w.decyzja !== "odmowa") zgody++;
        teksty("prośba (menedżer)", [w.odpowiedz, ...w.skutki], R.dodaj);
        if (temat === "transfer" && w.decyzja === "zgoda" && !s.zawodnicy[zid].prosiOTransfer) R.dodaj("zgoda na transfer bez wystawienia na listę");
      }
    }
    if (dni === 90) {
      const zid = s.kluby[s.mojKlub].zawodnicy.find((x) => s.zawodnicy[x].pensja > 0);
      if (zid) { const b = zlozSpor(s, zid, "zaleglosci", { kwota: 1000, bezOplaty: true }); if (b) R.dodaj(`izba: wniosek nie złożony (${b})`); else spory++; }
    }
  }
  const sp = (s.kontrakty?.spory ?? []);
  if (spory && sp.some((x) => x.st === "toczy" && x.decyzja < (s.licznikDni ?? 0) - 1)) R.dodaj("izba: sprawa po terminie bez decyzji");
  rozpatrzSpory(s);
  if (s.sezon === sezon0) R.dodaj(`sezon menedżera nie zakończył się w ${dni} dniach`);
  // powroty z wypożyczeń: po nowym sezonie nikt nie zostaje na wygasłym wypożyczeniu
  const zostali = Object.values(s.zawodnicy).filter((z) => z.macierzysty && z.wypozyczenieDo != null && z.wypozyczenieDo < s.sezon);
  if (zostali.length) R.dodaj(`${zostali.length} zawodników na wygasłym wypożyczeniu (np. ${zostali[0].nazwisko})`);
  const dup = wDwochKlubach(s); if (dup.length) R.dodaj(`po sezonie ${dup.length} zawodników w dwóch klubach`);
  const wyp = Object.values(s.zawodnicy).filter((z) => z.macierzysty).length;
  R.info.push(`${s.kluby[kid].nazwa} · ${dni} dni · prośby o transfer/kontrakt ${prosby} (zgody ${zgody}) · spory ${sp.length} (${sp.map((x) => x.st).join(", ") || "—"}) · wypożyczonych w nowym sezonie ${wyp} · ${((performance.now() - t0) / 1000).toFixed(0)} s`);
  R.koniec();
}

// ——— E. parytet ———
function parytet(sciezka: string) {
  const R = nowyRaport(`parytet trybów — ${sciezka}`);
  ustawZiarno(9191); const m = nowaGra("Trener Parytetu", SCIEZKI.find((x) => x.id === sciezka)!);
  ustawZiarno(9191); let z = swiatDlaKreatora(sciezka);
  const kl = klubyStartowe(z, "amator")[0];
  z = stworzKariereZawodnika(z, { imie: "Piotr", nazwisko: "Parytetowy", dataUr: "01.03.2006", pozS: "SP", noga: "lewa", wzrost: 180, start: "amator", klubId: kl.klubId });
  rozpocznijKariere(m, kl.klubId); m.taktyka.auto = true;
  const wsp = m.kluby[kl.klubId].zawodnicy.filter((id) => z.kluby[kl.klubId].zawodnicy.includes(id)).slice(0, 8);
  if (wsp.length < 5) { R.dodaj(`za mało wspólnych zawodników (${wsp.length})`); return R.koniec(); }
  const inny = Object.values(m.kluby).find((k) => k.id !== kl.klubId && k.poziom === m.kluby[kl.klubId].poziom - 1) ?? Object.values(m.kluby).find((k) => k.id !== kl.klubId)!;
  const r6 = (x: unknown) => JSON.stringify(x, (_k, v) => (typeof v === "number" ? Math.round(v * 1e6) / 1e6 : v));
  for (const id of wsp) {
    const zm = m.zawodnicy[id], zz = z.zawodnicy[id];
    zz.morale = zm.morale; zz.forma = zm.forma;
    if (ekwiwalentDla(m, zm, inny.id) !== ekwiwalentDla(z, zz, inny.id)) R.dodaj(`ekwiwalent ${id} różny w trybach`);
    const typ = typUmowyKlubu(inny.poziom, zm.wiek);
    const a = warunkiKlubu(m, zm, inny.id, typ, losK(m, "par", id), 1), b = warunkiKlubu(z, zz, inny.id, typ, losK(m, "par", id), 1);
    if (r6(a) !== r6(b)) R.dodaj(`warunki klubu dla ${id} różne w trybach`);
    for (const t of ["transfer", "kontrakt"] as const) { const x = ocenaRozmowyKontraktowej(m, zm, t), y = ocenaRozmowyKontraktowej(z, zz, t); if (r6(x.x) !== r6(y.x) || (x.blokada ?? "") !== (y.blokada ?? "")) R.dodaj(`rozmowa (${t}) ${id} różna w trybach`); }
  }
  R.info.push(`${kl.nazwa}: ${wsp.length} wspólnych zawodników — te same warunki umów, ekwiwalent i ocena rozmów o kontrakcie w obu trybach`);
  R.koniec();
}


// ——— F. rozmowy kontraktowe: każdy nowy system przez 10 sezonów, w obu trybach ———
const SYSTEMY_202 = ["negocjacje", "agent", "testy", "prezentacja", "gieldaPlotek", "izbaPzpn"] as const;
class Zbior { n = 0; dupl = 0; t = new Set<string>(); przyklad: string[] = []; dodaj(x: string) { this.n++; const k = x.replace(/\s+/g, " ").trim(); if (this.t.has(k)) this.dupl++; else this.t.add(k); } }
/** Sceny i fakty: realne kluby i zawodnicy świata, realne kwoty z kontraktów. */
const SCENY_NEG: ScenaKontraktu[] = ["ofertaKlubu", "ofertaPrzedluzenia", "ofertaWypozyczenia", "ofertaDlaWolnego", "zadania", "klubAkceptuje", "klubKontra", "klubZrywa", "klubSprzedaje", "klubKontraKwota", "klubOdrzucaKwote", "klubySieDogadaly", "klubDoplaca", "klubNiePuszcza", "odstepne", "zgodaAmatora", "odmowaAmatora", "konkurencja", "zawodnikAkceptuje", "zawodnikKontra", "zawodnikZrywa", "podpis", "przedluzenie", "nieprzedluza", "wygasla", "odrzucam", "zgadzamSie", "badaniaUraz", "czekaNaOkno", "transferZarejestrowany", "wypozyczenieStart"];
const SCENY_AGENT: ScenaKontraktu[] = ["agentPodpis", "agentRozstanie", "agentWygasl"];
const SCENY_TEST: ScenaKontraktu[] = ["testZaproszenie", "testStart", "testUdany", "testNieudany", "testKoniec", "testOdchodzi", "testZgodaKlubu", "testOdmowaKlubu"];
const SCENY_IZBA: ScenaKontraktu[] = ["izbaWniosek", "izbaOddalony", "izbaUwzgledniony", "izbaRozwiazanie", "izbaZakaz", "izbaWniosekZawodnika", "izbaOdejscie"];
function rozmowyKontraktowe(tryb: "menedżer" | "zawodnik", sezony: number) {
  const R = nowyRaport(`rozmowy kontraktowe — kariera ${tryb === "menedżer" ? "menedżera" : "zawodnika"}: 6 systemów × ${sezony} sezonów, 0 powtórek`); const t0 = performance.now();
  ustawZiarno(ZIARNO + (tryb === "menedżer" ? 50 : 51));
  let s: StanGry;
  if (tryb === "menedżer") { s = nowaGra("Anna Negocjacka", SCIEZKI.find((x) => x.id === "krakow-i")!); rozpocznijKariere(s, s.ligi[2].kluby[0]); s.taktyka.auto = true; }
  else { s = swiatDlaKreatora("krakow-i"); const kl = klubyStartowe(s, "amator"); s = stworzKariereZawodnika(s, { imie: "Szymon", nazwisko: "Kontraktowy", dataUr: "03.03.2004", pozS: "SP", noga: "prawa", wzrost: 181, start: "amator", klubId: kl[0].klubId, numer: 8 }); }
  const kz = s.karieraZawodnika?.zawodnikId;
  const kluby = Object.values(s.kluby).filter((k) => !k.pozaLiga && !k.pozaPiramida && k.zawodnicy.length > 10);
  const Z: Record<string, Zbior> = {}; const laczny = new Zbior(); const st0 = { ...STAT_KONTRAKTOW };
  wyzerujLicznikSystemow();
  const dodaj = (sys: string, t: string, fakty: (string | RegExp)[] = []) => {
    const zb = (Z[sys] ??= new Zbior()); zb.dodaj(t); laczny.dodaj(t); if (zb.przyklad.length < 2 && t.length > 160) zb.przyklad.push(t);
    teksty(sys, [t], R.dodaj);
    if (maZrodlo(t)) R.dodaj(`${sys}: źródło w tekście gry — „${t.slice(0, 100)}”`);
    for (const f of fakty) if (f && !(typeof f === "string" ? t.includes(f) : f.test(t))) { R.dodaj(`${sys}: brak faktu „${f}” w „${t.slice(0, 140)}”`); break; }
  };
  const NA_SEZON = { neg: 90, agent: 12, test: 16, prez: 6, plotki: 160, izba: 10 };
  for (let sez = 0; sez < sezony; sez++) {
    const sezon = 2026 + sez;
    const maks = Math.max(NA_SEZON.neg, NA_SEZON.plotki);
    for (let i = 0; i < maks; i++) {
      s.sezon = sezon; s.kolejka = i % 30; s.licznikDni = sezon * 400 + i * 2; s.dzien = (s.licznikDni ?? 0) % 7;
      const r = rng(`F|${tryb}|${sezon}|${i}`);
      const k = r.wybierz(kluby), st = r.wybierz(kluby.filter((x) => x.id !== k.id));
      const z = i % 5 === 0 && kz ? s.zawodnicy[kz] : s.zawodnicy[r.wybierz(st.zawodnicy)];
      if (!z) continue;
      const pensja = Math.max(0, z.pensja || r.int(4, 60) * 100), lata = r.int(1, 4), kwota = r.int(1, 400) * 1000;
      const agent = r.szansa(0.5) ? `${r.wybierz(["Marek", "Ewa", "Paweł", "Joanna", "Tomasz"])} ${r.wybierz(["Nowak", "Lis", "Kubiak", "Malinowska", "Sowa"])}` : undefined;
      const d: DaneKontraktu = { z, klub: k, stary: st, kwota, prog: kwota + r.int(1, 50) * 1000, pensja, lata, premia: r.int(0, 30) * 100, klauzula: r.szansa(0.3) ? kwota * 3 : undefined, runda: r.int(1, 3), rundyMax: 3, typUmowy: r.wybierz(["kontrakt zawodowy", "zawodnik kontraktowy"]), warunki: `${zl(pensja)}/kol., ${lata} sez.`, doRoku: sezon + lata, procPensji: r.wybierz([50, 75, 100]), ods: r.szansa(0.3) ? 15 : undefined, konkurent: r.wybierz(kluby).nazwa, powod: r.wybierz(["porozumienie klubów", "ekwiwalent zapłacony", "zawodnik bez umowy"]), agent, mowiAgent: !!agent, proc: r.int(2, 5), licencja: r.szansa(0.7), dni: r.int(3, 28), kolejki: r.int(2, 10), raport: `Ocena sztabu: ${r.int(30, 70)}.`, wynik: `nakaz zapłaty ${zl(kwota)}`, sygn: `sygn. IRS ${r.int(100, 999)}/${sezon % 100}`, oplata: r.wybierz([100, 200, 500]) };
      if (i < NA_SEZON.neg) {
        const sc = SCENY_NEG[i % SCENY_NEG.length];
        const fakt: Partial<Record<ScenaKontraktu, string>> = { klubKontraKwota: zl(d.prog!), klubOdrzucaKwote: zl(d.prog!), klubSprzedaje: zl(kwota), klubDoplaca: zl(d.prog!), klubySieDogadaly: zl(kwota), zawodnikKontra: zlMies(s, pensja, k.poziom) }; // punkt 43 (#19): pensje w rozmowach w zł/mies.
        dodaj(systemSceny(sc, !!d.mowiAgent && ["zadania", "zawodnikAkceptuje", "zawodnikKontra", "zawodnikZrywa", "odrzucam", "zgadzamSie"].includes(sc)), rozmowaKontraktowa(s, sc, d), fakt[sc] ? [fakt[sc]!] : []);
      }
      if (i < NA_SEZON.agent && kz) { const sc = SCENY_AGENT[i % SCENY_AGENT.length]; dodaj("agent", rozmowaKontraktowa(s, sc, { ...d, agent: agent ?? "Jan Kowal" })); }
      if (i < NA_SEZON.test) { const sc = SCENY_TEST[i % SCENY_TEST.length]; dodaj("testy", rozmowaKontraktowa(s, sc, { ...d, powod: sc === "testOdmowaKlubu" ? (i % 2 ? "#odm_kluczowy#" : "#odm_zwykly#") : d.powod })); }
      if (i < NA_SEZON.izba) { const sc = SCENY_IZBA[i % SCENY_IZBA.length]; dodaj("izbaPzpn", rozmowaKontraktowa(s, sc, d)); }
      if (i < NA_SEZON.prez) {
        const nowy = s.zawodnicy[r.wybierz(st.zawodnicy)];
        if (nowy) { dodaj("prezentacja", scenariuszPrezentacji(s, nowy, i % 3 ? kwota : 0).map((l) => l.tekst).join("\n")); dodaj("prezentacja", wiadomoscPrezentacji(s, nowy) ?? ""); }
      }
      if (i < NA_SEZON.plotki) {
        const typ = i % 5;
        const t = typ === 0 ? tekstZainteresowania(s, z, k, r, r.szansa(0.6), "sondaz") : typ === 1 ? tekstZainteresowania(s, z, k, r, true, "oferty", kwota)
          : typ === 2 ? tekstLicytacji(s, z, r.tasuj(kluby).slice(0, r.int(2, 4)).map((x) => x.nazwa), r) : typ === 3 ? tekstPrzecieku(s, z, r).t
          : i % 10 === 4 ? tekstWyjazdu(s, z, st, r.wybierz(["do Niemiec", "do Turcji", "na Cypr", "do Belgii"]), r.szansa(0.8) ? kwota : 0, r)
          : rozmowaKontraktowa(s, "plotkaOficjalnie", { z, klub: k, stary: st, kwota, powod: i % 3 ? undefined : "wypozyczenie" });
        dodaj("gieldaPlotek", t, typ === 1 ? [/\d+ (tys\.|mln) zł|złotych/] : []);
      }
    }
  }
  const licz = licznikSystemow();
  for (const sys of SYSTEMY_202) {
    const z = Z[sys];
    if (!z || z.n === 0) { R.dodaj(`system ${sys}: brak tekstów`); continue; }
    if (z.dupl) R.dodaj(`system ${sys}: ${z.dupl} powtórek na ${z.n}`);
    if (!(licz[sys] > 0)) R.dodaj(`system ${sys}: nie przeszedł przez rejestr rozmów`);
  }
  const n = STAT_KONTRAKTOW.n - st0.n, rama = STAT_KONTRAKTOW.rama - st0.rama;
  if (rama / Math.max(1, n) > 0.05) R.dodaj(`generator wyczerpany: rama kontekstowa w ${rama} z ${n} tekstów`);
  R.info.push(SYSTEMY_202.map((x) => `${x} ${Z[x]?.n ?? 0}`).join(" · ") + ` · łącznie ${laczny.n}, powtórek ${laczny.dupl} · rama ${rama}/${n} · ${((performance.now() - t0) / 1000).toFixed(0)} s`);
  for (const sys of ["negocjacje", "agent"]) for (const p of Z[sys]?.przyklad.slice(0, 1) ?? []) R.info.push(`przykład (${sys}): ${p}`);
  R.koniec();
  return licz;
}

function rozmowyParytet() {
  const lm = rozmowyKontraktowe("menedżer", 10), lz = rozmowyKontraktowe("zawodnik", 10);
  const R = nowyRaport("parytet rozmów kontraktowych — te same systemy rejestru w obu trybach");
  for (const sys of SYSTEMY_202) if (!(lm[sys] > 0) || !(lz[sys] > 0)) R.dodaj(`${sys}: menedżer ${lm[sys] ?? 0}, zawodnik ${lz[sys] ?? 0}`);
  R.info.push(SYSTEMY_202.map((x) => `${x} ${lm[x] ?? 0}/${lz[x] ?? 0}`).join(" · "));
  R.koniec();
}

// tryb podprocesu: odcisk przebiegu (determinizm sprawdzany w dwóch osobnych procesach)
if (argv.includes("--odcisk")) {
  const x = karieraZawodnika("det", "lubelskie-lublin-i", "amator", "najnizszy", "NAP", "09.09.2006", { dni: 160, ziarno: 778, cichy: true });
  process.stdout.write("ODCISK " + JSON.stringify(x.odcisk) + "\n");
  process.exit(0);
}
console.log(`Tester łatki 2.0.2 (kontrakty i transfery): ${SEZONY} sez. kariery zawodnika, ziarno ${ZIARNO}`);
if (argv.includes("--rozmowy")) { rozmowyParytet(); console.log(`\n${bledyRazem ? `✗ błędów: ${bledyRazem}` : "✓ bez błędów"}`); process.exit(bledyRazem ? 1 : 0); }
przepisy();
parytet("krakow-i");
karieraZawodnika("kariera zawodnika — amator z najniższej ligi (Lubelskie)", "lubelskie-lublin-i", "amator", "najnizszy", "NAP", "09.09.2006", { sezony: SEZONY, ziarno: ZIARNO });
if (!SZYBKO) karieraZawodnika("kariera zawodnika — wychowanek akademii (Małopolska)", "krakow-i", "akademiaU17", "najwyzszy", "SO", "02.11.2009", { sezony: SEZONY, ziarno: ZIARNO + 1 });
karieraZawodnika("kariera zawodnika — wypożyczenie i powrót", "krakow-i", "amator", "najwyzszy", "SP", "05.05.2004", { sezony: 1, ziarno: ZIARNO + 2, wypozyczenie: true });
karieraMenedzera("krakow-i", 4);
rozmowyParytet();
{
  const R = nowyRaport("determinizm — ten sam start i ziarno → ten sam przebieg (160 dni, dwa procesy)");
  const uruchom = () => { const o = execFileSync(process.execPath, [...process.execArgv, __filename, "--odcisk"], { encoding: "utf8", maxBuffer: 64 << 20 }); const l = o.split("\n").find((x) => x.startsWith("ODCISK ")); return l ? (JSON.parse(l.slice(7)) as string[]) : []; };
  const x = uruchom(), y = uruchom();
  if (x.length < 4) R.dodaj(`za krótki odcisk przebiegu (${x.length})`);
  x.forEach((o, i) => { if (o !== y[i] && R.bledy.length < 3) { let j = 0; while (j < o.length && o[j] === y[i]?.[j]) j++; R.dodaj(`rozjazd w punkcie ${i}: …${o.slice(Math.max(0, j - 60), j + 60)} ≠ …${(y[i] ?? "").slice(Math.max(0, j - 60), j + 60)}`); } });
  R.info.push(`${x.length} punktów kontrolnych, zgodne: ${x.length > 0 && x.every((o, i) => o === y[i])}`);
  R.koniec();
}
console.log(`\n${bledyRazem ? `✗ błędów: ${bledyRazem}` : "✓ bez błędów"}`);
process.exit(bledyRazem ? 1 : 0);
