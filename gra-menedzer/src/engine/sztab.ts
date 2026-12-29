// Sztab szkoleniowy KAŻDEGO klubu (Ekstraklasa→B klasa, oba województwa) — specjaliści działają jak piłkarze:
// mają kontrakt (zawodowy/półprofesjonalny/amator wg szczebla), wiek, wygasającą umowę i rynek wolnych.
// Po wygaśnięciu bez przedłużenia odchodzą (wracają na rynek), a klub zatrudnia kogoś nowego.
import { los, losInt, rnd, szansa, wybierz } from "./losuj";
import { IMIONA, NAZWISKA } from "../data/nazwy";
import { NARODOWOSCI } from "../data/narodowosci";
import { jezykKraju } from "./jezyki";
import type { Klub, KontraktTyp, Pracownik, RolaSztabu, StanGry } from "./types";
import { kosztSieciNaKolejke } from "./poprawkiGracza/siecSkautow";
import { imieINazwisko } from "./odmiana";
import { dnaOsoby } from "./dna"; // Z7
import { bezImiennika } from "./osobyGenerowane/bariera";
import { budzetKlubu } from "./generatorFinansow/budzet";
import { pokrycieSystemu } from "./generatorFinansow/rownowaga";
import { KOSZTY_TYP, skalaGT, zPoziomu } from "./generatorFinansow/stawki";

// Lokalne odpowiedniki reguł z swiat.ts (świadomie niezależne — sztab nie importuje swiat, by uniknąć cyklu).
function noweIdSz(s: StanGry): string { s.licznikId++; return `sz${s.licznikId.toString(36)}`; }
/** Typ kontraktu wg szczebla — identycznie jak u piłkarzy (kontraktTyp w swiat.ts). */
function kontraktTyp(poziom: number): KontraktTyp { return poziom <= 3 ? "zawodowy" : poziom <= 6 ? "polprofesjonalny" : "amator"; }
/** Długość umowy wg szczebla — jak u piłkarzy (dlugoscKontraktu w swiat.ts, bez modyfikatora wieku). */
/** SIL-005: ostatni sezon umowy na `lata` sezonów (jak koniecUmowy w swiat.ts — bez importu, by nie tworzyć cyklu modułów). */
function koniecUmowy(s: { sezon: number; kolejka?: number; koniecSezonu?: boolean }, lata: number): number {
  const L = Math.max(1, Math.min(5, Math.round(lata)));
  return s.koniecSezonu ? s.sezon + L : !s.kolejka ? s.sezon + L - 1 : s.sezon + Math.min(L, 4);
}
function dlugoscKontraktu(poziom: number): number { return poziom <= 3 ? losInt(1, 4) : poziom <= 6 ? losInt(1, 3) : losInt(1, 2); }

export const ROLE_SZTABU: { rola: RolaSztabu; nazwa: string; opis: string; ikona: string }[] = [
  { rola: "asystent", nazwa: "Asystent trenera", opis: "Szybszy rozwój zawodników i lepsze ustawienia.", ikona: "📋" },
  { rola: "bramkarzy", nazwa: "Trener bramkarzy", opis: "Pewniejsza obrona i rozwój bramkarzy.", ikona: "🧤" },
  { rola: "fizjo", nazwa: "Fizjoterapeuta", opis: "Mniej i krótsze kontuzje, szybsza regeneracja.", ikona: "🩹" },
  { rola: "kondycja", nazwa: "Trener przygotowania fiz.", opis: "Mniej zmęczenia w meczu, lepsza kondycja.", ikona: "💪" },
  { rola: "analityk", nazwa: "Analityk", opis: "Lepsze przygotowanie taktyczne do meczu.", ikona: "📊" },
  { rola: "skaut", nazwa: "Skaut", opis: "Sieć skautów wyszukująca talenty z całego świata.", ikona: "🔎" },
];

export const NAZWA_ROLI: Record<RolaSztabu, string> = Object.fromEntries(ROLE_SZTABU.map((r) => [r.rola, r.nazwa])) as Record<RolaSztabu, string>;

// Pensja członka sztabu wg poziomu (1–5) i poziomu klubu (lepsze kluby płacą więcej, ale stać je).
const PENSJA_BAZA = [250, 600, 1400, 3200, 7000]; // zł/kolejkę dla poziomu 1..5 (klub ~III-liga)
export function pensjaSztabu(poziom: number, poziomKlubu: number): number {
  const mnoznikKlub = poziomKlubu <= 1 ? 3.2 : poziomKlubu <= 3 ? 2 : poziomKlubu <= 5 ? 1 : 0.5;
  return Math.max(120, Math.round((PENSJA_BAZA[Math.max(0, Math.min(4, poziom - 1))] * mnoznikKlub) / 10) * 10);
}

/** Które role obsadza klub danego szczebla (wyżej = pełny sztab, amatorzy = tylko podstawa). */
export function roleDlaPoziomu(poziom: number): RolaSztabu[] {
  if (poziom <= 1) return ["asystent", "bramkarzy", "fizjo", "kondycja", "analityk", "skaut"]; // Ekstraklasa
  if (poziom === 2) return ["asystent", "bramkarzy", "fizjo", "kondycja", "analityk", "skaut"]; // I liga
  if (poziom === 3) return ["asystent", "bramkarzy", "fizjo", "kondycja", "analityk"]; // II liga
  if (poziom === 4) return ["asystent", "bramkarzy", "fizjo", "kondycja"]; // III liga
  if (poziom === 5) return ["asystent", "bramkarzy", "fizjo"]; // IV liga
  if (poziom === 6) return ["asystent", "fizjo"]; // V liga / okręgówka
  if (poziom === 7) return ["asystent"]; // klasa A
  return []; // klasa B/C — amatorzy, zwykle bez etatowego sztabu (gracz może zatrudnić)
}

