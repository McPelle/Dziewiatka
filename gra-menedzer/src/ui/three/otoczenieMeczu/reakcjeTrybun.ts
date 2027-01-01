// EM1: prowadzi reakcje trybun (engine/generatorKibicow/reakcje) na gole i koniec meczu: gospodarze i goście zawsze przeciwnie, remis wspólnie. Ruch liczy shader tłumu (kibic3d U_REAK)
// i kibic z bliska (REAKCJE_TERAZ); tu tylko chwila, ziarno i siła. Hala i plaża: ci sami zwykli kibice, spokojniej.
import * as THREE from "three";
import { planWyjscia, reakcjaTrybun, RODZAJE, type KontekstReakcji, type Zdarzenie } from "../../../engine/generatorKibicow/reakcje";
import { spokojTrybun, type Dyscyplina } from "../../../engine/generatorKibicow/spokoj";
import { REAKCJE_TERAZ, SPOKOJ_TERAZ, U_REAK, U_SPOK } from "../zasoby/kibic3d";

export interface MeczReakcji { gd: number; gg: number; min: number; koniec?: boolean }
export interface RezyserReakcji { krok: (dt: number, m: MeczReakcji) => void; /** ułamek gospodarzy, którzy już wyszli */ wychodza: () => number; /** gospodarze świętują: część rozciąga szaliki */ szaliki: () => boolean; /** gospodarze po stracie albo porażce: szaliki w dół */ smutek: () => boolean; /** studio i testy */ wymus: (z: Zdarzenie, zGosci?: boolean, nr?: number, min?: number, po?: number) => void; stan: () => (string | null)[]; zwolnij: () => void }
export function rezyserReakcji(o: { stadion: THREE.Object3D; dom: string; gosc: string; mecz: string | number; stawka: number; derby: boolean; spokojnie?: boolean; dysc?: Dyscyplina; awansDom?: boolean; spadekDom?: boolean; spadekGosc?: boolean }): RezyserReakcji {
  let czas: { value: number } | undefined; const teraz = () => { if (!czas) o.stadion.traverse((x) => { if (!czas) czas = ((x as THREE.Mesh).material as THREE.Material | undefined)?.userData?.kibic3d?.U?.uCzas; }); return czas?.value ?? 0; };
  const ile = [0, 0, 0, 0]; let gd = -1, gg = -1, kon = false, poK = 0, wy = 0, cof = 0;
  const ustaw = (s: 0 | 1, zd: Zdarzenie, m: MeczReakcji, nr: number) => { const k: KontekstReakcji = { klub: s ? o.gosc : o.dom, mecz: o.mecz, zdarzenie: zd, min: m.min, nr, swoje: s ? m.gg : m.gd, obce: s ? m.gd : m.gg, stawka: o.stawka, derby: o.derby, spokojnie: o.spokojnie, awans: o.awansDom, spadek: s ? o.spadekGosc : o.spadekDom }, r = reakcjaTrybun(k), od = teraz() - cof; REAKCJE_TERAZ[s] = { od, r }; U_REAK.value[s * 2].set(od, r.czas, r.sila, RODZAJE.indexOf(r.rodzaj) + 1); U_REAK.value[s * 2 + 1].set(r.ziarno[0], r.ziarno[1], r.ziarno[2], r.lzy ? 1 : 0); };
  const gol = (dla: 0 | 1, m: MeczReakcji, nr = ++ile[dla]) => { ustaw(dla, "gol", m, nr); ustaw((1 - dla) as 0 | 1, "strata", m, nr); };
  const zwolnij = () => { REAKCJE_TERAZ[0] = REAKCJE_TERAZ[1] = null; for (const v of U_REAK.value) v.set(0, 0, 0, 0); }; zwolnij(); const sp = (SPOKOJ_TERAZ.s = spokojTrybun(o.dysc ?? "11", o.dom, o.mecz)); /* RN1: między zdarzeniami każdy ogląda po swojemu */ const spokoj = () => U_SPOK.value.set(...sp.ziarno, sp.dysc + 1 + 0.9 * Math.min(0.99, sp.napiecie)); spokoj();
  return {
    krok(dt, m) {
      if (gd < 0) { gd = m.gd; gg = m.gg; kon = !!m.koniec; return; }
      if (m.gd > gd) gol(0, m); else if (m.gg > gg) gol(1, m); /* gol cofnięty: zostaje zwykły ruch */ else if (m.gd < gd || m.gg < gg) zwolnij(); gd = m.gd; gg = m.gg;
      if (m.koniec && !kon) { kon = true; const r = m.gd - m.gg; ustaw(0, r > 0 ? "wygrana" : r < 0 ? "przegrana" : "remis", m, 0); ustaw(1, r < 0 ? "wygrana" : r > 0 ? "przegrana" : "remis", m, 0); }
      sp.napiecie += ((Math.abs(m.gd - m.gg) <= 1 ? 0.25 + Math.max(0, m.min - 60) / 45 : 0.15) - sp.napiecie) * Math.min(1, dt * 0.2); spokoj();
      const p = planWyjscia({ klub: o.dom, mecz: o.mecz, zdarzenie: "remis", min: m.min, swoje: m.gd, obce: m.gg, awans: o.awansDom }); let cel = 0; if (m.koniec) { poK += dt; cel = Math.max(0, Math.min(p.maks, ((poK - p.poKoncu) / p.tempo) * p.maks)); } else if (m.min >= p.odMin && p.przedKoncem > 0) cel = p.przedKoncem * Math.min(1, (m.min - p.odMin + 1) / Math.max(3, 91 - p.odMin));
      wy = Math.max(wy, wy + (cel - wy) * Math.min(1, dt * 0.3));
    },
    wychodza: () => wy, szaliki: () => { const x = REAKCJE_TERAZ[0]; if (!x || x.r.rodzaj !== "radosc" || x.r.sila < 0.5 || o.spokojnie) return false; const t = teraz() - x.od; return t > 1.2 && t < x.r.czas * 0.8; }, smutek: () => { const x = REAKCJE_TERAZ[0]; return !!x && x.r.rodzaj === "zawod" && teraz() - x.od < x.r.czas; }, wymus: (z, g, nr = 1, min = 60, po = 0) => { cof = po; const m = { gd: 1, gg: 1, min }, sp = o.spadekDom; if (nr === 99) o.spadekDom = true; /* studio: spadek */ if (z === "gol") gol(g ? 1 : 0, m, nr); else ustaw(g ? 1 : 0, z, m, nr); cof = 0; o.spadekDom = sp; }, stan: () => REAKCJE_TERAZ.map((x) => (x ? `${x.r.rodzaj} ${x.r.sila.toFixed(2)} ${(teraz() - x.od).toFixed(1)}/${x.r.czas.toFixed(1)}` : null)), zwolnij: () => { zwolnij(); if (SPOKOJ_TERAZ.s === sp) { SPOKOJ_TERAZ.s = null; U_SPOK.value.set(0, 0, 0, 0); } },
  };
}
