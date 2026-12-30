// GENERATOR KORKÓW I SPRZĘTU OSOBISTEGO (#1156) — jedno API dla całej gry (README.md w tym katalogu).
//  • butyZawodnika(osoba, ctx)  — marka (wymyślona), linia, model, krój, materiał, kolorystyka, personalizacja, kontrakt, zużycie, szafka;
//  • butyNaMecz(buty, warunki)   — podeszwa FG/SG/AG/TF/MG/IC do nawierzchni i pogody (+ druga para na przerwę);
//  • rekawiceBramkarskie, akcesoriaZawodnika — osobiste dodatki;
//  • REJESTR: rejestrujDruzyneSprzetu / rejestrujKlubSprzetu(s, klubId) — gwarancja unikalności w drużynie (odcisk wizualny),
//    sprzetZRejestru(osoba, warunki) — droga dla scen 3D i kompletu meczowego (nogi.buty).
// Unikalność: deterministycznie z DNA/ID; w obrębie drużyny rejestr podbija `wariant` (inna kolorystyka/wzór), aż odcisk
// wizualny (znak marki + komórka koloru cholewki + komórka akcentu + wzór) będzie niepowtarzalny. Paczka P2 (punkt 46): do tego
// GLOBALNY rejestr (rejestrGlobalny.ts) — sygnatura pary korków, rękawic bramkarza i butów sędziego jest jedna na całą grę. Stabilność: para zmienia się
// tylko przy nowym pakiecie producenta (kontrakt), zakupie (co 1–3 sezony), zmianie kontraktu lub rozpadzie „szczęśliwych”.
import { cechyWygladu } from "../wygladDodatki";
import { butyZawodnika, dzienSezonu, kontraktButowy, sklepLokalny, ustawUmoweSprzetowa, wyczyscUmowySprzetowe, wersjaUmowSprzetowych, type UmowaSprzetowa } from "./buty";
import { butyNaMecz, ocenaPodeszwy } from "./podeszwa";
import { nawierzchniaDomyslna } from "../generatorPogody/boisko";
import { rekawiceBramkarskie, rekawiceDruzyny, akcesoriaZawodnika } from "./akcesoria";
import type { OsobaSprzetu, KontekstSprzetu, SprzetButow, WarunkiMeczuSprzetu, ButyNaMecz, NawierzchniaMeczu } from "./typy";
import type { Rekawice } from "./akcesoria";
import { wolnyWariant, zajmijSygnature, wyczyscRejestrGlobalny } from "./rejestrGlobalny";
export { wolnaSygnatura, zajmijSygnature, zwolnijOsobe, statystykaRejestru, przydzial, wyczyscRejestrGlobalny, type RodzajSprzetu } from "./rejestrGlobalny";
export * from "./typy";
export * from "./marki";
export { butyZawodnika, dzienSezonu, kontraktButowy, sklepLokalny, ustawUmoweSprzetowa, wyczyscUmowySprzetowe, type UmowaSprzetowa, butyNaMecz, ocenaPodeszwy, rekawiceBramkarskie, rekawiceDruzyny, akcesoriaZawodnika };
export { komorkaKoloru, NAZWA_WZORU, WZORY, type WzorCholewki } from "./kolory";

