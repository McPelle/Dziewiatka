// Spory kontraktowe (2.0.2) — izba PZPN rozstrzygająca spory zawodnik ↔ klub. Jeden model dla obu trybów:
//  • kariera zawodnika — wniosek składa gracz (zaległe pensje, niewypłacone premie, rozwiązanie kontraktu z winy klubu),
//  • kariera menedżera — wnioski zawodników klubu gracza przy zaległościach (wydzialGier.ts → zlozSpor), a decyzja izby
//    nakłada na klub zakaz transferów do czasu spłaty.
// Rozwiązanie z winy klubu: zaległości za co najmniej 2 miesiące (≈ 8 kolejek) — reguła wg RSTP FIFA art. 14bis; terminy
// (2–4 tygodnie) i opłaty są orientacyjne (regulamin izby — niezweryfikowane w szczegółach).
import { zglosOdszkodowanie } from "./odszkodowanie";
import type { StanGry, Zawodnik } from "../types";
import { zapiszTransfer } from "../rejestrTransferow";
import { zl } from "../losuj";
import type { PowodSporu, SporKontraktowy } from "./typy";
import { dzienK, losK, nowyIdK, stanKontraktow, wiescK } from "./stan";
import { portfelZawodnika } from "./portfel";
import { poZmianieKlubu } from "./haki";
import { typKontraktu } from "./przepisy";
import { rozmowaKontraktowa, sygnaturaIzby } from "../generatorRozmow/kontrakty";

export const NAZWA_SPORU: Record<PowodSporu, string> = { zaleglosci: "zapłata zaległych pensji", premie: "wypłata premii z kontraktu", rozwiazanie: "rozwiązanie kontraktu z winy klubu" };
export const KOLEJEK_DO_ROZWIAZANIA = 8;
/** Wiadomość z izby dla zawodnika kariery (w karierze menedżera klub dostaje pismo przez wydzialGier.ts — ta sama scena generatora). */
const wiescIzby = (s: StanGry, zid: string, ikona: string, t: () => string) => { if (zid === s.karieraZawodnika?.zawodnikId) wiescK(s, zid, ikona, t()); };
export const oplataWniosku = (poziom: number) => (poziom <= 3 ? 500 : poziom <= 5 ? 200 : 100);

/** O co zawodnik może dziś wystąpić do izby (z opisem, czemu nie). */
export function mozliweSpory(s: StanGry, z: Zawodnik): { powod: PowodSporu; mozna: boolean; opis: string; kwota: number }[] {
  const p = s.kontrakty?.portfele[z.id];
  const zal = p?.zalegle ?? 0, kol = p?.kolejkiZaleglosci ?? 0;
  const toczy = (pw: PowodSporu) => (s.kontrakty?.spory ?? []).some((x) => x.zid === z.id && x.powod === pw && x.st === "toczy");
  const amator = typKontraktu(z) === "amator";
  return [
    { powod: "zaleglosci", kwota: zal, mozna: zal > 0 && !amator && !toczy("zaleglosci"), opis: amator ? "amator nie ma pensji" : zal > 0 ? `zaległe ${zl(zal)}` : "klub płaci na czas" },
    { powod: "premie", kwota: Math.round(zal * 0.2), mozna: false, opis: "premie rozliczane razem z pensją" },
    { powod: "rozwiazanie", kwota: zal, mozna: !amator && kol >= KOLEJEK_DO_ROZWIAZANIA && !toczy("rozwiazanie"), opis: kol >= KOLEJEK_DO_ROZWIAZANIA ? "zaległości ponad 2 miesiące" : `zaległości ${kol} kol. — potrzeba co najmniej ${KOLEJEK_DO_ROZWIAZANIA}` },
  ];
}

/** Złożenie wniosku do izby. Zwraca błąd albo null. */
export function zlozSpor(s: StanGry, zid: string, powod: PowodSporu, opcje: { kwota?: number; bezOplaty?: boolean } = {}): string | null {
  const z = s.zawodnicy[zid]; if (!z?.klubId) return "Zawodnik nie ma klubu.";
  const k = s.kluby[z.klubId];
  const st = stanKontraktow(s);
  if (st.spory.some((x) => x.zid === zid && x.powod === powod && x.st === "toczy")) return "Taka sprawa już się toczy.";
  const p = portfelZawodnika(s, zid);
  const kwota = opcje.kwota ?? p.zalegle;
  const zasadny = powod === "rozwiazanie" ? p.kolejkiZaleglosci >= KOLEJEK_DO_ROZWIAZANIA : kwota > 0;
  const oplata = opcje.bezOplaty ? 0 : oplataWniosku(k.poziom);
  if (oplata > p.saldo && !opcje.bezOplaty && zid === s.karieraZawodnika?.zawodnikId) return `Brakuje na opłatę od wniosku (${zl(oplata)}).`;
  p.saldo -= oplata;
  const r = losK(s, "spor", zid, powod);
  const sp: SporKontraktowy = { id: nowyIdK(s, "sp"), zid, klubId: k.id, powod, kwota, zasadny, oplata, zlozony: dzienK(s), decyzja: dzienK(s) + r.int(14, 28), st: "toczy" };
  st.spory.push(sp);
  wiescIzby(s, zid, "📑", () => rozmowaKontraktowa(s, "izbaWniosek", { z, klub: k, powod: NAZWA_SPORU[powod], kwota, dni: sp.decyzja - dzienK(s), oplata, sygn: sygnaturaIzby(sp.id, s.sezon) }));
  return null;
}

