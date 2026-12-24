// B1 (2.1.20) — naprawa zapisów zepsutych przez pierwsze wczytanie nowej gry w wersjach do 2.1.20.
// Dawna nowa gra nie ustawiała s.karieryWersja, więc pierwsze wczytanie uruchamiało odswiezKarieryRealne (swiat.ts) na świeżym
// świecie: dawny dorobekZGry brał cały prawdziwy dorobek otwartego etapu za zdobyty w grze (mecze i gole ×2), a reprezentacje
// dostawały „dorobek z gry” równy różnicy względem dawnej bazy kadr (podwojone mecze, do = null). Wersja zostawała ustawiona,
// więc kolejne wczytania niczego nie poprawiały.
//
// Naprawa działa tylko tam, gdzie jest pewna: zapis w 1. sezonie kariery (brak historii sezonów). Dla każdego prawdziwego
// zawodnika odtwarzamy z danych gry (karieryRealne, dawna baza karier i kadr) stan świeżej gry F i stan po dawnym, błędnym
// pierwszym wczytaniu B (ten sam algorytm co przed poprawką, z porządkowaniem karier jak przy wczytaniu). Zawodnik jest
// naprawiany, gdy jego zapis to dokładnie B (albo B + zmiany z gry, które da się rozpoznać: transfer w trakcie sezonu zamyka
// etap z dopisanym sezonem `sez`, mecze w reprezentacji tylko dokładają). Wtedy odejmujemy podwojony dorobek raz (B − F).
// Zawodnika, którego zapis nie pasuje ani do F, ani do B, nie ruszamy (liczony jako pominięty).
import { KARIERY_STARE_DANE } from "../daneLeniwe";
import KADRY_REALNE from "../../../assets/kadry-realne.json";
import type { StanGry, WpisKariery, Zawodnik } from "../types";
import { karieraRealnaDane, karieraZDanych, kadryZDanych, kluczRealny } from "./realne";
import { kontekstZawodnika, naprawKariere, sprawdzKariere } from "./sciezka";

type Kadra = NonNullable<Zawodnik["kadry"]>[number];
type Stat = Zawodnik["kadraStat"];
export interface RaportNaprawyB1 {
  /** zapis uznany za zepsuty przez B1 (co najmniej jeden zawodnik dokładnie w stanie B, żaden w stanie F ≠ B) */
  zepsuty: boolean;
  /** powód, gdy naprawa nie była sprawdzana (np. zapis po 1. sezonie) */
  powod?: string;
  realnych: number;
  /** zawodnicy, których dane B1 mogło zmienić (F ≠ B) */
  dotknietych: number;
  /** zawodnicy w stanie F (poprawni) */
  poprawnych: number;
  naprawionych: number;
  /** z rozpoznanymi zmianami z gry (transfer, mecze w kadrze) — też naprawieni */
  zZmianamiGry: number;
  /** bez pewności — nietknięci */
  pominietych: number;
  /** dawne kadry spoza danych gry (nie da się odtworzyć F) — nietknięci */
  kadryBezDanych: number;
}

const kopia = <T,>(x: T): T => (x === undefined ? x : (JSON.parse(JSON.stringify(x)) as T));
const rowne = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const STARE_KADRY = KADRY_REALNE as unknown as Record<string, { druzyna: string; mecze: number; gole?: number }[]>;

/** Dawny (sprzed poprawki) dorobekZGry: etap bez wpisu w dawnej bazie liczony w całości jako dorobek z gry. */
function dorobekZGryDawny(z: Zawodnik, w: WpisKariery): { mecze: number; gole: number; sez?: WpisKariery["sez"] } {
  if (w.sez?.length) return { mecze: w.sez.reduce((a, x) => a + x[1], 0), gole: w.sez.reduce((a, x) => a + x[2], 0), sez: w.sez };
  const st = (KARIERY_STARE_DANE.dane() as unknown as Record<string, { klub: string; od: number; mecze?: number; gole?: number }[]>)[`${z.imie} ${z.nazwisko}|${z.dataUr ?? ""}`];
  const bazowy = st?.find((x) => x.klub === w.klub && x.od === w.od);
  return { mecze: Math.max(0, w.mecze - (bazowy?.mecze ?? 0)), gole: Math.max(0, w.gole - (bazowy?.gole ?? 0)) };
}

