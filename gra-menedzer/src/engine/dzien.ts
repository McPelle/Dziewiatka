import { migrujAkademie } from "./akademia"; // B7: porządek akademii codziennie
import { ujednolicOsoby } from "./osobyGenerowane/unikalnosc";
import { przedDniem, strazDnia } from "./przedDniem"; // B5
import { zapewnijDna } from "./dna";
import { wpisyPrzepisowMeczu, wynikMojejKolejki } from "./przepisyIfab/raport"; // P108: przepisy gry i VAR w raporcie dnia
import { zapewnijLudziSwiata } from "./ludzieSwiata";
import { czasNaPrzelom, przelomSezonuWspolny, type WynikPrzelomu } from "./przelomSezonu";
import { kronikaDnia } from "./kronikaSwiata";
import { dryfMorale } from "./szatnia/nastroj";
import { dzienGry } from "./szatnia/stan";
import { rozglosDnia } from "./rozglos/dzien";
import { ujednolicSkrzynke } from "./nazwaLigiTekst"; // audyt 307: nazwy lig w wiadomościach dnia — oficjalne, nie wewnętrzne
import { dzienBudowy, zapewnijBudowe } from "./budowaGra";
import { zapewnijBiografie, wydarzeniaZycia } from "./generatorKarier";
import { zapewnijUmiejetnosci } from "./umiejetnosci";
import { synchronizujUrazy } from "./urazy";
import { zakonczMisjeJesliCzas } from "./skauting";
import { dzienPoprawek } from "./poprawkiGracza";
import { skladBezOdeszlych } from "./poprawkiGracza/sklad";
import { zarejestrujFormacjeWlasne } from "./taktyka";
import { ofertyRynkuGracza } from "./rynekGracza";
import { uzupelnijNumery } from "./swiat";
import { pzpnDzien } from "./pzpnCykl";
import { dataGry, nrDnia } from "./extranet";
import { uzgodnij } from "./ksiegaFinansow/ksiega"; // księga operacji finansowych
import { koniecDniaKsiegi } from "./ksiegaFinansow/haki";
// Kalendarz dzień po dniu (jak w Football Managerze). Silnik rozgrywek pozostaje „kolejkowy" (1 kolejka = 1 tydzień),
// a gracz przechodzi przez dni tygodnia: regeneracja → treningi (z raportami) → [środa: puchar] → odprawa → MECZ → odpoczynek.
// Każdy dzień treningowy nalicza 1/3 tygodniowego treningu (reszta dolicza się przy meczu, gdy przeskoczysz do meczu).
import { postepBudow } from "./budowy";
import { dzienSklepuKibica } from "./sklepKibica";
import { trudnoscDzien } from "./trudnosc/dzien";
import { kibiceDzien } from "./zaufanieKibicow"; // punkt 43 (ocalone)
import { przepisyKadroweDnia } from "./przepisyKadrowe"; // punkt 43 (ocalone)
import { dzienSponsorow } from "./generatorSponsorow/haki"; // generatorSponsorow: oferty, sprawy, satysfakcja, raporty, barter // sklep kibica (fanshop): sprzedaż dzień po dniu
import { dzienSprzetu } from "./generatorKorkow/smaczki"; // korki i sprzęt osobisty (#1156)
import { zapewnijWarunki } from "./generatorSponsorow/obsluga"; // sesja 2: koniec dnia — warunki umów nowych sponsorów
import { zapewnijPrzynaleznosc } from "./generatorPrzynaleznosci"; // sesja 2: koniec dnia — przynależność klubów dodanych w ciągu dnia
import { ustawCzasSprzetu } from "./generatorKorkow"; // sesja 2: koniec dnia — sezon zegara sprzętu
import { dzienMurawy } from "./murawa/gra"; // murawa: wzrost i stan trawy, zabiegi, podgrzewanie, zużycie po meczach, licencja (engine/murawa)
import { pucharyKrajuDzien } from "./generatorPucharow/dzien"; // puchary kraju: wiadomości, zdobywcy PP ZPN / STS PP (generatorPucharow)
import { meczUefaDnia, uefaDzien } from "./generatorPucharowEuropejskich/most"; // LM/LE/LK — silnik ładowany leniwie (most)
import { superpucharUefaDzien } from "./superpucharUefa"; // paczka P3: Superpuchar UEFA
import { KATALOG, kluczDnia, opisAkt, wykonajAktywnosc } from "./planDnia";
import { godzinaMeczu } from "./zywySwiat";
import { dateKolejki, dzienMeczuTygodnia, kalendarzGry, kalendarzSzczebla, poniedzialekTygodnia, polowaLigi } from "./kalendarz";
import { moznaPuchar, rundaPucharu, rundaPucharuAI, terminZimowyPucharu, type PucharZima } from "./puchar";
import { generujKonferencje } from "./sezon";
import { dzienRozegranegoZaleglego, przesunZaleglyGracza, zapiszDzienZaleglegoGracza, zaleglyGraczaWTygodniu, type ZaleglyMecz } from "./zalegleMecze"; // [rozgrywki] 2.1.22 (d2, etap 1B)
import "./silnikSymulacja"; // rejestracja meczów tła modelem meczu na żywo (hak w sezon.ts)
import { ileKolejek, kontekstTreningu, przygotujBarazeGracza, rozwojTreningowy, ustawHakKalendarzaZmianyKlubu, zagrajKolejke, rozegrajZalegle, rozliczPremieKontraktowe } from "./sezon";
import { zapiszPremieMeczu, zbierajPremieMeczu } from "./kontrakty/premieMeczu"; // punkt 41
import { dzienWydarzenKlubu } from "./wydarzeniaKlubu";
import { ETYKIETA_ATRYB } from "./atrybuty";
import { dataOkresu, dniRazem, dzienOkresu, nazwaDnia, rozpocznijOkres } from "./okres";
import { czekaNaCiebie, przetworzNegocjacje } from "./transfery";
import { dzienRynku } from "./generatorRynku";
import { dzienKontraktow } from "./kontrakty"; // 2.0.2: spory w izbie PZPN (oba tryby) // generator rynku: licytacje, plotki, zagranica, bonusy (bez spamu)
import { meczPucharuGracza } from "./puchar";
import { mnoznikSesji } from "./treningLive";
import type { StanGry, Zawodnik } from "./types";
import { tydzienKursu } from "./licencje";
import { rezyserDnia, decyzjeRezysera } from "./generatorWydarzen";
import { decyzjeZycia, zycieKlubuDnia } from "./generatorZyciaKlubu";
import { dzienStatystykLigowych } from "./statystykiLigowe/codzienne"; // plany rozwoju, raport DS, statystyki ligi gracza
import { dzienSztabu, zglosBladSztabu } from "./generatorSztabu"; // sztab i personel klubu: każda osoba z atrybutami, licencją, umową i smaczkami
import { dzienWakatowSztabu } from "./sztab"; // 2.1.21 [sztab] W6: termin 60 dni na etat wymagany licencją (UEFA CL&FS art. 58)
import { reprezentacjeDnia } from "./generatorReprezentacji";
import { swiatReprezentacjiDnia } from "./generatorSwiataReprezentacji"; // świat reprezentacji: rozgrywki FIFA/konfederacji, ranking SUM, powołania obcokrajowców
import { dzienTreningowy, generatorTreninguAktywny } from "./generatorTreningu/rozliczenie";
import { komentarzPoMeczuDnia, wiadomosciPogodyDnia } from "./pogoda/index";
import { opisDniaBezTreningu } from "./generatorTreningu/plan";
import { imieINazwisko } from "./odmiana";
import { dzienTreningu } from "./generatorTreningu/tydzien"; // trening klubowy: monitoring obciążeń (ACWR, wellness), raport asystenta co tydzień
import { intensywnosc } from "./trening";
import { odnowaPrzedMeczem, zapiszZmeczenieTreningu } from "./rownowaga"; // równowaga gracz ↔ AI: zmęczenie zwykłego mikrocyklu odrabiane przed meczem

export type TypDnia = "regeneracja" | "trening" | "puchar" | "europa" | "odprawa" | "mecz" | "zalegly" | "wolne";
import { przytnijSkrzynke } from "./skrzynka";
import { dodatkiDnia } from "./dodatkiDnia";
import { smaczkiDnia } from "./smaczki/dzien"; // łatka 2.0.6: smaczki codzienności (wspólne dla obu trybów)
import { smaczkiBDnia } from "./smaczkiB/dzien"; // 2.0.6 B: smaczki 16–30 (obozy, kursy, podatki, kadra ZPN, rytuały, szatnia…) — wspólne dla obu trybów
import { futsalPlazaDnia } from "./futsalPlaza/dzien"; // 2.0.6 B: futsal i piłka plażowa czynnego piłkarza
import { sprzatnijNieobecnych } from "./akademia/stan";
export interface Dzien { idx: number; nazwa: string; data: Date; typ: TypDnia; tytul: string; ikona: string; akt?: import("./planDnia").Aktywnosc; /** 2.1.22: zaległy mecz ligowy (typ "zalegly") */ zalegly?: ZaleglyMecz }
const DNI = ["Poniedziałek", "Wtorek", "Środa", "Czwartek", "Piątek", "Sobota", "Niedziela"];
const MIES = ["stycznia", "lutego", "marca", "kwietnia", "maja", "czerwca", "lipca", "sierpnia", "września", "października", "listopada", "grudnia"];
export const fmtData = (d: Date) => `${d.getDate()} ${MIES[d.getMonth()]} ${d.getFullYear()}`;

/** Dzień meczu ligowego Twojej drużyny w tym tygodniu (5 = sobota, 6 = niedziela): wyższe ligi — sobota/niedziela
 *  wg kolejki, niższe — wg gospodarza (kluby mają swoje stałe terminy). */
