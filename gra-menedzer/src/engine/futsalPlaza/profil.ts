// P130 (sesja 3) — statystyki futsalowe i plażowe w profilu zawodnika, osobno od piłki 11-osobowej (te same dane w 4 karierach).
// Dane wyłącznie z silnika (sezony w drużynach: UdzialFP + historia). Wskaźniki: gole i asysty na 40 minut gry (futsal: czas gry 2 × 20 min —
// Przepisy Gry w Futsal FIFA 2025/26, Przepis 7.1; plaża: na 36 minut — 3 × 12, Przepisy Gry w Piłkę Nożną Plażową FIFA 2024/25, Przepis 7.1),
// minuty na mecz, średnia ocena, zawodnik meczu, kartki; najlepszy sezon (najwięcej goli).
import type { Dyscyplina, OsobaFP, UdzialFP } from "./typy";

export function profilFP(o: OsobaFP | undefined, d: Dyscyplina) {
  const sez: UdzialFP[] = [...(o?.historia ?? []).filter((h) => h.dysc === d), ...(o?.udzial[d] ? [o.udzial[d]!] : [])];
  const sum = (k: keyof UdzialFP) => sez.reduce((a, h) => a + (Number(h[k]) || 0), 0);
  const mecze = sum("mecze"), minuty = sum("minuty"), gole = sum("gole"), asysty = sum("asysty"); const okres = d === "futsal" ? 40 : 36;
  const najlepszy = [...sez].sort((a, b) => b.gole - a.gole || b.mecze - a.mecze)[0];
  return { dysc: d, sezony: sez.length, mecze, minuty, gole, asysty, zolte: sum("zolte"), czerwone: sum("czerwone"), mvp: sum("mvp"),
    naMecz: mecze ? Math.round(minuty / mecze) : 0, golePerOkres: minuty ? Math.round(gole / minuty * okres * 100) / 100 : 0, asystyPerOkres: minuty ? Math.round(asysty / minuty * okres * 100) / 100 : 0,
    przewrotki: d === "plaza" ? sum("przewrotki") : 0, // P142
    z10m: d === "futsal" ? sum("z10m") : 0, // P130: gole z rzutów z 10 m (dzien.ts → graOsoby, los „gole10mFP”)
    srOcena: mecze ? Math.round(sum("oceny") / mecze * 100) / 100 : 0, okresMin: okres,
    najlepszySezon: najlepszy ? { druzyna: najlepszy.druzyna, liga: najlepszy.ligaNazwa, sezon: najlepszy.sezon, gole: najlepszy.gole, mecze: najlepszy.mecze } : undefined };
}
