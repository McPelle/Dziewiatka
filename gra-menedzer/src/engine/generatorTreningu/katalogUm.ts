// Trening „bliźniaczy” z kartą zawodnika: KAŻDA umiejętność z karty (techniczne, mentalne, fizyczne, bramkarskie,
// osobowość i cechy ukryte, słabsza noga, podatność na kontuzje) ma tu swoje ćwiczenia (metodyka szkolenia: gry
// zadaniowe, ćwiczenia analityczne, trening motoryczny, praca z psychologiem), tempo (cechy charakteru zmieniają się
// powoli) i rodziny ćwiczeń drużynowych, które ją rozwijają. Moduł CZYSTY (dane + pomocnicze) — bez stanu gry.
import { DEF_UM, GRUPY_WIDOCZNE, IDX, KLUCZE_UKRYTE, WAGI_POZ, podatnosc99, pozSZaw, rozwinCecheUkryta, rozwinUmiejetnosc, um, type KluczUm } from "../umiejetnosci";
import type { Zawodnik } from "../types";

/** Cel treningu: umiejętność z karty albo „podatność na kontuzje” (program prewencyjny). */
export type CelTreningu = KluczUm | "podat";
export const PODAT = "podat" as const;

export interface Cw { nazwa: string; opis: string }
export interface KartaCelu {
  cw: Cw[];          // ćwiczenia (plan indywidualny i fokus drużyny)
  rodziny: string[]; // rodziny ćwiczeń drużynowych (cwiczenia.ts) — preferowane przy fokusie na tę umiejętność
  tempo: number;     // tempo zmian względem umiejętności technicznej (charakter — wolno)
  kto?: string;      // kto prowadzi (sztab)
}

const c = (nazwa: string, opis: string): Cw => ({ nazwa, opis });

