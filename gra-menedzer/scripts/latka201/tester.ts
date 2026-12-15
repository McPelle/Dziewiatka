// Tester łatki 2.0.1 „Szatnia i trener” — wspólny moduł engine/szatnia w OBU trybach (zasada jednego silnika):
//  A. kariera zawodnika: ≥ 2 sezony dzień po dniu (amator w seniorach + akademia), co kilka dni rozmowa z trenerem (minuty,
//     pozycja, rola; różne tony), gesty wobec kolegów, cieszynki; inwarianty: logika minut (niedostępny/ławka/poza kadrą = 0 min,
//     zawieszony nie gra), morale/pewność/presja/zaufanie w 0–100, unikalna opaska (kapitan ≠ wice ≠ 3.), wybory kapitana na
//     starcie sezonu, pauzy za żółte kartki wg Regulaminu Dyscyplinarnego PZPN (4./8. — 1 mecz, 12./16. — 2), wymuszona pauza.
//  B. kariera menedżera: 1 sezon z asystentem AUTO — te same funkcje, te same inwarianty, głosowanie zarządzone przez gracza.
//  C. determinizm: ten sam start i ziarno → identyczny przebieg (rejestr meczów, stan szatni, nastrój, rozmowy).
//  D. parytet: ten sam świat w obu trybach → identyczne wyniki funkcji szatni dla tych samych zawodników.
//   npx tsx scripts/latka201/tester.ts [--sezony 2] [--ziarno 2026] [--szybko]
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { performance } from "node:perf_hooks";
import { execFileSync } from "node:child_process";
import type { StanGry } from "../../src/engine/types";
import { swiatDlaKreatora, klubyStartowe, stworzKariereZawodnika, dalejDzienZawodnika, mojZawodnik, decyzjaTrenera, type TypStartu, type MeczZawodnika } from "../../src/engine/karieraZawodnika";
import {
  widokSzatni, rozpatrzProsbe, ocenProsbe, zastosujDecyzjeProsby, gestWobecKolegi, wybierzCieszynke, cieszynkiZawodnika, wyboryKapitana, nastrojZawodnika,
  relacja, decyzjaSkladu, propozycjePozycji, pauzaZaNapomnienie, kartkiZawodnika, daneGps, statusKapitanski, type ProsbaZawodnika, type TonProsby,
} from "../../src/engine/szatnia";
import { hierarchiaKapitanow } from "../../src/engine/kapitanowie";
import { zestawienieKartek } from "../../src/engine/statystykiLigowe/kartki";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere, nowySezon } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { SCIEZKI } from "../../src/data/sciezki";
import { przygotujZTekstu } from "../../src/ui/zapis";
import { sprawdzTekst } from "../lowca-bledow/korektor";

const argv = process.argv.slice(2);
const arg = (n: string, d: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : d; };
const SEZONY = Number(arg("sezony", "2"));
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
const w0100 = (v: number) => Number.isFinite(v) && v >= 0 && v <= 100;

