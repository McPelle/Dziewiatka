// Szatnia (2.0.1) — relacje między zawodnikami drużyny. Relacja pary (−100…100) = baza deterministyczna (charaktery z DNA,
// wspólny język i kraj, wiek, wychowankowie, staż, rywalizacja o miejsce na tej samej pozycji) + przesunięcie zapisane
// w StanGry.szatnia.relacje (wspólne zwycięstwa, rywalizacja o skład, gesty, głosowania). Ten sam moduł w obu trybach.
import type { StanGry, Zawodnik } from "../types";
import { scenkaGestu } from "../generatorRozmow/szatnia";
import { haszDna } from "../dna";
import { stazWKlubie } from "../kapitanowie";
import { charakterZawodnika } from "../tozsamosc/rdzen"; // 2.1.10: charakter — chemia w szatni
import { imieINazwisko, narzOsoby, zZe } from "../odmiana";
import { dzienGry, kadraKlubu, kluczPary, los, ogranicz, stanSzatni } from "./stan";

const obcy = (z: Zawodnik) => !!z.kraj && z.kraj !== "Polska";
const jezyk = (z: Zawodnik) => (obcy(z) ? (z.polski ?? 30) : 100);

/** Relacja bazowa pary (bez historii) i jej główny powód. */
export function relacjaBazowa(s: StanGry, a: Zawodnik, b: Zawodnik): { w: number; powod: string } {
  let w = (haszDna(kluczPary(a.id, b.id)) % 41) - 20; // „chemia” charakterów
  let powod = w >= 10 ? "dobrze się rozumieją" : w <= -10 ? "inne charaktery" : "zwykła koleżeńska relacja";
  const kand: [number, string][] = [];
  if (obcy(a) && obcy(b) && a.kraj === b.kraj) kand.push([18, `rodacy (${a.kraj})`]);
  else if (Math.min(jezyk(a), jezyk(b)) < 40) kand.push([-8, "bariera językowa"]);
  if (Math.abs(a.wiek - b.wiek) <= 2) kand.push([6, "rówieśnicy"]);
  else if (Math.abs(a.wiek - b.wiek) >= 12) kand.push([-3, "różnica pokoleń"]);
  const kl = a.klubId ? s.kluby[a.klubId]?.nazwa : undefined;
  if (kl && a.wychowanek === kl && b.wychowanek === kl) kand.push([8, "razem przeszli przez akademię"]);
  if (stazWKlubie(s, a) >= 2 && stazWKlubie(s, b) >= 2) kand.push([5, "kilka sezonów razem w szatni"]);
  if (a.poz === b.poz && a.poz !== "BR" && Math.abs(a.umiej - b.umiej) <= 4) kand.push([-7, "rywalizacja o miejsce w składzie"]);
  if (a.poz === "BR" && b.poz === "BR") kand.push([-4, "rywalizacja o bramkę"]);
  if (a.cechy?.includes("lider") || b.cechy?.includes("lider")) kand.push([4, "lider dba o atmosferę"]);
  if (a.cechy?.includes("nerwowy") && b.cechy?.includes("nerwowy")) kand.push([-6, "dwa wybuchowe charaktery"]);
  { const ca = charakterZawodnika(a), cb = charakterZawodnika(b);
    if (ca === "lider" || cb === "lider") kand.push([3, "lider trzyma szatnię razem"]);
    if (ca === "porywczy" && cb === "porywczy") kand.push([-5, "dwa gorące temperamenty"]);
    else if ((ca === "showman" && cb === "cichy") || (ca === "cichy" && cb === "showman")) kand.push([-3, "showman i cichy profesjonalista — inne światy"]);
    else if (ca === "cichy" && cb === "cichy") kand.push([3, "dwóch cichych pracusiów"]); }
  for (const [d] of kand) w += d;
  const gl = kand.sort((x, y) => Math.abs(y[0]) - Math.abs(x[0]))[0];
  if (gl && Math.abs(gl[0]) >= 5) powod = gl[1];
  return { w, powod };
}

/** Relacja pary (−100…100). */
export function relacja(s: StanGry, aId: string, bId: string): number {
  const a = s.zawodnicy[aId], b = s.zawodnicy[bId];
  if (!a || !b || aId === bId) return 0;
  return ogranicz(relacjaBazowa(s, a, b).w + (s.szatnia?.relacje[kluczPary(aId, bId)] ?? 0), -100, 100);
}
export const nazwaRelacji = (w: number) => (w >= 45 ? "przyjaźń" : w >= 15 ? "dobry kolega" : w > -15 ? "poprawne stosunki" : w > -40 ? "chłodno" : "konflikt");

/** Zmiana relacji pary (zapis przesunięcia, ograniczonego do ±60). */
export function zmienRelacje(s: StanGry, aId: string, bId: string, d: number) {
  if (aId === bId || !d) return;
  const st = stanSzatni(s); const k = kluczPary(aId, bId);
  st.relacje[k] = ogranicz(Math.round(((st.relacje[k] ?? 0) + d) * 10) / 10, -60, 60);
}

export interface RelacjeZawodnika {
  akceptacja: number; // średnia relacja z kadrą, przeskalowana 0–100
  opis: string;
  przyjaciele: { id: string; nazwisko: string; w: number; opis: string; powod: string }[];
  napiecia: { id: string; nazwisko: string; w: number; opis: string; powod: string }[];
}

