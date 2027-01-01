// KOMENTATOR MECZU 3D (łatka 1.8) — słucha zdarzeń silnika 3D (three/zdarzenia3d) i układa krótkie zdania w chwili,
// gdy coś dzieje się na boisku: podanie, rajd, okazja, strzał, parada, słupek, gol (z asystą i wynikiem), faul, kartka,
// zmiana, przerwa, koniec — a w ciszy wynik, minuta i atmosfera stadionu wg szczebla (klasa C … Ekstraklasa, puchary UEFA).
// Rytm jak u żywego sprawozdawcy: ważne chwile zawsze i od razu, drobiazgi tylko w ciszy (priorytety i odstępy), bez
// powtórek (bezPowtorzen). Czysty moduł (bez DOM) — wspólny dla kariery menedżera i zawodnika; testuje go tester CLI.
// K1 (DUET): każdy mecz komentują DWIE osoby (duet/): sprawozdawca prowadzi akcję, ekspert po ważnych chwilach ocenia,
// dopowiada i czasem się spiera; w ciszy rozmawiają (pytanie → odpowiedź, zgoda albo spór). Cechy charakteru osób
// (temperament, odwaga ocen, gadatliwość, wiedza taktyczna, humor, obiektywizm, rodowód eksperta) decydują o doborze zdań.
// Wnioski eksperta („częściej pod bramką rywala”) liczone wyłącznie ze zdarzeń silnika (okazje i strzały stron).
import { dopKlubu, narzKlubu, zKlubem } from "../../engine/odmiana";
import { bierOsoby, dopOsoby, narzOsoby } from "../../engine/odmiana";
import { krotkaNazwa } from "../../engine/generatorTransmisji/kontekst";
import type { Strona, Zdarzenie3D } from "../three/zdarzenia3d";
import { BezPowtorzen, hasz, type Pola } from "./bezPowtorzen";
import { type KategoriaFrazy } from "./frazy";
import { MAKS_ZDANIA, ZDANIA, ZDANIA_DUETU } from "./frazyOdmiana";
import { FRAZY_DUETU, type KategoriaDuetu } from "./frazyDuetu";
import { duetMeczu, type DuetKomentatorow, type OsobaKomentatora, type RolaKomentatora } from "./duet";
import type { FaktMeczu } from "./duet/kontekst";
import { tekstDoWymowy } from "./wymowa";
import { nazwaWyswietlana, tekstZAliasami } from "../../data/aliasyNazwKlubow";
import { emocjaZTrybunami, reakcjaTrybun, type Trybuny } from "./trybuny";

/** Kategoria zdania: zdania sprawozdawcy (frazy.ts), kwestie duetu (frazyDuetu.ts) i własne powiedzonka osoby. */
export type KategoriaKomentarza = KategoriaFrazy | KategoriaDuetu | "powiedzonko" | "porownanie";
// K6: słownik ogólny rozszerzony (frazyOdmiana: rdzenie + złożenia z dopowiedzeniami) — tysiące zdań z odmianą
const PULE: Record<KategoriaFrazy | KategoriaDuetu, readonly string[]> = { ...ZDANIA, ...ZDANIA_DUETU };
/** K6: własny wybór zdań osoby — ok. 70% puli kategorii, stały z DNA (kategorie do 8 zdań w całości). Dwóch komentatorów nie mówi identycznie. */
const PULE_OSOB = new Map<string, readonly string[]>();
export function pulaOsoby(kat: string, dna: number, pula: readonly string[]): readonly string[] {
  if (pula.length <= 8) return pula;
  const k = `${dna}|${kat}`; let p = PULE_OSOB.get(k);
  if (!p) { p = pula.filter((_, i) => hasz(`${dna}|${kat}|${i}`) % 100 < 70); if (p.length < 6) p = pula; PULE_OSOB.set(k, p); if (PULE_OSOB.size > 4000) PULE_OSOB.clear(); }
  return p;
}
/** Pierwsza osoba czasu przeszłego dla mówiącej kobiety („widziałem” → „widziałam”). */
const wRodzaju = (t: string, plec: "M" | "K") => (plec === "K" ? t.replace(/(\p{L})łem\b/gu, "$1łam") : t);

export interface OsobaKomentarza { imie: string; nazwisko: string; kraj?: string; strona: Strona; bramkarz?: boolean }
export interface KontekstKomentarza {
  osoba: (id: string) => OsobaKomentarza | undefined;
  /** id bramkarza drużyny (na boisku) */
  bramkarz: (s: Strona) => string | undefined;
  druzyny: { dom: string; gosc: string };
  /** 1 = Ekstraklasa … 9 = klasa C */
  poziom: number; widzow: number; pojemnosc: number;
  uefa?: boolean; derby?: boolean;
  /** asystenci z chorągiewkami (od klasy okręgowej w górę) */
  liniowi?: boolean;
  ziarno: number;
  /** duet komentatorów meczu (duet/przydzial: duetMeczu); brak → przydział z drużyn i szczebla (zawsze 2 osoby) */
  duet?: DuetKomentatorow;
  /** K3/K4: pamięć duetu ze stanu gry (duet/pula: pamiecDuetu) — poprzedni mecz tych drużyn (wynik gospodarze:goście bieżącego
   *  meczu), ile razy komentowali gospodarza, typy eksperta w sezonie; `bylyKlub` — ekspert grał w jednej z drużyn */
  pamiec?: { poprzedni?: { gd: number; gg: number }; meczeGospodarza?: number; typy?: [number, number]; bylyKlub?: Strona };
  /** K3/K4: po końcowym gwizdku — wynik i typ eksperta z przerwy (zapis w pamięci duetu) */
  naKoniec?: (w: { gd: number; gg: number; typ?: "1" | "X" | "2"; ok?: boolean }) => void;
  /** K7: fakty z danych gry (duet/kontekst: faktyMeczu) — tabela, forma, serie, rewanż, nowi, kariera gracza, taktyka */
  fakty?: readonly FaktMeczu[];
  /** K9: mecz pucharowy z silnika (meczNaZywo: puchar) — runda w nazwie, dwumecz (remis: 1. mecz; bilans: wynik 1. meczu
   *  z perspektywy gospodarza rewanżu) */
  puchar?: { nazwa: string; dogrywka?: boolean; remis?: boolean; bilans?: { d: number; g: number } };
  /** K8/K9: VAR w tym meczu (generatorSedziow/zasady: skladObsady — Konwencja Sędziowska PZPN zał. 6); brak = liga szczebla 1 */
  var?: boolean;
  /** K2 (2.1.27): pora powitania z godziny meczu — true „Dobry wieczór”, false „Dzień dobry” (podział gry: poraKomentarza w
   *  NapisyKomentarza / transmisjaFP); brak = zdania z powitaniem pominięte (bez zgadywania pory) */
  wieczor?: boolean;
  /** K8: ewidencja żółtych kartek z silnika (przepisyPzpn/kartki: skutekZoltejLigowej) — tylko mecz ligowy ligi gracza (podaje
   *  NapisyKomentarza); brak = komentator nie mówi o akumulacji (puchar, UEFA, kadra, sparing, hala i plaża — inne ewidencje) */
  zolteSezonu?: (id: string) => { n: number; pauza: number; nastepna: number } | null | undefined;
  /** 2.1.23 (hala): faule akumulowane podaje oprawa z licznika silnika hali (Komentator.fauleAkumulowane), nie ze zdarzeń „faul” */
  fauleZZewnatrz?: boolean;
  /** 2.1.23 (hala): faule akumulowane drużyn w bieżącej połowie na starcie widoku (wznowienie po powtórce) */
  fauleAkum?: { dom: number; gosc: number };
  /** stan meczu na starcie widoku (wznowienie) */
  gd?: number; gg?: number; min?: number; polowa?: number;
}
export interface Wypowiedz {
  tekst: string; kat: KategoriaKomentarza;
  /** kto mówi (K1: duet) — napisy z oznaczeniem i osobny profil głosu. Komentator wypełnia zawsze; brak (próbka głosu
   *  w ustawieniach) = sprawozdawca z domyślnym profilem mowy. */
  mowca?: RolaKomentatora; osoba?: OsobaKomentatora;
  /** 0–10: 10 gol, 9 karny/czerwona/okresy gry, 7 parada/słupek, 5 okazja, 1 podanie, 0,5 cisza */
  prio: number;
  /** 0–1 — tempo i wysokość głosu, wyróżnienie napisu */
  emocja: number;
  /** czas zdarzenia [ms] i ważność: po `wazna` ms zdanie jest nieaktualne (kolejka głosu je wyrzuca) */
  t: number; wazna: number;
  /** K9: tekst dla głosu — obce nazwiska w zapisie wymowy (wymowa.ts); brak = jak napis */
  wymowa?: string;
}

