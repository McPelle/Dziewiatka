// Łatka 2.1.10 — wygląd i sprzęt, część druga (kreator zawodnika: krój napisu na plecach, podeszwa i cholewka korków, krój rękawic
// bramkarskich, plaster na nosie, tatuaże w kilku miejscach, fryzura meczowa, poza i tło portretu na karcie).
// JEDNO miejsce odczytu dla obu karier, kreatora menedżera, meczu 3D, podglądu 360° i scen: wartość z kreatora (engine/wygladOsoby —
// nadpisania na DNA; pola opcjonalne, brak = DNA), a bez nadpisań — z DNA osoby (każdy generowany zawodnik ma własne cechy,
// zawsze te same: strumień `haszDna("2110|…|dna")`, nie rusza dotychczasowych losowań DNA).
// Indeksy pól (wartości `v`): 0 = „z DNA / z nawyku”, dalej kolejne opcje — te same listy co w schemacie kreatora
// (ui/zawodnik/wygladSchemat: POLA_WYGLADU), więc stare zapisy bez tych pól wczytują się bez zmian.
import { haszDna, losDna } from "./dna";
import { wygladOsoby } from "./wygladOsoby";

export type KrojNapisu = "blokowy" | "zaokraglony" | "waski" | "szeryfowy";
export const KROJE_NAPISU: KrojNapisu[] = ["blokowy", "zaokraglony", "waski", "szeryfowy"];
export const NAZWA_KROJU: Record<KrojNapisu, string> = { blokowy: "blokowy", zaokraglony: "zaokrąglony", waski: "wąski", szeryfowy: "szeryfowy klasyczny" };
export type PodeszwaWyboru = "FG" | "SG" | "TF";
export type CholewkaWyboru = "kolnierz" | "bez";
export type KrojRekawicWyboru = "plaski" | "negatyw" | "rolowany";
export type PlasterNosa = "bezowy" | "czarny" | "przezroczysty";
export type MiejsceTatuazu = "ramieL" | "ramieP" | "lydka" | "szyja";
export type MotywTatuazu = "geometryczny" | "napis" | "gwiazda" | "roza";
export type FryzuraMeczowa = "opaska" | "gumka" | "kok" | "warkoczyki";
export type PozaKarty = "spokojna" | "usmiech" | "zadziorna" | "skupiona";
export type TloKarty = "barwy" | "stadion" | "murawa" | "ciemne";

/** Opcje pól w kolejności indeksów (null — „z warunków / z modelu / brak / mieszany / jak na co dzień”). Wartość bazowa
 *  kreatora = indeks cechy z DNA (wygladSchemat.wartosciBazowe), więc zapis trzyma tylko świadome zmiany. */
export const OPCJE_2110 = {
  krojNapisu: ["blokowy", "zaokraglony", "waski", "szeryfowy"] as const,
  podeszwa: [null, "FG", "SG", "TF"] as const,
  cholewka: [null, "kolnierz", "bez"] as const,
  rekawiceKroj: [null, "plaski", "negatyw", "rolowany"] as const,
  plasterNos: [null, "bezowy", "czarny", "przezroczysty"] as const,
  tatuazMiejsce: [null, "ramieL", "ramieP", "lydka", "szyja"] as const,
  tatuazWielkosc: [0, 1, 2] as const,
  tatuazMotyw: [null, "geometryczny", "napis", "gwiazda", "roza"] as const,
  fryzuraMecz: [null, "opaska", "gumka", "kok", "warkoczyki"] as const,
  kartaPoza: ["spokojna", "usmiech", "zadziorna", "skupiona"] as const,
  kartaTlo: ["barwy", "stadion", "murawa", "ciemne"] as const,
};
export type Pole2110 = keyof typeof OPCJE_2110;
/** Indeksy cech z DNA — wartości bazowe kreatora. */
export function indeksyZDna(dna: number): Record<Pole2110, number> {
  const c = cechyZDna(dna), o = {} as Record<Pole2110, number>;
  for (const k of Object.keys(OPCJE_2110) as Pole2110[]) o[k] = Math.max(0, (OPCJE_2110[k] as readonly unknown[]).indexOf(c[k] as never));
  return o;
}