/** Kariera po dawnym pierwszym wczytaniu (odswiezKarieryRealne sprzed poprawki + krok „spójność karier”) świeżej kariery `F`
 *  zawodnika stojącego w klubie `klubId` (ten sam kod co w swiat.ts do 2.1.20, na kopii). */
export function karieraPoDawnymWczytaniu(s: StanGry, z: Zawodnik, F: WpisKariery[], klubId: string, start: number): WpisKariery[] {
  const zz = { ...z, kariera: kopia(F), klubId } as Zawodnik;
  const pocz = karieraZDanych(start, z.imie, z.nazwisko, z.dataUr, "");
  if (pocz) {
    const wGrze = (zz.kariera ?? []).filter((w) => w.od > start);
    const spinajacy = (zz.kariera ?? []).find((w) => w.od <= start && (w.do === null || w.do > start));
    for (const o of pocz.filter((w) => w.do === null)) {
      if (spinajacy && spinajacy.klub === o.klub) {
        const stary = dorobekZGryDawny(zz, spinajacy);
        o.mecze += stary.mecze; o.gole += stary.gole; if (stary.sez) o.sez = stary.sez;
        if (spinajacy.do !== null) o.do = spinajacy.do;
      } else if (wGrze.length) o.do = wGrze[0].od;
    }
    zz.kariera = naprawKariere([...pocz, ...wGrze], { sezon: s.sezon, rokUr: Number(z.dataUr!.slice(-4)) || undefined, obecnyKlub: s.kluby[klubId]?.nazwa ?? "", macierzysty: z.macierzysty ? s.kluby[z.macierzysty]?.nazwa : undefined });
  }
  const ctx = kontekstZawodnika(s, zz); // krok „spójność karier” po „kariery realne” (ui/zapis.ts)
  if (sprawdzKariere(zz.kariera!, ctx).length) zz.kariera = naprawKariere(zz.kariera!, ctx);
  return zz.kariera!;
}

/** Kadry świeżej gry (kadryRealne) i po dawnym pierwszym wczytaniu (różnica względem dawnej bazy kadr dopisana drugi raz). */
function kadryFiB(z: Zawodnik): { F: { kadry: Kadra[]; stat: Stat }; B: { kadry: Kadra[]; stat: Stat } } | undefined {
  const f = { imie: z.imie, nazwisko: z.nazwisko, dataUr: z.dataUr } as Zawodnik;
  if (!kadryZDanych(f)) return undefined;
  const wGrzeK = new Map<string, { mecze: number; gole: number; od?: number }>();
  const dawne = STARE_KADRY[kluczRealny(z.imie, z.nazwisko, z.dataUr)] ?? [];
  for (const k of f.kadry ?? []) {
    const d = dawne.find((x) => x.druzyna === k.druzyna);
    const m = k.mecze - (d?.mecze ?? 0), g = k.gole - (d?.gole ?? 0);
    if (m > 0) wGrzeK.set(k.druzyna, { mecze: m, gole: Math.max(0, g), od: k.od });
  }
  const b = { imie: z.imie, nazwisko: z.nazwisko, dataUr: z.dataUr, kadry: kopia(f.kadry), kadraStat: kopia(f.kadraStat) } as Zawodnik;
  kadryZDanych(b, wGrzeK);
  return { F: { kadry: f.kadry!, stat: f.kadraStat }, B: { kadry: b.kadry!, stat: b.kadraStat } };
}

// FB: zapis pasuje i do świeżej gry jednego wariantu, i do błędnego wczytania innego — rozstrzyga ocena całego zapisu
const tenSamUklad = (F: WpisKariery[], C: WpisKariery[]) => F.length === C.length && F.every((w, i) => w.klub === C[i].klub && w.od === C[i].od);
type Wynik<T> = { stan: "F" } | { stan: "B"; nowe: T } | { stan: "FB"; nowe: T } | { stan: "gra"; nowe: T } | { stan: "?" } | { stan: "nd" };

