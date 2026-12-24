// Oprawa transmisji wg ROZGRYWEK meczu (nie tylko wg poziomu): tożsamość (nazwa ze sponsorem, emblemat, paleta, styl belki)
// × realizacja zgodna z realiami (kto i jak pokazuje mecz na danym szczeblu/rundzie) × zasady z regulaminów (VAR, techniczny,
// tablica zmian, limit zmian, młodzieżowiec, dogrywka/karne/dwumecz) — z istniejących generatorów gry:
// generatorNaszywek/rozgrywkiMeczu (rozpoznanie rozgrywek), generatorSedziow/zasady (skład obsady: VAR/techniczny wg szczebla i
// rundy PP), swiat.wymogMlodziezowca, meczNaZywo.zasady (zmiany), generatorPucharow (nazwy rund, dogrywki ZPN).
//
// Realia realizacji (źródła tylko w kodzie):
// • Ekstraklasa — każdy mecz w pełnej realizacji TV; Betclic 1. Liga — wszystkie mecze 2026/27 transmitowane (internet + wybrane
//   w TV; meczyki.pl 2026/27); Betclic 2. Liga — prawa TV 2024–2027, pięć meczów w weekend w TV, reszta w internecie
//   (hdtvpolska.com); 3. Liga — transmisje klubowe; IV liga i niżej — streamy klubów, w części ZPN „mecz kolejki” na kanale
//   związku; klasy A/B/C — nagrania telefonem.
// • VAR: Ekstraklasa i 1. Liga; STS PP od 1/32 finału i Superpuchar (Konwencja Sędziowska PZPN zał. 6 — zasady.ts);
//   UEFA: LM i LE od I rundy eliminacji, LK od rundy play-off (generatorPucharowEuropejskich/regulamin.ts).
// • Remisy: STS PP — dogrywka 2×15 i karne; STS Superpuchar — od razu karne; PP ZPN — wg regulaminu związku (dogrywka w
//   rundzie albo od razu karne); UEFA — dwumecz bez goli wyjazdowych, przy remisie w dwumeczu dogrywka i karne; faza ligowa — remis.
import { haszDna } from "../../dna";
import { nazwaWyswietlana } from "../../../data/aliasyNazwKlubow";
import { MECZ_TOWARZYSKI_A } from "../../generatorTaktyki/przepisy";
import type { MeczLive } from "../../meczNaZywo";
import { przerwa, tekstMinuty, wynikKarnych } from "../../meczNaZywo";
import { rozgrywkiMeczu } from "../../generatorNaszywek/rozgrywki";
import { skladObsady, rundaPP } from "../../generatorSedziow/zasady";
import { szczebelLigi } from "../../obsadaSedziowska";
import { tabelaLigi, wymogMlodziezowca, liczySieJakoMlodziezowiec } from "../../swiat";
import { wojKlubu } from "../../regiony";
import { ZPN, szczebelRegionalny, zpnGracza, zpnZnany, type DaneZpn } from "../../zpn";
import type { StanGry } from "../../types";
import { STYLE, tozsamoscLigi, tozsamoscPucharuOkregowego, tozsamoscPucharuPolski, tozsamoscPucharuZpn, tozsamoscSparingu, tozsamoscSuperpucharu, tozsamoscUefa, zpnWoj, type FazaUefaOprawy, type RundaPPOprawy } from "./tozsamosc";
import { logoOprawyReprezentacji, tozsamoscReprezentacji } from "./reprezentacje";
import { kontekstReprezentacji } from "../../generatorNaszywek/reprezentacje";
import type { ElementyOprawy, OprawaRozgrywek, Realizacja, StylBelki, TozsamoscRozgrywek, ZasadyOprawy } from "./typy";
export * from "./typy";
export { tozsamoscSuperpucharuUefa } from "./tozsamosc";
export { tozsamoscLigi, tozsamoscPucharuPolski, tozsamoscPucharuZpn, tozsamoscPucharuOkregowego, tozsamoscSuperpucharu, tozsamoscUefa, tozsamoscSparingu, plikEmblematu, zpnLigi, plikZnakuZpn, nazwaZnakuZpn, STYLE } from "./tozsamosc";
export { kontrast, miesz, napisNa, rgba } from "./kolory";

