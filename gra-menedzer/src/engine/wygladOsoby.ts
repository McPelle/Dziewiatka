// Wygląd osoby ustawiony ręcznie (2.0.0 — edytor wyglądu w kreatorze zawodnika). Jeden wspólny mechanizm dla OBU trybów gry:
// DNA (engine/dna.ts) zostaje unikalnym kluczem osoby, a ten moduł trzyma tylko NADPISANIA wybranych parametrów wejściowych
// (kształt twarzy, kolory, fryzura, geny starzenia, budowa ciała, zwyczaje). Dalej liczą je te same funkcje co dla każdej postaci:
//   • twarz i włosy — ui/three/twarzParametry.parametryTwarzy (portrety 2D/3D, modele 3D w meczu i scenach),
//   • starzenie — engine/generatorStarzenia (geny w tym samym formacie: genyStarzenia/ustawGenyOsoby),
//   • postura, ruch, zwyczaje — engine/dna.profilWygladu (pilkarzModel.stylZDna, generatorUbioru, generatorKorkow).
// Wartości są w `v` (liczby; wybory = indeksy) — zapis gry trzyma je przy zawodniku (Zawodnik.wyglad), rejestr DNA → wygląd
// zasila renderery, które znają tylko DNA. Brak pola = wartość z DNA (zawsze ta sama dla osoby).
import type { GenyStarzenia } from "./generatorStarzenia/geny"; // tylko typ — geny.ts sam czyta rejestr wyglądu (bez cyklu importów)
import { przyNowejGrze } from "./resetModulow";

export interface WygladOsoby {
  wersja: 1;
  /** nadpisania: klucz pola → wartość (morfy twarzy: „m_<morf>”) */
  v: Record<string, number>;
}

// ——— rejestr DNA → wygląd ———
const rejestr = new Map<number, WygladOsoby>();
let wersja = 0;
przyNowejGrze(() => { rejestr.clear(); wersja++; }); // łatka 1.19 (pkt 21): bez pamięci poprzedniej gry (wygląd osób — odtwarzany z zapisu (zarejestrujWygladySwiata))
export function wersjaWygladow(): number { return wersja; }
export function wygladOsoby(dna: number | undefined): WygladOsoby | undefined { return dna == null ? undefined : rejestr.get(dna >>> 0); }

/** Rejestruje wygląd osoby (albo usuwa — `w` puste) i jej geny starzenia (ten sam format co geny z DNA). */
export function ustawWygladOsoby(dna: number | undefined, w: WygladOsoby | undefined | null): void {
  if (dna == null) return;
  if (w) w = migrujWyglad(w); // P21: dawne zapisy (indeksy pól „Sprzęt” sprzed P21) — ten sam wybór w nowym schemacie
  const k = dna >>> 0, st = rejestr.get(k);
  const puste = !w || !Object.keys(w.v ?? {}).length;
  if (puste ? !st : st && JSON.stringify(st.v) === JSON.stringify(w!.v)) return;
  if (puste) rejestr.delete(k); else rejestr.set(k, { wersja: 1, v: { ...w!.v } });
  wersja++; // generatorStarzenia/geny.ts bierze geny z wyglądu (genyZWygladu) i przelicza pamięć po zmianie wersji
}

/** Hasz wyglądu do kluczy pamięci portretów (pusty, gdy osoba nie ma nadpisań). */
export function kluczWygladu(dna: number | undefined): string {
  const w = wygladOsoby(dna); if (!w) return "";
  let h = 0x811c9dc5;
  const s = Object.keys(w.v).sort().map((k) => `${k}=${Math.round(w.v[k] * 1000)}`).join(";");
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return "w" + h.toString(36);
}

