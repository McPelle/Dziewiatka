// OTOCZENIE NOWEJ SCENY MECZU (2.1.24, sesja 7) — to, co miała stara scena three/Mecz3D, a nie ma nowa mecz3d/MeczGrany3D,
// PODŁĄCZONE z gotowych modułów starej sceny przez hak otoczenia sesji 4 (mecz3d/haki.zarejestrujHakOtoczenia), bez edycji sceny:
//  • ławki: krzesełka wiaty schowane, fotele z generatora ubioru (realizm3d/lawkaMeczu3d: wyposazenieLawkiMeczu, siedziskaLawki),
//    rezerwowi z m.dom/gosc.lawka (wygląd zawodnika wyglad3D, komplet z doboru strojów, kurtka z generatora ubioru — wierzchLawki),
//    trenerzy w strefie technicznej, lekarz i fizjoterapeuta, kierownik i asystent (osoby z karty sztabu, ubiór sztabu klubu);
//  • służby i ludzie przy boisku wg szczebla (otoczenieMeczu/plan: planOtoczeniaMeczu, miejscePodajacego; sceneria3d:
//    rekwizytyPrzyBoisku, aparatFoto): stewardzi / porządkowi, policja (kordon przy zadymie), ratownicy, radiowozy,
//    fotoreporterzy, podający piłki, gniazdowy — TRWAŁE OSOBY ŚWIATA (engine/ludzieSwiata: zapewnijLudziKlubu, postacSwiata,
//    osobaSwiata; ubiór z ui/ubiorOsob) — bez nowych imion i DNA;
//  • flagi kibiców z napisami (otoczenieMeczu/flagiKibicow — wydzielone ze starej sceny), oprawy z planu meczu m.oprawyPlan
//    (otoczenieMeczu/oprawyKibicow), race w młynie (zasoby/race: stworzRace, pozycjeRac) — start derbów, gol gospodarzy, oprawa
//    z pirotechniką, incydenty m.incydenty i opór przy m.zadyma.
// Budżet telefonu: służby zawsze jako sylwetki w instancjach (otoczenieMeczu/sylwetkiOsob — 4 wywołania rysowania na wszystkich);
// profil „pelny”: ławka, fotoreporterzy, podający i gniazdowy jako postacie w najniższym LOD (2), z daleka (> 45 m; niższa jakość
// — bliżej) sylwetki, a schowana postać odpięta od sceny (bez macierzy szkieletu co klatkę); poza — po kolei kilka na klatkę.
// Profil „lekki”: wszyscy jako sylwetki, mniej flag, race w wersji lekkiej (bez światła, mniej dymu); spadek jakości w grze do
// najniższej — flagi do limitu, bez radiowozów i stojaków. Hala / plaża: nic (null). Bez rnd() silnika — warianty z ziarna id.
import { wychodzenie3d, type Wychodzenie3D } from "../otoczenieMeczu/wychodzenie3d";
import { spadekPoPorazce, stawkaTabeli } from "../../../engine/generatorKibicow/okazje";
import { rezyserReakcji, type RezyserReakcji } from "../otoczenieMeczu/reakcjeTrybun";
import type { Zdarzenie } from "../../../engine/generatorKibicow/reakcje";
import { rokZalozeniaKlubu } from "../../../engine/generatorBrandinguLig/edycje";
import { ludzieHali } from "./ludzieHali";
import { rezyserZachowan } from "../otoczenieMeczu/zachowaniaKibicow";
import { raceNaPlocie } from "../otoczenieMeczu/kibiceNaPlocie";
import { uniformyTlumu } from "../stadion3d";
import * as THREE from "three";
import { zarejestrujHakOtoczenia, type KontekstOtoczenia, type OtoczenieSceny } from "../../mecz3d/haki";
import { przerwa as przerwaMeczu, type MeczLive } from "../../../engine/meczNaZywo";
import { dnaTla } from "../../../engine/dna";
import { nowyRezyserTrybun } from "../otoczenieMeczu/rezyserTrybun";
import { podlaczDzwiek3D } from "../../dzwiek/most3d";
import { scena3DNadaje } from "../zdarzenia3d";
import { oflagujTrybuny } from "../otoczenieMeczu/flagiKibicow";
import type { Oprawa, PokazOprawy } from "../../../engine/oprawy";
import type { PlotnaMeczu } from "../otoczenieMeczu/plotnaMlyna";
import { barwyKlubu } from "../../../data/barwy";
import { krokOpraw, oprawyMeczu } from "../otoczenieMeczu/oprawyKibicow";
import { napiecieSektora } from "../reakcjeTrybun3d";
import { U_WZROK } from "../zasoby/kibic3d";
import { akcjeKibicow } from "../otoczenieMeczu/akcjeKibicow";
import type { OprawaGen } from "../../../engine/generatorKibicow/typy";
import { pozycjeRac, stworzRace, type Race } from "../zasoby/race";
import { fajerwerki, pulapDachu, sektorZObrysu, zaslonaDymu, type Sektor3D } from "../fajerwerki3d";
import type { PirotechnikaOprawy } from "../../../engine/generatorKibicow/typy";
import { zwolnijScene } from "../sprzatanie";
import { teksturaNadrukow, teksturaTatuazy } from "../zasoby/ubiorKibicow";
import { krotka } from "../../../engine/generatorKibicow/tekst";
import type { Klub } from "../../../engine/types";
import { listyZOdleglosci } from "../lzejszaOdziez";
import { kibiceZBliska } from "../kibiceZBliska";
import { daneMeczu, herbKlubu, ludzieOtoczenia } from "./ludzie";
import "./gps"; // 2.1.26: kamizelka GPS zawodników (hak postaci — jak Mecz3D)

