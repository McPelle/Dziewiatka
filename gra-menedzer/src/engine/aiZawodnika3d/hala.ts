// AI zawodnika 3D — futsal i piłka plażowa: ten sam mechanizm decyzji (decyzje.ts), inny kształt drużyny (5 na 5) i geometria z przepisów.
// • Przepisy Gry w Futsal FIFA 2025/26 (Przepis 1: bramka 3 × 2 m, pole karne ćwiartki r = 6 m, punkt karny 6 m; Przepis 11 — brak
//   spalonego: futsal nie ma przepisu o spalonym) i w Piłkę Plażową FIFA 2024/25 (Przepis 1: bramka 5,5 × 2,2 m, pole karne 9 m przez
//   całą szerokość; brak spalonego) — wymiary w aiSedziow3d/hala (BOISKO_HALI), jedno źródło.
// • Systemy: futsal 3-1, 4-0, 2-2 (1-2-1 = 3-1 w ustawieniu rombu); plaża 1-2-1, 2-2 — powszechnie opisywane ustawienia gry 5 na 5
//   (bramkarz + 4). POZYCJE poniżej (ułamki długości i szerokości, przesunięcie do piłki) to MODEL GRY — luka w README: brak publicznych
//   pomiarów pozycji w futsalu w tej postaci.
// • Lotny bramkarz (Przepis 3/12 futsalu dopuszcza grę bramkarza w polu): przy posiadaniu bramkarz staje w polu jako piąty zawodnik.
import { BOISKO_HALI } from "../aiSedziow3d/hala";
import type { FazaGry, IntencjaZespolu3D, ZawodnikIntencja } from "../taktykaZespolu/mecz3d";
import { GEO_11, type GeoBramki } from "./model";
import type { MigawkaSwiata, V2 } from "./typy";

const GEO: Record<"futsal" | "plaza", GeoBramki> = {
  futsal: { bramka: 3, poleGl: BOISKO_HALI.futsal.poleKarne, poleSz: BOISKO_HALI.futsal.szerPolaKarnego, bramkoweGl: 0, bramkoweSz: 0, spalony: false },
  plaza: { bramka: 5.5, poleGl: BOISKO_HALI.plaza.poleKarne, poleSz: BOISKO_HALI.plaza.sz, bramkoweGl: 0, bramkoweSz: 0, spalony: false },
};
/** Geometria bramki i pola karnego dla migawki (11-os. bez zmian). */
export const geoMigawki = (m: Pick<MigawkaSwiata, "dyscyplina">): GeoBramki => (m.dyscyplina ? GEO[m.dyscyplina] : GEO_11);

/** Pozycje 4 zawodników z pola: [X/dl w ataku, X/dl w obronie, Y/sz]. MODEL GRY. */
export const SYSTEMY_HALI: Record<string, [number, number, number][]> = {
  "3-1": [[0.3, 0.16, 0.5], [0.5, 0.3, 0.15], [0.5, 0.3, 0.85], [0.78, 0.45, 0.5]],
  "1-2-1": [[0.3, 0.16, 0.5], [0.5, 0.3, 0.15], [0.5, 0.3, 0.85], [0.78, 0.45, 0.5]],
  "4-0": [[0.35, 0.2, 0.2], [0.35, 0.2, 0.8], [0.62, 0.36, 0.3], [0.62, 0.36, 0.7]],
  "2-2": [[0.3, 0.18, 0.3], [0.3, 0.18, 0.7], [0.68, 0.42, 0.3], [0.68, 0.42, 0.7]],
};
export const SYSTEM_DOMYSLNY = { futsal: "3-1", plaza: "1-2-1" } as const;

const kl = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

/** Kształt drużyny 5 na 5 w tej samej postaci co intencjaTaktyczna3D (decyzje.ts go czyta bez zmian). */
export function intencjaHali(dysc: "futsal" | "plaza", d: { klubId: string; formacja: string }, zaw: { id: string; p: V2; bramkarz: boolean }[], faza: FazaGry, pil: V2, B: { dl: number; sz: number }, lotny: boolean): IntencjaZespolu3D {
  const { dl, sz } = B; const sys = SYSTEMY_HALI[d.formacja] ?? SYSTEMY_HALI[SYSTEM_DOMYSLNY[dysc]];
  const atak = faza === "atak" || faza === "budowanie" || faza === "przejscieDoAtaku";
  // blok przesuwa się do piłki: 35% w poprzek, 25% wzdłuż (MODEL)
  const dy = (pil[1] - sz / 2) * 0.35, dx = (pil[0] - dl / 2) * 0.25;
  const br = zaw.find((z) => z.bramkarz); const pole = zaw.filter((z) => z !== br);
  // przydział: kolejność wg pozycji wzdłuż i w poprzek (deterministycznie) → najbliższy slot
  const sloty = sys.map(([xa, xo, y]) => [kl((atak ? xa : xo) * dl + dx, 2, dl - 2), kl(y * sz + dy, 1.5, sz - 1.5)] as V2);
  const wolne = new Set(sloty.map((_, i) => i)); const przyp = new Map<string, V2>();
  for (const z of [...pole].sort((a, b) => a.p[0] - b.p[0] || a.p[1] - b.p[1] || (a.id < b.id ? -1 : 1))) {
    let bi = -1, bd = 1e9; for (const i of wolne) { const s0 = sloty[i]; const dd = Math.hypot(s0[0] - z.p[0], s0[1] - z.p[1]); if (dd < bd) { bd = dd; bi = i; } }
    if (bi >= 0) { wolne.delete(bi); przyp.set(z.id, sloty[bi]); }
  }
  const naj = !atak ? [...pole].sort((a, b) => Math.hypot(a.p[0] - pil[0], a.p[1] - pil[1]) - Math.hypot(b.p[0] - pil[0], b.p[1] - pil[1]))[0]?.id : undefined;
  const zawodnicy: ZawodnikIntencja[] = zaw.map((z) => {
    if (z === br) {
      const c: V2 = lotny ? [dl * 0.55, sz / 2] : [1, sz / 2];
      return { id: z.id, slot: "BR", slotSiatki: "BR", instrukcje: [], cel: { x: c[0], y: c[1] }, zadanie: lotny ? "pozycja" : "bramka" } as ZawodnikIntencja;
    }
    const c = przyp.get(z.id) ?? z.p;
    return { id: z.id, slot: "SP", slotSiatki: "SP", instrukcje: [], cel: { x: c[0], y: c[1] }, zadanie: z.id === naj ? "pressing" : "pozycja" } as ZawodnikIntencja;
  });
  const linia = Math.min(...zawodnicy.filter((z) => z.slot !== "BR").map((z) => z.cel.x));
  return {
    klubId: d.klubId, formacja: d.formacja, faza,
    blok: { liniaObrony: linia, dlugosc: Math.max(...zawodnicy.map((z) => z.cel.x)) - linia, szerokosc: sz * 0.7, przesuniecieDoPilki: 0.35 },
    pressing: { intensywnosc: 0.6, zasieg: 6, wyzwalacze: [], naciskajacy: naj ? [naj] : [] },
    pulapkaOfsajdowa: false, tempo: 0.6, rozegranie: "krotkie", kanal: "mieszany", zawodnicy,
  } as IntencjaZespolu3D;
}
