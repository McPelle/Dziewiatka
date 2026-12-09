// Obsada sztabu i personelu wg szczebla — od Ekstraklasy (pełne działy) po klasę B (trener jest też kierownikiem,
// „pan z gąbką” tylko na mecz, lekarz dyżurny z przychodni). Kryteria personalne licencji (PZPN/UEFA) dla ról spoza
// etatów `Klub.sztab` (te ma sztab.ts → wymogiLicencyjne). Czysty moduł (bez stanu gry).
import type { FormaUmowy, RolaPersonelu } from "./typy";

export interface MiejsceObsady { rola: RolaPersonelu; szansa: number; ile?: number; forma: FormaUmowy; tylkoMecze?: boolean; kwMax: number; kwMin?: number }

/** Struktura personelu klubu danego szczebla (1 = Ekstraklasa … 9 = klasa C). `kwMax` — sufit kwalifikacji dostępnych w puli. */
export function obsadaSzczebla(poziom: number): MiejsceObsady[] {
  const baza = obsadaBazowa(poziom);
  // rozbudowa #1153: hierarchia (kilka osób w roli) i specjaliści — dopisani do bazy, liczebność wg szczebla
  for (const [rola, ile] of Object.entries(ILE_W_ROLI[Math.max(1, Math.min(9, poziom))] ?? {}) as [RolaPersonelu, number][]) {
    const m = baza.find((x) => x.rola === rola); if (m) m.ile = ile;
  }
  return [...baza, ...obsadaRozbudowy(poziom)];
}

/** Liczba osób w roli z hierarchią (I, II, III…) wg szczebla. */
const ILE_W_ROLI: Record<number, Partial<Record<RolaPersonelu, number>>> = {
  1: { asystent2: 2, fizjo2: 2, masazysta: 2, kitman: 2, skaut: 4 },
  2: { masazysta: 2, skaut: 2 },
  3: { skaut: 1 },
};

/** Specjaliści rozbudowy #1153 wg szczebla (szansa obsady jak w realiach polskich klubów: pełne działy w Ekstraklasie,
 *  pojedyncze osoby w I/II lidze, w niższych ligach prawie nikt — funkcje łączy trener, kierownik i wolontariusze). */