export function dzienMeczu(s: StanGry): number { return dzienMeczuTygodnia(s); }

/** Tygodnie bez kolejki między poprzednią a bieżącą kolejką tej samej rundy — przerwa reprezentacyjna (okna FIFA: liga
 *  pauzuje, np. Ekstraklasa 2026/27: 21.09–6.10, 9–17.11, 22–30.03; kalendarz.ts → oknaFifa). Wcześniej te dni były
 *  przeskakiwane (kalendarz z 20.09 od razu na 5.10), teraz klub trenuje w nich dzień po dniu, a świat (reprezentacje,
 *  rynek, puchary, budowy) żyje jak w każdym innym tygodniu. 0 = brak przerwy. */
export function tygodniePrzerwyPrzedKolejka(s: StanGry): number {
  if (s.okres || s.koniecSezonu) return 0;
  const lg = s.ligi[(s.kluby[s.mojKlub]?.poziom ?? 1) - 1]; if (!lg) return 0;
  const n = ileKolejek(s), k = s.kolejka;
  if (k <= 0 || k >= n || k === polowaLigi(s, undefined, n)) return 0; // start rundy — przerwy letnia/zimowa to okresy przygotowawcze
  const kal = kalendarzSzczebla(lg.nazwa, lg.poziom);
  const a = poniedzialekTygodnia(dateKolejki(s.sezon, n, k - 1, kal)), b = poniedzialekTygodnia(dateKolejki(s.sezon, n, k, kal));
  return Math.max(0, Math.min(4, Math.round((b.getTime() - a.getTime()) / (7 * 864e5)) - 1));
}
/** 2.2.0: tydzień, którego sobotni mecz jest już rozegrany, a „dziś” jest niedziela. Dawniej kolejka podbita w dniu meczu od razu
 *  przestawiała kalendarz na poniedziałek i niedziela znikała (tydzień miał 6 dni). Dni minione — tytuły z raportów dni. */
function planNiedzieliPoMeczu(s: StanGry, ponIso: string): Dzien[] {
  const [r, m, dd] = ponIso.split("-").map(Number);
  return DNI.map((nazwa, i) => {
    const data = new Date(r, m - 1, dd + i), rap = i < 6 ? (s.raportyDni ?? []).find((x) => x.data === `${nazwa}, ${fmtData(data)}`) : undefined;
    if (i === 5) return { idx: i, nazwa, data, typ: "mecz" as TypDnia, tytul: "Mecz ligowy — rozegrany", ikona: "⚽" };
    if (i < 5) return { idx: i, nazwa, data, typ: "wolne" as TypDnia, tytul: rap?.tytul ?? "Dzień miniony", ikona: rap?.ikona ?? "☕" };
    const akt = s.planDni?.[kluczDnia(data)];
    return { idx: i, nazwa, data, typ: (akt?.rodzaj === "trening" ? "trening" : "wolne") as TypDnia, tytul: akt ? opisAkt(akt).replace(/^\S+\s/, "") : "Odpoczynek po meczu · mecz juniorów", ikona: akt ? KATALOG[akt.rodzaj].ikona : "🛌", akt };
  });
}
/** Plan bieżącego tygodnia (7 dni). W tygodniu przerwy reprezentacyjnej — treningi bez meczu ligowego. */
export function planTygodnia(s: StanGry): Dzien[] {
  kalendarzGry(s); // [rozgrywki] flagi kalendarza z TEGO stanu (wczytany stary zapis, nowa gra, hotseat)
  if (s.niedzielaPo && !s.okres && !s.koniecSezonu) return planNiedzieliPoMeczu(s, s.niedzielaPo);
  const przerwa = Math.max(0, s.tydzienPrzerwy ?? 0);
  const mecz = przerwa ? 99 : dzienMeczu(s);
  const lg = s.ligi[s.kluby[s.mojKlub].poziom - 1];
  const dMeczu = dateKolejki(s.sezon, ileKolejek(s), s.kolejka, kalendarzSzczebla(lg?.nazwa ?? "", lg?.poziom ?? 1));
  const pon = poniedzialekTygodnia(dMeczu); // prawdziwy poniedziałek tygodnia kolejki (mecz w sobotę albo w niedzielę — dzienMeczu)
  if (przerwa) pon.setDate(pon.getDate() - 7 * przerwa); // tydzień przerwy reprezentacyjnej przed tygodniem kolejki
  const puchar = !przerwa && moznaPuchar(s);
  const plan: Dzien[] = [];
  let treningow = 0;
  // mecze UEFA klubu gracza (generatorPucharowEuropejskich) — dzień pucharu kraju ustępuje im (środa → czwartek/wtorek)
  const euro = Array.from({ length: 7 }, (_, i) => { const d = new Date(pon); d.setDate(pon.getDate() + i); return i === mecz ? null : meczUefaDnia(s, d); });
  // [rozgrywki] 2.1.22 (d2, etap 1B): zaległy mecz ligowy klubu gracza — środa (czwartek, wtorek) przed meczem kolejki
  const zal = przerwa ? undefined : zaleglyGraczaWTygodniu(s, pon);
  const zalRozeg = przerwa ? -1 : dzienRozegranegoZaleglego(s, pon); // rozegrany już w tym tygodniu — dzień zostaje zajęty
  // dzień pucharu kraju ma pierwszeństwo (runda PZPN/ZPN w swój dzień); zaległy mecz — co najmniej dzień przerwy od innych meczów
  // (puchar, UEFA, kolejka), inaczej przesunięcie o tydzień (dalejDzien → przesunZaleglyGracza)
  const dzienPP = puchar ? ([2, 3, 1].find((i) => !euro[i] && i < mecz && i !== zalRozeg) ?? -1) : -1;
  const wolnyOdMeczow = (i: number) => euro.every((e, j) => !e || Math.abs(i - j) >= 2) && (dzienPP < 0 || Math.abs(i - dzienPP) >= 2);
  const dzienZal = zal ? ([2, 3, 1].find((i) => !euro[i] && i < mecz - 1 && i !== zalRozeg && wolnyOdMeczow(i)) ?? -1) : zalRozeg;
  for (let i = 0; i < 7; i++) {
    const data = new Date(pon); data.setDate(pon.getDate() + i);
    let typ: TypDnia, tytul: string, ikona: string;
    const eu = euro[i];
    let zalDnia: ZaleglyMecz | undefined;
    if (!zal && i === dzienZal) { typ = "zalegly"; tytul = "Zaległy mecz ligowy — rozegrany"; ikona = "⚽"; }
    else if (zal && i === dzienZal) { typ = "zalegly"; zalDnia = zal; const rywal = s.kluby[zal.dom === s.mojKlub ? zal.gosc : zal.dom]?.nazwa ?? ""; tytul = `Zaległy mecz ligowy (${zal.kolejka + 1}. kolejka) — ${zal.dom === s.mojKlub ? "u siebie" : "wyjazd"}: ${rywal}`; ikona = "⚽"; }
    else if (eu) { typ = "europa"; tytul = `${eu.nazwa} · ${eu.etap} — ${eu.uSiebie ? "u siebie" : "wyjazd"}: ${eu.rywal} · ${eu.m.godz}`; ikona = "⭐"; }
    else if (i === mecz) { typ = "mecz"; const para = lg?.terminarz[s.kolejka]?.find(([a, b]) => a === s.mojKlub || b === s.mojKlub); tytul = `Mecz ligowy${para ? ` · godz. ${godzinaMeczu(s, para[0], s.kolejka, data).godz}` : ""}`; ikona = "⚽"; }
    else if (i > mecz) { typ = "wolne"; tytul = "Odpoczynek po meczu · mecz juniorów"; ikona = "🛌"; }
    else if (i === 0) { typ = "regeneracja"; tytul = "Regeneracja i raport medyczny"; ikona = "🩺"; }
    else if (i === dzienPP) { typ = "puchar"; tytul = `Mecz pucharowy (${DNI[i].toLowerCase()})`; ikona = "🏆"; }
    else if (przerwa && i >= 5) { typ = "wolne"; tytul = s.przerwaPoZmianieKlubu ? (i === 5 ? "Wolny weekend · liga nowego klubu gra tę kolejkę później" : "Dzień wolny") : i === 5 ? "Przerwa reprezentacyjna · wolny weekend (liga pauzuje)" : "Przerwa reprezentacyjna · dzień wolny"; ikona = "☕"; }
    else if (i === mecz - 1) { typ = "odprawa"; tytul = "Odprawa przedmeczowa · rozruch"; ikona = "📋"; }
    else if (treningow < (przerwa ? 4 : 3)) { typ = "trening"; treningow++; tytul = przerwa ? `Trening — ${s.przerwaPoZmianieKlubu ? "pierwsze dni w nowym klubie" : "przerwa reprezentacyjna"}: ${["przygotowanie fizyczne", "taktyka", "gierki i stałe fragmenty", "gra wewnętrzna"][treningow - 1]}` : treningow === 1 ? "Trening — przygotowanie fizyczne" : treningow === 2 ? "Trening — taktyka i fokus tygodnia" : "Trening — gra w małych grach i stałe fragmenty"; ikona = "🏋"; }
    else { typ = "wolne"; tytul = "Dzień wolny"; ikona = "☕"; }
    // zaplanowane przez trenera zajęcia zastępują domyślne (poza meczem i pucharem)
    const akt = typ !== "mecz" && typ !== "zalegly" && typ !== "puchar" && typ !== "europa" ? s.planDni?.[kluczDnia(data)] : undefined;
    if (akt) { tytul = opisAkt(akt).replace(/^\S+\s/, ""); ikona = KATALOG[akt.rodzaj].ikona; if (akt.rodzaj === "trening") typ = "trening"; }
    plan.push({ idx: i, nazwa: DNI[i], data, typ, tytul, ikona, akt, ...(zalDnia ? { zalegly: zalDnia } : {}) });
  }
  return plan;
}
export function dzisiaj(s: StanGry): Dzien { return planTygodnia(s)[Math.min(s.dzien ?? 0, 6)]; }

