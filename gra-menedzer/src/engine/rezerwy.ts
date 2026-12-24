// Zespoły jednego klubu (I, II, III) — wspólna kadra i gra w różnych zespołach wg uchwały PZPN IX/140 §4
// (powtórzonej w regulaminach ZZPN, K-PZPN, Pomorskiego ZPN 2026/27 i MZPN 2025/26):
// • w GÓRĘ — bez ograniczeń;
// • zasada 48 h (IX/140 § 4): w ciągu 48 godzin zawodnik może zagrać w innym zespole klubu tylko wtedy, gdy w poprzednim meczu
//   rozegrał nie więcej niż połowę czasu gry (blokadaPowolania: próg 45 minut; bramkarz zwolniony);
// • w DÓŁ — klub z zespołem w Ekstraklasie/I/II lidze: do 22 lat bez limitu, starsi tracą prawo gry w niższym zespole
//   po 450 minutach (≈5 meczach) w wyższym zespole w danej rundzie;
// • w DÓŁ — klub, którego najwyższy zespół gra w III lidze lub niżej: po rozegraniu 2/3 meczów wyższego zespołu w sezonie
//   zawodnik traci prawo gry w niższym (Pomorski ZPN: zawodnicy do 21 lat bez tego limitu);
// • po zakończeniu sezonu wyższego zespołu w niższym zagra tylko ten, kto rozegrał w nim ponad 50% meczów.
import { jestMlodziezowcem } from "./swiat";
import { rocznikZawodnika } from "./generatorTalentow/kategorie";
import { POLITYKA_KLUBU, przepisyRezerw, rokKoncaSezonu } from "./rezerwyKlubu/przepisy";
import { minutyWPolroczu, odswiezLiczniki, wystepyWKolejce } from "./rezerwyKlubu/minuty";
import { medianaLigi } from "./rezerwyKlubu/silaRezerw";
import { dopKlubu } from "./odmiana";
import { odm, szansa } from "./losuj";
import type { Klub, StanGry, Zawodnik } from "./types";

const RE = /\s+(II|III|IV|2|3)(?=\s|\/|$)/;
const rdzen = (n: string) => n.replace("II/KS", "KS").replace(RE, "").replace(/\s+/g, " ").trim().toLowerCase();
const numerZespolu = (n: string) => { const m = n.match(RE); return !m ? 1 : m[1] === "II" || m[1] === "2" ? 2 : m[1] === "III" || m[1] === "3" ? 3 : 4; };

// SIL-021: indeks rdzeń nazwy + miasto → zespoły, budowany raz na kolejkę (wcześniej pełny skan ~2500 klubów z dwoma
// wyrażeniami regularnymi przy każdym wywołaniu, także dla każdego kandydata do powołania).
const _indeks = new WeakMap<object, { klucz: string; mapa: Map<string, string[]> }>();
function indeksZespolow(s: StanGry): Map<string, string[]> {
  const klucz = `${s.sezon}|${s.kolejka}|${s.koniecSezonu ? 1 : 0}|${s.licznikDni ?? 0}|${Object.keys(s.kluby).length}`; // 2.1.24: + dzień gry i liczba klubów (nowe kluby, zmiany nazw w trakcie kolejki — po wczytaniu indeks byłby świeży)
  const c = _indeks.get(s.kluby);
  if (c && c.klucz === klucz) return c.mapa;
  const mapa = new Map<string, string[]>();
  for (const x of Object.values(s.kluby)) { const key = `${rdzen(x.nazwa)}|${x.miasto}`; const l = mapa.get(key); if (l) l.push(x.id); else mapa.set(key, [x.id]); }
  _indeks.set(s.kluby, { klucz, mapa });
  return mapa;
}
/** Wszystkie zespoły klubu obecne w grze (I, II, III…), posortowane od pierwszego. */
export function zespolyKlubu(s: StanGry, klubId: string): Klub[] {
  const k = s.kluby[klubId];
  if (!k) return [];
  const ids0 = indeksZespolow(s).get(`${rdzen(k.nazwa)}|${k.miasto}`) ?? []; const ids = ids0.includes(k.id) ? ids0 : [...ids0, k.id];
  return ids.map((id) => s.kluby[id]).filter((x) => x && !x.pozaPiramida && !x.pozaLiga)
    .sort((a, b) => numerZespolu(a.nazwa) - numerZespolu(b.nazwa) || a.poziom - b.poziom);
}
export const nrZespolu = (k: Klub) => numerZespolu(k.nazwa);

