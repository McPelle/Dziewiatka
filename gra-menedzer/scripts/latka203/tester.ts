// Tester łatki 2.0.3 „Mecz z oczu zawodnika” — jeden silnik meczu dla obu trybów (zasada jednego silnika):
//  A. decyzje a atrybuty: szanse z silnika rosną z atrybutami, formą i świeżością; w meczu (wiele prób tego samego momentu,
//     rozliczanych przez krokMinuty) mocniejszy zawodnik wygrywa częściej, a częstość sukcesu zgadza się z pokazaną szansą.
//  B. spójność: nota na żywo, gole, asysty, kartki, minuty i wynik = protokół meczu (raport kariery, wyniki ligi)
//     i statystyki ligowe (statystykiLigowe) — w karierze zawodnika i u menedżera („śledź zawodnika”).
//  C. determinizm: ten sam świat i ziarno → te same decyzje, noty, głosy i wynik (dwa przebiegi).
//  D. zapis w trakcie meczu: zapis (stan gry + mecz w JSON) i wczytanie w połowie → identyczny dalszy przebieg.
//  E. teksty: podpowiedzi z ławki, okrzyki kolegów, wywiady i fizjo — 0 powtórek, korektor, płeć i odmiana (wołacz).
//  F. parytet: ten sam mecz w trybie „zawodnik” i „menedżer” → identyczne decyzje i wynik; UI obu trybów używa tych samych funkcji.
//   npx tsx scripts/latka203/tester.ts [--szybko] [--ziarno 2031]
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { performance } from "node:perf_hooks";
import { resolve } from "node:path";
import type { StanGry, Zawodnik } from "../../src/engine/types";
import { swiatDlaKreatora, klubyStartowe, stworzKariereZawodnika, dalejDzienZawodnika, mojZawodnik, kzStan, meczNaZywoDnia, startMeczuZawodnika, zakonczMeczZawodnika, oczyZawodnika } from "../../src/engine/karieraZawodnika";
import { krokMinuty, decyzjaAuto, rozpocznijMeczNaZywo, sledzZawodnika, wybierzDecyzje, przeliczMoment, wejscieZLawki, paraMojegoMeczu, startKarnych, type MeczLive } from "../../src/engine/meczNaZywo";
import { szansaDecyzji, notaNaZywo, minutyNaZywo, kondycjaNaZywo, wyborAI, type KontekstDecyzji, type RodzajDecyzji, type Decyzja } from "../../src/engine/silnikSymulacja/decyzje";
import { rozwinUmiejetnosc, type KluczUm } from "../../src/engine/umiejetnosci";
import { podpowiedzTrenera, okrzykKolegi, wywiadPomeczowy, wywiadDlaMediow, rozmowaZFizjo, type FaktyMeczu, type SytuacjaLawki, type SytuacjaKolegi } from "../../src/engine/generatorRozmow/meczZawodnika";
import { SYSTEMY_ROZMOW, licznikSystemow } from "../../src/engine/generatorRozmow/rejestr";
import { statySezonu } from "../../src/engine/statystykiLigowe/odczyt";
import { LZ } from "../../src/engine/statystykiLigowe/typy";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { dalejDzien, dzisiaj } from "../../src/engine/dzien";
import { SCIEZKI } from "../../src/data/sciezki";
import { przygotujZTekstu } from "../../src/ui/zapis";
import { sprawdzTekst } from "../lowca-bledow/korektor";
import { wplywStylu } from "../../src/engine/tozsamosc/rdzen";

