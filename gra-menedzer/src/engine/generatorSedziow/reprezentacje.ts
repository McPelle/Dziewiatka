// Paczka P5 (pkt 57): obsada sędziowska meczów REPREZENTACJI (kadra A, kadry młodzieżowe, U-15) — jak w pucharach UEFA:
// neutralność (cały zespół z federacji innej niż obie drużyny), zespół z jednej federacji: sędzia główny, 2 asystentów,
// 4. sędzia, a tam, gdzie oficjalnie stosowany — VAR i AVAR.
//
// ŹRÓDŁA: lista UEFA (data/sedziowieUefa.ts — okólnik UEFA, kategorie Elite/First/Second); sędziowie spoza Europy — oficjalna
// lista obsady MŚ 2026 (FIFA, data/sedziowieFifa.ts). VAR: Liga Narodów (regulamin UEFA Nations League 2026/27, art. 58 — VAR
// może być stosowany we wszystkich meczach), eliminacje europejskie (UEFA: od września 2021 w eliminacjach MŚ 2022, potem
// eliminacje i baraże EURO 2024), turnieje finałowe EURO i MŚ.
// MODEL GRY (oznaczony, docs/LUKI_P5.txt): przydział kategorii UEFA do rangi meczu kadry (UEFA nie publikuje reguły), brak VAR
// w meczach towarzyskich (zależy od gospodarza), VAR w turniejach finałowych ME U-21 i MŚ U-20, wybór federacji i osoby.
// ZASADA: tylko PRAWDZIWE osoby z oficjalnych list — bez generowanych nazwisk. Gdy lista nie podaje imiennie asystenta / 4. sędziego
// / VAR danej federacji, miejsce w zespole jest pokazane bez nazwiska („nazwisko nieopublikowane”). Dane osób, których brak
// w listach (data urodzenia, rok wpisu na listę FIFA), mają wartość null — luka w docs/LUKI_P5.txt.
// Twarze (pkt 42): osoba ma opcjonalne `twarzZdjecieId` (twarz z wzoru — parametry ze skanera zdjęcia na wolnej licencji, data/twarzeRealne; zdjęć w grze brak); brak — twarz z DNA.
import { DANE_OSOB_FIFA, SEDZIOWIE_FIFA_MS2026 } from "../../data/sedziowieFifa";
import { KRAJE_SWIATA, kodKraju } from "../generatorSwiataReprezentacji/kraje";
import { dnaOsoby, haszDna } from "../dna";
import { anonimUefa, nazwaOsobyUefa, obsadaUefa, sedziowieUefaWczytani, type ObsadaUefa, type OsobaUefa } from "./uefa";
import type { KategoriaUefa } from "../../data/sedziowieUefa";

/** Ranga meczu kadry → skąd sędzia. */
export type RangaKadry = "finaly-A" | "punkty-A" | "towarzyski-A" | "finaly-mlodziez" | "mlodziez" | "swiat-mlodziez";

/** Ranga z kategorii kadry i rodzaju rozgrywek (generatorReprezentacji/typy.ts: RodzajR). */
export function rangaMeczuKadry(kat: string, rodzaj: string): RangaKadry {
  if (kat === "A") {
    if (rodzaj === "EURO" || rodzaj === "MS" || rodzaj === "LN_KO") return "finaly-A";
    if (rodzaj === "TOW") return "towarzyski-A";
    return "punkty-A";
  }
  if (rodzaj === "MS_U20" || rodzaj === "MS_U17") return "swiat-mlodziez";
  if (rodzaj === "ME_U21" || rodzaj === "ME_U19" || rodzaj === "ME_U17") return "finaly-mlodziez";
  return "mlodziez";
}

/** Kategorie UEFA wg rangi (MODEL GRY). Liga Narodów: dywizje C/D — niższe kategorie. */
export function kategorieKadry(r: RangaKadry, faza: string): KategoriaUefa[] {
  if (r === "finaly-A") return ["Elite"];
  if (r === "punkty-A") return /Dywizj[ai] [CD]\b|Liga [CD]\b/.test(faza) ? ["First", "Second"] : ["Elite", "First"];
  if (r === "towarzyski-A") return ["First", "Second"];
  if (r === "finaly-mlodziez") return ["First", "Second"];
  return ["Second"];
}
/** VAR w meczu kadry: mecze o punkty kadry A i turnieje finałowe (oficjalnie), ME U-21 / MŚ U-20 (model). */
export function varWMeczuKadry(kat: string, rodzaj: string): boolean {
  if (kat === "A") return rodzaj !== "TOW";
  return rodzaj === "ME_U21" || rodzaj === "MS_U20";
}

