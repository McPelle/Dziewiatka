// 20 — Podatki i ZUS przy kontraktach (2.0.6 B), uproszczone realne zasady 2026 (stałe w zasady.ts: PODATKI_2026).
// Forma rozliczenia wynika z umowy (engine/kontrakty — typ kontraktu 2.0.2): amator bez wynagrodzenia (drobny ryczałt
// do 200 zł — podatek zryczałtowany), zawodnik kontraktowy — umowa zlecenia, zawodowiec — etat albo działalność
// (podatek liniowy). Co miesiąc pasek wypłaty (brutto → składki → zaliczka → na rękę), w kwietniu zeznanie roczne
// (zwrot albo dopłata). Portfel zawodnika (kariera zawodnika) dostaje kwotę netto. Oba tryby — te same wyliczenia.
import type { StanGry, Zawodnik } from "../types";
import { potracZPortfela } from "../kontrakty/portfel"; // saldo nigdy poniżej zera (wspólne potrącenie)
import { zl } from "../losuj";
import { dataB, decydujeGracz, logB, osobaB } from "./stan";
import { PODATKI_2026 as P } from "./zasady";
import { tekstB } from "./rozmowy";
import type { FormaRozliczenia, OsobaB, RokPodatkowy } from "./typy";

const MIES = ["styczeń", "luty", "marzec", "kwiecień", "maj", "czerwiec", "lipiec", "sierpień", "wrzesień", "październik", "listopad", "grudzień"];
const r2 = (x: number) => Math.round(x * 100) / 100;
export const NAZWA_FORMY: Record<FormaRozliczenia, string> = { brak: "bez wynagrodzenia (zwrot kosztów)", zlecenie: "umowa zlecenia", etat: "umowa o pracę", dzialalnosc: "kontrakt na działalność (podatek liniowy)" };

/** Forma rozliczenia domyślna dla umowy (AI) — zawodowcy z wysoką pensją rozliczają się zwykle w działalności. */
export function formaDomyslna(s: StanGry, z: Zawodnik): FormaRozliczenia {
  if (z.kontraktTyp === "amator" || (z.pensja ?? 0) <= 0) return (z.pensja ?? 0) > 0 ? "zlecenie" : "brak";
  if (z.kontraktTyp === "zawodowy") return (z.pensja ?? 0) * 4 >= 20000 ? "dzialalnosc" : "etat";
  return "zlecenie";
}
export const student = (z: Zawodnik) => z.wiek < 20; // model: uczeń/student do 26 lat — w grze do 20. roku życia (szkoła lub studia)

/** Pasek miesiąca: brutto → składki → zaliczka PIT → netto (narastająco w roku: limit 30-krotności, próg 120 000 zł, ulga dla młodych). */
export function pasek(z: Pick<Zawodnik, "wiek">, forma: FormaRozliczenia, brutto: number, rok: Pick<RokPodatkowy, "brutto" | "zus">, uczy = false): { zus: number; zdrowotna: number; zaliczka: number; netto: number } {
  if (brutto <= 0 || forma === "brak") return { zus: 0, zdrowotna: 0, zaliczka: 0, netto: Math.max(0, brutto) };
  if (forma === "zlecenie" && brutto <= P.ryczaltMaleZlecenie) { const zal = Math.round(brutto * P.stawka1); return { zus: 0, zdrowotna: 0, zaliczka: zal, netto: brutto - zal }; }
  if (forma === "dzialalnosc") {
    const zus = P.zusPrzedsiebiorcy; const doch = Math.max(0, brutto - zus);
    const zdr = r2(Math.max(P.zdrowotnaMinimalna, doch * P.zdrowotnaLiniowy)); const zal = Math.round(doch * P.liniowy);
    return { zus, zdrowotna: zdr, zaliczka: zal, netto: r2(brutto - zus - zdr - zal) };
  }
  const zwolnionyZus = forma === "zlecenie" && uczy;
  const wLimicie = Math.max(0, Math.min(brutto, P.limit30 - rok.brutto));
  const zus = zwolnionyZus ? 0 : r2(wLimicie * (P.zusPrac.emerytalna + P.zusPrac.rentowa) + (forma === "etat" ? brutto * P.zusPrac.chorobowa : 0));
  const zdr = zwolnionyZus ? 0 : r2((brutto - zus) * P.zdrowotna);
  const kup = forma === "etat" ? P.kupEtat : (brutto - zus) * P.kupZlecenie;
  const podst = Math.max(0, Math.round(brutto - zus - kup));
  const mlody = z.wiek < P.wiekUlgi && rok.brutto + brutto <= P.ulgaMlodych;
  const stawka = rok.brutto + brutto > P.prog ? P.stawka2 : P.stawka1;
  const zal = mlody ? 0 : Math.max(0, Math.round(podst * stawka - P.kwotaZmniejszajaca / 12));
  return { zus, zdrowotna: zdr, zaliczka: zal, netto: r2(brutto - zus - zdr - zal) };
}

