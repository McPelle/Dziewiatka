// Taktyka zespołu (sesja 6) — P30: cztery formacje z prawdziwymi slotami i rolami: 4-3-1-2, 4-2-2-2, 3-4-2-1, 3-2-4-1.
// Rejestrowane w mapach silnika (FORMACJE / FORMACJE_SLOTY) jako wpisy NIEWYLICZALNE — `formacjaBazowaAI` (hasz id klubu
// po Object.keys) i cała dotychczasowa kalibracja ligi się nie przesuwają, ale każdy kod, który pyta o formację po nazwie
// (silnik symulacji, mecz na żywo, mecz 3D, edytor boiska, zgranie), obsługuje je jak standardowe. Gracz wybiera je z listy
// (`formacjeGry`), trener AI — ze swojego repertuaru stylu (karuzelaTrenerska/tozsamosc), asystent AUTO — w rankingu.
// Czysty moduł (bez importu silnika): mecz.ts woła `dodajFormacjeZespolu` zaraz po zdefiniowaniu map.
import type { Pozycja, PozycjaSzczegolowa } from "../types";
import { KAT_POZ } from "../../data/pozycje";

export interface DefFormacji {
  nazwa: string;
  sloty: PozycjaSzczegolowa[]; // 11 pozycji w kolejności slotów (BR, obrona od lewej, pomoc, atak)
  role: string[];              // domyślna rola na każdym slocie (kody z data/role.ts) — asystent i tak dobiera optymalnie
  opis: string;
  styl: string[];
}

/** Nowe formacje (opis układu: model gry — nazwy ustawień to ogólna terminologia piłkarska, patrz README). */
export const FORMACJE_ZESPOLU: Record<string, DefFormacji> = {
  "4-3-1-2": {
    nazwa: "4-3-1-2", sloty: ["BR", "LO", "SO", "SO", "PO", "DP", "SP", "SP", "OP", "NAP", "NAP"],
    role: ["klasyczny", "odwrocony_obr", "stoper", "kryjacy", "odwrocony_obr", "kotwica", "box2box", "mezzala", "playmaker", "snajper", "wszechstronny"],
    opis: "Wąski romb z „dziesiątką” za dwójką napastników — gra środkiem, szerokość dają boczni obrońcy.", styl: ["srodek", "posiadanie"],
  },
  "4-2-2-2": {
    nazwa: "4-2-2-2", sloty: ["BR", "LO", "SO", "SO", "PO", "DP", "DP", "OP", "OP", "NAP", "NAP"],
    role: ["klasyczny", "odwrocony_obr", "stoper", "kryjacy", "odwrocony_obr", "niszczyciel", "kotwica", "cien", "playmaker", "pressujacy", "snajper"],
    opis: "Dwie „szóstki”, dwie „dziesiątki” w półprzestrzeniach i dwóch napastników — pressing i szybki atak środkiem.", styl: ["pressing", "srodek", "kontra"],
  },
  "3-4-2-1": {
    nazwa: "3-4-2-1", sloty: ["BR", "SO", "SO", "SO", "LP", "SP", "SP", "PP", "OP", "OP", "NAP"],
    role: ["klasyczny", "stoper", "kryjacy", "stoper", "skrzydlowy", "box2box", "regista", "skrzydlowy", "cien", "playmaker", "wszechstronny"],
    opis: "Trójka stoperów, czterech w linii pomocy i dwie „dziesiątki” między liniami za jednym napastnikiem.", styl: ["posiadanie", "srodek"],
  },
  "3-2-4-1": {
    nazwa: "3-2-4-1", sloty: ["BR", "SO", "SO", "SO", "DP", "DP", "LS", "OP", "OP", "PS", "NAP"],
    role: ["rozgrywajacy", "stoper", "stoper", "kryjacy", "kotwica", "box2box", "odwrocony", "playmaker", "cien", "odwrocony", "falszywa9"],
    opis: "Ustawienie w posiadaniu: trzech z tyłu, dwie „szóstki” w kwadracie z dwiema „dziesiątkami”, skrzydłowi przy liniach i „dziewiątka”.", styl: ["posiadanie", "pressing", "srodek"],
  },
};
export const NAZWY_FORMACJI_ZESPOLU = Object.keys(FORMACJE_ZESPOLU);

/** Liczby BR/OBR/POM/NAP formacji (jak FORMACJE w silniku). */
export function liczbyFormacji(sloty: PozycjaSzczegolowa[]): Record<Pozycja, number> {
  const l: Record<Pozycja, number> = { BR: 0, OBR: 0, POM: 0, NAP: 0 };
  for (const p of sloty) l[KAT_POZ[p]]++;
  return l;
}

/** Hak silnika (mecz.ts, zaraz po mapach): dopisuje nowe formacje jako wpisy niewyliczalne (idempotentne). */
export function dodajFormacjeZespolu(F: Record<string, Record<Pozycja, number>>, FS: Record<string, PozycjaSzczegolowa[]>): void {
  for (const d of Object.values(FORMACJE_ZESPOLU)) {
    if (!Object.prototype.hasOwnProperty.call(F, d.nazwa)) Object.defineProperty(F, d.nazwa, { value: liczbyFormacji(d.sloty), enumerable: false, configurable: true, writable: true });
    if (!Object.prototype.hasOwnProperty.call(FS, d.nazwa)) Object.defineProperty(FS, d.nazwa, { value: [...d.sloty], enumerable: false, configurable: true, writable: true });
  }
}

/** Wszystkie formacje do wyboru dla gracza (standardowe silnika + nowe; bez wariantów asystenta i własnych). */
export function formacjeGry(standardowe: string[]): string[] {
  return [...standardowe, ...NAZWY_FORMACJI_ZESPOLU.filter((f) => !standardowe.includes(f))];
}
export const czyFormacjaZespolu = (f: string) => Object.prototype.hasOwnProperty.call(FORMACJE_ZESPOLU, f);