/** Wiek, który zawodnik kończy w roku kalendarzowym zakończenia sezonu (2026/27 → 2027) — z rocznika (daty urodzenia). */
export function wiekWRokuKonca(s: StanGry, z: Zawodnik): number { return rokKoncaSezonu(s.sezon) - rocznikZawodnika(s, z); }

/** Mecze zawodnika w drużynie wyższej w sezonie: własna drużyna — z.mecze; powołany „w górę” — licznik rezerwyKlubu. */
function meczeWWyzszej(s: StanGry, z: Zawodnik, wyzsza: Klub, tylkoLiga: boolean): number {
  if (z.klubId === wyzsza.id) return z.mecze;
  const st = odswiezLiczniki(s, wyzsza.poziom);
  return (tylkoLiga ? st.mWyzLiga?.[z.id] : st.mWyz?.[z.id]) ?? 0;
}

/** Status zawodnika wobec przepisów o grze w innej drużynie klubu — do UI (wiersz „450 min / 2/3 / 48 h”). */
export interface StatusPrzepisow { wiek: number; bezLimitu: boolean; minuty?: number; limitMinut?: number; mecze?: number; limitMeczow?: number; w48h?: number }
export function statusPrzepisow(s: StanGry, z: Zawodnik, wyzsza: Klub): StatusPrzepisow {
  const P = przepisyRezerw(s);
  const wiek = wiekWRokuKonca(s, z);
  const najwyzszy = Math.min(...zespolyKlubu(s, wyzsza.id).map((k) => k.poziom));
  const w48 = wystepyWKolejce(s, z.id).reduce((a, w) => Math.max(a, w.min), 0) || undefined;
  if (najwyzszy <= 3) {
    const bez = wiek <= P.centralny.wiekBezLimitu;
    return { wiek, bezLimitu: bez, minuty: minutyWPolroczu(s, z.id, wyzsza.poziom), limitMinut: bez ? undefined : P.centralny.minutyPolrocze, w48h: w48 };
  }
  const zw = !!P.regionalny.zwolnieniDoWieku && wiek <= P.regionalny.zwolnieniDoWieku;
  const mW = s.ligi[wyzsza.poziom - 1]?.wyniki.filter(Boolean).length ?? 0;
  return { wiek, bezLimitu: zw, mecze: meczeWWyzszej(s, z, wyzsza, !P.regionalny.liczPuchary), limitMeczow: zw || mW < 3 ? undefined : Math.ceil(mW * P.regionalny.ulamekMeczow), w48h: w48 };
}

/** Czy zawodnik `z` (z innego zespołu klubu) może zagrać w najbliższym meczu zespołu `doId`. Zwraca powód odmowy albo null.
 *  Przepisy: engine/rezerwyKlubu/przepisy.ts (regulaminy ZPN 2026/27). */
