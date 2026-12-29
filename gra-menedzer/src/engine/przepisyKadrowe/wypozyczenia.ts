// Wypożyczenia: limity FIFA (także międzynarodowe), gwarancja minut, odwołanie, raporty z gry wypożyczonego
// (#22 i #29 audytu propozycji 9.12).
//
// Źródła (tylko w kodzie, odczyt 9.12.2026):
// • FIFA RSTP art. 10 (wersja od 1.07.2024; komunikat FIFA „FIFA to introduce new loan regulations”, noty objaśniające
//   FIFA do przepisów o wypożyczeniach): w dowolnym momencie najwyżej 6 zawodników wypożyczonych DO klubu i 6 OD klubu
//   (okres przejściowy 8 → 7 → 6), z jednym klubem najwyżej 3 w każdą stronę; z limitu wyłączeni zawodnicy do 21 lat
//   będący wychowankami klubu (club-trained; warunek łączny wg ECA — zwolnionyZagr); umowa na piśmie; minimalny czas — do następnego okresu rejestracyjnego,
//   maksymalny — 1 rok; podwypożyczenie (sub-loan) zakazane. Limity dotyczą wypożyczeń MIĘDZYNARODOWYCH,
//   federacje miały je wprowadzić także krajowo.
// • PZPN, Uchwała III/42 z 31.03.2025 (zmiana VIII/124, od 1.07.2025) — limity krajowe; odczytano tylko fragment
//   (oddzielne liczenie dla sekcji, pułapy 8 i 4 dla zawodników amatorów). NIEPOTWIERDZONE W CAŁOŚCI → wariant ostrożny:
//   zawodowcy jak FIFA (6/6, 3 z jednym klubem), amatorzy 8/8 i 4 (tak już liczy rynekTransferowy/przepisy.ts).
// • FIFA RSTP art. 19 — zawodnicy niepełnoletni: transfer międzynarodowy co do zasady od 18 lat (wyjątki osobno, moduł
//   przepisyPzpn/maloletni.ts). Oferty z zagranicy dotyczą wyłącznie pełnoletnich.
// • Wcześniejszy powrót wypożyczonego: rejestracja tylko w okresie rejestracyjnym (okno); klauzula odwołania w umowie
//   (np. zimą) — praktyka kontraktowa; bez klauzuli klub wypożyczający żąda rekompensaty (MODEL kwoty).
// • Gwarancja minut / „klauzula gry” i premie za występy — praktyka umów wypożyczenia (MODEL kwot).
// • Wypożyczenia Z ZAGRANICY dla klubów AI (FIFA RSTP art. 10, od 1.07.2022 — limity jak wyżej, czas trwania od jednego
//   okresu rejestracyjnego do 1 roku, zakaz podwypożyczenia): kluby Ekstraklasy i I ligi w oknie biorą zawodnika z klubu
//   zagranicznego tym samym kodem co klub gracza (warunkiZagr → wykonajWypZagr); umowa do końca sezonu — z okna letniego
//   ok. 11 mies., z zimowego ok. 5–6 mies. (oba w przedziale RSTP); po sezonie zawodnik wraca za granicę albo klub korzysta
//   z opcji wykupu (koniecWypozyczenZZagr). Częstość, progi decyzji klubu AI i wykupu — MODEL (stałe niżej).
import type { Klub, Pozycja, StanGry, Zawodnik } from "../types";
import { stanPK, stanPKJesli, rng, wariant, h01, type UmowaWypozyczenia, type OfertaZagr } from "./stan";
import type { Rng } from "../generatorWydarzen/los";
import { oknoSzczebla } from "../generatorRynku/okna";
import { blokadaZgloszenia, wolneMiejsca } from "../kadryLimity/zgloszenie";
import { wolnoRejestrowac } from "../nadzorFinansowy";
import { dataGry, nrDnia } from "../extranet";
import { statySezonu, LZ } from "../statystykiLigowe/odczyt";
import { imieINazwisko, dopKlubu } from "../odmiana";
import { odm, zl } from "../losuj";
import { dodajWiadomosc } from "../skrzynka";
import { stanOkna, limitFIFA, LIMIT_FIFA_JEDEN_KLUB, zwolnionyZLimitu } from "../rynekTransferowy/przepisy";
import { nowyZawodnik, pensjaDla, kontraktTyp, przejscieDoKlubu, nadajNumerNowemu } from "../swiat";
import { zapiszTransfer } from "../rejestrTransferow";
import { losujNarodowosc } from "../../data/narodowosci";
import { bezImiennika } from "../osobyGenerowane/realne";
import { kandydatUefa, nadajTozsamoscUefa, oznaczOdejscieUefa, etykietaUefa } from "../klubyUefa/rynek";
import { rng as rngR } from "../generatorWydarzen/los";
import { czyUE, limitSpozaUE, ileSpozaUE } from "../mecz";

const dzis = (s: StanGry) => nrDnia(dataGry(s));
const ZAGR = "zagr:";
export const jestZagr = (wl: string) => wl.startsWith(ZAGR);
const r100 = (n: number) => Math.round(n / 100) * 100;

// ——— Limity FIFA z wypożyczeniami międzynarodowymi ———
/** FIFA RSTP art. 10 (wyjątek od limitów 6/6 i 3): zawodnik do 21 lat, który jest wychowankiem klubu wypożyczającego
 *  (club-trained: 3 pełne sezony / 36 mies. w klubie w wieku 15–21 — noty objaśniające FIFA). Warunek łączny wg ECA
 *  „A snapshot to the new FIFA loan rules” — tak samo jak zwolnionyZLimitu117 (rynekTransferowy/przepisy.ts) dla ruchów
 *  międzynarodowych. Wychowanek klubu zagranicznego: z.wychowanek = nazwa tego klubu. */