/** Podatek należny za rok (zeznanie): skala albo liniowy, ulga dla młodych, danina solidarnościowa. */
export function pitRoczny(r: RokPodatkowy, wiek: number): number {
  if (r.forma === "brak") return 0;
  if (r.forma === "dzialalnosc") { const d = Math.max(0, r.brutto - r.zus); return Math.round(d * P.liniowy + Math.max(0, d - P.progDaniny) * P.danina); }
  const zwol = wiek < P.wiekUlgi ? Math.min(r.brutto, P.ulgaMlodych) : 0;
  const kup = r.forma === "etat" ? P.kupEtat * 12 : (r.brutto - zwol - r.zus) * P.kupZlecenie;
  const doch = Math.max(0, r.brutto - zwol - r.zus - kup);
  const pod = doch <= P.prog ? doch * P.stawka1 - P.kwotaZmniejszajaca : P.prog * P.stawka1 - P.kwotaZmniejszajaca + (doch - P.prog) * P.stawka2;
  return Math.max(0, Math.round(pod + Math.max(0, doch - P.progDaniny) * P.danina));
}

/** Gracz wybiera formę rozliczenia kontraktu zawodowego (etat / działalność). */
export function ustawFormeRozliczenia(s: StanGry, zid: string, forma: FormaRozliczenia): string {
  const z = s.zawodnicy[zid]; const o = osobaB(s, zid);
  if (z.kontraktTyp !== "zawodowy" && forma !== formaDomyslna(s, z)) return "Ta forma wymaga kontraktu zawodowego.";
  stanP(s, z, o).forma = forma; return `Forma rozliczenia: ${NAZWA_FORMY[forma]}.`;
}
function stanP(s: StanGry, z: Zawodnik, o: OsobaB) {
  const d = dataB(s);
  return (o.podatki ??= { forma: formaDomyslna(s, z), klucz: `${s.sezon}|${s.kolejka}`, miesiac: `${d.getFullYear()}-${d.getMonth()}`, bruttoMies: 0, lata: [] });
}
function rokP(o: OsobaB, rok: number, forma: FormaRozliczenia): RokPodatkowy {
  const p = o.podatki!; let r = p.lata.find((x) => x.rok === rok);
  if (!r) { r = { rok, brutto: 0, zus: 0, zdrowotna: 0, zaliczki: 0, pitNalezny: 0, netto: 0, forma }; p.lata.unshift(r); if (p.lata.length > 12) p.lata.length = 12; }
  return r;
}

export function podatkiDnia(s: StanGry, z: Zawodnik, o: OsobaB): void {
  const p = stanP(s, z, o); const d = dataB(s);
  const f = formaDomyslna(s, z);
  if (!decydujeGracz(s, z.id) || p.forma === "brak" || (z.kontraktTyp !== "zawodowy" && p.forma !== f)) p.forma = f; // gracz wybiera tylko etat / działalność przy kontrakcie zawodowym
  // wynagrodzenie naliczane za każdą rozegraną kolejkę ligi (jak portfel 2.0.2)
  const kl = `${s.sezon}|${s.kolejka}`;
  if (p.klucz !== kl) { p.klucz = kl; if (!s.okres && z.klubId) p.bruttoMies += (z.pensja ?? 0) + (z.umowaZaMecz ? z.umowaZaMecz : 0); }
  const mies = `${d.getFullYear()}-${d.getMonth()}`;
  if (p.miesiac !== mies) {
    const [rokS, mS] = p.miesiac.split("-").map(Number);
    const r = rokP(o, rokS, p.forma);
    const brutto = Math.round(p.bruttoMies);
    if (brutto > 0) {
      const w = pasek(z, p.forma, brutto, r, student(z));
      r.brutto += brutto; r.zus = r2(r.zus + w.zus); r.zdrowotna = r2(r.zdrowotna + w.zdrowotna); r.zaliczki += w.zaliczka; r.netto = r2(r.netto + w.netto); r.forma = p.forma;
      p.ostatniMiesiac = { mies: `${MIES[mS]} ${rokS}`, brutto, zus: w.zus, zdrowotna: w.zdrowotna, zaliczka: w.zaliczka, netto: w.netto };
      potracZPortfela(s, z.id, brutto - w.netto); // portfel liczy brutto — potrącenia
      if (decydujeGracz(s, z.id) || brutto >= 3000) logB(s, o, 20, "🧾", tekstB(s, "podatki_mies", `pit|${z.id}|${p.miesiac}`, { mies: `${MIES[mS]} ${rokS}`, brutto: zl(brutto), zus: zl(Math.round(w.zus)), zdrowotna: zl(Math.round(w.zdrowotna)), pit: zl(w.zaliczka), netto: zl(Math.round(w.netto)) }));
    }
    p.miesiac = mies; p.bruttoMies = 0;
  }
  // zeznanie roczne: kwiecień (zwrot albo dopłata)
  if (d.getMonth() === 3 && d.getDate() >= 20) {
    const r = p.lata.find((x) => x.rok === d.getFullYear() - 1 && !x.rozliczony);
    if (r) {
      r.rozliczony = true; r.pitNalezny = pitRoczny(r, z.wiek - 1); r.wynik = r.zaliczki - r.pitNalezny;
      const pf = s.kontrakty?.portfele?.[z.id]; if (pf && r.wynik > 0) pf.saldo += r.wynik; else if (r.wynik < 0) potracZPortfela(s, z.id, -r.wynik); // 2.2.0: dopłata nigdy nie zrzuca portfela poniżej zera
      if (r.brutto > 0) logB(s, o, 20, r.wynik >= 0 ? "💸" : "📮", tekstB(s, "podatki_rok", `pitR|${z.id}|${r.rok}`, { rok: r.rok, wynik: r.wynik > 0 ? `zwrot nadpłaty ${zl(r.wynik)}` : r.wynik < 0 ? `dopłata ${zl(-r.wynik)}` : "zaliczki równe podatkowi — bez zwrotu i dopłaty" }), 2);
    }
  }
}
