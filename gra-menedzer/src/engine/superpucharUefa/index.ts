// SUPERPUCHAR UEFA (paczka P3, punkt 47) — JEDEN moduł dla kariery menedżera, kariery zawodnika i świata reprezentacji.
// Czysty TypeScript (bez React Native, bez DOM): termin, para, rozstrzygnięcie, archiwum, trofeum i medale.
//
// Realia (źródła tylko w kodzie — w grze bez źródeł):
//  • Regulamin Superpucharu UEFA 2026 (documents.uefa.com): zwycięzca Ligi Mistrzów kontra zwycięzca Ligi Europy, JEDEN mecz
//    na neutralnym stadionie wybranym przez Komitet Wykonawczy UEFA (art. 14.01), godzinę ustala administracja UEFA (14.02);
//    przy remisie po regulaminowym czasie BEZ dogrywki — od razu rzuty karne wg Przepisów Gry IFAB (art. 12.01–12.02);
//    trofeum: oryginał zostaje w UEFA, zwycięzca dostaje pełnowymiarową replikę; 50 złotych medali dla zwycięzcy i 50 srebrnych
//    dla pokonanego (art. 9.01–9.03); numery 1–99 i nazwiska na plecach (art. 28); odznaki: obrońca LM — odznaka obrońcy LM
//    (albo wielokrotnego zwycięzcy) na prawym rękawie, obrońca LE — odznaka obrońcy LE, oraz odznaka kampanii UEFA (art. 30).
//  • uefa.com „The 2026 UEFA Super Cup in Salzburg: all you need to know”: środa 12.08.2026, 21:00 CET, Stadion Salzburg —
//    Paris Saint-Germain (zwycięzca LM 2025/26) i Aston Villa (zwycięzca LE 2025/26); trofeum 58 cm, 12,2 kg (od 2006 r.).
//  • Kolejne edycje: gospodarz z engine/gospodarzeTurniejow (2027 Amsterdam, 2028 Astana — decyzje UEFA; dalej — wybór gry),
//    termin: MODEL gry — środa w dniach 10–16 sierpnia (2023: 16.08, 2024: 14.08, 2025: 13.08, 2026: 12.08), 21:00.
// Uczestnicy: obrońcy tytułów LM i LE sezonu UEFA (s.uefa.obroncy — w 2026 z prawdziwych danych, potem zwycięzcy z gry).
import type { StanGry } from "../types";
import { rozstrzygnij } from "../rozstrzygniecie";
import { silaKlubu } from "../swiat";
import { dodajTrofeum, medaleDlaKadry } from "../nagrody";
import { gospodarze } from "../gospodarzeTurniejow/stan";
import { przytnijSkrzynke } from "../skrzynka";
import { kluczUefaKlubu, rolaWSuperpucharzeUefa } from "./rola";
export { kluczUefaKlubu, rolaWSuperpucharzeUefa };

export const NAZWA_SUPERPUCHARU_UEFA = "Superpuchar UEFA";
export const KOD_TROFEUM_SUPERPUCHARU_UEFA = "superpuchar-uefa";
/** Model trofeum (oryginalny projekt gry, engine/projektyTrofeow — nie kopia trofeum UEFA). */
export const MODEL_TROFEUM_SUPERPUCHARU_UEFA = "proj:spuefa";

export interface SuperpucharUefa {
  rok: number;
  /** klucze uczestników w generatorze UEFA („pl:<id>” — klub polski, inaczej id klubu europejskiego) */ lm: string; le: string;
  lmNazwa: string; leNazwa: string;
  data: string; godz: string; stadion: string; miasto: string; kraj: string;
  /** prawdziwe dane edycji (termin, stadion, para) — 1; termin z modelu gry — 0 */ real: 0 | 1;
  wynik?: string; zwyciezca?: "lm" | "le"; naZywo?: boolean;
}
export interface ArchiwumSuperpucharuUefa { rok: number; zw: string; fin: string; wynik: string; miejsce: string }

/** Prawdziwa edycja 2026 (uefa.com). Stadion pod nazwą UEFA (bez nazwy sponsora obiektu — stadion „czysty”). */
const ZNANE: Record<number, Pick<SuperpucharUefa, "data" | "godz" | "stadion" | "miasto" | "kraj">> = {
  2026: { data: "2026-08-12", godz: "21:00", stadion: "Stadion Salzburg", miasto: "Salzburg", kraj: "AUT" },
};
/** Nazwy stadionów w wersji UEFA (obiekty z nazwą sponsora grają pod nazwą neutralną). */
const NAZWY_UEFA: Record<string, string> = { "Red Bull Arena": "Stadion Salzburg", "Johan Cruijff ArenA": "Amsterdam Arena" };

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Termin edycji: prawdziwy (2026) albo model gry — środa 10–16 sierpnia. */
export function dataSuperpucharuUefa(rok: number): string {
  const z = ZNANE[rok]; if (z) return z.data;
  for (let d = 10; d <= 16; d++) { const x = new Date(rok, 7, d, 12); if (x.getDay() === 3) return iso(x); }
  return `${rok}-08-12`;
}

