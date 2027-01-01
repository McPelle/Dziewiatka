import { formacjaKlubuAI, nastawienieKlubuAI } from "./karuzelaTrenerska/formacja"; // N33 + punkt 43: formacja i nastawienie AI jak w lidze
import { lambdy, rozstrzygnij, seriaKarnych } from "./rozstrzygniecie";
import { losowanieKarnych } from "./kapitanowie";
import { kartkiNowejEdycjiPP, type KartkiPP } from "./dyscyplinaRealia/kasowanie";
import { dopKlubu, narzKlubu, zKlubem, imieINazwisko } from "./odmiana";
import { silaKlubu } from "./swiat";
// Puchar — jak w Polsce: najpierw wojewódzki (regionalny) Puchar Polski dla amatorów,
// jego zdobywca awansuje do głównego (centralnego) Pucharu Polski, gdzie grają zawodowcy
// (Ekstraklasa, I–II liga). Kluby zawodowe startują od razu w fazie głównej.
import { frekwencja } from "./derby";
import { los, losInt, szansa, tasuj, wybierz, wybierzWazone, zl, odm, zLosem, ziarnoZ } from "./losuj";
import { autoSklad, meczZeScenariusza, zagrajMecz } from "./mecz";
import { hakiAsystenta } from "./generatorTaktyki/haki";
import { przerwaPokazu } from "./generatorKibicow/pokazPiro";
import { planOpraw } from "./oprawy";
import { karaZaOprawe } from "./bezpieczenstwo";
import { zgodaKibicow } from "./kibice";
import { opisWsparcia, wsparcieMeczu } from "./kibiceRelacje/wsparcie";
import { kulturaTrybun } from "./flagi";
import { BILET, nadajNumery, noweId, nowyZawodnik } from "./swiat";
import { wojKlubu, podokregKlubu } from "./regiony";
import { odlegloscDrogowa, odlegloscMiast } from "../data/miasta";
import type { Klub, Nastawienie, Puchar, StanGry, Wynik } from "./types";
import { zpnSciezki, zpnZnany } from "./zpn";
import { regPP, gra, planEtapuI, kwotaOkregu, dogrywkaPP, warstwaKlubu, klasaPP, dobrowolny } from "./ppZpn";
import { premiaOdpadniecieCentralny, premiePodokregu, premiePucharuWoj, trofeumPucharu } from "./nagrody";
import { ksieguj } from "./ksiegaFinansow/ksiega"; // księga finansów: premie pucharowe
import { PREMIE_PP_CENTRALNY } from "../data/nagrodyCentralne";
// Generator pucharów (src/engine/generatorPucharow): skład STS PP wg regulaminu 2026/27, terminy rund, zwycięzcy innych podokręgów
import { oprawaMeczuGracza, type OprawaMeczu } from "./generatorPucharow/oprawa";
import { dataGry } from "./extranet";
import { kolejnoscZLosowania, losowanieRundy, losujRundeSilnika, type LosowanieRundy } from "./generatorPucharow/losowanie";
import { awansZInnychOkregow, harmonogramWgDat, paraWstepna, rundaWejscia, schematWstepnej, sprzatnijGosci, uczestnicyCentralni, ulozPary, zdobywcaZpnWStsPP } from "./generatorPucharow/silnik";
import { wMiejscowosci, doMiejscowosci } from "./audyt2026/miejsce";
import { przytnijSkrzynke } from "./skrzynka";

// Kluby z lig ogólnopolskich (poziomy 1–4: Ekstraklasa, I, II, III liga) grają główny PP od razu.
// Poziomy 5+ (IV liga i niżej) grają najpierw wojewódzki (regionalny) Puchar Polski — nazwa zależna od regionu.
/** Nazwa pucharu regionalnego wg regionu (mianownik „nom" + dopełniacz „gen" do rund). */
export function pucharRegion(s: StanGry): { nom: string; gen: string } {
  const z = zpnZnany(s.sciezka);
  if (!z) return { nom: "regionalny Puchar Polski", gen: "regionalnego Pucharu Polski" };
  return { nom: `Puchar Polski na szczeblu ${z.dop}`, gen: `Pucharu Polski na szczeblu ${z.dop}` };
}
/** Podokręg pomorski gracza (Gdańsk / Słupsk / Malbork) — z nazwy ścieżki. Puste dla innych regionów. */
export function okregPomorski(s: StanGry): string {
  const r = s.sciezka || "";
  if (!r.includes("Pomorsk")) return "";
  if (r.includes("Słupsk")) return "Słupsk";
  if (r.includes("Malbork")) return "Malbork";
  if (r.includes("Gdańsk")) return "Gdańsk";
  return "";
}

/** Podokręg małopolski gracza (Kraków / Nowy Sącz / Tarnów…) — z nazwy ścieżki. Puste dla innych regionów. */
export function okregMalopolski(s: StanGry): string {
  const r = s.sciezka || "";
  const sep = "Małopolska — ";
  const i = r.indexOf(sep);
  if (i < 0) return "";
  // pierwszy człon podokręgu (przed „ / "), np. „Nowy Sącz / Gorlice" → „Nowy Sącz", „Kraków I" → „Kraków I"
  return r.slice(i + sep.length).split(" / ")[0].trim();
}

/** Podokręg kujawsko-pomorski gracza (Bydgoszcz / Toruń / Włocławek) — z nazwy ścieżki. Puste dla innych regionów. */
export function okregKujawski(s: StanGry): string {
  const r = s.sciezka || "";
  const sep = "Kujawsko-Pomorskie — ";
  const i = r.indexOf(sep);
  if (i < 0) return "";
  // np. „Bydgoszcz III" → „Bydgoszcz", „Włocławek" → „Włocławek"
  return r.slice(i + sep.length).replace(/\s+[IVX]+$/, "").split(" / ")[0].trim();
}

/** Od której rundy etapu I klub wchodzi do gry (warstwa wg regulaminu PP danego ZPN — engine/ppZpn.ts). */
export function wejscieDoPucharu(s: StanGry, klubId: string): number {
  if ((s.kluby[klubId]?.poziom ?? 9) <= POZIOM_ZAWODOWY) return 99;
  return warstwaKlubu(s, klubId);
}
type PlanI = { nazwa: string; wchodza: string[] }[];
/** Rundy etapu I (podokręg/strefa/region) przed klubem gracza. */
function wstepneDla(s: StanGry, p?: Puchar): string[] {
  const pp = p ?? s.puchar; const plan = (pp as Puchar & { planI?: PlanI })?.planI; const st = (pp as Puchar & { startI?: number })?.startI ?? 0;
  if (!plan) return [];
  const ok = (pp as Puchar & { okreg?: string })?.okreg;
  const r = regPP(s);
  return plan.slice(st).map((x) => (ok && r.etapI === "podokreg" ? `${x.nazwa} — ${r.nazwaEtapuI}, ${ok}` : `${x.nazwa} — ${r.nazwaEtapuI}`));
}
/** Ile rund etapu I ma przed sobą klub gracza. */
export function ileWstepnych(s: StanGry, p?: Puchar): number { return wstepneDla(s, p).length; }

export function nazwyRegion(s: StanGry, p?: Puchar): string[] {
  return [...wstepneDla(s, p), ...nazwyRegionGlowne(s)];
}
/** Dogrywka czy od razu karne — wg regulaminu PP danego ZPN (etap I / etap II od wskazanej rundy). */
export function dogrywkaWRundzie(s: StanGry, runda: number): boolean {
  const w = ileWstepnych(s);
  return dogrywkaPP(s, runda >= w, runda - w);
}
/** Łatka 1.6.5: czy mecz gracza to finał rozgrywek. W etapie wojewódzkim PP ZPN wolne losy skracają drabinkę — gdy w polu zostaje
 *  już tylko rywal, to finał, choć numer rundy wskazuje wcześniejszą (wcześniej taki mecz nazywał się „Półfinał”, a po porażce gracza
 *  nikt nie zostawał zdobywcą PP ZPN — województwo nie miało przedstawiciela w STS PP). Wołać po losowaniu rywala (pole przygotowane). */
export function finalGracza(s: StanGry, p: Puchar): boolean {
  const n = (p.faza === "regionalny" ? nazwyRegion(s, p) : NAZWY_GLOWNY).length;
  if (p.runda >= n - 1) return true;
  return p.faza === "regionalny" && p.runda >= ileWstepnych(s, p) && (p.pole ?? []).filter((id) => id !== s.mojKlub).length === 1;
}
function nazwyRegionGlowne(s: StanGry): string[] {
  const zp = zpnZnany(s.sciezka); const z = zp?.dop ?? "ZPN";
  return regPP(s).rundyII.map((r) => `${r} Pucharu Polski ${z}`);
}
const POZIOM_ZAWODOWY = 3;
/** Okręg/podokręg klubu na potrzeby etapu terytorialnego PP ZPN: z nazwy grupy (np. „Klasa A (Gdańsk II)”) dopasowany do listy
 *  okręgów ZPN, a gdy grupy nie mają podokręgu w nazwie (ZZPN, WMZPN, Podlaski, OZPN) — najbliższy geograficznie okręg z tej listy. */
export function okregPP(s: StanGry, id: string): string {
  const k = s.kluby[id]; if (!k) return "";
  const z = zpnZnany(s.sciezka); const kw = Object.keys(regPP(s).kwoty ?? {}); const okregi = kw.length ? kw : z?.okregi ?? [];
  const liga = s.ligi[k.poziom - 1]?.nazwa ?? "";
  const tok = k.pozaLiga ? null : podokregKlubu(k, liga);
  if (tok) { const m = okregi.find((o) => o === tok || o.startsWith(tok)); if (m) return m; if (!kw.length) return tok; }
  if (!okregi.length) return "";
  const woj = wojKlubu(k) ?? z?.woj;
  return [...okregi].sort((a, b) => odlegloscMiast(k.miasto, a.replace(/ Wlkp\.$/, " Wielkopolski"), woj, woj) - odlegloscMiast(k.miasto, b.replace(/ Wlkp\.$/, " Wielkopolski"), woj, woj))[0];
}
/** Czy klub należy do województwa ZPN gracza (PP na szczeblu ZPN — tylko kluby tego związku; III liga ma kluby z 4 województw). */
function wRegionie(s: StanGry, id: string): boolean {
  const k = s.kluby[id];
  if (!k || k.pozaPiramida) return false;
  if (k.pozaLiga) return true;
  const mojW = wojKlubu(s.kluby[s.mojKlub]);
  const w = wojKlubu(k);
  return !mojW || !w || w === mojW;
} // Ekstraklasa, I i II liga — tylko szczebel centralny; III liga i niżej grają PP na szczeblu ZPN (regulaminy 2026/27)
/** Zespół rezerw (PZPN: rezerwy nie startują w Pucharze Polski) — po polu rezerwaDla albo po nazwie („II", „III"). */
export function jestRezerwa(s: StanGry, id: string): boolean {
  const k = s.kluby[id];
  return !!k && (!!k.rezerwaDla || /\s(II|III|IV)(\s|\/|$)/.test(k.nazwa));
}

// Krajowy puchar: oficjalna nazwa sezonu 2026/27 to „STS Puchar Polski" (sponsor tytularny STS, umowa z PZPN na 3 sezony od 2025/26).
// 2026/27 (uchwała PZPN VI/79): 70 drużyn — runda wstępna (22 drużyny), 1/32 … finał 2.05.2027 na PGE Narodowym (zwycięzca 5 mln zł).
export const NAZWY_GLOWNY = ["Runda wstępna STS Pucharu Polski", "I runda STS Pucharu Polski", "1/16 STS Pucharu Polski", "1/8 STS Pucharu Polski", "Ćwierćfinał STS Pucharu Polski", "Półfinał STS Pucharu Polski", "Finał STS Pucharu Polski"];