/** Inwarianty szatni dla klubu prowadzonego w grze (oba tryby). */
function inwarianty(s: StanGry, et: string, dodaj: (o: string) => void, zid?: string) {
  // opaska: w każdym klubie z zapisaną hierarchią — unikalne osoby, najwyżej 3, wszyscy w kadrze
  for (const [kid, h] of Object.entries(s.kapitanowie ?? {})) {
    if (new Set(h.filter(Boolean)).size !== h.filter(Boolean).length || h.length > 3) dodaj(`${et}: hierarchia kapitanów ${kid} niepoprawna (${h.join(",")})`);
  }
  const h = hierarchiaKapitanow(s, s.mojKlub);
  if (new Set(h).size !== h.length) dodaj(`${et}: opaska — powtórzona osoba w hierarchii klubu`);
  if (s.kapitan && h[0] !== s.kapitan) dodaj(`${et}: s.kapitan ≠ kapitan z hierarchii`);
  const kadra = s.kluby[s.mojKlub].zawodnicy;
  for (const id of kadra) {
    const z = s.zawodnicy[id]; if (!z) continue;
    if (!w0100(z.morale)) dodaj(`${et}: morale poza 0–100 (${z.morale})`);
    if (z.relacja != null && !w0100(z.relacja)) dodaj(`${et}: zaufanie do trenera poza 0–100 (${z.relacja})`);
  }
  const ids = zid ? [zid, ...kadra.slice(0, 4)] : kadra.slice(0, 6);
  for (const id of ids) {
    if (!s.zawodnicy[id]) continue;
    const w = widokSzatni(s, id);
    if (!w0100(w.nastroj.pewnosc) || !w0100(w.nastroj.presja) || !w0100(w.nastroj.morale)) dodaj(`${et}: nastrój poza 0–100 (${w.nastroj.pewnosc}/${w.nastroj.presja}/${w.nastroj.morale})`);
    if (!w0100(w.relacje.akceptacja)) dodaj(`${et}: akceptacja poza 0–100`);
    if (w.decyzja && !w0100(w.decyzja.minuty.udzial)) dodaj(`${et}: udział minut poza 0–100`);
    if (w.cieszynki.filter((c) => c.wybrana).length !== 1) dodaj(`${et}: cieszynki — nie dokładnie jedna wybrana`);
    if (w.sfg.some((r) => r.wykonawca) && s.zawodnicy[id].poz === "BR") dodaj(`${et}: bramkarz wykonawcą SFG`);
    teksty(`${et} szatnia`, [...(w.decyzja?.powody ?? []), w.nastroj.opisPewnosci, w.nastroj.opisPresji, ...w.nastroj.czynnikiPewnosci, ...w.nastroj.czynnikiPresji, w.relacje.opis, ...(w.kartki?.wpisy ?? []), ...w.gps.wpisy, ...w.cieszynki.map((c) => `${c.nazwa}: ${c.warunek}`)], dodaj);
  }
}

const PROSBY: [ProsbaZawodnika | "pozycja", TonProsby][] = [[{ temat: "minuty" }, "spokojnie"], [{ temat: "rola", rola: "karne" }, "stanowczo"], ["pozycja", "spokojnie"], [{ temat: "rola", rola: "kapitan" }, "spokojnie"], [{ temat: "rola", rola: "rozne" }, "ultimatum"], [{ temat: "rola", rola: "lider" }, "stanowczo"], [{ temat: "minuty" }, "ultimatum"], [{ temat: "rola", rola: "wolne" }, "spokojnie"]];

interface Licz { prosby: Record<string, number>; mecze: number; minuty: number; xi: number; lawka: number; poza: number; nied: number; pauzyWymuszone: number; pauzyNaturalne: number; progi: number; wybory: number; gesty: number; cieszynki: number; gps: number }