export const zwolnionyZagr = (z: Pick<Zawodnik, "wiek" | "wychowanek">, klubZagr: string) => z.wiek <= 21 && !!z.wychowanek && z.wychowanek === klubZagr;
/** Wypożyczenia międzynarodowe DO klubu (zawodnicy z zagranicy), liczone do limitu FIFA (bez zwolnionych — zwolnionyZagr). */
export function zagrDoKlubu(s: StanGry, klubId: string, tylkoKlub?: string): number {
  const st = stanPKJesli(s); if (!st) return 0;
  return st.umowy.filter((u) => !u.koniec && u.zagr && u.pl === klubId && (!tylkoKlub || u.wl === tylkoKlub)
    && !(s.zawodnicy[u.z] && zwolnionyZagr(s.zawodnicy[u.z], u.wl.slice(ZAGR.length)))).length;
}
export interface LimitFIFA { doMnie: number; odeMnie: number; limit: number; zagr: number }
/** Pełny licznik limitu (krajowe zawodowe + międzynarodowe). */
export function licznikFIFA(s: StanGry, klubId = s.mojKlub): LimitFIFA {
  let doMnie = 0, odeMnie = 0;
  for (const x of Object.values(s.zawodnicy)) {
    if (!x.macierzysty || x.kontraktTyp === "amator" || zwolnionyZLimitu(s, x, x.macierzysty)) continue;
    if (x.klubId === klubId) doMnie++;
    if (x.macierzysty === klubId && x.klubId !== klubId) odeMnie++;
  }
  const zagr = zagrDoKlubu(s, klubId);
  return { doMnie: doMnie + zagr, odeMnie, limit: limitFIFA(s.sezon), zagr };
}
/** Czy klub `klubId` (gracza albo AI — ten sam przepis) może przyjąć zawodnika z zagranicy na wypożyczenie (null = OK). */
export function blokadaZagr(s: StanGry, z: Pick<Zawodnik, "wiek" | "wychowanek">, klubZagr: string, klubId = s.mojKlub): string | null {
  if (z.wiek < 18) return "Zawodnik niepełnoletni — przepisy FIFA co do zasady nie pozwalają na taki ruch międzynarodowy.";
  if (zwolnionyZagr(z, klubZagr)) return null; // wychowanek klubu wypożyczającego do 21 lat — poza limitem
  const l = licznikFIFA(s, klubId);
  if (l.doMnie >= l.limit) return `Limit FIFA: masz już ${l.limit} wypożyczonych zawodników liczonych do limitu (krajowo i z zagranicy; poza limitem tylko wychowankowie klubu wypożyczającego do 21 lat).`;
  if (zagrDoKlubu(s, klubId, `${ZAGR}${klubZagr}`) >= LIMIT_FIFA_JEDEN_KLUB) return `Limit FIFA: z jednym klubem najwyżej ${LIMIT_FIFA_JEDEN_KLUB} wypożyczenia w jedną stronę.`;
  return null;
}

// ——— Umowy (rejestr) ———
const aktywna = (s: StanGry, u: UmowaWypozyczenia) => {
  const z = s.zawodnicy[u.z]; if (!z || u.koniec) return false;
  return u.zagr ? z.klubId === u.pl : z.klubId === u.pl && z.macierzysty === u.wl;
};
export function umowaZawodnika(s: StanGry, zId: string): UmowaWypozyczenia | undefined {
  return stanPKJesli(s)?.umowy.find((u) => u.z === zId && aktywna(s, u));
}
/** Czy zawodnik jest u Ciebie na wypożyczeniu z klubu zagranicznego (nie można go sprzedać ani dalej wypożyczyć). */
export const wypozyczonyZZagr = (s: StanGry, zId: string) => !!stanPKJesli(s)?.umowy.some((u) => u.z === zId && u.zagr && !u.koniec);

export interface DodatkiUmowy { minMinut?: number; karaMin?: number; premiaGra?: number; odwolanieZima?: boolean; bezMacierz?: boolean }

// ——— P79: zakaz gry przeciw klubowi macierzystemu ———
// Przepisy PZPN (uchwała o statusie zawodników) ani RSTP FIFA nie zakazują wypożyczonemu gry przeciw klubowi
// macierzystemu — nie znaleziono takiego przepisu (luka do potwierdzenia); w Polsce to klauzula UMOWY wypożyczenia.
// Dlatego: opcja umowy (UmowaWypozyczenia.bezMacierz), a gdy umowa jej nie określa (wypożyczenia AI ↔ AI, stare zapisy) —
// MODEL częstości: stały los z (zawodnik, klub macierzysty), bez zużycia generatora losowego.
/** MODEL: odsetek krajowych umów wypożyczenia z klauzulą zakazu gry przeciw klubowi macierzystemu. */
export const CZESTOSC_KLAUZULI_MACIERZYSTEGO = 0.8;
export function maKlauzuleMacierzystego(s: StanGry, z: Zawodnik): boolean {
  if (!z.macierzysty || !z.klubId || z.macierzysty === z.klubId) return false;
  const u = umowaZawodnika(s, z.id);
  if (u?.zagr) return false; // wypożyczony z zagranicy — klub macierzysty nie gra w lidze krajowej
  return u?.bezMacierz ?? h01(`macierz|${z.id}|${z.macierzysty}`) < CZESTOSC_KLAUZULI_MACIERZYSTEGO;
}
/** Wypożyczeni do `klubId` z klauzulą, których klubem macierzystym jest `rywalId`. */
export function zakazaniPrzeciwRywalowi(s: StanGry, klubId: string, rywalId: string | undefined): string[] {
  const k = s.kluby[klubId]; if (!k || !rywalId) return [];
  return k.zawodnicy.filter((id) => { const z = s.zawodnicy[id]; return !!z && z.macierzysty === rywalId && maKlauzuleMacierzystego(s, z); });
}
/** Dobór składu klubu AI z wyłączeniem wypożyczonych od rywala (klauzula umowy) — chwilowo jako niedostępni, potem przywraca. */
export function bezWypozyczonychOdRywala<T>(s: StanGry, klubId: string, rywalId: string | undefined, f: () => T): T {
  const ids = zakazaniPrzeciwRywalowi(s, klubId, rywalId).filter((id) => !s.niedostepni[id]);
  if (!ids.length) return f();
  for (const id of ids) s.niedostepni[id] = "wypożyczony — umowa zakazuje gry przeciw klubowi macierzystemu";
  try { return f(); } finally { for (const id of ids) delete s.niedostepni[id]; }
}
/** Cały mecz (skład, ławka, zmiany) z wyłączeniem wypożyczonych od rywala po obu stronach. */
export const bezWypozyczonychWMeczu = <T>(s: StanGry, dom: string, gosc: string, f: () => T): T =>
  bezWypozyczonychOdRywala(s, dom, gosc, () => bezWypozyczonychOdRywala(s, gosc, dom, f));
