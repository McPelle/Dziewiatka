// Łatka 1.10 — puchary europejskie: kary UEFA dla polskich klubów za zachowanie kibiców (pirotechnika, rzucanie przedmiotów,
// zakazane zachowania — TYLKO jako rodzaj przewinienia z karą, bez treści), recydywa w sezonie, częściowe zamknięcie trybuny
// i zakaz sprzedaży biletów kibicom na wyjazd. Organ: Komisja Kontroli, Etyki i Dyscypliny UEFA (CEDB); podstawa: regulamin
// dyscyplinarny UEFA (porządek i bezpieczeństwo na meczach). Kwoty i progi to model gry (README łatki — do weryfikacji).
// Wołane po każdym meczu UEFA z polskim klubem (generatorPucharowEuropejskich/gra.ts — poMeczu; engine/europa.ts — tryb
// uproszczony), w obu karierach. Deterministycznie (Los).
import { Los } from "../generatorKibicow/los";
import { dopKlubu } from "../odmiana";
import type { StanGry } from "../types";
import { zapewnijTrybuny, zarejestrujKare, zarejestrujZdarzenie } from "./stan";
import type { TypZdarzenia } from "./typy";
import { sankcjaDyskryminacjiUefa } from "../dyscyplinaRealia/dyskryminacja";

export const ORGAN_UEFA = "Komisja Kontroli, Etyki i Dyscypliny UEFA";
/** Przelicznik gry (jak premie UEFA w engine/europa.ts). */
export const KURS_EURO = 4.25;
const OPIS: Partial<Record<TypZdarzenia, string>> = {
  pirotechnika: "odpalenie materiałów pirotechnicznych", przedmioty: "rzucanie przedmiotów na boisko", wtargniecie: "wtargnięcie kibica na boisko", zakazane_zachowanie: "zachowanie kibiców zakazane przepisami dyscyplinarnymi UEFA",
};

/** Pirotechnika z modelu generatora UEFA (Aneks A — kara za każdą racę): zdarzenie i kara w rejestrze (kary tylko za zdarzenia). */
export function rejestrujPirotechnikeUefa(s: StanGry, klubId: string, mecz: string, euro: number): number {
  const zid = zarejestrujZdarzenie(s, { rozgrywki: "uefa", mecz, klubId, typ: "pirotechnika", sektor: "gospodarzy", opanowany: true });
  const zl = Math.round(euro * KURS_EURO / 100) * 100;
  zarejestrujKare(s, { zdarzenie: zid, klubId, organ: ORGAN_UEFA, sankcja: "uefa_grzywna", kwota: zl, euro });
  return zl;
}

export const sankcjeUefa = (s: StanGry, klubId: string) => zapewnijTrybuny(s).uefa[klubId] ?? { trybuna: 0, wyjazdy: 0 };
/** 2.1.21 (P27): kary po meczu za dyskryminację kibiców polskiego klubu (UEFA DR art. 14 ust. 2–3, art. 25) — rejestr i sankcje. */
export function karaDyskryminacjiUefa(s: StanGry, klubId: string, dom: boolean, mecz: string, min: number): string | undefined {
  const k = s.kluby[klubId]; if (!k) return undefined;
  const T = zapewnijTrybuny(s); const sk = (T.uefa[klubId] ??= { trybuna: 0, wyjazdy: 0 });
  const x = sankcjaDyskryminacjiUefa(s, klubId, dom, k.renoma ?? 0.5);
  const zl = Math.round(x.euro * KURS_EURO / 100) * 100;
  const zid = zarejestrujZdarzenie(s, { rozgrywki: "uefa", mecz, klubId, typ: "zakazane_zachowanie", sektor: dom ? "gospodarzy" : "gosci", opanowany: false, min });
  zarejestrujKare(s, { zdarzenie: zid, klubId, organ: ORGAN_UEFA, sankcja: "uefa_grzywna", kwota: zl, euro: x.euro });
  k.kasa = Math.max(0, k.kasa - zl);
  const oc = (sk.oczek ??= { trybuna: 0, wyjazdy: 0, bez: 0 }); // wchodzą po rozliczeniu tego meczu (kibiceUefa)
  if (x.zamkniecie) { oc.trybuna += 1; zarejestrujKare(s, { zdarzenie: zid, klubId, organ: ORGAN_UEFA, sankcja: "uefa_zamknieta_trybuna", kwota: 0, ile: 1 }); }
  if (x.zakazWyjazdu) { oc.wyjazdy += 1; zarejestrujKare(s, { zdarzenie: zid, klubId, organ: ORGAN_UEFA, sankcja: "uefa_zakaz_wyjazdow", kwota: 0, ile: 1 }); }
  if (x.bezPublicznosci) oc.bez += 1;
  return klubId === s.mojKlub ? `⚖️ ${ORGAN_UEFA}: zachowania rasistowskie kibiców ${dopKlubu(k.nazwa)} — ${x.tresc} (ok. ${zl.toLocaleString("pl-PL")} zł).` : undefined;
}
/** Czy kibice klubu mają zakaz wyjazdu na najbliższy mecz UEFA (UEFA: zakaz sprzedaży biletów kibicom gości). */
export const zakazWyjazduUefa = (s: StanGry, klubId: string) => (zapewnijTrybuny(s).uefa[klubId]?.wyjazdy ?? 0) > 0;

export interface MeczUefaKibicow { id: string; dom?: string; gosc?: string; domNazwa: string; goscNazwa: string; final?: boolean;
  /** losować też pirotechnikę (tryb uproszczony engine/europa.ts); generator UEFA ma własny model rac (Aneks A) — tam false */
  pirotechnika?: boolean }

