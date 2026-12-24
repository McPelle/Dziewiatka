// Życie klubu poza boiskiem:
//  • #75 sezonowe wydarzenia: opłatek klubowy przed przerwą zimową, plebiscyt lokalnej gazety na najlepszego sportowca
//    regionu (styczeń), gala podsumowania sezonu w wojewódzkim ZPN (koniec sezonu);
//  • #51 dni klubu organizowane przez Ciebie: festyn, dzień otwarty, turniej dla dzieci — koszt, przychód, zaufanie kibiców.
import { polowaLigi } from "./kalendarz";
import type { StanGry, Zawodnik } from "./types";
import { dopKlubu, narzKlubu, zKlubem, imieINazwisko } from "./odmiana";
import { mediaRegionu } from "./region";
import { dataGry } from "./extranet";
import { plebiscytPilkiNoznej } from "./nagrody";

const zl = (n: number) => `${Math.round(n).toLocaleString("pl-PL")} zł`;
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const kibice = (s: StanGry, d: number) => { s.zaufanieKibicow = Math.max(0, Math.min(100, (s.zaufanieKibicow ?? 60) + d)); };
const kadra = (s: StanGry) => s.kluby[s.mojKlub].zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean) as Zawodnik[];
const gwiazda = (s: StanGry) => [...kadra(s)].sort((a, b) => (b.gole * 3 + b.asysty * 2 + b.umiej / 5) - (a.gole * 3 + a.asysty * 2 + a.umiej / 5))[0];

/** Co kolejkę (r = numer rozgrywanej kolejki od 0, n = liczba kolejek). Zwraca komunikaty. */
export function wydarzeniaSezonowe(s: StanGry, r: number, n: number): string[] {
  const out: string[] = []; const pol = polowaLigi(s, undefined, n);
  if (r === pol - 1 && !zrobione(s, "oplatek")) { // ostatnia kolejka jesieni: w grudniu — opłatek od razu; w listopadzie (ligi regionalne) — kolacja na zakończenie rundy, opłatek w połowie grudnia (dzienWydarzenKlubu)
    let dz: Date | null = null; try { dz = dataGry(s); } catch { /* */ }
    if (dz && dz.getMonth() !== 11) { out.push(zakonczenieRundy(s)); return out; }
    out.push(oplatek(s));
  }
  if (r === pol + 1 && !zrobione(s, "plebiscyt")) { const t = plebiscytLokalny(s); if (t) out.push(t); } // rezerwa, gdy przerwa zimowa ominęła styczeń
  // (dawna losowa „gala ZPN” usunięta — realne gale i plebiscyty z danymi i źródłami: engine/nagrody.ts, data/nagrodyZpn.ts)
  return out;
}

// łowca B3: zdarzenia „grudniowe” i „styczniowe” wg daty kalendarza gry, a nie numeru kolejki (w klasach A–C i okręgówce
// runda jesienna kończy się w listopadzie). Pamięć: jedno zdarzenie danego rodzaju na sezon.
const pamiecZd = (s: StanGry) => ((s as unknown as { zdarzeniaSezonu?: Record<string, number> }).zdarzeniaSezonu ??= {});
const zrobione = (s: StanGry, co: string) => pamiecZd(s)[co] === s.sezon;
function zakonczenieRundy(s: StanGry): string {
  const k = s.kluby[s.mojKlub];
  return pick([
    `🍖 Zakończenie rundy jesiennej: drużyna, sztab i ${k.poziom >= 7 ? "działacze" : "zarząd"} przy wspólnej kolacji${k.poziom >= 7 ? " w klubowej świetlicy" : ""}. Prezes dziękuje za rundę, opłatek klubowy w połowie grudnia.`,
    `🍽 Kolacja na zakończenie rundy: podsumowanie jesieni, podziękowania dla kibiców i sponsorów${k.poziom >= 6 ? " z gminy" : ""}. Do opłatka zostało kilka tygodni.`,
    `🥘 Ostatni mecz jesieni za nami — wspólne wyjście drużyny po meczu. Plan na przerwę: urlop, a w grudniu klubowy opłatek.`,
  ]);
}
function oplatek(s: StanGry): string {
  const k = s.kluby[s.mojKlub]; pamiecZd(s).oplatek = s.sezon;
  const koszt = k.poziom <= 2 ? 25000 : k.poziom <= 4 ? 6000 : 1200; k.kasa -= koszt;
  for (const z of kadra(s)) z.morale = Math.min(100, z.morale + 4);
  return `🎄 Opłatek klubowy: zawodnicy, sztab, zarząd i ${k.poziom >= 6 ? "działacze z gminy" : "sponsorzy"} przy wigilijnym stole${k.poziom >= 7 ? " w remizie" : ""}. Życzenia, kolędy, prezes dziękuje za rundę. Koszt ${zl(koszt)}, morale szatni w górę.`;
}
function plebiscytLokalny(s: StanGry): string | null {
  const k = s.kluby[s.mojKlub]; pamiecZd(s).plebiscyt = s.sezon;
  const g = gwiazda(s); if (!g) return null;
  const miejsce = Math.max(1, Math.round(1 + Math.random() * 8 - (g.gole + g.asysty) / 6 - (k.poziom <= 3 ? 2 : 0)));
  if (miejsce <= 3) { g.morale = Math.min(100, g.morale + 8); kibice(s, 2); }
  return `📰 Plebiscyt „${mediaRegionu(s).gazeta}” na Najpopularniejszego Sportowca Regionu: ${imieINazwisko(g)} ${zKlubem(k.nazwa)} na ${miejsce}. miejscu${miejsce === 1 ? " — WYGRYWA! Statuetka trafia do klubowej gabloty" : miejsce <= 3 ? " — na podium!" : ""}.`;
}
/** Hak dzienny (dzien.ts): opłatek w połowie grudnia (przerwa zimowa), plebiscyty w drugiej połowie stycznia. */
export function dzienWydarzenKlubu(s: StanGry, d: Date): string[] {
  const out: string[] = []; if (!s.kluby[s.mojKlub] || s.koniecSezonu) return out;
  const m = d.getMonth(), dz = d.getDate();
  if (m === 11 && dz >= 12 && dz <= 23 && !zrobione(s, "oplatek") && s.kolejka >= 1) out.push(oplatek(s));
  if (m === 0 && dz >= 12 && !zrobione(s, "plebiscyt")) { const t = plebiscytLokalny(s); if (t) out.push(t); }
  if (m === 0 && dz >= 15) plebiscytPilkiNoznej(s); // plebiscyt „Piłki Nożnej” za rok kalendarzowy — gala w styczniu (raz na rok: s.plebiscytRok)
  return out;
}

