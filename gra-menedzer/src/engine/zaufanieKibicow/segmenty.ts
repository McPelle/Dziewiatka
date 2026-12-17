// Grupy kibiców klubu (segmenty) — kto chodzi na mecze i kto głosuje w sondażach. Udziały zależą od szczebla, modelu
// własności, wieku klubu i renomy. Bez nazw prawdziwych grup kibicowskich (te są tylko na flagach) — tu wyłącznie role.
import type { Klub, StanGry } from "../types";

export interface Segment {
  id: string;
  nazwa: string;
  udzial: number;   // udział w bazie kibiców (suma = 1)
  frekw: number;    // skłonność do głosowania (0–1)
  T: number;        // przywiązanie do tradycji (herb, barwy, nazwa, „swoi”)
  C: number;        // wrażliwość na ceny
  S: number;        // głód sukcesu „tu i teraz”
  N: number;        // otwartość na nowości (marketing, nowy stadion, nowy znak)
  R: number;        // perspektywa rodzinna (dzieci, ulgi, bezpieczeństwo)
}

type Wzor = Omit<Segment, "udzial"> & { u: [number, number, number] }; // udział: [Ekstraklasa–2. Liga, III–IV liga, niżej]

const WZORY: Wzor[] = [
  { id: "mlyn", nazwa: "Młyn i stowarzyszenie kibiców", u: [0.17, 0.14, 0.07], frekw: 0.78, T: 1, C: 0.55, S: 0.6, N: 0.1, R: 0.1 },
  { id: "karnet", nazwa: "Karnetowicze — stali bywalcy", u: [0.25, 0.2, 0.1], frekw: 0.45, T: 0.65, C: 0.55, S: 0.7, N: 0.4, R: 0.3 },
  { id: "rodziny", nazwa: "Rodziny z dziećmi", u: [0.15, 0.14, 0.12], frekw: 0.25, T: 0.3, C: 0.9, S: 0.3, N: 0.6, R: 1 },
  { id: "okaz", nazwa: "Kibice okazjonalni", u: [0.2, 0.14, 0.08], frekw: 0.12, T: 0.2, C: 0.7, S: 0.85, N: 0.7, R: 0.3 },
  { id: "seniorzy", nazwa: "Starsi kibice („pamiętamy dawne czasy”)", u: [0.1, 0.13, 0.14], frekw: 0.38, T: 0.95, C: 0.8, S: 0.4, N: 0.1, R: 0.4 },
  { id: "siec", nazwa: "Sympatycy w sieci i na emigracji", u: [0.13, 0.08, 0.05], frekw: 0.3, T: 0.5, C: 0.15, S: 0.8, N: 0.85, R: 0.2 },
  { id: "sasiedzi", nazwa: "Mieszkańcy i sąsiedzi", u: [0, 0.1, 0.24], frekw: 0.3, T: 0.6, C: 0.8, S: 0.4, N: 0.4, R: 0.6 },
  { id: "rodzinyZaw", nazwa: "Rodziny i znajomi zawodników", u: [0, 0.03, 0.12], frekw: 0.7, T: 0.4, C: 0.5, S: 0.6, N: 0.5, R: 0.7 },
  { id: "dzialacze", nazwa: "Działacze i lokalni sponsorzy", u: [0, 0.04, 0.08], frekw: 0.85, T: 0.5, C: 0.2, S: 0.6, N: 0.6, R: 0.3 },
];

const pasmo = (p: number) => (p <= 3 ? 0 : p <= 5 ? 1 : 2);

/** Segmenty kibiców klubu (udziały znormalizowane). */
export function segmentyKibicow(s: StanGry, k: Klub): Segment[] {
  const b = pasmo(k.poziom);
  const wiek = k.zalozony ? s.sezon - k.zalozony : 50;
  const tr = wiek >= 90 ? 0.1 : wiek >= 60 ? 0.06 : wiek < 25 ? -0.1 : 0; // stary klub — więcej tradycji u wszystkich
  const out = WZORY.map(({ u, ...w }) => {
    let udz = u[b];
    if (w.id === "mlyn" && k.wlasciciel === "stowarzyszenie") udz *= 1.35;
    if (w.id === "siec") udz *= 0.7 + (k.renoma ?? 0.3);
    if (w.id === "seniorzy" && wiek >= 70) udz *= 1.25;
    return { ...w, udzial: udz, T: Math.max(0, Math.min(1, w.T + tr)) };
  }).filter((x) => x.udzial > 0);
  const suma = out.reduce((a, x) => a + x.udzial, 0);
  for (const x of out) x.udzial /= suma;
  return out;
}

/** Baza kibiców, która w ogóle słyszy o sondażu (osoby) — od dziesiątek tysięcy w Ekstraklasie do kilkudziesięciu w klasie B. */
export function bazaKibicow(k: Klub): number {
  const B = [24000, 7000, 3000, 1300, 550, 320, 190, 110, 75, 55, 45, 40];
  return Math.round(B[Math.max(0, Math.min(B.length - 1, k.poziom - 1))] * (0.6 + (k.renoma ?? 0.3)));
}