/** Po meczu UEFA: zużycie sankcji, incydenty i kary polskich klubów. Zwraca wpisy dla klubu gracza. */
export function kibiceUefa(s: StanGry, m: MeczUefaKibicow): string[] {
  const T = zapewnijTrybuny(s);
  try { return kibiceUefaWew(s, m, T); } finally { // 2.1.21 (P27): sankcje z rozliczenia tego meczu — od następnego meczu
    for (const id of [m.dom, m.gosc]) { const sk = id ? T.uefa[id] : undefined; const oc = sk?.oczek; if (!sk || !oc) continue;
      sk.trybuna += oc.trybuna; sk.wyjazdy += oc.wyjazdy; sk.bez = (sk.bez ?? 0) + oc.bez; delete sk.oczek; }
  }
}
function kibiceUefaWew(s: StanGry, m: MeczUefaKibicow, T: ReturnType<typeof zapewnijTrybuny>): string[] {
  const out: string[] = [];
  for (const [klubId, dom] of [[m.dom, true], [m.gosc, false]] as const) {
    const k = klubId ? s.kluby[klubId] : undefined; if (!k || !klubId) continue;
    const moj = klubId === s.mojKlub;
    const sk = (T.uefa[klubId] ??= { trybuna: 0, wyjazdy: 0 });
    let kibice = true, trybunaZamk = false;
    if (dom && (sk.bez ?? 0) > 0) { sk.bez = (sk.bez ?? 0) - 1; if (moj) out.push(`🔒 UEFA: mecz bez publiczności (kara ${ORGAN_UEFA} za zachowania dyskryminacyjne) — puste trybuny.`); continue; } // 2.1.21 (P27)
    if (dom && sk.trybuna > 0) { sk.trybuna--; trybunaZamk = true; if (moj) out.push(`🚷 UEFA: część trybuny zamknięta (kara ${ORGAN_UEFA}) — mniej kibiców${sk.trybuna ? `; pozostało takich meczów: ${sk.trybuna}` : ""}.`); }
    if (!dom && !m.final && sk.wyjazdy > 0) { sk.wyjazdy--; kibice = false; if (moj) out.push(`🚫 UEFA: zakaz wyjazdu kibiców — klub nie dostał biletów do sektora gości${sk.wyjazdy ? `; pozostało: ${sk.wyjazdy}` : ""}. Sektor gości bez naszych barw.`); }
    if (!kibice) continue;
    const L = new Los(`uefa|${s.sezon}|${m.id}|${klubId}`);
    const p = Math.min(0.7, (m.pirotechnika ? (dom ? 0.28 : 0.36) : (dom ? 0.1 : 0.14)) * (0.5 + (k.renoma ?? 0.5)) * (trybunaZamk ? 0.6 : 1));
    if (!L.szansa(p)) continue;
    const typ = L.wazony<TypZdarzenia>([...(m.pirotechnika ? [["pirotechnika", 6] as [TypZdarzenia, number]] : []), ["przedmioty", 3], ["wtargniecie", 1], ["zakazane_zachowanie", 1]]);
    const wczesniej = T.kary.filter((x) => x.klubId === klubId && x.sezon === s.sezon && x.sankcja === "uefa_grzywna").length;
    const baza = typ === "pirotechnika" ? L.int(8, 40) : typ === "przedmioty" ? L.int(5, 20) : typ === "wtargniecie" ? 15 : L.int(20, 60);
    const euro = Math.round(baza * 1000 * (1 + 0.25 * Math.min(4, wczesniej)) / 500) * 500;
    const zl = Math.round(euro * KURS_EURO / 100) * 100;
    const zid = zarejestrujZdarzenie(s, { rozgrywki: "uefa", mecz: `${m.dom ?? m.domNazwa}|${m.gosc ?? m.goscNazwa}`, klubId, typ, sektor: dom ? "gospodarzy" : "gosci", opanowany: true, min: L.int(1, 90) });
    zarejestrujKare(s, { zdarzenie: zid, klubId, organ: ORGAN_UEFA, sankcja: "uefa_grzywna", kwota: zl, euro });
    k.kasa = Math.max(0, k.kasa - zl);
    const sankcje: string[] = [];
    if (typ === "zakazane_zachowanie" || wczesniej >= 2) {
      if (dom || typ === "zakazane_zachowanie") { sk.trybuna += 1; zarejestrujKare(s, { zdarzenie: zid, klubId, organ: ORGAN_UEFA, sankcja: "uefa_zamknieta_trybuna", kwota: 0, ile: 1 }); sankcje.push("częściowe zamknięcie trybuny na najbliższy mecz u siebie"); }
      if (!dom) { sk.wyjazdy += 1; zarejestrujKare(s, { zdarzenie: zid, klubId, organ: ORGAN_UEFA, sankcja: "uefa_zakaz_wyjazdow", kwota: 0, ile: 1 }); sankcje.push("zakaz wyjazdu kibiców na najbliższy mecz wyjazdowy"); }
    }
    if (moj) out.push(`⚖️ ${ORGAN_UEFA}: ${euro.toLocaleString("pl-PL")} € kary (ok. ${zl.toLocaleString("pl-PL")} zł) dla ${dopKlubu(k.nazwa)} za ${OPIS[typ]} w meczu ${m.domNazwa} — ${m.goscNazwa}${sankcje.length ? `; dodatkowo ${sankcje.join(" i ")}` : ""}${wczesniej ? ` (recydywa w sezonie: ${wczesniej + 1}. kara)` : ""}.`);
  }
  return out;
}
