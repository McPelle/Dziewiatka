// Nowy silnik (gra/gra.ts) pod naszą sceną: ten sam zestaw pól i metod, który MeczGrany3D czyta z rdzen/odgrywacz — ciała, piłka,
// zdarzenia, sędziowie, cieszynka, sterowanie. Układ rdzenia: gospodarze zawsze atakują ku +x (stronę w 2. połowie odbija scena).
// Zapis do meczu (gole, kartki, strzały, posiadanie…) idzie przez podlaczenie/hakBoiska.ts.
import { zlecRuchu, type ZlecRuchu } from "./ruch/zlecenie";
import { sytuacjaMeczu, type Sytuacja } from "./ruch/czekanie";
import { chwilaMeczu } from "./emocje/twarze";
import type { DaneEmocji, WDrodze } from "./emocje/wykonanie";
import { Los } from "./ruch/skladacz";
import type { CzescBrudu } from "../../../src/ui/zabrudzenia3d";
import type { MeczLive, PunktAkcji, ScenGol } from "../../../src/engine/meczNaZywo";
import type { StanGry } from "../../../src/engine/types";
import type { DecyzjeSedziow, IntencjaSedziego, MigawkaSedziow, StanVar } from "../../../src/engine/aiSedziow3d";
import { krokCiala, noweCialo, obrocKu, type Cialo, type ProfilCiala, type Strona } from "../../../src/ui/mecz3d/rdzen/ciala";
import { nowaPilka, type StanPilki } from "../../../src/ui/mecz3d/rdzen/pilka";
import { BOISKO } from "../../../src/ui/mecz3d/rdzen/stale";
import type { SkladOdgrywacza, WejscieMinuty, Zdarzenie3D } from "../../../src/ui/mecz3d/rdzen/odgrywacz";
import type { ApiMinuty, Boisko } from "../podlaczenie/hakBoiska";
import { type Gra } from "./gra/gra";
import { nowySilnik } from "./gra/silniki";
import { nowyZaw, type StanMeczu, type Zaw, type Zdarzenie } from "./gra/stan";
import type { LosKarnego, MalaGra } from "./gra/stan";
import { planZagrania, PROG_SPRINTU, type Polecenie } from "./gra/gracz";
import type { Plan } from "./gra/stan";
import { dlKroku } from "./gra/ruch";
import type { Kontakt, ObrazCiala } from "./obraz/cialo3d";
import { ZapisRuchu } from "./obraz/zapisRuchu";
import { chwilaSlizgu } from "./obraz/czasSlizgu";
import { ZapisSedziow } from "./obraz/widokSedziego";
import { dodajKlip, nowyNumer, oknoKlipu, ZapisPozycji, type Klip } from "./obraz/klipy";
import type { ZleceniePowtorki } from "./obraz/powtorki";
import { Przerwy } from "./przerwy";
import { POD_PLANSZA, POD_PLANSZA_USTAW, ZAPIS_PO_GOLU } from "./rytmGola";
import { Ludzie } from "./ludzie";
import { BZ, HX, HZ, KARNY, kl, lin, type Styl, type Umiejetnosci } from "./gra/model";
import type { OChodu } from "./ruch/chod";
import { gotowoscBramkarza, krokiPola } from "./ruch/zlecenie";
import { PUSZCZA } from "./gra/rekami";
import { SedziaPrzyMurze, sprayWRozgrywkach } from "./gra/pianka";
import { Reakcje } from "./emocje/poGwizdku";
import { Dyryguje } from "./emocje/dyryguje";
import { Bidony } from "./emocje/bidon";
import { odlicza } from "./gra/odliczanie";
import { Trening, type RodzajTreningu } from "./trening";
import { tekst8s, tekstOdliczania } from "../../../src/engine/przepisyIfab/sytuacje";
import { tekstyKarnego, type PrzebiegKarnego } from "../../../src/engine/przepisyIfab";

export interface DaneZawodnika { nazwisko: string; numer: number; wzrost: number; lewa: boolean; slaba: number; kondycja: number; /** bramkarz (rezerwowy na ławce) */ br?: boolean; u: Umiejetnosci }
/** Rzut karny serii w hali i na plaży. */
export interface RzutMaly { sd: Strona; los: LosKarnego; kto?: string; pierwszy: boolean; /** po tym rzucie jest po meczu: kto wygrał */ ostatni: Strona | null }
export interface OpcjeGry {
  ziarno: string; m: MeczLive; dane: (id: string) => DaneZawodnika; /** aktualne sloty (skład i ustawienie z meczu) */ sloty: () => SkladOdgrywacza[]; kondycja: (id: string) => number;
  pogoda?: { mokro?: boolean; snieg?: boolean }; /** minuty prawdziwego czasu na połowę */ minuty?: number; /** 0 łatwy … 3 mistrz */ poziom?: number; /** pomoc przy podaniach: 0 pełna, 1 częściowa, 2 ręczna */ pomoc?: 0 | 1 | 2; /** gracz steruje tylko jednym zawodnikiem (kariera zawodnika) */ zablokowany?: boolean;
  /** trening stałych fragmentów zamiast meczu (silnik/trening.ts) */ trening?: RodzajTreningu | null; aiSedziow?: (m: MigawkaSedziow & { t0: number }) => DecyzjeSedziow; cieszynka?: (kto: string, klucz: string) => number; /** gole w karierze, ulubiony ruch, były klub i charakter: do układania radości (emocje/wykonanie.ts) */ emocje?: (id: string) => DaneEmocji | null; /** hala albo plaża: dyscyplina, podłoże, który okres trwa; wynik jest z ligi — boisko pokazuje go jako grę */ mala?: { dysc: MalaGra; okres: () => number; nazwa?: (sd: Strona) => string; /** sygnały z minuty relacji ligi: przerwy na żądanie i przekroczone 4 sekundy */ sygnaly?: () => { czas: Strona[]; zwloki: Strona[] }; /** rzut karny serii w tej minucie (wynik znany z zapisu rozgrywek) */ karny?: () => RzutMaly | null; /** napis na początek okresu (dogrywka) */ napisOkresu?: (okres: number) => string | null; /** rzut serii rozstrzygnięty na boisku */ poRzucie?: (sd: Strona, gol: boolean) => void; /** żółte kartki drużyn i ich faule w całym meczu z zapisu ligi */ zolte?: [number, number]; faule?: [number, number] }; /** podpis debiutu wchodzącego z ławki (pierwszy mecz w klubie / w seniorach) albo null */ debiut?: (id: string) => string | null; /** uroczystość przed pierwszym gwizdkiem: minuta ciszy albo szpaler dla mistrza */ ceremonia?: () => { typ: "cisza" | "szpaler"; mistrz?: Strona } | null;
  /** oczekiwane gole na minutę obu drużyn z modelu wyniku gry (engine/meczNaZywo: tempoGoli) — składy, taktyka, forma, pogoda, stan meczu */ tempo?: () => [number, number];
  /** styl gry drużyny z taktyki gracza albo charakteru trenera */ styl?: (sd: Strona) => Styl;
  /** ile par wymienia koszulki na murawie po końcowym gwizdku (0–3); bez tego nikt */ wymiana?: () => number;
}
/** Ile goli na drużynę daje sam silnik przy równych siłach (mecz 2×3 min) i jak rosną z różnicą umiejętności — zmierzone: test-silnika.mjs --sila. */
const BAZA_GOLI = 0.78, WPLYW_SIL = 2.4, /** poprawka z regresji „gole na boisku kontra model” (test-silnika.mjs --model) */ KOR_POZIOM = 1.27, KOR_NACHYLENIE = 0.9;
/** Klip prowadzony przez silnik: `za` — sekundy do kontaktu z piłką (ujemne po kontakcie) albo `t` — chwila klipu. */
export interface AkcjaObrazu { poza: string; /** noga kopiąca */ noga?: "l" | "r"; za?: number; t?: number; zostalo: number; kier?: 1 | -1; /** piłka jest w dłoniach tej osoby */ wReku?: boolean; /** podnosi leżącą piłkę: dłonie pod nią, a jej miejsce wyznaczają dłonie */ zDolu?: boolean; wysoka?: boolean; /** wysoka parada: z upadkiem na bok albo przerzucenie nad poprzeczką */ parada?: "bok" | "przerzut"; typStrzalu?: string; /** ruch złożony na żywo zamiast klipu (silnik/ruch) */ ruch?: ZlecRuchu }

/** Minuty, po których kończy się okres: połowy albo tercje i części dogrywki (Futsal Laws 7, 10; Beach Soccer Laws 7, 10). */
const KONCE_OKRESOW: Record<MalaGra, number[]> = { futsal: [20, 40, 45, 50], plaza: [12, 24, 36, 39] };
const PROFIL_SEDZIEGO: ProfilCiala = { masa: 76, wzrost: 182, szyb: 62, przysp: 60, zwin: 55, sila: 50, rown: 60, wytrz: 80, skocz: 40 };
/** Slot → [linia, głębokość w bloku 0..1, bok −1..1 (− = lewa)]; środkowi rozstawiani wg liczby. */
const SLOTY: Record<string, [0 | 1 | 2 | 3, number, number]> = {
  BR: [0, 0, 0], LO: [1, 0.06, -0.82], SO: [1, 0, 0], PO: [1, 0.06, 0.82], LWA: [2, 0.3, -0.92], PWA: [2, 0.3, 0.92], DP: [2, 0.28, 0], SP: [2, 0.46, 0],
  LP: [2, 0.52, -0.82], PP: [2, 0.52, 0.82], OP: [2, 0.72, 0], LS: [3, 0.86, -0.78], PS: [3, 0.86, 0.78], NAP: [3, 1, 0], DN: [3, 0.86, 0],
};
const ROZSTAW: Record<number, number[]> = { 1: [0], 2: [-0.3, 0.3], 3: [-0.52, 0, 0.52], 4: [-0.6, -0.2, 0.2, 0.6] };
const hash = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0; };
const procX = (x: number) => kl((x / (2 * HX) + 0.5) * 100, 0, 100), procY = (z: number) => kl((z / (2 * HZ) + 0.5) * 100, 0, 100);
type DoZapisu = { r: string; sd: Strona; kto?: string; asysta?: string; x: number; z: number; xg?: number; dg?: number; celny?: boolean; kartka?: "zolta" | "czerwona"; typ?: ScenGol["typ"]; glowa?: boolean; karny?: boolean; posredni?: boolean; /** naruszenie przy karnym (Przepis 14) */ przepis?: PrzebiegKarnego; /** przekroczony czas: ile sekund i co dostaje rywal */ ile?: number; po?: string };
/** Wznowienia silnika → nazwy, które zna AI sędziów (engine/aiSedziow3d). */
const PRZEPIS_SEDZIOW: Record<string, string> = { srodek: "wznowienie", aut: "aut", rozny: "rozny", odBramki: "rzutOdBramki", wolny: "wolny", karny: "karny" };

/** Przyciski ekranu → polecenia silnika. */
const PRZYCISKI: Record<string, Polecenie["b"]> = { podanieZiemia: "podanie", podanieGora: "gora", prostopadle: "prostopadle", strzal: "strzal", zwod: "zwod", wslizg: "wslizg", oslona: "oslona", zmiana: "zmiana", podwojenie: "podwojenie", wyjscieBr: "wyjscie" };
export class OdgrywaczGra implements Boisko {
  readonly silnik2 = true as const; /** silnik tej dyscypliny: 11 × 11, hala albo plaża (gra/silniki.ts) */ readonly g: StanMeczu;
  readonly ciala = new Map<string, Cialo>(); readonly sedziowie = new Map<string, Cialo>(); readonly intencjeSedziow = new Map<string, IntencjaSedziego>(); varSedziow: StanVar | undefined; readonly wolaPilke = new Map<string, number>(); readonly zeszli: Cialo[] = [];
  readonly glowka = null; readonly ostGlowka = null; readonly zamach = null; zdarzenia: Zdarzenie3D[] = []; t = 0; nr = 0; tMinuty = 0; zywy = 0; cieszy: { kto: string; id3d: number; od: number; do: number } | null = null;
  sterowany: string | null = null; joy: [number, number] = [0, 0]; sprint = false;
  private pol: Polecenie[] = []; private odbiorDo = 0; private ostSter: string | null = null; private czekaja: Zdarzenie3D[] = []; private zapis: DoZapisu[] = []; private tor: PunktAkcji[] = []; private sedT = 0; private polowa = 0; private pilneT = -1; private minutaDo: number;
  private ostSt = [0, 1].map(() => ({ strz: 0, cel: 0, rozne: 0, faule: 0, spal: 0, xg: 0 })); private posOst: [number, number] = [0, 0]; private przedStartem: StanPilki | null = null; private strzal: DoZapisu | null = null; private seriaWyn: { gol: boolean; obrona: boolean } | null = null; private korzyscT: { t: number; sd: Strona } | null = null;

