// WSPÓLNY STAN MECZU — łącze trzech osobnych silników (11 × 11: gra.ts, hala: futsal/, plaża: plaza/) ze sceną, sterowaniem i ligą:
// kto gdzie stoi i co robi, gdzie jest piłka, co się właśnie stało, scenariusz goli z ligi. Nie ma tu ani jednej liczby strojenia, fizyki
// ani decyzji — te ma każdy silnik u siebie i zmiana w jednym nie rusza pozostałych (dowód: narzedzia/test-silnika.mjs --izolacja).
import type { NaruszenieKarnego, WynikKopniecia } from "../../../../src/engine/przepisyIfab";
import { noweCialo, type Starcie } from "../../../../src/ui/mecz3d/rdzen/ciala";
import { nowaPilka, type StanPilki, type V3 } from "../../../../src/ui/mecz3d/rdzen/pilka";
import { H, Los, STYL_ZWYKLY, type Cialo, type P2, type Strona, type Styl, type Umiejetnosci } from "./model";
import type { Blok } from "./siBezPilki";
import type { Wejscie } from "./wejscie";
import type { PlanRuchu } from "./ruch";

/** Dwie małe gry mają własne silniki; brak — 11 × 11. */
export type MalaGra = "futsal" | "plaza";
export type Faza = "gra" | "stop" | "wznowienie" | "gol" | "koniec";
export type RodzajWzn = "srodek" | "aut" | "odBramki" | "rozny" | "wolny" | "karny" | "sedziowski";
export type TypZagrania = "podanie" | "prostopadle" | "gora" | "dosrodkowanie" | "strzal" | "technicznie" | "podcinka" | "wybicie" | "aut" | "wyrzut" | "wykop";
/** Zagranie zaplanowane przed kontaktem z piłką; błąd techniczny dochodzi w chwili kontaktu. */
export interface Plan { typ: TypZagrania; cel: V3; odbiorca?: string; /** 0..1 */ sila: number; zPierwszej?: boolean; /** strzał z powietrza */ wolej?: boolean; /** jak uderza w hali i na plaży: szpic, wewnętrzna strona, podbicie, wolej, przewrotka */ styl?: "szpic" | "wewn" | "podbicie" | "wolej" | "przewrotka"; /** sposób uderzenia wybrany z góry (gracz, trening, próby); bez niego wybiera ruch/wybor.ts */ rodzaj?: string; krec?: number; /** szansa, którą widziała SI (kalibracja) */ p?: number; /** prędkość strzału albo podania na dobieg [m/s] */ v?: number; /** ile razy mocniej niż podanie w tempo (pasek siły gracza) */ moc?: number; /** górna gracza: o ile dalej / bliżej niż odbiorca [m] */ obok?: P2; /** 0..1 — jak bardzo gracz ryzykuje przy karnym i wolnym (przy samym słupku, z całej siły) */ ryzyko?: number }
export type Akcja =
  | { r: "kop"; t: number; kontakt: number; koniec: number; plan: Plan | null; zrobione: boolean; /** którą nogą */ noga: "l" | "r"; mocne: boolean; /** sposób uderzenia (ruch/wybor.ts) i jak potem leży */ rodzaj?: string; lezy?: "plecy" | "brzuch" | "bok"; czasLezy?: number }
  | { r: "glowka"; t: number; kontakt: number; koniec: number; plan: Plan | null; zrobione: boolean; rodzaj?: string; lezy?: "plecy" | "brzuch" | "bok"; czasLezy?: number }
  | { r: "odbior"; t: number; kontakt: number; koniec: number; zrobione: boolean }
  | { r: "wslizg"; t: number; koniec: number; v: number; zrobione: boolean; /** ciało na podłożu od — do (potem wstaje) [s] */ lezy: number; stop: number; /** hamowanie tarciem [m/s²] i od kiedy je liczyć */ hamuje: number; tv: number; /** noga wyciągnięta do piłki (prawa — ciało na lewym biodrze) */ noga: "l" | "r"; /** kładzie się w tor strzału albo dośrodkowania, nie w rywala */ blok?: boolean; /** spóźniony: trafił rywala, nie piłkę */ pozny?: boolean }
  | { r: "parada"; t: number; koniec: number; s: 1 | -1; y: number; v: number; /** sekundy od rzutu do piłki przy rękach */ tk?: number; /** wyskok w miejscu i przerzucenie piłki nad poprzeczką — ląduje na nogach */ przerzut?: boolean; /** obrona nogą: niski strzał blisko ciała, bez rzutu */ noga?: boolean; /** hala i plaża: szpagat, blok w przysiadzie, rzut na ręce */ rodzaj?: "nogi" | "krzyz" | "rzut" }
  | { r: "piastka"; t: number; kontakt: number; koniec: number; zrobione: boolean }
  | { r: "chwyt"; t: number; koniec: number; niski: boolean; /** piłka nad głową */ wysoki?: boolean }
  | { r: "przyjecie"; t: number; koniec: number; czym: "klatka" | "udo" | "glowa" }
  | { r: "zwod"; t: number; koniec: number; s: 1 | -1; /** kierunek odejścia */ dx: number; dz: number; /** trik złożony na żywo: wspólny plan ciała i piłki, kierunek ciała na starcie */ plan?: import("../ruch/triki").PlanTriku; hx?: number; hz?: number }
  | { r: "upadek"; t: number; koniec: number; /** pęd, z którym leci po podcięciu [m/s] */ vx?: number; vz?: number; /** po przewrotce, nożycach, szczupaku: jak leży */ plecy?: boolean; lezy?: "plecy" | "brzuch" | "bok" }
  | { r: "wstaje"; t: number; koniec: number; /** kierunek ciała przed i po przetoczeniu się na brzuch */ hx: number; hz: number; dx: number; dz: number };