/** Wszystkie osoby świata z wyglądem z edytora (zawodnik kariery i ewentualni inni) → rejestr. Wołane przy wczytaniu gry/startu. */
export function zarejestrujWygladySwiata(s: { zawodnicy?: Record<string, { dna?: number; wyglad?: WygladOsoby }>; poKarierze?: { zawodnik?: { dna?: number; wyglad?: WygladOsoby } } }): number {
  let n = 0;
  for (const z of Object.values(s.zawodnicy ?? {})) if (z?.wyglad && z.dna != null) { z.wyglad = migrujWyglad(z.wyglad); ustawWygladOsoby(z.dna, z.wyglad); n++; }
  // 2.0.5: były zawodnik (koniec kariery / trener gracza) — ta sama twarz i starzenie z edytora
  const b = s.poKarierze?.zawodnik; if (b?.wyglad && b.dna != null) { b.wyglad = migrujWyglad(b.wyglad); ustawWygladOsoby(b.dna, b.wyglad); n++; }
  return n;
}

// ——— P21: zakładka „Sprzęt” — schemat wyborów i migracja dawnych zapisów ———
/** Klucz wersji schematu pól „Sprzęt” w `v` (brak = zapis sprzed P21). */
export const KLUCZ_WERSJI_SPRZETU = "sprzetWer";
export const WERSJA_SPRZETU = 2;
/** Dawne zapisy → schemat P21 (stały wybór gracza, inne indeksy):
 *  getry: 0 nawyk, 1 „wysoko (nad kolano)” → 1 nad kolano, 2 opuszczone → 3 opuszczone (nowe: 2 do kolana);
 *  koszulka: 0 „w spodenkach” → 1, 1 „na wierzchu” → 2 (nowe: 0 z nawyku); ochraniacze: 0 „małe” → 1, 1 „duże” → 2 (0 z nawyku). */
export function migrujWyglad(w: WygladOsoby): WygladOsoby {
  const v = w?.v; if (!v || v[KLUCZ_WERSJI_SPRZETU] === WERSJA_SPRZETU) return w;
  const n: Record<string, number> = { ...v };
  if (typeof v.getry === "number" && Math.round(v.getry) === 2) n.getry = 3;
  if (typeof v.koszulka === "number") n.koszulka = Math.round(v.koszulka) >= 1 ? 2 : 1;
  if (typeof v.ochraniacze === "number") n.ochraniacze = Math.round(v.ochraniacze) >= 1 ? 2 : 1;
  if (Object.keys(v).length) n[KLUCZ_WERSJI_SPRZETU] = WERSJA_SPRZETU;
  return { wersja: 1, v: n };
}
export type WyborGetrow = "nadKolano" | "doKolana" | "zrolowane";
export type WyborTejpow = "kostki" | "nadgarstki" | "palce" | "lydka" | "udo";
/** 2.1.14: bandaż na rękach — sam nadgarstek, nadgarstek z dłonią (owinięta śródręcze, kciuk wolny), do połowy przedramienia. */
export type WyborBandaza = "dlon" | "przedramie"; // 2.1.12: zawsze do kostek
/** Wybory gracza z zakładki „Sprzęt” (undefined = nawyk z DNA). JEDNO miejsce odczytu — czytają je generator ubioru
 *  (rękaw, rękawiczki, koszulka, tejpy), kompletMeczowy (getry, ochraniacze, podtrzymanie), generatorKorkow (marka korków),
 *  dna.profilWygladu (postawa, chód, cieszynka, opaska na włosy, getry modelu 3D) i ui/three/sprzet3d (koszulka, tejpy, opaska). */