/** Hak: po wykonaniu wypożyczenia (rynekTransferowy/operacje) — zapis gwarancji minut i klauzuli odwołania. */
export function zarejestrujWypozyczenie(s: StanGry, zId: string, wl: string, pl: string, d: DodatkiUmowy = {}): UmowaWypozyczenia | undefined {
  const z = s.zawodnicy[zId]; if (!z) return undefined;
  const st = stanPK(s);
  st.umowy = st.umowy.filter((u) => !(u.z === zId && !u.koniec));
  const u: UmowaWypozyczenia = { z: zId, wl, pl, sezon: s.sezon, start: dzis(s), minuty: 0, mecze0: z.mecze, meczeOst: z.mecze, ovr0: Math.round(z.umiej), raporty: 0, ...d };
  st.umowy.push(u);
  return u;
}

/** Szacunek minut ligowych wypożyczonego: statystyki ligi gracza (gdy liczone), inaczej mecze × typowy czas gry. */
function minutyTeraz(s: StanGry, u: UmowaWypozyczenia, z: Zawodnik): number {
  const zSt = z.stL && z.stL.s === s.sezon && z.stL.k === u.pl ? statySezonu(s, z, true).wg.L?.[LZ.min] : undefined;
  if (zSt != null && zSt > 0) return zSt;
  if (z.mecze < u.meczeOst) u.meczeOst = z.mecze; // nowy sezon — licznik meczów wyzerowany
  const d = z.mecze - u.meczeOst; u.meczeOst = z.mecze;
  if (d <= 0) return u.minuty;
  const k = s.kluby[u.pl]; const kadra = k ? k.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean) : [];
  const sr = kadra.length ? kadra.reduce((a, x) => a + x.umiej, 0) / kadra.length : z.umiej;
  const naMecz = Math.max(25, Math.min(88, 62 + (z.umiej - sr) * 3 + (h01(`min|${z.id}|${s.sezon}`) - 0.5) * 16));
  return u.minuty + Math.round(d * naMecz);
}

// ——— Raporty z gry wypożyczonego ———
const RAP_WSTEP = [
  "📋 Raport z wypożyczenia — {n} ({k}).", "📋 Miesięczny raport skauta: {n} w {k}.", "📋 Byliśmy na meczu {k} — notatka o {d}.",
  "📋 Wieści z wypożyczenia: {n}.", "📋 Koordynator wypożyczeń przesłał raport o {d}.", "📋 Kontrola wypożyczenia — {n}, {k}.",
  "📋 Telefon od trenera {k} w sprawie {d}.", "📋 Raport z obserwacji: {n} (wypożyczony do {k}).",
];
const RAP_DOBRZE = [
  "Gra regularnie i to widać — pewniejszy w decyzjach.", "Trener {k} chwali go za pracę bez piłki.", "Złapał rytm meczowy, jest ważnym ogniwem.",
  "Na treningach zostaje dłużej, w meczach odważny.", "Wypożyczenie spełnia cel: minuty i odpowiedzialność.", "Kibice {k} już go polubili.",
];
const RAP_SREDNIO = [
  "Gra w kratkę — raz w składzie, raz na ławce.", "Walczy o miejsce, ale konkurencja na jego pozycji jest spora.", "Ma przebłyski, brakuje regularności.",
  "Trener {k} widzi go raczej jako zmiennika.", "Potrzebuje jeszcze kilku tygodni, żeby się przebić.", "Minuty są, ale mniej, niż zakładaliśmy.",
];
const RAP_ZLE = [
  "Siedzi na ławce — wypożyczenie na razie nic mu nie daje.", "Prawie nie gra; warto zapytać {k} o plan na niego.", "Wypadł ze składu i traci pewność siebie.",
  "Trener {k} na niego nie stawia — rozważ rozmowę albo odwołanie w oknie.", "Za mało minut, forma ucieka.", "Brak gry — chłopak dzwoni do nas sfrustrowany.",
];
function tekstRaportu(s: StanGry, u: UmowaWypozyczenia, z: Zawodnik): string {
  const k = s.kluby[u.pl]; const kn = k?.nazwa ?? "klubie";
  const r = rng(`rap|${u.z}|${u.raporty}|${s.sezon}`);
  const zast = (t: string) => t.replace(/\{n\}/g, imieINazwisko(z)).replace(/\{d\}/g, imieINazwisko(z)).replace(/\{k\}/g, kn);
  const mecze = Math.max(0, z.mecze - u.mecze0 + (z.mecze < u.mecze0 ? u.mecze0 : 0));
  const dni = Math.max(1, dzis(s) - u.start);
  const tempo = u.minuty / Math.max(1, dni / 7); // minuty na tydzień
  const pula = tempo >= 60 ? RAP_DOBRZE : tempo >= 25 ? RAP_SREDNIO : RAP_ZLE;
  const dOvr = Math.round(z.umiej) - u.ovr0;
  const oc = z.ocenaMeczu ? ` Ostatnia ocena: ${z.ocenaMeczu.toFixed(1)}.` : "";
  const zdr = z.kontuzja > 0 ? " Obecnie leczy uraz." : "";
  const gw = u.minMinut ? ` Gwarancja: ${u.minuty}/${u.minMinut} min.` : "";
  return `${zast(wariant(s, "rapW", RAP_WSTEP, r))} ${mecze} mecz${mecze === 1 ? "" : mecze % 10 >= 2 && mecze % 10 <= 4 && (mecze % 100 < 10 || mecze % 100 >= 20) ? "e" : "ów"}, ok. ${u.minuty} min, ${odm(z.gole, "gol", "gole", "goli")} w sezonie.${oc}${zdr} OVR ${dOvr > 0 ? `+${dOvr}` : dOvr < 0 ? dOvr : "bez zmian"} od startu.${gw} ${zast(wariant(s, `rap${pula === RAP_DOBRZE ? "D" : pula === RAP_SREDNIO ? "S" : "Z"}`, pula, r))}`;
}