function obsadaRozbudowy(poziom: number): MiejsceObsady[] {
  const M = (rola: RolaPersonelu, szansa: number, forma: FormaUmowy, kwMax: number, o: Partial<MiejsceObsady> = {}): MiejsceObsady => ({ rola, szansa, forma, kwMax, ...o });
  if (poziom <= 1) return [
    M("asystentBramkarzy", 0.8, "kontrakt", 4, { kwMin: 2 }), M("kondycja2", 1, "kontrakt", 4, { kwMin: 2, ile: 2 }), M("analitykDanych", 0.9, "kontrakt", 4, { kwMin: 1, ile: 2 }),
    M("trenerIndywidualny", 0.6, "kontrakt", 4, { kwMin: 3 }), M("trenerSfg", 0.55, "kontrakt", 4, { kwMin: 3 }), M("trenerRozwoju", 0.85, "kontrakt", 4, { kwMin: 2 }),
    M("ortopeda", 0.75, "b2b", 3, { kwMin: 1 }), M("kucharz", 0.8, "etat", 3, { kwMin: 1 }), M("teamManager", 0.9, "etat", 3, { kwMin: 1 }), M("kierowca", 0.8, "etat", 3, { kwMin: 1 }),
    M("analitykRynku", 0.85, "kontrakt", 3, { kwMin: 1 }), M("bramkarzyAkademii", 1, "etat", 4, { kwMin: 3 }), M("spiker", 1, "zlecenie", 2, { kwMin: 1 }),
    M("organizatorMeczu", 1, "etat", 2, { kwMin: 1 }), M("ochronaDzieci", 1, "zlecenie", 2, { kwMin: 1 }),
  ];
  if (poziom === 2) return [
    M("asystentBramkarzy", 0.3, "zlecenie", 3), M("kondycja2", 0.5, "kontrakt", 3), M("analitykDanych", 0.35, "zlecenie", 3), M("trenerIndywidualny", 0.2, "zlecenie", 3),
    M("trenerSfg", 0.15, "zlecenie", 3), M("trenerRozwoju", 0.4, "zlecenie", 3), M("ortopeda", 0.3, "zlecenie", 2), M("kucharz", 0.3, "zlecenie", 2),
    M("teamManager", 0.5, "etat", 2), M("kierowca", 0.4, "zlecenie", 2), M("analitykRynku", 0.3, "zlecenie", 2), M("bramkarzyAkademii", 0.6, "zlecenie", 3),
    M("spiker", 1, "zlecenie", 2, { kwMin: 1 }), M("organizatorMeczu", 0.8, "zlecenie", 2), M("ochronaDzieci", 0.4, "spolecznie", 2),
  ];
  if (poziom === 3) return [
    M("kondycja2", 0.15, "zlecenie", 3), M("analitykDanych", 0.1, "zlecenie", 2), M("trenerRozwoju", 0.15, "zlecenie", 2), M("kierowca", 0.25, "zaMecz", 2, { tylkoMecze: true }),
    M("teamManager", 0.15, "zlecenie", 2), M("bramkarzyAkademii", 0.4, "zlecenie", 3), M("spiker", 1, "zaMecz", 2, { kwMin: 1, tylkoMecze: true }), M("organizatorMeczu", 0.6, "zlecenie", 2),
    M("kucharz", 0.15, "zlecenie", 1),
  ];
  if (poziom === 4) return [M("bramkarzyAkademii", 0.2, "zlecenie", 2), M("spiker", 0.7, "spolecznie", 1, { tylkoMecze: true }), M("kierowca", 0.15, "zaMecz", 1, { tylkoMecze: true }), M("kucharz", 0.2, "spolecznie", 1)];
  if (poziom <= 6) return [M("spiker", 0.35, "spolecznie", 1, { tylkoMecze: true }), M("kucharz", 0.25, "spolecznie", 0)];
  return [M("spiker", 0.1, "spolecznie", 0, { tylkoMecze: true }), M("kucharz", 0.15, "spolecznie", 0)];
}

