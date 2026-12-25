// Wyjście drużyn z tunelu — wspólne kawałki starej sceny (three/Mecz3D) i nowej (mecz3d/przedmecz), przeniesione z Mecz3D bez
// zmiany zachowania: kolejność kolumny (kapitan z opaską na czele, rytuał „ostatni z tunelu” na końcu — engine/tozsamosc/przedmecz)
// i rytuały przy linii (przeżegnanie, klaśnięcie, poprawianie getrów, machanie do kibiców — gest z rytuału przedmeczowego, 2.1.11).
// Bez losowania: gest z tożsamości zawodnika albo stylu postaci, okno gestu z zegara sceny.
import type { Zawodnik } from "../../../engine/types";
import { gestRytualu3d, wychodziOstatni } from "../../../engine/tozsamosc/przedmecz";
import { gest, gestZgiety, pochyl, stylPostaci, type Postac } from "../zawodnik3d";

/** Kolejność wyjścia jednej drużyny: kapitan na czele, potem skład, a zawodnicy z rytuałem „ostatni” — na końcu. */
export function kolejnoscWyjscia(ids0: readonly string[], kap: string | null | undefined, zawodnik: (id: string) => Zawodnik | undefined): string[] {
  const ids1 = kap && ids0.includes(kap) ? [kap, ...ids0.filter((x) => x !== kap)] : [...ids0]; // kapitan na czele
  return [...ids1.filter((x) => x === kap || !wychodziOstatni(zawodnik(x))), ...ids1.filter((x) => x !== kap && wychodziOstatni(zawodnik(x)))]; // 2.1.11: rytuał „ostatni z tunelu” — na końcu pary
}

/** Rytuał przy linii (po animuj — gest działa w tej klatce): `i` — miejsce w kolumnie, `czas` — zegar sceny, `aktywny` — okno sekwencji. */
export function rytualPrzyLinii(p: Postac, zR: Zawodnik | undefined, i: number, czas: number, aktywny: boolean) {
  const stP = stylPostaci(p), rt = zR ? gestRytualu3d(zR) : stP ? stP.rytual % 4 : i % 4, /* 2.1.11: gest z rytuału przedmeczowego (engine/tozsamosc) */ okno = Math.sin(czas * (0.9 + (stP?.gesty ?? 0.2)) + (stP?.faza ?? i)) > 0.3;
  if (okno && aktywny) {
    if (rt === 0) gestZgiety(p, 0, [-0.1, -0.35, 1], [0.12, 1, 0.3]);
    else if (rt === 1) { p.poza = "klaszcze"; p.pozaT = 0.2; }
    else if (rt === 2) { pochyl(p, 0.55); gest(p, 0, [-0.1, -1, 0.5]); gest(p, 1, [0.1, -1, 0.5]); }
    else gest(p, (i % 2) as 0 | 1, [i % 2 ? 0.4 : -0.4, 0.9, 0.3], 0.9);
  }
}
