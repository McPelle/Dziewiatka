// 2.1.24 (tunel i szpaler, PLAN_MECZ3D pkt 3 i 5): sekwencja przedmeczowa nowej sceny meczu (MeczGrany3D) — JEDNA wersja dla
// stadionu 11 × 11, hali futsalu i areny plażowej (różnice z obiektu: plan.obiektPrzedmeczu). Własna mini-pętla z własną kamerą
// przed startem pętli meczu: kamera w tunelu za plecami drużyn → wyjście na płytę (sędziowie, kapitanowie, dzieci z eskortą,
// drużyny; belka z herbami) → szeroko, drużyny idą na miejsca → szpaler: szereg twarzą do kamery głównej i przejazd kamery wzdłuż
// zawodników → oba składy → cięcie do pierwszego gwizdka (kamera wraca do reżysera). Pominięcie: dotknięcie (pointerdown na window).
// Nie dotyka odgrywacza ani silnika (bez rnd(), bez Math.random): wynik meczu i losowania bez zmian.
import * as THREE from "three";
import { kameraPrzedmeczu, obiektPrzedmeczu, planPrzedmeczu, polozenie, spoczynekSedziego, type Dyscyplina3D, type PlanPrzedmeczu, type Punkt } from "./plan";
import { zbudujTunel } from "./tunel";
import { eskortaPlanu, klatkaUczestnikow } from "./szpaler";
import { warstwaPrzedmeczu, type DaneBelki } from "./belka";
import type { Postac } from "../../three/zawodnik3d";
import { czyEskorta } from "../../three/realizm3d/eskorta3d";
import { oprawaRozgrywek } from "../../../engine/realizmMeczu/oprawaRozgrywek";
import type { MeczLive } from "../../../engine/meczNaZywo";
import type { StanGry, Zawodnik } from "../../../engine/types";
import { kolejnoscWyjscia } from "../../three/realizm3d/wyjscieDruzyn";

export interface KontekstPrzedmeczu {
  host: HTMLElement; scena: THREE.Scene; kamera: THREE.PerspectiveCamera; rysuj: () => void; W: () => number; H: () => number;
  dyscyplina: Dyscyplina3D; boisko: { dl: number; sz: number };
  /** id zawodników na boisku [gospodarze, goście] (kolejność składu), kapitanowie, zawodnik silnika (rytuały; hala — brak), id sędziów */
  druzyny: [readonly string[], readonly string[]]; kapitanowie: [string | null, string | null]; zawodnik: (id: string) => Zawodnik | undefined; sedziowie: readonly string[];
  postacie: Map<string, Postac>; sedziowie3d: Map<string, Postac>;
  /** koszulki dzieci z eskorty (akademia gospodarzy) albo false — bez eskorty */ eskorta: [string, string] | false;
  belka: DaneBelki;
  /** start sekwencji (czas trwania [s]) — np. plansza rozgrywek na bandach LED */ start?: (T: number) => void;
  /** co klatkę: oprawa obiektu (łuk wejściowy, baner koła — `wyjscie` w skali 10 → 0 jak w starej scenie), LED, cień słońca za kadrem */
  klatkaSceny?: (czas: number, wyjscie: number, dt: number, cel: [number, number, number]) => void;
  /** HUD meczu (tabelka, joystick, przyciski) — schowany na czas przedmeczu */ hud?: (widoczny: boolean) => void;
  /** pierwsza narysowana klatka (zdjęcie kurtyny) */ gotowa?: () => void;
  /** stały czas na klatkę (narzędzia) */ czasNaKlatke?: () => number | undefined;
  /** pauza (scena ukryta pod ekranem przedmeczowym, tempo 0) — czas stoi, bez rysowania */ stoi: () => boolean;
  anulowano: () => boolean;
}

/** Czy grać przedmecz: początek meczu, nie powtórka ani narzędzia (zrzuty na stałym kroku czasu); localStorage dz_przedmecz:
 *  „1” — zawsze (zrzuty sekwencji), „0” — nigdy. */
