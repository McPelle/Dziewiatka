// Odgrywacz minuty nowego meczu 3D — JEDEN ORGANIZM: wynik minuty (gole, strzały, faule, kartki, stałe fragmenty, kto ma piłkę
// na końcu) rozstrzyga silnik meczu (engine/meczNaZywo.krokMinuty → m.sekwencja), a odgrywacz rozgrywa go w czasie
// rzeczywistym fizyką (rdzen/pilka, rdzen/ciala) i AI bez piłki (rdzen/ai). Plan zagrań (rodzaj, wynik strzału, faule, kartki)
// z istniejącego, wspólnego modułu ui/three/mechanika/plan.ts — ten sam co w dotychczasowym Mecz3D.
//
// Tryby czasu:
//  • „pelny”  — minuta silnika = 60 s gry; przed akcją z sekwencji drużyna przy piłce rozgrywa piłkę (podania „obiegowe”
//               wybierane przez AI: wolny kolega, postęp), przerwy w grze trwają realnie — tryb laboratorium (statystyki na 90 min),
//  • „skrot”  — tylko akcja z sekwencji (+ ≤ 1 podanie obiegowe), krótkie przerwy — tryb meczu z grą (zegar przyspieszony).
// Determinizm: brak Math.random — losowość z rdzen/los.ts (ziarno meczu, połowa, minuta).
import type { PunktAkcji } from "../../../engine/meczNaZywo";
import type { PozycjaSzczegolowa } from "../../../engine/types";
import type { BlokDruzyny } from "../../../engine/silnikSymulacja/typy";
import { planMinuty, czasZagrania, type PlanMinuty, type PlanOdcinka } from "../../three/mechanika/plan";
import { krokAI, liniaSpalonego, type StanDruzynyAI, type SytuacjaAI } from "./ai";
import { kolizje, krokCiala, noweCialo, obrocKu, wyskok, type Cialo, type ProfilCiala, type Strona } from "./ciala";
import { planWyskoku, przewidzKontakt, rywalGlowki, type PojedynekGlowkowy, type ProfilGlowki } from "./glowka";
import { Los } from "./los";
import { wczytajGraf, zapiszGraf, type MigawkaGrafu } from "./migawkaStanu";
import { celuj, krokPilki, nowaPilka, predkosc, R, type StanPilki, type V3, type WarunkiLotu } from "./pilka";
import { BOISKO, BRAMKA, LINIE, nawierzchnia, zmianaBoiska } from "./stale";
import { KARNY_ODLEGLOSC_M } from "../../../engine/przepisyIfab/odleglosci";

export type TrybCzasu = "pelny" | "skrot";
import type { DecyzjeSedziow, IntencjaSedziego, MigawkaSedziow, StanVar } from "../../../engine/aiSedziow3d";
export type RodzajZdarzenia3D = "wslizg" | "zwod" | "podanie" | "przyjecie" | "strzal" | "gol" | "obrona" | "slupek" | "obok" | "mur" | "aut" | "rozny" | "wolny" | "karny" | "faul" | "spalony" | "odbior" | "wznowienie" | "gwizdek" | "starcie";
export interface Zdarzenie3D {
  t: number; typ: RodzajZdarzenia3D; kto?: string; sd?: Strona; /** prędkość piłki przy kopnięciu [km/h] */ kmh?: number;
  x: number; z: number; /** dla podania: obiegowe (AI) czy z sekwencji silnika */ obieg?: boolean; dl?: number; ofiara?: string; kartka?: "zolta" | "czerwona";
  /** spalony: linia przedostatniego obrońcy (x), pozycja napastnika (x), różnica [cm] */ spal?: { linia: number; nap: number; cm: number };
}
export interface SkladOdgrywacza { id: string; sd: Strona; slot: PozycjaSzczegolowa; bramkarz: boolean; profil: ProfilCiala }
export interface OpcjeOdgrywacza {
  sklady: SkladOdgrywacza[]; ziarno: string; tryb: TrybCzasu;
  pogoda?: { sztuczna?: boolean; mokro?: boolean; snieg?: boolean; mroz?: boolean; zuzycie?: number; wiatr?: [number, number] };
  /** MODEL: udział czasu gry z piłką w grze (reszta to przerwy) — dla trybu „pelny” */ efektywny?: number;
  /** AI zawodnika z zewnątrz (sesja 6, engine/aiZawodnika3d) — gdy podane, zastępuje cele ruchu z rdzen/ai.ts (poza nosicielem,
   *  odbiorcą podania w locie i sterowanym); wykonanie (fizyka, zagrania z silnika) zostaje w rdzeniu */ ai?: import("./hakAI").AiZewnetrzne;
  /** AI zespołu sędziowskiego (sesja 6, engine/aiSedziow3d): ruch, gesty IFAB, gwizdek, VAR — sędziowie tylko patrzą i sygnalizują,
   *  decyzje (faul, kartka, spalony) przychodzą z silnika jako zdarzenia odgrywacza */ aiSedziow?: (m: MigawkaSedziow) => DecyzjeSedziow;
  /** dyscyplina (futsal / plaża — wymiary przez ustawDyscypline); brak = 11 na 11 */ dyscyplina?: "futsal" | "plaza";
  /** rożny: rozegranie krótko wg planu SFG wykonawców (taktykaZespolu/sfg.rozegranieRoznego) — klucz deterministyczny; brak = zawsze dośrodkowanie */
  rozegranieRoznego?: (sd: Strona, klucz: string) => boolean;
  /** cieszynka strzelca (id3d z profilu kreatora, sesja 6: cieszynkaNaGol) — deterministycznie z klucza; brak = w miejscu */
  cieszynka?: (kto: string, klucz: string) => number | { typ: number; wariant: string; koledzy: boolean };
  /** nawierzchnia z profilu dyscypliny (futsal: parkiet e z Przepisu 2; plaża: piasek MODEL) — brak = murawa wg pogody */ podloze?: import("./stale").Nawierzchnia;
}
export interface WejscieMinuty {
  sek: readonly PunktAkcji[]; klucz: string;
  delta: { strz: [number, number]; faule: [number, number]; gole: [number, number] };
  kartki: readonly { id: string; sd: "dom" | "gosc"; typ: "zolta" | "czerwona"; opis?: string }[];
  blok?: { dom: BlokDruzyny; gosc: BlokDruzyny };
  /** zawodnicy na boisku w tej minucie (zmiany, czerwone) — pozostali schodzą */ naBoisku?: Set<string>;
  /** wchodzący z ławki (profil ciała) — odgrywacz dopasuje ich do slotów schodzących */ nowi?: SkladOdgrywacza[];
  /** udział gospodarzy w posiadaniu w tej minucie wg silnika (m.staty.posD/posN) — podział podań obiegowych */ pos?: number;
  /** udział gospodarzy w posiadaniu od początku meczu wg silnika — sprzężenie: czas przy piłce w 3D zbliża się do silnika */ posMeczu?: number;
  /** futsal: faule akumulowane w połowie [dom, gość] wg silnika — od 6. faulu rzut wolny bez muru (DFKSAF, Przepis 13) */ fauleAkum?: [number, number];
}

/** MODEL: sędzia/asystent — profil ruchu (FIFA: test sprawności sędziów elity; prędkość maks. ok. 30 km/h) */
const PROFIL_SEDZIEGO: ProfilCiala = { masa: 76, wzrost: 182, szyb: 62, przysp: 60, zwin: 55, sila: 50, rown: 60, wytrz: 80, skocz: 40 };
type Zadanie =
  | { r: "kopnij"; kto: string; cel: V3; T?: number; /** mnożnik czasu zagrania i wysokość łuku — czas liczony z RZECZYWISTEJ odległości */ jT?: number; h?: number; v?: number; krec?: number; rot?: number; ziemia?: boolean; odbiorca?: string; obieg?: boolean; strzal?: PlanOdcinka["strzal"]; nast?: string; i: number }
  | { r: "prowadz"; kto: string; cel: [number, number]; i: number }
  | { r: "przerwa"; s: number; typ?: RodzajZdarzenia3D; kto?: string; gdzie?: [number, number]; i: number; krotko?: boolean }
  | { r: "obieg"; ile: number; sd: Strona };

export const XM = (x: number) => (x / 100 - 0.5) * BOISKO.dl;
export const ZM = (y: number) => (y / 100 - 0.5) * BOISKO.sz;
let HX = 0;
zmianaBoiska(() => { HX = BOISKO.dl / 2; });
const kl = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);
const SFG = new Set(["rozny", "wolny", "karny", "aut"]);
/** SFG z cięciem kamery na ujęcie stałego fragmentu (aut — gra szybka, bez cięcia). */
const USTAW_SFG = new Set(["rozny", "wolny", "karny"]);
/** MODEL: rzut wolny w zasięgu strzału [m od środka bramki] — kamera nisko za wykonawcą i odległość na ekranie (scena), cięcie. */
export const ZASIEG_WOLNEGO = 35;
/** Odległość rzutu wolnego drużyny `sd` z miejsca (x, z) do środka bramki rywala (gospodarze atakują +x w układzie rdzenia). */
export const odlegloscWolnego = (x: number, z: number, sd: Strona) => Math.hypot((sd === 0 ? 1 : -1) * BOISKO.dl / 2 - x, z);
/** MODEL: czas przerwy w grze przed stałym fragmentem [s] (tryb pełny / skrót). */
const PRZERWA: Record<string, [number, number]> = { rozny: [28, 2.5], wolny: [30, 2.5], karny: [60, 3], aut: [14, 1.2], gol: [55, 4], wznowienie: [22, 1.5], faul: [18, 1.8], spalony: [20, 1.6] };

/** Prędkość strzału w 3D z prędkości z silnika (engine/silnikSymulacja/fizykaZagran: do 34 m/s). MODEL skalowany tak, by
 *  najmocniejsze uderzenie = górna granica testów maksymalnego uderzenia podbiciem (104–112 km/h: Sporis i in. 2007,
 *  Rađa i in. 2019) → 34 m/s ↦ 31 m/s. Oficjalnych pomiarów prędkości strzałów w meczach brak (KROK 0, raport sesji 4). */
export const vStrzalu3D = (v: number) => v * (31 / 34);

