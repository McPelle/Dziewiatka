// Wskaźnik kosztów kadry UEFA (squad cost ratio) — przepisy UEFA o licencjonowaniu i zrównoważeniu finansowym
// (Club Licensing and Financial Sustainability Regulations, edycja 2022, wdrażane etapami):
//  • dotyczy klubów grających w rozgrywkach UEFA; próg 90% (2023), 80% (2024), 70% (od 2025 — sezon 2025/26 i dalej);
//  • licznik: wynagrodzenia zawodników i pierwszego trenera + amortyzacja kart zawodniczych + opłaty agentów;
//  • mianownik: skorygowane przychody operacyjne + zysk ze sprzedaży zawodników (bez dopłat właściciela);
//  • kara: kwota pieniężna proporcjonalna do nadwyżki ponad próg; przy „istotnym naruszeniu” także środki sportowe,
//    m.in. ograniczenie zgłaszania nowych zawodników na listę A; część kar w ugodach bywa warunkowa.
// 2.1.20 (P90) — wg CL&FS Regulations, edycja 2025 (art. 93–94, załącznik K i L):
//  • okres: 12 miesięcy do 31 grudnia w trakcie sezonu licencyjnego (art. 93.04 a) — dla sezonu 2026/27 rok 2026;
//    gra składa go z dwóch sezonów księgi: styczeń–czerwiec z poprzedniego sezonu i lipiec–grudzień z bieżącego
//    (stan „na 31 grudnia” = pierwsza próbka tygodniowa w przerwie zimowej — model gry);
//  • licznik: wynagrodzenia (zawodnicy, pierwszy trener ≈ 15% kosztów sztabu — model), premie, amortyzacja kart
//    zawodniczych liniowo przez długość kontraktu od dnia nabycia do pełnego umorzenia albo odejścia (zał. K, 3.b–c);
//  • mianownik: przychody operacyjne + wynik na zbyciu kart (cena sprzedaży − wartość księgowa) z 36 miesięcy do 31 grudnia,
//    przeliczony na 12 miesięcy (art. 93.04 b); wychowanek i zawodnik bez kwoty — wartość księgowa 0;
//  • kara (zał. L.3–L.4): procent nadwyżki licznika ponad 70% mianownika wg siatki; gra bierze środek przedziału siatki;
//    liczba naruszeń z ostatnich 4 sezonów; istotne naruszenie wg L.2 (>20 pp; >10 pp i naruszenie w 3 poprzednich; dwa
//    i więcej naruszeń w 3 poprzednich) — ograniczenie listy A (25 → 23, model gry) w kolejnym sezonie;
//  • te same reguły dla każdego polskiego klubu w pucharach UEFA (gracz i AI). Klub śledzony przez księgę — z księgi;
//    pozostałe (gracz poza ich ligą) — z planu budżetu (pensje kadry i przychody planu; model gry).
import type { StanGry } from "../types";
import { rokJesieni } from "../kalendarz";
import { przytnijSkrzynke } from "../skrzynka";
import { ksieguj } from "./ksiega";
import type { Sumy } from "./typy";
import { wpisyTransferow, type WpisTransferu } from "../rejestrTransferow";
import { budzetKlubu, kolejekKlubu, placeKlubu } from "../generatorFinansow/budzet";

export interface WpisUefaKoszty {
  sezon: number;
  klubId?: string;             // 2.1.20: każdy klub w pucharach UEFA (brak = klub gracza, stary zapis)
  wskaznik: number;            // % (licznik / mianownik × 100)
  prog: number;                // % obowiązujący w tym sezonie
  licznik: number; mianownik: number;
  kara?: number;               // zapłacona część kary (zł)
  warunkowa?: number;          // część warunkowa — płatna, jeśli klub naruszy próg w kolejnym sezonie
  ograniczenieListyA?: boolean; // istotne naruszenie: mniej miejsc na liście A w kolejnym sezonie
  ostrzezenia?: number[];      // progi ostrzeżeń w trakcie sezonu, już wysłane (np. [60, 70])
}

/** Próg wskaźnika wg roku zakończenia okresu (wdrożenie etapami). */
export function progUefa(sezon: number): number {
  const rok = rokJesieni(sezon) + 1;
  return rok <= 2023 ? 90 : rok === 2024 ? 80 : 70;
}

// Zał. L.4: [górna granica pp, [1. raz, 2. raz, 3. raz, 4. raz]] — środek przedziału siatki (np. 10–25% → 17,5%).
const SIATKA: [number, number[]][] = [[10, [0.175, 0.375, 0.625, 0.875]], [20, [0.375, 0.625, 0.875, 0.875]], [30, [0.625, 0.875, 0.875, 0.875]], [Infinity, [0.875, 0.875, 0.875, 0.875]]];
const KURS_EUR = 4.3;
const w = (sumy: Sumy, kat: keyof Sumy, i: 0 | 1) => Math.abs(sumy[kat]?.[i] ?? 0);