const konfKraju = (n: string) => KRAJE_SWIATA.find((k) => k.kod === kodKraju(n))?.konf;
const nazwaKodu = (kod: string) => KRAJE_SWIATA.find((k) => k.kod === kod)?.n ?? kod;
/** P4/pkt 57b: data urodzenia i rok wpisu na listę FIFA z danych listy (Wikidane); brak — null. */
const daneOsobyFifa = (kod: string, x: [string, string]) => DANE_OSOB_FIFA[`${kod}|${x[0]} ${x[1]}`] ?? { urodzony: null, fifaOd: null };
const osobaFifa = (x: [string, string], kraj: string, funkcja: OsobaUefa["funkcja"], kod = ""): OsobaUefa => ({ imie: x[0], nazwisko: x[1], kraj, real: true, funkcja, dna: dnaOsoby("sedzia", `${x[0]} ${x[1]}|fifa:${kraj}`), twarzZdjecieId: null, ...daneOsobyFifa(kod, x) });

/** Zespół z federacji spoza UEFA — z listy MŚ 2026 (prawdziwe osoby); miejsca bez osoby na liście — bez nazwiska. */
function zespolFifa(kod: string, klucz: string, varM: boolean, nazwaR: string, etap: string, zajeci?: Set<string>): ObsadaUefa | undefined {
  const kraj = nazwaKodu(kod);
  const L = SEDZIOWIE_FIFA_MS2026[kod];
  if (!L?.g.length) return undefined;
  const h = haszDna(`kadra-fifa:${klucz}`);
  const uzyte = new Set<string>(zajeci ?? []);
  const wez = (o: OsobaUefa) => { uzyte.add(`${o.imie} ${o.nazwisko}`); return o; };
  const zListy = (l: [string, string][], salt: number, f: OsobaUefa["funkcja"]) => { const w = l.filter((x) => !uzyte.has(`${x[0]} ${x[1]}`)); return w.length ? wez(osobaFifa(w[(h >>> salt) % w.length], kraj, f, kod)) : undefined; };
  const glowny = zListy(L.g, 3, "sędzia"); if (!glowny) return undefined;
  const czwarty = zListy(L.g, 9, "sędzia") ?? anonimUefa(kraj, "4. sędzia");
  let varSedzia: OsobaUefa | undefined, avarSedzia: OsobaUefa | undefined;
  if (varM) { varSedzia = zListy(L.v, 11, "VAR") ?? anonimUefa(kraj, "sędzia VAR"); avarSedzia = zListy(L.v, 15, "VAR") ?? anonimUefa(kraj, "asystent VAR"); }
  const asystenci: [OsobaUefa, OsobaUefa] = [zListy(L.a, 5, "asystent") ?? anonimUefa(kraj, "asystent"), zListy(L.a, 7, "asystent") ?? anonimUefa(kraj, "asystent")];
  const zrodlo = "sędzia FIFA (lista MŚ 2026)";
  const opis = `${nazwaR} — ${etap}: ${zrodlo} (${kraj})`;
  return {
    glowny, asystenci, czwarty, varSedzia, avarSedzia, kraj, var: varM, opis,
    wynik: {
      glowny: nazwaOsobyUefa(glowny), styl: "normalny", asystenci: asystenci.map(nazwaOsobyUefa), techniczny: nazwaOsobyUefa(czwarty),
      var: varM, avar: varM, varSedzia: varSedzia ? nazwaOsobyUefa(varSedzia) : undefined, avarSedzia: avarSedzia ? nazwaOsobyUefa(avarSedzia) : undefined,
      klasa: `${zrodlo} — ${nazwaR}`, fifa: true, real: true, region: "międzynarodowy",
    },
  };
}

/** Neutralna federacja spoza UEFA z sędziami na liście MŚ 2026 (konfederacja `konf`, gdy podana). */
function neutralnaFifa(h: number, wykl: Set<string>, konf?: string): string | undefined {
  const zL = Object.keys(SEDZIOWIE_FIFA_MS2026).filter((k) => SEDZIOWIE_FIFA_MS2026[k].g.length && !wykl.has(k) && (!konf || KRAJE_SWIATA.find((x) => x.kod === k)?.konf === konf)).sort();
  return zL.length ? zL[h % zL.length] : undefined;
}