export interface CechyWygladu {
  krojNapisu: KrojNapisu;
  /** preferowana podeszwa (null — dobór wg nawierzchni i pogody) */ podeszwa: PodeszwaWyboru | null;
  /** cholewka: z kołnierzem-skarpetą / bez (null — model z generatora korków) */ cholewka: CholewkaWyboru | null;
  /** krój rękawic bramkarskich (null — z generatora sprzętu) */ rekawiceKroj: KrojRekawicWyboru | null;
  plasterNos: PlasterNosa | null;
  /** tatuaż poza przedramionami (przedramiona — pole „tatuaze”) */ tatuazMiejsce: MiejsceTatuazu | null;
  /** 0 mały, 1 średni, 2 duży */ tatuazWielkosc: 0 | 1 | 2;
  /** motyw wszystkich tatuaży osoby (null — mieszany wzór z DNA) */ tatuazMotyw: MotywTatuazu | null;
  /** fryzura na mecz (null — jak na co dzień) */ fryzuraMecz: FryzuraMeczowa | null;
  kartaPoza: PozaKarty; kartaTlo: TloKarty;
}

const opc = <T>(lista: readonly T[], v: Record<string, number> | undefined, k: string): { x: T } | undefined => {
  const x = v?.[k]; if (typeof x !== "number" || !Number.isFinite(x)) return undefined;
  return { x: lista[Math.max(0, Math.min(lista.length - 1, Math.round(x)))] };
};

/** Cechy z samego DNA (generowani zawodnicy; punkt startowy kreatora). Rzadkie rzeczy rzadko — „każdy człowiek inny”. */
export function cechyZDna(dna: number): CechyWygladu {
  const r = losDna(haszDna(`2110|cechy|${dna >>> 0}`));
  const krojNapisu = KROJE_NAPISU[Math.floor(r() * 4)];
  const plaster = r() < 0.03 ? (["bezowy", "czarny", "przezroczysty"] as const)[Math.floor(r() * 3)] : null;
  const tm = r(), tatuazMiejsce = tm < 0.03 ? "ramieL" : tm < 0.055 ? "ramieP" : tm < 0.07 ? "lydka" : tm < 0.08 ? "szyja" : null;
  const tatuazWielkosc = Math.floor(r() * 3) as 0 | 1 | 2;
  const mt = r(), tatuazMotyw = mt < 0.55 ? null : (["geometryczny", "napis", "gwiazda", "roza"] as const)[Math.floor(r() * 4)];
  const kartaPoza = (["spokojna", "usmiech", "zadziorna", "skupiona"] as const)[Math.floor(r() * 4)];
  const kartaTlo = (["barwy", "barwy", "stadion", "murawa", "ciemne"] as const)[Math.floor(r() * 5)];
  const fm = r(); // fryzura meczowa z DNA: kilka procent (dłuższe włosy — o tym decyduje 3D: na krótkich nic nie zakłada)
  const fryzuraMecz = fm < 0.03 ? "gumka" : fm < 0.05 ? "kok" : fm < 0.06 ? "warkoczyki" : null;
  return { krojNapisu, podeszwa: null, cholewka: null, rekawiceKroj: null, plasterNos: plaster, tatuazMiejsce, tatuazWielkosc, tatuazMotyw, fryzuraMecz, kartaPoza, kartaTlo };
}

/** Cechy osoby: wybór z kreatora (wygladOsoby) nad DNA. Jedno źródło dla silnika i wszystkich rysunków. */
export function cechyWygladu(dna: number | undefined): CechyWygladu {
  const baza = cechyZDna(dna ?? 0);
  const v = wygladOsoby(dna)?.v; if (!v) return baza;
  const o = { ...baza } as Record<Pole2110, unknown>;
  for (const k of Object.keys(OPCJE_2110) as Pole2110[]) { const w = opc(OPCJE_2110[k] as readonly unknown[], v, k); if (w) o[k] = w.x; }
  return o as unknown as CechyWygladu;
}

// ——— krój napisu na plecach: przepisy rozgrywek (MODEL — opis w README łatki) ———
/** Gdzie obowiązuje jednolity krój drużyny: UEFA, Ekstraklasa i ligi centralne (1.–3. Liga) — nadruk wg wzoru klubu/rozgrywek;
 *  w ligach ZPN (IV liga i niżej) i u juniorów klub nie narzuca kroju — zawodnik z krojem wybranym w kreatorze drukuje napis po swojemu, reszta drużyny ma krój klubu. */
