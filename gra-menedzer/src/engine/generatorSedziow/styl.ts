// Styl sędziego z DNA: surowość, konsekwencja, przepuszczanie gry, odporność na presję, forma.
// Wszystko deterministyczne (DNA + sezon + kolejka) — ten sam sędzia „gwiżdże tak samo” po wczytaniu zapisu.
//
// KALIBRACJA: mnożniki profilu meczowego mają średnią ≈ 1 w populacji sędziów (rozkłady symetryczne wokół 0,5),
// więc średnia kartek/karnych w lidze się nie zmienia — zmienia się tylko to, KTO daje więcej, a kto mniej.
// REALNI sędziowie (listy KS PZPN): styl jest wyłącznie fikcyjny, neutralny i ściśnięty do środka skali; nie mają
// „słabej formy”, niekonsekwencji ani uległości presji — generator nie przypisuje im błędów ani kontrowersji.
import { haszDna, losDna } from "../dna";
import type { ProfilMeczowy, StylSedziego } from "./typy";

const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

/** Styl z DNA. `real` = neutralny, ściśnięty do środka (bez cech negatywnych). */
export function stylZDna(dna: number, real = false): StylSedziego {
  const r = losDna(haszDna(`styl-sedziego:${dna}`));
  const g = () => (r() + r() + r()) / 3; // większość „przeciętna”, skrajności rzadkie (rozkład symetryczny wokół 0,5)
  const st: StylSedziego = { surowosc: g(), konsekwencja: g(), przepuszczanie: g(), odpornosc: g(), pozycja: g(), komunikacja: g(), kondycja: g() };
  if (!real) return st;
  const sc = (v: number) => 0.5 + (v - 0.5) * 0.45;
  return {
    surowosc: sc(st.surowosc), przepuszczanie: sc(st.przepuszczanie), pozycja: sc(st.pozycja), komunikacja: sc(st.komunikacja),
    // realni: zawsze co najmniej „dobrze” w cechach, które mogłyby sugerować błędy
    konsekwencja: 0.68 + st.konsekwencja * 0.2, odpornosc: 0.68 + st.odpornosc * 0.2, kondycja: 0.7 + st.kondycja * 0.2,
  };
}

/** Forma (−1..1) w danej kolejce: wolna fala w sezonie + szum tygodnia. Realni — zawsze 0 (neutralnie). */
export function formaSedziego(dna: number, sezon: number, kolejka: number, real = false, trend = 0): number {
  if (real) return 0;
  const r = losDna(haszDna(`forma-sedziego:${dna}:${sezon}`));
  const faza = r() * Math.PI * 2, okres = 6 + r() * 10, amp = 0.35 + r() * 0.35;
  const tydz = losDna(haszDna(`forma-tydzien:${dna}:${sezon}:${kolejka}`))() * 2 - 1;
  return clamp(Math.sin(faza + (kolejka / okres) * Math.PI * 2) * amp + tydz * 0.35 + trend, -1, 1);
}

/** Rozrzut decyzji sędziów wg szczebla (C-point silnika): im niżej, tym większa losowość mecz-do-meczu. */
export const rozrzutSzczebla = (poziom: number) => poziom <= 3 ? 0.04 : poziom <= 5 ? 0.09 : poziom <= 6 ? 0.13 : 0.18;

/** Stała tendencja kartkowa i „karna” sędziego (bez szumu meczu). */
export const bazaKartek = (st: StylSedziego) => 1 + 0.28 * (2 * st.surowosc - 1);
export const bazaKarnych = (st: StylSedziego) => 1 + 0.3 * (2 * (0.6 * st.surowosc + 0.4 * (1 - st.przepuszczanie)) - 1);

export interface KontekstMeczu { norma?: { kartki: number; karne: number }; poziom: number; derby?: boolean; puchar?: boolean; ziarno: string; sezon: number; kolejka: number; real?: boolean; trend?: number }