/** Licznik i mianownik wskaźnika z sum kategorii księgi. */
export function wskaznikZSum(sumy: Sumy): { licznik: number; mianownik: number; wskaznik: number } {
  const licznik = w(sumy, "pensje", 1) + w(sumy, "premie", 1) + 0.15 * w(sumy, "sztab", 1) + w(sumy, "transfery", 1) / 3;
  const mianownik = w(sumy, "bilety", 0) + w(sumy, "dzienMeczowy", 0) + w(sumy, "tv", 0) + w(sumy, "sponsorzy", 0)
    + w(sumy, "sklep", 0) + w(sumy, "nagrody", 0) + w(sumy, "dotacje", 0) + w(sumy, "transfery", 0);
  return { licznik, mianownik, wskaznik: mianownik > 0 ? (licznik / mianownik) * 100 : licznik > 0 ? 999 : 0 };
}

/** Czy klub gra w tym sezonie w rozgrywkach UEFA. */
export function graWEuropie(s: StanGry, klubId = s.mojKlub): boolean {
  if (klubId === s.mojKlub && s.europa) return true;
  return !!s.uefa?.przydzialPL?.some((p) => p.k === `pl:${klubId}`);
}
/** Polskie kluby w rozgrywkach UEFA tego sezonu (gracz i AI). */
export function klubyWEuropie(s: StanGry): string[] {
  const ids = new Set<string>((s.uefa?.przydzialPL ?? []).map((p) => p.k.startsWith("pl:") ? p.k.slice(3) : "").filter((id) => !!s.kluby[id]));
  if (s.europa && s.kluby[s.mojKlub]) ids.add(s.mojKlub);
  return [...ids];
}

type Czesci = [number, number]; // [koszty kadry bez amortyzacji, przychody operacyjne]
export interface StanUefaKal { sezon: number; zima: Record<string, Czesci>; poprz?: { sezon: number; zima: Record<string, Czesci>; caly: Record<string, Czesci> } }
const czesciZSum = (sumy: Sumy): Czesci => [w(sumy, "pensje", 1) + w(sumy, "premie", 1) + 0.15 * w(sumy, "sztab", 1),
  w(sumy, "bilety", 0) + w(sumy, "dzienMeczowy", 0) + w(sumy, "tv", 0) + w(sumy, "sponsorzy", 0) + w(sumy, "sklep", 0) + w(sumy, "nagrody", 0) + w(sumy, "dotacje", 0)];
/** Części sezonu klubu: z księgi (klub śledzony) albo z planu budżetu (model; plan jest równy w czasie). `ulamek` — część sezonu. */
function czesciKlubu(s: StanGry, id: string, ulamek = 1): Czesci {
  const kk = s.ksiega?.kluby[id]; if (kk) return czesciZSum(kk.sumy);
  const k = s.kluby[id]; if (!k) return [0, 0];
  const b = budzetKlubu(s, k);
  return [Math.round(placeKlubu(s, k) * kolejekKlubu(s, k) * ulamek), Math.round(b.przychodyRazem * ulamek)];
}
const kal = (s: StanGry): StanUefaKal => { let x = s.uefaKal; if (!x || x.sezon !== s.sezon) { x = s.uefaKal = { sezon: s.sezon, zima: {}, poprz: x?.poprz }; } return x; };

/** Rok kalendarzowy wpisu rejestru transferów: okno letnie — rok jesieni sezonu, zimowe — rok następny. Miesiąc: lipiec / styczeń. */
const miesiacWpisu = (x: WpisTransferu) => (rokJesieni(x.s) + (x.o === "Z" ? 1 : 0)) * 12 + (x.o === "Z" ? 0 : 6);
const ZAKUP = new Set(["kupno", "klauzula", "transfer", "ekwiwalent", "odkup", "wymiana"]);

/** Amortyzacja kart zawodniczych klubu w roku `rok` i wynik na zbyciu kart w tym roku (zał. K). Liniowo przez długość
 *  kontraktu od nabycia (długość = do końca obecnej umowy zawodnika, gdy był nabyty w tej umowie; min. 1 rok). */
