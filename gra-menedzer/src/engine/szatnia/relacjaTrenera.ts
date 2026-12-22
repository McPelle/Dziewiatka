// P110 (2.1.18): relacja z trenerem zmienia rolę i minuty — wspólne dla kariery zawodnika (trener AI klubu) i kariery
// menedżera z asystentem AUTO (ten sam automat składu). Elementy, które już były: prośby i rozmowy (szatnia/prosby.ts:
// minuty, pozycja, rola, ton), obietnica minut dotrzymywana przed kolejką (szatnia/ustalenia.ts) i rozliczana
// (rozmowy.ts: dotrzymana +6 zaufania, złamana −15), hierarchia pozycji (szatnia/decyzja.ts). Tu dochodzi:
//  • przy wyrównanej rywalizacji (różnica oceny na mecz ≤ MARGINES) trener stawia na zawodnika, któremu bardziej ufa
//    (różnica zaufania ≥ PROG_ZAUFANIA) — najwyżej jedna zamiana na grupę pozycji w kolejce; obiecane minuty mają pierwszeństwo;
//  • rywalizacja o pozycję: kto jest przed/za zawodnikiem, ile brakuje w ocenie na mecz, jak stoi zaufanie.
// MODEL GRY (brak przepisu — decyzje składu to sprawa trenera): progi w README szatni, sekcja P110.
import type { StanGry, Zawodnik } from "../types";
import { ocenaNaMecz } from "../mecz";
import { imieINazwisko } from "../odmiana";
import { hierarchiaPozycji } from "./decyzja";

export const MARGINES_OCENY = 0.03;   // 3% oceny na mecz — „wyrównana rywalizacja”
export const PROG_ZAUFANIA = 20;      // punkty zaufania (0–100), od których trener widzi różnicę
export const zaufanieDoTrenera = (z: Zawodnik) => z.relacja ?? 60;

export function opisZaufania(v: number): string {
  return v >= 80 ? "bardzo dobra" : v >= 60 ? "dobra" : v >= 40 ? "chłodna" : v >= 25 ? "napięta" : "w ruinie";
}

const dostepny = (s: StanGry, z: Zawodnik) => z.kontuzja <= 0 && z.zawieszenie <= 0 && !s.niedostepni[z.id];

/** Przed kolejką (automat składu): wyrównana rywalizacja → zaufanie rozstrzyga. Zwraca wpisy dla raportu. */
export function korektaZaufania(s: StanGry): string[] {
  const k = s.kluby[s.mojKlub]; if (!k || !s.taktyka.auto) return [];
  const out: string[] = []; const zmienione = new Set<string>();
  const lawka = (s.taktyka.lawka ??= []);
  for (const id of [...s.taktyka.sklad]) {
    const x = s.zawodnicy[id]; if (!x || zmienione.has(x.poz) || x.obietnica) continue;
    const ox = ocenaNaMecz(x);
    const kand = lawka.map((y) => s.zawodnicy[y]).filter((y): y is Zawodnik => !!y && y.poz === x.poz && dostepny(s, y))
      .filter((y) => ocenaNaMecz(y) >= ox * (1 - MARGINES_OCENY) && zaufanieDoTrenera(y) - zaufanieDoTrenera(x) >= PROG_ZAUFANIA)
      .sort((a, b) => zaufanieDoTrenera(b) - zaufanieDoTrenera(a) || ocenaNaMecz(b) - ocenaNaMecz(a) || a.id.localeCompare(b.id))[0];
    if (!kand) continue;
    s.taktyka.sklad = s.taktyka.sklad.map((q) => (q === x.id ? kand.id : q)); s.taktyka.reczneSloty = false;
    s.taktyka.lawka = lawka.map((q) => (q === kand.id ? x.id : q));
    zmienione.add(x.poz);
    out.push(`Wyrównana rywalizacja: ${imieINazwisko(kand)} w pierwszym składzie zamiast ${imieINazwisko(x)} — trener stawia na zawodnika, któremu bardziej ufa.`);
  }
  return out;
}

export interface RywalPozycji { id: string; nazwa: string; miejsce: number; roznicaOceny: number; zaufanie: number; ja: boolean }
/** Rywalizacja o pozycję: grupa pozycji wg hierarchii (ocena na mecz) + zaufanie; roznicaOceny w % względem zawodnika. */
export function rywalizacjaOPozycje(s: StanGry, zid: string, ty = s.karieraZawodnika?.zawodnikId === zid): { lista: RywalPozycji[]; miejsce: number; doPrzodu: string | null; zaufanie: number; opis: string; ty: boolean } {
  const z = s.zawodnicy[zid];
  const h = hierarchiaPozycji(s, z); const oz = ocenaNaMecz(z) || 1;
  const lista = h.map((x, i) => ({ id: x.id, nazwa: imieINazwisko(x), miejsce: i + 1, roznicaOceny: Math.round(((ocenaNaMecz(x) - oz) / oz) * 1000) / 10, zaufanie: Math.round(zaufanieDoTrenera(x)), ja: x.id === zid }));
  const miejsce = Math.max(1, lista.findIndex((x) => x.ja) + 1);
  const przed = miejsce > 1 ? lista[miejsce - 2] : null;
  const zf = zaufanieDoTrenera(z);
  let doPrzodu: string | null = null;
  if (przed) {
    const blisko = przed.roznicaOceny <= MARGINES_OCENY * 100;
    doPrzodu = blisko
      ? (zf - przed.zaufanie >= PROG_ZAUFANIA ? `${ty ? `Z ${przed.nazwa} jesteście` : `Z ${przed.nazwa} — `} na równi — przy takiej relacji trener może postawić na ${ty ? "Ciebie" : imieINazwisko(z)}.` : `${ty ? `Z ${przed.nazwa} jesteście` : `Z ${przed.nazwa} — `} na równi — rozstrzygnie forma albo relacja z trenerem (potrzeba o ${PROG_ZAUFANIA - Math.round(zf - przed.zaufanie)} pkt więcej niż u rywala).`)
      : `Do ${przed.nazwa} brakuje ${ty ? "Ci " : ""}ok. ${przed.roznicaOceny.toFixed(1).replace(".", ",")}% oceny na mecz (umiejętności, forma, kondycja).`;
  }
  return { lista, miejsce, doPrzodu, zaufanie: Math.round(zf), opis: opisZaufania(zf), ty };
}