/** Jedna kariera zawodnika: `dni` dni (albo `sezony` przełomów). Zwraca odcisk przebiegu (determinizm). */
function karieraZawodnika(nazwa: string, sciezka: string, start: TypStartu, wybor: "najwyzszy" | "najnizszy", pozS: "NAP" | "SO" | "SP", dataUr: string, opcje: { sezony?: number; dni?: number; ziarno: number; cichy?: boolean }) {
  const R = nowyRaport(nazwa); const t0 = performance.now();
  ustawZiarno(opcje.ziarno);
  let s = swiatDlaKreatora(sciezka);
  const kl = klubyStartowe(s, start); const klub = wybor === "najwyzszy" ? kl[0] : kl[kl.length - 1];
  s = stworzKariereZawodnika(s, { imie: "Szymon", nazwisko: "Szatniowy", dataUr, pozS, noga: "prawa", wzrost: 181, start, klubId: klub.klubId, numer: 10 });
  const id = s.karieraZawodnika!.zawodnikId;
  const L: Licz = { prosby: {}, mecze: 0, minuty: 0, xi: 0, lawka: 0, poza: 0, nied: 0, pauzyWymuszone: 0, pauzyNaturalne: 0, progi: 0, wybory: 0, gesty: 0, cieszynki: 0, gps: 0 };
  let dni = 0, sezony = 0, wymuszono = false;
  const limit = opcje.dni ?? 400 * ((opcje.sezony ?? 1) + 1);
  const odcisk: string[] = [];
  while (dni < limit && sezony < (opcje.sezony ?? 99)) {
    let z = mojZawodnik(s);
    const sen = s.karieraZawodnika!.druzyna === "seniorzy";
    // wymuszona pauza (test przepisu): raz w sezonie przed meczem ligowym seniorów
    if (sen && !wymuszono && !s.okres && s.kolejka >= 3 && z.kontuzja === 0 && z.zawieszenie === 0) { z.zawieszenie = 1; wymuszono = true; L.pauzyWymuszone++; }
    const zaw0 = z.zawieszenie, nd0 = z.kontuzja > 0 || !!s.niedostepni[id];
    const kartki0 = new Map(s.kluby[s.mojKlub].zawodnicy.map((x) => [x, s.zawodnicy[x]?.kartki ?? 0]));
    const dec = sen ? decyzjaTrenera(s) : null;
    let r;
    try { r = dalejDzienZawodnika(s); } catch (e) { R.dodaj(`wyjątek dnia ${dni}: ${(e as Error).stack?.split("\n").slice(0, 4).join(" ← ")}`); break; }
    dni++;
    z = mojZawodnik(s);
    if (r.typ === "nowySezon") {
      sezony++;
      const w = s.szatnia?.wybory[s.mojKlub];
      if (s.karieraZawodnika!.druzyna === "seniorzy") { if (!w || w.sezon !== s.sezon) R.dodaj(`sezon ${s.sezon}: trener AI nie zarządził głosowania na kapitana`); else { L.wybory++; if (w.hierarchia.length && w.hierarchia[0] !== hierarchiaKapitanow(s, s.mojKlub)[0]) R.dodaj("wybory: zwycięzca głosowania nie nosi opaski"); } }
      wymuszono = false;
      // zapis i wczytanie: stan szatni przeżywa zapis
      const t = JSON.stringify(s); const w2 = przygotujZTekstu(t);
      if (JSON.stringify(w2.szatnia ?? null) !== JSON.stringify(s.szatnia ?? null)) R.dodaj("zapis/wczytanie zmienia stan szatni"); s = w2;
    }
    const mecze: MeczZawodnika[] = r.mecze ?? (r.mecz ? [r.mecz] : []);
    for (const m of mecze) {
      if (m.minuty > 0) { L.mecze++; L.minuty += m.minuty; }
      if (m.rola === "XI") L.xi++; else if (m.rola === "lawka") L.lawka++; else if (m.rola === "pozaKadra") L.poza++; else if (m.rola === "niedostepny") L.nied++;
      if ((m.rola === "lawka" || m.rola === "pozaKadra" || m.rola === "niedostepny") && m.minuty > 0) R.dodaj(`${m.data}: rola ${m.rola}, a minuty ${m.minuty}`);
      if ((m.rola === "XI" || m.rola === "zLawki") && m.minuty <= 0) R.dodaj(`${m.data}: rola ${m.rola} bez minut`);
      if (m.druzyna === "seniorzy" && m.rozgrywki === "Liga") {
        if (zaw0 > 0 && m.minuty > 0) R.dodaj(`${m.data}: zawieszony (pauza ${zaw0}) zagrał ${m.minuty} min`);
        if (zaw0 > 0) { L.pauzyNaturalne++; if (dec && dec.status !== "zawieszenie" && !nd0) R.dodaj(`${m.data}: decyzja trenera przy pauzie = ${dec.status}`); if (z.zawieszenie !== zaw0 - 1 && z.zawieszenie > zaw0 - 1 && (z.kartki ?? 0) % 4 !== 0) R.dodaj(`${m.data}: pauza nie zmalała po meczu (${zaw0} → ${z.zawieszenie})`); }
        if (nd0 && m.minuty > 0 && z.kontuzja === 0 && !s.niedostepni[id]) { /* niedostępny mógł się wyleczyć tego dnia — bez błędu */ }
      }
    }
    // pauzy za żółte w lidze (cała drużyna; RD PZPN: 4./8. — 1 mecz, 12./16. — 2; odstępstwo ZPN = brak pauz)
    if (mecze.some((m) => m.druzyna === "seniorzy") && !s.okres) {
      const bez = zestawienieKartek(s).bezPauz;
      for (const pid of s.kluby[s.mojKlub].zawodnicy) {
        const p = s.zawodnicy[pid]; const k0 = kartki0.get(pid); if (!p || k0 == null) continue;
        for (let n = k0 + 1; n <= (p.kartki ?? 0); n++) if (pauzaZaNapomnienie(n) > 0) { L.progi++; if (!bez && p.zawieszenie < 1 && mecze.length === 1) R.dodaj(`${r.data}: ${p.nazwisko} — ${n}. żółta, a brak pauzy (${p.zawieszenie})`); }
      }
    }
    if (!w0100(z.morale) || !w0100(z.relacja ?? 60)) R.dodaj(`dzień ${dni}: morale/zaufanie poza zakresem (${z.morale}/${z.relacja})`);
    // akcje gracza co kilka dni
    if (dni % 9 === 0 && s.karieraZawodnika!.druzyna === "seniorzy") {
      const [p0, ton] = PROSBY[(dni / 9) % PROSBY.length];
      const p: ProsbaZawodnika = p0 === "pozycja" ? { temat: "pozycja", poz: propozycjePozycji(z)[0] } : p0;
      const oc = ocenProsbe(s, id, p, ton);
      if (!(oc.szansa >= 0 && oc.szansa <= 1)) R.dodaj(`ocena prośby: szansa ${oc.szansa}`);
      const m0 = z.morale;
      const w = rozpatrzProsbe(s, id, p, ton);
      if (typeof w === "string") L.prosby.blokada = (L.prosby.blokada ?? 0) + 1;
      else {
        L.prosby[w.decyzja] = (L.prosby[w.decyzja] ?? 0) + 1;
        teksty("rozmowa", [w.odpowiedz, ...w.skutki], R.dodaj);
        if (w.decyzja === "odmowa" && z.morale > m0) R.dodaj("odmowa trenera podniosła morale");
        if (w.decyzja === "obietnica" && z.obietnica?.typ !== "minuty") R.dodaj("obietnica minut nie zapisana");
        if (p.temat === "rola" && p.rola === "karne" && w.decyzja === "zgoda" && s.wykonawcy?.karne !== id) R.dodaj("zgoda na karne, a wykonawcą jest ktoś inny");
        if (p.temat === "pozycja" && w.decyzja === "zgoda" && !z.naukaPozycji) R.dodaj("zgoda na przekwalifikowanie bez nauki pozycji");
        const again = rozpatrzProsbe(s, id, p, ton);
        if (typeof again !== "string") R.dodaj("druga rozmowa w tym samym tygodniu przeszła");
      }
      const kol = s.kluby[s.mojKlub].zawodnicy.find((x) => x !== id);
      if (kol) { const g = gestWobecKolegi(s, id, kol, (["rozmowa", "trening", "wyjscie"] as const)[dni % 3]); if (g.ok) { L.gesty++; teksty("gest", [g.tekst], R.dodaj); } }
      const odbl = cieszynkiZawodnika(s, id).filter((c) => c.odblokowana);
      const c = odbl[dni % odbl.length]; if (c && !wybierzCieszynke(s, id, c.id)) L.cieszynki++;
      const zabl = cieszynkiZawodnika(s, id).find((x) => !x.odblokowana); if (zabl && !wybierzCieszynke(s, id, zabl.id)) R.dodaj("wybrano zablokowaną cieszynkę");
      if (daneGps(s, id).kamizelka) L.gps++;
    }
    if (dni % 14 === 0) { try { inwarianty(s, `dzień ${dni}`, R.dodaj, s.karieraZawodnika!.druzyna === "seniorzy" ? id : undefined); } catch (e) { R.dodaj(`selektory szatni rzuciły (dzień ${dni}): ${(e as Error).stack?.split("\n").slice(0, 3).join(" ← ")}`); } }
    if (dni % 30 === 0) odcisk.push(JSON.stringify([s.sezon, s.kolejka, z.umiej.toFixed(4), z.morale, z.relacja, z.cieszynka, s.szatnia, s.kapitanowie?.[s.mojKlub], s.karieraZawodnika!.mecze.slice(0, 3), nastrojZawodnika(s, id)]));
  }
  if (opcje.sezony && sezony < opcje.sezony) R.dodaj(`rozegrano ${sezony}/${opcje.sezony} sezonów w ${dni} dniach`);
  const z = mojZawodnik(s);
  R.info.push(`${klub.nazwa} (${klub.liga}) · ${dni} dni, ${sezony} sez. · ${z.wiek} l., OVR ${z.umiej.toFixed(1)}, ${s.karieraZawodnika!.druzyna}`);
  R.info.push(`mecze: ${L.mecze} (${L.minuty} min) · XI ${L.xi}, ławka ${L.lawka}, poza kadrą ${L.poza}, niedostępny ${L.nied} · progi żółtych w drużynie: ${L.progi}, pauzy zawodnika: ${L.pauzyNaturalne} (wymuszone ${L.pauzyWymuszone})`);
  R.info.push(`rozmowy z trenerem: ${Object.entries(L.prosby).map(([k, v]) => `${k} ${v}`).join(", ") || "—"} · gesty ${L.gesty} · cieszynki ${L.cieszynki} · wybory kapitana ${L.wybory} · dni z kamizelką GPS ${L.gps}`);
  const st = statusKapitanski(s, id); const nas = nastrojZawodnika(s, id); const kk = s.karieraZawodnika!.druzyna === "seniorzy" ? kartkiZawodnika(s, id) : null;
  R.info.push(`koniec: ${st.nazwa ?? "bez opaski"} · pewność ${nas.pewnosc}, presja ${nas.presja}, morale ${nas.morale} · kartki ${kk?.zolte ?? "—"} · relacje: ${Object.keys(s.szatnia?.relacje ?? {}).length} par · ${((performance.now() - t0) / 1000).toFixed(0)} s`);
  if (!opcje.cichy) R.koniec(); else bledyRazem += R.bledy.length;
  return { odcisk, bledy: R.bledy };
}