export class Odgrywacz {
  readonly ciala = new Map<string, Cialo>();
  readonly druzyny: [StanDruzynyAI, StanDruzynyAI];
  pilka: StanPilki = nowaPilka();
  /** kto prowadzi piłkę (kontrola przy nodze / w rękach bramkarza) */ przy: string | null = null;
  /** ostatni kontakt (drużyna) — posiadanie */ ostSd: Strona | null = null;
  zdarzenia: Zdarzenie3D[] = [];
  /** podania [drużyna] = [próby, celne] (celne: przyjął kolega); faule liczone przez silnik (plan minuty) */
  podania: [[number, number], [number, number]] = [[0, 0], [0, 0]]; faule: [number, number] = [0, 0];
  /** zawodnicy na boisku (ciała aktywne) — zmiany i czerwone kartki zdejmują ciało z boiska */
  readonly aktywni = new Set<string>();
  readonly zeszli: Cialo[] = [];
  t = 0; czasMinuty = 0;
  /** od kiedy obecna strona ma piłkę [s] (przejścia: kontratak / kontrpressing — AI sesji 6) */ posiadanieOd = 0;
  /** decyzja zawodnika z piłką z AI zewnętrznego (podanie / długie / wybicie) — używana przy podaniach obiegowych; wynik akcji
   *  z sekwencji silnika (strzał, gol, strata) zostaje w silniku */ private decyzjaNosiciela: { kto: string; doKogo?: string; cel: [number, number]; tor: string; t: number } | null = null;
  private ostSdPop: Strona | null = null; private obiegDlugi = false;
  /** czas posiadania [s] wg drużyny (piłka w grze) i czas piłki w grze */
  posiadanie: [number, number] = [0, 0]; wGrze = 0;
  /** sterowany zawodnik i wejście z joysticka (kierunek × siła 0..1) — AI go nie rusza */
  sterowany: string | null = null; joy: [number, number] = [0, 0]; sprint = false;
  private zadania: Zadanie[] = [];
  /** Cel najbliższego zagrania z kolejki w przerwie przed stałym fragmentem (rożny, wolny) — znacznik miejsca dośrodkowania w scenie. */
  get celSfg(): [number, number] | null {
    if (this.stoi <= 0 || !this.sfgAkt || (this.sfgAkt.rodzaj !== "rozny" && this.sfgAkt.rodzaj !== "wolny")) return null;
    const z = this.zadania.find((x) => x.r === "kopnij") as Extract<Zadanie, { r: "kopnij" }> | undefined; return z ? [z.cel[0], z.cel[2]] : null;
  }
  private lot: { odbiorca?: string; cel: V3; T: number; t0: number; strzal?: PlanOdcinka["strzal"]; nast?: string; kopnal: string; obieg?: boolean } | null = null;
  /** sędziowie (S, A1, A2, T) — ciała ruchu, intencje z AI sędziów (gest, gwizdek), stan VAR; puste bez `aiSedziow` */
  /** AI sesji 6: kto woła o piłkę (akcja „wolaPilke”) → czas ostatniego wołania — gest ręki w scenie */ readonly wolaPilke = new Map<string, number>();
  readonly sedziowie = new Map<string, Cialo>(); intencjeSedziow = new Map<string, IntencjaSedziego>(); varSedziow: StanVar | undefined;
  /** chwila startu bieżącej minuty silnika [s] (kontekst minuty dla AI sędziów: VAR, korzyść, zmiany) */ tMinuty = 0;
  /** stały fragment z cięciem kamery (rożny, wolny, karny): przy pierwszym ticku AI zawodnicy stają od razu na celach AI (mur,
   *  pole karne) — czas ustawiania ukryty cięciem, jak w transmisji (PLAN_MECZ3D pkt 18–20); skrót bez dobiegania przez przerwę */ private ustawSfg = false;
  /** wykonawca rzutu karnego w przerwie przed strzałem (stoi na rozbiegu) */ private karnyKto: string | null = null;
  /** bieżący stały fragment (do wznowienia) — migawka AI: przepis */ private sfgAkt: { rodzaj: string; sd: Strona | undefined; miejsce: [number, number]; krotko?: boolean; posredni?: boolean } | null = null;
  /** po golu: kto rozpoczyna — ustawienie do wznowienia na końcu przerwy (2.1.26) */ wznowPoGolu: Strona | null = null;
  /** cieszynka strzelca po golu (scena gra klip, gdy strzelec dobiegł) */ cieszy: { kto: string; id3d: number; od: number; do: number; /** wariant (samolot, cisza, skromnie) */ wariant?: string; /** false — kontaktowy gol: koledzy wracają na pozycje */ koledzy?: boolean } | null = null;
  /** wybór wznowienia bramkarza gracza (krótko / długo) — do migawki AI, ważny, dopóki ten bramkarz ma piłkę */ private zamiarBramkarza: "krotko" | "dlugo" | null = null;
  private przygot = 0; private stoi = 0; private aiT = 0; private los: Los; private warunki: WarunkiLotu;
  private plan: PlanMinuty | null = null; private wejscie: WejscieMinuty | null = null;
  private stronaId = new Map<string, Strona>();
  /** Pojedynek główkowy (rdzen/glowka — warstwa ruchu i obrazu): zwycięzca = odbiorca lotu z silnika, rywal z kosztu wyskoku,
   *  wybicie tak, by szczyt wyskoku wypadł w przewidzianej chwili przyjęcia. Wysokość ciał nie wchodzi do decyzji rdzenia. */
  glowka: PojedynekGlowkowy | null = null;
  /** ostatni kontakt piłki z głową (scena: piłka z czoła opada do nóg — rdzeń trzyma ją od razu przy nodze) */ ostGlowka: { kto: string; t: number; p: V3; y: number } | null = null;
  /** liczniki (laboratorium): pojedynki, z rywalem w powietrzu, kontakty głową, suma |chwila kontaktu − szczyt| [s], suma |czoło − piłka| [m] */
  statGlowek = { pojedynki: 0, wyskoki: 0, dwaWPowietrzu: 0, kontakty: 0, bladSzczytu: 0, bladWys: 0 };
  private profilGlowki = new Map<string, ProfilGlowki>();
  constructor(readonly o: OpcjeOdgrywacza) {
    this.los = new Los(o.ziarno);
    this.warunki = { naw: o.podloze ?? nawierzchnia(o.pogoda ?? {}), wiatr: o.pogoda?.wiatr }; // parkiet / piasek z profilu dyscypliny
    const dr: [StanDruzynyAI, StanDruzynyAI] = [{ zaw: [], kier: 1, linia: -20 }, { zaw: [], kier: -1, linia: 20 }];
    for (const z of o.sklady) {
      const c = noweCialo(z.id, z.sd, z.bramkarz, z.profil, [0, 0]); this.dodajProfilGlowki(z);
      this.ciala.set(z.id, c); this.stronaId.set(z.id, z.sd); this.aktywni.add(z.id); dr[z.sd].zaw.push({ c, slot: z.slot });
    }
    this.druzyny = dr;
    this.ustawDoWznowienia(0);
  }

  /** Ustawienie do rozpoczęcia (Przepis 8): wszyscy na własnej połowie, piłka na środku. */
  ustawDoWznowienia(rozpoczyna: Strona) {
    for (const d of this.druzyny) for (const z of d.zaw) {
      const c = z.c;
      // ustawienie do rozpoczęcia jak w transmisji: zwarty blok (obrońcy ok. 22 m, pomocnicy ok. 10–14 m, napastnicy przy linii
      // środkowej) — w kadrze głównym (≈ 40 m szerokości) widać 10–12 zawodników (FILMY_ANALIZA W1)
      // małe boisko (futsal 40 × 20, plaża 37 × 28 — profil dyscypliny): to samo ustawienie w skali boiska (11 × 11: skala 1, bez zmian)
      const skX = HX / 52.5, skZ = BOISKO.sz / 68;
      const gl = this.slotGl(z.slot), x = c.bramkarz ? -d.kier * (HX - 1) : -d.kier * Math.max(1.2, 1.2 + (1 - (gl - 19) / 57) * 21 * skX);
      let zz = d.kier * ((this.slotBok(z.slot) - 50) / 50) * 24 * skZ; // goście: obrót o 180° (lewy obrońca po swojej lewej)
      // Przepis 8 (G57, 2.1.27): drużyna, która NIE rozpoczyna — co najmniej 9,15 m od piłki (poza kołem środkowym; mniejsze boisko
      // w skali), na własnej połowie; dotąd jej napastnicy stali 1,2 m od linii środkowej w kole, obok piłki
      let xx = x; if (d !== this.druzyny[rozpoczyna] && !c.bramkarz) { const R = 9.4 * skX, dd = Math.hypot(xx, zz);
        if (dd < R) { const k = R / Math.max(dd, 0.01); xx *= k; zz *= k; if (Math.sign(xx) !== -d.kier) { xx = -d.kier * Math.abs(xx); } } }
      c.p = [xx, zz]; c.v = [0, 0]; c.cel = [xx, zz]; c.celV = 0;
    }
    this.pilka = nowaPilka(0, 0);
    // rozpoczęcie gry (Przepis 8, G6-47): w przerwie przed wznowieniem AI dostaje przepis — wszyscy na własnej połowie, rywale poza kołem
    this.sfgAkt = { rodzaj: "wznowienie", sd: rozpoczyna, miejsce: [0, 0] };
    const nap = this.druzyny[rozpoczyna].zaw.find((z) => z.slot === "NAP") ?? this.druzyny[rozpoczyna].zaw[10];
    if (nap) { nap.c.p = [-this.druzyny[rozpoczyna].kier * 0.6, 0]; this.przy = nap.c.id; this.ostSd = rozpoczyna; }
  }
  private slotGl(s: PozycjaSzczegolowa) { return ({ BR: 3, LO: 21, SO: 19, PO: 21, LWA: 30, PWA: 30, DP: 34, SP: 46, LP: 48, PP: 48, OP: 60, LS: 68, PS: 68, NAP: 76, DN: 66 } as const)[s] ?? 40; }
  private slotBok(s: PozycjaSzczegolowa) { return ({ BR: 50, LO: 14, SO: 50, PO: 86, LWA: 10, PWA: 90, DP: 50, SP: 50, LP: 14, PP: 86, OP: 50, LS: 14, PS: 86, NAP: 50, DN: 50 } as const)[s] ?? 50; }

  sd(id?: string): Strona | undefined { return id ? this.stronaId.get(id) : undefined; }