export function kartyKlubu(s: StanGry, nazwa: string, rok: number): { amortyzacja: number; zbycie: number } {
  const w0 = wpisyTransferow(s); let amortyzacja = 0, zbycie = 0;
  const od = rok * 12, doM = od + 12;
  const nabycia = new Map<string, { m: number; kw: number; mies: number }>();
  for (const x of w0) {
    if (x.do === nazwa && (x.k ?? 0) > 0 && ZAKUP.has(x.t)) {
      const z = s.zawodnicy[x.z]; const lat = Math.max(1, (z?.kontraktDo ?? x.s + 3) - x.s);
      nabycia.set(x.z, { m: miesiacWpisu(x), kw: x.k!, mies: lat * 12 });
    } else if (x.od === nazwa && x.do !== nazwa && x.t !== "wypozyczenie" && x.t !== "powrot") {
      const n = nabycia.get(x.z); const mOdejscia = miesiacWpisu(x);
      const umorz = n ? Math.min(n.kw, (n.kw / n.mies) * Math.max(0, mOdejscia - n.m)) : 0;
      if (mOdejscia >= od && mOdejscia < doM && (x.k ?? 0) > 0) zbycie += x.k! - (n ? n.kw - umorz : 0);
      if (n) { amortyzacja += (n.kw / n.mies) * Math.max(0, Math.min(mOdejscia, n.m + n.mies, doM) - Math.max(n.m, od)); nabycia.delete(x.z); }
    }
  }
  for (const n of nabycia.values()) amortyzacja += (n.kw / n.mies) * Math.max(0, Math.min(n.m + n.mies, doM) - Math.max(n.m, od));
  return { amortyzacja: Math.round(amortyzacja), zbycie: Math.round(zbycie) };
}

/** Wskaźnik kosztów kadry klubu za rok kalendarzowy do 31 grudnia w trakcie sezonu `s.sezon` (art. 93). */
export function wskaznikRoku(s: StanGry, klubId: string): { licznik: number; mianownik: number; wskaznik: number; rok: number } {
  const k = s.kluby[klubId]; const rok = rokJesieni(s.sezon);
  const x = kal(s); const p = x.poprz?.sezon === s.sezon - 1 ? x.poprz : undefined;
  const lipGru = x.zima[klubId] ?? czesciKlubu(s, klubId, 0.5);
  const styCze: Czesci = p?.caly[klubId] && p.zima[klubId] ? [p.caly[klubId][0] - p.zima[klubId][0], p.caly[klubId][1] - p.zima[klubId][1]] : lipGru; // brak danych z poprzedniego sezonu — jak druga połowa (model)
  const nazwa = k?.nazwa ?? "";
  const karty = kartyKlubu(s, nazwa, rok);
  const zbycie36 = (kartyKlubu(s, nazwa, rok - 2).zbycie + kartyKlubu(s, nazwa, rok - 1).zbycie + karty.zbycie) / 3;
  const licznik = Math.max(0, styCze[0]) + lipGru[0] + karty.amortyzacja;
  const mianownik = Math.max(0, styCze[1] + lipGru[1] + zbycie36);
  return { licznik, mianownik, rok, wskaznik: mianownik > 0 ? (licznik / mianownik) * 100 : licznik > 0 ? 999 : 0 };
}

function wiad(s: StanGry, tekst: string) { s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst }); przytnijSkrzynke(s); }
const mln = (x: number) => `${(x / 1e6).toLocaleString("pl-PL", { maximumFractionDigits: 1 })} mln zł`;

function wpis(s: StanGry, klubId: string): WpisUefaKoszty | undefined { return s.uefaKoszty?.find((x) => x.sezon === s.sezon && (x.klubId ?? s.mojKlub) === klubId); }

/** Ostrzeżenia w trakcie sezonu (wołane z próbki kasy, raz w tygodniu): 10 pp przed progiem i po jego przekroczeniu.
 *  2.1.20: w przerwie zimowej zapis stanu „na 31 grudnia” dla każdego klubu w pucharach UEFA. */
export function ostrzezenieWskaznikaKadry(s: StanGry): void {
  const ids = klubyWEuropie(s); if (!ids.length) return;
  if (s.okres?.rodzaj === "zima") { const x = kal(s); for (const id of ids) if (!x.zima[id]) x.zima[id] = czesciKlubu(s, id, 0.5); }
  if (!graWEuropie(s)) return;
  const kk = s.ksiega?.kluby[s.mojKlub]; if (!kk || (s.ksiega?.kasa.length ?? 0) < 8) return; // co najmniej ~2 miesiące danych
  const { licznik, mianownik, wskaznik } = wskaznikRoku(s, s.mojKlub); const prog = progUefa(s.sezon);
  const lista = (s.uefaKoszty ??= []);
  let x = wpis(s, s.mojKlub); if (!x) { x = { sezon: s.sezon, klubId: s.mojKlub, wskaznik: 0, prog, licznik: 0, mianownik: 0 }; lista.push(x); }
  Object.assign(x, { wskaznik: Math.round(wskaznik * 10) / 10, licznik: Math.round(licznik), mianownik: Math.round(mianownik) });
  const wyslane = (x.ostrzezenia ??= []);
  for (const p of [prog - 10, prog]) {
    if (wskaznik >= p && !wyslane.includes(p)) {
      wyslane.push(p);
      wiad(s, p < prog
        ? `📊 Dyrektor finansowy: wskaźnik kosztów kadry UEFA za rok ${rokJesieni(s.sezon)} to ${Math.round(wskaznik)}% (dopuszczalne ${prog}%). Płace, premie i amortyzacja kart zbliżają nas do limitu — przy przekroczeniu UEFA nałoży karę finansową.`
        : `⚠️ Wskaźnik kosztów kadry UEFA za rok ${rokJesieni(s.sezon)} przekroczył ${prog}%: ${Math.round(wskaznik)}% (płace i amortyzacja ${mln(licznik)} wobec przychodów ${mln(mianownik)}). Jeśli tak zostanie do 31 grudnia — kara finansowa, a przy istotnym naruszeniu także węższa lista A.`);
    }
  }
}