export const KATALOG: Record<CelTreningu, KartaCelu> = {
  // ——— techniczne ———
  dryb: { cw: [c("Slalom z piłką i zwody przy pachołkach", "prowadzenie obiema nogami, zwód i zmiana tempa przy „obrońcy”-pachołku"), c("Pojedynki 1 na 1 w kanale", "atak na obrońcę w kanale 20×12 m, zdobycie linii końcowej")], rodziny: ["drybling_1v1", "pojedynki"], tempo: 1 },
  podK: { cw: [c("Podania na ścianie i w trójkątach", "podanie z pierwszej piłki, ustawienie ciała przed przyjęciem"), c("Dziadek 5 na 2", "gra na 1–2 kontakty, kąty podania, tempo")], rodziny: ["rondo", "podania_figury", "gra_posiadanie"], tempo: 1 },
  podD: { cw: [c("Przerzuty 40–50 m na strefy", "zmiana strony gry, podanie za linię obrony na wbieg partnera")], rodziny: ["podania_dlugie"], tempo: 1 },
  przyj: { cw: [c("Przyjęcie kierunkowe pod presją", "przyjęcie w ruchu „od rywala”, gra tyłem do bramki ze skanowaniem")], rodziny: ["przyjecia", "rondo"], tempo: 1 },
  dyst: { cw: [c("Strzały z 20–25 m po przyjęciu", "uderzenie podbiciem po przyjęciu kierunkowym, dobitki")], rodziny: ["dystans", "strzaly"], tempo: 1 },
  wyk: { cw: [c("Wykończenie akcji w polu karnym", "strzały z pierwszej piłki po podaniu z boku, sam na sam z bramkarzem")], rodziny: ["strzaly"], tempo: 1 },
  glow: { cw: [c("Główki po dośrodkowaniach", "atak piłki w najwyższym punkcie, główka w dół i wybicie głową z wyskoku")], rodziny: ["glowki"], tempo: 1 },
  dosr: { cw: [c("Dośrodkowania w biegu i z linii końcowej", "wrzutka na bliższy i dalszy słupek, cut-back na 11. metr")], rodziny: ["dosrodkowania"], tempo: 1 },
  wolne: { cw: [c("Rzuty wolne zza muru-manekinów", "seria 30–50 strzałów i wrzutek z różnych odległości")], rodziny: ["wolne_karne", "sfg_atak"], tempo: 1 },
  karne: { cw: [c("Rzuty karne na zmęczeniu z rutyną", "stała rutyna przed strzałem, wybór strony, karne po interwałach")], rodziny: ["wolne_karne"], tempo: 1 },
  rozne: { cw: [c("Rzuty rożne na strefy", "dośrodkowanie z narożnika: bliższy słupek, 11. metr, dalszy słupek")], rodziny: ["sfg_atak"], tempo: 1 },
  odb: { cw: [c("Odbiór i wślizg bez faulu", "technika odbioru „przez piłkę”, wślizg z boku na miękkim podłożu")], rodziny: ["pojedynki"], tempo: 1 },
  kryc: { cw: [c("Krycie w polu karnym", "gra „na plecach” napastnika, krycie strefa + człowiek przy dośrodkowaniu")], rodziny: ["przesuwanie", "pojedynki"], tempo: 1 },
  tech: { cw: [c("Żonglerka i technika użytkowa", "żonglerka obiema nogami, prowadzenie, przyjęcie i podanie w ruchu")], rodziny: ["przyjecia", "rondo"], tempo: 1 },
  // ——— mentalne ———
  agr: { cw: [c("Gry walki o piłkę 1 na 1 i 2 na 2", "„bez odpuszczania”: każda strata = natychmiastowy powrót, punkty za odbiór")], rodziny: ["pojedynki", "kontrpressing"], tempo: 0.8 },
  przew: { cw: [c("Przechwyty w grze na małym polu", "czytanie linii podania, przechwyt przed rywalem, analiza wideo")], rodziny: ["decyzje", "gra_posiadanie"], tempo: 0.8 },
  odw: { cw: [c("Blokowanie strzałów i pojedynki w powietrzu", "wejście w strzał bokiem, główka w tłoku z zawodnikiem z tyłu")], rodziny: ["pojedynki", "glowki"], tempo: 0.8 },
  opan: { cw: [c("Sam na sam i karne pod presją z oddechem", "rutyna oddechowa 4–4, decyzja w ostatniej chwili, wynik na tablicy")], rodziny: ["trening_mentalny", "strzaly"], tempo: 0.8 },
  konc: { cw: [c("Koncentracja: zadania uwagi pod koniec treningu", "gra decyzyjna po wysiłku, sygnały wzrokowe i słuchowe trenera")], rodziny: ["trening_mentalny", "decyzje"], tempo: 0.8 },
  dec: { cw: [c("Gra decyzyjna na 3 drużyny", "zmienne zadania (kolor = kierunek ataku), analiza wideo własnych decyzji")], rodziny: ["decyzje"], tempo: 0.8 },
  det: { cw: [c("Gry z wyrównywaniem wyniku", "drużyna przegrywa 0:2 na 5 minut przed końcem gry — zadanie odwrócić wynik")], rodziny: ["male_gry", "trening_mentalny"], tempo: 0.7 },
  kreat: { cw: [c("Wolna gra w ataku pozycyjnym", "gol po nieszablonowym zagraniu liczony podwójnie, gra „street” bez ograniczeń")], rodziny: ["drybling_1v1", "decyzje"], tempo: 0.7 },
  przyw: { cw: [c("Kapitan gry: dyrygowanie w gierce", "zawodnik prowadzi ustawienie drużyny w grze 8 na 8, odprawa z drużyną")], rodziny: ["przesuwanie"], tempo: 0.6, kto: "trener i kapitan" },
  ust: { cw: [c("Ustawienie w linii obrony", "przesuwanie czwórki obrońców na sygnał, wideo z drona")], rodziny: ["przesuwanie"], tempo: 0.8 },
  bezP: { cw: [c("Wbiegnięcia za linię obrony", "ruch bez piłki: „trzeci zawodnik”, wbieg w kanał, wyjście na pozycję")], rodziny: ["gra_posiadanie", "kontra"], tempo: 0.8 },
  zesp: { cw: [c("Gra 11 na 11 z zadaniami taktycznymi", "realizacja planu meczowego, asekuracja partnera, odprawa po grze")], rodziny: ["gra_posiadanie", "przesuwanie"], tempo: 0.7 },
  prac: { cw: [c("Pressing i powroty w grze na 4 bramki", "punkt za odbiór w 5 sekund po stracie, liczony dystans w sprincie")], rodziny: ["kontrpressing"], tempo: 0.7 },
  wizja: { cw: [c("Skanowanie boiska przed przyjęciem", "„rozejrzyj się” — trener pokazuje liczbę przed podaniem, podanie otwierające")], rodziny: ["decyzje", "podania_dlugie"], tempo: 0.7 },
  // ——— fizyczne ———
  przysp: { cw: [c("Starty na 5–10 m z oporem", "sanki, gumy oporowe, starty z różnych pozycji")], rodziny: ["szybkosc"], tempo: 1 },
  zwin: { cw: [c("Drabinka koordynacyjna i zmiany kierunku", "płotki, slalom, reakcja na sygnał, nawroty")], rodziny: ["aktywacja_szybk"], tempo: 1 },
  rown: { cw: [c("Stabilizacja na niestabilnym podłożu", "jednonóż na poduszce, przepychanki bark w bark, „core”")], rodziny: ["silownia", "fifa11"], tempo: 1 },
  skocz: { cw: [c("Plyometria", "skoki na skrzynię, wieloskoki, wyskoki dosiężne do piłki")], rodziny: ["plyometria", "glowki"], tempo: 1 },
  wytrz: { cw: [c("Interwały wytrzymałościowe", "4 × 4 min na 90% tętna maks., gry 8 na 8 na dużej przestrzeni")], rodziny: ["interwaly", "duze_gry"], tempo: 1 },
  szyb: { cw: [c("Sprinty 30–40 m z pełną przerwą", "technika biegu, prędkość maksymalna, sprinty z lotnego startu")], rodziny: ["szybkosc"], tempo: 1 },
  sila: { cw: [c("Siłownia: przysiad, martwy ciąg, wykroki", "plan trenera przygotowania fizycznego, obciążenia indywidualne")], rodziny: ["silownia", "pojedynki"], tempo: 1 },
  spraw: { cw: [c("Regeneracja i higiena snu", "basen, rolowanie, plan snu i odżywiania z fizjoterapeutą i dietetykiem")], rodziny: ["odnowa", "fifa11"], tempo: 0.6, kto: "fizjoterapeuta" },
  // ——— bramkarskie ———
  ref: { cw: [c("Refleks: strzały z 7–9 m i po rykoszecie", "piłki tenisowe, reakcja na sygnał świetlny, interwencje z padaniem")], rodziny: ["br_refleks", "br_interwencje"], tempo: 1, kto: "trener bramkarzy" },
  przed: { cw: [c("Wyjścia do dośrodkowań w tłoku", "łapanie w najwyższym punkcie, asekuracja, komenda „moja!”")], rodziny: ["br_przedpole"], tempo: 1, kto: "trener bramkarzy" },
  reka: { cw: [c("Praca rąk i pewny chwyt", "chwyt „W”, piłki niskie i średnie, obrona bez wypuszczania")], rodziny: ["br_refleks", "br_interwencje"], tempo: 1, kto: "trener bramkarzy" },
  nogi: { cw: [c("Gra nogami pod pressingiem", "bramkarz pierwszym rozgrywającym, przyjęcie kierunkowe i podanie do boku")], rodziny: ["br_nogi"], tempo: 1, kto: "trener bramkarzy" },
  wybic: { cw: [c("Wykopy z ręki i z ziemi na strefy", "długość i celność wybić, dalekie podanie do napastnika")], rodziny: ["br_nogi"], tempo: 1, kto: "trener bramkarzy" },
  wyrz: { cw: [c("Szybki wyrzut ręką do kontry", "wyrzut górą i dołem do bocznego obrońcy w biegu")], rodziny: ["br_nogi"], tempo: 1, kto: "trener bramkarzy" },
  jeden: { cw: [c("Sytuacje sam na sam", "skracanie kąta, pozycja „K”, czekanie do końca, wyjście do podania prostopadłego")], rodziny: ["br_1v1"], tempo: 1, kto: "trener bramkarzy" },
  kom: { cw: [c("Komunikacja z linią obrony", "dyrygowanie przy stałych fragmentach i w grze 11 na 11")], rodziny: ["br_przedpole", "przesuwanie"], tempo: 0.8, kto: "trener bramkarzy" },
  ekscen: { cw: [c("Gra bramkarza-libero", "dalekie wyjścia poza pole karne, odważne interwencje nogami — styl ryzykowny, ale aktywny")], rodziny: ["br_1v1", "br_nogi"], tempo: 0.6, kto: "trener bramkarzy" },
  chwyt: { cw: [c("Chwytanie górnych piłek", "łapanie po dośrodkowaniu, z wyskoku, z kontaktem z rywalem")], rodziny: ["br_przedpole"], tempo: 1, kto: "trener bramkarzy" },
  piast: { cw: [c("Piąstkowanie pod presją", "wybicie pięścią obiema rękami na bok, w tłoku, na mokrej piłce")], rodziny: ["br_przedpole"], tempo: 0.8, kto: "trener bramkarzy" },
  // ——— osobowość i ukryte (powoli: rozmowy, nawyki, psycholog, mentor) ———
  stal: { cw: [c("Rutyny meczowe i dziennik formy", "stała rutyna przed meczem, sen, ocena każdego meczu z asystentem")], rodziny: ["trening_mentalny"], tempo: 0.25, kto: "psycholog i asystent" },
  wazne: { cw: [c("Symulacje meczów o stawkę", "gry z publicznością i sędzią, karne „o wszystko”, wizualizacja finału")], rodziny: ["trening_mentalny", "male_gry"], tempo: 0.25, kto: "psycholog" },
  prof: { cw: [c("Edukacja: dieta, sen, regeneracja", "plan dnia zawodowca, warsztaty z dietetykiem, rozmowy z mentorem")], rodziny: ["odnowa"], tempo: 0.3, kto: "dietetyk i mentor" },
  ambic: { cw: [c("Cele indywidualne na rundę", "rozmowa o celach (gra w składzie, kadra, transfer), comiesięczna ocena postępów")], rodziny: ["trening_mentalny"], tempo: 0.2, kto: "trener" },
  lojal: { cw: [c("Życie klubu", "spotkania z kibicami, zajęcia z akademią, rola w szatni i tradycje klubu")], rodziny: [], tempo: 0.2, kto: "kierownik drużyny" },
  presja: { cw: [c("Trening odporności na presję", "karne przy hałasie z głośników, oddech, wizualizacja, praca nad błędem")], rodziny: ["trening_mentalny"], tempo: 0.35, kto: "psycholog" },
  temper: { cw: [c("Kontrola emocji", "gry z „prowokującym” sędzią, technika stop-oddech-decyzja, kary za dyskusje")], rodziny: ["trening_mentalny", "male_gry"], tempo: 0.3, kto: "psycholog" },
  sport: { cw: [c("Fair play w grach treningowych", "punkty za grę fair, rozmowa o szacunku dla sędziego i rywala")], rodziny: ["male_gry"], tempo: 0.35, kto: "trener" },
  wszech: { cw: [c("Gra na różnych pozycjach", "rotacja pozycji w grach 8 na 8, zadania innej formacji, wideo")], rodziny: ["gra_posiadanie", "duze_gry"], tempo: 0.3, kto: "asystent" },
  slabN: { cw: [c("Słabsza noga po treningu", "20 minut podań, przyjęć i strzałów tylko słabszą nogą")], rodziny: ["slaba_noga"], tempo: 1 },
  podat: { cw: [c("Program prewencyjny „11+” i nordyckie", "ćwiczenia ekscentryczne dwugłowych, Copenhagen plank, propriocepcja stawu skokowego")], rodziny: ["fifa11", "rozgrzewka_prew"], tempo: 1, kto: "fizjoterapeuta" },
};