/** Kariera: F (bez zmian), B (→ F), B + transfer w grze (etap zamknięty z sezonem `sez`) → odjęcie B − F, albo „?”.
 *  F świeżej gry = prawdziwa kariera do startu z otwartym etapem w klubie ze świata (swiat.ts: karieraRealna), ewentualnie
 *  z wypożyczeniem z okna startowego (swiat.ts: przejscieDoKlubu); klub w chwili pierwszego wczytania: obecny albo klub etapu
 *  trwającego od startu (wolni zawodnicy: bez klubu). Sprawdzamy wszystkie warianty — naprawa tylko przy jednoznacznym dopasowaniu. */
function ocenKariere(s: StanGry, z: Zawodnik, start: number): Wynik<WpisKariery[]> {
  const C = z.kariera ?? [];
  if (!karieraRealnaDane(z.imie, z.nazwisko, z.dataUr)?.e.length) return { stan: "nd" };
  const nazwa = (id?: string | null) => (id && s.kluby[id] ? s.kluby[id].nazwa : undefined);
  const idKlubu = (n: string) => Object.values(s.kluby).find((k) => k.nazwa === n)?.id;
  const etapyStartu = C.filter((w) => w.od <= start && (w.do === null || w.do >= start)).map((w) => w.klub);
  // klub, w którym nowa gra utworzyła zawodnika — warianty od najbardziej prawdopodobnego: wypożyczony z okna startowego
  // (etap klubu macierzystego + wypożyczenie), obecny albo macierzysty, ostatni etap trwający od startu (zawodnik zwolniony
  // przed pierwszym wczytaniem), pozostałe etapy trwające od startu. Rozstrzyga pierwszy wariant z dokładnym dopasowaniem.
  const wyp = nazwa(z.klubId), wlasc = nazwa(z.macierzysty);
  const zDanych = (n: string) => karieraZDanych(start, z.imie, z.nazwisko, z.dataUr, n);
  const ostatni = etapyStartu[etapyStartu.length - 1];
  const tury: (() => (WpisKariery[] | undefined)[])[] = [
    () => (wyp && wlasc && wyp !== wlasc ? [((F) => F && [...F, { klub: wyp, od: start, do: null, mecze: 0, gole: 0, wypozyczenie: true, z: wlasc }])(zDanych(wlasc))] : []),
    () => [wyp, wlasc].filter((n): n is string => !!n).map(zDanych),
    () => (ostatni && ostatni !== wyp && ostatni !== wlasc ? [zDanych(ostatni)] : []),
    () => [...new Set(etapyStartu)].filter((n) => n !== wyp && n !== wlasc && n !== ostatni).map(zDanych),
  ];
  const klubyWczytania = [...new Set([z.klubId ?? "", ...etapyStartu.map(idKlubu).filter((x): x is string => !!x)])];
  type Para = { F: WpisKariery[]; B: WpisKariery[]; teraz: boolean }; // teraz: klub wczytania = obecny (bez transferu w grze)
  const paryDla = (lista: (WpisKariery[] | undefined)[]): Para[] => {
    const pary: Para[] = [];
    for (const F of lista) {
      if (!F || pary.some((p) => rowne(p.F, F))) continue;
      for (const kid of klubyWczytania) pary.push({ F, B: karieraPoDawnymWczytaniu(s, z, F, kid, start), teraz: kid === (z.klubId ?? "") });
    }
    return pary;
  };
  const jedno = (l: WpisKariery[][]): Wynik<WpisKariery[]> | undefined => (l.length && l.every((x) => rowne(x, l[0])) ? { stan: "B", nowe: kopia(l[0]) } : l.length ? { stan: "?" } : undefined);
  const wszystkie: Para[] = [];
  for (const tura of tury) {
    const pary = paryDla(tura()); wszystkie.push(...pary);
    // dokładne dopasowania tylko z obecnym klubem wczytania (bez transferu od startu)
    const teraz = pary.filter((p) => p.teraz), dotk = teraz.filter((p) => !rowne(p.F, p.B));
    if (pary.some((p) => rowne(p.F, p.B) && rowne(C, p.F))) return { stan: "nd" }; // świeża kariera, której B1 nie zmienia (przy którymkolwiek klubie wczytania)
    // B1 zmienia tylko liczby, koniec etapu i znacznik wypożyczenia — wariant F z innymi etapami niż zapis odpada (bez pewności)
    const exB = jedno(dotk.filter((p) => rowne(C, p.B) && tenSamUklad(p.F, C)).map((p) => p.F));
    if (dotk.some((p) => rowne(C, p.F))) return exB?.stan === "B" ? { stan: "FB", nowe: exB.nowe } : { stan: "F" };
    if (exB) return exB;
  }
  if (!wszystkie.some((p) => !rowne(p.F, p.B))) return { stan: "nd" };
  // B + zmiany z gry: te same etapy co B, różnią się tylko mecze/gole (F vs B); etap otwarty w B mógł zostać zamknięty
  // transferem — wtedy przyrost meczów i goli musi się równać sezonowi z gry dopisanemu w `sez`. Pasuje wariant, którego
  // B1 nie zmienia (F = B) → zawodnik nietknięty; pasuje tylko wariant zmieniony → odjęcie B − F.
  const zGry = (w: WpisKariery, j: 1 | 2) => (w.sez ?? []).filter((x) => x[0] >= start).reduce((a, x) => a + (x[j] as number), 0);
  const zmiany: WpisKariery[][] = []; let bezZmianB1 = false;
  for (const { F, B } of wszystkie) {
    if (F.length !== B.length || C.length < B.length) continue;
    if (!F.every((w, i) => rowne({ ...w, mecze: 0, gole: 0 }, { ...B[i], mecze: 0, gole: 0 }))) continue;
    const nowe = kopia(C); let pasuje = true;
    for (let i = 0; i < B.length && pasuje; i++) {
      const c = nowe[i], b = B[i], f = F[i];
      if (c.klub !== b.klub || c.od !== b.od || !!c.wypozyczenie !== !!b.wypozyczenie) pasuje = false;
      else if (!rowne(c, b) && (b.do !== null || c.mecze - b.mecze !== zGry(c, 1) - zGry(b, 1) || c.gole - b.gole !== zGry(c, 2) - zGry(b, 2))) pasuje = false;
      else { c.mecze -= b.mecze - f.mecze; c.gole -= b.gole - f.gole; }
    }
    if (pasuje) { if (rowne(F, B)) bezZmianB1 = true; else zmiany.push(nowe); }
  }
  if (bezZmianB1) return zmiany.length ? { stan: "?" } : { stan: "nd" };
  const g = jedno(zmiany);
  return g ? (g.stan === "B" ? { stan: "gra", nowe: g.nowe } : g) : { stan: "?" };
}