/** Kariera menedżera: 1 sezon z asystentem AUTO; te same funkcje szatni. */
function karieraMenedzera(sciezka: string, poziom: number) {
  const R = nowyRaport(`kariera menedżera — ${sciezka}, poziom ${poziom + 1} (asystent AUTO)`); const t0 = performance.now();
  ustawZiarno(ZIARNO + 7);
  const s = nowaGra("Trener Szatni", SCIEZKI.find((x) => x.id === sciezka)!);
  const kid = s.ligi[Math.min(poziom, s.ligi.length - 1)].kluby[0]; rozpocznijKariere(s, kid);
  s.taktyka.auto = true;
  const sezon0 = s.sezon; let dni = 0; let prosby = 0, wybory = 0, zgody = 0;
  while (s.sezon === sezon0 && dni < 420) {
    if (s.koniecSezonu) { nowySezon(s); break; }
    const kartki0 = new Map(s.kluby[s.mojKlub].zawodnicy.map((x) => [x, s.zawodnicy[x]?.kartki ?? 0]));
    const k0 = s.kolejka;
    try { dalejDzien(s); } catch (e) { R.dodaj(`wyjątek dnia ${dni}: ${(e as Error).message}`); break; }
    dni++;
    if (s.kolejka !== k0 && !zestawienieKartek(s).bezPauz) {
      for (const pid of s.kluby[s.mojKlub].zawodnicy) { const p = s.zawodnicy[pid]; const a = kartki0.get(pid); if (!p || a == null) continue; for (let n = a + 1; n <= p.kartki; n++) if (pauzaZaNapomnienie(n) > 0 && p.zawieszenie < 1 && s.kolejka - k0 === 1) R.dodaj(`kol. ${s.kolejka}: ${p.nazwisko} ${n}. żółta bez pauzy`); }
    }
    if (dni % 10 === 0) {
      // „prośba zawodnika” u menedżera: rezerwowy prosi o minuty — gracz idzie za radą asystenta (ta sama ocena co trener AI)
      const rez = s.kluby[s.mojKlub].zawodnicy.find((x) => !s.taktyka.sklad.includes(x) && s.zawodnicy[x]?.kontuzja === 0 && !s.zawodnicy[x]?.obietnica);
      if (rez) {
        const p: ProsbaZawodnika = dni % 20 === 0 ? { temat: "minuty" } : { temat: "rola", rola: "wolne" };
        const oc = ocenProsbe(s, rez, p, "spokojnie");
        if (!oc.blokada) { const w = zastosujDecyzjeProsby(s, rez, p, "spokojnie", oc.zalecenie); prosby++; if (w.decyzja !== "odmowa") zgody++; teksty("prośba (menedżer)", [w.odpowiedz, ...w.skutki], R.dodaj); }
      }
      const a = s.kluby[s.mojKlub].zawodnicy[0], b = s.kluby[s.mojKlub].zawodnicy[1];
      if (a && b) gestWobecKolegi(s, a, b, "rozmowa");
    }
    if (dni === 60) { const w = wyboryKapitana(s, s.mojKlub, "gracz"); wybory++; if (w.hierarchia[0] !== hierarchiaKapitanow(s, s.mojKlub)[0]) R.dodaj("menedżer: zwycięzca głosowania bez opaski"); if (w.glosy.reduce((x, g) => x + g.glosy, 0) !== s.kluby[s.mojKlub].zawodnicy.length) R.dodaj("menedżer: liczba głosów ≠ liczba zawodników"); }
    if (dni % 21 === 0) { try { inwarianty(s, `menedżer, dzień ${dni}`, R.dodaj); } catch (e) { R.dodaj(`selektory szatni (menedżer) rzuciły: ${(e as Error).stack?.split("\n").slice(0, 3).join(" ← ")}`); } }
  }
  if (s.sezon === sezon0) R.dodaj(`sezon menedżera nie zakończył się w ${dni} dniach`);
  else if (!s.szatnia?.wybory[s.mojKlub] || (s.szatnia.wybory[s.mojKlub].sezon !== s.sezon && s.szatnia.kapitanRecznie[s.mojKlub] == null)) R.dodaj("menedżer (AUTO): brak głosowania na nowy sezon");
  if (!s.taktyka.asystent) R.dodaj("menedżer: asystent AUTO nie ustalał składu");
  R.info.push(`${s.kluby[kid].nazwa} · ${dni} dni · prośby ${prosby} (zgody ${zgody}), wybory ${wybory}, pary relacji ${Object.keys(s.szatnia?.relacje ?? {}).length} · ${((performance.now() - t0) / 1000).toFixed(0)} s`);
  R.koniec();
}

