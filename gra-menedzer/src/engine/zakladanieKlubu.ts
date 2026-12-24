// Zakładanie klubu od nowa (łatka 1.12) — proces wg realiów 2026/27, JEDEN moduł dla kariery menedżera (NowaGra → „Własny klub”)
// i kariery zawodnika („Zacznij w swoim klubie”): ten sam kreator (ui/KreatorKlubu) i ta sama funkcja stworzWlasnyKlub,
// która wywołuje tu `zastosujZakladanie`. Każdy krok ma wpływ na grę (kasa, renoma, kadra, sztab, obiekt, dotacje).
//
// Dopisanie czy zastąpienie (regulaminy ZPN: liczba drużyn w grupach klas A i wyżej jest stała, nowe drużyny zgłasza się
// do najniższej klasy prowadzonej w danym okręgu/podokręgu):
//  • klasa B i klasa C — nowy klub DOPISYWANY do grupy (grupa powiększa się o jeden zespół),
//  • klasa A — dopisanie TYLKO tam, gdzie klasa A jest najniższą klasą w województwie/podokręgu; inaczej zastąpienie,
//  • klasa okręgowa i wyżej — wyłącznie ZASTĄPIENIE istniejącego klubu (przejęcie miejsca drużyny wycofanej / fuzja).
//
// Kroki (realia):
//  1. Forma prawna — klub sportowy to osoba prawna (ustawa o sporcie, art. 3): stowarzyszenie rejestrowe (KRS, co najmniej 7
//     założycieli; wpis bez opłat, gdy bez działalności gospodarczej), uczniowski klub sportowy (ewidencja starosty, ustawa
//     o sporcie art. 4), sp. z o.o. (KRS, kapitał min. 5 000 zł) albo S.A. (kapitał min. 100 000 zł). W lidze zawodowej
//     (Ekstraklasa) wyłącznie spółki akcyjne lub z o.o. (ustawa o sporcie, art. 15 ust. 3). Stowarzyszenia i UKS mogą dostawać
//     dotacje gminy (ustawa o pożytku publicznym, „mały grant” art. 19a — do 10 tys. zł).
//  2. Zgłoszenie do związku — przystąpienie do ZPN (rozgrywki wojewódzkie) / PZPN (centralne), profil klubu w Extranecie,
//     opłata za udział w rozgrywkach (engine/zgloszenie.ts: tabele opłat ZPN 2025/26).
//  3. Licencja / uprawnienia — Ekstraklasa–3. Liga: licencja klubowa PZPN (podręczniki licencyjne, kryterium infrastruktury:
//     engine/licencjaKlubu.ts — miejsca siedzące 4500/2000/900/500); IV liga i niżej: zgłoszenie + obiekt dopuszczony przez ZPN.
//  4. Stadion / boisko — wymiary wg Przepisów Gry IFAB (Przepis 1: 90–120 × 45–90 m), szatnie, zadaszone ławki; własny gminny obiekt
//     w użyczeniu/dzierżawie, wynajem od innego klubu albo budowa nowego boiska.
//  5. Pierwsza kadra i 6. sztab — nabór, trener z licencją wymaganą na szczeblu (engine/licencje.ts).
// LUKI: dokładnych opłat za przystąpienie do ZPN (poza tabelami opłat MZPN/ŚlZPN) i wymogów licencyjnych IV ligi w każdym ZPN
// nie znaleziono w oficjalnych źródłach — gra używa szacunków (README łatki).
import { dataGry } from "./extranet"; // punkt 108: rok oddania obiektu
import type { StanGry, WlasnoscKlubu } from "./types";
import { typLigi } from "./regulyZpn";
import { minPojemnoscLicencji } from "./licencjaKlubu";
import { wymaganaLicencja } from "./licencje";
import { OPLATA_WPISOWA } from "./zgloszenie";
import { szczebelPoziomu } from "./obsadaSedziowska";