/** Sufit jakości specjalistów dostępnych klubowi danego szczebla. */
function sufitPoziomu(poziomKlubu: number): number {
  return poziomKlubu <= 2 ? 5 : poziomKlubu <= 4 ? 4 : poziomKlubu <= 6 ? 3 : 2;
}

/** Długość kontraktu sztabu/trenera (jak u piłkarzy — wg szczebla klubu). */
export function dlugoscKontraktuSztabu(poziomKlubu: number): number {
  return dlugoscKontraktu(poziomKlubu);
}

/** Nowy specjalista (jak nowy zawodnik): id, wiek, poziom wg sufitu, pensja. `wolny` = bez kontraktu (rynek). */
export function nowyPracownik(s: StanGry, rola: RolaSztabu, poziomKlubu: number, opts: { wolny?: boolean; poziom?: number } = {}): Pracownik {
  const sufit = sufitPoziomu(poziomKlubu);
  const poziom = opts.poziom ?? Math.max(1, Math.min(sufit, Math.round(los(1, sufit + 0.4))));
  const p: Pracownik = {
    id: noweIdSz(s),
    imie: wybierz(IMIONA),
    nazwisko: wybierz(NAZWISKA),
    rola,
    poziom,
    pensja: pensjaSztabu(poziom, poziomKlubu),
    wiek: losInt(32, 62),
    lata: losInt(1, 25),
  };
  // cudzoziemiec w sztabie — częściej w Ekstraklasie i I lidze (osoby wygenerowane)
  const szObcy = opts.wolny ? 0.14 : [0.3, 0.22, 0.15, 0.08, 0.05, 0.03, 0.02, 0.015, 0.01][Math.min(8, poziomKlubu - 1)];
  if (szansa(szObcy)) {
    const nisko = poziomKlubu >= 6;
    const pula = NARODOWOSCI.filter((x) => x.kraj !== "Polska" && (!nisko || ["Ukraina", "Słowacja", "Czechy", "Białoruś"].includes(x.kraj)));
    const n = pula[Math.floor(rnd() * pula.length)] ?? NARODOWOSCI[0];
    p.imie = wybierz(n.imiona); p.nazwisko = wybierz(n.nazwiska); p.kraj = n.kraj;
    Object.assign(p, bezImiennika(p.imie, p.nazwisko, () => wybierz(n.imiona), () => wybierz(n.nazwiska))); // nie imiennik prawdziwej osoby
    p.polski = nisko ? losInt(50, 95) : ["Ukraina", "Słowacja", "Czechy", "Białoruś"].includes(n.kraj) ? losInt(25, 85) : losInt(0, 45);
  }
  else Object.assign(p, bezImiennika(p.imie, p.nazwisko, () => wybierz(IMIONA), () => wybierz(NAZWISKA))); // Polak — nie imiennik prawdziwej osoby
  if (rola === "skaut") p.specjalizacja = wybierz(["młodzież", "seniorzy", "bramkarze", "zagranica", "region"]);
  if (!opts.wolny) {
    p.kontraktTyp = kontraktTyp(poziomKlubu);
    p.kontraktDo = s.sezon + dlugoscKontraktuSztabu(poziomKlubu);
  }
  return p;
}

/** Obsadza sztab klubu (wszystkie role właściwe dla szczebla) — wołane dla KAŻDEGO klubu przy tworzeniu świata. */
export function obsadzSztabKlubu(s: StanGry, klub: Klub): void {
  const role = roleDlaPoziomu(klub.poziom);
  if (!role.length) { klub.sztab = {}; return; }
  const sz: NonNullable<Klub["sztab"]> = {};
  for (const rola of role) {
    // nie każdy niższy klub ma komplet — czasem wakat (realizm amatorskich klubów)
    if (klub.poziom >= 6 && szansa(0.3)) continue;
    sz[rola] = nowyPracownik(s, rola, klub.poziom);
  }
  // Klub przystępuje do sezonu z przyznaną licencją — sztab startowy spełnia kryteria personalne swojego szczebla
  // (Podręcznik Licencyjny PZPN): brakująca rola jest obsadzana, a za niskie kwalifikacje podnoszone do minimum.
  klub.sztab = sz;
  dopelnijWymogiAI(s, klub);
}
/** Klub AI spełnia kryteria personalne swojego szczebla (licencja przyznana): brakująca rola obsadzana, za niskie kwalifikacje
 *  podnoszone do minimum (start klubu; 2.1.20 [sztab] także na przełomie sezonu — następcy po rotacji, awans do wyższej ligi). */