type MeczO = Pick<MeczLive, "dom" | "gosc" | "poziom" | "puchar"> & Partial<Pick<MeczLive, "zasady" | "var" | "juniorzy">>;

/** Runda STS PP z nazwy meczu („STS Puchar Polski — I runda STS Pucharu Polski” = 1/32 finału). */
export function rundaPPOprawy(nazwa: string): RundaPPOprawy {
  const r = rundaPP(nazwa.replace(/^STS Puchar Polski — /, ""));
  return r && r !== "superpuchar" ? r : /wstępn/i.test(nazwa) ? "wstepna" : "1/32";
}
/** Faza UEFA z nazwy meczu („Liga Mistrzów — 2. runda eliminacji”, „… — Faza ligowa”, „… — FINAŁ”). */
export function fazaUefaOprawy(nazwa: string): FazaUefaOprawy {
  if (/Superpuchar UEFA|UEFA Super Cup/i.test(nazwa)) return "superpuchar";
  const t = nazwa.replace(/^Liga (Mistrzów|Europy|Konferencji)( UEFA)? — /, "");
  if (/play-?off/i.test(t) && /elimin/i.test(t)) return "playoff";
  if (/elimin|kwalifik/i.test(t)) return "eliminacje";
  if (/faza ligowa/i.test(t)) return "ligowa";
  if (/^\s*fina[łl]\s*$/i.test(t)) return "final";
  return "pucharowa";
}
/** ZPN rozgrywek wojewódzkich meczu: województwo gospodarza, potem ścieżka gracza. */
function zpnMeczu(s: StanGry, m: MeczO): DaneZpn {
  const k = s.kluby[m.dom.klubId], g = s.kluby[m.gosc.klubId];
  const woj = (x: typeof k) => { try { return x ? x.woj ?? wojKlubu(x) : undefined; } catch { return x?.woj; } }; // dane przynależności mogą być jeszcze niewczytane
  return zpnWoj(woj(k)) ?? zpnWoj(woj(g)) ?? zpnZnany(s.sciezka) ?? zpnGracza(s);
}

/** Tożsamość rozgrywek KONKRETNEGO meczu (liga gospodarza / runda pucharu / faza UEFA). */
export function tozsamoscMeczu(s: StanGry, m: MeczO): TozsamoscRozgrywek {
  const r = rozgrywkiMeczu(s, { poziom: m.poziom, puchar: m.puchar }, m.dom.klubId);
  const nazwaP = m.puchar?.nazwa ?? "";
  switch (r.rodzaj) {
    case "uefa": return tozsamoscUefa(r.uefa ?? "LM", fazaUefaOprawy(nazwaP), nazwaP.replace(/^Liga (Mistrzów|Europy|Konferencji)( UEFA)? — /, ""));
    case "pucharPolski": return tozsamoscPucharuPolski(rundaPPOprawy(nazwaP));
    case "superpuchar": return tozsamoscSuperpucharu();
    case "superpucharZPN": return tozsamoscSuperpucharu(zpnMeczu(s, m), nazwaP);
    case "pucharZPN": {
      const z = zpnMeczu(s, m); const x = nazwaP.replace(/^Puchar Polski \(ZPN\) — /, "");
      // etap I (terytorialny/podokręgowy/strefowy): „I runda — etap podokręgowy, Kraków”
      const etapI = /— (etap|rundy) /i.exec(x);
      if (etapI) { const [, reszta] = x.split(/ — /); const [etap, okreg] = (reszta ?? "").split(/,\s*/); return tozsamoscPucharuOkregowego(z, okreg ?? "", etap ?? "etap podokręgowy"); }
      return tozsamoscPucharuZpn(z, x || "Puchar");
    }
    case "sparing": return tozsamoscSparingu();
    case "reprezentacja": {
      // mecz kadr: logo EDYCJI turnieju (rok, gospodarze) zamiast emblematu ligi podmienionych klubów
      const kr = kontekstReprezentacji(s);
      const logo = kr?.logo ?? logoOprawyReprezentacji(s, r, kr?.edycja);
      return tozsamoscReprezentacji(r, logo);
    }
    case "baraz": return tozsamoscLigi(r.nazwaLigi ?? "", r.poziom, true, zpnMeczu(s, m), s.sezon);
    default: return tozsamoscLigi(r.nazwaLigi ?? s.ligi[m.poziom - 1]?.nazwa ?? "", r.poziom, false, zpnMeczu(s, m), s.sezon);
  }
}