/** Runda pucharu kraju drużyny gracza rozegrana w jej dniu pucharowym (szybka symulacja albo wcześniej obejrzany mecz na żywo):
 *  relacja, oceny i konferencja jak po meczu ligowym. Zwraca wpisy raportu dnia (null — mecz się nie odbył). */
function rozegrajRundePucharuDnia(s: StanGry): string[] | null {
  const zLive = !!s.meczLivePuchar;
  uzgodnij(s, "inne", "przed-pucharem");
  const premie = zbierajPremieMeczu(); // punkt 41: premie za mecz pucharu → raport meczu (ekran po meczu)
  const r = rundaPucharu(s); if (s.puchar) s.puchar.grano = s.sezon * 100 + s.kolejka;
  if (r.rozegrano) rozliczPremieKontraktowe(s, s.mojKlub); zapiszPremieMeczu(r.rozegrano ? r.wynik : undefined, premie());
  uzgodnij(s, "nagrody", "puchar-dzien"); // bilety i premie PZPN za rundę
  if (!r.rozegrano || !r.wynik) return null;
  const w = r.wynik; const uS = w.dom === s.mojKlub; const moje = uS ? w.gd : w.gg, ich = uS ? w.gg : w.gd;
  s.ostatnieOceny = [...s.taktyka.sklad, ...(w.zdarzenia ?? []).filter((e) => e.typ === "zmiana" && e.klubId === s.mojKlub && !s.taktyka.sklad.includes(e.zawodnikId)).map((e) => e.zawodnikId)].map((id) => ({ id, ocena: s.zawodnicy[id]?.ocenaMeczu ?? 0 })); /* 2.0.3: także rezerwowi, którzy weszli (nota z protokołu) */ w.oceny = s.ostatnieOceny.map((o) => ({ ...o, ocena: Math.round(o.ocena * 10) / 10 }));
  s.relacjaPuchar = { w, nazwa: r.nazwa ?? "Puchar Polski", licznik: (s.licznikDni ?? 0), sezon: s.sezon };
  generujKonferencje(s, moje, ich, false, w);
  return [`🏆 ${r.nazwa}: ${s.kluby[w.dom]?.nazwa} ${w.gd}:${w.gg} ${s.kluby[w.gosc]?.nazwa}${zLive ? " (obejrzany na żywo)" : ""} — ${r.awans ? "awans!" : "koniec przygody z pucharem."}`, "Relacja, oceny i konferencja — zakładka Mecze.", ...wpisyPrzepisowMeczu(w)];
}
/** Łowca B3 (ziarno 2120): dzień pucharowy tygodnia kolejki, który wypada jeszcze w okresie przygotowawczym — np. I runda PP
 *  na szczeblu ZPN w środę 12.08 (generatorPucharow/terminy.ts: datyRundZpn — etap I w środy od połowy sierpnia; okres
 *  przygotowawczy blokuje ten termin sparingom: generatorOkresuPrzygotowawczego/terminy.ts „ppzpn”), a liga rusza w sobotę 15.08.
 *  Wcześniej dzień pucharowy przepadał razem z okresem i runda grała się w ramach kolejki (sezon.ts) — drugi mecz seniorów
 *  w dniu meczu ligowego. Teraz runda idzie w swój dzień pucharowy także w okresie. Jeden kalendarz dla obu trybów. */
function dzienPucharuWOkresie(s: StanGry, data: Date): Dzien | null {
  if (!s.okres || !moznaPuchar(s) || !s.puchar || s.puchar.grano === s.sezon * 100 + s.kolejka) return null;
  // [rozgrywki] runda STS PP w przerwie zimowej ligi gracza (np. 1/8 1–3.12 dla 2. ligi) — w swoją środę terminu PZPN
  const zt = terminZimowyPucharu(s);
  if (zt) return zt === kluczDnia(data) ? { idx: (data.getDay() + 6) % 7, nazwa: DNI[(data.getDay() + 6) % 7], data: new Date(data), typ: "puchar", tytul: `Mecz pucharowy (${DNI[(data.getDay() + 6) % 7].toLowerCase()})`, ikona: "🏆" } : null;
  const d = planTygodnia(s).find((x) => x.typ === "puchar");
  return d && kluczDnia(d.data) === kluczDnia(data) ? d : null;
}
/** 2.1.26 (sesja 2, kalendarz zawodnika): dzisiejszy dzień pucharowy w okresie przygotowawczym (np. runda PP ZPN 12.08 przed startem
 *  ligi) — „Do meczu”, „Do startu rozgrywek” i przewijanie stają w tym dniu, jak w dniu meczu w sezonie (gra nie rozgrywa po cichu
 *  meczu drużyny gracza). Ten sam warunek, którym dalejDzien rozgrywa rundę w okresie. */
export function dzienPucharuDzisWOkresie(s: StanGry): Dzien | null { return s.okres ? dzienPucharuWOkresie(s, dataOkresu(s)) : null; }
function zapiszRaport(s: StanGry, d: Dzien, wpisy: string[]) {
  (s.raportyDni ??= []).unshift({ data: `${d.nazwa}, ${fmtData(d.data)}`, tytul: d.tytul, ikona: d.ikona, wpisy });
  s.raportyDni = s.raportyDni.slice(0, 21);
}

/** Trening jednego dnia + zapis zmęczenia z zajęć (engine/rownowaga: sztab odrabia zwykły mikrocykl przed meczem). */
function treningDnia(s: StanGry, d: Dzien): string[] {
  const przed = new Map((s.kluby[s.mojKlub]?.zawodnicy ?? []).map((id) => [id, s.zawodnicy[id]?.kondycja ?? 0] as [string, number]));
  const w = treningDniaBaza(s, d);
  zapiszZmeczenieTreningu(s, przed);
  return w;
}
/** Trening jednego dnia: 1/3 tygodnia, raport kto co poprawił, urazy, wyróżnieni. */
function treningDniaBaza(s: StanGry, d: Dzien): string[] {
  if (generatorTreninguAktywny()) return dzienTreningowy(s, d, planTygodnia(s)); // generator treningów (engine/generatorTreningu)
  const kadra = s.kluby[s.mojKlub].zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && z.kontuzja === 0);
  const przed = new Map(kadra.map((z) => [z.id, { u: z.umiej, a: { ...(z.atrybuty ?? {}) } as Record<string, number>, k: z.kontuzja }]));
  const komunikaty: string[] = [];
  // trening obejrzany na żywo (dla chętnych): intensywność, dopasowanie ćwiczeń, wyróżnieni, zdjęci z zajęć
  const live = s.treningLive && s.treningLive.klucz === kluczDnia(d.data) ? s.treningLive : undefined; s.treningLive = undefined;
  const mn = live ? mnoznikSesji(s, live) : 1;
  const stara = s.treningIntensywnosc; if (live) s.treningIntensywnosc = live.intens;
  for (const z of kadra) { if (live?.zdjeci.includes(z.id)) continue; rozwojTreningowy(s, z, (1 / 3) * mn * (live?.wyroznieni.includes(z.id) ? 1.4 : 1), kontekstTreningu(s, z), (m) => komunikaty.push(m)); }
  if (live) s.treningIntensywnosc = stara;
  s.treningiDni = (s.treningiDni ?? 0) + 1;
  // lekkie zmęczenie po zajęciach (odrabiane w weekendowej regeneracji silnika)
  const zm = live ? (live.intens === "lekki" ? 0.5 : live.intens === "intensywny" ? 2.5 : 1) : 1;
  for (const z of kadra) z.kondycja = Math.max(40, z.kondycja - (d.tytul.includes("fizyczne") ? 2 : 1) * zm * (live?.zdjeci.includes(z.id) ? 0.3 : 1));
  const zmiany = kadra.map((z) => {
    const p = przed.get(z.id)!;
    const atr = Object.keys(p.a).map((k) => ({ k, d: ((z.atrybuty as unknown as Record<string, number> | undefined)?.[k] ?? 0) - p.a[k] })).filter((x) => x.d >= 0.15).sort((a, b) => b.d - a.d);
    return { z, du: z.umiej - p.u, atr };
  }).filter((x) => x.du > 0.02 || x.atr.length).sort((a, b) => b.du - a.du);
  const wpisy: string[] = [live ? `📺 Byłeś na zajęciach: ${live.bloki.length} ćwiczeń · intensywność ${live.intens} · rozwój ×${mn.toFixed(2).replace(".", ",")}${live.wyroznieni.length ? ` · indywidualnie: ${live.wyroznieni.map((id) => s.zawodnicy[id]?.nazwisko).join(", ")}` : ""}` : `Fokus: ${(({ ogolny: "ogólny", atak: "atak", obrona: "obrona", mlodziez: "młodzież", kondycja: "kondycja", stale: "stałe fragmenty", technika: "technika", zgranie: "zgranie", wykonczenie: "wykończenie", podania: "podania", drybling: "drybling", szybkosc: "szybkość", fizycznosc: "fizyczność", czytanie: "czytanie gry", bramkarski: "bramkarski" }) as Record<string, string>)[s.trening] ?? s.trening} · intensywność: ${s.treningIntensywnosc ?? "normalna"} · na zajęciach ${kadra.length} zawodników.`, ...(live?.wpisy ?? [])];
  for (const x of zmiany.slice(0, 6)) {
    const atr = x.atr.slice(0, 2).map((a) => `${ETYKIETA_ATRYB[a.k as keyof typeof ETYKIETA_ATRYB] ?? a.k} +${a.d.toFixed(1).replace(".", ",")}`).join(", ");
    wpisy.push(`📈 ${x.z.imie ? `${x.z.imie[0]}. ` : ""}${x.z.nazwisko}: OVR ${x.z.umiej.toFixed(1).replace(".", ",")} (+${x.du.toFixed(2).replace(".", ",")})${atr ? ` · ${atr}` : ""}`);
  }
  if (!zmiany.length) wpisy.push("Bez wyraźnych postępów — zawodnicy blisko swojego sufitu albo słaby fokus.");
  // Wyróżnieni / słabsi na treningu (forma + morale + losowość) — lekko wpływa na morale.
  const ocena = (z: Zawodnik) => z.forma * 0.6 + (z.morale - 60) * 0.05 + Math.random() * 3;
  const sort = [...kadra].sort((a, b) => ocena(b) - ocena(a));
  if (sort[0]) { sort[0].morale = Math.min(100, sort[0].morale + 2); wpisy.push(`⭐ Najlepszy na zajęciach: ${imieINazwisko(sort[0])}.`); }
  if (sort.length > 4) { const sl = sort[sort.length - 1]; wpisy.push(`😐 Słabszy dzień: ${imieINazwisko(sl)} — trener zwrócił uwagę.`); }
  for (const z of kadra) if (z.kontuzja > 0 && (przed.get(z.id)?.k ?? 0) === 0) wpisy.push(`🤕 Uraz na treningu: ${imieINazwisko(z)} — pauza ${z.kontuzja} kol.`);
  for (const m of komunikaty) wpisy.push(m);
  return wpisy;
}
function raportMedyczny(s: StanGry): string[] {
  const kadra = s.kluby[s.mojKlub].zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean);
  const wp: string[] = [];
  const kont = kadra.filter((z) => z.kontuzja > 0), zaw = kadra.filter((z) => z.zawieszenie > 0);
  wp.push(kont.length ? `🩹 Kontuzjowani: ${kont.map((z) => `${z.nazwisko} (${z.kontuzja} kol.)`).join(", ")}` : "🩹 Brak kontuzji — pełna kadra do dyspozycji.");
  if (zaw.length) wp.push(`🟥 Pauzują za kartki: ${zaw.map((z) => z.nazwisko).join(", ")}`);
  const zmecz = kadra.filter((z) => z.kondycja < 70).sort((a, b) => a.kondycja - b.kondycja);
  if (zmecz.length) wp.push(`🔋 Zmęczeni (kondycja < 70%): ${zmecz.slice(0, 5).map((z) => `${z.nazwisko} ${Math.round(z.kondycja)}%`).join(", ")}`);
  const sr = kadra.reduce((a, z) => a + z.morale, 0) / Math.max(1, kadra.length);
  wp.push(`🙂 Średnie morale drużyny: ${Math.round(sr)}% · niedostępni z powodów osobistych: ${Object.keys(s.niedostepni).filter((id) => kadra.some((z) => z.id === id)).length}`);
  return wp;
}