function dopelnijWymogiAI(s: StanGry, klub: Klub): void {
  const wym = wymogiLicencyjne(klub.poziom); if (!wym.length) return;
  const sz = (klub.sztab ??= {});
  for (const w of wym) {
    const p = sz[w.rola] ?? (sz[w.rola] = nowyPracownik(s, w.rola, klub.poziom, { poziom: w.minPoziom }));
    if (p.poziom < w.minPoziom) { p.poziom = w.minPoziom; p.pensja = pensjaSztabu(p.poziom, klub.poziom); }
  }
}
const minimumRoli = (klub: Klub, rola: RolaSztabu) => wymogiLicencyjne(klub.poziom).find((w) => w.rola === rola)?.minPoziom;
/** MODEL GRY (sesja 5, P1; 2.1.25 wg pomiaru S6) — HAK W OBSZARZE FINANSÓW: klub AI nie podpisuje umowy sztabu, na którą
 *  go nie stać. Ten sam silnik co u klubu gracza (rozliczenie.ts ulozPlanGracza → sztabPonadPlan): roczny koszt etatów sztabu
 *  (pensje × kolejki szczebla) po zatrudnieniu ≤ BUDZET_SZTABU_AI_TOLERANCJA × pokrycieSystemu("sztab", plan sztabu bez skali GT).
 *  Dawny próg 2,5 × kasa (2.1.24) dawał zły sygnał: kasa to szum z opóźnieniem — w Ekstraklasie (kasa 0,01–0,05 × przychody)
 *  ciął sztab 33–47% klubów szczebla 1, na szczeblach 6–9 nie działał wcale (S6, 10 sezonów, ziarna 2026 i 7).
 *  Kasa zostaje warunkiem dodatkowym: przy ujemnej — nie ponad minimum licencyjne. Gdy nie stać — kandydat słabszy (niższy
 *  poziom), nie niżej niż minimum licencyjne roli. Zmienia `p` w miejscu (poziom, pensja). Tolerancja ×1,25 — MODEL. */
export const BUDZET_SZTABU_AI_TOLERANCJA = 1.25;
/** Plan sztabu klubu (zł/sezon, bez skali GT) BEZ efektów ubocznych: budzetKlubu zapisuje wejścia planu (s.budzetyWe) przy
 *  pierwszym wołaniu, więc hak zatrudnień wołany wcześniej niż rozliczenie zmieniałby chwilę planu (zapis ≠ gra bez przerwy).
 *  Plan sezonu już ustalony — czytamy go; jeszcze nie — typowy koszt sztabu szczebla (KOSZTY_TYP). */
function planSztabuAI(s: StanGry, klub: Klub): number {
  const we = s.budzetyWe;
  if (we?.sezon === s.sezon && we.k[`${klub.id}|${klub.poziom}`])
    return (budzetKlubu(s, klub).koszty.find((x) => x.kod === "sztab")?.kwota ?? 0) / Math.max(1, skalaGT(s, klub.poziom, "koszty"));
  return zPoziomu(KOSZTY_TYP, klub.poziom)[0];
}
export function dopasujDoBudzetuAI(s: StanGry, klub: Klub, rola: RolaSztabu, p: Pracownik): Pracownik {
  const kol = s.ligi[klub.poziom - 1]?.terminarz.length || 30;
  const inni = Object.entries(klub.sztab ?? {}).reduce((a, [r, x]) => a + (r !== rola && x ? x.pensja : 0), 0);
  const plan = planSztabuAI(s, klub);
  const limit = klub.kasa < 0 ? 0 : BUDZET_SZTABU_AI_TOLERANCJA * pokrycieSystemu("sztab", plan, klub.poziom) / kol;
  const min = Math.max(1, minimumRoli(klub, rola) ?? 1);
  while (p.poziom > min && inni + p.pensja > limit) { p.poziom--; p.pensja = pensjaSztabu(p.poziom, klub.poziom); }
  return p;
}

/** Poziom specjalisty w danej roli (0 = wakat). Tylko klub gracza. */
export function poziomSztabu(s: StanGry, rola: RolaSztabu): number {
  const p = s.kluby[s.mojKlub]?.sztab?.[rola];
  // premia z pełnego personelu (generatorSztabu: drugi asystent, sztab medyczny, dietetyk, skauci, zadania) — cache bez importu
  const bonus = s.personel?.klubId === s.mojKlub ? s.personel.bonus?.[rola] ?? 0 : 0;
  if (!p) return Math.min(1, bonus);
  if (bonus) return Math.min(5, poziomBazowy(s, rola, p) + bonus);
  return poziomBazowy(s, rola, p);
}
function poziomBazowy(s: StanGry, rola: RolaSztabu, p: Pracownik): number {
  // cudzoziemiec słabo mówiący po polsku działa słabiej (chyba że jest tłumacz jego języka); skaut — bez znaczenia
  if (!p.kraj || p.kraj === "Polska" || rola === "skaut" || (p.polski ?? 0) >= 55) return p.poziom;
  const tl = (s.tlumacze ?? []).some((t) => t.jezyki.includes(jezykPracownika(p))) || !!s.tlumacz;
  const f = tl ? 0.9 : 0.55 + ((p.polski ?? 0) / 55) * 0.4;
  return Math.max(1, Math.round(p.poziom * f));
}
/** Język ojczysty członka sztabu (kod). */
export const jezykPracownika = (p: Pracownik): string => jezykKraju(p.kraj);


/** Łączny koszt sztabu na kolejkę (klub gracza). */
export function kosztSztabuNaKolejke(s: StanGry): number {
  const sz = s.kluby[s.mojKlub]?.sztab;
  const personel = s.personel?.klubId === s.mojKlub ? s.personel.kosztKolejki ?? 0 : 0; // pozostały personel (generatorSztabu)
  if (!sz) return kosztSieciNaKolejke(s) + personel;
  return Object.values(sz).reduce((a, p) => a + (p?.pensja ?? 0), 0) + kosztSieciNaKolejke(s) + personel; // + sieć skautów (poprawkiGracza)
}

