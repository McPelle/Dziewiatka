// Oprawa meczu wg szczebla: od klasy B (małe boisko, ludzie przy barierce, sam sędzia i klubowi asystenci, ktoś nagrywa
// telefonem) po Ekstraklasę (pełna realizacja TV, VAR w centrum wideo, sędzia techniczny z elektroniczną tablicą,
// podający piłki, telebim). Korzysta z istniejących generatorów: generatorSedziow/zasady (skład obsady ze źródłem),
// generatorTransmisji/media (kto transmituje), obsadaSedziowska (sam sędzia w A/B/C) — NIE duplikuje ich reguł.
//
// Realia (źródła tylko w kodzie, nigdy w UI):
// • IFAB Przepisy Gry, Przepis 1: boisko 90–120 × 45–90 m; mecze międzynarodowe 100–110 × 64–75 m.
// • Podręcznik licencyjny PZPN (Ekstraklasa/I liga): boisko 105 × 68 m, podgrzewana murawa, oświetlenie (min. 1200/800 lx),
//   tablica wyników, strefa dla mediów; II liga — oświetlenie i boisko min. 100 × 64 m.
// • Konwencja Sędziowska PZPN zał. 5/6 i komunikaty obsad — techniczny E/I/II liga, VAR/AVAR E i I liga (generatorSedziow/zasady.ts).
// • Postanowienia PZPN do Przepisów Gry art. 6 pkt 10 — klubowi asystenci przy braku związkowych (A/B/C).
// • Od 2026/27 VAR/AVAR pracują w centrum VAR PZPN (zasady.ts).
// • Protokół zawodów — elektroniczny w systemie Extranet PZPN (wszystkie szczeble seniorskie ZPN).
import { haszDna } from "../dna";
import { szczebelPoziomu, tylkoSedziaGlowny, type Szczebel } from "../obsadaSedziowska";
import { skladObsady, rundaPP } from "../generatorSedziow/zasady";
import { mediumMeczu } from "../generatorTransmisji/media";
import type { Medium } from "../generatorTransmisji/typy";
import type { StanGry } from "../types";
import type { OprawaSzczebla, PoziomGrafiki } from "./typy";

const WYMIARY: Record<Szczebel, [[number, number], [number, number]]> = {
  // [dł. min–max], [szer. min–max]
  ekstraklasa: [[105, 105], [68, 68]], "1liga": [[105, 105], [68, 68]], "2liga": [[100, 105], [64, 68]], "3liga": [[100, 105], [64, 68]],
  "4liga": [[98, 105], [62, 68]], "5liga": [[96, 105], [60, 68]], okregowa: [[96, 105], [58, 68]], A: [[94, 102], [55, 65]], B: [[90, 100], [50, 62]], C: [[90, 98], [48, 60]],
};
const GRAFIKA: Record<Medium, PoziomGrafiki> = { tv: "pelna", region: "regionalna", stream: "stream", kibic: "amatorska", radio: "brak", tekst: "brak" };
const KAMERY: Record<Medium, number> = { tv: 18, region: 8, stream: 3, kibic: 1, radio: 0, tekst: 0 };
const CENTRALNY = (sz: Szczebel) => sz === "ekstraklasa" || sz === "1liga" || sz === "2liga" || sz === "3liga";
const ZPN_WYZSZY = (sz: Szczebel) => sz === "4liga" || sz === "5liga" || sz === "okregowa";
const liczba = (n: number) => n.toLocaleString("pl-PL");

export interface OpcjeOprawy { domId: string; goscId: string; poziom?: number; puchar?: string; widzowie?: number; medium?: Medium; spoleczni?: boolean }

