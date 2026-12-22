// Oferty dla zawodnika (2.0.2): transfery, wypożyczenia, testy w klubach, nowa umowa w obecnym klubie, wolny zawodnik.
// Źródła ofert to ten sam żywy rynek co u menedżera: chetniNaZawodnika / klubyDoWypozyczenia (rynekTransferowy/operacje),
// licytacje generatora rynku (s.oferty → ofertaZRynku), plotki (generatorRynku/plotki). Kwoty i zgoda klubu — te same
// funkcje co transfery AI (generatorRynku/umowy: kwotaAI, wykonajTransferAI; amatorzy: zgodaNaZmiane, ekwiwalent),
// wypożyczenie — sezon.ts: wypozyczDoKlubu, badania — rynekTransferowy/przepisy: ryzykoMedyczne.
// Rozmowy trwają dni: propozycja → odpowiedź klubu po 1–2 dniach (zgoda / kontra / zerwanie, najwyżej 3 rundy) → zgoda
// obecnego klubu → badania → rejestracja w oknie szczebla nowego klubu (wolny zawodnik — w każdej chwili).
import { zlMies } from "../przepisyKadrowe/pensje"; // punkt 43 (#19): pensje w zł/mies.
import { blokadaZmianyKlubu } from "../transfery";
import type { Klub, Oferta, StanGry, Zawodnik } from "../types";
import { chetniNaZawodnika, klubyDoWypozyczenia, budzetTransferowyAI } from "../rynekTransferowy/operacje";
import { decyzjaKlubuPoBadaniach, kwotaPoBadaniach, wynikBadan } from "../przepisyTransferowe/badania";
import { losujPlatnoscWarunkowa, opisWarunku } from "../przepisyTransferowe/warunkowe";
import { kwotaAI, wykonajTransferAI, type WarunkiAI } from "../generatorRynku/umowy";
import { zgodaNaZmiane } from "../generatorRynku/amatorzy";
import { dodajPlotke, tekstZainteresowania, zrodloPlotki, tekstPrzecieku } from "../generatorRynku/plotki";
import { profilAgenta, prowizjaAgentaDla } from "../generatorRynku";
import { wypozyczDoKlubu } from "../sezon";
import { nadajNumerNowemu, przejscieDoKlubu, zakresUmiej } from "../swiat";
import { miejsceWKadrze } from "../rynekRealia";
import { zapiszTransfer } from "../rejestrTransferow";
import { minutyZawodnika } from "../szatnia/decyzja";
import { zl, odm } from "../losuj";
import { ROLA_NAZWA } from "../transfery";
import type { Rng } from "../generatorWydarzen/los";
import type { OfertaZawodnika, TypKontraktu, TypOferty, WarunkiOferty } from "./typy";
import { dzienK, losK, nowyIdK, r100, stanKontraktow, wiescK } from "./stan";
import { NAZWA_TYPU, ekwiwalentDla, kontraktTypSilnika, maksLat, moznaZarejestrowac, transferZagranicznyMozliwy, typKontraktu, typUmowyKlubu, walidujWarunki, WIEK_KONTRAKTU } from "./przepisy";
import { ocenaZadanKlubu, warunkiKlubu, koniecKontraktu } from "./warunki";
import { wplywAgenta, mandatAgenta } from "./agent";
import { wplywDoPortfela } from "./portfel";
import { opisZapisow, ustawZapisy } from "./zapisy";
import { poZmianieKlubu } from "./haki";
import { rozmowaKontraktowa, type DaneKontraktu, type ScenaKontraktu } from "../generatorRozmow/kontrakty";
import { ostatniePolRoku, zapiszUmoweWstepna } from "../przepisyTransferowe/umowaWstepna";
import { wpisPlatformy } from "../przepisyTransferowe/agenci";
import { zaplacEkwiwalent } from "../przepisyTransferowe/szkolenie";
import { koncowkaOkna } from "../generatorRynku/okna";
import { klauzuleWypozyczenia } from "../przepisyTransferowe/wypozyczenia";
import { kandydatWymiany, wartoscWWymianie, wykonajWymianeKlubow } from "../przepisyTransferowe/wymiana";
import { imieINazwisko } from "../odmiana";
import { mnoznikSprzedazy } from "../przepisyTransferowe/sprzedaz";
import { tekstRozmowy } from "../generatorRozmow/rejestr";

const KONCOWE = new Set(["zrealizowana", "odrzucona", "wygasla"]);
const W_TOKU = new Set(["zgodaKlubu", "medyczne", "czekaNaOkno"]);
const aktywny = (k?: Klub) => !!k && !k.pozaLiga && !k.pozaPiramida && !k.wycofany && !k.rezerwaDla;
const MAX_OTWARTYCH = 4;

export const NAZWA_OFERTY: Record<TypOferty, string> = { transfer: "transfer", wolny: "umowa (wolny zawodnik)", wypozyczenie: "wypożyczenie", test: "zaproszenie na testy", przedluzenie: "nowa umowa w klubie" };
export const NAZWA_ETAPU: Record<OfertaZawodnika["etap"], string> = {
  nowa: "czeka na Twoją decyzję", negocjacje: "klub analizuje Twoje żądania", test: "testy w klubie", zgodaKlubu: "rozmowy klubów", medyczne: "badania medyczne",
  czekaNaOkno: "uzgodniona — czeka na okno transferowe", zrealizowana: "zrealizowana", odrzucona: "zakończona", wygasla: "wygasła",
};

/** Oferty zawodnika: aktywne i ostatnio zakończone (najnowsze pierwsze). */
export function ofertyZawodnika(s: StanGry, zid: string, zZakonczonymi = true): OfertaZawodnika[] {
  return (s.kontrakty?.oferty ?? []).filter((o) => o.zid === zid && (zZakonczonymi || !KONCOWE.has(o.etap))).sort((a, b) => b.dzien - a.dzien);
}
const otwarte = (s: StanGry, zid: string) => ofertyZawodnika(s, zid, false);
const wToku = (s: StanGry, zid: string) => otwarte(s, zid).find((o) => W_TOKU.has(o.etap));