/** Realizacja meczu wg rozgrywek i rundy (deterministyczna: ten sam mecz — ta sama realizacja). */
export function realizacjaMeczu(s: StanGry, m: MeczO, t: TozsamoscRozgrywek): Realizacja {
  const kd = s.kluby[m.dom.klubId];
  const minP = Math.min(kd?.poziom ?? 9, s.kluby[m.gosc.klubId]?.poziom ?? 9);
  const tr = m.puchar?.transmisja ?? "";
  switch (t.rodzaj) {
    case "uefa": case "superpuchar": case "reprezentacja": return "tv";
    case "pucharPolski": {
      if (/platforma|stream|internet/i.test(tr)) return "stream_zpn";
      const k = t.klucz.slice(3); return k === "wstepna" ? "stream_zpn" : k === "1/32" ? "tv_lekka" : "tv";
    }
    case "superpucharZPN": return "stream_zpn";
    case "pucharZPN": return t.uroczystosc >= 2 ? "stream_zpn" : minP <= 5 ? "stream_klub" : "telefon";
    case "pucharOkregowy": return minP <= 5 ? "stream_klub" : "telefon";
    case "sparing": return minP <= 3 ? "stream_klub" : "telefon";
    default: {
      const sz = szczebelLigi(t.klucz.replace(/^(liga|baraz):/, ""), t.poziom);
      if (sz === "ekstraklasa") return "tv";
      if (sz === "1liga") return "tv_lekka"; // każdy mecz na żywo (TVP Sport / sport.tvp.pl — HDTVPolska 24.07.2026, README KROK 0)
      if (sz === "2liga") { // TVP: 5 wybranych meczów w każdy weekend (HDTVPolska 24.07.2026); pozostałe — stream klubu (niepotwierdzone, raport sesji 7)
        const liga = s.ligi.find((l) => l.kluby.includes(m.dom.klubId)); const pary = liga?.terminarz[s.kolejka] ?? [];
        const i = pary.findIndex(([a, b]) => a === m.dom.klubId && b === m.gosc.klubId);
        if (i < 0 || !pary.length) return "tv_lekka";
        const wybrane = new Set(pary.map((_, j) => j).sort((a, b) => haszDna(`tvp-2liga:${liga?.nazwa}:${s.sezon}:${s.kolejka}:${a}`) - haszDna(`tvp-2liga:${liga?.nazwa}:${s.sezon}:${s.kolejka}:${b}`)).slice(0, 5));
        return wybrane.has(i) ? "tv_lekka" : "stream_klub";
      }
      if (sz === "3liga") return "stream_klub";
      if (sz === "4liga") { // „mecz kolejki” na kanale związku — jedna para kolejki (z ziarna ligi i kolejki), reszta: streamy klubów
        const liga = s.ligi.find((l) => l.kluby.includes(m.dom.klubId)); const pary = liga?.terminarz[s.kolejka] ?? [];
        const i = pary.findIndex(([a, b]) => a === m.dom.klubId && b === m.gosc.klubId);
        return pary.length && i === haszDna(`mecz-kolejki:${liga?.nazwa}:${s.sezon}:${s.kolejka}`) % pary.length ? "stream_zpn" : "stream_klub";
      }
      if (sz === "5liga" || sz === "okregowa") return (kd?.pojemnosc ?? 0) >= 500 || haszDna(`stream:${m.dom.klubId}`) % 3 === 0 ? "stream_klub" : "telefon";
      return "telefon";
    }
  }
}

/** Styl belki po uwzględnieniu realizacji (telefon → nagranie, stream → tabliczka; tożsamość — barwy i emblemat — zostaje). */
export function stylRealizacji(st: StylBelki, r: Realizacja): StylBelki {
  if (r === "telefon") return { ...STYLE.klasa, logo: st.logo === "brak" ? "brak" : "male" };
  if (r === "stream_klub" && (st.ksztalt === "skos" || st.ksztalt === "kapsula")) return { ...st, ksztalt: "tabliczka", uklad: "zwarty", faktura: "plaski", wejscie: "zanikanie", logo: "male" };
  if (r === "stream_zpn" && st.faktura === "gradient") return { ...st, faktura: "plaski", wejscie: "zanikanie" };
  return st;
}