/** Parytet: ten sam świat, ten sam klub w obu trybach → identyczne wyniki funkcji szatni dla tych samych zawodników. */
function parytet(sciezka: string) {
  const R = nowyRaport(`parytet trybów — ${sciezka}`);
  ustawZiarno(9090); const m = nowaGra("Trener Parytetu", SCIEZKI.find((x) => x.id === sciezka)!);
  ustawZiarno(9090); let z = swiatDlaKreatora(sciezka);
  const kl = klubyStartowe(z, "amator")[0];
  z = stworzKariereZawodnika(z, { imie: "Piotr", nazwisko: "Parytetowy", dataUr: "01.03.2006", pozS: "SP", noga: "lewa", wzrost: 180, start: "amator", klubId: kl.klubId });
  rozpocznijKariere(m, kl.klubId); m.taktyka.auto = true;
  const wsp = m.kluby[kl.klubId].zawodnicy.filter((id) => z.kluby[kl.klubId].zawodnicy.includes(id)).slice(0, 8);
  if (wsp.length < 5) { R.dodaj(`za mało wspólnych zawodników (${wsp.length})`); return R.koniec(); }
  const r6 = (x: unknown) => JSON.stringify(x, (_k, v) => (typeof v === "number" ? Math.round(v * 1e6) / 1e6 : v));
  let par = 0;
  for (const a of wsp) for (const b of wsp) if (a < b) { par++; if (relacja(m, a, b) !== relacja(z, a, b)) R.dodaj(`relacja ${a}–${b} różna w trybach`); }
  for (const id of wsp) {
    // identyczny stan zawodnika (morale, forma) → identyczne wyniki
    const zm = m.zawodnicy[id], zz = z.zawodnicy[id];
    zz.morale = zm.morale; zz.forma = zm.forma; zz.kondycja = zm.kondycja; zz.relacja = zm.relacja;
    if (r6(cieszynkiZawodnika(m, id)) !== r6(cieszynkiZawodnika(z, id))) R.dodaj(`cieszynki ${id} różne`);
    const pm = ocenProsbe(m, id, { temat: "rola", rola: "lider" }, "stanowczo"), pz = ocenProsbe(z, id, { temat: "rola", rola: "lider" }, "stanowczo");
    if (r6(pm.zalecenie) !== r6(pz.zalecenie)) R.dodaj(`ocena prośby ${id} różna (${pm.zalecenie} / ${pz.zalecenie})`);
    const nm = nastrojZawodnika(m, id), nz = nastrojZawodnika(z, id);
    if (Math.abs(nm.pewnosc - nz.pewnosc) > 6 || Math.abs(nm.presja - nz.presja) > 12) R.dodaj(`nastrój ${id} zbyt różny (${nm.pewnosc}/${nm.presja} wobec ${nz.pewnosc}/${nz.presja})`);
    const pp: ProsbaZawodnika = { temat: "pozycja", poz: propozycjePozycji(zm)[0] };
    const wm = zastosujDecyzjeProsby(m, id, pp, "spokojnie", "odmowa"), wz = zastosujDecyzjeProsby(z, id, pp, "spokojnie", "odmowa");
    if (r6(wm.zmiany) !== r6(wz.zmiany) || m.zawodnicy[id].morale !== z.zawodnicy[id].morale) R.dodaj(`skutki rozmowy ${id} różne w trybach`);
  }
  // ta sama decyzja składu: oba tryby po przygotowaniu kolejki tym samym asystentem
  for (const id of wsp.slice(0, 3)) { const dm = decyzjaSkladu(m, id), dz = decyzjaSkladu(z, id); if (dm.minuty.rola !== dz.minuty.rola) R.dodaj(`minuty ${id}: ${dm.minuty.rola} / ${dz.minuty.rola}`); }
  if (daneGps(m, wsp[0]).poziom !== daneGps(z, wsp[0]).poziom) R.dodaj("monitoring GPS różny w trybach");
  // ten sam wybór kapitana (głosowanie) na tym samym stanie — bez nowego zawodnika gracza w kadrze trybu KZ wynik może się różnić,
  // więc sprawdzamy własności: 3 różne osoby, s.kapitan = zwycięzca
  for (const s of [m, z]) { const w = wyboryKapitana(s, kl.klubId, "trener"); if (new Set(w.hierarchia).size !== w.hierarchia.length || s.kapitan !== w.hierarchia[0]) R.dodaj("wybory kapitana — hierarchia niepoprawna"); }
  R.info.push(`${kl.nazwa}: ${wsp.length} wspólnych zawodników, ${par} par relacji — identyczne funkcje szatni w obu trybach`);
  R.koniec();
}