export interface Zaw {
  id: string; sd: Strona; c: Cialo; u: Umiejetnosci; wzrost: number; lewa: boolean; /** słabsza noga 1–5 */ slaba: number; br: boolean;
  /** bramkarz gra na czas: o ile sekund dłużej trzyma piłkę (powyżej 8 s — rzut rożny) */ zwleka?: number; /** 0 bramkarz, 1 obrona, 2 pomoc, 3 atak */ linia: 0 | 1 | 2 | 3; slot: string; /** miejsce w bloku: głębokość 0 (linia obrony) … 1 (napastnicy), bok −1 (lewa) … 1 */ gl: number; bok: number;
  poza: boolean; /** ile razy przestawiony (cięcie obrazu przed stałym fragmentem) */ nrC?: number; a: Akcja | null; /** jak pilny jest ruch 0 (przesuwanie się) … 1 (pojedynek, sprint) */ pil: number; ruch?: PlanRuchu; /** wygładzony cel ustawienia */ gl2?: { x: number; y: number; t: number }; /** faza kroku 0..1 (0 — ląduje lewa, 0,5 — prawa) i ile fazy do następnego dotknięcia piłki, czas od ostatniego */ fk: number; fD: number; tD: number; /** dotknięcie, przy którym rozważył zagranie z pierwszej piłki */ pierwsza?: number; /** wybrany kierunek prowadzenia piłki, ostatnie użycie i początek */ kierP?: { x: number; y: number; t: number; od: number }; /** do następnego dotknięcia piłki */ cd: number; /** nie działa (upadek, minięty) */ stun: number; tDec: number; dotk: number; trzymaOd: number;
  bieg: { x: number; z: number; do: number; /** o ile metrów za wcześnie mija linię spalonego */ wcz?: number } | null; szuka: { dx: number; dz: number; do: number }; /** ostatnie spojrzenie na krytego rywala (reakcja ze spóźnieniem) */ widzi?: { id: string; x: number; z: number; vx: number; vz: number; t: number; do: number }; /** miejsce w polu karnym przy piłce na skrzydle */ pole?: P2 | null; /** podejście do gry: przesunięcie względem kolegi z piłką */ pomoc?: { komu: string; dx: number; dz: number; do: number }; kryje: string | null; /** próba zablokowania tego strzału już była */ blokNr?: number; /** kopnięcie, przy którym już się zdecydował (blok wślizgiem) */ blokKop?: object; /** hala i plaża: którą rolę wokół piłki zajmuje */ miejsceM?: number; /** plaża: niesie piłkę podbijaną nad piaskiem */ niesie?: boolean; /** plaża: co zrobi z nadlatującą piłką (numer dotknięcia, zamiar, wysokość kontaktu) */ zam?: { nr: number; co: "przewrotka" | "wolej" | "nozyce" | "glowa" | "przyjecie"; y: number }; prz: { t: number; x: number; y: number; z: number }; proba: number; /** x w chwili podania, przy którym był na spalonym */ xSpal?: number; tReak: number; zgad: number; /** decyzja o wyjściu do dośrodkowania: numer zagrania, czy wychodzi */ wyjscie?: [number, boolean]; zolte: number;
  st: { pod: number; podC: number; strz: number; cel: number; odb: number; gole: number; as: number; ob: number; fau: number };
}
export interface StatDruzyny { strz: number; cel: number; pos: number; rozne: number; faule: number; spal: number; pod: number; podC: number; odb: number; xg: number }
export interface Dru { sd: Strona; kier: 1 | -1; z: Zaw[]; gole: number; blok: Blok; styl: Styl; st: StatDruzyny; /** linia spalonego rywala w układzie drużyny (atak ku +x) */ spal: number; press: Zaw | null; aseku: Zaw | null; od: number }
export type Zdarzenie =
  | { r: "kop"; kto: Zaw; plan: Plan; v: number; dl: number } | { r: "strzal"; kto: Zaw; v: number; dg: number; xg: number; glowa: boolean } | { r: "przyjecie"; kto: Zaw; przejecie: boolean } | { r: "odbior"; kto: Zaw; komu: Zaw; wslizg: boolean }
  | { r: "zwod" | "wslizg" | "parada" | "wyskok"; kto: Zaw } | { r: "blok"; kto: Zaw; strzal: boolean } | { r: "obrona"; kto: Zaw; chwyt: boolean } | { r: "chwyt"; kto: Zaw } | { r: "piastka"; kto: Zaw } | { r: "slupek"; strzelec: Zaw | null; co: string } | { r: "siatka"; v: number } | { r: "koziol"; v: number } | { r: "dotk"; v: number }
  | { r: "faul"; kto: Zaw; ofiara: Zaw; kartka: 0 | 1 | 2; karny: boolean; x: number; z: number; /** niebezpieczna gra bez kontaktu — rzut wolny pośredni */ posredni?: boolean } | { r: "korzysc"; kto: Zaw; ofiara: Zaw; x: number; z: number } | { r: "spalony"; kto: Zaw; linia: number; /** miejsce napastnika i chwila podania */ nap: number; tPod: number } | { r: "aut" | "odBramki" | "roznyDany"; sd: Strona; strzelec: Zaw | null } | { r: "ustawienie"; typ: RodzajWzn; sd: Strona; kto: Zaw; x: number; z: number }
  | { r: "gol"; sd: Strona; kto: Zaw; asysta: Zaw | null; samoboj: boolean; karny: boolean; dg: number; v: number; glowa: boolean } | { r: "seria"; kto: Zaw; gol: boolean; obrona: boolean } | { r: "starcie"; s: Starcie } | { r: "gwizdek" } | { r: "osiem"; kto: Zaw; /** ile sekund minęło (8 — bramkarz 11 × 11, 5 — gra na czas, 4 — hala i plaża) i jakie wznowienie dostaje rywal */ ile: 4 | 5 | 8; po: RodzajWzn } | { r: "czas"; sd: Strona } | { r: "karnyPrzepis"; kto: Zaw; naruszenie: NaruszenieKarnego; wynik: WynikKopniecia; skutek: "powtorka" | "posredni"; kartka: 0 | 1 | 2 } | { r: "wola"; kto: Zaw };
