// 2.1.23 (sesja 3) — transmisja meczu hali i plaży w scenie 3D TYM SAMYM kodem co 11 × 11 (audyt komentarza i belki FP):
// • komentarz: duet sprawozdawca + ekspert z puli komentatorów świata (komentarz3d: duetMeczuSwiata, Komentator, NapisyKomentarza —
//   napisy i głos) słucha szyny zdarzeń 3D (three/zdarzenia3d); scena hali nie nadaje minut i gwizdków (MeczGrany3D robi to tylko dla
//   11 × 11 — nadajMinute), więc nadaje je ta transmisja z minut silnika hali (minutaFP), tak jak nadajMinute w 11 × 11;
// • belka i plansze: wynik odsłaniany golem w 3D (jak 11 × 11 — bez zdradzania gola na początku minuty), zegar okresu i faule
//   akumulowane z minut silnika hali (te same, z których rdzeń 3D gra rzut z 10 m), belka strzelca i czerwonej kartki (DolnaBelkaTV),
//   składy i sędziowie przed meczem (PlanszaListySkladowTV, PlanszaSedziowTVKarta), statystyki w przerwie i po meczu (StatystykiTVKarta).
// Przepisy (źródła tylko tutaj): futsal — 2 × 20 min czystej gry bez doliczonego czasu, faule akumulowane drużyny w połowie (od 6. rzut
// z 10 m), przerwa na żądanie 1 min w każdej połowie, zmiany lotne bez limitu, po czerwonej kartce osłabienie 2 min albo do straconego
// gola (FIFA Futsal Laws of the Game 2025/26, Przepisy 3, 7, 12, 13); plaża — 3 × 12 min, bez remisu (dogrywka 3 min, potem rzuty karne),
// bez spalonego, zmiany bez limitu, po czerwonej kartce uzupełnienie po 2 min (FIFA Beach Soccer Laws of the Game 2024/25, Przepisy 3,
// 7, 10, 12). Sędziowie: sędzia, drugi sędzia, trzeci sędzia, sędzia mierzący czas (Przepisy 5–6 obu dyscyplin).
// MODEL: poziom komentarza wg realizacji (pełna TV / internet — duet, stream — jeden głos, nagranie — amatorski), minuta gola na belce
// (minuta silnika hali, w której padł gol w 3D), statystyki = suma minut silnika hali (strzały i faule — MinutaFP.delta; strzały celne —
// gol albo obrona kończąca sekwencję minuty; faule w połowach — jak plansza końcowa transmisji FE z nagrań gracza).
// Czysty moduł (bez Reacta) — tester parytetu sekcja 100.
import type { StanGry } from "../../engine/types";
import { belkaTV, napisPoOkresie, statystykiZBoiska, wSerii } from "../mecz2/rozstrzygniecie";
import type { LigaFP, MeczFP } from "../../engine/futsalPlaza/typy";
import type { MinutaFP } from "../../engine/futsalPlaza/minutaFP";
import { RE_PRZERWY_NA_ZADANIE, type WpisRelacji } from "../../engine/futsalPlaza/relacja";
import type { TablicaTV } from "../../engine/futsalPlaza/grafikaTV";
import { skrotTV } from "../../engine/futsalPlaza/grafikaTV";
import { obsadaFP } from "../../engine/futsalPlaza/sedziowie";
import type { Realizacja } from "../../engine/realizmMeczu/oprawaRozgrywek/typy";
import type { GrafikaZdarzenia, PlanszaSedziowTV, PlanszaSkladuTV, ProfilOprawyTV, StatystykiTV, WierszStatystykTV, ZawodnikPlanszy } from "../../engine/realizmMeczu/oprawaTV";
import type { Strona, Zdarzenie3D } from "../three/zdarzenia3d";
import type { KontekstKomentarza } from "../komentarz3d/komentator";
import { duetMeczu, duetMeczuSwiata } from "../komentarz3d/duet";
import type { MeczDoPrzydzialu } from "../komentarz3d/duet/typy";
import { barwyKlubu } from "../../data/barwy";
import { barwyKadryPoNazwie } from "../reprezentacje/herbFederacji"; // kadra: barwy ze strojów kraju (G60, sesja 7)