/** Runda wejścia do STS Pucharu Polski (regulamin PZPN 2026/27, uchwała VI/79, wg tabel POPRZEDNIEGO sezonu):
 *  0 = runda wstępna (drużyny 2. ligi + miejsca 15–18 1. ligi), 1 = I runda (Ekstraklasa, miejsca 1–14 1. ligi, 16 zdobywców PP ZPN),
 *  2 = 1/16 finału (kluby grające w pucharach UEFA). Bez zapisanej tabeli (pierwszy sezon gry): wg obecnego szczebla. */
export function startCentralny(s: StanGry, id: string): number {
  if (id === s.mojKlub && s.kwalifikacjaPP === s.sezon) return 1;
  const rw = zGeneratora(s) ? rundaWejscia(s, id) : null; if (rw !== null) return rw; // skład wg regulaminu (generatorPucharow/centralny.ts; drużyny UEFA z listy dostępu); 99 = bez prawa startu w tym sezonie
  if (id === s.mojKlub && s.europa) return 2; // bez składu generatora (łatka 1.6.5: wcześniej przed nim — przy zmianie sezonu s.europa bywa jeszcze z minionego sezonu)
  const t = (s as unknown as { _ppPoprz?: { e: string[]; l1: string[]; l2: string[] } })._ppPoprz;
  if (t && (t.e.length || t.l1.length)) {
    if (t.e.includes(id)) return 1;
    const i = t.l1.indexOf(id); if (i >= 0) return i >= 14 ? 0 : 1;
    if (t.l2.includes(id)) return 0;
  }
  const k = s.kluby[id]; if (!k) return 0;
  if (k.poziom === 1) return 1;
  if (k.poziom === 2) { const l = s.ligi[1]?.kluby ?? []; const slabi = [...l].sort((a, b) => (s.kluby[a]?.renoma ?? 0) - (s.kluby[b]?.renoma ?? 0)).slice(0, 4); return slabi.includes(id) ? 0 : 1; }
  return 0;
}

/** Uczestnicy szczebla centralnego: skład wg regulaminu PP 2026/27 (z klubami-gośćmi: zdobywcy PP ZPN, drużyny spoza świata gry,
 *  rezerwy dopuszczone — pkt 3), a bez tabel poprzedniego sezonu — kluby lig 1–3 (bez rezerw, jak dawniej). */
function kandydaciCentralni(s: StanGry): string[] {
  const u = zGeneratora(s) ? uczestnicyCentralni(s) : [];
  if (u.length) return u.map((x) => x.id);
  return s.ligi.filter((l) => l.poziom <= POZIOM_ZAWODOWY).flatMap((l) => l.kluby).filter((id) => !jestRezerwa(s, id));
}

/** Pełna drabinka (lista rund) Twojej drogi w pucharze — amator gra regionalny + główny, zawodowiec tylko główny. */
export function pelnaDrabinka(s: StanGry): string[] {
  const amator = s.kluby[s.mojKlub] && s.kluby[s.mojKlub].poziom > POZIOM_ZAWODOWY && s.kwalifikacjaPP !== s.sezon;
  return amator ? [...nazwyRegion(s)] : NAZWY_GLOWNY.slice(startCentralny(s, s.mojKlub));
}

// Nagrody finansowe wg regulaminów (data/nagrodyCentralne.ts, data/nagrodyZpn.ts): STS PP — za etap, na którym klub odpadł
// (15/45/90/190/380 tys., finalista 1 mln, zdobywca 5 mln zł netto); PP ZPN — dla zdobywcy i finalisty (kwoty PZPN lub ZPN),
// półfinalistów (Pomorski ZPN), finalistów etapu podokręgu (Śl. ZPN). Za samo przejście rundy nikt nie płaci.
/** Czy ostatnia runda etapu I to finał podokręgu (z podokręgu wychodzi jedna drużyna). */
function finalPodokregu(s: StanGry, p: Puchar): boolean {
  const r = regPP(s); const ok = (p as Puchar & { okreg?: string }).okreg;
  return p.faza === "regionalny" && r.etapI === "podokreg" && !!ok && kwotaOkregu(r, ok) === 1 && ileWstepnych(s) > 0 && p.runda === ileWstepnych(s) - 1;
}

// Drużyny spoza lig — w realiach ZPN do Pucharu Polski na szczeblu wojewódzkim może zgłosić się zespół, który nie gra
// w żadnej lidze (orlikowa ekipa, oldboje, drużyna zakładowa, świeżo założony klub) — tylko tam, gdzie regulamin PP ZPN dopuszcza niezrzeszonych.
/** Typy drużyn spoza lig: nazwa (M = miasto), opis i siła względem najniższej klasy (+ = słabsi). */
const TYPY_POZA_LIGA: { nazwy: string[]; opis: string; slabsi: number }[] = [
  { nazwy: ["Orlik M", "Orlikowcy M", "Szóstka M", "Dzikie Orły M", "FC Osiedle M", "Podwórko M"], opis: "ekipa z orlika — grają na co dzień w lidze szóstek, do pucharu zgłosili się dla przygody", slabsi: 1 },
  { nazwy: ["Drużyna Zakładowa M", "Kolejarz Team M", "Energetyk Team M", "Hutnik Team M", "Budowlani Team M", "Spedycja M", "Mleczarz M"], opis: "drużyna firmowa — pracownicy zakładu, trenują po zmianie, sponsor = szef firmy", slabsi: 1 },
  { nazwy: ["OSP M", "Strażacy M", "Druhowie M"], opis: "drużyna Ochotniczej Straży Pożarnej — twardzi, ale bez zgrania", slabsi: 2 },
  { nazwy: ["Oldboje M", "Weterani M", "Old Stars M"], opis: "oldboje — byli piłkarze klubów z okolicy po 35. roku życia, technika jest, nóg brak", slabsi: 1 },
  { nazwy: ["AZS M", "Akademicy M", "Studenci M"], opis: "drużyna akademicka — szybcy studenci, kadra zmienia się co semestr", slabsi: 0 },
  { nazwy: ["Liceum M", "Absolwenci M"], opis: "absolwenci miejscowego liceum — zgrani od lat, średnia wieku 20", slabsi: 1 },
  { nazwy: ["Nowy Start M", "Sparta 2026 M", "Zjednoczeni M", "Torpedo M", "Czarne Koty M", "Sokoły M"], opis: "świeżo założony klub — jeszcze bez ligi, puchar to ich pierwszy oficjalny mecz", slabsi: 0 },
  { nazwy: ["Policja M", "Mundurowi M"], opis: "drużyna mundurowa (policja, służba więzienna) — kondycja na plus", slabsi: 1 },
  { nazwy: ["Gmina Team M", "Samorządowcy M"], opis: "drużyna urzędników gminy z wójtem w składzie — bardziej dla zabawy", slabsi: 2 },
];
function druzynyPozaLiga(s: StanGry, limit?: number): string[] {
  // sprzątnij zeszłoroczne
  for (const [id, k] of Object.entries(s.kluby)) if (k.pozaLiga && id !== s.mojKlub) { for (const z of k.zawodnicy) if (s.zawodnicy[z]?.klubId === id && !s.wolni.includes(z)) delete s.zawodnicy[z]; delete s.kluby[id]; } // SIL-050: tylko własni zawodnicy drużyny
  if (limit === 0) return []; // regulamin ZPN nie dopuszcza drużyn niezrzeszonych
  const amat = s.ligi.filter((l) => l.poziom > POZIOM_ZAWODOWY);
  const najnizsza = amat[amat.length - 1];
  if (!najnizsza) return [];
  const miasta = [...new Set(amat.slice(-3).flatMap((l) => l.kluby).map((id) => s.kluby[id].miasto))];
  const ile = losInt(4, 8);
  const out: string[] = [];
  for (let i = 0; i < ile * 3 && out.length < ile; i++) {
    const typ = wybierz(TYPY_POZA_LIGA);
    const miasto = wybierz(miasta);
    const nazwa = wybierz(typ.nazwy).replace(/ M$/, " " + miasto);
    if (Object.values(s.kluby).some((k) => k.nazwa === nazwa)) continue;
    const id = noweId(s, "k");
    // SIL-036: drużyna budowana z jawnych pól (wcześniej płytka kopia klubu z najniższej ligi: wspólny sztab, raty, sankcje, trener)
    const k: Klub = { id, poziom: najnizsza.poziom, adres: "", nazwa, skrot: nazwa.split(/\s+/).map((w) => w[0]).join("").slice(0, 3).toUpperCase(), miasto,
      zawodnicy: [] as string[], prawdziwy: false, pozaLiga: true, opisPozaLiga: typ.opis, herb: undefined, rezerwaId: undefined, rezerwaDla: undefined,
      renoma: 0.03 + (2 - typ.slabsi) * 0.02, kasa: 300, pojemnosc: 80, stadion: typ.nazwy[0].startsWith("Orlik") ? `Orlik ${wMiejscowosci(miasto)}` : `boisko gminne ${wMiejscowosci(miasto)}`,
      obiekty: { gastronomia: 0, parking: 0, sklep: 0 } };
    s.kluby[id] = k;
    const pz = Math.min(12, najnizsza.poziom + typ.slabsi);
    const oldboje = /oldboje|weterani|old stars/i.test(nazwa);
    for (const [poz, n] of [["BR", 2], ["OBR", 5], ["POM", 5], ["NAP", 3]] as const) for (let j = 0; j < n; j++) {
      const z = nowyZawodnik(s, pz, poz, oldboje ? { wiek: losInt(35, 46) } : /akadem|azs|student|liceum|absolwen/i.test(nazwa) ? { wiek: losInt(19, 24) } : {});
      z.klubId = id; z.kontraktTyp = "amator"; k.zawodnicy.push(z.id);
    }
    nadajNumery(s, k);
    out.push(id);
  }
  if (out.length) wiadomosc(s, `📋 Do ${pucharRegion(s).gen} ${out.length === 1 ? "zgłosiła" : [2,3,4].includes(out.length % 10) && ![12,13,14].includes(out.length % 100) ? "zgłosiły" : "zgłosiło"} się ${odm(out.length, "drużyna", "drużyny", "drużyn")} spoza lig — regulamin związku dopuszcza drużyny niezrzeszone${({ LUB: " (opłata startowa 100 zł)", POD: " (wpisowe 350 zł)", WM: " (kaucja 500 zł, przepada przy odmowie gry)" } as Record<string, string>)[zpnSciezki(s.sciezka).kod] ?? ""}, grają od pierwszej rundy:\n${out.map((id) => `• ${s.kluby[id].nazwa} — ${s.kluby[id].opisPozaLiga}`).join("\n")}`);
  return out;
}

/** Puchar sezonu wg generatora pucharów (skład/losowanie wg regulaminu 2026/27) — znacznik `genPP` w s.puchar; stare zapisy
 *  w trakcie sezonu (bez znacznika) dograją bieżącą edycję po staremu, nowa edycja rusza już wg generatora. */