export type TrybDolaczenia = "dopisanie" | "zastapienie";
export type FormaPrawna = "stowarzyszenie" | "uks" | "spzoo" | "sa";
export type ObiektKlubu = "gminny" | "wynajem" | "budowa";
export type NaborKadry = "otwarty" | "weterani" | "wolni";
export type SztabStart = "sam" | "wolontariusze" | "pelny";
export interface ZakladanieKlubu { forma: FormaPrawna; obiekt: ObiektKlubu; kadra: NaborKadry; sztab: SztabStart;
  /** punkt 108: własny obiekt („budowa”) — wartość budowli (koszt budowy, MODEL), rok oddania i ostatni opłacony miesiąc podatku */
  wartoscObiektu?: number; rokObiektu?: number; podatekDo?: number }
export const ZAKLADANIE_DOMYSLNE: ZakladanieKlubu = { forma: "stowarzyszenie", obiekt: "gminny", kadra: "otwarty", sztab: "wolontariusze" };

export const FORMY: Record<FormaPrawna, { et: string; opis: string; koszt: number; tygodnie: number; wlasciciel: WlasnoscKlubu; dotacje: boolean; renoma: number }> = {
  stowarzyszenie: { et: "Stowarzyszenie (KRS)", opis: "Co najmniej 7 założycieli, statut, wpis do KRS bez opłat. Może dostać dotację gminy.", koszt: 0, tygodnie: 8, wlasciciel: "stowarzyszenie", dotacje: true, renoma: 0 },
  uks: { et: "Uczniowski klub sportowy", opis: "Ewidencja starosty, przy szkole — szybko i za darmo, dotacje gminy; trudniej o sponsora.", koszt: 0, tygodnie: 4, wlasciciel: "samorzad", dotacje: true, renoma: -0.01 },
  spzoo: { et: "Spółka z o.o.", opis: "Kapitał min. 5 000 zł, wpis do KRS (opłaty sądowe). Bez dotacji gminy, łatwiej o sponsora.", koszt: 5_600, tygodnie: 3, wlasciciel: "spolka", dotacje: false, renoma: 0.01 },
  sa: { et: "Spółka akcyjna", opis: "Kapitał min. 100 000 zł — forma klubów zawodowych. Bez dotacji gminy, najwyższy prestiż.", koszt: 102_000, tygodnie: 6, wlasciciel: "spolka", dotacje: false, renoma: 0.03 },
};
export const OBIEKTY: Record<ObiektKlubu, { et: string; opis: string }> = {
  gminny: { et: "Gminny obiekt w użyczeniu", opis: "Boisko gminy (umowa użyczenia/dzierżawy) — tanio, ale trybuna taka, jaka jest." },
  wynajem: { et: "Wynajem od innego klubu", opis: "Gracie u sąsiada — stała opłata za mecz, mniej kibiców u siebie." },
  budowa: { et: "Budowa nowego boiska", opis: "Własny obiekt na wymiar szczebla — drogo na start, za to pełna pojemność i lepsza murawa." },
};
export const NABORY: Record<NaborKadry, { et: string; opis: string; wiek: number; umiej: number; pensja: number }> = {
  otwarty: { et: "Otwarty nabór", opis: "Młodzi z okolicy — słabsi teraz, ale rosną. Tanio.", wiek: -4, umiej: -2, pensja: 0.6 },
  weterani: { et: "Lokalni weterani", opis: "Doświadczeni gracze z okolicznych klubów — mocni od razu, szybciej się starzeją.", wiek: 5, umiej: 2, pensja: 1 },
  wolni: { et: "Wolni zawodnicy", opis: "Piłkarze bez klubu z wyższych lig — najlepsi teraz, ale kosztują.", wiek: 1, umiej: 3, pensja: 1.6 },
};
export const SZTABY: Record<SztabStart, { et: string; opis: string; kosztSezon: number; umiej: number }> = {
  sam: { et: "Trener sam", opis: "Wszystko na głowie trenera — zero kosztów, słabsze przygotowanie.", kosztSezon: 0, umiej: -1 },
  wolontariusze: { et: "Asystent i kierownik (wolontariusze)", opis: "Społeczny sztab z okolicy — tani i oddany.", kosztSezon: 2_400, umiej: 0 },
  pelny: { et: "Pełny sztab", opis: "Asystent z licencją, trener bramkarzy, fizjoterapeuta — drożej, ale drużyna lepiej przygotowana.", kosztSezon: 18_000, umiej: 1 },
};