export interface MeczTransmisjiFP { L: LigaFP; kol: number; m: MeczFP; nazwy: [string, string]; sklady: [string[], string[]]; lawka?: [string[], string[]];
  /** numer z protokołu, gdy osoba nie jest zawodnikiem świata gry (skład zastępczy) */ zawodnik?: (id: string) => { numer?: number; nazwisko?: string } | undefined;
  kapitanowie?: [string | undefined, string | undefined] }

const SD: Strona[] = ["dom", "gosc"];
/** Długość okresu [min] i liczba okresów (Przepis 7). */
export const okresyFP = (dysc: "futsal" | "plaza") => (dysc === "futsal" ? { dl: 20, n: 2 } : { dl: 12, n: 3 });

/** MODEL: szczebel komentarza (skala 11 × 11: ≤ 3 duet, 4–5 jeden głos, niżej amatorski) wg realizacji meczu hali / plaży (oprawaTV FP). */
export const poziomKomentarzaFP = (r: Realizacja): number => (r === "tv" || r === "tv_lekka" ? 1 : r === "stream_zpn" || r === "stream_klub" ? 4 : 6);

/** Osoba z protokołu: zawodnik świata gry (imię, nazwisko, numer, kraj) albo numer ze składu zastępczego. */
export function osobaFP(s: StanGry, t: MeczTransmisjiFP, id: string): { imie: string; nazwisko: string; nr?: number; kraj?: string; strona?: Strona; br: boolean } | undefined {
  const sd = t.sklady[0].includes(id) || t.lawka?.[0].includes(id) ? 0 : t.sklady[1].includes(id) || t.lawka?.[1].includes(id) ? 1 : undefined;
  const z = s.zawodnicy[id], zh = t.zawodnik?.(id);
  if (!z && !zh) return undefined;
  return { imie: z?.imie ?? "", nazwisko: z?.nazwisko ?? zh?.nazwisko ?? "", nr: z?.numer ?? zh?.numer, kraj: z?.kraj, strona: sd === undefined ? undefined : SD[sd], br: sd !== undefined && t.sklady[sd][0] === id };
}

/** Kontekst komentarza meczu hali / plaży dla wspólnego komentatora (komentarz3d/Komentator przez NapisyKomentarza `wlasny`). */
export function kontekstKomentarzaFP(s: StanGry, t: MeczTransmisjiFP, o: { realizacja: Realizacja; widzow: number; pojemnosc: number }): { kontekst: KontekstKomentarza; klucz: string } {
  const poziom = poziomKomentarzaFP(o.realizacja), klucz = `${t.L.key}|${t.kol}|${t.m.a}|${t.m.b}`;
  const mp: MeczDoPrzydzialu = { dom: t.nazwy[0], gosc: t.nazwy[1], poziom, rozgrywki: "liga", dyscyplina: t.L.dysc, liga: t.L.nazwa };
  let duet; try { duet = duetMeczuSwiata(s, mp); } catch { duet = duetMeczu(mp); }
  let h = 2166136261; for (const ch of `${klucz}|${s.sezon}`) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  const kontekst: KontekstKomentarza = {
    osoba: (id) => { const x = osobaFP(s, t, id); return x?.strona && x.nazwisko ? { imie: x.imie, nazwisko: x.nazwisko, kraj: x.kraj, strona: x.strona, bramkarz: x.br } : undefined; },
    bramkarz: (sd) => t.sklady[sd === "dom" ? 0 : 1][0],
    druzyny: { dom: t.nazwy[0], gosc: t.nazwy[1] }, poziom, widzow: o.widzow, pojemnosc: o.pojemnosc,
    liniowi: false, var: false, // hala i plaża: bez asystentów z chorągiewkami (Przepisy 5–6), bez spalonego; bez VAR w ligach hali i plaży
    ziarno: h >>> 0, duet, fauleZZewnatrz: t.L.dysc === "futsal",
  };
  return { kontekst, klucz };
}

/** `celne` — strzały celne (gol albo obrona bramkarza w sekwencji minuty silnika hali — to samo, co gra scena 3D); `faulePol` — faule
 *  drużyn w 1. i 2. połowie (futsal; suma = `faule`). Strzałów w obramowanie, zablokowanych i rzutów rożnych silnik hali nie gra. */