export function blokadaPowolania(s: StanGry, z: Zawodnik, doId: string, _juz: string[] = []): string | null {
  const zespoly = zespolyKlubu(s, doId);
  const docel = s.kluby[doId];
  const zrodlo = z.klubId ? s.kluby[z.klubId] : undefined;
  if (!zrodlo || !zespoly.some((k) => k.id === zrodlo.id) || zrodlo.id === doId) return "Zawodnik nie należy do innego zespołu tego klubu.";
  if (z.kontuzja > 0 || z.zawieszenie > 0) return "Kontuzjowany albo zawieszony.";
  const P = przepisyRezerw(s);
  // Zasada 48 godzin (w obie strony): ponad 45 minut w meczu innej drużyny klubu w tej kolejce; bramkarz tylko w bramce — zwolniony.
  const inne = wystepyWKolejce(s, z.id).filter((w) => w.klubId !== doId);
  const max = inne.reduce((a, w) => Math.max(a, w.min), 0);
  if (max > P.progMinut48h && !(P.bramkarz48hZwolniony && z.poz === "BR" && inne.every((w) => w.br)))
    return `Zasada 48 godzin: zagrał ${max} min w meczu ${dopKlubu(s.kluby[inne[0].klubId]?.nazwa ?? zrodlo.nazwa)} w tej kolejce — w innej drużynie klubu zagra dopiero w następnym meczu.`;
  if (nrZespolu(zrodlo) > nrZespolu(docel)) return null; // w górę — bez ograniczeń
  const najwyzszy = Math.min(...zespoly.map((k) => k.poziom));
  const wiek = wiekWRokuKonca(s, z);
  if (najwyzszy <= 3) {
    // Klub z drużyną w Ekstraklasie / 1. / 2. Lidze: kto w roku zakończenia sezonu kończy 22 lata lub mniej — bez limitu;
    // starsi — po 450 minutach w drużynie wyższej w półroczu (liga + puchar) tracą prawo gry w niższej do końca półrocza.
    if (wiek > P.centralny.wiekBezLimitu) {
      const min = minutyWPolroczu(s, z.id, zrodlo.poziom);
      if (min >= P.centralny.minutyPolrocze) return `Regulamin: rocznik ${rokKoncaSezonu(s.sezon) - wiek} (kończy ${odm(wiek, "rok", "lata", "lat")} w ${rokKoncaSezonu(s.sezon)} r.) i ${min} min w wyższej drużynie w tym półroczu — po ${P.centralny.minutyPolrocze} minutach nie zagra w niższej do końca półrocza.`;
    }
  } else {
    // III liga i niżej: po 2/3 oficjalnych meczów drużyny wyższej — utrata prawa gry w niższej (Pomorski ZPN: do 21 lat zwolnieni).
    const zwolniony = !!P.regionalny.zwolnieniDoWieku && wiek <= P.regionalny.zwolnieniDoWieku;
    const meczeWyzszego = s.ligi[zrodlo.poziom - 1]?.wyniki.filter(Boolean).length ?? 0;
    const mecze = meczeWWyzszej(s, z, zrodlo, !P.regionalny.liczPuchary);
    if (!zwolniony && meczeWyzszego >= 3 && mecze >= Math.ceil(meczeWyzszego * P.regionalny.ulamekMeczow))
      return `Regulamin: ${mecze} z ${meczeWyzszego} meczów wyższej drużyny (ponad 2/3) — stracił prawo gry w niższej drużynie klubu w tym sezonie.`;
  }
  const ligaG = s.ligi[zrodlo.poziom - 1];
  if (ligaG && ligaG.wyniki.filter(Boolean).length >= ligaG.terminarz.length) {
    const ligaD = s.ligi[docel.poziom - 1];
    const meczeNiz = ligaD?.wyniki.filter(Boolean).length ?? 0;
    if (meczeNiz > 0 && (z.meczeRezerwy ?? 0) <= meczeNiz * P.poSezonieUdzial) return "Regulamin: sezon wyższej drużyny zakończony — w niższej zagrają tylko zawodnicy z ponad połową jej meczów.";
  }
  return null;
}
/** „Klasa ponad ligę” (zasada klubu, AI i propozycja asystenta): próg OVR = mediana samodzielnych klubów ligi rezerw
 *  + progPonadLige (bez porównania — własna jedenastka rezerw + 6); ilu takich w meczu — POLITYKA_KLUBU.maksPonadLige. */