  /** Nowa minuta silnika: plan zagrań i kolejka zadań. */
  minuta(w: WejscieMinuty) {
    if (this.wznowPoGolu !== null) { const rz = this.wznowPoGolu; this.wznowPoGolu = null; this.ustawDoWznowienia(rz); } // minuta przed końcem przerwy po golu — ustawienie od razu
    this.tMinuty = this.t;
    this.wejscie = w; this.czasMinuty = 0; this.los = new Los(`${this.o.ziarno}|${w.klucz}`);
    // zmiany i czerwone kartki: schodzący znika z boiska (ciało zostaje w statystykach), wchodzący przejmuje jego slot
    if (w.naBoisku) for (const d of this.druzyny) for (let k = d.zaw.length - 1; k >= 0; k--) {
      const z = d.zaw[k]; if (w.naBoisku.has(z.c.id)) continue;
      const nowy = w.nowi?.find((n) => n.sd === z.c.sd && !this.ciala.has(n.id) && (n.bramkarz === z.c.bramkarz));
      d.zaw.splice(k, 1); this.aktywni.delete(z.c.id); this.zeszli.push(z.c); this.ciala.delete(z.c.id); if (this.przy === z.c.id) this.przy = null;
      if (nowy) {
        const c = noweCialo(nowy.id, nowy.sd, nowy.bramkarz, nowy.profil, [0, BOISKO.sz / 2 - 0.5]); this.dodajProfilGlowki(nowy);
        this.ciala.set(c.id, c); this.stronaId.set(c.id, c.sd); this.aktywni.add(c.id); d.zaw.push({ c, slot: z.slot });
      }
    }
    // wejście bez schodzącego (hala / plaża: rezerwowy po osłabieniu — Przepis 3 futsalu); w 11 × 11 nowi zawsze zastępują schodzących
    if (w.naBoisku && w.nowi) for (const n of w.nowi) if (!this.ciala.has(n.id) && w.naBoisku.has(n.id)) {
      const c = noweCialo(n.id, n.sd, n.bramkarz, n.profil, [0, BOISKO.sz / 2 - 0.5]); this.dodajProfilGlowki(n);
      this.ciala.set(c.id, c); this.stronaId.set(c.id, c.sd); this.aktywni.add(c.id); this.druzyny[n.sd].zaw.push({ c, slot: n.slot });
    }
    if (w.blok) { this.druzyny[0].blok = w.blok.dom; this.druzyny[1].blok = w.blok.gosc; }
    const SD = (id?: string) => { const s = this.sd(id); return s === undefined ? undefined : s === 0 ? "dom" as const : "gosc" as const; };
    this.plan = planMinuty({ klucz: w.klucz, sek: w.sek, sd: SD, br: (id) => !!id && !!this.ciala.get(id)?.bramkarz, delta: w.delta, kartki: w.kartki });
    this.faule[0] += this.plan.faulyLiczone[0]; this.faule[1] += this.plan.faulyLiczone[1];
    this.zadania = [];
    const sek = w.sek; if (!sek.length) return;
    // obieg przed akcją (tryb pełny: do wypełnienia minuty; skrót: najwyżej 1). Podział między drużyny wg posiadania
    // z silnika w tej minucie; zmiana drużyny = przechwyt podania (podanie niecelne). Ostatnia faza: drużyna z początku sekwencji.
    const czasSek = this.szacujCzas(sek);
    const budzet = this.o.tryb === "pelny" ? 60 * (this.o.efektywny ?? 0.72) - czasSek : 3;
    // MODEL (laboratorium 40 meczów vs EK: 814 ± 160 podań / mecz): podanie obiegowe co ~5,4 s czasu gry (4,8 s dawało 967–982)
    const ile = this.o.tryb === "pelny" ? Math.max(0, Math.round(budzet / 5.4)) : 0;
    const sd0 = this.sd(sek[0].nosnik) ?? this.ostSd ?? 0, teraz = this.ostSd ?? sd0;
    // udział gospodarzy w podaniach obiegowych z posiadania silnika w minucie, wyostrzony ×1,6 (MODEL): przechwyty i wybicia w 3D
    // spłaszczały posiadanie meczu (> 60% w 22–25% meczów vs 56 ± 25 FIFA)
    // sprzężenie z posiadaniem meczu (jeden organizm, G6-70): różnica skumulowana silnik − 3D przesuwa podział (×2, MODEL) —
    // przechwyty i wybicia w fizyce nie rozjeżdżają już posiadania meczu w 3D od wyniku silnika
    const p3 = this.posiadanie[0] + this.posiadanie[1] > 30 ? this.posiadanie[0] / (this.posiadanie[0] + this.posiadanie[1]) : undefined;
    const korekta = w.posMeczu !== undefined && p3 !== undefined ? 2 * (w.posMeczu - p3) : 0;
    const udz = w.pos === undefined ? kl(0.5 + korekta, 0.05, 0.95) : kl(0.5 + (w.pos - 0.5) * 1.6 + korekta, 0.05, 0.95), ileD = Math.round(ile * udz), ileG = ile - ileD;
    const fazy: { sd: Strona; ile: number }[] = [];
    const ileS = (s: Strona) => (s === 0 ? ileD : ileG), inna = (s: Strona) => (1 - s) as Strona;
    if (teraz === sd0) { const p1 = Math.floor(ileS(sd0) / 2); fazy.push({ sd: sd0, ile: p1 }, { sd: inna(sd0), ile: ileS(inna(sd0)) }, { sd: sd0, ile: ileS(sd0) - p1 }); }
    else fazy.push({ sd: teraz, ile: ileS(teraz) }, { sd: sd0, ile: ileS(sd0) });
    for (const f of fazy) if (f.ile > 0) this.zadania.push({ r: "obieg", ile: f.ile, sd: f.sd });
    // tryb skrótu (mecz z grą, zegar 12–15× szybciej — FILMY_ANALIZA §7.1): grany jest decydujący fragment minuty —
    // od dwóch zagrań przed pierwszym zdarzeniem (strzał, faul, stały fragment, spalony), a minuta bez zdarzeń to ostatnie
    // 1–2 zagrania. Wszystkie strzały i zdarzenia z silnika zostają (parytet 140), pominięte są tylko podania w środku pola.
    let k0 = 0;
    if (this.o.tryb === "skrot") {
      let pierwsze = -1;
      for (let i = 1; i < sek.length; i++) if (this.plan.odcinki[i].strzal || sek[i].zdarzenie || sek[i - 1].zdarzenie) { pierwsze = i; break; }
      k0 = pierwsze >= 0 ? Math.max(0, pierwsze - 1) : Math.max(0, sek.length - 2);
    }
    // skrót, minuta bez zdarzeń: jedno podanie (≤ 25 m) w stronę miejsca, w którym silnik kończy minutę, do zawodnika,
    // który ma piłkę na końcu minuty (posiadanie zgodne z silnikiem); zegar biegnie 12–15× szybciej niż gra
    if (this.o.tryb === "skrot" && k0 === Math.max(0, sek.length - 2) && !sek.some((p, i) => i > 0 && (p.zdarzenie || this.plan!.odcinki[i].strzal))) {
      const ost = sek[sek.length - 1], tx = XM(ost.x), tz = ZM(ost.y), bx = this.pilka.p[0], bz = this.pilka.p[2], dd = Math.hypot(tx - bx, tz - bz), k = dd > 25 ? 25 / dd : 1;
      if (ost.nosnik && this.ciala.has(ost.nosnik) && ost.nosnik !== this.przy) this.zadania.push({ r: "kopnij", kto: "?", cel: [bx + (tx - bx) * k, R, bz + (tz - bz) * k], ziemia: true, odbiorca: ost.nosnik, i: sek.length - 1 });
      return;
    }
    // przejście do początku (granego fragmentu) sekwencji
    const p0 = sek[k0];
    // wznowienie (wolny, rożny, aut, karny): piłka jest poza grą — ustawiana na miejscu wznowienia, bez podania przejściowego
    if (p0.nosnik && p0.nosnik !== this.przy && !(p0.zdarzenie && SFG.has(p0.zdarzenie))) this.zadania.push({ r: "kopnij", kto: "?", cel: [XM(p0.x), R, ZM(p0.y)], ziemia: true, odbiorca: p0.nosnik, i: k0 });
    if (p0.zdarzenie && SFG.has(p0.zdarzenie)) this.przerwaSfg(p0.zdarzenie, p0.nosnik, [XM(p0.x), ZM(p0.y)], k0, w.klucz, sek[k0 + 1]);
    for (let i = k0 + 1; i < sek.length; i++) {
      const a = sek[i - 1], b = sek[i], od = this.plan.odcinki[i];
      const kto = a.nosnik ?? "?";
      const cel: V3 = [XM(b.x), R + Math.max(0, b.hk ?? 0), ZM(b.y)];
      if (od.rodzaj === "prowadzenie") this.zadania.push({ r: "prowadz", kto, cel: [cel[0], cel[2]], i });
      else if (od.strzal) {
        this.zadania.push({ r: "kopnij", kto, cel: this.celStrzalu(b, od), v: vStrzalu3D(b.fiz?.v ?? 24 + 6 * od.jitter), krec: (b.fiz?.k ?? od.krec * 0.3) * 9, rot: b.fiz?.t ? b.fiz.t * 6 : 0, strzal: od.strzal, nast: sek[i + 1]?.nosnik, i });
      } else {
        const d = Math.hypot(cel[0] - XM(a.x), cel[2] - ZM(a.y)), h = Math.max(b.h ?? 0, 0);
        const gora = od.rodzaj === "dlugie" || od.rodzaj === "dosrodkowanie" || h >= 1.2;
        void d;
        this.zadania.push({ r: "kopnij", kto, cel: gora ? cel : [cel[0], R, cel[2]], jT: 0.9 + 0.2 * od.jitter, h, ziemia: !gora, krec: gora ? od.krec * (od.rodzaj === "dosrodkowanie" ? 6 : 2) : 0, rot: gora ? -4 : 0, odbiorca: b.nosnik, i });
      }
      if (b.zdarzenie && (SFG.has(b.zdarzenie) || b.zdarzenie === "faul" || b.zdarzenie === "spalony"))
        this.przerwaSfg(b.zdarzenie, b.nosnik, [XM(b.x), ZM(b.y)], i, w.klucz, sek[i + 1]);
      if (od.strzal?.wynik === "gol") this.zadania.push({ r: "przerwa", s: this.przerwa("gol"), typ: "gol", i });
    }
  }
  /** Przerwa na stały fragment; rożny „krótko” (plan SFG): wykonawca gra z najbliższym kolegą klepkę (krótko i z powrotem), potem
   *  dośrodkowanie z sekwencji silnika — wynik i autor zagrań bez zmian. G6-30: udział krótkich ~18% (Premier League). */
  private przerwaSfg(typ: string, kto: string | undefined, gdzie: [number, number], i: number, klucz: string, nast?: PunktAkcji) {
    const sd = this.sd(kto);
    // silnik już rozegrał krótko (sesja 6: krotkiRoznyLive w sekwencji — pierwsze zagranie < 15 m) → bez drugiej klepki w 3D
    const silnikKrotko = typ === "rozny" && !!nast && Math.hypot(XM(nast.x) - gdzie[0], ZM(nast.y) - gdzie[1]) < 15;
    const krotko = typ === "rozny" && (silnikKrotko || (!!kto && sd !== undefined && !!this.o.rozegranieRoznego?.(sd, `${klucz}|${i}`)));
    this.zadania.push({ r: "przerwa", s: this.przerwa(typ), typ: typ as RodzajZdarzenia3D, kto, gdzie, i, ...(krotko ? { krotko } : {}) });
    if (!krotko || !kto || silnikKrotko) return;
    const kol = [...this.ciala.values()].filter((c) => c.sd === sd && c.id !== kto && !c.bramkarz && this.aktywni.has(c.id))
      .sort((a, b) => Math.hypot(a.p[0] - gdzie[0], a.p[1] - gdzie[1]) - Math.hypot(b.p[0] - gdzie[0], b.p[1] - gdzie[1]))[0];
    if (!kol) return;
    const sx = Math.sign(gdzie[0]) || 1, sz = Math.sign(gdzie[1]) || 1;
    const k1: V3 = [gdzie[0] - sx * 7, R, gdzie[1] - sz * 3], k2: V3 = [gdzie[0] - sx * 2.5, R, gdzie[1] - sz * 4.5];
    this.zadania.push({ r: "kopnij", kto, cel: k1, ziemia: true, jT: 1, odbiorca: kol.id, i });
    this.zadania.push({ r: "kopnij", kto: kol.id, cel: k2, ziemia: true, jT: 1, odbiorca: kto, i });
  }
  private przerwa(z: string) { const p = PRZERWA[z] ?? [10, 1.5]; return this.o.tryb === "pelny" ? p[0] : p[1]; }
  private szacujCzas(sek: readonly PunktAkcji[]) {
    let t = 0; for (let i = 1; i < sek.length; i++) { const a = sek[i - 1], b = sek[i]; t += czasZagrania(Math.hypot(XM(b.x) - XM(a.x), ZM(b.y) - ZM(a.y)), b.h ?? 0, false, 0) + 0.6; if (b.zdarzenie && PRZERWA[b.zdarzenie]) t += this.przerwa(b.zdarzenie); }
    return t;
  }
  /** Cel strzału wg wyniku z silnika (gol w światło bramki; obrona — w zasięg bramkarza; słupek; obok/nad; mur). */
  private celStrzalu(b: PunktAkcji, od: PlanOdcinka): V3 {
    const strona = b.x > 50 ? 1 : -1, xl = strona * (HX + 0.4), zEng = ZM(b.y), w = od.strzal!.wynik, j = od.jitter;
    const ZB = BRAMKA.szer / 2;
    if (w === "gol" || w === "spalony") return [xl, kl((b.hk ?? 0.4 + 1.3 * j) + R, R, 2.05), kl(zEng, -ZB + 0.35, ZB - 0.35)];
    if (w === "obrona") return [strona * (HX - 0.3), R + 0.3 + 1.2 * j, kl(zEng, -ZB + 0.8, ZB - 0.8) * 0.6];
    if (w === "slupek") return [strona * (HX + 0.05), R + 0.4 + 1.6 * j, (j < 0.5 ? -1 : 1) * (ZB + 0.06)];
    if (w === "obok") return j < 0.35 ? [strona * (HX + 1), 2.9 + j, kl(zEng, -ZB, ZB)] : [strona * (HX + 1), R + 0.3 + j, (zEng >= 0 ? 1 : -1) * (ZB + 0.6 + 2.2 * j)];
    return [XM(b.x), R + 1.2, zEng]; // mur
  }

