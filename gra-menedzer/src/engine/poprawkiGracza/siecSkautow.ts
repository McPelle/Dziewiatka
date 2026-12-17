// Sieć skautów klubu gracza: poza głównym skautem sztabu klub zatrudnia kolejnych skautów (limit wg szczebla), każdy
// z atrybutami (oko — ocena obecnych umiejętności, nos — wyczucie potencjału, kontakty — liczba nazwisk), regionem,
// który zna najlepiej, specjalizacją, językami, pensją i umową. Każdy skaut prowadzi jedną misję naraz (skauting.ts →
// limitMisji / wyslijMisje / zakonczMisjeFiltr biorą stąd poziom i premie). Rynek kandydatów odświeża się co 4 tygodnie
// (deterministycznie z ziarna kariery), każda osoba ma trwałe id i DNA (zapewnijDna → odwiedzOsoby: poprawki.siecSkautow,
// poprawki.rynekSkautow). Bez importu wartości z skauting.ts (skauting importuje ten plik).
import { zlMies } from "../przepisyKadrowe/pensje"; // punkt 43 (#19): pensje w zł/mies.
import { haszDna, zajeteDna } from "../dna";
import { IMIONA, NAZWISKA } from "../../data/nazwy";
import { NARODOWOSCI } from "../../data/narodowosci";
import type { RegionSkaut } from "../skauting";
import type { FiltrSkauta, MisjaSkauta, StanGry } from "../types";
import { dzienGryP, intR, rngP, stanPoprawek, wiadomoscP, wybierzR } from "./stan";
import type { SkautSieci } from "./typy";
import { imieINazwisko } from "../odmiana";
import { imiennikRealnej } from "../osobyGenerowane/bariera";

const REGIONY: RegionSkaut[] = ["Moje województwo", "Polska", "Europa Zachodnia", "Europa Środk.-Wsch.", "Ameryka Płd.", "Afryka"];
const KRAJ_REGIONU: Partial<Record<RegionSkaut, string[]>> = {
  "Europa Zachodnia": ["Hiszpania", "Portugalia", "Francja", "Niemcy"], "Europa Środk.-Wsch.": ["Ukraina", "Czechy", "Słowacja", "Chorwacja", "Serbia", "Litwa"],
  "Ameryka Płd.": ["Brazylia", "Argentyna"], "Afryka": ["Nigeria", "Senegal"],
};
const JEZYK: Record<string, string> = { Hiszpania: "hiszpański", Portugalia: "portugalski", Francja: "francuski", Niemcy: "niemiecki", Ukraina: "ukraiński", Czechy: "czeski", Słowacja: "słowacki", Chorwacja: "chorwacki", Serbia: "serbski", Litwa: "litewski", Brazylia: "portugalski", Argentyna: "hiszpański", Nigeria: "angielski", Senegal: "francuski" };
const SPECJALIZACJE: SkautSieci["specjalizacja"][] = ["młodzież", "seniorzy", "bramkarze", "zagranica", "region"];

/** Limit skautów sieci (poza głównym skautem sztabu) wg szczebla klubu. */
export function limitSieci(s: StanGry): number { const p = s.kluby[s.mojKlub]?.poziom ?? 9; return [8, 5, 4, 3, 2, 1, 1, 1, 1][Math.min(8, Math.max(0, p - 1))]; }
export function siecSkautow(s: StanGry): SkautSieci[] { return s.poprawki?.siecSkautow ?? []; }
export const liczbaSieci = (s: StanGry) => siecSkautow(s).length;
export function kosztSieciNaKolejke(s: StanGry): number { return siecSkautow(s).reduce((a, x) => a + (x.pensja ?? 0), 0); }

/** Poziom roboczy skauta (1–5) w misji: oko/nos + premia za znany region i specjalizację. */
export function poziomSkautaSieci(sk: SkautSieci, region?: string, f?: FiltrSkauta): number {
  let l = (sk.oko * 0.55 + sk.nos * 0.45) / 4;
  if (region && region === sk.region) l += 0.8;
  if (f) {
    if (sk.specjalizacja === "młodzież" && f.wiekDo <= 21) l += 0.5;
    if (sk.specjalizacja === "seniorzy" && f.wiekOd >= 21) l += 0.5;
    if (sk.specjalizacja === "bramkarze" && (f.pozycja === "BR" || f.pozycje?.includes("BR"))) l += 0.8;
    if (sk.specjalizacja === "zagranica" && region && !["Moje województwo", "Polska"].includes(region)) l += 0.5;
    if (sk.specjalizacja === "region" && region === "Moje województwo") l += 0.5;
  }
  return Math.max(1, Math.min(5, Math.round(l)));
}
/** Dodatkowe nazwiska z misji dzięki kontaktom skauta. */
export const premiaKontaktow = (sk: SkautSieci) => Math.floor(sk.kontakty / 7);

