// Rozgrywki juniorskie — liga i puchar w dwóch kategoriach: U-19 (juniorzy starsi) i U-17 (juniorzy młodsi),
// wzorowane na realiach (Pomorska/Małopolska Liga Juniorów + Puchar ZPN Juniorów). Zgodnie z PZPN kluby od
// klasy A wzwyż mają zespoły juniorskie — uczestnikami są kluby Twojego szczebla (bez najniższej klasy B).
// Twój zespół wystawia realny skład akademii; rywale — siła z renomy i akademii klubu.
import { pucharJuniorow, tytulJuniorow } from "./nagrody";
import { los, poisson, szansa, tasuj, wybierzWazone, odm } from "./losuj";
import { wojKlubu } from "./regiony";
import { zakresUmiej } from "./swiat";
import { skladJun } from "./juniorzy";
import type { KatJun, LigaJun, PucharJun, StanGry, WierszJun, WynikJun, Zawodnik } from "./types";
import { zpnGracza } from "./zpn";
import { rozwinAtrybuty } from "./atrybuty";
import { zKlubem, imieINazwisko } from "./odmiana";
import { wLidze } from "./audyt2026/ligi";
import { CLJ_SKLADY, type GrupaClj, type SkladClj } from "../data/cljSklad";
import { kwestiaOsoby } from "./generatorRozmow/kwestiaOsoby"; // pkt 47: trener akademii nie powtarza oceny co miesiąc

/** Słowa trenera akademii o juniorze miesiąca (pkt 47 cz. 2: bez powtórek tej samej osoby w sezonie). */
const SLOWA_TALENT = ["To materiał na pierwszy zespół.", "Za rok może pukać do seniorów.", "Takiego chłopaka nie wolno nam przegapić.", "Ma coś, czego nie nauczysz — czuje grę.",
  "Jeśli utrzyma głowę, zagra wyżej niż my wszyscy.", "Trzeba mu dać minuty z rezerwami.", "Widzę w nim przyszłego zawodnika pierwszej drużyny.", "Rzadko trafia się taki talent w jednym roczniku.",
  "Na treningach z seniorami nie odstawał ani trochę.", "Za kilka lat będziemy o nim mówić z dumą."] as const;
const SLOWA_ROZWOJ = ["Solidnie się rozwija.", "Pracuje, nie odpuszcza — to procentuje.", "Krok po kroku idzie do przodu.", "Najbardziej cieszy mnie jego regularność.",
  "Zasłużył, był najrówniejszy w tym miesiącu.", "Jeszcze dużo pracy, ale kierunek jest dobry.", "Trening po treningu robi postępy.", "Dał drużynie więcej, niż widać w statystykach.",
  "Słucha uwag i od razu je wprowadza.", "Takich chłopaków potrzebuje każda szatnia."] as const;

const KAT: KatJun[] = ["U19", "U17"];
const MIN_LIGI_JUN = 6; // najmniejsza liga juniorów szczebla (mniej klubów regionu — schodzą do niższej ligi)

function nazwaLigi(s: StanGry, kat: KatJun, poziom: number): string {
  const u = kat === "U19" ? "U-19" : "U-17";
  // Szczebel centralny i makroregionalny jak w realu (CLJ dla najwyższych klubów).
  if (poziom <= 2) return `Centralna Liga Juniorów ${u}`;
  if (poziom <= 4) return `Makroregionalna Liga Juniorów ${u}`;
  const reg = zpnGracza(s).przymiotnik;
  const katNaz = kat === "U19" ? "Juniorów Starszych A1" : "Juniorów Młodszych B1";
  if (poziom <= 5) return `${reg} Liga ${katNaz}`;        // liga wojewódzka
  // 2.1.12: każdy szczebel ma własną nazwę (wcześniej poziomy 8 i 9 były obie „III Liga Okręgowa” — dwa takie same chipy w Meczach)
  const szczebel = ["I", "II", "III", "IV", "V", "VI", "VII"][Math.min(6, Math.max(0, poziom - 6))];
  return `${reg} ${szczebel} Liga Okręgowa ${katNaz}`;    // niższe szczeble (klasa okręgowa/A/B)
}
/** 2.1.12: kto prowadzi rozgrywki ligi juniorów (podpis tabeli zgodny z nagłówkiem): CLJ — PZPN, liga makroregionalna — wojewódzkie
 *  ZPN makroregionu z upoważnienia PZPN, ligi wojewódzkie i okręgowe — wojewódzki ZPN gracza. */