export interface WyborSprzetu {
  korki?: number; getry?: WyborGetrow; rekaw?: "krotki" | "dlugi" | "termo"; rekawiczki?: "nigdy" | "jesien";
  koszulka?: "wSpodenkach" | "naWierzchu"; tejpy?: WyborTejpow | null; ochraniacze?: "male" | "duze"; podtrzymanie?: "opaska" | "tasma";
  opaskaWlosy?: "frotka" | "opaska" | null;
  /** 2.1.13: kolor opaski na włosy (hex z KOLORY_OPASKI_WLOSOW) */ opaskaWlosyKolor?: string;
  /** opaska (frotka) na nadgarstek na mecz: brak / lewy / prawy / oba (2.1.14 — dawne „na jednym” = lewy) */ opaskaReka?: "brak" | "lewa" | "prawa" | "obie";
  /** 2.1.14: kolor frotek na nadgarstki (hex z KOLORY_OPASKI_WLOSOW) — marka zawsze z osobistej umowy na buty */ opaskaRekaKolor?: string;
  /** 2.1.14: kolor skarpet antypoślizgowych (noszone ZAWSZE — wybór tylko koloru): w kolorze getrów / białe / czarne */ skarpetyKolor?: "getry" | "biale" | "czarne";
  /** 2.1.14: bandaż (taśma elastyczna) na rękach — wariant i strona; bez marki, w kolorze warstwy termo */ bandaz?: WyborBandaza | null; bandazStrona?: "lewa" | "prawa" | "obie";
  /** kolorystyka korków (marka zostaje z kontraktu) */ korkiKolor?: "czarna" | "biala" | "jaskrawa" | "barwy";
  /** kolor rękawic bramkarskich */ rekawiceKolor?: "jaskrawe" | "czarne" | "biale" | "barwy";
  /** opaska na ramię (rękaw koszulki): czarna (żałoba) albo w barwach klubu */ opaskaRamie?: "czarna" | "barwy";
}
/** 2.1.13: kolory opaski na włosy do wyboru w kreatorze (indeks pola „opaskaWlosyKolor” − 1). */
export const KOLORY_OPASKI_WLOSOW = [
  { nazwa: "czarna", kolor: "#111111" }, { nazwa: "biała", kolor: "#f4f4f4" }, { nazwa: "czerwona", kolor: "#c8102e" },
  { nazwa: "granatowa", kolor: "#1a2f6b" }, { nazwa: "szara", kolor: "#8a8d91" }, { nazwa: "zielona", kolor: "#1f7a3a" }, { nazwa: "żółta", kolor: "#f2c400" },
] as const;
export const GETRY_WYBORU: (WyborGetrow | undefined)[] = [undefined, "nadKolano", "doKolana", "zrolowane"];
export function wyborSprzetu(dna: number | undefined): WyborSprzetu {
  const w = wygladOsoby(dna); if (!w) return {};
  const v = w.v, j = (k: string) => typeof v[k] === "number" && Number.isFinite(v[k]), r = (k: string) => Math.round(v[k]);
  const o: WyborSprzetu = {};
  if (j("korki") && r("korki") >= 1) o.korki = r("korki");
  if (j("getry")) o.getry = GETRY_WYBORU[kl(r("getry"), 0, 3)];
  if (j("rekaw")) o.rekaw = ([undefined, "krotki", "dlugi", "termo"] as const)[kl(r("rekaw"), 0, 3)];
  if (j("rekawiczki")) o.rekawiczki = ([undefined, "nigdy", "jesien"] as const)[kl(r("rekawiczki"), 0, 2)];
  if (j("koszulka")) o.koszulka = ([undefined, "wSpodenkach", "naWierzchu"] as const)[kl(r("koszulka"), 0, 2)];
  if (j("tejpy")) o.tejpy = ([null, "kostki", "nadgarstki", "palce", "lydka", "udo"] as const)[kl(r("tejpy"), 0, 5)];
  if (j("opaskaReka")) o.opaskaReka = ([undefined, "brak", "lewa", "obie", "prawa"] as const)[kl(r("opaskaReka"), 0, 4)];
  if (j("opaskaRekaKolor") && r("opaskaRekaKolor") >= 1) o.opaskaRekaKolor = KOLORY_OPASKI_WLOSOW[kl(r("opaskaRekaKolor"), 1, KOLORY_OPASKI_WLOSOW.length) - 1].kolor;
  if (j("skarpetyKolor")) o.skarpetyKolor = ([undefined, "getry", "biale", "czarne"] as const)[kl(r("skarpetyKolor"), 0, 3)];
  if (j("bandaz")) o.bandaz = ([undefined, null, "dlon", "przedramie"] as const)[kl(r("bandaz"), 0, 3)];
  if (j("bandazStrona")) o.bandazStrona = ([undefined, "obie", "lewa", "prawa"] as const)[kl(r("bandazStrona"), 0, 3)];
  if (j("korkiKolor")) o.korkiKolor = ([undefined, "czarna", "biala", "jaskrawa", "barwy"] as const)[kl(r("korkiKolor"), 0, 4)];
  if (j("rekawiceKolor")) o.rekawiceKolor = ([undefined, "jaskrawe", "czarne", "biale", "barwy"] as const)[kl(r("rekawiceKolor"), 0, 4)];
  if (j("opaskaRamie")) o.opaskaRamie = ([undefined, "czarna", "barwy"] as const)[kl(r("opaskaRamie"), 0, 2)];
  if (j("ochraniacze")) o.ochraniacze = ([undefined, "male", "duze"] as const)[kl(r("ochraniacze"), 0, 2)];
  if (j("podtrzymanie")) o.podtrzymanie = ([undefined, "opaska", "tasma"] as const)[kl(r("podtrzymanie"), 0, 2)];
  if (j("opaskaWlosy")) o.opaskaWlosy = ([null, "frotka", "opaska"] as const)[kl(r("opaskaWlosy"), 0, 2)];
  if (j("opaskaWlosyKolor") && r("opaskaWlosyKolor") >= 1) o.opaskaWlosyKolor = KOLORY_OPASKI_WLOSOW[kl(r("opaskaWlosyKolor"), 1, KOLORY_OPASKI_WLOSOW.length) - 1].kolor;
  for (const k of Object.keys(o) as (keyof WyborSprzetu)[]) if (o[k] === undefined) delete o[k];
  return o;
}

