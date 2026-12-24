// Wycofanie drużyny z rozgrywek: kara finansowa i degradacja wg szczebla (#25 audytu propozycji 9.12).
//
// Źródła (tylko w kodzie, odczyt 9.12.2026; regulaminy pobrane do $S/regpdf):
// • PZPN, uchwała VI/78 (Regulamin 1., 2. i 3. Ligi) art. 12: wycofanie / skreślenie — kara 1. Liga 8 000 zł,
//   2. i 3. Liga 5 000 zł; niestawienie się na mecz: 100 000 / 30 000 / 10 000 zł; degradacja o dwie klasy.
//   Ekstraklasa — tekstu nie odczytano: wariant ostrożny (jak 1. Liga, 8 000 zł, dwie klasy).
// • Regulaminy ZPN (MZPN Kraków, Podlaski, Lubuski, Pomorski): drużyna wycofana w trakcie sezonu (albo skreślona po
//   trzech niestawiennictwach z własnej winy) zostaje przesunięta o DWIE klasy niżej; Warmińsko-Mazurski ZPN — dwie klasy
//   dla IV ligi i klasy okręgowej, JEDNA dla klasy A; rozegrane < 50% meczów — wyniki anulowane, ≥ 50% — walkowery,
//   drużyna klasyfikowana na ostatnim miejscu; wycofanie po ogłoszeniu terminarza/grup traktuje się jak wycofanie.
// • Śląski ZPN — taryfikator: „wycofanie drużyny z rozgrywek w trakcie sezonu: 1 500 do 2 500 zł” (POTWIERDZONE).
//   Pozostałe ZPN — kary wg własnych taryfikatorów, NIEPOTWIERDZONE → wariant ostrożny: IV liga 2 500, V liga/okręgówka
//   2 000, klasa A 1 500, klasy B i C 1 000 zł.
// • MZPN §6 ust. 9–10 i uchwała PZPN I/10 z 28.01.2018: amatorzy wycofanej drużyny stają się automatycznie wolnymi
//   zawodnikami i mogą zmienić klub także poza okresem transferowym; wypożyczeni wracają do klubu macierzystego.
import type { StanGry } from "../types";
import { stanPK, stanPKJesli, h01, type Degradacja } from "./stan";
import { szczebelPoziomu, type Szczebel } from "../obsadaSedziowska";
import { zpnSciezki } from "../zpn";
import { dodajWiadomosc } from "../skrzynka";
import { imieINazwisko } from "../odmiana";
import { AWANSE_SPOZA_STREFY, wyczyscAwanseSpozaStrefy } from "../generatorAwansowSpadkow/awanseSpozaStrefy";

const KARA: Record<Szczebel, number> = {
  ekstraklasa: 8000, "1liga": 8000, "2liga": 5000, "3liga": 5000,
  "4liga": 2500, "5liga": 2000, okregowa: 2000, A: 1500, B: 1000, C: 1000,
};
/** Kara i liczba klas degradacji za wycofanie na danym poziomie. */
export function skutkiWycofania(s: StanGry, poziom: number, klubId: string): { kara: number; oIle: number; opis: string } {
  const sz = szczebelPoziomu(s, poziom);
  const zpn = zpnSciezki(s.sciezka);
  let kara = KARA[sz];
  if (poziom >= 5 && zpn.kod === "SLA") kara = Math.round((1500 + h01(`wyc|${klubId}|${s.sezon}`) * 1000) / 100) * 100;
  const oIle = zpn.kod === "WM" && sz === "A" ? 1 : 2;
  const ostatnia = poziom + oIle > s.ligi.length;
  const opis = ostatnia
    ? "drużyna zostanie przesunięta do najniższej klasy"
    : `drużyna zostanie przesunięta o ${oIle === 2 ? "dwie klasy" : "jedną klasę"} niżej`;
  return { kara, oIle, opis };
}