  constructor(readonly o: OpcjeGry) {
    const { m } = o; this.g = nowySilnik({ ziarno: hash(o.ziarno), pogoda: o.pogoda, minuty: o.minuty ?? 3, poziom: [0.15, 0.5, 0.8, 1][o.poziom ?? 1], ...(o.mala ? { mala: o.mala.dysc } : {}) });
    this.g.pomoc = o.pomoc ?? 0; { const p = (o.m as { poziom?: number }).poziom ?? 1; this.g.szansaZlegoAutu = o.mala || o.trening ? 0 : p <= 2 ? 0.001 : p <= 4 ? 0.004 : Math.min(0.06, 0.012 * (p - 3)); } const sl = o.sloty(); for (const q of sl) this.wejdz(q, [0, 0]); this.uloz(sl); this.g.dr[0].gole = m.gd; this.g.dr[1].gole = m.gg; this.minutaDo = m.min; this.bloki(); this.dopasuj(); this.nowaPolowa(); if (o.trening) this.trening = new Trening(this, o.trening); if (o.mala && o.aiSedziow) this.tickSedziow(); // scena bierze z tego listę sędziów (inaczej ktoś z przedmeczu zostawał na środku)
  }
  private wejdz(q: SkladOdgrywacza, gdzie: [number, number]): Zaw {
    const d = this.o.dane(q.id), [linia] = SLOTY[q.slot] ?? SLOTY.SP, z = nowyZaw({ id: q.id, sd: q.sd, br: q.bramkarz, profil: q.profil, u: d.u, wzrost: d.wzrost, lewa: d.lewa, slaba: d.slaba, slot: q.slot, linia, faza: (hash(q.id) % 100) / 100 }, gdzie);
    z.c.zmecz = kl((95 - d.kondycja) / 100, 0, 0.7); this.g.dodaj(z); this.ciala.set(q.id, z.c); return z;
  }
  /** Miejsca w bloku ze slotów (start, zmiana ustawienia, zmiana zawodnika). */
  private uloz(sl: SkladOdgrywacza[]) { for (const sd of [0, 1]) { const l = sl.filter((q) => q.sd === sd); for (const q of l) { const z = this.g.po.get(q.id); if (!z) continue; const [linia, gl, bok] = SLOTY[q.slot] ?? SLOTY.SP, tacy = l.filter((o) => o.slot === q.slot); z.slot = q.slot; z.br = q.bramkarz; z.linia = q.bramkarz ? 0 : linia; z.gl = gl; z.bok = bok || (q.bramkarz ? 0 : ROZSTAW[Math.min(4, tacy.length)][tacy.indexOf(q)] ?? 0); } } }
  /** Taktyka z silnika: blok obu drużyn (linia obrony, pressing, długość, szerokość). */
  private bloki() { if (this.o.styl) for (const D of this.g.dr) try { D.styl = this.o.styl(D.sd); } catch { /* zostaje zwyczajny */ } const b = this.o.m.blok; if (!b) return; for (const [i, x] of [b.dom, b.gosc].entries()) this.g.dr[i].blok = { linia: x.linia, pressing: x.pressing, dlugosc: x.dlugosc, szerokosc: x.szerokosc, intensywnosc: x.intensywnosc, pulapka: x.pulapka }; }

  /** scenki w przerwach w grze (kartka, zmiana, zejście, zbliżenia) */ readonly przerwy = new Przerwy(this); /** rzut wolny blisko bramki: sędzia znaczy pianą albo cofa mur */ readonly przyMurze = new SedziaPrzyMurze(); /** co robią ciała po gwizdku */ private readonly reakcje = new Reakcje(); /** bramkarz i obrońcy rozmawiają rękami */ private readonly dyryguje = new Dyryguje(); /** bidony za bramkami */ readonly bidony = new Bidony(); gestCo(id: string): string | undefined { const q = this.gesty.get(id); return q && this.t >= q.od && this.t <= q.do ? q.co : undefined; } gestTrwa(id: string): boolean { const q = this.gesty.get(id); return !!q && this.t < q.do; } /** trenerzy, rezerwowi, podający piłki (układ obrazu) */ readonly ludzie = new Ludzie(this); /** numery cięć sędziów (przestawieni na scenkę) */ readonly nrS: Record<string, number> = {};
  /** odbicie boiska w obrazie: w 2. połowie strony się zmieniają */ get f(): 1 | -1 { const p = this.o.m.polowa; return p === 2 || p === 4 ? -1 : 1; }
  ustawGest(id: string, co: string, od: number, do_: number) { this.gesty.set(id, { co, od, do: do_ }); }
  zszedl(z: Zaw) { this.ciala.delete(z.id); this.zeszli.push(z.c); }
  /** trening stałych fragmentów (null — zwykły mecz) */ trening: Trening | null = null;
  poZmianie() { this.uloz(this.o.sloty()); }
  /** powtórka gola się skończyła: ustawienie na środku od razu, bez drugiego kawałka radości */ poPowtorce() { if (this.g.faza === "gol") this.g.tFazy = 99; }
  get poGolu(): boolean { return this.g.faza === "gol"; }
  /** gole gospodarzy minus gości (z pierwszym meczem dwumeczu) */ przewagaGoli(): number { const m = this.o.m, b = m.puchar?.bilans; return m.gd + (b?.d ?? 0) - m.gg - (b?.g ?? 0); }
  private seriaKoniec = false; private chceKoniec = false; private nUrazow = -1; private nPrzep = -1;

  // ——— to, co czyta scena ———
  get pilka(): StanPilki { return this.przedStartem ?? this.g.b; }
  get przy(): string | null { return this.g.wl?.id ?? null; }
  get ostSd(): Strona | null { return this.g.posiada; }
  sd(id?: string): Strona | undefined { return id ? this.g.po.get(id)?.sd : undefined; }
  get rodzajSfgTeraz(): string | null { return this.g.wzn?.typ ?? null; }
  /** cel zagrania ze stałego fragmentu wskazany gałką (znacznik na murawie) */
  get celSfg(): [number, number] | null { const w = this.g.wzn; return w && w.cel && w.typ === "rozny" && this.g.czl === w.sd ? [kl(w.x + w.cel[0] * 26, -HX + 2, HX - 2), kl(w.z + w.cel[1] * HZ, -HZ + 4, HZ - 4)] : null; }
  // ——— brud ———
  /** Kto i czym dotknął podłoża w tej klatce — scena podaje to do ui/zabrudzenia3d.zabrudz (strona 1 — lewa, −1 — prawa: ta, na której leżał). */
  brud: { kto: string; czesc: CzescBrudu; strona: 1 | -1; sila: number }[] = []; private ostAkcja = new Map<string, unknown>();
  private krokStrojow() {
    if (this.o.mala?.dysc === "futsal") return; for (const z of this.g.zaw) { const a = z.a; if (!a || (a.r !== "wslizg" && a.r !== "upadek" && a.r !== "parada") || a.t < 0.3 || this.ostAkcja.get(z.id) === a) continue; this.ostAkcja.set(z.id, a); if (a.r === "parada" && a.przerzut) continue; const w = (strona: 1 | -1, l: [CzescBrudu, number][]) => { for (const [czesc, sila] of l) this.brud.push({ kto: z.id, czesc, strona, sila }); };
      if (a.r === "wslizg") { const d = kl((a.v * a.v) / (2 * a.hamuje) / 3, 0.4, 1.2); w(a.noga === "r" ? 1 : -1, [["udo", 0.75 * d], ["biodro", 0.7 * d], ["lydka", 0.55 * d], ["lokiec", 0.3 * d]]); } /* ciało leży na biodrze nogi podgiętej; plama rośnie z drogą ślizgu */ else if (a.r === "parada") { const s = -z.c.h[0] * a.s >= 0 ? 1 as const : -1 as const; w(s, a.noga ? [["kolano", 0.3], ["lydka", 0.25]] : [["bark", 0.5], ["biodro", 0.55], ["lokiec", 0.45], ["bok", 0.35]]); }
      else if (a.plecy) { w(1, [["plecy", 0.6], ["posladek", 0.5]]); w(-1, [["plecy", 0.6], ["posladek", 0.5]]); } else if (a.koniec > 5) w(z.lewa ? -1 : 1, [["biodro", 0.6], ["bark", 0.45], ["bok", 0.4]]); else { w(1, [["klatka", 0.45], ["kolano", 0.5]]); w(-1, [["klatka", 0.35], ["kolano", 0.5]]); } }
    if (this.brud.length > 60) this.brud.splice(0, 30);
  }
  /** Po czym biegają (kontakt z podłożem: ślady, brud, smugi): parkiet, piasek, śnieg, mokra trawa, błoto niższych lig w deszczu, sucha trawa. */
  nawierzchnia(): "trawa" | "trawaMokra" | "bloto" | "snieg" | "piasek" | "parkiet" { const P = this.o.mala?.dysc, w = this.o.pogoda; return P === "futsal" ? "parkiet" : P === "plaza" ? "piasek" : w?.snieg ? "snieg" : w?.mokro ? ((this.o.m.poziom ?? 1) >= 6 ? "bloto" : "trawaMokra") : "trawa"; }
  /** zawodnik wybrany przez silnik — scena przenosi na niego znacznik */ get sterujacy(): string | null { return this.g.czl !== null ? this.g.ster?.id ?? null : null; }
  /** kto trzyma piłkę w dłoniach tak, że ma ją rysować scena przy kościach rąk */ get wDloniach(): string | null { if (this.przerwy.emo.niesie) return this.przerwy.emo.niesie; const g = this.g, z = g.trzyma; return z && (g.wzn?.typ === "aut" || (!!g.wzn?.klad && g.wzn.kto === z) || z.a?.r === "chwyt" || (z.a?.r === "parada" && !z.a.noga && z.a.rodzaj !== "krzyz") || (z.a?.r === "wstaje" && !!z.a.po) || (z.a?.r === "kop" && !!z.a.rekami && !z.a.zrobione && (z.a.rekami !== "wykop" || z.a.t < z.a.kontakt - PUSZCZA))) ? z.id : null; }
  wyskokGlowki(): number { return 0; }
  odlozPilke(x: number, z: number): void { this.przedStartem = nowaPilka(x, z); }
  /** Minuta zegara dobiegła końca (albo jest coś pilnego do zapisania) i scena może pobrać następną. */
  get gotowa(): boolean { this.zywy = Date.now(); if (this.trening) return false; const m = this.o.m, g = this.g; if (this.o.mala) { if (this.rzutMaly) return !!this.seriaWyn && (this.rzutMaly.ostatni !== null || this.t - this.seriaT > 1.7); /* seria: następny rzut po chwili na radość albo rozpacz */ if (g.zegar < this.minutaDo * 60 || (g.faza === "gol" && g.tFazy < 4)) return false; const q = g.scen, tak = !q || q.gole[0] + q.gole[1] <= 0 || this.t - Math.max(q.min, m.koniec || KONCE_OKRESOW[this.o.mala.dysc].includes(m.min) ? Math.max(...q.od) : 0) > (m.koniec || KONCE_OKRESOW[this.o.mala.dysc].includes(m.min) ? 150 : 26); /* przy kilku golach naraz czas liczy się od ostatniego */ /* okres i mecz kończą się po golach, które są w nich zapisane */ if (tak && m.koniec && !this.malaPo) { this.malaPo = true; if (this.nagrywaj) this.przerwy.koniecOkresu(true); } return tak; } /* gol z ligi jeszcze nie padł — minuta czeka na okazję */ if (m.karne) return !g.seria || (!!this.seriaWyn && (!this.seriaKoniec || !this.nagrywaj || this.przerwy.koniecOkresu(true))); if (this.pilne() || (this.chceKoniec && this.koniecGotowy)) return true; if (g.zegar < this.minutaDo * 60) return false; if (m.min !== this.minutaDo && !this.chceKoniec) return true; // ekran już policzył następną minutę i odbierze ją teraz (zamówienie i odbiór są w dwóch klatkach)
    const prog = [45, 90, 105, 120][m.polowa - 1] ?? 999, kon = prog + ((m.polowa < 3 ? m.dolicz?.[m.polowa - 1] : m.dolDog?.[m.polowa - 3]) ?? 0), o = g.wl; if (m.min < prog || m.min < kon - 1 || m.koniec) return true; // doliczony czas jest znany dopiero od 45. (90.) minuty
    if (((o && g.b.p[0] * g.dr[o.sd].kier > 26) || g.strzal || g.faza === "gol") && g.zegar < this.minutaDo * 60 + 40) return false; // sędzia nie kończy połowy w trakcie ataku
    if (!this.nagrywaj) return true; this.chceKoniec = true; return this.koniecGotowy; }
  /** scenka po ostatnim gwizdku połowy albo meczu już była (scena czeka na nią, zanim weźmie następną minutę) */ koniecGotowy = false; /** kto wygrał rzuty karne (gdy były) */ wygralSerie: Strona | null = null;
  pilne(): boolean { return this.pilneT >= 0 && !this.o.mala; }
  /** Klip zawodnika prowadzony przez silnik (kopnięcie, główka, parada, wślizg, przyjęcie, upadek) albo null — zwykła lokomocja. */
  akcjaObrazu(id: string): AkcjaObrazu | null { if (this.przerwy.emo.scena) { const e = this.przerwy.emo.zlecenie(id); if (e) return { poza: "stoi", zostalo: 0.15, ruch: e }; } const w = this.akcja0(id); if (w && this.wDloniach === id) w.wReku = true; if (w) { const z = this.g.po.get(id), q = z && (z.a || z.zongl || (this.g.trzyma === z && this.g.wzn?.kto === z)) && !this.przerwy.poza(id) ? zlecRuchu(this.g, z) : null; if (q && (!w.wReku || q.co === "bramkarz" || q.co === "rekami" || q.trzymaDo !== undefined)) w.ruch = q; } return w; }
  private akcja0(id: string): AkcjaObrazu | null {
    const pz = this.przerwy.poza(id); if (pz) return pz; const z = this.g.po.get(id), a = z?.a, w = this.g.wzn; if (z && !a && w?.typ === "aut" && w.kto === z && w.gotowy) return { poza: "aut", za: 0.42, zostalo: 0.2 }; /* trzyma piłkę nad głową, czeka */ if (z && !a && z.zongl && (z.niesie || z.zongl.przyj !== undefined)) return { poza: "zongl", zostalo: 0.2 }; /* bez klipu: ciało układa ruch/zongl.ts */ if (!z || !a) return null; const zostalo = Math.max(0.05, a.koniec - a.t);
    switch (a.r) {
      case "kop": { const za = a.kontakt - a.t, typ = a.plan?.typ ?? "podanie"; if (/^(strzal|technicznie|podcinka)$/.test(typ)) return { poza: "strzal", za, zostalo, noga: a.noga, typStrzalu: a.plan?.styl === "przewrotka" ? "przewrotka" : a.plan?.wolej ? "wolej" : typ === "strzal" && a.plan?.styl !== "wewn" ? "podbicie" : "wewnetrzna" }; if (typ === "aut") return { poza: "aut", za, zostalo }; if (typ === "wyrzut") return { poza: "bramkarzWyrzut", za, zostalo }; if (typ === "wykop") return { poza: z.br ? "bramkarzWykop" : "podanieDlugie", za, zostalo, noga: a.noga }; return { poza: typ === "podanie" || typ === "prostopadle" ? "podanie" : "podanieDlugie", za, zostalo, noga: a.noga }; }
      case "glowka": return { poza: "glowka", za: a.kontakt - a.t, zostalo };
      case "piastka": return { poza: "bramkarzPiastkowanie", za: a.kontakt - a.t, zostalo };
      case "parada": if (a.rodzaj === "krzyz") return { poza: "bramkarzGwiazda", t: Math.min(0.2 + a.t, 0.62), zostalo }; /* hala, plaża: przysiad z rozłożonymi rękami i nogami */ if (a.noga) return { poza: "bramkarzNoga", ...(a.tk ? { za: a.tk - a.t } : { t: a.t }), zostalo, kier: (a.s * (z.c.h[0] >= 0 ? -1 : 1)) as 1 | -1 }; return { poza: "rzut", ...(a.tk ? { za: a.tk - a.t } : { t: a.t }), zostalo, kier: (a.s * (z.c.h[0] >= 0 ? -1 : 1)) as 1 | -1, wysoka: a.y > 1.45, parada: a.przerzut ? "przerzut" : "bok" }; /* klip „L” leci w lewo zawodnika, a s = +1 to jego prawa strona, gdy patrzy ku +x */
      case "wslizg": return { poza: a.blok ? "slizgBlok" : a.pozny ? "slizgPozny" : "slizg", t: chwilaSlizgu(a.t, a.lezy, a.stop, a.koniec), zostalo, noga: a.noga }; case "upadek": if (a.plecy) { const od = a.koniec - 1.5; return { poza: "wstawaniePlecy", t: a.t < od ? 0.1 + 0.03 * Math.sin(a.t * 3) : 0.1 + ((a.t - od) * 2.5) / 1.5, zostalo }; } /* po przewrotce leży na plecach, potem wstaje */ if (a.koniec > 5 && a.t >= 0.6) { /* kontuzja: leży na plecach z nogami na murawie, po chwili siada i trzyma się za kolano (uraz głowy — leży do końca), po opatrzeniu wstaje */ const lez = 0.1 + 0.05 * Math.sin(a.t * 1.7), u = this.przerwy.badaGlowe ? 0 : kl((a.t - 2.7) / 1.3, 0, 1), sg = u * u * (3 - 2 * u); return { poza: "wstawaniePlecy", t: Math.max(lez + (0.8 + 0.03 * Math.sin(a.t * 1.3) - lez) * sg, 2.65 - (a.koniec - a.t)), zostalo }; } if (a.koniec > 5) return { poza: z.lewa ? "wslizgBokP" : "wslizgBokL", t: 0.12 + a.t, zostalo }; /* pada na bok, stamtąd przewraca się na plecy */ const od = Math.max(0.6, a.koniec - 1.8); return a.t < 0.6 ? { poza: "lezy", t: a.t, zostalo } : { poza: "wstawanieBrzuch", t: a.t < od ? 0.08 : 0.08 + ((a.t - od) * 2.34) / (a.koniec - od), zostalo }; /* klip upadku kończy się z nogami w górze — uderzenie o murawę i leżenie bierze początek wstawania */ case "chwyt": return { poza: a.niski ? "bramkarzChwytNiski" : "bramkarzChwytKlatka", za: a.wysoki ? Math.min(0, 0.45 - a.t) : -a.t, zostalo, ...(a.wysoki ? { wysoka: true } : {}) };
      case "przyjecie": return { poza: a.czym === "udo" ? "przyjecieUdo" : a.czym === "glowa" ? "przyjecieGlowa" : "przyjecieKlatka", za: -a.t, zostalo }; case "wstaje": { if (a.po && this.g.trzyma === z) return { poza: "rzut", t: 1, zostalo, parada: "bok" }; /* wstaje z piłką w rękach */ const lez = a.koniec - 1.3; return { poza: "wstawanieBrzuch", t: a.koniec < 1.2 ? 0.45 + (a.t * 1.725) / a.koniec : a.t < lez ? 0.12 : 0.12 + ((a.t - lez) * 2.1) / 1.3, zostalo }; } case "zwod": return { poza: "zwod", zostalo, kier: -a.s as 1 | -1 }; case "odbior": return { poza: "podanie", za: a.kontakt - a.t, zostalo, noga: this.g.nogaDoPilki(z) };
    }
  }

