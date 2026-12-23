// Spalony liczony z pozycji (Przepisy Gry, Przepis 11): w chwili podania napastnik jest na pozycji spalonej, gdy którąkolwiek
// częścią ciała, którą wolno zagrywać piłkę, jest bliżej linii bramkowej rywala niż piłka i przedostatni przeciwnik — tylko na
// połowie rywala. Tu: linia przedostatniego obrońcy wynika z BLOKU drużyny broniącej (wysokość linii, pułapka ofsajdowa),
// zgrania linii obrony (ustawianie się, koncentracja, gra zespołowa obrońców — „spóźniony” obrońca utrzymuje napastnika
// w grze) i z timingu wybiegnięcia napastnika (ustawianie się, decyzje, opanowanie). Decyzja: asystent związkowy myli się
// głównie przy różnicach kilkunastu centymetrów; sam sędzia główny (asystenci społeczni z klubów w klasach A–C) ocenia
// z kilkudziesięciu metrów — puszcza część spalonych i gwiżdże „na oko”. VAR (Ekstraklasa, I liga) sprawdza tylko
// sytuacje bramkowe (protokół IFAB) — w akcjach bez gola decyduje chorągiewka.
import type { StanGry, Zawodnik } from "../types";
import { detale, IDX } from "../umiejetnosci";
import type { BlokDruzyny, OcenaSpalonego } from "./typy";
import { rnd } from "../losuj"; // P43: losowość meczu z ziarnem (poza meczem — Math.random)

const um = (z: Zawodnik | undefined, k: keyof typeof IDX) => (z ? detale(z)[IDX[k]] : 45);
/** Rozkład normalny (Box–Muller) na podanym generatorze. */
function norm(r: () => number) { const u = Math.max(1e-9, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }

/** Zgranie linii obrony 0..1 (średnia ustawiania się, koncentracji i gry zespołowej obrońców). */
export function zgranieLinii(obroncy: Zawodnik[]): number {
  if (!obroncy.length) return 0.4;
  return Math.max(0.1, Math.min(1, obroncy.reduce((a, z) => a + um(z, "ust") * 0.45 + um(z, "konc") * 0.35 + um(z, "zesp") * 0.2, 0) / obroncy.length / 100));
}

/** Ocena podania za linię obrony: pozycja napastnika względem przedostatniego obrońcy i decyzja sędziów.
 *  `obsada`: "var"/"asystent" — pełna obsada; "klubowy" — asystenci społeczni (sędzia ocenia sam). */
export function ocenSpalonego(o: { napastnik?: Zawodnik; obroncy: Zawodnik[]; blok: BlokDruzyny; obsada: "var" | "asystent" | "klubowy"; r?: () => number }): OcenaSpalonego {
  const r = o.r ?? rnd; // P43: losowość meczu z ziarnem
  const zg = zgranieLinii(o.obroncy);
  // linia obrony (m od bramki obrońców) → oś ataku napastnika 0–100 (105 m)
  const liniaM = o.blok.linia + (o.blok.pulapka ? 1.5 : 0);
  // „spóźniony” obrońca: im słabsze zgranie (i przy pułapce), tym częściej ktoś zostaje z tyłu i utrzymuje napastnika w grze
  const lag = Math.abs(norm(r)) * (1.25 - zg) * (o.blok.pulapka ? 1.35 : 1) * 0.9;
  // timing napastnika: dobrze ustawiający się czeka na linii; nerwowy/słaby decyzyjnie wybiega za wcześnie
  const n = o.napastnik;
  const mu = 0.15 - (um(n, "ust") - 50) / 100 * 0.9 - (um(n, "dec") - 50) / 100 * 0.4;
  const sigma = 0.9 + (100 - um(n, "opan")) / 250;
  const delta = mu + sigma * norm(r) - lag; // m; > 0 = spalony
  const efLinia = liniaM - lag;
  const liniaV = Math.max(50.5, Math.min(99, 100 - (efLinia / 105) * 100));
  const napV = Math.max(50, Math.min(99.5, liniaV + (delta / 105) * 100));
  const cm = Math.round(delta * 100);
  const spalony = delta > 0;
  let gwizdek: boolean;
  if (o.obsada === "klubowy") {
    // sam sędzia (asystenci społeczni sygnalizują tylko auty): gwiżdże wyraźne spalone, ciasne puszcza, czasem gwiżdże „na oko”
    gwizdek = spalony ? r() < 0.2 + 0.72 * (1 - Math.exp(-cm / 110)) : r() < 0.05;
  } else {
    const pBledu = 0.46 * Math.exp(-Math.abs(cm) / 16) + 0.006; // asystent: myli się przy kilkunastu centymetrach
    gwizdek = spalony !== (r() < pBledu);
  }
  const blad = gwizdek !== spalony;
  return { liniaV: Math.round(liniaV * 10) / 10, napV: Math.round(napV * 10) / 10, cm, spalony, gwizdek, blad, kto: o.obsada === "klubowy" ? "sedzia" : o.obsada === "var" ? "asystent" : "asystent" };
}

/** Margines spalonego przy golu anulowanym przez VAR / asystenta (cm) — do linii VAR i relacji. */
export function marginesGoluZeSpalonego(r: () => number = rnd, zVar = false): number {
  // VAR łapie spalone o centymetry (protokół: linie kalibrowane); bez VAR anulowane są raczej wyraźniejsze
  return zVar ? Math.max(2, Math.round(Math.abs(norm(r)) * 22 + 3)) : Math.max(15, Math.round(Math.abs(norm(r)) * 60 + 20));
}

/** Krótki opis spalonego do relacji (bez źródeł). */
export function opisSpalonego(o: OcenaSpalonego, napastnik: string, druzynaD: string): string | null {
  const a = Math.abs(o.cm);
  if (o.gwizdek && o.spalony) {
    if (a <= 25) return `🚩 ${napastnik} wybiegł o ułamek sekundy za wcześnie — spalony o ${a} cm, chorągiewka w górze.`;
    if (o.kto === "sedzia") return `🚩 Sędzia sam gwiżdże spalonego ${napastnik} — tym razem bez wątpliwości.`;
    return a > 120 ? `🚩 ${napastnik} wyraźnie na spalonym — pułapka ofsajdowa ${druzynaD} zadziałała.` : null;
  }
  if (o.gwizdek && !o.spalony) return o.kto === "sedzia" ? `🚩 Sędzia gwiżdże spalonego „na oko” — ${napastnik} rozkłada ręce, z ławki krzyczą, że był w linii.` : a <= 30 ? `🚩 Chorągiewka w górze, ale powtórka pokazuje, że ${napastnik} był w linii — o ${a} cm przed spalonym.` : null;
  if (!o.gwizdek && o.spalony) return o.kto === "sedzia" ? `🙈 ${napastnik} był metr za obrońcami, ale sędzia nie widzi — asystent z klubu macha tylko przy autach. Gra toczy się dalej!` : `🙈 Asystent nie podnosi chorągiewki, a ${napastnik} był spalony o ${a} cm — gra toczy się dalej.`;
  return a <= 40 ? `📏 ${napastnik} idealnie złamał linię spalonego ${druzynaD} — miał ${a} cm zapasu.` : null;
}