const kl = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const jest = (w: WygladOsoby, k: string) => typeof w.v[k] === "number" && Number.isFinite(w.v[k]);

/** Geny starzenia z edytora (format GenyStarzenia — wspólny moduł engine/generatorStarzenia liczy z nich starzenie). */
export function genyZWygladu(w: WygladOsoby): Partial<GenyStarzenia> {
  const g: Partial<GenyStarzenia> = {};
  if (jest(w, "siwienieOd")) g.startSiwienia = kl(w.v.siwienieOd, 18, 70);
  if (jest(w, "tempoSiwienia")) g.czasSiwienia = kl(w.v.tempoSiwienia, 12, 50);
  if (jest(w, "wzorSiwienia")) g.wzorSiwienia = kl(Math.round(w.v.wzorSiwienia), 0, 2) as 0 | 1 | 2;
  if (jest(w, "brodaWczesniej")) g.brodaWczesniej = kl(w.v.brodaWczesniej, 0, 10);
  if (jest(w, "lysienie")) g.norwoodMaks = 1 + kl(w.v.lysienie, 0, 1) * 6;
  if (jest(w, "lysienieOd")) g.startLysienia = kl(w.v.lysienieOd, 16, 55);
  if (jest(w, "odCzubka")) g.odCzubka = w.v.odCzubka >= 0.5;
  if (jest(w, "gestoscWlosow")) g.przerzedzenie = kl(0.6 - w.v.gestoscWlosow * 0.6, 0, 0.6);
  if (jest(w, "zmarszczkiGeny")) g.zmarszczki = kl(w.v.zmarszczkiGeny, 0.55, 1.45);
  if (jest(w, "tycieGeny")) g.tycie = kl(w.v.tycieGeny, 0, 1);
  if (jest(w, "okulary")) { const o = Math.round(w.v.okulary); if (o === 1) g.okularyOd = 0; else if (o >= 2) { g.okularyOd = 16; g.okularyTyp = 2; } }
  return g;
}

/** Mała, deterministyczna zmiana wyglądu (strażnik unikalności): przy kolizji odcisku z inną osobą przesuwa suwaki twarzy
 *  o ±0,02–0,04 wg DNA — wygląd prawie ten sam, ale nie identyczny. */
export function przesunWyglad(w: WygladOsoby, dna: number, krok = 1): WygladOsoby {
  const v = { ...w.v };
  let a = (dna >>> 0) ^ Math.imul(krok, 0x9e3779b1);
  const r = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  for (const k of Object.keys(v).sort()) if (k.startsWith("m_")) v[k] = Math.round((v[k] + (r() < 0.5 ? -1 : 1) * (0.02 + r() * 0.02)) * 1000) / 1000;
  return { wersja: 1, v };
}