function obsadaBazowa(poziom: number): MiejsceObsady[] {
  const M = (rola: RolaPersonelu, szansa: number, forma: FormaUmowy, kwMax: number, o: Partial<MiejsceObsady> = {}): MiejsceObsady => ({ rola, szansa, forma, kwMax, ...o });
  if (poziom <= 1) return [
    M("asystent", 1, "kontrakt", 5, { kwMin: 4 }), M("asystent2", 1, "kontrakt", 4, { kwMin: 3 }), M("bramkarzy", 1, "kontrakt", 4, { kwMin: 3 }), M("kondycja", 1, "kontrakt", 4, { kwMin: 2 }),
    M("analityk", 1, "kontrakt", 4, { kwMin: 2 }), M("psycholog", 0.7, "b2b", 3), M("lekarz", 1, "kontrakt", 4, { kwMin: 2 }), M("fizjo", 1, "etat", 4, { kwMin: 2 }), M("fizjo2", 1, "etat", 4, { kwMin: 2 }),
    M("masazysta", 1, "etat", 3), M("dietetyk", 0.85, "b2b", 3), M("kierownik", 1, "etat", 3, { kwMin: 2 }), M("kitman", 1, "etat", 3, { ile: 1 }), M("szefSkautingu", 1, "kontrakt", 4, { kwMin: 2 }),
    M("skaut", 1, "etat", 3, { ile: 2 }), M("dyrektorSportowy", 0.9, "kontrakt", 3, { kwMin: 1 }), M("koordynatorAkademii", 1, "etat", 3, { kwMin: 2 }), M("greenkeeper", 1, "etat", 3, { kwMin: 2 }),
    M("slo", 1, "etat", 3, { kwMin: 1 }), M("bezpieczenstwo", 1, "etat", 3, { kwMin: 1 }), M("rzecznik", 1, "etat", 3, { kwMin: 2 }), M("dao", 1, "zlecenie", 2, { kwMin: 1 }),
  ];
  if (poziom === 2) return [
    M("asystent", 1, "kontrakt", 5, { kwMin: 3 }), M("asystent2", 0.6, "kontrakt", 4), M("bramkarzy", 1, "kontrakt", 4, { kwMin: 3 }), M("kondycja", 1, "kontrakt", 4, { kwMin: 2 }),
    M("analityk", 1, "kontrakt", 3), M("psycholog", 0.35, "b2b", 3), M("lekarz", 1, "zlecenie", 3, { kwMin: 1 }), M("fizjo", 1, "etat", 4, { kwMin: 2 }), M("fizjo2", 0.5, "etat", 3),
    M("masazysta", 1, "etat", 3), M("dietetyk", 0.5, "b2b", 3), M("kierownik", 1, "etat", 3, { kwMin: 1 }), M("kitman", 1, "etat", 2), M("szefSkautingu", 0.6, "kontrakt", 3),
    M("skaut", 1, "zlecenie", 3), M("dyrektorSportowy", 0.7, "kontrakt", 3), M("koordynatorAkademii", 1, "etat", 3, { kwMin: 1 }), M("greenkeeper", 1, "etat", 3, { kwMin: 1 }),
    M("slo", 1, "zlecenie", 2, { kwMin: 1 }), M("bezpieczenstwo", 1, "zlecenie", 3, { kwMin: 1 }), M("rzecznik", 1, "etat", 3, { kwMin: 1 }), M("dao", 0.8, "spolecznie", 2),
  ];
  if (poziom === 3) return [
    M("asystent", 1, "kontrakt", 4, { kwMin: 3 }), M("asystent2", 0.25, "zlecenie", 3), M("bramkarzy", 1, "kontrakt", 3, { kwMin: 2 }), M("kondycja", 0.9, "kontrakt", 3),
    M("analityk", 0.7, "zlecenie", 3), M("psycholog", 0.15, "zlecenie", 2), M("lekarz", 1, "zaMecz", 2, { tylkoMecze: true }), M("fizjo", 1, "kontrakt", 3, { kwMin: 1 }), M("fizjo2", 0.2, "zlecenie", 2),
    M("masazysta", 0.7, "zlecenie", 2), M("dietetyk", 0.15, "zlecenie", 2), M("kierownik", 1, "zlecenie", 2), M("kitman", 0.7, "zlecenie", 2), M("szefSkautingu", 0.5, "zlecenie", 3),
    M("dyrektorSportowy", 0.35, "kontrakt", 2), M("koordynatorAkademii", 1, "zlecenie", 2, { kwMin: 1 }), M("greenkeeper", 1, "etat", 2),
    M("slo", 1, "spolecznie", 2, { kwMin: 1 }), M("bezpieczenstwo", 1, "zlecenie", 2, { kwMin: 1 }), M("rzecznik", 1, "zlecenie", 2), M("dao", 0.4, "spolecznie", 1),
  ];
  if (poziom === 4) return [
    M("asystent", 1, "zlecenie", 4, { kwMin: 2 }), M("bramkarzy", 0.85, "zlecenie", 3), M("kondycja", 0.55, "zlecenie", 3), M("analityk", 0.3, "spolecznie", 2),
    M("lekarz", 0.8, "zaMecz", 2, { tylkoMecze: true }), M("fizjo", 1, "zlecenie", 3), M("masazysta", 0.45, "zaMecz", 2, { tylkoMecze: true }), M("kierownik", 1, "zlecenie", 2), M("kitman", 0.4, "spolecznie", 1),
    M("szefSkautingu", 0.3, "spolecznie", 2), M("koordynatorAkademii", 0.7, "zlecenie", 2), M("greenkeeper", 1, "etat", 2), M("slo", 0.5, "spolecznie", 1), M("bezpieczenstwo", 0.9, "zaMecz", 2, { tylkoMecze: true }), M("rzecznik", 0.6, "spolecznie", 1),
  ];
  if (poziom === 5) return [
    M("asystent", 0.9, "zaMecz", 3), M("bramkarzy", 0.55, "zaMecz", 2), M("kondycja", 0.15, "spolecznie", 2), M("lekarz", 0.55, "dyzur", 1, { tylkoMecze: true }),
    M("fizjo", 0.85, "zaMecz", 2, { tylkoMecze: true }), M("masazysta", 0.3, "zaMecz", 1, { tylkoMecze: true }), M("kierownik", 1, "spolecznie", 2), M("kitman", 0.25, "spolecznie", 1),
    M("koordynatorAkademii", 0.45, "zlecenie", 2), M("greenkeeper", 1, "zlecenie", 1), M("rzecznik", 0.35, "spolecznie", 1),
  ];
  if (poziom === 6) return [
    M("asystent", 0.65, "spolecznie", 2), M("bramkarzy", 0.25, "spolecznie", 2), M("lekarz", 0.3, "dyzur", 1, { tylkoMecze: true }), M("fizjo", 0.55, "zaMecz", 2, { tylkoMecze: true }),
    M("masazysta", 0.35, "zaMecz", 1, { tylkoMecze: true }), M("kierownik", 1, "spolecznie", 1), M("greenkeeper", 0.9, "spolecznie", 1), M("rzecznik", 0.2, "spolecznie", 0),
  ];
  if (poziom === 7) return [
    M("asystent", 0.4, "spolecznie", 2), M("masazysta", 0.4, "spolecznie", 0, { tylkoMecze: true }), M("fizjo", 0.15, "zaMecz", 1, { tylkoMecze: true }),
    M("kierownik", 0.85, "spolecznie", 1), M("greenkeeper", 0.85, "spolecznie", 0),
  ];
  return [M("kierownik", 0.5, "spolecznie", 1), M("masazysta", 0.25, "spolecznie", 0, { tylkoMecze: true }), M("greenkeeper", 0.7, "spolecznie", 0)];
}