// ——— Rozliczenie ———
function rozlicz(s: StanGry, u: UmowaWypozyczenia, przyczyna: "koniec" | "odwolanie" | "oddanie" | "inne"): void {
  if (u.koniec) return; u.koniec = przyczyna;
  const z = s.zawodnicy[u.z]; const n = z ? imieINazwisko(z) : "zawodnik";
  const wl = s.kluby[u.wl], pl = s.kluby[u.pl];
  const nWl = u.zagr?.klub ?? wl?.nazwa ?? "klub macierzysty";
  if (u.minMinut && u.karaMin && przyczyna !== "odwolanie") {
    const brak = Math.max(0, u.minMinut - u.minuty);
    const kara = przyczyna === "oddanie" ? Math.ceil(u.minMinut / 90) * u.karaMin * 0.5 : Math.ceil(brak / 90) * u.karaMin;
    if (kara > 0 && pl) {
      pl.kasa -= kara; if (wl) wl.kasa += kara;
      if (u.pl === s.mojKlub) dodajWiadomosc(s, `📄 Gwarancja minut: ${n} rozegrał ok. ${u.minuty} z ${u.minMinut} min — płacisz ${dopKlubu(nWl)} ${zl(kara)}.`, true);
      else if (u.wl === s.mojKlub) dodajWiadomosc(s, `📄 Gwarancja minut: ${n} zagrał w ${pl.nazwa} ok. ${u.minuty} z ${u.minMinut} min — dostajesz ${zl(kara)} rekompensaty.`, true);
    } else if (u.wl === s.mojKlub || u.pl === s.mojKlub) dodajWiadomosc(s, `📄 Gwarancja minut dla ${n} spełniona (${u.minuty}/${u.minMinut} min).`);
  }
  if (u.premiaGra && u.mecze0 >= 0 && z && pl) {
    const m = Math.max(0, z.mecze - u.mecze0); const p = m * u.premiaGra;
    if (p > 0) { pl.kasa -= p; if (wl) wl.kasa += p; }
  }
}

/** Hak w zakonczWypozyczenieTeraz: wcześniejszy powrót tylko w oknie; bez klauzuli — rekompensata (zwraca blokadę albo null). */
export function warunkiPrzerwania(s: StanGry, z: Zawodnik, odwolanie: boolean): { blokada: string | null; koszt: number; opis: string } {
  const ok = stanOkna(s);
  if (!ok.otwarte) return { blokada: `Wcześniejszy powrót z wypożyczenia zarejestrujesz dopiero w oknie transferowym${ok.nastepne ? ` (od ${ok.nastepne.od.getDate()}.${String(ok.nastepne.od.getMonth() + 1).padStart(2, "0")})` : ""}.`, koszt: 0, opis: "" };
  const u = umowaZawodnika(s, z.id);
  if (u?.zagr) return { blokada: "Zawodnik z zagranicy — o skróceniu decyduje klub-właściciel; wraca po sezonie.", koszt: 0, opis: "" };
  if (!odwolanie) return { blokada: null, koszt: 0, opis: "" };
  if (u?.odwolanieZima && ok.nazwa === "zimowe") return { blokada: null, koszt: 0, opis: "klauzula odwołania" };
  const koszt = r100(Math.max(1000, z.pensja * 4));
  return { blokada: null, koszt, opis: `rekompensata dla klubu wypożyczającego ${zl(koszt)}` };
}
/** Wykonanie po udanym przerwaniu (hak). */
export function poPrzerwaniu(s: StanGry, zId: string, odwolanie: boolean, koszt: number): void {
  const st = stanPKJesli(s); const u = st?.umowy.find((x) => x.z === zId && !x.koniec);
  if (koszt > 0) {
    const m = s.kluby[s.mojKlub]; m.kasa -= koszt; const pl = u ? s.kluby[u.pl] : undefined; if (pl) pl.kasa += koszt;
    dodajWiadomosc(s, `💸 Odwołanie ${s.zawodnicy[zId] ? imieINazwisko(s.zawodnicy[zId]) : "zawodnika"} bez klauzuli — rekompensata ${zl(koszt)}${pl ? ` dla ${dopKlubu(pl.nazwa)}` : ""}.`);
  }
  if (u) rozlicz(s, u, odwolanie ? "odwolanie" : "oddanie");
}

// ——— Oferty z zagranicy (wypożyczenie DO Ciebie) ———
const KRAJE_OFERT: [string][] = [
  ["Czechy"], ["Słowacja"], ["Węgry"], ["Litwa"], ["Łotwa"], ["Słowenia"], ["Chorwacja"], ["Serbia"], ["Ukraina"], ["Rumunia"],
  ["Bułgaria"], ["Austria"], ["Niemcy"], ["Dania"], ["Szwecja"], ["Norwegia"], ["Gruzja"], ["Białoruś"], ["Bośnia i Hercegowina"], ["Portugalia"],
];
const MIASTA = ["Akademia", "Sporting", "Union", "Dynamo", "Spartak", "Viktoria", "Slavia", "Lokomotiv", "Rapid", "Olimpia", "Atletic", "Real", "Zenit", "Torpedo"];
const DOPISKI = ["II", "B", "Juniors", "City", "United", "FK", "SK", "NK", "AFC", "FC"];