/** Łatka 1.14: przełom sezonu w karierze menedżera — ten sam kod co w karierze zawodnika (engine/przelomSezonu.ts).
 *  Wołany przez „Dalej”, „Do meczu”, przewijanie kalendarza i skrót na pulpicie. Raport dnia: podsumowanie, cel zarządu, umowy. */
export function przelomSezonuMenedzera(s: StanGry): WynikPrzelomu | null {
  if (!czasNaPrzelom(s)) return null;
  const w = przelomSezonuWspolny(s, "menedzer");
  const d = s.okres ? dataOkresu(s) : dataGry(s);
  (s.raportyDni ??= []).unshift({ data: `${DNI[(d.getDay() + 6) % 7]}, ${fmtData(d)}`, tytul: `Nowy sezon ${s.sezon}/${String((s.sezon + 1) % 100).padStart(2, "0")}`, ikona: "🗓", wpisy: [...w.wpisy, ...(w.kronika ? [w.kronika] : [])] });
  s.raportyDni = s.raportyDni.slice(0, 21);
  return w;
}

/** Przejdź do następnego dnia. Zwraca true, jeśli tego dnia rozegrano mecz Twojej drużyny (UI pokazuje relację). */
/** Jeden dzień gry z księgą finansów (engine/ksiegaFinansow): etapy dnia przypisują kategorie zmian kasy, raz w tygodniu
 *  próbka kasy do wykresu. Księga nie może zatrzymać dnia. */
export function dalejDzien(s: StanGry): boolean {
  // 2.1.25: ten sam kod co dalejDzienEtapami — wykonany od razu do końca (bez przerw), więc wynik i kolejność losowań bit w bit te same
  const g = dalejDzienEtapami(s);
  for (;;) { const r = g.next(); if (r.done) return r.value; }
}
/** 2.1.25: dzień gry w częściach (generator) — „Dalej” na słabym telefonie liczy dzień etapami między klatkami animacji
 *  (ui/dzienEtapami.ts). Etap = niezależne kroki dnia w tej samej kolejności co zawsze; przerwa tylko między krokami, nigdy
 *  w środku kroku. Między etapami nikt nie może zmieniać stanu ani zapisywać gry (ui/zapis: doZapisu najpierw kończy dzień). */
export function* dalejDzienEtapami(s: StanGry): Generator<string, boolean, undefined> {
  strazDnia(); // poprzedni dzień liczony etapami (jeśli zawieszony) — najpierw do końca
  przedDniem(); // B5: odroczone przygotowanie nowej kariery (ui/zapis) — przed pierwszym dniem
  try { rozegrajZalegle(s, s.okres ? dataOkresu(s) : dzisiaj(s).data); } catch (e) { console.warn("zaległe mecze", e); } // [rozgrywki] 2.1.22: zaległe mecze AI w terminie zastępczym
  try { if (!s.okres && (s.dzien ?? 0) === 0) { // początek tygodnia: zaległy mecz gracza bez wolnego dnia — tydzień później (nie po cichu w tle)
    const pt = planTygodnia(s), pon = pt[0].data, z = zaleglyGraczaWTygodniu(s, pon);
    if (z && !pt.some((d) => d.typ === "zalegly")) { const t = przesunZaleglyGracza(s, z, s.ligi.find((l) => l.nazwa === z.liga)); if (t) s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: t }); }
  } } catch (e) { console.warn("zaległy mecz gracza", e); }
  kalendarzGry(s); // [rozgrywki] podział rund kalendarza wg zapisu (stary sezon 2026/27 starego zapisu — stary podział)
  if (czasNaPrzelom(s) && !s.karieraZawodnika) { przelomSezonuMenedzera(s); return false; } // łatka 1.14: kalendarz sam przechodzi przez przełom sezonu
  try { uzgodnij(s, "inne", "przed-dniem"); } catch { /* księga */ }
  const dzien0 = dzienGry(s);
  yield "kalendarz";
  try { const r = yield* dalejDzienRdzen(s); odnowaMD1(s); yield "osoby"; return r; }
  finally { sprzatnijNieobecnych(s); try { ujednolicOsoby(s, "dzien", { bezIndeksu: true }); zapewnijDna(s as any); } catch { /* 2.1.19: osoby urodzone w ciągu dnia (nabory, kadry AI) unikalne już na koniec dnia; indeks generatorów — jak dotąd, rano (tożsamość ludzi świata); po przemianowaniu od razu strażnik DNA jak rano (determinizm: zapewnijDna po dniu bez zmian) */ } try { if (dzienGry(s) !== dzien0) dryfMorale(s, s.taktyka.sklad); } catch { /* łatka 2.0.1: morale wraca ku sytuacji zawodnika (oba tryby) */ } try { if (dzienGry(s) !== dzien0) rozglosDnia(s); } catch { /* łatka 2.0.4: kadra, media, kibice i sponsor zawodnika (engine/rozglos, oba tryby) */ } try { if (dzienGry(s) !== dzien0) smaczkiDnia(s); } catch { /* łatka 2.0.6: smaczki — szkoła, dieta, zdrowie, bliscy, praca, dojazdy, portfel, media, życie lokalne (engine/smaczki, oba tryby) */ } try { if (dzienGry(s) !== dzien0) kronikaDnia(s); } catch { /* łatka 1.13: kronika żywego świata (oba tryby) */ } try { koniecDniaKsiegi(s, Math.floor((s.okres ? dataOkresu(s) : dataGry(s)).getTime() / 86400000)); } catch { /* księga */ } try { ujednolicSkrzynke(s); } catch { /* nazwy lig */ } try { zapewnijWarunki(s); } catch { /* sesja 2: warunki umów nowych sponsorów w logice dnia (ekran sponsorów tylko czyta) */ } try { zapewnijPrzynaleznosc(s); } catch { /* sesja 2: kluby dodane w ciągu dnia (goście pucharu, rezerwy) dostają stałą przynależność od razu — jak przy wczytaniu (ui/zapis), nie dopiero na przełomie */ } try { ustawCzasSprzetu(s.sezon); } catch { /* sesja 2: sezon zegara sprzętu w logice dnia (ekran sprzętu tylko czyta) */ } try { skladBezOdeszlych(s); } catch { /* łowca B6: odeszli z klubu gracza znikają ze składu, ławki i planu najpóźniej na koniec dnia (oba tryby) */ } }
}
/** engine/rownowaga: MD-1 — sztab odrabia zmęczenie zwykłego tygodnia zajęć przed meczem o punkty (liga i puchar; 2.0.3:
 *  także pierwszy mecz po okresie przygotowawczym, który kończy się inną ścieżką dnia). Rejestr zeruje się po odnowie. */