/** Rozliczenie na koniec sezonu licencyjnego (hak w przelomSezonuKsiegi, przed zamknięciem sezonu w księdze):
 *  każdy polski klub w pucharach UEFA (gracz i AI), te same reguły. Potem zapis sezonu do składania roku kalendarzowego. */
export function rozliczWskaznikKadry(s: StanGry): void {
  const ids = klubyWEuropie(s);
  for (const id of ids) rozliczKlub(s, id);
  const x = kal(s); const caly: Record<string, Czesci> = {};
  for (const id of new Set([...ids, ...Object.keys(x.zima)])) caly[id] = czesciKlubu(s, id, 1);
  x.poprz = { sezon: s.sezon, zima: JSON.parse(JSON.stringify(x.zima)) as typeof x.zima, caly }; // kopia: bez współdzielenia z x.zima (zapis = gra bez przerwy, sesja 2)
  if (s.uefaKoszty) s.uefaKoszty = s.uefaKoszty.filter((y) => y.sezon >= s.sezon - 9);
}

function rozliczKlub(s: StanGry, klubId: string): void {
  const gracz = klubId === s.mojKlub; const k = s.kluby[klubId]; if (!k) return;
  const { licznik, mianownik, wskaznik, rok } = wskaznikRoku(s, klubId); const prog = progUefa(s.sezon);
  const lista = (s.uefaKoszty ??= []);
  let x = wpis(s, klubId); if (!x) { x = { sezon: s.sezon, klubId, wskaznik: 0, prog, licznik: 0, mianownik: 0 }; lista.push(x); }
  Object.assign(x, { klubId, wskaznik: Math.round(wskaznik * 10) / 10, prog, licznik: Math.round(licznik), mianownik: Math.round(mianownik) });
  const wcz = lista.filter((y) => y.sezon < s.sezon && y.sezon >= s.sezon - 3 && (y.klubId ?? s.mojKlub) === klubId && y.wskaznik > y.prog);
  if (wskaznik <= prog) {
    if (gracz) wiad(s, `✅ Monitoring UEFA: wskaźnik kosztów kadry za rok ${rok} ${Math.round(wskaznik)}% — w limicie ${prog}%.`);
    return;
  }
  const nadwyzka = licznik - (prog / 100) * mianownik; // zał. L.3.2
  const pp = wskaznik - prog;
  const ktory = Math.min(4, wcz.length + 1); // naruszenie w tym i 3 poprzednich sezonach (L.3.3)
  const stawka = SIATKA.find(([g]) => pp <= g)![1][ktory - 1];
  const kara = Math.max(0, Math.round((nadwyzka * stawka) / 1000) * 1000);
  const istotne = pp > 20 || (pp > 10 && wcz.length >= 1) || wcz.length >= 2; // zał. L.2
  x.kara = kara; x.ograniczenieListyA = istotne;
  if (kara > 0) { k.kasa -= kara; ksieguj(s, klubId, -kara, "kary"); }
  if (gracz) wiad(s, `🇪🇺 Monitoring UEFA: wskaźnik kosztów kadry za rok ${rok} — ${Math.round(wskaznik)}% przy limicie ${prog}% (nadwyżka ${mln(nadwyzka)}, ${ktory}. naruszenie w 4 sezonach). Kara finansowa ${mln(kara)} (ok. ${(Math.round(kara / KURS_EUR / 1e5) / 10).toLocaleString("pl-PL")} mln euro, ${Math.round(stawka * 100)}% nadwyżki) — potrącona z nagród UEFA.${istotne ? " Istotne naruszenie: w kolejnym sezonie lista A węższa o 2 zawodników." : ""}`);
}

/** Limit listy A w rozgrywkach UEFA (25, a po istotnym naruszeniu w poprzednim sezonie — 23; model gry). Każdy klub. */
export function limitListyA(s: StanGry, klubId: string): number {
  return s.uefaKoszty?.some((x) => x.sezon === s.sezon - 1 && (x.klubId ?? s.mojKlub) === klubId && x.ograniczenieListyA) ? 23 : 25;
}