/** Odcisk wyglądu twarzy (suwaki twarzy zaokrąglone) — dwie osoby z tym samym odciskiem = kolizja. Pusty = sama twarz z DNA. */
export function odciskWygladu(w: WygladOsoby | undefined): string {
  if (!w) return "";
  const m = Object.keys(w.v).filter((k) => k.startsWith("m_")).sort();
  return m.length ? m.map((k) => `${k}:${Math.round(w.v[k] * 50)}`).join(",") : "";
}

/** Strażnik unikalności wyglądu: gdy inna osoba ma ten sam odcisk twarzy z edytora — przesunięcie deterministyczne. */
export function unikalnyWyglad(w: WygladOsoby, dna: number, inne: (WygladOsoby | undefined)[]): WygladOsoby {
  const zajete = new Set(inne.map(odciskWygladu).filter(Boolean));
  let x = w, i = 0;
  while (zajete.has(odciskWygladu(x)) && i < 20) x = przesunWyglad(w, dna, ++i);
  return x;
}

// ——— ciało: wpływ na grę (łagodny) ———
/** 2.2.0 (KP3): proporcje z kreatora dla postaci 3D (1 — jak z DNA) — dotąd zmieniały tylko opis i atrybuty. */
export function proporcjeZWygladu(dna: number | undefined): { rece: number; tulow: number; talia: number; dlonie: number } {
  const v = wygladOsoby(dna)?.v, f = (k: string, a: number, b: number) => { const x = v?.[k]; return typeof x === "number" && Number.isFinite(x) ? Math.max(a, Math.min(b, x)) : 1; };
  return { rece: f("rece", 0.94, 1.06), tulow: f("tulow", 0.95, 1.05), talia: f("talia", 0.9, 1.12), dlonie: f("dlonie", 0.92, 1.08) };
}
/** Mnożniki postury i ruchu z wyglądu (dla engine/dna.profilWygladu). */
export function posturaZWygladu(w: WygladOsoby): { barki?: number; nogi?: number; budowa?: number; pochylenie?: number; garb?: number; glowa?: number } {
  const o: ReturnType<typeof posturaZWygladu> = {};
  if (jest(w, "barki")) o.barki = kl(w.v.barki, 0.9, 1.12);
  if (jest(w, "nogi")) o.nogi = kl(w.v.nogi, 0.94, 1.06);
  if (jest(w, "somatotyp") || jest(w, "miesnie")) {
    const s = jest(w, "somatotyp") ? Math.round(w.v.somatotyp) : 1, m = jest(w, "miesnie") ? w.v.miesnie : 0.5;
    o.budowa = kl((s === 0 ? 0.93 : s === 2 ? 1.08 : 1) + (m - 0.5) * 0.12, 0.88, 1.14);
  }
  if (jest(w, "postawa")) { const p = Math.round(w.v.postawa); o.pochylenie = [-0.04, 0.02, 0.08, 0.04][p] ?? 0.02; o.garb = [0, 0.02, 0.03, 0.08][p] ?? 0.02; o.glowa = [-0.05, 0, 0.05, 0.06][p] ?? 0; }
  return o;
}

/** Chód z wyglądu (mnożniki profilWygladu.ruch). */
export function ruchZWygladu(w: WygladOsoby): { krok?: number; kadencja?: number; biodra?: number; barki?: number; podskok?: number } {
  if (!jest(w, "chod")) return {};
  return ([{}, { krok: 0.98, kadencja: 1.05, podskok: 1.35 }, { krok: 1.1, kadencja: 0.94, podskok: 0.9 }, { biodra: 1.4, barki: 1.35 }, { krok: 0.9, kadencja: 1.08, podskok: 0.75 }] as const)[kl(Math.round(w.v.chod), 0, 4)];
}

export const NAZWY_SOMATOTYPU = ["ektomorfik (smukły)", "mezomorfik (atletyczny)", "endomorfik (masywny)"] as const;