export function organizatorLigiJun(s: StanGry, liga: { nazwa: string; poziom: number }): string {
  if (/^Centralna Liga Juniorów/.test(liga.nazwa) || liga.poziom <= 2) return "Centralną Ligę Juniorów prowadzi PZPN";
  if (/^Makroregionalna/.test(liga.nazwa) || liga.poziom <= 4) return "Ligę makroregionalną prowadzą wojewódzkie ZPN-y makroregionu (z upoważnienia PZPN)";
  return `Rozgrywki prowadzi ${zpnGracza(s).mian}`;
}
function nazwaPucharu(s: StanGry, kat: KatJun): string {
  return `Puchar ${zpnGracza(s).dop} Juniorów ${kat === "U19" ? "U-19" : "U-17"}`;
}


/** Bazowa siła juniorów szczebla = ~72% środka przedziału umiejętności seniorów danej ligi. */
function bazaJun(poziom: number): number {
  const [a, b] = zakresUmiej(poziom);
  return ((a + b) / 2) * 0.72;
}
/** Siła zespołu juniorskiego (skala ~ OVERALL). Twój klub = realny skład akademii (z floorem szczebla);
 *  rywale = baza szczebla ± renoma/akademia. Dzięki temu rozgrywki są wyrównane na każdym poziomie. */
export function silaJun(s: StanGry, klubId: string, kat: KatJun): number {
  const k = s.kluby[klubId];
  if (!k) return bazaJun(7) * (kat === "U17" ? 0.93 : 1); // klub zniknął ze świata w trakcie sezonu (gość pucharu sprzątnięty przy nowym sezonie) — dogrywka siłą szczebla
  const youth = bazaJun(k.poziom);
  const katMn = kat === "U17" ? 0.93 : 1; // młodsi nieco słabsi
  if (klubId === s.mojKlub) {
    const top = skladJun(s, klubId, kat).slice(0, 11);
    const real = top.length ? top.reduce((a, z) => a + z.umiej, 0) / top.length - Math.max(0, 11 - top.length) * 2 : youth * 0.6;
    return Math.max(real, youth * 0.82) * katMn; // realna akademia, ale nie bez szans na swoim szczeblu
  }
  const aN = k.akademia ?? Math.max(1, Math.min(5, Math.round(k.renoma * 5) || 1));
  return (youth + (k.renoma - 0.5) * 10 + (aN - 3) * 1.5) * katMn;
}

function xgJun(atak: number, obr: number): number {
  return 1.25 * Math.exp((atak - obr) / 16);
}
function grajMeczJun(s: StanGry, dom: string, gosc: string, kat: KatJun): WynikJun {
  const sd = silaJun(s, dom, kat) + 2.5 + los(-6, 6); // atut gospodarza + wahania formy
  const sg = silaJun(s, gosc, kat) + los(-6, 6);
  return { dom, gosc, gd: poisson(Math.max(0.15, xgJun(sd, sg))), gg: poisson(Math.max(0.1, xgJun(sg, sd) * 0.92)) };
}

/** Tabela ligi juniorów. */
export function tabelaJun(liga: LigaJun, kluby: Record<string, { nazwa: string }>): WierszJun[] {
  const t: Record<string, WierszJun> = {};
  for (const id of liga.kluby) t[id] = { klubId: id, m: 0, w: 0, r: 0, p: 0, bz: 0, bs: 0, pkt: 0 };
  for (const kol of liga.wyniki) for (const w of kol ?? []) {
    const d = t[w.dom], g = t[w.gosc]; if (!d || !g) continue;
    d.m++; g.m++; d.bz += w.gd; d.bs += w.gg; g.bz += w.gg; g.bs += w.gd;
    if (w.gd > w.gg) { d.w++; g.p++; d.pkt += 3; } else if (w.gd < w.gg) { g.w++; d.p++; g.pkt += 3; } else { d.r++; g.r++; d.pkt++; g.pkt++; }
  }
  return Object.values(t).sort((a, b) => b.pkt - a.pkt || (b.bz - b.bs) - (a.bz - a.bs) || b.bz - a.bz || (kluby[a.klubId]?.nazwa ?? "").localeCompare(kluby[b.klubId]?.nazwa ?? ""));
}

/** Wszystkie kluby regionu (cała piramida seniorska). */
function regionKluby(s: StanGry): string[] {
  // Rozgrywki juniorów prowadzi wojewódzki ZPN: kluby szczebla centralnego tylko z województwa gracza (np. bez Miedzi Legnica w Pomorskiem).
  const woj = zpnGracza(s).woj;
  return s.ligi.flatMap((l) => l.kluby).filter((id) => { const k = s.kluby[id]; if (!k) return false; if (k.poziom >= 5 || id === s.mojKlub) return true; const w = wojKlubu(k); return !w || w === woj; });
}
/** Ustawia startowy szczebel juniorski = szczebel seniorów (raz na klub; potem rusza go wynik juniorów). */
export function inicjalizujJuniorPoziom(s: StanGry): void {
  for (let i = 0; i < s.ligi.length; i++) for (const id of s.ligi[i].kluby) {
    const k = s.kluby[id]; if (k && k.juniorPoziom == null) k.juniorPoziom = i + 1;
  }
}