const argv = process.argv.slice(2);
const arg = (n: string, d: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : d; };
const ZIARNO = Number(arg("ziarno", "2031"));
const SZYBKO = argv.includes("--szybko");
let bledyRazem = 0;
const ZAKAZANE = /undefined|NaN|\bnull\b|\[object|\$\{|[{}#<>]/;
function nowyRaport(nazwa: string) {
  const bledy: string[] = []; const info: string[] = [];
  const dodaj = (o: string) => { if (bledy.length < 40 && !bledy.includes(o)) bledy.push(o); };
  const koniec = () => { console.log(`\n${bledy.length ? "✗" : "✓"} ${nazwa}`); for (const i of info) console.log(`   ${i}`); for (const b of bledy) console.log(`   ✗ ${b}`); bledyRazem += bledy.length; };
  return { bledy, info, dodaj, koniec };
}
const pr = (x: number) => `${(x * 100).toFixed(1)}%`;

// ——— świat: kariera zawodnika (ten sam start co testy kariery) ———
function swiatKZ(ziarno: number, o: { imie?: string; nazwisko?: string; poz?: string } = {}): StanGry {
  ustawZiarno(ziarno);
  const s = swiatDlaKreatora("krakow-i"); const kl = klubyStartowe(s, "amator");
  stworzKariereZawodnika(s, { imie: o.imie ?? "Adam", nazwisko: o.nazwisko ?? "Kowal", dataUr: `01.03.${s.sezon - 23}`, pozS: (o.poz ?? "NAP") as never, noga: "prawa", wzrost: 180, start: "amator", klubId: kl[0].klubId } as never);
  return s;
}
/** Przewiń do dnia meczu ligowego (bez grania go). */
function doDniaMeczu(s: StanGry, max = 60): boolean {
  for (let d = 0; d < max; d++) { const md = meczNaZywoDnia(s); if (md && !md.puchar && mojZawodnik(s).kontuzja <= 0) return true; dalejDzienZawodnika(s); }
  return false;
}
/** Wstaw zawodnika do XI (na miejsce kolegi z tej samej pozycji) — test chce zawodnika na boisku od 1. minuty. */
function doXI(s: StanGry, id: string) { if (s.taktyka.sklad.includes(id)) return; const z = s.zawodnicy[id]; const i = s.taktyka.sklad.findIndex((x) => s.zawodnicy[x]?.poz === z.poz && x !== id); if (i >= 0) s.taktyka.sklad[i] = id; }
/** Rozegraj mecz do końca, decyzje AI (gracz nie wybiera) — albo wg `wybor`. */
function rozegraj(s: StanGry, m: MeczLive, wybor?: (m: MeczLive) => Decyzja | null) {
  let n = 0;
  while (!m.koniec && n++ < 400) { krokMinuty(s, m); if (m.oczy?.moment) { const r = wybor?.(m); if (r) wybierzDecyzje(m, r); else decyzjaAuto(m); } }
}

// ═══ A. decyzje a atrybuty ═══
const KLUCZE: Record<RodzajDecyzji, KluczUm[]> = {
  strzal: ["wyk", "opan", "tech", "dyst", "bezP"], podanie: ["podK", "wizja", "dec", "tech"], drybling: ["dryb", "zwin", "przysp", "tech"],
  dosrodkowanie: ["dosr", "wizja", "tech"], odbior: ["odb", "kryc", "ust", "sila"], pressing: ["prac", "przysp", "wytrz", "odb", "agr"],
};
/** Kopia zawodnika z umiejętnościami podniesionymi o `delta` (rozwinUmiejetnosc — ta sama funkcja co trening; limit potencjału zdjęty). */
function klonZ(z: Zawodnik, delta: number, klucze: KluczUm[]): Zawodnik { const c = structuredClone(z); c.potencjal = 99; if (delta > 0) for (const k of klucze) rozwinUmiejetnosc(c, k, delta); return c; }
function decyzjeAtrybuty() {
  const R = nowyRaport("A. decyzje a atrybuty — szanse z silnika i wyniki akcji w meczu (wiele prób)");
  const s = swiatKZ(ZIARNO);
  const z = mojZawodnik(s);
  const kadra = s.kluby[s.mojKlub].zawodnicy.map((x) => s.zawodnicy[x]); // rywal i bramkarz z tego samego poziomu (koledzy z klubu)
  const ryw = kadra.find((x) => x.id !== z.id && x.poz === "OBR")!;
  const gk = kadra.find((x) => x.poz === "BR")!;
  // A1: czyste reguły — atrybuty, forma, zmęczenie, presja
  const k0: KontekstDecyzji = { v: 84, y: 50, rywal: ryw, bramkarz: gk, kondycja: 90, forma: 0, pewnosc: 0, presja: 0.2 };
  for (const r of Object.keys(KLUCZE) as RodzajDecyzji[]) {
    const k = { ...k0, v: r === "odbior" || r === "pressing" ? 40 : r === "podanie" || r === "drybling" ? 60 : r === "dosrodkowanie" ? 76 : 84, y: r === "dosrodkowanie" ? 12 : 50 };
    const baza = szansaDecyzji(z, r, k), mocny = szansaDecyzji(klonZ(z, 20, KLUCZE[r]), r, k), bMocny = szansaDecyzji(klonZ(z, 40, KLUCZE[r]), r, k);
    const slaby = baza; // słabszy = zawodnik bez podniesienia (umiejętności nie da się „oduczyć” funkcją treningu)
    if (!(bMocny > mocny && mocny > baza)) R.dodaj(`${r}: szansa nie rośnie z atrybutami (${pr(baza)} / ${pr(mocny)} / ${pr(bMocny)})`);
    const kRyw = { ...k, rywal: klonZ(ryw, 30, ["kryc", "odb", "przew", "ust", "szyb", "opan", "przyj", "dec", "skocz"]), bramkarz: klonZ(gk, 30, ["ref", "jeden", "reka"]) };
    if (!(szansaDecyzji(z, r, kRyw) < baza)) R.dodaj(`${r}: mocniejszy rywal nie obniża szansy`);
    const zmeczony = szansaDecyzji(z, r, { ...k, kondycja: 35 }), wForme = szansaDecyzji(z, r, { ...k, forma: 4 }), wDolku = szansaDecyzji(z, r, { ...k, forma: -4 });
    if (!(zmeczony < baza)) R.dodaj(`${r}: zmęczenie nie obniża szansy (${pr(zmeczony)} vs ${pr(baza)})`);
    if (!(wForme > wDolku)) R.dodaj(`${r}: forma nie działa (${pr(wForme)} vs ${pr(wDolku)})`);
    R.info.push(`${r}: zawodnik ${pr(slaby)} · +20 ${pr(mocny)} · +40 ${pr(bMocny)} · zmęczony ${pr(zmeczony)} · mocny rywal ${pr(szansaDecyzji(z, r, kRyw))}`);
  }
  // A2: w meczu — ten sam moment rozgrywany wiele razy przez krokMinuty (silnik meczu), zawodnik słabszy i mocniejszy
  if (!doDniaMeczu(s)) { R.dodaj("brak dnia meczu"); R.koniec(); return; }
  doXI(s, z.id);
  const md = meczNaZywoDnia(s)!;
  const m0 = rozpocznijMeczNaZywo(s, md.para[0], md.para[1]); oczyZawodnika(s, m0);
  const momenty: { m: string; kond: Record<string, number>; typ: string }[] = [];
  const typy = new Set<string>();
  let n = 0;
  while (!m0.koniec && n++ < 200 && momenty.length < 6) {
    krokMinuty(s, m0);
    const mo = m0.oczy?.moment;
    if (mo && (!typy.has(mo.typ) || momenty.length < 4)) { typy.add(mo.typ); momenty.push({ m: JSON.stringify(m0), kond: Object.fromEntries(Object.values(s.zawodnicy).map((x) => [x.id, x.kondycja])), typ: mo.typ }); }
    if (m0.oczy?.moment) decyzjaAuto(m0);
  }
  if (momenty.length < 2) R.dodaj(`za mało momentów w meczu (${momenty.length})`);
  const PROB = SZYBKO ? 160 : 400;
  const zOrg = structuredClone(z);
  let porownan = 0, zgodnych = 0;
  for (const mm of momenty) {
    const opcje = (JSON.parse(mm.m) as MeczLive).oczy!.moment!.opcje.map((x) => x.rodzaj).filter((r) => r in KLUCZE) as RodzajDecyzji[];
    for (const r of opcje) {
      const wynik: Record<string, { ok: number; p: number }> = {};
      for (const [war, delta] of [["słaby", 0], ["mocny", 30]] as const) {
        let ok = 0, pSum = 0;
        for (let i = 0; i < PROB; i++) {
          const ziarnoProby = ZIARNO * 7 + i * 13 + momenty.indexOf(mm) * 100003 + r.length * 7919; ustawZiarno(ziarnoProby);
          for (const [id, kd] of Object.entries(mm.kond)) if (s.zawodnicy[id]) s.zawodnicy[id].kondycja = kd;
          s.zawodnicy[z.id] = klonZ(zOrg, delta, KLUCZE[r]);
          const m = JSON.parse(mm.m) as MeczLive; m.tlo = true; // próba: bez relacji i głosów — ten sam model akcji
          if (m.los) m.los.ziarno = ziarnoProby >>> 0; // P43: mecz losuje z ziarna zapisanego w meczu — każda próba z własnym ziarnem
          const mo = przeliczMoment(s, m)!; pSum += mo.opcje.find((x) => x.rodzaj === r)!.szansa;
          if (wybierzDecyzje(m, r)) { R.dodaj(`wybór ${r} odrzucony`); break; }
          krokMinuty(s, m);
          const h = m.oczy!.historia[m.oczy!.historia.length - 1];
          if (!h || h.rodzaj !== r) { R.dodaj(`decyzja ${r} nie rozliczona w następnej minucie (${mm.typ})`); break; }
          if (h.sukces) ok++;
        }
        wynik[war] = { ok, p: pSum / PROB };
      }
      s.zawodnicy[z.id] = structuredClone(zOrg);
      const a = wynik["słaby"], b = wynik["mocny"];
      const fa = a.ok / PROB, fb = b.ok / PROB;
      const sd = Math.sqrt((fa * (1 - fa) + fb * (1 - fb)) / PROB) || 0.01;
      porownan++;
      if ((fb - fa) / sd > 2.5) zgodnych++;
      else if (b.p - a.p > 0.08) R.dodaj(`${mm.typ}/${r}: mocny ${pr(fb)} vs słaby ${pr(fa)} (szanse ${pr(b.p)} vs ${pr(a.p)}) — brak istotnej różnicy`);
      for (const [f, p, w] of [[fa, a.p, "słaby"], [fb, b.p, "mocny"]] as const) { const sdp = Math.sqrt(Math.max(0.0025, p * (1 - p)) / PROB); if (Math.abs(f - p) > 4.5 * sdp) R.dodaj(`${mm.typ}/${r} (${w}): częstość ${pr(f)} ≠ pokazana szansa ${pr(p)}`); }
      R.info.push(`${mm.typ}/${r}: słaby ${pr(fa)} (szansa ${pr(a.p)}) → mocny ${pr(fb)} (szansa ${pr(b.p)}), ${PROB} prób`);
    }
  }
  R.info.push(`istotnie lepszy mocniejszy zawodnik: ${zgodnych}/${porownan} porównań`);
  if (porownan < 4) R.dodaj(`za mało porównań (${porownan})`);
  // AI wybiera opcję o najwyższej wartości oczekiwanej (nie zawsze strzał)
  const mo = (JSON.parse(momenty[0]?.m ?? "{}") as MeczLive).oczy?.moment;
  if (mo && !mo.opcje.some((x) => x.rodzaj === wyborAI(mo))) R.dodaj("wyborAI spoza opcji");
  R.koniec();
}

// ═══ A3. rzuty karne — decyzja pod presją (w meczu i w serii) ═══
function karne() {
  const R = nowyRaport("A3. rzuty karne — wybór strzału pod presją (w meczu i w serii po dogrywce), wynik z atrybutów");
  const s = swiatKZ(ZIARNO + 41); doDniaMeczu(s); const z = mojZawodnik(s); doXI(s, z.id);
  const md = meczNaZywoDnia(s)!; const m0 = rozpocznijMeczNaZywo(s, md.para[0], md.para[1]); oczyZawodnika(s, m0);
  while (m0.min < 30) { krokMinuty(s, m0); if (m0.oczy?.moment) decyzjaAuto(m0); }
  m0.oczy!.moment = undefined; m0.oczy!.wybor = undefined;
  const t0 = JSON.stringify(m0), k0 = Object.fromEntries(Object.values(s.zawodnicy).map((x) => [x.id, x.kondycja]));
  const zOrg = structuredClone(z), PROB = SZYBKO ? 200 : 500;
  const proba = (zz: Zawodnik, wybor: Decyzja, i: number) => {
    ustawZiarno(ZIARNO * 3 + i); for (const [id, kd] of Object.entries(k0)) if (s.zawodnicy[id]) s.zawodnicy[id].kondycja = kd;
    s.zawodnicy[z.id] = zz; const m = JSON.parse(t0) as MeczLive; m.tlo = true; if (m.los) m.los.ziarno = (ZIARNO * 3 + i) >>> 0; // P43: ziarno próby w meczu
    m.oczy!.karnyCzeka = { strona: m.dom.naBoisku.includes(z.id) ? "dom" : "gosc", min: m.min };
    m.oczy!.moment = { typ: "karny", min: m.min, minTxt: "", x: 89, y: 50, v: 89, opcje: [], opis: "" }; const mo = przeliczMoment(s, m)!;
    if (mo.typ !== "karny" || mo.opcje.length < 4) { R.dodaj(`moment karnego: ${mo.typ}, opcji ${mo.opcje.length}`); return null; }
    wybierzDecyzje(m, wybor); krokMinuty(s, m);
    const h = m.oczy!.historia[m.oczy!.historia.length - 1];
    if (!h || h.rodzaj !== wybor) { R.dodaj(`karny ${wybor} nie rozliczony`); return null; }
    return { gol: h.sukces, p: mo.opcje.find((x) => x.rodzaj === wybor)!.szansa, gole: m.gole.filter((g) => g.strzelec === z.id && g.typ === "karny").length };
  };
  const wyn: Record<string, { gol: number; p: number }> = {};
  for (const [nazwa, zz] of [["zawodnik", zOrg], ["mocny", klonZ(zOrg, 35, ["wyk", "opan", "tech", "presja", "wazne"] as KluczUm[])]] as const) for (const w of ["lewo", "panenka"] as Decyzja[]) {
    let gol = 0, p = 0, zgodne = 0;
    for (let i = 0; i < PROB; i++) { const x = proba(structuredClone(zz), w, i); if (!x) break; if (x.gol) gol++; p += x.p; if ((x.gole > 0) === x.gol) zgodne++; }
    wyn[`${nazwa}/${w}`] = { gol: gol / PROB, p: p / PROB };
    if (zgodne !== PROB) R.dodaj(`${nazwa}/${w}: gol w historii decyzji ≠ gol w protokole meczu (${zgodne}/${PROB})`);
    R.info.push(`${nazwa}, ${w}: gol ${pr(gol / PROB)} (szansa ${pr(p / PROB)})`);
  }
  s.zawodnicy[z.id] = zOrg;
  if (!(wyn["mocny/lewo"].gol > wyn["zawodnik/lewo"].gol)) R.dodaj("mocniejszy wykonawca nie strzela karnych skuteczniej");
  // seria rzutów karnych: zawodnik w kolejce wykonawców, decyzja przy jego strzale
  const m = JSON.parse(t0) as MeczLive; m.gd = m.gg = 0; m.polowa = 4; m.min = 120; startKarnych(s, m, "test serii");
  for (const l of [m.karne!.wykD, m.karne!.wykG]) if (l.includes(z.id)) { l.splice(l.indexOf(z.id), 1); l.splice(1, 0, z.id); } // drugi w kolejce wykonawców
  let n = 0, moment = 0; while (!m.koniec && n++ < 60) { krokMinuty(s, m); if (m.oczy?.moment) { moment++; if (m.oczy.moment.typ !== "karny" || !m.oczy.moment.seria) R.dodaj("w serii karnych moment inny niż karny"); wybierzDecyzje(m, "mocno"); } }
  const wSerii = m.oczy!.historia.filter((h) => h.rodzaj === "mocno");
  if (!m.koniec || !m.karne?.zwyciezca) R.dodaj("seria karnych nie rozstrzygnięta");
  if (!moment || !wSerii.length) R.dodaj(`brak decyzji zawodnika w serii (momentów ${moment})`);
  R.info.push(`seria: ${m.karne?.d.filter(Boolean).length}:${m.karne?.g.filter(Boolean).length}, decyzji zawodnika ${wSerii.length} (${wSerii.map((h) => (h.sukces ? "gol" : "pudło")).join(", ")})`);
  R.koniec();
}

// ═══ B. spójność z protokołem i statystykami ═══
interface Udzial { nota: number | null; gole: number; asysty: number; zolte: number; minuty: number; wynik: string }
function udzialNaZywo(m: MeczLive, id: string, klubId: string): Udzial {
  const md = m.dom.klubId === klubId;
  const zagral = m.dom.zagrali.includes(id) || m.gosc.zagrali.includes(id);
  return {
    nota: zagral ? notaNaZywo(m, id) : null, gole: m.gole.filter((g) => g.strzelec === id && g.typ !== "samoboj").length, asysty: m.gole.filter((g) => g.asysta === id).length,
    zolte: m.kartki.filter((k) => k.id === id && k.typ === "zolta").length, minuty: zagral ? minutyNaZywo(m, id) : 0, wynik: md ? `${m.gd}:${m.gg}` : `${m.gg}:${m.gd}`,
  };
}
function spojnoscKZ() {
  const R = nowyRaport("B1. spójność — kariera zawodnika: nota, gole, asysty, kartki, minuty = protokół i statystyki ligowe");
  const s = swiatKZ(ZIARNO + 1);
  const ILE = SZYBKO ? 4 : 8; let gr = 0, decyzji = 0, zLawki = 0;
  for (let d = 0; d < 400 && gr < ILE; d++) {
    // 60 dni: uraz z okresu przygotowawczego liczy się w kolejkach (sezon.ts — leczenie od 1. kolejki), więc 30 dni nie starcza
    if (!doDniaMeczu(s, 60)) break;
    const z = mojZawodnik(s);
    const lawka = gr % 3 === 2; // co trzeci mecz: z ławki („ostatnie 15 min”)
    if (!lawka) doXI(s, z.id);
    else if (s.taktyka.sklad.includes(z.id)) { const zast = s.kluby[s.mojKlub].zawodnicy.find((x) => x !== z.id && !s.taktyka.sklad.includes(x) && s.zawodnicy[x]?.poz === z.poz && s.zawodnicy[x]?.kontuzja <= 0); if (zast) s.taktyka.sklad[s.taktyka.sklad.indexOf(z.id)] = zast; }
    const m = startMeczuZawodnika(s); if (!m) { dalejDzienZawodnika(s); continue; }
    if (m.dom.lawka.includes(z.id) || m.gosc.lawka.includes(z.id)) { const w = wejscieZLawki(s, m, z.id, 75); if (w.wszedl) zLawki++; }
    rozegraj(s, m);
    const st0 = statySezonu(s, z).razem; const przed = { gole: st0[LZ.gole], min: st0[LZ.min], zolte: st0[LZ.zolte], asysty: st0[LZ.asysty] };
    const u = udzialNaZywo(m, z.id, s.mojKlub);
    const historia = m.oczy!.historia.length; decyzji += historia;
    const r = zakonczMeczZawodnika(s, m);
    const rywal = s.kluby[m.dom.klubId === s.mojKlub ? m.gosc.klubId : m.dom.klubId].nazwa;
    const mz = (r.mecze ?? (r.mecz ? [r.mecz] : [])).find((x) => x.rozgrywki === "Liga" && x.rywal === rywal);
    if (!mz) { R.dodaj(`mecz ${gr + 1}: brak meczu w raporcie dnia`); gr++; continue; }
    const st1 = statySezonu(s, mojZawodnik(s)).razem;
    const tag = `mecz ${gr + 1} (${mz.wynik} z ${rywal})`;
    if (mz.wynik !== u.wynik) R.dodaj(`${tag}: wynik ${mz.wynik} ≠ na żywo ${u.wynik}`);
    if ((mz.nota ?? null) !== u.nota) R.dodaj(`${tag}: nota raportu ${mz.nota} ≠ nota na żywo ${u.nota}`);
    if (mz.gole !== u.gole) R.dodaj(`${tag}: gole ${mz.gole} ≠ ${u.gole}`);
    if (mz.asysty !== u.asysty) R.dodaj(`${tag}: asysty ${mz.asysty} ≠ ${u.asysty}`);
    if (mz.kartki !== u.zolte) R.dodaj(`${tag}: kartki ${mz.kartki} ≠ ${u.zolte}`);
    if (u.minuty > 0 && Math.abs(mz.minuty - u.minuty) > 0) R.dodaj(`${tag}: minuty raportu ${mz.minuty} ≠ na żywo ${u.minuty}`);
    if (st1[LZ.gole] - przed.gole !== u.gole && !r.mecze) R.dodaj(`${tag}: statystyki ligowe — gole +${st1[LZ.gole] - przed.gole} ≠ ${u.gole}`);
    if (st1[LZ.min] - przed.min !== u.minuty && !r.mecze) R.dodaj(`${tag}: statystyki ligowe — minuty +${st1[LZ.min] - przed.min} ≠ ${u.minuty}`);
    if (st1[LZ.zolte] - przed.zolte !== u.zolte && !r.mecze) R.dodaj(`${tag}: statystyki ligowe — żółte +${st1[LZ.zolte] - przed.zolte} ≠ ${u.zolte}`);
    // protokół ligi: wynik i zdarzenia zawodnika
    const l = s.ligi.find((x) => x.wyniki.some((k) => k.some((w) => w.dom === m.dom.klubId && w.gosc === m.gosc.klubId && w.gd === m.gd && w.gg === m.gg)));
    const w = l?.wyniki.flat().filter((x) => x.dom === m.dom.klubId && x.gosc === m.gosc.klubId).pop();
    if (!w) R.dodaj(`${tag}: brak wyniku w lidze (${m.gd}:${m.gg})`);
    else {
      const golePr = (w.zdarzenia ?? []).filter((e) => (e.typ === "gol" || e.typ === "karny") && e.zawodnikId === z.id).length;
      if (golePr !== u.gole) R.dodaj(`${tag}: protokół — gole zawodnika ${golePr} ≠ ${u.gole}`);
      const notaPr = w.oceny?.find((o) => o.id === z.id)?.ocena;
      if (u.nota != null && notaPr !== u.nota) R.dodaj(`${tag}: protokół — nota ${notaPr} ≠ ${u.nota}`);
    }
    if (mz.zOczu && mz.zOczu.decyzje !== Math.min(historia, 80)) R.dodaj(`${tag}: podsumowanie decyzji ${mz.zOczu.decyzje} ≠ ${historia}`);
    const kzm = kzStan(s).mecze?.find((x) => x.sezon === mz.sezon && x.kolejka === mz.kolejka && x.rozgrywki === "Liga");
    if (kzm && (kzm.nota !== mz.nota || kzm.gole !== mz.gole)) R.dodaj(`${tag}: historia meczów kariery ≠ raport`);
    gr++;
  }
  R.info.push(`${gr} meczów na żywo (w tym ${zLawki} wejść z ławki), ${decyzji} decyzji`);
  if (gr < ILE) R.dodaj(`rozegrano tylko ${gr}/${ILE} meczów`);
  R.koniec();
}
function spojnoscMenedzer() {
  const R = nowyRaport("B2. spójność — menedżer „śledź zawodnika”: ocena, gole, kartki i minuty = protokół i statystyki ligowe");
  ustawZiarno(ZIARNO + 5);
  const s = nowaGra("Trener Oczu", SCIEZKI.find((x) => x.id === "krakow-i")!);
  const kid = s.ligi[Math.min(3, s.ligi.length - 1)].kluby[0]; rozpocznijKariere(s, kid); s.taktyka.auto = true;
  let gr = 0;
  for (let d = 0; d < 200 && gr < (SZYBKO ? 2 : 4); d++) {
    if (dzisiaj(s)?.typ !== "mecz") { dalejDzien(s); continue; }
    const para = paraMojegoMeczu(s); if (!para) { dalejDzien(s); continue; }
    const m = rozpocznijMeczNaZywo(s, para[0], para[1]);
    const moj = m.moja === "dom" ? m.dom : m.gosc;
    const id = moj.naBoisku.find((x) => s.zawodnicy[x]?.poz === "NAP") ?? moj.naBoisku[5];
    sledzZawodnika(m, id, "menedzer", true);
    rozegraj(s, m);
    const z = s.zawodnicy[id]; const st0 = statySezonu(s, z).razem;
    const u = udzialNaZywo(m, id, s.mojKlub);
    s.meczLive = m; const k0 = s.kolejka;
    let n = 0; while (s.kolejka === k0 && n++ < 3) dalejDzien(s);
    const st1 = statySezonu(s, z).razem;
    const w = s.ligi[s.kluby[s.mojKlub].poziom - 1].wyniki[k0]?.find((x) => x.dom === m.dom.klubId && x.gosc === m.gosc.klubId);
    const tag = `kolejka ${k0 + 1}`;
    if (!w) { R.dodaj(`${tag}: brak wyniku`); gr++; continue; }
    if (w.gd !== m.gd || w.gg !== m.gg) R.dodaj(`${tag}: wynik protokołu ${w.gd}:${w.gg} ≠ na żywo ${m.gd}:${m.gg}`);
    if (z.ocenaMeczu !== u.nota) R.dodaj(`${tag}: ocena meczu ${z.ocenaMeczu} ≠ nota na żywo ${u.nota}`);
    if (st1[LZ.gole] - st0[LZ.gole] !== u.gole) R.dodaj(`${tag}: statystyki ligowe — gole +${st1[LZ.gole] - st0[LZ.gole]} ≠ ${u.gole}`);
    if (st1[LZ.min] - st0[LZ.min] !== u.minuty) R.dodaj(`${tag}: statystyki ligowe — minuty +${st1[LZ.min] - st0[LZ.min]} ≠ ${u.minuty}`);
    if (st1[LZ.zolte] - st0[LZ.zolte] !== u.zolte) R.dodaj(`${tag}: statystyki ligowe — żółte +${st1[LZ.zolte] - st0[LZ.zolte]} ≠ ${u.zolte}`);
    R.info.push(`${tag}: ${m.gd}:${m.gg}, ${z.nazwisko}: nota ${u.nota}, ${u.minuty}′, gole ${u.gole}, decyzje ${m.oczy?.historia.length}`);
    gr++;
  }
  if (!gr) R.dodaj("nie rozegrano meczu menedżera");
  R.koniec();
}

// ═══ C. determinizm i F. parytet (ten sam przebieg) ═══
function odcisk(m: MeczLive) { const o = m.oczy!; return JSON.stringify({ w: `${m.gd}:${m.gg}`, h: o.historia.map((x) => [x.minTxt, x.rodzaj, x.szansa, x.sukces, x.efekt, x.nota]), n: o.noty, g: (o.glosy ?? []).map((x) => x.tekst), oc: m.oceny }); }
function przebieg(ziarno: number, tryb: "zawodnik" | "menedzer", przerwij?: number): { odc: string; m: MeczLive; s: StanGry } {
  const s = swiatKZ(ziarno); doDniaMeczu(s); doXI(s, mojZawodnik(s).id);
  const md = meczNaZywoDnia(s)!; ustawZiarno(ziarno + 99);
  const m = rozpocznijMeczNaZywo(s, md.para[0], md.para[1]); sledzZawodnika(m, mojZawodnik(s).id, tryb, true);
  let n = 0; while (!m.koniec && n++ < 400 && (przerwij == null || m.min < przerwij)) { krokMinuty(s, m); if (m.oczy?.moment) decyzjaAuto(m); }
  return { odc: odcisk(m), m, s };
}
function determinizmIParytet() {
  const R = nowyRaport("C/F. determinizm (dwa procesy, to samo ziarno) i parytet trybów (zawodnik ↔ menedżer, ten sam mecz)");
  // osobne procesy: identyfikatory świata i pamięci modułów startują od zera (jak w testerze 2.0.2)
  const uruchom = (tryb: string) => { const o = execFileSync(process.execPath, [...process.execArgv, __filename, "--odcisk", tryb, "--ziarno", String(ZIARNO)], { encoding: "utf8", maxBuffer: 64 << 20 }); const l = o.split("\n").find((x) => x.startsWith("ODCISK ")); return l ? l.slice(7) : ""; };
  const a = uruchom("zawodnik"), b = uruchom("zawodnik"), c = uruchom("menedzer");
  if (!a) R.dodaj("brak odcisku przebiegu");
  if (a !== b) { let j = 0; while (j < a.length && a[j] === b[j]) j++; R.dodaj(`dwa przebiegi z tym samym ziarnem różnią się: …${a.slice(Math.max(0, j - 60), j + 40)} ≠ …${b.slice(Math.max(0, j - 60), j + 40)}`); }
  const bez = (x: string) => x.replace(/"g":\[[^\]]*\]/, ""); // głosy: u menedżera mówi trener gracza — porównujemy decyzje, noty i wynik
  if (bez(a) !== bez(c)) R.dodaj("tryb zawodnika i menedżera: inne decyzje / noty / wynik");
  try { const o = JSON.parse(a); R.info.push(`przebieg: ${o.w}, decyzji ${o.h.length}, głosów ${o.g.length}; odcisk ${a.length} zn., zgodny w obu procesach: ${a === b}, parytet trybów: ${bez(a) === bez(c)}`); } catch { /* */ }
  R.koniec();
}

// ═══ D. zapis w trakcie meczu ═══
function zapisWTrakcie() {
  const R = nowyRaport("D. zapis w trakcie meczu → wczytanie → ten sam dalszy przebieg");
  const ZI = ZIARNO + 21;
  const { m, s } = przebieg(ZI, "zawodnik", 40);
  const tS = JSON.stringify(s), tM = JSON.stringify(m);
  const dokoncz = (s2: StanGry, m2: MeczLive) => { ustawZiarno(ZI + 500); let n = 0; while (!m2.koniec && n++ < 400) { krokMinuty(s2, m2); if (m2.oczy?.moment) decyzjaAuto(m2); } return odcisk(m2); };
  const o1 = dokoncz(s, m);
  const s2 = przygotujZTekstu(tS), m2 = JSON.parse(tM) as MeczLive;
  const o2 = dokoncz(s2, m2);
  if (o1 !== o2) { let j = 0; while (j < o1.length && o1[j] === o2[j]) j++; R.dodaj(`rozjazd po wczytaniu: …${o1.slice(Math.max(0, j - 80), j + 60)} ≠ …${o2.slice(Math.max(0, j - 80), j + 60)}`); }
  if (!m2.oczy || m2.oczy.id !== m.oczy?.id) R.dodaj("oczy zawodnika nie przetrwały zapisu");
  R.info.push(`zapis w ${40}. min, koniec ${m.gd}:${m.gg} / ${m2.gd}:${m2.gg}, decyzji ${m.oczy?.historia.length} / ${m2.oczy?.historia.length}`);
  R.koniec();
}

// ═══ E. teksty ═══
function tekstyMeczu() {
  const R = nowyRaport("E. teksty meczu (generator rozmów, system „meczZawodnika”, „media”, „sztab”) — 0 powtórek, korektor, płeć, odmiana");
  const wszystkie: { t: string; et: string }[] = []; const granice: number[] = [];
  const zbierz = (et: string, t: string) => { wszystkie.push({ t, et }); if (ZAKAZANE.test(t)) R.dodaj(`${et}: pusta wstawka „${t.slice(0, 120)}”`); for (const u of sprawdzTekst(t)) if (u.waga === "blad") R.dodaj(`${et}: ${u.opis} — „${u.fragment}”`); };
  const lm0 = licznikSystemow();
  for (const [imie, nazwisko, plec] of [["Adam", "Kowal", "M"], ["Anna", "Wiśniewska", "K"]] as const) {
    const s = swiatKZ(ZIARNO + 31 + (plec === "K" ? 1 : 0), { imie, nazwisko });
    const z = mojZawodnik(s); const od = wszystkie.length; granice.push(od);
    // mecze: głosy z ławki i od kolegów w trakcie
    for (let i = 0; i < (SZYBKO ? 2 : 4); i++) {
      if (!doDniaMeczu(s, 30)) break; doXI(s, z.id);
      const m = startMeczuZawodnika(s)!; rozegraj(s, m);
      for (const g of m.oczy?.glosy ?? []) zbierz(`głos (${g.rodzaj})`, g.tekst);
      const r = zakonczMeczZawodnika(s, m);
      for (const l of [...(r.wywiad ?? []), ...(r.media ?? []), ...(r.fizjo ?? [])]) zbierz(`rozmowa po meczu (${l.kto})`, l.tekst);
    }
    // wszystkie sytuacje generatora (dziesiątki wariantów każdej) — w tym samym zapisie
    const f = (min: number, moje: number, ich: number, extra: Partial<FaktyMeczu> = {}): FaktyMeczu => ({ z, min, moje, ich, rywal: "Wisła Kraków", rywalMiasto: "Kraków", uSiebie: true, nota: 6.8, kondycja: 61, minuty: 90, kolega: { imie: "Piotr", nazwisko: "Nowak" }, ...extra });
    const SL: SytuacjaLawki[] = ["start", "strata", "dobrze", "zmeczenie", "kartka", "gonimy", "prowadzimy", "wejscie", "karny", "pudlo", "przerwa"];
    const SK: SytuacjaKolegi[] = ["gol", "asysta", "strata", "odbior", "pudlo", "podanie", "faul", "karnyGol", "karnyPudlo", "drybling", "obrona"];
    const N = SZYBKO ? 8 : 20;
    for (let i = 0; i < N; i++) {
      for (const sy of SL) zbierz(`ławka/${sy}`, podpowiedzTrenera(s, f(10 + i * 4, i % 3, (i + 1) % 2, { ziarno: `t${i}` }), sy).tekst);
      for (const sy of SK) zbierz(`kolega/${sy}`, okrzykKolegi(s, f(12 + i * 4, i % 2, i % 3, { ziarno: `k${i}`, kolega: { imie: ["Piotr", "Kamil", "Ola", "Bartosz"][i % 4], nazwisko: "Nowak" } }), sy).tekst);
      for (const rez of ["W", "R", "P"] as const) for (const l of wywiadPomeczowy(s, f(90, rez === "W" ? 2 : 1, rez === "P" ? 3 : 1, { ziarno: `w${i}${rez}`, gole: i % 3 === 0 ? 1 : 0 }), rez)) zbierz(`wywiad/${l.kto}`, l.tekst);
      if (i % 2 === 0) for (const l of wywiadDlaMediow(s, f(90, 2, 0, { ziarno: `m${i}`, nota: 8.1, gole: 2 }))) zbierz(`media/${l.kto}`, l.tekst);
      if (i % 2 === 1) for (const l of rozmowaZFizjo(s, f(90, 1, 1, { ziarno: `f${i}` }))) zbierz(`fizjo/${l.kto}`, l.tekst);
    }
    // płeć i odmiana: wołacz imienia, formy mówiącej zawodniczki
    const moje = wszystkie.slice(od);
    const jej = moje.filter((x) => x.t.includes(imie === "Anna" ? "Anno" : "Adamie")).length;
    if (!jej) R.dodaj(`brak wołacza imienia ${imie}`);
    if (plec === "K") {
      const zle = moje.filter((x) => /(fizjo|wywiad|media)\/zawodnik/.test(x.et) && /\b(gotowy|zmęczony|Zmęczony|szczęśliwy|Szczęśliwy|zagrałem|dołożyłem)\b/.test(x.t));
      if (zle.length) R.dodaj(`zawodniczka mówi w rodzaju męskim: „${zle[0].t.slice(0, 100)}”`);
      if (moje.some((x) => /Rozegrał \d/.test(x.t) && x.et.startsWith("wywiad/reporter"))) R.dodaj("reporter do zawodniczki: „Rozegrał”");
    }
    if (plec === "M" && moje.some((x) => /(fizjo|wywiad)\/zawodnik/.test(x.et) && /\b(gotowa|zmęczona|Zmęczona|zagrałam|dołożyłam)\b/.test(x.t))) R.dodaj("zawodnik mówi w rodzaju żeńskim");
  }
  const lm = licznikSystemow();
  // 0 powtórek w zapisie (strażnik): pełne teksty
  const licz = new Map<string, number>(); for (const x of wszystkie) licz.set(x.t, (licz.get(x.t) ?? 0) + 1);
  const powt = [...licz].filter(([, n]) => n > 1);
  // ten sam tekst może legalnie paść w DWÓCH zapisach (dwa światy) — liczymy w obrębie jednego (połowy listy)
  const [p1, p2] = [wszystkie.slice(0, granice[1]), wszystkie.slice(granice[1])];
  for (const [i, cz] of [p1, p2].entries()) { const st = new Set<string>(); for (const x of cz) { if (st.has(x.t)) R.dodaj(`zapis ${i + 1}: powtórka „${x.t.slice(0, 90)}”`); st.add(x.t); } }
  for (const sys of ["meczZawodnika", "media", "sztab"]) if (!((lm[sys] ?? 0) > (lm0[sys] ?? 0))) R.dodaj(`system „${sys}” nie użyty`);
  if (!SYSTEMY_ROZMOW.meczZawodnika) R.dodaj("rejestr: brak systemu meczZawodnika");
  R.info.push(`${wszystkie.length} tekstów (${new Set(wszystkie.map((x) => x.t)).size} różnych; między zapisami wspólne: ${powt.length}), przykłady:`);
  for (const et of ["ławka/gonimy", "kolega/gol", "wywiad/zawodnik", "fizjo/fizjo"]) { const x = wszystkie.find((y) => y.et === et); if (x) R.info.push(`  ${et}: ${x.t.slice(0, 150)}`); }
  R.koniec();
}

// ═══ F. parytet w UI (te same funkcje) ═══
function parytetUI() {
  const R = nowyRaport("F. parytet UI — kariera zawodnika i menedżer: ten sam ekran meczu, panel oczu, kamera i funkcje silnika");
  const cz = (p: string) => readFileSync(resolve(__dirname, "../..", p), "utf8");
  const mnz = cz("src/ui/MeczNaZywo.tsx"), kzU = cz("src/ui/zawodnik/KarieraZawodnika.tsx"), m3 = cz("src/ui/three/Mecz3D.tsx"), pan = cz("src/ui/mecz/PanelOczu.tsx");
  const wym: [string, boolean][] = [
    ["MeczNaZywo: panel oczu (HUD, decyzje, dziennik)", /HudOczu[\s\S]*DecyzjaOczu[\s\S]*DziennikOczu/.test(mnz)],
    ["MeczNaZywo: sledzZawodnika / wybierzDecyzje / wejscieZLawki z meczNaZywo", /sledzZawodnika, wybierzDecyzje, wejscieZLawki \} from "\.\.\/engine\/meczNaZywo"/.test(mnz)],
    ["MeczNaZywo: menedżer „Śledź zawodnika”", /Śledź zawodnika/.test(mnz)],
    ["MeczNaZywo: Mecz3D dostaje śledzonego (sledz=)", /sledz=\{m\.oczy\?\.id/.test(mnz)],
    ["Mecz3D: wyróżnienie śledzonego i kamera z góry", /pierscienSl/.test(m3) && /"zawodnikGora"/.test(m3) && /ustawSledzonego\(stan\.current\.sledz/.test(m3)],
    ["Kariera zawodnika: ten sam ekran MeczNaZywo z zawodnikId", /<MeczNaZywo[^>]*zawodnikId=/.test(kzU)],
    ["Kariera zawodnika: wynik przez zakonczMeczZawodnika (protokół)", /zakonczMeczZawodnika/.test(kzU)],
    ["Panel: szanse i nota z silnika (decyzje.ts)", /from "\.\.\/\.\.\/engine\/silnikSymulacja\/decyzje"/.test(pan) && /notaNaZywo/.test(pan) && /minutyNaZywo/.test(pan)],
  ];
  for (const [n, ok] of wym) if (!ok) R.dodaj(n); else R.info.push(`✓ ${n}`);
  R.koniec();
}

// ═══ G. kondycja na żywo: start = świeżość przedmeczowa, spadek monotoniczny z silnika kondycji, realistyczna 90. minuta ═══
// (2.0.3 poprawka: trening 1:1 kariery zawodnika trafia do wspólnego rejestru mikrocyklu — engine/rownowaga — i sztab odrabia
//  go przed meczem jak zajęcia drużyny; wcześniej zawodnik wychodził na boisko z kondycją ~40%.)
const naBoiskuZ = (m: MeczLive, id: string) => m.dom.naBoisku.includes(id) || m.gosc.naBoisku.includes(id);
/** Jeden mecz minuta po minucie: przebieg kondycji śledzonego (HUD = silnik), sprawdzenie startu i monotoniczności. */
function przebiegKondycji(R: ReturnType<typeof nowyRaport>, s: StanGry, m: MeczLive, id: string, tag: string): { start: number; k90?: number; seria: number[] } {
  const start = m.kondStart[id] ?? s.zawodnicy[id].kondycja; const seria: number[] = [];
  let pop = s.zawodnicy[id].kondycja, popPol = m.polowa, n = 0;
  while (!m.koniec && n++ < 400) {
    const byl = naBoiskuZ(m, id);
    krokMinuty(s, m); if (m.oczy?.moment) decyzjaAuto(m);
    // uraz śledzonego w meczu (np. protokół wstrząśnienia: kondycja ~30%) to nie zmęczenie — koniec pomiaru tego meczu (bez 90′)
    if ((m.urazy ?? []).some((u) => u.id === id)) return { start, k90: undefined, seria };
    if (!byl || !naBoiskuZ(m, id)) { pop = s.zawodnicy[id].kondycja; popPol = m.polowa; continue; }
    const k = s.zawodnicy[id].kondycja;
    if (kondycjaNaZywo(s, id) !== Math.round(k)) R.dodaj(`${tag}: HUD ${kondycjaNaZywo(s, id)}% ≠ silnik ${Math.round(k)}%`);
    if (m.min >= 1 && m.min <= 5 && k < start - 3) R.dodaj(`${tag}: ${m.min}′ kondycja ${k.toFixed(1)}% < świeżość przed meczem ${start.toFixed(1)}% − 3 pp`);
    const przerwa = m.polowa !== popPol; // przerwa w szatni (silnik: +2/+3 pkt) — jedyny moment, gdy kondycja może wzrosnąć
    if (!przerwa && k > pop + 1e-6) R.dodaj(`${tag}: ${m.min}′ kondycja wzrosła w trakcie gry (${pop.toFixed(1)} → ${k.toFixed(1)})`);
    if (pop - k > 2.5) R.dodaj(`${tag}: ${m.min}′ spadek ${(pop - k).toFixed(1)} pkt w minutę — więcej niż silnik kondycji (≤ ~0,5 + pressing 1,6)`);
    if (m.min <= 90) seria[m.min] = k;
    pop = k; popPol = m.polowa;
  }
  return { start, k90: seria[90], seria };
}
function kondycjaNaZywoTest() {
  const R = nowyRaport("G. kondycja na żywo — start = świeżość przedmeczowa, spadek z silnika kondycji (oba tryby), realistyczna 90. minuta");
  // G1: kariera zawodnika — kolejne mecze sezonu (świeżość z mikrocyklu: trening drużyny + 1:1, odnowa MD-1)
  const s = swiatKZ(ZIARNO + 31);
  const ILE = SZYBKO ? 4 : 8; const starty: number[] = [], xi: number[] = []; let gr = 0;
  for (let d = 0; d < 400 && gr < ILE; d++) {
    if (!doDniaMeczu(s, 30)) break;
    const z = mojZawodnik(s); doXI(s, z.id);
    const m = startMeczuZawodnika(s); if (!m) { dalejDzienZawodnika(s); continue; }
    const kol = s.taktyka.sklad.filter((x) => x !== z.id).map((x) => m.kondStart[x] ?? s.zawodnicy[x]?.kondycja ?? 0);
    xi.push(kol.reduce((a, b) => a + b, 0) / Math.max(1, kol.length));
    const w = przebiegKondycji(R, s, m, z.id, `KZ mecz ${gr + 1}`); starty.push(w.start);
    zakonczMeczZawodnika(s, m); gr++;
  }
  const sr = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
  R.info.push(`kariera zawodnika: ${gr} meczów, świeżość przed meczem ${starty.map((x) => Math.round(x)).join("/")}% (śr. ${sr(starty).toFixed(1)}%), koledzy z XI śr. ${sr(xi).toFixed(1)}%`);
  if (starty[0] != null && starty[0] < 80) R.dodaj(`pierwszy mecz sezonu: świeżość ${starty[0].toFixed(1)}% < 80% (zmęczenie z treningu 1:1 nieodrobione)`);
  if (sr(starty) < sr(xi) - 15) R.dodaj(`świeżość zawodnika śr. ${sr(starty).toFixed(1)}% o ponad 15 pp niższa niż kolegów z XI (${sr(xi).toFixed(1)}%)`);
  // G2: 90. minuta — świeży zawodnik (≥ 90%), cały mecz na boisku; wytrzymałość: bazowa vs +50 (ten sam mecz, ziarno)
  const koniec: Record<string, number[]> = { slaba: [], mocna: [] };
  // górna granica 90′: 85% przy stylu bez wpływu na zmęczenie; 2.1.11 (świadoma decyzja — tozsamosc/rdzen WPLYW_STYLU.zmeczenie):
  // styl gry skaluje spadek kondycji (lis pola karnego ×0,9 → granica 86%) — granica liczona z tego samego mnożnika (style męczące się szybciej: 85%)
  const gora90: number[] = [];
  const para: Record<string, Record<number, number>> = { slaba: {}, mocna: {} }; // ten sam mecz (i) w obu wersjach — porównanie w parach
  for (const [wersja, delta] of [["slaba", 0], ["mocna", 50]] as const) {
    for (let i = 0; i < (SZYBKO ? 16 : 30); i++) { // 2.1.19: wspólny plan zmian AI (Przepis 7.3 / P114) — zawodnik częściej schodzi, więcej prób do pełnych 90′
      const s2 = swiatKZ(ZIARNO + 200 + i); if (!doDniaMeczu(s2, 60)) continue;
      const z = mojZawodnik(s2); doXI(s2, z.id);
      const c = klonZ(z, delta, ["wytrz"]); s2.zawodnicy[z.id] = c; c.kondycja = 95;
      ustawZiarno(ZIARNO + 500 + i);
      const m = startMeczuZawodnika(s2); if (!m) continue;
      m.oczy = undefined; // czysty silnik kondycji: bez decyzji (pressing gracza zależy od wytrzymałości i dokłada własny koszt)
      const w = przebiegKondycji(R, s2, m, z.id, `90′ ${wersja} ${i + 1}`);
      if (w.k90 != null && minutyNaZywo(m, z.id) >= 90) { koniec[wersja].push(w.k90); gora90.push(95 - 10 * Math.min(1, wplywStylu(c).zmeczenie)); para[wersja][i] = w.k90; }
    }
  }
  R.info.push(`90′ (start 95%): wytrzymałość bazowa ${koniec.slaba.map((x) => Math.round(x)).join("/")}% (śr. ${sr(koniec.slaba).toFixed(1)}), +50 ${koniec.mocna.map((x) => Math.round(x)).join("/")}% (śr. ${sr(koniec.mocna).toFixed(1)})`);
  [...koniec.slaba, ...koniec.mocna].forEach((x, i) => { const g = gora90[i] ?? 85; if (x < 55 || x > g) R.dodaj(`90′: kondycja ${x.toFixed(1)}% poza realistycznym zakresem 55–${g.toFixed(1)}%`); });
  const wsp = Object.keys(para.slaba).filter((i) => para.mocna[+i] != null).map(Number);
  const pS = wsp.map((i) => para.slaba[i]), pM = wsp.map((i) => para.mocna[i]);
  if (wsp.length && sr(pM) <= sr(pS)) R.dodaj(`wytrzymałość nie chroni kondycji: +50 śr. ${sr(pM).toFixed(1)} ≤ bazowa ${sr(pS).toFixed(1)} (te same mecze: ${wsp.length})`);
  if (wsp.length < 2) R.dodaj(`za mało pełnych 90′ w obu wersjach do porównania w parach (${wsp.length}; bazowa ${koniec.slaba.length}, +50 ${koniec.mocna.length})`);
  // G3: menedżer „śledź zawodnika” — ta sama funkcja HUD i ten sam silnik kondycji
  { ustawZiarno(ZIARNO + 41);
    const s3 = nowaGra("Trener Oczu", SCIEZKI.find((x) => x.id === "krakow-i")!);
    const kid = s3.ligi[Math.min(3, s3.ligi.length - 1)].kluby[0]; rozpocznijKariere(s3, kid); s3.taktyka.auto = true;
    for (let d = 0; d < 40 && dzisiaj(s3).typ !== "mecz"; d++) dalejDzien(s3);
    const para = paraMojegoMeczu(s3);
    if (!para) R.dodaj("menedżer: brak meczu");
    else { const m = rozpocznijMeczNaZywo(s3, para[0], para[1]); const id = (m.dom.klubId === s3.mojKlub ? m.dom : m.gosc).naBoisku.find((x) => s3.zawodnicy[x]?.poz !== "BR")!;
      sledzZawodnika(m, id, "menedzer", false); const w = przebiegKondycji(R, s3, m, id, "menedżer");
      R.info.push(`menedżer „śledź zawodnika”: start ${w.start.toFixed(1)}%, 90′ ${w.k90 != null ? w.k90.toFixed(1) + "%" : "—"}`); }
  }
  R.koniec();
}

if (argv.includes("--odcisk")) { const tryb = arg("odcisk", "zawodnik") as "zawodnik" | "menedzer"; process.stdout.write("ODCISK " + przebieg(ZIARNO + 11, tryb).odc + "\n"); process.exit(0); }
console.log(`Tester łatki 2.0.3 (mecz z oczu zawodnika), ziarno ${ZIARNO}${SZYBKO ? ", szybko" : ""}`);
const t0 = performance.now();
decyzjeAtrybuty();
karne();
spojnoscKZ();
spojnoscMenedzer();
determinizmIParytet();
zapisWTrakcie();
kondycjaNaZywoTest();
tekstyMeczu();
parytetUI();
console.log(`\n${bledyRazem ? `✗ błędów: ${bledyRazem}` : "✓ bez błędów"} (${Math.round((performance.now() - t0) / 1000)} s)`);
process.exit(bledyRazem ? 1 : 0);
