// Generator opraw: rodzaj (wg siły sceny, liczby kibiców w sektorze, pogody i okazji), motyw (herb, rok założenia,
// przydomek, miasto, region, nazwa klubu, legenda), hasło (hasla.ts), układ barw i pełny opis warstw dla renderera 3D.
// Każda oprawa ma podpis zapamiętywany w s.oprawyUzyte — klub nigdy nie pokazuje dwa razy tej samej — a od łatki 1.10 także
// hasz projektu w s.trybunyKibicow.hasze (trybunyKibicow/straznik.ts): żadne dwie oprawy w całej grze nie są identyczne.
// Skala od małej (malowany transparent w klasie C) do wielkiej (Ekstraklasa, derby, puchary: sektorówka, kartoniada, sztandary).
import { barwyKlubu } from "../../data/barwy";
import type { RodzajOprawy, UkladBarw } from "../oprawy";
import type { Klub, StanGry } from "../types";
import { haslo, rdzenHasla, slotyKlubu, ustawMiasta } from "./hasla";
import { haslaMotywu } from "./motywyKlubow";
import { Los } from "./los";
import { barwyMsc, czysc, kolorM, lp } from "./tekst";
import { tozsamosc, type Motyw, type TozsamoscKlubu } from "./tozsamosc";
import { rangaMeczu, ulozPokaz } from "./pokazPiro";
import { odciskSceny, opisSceny, stylZPodpisu, wielkaScena } from "./scena";
import { zaPodobna } from "../trybunyKibicow/podobienstwo";
import type { Okazja, OprawaGen, OprawaRender, WarstwaOprawy } from "./typy";
import { imieINazwisko } from "../odmiana";
import { zapewnijTrybuny } from "../trybunyKibicow/stan";
import { haszProjektu, projektZajety, zarezerwujProjekt } from "../trybunyKibicow/straznik";
import { nazwaGrupyNaFlage } from "../kibiceRelacje/siec";

const duzaL = (t: string) => t[0].toUpperCase() + t.slice(1);
export const NAZWA_RODZAJU_GEN: Record<RodzajOprawy, string> = {
  sektorowka: "sektorówka", kartoniada: "kartoniada", flagi_na_kijach: "flagi na kijach", folie: "folie w barwach", transparent_malowany: "malowany transparent",
  dwupoziomowa: "oprawa dwupoziomowa", szaliki: "choreografia z szalikami", pirotechniczna: "pokaz pirotechniczny",
};
const UKLADY: UkladBarw[] = ["pasy_pion", "pasy_poziom", "szachownica", "ukos", "promienie", "srodek", "fale"];
/** Układ barw: [mianownik, dopełniacz]. */
const OPIS_UKLADU: Record<UkladBarw, [string, string]> = { pasy_pion: ["pionowe pasy", "pionowych pasów"], pasy_poziom: ["poziome pasy", "poziomych pasów"], szachownica: ["szachownica", "szachownicy"], ukos: ["ukośne pasy", "ukośnych pasów"], promienie: ["promienie od środka", "promieni rozchodzących się od środka"], srodek: ["szeroki pas przez środek", "szerokiego pasa przez środek"], fale: ["fale", "fal"] , polowy: ["dwa poziome pola", "dwóch poziomych pól"] };

export interface OpcjeOprawy {
  sektor: "gospodarzy" | "gosci"; kibice: number; /* ilu kibiców w sektorze */ pogoda?: string; rywal: Klub; okazja: Okazja; tenSamOsrodek?: boolean; licznik?: number; budzet?: number /* 0–1 */; /** RV1: mniejszy klub gości w pucharze rywala z wyższej ligi — całe miasto pomaga przy oprawie */ swieto?: boolean;
}

/** Finał: pokaz prawie zawsze (G38). Ta sama reguła w meczu gracza i w meczach świata. */
const szansaFinalu = (tz: TozsamoscKlubu, okazja: Pick<Okazja, "opis">): number => (/^finał/i.test(okazja.opis ?? "") ? tz.sila * 0.8 : 0);
/** Szansa pirotechniki w oprawie danego rodzaju (race, stroboskopy, dym) — jedna reguła dla projektu oprawy i dla kar. */
export function szansaPirotechnikiRodzaju(rodzaj: RodzajOprawy, tz: TozsamoscKlubu, okazja: Okazja["typ"]): number {
  return rodzaj === "pirotechniczna" ? 1 : tz.sila * (okazja === "derby" ? 0.55 : okazja === "jubileusz" || okazja === "awans" || okazja === "mistrzostwo" ? 0.45 : okazja === "pamiec" ? 0.05 : 0.2);
}
/** 2.1.25: szansa, że oprawa w tym slocie będzie z pirotechniką — wartość oczekiwana po losowaniu rodzaju z tych samych wag
 *  co generujOprawe (bez projektowania i bez rejestru „oprawyUzyte”). Dla kar w meczach świata. */