function opisWarunkow(s: StanGry, w: WarunkiOferty, typ: TypKontraktu, poziom?: number): string {
  const zp = opisZapisow(w); const zps = zp.length ? `; ${zp.join(", ")}` : ""; // 2.1.9: zapisy umowy
  if (typ === "amator") return `status amatora (deklaracja gry na ${odm(w.lata, "sezon", "sezony", "sezonów")}, zwrot kosztów)${zps}`;
  const b = [w.bonusGol ? `${zl(w.bonusGol)} za gola` : "", w.bonusMecz ? `${zl(w.bonusMecz)} za mecz` : "", w.klauzula ? `odstępne ${zl(w.klauzula)}` : "", w.udzial ? `${w.udzial}% następnego transferu dla Ciebie` : ""].filter(Boolean);
  return `${zlMies(s, w.pensja, poziom)}, ${odm(w.lata, "sezon", "sezony", "sezonów")}, premia za podpis ${zl(w.premia)}${b.length ? `, ${b.join(", ")}` : ""}, rola: ${ROLA_NAZWA[w.rola]}${zps}`;
}
export const opisOfertyWarunkow = (s: StanGry, o: OfertaZawodnika) => opisWarunkow(s, o.warunki, o.kontrakt, s.kluby[o.klubId]?.poziom);

// ——— rozmowy (generator rozmów 2.0.2: każda wypowiedź unikalna w zapisie gry, ta sama dla obu trybów) ———
/** Fakty warunków do rozmowy (kwoty, lata, rodzaj umowy). */
const faktyWarunkow = (s: StanGry, w: WarunkiOferty, typ: TypKontraktu, poziom?: number): DaneKontraktu => ({ pensja: typ === "amator" ? 0 : w.pensja, lata: w.lata, premia: typ === "amator" ? 0 : w.premia, klauzula: w.klauzula || undefined, typUmowy: NAZWA_TYPU[typ], warunki: opisWarunkow(s, w, typ, poziom) });
const faktyAgenta = (s: StanGry, z: Zawodnik): DaneKontraktu => { const m = mandatAgenta(s, z); return m ? { agent: m.agent, licencja: m.licencja, proc: m.proc } : {}; };
/** Rozmowa sceny: tekst do dziennika oferty i do wiadomości zawodnika (ta sama wypowiedź). */
function rozmowa(s: StanGry, o: OfertaZawodnika | null, z: Zawodnik, ikona: string, sc: ScenaKontraktu, d: DaneKontraktu = {}, wiesc = true): string {
  const t = rozmowaKontraktowa(s, sc, { z, ...d });
  if (o) o.dziennik.push(`${ikona} ${t}`);
  if (wiesc) wiescK(s, z.id, ikona, t);
  return t;
}

function dodajOferte(s: StanGry, o: Omit<OfertaZawodnika, "id" | "dzien" | "rundy" | "dziennik" | "odp"> & { dziennik?: string[] }): OfertaZawodnika {
  const st = stanKontraktow(s);
  const x: OfertaZawodnika = { id: nowyIdK(s, "of"), dzien: dzienK(s), rundy: 0, odp: dzienK(s), ...o, dziennik: o.dziennik ?? [] };
  st.oferty.push(x);
  if (st.oferty.length > 80) st.oferty = st.oferty.filter((y) => !KONCOWE.has(y.etap) || dzienK(s) - y.dzien < 120).slice(-80);
  return x;
}

/** Klub składa ofertę zawodnikowi (wspólne dla rynku, testów, wolnych zawodników). */
export function zlozOferteZawodnikowi(s: StanGry, z: Zawodnik, klubId: string, typ: TypOferty, kwota: number, zrodlo: OfertaZawodnika["zrodlo"], r: Rng, opcje: { ods?: number; procPensji?: number; potrzeba?: number; wstepna?: boolean; wym?: string } = {}): OfertaZawodnika | null {
  const k = s.kluby[klubId]; if (!k) return null;
  if (otwarte(s, z.id).some((o) => o.klubId === klubId && o.typ === typ)) return null;
  const kontrakt: TypKontraktu = typ === "wypozyczenie" ? typKontraktu(z) : typUmowyKlubu(k.poziom, z.wiek);
  const { start, max } = typ === "wypozyczenie"
    ? (() => { const w: WarunkiOferty = { pensja: z.pensja ?? 0, lata: 1, premia: 0, bonusGol: z.bonusy?.gol ?? 0, bonusMecz: z.bonusy?.mecz ?? 0, klauzula: 0, rola: "rotacja" }; return { start: w, max: w }; })()
    : warunkiKlubu(s, z, klubId, kontrakt, r, opcje.potrzeba ?? 1);
  const o = dodajOferte(s, { zid: z.id, klubId, typ, kontrakt, kwota, ...(opcje.ods ? { ods: opcje.ods } : {}), ...(opcje.procPensji != null ? { procPensji: opcje.procPensji } : {}), ...(opcje.wstepna ? { wstepna: true } : {}), ...(opcje.wym ? { wym: opcje.wym } : {}), warunki: start, max, etap: typ === "test" ? "nowa" : "nowa", wazna: dzienK(s) + (typ === "test" ? 5 : 7), zrodlo });
  const stary = z.klubId && z.klubId !== k.id ? s.kluby[z.klubId] : undefined;
  const sc: ScenaKontraktu = typ === "test" ? "testZaproszenie" : typ === "wypozyczenie" ? "ofertaWypozyczenia" : typ === "przedluzenie" ? "ofertaPrzedluzenia" : typ === "wolny" ? "ofertaDlaWolnego" : "ofertaKlubu";
  rozmowa(s, o, z, typ === "test" ? "🧪" : typ === "wypozyczenie" ? "🔁" : typ === "przedluzenie" ? "✍️" : "📨", sc, { klub: k, stary, kwota, procPensji: opcje.procPensji ?? 100, ...faktyWarunkow(s, start, kontrakt, k.poziom) });
  return o;
}

/** Plotka o zawodniku na giełdzie plotek (ten sam generator i ten sam ekran co u menedżera). */
function plotkaOferty(s: StanGry, z: Zawodnik, k: Klub, kwota: number, r: Rng) {
  const { zr, w } = zrodloPlotki(k.poziom, r, true);
  dodajPlotke(s, { z: z.id, t: tekstZainteresowania(s, z, k, r, true, kwota > 0 ? "oferty" : "sondaz", kwota), zr, p: true, moj: true, w });
}