/** Zasady meczu do grafiki (z generatorów reguł gry). */
export function zasadyOprawy(s: StanGry, m: MeczO, t: TozsamoscRozgrywek): ZasadyOprawy {
  const ligaN = s.ligi[m.poziom - 1]?.nazwa ?? "";
  const sz = szczebelLigi(t.rodzaj === "liga" || t.rodzaj === "baraz" ? t.klucz.replace(/^(liga|baraz):/, "") : ligaN, t.rodzaj === "liga" ? t.poziom : m.poziom);
  const pp = t.rodzaj === "pucharPolski" || t.rodzaj === "superpuchar" ? "polski" as const : t.rodzaj === "pucharZPN" || t.rodzaj === "pucharOkregowy" || t.rodzaj === "superpucharZPN" ? "woj" as const : undefined;
  const ob = skladObsady(sz, pp, pp === "polski" ? (t.rodzaj === "superpuchar" ? "superpuchar" : rundaPP(m.puchar?.nazwa?.replace(/^STS Puchar Polski — /, "") ?? "")) : undefined);
  let varOn = ob.var, tech = ob.techniczny;
  if (t.rodzaj === "uefa") { const k = t.klucz.split(":"); varOn = !(k[0] === "LK" && k[1] === "eliminacje"); tech = true; }
  // kadry: VAR w meczach o punkty kadry A (LN, eliminacje i turnieje UEFA/FIFA) i w turniejach finałowych U-21/U-20; towarzyskie — bez
  if (t.rodzaj === "reprezentacja") { const [, repr, kat] = t.klucz.split(":"); varOn = repr !== "towarzyski" && (kat === "A" || /^(turniejU21|msU20)$/.test(repr)); tech = repr !== "towarzyski" || kat === "A"; }
  if (m.var !== undefined && t.rodzaj !== "uefa" && t.rodzaj !== "reprezentacja") varOn = m.var; // silnik meczu wie najlepiej (obsada tego meczu)
  // zmiany wg rozgrywek tego meczu: szczebel centralny, STS PP i UEFA — 5 w maks. 3 przerwach; liga regionalna — regulamin jej ZPN;
  // puchar ZPN — zasady przekazane przez silnik meczu (meczNaZywo.zasadyZmian)
  const z = m.zasady; const zl = t.zpn ? Object.values(ZPN).find((x) => x.kod === t.zpn) : undefined;
  const limitLigi = (t.rodzaj === "liga" || t.rodzaj === "baraz") && zl && t.poziom >= 5 ? zl.zmiany[szczebelRegionalny(t.klucz.replace(/^(liga|baraz):/, "").split("@")[0], t.poziom)] : undefined;
  const centralne = sz === "ekstraklasa" || sz === "1liga" || sz === "2liga" || sz === "3liga" || t.rodzaj === "uefa" || t.rodzaj === "pucharPolski" || t.rodzaj === "superpuchar" || t.rodzaj === "reprezentacja";
  // towarzyski kadr A: Przepisy gry IFAB 2026/27 (przepis 3.2) — do 8 zmian (11 za zgodą obu drużyn) w 3 przerwach
  const zmiany = t.rodzaj === "reprezentacja" && t.klucz.startsWith("repr:towarzyski:") ? `do ${MECZ_TOWARZYSKI_A.zmiany} zmian (mecz towarzyski)` : centralne ? "5 zmian w maks. 3 przerwach" : limitLigi !== undefined ? (limitLigi >= 99 ? "zmiany powrotne bez limitu" : `${limitLigi} zmian`) : z ? (z.limit >= 99 ? "zmiany powrotne bez limitu" : `${z.limit} zmian${z.okna ? ` w maks. ${z.okna} przerwach` : ""}`) : "5 zmian w maks. 3 przerwach";
  const mlodz = t.rodzaj === "liga" || t.rodzaj === "baraz" ? wymogMlodziezowca(t.poziom, s.sciezka, t.klucz.replace(/^(liga|baraz):/, "")) : 0;
  const pu = m.puchar;
  const dwumecz = !!pu && (!!pu.remis || !!pu.bilans);
  const dogrywka = t.rodzaj === "superpuchar" ? false : t.rodzaj === "uefa" ? !t.klucz.endsWith(":ligowa") && (!!pu?.bilans || t.klucz.endsWith(":final")) : !!pu?.dogrywka && !pu.remis;
  const karne = !!pu && !pu.remis && !/sparing|towarzysk/i.test(pu.nazwa) && !t.klucz.endsWith(":ligowa");
  const remis = !pu || t.rodzaj === "sparing" ? "remis kończy mecz" : t.klucz.endsWith(":ligowa") ? "faza ligowa — remis to punkt" : pu.remis ? "pierwszy mecz dwumeczu — remis możliwy" : pu.bilans ? "rewanż — przy remisie w dwumeczu dogrywka i rzuty karne" : t.rodzaj === "superpuchar" ? "przy remisie od razu rzuty karne" : dogrywka ? "przy remisie dogrywka 2×15 min, potem rzuty karne" : "przy remisie od razu rzuty karne";
  return { var: varOn, techniczny: tech, tablicaZmian: tech ? "elektroniczna" : sz === "A" || sz === "B" || sz === "C" ? "brak" : "reczna", zmiany, mlodziezowcy: mlodz, remis, dogrywka, karne, dwumecz };
}

