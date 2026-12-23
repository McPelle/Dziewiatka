// P81 + P91 (2.1.22, sesja 2): klub sportowy niedziałający w celu osiągnięcia zysku — dotacja celowa gminy i ulga sponsoringowa.
// KROK 0 — źródła (teksty jednolite z ELI, api.sejm.gov.pl):
//  • Ustawa o sporcie (t.j. Dz.U. 2026 poz. 95): art. 27 ust. 1 (rozwój sportu — zadanie własne JST), ust. 2 (uchwała organu
//    stanowiącego o warunkach i trybie finansowania, z celem publicznym); art. 28 ust. 1 (dotacja celowa dla klubu działającego
//    na obszarze JST i NIEDZIAŁAJĄCEGO W CELU OSIĄGNIĘCIA ZYSKU), ust. 2 (cele: 1) programy szkolenia sportowego, 2) sprzęt
//    sportowy, 3) organizacja zawodów lub udział w nich, 4) korzystanie z obiektów do szkolenia, 5) stypendia i wynagrodzenia
//    kadry szkoleniowej).
//  • Ustawa o finansach publicznych (t.j. Dz.U. 2025 poz. 1483), art. 252 ust. 1: dotacja JST wykorzystana niezgodnie
//    z przeznaczeniem albo pobrana w nadmiernej wysokości podlega zwrotowi z odsetkami jak dla zaległości podatkowych w ciągu
//    15 dni; ust. 5 — zwrotowi podlega ta część dotacji.
//  • Ustawa o CIT (t.j. Dz.U. 2026 poz. 554): art. 18ee ust. 1 (odliczenie 50% kosztów uzyskania przychodów poniesionych na
//    działalność sportową, najwyżej do kwoty dochodu), ust. 2 pkt 1 (finansowanie klubu z art. 28 ust. 1 ustawy o sporcie na cele
//    z art. 28 ust. 2); art. 19 ust. 1 (stawka 19%, 9% dla małego podatnika do 2 mln euro przychodów). PIT — art. 26ha (analogicznie).
// MODEL (oznaczone w UI): które formy własności w grze to klub „niedziałający dla zysku” (stowarzyszenie — tak; klub gminny
// i spółki z inwestorem — nie: gmina finansuje swoją spółkę dopłatami, spółka kapitałowa może wypłacać zysk); że sponsor
// przenosi korzyść podatkową na wyższą granicę negocjacji; mapowanie kategorii księgi na cele z art. 28 ust. 2; rok rozliczenia
// = sezon gry; stopa odsetek.
import type { Klub, StanGry } from "./types";
import { wlascicielKlubu } from "./generatorFinansow/budzet";
import { sumySezonu, wplac } from "./ksiegaFinansow/ksiega";

export const STAWKA_CIT = 0.19, STAWKA_CIT_MALY = 0.09, ODLICZENIE_18EE = 0.5;
export const ODSETKI_ZALEGLOSCI = 0.145; // MODEL: roczna stopa (odsetki jak od zaległości podatkowych — stopę ogłasza MF)
export const CELE_ART28 = ["programy szkolenia sportowego", "sprzęt sportowy", "organizacja zawodów lub udział w nich", "korzystanie z obiektów do szkolenia", "stypendia i wynagrodzenia kadry szkoleniowej"] as const;
/** MODEL: kategorie księgi finansów, które wydatkują dotację zgodnie z celami art. 28 ust. 2. */
export const KATEGORIE_KWALIFIKOWANE = ["akademia", "obiekt", "wyjazdy", "kosztyMeczowe", "sztab"] as const;

/** Klub z art. 28 ust. 1 ustawy o sporcie (MODEL na formie własności klubu w grze). */
export function niedzialaDlaZysku(k: Klub): boolean { return wlascicielKlubu(k) === "stowarzyszenie"; }
export function powodBrakuStatusu(k: Klub): string {
  const w = wlascicielKlubu(k);
  return w === "samorzad" ? "klub gminny (spółka miasta) — finansowanie dopłatami właściciela, nie dotacją celową" : w === "inwestor" ? "spółka z inwestorem prywatnym — działa w celu osiągnięcia zysku" : w === "spolka" ? "spółka kapitałowa — może wypłacać zysk akcjonariuszom" : "";
}