/** Profil oprawy meczu (deterministyczny: ten sam mecz — ten sam profil). */
export function oprawaSzczebla(s: StanGry, o: OpcjeOprawy): OprawaSzczebla {
  const kd = s.kluby[o.domId], kg = s.kluby[o.goscId];
  const poziom = o.poziom ?? Math.min(kd?.poziom ?? 9, kg?.poziom ?? 9);
  const sz = szczebelPoziomu(s, poziom);
  const h = haszDna(`oprawa:${o.domId}`);
  const pp = o.puchar && !/sparing|towarzysk/i.test(o.puchar) ? (/Puchar Polski|Superpuchar/i.test(o.puchar) ? "polski" as const : /puchar/i.test(o.puchar) ? "woj" as const : undefined) : undefined;
  const sklad = skladObsady(sz, pp, pp === "polski" ? rundaPP(o.puchar) : undefined);
  const sparing = !!o.puchar && /sparing|towarzysk/i.test(o.puchar);
  // boisko: wymiary z przedziału szczebla obiektu gospodarza (jego liga, nie rywala)
  const szDom = szczebelPoziomu(s, kd?.poziom ?? poziom);
  const [[dl0, dl1], [sz0, sz1]] = WYMIARY[szDom];
  const dl = dl0 + (h % (dl1 - dl0 + 1)), szer = sz0 + ((h >>> 8) % (sz1 - sz0 + 1));
  const naw = kd?.murawa ?? (CENTRALNY(szDom) && szDom !== "3liga" ? "podgrzewana" : "naturalna");
  const boisko = { dl, szer, nawierzchnia: naw, opis: `${dl} × ${szer} m, ${naw === "sztuczna" ? "sztuczna murawa" : naw === "podgrzewana" ? "naturalna murawa z podgrzewaniem" : "naturalna trawa"}` };
  // trybuny i widownia
  const poj = kd?.pojemnosc ?? 300;
  const nisko = szDom === "B" || szDom === "C" || szDom === "A";
  const rodzaj: OprawaSzczebla["trybuny"]["rodzaj"] = nisko ? (poj >= 300 ? "lawki" : "brak") : poj >= 8000 ? "stadion" : poj >= 1000 ? "trybuna_glowna" : poj >= 200 ? "lawki" : "brak";
  const zadaszenie = rodzaj === "stadion" || (rodzaj === "trybuna_glowna" && h % 3 === 0);
  const trybOpis = rodzaj === "stadion" ? (poj >= 15000 ? "stadion z zadaszonymi trybunami dookoła boiska" : "stadion z trybunami po obu stronach boiska") :
    rodzaj === "trybuna_glowna" ? `trybuna główna${zadaszenie ? " z daszkiem" : ""} wzdłuż boiska, za bramkami wał ziemny` :
    rodzaj === "lawki" ? "kilka rzędów ławek i krzesełek na nasypie wzdłuż linii bocznej" : "brak trybun — kibice stoją przy barierce wzdłuż boiska";
  const w = o.widzowie ?? -1;
  const widownia = w === 0 ? "mecz bez publiczności" : w < 0 ? (nisko ? "kilkudziesięciu kibiców przy barierce" : "kibice na trybunach") :
    w < 60 ? `garstka widzów (ok. ${w}) — rodziny zawodników, działacze, kilku stałych bywalców` : w < 300 ? `ok. ${liczba(w)} widzów — sami swoi, wszyscy się znają` :
    w < 2000 ? `ok. ${liczba(w)} widzów` : w >= poj * 0.95 ? `komplet — ${liczba(w)} widzów` : `${liczba(w)} widzów`;
  // media: z generatora transmisji (puchar może wymusić stację rundy)
  const medium = o.medium ?? (sparing ? (CENTRALNY(sz) ? "stream" : "kibic") : mediumMeczu(s, o.domId, o.goscId));
  const grafika = GRAFIKA[medium];
  // sędziowie
  const klubowi = o.spoleczni ?? (sklad.mozliwiKlubowi && tylkoSedziaGlowny(s, poziom));
  // telebim: Ekstraklasa od 10 tys. miejsc, 1. Liga na dużych stadionach (≥ 15 tys.) i każdy obiekt z kupionym telebimem (obiekty klubu)
  const tablica = (szDom === "ekstraklasa" && poj >= 10000) || (szDom === "1liga" && poj >= 15000) || (kd?.obiekty?.telebim ?? 0) > 0 ? "telebim" : CENTRALNY(szDom) || poj >= 2000 ? "elektroniczna" : nisko && szDom !== "A" ? (h % 4 === 0 ? "reczna" : "brak") : "reczna";
  const tablicaZmian = sklad.techniczny ? "elektroniczna" : CENTRALNY(sz) || ZPN_WYZSZY(sz) ? "reczna" : "brak";
  const podajacy = sz === "ekstraklasa" ? 12 : sz === "1liga" ? 8 : sz === "2liga" ? 6 : sz === "3liga" ? 4 : ZPN_WYZSZY(sz) ? 2 : 0;
  const fotoreporterzy = sz === "ekstraklasa" ? 12 + (h % 9) : sz === "1liga" ? 5 + (h % 3) : sz === "2liga" ? 3 : sz === "3liga" ? 2 : ZPN_WYZSZY(sz) ? 1 : (h % 3 === 0 ? 1 : 0);
  const lawki = CENTRALNY(szDom) ? (szDom === "ekstraklasa" || szDom === "1liga" ? "wiaty z podgrzewanymi fotelami" : "zadaszone wiaty z krzesełkami") : ZPN_WYZSZY(szDom) ? "proste wiaty z ławką" : "drewniane ławki, często bez zadaszenia";
  const szatnie = CENTRALNY(szDom) ? "szatnie z rozgrzewalnią, salą odnowy i pokojem kontroli antydopingowej" : ZPN_WYZSZY(szDom) ? "szatnie w budynku klubowym, prysznice, pokój sędziów" : "szatnie w budynku klubowym albo kontenerze — prysznic bywa jeden na dwie drużyny";
  const protokol = CENTRALNY(sz) ? "elektroniczny protokół meczowy (sędzia i kierownicy drużyn)" : "protokół w Extranecie — sędzia uzupełnia go po meczu, kierownicy wpisują składy przed gwizdkiem";
  const oswietlenie = kd?.oswietlenie ?? poziom <= 3;
  const op: OprawaSzczebla = {
    szczebel: sz, boisko, trybuny: { rodzaj, opis: trybOpis, zadaszenie }, widownia, medium, grafika, kamery: KAMERY[medium],
    var: sklad.var, avar: sklad.avar, techniczny: sklad.techniczny, asystenci: klubowi ? "klubowi" : "zwiazkowi", deleguje: sklad.kto,
    delegat: CENTRALNY(sz) || ZPN_WYZSZY(sz) || pp === "polski", obserwator: !nisko || szDom === "A",
    tablica, tablicaZmian, spiker: !nisko || poj >= 500, podajacy, fotoreporterzy, lawki, szatnie, protokol, oswietlenie, linie: [],
  };
  op.linie = linieOprawy(op, h, sparing);
  return op;
}