/** Czas gry (sezon, data) dla scen bez stanu — ustawiany przez rejestr (kompletMeczowy, ekrany). */
let CZAS: { sezon: number; data?: Date } = { sezon: 2025 };
const BARWY = new Map<string, [string, string]>(); // P21: barwy klubu zawodnika (kolorystyka korków „w barwach klubu”)
const INFO = new Map<string, OsobaSprzetu>(), WARIANT = new Map<string, number>(), DOM = new Map<string, NawierzchniaMeczu>();
const ZNANE_DRUZYNY = new Map<string, string>(); // klucz drużyny → podpis składu (bez ponownego liczenia)
/** Pamięć sprzętu (rejestry drużyn, warianty, rejestr globalny) — czyszczona przy nowej grze; tester parytetu woła ją wprost. */
export function wyczyscPamiecSprzetu(): void { BARWY.clear(); INFO.clear(); WARIANT.clear(); DOM.clear(); ZNANE_DRUZYNY.clear(); WARIANT_R.clear(); WARIANT_S.clear(); CZAS = { sezon: 2025 }; wyczyscRejestrGlobalny(); }
przyNowejGrze(wyczyscPamiecSprzetu); // łatka 1.19 (pkt 21): bez pamięci poprzedniej gry (buty zawodników wg id)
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
    INFO.set(o.id, o); if (o.dna != null) OSOBY_DNA.set(o.dna >>> 0, { id: o.id, dna: o.dna, wiek: o.wiek, bramkarz: o.bramkarz, poziom: o.poziom }); if (c.nawierzchniaDomowa) DOM.set(o.id, c.nawierzchniaDomowa); if (c.barwy) BARWY.set(o.id, c.barwy);
    // wariant: sygnatura wolna w CAŁEJ grze (rejestr globalny) i odcisk wizualny wolny w drużynie
    const { w, x: b } = wolnyWariant("buty", o.id, 0, (w) => butyZawodnika(o, { ...c, wariant: w }), (b) => `${c.sezon}|${b.sygnatura}`, (b) => !zajete.has(b.odciskWizualny));
    zajete.add(b.odciskWizualny); zajmijSygnature("buty", o.id, `${c.sezon}|${b.sygnatura}`); WARIANT.set(o.id, w); wynik.set(o.id, b);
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

/** Sprzęt zawodnika z rejestru (dane i wariant z rejestru drużyny; brak — z tego, co podano). Bez jawnego `wariant` para przechodzi
 *  przez rejestr globalny (P2): gdy jej sygnatura należy do kogoś innego w grze, wariant jest podbijany i zapamiętany. */
export function sprzetZRejestru(o: OsobaSprzetu, ctx: Partial<KontekstSprzetu> = {}): SprzetButow {
  const inf = INFO.get(o.id);
  const os: OsobaSprzetu = inf ? { ...o, ...inf, dna: o.dna ?? inf.dna, wiek: o.wiek ?? inf.wiek } : o;
  const c: KontekstSprzetu = { sezon: ctx.sezon ?? CZAS.sezon, data: ctx.data ?? CZAS.data, nawierzchniaDomowa: ctx.nawierzchniaDomowa ?? DOM.get(o.id), barwy: ctx.barwy, derby: ctx.derby, barwyKlubu: ctx.barwyKlubu ?? ctx.barwy ?? BARWY.get(o.id) };
  if (ctx.wariant != null || ctx.derby) return butyZawodnika(os, { ...c, wariant: ctx.wariant ?? WARIANT.get(o.id) ?? 0 }); // jawny wariant / edycja derbowa — bez zmian w rejestrze
  const { w, x } = wolnyWariant("buty", o.id, WARIANT.get(o.id) ?? 0, (w) => butyZawodnika(os, { ...c, wariant: w }), (b) => `${c.sezon}|${b.sygnatura}`);
  zajmijSygnature("buty", o.id, `${c.sezon}|${x.sygnatura}`); if (w !== (WARIANT.get(o.id) ?? 0)) WARIANT.set(o.id, w);
  return x;
}