export interface StatyFP { strz: [number, number]; faule: [number, number]; czerw: [number, number]; celne: [number, number]; faulePol: [number, number][] }
const nowyStaty = (): StatyFP => ({ strz: [0, 0], faule: [0, 0], czerw: [0, 0], celne: [0, 0], faulePol: [] });
/** Grafika zdarzenia do kolejki belki (gol, czerwona kartka) i napis pod belką. */
export type WpisOprawyFP = { g: Extract<GrafikaZdarzenia, { typ: "gol" | "kartka" }>; sd: 0 | 1 } | { napis: string } | { statystyki: StatystykiTV };

/** Stan transmisji jednego meczu hali / plaży: minuty silnika hali → szyna zdarzeń (komentarz, dźwięk), belka, grafiki. */
export class TransmisjaFP {
  min = -1; okres = 1; przed: [number, number] = [0, 0]; wynik: [number, number] = [0, 0]; fauleAkum: [number, number] = [0, 0];
  staty: StatyFP = nowyStaty();
  private goleZaw = new Map<string, number>(); private nrG = 0;
  readonly dlugosc: number; readonly dl: number;
  constructor(readonly s: StanGry, readonly t: MeczTransmisjiFP, readonly p: Pick<ProfilOprawyTV, "gol" | "kartka" | "statystyki">, readonly wpisy: WpisRelacji[] = []) {
    const o = okresyFP(t.L.dysc); this.dl = o.dl; this.dlugosc = o.dl * o.n;
  }
  private kontekst?: KontekstKomentarza;
  /** Kontekst komentarza tego meczu: stan meczu (wynik, minuta, okres, faule akumulowane) dla komentatora tworzonego od nowa po
   *  powtórce (NapisyKomentarza milknie w powtórce, jak w 11 × 11) — bez tego zaczynałby od 0:0. */
  podepnij(k: KontekstKomentarza) { this.kontekst = k; this.synchronizuj(); }
  private synchronizuj() { const k = this.kontekst; if (!k) return;
    k.gd = this.wynik[0]; k.gg = this.wynik[1]; k.min = Math.max(0, this.min); k.polowa = this.okres; k.fauleAkum = { dom: this.fauleAkum[0], gosc: this.fauleAkum[1] }; }
  private sluchacze = new Set<(w: WpisOprawyFP) => void>();
  /** Grafiki dla warstwy oprawy (OprawaZdarzenFP); zwraca odpięcie. */
  sluchaj(f: (w: WpisOprawyFP) => void): () => void { this.sluchacze.add(f); return () => { this.sluchacze.delete(f); }; }
  wyslij(ws: WpisOprawyFP[]) { for (const w of ws) for (const f of this.sluchacze) { try { f(w); } catch { /* oprawa nie zatrzymuje meczu */ } } }
  private reset() { this.min = -1; this.okres = 1; this.przed = [0, 0]; this.wynik = [0, 0]; this.fauleAkum = [0, 0]; this.staty = nowyStaty(); this.goleZaw.clear(); }

