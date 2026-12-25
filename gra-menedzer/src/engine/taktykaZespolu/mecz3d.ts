// Taktyka zespołu (sesja 6) — API dla meczu 3D (sesja 4): deterministyczne zapytanie „na tick”, z którego rdzeń 3D bierze
// kształt drużyny i zamiary taktyczne. TE SAME dane co szybki silnik i mecz na żywo (jeden mechanizm):
//   • przydział zawodnik → slot: `przydzielSloty` (ten sam, którym silnik liczy siłę składu), siatka slotów: `siatkaFormacji`
//     (formacje standardowe, sesji 6 i własne gracza);
//   • instrukcje, krycie indywidualne, plan stałych fragmentów, wykonawcy: `planZespolu` (to samo, co w `hakiMeczu`);
//   • linia obrony, pressing, szerokość, tempo, pułapka, rozegranie: pola `Taktyka` klubu gracza (te, które czyta efektTaktyki)
//     albo tożsamość trenera AI (karuzelaTrenerska/tozsamosc — to samo ustawienie, którym AI gra w silniku);
//   • zmiany w trakcie meczu: `intencjaZMeczuNaZywo` czyta MeczLive (formacja, nastawienie, skład po zmianach, odpowiedzi
//     kontrtaktyki P37), więc 3D widzi każdą zmianę w tej samej minucie co silnik.
// Bez Math.random, bez stanu — to samo zapytanie zawsze daje ten sam wynik.
//
// UKŁAD WSPÓŁRZĘDNYCH (metry, w ramce DRUŻYNY): x — od własnej linii bramkowej (0) do linii bramkowej rywala (boisko.dl);
// y — od lewej linii bocznej (0) do prawej (boisko.sz), patrząc w stronę bramki rywala. Rdzeń 3D przelicza na swoją scenę
// (druga drużyna: x' = dl − x, y' = sz − y). Liczby przepisów: przepisyIfab/wymiary (Przepis 1) i przepisyIfab/odleglosci (13–17).
import { przydzielSloty } from "../mecz";
import { SLOT, siatkaFormacji } from "../taktyka";
import { PRZEPIS_1 } from "../przepisyIfab/wymiary";
import { KARNY_ODLEGLOSC_M, MUR_ODSTEP_ATAKUJACYCH_M, MUR_PROG_ZAWODNIKOW, ROZNY_ODLEGLOSC_M, RZUT_WOLNY_ODLEGLOSC_M, WRZUT_ODLEGLOSC_M } from "../przepisyIfab/odleglosci";
import { obsadaSfg } from "../generatorTaktyki/sfg";
import { tozsamoscTrenera } from "../karuzelaTrenerska/tozsamosc";
import { pressingPlanuAI, type ZespolPlanuAI } from "./planWynikuAI"; // P33: pressing z planu trenera AI na wynik
import type { Nastawienie, PozycjaSzczegolowa, StanGry, Taktyka, Zawodnik } from "../types";
import { planZespolu } from "./plan";
import type { PlanZespolu } from "./typy";

export type FazaGry = "budowanie" | "atak" | "przejscieDoAtaku" | "przejscieDoObrony" | "obrona" | "sfg";
export type Wyzwalacz = "podanieDoTylu" | "slabePrzyjecie" | "podanieDoBoku" | "bramkarzZPilka";
export interface Boisko { dl: number; sz: number }
export interface Punkt { x: number; y: number }
export type ZadanieGracza = "pozycja" | "pressing" | "kryje" | "asekuracja" | "wykonawca" | "mur" | "zaslona" | "naGlowki" | "slupek"
  | "strefa" | "kontra" | "bramka" | "bieg";