  /** Dane do obrazu ciała: krok, przyspieszenie, przewidywany i ostatni kontakt stopy z piłką. */
  obrazCiala(id: string): ObrazCiala | null {
    const g = this.g, z = g.po.get(id); if (!z) return null; const c = z.c, b = g.b, v = Math.hypot(c.v[0], c.v[1]), a = z.a; let s = this.stopy.get(id); if (!s) this.stopy.set(id, (s = { przed: null, po: null }));
    let za = -1, n: Kontakt["n"] = null, kx = 0, kz = 0, odst = 0.26, y = 0.12, doK = 0;
    if (a?.r === "kop") { if (!a.zrobione && a.plan && a.plan.typ !== "aut" && a.plan.typ !== "wyrzut") { za = a.kontakt - a.t; n = a.noga; kx = a.plan.cel[0] - b.p[0]; kz = a.plan.cel[2] - b.p[2]; y = a.mocne ? 0.15 : 0.12; } }
    else if (a?.r === "odbior") { if (!a.zrobione) { za = a.kontakt - a.t; n = g.nogaDoPilki(z); } }
    else if (g.wl === z && g.faza === "gra") { za = v > 0.9 ? Math.max(0, (z.fD * dlKroku(v, z.wzrost)) / v) : Math.max(0, z.dotk); doK = Math.max(0, z.fD); odst = 0.3; if (z.tD === 0 && (!s.przed || s.przed.t - this.t > 0.09)) { s.po = { n: g.nogaDoPilki(z), t: this.t, ...this.kostka(b.p[0] - c.p[0], b.p[2] - c.p[1], 0, 0, odst), y }; s.przed = null; } } // dotknięcie poza rytmem (zwrot): noga bliżej piłki
    else if (!a && !g.wl && !g.trzyma && g.faza === "gra" && b.p[1] < 0.65 && z.cd <= 0 && z.stun <= 0 && !z.br && (z === g.adresat || z.prz.t < 0.4)) { const q = g.spotkanie(z), w = Math.hypot(b.v[0] - c.v[0], b.v[2] - c.v[1]); if (q.d < 0.95 && q.t < 0.4) { za = Math.max(0, q.t - Math.sqrt(Math.max(0, 0.25 - q.d * q.d)) / Math.max(2, w)); n = g.nogaDoPilki(z); y = Math.max(0.12, b.p[1]); } }
    if (s.przed && (this.t >= s.przed.t - 0.001 || (s.przed.t - this.t < 0.09 && (za < 0 || za > 0.12)))) { s.po = { ...s.przed, t: Math.min(s.przed.t, this.t) }; s.przed = null; } // kontakt był — stopa wraca do biegu
    if (za >= 0 && za < 0.26) { const k = { t: this.t + za, ...this.kostka(b.p[0] - c.p[0] + (b.v[0] - c.v[0]) * za, b.p[2] - c.p[1] + (b.v[2] - c.v[1]) * za, kx, kz, odst), y }; if (s.przed) Object.assign(s.przed, k); else s.przed = { n, ...k }; } else s.przed = null;
    if (s.po && this.t - s.po.t > 0.3) s.po = null;
    const us = this.przerwy.podanie(id);
    const emo = this.przerwy.emo.scena ? this.przerwy.emo.wDrodze(id) : !a && g.trzyma === z && g.wzn?.typ !== "aut" ? this.zPilka(z) : null; let kto = this.twarze.get(id); if (!kto) this.twarze.set(id, (kto = { id, rola: z.br ? "bramkarz" : "zawodnik", sd: z.sd }));
    const naPilce = !a && !us && !emo ? this.podeszwa(z, v) : null;
    return { ...(emo ? { emo } : {}), kto, faza: z.fk, doKontaktu: doK, kontakty: naPilce ? [] : [s.przed, s.po].filter((k): k is Kontakt => !!k), a: z.poza ? [0, 0] : z.ruch?.a ?? [0, 0], h: c.h, v, akcja: !!a && a.r !== "zwod", wRekach: (!a && g.trzyma === z && g.wzn?.typ !== "aut") || this.przerwy.emo.niesie === id, nrC: z.nrC ?? 0, t: this.t, zmecz: kl((c.zmecz - 0.4) / 0.35, 0, 1), gest: this.gesty.size ? this.gest(id) : undefined, gestT: this.gestT(id), rece: us?.lewa ? { ...(this.przerwy.dlonie(id) ?? {}), l: us.lewa } : this.przerwy.dlonie(id), uscisk: us?.d, trzyma: a?.r === "upadek" && a.koniec > 5 ? undefined /* ręce na bolącym miejscu układa ruch/upadki.ts */ : this.przerwy.krew.trzyma(id), patrzy: us ? us.patrzy : this.przerwy.spuszczone ? [c.p[0] + c.h[0] * 0.8, 0.35, c.p[1] + c.h[1] * 0.8] : g.aktorzy.size && g.aktorzy.get(id)?.patrz ? [g.aktorzy.get(id)!.patrz![0], 1.6, g.aktorzy.get(id)!.patrz![1]] : undefined, /* w scence patrzy na rozmówcę, trybunę, kamerę — nie na piłkę */ ...(g.faza === "gol" && !a ? this.przerwy.straconyGol(z) : null), ...(z.br ? { czujny: g.faza === "gra" && g.posiada !== z.sd && Math.hypot(b.p[0] - c.p[0], b.p[2] - c.p[1]) < 32, ...(!a && g.trzyma !== z && !z.poza && !us ? { chod: this.gotowosc(z) } : {}) } : !a && g.wl !== z && g.trzyma !== z && !us && v < 3.2 && !(za >= 0 && za < 0.5) ? { chod: this.gotowosc(z) } : {}), ...(naPilce ? { chod: naPilce } : {}), ...(!a && v < 0.45 && !us && g.wl !== z && g.trzyma !== z && !z.poza ? { stoi: this.stoi(z) } : {}), ...(emo && !a ? { chod: this.gotowosc(z), czujny: z.br ? false : undefined } : {}) };
  }
  private podN = new Map<string, { tak: boolean; b: 1 | -1; nr: number }>();
  /** Kto ma piłkę i stoi albo ledwo idzie, trzyma ją pod podeszwą: w hali tak się gra w wolnym ruchu, na trawie i piasku mniej więcej co drugi postój. Zwraca kroki z nogą na piłce albo null. */
  private podeszwa(z: Zaw, v: number): OChodu | null {
    const g = this.g, b = g.b, c = z.c, hala = this.o.mala?.dysc === "futsal", dx = b.p[0] - c.p[0], dz = b.p[2] - c.p[1], rd = Math.hypot(dx, dz), bok = dx * c.h[1] - dz * c.h[0], prz = dx * c.h[0] + dz * c.h[1]; let q = this.podN.get(z.id); const byl = !!q?.tak, moze = g.wl === z && !z.br && !z.poza && !z.niesie && g.faza === "gra" && b.p[1] < 0.17 && rd < (byl ? 0.62 : 0.52) && prz > (byl ? -0.05 : 0.05) && v < (hala ? (byl ? 1.9 : (z.wolno ?? -1) > g.t + 0.25 || g.steruje(z) ? 1.6 : 0.8) : byl ? 0.7 : 0.35);
    if (!moze) { if (q) { q.tak = false; if (v > 1) q.nr = -1; } return null; } if (!q) this.podN.set(z.id, (q = { tak: false, b: 1, nr: -1 })); if (!q.tak) { if (!hala) { if (q.nr < 0 && new Los(`${z.id}|pod|${g.nrDotk}`).n() > 0.55) q.nr = g.nrDotk; if (q.nr === g.nrDotk) { /* tym razem piłka leży przed stopą, a on stoi lekko ugięty */ const o = this.gotowosc(z); o.gotow = 0.14; return o; } } q.tak = true; q.b = bok > 0.11 ? 1 : bok < -0.11 ? -1 : z.lewa ? 1 : -1; }
    const o = this.gotowosc(z); o.gotow = 0; o.pod = { b: q.b }; return o;
  }
  private zPilka3 = new Map<string, WDrodze>();
  /** Bramkarz z piłką w rękach chodzi krokami na żywo: trzyma ją przy klatce albo niżej i szuka kolegów wzrokiem; co kilka sekund inaczej. */
  private zPilka(z: Zaw): WDrodze {
    const nr = `${z.id}|pilka|${Math.floor(this.g.t / 3.5)}`; let q = this.zPilka3.get(z.id); if (q?.nr !== nr) { const l = new Los(nr), y = l.od(-0.4, -0.2), r = { id: "pilka", kotw: "barki" as const, p: [0.12, y, l.od(0.24, 0.32)] as [number, number, number], lok: [0.75, -0.75, -0.35] as [number, number, number], doj: 0.35 }; q = { nr, T: 4.5, p: q?.p ?? {}, odc: { od: 0, do: 4.5, nogi: { r: "stoi" }, postawa: "idzie", l: r, pr: { ...r, lok: [...r.lok] }, patrz: l.szansa(0.7) ? "kolega" : "srodek", mina: "", pochyl: 0, skret: 0, ruch: "zPilka" } }; this.zPilka3.set(z.id, q); }
    const k = this.stoi(z).patrz("kolega"); q.p.kolega = k ? [k[0], k[1], k[2]] : [0, 1.5, 0]; q.p.srodek = [0, 1.2, 0]; q.p.pilka = [this.g.b.p[0], this.g.b.p[1], this.g.b.p[2]]; return q;
  }
  private chody = new Map<string, OChodu>(); private twarze = new Map<string, NonNullable<ObrazCiala["kto"]>>();
  /** Kto nic nie robi z piłką, chodzi krokami na żywo; bramkarz (ruch/chod.ts): jak bardzo jest gotowy (0 — idzie zwyczajnie, 1 — ugięty, na palcach, ręce przed sobą) i czy właśnie odbija się na obie nogi, bo rywal zaraz uderzy. */
  private gotowosc(z: Zaw): OChodu {
    let q = this.chody.get(z.id); if (!q) this.chody.set(z.id, (q = { gotow: 0, skok: 0, piasek: this.o.mala?.dysc === "plaza", sk: 1, zmecz: 0 })); const k = z.kuleje; q.pod = undefined; q.skan = this.g.faza === "gra" && !z.br ? (z.linia === 3 ? 0.32 : 0.48) * (this.g.posiada === z.sd ? 1 : 0.7) : undefined; q.kuleje = k && this.t >= k.od && this.t < k.do ? [k.b, k.moc * Math.min(1, (k.do - this.t) / 8)] : undefined; return z.br ? gotowoscBramkarza(this.g, z, q) : krokiPola(this.g, z, q);
  }
  private stojacy = new Map<string, { los: string; syt: Sytuacja & { widzi: string[] }; patrz(n: string): readonly [number, number, number] | null }>();
  /** Zawodnik stoi i nic nie robi: w jakiej jest sytuacji i na co może patrzeć (układ boiska). Ruch układa z tego obraz (ruch/czekanie.ts). */
  private stoi(z: Zaw) {
    const g = this.g, P = this.o.pogoda, mala = this.o.mala?.dysc; let q = this.stojacy.get(z.id); if (!q) { const blisko = (sd: number): Zaw | null => { let w: Zaw | null = null, d = 1e9; for (const o of g.zaw) if (o !== z && o.sd === sd && !o.poza && !o.br) { const e = Math.hypot(o.c.p[0] - z.c.p[0], o.c.p[1] - z.c.p[1]); if (e < d) { d = e; w = o; } } return w; };
      q = { los: `${this.o.ziarno}|${z.id}`, syt: { rola: z.br ? "bramkarz" : "zawodnik", zmecz: 0, zimno: P?.snieg ? 0.8 : 0, goraco: mala === "plaza" ? 0.6 : 0, deszcz: P?.mokro && !mala ? 0.7 : 0, napiecie: 0.3, nastroj: 0, podloze: mala === "futsal" ? "parkiet" : mala === "plaza" ? "piasek" : "trawa", widzi: ["pilka", "kolega", "rywal", "trybuny", "tablica", "lawka"] },
        patrz: (n) => { const c = z.c, o = n === "kolega" ? blisko(z.sd) : n === "rywal" ? blisko(1 - z.sd) : null; if (o) return [o.c.p[0], 1.5, o.c.p[1]]; const sz = mala ? 11 : 36; return n === "trybuny" ? [c.p[0] + c.h[0] * 12, mala ? 4 : 9, c.h[1] >= 0 ? sz + 12 : -sz - 12] : n === "tablica" ? [c.h[0] >= 0 ? (mala ? 24 : 62) : mala ? -24 : -62, mala ? 5 : 14, 0] : n === "lawka" ? [z.sd ? 8 : -8, 1.2, -sz - 3] : null; } }; this.stojacy.set(z.id, q); }
    const r = g.dr[z.sd].gole - g.dr[1 - z.sd].gole, u = Math.min(1, this.o.m.min / (mala === "plaza" ? 36 : mala === "futsal" ? 40 : 90)), S = q.syt; S.zmecz = kl((z.c.zmecz - 0.4) / 0.35, 0, 1); S.nastroj = kl(r * 0.45, -1, 1) * (0.5 + 0.5 * u); S.napiecie = kl(0.25 + (Math.abs(r) < 2 ? 0.75 * u * u : 0), 0, 1); S.przerwa = g.faza === "stop" && !!g.nast && g.nast.czas - g.tFazy > 4.2; Object.assign(sytuacjaMeczu, { zimno: S.zimno, goraco: S.goraco, deszcz: S.deszcz, podloze: S.podloze, napiecie: S.napiecie, roznica: z.sd ? -r : r, czesc: u, los: String(this.o.ziarno) }); return q;
  }
  /** zapis ruchu do powtórek (tylko, gdy jest scena) */ nagrywaj = false; private zapis3d = new ZapisRuchu();
  ruchZapisany(id: string, t: number, kat: number, v: number) { return this.zapis3d.odczyt(t, id, kat, v); }
  /** Obrót piłki dla sceny: rotacja z rdzenia i czy jest w dłoniach; `t` — chwila z powtórki (bez niej: teraz). */
  obrotPilki(t?: number): { w: readonly number[]; trzymana: boolean } | null { return t === undefined ? { w: this.g.b.w, trzymana: !!this.g.trzyma } : this.zapis3d.pilka(t); }
  /** klipy goli i groźnych akcji (powtórka na żądanie, skrót) */ private zapisP: ZapisPozycji | null = null; private doKlipu: { id: number; typ: Klip["typ"]; kto: string; sd: Strona; x: number; z: number; tZd: number; po: number; zlec: ZleceniePowtorki | null; waga: number }[] = [];
  private klipuj(typ: Klip["typ"], kto: string, sd: Strona, x: number, z: number, po: number, zlec: ZleceniePowtorki | null, waga: number) { if (!this.nagrywaj) return; const id = nowyNumer(), p = this.tor[this.tor.length - 1] as (PunktAkcji & { klip?: number }) | undefined; if (p) p.klip = id; this.doKlipu.push({ id, typ, kto, sd, x, z, tZd: this.t, po, zlec, waga }); }
  private zapiszKlipy() { for (const q of this.doKlipu) { if (this.t < q.tZd + q.po) continue; q.po = -1; const [a, b] = oknoKlipu(q.tZd, this.t - q.tZd), w = this.zapisP?.wytnij(a, b - 0.02, this.zapis3d); if (!w) continue; const { t0, ...k } = w; dodajKlip(this.o.m, { ...k, id: q.id, typ: q.typ, f: this.f as 1 | -1, kto: q.kto, sd: q.sd, tZd: q.tZd - t0, x: q.x, z: q.z, id3d: this.cieszy?.id3d ?? 0, zlec: q.zlec && { ...q.zlec, t: q.zlec.t - t0, tS: (q.zlec.tS ?? q.zlec.t) - t0 }, ostStrzal: this.ostStrzal ? { ...this.ostStrzal, t: this.ostStrzal.t - t0 } : null, waga: q.waga }); } if (this.doKlipu.some((q) => q.po < 0)) this.doKlipu = this.doKlipu.filter((q) => q.po >= 0); }
  /** scena: czy ta osoba ma już postać na boisku */ maPostac?: (id: string) => boolean;
  /** po golu z cieszynką zapis ruchu do powtórek czeka do wznowienia (silnik/rytmGola) */ get nagranieStoi(): boolean { const k = this.przerwy.cieszynkaDo; return k > this.tGola && this.t > this.tGola + ZAPIS_PO_GOLU && this.t < k + POD_PLANSZA; } private tGola = 1e9;
  private zapisS = new ZapisSedziow(); /** sędzia z chwili `t` (powtórka: bieg jak w grze, ujęcie z jego kamery) */ sedziaZapisany(id: string, t: number) { return this.zapisS.odczyt(id, t); }
  // ——— stałe fragmenty: ujęcie trzymane do kopnięcia, celownik, strona bramkarza ———
  private sfg: "karny" | "wolny" | "rozny" | null = null; private sfgDo = -1;
  ujecieSfg(): "karny" | "wolny" | "rozny" | null { const g = this.g, w = g.wzn; if (g.faza === "wznowienie" && w) { this.sfg = w.typ === "karny" || w.typ === "rozny" ? w.typ : w.typ === "wolny" && w.dg <= 35 ? "wolny" : null; this.sfgDo = this.t + (this.sfg === "rozny" ? 0.35 : 1.5); } return this.sfg && this.t < this.sfgDo && (g.faza === "wznowienie" || g.faza === "gra") ? this.sfg : null; }
  /** Gdzie w bramce celuje gracz (układ boiska) albo null. */
  celStrzalu(): [number, number, number] | null { const g = this.g, w = g.wzn; if (g.faza !== "wznowienie" || !w || g.czl !== w.sd || g.ster !== w.kto || w.rozb || !(w.typ === "karny" || (w.typ === "wolny" && w.dg <= 35))) return null; const z = w.cel?.[1] ?? 0; return [HX * g.dr[w.sd].kier, 0.9, Math.abs(z) > 0.18 ? Math.sign(z) * lin(g.mala ? BZ * 0.3 : 1.4, g.mala ? BZ * 0.88 : BZ - 0.42, kl((Math.abs(z) - 0.18) / 0.62, 0, 1)) : 0]; }
  /** Karny rywala: 0 — gracz jeszcze nie wybrał strony, ±1 — wybrał, null — to nie ta chwila. */
  wyborBramkarza(): -1 | 0 | 1 | null { const g = this.g, w = g.wzn; return g.faza === "wznowienie" && w?.typ === "karny" && g.czl !== null && w.sd !== g.czl && !g.tylko ? g.wyborBr : null; }
  /** z której strony piłki rozbiega się strzelec: kamera karnego staje po tej samej, więc widać i jego, i całą bramkę */ bokKarnego(): 1 | -1 { return this.g.wzn?.kto.lewa ? 1 : -1; }
  kierKarnego(): number { return this.g.wzn ? this.g.dr[this.g.wzn.sd].kier : 1; }