export function skautMisji(s: StanGry, m: MisjaSkauta): SkautSieci | undefined { return m.skautId ? siecSkautow(s).find((x) => x.id === m.skautId) : undefined; }
/** Skauci sieci bez misji. */
export function wolniSkauciSieci(s: StanGry): SkautSieci[] {
  const zajeci = new Set((s.misjeSkautow ?? []).map((m) => m.skautId).filter(Boolean));
  return siecSkautow(s).filter((x) => !zajeci.has(x.id));
}
/** Najlepszy wolny skaut sieci do misji w regionie. */
export function najlepszyWolny(s: StanGry, region: string, f?: FiltrSkauta): SkautSieci | undefined {
  return wolniSkauciSieci(s).sort((a, b) => poziomSkautaSieci(b, region, f) - poziomSkautaSieci(a, region, f) || b.kontakty - a.kontakty)[0];
}

function pensjaSkauta(poziom: number, jakosc: number): number {
  const baza = [3200, 1800, 1000, 550, 280, 150, 100, 80, 60][Math.min(8, Math.max(0, poziom - 1))];
  return Math.max(50, Math.round(baza * (0.6 + jakosc * 0.06) / 10) * 10);
}

function generujSkauta(s: StanGry, klucz: string, i: number, zajete: Set<number>): SkautSieci {
  const r = rngP(s, "skautSieci", klucz, i);
  const poziom = s.kluby[s.mojKlub]?.poziom ?? 5;
  const region = r() < 0.55 ? (r() < 0.6 ? "Moje województwo" : "Polska") : wybierzR(r, REGIONY.slice(2));
  const kraje = KRAJ_REGIONU[region];
  const obcy = !!kraje && r() < 0.45;
  const nar = obcy ? NARODOWOSCI.find((n) => n.kraj === wybierzR(r, kraje!)) : undefined;
  let imie = nar ? wybierzR(r, nar.imiona) : wybierzR(r, IMIONA);
  const nazwisko = nar ? wybierzR(r, nar.nazwiska) : wybierzR(r, NAZWISKA);
  if (imiennikRealnej(imie, nazwisko)) { const r2 = rngP(s, "skautSieciImie", klucz, i); for (let p = 0; p < 12 && imiennikRealnej(imie, nazwisko); p++) imie = nar ? wybierzR(r2, nar.imiona) : wybierzR(r2, IMIONA); } // nie imiennik prawdziwej osoby (osobny strumień — reszta skauta bez zmian)
  const pulap = Math.max(8, 19 - poziom); // wyżej = lepsi kandydaci
  const at = () => intR(r, Math.max(3, pulap - 9), pulap);
  const oko = at(), nos = at(), kontakty = Math.min(20, at() + (region === "Moje województwo" ? 2 : 0));
  const jezyki = kraje ? [JEZYK[nar?.kraj ?? kraje[0]] ?? "angielski"] : r() < 0.4 ? ["angielski"] : [];
  const id = `skS_${klucz}_${i}`;
  let dna = haszDna(`skaut|${id}`); while (zajete.has(dna)) dna = (dna + 0x9e3779b9) >>> 0; zajete.add(dna);
  return {
    id, imie, nazwisko, dna, wiek: intR(r, 27, 64), kraj: nar?.kraj ?? "Polska", oko, nos, kontakty, region,
    specjalizacja: region !== "Moje województwo" && region !== "Polska" && r() < 0.5 ? "zagranica" : wybierzR(r, SPECJALIZACJE),
    jezyki, pensja: pensjaSkauta(poziom, (oko + nos + kontakty) / 3), kontraktDo: s.sezon + 1, od: s.sezon,
  };
}