/** Nazwa celu dokładnie jak na karcie zawodnika. */
export const nazwaCelu = (k: CelTreningu): string => (k === PODAT ? "Podatność na kontuzje" : DEF_UM[k].nazwa);

/** Grupy jak na karcie zawodnika: techniczne, mentalne, fizyczne, bramkarskie, osobowość i ukryte. */
export const GRUPY_KARTY: { k: string; tytul: string; klucze: CelTreningu[] }[] = [
  ...GRUPY_WIDOCZNE.map((g) => ({ k: g.grupa as string, tytul: g.tytul, klucze: g.klucze as CelTreningu[] })),
  { k: "ukr", tytul: "Osobowość i ukryte", klucze: ["slabN", ...KLUCZE_UKRYTE, PODAT] },
];
export const WSZYSTKIE_CELE: CelTreningu[] = GRUPY_KARTY.flatMap((g) => g.klucze);
export const grupaCelu = (k: CelTreningu): string => (k === PODAT ? "ukr" : DEF_UM[k].grupa);

/** Czy cel ma sens dla zawodnika (bramkarskie — bramkarze). null = można. */
export function celNiedostepny(z: Zawodnik, k: CelTreningu): string | null {
  if (k !== PODAT && DEF_UM[k].grupa === "br" && z.poz !== "BR") return "Umiejętności bramkarskie ćwiczą bramkarze.";
  return null;
}