  // ——— krótkie powtórki: silnik wybiera, co warto pokazać, a scena puszcza to tuż przed wznowieniem gry (gra wtedy stoi) ———
  /** ostatni strzał (licznik prędkości w powtórce) */ ostStrzal: { t: number; kto: string; sd: Strona; xg: number; kmh: number; dg: number } | null = null; private zlec: ZleceniePowtorki | null = null; private ostPowt = -99; private czekaNaScene = 0;
  /** `przerwa` — ile najmniej ma trwać przerwa przed powtórką [s]: reakcja na boisku i zbliżenie */
  private zlecPowtorke(z: ZleceniePowtorki, wazna = false, odstep = 28) { if (this.nagrywaj && (wazna || (!this.zlec && this.t - this.ostPowt > odstep))) this.zlec = z; }
  private przerwaDoPowtorki(s: number) { const n = this.g.nast; if (this.zlec && n) n.czas = Math.max(n.czas, s); }
  wezPowtorke(): ZleceniePowtorki | null { const g = this.g, z = this.zlec; if (!z) return null; if (this.t - z.t > 6 || g.faza === "gol") { this.zlec = null; return null; } const trzyma = z.r === "obrona" && g.faza === "gra" && g.trzyma?.id === z.kto && !g.trzyma.a && g.trzyma.trzymaOd > 0.9; /* bramkarz złapał i trzyma piłkę */ if (!trzyma && (g.faza !== "stop" || !g.nast || g.tFazy < g.nast.czas - 0.1)) return null; this.zlec = null; this.ostPowt = this.t; return z; }
  /** gesty samą górą ciała: ręce na głowie po zmarnowanej okazji i stracie gola */ private gesty = new Map<string, { co: string; od: number; do: number }>();
  /** Przepychanie w polu karnym przed rożnym i wolnym oraz bark w bark w biegu do piłki — gest rąk i tułowia. */
  private kontaktyCial() {
    if (this.g.faza === "gra" && this.g.wl) for (const z of this.g.dr[this.g.wl.sd].z) if (z.bieg && !z.poza && !z.a && z !== this.g.wl && !this.gesty.has(z.id) && this.t - (this.wolal.get(z.id) ?? -9) > 7 && hash(z.id + Math.floor(this.t)) % 5 === 0) { this.wolal.set(z.id, this.t); this.ustawGest(z.id, "wolaPilke", this.t, this.t + 0.95); } // wychodzi na wolne pole i pokazuje ręką, że chce piłkę
    const g = this.g, t = this.t, w = g.faza === "wznowienie" && (g.wzn?.typ === "rozny" || (g.wzn?.typ === "wolny" && g.wzn.dg < 38)); if (!w && g.faza !== "gra") return; const los = (a: Zaw, b: Zaw) => (hash(a.id + b.id + Math.floor(t * 1.1)) % 100) / 100;
    for (const a of g.dr[0].z) { if (a.poza || a.br || a.a) continue; for (const b of g.dr[1].z) { if (b.poza || b.br || b.a) continue; const dx = b.c.p[0] - a.c.p[0], dz = b.c.p[1] - a.c.p[1], d = Math.hypot(dx, dz); if (d > (w ? 1.35 : 0.8)) continue;
      if (w) { if (Math.abs(a.c.p[0]) > HX - 18 && los(a, b) < 0.55) for (const q of [a, b]) if (!this.gesty.has(q.id)) this.ustawGest(q.id, "przepychanie", t, t + 0.8 + los(b, a) * 0.6); continue; }
      const va = Math.hypot(...a.c.v), vb = Math.hypot(...b.c.v); if (va < 3.2 || vb < 3.2 || (a.c.v[0] * b.c.v[0] + a.c.v[1] * b.c.v[1]) / (va * vb) < 0.75 || (g.wl !== a && g.wl !== b && g.adresat !== a && g.adresat !== b && Math.min(g.odl(a, g.b.p[0], g.b.p[2]), g.odl(b, g.b.p[0], g.b.p[2])) > 2.5)) continue;
      for (const [q, x, z] of [[a, dx, dz], [b, -dx, -dz]] as const) if (!this.gesty.has(q.id)) this.ustawGest(q.id, x * q.c.h[1] - z * q.c.h[0] > 0 ? "barkWBarkL" : "barkWBarkP", t, t + 0.55); } }
  }
  private wolal = new Map<string, number>();
  maGest(id: string) { return this.gest(id) !== undefined; }
  /** Seria karnych: część drużyny w rzędzie klaszcze po golu, reszta zostaje objęta. */
  private brawaWRzedzie(sd: Strona, bez: string) { this.g.dr[sd].z.forEach((q, i) => { if (!q.poza && !q.br && q.id !== bez && (hash(q.id + this.t.toFixed(1)) + i) % 5 < 3) this.ustawGest(q.id, "klaszcze", this.t + 0.15 + (i % 4) * 0.12, this.t + 1.5 + (i % 3) * 0.3); }); }
  /** jak długo ma trwać gest tej osoby [s] */ private gestT(id: string): number | undefined { const q = this.gesty.get(id); return q ? q.do - q.od : undefined; }
  private gest(id: string): string | undefined { const q = this.gesty.get(id); if (!q || this.t < q.od) return undefined; if (this.t > q.do) { this.gesty.delete(id); return undefined; } return q.co; }
  private stopy = new Map<string, { przed: Kontakt | null; po: Kontakt | null }>();
  /** Gdzie jest kostka, gdy stopa dotyka piłki w (x, z) i pcha ją w stronę (kx, kz) — bez kierunku: od ciała. */
  private kostka(x: number, z: number, kx: number, kz: number, odst: number) { if (!kx && !kz) { kx = x; kz = z; } const n = Math.hypot(kx, kz) || 1, d = Math.min(odst, 0.12 + Math.hypot(x, z) * 0.5); return { x: x - (kx / n) * d, z: z - (kz / n) * d, ux: kx / n, uz: kz / n }; }

