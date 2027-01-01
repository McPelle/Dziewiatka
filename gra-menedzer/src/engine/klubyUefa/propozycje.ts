// Propozycje z zagranicy DLA KLUBU GRACZA (Ekstraklasa, I liga): klub z LM/LE/LK (słabszy, z mniejszej ligi albo zaplecza
// czołówki) proponuje odejście prawdziwego zawodnika swojej kadry — za odstępne albo po rozwiązaniu kontraktu za
// porozumieniem stron (częste u rezerwowych). Decyzja w zakładce Transfery (ui/klubyUefa/PropozycjeZagr.tsx).
// Zawodnik powstaje od razu (z DNA), ale trafia do s.zawodnicy dopiero po podpisaniu — odrzucona propozycja nie zostawia śladu.
// Przepisy: okno transferowe szczebla (generatorRynku/okna), limit kadry i lista A szczebla (kadryLimity), odstępne płaci klub gracza;
// zawodnik spoza UE potrzebuje zezwolenia na pracę — w grze bez dodatkowej procedury (jak u pozostałych cudzoziemców).
import { kontraktTyp, koniecUmowy, dlugoscKontraktu, nadajNumerNowemu, nowyZawodnik, pensjaDla, przejscieDoKlubu, wartosc, zakresUmiej } from "../swiat";
import { oknoOtwarte, wiadomosc } from "../sezon";
import { zapiszTransfer } from "../rejestrTransferow";
import { generujAtrybuty, overall } from "../atrybuty";
import { zl } from "../losuj";
import { stanRynku, wiesc } from "../generatorRynku/stan";
import { daneRynkuUefaGotowe, etykietaUefa, kandydatUefa, nadajTozsamoscUefa, opisZawodnikaUefa, oznaczOdejscieUefa, stanKlubowUefa, wczytajDaneRynkuUefa, type PropozycjaZagr } from "./rynek";
import { blokadaZgloszenia, wolneMiejsca } from "../kadryLimity/zgloszenie";
import type { Rng } from "../generatorWydarzen/los";
import type { StanGry } from "../types";

const POZ_MIN = { BR: 2, OBR: 6, POM: 6, NAP: 3 } as const;

/** Codzienny krok (generatorRynku → zagranicaDnia, gdy okno szczebla gracza otwarte): wygasanie i nowe propozycje. */
export function propozycjeZagrDnia(s: StanGry, r: Rng, oknoGracza: boolean): void {
  const st = stanKlubowUefa(s); const dzis = s.licznikDni ?? 0;
  st.prop = st.prop.filter((p) => p.doDnia >= dzis);
  const moj = s.kluby[s.mojKlub];
  if (!moj || moj.poziom > 2 || !oknoGracza || wolneMiejsca(s, moj) <= 0) return; // audyt r7: pełna kadra — agenci nie dzwonią
  if (!daneRynkuUefaGotowe()) { void wczytajDaneRynkuUefa(); return; }
  if (st.prop.length >= 2 || !r.szansa(moj.poziom === 1 ? 0.035 : 0.02)) return;
  // pozycja: ta, na której kadra gracza jest najcieńsza (agent zna potrzeby klubu), inaczej dowolna
  const kadra = moj.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean);
  const braki = (Object.keys(POZ_MIN) as (keyof typeof POZ_MIN)[]).filter((p) => kadra.filter((z) => z.poz === p).length < POZ_MIN[p] + 1);
  const c = kandydatUefa(s, moj.poziom, braki.length ? r.wybierz(braki) : undefined, r);
  if (!c || st.prop.some((p) => p.osoba === c.osoba)) return;
  const z = nowyZawodnik(s, moj.poziom, c.w[4]);
  delete s.zawodnicy[z.id]; // do świata gry trafi dopiero po podpisaniu (przyjmijPropozycjeZagr)
  nadajTozsamoscUefa(s, z, c);
  // siła: MODEL — górna połowa szczebla (to zawodnik z ligi europejskiej, ale rezerwowy w swoim klubie)
  const [a, b] = zakresUmiej(moj.poziom);
  const L = a + (b - a) * (0.45 + r.f() * 0.45) - (c.wiek >= 30 ? 2 : 0);
  z.atrybuty = generujAtrybuty(z.poz, L, z.wiek); z.umiej = overall(z.poz, z.atrybuty); z.potencjal = Math.max(z.umiej, Math.min(93, z.umiej + (c.wiek <= 23 ? 4 + r.int(0, 6) : c.wiek <= 26 ? r.int(0, 4) : 0)));
  const rozwiazanie = r.szansa(0.35);
  const kw = rozwiazanie ? 0 : Math.max(10_000, Math.round(wartosc(z) * (0.35 + r.f() * 0.4) / 10_000) * 10_000);
  const pensja = Math.round(pensjaDla(z.umiej, moj.poziom, s) * (1.05 + r.f() * 0.25));
  const p: PropozycjaZagr = { id: `pz${dzis}-${st.prop.length}-${z.id}`, klubId: c.klubId, klub: c.klub, kraj: c.kraj, z, osoba: c.osoba, kw, pensja, doDnia: dzis + 7, ...(c.wypDo ? { wypDo: c.wypDo } : {}) };
  st.prop.push(p);
  wiesc(s, "g", `🌍 Propozycja z zagranicy: ${opisZawodnikaUefa(z)}${c.wypDo ? `, teraz wypożyczony do: ${c.wypDo}` : ""} — ${kw ? `klub ${c.klub} (${c.kraj}) odda go za ${zl(kw)}` : `klub ${c.klub} (${c.kraj}) rozwiąże z nim kontrakt za porozumieniem stron`}. Oczekiwana pensja ${zl(pensja)}. Decyzja w zakładce Transfery (7 dni).`, true);
}