/** Minimalny odstęp od poprzedniego zdania [s] wg priorytetu (ważne — zawsze). */
const ODSTEP: [number, number][] = [[7, 0], [6, 1.5], [5, 2], [4, 3], [3, 5], [2, 8], [1, 10], [0, 18]];
const odstep = (prio: number) => ODSTEP.find(([p]) => prio >= p)?.[1] ?? 18;
/** Drobiazgi pomijane w komentarzu streszczonym (hala, plaża — K2). */
const DROBNE = new Set<string>(["podanie", "seria", "dlugie", "prowadzenie", "odbior", "aut"]);
const przeciwna = (s: Strona): Strona => (s === "dom" ? "gosc" : "dom");

export class Komentator {
  private los: BezPowtorzen;
  private ostT = -1e9; private ostPrio = 0; private ostWazneT = -1e9;
  private gd: number; private gg: number; private min: number; private polowa: number; private nadmiar = 0;
  private gole = new Map<string, number>();
  private seria = { strona: "" as Strona | "", n: 0, powiedziane: false };
  private ostKopiacy: { id?: string; strona?: Strona; t: number } = { t: -1e9 };
  private ostStrzelec: { id?: string; strona?: Strona; t: number } = { t: -1e9 };
  private ostSlupek = -1e9; private ostOkazja = -1e9; private ostPrzerwa = -1e9;
  private czekajace: { t: number; f: () => void }[] = []; private ruszyl = -1e9;
  private krotkie: { dom: string; gosc: string };
  /** licznik wypowiedzi wg kategorii (tester, diagnostyka) */
  readonly statystyka: Partial<Record<KategoriaKomentarza, number>> = {};
  /** duet tego meczu (2 osoby, stałe dla gospodarza i rozgrywek) */
  readonly duet: DuetKomentatorow;
  /** okazje i strzały stron (cały mecz i bieżąca połowa) — podstawa wniosków eksperta */
  private akcje = { dom: 0, gosc: 0 }; private akcjePol = { dom: 0, gosc: 0 };
  /** typ eksperta z przerwy (K3: trafność zależy od wiedzy i dokładności) */
  private typ?: "1" | "X" | "2"; private zakonczony = false; private licznikPowiedziany = false;
  /** K7: fakty już powiedziane; K8: przepisy już wyjaśnione (raz w meczu); żółte kartki zawodników w tym meczu */
  private obcy = new Map<string, string>();
  /** K14: futsal — faule akumulowane drużyn w bieżącej połowie (z zdarzeń „faul”: strona = faulowany) */
  private fauleF = { dom: 0, gosc: 0 }; private plazaDogrywka = false;
  /** K13: ostatnia reakcja trybun (ten sam scenariusz co dźwięk meczu) i jej chwila */
  private trybuny?: Trybuny & { t: number };
  /** K10: statystyki z policzonych zdarzeń silnika (strzały, celne, rożne, kartki) i gole (minuta, strona, strzelec) — studio */
  private staty = { dom: { s: 0, c: 0, r: 0, k: 0 }, gosc: { s: 0, c: 0, r: 0, k: 0 } }; private goleMeczu: { strona: Strona; min: number; kto?: string }[] = [];
  /** zawodnicy widziani na boisku (zdarzenia 3D) — fakty „naBoisku” (debiut, jubileusz w kadrze) dopiero po pojawieniu się */
  private widziani = new Set<string>();
  private faktyUzyte = new Set<number>(); private przepisy = new Set<string>(); private zolte = new Map<string, number>();

  constructor(private k: KontekstKomentarza, private wyjscie: (w: Wypowiedz) => void) {
    this.los = new BezPowtorzen(k.ziarno);
    this.gd = k.gd ?? 0; this.gg = k.gg ?? 0; this.min = k.min ?? 0; this.polowa = k.polowa ?? 1; if (k.fauleAkum) this.fauleF = { ...k.fauleAkum };
    // aliasy nazw klubów: komentarz 3D powstaje na bieżąco (nie trafia do stanu ani zapisu) — zdania od razu z nazwą wyświetlaną
    const nd = nazwaWyswietlana(k.druzyny.dom), ng = nazwaWyswietlana(k.druzyny.gosc);
    this.krotkie = { dom: krotkaNazwa(nd, ng), gosc: krotkaNazwa(ng, nd) };
    this.duet = k.duet ?? duetMeczu({ dom: k.druzyny.dom, gosc: k.druzyny.gosc, poziom: k.poziom, rozgrywki: k.uefa ? "uefa" : "liga" });
  }

  // ——— pola zdań ———
  private nazw(id?: string) { const o = id ? this.k.osoba(id) : undefined; return o ? { imie: "", nazwisko: o.nazwisko, kraj: o.kraj } : undefined; }
  private osobaPola(pref: string, id?: string): Pola {
    const o = this.nazw(id); if (!o || !o.nazwisko) return {};
    if (o.kraj && o.kraj !== "Polska") this.obcy.set(o.nazwisko, o.kraj); // K9: słownik wymowy dla głosu
    return { [pref]: o.nazwisko, [pref + "D"]: dopOsoby(o), [pref + "N"]: narzOsoby(o), [pref + "B"]: bierOsoby(o) };
  }
  private druzynaPola(s?: Strona): Pola {
    if (!s) return {};
    const d = this.krotkie[s], r = this.krotkie[przeciwna(s)];
    return { d, dD: dopKlubu(d), dN: narzKlubu(d), r, rD: dopKlubu(r), rN: narzKlubu(r), zR: zKlubem(r), zD: zKlubem(d), rS: s === "dom" ? "gości" : "gospodarzy" };
  }
  private get wynik() { return `${this.gd}:${this.gg}`; }
  private wspolne(): Pola { return { w: this.wynik, min: String(Math.max(1, this.min)), ...(this.k.wieczor !== undefined ? { pw: this.k.wieczor ? "Dobry wieczór" : "Dzień dobry" } : {}) }; }