  // ——— sterowanie ———
  zmienSterowanego() { this.pol.push({ b: "zmiana", sila: 1 }); }
  akcjaGracza(a: string, sila = 1) { if (PRZYCISKI[a]) this.pol.push({ b: PRZYCISKI[a], sila }); else if (a === "pressing" || a === "odbior") this.odbiorDo = this.t + 0.8 + 1.2 * sila; }

  /** Gałka w układzie boiska; przy karnym i wolnym z bliska kamera stoi za strzelcem, więc gałka działa względem ekranu. */
  private galka(): { x: number; z: number } { const w = this.g.wzn, za = this.ujecieSfg() && w && w.typ !== "rozny" && this.t < this.sfgDo ? this.g.dr[w.sd].kier * this.f : 0; return { x: za ? -this.joy[1] * za : this.joy[0], z: za ? this.joy[0] * za : this.joy[1] }; }
  /** Dokąd poleci piłka, gdy gracz puści przycisk teraz (akcja i siła 0..1 jak w akcjaGracza): `id` adresata albo sam punkt na boisku (układ sceny, metry). Tylko odczyt — bez losu i bez wpływu na grę. null: to zagranie nie jest teraz możliwe. */
  celZagrania(a: string, sila: number): { id: string | null; x: number; z: number; typ: string } | null {
    const g = this.g, z = g.ster, b = PRZYCISKI[a]; if (!z || g.czl === null || (g.wl !== z && g.trzyma !== z && g.wzn?.kto !== z) || !b || !/strzal|podanie|prostopadle|gora/.test(b)) return null;
    const p = this.o.mala ? (g as unknown as { planGracza: (...a: unknown[]) => Plan | null }).planGracza(z, { b, sila }, this.galka()) : planZagrania(g as Gra, z, { b, sila }, this.galka()); return p ? { id: p.odbiorca ?? null, x: p.cel[0] * this.f, z: p.cel[2] * this.f, typ: p.typ } : null; }

  krok(dt: number) {
    const g = this.g; if (this.zlec && this.nagrywaj && g.faza === "stop" && g.nast && g.tFazy >= g.nast.czas - 0.06 && this.t - this.zlec.t <= 6) { if ((this.czekaNaScene += dt) < 0.5) return; this.zlec = null; } this.czekaNaScene = 0; // chwila na odebranie powtórki przez scenę
    this.t += dt; this.zywy = Date.now(); if (this.przedStartem && g.t > dt * 2) this.przedStartem = null;
    if (this.sterowany !== this.ostSter) { this.ostSter = this.sterowany; const z = this.sterowany ? g.po.get(this.sterowany) : undefined; g.czl = z ? z.sd : null; g.tylko = !!z && !!this.o.zablokowany; if (z) g.ster = z; }
    const we = { ...this.galka(), sprint: this.sprint || Math.hypot(this.joy[0], this.joy[1]) >= PROG_SPRINTU, odbior: this.t < this.odbiorDo, polecenia: this.pol }; if (this.pol.length) this.pol = [];
    if (this.o.m.koniec && (!this.o.mala || this.malaPo) && !this.o.m.karne && !this.koniecGotowy && g.faza !== "koniec" && g.faza !== "gol") { g.faza = "koniec"; g.tFazy = 0; g.wzn = g.nast = null; g.wl = g.trzyma = g.adresat = null; for (const z of g.zaw) { z.a = null; z.bieg = null; } } // ostatni gwizdek: nikt już nie wznawia gry
    g.krok(dt, we); if (g.faza === "gol" && g.tFazy > (this.przerwy.cieszynkaDo > this.t - POD_PLANSZA_USTAW ? 99 : 5.4)) { const c = this.przerwy.cieszynkaDo > this.t - g.tFazy; g.rozpocznij((1 - g.golSd) as Strona); if (c) { this.przerwy.poCieszynce(); g.nast!.czas = Math.max(g.nast!.czas, 1.6); } } // po radości: ustawienie do wznowienia powstaje pod planszą, po powtórkach widać je od razu
    if (g.ster && g.czl !== null && !g.tylko) this.ostSter = this.sterowany;
    if (this.trening) { for (const e of g.zd) { this.trening.zdarzenie(e); if (e.r !== "gol") this.zdarzenie(e); } g.zd.length = 0; this.trening.krok(); this.zapis.length = this.tor.length = 0; this.zlec = null; this.pilneT = -1; } else for (const e of g.zd) this.zdarzenie(e); g.zd.length = 0;
    if (this.pilneT >= 0 && this.t - this.pilneT > 3) { this.pilneT = -1; this.zdarzenia.push(...this.czekaja.splice(0)); } // nikt nie odebrał zapisu — nie wstrzymuj obrazu
    const pisz = this.nagrywaj && !this.nagranieStoi; if (pisz) this.zapis3d.zapiszPilke(this.t, g.b.w, !!g.trzyma);
    if (pisz) for (const z of g.zaw) if (!z.poza || this.ciala.has(z.id)) this.zapis3d.zapisz(this.t, z.id, this.akcjaObrazu(z.id), this.obrazCiala(z.id)!);
    if (this.nagrywaj) { (this.zapisP ??= new ZapisPozycji()).zapisz(this.t, g, this.sedziowie); if (this.doKlipu.length) this.zapiszKlipy(); }
    if (this.o.aiSedziow && (this.sedT -= dt) <= 0) { this.sedT = 0.1; this.tickSedziow(); }
    for (const [id, c] of this.sedziowie) { krokCiala(c, dt); const p = this.intencjeSedziow.get(id)?.ruch.patrz; if (p) { const x = p[0] - c.p[0], z = p[1] - c.p[1], n = Math.hypot(x, z); if (n > 0.5) obrocKu(c, x / n, z / n, Math.min(1, 6 * dt)); } if (this.nagrywaj && !this.nagranieStoi) this.zapisS.zapisz(this.t, id, c); }
    if (this.nagrywaj) this.krokStrojow();
    if (this.nagrywaj) { const m = this.o.m, r = this.przewagaGoli(); chwilaMeczu.t = this.t; chwilaMeczu.zd = this.zdarzenia; chwilaMeczu.koniec = !m.koniec ? -1 : this.wygralSerie !== null && this.wygralSerie !== undefined ? this.wygralSerie : r > 0 ? 0 : r < 0 ? 1 : 2; } /* twarze (emocje/twarze.ts) */
    if (this.nagrywaj && g.n % 12 === 0) this.kontaktyCial(); if (this.nagrywaj && g.n % 15 === 7) this.dyryguje.krok(this, HX / 52.5); if (this.nagrywaj && !this.o.trening) this.bidony.krok(this, this.o.mala?.dysc === "plaza"); if (this.nagrywaj && g.zastawia?.z && g.wzn?.typ === "aut") { const q = g.zastawia.z; if (!this.gesty.has(q.id) && Math.hypot(q.c.p[0] - g.wzn.x, q.c.p[1] - g.wzn.z) < 3.2) this.ustawGest(q.id, "przeszkadzaAut", this.t, this.t + 1.5); } if (this.nagrywaj && this.o.aiSedziow && !this.o.mala) this.przyMurze.krok(this, sprayWRozgrywkach(this.o.m)); this.przerwy.krok(dt); if (this.nagrywaj && this.ludzie.zywi) this.ludzie.krok(dt); if (this.chceKoniec && !this.koniecGotowy) { const m = this.o.m, kon = (m.polowa === 2 || m.polowa === 4) && !(m.puchar && !m.puchar.remis && this.przewagaGoli() === 0); if (this.przerwy.koniecOkresu(kon)) this.koniecGotowy = true; }
  }

