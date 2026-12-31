// UBIÓR STADIONU MECZU (sesja 7) — wszystko, co scena meczu zakłada na stadion wg rozgrywek, w JEDNYM miejscu dla obu scen
// (stary Mecz3D i nowa MeczGrany3D sesji 4). Te same źródła co dotąd w Mecz3D, nic nowego nie jest wymyślane:
//  • reklamy i „czysty stadion” (sponsorzyStadionu3d.ustawMeczReklam + reklamyStadionu/bandyTV.planBandTV: UEFA SIR 2025
//    art. 8.01 i 8.04, PP od 1/4 — reguły i źródła w engine/reklamyStadionu);
//  • rodzaj tablicy wyników ze szczebla (realizmMeczu.oprawaMeczuLive → telebim / elektroniczna / ręczna / brak);
//  • oprawa stadionu wg rozgrywek (engine/oprawaStadionu → oprawaStadionu3d: tablica centralna, łuk, postument, koło, flagi,
//    owijki, kubiki, akredytacje), piłka meczu i piłka zimowa (engine/pilki, realizmMeczu.pilkaZimowaMeczu);
//  • sprzęt realizacji TV przy boisku (sprzetRealizacji3d: kamery wg UEFA zał. E i SIR art. 5, liczba ze szczebla);
//  • plansza rozgrywek na bandach LED (wyjście drużyn, 2. połowa, doliczony czas ligi) i treść tablicy (zegar ze stanBelki).
// Logo rozgrywek — to samo co belka TV (ui/logoOprawy); nigdy logotypów nadawców.
//
// Użycie (dwa kroki, bo reklamy muszą być ustawione na czas budowy stadionu):
//   const ub = przygotujUbiorStadionu(s, m);                               // przed zbudujStadion
//   const stad = zbudujStadion(s, ub.obiekt(kd), { ...opcje, tablica: ub.tablica });
//   const ubior = ub.zaloz(scena, stad, { lekka, pogoda });                // zaraz po (zdejmuje kontekst reklam)
//   klatka: ubior.klatka(czas, wyjscie, dt, m, golTab)  ·  zmiana połowy: ubior.plansza(7)  ·  auto-jakość: ubior.ustawJakosc(j, lekka)
import * as THREE from "three";
import type { StanGry, Klub } from "../../engine/types";
import type { MeczLive } from "../../engine/meczNaZywo";
import { oprawaRozgrywek, stanBelki } from "../../engine/realizmMeczu/oprawaRozgrywek";
import { oprawaMeczuLive, pilkaZimowaMeczu, type OprawaSzczebla } from "../../engine/realizmMeczu";
import "../pilkaHerby"; // znaki rozgrywek i związku na piłce
import { planBandTV } from "../../engine/reklamyStadionu/bandyTV";
import { planOprawyStadionu } from "../../engine/oprawaStadionu";
import { decyzjaPilkiZimowej, pilkaDlaTozsamosci, pilkaRozgrywek, type PilkaMeczu } from "../../engine/pilki";
import { stadionNeutralny } from "../../engine/generatorPucharow/stadionFinalu";
import { uriLogoOprawy } from "../logoOprawy";
import { ustawMeczReklam } from "./sponsorzyStadionu3d";
import { zbudujOpraweStadionu, type OprawaStadionu3D } from "./oprawaStadionu3d";
import { DL, SZ, type Stadion3D } from "./stadion3d";
import { planSprzetuRealizacji, zbudujSprzetRealizacji } from "./sprzetRealizacji3d";
import { dzisiaj } from "../../engine/dzien";
import { planMeczu, type PlanPogodySwiatla } from "./pogodaSwiatlo/plan";
import { dataStudia } from "./tv/studio";
import { zbudujSezon, type Sezon3D } from "./pogodaSwiatlo/sezon3d";
import { zbudujPareZUst, type GlowaOddechu } from "./pogodaSwiatlo/paraZUst";
import { silaSmug, zbudujSmugiJupiterow } from "./pogodaSwiatlo/smugiJupiterow";
import { ustawKamereDzwieku } from "../leniwe/dzwiekPrzestrzenny";
import { malujSladMurawy } from "./zasoby/murawa";
import { uZywa } from "./zywaNawierzchnia/glslNacisk";
import { sluchajZdarzen3D } from "./zdarzenia3d";
import { reakcjeTrybun } from "./reakcjeTrybun3d";
import { trescLedGola } from "../../engine/reklamyStadionu/ledTresc";
import { zbudujZdzbla } from "./zdzbla3d";
import { zbudujZdzbla4k } from "./zdzbla4k"; // grafika 4K: gęste kępki przy murawie 4K
import { zbudujOpady, type Opady } from "./pogodaSwiatlo/opady";