  /** Mówi (o ile wolno teraz): kategoria → zdanie z worka; `pola` — nazwiska i drużyny. */
  private powiedz(kat: KategoriaKomentarza, prio: number, emocja: number, t: number, pola: Pola, wymus = false, o: { mowca?: RolaKomentatora; wazna?: number; scisle?: boolean } = {}): boolean {
    if (o.mowca === "ekspert" && this.duet.sklad && this.duet.sklad !== "duet") return false; // pkt 48: III liga i niżej — jeden głos
    const odT = (t - this.ostT) / 1000;
    const pr = this.duet.profil;
    if (pr.oprawa.streszczony && DROBNE.has(kat)) return false; // K2: hala i plaża — komentarz streszczony
    if (!pr.styl.krytyka && (kat === "eGolKrytyka" || kat === "ePudloKrytyka" || kat === "eKartkaSpor")) return false; // młodzież: bez ostrej krytyki
    if (!wymus) {
      if (prio < 7 && odT < odstep(prio) * pr.styl.odstep) return false;
      if (prio < 7 && (t - this.ostWazneT) / 1000 < 3.5) return false; // po golu/paradzie chwila oddechu
    }
    const mowca = o.mowca ?? "sprawozdawca", osoba = this.duet[mowca];
    const pula = kat === "powiedzonko" ? osoba.powiedzonka : kat === "porownanie" ? [osoba.porownanie] : pulaOsoby(kat, osoba.dna, PULE[kat]);
    const surowy = this.los.wybierz(`${kat}:${mowca}`, pula, { ...this.wspolne(), ...pola }, !o.scisle && (wymus || prio >= 7), MAKS_ZDANIA);
    if (!surowy) return false;
    const tekst = tekstZAliasami(wRodzaju(surowy, osoba.plec)); // fakty/pamięć z kluczem nazwy → nazwa wyświetlana
    this.ostT = t; this.ostPrio = prio; if (prio >= 7) this.ostWazneT = t;
    this.statystyka[kat] = (this.statystyka[kat] ?? 0) + 1;
    // temperament: wybuchowy sprawozdawca mówi przy emocjach szybciej i wyżej, spokojny ekspert — łagodniej
    if (this.trybuny && t - this.trybuny.t < 4000) emocja = emocjaZTrybunami(emocja, this.trybuny.emocja); // K13: w rytm trybun
    const tem = osoba.cechy.temperament / 20, em = Math.max(0, Math.min(1, pr.styl.emocja * (mowca === "sprawozdawca" ? emocja * (0.85 + tem * 0.3) : emocja * (0.6 + tem * 0.3))));
    const wymowa = this.obcy.size ? tekstDoWymowy(tekst, [...this.obcy].map(([nazwisko, kraj]) => ({ nazwisko, kraj }))) : tekst;
    this.wyjscie({ tekst, kat, prio, emocja: em, t, wazna: o.wazna ?? (prio >= 9 ? 7000 : prio >= 6 ? 3500 : 2200), mowca, osoba, ...(wymowa !== tekst ? { wymowa } : {}) });
    return true;
  }

  // ——— duet: ekspert i rozmowa ———
  private get eks() { return this.duet.ekspert.cechy; }
  private get spr() { return this.duet.sprawozdawca.cechy; }
  /** Strona z wyraźną przewagą okazji i strzałów (≥ 3 więcej i 1,6×) — tylko z policzonych zdarzeń silnika. */
  private przewaga(polowa = false): Strona | undefined {
    const a = polowa ? this.akcjePol : this.akcje;
    if (a.dom - a.gosc >= 3 && a.dom >= a.gosc * 1.6) return "dom";
    if (a.gosc - a.dom >= 3 && a.gosc >= a.dom * 1.6) return "gosc";
    return undefined;
  }
  /** Ekspert zabiera głos po `ms`: pierwsza kategoria z listy, którą da się wypełnić. Szansa rośnie z gadatliwością. */
  private ekspert(t: number, ms: number, kandydaci: (KategoriaKomentarza | false | undefined)[], pola: Pola, szansa: number, emocja = 0.4) {
    // szansa ≥ 1 — zawsze (analiza w przerwie i po meczu, odpowiedź na pytanie); niżej — wg gadatliwości i profilu transmisji
    const p = szansa >= 1 ? 1 : Math.min(1, szansa * this.duet.profil.styl.ekspert * (0.6 + (this.eks.gadatliwosc / 20) * 0.8));
    if (p < 1 && !this.los.szansa(p)) return;
    this.pozniej(t, ms, () => {
      const t2 = t + ms;
      for (const kat of kandydaci) if (kat && this.powiedz(kat, 6.5, emocja, t2, pola, true, { mowca: "ekspert", wazna: 9000 })) { this.poEksperta(kat, t2, pola); return; }
    });
  }
  /** Rozmowa po słowach eksperta: sprawozdawca przytakuje albo się spiera (chemia duetu, odwaga), ekspert czasem ripostuje. */
  private poEksperta(kat: KategoriaKomentarza, t: number, pola: Pola) {
    const ostra = kat === "eKartkaSpor" || kat === "ePudloKrytyka" || kat === "eGolKrytyka" || kat === "eOdpowiedz" || kat === "ePrzewaga" || kat === "eCiszaTaktyka";
    const ch = this.duet.chemia;
    if (ostra && ch < 0.4 && this.los.szansa(0.25 + this.spr.odwaga / 80)) {
      this.pozniej(t, 2600, () => {
        if (!this.powiedz("sSpor", 6, 0.35, t + 2600, pola, true, { wazna: 7000 })) return;
        if (this.los.szansa(0.5 + this.eks.odwaga / 60)) this.pozniej(t + 2600, 2400, () => { this.powiedz("eRiposta", 6, 0.35, t + 5000, pola, true, { mowca: "ekspert", wazna: 7000 }); });
      });
    } else if (ch >= 0.55 && this.los.szansa(0.2)) this.pozniej(t, 2400, () => { this.powiedz("sZgoda", 6, 0.25, t + 2400, pola, true, { wazna: 6000 }); });
  }
  private pozniej(t: number, ms: number, f: () => void) { this.czekajace.push({ t: t + ms, f }); }