  /** Czy minuta rozegrana (kolejka pusta, piłka nie w locie, bez przerwy). */
  get gotowa() { return this.zadania.length === 0 && !this.lot && this.stoi <= 0 && (this.o.tryb !== "pelny" || this.czasMinuty >= 60 || !this.wejscie?.sek.length); }

  /** Krok symulacji [s]. Krok stały (1/60) — wołać tyle razy, ile trzeba (scena: akumulator czasu). */
  krok(dt: number) {
    this.t += dt; this.czasMinuty += dt;
    this.aiT -= dt;
    if (this.aiT <= 0) { this.aiT = 0.1; this.tickAI(); }
    if (this.stoi > 0) { this.stoi -= dt; if (this.stoi <= 0 && this.wznowPoGolu !== null) { const rz = this.wznowPoGolu; this.wznowPoGolu = null; this.ustawDoWznowienia(rz); } } else this.wykonaj(dt);
    // tryb pełny: minuta silnika trwa 60 s — reszta minuty to przerwa w grze (piłka poza grą)
    if (this.o.tryb === "pelny" && this.zadania.length === 0 && !this.lot && this.stoi <= 0 && this.czasMinuty < 60) this.stoi = 60 - this.czasMinuty;
    // sterowany zawodnik: joystick
    if (this.sterowany) {
      const c = this.ciala.get(this.sterowany);
      if (c && (this.joy[0] || this.joy[1])) {
        // gałka (gracz 29.12): od połowy wychylenia pełny sprint, mniej — prowadzenie proporcjonalne (do 68%); próg jak hud/Sterowanie.PROG_SPRINTU
        const w = Math.min(1, Math.hypot(this.joy[0], this.joy[1])), tempo = this.sprint || w >= 0.5 ? 1 : w < 0.08 ? 0 : 0.68 * ((w - 0.08) / 0.42) ** 0.85 + 0.06;
        c.cel = [c.p[0] + (this.joy[0] / (w || 1)) * 6, c.p[1] + (this.joy[1] / (w || 1)) * 6]; c.celV = c.vMax * tempo;
      }
      else if (c && this.przy !== c.id && !this.lotDo(c.id)) { c.cel = [c.p[0], c.p[1]]; c.celV = 0; }
    }
    this.akcjeWToku(dt);
    this.krokGlowki();
    if (this.ostSd !== this.ostSdPop) { this.ostSdPop = this.ostSd; this.posiadanieOd = this.t; }
    for (const c of this.ciala.values()) krokCiala(c, dt);
    for (const [id, c] of this.sedziowie) { krokCiala(c, dt); const p = this.intencjeSedziow.get(id)?.ruch.patrz; if (p) { const dx = p[0] - c.p[0], dz = p[1] - c.p[1], n = Math.sqrt(dx * dx + dz * dz); if (n > 0.5) obrocKu(c, dx / n, dz / n, Math.min(1, 6 * dt)); } }
    for (const s of kolizje([...this.ciala.values()], dt)) if (s.dv > 2.2) this.zd({ typ: "starcie", kto: s.wygral });
    this.krokPilkiZKontrola(dt);
    if (this.stoi <= 0) { this.wGrze += dt; if (this.ostSd !== null) this.posiadanie[this.ostSd] += dt; }
  }
  private lotDo(id: string) { return this.lot?.odbiorca === id; }

  private tickAI() {
    const syt: SytuacjaAI = { t: this.t, pilka: [this.pilka.p[0], this.pilka.p[2]], posiada: this.ostSd, przy: this.przy ?? undefined, wolni: new Set(this.sterowany ? [this.sterowany] : []) };
    if (this.lot?.odbiorca) { syt.odbiorca = this.lot.odbiorca; syt.celPodania = [this.lot.cel[0], this.lot.cel[2]]; syt.czasDoCelu = Math.max(0.1, this.lot.T - (this.t - this.lot.t0)); }
    const z = this.zadania[0];
    if (z && z.r === "kopnij" && z.odbiorca && !this.lot) { syt.odbiorca = z.odbiorca; syt.celPodania = [z.cel[0], z.cel[2]]; syt.czasDoCelu = (z.T ?? 1.5) + 0.5; }
    // kolejni odbiorcy z kolejki zadań (do 3 zagrań naprzód) zaczynają wybieganie na swoje miejsca — czas do zagrania szacowany
    const wyb = new Map<string, [number, number, number]>(); let tNap = 0.4;
    for (const z of this.zadania.slice(0, 5)) {
      if (z.r === "przerwa") break;
      if (z.r === "kopnij") { tNap += (z.jT ?? 1) * 1.2 + 0.3; if (z.odbiorca && z.odbiorca !== syt.odbiorca && !wyb.has(z.odbiorca)) wyb.set(z.odbiorca, [z.cel[0], z.cel[2], tNap]); }
      else if (z.r === "prowadz") tNap += 1.2;
      if (wyb.size >= 3) break;
    }
    syt.wybiegi = wyb;
    krokAI(this.druzyny, syt);
    if (this.o.ai) this.aiZewnetrzne(syt);
    if (this.stoi > 0 && this.sfgAkt?.rodzaj === "karny") this.przepisKarnego();
    else if (this.stoi > 0 && this.sfgAkt?.rodzaj === "dfksaf" && this.karnyKto) { const c = this.ciala.get(this.karnyKto); if (c) { c.cel = [c.p[0], c.p[1]]; c.celV = 0; } } // 2.1.24: wykonawca rzutu z 10 m stoi na rozbiegu
    if (this.ustawSfg) { this.ustawSfg = false; this.ustawNaCelach(); }
    if (this.cieszy && this.t < this.cieszy.do) this.biegCieszynki(this.cieszy);
    if (this.o.aiSedziow) this.tickSedziow();
    for (const d of this.druzyny) d.linia = liniaSpalonego(d);
  }

  /** Punkt karny od linii bramkowej [m]: 11 × 11 — IFAB Przepis 1 (11 m); futsal 6 m, plaża 9 m (Przepis 1 obu dyscyplin). */
  private punktKarny() { return this.o.dyscyplina === "futsal" ? 6 : this.o.dyscyplina === "plaza" ? 9 : LINIE.punktKarny; }
  /** Rzut karny do wykonania (Przepis 14): wykonawca z silnika na rozbiegu, bramkarz broniących na linii bramkowej między słupkami,
   *  pozostali za punktem, poza polem karnym i ≥ 9,15 m od punktu (11 × 11; hala i plaża — AI sesji 6, engine/aiZawodnika3d/hala). */
  private przepisKarnego() {
    const sd = this.sfgAkt?.sd; if (sd === undefined) return;
    const sx = this.druzyny[sd].kier, xp = sx * (HX - this.punktKarny());
    for (const c of this.ciala.values()) {
      if (!this.aktywni.has(c.id)) continue;
      if (c.id === this.karnyKto) { c.cel = [c.p[0], c.p[1]]; c.celV = 0; continue; } // rozbieg ustawiony przy gwizdku
      if (c.bramkarz && c.sd !== sd) { if (Math.abs(c.p[0] - sx * (HX - 0.3)) > 0.3) { c.p = [sx * (HX - 0.3), kl(c.p[1], -1, 1)]; c.v = [0, 0]; } c.cel = [sx * (HX - 0.3), 0]; c.celV = 0; obrocKu(c, -sx, 0, 1); continue; }
      if (this.o.dyscyplina || c.bramkarz) continue;
      const lin = sx * (HX - LINIE.karne - 1); // za linią pola karnego
      let [x, z] = c.cel; if (sx * x > sx * lin) x = lin;
      const d = Math.hypot(x - xp, z); if (d < KARNY_ODLEGLOSC_M + 0.3) { const k = (KARNY_ODLEGLOSC_M + 0.3) / (d || 1); x = xp + (x - xp) * k; z = (z || 0.5) * k; if (sx * x > sx * lin) x = lin; }
      c.cel = [x, kl(z, -BOISKO.sz / 2 + 1, BOISKO.sz / 2 - 1)];
    }
  }
  /** Cięcie na stały fragment: zawodnicy (poza wykonawcą i sterowanym) od razu na celach AI, przodem do piłki. */
  private ustawNaCelach() {
    const [bx, bz] = [this.pilka.p[0], this.pilka.p[2]];
    for (const c of this.ciala.values()) {
      if (!this.aktywni.has(c.id) || c.id === this.przy || c.id === this.karnyKto || c.id === this.sterowany) continue;
      const p0 = c.p; c.p = [kl(c.cel[0], -HX - 1, HX + 1), kl(c.cel[1], -BOISKO.sz / 2 - 1, BOISKO.sz / 2 + 1)]; c.v = [0, 0];
      c.dystans += Math.hypot(c.p[0] - p0[0], c.p[1] - p0[1]); // droga przebiegnięta poza kadrem (trucht na pozycję) — statystyka jak w raportach
      const dx = bx - c.p[0], dz = bz - c.p[1], n = Math.hypot(dx, dz); if (n > 0.5) obrocKu(c, dx / n, dz / n, 1);
    }
  }