/** P2: rękawice bramkarza z rejestru globalnego — para niepowtarzalna w całej grze (wariant podbijany przy kolizji). */
const WARIANT_R = new Map<string, number>(), WARIANT_S = new Map<string, number>();
export function rekawiceZRejestru(o: OsobaSprzetu, ctx: Partial<KontekstSprzetu> = {}): Rekawice {
  // 2.2.0: kraj i szczebel z rejestru drużyny — karta „Sprzęt” (zna kraj) i mecz (nie znał) losowały inną markę
  const inf = INFO.get(o.id); if (inf) o = { ...o, dna: o.dna ?? inf.dna, kraj: inf.kraj ?? o.kraj, poziom: inf.poziom ?? o.poziom, wiek: inf.wiek ?? o.wiek };
  const c: KontekstSprzetu = { sezon: ctx.sezon ?? CZAS.sezon, data: ctx.data ?? CZAS.data };
  const { w, x } = wolnyWariant("rekawice", o.id, WARIANT_R.get(o.id) ?? 0, (w) => rekawiceBramkarskie({ ...o, bramkarz: true }, { ...c, wariant: w }), (r) => `${c.sezon}|${r.odcisk}`);
  zajmijSygnature("rekawice", o.id, `${c.sezon}|${x.odcisk}`); WARIANT_R.set(o.id, w);
  return x;
}

/** P2: rejestr całego świata (wszystkie kluby wg id — deterministyczny przydział; tester „0 kolizji”, start sezonu). */
export function rejestrujSwiatSprzetu(s: StanR, data?: Date): number {
  let n = 0;
  for (const id of Object.keys(s.kluby ?? {}).sort()) { const k = s.kluby[id]; if (!k?.zawodnicy?.length) continue; rejestrujKlubSprzetu(s, id, data); n++;
    for (const zid of k.zawodnicy) { const z = s.zawodnicy?.[zid]; if (z?.poz === "BR") rekawiceZRejestru({ id: z.id, dna: z.dna, wiek: z.wiek, poziom: k.poziom ?? 5, kraj: z.kraj, bramkarz: true }); } }
  return n;
}

/** Wygląd butów dla 3D (korki3d.ts: materialButa) — wszystko, co rysuje shader. */
export interface WzorButa3d { znak: number; pelny: boolean; wzor: number; sila: number; kroj: number; kolnierz: string; znakKolor: string; drugi: string; zuzycie: number; sygnowana: boolean;
  /** 1.6.3: nazwa marki, gdy znak 3D to logo z generatora (bez tła) */ logo?: string; sznurowki?: string; /** 0 mat, 1 połysk, 2 metalik, 3 perła */ wykonczenie?: number; /** grafika 4K: materiał cholewki (0 syntetyk, 1 dzianina, 2 skóra, 3 skóra „kangurza”) */ material?: number; /** kategoria linii (KATEGORIE_LINII): bryła buta 3D — nosek, pięta, panele */ linia?: number }
