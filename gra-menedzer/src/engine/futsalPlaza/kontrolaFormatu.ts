// H8 (sesja 3) — kontrola formatu play-off, baraży, Superpucharu, MP plażowych i rund pucharowych z regulaminami (czysta funkcja, bez losu).
// Każda rozgrywka rozegrana w tle przechodzi przez `kontrolaFinalu` / `kontrolaPucharu` — lista naruszeń jest pusta, gdy format jest zgodny.
// Źródła (README → „Kontrola formatu (H8)”): regulamin Futsal Ekstraklasy 2024/25 i kolejne art. 4.2.1–4.2.2; uchwały Zarządu PZPN II/24, II/25,
// II/29 z 11.08.2025 (Superpuchar, I/II liga, Puchar Polski w futsalu); II/29 z 19.02.2026 (piłka plażowa: art. 2 ust. 3, art. 8);
// Przepisy Gry w Futsal FIFA (dogrywka 2×5 min) i Przepisy Gry w Piłkę Nożną Plażową FIFA (dogrywka 3 min, mecz bez remisu).
import type { FinalFP, MeczF } from "./finaly";
import { wygrany } from "./finaly";
import type { PucharPP } from "./puchar";

/** Formaty z regulaminów (do testów i zakładki „Zasady”). */
export const FORMATY_FP = {
  playoff: { druzyn: 8, pary: [[0, 7], [1, 6], [2, 5], [3, 4]], polfinaly: [[0, 3], [1, 2]], doZwyciestw: { cf: 2, pf: 2, f: 3, o3: 2 }, gospodarze: { seria2: "1. mecz u niżej sklasyfikowanego, 2. i 3. u wyżej", finał: "1-2-2: mecze 1, 4, 5 u wyżej sklasyfikowanego" } },
  superpuchar: { mecze: 1, dogrywka: false, karne: true },
  baraz: { mecze: 2, kolejnosc: ["punkty 3/1/0", "różnica bramek", "dogrywka 2×5 min", "rzuty karne"] },
  mp: { druzyn: 8, grupy: [[0, 3, 4, 7], [1, 2, 5, 6]], startowe: [2, 2, 1, 1, 0, 0, 0, 0], punkty: { wygrana: 3, poDogrywce: 2, poKarnych: 1 } },
  pucharFutsal: { dwumecz: ["r2", "f"], finalDaty: ["05-01", "05-03"] },
  dogrywka: { futsal: "2×5 min", plaza: "3 min" },
};

const rozstrzygniety = (m: MeczF) => m.ga !== m.gb || !!m.karne;