/** Rejestr degradacji (wykonywanej przy układaniu lig nowego sezonu). */
export function zarejestrujDegradacje(s: StanGry, klubId: string, poziom: number, powod: string, oIle?: number): Degradacja {
  const st = stanPK(s);
  const ist = st.degradacje.find((d) => d.klubId === klubId && d.sezon === s.sezon);
  if (ist) return ist;
  const d: Degradacja = { klubId, sezon: s.sezon, poziom, oIle: oIle ?? skutkiWycofania(s, poziom, klubId).oIle, powod };
  st.degradacje.push(d);
  return d;
}

/** Zawodnicy wycofanej drużyny: amatorzy — wolni (zmiana klubu także poza oknem), wypożyczeni — do klubów macierzystych. */
export function zwolnijPoWycofaniu(s: StanGry, klubId: string): string[] {
  const k = s.kluby[klubId]; if (!k) return [];
  const out: string[] = [];
  const amatorzy = k.poziom >= 5 || k.zawodnicy.every((id) => s.zawodnicy[id]?.kontraktTyp === "amator");
  // klub zostaje w strukturach (gra niżej w nowym sezonie) — odchodzi część amatorów (MODEL: do 40%, kadra min. 16)
  let doZwolnienia = Math.min(Math.ceil(k.zawodnicy.length * 0.4), Math.max(0, k.zawodnicy.length - 16));
  for (const id of [...k.zawodnicy]) {
    const z = s.zawodnicy[id]; if (!z) continue;
    if (z.macierzysty && s.kluby[z.macierzysty]) {
      const m = s.kluby[z.macierzysty];
      k.zawodnicy = k.zawodnicy.filter((x) => x !== id);
      if (!m.zawodnicy.includes(id)) m.zawodnicy.push(id);
      z.klubId = m.id; z.macierzysty = undefined; z.wypozyczenieDo = undefined; z.wykup = undefined;
      if (z.pensjaPelna) { z.pensja = z.pensjaPelna; z.pensjaPelna = undefined; }
      z.doplataMacierzystego = undefined;
      out.push(`${imieINazwisko(z)} wraca do ${m.nazwa}`);
      continue;
    }
    if (klubId === s.mojKlub) continue; // Twoich zawodników nie zwalniamy automatycznie (decyzja o nich — w Kadrze)
    // [rozgrywki] 2.1.22: klub zostaje w strukturach — ostatni bramkarz nie odchodzi (przegląd pól: Widok Lublin bez bramkarza)
    const ostatniBR = z.poz === "BR" && k.zawodnicy.filter((x) => s.zawodnicy[x]?.poz === "BR").length <= 1;
    if (amatorzy && !ostatniBR && z.kontraktTyp === "amator" && doZwolnienia > 0 && h01(`wolny|${id}|${s.sezon}`) < 0.6) {
      doZwolnienia--;
      k.zawodnicy = k.zawodnicy.filter((x) => x !== id);
      z.klubId = null; if (!s.wolni.includes(id)) s.wolni.push(id);
      (z as { wolnyPoWycofaniu?: number }).wolnyPoWycofaniu = s.sezon;
      out.push(imieINazwisko(z));
    }
  }
  return out;
}

/** Czy zawodnik może zmienić klub poza oknem (wolny po wycofaniu drużyny w tym sezonie). */
export const wolnyPozaOknem = (s: StanGry, zId: string): boolean =>
  (s.zawodnicy[zId] as { wolnyPoWycofaniu?: number } | undefined)?.wolnyPoWycofaniu === s.sezon;

/** Hak przy układaniu lig nowego sezonu (sezon.ts, przed terminarzami): wykonanie degradacji.
 *  `nowe[i]` — kluby poziomu i+1 w nowym sezonie, `tabele[i]` — kolejność tabeli minionego sezonu. */