/** Uzupełnia rynek wolnych specjalistów (bez klubu) do ~14 osób, mieszane role i poziomy. */
export function odswiezRynekSztabu(s: StanGry): void {
  s.sztabWolni ??= [];
  const role = ROLE_SZTABU.map((r) => r.rola);
  let prob = 0;
  while (s.sztabWolni.length < 14 && prob < 80) {
    prob++;
    const rola = wybierz(role);
    const poziomUkl = s.kluby[s.mojKlub]?.poziom ?? 4;
    // rynek ma rozrzut: od słabszych po mocnych (sporadycznie klasa topowa)
    const poziom = Math.max(1, Math.min(5, Math.round(los(1, sufitPoziomu(poziomUkl) + 1))));
    s.sztabWolni.push(nowyPracownik(s, rola, poziomUkl, { wolny: true, poziom }));
  }
}

/** Rynek kandydatów na daną rolę — wolni specjaliści z puli (+ dobór, gdy pusto). Posortowani malejąco jakością. */
export function rynekSztabu(s: StanGry, rola: RolaSztabu): Pracownik[] {
  s.sztabWolni ??= [];
  odswiezRynekSztabu(s);
  const poziomKlubu = s.kluby[s.mojKlub].poziom;
  let kand = s.sztabWolni.filter((p) => p.rola === rola);
  // zawsze pokaż min. 4 opcje
  while (kand.length < 4) { const p = nowyPracownik(s, rola, poziomKlubu, { wolny: true }); s.sztabWolni.push(p); kand.push(p); }
  // pensja pokazywana wg możliwości klubu zatrudniającego
  return kand.map((p) => ({ ...p, pensja: pensjaSztabu(p.poziom, poziomKlubu) })).sort((a, b) => b.poziom - a.poziom);
}

/** Z7 (2.1.26): DNA kandydata z rynku wolnych — to samo na liście rynku (Sztab.tsx) i po zatrudnieniu (dotąd wolny bez DNA
 *  dostawał po podpisie losowe DNA od strażnika zapewnijDna — inna twarz tej samej osoby w sztabie, na karcie i w rozmowie). */
export const dnaKandydataSztabu = (p: Pick<Pracownik, "dna" | "imie" | "nazwisko">): number => p.dna ?? dnaOsoby("sztab", imieINazwisko(p));

/** Zatrudnienie specjalisty z rynku (kontrakt na `lata` sezonów). Premia za podpis = 4 kolejki pensji. */
export function zatrudnijSztab(s: StanGry, rola: RolaSztabu, kand: Pracownik, lata = 2): string | null {
  const klub = s.kluby[s.mojKlub];
  if (!klub.sztab) klub.sztab = {};
  const pensja = pensjaSztabu(kand.poziom, klub.poziom);
  const premia = pensja * 4;
  if (klub.kasa < premia) return `Brakuje na premię za podpis (${premia} zł).`;
  klub.kasa -= premia;
  // dotychczasowy specjalista w tej roli → odprawa + wraca na rynek wolnych
  const poprzedni = klub.sztab[rola];
  if (poprzedni) oddajNaRynek(s, poprzedni, true);
  // usuń kandydata z puli wolnych (po id)
  s.sztabWolni = (s.sztabWolni ?? []).filter((p) => p.id !== kand.id);
  klub.sztab[rola] = {
    ...kand, rola, pensja, dna: dnaKandydataSztabu(kand), // Z7: ta sama twarz co na rynku
    kontraktTyp: kontraktTyp(klub.poziom),
    kontraktDo: koniecUmowy(s, lata), // SIL-005: ostatni sezon umowy
  };
  return null;
}

/** Przedłużenie kontraktu obecnego specjalisty (jak u piłkarzy) — premia za podpis = 3 kolejki pensji. */
export function przedluzSztab(s: StanGry, rola: RolaSztabu, lata = 2): string | null {
  const klub = s.kluby[s.mojKlub];
  const p = klub.sztab?.[rola];
  if (!p) return "Brak specjalisty w tej roli.";
  const premia = p.pensja * 3;
  if (klub.kasa < premia) return `Brakuje na premię za przedłużenie (${premia} zł).`;
  klub.kasa -= premia;
  p.kontraktDo = Math.max(p.kontraktDo ?? s.sezon, s.sezon) + Math.max(1, lata);
  p.kontraktTyp = kontraktTyp(klub.poziom);
  return null;
}

/** Zwolnienie specjalisty — wraca na rynek wolnych (z odprawą). */
export function zwolnijSztab(s: StanGry, rola: RolaSztabu) {
  const klub = s.kluby[s.mojKlub];
  const p = klub.sztab?.[rola];
  if (!p) return;
  oddajNaRynek(s, p, true);
  delete klub.sztab![rola];
}

/** Specjalista wraca na rynek wolnych (kończy kontrakt). `odprawa` = wypłata odprawy przez klub gracza. */
export function oddajNaRynek(s: StanGry, p: Pracownik, odprawa: boolean) {
  const klub = s.kluby[s.mojKlub];
  if (odprawa && p.kontraktTyp !== "amator") {
    const latDoKonca = Math.max(0, (p.kontraktDo ?? s.sezon) - s.sezon);
    klub.kasa -= Math.round(p.pensja * (3 + latDoKonca * 4));
  }
  const wolny: Pracownik = { ...p, kontraktTyp: undefined, kontraktDo: undefined };
  s.sztabWolni ??= [];
  if (!s.sztabWolni.some((x) => x.id === wolny.id)) s.sztabWolni.push(wolny);
  if (s.sztabWolni.length > 30) s.sztabWolni = s.sztabWolni.slice(-30); // rynek wolnych specjalistów nie rośnie w nieskończoność
}