  private krokPilkiZKontrola(dt: number) {
    const p = this.pilka;
    if (this.przy) {
      const c = this.ciala.get(this.przy)!;
      if (c.bramkarz && this.lot === null && Math.abs(c.p[0]) > HX - 17 && this.zadania[0]?.r !== "prowadz") { p.p = [c.p[0] + c.h[0] * 0.3, 1.0, c.p[1] + c.h[1] * 0.3]; p.v = [c.v[0], 0, c.v[1]]; return; } // w rękach
      // prowadzenie: piłka ~0,6 m przed zawodnikiem, sprężyna krytycznie tłumiona (dotknięcia co krok — animacja dopasuje kontakt stopy)
      const tx = kl(c.p[0] + c.h[0] * 0.6, -HX + 0.3, HX - 0.3), tz = kl(c.p[1] + c.h[1] * 0.6, -BOISKO.sz / 2 + 0.3, BOISKO.sz / 2 - 0.3);
      const vx = (tx - p.p[0]) * 8 + c.v[0], vz = (tz - p.p[2]) * 8 + c.v[1];
      p.v = [vx, 0, vz]; p.p = [p.p[0] + vx * dt, R, p.p[2] + vz * dt]; p.w = [vz / R, 0, -vx / R]; p.ziemia = true;
      return;
    }
    const k = krokPilki(p, dt, this.warunki);
    // piłka poza boiskiem (nie w bramce): gra stoi, piłka wraca na miejsce następnego zagrania z silnika (cięcie kamery)
    const wBramce = Math.abs(p.p[2]) < BRAMKA.szer / 2 + 0.5 && p.p[1] < BRAMKA.wys + 0.5;
    if ((Math.abs(p.p[0]) > HX + 0.6 && !(wBramce && Math.abs(p.p[0]) < HX + BRAMKA.glebokosc + 0.5)) || Math.abs(p.p[2]) > BOISKO.sz / 2 + 0.6) {
      if (this.lot?.strzal?.wynik === "gol") { if (!wBramce) { this.wymusGol(); return; } }
      else { if (this.lot?.strzal && (this.lot.strzal.wynik === "obok" || this.lot.strzal.wynik === "slupek")) this.zd({ typ: "obok", kto: this.lot.kopnal, sd: this.sd(this.lot.kopnal) }); this.pilkaPozaGra(); return; }
    }
    if (k === "slupek" || k === "poprzeczka") this.zd({ typ: "slupek" });
    // gol: środek piłki za linią w świetle bramki
    if (this.lot?.strzal?.wynik === "gol" && Math.abs(p.p[0]) > HX + R && Math.abs(p.p[2]) < BRAMKA.szer / 2 && p.p[1] < BRAMKA.wys) {
      this.zd({ typ: "gol", kto: this.lot.kopnal, sd: this.sd(this.lot.kopnal) });
      { const kto = this.lot.kopnal, id3d = this.o.cieszynka?.(kto, `${this.wejscie?.klucz ?? ""}|${this.zdarzenia.length}`) ?? 0; this.cieszy = typeof id3d === "number" ? { kto, id3d, od: this.t, do: this.t + 5 } : { kto, id3d: id3d.typ, wariant: id3d.wariant, koledzy: id3d.koledzy, od: this.t, do: this.t + 5 }; }
      this.lot = null;
    }
    if (!this.lot) return;
    const dtl = this.t - this.lot.t0;
    // gwarancja jednego organizmu: strzał, który w silniku jest golem, kończy się golem (rykoszet od słupka, ciało w torze)
    if (this.lot.strzal?.wynik === "gol" && dtl > this.lot.T + 0.35) { this.wymusGol(); return; }
    // przyjęcie: odbiorca blisko piłki (główka do 2,6 m wysokości)
    const odb = this.lot.odbiorca ? this.ciala.get(this.lot.odbiorca) : undefined;
    if (odb && dtl > 0.15) {
      const d = Math.hypot(odb.p[0] - p.p[0], odb.p[1] - p.p[2]);
      // zasięg przyjęcia: noga/klatka ~1,1 m; przy piłce mijającej odbiorcę (wypad, krok w bok) do 2 m — MODEL
      // w trybie skrótu po czasie zagrania odbiorca „wychodzi do piłki” z dalszej odległości (wypad, przyjęcie w biegu)
      const zasieg = (p.p[1] < 1.2 ? 2.0 : 1.3) + (this.o.tryb === "skrot" && dtl > this.lot.T ? 2.5 : 0);
      if (d < zasieg && p.p[1] < 2.6) { odb.p = [odb.p[0] + (p.p[0] - odb.p[0]) * 0.35, odb.p[1] + (p.p[2] - odb.p[1]) * 0.35]; this.przyjmij(odb); return; }
    }
    // strzał: obrona bramkarza / koniec lotu
    if (this.lot.strzal) {
      const w = this.lot.strzal.wynik;
      if (w === "obrona" && Math.abs(p.p[0]) > HX - 1.2) {
        const br = this.lot.nast && this.ciala.get(this.lot.nast)?.bramkarz ? this.ciala.get(this.lot.nast)! : undefined;
        this.zd({ typ: "obrona", kto: br?.id ?? this.lot.nast, kmh: predkosc(p) * 3.6 });
        if (br) { this.przyjmij(br); return; }
        p.v = [-p.v[0] * 0.25, Math.abs(p.v[1]) * 0.3 + 1.5, p.v[2] * 0.3 + (p.p[2] >= 0 ? 4 : -4)]; this.lot = null; // piąstkowanie
        return;
      }
      if (dtl > this.lot.T + (this.o.tryb === "skrot" ? 0.5 : 1.2)) { if (w === "obok") this.zd({ typ: "obok", kto: this.lot.kopnal, sd: this.sd(this.lot.kopnal) }); this.lot = null; return; }
    } else if (!odb && dtl > this.lot.T + 0.3) { this.lot = null; // zagranie bez odbiorcy (wybicie, piłka do linii): dalej toczy się wolna
    } else if (dtl > this.lot.T + 1.6) {
      // nikt nie przyjął w czasie (przeszkoda): najbliższy z drużyny odbiorcy dobiega — przyjęcie z opóźnieniem
      if (odb) { odb.cel = [p.p[0], p.p[2]]; odb.celV = odb.vMax; if (dtl > this.lot.T + 3.5) { odb.p = [p.p[0] - odb.h[0] * 0.5, p.p[2] - odb.h[1] * 0.5]; this.przyjmij(odb); } }
      else this.lot = null;
    }
  }
  /** Gol z silnika, którego fizyka nie domknęła: piłka w siatce przy słupku dalszym od miejsca strzału + zdarzenie „gol”. */
  private wymusGol() {
    const l = this.lot!; const sx = l.cel[0] >= 0 ? 1 : -1;
    this.pilka = nowaPilka(sx * (HX + 1.2), kl(l.cel[2], -BRAMKA.szer / 2 + 0.4, BRAMKA.szer / 2 - 0.4)); this.pilka.p[1] = kl(l.cel[1], R, BRAMKA.wys - 0.3);
    this.zd({ typ: "gol", kto: l.kopnal, sd: this.sd(l.kopnal) }); this.lot = null;
  }

  /** Piłka poza grą bez zdarzenia z silnika (rykoszet, nieudane przyjęcie): krótka przerwa, piłka do wykonawcy następnego
   *  zagrania w miejscu z sekwencji silnika — obraz wraca na tor akcji, wynik się nie zmienia. */
  private pilkaPozaGra() {
    this.lot = null; this.stoi = Math.max(this.stoi, this.o.tryb === "pelny" ? 6 : 0.8);
    const z = this.zadania.find((x) => x.r === "kopnij" || x.r === "prowadz") as Extract<Zadanie, { r: "kopnij" | "prowadz" }> | undefined;
    const sek = this.wejscie?.sek ?? [], pkt = z && z.i >= 1 ? sek[z.i - 1] : undefined;
    const x = pkt ? XM(pkt.x) : kl(this.pilka.p[0], -HX + 1, HX - 1), zz = pkt ? ZM(pkt.y) : kl(this.pilka.p[2], -BOISKO.sz / 2 + 1, BOISKO.sz / 2 - 1);
    this.pilka = nowaPilka(kl(x, -HX + 0.5, HX - 0.5), kl(zz, -BOISKO.sz / 2 + 0.3, BOISKO.sz / 2 - 0.3));
    const kto = z && z.kto !== "?" && this.ciala.has(z.kto) ? z.kto : this.najblizszy(this.pilka.p[0], this.pilka.p[2], this.ostSd);
    const c = this.ciala.get(kto); if (c) { c.p = [this.pilka.p[0] - c.h[0] * 0.5, this.pilka.p[2] - c.h[1] * 0.5]; this.przy = kto; this.ostSd = c.sd; }
  }

  private przyjmij(c: Cialo) {
    const l = this.lot; this.lot = null; this.przy = c.id;
    { const g = this.glowka, pr = this.profilGlowki.get(c.id), y = this.pilka.p[1];
      if (g && l && g.lot === l.t0 && g.zw === c.id && pr && y >= 1.45) { // kontakt głową zwycięzcy (piłka jeszcze w powietrzu)
        this.ostGlowka = { kto: c.id, t: this.t, p: [this.pilka.p[0], y, this.pilka.p[2]], y: c.y };
        const st = this.statGlowek; st.kontakty++;
        if (g.hZw > 0 && g.wybZw >= 0) st.bladSzczytu += Math.abs(this.t - (g.wybZw + Math.sqrt(2 * 9.81 * g.hZw) / 9.81));
        st.bladWys += Math.abs(y - (pr.wzrost / 100) * 0.94 - c.y);
        if (g.rw && g.wybRw >= 0 && (this.ciala.get(g.rw)?.y ?? 0) > 0.05 && c.y > 0.05) st.dwaWPowietrzu++;
      } }
    const sd = this.sd(c.id)!, zm = this.ostSd !== null && this.ostSd !== sd;
    if (l && !l.strzal) { const sk = this.sd(l.kopnal); if (sk !== undefined && sk === sd) this.podania[sk][1]++; }
    this.zd({ typ: zm && l && !l.strzal ? "odbior" : "przyjecie", kto: c.id, sd });
    this.ostSd = sd;
  }

  /** Zbliżające się kopnięcie (strzał / podanie) zawodnika z piłką: za ile sekund padnie kontakt (koniec przygotowania w wykonaj —
   *  czas stały, bez losowania). Tylko odczyt — scena zaczyna zamach klipu tak, by kontakt stopy wypadł w chwili kopnięcia. */
  get zamach(): { kto: string; strzal: boolean; za: number } | null {
    const z = this.zadania[0]; if (this.lot || this.stoi > 0 || !z || z.r !== "kopnij" || !this.przy) return null;
    const kto = z.kto === "?" ? this.przy : z.kto; if (kto !== this.przy) return null;
    return { kto, strzal: !!z.strzal, za: Math.max(0, (z.strzal ? 0.32 : 0.18) - this.przygot) };
  }
  /** Planowana wysokość wyskoku [m] uczestnika bieżącego pojedynku (0 — główka z miejsca / nie uczestniczy) — scena wybiera klip. */
  wyskokGlowki(id: string): number {
    const g = this.glowka, pr = this.profilGlowki.get(id); if (!g || !pr || (id !== g.zw && id !== g.rw)) return 0;
    const w = id === g.zw ? g.hZw : g.hRw; if ((id === g.zw ? g.wybZw : g.wybRw) >= 0) return w;
    return planWyskoku(g.yK, pr, id === g.rw ? "rywal" : g.rw ? "walka" : "sam")?.h ?? 0;
  }
  private dodajProfilGlowki(z: SkladOdgrywacza) { this.profilGlowki.set(z.id, { wzrost: z.profil.wzrost, skocz: z.profil.skocz, czy: z.profil.czy, fiz: z.profil.fiz }); }

