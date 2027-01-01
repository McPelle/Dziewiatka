// 2.1.24 (tunel i szpaler): ruch uczestników przedmeczu po drogach z planu (plan.ts) — sędziowie, kapitanowie, zawodnicy,
// dzieci z eskorty — i szereg twarzą do kamery głównej. Postacie meczu (te same ciała i rigi co w grze: zawodnik3d.animuj — tylko
// odczyt API) i dzieci jako jedna siatka instancjonowana (realizm3d/eskorta3d: sylwetka bez twarzy, juniorzy < 18). Bez losowania:
// rytuały w szeregu wspólne ze starą sceną (realizm3d/wyjscieDruzyn: gest z tożsamości zawodnika, okno z zegara sceny).
import * as THREE from "three";
import { animuj, type Postac } from "../../three/zawodnik3d";
import { stworzEskorte } from "../../three/realizm3d/eskorta3d";
import { postacZUbioru } from "../../three/osoby3d";
import { ubiorOsoby, type WarunkiOsoby } from "../../ubiorOsob";
import { rytualPrzyLinii } from "../../three/realizm3d/wyjscieDruzyn";
import type { Zawodnik } from "../../../engine/types";
import { polozenie, type PlanPrzedmeczu } from "./plan";
import { powitanieDruzyn } from "../../mecz2/silnik/obraz/usciskiPrzedmeczu";

export interface UczestnicyScena {
  postacie: Map<string, Postac>; sedziowie: Map<string, Postac>;
  /** dzieci z eskorty (null — bez eskorty) */ eskorta: EskortaPrzedmeczu | null;
  /** zawodnik silnika (rytuał przedmeczowy); hala — brak */ zawodnik: (id: string) => Zawodnik | undefined;
  /** 2.1.27 (plaża): wysokość podestu tunelu / maty pod postacią (null — piasek, y = 0 jak w meczu) */ podloze?: (x: number, z: number) => number | null;
}

/** Dzieci z eskorty w scenie przedmeczu: `model` — postacie z gotowego modelu podającego piłki (otoczenie meczu: ubiorOsoby
 *  „podajacy” → osoby3d.postacZUbioru, komplet treningowy akademii, BEZ twarzy — juniorzy < 18); inaczej zapas: jedna siatka
 *  instancjonowana realizm3d/eskorta3d (walec + kula — tylko w planie dalekim, w ujęciach bliskich ukryta: ustawWidoczne). */
export interface EskortaPrzedmeczu {
  obiekt: THREE.Object3D; ile: number; model: boolean;
  /** 2.1.26 (profil przedmeczu): postacie dzieci z modelu — do doboru LOD sceny (brak — zapasowa sylwetka) */ postacie?: Postac[];
  ustaw: (i: number, x: number, z: number, ry: number, v: number, dt: number) => void;
  /** ujęcie bliskie bez modelu — sylwetki zapasowe chowane (nie pokazujemy walca i kuli z bliska) */ widoczne: (tak: boolean) => void;
  zwolnij: () => void;
}

/** 2.1.25: wzrost dziecka z eskorty (≈ 6–10 lat) względem modelu dorosłego — dziś tylko zapasowa sylwetka (eskorta3d); model z roli „eskorta” sesji 5. */
export const SKALA_ESKORTY = 0.72;

