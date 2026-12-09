// Cele zarządu (krótko- i długofalowe) dopasowane do AKTUALNEJ ligi, siły kadry, budżetu i ambicji klubu.
// Realia polskiej piłki: spadkowicz niemal zawsze ogłasza „natychmiastowy powrót” (Wisła Kraków 2022, Lechia 2023, Śląsk 2025),
// beniaminek walczy przede wszystkim o utrzymanie, potentaci Ekstraklasy — o europejskie puchary, kluby ze średniej półki —
// o górną połowę, a amatorzy o stabilizację. Cel długofalowy jest liczony od nowa po awansie, spadku, zmianie klubu
// i zwolnieniu (nowa praca = nowy klub = nowy cel), a wcześniej osiągnięty cel „górna połowa/puchary” podnosi poprzeczkę.
import { awansRezerwMozliwy } from "./rezerwyKlubu/matka";
import type { StanGry } from "./types";
import { CEL_PUCHARY, celSezonu, silaKlubu } from "./swiat";
import { nazwaLigiTekst } from "./nazwaLigiTekst";

export type CelDlugo = NonNullable<StanGry["celDlugo"]>;
/** start — nowa kariera / przejęcie klubu; awans / spadek — klub zmienił szczebel; kolejny — poprzedni cel osiągnięty. */
export type KontekstCelu = "start" | "awans" | "spadek" | "kolejny";

/** Ranga klubu w JEGO OBECNEJ lidze: 0 = najmocniejszy … 1 = najsłabszy. Siła kadry + renoma (jak cel sezonu) i budżet. */
export function rangaKlubuWLidze(s: StanGry, klubId: string): { sila: number; budzet: number; ranga: number } {
  const k = s.kluby[klubId];
  // kluby szczebla wg ich OBECNEGO poziomu (po awansach i spadkach, zanim liga dostanie nowy skład) — inaczej spadkowicz
  // nie byłby jeszcze na liście nowej ligi i dostawałby rangę „środek tabeli”
  const ids = k ? Object.values(s.kluby).filter((x) => x.poziom === k.poziom && !x.rezerwaDla && !x.pozaPiramida && !x.pozaLiga && !x.wycofany).map((x) => x.id) : [];
  if (!k || ids.length < 2 || !ids.includes(klubId)) return { sila: 0.5, budzet: 0.5, ranga: 0.5 };
  const n = ids.length - 1;
  const prestiz = (id: string) => silaKlubu(s, id) + (s.kluby[id]?.renoma ?? 0.3) * 15;
  const sila = ids.slice().sort((a, b) => prestiz(b) - prestiz(a)).indexOf(klubId) / n;
  const budzet = ids.slice().sort((a, b) => (s.kluby[b]?.kasa ?? 0) - (s.kluby[a]?.kasa ?? 0)).indexOf(klubId) / n;
  return { sila, budzet, ranga: sila * 0.75 + budzet * 0.25 };
}

/** Do którego sezonu (włącznie) liczony jest cel na `lata` sezonów. Ustalony po zakończeniu sezonu (przed zmianą numeru)
 *  albo w drugiej połowie sezonu — liczą się kolejne sezony; ustalony na starcie / w pierwszej połowie — bieżący też. */
function termin(s: StanGry, lata: number, poSezonie: boolean): number {
  const n = s.ligi[(s.kluby[s.mojKlub]?.poziom ?? 1) - 1]?.terminarz.length ?? 30;
  const liczyBiezacy = !poSezonie && !s.koniecSezonu && s.kolejka <= n / 2;
  return s.sezon + (liczyBiezacy ? lata - 1 : lata);
}