  /** Pojedynek główkowy (rdzen/glowka): przewidywanie kontaktu odbiorcy z piłką w locie górą, wybór rywala, wybicia w czasie.
   *  Tylko wysokość ciał (y, vy) — bez zmian położeń w płaszczyźnie, zdarzeń, posiadania i losowań. */
  private krokGlowki() {
    const l = this.lot;
    if (this.glowka && this.t > this.glowka.tK + 1.2) this.glowka = null;
    if (!l || l.strzal || !l.odbiorca || this.przy) return;
    const zw = this.ciala.get(l.odbiorca); if (!zw || zw.bramkarz || zw.blok > 0) return; // bramkarz łapie rękami
    let g = this.glowka && this.glowka.lot === l.t0 ? this.glowka : null;
    if (!g || g.wybZw < 0) {
      const dtl = this.t - l.t0;
      // warunek przyjęcia jak w krokPilkiZKontrola (zasięg nogą / górą, wypad w skrócie po czasie zagrania, nie przed 0,15 s lotu)
      const zas = (y: number, t: number) => dtl + t <= 0.15 ? -1 : (y < 1.2 ? 2.0 : 1.3) + (this.o.tryb === "skrot" && dtl + t > l.T ? 2.5 : 0);
      const k = przewidzKontakt(this.pilka, zw, this.warunki, zas, 0.8);
      if (!k || k.y < 1.45) { if (g && g.wybRw < 0) this.glowka = null; return; } // piłka niżej (klatka, noga) albo poza horyzontem
      if (!g) { g = { lot: l.t0, zw: zw.id, tK: 0, yK: 0, kx: 0, kz: 0, wybZw: -1, wybRw: -1, hZw: 0, hRw: 0, tS: this.t, rx: 0, rz: 0 }; this.glowka = g; this.statGlowek.pojedynki++; }
      g.tK = this.t + k.t; g.yK = k.y; g.kx = k.x; g.kz = k.z;
      if (!g.rw) { const r = rywalGlowki(this.ciala.values(), zw, k.x, k.z, k.t, (id) => this.profilGlowki.get(id), (id) => this.aktywni.has(id)); g.rw = r?.c.id; g.rx = r?.tx ?? 0; g.rz = r?.tz ?? 0; }
    }
    // wybicie: szczyt (vy/g po wybiciu) w chwili kontaktu
    const doK = g.tK - this.t;
    for (const rywal of [false, true]) {
      const id = rywal ? g.rw : g.zw; if (!id || (rywal ? g.wybRw : g.wybZw) >= 0) continue;
      const c = this.ciala.get(id), pr = this.profilGlowki.get(id); if (!c || !pr || c.y > 0) continue;
      const pl = planWyskoku(g.yK, pr, rywal ? "rywal" : g.rw ? "walka" : "sam");
      if (!pl) { if (!rywal && doK < 0.1) { g.wybZw = this.t; g.hZw = 0; } continue; } // główka z miejsca
      if (doK <= pl.vy / 9.81 + 1 / 120) {
        wyskok(c, pr.skocz, pl.vy); this.statGlowek.wyskoki++;
        if (rywal) { g.wybRw = this.t; g.hRw = pl.h; } else { g.wybZw = this.t; g.hZw = pl.h; }
      }
    }
  }

  private zd(z: Omit<Zdarzenie3D, "t" | "x" | "z">) { this.zdarzenia.push({ t: this.t, x: this.pilka.p[0], z: this.pilka.p[2], ...z }); }

  /** Wykonanie bieżącego zadania z kolejki. */
  private wykonaj(dt: number) {
    if (this.lot) return; // piłka w locie — czekamy na przyjęcie / koniec
    const z = this.zadania[0]; if (!z) return;
    if (z.r === "przerwa") {
      this.zadania.shift(); this.stoi = z.s; this.przygot = 0;
      // piłka na miejscu stałego fragmentu, potem zdarzenie (pozycja zdarzenia = miejsce wznowienia, nie piłka sprzed gwizdka)
      if (z.gdzie) { this.pilka = nowaPilka(z.gdzie[0], z.gdzie[1]); this.pilka.p[0] = kl(this.pilka.p[0], -HX, HX); }
      // karny: piłka na punkcie karnym przed bramką rywala wykonawcy (Przepis 14; futsal 6 m, plaża 9 m — Przepis 1 obu dyscyplin)
      if (z.typ === "karny" && z.kto && this.sd(z.kto) !== undefined) { const sx = this.druzyny[this.sd(z.kto)!].kier;
        this.pilka = nowaPilka(sx * (HX - this.punktKarny()), 0); }
      if (z.typ && z.typ !== "gol") this.zd({ typ: z.typ, kto: z.kto, sd: this.sd(z.kto) });
      // stały fragment dla AI (Przepis 13: rywale ≥ 9,15 m; futsal ≥ 5 m, od 6. faulu akumulowanego bez muru) — miejsce = piłka
      this.sfgAkt = z.typ && SFG.has(z.typ) && z.gdzie ? { rodzaj: this.rodzajSfg(z.typ, this.sd(z.kto)), sd: this.sd(z.kto), miejsce: [this.pilka.p[0], this.pilka.p[2]], ...(z.typ === "rozny" ? { krotko: !!z.krotko } : {}) }
        // spalony (Przepis 11.4): rzut wolny POŚREDNI dla broniących z miejsca przewinienia — AI: mur na linii bramkowej w polu karnym < 9,15 m (13.2)
        : z.typ === "spalony" && z.gdzie && this.sd(z.kto) !== undefined ? { rodzaj: "wolny", posredni: true, sd: (1 - this.sd(z.kto)!) as Strona, miejsce: [this.pilka.p[0], this.pilka.p[2]] } : null;
      if (z.typ && USTAW_SFG.has(z.typ) && this.sfgAkt && (z.typ !== "wolny" || (this.sfgAkt.sd !== undefined && odlegloscWolnego(this.pilka.p[0], this.pilka.p[2], this.sfgAkt.sd) <= ZASIEG_WOLNEGO))) { this.ustawSfg = true; this.aiT = 0; }
      if (z.kto && this.ciala.has(z.kto)) { const c = this.ciala.get(z.kto)!, sx = Math.sign(this.pilka.p[0] || 1);
        // karny (Przepis 14): strzelec na rozbiegu — 2,2 m za piłką i 1,1 m z boku (po lewej strzelca patrząc na bramkę; MODEL: typowy rozbieg), przodem do bramki
        // piłka leży na punkcie (nikt jej nie prowadzi), przy wykonaniu strzelec dobiega do niej — rozbieg
        // 2.1.24 (sesja 3): futsal — rzut z 10 m (DFKSAF, Przepis 13) tą samą sekwencją co karny: piłka leży na punkcie 10 m z sekwencji
        // silnika (z.gdzie), wykonawca na rozbiegu przodem do bramki; ustawienie pozostałych — AI hali (dfksaf), nie Przepis 14
        if (z.typ === "karny" || this.sfgAkt?.rodzaj === "dfksaf") { c.p = [this.pilka.p[0] - sx * 2.2, this.pilka.p[2] + sx * 1.1]; c.v = [0, 0]; obrocKu(c, sx, 0, 1); this.karnyKto = z.kto; this.przy = null; }
        else { c.p = [this.pilka.p[0] - sx * 0.6, this.pilka.p[2]]; this.przy = z.kto; }
        this.ostSd = this.sd(z.kto)!; }
      // 2.1.26 (scena 26.12, uwaga koordynatora): po golu przerwa to cieszynka — ustawienie do rozpoczęcia (teleport na połowy) dopiero
      // na KOŃCU przerwy; w przerwie AI ma już przepis wznowienia (zawodnicy wracają na swoje połowy), strzelec biegnie z cieszynką.
      // Stan po przerwie (pozycje, piłka na środku) identyczny jak dotąd — zmienia się tylko obraz w czasie przerwy.
      if (z.typ === "gol") { const strz = this.ostSd ?? 0, rozp = (1 - strz) as Strona; if (z.s > 0) { this.wznowPoGolu = rozp; this.sfgAkt = { rodzaj: "wznowienie", sd: rozp, miejsce: [0, 0] }; } else this.ustawDoWznowienia(rozp); }
      return;
    }
    if (z.r === "obieg") {
      if (z.ile <= 0 || !this.przy) { this.zadania.shift(); return; }
      if (this.przygot < 0.35 + 0.4 * this.los.n()) { this.przygot += dt; return; }
      this.przygot = 0;
      const kto = this.przy, dn = this.decyzjaNosiciela;
      // decyzja AI zewnętrznego dla nosiciela (świeża ≤ 0,6 s, ten sam zawodnik, kolega na boisku) — inaczej wybór rdzenia
      const kolega = dn && dn.kto === kto && this.t - dn.t <= 0.6 && dn.doKogo ? this.ciala.get(dn.doKogo) : undefined;
      let zAI: [number, number, string] | null = kolega && kolega.sd === this.sd(kto) && this.aktywni.has(kolega.id) ? [kolega.p[0] + kolega.v[0] * 0.6, kolega.p[1] + kolega.v[1] * 0.6, kolega.id] : null;
      // decyzja w strefę bez adresata (wybicie bramkarza, przerzut na wolne pole): cel z AI, odbiera kolega najbliżej celu
      if (!zAI && dn && dn.kto === kto && this.t - dn.t <= 0.6 && !dn.doKogo && dn.cel) {
        const sdK = this.sd(kto); let best: Cialo | undefined, bd = Infinity;
        for (const c of this.ciala.values()) if (c.sd === sdK && c.id !== kto && this.aktywni.has(c.id)) { const d = Math.hypot(c.p[0] - dn.cel[0], c.p[1] - dn.cel[1]); if (d < bd) { bd = d; best = c; } }
        if (best && bd < 15) zAI = [kl(dn.cel[0], -HX + 2, HX - 2), kl(dn.cel[1], -BOISKO.sz / 2 + 2, BOISKO.sz / 2 - 2), best.id];
      }
      // długie rozegranie bramkarza jest w AI sesji 6 (44–45% podań ≥ 32 m, norma 47 ± 5) — rdzeń go już nie dokłada
      const odb = zAI ?? this.wybierzObieg(kto);
      const gora = (!!zAI && dn!.tor !== "ziemia") || (!zAI && this.obiegDlugi);
      if (!odb) { this.zadania.shift(); return; }
      if (this.sd(kto) !== z.sd) { // przechwyt: rywal najbliżej linii podania przejmuje piłkę
        const cel = this.przechwyt(kto, odb, z.sd);
        this.kopnij(kto, { r: "kopnij", kto, cel: [cel[0], R, cel[1]], ziemia: true, odbiorca: cel[2], obieg: true, i: -1 });
        return;
      }
      z.ile--;
      this.kopnij(kto, gora ? { r: "kopnij", kto, cel: [odb[0], R + 1.0, odb[1]], ziemia: false, h: 6, rot: -4, odbiorca: odb[2], obieg: true, i: -1 }
        : { r: "kopnij", kto, cel: [odb[0], R, odb[1]], T: undefined, ziemia: true, odbiorca: odb[2], obieg: true, i: -1 });
      return;
    }
    // kopnij / prowadź: wykonawca musi mieć piłkę
    let kto = z.kto;
    if (kto === "?" || !this.ciala.has(kto)) kto = this.przy ?? this.najblizszy(this.pilka.p[0], this.pilka.p[2], null);
    const c = this.ciala.get(kto)!;
    if (this.przy !== kto) {
      // dobiega do piłki (np. piłka luźna po obronie / rykoszecie)
      c.cel = [this.pilka.p[0], this.pilka.p[2]]; c.celV = kto === this.karnyKto ? c.vMax * 0.55 : c.vMax; // rozbieg karnego: MODEL ~55% v maks.
      if (Math.hypot(c.p[0] - this.pilka.p[0], c.p[1] - this.pilka.p[2]) < 0.9 && this.pilka.p[1] < 1.6) {
        if (kto === this.karnyKto) this.karnyKto = null;
        const sd = this.sd(kto)!; if (this.ostSd !== null && this.ostSd !== sd) this.zd({ typ: "odbior", kto, sd });
        this.przy = kto; this.ostSd = sd;
      } else if ((this.przygot += dt) > 4) { c.p = [this.pilka.p[0] - 0.5, this.pilka.p[2]]; this.przy = kto; this.ostSd = this.sd(kto)!; this.przygot = 0; } // zabezpieczenie
      return;
    }
    if (z.r === "prowadz") {
      c.cel = z.cel; c.celV = c.vMax * 0.78;
      if (Math.hypot(c.p[0] - z.cel[0], c.p[1] - z.cel[1]) < 1.2) { this.zadania.shift(); this.przygot = 0; }
      return;
    }
    // przygotowanie do kopnięcia (zamach — animacja ma czas na krok i ustawienie stopy): MODEL 0,15–0,4 s
    if (this.przygot < (z.strzal ? 0.32 : 0.18)) { this.przygot += dt; c.celV = Math.min(c.celV, 3); return; }
    this.zadania.shift(); this.przygot = 0;
    this.kopnij(kto, z);
  }