export function czyPrzedmecz(o: { min: number; koniec: boolean; narzedzia: boolean }): boolean {
  let lk: string | null = null; try { lk = typeof localStorage !== "undefined" ? localStorage.getItem("dz_przedmecz") : null; } catch { lk = null; }
  if (lk === "0") return false; if (lk === "1") return o.min === 0 && !o.koniec;
  return o.min === 0 && !o.koniec && !o.narzedzia;
}

/** Dzieci z eskorty (realizm3d/eskorta3d: Ekstraklasa, I i II liga, puchary; hala i plaża — bez) → koszulki akademii gospodarzy. */
export const eskortaMeczu = (jedenastki: boolean, poziom: number, puchar: boolean, widzowie: number, barwy: [string, string]): [string, string] | false =>
  jedenastki && czyEskorta(poziom, { puchar, widzowie }) ? barwy : false;

/** Podpis nad belką: rozgrywki i faza z oprawy rozgrywek („PKO BP EKSTRAKLASA · 15. KOLEJKA”); hala / plaża — dyscyplina. */
export function podpisBelki(s: StanGry, m: MeczLive, d: Dyscyplina3D): string {
  if (d !== "11") return d === "futsal" ? "FUTSAL" : "PIŁKA NOŻNA PLAŻOWA";
  try { const o = oprawaRozgrywek(s, m); return [o.krotka || o.nazwa.toUpperCase(), o.faza].filter(Boolean).join(" · "); } catch { return ""; }
}

/** Plan dla kontekstu (też dla testów i diagnostyki). */
export const planKontekstu = (k: Pick<KontekstPrzedmeczu, "dyscyplina" | "boisko" | "druzyny" | "kapitanowie" | "zawodnik" | "sedziowie" | "eskorta">): PlanPrzedmeczu =>
  planPrzedmeczu(obiektPrzedmeczu(k.dyscyplina, k.boisko), k.druzyny, k.kapitanowie, (ids, kap) => kolejnoscWyjscia(ids, kap, k.zawodnik), k.sedziowie, !!k.eskorta);