let budowaPucharu = false;
const zGeneratora = (s: StanGry) => budowaPucharu || !!(s.puchar as (Puchar & { genPP?: number }) | undefined)?.genPP;
export function nowyPuchar(s: StanGry): Puchar {
  budowaPucharu = true;
  const stare = (s.puchar as (Puchar & { kartki?: KartkiPP }) | undefined)?.kartki; // 2.1.21 (P25): RD art. 21 § 2–3
  try { const p = nowyPucharWew(s) as Puchar & { genPP?: number; kartki?: KartkiPP }; p.genPP = 1; if (stare) p.kartki = kartkiNowejEdycjiPP(stare); return p; } finally { budowaPucharu = false; }
}
function nowyPucharWew(s: StanGry): Puchar {
  const poziom = s.kluby[s.mojKlub].poziom;
  const kwal = s.kwalifikacjaPP === s.sezon; // zdobywca PP ZPN z zeszłego sezonu → STS PP na szczeblu centralnym (od I rundy, zawsze u siebie — uchwała PZPN VI/79)
  const zawodowy = poziom <= POZIOM_ZAWODOWY || kwal;
  const kolejek = s.ligi[poziom - 1].terminarz.length;
  const p: Puchar & { planI?: PlanI; startI?: number; okreg?: string } = {
    faza: zawodowy ? "glowny" : "regionalny", runda: 0, harmonogram: [], przeciwnik: null, ostatniMecz: null, nazwaRundy: "",
    zdobywcaRegion: null, zdobywcaGlowny: null, pole: [], historia: [],
  };
  if (zawodowy) {
    const start = startCentralny(s, s.mojKlub);
    p.runda = start; p.nazwaRundy = NAZWY_GLOWNY[start];
    // rundy rozegrane przed wejściem gracza (np. runda wstępna, gdy klub startuje od I rundy) — zwycięzcy są już w polu
    const kand = kandydaciCentralni(s); sprzatnijGosci(s, new Set([...kand, ...(s.juniorRozgrywki?.ligi ?? []).flatMap((l) => l.kluby)])); // kluby lig juniorów zostają (w trakcie zmiany sezonu klub bywa chwilowo poza s.ligi)
    let pole = kand.filter((id) => id !== s.mojKlub && startCentralny(s, id) === 0);
    if (start === 99) { // klub bez prawa startu w tym sezonie (np. beniaminek 2. ligi — pkt 2.2: uprawnieni uczestnicy lig z poprzedniego sezonu)
      p.faza = "odpadl"; p.fazaGry = "glowny"; p.rundaAI = 0; p.pole = pole; p.nazwaRundy = NAZWY_GLOWNY[0];
      p.harmonogram = harmonogramWgDat(s, true, 0, NAZWY_GLOWNY.length, 0) ?? harmonogramRund(NAZWY_GLOWNY.length, kolejek);
      wiadomosc(s, `📋 STS Puchar Polski ${s.sezon}/${(s.sezon + 1) % 100}: Wasz klub nie ma prawa startu w tej edycji — na szczeblu centralnym grają drużyny Ekstraklasy, 1. i 2. ligi z POPRZEDNIEGO sezonu oraz 16 zdobywców PP ZPN. Drabinkę śledzisz w zakładce Puchary.`);
      return p;
    }
    for (let r = 0; r < start; r++) {
      if (r > 0) pole = [...pole, ...kand.filter((id) => id !== s.mojKlub && startCentralny(s, id) === r)];
      const { zw, pary } = rozegrajRunde(s, pole, true, false, r);
      p.historia!.push({ nazwa: NAZWY_GLOWNY[r], faza: "glowny", pary }); pole = zw;
    }
    p.pole = tasuj([...pole, ...kand.filter((id) => id !== s.mojKlub && start > 0 && startCentralny(s, id) === start)]);
    const zima: Record<number, string> = {};
    p.harmonogram = harmonogramWgDat(s, true, start, NAZWY_GLOWNY.length - start, 0, zima) ?? harmonogramRund(NAZWY_GLOWNY.length - start, kolejek); // terminarz PZPN
    if (Object.keys(zima).length) (p as PucharZima).zimaPP = zima; // runda w przerwie zimowej ligi gracza — w swoją środę (dzien.ts)
    return p;
  }
  // ——— Puchar Polski na szczeblu ZPN (regulamin związku: engine/ppZpn.ts) ———
  const r = regPP(s);
  const pozaLiga = r.nz ? druzynyPozaLiga(s) : (druzynyPozaLiga(s, 0), []);
  const mojOkreg = okregPP(s, s.mojKlub);
  p.okreg = r.etapI === "podokreg" ? mojOkreg : undefined;
  const wszyscy = [...pozaLiga, ...s.ligi.filter((l) => l.poziom > POZIOM_ZAWODOWY).flatMap((l) => l.kluby)].filter((id) => id !== s.mojKlub && wRegionie(s, id) && gra(s, id));
  const moiLudzie = r.etapI === "podokreg" ? wszyscy.filter((id) => okregPP(s, id) === mojOkreg) : wszyscy;
  const kwota = kwotaOkregu(r, mojOkreg);
  const plan = planEtapuI(s, [...moiLudzie, s.mojKlub], kwota);
  const mojaRunda = plan.findIndex((x) => x.wchodza.includes(s.mojKlub));
  const startI = mojaRunda < 0 ? plan.length : mojaRunda;
  p.planI = plan; p.startI = startI;
  // rundy etapu I rozegrane przed wejściem mojego klubu
  let pole: string[] = [];
  for (let i = 0; i < startI; i++) {
    pole = [...pole, ...plan[i].wchodza.filter((id) => id !== s.mojKlub)];
    const { zw, pary } = rozegrajRunde(s, pole, r.dogI, false, undefined, i);
    p.historia!.push({ nazwa: `${plan[i].nazwa} — ${r.nazwaEtapuI}${p.okreg ? `, ${p.okreg}` : ""}`, faza: "regionalny", pary }); pole = zw;
  }
  p.pole = pole;
  s.puchar = p; // nazwy rund zależą od planu
  if (dobrowolny(s, s.mojKlub)) wiadomosc(s, `📝 ${klasaPP(s, s.mojKlub) === "NZ" ? "" : `Klasa ${klasaPP(s, s.mojKlub)}: `}udział w rozgrywkach ${pucharRegion(s).gen} jest dobrowolny — zarząd zgłosił drużynę. Zgłoszenie można wycofać w zakładce Puchary przed pierwszym meczem.`);
  if (startI >= plan.length) przejdzDoEtapuII(s, p);
  const nazwy = nazwyRegion(s, p);
  p.nazwaRundy = nazwy[0];
  p.harmonogram = harmonogramWgDat(s, false, 0, nazwy.length, ileWstepnych(s, p)) ?? harmonogramRund(nazwy.length, kolejek); // kalendarz ZPN (środy)
  return p;
}
/** Rundy rozłożone na sezon (co ~2–3 kolejki; przy długiej drabince także w środku tygodnia). */
function harmonogramRund(ile: number, kolejek: number): number[] {
  const krok = Math.max(1, Math.floor((kolejek - 2) / Math.max(1, ile)));
  if (2 + (ile - 1) * krok <= kolejek - 1) return Array.from({ length: ile }, (_, i) => 2 + i * krok);
  // SIL-013: krótka liga, długa drabinka — każda runda w innej kolejce (wcześniej kilka rund trafiało na tę samą kolejkę
  // i ostatnie nigdy się nie odbywały); start wcześniej, jeśli trzeba.
  const start = Math.max(0, Math.min(2, kolejek - ile));
  return Array.from({ length: ile }, (_, i) => Math.min(kolejek - 1, start + i));
}
/** Rozegranie całej rundy (pary losowane, gospodarz — niższa klasa); nieparzysta liczba — wolny los. */
function rozegrajRunde(s: StanGry, pole: string[], dogrywka: boolean, neutralny: boolean, rundaSts?: number, rundaZpn?: number): { zw: string[]; pary: { dom: string; gosc: string; wynik: string }[] } {
  const los = rundaSts != null ? losowanieSilnika(s, "glowny", rundaSts, pole) : rundaZpn != null ? losowanieSilnika(s, "regionalny", rundaZpn, pole) : undefined; // losowanie.ts (koszyki wg regulaminu)
  const lista = los ? kolejnoscZLosowania(los, pole) : rundaSts != null ? ulozPary(s, rundaSts, tasuj([...pole])) : tasuj([...pole]); // STS PP: schemat rundy wstępnej, koszyki I rundy
  const pary: { dom: string; gosc: string; wynik: string }[] = []; const zw: string[] = [];
  for (let i = 0; i + 1 < lista.length; i += 2) { const [d, g] = gospodarzPary(s, los, lista[i], lista[i + 1]); const x = rozegrajPare(s, d, g, dogrywka, neutralny); pary.push({ dom: d, gosc: g, wynik: x.tekst }); zw.push(x.winner); }
  if (lista.length % 2 === 1) zw.push(lista[lista.length - 1]);
  return { zw, pary };
}
/** Koniec etapu I: do etapu wojewódzkiego wchodzą drużyny z mojego (pod)okręgu, zwycięzcy pozostałych podokręgów (kwoty z regulaminu),
 *  klasy grające od etapu II (OZPN: III, IV, okręgowa) i obrońca trofeum (MZPN, K-PZPN — od 1/8). */
function przejdzDoEtapuII(s: StanGry, p: Puchar & { okreg?: string; etap2?: boolean }) {
  if (p.etap2) return; p.etap2 = true;
  const r = regPP(s);
  const grali = new Set((p.historia ?? []).flatMap((h) => h.pary.flatMap((x) => [x.dom, x.gosc])));
  let pole = [...(p.pole ?? [])];
  const inni: string[] = [];
  if (r.etapI === "podokreg") {
    const kandydaci = s.ligi.filter((l) => l.poziom > POZIOM_ZAWODOWY).flatMap((l) => l.kluby).filter((id) => id !== s.mojKlub && wRegionie(s, id) && gra(s, id) && !grali.has(id) && !pole.includes(id) && !(r.wejscieII ?? []).includes(klasaPP(s, id) ?? "B"));
    const okregi = new Map<string, string[]>();
    for (const id of kandydaci) { const o = okregPP(s, id); if (!o || o === p.okreg) continue; okregi.set(o, [...(okregi.get(o) ?? []), id]); }
    let zGen: string[] = []; try { zGen = awansZInnychOkregow(s, p.okreg); } catch { zGen = []; } // zwycięzcy podokręgów wg generatora pucharów
    if (zGen.length) inni.push(...zGen.filter((id) => id !== s.mojKlub && !pole.includes(id)));
    else for (const [o, ids] of okregi) {
      const q = Math.min(ids.length, kwotaOkregu(r, o));
      const wybrani = [...ids].sort((a, b) => (silaKlubu(s, b) + Math.random() * 12) - (silaKlubu(s, a) + Math.random() * 12)).slice(0, q); // wyłonieni w etapie I swoich podokręgów
      inni.push(...wybrani);
    }
  }
  const odII = (r.wejscieII?.length ? s.ligi.filter((l) => l.poziom > POZIOM_ZAWODOWY).flatMap((l) => l.kluby).filter((id) => id !== s.mojKlub && wRegionie(s, id) && gra(s, id) && r.wejscieII!.includes(klasaPP(s, id) ?? "B")) : []);
  const ob = (s as unknown as { _ppObronca?: string })._ppObronca;
  const obronca = r.obronca === "1/8" && ob && ob !== s.mojKlub && s.kluby[ob] && wRegionie(s, ob) && !pole.includes(ob) && !inni.includes(ob) ? [ob] : [];
  pole = tasuj([...new Set([...pole, ...inni, ...odII, ...obronca])]);
  const rozm = 2 ** r.rundyII.length;
  if (pole.length + 1 > rozm) pole = pole.sort((a, b) => silaKlubu(s, b) - silaKlubu(s, a)).slice(0, rozm - 1);
  p.pole = pole;
  if (inni.length) wiadomosc(s, `🗺 ${pucharRegion(s).nom}: zakończył się etap I (${r.nazwaEtapuI}). Do etapu wojewódzkiego awansowały m.in.: ${inni.slice(0, 8).map((id) => s.kluby[id]?.nazwa).join(", ")}${inni.length > 8 ? "…" : ""}.`);
}
/** Przed rundą `runda` (indeks w drabince gracza): w etapie I dochodzą klasy z planu, na początku etapu II — przejście. */
function przygotujRunde(s: StanGry, p: Puchar & { planI?: PlanI; startI?: number }, runda: number) {
  if (p.faza === "glowny" || p.fazaGry === "glowny" || !p.planI) return;
  const w = ileWstepnych(s, p);
  if (runda >= w) { przejdzDoEtapuII(s, p); return; }
  const idx = (p.startI ?? 0) + runda;
  const grali = new Set((p.historia ?? []).flatMap((h) => h.pary.flatMap((x) => [x.dom, x.gosc])));
  const dochodza = (p.planI[idx]?.wchodza ?? []).filter((id) => id !== s.mojKlub && !(p.pole ?? []).includes(id) && !grali.has(id) && s.kluby[id]);
  if (dochodza.length) p.pole = [...(p.pole ?? []), ...dochodza];
}