export function szansaPirotechnikiOprawy(s: StanGry, k: Klub, o: OpcjeOprawy): number {
  const tz = tozsamosc(s, k); const w = wagiRodzajow(tz, o); const suma = w.reduce((a, [, x]) => a + Math.max(0, x), 0);
  if (suma <= 0) return 0;
  return w.reduce((a, [r, x]) => a + Math.max(0, x) / suma * Math.max(szansaPirotechnikiRodzaju(r, tz, o.okazja.typ), szansaFinalu(tz, o.okazja)), 0);
}
/** Ile „stać” scenę na daną formę oprawy (wagi rodzajów). */
function wagiRodzajow(tz: TozsamoscKlubu, o: OpcjeOprawy): [RodzajOprawy, number][] {
  const n = o.kibice, sila = Math.min(1, tz.sila + (o.swieto ? 0.25 : 0)), gosc = o.sektor === "gosci";
  const duza = !!o.swieto || ["derby", "jubileusz", "pozegnanie_legendy", "awans", "mistrzostwo", "zgoda"].includes(o.okazja.typ);
  const mokro = o.pogoda === "deszcz" || o.pogoda === "sztorm" || o.pogoda === "snieg", wiatr = o.pogoda === "wiatr" || o.pogoda === "sztorm";
  const w: [RodzajOprawy, number][] = [
    ["transparent_malowany", n >= 1500 && sila > 0.5 ? (duza ? 0.6 : 1.4) : 3 + (sila < 0.2 ? 4 : 0)], // wielki młyn: sam transparent to dodatek, nie oprawa
    ["szaliki", 2 + (o.pogoda === "mroz" || o.pogoda === "snieg" ? 2 : 0)],
    ["flagi_na_kijach", n >= 25 ? 2.5 : 0.5],
    ["folie", n >= 150 && sila > 0.2 ? 2 * (wiatr ? 0.4 : 1) : 0],
    ["kartoniada", n >= (gosc ? 250 : 300) && sila > 0.25 && !gosc ? 2.5 * (mokro ? 0.35 : 1) : 0],
    ["sektorowka", n >= (gosc ? 150 : 350) && sila > (gosc ? 0.35 : 0.28) ? (duza ? 4 : 2.5) * (wiatr ? 0.6 : 1) : 0],
    ["dwupoziomowa", n >= 1500 && sila > 0.55 && duza && !gosc ? 2.5 : 0],
    ["pirotechniczna", sila > 0.15 ? (gosc ? 1.6 : 1) * (o.okazja.typ === "derby" ? 1.8 : o.okazja.typ === "pamiec" || o.okazja.typ === "pozegnanie_legendy" ? 0.2 : 0.7) * Math.min(1, sila * 1.5) : 0.1],
  ];
  return w;
}

/** Motyw dopasowany do okazji. */
function motywOkazji(L: Los, tz: TozsamoscKlubu, ok: Okazja, rywal: Klub, obce: ReadonlyMap<string, number> = new Map(), swoje: readonly string[] = []): Motyw {
  const z = (emoji: string, opis: string, ksztalt: Motyw["ksztalt"], zrodlo: Motyw["zrodlo"] = "okazja"): Motyw => ({ emoji, opis, ksztalt, zrodlo });
  const pierw = (zr: Motyw["zrodlo"]) => tz.motywy.filter((m) => m.zrodlo === zr);
  switch (ok.typ) {
    case "jubileusz": return L.jeden([z("🎂", `wielka liczba „${ok.lat ?? tz.wiek ?? ""}” i tort ze świeczkami w barwach`, "liczba"), ...(tz.rok ? [z("📅", `daty „${tz.rok}–${tz.rok + (ok.lat ?? 0)}” nad herbem`, "liczba")] : []), ...pierw("herb")]);
    case "pozegnanie_legendy": return L.jeden([z("👕", ok.legenda?.numer ? `koszulka z numerem ${ok.legenda.numer} i nazwiskiem ${ok.legenda.nazwisko}` : `koszulka z nazwiskiem ${ok.legenda?.nazwisko}`, "postac", "legenda"), z("🧑", `portret legendy (${ok.legenda?.imie} ${ok.legenda?.nazwisko}) w kapitańskiej opasce`, "postac", "legenda")]);
    case "awans": case "mistrzostwo": return L.jeden([z("🏆", "puchar uniesiony nad głowami piłkarzy", "puchar"), z("📈", "strzała w górę przez szczeble ligowej tabeli", "gwiazda"), z("⭐", "gwiazda nad herbem", "gwiazda")]);
    case "pamiec": return z("🕯", "znicz i puste krzesełko w młynie", "znicz");
    case "zgoda": return L.jeden([z("🤝", `splecione szaliki obu klubów (${tz.K} i ${rywal.nazwa.split(" ")[0]})`, "szalik"), z("🫂", "dwóch kibiców w barwach obu klubów, ramię w ramię", "postac")]);
    case "koniec_sezonu": return L.jeden([z("🙌", "kibice z rękami w górze — „Dziękujemy”", "postac"), ...pierw("herb")]);
    default: {
      const wagi: [Motyw, number][] = tz.motywy.map((m) => [m, (m.zrodlo === "klub" ? 6 : m.zrodlo === "herb" ? 1.6 : m.zrodlo === "rok" ? 0.8 : m.zrodlo === "przydomek" ? 0.8 : m.zrodlo === "nazwa" ? 4 : m.zrodlo === "miasto" ? 0.8 : m.zrodlo === "region" ? 0.5 : 0.25) / (1 + 3 * (m.zrodlo === "herb" || m.zrodlo === "rok" ? 0 : obce.get(m.opis) ?? 0)) / (1 + 2 * swoje.filter((x) => x.split("|")[1] === m.opis).length)]);
      return L.wazony(wagi);
    }
  }
}