/** Bank zawodników-kandydatów oferty (trzymani poza klubami do decyzji; usuwani przy odrzuceniu/wygaśnięciu). */
function kandydatOferty(s: StanGry, poziom: number, r: ReturnType<typeof rngR>): { z: Zawodnik; klub: string; kraj: string; real?: string } {
  const poz = r.wybierz(["BR", "OBR", "OBR", "POM", "POM", "POM", "NAP", "NAP"] as Pozycja[]);
  const z = nowyZawodnik(s, poziom, poz, { wiek: r.int(19, 27) });
  const real = poziom <= 3 && r.szansa(0.5) ? kandydatUefa(s, poziom, poz, r) : undefined;
  if (real) { nadajTozsamoscUefa(s, z, real); return { z, klub: real.klub, kraj: real.kraj, real: real.osoba }; }
  const [kraj] = r.wybierz(KRAJE_OFERT);
  let n = losujNarodowosc((a, b) => a + r.f() * (b - a));
  for (let i = 0; i < 6 && n.kraj !== kraj; i++) n = losujNarodowosc((a, b) => a + r.f() * (b - a));
  z.kraj = n.kraj === kraj || r.szansa(0.3) ? n.kraj : kraj;
  if (n.imiona.length && n.nazwiska.length) {
    z.imie = r.wybierz(n.imiona); z.nazwisko = r.wybierz(n.nazwiska);
    Object.assign(z, bezImiennika(z.imie, z.nazwisko, () => r.wybierz(n.imiona), () => r.wybierz(n.nazwiska)));
  }
  const klub = `${r.wybierz(MIASTA)} ${r.wybierz(DOPISKI)}`; // nazwa fikcyjna (klub generowany)
  z.kariera = [{ klub: `${klub} (${kraj})`, od: s.sezon - r.int(1, 3), do: s.sezon, mecze: r.int(6, 50), gole: poz === "NAP" ? r.int(2, 15) : r.int(0, 4) }];
  return { z, klub, kraj };
}

/** Warunki wypożyczenia proponowane przez klub zagraniczny (MODEL kwot) — te same dla klubu gracza i klubów AI. */
type WarunkiZagr = Pick<OfertaZagr, "proc" | "oplata" | "minMinut" | "karaMin" | "wykup">;
function warunkiZagr(s: StanGry, z: Zawodnik, poziom: number, r: Rng): WarunkiZagr {
  const proc = r.wybierz([0, 25, 50, 50, 75, 100]);
  const oplata = z.wiek <= 21 ? 0 : r100(pensjaDla(z.umiej, poziom, s) * r.int(2, 8));
  const minMinut = r.wybierz([900, 1200, 1350, 1500, 1800]);
  const karaMin = r100(Math.max(500, pensjaDla(z.umiej, poziom, s) * r.f() * 2));
  const wykup = r.szansa(0.45) ? r100(Math.max(20000, z.umiej * z.umiej * (5 - Math.min(4, poziom)) * 12)) : undefined;
  return { proc, oplata, minMinut, karaMin, ...(wykup ? { wykup } : {}) };
}
/** Nowa oferta dla klubu gracza (kandydat + warunki) — z dnia (ofertyZagrDnia) albo na zapytanie gracza (szukajWypozyczeniaZagr). */
function utworzOferteZagr(s: StanGry, m: Klub, d: number, r: Rng): OfertaZagr {
  const st = stanPK(s);
  const k = kandydatOferty(s, m.poziom, r);
  // zawodnik jest w s.zawodnicy (nowyZawodnik wpisał go do świata), bez klubu — do decyzji
  k.z.klubId = null;
  const o: OfertaZagr = { id: `oz${(st.n = (st.n ?? 0) + 1)}`, z: k.z.id, klub: k.klub, kraj: k.kraj, dzien: d, waznaDo: d + 5, ...warunkiZagr(s, k.z, m.poziom, r), st: "czeka" };
  if (k.real) o.real = k.real;
  st.oferty.push(o);
  return o;
}
function wiadomoscOferty(s: StanGry, o: OfertaZagr): void {
  const z = s.zawodnicy[o.z]; if (!z) return;
  const ue = czyUE(z) ? "" : " Uwaga: obywatel spoza UE — sprawdź limit na boisku.";
  dodajWiadomosc(s, `🌍 ${etykietaUefa(o)} proponuje wypożyczenie: ${imieINazwisko(z)} (${z.poz}, ${z.wiek} l., OVR ${Math.round(z.umiej)}). Warunki: płacisz ${o.proc}% pensji, opłata ${o.oplata ? zl(o.oplata) : "brak"}, gwarancja ${o.minMinut} min${o.wykup ? `, opcja wykupu ${zl(o.wykup)}` : ""}. Odpowiedź w 5 dni (Transfery).${ue}`, true);
}

/** Raz na kilka dni w otwartym oknie: klub zagraniczny proponuje wypożyczenie zawodnika (ogrania się u Ciebie).
 *  W karierze zawodnika klubem postaci kieruje trener AI — ten klub bierze zawodników z zagranicy jak każdy klub AI
 *  (wypozyczenieZZagrAI), oferty do decyzji gracza nie powstają. */
function ofertyZagrDnia(s: StanGry, d: number): void {
  const st = stanPK(s); const m = s.kluby[s.mojKlub]; if (!m) return;
  for (const o of st.oferty) if (o.st === "czeka" && d > o.waznaDo) { o.st = "wygasla"; usunKandydata(s, o); }
  st.oferty = st.oferty.filter((o) => o.st === "czeka" || d - o.dzien < 40);
  if (s.karieraZawodnika || s.koniecSezonu) return; // po ostatniej kolejce umowa skończyłaby się z przełomem sezonu
  const ok = stanOkna(s); if (!ok.otwarte || m.poziom > 4) return; // III liga i wyżej: kluby zagraniczne patrzą na szczebel centralny
  if (st.oferty.some((o) => o.st === "czeka")) return;
  const r = rngR(`pk-zagr|${s.sezon}|${d}`);
  if (!r.szansa(m.poziom <= 2 ? 0.12 : 0.06)) return;
  wiadomoscOferty(s, utworzOferteZagr(s, m, d, r));
}