  // ——— zdarzenia silnika → scena i zapis meczu ———
  private pokaz(z: Omit<Zdarzenie3D, "t">) { this.zdarzenia.push({ t: this.t, ...z }); }
  private punkt(x: number, z: number, kto?: string, zdarzenie?: PunktAkcji["zdarzenie"], h?: number) { this.tor.push({ x: procX(x), y: procY(z), ...(kto ? { nosnik: kto } : {}), ...(zdarzenie ? { zdarzenie } : {}), ...(h ? { hk: h } : {}) }); if (this.tor.length > 80) this.tor.shift(); }
  private zdarzenie(e: Zdarzenie) {
    this.ludzie.zdarzenie(e);
    const g = this.g, b = g.b.p, k = "kto" in e ? e.kto : undefined, id = k?.id, sd = k?.sd, x = k ? k.c.p[0] : b[0], z = k ? k.c.p[1] : b[2];
    if (this.nagrywaj) this.reakcje.zdarzenie(this, e, this.o.mala?.dysc === "futsal");
    switch (e.r) {
      case "kop": this.punkt(b[0], b[2], id); return this.pokaz({ typ: "podanie", kto: id, sd, kmh: e.v, x: b[0], z: b[2], dl: e.dl });
      case "strzal": this.strzal = { r: "strzal", sd: sd!, kto: id, x: b[0], z: b[2], dg: e.dg, glowa: e.glowa, xg: e.xg }; this.zapis.push(this.strzal); this.punkt(b[0], b[2], id, "strzal"); this.ostStrzal = { t: this.t, kto: id!, sd: sd!, xg: e.xg, kmh: e.v, dg: e.dg }; return this.pokaz({ typ: "strzal", kto: id, sd, kmh: e.v, x: b[0], z: b[2] });
      case "przyjecie": this.punkt(b[0], b[2], id); return this.pokaz({ typ: e.przejecie ? "odbior" : "przyjecie", kto: id, sd, x: b[0], z: b[2] });
      case "odbior": this.zapis.push({ r: "odbior", sd: sd!, kto: id, x, z }); return this.pokaz({ typ: "odbior", kto: id, sd, x: b[0], z: b[2] });
      case "wslizg": case "zwod": return this.pokaz({ typ: e.r, kto: id, sd, x, z }); case "wola": this.wolaPilke.set(id!, this.t); return;
      case "blok": if (e.strzal && this.o.mala) this.licznik.bloki[(1 - sd!) as Strona]++; return this.pokaz({ typ: e.strzal ? "mur" : "przyjecie", kto: id, sd, x: b[0], z: b[2] });
      case "obrona": if (this.strzal) this.strzal.celny = true; this.zapis.push({ r: "obrona", sd: sd!, kto: id, x: b[0], z: b[2], celny: e.chwyt }); this.punkt(b[0], b[2], id, "obrona", b[1]); this.strzal = null; { const s = this.ostStrzal; this.klipuj("obrona", id!, sd!, b[0], b[2], 1.4, s && this.t - s.t < 2.5 ? { r: "obrona", t: this.t, tS: s.t, kto: id!, x: b[0], z: b[2], kmh: s.kmh } : null, s?.xg ?? 0.05); } { const s = this.ostStrzal; if (s && this.t - s.t < 2.5 && (e.chwyt ? s.xg > 0.16 : s.xg > 0.06 || (s.kmh > 88 && s.dg < 28)) && !g.seria) this.zlecPowtorke({ r: "obrona", t: this.t, tS: s.t, kto: id!, ofiara: s.kto, x: b[0], z: b[2], kmh: s.kmh }); } return this.pokaz({ typ: "obrona", kto: id, sd, x: b[0], z: b[2], ...(this.ostStrzal && this.t - this.ostStrzal.t < 3 ? { ofiara: this.ostStrzal.kto } : {}) }); // belka „strzały” w oprawie liczy strzelca, nie bramkarza
      case "slupek": { const s = e.strzelec; if (s && this.o.mala && !g.seria) this.licznik.slupki[s.sd]++; if (s && this.strzal) { this.zapis.push({ ...this.strzal, r: "slupek" }); this.punkt(b[0], b[2], s.id, "slupek", b[1]); const q = this.ostStrzal; this.klipuj("slupek", s.id, s.sd, b[0], b[2], 1.4, q && this.t - q.t < 3 ? { r: "slupek", t: this.t, tS: q.t, kto: s.id, x: b[0], z: b[2], kmh: q.kmh } : null, (q?.xg ?? 0.05) + 0.1); if (q && this.t - q.t < 3 && !g.seria) this.zlecPowtorke({ r: "slupek", t: this.t, tS: q.t, kto: s.id, x: b[0], z: b[2], kmh: q.kmh }); } return this.pokaz({ typ: "slupek", kto: s?.id, sd: s?.sd, x: b[0], z: b[2] }); }
      case "odBramki": { this.zaProtesty(); const s = this.strzal; if (e.strzelec && s) this.zapis.push({ ...s, r: "pudlo", x: b[0], z: b[2] }); this.strzal = null; { const q = this.ostStrzal; if (e.strzelec && q && this.t - q.t < 3 && q.xg > 0.05) { this.ustawGest(q.kto, "lawkaZaGlowe", this.t + 0.15, this.t + 2.6); this.przerwy.twarz(e.strzelec, 0.45, 1.65); if (g.nast) g.nast.czas = Math.max(g.nast.czas, 2.25); } if (e.strzelec && q && this.t - q.t < 3 && q.xg > 0.07) this.zlecPowtorke({ r: "pudlo", t: this.t, tS: q.t, kto: q.kto, x: b[0], z: b[2], kmh: q.kmh }); this.przerwaDoPowtorki(2.2); } return this.pokaz({ typ: "obok", kto: e.strzelec?.id, sd: e.strzelec?.sd, x: b[0], z: b[2] }); }
      case "roznyDany": this.zaProtesty(); this.strzal = null; this.zapis.push({ r: "rozny", sd: e.sd, x: b[0], z: b[2] }); if (this.zlec?.r === "obrona" && g.po.has(this.zlec.kto)) { const br = g.po.get(this.zlec.kto)!; g.na(br.sd).filter((q) => q !== br && g.odl(q, br.c.p[0], br.c.p[1]) < 15).slice(0, 3).forEach((q, i) => this.ustawGest(q.id, "klaszcze", this.t + 0.5 + i * 0.35, this.t + 1.9 + i * 0.35)); } /* koledzy biją brawo bramkarzowi */ if (this.zlec?.r === "obrona" && g.po.has(this.zlec.kto)) this.przerwy.twarz(g.po.get(this.zlec.kto)!, 0.95, 1.4); this.przerwaDoPowtorki(2.5); return; case "aut": this.zaProtesty(); return this.pokaz({ typ: "aut", sd: e.sd, x: b[0], z: b[2] });
      case "piastka": return this.pokaz({ typ: "odbior", kto: id, sd, x: b[0], z: b[2] }); case "zlyWrzut": { const dla = (1 - sd!) as Strona; this.przerwy.napis = { tekst: `ZŁY RZUT Z AUTU · WRZUT DLA ${dla === (this.o.m.moja === "gosc" ? 1 : 0) ? "NAS" : "RYWALA"}`, od: this.t + 0.15, do: this.t + 2.6 }; this.ustawGest(id!, hash(`${id}|${Math.round(this.t * 10)}`) % 3 ? "rozkladaRece" : "lawkaZaGlowe", this.t + 0.35, this.t + 1.7); return; } case "osiem": { if (this.nagrywaj) this.ustawGest(id!, "rozkladaRece", this.t + 0.3, this.t + 2.1); const dla = (1 - sd!) as Strona; if (e.po === "rozny") this.zapis.push({ r: "rozny", sd: dla, x, z }); this.zapis.push({ r: "czas", sd: dla, kto: id, x, z, ile: e.ile, po: e.po }); this.przerwy.napis = { tekst: `${e.ile} ${e.ile === 4 ? "SEKUNDY" : "SEKUND"} · ${e.po === "rozny" ? "RZUT ROŻNY" : e.po === "odBramki" ? "PIŁKA DLA BRAMKARZA" : e.po === "aut" ? `${g.mala ? "AUT" : "WRZUT"} DLA ${dla === (this.o.m.moja === "gosc" ? 1 : 0) ? "NAS" : "RYWALA"}` : g.mala === "futsal" ? "WOLNY POŚREDNI" : "RZUT WOLNY"}`, od: this.t + 0.15, do: this.t + 2.6 }; return; }
      case "karnyPrzepis": { /* powtarzany karny znika ze statystyk i relacji, zostaje samo naruszenie */ for (const r of ["strzal", "obrona", "pudlo"]) { const i = this.zapis.map((q) => q.r).lastIndexOf(r); if (i >= 0 && this.zapis[i].kto && (r !== "obrona" || e.wynik === "obrona")) this.zapis.splice(i, 1); } this.strzal = null; this.zapis.push({ r: "karnyPrzepis", sd: sd!, kto: id, x: e.kto.c.p[0], z: e.kto.c.p[1], przepis: { kopniecia: [{ wynik: e.wynik, naruszenie: e.naruszenie, skutek: e.skutek, ...(e.kartka ? { kartka: "strzelec" as const } : {}) }], koniec: e.wynik, gol: false, kartki: [], ostrzezenieBramkarza: false }, kartka: e.kartka === 2 ? "czerwona" : e.kartka ? "zolta" : undefined });
        this.przerwy.napis = { tekst: e.skutek === "powtorka" ? "KARNY DO POWTÓRZENIA" : "WOLNY POŚREDNI DLA OBROŃCÓW", od: this.t + 0.2, do: this.t + 3 }; return; }
      case "czas": this.czasT = { t: this.t, sd: e.sd }; this.przerwy.czasDruzyny(e.sd, this.o.mala?.nazwa?.(e.sd) ?? ""); return;
      case "korzysc": this.korzyscT = { t: this.t, sd: (1 - sd!) as Strona }; this.zapis.push({ r: "korzysc", sd: sd!, kto: id, x: e.x, z: e.z }); return;
      case "spalony": { this.zapis.push({ r: "spalony", sd: sd!, kto: id, x, z }); this.punkt(x, z, id, "spalony"); const cm = Math.max(1, Math.round((e.nap - e.linia) * g.dr[sd!].kier * 100)); if (e.nap * g.dr[sd!].kier > 14) { this.zlecPowtorke({ r: "spalony", t: e.tPod, kto: id!, x: e.nap, z, linia: e.linia, nap: e.nap, cm }); this.przerwaDoPowtorki(1.6); } return this.pokaz({ typ: "spalony", kto: id, sd, x, z, spal: { linia: e.linia, nap: e.nap, cm } }); }
      case "faul": { const kartka = e.kartka === 2 ? "czerwona" as const : e.kartka === 1 || this.zoltaZLigi(e.kto) ? "zolta" as const : undefined; if (kartka && this.o.mala) { this.licznik[kartka === "zolta" ? "zolte" : "czerwone"][e.kto.sd]++; this.zKartka.add(id!); } this.zapis.push({ r: "faul", sd: sd!, kto: id, x: e.x, z: e.z, kartka, karny: e.karny, posredni: e.posredni }); if (g.mala === "futsal" && g.akum[sd!] === 5) this.przerwy.syrena = 1; /* Przepis 6: piąty faul w tej połowie */ if (g.mala === "futsal") this.akumT = { t: this.t, sd: sd!, ile: g.akum[sd!] }; this.punkt(e.x, e.z, e.ofiara.id, "faul"); if (kartka === "czerwona") this.pilneT = this.t; if (kartka) this.przerwy.kartka(k!, kartka); else if (e.karny) this.przerwy.kapitan(e.kto.sd); if (kartka || e.karny || Math.hypot(HX - Math.abs(e.x), e.z) < 24) { this.zlecPowtorke({ r: "faul", t: this.t, kto: id!, ofiara: e.ofiara.id, x: e.x, z: e.z }, !!kartka || e.karny, 45); this.przerwaDoPowtorki(2); } return this.pokaz({ typ: "faul", kto: id, sd, ofiara: e.ofiara.id, kartka, x: e.x, z: e.z }); }
      case "ustawienie": { const w = ({ rozny: "rozny", wolny: "wolny", karny: "karny" } as const)[e.typ as "rozny"]; if (w) this.pokaz({ typ: w, kto: e.kto.id, sd: e.sd, x: e.x, z: e.z }); return; }
      case "seria": { this.seriaWyn = { gol: e.gol, obrona: e.obrona }; this.strzal = null; this.seriaT = this.t; if (e.gol) this.brawaWRzedzie(sd!, id!); if (this.o.mala) {
          const zw = this.rzutMaly?.ostatni ?? null; this.o.mala.poRzucie?.(sd!, e.gol); if (zw !== null) { this.wygralSerie = zw; this.seriaKoniec = true; if (this.nagrywaj) this.przerwy.koniecOkresu(true, zw, g.bramkarz(zw) ?? undefined); } else if (e.gol) this.ustawGest(id!, "klaszcze", this.t + 0.3, this.t + 1.6); else this.ustawGest(id!, "lawkaZaGlowe", this.t + 0.2, this.t + 1.7);
          if (e.gol) this.pokaz({ typ: "gol", kto: id, sd, x: b[0], z: b[2], seria: true } as Parameters<typeof this.pokaz>[0]); return; } const K = this.o.m.karne, w: [boolean[], boolean[]] = [[...(K?.d ?? [])], [...(K?.g ?? [])]]; w[sd!].push(e.gol); const n = w.map((q) => q.length), tr = w.map((q) => q.filter(Boolean).length), zost = n.map((q) => Math.max(0, 5 - q)), kto = n[0] >= 5 && n[1] >= 5 ? (n[0] === n[1] && tr[0] !== tr[1] ? (tr[0] > tr[1] ? 0 : 1) : null) : tr[0] > tr[1] + zost[1] ? 0 : tr[1] > tr[0] + zost[0] ? 1 : null;
        if (kto !== null) { this.wygralSerie = kto as Strona; this.seriaKoniec = true; this.przerwy.koniecOkresu(true, kto, g.bramkarz(kto) ?? undefined); } else { if (!e.gol) this.ustawGest(id!, "lawkaZaGlowe", this.t + 0.2, this.t + 2); this.przerwy.twarz(k!, 0.4, 1.4); } /* po pudle twarz strzelca; po ostatnim karnym drużyna biegnie do bramkarza */ if (e.gol) this.pokaz({ typ: "gol", kto: id, sd, x: b[0], z: b[2], seria: true } as Parameters<typeof this.pokaz>[0]); return; }
      case "gol": { this.przerwy.strata((1 - e.sd) as Strona, hash(`${id}|${this.o.m.min}|${g.dr[0].gole}:${g.dr[1].gole}|${this.nr}`)); if (this.strzal) this.strzal.celny = true; this.zapis.push({ r: "gol", sd: e.sd, kto: id, asysta: e.asysta?.id, x: this.strzal?.x ?? b[0], z: this.strzal?.z ?? b[2], dg: e.dg, glowa: e.glowa, typ: e.samoboj ? "samoboj" : e.karny ? "karny" : "gol" }); this.punkt(b[0], b[2], id, "gol", b[1]); this.klipuj("gol", id!, e.sd, b[0], b[2], 1.85, null, 3); this.strzal = null; this.pilneT = this.t;
        this.tGola = this.t; g.celRadosci = null; if (e.samoboj && this.przerwy.wlaczone) this.przerwy.samoboj(e.sd, id!); if (!e.samoboj) { const i3 = this.o.cieszynka?.(id!, `${this.o.m.min}|${this.zdarzenia.length}`) ?? 0, k0 = g.dr[e.sd].kier, zn = Math.sign(k!.c.p[1]) || 1; this.cieszy = { kto: id!, id3d: i3, od: this.t + 0.5, do: this.t + 5.2 }; /* dokąd biegnie: 1 i 3 narożnik, 2 ławka, 5 trybuna za bramką, 0 i 4 zostaje blisko */ if (this.nagrywaj && this.przerwy.wlaczone) this.przerwy.cieszynka(k!, i3, hash(`${id}|${this.o.m.min}|${g.golSd}`), e.asysta?.id); g.celRadosci = i3 === 2 ? [k!.c.p[0] * 0.4 - this.f * (e.sd ? -4 : 4), this.f * (HZ - 3)] : i3 === 5 ? [k0 * (HX + 2.4), zn * 13] : i3 === 0 || i3 === 4 ? [k!.c.p[0] * 0.97, k!.c.p[1] + zn * 4] : null; } (this.o.mala ? this.zdarzenia : this.czekaja).push({ t: this.t, typ: "gol", kto: id, sd: e.sd, x: b[0], z: b[2] }); return; } // scena pokazuje gola po zapisaniu go w meczu — wynik i plansza razem z obrazem
      default: return;
    }
  }

