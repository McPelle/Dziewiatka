// Okres przygotowawczy klubu GRACZA: stan w s.okres.gen (tworzony leniwie — stare zapisy i okresy w toku działają),
// dzień po dniu: urlop (skrócony przy eliminacjach UEFA), badania i testy, mikrocykle wg szczebla, obóz (z ofert),
// skład na obóz, plan obciążeń i ryzyko urazów, pogoda (śnieg/hala zimą, upał latem), kadrowicze z dłuższym urlopem
// (minimum 21 dni po turnieju — konsensus FIFA 2025, zrodla.ts), powroty z wypożyczeń, juniorzy na treningach pierwszego
// zespołu, dzień medialny, prezentacja drużyny, dziennik okresu i podsumowanie na start rundy. Kluby AI — ai.ts.
// Integracja: engine/okres.ts (rozpocznijOkres → inicjujOkresGen, dzienOkresu → dzienUrlopuGen/dzienPrzygotowanGen,
// koniec → zakonczOkresGen). Bez importu okres.ts w czasie działania (brak cyklu) — tylko typy.
import { zapiszTestyZawodnika } from "./historiaTestow"; // P65
import { planTurniejuHalowego, rozegrajTurniejHalowy } from "./turniejHalowy"; // P103
import type { Klub, StanGry, Zawodnik } from "../types";
import type { Okres } from "../okres";
import { um } from "../umiejetnosci";
import { ksieguj } from "../ksiegaFinansow/ksiega"; // księga (1.4.2): obóz, dzień medialny, karnety — właściwe kategorie zamiast „Pozostałe”
import { rozwinAtrybuty } from "../atrybuty";
import { losujUraz, nadajUraz } from "../urazy";
import { transferyKlubu } from "../rejestrTransferow";
import { powolaniNaDzien } from "../generatorReprezentacji/powolaniaApi";
import { rokJesieni } from "../kalendarz";
import { zrobZdjecieDruzyny } from "../zdjeciaDruzyny";
import { OBCIAZENIA, profil, type Obciazenie, type Rodzaj } from "./szczeble";
import { ofertyObozow } from "./oboz";
import { MIEJSCA } from "./osrodki";
import { NAZWY_FAZ, OBC, dzienTygodnia, faza, trescDnia, type DzienPlanu, type TypDnia } from "./fazy";
import { dniZablokowane, datyUefaKlubu, klubWEuropie, terminyOkresu } from "./terminy";
import { odwolaniePogoda, propozycjeSparingow, temperatura, upal } from "./sparingi";
import { efektPrzygotowanAI, planyAI, zajetyAI } from "./ai";
import { mnKondycjiDnia, szansaUrazuPrzygotowan, zaliczDzienPrzygotowan, zapiszPrzygotowanieKlubu } from "./przygotowanie";
import type { ArchiwumOkresu, OfertaObozu, PropozycjaSparingu, StanOkresuGen, WpisDziennika, WynikTestow } from "./typy";
import { dataKrotko, dataSlownie, iso, nrDnia, plusDni, rng, tasuj, ziarnoKariery, zIso } from "./los";
import { odm } from "../losuj";
import { zKlubem } from "../odmiana";