function odnowaMD1(s: StanGry): void {
  if (s.okres || s.koniecSezonu) return;
  const t = dzisiaj(s)?.typ;
  if (t === "mecz" || t === "puchar") odnowaPrzedMeczem(s, intensywnosc(s).zmeczenie);
}
function* dalejDzienRdzen(s: StanGry): Generator<string, boolean, undefined> {
  const osoby = Object.values(s.zawodnicy ?? {}); // jedna lista dla strażników (żaden z nich nie dodaje ani nie usuwa zawodników)
  zapewnijUmiejetnosci(s, osoby); zarejestrujFormacjeWlasne(s); // umiejętności szczegółowe (nowi zawodnicy, zmiany z edytora) + własne formacje
  try { zapewnijLudziSwiata(s); } catch { /* łatka 1.6.7: ludzie świata (nowa liga / stary zapis) — przed strażnikiem DNA */ }
  try { ujednolicOsoby(s); } catch { /* unikalność imion i nazwisk nowych osób dnia (osobyGenerowane/unikalnosc) */ }
  zapewnijDna(s as any, osoby); // 2.1.19: strażnik imion sesji 7 (strazImion) wyłączony — zmieniał imiona istniejących osób; unikalność: ujednolicOsoby wyżej. Nowe osoby (juniorzy, transfery, nowi pracownicy) od razu dostają własne DNA wyglądu (dzień bez nowych osób — szybka ścieżka)
  zapewnijBudowe(s, { lista: osoby }); // nowe osoby — wzrost i waga (engine/budowaGra.ts)
  zapewnijBiografie(s, osoby); // generatorKarier: każdy nowy zawodnik (junior, regen, wolny, nowe województwo) dostaje biografię
  przytnijSkrzynke(s); // skrzynka: wspólny limit + ochrona ważnych wiadomości (moduły dodające „na surowo”) — engine/skrzynka.ts
  if (s.koniecSezonu || s.zwolniony) return false;
  yield "osoby-swiata";
  for (const t of synchronizujUrazy(s)) s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: t }); // urazy liczone w dniach
  zakonczMisjeJesliCzas(s); // raporty skautów po realnej liczbie dni
  { const mk = s.kluby[s.mojKlub]; if (mk?.juniorzy) mk.juniorzy = mk.juniorzy.filter((id, i, t) => t.indexOf(id) === i && s.zawodnicy[id]?.klubId === mk.id && !mk.zawodnicy.includes(id)); } // akademia: bez zwolnionych/promowanych (naprawia też stare zapisy)
  migrujAkademie(s); // B7 (2.1.23): umowy i agenci zawodników, których już nie ma w świecie — codziennie, jak przy wczytaniu zapisu (ui/zapis: krok „akademia klubu”); dotąd gra bez przerwy trzymała je do tygodnia akademii (agent bez juniora zużywał los) ≠ zapis
  { const mk = s.kluby[s.mojKlub]; if (mk) { uzupelnijNumery(s, mk); if (mk.rezerwaId && s.kluby[mk.rezerwaId]) uzupelnijNumery(s, s.kluby[mk.rezerwaId]); } } // numery na koszulkach dla nowych zawodników
  s.licznikDni = (s.licznikDni ?? 0) + 1;
  for (const t of dzienBudowy(s, s.okres ? dataOkresu(s) : dataGry(s))) s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: t }); // waga: urlop, uraz, trening, „po weselu”
  try { for (const t of dzienTreningu(s, s.okres ? dataOkresu(s) : dataGry(s))) s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: t }); } catch { /* trening klubowy: obciążenia i raport tygodnia (generatorTreningu/tydzien.ts) */ }
  try { for (const t of [...wiadomosciPogodyDnia(s, s.okres ? dataOkresu(s) : dataGry(s)), komentarzPoMeczuDnia(s)]) if (t) s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: t }); } catch { /* mechanizm pogody (engine/pogoda): pierwszy śnieg, grad, przymrozek, upał, konferencja po meczu */ }
  wydarzeniaZycia(s); // generatorKarier: wydarzenia z życia zawodników (lekko na morale/formę)
  uzgodnij(s, "inne", "dzien-start");
  ofertyRynkuGracza(s, true); // oferty za wystawionych także w okresie przygotowawczym (okno transferowe)
  przetworzNegocjacje(s); dzienPoprawek(s); dzienRynku(s); dzienKontraktow(s); pzpnDzien(s); // dzienPoprawek: przedłużenia, sparingi (zaproszenia), testy z klubów, sieć skautów // Extranet: badania, ITC, potwierdzenia // odpowiedzi klubów/agentów, badania, rejestracje
  uzgodnij(s, "transfery", "rynek-poprawki-pzpn");
  yield "rynek";
  postepBudow(s); // budowy na stadionie idą dzień po dniu
  uzgodnij(s, "budowy", "budowy");
  try { dzienSklepuKibica(s, s.okres ? dataOkresu(s) : dataGry(s)); } catch { /* sklep kibica: sprzedaż dnia, dostawy, zarządca, akcje */ }
  uzgodnij(s, "sklep", "sklep-dzien");
  try { for (const t of dzienWydarzenKlubu(s, s.okres ? dataOkresu(s) : dataGry(s))) s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: t }); } catch { /* łowca B3: opłatek w grudniu, plebiscyty w styczniu */ }
  try { dzienSponsorow(s, s.okres ? dataOkresu(s) : dataGry(s)); } catch (e) { if (typeof console !== "undefined") console.warn("generatorSponsorow:", e); }
  uzgodnij(s, "sponsorzy", "sponsorzy-dzien");
  yield "sponsorzy";
  try { dzienMurawy(s, s.okres ? dataOkresu(s) : dataGry(s)); } catch (e) { console.warn("murawa:", e); } // murawa dnia — PRZED meczem (koszenie, plandeki, odśnieżanie, polewanie; ocena po meczu następnego dnia)
  uzgodnij(s, "obiekt", "murawa");
  try { dzienSprzetu(s, s.okres ? dataOkresu(s) : dataGry(s)); } catch { /* generatorKorkow (#1156): wiadomości sprzętowe (kontrakty butowe, pęcherze, szczęśliwe buty) */ }
  try { pucharyKrajuDzien(s, s.okres ? dataOkresu(s) : dataGry(s)); } catch { /* puchary kraju — tylko wiadomości i archiwum */ }
  try { uefaDzien(s, s.okres ? dataOkresu(s) : dataGry(s)); } catch { /* puchary europejskie: losowania, mecze (także klubu gracza), premie */ }
  try { superpucharUefaDzien(s, s.okres ? dataOkresu(s) : dataGry(s)); } catch { /* paczka P3: Superpuchar UEFA (obrońca LM – obrońca LE, sierpień) */ }
  uzgodnij(s, "nagrody", "puchary-uefa-dzien");
  yield "puchary";
  rezyserDnia(s); // reżyser wydarzeń: afery, zarząd, finanse, sponsorzy, kibice, świat (generatorWydarzen/)
  uzgodnij(s, "inne", "rezyser");
  yield "rezyser";
  zycieKlubuDnia(s); // studio życia klubu: ludzie, sprawy dnia, zebrania, decyzje (generatorZyciaKlubu/)
  try { kibiceDzien(s); } catch (e) { console.warn("zaufanieKibicow:", e); } // punkt 43: zaufanie kibiców — powrót do równowagi, ceny, transfery, pamięć (engine/zaufanieKibicow)
  try { trudnoscDzien(s); } catch (e) { console.warn("trudnosc:", e); } // poziom trudności (#1159): skala zmian zaufania zarządu, cel, media, pamięć kibiców, asystent (engine/trudnosc)
  uzgodnij(s, "inne", "zycie-klubu");
  yield "zycie-klubu";
  try { dzienSztabu(s, s.okres ? dataOkresu(s) : dataGry(s), !s.okres && dzisiaj(s).typ === "mecz"); } catch (e) { zglosBladSztabu(e); /* sztab i personel (generatorSztabu/): urodziny, kursy, odprawa, typer, spory, kuszenie, kontrola licencyjna */ }
  try { dzienWakatowSztabu(s); } catch (e) { console.warn("wakaty sztabu:", e); } // wakat etatu wymaganego licencją: termin, kara co 4 tygodnie, dyrektor sportowy
  try { dzienStatystykLigowych(s); } catch { /* statystyki ligowe: rozliczenie planów rozwoju, raport dyrektora sportowego (engine/statystykiLigowe) */ }
  uzgodnij(s, "sztab", "zycie-sztab");
  yield "sztab";
  dodatkiDnia(s); // engine/dodatkiDnia: urodziny (wiek z daty), fair play na koniec sezonu, piłka kobieca w tle
  reprezentacjeDnia(s); // kadry PZPN: powołania, mecze, tabele, ranking FIFA (generatorReprezentacji/)
  uzgodnij(s, "inne", "reprezentacje");
  yield "reprezentacje";
  swiatReprezentacjiDnia(s); // świat reprezentacji (generatorSwiataReprezentacji/) — po kadrach PZPN (lustro wyników Polski)
  try { const pt = s.okres ? null : planTygodnia(s), d0 = Math.min(s.dzien ?? 0, 6); smaczkiBDnia(s); futsalPlazaDnia(s, { mecz11: pt?.[d0]?.typ === "mecz", mecz11Jutro: pt?.[d0 + 1]?.typ === "mecz" }); } catch (e) { if ((globalThis as { __smaczkiScisle?: boolean }).__smaczkiScisle) throw e; } // 2.0.6 B (engine/smaczkiB, engine/futsalPlaza)
  try { przepisyKadroweDnia(s); } catch (e) { console.warn("przepisyKadrowe:", e); } // punkt 43: zgody 14/15-latków, przyjęcia do akademii, wypożyczenia (gwarancja minut, raporty), pensje miesięczne
  uzgodnij(s, "transfery", "przepisy-kadrowe");
  yield "przepisy-kadrowe";
  // Przerwa zimowa: po rundzie jesiennej, przed pierwszym tygodniem wiosny — okres zimowy (urlop + przygotowania).
  const pol = polowaLigi(s, undefined, ileKolejek(s));
  if (!s.okres && s.kolejka === pol && (s.dzien ?? 0) === 0 && s.zimaSezon !== s.sezon) { s.zimaSezon = s.sezon; rozpocznijOkres(s, "zima"); }
  uzgodnij(s, "inne", "swiat-repr");
  if (s.okres) {
    if (s.kursLicencji && (s.licznikDni ?? 0) % 7 === 0) { const t = tydzienKursu(s); if (t) s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: t }); } // SIL-084: kurs trwa też w przerwie
    const dzO = dataOkresu(s);
    // B3: runda pucharu w swoim dniu pucharowym, choć ten wypada jeszcze w okresie (sparing tego dnia ustępuje meczowi o stawkę)
    const dPP = dzienPucharuWOkresie(s, dzO);
    if (dPP) for (const sp of s.okres.sparingi) if (sp.dzien === s.okres.dzien && !sp.wynik && !sp.odwolany) sp.odwolany = "koliduje z meczem pucharowym";
    const zimowa = dPP ? !!terminZimowyPucharu(s) : false;
    const wPP = dPP ? rozegrajRundePucharuDnia(s) : null;
    if (wPP && zimowa && s.puchar) (s.puchar as PucharZima).zimaGrano = s.sezon * 100 + s.kolejka; // kolejka wiosny bez tej rundy
    const r = dzienOkresu(s);
    uzgodnij(s, "inne", "okres");
    if (dPP && wPP) zapiszRaport(s, dPP, [...wPP, ...(r?.wpisy ?? [])]);
    else if (r) zapiszRaport(s, { idx: 0, nazwa: nazwaDnia(dzO), data: dzO, typ: "wolne", tytul: r.tytul, ikona: r.ikona }, r.wpisy);
    if (!s.okres) {
      // koniec okresu przygotowawczego: tydzień meczowy rusza od następnego dnia (bez cofania kalendarza).
      // testy-gry: okres kończy się zwykle W TRAKCIE dnia z raportem (r) — wtedy dzO już minął i tydzień rusza od dzO+1;
      // wcześniej poprawka działała tylko bez raportu, więc kalendarz cofał się do poniedziałku (dni powtarzane 2×).
      const dz0 = s.dzien; s.dzien = 0; s.tydzienPrzerwy = 0; const pon = dataGry(s);
      const nast = nrDnia(dzO) - nrDnia(pon) + (r ? 1 : 0);
      s.dzien = nast > 0 ? Math.min(dzienMeczu(s), nast) : (dz0 ?? 0);
    }
    return s.relacjaPuchar?.licznik === s.licznikDni; // sparing rozegrany dziś — pokaż relację
  }
  const d = dzisiaj(s);
  uzgodnij(s, "inne", "reprezentacje-okres");
  if (d.typ === "mecz") {
    zagrajKolejke(s);
    // Mecz oglądany na żywo nie odbył się (walkower / przełożenie) — scenariusz przepada.
    if (s.meczLive) { s.meczLive = undefined; s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: "⚠ Mecz obejrzany na żywo nie został zaliczony — decyzja wydziału gier (walkower / przełożenie). Sprawdź wiadomości." }); }
    { const wM = wynikMojejKolejki(s); zapiszRaport(s, d, ["Mecz rozegrany — szczegóły w relacji i wiadomościach.", ...(wM ? wpisyPrzepisowMeczu(wM) : [])]); }
    poMeczuLigowym(s, d);
    return true;
  }
  if (d.typ === "zalegly" && d.zalegly) { // [rozgrywki] 2.1.22 (d2, etap 1B): zaległy mecz ligowy klubu gracza (szybka symulacja albo obejrzany na żywo)
    const zLive = !!s.meczLive;
    const w = rozegrajZalegle(s, d.data, undefined, d.zalegly)[0];
    zapiszDzienZaleglegoGracza(s, d.data);
    s.meczLive = undefined;
    if (w) {
      const uS = w.dom === s.mojKlub; const moje = uS ? w.gd : w.gg, ich = uS ? w.gg : w.gd;
      s.ostatnieOceny = [...s.taktyka.sklad, ...(w.zdarzenia ?? []).filter((e) => e.typ === "zmiana" && e.klubId === s.mojKlub && !s.taktyka.sklad.includes(e.zawodnikId)).map((e) => e.zawodnikId)].map((id) => ({ id, ocena: s.zawodnicy[id]?.ocenaMeczu ?? 0 })); w.oceny = s.ostatnieOceny.map((o) => ({ ...o, ocena: Math.round(o.ocena * 10) / 10 }));
      const nazwa = `Zaległy mecz ${d.zalegly.kolejka + 1}. kolejki`;
      s.relacjaPuchar = { w, nazwa, licznik: (s.licznikDni ?? 0), sezon: s.sezon };
      generujKonferencje(s, moje, ich, false, w);
      s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: `📋 ${nazwa}: ${s.kluby[w.dom]?.nazwa} ${w.gd}:${w.gg} ${s.kluby[w.gosc]?.nazwa}${zLive ? " (obejrzany na żywo)" : ""}.` });
      zapiszRaport(s, d, [`📋 ${nazwa}: ${s.kluby[w.dom]?.nazwa} ${w.gd}:${w.gg} ${s.kluby[w.gosc]?.nazwa}${zLive ? " (obejrzany na żywo)" : ""}.`, "Relacja, oceny i konferencja — zakładka Mecze; wynik już w tabeli.", ...wpisyPrzepisowMeczu(w)]);
      s.dzien = (s.dzien ?? 0) + 1;
      return true;
    }
    zapiszRaport(s, d, ["Zaległy mecz nie odbył się."]); s.dzien = (s.dzien ?? 0) + 1; return false;
  }
  let wpisy: string[] = [];
  if (d.akt) { wpisy = wykonajAktywnosc(s, d.akt, () => treningDnia(s, d)); if (d.akt.rodzaj !== "trening") s.treningiDni = Math.min(3, (s.treningiDni ?? 0) + 1); } // dzień bez treningu nie „dolicza się" przy meczu
  else if (d.typ === "regeneracja") wpisy = [...(generatorTreninguAktywny() ? opisDniaBezTreningu(s, d, planTygodnia(s)) : []), ...raportMedyczny(s)];
  else if (d.typ === "trening") wpisy = treningDnia(s, d);
  else if (d.typ === "puchar" && moznaPuchar(s) && s.puchar && s.puchar.grano !== s.sezon * 100 + s.kolejka) {
    // Mecz pucharowy rozgrywany w swoim dniu (środa) — jak mecz ligowy: szybka symulacja albo wcześniej obejrzany na żywo.
    const wp = rozegrajRundePucharuDnia(s);
    if (wp) {
      zapiszRaport(s, d, wp);
      s.dzien = (s.dzien ?? 0) + 1;
      return true;
    }
    wpisy = ["Mecz pucharowy nie odbył się."];
  }
  else if (d.typ === "puchar" && rundaPucharuAI(s)) wpisy = ["🏆 Kolejna runda pucharu (bez naszego udziału) — wyniki w zakładce Puchary."];
  else if (d.typ === "puchar") wpisy = s.meczLivePuchar ? [`🏆 Mecz pucharowy obejrzany na żywo: ${s.kluby[s.meczLivePuchar.dom.klubId]?.nazwa} ${s.meczLivePuchar.gd}:${s.meczLivePuchar.gg} ${s.kluby[s.meczLivePuchar.gosc.klubId]?.nazwa}${s.meczLivePuchar.karne ? ` (karne ${s.meczLivePuchar.karne.d.filter(Boolean).length}:${s.meczLivePuchar.karne.g.filter(Boolean).length})` : ""} — wynik trafi do drabinki razem z kolejką.`] : ["Mecz pucharowy zostanie rozegrany w ramach tej kolejki — wynik w wiadomościach po weekendzie."];
  else if (d.typ === "europa") wpisy = s.relacjaPuchar?.licznik === s.licznikDni ? [`⭐ ${s.relacjaPuchar.nazwa}: ${s.kluby[s.relacjaPuchar.w.dom]?.nazwa} ${s.relacjaPuchar.w.gd}:${s.relacjaPuchar.w.gg} ${s.kluby[s.relacjaPuchar.w.gosc]?.nazwa}.`, "Relacja, oceny i konferencja — zakładka Mecze; tabele i drabinki — Puchary › Europejskie puchary.", ...wpisyPrzepisowMeczu(s.relacjaPuchar.w)] : ["⭐ Dzień meczu europejskiego — wynik w wiadomościach."];
  else if (d.typ === "odprawa") wpisy = [...(generatorTreninguAktywny() ? opisDniaBezTreningu(s, d, planTygodnia(s)) : []), `Skład na mecz: ${s.taktyka.sklad.length}/11 · formacja ${s.taktyka.formacja} · nastawienie ${({ autobus: "autobus", obronne: "obronne", zrownowazone: "zrównoważone", ofensywne: "ofensywne" } as Record<string, string>)[s.taktyka.nastawienie] ?? s.taktyka.nastawienie}.`, s.taktyka.auto ? "Asystent ustawi skład automatycznie." : "Skład ustawiony ręcznie — sprawdź go przed meczem."];
  else wpisy = ["Spokojny dzień w klubie."];
  zapiszRaport(s, d, wpisy);
  if (s.niedzielaPo) { s.niedzielaPo = undefined; s.dzien = 0; return s.relacjaPuchar?.licznik === s.licznikDni; } // 2.2.0: po niedzieli poniedziałek następnego tygodnia (kolejki albo przerwy)
  s.dzien = (s.dzien ?? 0) + 1;
  if ((s.tydzienPrzerwy ?? 0) > 0 && s.dzien >= 7) { s.tydzienPrzerwy = (s.tydzienPrzerwy ?? 1) - 1; s.dzien = 0; } // koniec tygodnia przerwy reprezentacyjnej
  return s.relacjaPuchar?.licznik === s.licznikDni; // sparing w tygodniu — relacja w zakładce Mecze
}
/** Po meczu ligowym Twojej drużyny: nowy tydzień (kolejna kolejka), start przerwy zimowej po ostatnim meczu rundy jesiennej,
 *  tygodnie przerwy reprezentacyjnej przed następną kolejką. Wspólne dla dnia meczowego i meczu rozegranego przy zmianie klubu. */