const kontrast = (hex: string) => { const h = hex.replace("#", "").padEnd(6, "0"); const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16); return r * 0.3 + g * 0.59 + b * 0.11 > 150 ? "#111111" : "#ffffff"; };

/** Warstwy płótna dla renderera. */
function warstwy(L: Los, rodzaj: RodzajOprawy, uklad: UkladBarw, kol: string[], motyw: Motyw, glowne: string, tz: TozsamoscKlubu, ok: Okazja, kibice: number): { w: WarstwaOprawy[]; animacja: OprawaRender["animacja"] } {
  const w: WarstwaOprawy[] = [];
  const tekstKol = kontrast(kol[0]);
  const czcionka = L.jeden(["blok", "blok", "gotyk", "szablon", "pismo"] as const);
  const motywW = (x: number, y: number, r: number): WarstwaOprawy => motyw.ksztalt === "herb" ? { typ: "herb", x, y, rozmiar: r } : motyw.ksztalt === "liczba" && (ok.lat || tz.rok) ? { typ: "liczba", tekst: String(ok.typ === "jubileusz" ? ok.lat : tz.rok), x, y, wys: r, kolor: kol[1], obrys: tekstKol } : { typ: "motyw", ksztalt: motyw.ksztalt, emoji: motyw.emoji, opis: motyw.opis, x, y, rozmiar: r, kolor: kol[1], obrys: tekstKol };
  switch (rodzaj) {
    case "kartoniada": {
      const kolumny = Math.max(20, Math.min(90, Math.round(Math.sqrt(kibice) * 1.6))), wiersze = Math.max(8, Math.min(30, Math.round(kolumny / 3)));
      const wzor = motyw.ksztalt === "liczba" ? "liczba" : motyw.ksztalt === "herb" ? "herb" : motyw.ksztalt === "serce" ? "serce" : L.jeden(["pasy", "napis", "szachownica", "napis"] as const);
      const nap = L.tasuj([tz.K, tz.przydomek, tz.miasto, tz.rok ? String(tz.rok) : undefined].filter((x): x is string => !!x && x.length <= 12)), slowo = nap[0] ?? tz.K.slice(0, 12); // OP1: kartony raz mówią nazwę, raz miasto, przydomek albo rok, zawsze na innym układzie pól
      w.push({ typ: "kartony", kolumny, wiersze, wzor, kolory: kol, tekst: wzor === "napis" ? slowo.toUpperCase() : wzor === "liczba" ? String(ok.lat ?? tz.rok ?? "") : undefined, ...(wzor === "napis" || wzor === "liczba" ? { pole: L.int(12, 21) } : {}) });
      return { w, animacja: "podnies" };
    }
    case "folie": w.push({ typ: "tlo", uklad, kolory: kol }, { typ: "folie", kolory: kol, blysk: L.zakres(0.3, 0.9) }, { typ: "napis", tekst: glowne, x: 0.5, y: 0.5, wys: 0.18, kolor: tekstKol, tlo: "rgba(0,0,0,0.35)", czcionka }); return { w, animacja: "faluj" };
    case "flagi_na_kijach": w.push({ typ: "flagi", ile: Math.max(6, Math.min(400, Math.round(kibice / 5))), kolory: kol, machanie: L.zakres(0.5, 1) }); if (glowne) w.push({ typ: "napis", tekst: glowne, x: 0.5, y: 0.5, wys: 0.42, kolor: tekstKol, czcionka }); return { w, animacja: "machaj" };
    case "szaliki": w.push({ typ: "szaliki", kolory: kol, uklad: L.jeden(["rozpiete", "kreci", "w_gorze"] as const) }); if (glowne) w.push({ typ: "napis", tekst: glowne, x: 0.5, y: 0.5, wys: 0.42, kolor: tekstKol, czcionka }); return { w, animacja: "machaj" };
    case "transparent_malowany": w.push({ typ: "tlo", uklad: L.jeden(["srodek", "pasy_poziom", "srodek"] as const), kolory: kol }, { typ: "napis", tekst: glowne, x: 0.5, y: 0.5, wys: 0.42, kolor: tekstKol, czcionka: L.jeden(["pismo", "szablon", "blok"] as const) }); return { w, animacja: "statyczna" };
    case "dwupoziomowa": {
      w.push({ typ: "tlo", uklad, kolory: kol }, motywW(0.5, 0.33, 0.55), { typ: "napis", tekst: glowne, x: 0.5, y: 0.68, wys: 0.12, kolor: tekstKol, tlo: "rgba(0,0,0,0.3)", czcionka });
      w.push({ typ: "kartony", kolumny: 60, wiersze: 10, wzor: L.jeden(["pasy", "szachownica"] as const), kolory: kol });
      return { w, animacja: "rozwin_od_dolu" };
    }
    case "pirotechniczna": w.push({ typ: "tlo", uklad: "srodek", kolory: ["#151515", kol[0]] }, { typ: "napis", tekst: glowne, x: 0.5, y: 0.5, wys: 0.3, kolor: "#ffffff", czcionka: "szablon" }); return { w, animacja: "statyczna" };
    default: { // sektorówka
      const uk = L.jeden(["srodek", "lewo", "dwa"] as const);
      w.push({ typ: "tlo", uklad, kolory: kol });
      if (uk === "srodek") w.push(motywW(0.5, 0.45, 0.7));
      else if (uk === "lewo") w.push(motywW(0.17, 0.5, 0.75));
      else w.push(motywW(0.13, 0.5, 0.6), motywW(0.87, 0.5, 0.6));
      w.push({ typ: "napis", tekst: glowne, x: uk === "lewo" ? 0.6 : 0.5, y: uk === "srodek" ? 0.86 : 0.5, wys: uk === "srodek" ? 0.11 : 0.18, kolor: tekstKol, tlo: "rgba(0,0,0,0.35)", czcionka });
      return { w, animacja: "rozwin_od_dolu" };
    }
  }
}