/** Wieloletni cel zarządu dla klubu w jego obecnej lidze. `podnies` — poprzedni cel tego typu osiągnięty: poprzeczka wyżej. */
export function wyznaczCelDlugo(s: StanGry, klubId: string, kontekst: KontekstCelu, poSezonie: boolean, podnies = false): CelDlugo | undefined {
  const k = s.kluby[klubId]; if (!k) return undefined;
  const p = k.poziom;
  // cel zarządu = mowa potoczna: zwykła nazwa szczebla („awans do IV ligi”), nie oficjalna ze sponsorem (engine/nazwaLigiTekst)
  const liga = nazwaLigiTekst(s.ligi[p - 1]?.nazwa ?? "ligi", "cel", "D", p);
  const wyzejN = s.ligi[p - 2]?.nazwa, wyzej = wyzejN ? nazwaLigiTekst(wyzejN, "cel", "D", p - 1) : undefined;
  const najnizsza = p >= s.ligi.length;
  const { sila, ranga } = rangaKlubuWLidze(s, klubId);
  const ren = k.renoma ?? 0.3;
  const cel = (typ: CelDlugo["typ"], opis: string, lata: number): CelDlugo => ({ opis, typ, doSezonu: termin(s, lata, poSezonie), startPoziom: p });

  if (k.rezerwaDla && s.kluby[k.rezerwaDla] && !awansRezerwMozliwy(s, k)) // rezerwy bez prawa awansu: cel sekcji — rozwój młodych, bez spadku
    return cel("stabilizacja", `rezerwy klubu: ogrywać młodzieżowców, przygotowywać ich do pierwszego zespołu i utrzymać ${liga} — awans do ligi pierwszej drużyny jest niemożliwy`, 3);
  if (kontekst === "spadek" && wyzejN) {
    // Po spadku zarząd i kibice żądają powrotu — od razu, gdy kadra i marka na to pozwalają; słabszy spadkowicz dostaje 2 sezony.
    if (ranga <= 0.4 || sila <= 0.25 || ren >= 0.45) return cel("awans", `natychmiastowy powrót do ${wyzej} — awans w najbliższym sezonie`, 1);
    return cel("awans", `powrót do ${wyzej} w ciągu 2 sezonów`, 2);
  }
  if (p === 1) {
    // Ekstraklasa: potentat — puchary; średniak — górna połowa; beniaminek / najsłabsi — utrzymanie i stabilizacja.
    const potentat = (ranga <= 0.25 && ren >= 0.55) || (podnies && ranga <= 0.45);
    if (potentat) return cel("puchary", "miejsce w czołowej czwórce Ekstraklasy (europejskie puchary) w ciągu 2 sezonów", 2);
    if (kontekst === "awans" || ranga > 0.6) return cel("stabilizacja", "utrzymanie Ekstraklasy i stabilizacja przez 3 sezony", 3);
    return cel("gornapolowa", "miejsce w górnej połowie Ekstraklasy w ciągu 3 sezonów", 3);
  }
  if (kontekst === "awans") {
    // Beniaminek: zwykle utrzymanie; mocny i ambitny (kadra + marka) może iść za ciosem.
    if ((ranga <= 0.25 && ren >= 0.45) || (podnies && ranga <= 0.35)) return cel("awans", `pójść za ciosem — kolejny awans (do ${wyzej}) w ciągu 3 sezonów`, 3);
    return cel("stabilizacja", `utrzymanie ${liga} jako beniaminek i stabilizacja przez 3 sezony`, 3);
  }
  if (najnizsza) return cel("awans", `awans z najniższej klasy w ciągu ${ranga <= 0.3 ? 2 : 3} sezonów i budowa klubu`, ranga <= 0.3 ? 2 : 3);
  const ambitny = ranga <= 0.3 || (ren >= 0.5 && ranga <= 0.6) || (podnies && ranga <= 0.5);
  if (ambitny) { const lata = ranga <= 0.15 || ren >= 0.6 ? 2 : 3; return cel("awans", `awans do ${wyzej} w ciągu ${lata} sezonów`, lata); }
  if (ranga <= 0.6) return cel("gornapolowa", `miejsce w górnej połowie ${liga} w ciągu 2 sezonów`, 2);
  return cel("stabilizacja", "stabilizacja — żadnego spadku przez 3 sezony i budowa klubu", 3);
}

/** Termin celu po polsku jak w całej grze: sezon 2027 = „2027/28” (audyt r8: „do sezonu 2027” bywał czytany jako rok). */
export function sezonCelu(rok: number): string {
  return `${rok}/${String((rok + 1) % 100).padStart(2, "0")}`;
}

/** Czy cel jest osiągnięty po sezonie rozegranym na szczeblu `grany` (miejsce `miejsce` z `n`), gdy klub gra teraz na `teraz`. */
export function celDlugoOsiagniety(cd: CelDlugo, grany: number, teraz: number, miejsce: number, n: number): boolean {
  if (cd.typ === "awans") return teraz < cd.startPoziom;
  if (cd.typ === "puchary") return teraz < cd.startPoziom || (grany === 1 && grany === cd.startPoziom && miejsce <= 4);
  if (cd.typ === "gornapolowa") return teraz < cd.startPoziom || (grany === cd.startPoziom && miejsce <= Math.ceil(n / 2));
  return teraz <= cd.startPoziom; // stabilizacja: brak spadku poniżej poziomu startowego
}

/** Cel długofalowy nie pasuje do ligi, w której klub gra (stare zapisy: spadek z celem „górna połowa Ekstraklasy”). */
export function celDlugoNieaktualny(s: StanGry): boolean {
  const cd = s.celDlugo, k = s.kluby[s.mojKlub];
  if (!cd || !k) return false;
  return cd.startPoziom !== k.poziom;
}

/** Cel sezonu zgodny z celem długofalowym: „natychmiastowy powrót” / awans z terminem na ten sezon = cel sezonu „Awans”. */
export function celSezonuZgodny(s: StanGry, cel: string): string {
  const cd = s.celDlugo, k = s.kluby[s.mojKlub];
  if (cd && k && k.poziom > 1 && cd.typ === "awans" && cd.startPoziom === k.poziom && cd.doSezonu <= s.sezon && awansRezerwMozliwy(s, k)) return "Awans"; // rezerwy bez prawa awansu — nie
  return cel;
}

/** Stare zapisy: cel długofalowy z innego szczebla (np. „górna połowa Ekstraklasy” po spadku) — liczony od nowa;
 *  cel sezonu niemożliwy na tym szczeblu (awans w Ekstraklasie, puchary poza nią) — też; w najniższej klasie (bez spadku)
 *  „Utrzymanie” → cel sportowy („Miejsce w pierwszej ósemce”). */
export function poprawCelDlugo(s: StanGry): boolean {
  const k = s.kluby[s.mojKlub];
  if (s.zwolniony || !k) return false;
  let zmiana = false;
  if (celDlugoNieaktualny(s)) {
    const c = wyznaczCelDlugo(s, s.mojKlub, k.poziom > s.celDlugo!.startPoziom ? "spadek" : "awans", false);
    if (c) { s.celDlugo = c; zmiana = true; }
  }
  if (zmiana || (k.poziom === 1 && s.cel === "Awans") || (k.poziom > 1 && s.cel === CEL_PUCHARY) || (k.poziom >= s.ligi.length && s.cel === "Utrzymanie" && !s.celPodniesiony)) { s.cel = celSezonuZgodny(s, celSezonu(s, s.mojKlub)); zmiana = true; }
  return zmiana;
}