export function wykonajDegradacje(s: StanGry, nowe: string[][], tabele: string[][]): string[] {
  const st = stanPKJesli(s); if (!st?.degradacje.length) return [];
  const out: string[] = [];
  for (const d of st.degradacje) {
    if (d.wykonana) continue;
    d.wykonana = true;
    const k = s.kluby[d.klubId]; if (!k) continue;
    const i = nowe.findIndex((l) => l.includes(d.klubId)); if (i < 0) continue;
    const cel = Math.min(nowe.length - 1, d.poziom - 1 + d.oIle);
    if (cel <= i) continue; // już spadł wystarczająco nisko (albo najniższa klasa)
    // łańcuch: klub schodzi na `cel`, z każdej ligi pośredniej najlepszy niezaawansowany klub idzie piętro wyżej
    nowe[i] = nowe[i].filter((x) => x !== d.klubId);
    for (let j = i + 1; j <= cel; j++) {
      const kand = (tabele[j] ?? []).find((x) => nowe[j].includes(x) && x !== s.mojKlub && !s.kluby[x]?.rezerwaDla)
        ?? nowe[j].find((x) => x !== s.mojKlub && !s.kluby[x]?.rezerwaDla);
      if (!kand) continue;
      nowe[j] = nowe[j].filter((x) => x !== kand); nowe[j - 1].push(kand);
      if (s.kluby[kand]) s.kluby[kand].poziom = j;
      // [rozgrywki] rejestr awansów spoza strefy (kontrola testów): awans z łańcucha uzupełnień po degradacji
      if (AWANSE_SPOZA_STREFY.sezon !== s.sezon) wyczyscAwanseSpozaStrefy(s.sezon);
      AWANSE_SPOZA_STREFY.wpisy.push({ sezon: s.sezon, i: j - 1, liga: s.ligi[j]?.nazwa ?? "", ligaWyzej: s.ligi[j - 1]?.nazwa ?? "", id: kand, nazwa: s.kluby[kand]?.nazwa ?? kand,
        miejsce: (tabele[j] ?? []).indexOf(kand) + 1, druzyn: (tabele[j] ?? []).length, strefa: 0, powod: "degradacja", pominieteRezerwy: [], wyjasnienie: "silnik" });
      if (d.klubId === s.mojKlub || nowe[j - 1].includes(s.mojKlub)) out.push(`📈 ${s.kluby[kand]?.nazwa ?? kand} uzupełnia ${s.ligi[j - 1]?.nazwa ?? "wyższą ligę"} po degradacji ${k.nazwa}.`);
    }
    nowe[cel].push(d.klubId); k.poziom = cel + 1;
    const txt = `📉 Degradacja ${k.nazwa} (${d.powod}): od nowego sezonu ${s.ligi[cel]?.nazwa ?? `poziom ${cel + 1}`}.`;
    if (d.klubId === s.mojKlub || nowe[i].includes(s.mojKlub) || nowe[cel].includes(s.mojKlub)) out.push(txt);
  }
  st.degradacje = st.degradacje.filter((d) => !d.wykonana || s.sezon - d.sezon < 3);
  return out;
}

/** Ostrzeżenie dla gracza przed decyzją (UI wycofania). */
export function ostrzezenieWycofania(s: StanGry): string {
  const k = s.kluby[s.mojKlub]; if (!k) return "";
  const sk = skutkiWycofania(s, k.poziom, k.id);
  return `Kara ${sk.kara.toLocaleString("pl")} zł, ${sk.opis}. Amatorzy mogą odejść jako wolni zawodnicy, wypożyczeni wrócą do swoich klubów.`;
}

/** Komunikat o niestawiennictwie (kara za mecz nierozegrany z własnej winy, szczebel centralny). */
export function karaNiestawiennictwa(poziom: number): number {
  return poziom === 2 ? 100000 : poziom === 3 ? 30000 : poziom === 4 ? 10000 : 0;
}

export function powiadomOWycofaniu(s: StanGry, klubId: string, wolni: string[]): void {
  if (!wolni.length) return;
  const k = s.kluby[klubId];
  if (klubId === s.mojKlub) return;
  const m = s.kluby[s.mojKlub];
  if (m && k && Math.abs(m.poziom - k.poziom) <= 2)
    dodajWiadomosc(s, `🆓 Po wycofaniu ${k.nazwa} na rynku pojawili się wolni zawodnicy (${wolni.slice(0, 4).join(", ")}${wolni.length > 4 ? ` i ${wolni.length - 4} innych` : ""}) — można ich pozyskać także poza oknem.`);
}
