// [mecz3d] 2.1.24 — haki nowej sceny meczu (MeczGrany3D, właściciel: sesja 4) dla innych sesji, bez edycji samej sceny:
//  • postać (sesja 5, generator ubioru / model postaci): wołany przy tworzeniu KAŻDEJ postaci zawodnika (11 × 11, hala, plaża),
//    po stworzPostac i opasce, przed dodaniem do sceny — warstwyPoUtworzeniu (getry, czapka, lajkry w skórze); opcjeModeluUbioru —
//    hak opcji PRZED stworzPostac (zarejestrujHakOpcjiPostaci), żeby nie budować postaci drugi raz;
//  • zdarzenia (sesja 5, emocje twarzy): gol, strzał obok, obrona, faul, kartka, kontuzja, koniec — z miejsca, gdzie scena reaguje;
//  • otoczenie (sesja 7, ludzie poza boiskiem, flagi, oprawy): zaloz(…) raz po zbudowaniu stadionu, klatka(…) co klatkę rysowania
//    (nie w powtórce — wtedy `powtorka: true`), zwolnij() przy zamknięciu sceny (geometrie, materiały, tekstury — po stronie haka).
// Rejestracja przy imporcie modułu sesji (jak haki silnika), zwraca funkcję wyrejestrowania. Hak nie woła rnd() silnika (wynik i
// strumień losów meczu zostają 1:1; do wariantów wyglądu — ziarno z id), błąd haka nie zatrzymuje meczu.
// Budżet klatek (telefon): `profil` = "lekki" | "pelny" (lekka scena = słaby telefon) i `jakosc` 0–3 — ludzie poza boiskiem w
// najniższym LOD albo instancjach (THREE.InstancedMesh), na profilu lekkim mniej.
import { poraP, oddechKroku, miejsce } from "../mecz2/silnik/obraz/szybkieWczytanie";
const kL0_ = miejsce(), kL1_ = miejsce();
import type * as THREE from "three";
import type { MeczLive } from "../../engine/meczNaZywo";
import type { StanGry, Zawodnik } from "../../engine/types";
import type { Postac, stworzPostac } from "../three/zawodnik3d";

export interface KontekstPostaci { id: string; sd: 0 | 1; bramkarz: boolean; zawodnik?: Zawodnik; s: StanGry; m: MeczLive; lekka: boolean; hala: boolean;
  /** pogoda meczu (jak w scenie), data i godzina meczu, pora (noc / wieczór z poraMeczu) */ pogoda?: string; data?: Date; godz?: string; noc: boolean; wieczor: boolean;
  /** 2.1.27 (G58, sesja 3): temperatura dnia meczu [°C] z silnika dyscypliny (plaża: futsalPlaza/nawierzchnia.temperaturaPlazy z terminu) —
   *  ubiór z niej zamiast planu pogody klubu; brak (11 × 11, hala) — jak dotąd */ temp?: number;
  /** komplet drużyny w tym meczu (dobór strojów MeczNaZywo albo barwy klubu) — pole albo bramkarz wg `bramkarz` */
  kit: { baza: string; dodatek: string; wzor?: string; /** pełny wzór koszulki (strojeDane.pelnyWzor) */ wzorSvg?: string; /** szczegóły z danych, np. osobna barwa rękawów */ wyglad?: unknown; spodenki: string; getry: string; /** kod kołnierza kompletu (generatorKolnierzy) */ kolnierz?: string } }
export type HakPostaci = (p: Postac, k: KontekstPostaci) => void;
/** Opcje tworzenia postaci (stworzPostac) — dla haka PRZED budową (dlugiRekaw, termo, lajkry, skarpety, buty, korki, nazwisko…). */
export type OpcjePostaci = Partial<Parameters<typeof stworzPostac>[0]>;
export type HakOpcjiPostaci = (k: KontekstPostaci) => OpcjePostaci | undefined;

export interface KontekstOtoczenia {
  scena: THREE.Scene; s: StanGry; m: MeczLive; /** grupa stadionu (trybuny, dach, otoczenie) */ stadion: THREE.Object3D;
  /** wymiary boiska w metrach (11 × 11 105 × 68; hala, plaża — z dyscypliny) */ boisko: { dl: number; sz: number };
  /** 2.2.0: drużyny hali i plaży (nie ma ich w s.kluby) — nazwa i herb na koszulkach kibiców */ druzyny?: { nazwa: string; miasto?: string; herb?: string | null }[];
  profil: "lekki" | "pelny"; jakosc: number; noc: boolean; pogoda?: unknown; data?: Date; hala: boolean;
  /** scena powtórki akcji (druga MeczGrany3D nad meczem w MeczNaZywo / Analiza meczu) — bez dźwięku i ciężkiego otoczenia, mecz pod spodem już je ma */ powtorkaAkcji: boolean;
}
export interface OtoczenieSceny { klatka?: (t: number, dt: number, o: { m: MeczLive; powtorka: boolean; kamera: THREE.Camera; /** miejsce piłki — kamery telewizyjne obracają się za grą */ pilka?: THREE.Vector3 }) => void; zwolnij?: () => void; ustawJakosc?: (j: number, lekka: boolean) => void;
  /** 2.1.25 (S7): budowa porcjami — synchroniczne kroki, które scena wykona po kolei z porcją planera między nimi, przed pierwszą
   *  klatką (start bez długich zadań); nie wykonane kroki dokończy pierwsza klatka haka, jak dawniej */ kroki?: (() => void)[] }