export interface StalyFragment {
  /** „dfksaf” — tylko futsal: rzut wolny bezpośredni od 6. faulu akumulowanego (Futsal Laws 2025/26, Przepis 13, s. 96) */
  rodzaj: "rozny" | "wolny" | "karny" | "aut" | "dfksaf" | "rzutOdBramki";
  /** czy ta drużyna wykonuje */ atakujemy: boolean;
  /** rożny: rozegranie z silnika (rozegranieRoznego) — brak = wg planu SFG */ krotko?: boolean;
  /** miejsce piłki w ramce TEJ drużyny */ miejsce: Punkt;
}
export interface ZapytanieTaktyki3D {
  klubId: string; rywalId: string;
  naBoisku: string[]; naBoiskuRywala: string[];
  formacja: string; nastawienie: Nastawienie;
  /** P33: pressing z aktywnego planu trenera AI na wynik (taktykaZespolu/planWynikuAI) */ pressing?: "wysoki" | "niski";
  /** piłka w ramce tej drużyny */ pilka: Punkt;
  faza: FazaGry;
  wyzwalacz?: Wyzwalacz;
  sfg?: StalyFragment;
  boisko?: Boisko;
  /** ręczne sloty (edytor boiska) — tylko klub gracza, tak jak w silniku */ reczne?: boolean;
  /** stan meczu tej drużyny (różnica bramek, minuta) — ustawienie przy rożnym wg wyniku (Casal i in. 2017) */ stan?: { roznica: number; minuta: number };
}
export interface ZawodnikIntencja {
  id: string; slot: PozycjaSzczegolowa; slotSiatki: string;
  instrukcje: string[];
  cel: Punkt;
  zadanie: ZadanieGracza;
  /** krycie indywidualne: id rywala */ kryje?: string;
}
export interface IntencjaZespolu3D {
  klubId: string; formacja: string; faza: FazaGry;
  blok: { liniaObrony: number; dlugosc: number; szerokosc: number; przesuniecieDoPilki: number };
  pressing: { intensywnosc: number; zasieg: number; wyzwalacze: Wyzwalacz[]; naciskajacy: string[] };
  pulapkaOfsajdowa: boolean;
  /** tempo 0–1 (wolne 0,3 · normalne 0,5 · szybkie 0,8) */ tempo: number;
  rozegranie: NonNullable<Taktyka["rozegranie"]>; kanal: NonNullable<Taktyka["kanal"]>;
  zawodnicy: ZawodnikIntencja[];
  sfg?: { rodzaj: StalyFragment["rodzaj"]; wykonawca?: string; wariant: string; mur: string[]; liczbaMuru: number };
}

/** Domyślne boisko: 105 × 68 m (FIFA, zalecenia stadionowe; mieści się w Przepisie 1 dla meczów międzynarodowych). */
export const BOISKO_DOMYSLNE: Boisko = { dl: 105, sz: 68 };

// ——— Liczby kształtu (README „API 3D”: źródła i luki) ———
/** Linia obrony (m od własnej bramki) wg ustawienia: niski blok ~22–28 m, średni ~35–45 m, wysoki ~52–55 m (analityka
 *  publiczna, nierecenzowana) — przyjęte środki przedziałów; przy wysokiej linii ponad progiem 30 m (SkillCorner). */
const LINIA: Record<"niska" | "normalna" | "wysoka", number> = { niska: 25, normalna: 38, wysoka: 50 };
/** Długość i szerokość drużyny: w posiadaniu ~38 × 43 m (PLOS ONE, mecze z czołowymi rywalami) — baza; reszta: luka (model). */
const DLUGOSC = { obrona: 32, budowanie: 45, atak: 38, przejscieDoAtaku: 48, przejscieDoObrony: 40, sfg: 38 } as const;
const SZEROKOSC_ATAKU: Record<"waska" | "normalna" | "szeroka", number> = { waska: 43, normalna: 52, szeroka: 62 };
const SZEROKOSC_OBRONY = 40;

/** Taktyka klubu do kształtu: klub gracza — s.taktyka; klub AI — tożsamość trenera (styl, pressing, linia). */
export function taktykaKlubu(s: StanGry, klubId: string): Partial<Taktyka> {
  if (klubId === s.mojKlub && s.taktyka) return s.taktyka;
  try {
    const t = tozsamoscTrenera(s, klubId);
    const pressing = t.pressing === "wysoki" ? "wysoki" : t.pressing === "niski" ? "niski" : "sredni";
    const liniaObrony = t.linia === "wysoka" ? "wysoka" : t.linia === "niska" ? "niska" : "normalna";
    const styl = t.styl as string;
    return {
      pressing, liniaObrony,
      liniaPressingu: styl === "pressing" ? "wysoka" : pressing === "niski" ? "niska" : "srednia",
      rozegranie: styl === "posiadanie" ? "krotkie" : styl === "dlugie" ? "dlugie" : styl === "kontra" || styl === "bezposredni" ? "bezposrednie" : "mieszane",
      kanal: styl === "skrzydla" ? "skrzydla" : styl === "posiadanie" ? "srodek" : "mieszany",
      kontry: styl === "kontra", szerokosc: styl === "skrzydla" ? "szeroka" : "normalna", tempo: styl === "pressing" || styl === "bezposredni" ? "szybkie" : "normalne",
      pulapka: liniaObrony === "wysoka",
    };
  } catch { return {}; }
}

const zakres = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const odl = (a: Punkt, b: Punkt) => Math.hypot(a.x - b.x, a.y - b.y);

