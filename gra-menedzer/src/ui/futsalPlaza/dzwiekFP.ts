// 2.1.20 (sesja 3) — dźwięk meczu hali i plaży w nowej scenie 3D: trybuny i atmosfera wg szczebla (atmosferaMeczu), w hali pogłos
// z PRAWDZIWEJ hali (stadionFP.akustyka → dzwiekMeczu: Sabine, echo trzepoczące — sesja 7, pkt 42), na plaży plener z pogodą;
// komentator i spiker czytają relację meczu (engine/futsalPlaza/relacja — ten sam tekst co w panelu), w minucie, którą gra scena.
// Reakcje trybun na strzały, gole i kartki daje sama scena (dzwiek/most3d — szyna zdarzeń 3D). Drużyny hali nie są klubami świata
// gry, dlatego start dźwięku składamy tu (startZMeczu / startZHali / startZPlazy czytają s.kluby). Głosy komentatora i spikera grają
// w tym samym pogłosie obiektu (dzwiekMeczu → glosy/stan.ustawPoglosObiektu, sesja 7).
import type { StanGry } from "../../engine/types";
import type { LigaFP, MeczFP } from "../../engine/futsalPlaza/typy";
import { relacjaMeczu, RE_PRZERWY_NA_ZADANIE } from "../../engine/futsalPlaza/relacja";
import type { StartDzwieku } from "../dzwiek/dzwiekMeczu";
import { atmosferaMeczu } from "../dzwiek/atmosfera";
import type { StadionFP } from "./stadionFP";

/** Start dźwięku meczu hali / plaży. `ak` — akustyka zbudowanej hali (stadionFP.akustyka); plaża: plener, pogoda (MODEL: słońce). */
export function startDzwiekuFP(L: LigaFP, nazwy: [string, string], widzow: number, pojemnosc: number, ak?: StadionFP["akustyka"]): StartDzwieku {
  const fut = L.dysc === "futsal"; const poj = Math.max(widzow, ak?.pojemnosc ?? pojemnosc);
  const a = atmosferaMeczu({ poziom: L.poziom, pojemnosc: poj, widzow });
  return {
    klucz: `fp:${L.dysc}:${nazwy[0]}:${ak?.nazwaHali ?? ""}`, pojemnosc: poj, poziom: L.poziom, zadaszenie: fut ? "pelne" : "brak",
    nazwaKlubu: nazwy[0], gospodarz: nazwy[0], gosc: nazwy[1], widzow, sedzia: `sedziaFP:${L.key}:${nazwy[0]}:${nazwy[1]}`,
    mlyn: false /* KS5: bez młyna i bębnów — brawa i okrzyki zwykłych widzów */, zapal: a.zapal, emocja: a.emocja,
    // plaża: plener na piasku jak startZPlazy sesji 7 (12d7940ca) — trybuny modułowe, gwar promenady, morze (arena nad morzem)
    ...(fut ? { hala: ak?.hala ?? {} } : { pogoda: "slonce" as const, konstrukcja: "modulowa" as const, plaza: { morze: ak?.plaza?.morze ?? true } }),
  };
}

/** Wpisy relacji do odczytania w minucie `min` sceny (wpis „mm:ss” — minuta mm). Komentator: gole, czerwone, time-outy, 5. faul
 *  akumulowany; spiker (hala, plaża): gol gospodarzy — jak spiker stadionu 11 × 11. */
export function wypowiedziMinutyFP(s: StanGry, L: LigaFP, kol: number, m: MeczFP, nazwy: [string, string]) {
  const W = relacjaMeczu(s, L, kol, m);
  return (min: number): { komentator: string[]; spiker: string[] } => {
    const tu = W.filter((w) => Number(w.min.split(":")[0]) === min);
    const wazne = tu.filter((w) => w.gol || (/czerwon|faul akumulowany|rzut karny|rzuty karne/i.test(w.tekst) || RE_PRZERWY_NA_ZADANIE.test(w.tekst)));
    const komentator = wazne.map((w) => w.tekst.replace(/\s*\d+:\d+\.$/, "."));
    const golDom = (t: string) => t.startsWith(`GOL! ${nazwy[0]} —`) || t.includes(`(${nazwy[0]})`); // relacja: „GOL! <strzelec> (<drużyna>) — …”
    const spiker = tu.filter((w) => w.gol && golDom(w.tekst)).map(() => `Bramka dla drużyny ${nazwy[0]}!`);
    return { komentator, spiker };
  };
}
