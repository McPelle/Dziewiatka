// GENERATOR KORKÓW I SPRZĘTU OSOBISTEGO (#1156) — jedno API dla całej gry (README.md w tym katalogu).
//  • butyZawodnika(osoba, ctx)  — marka (wymyślona), linia, model, krój, materiał, kolorystyka, personalizacja, kontrakt, zużycie, szafka;
//  • butyNaMecz(buty, warunki)   — podeszwa FG/SG/AG/TF/MG/IC do nawierzchni i pogody (+ druga para na przerwę);
//  • rekawiceBramkarskie, akcesoriaZawodnika — osobiste dodatki;
//  • REJESTR: rejestrujDruzyneSprzetu / rejestrujKlubSprzetu(s, klubId) — gwarancja unikalności w drużynie (odcisk wizualny),
//    sprzetZRejestru(osoba, warunki) — droga dla scen 3D i kompletu meczowego (nogi.buty).
// Unikalność: deterministycznie z DNA/ID; w obrębie drużyny rejestr podbija `wariant` (inna kolorystyka/wzór), aż odcisk
// wizualny (znak marki + komórka koloru cholewki + komórka akcentu + wzór) będzie niepowtarzalny. Stabilność: para zmienia się
// tylko przy nowym pakiecie producenta (kontrakt), zakupie (co 1–3 sezony), zmianie kontraktu lub rozpadzie „szczęśliwych”.
import { butyZawodnika, dzienSezonu, kontraktButowy, sklepLokalny, ustawUmoweSprzetowa, wyczyscUmowySprzetowe, type UmowaSprzetowa } from "./buty";
import { butyNaMecz, ocenaPodeszwy } from "./podeszwa";
import { nawierzchniaDomyslna } from "../generatorPogody/boisko";
import { rekawiceBramkarskie, rekawiceDruzyny, akcesoriaZawodnika } from "./akcesoria";
import type { OsobaSprzetu, KontekstSprzetu, SprzetButow, WarunkiMeczuSprzetu, ButyNaMecz, NawierzchniaMeczu } from "./typy";
export * from "./typy";
export * from "./marki";
export { butyZawodnika, dzienSezonu, kontraktButowy, sklepLokalny, ustawUmoweSprzetowa, wyczyscUmowySprzetowe, type UmowaSprzetowa, butyNaMecz, ocenaPodeszwy, rekawiceBramkarskie, rekawiceDruzyny, akcesoriaZawodnika };
export { komorkaKoloru, NAZWA_WZORU, WZORY, type WzorCholewki } from "./kolory";

/** Czas gry (sezon, data) dla scen bez stanu — ustawiany przez rejestr (kompletMeczowy, ekrany). */
let CZAS: { sezon: number; data?: Date } = { sezon: 2025 };
const INFO = new Map<string, OsobaSprzetu>(), WARIANT = new Map<string, number>(), DOM = new Map<string, NawierzchniaMeczu>();
const ZNANE_DRUZYNY = new Map<string, string>(); // klucz drużyny → podpis składu (bez ponownego liczenia)
przyNowejGrze(() => { INFO.clear(); WARIANT.clear(); DOM.clear(); ZNANE_DRUZYNY.clear(); CZAS = { sezon: 2025 }; }); // łatka 1.19 (pkt 21): bez pamięci poprzedniej gry (buty zawodników wg id)
export function ustawCzasSprzetu(sezon: number, data?: Date): void { if (sezon !== CZAS.sezon || (data && data.getTime() !== CZAS.data?.getTime())) { CZAS = { sezon, data }; ZNANE_DRUZYNY.clear(); } }
export function czasSprzetu() { return CZAS; }

/** Rejestr drużyny: ustala `wariant` każdego zawodnika tak, by odciski wizualne butów w zespole się nie powtarzały.
 *  Kolejność wg id (stabilna; nowy zawodnik nie zmienia butów starszych stażem w rejestrze, chyba że koliduje z nim). */
