// Wskaźnik kosztów kadry UEFA (squad cost ratio) — przepisy UEFA o licencjonowaniu i zrównoważeniu finansowym
// (Club Licensing and Financial Sustainability Regulations, edycja 2022, wdrażane etapami):
//  • dotyczy klubów grających w rozgrywkach UEFA; próg 90% (2023), 80% (2024), 70% (od 2025 — sezon 2025/26 i dalej);
//  • licznik: wynagrodzenia zawodników i pierwszego trenera + amortyzacja kart zawodniczych + opłaty agentów;
//  • mianownik: skorygowane przychody operacyjne + zysk ze sprzedaży zawodników (bez dopłat właściciela);
//  • kara: kwota pieniężna proporcjonalna do nadwyżki ponad próg; przy „istotnym naruszeniu” także środki sportowe,
//    m.in. ograniczenie zgłaszania nowych zawodników na listę A; część kar w ugodach bywa warunkowa.
// Potwierdzone (komunikaty UEFA z 2025 r. o rozliczeniu monitoringu): progi 90/80/70%, kary proporcjonalne do nadwyżki,
//  ugody z częścią warunkową, ograniczenie listy A jako środek. NIEPOTWIERDZONE (regulaminu PDF nie udało się odczytać):
//  dokładne widełki procentowe kar i próg „istotnego naruszenia” — poniżej to model gry (WIDELKI, ISTOTNE_PP).
// Uproszczenia gry: okres pomiaru = sezon gry (UEFA liczy rok kalendarzowy), amortyzacja ≈ 1/3 wydatków transferowych sezonu,
//  udział pierwszego trenera ≈ 15% kosztów sztabu. Liczone tylko dla klubu gracza (kluby AI nie płacą kar UEFA w modelu).
import type { StanGry } from "../types";
import { rokJesieni } from "../kalendarz";
import { przytnijSkrzynke } from "../skrzynka";
import { ksieguj } from "./ksiega";
import type { Sumy } from "./typy";

export interface WpisUefaKoszty {
  sezon: number;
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

// Model gry — NIEPOTWIERDZONE widełki: część nadwyżki płacona jako kara, wg przekroczenia w punktach procentowych.
const WIDELKI: [number, number][] = [[10, 0.15], [20, 0.3], [Infinity, 0.45]];
const ISTOTNE_PP = 20;           // model gry: powyżej 20 pp nad progiem — istotne naruszenie
const KURS_EUR = 4.3;

const w = (sumy: Sumy, kat: keyof Sumy, i: 0 | 1) => Math.abs(sumy[kat]?.[i] ?? 0);

/** Licznik i mianownik wskaźnika z sum kategorii księgi. */
export function wskaznikZSum(sumy: Sumy): { licznik: number; mianownik: number; wskaznik: number } {
  const licznik = w(sumy, "pensje", 1) + w(sumy, "premie", 1) + 0.15 * w(sumy, "sztab", 1) + w(sumy, "transfery", 1) / 3;
  const mianownik = w(sumy, "bilety", 0) + w(sumy, "dzienMeczowy", 0) + w(sumy, "tv", 0) + w(sumy, "sponsorzy", 0)
    + w(sumy, "sklep", 0) + w(sumy, "nagrody", 0) + w(sumy, "dotacje", 0) + w(sumy, "transfery", 0);
  return { licznik, mianownik, wskaznik: mianownik > 0 ? (licznik / mianownik) * 100 : licznik > 0 ? 999 : 0 };
}

/** Czy klub gracza gra w tym sezonie w rozgrywkach UEFA. */
export function graWEuropie(s: StanGry, klubId = s.mojKlub): boolean {
  if (klubId === s.mojKlub && s.europa) return true;
  return !!s.uefa?.przydzialPL?.some((p) => p.k === `pl:${klubId}`);
}

function wiad(s: StanGry, tekst: string) { s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst }); przytnijSkrzynke(s); }
const mln = (x: number) => `${(x / 1e6).toLocaleString("pl-PL", { maximumFractionDigits: 1 })} mln zł`;

function wpis(s: StanGry): WpisUefaKoszty | undefined { return s.uefaKoszty?.find((x) => x.sezon === s.sezon); }

