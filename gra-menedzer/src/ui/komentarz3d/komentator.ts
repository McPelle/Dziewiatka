// KOMENTATOR MECZU 3D (łatka 1.8) — słucha zdarzeń silnika 3D (three/zdarzenia3d) i układa krótkie zdania w chwili,
// gdy coś dzieje się na boisku: podanie, rajd, okazja, strzał, parada, słupek, gol (z asystą i wynikiem), faul, kartka,
// zmiana, przerwa, koniec — a w ciszy wynik, minuta i atmosfera stadionu wg szczebla (klasa C … Ekstraklasa, puchary UEFA).
// Rytm jak u żywego sprawozdawcy: ważne chwile zawsze i od razu, drobiazgi tylko w ciszy (priorytety i odstępy), bez
// powtórek (bezPowtorzen). Czysty moduł (bez DOM) — wspólny dla kariery menedżera i zawodnika; testuje go tester CLI.
import { dopKlubu } from "../../engine/odmiana";
import { bierOsoby, dopOsoby, narzOsoby } from "../../engine/odmiana";
import { krotkaNazwa } from "../../engine/generatorTransmisji/kontekst";
import type { Strona, Zdarzenie3D } from "../three/zdarzenia3d";
import { BezPowtorzen, type Pola } from "./bezPowtorzen";
import { FRAZY, type KategoriaFrazy } from "./frazy";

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
  /** stan meczu na starcie widoku (wznowienie) */
  gd?: number; gg?: number; min?: number; polowa?: number;
}
export interface Wypowiedz {
  tekst: string; kat: KategoriaFrazy;
  /** 0–10: 10 gol, 9 karny/czerwona/okresy gry, 7 parada/słupek, 5 okazja, 1 podanie, 0,5 cisza */
  prio: number;
  /** 0–1 — tempo i wysokość głosu, wyróżnienie napisu */
  emocja: number;
  /** czas zdarzenia [ms] i ważność: po `wazna` ms zdanie jest nieaktualne (kolejka głosu je wyrzuca) */
  t: number; wazna: number;
}

