// Smaczki (2.0.6) — decyzje: jeden mechanizm dla wszystkich punktów i obu trybów. Zdarzenie tworzy decyzję z opcjami
// i skutkami. Kariera zawodnika: wybiera gracz (do `doDnia`); kariera menedżera: sprawy klubowe (program rehabilitacji,
// plan diety) wybiera menedżer, osobiste — AI zawodnika. Bez wyboru do terminu decyduje ta sama funkcja AI (`wyborAI`) —
// w obu trybach w tym samym dniu, więc ta sama osoba w tym samym świecie przechodzi identyczną drogę.
import type { StanGry, Zawodnik } from "../types";
import { cechaOsoby, decydujeGracz, decydujeGraczKlub, dzienS, dzisIsoS, logS, losS, nowyIdS } from "./stan";
import { opisSkutkow, zastosujSkutki } from "./wplyw";
import type { DecyzjaS, KodSmaczku, OpcjaDecyzji, OsobaS } from "./typy";
import { um } from "../umiejetnosci";

/** Haki po wyborze (moduł punktu reaguje na decyzję: np. program rehabilitacji zmienia datę powrotu). */
type HakDecyzji = (s: StanGry, z: Zawodnik, o: OsobaS, d: DecyzjaS, op: OpcjaDecyzji) => void;
const HAKI: Record<string, HakDecyzji> = {};
export function hakDecyzji(rodzaj: string, f: HakDecyzji) { HAKI[rodzaj] = f; }

export function nowaDecyzja(s: StanGry, z: Zawodnik, o: OsobaS, x: { kod: KodSmaczku; rodzaj: string; tytul: string; opis: string; opcje: OpcjaDecyzji[]; kto?: "osoba" | "klub"; dni?: number }): DecyzjaS {
  const d: DecyzjaS = { id: nowyIdS(s, "d", z.id + x.rodzaj), kod: x.kod, rodzaj: x.rodzaj, d: dzienS(s), doDnia: dzienS(s) + (x.dni ?? 2), tytul: x.tytul, opis: x.opis, opcje: x.opcje, kto: x.kto ?? "osoba" };
  o.decyzje.push(d);
  if (o.decyzje.length > 8) { const st = o.decyzje.shift()!; rozstrzygnij(s, z, o, st, wyborAI(s, z, o, st), true); }
  logS(s, o, x.kod, "❓", `${x.tytul}: ${x.opis}`, 2);
  return d;
}

/** Czy gracz może wybrać (UI). */
export const mozeWybrac = (s: StanGry, zid: string, d: DecyzjaS) => d.kto === "klub" ? decydujeGraczKlub(s, zid) : decydujeGracz(s, zid);

/** Wybór AI — deterministyczny: charakter osoby (profesjonalizm, ambicja, temperament) + sytuacja (pieniądze, stres, relacje). */
export function wyborAI(s: StanGry, z: Zawodnik, o: OsobaS, d: DecyzjaS): string {
  const prof = um(z, "prof") / 100, temper = um(z, "temper") / 100, ambic = um(z, "ambic") / 100;
  const r = losS(s, "ai", z.id, d.id);
  const ocena = (op: OpcjaDecyzji) => {
    const k = op.skutki;
    let w = (k.forma ?? 0) * 6 * (0.5 + prof) + (k.kondycja ?? 0) * 0.15 * (0.5 + prof) + (k.morale ?? 0) * 0.25 * (1.2 - prof * 0.5)
      + (k.pop ?? 0) * 0.2 * (0.5 + ambic) + (k.kasa ?? 0) / 150 * (o.portfel.saldo < 0 ? 2 : 0.6) - (k.stres ?? 0) * 0.15
      + (k.relTrener ?? 0) * 0.3 * (0.5 + ambic) + (k.relPraca ?? 0) * 0.2 + (k.relRodzina ?? 0) * 0.2 + (k.nauka ?? 0) * 0.15 * (0.4 + prof)
      + (k.sen ?? 0) * 1.2 * (0.4 + prof) - (k.podatnosc ?? 0) * 40 - (k.nieobecny ? 4 * (0.4 + ambic) : 0) + Object.values(k.atr ?? {}).reduce((a: number, v) => a + (v ?? 0) * 4, 0);
    if (op.wymaga === "kasa" && o.portfel.saldo < (op.koszt ?? 0)) w -= 50;
    if (op.wymaga === "urlop" && (o.praca?.urlop ?? 0) <= 0) w -= 50;
    if (op.wymaga === "naZadanie" && (o.praca?.naZadanie ?? 0) <= 0) w -= 50;
    w += (temper - 0.5) * (k.morale ?? 0) * 0.1 + (r.f() - 0.5) * 1.6 + (cechaOsoby(z, d.rodzaj) - 0.5);
    return w;
  };
  let best = d.opcje[0]; let bw = -Infinity;
  for (const op of d.opcje) { const w = ocena(op); if (w > bw) { bw = w; best = op; } }
  return best.kod;
}

/** Rozstrzyga decyzję (gracz albo AI). Zwraca komunikat błędu albo null. */
export function rozstrzygnij(s: StanGry, z: Zawodnik, o: OsobaS, d: DecyzjaS, kod: string, auto = false): string | null {
  const op = d.opcje.find((x) => x.kod === kod); if (!op) return "Nie ma takiej opcji.";
  if (op.wymaga === "kasa" && o.portfel.saldo < (op.koszt ?? 0) && !auto) return "Za mało pieniędzy na koncie.";
  if (op.wymaga === "urlop" && (o.praca?.urlop ?? 0) <= 0 && !auto) return "Brak dni urlopu.";
  if (op.wymaga === "naZadanie" && (o.praca?.naZadanie ?? 0) <= 0 && !auto) return "Wykorzystano już urlop na żądanie w tym roku.";
  d.wybor = kod; d.kiedy = dzienS(s); d.auto = auto;
  o.decyzje = o.decyzje.filter((x) => x.id !== d.id);
  const iso = dzisIsoS(s);
  zastosujSkutki(s, z, o, op.skutki, iso, d.kod);
  if (op.skutki.nieobecny && z.klubId) s.niedostepni[z.id] = `decyzja: ${op.skutki.nieobecny}`;
  if (op.wymaga === "urlop" && o.praca) o.praca.urlop = Math.max(0, o.praca.urlop - 1);
  if (op.wymaga === "naZadanie" && o.praca) { o.praca.naZadanie = Math.max(0, o.praca.naZadanie - 1); o.praca.urlop = Math.max(0, o.praca.urlop - 1); }
  HAKI[d.rodzaj]?.(s, z, o, d, op);
  o.historiaDecyzji.unshift({ d: dzienS(s), tytul: d.tytul, wybor: op.tekst, auto });
  if (o.historiaDecyzji.length > 30) o.historiaDecyzji.length = 30;
  const sk = opisSkutkow(op.skutki);
  logS(s, o, d.kod, auto ? "🤖" : "✅", `${d.tytul} — ${op.tekst}${sk ? ` (${sk})` : ""}.`, 1);
  return null;
}

/** Codziennie: decyzje po terminie rozstrzyga AI (w obu trybach tego samego dnia). */
export function przeterminowane(s: StanGry, z: Zawodnik, o: OsobaS) {
  const d0 = dzienS(s);
  for (const d of [...o.decyzje]) if (d0 >= d.doDnia) rozstrzygnij(s, z, o, d, wyborAI(s, z, o, d), true);
}
