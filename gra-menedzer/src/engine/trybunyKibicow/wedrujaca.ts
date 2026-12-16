// Łatka 1.10 — wędrująca oprawa „Do boju Polsko”: WŁASNY projekt gry (nie kopia żadnej prawdziwej oprawy) — biało-czerwona
// sektorówka w fale z sercem splecionym z szalików klubów, które ją sobie przekazały; każdy przystanek dokłada szalik
// gospodarza, więc każdy pokaz jest inny (strażnik unikalności). Przechodzi z rąk do rąk między PIERWSZYMI drużynami wg zgód
// i układów (potem sojusze; gdy nie ma komu jej dać — wraca do poprzedniego klubu na trasie i rusza stamtąd).
// Pełna historia trasy w zapisie (s.wedrujacaOprawa.trasa) — widoczna w grze w obu karierach. Deterministycznie (Los).
import { barwyKlubu } from "../../data/barwy";
import { Los } from "../generatorKibicow/los";
import type { OprawaGen, OprawaRender } from "../generatorKibicow/typy";
import { relacjaKlubow } from "../kibiceRelacje/siec";
import { dopKlubu } from "../odmiana";
import { osobaSwiata } from "../ludzieSwiata/odczyt";
import type { Klub, StanGry } from "../types";
import { haszProjektu, zarezerwujProjekt } from "./straznik";
import type { PrzystanekWedrujacej, WedrujacaOprawa } from "./typy";

export const HASLO_WEDRUJACEJ = "Do boju Polsko";
const LIMIT_TRASY = 400;
/** Po ilu kolejkach bez pokazu (brak meczu u siebie) oprawa i tak idzie dalej. */
const MAKS_KOLEJEK = 4;

const pierwsza = (k: Klub | undefined): k is Klub => !!k && !k.rezerwaDla && !k.wycofany && !k.pozaPiramida && !k.pozaLiga;
function klubyPoNazwie(s: StanGry): Map<string, Klub> {
  const m = new Map<string, Klub>();
  for (const k of Object.values(s.kluby)) if (pierwsza(k) && !m.has(k.nazwa)) m.set(k.nazwa, k);
  return m;
}
/** Partnerzy klubu w świecie gry wg relacji kibiców: zgody, układy, sojusze (posortowane — determinizm). */
function partnerzy(s: StanGry, k: Klub, mapa: Map<string, Klub>): { klub: Klub; przez: "zgoda" | "uklad" | "sojusz" }[] {
  const out: { klub: Klub; przez: "zgoda" | "uklad" | "sojusz" }[] = [];
  for (const o of [...mapa.values()].sort((a, b) => a.id.localeCompare(b.id))) {
    if (o.id === k.id) continue;
    const r = relacjaKlubow(s, k.id, o.id); if (!r || r.typ === "kosa") continue;
    out.push({ klub: o, przez: r.typ === "zgoda" ? "zgoda" : r.sojusz ? "sojusz" : "uklad" });
  }
  return out;
}

/** Start trasy: klub z najwyższych lig z przynajmniej jedną zgodą/układem w świecie (wybór deterministyczny z sezonu). */
function start(s: StanGry): WedrujacaOprawa | undefined {
  const mapa = klubyPoNazwie(s);
  const wszyscy = [...mapa.values()].filter((k) => k.poziom <= 2).sort((a, b) => a.id.localeCompare(b.id)).map((k) => ({ k, n: partnerzy(s, k, mapa).length }));
  // start w klubie z rozbudowaną siecią przyjaźni (≥3 zgody/układy), żeby oprawa miała dokąd wędrować; awaryjnie — ktokolwiek z partnerem
  const kand = (wszyscy.some((x) => x.n >= 3) ? wszyscy.filter((x) => x.n >= 3) : wszyscy.filter((x) => x.n >= 1)).map((x) => x.k);
  if (!kand.length) return undefined;
  const k = new Los(`wedrujaca|start|${s.sezon}`).jeden(kand);
  return { wersja: 2, klub: k.nazwa, sezon: s.sezon, kolejka: s.kolejka, pokazana: false, trasa: [{ klub: k.nazwa, sezon: s.sezon, kolejka: s.kolejka, przez: "start" }] };
}