type Oprawa = ReturnType<typeof oprawaRozgrywek>;
export interface UbiorStadionu {
  oprawa?: Oprawa; oprawaStadionu?: OprawaStadionu3D;
  /** klatka: oprawa stadionu (koło, flagi) i tablica wyników (gol widoczny po animacji: `golTab` — wynik pokazany przez scenę) */
  klatka: (czas: number, wyjscie: number, dt: number, m: MeczLive, golTab?: [number, number]) => void;
  /** plansza rozgrywek na bandach LED przez `czas` s (wyjście drużyn 12, początek 2. połowy 7) */ plansza: (czas: number) => void;
  ustawJakosc: (j: number, lekka: boolean) => void;
  /** #75: bandy LED po golu wg zasad oprawy (engine/reklamyStadionu/ledTresc): na stadionie klubu tylko gol gospodarzy
   *  („GOL! NAZWISKO” w barwach), czysty stadion UEFA — paleta rozgrywek, samobój bez nazwiska. Zamiast własnego ledy.gol sceny. */
  ledGola: (m: MeczLive, strona: "dom" | "gosc", strzelecId?: string, samoboj?: boolean) => void;
  /** para z ust przy chłodzie (temperatura dnia z planu pogody ≤ ~7 °C; inaczej brak): scena podaje co klatkę usta postaci */
  paraZUst?: (czas: number, glowy: GlowaOddechu[]) => void;
  /** zamknięcie meczu: odpina słuchaczy zdarzeń 3D (bez tego trzymałyby stadion i stan gry każdego obejrzanego meczu) */
  odlacz: () => void;
}
export interface PrzygotowanieUbioru {
  /** rodzaj tablicy wg szczebla meczu — do opcji zbudujStadion (`tablica`) */ tablica?: OprawaSzczebla["tablica"];
  /** obiekt, na którym gra się naprawdę (finał PP — stadion neutralny, mecz przeniesiony — zastępczy) */ obiekt: (kd: Klub) => Klub;
  zaloz: (scena: THREE.Scene, stad: Stadion3D, o: { lekka: boolean; pogoda?: string; jakosc?: number; /** pora sceny (poraMeczu): plan opadów idzie za nią */ noc?: boolean; /** data meczu (scena: o.data), domyślnie dzień gry */ data?: Date }) => UbiorStadionu;
}

