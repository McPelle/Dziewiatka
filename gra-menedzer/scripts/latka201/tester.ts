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
  relacja, decyzjaSkladu, propozycjePozycji, pauzaZaNapomnienie, kartkiZawodnika, daneGps, statusKapitanski, dniDoRozmowy, osobowoscTrenera, type ProsbaZawodnika, type TonProsby,
} from "../../src/engine/szatnia";
import { hierarchiaKapitanow, ocenaKapitanska, rankingKapitanski } from "../../src/engine/kapitanowie";
import { ocenaNaMecz } from "../../src/engine/mecz";
import { OCENA_SFG } from "../../src/engine/szatnia/sfg";
import { zestawienieKartek } from "../../src/engine/statystykiLigowe/kartki";
import { nowaGra } from "../../src/engine/swiat";
import { dnaOsoby } from "../../src/engine/dna";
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

// Prośby w realnym tempie: każdy temat najwyżej raz na 4–6 tygodni (28–42 dni), ton rotuje (spokojnie / stanowczo / ultimatum
// w proporcji 3:2:1), prośba bez sensu (blokada — np. o minuty, gdy gra w XI) nie jest składana — temat wraca za tydzień;
// zawodnik prosi, gdy sam uważa, że ma argumenty (chce), a co 8. raz bez nich — żeby sprawdzić odmowy.
type TematTestu = ProsbaZawodnika | "pozycja";
const TEMATY: TematTestu[] = [{ temat: "minuty" }, { temat: "rola", rola: "karne" }, "pozycja", { temat: "rola", rola: "kapitan" }, { temat: "rola", rola: "rozne" }, { temat: "rola", rola: "lider" }, { temat: "rola", rola: "wolne" }];
const ODSTEP = (i: number) => 28 + ((i * 5) % 15);
const TONY: TonProsby[] = ["spokojnie", "stanowczo", "spokojnie", "ultimatum", "spokojnie", "stanowczo"];
/** Niezależna od modelu ocena, czy prośba jest uzasadniona („tak”), wyraźnie nieuzasadniona („nie”), czy sporna („?”). */
function uzasadnienie(s: StanGry, zid: string, p: ProsbaZawodnika): "tak" | "nie" | "?" {
  const z = s.zawodnicy[zid];
  if (p.temat === "minuty") {
    const xi = s.taktyka.sklad.map((x) => s.zawodnicy[x]).filter((y) => y && y.poz === z.poz).map(ocenaNaMecz);
    const slaby = xi.length ? Math.min(...xi) : 0; const o = ocenaNaMecz(z);
    const luka = s.kluby[s.mojKlub].zawodnicy.some((x) => { const y = s.zawodnicy[x]; return y && y.id !== zid && y.poz === z.poz && (y.kontuzja > 0 || y.zawieszenie > 0) && ocenaNaMecz(y) >= o; });
    if (o >= slaby - 1 || (z.forma >= 2 && o >= slaby - 4) || luka) return "tak";
    return o < slaby - 5 && z.forma < 1 ? "nie" : "?";
  }
  if (p.temat === "rola" && (p.rola === "karne" || p.rola === "wolne" || p.rola === "rozne")) {
    const f = OCENA_SFG[p.rola]; const ob = s.wykonawcy?.[p.rola]; const fo = ob && s.zawodnicy[ob] ? f(s.zawodnicy[ob]) : 0;
    return f(z) >= fo + 3 ? "tak" : f(z) <= fo - 5 ? "nie" : "?";
  }
  if (p.temat === "rola" && p.rola === "kapitan") {
    const h = hierarchiaKapitanow(s, s.mojKlub); const kap = h[0] ? ocenaKapitanska(s, s.zawodnicy[h[0]], s.mojKlub).wynik : 0; const mo = ocenaKapitanska(s, z, s.mojKlub).wynik;
    return mo >= kap - 2 && z.wiek >= 23 ? "tak" : mo < kap - 10 || z.wiek < 21 ? "nie" : "?";
  }
  if (p.temat === "rola" && p.rola === "lider") { const rk = rankingKapitanski(s, s.mojKlub).indexOf(zid) + 1; return z.wiek >= 24 && rk > 0 && rk <= 5 ? "tak" : z.wiek <= 20 || rk === 0 || rk > 10 ? "nie" : "?"; }
  return "?";
}
/** Czy zawodnik sam z siebie poprosiłby o to teraz (samoocena trochę optymistyczna); co 8. raz prosi „na bezczelnego”. */
function chce(s: StanGry, zid: string, p: ProsbaZawodnika): boolean {
  const z = s.zawodnicy[zid];
  if (p.temat === "minuty") {
    const xi = s.taktyka.sklad.map((x) => s.zawodnicy[x]).filter((y) => y && y.poz === z.poz).map(ocenaNaMecz);
    return !xi.length || ocenaNaMecz(z) >= Math.min(...xi) - 4 || z.forma >= 1;
  }
  if (p.temat === "pozycja") return true;
  if (p.rola === "karne" || p.rola === "wolne" || p.rola === "rozne") { const f = OCENA_SFG[p.rola]; const ob = s.wykonawcy?.[p.rola]; return !ob || !s.zawodnicy[ob] || f(z) >= f(s.zawodnicy[ob]) - 1; }
  const rk = rankingKapitanski(s, s.mojKlub).indexOf(zid) + 1;
  if (p.rola === "kapitan") return z.wiek >= 23 && rk > 0 && rk <= 3;
  return z.wiek >= 22 && rk > 0 && rk <= 6;
}
type Licznik = { n: number; ok: number; sz: number; sz2?: number }; // sz2 — suma kwadratów szans (rozrzut modelu w próbie)
const MORALE_WSZYSTKIE: number[] = [];
const STAT = { klasa: {} as Record<string, Licznik>, ton: {} as Record<string, Licznik>, ogolem: { n: 0, ok: 0, sz: 0 } as Licznik, blokady: 0, niechetne: 0 };
const dolicz = (l: Licznik, ok: boolean, sz: number) => { l.n++; l.sz += sz; l.sz2 = (l.sz2 ?? 0) + sz * sz; if (ok) l.ok++; };
const proc = (l?: Licznik) => (l && l.n ? `${Math.round((100 * l.ok) / l.n)}% z ${l.n} (model ${Math.round((100 * l.sz) / l.n)}%)` : "—");
const mediana = (a: number[]) => { const b = [...a].sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : NaN; };
const kwantyl = (a: number[], q: number) => { const b = [...a].sort((x, y) => x - y); return b.length ? b[Math.min(b.length - 1, Math.floor(b.length * q))] : NaN; };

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
  const ostatnio: number[] = [], proby: number[] = [], smialo: number[] = [], morale: number[] = [];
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
      if (JSON.stringify(w2.szatnia ?? null) !== JSON.stringify(s.szatnia ?? null)) R.dodaj("zapis/wczytanie zmienia stan szatni"); s = w2; z = mojZawodnik(s); // po wczytaniu — nowy obiekt zawodnika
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
    // rozmowy z trenerem w realnym tempie (każdy temat raz na 4–6 tygodni)
    if (s.karieraZawodnika!.druzyna === "seniorzy") {
      morale.push(z.morale);
      if (dniDoRozmowy(s, id) === 0) for (let i = 0; i < TEMATY.length; i++) {
        if (dni - (ostatnio[i] ?? -ODSTEP(i) + 7 + i * 4) < ODSTEP(i)) continue;
        const t0p = TEMATY[i];
        const p: ProsbaZawodnika = t0p === "pozycja" ? { temat: "pozycja", poz: propozycjePozycji(z)[0] } : t0p;
        if (p.temat === "pozycja" && !p.poz) continue;
        if (!chce(s, id, p) && (smialo[i] = (smialo[i] ?? 0) + 1) % 8 !== 0) { ostatnio[i] = dni; STAT.niechetne++; continue; } // nie chciał — wraca do tematu za 4–6 tygodni
        const ton = TONY[(proby[i] = (proby[i] ?? -1) + 1) % TONY.length];
        const oc = ocenProsbe(s, id, p, ton);
        if (!(oc.szansa >= 0 && oc.szansa <= 1)) R.dodaj(`ocena prośby: szansa ${oc.szansa}`);
        if (oc.blokada) { ostatnio[i] = dni - ODSTEP(i) + 7; STAT.blokady++; L.prosby.blokada = (L.prosby.blokada ?? 0) + 1; continue; }
        const kl = uzasadnienie(s, id, p);
        const m0 = z.morale;
        const w = rozpatrzProsbe(s, id, p, ton);
        ostatnio[i] = dni;
        if (typeof w === "string") { R.dodaj(`prośba bez blokady w ocenie odrzucona: ${w}`); break; }
        const ok = w.decyzja !== "odmowa";
        L.prosby[w.decyzja] = (L.prosby[w.decyzja] ?? 0) + 1;
        dolicz(STAT.ogolem, ok, oc.szansa); dolicz((STAT.klasa[kl] ??= { n: 0, ok: 0, sz: 0 }), ok, oc.szansa); dolicz((STAT.ton[ton] ??= { n: 0, ok: 0, sz: 0 }), ok, oc.szansa);
        teksty("rozmowa", [w.odpowiedz, ...w.skutki], R.dodaj);
        if (w.decyzja === "odmowa" && z.morale > m0) R.dodaj("odmowa trenera podniosła morale");
        if (w.decyzja === "obietnica" && z.obietnica?.typ !== "minuty") R.dodaj("obietnica minut nie zapisana");
        if (p.temat === "rola" && p.rola === "karne" && w.decyzja === "zgoda" && s.wykonawcy?.karne !== id) R.dodaj("zgoda na karne, a wykonawcą jest ktoś inny");
        if (p.temat === "pozycja" && w.decyzja === "zgoda" && !z.naukaPozycji) R.dodaj(`zgoda na przekwalifikowanie bez nauki pozycji (${p.poz}; skutki: ${w.skutki.join(" | ")}; klub ${z.klubId} vs ${s.mojKlub}; poz ${z.poz}${(z.pozycjeDodatkowe ?? []).join(",")})`);
        const again = rozpatrzProsbe(s, id, p, ton);
        if (typeof again !== "string") R.dodaj("druga rozmowa w tym samym tygodniu przeszła");
        break;
      }
    }
    // gesty, cieszynki, GPS co kilka dni
    if (dni % 9 === 0 && s.karieraZawodnika!.druzyna === "seniorzy") {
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
  if (morale.length >= 60) {
    const med = mediana(morale), p10 = kwantyl(morale, 0.1), p90 = kwantyl(morale, 0.9), sat = morale.filter((x) => x >= 98).length / morale.length;
    R.info.push(`morale zawodnika (dni w seniorach: ${morale.length}): mediana ${med.toFixed(0)}, p10 ${p10.toFixed(0)}, p90 ${p90.toFixed(0)}, min ${Math.min(...morale).toFixed(0)}, max ${Math.max(...morale).toFixed(0)}, dni ≥ 98: ${Math.round(sat * 100)}%`);
    if (!opcje.cichy) {
      // jedna kariera to jedno losowanie losów (ziarno) — tu tylko szerokie granice; właściwy zakres 55–75 sprawdza bilans
      // na wszystkich karierach razem (MORALE_WSZYSTKIE)
      MORALE_WSZYSTKIE.push(...morale);
      // 2.1.11: styl gry i rytuał działają w silnikach meczu (tozsamosc/rdzen: wplywStylu, mnoznikFauliRywala, bonusOpanowaniaRytualu) — po ich wyłączeniu przebieg jest bajt w bajt jak w 2.1.10, a z nimi to samo ziarno daje mediany 73–81 (chaos przebiegu, bez trendu: MAPA.md „Naprawy”); granica pojedynczej kariery 82
      // 2.2.0: ta sama kariera na 5 ziarnach — 2.1.27: 74, 76, 80, 80, 83 (średnio 78,6); 2.2.0: 72, 79, 81, 81, 85 (średnio 79,6). Średnia bez
      // zmiany, pojedynczy przebieg rozrzuca się o ±4 (odch. st.), więc granica jednej kariery = 80 + 2·4 = 88. Trend łapią: mediana wszystkich
      // karier razem (≤ 82), dni ≥ 98 (≤ 5%) i p10.
      if (med < 50 || med > 88) R.dodaj(`mediana morale ${med.toFixed(0)} poza 50–88`);
      if (med - p10 < 4) R.dodaj(`morale bez realnych spadków (p10 ${p10.toFixed(0)} przy medianie ${med.toFixed(0)})`);
      if (sat > 0.05) R.dodaj(`morale nasycone: ${Math.round(sat * 100)}% dni ≥ 98`);
    }
  }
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
  const sezon0 = s.sezon; let dni = 0; let prosby = 0, wybory = 0, zgody = 0; const moraleKadry: number[] = [], moraleAI: number[] = [];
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
    if (dni % 7 === 0) {
      for (const id of s.kluby[s.mojKlub].zawodnicy) { const z = s.zawodnicy[id]; if (z) moraleKadry.push(z.morale); }
      const liga = s.ligi.find((l) => l.kluby.includes(s.mojKlub));
      for (const k of liga?.kluby ?? []) if (k !== s.mojKlub) for (const id of s.kluby[k]?.zawodnicy ?? []) { const z = s.zawodnicy[id]; if (z) moraleAI.push(z.morale); }
    }
    if (dni % 21 === 0) { try { inwarianty(s, `menedżer, dzień ${dni}`, R.dodaj); } catch (e) { R.dodaj(`selektory szatni (menedżer) rzuciły: ${(e as Error).stack?.split("\n").slice(0, 3).join(" ← ")}`); } }
  }
  if (s.sezon === sezon0) R.dodaj(`sezon menedżera nie zakończył się w ${dni} dniach`);
  else if (!s.szatnia?.wybory[s.mojKlub] || (s.szatnia.wybory[s.mojKlub].sezon !== s.sezon && s.szatnia.kapitanRecznie[s.mojKlub] == null)) R.dodaj("menedżer (AUTO): brak głosowania na nowy sezon");
  if (!s.taktyka.asystent) R.dodaj("menedżer: asystent AUTO nie ustalał składu");
  { const med = mediana(moraleKadry); R.info.push(`morale kadry (co tydzień): mediana ${med.toFixed(0)}, p10 ${kwantyl(moraleKadry, 0.1).toFixed(0)}, p90 ${kwantyl(moraleKadry, 0.9).toFixed(0)}, ≥ 98: ${Math.round((100 * moraleKadry.filter((x) => x >= 98).length) / Math.max(1, moraleKadry.length))}%`); /* 2.1.11: jak w karierze zawodnika — styl i rytuał w silniku meczu przesuwają przebieg jednego ziarna; granica 82 */ if (med < 55 || med > 82) R.dodaj(`mediana morale kadry ${med.toFixed(0)} poza 55–82`); const ai = mediana(moraleAI); R.info.push(`morale klubów AI w tej lidze: mediana ${ai.toFixed(0)} (równowaga: kadra gracza bez darmowej przewagi)`); if (Math.abs(med - ai) > 8) R.dodaj(`morale kadry gracza (${med.toFixed(0)}) odbiega od klubów AI (${ai.toFixed(0)}) o więcej niż 8`); }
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
    z.trener = m.trener; // ten sam trener (osobowość trenera wpływa na ocenę prośby) — porównujemy silnik, nie dwóch różnych trenerów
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