/** Co tydzień (wspólny punkt silnika — engine/sezon.ts, oba tryby): start albo przekazanie dalej. Zwraca komunikat albo null. */
export function wedrujacaTydzien(s: StanGry): { tekst: string; wazny: boolean } | null {
  let w = s.wedrujacaOprawa;
  if (!w || w.wersja !== 2) {
    w = start(s); if (!w) return null; s.wedrujacaOprawa = w;
    return { tekst: `🇵🇱 Kibice ${dopKlubu(w.klub)} zaprezentowali nową, wędrującą oprawę „${HASLO_WEDRUJACEJ}” — biało-czerwoną sektorówkę z sercem splecionym z szalików. Oprawa ma krążyć po stadionach: każdy klub, który ją dostanie od zgody albo układu, pokaże ją na swojej trybunie i dołoży swój szalik.`, wazny: true };
  }
  const trzyma = (s.sezon - w.sezon) * 40 + (s.kolejka - w.kolejka);
  if (!w.pokazana && trzyma < MAKS_KOLEJEK) return null;
  const mapa = klubyPoNazwie(s);
  const obecny = mapa.get(w.klub);
  const odwiedzone = new Set(w.trasa.map((p) => p.klub)), ostatnie = new Set(w.trasa.slice(-12).map((p) => p.klub));
  const los = new Los(`wedrujaca|${s.sezon}|${s.kolejka}|${w.trasa.length}`);
  const pam = new Map<string, ReturnType<typeof partnerzy>>();
  const wybierz = (k: Klub) => {
    const ps = pam.get(k.id) ?? pam.set(k.id, partnerzy(s, k, mapa)).get(k.id)!;
    for (const przez of ["zgoda", "uklad", "sojusz"] as const) {
      const nowi = ps.filter((p) => p.przez === przez && !odwiedzone.has(p.klub.nazwa));
      if (nowi.length) return los.jeden(nowi);
    }
    const dawniej = ps.filter((p) => !ostatnie.has(p.klub.nazwa));
    if (dawniej.length) return los.jeden(dawniej);
    const inni = ps.filter((p) => p.klub.nazwa !== w!.klub && p.klub.nazwa !== ostatniOd); // nie z powrotem do tego, kto ją właśnie dał
    return inni.length ? los.jeden(inni) : undefined;
  };
  const ostatniOd = w.trasa[w.trasa.length - 1]?.od;
  let nast = obecny ? wybierz(obecny) : undefined;
  let przez: PrzystanekWedrujacej["przez"] = nast?.przez ?? "zgoda";
  if (!nast) {
    // nikt z przyjaciół obecnego klubu jej jeszcze nie miał? — wraca do ostatniego klubu na trasie, który ma komu ją dać
    for (let i = w.trasa.length - 2; i >= Math.max(0, w.trasa.length - 40) && !nast; i--) {
      const k = mapa.get(w.trasa[i].klub); if (!k || k.nazwa === w.klub) continue;
      if (wybierz(k)) { nast = { klub: k, przez: "zgoda" }; przez = "powrot"; }
    }
  }
  if (!nast && obecny) { // mała sieć (np. tylko jeden partner): oddaje temu, od kogo ją dostała — dalej po relacjach, nigdy „znikąd”
    const ps = pam.get(obecny.id) ?? partnerzy(s, obecny, mapa);
    if (ps.length) { const p = los.jeden(ps); nast = p; przez = p.przez; }
  }
  if (!nast) { w.kolejka = s.kolejka; w.sezon = s.sezon; w.pokazana = false; return null; } // czeka w magazynie obecnego klubu
  const od = w.klub;
  const p: PrzystanekWedrujacej = { klub: nast.klub.nazwa, sezon: s.sezon, kolejka: s.kolejka, przez, od };
  w.trasa.push(p); if (w.trasa.length > LIMIT_TRASY) w.trasa = w.trasa.slice(-LIMIT_TRASY);
  w.klub = nast.klub.nazwa; w.sezon = s.sezon; w.kolejka = s.kolejka; w.pokazana = false;
  const moj = s.kluby[s.mojKlub];
  const wazny = !!moj && (moj.nazwa === od || moj.nazwa === nast.klub.nazwa || moj.poziom === nast.klub.poziom);
  const jak = przez === "powrot" ? `wraca do kibiców ${dopKlubu(nast.klub.nazwa)} (z ${dopKlubu(od)}) — stamtąd ruszy dalej`
    : `przechodzi od kibiców ${dopKlubu(od)} do kibiców ${dopKlubu(nast.klub.nazwa)} (${przez === "zgoda" ? "zgoda" : przez === "uklad" ? "układ" : "sojusz"})`;
  const u = osobaSwiata(s, nast.klub.id, "ultras") ?? osobaSwiata(s, nast.klub.id, "gniazdowy"); // istniejąca osoba świata (bez nowych twarzy)
  return { tekst: `🇵🇱 Wędrująca oprawa „${HASLO_WEDRUJACEJ}” ${jak}.${u ? ` ${u.plec === "K" ? "Odebrała" : "Odebrał"} ją ${u.imie} ${u.nazwisko}.` : ""} Przystanek nr ${w.trasa.length}; ostatnio: ${w.trasa.slice(-4).map((x) => x.klub).join(" → ")}.`, wazny };
}

