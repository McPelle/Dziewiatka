// Ruch w scenie. Decyzje o zdarzeniach i wyniku pozostają w jednym silniku obu karier.
const zakres = (x: number) => Math.max(0, Math.min(1, x));

/** Cel następnego kontaktu ze stopą, w metrach względem biegu.
 * bokRywala to rzut na normalną (-kz, kx). Piłkę odkładamy po przeciwnej stronie. */
export function oslonaPilki(v: number, skret: number, odleglosc: number, bokRywala: number, dry = 50, fiz = 50) {
  const nacisk = zakres((2.3 - odleglosc) / 1.65);
  const zwrot = zakres(skret);
  const technika = zakres(dry / 100), sila = zakres(fiz / 100);
  const swoboda = 0.45 + v * 0.06;
  const przod = Math.max(0.30, swoboda - (0.13 + 0.1 * technika) * nacisk - (0.08 + 0.13 * technika) * zwrot);
  const bok = -Math.tanh(bokRywala / 0.55) * nacisk * (0.14 + 0.10 * sila);
  return { przod, bok };
}

/** Droga od poprzedniego dotknięcia do zatrzymania albo końca klatki.
 * Jednostajny opór. Zwraca czas, przez który trzeba przemnożyć prędkość początkową. */
export function czasToczenia(v: number, opor: number, dt: number): number {
  if (v <= 0 || dt <= 0) return 0;
  if (opor <= 0) return dt;
  const t = Math.min(dt, v / opor);
  return t * (1 - 0.5 * opor * t / v);
}

/** Wybór rywala, który fizycznie zdąży do główki. Wynik w metrach, mniej = lepiej.
 * Szacujemy położenie po 0,22 s. Zawodnik za daleko od akcji nie skacze w próżni. */
export function kosztWyskoku(dx: number, dz: number, vx: number, vz: number, wzrost = 180, czy = 50, fiz = 50): number {
  const teraz = Math.hypot(dx, dz);
  if (teraz > 2.5) return Infinity;
  const przewidywana = Math.hypot(dx + 0.22 * vx, dz + 0.22 * vz);
  const zasieg = 1.10 + 0.25 * zakres((wzrost - 160) / 40) + 0.25 * zakres(fiz / 100);
  const odleglosc = 0.35 * teraz + 0.65 * przewidywana;
  if (odleglosc > zasieg) return Infinity;
  return odleglosc - zasieg * 0.4 - 0.20 * zakres(czy / 100);
}