function poMeczuLigowym(s: StanGry, d: Dzien) {
  s.dzien = 0; s.niedzielaPo = undefined; // nowy tydzień zaczyna się od poniedziałku (kolejna kolejka)
  // Ostatni mecz rundy jesiennej → przerwa zimowa zaczyna się od razu (urlop od następnego dnia). Wcześniej kalendarz
  // pokazywał najpierw tydzień wiosennej kolejki (marzec), a dni między ostatnim meczem a startem okresu znikały.
  if (!s.okres && !s.koniecSezonu && s.kolejka === polowaLigi(s, undefined, ileKolejek(s)) && s.zimaSezon !== s.sezon) {
    s.zimaSezon = s.sezon; rozpocznijOkres(s, "zima");
    const o = s.okres as { start: string; dniUrlopu: number } | undefined;
    if (o) { const nast = new Date(d.data); nast.setDate(nast.getDate() + 1); const luka = nrDnia(new Date(o.start)) - nrDnia(nast);
      if (luka > 0) { o.start = nast.toISOString(); o.dniUrlopu += luka; } // przerwa dłuższa: urlop od dnia po meczu
      else if (luka < 0) { // runda jesienna skończyła się później niż typowy start przerwy: okres krótszy (najpierw urlop, min. 3 dni), bez cofania kalendarza
        const o2 = o as { start: string; dniUrlopu: number; dniPrzygotowan: number }; let zbyt = -luka;
        const zU = Math.min(zbyt, Math.max(0, o2.dniUrlopu - 3)); o2.dniUrlopu -= zU; zbyt -= zU;
        o2.dniPrzygotowan = Math.max(7, o2.dniPrzygotowan - zbyt); o2.start = nast.toISOString();
      } }
  }
  s.przerwaPoZmianieKlubu = undefined; s.tydzienPrzerwy = tygodniePrzerwyPrzedKolejka(s); // okno FIFA przed następną kolejką → tygodnie treningowe bez ligi
  if (s.tydzienPrzerwy) { const nast = dzisiaj(s).data; const wznow = new Date(nast); wznow.setDate(wznow.getDate() + 7 * s.tydzienPrzerwy);
    s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: `🌍 Przerwa na mecze reprezentacji (okno FIFA) — liga pauzuje ${s.tydzienPrzerwy === 1 ? "tydzień" : `${s.tydzienPrzerwy} tygodnie`}. Kadrowicze wyjeżdżają na zgrupowania, reszta zespołu trenuje w klubie; następna kolejka w tygodniu od ${fmtData(wznow)}.` }); }
  if (d.idx === 5 && !s.okres && !s.koniecSezonu) { const pon = new Date(d.data); pon.setDate(pon.getDate() - 5); s.niedzielaPo = kluczDnia(pon); s.dzien = 6; } // 2.2.0: mecz w sobotę → jutro niedziela, dopiero potem nowy tydzień
}