/** Zapytanie 3D: kształt i zamiary drużyny w tej chwili meczu. */
export function intencjaTaktyczna3D(s: StanGry, q: ZapytanieTaktyki3D, gotowyPlan?: PlanZespolu, /** pamięć wywołującego (tick 10 Hz) */ gotowyPrzydzial?: ReturnType<typeof przydzielSloty>): IntencjaZespolu3D {
  const B = q.boisko ?? BOISKO_DOMYSLNE;
  const t = q.pressing && q.klubId !== s.mojKlub ? { ...taktykaKlubu(s, q.klubId), pressing: q.pressing } : taktykaKlubu(s, q.klubId);
  const xi = q.naBoisku.map((id) => s.zawodnicy[id]).filter(Boolean) as Zawodnik[];
  const xiR = q.naBoiskuRywala.map((id) => s.zawodnicy[id]).filter(Boolean) as Zawodnik[];
  const plan = gotowyPlan ?? planZespolu(s, q.klubId, xi, xiR);
  const reczne = !!q.reczne && q.klubId === s.mojKlub;
  const przydz = gotowyPrzydzial ?? przydzielSloty(s, q.naBoisku, q.formacja, reczne);
  const siatka = siatkaFormacji(q.klubId === s.mojKlub ? s : null, q.formacja);
  // nastawienie przesuwa blok (te same stopnie co NAST w silniku: autobus < obronne < zrównoważone < ofensywne)
  const przesNast = ({ autobus: -8, obronne: -4, zrownowazone: 0, ofensywne: 5 } as Record<Nastawienie, number>)[q.nastawienie] ?? 0;
  const H = LINIA[(t.liniaObrony ?? "normalna") as "niska" | "normalna" | "wysoka"] + przesNast;
  const f = q.faza, P = q.pilka;
  // linia obrony w fazie: w obronie nie wyżej niż ~12 m za piłką (luka: model), w ataku dociąga za piłką
  let linia = f === "obrona" ? Math.min(H, Math.max(PRZEPIS_1.poleKarne.glebokosc - 4.5, P.x - 12))
    : f === "przejscieDoObrony" ? Math.min(H + 5, Math.max(H - 8, P.x - 25))
    : f === "budowanie" ? zakres(P.x - 5, PRZEPIS_1.poleKarne.glebokosc - 4.5, H + 8)
    : zakres(P.x - 35, H, B.dl * 0.6);
  linia = zakres(linia, 8, B.dl * 0.62);
  const dlug = DLUGOSC[f === "sfg" ? "sfg" : f];
  const szerA = Math.min(B.sz - 4, SZEROKOSC_ATAKU[(t.szerokosc ?? "normalna") as "waska" | "normalna" | "szeroka"]);
  const szer = f === "obrona" || f === "przejscieDoObrony" ? SZEROKOSC_OBRONY : szerA;
  const przes = f === "obrona" ? 0.35 : f === "przejscieDoObrony" ? 0.3 : 0.15; // przesunięcie bloku w stronę piłki (luka: model)
  // pressing — te same pola co efektTaktyki (pressing, liniaPressingu) + instrukcje indywidualne z planu
  const intens = (t.pressing === "wysoki" ? 0.85 : t.pressing === "niski" ? 0.3 : 0.55) * (q.nastawienie === "autobus" ? 0.6 : 1);
  const zasieg = t.liniaPressingu === "wysoka" ? B.dl : t.liniaPressingu === "niska" ? B.dl * 0.45 : B.dl * 0.65;
  const wszystkieIns = (id: string) => [...new Set([...(t.instrukcjeZaw?.[id] ?? []).filter(() => q.klubId === s.mojKlub), ...(plan.instr[id] ?? [])])];
  // cele slotów
  const zaw: ZawodnikIntencja[] = [];
  przydz.forEach((r, i) => {
    if (!r.id) return;
    const sid = siatka[i] ?? "P2", sl = SLOT[sid];
    const ins = wszystkieIns(r.id);
    let cel: Punkt;
    // P31: wyjście bramkarza — wysoko bliżej linii obrony (do krawędzi pola karnego i za nią), na linii przy bramce (MODEL odległości)
    if (r.slot === "BR") cel = ins.includes("brWysoko") ? { x: zakres(linia - 16, 5, PRZEPIS_1.poleKarne.glebokosc + 4), y: B.sz / 2 + (P.y - B.sz / 2) * 0.12 }
      : ins.includes("brNaLinii") ? { x: zakres(linia - 30, 1.5, 5), y: B.sz / 2 + (P.y - B.sz / 2) * 0.08 }
      : { x: zakres(linia - 22, 3, PRZEPIS_1.poleKarne.glebokosc - 2), y: B.sz / 2 + (P.y - B.sz / 2) * 0.12 };
    else {
      const glebia = zakres((75 - sl.y) / 64, 0, 1); // 0 = linia obrony, 1 = napastnicy (siatka: 75 … 11)
      let bok = zakres((sl.x - 50) / 40, -1, 1);
      let x = linia + glebia * dlug;
      const atak = f === "atak" || f === "budowanie" || f === "przejscieDoAtaku";
      if (atak) {
        if (ins.includes("trzymajSzerokosc")) bok = Math.sign(bok || 1);
        if (ins.includes("doSrodka")) bok *= 0.6;
        if (ins.includes("podlaczaj")) x += 10;
        if (ins.includes("zostanZTylu")) x -= 8;
        if (ins.includes("wbiegaj") || ins.includes("zaPlecy")) x += 5;
        if (f === "przejscieDoAtaku" && (t.kontry || t.przejscie === "kontra") && glebia > 0.6) x += 8;
      } else if (ins.includes("wracaj")) x -= 6;
      else if (ins.includes("bezPojedynkow")) x -= 3; // P31: asekuracja zamiast doskoku (MODEL)
      const y = B.sz / 2 + bok * szer / 2 + (P.y - B.sz / 2) * przes;
      // w grze otwartej najdalej do punktu karnego rywala (dalej — spalony za linią obrony rywala; dokładną linię zna 3D)
      cel = { x: zakres(x, 2, Math.max(P.x, B.dl - PRZEPIS_1.punktKarny)), y: zakres(y, 1.5, B.sz - 1.5) };
    }
    zaw.push({ id: r.id, slot: r.slot, slotSiatki: sid, instrukcje: ins, cel, zadanie: r.slot === "BR" ? "bramka" : "pozycja", ...(plan.kryj[r.id] ? { kryje: plan.kryj[r.id] } : {}) });
  });
  for (const z of zaw) if (z.kryje && (f === "obrona" || f === "przejscieDoObrony")) z.zadanie = "kryje";
  if (q.klubId === s.mojKlub && t.kryjNaj?.aktywne && t.kryjNaj.kryjacy) { const z = zaw.find((x) => x.id === t.kryjNaj!.kryjacy); if (z && !z.kryje && (f === "obrona" || f === "przejscieDoObrony")) z.zadanie = "kryje"; }
  // naciskający: najbliżsi piłce (1, a przy intensywnym pressingu 2) + reagujący na wyzwalacz, gdy piłka w zasięgu pressingu
  const naciskajacy: string[] = [];
  const wyzw: Wyzwalacz[] = ["podanieDoTylu", "slabePrzyjecie", ...(intens >= 0.7 ? ["podanieDoBoku", "bramkarzZPilka"] as Wyzwalacz[] : [])];
  if ((f === "obrona" || f === "przejscieDoObrony") && P.x <= zasieg) {
    const pole = zaw.filter((z) => z.slot !== "BR" && z.zadanie !== "kryje").sort((a, b) => odl(a.cel, P) - odl(b.cel, P) || (a.id < b.id ? -1 : 1));
    pole.slice(0, intens >= 0.7 || f === "przejscieDoObrony" ? 2 : 1).forEach((z) => naciskajacy.push(z.id));
    if (q.wyzwalacz && wyzw.includes(q.wyzwalacz)) for (const z of pole) if (z.instrukcje.includes("pressWyzwalacz") && !naciskajacy.includes(z.id)) naciskajacy.push(z.id);
    if (q.wyzwalacz === "bramkarzZPilka") for (const z of pole) if (z.instrukcje.includes("pressBR") && !naciskajacy.includes(z.id)) naciskajacy.push(z.id);
    for (const z of zaw) if (naciskajacy.includes(z.id)) { z.zadanie = "pressing"; z.cel = { x: P.x, y: P.y }; }
  }
  const wynik: IntencjaZespolu3D = {
    klubId: q.klubId, formacja: q.formacja, faza: f,
    blok: { liniaObrony: Math.round(linia * 10) / 10, dlugosc: dlug, szerokosc: szer, przesuniecieDoPilki: przes },
    pressing: { intensywnosc: intens, zasieg, wyzwalacze: wyzw, naciskajacy },
    pulapkaOfsajdowa: !!t.pulapka, tempo: t.tempo === "szybkie" ? 0.8 : t.tempo === "wolne" ? 0.3 : 0.5,
    rozegranie: t.rozegranie ?? "mieszane", kanal: t.kanal ?? "mieszany", zawodnicy: zaw,
  };
  if (f === "sfg" && q.sfg) ustawSfg(s, wynik, q, plan, xi, xiR, B);
  return wynik;
}

