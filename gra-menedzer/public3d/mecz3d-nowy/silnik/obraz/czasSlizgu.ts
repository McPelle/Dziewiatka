/** Wślizg: chwile klipu bazowego — od kiedy ciało leży, od kiedy wstaje, koniec [s]. Bez grafiki: czyta to i silnik obrazu, i poza 3D. */
export const KLIP_SLIZGU = { lezy: 0.3, wstaje: 0.7, koniec: 1.32 };
/** Która chwila klipu odpowiada chwili `t` wślizgu z fizyki (kładzie się — ślizga, ile pozwala tarcie — wstaje). */
export function chwilaSlizgu(t: number, lezy: number, stop: number, koniec: number): number { const K = KLIP_SLIZGU; return t < lezy ? (t / lezy) * K.lezy : t < stop ? K.lezy + ((t - lezy) / (stop - lezy)) * (K.wstaje - K.lezy) : Math.min(K.koniec, K.wstaje + ((t - stop) / Math.max(0.1, koniec - stop)) * (K.koniec - K.wstaje)); }