/** Zmiana klubu w trakcie sezonu (oferta pracy, przejęcie klubu po zwolnieniu). Numer kolejki jest wspólny dla wszystkich
 *  lig, ale każda liga ma własne daty kolejek (Ekstraklasa wznawia wiosnę wcześniej niż I liga, II liga później, niższe ligi
 *  jeszcze inaczej). Wcześniej data liczyła się od razu z terminarza nowej ligi: przejście z I ligi do Ekstraklasy w tygodniu
 *  19. kolejki cofało kalendarz o tydzień (dni grane drugi raz), a do II ligi — przeskakiwało dwa tygodnie.
 *  Teraz nowy klub przejmujesz w tym samym dniu: tydzień kolejki nowej ligi jeszcze przed Tobą → dni treningowe do jego
 *  startu; jesteś w jego środku → ten sam dzień tygodnia; mecz nowej drużyny w tej kolejce już się odbył (w jej terminarzu)
 *  → rozegrał go asystent przed Twoim przyjściem, a Ty zaczynasz od następnej kolejki. */
export function wyrownajKalendarzPoZmianieKlubu(s: StanGry, nrPrzed: number): void {
  s.tydzienPrzerwy = 0; s.przerwaPoZmianieKlubu = undefined; s.dzien = 0; s.niedzielaPo = undefined;
  const liga = () => s.ligi[(s.kluby[s.mojKlub]?.poziom ?? 1) - 1]?.nazwa ?? "liga";
  const zagrane: number[] = []; let ostatniMecz: Date | null = null;
  // ligi o różnej długości (np. 34 i 30 kolejek) rozjeżdżają się w kalendarzu o kilka tygodni — tyle kolejek nadrabia asystent
  for (let g = 0; g < 60 && !s.koniecSezonu && !s.zwolniony; g++) {
    if (s.okres) {
      const o = s.okres;
      if (nrDnia(new Date(o.start)) + dniRazem(o) <= nrPrzed) { s.okres = undefined; s.dzien = 0; continue; } // przerwa zimowa nowego klubu już minęła
      // przerwa zimowa trwa — od dnia przejęcia: urlop krótszy, przygotowania min. tydzień, bez cofania kalendarza
      let luka = nrPrzed - nrDnia(dataOkresu(s));
      if (luka > 0) { const st = new Date(o.start); st.setDate(st.getDate() + luka); o.start = st.toISOString();
        const zU = Math.min(luka, Math.max(0, o.dniUrlopu - o.dzien)); o.dniUrlopu -= zU; luka -= zU;
        o.dniPrzygotowan = Math.max(7, o.dniPrzygotowan - luka); }
      break;
    }
    if (s.kolejka >= ileKolejek(s)) { // krótszy terminarz ligi nowego klubu: jej sezon już się skończył
      s.koniecSezonu = true;
      s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: `🏁 ${liga()} rozegrała już wszystkie kolejki tego sezonu — z nowym klubem zaczynasz od przygotowań do następnego.` });
      przygotujBarazeGracza(s);
      break;
    }
    s.dzien = 0; s.niedzielaPo = undefined;
    const roz = nrPrzed - nrDnia(dataGry(s)); // dni od poniedziałku tygodnia kolejki (z ew. tygodniami przerwy) do „dziś”
    if (roz < 0 && -roz > 21 && !s.tydzienPrzerwy && s.kolejka >= polowaLigi(s, undefined, ileKolejek(s)) && s.zimaSezon !== s.sezon) {
      // liga nowego klubu jest już po przerwie zimowej w swoim terminarzu, a Ty jeszcze nie — przerwa zimowa z nowym klubem od dziś
      // do tygodnia jego najbliższej kolejki (urlop + przygotowania, min. 2 tygodnie przygotowań), zamiast kilkunastu „pustych” tygodni
      const st = dataGry(s); st.setDate(st.getDate() + roz); // „dziś” — liczone przed startem okresu (potem dataGry zwraca datę okresu)
      s.zimaSezon = s.sezon; rozpocznijOkres(s, "zima");
      const okr = s.okres as import("./okres").Okres | undefined; // rozpocznijOkres ustawia okres — TS zawęża s.okres do never
      if (okr) { const o = okr; o.start = st.toISOString(); o.dzien = 0;
        o.dniPrzygotowan = Math.min(Math.max(14, o.dniPrzygotowan), -roz); o.dniUrlopu = -roz - o.dniPrzygotowan; s.dzien = 0; }
      break;
    }
    if (roz === -1) { const pon = dataGry(s); pon.setDate(pon.getDate() - 7); s.niedzielaPo = kluczDnia(pon); s.dzien = 6; break; } // 2.2.0: przejęcie w niedzielę — tydzień nowej ligi rusza jutro
    if (roz < 0) { // liga nowego klubu gra tę kolejkę później — tygodnie treningowe, bez meczu ligowego
      const t = Math.ceil(-roz / 7); s.tydzienPrzerwy = (s.tydzienPrzerwy ?? 0) + t; s.przerwaPoZmianieKlubu = true; s.dzien = roz + 7 * t;
      const kol = new Date(dzisiaj(s).data); kol.setDate(kol.getDate() + 7 * s.tydzienPrzerwy - s.dzien);
      s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: `📅 ${liga()} gra ${s.kolejka + 1}. kolejkę dopiero w tygodniu od ${fmtData(kol)} — do tego czasu poznajesz drużynę na treningach.` });
      break;
    }
    const dm = s.tydzienPrzerwy ? 99 : dzienMeczu(s);
    if (roz <= Math.min(6, dm)) { s.dzien = roz; break; }
    if (s.tydzienPrzerwy) { s.tydzienPrzerwy--; continue; } // tydzień przerwy reprezentacyjnej już minął
    // mecz nowej drużyny w tej kolejce był w jej terminarzu przed dniem przejęcia — prowadzi go asystent
    s.dzien = dm; const d = dzisiaj(s); zagrane.push(s.kolejka + 1); ostatniMecz = d.data;
    zagrajKolejke(s); s.meczLive = undefined;
    poMeczuLigowym(s, d);
  }
  if (zagrane.length && ostatniMecz) s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: `📅 ${liga()}: ${zagrane.length > 1 ? `kolejki ${zagrane[0]}–${zagrane[zagrane.length - 1]} odbyły się` : `${zagrane[0]}. kolejka odbyła się`} (ostatnia ${fmtData(ostatniMecz)}) jeszcze przed Twoim przyjściem — drużynę prowadził asystent; wyniki w wiadomościach i tabeli. Ty prowadzisz zespół od następnej kolejki.` });
}
ustawHakKalendarzaZmianyKlubu(wyrownajKalendarzPoZmianieKlubu);