/** MODEL: szansa, że na zapytanie gracza (agenci, kontakty skautów) klub zagraniczny odpowie ofertą; zapytanie raz na 7 dni. */
export const SZANSA_ODPOWIEDZI_ZAGR = 0.6, ODSTEP_ZAPYTAN_ZAGR = 7;
/** Gracz sam szuka wypożyczenia z zagranicy (przycisk w panelu wypożyczeń): w oknie, III liga i wyżej, bez czekającej oferty.
 *  Oferta powstaje tym samym generatorem co oferty z dnia i jest przyjmowana tą samą ścieżką (przyjmijOferteZagr). */
export function szukajWypozyczeniaZagr(s: StanGry): string {
  const st = stanPK(s); const m = s.kluby[s.mojKlub]; const d = dzis(s);
  if (!m || s.karieraZawodnika) return "W karierze zawodnika o wypożyczeniach decyduje klub.";
  if (!stanOkna(s).otwarte) return "Okno transferowe jest zamknięte.";
  if (s.koniecSezonu) return "Kluby zagraniczne wypożyczają na nowy sezon — zapytaj po jego starcie.";
  if (m.poziom > 4) return "Kluby zagraniczne wypożyczają zawodników na szczebel centralny (III liga i wyżej).";
  if (st.oferty.some((o) => o.st === "czeka")) return "Masz już ofertę z zagranicy do rozpatrzenia.";
  if (st.szukZagr != null && d - st.szukZagr < ODSTEP_ZAPYTAN_ZAGR) return `Zapytania wysłane — kolejne za ${ODSTEP_ZAPYTAN_ZAGR - (d - st.szukZagr)} dni.`;
  st.szukZagr = d;
  const r = rngR(`pk-zagr-szuk|${s.sezon}|${d}`);
  if (!r.szansa(SZANSA_ODPOWIEDZI_ZAGR)) return "Agenci i skauci rozesłali zapytania — na razie żaden klub zagraniczny nie ma kogo wypożyczyć.";
  const o = utworzOferteZagr(s, m, d, r); wiadomoscOferty(s, o);
  return `Odpowiedź z zagranicy: ${etykietaUefa(o)} proponuje wypożyczenie — szczegóły poniżej.`;
}
function usunKandydata(s: StanGry, o: OfertaZagr): void {
  const z = s.zawodnicy[o.z]; if (z && !z.klubId) delete s.zawodnicy[o.z];
}
export const ofertyZagr = (s: StanGry): OfertaZagr[] => (stanPKJesli(s)?.oferty ?? []).filter((o) => o.st === "czeka" && s.zawodnicy[o.z]);

export function przyjmijOferteZagr(s: StanGry, id: string): string | null {
  const st = stanPK(s); const o = st.oferty.find((x) => x.id === id && x.st === "czeka"); if (!o) return "Oferta nieaktualna.";
  const z = s.zawodnicy[o.z]; const m = s.kluby[s.mojKlub]; if (!z) return "Oferta nieaktualna.";
  if (!stanOkna(s).otwarte) return "Okno transferowe jest zamknięte — rejestracja niemożliwa.";
  if (s.koniecSezonu) return "Wypożyczenie zarejestrujesz po starcie nowego sezonu (umowa do końca sezonu skończyłaby się od razu).";
  const bl = blokadaZagr(s, z, o.klub) ?? blokadaZgloszenia(s, m.id, z); if (bl) return bl; // limity FIFA + kadra / lista A / 8 Polaków (kadryLimity) — jak dla klubów AI
  if (m.kasa < o.oplata) return `Brakuje na opłatę (${zl(o.oplata)}).`;
  wykonajWypZagr(s, m, z, o);
  o.st = "przyjeta";
  const lim = limitSpozaUE(m.poziom);
  dodajWiadomosc(s, `🌍 ${imieINazwisko(z)} wypożyczony z ${etykietaUefa(o)} do końca sezonu. Certyfikat transferowy (ITC) przyszedł przez system FIFA, karta w Extranecie aktywna. Gwarancja ${o.minMinut} min ligowych (kara ${zl(o.karaMin)} za każde brakujące 90 min).${!czyUE(z) && lim < 99 ? ` Pamiętaj o limicie spoza UE (${lim} na boisku).` : ""}`, true);
  return null;
}
/** Wykonanie wypożyczenia z zagranicy do klubu `k` (gracza albo AI — jeden kod): opłata, pensja wg udziału, rejestracja
 *  (ITC przez system FIFA — w grze: rejestr transferów), umowa w rejestrze wypożyczeń z gwarancją minut i opcją wykupu. */
function wykonajWypZagr(s: StanGry, k: Klub, z: Zawodnik, o: { klub: string; kraj: string; real?: string } & WarunkiZagr): UmowaWypozyczenia | undefined {
  k.kasa -= o.oplata;
  z.klubId = k.id; k.zawodnicy.push(z.id); s.wolni = s.wolni.filter((x) => x !== z.id);
  const pelna = pensjaDla(z.umiej, k.poziom, s);
  z.pensjaPelna = pelna; z.pensja = Math.round((pelna * o.proc) / 100 / 10) * 10;
  z.kontraktTyp = kontraktTyp(k.poziom); z.kontraktDo = s.sezon + 1; // umowę ma z klubem zagranicznym; wraca po sezonie
  przejscieDoKlubu(s, z, k.nazwa); nadajNumerNowemu(s, k, z);
  zapiszTransfer(s, z, etykietaUefa(o), k.nazwa, "wypozyczenie", o.oplata || undefined);
  if (o.real) oznaczOdejscieUefa(s, o.real);
  const u = zarejestrujWypozyczenie(s, z.id, `${ZAGR}${o.klub}`, k.id, { minMinut: o.minMinut, karaMin: o.karaMin });
  if (u) { u.zagr = { klub: o.klub, kraj: o.kraj }; if (o.wykup) u.wykup = o.wykup; }
  return u;
}
export function odrzucOferteZagr(s: StanGry, id: string): void {
  const st = stanPK(s); const o = st.oferty.find((x) => x.id === id && x.st === "czeka"); if (!o) return;
  o.st = "odrzucona"; usunKandydata(s, o);
}
/** Wykup zawodnika wypożyczonego z zagranicy (opcja w umowie) — klub gracza (przycisk, w oknie) i klub AI (koniec umowy,
 *  rejestracja w letnim oknie: `zKoncemUmowy`). */
