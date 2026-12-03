// Granice wieku sędziów (bez zależności — używane przez kadra.ts i smaczki.ts/cykl.ts).
import type { KlasaSedziego, SedziaGen } from "./typy";

/** Granice wieku z uchwał zarządów / kolegiów ZPN (najnowsze publiczne dokumenty; null = bez granicy wieku — decydują
 *  egzaminy kondycyjne). Źródła (tylko w kodzie):
 *  • WLKP: IV liga 42 — „Zasady awansu i spadku sędziów IV ligi KS WZPN 2026/27” (najstarszy rocznik 1985);
 *    okręgowa 50 — zasady KS WZPN 2025/26 (klasa okręgowa, A i B); A 52, B 60, asystenci I–IV ligi 47 — uchwała Zarządu WZPN IV/41/2016;
 *  • KP: „Zasady zaszeregowania sędziów K-PZPN” od 2023/24 — szczebel wojewódzki bez ograniczeń wiekowych;
 *  • DOL: uchwała DKS nr 25 (jesień 2024) — sędziowie IV ligi bez górnej granicy, asystenci IV ligi 47;
 *  • MZPN: „Regulamin sędziów 4 i 5 ligi 2026/27” — bez górnej granicy (po 50 r.ż. decyzja Zarządu KS);
 *  • WM: „Zasady — sędziowie 2016/17” WMZPN (najnowsze publiczne): IV liga 45, okręgowa 48, A i B 55.
 *  Pozostałe ZPN: brak publicznego dokumentu — model gry 50 lat. III liga zawsze 45 (Konwencja Sędziowska PZPN § 41: TopAmator C
 *  i asystenci KS WZPN w III lidze; uchwała Zarządu PZPN VII/94 z 23.06.2026). */
const LIMITY_ZPN: Record<string, { kl?: Partial<Record<KlasaSedziego, number | null>>; asystent?: number }> = {
  WLKP: { kl: { "4liga": 42, okregowa: 50, A: 52, B: 60 }, asystent: 47 },
  KP: { kl: { "4liga": null, okregowa: null, A: null, B: null } },
  DOL: { kl: { "4liga": null }, asystent: 47 },
  MZPN: { kl: { "4liga": null } },
  WM: { kl: { "4liga": 45, okregowa: 48, A: 55, B: 55 } },
};
/** Granica wieku sędziego generowanego (null — bez granicy). */
export function limitWieku(o: Pick<SedziaGen, "klasa" | "rola">, zpn?: string): number | null {
  if (o.klasa === "3liga") return 45;
  const L = zpn ? LIMITY_ZPN[zpn] : undefined;
  if (o.rola === "asystent" && L?.asystent && o.klasa === "4liga") return L.asystent;
  const v = L?.kl?.[o.klasa];
  return v === undefined ? 50 : v;
}