/** Szybkie rozegranie pary pucharowej (bez symulacji minuta-po-minucie): 90 min wg siły składów (+ renoma),
 *  przy remisie dogrywka (gdy regulamin rundy ją przewiduje) i seria rzutów karnych — z pełnym zapisem wyniku. */
/** Premie PZPN w STS Pucharze Polski dla klubów AI — te same stawki, co dla klubu gracza (odpadnięcie w rundzie, finał,
 *  zdobycie). Audyt 9.12 pkt 1: wcześniej pieniądze z pucharu dostawał tylko gracz. */
function premiaPucharuAI(s: StanGry, runda: number, final: boolean, winner: string, loser: string) {
  const plac = (id: string, kw: number) => { const k = s.kluby[id]; if (!k || id === s.mojKlub || kw <= 0) return; k.kasa += kw; ksieguj(s, id, kw, "nagrody"); };
  plac(loser, final ? PREMIE_PP_CENTRALNY.finalista : premiaOdpadniecieCentralny(runda));
  if (final) plac(winner, PREMIE_PP_CENTRALNY.zdobywca);
}
function rozegrajPare(s: StanGry, aId: string, bId: string, dogrywka = true, neutralny = false): { winner: string; tekst: string } {
  // (kolejność gospodarz/gość ustala gospodarzNizszy — drużyna z niższej klasy gra u siebie)
  const sila = (id: string) => (s.kluby[id] ? silaKlubu(s, id) : 40) + (s.kluby[id]?.renoma ?? 0.3) * 6;
  const r = rozstrzygnij(sila(aId), sila(bId), { dogrywka, neutralny });
  return { winner: r.zwyciezca === "dom" ? aId : bId, tekst: r.tekst };
}

/** Regulamin PP (PZPN/ZPN): gospodarzem jest drużyna z niższej klasy rozgrywkowej; przy równych — kolejność z losowania. */
/** [rozgrywki] Gospodarz pary z losowania silnika (losowanie.ts losujPary): losowanie ustawia już kolejność wg regulaminu — runda
 *  wstępna STS PP wg stałego schematu pkt 4.2 (pierwszy w parze gospodarzem, także gdy to drużyna 1. ligi: 2026/27 m.in.
 *  Pogoń Siedlce – GKS Jastrzębie, Warta Poznań – Resovia), I runda — zdobywca PP ZPN, dalej niższa klasa / pierwszy wylosowany.
 *  Wcześniej rundy rozgrywane bez gracza przestawiały pary schematu na „niższa klasa u siebie”. Bez losowania — gospodarzNizszy. */
function gospodarzPary(s: StanGry, los: LosowanieRundy | undefined, a: string, b: string): [string, string] {
  const x = los?.pary.find(([d, g]) => (d === a && g === b) || (d === b && g === a));
  return x ? [x[0], x[1]] : gospodarzNizszy(s, a, b);
}
function gospodarzNizszy(s: StanGry, a: string, b: string): [string, string] { const pa = s.kluby[a]?.pozaLiga ? 99 : s.kluby[a]?.poziom ?? 0, pb = s.kluby[b]?.pozaLiga ? 99 : s.kluby[b]?.poziom ?? 0; return pb > pa ? [b, a] : [a, b]; }

/** Losowanie całej rundy w silniku (generatorPucharow/losowanie.ts): schemat rundy wstępnej, koszyki I rundy STS PP,
 *  od 1/16 i w PP ZPN jeden koszyk; zapisane w p.losowanie — z niego para gracza i wszystkie pozostałe mecze rundy. */
function losowanieSilnika(s: StanGry, faza: string, runda: number, pole: string[], z?: string): LosowanieRundy | undefined {
  if (!zGeneratora(s) || (faza !== "glowny" && faza !== "regionalny")) return undefined;
  const gl = faza === "glowny";
  return losujRundeSilnika(s, faza, runda, pole, { schemat: gl && runda === 0 ? schematWstepnej(s) : undefined, koszykI: gl && runda === 1 ? (id) => zdobywcaZpnWStsPP(s, id) : undefined, final: gl && runda === NAZWY_GLOWNY.length - 1, z });
}
/** Losowanie na żywo (UI): losuje teraz rundę, w której gra klub gracza (zapis jak w dniu meczu). */
export function losowanieNaZywo(s: StanGry): { los: LosowanieRundy; nazwa: string } | null {
  const p = s.puchar; if (!p || !moznaPuchar(s) || !zGeneratora(s)) return null;
  losowanieMojegoMeczu(s, p);
  const los = losowanieRundy(s, p.faza, p.runda); if (!los) return null;
  const nazwy = p.faza === "regionalny" ? nazwyRegion(s) : NAZWY_GLOWNY;
  return { los, nazwa: nazwy[Math.min(p.runda, nazwy.length - 1)] };
}

/** Losuje rywala pucharowego z właściwej puli (regionalny = amatorzy regionu; główny = zawodowcy, coraz mocniejsi). */
function losujRywala(s: StanGry, faza: "regionalny" | "glowny", runda: number): string {
  const moj = s.mojKlub;
  const mojPoziom = s.kluby[moj].poziom;
  // Rywal pochodzi z pola uczestników wciąż w grze (pełne losowanie par), jeśli jest dostępne.
  let poleAkt = (s.puchar?.pole ?? []).filter((id) => id !== moj && (faza === "regionalny" || zGeneratora(s) || !jestRezerwa(s, id))); // STS PP 2026/27: rezerwy dopuszczone (pkt 3)
  if (faza === "glowny" && s.puchar) { // I runda: dochodzą Ekstraklasa i 1. liga (1–14); 1/16: kluby z pucharów UEFA (uchwała VI/79)
    const grali = new Set((s.puchar.historia ?? []).flatMap((h) => h.pary.flatMap((x) => [x.dom, x.gosc])));
    const doch = kandydaciCentralni(s).filter((id) => id !== moj && startCentralny(s, id) === runda && !poleAkt.includes(id) && !grali.has(id));
    if (doch.length) { s.puchar.pole = [...poleAkt, ...doch]; poleAkt = s.puchar.pole; }
  }
  if (faza === "regionalny" && s.puchar) { przygotujRunde(s, s.puchar, runda); poleAkt = (s.puchar.pole ?? []).filter((id) => id !== moj); }
  if (poleAkt.length && faza === "glowny") { // STS PP: losowanie wg regulaminu (pkt 4.2, 11.2–11.3) — bez „dobierania” rywali
    if (runda === 0) { const pw = paraWstepna(s, moj); const r = pw ? (pw[0] === moj ? pw[1] : pw[0]) : undefined; if (r && poleAkt.includes(r)) return r; }
    if (runda === 1 && zdobywcaZpnWStsPP(s, moj)) { const k2 = poleAkt.filter((id) => !zdobywcaZpnWStsPP(s, id)); if (k2.length) return wybierz(k2); }
    return wybierz(poleAkt);
  }
  if (poleAkt.length) {
    const mojaR = s.kluby[moj].renoma;
    return wybierzWazone(poleAkt, (id) => {
      const r = s.kluby[id].renoma;
      if (faza === "glowny" && runda >= 3) return 1 + r * 2;
      return 1 / (1 + Math.abs(r - mojaR) * 4);
    });
  }
  let pula: string[];
  if (faza === "regionalny") {
    // amatorzy z tej samej drabiny (poziom ≥ 4), nie mój klub, bez zespołów rezerw (PZPN — rezerwy nie grają w pucharze)
    pula = s.ligi.filter((l) => l.poziom > POZIOM_ZAWODOWY).flatMap((l) => l.kluby).filter((id) => id !== moj && wRegionie(s, id));
  } else {
    // zawodowcy (pula awaryjna, gdy pole uczestników jest puste). SIL-047: usunięty martwy filtr „maxPoziom” (zawsze ≥ 1) —
    // w realnym STS PP w późnych rundach grają też kluby I i II ligi; o sile rywala decydują wagi losowania powyżej.
    pula = s.ligi.filter((l) => l.poziom <= POZIOM_ZAWODOWY).flatMap((l) => l.kluby).filter((id) => id !== moj && !jestRezerwa(s, id));
  }
  if (!pula.length) pula = Object.keys(s.kluby).filter((id) => id !== moj);
  // W regionalnym i wczesnych rundach dobieraj rywali zbliżonych siłą (mniej pogromów);
  // w głównym w późnych rundach preferuj mocniejszych (jak w realu — na końcu Ekstraklasa).
  const mojaRenoma = s.kluby[moj].renoma;
  return wybierzWazone(pula, (id) => {
    const r = s.kluby[id].renoma;
    if (faza === "glowny" && runda >= 3) return 1 + r * 2; // finałowe fazy: mocniejsi
    return 1 / (1 + Math.abs(r - mojaRenoma) * 4); // bliżej siłą
  });
}

export interface WynikPucharu {
  rozegrano: boolean;
  wynik?: Wynik;
  awans?: boolean;
  nazwa?: string;
}

/** Jeśli na tę kolejkę przypada runda pucharu, rozgrywa mecz gracza. Zwraca info do pokazania. */
export function moznaPuchar(s: StanGry): boolean {
  const p = s.puchar;
  return !!p && (p.faza === "regionalny" || p.faza === "glowny") && p.harmonogram.includes(s.kolejka) && (p as PucharZima).zimaGrano !== s.sezon * 100 + s.kolejka;
}
/** [rozgrywki] Runda STS PP klubu gracza w przerwie zimowej jego ligi: runda → data (RRRR-MM-DD; środa terminu PZPN) i znacznik
 *  rozegrania (sezon·100 + kolejka) — kolejka pierwszej wiosny nie pokazuje już tej rundy (generatorPucharow/silnik.ts harmonogramWgDat). */
export type PucharZima = Puchar & { zimaPP?: Record<number, string>; zimaGrano?: number };
/** Data rundy pucharu klubu gracza w przerwie zimowej (gdy runda bieżąca ma taki termin), inaczej undefined. */
export function terminZimowyPucharu(s: StanGry): string | undefined {
  const p = s.puchar as PucharZima | undefined;
  return p && p.faza === "glowny" && s.okres?.rodzaj === "zima" ? p.zimaPP?.[p.runda] : undefined;
}