export function wykupZZagr(s: StanGry, zId: string, zKoncemUmowy = false): string | null {
  const u = umowaZawodnika(s, zId);
  if (!u?.zagr || !u.wykup) return "Brak opcji wykupu.";
  if (!zKoncemUmowy && !stanOkna(s).otwarte) return "Wykup zarejestrujesz w oknie transferowym.";
  const m = s.kluby[u.pl]; if (!m) return "Brak klubu.";
  if (m.kasa < u.wykup) return `Brakuje ${zl(u.wykup - m.kasa)}.`;
  const z = s.zawodnicy[zId]; m.kasa -= u.wykup;
  rozlicz(s, u, "inne"); u.koniec = "wykup";
  z.pensja = z.pensjaPelna ?? z.pensja; z.pensjaPelna = undefined; z.kontraktDo = s.sezon + 2;
  zapiszTransfer(s, z, etykietaUefa(u.zagr), m.nazwa, "kupno", u.wykup);
  if (m.id === s.mojKlub) dodajWiadomosc(s, `✅ ${s.karieraZawodnika ? `${m.nazwa} wykupuje` : "Wykupiłeś"} ${imieINazwisko(z)} z ${etykietaUefa(u.zagr)} za ${zl(u.wykup)} — umowa do ${s.sezon + 2}.`, true);
  return null;
}
function powrotZaGranice(s: StanGry, u: UmowaWypozyczenia, z: Zawodnik): void {
  const k = s.kluby[u.pl];
  if (k) k.zawodnicy = k.zawodnicy.filter((x) => x !== z.id);
  if (u.pl === s.mojKlub) s.taktyka.sklad = s.taktyka.sklad.filter((x) => x !== z.id);
  if (s.kapitan === z.id) s.kapitan = null;
  if (u.zagr) zapiszTransfer(s, z, k?.nazwa, etykietaUefa(u.zagr), "powrot");
  if (u.pl === s.mojKlub) dodajWiadomosc(s, `✈ ${imieINazwisko(z)} wraca z wypożyczenia do ${u.zagr ? etykietaUefa(u.zagr) : "klubu macierzystego"}.`);
  delete s.zawodnicy[z.id];
}

// ——— Kluby AI: wypożyczenia Z zagranicy (ten sam generator kandydata, warunki, limity i wykonanie co dla klubu gracza) ———
/** MODEL: dzienna szansa w oknie szczebla centralnego, że któryś klub AI Ekstraklasy / I ligi weźmie zawodnika z zagranicy. */
export const SZANSA_WYP_ZAGR_AI = 0.35;
/** MODEL: waga klubu przy losowaniu (Ekstraklasa częściej niż I liga). */
export const WAGA_WYP_ZAGR_AI: Record<number, number> = { 1: 2, 2: 1 };
/** MODEL: klub AI bierze zawodnika, gdy nie jest słabszy od średniej kadry o więcej niż tyle punktów OVR. */
export const PROG_JAKOSCI_ZAGR_AI = 1;
/** MODEL: limit spoza UE jest limitem na boisku (mecz.limitSpozaUE) — klub AI nie bierze kolejnego, gdy w kadrze ma już
 *  o tyle więcej zawodników spoza UE niż może wystawić naraz. */
export const ZAPAS_SPOZA_UE_AI = 2;
/** MODEL: klub AI korzysta z opcji wykupu, gdy zawodnik ma najwyżej tyle lat, nie jest słabszy od średniej kadry,
 *  a kwota wykupu to najwyżej taka część kasy klubu. */
export const WYKUP_ZAGR_AI = { maxWiek: 29, czescKasy: 0.5 };

const kluboweAI = (s: StanGry, k: Klub) => (k.id !== s.mojKlub || !!s.karieraZawodnika) && !k.rezerwaDla && !k.pozaLiga && !k.pozaPiramida && !k.wycofany;
const sredniaKadry = (s: StanGry, k: Klub, bez?: string) => {
  const kadra = k.zawodnicy.filter((id) => id !== bez).map((id) => s.zawodnicy[id]).filter(Boolean);
  return kadra.length ? kadra.reduce((a, x) => a + x.umiej, 0) / kadra.length : 0;
};

/** Hak dnia rynku (generatorRynku → zagranicaDnia): klub AI (w karierze zawodnika także klub postaci) bierze zawodnika
 *  z klubu zagranicznego na wypożyczenie. Zwraca zawodnika albo null. */
export function wypozyczenieZZagrAI(s: StanGry, r: Rng): Zawodnik | null {
  // po ostatniej kolejce (s.koniecSezonu) umowa skończyłaby się od razu z przełomem sezonu — rejestracja od nowego sezonu
  if (s.koniecSezonu || !r.szansa(SZANSA_WYP_ZAGR_AI)) return null;
  const kl = Object.values(s.kluby).filter((k) => !!WAGA_WYP_ZAGR_AI[k.poziom] && kluboweAI(s, k) && !!oknoSzczebla(s, k.poziom)
    && wolneMiejsca(s, k) > 0 && wolnoRejestrowac(s, k.id) && k.kasa > 0);
  const k = r.wazone(kl, (x) => WAGA_WYP_ZAGR_AI[x.poziom] ?? 0);
  if (!k) return null;
  const kand = kandydatOferty(s, k.poziom, r);
  const z = kand.z; z.klubId = null;
  const w = warunkiZagr(s, z, k.poziom, r);
  const spozaUE = !czyUE(z) && limitSpozaUE(k.poziom) < 99 && ileSpozaUE(s, k.zawodnicy, k.poziom) >= limitSpozaUE(k.poziom) + ZAPAS_SPOZA_UE_AI;
  const nie = blokadaZagr(s, z, kand.klub, k.id) || blokadaZgloszenia(s, k.id, z) || spozaUE
    || z.umiej < sredniaKadry(s, k) - PROG_JAKOSCI_ZAGR_AI || k.kasa < w.oplata * 2 || !gwarancjaDoPrzyjecia(s, z, k, w.minMinut);
  if (nie) { if (!z.klubId) delete s.zawodnicy[z.id]; return null; } // kandydat nie zostaje w świecie (jak odrzucona oferta)
  wykonajWypZagr(s, k, z, { klub: kand.klub, kraj: kand.kraj, real: kand.real, ...w });
  return z;
}

