// Profil talentu: rozwój (wczesny / typowy / późny), sufit, „perełka”, przewidywana zmiana pozycji, cechy mentalne
// (z ukrytych cech osobowości — spójne z biografią i silnikiem), mnożnik tempa rozwoju.
//
// KALIBRACJA: wszystkie modyfikatory są średnio NEUTRALNE (profil wczesny i późny są symetryczne i równie częste,
// iskra talentu ma średnią 0,5, mnożnik mentalny ma średnią ≈ 1) — rozkład potencjału i krzywa rozwoju wg wieku
// zostają zgodne z laboratorium silnika (scripts/laboratorium). Jedynym dodatkiem „na plus” są rzadkie perełki (~1%).
import { haszDna } from "../dna";
import { rozwinAtrybuty } from "../atrybuty";
import { um } from "../umiejetnosci";
import { zakresUmiej } from "../swiat";
import { KAT_POZ } from "../../data/pozycje";
import type { Klub, PozycjaSzczegolowa, StanGry, Zawodnik } from "../types";
import { imieRocznika, indeksTalentow, losT, losujKanal, miejscowoscTalentu, pierwszaSzkolka, rozmiarMiejscowosci, wez, zakres, gauss01 } from "./pochodzenie";
import { pobierzZRocznika, poziomAkad, profilZLosu, szansaPerelki } from "./roczniki";
import { rocznikZawodnika } from "./kategorie";
import type { KanalTalentu, KotwicaTalentu, ProfilRozwoju } from "./typy";
import { km } from "../generatorKarier/miejsca";
import { czyRealnaOsoba } from "../osobyGenerowane/realne";

export const ziarnoZawodnika = (z: Zawodnik) => (z.dna ?? haszDna(`zawodnik:${z.id}`)) >>> 0;
const polak = (z: Zawodnik) => !z.kraj || z.kraj === "Polska";

/** Typowe przekwalifikowania w wieku juniorskim (skrzydłowy → boczny obrońca, „dziesiątka” → środek pola…). */
const PRZEJSCIA: Partial<Record<PozycjaSzczegolowa, PozycjaSzczegolowa[]>> = {
  LS: ["LO", "LP", "LWA"], PS: ["PO", "PP", "PWA"], NAP: ["LS", "PS", "DN", "OP"], DN: ["OP", "NAP"],
  OP: ["SP", "DN", "LS", "PS"], SP: ["DP", "OP"], DP: ["SO", "SP"], LP: ["LWA", "LS", "LO"], PP: ["PWA", "PS", "PO"],
  SO: ["DP"], LO: ["LWA", "SO"], PO: ["PWA", "SO"], LWA: ["LO", "LP"], PWA: ["PO", "PP"],
};
export function mozliwaZmianaPozycji(pozS: PozycjaSzczegolowa | undefined, r: () => number): PozycjaSzczegolowa | undefined {
  const t = pozS ? PRZEJSCIA[pozS] : undefined;
  return t?.length ? wez(r, t) : undefined;
}

export type Wejscie = "start" | "ulica" | "nabor" | "skaut" | "migracja";

/**
 * Nadaje talentowi tożsamość i profil. Wołane zaraz po `nowyZawodnik` dla młodego zawodnika akademii (klub gracza i AI),
 * adepta „z ulicy”, talentu ze skautingu regionalnego. Dla `migracja` — tylko metadane (bez zmian statystyk i nazwiska).
 * Klub gracza: chłopiec pochodzi z wirtualnego rocznika akademii (ta sama osoba, którą było widać w orlikach/młodzikach).
 */