/** Rozbieg do piłki: skąd rusza (s), gdzie stoi ciało w chwili kontaktu (p), kierunek (a), prędkość. */
export interface Rozbieg { plan: Plan; sx: number; sz: number; px: number; pz: number; ax: number; az: number; v: number; noga: "l" | "r"; mocne: boolean; od: number; biegnie: boolean }
export interface Wzn { /** rzut wolny pośredni (Przepis 13): gol dopiero, gdy piłki dotknie ktoś jeszcze */ posredni?: boolean; rozb?: Rozbieg; typ: RodzajWzn; sd: Strona; x: number; z: number; kto: Zaw; od: number; gotowy: boolean; dg: number; cel: P2 | null; /** SI gra na czas: czeka, aż sędzia doliczy do końca */ zwleka?: boolean }

export const PUSTE = (): StatDruzyny => ({ strz: 0, cel: 0, pos: 0, rozne: 0, faule: 0, spal: 0, pod: 0, podC: 0, odb: 0, xg: 0 });
export const NT = 38; // punkty toru piłki co 0,1 s

/** Zawodnik wchodzący na boisko w miejscu `p`. */
export function nowyZaw(d: { id: string; sd: Strona; br: boolean; profil: Parameters<typeof noweCialo>[3]; u: Umiejetnosci; wzrost: number; lewa: boolean; slaba: number; slot: string; linia: number; faza: number }, p: P2): Zaw {
  return { id: d.id, sd: d.sd, c: noweCialo(d.id, d.sd, d.br, d.profil, p), u: d.u, wzrost: d.wzrost, lewa: d.lewa, slaba: d.slaba, br: d.br, linia: d.br ? 0 : d.linia, slot: d.slot, gl: 0.5, bok: 0, poza: false, a: null, pil: 0.3, fk: d.faza, fD: 0, tD: 9, cd: 0, stun: 0, tDec: 0, dotk: 0, trzymaOd: 0, bieg: null, szuka: { dx: 0, dz: 0, do: 0 }, kryje: null, prz: { t: 9, x: 0, y: 0, z: 0 }, proba: -1, tReak: 0, zgad: 0, zolte: 0, st: { pod: 0, podC: 0, strz: 0, cel: 0, odb: 0, gole: 0, as: 0, ob: 0, fau: 0 } } as Zaw;
}export interface Zegar { /** minut całego meczu i jednego okresu */ mecz: number; okres: number; /** prawdziwe minuty na okres */ minuty: number }
/** Co dzieje się z rzutem karnym: gol, bramkarz broni albo piłka mija bramkę (obok, nad poprzeczką, w słupek). */
export type LosKarnego = "gol" | "obrona" | "pudlo";
export abstract class StanMeczu {
  t = 0; tFazy = 0; n = 0; faza: Faza = "stop"; zegar = 0; los: Los; b: StanPilki = nowaPilka(); /** położenie piłki „widziane” przez drużyny przy ustawianiu się (opóźnione, wygładzone) */ bs: P2 = [0, 0]; dr: [Dru, Dru]; zaw: Zaw[] = []; po = new Map<string, Zaw>(); zd: Zdarzenie[] = [];
  /** prowadzi piłkę / trzyma w rękach / adresat zagrania / ostatni dotknął */ wl: Zaw | null = null; trzyma: Zaw | null = null; adresat: Zaw | null = null; ost: Zaw | null = null;
  posiada: Strona | null = null; posOd = 0; tor = new Float32Array(NT * 4); torT = -1; nrDotk = 0; tKop = -9; kopnal: Zaw | null = null; podawal: Zaw | null = null; przedPodaniem: Zaw | null = null; plan: Plan | null = null; strzal: { kto: Zaw; xg: number; dg: number; v: number; glowa: boolean; /** policzony już jako celny (obrona i gol z tego samego strzału to jeden strzał celny) */ celny?: boolean } | null = null;
  /** zawodnicy w murze przy rzucie wolnym */ mur: Zaw[] = []; /** po której stronie bramki (znak z) stoi mur */ bokMuru = 1; naSpalonym: Zaw[] = []; /** linia spalonego w chwili ostatniego podania (x boiska) */ liniaPod = 0; wzn: Wzn | null = null; nast: { typ: RodzajWzn; sd: Strona; x: number; z: number; czas: number; kto?: Zaw; posredni?: boolean } | null = null; cele = new Map<string, P2>(); golSd: Strona = 0; /** dokąd biegnie strzelec cieszyć się (null — do narożnika) */ celRadosci: P2 | null = null; golKto: Zaw | null = null; korzysc: { sd: Strona; do: number; typ: "wolny" | "karny"; x: number; z: number } | null = null;
  /** ostatnie wznowienie albo wyrzut bramkarza: dopóki nikt inny nie dotknął piłki, gol „bezpośrednio” bywa nieważny (Przepisy 8, 10, 13, 15–17) */ zWzn: { typ: RodzajWzn | "rekaBr"; kto: Zaw; t: number; posredni?: boolean } | null = null;
  /** Czy piłka wpadła do bramki prosto ze wznowienia, z którego gol się nie liczy: do własnej — nigdy (rzut rożny), do bramki rywala — z listy `zakaz` (rzut od bramki). */
  /** Strzał celny liczy się raz: obroniony albo wpadł do bramki (także po odbiciu od bramkarza). */
  strzalCelny(q: NonNullable<StanMeczu["strzal"]>) { if (q.celny) return; q.celny = true; this.dr[q.kto.sd].st.cel++; q.kto.st.cel++; }
  /** Gol bez uderzenia zapisanego jako strzał (dośrodkowanie, rożny, wybicie prosto do bramki) — to też strzał celny tego zawodnika; samobój nie jest strzałem rywala. */
  protected golBezStrzalu(kto: Zaw) { const D = this.dr[kto.sd]; D.st.strz++; D.st.cel++; D.st.xg += 0.03; kto.st.strz++; kto.st.cel++; }
  protected zeWznowienia(at: Strona, zakaz: readonly string[]): boolean { const q = this.zWzn; if (!q || this.ost !== q.kto || this.kopnal !== q.kto || this.tKop !== q.t) return false; return q.kto.sd !== at || zakaz.includes(q.typ) || !!q.posredni; }
  /** strona sterowana przez gracza (null — sama SI), wybrany zawodnik, blokada na jednym zawodniku */ czl: Strona | null = null; /** pomoc przy podaniach gracza: 0 pełna, 1 częściowa, 2 ręczna */ pomoc: 0 | 1 | 2 = 0; ster: Zaw | null = null; tylko = false; reczny = false; /** gracz trzyma PRESSING — koledzy kryją ciasno */ pressing = false; /** karny: strona rzutu bramkarza wybrana gałką */ wyborBr: -1 | 0 | 1 = 0; bufor: { akcja: Wejscie["polecenia"][number]; do: number } | null = null; tZmiany = 0; /** dotknięcie, przy którym pressing przełączył zawodnika */ nrZmiany = -1;
  seria: { t: Strona; w: [boolean[], boolean[]]; wykonawca?: string; /** wynik tego rzutu znany z zapisu rozgrywek (puchary i finały hali i plaży) */ los?: LosKarnego } | null = null; skala: number; przewaga: [number, number] = [1, 1]; /** zagrania wg rodzaju: [próby, do kolegi] (testy strojenia) */ rodzaje: Record<string, [number, number, number]> = {}; /** opis decyzji SI (tylko testy) */ podglad: string[] | null = null;
  /** zawodnicy prowadzeni przez scenkę w przerwie (kolega przy kontuzjowanym, zejście do szatni): dokąd, jak szybko, na co patrzy */ aktorzy = new Map<string, { x: number; y: number; v: number; patrz?: P2 }>();
  /** która gra: 11 × 11 (null), hala albo plaża */ readonly mala: MalaGra | null; /** oglądany mecz ligi: o ile ostrzej gra drużyna, która ma w zapisie więcej kartek, niż wychodzi z jej fauli na boisku */ readonly ostrzej: [number, number] = [1, 1]; /** ile kartek z zapisu nie zmieści się już w zwykłych faulach — obrońca przy rywalu z piłką fauluje taktycznie */ readonly brakKartek: [number, number] = [0, 0]; readonly minutMeczu: number; /** scenariusz z rozegranego już meczu (liga hali i plaży: oglądanie): ile goli i czyich ma jeszcze paść w tej chwili; inne strzały bronią bramkarze albo mijają bramkę */ scen: { gole: [number, number]; /** kolejka strzelców każdej drużyny */ kto: [(string | undefined)[], (string | undefined)[]]; /** od kiedy zaległy gol czeka */ od: [number, number]; /** początek tej minuty */ min: number } | null = null; /** jak długo zapisany gol drużyny czeka na okazję [s]; kolejne zaległe gole dokładają pośpiechu */ zalega(sd: Strona): number { const q = this.scen; return q && q.gole[sd] > 0 ? this.t - q.od[sd] + 8 * (q.gole[sd] - 1) : 0; } /** kto ma strzelić najbliższego gola (null — ktokolwiek) */ strzelecScen(sd: Strona): string | null { const q = this.scen, id = q && q.gole[sd] > 0 && this.zalega(sd) < 14 ? q.kto[sd][0] : undefined; return id && this.po.get(id) && !this.po.get(id)!.poza ? id : null; } /** los bieżącego strzału ze scenariusza */ losStrzalu: "gol" | "obrona" | null = null; chceGola(z: Zaw): boolean { const q = this.scen; if (!q || q.gole[z.sd] <= 0) return false; const id = this.strzelecScen(z.sd); return !id || id === z.id; }
  /** faule akumulowane w tym okresie (futsal, Przepis 13) */ akum: [number, number] = [0, 0];
  /** trening stałych fragmentów: nikt nie pogania wykonawcy */ bezLimitu = false; /** futsal: drużyna prosi o czas (dostaje go przy najbliższym własnym wznowieniu — Przepis 7) */ prosiCzas: [boolean, boolean] = [false, false]; /** ile razy SI ma jeszcze przekroczyć czas na wznowienie (z relacji ligi albo z gry na czas) */ zwloki: [number, number] = [0, 0];
  constructor(ziarno: number, mala: MalaGra | null, zegar: Zegar) {
    this.los = new Los(ziarno); this.mala = mala; this.minutMeczu = zegar.mecz; this.skala = zegar.okres / zegar.minuty;
    const d = (sd: Strona): Dru => ({ sd, kier: sd ? -1 : 1, z: [], gole: 0, blok: { linia: 38, pressing: 62, dlugosc: 32, szerokosc: 42, intensywnosc: 0.5, pulapka: false }, styl: STYL_ZWYKLY, st: PUSTE(), spal: 0, press: null, aseku: null, od: 0 }); this.dr = [d(0), d(1)];
  }
  dodaj(z: Zaw) { this.zaw.push(z); this.dr[z.sd].z.push(z); this.po.set(z.id, z); }
  /** zawodnicy drużyny na boisku */ na(sd: Strona): Zaw[] { return this.dr[sd].z.filter((z) => !z.poza); }
  bramkarz(sd: Strona): Zaw | undefined { return this.dr[sd].z.find((z) => z.br && !z.poza); }
  odl(z: Zaw, x: number, y: number) { return H(z.c.p[0] - x, z.c.p[1] - y); }
  najblizszy(x: number, y: number, sd: Strona, bez?: Zaw | null, zBr = true): { z: Zaw | null; d: number } { let n: Zaw | null = null, d = 1e9; for (const z of this.dr[sd].z) { if (z.poza || z === bez || (!zBr && z.br)) continue; const q = this.odl(z, x, y); if (q < d) { d = q; n = z; } } return { z: n, d }; }
  wolny(z: Zaw) { return !z.poza && z.stun <= 0 && !z.a; }
  /** przycisk PODWOJENIE: kto pomaga i do kiedy; przycisk WYJŚCIE: do kiedy bramkarz tej strony idzie do piłki (gra/polecenia.ts) */ pomocO: { z: Zaw; do: number } | null = null; wyjscieDo: [number, number] = [0, 0];
  steruje(z: Zaw) { return this.reczny && z === this.ster; }
  /** zawodnik wybrany przez gracza — także w trakcie odbioru, gdy gałka chwilowo go nie prowadzi */ palec(z: Zaw) { return this.czl === z.sd && z === this.ster; }
  licz(k: string) { (this.rodzaje[k] ??= [0, 0, 0])[0]++; }

