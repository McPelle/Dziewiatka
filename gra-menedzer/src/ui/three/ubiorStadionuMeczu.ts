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
import { planBandTV } from "../../engine/reklamyStadionu/bandyTV";
import { planOprawyStadionu } from "../../engine/oprawaStadionu";
import { decyzjaPilkiZimowej, pilkaDlaTozsamosci, pilkaRozgrywek, type PilkaMeczu } from "../../engine/pilki";
import { stadionNeutralny } from "../../engine/generatorPucharow/stadionFinalu";
import { uriLogoOprawy } from "../logoOprawy";
import { ustawMeczReklam } from "./sponsorzyStadionu3d";
import { zbudujOpraweStadionu, type OprawaStadionu3D } from "./oprawaStadionu3d";
import { DL, SZ, type Stadion3D } from "./stadion3d";
import { planSprzetuRealizacji, zbudujSprzetRealizacji } from "./sprzetRealizacji3d";

type Oprawa = ReturnType<typeof oprawaRozgrywek>;
export interface UbiorStadionu {
  oprawa?: Oprawa; oprawaStadionu?: OprawaStadionu3D;
  /** klatka: oprawa stadionu (koło, flagi) i tablica wyników (gol widoczny po animacji: `golTab` — wynik pokazany przez scenę) */
  klatka: (czas: number, wyjscie: number, dt: number, m: MeczLive, golTab?: [number, number]) => void;
  /** plansza rozgrywek na bandach LED przez `czas` s (wyjście drużyn 12, początek 2. połowy 7) */ plansza: (czas: number) => void;
  ustawJakosc: (j: number, lekka: boolean) => void;
}
export interface PrzygotowanieUbioru {
  /** rodzaj tablicy wg szczebla meczu — do opcji zbudujStadion (`tablica`) */ tablica?: OprawaSzczebla["tablica"];
  /** obiekt, na którym gra się naprawdę (finał PP — stadion neutralny, mecz przeniesiony — zastępczy) */ obiekt: (kd: Klub) => Klub;
  zaloz: (scena: THREE.Scene, stad: Stadion3D, o: { lekka: boolean; pogoda?: string; jakosc?: number }) => UbiorStadionu;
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
        const plan = planOprawyStadionu({ t: { ...oprR, realizacja: oprR.realizacja }, czysty: pb.czysty, led: pb.led });
        const bandy = stad.grupa.getObjectByName("bandy") as THREE.Mesh | undefined; let odl: number | undefined;
        if (bandy) { bandy.geometry.computeBoundingBox(); odl = Math.max(1.5, -(bandy.geometry.boundingBox!.min.z) - SZ / 2 - 0.075); }
        const o3 = zbudujOpraweStadionu(plan, { obrysy: stad.obrysy, bandyOdl: odl, jakosc: o.jakosc ?? (lekka ? 0 : 2), lekka, barierka: pb.rodzaj === "banery", logoUri: uriLogoOprawy(plan.logo), pilka: pm, zima });
        scena.add(o3.grupa); return o3;
      } catch { return undefined; } })();
      // sprzęt realizacji TV przy boisku (kamery na statywach, skrzynie) — liczba kamer ze szczebla (realizmMeczu), miejsca wg UEFA
      try { const ps = planSprzetuRealizacji(op?.kamery ?? 0, DL, SZ); if (ps.kamery.length) scena.add(zbudujSprzetRealizacji(ps, { lekka })); } catch { /* bez sprzętu */ }
      const plansza = (czas: number) => { if (oprR && oprR.stylBelki.uklad !== "minimalny") stad.ledy?.plansza(oprR.paleta.tlo, oprR.paleta.akcent, oprR.krotka + (oprR.faza ? ` · ${oprR.faza}` : ""), czas); };
      let minBelki = -1, zegar: string | undefined, ledDolPol = 0;
      const skrot = (id: string, z: string) => s.kluby[id]?.skrot ?? z;
      return {
        oprawa: oprR, oprawaStadionu: opSt, plansza,
        ustawJakosc: (j, l) => opSt?.ustawJakosc(j, l),
        klatka: (czas, wyjscie, dt, mm, golTab) => {
          opSt?.aktualizuj(czas, wyjscie, dt);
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