/** Koniec sezonu (generatorRynku → koniecSezonuRynku, przed przebudową kadr AI): każda umowa wypożyczenia z zagranicy
 *  kończy się — klub AI może skorzystać z opcji wykupu (MODEL: WYKUP_ZAGR_AI), inaczej zawodnik wraca do klubu
 *  zagranicznego. Klub gracza w karierze menedżera decyduje sam (wykup w oknie, przycisk) — bez decyzji, wraca.
 *  Zwraca liczbę [powrotów, wykupów]. */
export function koniecWypozyczenZZagr(s: StanGry): [number, number] {
  const st = stanPKJesli(s); if (!st) return [0, 0];
  let powroty = 0, wykupy = 0;
  for (const u of st.umowy) {
    if (u.koniec || !u.zagr) continue;
    const z = s.zawodnicy[u.z];
    if (!z || !s.kluby[u.pl] || z.klubId !== u.pl) { rozlicz(s, u, "inne"); continue; }
    u.minuty = minutyTeraz(s, u, z);
    if (zakonczUmoweZagr(s, u, z) === "wykup") wykupy++; else powroty++;
  }
  return [powroty, wykupy];
}
/** Koniec jednej umowy (dzień albo przełom sezonu — ta sama decyzja): klub AI może wykupić, inaczej powrót za granicę. */
function zakonczUmoweZagr(s: StanGry, u: UmowaWypozyczenia, z: Zawodnik): "wykup" | "powrot" {
  const k = s.kluby[u.pl];
  if (k && u.wykup && kluboweAI(s, k) && z.wiek <= WYKUP_ZAGR_AI.maxWiek && u.wykup <= k.kasa * WYKUP_ZAGR_AI.czescKasy
    && z.umiej >= sredniaKadry(s, k, z.id) && !wykupZZagr(s, z.id, true)) return "wykup";
  rozlicz(s, u, "koniec"); powrotZaGranice(s, u, z);
  return "powrot";
}

// ——— Dzień ———
export function wypozyczeniaDnia(s: StanGry): void {
  const d = dzis(s); const st = stanPK(s);
  // rejestr: wszystkie wypożyczenia z udziałem Twojego klubu (także sprzed aktualizacji)
  for (const z of Object.values(s.zawodnicy)) {
    if (!z.macierzysty || !z.klubId || (z.macierzysty !== s.mojKlub && z.klubId !== s.mojKlub)) continue;
    if (!st.umowy.some((u) => u.z === z.id && !u.koniec && u.wl === z.macierzysty && u.pl === z.klubId)) {
      st.umowy = st.umowy.filter((u) => !(u.z === z.id && !u.koniec && !u.zagr));
      st.umowy.push({ z: z.id, wl: z.macierzysty, pl: z.klubId, sezon: s.sezon, start: d, minuty: 0, mecze0: z.mecze, meczeOst: z.mecze, ovr0: Math.round(z.umiej), raporty: 0 });
    }
  }
  for (const u of st.umowy) {
    if (u.koniec) continue;
    const z = s.zawodnicy[u.z];
    if (u.zagr) {
      if (!z || z.klubId !== u.pl) { rozlicz(s, u, "inne"); continue; }
      u.minuty = minutyTeraz(s, u, z);
      if (s.sezon > u.sezon || s.koniecSezonu) zakonczUmoweZagr(s, u, z);
      continue;
    }
    if (!aktywna(s, u)) { rozlicz(s, u, s.sezon > u.sezon || s.koniecSezonu ? "koniec" : "inne"); continue; }
    if (!z) continue;
    u.minuty = minutyTeraz(s, u, z);
    if (u.wl === s.mojKlub && d - (u.ostRaport ?? u.start) >= 30) {
      u.ostRaport = d; u.raporty++;
      dodajWiadomosc(s, tekstRaportu(s, u, z));
    }
    if (u.pl === s.mojKlub && u.minMinut && !u.ostRaport && d - u.start >= 100 && u.minuty < u.minMinut * 0.35) {
      u.ostRaport = d;
      const wl = s.kluby[u.wl];
      dodajWiadomosc(s, `📞 ${wl?.nazwa ?? "Klub macierzysty"} pyta o ${imieINazwisko(z)}: ${u.minuty} z gwarantowanych ${u.minMinut} min. Za każde brakujące 90 min zapłacisz ${zl(u.karaMin ?? 0)}.`);
    }
  }
  // aktywne umowy zostają zawsze (także kluby AI — wypożyczenia z zagranicy), z rozliczonych — najwyżej 80 ostatnich
  const rozl = st.umowy.filter((u) => u.koniec && d - u.start < 400).slice(-80);
  st.umowy = st.umowy.filter((u) => !u.koniec || rozl.includes(u));
  ofertyZagrDnia(s, d);
}

/** Akceptacja gwarancji minut przez klub AI (wypożyczenie Twojego zawodnika): czy zawodnik ma szansę tyle grać. */
export function gwarancjaDoPrzyjecia(s: StanGry, z: Zawodnik, k: Klub, minMinut: number): boolean {
  const kadra = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((x) => x && x.poz === z.poz);
  const lepszych = kadra.filter((x) => x.umiej > z.umiej).length;
  const kolejek = s.ligi[k.poziom - 1]?.terminarz?.length ?? 30;
  const realne = kolejek * 90 * (lepszych <= 1 ? 0.75 : lepszych <= 3 ? 0.45 : 0.2);
  return minMinut <= realne;
}