/** Profil na mecz: mnożniki silnika (średnio ≈ 1). */
export function profilMeczowy(dna: number, st: StylSedziego, k: KontekstMeczu): ProfilMeczowy {
  const r = losDna(haszDna(`profil-meczu:${dna}:${k.ziarno}`));
  const forma = formaSedziego(dna, k.sezon, k.kolejka, k.real, k.trend);
  // Niekonsekwencja: większy rozrzut przy niskiej konsekwencji i słabej dyspozycji (symetryczny — nie zmienia średniej).
  const J = rozrzutSzczebla(k.poziom) * (1.4 - st.konsekwencja * 0.8) * (1 + Math.max(0, -forma) * 0.5);
  // norma puli: średnia (ważona szansą obsady) tendencji sędziów, z których losowano — dzięki niej średnia ligi = 1
  // także przy małej puli (6 sędziów III ligi, ~25 sędziów Ekstraklasy), a nie tylko w nieskończonej populacji
  const kartki = clamp(bazaKartek(st) / (k.norma?.kartki ?? 1) + (r() * 2 - 1) * J, 0.55, 1.5);
  // Presja: derby > puchar > zwykły mecz; mniej odporny sędzia „oszczędza” gospodarzy (średnia stron = 1).
  const P = k.derby ? 1 : k.puchar ? 0.55 : 0.3;
  const bias = k.real ? 0 : (1 - st.odpornosc) * P * 0.16;
  const karne = clamp(bazaKarnych(st) / (k.norma?.karne ?? 1) + (r() * 2 - 1) * J * 0.6, 0.65, 1.35);
  const faule = clamp(1.12 - 0.24 * st.przepuszczanie + (r() * 2 - 1) * J * 0.3, 0.8, 1.2);
  return {
    kartki, dom: 1 - bias, gosc: 1 + bias, karne, faule,
    korzysc: clamp(0.15 + st.przepuszczanie * 0.55, 0.1, 0.75), forma,
    styl: kartki >= 1.15 ? "surowy" : kartki <= 0.85 ? "łagodny" : "normalny",
  };
}

// ——— opis słowny (kompozycyjny; realni — tylko neutralne frazy o stylu) ———
const POZ = (v: number, lo: string[], mid: string[], hi: string[], pick: () => number) => { const t = v < 0.4 ? lo : v > 0.6 ? hi : mid; return t[Math.floor(pick() * t.length)]; };

export function opisStylu(dna: number, st: StylSedziego, real = false): string {
  const r = losDna(haszDna(`opis-sedziego:${dna}`));
  const czesci: string[] = [];
  czesci.push(POZ(st.surowosc,
    ["rzadko sięga do kieszeni po kartki", "pozwala na grę kontaktową", "z kartkami raczej oszczędny"],
    ["kartki pokazuje w typowych sytuacjach", "z kartkami w normie", "karze kartkami bez przesady"],
    ["szybko sięga po żółtą kartkę", "ostro tnie faule taktyczne", "z kartkami nie czeka"], r));
  czesci.push(POZ(st.przepuszczanie,
    ["gwiżdże drobne przewinienia", "przerywa grę przy każdym kontakcie", "mało korzyści, dużo gwizdka"],
    ["korzyść stosuje z wyczuciem", "gra toczy się płynnie", "gwizdek w punkt"],
    ["chętnie stosuje korzyść", "puszcza grę, ile się da", "pozwala grać „po męsku”"], r));
  if (!real) {
    czesci.push(POZ(st.konsekwencja,
      ["bywa niekonsekwentny", "jedno przewinienie karze, podobne puszcza", "decyzje trudno przewidzieć"],
      ["zwykle trzyma jedną linię", "dość przewidywalny"],
      ["konsekwentny od pierwszej do ostatniej minuty", "trzyma jedną linię przez cały mecz", "przewidywalny w decyzjach"], r));
    czesci.push(POZ(st.odpornosc,
      ["ulega presji trybun", "w gorącej atmosferze gubi pewność", "słyszy każdy krzyk z ławki"],
      ["presję znosi poprawnie"],
      ["spokojny pod presją", "nie robią na nim wrażenia krzyki z trybun", "zimna krew w gorących meczach"], r));
  }
  czesci.push(POZ(st.komunikacja,
    ["mało rozmawia — gwizdek i gest", "dystans do zawodników"],
    ["krótko tłumaczy decyzje"],
    ["dużo rozmawia z kapitanami", "tłumaczy decyzje zawodnikom", "uspokaja gestem, zanim sięgnie po kartkę"], r));
  const t = czesci.join(", ");
  return t.charAt(0).toUpperCase() + t.slice(1) + ".";
}

/** Krótka etykieta stylu (do list i przedmeczowej zapowiedzi). */
export function etykietaStylu(st: StylSedziego): string {
  if (st.surowosc > 0.6) return st.przepuszczanie > 0.6 ? "surowy, ale puszcza grę" : "kartkowy";
  if (st.surowosc < 0.4) return st.przepuszczanie > 0.6 ? "pozwala grać" : "oszczędny w kartkach";
  return st.przepuszczanie > 0.6 ? "chętnie stosuje korzyść" : st.przepuszczanie < 0.4 ? "dużo gwiżdże" : "wyważony";
}