  /** Minuta `min` pobrana przez scenę (MinutaFP silnika hali). Zwraca zdarzenia do nadania na szynę 3D (gwizdki, minuta — jak
   *  nadajMinute w 11 × 11), przerwy na żądanie w tej minucie (strony) i grafiki (koniec okresu: napis i statystyki). */
  minuta(min: number, w: Pick<MinutaFP, "delta" | "fauleAkum" | "okres" | "czterySekundy"> & { kartki: readonly MinutaFP["kartki"][number][]; sek?: readonly Pick<MinutaFP["sek"][number], "nosnik" | "zdarzenie">[] }): { szyna: Zdarzenie3D[]; timeouty: Strona[]; grafiki: WpisOprawyFP[] } {
    if (min <= this.min || min === 0) this.reset(); // scena zbudowana od nowa — mecz od pierwszej minuty (ten sam przebieg z klucza)
    const szyna: Zdarzenie3D[] = [], grafiki: WpisOprawyFP[] = []; const [dom, gosc] = this.t.nazwy;
    this.wynik = [...this.przed] as [number, number];
    const ev = (polowa: number, wazne?: "przerwa" | "koniec"): Zdarzenie3D => ({ typ: "minuta", min, polowa, gd: this.przed[0], gg: this.przed[1], dom, gosc, ...(wazne ? { wazne } : {}) });
    if (min === 0) szyna.push({ typ: "gwizdek", rodzaj: "start" });
    if (w.okres > this.okres) { // koniec poprzedniego okresu (rozegrany w całości): gwizdek, przerwa / koniec tercji, statystyki
      szyna.push(ev(this.okres, "przerwa"), { typ: "gwizdek", rodzaj: "przerwa" });
      grafiki.push({ napis: this.napisOkresu(this.okres) }); const st = this.statystyki("przerwa"); if (st) grafiki.push({ statystyki: st });
    }
    this.okres = w.okres; this.min = min; this.fauleAkum = [...w.fauleAkum] as [number, number];
    szyna.push(ev(w.okres));
    const S = this.staty, fp = (S.faulePol[w.okres - 1] ??= [0, 0]);
    for (const j of [0, 1] as const) { S.strz[j] += w.delta.strz[j]; S.faule[j] += w.delta.faule[j]; fp[j] += w.delta.faule[j]; this.przed[j] += w.delta.gole[j]; S.celne[j] += w.delta.gole[j]; }
    // strzał celny bez gola: sekwencja minuty kończy się obroną bramkarza (zdarzenie „obrona” — scena gra ją tak samo); atakuje drużyna
    // pierwszego nośnika sekwencji. Bez nowych losowań — tylko odczyt minuty silnika hali.
    { const sq = w.sek ?? [], ost = sq[sq.length - 1], kto = sq.length ? this.strona(sq[0].nosnik) : undefined;
      if (ost?.zdarzenie === "obrona" && kto !== undefined && S.celne[kto] < S.strz[kto]) S.celne[kto]++; }
    for (const k of w.kartki) this.staty.czerw[k.kto]++;
    // przerwa na żądanie (futsal, Przepis 7) — wpis relacji meczu w tej minucie (ten sam tekst co w panelu i na tablicy)
    const timeouty = this.t.L.dysc !== "futsal" ? [] : this.wpisy.filter((x) => Number(x.min.split(":")[0]) === min && RE_PRZERWY_NA_ZADANIE.test(x.tekst))
      .map((x) => (RE_PRZERWY_NA_ZADANIE.exec(x.tekst)?.[1] === this.t.L.druzyny[this.t.m.a].nazwa ? "dom" : "gosc") as Strona);
    // 2.2.0 (H25): napis pod belką przy przekroczeniu 4 sekund przy wznowieniu (MeczFP.c4 z wyniku silnika; piłka dla rywala) — ta sama
    // minuta, w której sędzia w 3D odlicza ręką (scenaMeczuFP.sygnalySedziowFP). Przerwa na żądanie ma już napis z tablicy (MostOprawyFP).
    for (const c of w.czterySekundy ?? []) grafiki.push({ napis: `PRZEKROCZONE 4 SEKUNDY · ${(c.kto === 0 ? dom : gosc).toUpperCase()} · PIŁKA DLA RYWALA` });
    this.synchronizuj();
    return { szyna, timeouty, grafiki };
  }
  /** Koniec meczu (scena odegrała ostatnią minutę): wynik końcowy na szynę i gwizdek, napis końca i statystyki meczu. */
  koniec(): { szyna: Zdarzenie3D[]; grafiki: WpisOprawyFP[] } {
    this.wynik = [...this.przed] as [number, number];
    const szyna: Zdarzenie3D[] = [{ typ: "minuta", min: this.dlugosc, polowa: this.okres, gd: this.przed[0], gg: this.przed[1], dom: this.t.nazwy[0], gosc: this.t.nazwy[1] }, { typ: "gwizdek", rodzaj: "koniec" }];
    const m = this.t.m; const dop = m.roz === "karne" && m.karne ? ` · KARNE ${m.karne[0]}:${m.karne[1]}` : m.roz === "dogr" ? " · PO DOGRYWCE" : "";
    const grafiki: WpisOprawyFP[] = [{ napis: `KONIEC MECZU${dop}` }]; const st = this.statystyki("koniec"); if (st) grafiki.push({ statystyki: st });
    return { szyna, grafiki };
  }
  private strona(id?: string): 0 | 1 | undefined { if (!id) return undefined; const t = this.t;
    return t.sklady[0].includes(id) || t.lawka?.[0].includes(id) ? 0 : t.sklady[1].includes(id) || t.lawka?.[1].includes(id) ? 1 : undefined; }
  /** Napis pod belką po okresie: futsal „PRZERWA”, plaża „KONIEC 1. TERCJI” (Przepis 7). */
  napisOkresu(okres: number) { return napisPoOkresie(this.t.m, okres) ?? this.t.L.dysc === "futsal" ? "PRZERWA" : `KONIEC ${okres}. TERCJI`; }