/** Czy w lidze `idx` świata nowy klub jest dopisywany (B/C, albo A gdy A jest najniższą klasą ścieżki), czy zastępuje istniejący. */
export function trybDolaczenia(s: Pick<StanGry, "ligi">, idx: number): TrybDolaczenia {
  const liga = s.ligi[idx]; if (!liga) return "zastapienie";
  const typ = typLigi(liga.nazwa);
  if (typ === "B" || typ === "C") return "dopisanie";
  if (typ === "A") {
    const nizsza = s.ligi.slice(idx + 1).some((l) => { const t = typLigi(l.nazwa); return t === "B" || t === "C"; });
    return nizsza ? "zastapienie" : "dopisanie";
  }
  return "zastapienie";
}

export interface KrokZakladania { id: string; tytul: string; opis: string; koszt: number; tygodnie: number; ok: boolean; wplyw: string }

/** Pełny proces zakładania (do kreatora): kroki z kosztem, czasem, wpływem na grę i spełnieniem wymogów. */
export function procesZakladania(s: StanGry, idx: number, z: ZakladanieKlubu, o: { pojemnosc?: number; budzet?: "skromny" | "sredni" | "bogaty" } = {}): { kroki: KrokZakladania[]; bledy: string[]; koszt: number; tygodnie: number; tryb: TrybDolaczenia } {
  const liga = s.ligi[idx]; const poziom = liga?.poziom ?? 9;
  const tryb = trybDolaczenia(s, idx);
  const f = FORMY[z.forma];
  const sz = szczebelPoziomu(s, poziom);
  const wpisowe = OPLATA_WPISOWA[sz] ?? 300;
  const centralny = poziom <= 4;
  const minPoj = minPojemnoscLicencji(poziom);
  const meczeU = Math.max(4, Math.round((liga?.kluby.length ?? 12) - (tryb === "dopisanie" ? 0 : 1)));
  const kosztObiektu = z.obiekt === "budowa" ? Math.round(60_000 + minPoj * 450) : z.obiekt === "wynajem" ? meczeU * (poziom <= 4 ? 4_000 : poziom <= 6 ? 400 : 150) : 0;
  const lic = wymaganaLicencja(poziom, liga?.nazwa, s.sciezka);
  const bledy: string[] = [];
  if (poziom <= 1 && z.forma !== "spzoo" && z.forma !== "sa") bledy.push("Ekstraklasa to liga zawodowa — grają w niej wyłącznie spółki akcyjne i spółki z o.o. Zmień formę prawną.");
  if (z.forma === "uks" && poziom <= 4) bledy.push("Uczniowski klub sportowy nie udźwignie wymogów szczebla centralnego — wybierz stowarzyszenie albo spółkę.");
  const kroki: KrokZakladania[] = [
    { id: "forma", tytul: `1. Forma prawna: ${f.et}`, opis: f.opis, koszt: f.koszt, tygodnie: f.tygodnie, ok: !bledy.length,
      wplyw: f.dotacje ? "Dotacja gminy na start i co sezon (zadania publiczne)." : `Bez dotacji gminy${f.renoma > 0 ? `, renoma +${Math.round(f.renoma * 100)}` : ""}.` },
    { id: "zgloszenie", tytul: `2. Zgłoszenie do ${centralny ? "PZPN" : "wojewódzkiego ZPN"}`, opis: `Członkostwo w związku, profil klubu w Extranecie, zgłoszenie drużyny do rozgrywek: ${liga?.nazwa ?? "liga"}. ${tryb === "dopisanie" ? "Klub dopisany do grupy jako nowa drużyna." : "Klub przejmuje miejsce wycofanej drużyny (zastąpienie)."}`, koszt: wpisowe, tygodnie: 2, ok: true,
      wplyw: `Opłata za udział ${wpisowe.toLocaleString("pl-PL")} zł co sezon (termin: przed 1. kolejką).` },
    { id: "licencja", tytul: `3. ${poziom <= 4 ? "Licencja klubowa PZPN" : "Uprawnienia do gry"}`, opis: poziom <= 4 ? `Kryteria sportowe, prawne, finansowe i infrastrukturalne — min. ${minPoj.toLocaleString("pl-PL")} miejsc siedzących.` : "Obiekt dopuszczony przez ZPN, drużyna zgłoszona w terminie, zawodnicy z ważnymi badaniami.", koszt: poziom <= 4 ? 2_000 : 0, tygodnie: poziom <= 4 ? 6 : 1, ok: true,
      wplyw: poziom <= 4 ? "Bez licencji na wyższy szczebel nie awansujesz." : "Bez dopuszczenia obiektu mecz u siebie gra się na boisku zastępczym." },
    { id: "obiekt", tytul: `4. Obiekt: ${OBIEKTY[z.obiekt].et}`, opis: `${OBIEKTY[z.obiekt].opis} Wymiary boiska 90–120 × 45–90 m (Przepisy Gry), szatnie z natryskami, zadaszone ławki${minPoj ? `, min. ${minPoj} miejsc siedzących` : ""}.`, koszt: kosztObiektu, tygodnie: z.obiekt === "budowa" ? 10 : 1, ok: !(z.obiekt !== "budowa" && minPoj > 0 && (o.pojemnosc ?? 0) < minPoj && z.obiekt === "gminny"),
      wplyw: z.obiekt === "budowa" ? "Pełna pojemność od 1. kolejki, lepsza murawa." : z.obiekt === "wynajem" ? `Opłata za ${meczeU} meczów u siebie z góry: ${kosztObiektu.toLocaleString("pl-PL")} zł; trybuna sąsiada.` : "Pojemność bez zmian, tanio." },
    { id: "kadra", tytul: `5. Pierwsza kadra: ${NABORY[z.kadra].et}`, opis: NABORY[z.kadra].opis, koszt: 0, tygodnie: 2, ok: true,
      wplyw: `Wiek ${NABORY[z.kadra].wiek >= 0 ? "+" : ""}${NABORY[z.kadra].wiek} l., poziom ${NABORY[z.kadra].umiej >= 0 ? "+" : ""}${NABORY[z.kadra].umiej} OVR, pensje ×${String(NABORY[z.kadra].pensja).replace(".", ",")}.` },
    { id: "sztab", tytul: `6. Sztab: ${SZTABY[z.sztab].et}`, opis: `${SZTABY[z.sztab].opis} Trener prowadzący musi mieć licencję UEFA ${lic === "PRO" ? "Pro" : lic} (wymóg tego szczebla).`, koszt: SZTABY[z.sztab].kosztSezon, tygodnie: 0, ok: true,
      wplyw: SZTABY[z.sztab].umiej ? `Przygotowanie drużyny ${SZTABY[z.sztab].umiej > 0 ? "+" : ""}${SZTABY[z.sztab].umiej} OVR.` : "Bez wpływu na poziom." },
  ];
  for (const k of kroki) if (!k.ok && k.id === "obiekt") bledy.push(`Obiekt gminny ma za mało miejsc siedzących na licencję tego szczebla (min. ${minPoj}). Wybierz budowę albo wynajem, albo zwiększ pojemność.`);
  return { kroki, bledy, koszt: kroki.reduce((a, k) => a + k.koszt, 0), tygodnie: kroki.reduce((a, k) => a + k.tygodnie, 0), tryb };
}