export function ponadLige(s: StanGry, docel: Klub, zrodlo: Klub): { prog: number; maks: number } {
  const med = medianaLigi(s, docel.poziom);
  const prog = med != null ? med + POLITYKA_KLUBU.progPonadLige
    : docel.zawodnicy.map((id) => s.zawodnicy[id]?.umiej ?? 0).sort((a, b) => b - a).slice(0, 11).reduce((a, b, _i, arr) => a + b / arr.length, 0) + 6;
  return { prog, maks: POLITYKA_KLUBU.maksPonadLige };
}
/** Ilu zawodników z wyższych zespołów (łącznie / starszych niż wiek bez limitu) już powołano — zasada klubu (POLITYKA_KLUBU). */
export function limitPolitykiKlubu(s: StanGry, doId: string, lista: string[], z: Zawodnik): string | null {
  const docel = s.kluby[doId]; const P = przepisyRezerw(s);
  const zGory = lista.map((id) => s.zawodnicy[id]).filter((x) => x?.klubId && s.kluby[x.klubId] && nrZespolu(s.kluby[x.klubId]) < nrZespolu(docel));
  const zr = z.klubId ? s.kluby[z.klubId] : undefined;
  if (!zr || nrZespolu(zr) > nrZespolu(docel)) return null; // w górę — bez limitu
  if (zGory.length >= POLITYKA_KLUBU.maksZPierwszej) return `Zasada klubu: najwyżej ${POLITYKA_KLUBU.maksZPierwszej} zawodników kadry wyższej drużyny w jednym meczu rezerw — rezerwy są przede wszystkim dla młodych.`;
  const starszy = (x: Zawodnik) => wiekWRokuKonca(s, x) > P.centralny.wiekBezLimitu;
  const maksSt = docel.poziom - zr.poziom <= 1 ? POLITYKA_KLUBU.maksStarszychNaJedenPoziom : POLITYKA_KLUBU.maksStarszych;
  if (starszy(z) && zGory.filter(starszy).length >= maksSt) return `Zasada klubu: najwyżej ${maksSt} starszych zawodników z wyższej drużyny w meczu rezerw.`;
  return null;
}
/** Kandydaci do powołania z innych zespołów klubu dla Twojego zespołu. */
export function kandydaciZespolow(s: StanGry): { zespol: Klub; zawodnicy: Zawodnik[] }[] {
  return zespolyKlubu(s, s.mojKlub).filter((k) => k.id !== s.mojKlub).map((k) => ({
    zespol: k,
    zawodnicy: k.zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && z.kontuzja === 0 && z.zawieszenie === 0).sort((a, b) => b.umiej - a.umiej),
  }));
}
/** Powołaj zawodnika z innego zespołu klubu na najbliższy mecz Twojego zespołu. */
export function powolajZZespolu(s: StanGry, zId: string): string | null {
  const z = s.zawodnicy[zId];
  if (!z) return "Brak zawodnika.";
  const lista = s.powolaniKlubowi ?? [];
  if (lista.includes(zId)) return "Już powołany.";
  const b = blokadaPowolania(s, z, s.mojKlub, lista) ?? limitPolitykiKlubu(s, s.mojKlub, lista, z);
  if (b) return b;
  s.powolaniKlubowi = [...lista, zId];
  s.niedostepni[zId] = `powołany do ${dopKlubu(s.kluby[s.mojKlub].nazwa)}`; // nie zagra w swoim zespole w tej kolejce
  return null;
}
export function odeslijDoZespolu(s: StanGry, zId: string) {
  s.powolaniKlubowi = (s.powolaniKlubowi ?? []).filter((x) => x !== zId);
  s.taktyka.sklad = s.taktyka.sklad.filter((x) => x !== zId);
  delete s.niedostepni[zId];
}
/** Powołania z wyższych zespołów na mecz rezerw (AI albo asystent gracza). Realia: w dół schodzą przede wszystkim młodzi
 *  bez minut w pierwszym zespole, a seniorzy — tylko po ławce / po kontuzji, żeby złapać rytm meczowy; nie najlepsi
 *  rezerwowi „na zapas”. Przepisy (blokadaPowolania) + zasada klubu (limitPolitykiKlubu). Gdy wyższym zespołem jest
 *  klub gracza i gracz prowadzi rezerwy ręcznie — decyduje jego plan na kolejkę (rezerwyKlubu.plan). */