/** Bilans rozmów z obu karier zawodnika: realna proporcja zgód, uzasadnione częściej przyjmowane niż nieuzasadnione. */
function bilansRozmow() {
  const R = nowyRaport("bilans rozmów z trenerem AI (wszystkie kariery zawodnika)");
  const o = STAT.ogolem, tak = STAT.klasa.tak, nie = STAT.klasa.nie;
  R.info.push(`zgoda lub obietnica: ${proc(o)} · uzasadnione ${proc(tak)} · sporne ${proc(STAT.klasa["?"])} · nieuzasadnione ${proc(nie)} · niezłożone: bez sensu ${STAT.blokady}, bez motywacji ${STAT.niechetne}`);
  R.info.push(`wg tonu: ${Object.entries(STAT.ton).map(([k, v]) => `${k} ${proc(v)}`).join(" · ")}`);
  // oceny na oczekiwanej szansie modelu (średnia szansa zgody w złożonych prośbach) — w 2 sezonach jest ich kilkadziesiąt,
  // więc sam wynik losowania jest zbyt szumny; faktyczne decyzje raportujemy obok i sprawdzamy szeroko
  const sz = (l?: Licznik) => (l && l.n ? l.sz / l.n : NaN), r = (l?: Licznik) => (l && l.n ? l.ok / l.n : NaN);
  // próba: wszystkie kariery zawodnika z tego uruchomienia (3 kariery × SEZONY sezonów, różne ziarna i drogi);
  // cel 35–55% — sprawdzany na średniej modelu i wyników (model sam bywa przesunięty składem próśb), z marginesem błędu próby
  // Błąd próby (łatka 2.0.2). Miara „średnio model i wynik” ma w jednym uruchomieniu realny rozrzut: wynik to losowanie
  // dwumianowe (n prób, p ≈ szansa modelu), a sama średnia modelu zależy od tego, z jakimi prośbami zawodnik przyszedł
  // (przebieg kariery to jeden los świata). SE(średnio) = ½·√(p(1−p)/n + s²/n), s — odchylenie szans modelu w próbie.
  // Pomiar (DIAG, 17 uruchomień: wydana 2.0.1 na ziarnach 2026–2033 i 2.0.2 na 2026–2033): SE ≈ 0,04 dla wszystkich próśb
  // (n ≈ 45) i 0,07–0,15 dla klasy „uzasadnione” (n = 3–16). Stare progi bez marginesu (0,55 dla „uzasadnionych”, ±0,02
  // dla bilansu) dawały fałszywe alarmy także na wydanej 2.0.1: ziarno 2033 — uzasadnione 48% (n = 7), a na 2.0.2 ziarna
  // 2027/2031 (47%/48% przy n = 16/7) i 2026 (bilans 32%) — przy średniej klasy „uzasadnione” 65–67% w obu wersjach
  // (P(fałszywy alarm) ≈ 1/4 na ziarno). Teraz: cel ten sam, sprawdzany jednostronnie na 95% (±1,64·SE), plus twarde granice
  // poniżej najgorszego wyniku poprawnego modelu w tych 17 uruchomieniach (wyłapują rozjechany model niezależnie od próby).
  const Z95 = 1.64;
  const se = (l?: Licznik) => { if (!l || !l.n) return NaN; const p = l.sz / l.n; const s2 = Math.max(0, ((l.sz2 ?? l.sz * p) - l.n * p * p) / Math.max(1, l.n - 1)); return 0.5 * Math.sqrt((p * (1 - p)) / l.n + s2 / l.n); };
  const pr = (x: number) => Math.round(100 * x);
  if (o.n < (SZYBKO ? 10 : 40)) R.dodaj(`za mało rozmów (${o.n})`);
  else {
    const razem = (sz(o) + r(o)) / 2, m = Z95 * se(o);
    R.info.push(`średnio model i wynik: ${pr(razem)}% ± ${pr(m)} (95% jednostronnie, n ${o.n})`);
    if (razem + m < 0.35 || razem - m > 0.55 || razem < 0.3 || razem > 0.6) R.dodaj(`zgody + obietnice (średnio model i wynik) ${pr(razem)}% ± ${pr(m)} poza 35–55%`);
    if (sz(o) < 0.28 || sz(o) > 0.6) R.dodaj(`model: zgody + obietnice ${Math.round(100 * sz(o))}% poza 28–60%`);
    if (r(o) < 0.25 || r(o) > 0.65) R.dodaj(`faktycznie: zgody + obietnice ${Math.round(100 * r(o))}% poza 25–65%`);
  }
  if (MORALE_WSZYSTKIE.length >= 200) {
    const med = mediana(MORALE_WSZYSTKIE), p10 = kwantyl(MORALE_WSZYSTKIE, 0.1);
    R.info.push(`morale zawodników (wszystkie kariery, ${MORALE_WSZYSTKIE.length} dni): mediana ${med.toFixed(0)}, p10 ${p10.toFixed(0)}, p90 ${kwantyl(MORALE_WSZYSTKIE, 0.9).toFixed(0)}`);
    // 2.0.3: trening 1:1 odrabiany przed meczem (rownowaga) — zawodnik częściej wychodzi w XI (ten sam skład co koledzy
    // o tej samej kondycji), więc mediana morale startera rośnie o 1–2 pkt; górna granica 78 (pojedyncza kariera: 50–80).
    // 2.1.10: charakter z kreatora (engine/tozsamosc — lider trzyma szatnię razem, relacje i kapitan) dokłada ~1 pkt mediany
    // (79 przy tych samych ziarnach) — granica 80 = granica pojedynczej kariery; przyklejanie do 100 łapie osobna kontrola (dni ≥ 98).
    // 2.1.12: klub zawodnika uzupełnia kadrę jak klub AI (wcześniej po transferze bywało 1–12 zawodników) — mediana ~80,5;
    // granica 82 = mediana kadry menedżera (81, ten sam silnik); przyklejanie do 100 dalej łapie kontrola dni ≥ 98.
    if (med < 55 || med > 82) R.dodaj(`mediana morale (wszystkie kariery) ${med.toFixed(0)} poza 55–82`);
    // 2.1.11: rozrzut (mediana − p10) jednego zestawu ziaren waha się po zmianach silnika meczu 5–16 pkt; próg 5 (pojedyncza kariera: 4)
    if (med - p10 < 5) R.dodaj(`morale bez realnych spadków (p10 ${p10.toFixed(0)} przy medianie ${med.toFixed(0)})`);
  }
  // klasy mają po kilka–kilkanaście próśb — ocena na średniej modelu i wyniku (jak wyżej) z marginesem błędu próby (Z95·SE);
  // twarde granice (uzasadnione ≥ 40%, nieuzasadnione ≤ 30%, różnica ≥ 25 pp.) poniżej/powyżej wszystkich 17 pomiarów
  // poprawnego modelu (uzasadnione 47–90%, nieuzasadnione 3–15%, różnica ≥ 37 pp.)
  const sr = (l?: Licznik) => (sz(l) + r(l)) / 2;
  if (tak && tak.n >= 3) { const m = Z95 * se(tak); if (sr(tak) + m < 0.55 || sr(tak) < 0.4) R.dodaj(`uzasadnione prośby: tylko ${pr(sr(tak))}% ± ${pr(m)} (model ${pr(sz(tak))}%, wynik ${pr(r(tak))}%, n ${tak.n})`); }
  if (nie && nie.n >= 3) { const m = Z95 * se(nie); if (sr(nie) - m > 0.2 || sr(nie) > 0.3) R.dodaj(`nieuzasadnione prośby: aż ${pr(sr(nie))}% ± ${pr(m)} (model ${pr(sz(nie))}%, wynik ${pr(r(nie))}%, n ${nie.n})`); }
  if (tak && nie && tak.n >= 3 && nie.n >= 3) { const d = sr(tak) - sr(nie), m = Z95 * Math.hypot(se(tak), se(nie)); if (d + m < 0.35 || d < 0.25) R.dodaj(`trener słabo odróżnia prośby uzasadnione od nieuzasadnionych (${pr(d)} pp. ± ${pr(m)})`); }
  R.koniec();
}