/** Minimalny odstęp od poprzedniego zdania [s] wg priorytetu (ważne — zawsze). */
const ODSTEP: [number, number][] = [[7, 0], [6, 1.5], [5, 2], [4, 3], [3, 5], [2, 8], [1, 10], [0, 18]];
const odstep = (prio: number) => ODSTEP.find(([p]) => prio >= p)?.[1] ?? 18;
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
  readonly statystyka: Partial<Record<KategoriaFrazy, number>> = {};

  constructor(private k: KontekstKomentarza, private wyjscie: (w: Wypowiedz) => void) {
    this.los = new BezPowtorzen(k.ziarno);
    this.gd = k.gd ?? 0; this.gg = k.gg ?? 0; this.min = k.min ?? 0; this.polowa = k.polowa ?? 1;
    this.krotkie = { dom: krotkaNazwa(k.druzyny.dom, k.druzyny.gosc), gosc: krotkaNazwa(k.druzyny.gosc, k.druzyny.dom) };
  }

  // ——— pola zdań ———
  private nazw(id?: string) { const o = id ? this.k.osoba(id) : undefined; return o ? { imie: "", nazwisko: o.nazwisko, kraj: o.kraj } : undefined; }
  private osobaPola(pref: string, id?: string): Pola {
    const o = this.nazw(id); if (!o || !o.nazwisko) return {};
    return { [pref]: o.nazwisko, [pref + "D"]: dopOsoby(o), [pref + "N"]: narzOsoby(o), [pref + "B"]: bierOsoby(o) };
  }
  private druzynaPola(s?: Strona): Pola {
    if (!s) return {};
    const d = this.krotkie[s], r = this.krotkie[przeciwna(s)];
    return { d, dD: dopKlubu(d), r, rD: dopKlubu(r), rS: s === "dom" ? "gości" : "gospodarzy" };
  }
  private get wynik() { return `${this.gd}:${this.gg}`; }
  private wspolne(): Pola { return { w: this.wynik, min: String(Math.max(1, this.min)) }; }

  /** Mówi (o ile wolno teraz): kategoria → zdanie z worka; `pola` — nazwiska i drużyny. */
  private powiedz(kat: KategoriaFrazy, prio: number, emocja: number, t: number, pola: Pola, wymus = false): boolean {
    const odT = (t - this.ostT) / 1000;
    if (!wymus) {
      if (prio < 7 && odT < odstep(prio)) return false;
      if (prio < 7 && (t - this.ostWazneT) / 1000 < 3.5) return false; // po golu/paradzie chwila oddechu
    }
    const tekst = this.los.wybierz(kat, FRAZY[kat], { ...this.wspolne(), ...pola }, wymus || prio >= 7);
    if (!tekst) return false;
    this.ostT = t; this.ostPrio = prio; if (prio >= 7) this.ostWazneT = t;
    this.statystyka[kat] = (this.statystyka[kat] ?? 0) + 1;
    this.wyjscie({ tekst, kat, prio, emocja, t, wazna: prio >= 9 ? 7000 : prio >= 6 ? 3500 : 2200 });
    return true;
  }
  private pozniej(t: number, ms: number, f: () => void) { this.czekajace.push({ t: t + ms, f }); }

  /** Zdarzenie z silnika 3D. */
  przyjmij(z: Zdarzenie3D, t: number) {
    this.tik(t);
    switch (z.typ) {
      case "minuta": {
        const nowaPolowa = z.polowa !== this.polowa; const stara = this.polowa;
        this.min = z.min; this.polowa = z.polowa; if (z.min >= 1 && this.ruszyl < -1e8) this.ruszyl = t - 12000; // wznowienie w trakcie meczu
        // wynik z minuty dopiero, gdy 3D nie pokazało gola (B18: gol w silniku wyprzedza animację) — dwie minuty z rzędu
        if (z.gd + z.gg > this.gd + this.gg) { if (++this.nadmiar >= 2) { this.gd = z.gd; this.gg = z.gg; this.nadmiar = 0; } } else { this.gd = z.gd; this.gg = z.gg; this.nadmiar = 0; }
        if (z.wazne === "przerwa" && t - this.ostPrzerwa > 60000) { this.ostPrzerwa = t; this.gd = z.gd; this.gg = z.gg; this.powiedz("przerwa", 9, 0.4, t, {}, true); }
        else if (z.wazne === "koniec") { this.gd = z.gd; this.gg = z.gg; this.koniec(t); }
        else if (nowaPolowa && z.polowa === 2 && stara === 1) this.powiedz("drugaPolowa", 8, 0.4, t, {}, true);
        else if (nowaPolowa && z.polowa === 3) this.powiedz("dogrywka", 8, 0.5, t, {}, true);
        return;
      }
      case "gwizdek":
        if (z.rodzaj === "start" && this.ruszyl < -1e8) this.ruszyl = t;
        if (z.rodzaj === "start") this.powiedz("start", 8, 0.5, t, this.druzynaPola("dom"), true);
        else if (z.rodzaj === "koniec") this.koniec(t);
        return;
      case "kopniecie": {
        const s = z.strona, poprz = this.ostKopiacy;
        const zmiana = !!s && !!poprz.strona && poprz.strona !== s && t - poprz.t < 6000;
        this.ostKopiacy = { id: z.kto, strona: s, t };
        if (z.rodzaj === "strzal") { this.ostStrzelec = { id: z.kto, strona: s, t }; return; } // strzał komentujemy po wyniku (obok, parada, słupek, gol)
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
        if (this.powiedz("okazja", 5, 0.65, t, { ...this.osobaPola("k", z.kto), ...this.druzynaPola(z.strona) })) this.ostOkazja = t;
        return;
      case "kontakt":
        if ((z.powierzchnia === "slupek" || z.powierzchnia === "poprzeczka") && z.v > 4 && t - this.ostSlupek > 4000) {
          this.ostSlupek = t;
          const st = t - this.ostStrzelec.t < 5000 ? this.ostStrzelec : this.ostKopiacy;
          this.powiedz(z.powierzchnia, 7, 0.85, t, { ...this.osobaPola("k", st.id), ...this.druzynaPola(st.strona) });
        }
        return;
      case "odcinek": this.odcinek(z, t); return;
      case "gol": this.gol(z, t); return;
      case "kartka": {
        const o = this.k.osoba(z.kto), s = z.strona ?? o?.strona;
        if (z.sztab) { this.powiedz("kartkaSztab", 4, 0.4, t, this.druzynaPola(s)); return; }
        this.powiedz(z.kolor === "czerwona" ? "czerwona" : "zolta", z.kolor === "czerwona" ? 9 : 6, z.kolor === "czerwona" ? 0.75 : 0.4, t, { ...this.osobaPola("k", z.kto), ...this.druzynaPola(s) }, z.kolor === "czerwona");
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
    switch (z.zd) {
      case "strzal": {
        const daleko = (z.dystans ?? 0) > 19;
        this.powiedz(daleko ? "strzalDaleko" : "strzal", 6, 0.55, t, { ...this.osobaPola("k", strzelec.id), ...this.druzynaPola(sAtak) });
        return;
      }
      case "obrona": {
        const obr = sAtak ? przeciwna(sAtak) : undefined;
        const gkId = z.kto && this.k.osoba(z.kto)?.bramkarz ? z.kto : obr ? this.k.bramkarz(obr) : undefined;
        this.powiedz("obrona", 7, 0.7, t, { ...this.osobaPola("k", strzelec.id), ...this.osobaPola("gk", gkId), ...this.druzynaPola(sAtak) });
        return;
      }
      case "slupek": // słupek z fizyki (kontakt) zwykle pierwszy; gdy kontaktu nie było (piłka po torze) — po chwili z odcinka
        this.pozniej(t, 450, () => { if (t - this.ostSlupek > 3000) { this.ostSlupek = t; this.powiedz("slupek", 7, 0.85, t + 450, { ...this.osobaPola("k", strzelec.id), ...this.druzynaPola(sAtak) }); } });
        return;
      case "faul": this.powiedz("faul", 4, 0.4, t, { ...this.osobaPola("k", z.kto), ...this.druzynaPola(z.strona) }); return;
      case "wolny": {
        const blisko = (z.dystans ?? 99) < 30;
        this.powiedz(blisko ? "wolnyBlisko" : "wolny", blisko ? 5 : 3, blisko ? 0.5 : 0.3, t, this.druzynaPola(z.strona));
        return;
      }
      case "karny": this.powiedz("karny", 9, 0.85, t, this.druzynaPola(z.strona), true); return;
      case "rozny": this.powiedz("rozny", 3, 0.35, t, this.druzynaPola(z.strona)); return;
      case "aut": if (this.los.szansa(0.15)) this.powiedz("aut", 0.8, 0.15, t, this.druzynaPola(z.strona)); return;
      case "spalony": this.powiedz(this.k.liniowi === false ? "spalonyBezLiniowych" : "spalony", 4, 0.35, t, this.osobaPola("k", z.poprzedni ?? z.kto)); return;
      case "gol": return; // osobne zdarzenie „gol” (z wynikiem i asystą)
    }
  }

  private gol(z: Extract<Zdarzenie3D, { typ: "gol" }>, t: number) {
    this.gd = z.gd; this.gg = z.gg; this.min = z.min; this.nadmiar = 0;
    const n = z.kto ? (this.gole.get(z.kto) ?? 0) + 1 : 0; if (z.kto) this.gole.set(z.kto, n);
    const pola = { ...this.osobaPola("k", z.kto), ...this.osobaPola("gk", this.k.bramkarz(przeciwna(z.strona))), ...this.druzynaPola(z.strona) };
    const kat: KategoriaFrazy = !pola.k ? "golBez" : n === 3 ? "hattrick" : n === 2 ? "dublet" : z.karny ? "golKarny" : z.glowka ? "golGlowka" : z.dystans > 20 ? "golDaleko" : "gol";
    this.powiedz(kat, 10, 1, t, pola, true);
    // dopowiedzenie po 2,8 s: asysta albo wynik (prowadzenie / wyrównanie / kontakt)
    const roznica = z.strona === "dom" ? z.gd - z.gg : z.gg - z.gd;
    this.pozniej(t, 2800, () => {
      const t2 = t + 2800;
      if (z.asysta && !z.karny && this.los.szansa(0.55) && this.powiedz("asysta", 8, 0.6, t2, { ...this.osobaPola("a", z.asysta) }, true)) return;
      this.powiedz(roznica > 0 ? "wynikProwadzi" : roznica === 0 ? "wynikRemis" : "wynikGoni", 8, 0.6, t2, this.druzynaPola(z.strona), true);
    });
  }

  private koniec(t: number) {
    const r = this.gd - this.gg;
    this.powiedz(r === 0 ? "koniecRemis" : "koniecWygrana", 9, 0.6, t, this.druzynaPola(r >= 0 ? "dom" : "gosc"), true);
  }

  /** Zegar (≈ 4 Hz z widoku): odłożone dopowiedzenia i komentarz w ciszy. */
  tik(t: number) {
    if (this.czekajace.length) { const gotowe = this.czekajace.filter((c) => c.t <= t); this.czekajace = this.czekajace.filter((c) => c.t > t); for (const c of gotowe) c.f(); }
    if (t - this.ostT < 20000 || t - this.ruszyl < 12000) return; // w ciszy — dopiero gdy mecz ruszył (nie przed pierwszym gwizdkiem)
    const zap = this.k.widzow / Math.max(1, this.k.pojemnosc), roz = Math.abs(this.gd - this.gg);
    let kat: KategoriaFrazy = "cisza";
    const r = this.los.f();
    if (this.min >= 84 && roz <= 1 && r < 0.6) kat = "koncowka";
    else if (r < 0.4) {
      kat = this.k.derby && this.los.szansa(0.4) ? "ciszaDerby" : this.k.uefa ? "ciszaUefa"
        : this.k.widzow > 0 && zap < 0.2 && this.k.pojemnosc > 2000 ? "ciszaPuste"
        : this.k.poziom >= 7 || this.k.widzow < 400 ? "ciszaNiskie" : zap > 0.8 && this.k.widzow > 5000 ? "ciszaPelne" : "ciszaSrednie";
    }
    if (!this.powiedz(kat, 0.5, 0.15, t, {})) this.powiedz("cisza", 0.5, 0.15, t, {});
  }
}