/** Łagodny wpływ budowy na atrybuty startowe (punkty −2…+2 na grupę) + opisy dla kreatora. Wzrost i waga działają dodatkowo
 *  w silniku meczu przez engine/budowa.czynnikiFizyczne (główki, starcia, zwrotność, zasięg bramkarza) — tak samo jak u każdego. */
export function wplywWygladu(w: WygladOsoby | undefined, bramkarz = false): { atrybuty: Partial<Record<"br" | "obr" | "czy" | "pod" | "dry" | "str" | "szy" | "fiz", number>>; opisy: string[] } {
  const a: Partial<Record<"br" | "obr" | "czy" | "pod" | "dry" | "str" | "szy" | "fiz", number>> = {}; const opisy: string[] = [];
  if (!w) return { atrybuty: a, opisy };
  const dodaj = (k: keyof typeof a, d: number) => { a[k] = Math.round(((a[k] ?? 0) + d) * 10) / 10; };
  const s = jest(w, "somatotyp") ? Math.round(w.v.somatotyp) : 1;
  if (s === 0) { dodaj("fiz", 1); dodaj("dry", 0.5); opisy.push("Smukła sylwetka: +1 kondycja, +0,5 drybling (lżej, zwinniej), słabsze starcia."); }
  if (s === 2) { dodaj("fiz", -1); dodaj("obr", 1); opisy.push("Masywna sylwetka: +1 obrona (starcia), −1 kondycja (szybciej się męczysz)."); }
  const m = jest(w, "miesnie") ? w.v.miesnie : 0.5;
  if (m > 0.7) { dodaj("obr", 0.5); dodaj("szy", -0.5); opisy.push("Dużo mięśni: siła w pojedynkach (+0,5 obrona), odrobinę wolniejszy start (−0,5 szybkość)."); }
  if (m < 0.3) { dodaj("szy", 0.5); dodaj("obr", -0.5); opisy.push("Mało mięśni: lżejszy krok (+0,5 szybkość), przegrywasz przepychanki (−0,5 obrona)."); }
  const nogi = jest(w, "nogi") ? w.v.nogi : 1;
  if (nogi > 1.025) { dodaj("szy", 1); dodaj("dry", -0.5); opisy.push("Długie nogi: dłuższy krok (+1 szybkość), mniej zwrotny w ciasnych miejscach (−0,5 drybling)."); }
  if (nogi < 0.975) { dodaj("dry", 1); dodaj("szy", -0.5); opisy.push("Krótsze nogi: niski środek ciężkości (+1 drybling), krótszy krok (−0,5 szybkość)."); }
  const rece = jest(w, "rece") ? w.v.rece : 1;
  if (rece > 1.025) { if (bramkarz) { dodaj("br", 1); opisy.push("Długie ręce: większy zasięg bramkarza (+1 bramkarz)."); } else opisy.push("Długie ręce: łatwiej odpychasz rywala ręką (bez wpływu na atrybuty)."); }
  const dl = jest(w, "dlonie") ? w.v.dlonie : 1;
  if (bramkarz && dl > 1.04) { dodaj("br", 0.5); opisy.push("Duże dłonie: pewniejszy chwyt piłki (+0,5 bramkarz)."); }
  const barki = jest(w, "barki") ? w.v.barki : 1;
  if (barki > 1.06) { dodaj("obr", 0.5); opisy.push("Szerokie barki: +0,5 obrona (gra ciałem)."); }
  const talia = jest(w, "talia") ? w.v.talia : 1;
  if (talia > 1.06) { dodaj("fiz", -0.5); opisy.push("Szeroka talia: −0,5 kondycja."); }
  const stopa = jest(w, "stopa") ? w.v.stopa : 43;
  if (stopa >= 46.5) opisy.push("Duża stopa: stabilniej stoisz w starciu, korki w rzadkim rozmiarze (bez wpływu na atrybuty).");
  for (const k of Object.keys(a) as (keyof typeof a)[]) a[k] = kl(a[k]!, -2, 2);
  return { atrybuty: a, opisy };
}