/** Krótka etykieta okazji do nawiasu w relacji. */
export function etykieta(ok: Okazja): string {
  switch (ok.typ) {
    case "derby": return /ryzyka|kosa|zerwana/i.test(ok.opis) ? "mecz podwyższonego ryzyka" : /^Derby/.test(ok.opis) ? ok.opis.replace(/\s*\(wyjazd\)$/, "") : "derby";
    case "zgoda": return "mecz przyjaźni";
    case "jubileusz": return ok.lat ? `${ok.lat}-lecie klubu` : "jubileusz klubu";
    case "awans": return "świętowanie awansu";
    case "mistrzostwo": return "fetowanie mistrzostwa";
    case "pozegnanie_legendy": return ok.legenda ? `pożegnanie: ${imieINazwisko(ok.legenda)}` : "pożegnanie legendy";
    case "pamiec": return "pamięci zmarłego kibica";
    case "start_sezonu": return "pierwszy mecz sezonu";
    case "koniec_sezonu": return "ostatni mecz sezonu u siebie";
    case "puchar": return "mecz pucharowy";
    case "wielki_mecz": return "wielki mecz";
    default: return ok.opis;
  }
}

/** Zdanie do relacji o oprawie (różne konstrukcje). */
function opisOprawy(L: Los, rodzaj: RodzajOprawy, uklad: UkladBarw, kol: string[], motyw: Motyw, glowne: string, pas: string | undefined, pir: OprawaRender["pirotechnika"], ok: Okazja, kibice: number, gosc: boolean): string {
  const b = barwyMsc(kol); // „bordowo-złotych”
  const h = `„${glowne}”`;
  const m = motyw.opis;
  const [uM, uD] = OPIS_UKLADU[uklad];
  const gdzie = gosc ? "klatką gości" : "młynem", sek = gosc ? "klatka" : "trybuna";
  const tworzy: Record<RodzajOprawy, string[]> = {
    sektorowka: [`Nad ${gdzie} rozwija się sektorówka w ${b} barwach — na tle ${uD} motyw: ${m}; hasło ${h}`, `Sektorówka przykrywa ${gosc ? "sektor gości" : "cały młyn"}: ${m}, pod spodem ${h}`, `Z dołu trybuny ${gosc ? "goście wciągają" : "kibice wciągają"} ogromne płótno w ${b} barwach (${uM}) — ${m} i napis ${h}`],
    kartoniada: [`Kartoniada na ${kibice >= 2000 ? "kilka tysięcy" : "kilkaset"} kartonów w ${b} barwach (${uM}) — na środku: ${m}`, `Na sygnał gniazdowego ${sek} podnosi kartony w ${b} barwach; na kartonach: ${m}`, `Kartoniada: ${uM} w ${b} barwach, a w środku ${m}`],
    flagi_na_kijach: [`Las flag na kijach w ${b} barwach — cały sektor faluje`, `Kilkaset flag na kijach w ${b} barwach, nad nimi transparent ${h}`, `Flagi na kijach w górę — ${sek} mieni się ${b.replace(/ych$/, "ymi").replace(/ich$/, "imi")} barwami`],
    folie: [`Folie w ${b} barwach migoczą w świetle, przez środek transparent ${h}`, `${duzaL(sek)} przykryta foliami (${uM} w ${b} barwach), hasło ${h}`],
    transparent_malowany: [`Ręcznie malowany transparent: ${h}`, `Na płocie zawisa nowy, malowany przez kibiców transparent ${h}`, `Chłopaki rozwijają na barierce transparent ${h} — widać, że malowany po nocach`],
    dwupoziomowa: [`Oprawa dwupoziomowa: u góry sektorówka (${m}), u dołu kartoniada w ${b} barwach i napis ${h}`, `Dwa piętra oprawy — sektorówka z motywem (${m}), pod nią kartony w ${b} barwach; hasło ${h}`],
    szaliki: [`Szaliki rozpięte nad głowami — ${gosc ? "cała klatka" : "cała trybuna"} w ${b} barwach`, `Choreografia z szalikami: kręcą się nad głowami, ${sek} śpiewa ${h}`],
    pirotechniczna: [`Pokaz pirotechniczny: ${pir?.race ?? 0} ${lp(pir?.race ?? 0, "raca", "race", "rac")} naraz, dym w ${b} barwach, transparent ${h}`, `${duzaL(sek)} znika w czerwonym blasku rac i świec dymnych, na płocie ${h}`],
  };
  let t = L.jeden(tworzy[rodzaj]);
  if (pas && rodzaj !== "transparent_malowany") t += L.jeden([`; pod spodem transparent „${pas}”`, `, a na dole pas „${pas}”`]);
  if (pir && rodzaj !== "pirotechniczna") t += L.jeden([`. Na koniec ${pir.fajerwerki ? "fajerwerki nad trybuną i " : ""}${pir.race} ${lp(pir.race, "raca", "race", "rac")}${pir.stroboskopy ? " i stroboskopy" : ""}`, `. Gdy płótno opada, odpalone zostają ${pir.fajerwerki ? "fajerwerki, potem " : ""}race (${pir.race})${pir.dym ? ` i ${pir.dym} dym` : ""}`]);
  const ok2 = ok.typ === "prezentacja" ? "" : ` (${etykieta(ok)})`;
  if (!glowne) t = t.replace(/(?:[,;]? ?(?:a |i )?(?:pod spodem |przez środek |nad nimi )?(?:transparent |hasło |i napis |napis |i )?)„”(?= |,|;|\.|$)/g, ""); // oprawa bez hasła: sam obraz
  return czysc(`${t}${ok2}.`);
}