/** Relacje zawodnika z kolegami z drużyny (selektor). */
export function relacjeZawodnika(s: StanGry, zid: string): RelacjeZawodnika {
  const z = s.zawodnicy[zid];
  const lista = kadraKlubu(s, z?.klubId ?? s.mojKlub).filter((x) => x.id !== zid).map((x) => {
    const w = relacja(s, zid, x.id);
    return { id: x.id, nazwisko: imieINazwisko(x), w, opis: nazwaRelacji(w), powod: relacjaBazowa(s, z, x).powod };
  }).sort((a, b) => b.w - a.w || a.id.localeCompare(b.id));
  const sr = lista.length ? lista.reduce((a, x) => a + x.w, 0) / lista.length : 0;
  const akceptacja = Math.round(ogranicz(50 + sr * 1.2));
  return {
    akceptacja,
    opis: akceptacja >= 70 ? "dusza towarzystwa — szatnia go lubi" : akceptacja >= 55 ? "dobrze przyjęty w szatni" : akceptacja >= 42 ? "neutralnie — jeszcze się wpisuje w grupę" : "na uboczu grupy",
    przyjaciele: lista.filter((x) => x.w >= 15).slice(0, 4),
    napiecia: lista.filter((x) => x.w <= -15).reverse().slice(0, 3),
  };
}

/** Po kolejce (klub prowadzony w grze): wspólny wynik zbliża, rywalizacja o miejsce (XI kosztem kolegi) oddala. Deterministyczne. */
export function relacjePoKolejce(s: StanGry, wynik: "W" | "R" | "P" | null) {
  const kadra = kadraKlubu(s, s.mojKlub); const xi = new Set(s.taktyka.sklad);
  if (!kadra.length) return;
  const r = los("relacje", s.mojKlub, dzienGry(s));
  for (let i = 0; i < kadra.length; i++) for (let j = i + 1; j < kadra.length; j++) {
    const a = kadra[i], b = kadra[j];
    let d = 0;
    if (wynik === "W" && (xi.has(a.id) || xi.has(b.id))) d += 0.6;
    if (wynik === "P" && xi.has(a.id) && xi.has(b.id)) d -= 0.2;
    if (a.poz === b.poz && xi.has(a.id) !== xi.has(b.id) && Math.abs(a.umiej - b.umiej) <= 4) d -= 0.5; // jeden gra, drugi siedzi
    if (d) zmienRelacje(s, a.id, b.id, d * (0.7 + r() * 0.6));
  }
}

export type RodzajGestu = "rozmowa" | "trening" | "wyjscie";
export const GESTY: Record<RodzajGestu, { nazwa: string; opis: string; baza: number }> = {
  rozmowa: { nazwa: "Rozmowa po treningu", opis: "krótka rozmowa, wsparcie po słabszym dniu", baza: 4 },
  trening: { nazwa: "Dodatkowe zajęcia we dwóch", opis: "wspólne strzały albo dośrodkowania po treningu", baza: 6 },
  wyjscie: { nazwa: "Wspólne wyjście", opis: "kolacja albo kawa z kolegą z drużyny", baza: 8 },
};

/** Akcja: gest wobec kolegi z drużyny (raz w tygodniu na zawodnika). Zwraca opis albo błąd. */
export function gestWobecKolegi(s: StanGry, zid: string, kolegaId: string, rodzaj: RodzajGestu): { ok: boolean; tekst: string } {
  const z = s.zawodnicy[zid], k = s.zawodnicy[kolegaId];
  if (!z || !k || z.klubId !== k.klubId || zid === kolegaId) return { ok: false, tekst: "To nie jest kolega z tej samej drużyny." };
  const st = stanSzatni(s); const dz = dzienGry(s);
  if (st.gesty[zid] != null && dz - st.gesty[zid] < 7) return { ok: false, tekst: "W tym tygodniu już zrobiłeś coś dla atmosfery — następny gest za kilka dni." };
  st.gesty[zid] = dz;
  const g = GESTY[rodzaj]; const w0 = relacja(s, zid, kolegaId);
  const r = los("gest", zid, kolegaId, dz)();
  const chlod = w0 <= -40 ? 0.4 : w0 <= -15 ? 0.7 : 1;
  const d = Math.round(g.baza * chlod * (0.6 + r * 0.8));
  zmienRelacje(s, zid, kolegaId, d);
  z.morale = ogranicz(z.morale + (rodzaj === "wyjscie" ? 2 : 1));
  if (rodzaj === "trening") z.kondycja = Math.max(20, z.kondycja - 2);
  const w1 = relacja(s, zid, kolegaId);
  const bilans = `${g.nazwa} ${zZe(narzOsoby(k))}: relacja ${w0 > 0 ? "+" : ""}${Math.round(w0)} → ${w1 > 0 ? "+" : ""}${Math.round(w1)} (${nazwaRelacji(w1)}).`;
  let scenka = ""; try { scenka = scenkaGestu(s, zid, kolegaId, rodzaj); } catch { /* sam bilans */ }
  return { ok: true, tekst: scenka ? `${scenka}\n${bilans}` : bilans };
}

/** Sprzątanie przy zmianie klubu prowadzonego w grze: zostają tylko pary z obecnej kadry. */
export function przytnijRelacje(s: StanGry) {
  const st = s.szatnia; if (!st) return;
  const kadra = new Set(s.kluby[s.mojKlub]?.zawodnicy ?? []);
  for (const k of Object.keys(st.relacje)) { const [a, b] = k.split("|"); if (!kadra.has(a) || !kadra.has(b)) delete st.relacje[k]; }
}