/** Funkcje łączone przez jedną osobę (niższe ligi). Klucz = rola osoby, wartość = co jeszcze robi. */
export function funkcjeLaczone(poziom: number, obsadzone: Set<RolaPersonelu>): Partial<Record<RolaPersonelu, RolaPersonelu[]>> {
  const out: Partial<Record<RolaPersonelu, RolaPersonelu[]>> = {};
  const dodaj = (kto: RolaPersonelu, co: RolaPersonelu) => { if (obsadzone.has(kto) && !obsadzone.has(co)) (out[kto] ??= []).push(co); };
  if (poziom >= 3) { dodaj("kierownik", "kitman"); dodaj("kierownik", "teamManager"); dodaj("analityk", "analitykDanych"); dodaj("asystent", "trenerSfg"); }
  if (poziom >= 2) { dodaj("szefSkautingu", "analitykRynku"); dodaj("bramkarzy", "asystentBramkarzy"); dodaj("koordynatorAkademii", "ochronaDzieci"); dodaj("kierownik", "organizatorMeczu"); }
  if (poziom >= 4) { dodaj("kierownik", "kierowca"); dodaj("rzecznik", "spiker"); dodaj("koordynatorAkademii", "trenerRozwoju"); }
  if (poziom >= 4) { dodaj("fizjo", "masazysta"); dodaj("asystent", "bramkarzy"); dodaj("kondycja", "dietetyk"); dodaj("asystent", "analityk"); }
  if (poziom >= 5) { dodaj("kierownik", "rzecznik"); dodaj("kierownik", "slo"); dodaj("greenkeeper", "kitman"); }
  if (poziom >= 6) { dodaj("asystent", "kondycja"); dodaj("masazysta", "fizjo"); }
  return out;
}

/** Czego trener gracza musi pilnować sam (brak osoby) — wypisywane na ekranie Sztab. */
export function obowiazkiTrenera(poziom: number, obsadzone: Set<RolaPersonelu>): string[] {
  const o: string[] = [];
  if (!obsadzone.has("kierownik")) o.push("jesteś też kierownikiem drużyny: protokół, karty zawodników w Extranecie, badania");
  if (!obsadzone.has("kitman") && !obsadzone.has("kierownik")) o.push("sprzęt i stroje — torba z piłkami jedzie Twoim autem");
  if (!obsadzone.has("asystent")) o.push("rozgrzewkę prowadzi kapitan albo najstarszy zawodnik");
  if (!obsadzone.has("bramkarzy") && poziom <= 6) o.push("bramkarzy rozgrzewasz sam albo robi to rezerwowy bramkarz");
  if (!obsadzone.has("lekarz") && !obsadzone.has("fizjo") && !obsadzone.has("masazysta")) o.push("apteczka i lód na mecz — Twoja głowa (gospodarz musi zapewnić opiekę medyczną)");
  if (!obsadzone.has("analityk") && poziom <= 6) o.push("nagranie meczu z rusztowania robi wolontariusz albo kibic z telefonem");
  return o;
}

