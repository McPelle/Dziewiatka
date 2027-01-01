// Plan opraw na mecz: ile i jakie oprawy pokażą gospodarze i goście, w których minutach — wg okazji (derby, zgoda,
// jubileusz, awans, pożegnanie legendy…), siły sceny, liczby kibiców w młynie/klatce i pogody. Deterministyczny.
import type { Klub, StanGry } from "../types";
import { okazjeMeczu } from "./okazje";
import { Los } from "./los";
import { generujOprawe, type OpcjeOprawy } from "./oprawa";
import { silaSceny } from "./tozsamosc";
import type { Okazja, PokazOprawyGen } from "./typy";
import { wyjazdKibicow } from "./wyjazd";

export interface OpcjePlanu { derby: string | null; zgoda: string | null; puchar?: boolean; /** finał pucharu */ final?: boolean; gosci: number /* miejsca w sektorze gości */; silaD?: number; silaG?: number; widzowie?: number; pogoda?: string; legenda?: Okazja["legenda"] }

const DUZE = new Set(["derby", "zgoda", "jubileusz", "awans", "mistrzostwo", "pozegnanie_legendy", "puchar", "wielki_mecz", "pamiec"]);

export interface SlotOprawy { klub: Klub; opcje: OpcjeOprawy; min: number; sektor: "gospodarzy" | "gosci" }

/** Sloty opraw meczu (kto, kiedy, z jakiej okazji, ilu kibiców) — bez projektowania i bez zmian stanu. Wspólne dla planu
 *  opraw (planOprawGen → generujOprawe) i kar za pirotechnikę w meczach świata (pirotechnikaSwiata, 2.1.25). */
export function slotyOpraw(s: StanGry, kd: Klub, kg: Klub, o: OpcjePlanu): SlotOprawy[] {
  const L = new Los(`plan:${kd.id}:${kg.id}:${s.sezon}:${s.kolejka}:${(s.oprawyUzyte?.[kd.nazwa] ?? []).length}`);
  const out: SlotOprawy[] = [];
  const silaD = silaSceny(s, kd), silaG = silaSceny(s, kg);
  const tenSam = kd.miasto === kg.miasto;
  // ——— gospodarze ———
  const widz = o.widzowie ?? Math.round(kd.pojemnosc * (o.derby ? 0.95 : 0.55));
  // RV1: puchar z rywalem z wyższej ligi. WZÓR (odczyt 31.12.2026): Zawisza (III liga) – Lech, 14 tys. biletów wyprzedanych, 4 tys. dla gości (soccerway/PAP); Siarka (III liga) – Lech, bilety w jeden dzień, dostawiona trybuna stojąca na 650 osób (flashscore.pl). Wielkość młyna — MODEL.
  const swieto = !!o.puchar && kg.poziom < kd.poziom;
  const mlyn = Math.max(5, Math.round(widz * (swieto ? 1.5 : 1) * (silaD > 0.5 ? 0.3 : silaD > 0.2 ? 0.22 : 0.15)));
  const okD = okazjeMeczu(s, kd, kg, { derby: o.derby, zgoda: o.zgoda, puchar: o.puchar, final: o.final, legenda: o.legenda });
  const glowna = okD[0];
  let ileD = 0;
  if (glowna.typ === "derby") ileD = silaD > 0.3 ? 2 + L.int(0, 2) : 1 + L.int(0, 1);
  else if (o.final) ileD = 2; // finał: oprawa na wejście i druga po przerwie
  else if (glowna.typ === "zgoda") ileD = 1 + (L.szansa(silaD) ? 1 : 0) + (silaD > 0.4 && L.pod("zgoda3").szansa(0.5) ? 1 : 0); /* PK38 */
  else if (DUZE.has(glowna.typ)) ileD = 1 + (silaD > 0.6 && L.szansa(0.5) ? 1 : 0);
  else if (glowna.typ === "start_sezonu" || glowna.typ === "koniec_sezonu") ileD = L.szansa(0.25 + silaD * 0.55) ? 1 : 0;
  else ileD = L.szansa(silaD * 0.42) ? 1 : 0;
  if (swieto && silaD >= 0.08) ileD = Math.max(ileD, 2); // na wejście drużyn i po przerwie
  if (silaD >= 0.15 && (glowna.typ === "derby" || glowna.typ === "zgoda")) ileD = Math.max(ileD, 2); // PK38: derby i mecz zgody — zawsze co najmniej dwie
  if (silaD >= 0.5 && ["wielki_mecz", "puchar", "jubileusz", "awans", "mistrzostwo", "pozegnanie_legendy"].includes(glowna.typ)) ileD = Math.max(ileD, 2); // mocna grupa: ważny mecz to oprawa na wejście i druga po przerwie
  if (silaD < 0.08) ileD = Math.min(ileD, glowna.typ === "prezentacja" ? 0 : 1); // B/C-klasa: najwyżej jeden transparent na okazję
  const minuty = [0, 46, L.int(28, 38), L.int(68, 78)];
  const okList = okD.filter((x) => x.typ !== "prezentacja");
  for (let i = 0; i < ileD; i++) {
    const ok = okList[i % Math.max(1, okList.length)] ?? glowna;
    const min = ok.typ === "pozegnanie_legendy" ? (i === 0 ? 0 : 88) : ok.typ === "pamiec" ? 0 : minuty[i] ?? 60;
    out.push({ klub: kd, opcje: { sektor: "gospodarzy", kibice: mlyn, pogoda: o.pogoda, rywal: kg, okazja: ok, tenSamOsrodek: tenSam, licznik: i, ...(swieto ? { swieto } : {}) }, min, sektor: "gospodarzy" });
  }
  // ——— goście ———
  if (o.gosci > 0) {
    const wy = wyjazdKibicow(s, kg, kd, { miejsca: o.gosci, pogoda: o.pogoda, puchar: o.puchar });
    if (wy.liczba >= 8) {
      const okG = okazjeMeczu(s, kg, kd, { derby: o.derby, zgoda: o.zgoda, puchar: o.puchar, final: o.final, wyjazd: true });
      const g0 = okG[0];
      const ileG = o.final ? 2 : g0.typ === "derby" ? 1 + (silaG > 0.4 && L.szansa(0.6) ? 1 : 0) : g0.typ === "zgoda" ? 1 + (L.szansa(0.4) ? 1 : 0) : DUZE.has(g0.typ) || g0.typ === "jubileusz" ? (L.szansa(0.4 + silaG * 0.5) ? 1 : 0) : L.szansa(silaG * 0.35) ? 1 : 0;
      for (let i = 0; i < ileG; i++) out.push({ klub: kg, opcje: { sektor: "gosci", kibice: wy.liczba, pogoda: o.pogoda, rywal: kd, okazja: g0, tenSamOsrodek: tenSam, licznik: 10 + i }, min: [1, 47, 65][i] ?? 75, sektor: "gosci" });
    }
  }
  return out; // w kolejności generowania (planOprawGen sortuje po minucie dopiero po projektach — jak dotąd)
}

export function planOprawGen(s: StanGry, kd: Klub, kg: Klub, o: OpcjePlanu): PokazOprawyGen[] {
  return slotyOpraw(s, kd, kg, o).map((x) => ({ o: generujOprawe(s, x.klub, x.opcje), min: x.min, sektor: x.sektor })).sort((a, b) => a.min - b.min);
}