function elementyOprawy(t: TozsamoscRozgrywek, r: Realizacja, z: ZasadyOprawy, st: StylBelki): ElementyOprawy {
  const tv = r === "tv" || r === "tv_lekka", zpn = r === "stream_zpn", tel = r === "telefon";
  const liga = t.rodzaj === "liga";
  return {
    belka: true, herby: st.herby && !tel, zegar: !tel, doliczony: tv || zpn, kartki: tv || zpn, varSygnal: z.var && tv,
    planszaOtwarcia: true, skladyGraficzne: tv || zpn, tabelaNaZywo: liga && (tv || zpn), pasekKolejki: liga && tv,
    przerywnikPowtorki: tv || zpn, statystykiXg: t.rodzaj === "uefa" || (t.rodzaj === "reprezentacja" && t.uroczystosc >= 1) || (liga && t.poziom === 1) || (t.rodzaj === "pucharPolski" && r === "tv"), planszaWyniku: !tel,
  };
}

/** Faza meczu na belkę/planszę. */
function fazaMeczu(s: StanGry, t: TozsamoscRozgrywek, m: MeczO): string {
  if (t.rodzaj === "liga") return `${s.kolejka + 1}. KOLEJKA`;
  if (t.rodzaj === "baraz") return "BARAŻ";
  const pu = m.puchar;
  const zn = t.znak ?? "";
  if (pu?.remis) return `${zn} · 1. MECZ`;
  if (pu?.bilans) return `${zn} · REWANŻ`;
  return zn;
}

function realizator(s: StanGry, m: MeczO & Partial<Pick<MeczLive, "transmisja">>, t: TozsamoscRozgrywek, r: Realizacja, z?: DaneZpn): string {
  const ek = m.transmisja?.ekipa; const kd = s.kluby[m.dom.klubId];
  if ((r === "tv" || r === "tv_lekka") && ek && (ek.medium === "tv" || ek.medium === "region")) return ek.stacja;
  if (r === "tv" || r === "tv_lekka") return m.puchar?.transmisja && !/platforma/i.test(m.puchar.transmisja) ? m.puchar.transmisja : "Kanał Stadion";
  if (r === "stream_zpn") return t.rodzaj === "pucharPolski" ? "platforma wideo związku" : `kanał wideo ${(z ?? zpnWoj(kd?.woj))?.dop ?? "związku"}`;
  if (r === "stream_klub") return `stream klubowy ${nazwaWyswietlana(kd?.nazwa) ?? ""}`.trim(); // napis realizatora na ekranie: nazwa wyświetlana
  return `nagranie kibica (${kd?.miasto ?? "trybuna"})`;
}

/** PEŁNA oprawa meczu — hak dla UI (BelkaTV/MeczNaZywo) i dla widoku 3D. */
export function oprawaRozgrywek(s: StanGry, m: MeczO & Partial<Pick<MeczLive, "transmisja">>): OprawaRozgrywek {
  if (m.juniorzy) return oprawaJuniorow(s, m, m.juniorzy);
  const t = tozsamoscMeczu(s, m);
  const real = realizacjaMeczu(s, m, t);
  const zas = zasadyOprawy(s, m, t);
  const st = stylRealizacji(t.styl, real);
  const z = t.zpn ? Object.values(ZPN).find((x) => x.kod === t.zpn) : undefined;
  return { ...t, realizacja: real, realizator: realizator(s, m, t, real, z), zasady: zas, elementy: elementyOprawy(t, real, zas, st), faza: fazaMeczu(s, t, m), stylBelki: st };
}