/** flag widocznych na najniższej jakości (telefon): pierwsze z płotu młyna i barierki — jak limit profilu lekkiego */
const FLAG_LEKKO = 10;
/** kroki budowy postaci z bliska (start sceny porcjami: ~40–50 postaci po ~50 ms — ok. 2 s, czyli ~10 kroków po 180 ms) */
const KROKI_POSTACI = 20; // w tym kawałki mapy skóry przy pierwszej postaci w sesji (puste kroki ~0 ms)

/** ilu kibiców naraz jest modelem zawodnika na szczeblach jakości 0–3 (telefon zwykle 2): zbliżenie na trybunę najwyżej ok. 25% cięższe od kadru meczowego */
const LIMIT_Z_BLISKA = [6, 8, 10, 24];
/** hala i plaża: trybuna jest tuż przy kamerze, bliższy model ma cały pierwszy plan */
const LIMIT_HALA = [6, 16, 16, 16];
/** wysokość kadru w pikselach (próg „z bliska” dla kibiców) */
const wysKadru = () => (typeof window === "undefined" ? 700 : window.innerHeight || 700);
/** nazwa klubu i herb na koszulkach kibiców (tłum i kibice z bliska — wspólny uniform materiału) */
function nadrukiKoszulek(k: KontekstOtoczenia): () => void {
  if (typeof document === "undefined") return () => {};
  const opis = (id: string, i: 0 | 1) => { const q = k.s.kluby[id] as Klub | undefined, f = k.druzyny?.[i]; if (q) return { tekst: krotka(q), nazwa: krotka(q), miasto: q.miasto, rok: rokZalozeniaKlubu(q), herb: herbKlubu(q), barwy: barwyKlubu(q.nazwa) as [string, string] };
    return { tekst: f ? krotka({ nazwa: f.nazwa.replace(/\b(futsal|beach|soccer|team|sekcja|plaża|plażowa|BSC?|FS)\b/gi, " ").replace(/\s+/g, " ").trim() || f.nazwa, miasto: f.miasto ?? "" }) : "", nazwa: f?.nazwa ?? "", miasto: f?.miasto ?? undefined, rok: f ? rokZalozeniaKlubu({ nazwa: f.nazwa } as Klub) : undefined, herb: f?.herb ?? undefined, barwy: (f ? barwyKlubu(f.nazwa) : ["#ffffff", "#222222"]) as [string, string] }; }; let t: THREE.Texture | null = null, tt: THREE.Texture | null = null;
  try { const o = { dom: opis(k.m.dom.klubId, 0), gosc: opis(k.m.gosc.klubId, 1) }; t = teksturaNadrukow(o); if (!k.hala) tt = teksturaTatuazy(o, k.profil === "lekki"); /* KS5: w hali i na plaży nie ma postaci z tatuażami klubowymi */ } catch { return () => {}; }
  const ust = new Set<THREE.IUniform>(); k.stadion.traverse((o) => { const u = ((o as THREE.Mesh).material as THREE.Material | undefined)?.userData?.kibic3d?.barwy?.uNadr as THREE.IUniform | undefined; if (u && !ust.has(u)) { ust.add(u); u.value = t; const b = ((o as THREE.Mesh).material as THREE.Material).userData.kibic3d.barwy; if (b.uTatu && tt) b.uTatu.value = tt; } }); return () => { t?.dispose(); tt?.dispose(); };
}
/** Po meczu odpina uchwyt diagnostyki: jego domknięcia trzymały w pamięci całą scenę aż do następnego meczu. `swoj` — tylko gdy uchwyt nadal jest nasz. */
const bezDiagnostyki = (n: string, swoj?: unknown) => { const g = globalThis as Record<string, unknown>; if (swoj === undefined || g[n] === swoj) g[n] = undefined; };
/** 2.2.0: hala i plaża — najbliżsi kibice jako model zawodnika (jak na stadionie) */
function kibiceHali(k: KontekstOtoczenia): OtoczenieSceny | null {
  if (k.powtorkaAkcji) return null;
  const kb = kibiceZBliska(k.stadion, k.scena, { klucz: `hala-${k.m.dom.klubId}`, lekka: k.profil === "lekki", osob: 16, bezElity: true }); kb.ustawLimit(LIMIT_HALA[Math.max(0, Math.min(3, k.jakosc))]); let i = 0, nrL = 0; const krok = () => { if (i < kb.kroki.length) kb.kroki[i++](); };
  const zdejmijNadruki = nadrukiKoszulek(k);
  const bb = new THREE.Group(); k.scena.add(bb); // KS5: hala i plaża bez bębna, młyna, rac i opraw
  try { (globalThis as { __kibiceZBliska?: unknown }).__kibiceZBliska = kb.stan; (globalThis as { __reakcjaHali?: unknown }).__reakcjaHali = (...a: Parameters<typeof rea.wymus>) => rea.wymus(...a); } catch { /* diagnostyka */ }
  const obs = ludzieHali(k, bb); let j = 0; const krokO = () => { if (j < obs.kroki.length) obs.kroki[j++](); }; // stewardzi, fotoreporterzy i operator przy boisku (G137)
  const nz = (i: 0 | 1) => k.druzyny?.[i]?.nazwa ?? k.s.kluby[i ? k.m.gosc.klubId : k.m.dom.klubId]?.nazwa ?? "", rea = rezyserReakcji({ stadion: k.stadion, dom: nz(0), gosc: nz(1), mecz: `hala|${k.s.sezon}|${k.s.kolejka ?? 0}|${nz(0)}-${nz(1)}`, stawka: 0.3, derby: false, spokojnie: true, dysc: k.scena.getObjectByName("arenaFP") ? "plaza" : "hala" }); // EM1: zwykli kibice, spokojniej
  let mT = k.m; /* mecz w tej chwili (podaje klatkaPrzed) — podpis `klatka` bez zmian, trafiają w niego łatki nowego meczu */
  const kroki = [...kb.kroki.map(() => krok), ...obs.kroki.map(() => krokO)];
  return { kroki, klatka(_t, dt, { kamera, pilka, powtorka }) { while (i < kb.kroki.length) krok(); while (j < obs.kroki.length) krokO(); obs.klatka(dt, kamera, powtorka ? undefined : pilka); obs.koniecPokazu(); if (!powtorka) rea.krok(dt, { gd: mT.gd, gg: mT.gg, min: mT.min, koniec: !!mT.koniec }); if (nrL++ % (nrL < 240 ? 12 : 120) === 0) listyZOdleglosci(k.scena); kb.klatka(kamera, dt, wysKadru(), pilka); }, ustawJakosc(j) { kb.ustawLimit(LIMIT_HALA[Math.max(0, Math.min(3, j))]); }, klatkaPrzed: (t, dt, { m, kamera }) => { mT = m ?? mT; obs.przed(t, dt, kamera); }, zwolnij: () => { rea.zwolnij(); bezDiagnostyki("__reakcjaHali"); bezDiagnostyki("__kibiceZBliska", kb.stan); kb.zwolnij(); obs.zwolnij(); zdejmijNadruki(); bb.removeFromParent(); try { zwolnijScene(bb); } catch { /* — */ } bb.clear(); kroki.length = 0; } };
}