/** Cotygodniowy przegląd rynku dla zawodnika w klubie prowadzonym w grze (s.mojKlub) albo bez klubu. */
export function przegladRynku(s: StanGry, zid: string): void {
  const z = s.zawodnicy[zid]; if (!z) return;
  const st = stanKontraktow(s);
  const ost = st.ostatniaGeneracja[zid] ?? -99;
  if (dzienK(s) - ost < 7) return;
  st.ostatniaGeneracja[zid] = dzienK(s);
  const r = losK(s, "przeglad", zid);
  if (!z.klubId) { ofertyDlaWolnego(s, z, r); return; }
  if (z.przyszlyKlub) return; // 2.1.18 (P72): związany umową wstępną — od 1 lipca nowy klub
  if (z.klubId !== s.mojKlub || otwarte(s, zid).length >= MAX_OTWARTYCH || wToku(s, zid)) return;
  const ag = wplywAgenta(s, z); const m = mandatAgenta(s, z);
  const moj = s.kluby[z.klubId];
  const seniorzy = moj.zawodnicy.includes(zid);
  const forma = 1 + Math.max(-0.4, Math.min(0.5, (z.forma ?? 0) * 0.1));
  // plotki agenta (kontrolowany przeciek) — niezależnie od okna
  if (m && r.szansa(profilAgenta(m.agent).plotkarz * 0.08)) { const p = tekstPrzecieku(s, z, r); const zz = zrodloPlotki(moj.poziom, r, false); dodajPlotke(s, { z: zid, t: p.t, zr: zz.zr, p: false, moj: true, w: zz.w }); }
  if (z.wiek < WIEK_KONTRAKTU && !seniorzy) return; // młodsi juniorzy — akademia, bez rynku
  // świeżo po zmianie klubu (najwyżej jedno przejście na sezon — reguła gry, por. limit rejestracji w jednym sezonie):
  // nowy klub nie oddaje zawodnika, inne kluby nie składają ofert — zostają testy i nowa umowa w obecnym klubie
  const swiezy = st.prezentacje.some((p) => p.zid === zid && dzienK(s) - p.dzien < 300);
  if (swiezy) { ofertaWlasnegoKlubu(s, z, r); return; }
  // 1) kluby chętne do kupna (żywy rynek menedżera)
  if (r.szansa(Math.min(0.85, 0.3 * ag.oferty * forma * (koncowkaOkna(s, moj.poziom) ? 1.5 : 1)))) { // 2.1.19 (P74): deadline day — gorączka ofert jak u menedżera
    const chetni = chetniNaZawodnika(s, zid, 10).filter((c) => (!m || m.licencja || c.klub.poziom > 3) && c.klub.poziom >= moj.poziom - ag.zasieg);
    const c = r.wazone(chetni, (x) => 1 + x.kwota / 1000 + (x.klub.poziom < moj.poziom ? 2 : 0));
    if (c) {
      const ods = !c.amator && z.wiek <= 23 && moj.poziom >= c.klub.poziom && r.szansa(0.45) ? r.wybierz([10, 15, 20]) : undefined;
      // 2.1.19 (P69): część ofert to wymiana zawodnik + gotówka (ta sama wycena co u menedżera i w klubach AI)
      const wz = !c.amator && r.szansa(0.15) ? kandydatWymiany(s, c.klub, z) : undefined;
      const kw = wz ? Math.max(0, r100(c.kwota - wartoscWWymianie(s, wz, c.klub, moj))) : c.kwota;
      const o = zlozOferteZawodnikowi(s, z, c.klub.id, "transfer", kw, "rynek", r, { ods: wz ? undefined : ods, potrzeba: c.opis.includes("pilnie") ? 1.15 : 1, wym: wz?.id });
      if (o && wz) o.dziennik.push(`🔄 Wymiana: ${imieINazwisko(wz)} (${wz.poz}) przechodzi w drugą stronę${kw ? ` + ${zl(kw)} dla ${moj.nazwa}` : ""}.`);
      if (o) plotkaOferty(s, z, c.klub, c.kwota, r);
    }
  }
  // 1b) 2.1.18 (P72): ostatnie 6 miesięcy kontraktu — kluby proponują umowę wstępną (ta sama reguła co kluby AI między sobą)
  if (ostatniePolRoku(s, z) && !otwarte(s, zid).some((o) => o.wstepna) && r.szansa(Math.min(0.6, 0.25 * ag.oferty * forma))) {
    const kl = Object.values(s.kluby).filter((k) => k.id !== moj.id && k.poziom <= moj.poziom && k.poziom >= moj.poziom - 1 - ag.zasieg && k.zawodnicy.length < 30 && z.umiej >= zakresUmiej(k.poziom)[0]);
    const k = r.wybierz(kl); if (k) zlozOferteZawodnikowi(s, z, k.id, "wolny", 0, "rynek", r, { wstepna: true });
  }
  // 2) wypożyczenie: młody zawodnik bez minut — klub proponuje ogranie gdzie indziej
  if (seniorzy && z.wiek <= 23 && !z.macierzysty && s.kolejka >= 4 && !otwarte(s, zid).some((o) => o.typ === "wypozyczenie") && minutyZawodnika(s, z).udzial < 20 && r.szansa(0.35)) {
    const kl = klubyDoWypozyczenia(s, zid, 6).filter((x) => x.klub.poziom >= moj.poziom);
    const w = kl[0];
    if (w) zlozOferteZawodnikowi(s, z, w.klub.id, "wypozyczenie", 0, "zarzad", r, { procPensji: w.g.proc });
  }
  // 3) testy: amator z niższej ligi — klub wyższej klasy z regionu zaprasza na testy
  if (typKontraktu(z) === "amator" && moj.poziom >= 5 && r.szansa(0.12 * forma * ag.oferty)) {
    const kl = Object.values(s.kluby).filter((k) => aktywny(k) && k.id !== moj.id && k.poziom < moj.poziom && k.poziom >= moj.poziom - 2 && (k.woj ?? "") === (moj.woj ?? "") && z.umiej >= zakresUmiej(k.poziom)[0] - 2);
    const k = r.wybierz(kl);
    if (k) zlozOferteZawodnikowi(s, z, k.id, "test", 0, "test", r);
  }
  // 4) nowa umowa w obecnym klubie (kończący się kontrakt, awans klubu do szczebla z kontraktami, wychowanek w kadrze)
  ofertaWlasnegoKlubu(s, z, r);
}