/** Kryteria personalne dla ról spoza `Klub.sztab` (minimalny szczebel kwalifikacji kw). Kat. A = warunek licencji (kara/nadzór),
 *  B = środek kontroli (kara), C = zalecenie (bez kary). */
export interface WymogPersonelu { rola: RolaPersonelu; minKw: number; opis: string; kat: "A" | "B" | "C"; zamienniki?: RolaPersonelu[] }
export function wymogiPersonelu(poziom: number): WymogPersonelu[] {
  // Ekstraklasa — Podręcznik Licencyjny dla Klubów Ekstraklasy 2026/27 (uchwała Zarządu PZPN VI/133 z 10.12.2025), kryteria P.04–P.22.
  // Etaty z Klub.sztab (trener P.08, I asystent P.09 UEFA A, trener bramkarzy P.12 UEFA GK A, fizjoterapeuta P.07) sprawdza sztab.ts.
  if (poziom <= 1) return [
    { rola: "lekarz", minKw: 1, opis: "lekarz z Licencją Lekarską PZPN", kat: "A" },                                   // P.06
    { rola: "koordynatorAkademii", minKw: 3, opis: "koordynator programu rozwoju młodzieży z licencją UEFA Elite Youth A", kat: "A" }, // P.10
    { rola: "bramkarzyAkademii", minKw: 3, opis: "trener bramkarzy drużyn młodzieżowych z licencją UEFA Goalkeeper B", kat: "B", zamienniki: ["asystentBramkarzy"] }, // P.13
    { rola: "dyrektorSportowy", minKw: 2, opis: "dyrektor sportowy — absolwent Kursu Dyrektora Sportowego PZPN", kat: "A" },     // P.14
    { rola: "bezpieczenstwo", minKw: 1, opis: "kierownik ds. bezpieczeństwa", kat: "A" },                              // P.04
    { rola: "rzecznik", minKw: 1, opis: "rzecznik prasowy", kat: "A" },                                                // P.05
    { rola: "slo", minKw: 1, opis: "koordynator ds. współpracy z kibicami (SLO)", kat: "A" },                         // P.17
    { rola: "dao", minKw: 0, opis: "asystent ds. kontaktu z kibicami z niepełnosprawnościami", kat: "A" },             // P.18
    { rola: "spiker", minKw: 1, opis: "spiker zawodów z uprawnieniami PZPN", kat: "A" },                              // P.20
    { rola: "organizatorMeczu", minKw: 0, opis: "osoba odpowiedzialna za organizację meczu", kat: "B" },               // P.21
    { rola: "ochronaDzieci", minKw: 0, opis: "koordynator ds. bezpieczeństwa dzieci", kat: "A" },                     // P.22
    { rola: "kierownik", minKw: 2, opis: "kierownik drużyny (team manager)", kat: "C" },
  ];
  // I liga — Podręcznik Licencyjny dla Klubów I ligi 2023/24 i następne (P.04–P.17)
  if (poziom === 2) return [
    { rola: "lekarz", minKw: 1, opis: "lekarz z Licencją Lekarską PZPN", kat: "A" },
    { rola: "koordynatorAkademii", minKw: 2, opis: "koordynator programu rozwoju młodzieży z licencją UEFA A lub Elite Youth A", kat: "A" },
    { rola: "bezpieczenstwo", minKw: 1, opis: "kierownik ds. bezpieczeństwa", kat: "A" },
    { rola: "rzecznik", minKw: 1, opis: "rzecznik prasowy", kat: "A" },
    { rola: "slo", minKw: 1, opis: "koordynator ds. współpracy z kibicami (SLO)", kat: "B" },
    { rola: "dao", minKw: 0, opis: "asystent ds. kontaktu z kibicami z niepełnosprawnościami", kat: "B" },
    { rola: "spiker", minKw: 1, opis: "spiker zawodów z uprawnieniami PZPN", kat: "A" },
    { rola: "organizatorMeczu", minKw: 0, opis: "osoba odpowiedzialna za organizację meczu", kat: "B", zamienniki: ["kierownik"] },
  ];
  // II liga — Podręcznik Licencyjny 2 Ligi 2023/24 i następne (P.04–P.17)
  if (poziom === 3) return [
    { rola: "lekarz", minKw: 1, opis: "lekarz z Licencją Lekarską PZPN", kat: "A" },
    { rola: "koordynatorAkademii", minKw: 2, opis: "koordynator programu rozwoju młodzieży z licencją UEFA A lub Elite Youth A", kat: "A" },
    { rola: "bezpieczenstwo", minKw: 1, opis: "kierownik ds. bezpieczeństwa", kat: "A" },
    { rola: "spiker", minKw: 1, opis: "spiker zawodów z uprawnieniami PZPN", kat: "A" },
    { rola: "organizatorMeczu", minKw: 0, opis: "osoba odpowiedzialna za organizację meczu", kat: "B", zamienniki: ["kierownik"] },
    { rola: "rzecznik", minKw: 0, opis: "rzecznik prasowy", kat: "C" },
  ];
  // III liga (przepisy licencyjne III ligi; regulamin 3. Ligi: na ławce lekarz i masażysta)
  if (poziom === 4) return [
    { rola: "lekarz", minKw: 0, opis: "opieka medyczna na meczach (lekarz lub fizjoterapeuta)", kat: "B", zamienniki: ["fizjo", "fizjo2"] },
    { rola: "bezpieczenstwo", minKw: 0, opis: "kierownik ds. bezpieczeństwa na meczach", kat: "B" },
    { rola: "slo", minKw: 0, opis: "osoba do kontaktów z kibicami", kat: "C", zamienniki: ["kierownik"] },
  ];
  return [{ rola: "lekarz", minKw: 0, opis: "zabezpieczenie medyczne meczu (lekarz, fizjoterapeuta albo masażysta z apteczką)", kat: "B", zamienniki: ["fizjo", "fizjo2", "masazysta"] }];
}