/** Skutki zakładania w świecie (wołane z stworzWlasnyKlub — oba tryby). Deterministyczne. */
export function zastosujZakladanie(s: StanGry, klubId: string, z: ZakladanieKlubu): void {
  const k = s.kluby[klubId]; if (!k) return;
  const idx = Math.max(0, k.poziom - 1);
  const pr = procesZakladania(s, idx, z, { pojemnosc: k.pojemnosc });
  const f = FORMY[z.forma];
  // właściciel z kreatora zostaje, o ile pasuje do formy prawnej (spółka ↔ spółka/inwestor; stowarzyszenie/UKS ↔ stowarzyszenie/samorząd)
  const spolka = z.forma === "spzoo" || z.forma === "sa";
  if (spolka !== (k.wlasciciel === "spolka" || k.wlasciciel === "inwestor")) k.wlasciciel = f.wlasciciel;
  k.zakladanie = { ...z };
  if (z.obiekt === "budowa") { k.zakladanie.wartoscObiektu = pr.kroki.find((x) => x.id === "obiekt")?.koszt ?? 0; k.zakladanie.rokObiektu = dataGry(s).getFullYear(); } // punkt 108: podstawa podatku od budowli
  k.kasa = Math.max(0, k.kasa - pr.kroki.filter((x) => x.id !== "zgloszenie").reduce((a, x) => a + x.koszt, 0)); // wpisowe pobiera engine/zgloszenie w terminie
  k.renoma = Math.max(0.05, k.renoma + f.renoma);
  if (z.obiekt === "wynajem") { const sas = s.ligi[idx]?.kluby.map((id) => s.kluby[id]).filter((x) => x && x.id !== k.id).sort((a, b) => (b.pojemnosc ?? 0) - (a.pojemnosc ?? 0))[0]; if (sas) k.pojemnosc = Math.max(k.pojemnosc ?? 0, Math.round((sas.pojemnosc ?? 0) * 0.75)); }
  if (z.obiekt === "budowa") { k.pojemnosc = Math.max(k.pojemnosc ?? 0, minPojemnoscLicencji(k.poziom) || k.pojemnosc || 300); k.murawa = k.murawa === "podgrzewana" ? k.murawa : "naturalna"; }
  // wynajem: opłata za mecze u siebie z góry na sezon (w kosztach procesu — krok „obiekt”)
  // kadra: wiek i poziom wg naboru, przygotowanie wg sztabu
  const nb = NABORY[z.kadra], dU = nb.umiej + SZTABY[z.sztab].umiej;
  for (const id of k.zawodnicy) {
    const x = s.zawodnicy[id]; if (!x) continue;
    x.wiek = Math.max(16, Math.min(38, x.wiek + nb.wiek));
    if (dU && x.atrybuty) { for (const a of Object.keys(x.atrybuty) as (keyof typeof x.atrybuty)[]) if (a !== "prz") x.atrybuty[a] = Math.max(1, Math.min(99, x.atrybuty[a] + dU)); x.umiej = Math.max(1, Math.min(99, x.umiej + dU)); x.potencjal = Math.max(x.umiej, x.potencjal + (nb.wiek < 0 ? 4 : nb.wiek > 3 ? -3 : 0)); }
    if (x.pensja) x.pensja = Math.round(x.pensja * nb.pensja);
  }
  s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: `🏛 ${k.nazwa}: ${f.et.toLowerCase()} zarejestrowane, klub ${pr.tryb === "dopisanie" ? "dopisany do grupy" : "przejął miejsce w lidze"} (${s.ligi[idx]?.nazwa ?? "liga"}). Obiekt: ${OBIEKTY[z.obiekt].et.toLowerCase()}, kadra: ${nb.et.toLowerCase()}, sztab: ${SZTABY[z.sztab].et.toLowerCase()}.` });
}