/** Sesja 7 — mecz rozgrywek juniorów (kariera zawodnika). Źródło: Regulamin CLJ U-17 (PZPN, tekst jednolity do 2019 r.), art. 24:
 *  PZPN-owi przysługują na wyłączność prawa telewizyjne i medialne (także Internet); kluby korzystają z nich tylko, gdy PZPN nie
 *  korzysta, i za jego zgodą (ust. 1, 7); Regulamin CLJ U-19 art. 24 ust. 7: „PZPN zastrzega sobie wszelkie prawa medialne”.
 *  Stąd: CLJ — stream związku (PZPN), liga makroregionalna — stream klubu, ligi wojewódzkie i okręgowe juniorów — nagranie telefonem.
 *  Bez VAR i sędziego technicznego (regulaminy CLJ ich nie przewidują), bez wymogu młodzieżowca; mecz 2 × 45 min (U-17: art. 1 ust. 3).
 *  Uwaga: regulaminy CLJ w wersji 2017–2019; nowszej wersji publicznej nie sprawdzono (luka w RAPORT_SESJA7). */
function oprawaJuniorow(s: StanGry, m: MeczO, j: NonNullable<MeczLive["juniorzy"]>): OprawaRozgrywek {
  const kat = /U-?19|Starszych A1/.test(j.liga) ? "U-19" : /U-?17|Młodszych B1/.test(j.liga) ? "U-17" : ""; // A1 — juniorzy starsi (U-19), B1 — młodsi (U-17)
  const clj = /^Centralna Liga Juniorów/.test(j.liga), makro = /^Makroregionalna/.test(j.liga);
  const baza = tozsamoscSparingu();
  const t: TozsamoscRozgrywek = { ...baza, klucz: `jun:${j.puchar ?? j.liga}`, rodzaj: "sparing", nazwa: j.puchar ?? j.liga, nazwaStadion: (j.puchar ?? j.liga).toUpperCase(),
    krotka: j.puchar ? (j.puchar.toUpperCase().slice(0, 28)) : clj ? `CLJ ${kat}` : makro ? `LIGA MAKROREGIONALNA ${kat}` : `LIGA JUNIORÓW ${kat}`.trim(), znak: kat || "JUNIORZY",
    organizator: clj ? "PZPN" : "ZPN", poziom: Math.min(9, Math.max(5, j.poziom + 3)) };
  const real: Realizacja = clj ? "stream_zpn" : makro ? "stream_klub" : "telefon";
  const zas0 = zasadyOprawy(s, m, t);
  const zas = { ...zas0, var: false, techniczny: false, mlodziezowcy: 0, tablicaZmian: clj ? "reczna" as const : zas0.tablicaZmian };
  const st = stylRealizacji(t.styl, real);
  return { ...t, realizacja: real, realizator: realizator(s, m, t, real, undefined), zasady: zas, elementy: elementyOprawy(t, real, zas, st), faza: fazaMeczu(s, t, m), stylBelki: st };
}