/** Odegranie przedmeczu; kończy się (resolve) po sekwencji, po pominięciu albo przy zwolnieniu sceny. */
export function odegrajPrzedmecz(k: KontekstPrzedmeczu): Promise<void> {
  const p = planKontekstu(k);
  const tunel = zbudujTunel(p.ob, k.belka.barwy[0]); if (tunel) k.scena.add(tunel);
  const eskorta = k.eskorta ? eskortaPlanu(p, k.eskorta, k.scena) : null;
  const warstwa = warstwaPrzedmeczu(k.host, k.belka);
  const tab = k.host.parentElement?.querySelector<HTMLElement>('[data-testid="tabelka-wyniku"]') ?? null; const tabWid = tab?.style.visibility ?? "";
  if (tab) tab.style.visibility = "hidden"; k.hud?.(false);
  // narzędzia (zrzuty sekwencji, dz_przedmecz = 1): window.__przedmecz — plan, bieżący czas i ujęcie, ustawienie czasu (stop-klatka)
  const narz: { T: number; t: number; uj: string; kolejnosc: string[]; stop?: number; pomin: () => void } = { T: p.T, t: 0, uj: "", kolejnosc: [...p.uczestnicy].sort((a, b) => a.nr - b.nr).map((u) => `${u.rola}:${u.id}`), pomin: () => undefined };
  let test = false; try { test = localStorage.getItem("dz_przedmecz") === "1"; } catch { /* */ }
  if (test) (window as unknown as { __przedmecz?: typeof narz }).__przedmecz = narz;
  const czolo = p.uczestnicy.filter((u) => u.rola === "kapitan" || (u.kol !== -1 && u.rola === "zawodnik")).slice(0, 2);
  const srodek = (t: number): Punkt => { if (!czolo.length) return p.ob.wylot; let x = 0, z = 0; for (const u of czolo) { const q = polozenie(u, p.ob.v, t); x += q.x; z += q.z; } return [x / czolo.length, z / czolo.length]; };
  k.start?.(p.T);
  return new Promise<void>((ok) => {
    let t = 0, ost = performance.now(), raf = 0, koniec = false, klatki = 0;
    const zakoncz = () => {
      if (koniec) return; koniec = true; cancelAnimationFrame(raf); window.removeEventListener("pointerdown", pomin);
      if (tunel) { k.scena.remove(tunel); tunel.geometry.dispose(); (tunel.material as THREE.Material).dispose(); }
      if (eskorta) { k.scena.remove(eskorta.obiekt); eskorta.obiekt.geometry.dispose(); (eskorta.obiekt.material as THREE.Material).dispose(); eskorta.obiekt.dispose(); }
      if (tab) tab.style.visibility = tabWid; k.hud?.(true);
      // sędziowie spoza boiska (czwarty, mierzący czas) zostają przy linii, nie w szeregu — trzech na boisku przejmie AI sędziów
      p.uczestnicy.filter((u) => u.rola === "sedzia").forEach((u, i) => { const pc = k.sedziowie3d.get(u.id); if (pc) { const [x, z] = spoczynekSedziego(p.ob, i); pc.g.position.set(x, 0, z); pc.g.rotation.y = i < 3 ? 0 : Math.PI; } });
      try { k.klatkaSceny?.(performance.now() / 1000, 0, 0, [0, 0, 0]); } catch { /* */ }
      // cięcie do meczu: czarna zasłona schodzi w 0,4 s już nad pierwszą klatką pętli meczu
      warstwa.belka(false); warstwa.zaciemnij(1); setTimeout(() => { warstwa.zaciemnij(0); setTimeout(warstwa.zdejmij, 450); }, 60);
      ok();
    };
    const pomin = () => { if (klatki > 0) zakoncz(); }; window.addEventListener("pointerdown", pomin); narz.pomin = zakoncz;
    const krok = () => {
      if (koniec) return;
      if (k.anulowano()) { zakoncz(); return; }
      raf = requestAnimationFrame(krok);
      const teraz = performance.now(), ms = teraz - ost; ost = teraz;
      if (k.stoi()) return;
      const dt = k.czasNaKlatke?.() ?? Math.min(0.05, ms / 1000);
      t = narz.stop ?? t + (klatki ? dt : 0); narz.t = t;
      if (t >= p.T && narz.stop === undefined) { zakoncz(); return; }
      const kam = kameraPrzedmeczu(p, t, srodek); narz.uj = kam.uj;
      if (tunel) tunel.visible = kam.uj === "tunel" || kam.uj === "wyjscie"; // z wysoka korytarz za trybuną byłby widać jako bryła — tylko w ujęciach przy wylocie
      klatkaUczestnikow(p, { postacie: k.postacie, sedziowie: k.sedziowie3d, eskorta, zawodnik: k.zawodnik }, t, teraz / 1000, dt, kam.uj === "szpaler" || kam.uj === "sklad");
      const c = k.kamera; c.position.set(...kam.poz); c.lookAt(...kam.cel);
      const asp = k.W() / k.H(); if (Math.abs(c.fov - kam.fov) > 0.01 || Math.abs(c.aspect - asp) > 0.001) { c.fov = kam.fov; c.aspect = asp; c.updateProjectionMatrix(); }
      try { k.klatkaSceny?.(teraz / 1000, Math.max(0.01, 10 * (1 - t / p.T)), dt, kam.cel); } catch { /* */ }
      warstwa.belka(t >= p.belka[0] && t < p.belka[1]);
      warstwa.zaciemnij(narz.stop === undefined ? Math.max(0, (t - (p.T - 0.5)) / 0.5) : 0);
      k.rysuj(); klatki++;
      if (klatki === 1) k.gotowa?.();
    };
    raf = requestAnimationFrame(krok);
  });
}
