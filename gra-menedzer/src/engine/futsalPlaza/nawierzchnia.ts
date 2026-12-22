// H43 (sesja 3) — parkiet i piasek: urazy typowe dla nawierzchni, upał, zmęczenie, kalendarz bez kolizji (ten sam kod w 4 karierach).
// Źródła: Przepisy Gry w Piłkę Nożną Plażową FIFA 2024/25, Przepis 4.4 — obuwie niedozwolone (gra boso; dozwolone elastyczne opaski na stopy),
// Przepis 7.5 — regulamin rozgrywek może przewidzieć przerwy na napój / schłodzenie do 1 minuty; Przepisy Gry w Futsal FIFA 2025/26 —
// boisko o nawierzchni drewnianej lub syntetycznej (Przepis 1). Literatura (README 2.0.6): Lejeune i in. 1998 — koszt biegu w piasku.
// MODEL GRY (README): rodzaj urazu dopasowany do nawierzchni (decyzja o urazie i jego długość — bez zmian, z rozwoj.ts / urazy.ts; osobny los
// „nawierzchniaFP” zmienia tylko opis), temperatura dnia meczu plażowego (lipiec–sierpień 24–36 °C, czerwiec 20–30 °C), upał ≥ 30 °C — +40%
// zmęczenia i ryzyko odwodnienia; jeden mecz drugiej dyscypliny dziennie (futsal przed plażą — kolejność lig), wpis w raporcie dnia.
import type { StanGry, Zawodnik } from "../types";
import { losFP } from "./stan";
import type { Dyscyplina } from "./typy";

export const URAZY_NAWIERZCHNI: Record<Dyscyplina, Record<string, string[]>> = {
  futsal: { "skręcenie stawu skokowego": ["skręcenie stawu skokowego przy zmianie kierunku na parkiecie"], "stłuczenie": ["stłuczenie biodra po upadku na parkiet", "stłuczenie kolana o parkiet"], "skurcz / przeciążenie mięśnia": ["przeciążenie mięśni łydki (twarda nawierzchnia hali)"] },
  plaza: { "stłuczenie": ["oparzenie stóp od gorącego piasku", "otarcie i rozcięcie stopy (gra boso)"], "skręcenie stawu skokowego": ["skręcenie stawu skokowego w miękkim piasku"], "skurcz / przeciążenie mięśnia": ["skurcz mięśni z odwodnienia (upał)", "przeciążenie mięśni ud po grze w piasku"] },
};
export const UPAL = { prog: 30, mnoznikZmeczenia: 1.4, temp: { 6: [20, 30], 7: [24, 36], 8: [24, 36] } as Record<number, [number, number]> };
/** Opis urazu dopasowany do nawierzchni (decyzja i długość urazu — bez zmian). */
export function urazNawierzchni(s: StanGry, z: Zawodnik, d: Dyscyplina, typ: string, klucz: string | number): string {
  const L = URAZY_NAWIERZCHNI[d][typ]; if (!L) return typ; const r = losFP(s, "nawierzchniaFP", z.id, d, klucz); return r.szansa(0.7) ? r.wybierz(L) : typ;
}
/** Temperatura w dniu meczu plażowego (model). */
export function temperaturaPlazy(s: StanGry, data: string): number {
  const m = Number(data.slice(5, 7)); const [a, b] = UPAL.temp[m] ?? [16, 24]; const r = losFP(s, "pogodaFP", data); return Math.round(a + r.f() * (b - a));
}
export const upal = (t: number) => t >= UPAL.prog;
