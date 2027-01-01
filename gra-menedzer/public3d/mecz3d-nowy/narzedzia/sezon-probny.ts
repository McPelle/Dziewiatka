// Sezon próbny hali i plaży dla testów i strony podglądu: wszystkie rozgrywki gry rozegrane od razu do końca, tymi samymi funkcjami co w karierze.
import type { StanGry } from "../../../src/engine/types";
import type { Dyscyplina, LigaFP } from "../../../src/engine/futsalPlaza/typy";
import { stanFP } from "../../../src/engine/futsalPlaza/stan";
import { postepPucharu } from "../../../src/engine/futsalPlaza/puchar";
import { edycjaSwiata, katalogSwiata } from "../../../src/engine/futsalPlaza/swiat";
import { dwumecz, playoffFutsal, superpuchar, turniejMP, type FinalFP } from "../../../src/engine/futsalPlaza/finaly";
import { ligaFP } from "../../../src/engine/futsalPlaza/liga";
import { mlodziezDnia } from "../../../src/engine/futsalPlaza/mlodziez";

/** Sezon hali i plaży rozegrany do końca: puchary, play-off, baraże, Superpuchar, turniej mistrzowski, rozgrywki świata gry i młodzież. */
export function rozegrajSezon(s: StanGry): StanGry {
  const R = s.sezon, dzis = `${R + 2}-06-30`; for (const r of [R, R + 1]) { postepPucharu(s, "futsal", r, `${r + 1}-06-30`, []); postepPucharu(s, "plaza", r, `${r}-09-30`, []); }
  const F = (stanFP(s).finaly ??= {}), dr = (L: LigaFP, n: number) => L.druzyny.slice(0, n).map((q) => ({ nazwa: q.nazwa, miasto: q.miasto, sila: q.sila })), LE = ligaFP(s, "fEkstra", R, undefined), LP = ligaFP(s, "pEkstra", R + 1, undefined), LI = ligaFP(s, "fI", R, "mazowieckie");
  const po = playoffFutsal(s, `po|${LE.key}`, dr(LE, 8), `${R + 1}-04-20`); F[`po|${LE.key}`] = { key: `po|${LE.key}`, typ: "playoff", dysc: "futsal", sezon: R, nazwa: LE.nazwa, druzyny: dr(LE, 8), ...po, pokazane: 999, ligaKey: LE.key, koniec: dzis } as FinalFP;
  const mp: FinalFP = { key: `mp|${LP.key}`, typ: "mp", dysc: "plaza", sezon: R + 1, nazwa: "Mistrzostwa Polski w piłce nożnej plażowej", druzyny: dr(LP, 8), mecze: [], pokazane: 999, klasyfikacja: [], ligaKey: LP.key, koniec: dzis }; turniejMP(s, mp, `${R + 1}-08-05`); F[mp.key] = mp;
  for (let i = 0; i < 6; i++) { const b: FinalFP = { key: `br|${LI.key}|${i}`, typ: "baraz", dysc: "futsal", sezon: R, nazwa: `Baraż o ${LE.nazwa}`, druzyny: [dr(LI, 8)[i], dr(LI, 8)[7 - i]], mecze: [], pokazane: 999, klasyfikacja: [], ligaKey: LI.key, koniec: dzis }; dwumecz(s, b, `${R + 1}-05-20`); F[b.key] = b; }
  for (const r of [R + 1, R + 2]) { const sp = superpuchar(s, r); if (sp) sp.pokazane = 999; } for (const k of katalogSwiata()) for (let r = R; r <= R + 4; r++) if (k.edycje(`${r}-12-31`).some((e) => e.sezon === r)) edycjaSwiata(s, k.kod, r, `${R + 5}-12-31`);
  for (const md of [`${R}-09-20`, `${R + 1}-06-30`]) mlodziezDnia({ ...s, okres: { start: `${md}T12:00:00`, dzien: 0 } } as unknown as StanGry, []); return s;
}