export function profilujTalent(s: StanGry, z: Zawodnik, k: Klub | undefined, wejscie: Wejscie): KotwicaTalentu {
  const zmienStaty = wejscie !== "migracja";
  const rocznik = rocznikZawodnika(s, z);
  let x = ziarnoZawodnika(z);
  let rw: ProfilRozwoju | undefined, kanal: KanalTalentu | undefined, m: string | undefined, sz: string | undefined, iskra: number | undefined, pr = false;
  // 1) klub gracza — chłopiec z wirtualnego rocznika (ciągłość od orlika)
  if (zmienStaty && k && k.id === s.mojKlub && polak(z) && wejscie !== "skaut" && z.wiek <= 19) {
    const d = pobierzZRocznika(s, k, rocznik, z.poz);
    if (d) {
      x = d.x; rw = d.rw; kanal = d.k; m = d.m; sz = d.sz; iskra = d.iskra; pr = d.pr;
      z.imie = d.imie; z.nazwisko = d.nazwisko; delete z.kraj;
    }
  }
  const r = (c: string) => losT(x, c);
  // 2) imię z epoki (nowyZawodnik losuje z puli wszystkich pokoleń — 16-latek „Przemysław” to dziś rzadkość)
  if (zmienStaty && !m && polak(z) && z.wiek <= 21) z.imie = imieRocznika(rocznik, r("imie"));
  // osoba generowana nigdy nie nosi imienia i nazwiska prawdziwej osoby z danych gry (osobyGenerowane/realne)
  if (zmienStaty && polak(z) && !z.realny) for (let p = 1; p < 20 && czyRealnaOsoba(z.imie, z.nazwisko); p++) z.imie = imieRocznika(rocznik, r(`imie${p}`));
  rw ??= profilZLosu(r("rozw"));
  const ix = indeksTalentow(s);
  if (!m) {
    if (z.pochodzenie || z.bio?.m) m = z.pochodzenie ?? z.bio?.m; // spójnie z biografią (generatorKarier)
    else { const mm = miejscowoscTalentu(s, k, wejscie === "skaut" ? 15 : Math.min(z.wiek, 12), r("dom")); m = mm?.nazwa ?? k?.miasto; }
  }
  const mm = m ? ix.poNazwie.get(m) : undefined;
  const roz = rozmiarMiejscowosci(ix, mm);
  kanal ??= losujKanal(roz, r("kanal"), wejscie === "ulica" ? "ulica" : wejscie === "skaut" ? "skaut" : wejscie === "nabor" ? "nabor" : "dziecko");
  sz ??= pierwszaSzkolka(s, mm, kanal, r("szkolka"));
  iskra ??= gauss01(r("iskra"));
  if (!pr && zmienStaty && wejscie !== "start") pr = r("perla")() < szansaPerelki(k);
  if (zmienStaty) {
    // profil wczesny/późny: przesunięcie bieżącego OVR (do 17 lat) i sufitu — symetryczne, średnio zero
    if (z.wiek <= 17) { const d = (18 - z.wiek) * 0.6 + 1; if (rw === "w") rozwinAtrybuty(z, d); else if (rw === "p") rozwinAtrybuty(z, -d); }
    let pot = z.potencjal + (iskra - 0.5) * 6 + (rw === "w" ? -2 : rw === "p" ? 2 : 0);
    if (pr) {
      // perełka: sufit na wyższe ligi niezależnie od szczebla klubu (chłopak z wioski z potencjałem na Ekstraklasę)
      const cel = Math.max(zakresUmiej(Math.max(1, (k?.poziom ?? 5) - 3))[1], 66) + r("perla2")() * 10;
      pot = Math.max(pot, cel);
    }
    z.potencjal = Math.min(Math.max(94, z.potencjal), Math.max(z.umiej + 2, Math.round(pot))); // limit jak w naborze (do 96)
    if (pr && !z.cechy?.includes("talent")) z.cechy = [...(z.cechy ?? []), "talent"];
  }
  const tal: KotwicaTalentu = { x, r: rocznik, w0: z.wiek, s0: s.sezon, rw, k: kanal };
  if (m) { tal.m = m; z.pochodzenie ??= m; }
  if (sz) tal.sz = sz;
  if (k) tal.kl = k.nazwa.replace(/\s+(II|III|IV)(?=\s|$)/, "");
  if (pr) tal.pr = 1;
  // przewidywana zmiana pozycji (ok. 1 na 5): nastąpi w wieku juniorskim
  if (z.poz !== "BR" && z.wiek <= 18 && r("zp")() < 0.2) {
    const cel = mozliwaZmianaPozycji(z.pozS, r("zp2"));
    if (cel) tal.zp = [cel, zakres(r("zp3"), z.wiek + 1, 19)];
  }
  z.tal = tal;
  return tal;
}

/** Mnożnik tempa rozwoju z profilu talentu (średnio ≈ 1 w każdym wieku — neutralny dla kalibracji). */
export function mnoznikRozwojuTalentu(z: Zawodnik): number {
  const t = z.tal; if (!t) return 1;
  const w = z.wiek;
  const f = w <= 15 ? 0.3 : w <= 17 ? 0.15 : w <= 19 ? -0.1 : w <= 23 ? -0.15 : 0;
  const prof = t.rw === "w" ? 1 + f : t.rw === "p" ? 1 - f : 1;
  // pracowitość (ukryta cecha „prof”): ±6%
  const p = um(z, "prof");
  const ment = 1 + Math.max(-1, Math.min(1, (p - 52) / 30)) * 0.06;
  return prof * ment;
}

