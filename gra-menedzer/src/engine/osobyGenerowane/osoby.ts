// Generator osób klubów III ligi i niżej: imię wg rocznika (najczęstsze imiona danego pokolenia), nazwisko z regionalnej
// puli województwa klubu (Kaszuby, Podhale, Śląsk, Podlasie, Mazury — generatorTalentow/pochodzenie), cudzoziemiec — imię
// i nazwisko z puli jego kraju (data/narodowosci). Deterministyczne z klucza osoby (DNA) i nigdy nie równe prawdziwej
// osobie z danych gry (osobyGenerowane/realne). Struktura wieku seniorów wg klasy rozgrywek (wiekWgKlasy).
// Prawdziwi ludzie zostają tylko w Ekstraklasie, 1. i 2. Lidze (poziom 1–3), w reprezentacjach i w klubach zagranicznych.
// Bez importów z swiat/sezon — bez cykli.
import { haszDna, losDna } from "../dna";
import { imieRocznika, nazwiskoRegionu } from "../generatorTalentow/pochodzenie";
import { noweImie } from "../generatorSwiata/osoby";
import { Los } from "../generatorSwiata/los";
import { narodowoscKraju } from "../../data/narodowosci";
import { wojKlubu } from "../regiony";
import type { Klub, StanGry } from "../types";
import { czyRealnaOsoba, kluczOsoby } from "./realne";

/** Najniższy szczebel z prawdziwymi osobami (1 Ekstraklasa, 2 — 1. Liga, 3 — 2. Liga). */
export const POZIOM_REALNYCH = 3;
/** Klub, w którym wolno mieć WYŁĄCZNIE osoby generowane (III liga i niżej; także goście pucharowi z tych szczebli). */
export const klubGenerowany = (k: Pick<Klub, "poziom"> | undefined) => !!k && k.poziom > POZIOM_REALNYCH;

/**
 * Wiek seniora wg klasy rozgrywek (realia polskich niższych lig): III liga — dużo młodzieżowców (obowiązek gry
 * młodzieżowca, rezerwy klubów zawodowych), mało 33+; IV liga — podobnie, nieco starsza; V liga / okręgówka — szerzej;
 * klasy A–C — od 16-latków z juniorów po „oldbojów” po czterdziestce, którzy grają dla miejscowości.
 * `r` = los z [0,1). Średnia: III liga ~25, IV ~26, okręgówka ~26,5, klasy A–C ~28 lat (poprzednio jednolicie 18–34, śr. 26).
 */
export function wiekWgKlasy(poziom: number, r: () => number): number {
  // (złagodzone po laboratorium: mniej 17–19-latków z dużym zapasem potencjału — bez dodatkowego dryfu OVR lig)
  const kubly: [number, number, number][] =
    poziom <= 4 ? [[17, 19, 0.12], [20, 23, 0.32], [24, 28, 0.32], [29, 32, 0.17], [33, 35, 0.07]]
    : poziom === 5 ? [[17, 19, 0.11], [20, 23, 0.28], [24, 28, 0.31], [29, 32, 0.19], [33, 36, 0.11]]
    : poziom <= 7 ? [[17, 19, 0.1], [20, 23, 0.25], [24, 28, 0.3], [29, 32, 0.2], [33, 37, 0.15]]
    : [[16, 19, 0.1], [20, 23, 0.22], [24, 28, 0.27], [29, 33, 0.21], [34, 40, 0.2]];
  let x = r();
  for (const [a, b, w] of kubly) { if (x < w) return a + Math.floor(r() * (b - a + 1)); x -= w; }
  const [a, b] = kubly[kubly.length - 1];
  return a + Math.floor(r() * (b - a + 1));
}

export interface NowaTozsamosc { imie: string; nazwisko: string; dna: number }

/**
 * Nowa (wygenerowana) tożsamość osoby klubu: imię i nazwisko z regionu klubu, DNA z trwałego klucza.
 * `zajete` — klucze osób, z którymi nie może się powtórzyć (np. koledzy z kadry). Nigdy nie zwraca prawdziwej osoby.
 */
export function nowaTozsamosc(s: Pick<StanGry, "sezon" | "sciezka">, klub: Pick<Klub, "nazwa" | "miasto"> & { woj?: string } | undefined, klucz: string,
  o: { wiek?: number; kraj?: string; rola?: "zawodnik" | "trener" | "sztab"; zajete?: Set<string>; nazwisko?: string } = {}): NowaTozsamosc {
  const woj = klub ? wojKlubu(klub) : undefined;
  const rokUr = s.sezon - (o.wiek ?? 25);
  const obcy = o.kraj && o.kraj !== "Polska" ? narodowoscKraju(o.kraj) : undefined;
  for (let p = 0; p < 40; p++) {
    const dna = haszDna(`${o.rola ?? "zawodnik"}:gen:${klucz}:${p}`);
    const r = losDna(dna);
    let imie: string, nazwisko: string;
    if (obcy) { imie = obcy.imiona[Math.floor(r() * obcy.imiona.length)]; nazwisko = obcy.nazwiska[Math.floor(r() * obcy.nazwiska.length)]; }
    else {
      // zawodnicy: imiona roczników 1990+; trenerzy i sztab (starsi): imiona pokoleń (generatorSwiata)
      imie = rokUr >= 1986 ? imieRocznika(rokUr, r) : noweImie(new Los(`imie:${dna}`), "M", rokUr, woj);
      nazwisko = nazwiskoRegionu(s.sciezka, woj, r);
    }
    // zbieżność z prawdziwą osobą: najpierw inne imię przy tym samym nazwisku (częstość nazwisk w regionie się nie zmienia)
    if (o.nazwisko && p < 20) nazwisko = o.nazwisko;
    const k = kluczOsoby(imie, nazwisko);
    if (czyRealnaOsoba(imie, nazwisko) || o.zajete?.has(k)) continue;
    o.zajete?.add(k);
    return { imie, nazwisko, dna };
  }
  // praktycznie nieosiągalne — awaryjnie dopisany drugi człon nazwiska z regionu
  const r = losDna(haszDna(`awaryjnie:${klucz}`));
  return { imie: imieRocznika(Math.max(1990, rokUr), r), nazwisko: `${nazwiskoRegionu(s.sciezka, woj, r)}-${nazwiskoRegionu(s.sciezka, woj, r)}`, dna: haszDna(`awaryjnie:${klucz}`) };
}