/** Nowy sezon dla sztabu WSZYSTKICH klubów: wygaśnięcia, przedłużenia, rotacja, starzenie. Wołane po s.sezon++. */
export function sztabNowySezon(s: StanGry): void {
  for (const klub of Object.values(s.kluby)) {
    const sz = klub.sztab;
    if (!sz) continue;
    for (const rola of Object.keys(sz) as RolaSztabu[]) {
      const p = sz[rola];
      if (!p) continue;
      if (p.wiek != null) p.wiek++;
      if (p.lata != null) p.lata++;
      const wygasl = p.kontraktTyp !== "amator" && p.kontraktDo != null && p.kontraktDo < s.sezon;
      const emerytura = (p.wiek ?? 0) >= 64;
      if (klub.id === s.mojKlub && !s.karieraZawodnika && s.kadrySam === false && (wygasl || emerytura)) { // 2.1.23: automat tylko przy jawnym kadrySam = false (zapis bez pola = gracz sam)
        // 2.1.20 [sztab]: gracz nie prowadzi kadr sam — dyrektor sportowy stosuje regułę klubów AI (niżej): przedłużenie albo rotacja
        const nowy = emerytura || szansa(0.3);
        if (nowy) { if (!emerytura) oddajNaRynek(s, p, false); const min = minimumRoli(klub, rola); sz[rola] = nowyPracownik(s, rola, klub.poziom, min ? { poziom: Math.max(min, Math.min(5, p.poziom)) } : {}); }
        else { p.kontraktDo = koniecUmowy(s, dlugoscKontraktu(klub.poziom)); p.kontraktTyp = kontraktTyp(klub.poziom); }
        wiad(s, nowy
          ? `🗂 Dyrektor sportowy: ${imieINazwisko(p)} (${NAZWA_ROLI[rola]}) ${emerytura ? "kończy karierę" : "odchodzi po wygaśnięciu umowy"} — następca: ${imieINazwisko(sz[rola]!)}. (Kadry możesz prowadzić sam: Sztab.)`
          : `🗂 Dyrektor sportowy przedłużył umowę: ${imieINazwisko(p)} (${NAZWA_ROLI[rola]}) do ${p.kontraktDo}/${String((p.kontraktDo! + 1) % 100).padStart(2, "0")}.`);
        continue;
      }
      if (klub.id === s.mojKlub && !s.karieraZawodnika) { // P5: w karierze zawodnika o sztabie decyduje klub (jak każdy klub AI)
        // Klub gracza (kadry prowadzi sam): wygasła umowa bez przedłużenia = specjalista odchodzi (wraca na rynek). Gracz zatrudnia nowego.
        if (wygasl || emerytura) {
          const powod = emerytura ? "zakończył karierę" : "wygasł kontrakt — bez przedłużenia odszedł";
          if (!emerytura) oddajNaRynek(s, p, false); // SIL-073: emeryt nie wraca na rynek specjalistów
          delete sz[rola];
          wiad(s, `👔 ${imieINazwisko(p)} (${NAZWA_ROLI[rola]}) ${powod}. Zatrudnij następcę z rynku sztabu.`);
        }
        continue;
      }
      // Kluby AI: wygasła umowa → zwykle przedłużenie, czasem rotacja (nowy specjalista).
      if (emerytura || (wygasl && szansa(0.3))) {
        sz[rola] = dopasujDoBudzetuAI(s, klub, rola, nowyPracownik(s, rola, klub.poziom));
      } else if (wygasl) {
        p.kontraktDo = koniecUmowy(s, dlugoscKontraktu(klub.poziom));
        p.kontraktTyp = kontraktTyp(klub.poziom);
        // nowa umowa — stawka szczebla, na którym klub jest teraz (sonda sztabu AI: po spadku etaty zostawały z pensją wyższej
        // ligi na zawsze — I liga +50%, III liga +40% średniej pensji etatu w 10 sezonów, 15–24% etatów „przepłaconych”)
        p.pensja = pensjaSztabu(p.poziom, klub.poziom);
      }
    }
  }
  // 2.1.20 [sztab]: gracz nie prowadzi kadr sam — dyrektor sportowy obsadza wakaty etatów szczebla (odejścia w trakcie sezonu:
  // podkupienie, konflikt, rezygnacja), a za niskie kwalifikacje wobec wymogów licencyjnych zastępuje (jak start klubu AI)
  const mk = s.kluby[s.mojKlub];
  if (mk && !s.karieraZawodnika && s.kadrySam === false) dyrektorObsadzaEtaty(s, mk, roleDlaPoziomu(mk.poziom));
  // 2.1.20 [sztab]: kluby AI przystępują do sezonu z licencją — po rotacji i awansach kryteria personalne szczebla spełnione
  // (audyt licencjeSztabu.ts W9: następcy w Ekstraklasie poniżej UEFA A, beniaminkowie bez wymaganych ról)
  // Sonda sztabu AI: wakaty ról szczebla też się obsadza — beniaminek przychodził bez ról wyższej ligi (analityk II ligi, skaut
  // I ligi, trener przygotowania III ligi) i nikt ich nie obsadzał: wakaty klasy A 38% → 86%, IV ligi 0% → 27% w 10 sezonów,
  // a standard szczebla (rownowaga/standardSztabu) spadał. Do V ligi — zawsze (jak start świata); niżej klub amatorski
  // znajduje specjalistę z szansą 30% na sezon (start: 30% wakatów, obsadzSztabKlubu) — wakaty nie kumulują się.
  for (const klub of Object.values(s.kluby)) if ((klub.id !== s.mojKlub || s.karieraZawodnika) && !klub.pozaLiga && !klub.pozaPiramida && !klub.wycofany) {
    const sz = (klub.sztab ??= {});
    for (const rola of roleDlaPoziomu(klub.poziom)) if (!sz[rola] && (klub.poziom < 6 || szansa(0.3))) sz[rola] = dopasujDoBudzetuAI(s, klub, rola, nowyPracownik(s, rola, klub.poziom));
    dopelnijWymogiAI(s, klub);
  }
  odswiezRynekSztabu(s); // kara licencyjna za braki w sztabie sprawdzana dopiero w trakcie sezonu (czas na zatrudnienie)
}

