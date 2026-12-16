// Koniec kariery (2.0.5) — ścieżki po karierze: katalog, warunki (kursy trenerskie PZPN, licencja agenta FIFA, kurs
// sędziowski), wybór ścieżki dla zawodników świata (AI) i wejście byłego zawodnika do sztabu klubu (generatorSztabu —
// ta sama osoba: imię, nazwisko, DNA, wiek). Używane w obu trybach: sezon.ts (emerytury świata, kadra menedżera)
// i karieraZawodnika (postać gracza).
import type { Klub, StanGry, Zawodnik } from "../types";
import type { RolaPersonelu } from "../generatorSztabu/typy";
import { kontekstKlubu, nowyCzlonek } from "../generatorSztabu/osoby";
import { limitRoli } from "../generatorSztabu/etaty";
import { stanPersonelu, synchronizuj } from "../generatorSztabu/stan";
import { rzut } from "./decyzja";
import { KURSY_TRENERA, NAZWA_LIC, ODSTEP_KURSOW, RANGA_LIC, STAZ_B, STAZ_BA, type KodLicencji } from "./zasady";
import type { SciezkaPoKarierze, Uprawnienie } from "./typy";

export const SCIEZKI: Record<SciezkaPoKarierze, { nazwa: string; ikona: string; opis: string }> = {
  trener: { nazwa: "Trener", ikona: "📋", opis: "Kursy PZPN (UEFA C → B → A → Pro), potem praca w klubie — ta sama osoba przechodzi do kariery menedżera." },
  dyrektor: { nazwa: "Dyrektor sportowy", ikona: "🗂", opis: "Transfery, kontrakty i strategia klubu; z czasem certyfikat zarządzania w piłce." },
  skaut: { nazwa: "Skaut", ikona: "🔭", opis: "Obserwacje meczów i raporty o zawodnikach — od orlików po ligi centralne." },
  ekspertTV: { nazwa: "Ekspert telewizyjny", ikona: "🎙", opis: "Studio i komentarz meczów w stacji sportowej albo lokalnym radiu." },
  agent: { nazwa: "Agent piłkarski", ikona: "💼", opis: "Egzamin FIFA na licencję agenta, potem reprezentowanie zawodników." },
  dzialacz: { nazwa: "Działacz / prezes klubu", ikona: "🏛", opis: "Zarząd klubu: boiska, sponsorzy, autokary — a może kiedyś fotel prezesa." },
  sedzia: { nazwa: "Sędzia", ikona: "🟨", opis: "Kurs sędziowski kolegium ZPN, start od klasy B i awanse po ocenach." },
  rekreacja: { nazwa: "Oldboje, futsal, plażówka", ikona: "🏖", opis: "Piłka dla przyjemności: oldboje, halówka, piłka plażowa." },
  wyjscie: { nazwa: "Wyjście z piłki", ikona: "🚪", opis: "Praca poza piłką, rodzina, piłka tylko z trybun." },
};
export const KOLEJNOSC_SCIEZEK: SciezkaPoKarierze[] = ["trener", "dyrektor", "skaut", "ekspertTV", "agent", "dzialacz", "sedzia", "rekreacja", "wyjscie"];

/** Staż zawodniczy: liczba sezonów na szczeblu ≤ 2 (Ekstraklasa/I liga) i ≤ 4 (do III ligi). `poziomy` — zapisane szczeble
 *  sezonów (kariera zawodnika); bez nich — szczebel klubu z historii kariery wg obecnej ligi klubu (przybliżenie). */
export function stazZawodniczy(s: StanGry, z: Zawodnik, poziomy?: Record<number, number>): { centralny: number; doIII: number } {
  const lata = new Map<number, number>();
  if (poziomy) for (const [sez, p] of Object.entries(poziomy)) lata.set(Number(sez), p);
  const poNazwie = new Map(Object.values(s.kluby).map((k) => [k.nazwa, k.poziom]));
  for (const w of z.kariera ?? []) {
    if ((w.mecze ?? 0) <= 0 && w.do != null) continue;
    const p = poNazwie.get(w.klub) ?? 9;
    for (let sez = w.od; sez <= (w.do ?? s.sezon); sez++) if (!lata.has(sez)) lata.set(sez, p);
  }
  let centralny = 0, doIII = 0;
  for (const p of lata.values()) { if (p <= STAZ_BA.poziomMaks) centralny++; if (p <= STAZ_B.poziomMaks) doIII++; }
  return { centralny, doIII };
}

/** Najwyższa posiadana licencja trenerska. */
export function licencjaTrenera(u: Uprawnienie[]): { kod: KodLicencji; od: number } | null {
  let best: { kod: KodLicencji; od: number } | null = null;
  for (const x of u) if (x.kod.startsWith("lic-")) { const k = x.kod.slice(4) as KodLicencji; if (k in RANGA_LIC && (!best || RANGA_LIC[k] > RANGA_LIC[best.kod])) best = { kod: k, od: x.od }; }
  return best;
}