  // ——— to daje każdy silnik po swojemu ———
  abstract krok(dt: number, we?: Wejscie): void;
  abstract rozpocznij(sd: Strona): void;
  abstract przerwa(typ: RodzajWzn, sd: Strona, x: number, z: number, czas: number): void;
  abstract upadek(z: Zaw, s?: number): void;
  abstract spotkanie(z: Zaw): { t: number; d: number };
  abstract nogaDoPilki(z: Zaw): "l" | "r";
  abstract sily(sd: Strona): [number, number];
  /** Strzał w serii karnych (Przepis 10.3): pozostali i bramkarz strzelających zostają na miejscach, strzelec robi jeszcze dwa kroki i patrzy za piłką — dobitki nie ma. */
  wSerii(z: Zaw) { const c = z.c, w = this.wzn, m = z === w?.kto ? [w.x + this.dr[z.sd].kier * 1.4, w.z + (c.p[1] - w.z) * 0.5] : this.cele.get(z.id); if (!m) { c.celV = 0; return; } c.cel = [m[0], m[1]]; const d = Math.hypot(m[0] - c.p[0], m[1] - c.p[1]); c.celV = d > 0.35 ? Math.min(2, d * 2) : 0; }
  /** Kolejny rzut karny serii (Przepis 10): wykonawca z listy trenera. */ abstract karnySerii(sd: Strona, wykonawca?: string, los?: LosKarnego): void;
}
