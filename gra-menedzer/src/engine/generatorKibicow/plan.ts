// Plan opraw na mecz: ile i jakie oprawy pokażą gospodarze i goście, w których minutach — wg okazji (derby, zgoda,
// jubileusz, awans, pożegnanie legendy…), siły sceny, liczby kibiców w młynie/klatce i pogody. Deterministyczny.
import type { Klub, StanGry } from "../types";
import { okazjeMeczu } from "./okazje";
import { Los } from "./los";
import { generujOprawe } from "./oprawa";
import { silaSceny } from "./tozsamosc";
import type { Okazja, PokazOprawyGen } from "./typy";
import { wyjazdKibicow } from "./wyjazd";

export interface OpcjePlanu { derby: string | null; zgoda: string | null; puchar?: boolean; gosci: number /* miejsca w sektorze gości */; silaD?: number; silaG?: number; widzowie?: number; pogoda?: string; legenda?: Okazja["legenda"] }

const DUZE = new Set(["derby", "zgoda", "jubileusz", "awans", "mistrzostwo", "pozegnanie_legendy", "puchar", "wielki_mecz", "pamiec"]);

export function planOprawGen(s: StanGry, kd: Klub, kg: Klub, o: OpcjePlanu): PokazOprawyGen[] {
  const L = new Los(`plan:${kd.id}:${kg.id}:${s.sezon}:${s.kolejka}:${(s.oprawyUzyte?.[kd.nazwa] ?? []).length}`);
  const out: PokazOprawyGen[] = [];
  const silaD = silaSceny(s, kd), silaG = silaSceny(s, kg);
  const tenSam = kd.miasto === kg.miasto;
  // ——— gospodarze ———
  const widz = o.widzowie ?? Math.round(kd.pojemnosc * (o.derby ? 0.95 : 0.55));
  const mlyn = Math.max(5, Math.round(widz * (silaD > 0.5 ? 0.3 : silaD > 0.2 ? 0.22 : 0.15)));
  const okD = okazjeMeczu(s, kd, kg, { derby: o.derby, zgoda: o.zgoda, puchar: o.puchar, legenda: o.legenda });
  const glowna = okD[0];
  let ileD = 0;
  if (glowna.typ === "derby") ileD = silaD > 0.3 ? 2 + L.int(0, 2) : 1 + L.int(0, 1);
  else if (glowna.typ === "zgoda") ileD = 1 + (L.szansa(silaD) ? 1 : 0);
  else if (DUZE.has(glowna.typ)) ileD = 1 + (silaD > 0.6 && L.szansa(0.5) ? 1 : 0);
  else if (glowna.typ === "start_sezonu" || glowna.typ === "koniec_sezonu") ileD = L.szansa(0.25 + silaD * 0.55) ? 1 : 0;
  else ileD = L.szansa(silaD * 0.42) ? 1 : 0;
  if (silaD < 0.08) ileD = Math.min(ileD, glowna.typ === "prezentacja" ? 0 : 1); // B/C-klasa: najwyżej jeden transparent na okazję
  const minuty = [0, 46, L.int(28, 38), L.int(68, 78)];
  const okList = okD.filter((x) => x.typ !== "prezentacja");
  for (let i = 0; i < ileD; i++) {
    const ok = okList[i % Math.max(1, okList.length)] ?? glowna;
    const min = ok.typ === "pozegnanie_legendy" ? (i === 0 ? 0 : 88) : ok.typ === "pamiec" ? 0 : minuty[i] ?? 60;
    out.push({ o: generujOprawe(s, kd, { sektor: "gospodarzy", kibice: mlyn, pogoda: o.pogoda, rywal: kg, okazja: ok, tenSamOsrodek: tenSam, licznik: i }), min, sektor: "gospodarzy" });
  }
  // ——— goście ———
  if (o.gosci > 0) {
    const wy = wyjazdKibicow(s, kg, kd, { miejsca: o.gosci, pogoda: o.pogoda, puchar: o.puchar });
    if (wy.liczba >= 8) {
      const okG = okazjeMeczu(s, kg, kd, { derby: o.derby, zgoda: o.zgoda, puchar: o.puchar, wyjazd: true });
      const g0 = okG[0];
      const ileG = g0.typ === "derby" ? 1 + (silaG > 0.4 && L.szansa(0.6) ? 1 : 0) : g0.typ === "zgoda" ? 1 + (L.szansa(0.4) ? 1 : 0) : DUZE.has(g0.typ) || g0.typ === "jubileusz" ? (L.szansa(0.4 + silaG * 0.5) ? 1 : 0) : L.szansa(silaG * 0.35) ? 1 : 0;
      for (let i = 0; i < ileG; i++) out.push({ o: generujOprawe(s, kg, { sektor: "gosci", kibice: wy.liczba, pogoda: o.pogoda, rywal: kd, okazja: g0, tenSamOsrodek: tenSam, licznik: 10 + i }), min: [1, 47, 65][i] ?? 75, sektor: "gosci" });
    }
  }
  return out.sort((a, b) => a.min - b.min);
}