export type HakOtoczenia = (k: KontekstOtoczenia) => OtoczenieSceny | null | undefined;

/** Zdarzenie meczu dla reakcji postaci (sesja 5 — emocje twarzy): jedno źródło — szyna zdarzeń rdzenia w scenie (+ urazy i koniec
 *  z silnika). `id` — zawodnik (przy „koniec” pusty, po jednym na drużynę), `sd` — strona rdzenia (0 gospodarze sceny, jak ciala). */
export interface ZdarzenieHaka { rodzaj: "gol" | "strzalObok" | "obrona" | "faul" | "kontuzja" | "kartka" | "koniec"; id: string; sd: 0 | 1; minuta: number; m: MeczLive; kartka?: "zolta" | "czerwona"; ofiara?: string; /** w scenie trwa powtórka (np. gola) — reakcje twarzy pominąć, żeby strzelec nie cieszył się drugi raz */ powtorka: boolean }
export type HakZdarzen = (z: ZdarzenieHaka) => void;
const hakiZdarzen = new Set<HakZdarzen>();
export function zarejestrujHakZdarzen(f: HakZdarzen): () => void { hakiZdarzen.add(f); return () => { hakiZdarzen.delete(f); }; }
export function wywolajHakiZdarzen(z: ZdarzenieHaka): void { for (const f of hakiZdarzen) { try { f(z); } catch (e) { console.warn("[mecz3d] hak zdarzeń:", e); } } }
export const saHakiZdarzen = (): boolean => hakiZdarzen.size > 0;

/** Fazy meczu w scenie (sesja 5 — dresy na wyjście; nadają: przedmecz sesji 3 „wyjscie”, „hymn”, scena „start” przy pierwszej
 *  minucie gry, „przerwa” i „drugaPolowa”, „koniec”). Jedna faza nadana raz na mecz (poza przerwą przy dogrywce). */
export type FazaMeczu = "wyjscie" | "hymn" | "start" | "przerwa" | "drugaPolowa" | "koniec";
export type HakFazy = (faza: FazaMeczu, m: MeczLive) => void;
const hakiFazy = new Set<HakFazy>();
export function zarejestrujHakFazy(f: HakFazy): () => void { hakiFazy.add(f); return () => { hakiFazy.delete(f); }; }
export function wywolajHakiFazy(faza: FazaMeczu, m: MeczLive): void { for (const f of hakiFazy) { try { f(faza, m); } catch (e) { console.warn("[mecz3d] hak fazy:", e); } } }

const hakiPostaci = new Set<HakPostaci>(), hakiOtoczenia = new Set<HakOtoczenia>(), hakiOpcji = new Set<HakOpcjiPostaci>();
/** Hak PRZED stworzPostac (sesja 5 — opcjeModeluUbioru): wynik scalany po wyglądzie (wyglad3D), a PRZED regułami dyscypliny
 *  (plaża boso, podeszwa halowa), rękawicami bramkarza, projektem, kolorami kompletu i numerem — tych nie nadpisze.
 *  Wyjątek: `nazwisko` z haka (napis na koszulce wg rozgrywek) ma pierwszeństwo przed nazwiskiem z kartoteki. */
export function zarejestrujHakOpcjiPostaci(f: HakOpcjiPostaci): () => void { hakiOpcji.add(f); return () => { hakiOpcji.delete(f); }; }
/** Scena: opcje z haków przed budową postaci (kolejne haki nadpisują wcześniejsze). */
export function opcjeZHakow(k: KontekstPostaci): OpcjePostaci {
  let w: OpcjePostaci = {};
  for (const f of hakiOpcji) { try { const o = f(k); if (o) w = { ...w, ...o }; } catch (e) { console.warn("[mecz3d] hak opcji postaci:", e); } }
  return w;
}
/** 2.1.26 [stroje] (sesja 5, hak dla sędziów — nicNieGinie „sędziowie: ubiór z generatora”): zespół sędziowski nowej sceny
 *  dostaje ubiór z generatora (engine/generatorUbioru/sedzia → ubior3d.opcjeSedziego3d / warstwySedziego), jak stara scena Mecz3D.
 *  Scena: `opcjeSedziegoZHakow(k)` scala po stroju kolegium (strojS), przed nr/seed; `wywolajHakiSedziego(p, k)` po stworzPostac. */