type StanZArchiwum = StanGry & { okresyArchiwum?: ArchiwumOkresu[] };
const okresGry = (s: StanGry): (Okres & { gen?: StanOkresuGen }) | undefined => s.okres as (Okres & { gen?: StanOkresuGen }) | undefined;
export const dataDniaOkresu = (o: Okres, dzien: number): Date => { const d = new Date(o.start); d.setDate(d.getDate() + dzien); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
const mojKlub = (s: StanGry): Klub => s.kluby[s.mojKlub];
const kadraKlubu = (s: StanGry): Zawodnik[] => (mojKlub(s)?.zawodnicy ?? []).map((id) => s.zawodnicy[id]).filter(Boolean) as Zawodnik[];
const nazw = (z: Zawodnik | undefined) => (!z ? "?" : z.imie ? `${z.imie[0]}. ${z.nazwisko}` : z.nazwisko);

function wpis(s: StanGry, g: StanOkresuGen, ikona: string, tekst: string, rodzaj: WpisDziennika["rodzaj"], dzien?: number): string {
  const o = okresGry(s)!; const d = dzien ?? o.dzien;
  g.dziennik.push({ dzien: d, data: iso(dataDniaOkresu(o, d)), ikona, tekst, rodzaj });
  if (g.dziennik.length > 400) g.dziennik.splice(0, g.dziennik.length - 400);
  return `${ikona} ${tekst}`;
}

/** Stan generatora dla trwającego okresu (tworzy go, gdy brak — stary zapis / okres rozpoczęty przed aktualizacją). */
export function genOkresu(s: StanGry): StanOkresuGen | null {
  const o = okresGry(s); if (!o || !mojKlub(s)) return null;
  if (!o.gen) inicjujOkresGen(s);
  return o.gen ?? null;
}

/** Start okresu: terminy, oferty obozów, kadrowicze, powroty, juniorzy, propozycje sparingów, wieści o rywalach. */
export function inicjujOkresGen(s: StanGry): void {
  const o = okresGry(s); const k = mojKlub(s); if (!o || !k) return;
  const rodzaj = o.rodzaj as Rodzaj; const p = profil(k.poziom);
  const g: StanOkresuGen = { wersja: 1, rodzaj, obciazenie: "umiarkowane", oferty: [], dziennik: [], terminy: [], propozycje: [], opoznieni: {}, juniorzy: [], powroty: [], zmeczenie: 0 };
  o.gen = g;
  try { g.terminy = terminyOkresu(s, k.id, rodzaj); } catch { g.terminy = []; }
  g.oferty = ofertyObozow(s, k, rodzaj, o.dniPrzygotowan, o.dniUrlopu, klubWEuropie(s, k.id));
  const start = dataDniaOkresu(o, 0), koniec = dataDniaOkresu(o, o.dniUrlopu + o.dniPrzygotowan);
  wpis(s, g, rodzaj === "lato" ? "☀️" : "❄️", `${rodzaj === "lato" ? "Koniec sezonu — okres letni" : "Przerwa zimowa"}: ${o.dniUrlopu ? `urlop ${o.dniUrlopu} dni, ` : ""}przygotowania ${o.dniPrzygotowan} dni, ${rodzaj === "lato" ? "pierwsza kolejka" : "start rundy wiosennej"} ${dataSlownie(koniec)}.`, "kalendarz", 0);
  if (rodzaj === "zima" && start.getMonth() === 11 && k.poziom <= 6) wpis(s, g, "🎄", `Klubowe spotkanie opłatkowe przed rozjazdem na święta — prezes dziękuje za rundę, zawodnicy dostają rozpiski na urlop.`, "media", 0);
  for (const t of g.terminy) if (t.typ === "okno" || t.typ === "uefa" || t.typ === "superpuchar" || t.typ === "ppzpn" || t.typ === "pp") {
    const d = zIso(t.data); if (d >= start && d <= plusDni(koniec, 40)) wpis(s, g, t.typ === "okno" ? "📝" : t.typ === "uefa" ? "⭐" : "🏆", `${dataKrotko(d)}: ${t.tekst}.`, "kalendarz", 0);
  }
  // amatorzy: przerwa zimowa trwa długo — część drużyny gra w halowych turniejach, część ma pracę na zmiany
  if (rodzaj === "zima" && k.poziom >= 5) {
    // P103: zamiast ogólnego zdania — konkretny turniej halowy (turniejHalowy.ts), gdy styczniowy weekend wypada w urlopie
    try { g.halowy = planTurniejuHalowego(s, k, rodzaj, start, o.dniUrlopu, kadraKlubu(s)) ?? undefined; } catch { g.halowy = undefined; }
    const h = g.halowy;
    wpis(s, g, "🏟", `Długa przerwa zimowa (${odm(Math.round((o.dniUrlopu + o.dniPrzygotowan) / 7), "tydzień", "tygodnie", "tygodni")})${h ? ` — ${dataSlownie(zIso(h.data))} turniej halowy (${h.miejsce}; rywale: ${h.rywale.map((x) => x.nazwa).join(", ")}; regulamin organizatora)` : " — w styczniu część chłopaków gra w halowych turniejach gminnych"}, treningi ruszają ${dataSlownie(dataDniaOkresu(o, o.dniUrlopu))}.`, "kalendarz", 0);
  }
  // kontuzjowani — rehabilitacja
  const kontuzjowani = kadraKlubu(s).filter((z) => z.kontuzja > 0);
  if (kontuzjowani.length) wpis(s, g, "🩺", `W rehabilitacji: ${kontuzjowani.slice(0, 6).map((z) => `${nazw(z)}${z.uraz ? ` (${z.uraz.typ})` : ""}`).join(", ")} — urlop spędzą częściowo z fizjoterapeutą.`, "kadra", 0);
  kadrowicze(s, g, o);
  powroty(s, g, k);
  juniorzyDoKadry(s, g, k);
  // dzień medialny i prezentacja — domyślnie na wyższych szczeblach (gracz może przenieść)
  const pierwszyPrzyg = o.dniUrlopu;
  if (k.poziom <= 3) g.dzienMedialny = Math.min(pierwszyPrzyg + 1, o.dniUrlopu + o.dniPrzygotowan - 2);
  if (rodzaj === "lato" && k.poziom <= 4) g.prezentacja = Math.max(pierwszyPrzyg + 2, o.dniUrlopu + o.dniPrzygotowan - (k.poziom <= 2 ? 4 : 6));
  odswiezPropozycje(s);
  wiesciAI(s, g, true);
  void p;
}

/** Kadrowicze: kto był na zgrupowaniu/turnieju w czerwcu–lipcu, dostaje min. 21 dni wolnego od ostatniego meczu. */
function kadrowicze(s: StanGry, g: StanOkresuGen, o: Okres) {
  if (o.rodzaj !== "lato") return;
  const ids = new Set(mojKlub(s).zawodnicy); const ostatni: Record<string, string> = {}; const kraj: Record<string, string> = {};
  try {
    for (let i = -28; i < o.dniUrlopu + 14; i++) {
      const d = iso(dataDniaOkresu(o, i));
      for (const p of powolaniNaDzien(s, d)) if (ids.has(p.zawodnikId) && !p.rezerwowy && !p.zwolniony) { ostatni[p.zawodnikId] = d; kraj[p.zawodnikId] = `${p.kraj}${p.kat && p.kat !== "A" ? ` ${p.kat}` : ""}`; }
    }
  } catch { return; }
  const razem = o.dniUrlopu + o.dniPrzygotowan;
  for (const [id, d] of Object.entries(ostatni)) {
    const idx = Math.round((zIso(d).getTime() - dataDniaOkresu(o, 0).getTime()) / 864e5);
    const dolacza = Math.min(razem - 7, Math.max(o.dniUrlopu, idx + 22));
    if (dolacza > o.dniUrlopu) { g.opoznieni[id] = dolacza; const z = s.zawodnicy[id]; wpis(s, g, "🇵🇱", `${nazw(z)} (kadra: ${kraj[id]}) grał do ${dataSlownie(zIso(d))} — po turnieju należy mu się co najmniej 21 dni wolnego, dołączy ${dataSlownie(dataDniaOkresu(o, dolacza))}.`, "kadra", 0); }
  }
}
function powroty(s: StanGry, g: StanOkresuGen, k: Klub) {
  try {
    const sez = [s.sezon, s.sezon - 1]; const ids = new Set(k.zawodnicy);
    const w = sez.flatMap((x) => transferyKlubu(s, k.nazwa, x).przyszli).filter((x) => x.t === "powrot" && ids.has(x.z));
    const uniq = [...new Set(w.map((x) => x.z))].slice(0, 6); g.powroty = uniq;
    if (uniq.length) wpis(s, g, "↩", `Wracają z wypożyczeń: ${uniq.map((id) => { const z = s.zawodnicy[id]; const x = w.find((y) => y.z === id); return `${nazw(z)}${x?.od ? ` (${x.od})` : ""}`; }).join(", ")} — trener oceni ich na treningach i w sparingach.`, "kadra", 0);
  } catch { /* rejestr transferów niedostępny */ }
}
function juniorzyDoKadry(s: StanGry, g: StanOkresuGen, k: Klub) {
  const jun = (k.juniorzy ?? []).map((id) => s.zawodnicy[id]).filter((z): z is Zawodnik => !!z && z.wiek >= 16).sort((a, b) => b.umiej + (b.potencjal ?? 0) * 0.5 - a.umiej - (a.potencjal ?? 0) * 0.5);
  g.juniorzy = jun.slice(0, k.poziom <= 3 ? 3 : 2).map((z) => z.id);
  if (g.juniorzy.length) wpis(s, g, "🌱", `Z akademii na zajęcia pierwszego zespołu: ${g.juniorzy.map((id) => `${nazw(s.zawodnicy[id])} (${s.zawodnicy[id].wiek} l.)`).join(", ")}. Jeśli się pokażą — mogą zostać w kadrze.`, "kadra", 0);
}

/** Oferta obozu wybrana przez gracza (generator) — w postaci zgodnej z OBOZY_PRZYG (okres.ts). */
/** P103: klub (menedżer) rezygnuje z turnieju halowego albo wraca do zgłoszenia — tylko przed turniejem. */
export function przelaczTurniejHalowy(s: StanGry): string | null {
  const g = genOkresu(s); const h = g?.halowy; if (!g || !h) return "Brak turnieju halowego w tej przerwie.";
  if (h.mecze) return "Turniej już się odbył.";
  h.rezygnacja = !h.rezygnacja; wpis(s, g, "🏟", h.rezygnacja ? "Klub wycofał zgłoszenie z turnieju halowego." : "Klub zgłosił drużynę do turnieju halowego.", "decyzja"); return null;
}
export function obozGen(s: StanGry): OfertaObozu | undefined { return okresGry(s)?.gen?.oboz; }
export function profilObozu(s: StanGry, id: string): { nazwa: string; rozwoj: number; zgranie: number; kondycja: number; morale: number; opis: string } | undefined {
  const of = okresGry(s)?.gen?.oboz; if (!of || of.id !== id) return undefined;
  return { nazwa: of.nazwa, rozwoj: of.efekty.rozwoj, zgranie: of.efekty.zgranie, kondycja: of.efekty.kondycja, morale: of.efekty.morale, opis: of.baza };
}

/** Wybór oferty obozu (płatność z kasy klubu; od IV ligi w dół część dopłacają zawodnicy). */
export function wybierzObozGen(s: StanGry, id: string): string | null {
  const o = okresGry(s); const g = genOkresu(s); if (!o || !g) return "Obozy tylko w okresie przygotowawczym.";
  if (o.oboz) return "Obóz już zaplanowany w tym okresie.";
  const of = g.oferty.find((x) => x.id === id); if (!of) return "Oferta nieaktualna.";
  if (of.dni === 0) { g.oboz = of; wpis(s, g, "🏠", "Decyzja: bez obozu — przygotowania na własnych obiektach.", "decyzja"); return null; }
  const k = mojKlub(s);
  if (k.kasa < of.kosztKlubu) return `Brakuje ${Math.round(of.kosztKlubu - k.kasa).toLocaleString("pl-PL")} zł.`;
  const od = Math.max(o.dzien + (of.zagr ? 3 : 1), of.od);
  if (od + of.dni > o.dniUrlopu + o.dniPrzygotowan - 2) return "Za mało dni do końca przygotowań na ten obóz.";
  const blok = dniZablokowane(g.terminy);
  for (let d = od; d < od + of.dni; d++) if (blok.has(iso(dataDniaOkresu(o, d))) && of.zagr) return "Obóz zagraniczny koliduje z meczem o punkty lub w pucharach — wybierz inny termin lub obóz krajowy.";
  if (o.sparingi.some((sp) => sp.dzien >= od && sp.dzien < od + of.dni && !sp.wynik && !sp.naObozie)) return "W terminie obozu masz zaplanowane sparingi u siebie — najpierw je odwołaj.";
  k.kasa -= of.kosztKlubu; ksieguj(s, k.id, -of.kosztKlubu, "wyjazdy");
  o.oboz = { id: of.id, od, dni: of.dni };
  g.oboz = { ...of, od };
  if (!g.skladObozu) g.skladObozu = domyslnySkladObozu(s);
  wpis(s, g, "⛺", `Decyzja: ${of.nazwa}, ${of.dni === 1 ? dataSlownie(dataDniaOkresu(o, od)) : `${dataSlownie(dataDniaOkresu(o, od))}–${dataSlownie(dataDniaOkresu(o, od + of.dni - 1))} (${of.dni} dni)`}. Koszt klubu ${of.kosztKlubu.toLocaleString("pl-PL")} zł${of.doplataZawodnikow ? `, zawodnicy dorzucają ${of.doplataZawodnikow.toLocaleString("pl-PL")} zł` : ""}. Transport: ${of.transport}.`, "finanse");
  odswiezPropozycje(s);
  return null;
}
/** Domyślny skład na obóz: zdrowi zawodnicy kadry + testowani + zaproszeni juniorzy, bez kadrowiczów na późniejszym urlopie. */
export function domyslnySkladObozu(s: StanGry): string[] {
  const g = okresGry(s)?.gen; const o = okresGry(s)!; const k = mojKlub(s);
  const od = g?.oboz?.od ?? 0;
  const z = k.zawodnicy.filter((id) => { const x = s.zawodnicy[id]; return x && (x.kontuzja === 0 || (x.uraz && x.uraz.do <= nrDnia(dataDniaOkresu(o, od + 2)))) && !((g?.opoznieni[id] ?? 0) > od + 2); });
  return [...z, ...(k.testowani ?? []), ...(g?.juniorzy ?? [])];
}
export function ustawSkladObozu(s: StanGry, ids: string[]): string | null {
  const g = genOkresu(s); if (!g?.oboz || !g.oboz.dni) return "Najpierw wybierz obóz.";
  const lim = profil(mojKlub(s).poziom).grupa - 6;
  if (ids.length > lim) return `Na obóz zabierzesz najwyżej ${lim} zawodników (miejsca w hotelu i samolocie).`;
  if (ids.length < 14) return "Za mało zawodników na obóz (minimum 14 — trzeba zagrać sparingi).";
  g.skladObozu = ids; wpis(s, g, "🧳", `Kadra na obóz: ${ids.length} zawodników${(mojKlub(s).zawodnicy.length - ids.filter((x) => mojKlub(s).zawodnicy.includes(x)).length) > 0 ? ` (zostaje w kraju i trenuje z rezerwami: ${mojKlub(s).zawodnicy.filter((x) => !ids.includes(x)).length})` : ""}.`, "decyzja");
  return null;
}
export function przelaczNaObozie(s: StanGry, id: string): string | null {
  const g = genOkresu(s); if (!g?.oboz?.dni) return "Najpierw wybierz obóz.";
  const l = g.skladObozu ?? domyslnySkladObozu(s);
  return ustawSkladObozu(s, l.includes(id) ? l.filter((x) => x !== id) : [...l, id]);
}
export function ustawObciazenie(s: StanGry, x: Obciazenie): void {
  const g = genOkresu(s); if (!g || g.obciazenie === x) return;
  g.obciazenie = x; wpis(s, g, "📈", `Plan obciążeń: ${OBCIAZENIA[x].nazwa.toLowerCase()} — ${OBCIAZENIA[x].opis}`, "decyzja");
}
export function zaplanujDzienMedialny(s: StanGry, dzien: number): string | null {
  const o = okresGry(s); const g = genOkresu(s); if (!o || !g) return "Poza okresem przygotowawczym.";
  if (dzien < o.dniUrlopu || dzien <= o.dzien) return "Dzień medialny po powrocie z urlopu.";
  if (g.oboz?.dni && dzien >= g.oboz.od && dzien < g.oboz.od + g.oboz.dni) return "W trakcie obozu nie zrobimy sesji z klubowymi mediami w komplecie.";
  g.dzienMedialny = dzien; wpis(s, g, "📸", `Dzień medialny zaplanowany na ${dataSlownie(dataDniaOkresu(o, dzien))}.`, "decyzja"); return null;
}
export function zaplanujPrezentacje(s: StanGry, dzien: number): string | null {
  const o = okresGry(s); const g = genOkresu(s); if (!o || !g) return "Poza okresem przygotowawczym.";
  if (dzien < o.dniUrlopu || dzien <= o.dzien || dzien >= o.dniUrlopu + o.dniPrzygotowan) return "Prezentację robimy po powrocie z urlopu, przed pierwszym meczem.";
  if (dniZablokowane(g.terminy).has(iso(dataDniaOkresu(o, dzien)))) return "Tego dnia gramy o punkty/w pucharach.";
  g.prezentacja = dzien; wpis(s, g, "🎽", `Prezentacja drużyny i strojów zaplanowana na ${dataSlownie(dataDniaOkresu(o, dzien))}.`, "decyzja"); return null;
}
export function zaprosJuniora(s: StanGry, id: string): void {
  const g = genOkresu(s); if (!g) return;
  g.juniorzy = g.juniorzy.includes(id) ? g.juniorzy.filter((x) => x !== id) : [...g.juniorzy, id];
}

/** Propozycje sparingów (część od rywali). Odświeżane przy starcie, wyborze obozu i co tydzień przygotowań. */
export function odswiezPropozycje(s: StanGry): void {
  const o = okresGry(s); const g = o?.gen; if (!o || !g) return;
  const k = mojKlub(s);
  const od = Math.max(o.dzien + 2, o.dniUrlopu + (k.poziom <= 3 ? 3 : 5));
  const ob = g.oboz?.dni ? g.oboz : undefined;
  g.propozycje = propozycjeSparingow(s, k, g.rodzaj, od, o.dniUrlopu + o.dniPrzygotowan, (d) => sprawdzTerminSparingu(s, d) == null, ziarnoKariery(s), ob?.miejsceId, ob ? [ob.od, ob.od + ob.dni] : undefined)
    .filter((p) => (!p.rywalId || sprawdzTerminSparingu(s, p.dzien, p.rywalId) == null) && !o.sparingi.some((x) => x.rywal === p.rywal && !x.odwolany));
}
export function odrzucPropozycje(s: StanGry, id: string): void {
  const g = genOkresu(s); if (!g) return; const p = g.propozycje.find((x) => x.id === id);
  g.propozycje = g.propozycje.filter((x) => x.id !== id);
  if (p) wpis(s, g, "✋", `Odmowa sparingu ${zKlubem(p.rywal)}.`, "decyzja");
}
export function propozycja(s: StanGry, id: string): PropozycjaSparingu | undefined { return genOkresu(s)?.propozycje.find((x) => x.id === id); }

/** Czy w dniu `dzien` (indeks okresu) można zagrać sparing: urlop, mecze o punkty/UEFA (±1 dzień), obóz, inny sparing, rywal zajęty. */
export function sprawdzTerminSparingu(s: StanGry, dzien: number, rywalId?: string): string | null {
  const o = okresGry(s); if (!o) return "Sparingi planujesz w okresie przygotowawczym.";
  if (dzien < o.dniUrlopu) return "W trakcie urlopu nie gramy sparingów.";
  if (dzien >= o.dniUrlopu + o.dniPrzygotowan - 1) return "To już tuż przed pierwszym meczem o punkty.";
  const g = o.gen; const d = iso(dataDniaOkresu(o, dzien));
  if (g && dniZablokowane(g.terminy).has(d)) return "Kolizja z meczem o punkty lub w pucharach (sparing najwcześniej dwa dni po i dwa dni przed).";
  for (const u of datyUefaKlubu(s, s.mojKlub)) if (Math.abs(zIso(u).getTime() - zIso(d).getTime()) < 2 * 864e5) return "Kolizja z meczem w europejskich pucharach.";
  if (o.sparingi.some((x) => Math.abs(x.dzien - dzien) < 2 && !x.odwolany)) return "Za blisko innego sparingu (min. 2 dni przerwy).";
  if (rywalId) { const z = zajetyAI(s, rywalId, o.rodzaj as Rodzaj, d); if (z) return `Termin nie pasuje: ${z}.`; }
  return null;
}

/** Plan dnia okresu (do UI i do rozliczenia). */
export function planDniaOkresu(s: StanGry, dzien: number): DzienPlanu & { naObozie: boolean; sparing?: string } {
  const o = okresGry(s)!; const k = mojKlub(s); const g = o.gen;
  if (dzien < o.dniUrlopu) return { typ: "urlop", faza: "Urlop", tresc: k.poziom <= 3 ? "urlop — indywidualna rozpiska biegowa od trenera przygotowania motorycznego" : "urlop", obciazenie: 0, naObozie: false };
  const dp = dzien - o.dniUrlopu; const f = faza(dp, o.dniPrzygotowan);
  const data = dataDniaOkresu(o, dzien); const dt = (data.getDay() + 6) % 7;
  const naObozie = !!g?.oboz?.dni && dzien >= g.oboz.od && dzien < g.oboz.od + g.oboz.dni;
  const sp = o.sparingi.find((x) => x.dzien === dzien && !x.odwolany);
  const uefa = datyUefaKlubu(s, s.mojKlub).includes(iso(data));
  let typ: TypDnia = uefa ? "mecz" : sp ? "sparing" : dzienTygodnia(k.poziom, dt, naObozie, f);
  if (!uefa && !sp && datyUefaKlubu(s, s.mojKlub).some((u) => iso(plusDni(zIso(u), 1)) === iso(data))) typ = "regeneracja";
  if (g?.oboz?.dni && g.oboz.zagr && (dzien === g.oboz.od) && typ === "dwaTreningi") typ = "trening"; // dzień przylotu
  const r = rng(ziarnoKariery(s), "tresc", s.sezon, o.rodzaj, dzien);
  const t = typ === "badania" ? (dp === 0 ? (k.poziom <= 3 ? "badania lekarskie, EKG, krew, ważenie" : "zbiórka, ważenie, test Coopera / beep test") : "testy wydolnościowe: Yo-Yo, sprinty, skoki")
    : typ === "sparing" ? `sparing: ${sp!.rywal}` : typ === "mecz" ? "mecz eliminacji europejskich pucharów" : typ === "urlop" ? "urlop" : trescDnia(f, typ, r, o.rodzaj as Rodzaj, k.poziom, null, false);
  return { typ, faza: NAZWY_FAZ[f], tresc: t, obciazenie: OBC[typ] * OBCIAZENIA[g?.obciazenie ?? "umiarkowane"].kondycja, naObozie, sparing: sp?.rywal };
}

/** Urlop: skrócenie przy eliminacjach UEFA (gdy kalendarz pucharów już znany), rozpiski, ostatni dzień. */
export function dzienUrlopuGen(s: StanGry): string[] {
  const o = okresGry(s); const g = genOkresu(s); if (!o || !g) return [];
  const w: string[] = []; const k = mojKlub(s);
  const uefa = o.rodzaj === "lato" && s.uefa?.rok === rokJesieni(s.sezon) ? datyUefaKlubu(s, k.id) : [];
  if (uefa.length && !g.dziennik.some((x) => x.tekst.startsWith("Eliminacje UEFA"))) {
    const pierwszy = zIso(uefa[0]); const idx = Math.round((pierwszy.getTime() - dataDniaOkresu(o, 0).getTime()) / 864e5);
    const przedMeczem = idx - o.dniUrlopu;
    if (idx > o.dzien && przedMeczem < 24) {
      const d = Math.min(Math.max(0, o.dniUrlopu - o.dzien - 1), Math.max(0, o.dniUrlopu - 14), 24 - przedMeczem);
      if (d > 0) { o.dniUrlopu -= d; o.dniPrzygotowan += d; }
      w.push(wpis(s, g, "⭐", `Eliminacje UEFA ${dataSlownie(pierwszy)} — urlop skrócony${d ? ` o ${d} dni (zostaje ${o.dniUrlopu})` : ""}, przygotowania podporządkowane pucharom; obóz zagraniczny odpada, sparingi tylko do tygodnia przed pierwszym meczem.`, "kalendarz"));
      g.terminy = terminyOkresu(s, k.id, o.rodzaj as Rodzaj); g.oferty = ofertyObozow(s, k, o.rodzaj as Rodzaj, o.dniPrzygotowan, o.dniUrlopu, true);
    }
  }
  if (o.dzien === 0 && o.dniUrlopu > 0) w.push(wpis(s, g, "🏖", k.poziom <= 3 ? `Zawodnicy rozjechali się na urlopy (${o.dniUrlopu} dni) — z indywidualnymi rozpiskami biegowymi i pulsometrami.` : `Wolne do ${dataSlownie(dataDniaOkresu(o, o.dniUrlopu))} — kto chce, biega sam; część drużyny wraca do pracy na pełne etaty.`, "trening"));
  if (o.dzien === o.dniUrlopu - 3 && o.dniUrlopu > 7) w.push(wpis(s, g, "📲", `Trener przypomina na grupie drużyny: za trzy dni zbiórka${k.poziom <= 3 ? ", badania i testy — kto nie biegał, wyjdzie to na Yo-Yo" : " i ważenie"}.`, "trening"));
  // P103: turniej halowy (niższe ligi) — mecze poza oficjalnymi statystykami
  if (g.halowy && !g.halowy.mecze && !g.halowy.rezygnacja && o.dzien === g.halowy.dzien) {
    const h = (g.halowy = rozegrajTurniejHalowy(s, k, g.halowy));
    const kz = s.karieraZawodnika ? (h.sklad.includes(s.karieraZawodnika.zawodnikId) ? " Jesteś w składzie na turniej." : " Nie było Cię w składzie na turniej.") : "";
    w.push(wpis(s, g, "🏟", `Turniej halowy (${h.miejsce}): ${h.miejsceKlubu}. miejsce na ${h.tabela!.length} — ${h.mecze!.filter((m) => m.a === k.nazwa || m.b === k.nazwa).map((m) => `${m.a === k.nazwa ? m.b : m.a} ${m.a === k.nazwa ? m.ga : m.gb}:${m.a === k.nazwa ? m.gb : m.ga}`).join(", ")}.${kz}`, "sparing"));
  }
  // AI: rywale z ligi ogłaszają plany (raz w tygodniu)
  if (o.dzien % 7 === 3) wiesciAI(s, g, false);
  return w;
}

/** Wyniki testów i badań na starcie przygotowań (deterministyczne: zawodnik, sezon, okres). */
function testyStartowe(s: StanGry, g: StanOkresuGen, kadra: Zawodnik[]): string[] {
  const k = mojKlub(s); const o = okresGry(s)!; const w: string[] = [];
  g.testy = {};
  for (const z of kadra) {
    const r = rng(ziarnoKariery(s), "testy", s.sezon, o.rodzaj, z.id);
    const nad = Math.max(0, (z.waga ?? 0) - (z.wagaMeczowa ?? z.waga ?? 0));
    const yoyo = Math.round(Math.max(760, Math.min(3300, 2350 - (k.poziom - 1) * 115 + (um(z, "wytrz") - 50) * 14 - nad * 95 - Math.max(0, z.wiek - 30) * 25 + (r() - 0.5) * 320 - (z.kontuzja > 0 ? 500 : 0))) / 40) * 40;
    const vo2 = Math.round((yoyo * 0.0084 + 36.4) * 10) / 10; // Bangsbo: VO2max ≈ dystans IR1 × 0,0084 + 36,4
    const lvl = 8 + (yoyo - 900) / 260; const beep = `${Math.floor(lvl)}.${Math.max(1, Math.round((lvl % 1) * 10))}`;
    const tluszcz = Math.round(Math.max(6, Math.min(24, 8.5 + nad * 0.9 + (k.poziom - 1) * 0.55 + (r() - 0.5) * 3)) * 10) / 10;
    const sprint30 = Math.round((4.05 + (k.poziom - 1) * 0.035 - (um(z, "szyb") - 50) * 0.006 + (r() - 0.5) * 0.12) * 100) / 100;
    const cmj = Math.round(41 - (k.poziom - 1) * 0.6 + (um(z, "skocz") - 50) * 0.12 + (r() - 0.5) * 5);
    const pkt = (yoyo - (2300 - (k.poziom - 1) * 115)) / 300 - (tluszcz - 11) / 4;
    const ocena: WynikTestow["ocena"] = pkt > 0.8 ? "bardzo dobra" : pkt > -0.2 ? "dobra" : pkt > -1.2 ? "przeciętna" : "słaba";
    const orzeczenie: WynikTestow["orzeczenie"] = r() < (k.poziom <= 3 ? 0.012 : 0.006) ? "do konsultacji" : tluszcz >= 16 ? "zdolny warunkowo" : "zdolny";
    g.testy[z.id] = { yoyo, beep, vo2, tluszcz, sprint30, cmj, ocena, orzeczenie };
    zapiszTestyZawodnika(z, s.sezon, o.rodzaj, g.testy[z.id]); // P65: historia testów (porównanie z poprzednim okresem)
    if (orzeczenie === "do konsultacji") { g.opoznieni[z.id] = Math.max(g.opoznieni[z.id] ?? 0, o.dzien + 3); (g.ekg ??= []).push(z.id); }
  }
  const t = Object.entries(g.testy).sort((a, b) => b[1].yoyo - a[1].yoyo);
  if (!t.length) return w;
  const sr = Math.round(t.reduce((a, x) => a + x[1].yoyo, 0) / t.length);
  const proste = profil(k.poziom).testy === "proste";
  w.push(wpis(s, g, "🧪", proste
    ? `Test na pierwszym treningu (beep test): najlepiej ${nazw(s.zawodnicy[t[0][0]])} (poziom ${t[0][1].beep}), najsłabiej ${nazw(s.zawodnicy[t[t.length - 1][0]])} (${t[t.length - 1][1].beep}). Lekarz przypomina o ważnych orzeczeniach — bez nich nikt nie zagra.`
    : `Testy: Yo-Yo IR1 średnio ${sr} m (najlepszy ${nazw(s.zawodnicy[t[0][0]])} ${t[0][1].yoyo} m, najsłabszy ${nazw(s.zawodnicy[t[t.length - 1][0]])} ${t[t.length - 1][1].yoyo} m), tkanka tłuszczowa średnio ${(t.reduce((a, x) => a + x[1].tluszcz, 0) / t.length).toFixed(1).replace(".", ",")}%.`, "badania"));
  const kons = t.filter((x) => x[1].orzeczenie === "do konsultacji");
  for (const [id] of kons) w.push(wpis(s, g, "🫀", `${nazw(s.zawodnicy[id])}: nieprawidłowy zapis EKG — dodatkowe badania kardiologiczne, do czasu wyników bez treningów z piłką.`, "badania"));
  const ciezcy = t.filter((x) => x[1].orzeczenie === "zdolny warunkowo");
  if (ciezcy.length) w.push(wpis(s, g, "🥗", `Dietetyk bierze pod opiekę: ${ciezcy.slice(0, 4).map(([id]) => nazw(s.zawodnicy[id])).join(", ")} (tkanka tłuszczowa ≥ 16%).`, "badania"));
  return w;
}

/** Jeden dzień przygotowań klubu gracza. Zwraca wpisy i mnożniki dla okres.ts. */
export function dzienPrzygotowanGen(s: StanGry, kadraWszyscy: Zawodnik[]): { wpisy: string[]; trening: boolean; mnKondycja: number; mnRozwoj: number; nieobecni: Set<string>; pozaObozem: Set<string> } {
  const o = okresGry(s)!; const g = genOkresu(s)!; const k = mojKlub(s); const w: string[] = [];
  const pl = planDniaOkresu(s, o.dzien); const data = dataDniaOkresu(o, o.dzien);
  const mn = OBCIAZENIA[g.obciazenie];
  const nieobecni = new Set(Object.entries(g.opoznieni).filter(([, d]) => d > o.dzien).map(([id]) => id));
  for (const [id, d] of Object.entries(g.opoznieni)) if (d === o.dzien && s.zawodnicy[id]) w.push(wpis(s, g, "👋", g.ekg?.includes(id) ? `${nazw(s.zawodnicy[id])}: kardiolog nie stwierdził przeciwwskazań — wraca do pełnych treningów.` : `${nazw(s.zawodnicy[id])} dołącza do drużyny po dłuższym urlopie — indywidualny plan, w sparingu najwyżej 45 minut.`, "kadra"));
  const kadra = kadraWszyscy.filter((z) => !nieobecni.has(z.id));
  if (o.dzien === o.dniUrlopu) { w.push(...testyStartowe(s, g, kadra)); odswiezPropozycje(s); }
  // obóz: wyjazd / powrót
  const ob = g.oboz?.dni ? g.oboz : undefined;
  const pozaObozem = new Set<string>();
  if (ob && pl.naObozie) {
    const sklad = new Set(g.skladObozu ?? domyslnySkladObozu(s)); for (const z of kadraWszyscy) if (!sklad.has(z.id)) pozaObozem.add(z.id);
    const samolot = ob.transport.startsWith("samolot"); const cieplo = (MIEJSCA.find((m) => m.id === ob.miejsceId)?.klimat?.[0] ?? 0) >= 8;
    if (o.dzien === ob.od) w.push(wpis(s, g, samolot ? "✈️" : "🚌", `${samolot ? `Wylot na obóz: ${ob.miasto} (${ob.kraj})` : ob.zagr ? `Wyjazd autokarem na obóz: ${ob.miasto} (${ob.kraj})` : `Wyjazd na zgrupowanie: ${ob.miasto}`} — ${sklad.size} zawodników. Baza: ${ob.baza}.${samolot && cieplo && g.rodzaj === "zima" ? " W Polsce zima, tu murawa jak w maju." : ""}`, "oboz"));
    if (o.dzien === ob.od + ob.dni - 1) w.push(wpis(s, g, "🏠", `Ostatni dzień obozu (${ob.miasto}) — ${ob.transport.startsWith("samolot") ? "wieczorem lot powrotny" : "po obiedzie powrót autokarem"}. ${["Trener: „Zrobiliśmy, co mieliśmy zrobić”.", "Trener: „Nogi ciężkie, ale o to chodziło — świeżość przyjdzie przed ligą”.", "Kapitan: „Atmosfera super, drużyna się zżyła”.", "Trener: „Plan wykonany w dziewięćdziesięciu procentach, reszta w domu”.", "Fizjoterapeuta: „Bez poważnych urazów — to najważniejsze”."][Math.floor(rng(ziarnoKariery(s), "koniecObozu", s.sezon, o.rodzaj)() * 5)]}`, "oboz"));
  }
  // pogoda w miejscu zajęć (kraj): zimą śnieg / mróz, latem upał
  const miasto = pl.naObozie && ob && !ob.zagr ? ob.miasto : k.miasto;
  let upl: number | null = null, snieg = false;
  if (!(pl.naObozie && ob?.zagr)) {
    const t = temperatura(s, miasto, pl.naObozie ? undefined : k.woj, data);
    if (t) { snieg = t.pokrywa >= 5; if (g.rodzaj === "lato") upl = upal(s, miasto, pl.naObozie ? undefined : k.woj, data); if (g.rodzaj === "zima" && t.tMax <= -10 && pl.typ !== "wolne") w.push(wpis(s, g, "🥶", `Mróz ${Math.round(t.tMax)}°C — zajęcia skrócone, część w hali${k.poziom >= 5 ? " (wynajętej od gminy)" : ""}.`, "pogoda")); }
  }
  // treść dnia (z pogodą)
  if (pl.typ !== "sparing" && pl.typ !== "urlop" && pl.typ !== "badania" && pl.typ !== "mecz") {
    const r = rng(ziarnoKariery(s), "tresc", s.sezon, o.rodzaj, o.dzien);
    const tr = pl.typ === "wolne" || pl.typ === "regeneracja" ? pl.tresc : trescDnia(faza(o.dzien - o.dniUrlopu, o.dniPrzygotowan), pl.typ, r, g.rodzaj, k.poziom, upl, snieg);
    w.push(wpis(s, g, pl.typ === "wolne" ? "💤" : pl.typ === "regeneracja" ? "🧖" : pl.typ === "dwaTreningi" ? "🏃‍♂️" : "🏃", `${pl.faza}: ${tr}.`, "trening"));
  }
  // zmęczenie i urazy przeciążeniowe
  const obc = OBC[pl.typ] * mn.kondycja;
  g.zmeczenie = Math.round((g.zmeczenie * 0.82 + obc) * 100) / 100;
  zaliczDzienPrzygotowan(s, kadra, OBC[pl.typ], mn.kondycja); // sesja 5 (L1): udział w pracy okresu → przygotowanie na rundę
  if (obc > 0 && pl.typ !== "sparing") {
    const rr = rng(ziarnoKariery(s), "uraz", s.sezon, o.rodzaj, o.dzien);
    for (const z of kadra) {
      if (z.kontuzja > 0) continue;
      const p = szansaUrazuPrzygotowan(z, { obc, planUraz: mn.uraz, dzienPrzyg: o.dzien - o.dniUrlopu, zmeczenie: g.zmeczenie, upal: !!upl, snieg: snieg && k.poziom >= 4 }); // wspólne z klubami AI (przygotowanie.ts)
      if (rr() < p) {
        const u = losujUraz(s, z, { lekki: rr() < 0.7, murawa: snieg || g.rodzaj === "zima" ? "sztuczna" : undefined });
        nadajUraz(s, z, u.typ, u.dni, u.ciezki);
        w.push(wpis(s, g, "🤕", `${nazw(z)}: ${u.typ} na treningu (${u.dni} dni przerwy)${g.obciazenie === "wysokie" ? " — sztab łączy to z dużymi obciążeniami" : ""}.`, "uraz"));
      }
    }
    if (g.zmeczenie > 8.5 && (o.dzien % 4 === 0)) w.push(wpis(s, g, "⚠️", `Fizjoterapeuci alarmują: drużyna „zajechana” (obciążenie ${g.zmeczenie.toFixed(1).replace(".", ",")}) — rośnie ryzyko urazów mięśniowych. Rozważ lżejszy plan albo dzień wolny.`, "trening"));
  }
  // dzień medialny / prezentacja
  if (g.dzienMedialny === o.dzien) w.push(...dzienMedialny(s, g, kadra));
  if (g.prezentacja === o.dzien) w.push(...prezentacjaDruzyny(s, g, kadra));
  // juniorzy na zajęciach pierwszego zespołu
  if (pl.typ === "trening" || pl.typ === "dwaTreningi") for (const id of g.juniorzy) { const z = s.zawodnicy[id]; if (z && z.kontuzja === 0) { rozwinAtrybuty(z, 0.03); z.zgranie = Math.min(100, (z.zgranie ?? 60) + 0.4); } }
  if (o.dzien > o.dniUrlopu && (o.dzien - o.dniUrlopu) % 7 === 0) { odswiezPropozycje(s); wiesciAI(s, g, false); }
  const trening = pl.typ === "trening" || pl.typ === "dwaTreningi" || pl.typ === "badania";
  const p = profil(k.poziom);
  return {
    wpisy: w, trening, nieobecni, pozaObozem,
    mnKondycja: mnKondycjiDnia(pl.typ, faza(o.dzien - o.dniUrlopu, o.dniPrzygotowan), mn.kondycja), // wspólne z klubami AI (przygotowanie.ts)
    mnRozwoj: !trening ? 0 : (pl.typ === "dwaTreningi" ? 1.35 : pl.typ === "badania" ? 0.3 : 1) * (p.zawodowy ? 1 : 1.5) * mn.rozwoj,
  };
}

function dzienMedialny(s: StanGry, g: StanOkresuGen, kadra: Zawodnik[]): string[] {
  const k = mojKlub(s); const r = rng(ziarnoKariery(s), "media", s.sezon, g.rodzaj);
  for (const z of kadra) z.morale = Math.min(100, z.morale + 1);
  if (k.poziom <= 3) { const kw = Math.round([60000, 20000, 6000][k.poziom - 1] * (0.7 + r() * 0.6)); k.kasa += kw; ksieguj(s, k.id, kw, "sponsorzy"); } // materiały dla partnerów
  try { zrobZdjecieDruzyny(s, false); } catch { /* zdjęcie drużyny — opcjonalne */ }
  const lider = [...kadra].sort((a, b) => b.umiej - a.umiej)[0];
  return [wpis(s, g, "📸", k.poziom <= 3
    ? `Dzień medialny: sesja zdjęciowa w nowych strojach (zdjęcie drużyny na sezon, kalendarz, album), nagrania do klubowych mediów, wywiady z kapitanem i liderem drużyny (${lider ? nazw(lider) : "—"}). Partnerzy dostali materiały — wpływy z umów promocyjnych.`
    : `Wspólne zdjęcie drużyny na nowy sezon i krótkie nagranie na klubowy profil — ${lider ? nazw(lider) : "kapitan"} zaprasza kibiców na pierwszy mecz.`, "media")];
}
function prezentacjaDruzyny(s: StanGry, g: StanOkresuGen, kadra: Zawodnik[]): string[] {
  const k = mojKlub(s); const r = rng(ziarnoKariery(s), "prezentacja", s.sezon);
  for (const z of kadra) z.morale = Math.min(100, z.morale + 1.5);
  const karnety = Math.round(([350000, 90000, 25000, 6000, 1500, 0, 0, 0, 0][k.poziom - 1] ?? 0) * (0.6 + r() * 0.8));
  k.kasa += karnety; ksieguj(s, k.id, karnety, "bilety");
  const gdzie = k.poziom <= 2 ? "na stadionie, przy kilku tysiącach kibiców" : k.poziom <= 4 ? "na rynku miasta, z kibicami i dziećmi z akademii" : "przed sparingiem, przy grillu dla kibiców";
  return [wpis(s, g, "🎽", `Prezentacja drużyny i strojów na sezon ${gdzie}: zawodnicy wychodzą po kolei z numerami, nowi gracze przedstawieni przez spikera.${karnety ? ` Ruszyła sprzedaż karnetów — ${karnety.toLocaleString("pl-PL")} zł w pierwszy weekend.` : ""}`, "media")];
}

const klubow = (n: number) => n === 1 ? "klub jedzie" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? "kluby jadą" : "klubów jedzie";
/** Wieści o przygotowaniach rywali z ligi (AI): obozy na starcie, potem wyniki sparingów z ostatniego tygodnia. */
function wiesciAI(s: StanGry, g: StanOkresuGen, start: boolean): void {
  try {
    const k = mojKlub(s); const o = okresGry(s)!; const plany = planyAI(s, g.rodzaj);
    const liga = new Set(s.ligi[k.poziom - 1]?.kluby ?? []);
    const moje = Object.values(plany).filter((p) => liga.has(p.klubId));
    if (start) {
      const zagr = moje.filter((p) => p.oboz && p.oboz.kraj !== "Polska"), kraj = moje.filter((p) => p.oboz && p.oboz.kraj === "Polska");
      const miejsca = [...new Set(zagr.map((p) => p.oboz!.miasto))].slice(0, 4).join(", ");
      wpis(s, g, "📰", zagr.length || kraj.length
        ? `Rywale z ligi: ${zagr.length ? `${zagr.length} ${klubow(zagr.length)} za granicę (${miejsca})` : "nikt nie jedzie za granicę"}${kraj.length ? `, ${kraj.length} na ${kraj.length === 1 ? "obóz" : "obozy"} w kraju` : ""}, reszta trenuje u siebie.`
        : "Rywale z ligi przygotowują się na miejscu — nikt nie wyjeżdża na obóz.", "ai", o.dzien);
      return;
    }
    const do_ = iso(dataDniaOkresu(o, o.dzien)), od = iso(dataDniaOkresu(o, o.dzien - 7));
    const sp = moje.flatMap((p) => p.sparingi).filter((x, i, a) => x.data > od && x.data <= do_ && a.indexOf(x) === i);
    const wybrane = tasuj(sp, rng(ziarnoKariery(s), "wiesci", s.sezon, o.dzien)).slice(0, 3);
    if (wybrane.length) wpis(s, g, "📰", `Sparingi w lidze: ${wybrane.map((x) => `${s.kluby[x.dom]?.nazwa ?? "?"} — ${x.zagr ?? s.kluby[x.gosc]?.nazwa ?? "?"} ${x.wynik[0]}:${x.wynik[1]}`).join("; ")}.`, "ai", o.dzien);
  } catch { /* wieści AI — tylko tekst */ }
}

/** Koniec okresu: podsumowanie gotowości, archiwum (wyniki sparingów osobno od oficjalnych statystyk), efekt przygotowań AI. */
export function zakonczOkresGen(s: StanGry): string[] {
  const o = okresGry(s); const g = o?.gen; const k = mojKlub(s); if (!o || !k) return [];
  const kadra = kadraKlubu(s);
  const sr = (f: (z: Zawodnik) => number) => Math.round(kadra.reduce((a, z) => a + f(z), 0) / Math.max(1, kadra.length));
  const graneSp = o.sparingi.filter((x) => x.wynik);
  const bil = graneSp.reduce((a, x) => { const [m, t] = x.wynik!.split(":").map(Number); return m > t ? [a[0] + 1, a[1], a[2]] : m === t ? [a[0], a[1] + 1, a[2]] : [a[0], a[1], a[2] + 1]; }, [0, 0, 0]);
  const urazy = g ? g.dziennik.filter((x) => x.rodzaj === "uraz").length : 0;
  const koszt = g?.oboz?.kosztKlubu ?? 0;
  const tekst = `🏁 Podsumowanie ${o.rodzaj === "lato" ? "okresu letniego" : "przerwy zimowej"}: kondycja ${sr((z) => z.kondycja)}%, zgranie ${sr((z) => z.zgranie ?? 70)}%, sparingi ${bil[0]}-${bil[1]}-${bil[2]} (Z-R-P)${g?.oboz?.dni ? `, obóz: ${g.oboz.miasto}` : ", bez obozu"}, urazy na treningach: ${urazy}.`;
  if (g) { g.podsumowanie = { kondycja: sr((z) => z.kondycja), zgranie: sr((z) => z.zgranie ?? 70), forma: sr((z) => z.forma), urazy, sparingi: `${bil[0]}-${bil[1]}-${bil[2]}`, koszt }; wpis(s, g, "🏁", tekst.slice(3), "kalendarz"); }
  const x = s as StanZArchiwum;
  (x.okresyArchiwum ??= []).push({ sezon: s.sezon, rodzaj: o.rodzaj as Rodzaj, klub: k.nazwa, oboz: g?.oboz?.dni ? g.oboz.nazwa : undefined, obciazenie: g?.obciazenie ?? "umiarkowane",
    sparingi: o.sparingi.map((sp) => ({ data: iso(dataDniaOkresu(o, sp.dzien)), rywal: sp.rywal, wynik: sp.wynik, odwolany: sp.odwolany, format: sp.format })), kondycja: sr((z) => z.kondycja), zgranie: sr((z) => z.zgranie ?? 70), urazy, koszt });
  if (x.okresyArchiwum.length > 30) x.okresyArchiwum.splice(0, x.okresyArchiwum.length - 30);
  zapiszPrzygotowanieKlubu(s, kadra); // sesja 5 (L1–L2): przygotowanie kadry na rundę
  try { efektPrzygotowanAI(s, o.rodzaj as Rodzaj); } catch { /* AI — tło */ }
  return [tekst];
}

/** Sprawdzenie pogody w dniu sparingu w Polsce (null — gramy). */
export function odwolanieSparingu(s: StanGry, dzien: number, uSiebie: boolean, rywalMiasto?: string): string | null {
  const o = okresGry(s); if (!o) return null; const g = o.gen; const k = mojKlub(s);
  if (g?.oboz?.zagr && dzien >= g.oboz.od && dzien < g.oboz.od + g.oboz.dni) return null;
  const sztuczna = o.rodzaj === "zima" && (k.poziom >= 3 || (rywalMiasto != null && !uSiebie));
  return odwolaniePogoda(s, uSiebie || !rywalMiasto ? k.miasto : rywalMiasto, uSiebie ? k.woj : undefined, dataDniaOkresu(o, dzien), sztuczna);
}

/** Dziennik okresu (od najnowszych) — do UI. */
export function dziennikOkresu(s: StanGry): WpisDziennika[] { return [...(genOkresu(s)?.dziennik ?? [])].reverse(); }
export function archiwumOkresow(s: StanGry): ArchiwumOkresu[] { return [...((s as StanZArchiwum).okresyArchiwum ?? [])].reverse(); }
export { MIEJSCA };
/** Wpis do dziennika okresu z zewnątrz (okres.ts: sparingi, odwołania). */
export function wpisDziennika(s: StanGry, ikona: string, tekst: string, rodzaj: WpisDziennika["rodzaj"]): void { const g = genOkresu(s); if (g) wpis(s, g, ikona, tekst, rodzaj); }