/** GPS: klub szczebla centralnego (monitoring „GPS, pulsometry…”) — zawodnicy trenują w kamizelkach, dane z obciążeń. */
function kamizelkaGps() {
  const R = nowyRaport("kamizelka GPS — Ekstraklasa (kariera menedżera, te same dane co zawodnik)");
  ustawZiarno(ZIARNO + 11);
  const s = nowaGra("Trener GPS", SCIEZKI.find((x) => x.id === "krakow-i")!);
  rozpocznijKariere(s, s.ligi[0].kluby[0]); s.taktyka.auto = true;
  let dni = 0, z = 0;
  for (; dni < 40; dni++) { dalejDzien(s); for (const id of s.kluby[s.mojKlub].zawodnicy.slice(0, 5)) { const g = daneGps(s, id); if (g.kamizelka && (g.dzien?.dystansKm ?? 0) > 0) { z++; if (!((g.dzien!.dystansKm ?? 0) < 16 && (g.dzien!.vmax ?? 0) > 20 && (g.dzien!.vmax ?? 0) < 37)) R.dodaj(`GPS poza realiami: ${JSON.stringify(g.dzien)}`); teksty("GPS", g.wpisy, R.dodaj); } } }
  if (!daneGps(s, s.kluby[s.mojKlub].zawodnicy[0]).kamizelka) R.dodaj("Ekstraklasa bez kamizelki GPS");
  if (!z) R.dodaj("brak danych GPS z treningów");
  R.info.push(`${s.kluby[s.mojKlub].nazwa}: ${dni} dni, ${z} odczytów kamizelki`);
  R.koniec();
}