/** Stałe fragmenty: miejsca i zadania z planu SFG (P32) i obsady (generatorTaktyki/sfg), odległości wg Przepisów 13–17. */
function ustawSfg(s: StanGry, w: IntencjaZespolu3D, q: ZapytanieTaktyki3D, plan: PlanZespolu, xi: Zawodnik[], xiR: Zawodnik[], B: Boisko): void {
  const sf = q.sfg!; const M = sf.miejsce; const zaw = w.zawodnicy; const pk = PRZEPIS_1;
  const o = obsadaSfg(s, xi, xiR, undefined, s.kluby[q.klubId]?.poziom ?? 6);
  const ustaw = (id: string | undefined, cel: Punkt, zadanie: ZadanieGracza) => { const z = zaw.find((x) => x.id === id); if (z) { z.cel = { x: zakres(cel.x, 0, B.dl), y: zakres(cel.y, 0, B.sz) }; z.zadanie = zadanie; } };
  const wolni = () => zaw.filter((z) => z.zadanie === "pozycja" || z.zadanie === "kryje" || z.zadanie === "pressing");
  const srodek = B.sz / 2, gl = B.dl; // linia bramkowa rywala (atak) — w obronie liczymy od własnej (x = 0)
  w.sfg = { rodzaj: sf.rodzaj, wariant: "", mur: [], liczbaMuru: 0 };
  const gora = M.y < srodek ? -1 : 1; // strona piłki względem środka
  if (sf.rodzaj === "rozny") {
    if (sf.atakujemy) {
      const wyk = gora < 0 ? (o.rozneLewa ?? plan.sfg.karne[0]) : (o.rozneP ?? o.rozneLewa);
      ustaw(wyk, M, "wykonawca"); w.sfg.wykonawca = wyk;
      w.sfg.wariant = (sf.krotko ?? plan.sfg.rozne.krotko) ? "krotko" : plan.sfg.rozne.strefa;
      const miejsca: Punkt[] = [{ x: gl - 6, y: srodek + gora * 3 }, { x: gl - pk.punktKarny, y: srodek }, { x: gl - 6, y: srodek - gora * 3 }, { x: gl - 8, y: srodek }, { x: gl - 13, y: srodek - gora * 6 }];
      plan.sfg.rozne.naGlowki.filter((id) => id !== wyk).slice(0, 5).forEach((id, i) => ustaw(id, miejsca[i], "naGlowki"));
      if (plan.sfg.rozne.blok && !(sf.krotko ?? plan.sfg.rozne.krotko)) { const z = wolni()[0]; if (z) ustaw(z.id, { x: gl - 1.5, y: srodek + gora * 1 }, "zaslona"); } // stoi przed bramkarzem (bez kontaktu)
      if (sf.krotko ?? plan.sfg.rozne.krotko) { const z = wolni().sort((a, b) => b.cel.x - a.cel.x)[0]; if (z) ustaw(z.id, { x: gl - 4, y: M.y - gora * 12 }, "bieg"); }
      // asekuracja: dwaj z tyłu na połowie rywala, reszta na skraju pola karnego
      const reszta = wolni().filter((z) => z.slot !== "BR").sort((a, b) => a.cel.x - b.cel.x);
      // G4.24 C (zgłoszenie sesji 4): liczba w polu strzału wg wyniku i czasu — Casal, Losada, Maneiro, Ardá 2017 (RIMCAFD 17(68):715–728,
      // 902 rożne Euro 2012 i MŚ 2010): przy remisie i prowadzeniu 2–5 atakujących w pozycji do strzału, przy porażce w 60–90′ — 6 i więcej
      // (wtedy jeden asekurujący, reszta w polu karnym między punktem karnym a polem bramkowym — miejsca MODEL)
      const goni = !!q.stan && q.stan.roznica < 0 && q.stan.minuta >= 60;
      const ileAsek = goni ? 1 : 2;
      reszta.slice(0, ileAsek).forEach((z, i) => ustaw(z.id, { x: B.dl * 0.55, y: srodek + (i ? 10 : -10) }, "asekuracja"));
      reszta.slice(ileAsek).forEach((z, i) => ustaw(z.id, goni ? { x: gl - 9 - (i % 2) * 3, y: srodek + (i - 1) * 5 } : { x: gl - pk.poleKarne.glebokosc - 2, y: srodek + (i - 1) * 9 }, goni ? "naGlowki" : "pozycja"));
    } else {
      // obrona rożnego (piłka przy NASZEJ linii bramkowej: x ≈ 0)
      w.sfg.wariant = plan.sfg.rozne.obrona;
      const strefa = plan.sfg.rozne.obrona === "indywidualne" ? o.strefa.slice(0, 2) : o.strefa;
      strefa.forEach((id, i) => ustaw(id, { x: pk.poleBramkowe.glebokosc, y: srodek + (i - (strefa.length - 1) / 2) * 4 }, "strefa"));
      if (o.slupekBliski) ustaw(o.slupekBliski, { x: 0.5, y: srodek + gora * (pk.bramka.szer / 2 - 0.3) }, "slupek");
      if (o.slupekDaleki) ustaw(o.slupekDaleki, { x: 0.5, y: srodek - gora * (pk.bramka.szer / 2 - 0.3) }, "slupek");
      // G6-45: kto zostaje wysoko na kontrę — wg nastawienia: autobus / obronne nikt (wszyscy w polu karnym), zrównoważone jeden,
      // ofensywne dwóch (drugi: najlepszy wolny napastnik / skrzydłowy, bliżej linii bocznej po drugiej stronie) — MODEL
      const ileKontra = q.nastawienie === "autobus" || q.nastawienie === "obronne" ? 0 : q.nastawienie === "ofensywne" ? 2 : 1;
      if (o.naKontre && ileKontra >= 1) ustaw(o.naKontre, { x: B.dl * 0.5 + 2, y: srodek }, "kontra");
      else if (o.naKontre) ustaw(o.naKontre, { x: pk.poleKarne.glebokosc - 2, y: srodek - gora * 8 }, "strefa");
      if (ileKontra >= 2) { const drugi = zaw.filter((z) => z.slot !== "BR" && z.id !== o.naKontre && z.zadanie !== "slupek" && ["NAP", "DN", "LS", "PS"].includes(z.slot)).sort((a, b) => (xi.find((x) => x.id === b.id)?.umiej ?? 0) - (xi.find((x) => x.id === a.id)?.umiej ?? 0) || (a.id < b.id ? -1 : 1))[0];
        if (drugi) ustaw(drugi.id, { x: B.dl * 0.42, y: srodek - gora * 18 }, "kontra"); }
      // krycie indywidualne: najgroźniejsi w powietrzu u rywala (rdzeń 3D dostaje id w `kryje`)
      if (plan.sfg.rozne.obrona !== "strefowe") {
        const groz = [...xiR].filter((z) => z.poz !== "BR").sort((a, b) => (b.wzrost ?? 180) - (a.wzrost ?? 180) || (a.id < b.id ? -1 : 1));
        wolni().filter((z) => z.slot !== "BR").slice(0, plan.sfg.rozne.obrona === "indywidualne" ? 6 : 3).forEach((z, i) => { if (groz[i]) { z.kryje = groz[i].id; z.zadanie = "kryje"; z.cel = { x: 9 + (i % 3) * 2, y: srodek + ((i % 3) - 1) * 6 }; } });
      }
      // Przepis 17.2: przy chorągiewce (krótki rożny) obrońca ≥ 9,15 m od łuku
      const k = wolni().filter((z) => z.slot !== "BR")[0];
      if (k) ustaw(k.id, { x: M.x + (ROZNY_ODLEGLOSC_M + 0.5) * 0.6, y: M.y - gora * (ROZNY_ODLEGLOSC_M + 0.5) * 0.8 }, "pozycja");
    }
  } else if (sf.rodzaj === "wolny") {
    if (!sf.atakujemy) {
      // mur na prostej piłka → środek bramki, 9,15 m od piłki (Przepis 13.2); liczba z planu SFG obrony
      const n = Math.min(plan.sfg.wolne.mur, wolni().length);
      const doBramki = { x: 0 - M.x, y: srodek - M.y }, d = Math.hypot(doBramki.x, doBramki.y) || 1;
      const sx = M.x + doBramki.x / d * RZUT_WOLNY_ODLEGLOSC_M, sy = M.y + doBramki.y / d * RZUT_WOLNY_ODLEGLOSC_M;
      const px = -doBramki.y / d, py = doBramki.x / d; // prostopadle do linii strzału
      const mur = wolni().filter((z) => z.slot !== "BR").sort((a, b) => (b.slot === "NAP" ? 1 : 0) - (a.slot === "NAP" ? 1 : 0) || (a.id < b.id ? -1 : 1)).slice(0, n);
      mur.forEach((z, i) => ustaw(z.id, { x: sx + px * (i - (n - 1) / 2) * 0.6, y: sy + py * (i - (n - 1) / 2) * 0.6 }, "mur"));
      w.sfg.mur = mur.map((z) => z.id); w.sfg.liczbaMuru = n; w.sfg.wariant = `mur ${n}`;
    } else {
      const wyk = plan.sfg.wolne.styl === "dosrodkowanie" ? (o.wolneDosr ?? o.wolneStrzal) : (o.wolneStrzal ?? o.wolneDosr);
      ustaw(wyk, M, "wykonawca"); w.sfg.wykonawca = wyk; w.sfg.wariant = plan.sfg.wolne.styl;
      plan.sfg.rozne.naGlowki.filter((id) => id !== wyk).slice(0, 4).forEach((id, i) => ustaw(id, { x: gl - 8 - i * 2, y: srodek + (i - 1.5) * 4 }, "naGlowki"));
    }
  } else if (sf.rodzaj === "karny") {
    if (sf.atakujemy) {
      const wyk = plan.sfg.karne.find((id) => zaw.some((z) => z.id === id));
      ustaw(wyk, { x: gl - pk.punktKarny, y: srodek }, "wykonawca"); w.sfg.wykonawca = wyk;
    }
    // Przepis 14.1: pozostali poza polem karnym i ≥ 9,15 m od punktu karnego (łuk) — rozstawieni na skraju łuku
    const xPola = sf.atakujemy ? gl - pk.poleKarne.glebokosc - 1 : pk.poleKarne.glebokosc + 1;
    const xPunktu = sf.atakujemy ? gl - pk.punktKarny : pk.punktKarny;
    wolni().filter((z) => z.slot !== "BR").forEach((z, i) => {
      const y = srodek + (i - 4.5) * 3.2; const dy = y - srodek;
      const minX = Math.sqrt(Math.max(0, (KARNY_ODLEGLOSC_M + 0.3) ** 2 - dy * dy));
      ustaw(z.id, { x: sf.atakujemy ? Math.min(xPola, xPunktu - minX) : Math.max(xPola, xPunktu + minX), y }, "pozycja");
    });
    if (!sf.atakujemy) { const br = zaw.find((z) => z.slot === "BR"); if (br) br.cel = { x: 0, y: srodek }; } // bramkarz na linii (Przepis 14.1)
  } else if (sf.rodzaj === "rzutOdBramki") {
    // Przepis 16 (IFAB): przeciwnicy poza polem karnym, dopóki piłka nie jest w grze (kopnięta i wyraźnie w ruchu); koledzy mogą
    // stać w polu karnym. Wariant: krótko (stoperzy rozchodzą się do narożników pola karnego, defensywny pomocnik schodzi) albo
    // długo (drużyna wychodzi, napastnicy przy linii środkowej) — z instrukcji „wznowienie”; „mieszane”: długo, gdy rywal pressuje wysoko.
    const t = taktykaKlubu(s, q.klubId), tR = taktykaKlubu(s, q.rywalId);
    const wz = t.wznowienie ?? (t.rozegranie === "krotkie" ? "krotko" : t.rozegranie === "dlugie" || t.rozegranie === "bezposrednie" ? "dlugo" : "mieszane");
    if (sf.atakujemy) {
      const br = zaw.find((z) => z.slot === "BR"); if (br) { br.cel = { x: M.x, y: M.y }; br.zadanie = "wykonawca"; w.sfg.wykonawca = br.id; }
      const dlugo = wz === "dlugo" || (wz === "mieszane" && tR.pressing === "wysoki");
      w.sfg.wariant = dlugo ? "dlugo" : "krotko";
      const pole = zaw.filter((z) => z.slot !== "BR").sort((a, b) => a.cel.x - b.cel.x || (a.id < b.id ? -1 : 1));
      if (dlugo) pole.forEach((z) => { z.cel = { x: zakres(z.cel.x + 12, 18, B.dl / 2 + 4), y: z.cel.y }; });
      else {
        const [s1, s2, dp] = pole; const pkSz = pk.szerPolaKarnego / 2;
        if (s1 && s2) { const lewy = s1.cel.y < s2.cel.y ? s1 : s2, prawy = lewy === s1 ? s2 : s1; lewy.cel = { x: 4, y: srodek - pkSz + 1 }; prawy.cel = { x: 4, y: srodek + pkSz - 1 }; }
        if (dp) dp.cel = { x: pk.poleKarne.glebokosc + 3, y: srodek };
      }
    } else {
      const xMax = gl - pk.poleKarne.glebokosc - 0.5, pkSz = pk.szerPolaKarnego / 2;
      w.sfg.wariant = t.pressing === "wysoki" ? "pressing" : "blok";
      for (const z of zaw) {
        if (z.slot === "BR") continue;
        if (t.pressing !== "wysoki") z.cel = { x: Math.min(z.cel.x, gl - 35), y: z.cel.y }; // średni blok: rywal rozgrywa, my czekamy
        if (z.cel.x > xMax && Math.abs(z.cel.y - srodek) < pkSz + 0.5) z.cel = { x: xMax, y: z.cel.y };
      }
    }
  } else if (sf.rodzaj === "aut") {
    if (sf.atakujemy) {
      const wyk = plan.sfg.auty.wykonawca && zaw.some((z) => z.id === plan.sfg.auty.wykonawca) ? plan.sfg.auty.wykonawca : wolni().filter((z) => z.slot !== "BR").sort((a, b) => odl(a.cel, M) - odl(b.cel, M))[0]?.id;
      ustaw(wyk, M, "wykonawca"); w.sfg.wykonawca = wyk;
      const dlugi = plan.sfg.auty.dlugie && M.x >= B.dl - 30;
      w.sfg.wariant = dlugi ? "dlugi" : "krotki";
      if (dlugi) plan.sfg.rozne.naGlowki.filter((id) => id !== wyk).slice(0, 4).forEach((id, i) => ustaw(id, { x: gl - 6 - i * 2.5, y: srodek + (i - 1.5) * 3.5 }, "naGlowki"));
    } else {
      // G6-44: wrzut rywala blisko naszego pola karnego (< 30 m od bramki) — obrona strefowa jak przy dośrodkowaniu: stoperzy na
      // bliższym słupku (5,5 m), w środku (8,5 m) i na dalszym (7 m), jeden zawodnik w strefie zgrania (12,5 m) — MODEL
      if (M.x < 30) {
        const bok = M.y < srodek ? -1 : 1;
        const so = zaw.filter((z) => z.slot === "SO" && z.zadanie !== "kryje").sort((a, b) => (a.id < b.id ? -1 : 1));
        const miejsca: Punkt[] = [{ x: 5.5, y: srodek + bok * 2.5 }, { x: 8.5, y: srodek }, { x: 7, y: srodek - bok * 3 }];
        so.slice(0, 3).forEach((z, i) => { z.cel = miejsca[i]; z.zadanie = "pozycja"; });
        const dp = zaw.filter((z) => (z.slot === "DP" || z.slot === "SP") && z.zadanie !== "kryje").sort((a, b) => odl(a.cel, { x: 12.5, y: srodek }) - odl(b.cel, { x: 12.5, y: srodek }) || (a.id < b.id ? -1 : 1))[0];
        if (dp) dp.cel = { x: 12.5, y: srodek + bok * 3 };
        w.sfg.wariant = "obrona wrzutu w polu karnym";
      }
      // Przepis 15.2: przeciwnicy ≥ 2 m od miejsca wrzutu
      for (const z of zaw) {
        const d = odl(z.cel, M); if (d >= WRZUT_ODLEGLOSC_M + 0.2) continue;
        if (d < 0.01) { z.cel = { x: M.x, y: M.y + (M.y < srodek ? 1 : -1) * (WRZUT_ODLEGLOSC_M + 0.2) }; continue; }
        const k = (WRZUT_ODLEGLOSC_M + 0.2) / d; z.cel = { x: M.x + (z.cel.x - M.x) * k, y: M.y + (z.cel.y - M.y) * k };
      }
    }
  }
  w.sfg.liczbaMuru ||= 0;
}