/** Obecny klub proponuje nową umowę (AI decyduje, czy chce). Zwraca ofertę albo null. */
export function ofertaWlasnegoKlubu(s: StanGry, z: Zawodnik, r: Rng, wymus = false): OfertaZawodnika | null {
  if (!z.klubId || z.macierzysty) return null;
  const k = s.kluby[z.klubId];
  if (otwarte(s, z.id).some((o) => o.typ === "przedluzenie")) return null;
  const typ = typUmowyKlubu(k.poziom, z.wiek), obecny = typKontraktu(z);
  const RANGA: Record<TypKontraktu, number> = { amator: 0, kontraktowy: 1, zawodowy: 2 };
  const seniorzy = k.zawodnicy.includes(z.id);
  const konczy = obecny !== "amator" && z.kontraktDo <= s.sezon && (s.kolejka >= 8 || !!s.koniecSezonu);
  const awans = seniorzy && RANGA[typ] > RANGA[obecny];
  if (!wymus && !konczy && !awans) return null;
  const sloty = ({ BR: 2, OBR: 6, POM: 6, NAP: 4 } as Record<string, number>)[z.poz] ?? 5;
  const miejsce = miejsceWKadrze(s, z);
  const chce = z.wiek <= 21 || miejsce <= sloty || wymus && miejsce <= sloty * 1.5;
  if (!chce) { if (konczy && !wymus) rozmowa(s, null, z, "📄", "nieprzedluza", { klub: k }); return null; }
  return zlozOferteZawodnikowi(s, z, k.id, "przedluzenie", 0, "zarzad", r, { potrzeba: miejsce <= sloty / 2 ? 1.1 : 1 });
}

/** Oferty dla wolnego zawodnika: kluby, w których zmieściłby się w kadrze (rejestracja także poza oknem). */
function ofertyDlaWolnego(s: StanGry, z: Zawodnik, r: Rng) {
  if (otwarte(s, z.id).length >= 3) return;
  for (const k of klubyDlaWolnego(s, z).slice(0, 2)) zlozOferteZawodnikowi(s, z, k.id, "wolny", 0, "wolny", r);
}
/** Kluby, które dałyby umowę wolnemu zawodnikowi (szczebel wg umiejętności, region przy niższych ligach). */
export function klubyDlaWolnego(s: StanGry, z: Zawodnik): Klub[] {
  const poz = [...s.ligi.map((l) => l.poziom)].sort((a, b) => a - b);
  const pasuje = poz.filter((p) => z.umiej >= zakresUmiej(p)[0] - 3);
  const cel = pasuje[0] ?? poz[poz.length - 1];
  const woj = (z.kariera ?? []).length ? Object.values(s.kluby).find((k) => k.nazwa === z.kariera[z.kariera.length - 1].klub)?.woj : undefined;
  const r = losK(s, "wolny", z.id);
  return r.tasuj(Object.values(s.kluby).filter((k) => aktywny(k) && k.poziom >= cel && k.poziom <= cel + 2 && (k.poziom < 5 || !woj || k.woj === woj) && s.ligi.some((l) => l.kluby.includes(k.id))))
    .sort((a, b) => a.poziom - b.poziom).slice(0, 6);
}

/** 2.0.5: „brak ofert” w ocenie końca kariery (koniecKariery/decyzja.ts: ocenaKonca) — z tego samego rynku, który składa
 *  oferty zawodnikom w obu trybach. 0 = ma ofertę albo klub go zatrzymuje, 1 = żaden klub w zasięgu go nie chce.
 *  Nie zmienia stanu (nie składa ofert) i nie losuje poza deterministycznym `klubyDlaWolnego`. */
export function brakOfert(s: StanGry, z: Zawodnik): number {
  if (otwarte(s, z.id).some((o) => o.typ !== "test")) return 0;            // oferta w toku (transfer, umowa, przedłużenie)
  if ((s.oferty ?? []).some((o) => o.zawodnikId === z.id)) return 0;       // licytacja klubów na rynku
  const k = z.klubId ? s.kluby[z.klubId] : undefined;
  const wKlubie = !!k && aktywny(k) && k.zawodnicy.includes(z.id);
  if (wKlubie) {
    const umowa = typKontraktu(z) !== "amator" && z.kontraktDo > s.sezon;  // ważny kontrakt na kolejny sezon
    const sloty = ({ BR: 2, OBR: 6, POM: 6, NAP: 4 } as Record<string, number>)[z.poz] ?? 5; // jak ofertaWlasnegoKlubu
    if (miejsceWKadrze(s, z) <= sloty) return umowa ? 0 : 0.1;             // klub chce go zatrzymać
    if (umowa) return 0.3;                                                   // kontrakt trwa, ale poza hierarchią kadry
  }
  const kl = klubyDlaWolnego(s, z);
  if (!kl.length) return 1;
  const najw = Math.min(...kl.map((x) => x.poziom));
  const nizej = k ? Math.max(0, najw - k.poziom) : 0;                       // ile szczebli niżej są chętni
  const doAmatorow = !!k && k.poziom <= 4 && najw > 4;                       // zawodowiec ma oferty tylko od amatorów
  return Math.min(0.9, (nizej ? 0.25 + 0.15 * nizej : 0.2) + (doAmatorow ? 0.3 : 0));
}

/** Oferta z licytacji generatora rynku (s.oferty — w karierze menedżera to decyzja gracza o sprzedaży). */
export function ofertaZRynku(s: StanGry, o: Oferta): void {
  const z = s.zawodnicy[o.zawodnikId]; if (!z) return;
  const r = losK(s, "rynek", z.id, o.klubId || o.zagr || "");
  if (o.zagr) {
    (z.tozsamosc ??= {}).zainteresowanieZagr = true; // 2.1.10: etap celu „Kariera międzynarodowa”
    const kraj = o.zagr.match(/\(([^)]+)\)$/)?.[1] ?? "Niemcy";
    const a = transferZagranicznyMozliwy(z, kraj);
    dodajPlotke(s, { z: z.id, t: rozmowaKontraktowa(s, "plotkaZagranica", { z, klub: o.zagr, kwota: o.kwota }), zr: "z otoczenia klubu", p: true, moj: true, w: 3 });
    const tz = a.dozwolony ? `Zainteresowanie z zagranicy: ${o.zagr}. Klub nie zgodził się na rozmowy w tym oknie.` : `Zainteresowanie z zagranicy: ${o.zagr} — ale jako niepełnoletni nie możesz teraz wyjechać (${a.powod}).`;
    wiescK(s, z.id, "🌍", tekstRozmowy(s, "negocjacje", `zagr|${z.id}|${dzienK(s)}`, tz, { rama: "po" }).tekst);
    return;
  }
  const k = s.kluby[o.klubId]; if (!k) return;
  if ((s.kontrakty?.prezentacje ?? []).some((p) => p.zid === z.id && dzienK(s) - p.dzien < 300)) return; // świeżo po transferze — klub nie rozmawia
  if (o.typ === "wypozyczenie") zlozOferteZawodnikowi(s, z, k.id, "wypozyczenie", 0, "rynek", r, { procPensji: o.procPensji ?? 100 });
  else { const x = zlozOferteZawodnikowi(s, z, k.id, "transfer", o.kwota, "rynek", r, { ods: o.odsprzedazProc }); if (x) plotkaOferty(s, z, k, o.kwota, r); }
}