// ——— Cechy mentalne ———
export interface CechaMentalna { kod: string; nazwa: string; opis: string }
/** Cechy mentalne młodego zawodnika: z ukrytych cech osobowości (prof, ambicja, presja, temperament, przywództwo) + z ziarna. */
export function cechyMentalne(s: StanGry, z: Zawodnik): CechaMentalna[] {
  const t = z.tal; const x = t?.x ?? ziarnoZawodnika(z);
  const r = losT(x, "ment");
  const u = (k: Parameters<typeof um>[1]) => um(z, k);
  const kand: [number, CechaMentalna][] = [];
  const prof = u("prof"), amb = u("ambic"), pres = u("presja"), temp = u("temper"), przyw = u("przyw"), wszech = u("wszech");
  if (amb >= 64) kand.push([amb - 50, { kod: "glod", nazwa: "Głód gry", opis: wez(r, ["Chce grać zawsze i wszędzie — po treningu zostaje na boisku do zmroku.", "Po porażce w sparingu nie odzywa się do nikogo do wieczora."]) }]);
  if (amb <= 36) kand.push([50 - amb, { kod: "luz", nazwa: "Bez parcia", opis: "Piłka to dla niego przede wszystkim frajda — o karierze jeszcze nie myśli." }]);
  if (prof >= 64) kand.push([prof - 50, { kod: "pracus", nazwa: "Pracuś", opis: wez(r, ["Pierwszy na treningu, ostatni w szatni — trenerzy stawiają go za wzór.", "Sam prosi o dodatkowe zajęcia techniczne."]) }]);
  if (prof <= 36) kand.push([50 - prof, { kod: "lekkoduch", nazwa: "Lekkoduch", opis: wez(r, ["Talent jest, ale z regularnością bywa różnie — zdarza mu się „zapomnieć” o treningu.", "Trener powtarza: „gdyby jeszcze chciało mu się biegać…”"]) }]);
  if (pres >= 66) kand.push([pres - 50, { kod: "zimny", nazwa: "Zimna głowa", opis: "W meczach o stawkę gra jak na podwórku — presja go nie paraliżuje." }]);
  if (pres <= 34) kand.push([50 - pres, { kod: "spala", nazwa: "Spala się w ważnych meczach", opis: "Na treningach czaruje, w finałach turniejów często znika." }]);
  if (temp <= 30) kand.push([50 - temp, { kod: "goracy", nazwa: "Gorąca głowa", opis: "Łatwo go sprowokować — w juniorach zbierał kartki za dyskusje." }]);
  if (przyw >= 66 || z.cechy?.includes("lider")) kand.push([Math.max(18, przyw - 50), { kod: "lider", nazwa: "Lider rocznika", opis: "Od orlików nosi opaskę — rówieśnicy go słuchają." }]);
  if (wszech >= 62) kand.push([wszech - 48, { kod: "uczen", nazwa: "Szybko się uczy", opis: "Wystarczy mu raz pokazać ćwiczenie — trenerzy mówią o „boiskowej inteligencji”." }]);
  if (r() < 0.12) kand.push([12, { kod: "cwaniak", nazwa: "Boiskowy cwaniak", opis: "Ma nosa do wymuszania fauli i szybkich rzutów wolnych — „podwórkowa szkoła”." }]);
  if (t?.m && z.klubId) {
    const ix = indeksTalentow(s); const a = ix.poNazwie.get(t.m); const k = s.kluby[z.klubId]; const b = k ? ix.poNazwie.get(k.miasto) : undefined;
    if (a?.lat && b?.lat && km(a, b) > 60 && z.wiek <= 18 && r() < 0.5) kand.push([15, { kod: "dom", nazwa: "Tęskni za domem", opis: "Mieszka w internacie; po rundzie jesiennej rodzice bali się, że rzuci wszystko i wróci." }]);
  }
  kand.sort((a, b) => b[0] - a[0]);
  return kand.slice(0, 3).map((x) => x[1]);
}

/** Opis profilu rozwoju (do UI i biografii). */
export function opisProfilu(t: KotwicaTalentu): string {
  return t.rw === "w" ? "wcześnie dojrzały — fizycznie wyprzedza rówieśników; rośnie szybko, ale wcześniej się zatrzyma"
    : t.rw === "p" ? "późny rozwój — dziś ginie wśród starszych, ale może wystrzelić po osiemnastce"
      : "rozwój typowy dla wieku";
}

/** Szacunek trenera akademii: dokąd może zajść (z sufitu — z niepewnością zależną od wieku). */
export function prognozaTrenera(z: Zawodnik): string {
  const p = z.potencjal;
  const nies = z.wiek <= 15 ? "Za wcześnie, żeby wyrokować, ale " : z.wiek <= 17 ? "" : "";
  const cel = p >= 78 ? "ma papiery na reprezentację i mocną Ekstraklasę" : p >= 70 ? "może grać w Ekstraklasie" : p >= 62 ? "materiał na I–II ligę" : p >= 52 ? "zawodnik na III–IV ligę" : p >= 42 ? "solidny grajek lig okręgowych" : "raczej piłka amatorska — klasa A, B";
  return `${nies}${cel}.`;
}

export { poziomAkad };