function wiad(s: StanGry, tekst: string) { s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst }); }

/** Dyrektor sportowy (kadrySam = false) obsadza wakaty podanych etatów, a specjalistę z kwalifikacjami poniżej wymogu
 *  licencyjnego zastępuje (rozwiązanie umowy z odprawą); następca ma co najmniej wymagane minimum. Przełom sezonu
 *  (wszystkie etaty szczebla) i — 2.1.21 [sztab] W6 — w trakcie sezonu przed upływem terminu (dzienWakatowSztabu). */
function dyrektorObsadzaEtaty(s: StanGry, mk: Klub, role: RolaSztabu[]): void {
  mk.sztab ??= {}; const nowi: string[] = [];
  const wym = new Map(wymogiLicencyjne(mk.poziom).map((w) => [w.rola, w.minPoziom]));
  for (const rola of role) {
    const ob = mk.sztab[rola], min = wym.get(rola) ?? 0;
    if (ob && ob.poziom >= min) continue;
    if (ob) oddajNaRynek(s, ob, true); // za niskie kwalifikacje wobec wymogu (np. po awansie) — rozwiązanie umowy z odprawą
    const p = nowyPracownik(s, rola, mk.poziom, min ? { poziom: min } : {}); mk.sztab[rola] = p;
    nowi.push(`${NAZWA_ROLI[rola]}: ${imieINazwisko(p)}${ob ? ` (za ${imieINazwisko(ob)} — kwalifikacje poniżej wymogu licencyjnego)` : ""}`);
  }
  if (nowi.length) wiad(s, `🗂 Dyrektor sportowy obsadził wakaty sztabu: ${nowi.join(", ")}. (Kadry możesz prowadzić sam: Sztab.)`);
}

/** Specjaliści klubu gracza z wygasającą umową (kontrakt kończy się w tym sezonie). */
export function sztabWygasajacy(s: StanGry): { rola: RolaSztabu; p: Pracownik }[] {
  const sz = s.kluby[s.mojKlub]?.sztab ?? {};
  const out: { rola: RolaSztabu; p: Pracownik }[] = [];
  for (const rola of Object.keys(sz) as RolaSztabu[]) {
    const p = sz[rola];
    if (p && p.kontraktDo != null && p.kontraktDo <= s.sezon) out.push({ rola, p });
  }
  return out;
}

// ——— Mnożniki efektów (czytane przez silnik meczu/sezonu); 0 = brak specjalisty ———
/** Mnożnik szansy kontuzji (fizjo zmniejsza). */
export const modKontuzja = (s: StanGry) => 1 - poziomSztabu(s, "fizjo") * 0.1;        // lvl5 = −50%
/** Mnożnik spadku kondycji w meczu (kondycja + fizjo zmniejszają). */
export const modZmeczenie = (s: StanGry) => 1 - (poziomSztabu(s, "kondycja") * 0.07 + poziomSztabu(s, "fizjo") * 0.02);
/** Bonus tygodniowej regeneracji kondycji (pkt). */
export const bonusRegeneracji = (s: StanGry) => poziomSztabu(s, "kondycja") * 2 + poziomSztabu(s, "fizjo") * 1.5;
/** Mnożnik rozwoju zawodników (asystent). */
export const modRozwoj = (s: StanGry) => 1 + poziomSztabu(s, "asystent") * 0.06;
// Trener bramkarzy (rozwój BR i gole tracone): rownowaga/index.ts — czynnikTreneraBR, mnoznikObronySztabu (każdy klub).
/** Skrócenie kontuzji o tyle kolejek (fizjo), min efekt 0. */
export const skrocenieKontuzji = (s: StanGry) => (poziomSztabu(s, "fizjo") >= 3 ? 1 : 0);