export function rundaPucharu(s: StanGry): WynikPucharu {
  const p = s.puchar;
  if (!p || (p.faza !== "regionalny" && p.faza !== "glowny")) return { rozegrano: false };

  const nazwyFazy = p.faza === "regionalny" ? nazwyRegion(s) : NAZWY_GLOWNY;
  // etap wojewódzki ZPN: nazwa rundy z liczby drużyn w polu (jak w ścieżce AI), nie z indeksu — „Półfinał” dopiero przy 3–4 drużynach
  let nazwa = p.faza === "regionalny" && (p.pole?.length ?? 0) > 2 && p.runda >= ileWstepnych(s, p) ? nazwaRundyPucharu(nazwyFazy, ileWstepnych(s, p), p.runda, p.pole!.length) : nazwyFazy[Math.min(p.runda, nazwyFazy.length - 1)];
  const { rywal: rywalId, uSiebie } = losowanieMojegoMeczu(s, p);
  const fin = finalGracza(s, p); // łatka 1.6.5: finał także wtedy, gdy wolne losy skróciły drabinkę etapu wojewódzkiego
  if (fin) nazwa = nazwyFazy[nazwyFazy.length - 1];
  const rDog = fin ? nazwyFazy.length - 1 : p.runda; // dogrywka wg regulaminu ZPN liczona dla finału
  p.najblizszy = undefined;
  p.przeciwnik = rywalId;
  const finalGlowny = p.faza === "glowny" && p.runda === NAZWY_GLOWNY.length - 1;
  // mecz obejrzany na żywo (z dogrywką / karnymi) — rozliczamy dokładnie to, co widziałeś
  const live = s.meczLivePuchar; s.meczLivePuchar = undefined;
  const liveOk = !!live?.koniec && live.dom.klubId === (uSiebie ? s.mojKlub : rywalId) && live.gosc.klubId === (uSiebie ? rywalId : s.mojKlub);
  if (finalGlowny) wiadomosc(s, `🏟 Finał STS Pucharu Polski na PGE Narodowym w Warszawie — przeciwnik: ${s.kluby[rywalId].nazwa}!`);
  // Pauzy pucharowe (kartki z Pucharu Polski odbywa się w pucharze): pauzujący nie wchodzą do składu
  (s as unknown as { _pauzaPP?: Record<string, number> })._pauzaPP = undefined;
  const pk = kartkiPP(p);
  const pauzuja = Object.entries(pk.pauza).filter(([, n]) => n > 0).map(([id]) => id);
  if (s.taktyka.auto && !liveOk && hakiAsystenta.mecz) { // generatorTaktyki: AUTO ustawia całą drużynę na mecz pucharowy (pauzujący w PP poza składem)
    const kop = { ...s.niedostepni }; for (const id of pauzuja) s.niedostepni[id] = "pauza za kartki w Pucharze Polski";
    const odp = hakiAsystenta.mecz(s, { rywalId, uSiebie, rodzaj: "puchar" }); s.niedostepni = kop;
    if (odp?.length) wiadomosc(s, `🧑‍🏫 ${nazwa} — odprawa asystenta:\n${odp.join("\n")}`);
  }
  let skladMoj = s.taktyka.sklad;
  if (pauzuja.some((id) => skladMoj.includes(id))) {
    const kop = { ...s.niedostepni }; for (const id of pauzuja) s.niedostepni[id] = "pauza za kartki w Pucharze Polski";
    skladMoj = autoSklad(s, s.mojKlub, s.taktyka.formacja, undefined, "puchar"); s.niedostepni = kop;
    wiadomosc(s, `🟨 Puchar: pauzę za kartki odbywa ${pauzuja.map((id) => s.zawodnicy[id]?.nazwisko).filter(Boolean).join(", ")} — asystent uzupełnił skład.`);
  }
  const moj = { klubId: s.mojKlub, sklad: skladMoj, formacja: s.taktyka.formacja, nastawienie: s.taktyka.nastawienie };
  // audyt r7: rywal gra swoją formacją i nastawieniem jak w lidze (sezon.ts formacjaAI / nastawienieAI — bez importu sezonu, cykl),
  // a nie zawsze 4-4-2 „zrównoważone” (podgląd meczu pokazywał inną formację niż ta, którą rywal grał)
  const fRyw = formacjaKlubuAI(s, rywalId, s.mojKlub); // N33 + punkt 43: formacja jak w lidze (tożsamość trenera, pod rywala)
  const ryw = { klubId: rywalId, sklad: autoSklad(s, rywalId, fRyw, undefined, "puchar"), formacja: fRyw, nastawienie: nastawienieKlubuAI(s, rywalId, s.mojKlub) };
  // #155 Rotacja bramkarzy w pucharze: kluby Ekstraklasy i I ligi we wczesnych rundach często dają szansę drugiemu bramkarzowi
  if (p.faza === "glowny" && p.runda <= 2 && (s.kluby[rywalId]?.poziom ?? 9) <= 2 && szansa(0.55)) {
    const bramkarze = s.kluby[rywalId].zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && z.poz === "BR" && z.kontuzja === 0 && z.zawieszenie === 0).sort((a, b) => b.umiej - a.umiej);
    const i1 = ryw.sklad.indexOf(bramkarze[0]?.id ?? "");
    if (bramkarze[1] && i1 >= 0) { ryw.sklad = [...ryw.sklad]; ryw.sklad[i1] = bramkarze[1].id; wiadomosc(s, `🧤 ${s.kluby[rywalId].nazwa} rotuje w pucharze: w bramce zagra ${imieINazwisko(bramkarze[1])}, numer dwa — pucharowa szansa dla rezerwowego bramkarza.`); }
  }
  // Regulamin PZPN: żółte kartki w Pucharze Polski nie sumują się z ligowymi (osobna ewidencja rozgrywek pucharowych).
  const kartkiPrzed = new Map<string, [number, number]>();
  for (const id of [...(s.kluby[moj.klubId]?.zawodnicy ?? []), ...(s.kluby[ryw.klubId]?.zawodnicy ?? [])]) { const z0 = s.zawodnicy[id]; if (z0) kartkiPrzed.set(id, [z0.kartki, z0.zawieszenie]); }
  let w = liveOk ? meczZeScenariusza(s, live!) : zagrajMecz(s, uSiebie ? moj : ryw, uSiebie ? ryw : moj, true, { ...(finalGlowny ? { domAtut: 1 } : {}), puchar: p.faza === "glowny" ? "polski" : "woj", rozgrywki: p.faza === "glowny" ? `STS Puchar Polski — ${nazwa}` : `Puchar Polski (ZPN) — ${nazwa}` }); // SIL-049: etap ZPN — obsada wojewódzka
  // Kartki w pucharze: osobna ewidencja; kara za czerwoną odbywana w rozgrywkach, w których ją nałożono (Regulamin Dyscyplinarny PZPN)
  { for (const [id, [k0, zw0]] of kartkiPrzed) { const z0 = s.zawodnicy[id]; if (!z0) continue; z0.kartki = k0; z0.zawieszenie = zw0; }
    for (const id of pauzuja) pk.pauza[id] = Math.max(0, (pk.pauza[id] ?? 0) - 1); if (pk.pauzaCz) for (const id of pauzuja) if (pk.pauzaCz[id] != null) pk.pauzaCz[id] = Math.min(pk.pauzaCz[id], pk.pauza[id]); // najpierw odbywa się pauza za kartki
    const mojeId = new Set(s.kluby[s.mojKlub].zawodnicy);
    const wm = zpnSciezki(s.sciezka).kod === "WM" && p.faza === "regionalny";
    for (const e of w.zdarzenia ?? []) {
      if (!e.zawodnikId || !mojeId.has(e.zawodnikId)) continue;
      if (e.typ === "czerwona") { pk.pauza[e.zawodnikId] = (pk.pauza[e.zawodnikId] ?? 0) + 1; (pk.pauzaCz ??= {})[e.zawodnikId] = (pk.pauzaCz[e.zawodnikId] ?? 0) + 1; continue; } // 2.1.21 (P25): pauza za czerwoną przechodzi do nowej edycji
      if (e.typ !== "zolta") continue;
      const n = (pk.zolte[e.zawodnikId] = (pk.zolte[e.zawodnikId] ?? 0) + 1);
      const kara = n === 2 ? 1 : n === 4 ? (wm ? 1 : 2) : n >= 6 && n % 2 === 0 ? 2 : 0; // 2. ŻK — 1 mecz, 4. — 2 (WMZPN: 1), każda kolejna parzysta — 2
      if (kara) { pk.pauza[e.zawodnikId] = (pk.pauza[e.zawodnikId] ?? 0) + kara; const z0 = s.zawodnicy[e.zawodnikId]; wiadomosc(s, `🟨 ${z0?.imie} ${z0?.nazwisko}: ${n}. żółta kartka w Pucharze Polski — pauza w ${kara === 1 ? "najbliższym meczu" : `${kara} najbliższych meczach`} pucharowych.`); }
    }
    // zerowanie żółtych kartek po ćwierćfinale (PZPN, WMZPN, MZPN, OZPN)
    if (/Ćwierćfinał/.test(nazwa) && (p.faza === "glowny" || ["WM", "MZPN", "OPO"].includes(zpnSciezki(s.sciezka).kod))) pk.zolte = {};
  }
  // Puchar nie ma remisów — najpierw dogrywka, jeśli dalej remis to rzuty karne (lepszy lekko faworytem).
  let karne = false, dogrywka = false, karneTxt = "";
  if (liveOk) {
    dogrywka = live!.polowa >= 3;
    if (live!.karne?.zwyciezca) {
      karne = true; const [a, b] = [live!.karne.d.filter(Boolean).length, live!.karne.g.filter(Boolean).length];
      const myDom = uSiebie; karneTxt = ` (k. ${myDom ? a : b}:${myDom ? b : a})`;
      const wygr = (live!.karne.zwyciezca === "dom") === uSiebie;
      // w tabeli wyników serii karnych zapisujemy rozstrzygnięcie +1 dla zwycięzcy (jak dotąd)
      if (uSiebie) w = { ...w, gd: w.gd + (wygr ? 1 : 0), gg: w.gg + (wygr ? 0 : 1) }; else w = { ...w, gg: w.gg + (wygr ? 1 : 0), gd: w.gd + (wygr ? 0 : 1) };
      w = { ...w, karne: [a, b] }; // seria karnych (raport dnia kariery zawodnika pokazuje wynik z boiska + karne)
    }
  }
  else if (w.gd === w.gg) {
    // Regulaminy: w fazie centralnej dogrywka zawsze; w ZPN — zależnie od związku i rundy (inaczej od razu karne).
    const mozeDogrywka = p.faza === "glowny" || dogrywkaWRundzie(s, rDog);
    const sD = silaKlubu(s, w.dom), sG = silaKlubu(s, w.gosc);
    if (mozeDogrywka) { // dogrywka 2×15 (IFAB) — gole liczone jak w meczu, z mniejszą intensywnością
      dogrywka = true; const [lD, lG] = lambdy(sD, sG, !finalGlowny);
      if (s.kluby[s.mojKlub].poziom <= 4 || p.faza === "glowny") wiadomosc(s, "⏱ Dogrywka — zgodnie z przepisami gry obie drużyny mogą przeprowadzić dodatkową (szóstą) zmianę.");
      const pois = (l: number) => { const L = Math.exp(-l); let k = 0, q = 1; do { k++; q *= Math.random(); } while (q > L); return k - 1; };
      w = { ...w, gd: w.gd + pois(lD / 3 * 0.9), gg: w.gg + pois(lG / 3 * 0.9) };
    }
    if (w.gd === w.gg) { // seria rzutów karnych: 5 + nagła śmierć
      const lk = losowanieKarnych(s, w.dom, w.gosc, "sym"); if (s.kluby[s.mojKlub]) wiadomosc(s, lk.teksty.join(" ")); // 2.1.21 (P23): procedura Przepisu 10.2 także w meczu symulowanym
      const ser = zLosem({ ziarno: ziarnoZ(`karne|${w.dom}|${w.gosc}|${s.sezon}|${s.kolejka}`) }, () => seriaKarnych(sD, sG, lk.pierwszy)); karne = true; // P5: deterministycznie z meczu
      const a = ser.d.filter(Boolean).length, b = ser.g.filter(Boolean).length; karneTxt = ` (k. ${uSiebie ? a : b}:${uSiebie ? b : a})`;
      if (ser.zwyciezca === "dom") w = { ...w, gd: w.gd + 1 }; else w = { ...w, gg: w.gg + 1 };
      w = { ...w, karne: [a, b] };
    }
  }
  p.ostatniMecz = w;
  { // statystyki pucharowe zawodników klubu gracza (zakładka Puchary — generatorPucharow)
    const st = ((p as Puchar & { statystyki?: Record<string, { m: number; g: number; z: number; c: number }> }).statystyki ??= {});
    const mojeId = new Set(s.kluby[s.mojKlub].zawodnicy);
    for (const id of moj.sklad) if (mojeId.has(id)) (st[id] ??= { m: 0, g: 0, z: 0, c: 0 }).m++;
    for (const e of w.zdarzenia ?? []) if (e.zawodnikId && mojeId.has(e.zawodnikId)) {
      const x = (st[e.zawodnikId] ??= { m: 0, g: 0, z: 0, c: 0 });
      if (e.typ === "gol") x.g++; else if (e.typ === "zolta") x.z++; else if (e.typ === "czerwona") x.c++; else if (e.typ === "zmiana") x.m++;
    }
  }
  // #80 Zmęczenie po meczu pucharowym w środku tygodnia — mniej czasu na regenerację przed ligą (dogrywka męczy mocniej)
  { const zm = dogrywka ? 12 : 7; let ile = 0; for (const id of moj.sklad) { const z0 = s.zawodnicy[id]; if (z0) { z0.kondycja = Math.max(45, z0.kondycja - zm); ile++; } }
    if (ile && s.kluby[s.mojKlub].poziom <= 6) wiadomosc(s, `🔋 Mecz pucharowy w tygodniu${dogrywka ? " z dogrywką" : ""} kosztował siły — wyjściowa jedenastka straciła ok. ${zm} pkt kondycji przed kolejką ligową. Rozważ rotację.`); }
  // Frekwencja pucharowa: gdy gościsz u siebie (zwłaszcza wyżej notowany rywal), przychodzi więcej kibiców.
  if (uSiebie) {
    const kd = s.kluby[s.mojKlub];
    const rw = s.kluby[rywalId];
    const wielki = rw.poziom < kd.poziom; // gość z wyższej ligi — święto dla miasta
    // derby w pucharze (to samo miasto albo bliski sąsiad) — trybuny pełniejsze niż w lidze
    const derbyP = !wielki && (rw.miasto === kd.miasto || odlegloscDrogowa(kd.miasto, rw.miasto, kd.woj, rw.woj) <= 25);
    let widzowie = wielki ? Math.round(kd.pojemnosc * (0.94 + Math.random() * 0.06))
      : derbyP ? Math.min(kd.pojemnosc, Math.round(frekwencja(s, s.mojKlub, rywalId, 0.15) * 1.3)) : frekwencja(s, s.mojKlub, rywalId, 0.15);
    // SIL-051: kary stadionowe obowiązują także w meczu pucharowym (licznik meczów z karą zmniejsza mecz ligowy)
    if ((s.zakazTrybun ?? 0) > 0 || kd.sankcje?.stadionZamkniety) { widzowie = 0; wiadomosc(s, "🚷 Mecz pucharowy bez publiczności — obowiązuje kara zamknięcia stadionu/trybun."); }
    else if (kd.sankcje?.trybunaZamknieta) widzowie = Math.round(widzowie * 0.65);
    if (derbyP && widzowie > 0) wiadomosc(s, `🔥 Pucharowe derby ${zKlubem(rw.nazwa)} — ${widzowie.toLocaleString("pl")} widzów, cała okolica na stadionie.`);
    const bilet = BILET[kd.poziom - 1] * (wielki ? 1.5 : 1); // podwyższone ceny na wielki mecz
    kd.kasa += Math.round(widzowie * bilet);
    if (wielki && widzowie > 0) {
      wiadomosc(s, `🏟 Puchar: ${rw.nazwa} (${rw.poziom === 1 ? "Ekstraklasa" : `${rw.poziom}. poziom`}) w gościach — KOMPLET! ${widzowie.toLocaleString("pl")} widzów, bilety wyprzedane w kilka godzin, wpływy ${zl(Math.round(widzowie * bilet))}. Sektor gości wypełniony po brzegi.`);
      const final = finalGracza(s, p);
      for (const p of planOpraw(s, kd, rw, { derby: null, zgoda: zgodaKibicow(s, kd, rw), puchar: true, final, gosci: Math.round(kd.pojemnosc * (wielki ? 0.12 : 0.06)), silaD: Math.max(0.4, kulturaTrybun(s, kd).pirotechnika), silaG: kulturaTrybun(s, rw).pirotechnika }))
        { const kl = p.sektor === "gospodarzy" ? kd : rw; const kara = p.o.pirotechnika ? karaZaOprawe(s, kd, rw, kl, p.min, przerwaPokazu(p.o)) : 0; // łatka 1.10: pirotechnika = kara (rejestr zdarzeń)
          wiadomosc(s, `🎆 ${p.min >= 46 ? "Po przerwie — " : ""}Oprawa kibiców ${dopKlubu(kl.nazwa)}: ${p.o.opis}${kara ? ` Kara za pirotechnikę dla ${dopKlubu(kl.nazwa)}: ${zl(kara)}.` : ""}`); }
      s.zaufanieKibicow = Math.min(100, (s.zaufanieKibicow ?? 60) + 3);
    }
  } else if (p.faza === "glowny") {
    // Kibicowski wyjazd życia na daleki mecz pucharowy (realny rywal w głównym PP): dojazd przez pół Polski, oprawa, koszt.
    const d = odlegloscDrogowa(s.kluby[s.mojKlub].miasto, s.kluby[rywalId].miasto, s.kluby[s.mojKlub].woj, s.kluby[rywalId].woj);
    if (d > 220) {
      s.zaufanieKibicow = Math.min(100, (s.zaufanieKibicow ?? 60) + 3);
      const koszt = Math.round((d * 8) / 100) * 100;
      s.kluby[s.mojKlub].kasa -= koszt;
      wiadomosc(s, `🚌 Kibicowski wyjazd życia ${s.kluby[rywalId].miasto ? doMiejscowosci(s.kluby[rywalId].miasto) : `na mecz ${zKlubem(s.kluby[rywalId].nazwa)}`} (${d} km) na Puchar Polski — gorący doping z sektora gości (zaufanie +3, koszt oprawy/dojazdu ${zl(koszt)}).`);
    }
  }
  { // PK38: oprawy w głównej fazie pucharu z rywalem z tej samej albo wyższej ligi, u siebie i na wyjeździe (wielki mecz u siebie — wyżej; na żywo układa je MeczNaZywo)
    const kd = s.kluby[uSiebie ? s.mojKlub : rywalId], kg = s.kluby[uSiebie ? rywalId : s.mojKlub], rw = s.kluby[rywalId], mk = s.kluby[s.mojKlub];
    if (!liveOk && p.faza === "glowny" && kd && kg && rw.poziom <= mk.poziom && !(uSiebie && rw.poziom < mk.poziom) && !kd.sankcje?.stadionZamkniety && !(uSiebie && (s.zakazTrybun ?? 0) > 0)) for (const o of planOpraw(s, kd, kg, { derby: null, zgoda: zgodaKibicow(s, kd, kg), puchar: true, final: finalGracza(s, p), gosci: Math.round(kd.pojemnosc * 0.06), silaD: kulturaTrybun(s, kd).pirotechnika, silaG: kulturaTrybun(s, kg).pirotechnika })) if ((o.sektor === "gospodarzy") === uSiebie) { const kara = o.o.pirotechnika ? karaZaOprawe(s, kd, kg, mk, o.min, przerwaPokazu(o.o)) : 0;
      wiadomosc(s, `🎆 ${o.min >= 46 ? "Po przerwie — " : ""}Oprawa naszych kibiców w pucharze: ${o.o.opis}${kara ? ` Kara za pirotechnikę: ${zl(kara)}.` : ""}`); } }
  { // ZG3: zgody i kosy na trybunach także w pucharze (ta sama lista co na żywo i w 3D); finał główny — odległości do Warszawy
    const kd = s.kluby[uSiebie ? s.mojKlub : rywalId], kg = s.kluby[uSiebie ? rywalId : s.mojKlub];
    if (!liveOk && kd && kg && !kd.sankcje?.stadionZamkniety && !(uSiebie && (s.zakazTrybun ?? 0) > 0)) { const op = opisWsparcia(kd, kg, wsparcieMeczu(s, kd, kg, finalGlowny ? { miejsce: { miasto: "Warszawa", woj: "mazowieckie" } } : {})); if (op) wiadomosc(s, op); } }
  const moje = uSiebie ? w.gd : w.gg;
  const ich = uSiebie ? w.gg : w.gd;
  const awans = moje > ich;

  let nagroda = 0; // premie wg regulaminów — liczone niżej (odpadnięcie / finał / zdobycie)
  const rywalNazwa = s.kluby[rywalId].nazwa;
  const wynikTekst = karneTxt ? `${moje - (awans ? 1 : 0)}:${ich - (awans ? 0 : 1)}${dogrywka ? " po dogr." : ""}${karneTxt}` : `${moje}:${ich}${dogrywka ? " po dogr." : ""}`;
  if (!p.sciezka) p.sciezka = [];
  p.sciezka.push({ nazwa, przeciwnik: rywalId, wynik: wynikTekst, awans, uSiebie });

  // Pełne losowanie par rundy: mój mecz + pozostałe pary z pola uczestników (rozegrane szybko), zwycięzcy → kolejna runda.
  {
    const losR = losowanieRundy(s, p.faza, p.runda);
    const pozostali = losR ? kolejnoscZLosowania(losR, p.pole ?? [], [rywalId, s.mojKlub]) : p.faza === "glowny" ? ulozPary(s, p.runda, tasuj((p.pole ?? []).filter((id) => id !== rywalId && id !== s.mojKlub))) : tasuj((p.pole ?? []).filter((id) => id !== rywalId && id !== s.mojKlub));
    const pary: { dom: string; gosc: string; wynik: string }[] = [{ dom: uSiebie ? s.mojKlub : rywalId, gosc: uSiebie ? rywalId : s.mojKlub, wynik: wynikTekst }];
    const zwyciezcy: string[] = [awans ? s.mojKlub : rywalId];
    // bez losowania silnika: wolne losy (jak w regulaminach ZPN) tylko w rundzie, po której zostaje 2ⁿ drużyn — nie w każdej rundzie
    const graja = losR ? pozostali.length : pozostali.length - wolneDo2n(pozostali.length + 2);
    for (let i = 0; i + 1 < graja; i += 2) {
      [pozostali[i], pozostali[i + 1]] = gospodarzPary(s, losR, pozostali[i], pozostali[i + 1]);
      const r = rozegrajPare(s, pozostali[i], pozostali[i + 1], p.faza === "glowny" || dogrywkaWRundzie(s, rDog), finalGlowny);
      if (p.faza === "glowny") premiaPucharuAI(s, p.runda, finalGlowny, r.winner, r.winner === pozostali[i] ? pozostali[i + 1] : pozostali[i]); // równowaga gracz–AI: premie PZPN także dla klubów AI
      pary.push({ dom: pozostali[i], gosc: pozostali[i + 1], wynik: r.tekst });
      zwyciezcy.push(r.winner);
    }
    const wolne = pozostali.slice(pary.length * 2 - 2); // drużyny bez pary (wolne losy) — z losowania silnika albo dopełnienie do 2ⁿ niżej
    for (const w of wolne) zwyciezcy.push(w); // wolny los (bye)
    const wolny = wolne[0];
    p.pary = pary;
    (p.historia ??= []).push({ nazwa, faza: p.faza, pary: pary.map((x) => ({ ...x })), ...(wolny ? { wolnyLos: wolny } : {}), ...(wolne.length > 1 ? { wolneLosy: wolne } : {}) });
    p.pole = zwyciezcy; // zwycięzcy par przechodzą do następnej rundy
  }

  if (!awans) {
    if (p.faza === "regionalny") {
      const n = nazwyFazy.length; const pw = premiePucharuWoj(s);
      if (fin) { nagroda = pw.finalista; wiadomosc(s, `🥈 Finalista ${pucharRegion(s).gen} — nagroda ${zl(pw.finalista)} (środki PZPN)${pw.inneFinalista ? ` + ${pw.inneFinalista}` : ""}.`); }
      else if (p.runda === n - 2 && pw.polfinalista) { nagroda = pw.polfinalista; wiadomosc(s, `Półfinalista ${pucharRegion(s).gen} — nagroda ${zl(pw.polfinalista)} (regulamin ZPN).`); }
      else if (finalPodokregu(s, p)) { const pp = premiePodokregu(s); if (pp?.finalista) { nagroda = pp.finalista; wiadomosc(s, `🥈 Finalista — ${pp.nazwa}: nagroda ${zl(pp.finalista)}.`); } trofeumPucharu(s, "podokreg", rywalId, s.mojKlub); }
    } else {
      nagroda = p.runda >= NAZWY_GLOWNY.length - 1 ? PREMIE_PP_CENTRALNY.finalista : premiaOdpadniecieCentralny(p.runda);
    }
    s.kluby[s.mojKlub].kasa += nagroda;
    if (fin) { // SIL-045: przegrany finał — trofeum dla rywala
      p.zdobywcaAI = rywalId;
      if (p.faza === "regionalny") p.zdobywcaRegion = rywalId; else p.zdobywcaGlowny = rywalId;
      trofeumPucharu(s, p.faza === "regionalny" ? "region" : "glowny", rywalId, s.mojKlub);
    }
    p.fazaGry = p.faza as "regionalny" | "glowny"; p.rundaAI = p.runda + 1;
    p.faza = "odpadl";
    wiadomosc(s, `Puchar: odpadliście ${zKlubem(rywalNazwa)} (${wynikTekst}) w rundzie „${nazwa}”.${nagroda > 0 ? ` Nagroda ${p.fazaGry === "glowny" ? "PZPN (regulamin PP)" : "regulaminowa"}: ${zl(nagroda)}.` : ""}`);
    return { rozegrano: true, wynik: w, awans: false, nazwa };
  }

  // awans
  const ostatnia = fin;
  wiadomosc(s, (ostatnia || /^Finał/.test(nazwa)) ? `Puchar: ${wynikTekst} ${zKlubem(rywalNazwa)} — wygrany finał („${nazwa}”)!` : `Puchar: ${wynikTekst} ${zKlubem(rywalNazwa)} — awans z rundy „${nazwa}”!`);
  if (finalPodokregu(s, p)) { const pp = premiePodokregu(s); const t = trofeumPucharu(s, "podokreg", s.mojKlub, rywalId); if (pp?.zwyciezca) s.kluby[s.mojKlub].kasa += pp.zwyciezca; wiadomosc(s, `🏆 ${t?.nazwa ?? "Puchar Polski na szczeblu podokręgu"} — zdobyty!${pp?.zwyciezca ? ` Nagroda ${zl(pp.zwyciezca)}.` : ""} Teraz etap wojewódzki.`); }
  s.zarzad = Math.min(100, s.zarzad + (p.faza === "glowny" ? 4 : 2));

  if (!ostatnia) {
    p.runda++;
    p.nazwaRundy = nazwyFazy[p.runda];
    return { rozegrano: true, wynik: w, awans: true, nazwa };
  }

  // wygrana faza
  if (p.faza === "regionalny") {
    p.zdobywcaRegion = s.mojKlub;
    p.faza = "kwalifikacja";
    s.kwalifikacjaPP = s.sezon + 1;
    const pw = premiePucharuWoj(s);
    s.kluby[s.mojKlub].kasa += pw.zwyciezca;
    s.zarzad = Math.min(100, s.zarzad + 8);
    const tr = trofeumPucharu(s, "region", s.mojKlub, rywalId);
    wiadomosc(s, `🏆 Zdobyliście ${tr?.nazwa ?? pucharRegion(s).nom}! Nagroda ${zl(pw.zwyciezca)} (środki PZPN)${tr?.medal ? ", medale dla zawodników" : ""}. W przyszłym sezonie gracie w STS Pucharze Polski na szczeblu centralnym (od I rundy, zawsze u siebie) — z szansą na kluby Ekstraklasy i I ligi.`);
    s.historia.push({ sezon: s.sezon, liga: pucharRegion(s).nom, miejsce: 1, wynik: "mistrz" });
    return { rozegrano: true, wynik: w, awans: true, nazwa: `Zdobywca ${pucharRegion(s).gen}` };
  } else {
    p.zdobywcaGlowny = s.mojKlub;
    p.faza = "zdobyty";
    wiadomosc(s, `🏆🏆 ZDOBYLIŚCIE PUCHAR POLSKI! Historyczny sukces — zagracie w europejskich pucharach (eliminacje Ligi Europy UEFA)!`);
    s.zarzad = Math.min(100, s.zarzad + 20);
    s.kluby[s.mojKlub].kasa += PREMIE_PP_CENTRALNY.zdobywca; // 5 000 000 zł netto (regulamin PP, pkt 14.3 h)
    trofeumPucharu(s, "glowny", s.mojKlub, rywalId);
    s.kluby[s.mojKlub].renoma = Math.min(1, s.kluby[s.mojKlub].renoma + 0.08);
    s.historia.push({ sezon: s.sezon, liga: "STS Puchar Polski", miejsce: 1, wynik: "mistrz" });
    return { rozegrano: true, wynik: w, awans: true, nazwa: "Zdobywca STS Pucharu Polski" };
  }
}