export function powolaniaAI(s: StanGry, klubId: string, xiWyzszych: Set<string>): string[] {
  const docel = s.kluby[klubId];
  const out: string[] = [];
  const P = przepisyRezerw(s);
  const st = s.rezerwyKlubu;
  for (const k of zespolyKlubu(s, klubId)) {
    if (k.id === klubId || nrZespolu(k) >= nrZespolu(docel)) continue; // tylko z wyższych zespołów w dół
    if (k.id === s.mojKlub && st?.tryb === "reczny") {
      const plan = st.plan && st.plan.sezon === s.sezon && st.plan.kolejka === s.kolejka ? st.plan.doRezerw : [];
      for (const id of plan) {
        const z = s.zawodnicy[id];
        if (z && z.klubId === k.id && !s.niedostepni[id] && !s.taktyka.sklad.includes(id) && !blokadaPowolania(s, z, klubId) && !limitPolitykiKlubu(s, klubId, out, z)) out.push(id);
      }
      continue;
    }
    const kand = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && !xiWyzszych.has(z.id) && !s.niedostepni[z.id] && z.kontuzja === 0 && z.zawieszenie === 0
      && !(k.id === s.mojKlub && s.taktyka.sklad.includes(z.id)));
    // potrzeba gry: młody (bez limitu wieku) — im mniej meczów, tym pewniej schodzi; senior — tylko bez minut (ławka, powrót po urazie)
    const ocena = (z: Zawodnik) => {
      const mlody = wiekWRokuKonca(s, z) <= P.centralny.wiekBezLimitu;
      const gral = z.mecze + (z.meczeRezerwy ?? 0) * 0.3;
      return (mlody ? 2 : 0) + (jestMlodziezowcem(z) ? 0.5 : 0) - gral * 0.12 + Math.random() * 0.8;
    };
    kand.sort((a, b) => ocena(b) - ocena(a));
    // „klasa ponad ligę”: zawodnik wyraźnie silniejszy od własnej kadry rezerw — klub nie wysyła ich masowo (rezerwy to
    // ogrywanie młodych, nie zbieranie punktów); najwyżej POLITYKA_KLUBU.maksPonadLige w meczu i rzadziej
    const { prog: progPonad, maks: maksPonad } = ponadLige(s, docel, k);
    let ponad = 0;
    for (const z of kand) {
      if (out.length >= POLITYKA_KLUBU.maksZPierwszej) break;
      const mlody = wiekWRokuKonca(s, z) <= P.centralny.wiekBezLimitu;
      const ponadLige = z.umiej > progPonad;
      if (ponadLige && ponad >= maksPonad) continue;
      // nie każdy kandydat schodzi: młody bez gry — zwykle tak; senior — rzadko (dodatkowy trening z pierwszym zespołem, odnowa)
      const p = (mlody ? (z.mecze <= 3 ? 0.7 : 0.35) : (z.mecze <= 2 ? 0.3 : 0.08)) * (ponadLige ? (z.umiej > progPonad + 7 ? 0.15 : 0.5) : 1) * (docel.poziom - k.poziom >= 3 ? 0.7 : 1); // daleko niżej — rzadziej (trening z pierwszym zespołem, CLJ)
      if (!szansa(p)) continue;
      if (!blokadaPowolania(s, z, klubId) && !limitPolitykiKlubu(s, klubId, out, z)) { out.push(z.id); if (ponadLige) ponad++; }
    }
  }
  return out;
}

/** Bramkarz z innego zespołu klubu (I/II/III), gdy w zespole `klubId` nie ma żadnego dostępnego bramkarza na najbliższy mecz.
 *  Zgodnie z IX/140 §4: w górę bez ograniczeń, w dół wg limitów (`blokadaPowolania`). Nie bierze bramkarza, który gra
 *  w swoim zespole w tej kolejce (`zajeci`), ani niedostępnego — preferuje rezerwowego (nie pierwszego) bramkarza zespołu. */
export function bramkarzZInnegoZespolu(s: StanGry, klubId: string, zajeci: Set<string> = new Set()): string | null {
  const kand: Zawodnik[] = [];
  for (const k of zespolyKlubu(s, klubId)) {
    if (k.id === klubId) continue;
    const brK = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && z.poz === "BR" && z.wiek >= 16 && z.kontuzja === 0 && z.zawieszenie === 0 && !s.niedostepni[z.id] && !zajeci.has(z.id));
    // pierwszy bramkarz zespołu (najlepszy) zostaje w swojej drużynie — oddajemy tylko zmiennika
    brK.sort((a, b) => b.umiej - a.umiej);
    const doWziecia = brK.slice(1);
    for (const z of doWziecia) if (!blokadaPowolania(s, z, klubId)) kand.push(z);
  }
  kand.sort((a, b) => b.umiej - a.umiej);
  return kand[0]?.id ?? null;
}