/** Następny kurs trenerski dostępny w sezonie `sezon` (null — brak: Pro zdobyta albo trzeba odczekać rok po dyplomie). */
export function nastepnyKurs(u: Uprawnienie[], staz: { centralny: number; doIII: number }, sezon: number): { kod: keyof typeof KURSY_TRENERA; czekajDo?: number; powod: string } | null {
  const l = licencjaTrenera(u);
  if (!l) {
    if (staz.centralny >= STAZ_BA.lat) return { kod: "BA", powod: `${staz.centralny} sezonów w Ekstraklasie/I lidze — kurs B+A dla byłych zawodników` };
    if (staz.doIII >= STAZ_B.lat) return { kod: "B", powod: `${staz.doIII} sezonów na poziomie III ligi lub wyżej — start od razu od UEFA B` };
    return { kod: "C", powod: "pierwszy kurs: warunki formalne, kolejność zgłoszeń" };
  }
  if (l.kod === "PRO") return null;
  const nast = ({ C: "B", B: "A", A: "PRO" } as const)[l.kod];
  const od = l.od + ODSTEP_KURSOW;
  return od > sezon ? { kod: nast, czekajDo: od, powod: `dyplom ${NAZWA_LIC[l.kod]} co najmniej rok przed kursem` } : { kod: nast, powod: `posiadasz ${NAZWA_LIC[l.kod]} od ${l.od} r.` };
}

/** Wybór ścieżki zawodnika świata po zakończeniu kariery (deterministyczny: osoba + sezon). Ta sama funkcja daje
 *  postaci gracza listę propozycji (wagi = jak bardzo ścieżka pasuje). */
export function wagiSciezek(z: Zawodnik, poziomMax: number, zasluzony: boolean): Record<SciezkaPoKarierze, number> {
  const prz = (z.atrybuty as { prz?: number } | undefined)?.prz ?? 10;
  const zaw = poziomMax <= 2, polzaw = poziomMax <= 4;
  return {
    trener: 0.14 + prz / 200 + (zasluzony ? 0.08 : 0) + (polzaw ? 0.04 : 0),
    dyrektor: zaw ? 0.06 : polzaw ? 0.03 : 0.01,
    skaut: 0.06 + (polzaw ? 0.03 : 0),
    ekspertTV: zaw ? 0.07 : polzaw ? 0.02 : 0.005,
    agent: zaw ? 0.04 : 0.01,
    dzialacz: zaw ? 0.02 : 0.07,
    sedzia: 0.02,
    rekreacja: 0.22,
    wyjscie: 0.34,
  };
}
export function sciezkaAI(z: Zawodnik, poziomMax: number, zasluzony: boolean, sezon: number): SciezkaPoKarierze {
  const w = wagiSciezek(z, poziomMax, zasluzony);
  const suma = KOLEJNOSC_SCIEZEK.reduce((a, k) => a + w[k], 0);
  let x = rzut(`sciezka|${z.id}|${z.dna ?? 0}|${sezon}`) * suma;
  for (const k of KOLEJNOSC_SCIEZEK) { x -= w[k]; if (x <= 0) return k; }
  return "wyjscie";
}

/** Rola w sztabie dla byłego zawodnika na danej ścieżce (null — ścieżka bez etatu w klubie). */
export function rolaWSztabie(sciezka: SciezkaPoKarierze, z: Pick<Zawodnik, "poz">): RolaPersonelu | null {
  if (sciezka === "trener") return z.poz === "BR" ? "bramkarzyAkademii" : "trenerRozwoju";
  if (sciezka === "skaut") return "skaut";
  if (sciezka === "dyrektor") return "dyrektorSportowy";
  return null;
}

/** Były zawodnik wchodzi do sztabu klubu gracza (ten sam personel co u menedżera: generatorSztabu). Ta sama osoba: imię,
 *  nazwisko, DNA, wiek; bez licencji na start (kw 0–1), umowa wg szczebla. Zwraca opis albo null (brak etatu / personelu). */
export function wejdzDoSztabu(s: StanGry, z: Zawodnik, rola: RolaPersonelu, k: Klub, o: { mecze?: number; od?: number; legenda?: boolean } = {}): string | null {
  if (k.id !== s.mojKlub) return null; // personel prowadzony jest dla klubu gracza (menedżer: jego klub; zawodnik: jego klub)
  let st; try { st = stanPersonelu(s); } catch { return null; } // ten sam personel co u menedżera (tworzony leniwie)
  const id = `ps:byly:${z.id}`;
  if (st.osoby.some((c) => c.id === id)) return null;
  if (st.osoby.filter((c) => c.rola === rola).length >= limitRoli(k.poziom, rola)) return null;
  const c = nowyCzlonek(s, kontekstKlubu(k), rola, `byly:${z.id}`, { jakosc: 2, kwMax: 1, kwMin: 0, od: s.sezon, zrodlo: "rynek" });
  c.id = id; c.imie = z.imie; c.nazwisko = z.nazwisko; c.wiek = z.wiek; c.plec = "M";
  if (z.dna != null) c.dna = z.dna;
  delete c.kraj; delete c.polski; if (z.kraj) c.kraj = z.kraj;
  c.byly = { klub: k.nazwa, pozycja: z.poz, od: o.od ?? s.sezon, do: s.sezon, mecze: o.mecze ?? 0, ...(o.legenda ? { legenda: true } : {}) };
  c.smaczki = [{ kod: "bylyZawodnik", opis: `Jeszcze niedawno grał w ${k.nazwa} — szatnia mówi do niego po imieniu.` }, ...c.smaczki.filter((x) => x.kod !== "kapitan")];
  c.zadowolenie = Math.max(c.zadowolenie, 75); c.relacjaTrener = Math.max(c.relacjaTrener, 60);
  st.osoby.push(c);
  try { synchronizuj(s); } catch { /* synchronizacja przy następnym dniu */ }
  return c.id;
}