// ——— decyzje zawodnika ———
function oferta(s: StanGry, id: string): OfertaZawodnika | undefined { return s.kontrakty?.oferty.find((o) => o.id === id); }

/** Żądania zawodnika (kontrpropozycja). Odpowiedź klubu po 1–2 dniach (agent „przeciąga” — dłużej, „szybki” — szybciej). */
export function negocjujOferte(s: StanGry, id: string, w: WarunkiOferty): string | null {
  const o = oferta(s, id); if (!o || o.etap !== "nowa") return "Ta oferta nie czeka na Twoją odpowiedź.";
  if (o.typ === "test" || o.typ === "wypozyczenie") return o.typ === "test" ? "Na testy jedziesz albo nie — tu nie ma czego negocjować." : "Warunki wypożyczenia ustalają kluby — możesz się zgodzić albo odmówić.";
  const z = s.zawodnicy[o.zid];
  const b = walidujWarunki(z.wiek, o.kontrakt, w); if (b) return b;
  if (w.lata > maksLat(z.wiek)) return `Najwyżej ${maksLat(z.wiek)} lata.`;
  o.zadanie = { ...w }; o.etap = "negocjacje"; o.rundy++;
  const ag = z.agent ? profilAgenta(z.agent).os : null;
  o.odp = dzienK(s) + (ag === "przeciaga" ? 2 : ag === "szybki" ? 1 : losK(s, "odp", id).int(1, 2));
  rozmowa(s, o, z, "📝", "zadania", { klub: s.kluby[o.klubId], ...faktyWarunkow(s, w, o.kontrakt, s.kluby[o.klubId]?.poziom), ...faktyAgenta(s, z), mowiAgent: !!z.agent }, false);
  return null;
}

/** Zgoda na warunki klubu (albo na wypożyczenie / testy). */
export function przyjmijOferte(s: StanGry, id: string): string | null {
  const o = oferta(s, id); if (!o || o.etap !== "nowa") return "Ta oferta nie czeka na Twoją odpowiedź.";
  const z = s.zawodnicy[o.zid];
  if (o.typ !== "test" && o.typ !== "przedluzenie" && wToku(s, o.zid)) return "Najpierw zakończ sprawę innego transferu, który już trwa.";
  if (o.typ === "test") { o.etap = "test"; o.test = { do: dzienK(s) + losK(s, "test", id).int(3, 5) }; o.odp = o.test.do; rozmowa(s, o, z, "🧪", "testStart", { klub: s.kluby[o.klubId], dni: o.test.do - dzienK(s) }, false); return null; }
  const b = walidujWarunki(z.wiek, o.kontrakt, o.warunki); if (b) return b;
  if (o.typ !== "przedluzenie" && o.klubId !== z.klubId && !o.wstepna) { const bl = blokadaZmianyKlubu(s, z, o.klubId); if (bl) return bl; } // łatka 1.17: ta sama reguła co u menedżera (okno dla związanych umową — etap „czekaNaOkno”)
  o.zadanie = { ...o.warunki };
  o.etap = o.typ === "przedluzenie" ? "medyczne" : "zgodaKlubu"; o.odp = dzienK(s) + 1;
  // 2.1.19 (P74): zgoda w otwartym oknie (także w deadline day) — transfer rejestruje się po badaniach, nawet gdy okno się zamknie
  if (o.typ !== "przedluzenie" && !o.wstepna && moznaZarejestrowac(s, z, o.klubId)) { o.wOknie = true; if (koncowkaOkna(s, s.kluby[o.klubId]?.poziom ?? 1)) o.dziennik.push("⏳ Deadline day — dokumenty złożone przed zamknięciem okna, rejestracja po badaniach."); }
  (o as OfertaZawodnika & { od?: string }).od = z.klubId ?? undefined;
  rozmowa(s, o, z, "✅", "zgadzamSie", { klub: s.kluby[o.klubId], ...faktyWarunkow(s, o.warunki, o.kontrakt, s.kluby[o.klubId]?.poziom) }, false);
  return null;
}

export function odrzucOferte(s: StanGry, id: string): string | null {
  const o = oferta(s, id); if (!o || KONCOWE.has(o.etap)) return "Oferta jest już nieaktualna.";
  if (W_TOKU.has(o.etap) && o.etap !== "czekaNaOkno") return "Kluby już rozmawiają — za późno na wycofanie.";
  o.etap = "odrzucona"; o.powod = "odrzuciłeś ofertę";
  const z = s.zawodnicy[o.zid]; if (z) rozmowa(s, o, z, "✋", "odrzucam", { klub: s.kluby[o.klubId] }, false);
  return null;
}

// ——— codzienna obsługa ———
/** Codziennie: odpowiedzi klubów, testy, zgoda obecnego klubu, badania, rejestracja w oknie. */
export function dzienOfert(s: StanGry, zid: string): void {
  for (const o of otwarte(s, zid)) {
    if (s.kontrakty!.oferty.indexOf(o) < 0 || KONCOWE.has(o.etap)) continue;
    const z = s.zawodnicy[o.zid]; const k = s.kluby[o.klubId];
    if (!z || !k) { zakoncz(o, "odrzucona", "klub albo zawodnik nie istnieje"); continue; }
    const od = (o as OfertaZawodnika & { od?: string }).od;
    if (W_TOKU.has(o.etap) && od !== undefined && (z.klubId ?? undefined) !== od && o.typ !== "przedluzenie") { zakoncz(o, "odrzucona", "zmieniłeś klub w międzyczasie"); continue; }
    if (o.etap === "nowa") { if (dzienK(s) > o.wazna) { zakoncz(o, "wygasla", "brak odpowiedzi"); rozmowa(s, o, z, "⌛", "wygasla", { klub: k }); } continue; }
    if (o.odp > dzienK(s)) continue;
    if (o.etap === "negocjacje") odpowiedzKlubu(s, o, z, k);
    else if (o.etap === "test") wynikTestu(s, o, z, k);
    else if (o.etap === "zgodaKlubu") zgodaKlubu(s, o, z, k);
    else if (o.etap === "medyczne") badania(s, o, z, k);
    else if (o.etap === "czekaNaOkno") { if (moznaZarejestrowac(s, z, k.id)) wykonaj(s, o, z, k); }
  }
}