/** Podpisanie zawodnika z propozycji (null = sukces, inaczej komunikat dla gracza). */
export function przyjmijPropozycjeZagr(s: StanGry, id: string): string | null {
  const st = stanKlubowUefa(s); const i = st.prop.findIndex((p) => p.id === id);
  if (i < 0) return "Propozycja wygasła.";
  const p = st.prop[i]; const moj = s.kluby[s.mojKlub];
  if (!oknoOtwarte(s)) return "Okno transferowe jest zamknięte.";
  { const bl = blokadaZgloszenia(s, moj.id, p.z); if (bl) return bl; } // audyt r7: limit kadry i lista A szczebla (dotąd na sztywno 26 — mniej niż limit Ekstraklasy, bez listy A)
  if (p.kw > moj.kasa) return `Za mało pieniędzy — odstępne ${zl(p.kw)}, w kasie ${zl(moj.kasa)}.`;
  const z = p.z;
  s.zawodnicy[z.id] = z; z.klubId = moj.id; moj.zawodnicy.push(z.id);
  z.pensja = p.pensja; z.kontraktTyp = kontraktTyp(moj.poziom); z.kontraktDo = koniecUmowy(s, dlugoscKontraktu(moj.poziom, false, z.wiek), z.wiek);
  moj.kasa -= p.kw;
  przejscieDoKlubu(s, z, moj.nazwa);
  zapiszTransfer(s, z, etykietaUefa(p), moj.nazwa, p.kw > 0 ? "kupno" : "wolny", p.kw || undefined);
  nadajNumerNowemu(s, moj, z);
  stanRynku(s).zagr.push({ z: z.id, n: `${z.imie} ${z.nazwisko}`, od: etykietaUefa(p), do: moj.nazwa, kraj: p.kraj, s: s.sezon, kw: p.kw, t: "przyjazd" });
  oznaczOdejscieUefa(s, p.osoba);
  st.prop.splice(i, 1);
  wiadomosc(s, `✍️ ${opisZawodnikaUefa(z)} podpisał kontrakt do ${z.kontraktDo}${p.kw ? ` — odstępne dla klubu ${p.klub}: ${zl(p.kw)}` : ` — przychodzi po rozwiązaniu umowy z klubem ${p.klub}`}.`);
  return null;
}

/** Odrzucenie propozycji (bez skutków). */
export function odrzucPropozycjeZagr(s: StanGry, id: string): string {
  const st = stanKlubowUefa(s); const p = st.prop.find((x) => x.id === id);
  st.prop = st.prop.filter((x) => x.id !== id);
  return p ? `Odrzucono: ${p.klub} — ${p.z.imie} ${p.z.nazwisko}.` : "Propozycja wygasła.";
}
