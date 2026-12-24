// Most nowej sceny meczu (sesja 4) do wspólnej szyny zdarzeń 3D (three/zdarzenia3d): komentarz 3D (NapisyKomentarza, duet
// komentatorów), dźwięk przestrzenny i reakcje trybun słuchają tych samych zdarzeń co przy starej scenie — jeden organizm.
// Zdarzenia odgrywacza (rdzen/odgrywacz) w układzie wyświetlania (druga połowa: odbicie f = −1), strona: 0 → dom, 1 → gość.
import type { MeczLive } from "../../engine/meczNaZywo";
import { nadajZdarzenie3D, type Strona } from "../three/zdarzenia3d";
import type { Zdarzenie3D as ZdarzenieRdzenia } from "./rdzen/odgrywacz";

const strona = (sd?: number): Strona | undefined => (sd === 0 ? "dom" : sd === 1 ? "gosc" : undefined);
const ODCINEK = new Set(["obrona", "slupek", "rozny", "wolny", "karny", "faul", "aut", "spalony"]);

/** Jedno zdarzenie odgrywacza → szyna (f — odbicie układu w 2. połowie). */
export function nadajZRdzenia(z: ZdarzenieRdzenia, m: MeczLive, f: number): void {
  const x = z.x * f, zz = z.z * f, st = strona(z.sd);
  try {
    if (z.typ === "podanie") nadajZdarzenie3D({ typ: "kopniecie", rodzaj: (z.dl ?? 0) > 30 ? "dlugie" : "podanie", kto: z.kto, strona: st, x, z: zz, sila: Math.min(1, (z.kmh ?? 40) / 110), dlugosc: z.dl });
    else if (z.typ === "strzal") { nadajZdarzenie3D({ typ: "kopniecie", rodzaj: "strzal", kto: z.kto, strona: st, x, z: zz, sila: Math.min(1, (z.kmh ?? 80) / 110) }); if (st) nadajZdarzenie3D({ typ: "okazja", kto: z.kto, strona: st, x, z: zz, dystans: Math.abs(52.5 - Math.abs(z.x)) }); }
    else if (z.typ === "gol" && st) nadajZdarzenie3D({ typ: "gol", strona: st, kto: z.kto, karny: false, glowka: false, dystans: Math.abs(52.5 - Math.abs(z.x)), gd: m.gd, gg: m.gg, min: m.min });
    else if (z.typ === "obok") nadajZdarzenie3D({ typ: "odcinek", zd: "strzal", kto: z.kto, strona: st, x, z: zz });
    else if (ODCINEK.has(z.typ)) {
      nadajZdarzenie3D({ typ: "odcinek", zd: z.typ as "faul", kto: z.ofiara ?? z.kto, poprzedni: z.kto, strona: st, x, z: zz });
      if (z.typ === "faul" && z.kartka && z.kto) nadajZdarzenie3D({ typ: "kartka", kolor: z.kartka, kto: z.kto, strona: st });
    }
  } catch { /* błąd słuchacza nie zatrzymuje meczu */ }
}

/** Nowa minuta z silnika (komentarz minut, gwizdki okresów, zmiany). `zmian0` — liczba zmian już nadanych. */
export function nadajMinute(m: MeczLive, nazwy: [string, string], zmian0: number): number {
  try {
    if (m.min <= 1 && m.polowa === 1) nadajZdarzenie3D({ typ: "gwizdek", rodzaj: "start" });
    nadajZdarzenie3D({ typ: "minuta", min: m.min, polowa: m.polowa, gd: m.gd, gg: m.gg, dom: nazwy[0], gosc: nazwy[1], wazne: m.wazne?.typ === "przerwa" ? "przerwa" : m.wazne?.typ === "koniec" || m.koniec ? "koniec" : undefined });
    if (m.wazne?.typ === "przerwa") nadajZdarzenie3D({ typ: "gwizdek", rodzaj: "przerwa" });
    if (m.wazne?.typ === "koniec" || m.koniec) nadajZdarzenie3D({ typ: "gwizdek", rodzaj: "koniec" });
    const log = m.zmianyLog ?? [];
    for (let i = zmian0; i < log.length; i++) { const z = log[i]; nadajZdarzenie3D({ typ: "zmiana", wchodzi: z.wchodzi, schodzi: z.schodzi, strona: z.klubId === m.gosc.klubId ? "gosc" : "dom", kontuzja: /uraz|kontuz/i.test(z.powod ?? "") }); }
    return log.length;
  } catch { return zmian0; }
}