/** Ile wolnych losów w rundzie z `n` drużynami, żeby następna miała 2ⁿ (np. 37 → 27 wolnych, 10 par → 32; 3 → 1). */
export function wolneDo2n(n: number): number { const p = 1 << Math.ceil(Math.log2(Math.max(1, n))); return p === n ? 0 : p - n; }

const NAZWY_OD_KONCA = ["Finał", "Półfinał", "Ćwierćfinał", "1/8 finału", "1/16 finału", "1/32 finału", "1/64 finału"];
/** Nazwa rundy pucharowej z liczby drużyn w polu (liczona od końca): 2 → finał, 3–4 → półfinał, 5–8 → ćwierćfinał, 9–16 → 1/8 finału…
 *  `pierwszaII` — indeks pierwszej rundy etapu wojewódzkiego (etap I ma własne nazwy z regulaminu ZPN); -1 = szczebel centralny,
 *  wtedy rozstrzyga wyłącznie liczba drużyn. Pełną nazwę z regulaminu (ostatni element `nazwy`) nosi finał. */
export function nazwaRundyPucharu(nazwy: string[], pierwszaII: number, r: number, n: number): string {
  if (pierwszaII >= 0 && r < pierwszaII) return nazwy[Math.min(r, nazwy.length - 1)] ?? `Runda ${r + 1}`; // rundy wstępne (podokręgi) — własne nazwy
  const k = Math.max(1, Math.ceil(Math.log2(Math.max(2, n)))); // ile rund zostało do końca (nieparzysta liczba = wolny los)
  const fin = nazwy[nazwy.length - 1] ?? "Finał";
  if (k === 1) return fin;
  // pełną nazwę rozgrywek nosi tylko finał (jak w komunikatach ZPN); wcześniejsze rundy — zwykłe nazwy od końca
  return NAZWY_OD_KONCA[k - 1] ?? `Runda ${Math.max(1, r - Math.max(0, pierwszaII) + 1)}`;
}