type StanSU = StanGry;
const st = (s: StanGry) => s as StanSU;

/** Id klubu w s.kluby dla klucza UEFA (polski — wprost; zagraniczny — klub-gość, gdy już przygotowany). */
export function idKlubuZKlucza(s: StanGry, k: string): string | undefined {
  if (k.startsWith("pl:")) return s.kluby[k.slice(3)] ? k.slice(3) : undefined;
  const g = s.uefa?.goscie?.[k]; return g && s.kluby[g] ? g : undefined;
}

/** Bieżąca (nierozegrana albo ostatnia) edycja. */
export function superpucharUefa(s: StanGry): SuperpucharUefa | undefined { return st(s).superpucharUefa; }
export function archiwumSuperpucharuUefa(s: StanGry): ArchiwumSuperpucharuUefa[] { return Object.values(st(s).superpucharUefaHist ?? {}).sort((a, b) => b.rok - a.rok); }

/** Zakłada edycję sezonu UEFA `s.uefa` (obrońcy LM i LE), gdy jeszcze jej nie ma. Idempotentne. */
export function zaplanujSuperpucharUefa(s: StanGry): SuperpucharUefa | undefined {
  const sz = s.uefa; if (!sz) return undefined;
  const x = st(s);
  if (x.superpucharUefa?.rok === sz.rok) return x.superpucharUefa;
  if (x.superpucharUefaHist?.[sz.rok]) return undefined;
  const lm = sz.obroncy.LM, le = sz.obroncy.LE; if (!lm || !le || lm === le) return undefined;
  const nazwa = (k: string) => sz.uczestnicy[k]?.nazwa ?? (k.startsWith("pl:") ? s.kluby[k.slice(3)]?.nazwa : undefined) ?? k;
  const z = ZNANE[sz.rok];
  let stadion = z?.stadion, miasto = z?.miasto, kraj = z?.kraj;
  if (!z) {
    let d: ReturnType<typeof gospodarze> = null; try { d = gospodarze(s, "spuefa", sz.rok); } catch { d = null; }
    const so = d?.st?.[0];
    if (so) { stadion = NAZWY_UEFA[so[0]] ?? so[0]; miasto = so[1]; kraj = d!.kraje[0]; } else if (d?.miasto) { miasto = d.miasto; kraj = d.kraje[0]; stadion = `stadion w mieście ${d.miasto}`; }
  }
  x.superpucharUefa = { rok: sz.rok, lm, le, lmNazwa: nazwa(lm), leNazwa: nazwa(le), data: dataSuperpucharuUefa(sz.rok), godz: z?.godz ?? "21:00",
    stadion: stadion ?? "stadion neutralny wskazany przez UEFA", miasto: miasto ?? "", kraj: kraj ?? "", real: z ? 1 : 0 };
  const moj = rolaWSuperpucharzeUefa(s, s.mojKlub);
  const sp = x.superpucharUefa;
  wiad(s, moj
    ? `🏆 Zagramy o Superpuchar UEFA! ${sp.lmNazwa} (zwycięzca Ligi Mistrzów) – ${sp.leNazwa} (zwycięzca Ligi Europy) · ${dzien(sp.data)}, ${sp.godz} · ${sp.stadion}${sp.miasto && !sp.stadion.includes(sp.miasto) ? `, ${sp.miasto}` : ""}. Jeden mecz, przy remisie od razu rzuty karne.`
    : `🏆 Superpuchar UEFA ${sp.rok}: ${sp.lmNazwa} – ${sp.leNazwa} · ${dzien(sp.data)} · ${sp.stadion}${sp.miasto && !sp.stadion.includes(sp.miasto) ? `, ${sp.miasto}` : ""}.`);
  return sp;
}

const dzien = (d: string) => d.split("-").reverse().join(".");
function wiad(s: StanGry, tekst: string) { s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst }); try { przytnijSkrzynke(s); } catch { /* skrzynka */ } }

/** Mecz klubu gracza do rozegrania dziś (albo zaległy do 2 dni po terminie) — para [obrońca LM, obrońca LE] w s.kluby.
 *  `przygotujGoscia` (most UEFA) tworzy klub-gościa z prawdziwą kadrą, gdy rywal jest zagraniczny. */
export function superpucharUefaGracza(s: StanGry, dzis: Date, przygotujGoscia?: (k: string) => string | undefined): { para: [string, string]; nazwa: string; sp: SuperpucharUefa } | null {
  const sp = superpucharUefa(s); if (!sp || sp.wynik) return null;
  const rola = rolaWSuperpucharzeUefa(s, s.mojKlub); if (!rola) return null;
  const d = iso(dzis); if (d < sp.data) return null;
  const po = new Date(`${sp.data}T12:00:00`); po.setDate(po.getDate() + 2); if (d > iso(po)) return null;
  const id = (k: string) => idKlubuZKlucza(s, k) ?? przygotujGoscia?.(k);
  const a = id(sp.lm), b = id(sp.le); if (!a || !b) return null;
  return { para: [a, b], nazwa: NAZWA_SUPERPUCHARU_UEFA, sp };
}

