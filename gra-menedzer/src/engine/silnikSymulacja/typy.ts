// Typy modułu „Silnik i symulacja” (engine/silnikSymulacja) — blok drużyny (pressing/linia obrony), spalony liczony
// z pozycji, fizyka zagrań (rotacja, prędkość) dla 3D. Wszystkie pola w MeczLive są OPCJONALNE (stare zapisy działają).

/** Ustawienie bloku drużyny w danej minucie — w metrach od WŁASNEJ linii bramkowej (boisko 105 m). */
export interface BlokDruzyny {
  /** linia obrony (ostatni obrońca z pola) — m od własnej bramki */
  linia: number;
  /** wysokość pierwszej linii pressingu (napastnicy) — m od własnej bramki */
  pressing: number;
  /** odległość między liniami (kompaktowość, m) i szerokość bloku (m) */
  dlugosc: number; szerokosc: number;
  /** intensywność doskoku 0..1 (0 — czekamy, 1 — pressing na całym boisku) */
  intensywnosc: number;
  /** krótka etykieta do relacji / grafiki TV */
  rodzaj: "wysoki" | "sredni" | "niski" | "autobus";
  /** pułapka ofsajdowa (linia wychodzi do przodu przy podaniu) */
  pulapka: boolean;
}

/** Ocena sytuacji spalonego z pozycji zawodników w chwili podania (do relacji, statystyk i linii VAR w 3D). */
export interface OcenaSpalonego {
  /** pozycja (0–100 na osi ataku drużyny atakującej) przedostatniego obrońcy i napastnika w chwili podania */
  liniaV: number; napV: number;
  /** różnica w cm (> 0 — napastnik bliżej bramki = spalony) */
  cm: number;
  /** czy faktycznie spalony (z pozycji) i czy sędziowie podnieśli chorągiewkę / gwizdnęli */
  spalony: boolean; gwizdek: boolean;
  /** pomyłka: odgwizdany niesłusznie albo puszczony spalony */
  blad: boolean;
  /** kto decydował */
  kto: "asystent" | "klubowy" | "sedzia" | "var";
}

/** Dane fizyczne zagrania (odcinka sekwencji kończącego się w tym punkcie) — dla fizyki piłki w 3D. */
export interface FizykaZagrania {
  /** rodzaj: po ziemi, górą (przerzut / dośrodkowanie / lob), strzał, główka, wybicie */
  r: "z" | "g" | "s" | "gl" | "w";
  /** prędkość startowa (m/s) */
  v: number;
  /** podkręcenie −1..1 (znak = strona; dla 3D: oś pionowa → efekt Magnusa w bok) */
  k: number;
  /** rotacja w płaszczyźnie lotu: + górna (topspin, piłka „nurkuje”), − wsteczna (backspin, piłka „wisi”, kozioł hamuje) */
  t: number;
}