// ——— stan belki na żywo ————————————————————————————————————————————————————————————————————————————————
export interface StanBelki {
  zegar: string; dolicz?: string; czesc: string; czerwone: [number, number]; varTeraz: boolean;
  karne?: [number, number]; dwumecz?: [number, number]; wynik: [number, number]; koniec: boolean; przerwa: boolean;
}
export function stanBelki(m: MeczLive, wynik?: [number, number]): StanBelki {
  const w: [number, number] = wynik ?? [m.gd, m.gg];
  const cz: [number, number] = [m.kartki.filter((k) => k.typ === "czerwona" && k.klubId === m.dom.klubId).length, m.kartki.filter((k) => k.typ === "czerwona" && k.klubId === m.gosc.klubId).length];
  const cap = m.polowa === 1 ? 45 : m.polowa === 2 ? 90 : m.polowa === 3 ? 105 : 120;
  const ogl = m.polowa <= 2 ? (m.dolUst?.[m.polowa - 1] ? m.dolicz[m.polowa - 1] : 0) : (m.dolDog?.[m.polowa - 3] ?? 0);
  const p = przerwa(m);
  const zegar = m.koniec ? "KONIEC" : m.karne ? "KARNE" : p ? "PRZERWA" : `${Math.min(m.min, cap)}'`;
  const dolicz = !m.koniec && !m.karne && !p && m.min >= cap && (ogl > 0 || m.min > cap) ? `+${Math.max(ogl, m.min - cap)}` : undefined;
  const czesc = m.karne ? "RZUTY KARNE" : m.polowa === 1 ? "1. POŁOWA" : m.polowa === 2 ? "2. POŁOWA" : m.polowa === 3 ? "DOGRYWKA I" : "DOGRYWKA II";
  const ost = m.komentarz[0];
  const varTeraz = !!m.var && !!ost && ost.min.startsWith(String(m.min)) && /\bVAR\b/.test(ost.tekst);
  const k = wynikKarnych(m) ?? undefined;
  const b = m.puchar?.bilans; const dwumecz: [number, number] | undefined = b ? [b.d + w[0], b.g + w[1]] : undefined;
  return { zegar, dolicz, czesc, czerwone: cz, varTeraz, karne: k, dwumecz, wynik: w, koniec: m.koniec, przerwa: p };
}
export { tekstMinuty };

// ——— plansze ———————————————————————————————————————————————————————————————————————————————————————————
export interface PlanszaOtwarcia {
  rozgrywki: string; faza: string; stadion: string; sedzia?: string; var: boolean; jubileusz?: string; motyw?: string;
  linie: string[]; realizator: string;
}
/** Plansza otwierająca: „PKO BP Ekstraklasa • 15. kolejka • Stadion … • sędzia …”. `sedzia` — z obsady meczu (UI/generator sędziów). */
export function planszaOtwarcia(s: StanGry, m: MeczO & Partial<Pick<MeczLive, "transmisja">>, o: OprawaRozgrywek, sedzia?: string): PlanszaOtwarcia {
  const kd = s.kluby[m.dom.klubId];
  const neutr = m.puchar?.obiekt;
  // nazwa stadionu bez marek stacji telewizyjnych (oprawa nie pokazuje prawdziwych nadawców)
  const bezStacji = (x: string) => x.replace(/\b(Polsat(\s+Plus)?|Canal\s*\+|TVP|TVN|Eleven|Viaplay)\s*/gi, "").replace(/\s{2,}/g, " ").trim();
  const stadion = bezStacji(neutr ?? (kd ? (`${kd.stadion ?? ""}${kd.stadion && kd.miasto && !kd.stadion.includes(kd.miasto) ? `, ${kd.miasto}` : !kd.stadion ? kd.miasto ?? "" : ""}` || `boisko ${kd.nazwa}`) : ""));
  const jub = o.klucz.startsWith("liga:") && o.poziom === 1 && s.sezon === 2026 ? "SEZON STULECIA LIGI · 1927–2027" : undefined;
  const linie: string[] = [];
  if (o.zasady.var) linie.push(o.rodzaj === "uefa" ? "VAR w wozie realizacyjnym UEFA" : o.rodzaj === "reprezentacja" ? `VAR w wozie realizacyjnym ${o.organizator}` : "VAR i AVAR w centrum VAR PZPN");
  else if (o.zasady.techniczny) linie.push("sędzia techniczny z elektroniczną tablicą");
  if (o.zasady.mlodziezowcy > 0) linie.push(`wymóg: ${o.zasady.mlodziezowcy} ${o.zasady.mlodziezowcy === 1 ? "młodzieżowiec" : "młodzieżowców"} na boisku`);
  if (o.rodzaj !== "liga") linie.push(o.zasady.remis);
  linie.push(o.zasady.zmiany + (o.zasady.tablicaZmian === "elektroniczna" ? " · tablica elektroniczna" : o.zasady.tablicaZmian === "reczna" ? " · tabliczka z numerami" : ""));
  return { rozgrywki: o.nazwa, faza: o.faza, stadion, sedzia, var: o.zasady.var, jubileusz: jub, motyw: o.motyw, linie, realizator: o.realizator };
}