/** Krótki opis ćwiczenia celu (raport, UI). */
export function opisCelu(k: CelTreningu): string { const w = KATALOG[k].cw[0]; return `${w.nazwa.toLowerCase()} — ${w.opis}`; }

/** Wartość celu na karcie (słabsza noga 1–5, podatność 1–99, reszta 1–99). */
export function wartoscCelu(z: Zawodnik, k: CelTreningu): number { return k === PODAT ? podatnosc99(z) : um(z, k); }

/** Rozwija cel o `d` „punktów umiejętności” (tempo celu uwzględnia wołający). Zwraca faktyczną zmianę na karcie. */
export function rozwinCel(z: Zawodnik, k: CelTreningu, d: number): number {
  if (d <= 0) return 0;
  if (k === PODAT) {
    const przed = z.podatnosc ?? 1;
    z.podatnosc = Math.max(0.8, przed - d * 0.0089); // 1 pkt podatności ≈ 0,0089 mnożnika
    return (z.podatnosc - przed) / 0.0089;
  }
  const przed = um(z, k);
  if (k === "slabN") { rozwinCecheUkryta(z, "slabN", d * 0.09); return um(z, k) - przed; }
  if (DEF_UM[k].grupa === "ukr") { rozwinCecheUkryta(z, k, d, 99); return um(z, k) - przed; }
  const wk = WAGI_POZ[pozSZaw(z)][IDX[k]];
  if (wk > 0) rozwinUmiejetnosc(z, k, d);
  else if (przed < z.potencjal + 8) rozwinCecheUkryta(z, k, d, 99); // poza OVR pozycji (np. rzuty wolne u stopera) — do pułapu
  return um(z, k) - przed;
}

/** Czy fokus na umiejętność dotyczy zawodnika (bramkarskie — bramkarze; techniczne — gracze z pola). */
export function fokusDotyczy(z: Zawodnik, k: CelTreningu): boolean {
  if (celNiedostepny(z, k)) return false;
  return !(z.poz === "BR" && grupaCelu(k) === "tech");
}
