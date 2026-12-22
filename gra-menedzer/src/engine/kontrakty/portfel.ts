// Portfel zawodnika (2.0.2): pensja za kolejkę z kontraktu, premie za gole i występy (Zawodnik.bonusy), zaległości, gdy klub
// nie płaci (ta sama reguła co Wydział Gier: dług klubu ponad ~2 tygodnie płac), udział w kwocie transferu.
// Wspólne dla obu trybów: kariera zawodnika rozlicza „Mojego zawodnika”, menedżer może odczytać portfel dowolnego zawodnika.
import type { StanGry, Zawodnik } from "../types";
import type { Portfel } from "./typy";
import { stanKontraktow, wiescK } from "./stan";
import { zl } from "../losuj";

export function portfelZawodnika(s: StanGry, zid: string): Portfel {
  const st = stanKontraktow(s);
  return (st.portfele[zid] ??= { saldo: 0, zalegle: 0, kolejkiZaleglosci: 0, premie: 0, pensje: 0, sezony: [] });
}

/** Czy klub dziś wypłaca pensje (ta sama granica co Wydział Gier — zaległości płacowe). */
export function klubPlaci(s: StanGry, klubId: string): boolean {
  const k = s.kluby[klubId]; if (!k) return false;
  const place = k.zawodnicy.reduce((a, id) => a + (s.zawodnicy[id]?.pensja ?? 0), 0);
  return k.kasa >= -Math.max(3000, place * 2);
}

/** Rozliczenie po kolejce: pensja, premie, zaległości. Wołane codziennie — działa raz na kolejkę ligową. */
export function rozliczPortfel(s: StanGry, z: Zawodnik): void {
  if (!z.klubId) return;
  const p = portfelZawodnika(s, z.id);
  const klucz = `${s.sezon}|${s.kolejka}`;
  const g = z.goleKariera ?? 0, m = z.meczeKariera ?? 0;
  if (!p.licz) { p.licz = { k: klucz, g, m }; return; }
  if (p.licz.k === klucz) return;
  const dg = Math.max(0, g - p.licz.g), dm = Math.max(0, m - p.licz.m);
  p.licz = { k: klucz, g, m };
  if (s.okres) return; // przerwa w rozgrywkach — bez kolejek
  const pensja = z.pensja ?? 0;
  const premie = (z.bonusy?.gol ?? 0) * dg + (z.bonusy?.mecz ?? 0) * dm;
  if (pensja + premie <= 0) return;
  if (klubPlaci(s, z.klubId)) {
    const zal = p.zalegle;
    p.saldo += pensja + premie + zal; p.pensje += pensja + zal; p.premie += premie; p.zalegle = 0; p.kolejkiZaleglosci = 0; delete p.wezwanie; // 2.1.18: zapłata — wezwanie z art. 14bis bez skutku
    if (zal > 0) wiescK(s, z.id, "💰", `Klub wyrównał zaległości: ${zl(zal)}.`);
  } else {
    p.zalegle += pensja + premie; p.kolejkiZaleglosci++;
    if (p.kolejkiZaleglosci === 4) wiescK(s, z.id, "💸", `Klub nie płaci od miesiąca — zaległości: ${zl(p.zalegle)}. Możesz zgłosić sprawę do izby rozstrzygającej spory.`);
  }
}

/** Wpływ jednorazowy do portfela (udział w transferze, premia za podpis). */
export function wplywDoPortfela(s: StanGry, zid: string, kwota: number, opis: string) {
  if (kwota <= 0) return;
  const p = portfelZawodnika(s, zid); p.saldo += kwota;
  const w = p.sezony.find((x) => x.sezon === s.sezon) ?? (p.sezony.push({ sezon: s.sezon, pensje: 0, premie: 0, inne: 0 }), p.sezony[p.sezony.length - 1]);
  w.inne += kwota;
  wiescK(s, zid, "💰", `${opis}: ${zl(kwota)}.`);
}

/** Potrącenie z portfela (podatki, opłaty, trener personalny, kary) — nigdy poniżej zera (strażnik 2.0.4: saldo ≥ 0).
 *  Zwraca potrąconą kwotę; brak portfela = nic do potrącenia. */
export function potracZPortfela(s: StanGry, zid: string, kwota: number): number {
  const p = s.kontrakty?.portfele?.[zid]; if (!p || !(kwota > 0)) return 0;
  const k = Math.max(0, Math.min(Math.round(kwota), Math.floor(p.saldo))); p.saldo -= k; return k;
}

/** Zamknięcie sezonu w portfelu (historia zarobków). */
export function zamknijSezonPortfela(s: StanGry, zid: string, sezon: number) {
  const p = portfelZawodnika(s, zid);
  const w = p.sezony.find((x) => x.sezon === sezon) ?? (p.sezony.push({ sezon, pensje: 0, premie: 0, inne: 0 }), p.sezony[p.sezony.length - 1]);
  w.pensje += p.pensje; w.premie += p.premie; p.pensje = 0; p.premie = 0;
  if (p.sezony.length > 30) p.sezony.splice(0, p.sezony.length - 30);
}
