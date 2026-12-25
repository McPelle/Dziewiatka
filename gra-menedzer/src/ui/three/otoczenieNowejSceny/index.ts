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
import * as THREE from "three";
import { zarejestrujHakOtoczenia, type KontekstOtoczenia, type OtoczenieSceny } from "../../mecz3d/haki";
import { przerwa as przerwaMeczu, type MeczLive } from "../../../engine/meczNaZywo";
import { dnaTla } from "../../../engine/dna";
import { nowyRezyserTrybun } from "../otoczenieMeczu/rezyserTrybun";
import { podlaczDzwiek3D } from "../../dzwiek/most3d";
import { scena3DNadaje } from "../zdarzenia3d";
import { oflagujTrybuny } from "../otoczenieMeczu/flagiKibicow";
import { krokOpraw, oprawyMeczu } from "../otoczenieMeczu/oprawyKibicow";
import { pozycjeRac, stworzRace, type Race } from "../zasoby/race";
import { zwolnijScene } from "../sprzatanie";
import { daneMeczu, ludzieOtoczenia } from "./ludzie";

/** flag widocznych na najniższej jakości (telefon): pierwsze z płotu młyna i barierki — jak limit profilu lekkiego */
const FLAG_LEKKO = 10;

export function otoczenieNowejSceny(k: KontekstOtoczenia): OtoczenieSceny | null {
  if (k.hala) return null; // hala / plaża — obiekt sesji 3 ma własne otoczenie
  const d = daneMeczu(k); if (!d) return null;
  const { scena, m } = k, { DL, SZ, pusto, derby, lekki, obrysMlyna, herbDom, herbGosc, sektorGosci } = d;
  const root = new THREE.Group(); root.name = "otoczenie-nowej-sceny"; scena.add(root);
  const ludzie = ludzieOtoczenia(k, root, d);

  // —— kibice: flagi z napisami, oprawy z planu meczu, race w młynie ——
  const uFlagi = { value: 0 };
  const flagi = pusto ? [] : oflagujTrybuny(root, { m, DL, SZ, uFlagi, herbDom, herbGosc, obrysMlyna, sektorGosci, ...(lekki ? { maks: { plot: 8, kije: 2 } } : {}) });
  const oprawy = oprawyMeczu(root, pusto ? [] : (m.oprawyPlan ?? []), { DL, SZ, herbDom, herbGosc, obrysMlyna });
  let race: Race | undefined, raceT = derby && m.min <= 1 ? 8 : 0, raceWidac = 0;
  // race w wersji bez światła punktowego: światło włączane z racami zmieniałoby liczbę świateł sceny (przebudowa shaderów, koszt piksela)
  if (!pusto) { race = stworzRace(pozycjeRac(lekki ? 24 : 60, obrysMlyna(), DL, SZ), lekki, { swiatlo: false, noc: !!k.noc }); race.grupa.visible = false; root.add(race.grupa); }
  let ostGd = m.gd, ostInc = (m.incydenty ?? []).length;
  let interwencja: THREE.Vector3 | null = null, interwencjaT = 0;
  const kam = new THREE.Vector3();
  // reżyser trybun (jak Mecz3D: otoczenieMeczu/rezyserTrybun — fala na dużych stadionach, latarki wieczorem, wychodzenie po meczu);
  // ruch kibiców liczy shader stadionu (stadion3d: grupa.userData.trybuny), emocje — ubiorStadionuMeczu (reakcjeTrybun3d)
  const trybuny = k.stadion.userData.trybuny as { fala?: (s: number) => void; latarki?: (w: boolean) => void; kibiceWychodza?: (u: number) => void } | undefined;
  const rezTryb = pusto || !trybuny ? null : nowyRezyserTrybun(d.otoP, dnaTla("inna", d.idM, 7));
  let nrKlatki = 0;
  // dźwięk boiska i reakcje trybun ze zdarzeń 3D (dzwiek/most3d — ten sam most co Mecz3D): nowa scena nadaje zdarzenia (szynaZdarzen),
  // więc relacja minutowa gra wtedy samo tło (relacja.ts: zdarzenia3DZywe) — bez tego mostu reakcji trybun nie było słychać.
  // Dźwięki reżysera trybun (kartki, koniec) nie idą osobno: te same reakcje daje scenariusz mostu (przestrzen/reakcje) — bez dublowania.
  // druga scena powtórki akcji nad meczem (sesja 4: KontekstOtoczenia.powtorkaAkcji) — bez dźwięku, inaczej dublowałaby mecz pod spodem;
  // gwizdki sędziego gra sama scena (gwizdek rdzenia) — ze scenariuszy reakcji bez gwizdków
  const odpDzwiek = (k as { powtorkaAkcji?: boolean }).powtorkaAkcji ? () => {} : (() => { const od = podlaczDzwiek3D({ derby, bezGwizdka: true }); scena3DNadaje(true); return () => { od(); scena3DNadaje(false); }; })();
  try { (globalThis as { __otoczenieNowejSceny?: unknown }).__otoczenieNowejSceny = { stan: () => ({ ...ludzie.stan(), oprawy: oprawy.length, race: !!race, raceT, flagi: root.children.length, trybuny: rezTryb?.log.slice(-10) ?? null }), wymus: (typ: string) => typ === "rozgrzewka" ? ludzie.wymusRozgrzewke() : typ === "race" ? void (raceT = 600) : rezTryb?.wymus(typ) }; } catch { /* diagnostyka */ }

  return {
    klatka(t, dt, { m: mm, kamera, powtorka }) {
      const mL = mm as MeczLive;
      uFlagi.value = t;
      if (rezTryb && trybuny) { const r = rezTryb.krok(dt, mL, { gra: !powtorka && !mL.koniec && mL.min > 0 && !przerwaMeczu(mL), wieczor: k.noc });
        if (++nrKlatki % 10 === 0) { trybuny.fala?.(r.fala); trybuny.latarki?.(r.latarki); trybuny.kibiceWychodza?.(r.wychodza); } rezTryb.dzwieki(); }
      kamera.getWorldPosition(kam);
      ludzie.klatka(dt, kam);
      // gol gospodarzy — race w młynie (jak Mecz3D); incydenty i zadyma — race, kordon policji / stewardów przy sektorze
      if (mL.gd > ostGd) raceT = Math.max(raceT, 7); ostGd = mL.gd;
      if (mL.zadyma && !mL.zadyma.koniec) { const z = mL.zadyma, zS = z.sektor === "gosci" ? -SZ / 2 - 8 : SZ / 2 + 8, xS = z.sektor === "gosci" ? DL / 2 - 10 : 0;
        if (["przepychanki", "starcie", "stewardzi", "policja", "opor", "wycofanie"].includes(z.faza)) { interwencja = new THREE.Vector3(xS, 0, Math.sign(zS) * (SZ / 2 + 5)); interwencjaT = Math.max(interwencjaT, 1.5); }
        if (z.faza === "opor" && raceT <= 0) raceT = 5; }
      if ((mL.incydenty ?? []).length > ostInc) {
        const inc = mL.incydenty![mL.incydenty!.length - 1]; ostInc = mL.incydenty!.length;
        const zSek = inc.sektor === "gosci" ? -SZ / 2 - 8 : SZ / 2 + 8, xSek = inc.sektor === "gosci" ? DL / 2 - 10 : 0;
        if (inc.typ === "race" && race) { raceT = 9; const pa = race.punkty.geometry.getAttribute("position") as THREE.BufferAttribute;
          if (inc.sektor !== "gosci") (pa.array as Float32Array).set(pozycjeRac(pa.count, obrysMlyna(), DL, SZ)); // gospodarze: w młynie, nie przed kamerą
          else for (let i = 0; i < pa.count; i++) pa.setXYZ(i, xSek - 12 + ((i * 7919) % 24), 3 + ((i * 31) % 15) / 10, zSek + Math.sign(zSek) * ((i * 13) % 8)); // klatka gości (rozrzut z indeksu — bez losowania)
          pa.needsUpdate = true; }
        interwencja = new THREE.Vector3(xSek, 0, Math.sign(zSek) * (SZ / 2 + 5)); interwencjaT = inc.opanowany ? 6 : 10;
      }
      if (interwencjaT > 0 && interwencja) { interwencjaT -= dt; ludzie.kordon(interwencja, dt); } else ludzie.kordon(null, dt);
      krokOpraw(oprawy, mL, dt, kam, (x) => { if (x.p.o.pirotechnika && race) raceT = Math.max(raceT, 8); });
      if (race) { raceT = Math.max(0, raceT - dt); raceWidac = raceT > 0 ? 9 : Math.max(0, raceWidac - dt); // dym wygasa ~8 s po zgaszeniu
        race.grupa.visible = raceWidac > 0; if (raceWidac > 0) race.aktualizuj(dt, raceT > 0); }
    },
    ustawJakosc(j, l) { ludzie.ustawJakosc(j, l); const lk = l || j <= 0; flagi.forEach((f, i) => { f.visible = !lk || i < FLAG_LEKKO; }); }, // spadek jakości w grze: na najniższym szczeblu postacie ławki / mediów zostają sylwetkami
    zwolnij() {
      try { odpDzwiek(); } catch { /* — */ }
      ludzie.dopnijWszystko(); root.removeFromParent(); // geometrie, materiały, tekstury, szkielety (wspólne zasoby modeli wgrają się ponownie — sprzatanie.ts)
      try { zwolnijScene(root); } catch { /* sprzątanie nie zatrzymuje zamknięcia sceny */ }
    },
  };
}

zarejestrujHakOtoczenia(otoczenieNowejSceny);