/** Zasłona przy WŁASNYM rzucie wolnym, gdy rywal ustawił mur: przy murze z ≥ 3 zawodników odstęp ≥ 1 m (Przepis 13.2).
 *  `mur` — punkty muru rywala w ramce tej drużyny. Zwraca miejsce zasłaniającego (albo null, gdy plan bez zasłony). */
export function miejsceZaslony(plan: PlanZespolu, mur: Punkt[]): Punkt | null {
  if (!plan.sfg.wolne.zaslona || !mur.length) return null;
  const sr = { x: mur.reduce((a, p) => a + p.x, 0) / mur.length, y: mur.reduce((a, p) => a + p.y, 0) / mur.length };
  const odstep = mur.length >= MUR_PROG_ZAWODNIKOW ? MUR_ODSTEP_ATAKUJACYCH_M + 0.1 : 0.3;
  return { x: sr.x + odstep, y: sr.y };
}

/** Wygodne zapytanie z meczu na żywo (MeczLive): skład po zmianach, formacja i nastawienie w tej minucie. `sd` — drużyna. */
export function intencjaZMeczuNaZywo(s: StanGry, m: { dom: ZespolPlanuAI; gosc: ZespolPlanuAI },
  sd: "dom" | "gosc", pilka: Punkt, faza: FazaGry, o: { wyzwalacz?: Wyzwalacz; sfg?: StalyFragment; boisko?: Boisko } = {}): IntencjaZespolu3D {
  const z = sd === "dom" ? m.dom : m.gosc, r = sd === "dom" ? m.gosc : m.dom;
  const reczne = z.klubId === s.mojKlub && !!s.taktyka?.reczneSloty && z.naBoisku.length === 11 && z.formacja === s.taktyka.formacja; // jak `sila` w meczNaZywo
  return intencjaTaktyczna3D(s, { klubId: z.klubId, rywalId: r.klubId, naBoisku: z.naBoisku, naBoiskuRywala: r.naBoisku, formacja: z.formacja, nastawienie: z.nastawienie, pressing: pressingPlanuAI(z), pilka, faza, reczne, ...o });
}