export interface KontekstSedziego { id: string; /** DNA osoby (obsada), brak — z id */ dna?: number; s: StanGry; m: MeczLive; lekka: boolean;
  pogoda?: string; data?: Date; godz?: string; /** 2.1.27 (G58): temperatura dnia meczu z silnika dyscypliny (jak KontekstPostaci.temp) */ temp?: number; /** strój kolegium rozgrywek w tej scenie (parametrySedziego3d) */ strojS: Record<string, unknown> }
export type HakOpcjiSedziego = (k: KontekstSedziego) => OpcjePostaci | undefined;
export type HakSedziego = (p: Postac, k: KontekstSedziego) => void;
const hakiOpcjiSedziego = new Set<HakOpcjiSedziego>(), hakiSedziego = new Set<HakSedziego>();
export function zarejestrujHakOpcjiSedziego(f: HakOpcjiSedziego): () => void { hakiOpcjiSedziego.add(f); return () => { hakiOpcjiSedziego.delete(f); }; }
export function zarejestrujHakSedziego(f: HakSedziego): () => void { hakiSedziego.add(f); return () => { hakiSedziego.delete(f); }; }
export function opcjeSedziegoZHakow(k: KontekstSedziego): OpcjePostaci {
  let w: OpcjePostaci = {};
  for (const f of hakiOpcjiSedziego) { try { const o = f(k); if (o) w = { ...w, ...o }; } catch (e) { console.warn("[mecz3d] hak opcji sędziego:", e); } }
  return w;
}
export function wywolajHakiSedziego(p: Postac, k: KontekstSedziego): void { for (const f of hakiSedziego) { try { zawolaj(f, p, k); } catch (e) { console.warn("[mecz3d] hak sędziego:", e); } } }
/** wywolajHakiSedziego w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function wywolajHakiSedziegoKroki(p: Postac, k: KontekstSedziego): Promise<void> { for (const f of hakiSedziego) { if (poraP(kL1_)) await oddechKroku();  try { (await zawolajKroki(f, p, k)); } catch (e) { console.warn("[mecz3d] hak sędziego:", e); } } }
export function zarejestrujHakPostaci(f: HakPostaci): () => void { hakiPostaci.add(f); return () => { hakiPostaci.delete(f); }; }
export function zarejestrujHakOtoczenia(f: HakOtoczenia): () => void { hakiOtoczenia.add(f); return () => { hakiOtoczenia.delete(f); }; }

/** Scena: po utworzeniu postaci zawodnika. */
export function wywolajHakiPostaci(p: Postac, k: KontekstPostaci): void {
  for (const f of hakiPostaci) { try { zawolaj(f, p, k); } catch (e) { console.warn("[mecz3d] hak postaci:", e); } }
}
/** wywolajHakiPostaci w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function wywolajHakiPostaciKroki(p: Postac, k: KontekstPostaci): Promise<void> {
  for (const f of hakiPostaci) { if (poraP(kL0_)) await oddechKroku();  try { (await zawolajKroki(f, p, k)); } catch (e) { console.warn("[mecz3d] hak postaci:", e); } }
}
/** Scena: po zbudowaniu stadionu — zwraca jedno otoczenie łączące wszystkie haki (klatka / jakość / zwolnij po kolei). */
import { wKrokach, zawolaj, zawolajKroki, zKrokami } from "../mecz2/silnik/obraz/szybkieWczytanie";
export function zalozOtoczenie(k: KontekstOtoczenia): Required<OtoczenieSceny> {
  const lista: OtoczenieSceny[] = [];
  for (const f of hakiOtoczenia) { try { const o = f(k); if (o) lista.push(o); } catch (e) { console.warn("[mecz3d] hak otoczenia:", e); } }
  return {
    klatka: (t, dt, o) => { for (const x of lista) { try { x.klatka?.(t, dt, o); } catch { /* otoczenie nie zatrzymuje meczu */ } } },
    ustawJakosc: (j, l) => { for (const x of lista) { try { x.ustawJakosc?.(j, l); } catch { /* — */ } } },
    zwolnij: () => { for (const x of lista.splice(0)) { try { x.zwolnij?.(); } catch { /* — */ } } },
    kroki: lista.flatMap((x) => (x.kroki ?? []).map((f) => zKrokami(() => { try { f(); } catch (e) { console.warn("[mecz3d] krok otoczenia:", e); } }, async () => { try { await wKrokach(f); } catch (e) { console.warn("[mecz3d] krok otoczenia:", e); } }))),
  };
}