/** Opis meczu dla generatorów (naszywki, oprawa TV, stadion): nazwa + obiekt neutralny. */
export function opisMeczuSuperpucharuUefa(sp: SuperpucharUefa): { nazwa: string; dogrywka: false; neutralny: true; obiekt: string; data: string } {
  return { nazwa: NAZWA_SUPERPUCHARU_UEFA, dogrywka: false, neutralny: true, obiekt: `${sp.stadion}${sp.miasto && !sp.stadion.includes(sp.miasto) ? `, ${sp.miasto}` : ""}`, data: sp.data };
}

/** Rozliczenie: archiwum, trofeum (replika) i medale (50 złotych / 50 srebrnych) dla klubów świata gry, wiadomość, zarząd. */
export function rozliczSuperpucharUefa(s: StanGry, lmWygral: boolean, wynik: string, naZywo: boolean): void {
  const sp = superpucharUefa(s); if (!sp || sp.wynik) return;
  sp.wynik = wynik; sp.zwyciezca = lmWygral ? "lm" : "le"; sp.naZywo = naZywo;
  const zw = lmWygral ? sp.lmNazwa : sp.leNazwa, fin = lmWygral ? sp.leNazwa : sp.lmNazwa;
  (st(s).superpucharUefaHist ??= {})[sp.rok] = { rok: sp.rok, zw, fin, wynik, miejsce: `${sp.stadion}${sp.miasto && !sp.stadion.includes(sp.miasto) ? `, ${sp.miasto}` : ""}` };
  const idZw = idKlubuZKlucza(s, lmWygral ? sp.lm : sp.le), idFin = idKlubuZKlucza(s, lmWygral ? sp.le : sp.lm);
  const polski = (id?: string) => !!id && !(s.kluby[id] as { goscUefa?: number } | undefined)?.goscUefa;
  if (polski(idZw)) {
    dodajTrofeum(s, idZw!, { sezon: s.sezon, kod: KOD_TROFEUM_SUPERPUCHARU_UEFA, nazwa: `${NAZWA_SUPERPUCHARU_UEFA} ${sp.rok}`, rozgrywki: NAZWA_SUPERPUCHARU_UEFA, model3d: MODEL_TROFEUM_SUPERPUCHARU_UEFA, forma: "puchar", miejsce: 1, medal: "zloty", pewnosc: "potwierdzone" });
    medaleDlaKadry(s, idZw!, "zloty", NAZWA_SUPERPUCHARU_UEFA);
  }
  if (polski(idFin)) medaleDlaKadry(s, idFin!, "srebrny", NAZWA_SUPERPUCHARU_UEFA);
  const moj = rolaWSuperpucharzeUefa(s, s.mojKlub); const wygralMoj = moj && ((moj === "LM") === lmWygral);
  wiad(s, `🏆 Superpuchar UEFA ${sp.rok} (${sp.stadion}): ${sp.lmNazwa} ${wynik} ${sp.leNazwa} — trofeum dla ${zw}.${moj ? (wygralMoj ? " Superpuchar UEFA jest nasz! 50 złotych medali dla drużyny. 🎉" : " Srebrne medale — tym razem trofeum zostaje u rywala.") : ""}${moj && !naZywo ? " (mecz bez naszego prowadzenia z ławki)" : ""}`);
  if (moj && wygralMoj) s.zarzad = Math.min(100, s.zarzad + 3);
}

/** Krok dnia (dzien.ts, po kroku UEFA): zaplanowanie edycji i — po terminie bez meczu na żywo — rozstrzygnięcie silnikiem
 *  (90 minut, przy remisie od razu karne). Działa tak samo w każdym trybie: tryb nie ma tu znaczenia. */
export function superpucharUefaDzien(s: StanGry, dzis: Date): void {
  if (!s.uefa) return;
  zaplanujSuperpucharUefa(s);
  const sp = superpucharUefa(s); if (!sp || sp.wynik) return;
  const d = iso(dzis); if (d < sp.data) return;
  const moj = rolaWSuperpucharzeUefa(s, s.mojKlub);
  if (moj) { const po = new Date(`${sp.data}T12:00:00`); po.setDate(po.getDate() + 2); if (d <= iso(po)) return; } // czeka na mecz na żywo
  const sila = (k: string) => { const id = idKlubuZKlucza(s, k); return id && s.kluby[id] && !(s.kluby[id] as { goscUefa?: number }).goscUefa ? silaKlubu(s, id) : s.uefa?.uczestnicy[k]?.sila ?? 70; };
  const r = rozstrzygnij(sila(sp.lm), sila(sp.le), { dogrywka: false, neutralny: true });
  rozliczSuperpucharUefa(s, r.zwyciezca === "dom", r.tekst, false);
}