/** P81: ile sponsor realnie zyskuje na podatku przy umowie z klubem (udział kwoty umowy) — 50% × stawka CIT; 0 bez statusu klubu. */
export function korzyscUlgiSponsoringowej(k: Klub, lokalnaFirma: boolean): number {
  if (!niedzialaDlaZysku(k)) return 0;
  return ODLICZENIE_18EE * (lokalnaFirma ? STAWKA_CIT_MALY : STAWKA_CIT);
}

type ZD = StanGry & { rozliczeniaDotacji?: { sezon: number; otrzymano: number; kwalifikowane: number; zwrot: number; odsetki: number }[] };
/** Sumy kategorii księgi sezonu klubu gracza: [wpływy, wydatki] (ksiegaFinansow: sumySezonu). */
const sumaKat = (s: StanGry, kat: string): [number, number] => { const ss = sumySezonu(s); const v = (ss?.sumy as Record<string, [number, number]> | undefined)?.[kat]; return v ? [v[0] ?? 0, v[1] ?? 0] : [0, 0]; };

export interface StanDotacji { uprawniony: boolean; powod: string; otrzymano: number; kwalifikowane: number; nadwyzka: number }
/** P91: stan dotacji gminy w sezonie (księga: wpływy „dotacje”, wydatki kategorii kwalifikowanych). */
export function stanDotacji(s: StanGry): StanDotacji | null {
  const k = s.kluby[s.mojKlub]; if (!k) return null;
  const uprawniony = niedzialaDlaZysku(k);
  const otrzymano = Math.max(0, sumaKat(s, "dotacje")[0]);
  const kwalifikowane = Math.max(0, KATEGORIE_KWALIFIKOWANE.reduce((a, c) => a + sumaKat(s, c)[1], 0));
  return { uprawniony, powod: uprawniony ? "" : powodBrakuStatusu(k), otrzymano, kwalifikowane, nadwyzka: uprawniony ? Math.max(0, otrzymano - kwalifikowane) : 0 };
}

/** P91: rozliczenie dotacji po sezonie (przed zerowaniem księgi): część niewydana na cele z art. 28 ust. 2 → zwrot z odsetkami (art. 252). */
export function rozliczDotacjeSezonu(s: StanGry): string[] {
  const st = stanDotacji(s); const k = s.kluby[s.mojKlub]; if (!st || !k || !st.uprawniony || st.otrzymano <= 0) return [];
  const zwrot = Math.round(st.nadwyzka), odsetki = Math.round(zwrot * ODSETKI_ZALEGLOSCI * 0.5); // MODEL: średnio pół roku od przekazania
  const x = s as ZD; x.rozliczeniaDotacji = [{ sezon: s.sezon, otrzymano: Math.round(st.otrzymano), kwalifikowane: Math.round(st.kwalifikowane), zwrot, odsetki }, ...(x.rozliczeniaDotacji ?? [])].slice(0, 6);
  if (zwrot <= 0) return [`🏛 Gmina ${k.miasto}: dotacja na sport rozliczona bez uwag — wydana na cele z art. 28 ust. 2 ustawy o sporcie (szkolenie, obiekty, zawody, kadra).`];
  wplac(s, k.id, -(zwrot + odsetki), "dotacje");
  return [`🏛 Gmina ${k.miasto}: rozliczenie dotacji — ${zwrot.toLocaleString("pl-PL")} zł nie wydano na cele z art. 28 ust. 2 ustawy o sporcie. Zwrot w ciągu 15 dni z odsetkami ${odsetki.toLocaleString("pl-PL")} zł (art. 252 ustawy o finansach publicznych).`];
}