/** Naruszenia formatu rozegranej rozgrywki (FinalFP). Pusta lista = zgodnie z regulaminem. */
export function kontrolaFinalu(F: FinalFP): string[] {
  const bl: string[] = []; const B = (w: boolean, t: string) => { if (!w) bl.push(`${F.nazwa}: ${t}`); };
  if (F.typ === "playoff") {
    B(F.druzyny.length === 8 && new Set(F.klasyfikacja).size === 8, "8 drużyn, 8 miejsc końcowych");
    B(F.mecze.every(rozstrzygniety), "każdy mecz z rozstrzygnięciem (art. 4.2.2)");
    B(F.mecze.every((m) => !m.karne || m.dogr), "karne dopiero po dogrywce");
    const etapy = new Map<string, MeczF[]>();
    for (const m of F.mecze) { const k = `${m.etap.replace(/ — mecz \d+$/, "")}|${[m.a, m.b].sort().join("-")}`; etapy.set(k, [...(etapy.get(k) ?? []), m]); }
    for (const [k, ms] of etapy) {
      const etap = k.split("|")[0]; const doW = etap === "finał" ? 3 : 2; const [hi, lo] = k.split("|")[1].split("-").map(Number);
      const w = new Map<number, number>(); for (const m of ms) w.set(wygrany(m), (w.get(wygrany(m)) ?? 0) + 1);
      B(Math.max(...w.values()) === doW && ms.length >= doW && ms.length <= 2 * doW - 1, `${etap}: seria do ${doW} zwycięstw (${ms.length} meczów)`);
      const nr = (m: MeczF) => Number(/mecz (\d+)$/.exec(m.etap)?.[1] ?? 0);
      for (const m of ms) { const g = nr(m); const ocz = doW === 3 ? (g === 1 || g >= 4 ? hi : lo) : (g === 1 ? lo : hi); B(m.dom === ocz, `${m.etap}: gospodarz wg regulaminu`); }
    }
    B(etapy.size === 8, `8 serii (4 ćwierćfinały, 2 półfinały, finał, o 3. miejsce) — jest ${etapy.size}`);
  } else if (F.typ === "superpuchar") {
    B(F.mecze.length === 1 && rozstrzygniety(F.mecze[0]) && !F.mecze[0].dogr, "jeden mecz, remis → od razu rzuty karne (II/24 art. 6)");
  } else if (F.typ === "baraz" && F.mecze.length) {
    const [m1, m2] = F.mecze; B(F.mecze.length === 2 && m2.a === m1.b && m2.b === m1.a, "mecz i rewanż");
    const pts = (g: number, h: number) => (g > h ? 3 : g === h ? 1 : 0);
    const pa = pts(m1.ga, m1.gb) + pts(m2.gb, m2.ga), pb = pts(m1.gb, m1.ga) + pts(m2.ga, m2.gb);
    const ba = m1.ga + m2.gb, bb = m1.gb + m2.ga;
    const ocz = m2.karne ? wygrany(m2) : m2.dogr ? (bb > ba ? m1.b : m1.a) : pa !== pb ? (pa > pb ? m1.a : m1.b) : ba !== bb ? (ba > bb ? m1.a : m1.b) : -1;
    B(F.klasyfikacja[0] === ocz, "awans: punkty, różnica bramek, dogrywka 2×5 min, karne (II/25 art. 7 ust. 4)");
  } else if (F.typ === "mp" && F.mecze.length) {
    B(JSON.stringify(F.grupy) === JSON.stringify(FORMATY_FP.mp.grupy), "grupy 1-4-5-8 i 2-3-6-7 (II/29 art. 2 ust. 3)");
    B(F.druzyny.map((d) => d.start ?? 0).join() === FORMATY_FP.mp.startowe.join(), "punkty startowe 2, 2, 1, 1");
    B(F.mecze.every(rozstrzygniety) && F.mecze.every((m) => !m.karne || m.dogr), "bez remisów: dogrywka 3 min, potem karne");
  }
  return bl;
}

/** Naruszenia formatu Pucharu Polski (rozegrane rundy). */
export function kontrolaPucharu(P: PucharPP): string[] {
  const bl: string[] = []; const B = (w: boolean, t: string) => { if (!w) bl.push(`${P.nazwa}: ${t}`); };
  for (const R of P.rundy) {
    if (!R.mecze || R.mecze.some((x) => !x)) continue;
    const ms = R.mecze.flatMap((x) => x ?? []);
    if (P.dysc === "futsal" && FORMATY_FP.pucharFutsal.dwumecz.includes(R.kod)) {
      B(R.daty.length === 2, `${R.nazwa}: dwumecz`);
      if (R.kod === "f") B(R.daty.map((d) => d.slice(5)).join() === FORMATY_FP.pucharFutsal.finalDaty.join(), "finał 1 i 3 maja");
      B(R.mecze[0]!.every((m) => !m.dogr && !m.karne), `${R.nazwa}: pierwszy mecz dwumeczu bez dogrywki`);
    } else if (R.losowanie !== "grupy" || P.dysc === "plaza") B(ms.every((m) => m.ga !== m.gb || !!m.karne), `${R.nazwa}: mecz pucharowy z rozstrzygnięciem`);
    B(ms.every((m) => !m.karne || m.dogr), `${R.nazwa}: karne po dogrywce`);
  }
  return bl;
}