/** Tworzy rozgrywki juniorskie na nowy sezon: liga U-19 i U-17 dla KAŻDEGO szczebla PIRAMIDY JUNIORSKIEJ
 *  (niezależnej od seniorów) + wojewódzkie puchary juniorów. Zgodnie z PZPN kluby mają zespoły juniorskie. */
export function inicjujRozgrywkiJun(s: StanGry): void {
  inicjalizujJuniorPoziom(s);
  const maxP = s.ligi.length;
  const kluby = regionKluby(s);
  const ligi: LigaJun[] = [];
  // Łatka 2.0.0: szczebel z garstką klubów regionu (np. 1–3 kluby szczebla centralnego z województwa) nie jest już pomijany —
  // jego kluby grają w najbliższej niższej lidze juniorów (wcześniej juniorzy np. Arki czy Motoru nie mieli rozgrywek).
  let zalegli: string[] = [];
  for (let p = 1; p <= maxP; p++) {
    const grupa = [...zalegli, ...kluby.filter((id) => (s.kluby[id]?.juniorPoziom ?? 99) === p)];
    if (grupa.length < MIN_LIGI_JUN && p < maxP) { zalegli = grupa; continue; } // za mała liga — kluby schodzą szczebel niżej
    zalegli = [];
    if (grupa.length < 3) { const ost = ligi.filter((l) => l.poziom === ligi[ligi.length - 1]?.poziom); if (ost.length) for (const l of ost) { l.kluby.push(...grupa); l.terminarz = terminarzJun(l.kluby); } continue; }
    for (const kat of KAT) ligi.push({ kat, poziom: p, nazwa: nazwaLigi(s, kat, p), kluby: [...grupa], terminarz: terminarzJun(grupa), wyniki: [] });
  }
  // Puchar wojewódzki juniorów — kluby juniorskich szczebli wojewódzkich i wyżej (poziom ≤ 5).
  for (const kat of KAT) prawdziwaClj(s, ligi, kat); // sesja 7: prawdziwy skład CLJ z paczki danych (gdy jest); brak danych — model
  const pucharKluby = kluby.filter((id) => (s.kluby[id]?.juniorPoziom ?? 99) <= 5);
  const puchary: PucharJun[] = KAT.map((kat) => ({ kat, nazwa: nazwaPucharu(s, kat), runda: 0, pary: losujPary(pucharKluby) }));
  s.juniorRozgrywki = { ligi, puchary };
}

// ——— sesja 7: prawdziwy skład CLJ (paczka danych, src/data/cljSklad.ts) ———
let sklTest: readonly SkladClj[] | null = null;
/** Tylko testy: podstawia składy CLJ (null = dane z paczki). */
export function ustawSkladyCljTestowe(x: readonly SkladClj[] | null) { sklTest = x; }
/** Ostatni raport podmiany (testy, raport paczki): kluby z listy PZPN, których nie ma w świecie gry. */
export const raportClj: { sezon?: number; kat?: KatJun; grupa?: string; uczestnicy: number; brak: string[] }[] = [];
/** Grupa CLJ z klubem gracza w tym sezonie i kategorii — albo nic (wtedy zostaje model). */
export function grupaCljGracza(s: StanGry, kat: KatJun): GrupaClj | undefined {
  const sk = (sklTest ?? CLJ_SKLADY).find((x) => x.sezon === s.sezon)?.[kat];
  const moja = s.kluby[s.mojKlub]?.nazwa;
  return moja ? sk?.find((g) => g.kluby.includes(moja)) : undefined;
}
/** Podmienia ligę juniorów klubu gracza (kategoria `kat`) na prawdziwą grupę CLJ — gdy paczka ma skład na ten sezon i klub gracza
 *  jest w jednej z grup. Kluby grupy wypadają z innych lig tej kategorii; kluby spoza świata gry pomijane (raport). Liga powstaje
 *  na starcie sezonu, więc trwająca liga starego zapisu się nie zmienia (podmiana od kolejnego sezonu gry). */
