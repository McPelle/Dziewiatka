// P47 (2.1.22, sesja 2): protokół meczu w układzie protokołu PZPN Extranet — składy obu drużyn z numerami, minuty gry
// (wejście / zejście), bramki, kartki, zmiany, sędziowie, widzowie i stadion. Dane wyłącznie z silnika: Wynik.sklady (XI
// i ławka zapisane przy meczu gracza — sezon.ts), Wynik.zdarzenia (gole, kartki, zmiany), Wynik.sedzia (obsada), Wynik.widzowie.
// Czego silnik nie zapisuje, tego protokół nie pokazuje (brak delegata meczowego w danych gry, brak wyniku do przerwy — minuty
// doliczone 1. połowy nie są odróżnialne od 2. połowy w zapisie zdarzeń). Źródła układu: README modułu (KROK 0).
// P47 (2.1.26): dodane — powody kartek z kategorią Przepisu 12.3 (protokolMeczuKartki), osoby funkcyjne na ławce (Wynik.lawkaSztab,
// z kartkami sztabu), delegat meczowy i obserwator (Wynik.sedzia), uwagi (urazy, VAR, przepisy, kartki sztabu, raport delegata).
import type { OsobaLawki, RolaSztabu, StanGry, Wynik, Zdarzenie } from "./types";
import { kartkaSztabuZOpisu, kategoriaKartki, powodZOpisu, type KategoriaKartki } from "./protokolMeczuKartki";

export interface WierszProtokolu { id: string; nr: number | null; nazwa: string; od: number | null; do: number | null; gole: number[]; /** z tego z rzutu karnego */ karne: number[]; samoboje: number[]; zolte: number[]; czerwone: number[]; /** P47: kartki z powodem i kategorią Przepisu 12.3 */ kartki: KartkaProtokolu[] }
export interface KartkaProtokolu { min: number; typ: "zolta" | "czerwona"; powod: string; kategoria: KategoriaKartki }
/** P47: osoba funkcyjna na ławce z kartkami (Przepis 5.3 / 12). */
export interface OsobaProtokolu extends OsobaLawki { kartki: KartkaProtokolu[] }
export interface DruzynaProtokolu { klubId: string; nazwa: string; xi: WierszProtokolu[]; rezerwowi: WierszProtokolu[]; zmiany: { min: number; wchodzi: string; schodzi: string }[]; /** P47 */ sztab: OsobaProtokolu[] }
export interface ProtokolMeczu { wynik: string; stadion?: string; widzowie?: number; druzyny: [DruzynaProtokolu, DruzynaProtokolu]; sedzia?: Wynik["sedzia"]; pelny: boolean;
  /** P47: uwagi do protokołu (urazy, VAR, przepisy, kartki osób funkcyjnych, raport delegata) — tylko z zapisu meczu */ uwagi: string[] }

/** P47: osoby funkcyjne na ławce (IFAB Przepis 3: osoby funkcyjne zespołu — trenerzy, fizjoterapeuci i inni wpisani na listę
 *  zespołu). Pierwszy trener (klub gracza — s.trener: menedżer albo trener drużyny zawodnika; inne kluby — trener klubu) i sztab
 *  klubu z ról pracujących przy drużynie w meczu. Skaut i analityk — nie na ławce (MODEL gry). */
const FUNKCJE_LAWKI: [RolaSztabu, string][] = [["asystent", "asystent trenera"], ["bramkarzy", "trener bramkarzy"], ["kondycja", "trener przygotowania motorycznego"], ["fizjo", "fizjoterapeuta"]];
export function osobyFunkcyjne(s: StanGry, klubId: string): OsobaLawki[] {
  const k = s.kluby[klubId]; if (!k) return [];
  const t = klubId === s.mojKlub ? s.trener : `${k.trenerImie ?? ""} ${k.trenerNazwisko ?? ""}`.trim();
  const out: OsobaLawki[] = t ? [{ funkcja: "trener", nazwa: t }] : [];
  for (const [r, f] of FUNKCJE_LAWKI) { const p = k.sztab?.[r]; if (p) out.push({ funkcja: f, nazwa: `${p.imie} ${p.nazwisko}`.trim() }); }
  return out;
}
const kartka = (e: Zdarzenie): KartkaProtokolu => { const typ = e.typ === "czerwona" ? "czerwona" : "zolta"; return { min: e.min, typ, powod: powodZOpisu(e.opis), kategoria: kategoriaKartki(typ, e.opis) }; };