/** Koniec oferty: etap i powód (powód widać w statusie oferty; rozmowę zapisuje scena generatora). */
function zakoncz(o: OfertaZawodnika, etap: "odrzucona" | "wygasla" | "zrealizowana", powod: string) { o.etap = etap; o.powod = powod; }

function odpowiedzKlubu(s: StanGry, o: OfertaZawodnika, z: Zawodnik, k: Klub) {
  const d = o.zadanie!; const oc = ocenaZadanKlubu(o.max, d);
  if (oc >= 0.98) {
    o.warunki = { ...d }; o.etap = "nowa"; o.wazna = dzienK(s) + 5;
    rozmowa(s, o, z, "✅", "klubAkceptuje", { klub: k, ...faktyWarunkow(s, o.warunki, o.kontrakt, s.kluby[o.klubId]?.poziom), ...faktyAgenta(s, z) });
  } else if (oc >= 0.82 && o.rundy < 3) {
    const w = o.warunki, m = o.max;
    o.warunki = { ...d, pensja: Math.min(m.pensja, Math.round((w.pensja + d.pensja) / 20) * 10), premia: Math.min(m.premia, r100((w.premia + d.premia) / 2)), bonusGol: Math.min(Math.max(m.bonusGol, w.bonusGol), d.bonusGol), bonusMecz: Math.min(Math.max(m.bonusMecz, w.bonusMecz), d.bonusMecz), klauzula: m.klauzula ? Math.max(d.klauzula, r100(m.klauzula * 0.85)) : 0, udzial: Math.min(m.udzial ?? 0, d.udzial ?? 0), lata: Math.min(d.lata, m.lata + 1, maksLat(z.wiek)) };
    o.etap = "nowa"; o.wazna = dzienK(s) + 5;
    rozmowa(s, o, z, "↩", "klubKontra", { klub: k, runda: o.rundy, rundyMax: 3, ...faktyWarunkow(s, o.warunki, o.kontrakt, s.kluby[o.klubId]?.poziom), ...faktyAgenta(s, z) });
  } else {
    zakoncz(o, "odrzucona", `${k.nazwa} zrywa rozmowy — żądania za wysokie`); rozmowa(s, o, z, "❌", "klubZrywa", { klub: k, ...faktyAgenta(s, z) });
  }
}

function wynikTestu(s: StanGry, o: OfertaZawodnika, z: Zawodnik, k: Klub) {
  const kadra = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((x) => x && x.poz === z.poz).sort((a, b) => b.umiej - a.umiej);
  const prog = kadra[Math.min(kadra.length - 1, ({ BR: 1, OBR: 4, POM: 4, NAP: 2 } as Record<string, number>)[z.poz] ?? 3)]?.umiej ?? zakresUmiej(k.poziom)[0];
  const r = losK(s, "werdykt", o.id);
  const ocena = z.umiej + (z.forma ?? 0) * 0.6 + r.int(-3, 3);
  o.test!.ocena = Math.round((ocena - prog) * 10) / 10;
  if (ocena >= prog - 1) {
    zakoncz(o, "zrealizowana", `testy udane — trener ${k.nazwa} chce Cię w kadrze`);
    rozmowa(s, o, z, "🧪", "testUdany", { klub: k });
    const kw = z.klubId && typKontraktu(z) === "amator" ? ekwiwalentDla(s, z, k.id) : 0;
    zlozOferteZawodnikowi(s, z, k.id, z.klubId ? "transfer" : "wolny", kw, "test", r);
  } else {
    zakoncz(o, "odrzucona", `testy w ${k.nazwa} nieudane — „jeszcze nie ten poziom”`); rozmowa(s, o, z, "🧪", "testNieudany", { klub: k });
  }
}

function zgodaKlubu(s: StanGry, o: OfertaZawodnika, z: Zawodnik, k: Klub) {
  const r = losK(s, "zgoda", o.id);
  const stary = z.klubId ? s.kluby[z.klubId] : undefined;
  if (o.typ === "wolny" || o.typ === "wypozyczenie" || !stary) { o.etap = "medyczne"; o.odp = dzienK(s) + 1; return; }
  if (typKontraktu(z) === "amator") {
    const d = zgodaNaZmiane(s, z, k, r);
    if (!d.zgoda) { zakoncz(o, "odrzucona", d.powod); rozmowa(s, o, z, "❌", "odmowaAmatora", { klub: k, stary, powod: d.powod }); return; }
    o.kwota = d.ekwiwalent || d.porozumienie;
    (o as OfertaZawodnika & { typT?: string }).typT = d.ekwiwalent ? "ekwiwalent" : d.porozumienie ? "zgoda" : "wolny";
    rozmowa(s, o, z, "✅", "zgodaAmatora", { klub: k, stary, powod: d.powod }, false);
  } else if (z.klauzula && o.max.klauzula >= 0 && budzetTransferowyAI(k) >= z.klauzula && o.kwota < z.klauzula && r.szansa(0.5)) {
    o.kwota = z.klauzula; (o as OfertaZawodnika & { typT?: string }).typT = "klauzula";
    rozmowa(s, o, z, "📜", "odstepne", { klub: k, stary, kwota: z.klauzula }, false);
  } else if (!(z.klauzula && o.kwota >= z.klauzula)) {
    const prog = r100(kwotaAI(s, z, stary, k) * 0.9 * mnoznikSprzedazy(s, stary, z)); // 2.1.20 (P78): finanse klubu + prośba o transfer (jak cena wywoławcza)
    if (o.kwota < prog) {
      const budzet = budzetTransferowyAI(k);
      if (budzet >= prog && r.szansa(0.6)) { rozmowa(s, o, z, "↩", "klubDoplaca", { klub: k, stary, prog }, false); o.kwota = prog; }
      else { zakoncz(o, "odrzucona", `${stary.nazwa} nie puszcza Cię za ${zl(o.kwota)} (oczekuje ok. ${zl(prog)})`); rozmowa(s, o, z, "❌", "klubNiePuszcza", { klub: k, stary, kwota: o.kwota, prog }); return; }
    }
  } else (o as OfertaZawodnika & { typT?: string }).typT = "klauzula";
  o.etap = "medyczne"; o.odp = dzienK(s) + 1;
  rozmowa(s, o, z, "🤝", "klubySieDogadaly", { klub: k, stary, kwota: o.kwota, ods: o.ods });
}