/** Runda pucharu bez udziału gracza (po odpadnięciu): reszta drabinki toczy się do finału — pełny podgląd w zakładce Puchary. */
export function rundaPucharuAI(s: StanGry): boolean {
  const p = s.puchar;
  if (!p || p.faza !== "odpadl" || !p.fazaGry || !p.harmonogram.includes(s.kolejka) || p.grano === s.sezon * 100 + s.kolejka) return false;
  let pole = p.pole ?? [];
  // etap ZPN: w kolejnych rundach dochodzą wyższe klasy z planu, a po etapie I — przejście do etapu wojewódzkiego
  if (p.fazaGry === "regionalny") { const f0 = p.faza; p.faza = "regionalny"; przygotujRunde(s, p, p.rundaAI ?? 0); p.faza = f0; pole = p.pole ?? []; }
  if (p.fazaGry === "glowny") {
    const r0 = p.rundaAI ?? 0; const grali = new Set((p.historia ?? []).flatMap((h) => h.pary.flatMap((x) => [x.dom, x.gosc])));
    const doch = kandydaciCentralni(s).filter((id) => id !== s.mojKlub && startCentralny(s, id) === r0 && !pole.includes(id) && !grali.has(id));
    pole = [...pole, ...doch];
  }
  if (pole.length < 2) return false;
  p.grano = s.sezon * 100 + s.kolejka;
  const rundaPrzed = p.rundaAI ?? 0; // numer rundy przed jej rozegraniem (etap I / etap II pucharu ZPN)
  const nazwy = p.fazaGry === "regionalny" ? nazwyRegion(s) : NAZWY_GLOWNY;
  // SIL-046: finał wyznacza liczba drużyn (2), nie numer rundy — przy większym polu rundy trwają aż zostanie jeden zwycięzca
  const fin = pole.length === 2;
  const r = fin ? nazwy.length - 1 : Math.max(0, Math.min(p.rundaAI ?? 0, nazwy.length - 2));
  // Audyt r9 pkt 4: nazwa rundy liczona od końca z liczby drużyn (2 → finał, 4 → półfinał, 8 → ćwierćfinał, 16 → 1/8…),
  // a nie z indeksu ściętego do „Półfinału” — przy dużym polu etapu wojewódzkiego wychodziło „Półfinał … zostało 19 drużyn”.
  const nazwa = fin ? nazwy[r] : nazwaRundyPucharu(nazwy, p.fazaGry === "regionalny" ? ileWstepnych(s, p) : -1, r, pole.length);
  const losAI = losowanieSilnika(s, p.fazaGry, rundaPrzed, pole);
  const lista = losAI ? kolejnoscZLosowania(losAI, pole) : p.fazaGry === "glowny" ? ulozPary(s, rundaPrzed, tasuj([...pole])) : tasuj([...pole]); const pary: { dom: string; gosc: string; wynik: string }[] = []; const zw: string[] = [];
  const grajaAI = lista.length < 2 ? 0 : losAI ? lista.length - (lista.length % 2) : lista.length - wolneDo2n(lista.length); // bez losowania silnika: wolne losy tylko do 2ⁿ
  for (let i = 0; i + 1 < grajaAI; i += 2) { [lista[i], lista[i + 1]] = gospodarzPary(s, losAI, lista[i], lista[i + 1]); const x = rozegrajPare(s, lista[i], lista[i + 1], p.fazaGry === "glowny" || dogrywkaWRundzie(s, r), fin && p.fazaGry === "glowny"); if (p.fazaGry === "glowny") premiaPucharuAI(s, r, fin, x.winner, x.winner === lista[i] ? lista[i + 1] : lista[i]); pary.push({ dom: lista[i], gosc: lista[i + 1], wynik: x.tekst }); zw.push(x.winner); }
  const wolneAI = lista.slice(grajaAI); // drużyny z wolnym losem (bez meczu)
  for (const w of wolneAI) zw.push(w);
  const wolnyLos = wolneAI[0];
  (p.historia ??= []).push({ nazwa, faza: p.fazaGry, pary, ...(wolnyLos ? { wolnyLos } : {}), ...(wolneAI.length > 1 ? { wolneLosy: wolneAI } : {}) }); p.pary = pary; p.pole = zw; p.rundaAI = r + 1;
  const etapII = p.fazaGry !== "regionalny" || rundaPrzed >= ileWstepnych(s, p);
  if (zw.length === 1 && !etapII) { // koniec etapu I (podokręg/strefa) — zwycięzca podokręgu idzie dalej, to jeszcze nie zdobywca pucharu ZPN
    const z = zw[0]; const f = pary[0] ? (pary[0].dom === z ? pary[0].gosc : pary[0].dom) : undefined;
    const t = trofeumPucharu(s, "podokreg", z, f);
    wiadomosc(s, `🏆 ${t?.nazwa ?? pucharRegion(s).nom}: zwycięzcą etapu podokręgu ${s.kluby[z]?.nazwa}${pary[0] ? ` (finał ${pary[0].wynik})` : ""} — gra dalej w etapie wojewódzkim.`);
  } else if (zw.length === 1) {
    const z = zw[0]; p.zdobywcaAI = z;
    if (p.fazaGry === "regionalny") p.zdobywcaRegion = z; else p.zdobywcaGlowny = z;
    { const f = pary[0] ? (pary[0].dom === z ? pary[0].gosc : pary[0].dom) : undefined; trofeumPucharu(s, p.fazaGry === "regionalny" ? "region" : "glowny", z, f); }
    wiadomosc(s, `🏆 ${p.fazaGry === "regionalny" ? pucharRegion(s).nom : "STS Puchar Polski"}: finał ${pary[0] ? `${s.kluby[pary[0].dom]?.nazwa} — ${s.kluby[pary[0].gosc]?.nazwa} ${String(pary[0].wynik ?? "").replace(/\.$/, "")}` : ""}. Trofeum zdobywa ${s.kluby[z]?.nazwa}${p.fazaGry === "regionalny" ? " — w przyszłym sezonie zagra w STS Pucharze Polski na szczeblu centralnym" : " — przepustka do europejskich pucharów"}.`);
  } else wiadomosc(s, `🏆 ${p.fazaGry === "regionalny" ? pucharRegion(s).nom : "STS Puchar Polski"} — ${nazwa}: rozegrano ${odm(pary.length, "mecz", "mecze", "meczów")}, w grze ${odm(zw.length, "została", "zostały", "zostało").split(" ")[1]} ${odm(zw.length, "drużyna", "drużyny", "drużyn")}${wolneAI.length > 1 ? `, wolne losy: ${odm(wolneAI.length, "drużyna", "drużyny", "drużyn")}` : wolnyLos ? `, wolny los: ${s.kluby[wolnyLos]?.nazwa ?? "?"}` : ""} (zakładka Puchary).`);
  return true;
}

