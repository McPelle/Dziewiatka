// Agenci z licencją FIFA (audyt r9 #7) — realia regulaminu agentów piłkarskich PZPN (od 1.10.2023, zgodny z FFAR):
//  • pośredniczyć może tylko agent z licencją FIFA (egzamin, kursy doszkalające); korzystanie z nielicencjonowanego „menedżera”
//    to przewinienie dyscyplinarne klubu i zawodnika — w niższych ligach klub negocjuje wtedy bezpośrednio z zawodnikiem;
//  • limit wynagrodzenia od wynagrodzenia klienta: 5% (3% od nadwyżki ponad 800 000 zł rocznie) — strona zawodnika lub klubu pozyskującego;
//    podwójna reprezentacja (zawodnik + klub pozyskujący): 10% / 6%, klub płaci najwyżej połowę;
//    klub zwalniający: do 10% kwoty transferu; zakaz reprezentowania jednocześnie zawodnika i klubu zwalniającego;
//  • płaci klient — klub może zapłacić za zawodnika, gdy jego roczne wynagrodzenie nie przekracza 200 000 USD (ok. 800 000 zł, ten sam próg co nadwyżka);
//  • małoletni: brak wynagrodzenia agenta, chyba że podpisuje pierwszą umowę zawodową (kontakt dopiero od pół roku przed 15. urodzinami,
//    za pisemną zgodą opiekunów).
// Uwaga (P71 — LUKA prawna, MODEL): stosowanie limitów wynagrodzenia z FFAR 2023 zostało zawieszone (spory sądowe w UE —
// m.in. postępowania przed sądami niemieckimi i odesłanie do TSUE), a stan po rozstrzygnięciu jest niepewny; to, czy i jak
// krajowy regulamin agentów utrzymuje te progi w okresie zawieszenia, nie jest tu potwierdzone. MODEL gry: wariant ostrożny —
// kwoty zawsze w limitach powyżej, jednym kodem (rozliczenieAgenta) dla gracza (negocjacje, podpis, klauzula, przedłużenie,
// umowa wstępna) i klubów AI (transfery AI, umowy wstępne AI).
import type { Zawodnik } from "../types";

export const PROG_NADWYZKI = 800_000;     // zł rocznie — powyżej limit 3% (6% przy podwójnej reprezentacji)
export const PROG_ZAPLATY_KLUBU = PROG_NADWYZKI; // zł rocznie (200 000 USD w FFAR) — do tej kwoty klub może zapłacić agentowi za zawodnika
export const LIMIT_PODST = 5, LIMIT_NADW = 3, LIMIT_PODWOJNA = 10, LIMIT_PODWOJNA_NADW = 6, LIMIT_ZWALNIAJACY = 10;
export const KOLEJEK_W_ROKU = 30;

export interface RozliczenieAgenta {
  kwota: number;                // ile płaci klub pozyskujący (zł, za całą umowę)
  calosc: number;               // pełne wynagrodzenie agenta za umowę (strona zawodnika + klubu)
  model: "zaZawodnika" | "podwojna" | "brak";
  powod?: string;               // dlaczego nie ma prowizji (małoletni, brak licencji)
  stawka: number;               // efektywny % od rocznej pensji płacony przez klub
}

/** Limit wynagrodzenia agenta od rocznej pensji klienta (zł/rok) przy stawce profilu p (%), pojedyncza lub podwójna reprezentacja. */
export function limitRoczny(roczna: number, p: number, podwojna = false): number {
  const lp = podwojna ? LIMIT_PODWOJNA : LIMIT_PODST, ln = podwojna ? LIMIT_PODWOJNA_NADW : LIMIT_NADW;
  const pod = Math.min(roczna, PROG_NADWYZKI), nad = Math.max(0, roczna - PROG_NADWYZKI);
  return pod * Math.min(p, lp) / 100 + nad * Math.min(p, ln) / 100;
}

/** Czy za zawodnika wolno w ogóle zapłacić agentowi (małoletni — tylko przy pierwszej umowie zawodowej). */
export function prowizjaDozwolona(z?: Pick<Zawodnik, "wiek" | "kontraktTyp">, typUmowy?: string): { ok: boolean; powod?: string } {
  if (!z || z.wiek >= 18) return { ok: true };
  if ((typUmowy ?? z.kontraktTyp) === "zawodowy") return { ok: true };
  return { ok: false, powod: "zawodnik niepełnoletni bez umowy zawodowej — agentowi nie przysługuje wynagrodzenie" };
}

/** Rozliczenie agenta przy podpisaniu/przedłużeniu: klub płaci za zawodnika (≤ 800 tys. zł rocznie) albo połowę przy
 *  podwójnej reprezentacji — w obu wariantach w limitach 5%/3% (10%/6% łącznie). */
export function rozliczenieAgenta(p: number, pensjaKol: number, lata: number, z?: Pick<Zawodnik, "wiek" | "kontraktTyp">, typUmowy?: string): RozliczenieAgenta {
  const d = prowizjaDozwolona(z, typUmowy);
  if (!d.ok) return { kwota: 0, calosc: 0, model: "brak", powod: d.powod, stawka: 0 };
  const roczna = Math.max(0, pensjaKol) * KOLEJEK_W_ROKU, l = Math.max(1, lata);
  if (roczna <= PROG_ZAPLATY_KLUBU) {
    const k = limitRoczny(roczna, p) * l;
    return { kwota: Math.round(k / 10) * 10, calosc: Math.round(k / 10) * 10, model: "zaZawodnika", stawka: roczna ? (k / l) / roczna * 100 : 0 };
  }
  // powyżej 800 tys. zł klub nie może płacić za zawodnika — agent reprezentuje obie strony, klub pokrywa połowę
  const calosc = limitRoczny(roczna, p * 2, true) * l;
  const kwota = calosc / 2;
  return { kwota: Math.round(kwota / 10) * 10, calosc: Math.round(calosc / 10) * 10, model: "podwojna", stawka: (kwota / l) / roczna * 100 };
}

/** Prowizja klubu zwalniającego (osobne zlecenie agenta działającego dla klubu, nie zawodnika) — maks. 10% kwoty transferu. */
export function prowizjaZwalniajacego(kwota: number, p: number): number {
  return Math.round(kwota * Math.min(LIMIT_ZWALNIAJACY, Math.max(0, p)) / 100 / 100) * 100;
}

/** Krótki opis zasad dla UI (bez źródeł i numerów przepisów). */
export function opisRozliczenia(r: RozliczenieAgenta): string {
  if (r.model === "brak") return `bez prowizji — ${r.powod}`;
  if (r.model === "zaZawodnika") return `klub płaci agentowi w imieniu zawodnika (do 5% pensji, 3% od nadwyżki ponad 800 tys. zł rocznie)`;
  return `podwójna reprezentacja — agent działa też dla klubu, klub pokrywa połowę wynagrodzenia (łącznie do 10% pensji)`;
}
