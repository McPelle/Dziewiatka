// Tożsamość zawodnika (łatka 2.1.11) — rytuał przedmeczowy i styl gry w tekstach: relacja przed meczem na żywo (tunel,
// wyjście na murawę), relacja meczu z raportem (sekcja „Przed meczem”), raport dnia kariery zawodnika i gest przy linii
// w scenie wyjścia z tunelu (mecz 3D). Bez losowania z globalnego strumienia — wybór zawodników z hasza meczu, więc teksty nie przesuwają
// strumienia losowań silnika. Wpływ liczbowy (opanowanie, wagi stylu): rdzen.ts, README.md.
import { haszDna } from "../dna";
import type { Zawodnik } from "../types";
import { RYTUALY, STYLE } from "./katalog";
import { rytualTozs, stylTozs } from "./rdzen";

const rytual = (z: Zawodnik) => { const id = rytualTozs(z); return RYTUALY.find((x) => x.id === id) ?? RYTUALY[0]; };

/** Zdanie do relacji przed meczem (tunel / wyjście na murawę). `kto` — nazwa zawodnika w mianowniku. */
export function tekstRytualuTunel(z: Zawodnik, kto: string): string {
  const r = rytual(z); return `${r.ikona} W tunelu: ${kto} ${r.tunel}.`;
}
/** Wpis do raportu dnia kariery zawodnika (dzień meczu, zawodnik w kadrze meczowej). */
export function tekstRytualuDnia(z: Zawodnik): string {
  const r = rytual(z); return `${r.ikona} Rytuał: ${r.dzien}`;
}
/** Gest przy linii w scenie wyjścia z tunelu (0 dłoń na piersi, 1 klaśnięcie, 2 pochylenie do murawy, 3 machnięcie do trybun). */
export function gestRytualu3d(z: Zawodnik): 0 | 1 | 2 | 3 { return rytual(z).gest3d; }
/** Zawodnik wychodzi z tunelu jako ostatni (rytuał „ostatni”) — kolejność w scenie 3D. */
export const wychodziOstatni = (z: Zawodnik | undefined) => !!z && rytualTozs(z) === "ostatni";

/** Kogo pokazać w relacji przed meczem: najpierw `priorytet` (zawodnik kariery / śledzony), potem zawodnicy z rytuałem
 *  wybranym w kreatorze, potem jeden z hasza meczu. Najwyżej `ile` osób. */
export function rytualyPrzedMeczem(zawodnicy: (Zawodnik | undefined)[], klucz: string, o: { priorytet?: string; ile?: number } = {}): Zawodnik[] {
  const ile = o.ile ?? 1; const lista = zawodnicy.filter((z): z is Zawodnik => !!z);
  if (!lista.length || ile <= 0) return [];
  const out: Zawodnik[] = [];
  const p = o.priorytet ? lista.find((z) => z.id === o.priorytet) : undefined; if (p) out.push(p);
  for (const z of lista) if (out.length < ile && z.tozsamosc?.rytual && !out.includes(z)) out.push(z);
  if (out.length < ile) { const z = lista[haszDna(`rytual|${klucz}`) % lista.length]; if (!out.includes(z)) out.push(z); }
  return out.slice(0, ile);
}

/** Dopowiedzenie stylu gry do raportu dnia kariery zawodnika (gdy styl było widać w meczu) albo null. */
export function tekstStyluMeczu(z: Zawodnik, m: { minuty: number; gole: number; asysty: number; klucz: string }): string | null {
  if (m.minuty <= 0) return null;
  const st = stylTozs(z); const nazwa = STYLE.find((x) => x.id === st)?.nazwa ?? "";
  const h = haszDna(`styl|${z.id}|${m.klucz}`) % 2;
  if (st === "lis" && m.gole > 0) return `🦊 ${nazwa}: ${h ? "byłeś dokładnie tam, gdzie spadła piłka" : "jeden kontakt w polu karnym i siatka"}.`;
  if (st === "rozgrywajacy" && m.asysty > 0) return `🎯 ${nazwa}: ${h ? "podanie, którego nikt się nie spodziewał" : "otwierające podanie między liniami"} — asysta.`;
  if (st === "drybler" && (m.gole > 0 || m.asysty > 0)) return `🕺 ${nazwa}: ${h ? "obrońcy nie nadążali za zwodami" : "wygrane pojedynki jeden na jeden zrobiły różnicę"}.`;
  if (st === "boxToBox" && m.minuty >= 80) return `🔋 ${nazwa}: ${h ? "biegałeś od pola karnego do pola karnego" : "pressing, odbiory i powroty"} — nogi czują ten mecz.`;
  if (st === "odbiorca" && m.minuty >= 80 && h) return "🛡 Twardy w odbiorze: rywale długo będą pamiętać Twoje wślizgi.";
  return null;
}