  /** Zdarzenie z silnika 3D. */
  przyjmij(z: Zdarzenie3D, t: number) {
    this.tik(t);
    this.reakcjaTrybun(z, t); // K13
    this.zobacz(z, t);
    switch (z.typ) {
      case "minuta": {
        const nowaPolowa = z.polowa !== this.polowa; const stara = this.polowa;
        if (nowaPolowa) this.fauleF = { dom: 0, gosc: 0 }; // K14: faule akumulowane liczone na połowę
        this.min = z.min; this.polowa = z.polowa; if (z.min >= 1 && this.ruszyl < -1e8) this.ruszyl = t - 12000; // wznowienie w trakcie meczu
        // wynik z minuty dopiero, gdy 3D nie pokazało gola (B18: gol w silniku wyprzedza animację) — dwie minuty z rzędu
        if (z.gd + z.gg > this.gd + this.gg) { if (++this.nadmiar >= 2) { this.gd = z.gd; this.gg = z.gg; this.nadmiar = 0; } } else { this.gd = z.gd; this.gg = z.gg; this.nadmiar = 0; }
        if (this.duet.profil.id === "plaza") { this.tercja(z, nowaPolowa, t); return; } // 2.1.23: plaża — 3 tercje (polowa = tercja), bez „połowy” i dogrywki 2 × 15
        if (z.wazne === "przerwa" && t - this.ostPrzerwa > 60000) {
          this.ostPrzerwa = t; this.gd = z.gd; this.gg = z.gg; this.powiedz("przerwa", 9, 0.4, t, {}, true);
          const pw = this.przewaga(true); // analiza eksperta w przerwie: wynik z silnika, przewaga z policzonych akcji połowy
          if (this.duet.profil.oprawa.studio) this.pozniej(t, 9800, () => { this.powiedz("sStudioPrzerwa", 6, 0.3, t + 9800, this.polaStatystyk(), true, { wazna: 8000 }); }); // K10: studio — liczby z silnika
          this.ekspert(t, 3200, [pw && "ePrzerwaPrzewaga", "ePrzerwa"], this.druzynaPola(pw), 1, 0.3);
          this.typujWPrzerwie(t + 3200);
          this.akcjePol = { dom: 0, gosc: 0 };
        }
        else if (z.wazne === "koniec") { this.gd = z.gd; this.gg = z.gg; this.koniec(t); }
        else if (nowaPolowa && z.polowa === 2 && stara === 1) { this.akcjePol = { dom: 0, gosc: 0 }; this.powiedz("drugaPolowa", 8, 0.4, t, {}, true); }
        else if (nowaPolowa && z.polowa === 3) this.powiedz("dogrywka", 8, 0.5, t, {}, true);
        return;
      }
      case "gwizdek":
        if (z.rodzaj === "start" && this.ruszyl < -1e8) this.ruszyl = t;
        // K2: najpierw powitanie i zapowiedź wg profilu transmisji (pora powitania z godziny meczu — `wieczor`), potem pierwszy gwizdek
        // (2.1.27: zgłoszenie z 2.1.26 — „Pierwszy gwizdek!” padał przed „Dobry wieczór! Transmisja…”)
        if (z.rodzaj === "start") {
          const pd = this.druzynaPola("dom");
          const zap = this.powiedz(this.duet.waga === "hit" ? "zap_hit" : this.duet.waga === "derby" ? "zap_derby" : this.duet.profil.zapowiedz, 8, 0.4, t, pd, true, { wazna: 6000 });
          const poStarcie = () => { this.powiedz("start", 8, 0.5, t + (zap ? 2600 : 0), pd, true); this.pamiecNaStart(t + (zap ? 2600 : 0)); };
          if (zap) this.pozniej(t, 2600, poStarcie); else poStarcie();
        }
        else if (z.rodzaj === "koniec") this.koniec(t);
        return;
      case "kopniecie": {
        const s = z.strona, poprz = this.ostKopiacy;
        const zmiana = !!s && !!poprz.strona && poprz.strona !== s && t - poprz.t < 6000;
        this.ostKopiacy = { id: z.kto, strona: s, t };
        if (z.rodzaj === "strzal") { this.ostStrzelec = { id: z.kto, strona: s, t }; if (s) { this.akcje[s]++; this.akcjePol[s]++; } return; } // strzał komentujemy po wyniku (obok, parada, słupek, gol)
        if (s && this.seria.strona === s) this.seria.n++; else this.seria = { strona: s ?? "", n: 1, powiedziane: false };
        const pola = { ...this.osobaPola("k", z.kto), ...(z.doKogo !== z.kto ? this.osobaPola("c", z.doKogo) : {}), ...this.druzynaPola(s) };
        if (zmiana && z.rodzaj !== "wybicie" && this.los.szansa(0.3)) { this.powiedz("odbior", 3, 0.35, t, pola); return; }
        if (this.seria.n >= 6 && !this.seria.powiedziane && this.los.szansa(0.35)) { if (this.powiedz("seria", 2, 0.25, t, pola)) this.seria.powiedziane = true; return; }
        if (z.rodzaj === "dlugie" && this.los.szansa(0.55)) { this.powiedz("dlugie", 2.5, 0.35, t, pola); return; }
        if (z.rodzaj === "prowadzenie" && this.los.szansa(0.4)) { this.powiedz("prowadzenie", 2, 0.35, t, pola); return; }
        if (z.rodzaj === "podanie" && this.los.szansa(0.2)) this.powiedz("podanie", 1, 0.2, t, pola);
        return;
      }
      case "okazja":
        if (t - this.ostOkazja < 6000) return;
        if (z.strona) { this.akcje[z.strona]++; this.akcjePol[z.strona]++; }
        if (this.powiedz("okazja", 5, 0.65, t, { ...this.osobaPola("k", z.kto), ...this.druzynaPola(z.strona) })) this.ostOkazja = t;
        else if (this.los.szansa(0.06)) this.powiedz("porownanie", 5, 0.6, t, {}, false, { scisle: true }); // K3: ulubione porównanie sprawozdawcy
        return;
      case "kontakt":
        if ((z.powierzchnia === "slupek" || z.powierzchnia === "poprzeczka") && z.v > 4 && t - this.ostSlupek > 4000) {
          this.ostSlupek = t;
          const st = t - this.ostStrzelec.t < 5000 ? this.ostStrzelec : this.ostKopiacy;
          const pola = { ...this.osobaPola("k", st.id), ...this.druzynaPola(st.strona) };
          if (this.powiedz(z.powierzchnia, 7, 0.85, t, pola)) this.ekspert(t, 2600, ["eSlupek"], pola, 0.4, 0.5);
        }
        return;
      case "odcinek": this.odcinek(z, t); return;
      case "gol": this.gol(z, t); return;
      case "kartka": {
        const o = this.k.osoba(z.kto), s = z.strona ?? o?.strona;
        if (s && !z.sztab) this.staty[s].k++;
        if (z.sztab) { this.powiedz("kartkaSztab", 4, 0.4, t, this.druzynaPola(s)); return; }
        const pola = { ...this.osobaPola("k", z.kto), ...this.druzynaPola(s) }, cz = z.kolor === "czerwona";
        const zolte = this.zolte.get(z.kto) ?? 0; if (!cz) this.zolte.set(z.kto, zolte + 1);
        const druga = (cz && zolte >= 1) || (!cz && zolte >= 1); // K8: druga żółta w meczu (silnik podaje ją jako czerwoną albo żółtą)
        // K8: akumulacja żółtych w lidze — liczba i skutek WYŁĄCZNIE z ewidencji silnika (pierwsza żółta zawodnika w tym meczu);
        // mówione także, gdy sam napis o kartce przepadł w kolejce (to informacja o skutku, nie opis akcji)
        const akum = !cz && !druga && this.akumulacja(z.kto, t, pola);
        if (this.powiedz(cz ? "czerwona" : "zolta", cz ? 9 : 6, cz ? 0.75 : 0.4, t, pola, cz)) {
          if (druga) { this.przepis("eDrugaZolta", t, 3000, pola, 1); return; }
          if (akum) return; // zamiast oceny kartki przez eksperta
          // ekspert ocenia kartkę: odważny i w słabo zgranym duecie częściej się nie zgadza (opinia postaci, nie przepis)
          // 2.1.23: hala i plaża — osłabienie 2 minuty (futsal: albo do straconego gola) zamiast oceny eksperta
          if (cz && (this.duet.profil.id === "futsal" || this.duet.profil.id === "plaza")) { const kat = this.duet.profil.id === "futsal" ? "fOslabienie" : "plOslabienie"; this.pozniej(t, 2600, () => { this.powiedz(kat, 8, 0.5, t + 2600, this.druzynaPola(s), true, { wazna: 6000 }); }); }
          else if (cz) this.ekspert(t, 3000, ["eCzerwona"], pola, 0.8, 0.5);
          else this.ekspert(t, 2400, [this.eks.odwaga >= 14 && this.los.szansa(0.3) && "eKartkaSpor", "eKartka"], pola, 0.28);
        }
        return;
      }
      case "zmiana":
        this.powiedz(z.kontuzja ? "zmianaUraz" : "zmiana", 5, 0.3, t, { ...this.osobaPola("we", z.wchodzi), ...this.osobaPola("wy", z.schodzi), ...this.druzynaPola(z.strona) });
        return;
    }
  }