export function otoczenieNowejSceny(k: KontekstOtoczenia): OtoczenieSceny | null {
  if (k.hala) return kibiceHali(k); // hala / plaża — obiekt sesji 3 ma własne otoczenie; stąd tylko kibice z bliska
  const d = daneMeczu(k); if (!d) return null;
  const { scena, m } = k, { DL, SZ, pusto, derby, lekki, obrysMlyna, herbDom, herbGosc, sektorGosci } = d;
  const root = new THREE.Group(); root.name = "otoczenie-nowej-sceny"; scena.add(root);
  // 2.1.25 (start sceny, prośba S4: najdłuższe zadanie po GRAJ < 1,5 s): budowa w krokach `kroki` — scena wykonuje je między
  // `await porcja()`; gdy scena ich nie wykona (starsza wersja), pierwsza klatka dokończy resztę (jak dawniej, jedno zadanie).
  let ludzie: ReturnType<typeof ludzieOtoczenia> | null = null;
  // —— kibice: flagi z napisami, oprawy z planu meczu, race w młynie ——
  const uFlagi = { value: 0 };
  let plotna: PlotnaMeczu | undefined, flagi: THREE.Object3D[] = [], oprawy: ReturnType<typeof oprawyMeczu> = [];
  let plotR: ReturnType<typeof raceNaPlocie> = null; let race: Race | undefined, raceT = derby && m.min <= 1 ? 8 : 0, raceWidac = 0, raceZa = 0, raceNa = 0, srodkiT = 0, srodki: { dym?: string; stroboskopy?: boolean } | undefined;
  // G38: przedstawienie po zwinięciu płótna — fajerwerki, dym, race; każdy etap zaczyna się, gdy poprzedni trwa
  let fajer: ReturnType<typeof fajerwerki> | undefined, zaslona: ReturnType<typeof zaslonaDymu> | undefined, pokaz: { p: PirotechnikaOprawy; s: Sektor3D; pulap: number | null; t: number; gosc: boolean; bylo: Set<string>; barwy: string[] } | null = null, pulapDom: number | null | undefined;
  const zacznijPokaz = (p: PirotechnikaOprawy, gosc: boolean, barwy: string[]) => { const ob = obrysMlyna(), s: Sektor3D | null = gosc ? { sr: new THREE.Vector3(d.zg * (DL / 2 - 10), 4, -SZ / 2 - 8), wzdluz: new THREE.Vector3(1, 0, 0), kuBoisku: new THREE.Vector3(0, 0, 1), szer: 22, glab: 8, dol: 2, gora: 8 } : ob ? sektorZObrysu(ob, DL, SZ) : null; if (!s || !race) return;
    const pulap = gosc ? pulapDachu(k.stadion, s) : pulapDom === undefined ? (pulapDom = pulapDachu(k.stadion, s)) : pulapDom; pokaz = { p, s, pulap, t: 0, gosc, bylo: new Set(), barwy }; ustawRaceW(gosc); race.ustawIle(Math.max(gosc ? 4 : 6, Math.min(lekki ? 24 : 60, p.race))); };
  /** race w młynie gospodarzy albo w klatce gości (rozrzut z indeksu — bez losowania) */
  const ustawRaceW = (gosc: boolean) => { if (!race) return; const pa = race.punkty.geometry.getAttribute("position") as THREE.BufferAttribute; if (!gosc) (pa.array as Float32Array).set(pozycjeRac(pa.count, obrysMlyna(), DL, SZ)); else for (let i = 0; i < pa.count; i++) pa.setXYZ(i, d.zg * (DL / 2 - 22 + ((i * 7919) % 24)), 3 + ((i * 31) % 15) / 10, -SZ / 2 - 8 - ((i * 13) % 8)); pa.needsUpdate = true; };
  /** grupa najpierw się maskuje, race zapala po chwili (`za` s) */
  const odpal = (ile: number, za = 1.8) => { if (raceT > 0) raceT = Math.max(raceT, ile); else { raceNa = Math.max(raceNa, ile); if (raceZa <= 0) raceZa = za; } };
  let ostGd = m.gd, ostInc = (m.incydenty ?? []).length;
  let interwencja: THREE.Vector3 | null = null, interwencjaT = 0;
  const kam = new THREE.Vector3();
  // 2.2.0: najbliżsi kamery kibice — ten sam model co zawodnicy (three/kibiceZBliska); dalej tłum w instancjach
  const kbl = pusto || k.powtorkaAkcji ? null : kibiceZBliska(k.stadion, root, { klucz: d.idM, lekka: lekki, osob: k.jakosc >= 3 ? 24 : 10 });
  // akcje kibiców ze starej sceny: transparent, dron / balony / kukła / dach, pirotechnicy, armatka, wtargnięcie (otoczenieMeczu/akcjeKibicow)
  const akcje = akcjeKibicow(k, root, d, uFlagi); let ostZmian = m.zmianyLog?.length ?? 0;
  kbl?.ustawLimit(LIMIT_Z_BLISKA[Math.max(0, Math.min(3, k.jakosc))]);
  let wyj3d: Wychodzenie3D | null = null, ulWyj = 0, ulWym = 0; const kamWyj = new THREE.Vector3(); // EM1: schodzenie z trybun po schodach
  // reżyser trybun (jak Mecz3D: otoczenieMeczu/rezyserTrybun — fala na dużych stadionach, latarki wieczorem, wychodzenie po meczu);
  // ruch kibiców liczy shader stadionu (stadion3d: grupa.userData.trybuny), emocje — ubiorStadionuMeczu (reakcjeTrybun3d)
  const trybuny = k.stadion.userData.trybuny as { fala?: (s: number) => void; latarki?: (w: boolean) => void; kibiceWychodza?: (u: number) => void } | undefined;
  let rezReak: RezyserReakcji | null = null, rezTryb: ReturnType<typeof nowyRezyserTrybun> | null = null, rezZach: ReturnType<typeof rezyserZachowan> | null = null, szalUklad = false;
  let nrL = 0, nrKlatki = 0, jakosc: [number, boolean] | null = null, zwolnione = false;
  let odpDzwiek = () => {}, zdejmijNadruki = () => {};
  const kroki: (() => void)[] = [
    () => { ludzie = ludzieOtoczenia(k, root, d); if (jakosc) ludzie.ustawJakosc(...jakosc); },
    // postacie z bliska (ławki, sztab, służby, media, gniazdowy) — po ~180 ms na krok; ostatni dokańcza resztę
    ...Array.from({ length: KROKI_POSTACI }, (_, i) => () => { ludzie?.zbudujPostacie(i === KROKI_POSTACI - 1 ? Infinity : 180); }),
    ...(kbl?.kroki ?? []),
    () => { zdejmijNadruki = pusto ? () => {} : nadrukiKoszulek(k); },
    () => { const kl = { dom: k.s.kluby[m.dom.klubId], gosc: k.s.kluby[m.gosc.klubId] }; flagi = pusto ? [] : oflagujTrybuny(root, { m, DL, SZ, uFlagi, herbDom, herbGosc, obrysMlyna, sektorGosci, zg: d.zg, ...(lekki ? { maks: { plot: 8, kije: 2 } } : {}), plotna: { stadion: k.stadion, lekki, ziarno: d.idM, barwyDom: barwyKlubu(kl.dom.nazwa), barwyGosc: barwyKlubu(kl.gosc.nazwa), klubDom: kl.dom.nazwa, klubGosc: kl.gosc.nazwa, miastoDom: kl.dom.miasto, miastoGosc: kl.gosc.miasto, herbKlubu: (n) => { const x = Object.values(k.s.kluby).find((q) => q?.nazwa === n); return x ? herbKlubu(x) : undefined; } }, naPlotna: (p) => { plotna = p; } }); if (jakosc) ustawFlagi(...jakosc); },
    ...akcje.kroki,
    () => { oprawy = oprawyMeczu(root, pusto ? [] : (m.oprawyPlan ?? []), { DL, SZ, herbDom, herbGosc, obrysMlyna, tkanina: { stadion: k.stadion, uCzas: uFlagi, noc: !!k.noc } }); },
    // race w wersji bez światła punktowego: światło włączane z racami zmieniałoby liczbę świateł sceny (przebudowa shaderów, koszt piksela)
    () => { if (!pusto) { race = stworzRace(pozycjeRac(lekki ? 24 : 60, obrysMlyna(), DL, SZ), lekki, { swiatlo: false, noc: !!k.noc }); race.ustawIle(Math.max(6, Math.round((m.kultura?.dom.pirotechnika ?? 0.5) * 70))); race.grupa.visible = false; root.add(race.grupa); const U = uniformyTlumu(); U.uPlotK.value = derby ? 0.6 : 0.08 + 0.4 * (m.kultura?.dom.pirotechnika ?? 0.5); /* SW3: ile osób wchodzi na płot w spokojnej chwili — derby i gorętsze trybuny więcej */ plotR = raceNaPlocie(k.stadion, lekki, !!k.noc, [barwyKlubu(k.s.kluby[m.dom.klubId]?.nazwa ?? ""), barwyKlubu(k.s.kluby[m.gosc.klubId]?.nazwa ?? "")]); if (plotR) root.add(plotR.grupa); } },
    () => {
      if (!pusto) { const dn = k.s.kluby[m.dom.klubId]?.nazwa ?? "", gn = k.s.kluby[m.gosc.klubId]?.nazwa ?? "", pn = m.puchar?.nazwa ?? "", fin = /finał/i.test(pn) && !/pół|ćwierć|1\//i.test(pn); let tab: string | null = null; try { const a = k.s.kluby[m.dom.klubId], b = k.s.kluby[m.gosc.klubId]; tab = a && b ? stawkaTabeli(k.s, a, b) : null; } catch { /* mecz spoza ligi */ }; rezReak = rezyserReakcji({ stadion: k.stadion, dom: dn, gosc: gn, mecz: `${k.s.sezon}|${k.s.kolejka ?? 0}|${m.puchar?.nazwa ?? "liga"}|${dn}-${gn}`, stawka: m.puchar ? (fin ? 1 : 0.6) : tab ? 0.7 : 0.3, derby, awansDom: fin, spadekDom: !m.puchar && spadekPoPorazce(k.s, m.dom.klubId), spadekGosc: !m.puchar && spadekPoPorazce(k.s, m.gosc.klubId) }); }
      if (!pusto && trybuny && !k.powtorkaAkcji) wyj3d = wychodzenie3d(k.stadion);
      rezTryb = pusto || !trybuny ? null : nowyRezyserTrybun(d.otoP, dnaTla("inna", d.idM, 7)); if (!pusto && trybuny) rezZach = rezyserZachowan({ dom: k.s.kluby[m.dom.klubId]?.nazwa ?? "", gosc: k.s.kluby[m.gosc.klubId]?.nazwa ?? "", nr: k.s.sezon * 97 + (k.s.kolejka ?? 0), srodekD: 0, srodekG: -SZ / 2 + 8 });
      // dźwięk boiska i reakcje trybun ze zdarzeń 3D (dzwiek/most3d — ten sam most co Mecz3D): nowa scena nadaje zdarzenia (szynaZdarzen),
      // więc relacja minutowa gra wtedy samo tło (relacja.ts: zdarzenia3DZywe) — bez tego mostu reakcji trybun nie było słychać.
      // Dźwięki reżysera trybun (kartki, koniec) nie idą osobno: te same reakcje daje scenariusz mostu (przestrzen/reakcje) — bez dublowania.
      // druga scena powtórki akcji nad meczem (sesja 4: KontekstOtoczenia.powtorkaAkcji) — bez dźwięku, inaczej dublowałaby mecz pod spodem;
      // gwizdki sędziego gra sama scena (gwizdek rdzenia) — ze scenariuszy reakcji bez gwizdków
      if (!(k as { powtorkaAkcji?: boolean }).powtorkaAkcji) { const od = podlaczDzwiek3D({ derby, bezGwizdka: true }); scena3DNadaje(true); odpDzwiek = () => { od(); scena3DNadaje(false); }; }
      try { (globalThis as { __otoczenieNowejSceny?: unknown }).__otoczenieNowejSceny = { stan: () => ({ ...ludzie!.stan(), plotna: plotna?.stan(), kibiceZBliska: kbl?.stan(), akcje: { ...akcje.stan(), raceT: +raceT.toFixed(1), raceZa: +raceZa.toFixed(1), interwencja: interwencja?.toArray() }, oprawy: oprawy.length, zachowania: rezZach?.stan(), reakcje: rezReak?.stan(), plot: plotR?.stan(), race: !!race, raceT, flagi: root.children.length, trybuny: rezTryb?.log.slice(-10) ?? null }), wyjdz: (u: number) => { ulWym = u; }, wychodzenie: (n = 0) => { for (let q = 0; q < n; q++) wyj3d?.klatka(0.1, kamWyj, ulWym); return wyj3d?.stan(); }, reakcja: (z: Zdarzenie, zGosci?: boolean, nr?: number, min?: number, /** ile sekund temu */ po?: number) => rezReak?.wymus(z, zGosci, nr, min, po), uklad: (id: string, gosc?: boolean) => rezZach?.wymus(id, gosc), zgasRace: () => { raceT = raceZa = raceNa = raceWidac = 0; pokaz = null; if (race) race.grupa.visible = false; }, rzucPiro: akcje.rzucPiro, rzucW: akcje.rzucW, pilot: akcje.pilot, przewinPiro: akcje.przewinPiro, srodki: (x: typeof srodki) => { srodki = x; srodkiT = 60; odpal(30, 1); }, pokaz: (p: PirotechnikaOprawy, gosc = false) => { pokaz = null; zacznijPokaz(p, gosc, barwyKlubu(k.s.kluby[m.dom.klubId].nazwa)); }, stanPokazu: () => ({ t: pokaz?.t, pulap: pokaz?.pulap, fajer: fajer?.trwa(), dym: zaslona?.moc() }), schowajOprawy: () => { for (const x of oprawy) x.p = { ...x.p, min: -99 }; }, oprawa: (o: Oprawa) => { oprawy.push(...oprawyMeczu(root, [{ o, sektor: "gospodarzy", min: m.min } as PokazOprawy], { DL, SZ, herbDom, herbGosc, obrysMlyna, tkanina: { stadion: k.stadion, uCzas: uFlagi, noc: !!k.noc } })); }, plachty: () => oprawy.map((x) => (x.mesh.material as THREE.MeshLambertMaterial).map?.image as HTMLCanvasElement | undefined), sekt: () => oprawy.map((x) => x.sekt?.stan() ?? null), race: (n: number) => { race?.ustawIle(n); raceT = 40; }, wymus: (typ: string) => typ === "rozgrzewka" ? ludzie!.wymusRozgrzewke() : typ === "race" ? void (raceT = 600) : typ === "jakoscOprawy" ? (k.stadion.userData.oprawaStadionu as { ustawJakosc?: (j: number, l: boolean) => void } | undefined)?.ustawJakosc?.(3, false) : rezTryb?.wymus(typ) }; } catch { /* diagnostyka */ }
    },
  ];
  let nastepny = 0;
  /** wykonaj kolejny krok budowy; false — wszystko gotowe (albo scena zamknięta) */
  const krok = () => { if (zwolnione || nastepny >= kroki.length) return false; kroki[nastepny++](); return true; };
  const ustawFlagi = (j: number, l: boolean) => { const lk = l || j <= 0; flagi.forEach((f, i) => { f.visible = !lk || i < FLAG_LEKKO; }); };

  const wynik: OtoczenieSceny & { kroki: (() => void)[] } = {
    // kroki budowy dla sceny (S4: wykonywane między await porcja()); każdy wywołany raz, w kolejności — tu przez krok()
    kroki: kroki.map(() => () => { krok(); }),
    klatkaPrzed(t, dt, { m: mm, kamera }) { const q = (globalThis as { __kameraPrzed?: { poz: [number, number, number]; cel: [number, number, number] } }).__kameraPrzed; if (q) { kamera.position.set(...q.poz); kamera.lookAt(...q.cel); kamera.updateMatrixWorld(); } /* studio */ if (ludzie && akcje) akcje.przed(mm, t, dt, kamera, ludzie); },
    klatka(t, dt, { m: mm, kamera, powtorka, pilka }) {
      while (krok()); // scena nie wykonała kroków — dokończ przed pierwszą klatką
      if (!ludzie) return;
      const mL = mm as MeczLive;
      uFlagi.value = t;
      if (rezReak && !powtorka) rezReak.krok(dt, { gd: mL.gd, gg: mL.gg, min: mL.min, koniec: !!mL.koniec }); /* EM1 */
      if (rezTryb && trybuny) { const r = rezTryb.krok(dt, mL, { gra: !powtorka && !mL.koniec && mL.min > 0 && !przerwaMeczu(mL), wieczor: k.noc });
        if (++nrKlatki % 10 === 0) { trybuny.fala?.(r.fala); trybuny.latarki?.(r.latarki); trybuny.kibiceWychodza?.((ulWyj = Math.max(ulWym, r.wychodza, rezReak?.wychodza() ?? 0))); } wyj3d?.klatka(dt, kamera.getWorldPosition(kamWyj), ulWyj); rezTryb.dzwieki(); }
      if (rezZach && !powtorka) { const U = uniformyTlumu(); rezZach.krok(dt, { gra: !przerwaMeczu(mL), gd: mL.gd, gg: mL.gg, min: mL.min, doping: U.uDoping.value > 0.1 || mL.min === 0, gosc: U.uDopingG.value > 0.1, szaliki: (wl) => { szalUklad = wl; if (wl) U.uSzal.value = 1; }, race: (g) => { odpal(18); if (g) ustawRaceW(true); }, oprawa: (U.uSzal.value > 0.5 && !szalUklad) || oprawy.some((x) => (x.sekt?.stan() ?? 0) > 0.02) }); }
      kamera.getWorldPosition(kam);
      ludzie.klatka(dt, kam, kamera, powtorka ? undefined : pilka);
      if (nrL++ % (nrL < 240 ? 12 : 120) === 0) listyZOdleglosci(scena); // odzież i stopy: krótsze listy trójkątów z daleka i w cieniu
      kbl?.klatka(kamera, dt, wysKadru(), pilka);
      // gol gospodarzy — race w młynie (jak Mecz3D); incydenty i zadyma — race, kordon policji / stewardów przy sektorze
      if (mL.gd > ostGd) raceT = Math.max(raceT, 7); ostGd = mL.gd;
      if (mL.zadyma && !mL.zadyma.koniec) { const z = mL.zadyma, zS = z.sektor === "gosci" ? -SZ / 2 - 8 : SZ / 2 + 8, xS = z.sektor === "gosci" ? d.zg * (DL / 2 - 10) : 0;
        if (["przepychanki", "starcie", "stewardzi", "policja", "opor", "wycofanie"].includes(z.faza)) { interwencja = new THREE.Vector3(xS, 0, Math.sign(zS) * (SZ / 2 + 4)); /* szereg metr od muru; awanturnicy po drugiej stronie, w dolnych rzędach */ interwencjaT = Math.max(interwencjaT, 1.5); napiecieSektora(z.sektor === "gosci" ? "gosc" : "dom", 0.9); }
        if (z.faza === "opor" && raceT <= 0) raceT = 5; }
      if ((mL.incydenty ?? []).length > ostInc) {
        const inc = mL.incydenty![mL.incydenty!.length - 1]; ostInc = mL.incydenty!.length;
        const zSek = inc.sektor === "gosci" ? -SZ / 2 - 8 : SZ / 2 + 8, xSek = inc.sektor === "gosci" ? d.zg * (DL / 2 - 10) : 0;
        if (inc.typ === "race" && race) { odpal(9); ustawRaceW(inc.sektor === "gosci"); /* gospodarze: w młynie, nie przed kamerą */ }
        interwencja = new THREE.Vector3(xSek, 0, Math.sign(zSek) * (SZ / 2 + 5)); interwencjaT = inc.opanowany ? 6 : 10;
      }
      if (interwencjaT > 0 && interwencja) { interwencjaT -= dt; ludzie.kordon(interwencja, dt); } else ludzie.kordon(null, dt);
      krokOpraw(oprawy, mL, dt, kam, (x, zRacami) => { napiecieSektora(x.p.sektor === "gosci" ? "gosc" : "dom", 0.8); if (zRacami && x.p.o.pirotechnika && race) { const pr = (x.p.o as Partial<OprawaGen>).render?.pirotechnika; if (pr) zacznijPokaz(pr, x.p.sektor === "gosci", x.p.o.kolory); else odpal(14, 2); } /* sektorówka nad sektorem, płótno schodzi, dopiero race */ });
      if ((raceT > 0 || raceZa > 0 || pokaz) && oprawy.some((x) => x.p.sektor !== "gosci" && (x.sekt?.stan() ?? 0) > 0.02)) { if (pokaz && !pokaz.gosc) pokaz = null; if (!pokaz) { raceT = Math.min(raceT, 0.4); raceZa = raceNa = 0; } } /* gol albo druga oprawa w trakcie: nad rozłożonym płótnem żadnych rac ani dymu */
      // zmiany w niższych ligach: kierownik podnosi ręczną tabliczkę (z tablicą elektroniczną — sędzia techniczny)
      while (ostZmian < (mL.zmianyLog?.length ?? 0)) { const x = mL.zmianyLog[ostZmian++]; if (d.otoP.tablicaZmian === "reczna") ludzie.tabliczka(x.klubId === mL.dom.klubId ? "dom" : "gosc", String(k.s.zawodnicy[x.schodzi]?.numer ?? ""), String(k.s.zawodnicy[x.wchodzi]?.numer ?? "")); }
      if (pokaz) { const q = pokaz, kol = q.p.kolej ?? ["race"], od = (e: "fajerwerki" | "dym" | "race") => { const i = kol.indexOf(e as never); return i < 0 ? Infinity : i === 0 ? 0 : kol[0] === "fajerwerki" ? (e === "dym" ? 4 : kol.length > 2 ? 7 : 4.5) : 2.5; }; q.t += dt; const raz = (e: string, kiedy: number, f: () => void) => { if (!q.bylo.has(e) && q.t >= kiedy) { q.bylo.add(e); f(); } };
        raz("fajerwerki", od("fajerwerki"), () => { fajer ??= fajerwerki(18, lekki); if (!fajer.obj.parent) root.add(fajer.obj); fajer.start(q.s, q.p.fajerwerki ?? 6, q.barwy, q.pulap); });
        raz("zaslona", Math.min(od("dym"), od("race") + 2), () => { if (q.p.race < 12 && !q.p.dym) return; zaslona ??= zaslonaDymu(lekki, !!k.noc); if (!zaslona.obj.parent) root.add(zaslona.obj); zaslona.ustaw(q.s, q.pulap, q.p.dym, !!q.p.przerwa); });
        raz("race", od("race"), () => { srodki = { dym: q.p.dym, stroboskopy: q.p.stroboskopy }; odpal(Math.max(14, Math.min(26, (q.p.czas ?? 30) * 0.5)), 2); }); if (q.t > 70) pokaz = null; }
      fajer?.krok(dt); zaslona?.krok(dt, !!pokaz && pokaz.bylo.has("zaslona") && (raceT > 0 || raceZa > 0 || pokaz.t < 9), raceT > 0);
      if (raceZa > 0) { raceZa -= dt; if (raceZa <= 0) { raceT = Math.max(raceT, raceNa); raceNa = 0; } }
      const zak = akcje.klatka({ t, dt, m: mL, kam, kamera, ludzie, raceT, raceZa, srodki, race: race?.punkty.geometry.getAttribute("position") as THREE.BufferAttribute | undefined, pilka: powtorka ? undefined : pilka }).race; if (zak > 0) odpal(zak);
      if (raceT <= 0 && raceZa <= 0) { if ((srodkiT -= dt) <= 0) srodki = undefined; } else srodkiT = 6;
      if (szalUklad) uniformyTlumu().uSzal.value = 1; else { const wz = U_WZROK.value.w, uS = uniformyTlumu().uSzal; if (((wz > 2 && wz < 4) || rezReak?.szaliki()) && uS.value < 0.3) uS.value = 0.4; else if (rezReak?.smutek() && uS.value < 0.3) uS.value = -1; else if (uS.value === 0.4 || uS.value < 0) uS.value = 0; } /* krokOpraw wyżej zeruje */ if (raceT > 0) napiecieSektora("dom", 0.5); if (plotR) { const U = uniformyTlumu(); plotR.klatka({ t: U.uCzas.value, dt, pali: raceT > 0, gosc: !!pokaz?.gosc, golD: U.uGolD.value, golG: U.uGolG.value, k: U.uPlotK.value }); }
      if (race) { raceT = Math.max(0, raceT - dt); raceWidac = raceT > 0 ? 9 : Math.max(0, raceWidac - dt); // dym wygasa ~8 s po zgaszeniu
        race.grupa.visible = raceWidac > 0; if (raceWidac > 0) race.aktualizuj(dt, raceT > 0); }
    },
    ustawJakosc(j, l) { jakosc = [j, l]; ludzie?.ustawJakosc(j, l); ustawFlagi(j, l); kbl?.ustawLimit(LIMIT_Z_BLISKA[Math.max(0, Math.min(3, j))]); }, // spadek jakości w grze: na najniższym szczeblu postacie ławki / mediów zostają sylwetkami
    zwolnij() {
      zwolnione = true;
      try { odpDzwiek(); } catch { /* — */ }
      bezDiagnostyki("__otoczenieNowejSceny"); rezReak?.zwolnij(); rezZach?.koniec(); /* hala i plaża po tym meczu: bez układów */ zdejmijNadruki(); kbl?.zwolnij(); akcje.zwolnij(); ludzie?.dopnijWszystko(); root.removeFromParent(); // geometrie, materiały, tekstury, szkielety (wspólne zasoby modeli wgrają się ponownie — sprzatanie.ts)
      try { zwolnijScene(root); } catch { /* sprzątanie nie zatrzymuje zamknięcia sceny */ } root.clear(); wynik.kroki?.splice(0); /* kroki budowy trzymały w domknięciach całe otoczenie */
    },
  };
  return wynik;
}

zarejestrujHakOtoczenia(otoczenieNowejSceny);