function badania(s: StanGry, o: OfertaZawodnika, z: Zawodnik, k: Klub) {
  // 2.1.18 (P54): ten sam stopniowany wynik badań co u menedżera i w transferach AI (przepisyTransferowe/badania.ts);
  // decyzję podejmuje klub (tu: klub AI) — przed podpisem, bo ważność umowy nie może zależeć od badań (RSTP art. 18 ust. 4)
  if (o.typ !== "przedluzenie" && o.typ !== "wypozyczenie" && !o.bad) {
    o.bad = wynikBadan(s, z, `of|${o.id}`);
    const d = decyzjaKlubuPoBadaniach(o.bad);
    if (d === "zerwij") { zakoncz(o, "odrzucona", `badania medyczne w ${k.nazwa}: ${o.bad.opis} — klub wycofuje ofertę`); rozmowa(s, o, z, "🩺", "badaniaUraz", { klub: k }); return; }
    if (d === "renegocjuj") {
      if (o.kwota > 0) { o.kwota = kwotaPoBadaniach(o.kwota, o.bad); o.dziennik.push(`🩺 Badania: ${o.bad.opis} — ${k.nazwa} obniża kwotę dla Twojego klubu o ${Math.round(o.bad.obnizka * 100)}% (${zl(o.kwota)}).`); }
      else if (o.warunki.premia > 0) { o.warunki = { ...o.warunki, premia: r100(o.warunki.premia * (1 - o.bad.obnizka)) }; o.dziennik.push(`🩺 Badania: ${o.bad.opis} — ${k.nazwa} obniża premię za podpis do ${zl(o.warunki.premia)}.`); }
    }
    if (o.bad.werdykt === "leczenie") { o.odp = dzienK(s) + o.bad.dni; o.dziennik.push(`🩺 Badania: ${o.bad.opis} — podpis za ${o.bad.dni} dni.`); return; }
  }
  if (o.wstepna) { // 2.1.18 (P72): umowa wstępna — podpis teraz, przejście 1 lipca (transfery.ts → realizujUmowyWstepne)
    if (!ostatniePolRoku(s, z)) { zakoncz(o, "odrzucona", "umowę wstępną można zawrzeć tylko w ostatnich 6 miesiącach kontraktu"); return; }
    zapiszUmoweWstepna(s, z, k, { ...o.warunki }, o.kontrakt);
    for (const x of otwarte(s, z.id)) if (x !== o) zakoncz(x, "odrzucona", "nieaktualna — podpisałeś umowę wstępną");
    zakoncz(o, "zrealizowana", `umowa wstępna z ${k.nazwa} — od 1 lipca, wolny transfer (obecny klub zawiadomiony na piśmie)`);
    wiescK(s, z.id, "📝", `Podpisałeś umowę wstępną z ${k.nazwa}. Obecny klub został zawiadomiony; przejście 1 lipca jako wolny zawodnik.`);
    return;
  }
  if (moznaZarejestrowac(s, z, k.id) || o.typ === "przedluzenie" || o.wOknie) wykonaj(s, o, z, k);
  else { o.etap = "czekaNaOkno"; rozmowa(s, o, z, "🗓", "czekaNaOkno", { klub: k }); }
}

/** Nowa umowa w kontrakcie zawodnika (oba tryby). */
export function zastosujKontrakt(s: StanGry, z: Zawodnik, typ: TypKontraktu, w: WarunkiOferty, klub: Klub): string[] {
  const out: string[] = [];
  z.kontraktTyp = kontraktTypSilnika(typ);
  z.pensja = typ === "amator" ? 0 : w.pensja;
  z.kontraktDo = koniecKontraktu(s, w.lata, z.wiek); z.kontraktOd = s.koniecSezonu ? s.sezon + 1 : s.sezon;
  z.bonusy = typ === "amator" ? undefined : { gol: w.bonusGol, mecz: w.bonusMecz };
  if (typ === "zawodowy" && w.klauzula > 0) z.klauzula = w.klauzula; else delete z.klauzula;
  if (typ !== "amator" && (w.udzial ?? 0) > 0) z.udzialTransferu = w.udzial; else delete z.udzialTransferu;
  ustawZapisy(s, z, w, klub.id); // 2.1.9: zapisy umowy (hala i plaża, premie, spadek, świadczenia, szkoła) — ta sama funkcja co u menedżera
  if (w.premia > 0) { klub.kasa -= w.premia; wplywDoPortfela(s, z.id, w.premia, "Premia za podpis"); }
  const m = mandatAgenta(s, z);
  if (m && typ !== "amator") { const p = prowizjaAgentaDla(m.agent, z.pensja, w.lata, z); if (p > 0) { klub.kasa -= p; wpisPlatformy(s, m.agent, z.id, p, "zawodnik"); out.push(`prowizja agenta ${zl(p)} (płaci klub)`); } }
  return out;
}