function prawdziwaClj(s: StanGry, ligi: LigaJun[], kat: KatJun): void {
  const g = grupaCljGracza(s, kat); if (!g) return;
  const poNazwie = new Map<string, string>(); for (const [id, k] of Object.entries(s.kluby)) if (k && !poNazwie.has(k.nazwa)) poNazwie.set(k.nazwa, id);
  const ids = g.kluby.map((n) => poNazwie.get(n)).filter((x): x is string => !!x);
  const brak = g.kluby.filter((n) => !poNazwie.has(n));
  raportClj.push({ sezon: s.sezon, kat, grupa: g.nazwa, uczestnicy: ids.length, brak });
  if (ids.length < 3 || !ids.includes(s.mojKlub)) return;
  const zbior = new Set(ids);
  for (let i = ligi.length - 1; i >= 0; i--) {
    const l = ligi[i]; if (l.kat !== kat) continue;
    const przed = l.kluby.length; l.kluby = l.kluby.filter((id) => !zbior.has(id));
    if (l.kluby.length < 3) ligi.splice(i, 1); else if (l.kluby.length !== przed) l.terminarz = terminarzJun(l.kluby);
  }
  const nazwa = `${nazwaLigi(s, kat, 1)}${g.nazwa ? ` — ${g.nazwa}` : ""}`;
  ligi.push({ kat, poziom: 1, nazwa, kluby: ids, terminarz: terminarzJun(ids), wyniki: [] });
}

/** Awanse i spadki w piramidzie juniorskiej wg wyników (PZPN): mistrz ligi w górę, ostatni w dół.
 *  Wołane na starcie nowego sezonu PRZED odbudową lig (na podstawie minionych tabel). */
export function awanseSpadkiJun(s: StanGry): void {
  const rg = s.juniorRozgrywki; if (!rg) return;
  const maxP = s.ligi.length;
  // Tytuły mistrzowskie juniorów (historia trofeów): klub gracza we wszystkich kategoriach + mistrzowie CLJ (szczebel centralny).
  for (const liga of rg.ligi) {
    if (!liga.wyniki.some(Boolean)) continue;
    const m = tabelaJun(liga, s.kluby)[0];
    if (m && (m.klubId === s.mojKlub || liga.poziom <= 2)) { const sz = s.sezon; s.sezon = sz - 1; tytulJuniorow(s, m.klubId, liga.nazwa); s.sezon = sz; } // tabela minionego sezonu
  }
  for (const liga of rg.ligi.filter((l) => l.kat === "U19")) { // kategoria wiodąca A1 decyduje o szczeblu klubu
    if (!liga.wyniki.some(Boolean)) continue;
    const tab = tabelaJun(liga, s.kluby);
    const gora = tab[0], dol = tab[tab.length - 1];
    // Lista 2 #49: awans do Centralnej Ligi Juniorów przez baraże (mistrz ligi makroregionalnej z mistrzem innej grupy, dwumecz)
    if (gora && liga.poziom === 3) {
      const moj = gora.klubId === s.mojKlub;
      const p = Math.max(0.2, Math.min(0.8, 0.5 + (silaJun(s, gora.klubId, "U19") - bazaJun(2)) / 40));
      const wygrana = Math.random() < p;
      if (moj) s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: wygrana ? `🎉 Juniorzy wygrali dwumecz barażowy o Centralną Ligę Juniorów U-19 — od nowego sezonu gramy w CLJ!` : `💔 Juniorzy przegrali dwumecz barażowy o Centralną Ligę Juniorów U-19 — zostają w lidze makroregionalnej.` });
      if (!wygrana) { if (dol && liga.poziom < maxP) { const k = s.kluby[dol.klubId]; if (k) k.juniorPoziom = Math.min(maxP, (k.juniorPoziom ?? liga.poziom) + 1); } continue; }
    }
    if (gora && liga.poziom > 1) {
      const k = s.kluby[gora.klubId]; if (k) { k.juniorPoziom = Math.max(1, (k.juniorPoziom ?? liga.poziom) - 1); if (gora.klubId === s.mojKlub) s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: `🎉 Wasi juniorzy wygrali rozgrywki „${liga.nazwa}” — AWANS do wyższej ligi juniorskiej!` }); }
    }
    if (dol && liga.poziom < maxP) {
      const k = s.kluby[dol.klubId]; if (k) { k.juniorPoziom = Math.min(maxP, (k.juniorPoziom ?? liga.poziom) + 1); if (dol.klubId === s.mojKlub) s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: `⬇ Wasi juniorzy zajęli ostatnie miejsce ${wLidze(liga.nazwa)} — SPADEK do niższej ligi juniorskiej.` }); }
    }
  }
}

function terminarzJun(kluby: string[]): [string, string][][] {
  // ta sama metoda kołowa co seniorzy, ale lokalnie (bez PAUZA w eksporcie swiat — tu prościej)
  const PAUZA = "__pauza__";
  const t = tasuj(kluby.length % 2 ? [...kluby, PAUZA] : [...kluby]);
  const n = t.length, runda: [string, string][][] = [], lista = [...t];
  for (let r = 0; r < n - 1; r++) {
    const pary: [string, string][] = [];
    for (let i = 0; i < n / 2; i++) { const a = lista[i], b = lista[n - 1 - i]; pary.push(r % 2 === 0 ? [a, b] : [b, a]); }
    runda.push(pary); lista.splice(1, 0, lista.pop()!);
  }
  const rew = runda.map((p) => p.map(([a, b]) => [b, a] as [string, string]));
  return [...runda, ...rew].map((p) => p.filter(([a, b]) => a !== PAUZA && b !== PAUZA));
}