export interface MeczKadryDoObsady { kat: string; rodzaj: string; faza: string; nazwa: string; dom: string; gosc: string; neutralny?: boolean; klucz: string; zajeci?: Set<string> }

/**
 * Obsada meczu kadry (deterministyczna z `klucz`). undefined — listy UEFA jeszcze niewczytane (wołający spróbuje później).
 * Obie drużyny z UEFA (albo gospodarz z UEFA) — lista UEFA wg kategorii i rangi; MŚ — lista UEFA (Elite) albo lista MŚ 2026 spoza
 * Europy; gospodarz spoza Europy — neutralny sędzia FIFA jego konfederacji (lista MŚ 2026); MŚ U-20/U-17 — UEFA albo lista MŚ 2026.
 */
export function obsadaMeczuKadry(o: MeczKadryDoObsady): ObsadaUefa | undefined {
  if (!sedziowieUefaWczytani()) return undefined;
  const ranga = rangaMeczuKadry(o.kat, o.rodzaj);
  const varM = varWMeczuKadry(o.kat, o.rodzaj);
  const h = haszDna(`kadra:${o.klucz}`);
  const kD = konfKraju(o.dom), kG = konfKraju(o.gosc);
  const wykl = new Set([kodKraju(o.dom), kodKraju(o.gosc)].filter((x): x is string => !!x));
  const uefa = () => obsadaUefa({ rozgrywki: "LM", etap: o.faza, krajDom: o.dom, krajGosc: o.gosc, klucz: `kadra:${o.klucz}`, zajeci: o.zajeci, kategorie: kategorieKadry(ranga, o.faza), varMeczu: varM, nazwa: o.nazwa, tylkoRealni: true });
  const fifa = (konf?: string) => { const kod = neutralnaFifa(h >>> 3, wykl, konf); return kod ? zespolFifa(kod, o.klucz, varM, o.nazwa, o.faza, o.zajeci) : undefined; };
  if (o.rodzaj === "MS" && o.kat === "A") return h % 2 ? uefa() : fifa() ?? uefa(); // MŚ: sędziowie ze wszystkich konfederacji
  if (ranga === "swiat-mlodziez") return h % 2 ? uefa() : fifa() ?? uefa();
  if (kD === "UEFA" && kG === "UEFA") return uefa();
  const gosp = o.neutralny ? undefined : kD; // mecz z drużyną spoza Europy: o konfederacji obsady decyduje gospodarz
  if (!gosp || gosp === "UEFA") return uefa();
  return fifa(gosp) ?? fifa() ?? uefa();
}

/** Krótki opis zespołu sędziowskiego (zapowiedź / relacja meczu kadry). */
export function opisZespoluKadry(o: ObsadaUefa): string {
  const n = nazwaOsobyUefa;
  return `${n(o.glowny)} · asyst.: ${o.asystenci.map(n).join(", ")} · 4.: ${n(o.czwarty)}${o.varSedzia ? ` · VAR: ${n(o.varSedzia)}` : ""}${o.avarSedzia ? ` · AVAR: ${n(o.avarSedzia)}` : ""}`;
}
/** Wszystkie osoby zespołu (konflikty: ta sama osoba nie sędziuje dwóch meczów tego samego dnia). */
export const osobyZespolu = (o: ObsadaUefa) => [o.glowny, ...o.asystenci, o.czwarty, o.varSedzia, o.avarSedzia].filter((x): x is OsobaUefa => !!x && !x.anonim).map((x) => `${x.imie} ${x.nazwisko}`); // miejsca bez nazwiska nie blokują nikogo
/** Twarz sędziego (P8): w grze nie ma zdjęć — twarz zawsze z DNA; `wzor` = parametry twarzy wyliczone ze zdjęcia-wzoru
 *  (data/twarzeRealne, klucz = to samo DNA), które parametryTwarzy nakłada sam — portret, karta i mecz 3D tak samo. */
export const twarzSedziego = (o: { dna: number; twarzZdjecieId?: string | null }): { dna: number; wzor: boolean } => ({ dna: o.dna, wzor: !!o.twarzZdjecieId });