  private odcinek(z: Extract<Zdarzenie3D, { typ: "odcinek" }>, t: number) {
    const strzelec = t - this.ostStrzelec.t < 4000 ? this.ostStrzelec : { id: z.poprzedni, strona: z.poprzedni ? this.k.osoba(z.poprzedni)?.strona : z.strona, t };
    const sAtak = strzelec.strona ?? z.strona;
    if (sAtak && (z.zd === "strzal" || z.zd === "obrona" || z.zd === "slupek")) { this.staty[sAtak].s++; if (z.zd === "obrona") this.staty[sAtak].c++; }
    if (z.zd === "rozny" && z.strona) this.staty[z.strona].r++;
    switch (z.zd) {
      case "strzal": {
        const daleko = (z.dystans ?? 0) > 19;
        const pola = { ...this.osobaPola("k", strzelec.id), ...this.druzynaPola(sAtak) };
        if (this.powiedz(daleko ? "strzalDaleko" : "strzal", 6, 0.55, t, pola)) this.ekspert(t, 2300, [this.eks.odwaga >= 13 && this.los.szansa(0.5) && "ePudloKrytyka", "ePudlo"], pola, 0.24);
        return;
      }
      case "obrona": {
        const obr = sAtak ? przeciwna(sAtak) : undefined;
        const gkId = z.kto && this.k.osoba(z.kto)?.bramkarz ? z.kto : obr ? this.k.bramkarz(obr) : undefined;
        const pola = { ...this.osobaPola("k", strzelec.id), ...this.osobaPola("gk", gkId), ...this.druzynaPola(sAtak) };
        if (this.powiedz("obrona", 7, 0.7, t, pola)) this.ekspert(t, 2400, [this.duet.ekspert.rodowod === "bylyBramkarz" && this.los.szansa(0.6) && "eObronaBramkarz", "eObrona"], pola, 0.34);
        return;
      }
      case "slupek": // słupek z fizyki (kontakt) zwykle pierwszy; gdy kontaktu nie było (piłka po torze) — po chwili z odcinka
        this.pozniej(t, 450, () => { if (t - this.ostSlupek > 3000) { this.ostSlupek = t; this.powiedz("slupek", 7, 0.85, t + 450, { ...this.osobaPola("k", strzelec.id), ...this.druzynaPola(sAtak) }); } });
        return;
      case "faul": { if (this.duet.profil.id === "futsal" && z.strona && !this.k.fauleZZewnatrz) this.faulAkumulowany(przeciwna(z.strona), t);
        const pola = { ...this.osobaPola("k", z.kto), ...this.druzynaPola(z.strona) }; if (this.powiedz("faul", 4, 0.4, t, pola)) this.ekspert(t, 2000, ["eFaul"], pola, 0.07); return; }
      case "wolny": {
        const blisko = (z.dystans ?? 99) < 30;
        if (this.powiedz(blisko ? "wolnyBlisko" : "wolny", blisko ? 5 : 3, blisko ? 0.5 : 0.3, t, this.druzynaPola(z.strona)) && blisko) this.przepis("ePrzepisMur", t, 2600, {}, 0.5);
        return;
      }
      case "karny": if (this.powiedz("karny", 9, 0.85, t, this.druzynaPola(z.strona), true)) { this.ekspert(t, 2200, ["eKarny"], this.druzynaPola(z.strona), 0.5, 0.6); this.przepis("ePrzepisKarny", t, 5200, {}, 0.4); } return;
      case "rozny": if (this.powiedz("rozny", 3, 0.35, t, this.druzynaPola(z.strona))) this.przepis("ePrzepisRozny", t, 2400, {}, 0.15); return;
      case "aut": if (this.los.szansa(0.15) && this.powiedz("aut", 0.8, 0.15, t, this.druzynaPola(z.strona))) this.przepis("ePrzepisAut", t, 2200, {}, 0.3); return;
      case "spalony": if (this.powiedz(this.k.liniowi === false ? "spalonyBezLiniowych" : "spalony", 4, 0.35, t, this.osobaPola("k", z.poprzedni ?? z.kto))) this.przepis("ePrzepisSpalony", t, 2400, {}, 0.5); return;
      case "gol": return; // osobne zdarzenie „gol” (z wynikiem i asystą)
    }
  }

  private gol(z: Extract<Zdarzenie3D, { typ: "gol" }>, t: number) {
    this.gd = z.gd; this.gg = z.gg; this.min = z.min; this.nadmiar = 0;
    this.staty[z.strona].s++; this.staty[z.strona].c++; this.goleMeczu.push({ strona: z.strona, min: z.min, kto: z.kto });
    const n = z.kto ? (this.gole.get(z.kto) ?? 0) + 1 : 0; if (z.kto) this.gole.set(z.kto, n);
    const pola = { ...this.osobaPola("k", z.kto), ...this.osobaPola("gk", this.k.bramkarz(przeciwna(z.strona))), ...this.druzynaPola(z.strona) };
    let kat: KategoriaKomentarza = !pola.k ? "golBez" : n === 3 ? "hattrick" : n === 2 ? "dublet" : z.karny ? "golKarny" : z.glowka ? "golGlowka" : z.dystans > 20 ? "golDaleko" : "gol";
    let emocja = 1;
    // charakter sprawozdawcy: mało obiektywny „trzyma” z gospodarzami (gol gości chłodniej), wybuchowy krzyczy
    if (kat === "gol" && this.spr.obiektywizm <= 7 && this.los.szansa(0.6)) { kat = z.strona === "dom" ? "golSwoi" : "golGosciChlodno"; if (z.strona !== "dom") emocja = 0.6; }
    else if (kat === "gol" && this.spr.temperament >= 15 && this.los.szansa(0.5)) kat = "golKrzyk";
    if (!this.powiedz(kat, 10, emocja, t, pola, true) && kat !== "gol") this.powiedz("gol", 10, emocja, t, pola, true);
    // K8: VAR (protokół IFAB) — w grze tylko liga na szczeblu 1 (Ekstraklasa); sprawozdawca wspomina raz w meczu
    if ((this.k.var ?? (this.k.poziom === 1 && this.duet.rozgrywki === "liga")) && !this.przepisy.has("eVar") && this.los.szansa(0.5)) { this.przepisy.add("eVar"); this.pozniej(t, 8600, () => { this.powiedz("eVar", 6, 0.3, t + 8600, {}, true, { wazna: 6000 }); }); }
    if (this.los.szansa(0.1 + this.spr.temperament / 100)) this.pozniej(t, 1400, () => { this.powiedz("powiedzonko", 9, 0.8, t + 1400, {}, true, { wazna: 6000, scisle: true }); });
    // ekspert po golu: krytyka obrony (odwaga), oko byłego bramkarza, rodzaj gola, taktyka (wiedza), emocje (temperament)
    const e = this.eks, rodBr = this.duet.ekspert.rodowod === "bylyBramkarz";
    this.ekspert(t, 5200, [
      e.odwaga >= 13 && this.los.szansa(0.35) && "eGolKrytyka", rodBr && this.los.szansa(0.45) && "eGolBramkarz",
      z.karny && "eGolKarny", z.glowka && "eGolGlowka", z.dystans > 20 && "eGolDaleko",
      e.wiedzaTaktyczna >= 13 && this.los.szansa(0.45) && "eGolTaktyka", e.temperament >= 14 && this.los.szansa(0.5) && "eGolEmocja", "eGol",
    ], pola, 0.75, 0.6);
    // dopowiedzenie po 2,8 s: asysta albo wynik (prowadzenie / wyrównanie / kontakt)
    const roznica = z.strona === "dom" ? z.gd - z.gg : z.gg - z.gd;
    this.pozniej(t, 2800, () => {
      const t2 = t + 2800;
      if (z.asysta && !z.karny && this.los.szansa(0.55) && this.powiedz("asysta", 8, 0.6, t2, { ...this.osobaPola("a", z.asysta) }, true)) return;
      this.powiedz(roznica > 0 ? "wynikProwadzi" : roznica === 0 ? "wynikRemis" : "wynikGoni", 8, 0.6, t2, this.druzynaPola(z.strona), true);
    });
    // K9: rewanż dwumeczu — stan dwumeczu z wyniku 1. meczu (silnik) i bieżącego wyniku
    const b = this.k.puchar?.bilans;
    if (b) this.pozniej(t, 6200, () => {
      const a = b.d + z.gd, c = b.g + z.gg, lider: Strona | undefined = a > c ? "dom" : c > a ? "gosc" : undefined;
      this.powiedz(lider ? "pDwumecz" : "pDwumeczRemis", 7, 0.5, t + 6200, { ...this.druzynaPola(lider), wd: lider ? `${Math.max(a, c)}:${Math.min(a, c)}` : `${a}:${c}` }, true, { wazna: 6000 });
    });
  }