/** Łatka 1.10: skala oprawy — od małej (transparent na płocie w klasie C) do wielkiej (Ekstraklasa, derby, puchary). */
/** Liczby używane jako szyfry skrajnych ugrupowań (14, 18, 28, 88, 1488…) nigdy nie trafiają do opisu opraw. */
const bezLiczbZnakow = (n: number) => ([14, 18, 28, 88, 148, 188, 1488].includes(n) ? n + 1 : n);
export function skalaOprawy(rodzaj: RodzajOprawy, kibice: number, poziom: number, okazja: Okazja["typ"]): NonNullable<OprawaGen["skala"]> {
  const duzaOkazja = okazja === "derby" || okazja === "puchar" || okazja === "wielki_mecz" || okazja === "mistrzostwo";
  if (rodzaj === "transparent_malowany" || kibice < 60) return "mała";
  if (rodzaj === "dwupoziomowa" || ((rodzaj === "sektorowka" || rodzaj === "kartoniada") && kibice >= 2500 && (poziom <= 2 || duzaOkazja))) return "wielka";
  // mała scena (poniżej ~400 kibiców w sektorze) — mała sektorówka / kilka rac to wciąż oprawa średnia, nie duża
  if (kibice >= 400 && (rodzaj === "sektorowka" || rodzaj === "kartoniada" || rodzaj === "pirotechniczna" || rodzaj === "folie")) return "duża";
  return "średnia";
}
const NAZWA_ELEMENTU: Record<RodzajOprawy, string> = { sektorowka: "sektorówka", kartoniada: "kartoniada", flagi_na_kijach: "flagi", folie: "folie", transparent_malowany: "transparent", dwupoziomowa: "sektorówka + kartoniada", szaliki: "szaliki", pirotechniczna: "pirotechnika" };