/** Kadra A w zestawieniach (kadraStat): ta sama reguła co kadryZDanych, z przesunięciem o B − F przy meczach z gry. */
function ocenStat(C: Stat, F: Stat, B: Stat): Wynik<Stat> {
  if (rowne(F, B)) return { stan: "nd" };
  if (rowne(C, F)) return { stan: "F" };
  if (rowne(C, B)) return { stan: "B", nowe: kopia(F) };
  if (C && F && B && C.kraj === B.kraj && F.kraj === B.kraj && C.mecze >= B.mecze && C.gole >= B.gole) return { stan: "gra", nowe: { ...C, mecze: C.mecze - (B.mecze - F.mecze), gole: C.gole - (B.gole - F.gole) } };
  return { stan: "?" };
}

/** Kadry: F, B (→ F) albo B + mecze z gry (każda drużyna z B co najmniej tyle, nowe drużyny na końcu) → odjęcie B − F;
 *  drużyna bez meczów w grze wraca do `do` z danych. */
function ocenKadry(z: Zawodnik): { kadry: Wynik<Kadra[]>; stat: Wynik<Stat> } | "bezDanych" {
  const fb = kadryFiB(z);
  if (!fb) {
    // kadry spoza danych gry: dawne wczytanie przepisywało je z do = null, bez debiutu i turniejów — stanu świeżej gry nie
    // odtworzymy. Wpis z gry (generatorSwiataReprezentacji/powolania: zapiszDorobek) ma zawsze debiut, więc go nie podejrzewamy.
    const podejrzane = (z.kadry ?? []).some((k) => k.mecze > 0 && k.do === null && !k.debiut && !k.turnieje?.length);
    return podejrzane ? "bezDanych" : { kadry: { stan: "nd" }, stat: { stan: "nd" } };
  }
  const { F, B } = fb, C = z.kadry ?? [];
  const stat = ocenStat(z.kadraStat, F.stat, B.stat);
  if (rowne(F.kadry, B.kadry)) return { kadry: { stan: "nd" }, stat };
  if (rowne(C, F.kadry)) return { kadry: { stan: "F" }, stat };
  if (rowne(C, B.kadry)) return { kadry: { stan: "B", nowe: kopia(F.kadry) }, stat };
  if (C.length < B.kadry.length) return { kadry: { stan: "?" }, stat };
  const nowe = kopia(C);
  for (let i = 0; i < B.kadry.length; i++) {
    const c = nowe[i], b = B.kadry[i], f = F.kadry[i];
    if (!f || c.druzyna !== b.druzyna || f.druzyna !== b.druzyna || c.od !== b.od || c.mecze < b.mecze || c.gole < b.gole) return { kadry: { stan: "?" }, stat };
    if ((b.turnieje ?? []).some((t) => !(c.turnieje ?? []).includes(t))) return { kadry: { stan: "?" }, stat };
    const wGrze = c.mecze > b.mecze;
    c.mecze -= b.mecze - f.mecze; c.gole -= b.gole - f.gole;
    if (!wGrze && c.do === null) c.do = f.do;
  }
  return { kadry: { stan: "gra", nowe }, stat };
}

