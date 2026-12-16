// Koniec kariery (2.0.5) — płynne przejście: były zawodnik (postać kariery zawodnika) zostaje trenerem i gra dalej
// w karierze menedżera W TYM SAMYM ŚWIECIE. Ta sama osoba: imię i nazwisko, data urodzenia, DNA (twarz, starzenie),
// wygląd z edytora, wzrost, historia (s.poKarierze, dziennik). Klub obejmuje się wspólnym `sezon.ts: rozpocznijKariere`
// (jak każda zmiana klubu menedżera); licencja z kursów PZPN = s.trenerLicencja (dalsze kursy — wspólny moduł licencje.ts).
import type { StanGry } from "../types";
import { rozpocznijKariere } from "../sezon";
import { uwolnijTrenera } from "../../data/trenerzy";
import { wymaganaLicencja } from "../licencje";
import { ustawWygladOsoby } from "../wygladOsoby";
import { odm } from "../losuj";
import { licencjaTrenera } from "./sciezki";
import { RANGA_LIC, type KodLicencji } from "./zasady";

/** Czy postać gracza może objąć klub `klubId` (licencja ≥ wymaganej przez ligę). Zwraca powód odmowy albo null. */
export function mozeObjac(s: StanGry, klubId: string): string | null {
  const pk = s.poKarierze; if (!pk) return "To nie jest zakończona kariera zawodnika.";
  if (!s.karieraZawodnika?.koniec) return "Najpierw zakończ karierę zawodnika.";
  if (pk.przejscie) return "Kariera trenera już trwa.";
  const k = s.kluby[klubId]; if (!k) return "Nie ma takiego klubu.";
  const lic = licencjaTrenera(pk.uprawnienia);
  if (!lic) return "Brak licencji trenerskiej — najpierw kurs UEFA C.";
  const wym = wymaganaLicencja(k.poziom, s.ligi[k.poziom - 1]?.nazwa, s.sciezka) as KodLicencji;
  if (RANGA_LIC[wym] > RANGA_LIC[lic.kod]) return `Ta liga wymaga licencji ${wym === "PRO" ? "UEFA Pro" : `UEFA ${wym}`}.`;
  if (s.koniecSezonu) return "Przełom sezonu — klub obejmiesz po rozpoczęciu nowego sezonu.";
  return null;
}

/** Przejście z kariery zawodnika do kariery menedżera (mutuje i zwraca ten sam stan; rzuca przy błędzie). */
export function przejdzDoKarieryMenedzera(s: StanGry, klubId: string): StanGry {
  const blad = mozeObjac(s, klubId); if (blad) throw new Error(blad);
  const pk = s.poKarierze!; const z = pk.zawodnik; const kz = s.karieraZawodnika!;
  const lic = licencjaTrenera(pk.uprawnienia)!;
  // zawodnik schodzi ze świata zawodników (kopia zostaje w s.poKarierze — wygląd, DNA, statystyki)
  for (const k of Object.values(s.kluby)) { if (k.zawodnicy.includes(z.id)) k.zawodnicy = k.zawodnicy.filter((x) => x !== z.id); if (k.juniorzy?.includes(z.id)) k.juniorzy = k.juniorzy.filter((x) => x !== z.id); }
  s.wolni = s.wolni.filter((x) => x !== z.id);
  delete s.zawodnicy[kz.zawodnikId];
  delete s.karieraZawodnika;
  // trener AI klubu ustępuje miejsca (trafia na rynek trenerów — jak przy zatrudnieniu trenera w karierze menedżera)
  const k = s.kluby[klubId];
  uwolnijTrenera(s, k);
  k.trenerImie = undefined; k.trenerNazwisko = undefined; k.trenerDna = undefined; delete (k as { trenerId?: string }).trenerId; delete k.trenerKraj; delete k.trenerPolski;
  // ta sama osoba jako trener gracza
  s.trener = `${z.imie} ${z.nazwisko}`;
  s.trenerSeed = z.imie + z.nazwisko;
  if (z.dna != null) s.trenerDna = z.dna;
  if (z.dataUr) s.trenerDataUr = z.dataUr;
  if (z.wzrost) s.trenerWzrost = z.wzrost;
  const waga = z.waga ?? z.wagaMeczowa; if (waga) s.trenerWaga = Math.round(waga + 3);
  if (z.kraj) s.trenerNarodowosc = z.kraj; else delete s.trenerNarodowosc;
  if (z.pochodzenie) s.trenerMiasto = z.pochodzenie;
  if (z.wyglad && z.dna != null) ustawWygladOsoby(z.dna, z.wyglad);
  const p = pk.podsumowanie;
  s.trenerBylyPilkarz = `${p.najwyzszaLiga}, ${p.poz} — ${odm(p.mecze, "mecz", "mecze", "meczów")}, ${odm(p.gole, "gol", "gole", "goli")} (${p.kluby.map((x) => x.klub).join(", ")})`;
  s.trenerLicencja = lic.kod; s.trenerLicencjaOd = lic.od; s.kursLicencji = undefined;
  // kariera trenera od zera (w karierze zawodnika te pola opisywały trenera AI klubu zawodnika)
  s.trenerKariera = []; s.historia = []; s.trofeaTrenera = []; s.trenerAgent = undefined; s.trenerKontraktDo = undefined; s.trenerPensja = undefined;
  s.zwolniony = false; s.propozycjaTrenera = undefined; s.trenerStres = 0;
  rozpocznijKariere(s, klubId);
  s.taktyka.auto = false;
  pk.przejscie = { sezon: s.sezon, klubId, klub: k.nazwa, licencja: lic.kod };
  pk.praca = { rola: "trener", klub: k.nazwa, od: s.sezon, opis: `trener ${k.nazwa}` };
  const otw = pk.historiaSciezek.find((h) => h.do == null);
  if (!otw || otw.sciezka !== "trener") { if (otw) otw.do = s.sezon; pk.historiaSciezek.push({ sciezka: "trener", od: s.sezon, do: null, opis: `trener ${k.nazwa}` }); }
  pk.sciezka = "trener";
  pk.os.push({ sezon: s.sezon, ikona: "📋", tekst: `Pierwsza praca trenera: ${k.nazwa} (${s.ligi[k.poziom - 1]?.nazwa ?? "liga"}).`, rodzaj: "praca" });
  s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: `📋 ${s.trener} obejmuje ${k.nazwa}. Kiedyś ${p.poz.toLowerCase()} — ${odm(p.mecze, "mecz", "mecze", "meczów")} w karierze — dziś na ławce trenera.` });
  return s;
}
