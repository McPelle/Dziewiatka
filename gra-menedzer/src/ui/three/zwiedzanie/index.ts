// Zwiedzanie stadionu w podglądzie (zakładka klubu „Stadion”, podglądy stadionów reprezentacji): spina kamerę
// (kamera.ts), siatkę kolizji (kolizje.ts), gotowe ujęcia (ujecia.ts), szczegóły przy zbliżeniu (detaleZblizenia.ts)
// i porę dnia (pora.ts) w jedno API dla Stadion3DWidok i panelu z przyciskami (PanelZwiedzania.tsx).
import * as THREE from "three";
import type { Klub, StanGry } from "../../../engine/types";
import { DL, SZ } from "../trybuny3d";
import { wysokoscKameryOrbity, zuzycieMurawy, type Stadion3D, type SwiatlaSceny } from "../stadion3d";
import { KameraZwiedzania, type TrybKamery } from "./kamera";
import { zbudujSiatkeKolizji } from "./kolizje";
import { startSpaceru, ujeciaStadionu, type UjecieNazwane } from "./ujecia";
import { detaleZblizenia } from "./detaleZblizenia";
import { zmienPore, type Pora } from "./pora";
import { wariantKoszenia } from "../zasoby/murawa";

export type { Pora } from "./pora";
export interface InfoZwiedzania { przelot: boolean; tryb: TrybKamery; zblizenie: number; wysokosc: number; trawa: boolean; murawaPBR: boolean; kolizje: number; fps: number; ujecie: string | null }
export interface ApiZwiedzania {
  ujecia: UjecieNazwane[];
  przelec: (klucz: string) => void; przybliz: (f: number) => void; reset: () => void;
  spacer: (wl: boolean) => void; ruchSpaceru: (przod: number, bok: number) => void;
  pora: (p: Pora) => void; aktualnaPora: () => Pora;
  info: () => InfoZwiedzania;
  /** opis murawy do panelu (stan z danych klubu, wzór koszenia, rodzaj) */ murawa: { stan: number; opis: string; wzor: string; rodzaj: string };
}
export interface Zwiedzanie { api: ApiZwiedzania; aktualizuj: (dt: number, t: number) => void; wRuchu: () => boolean; zwolnij: () => void }

const NAZWA_WZORU: Record<string, string> = { pasy: "pasy", kratka: "kratka", kola: "koła", ukos: "ukos", brak: "bez wzoru", szachownica: "szachownica", romby: "romby", pasyWzdluz: "pasy wzdłuż" };