  private kopnij(kto: string, z: Extract<Zadanie, { r: "kopnij" }>) {
    const c = this.ciala.get(kto)!, p = this.pilka;
    const start: V3 = [p.p[0], R, p.p[2]];
    const cel: V3 = [...z.cel];
    const dAkt = Math.hypot(cel[0] - start[0], cel[2] - start[2]);
    let T = z.T;
    if (!T && !z.v) T = czasZagrania(dAkt, z.h ?? 0, false, 0) * (z.jT ?? 1);
    // odbiorca musi zdążyć do miejsca przyjęcia: zagranie wolniejsze, gdy jest daleko (podający „czeka” na wbiegającego)
    const odbC = z.odbiorca ? this.ciala.get(z.odbiorca) : undefined;
    // (tryb skrótu: najwyżej +0,8 s — odbiorca wybiega wcześniej, a resztę dystansu nadrabia wypadem do piłki)
    if (T && odbC) T = Math.max(T, Math.min(this.o.tryb === "skrot" ? T + 0.8 : 99, Math.hypot(odbC.p[0] - cel[0], odbC.p[1] - cel[2]) / (0.85 * odbC.vMax) + 0.25));
    let wyn = celuj({ start, cel, T, v: z.v, krec: z.krec, rotacja: z.rot, ziemia: z.ziemia }, this.warunki);
    // granica prędkości zagrania (MODEL: podanie po ziemi ≤ 26 m/s, górą ≤ 30 m/s, strzał ≤ 33 m/s) — gdy piłka zeszła z toru
    const vMax = z.v ? 33 : z.ziemia ? 26 : 30, sp0 = Math.hypot(...wyn.v);
    if (sp0 > vMax && !z.v) {
      // po ziemi: wolniej (dłużej); górą: czas bliski optymalnemu (kąt ~45°, najmniejsza prędkość startowa)
      const T2 = z.ziemia ? wyn.T * (sp0 / vMax) * 1.1 : Math.sqrt((2 * dAkt) / 9.81) * 0.95;
      const w2 = celuj({ start, cel, T: T2, krec: z.krec, rotacja: z.rot, ziemia: z.ziemia }, this.warunki);
      if (Math.hypot(...w2.v) < sp0) wyn = w2;
    }
    this.przy = null;
    p.v = [...wyn.v]; p.w = [...wyn.w]; p.p = start; p.ziemia = !!z.ziemia;
    // kierunek ciała przy kopnięciu
    const dx = cel[0] - start[0], dz = cel[2] - start[2], d = Math.hypot(dx, dz) || 1; c.h = [dx / d, dz / d];
    const kmh = Math.hypot(...wyn.v) * 3.6, sd = this.sd(kto);
    this.lot = { odbiorca: z.odbiorca, cel, T: wyn.T, t0: this.t, strzal: z.strzal, nast: z.nast, kopnal: kto, obieg: z.obieg };
    if (z.strzal) {
      this.zd({ typ: "strzal", kto, sd, kmh });
      if (z.strzal.wynik === "mur") this.zd({ typ: "mur", kto, sd }); // „obok” — gdy piłka minie linię końcową (napis RZUT OD BRAMKI), słupek — z kolizji
    } else { this.zd({ typ: "podanie", kto, sd, kmh, obieg: z.obieg, dl: d }); if (sd !== undefined) this.podania[sd][0]++; }
    this.ostSd = sd ?? this.ostSd;
  }

  private najblizszy(x: number, zz: number, sd: Strona | null): string {
    let naj = "", nd = 1e9;
    for (const c of this.ciala.values()) { if (sd !== null && c.sd !== sd) continue; const d = Math.hypot(c.p[0] - x, c.p[1] - zz); if (d < nd) { nd = d; naj = c.id; } }
    return naj;
  }

  /** Migawka świata dla AI z zewnątrz (hakAI) i zastosowanie intencji — po krokAI, więc brak intencji = zachowanie rdzenia. */
  private aiZewnetrzne(syt: SytuacjaAI) {
    // wymóg: najbliższe zagranie z sekwencji silnika (strzał — z wynikiem: gol / pozostałe), przerwa w grze
    let wymog: import("./hakAI").WymogSilnika | undefined; let za = 0.4;
    for (const z of this.zadania.slice(0, 5)) {
      if (z.r === "przerwa") { wymog = { typ: "przerwa", za }; break; }
      if (z.r === "kopnij") { wymog = { typ: z.strzal ? (z.strzal.wynik === "gol" ? "gol" : "strzal") : "podanie", kto: z.kto === "?" ? undefined : z.kto, doKogo: z.odbiorca, za }; break; }
      if (z.r === "prowadz") za += 1.2;
    }
    const mig = {
      t: this.t, min: 0, polowa: 1, ziarno: this.o.ziarno, boisko: { dl: BOISKO.dl, sz: BOISKO.sz }, posiada: this.ostSd, posiadanieOd: this.posiadanieOd,
      ...(this.sfgAkt && this.sfgAkt.sd !== undefined && this.stoi > 0 ? { przepis: this.sfgAkt as unknown as import("./hakAI").MigawkaSwiata["przepis"] } : {}),
      ...(this.o.dyscyplina ? { dyscyplina: this.o.dyscyplina } : {}),
      ...(this.zamiarBramkarza && this.przy && this.przy === this.sterowany && this.ciala.get(this.przy)?.bramkarz ? { zamiarBramkarza: this.zamiarBramkarza } : (this.zamiarBramkarza = null, {})),
      pilka: { p: [...this.pilka.p] as [number, number, number], v: [...this.pilka.v] as [number, number, number], wlasciciel: this.przy ?? undefined, wLocie: this.lot ? { odbiorca: this.lot.odbiorca, czas: Math.max(0, this.lot.T - (this.t - this.lot.t0)), od: this.lot.kopnal } : undefined },
      druzyny: this.druzyny.map((d) => ({ klubId: "", kier: d.kier, formacja: "", nastawienie: "zrownowazone" as const,
        zawodnicy: d.zaw.map((z) => ({ id: z.c.id, p: [...z.c.p] as [number, number], v: [...z.c.v] as [number, number], kondycja: Math.round(100 * (1 - z.c.zmecz)), ...(z.c.id === this.sterowany ? { sterowany: true } : {}) })) })) as unknown as import("./hakAI").MigawkaSwiata["druzyny"],
      wymog,
    } as import("./hakAI").MigawkaSwiata;
    let int: import("./hakAI").IntencjaZawodnika[] = [];
    try { int = this.o.ai!(mig); } catch { return; } // błąd modułu AI nie zatrzymuje meczu — zostaje AI rdzenia
    for (const i of int) {
      if (i.id === this.przy && i.id !== this.sterowany) { // nosiciel: ruch zostaje w rdzeniu, decyzja podania — do obiegu
        const a = i.akcja as { typ?: string; cel?: [number, number]; doKogo?: string; tor?: string } | undefined;
        if (a?.cel && (a.typ === "podanie" || a.typ === "prostopadle" || a.typ === "wybicie" || a.typ === "dosrodkowanie")) this.decyzjaNosiciela = { kto: i.id, doKogo: a.doKogo, cel: a.cel, tor: a.tor ?? "ziemia", t: this.t };
      }
      if ((i.akcja as { typ?: string } | undefined)?.typ === "wolaPilke") this.wolaPilke.set(i.id, this.t);
      if (i.id === this.sterowany || i.id === this.przy || i.id === syt.odbiorca) continue;
      const c = this.ciala.get(i.id); if (!c || !Number.isFinite(i.ruch.cel[0]) || !Number.isFinite(i.ruch.cel[1])) continue;
      c.cel = [kl(i.ruch.cel[0], -HX - 2, HX + 2), kl(i.ruch.cel[1], -BOISKO.sz / 2 - 2, BOISKO.sz / 2 + 2)]; c.celV = kl(i.ruch.v < 5 ? i.ruch.v * 1.08 : i.ruch.v, 0, c.vMax); // trucht i bieg średni ×1,08 (MODEL: dystans 10,0–10,2 km, FIFA)
    }
  }

  /** Cieszynka po golu (id3d z profilu kreatora: 0 w miejscu, 1 narożnik, 2 ławka, 3 ślizg, 4 herb, 5 trybuny): strzelec biegnie do
   *  celu, koledzy w promieniu 30 m dobiegają do niego (MODEL). Cele w osi rdzenia: ławki po stronie +z (stadion3d), narożnik bramki rywala. */
  private biegCieszynki(cz: { kto: string; id3d: number; od: number; koledzy?: boolean }) {
    const c = this.ciala.get(cz.kto); if (!c) return;
    const sx = Math.sign(c.p[0]) || 1, sz = Math.sign(c.p[1]) || 1, H = BOISKO.sz / 2;
    const cel: [number, number] = cz.id3d === 1 ? [sx * (HX - 1.5), sz * (H - 1.5)] : cz.id3d === 2 ? [sx * 6, H - 1] : cz.id3d === 5 ? [c.p[0], sz * (H - 2.5)]
      : cz.id3d === 3 ? [kl(c.p[0] - sx * 9, -HX + 2, HX - 2), kl(c.p[1] + sz * 4, -H + 2, H - 2)] : [c.p[0], c.p[1]];
    c.cel = cel; c.celV = cz.id3d === 0 || cz.id3d === 4 ? 0 : c.vMax * 0.85;
    // koledzy do strzelca (2.1.27, koordynator: „koledzy podbiegają i cieszą się razem, jeden–dwóch z dystansu, bez przenikania”):
    // bliżsi niż 30 m i dwóch najbliższych dalej; każdy na WŁASNYM miejscu przy strzelcu — z kierunku, z którego biegnie, w odległości
    // rosnącej z kolejnością przybycia (0,95 m + 0,55 m na kolejnego z podobnego kierunku), bez zbiegania w jeden punkt
    if (cz.id3d === 6) { // 2.2.0: gol kontaktowy — strzelec po piłkę do siatki, potem szybko na środek (piłkę na środek ustawia wznowienie)
      const poPilke = this.t - cz.od < 1.6; c.cel = poPilke ? [sx * (HX - 0.4), kl(this.pilka.p[2], -BRAMKA.szer / 2 + 0.6, BRAMKA.szer / 2 - 0.6)] : [0, 0]; c.celV = c.vMax * 0.95; }
    if (cz.koledzy !== false && this.t - cz.od > 0.3) { // 2.1.27: od razu po golu (było 1,2 s) — w zbliżeniu koledzy już są przy strzelcu
      const kol = [...this.ciala.values()].filter((k) => k.sd === c.sd && k.id !== c.id && !k.bramkarz).map((k) => ({ k, d: Math.hypot(k.p[0] - c.p[0], k.p[1] - c.p[1]) })).sort((a, b) => a.d - b.d);
      const bliscy = kol.filter((x) => x.d <= 30), dalecy = kol.filter((x) => x.d > 30).slice(0, 2), zajete: number[] = [];
      for (const { k, d } of [...bliscy, ...dalecy]) {
        const a = Math.atan2(k.p[1] - c.p[1], k.p[0] - c.p[0]); let r = 0.95; for (const z of zajete) if (Math.abs(Math.atan2(Math.sin(a - z), Math.cos(a - z))) < 0.7) r += 0.55;
        zajete.push(a); k.cel = [c.p[0] + Math.cos(a) * r, c.p[1] + Math.sin(a) * r]; k.celV = d > r + 0.6 ? k.vMax * 0.9 : 0;
      }
    }
  }