// ——— Kwalifikacje sztabu i wymogi licencyjne PZPN (Podręcznik Licencyjny: kryteria personalne) ———
/** Kwalifikacja/licencja specjalisty wg roli i poziomu (1–5). */
export function kwalifikacjaSztabu(p: Pracownik): string {
  const l = p.poziom;
  switch (p.rola) {
    case "asystent": return ["Grassroots C", "UEFA C", "UEFA B", "UEFA A", "UEFA Pro"][l - 1] ?? "UEFA B";
    case "bramkarzy": return ["kurs trenera bramkarzy (ZPN)", "Grassroots C + kurs bramkarski", "UEFA GK B", "UEFA GK A", "UEFA GK A + staże zagraniczne"][l - 1] ?? "UEFA GK B";
    case "fizjo": return ["masażysta sportowy", "technik fizjoterapii", "mgr fizjoterapii (PWZFz)", "mgr fizjoterapii + terapia manualna", "fizjoterapeuta sportowy (kadra/klub zagr.)"][l - 1] ?? "mgr fizjoterapii";
    case "kondycja": return ["instruktor przygotowania", "trener przyg. motorycznego (AWF)", "trener przyg. motorycznego PZPN", "specjalista S&C (UEFA)", "S&C + analiza GPS"][l - 1] ?? "AWF";
    case "analityk": return ["analityk-amator (wideo)", "kurs analizy PZPN", "certyfikat Analityk PZPN", "analityk danych (platformy scoutingowe)", "Head of Analysis"][l - 1] ?? "kurs PZPN";
    case "skaut": return ["obserwator lokalny", "kurs skautingu ZPN", "skaut PZPN (certyfikat)", "skaut międzynarodowy", "główny skaut / dyrektor skautingu"][l - 1] ?? "kurs ZPN";
    default: return "";
  }
}
export interface WymogLicencyjny { rola: RolaSztabu; minPoziom: number; opis: string }
/** Kryteria personalne licencji wg szczebla (uproszczenie Podręcznika Licencyjnego PZPN / regulaminów ZPN). */
export function wymogiLicencyjne(poziomKlubu: number): WymogLicencyjny[] {
  // Podręczniki Licencyjne PZPN (Ekstraklasa 2026/27 P.07/P.09/P.12; I liga 2023/24 P.07/P.09; 2 Liga 2023/24 P.06/P.08):
  // I asystent — ważna licencja co najmniej UEFA A; trener bramkarzy pierwszego zespołu — UEFA Goalkeeper A (tylko Ekstraklasa);
  // fizjoterapeuta z wykształceniem kierunkowym. Trener przygotowania motorycznego i analityk nie są kryterium licencyjnym.
  if (poziomKlubu <= 1) return [
    { rola: "asystent", minPoziom: 4, opis: "I asystent z licencją UEFA A" }, { rola: "bramkarzy", minPoziom: 4, opis: "trener bramkarzy UEFA GK A" },
    { rola: "fizjo", minPoziom: 3, opis: "fizjoterapeuta (PWZFz)" }];
  if (poziomKlubu === 2 || poziomKlubu === 3) return [
    { rola: "asystent", minPoziom: 4, opis: "I asystent z licencją UEFA A" }, { rola: "fizjo", minPoziom: 2, opis: "fizjoterapeuta (wykształcenie kierunkowe)" }];
  if (poziomKlubu === 4) return [{ rola: "fizjo", minPoziom: 1, opis: "opieka medyczna (masażysta/fizjoterapeuta)" }];
  return [];
}
/** Braki w kryteriach personalnych (klub gracza). */
export function brakiLicencyjne(s: StanGry): (WymogLicencyjny & { obecny: number })[] {
  const k = s.kluby[s.mojKlub];
  return wymogiLicencyjne(k.poziom).map((w) => ({ ...w, obecny: k.sztab?.[w.rola]?.poziom ?? 0 })).filter((w) => w.obecny < w.minPoziom);
}
/** Kara Komisji ds. Licencji za jeden brak w kryteriach personalnych (MODEL: kwoty bez źródła). */
export const stawkaKaryLicencyjnej = (poziomKlubu: number): number => [40000, 15000, 6000, 2000][Math.min(3, Math.max(0, poziomKlubu - 1))] ?? 0;
/** Kara Komisji ds. Licencji za braki kadrowe — kontrola coroczna w 3. kolejce (klub gracza). Braki powstałe po tej kontroli
 *  mają termin 60 dni (dzienWakatowSztabu) — kontrola ich nie karze, dopóki termin biegnie. */
export function karaLicencyjnaSztabu(s: StanGry): void {
  if (s.karieraZawodnika) return; // kariera zawodnika: klub zawodnika = klub AI (bez kar dla gracza)
  const k = s.kluby[s.mojKlub];
  const wak = s.wakatySztabu?.klub === k.id ? s.wakatySztabu.role : undefined;
  const braki = brakiLicencyjne(s).filter((b) => { const e = wak?.[b.rola]; return !e || e.zastany; });
  if (!braki.length) return;
  const kara = stawkaKaryLicencyjnej(k.poziom) * braki.length;
  if (!kara) return;
  k.kasa -= kara;
  // brak zastany po kontroli = termin minął: kolejna kara co 4 tygodnie do uzupełnienia (dzienWakatowSztabu)
  const dz = s.licznikDni ?? 0; const w = (s.wakatySztabu = wak ? s.wakatySztabu! : { klub: k.id, role: {} });
  for (const b of braki) w.role[b.rola] = { od: dz - DNI_NA_ZASTEPSTWO_SZTABU, kara: dz };
  wiad(s, `📑 Komisja ds. Licencji: braki w kryteriach personalnych (${braki.map((b) => b.opis).join(", ")}) — kara ${kara.toLocaleString("pl")} zł. Uzupełnij sztab — do tego czasu kolejna kara co 4 tygodnie.`);
}

// ——— 2.1.21 [sztab] W6: termin na obsadzenie etatu wymaganego licencją w trakcie sezonu ———
/** UEFA Club Licensing and Financial Sustainability Regulations, Edition 2025, art. 58.01 („Duty of replacement during the
 *  season”): funkcja, która zwolni się w trakcie sezonu licencyjnego, ma być w ciągu maksymalnie 60 dni objęta przez osobę
 *  z wymaganymi kwalifikacjami (art. 58.02: przedłużenie przy chorobie/wypadku; art. 18.02: niespełnienie = sankcja z katalogu
 *  licencjodawcy, nie odmowa licencji). Podręcznik licencyjny PZPN 2026/27 nieodczytany (pzpn.pl: 403) — 60 dni na szczeblach
 *  krajowych to przeniesienie reguły UEFA (README licencjeSztabu, W6). */