export function rejestrujDruzyneSprzetu(klucz: string, osoby: OsobaSprzetu[], ctx: Partial<KontekstSprzetu> = {}): Map<string, SprzetButow> {
  const c: KontekstSprzetu = { sezon: ctx.sezon ?? CZAS.sezon, data: ctx.data ?? CZAS.data, nawierzchniaDomowa: ctx.nawierzchniaDomowa, barwy: ctx.barwy };
  const podpis = `${c.sezon}|${c.data?.toISOString().slice(0, 10) ?? ""}|${c.nawierzchniaDomowa ?? ""}|` + osoby.map((o) => `${o.id}:${o.poziom ?? ""}`).sort().join(",");
  const wynik = new Map<string, SprzetButow>();
  const zajete = new Set<string>();
  for (const o of [...osoby].sort((a, b) => (a.id < b.id ? -1 : 1))) {
    INFO.set(o.id, o); if (c.nawierzchniaDomowa) DOM.set(o.id, c.nawierzchniaDomowa);
    let w = 0, b = butyZawodnika(o, { ...c, wariant: 0 });
    while (zajete.has(b.odciskWizualny) && w < 40) { w++; b = butyZawodnika(o, { ...c, wariant: w }); }
    zajete.add(b.odciskWizualny); WARIANT.set(o.id, w); wynik.set(o.id, b);
  }
  ZNANE_DRUZYNY.set(klucz, podpis);
  return wynik;
}

type StanR = { sezon: number; kluby: Record<string, { poziom?: number; zawodnicy?: string[]; murawa?: string; barwyWlasne?: [string, string] } | undefined>; zawodnicy?: Record<string, { id: string; dna?: number; wiek?: number; imie?: string; nazwisko?: string; umiej?: number; kraj?: string; poz?: string; reprezentant?: string } | undefined> };
/** Rejestr całego klubu ze stanu gry (kadra + szczebel + nawierzchnia domowa). Tanio: liczy raz na dzień/sezon. */
export function rejestrujKlubSprzetu(s: StanR, klubId: string, data?: Date): void {
  const k = s.kluby?.[klubId]; if (!k?.zawodnicy?.length || !s.zawodnicy) return;
  ustawCzasSprzetu(s.sezon, data ?? CZAS.data);
  const podpis0 = ZNANE_DRUZYNY.get(klubId);
  const naw: NawierzchniaMeczu = (k.murawa as NawierzchniaMeczu | undefined) ?? nawierzchniaDomyslna(k.poziom ?? 5); // jak generatorPogody/boisko
  const osoby: OsobaSprzetu[] = [];
  for (const id of k.zawodnicy) { const z = s.zawodnicy[id]; if (!z) continue; osoby.push({ id: z.id, dna: z.dna, wiek: z.wiek, imie: z.imie, nazwisko: z.nazwisko, umiej: z.umiej, kraj: z.kraj, poz: z.poz, bramkarz: z.poz === "BR", poziom: k.poziom ?? 5, klubId, reprezentant: !!z.reprezentant }); }
  const podpis = `${CZAS.sezon}|${CZAS.data?.toISOString().slice(0, 10) ?? ""}|${naw}|` + osoby.map((o) => `${o.id}:${o.poziom ?? ""}`).sort().join(",");
  if (podpis0 === podpis) return;
  rejestrujDruzyneSprzetu(klubId, osoby, { nawierzchniaDomowa: naw, barwy: k.barwyWlasne });
}

/** Sprzęt zawodnika z rejestru (dane i wariant z rejestru drużyny; brak — z tego, co podano). */
export function sprzetZRejestru(o: OsobaSprzetu, ctx: Partial<KontekstSprzetu> = {}): SprzetButow {
  const inf = INFO.get(o.id);
  const os: OsobaSprzetu = inf ? { ...o, ...inf, dna: o.dna ?? inf.dna, wiek: o.wiek ?? inf.wiek } : o;
  return butyZawodnika(os, { sezon: ctx.sezon ?? CZAS.sezon, data: ctx.data ?? CZAS.data, nawierzchniaDomowa: ctx.nawierzchniaDomowa ?? DOM.get(o.id), barwy: ctx.barwy, derby: ctx.derby, wariant: ctx.wariant ?? WARIANT.get(o.id) ?? 0 });
}

/** Wygląd butów dla 3D (korki3d.ts: materialButa) — wszystko, co rysuje shader. */
export interface WzorButa3d { znak: number; pelny: boolean; wzor: number; sila: number; kroj: number; kolnierz: string; znakKolor: string; drugi: string; zuzycie: number; sygnowana: boolean;
  /** 1.6.3: nazwa marki, gdy znak 3D to logo z generatora (bez tła) */ logo?: string; sznurowki?: string; /** 0 mat, 1 połysk, 2 metalik, 3 perła */ wykonczenie?: number }