function losujPary(kluby: string[]): { a: string; b: string | null }[] {
  const t = tasuj([...kluby]);
  const pary: { a: string; b: string | null }[] = [];
  for (let i = 0; i < t.length; i += 2) pary.push({ a: t[i], b: t[i + 1] ?? null }); // nieparzysty = wolny los
  return pary;
}

/** Co kolejkę seniorów: rozegraj kolejkę ligi juniorów i (co kilka kolejek) rundę pucharu. */
/** SIL-075: po sezonie seniorów dogrywa nierozegrane kolejki lig juniorów (liga juniorów dłuższa niż liga gracza),
 *  żeby awanse/spadki liczyć z pełnej tabeli. Bez komunikatów. */
export function dokonczLigiJun(s: StanGry): void {
  for (const liga of s.juniorRozgrywki?.ligi ?? []) for (let r = 0; r < liga.terminarz.length; r++)
    if (!liga.wyniki[r]) liga.wyniki[r] = liga.terminarz[r].map(([d, g]) => grajMeczJun(s, d, g, liga.kat));
}
export function juniorKolejka(s: StanGry, r: number): void {
  const rg = s.juniorRozgrywki;
  if (!rg) return;
  // kariera zawodnika: mecz juniorów rozegrany na żywo (MeczNaZywo) — jego wynik zamiast symulacji (jak s.meczLive u seniorów)
  const live0 = s.meczLiveJun && s.meczLiveJun.sezon === s.sezon && s.meczLiveJun.kolejka === r ? s.meczLiveJun : undefined;
  const live = live0 && !live0.puchar ? live0 : undefined, liveP = live0?.puchar ? live0 : undefined; // liga albo puchar juniorów
  s.meczLiveJun = undefined;
  for (const liga of rg.ligi) {
    if (r < liga.terminarz.length) {
      const naZywo = (d: string, g: string) => !!live && live.kat === liga.kat && live.dom === d && live.gosc === g;
      const wyniki = liga.terminarz[r].map(([d, g]) => (naZywo(d, g) ? { dom: d, gosc: g, gd: live!.gd, gg: live!.gg } : grajMeczJun(s, d, g, liga.kat)));
      liga.wyniki[r] = wyniki;
      const mj = wyniki.find((w) => w.dom === s.mojKlub || w.gosc === s.mojKlub);
      if (mj) {
        const uSiebie = mj.dom === s.mojKlub, moje = uSiebie ? mj.gd : mj.gg, ich = uSiebie ? mj.gg : mj.gd;
        const rywal = s.kluby[uSiebie ? mj.gosc : mj.dom]?.nazwa ?? "rywal";
        const wynik = moje > ich ? "Wygrana" : moje < ich ? "Porażka" : "Remis";
        const det = statystykiMeczuJun(s, liga.kat, moje, ich, rywal, uSiebie, naZywo(mj.dom, mj.gosc) ? live : undefined);
        const strz = det.strzelcy.map((id) => s.zawodnicy[id]?.nazwisko).filter(Boolean);
        s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: `🧒 ${liga.kat}: ${wynik} ${moje}:${ich} ${zKlubem(rywal)} (${uSiebie ? "dom" : "wyjazd"})${strz.length ? ` — gole: ${strz.join(", ")}` : ""}${det.najlepszy ? `. ⭐ Talent kolejki: ${s.zawodnicy[det.najlepszy]?.imie} ${s.zawodnicy[det.najlepszy]?.nazwisko}` : ""}.` });
        if (r > 0 && r % 4 === 0) juniorMiesiaca(s, liga.kat);
      }
    }
  }
  // Puchar co 5 kolejek (runda), jeśli zostało >1 drużyny. Łatka 1.13: mecz pucharu rozegrany na żywo (kariera zawodnika) —
  // jego wynik zamiast symulacji (jak w lidze juniorów).
  if (r > 0 && r % 5 === 0) for (const puchar of rg.puchary) rundaPucharuJun(s, puchar, liveP);
}

/** Runda pucharu juniorów w kolejce r (co 5 kolejek): mecz mojego klubu w danej kategorii do rozegrania (para jeszcze
 *  bez wyniku). Ta sama runda, którą rozgrywa juniorKolejka — wołane PRZED dniem meczu (kariera zawodnika: mecz na żywo). */
export function meczPucharuJun(s: StanGry, kat: KatJun, r = s.kolejka): { nazwa: string; dom: string; gosc: string } | null {
  if (!(r > 0 && r % 5 === 0)) return null;
  const p = s.juniorRozgrywki?.puchary.find((x) => x.kat === kat); if (!p || p.zwyciezca) return null;
  const para = p.pary.find((x) => x.gd == null && x.b && (x.a === s.mojKlub || x.b === s.mojKlub)); if (!para) return null;
  return { nazwa: p.nazwa, dom: para.a, gosc: para.b! };
}