  /** Gol w 3D (szyna): wynik na belce rośnie dopiero teraz (jak odsłonięcie wyniku w 11 × 11) — i belka strzelca. */
  gol(z: Extract<Zdarzenie3D, { typ: "gol" }>): WpisOprawyFP | null {
    if (wSerii(this.t.m, this.min)) return null;
    const j = z.strona === "dom" ? 0 : 1; this.wynik[j] = Math.min(this.wynik[j] + 1, this.przed[j]); // nie więcej niż silnik hali po tej minucie
    this.synchronizuj();
    if (this.p.gol === "brak") return null;
    const o = z.kto ? osobaFP(this.s, this.t, z.kto) : undefined; const n = z.kto ? (this.goleZaw.get(z.kto) ?? 0) + 1 : 1; if (z.kto) this.goleZaw.set(z.kto, n);
    return { sd: j, g: { typ: "gol", klucz: `fp:gol:${++this.nrG}`, strona: z.strona, klubId: "", nr: o?.nr, imie: o?.imie ?? "", nazwisko: o?.nazwisko ?? "", min: `${Math.max(1, this.min + 1)}'`, rodzaj: z.karny ? "karny" : "gol", wMeczu: n, wynik: [...this.wynik] as [number, number] } };
  }
  /** Czerwona kartka w 3D (szyna): belka z dopiskiem o osłabieniu (Przepis 3 futsalu / Przepis 12 plaży). Żółtych silnik hali nie gra. */
  kartka(z: Extract<Zdarzenie3D, { typ: "kartka" }>): WpisOprawyFP | null {
    if (this.p.kartka === "brak" || z.sztab) return null;
    const o = osobaFP(this.s, this.t, z.kto); const st = z.strona ?? o?.strona; if (!st) return null;
    const powod = z.kolor !== "czerwona" ? undefined : this.t.L.dysc === "futsal" ? "osłabienie: 2 minuty albo do straconego gola" : "osłabienie: 2 minuty";
    return { sd: st === "dom" ? 0 : 1, g: { typ: "kartka", klucz: `fp:k:${z.kto}:${this.min}`, strona: st, klubId: "", nr: o?.nr, imie: o?.imie ?? "", nazwisko: o?.nazwisko ?? "", min: `${Math.max(1, this.min + 1)}'`, kolor: z.kolor, ...(powod ? { powod } : {}) } };
  }

  /** Tablica belki: wynik odsłonięty w 3D, okres i zegar okresu odliczany jak tablica hali (czas czysty, rozdzielczość minuty silnika —
   *  ten sam zegar co HUD sceny), faule akumulowane z minuty silnika (futsal); time-outy z relacji (tablicaTV). Bez doliczonego czasu. */
  tablica(baza: TablicaTV): TablicaTV {
    const fut = this.t.L.dysc === "futsal", m = Math.max(0, this.min); const zost = Math.max(0, Math.min(this.dl, this.dl - (m - (this.okres - 1) * this.dl)));
    return belkaTV(this.t.L.dysc, this.t.m, this.min, { ...baza, ga: this.wynik[0], gb: this.wynik[1], okres: fut ? `${this.okres}. połowa` : `${this.okres}. tercja`, czas: `${zost}:00`, ...(fut ? { faule: [...this.fauleAkum] as [number, number] } : {}) });
  }