/** Model prośby: ten sam stan, zmienia się jedna rzecz — zaufanie, ton, osobowość trenera. */
function modelProsby() {
  const R = nowyRaport("model prośby — zaufanie, ton i osobowość trenera");
  ustawZiarno(ZIARNO + 3);
  const s = nowaGra("Trener Modelu", SCIEZKI.find((x) => x.id === "krakow-i")!);
  rozpocznijKariere(s, s.ligi[3].kluby[0]); s.taktyka.auto = true;
  const kadra = s.kluby[s.mojKlub].zawodnicy.map((x) => s.zawodnicy[x]).filter((z) => z && z.poz !== "BR");
  const ranking = rankingKapitanski(s, s.mojKlub);
  const weteran = kadra.filter((z) => z.wiek >= 24).sort((a, b) => ranking.indexOf(a.id) - ranking.indexOf(b.id))[0];
  const mlody = [...kadra].sort((a, b) => a.wiek - b.wiek || ranking.indexOf(b.id) - ranking.indexOf(a.id))[0];
  const IMIONA = ["Jan", "Piotr", "Marek", "Tomasz", "Adam", "Paweł", "Michał", "Krzysztof", "Robert", "Dariusz"], NAZW = ["Nowak", "Kowalski", "Wójcik", "Zieliński", "Lewandowski", "Mazur", "Krawczyk", "Kaczmarek", "Dudek", "Sikora"];
  // charakter trenera wynika z DNA osoby (od 23.12), nie z nazwiska — inny trener = inne nazwisko ORAZ inne DNA
  const ustawTrenera = (n: string) => { s.trener = n; s.trenerDna = dnaOsoby("trener", `model:${n}`); };
  const trenerzy = IMIONA.flatMap((i) => NAZW.map((n) => `${i} ${n}`)).map((n) => { ustawTrenera(n); return { n, o: osobowoscTrenera(s) }; });
  const otw = [...trenerzy].sort((a, b) => b.o.otwartosc - a.o.otwartosc), neutr = trenerzy.find((x) => Math.abs(x.o.ton) < 0.05 && Math.abs(x.o.otwartosc) < 0.2) ?? trenerzy[0];
  const sz = (zid: string, p: ProsbaZawodnika, ton: TonProsby, trener: string, rel?: number) => { ustawTrenera(trener); const z = s.zawodnicy[zid]; const r0 = z.relacja; if (rel != null) z.relacja = rel; const x = ocenProsbe(s, zid, p, ton).szansa; z.relacja = r0; return x; };
  const lider: ProsbaZawodnika = { temat: "rola", rola: "lider" };
  if (!weteran || !mlody) { R.dodaj("brak weterana albo młodego w kadrze"); return R.koniec(); }
  const a = sz(weteran.id, lider, "spokojnie", neutr.n, 40), b = sz(weteran.id, lider, "spokojnie", neutr.n, 80);
  if (!(b > a)) R.dodaj(`wyższe zaufanie nie podnosi szansy (${a} → ${b})`);
  const c = sz(weteran.id, lider, "spokojnie", otw[otw.length - 1].n, 60), d = sz(weteran.id, lider, "spokojnie", otw[0].n, 60);
  if (!(d > c) || otw[0].o.otwartosc - otw[otw.length - 1].o.otwartosc < 0.5) R.dodaj(`osobowość trenera bez wpływu (${c} / ${d})`);
  const e = sz(weteran.id, lider, "spokojnie", neutr.n, 60), f = sz(weteran.id, lider, "stanowczo", neutr.n, 60);
  if (!(f > e)) R.dodaj(`stanowczy ton przy mocnych argumentach nie pomaga (${e} → ${f})`);
  const g = sz(mlody.id, lider, "spokojnie", neutr.n, 60), h = sz(mlody.id, lider, "ultimatum", neutr.n, 60);
  if (!(h < g)) R.dodaj(`ultimatum bez argumentów nie szkodzi (${g} → ${h})`);
  if (!(e > g)) R.dodaj(`weteran-lider i 18-latek z tą samą szansą na rolę lidera (${e} / ${g})`);
  R.info.push(`lider (weteran ${weteran.wiek} l.): zaufanie 40→80: ${a}→${b}; ton spokojnie→stanowczo: ${e}→${f}; trener „${otw[otw.length - 1].o.opis}” ${c} / „${otw[0].o.opis}” ${d}`);
  R.info.push(`lider (najmłodszy, ${mlody.wiek} l.): spokojnie ${g}, ultimatum ${h}`);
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
if (!SZYBKO) karieraZawodnika("kariera zawodnika — amator klasy A (Małopolska), druga próba do bilansu", "krakow-i", "amator", "najnizszy", "SP", "15.05.2004", { sezony: SEZONY, ziarno: ZIARNO + 2 });
bilansRozmow();
modelProsby();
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