  // ——— minuty silnika meczu ———
  /** Przewaga drużyn tak, żeby średnia goli i siła klubów zgadzały się z modelem wyniku gry; w meczu granego palcem wpływ jest o połowę mniejszy, a rywala wzmacnia poziom trudności. */
  wymusPrzewage: [number, number] | null = null; lambda: [number, number] = [0, 0];
  private dopasuj() {
    if (this.o.mala) return;
    const g = this.g, m = this.o.m; if (this.wymusPrzewage) { g.przewaga = [...this.wymusPrzewage]; return; } let t: [number, number]; try { t = this.o.tempo?.() ?? [1.35 / 90, 1.15 / 90]; } catch { return; } if (!(t[0] >= 0) || !(t[1] >= 0)) return; void m;
    const S = [g.sily(0), g.sily(1)], dl = Math.max(0.5, (this.o.minuty ?? 3) / 3) * Math.pow(Math.max(1, (0.92 * 52.5 * 34) / (HX * HZ)), 1.4) /* małe boisko niższej ligi (np. 92 × 52 m): bliżej do bramki, więc bez tego padałoby o 60% więcej goli niż w modelu */; this.lambda = [t[0] * 90, t[1] * 90];
    for (const i of [0, 1] as const) { let p = Math.pow(this.lambda[i] / KOR_POZIOM, 1 / KOR_NACHYLENIE) / (BAZA_GOLI * dl * Math.exp(WPLYW_SIL * (S[i][0] - S[1 - i][1]))); if (g.czl !== null) p = Math.sqrt(p) * (g.czl === i ? [1.2, 0.95, 0.85, 0.8] : [0.75, 1.4, 1.9, 2.5])[this.o.poziom ?? 1]; g.przewaga[i] = kl(p, 0.35, 2.8); }
  }
  /** Minuta ligi hali / plaży: gole z relacji padają w grze (ci sami strzelcy), kartki i wejścia po osłabieniu też. */
  private minutaMala(w: WejscieMinuty) {
    const m = this.o.m, g = this.g, q = g.scen, d = w.delta?.gole ?? [0, 0], nowe = (sd: Strona) => { const l = w.sek.filter((p) => p.zdarzenie === "gol" && p.nosnik && g.po.get(p.nosnik)?.sd === sd && !g.po.get(p.nosnik)!.br).map((p) => p.nosnik as string | undefined).slice(0, d[sd]); while (l.length < d[sd]) l.push(undefined); return l; };
    const rzut = this.o.mala!.karny?.(); if (rzut) return this.karnyMaly(rzut, w); const syg = this.o.mala!.sygnaly?.(); if (syg) { for (const sd of syg.czas) g.prosiCzas[sd] = true; for (const sd of syg.zwloki) g.zwloki[sd]++; } g.scen = { gole: [(q?.gole[0] ?? 0) + d[0], (q?.gole[1] ?? 0) + d[1]], kto: [[...(q?.kto[0] ?? []), ...nowe(0)], [...(q?.kto[1] ?? []), ...nowe(1)]], od: [q && q.gole[0] > 0 ? q.od[0] : this.t, q && q.gole[1] > 0 ? q.od[1] : this.t], min: this.t }; this.minutaDo = m.min; this.tMinuty = this.t; this.ostrosc(); for (const k of w.kartki ?? []) { const z = g.po.get(k.id); if (z && !z.poza) { this.przerwy.kartka(z, "czerwona"); this.licznik.czerwone[z.sd]++; } } if (w.naBoisku) for (const z of g.zaw) if (!w.naBoisku.has(z.id) && !z.poza && !(w.kartki ?? []).some((k) => k.id === z.id)) this.przerwy.zejdz(z, 3, 0); for (const n of w.nowi ?? []) if (!g.po.has(n.id)) this.wejdz(n, [0, this.f * HZ]);
    const okr = this.o.mala!.okres(); if (okr !== this.okresMaly) { this.okresMaly = okr; this.polowa = m.polowa; g.prosiCzas = [false, false]; /* niewykorzystana prośba o czas przepada z końcem okresu, w dogrywce czasu nie ma */ if (okr <= 2) g.akum = [0, 0]; /* w dogrywce hali faule z drugiej połowy liczą się dalej (Futsal Laws 13.4) */ this.przerwy.nowyOkres(); g.zegar = (m.min - 1) * 60; g.rozpocznij((okr % 2 ? 0 : 1) as Strona); const nap = this.o.mala!.napisOkresu?.(okr); if (nap) this.przerwy.napis = { tekst: nap, od: this.t + 0.2, do: this.t + 3.2 }; }
  }
  /** Seria karnych w hali i na plaży: wszyscy na linii środkowej, kamera najpierw na twarz strzelca, potem zza niego na bramkę. */
  private karnyMaly(r: RzutMaly, w: WejscieMinuty) {
    const m = this.o.m, g = this.g; this.minutaDo = m.min; this.tMinuty = this.t; this.seriaWyn = null; this.rzutMaly = r; for (const n of w.nowi ?? []) if (!g.po.has(n.id)) this.wejdz(n, [-0.4, this.f * (n.sd ? 5 : -5)]); if (r.pierwszy) { this.przerwy.nowyOkres(); this.przerwy.napis = { tekst: "RZUTY KARNE", od: this.t + 0.2, do: this.t + 2.6 }; }
    g.karnySerii(r.sd, r.kto && g.po.has(r.kto) && !g.po.get(r.kto)!.poza ? r.kto : undefined, r.los); if (g.nast) g.nast.czas = 0.02; const z = r.kto ? g.po.get(r.kto) : undefined; if (z && this.nagrywaj) this.przerwy.twarz(z, 0.05, r.pierwszy ? 2 : 1.3);
  }
  /** hala i plaża: liczby do planszy statystyk */ readonly licznik = { bloki: [0, 0] as [number, number], slupki: [0, 0] as [number, number], zolte: [0, 0] as [number, number], czerwone: [0, 0] as [number, number] };
  /** Ile kartek z zapisu ligi jeszcze zostało, a ile fauli zapowiada tempo gry: gdy fauli zabraknie, drużyna gra ostrzej (co minutę meczu). */
  private readonly zKartka = new Set<string>();
  /** Kartka z zapisu ligi, na którą zabrakło fauli: pod koniec meczu żółta za protesty, gdy gra stoi (Przepis 12: okazywanie niezadowolenia słowem lub czynem). */
  private zaProtesty() {
    const M = this.o.mala, g = this.g, b = g.b.p; if (!M?.zolte || g.seria || !g.nast || g.zegar < 0.75 * (M.dysc === "futsal" ? 40 : 36) * 60) return;
    for (const sd of [0, 1] as const) { if (M.zolte[sd] <= this.licznik.zolte[sd]) continue; const z = g.zaw.filter((q) => q.sd === sd && !q.br && !q.poza && !this.zKartka.has(q.id)).sort((p, q) => g.odl(p, b[0], b[2]) - g.odl(q, b[0], b[2]))[0]; if (!z) continue;
      this.licznik.zolte[sd]++; this.zKartka.add(z.id); this.przerwy.kartka(z, "zolta"); this.przerwy.napis = { tekst: "ŻÓŁTA KARTKA · PROTESTY", od: this.t + 0.9, do: this.t + 3.6 }; return; }
  }
  private ostrosc() { const M = this.o.mala, g = this.g; if (!M?.zolte) return; const czas = kl(g.zegar / ((M.dysc === "futsal" ? 40 : 36) * 60), 0, 1); for (const sd of [0, 1] as const) { const zost = M.zolte[sd] - this.licznik.zolte[sd], bedzie = (g.dr[sd].st.faule / Math.max(0.12, czas)) * (1 - czas); g.ostrzej[sd] = zost > 0 ? kl((1.6 * zost) / Math.max(0.5, bedzie), 1, 3.2) : 1; g.brakKartek[sd] = zost > 0 && czas > 0.35 && bedzie < zost * 1.2 ? Math.ceil(zost - bedzie * 0.5) : 0; } }
  /** Żółta kartka z zapisu ligi: tyle, ile drużyna dostała w meczu, rozłożone po jej faulach na boisku. */
  private zoltaZLigi(z: Zaw): boolean { const M = this.o.mala, ma = M?.zolte?.[z.sd] ?? 0, L = this.licznik.zolte[z.sd]; if (!M || z.br || L >= ma) return false; const czas = kl(this.g.zegar / ((M.dysc === "futsal" ? 40 : 36) * 60), 0, 1), zost = Math.max(1, 1 + Math.min(M.faule?.[z.sd] ?? 8, this.g.dr[z.sd].st.faule / Math.max(0.12, czas)) * (1 - czas)) /* ile fauli jeszcze będzie: z ligi albo z tempa na boisku, gdy fauli jest mniej */; return (hash(`${this.o.ziarno}|z|${this.g.dr[z.sd].st.faule}|${z.sd}`) % 1000) / 1000 < (ma - L) / zost || czas > 0.85; }
  statyBoiska() { const [A, B] = this.g.dr, p = A.st.pos + B.st.pos, L = this.licznik, k = (x: "strz" | "cel" | "rozne" | "faule") => [A.st[x], B.st[x]] as [number, number]; return { strz: k("strz"), cel: k("cel"), rozne: k("rozne"), faule: k("faule"), bloki: [...L.bloki] as [number, number], slupki: [...L.slupki] as [number, number], zolte: [...L.zolte] as [number, number], czerwone: [...L.czerwone] as [number, number], pos: p > 1 ? A.st.pos / p : 0.5 }; }
  private rzutMaly: RzutMaly | null = null; private seriaT = 0; private okresMaly = 1; /** hala, plaża: ostatnia minuta naprawdę rozegrana */ private malaPo = false;
  minuta(w: WejscieMinuty) {
    if (this.o.mala) return this.minutaMala(w);
    const m = this.o.m, g = this.g; this.tMinuty = this.t; if (this.nUrazow >= 0) for (const u of m.urazy.slice(this.nUrazow)) { const z = g.po.get(u.id); if (z && this.ciala.has(u.id)) this.przerwy.uraz(z, /głow|wstrząs|mózg/i.test(u.opis)); } this.nUrazow = m.urazy.length; { const P = (m as { przepisy?: { opis: string }[] }).przepisy ?? []; if (this.nPrzep >= 0) for (const q of P.slice(this.nPrzep)) if (/^przerwa na (schłodzenie|płyny)/.test(q.opis)) this.przerwy.nawodnienie(); this.nPrzep = P.length; } if (m.karne && this.koniecGotowy) { this.chceKoniec = this.koniecGotowy = false; this.przerwy.nowyOkres(); } if (this.pilneT >= 0) { this.pilneT = -1; this.zdarzenia.push(...this.czekaja.splice(0)); } if (w.naBoisku) this.zgodnosc(w.naBoisku, w.nowi ?? []);
    if (m.karne) { if (!m.karne.zwyciezca) { const kD = m.karne, dom = (kD.pierwszy ?? "dom") === "dom" ? kD.d.length <= kD.g.length : kD.d.length < kD.g.length, l = dom ? kD.wykD : kD.wykG; g.karnySerii(dom ? 0 : 1, l[(dom ? kD.d : kD.g).length % Math.max(1, l.length)]); if (g.nast && this.nagrywaj) g.nast.czas = 2.1; } return; }
    if (m.polowa !== this.polowa) this.nowaPolowa(); this.bloki(); for (const z of g.zaw) { const kond = this.o.kondycja(z.id); if (!z.poza) z.c.zmecz = Math.max(z.c.zmecz * 0.98, kl((92 - kond) / 100, 0, 0.7)); }
    this.dopasuj(); this.minutaDo = m.min; if (g.zegar < (m.min - 1) * 60) g.zegar = (m.min - 1) * 60; // mecz dograny poza boiskiem (2D) — zegar dogania
  }
  private nowaPolowa() { const m = this.o.m, los = (m as { losowanie?: { rozpoczyna?: "dom" | "gosc" } }).losowanie?.rozpoczyna, pierwszy: Strona = los ? (los === "dom" ? 0 : 1) : ((hash(this.o.ziarno) & 1) as Strona); this.polowa = m.polowa; this.chceKoniec = this.koniecGotowy = false; this.przerwy?.nowyOkres(); this.g.zegar = m.min * 60; this.g.dr[0].kier = 1; this.g.dr[1].kier = -1; this.g.rozpocznij((m.polowa % 2 ? pierwszy : 1 - pierwszy) as Strona); }
  /** Skład na boisku = skład w meczu: czerwone, zmiany (w najbliższej przerwie w grze, przez linię środkową), zejście na opatrzenie i powrót, zmiana ustawienia. */
  private zgodnosc(na: ReadonlySet<string>, nowi: SkladOdgrywacza[]) {
    const g = this.g, P = this.przerwy, schodza: Zaw[] = [], wchodza: Zaw[] = [], zL = this.f * (BOISKO.sz / 2);
    for (const z of g.zaw) { const jest = na.has(z.id); if (P.czeka(z.id)) continue; const zaLinia = this.o.m.pozaBoiskiem?.find((q) => q.id === z.id); if (P.krew.ma(z.id)) { if (jest) P.krew.wolno(z.id); else if (!zaLinia) P.krew.odpusc(z.id); continue; } if (!jest && zaLinia && !z.poza && !z.br && this.ciala.has(z.id)) { P.krew.zacznij(z, zaLinia.krew ? this.o.m.koszulkiZapasowe?.find((q) => q.id === z.id)?.rana ?? "luk" : null); continue; } if (!jest && this.ciala.has(z.id) && !P.schodzi(z.id)) schodza.push(z); else if (jest && z.poza) { P.zawroc(z.id); z.poza = false; z.stun = 0; if (!this.ciala.has(z.id)) z.c.p = [z.c.p[0], zL - this.f * 0.5]; this.ciala.set(z.id, z.c); } }
    for (const q of nowi) if (na.has(q.id) && !g.po.has(q.id)) wchodza.push(this.wejdz(q, [0, zL])); // zmiennik czeka przy linii środkowej (Przepis 3)
    if (wchodza.length) P.zmien(schodza, wchodza); else for (const z of schodza) P.zejdz(z, 3, 0); this.uloz(this.o.sloty());
  }