export function przygotujUbiorStadionu(s: StanGry, m: MeczLive): PrzygotowanieUbioru {
  let op: OprawaSzczebla | undefined; try { op = oprawaMeczuLive(s, m); } catch { op = undefined; }
  let oprR: Oprawa | undefined; try { oprR = oprawaRozgrywek(s, m); } catch { oprR = undefined; }
  let kdS: Klub | undefined, kdD: Klub | undefined;
  ustawMeczReklam(m); // reklamy i czysty stadion z rozgrywek meczu — na czas budowy stadionu
  return {
    tablica: op?.tablica,
    obiekt: (kd) => { kdD = kd; kdS = stadionNeutralny(m, kd, s.kluby) || kd; return kdS; },
    zaloz: (scena, stad, o) => {
      ustawMeczReklam(null); // podgląd stadionu poza meczem nie dziedziczy rozgrywek
      const lekka = !!o.lekka, kd = kdD ?? s.kluby[m.dom.klubId], obiekt = kdS ?? kd;
      const pm: PilkaMeczu = (() => { const zast = () => pilkaRozgrywek({ klucz: "sparing", rodzaj: "sparing", poziom: m.poziom, zpn: "", nazwa: "" }, {});
        try { return oprR ? pilkaDlaTozsamosci(s, oprR, kd.id) : zast(); } catch { return zast(); } })();
      const zima = pilkaZimowaMeczu(s, m) ?? decyzjaPilkiZimowej({ widok3d: o.pogoda }).zimowa;
      const opSt: OprawaStadionu3D | undefined = (() => { try {
        if (!oprR || !obiekt) return undefined;
        const pb = planBandTV(s, obiekt, m);
        const plan = planOprawyStadionu({ t: { ...oprR, realizacja: oprR.realizacja }, czysty: pb.czysty, led: pb.led,
          ...(oprR.rodzaj === "reprezentacja" ? { kraje: [s.kluby[m.dom.klubId]?.nazwa ?? "", s.kluby[m.gosc.klubId]?.nazwa ?? ""] as [string, string] } : {}) });
        const bandy = stad.grupa.getObjectByName("bandy") as THREE.Mesh | undefined; let odl: number | undefined;
        if (bandy) { bandy.geometry.computeBoundingBox(); odl = Math.max(1.5, -(bandy.geometry.boundingBox!.min.z) - SZ / 2 - 0.075); }
        const o3 = zbudujOpraweStadionu(plan, { obrysy: stad.obrysy, bandyOdl: odl, jakosc: o.jakosc ?? (lekka ? 0 : 2), lekka, barierka: pb.rodzaj === "banery", logoUri: uriLogoOprawy(plan.logo), pilka: pm, zima });
        scena.add(o3.grupa); stad.grupa.userData.oprawaStadionu = o3; return o3; // 2.1.26: hak otoczenia (akredytacje sztabu) czyta oprawę ze stadionu
      } catch { return undefined; } })();
      // sprzęt realizacji TV przy boisku (kamery na statywach, skrzynie) — liczba kamer ze szczebla (realizmMeczu), miejsca wg UEFA
      try { const ps = planSprzetuRealizacji(op?.kamery ?? 0, DL, SZ); if (ps.kamery.length) scena.add(zbudujSprzetRealizacji(ps, { lekka })); } catch { /* bez sprzętu */ }
      // pkt 17 (sesja 7): opady (deszcz ze smugami i rozbryzgami, śnieg) ze studia pogody — ten sam mechanizm co stara scena;
      // plan z daty gry i miasta (deterministyczny), gęstość wg profilu (telefon mniej). Kamera i renderer z rysowania warstwy
      // (bez zmiany API klatki). Ekspozycji, mgły i jupiterów nie rusza (to ustawia scena — sesja 4).
      let opady: Opady | null = null, sezon: Sezon3D | null = null, kamOp: THREE.Camera | null = null; const oOp: { jasnosc: number; renderer?: THREE.WebGLRenderer } = { jasnosc: 1 };
      const lapKamere = (g: THREE.Object3D | undefined) => g?.traverse((x) => { x.onBeforeRender = (rr, _sc, cam) => { kamOp = cam; oOp.renderer = rr as THREE.WebGLRenderer; }; });
      let pl: PlanPogodySwiatla | null = null;
      try {
        // studio zrzutów (dz_studio.data, jak pora meczu w scenie): bez tego plan brał datę stanu gry — zrzut 26.12 miał letnie koszulki
        // — o.data: data sceny z haka S4 (MeczGrany3D: dataSceny = data studia albo gry); bez niej (wywołanie spoza sceny) — studio, potem dzień gry
        let data: Date; try { data = o.data ?? dataStudia() ?? dzisiaj(s).data; } catch { data = new Date(2026, 8, 12); } // o.data: data meczu ze sceny (hak S4)
        // pora jak w scenie: noc wymuszona — noc; dzień wymuszony — godzina dzienna (plan sam nie wymusza dnia)
        const kat = o.pogoda === "deszcz" || o.pogoda === "snieg" || o.pogoda === "mgla" || o.pogoda === "slonce" ? o.pogoda : undefined;
        pl = planMeczu(s, obiekt, data, o.noc === false ? "15:00" : undefined, { pogoda: kat, noc: o.noc === true, lekka, telefon: lekka });
      } catch { pl = null; }
      if (pl && (o.pogoda === "deszcz" || o.pogoda === "snieg")) try {
        const nocJup = pl.jupitery.wlaczone && pl.wysSt < 2;
        oOp.jasnosc = nocJup ? 1.5 : pl.wysSt > 10 ? 1.05 - pl.zachm * 0.35 : 0.6; // jak w starej scenie (studioPogodySwiatla)
        opady = zbudujOpady(scena, pl, oOp);
        // nowa scena ma w dzień ekspozycję ACES 1,6 (plan starej ~0,9–1,1): smugi (mieszanie addytywne) przyciemnione — z kamery TV
        // deszcz w dzień tylko lekko widoczny, nocą pod jupiterami bez zmian (A/B: zrzuty_sesja7/opady_nowa_scena.jpg)
        // [mecz3d] 2.1.23 (kolejka S4 pkt 3): tylko deszcz (mieszanie addytywne) i każdy kolor raz — śnieg ma zwykłe mieszanie, a trzy
        // warstwy płatków dzielą jeden obiekt koloru: mnożenie ×k³ dawało płatki ≈ 0,05 (ciemne kropki w kadrze TV zamiast bieli)
        if (!nocJup && o.pogoda === "deszcz") { const k = Math.max(0.25, (pl.ekspozycja / 1.6) * 0.45); const raz = new Set<THREE.Color>();
          opady?.grupa.traverse((x) => { const u = ((x as THREE.Mesh).material as THREE.ShaderMaterial | undefined)?.uniforms?.uKolor; const c = u?.value as THREE.Color | undefined; if (c && !raz.has(c)) { raz.add(c); c.multiplyScalar(k); } }); }
        lapKamere(opady?.grupa);
      } catch { opady = null; }
      // pkt 17 cz. 2: pora roku ze studia pogody (engine/pogoda → sezonSceny) — szron i śnieg na trybunach, liście jesienią, grad,
      // kurtki i czapki kibiców wg temperatury dnia; jak w starej scenie (studioPogodySwiatla → zbudujSezon)
      if (pl) try { sezon = zbudujSezon(scena, pl, stad.grupa); lapKamere(sezon?.grupa); } catch { sezon = null; }
      const para = pl ? (() => { try { return zbudujPareZUst(scena, { temp: pl.temp, wilg: pl.opad.rodzaj !== "brak" || pl.mgla.gestosc > 0.2 ? 0.95 : 0.7,
        wiatr: [pl.wiatr.kier[0] * pl.wiatr.kmh / 3.6 * 0.3, pl.wiatr.kier[1] * pl.wiatr.kmh / 3.6 * 0.3], lekka }); } catch { return null; } })() : null;
      // pkt 18: smugi jupiterów — tylko nocą przy mgle albo deszczu (czyste powietrze: bez snopów; N4: lekka poświata)
      if (pl) try {
        const noc = o.noc ?? (pl.jupitery.wlaczone && pl.wysSt < 2);
        const sila = silaSmug(noc, pl.jupitery.wlaczone || o.noc === true, o.pogoda === "mgla" ? Math.max(0.6, pl.mgla.gestosc) : pl.mgla.gestosc, pl.opad.rodzaj === "deszcz" ? pl.opad.natezenie : 0);
        if (sila > 0) { stad.grupa.updateMatrixWorld(true);
          const gl = (stad.reflektory ?? []).map((x) => x.getWorldPosition(new THREE.Vector3())).filter((v) => v.y > 6);
          const sm = zbudujSmugiJupiterow(gl, sila, { lekka }); if (sm) scena.add(sm.obiekt); }
      } catch { /* bez smug */ }
      // pkt 25: słuchacz dźwięku przestrzennego = kamera sceny (cięcia, powtórki, zbliżenia — dźwięk z faktycznego ujęcia, nie
      // z wirtualnej kamery TV). Kamerę bierzemy z rysowania murawy (zawsze w kadrze meczu), bez zmiany API sceny.
      { let mur: THREE.Object3D | null = null; stad.grupa.traverse((x) => { if (!mur && ((x as THREE.Mesh).material as THREE.Material | undefined)?.userData?.murawa) mur = x; });
        if (mur) { const m0 = mur as THREE.Object3D, prev = m0.onBeforeRender; m0.onBeforeRender = function (rr, sc, cam, g, mt, gr) { kamOp = cam; prev.call(this, rr, sc, cam, g, mt, gr); }; } }
      // pkt 30: ślady meczu na murawie ze zdarzeń szyny 3D (te same w meczu i w powtórce): faul — wślizg i upadek, obrona — odcisk
      // bramkarza, mocny strzał / wybicie — wyrwana darń przy nodze zakrocznej. Na sztucznej murawie shader i tak ślady tłumi (×0,25).
      let odSladow: (() => void) | undefined;
      { const mats: THREE.Material[] = []; stad.grupa.traverse((x) => { const mt = (x as THREE.Mesh).material as THREE.Material | undefined; if (mt && !Array.isArray(mt) && mt.userData?.murawa && !mats.includes(mt)) mats.push(mt); });
        const slad = (x: number, z: number, r: Parameters<typeof malujSladMurawy>[3], kat?: number) => { if (uZywa.uNacP.value.z > 0.5 /* żywa nawierzchnia maluje ślady z obrazu: droga ciała, noga podporowa */ || Math.abs(x) > 56 || Math.abs(z) > 36) return; for (const mt of mats) malujSladMurawy(mt, x, z, r, kat); };
        if (mats.length) odSladow = sluchajZdarzen3D((z) => { try {
          if (z.typ === "odcinek" && z.zd === "faul") { slad(z.x, z.z, "wslizg"); slad(z.x + 0.9, z.z + 0.4, "upadek"); }
          else if (z.typ === "odcinek" && z.zd === "obrona") slad(z.x, z.z, "bramkarz", Math.PI / 2);
          else if (z.typ === "kopniecie" && ((z.rodzaj === "strzal" && z.sila > 0.7) || z.rodzaj === "wybicie")) slad(z.x - 0.25, z.z + 0.2, "darn");
        } catch { /* bez śladu */ } }); }
      // pkt 45: tłum reaguje na akcję (gol, „och”, gwizdy, napięcie akcji, doping) — wartości dla stad.aktualizuj co klatkę
      const tlumR = reakcjeTrybun({ dlugosc: DL });
      const _kamD: [number, number, number] = [0, 0, 0], _celD: [number, number, number] = [0, 0, 0]; let nrD = 0;
      const _kier = new THREE.Vector3(), _cel = new THREE.Vector3();
      // pkt 29: źdźbła trawy 3D przy niskiej, bliskiej kamerze (murawa boiska — materiał z liniami)
      let zdzbla: ReturnType<typeof zbudujZdzbla> | ReturnType<typeof zbudujZdzbla4k> = null;
      try { let mp: THREE.Material | null = null; stad.grupa.traverse((x) => { const mt = (x as THREE.Mesh).material as THREE.Material | undefined;
          const U = mt && !Array.isArray(mt) ? (mt.userData?.murawa as Record<string, THREE.IUniform> | undefined) : undefined; if (!mp && U && U.uLinie.value > 0.5) mp = mt!; });
        if (mp) { zdzbla = (mp as THREE.Material).userData.murawa4k ? ((mp as THREE.Material).userData.murawaTania ? null : zbudujZdzbla4k(mp, { naBok: lekka ? 80 : 128, wymiary: [DL, SZ] })) : zbudujZdzbla(mp, { lekka, wymiary: [DL, SZ] }); if (zdzbla) scena.add(zdzbla.obiekt); } } catch { zdzbla = null; }
      const krokOpadow = (czas: number) => { if (!kamOp) return;
        kamOp.getWorldDirection(_kier); { const t = _kier.y < -0.02 ? -kamOp.position.y / _kier.y : 40; _cel.copy(kamOp.position).addScaledVector(_kier, Math.min(120, t)); }
        if (nrD++ % 3 === 0) { _kamD[0] = kamOp.position.x; _kamD[1] = kamOp.position.y; _kamD[2] = kamOp.position.z; _celD[0] = _cel.x; _celD[1] = _cel.y; _celD[2] = _cel.z;
          try { ustawKamereDzwieku(_kamD, _celD); } catch { /* bez dźwięku */ } }
        opady?.aktualizuj(czas, kamOp, _cel);
        zdzbla?.klatka(czas, kamOp, _cel);
        sezon?.aktualizuj(czas, kamOp); };
      const plansza = (czas: number) => { if (oprR && oprR.stylBelki.uklad !== "minimalny") stad.ledy?.plansza(oprR.paleta.tlo, oprR.paleta.akcent, oprR.krotka + (oprR.faza ? ` · ${oprR.faza}` : ""), czas); };
      let minBelki = -1, zegar: string | undefined, ledDolPol = 0;
      const skrot = (id: string, z: string) => s.kluby[id]?.skrot ?? z;
      return {
        oprawa: oprR, oprawaStadionu: opSt, plansza, odlacz: () => { odSladow?.(); tlumR.odlacz(); },
        ledGola: (mm, strona, strzelecId, samoboj) => { try {
          const led = trescLedGola(s, { klubStrzelcaId: strona === "dom" ? mm.dom.klubId : mm.gosc.klubId, gospodarzId: mm.dom.klubId, strzelecId, samoboj, czysty: stad.ledy?.czysty, paletaRozgrywek: oprR?.paleta });
          if (led) stad.ledy?.gol(led.tlo, led.akcent, led.napis); } catch { /* bez LED */ } }, ...(para ? { paraZUst: para.klatka } : {}),
        ustawJakosc: (j, l) => { opSt?.ustawJakosc(j, l); opady?.ustawGestosc(j >= 2 ? 1 : j === 1 ? 0.65 : 0.4); const rb = opady?.grupa.getObjectByName("rozbryzgiStudia"); if (rb) rb.visible = j >= 2; sezon?.ustawGestosc(j >= 2 ? 1 : j === 1 ? 0.6 : 0.35); para?.ustawGestosc(j >= 1 ? 1 : 0.5); },
        klatka: (czas, wyjscie, dt, mm, golTab) => {
          opSt?.aktualizuj(czas, wyjscie, dt); krokOpadow(czas);
          { const tr = tlumR.klatka(czas); stad.aktualizuj(czas, tr.emocje, tr.rk); } // po stad.aktualizuj sceny — reakcje zastępują stałą 0,3
          // LED ligi w doliczonym czasie — raz na połowę, gdy plan oprawy tak mówi (engine/oprawaStadionu)
          if (opSt?.plan.ledDoliczonyLigi && oprR && ledDolPol !== mm.polowa && ((mm.polowa === 1 && mm.min >= 45) || (mm.polowa === 2 && mm.min >= 90))) { ledDolPol = mm.polowa; stad.ledy?.plansza(oprR.paleta.tlo, oprR.paleta.akcent, oprR.krotka, 50); }
          if (!stad.tablica) return;
          if (oprR && minBelki !== mm.min) { minBelki = mm.min; try { const sb = stanBelki(mm); zegar = sb.zegar + (sb.dolicz ?? ""); } catch { zegar = undefined; } }
          const gd = golTab ? golTab[0] : mm.gd, gg = golTab ? golTab[1] : mm.gg;
          stad.tablica(skrot(mm.dom.klubId, "GOSP"), skrot(mm.gosc.klubId, "GOŚĆ"), gd, gg, mm.min,
            mm.karne ? `${mm.karne.d.filter(Boolean).length}:${mm.karne.g.filter(Boolean).length}` : undefined,
            oprR ? { tlo: oprR.paleta.tlo, akcent: oprR.paleta.akcent, wynikTlo: oprR.paleta.wynikTlo, wynikTekst: oprR.paleta.wynikTekst, napis: oprR.krotka + (oprR.faza ? ` · ${oprR.faza}` : ""), zegar } : undefined);
        },
      };
    },
  };
}