/** Obowiązek zastępstwa w trakcie sezonu licencyjnego.
 *  PZPN (Ekstraklasa P.25, I liga P.20, II liga P.15): wakat funkcji z kryteriów — najwyżej 10 dni na osobę z uprawnieniami;
 *  trener i I asystent — zgłoszenie 24 h przed meczem; choroba/wypadek — zastępstwo do 60 dni, trener pierwszego zespołu
 *  do 30 dni i tylko przez I asystenta. UEFA CL&FSR 2026 art. 58 — 60 dni na obsadzenie wakatu (rozgrywki UEFA).
 *  Niższe ligi (wojewódzkie ZPN): brak sztywnego terminu w grze — kontrola raz w sezonie. */
export function zasadyZastepstwa(poziom: number, uefa = false): { dniWakatu: number; dniChoroby: number; dniTrenera: number; tylkoPierwszyAsystent: boolean } | null {
  if (uefa) return { dniWakatu: 60, dniChoroby: 60, dniTrenera: 60, tylkoPierwszyAsystent: false };
  if (poziom <= 3) return { dniWakatu: 10, dniChoroby: 60, dniTrenera: 30, tylkoPierwszyAsystent: true };
  return null;
}

/** Stawka kary Komisji za brak kryterium personelu (zł) wg szczebla i kategorii. */
export function karaPersonelu(poziom: number, kat: "A" | "B" | "C"): number {
  if (kat === "C") return 0;
  const baza = [25000, 12000, 6000, 2500, 800, 500, 300, 200, 200][Math.max(0, Math.min(8, poziom - 1))];
  return kat === "A" ? baza : Math.round(baza * 0.4);
}

/** Ile osób funkcyjnych w strefie technicznej (regulamin ławki: generatorUbioru/lawka → regulaminLawki). */
export const szczebelLawki = (poziom: number) => (poziom <= 1 ? "ekstraklasa" : poziom === 2 ? "1liga" : poziom === 3 ? "2liga" : poziom === 4 ? "3liga" : "zpn");