  // ——— Boisko (hakBoiska): zapis do MeczLive ———
  karny() { const w = this.seriaWyn; this.seriaWyn = null; this.nr++; return w; }
  posiadanie(): number { const [a, b] = this.g.dr.map((D, i) => D.st.pos - this.posOst[i]); this.posOst = [this.g.dr[0].st.pos, this.g.dr[1].st.pos]; return a + b > 0.05 ? a / (a + b) : 0.5; }
  akcja(s: StanGry, m: MeczLive, api: ApiMinuty, min: number, minTxt: string) {
    this.nr++; let gol = false; const g = this.g, naz = (id?: string) => (id ? s.zawodnicy[id]?.nazwisko ?? "Zawodnik" : "Zawodnik"), z2 = (sd: Strona) => (sd ? m.gosc : m.dom), str = (sd: Strona) => (sd ? "gosc" as const : "dom" as const), w = <T,>(l: T[]) => l[Math.floor(g.los.n() * l.length)];
    const kom = (typ: MeczLive["komentarz"][number]["typ"], sd: Strona, tekst: string) => m.komentarz.unshift({ min: minTxt, typ, strona: str(sd), tekst }), S = m.staty;
    for (const j of [0, 1] as const) { const o = this.ostSt[j], n = g.dr[j].st; S.strz[j] += n.strz - o.strz; S.celne[j] += n.cel - o.cel; S.rozne[j] += n.rozne - o.rozne; S.faule[j] += n.faule - o.faule; S.spalone[j] += n.spal - o.spal; S.xg[j] += n.xg - o.xg; this.ostSt[j] = { strz: n.strz, cel: n.cel, rozne: n.rozne, faule: n.faule, spal: n.spal, xg: n.xg }; }
    for (const e of this.zapis) {
      m.pilka = { x: procX(e.x), y: procY(e.z), strona: str(e.sd) }; const dg = e.dg ? Math.round(e.dg) : 0;
      if (e.r === "gol" && e.kto) { gol = true; const n = naz(e.kto); api.zapiszGol(s, m, z2(e.sd), str(e.sd), e.kto, e.asysta, e.typ ?? "gol", min, minTxt, e.typ === "samoboj" ? `⚽ Samobój — ${n} pokonuje własnego bramkarza` : e.typ === "karny" ? `⚽ GOL! ${n} pewnie z rzutu karnego` : e.glowa ? `⚽ GOL! ${n} głową${e.asysta ? ` po zagraniu ${naz(e.asysta)}` : ""}` : `⚽ GOL! ${n} ${dg > 18 ? `z ${dg} metrów` : w(["z bliska", "płaskim strzałem", "wykańcza akcję"])}${e.asysta ? `, podawał ${naz(e.asysta)}` : ""}`); }
      else if (e.r === "strzal") S.strzaly.push({ x: m.pilka.x, y: m.pilka.y, strona: str(e.sd), gol: false, xg: e.xg ?? 0.05, kto: e.kto, celny: !!e.celny });
      else if (e.r === "obrona") { S.obrony[e.sd]++; api.ocena(m, e.kto, 0.18, "obrona"); kom("akcja", e.sd, w([`🧤 ${naz(e.kto)} broni!`, `🧤 Pewna interwencja — ${naz(e.kto)}.`, `🧤 ${naz(e.kto)} na posterunku.`])); }
      else if (e.r === "slupek") { S.slupki[e.sd]++; kom("akcja", e.sd, `💥 Obramowanie bramki! ${naz(e.kto)} był o centymetry od gola.`); }
      else if (e.r === "pudlo") { api.ocena(m, e.kto, -0.04, "strzał niecelny"); kom("akcja", e.sd, w([`${naz(e.kto)} uderza obok bramki${dg ? ` z ${dg} metrów` : ""}.`, `Strzał ${dg ? `z ${dg} m ` : ""}niecelny — ${naz(e.kto)}.`])); }
      else if (e.r === "odbior") api.ocena(m, e.kto, 0.02, "odbiór"); else if (e.r === "rozny") kom("stały", e.sd, `🚩 Rzut rożny — ${s.kluby[z2(e.sd).klubId]?.nazwa ?? ""}.`); else if (e.r === "karnyPrzepis" && e.przepis && e.kto) { const br = g.bramkarz((1 - e.sd) as Strona); for (const t of tekstyKarnego(e.przepis, { strzelec: naz(e.kto), bramkarz: naz(br?.id), obroncy: s.kluby[z2((1 - e.sd) as Strona).klubId]?.nazwa ?? "" }).komentarz) kom("karny", e.sd, t); if (e.kartka) { const D = z2(e.sd), druga = D.zolte.includes(e.kto); api.dajKartke(s, m, D, e.kto, min, minTxt, e.kartka === "czerwona" && !druga ? "czerwona" : "zolta", "niedozwolony zwód przy rzucie karnym"); } } else if (e.r === "czas") { const n = s.kluby[z2(e.sd).klubId]?.nazwa ?? "", co = e.ile === 8 ? tekst8s(n) : tekstOdliczania(e.po === "aut" ? "wrzut" : "rzutOdBramki", n); kom("akcja", e.sd, `⏱️ ${co[0].toUpperCase()}${co.slice(1)}.`); } else if (e.r === "korzysc") kom("akcja", (1 - e.sd) as Strona, `🟢 Sędzia puszcza korzyść po faulu — ${naz(e.kto)}.`); else if (e.r === "spalony") kom("akcja", e.sd, `🚫 Spalony — ${naz(e.kto)}.`);
      else if (e.r === "faul" && e.kto) { api.ocena(m, e.kto, -0.04, "faul"); if (e.posredni) kom("akcja", (1 - e.sd) as Strona, `✋ Niebezpieczna gra, noga za wysoko: ${naz(e.kto)}. Rzut wolny pośredni.`); if (e.karny) kom("karny", (1 - e.sd) as Strona, `❗ RZUT KARNY! Faul w polu karnym — ${naz(e.kto)}.`); if (e.kartka) { const D = z2(e.sd), druga = D.zolte.includes(e.kto); api.dajKartke(s, m, D, e.kto, min, minTxt, e.kartka === "czerwona" && !druga ? "czerwona" : "zolta", e.kartka === "czerwona" && !druga ? "pozbawienie realnej szansy na bramkę" : "faul"); } }
    }
    this.zapis = []; const sek = this.tor.length ? this.tor : [{ x: procX(g.b.p[0]), y: procY(g.b.p[2]), nosnik: this.przy ?? undefined }]; this.tor = []; const ost = sek[sek.length - 1]; m.pilka = { x: ost.x, y: ost.y, strona: str(this.ostSd ?? 0) }; return { sek, gol };
  }

  // ——— zespół sędziowski (AI z engine/aiSedziow3d) ———
  /** przerwa na żądanie i ostatni faul akumulowany — gesty sędziów i stolika */ private czasT: { t: number; sd: Strona } | null = null; private akumT: { t: number; sd: Strona; ile: number } | null = null;
  /** Ile sekund ma jeszcze moja drużyna, gdy sędzia odlicza (napis nad boiskiem); bramkarz 11 × 11 — od trzeciej sekundy, jak na palcach sędziego. */
  zostaloSekund(): string { const g = this.g, l = g.czl === null ? null : odlicza(g); if (!l || l.sd !== g.czl) return ""; const u = g.t - l.od, n = Math.ceil(l.ile - u); return n < 1 || (l.ile === 8 && u < 3) ? "" : `${l.wzn ? "WZNÓW" : "PUŚĆ PIŁKĘ"} · ${n}`; }
  /** Co wznawiamy i ile sekund już biegnie: AI sędziów ustawia ich wtedy na miejscach z „Practical Guidelines” i każe odliczać na palcach. */
  private wznowienieDlaSedziow() {
    const g = this.g, n = g.faza === "wznowienie" ? g.wzn : g.faza === "stop" ? g.nast : null, l = odlicza(g), o = l && this.t - (g.t - l.od), dal = n && g.mala === "futsal" && n.typ === "karny" && Math.hypot(HX * g.dr[n.sd].kier - n.x, n.z) > KARNY + 1; // rzut z 10 m
    return { ...(n && PRZEPIS_SEDZIOW[n.typ] && !g.seria ? { przepis: { rodzaj: dal ? "dfksaf" : PRZEPIS_SEDZIOW[n.typ], sd: n.sd, miejsce: [n.x, n.z] } } : {}), ...(l ? (!l.wzn ? { bramkarzZPilka: { od: o, sd: l.sd } } : g.mala ? { gotowyOd: o } : { opoznienie: { od: o, rodzaj: g.wzn!.typ === "aut" ? "wrzut" : "odBramki" } }) : {}), ...(this.czasT && this.t - this.czasT.t < 6 ? { czasDlaDruzyny: this.czasT } : {}), ...(this.akumT && this.t - this.akumT.t < 6 ? { faulAkumulowany: this.akumT } : {}), ...(l || (this.czasT && this.t - this.czasT.t < 6) ? { tryb: "pelny" } : {}) /* w skrócie gesty trwają 0,35 czasu — odliczanie i „czas” muszą trwać naprawdę */ };
  }
  private tickSedziow() {
    const g = this.g, zd = this.zdarzenia.filter((z) => this.t - z.t <= 15), mig = { t: this.t, t0: this.o.mala ? 0 : this.tMinuty /* hala: sygnały czasu daje boisko, nie początek minuty */, ziarno: this.o.ziarno, boisko: { dl: BOISKO.dl, sz: BOISKO.sz }, tryb: "skrot", pilka: { p: [...g.b.p], v: [...g.b.v], wlasciciel: (g.wl ?? g.trzyma)?.id }, posiada: g.posiada, druzyny: g.dr.map((D) => ({ sd: D.sd, kier: D.kier, zawodnicy: D.z.filter((p) => !p.poza).map((p) => ({ id: p.id, p: [...p.c.p], bramkarz: p.br })) })), zdarzenia: zd, ...(this.korzyscT && this.t - this.korzyscT.t < 4 ? { korzysc: this.korzyscT } : {}), ...this.wznowienieDlaSedziow(), sedziowie: [...this.sedziowie.values()].map((c) => ({ id: c.id, p: [...c.p], v: [...c.v], kondycja: 1 - c.zmecz })) } as unknown as MigawkaSedziow & { t0: number };
    let d: DecyzjeSedziow; try { d = this.o.aiSedziow!(mig); } catch { return; } this.varSedziow = d.var;
    for (const iS of d.intencje) { const i = this.przerwy.zamiar(iS.id) ?? iS; if (!Number.isFinite(i.ruch.cel[0]) || !Number.isFinite(i.ruch.cel[1])) continue; let c = this.sedziowie.get(i.id); if (!c) { c = noweCialo(i.id, 0, false, PROFIL_SEDZIEGO, [i.ruch.cel[0], i.ruch.cel[1]]); this.sedziowie.set(i.id, c); } c.cel = [kl(i.ruch.cel[0], -HX - 6, HX + 6), kl(i.ruch.cel[1], -42, 42)]; const zaDaleko = i.id === "S" && g.faza === "gra" ? Math.hypot(c.p[0] - g.b.p[0], c.p[1] - g.b.p[2]) - 16 : 0; // sędzia nie dalej niż ~20 m od akcji: goni ją szybciej niż w grze z prawdziwym zegarem
      c.celV = kl(zaDaleko > 0 ? Math.max(i.ruch.v, 3 + zaDaleko * 0.5) : i.ruch.v, 0, c.vMax); this.intencjeSedziow.set(i.id, i); }
  }

  // ——— zapis w trakcie meczu: położenia, zegar i statystyki (akcja w toku zaczyna się od nowa) ———
  migawkaStanu() { const g = this.g; return { wersja: 1 as const, korzen: -2, wezly: [], silnik2: { t: this.t, zegar: g.zegar, los: g.los.s, ciala: g.zaw.map((z) => [z.id, z.c.p[0], z.c.p[1], z.c.zmecz, z.poza ? 1 : 0, z.zolte]) } }; }
  przywrocStan(x: unknown) { const q = (x as { silnik2?: { zegar: number; los: number; ciala: [string, number, number, number, number, number][] } }).silnik2; if (!q) return; this.g.zegar = q.zegar; this.g.los.s = q.los; for (const [id, a, b, zm, , zo] of q.ciala) { const z = this.g.po.get(id); if (z) { z.c.p = [a, b]; z.c.v = [0, 0]; z.c.zmecz = zm; z.zolte = zo; } } }
}