  private koniec(t: number) {
    const r = this.gd - this.gg;
    // K14: plaża — remis po regulaminowym czasie: dogrywka 3 min, potem karne (Beach Soccer Laws, BSWW); raz na mecz
    // (bez „koniec meczu, remis” — rozstrzygnięcie i zapis w pamięci po dogrywce/karnych, z wyniku silnika)
    if (r === 0 && this.duet.profil.id === "plaza") { if (!this.plazaDogrywka) { this.plazaDogrywka = true; this.powiedz("plRemis", 9, 0.7, t, {}, true, { wazna: 8000 }); } return; }
    const wyg: Strona = r >= 0 ? "dom" : "gosc";
    if (!this.powiedz(r === 0 ? "koniecRemis" : "koniecWygrana", 9, 0.6, t, this.druzynaPola(wyg), true)) return;
    const pw = this.przewaga();
    this.ekspert(t, 3400, r === 0 ? [!pw && "eKoniecRemis", "eKoniec"] : [pw === wyg && "eKoniecZasluzone", "eKoniec"], this.druzynaPola(wyg), 1, 0.35);
    if (this.zakonczony) return;
    this.zakonczony = true;
    const wynik: "1" | "X" | "2" = r > 0 ? "1" : r < 0 ? "2" : "X", ok = this.typ ? this.typ === wynik : undefined;
    if (this.typ) this.ekspert(t, 7000, [ok ? "eTypOk" : "eTypZle"], {}, 0.6, 0.3); // K3: ekspert rozlicza swój typ z przerwy
    if (this.duet.profil.oprawa.studio) this.studioPoMeczu(t + 10500); // K10: analiza pomeczowa (liczby i momenty z silnika)
    try { this.k.naKoniec?.({ gd: this.gd, gg: this.gg, typ: this.typ, ok }); } catch { /* zapis pamięci nie może zatrzymać komentarza */ }
  }