export const DNI_NA_ZASTEPSTWO_SZTABU = 60;
/** Kara po terminie powtarzana co 4 tygodnie do uzupełnienia (jak P.21 personelu — karaPersonelu). MODEL. */
export const DNI_POWTORNEJ_KARY_SZTABU = 28;
/** Dyrektor sportowy (kadrySam = false) znajduje następcę w 3 tygodnie — przed terminem. MODEL. */
export const DNI_DYREKTORA_SZTABU = 21;

/** Kto pełni obowiązki na wakacie etatu (tekst wiadomości). */
function pelniacyObowiazki(k: Klub, rola: RolaSztabu): string {
  const sz = k.sztab ?? {};
  const ob = sz[rola];
  if (ob) return `${imieINazwisko(ob)} — ${kwalifikacjaSztabu(ob)}, poniżej wymogu`;
  const kto = (r: RolaSztabu, opis: string) => (sz[r] ? `${imieINazwisko(sz[r]!)} (${opis})` : undefined);
  if (rola === "asystent") return kto("bramkarzy", "trener bramkarzy") ?? kto("kondycja", "trener przygotowania motorycznego") ?? "pierwszy trener sam prowadzi zajęcia";
  if (rola === "bramkarzy") return kto("asystent", "I asystent") ?? "pierwszy trener";
  return kto("kondycja", "trener przygotowania motorycznego") ?? "lekarz klubowy z masażystą na umowę zlecenia";
}

/** Hak dzienny (dzien.ts): wakaty etatów wymaganych licencją w klubie gracza. Brak powstały po kontroli w 3. kolejce (albo
 *  wykryty po wczytaniu zapisu bez pola) → wiadomość o terminie 60 dni; po terminie kara (stawkaKaryLicencyjnej) i kolejna co
 *  4 tygodnie; uzupełnienie kasuje licznik. Dyrektor sportowy obsadza wakat po 3 tygodniach. Braki z okresu letniego
 *  i kolejek do kontroli (`zastany`) rozlicza kontrola coroczna. Kariera zawodnika: klub zawodnika jak klub AI — obsadza sam, bez kar. */
export function dzienWakatowSztabu(s: StanGry): void {
  const k = s.kluby[s.mojKlub];
  if (!k || s.zwolniony) { s.wakatySztabu = undefined; return; }
  if (s.karieraZawodnika) {
    s.wakatySztabu = undefined;
    if (!k.pozaLiga && !k.pozaPiramida && !k.wycofany && brakiLicencyjne(s).length) dopelnijWymogiAI(s, k);
    return;
  }
  const braki = brakiLicencyjne(s);
  if (!braki.length) { s.wakatySztabu = undefined; return; }
  const dz = s.licznikDni ?? 0;
  if (!s.wakatySztabu || s.wakatySztabu.klub !== k.id) s.wakatySztabu = { klub: k.id, role: {} };
  const w = s.wakatySztabu;
  for (const r of Object.keys(w.role) as RolaSztabu[]) if (!braki.some((b) => b.rola === r)) delete w.role[r];
  const przedKontrola = s.okres?.rodzaj === "lato" || s.kolejka <= 3; // kontrola coroczna: realia.ts, mecz kolejki r === 3 (s.kolejka przed zwiększeniem)
  // dyrektor sportowy: następca z wymaganym minimum przed upływem terminu
  if (s.kadrySam === false) {
    const role = braki.filter((b) => { const e = w.role[b.rola]; return e && dz - e.od >= (e.zastany ? 7 : DNI_DYREKTORA_SZTABU); }).map((b) => b.rola); // brak sprzed kontroli w 3. kolejce: tydzień
    if (role.length) { dyrektorObsadzaEtaty(s, k, role); for (const r of role) delete w.role[r]; }
  }
  for (const b of brakiLicencyjne(s)) {
    let e = w.role[b.rola];
    if (przedKontrola) { if (!e || !e.zastany) w.role[b.rola] = { od: e?.od ?? dz, zastany: true }; continue; }
    if (!e || e.zastany) {
      e = w.role[b.rola] = { od: dz };
      wiad(s, `⏳ Wymóg licencyjny: ${b.opis} — ${b.obecny ? "kwalifikacje poniżej wymogu" : "wakat"}. ${DNI_NA_ZASTEPSTWO_SZTABU} dni na uzupełnienie (pełniący obowiązki: ${pelniacyObowiazki(k, b.rola)}). ` +
        (s.kadrySam ? "Zatrudnij następcę: Sztab → Rynek." : "Dyrektor sportowy szuka następcy.") + " (przepisy licencyjne UEFA)");
      continue;
    }
    const dni = dz - e.od;
    if (dni <= DNI_NA_ZASTEPSTWO_SZTABU || (e.kara != null && dz - e.kara < DNI_POWTORNEJ_KARY_SZTABU)) continue;
    const kara = stawkaKaryLicencyjnej(k.poziom); if (!kara) continue;
    e.kara = dz; k.kasa -= kara;
    wiad(s, `📑 Komisja ds. Licencji: ${b.opis} — brak od ${dni} dni (termin ${DNI_NA_ZASTEPSTWO_SZTABU} dni minął) — kara ${kara.toLocaleString("pl")} zł. Kolejna co 4 tygodnie do uzupełnienia.`);
  }
  if (!Object.keys(w.role).length) s.wakatySztabu = undefined;
}