/** Linijki relacji przed pierwszym gwizdkiem — inne słowa na różnych obiektach (wariant z hasza gospodarza). */
function linieOprawy(o: OprawaSzczebla, h: number, sparing: boolean): string[] {
  const v = (t: string[]) => t[h % t.length];
  const out: string[] = [];
  out.push(`📐 Boisko ${o.boisko.opis}; ${o.trybuny.opis}.`);
  if (o.grafika === "pelna") out.push(v([
    `📺 Pełna realizacja telewizyjna: ${o.kamery} kamer, w tym kamery przy liniach spalonego i nad bramkami. ${o.var ? "VAR i AVAR pracują w centrum wideo — każdą sporną sytuację mogą sprawdzić na powtórkach." : ""}`,
    `📺 Wozy realizacyjne pod stadionem, ${o.kamery} kamer i grafika na żywo. ${o.var ? "Sędziowie VAR śledzą mecz z centrum wideo." : ""}`,
  ]));
  else if (o.grafika === "regionalna") out.push(`📺 Transmisja regionalna: ${o.kamery} kamer, prosta grafika z wynikiem i zegarem${o.var ? "; VAR w centrum wideo" : ""}.`);
  else if (o.grafika === "stream") out.push(v([`💻 Klub transmituje mecz w internecie — ${o.kamery} kamery na rusztowaniu przy trybunie, komentarz z budki.`, `💻 Stream klubowy: kamera na podnośniku przy linii środkowej, druga za bramką.`]));
  else if (o.grafika === "amatorska") out.push(v(["📱 Telewizji nie ma — jeden z kibiców nagrywa mecz telefonem z nasypu.", "📱 Kamer brak; mecz nagrywa telefonem syn kierownika drużyny — film trafi wieczorem na profil klubu."]));
  else if (o.medium === "radio") out.push(v(["📻 Obrazu z tego meczu nie będzie — relację prowadzi lokalne radio, reporter siedzi na trybunie z mikrofonem.", "📻 Kamer brak — mecz opisuje na żywo lokalne radio, wyniki z innych boisk co kwadrans."]));
  else out.push(v(["📝 Bez kamer: wynik i strzelców poda profil klubu, minuta po minucie.", "📝 Transmisji nie ma — relację tekstową prowadzi na profilu klubu jeden z działaczy, ze zdjęciami z telefonu."]));
  if (o.techniczny) out.push(`🧑‍⚖️ Przy linii środkowej sędzia techniczny z elektroniczną tablicą; ${o.delegat ? "na trybunie delegat meczowy" : ""}${o.obserwator ? " i obserwator oceniający pracę sędziów" : ""}.`.replace(/; \./, "."));
  else if (o.asystenci === "zwiazkowi" && o.szczebel !== "A" && o.szczebel !== "B" && o.szczebel !== "C") out.push(`🧑‍⚖️ Sędzia i dwóch asystentów z kolegium, bez sędziego technicznego — zmiany ${o.tablicaZmian === "reczna" ? "kierownik drużyny pokazuje na ręcznej tabliczce z numerami" : "sygnalizuje sędzia"}.`);
  if (o.podajacy > 0) out.push(`⚽ Za liniami ${o.podajacy} podających piłki${o.podajacy >= 8 ? " — system wielu piłek, gra wznawia się w sekundę" : ""}.`);
  else if (!sparing) out.push(v(["⚽ Podających piłki brak — gdy piłka wyleci za płot, biegnie po nią rezerwowy.", "⚽ Zapasowe piłki leżą przy ławkach; te za siatką przynoszą dzieciaki."]));
  if (o.tablica === "telebim") out.push("🖥 Telebim pokazuje wynik, zegar i powtórki (bez kontrowersyjnych sytuacji — tak każe regulamin).");
  else if (o.tablica === "reczna") out.push("🔢 Wynik na ręcznej tablicy — cyfry zmienia chłopak z klubu.");
  else if (o.tablica === "brak") out.push("🔢 Tablicy wyników nie ma — kto chce znać czas, patrzy na zegarek.");
  out.push(`🗂 ${o.protokol[0].toUpperCase()}${o.protokol.slice(1)}.`);
  return out.map((t) => t.replace(/\s+/g, " ").trim());
}

/** Krótki opis oprawy (jedna linia) — do analizy po meczu i UI. */
export function opisOprawy(o: OprawaSzczebla): string {
  const g = { pelna: "pełna realizacja TV", regionalna: "telewizja regionalna", stream: "stream klubowy", amatorska: "nagranie kibica", brak: "bez transmisji wideo" }[o.grafika];
  return `${o.boisko.dl}×${o.boisko.szer} m · ${g}${o.var ? " · VAR" : ""}${o.techniczny ? " · sędzia techniczny" : ""}${o.asystenci === "klubowi" ? " · klubowi asystenci" : ""}`;
}