  // ——— K3/K4: pamięć i trafność ———
  /** Po zapowiedzi: ekspert, który grał w jednej z drużyn, albo wspomnienie poprzedniego meczu tych drużyn (wynik z zapisu). */
  private pamiecNaStart(t: number) {
    if (this.k.puchar) this.pozniej(t, 4600, () => { this.pucharNaStart(t + 4600); }); // K9: runda, Superpuchar, dwumecz
    if (this.k.fakty?.length) this.pozniej(t, 7200, () => { this.fakt(t + 7200, true); }); // K7: fakt z danych gry po zapowiedzi
    const p = this.k.pamiec; if (!p) return;
    if (p.bylyKlub) { this.ekspert(t, 2600, ["eBylyKlub"], this.druzynaPola(p.bylyKlub), 1, 0.45); return; }
    const pp = p.poprzedni; if (!pp) return;
    const wyg: Strona | undefined = pp.gd > pp.gg ? "dom" : pp.gg > pp.gd ? "gosc" : undefined;
    const wp = wyg ? `${Math.max(pp.gd, pp.gg)}:${Math.min(pp.gd, pp.gg)}` : `${pp.gd}:${pp.gg}`;
    this.ekspert(t, 2600, [wyg ? "ePamiec" : "ePamiecRemis"], { ...this.druzynaPola(wyg), wp }, 1, 0.35);
  }
  /** K13: reakcja trybun na to samo zdarzenie (scenariusz dźwięku meczu) — emocja zdań i zdania o trybunach tylko,
   *  gdy w dźwięku jest wybuch gospodarzy, pomruk zawodu po golu gości albo gwizdy na przerwę. */
  private reakcjaTrybun(z: Zdarzenie3D, t: number) {
    const wynik = z.typ === "gol" || z.typ === "minuta" ? z.gd - z.gg : this.gd - this.gg, min = z.typ === "minuta" || z.typ === "gol" ? z.min : this.min;
    const r = reakcjaTrybun(z, { widzow: this.k.widzow, wynik, min, derby: this.k.derby }); if (!r) return;
    this.trybuny = { ...r, t };
    if (this.duet.profil.oprawa.streszczony) return;
    if (z.typ === "gol" && r.wybuch && this.los.szansa(0.5)) this.pozniej(t, 5200, () => { this.powiedz(this.k.derby ? "tWybuchDerby" : "tWybuch", 6, 0.8, t + 5200, this.druzynaPola("dom"), true, { wazna: 4000 }); });
    else if (z.typ === "gol" && r.zawod && this.los.szansa(0.6)) this.pozniej(t, 5200, () => { this.powiedz("tZawod", 6, 0.4, t + 5200, this.druzynaPola("gosc"), true, { wazna: 4000 }); });
    else if (z.typ === "minuta" && r.gwizdy) this.pozniej(t, 1800, () => { this.powiedz("tGwizdy", 6, 0.4, t + 1800, this.druzynaPola("dom"), true, { wazna: 5000 }); });
  }
  /** K14: futsal (Futsal Laws of the Game, Przepis 13): od 6. faulu akumulowanego drużyny w połowie — rzut wolny
   *  z 10 m bez muru. Ostrzeżenie przy 5., przepis przy 6. i kolejnych. Licznik zeruje się w drugiej połowie. */
  private faulAkumulowany(s: Strona, t: number, bezRzutu = false) {
    const n = ++this.fauleF[s];
    if (n === 5) this.pozniej(t, 1600, () => { this.powiedz("fFaul5", 7, 0.5, t + 1600, { ...this.druzynaPola(s), n: "5" }, true, { wazna: 5000 }); });
    else if (n >= 6) this.pozniej(t, 1600, () => { this.powiedz(bezRzutu ? "fFaul6Bez" : "fFaul6", 8, 0.6, t + 1600, { ...this.druzynaPola(s), n: String(n) }, true, { wazna: 5000 }); });
  }
  /** 2.1.23: plaża — minuta w tercji (Beach Soccer Laws, Przepis 7: 3 × 12 min). `z.polowa` = numer tercji (1–3). Koniec 1. i 2. tercji
   *  — wynik i krótka ocena eksperta (bez typu 1X2 — na piasku nie ma remisów); start 2. i 3. tercji; koniec meczu jak w 11 × 11 (remis → plRemis, K14). */
  private tercja(z: Extract<Zdarzenie3D, { typ: "minuta" }>, nowa: boolean, t: number) {
    const ORD = ["pierwszej", "drugiej", "trzeciej"], ORDB = ["pierwszą", "drugą", "trzecią"];
    if (z.wazne === "przerwa" && t - this.ostPrzerwa > 30000) {
      this.ostPrzerwa = t; this.gd = z.gd; this.gg = z.gg;
      this.powiedz("plKoniecTercji", 9, 0.4, t, { t: ORD[Math.min(2, z.polowa - 1)] }, true);
      const pw = this.przewaga(true);
      this.ekspert(t, 3200, [pw && "ePlPrzewaga", "ePlTercja"], { ...this.druzynaPola(pw), t: ORD[Math.min(2, z.polowa - 1)] }, 1, 0.3);
      this.akcjePol = { dom: 0, gosc: 0 };
    } else if (z.wazne === "koniec") { this.gd = z.gd; this.gg = z.gg; this.koniec(t); }
    else if (nowa && z.polowa >= 2 && z.polowa <= 3) { this.akcjePol = { dom: 0, gosc: 0 }; this.powiedz("plTercja", 8, 0.4, t, { t: ORDB[z.polowa - 1] }, true); }
  }
  /** 2.1.23: futsal — przerwa na żądanie drużyny (Futsal Laws, Przepis 7: jedna 1-minutowa w każdej połowie). Wołane z oprawy hali
   *  (wpis relacji meczu), nie ze zdarzeń 3D. */
  czasNaZadanie(s: Strona, t: number) {
    if (this.duet.profil.id !== "futsal") return;
    if (this.powiedz("fTimeout", 8, 0.4, t, this.druzynaPola(s), true, { wazna: 6000 })) this.ekspert(t, 2600, ["eTimeout"], this.druzynaPola(s), 0.7, 0.3);
  }
  /** 2.1.23: futsal — faule akumulowane z licznika silnika hali (ten sam, który pokazuje belka TV), gdy kontekst ma `fauleZZewnatrz`.
   *  Zdanie przy 5. i każdym kolejnym faulu (K14: od 6. — rzut z 10 m). */
  fauleAkumulowane(dom: number, gosc: number, t: number, /** 2.1.24 (sesja 3): faulujący, których rzutu z 10 m scena w tej minucie nie gra — zdanie bez zapowiedzi rzutu */ bezRzutu?: Partial<Record<Strona, boolean>>) {
    if (this.duet.profil.id !== "futsal") return;
    for (const [s, n] of [["dom", dom], ["gosc", gosc]] as [Strona, number][]) {
      if (n < this.fauleF[s]) { this.fauleF[s] = n; continue; } // nowa połowa — licznik od zera
      while (this.fauleF[s] < n) this.faulAkumulowany(s, t, !!bezRzutu?.[s]);
    }
  }
  /** K10: pola statystyk (strzały, celne, rożne) z policzonych zdarzeń silnika. */
  private polaStatystyk(): Pola {
    const d = this.staty.dom, g = this.staty.gosc;
    return { sd: String(d.s), sg: String(g.s), cd: String(d.c), cg: String(g.c), rd: String(d.r), rg: String(g.r) };
  }
  /** K10: studio po meczu — statystyki, bohater (co najmniej 2 gole albo jedyny gol meczu) i kluczowy moment (gol, po którym
   *  zwycięzca prowadził do końca). Wszystko z policzonych zdarzeń tego meczu. */
  private studioPoMeczu(t: number) {
    this.pozniej(t, 0, () => { this.powiedz("sStudioKoniec", 6, 0.3, t, this.polaStatystyk(), true, { wazna: 9000 }); });
    const ile = new Map<string, number>(); for (const g of this.goleMeczu) if (g.kto) ile.set(g.kto, (ile.get(g.kto) ?? 0) + 1);
    const top = [...ile].sort((a, b) => b[1] - a[1])[0];
    const jedyny = this.goleMeczu.length === 1 && this.goleMeczu[0].kto;
    if (top && (top[1] >= 2 || jedyny)) { const pola: Pola = { ...this.osobaPola("k", top[0]), n: String(top[1]) }; if (pola.k) { this.ekspert(t, 3600, [top[1] >= 2 ? "eBohater" : "eBohaterJedyny"], pola, 1, 0.4); return; } }
    // kluczowy moment: gol zwycięzcy, od którego prowadził do końca
    const r = this.gd - this.gg; if (!r) return;
    const wyg: Strona = r > 0 ? "dom" : "gosc"; let a = 0, b = 0, moment: number | undefined;
    for (const g of this.goleMeczu) { if (g.strona === "dom") a++; else b++; const prow = wyg === "dom" ? a > b : b > a; if (prow && moment === undefined) moment = g.min; if (!prow) moment = undefined; }
    if (moment !== undefined) this.ekspert(t, 3600, ["eKluczowyMoment"], { ...this.druzynaPola(wyg), m: String(moment) }, 1, 0.4);
  }
  /** K9: zapowiedź rundy pucharu (z nazwy meczu w silniku), Superpucharu i dwumeczu (wynik 1. meczu z silnika). */
  private pucharNaStart(t: number) {
    const p = this.k.puchar; if (!p) return;
    if (/Superpuchar Polski/i.test(p.nazwa)) { this.powiedz("pSuperpuchar", 6, 0.4, t, {}, true, { wazna: 7000 }); return; }
    const b = p.bilans;
    if (b) {
      const lider: Strona | undefined = b.d > b.g ? "dom" : b.g > b.d ? "gosc" : undefined;
      this.powiedz(lider ? "pDwumeczRewanz" : "pDwumeczRewanzRemis", 6, 0.4, t, { ...this.druzynaPola(lider), wp: lider ? `${Math.max(b.d, b.g)}:${Math.min(b.d, b.g)}` : `${b.d}:${b.g}` }, true, { wazna: 7000 });
      return;
    }
    if (p.remis) { this.powiedz("pDwumeczPierwszy", 6, 0.4, t, {}, true, { wazna: 7000 }); return; }
    const runda = p.nazwa.split(/\s+[—–-]\s+/).slice(1).join(" — ").trim();
    if (/^fina[łl]$/i.test(runda)) this.powiedz("pFinal", 6, 0.5, t, {}, true, { wazna: 7000 });
    else if (runda && runda.length <= 32 && !/\d{3,}/.test(runda)) this.powiedz("pRunda", 6, 0.4, t, { f: runda }, true, { wazna: 7000 });
  }
  /** K8: akumulacja żółtych kartek (sprawozdawca): próg pauzy → „{n}. żółta w sezonie — pauza w następnym meczu”, jedna od progu →
   *  „kolejna oznacza pauzę”; bez progu i bez danych — nic (true = powiedziane, zamiast oceny kartki przez eksperta). */
  private akumulacja(kto: string | undefined, t: number, pola: Pola): boolean {
    if (!kto || !this.k.zolteSezonu || this.duet.profil.oprawa.streszczony) return false;
    const zs = this.k.zolteSezonu, e = (() => { try { return zs(kto); } catch { return null; } })();
    if (!e || e.n < 1) return false;
    const kat: KategoriaKomentarza | undefined = e.pauza > 0 ? "kPauzaZolte" : e.nastepna > 0 ? "kZolteKrawedz" : undefined;
    if (!kat) return false;
    const f = e.pauza === 1 ? "w następnym meczu" : e.pauza === 2 ? "w dwóch kolejnych meczach" : `w ${e.pauza} kolejnych meczach`;
    this.pozniej(t, 2400, () => { this.powiedz(kat, 6.5, 0.35, t + 2400, { ...pola, n: String(e.n), f }, true, { wazna: 8000 }); });
    return true;
  }
  /** K8: ekspert wyjaśnia przepis po zdarzeniu — raz w meczu na przepis; bez tego w hali i na plaży (inne przepisy). */
  private przepis(kat: KategoriaKomentarza, t: number, ms: number, pola: Pola, szansa: number) {
    if (this.przepisy.has(kat) || this.duet.profil.oprawa.streszczony) return;
    if (szansa < 1 && !this.los.szansa(szansa)) return;
    this.przepisy.add(kat);
    this.pozniej(t, ms, () => { this.powiedz(kat, 6.5, 0.3, t + ms, pola, true, { mowca: "ekspert", wazna: 8000 }); });
  }
  /** K7: jeden fakt z danych gry (najważniejszy jeszcze niepowiedziany, który da się wypełnić — zawodnik musi być w kadrze meczu). */
  private fakt(t: number, wymus = false): boolean {
    const f = this.k.fakty; if (!f?.length) return false;
    for (let i = 0; i < f.length; i++) {
      if (this.faktyUzyte.has(i)) continue;
      const x = f[i];
      const pola: Pola = { ...this.druzynaPola(x.strona), ...(x.osoba ? this.osobaPola("k", x.osoba) : {}), ...x.pola };
      if (x.osoba && !pola.k) { this.faktyUzyte.add(i); continue; }
      if (x.naBoisku && !this.widziani.has(x.osoba ?? "")) continue; // debiut / jubileusz: dopiero gdy zawodnik gra
      const mowca: RolaKomentatora = x.kat === "kTaktyka" || x.kat === "kStyl" || x.kat === "kFormaDobra" || x.kat === "kFormaZla" || x.kat === "kKadraStawka" || x.kat === "kKadraNowi" ? "ekspert" : "sprawozdawca";
      if (this.powiedz(x.kat, 0.5, 0.25, t, pola, wymus, { mowca })) { this.faktyUzyte.add(i); return true; }
      if (!wymus) return false;
    }
    return false;
  }
  /** Zawodnik pojawia się na boisku (kopnięcie, akcja, wejście z ławki): jego fakt „naBoisku” (debiut, jubileusz) chwilę później. */
  private zobacz(z: Zdarzenie3D, t: number) {
    const ids = z.typ === "kopniecie" ? [z.kto] : z.typ === "odcinek" ? [z.kto, z.poprzedni] : z.typ === "zmiana" ? [z.wchodzi] : z.typ === "gol" ? [z.kto, z.asysta] : [];
    for (const id of ids) {
      if (!id || this.widziani.has(id)) continue;
      this.widziani.add(id);
      const f = this.k.fakty; if (!f) continue;
      const i = f.findIndex((x, j) => x.naBoisku && x.osoba === id && !this.faktyUzyte.has(j)); if (i < 0) continue;
      this.pozniej(t, z.typ === "zmiana" ? 2600 : 1800, () => {
        if (this.faktyUzyte.has(i)) return;
        const x = f[i], pola: Pola = { ...this.druzynaPola(x.strona), ...this.osobaPola("k", x.osoba), ...x.pola };
        if (pola.k && this.powiedz(x.kat, 6, 0.45, t + 1800, pola, true, { wazna: 5000 })) this.faktyUzyte.add(i);
      });
    }
  }
  /** Typ eksperta w przerwie: trafność rośnie z wiedzą taktyczną i dokładnością (dobry ekspert częściej trafia). */
  private typujWPrzerwie(t: number) {
    const e = this.eks, traf = (e.wiedzaTaktyczna + e.dokladnosc) / 40, r = this.gd - this.gg, pw = this.przewaga(true);
    const lider: Strona | undefined = r > 0 ? "dom" : r < 0 ? "gosc" : pw;
    let typ: "1" | "X" | "2";
    if (lider && this.los.szansa(0.45 + traf * 0.45)) typ = lider === "dom" ? "1" : "2";
    else if (this.los.szansa(0.5)) typ = "X"; else typ = this.los.szansa(0.5) ? "1" : "2";
    const s: Strona | undefined = typ === "1" ? "dom" : typ === "2" ? "gosc" : undefined;
    this.pozniej(t, 2400, () => { if (this.powiedz(s ? "eTyp" : "eTypRemis", 6.5, 0.3, t + 2400, this.druzynaPola(s), true, { mowca: "ekspert", wazna: 9000 })) this.typ = typ; });
  }