function wykonaj(s: StanGry, o: OfertaZawodnika, z: Zawodnik, k: Klub) {
  const r = losK(s, "wykonaj", o.id);
  const stary = z.klubId ? s.kluby[z.klubId] : undefined;
  const opis: string[] = [];
  if (o.typ === "wypozyczenie") {
    const b = wypozyczDoKlubu(s, z.id, k.id, o.procPensji);
    if (b) { zakoncz(o, "odrzucona", `wypożyczenie nie doszło do skutku: ${b}`); return; }
    if (stary) { klauzuleWypozyczenia(s, z, stary, k, r); if (z.wykup) opis.push(`${z.wykup.obowiazek ? "obowiązek" : "opcja"} wykupu ${zl(z.wykup.kwota)}`); if (z.odwZima) opis.push("klauzula odwołania zimą"); } // 2.1.19 (P75)
  } else if (o.typ === "przedluzenie") {
    opis.push(...zastosujKontrakt(s, z, o.kontrakt, o.warunki, k));
  } else {
    if (o.kwota > 0 && z.udzialTransferu) wplywDoPortfela(s, z.id, r100(o.kwota * z.udzialTransferu / 100), `Twój udział w kwocie transferu (${z.udzialTransferu}%)`);
    if (stary) {
      stary.juniorzy = (stary.juniorzy ?? []).filter((x) => x !== z.id);
      const typT = ((o as OfertaZawodnika & { typT?: string }).typT ?? (o.kwota > 0 ? "kupno" : "wolny")) as WarunkiAI["typ"];
      const zw = o.wym ? s.zawodnicy[o.wym] : undefined;
      if (zw && zw.klubId === k.id) { // 2.1.19 (P69): wymiana — jedno wykonanie (przepisyTransferowe/wymiana.ts)
        const b = wykonajWymianeKlubow(s, k, zw, stary, z, o.kwota, { zbadany: z.id });
        if (b) { zakoncz(o, "odrzucona", b); return; }
        opis.push(`wymiana: ${imieINazwisko(zw)} przechodzi do ${stary.nazwa}`);
      } else {
      if (o.kwota > 0 && !o.bon) { const b = losujPlatnoscWarunkowa(z, o.kwota, k, r); if (b) o.bon = b; } // 2.1.18 (P67): ta sama reguła co AI–AI
      if (o.bon) o.dziennik.push(`📄 W umowie klubów: bonus ${zl(o.bon.kwota)} ${opisWarunku(o.bon)}.`);
      wykonajTransferAI(s, z, stary, k, { kwota: o.kwota, typ: typT, ...(o.ods ? { ods: o.ods } : {}), ...(o.bon ? { bonus: o.bon } : {}) }, r);
      }
    } else {
      { const e = zaplacEkwiwalent(s, z, k.id); if (e.kwota > 0) opis.push(`ekwiwalent za wyszkolenie (PZPN) ${zl(e.kwota)} dla ${e.klub} — płaci ${k.nazwa}`); } // 2.1.19 (P70): jak u menedżera
      s.wolni = s.wolni.filter((x) => x !== z.id);
      z.klubId = k.id; if (!k.zawodnicy.includes(z.id)) k.zawodnicy.push(z.id);
      przejscieDoKlubu(s, z, k.nazwa); zapiszTransfer(s, z, undefined, k.nazwa, o.zrodlo === "test" ? "testy" : "wolny");
      nadajNumerNowemu(s, k, z);
    }
    opis.push(...zastosujKontrakt(s, z, o.kontrakt, o.warunki, k));
  }
  zakoncz(o, "zrealizowana", o.typ === "przedluzenie" ? `podpisano: ${NAZWA_TYPU[o.kontrakt]} do 30 czerwca ${z.kontraktDo + 1}` : `transfer do ${k.nazwa} zarejestrowany`);
  if (opis.length) o.dziennik.push(opis.join("; ") + ".");
  if (o.typ !== "przedluzenie") {
    for (const x of otwarte(s, z.id)) if (x !== o) zakoncz(x, "odrzucona", "nieaktualna — zmieniłeś klub");
    stanKontraktow(s).prezentacje.push({ zid: z.id, klubId: k.id, dzien: dzienK(s), kwota: o.kwota, typ: o.typ });
    dodajPlotke(s, { z: z.id, t: rozmowaKontraktowa(s, "plotkaOficjalnie", { z, klub: k, stary, kwota: o.kwota, powod: o.typ === "wypozyczenie" ? "wypozyczenie" : undefined, sluchacz: "menedzer" }), zr: "komunikat klubu", p: true, st: "potw", moj: true, w: 5 });
    rozmowa(s, o, z, o.typ === "wypozyczenie" ? "🔁" : "✍️", o.typ === "wypozyczenie" ? "wypozyczenieStart" : "transferZarejestrowany", { klub: k, stary, kwota: o.kwota, procPensji: o.procPensji ?? 100, ...faktyWarunkow(s, o.warunki, o.kontrakt, s.kluby[o.klubId]?.poziom) });
    poZmianieKlubu(s, z, k.id, o.typ);
  } else rozmowa(s, o, z, "✍️", "podpis", { klub: k, doRoku: z.kontraktDo + 1, ...faktyWarunkow(s, o.warunki, o.kontrakt, s.kluby[o.klubId]?.poziom) });
}

/** Wolny zawodnik podpisuje od razu (rejestracja wolnego także poza oknem): najlepsza otwarta oferta klubu, a bez ofert —
 *  klub, który da mu miejsce w kadrze (klubyDlaWolnego). Zwraca klub albo null. Kariera zawodnika: po rozwiązaniu umowy
 *  i po wygaśnięciu kontraktu (Bosman) zawodnik nie zostaje bez klubu. */
export function podpiszJakoWolny(s: StanGry, zid: string, bez?: string): Klub | null {
  const z = s.zawodnicy[zid]; if (!z || z.klubId) return null;
  const RANGA: Record<TypKontraktu, number> = { amator: 0, kontraktowy: 1, zawodowy: 2 };
  let o: OfertaZawodnika | undefined = otwarte(s, zid).filter((x) => x.etap === "nowa" && x.typ !== "test" && x.typ !== "wypozyczenie" && x.typ !== "przedluzenie" && s.kluby[x.klubId] && x.klubId !== bez)
    .sort((a, b) => RANGA[b.kontrakt] - RANGA[a.kontrakt] || b.warunki.pensja - a.warunki.pensja || a.id.localeCompare(b.id))[0];
  if (!o) {
    const r = losK(s, "wolny-podpis", zid);
    for (const k of klubyDlaWolnego(s, z).filter((k) => k.id !== bez)) { o = zlozOferteZawodnikowi(s, z, k.id, "wolny", 0, "wolny", r) ?? undefined; if (o) break; }
  }
  if (!o) return null;
  const k = s.kluby[o.klubId];
  o.typ = "wolny"; o.kwota = 0; o.zadanie = { ...o.warunki };
  (o as OfertaZawodnika & { od?: string }).od = undefined;
  wykonaj(s, o, z, k);
  return o.etap === "zrealizowana" ? k : null;
}