export function uruchomZwiedzanie(a: {
  cam: THREE.PerspectiveCamera; el: HTMLElement; scena: THREE.Scene; stad: Stadion3D; swiatla: SwiatlaSceny; klub: Klub; s: StanGry | null;
  lekka: boolean; cienie: boolean; rozmiar: number; pora: Pora; mokro: boolean; snieg: boolean; bloom?: { strength: number; threshold: number } | null;
}): Zwiedzanie {
  const { cam, stad, klub, rozmiar } = a;
  const nisko = klub.poziom >= 7;
  const zuz = a.s ? (() => { try { return zuzycieMurawy(a.s!, klub, nisko, a.mokro); } catch { return 0.2; } })() : 0.12;
  const ko = wariantKoszenia(klub.nazwa, klub.poziom);
  const stanMur = Math.round((1 - zuz) * 100);
  const murawa = { stan: stanMur, opis: stanMur >= 92 ? "idealna" : stanMur >= 80 ? "dobra" : stanMur >= 62 ? "przeciętna" : stanMur >= 45 ? "zniszczona" : "w złym stanie",
    wzor: NAZWA_WZORU[ko.wzor] + (ko.wzor === "brak" ? "" : ` · ${ko.pasy} pasów`), rodzaj: klub.murawa === "sztuczna" ? "sztuczna" : klub.murawa === "podgrzewana" ? "naturalna, podgrzewana" : "naturalna" };
  const ujecia = ujeciaStadionu(stad, rozmiar);
  const gran = { x: DL / 2 + 75, z: SZ / 2 + 75 };
  const kam = new KameraZwiedzania(cam, a.el, {
    granice: { ...gran, yMax: 40 }, dystMin: 1.2, dystMax: rozmiar * 2.3, autoObrot: true, startSpaceru: startSpaceru(),
    start: { cel: new THREE.Vector3(0, 2, 0), poz: new THREE.Vector3(Math.cos(0.6) * rozmiar, wysokoscKameryOrbity(stad.grupa, rozmiar, 18 + 0.6 * rozmiar * 0.55), Math.sin(0.6) * rozmiar) }, // jak dawny podgląd
  });
  let ujecie: string | null = null;
  kam.onZmiana = () => { if (kam.tryb === "spacer") ujecie = null; };
  const det = detaleZblizenia(stad.grupa, { nazwa: klub.nazwa, poziom: klub.poziom, zuzycie: zuz, snieg: a.snieg, sztuczna: klub.murawa === "sztuczna", lekka: a.lekka });
  let sw = a.swiatla, pora = a.pora; det.pora(pora);
  let przerwano = false, ileKol = 0;
  // siatka kolizji po pierwszych klatkach (w kawałkach) — do tego czasu: tylko ograniczenie wysokości nad murawą
  const tKol = setTimeout(() => { zbudujSiatkeKolizji(stad.grupa, gran, () => przerwano).then((k) => { if (k && !przerwano) { kam.kolizje = k; ileKol = k.ileTrojkatow; } }).catch(() => {}); }, 600);
  let fps = 0, kl = 0, tF = performance.now();
  const api: ApiZwiedzania = {
    ujecia, murawa,
    przelec: (k) => {
      const u = ujecia.find((x) => x.klucz === k); if (!u) return;
      // miejsce na trybunie: oczy ok. 1,2 m nad krzesełkiem pod kamerą (obrys trybuny jest prostopadłościanem, a trybuna — skosem)
      const pod = kam.kolizje?.podloga(u.poz.x, u.poz.z, u.poz.y + 0.5) ?? -Infinity;
      const poz = pod > u.poz.y - 1.2 ? u.poz.clone().setY(pod + 1.2) : u.poz;
      kam.przelec({ poz, cel: u.cel }); ujecie = k;
    },
    przybliz: (f) => { kam.przybliz(f); ujecie = null; },
    reset: () => { kam.reset(); ujecie = null; },
    spacer: (wl) => { kam.spacer(wl); ujecie = null; },
    ruchSpaceru: (p, b) => kam.ruchSpaceru(p, b),
    pora: (p) => { if (p === pora) return; sw = zmienPore(a.scena, sw, stad, p, { lekka: a.lekka, cienie: a.cienie }); pora = p; det.pora(p); if (a.bloom) { a.bloom.strength = p === "noc" ? 0.8 : p === "wieczor" ? 0.35 : 0.15; a.bloom.threshold = p === "noc" ? 0.8 : 0.95; } },
    aktualnaPora: () => pora,
    info: () => { const st = det.stan(); return { przelot: kam.wPrzelocie(), tryb: kam.tryb, zblizenie: kam.poziomZblizenia(), wysokosc: kam.wysokoscNadPodloga(), trawa: st.trawa, murawaPBR: st.murawaPBR, kolizje: ileKol, fps, ujecie }; },
  };
  return {
    api,
    aktualizuj: (dt, t) => {
      kam.aktualizuj(dt);
      det.aktualizuj(cam, t);
      kl++; const n = performance.now(); if (n - tF > 1000) { fps = Math.round((kl * 1000) / (n - tF)); kl = 0; tF = n; }
    },
    wRuchu: () => kam.wRuchu(),
    zwolnij: () => { przerwano = true; clearTimeout(tKol); kam.zwolnij(); kam.kolizje = null; det.zwolnij(); },
  };
}