  /** Zegar (≈ 4 Hz z widoku): odłożone dopowiedzenia i komentarz w ciszy. */
  tik(t: number) {
    if (this.czekajace.length) { const gotowe = this.czekajace.filter((c) => c.t <= t); this.czekajace = this.czekajace.filter((c) => c.t > t); for (const c of gotowe) c.f(); }
    if (t - this.ostT < 20000 || t - this.ruszyl < 12000 || (globalThis as unknown as { __boisko?: { g?: { seria?: unknown } } }).__boisko?.g?.seria) return; // w ciszy — dopiero gdy mecz ruszył (nie przed pierwszym gwizdkiem)
    const zap = this.k.widzow / Math.max(1, this.k.pojemnosc), roz = Math.abs(this.gd - this.gg);
    let kat: KategoriaFrazy = "cisza";
    const r = this.los.f();
    if (this.min >= 84 && roz <= 1 && r < 0.6) kat = "koncowka";
    else if (r >= 0.4 && r < 0.62) { // K2: temat z profilu transmisji (klimat szczebla, pucharu, kadry, młodzieży, hali, plaży)
      if (this.powiedz(this.duet.profil.cisza, 0.5, 0.15, t, {}, false, { mowca: this.los.szansa(0.5) ? "ekspert" : "sprawozdawca" })) return;
    }
    else if (r < 0.4) {
      kat = this.k.derby && this.los.szansa(0.4) ? "ciszaDerby" : this.k.uefa ? "ciszaUefa"
        : this.k.widzow > 0 && zap < 0.2 && this.k.pojemnosc > 2000 ? "ciszaPuste"
        : this.k.poziom >= 7 || this.k.widzow < 400 ? "ciszaNiskie" : zap > 0.8 && this.k.widzow > 5000 ? "ciszaPelne" : "ciszaSrednie";
    }
    if (this.k.fakty?.length && this.los.szansa(0.22) && this.fakt(t)) return; // K7: kontekst z danych gry w ciszy
    // rozmowa w ciszy: pytanie sprawozdawcy i odpowiedź eksperta albo uwaga eksperta (taktyka, humor, derby, powiedzonko)
    const pm = this.k.pamiec;
    if (!this.licznikPowiedziany && pm?.meczeGospodarza && pm.meczeGospodarza >= 3 && this.los.szansa(0.3)) { // K4: pamięć duetu (licznik z zapisu)
      if (this.powiedz("sLicznik", 0.5, 0.2, t, { ...this.druzynaPola("dom"), n: String(pm.meczeGospodarza + 1) })) { this.licznikPowiedziany = true; return; }
    }
    if (pm?.typy && pm.typy[1] >= 3 && this.los.szansa(0.08)) { if (this.powiedz("eTypy", 0.5, 0.2, t, { t: String(pm.typy[0]), n: String(pm.typy[1]) }, false, { mowca: "ekspert" })) return; }
    if (kat !== "koncowka" && this.los.szansa(0.25 + this.eks.gadatliwosc / 50)) {
      const pw = this.przewaga(), e = this.eks;
      if (this.los.szansa(0.4)) {
        if ((this.duet.sklad ?? "duet") === "duet" && this.powiedz("sPytanie", 0.5, 0.2, t, {})) this.ekspert(t, 2300, [pw && "ePrzewaga", "eOdpowiedz"], this.druzynaPola(pw), 1, 0.3);
        return;
      }
      const kand: (KategoriaKomentarza | false)[] = [!!this.k.derby && this.los.szansa(0.4) && "eCiszaDerby", this.los.szansa(0.12) && "powiedzonko",
        e.humor >= 13 && this.los.szansa(0.4) && "eCiszaHumor", e.wiedzaTaktyczna >= 13 && this.los.szansa(0.5) && "eCiszaTaktyka", !!pw && this.los.szansa(0.5) && "ePrzewaga", "eCisza"];
      for (const kk of kand) if (kk && this.powiedz(kk, 0.5, 0.2, t, this.druzynaPola(pw), false, { mowca: "ekspert" })) { this.poEksperta(kk, t, this.druzynaPola(pw)); return; }
      return;
    }
    if (!this.powiedz(kat, 0.5, 0.15, t, {})) this.powiedz("cisza", 0.5, 0.15, t, {});
  }
}