  /** Statystyki w przerwie / po meczu (wiersze jak statystykiTV 11 × 11, bez posiadania, rożnych i spalonych — silnik hali ich nie liczy,
   *  spalonego w hali i na plaży nie ma). Brak w profilu realizacji → null. */
  statystyki(etap: "przerwa" | "koniec"): StatystykiTV | null {
    if (this.p.statystyki === "brak") return null; const zywe = statystykiZBoiska(this.t.L.dysc, etap, this.okres); if (zywe) return zywe;
    const w = (etykieta: string, a: number, b: number): WierszStatystykTV => ({ etykieta, dom: String(a), gosc: String(b), udzial: a + b > 0 ? a / (a + b) : 0.5 });
    const S = this.staty, fut = this.t.L.dysc === "futsal", wiersze = [w("STRZAŁY", S.strz[0], S.strz[1]), w("STRZAŁY CELNE", S.celne[0], S.celne[1]), w("FAULE", S.faule[0], S.faule[1])];
    if (fut && etap === "przerwa") wiersze.push(w("FAULE AKUMULOWANE", this.fauleAkum[0], this.fauleAkum[1]));
    // po meczu (futsal): faule w każdej połowie — jak plansza końcowa transmisji (faule akumulowane liczone osobno w połowie, Przepis 12)
    if (fut && etap === "koniec") S.faulePol.slice(0, 2).forEach((f, i) => wiersze.push(w(`FAULE · ${i + 1}. POŁOWA`, f?.[0] ?? 0, f?.[1] ?? 0)));
    if (etap === "koniec" || S.czerw[0] || S.czerw[1]) wiersze.push(w("CZERWONE KARTKI", S.czerw[0], S.czerw[1]));
    const naglowek = etap === "koniec" ? "STATYSTYKI MECZU" : this.t.L.dysc === "futsal" ? "STATYSTYKI · 1. POŁOWA" : `STATYSTYKI · PO ${this.okres}. TERCJI`;
    return { naglowek, wiersze };
  }
}

/** Plansza składu drużyny hali / plaży w kształcie planszy 11 × 11 (PlanszaListySkladowTV): piątka (bramkarz pierwszy, kapitan
 *  jak opaska w scenie) i rezerwowi z protokołu. Bez trenera (dane drużyn hali go nie mają) i bez formacji (zmiany lotne). */
export function planszaSkladuFP(s: StanGry, t: MeczTransmisjiFP, sd: 0 | 1): PlanszaSkladuTV {
  const nazwa = t.nazwy[sd], b = barwyKadryPoNazwie(nazwa) ?? barwyKlubu(nazwa), kap = t.kapitanowie?.[sd] ?? t.sklady[sd][1];
  const zaw = (id: string, i: number): ZawodnikPlanszy => { const o = osobaFP(s, t, id); const nz = o?.nazwisko ?? "";
    return { id, nr: o?.nr ?? 0, imie: o?.imie ?? "", nazwisko: nz, pelne: [o?.imie, nz].filter(Boolean).join(" "), poz: i === 0 ? "BR" : "", slot: "", br: i === 0, k: id === kap, m: false, x: 50, y: 50 }; };
  return { strona: SD[sd] as "dom" | "gosc", klubId: "", nazwa, skrot: skrotTV(nazwa), barwy: [b[0], b[1]], koszulka: { baza: b[0], dodatek: b[1], wzor: "gladka" }, koszulkaBr: { baza: "#f2c418", dodatek: "#111111", wzor: "gladka" },
    formacja: "", formacjaKrotka: "", xi: t.sklady[sd].slice(0, 5).map(zaw), rezerwowi: (t.lawka?.[sd] ?? []).map((id, i) => zaw(id, i + 5)).filter((z) => z.nazwisko || z.nr), trener: "", stopka: "" };
}
/** Plansza sędziów hali / plaży z obsady meczu (sedziowie.ts): sędzia, drugi, trzeci, mierzący czas (Przepisy 5–6). Obsada bez nazwisk
 *  (III liga ZPN — „sędzia ZPN”) → bez planszy. */
export function planszaSedziowFP(s: StanGry, t: MeczTransmisjiFP): PlanszaSedziowTV | null {
  const ob = obsadaFP(s, t.L, t.kol, t.m.a, t.m.b); if (ob.klasa === "ZPN") return null;
  const os = (rola: string, n?: string) => { if (!n) return null; const [imie, ...r] = n.split(" "); return { rola, imie, nazwisko: r.join(" ") }; };
  const osoby = [os("SĘDZIA", ob.sedzia), os("DRUGI SĘDZIA", ob.drugi), os("TRZECI SĘDZIA", ob.trzeci), os("SĘDZIA MIERZĄCY CZAS", ob.czas)].filter((x): x is NonNullable<typeof x> => !!x);
  return { naglowek: "SĘDZIOWIE", osoby };
}