/** Przeskocz do dnia meczu (pozostałe dni treningowe wykonują się w tle). */
export function doMeczu(s: StanGry) {
  let g = 0;
  if (czasNaPrzelom(s)) dalejDzien(s); // łatka 1.14: „Do meczu” po ostatniej kolejce — najpierw przełom sezonu
  if (s.okres) { while (s.okres && !dzienPucharuDzisWOkresie(s) && g++ < 200) dalejDzien(s); return; } // 2.1.26: stop w dniu pucharowym okresu
  while (dzisiaj(s).typ !== "mecz" && g++ < 8 + 7 * Math.max(0, s.tydzienPrzerwy ?? 0)) dalejDzien(s);
}

// ——— Przewijanie kalendarza (wiele dni naraz) — z inteligentnym zatrzymaniem na ważnych wydarzeniach ———
export interface OpcjePrzewijania {
  dni: number;                 // ile dni maksymalnie przewinąć
  mecze: boolean;              // true = mecze rozgrywane automatycznie (symulacja); false = stop w dniu Twojego meczu
  stopKontuzja: boolean;       // nowa kontuzja w Twojej kadrze
  stopOferta: boolean;         // nowa oferta za Twojego zawodnika / oferta pracy dla trenera
  stopNegocjacje: boolean;     // negocjacje czekają na Twoją decyzję
  stopOkres: boolean;          // początek/koniec okresu przygotowawczego (start rozgrywek, przerwa zimowa)
}
export const DOMYSLNE_PRZEWIJANIE: OpcjePrzewijania = { dni: 7, mecze: false, stopKontuzja: true, stopOferta: true, stopNegocjacje: true, stopOkres: true };
export interface WynikPrzewijania { dni: number; mecze: number; powod?: string; dzienne: { data: string; tytul: string; ikona: string }[]; wiadomosci: string[] }

/** Data „dzisiaj" w kalendarzu (sezon albo okres przygotowawczy). */
export function dataBiezaca(s: StanGry): Date { return s.okres ? dataOkresu(s) : dzisiaj(s).data; }

/** Ile dni do wskazanej daty (≥0). */
export function dniDo(s: StanGry, cel: Date): number {
  const a = dataBiezaca(s); const d0 = new Date(a.getFullYear(), a.getMonth(), a.getDate()).getTime();
  const d1 = new Date(cel.getFullYear(), cel.getMonth(), cel.getDate()).getTime();
  return Math.max(0, Math.round((d1 - d0) / 86400000));
}
/** Ile dni do najbliższego meczu Twojej drużyny (ligowego lub pucharowego). */
export function dniDoMeczu(s: StanGry): number | null {
  if (s.okres) return null;
  if (s.niedzielaPo && !s.koniecSezonu) { const j = dniDoMeczu({ ...s, niedzielaPo: undefined, dzien: 0 }); return j == null ? null : j + 1; }
  const plan = planTygodnia(s); const d = dzisiaj(s);
  for (const p of plan) if (p.idx >= d.idx && (p.typ === "mecz" || p.typ === "zalegly" || p.typ === "europa" || (p.typ === "puchar" && meczPucharuGracza(s)))) return p.idx - d.idx;
  return null;
}

/** Przewiń kalendarz o kilka dni. Każdy dzień wykonuje się normalnie (treningi wg planu, regeneracja, negocjacje, budowy),
 *  a przewijanie zatrzymuje się, gdy wydarzy się coś, co wymaga Twojej decyzji. */
export function przewin(s: StanGry, o: OpcjePrzewijania): WynikPrzewijania {
  const w: WynikPrzewijania = { dni: 0, mecze: 0, dzienne: [], wiadomosci: [] };
  const mojaKadra = () => s.kluby[s.mojKlub]?.zawodnicy ?? [];
  const kontuzjowani = () => new Set(mojaKadra().filter((id) => (s.zawodnicy[id]?.kontuzja ?? 0) > 0));
  const czekajace = () => (s.negocjacje ?? []).filter((n) => czekaNaCiebie(n, s)).length;
  const wiad0 = s.wiadomosci[0]; // SIL-074: znacznik najnowszej wiadomości (lista jest przycinana, więc jej długość nie mówi, ile przybyło)
  for (let i = 0; i < Math.min(o.dni, 120); i++) {
    if (czasNaPrzelom(s)) { const p = przelomSezonuMenedzera(s); w.dni++; w.powod = `🗓 Nowy sezon ${s.sezon}/${String((s.sezon + 1) % 100).padStart(2, "0")} — awanse i spadki rozliczone.${p?.wpisy[0] ? ` ${p.wpisy[0]}` : ""}`; break; } // łatka 1.14: przewijanie przechodzi przez przełom sezonu
    if (s.zwolniony) { w.powod = "🚪 Jesteś bez klubu — przewijanie zatrzymane."; break; }
    if (!s.okres) {
      const d = dzisiaj(s);
      if (!o.mecze && d.typ === "mecz") { w.powod = "⚽ Dzień meczu — zagraj na żywo albo rozegraj sam."; break; }
      if (!o.mecze && d.typ === "zalegly" && !s.meczLive) { w.powod = "⚽ Zaległy mecz ligowy — zagraj na żywo albo rozegraj sam."; break; }
      if (!o.mecze && d.typ === "europa" && !s.meczLiveUefa) { w.powod = "⭐ Mecz europejski Twojej drużyny — zagraj na żywo albo przejdź dalej."; break; }
      if (!o.mecze && d.typ === "puchar" && meczPucharuGracza(s) && !s.meczLivePuchar) { w.powod = "🏆 Mecz pucharowy Twojej drużyny — zagraj na żywo albo przejdź dalej."; break; }
    } else if (!o.mecze && dzienPucharuDzisWOkresie(s) && !s.meczLivePuchar) { w.powod = "🏆 Mecz pucharowy Twojej drużyny (jeszcze w okresie przygotowawczym) — rozegraj go „Dalej”."; break; // 2.1.26
    }
    const k0 = kontuzjowani(), of0 = s.oferty.length, ot0 = (s.ofertyTrenera ?? []).length, n0 = czekajace(), okres0 = !!s.okres, dec0 = decyzjeRezysera(s).length, dz0 = decyzjeZycia(s).length;
    const dzien = s.okres ? null : dzisiaj(s);
    const mecz = dalejDzien(s);
    w.dni++; if (mecz) w.mecze++;
    const r = s.raportyDni?.[0]; if (r) w.dzienne.push({ data: r.data, tytul: r.tytul, ikona: r.ikona });
    if (o.stopKontuzja) { const nowe = [...kontuzjowani()].filter((id) => !k0.has(id)); if (nowe.length) { w.powod = `🤕 Kontuzja: ${nowe.map((id) => `${imieINazwisko(s.zawodnicy[id])} (${s.zawodnicy[id].kontuzja} kol.)`).join(", ")}.`; break; } }
    if (o.stopOferta && s.oferty.length > of0) { w.powod = "💰 Nowa oferta za Twojego zawodnika — sprawdź Transfery."; break; }
    if (o.stopOferta && (s.ofertyTrenera ?? []).length > ot0) { w.powod = "📞 Oferta pracy dla Ciebie od innego klubu."; break; }
    if (o.stopNegocjacje && czekajace() > n0) { w.powod = "✉️ Negocjacje czekają na Twoją decyzję."; break; }
    if (o.stopNegocjacje && decyzjeRezysera(s).length > dec0) { w.powod = `📌 ${decyzjeRezysera(s).at(-1)?.decyzja.tytul ?? "Sprawa"} — czeka na Twoją decyzję (karta „Do decyzji” w zakładce Klub).`; break; }
    if (o.stopNegocjacje && decyzjeZycia(s).length > dz0) { w.powod = `📌 ${decyzjeZycia(s).at(-1)?.decyzja.tytul ?? "Sprawa klubu"} — czeka na Twoją decyzję (Więcej → Życie klubu).`; break; }
    if (o.stopOkres && okres0 !== !!s.okres) { w.powod = s.okres ? "❄️ Przerwa w rozgrywkach — zaczyna się okres przygotowawczy." : "🏟 Koniec przygotowań — startują rozgrywki!"; break; }
    if (mecz && !o.mecze) break;
    void dzien;
  }
  { const i0 = wiad0 ? s.wiadomosci.indexOf(wiad0) : -1; w.wiadomosci = (i0 >= 0 ? s.wiadomosci.slice(0, i0) : s.wiadomosci).map((x) => x.tekst).slice(0, 12); }
  return w;
}
