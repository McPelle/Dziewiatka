// Mecz na żywo z włączonym AUTO: asystent sam przeprowadza zaplanowane zmiany (plan zmian z planu meczowego —
// s.taktyka.asystent.planZmian) w zaplanowanych minutach, przez tę samą ścieżkę co zmiana gracza (zmianaGracza: limit
// zmian, okienka, zmiany powrotne, młodzieżowiec, limit spoza UE). Zmiana niemożliwa (zawodnik już zszedł, uraz,
// czerwona kartka, wykorzystane okienka) jest pomijana — gracz w każdej chwili może zmienić sam.
import type { StanGry } from "../types";
import { zmianaGracza, type MeczLive } from "../meczNaZywo";

const wykonane = new WeakMap<MeczLive, Set<string>>();

export function zmianyAsystentaLive(s: StanGry, m: MeczLive): void {
  if (!s.taktyka?.auto || m.koniec || s.karieraZawodnika) return; // kariera zawodnika: zmiany robi trener AI klubu, nie asystent gracza
  const plan = s.taktyka.asystent?.planZmian; if (!plan?.length) return;
  let zrob = wykonane.get(m); if (!zrob) { zrob = new Set(); wykonane.set(m, zrob); }
  for (const z of plan) {
    const kl = `${z.schodzi}>${z.wchodzi}`;
    if (z.minuta > m.min || zrob.has(kl)) continue;
    zrob.add(kl);
    if (zmianaGracza(s, m, z.schodzi, z.wchodzi) === null && z.powod) m.komentarz.unshift({ min: `${m.min}'`, typ: "info", strona: m.moja, tekst: `📋 Zmiana z planu asystenta: ${z.powod}.` });
  }
}