import { ZNAKI, type KategoriaLinii, type Kroj } from "./marki";
import { WZORY as WZ, jasnosc } from "./kolory";
import { przyNowejGrze } from "../resetModulow";
/** 1.6.3: znak marki zawsze czytelny na cholewce — przy zbyt małej różnicy jasności biały albo czarny. */
export function znakKontrast(znak: string, baza: string): string {
  if (!/^#[0-9a-f]{6}$/i.test(znak) || !/^#[0-9a-f]{6}$/i.test(baza)) return znak;
  return Math.abs(jasnosc(znak) - jasnosc(baza)) >= 0.3 ? znak : jasnosc(baza) > 0.5 ? "#141414" : "#f4f4f4";
}
const KROJE: Kroj[] = ["niski", "skarpeta", "bezSznurowek", "boczneSznurowanie"];
/** Kolejność kategorii linii w WzorButa3d.linia (korki4k.modelButa). */
export const KATEGORIE_LINII: KategoriaLinii[] = ["szybkosc", "kontrola", "sila", "komfort", "klasyka", "budzet", "dziecieca"];
export function wzorButa3d(b: SprzetButow): WzorButa3d {
  const k = b.kolorystyka;
  return { znak: ZNAKI.indexOf(b.marka.znak), pelny: b.marka.pelny, wzor: WZ.indexOf(k.wzor), sila: k.sila, kroj: KROJE.indexOf(b.kroj), kolnierz: k.kolnierz, znakKolor: k.edycja === "zamalowana" ? k.baza : znakKontrast(k.znak, k.baza), drugi: k.akcent, zuzycie: b.zuzycie.poziom, sygnowana: k.edycja === "sygnowana",
    logo: b.marka.logo ? b.marka.nazwa : undefined, sznurowki: b.detal.sznurowki, wykonczenie: ["mat", "polysk", "metalik", "perla"].indexOf(b.detal.wykonczenie), material: ["syntetyk", "dzianina", "skora", "skoraKangura"].indexOf(b.material), linia: KATEGORIE_LINII.indexOf(b.kategoria) };
}

/** Buty na mecz w formie kompletu meczowego (kompletMeczowy/getry.ts → NogiZawodnika.buty). */
export function butyKompletu(o: OsobaSprzetu, w: WarunkiMeczuSprzetu & { poziom?: number }): { kolor: string; akcent: string; korki: ButyNaMecz["korki3d"]; opis: string; podeszwa: ButyNaMecz["podeszwa"]; marka: string; model: string; wzor: WzorButa3d; dopasowanie: ButyNaMecz["dopasowanie"]; drugaPara: ButyNaMecz["drugaPara"] } {
  const b = sprzetZRejestru(osobaButow(o, w.poziom));
  const m = butyNaMecz(b, { ...w, preferowana: w.preferowana ?? cechyWygladu(o.dna).podeszwa ?? undefined }); // 2.1.10: podeszwa z kreatora
  return { kolor: b.kolorystyka.baza, akcent: b.kolorystyka.akcent, korki: m.korki3d, podeszwa: m.podeszwa, marka: b.marka.nazwa, model: b.model, wzor: wzorButa3d(b), dopasowanie: m.dopasowanie, drugaPara: m.drugaPara,
    opis: `${b.model} (${b.kolorystyka.nazwa}), ${m.uwaga}` };
}

/** 2.1.14: osoba do rejestru butów — JEDNA normalizacja dla kompletu meczowego (nogi.buty) i umowy na buty (markaUmowyButow):
 *  te same pola (id, DNA, wiek, bramkarz) i szczebel (podany → z rejestru drużyny → z meczu), więc marka jest ta sama. */
export function osobaButow(o: Pick<OsobaSprzetu, "id" | "dna" | "wiek" | "bramkarz" | "poziom">, poziomMeczu?: number): OsobaSprzetu {
  return { id: o.id, dna: o.dna, wiek: o.wiek, bramkarz: o.bramkarz, poziom: o.poziom ?? INFO.get(o.id)?.poziom ?? poziomMeczu };
}
/** 2.1.14: JEDNA osobista umowa na buty zawodnika — marka butów, którą noszą też jego skarpety antypoślizgowe, frotki na
 *  nadgarstki i opaska na włosy (zmiana butów = zmiana marki tych elementów). Marka nie zależy od wariantu kolorystyki
 *  (rejestr podbija tylko kolory), więc karta, model 3D, mecz i kreator dostają tę samą nazwę. Sędzia — marka jego butów
 *  (butySedziego, rejestr „sedzia”). */
export function markaUmowyButow(o: Pick<OsobaSprzetu, "id" | "dna" | "wiek" | "bramkarz" | "poziom">, poziomMeczu?: number): string {
  const os = osobaButow(o, poziomMeczu); if (o.dna != null && !OSOBY_DNA.has(o.dna >>> 0)) OSOBY_DNA.set(o.dna >>> 0, os);
  return sprzetZRejestru(os).marka.nazwa;
}
/** 2.1.14: osoby wg DNA (portret 3D zna tylko DNA): ze stanu gry (zarejestrujOsobySprzetu — wczytanie gry), z rejestrów drużyn
 *  i z każdego wyliczenia umowy. Portret bierze z niej markę opaski na włosy — tę samą co model w meczu i karta sprzętu. */
const OSOBY_DNA = new Map<number, OsobaSprzetu>(), MARKA_DNA = new Map<string, string>();
przyNowejGrze(() => { OSOBY_DNA.clear(); MARKA_DNA.clear(); });
export function zarejestrujOsobySprzetu(s: { kluby?: Record<string, { poziom?: number } | undefined>; zawodnicy?: Record<string, { id: string; dna?: number; wiek?: number; poz?: string; klubId?: string | null } | undefined> }): number {
  let n = 0;
  for (const z of Object.values(s.zawodnicy ?? {})) { if (!z || z.dna == null) continue; const k = z.klubId ? s.kluby?.[z.klubId] : undefined;
    OSOBY_DNA.set(z.dna >>> 0, { id: z.id, dna: z.dna, wiek: z.wiek, bramkarz: z.poz === "BR", poziom: k?.poziom }); n++; }
  return n;
}
/** 2.1.14: osoba znana rejestrom po DNA (edytor wyglądu: podgląd 3D z prawdziwym id zawodnika — te same buty co w meczu). */
export function osobaSprzetuDna(dna: number | undefined): OsobaSprzetu | null { return dna == null ? null : OSOBY_DNA.get(dna >>> 0) ?? null; }
/** 2.1.14: marka umowy na buty osoby o danym DNA (portret: logo na opasce na włosy); null — osoba nieznana rejestrom. */
export function markaUmowyButowDna(dna: number | undefined): string | null {
  if (dna == null) return null; const o = OSOBY_DNA.get(dna >>> 0); if (!o) return null;
  const k = `${dna >>> 0}|${CZAS.sezon}|${CZAS.data?.toISOString().slice(0, 10) ?? ""}|${o.id}|${INFO.get(o.id)?.poziom ?? o.poziom ?? ""}|${wersjaUmowSprzetowych()}`, z = MARKA_DNA.get(k); if (z) return z; // pamięć: klucz portretu pyta często
  try { const m = markaUmowyButow(o); if (MARKA_DNA.size > 20000) MARKA_DNA.clear(); MARKA_DNA.set(k, m); return m; } catch { return null; }
}

/** 1.6.3: buty sędziego — ciemne (Przepisy: strój sędziego bez jaskrawych butów), marka i model z prywatnego wyboru (50 marek),
 *  znak marki kontrastowy (widoczny), para unikalna (sygnatura z rejestru jak u zawodników). */
const CIEMNE_BUTY = ["#121212", "#1a1a1a", "#161b24", "#1f1f22", "#14181a", "#231d1d"];
export function butySedziego(o: OsobaSprzetu): { kolor: string; akcent: string; wzor: WzorButa3d; marka: string; model: string; sygnatura: string } {
  // P2: para sędziego niepowtarzalna wśród wszystkich sędziów gry (rejestr globalny „sedzia”)
  const sez = CZAS.sezon;
  const { w: wS, x: b } = wolnyWariant("sedzia", o.id, WARIANT_S.get(o.id) ?? 0, (w) => sprzetZRejestru({ ...o, bramkarz: false }, { wariant: w }), (b) => `${sez}|${b.sygnatura}`);
  zajmijSygnature("sedzia", o.id, `${sez}|${b.sygnatura}`); WARIANT_S.set(o.id, wS);
  const kolor = CIEMNE_BUTY[[...b.sygnatura].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % CIEMNE_BUTY.length];
  const w = wzorButa3d(b), akcent = "#2a2a2a";
  return { kolor, akcent, marka: b.marka.nazwa, model: b.model, sygnatura: `sedzia|${b.sygnatura}`,
    wzor: { ...w, kolnierz: kolor, drugi: akcent, pelny: false, wykonczenie: w.wykonczenie === 2 || w.wykonczenie === 3 ? 0 : w.wykonczenie, znakKolor: znakKontrast(w.znakKolor, kolor) } };
}