/** Ostrzeżenia w trakcie sezonu (wołane z próbki kasy, raz w tygodniu): 10 pp przed progiem i po jego przekroczeniu. */
export function ostrzezenieWskaznikaKadry(s: StanGry): void {
  if (!graWEuropie(s)) return;
  const kk = s.ksiega?.kluby[s.mojKlub]; if (!kk || (s.ksiega?.kasa.length ?? 0) < 8) return; // co najmniej ~2 miesiące danych
  const { licznik, mianownik, wskaznik } = wskaznikZSum(kk.sumy); const prog = progUefa(s.sezon);
  const lista = (s.uefaKoszty ??= []);
  let x = wpis(s); if (!x) { x = { sezon: s.sezon, wskaznik: 0, prog, licznik: 0, mianownik: 0 }; lista.push(x); }
  Object.assign(x, { wskaznik: Math.round(wskaznik * 10) / 10, licznik: Math.round(licznik), mianownik: Math.round(mianownik) });
  const wyslane = (x.ostrzezenia ??= []);
  for (const p of [prog - 10, prog]) {
    if (wskaznik >= p && !wyslane.includes(p)) {
      wyslane.push(p);
      wiad(s, p < prog
        ? `📊 Dyrektor finansowy: wskaźnik kosztów kadry UEFA w tym sezonie to ${Math.round(wskaznik)}% (dopuszczalne ${prog}%). Płace, premie i transfery zbliżają nas do limitu — przy przekroczeniu UEFA nałoży karę.`
        : `⚠️ Wskaźnik kosztów kadry UEFA przekroczył ${prog}%: ${Math.round(wskaznik)}% (płace i transfery ${mln(licznik)} wobec przychodów ${mln(mianownik)}). Jeśli tak zostanie do końca sezonu — kara finansowa, a przy dużym przekroczeniu mniej miejsc na liście A.`);
    }
  }
}

/** Rozliczenie na koniec sezonu (hak w przelomSezonuKsiegi, przed zamknięciem sezonu w księdze). */
export function rozliczWskaznikKadry(s: StanGry): void {
  if (!graWEuropie(s)) return;
  const kk = s.ksiega?.kluby[s.mojKlub]; if (!kk) return;
  const { licznik, mianownik, wskaznik } = wskaznikZSum(kk.sumy); const prog = progUefa(s.sezon);
  const lista = (s.uefaKoszty ??= []);
  let x = wpis(s); if (!x) { x = { sezon: s.sezon, wskaznik: 0, prog, licznik: 0, mianownik: 0 }; lista.push(x); }
  Object.assign(x, { wskaznik: Math.round(wskaznik * 10) / 10, prog, licznik: Math.round(licznik), mianownik: Math.round(mianownik) });
  const poprz = lista.find((y) => y.sezon === s.sezon - 1);
  if (wskaznik <= prog) {
    wiad(s, `✅ Monitoring UEFA: wskaźnik kosztów kadry ${Math.round(wskaznik)}% — w limicie ${prog}%.${poprz?.warunkowa ? ` Warunkowa część zeszłorocznej kary (${mln(poprz.warunkowa)}) przepada — warunki ugody spełnione.` : ""}`);
    s.uefaKoszty = lista.slice(-10); return;
  }
  const nadwyzka = licznik - (prog / 100) * mianownik;
  const pp = wskaznik - prog;
  const stawka = WIDELKI.find(([g]) => pp <= g)![1];
  const kara = Math.round((nadwyzka * stawka) / 1000) * 1000;
  const bezw = Math.round(kara * 0.5 / 1000) * 1000, warunkowa = kara - bezw;
  const zalegla = poprz?.warunkowa ?? 0; // naruszenie drugi raz z rzędu — warunkowa część z ugody staje się wymagalna
  const doZaplaty = bezw + zalegla;
  x.kara = doZaplaty; x.warunkowa = warunkowa; x.ograniczenieListyA = pp > ISTOTNE_PP;
  const k = s.kluby[s.mojKlub];
  if (k && doZaplaty > 0) { k.kasa -= doZaplaty; ksieguj(s, s.mojKlub, -doZaplaty, "kary"); }
  wiad(s, `🇪🇺 Monitoring UEFA: wskaźnik kosztów kadry ${Math.round(wskaznik)}% przy limicie ${prog}% (nadwyżka ${mln(nadwyzka)}). Ugoda z organem kontroli finansowej klubów UEFA: kara ${mln(kara)} (ok. ${(Math.round(kara / KURS_EUR / 1e5) / 10).toLocaleString("pl-PL")} mln euro) — płatne teraz ${mln(bezw)}, reszta warunkowo, jeśli w kolejnym sezonie znów przekroczymy próg.${zalegla ? ` Ponowne naruszenie: płacimy też zeszłoroczną część warunkową (${mln(zalegla)}).` : ""}${x.ograniczenieListyA ? " Istotne naruszenie: w kolejnym sezonie na liście A zgłosimy najwyżej 23 zawodników." : ""}`);
  s.uefaKoszty = lista.slice(-10);
}

/** Limit listy A w rozgrywkach UEFA (25, a po istotnym naruszeniu w poprzednim sezonie — 23; model gry). */
export function limitListyA(s: StanGry, klubId: string): number {
  if (klubId !== s.mojKlub) return 25;
  return s.uefaKoszty?.some((x) => x.sezon === s.sezon - 1 && x.ograniczenieListyA) ? 23 : 25;
}