/** Kandydaci na skautów (odświeżani co 28 dni gry; zatrudnieni znikają z listy). */
export function rynekSkautow(s: StanGry): SkautSieci[] {
  const st = stanPoprawek(s);
  const klucz = `${s.sezon}_${Math.floor(dzienGryP(s) / 28)}`;
  if (st.rynekSkautow?.klucz !== klucz) {
    const zajete = zajeteDna(s);
    st.rynekSkautow = { klucz, lista: Array.from({ length: 6 }, (_, i) => generujSkauta(s, klucz, i, zajete)) };
  }
  const zatr = new Set(st.siecSkautow.map((x) => x.id));
  return st.rynekSkautow.lista.filter((x) => !zatr.has(x.id));
}

/** Zatrudnienie skauta z rynku: limit wg szczebla, opłata na start (2 pensje), umowa do końca następnego sezonu. */
export function zatrudnijSkauta(s: StanGry, id: string): string | null {
  const st = stanPoprawek(s); const k = s.kluby[s.mojKlub];
  if (st.siecSkautow.length >= limitSieci(s)) return `Limit sieci skautów na tym szczeblu: ${limitSieci(s)} (poza głównym skautem sztabu).`;
  const sk = rynekSkautow(s).find((x) => x.id === id); if (!sk) return "Ten kandydat nie jest już dostępny.";
  const start = sk.pensja * 2;
  if (k.kasa < start) return `Brakuje pieniędzy (na start ${start.toLocaleString("pl-PL")} zł).`;
  k.kasa -= start;
  st.siecSkautow.push({ ...sk, od: s.sezon, kontraktDo: s.sezon + 1, misje: 0, odkrycia: 0 });
  wiadomoscP(s, `🔭 Do sieci skautów dołącza ${imieINazwisko(sk)} (${sk.region}, ${sk.specjalizacja}). Pensja ${zlMies(s, sk.pensja)}.`);
  return null;
}
/** Zwolnienie (odprawa: 4 pensje); misja w toku zostaje przerwana. */
export function zwolnijSkauta(s: StanGry, id: string): string | null {
  const st = stanPoprawek(s); const sk = st.siecSkautow.find((x) => x.id === id); if (!sk) return "Nie ma takiego skauta.";
  const odprawa = sk.pensja * 4; s.kluby[s.mojKlub].kasa -= odprawa;
  st.siecSkautow = st.siecSkautow.filter((x) => x.id !== id);
  s.misjeSkautow = (s.misjeSkautow ?? []).filter((m) => m.skautId !== id);
  wiadomoscP(s, `🔭 ${imieINazwisko(sk)} odchodzi z sieci skautów (odprawa ${odprawa.toLocaleString("pl-PL")} zł).`);
  return null;
}
/** Przedłużenie umowy o rok (+5% pensji; doświadczony skaut z odkryciami chce więcej). */
export function przedluzSkauta(s: StanGry, id: string): string | null {
  const sk = siecSkautow(s).find((x) => x.id === id); if (!sk) return "Nie ma takiego skauta.";
  if (sk.kontraktDo > s.sezon + 1) return "Umowa obowiązuje jeszcze ponad rok.";
  sk.kontraktDo += 1; sk.pensja = Math.round(sk.pensja * (1.05 + Math.min(0.1, (sk.odkrycia ?? 0) * 0.02)) / 10) * 10;
  return null;
}

/** Codziennie: umowy wygasłe po sezonie, rozwój skautów z doświadczeniem (raz na sezon, w pierwszym dniu). */
export function dzienSieci(s: StanGry): void {
  const st = stanPoprawek(s);
  for (const sk of [...st.siecSkautow]) {
    if (sk.kontraktDo < s.sezon) {
      st.siecSkautow = st.siecSkautow.filter((x) => x.id !== sk.id);
      s.misjeSkautow = (s.misjeSkautow ?? []).filter((m) => m.skautId !== sk.id);
      wiadomoscP(s, `🔭 Umowa skauta ${imieINazwisko(sk)} wygasła — odszedł z sieci. Nowych zatrudnisz w Sztab → Skauting → Sieć skautów.`);
    }
  }
}
/** Po misji: licznik i powolny rozwój (co 3 misje +1 do losowego atrybutu, maks. 20). */
export function poMisjiSkauta(s: StanGry, sk: SkautSieci): void {
  sk.misje = (sk.misje ?? 0) + 1;
  if (sk.misje % 3 === 0) { const r = rngP(s, "rozwojSkauta", sk.id, sk.misje); const a = wybierzR(r, ["oko", "nos", "kontakty"] as const); sk[a] = Math.min(20, sk[a] + 1); }
}