/** Wykrywa i naprawia skutki B1 (raz na zapis: s.naprawaB1). Wołane przy wczytaniu PRZED krokiem „kariery realne”. */
export function naprawB1(s: StanGry): RaportNaprawyB1 {
  const r: RaportNaprawyB1 = { zepsuty: false, realnych: 0, dotknietych: 0, poprawnych: 0, naprawionych: 0, zZmianamiGry: 0, pominietych: 0, kadryBezDanych: 0 };
  if (s.naprawaB1) return { ...r, powod: "już sprawdzony" };
  s.naprawaB1 = 1;
  if (s.karieryWersja === undefined) return { ...r, powod: "zapis bez wersji karier (nigdy nie wczytany dawnym kodem)" };
  if ((s.historia ?? []).length) return { ...r, powod: "zapis po 1. sezonie — bez pewności" };
  const start = s.sezon;
  type Plan = { z: Zawodnik; k: Wynik<WpisKariery[]>; n: ReturnType<typeof ocenKadry> };
  const plany: Plan[] = [];
  for (const z of Object.values(s.zawodnicy ?? {})) {
    if (!z?.realny || !z.dataUr) continue;
    r.realnych++;
    plany.push({ z, k: ocenKariere(s, z, start), n: ocenKadry(z) });
  }
  const stany = (p: Plan) => [p.k.stan, ...(p.n === "bezDanych" ? [] : [p.n.kadry.stan, p.n.stat.stan])];
  // zapis zepsuty: ktoś dokładnie w stanie B, nikt w stanie F (F ≠ B) — w poprawnym zapisie B nie wystąpi
  const nB = plany.filter((p) => stany(p).includes("B")).length, nF = plany.filter((p) => stany(p).includes("F")).length;
  r.zepsuty = nB > 0 && nF === 0;
  for (const p of plany) {
    const st = stany(p);
    if (p.n === "bezDanych") { r.kadryBezDanych++; if (r.zepsuty) { r.dotknietych++; r.pominietych++; } continue; }
    if (st.every((x) => x === "nd")) continue;
    r.dotknietych++;
    if (!r.zepsuty) { if (st.every((x) => x === "nd" || x === "F" || x === "FB")) r.poprawnych++; else r.pominietych++; continue; }
    if (st.includes("?") || st.includes("F")) { r.pominietych++; continue; }
    if (p.k.stan === "B" || p.k.stan === "FB" || p.k.stan === "gra") p.z.kariera = p.k.nowe;
    if (p.n.kadry.stan === "B" || p.n.kadry.stan === "gra") p.z.kadry = p.n.kadry.nowe;
    if (p.n.stat.stan === "B" || p.n.stat.stan === "gra") p.z.kadraStat = p.n.stat.nowe;
    r.naprawionych++; if (st.includes("gra")) r.zZmianamiGry++;
  }
  return r;
}