/** Rozstrzygnięcia (codziennie, oba tryby). Zwraca rozstrzygnięte dziś sprawy. */
export function rozpatrzSpory(s: StanGry): SporKontraktowy[] {
  const st = s.kontrakty; if (!st?.spory.length) return [];
  const out: SporKontraktowy[] = [];
  for (const sp of st.spory) {
    if (sp.st !== "toczy" || sp.decyzja > dzienK(s)) continue;
    const z = s.zawodnicy[sp.zid]; const k = s.kluby[sp.klubId];
    if (!z || !k) { sp.st = "oddalony"; sp.wynik = "sprawa umorzona"; continue; }
    const p = portfelZawodnika(s, sp.zid);
    const r = losK(s, "decyzja", sp.id);
    const uwzgl = sp.zasadny ? r.szansa(0.9) : r.szansa(0.05);
    if (!uwzgl) {
      sp.st = "oddalony"; sp.wynik = sp.zasadny ? "izba oddaliła wniosek z przyczyn formalnych" : "roszczenie nie znalazło pokrycia w dokumentach";
      wiescIzby(s, sp.zid, "⚖️", () => rozmowaKontraktowa(s, "izbaOddalony", { z, klub: k, powod: NAZWA_SPORU[sp.powod], wynik: sp.wynik, sygn: sygnaturaIzby(sp.id, s.sezon) }));
    } else {
      sp.st = "uwzgledniony";
      const zaplata = p.zalegle; // zaległości z portfela (w karierze menedżera dług klubu jest już w jego kasie — bez podwójnego obciążenia)
      p.saldo += zaplata + sp.oplata; p.pensje += zaplata; p.zalegle = 0; k.kasa -= zaplata;
      if (sp.powod === "rozwiazanie" && z.klubId === k.id) {
        sp.wynik = `kontrakt rozwiązany z winy klubu, nakaz zapłaty ${zl(Math.max(zaplata, sp.kwota))}`;
        k.zawodnicy = k.zawodnicy.filter((x) => x !== z.id); k.juniorzy = (k.juniorzy ?? []).filter((x) => x !== z.id);
        zapiszTransfer(s, z, k.nazwa, undefined, "rozwiazanie");
        zglosOdszkodowanie(s, z, k.id, true); // P73: RSTP art. 17 ust. 1 pkt ii — pozostała wartość umowy (pomniejszona) + 3 pensje
        z.klubId = null; z.kontraktDo = s.sezon; delete z.klauzula; z.macierzysty = undefined; z.wypozyczenieDo = undefined;
        if (!s.wolni.includes(z.id)) s.wolni.push(z.id);
        p.kolejkiZaleglosci = 0;
        wiescIzby(s, sp.zid, "⚖️", () => rozmowaKontraktowa(s, "izbaRozwiazanie", { z, klub: k, powod: NAZWA_SPORU[sp.powod], wynik: sp.wynik, sygn: sygnaturaIzby(sp.id, s.sezon) }));
        poZmianieKlubu(s, z, null, "rozwiazanie");
      } else {
        sp.wynik = `nakaz zapłaty ${zl(Math.max(zaplata, sp.kwota))} — do czasu spłaty klub nie może rejestrować nowych zawodników`;
        p.kolejkiZaleglosci = 0;
        wiescIzby(s, sp.zid, "⚖️", () => rozmowaKontraktowa(s, "izbaUwzgledniony", { z, klub: k, powod: NAZWA_SPORU[sp.powod], wynik: sp.wynik, sygn: sygnaturaIzby(sp.id, s.sezon) }));
      }
    }
    out.push(sp);
  }
  if (st.spory.length > 40) st.spory = st.spory.filter((x) => x.st === "toczy" || dzienK(s) - x.decyzja < 400).slice(-40);
  return out;
}

/** Sprawy przegrane przez klub, których skutek (zakaz transferów) nie został jeszcze naniesiony. */
export function nowePrzegraneKlubu(s: StanGry, klubId: string): SporKontraktowy[] {
  const l = (s.kontrakty?.spory ?? []).filter((x) => x.klubId === klubId && x.st === "uwzgledniony" && !x.zastosowany);
  for (const x of l) x.zastosowany = true;
  return l;
}