function rundaPucharuJun(s: StanGry, puchar: PucharJun, live?: StanGry["meczLiveJun"]): void {
  if (puchar.zwyciezca) return;
  const aktywni = puchar.pary.filter((p) => !p.b ? true : true);
  // rozegraj niezagrane pary
  let cos = false;
  for (const p of puchar.pary) {
    if (p.gd != null) continue;
    if (!p.b) { p.gd = 1; p.gg = 0; cos = true; continue; } // wolny los
    const naZywo = !!live && live.kat === puchar.kat && live.dom === p.a && live.gosc === p.b;
    const w = naZywo ? { gd: live!.gd, gg: live!.gg } : grajMeczJun(s, p.a, p.b, puchar.kat);
    // bez remisów w pucharze — dogrywka/karne rozstrzyga losowo lekko po gospodarzu (na żywo: seria rzutów karnych z meczu)
    let gd = w.gd, gg = w.gg;
    if (gd === gg) { if (naZywo && live!.karne) { if (live!.karne === "dom") gd++; else gg++; } else if (los(0, 1) < 0.52) gd++; else gg++; }
    p.gd = gd; p.gg = gg; cos = true;
    if ((p.a === s.mojKlub || p.b === s.mojKlub)) {
      const uSiebie = p.a === s.mojKlub, moje = uSiebie ? gd : gg, ich = uSiebie ? gg : gd;
      // łatka 1.13: mecz pucharu juniorów w statystykach juniorów (gole, asysty, noty — jak mecz ligi; na żywo z protokołu)
      { const rw = s.kluby[uSiebie ? p.b! : p.a]?.nazwa ?? "rywal"; statystykiMeczuJun(s, puchar.kat, uSiebie ? w.gd : w.gg, uSiebie ? w.gg : w.gd, rw, uSiebie, naZywo ? live : undefined); if (s.meczeJun?.[0]) s.meczeJun[0].puchar = puchar.nazwa; }
      const awans = moje > ich;
      s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: `🏆 ${puchar.nazwa}: ${moje}:${ich} ${zKlubem(s.kluby[uSiebie ? p.b! : p.a]?.nazwa ?? "rywalem")} — ${awans ? "awans dalej!" : "odpadli."}` });
    }
  }
  if (!cos) return;
  // wyłoń zwycięzców, zbuduj następną rundę
  const zwyciezcy = puchar.pary.map((p) => (p.b == null ? p.a : (p.gd! >= p.gg! ? p.a : p.b!)));
  puchar.runda++;
  if (zwyciezcy.length <= 1) { puchar.zwyciezca = zwyciezcy[0];
    if (zwyciezcy[0] === s.mojKlub) { s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: `🥇 Zdobyliście ${puchar.nazwa}!` }); pucharJuniorow(s, s.mojKlub, puchar.nazwa); }
    return;
  }
  puchar.pary = [];
  for (let i = 0; i < zwyciezcy.length; i += 2) puchar.pary.push({ a: zwyciezcy[i], b: zwyciezcy[i + 1] ?? null });
}

// —— Pomoce dla UI ——
/** 2.1.12: liga drużyny gracza — seniorzy klubu albo (kariera zawodnika w akademii) jego liga juniorów. Jedno źródło dla mapy
 *  („Twoja liga”), tabel i filtrów w obu karierach. */
export function ligaDruzynyGracza(s: StanGry): { nazwa: string; kluby: string[] } | undefined {
  const d = s.karieraZawodnika?.druzyna;
  if (d === "U17" || d === "U19") { const lj = mojaLigaJun(s, d); if (lj) return lj; }
  return s.ligi[(s.kluby[s.mojKlub]?.poziom ?? 1) - 1];
}
export function mojaLigaJun(s: StanGry, kat: KatJun): LigaJun | undefined {
  const p = s.kluby[s.mojKlub]?.juniorPoziom ?? s.kluby[s.mojKlub]?.poziom;
  return s.juniorRozgrywki?.ligi.find((l) => l.kat === kat && l.kluby.includes(s.mojKlub)) ?? s.juniorRozgrywki?.ligi.find((l) => l.kat === kat && l.poziom === p);
}
export function mojPucharJun(s: StanGry, kat: KatJun): PucharJun | undefined {
  return s.juniorRozgrywki?.puchary.find((p) => p.kat === kat);
}
/** Ostatnie wyniki mojego zespołu w lidze juniorów danej kategorii (najnowsze pierwsze). */
export function mojeWynikiJun(s: StanGry, kat: KatJun, ile = 6): { rywal: string; dom: boolean; moje: number; ich: number }[] {
  const liga = mojaLigaJun(s, kat); if (!liga) return [];
  const out: { rywal: string; dom: boolean; moje: number; ich: number }[] = [];
  for (const kol of liga.wyniki) for (const w of kol ?? []) {
    if (w.dom === s.mojKlub || w.gosc === s.mojKlub) {
      const dom = w.dom === s.mojKlub;
      out.push({ rywal: s.kluby[dom ? w.gosc : w.dom]?.nazwa ?? "?", dom, moje: dom ? w.gd : w.gg, ich: dom ? w.gg : w.gd });
    }
  }
  return out.reverse().slice(0, ile);
}
/** Czy mój klub jest jeszcze w pucharze juniorów danej kategorii. */
export function wPucharzeJun(s: StanGry, kat: KatJun): boolean {
  const p = mojPucharJun(s, kat); if (!p) return false;
  if (p.zwyciezca) return p.zwyciezca === s.mojKlub;
  return p.pary.some((x) => x.a === s.mojKlub || x.b === s.mojKlub);
}