// import opóźniony, by uniknąć cyklu z sezon.ts
function wiadomosc(s: StanGry, tekst: string) {
  s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst });
  przytnijSkrzynke(s);
}

export function etapPucharu(s: StanGry): string {
  const p = s.puchar;
  if (!p) return "";
  if (p.faza === "regionalny") return `${pucharRegion(s).nom} — ${p.nazwaRundy}`;
  if (p.faza === "glowny") return p.nazwaRundy;
  if (p.faza === "zdobyty") return "Zdobywca STS Pucharu Polski 🏆";
  if (p.faza === "kwalifikacja") return `Zdobywca ${pucharRegion(s).gen} 🏆 — w przyszłym sezonie I runda STS PP`;
  return "Odpadliście z pucharu";
}

/** Rozlosowany wcześniej (przy podglądzie / meczu na żywo) mój najbliższy mecz pucharowy — albo nowe losowanie. */
function losowanieMojegoMeczu(s: StanGry, p: Puchar): { rywal: string; uSiebie: boolean } {
  const n = p.najblizszy;
  if (n && n.sezon === s.sezon && n.kolejka === s.kolejka && n.runda === p.runda && n.faza === p.faza && s.kluby[n.rywal]) return n;
  const rywal0 = losujRywala(s, p.faza as "regionalny" | "glowny", p.runda); // przygotowanie pola rundy (dochodzący, etap ZPN)
  const finalG = p.faza === "glowny" && p.runda === NAZWY_GLOWNY.length - 1;
  { const los = losowanieSilnika(s, p.faza, p.runda, [s.mojKlub, ...(p.pole ?? [])], s.mojKlub); // zapisane albo nowe (gdy zapis nie obejmuje klubu gracza)
    const para = los?.pary.find((x) => x.includes(s.mojKlub));
    if (para && s.kluby[para[0]] && s.kluby[para[1]]) { // para z losowania całej rundy (koszyki i gospodarz wg regulaminu)
      p.najblizszy = { sezon: s.sezon, kolejka: s.kolejka, runda: p.runda, faza: p.faza, rywal: para[0] === s.mojKlub ? para[1] : para[0], uSiebie: !finalG && para[0] === s.mojKlub };
      return p.najblizszy;
    } }
  const rywal = rywal0;
  // Finał głównego PP na neutralnym obiekcie (PGE Narodowy). Regulaminy PP (PZPN/ZPN): gospodarzem jest drużyna z NIŻSZEJ klasy; przy równych — losowanie.
  const finalGlowny = p.faza === "glowny" && p.runda === NAZWY_GLOWNY.length - 1;
  const pM = s.kluby[s.mojKlub].poziom, pR = s.kluby[rywal].poziom;
  let uSiebie = finalGlowny ? false : pM > pR ? true : pM < pR ? false : szansa(0.5);
  if (p.faza === "glowny" && p.runda === 0) { const pw = paraWstepna(s, s.mojKlub); if (pw) uSiebie = pw[0] === s.mojKlub; } // schemat rundy wstępnej (pkt 4.3)
  if (p.faza === "glowny" && p.runda === 1 && zdobywcaZpnWStsPP(s, s.mojKlub)) uSiebie = true; // zdobywca PP ZPN zawsze gospodarzem (pkt 5.2a)
  p.najblizszy = { sezon: s.sezon, kolejka: s.kolejka, runda: p.runda, faza: p.faza, rywal, uSiebie };
  return p.najblizszy;
}

/** Mój mecz pucharowy w tej kolejce (para gospodarz–gość, nazwa rundy, czy przy remisie jest dogrywka, neutralny obiekt). */
export function meczPucharuGracza(s: StanGry): { para: [string, string]; nazwa: string; dogrywka: boolean; neutralny: boolean; oprawa?: OprawaMeczu } | null {
  const p = s.puchar; if (!p || !moznaPuchar(s)) return null;
  const { rywal, uSiebie } = losowanieMojegoMeczu(s, p);
  (s as unknown as { _pauzaPP?: Record<string, number> })._pauzaPP = { ...kartkiPP(p).pauza }; // mecz na żywo: pauzujący za kartki pucharowe niedostępni
  const nazwyFazy = p.faza === "regionalny" ? nazwyRegion(s) : NAZWY_GLOWNY;
  const fin = finalGracza(s, p); const rN = fin ? nazwyFazy.length - 1 : Math.min(p.runda, nazwyFazy.length - 1); // łatka 1.6.5
  const nazwa = `${p.faza === "glowny" ? "STS Puchar Polski" : "Puchar Polski (ZPN)"} — ${nazwyFazy[rN]}`;
  const para: [string, string] = uSiebie ? [s.mojKlub, rywal] : [rywal, s.mojKlub];
  let oprawa: OprawaMeczu | undefined; // oprawa TV rundy, godzina (światła), przeniesienie stadionu — generatorPucharow/oprawa.ts
  try { if (zGeneratora(s)) { const r = rN; oprawa = oprawaMeczuGracza(s, para[0], para[1], { faza: p.faza as "regionalny" | "glowny", runda: p.runda, nazwaRundy: nazwyFazy[r], ostatnia: r === nazwyFazy.length - 1, data: dataGry(s), woj: wojKlubu(s.kluby[s.mojKlub]) }); } } catch { /* oprawa opcjonalna */ }
  return { para, nazwa, dogrywka: p.faza === "glowny" || dogrywkaWRundzie(s, rN), neutralny: p.faza === "glowny" && p.runda === NAZWY_GLOWNY.length - 1, oprawa };
}

/** Ewidencja kartek pucharowych zawodników klubu gracza (żółte w sezonie pucharu + mecze pauzy). */
function kartkiPP(p: Puchar): KartkiPP {
  const x = p as Puchar & { kartki?: KartkiPP };
  return (x.kartki ??= { zolte: {}, pauza: {} });
}

/** Wycofanie zgłoszenia do PP ZPN (tylko klasy z udziałem dobrowolnym i tylko przed pierwszym meczem). */
export function moznaWycofacZgloszenie(s: StanGry): boolean {
  const p = s.puchar;
  return !!p && p.faza === "regionalny" && !(p.sciezka?.length) && dobrowolny(s, s.mojKlub);
}
export function wycofajZgloszenie(s: StanGry): string | null {
  const p = s.puchar; if (!p || !moznaWycofacZgloszenie(s)) return "Nie można już wycofać zgłoszenia.";
  (s as unknown as { ppWycofany?: number }).ppWycofany = s.sezon;
  p.fazaGry = "regionalny"; p.rundaAI = p.runda; p.faza = "odpadl"; p.najblizszy = undefined;
  // WMZPN (pkt 10.2 regulaminu WPP): wycofanie zgłoszonej drużyny — kara wg klasy; inne ZPN nie przewidują kary za wycofanie przed meczem
  const kod = zpnSciezki(s.sciezka).kod; const kl = klasaPP(s, s.mojKlub);
  const kara = kod === "WM" ? ({ III: 3000, IV: 2500, OKR: 2000 } as Record<string, number>)[kl ?? ""] ?? 500 : 0;
  if (kara) s.kluby[s.mojKlub].kasa -= kara;
  wiadomosc(s, `📝 Klub wycofał zgłoszenie do ${pucharRegion(s).gen} przed rozpoczęciem rozgrywek${kara ? ` — kara ${zl(kara)} za wycofanie zgłoszenia.` : " — bez kar (udział Twojej klasy jest dobrowolny)."}`);
  return null;
}