import { ZNAKI, type Kroj } from "./marki";
import { WZORY as WZ, jasnosc } from "./kolory";
import { przyNowejGrze } from "../resetModulow";
/** 1.6.3: znak marki zawsze czytelny na cholewce — przy zbyt małej różnicy jasności biały albo czarny. */
export function znakKontrast(znak: string, baza: string): string {
  if (!/^#[0-9a-f]{6}$/i.test(znak) || !/^#[0-9a-f]{6}$/i.test(baza)) return znak;
  return Math.abs(jasnosc(znak) - jasnosc(baza)) >= 0.3 ? znak : jasnosc(baza) > 0.5 ? "#141414" : "#f4f4f4";
}
const KROJE: Kroj[] = ["niski", "skarpeta", "bezSznurowek", "boczneSznurowanie"];
export function wzorButa3d(b: SprzetButow): WzorButa3d {
  const k = b.kolorystyka;
  return { znak: ZNAKI.indexOf(b.marka.znak), pelny: b.marka.pelny, wzor: WZ.indexOf(k.wzor), sila: k.sila, kroj: KROJE.indexOf(b.kroj), kolnierz: k.kolnierz, znakKolor: k.edycja === "zamalowana" ? k.baza : znakKontrast(k.znak, k.baza), drugi: k.akcent, zuzycie: b.zuzycie.poziom, sygnowana: k.edycja === "sygnowana",
    logo: b.marka.logo ? b.marka.nazwa : undefined, sznurowki: b.detal.sznurowki, wykonczenie: ["mat", "polysk", "metalik", "perla"].indexOf(b.detal.wykonczenie) };
}

/** Buty na mecz w formie kompletu meczowego (kompletMeczowy/getry.ts → NogiZawodnika.buty). */
export function butyKompletu(o: OsobaSprzetu, w: WarunkiMeczuSprzetu & { poziom?: number }): { kolor: string; akcent: string; korki: ButyNaMecz["korki3d"]; opis: string; podeszwa: ButyNaMecz["podeszwa"]; marka: string; model: string; wzor: WzorButa3d; dopasowanie: ButyNaMecz["dopasowanie"]; drugaPara: ButyNaMecz["drugaPara"] } {
  const b = sprzetZRejestru({ ...o, poziom: o.poziom ?? INFO.get(o.id)?.poziom ?? w.poziom });
  const m = butyNaMecz(b, w);
  return { kolor: b.kolorystyka.baza, akcent: b.kolorystyka.akcent, korki: m.korki3d, podeszwa: m.podeszwa, marka: b.marka.nazwa, model: b.model, wzor: wzorButa3d(b), dopasowanie: m.dopasowanie, drugaPara: m.drugaPara,
    opis: `${b.model} (${b.kolorystyka.nazwa}), ${m.uwaga}` };
}

/** 1.6.3: buty sędziego — ciemne (Przepisy: strój sędziego bez jaskrawych butów), marka i model z prywatnego wyboru (50 marek),
 *  znak marki kontrastowy (widoczny), para unikalna (sygnatura z rejestru jak u zawodników). */
const CIEMNE_BUTY = ["#121212", "#1a1a1a", "#161b24", "#1f1f22", "#14181a", "#231d1d"];
export function butySedziego(o: OsobaSprzetu): { kolor: string; akcent: string; wzor: WzorButa3d; marka: string; model: string; sygnatura: string } {
  const b = sprzetZRejestru({ ...o, bramkarz: false });
  const kolor = CIEMNE_BUTY[[...b.sygnatura].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % CIEMNE_BUTY.length];
  const w = wzorButa3d(b), akcent = "#2a2a2a";
  return { kolor, akcent, marka: b.marka.nazwa, model: b.model, sygnatura: `sedzia|${b.sygnatura}`,
    wzor: { ...w, kolnierz: kolor, drugi: akcent, pelny: false, wykonczenie: w.wykonczenie === 2 || w.wykonczenie === 3 ? 0 : w.wykonczenie, znakKolor: znakKontrast(w.znakKolor, kolor) } };
}
