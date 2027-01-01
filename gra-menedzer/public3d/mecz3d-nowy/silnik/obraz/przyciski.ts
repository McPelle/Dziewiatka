// Przyciski zależne od sytuacji: te same cztery + dwa z gry (Sterowanie.tsx, ikony 3D gry), a zmienia się podpis i to, które działają — jak w grach na telefon, gdzie przy karnym
// zostaje sam strzał, przy rożnym jest wrzutka i krótkie rozegranie, a bramkarz z piłką w rękach ma wyrzut i wykop. Reguły z trzech silników (gracz.ts), więc podpis mówi dokładnie to, co się stanie.
// Przepisy: z wkopnięcia w futsalu nie można strzelić bezpośrednio (Przepis 15), z autu ręką też nie (Przepis 15 gry 11-osobowej), więc strzał jest wtedy nieczynny. Nieczynny przycisk znika: przygaszony ginął na tle band i trybun.
import type { Akcja } from "../../../../src/ui/mecz3d/hud/Sterowanie";
import type { OdgrywaczGra } from "../odgrywaczGra";

export interface SytuacjaPrzyciskow { tryb: "atak" | "obrona"; podpisy: Partial<Record<Akcja, string>>; nieaktywne: ReadonlySet<Akcja>; /** nic nie działa — przyciski znikają (karny rywala: stronę wybiera gałka) */ ukryj: boolean; klucz: string }
const WSZ: readonly Akcja[] = ["strzal", "podanieZiemia", "prostopadle", "podanieGora", "zwod", "oslona"], PUSTE: ReadonlySet<Akcja> = new Set();
const s = (nazwa: string, tryb: "atak" | "obrona", podpisy: SytuacjaPrzyciskow["podpisy"] = {}, tylko?: readonly Akcja[], ukryj = false): SytuacjaPrzyciskow => ({ tryb, podpisy, nieaktywne: tylko ? new Set(WSZ.filter((a) => !tylko.includes(a))) : PUSTE, ukryj, klucz: nazwa });
const KARNY = s("karny", "atak", {}, ["strzal"]), KARNY_RYWALA = s("karnyRywala", "obrona", {}, [], true), ROZNY = s("rozny", "atak", { strzal: "WRZUTKA", podanieZiemia: "KRÓTKO", podanieGora: "WRZUTKA" }, ["strzal", "podanieZiemia", "podanieGora"]), ROZNY_MALE = s("roznyMale", "atak", { strzal: "WRZUTKA", podanieGora: "WRZUTKA", podanieZiemia: "KRÓTKO" }, ["podanieZiemia", "podanieGora", "strzal"]);
const WRZUT = s("wrzut", "atak", { podanieZiemia: "WRZUT", podanieGora: "DALEKO" }, ["podanieZiemia", "podanieGora"]), WKOP = s("wkop", "atak", { podanieZiemia: "WKOP", podanieGora: "GÓRĄ" }, ["podanieZiemia", "podanieGora", "prostopadle"]), AUT_PLAZA = s("autPlaza", "atak", {}, ["podanieZiemia", "podanieGora", "prostopadle"]) /* na plaży wykonawca wybiera: noga albo ręce (Przepis 15) */, SRODEK = s("srodek", "atak", {}, ["podanieZiemia", "podanieGora"]);
const WOLNY_BLISKO = s("wolnyBlisko", "atak", { podanieGora: "WRZUTKA" }, ["strzal", "podanieZiemia", "podanieGora"]), WOLNY = s("wolny", "atak", {}, ["podanieZiemia", "podanieGora", "prostopadle"]), BRAMKARZ = s("bramkarz", "atak", { strzal: "WYKOP", podanieZiemia: "WYRZUT", podanieGora: "WYKOP" }, ["strzal", "podanieZiemia", "podanieGora"]), OD_BRAMKI = s("odBramki", "atak", { strzal: "WYKOP", podanieZiemia: "KRÓTKO", podanieGora: "WYKOP" }, ["strzal", "podanieZiemia", "podanieGora"]), WYRZUT = s("wyrzut", "atak", { strzal: "DALEKO", podanieZiemia: "WYRZUT", podanieGora: "DALEKO" }, ["strzal", "podanieZiemia", "podanieGora"]);
/** po gwizdku na przerwę i na koniec drużyny schodzą, a po golu trwa radość: nie ma czego wciskać */ const KONIEC_OKRESU = s("koniecOkresu", "obrona", {}, [], true);
const ATAK = s("atak", "atak"), OBRONA = s("obrona", "obrona"), GLOWA = s("glowa", "atak", { strzal: "GŁÓWKA" }), PRZEWROTKA = s("przewrotka", "atak", { strzal: "PRZEWROTKA" }), PODRZUT = s("podrzut", "atak", { zwod: "PODRZUT" });

/** wszystkie układy przycisków (do próby wyglądu: narzedzia/test-przyciskow.mjs) */ export const SYTUACJE: readonly SytuacjaPrzyciskow[] = [ATAK, OBRONA, KARNY, KARNY_RYWALA, ROZNY, ROZNY_MALE, WRZUT, WKOP, AUT_PLAZA, SRODEK, WOLNY_BLISKO, WOLNY, BRAMKARZ, OD_BRAMKI, WYRZUT, GLOWA, PRZEWROTKA, PODRZUT, KONIEC_OKRESU];
/** Co widać na przyciskach drużyny `sd` w tej chwili. */
export function sytuacjaPrzyciskow(od: OdgrywaczGra, sd: 0 | 1, moja: "atak" | "obrona"): SytuacjaPrzyciskow {
  if (od.g.faza === "koniec" || od.g.faza === "gol") return KONIEC_OKRESU;
  const g = od.g, w = g.wzn, mala = od.o.mala, plaza = mala?.dysc === "plaza"; // także zanim gracz dotknie ekranu (wtedy gra za niego SI): podpis od razu mówi, co przycisk zrobi
  if (g.seria) return (w ? w.sd : g.kopnal && g.faza === "gra" ? g.kopnal.sd : g.seria.t) === sd ? KARNY : KARNY_RYWALA; // seria karnych: także w czasie lotu piłki i między rzutami
  if (w && (g.faza === "wznowienie" || g.faza === "stop")) {
    if (w.typ === "karny") return w.sd === sd ? KARNY : KARNY_RYWALA; if (w.sd !== sd) return OBRONA;
    if (w.typ === "rozny") return mala ? ROZNY_MALE : ROZNY; if (w.typ === "aut") return plaza ? AUT_PLAZA : mala ? WKOP : WRZUT; if (w.typ === "srodek") return SRODEK; if (w.typ === "odBramki") return mala ? WYRZUT : OD_BRAMKI; if (w.typ === "wolny") return (w.dg ?? 99) <= (mala ? 16 : 35) ? WOLNY_BLISKO : WOLNY;
  }
  const z = g.ster; if (g.trzyma && g.trzyma.sd === sd) return mala ? WYRZUT : BRAMKARZ; if (moja === "obrona") return OBRONA; if (!z) return ATAK;
  if (g.faza === "gra" && g.wl !== z && g.adresat === z && z.prz.y > (plaza ? 1.1 : 1.5)) return plaza && z.c.h[0] * g.dr[sd].kier < 0.25 ? PRZEWROTKA : GLOWA; // wysoka piłka leci do mojego zawodnika
  if (plaza && g.wl === z && Math.hypot(z.c.v[0], z.c.v[1]) < 0.6 && g.b.p[1] < 0.35) return PODRZUT; return ATAK;
}