// tryb podprocesu: odcisk przebiegu (determinizm sprawdzany w dwóch osobnych procesach — bez wspólnych pamięci podręcznych)
if (argv.includes("--odcisk")) {
  const x = karieraZawodnika("det", "lubelskie-lublin-i", "amator", "najwyzszy", "NAP", "09.09.2005", { dni: 150, ziarno: 777, cichy: true });
  process.stdout.write("ODCISK " + JSON.stringify(x.odcisk) + "\n");
  process.exit(0);
}
console.log(`Tester łatki 2.0.1 (szatnia i trener): ${SEZONY} sez. kariery zawodnika, ziarno ${ZIARNO}`);
parytet("krakow-i");
kamizelkaGps();
karieraZawodnika("kariera zawodnika — amator klasy A (Lubelskie), seniorzy", "lubelskie-lublin-i", "amator", "najwyzszy", "NAP", "09.09.2005", { sezony: SEZONY, ziarno: ZIARNO });
if (!SZYBKO) karieraZawodnika("kariera zawodnika — akademia U-19 (Małopolska)", "krakow-i", "akademiaU19", "najwyzszy", "SO", "02.11.2008", { sezony: SEZONY, ziarno: ZIARNO + 1 });
karieraMenedzera("krakow-i", 6);
// determinizm: dwa osobne procesy z tym samym ziarnem
{
  const R = nowyRaport("determinizm — ten sam start i ziarno → ten sam przebieg (150 dni, dwa procesy)");
  const uruchom = () => { const o = execFileSync(process.execPath, [...process.execArgv, __filename, "--odcisk"], { encoding: "utf8", maxBuffer: 64 << 20 }); const l = o.split("\n").find((x) => x.startsWith("ODCISK ")); return l ? (JSON.parse(l.slice(7)) as string[]) : []; };
  const x = uruchom(), y = uruchom();
  if (x.length < 4) R.dodaj(`za krótki odcisk przebiegu (${x.length})`);
  x.forEach((o, i) => { if (o !== y[i] && R.bledy.length < 3) { let j = 0; while (j < o.length && o[j] === y[i]?.[j]) j++; R.dodaj(`rozjazd w punkcie ${i}: …${o.slice(Math.max(0, j - 60), j + 60)} ≠ …${(y[i] ?? "").slice(Math.max(0, j - 60), j + 60)}`); } });
  R.info.push(`${x.length} punktów kontrolnych, zgodne: ${x.length > 0 && x.every((o, i) => o === y[i])}`);
  R.koniec();
}
console.log(`\n${bledyRazem ? `✗ błędów: ${bledyRazem}` : "✓ bez błędów"}`);
process.exit(bledyRazem ? 1 : 0);