// ——— Statystyki juniorów Twojego klubu ———
const WAGA_GOLA: Record<string, number> = { BR: 0, OBR: 0.6, POM: 1.6, NAP: 3.2 };
function wpis(s: StanGry, z: Zawodnik, kat: KatJun) {
  if (!z.jun || z.jun.sezon !== s.sezon || z.jun.kat !== kat) {
    if (z.jun && z.jun.m > 0) (z.junKariera ??= []).push({ sezon: z.jun.sezon, kat: z.jun.kat, m: z.jun.m, g: z.jun.g, a: z.jun.a, sr: Math.round((z.jun.oc / z.jun.m) * 10) / 10, oc: z.jun.oc, wyr: z.jun.wyr });
    // 2.0.0: junior grający w tym samym sezonie raz w U-17, raz w U-19 wznawia licznik kategorii (jeden wiersz na sezon i kategorię,
    // a nie wiersz na każdą zmianę) — liczniki zgadzają się z raportem dnia i tabelą statystyk
    const i = (z.junKariera ?? []).findIndex((x) => x.sezon === s.sezon && x.kat === kat);
    if (i >= 0) { const x = z.junKariera!.splice(i, 1)[0]; z.jun = { sezon: s.sezon, kat, m: x.m, g: x.g, a: x.a, oc: x.oc ?? x.sr * x.m, wyr: x.wyr ?? 0 }; }
    else z.jun = { sezon: s.sezon, kat, m: 0, g: 0, a: 0, oc: 0, wyr: 0 };
  }
  return z.jun;
}
/** Rozkłada gole/asysty na juniorów Twojej drużyny i wystawia oceny; dobre mecze lekko przyspieszają rozwój. */
/** Łowca N17: wyjściowa jedenastka kategorii. U-17 gra swoim składem; U-19 — starsi (+ najwyżej tylu młodszych z U-17,
 *  ilu brakuje do jedenastki), więc ten sam 14-latek nie zbiera statystyk w obu ligach naraz (wpis() kasował je przy każdej zmianie kategorii). */