export function jednolityKrojDruzyny(poziom: number | undefined, o: { uefa?: boolean } = {}): boolean {
  return !!o.uefa || (poziom != null && poziom <= 4);
}
/** Krój drużyny (z identyfikatora klubu / nazwy) — stały dla klubu, wspólny dla całej kadry. */
export function krojDruzyny(klucz: string | undefined): KrojNapisu {
  return KROJE_NAPISU[haszDna(`2110|krojDruzyny|${klucz ?? ""}`) % KROJE_NAPISU.length];
}
/** Krój napisu na koszulce osoby w meczu / na podglądzie. 2.2.0: jedna drużyna — jeden krój na każdym szczeblu, w hali i na plaży; wyjątek to krój jawnie wybrany w kreatorze (poziom 5 i niżej). Krój z DNA — tylko osoba bez klubu. */
export function krojNaKoszulce(dna: number | undefined, ctx: { poziom?: number; uefa?: boolean; klub?: string } = {}): KrojNapisu {
  if (!ctx.klub) return cechyWygladu(dna).krojNapisu;
  return (jednolityKrojDruzyny(ctx.poziom, ctx) ? undefined : opc(OPCJE_2110.krojNapisu, wygladOsoby(dna)?.v, "krojNapisu")?.x) ?? krojDruzyny(ctx.klub);
}
/** Opis zasady dla kreatora (bez źródeł w UI). */
export function opisZasadyKroju(poziom: number | undefined): string {
  return jednolityKrojDruzyny(poziom) ? "W Twojej lidze cała drużyna ma jeden krój nadruku — Twój wybór zadziała w niższych ligach i poza meczem." : "W Twojej lidze możesz mieć własny krój — bez wyboru dostajesz krój drużyny.";
}

// ——— korki: podeszwa z sensem (nawierzchnia, pogoda) ———
/** Czy preferowaną podeszwę można założyć: wkręty tylko na naturalnej trawie, turfy nie na mokrą trawę, nic „złego” dla warunków. */
export function podeszwaDozwolona(p: PodeszwaWyboru, trawa: boolean, ocena: "idealne" | "dobre" | "slabe" | "zle"): boolean {
  if (p === "SG" && !trawa) return false;
  return ocena !== "zle";
}

// ——— zmiana fryzury w trakcie kariery (kariera zawodnika: Życie → Wygląd) ———
/** Pola fryzury, które można zmienić w karierze (bez genów — łysienie i siwienie zostają). */
export const POLA_FRYZURY = ["fryzura", "dlugosc", "kolorWlosow", "pasemka", "fryzuraMecz", "zarost"] as const;

// ——— karta zawodnika: poza (mina portretu) i tło — tylko gdy wybrane w kreatorze (inaczej mina z morale, tło karty) ———
const NASTROJ_POZY: Record<PozaKarty, number> = { spokojna: 0, usmiech: 0.8, zadziorna: -0.55, skupiona: -0.2 };
/** Wybór z kreatora (null — bez wyboru: karta jak dotąd). */
export function wyborKarty(dna: number | undefined): { poza: PozaKarty | null; tlo: TloKarty | null; nastroj: number | null } {
  const v = wygladOsoby(dna)?.v;
  const poza = v && v.kartaPoza != null ? (OPCJE_2110.kartaPoza[Math.round(v.kartaPoza)] ?? null) : null;
  const tlo = v && v.kartaTlo != null ? (OPCJE_2110.kartaTlo[Math.round(v.kartaTlo)] ?? null) : null;
  return { poza, tlo, nastroj: poza ? NASTROJ_POZY[poza] : null };
}
/** Tło portretu karty (gradient CSS — web; kolor jednolity — natywnie). `barwy` — barwy klubu (kolor koszulki). */
export function tloPortretu(t: TloKarty, barwa = "#1f7a43"): { kolor: string; gradient: string } {
  if (t === "stadion") return { kolor: "#1b2a4a", gradient: "radial-gradient(circle at 50% 18%, rgba(255,255,230,0.55) 0 6%, transparent 30%), linear-gradient(180deg,#22345c 0%,#101a30 70%,#2c5a2c 100%)" };
  if (t === "murawa") return { kolor: "#2f6b2f", gradient: "repeating-linear-gradient(90deg,#2f6b2f 0 12%,#3a7d36 12% 24%)" };
  if (t === "ciemne") return { kolor: "#15171c", gradient: "radial-gradient(circle at 50% 35%, #3a3f4a 0%, #15171c 75%)" };
  return { kolor: barwa, gradient: `radial-gradient(circle at 50% 30%, ${barwa} 0%, rgba(0,0,0,0.55) 120%)` };
}