const KONIEC = 90;
/** Protokół meczu gracza; null, gdy mecz nie ma zapisanych zdarzeń (mecz tła — tam jest tylko krótki zapis). */
export function protokolMeczu(s: StanGry, w: Wynik): ProtokolMeczu | null {
  if (!w.zdarzenia) return null;
  const zd = w.zdarzenia;
  const druzyna = (klubId: string, sk?: { xi: string[]; lawka?: string[] }, osoby?: OsobaLawki[]): DruzynaProtokolu => {
    const moje = zd.filter((e) => e.klubId === klubId);
    const zmiany = moje.filter((e) => e.typ === "zmiana" && e.za).map((e) => ({ min: e.min, wchodzi: e.zawodnikId, schodzi: e.za! }));
    const weszli = zmiany.map((z) => z.wchodzi);
    // XI: z protokołu składów; bez niego (stare zapisy) — oceny drużyny gracza minus ci, którzy weszli
    const xi = sk?.xi ?? (klubId === s.mojKlub ? (w.oceny ?? []).map((o) => o.id).filter((id) => !weszli.includes(id)) : []);
    const lawka = [...new Set([...(sk?.lawka ?? []), ...weszli])].filter((id) => !xi.includes(id));
    const wiersz = (id: string): WierszProtokolu => {
      const z = s.zawodnicy[id], e = moje.filter((x) => x.zawodnikId === id);
      const wej = zmiany.find((x) => x.wchodzi === id), zej = zmiany.find((x) => x.schodzi === id), czerw = e.find((x) => x.typ === "czerwona");
      const gral = xi.includes(id) || !!wej;
      return { id, nr: z?.numer || null, nazwa: z ? `${z.imie} ${z.nazwisko}`.trim() : "—",
        od: gral ? (wej?.min ?? 0) : null, do: gral ? (zej?.min ?? czerw?.min ?? KONIEC) : null,
        gole: e.filter((x) => x.typ === "gol").map((x) => x.min), karne: e.filter((x) => x.typ === "karny" && /wykorzystany/.test(x.opis)).map((x) => x.min),
        samoboje: zd.filter((x) => x.typ === "samoboj" && x.zawodnikId === id).map((x) => x.min),
        zolte: e.filter((x) => x.typ === "zolta").map((x) => x.min), czerwone: e.filter((x) => x.typ === "czerwona").map((x) => x.min),
        kartki: e.filter((x) => x.typ === "zolta" || x.typ === "czerwona").map(kartka) };
    };
    const nr = (a: WierszProtokolu, b: WierszProtokolu) => (a.nr ?? 99) - (b.nr ?? 99);
    // osoby funkcyjne: zapis z dnia meczu (Wynik.lawkaSztab); kartki sztabu z wpisów „przepis” (trener / asystent)
    const kSz = zd.map(kartkaSztabuZOpisu).filter((x) => x && x.klubId === klubId);
    const sztab: OsobaProtokolu[] = (osoby ?? []).map((o) => ({ ...o, kartki: kSz.filter((x) => x && (o.funkcja === "trener" ? x.kto === "trener" : o.funkcja === "asystent trenera" && x.kto === "asystent"))
      .map((x) => ({ min: x!.min, typ: x!.typ, powod: x!.powod, kategoria: "OF" as const })) }));
    return { klubId, nazwa: s.kluby[klubId]?.nazwa ?? klubId, xi: xi.map(wiersz).sort(nr), rezerwowi: lawka.map(wiersz).sort(nr), zmiany, sztab };
  };
  const d = druzyna(w.dom, w.sklady?.dom, w.lawkaSztab?.dom), g = druzyna(w.gosc, w.sklady?.gosc, w.lawkaSztab?.gosc);
  // uwagi (PZPN: sprawozdanie sędziego — opis zdarzeń; raport delegata): tylko wpisy z zapisu meczu, kolejność minut
  const nk = (id: string) => s.kluby[id]?.nazwa ?? id;
  const uwagi = [...zd.filter((e) => e.typ === "kontuzja" || e.typ === "var" || e.typ === "przepis").sort((a, b) => a.min - b.min)
    .map((e) => `${e.min}' ${e.typ === "kontuzja" ? `uraz — ${s.zawodnicy[e.zawodnikId] ? `${s.zawodnicy[e.zawodnikId].imie} ${s.zawodnicy[e.zawodnikId].nazwisko}` : nk(e.klubId)}${e.opis ? ` (${e.opis})` : ""}` : e.opis}`),
    ...(w.sedzia?.delegat?.uwagi ?? []).map((u) => `delegat: ${u}`)];
  const k = s.kluby[w.dom] as unknown as { stadion?: string | { nazwa?: string } } | undefined;
  const stadion = typeof k?.stadion === "string" ? k.stadion : k?.stadion?.nazwa;
  return { wynik: `${w.gd}:${w.gg}`, ...(stadion ? { stadion } : {}), ...(w.widzowie != null ? { widzowie: w.widzowie } : {}), druzyny: [d, g], sedzia: w.sedzia, pelny: !!w.sklady, uwagi };
}

/** Typ zdarzenia „gol” w zapisie silnika (do testów zgodności z wynikiem). */
export const golNaKonto = (e: Zdarzenie, klubId: string, rywal: string) => (e.typ === "gol" && e.klubId === klubId) || (e.typ === "samoboj" && e.klubId === rywal);