/** Projekt pokazu na przystanku nr `nr` (własny projekt gry). Serce z szalików: barwy klubów z trasy (do 10 ostatnich). */
export function projektWedrujacej(s: StanGry, k: Klub, nr: number, trasa: PrzystanekWedrujacej[]): OprawaGen {
  const szaliki = [...new Set(trasa.slice(-10).map((p) => barwyKlubu(p.klub)[0]).concat(barwyKlubu(k.nazwa)[0]))];
  const kol = ["#ffffff", "#d4213d"];
  const render: OprawaRender = {
    wersja: 1, miejsce: "mlyn", szer: 46, wys: 10, animacja: "rozwin_od_dolu", czas: 180, podpis: `wedrujaca|${nr}|${k.nazwa}`,
    warstwy: [
      { typ: "tlo", uklad: "fale", kolory: kol },
      { typ: "szaliki", kolory: szaliki, uklad: "rozpiete" },
      { typ: "motyw", ksztalt: "serce", emoji: "❤️", opis: "serce splecione z szalików klubów, które przekazały sobie oprawę", x: 0.5, y: 0.42, rozmiar: 0.56, kolor: "#d4213d", obrys: "#ffffff" },
      { typ: "napis", tekst: HASLO_WEDRUJACEJ.toUpperCase(), x: 0.5, y: 0.85, wys: 0.13, kolor: "#ffffff", tlo: "rgba(150,0,30,0.55)", czcionka: "blok" },
    ],
    pasDolny: { tekst: `Przystanek ${nr} — ${k.nazwa}`, kolor: "#ffffff", tlo: "#d4213d" },
  };
  const hasz = haszProjektu({ rodzaj: "sektorowka", motyw: "wedrujaca", haslo: HASLO_WEDRUJACEJ, uklad: "fale", kolory: [...kol, ...szaliki], pasDolny: render.pasDolny!.tekst, render, pirotechnika: false, wedrujaca: `${nr}|${k.nazwa}` });
  return {
    id: `wedrujaca|${nr}|${k.nazwa}`, klub: k.nazwa, rodzaj: "sektorowka", motyw: "🇵🇱 serce z szalików klubów z trasy", haslo: HASLO_WEDRUJACEJ, uklad: "fale",
    okazja: "wędrująca oprawa", kolory: ["#ffffff", "#d4213d"], herb: false, sezon: s.sezon, pirotechnika: false, obrazliwa: false,
    opis: `wędrująca oprawa „${HASLO_WEDRUJACEJ}” — biało-czerwona sektorówka w fale z sercem splecionym z szalików ${szaliki.length} ${szaliki.length === 1 ? "klubu" : "klubów"}, które ją sobie przekazały; na dole pas „Przystanek ${nr} — ${k.nazwa}”. Kibice ${dopKlubu(k.nazwa)} dokładają swój szalik.`,
    render, okazje: ["prezentacja"], motywy: [], hasz, skala: "wielka", elementy: ["sektorówka", "szaliki", "transparent"],
  };
}

/** Pokaz u gospodarza (każdy mecz świata, oba tryby): gdy oprawa jest u gospodarza i jeszcze jej nie pokazał, a są kibice. */
export function pokazWedrujaca(s: StanGry, kd: Klub, kg: Klub, widzowie: number): OprawaGen | null {
  const w = s.wedrujacaOprawa;
  if (!w || w.wersja !== 2 || w.pokazana || w.klub !== kd.nazwa || widzowie <= 0) return null;
  const nr = w.trasa.length;
  const o = projektWedrujacej(s, kd, nr, w.trasa);
  if (!zarezerwujProjekt(s, o.hasz!)) return null; // ten przystanek już był pokazany (np. powtórzone wywołanie) — bez duplikatu
  w.pokazana = true;
  const p = w.trasa[w.trasa.length - 1];
  if (p && p.klub === kd.nazwa) p.pokaz = { sezon: s.sezon, kolejka: s.kolejka, rywal: kg.nazwa, widzowie, hasz: o.hasz! };
  return o;
}

/** Historia trasy (widok w obu karierach): od najnowszego przystanku. */
export const historiaWedrujacej = (s: StanGry): PrzystanekWedrujacej[] => [...(s.wedrujacaOprawa?.wersja === 2 ? s.wedrujacaOprawa.trasa : [])].reverse();