/** rdzenie haseł już policzone (klub|hasło) — lista innych klubów jest przeglądana przy każdej oprawie */
const RDZENIE = new Map<string, string>();
/** Nowa oprawa klubu — deterministyczna z ziarna (klub, sezon, kolejka, licznik opraw) i NIEPOWTARZALNA (podpis w s.oprawyUzyte). */
/** Skrót podpisu dawnej oprawy: lista zostaje krótka w zapisie gry, a oprawa sprzed 30 sezonów i tak nie wróci (dawniej najstarsze podpisy były kasowane). */
export const skrotPodpisu = (x: string): string => { let a = 2166136261, b = 5381; for (let i = 0; i < x.length; i++) { const c = x.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = (Math.imul(b, 33) ^ c) | 0; } return `#${(a >>> 0).toString(36)}${(b >>> 0).toString(36)}`; };
export function generujOprawe(s: StanGry, k: Klub, o: OpcjeOprawy): OprawaGen {
  const uzyteL = ((s.oprawyUzyte ??= {})[k.nazwa] ??= []);
  const uzyte = new Set(uzyteL), swieze = uzyteL.length > 1200 ? uzyteL.filter((x) => x[0] !== "#") : uzyteL;
  const tz = tozsamosc(s, k), rtz = tozsamosc(s, o.rywal);
  const L0 = new Los(`oprawa:${k.id}:${s.sezon}:${s.kolejka}:${o.sektor}:${o.licznik ?? 0}:${uzyteL.length}`);
  const sl = slotyKlubu(s, k, tz, o.rywal, rtz, o.okazja);
  const kolKlubu = tz.barwy;
  // 2.2.0: hasło nie wraca w tym klubie ani u ostatnich opraw innych klubów (żeby nie stało obok siebie na dwóch stadionach)
  const haslaUzyte = new Set<string>(), dodajHaslo = (x: string) => { const h = x.split("|")[2]; if (h) haslaUzyte.add(h); }; /* wpis bez hasła (starsze zapisy, wędrująca oprawa) zatrzymywał generator */ uzyteL.forEach(dodajHaslo); for (const l of Object.values(s.oprawyUzyte ?? {})) l.slice(-12).forEach(dodajHaslo);
  // jeden klub na szablon hasła i na obraz: co pokazali inni, tego ten klub nie powtarza nawet z podmienioną nazwą
  ustawMiasta(s.kluby); const obcePasy = new Set<string>(), rz = (n: string, h0: string, sl0: () => ReturnType<typeof slotyKlubu>) => { const kz = `${n}|${h0}`; let rd = RDZENIE.get(kz); if (rd === undefined) { rd = rdzenHasla(h0, sl0()); if (RDZENIE.size > 30000) RDZENIE.clear(); RDZENIE.set(kz, rd); } return rd; }, obce = new Set<string>(), obrazyObce = new Map<string, number>(), poNazwie = new Map(Object.values(s.kluby).map((x) => [x.nazwa, x])); for (const [n, l] of Object.entries(s.oprawyUzyte ?? {})) { if (n === k.nazwa) continue; const kl = poNazwie.get(n); let sO: ReturnType<typeof slotyKlubu> | null = null; const slO = () => (sO ??= kl ? slotyKlubu(s, kl, tozsamosc(s, kl)) : {}); for (const x of l) { const [, ob, h0, , , pas] = x.split("|"); if (h0) obce.add(rz(n, h0, slO)); if (pas) obcePasy.add(rz(n, pas, slO) || pas); if (ob) obrazyObce.set(ob, (obrazyObce.get(ob) ?? 0) + 1); } } obce.delete("");
  const stT = zapewnijTrybuny(s), sez = stT.czlony?.sezon === s.sezon ? stT.czlony : (stT.czlony = { sezon: s.sezon, k: {} }), czlony = new Set(sez.k[k.nazwa] ?? []); let noweCzlony: string[] = [];
  let wynik: OprawaGen | undefined;
  const niedawno = Object.entries(s.oprawyUzyte ?? {}).flatMap(([n, l]) => (n === k.nazwa || n === "Polska" ? [] : l.slice(-3))); // co ostatnio pokazali inni
  for (let proba = 0; proba < 90 && !wynik; proba++) {
    const L = L0.pod(String(proba));
    const rodzaj = L.wazony(wagiRodzajow(tz, o));
    const motyw = motywOkazji(L, tz, o.okazja, o.rywal, obrazyObce, swieze);
    const uklad = L.jeden(UKLADY);
    const odwr = L.szansa(0.4);
    let kol: string[] = odwr ? [kolKlubu[1], kolKlubu[0]] : [kolKlubu[0], kolKlubu[1]];
    if (o.okazja.typ === "zgoda") kol = [kolKlubu[0], barwyKlubu(o.rywal.nazwa)[0], kolKlubu[1]];
    if (o.okazja.typ === "pamiec") kol = ["#111111", kolKlubu[0]];
    if (L.szansa(0.15) && o.okazja.typ !== "zgoda") kol = [...kol, kol[0] === "#ffffff" ? "#111111" : "#ffffff"]; // trzeci kolor (biel/czerń) dla kontrastu
    const derbyDoc = o.okazja.typ === "derby";
    const h = haslo(L, o.okazja, sl, { wyjazd: o.sektor === "gosci", tenSamOsrodek: o.tenSamOsrodek, docinki: derbyDoc, pas: ["sektorowka", "kartoniada", "dwupoziomowa", "flagi_na_kijach", "szaliki"].includes(rodzaj) && L.szansa(0.6), uzyte: haslaUzyte, czlony, obce, obcePasy, doMotywu: haslaMotywu(k.nazwa, motyw.opis), bezHasla: ["sektorowka", "kartoniada"].includes(rodzaj) ? 0.38 : 0 });
    // paczka P2 (zasada 40): na pasie pod sektorówką / kartoniadą często PRAWDZIWA nazwa grupy kibiców klubu (z danych; tylko
    // neutralne nazwy — nazwaGrupyNaFlage odrzuca grupy chuligańskie i napisy niedozwolone); osobne ziarno — reszta projektu bez zmian
    const grupaFl = nazwaGrupyNaFlage(k.nazwa);
    if (!h.glowne && !["sektorowka", "kartoniada", "dwupoziomowa"].includes(rodzaj)) continue; // transparent bez słów nie ma sensu
    if (grupaFl && !czlony.has(grupaFl) && !h.pas && ["sektorowka", "kartoniada", "dwupoziomowa", "flagi_na_kijach"].includes(rodzaj) && L.pod("grupa").szansa(0.4)) { h.pas = grupaFl.toUpperCase(); (h.czlony ??= []).push(grupaFl); }
    const pirSzansa = szansaPirotechnikiRodzaju(rodzaj, tz, o.okazja.typ);
    const pir0: OprawaRender["pirotechnika"] = L.szansa(Math.max(pirSzansa, szansaFinalu(tz, o.okazja))) ? { race: bezLiczbZnakow(Math.max(4, Math.round(Math.min(o.kibice, 6000) / L.int(25, 60)))), stroboskopy: tz.sila > 0.4 && L.szansa(0.5), dym: L.szansa(0.5) ? kolorM(kol[0]) : undefined, moment: rodzaj === "pirotechniczna" ? "start" : "koniec", czas: L.int(25, 70) } : undefined;
    const pir = pir0 && ulozPokaz(L.pod("pokaz"), pir0, { klub: k.nazwa, ranga: rangaMeczu(o.okazja.typ, o.okazja.opis, k.poziom), kibice: o.kibice, sila: tz.sila, barwa: kolorM(kol[0]), gosc: o.sektor === "gosci" }); // G38: styl klubu, ranga meczu, kolejność i przerwa
    const { w, animacja } = warstwy(L, rodzaj, uklad, kol, motyw, h.glowne, tz, o.okazja, o.kibice);
    // OP1 / OD51: sektorówka to najczęściej jedna duża scena z wielu postaci, dobrana do okazji (scena.ts); reszta: jeden wielki obraz albo herb
    const zObrazem = rodzaj === "sektorowka" || rodzaj === "dwupoziomowa", Ls = L.pod("scena"), duzaOk = ["derby", "zgoda", "puchar", "jubileusz", "awans", "mistrzostwo", "pozegnanie_legendy", "wielki_mecz"].includes(o.okazja.typ), styl = L.int(0, 6);
    const wielka = zObrazem && o.okazja.typ !== "pamiec" && Ls.szansa(duzaOk ? 0.94 : 0.86) ? wielkaScena(Ls, tz, o.okazja, o.okazja.typ === "derby" || o.okazja.typ === "zgoda" ? barwyKlubu(o.rywal.nazwa) : undefined, { klub: k.nazwa, ksztalt: motyw.ksztalt, ostatnie: uzyteL.filter((x) => x.startsWith("sektorowka|") || x.startsWith("dwupoziomowa|")).slice(-2).map(stylZPodpisu), haslo: h.glowne }) : undefined;
    const kart = w.find((x) => x.typ === "kartony"), szal = w.find((x) => x.typ === "szaliki"), wyglad = wielka ? odciskSceny(wielka) : rodzaj === "kartoniada" && kart?.typ === "kartony" ? `${kart.wzor}:${kart.tekst ?? ""}:${kart.pole ?? ""}` : szal?.typ === "szaliki" ? szal.uklad : pir && rodzaj === "pirotechniczna" ? `dym ${pir.dym ?? "biały"}` : rodzaj === "transparent_malowany" ? "" : `s${styl}`;
    const podpis = `${rodzaj}|${motyw.opis}|${h.glowne}|${uklad}|${kol.join(",")}|${h.pas ?? ""}|${wyglad}`;
    if (uzyte.has(podpis) || (swieze !== uzyteL && uzyte.has(skrotPodpisu(podpis))) || zaPodobna(podpis, swieze, niedawno, proba / 180)) continue; noweCzlony = h.czlony ?? [];
    const gosc = o.sektor === "gosci";
    const skala = skalaOprawy(rodzaj, o.kibice, k.poziom, o.okazja.typ);
    const sztandary = (skala === "duża" || skala === "wielka") && L.szansa(skala === "wielka" ? 0.7 : 0.35);
    const elementy = [NAZWA_ELEMENTU[rodzaj], ...(h.pas && rodzaj !== "transparent_malowany" ? ["transparent"] : []), ...(sztandary ? ["sztandary"] : []), ...(skala === "wielka" && rodzaj !== "flagi_na_kijach" && L.szansa(0.5) ? ["flagi"] : []), ...(pir && rodzaj !== "pirotechniczna" ? ["pirotechnika"] : [])];
    // 2.2.0: scena — inne znaki tego samego klubu i miasta obok głównego obrazu oraz styl malowania (bez wspólnych „kibiców z szalikiem” u wszystkich)
    const wlasneZ = tz.motywy.filter((m) => m.opis !== motyw.opis && ["klub", "nazwa", "region", "miasto"].includes(m.zrodlo)), scena = { styl, ...(wielka ? { wielka, klub: tz.K } : {}), tow: [...L.tasuj(wlasneZ.filter((m) => m.zrodlo === "klub" || m.zrodlo === "nazwa")), ...L.tasuj(wlasneZ.filter((m) => m.zrodlo === "region" || m.zrodlo === "miasto"))].filter((m, i, l) => m.ksztalt !== motyw.ksztalt && l.findIndex((q) => q.ksztalt === m.ksztalt) === i).slice(0, 4).map((m) => ({ ksztalt: m.ksztalt, opis: m.opis })) };
    const render: OprawaRender = {
      scena, wersja: 1, miejsce: gosc ? "klatka" : rodzaj === "transparent_malowany" ? "mlyn_srodek" : rodzaj === "dwupoziomowa" ? "cala_trybuna" : "mlyn",
      szer: gosc ? Math.min(20, 6 + Math.sqrt(o.kibice) * 0.5) : rodzaj === "transparent_malowany" ? Math.min(30, 8 + h.glowne.length * 0.4) : Math.min(70, 12 + Math.sqrt(o.kibice) * 0.9),
      wys: gosc ? 3.2 : rodzaj === "dwupoziomowa" ? 13 : rodzaj === "transparent_malowany" ? 1.6 : 9,
      warstwy: w, pasDolny: h.pas ? { tekst: h.pas, kolor: kontrast(kol[1]), tlo: kol[1] } : undefined, pirotechnika: pir, animacja,
      czas: rodzaj === "transparent_malowany" ? 1500 : rodzaj === "pirotechniczna" ? (pir?.czas ?? 40) : L.int(90, 240), podpis,
    };
    const hp = haszProjektu({ rodzaj, motyw: motyw.opis, haslo: h.glowne, uklad, kolory: kol, pasDolny: h.pas, render, herbKlubu: w.some((x) => x.typ === "herb" || (x.typ === "kartony" && x.wzor === "herb")) ? k.nazwa : undefined, pirotechnika: !!pir, elementy });
    if (projektZajety(s, hp)) continue; // taki projekt był już gdzieś w grze (inny klub, inny sezon) — szukamy innego
    const sztTekst = sztandary ? L.jeden([" Po bokach sektora sztandary na masztach w barwach klubu.", " Przy płocie powiewają sztandary z herbem i rokiem założenia."]) : "";
    wynik = {
      hasz: hp, skala, elementy,
      id: podpis, klub: k.nazwa, rodzaj, motyw: `${motyw.emoji} ${motyw.opis}`, haslo: h.glowne, uklad, okazja: o.okazja.opis, kolory: [kol[0], kol[1]], herb: motyw.ksztalt === "herb",
      sezon: s.sezon, pirotechnika: !!pir, obrazliwa: false, rywalKolory: o.okazja.typ === "zgoda" ? barwyKlubu(o.rywal.nazwa) : undefined,
      opis: opisOprawy(L, rodzaj, uklad, kol, wielka ? { ...motyw, opis: `${motyw.opis} (${opisSceny(wielka)})` } : motyw, h.glowne, h.pas, pir, o.okazja, o.kibice, gosc) + sztTekst,
      render, okazje: [o.okazja.typ], docinka: h.docinka || undefined, pasDolny: h.pas, motywy: [motyw],
    };
  }
  if (!wynik) { // awaryjnie (setki opraw tego klubu): numerowany malowany transparent — numer aż do wolnego projektu w całej grze
    const kol = [kolKlubu[0], kolKlubu[1]];
    let n = uzyteL.length + 1;
    const projekt = (nr: number) => haszProjektu({ rodzaj: "transparent_malowany", motyw: "nr", haslo: `${tz.K} — oprawa nr ${nr}`, uklad: "srodek", kolory: kol, pirotechnika: false, herbKlubu: k.nazwa });
    while (projektZajety(s, projekt(n))) n++;
    const tekst = `${tz.K} — oprawa nr ${n}`;
    wynik = { id: `nr${n}|${k.nazwa}`, klub: k.nazwa, rodzaj: "transparent_malowany", motyw: "🧣 kibic z szalikiem nad głową", haslo: tekst, uklad: "srodek", okazja: o.okazja.opis, kolory: [kol[0], kol[1]], herb: false, sezon: s.sezon, pirotechnika: false,
      opis: `Malowany transparent „${tekst}”.`, okazje: [o.okazja.typ], motywy: [], hasz: projekt(n), skala: "mała", elementy: ["transparent"], render: { wersja: 1, miejsce: "mlyn_srodek", szer: 14, wys: 1.6, warstwy: [{ typ: "tlo", uklad: "srodek", kolory: kol }, { typ: "napis", tekst, x: 0.5, y: 0.5, wys: 0.42, kolor: "#ffffff", czcionka: "pismo" }], animacja: "statyczna", czas: 1500, podpis: `nr${n}` } };
  }
  if (noweCzlony.length) (sez.k[k.nazwa] ??= []).push(...noweCzlony);
  if (wynik.hasz) zarezerwujProjekt(s, wynik.hasz);
  uzyteL.push(wynik.id);
  if (uzyteL.length > 1200) { const i = uzyteL.length - 1201; if (uzyteL[i][0] !== "#") uzyteL[i] = skrotPodpisu(uzyteL[i]); } // PK38: starsze niż 1200 ostatnich — sam skrót, nigdy nie znikają
  return wynik;
}