export function xiJun(s: StanGry, kat: KatJun): Zawodnik[] {
  const naKadrze = (z: Zawodnik) => !!s.niedostepni?.[z.id]?.startsWith("powołanie"); // łatka 1.13: junior na zgrupowaniu kadry nie gra w lidze juniorów
  const sk = skladJun(s, s.mojKlub, kat).filter((z) => !naKadrze(z));
  if (kat !== "U19") return sk.slice(0, 11);
  const u17 = new Set(skladJun(s, s.mojKlub, "U17").filter((z) => !naKadrze(z)).slice(0, 11).map((z) => z.id));
  const starsi = sk.filter((z) => !u17.has(z.id));
  return [...starsi, ...sk.filter((z) => u17.has(z.id))].slice(0, 11);
}
function statystykiMeczuJun(s: StanGry, kat: KatJun, moje: number, ich: number, rywal: string, dom: boolean, live?: StanGry["meczLiveJun"]): { strzelcy: string[]; najlepszy?: string } {
  const xi = live ? live.xi.map((id) => s.zawodnicy[id]).filter(Boolean) : xiJun(s, kat);
  if (!xi.length) return { strzelcy: [] };
  const strzelcy: string[] = live ? live.strzelcy.filter((id) => s.zawodnicy[id]) : [], asyst: string[] = live ? live.asysty.filter((id) => s.zawodnicy[id]) : [];
  for (let g = live ? moje : 0; g < moje; g++) {
    const st = wybierzWazone(xi, (z) => (WAGA_GOLA[z.poz] ?? 1) * (0.6 + z.umiej / 60));
    strzelcy.push(st.id);
    if (szansa(0.7)) { const as = wybierzWazone(xi.filter((z) => z.id !== st.id), (z) => (z.poz === "POM" ? 2 : z.poz === "NAP" ? 1.5 : 0.7)); if (as) asyst.push(as.id); }
  }
  const baza = 6 + (moje - ich) * 0.35;
  let best: { id: string; oc: number } | undefined;
  const oceny: Record<string, number> = {};
  for (const z of xi) {
    const w = wpis(s, z, kat);
    const oc = live?.oceny[z.id] != null ? Math.max(1, Math.min(10, live.oceny[z.id])) : Math.max(3.5, Math.min(10, baza + strzelcy.filter((x) => x === z.id).length * 0.9 + asyst.filter((x) => x === z.id).length * 0.5 + (z.umiej - xi.reduce((a, x) => a + x.umiej, 0) / xi.length) * 0.05 + los(-0.8, 0.8)));
    w.m++; w.oc += oc; oceny[z.id] = Math.round(oc * 10) / 10;
    w.g += strzelcy.filter((x) => x === z.id).length;
    w.a += asyst.filter((x) => x === z.id).length;
    if (oc >= 7.5 && z.potencjal > z.umiej) rozwinAtrybuty(z, 0.08); // SIL-016: przez atrybuty // dobry występ = doświadczenie
    if (!best || oc > best.oc) best = { id: z.id, oc };
  }
  if (best) { const z = s.zawodnicy[best.id]; if (z.jun) z.jun.wyr++; }
  (s.meczeJun ??= []).unshift({ kat, sezon: s.sezon, kolejka: s.kolejka, rywal, dom, moje, ich, strzelcy, najlepszy: best?.id, xi: xi.map((z) => z.id), asysty: asyst, oceny });
  s.meczeJun = s.meczeJun.slice(0, 24);
  return { strzelcy, najlepszy: best?.id };
}
/** Junior miesiąca (co 4 kolejki): najwyższa średnia ocen (min. 3 mecze) — morale i reputacja w górę. */
function juniorMiesiaca(s: StanGry, kat: KatJun) {
  const xi = skladJun(s, s.mojKlub, kat).filter((z) => z.jun && z.jun.sezon === s.sezon && z.jun.kat === kat && z.jun.m >= 3); // N17: tylko statystyki tej kategorii
  if (!xi.length) return;
  const z = xi.sort((a, b) => b.jun!.oc / b.jun!.m - a.jun!.oc / a.jun!.m)[0];
  z.morale = Math.min(100, z.morale + 6);
  s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: `🏅 Junior miesiąca ${kat}: ${imieINazwisko(z)} (${z.wiek} l.) — średnia ${(z.jun!.oc / z.jun!.m).toFixed(1).replace(".", ",")}, ${odm(z.jun!.g, "gol", "gole", "goli")}, ${odm(z.jun!.a, "asysta", "asysty", "asyst")}. Trener akademii: „${kwestiaOsoby(s, `trenerAkademii|${kat}`, z.potencjal - z.umiej >= 15 ? SLOWA_TALENT : SLOWA_ROZWOJ)}”` });
}
/** Raport trenera akademii: najwięksi talenci kategorii z oceną perspektyw. */
export function raportAkademii(s: StanGry, kat: KatJun): { id: string; tekst: string }[] {
  return skladJun(s, s.mojKlub, kat).slice().sort((a, b) => b.potencjal - a.potencjal).slice(0, 3).map((z) => {
    const zapas = z.potencjal - z.umiej;
    const ocena = z.potencjal >= 75 ? "potencjał na Ekstraklasę" : z.potencjal >= 62 ? "może grać w I–II lidze" : z.potencjal >= 50 ? "materiał na III–IV ligę" : "solidny zawodnik niższych lig";
    return { id: z.id, tekst: `${imieINazwisko(z)} (${z.wiek} l.) — ${ocena}; ${zapas >= 18 ? "ogromny zapas rozwoju" : zapas >= 10 ? "spory zapas" : "rozwój powoli się wyrównuje"}.` };
  });
}
/** Najbliższe mecze ligi juniorów Twojego klubu. */
export function najblizszeMeczeJun(s: StanGry, kat: KatJun, ile = 3): { rywal: string; dom: boolean; kolejka: number }[] {
  const l = mojaLigaJun(s, kat);
  if (!l) return [];
  const out: { rywal: string; dom: boolean; kolejka: number }[] = [];
  for (let r = l.wyniki.length; r < l.terminarz.length && out.length < ile; r++) {
    const p = l.terminarz[r].find(([a, b]) => a === s.mojKlub || b === s.mojKlub);
    if (p) out.push({ rywal: s.kluby[p[0] === s.mojKlub ? p[1] : p[0]]?.nazwa ?? "?", dom: p[0] === s.mojKlub, kolejka: r + 1 });
  }
  return out;
}