/** Eskorta dla planu: tyle dzieci, ile zawodników ją ma; koszulki akademii gospodarzy (barwa, dodatek). */
export function eskortaPlanu(p: PlanPrzedmeczu, barwy: [string, string], scena: THREE.Scene, o: { lekka?: boolean; warunki?: WarunkiOsoby; model?: boolean } = {}): EskortaPrzedmeczu | null {
  const n = p.uczestnicy.filter((u) => u.rola === "dziecko").length; if (!n) return null;
  if (o.model !== false) try {
    const g = new THREE.Group(); g.name = "przedmecz:eskorta"; const dzieci: Postac[] = [];
    for (let i = 0; i < n; i++) {
      // 2.1.26 (usterki 26.12, pkt 4): rola „eskorta” sesji 5 (ubiorOsob, d7c51c067) — ciało dziecka ×0,6, głowa ×0,8, młoda twarz
      // z generatora, zwykłe włosy (bez czepka); zimą (≤ 10 °C albo opad — warunki meczu z ubiorPostaci.warunkiOsobMeczu) kurtka
      // w barwach akademii i czapka. Skalę i twarz daje rola — bez własnego mnożnika i bez bezTwarzy
      const id = `eskorta-${i}`, u = ubiorOsoby("eskorta", id, { ...o.warunki, barwy });
      u.akcesoria = u.akcesoria.filter((a) => a !== "pilka"); // za rękę z zawodnikiem — bez piłki
      const pc = postacZUbioru(u, { osoba: id, seed: 2500 + i, lekka: o.lekka }, false);
      pc.g.traverse((x) => { x.castShadow = false; }); pc.g.position.set(0, -50, 0); g.add(pc.g); dzieci.push(pc);
    }
    scena.add(g);
    return { obiekt: g, ile: n, model: true, postacie: dzieci, widoczne: () => undefined,
      ustaw: (i, x, z, ry, v, dt) => { const pc = dzieci[i]; if (!pc) return; pc.g.position.set(x, 0, z); pc.g.rotation.y = ry; animuj(pc, v, dt); },
      zwolnij: () => { scena.remove(g); } };
  } catch { /* model niedostępny — zapas niżej */ }
  const e = stworzEskorte(n, barwy); e.obiekt.name = "przedmecz:eskorta"; scena.add(e.obiekt);
  return { obiekt: e.obiekt, ile: n, model: false, widoczne: (tak) => { e.obiekt.visible = tak; },
    ustaw: (i, x, z, ry) => e.ustaw(i, x, z, ry, 0),
    zwolnij: () => { scena.remove(e.obiekt); e.obiekt.geometry.dispose(); (e.obiekt.material as THREE.Material).dispose(); e.obiekt.dispose(); } };
}

/** 2.1.25: ujęcia bliskie przedmeczu — dzieci bez modelu (zapasowa sylwetka) nie mogą być w nich w kadrze. */
export const UJECIA_BLISKIE: readonly string[] = ["tunel", "wyjscie", "szpaler", "podanie"];

/** Klatka: położenie i animacja wszystkich uczestników w chwili t; poza planem (rezerwowi itp.) — ukryci do startu meczu. */
export function klatkaUczestnikow(p: PlanPrzedmeczu, sc: UczestnicyScena, t: number, czas: number, dt: number, szpaler: boolean, /** 2.1.25: prowadzone osobno (losowanie) */ pomin?: ReadonlySet<string>) {
  const v = p.ob.v, nrKol = new Map<string, number>(), ile = [0, 0]; // miejsce w kolumnie drużyny (jak `i` w starej scenie)
  for (const u of p.uczestnicy) if (u.kol !== -1 && u.rola !== "dziecko") nrKol.set(u.id, ile[u.kol]++);
  const powit = powitanieDruzyn(p, t, (id) => sc.postacie.get(id) ?? sc.sedziowie.get(id));
  for (const u of p.uczestnicy) {
    const q = (powit && u.rola !== "dziecko" ? powit(u.id) : null) ?? polozenie(u, v, t);
    if (u.rola === "dziecko") { sc.eskorta?.ustaw(u.esk ?? 0, q.x, powit ? q.z - 1.9 : q.z, q.naMiejscu ? 0 : q.ry, q.v, dt); continue; }
    if (pomin?.has(u.id)) continue;
    const pc = u.kol === -1 ? sc.sedziowie.get(u.id) : sc.postacie.get(u.id); if (!pc) continue;
    pc.g.visible = true; pc.g.position.set(q.x, sc.podloze?.(q.x, q.z) ?? 0, q.z); pc.g.rotation.y = q.ry;
    animuj(pc, q.v, dt);
    // w szeregu: rytuał przy linii (przeżegnanie, klaśnięcie, getry, machanie) — ten sam kod co wyjście w starej scenie (po animuj).
    // 2.1.26 (usterki 26.12): kapitan bez rytuału — stoi jak reszta szeregu, ręce wzdłuż ciała (gest z jego tożsamości, np.
    // klaśnięcie, w stop-klatce przejazdu kamery wyglądał jak rozłożone ręce); proporczyk dostaje dopiero przy losowaniu
    if (q.naMiejscu && u.kol !== -1) rytualPrzyLinii(pc, sc.zawodnik(u.id), nrKol.get(u.id) ?? 0, czas, szpaler && u.rola !== "kapitan");
  }
}
