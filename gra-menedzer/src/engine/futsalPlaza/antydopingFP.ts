// P147 (sesja 3) — antydoping w futsalu i na plaży: te same zasady co w piłce 11-osobowej (wspólny moduł engine/antydoping).
// MODEL GRY (README): kontrola po meczu ligowym osoby z szansą 3% (Futsal Ekstraklasa / Ekstraklasa plażowa), 1% (niżej); wynik — ujemny
// (gra nie symuluje wpadek dopingowych zawodników — nie wymyślamy przypadków); zapis kontroli w dzienniku osoby.
import type { StanGry, Zawodnik } from "../types";
import { logB, osobaB, pelne } from "../smaczkiB/stan";
import { ANTYDOPING } from "../antydoping";
import { losFP } from "./stan";
import type { LigaFP, OsobaFP } from "./typy";

export const KONTROLE_FP = { szansaWysoko: 0.03, szansaNizej: 0.01 };
export function kontrolaPoMeczu(s: StanGry, z: Zawodnik, o: OsobaFP, L: LigaFP, kol: number): boolean {
  const p = L.poziom <= 1 ? KONTROLE_FP.szansaWysoko : KONTROLE_FP.szansaNizej; if (!losFP(s, "antydopingFP", z.id, L.key, kol).szansa(p)) return false;
  const x = o as OsobaFP & { kontrole?: { kol: number; liga: string; wynik: "ujemny" }[] }; (x.kontrole ??= []).unshift({ kol, liga: L.nazwa, wynik: "ujemny" }); if (x.kontrole.length > 20) x.kontrole.length = 20;
  logB(s, osobaB(s, z.id), 31, "🧪", `Kontrola antydopingowa (${ANTYDOPING.organ}) po meczu ${L.nazwa} — ${pelne(z)} oddaje próbkę; wynik ujemny.`, 1);
  return true;
}