export interface StrzelecPlanszy { nazwisko: string; min: string; typ: "gol" | "karny" | "samoboj" }
/** Strzelcy obu drużyn (przerwa/koniec) — gol samobójczy po stronie drużyny, której go zapisano. */
export function strzelcyPlanszy(s: StanGry, m: MeczLive): [StrzelecPlanszy[], StrzelecPlanszy[]] {
  const out: [StrzelecPlanszy[], StrzelecPlanszy[]] = [[], []];
  for (const g of m.gole) {
    const i = g.klubId === m.dom.klubId ? 0 : 1; const z = s.zawodnicy[g.strzelec];
    out[i].push({ nazwisko: z?.nazwisko ?? "?", min: `${g.min}'`, typ: g.typ });
  }
  return out;
}

export interface WierszNaZywo { klubId: string; poz: number; zmiana: number; m: number; pkt: number; bramki: string; gra: boolean }
/** Tabela na żywo: tabela przed kolejką + bieżący wynik meczu (pozycje i strzałki zmian). */
export function tabelaNaZywo(s: StanGry, m: MeczLive, wynik?: [number, number]): { nazwa: string; wiersze: WierszNaZywo[] } | null {
  const liga = s.ligi.find((l) => l.kluby.includes(m.dom.klubId) && l.kluby.includes(m.gosc.klubId)); if (!liga) return null;
  const przed = tabelaLigi(s, liga);
  const [gd, gg] = wynik ?? [m.gd, m.gg];
  const pozPrzed = new Map(przed.map((w, i) => [w.klubId, i + 1]));
  const teraz = przed.map((w) => {
    if (w.klubId !== m.dom.klubId && w.klubId !== m.gosc.klubId) return { ...w };
    const dom = w.klubId === m.dom.klubId, za = dom ? gd : gg, pr = dom ? gg : gd;
    return { ...w, m: w.m + 1, bz: w.bz + za, bs: w.bs + pr, pkt: w.pkt + (za > pr ? 3 : za === pr ? 1 : 0) };
  }).sort((a, b) => b.pkt - a.pkt || (b.bz - b.bs) - (a.bz - a.bs) || b.bz - a.bz);
  return { nazwa: liga.nazwa, wiersze: teraz.map((w, i) => ({ klubId: w.klubId, poz: i + 1, zmiana: (pozPrzed.get(w.klubId) ?? i + 1) - (i + 1), m: w.m, pkt: w.pkt, bramki: `${w.bz}:${w.bs}`, gra: w.klubId === m.dom.klubId || w.klubId === m.gosc.klubId })) };
}

export interface PasekKolejki { teraz: string[]; poprzednia: string[]; lider?: string }
/** Pasek informacyjny: pozostałe mecze tej kolejki (pary — grają w swoich terminach) i wyniki poprzedniej kolejki. */
export function pasekKolejki(s: StanGry, m: MeczLive): PasekKolejki | null {
  const liga = s.ligi.find((l) => l.kluby.includes(m.dom.klubId) && l.kluby.includes(m.gosc.klubId)); if (!liga) return null;
  const sk = (id: string) => s.kluby[id]?.skrot ?? s.kluby[id]?.nazwa.slice(0, 3).toUpperCase() ?? "?";
  const teraz = (liga.terminarz[s.kolejka] ?? []).filter(([a, b]) => !(a === m.dom.klubId && b === m.gosc.klubId)).map(([a, b]) => `${sk(a)} – ${sk(b)}`);
  const poprzednia = (liga.wyniki[s.kolejka - 1] ?? []).filter((w) => !w.anulowany).map((w) => `${sk(w.dom)} ${w.gd}:${w.gg} ${sk(w.gosc)}`);
  const t = tabelaLigi(s, liga)[0];
  return { teraz, poprzednia, lider: t && t.m > 0 ? `${s.kluby[t.klubId]?.nazwa} — ${t.pkt} pkt` : undefined };
}

/** Czy zawodnik jest młodzieżowcem liczonym do wymogu w tej lidze (oznaczenie na planszy składów). */
export function mlodziezowiecWSkladzie(s: StanGry, o: OprawaRozgrywek, zawodnikId: string): boolean {
  if (o.zasady.mlodziezowcy <= 0) return false;
  const z = s.zawodnicy[zawodnikId]; if (!z) return false;
  try { return liczySieJakoMlodziezowiec(z, o.poziom, s.sciezka); } catch { return false; }
}