export type DzienKlubu = "festyn" | "otwarty" | "turniej";
export const DNI_KLUBU: Record<DzienKlubu, { nazwa: string; ikona: string; opis: string }> = {
  festyn: { nazwa: "Festyn rodzinny", ikona: "🎪", opis: "Grill, dmuchańce, mecz oldbojów, loteria fantowa. Koszt organizacji, przychód z gastronomii i loterii." },
  otwarty: { nazwa: "Dzień otwarty", ikona: "🚪", opis: "Zwiedzanie szatni i stadionu, autografy, trening otwarty. Tani, buduje więź z kibicami, sprzedaje karnety." },
  turniej: { nazwa: "Turniej dla dzieci", ikona: "🧒", opis: "Turniej orlików z okolicznych szkół o puchar klubu. Rodzice na trybunach, przyszli wychowankowie." },
};
const ileRazy = (s: StanGry) => ((s as unknown as { dniKlubu?: Record<string, number> }).dniKlubu ??= {});

/** Czy można zorganizować dzień klubu (raz na rundę: jesień / wiosna). */
export function moznaDzienKlubu(s: StanGry, n: number): boolean {
  const runda = `${s.sezon}-${s.kolejka < polowaLigi(s, undefined, n) ? "J" : "W"}`; return !ileRazy(s)[runda];
}
export function organizujDzienKlubu(s: StanGry, typ: DzienKlubu, n: number): string {
  if (!moznaDzienKlubu(s, n)) return "W tej rundzie klub już zorganizował dzień klubu.";
  const k = s.kluby[s.mojKlub]; const skala = k.poziom <= 2 ? 8 : k.poziom <= 4 ? 3 : k.poziom <= 6 ? 1.2 : 0.6;
  const pogoda = Math.random(); const ludzie = Math.round((k.pojemnosc ?? 500) * (0.15 + Math.random() * 0.35) * (pogoda < 0.2 ? 0.5 : 1) * ((s.zaufanieKibicow ?? 60) / 60));
  const koszt = Math.round((typ === "festyn" ? 1800 : typ === "otwarty" ? 500 : 1100) * skala / 100) * 100;
  const przychod = Math.round(ludzie * (typ === "festyn" ? 28 : typ === "otwarty" ? 6 : 12) / 100) * 100;
  k.kasa += przychod - koszt; kibice(s, typ === "otwarty" ? 4 : 3);
  ileRazy(s)[`${s.sezon}-${s.kolejka < polowaLigi(s, undefined, n) ? "J" : "W"}`] = 1;
  const extra = typ === "turniej" && Math.random() < 0.35 ? " Trener akademii wypatrzył dwóch zdolnych chłopaków — zaproszeni na testy do juniorów." : typ === "festyn" && Math.random() < 0.3 ? " Mecz oldbojów skończył się remisem i dogrywką przy grillu." : "";
  return `${DNI_KLUBU[typ].ikona} ${DNI_KLUBU[typ].nazwa}: przyszło ok. ${ludzie.toLocaleString("pl-PL")} osób${pogoda < 0.2 ? " (deszcz przerzedził frekwencję)" : ""}. Koszt ${zl(koszt)}, przychód ${zl(przychod)} — bilans ${zl(przychod - koszt)}. Zaufanie kibiców w górę.${extra}`;
}