  /** Rodzaj bieżącego stałego fragmentu (scena: napis „RZUT Z 10 M” przy „dfksaf” w futsalu) — tylko odczyt. */
  get rodzajSfgTeraz(): string | null { return this.sfgAkt?.rodzaj ?? null; }
  /** Przedmecz (sesja 3 — losowanie stron, jak stara scena): piłka rdzenia odłożona w (x, z) [m, układ rdzenia], leży, bez
   *  właściciela, bez zdarzeń i bez losowania. Tylko przed pierwszym gwizdkiem — mecz i tak startuje od ustawienia do wznowienia. */
  odlozPilke(x: number, z: number): void { this.pilka = nowaPilka(x, z); this.przy = null; }
  /** Rodzaj stałego fragmentu do migawki: futsal od 6. faulu akumulowanego drużyny faulującej → „dfksaf” (bez muru). */
  private rodzajSfg(typ: string, wyk: Strona | undefined): string {
    const fa = this.wejscie?.fauleAkum;
    return typ === "wolny" && this.o.dyscyplina === "futsal" && fa && wyk !== undefined && fa[1 - wyk] >= 6 ? "dfksaf" : typ;
  }

  /** Migawka całego stanu (zapis w trakcie meczu): JSON-owalny graf — bez opcji `o` (AI, pogoda: odtwarza je odgrywaczMeczu). */
  migawkaStanu(): MigawkaGrafu { return zapiszGraf(this, new Set(["o"])); }
  /** Odtworzenie stanu z migawki na odgrywaczu utworzonym dla tego samego meczu (te same opcje) — dalej krok w krok bez różnic. */
  przywrocStan(m: MigawkaGrafu) {
    const st = wczytajGraf(m), ja = this as unknown as Record<string, unknown>;
    for (const [k, v] of Object.entries(st)) ja[k] = v;
  }

  /** Sędziowie: migawka (jak dla AI zawodników + zdarzenia z ostatnich 15 s + sędziowie) → intencje (ruch, gest, gwizdek), VAR. */
  private tickSedziow() {
    const zd = []; for (let i = this.zdarzenia.length - 1; i >= 0 && this.t - this.zdarzenia[i].t <= 15; i--) zd.push(this.zdarzenia[i]); zd.reverse();
    const mig: MigawkaSedziow & { t0: number } = {
      t: this.t, t0: this.tMinuty, ziarno: this.o.ziarno, boisko: { dl: BOISKO.dl, sz: BOISKO.sz }, tryb: this.o.tryb,
      pilka: { p: [...this.pilka.p] as [number, number, number], v: [...this.pilka.v] as [number, number, number], wlasciciel: this.przy ?? undefined },
      posiada: this.ostSd,
      druzyny: this.druzyny.map((d, sd) => ({ sd: sd as Strona, kier: d.kier, zawodnicy: d.zaw.map((z) => ({ id: z.c.id, p: [...z.c.p] as [number, number], bramkarz: z.c.bramkarz })) })) as MigawkaSedziow["druzyny"],
      zdarzenia: zd as MigawkaSedziow["zdarzenia"],
      sedziowie: [...this.sedziowie.values()].map((c) => ({ id: c.id as "S", p: [...c.p] as [number, number], v: [...c.v] as [number, number], kondycja: 1 - c.zmecz })),
    };
    let d: DecyzjeSedziow;
    try { d = this.o.aiSedziow!(mig); } catch { return; }
    this.varSedziow = d.var;
    for (const i of d.intencje) {
      if (!Number.isFinite(i.ruch.cel[0]) || !Number.isFinite(i.ruch.cel[1])) continue;
      let c = this.sedziowie.get(i.id);
      if (!c) { c = noweCialo(i.id, 0, false, PROFIL_SEDZIEGO, [i.ruch.cel[0], i.ruch.cel[1]]); this.sedziowie.set(i.id, c); }
      c.cel = [kl(i.ruch.cel[0], -HX - 6, HX + 6), kl(i.ruch.cel[1], -BOISKO.sz / 2 - 8, BOISKO.sz / 2 + 8)]; c.celV = kl(i.ruch.v, 0, c.vMax);
      this.intencjeSedziow.set(i.id, i);
    }
  }

  /** Akcje gracza w 3D (przyciski) — ruch ciała w fizyce; wynik akcji rozstrzyga silnik (decyzja przekazana osobno).
   *  wślizg: wypad ku piłce (+3 m/s) i 0,9 s na murawie; zwód: zryw w bok; osłona: ciało między piłką a najbliższym rywalem;
   *  pressing/podwojenie: doskok (podwojenie — drugi zawodnik też doskakuje przez 3 s); wyjście bramkarza: bramkarz do piłki. */
  akcjaGracza(a: string, sila = 1) {
    const c = this.sterowany ? this.ciala.get(this.sterowany) : undefined;
    const px = this.pilka.p[0], pz = this.pilka.p[2];
    if (a === "wyjscieBr") { const sd = c?.sd ?? 0; const br = this.druzyny[sd].zaw.find((z) => z.c.bramkarz)?.c; if (br) { this.wyjscieBr = 2; br.cel = [px, pz]; br.celV = br.vMax; } return; }
    if (a === "podwojenie") { this.podwojenie = 3; return; }
    if (!c) return;
    // bramkarz gracza z piłką: wybór wznowienia (G6-57) — górą / strzał = długo (wykop, daleki wyrzut), po ziemi = krótko; koledzy
    // ustawiają się pod wybrany typ (AI sesji 6 czyta migawka.zamiarBramkarza)
    if (c.bramkarz && this.przy === c.id) { if (a === "podanieGora" || a === "strzal") this.zamiarBramkarza = "dlugo"; else if (a === "podanieZiemia" || a === "prostopadle") this.zamiarBramkarza = "krotko"; }
    const dx = px - c.p[0], dz = pz - c.p[1], d = Math.hypot(dx, dz) || 1;
    if (a === "wslizg" && c.blok <= 0) { c.v = [c.v[0] + (dx / d) * 3, c.v[1] + (dz / d) * 3]; c.blok = 0.9; c.h = [dx / d, dz / d]; this.zd({ typ: "wslizg", kto: c.id, sd: c.sd }); }
    else if (a === "zwod") { const s = this.los.n() < 0.5 ? 1 : -1; c.v = [c.v[0] - c.h[1] * 2.6 * s, c.v[1] + c.h[0] * 2.6 * s]; this.zd({ typ: "zwod", kto: c.id, sd: c.sd }); }
    else if (a === "oslona") this.oslona = 1.6;
    else if (a === "pressing" || a === "odbior") { c.cel = [px, pz]; c.celV = c.vMax * (0.75 + 0.25 * sila); }
  }
  private akcjeWToku(dt: number) {
    const c = this.sterowany ? this.ciala.get(this.sterowany) : undefined;
    if (this.oslona > 0 && c) { // osłona: plecami do najbliższego rywala
      this.oslona -= dt; let r: Cialo | undefined, rd = 1e9;
      for (const z of this.druzyny[1 - c.sd].zaw) { const d = Math.hypot(z.c.p[0] - c.p[0], z.c.p[1] - c.p[1]); if (d < rd) { rd = d; r = z.c; } }
      if (r && rd < 4) { const hx = c.p[0] - r.p[0], hz = c.p[1] - r.p[1], n = Math.hypot(hx, hz) || 1; c.h = [hx / n, hz / n]; c.celV = Math.min(c.celV, 2); }
    }
    if (this.podwojenie > 0 && c) { this.podwojenie -= dt; const k = this.druzyny[c.sd].zaw.filter((z) => z.c !== c && !z.c.bramkarz).sort((a, b) => Math.hypot(a.c.p[0] - this.pilka.p[0], a.c.p[1] - this.pilka.p[2]) - Math.hypot(b.c.p[0] - this.pilka.p[0], b.c.p[1] - this.pilka.p[2]))[0]; if (k) { k.c.cel = [this.pilka.p[0], this.pilka.p[2]]; k.c.celV = k.c.vMax * 0.85; } }
    if (this.wyjscieBr > 0 && c) { this.wyjscieBr -= dt; const br = this.druzyny[c.sd].zaw.find((z) => z.c.bramkarz)?.c; if (br) { br.cel = [this.pilka.p[0], this.pilka.p[2]]; br.celV = br.vMax; } }
  }
  /** czasy trwania akcji gracza [s] */ private oslona = 0; private podwojenie = 0; private wyjscieBr = 0;

  /** Punkt przechwytu: zawodnik drużyny `sd` najbliżej odcinka podania — piłka do miejsca na linii przy nim. */
  private przechwyt(kto: string, odb: [number, number, string], sd: Strona): [number, number, string] {
    const c = this.ciala.get(kto)!, dx = odb[0] - c.p[0], dz = odb[1] - c.p[1], d2 = dx * dx + dz * dz || 1;
    let best: [number, number, string] = [odb[0], odb[1], odb[2]], bd = 1e9;
    for (const z of this.druzyny[sd].zaw) {
      if (z.c.bramkarz) continue;
      const t = kl(((z.c.p[0] - c.p[0]) * dx + (z.c.p[1] - c.p[1]) * dz) / d2, 0.25, 1);
      const px = c.p[0] + dx * t, pz = c.p[1] + dz * t, d = Math.hypot(px - z.c.p[0], pz - z.c.p[1]);
      if (d < bd) { bd = d; best = [px, pz, z.c.id]; }
    }
    return best;
  }

  /** Podanie obiegowe: kolega 8–32 m, wolny od rywali (≥ 4 m od linii podania), z premią za postęp — wybór deterministyczny z losem minuty. */
  private wybierzObieg(kto: string, wymusDlugie = false): [number, number, string] | null {
    const c = this.ciala.get(kto)!, sd = c.sd, kier = this.druzyny[sd].kier, rywale = this.druzyny[1 - sd].zaw;
    // bramkarz: część rozegrań długa (≥ 32 m, górą) — kalibracja do udziału długich podań bramkarzy (Opta PL 2024/25: 47%)
    const dlugo = wymusDlugie;
    let best: [number, number, string] | null = null, bo = -1e9;
    for (const z of this.druzyny[sd].zaw) {
      const k = z.c; if (k.id === kto || Math.abs(k.p[1]) > BOISKO.sz / 2) continue;
      const dx = k.p[0] - c.p[0], dz = k.p[1] - c.p[1], d = Math.hypot(dx, dz);
      if (dlugo ? d < 32 || d > 70 : d < 7 || d > 34) continue;
      let wolny = 1e9;
      for (const r of rywale) { // odległość rywala od odcinka podania
        const t = kl(((r.c.p[0] - c.p[0]) * dx + (r.c.p[1] - c.p[1]) * dz) / (d * d), 0, 1);
        wolny = Math.min(wolny, Math.hypot(c.p[0] + dx * t - r.c.p[0], c.p[1] + dz * t - r.c.p[1]));
      }
      const o = Math.min(wolny, 8) + 0.12 * kier * dx - (k.bramkarz ? 4 : 0) + 1.5 * this.los.n();
      if (o > bo) { bo = o; best = [k.p[0] + k.v[0] * 0.6, k.p[1] + k.v[1] * 0.6, k.id]; }
    }
    this.obiegDlugi = dlugo && !!best;
    return best;
  }
}
