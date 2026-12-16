// Generator biografii zawodnika: pochodzenie, juniorzy, droga seniorska z epizodami, życie poza boiskiem,
// rodzina (bez danych wrażliwych), zdrowie, agent, charakter (spójny z ukrytymi cechami osobowości), ciekawostki, plotki.
// Deterministyczny: ziarno z DNA osoby + kotwica (stan w chwili „poznania” zawodnika) + żywy stan gry.
// Kompozycyjny: zdania składane z niezależnych części, więc kombinacji jest praktycznie nieskończenie wiele.
//
// PRAWDZIWI ZAWODNICY (z.realny): tylko neutralne, nieosobiste elementy — ścieżka klubowa z danych gry, występy
// w reprezentacjach z danych, ogólne ciekawostki boiskowe. Bez miejscowości, rodziny, pracy, zdrowia, plotek.
import { dnaOsoby, haszDna, losDna } from "../dna";
import { infoZKotwicy, zdaniePasjiBio } from "../generatorRozmow/pasje";
import { AGENCI_REAL, AGENCJE_REAL } from "../../data/agenci";
import { profilAgenta } from "../generatorRynku/agenci";
import { ETYKIETA_POZ } from "../../data/pozycje";
import { um } from "../umiejetnosci";
import { wojKlubu } from "../regiony";
import type { StanGry, Zawodnik } from "../types";
import type { Biografia, KotwicaBio, SekcjaBio } from "./typy";
import { indeksMiejsc, klubZMiejscowosci, km, najblizszaAkademia, polozenieKlubu, wMiejscowosci, wybierzMiejscowosc, zKraju, type IndeksMiejsc } from "./miejsca";
import { stanRodziny, OPIS_ZYCIA } from "./zycie";
import { uregulujKarieryFikcyjne } from "./klubyKariery";
import { opisSciezki } from "./sciezka";
import { klubyJuniorskie } from "./realne";
import { WOJ_GEN } from "../../data/wojewodztwaGen";
import { sekcjaTalentu } from "../generatorTalentow/opis"; // talenty z akademii: historia od pierwszych treningów (generatorTalentow)

type R = () => number;
export const losB = (x: number, klucz: string): R => losDna(haszDna(`${x}|${klucz}`));
export const wez = <T>(r: R, t: readonly T[]): T => t[Math.floor(r() * t.length) % Math.max(1, t.length)];
const czy = (r: R, p: number) => r() < p;
const zakresI = (r: R, a: number, b: number) => a + Math.floor(r() * (b - a + 1));
export function odmL(n: number, jeden: string, dwa: string, piec: string): string {
  const a = Math.abs(n); if (a === 1) return jeden;
  const d = a % 10, s = a % 100;
  return d >= 2 && d <= 4 && (s < 12 || s > 14) ? dwa : piec;
}
const ileL = (n: number, j: string, d: string, p: string) => `${n} ${odmL(n, j, d, p)}`;
const SLOW = ["zero", "jeden", "dwa", "trzy", "cztery", "pięć", "sześć", "siedem", "osiem", "dziewięć", "dziesięć"];
const polak = (z: Zawodnik) => !z.kraj || z.kraj === "Polska";
const bezRezerw = (n: string) => n.replace(/\s+(II|III|IV)(?=\s|$)/, "");
const pierwszaDuza = (t: string) => t ? t[0].toUpperCase() + t.slice(1) : t;

// ——————————————————————————— KOTWICA ———————————————————————————

/** Szacowany szczebel wolnego zawodnika: liga, w której przeciętny OVR jest najbliżej jego umiejętności. */
function szczebelWgUmiej(s: StanGry, umiej: number, pamiec: Map<string, unknown>): number {
  let sr = pamiec.get("srPoziomu") as Map<number, number> | undefined;
  if (!sr) {
    sr = new Map();
    for (const l of s.ligi ?? []) {
      let suma = 0, n = 0;
      for (const id of l.kluby.slice(0, 4)) for (const zid of s.kluby[id]?.zawodnicy ?? []) { const x = s.zawodnicy[zid]; if (x) { suma += x.umiej; n++; } }
      if (n) sr.set(l.poziom, suma / n);
    }
    pamiec.set("srPoziomu", sr);
  }
  let best = 7, bd = 1e9;
  for (const [p, v] of sr) { const d = Math.abs(v - umiej); if (d < bd) { bd = d; best = p; } }
  return best;
}

/** Tworzy kotwicę biografii dla zawodnika (nic nie zapisuje — zwraca obiekt). */
export function utworzKotwice(s: StanGry, z: Zawodnik, ix: IndeksMiejsc, pamiec = new Map<string, unknown>()): KotwicaBio {
  const x = (z.dna ?? haszDna(`zawodnik:${z.id}`)) >>> 0;
  const k = z.klubId ? s.kluby[z.klubId] : undefined;
  const p = k?.poziom ?? szczebelWgUmiej(s, z.umiej, pamiec);
  const kot: KotwicaBio = { x, r: s.sezon, w: z.wiek, p };
  if (z.realny || !polak(z)) return kot;
  const r = losB(x, "kotwica");
  // klub odniesienia: obecny; wolny zawodnik — klub z kariery, a gdy brak — klub gracza (region gry)
  const kOdn = k ?? Object.values(s.kluby).find((c) => c.nazwa === z.kariera?.[z.kariera.length - 1]?.klub) ?? s.kluby[s.mojKlub];
  let dom = z.pochodzenie ? ix.poNazwie.get(z.pochodzenie) ?? { nazwa: z.pochodzenie, lat: 0, lon: 0 } : undefined;
  // wychowanek tego klubu → najpewniej z miasta klubu albo tuż obok
  if (!dom && z.wychowanek && k && (z.wychowanek === k.nazwa || z.wychowanek === k.id)) dom = r() < 0.6 ? polozenieKlubu(ix, k) : wybierzMiejscowosc(ix, k, 9, r);
  if (!dom) dom = wybierzMiejscowosc(ix, kOdn, Math.max(p, k ? p : 6), r);
  if (dom) {
    kot.m = dom.nazwa;
    const pk = polozenieKlubu(ix, kOdn);
    const wj = dom.woj ?? (kOdn && pk && dom.lat && km(dom, pk) < 40 ? wojKlubu(kOdn) : undefined);
    if (wj) kot.wj = wj;
  }
  // pierwszy klub: wychowanek (z danych) albo prawdziwy klub z miejscowości/okolicy
  if (z.wychowanek && !/^\w+\d+$/.test(z.wychowanek)) kot.j = bezRezerw(s.kluby[z.wychowanek]?.nazwa ?? z.wychowanek);
  else { const j = klubZMiejscowosci(ix, dom, r); if (j) kot.j = bezRezerw(j.nazwa); }
  // akademia większego klubu: w Ekstraklasie/I lidze większość, niżej — ci, których kiedyś wypatrzono (i często odrzucono)
  const talent = Math.max(z.umiej, z.potencjal ?? z.umiej);
  const pAkad = p <= 2 ? 0.72 : p <= 3 ? 0.5 : p <= 5 ? 0.26 : 0.12 + (talent >= 60 ? 0.1 : 0);
  if (r() < pAkad) { const a = najblizszaAkademia(ix, dom, r); if (a && bezRezerw(a.nazwa) !== kot.j && a.id !== z.klubId) kot.a = bezRezerw(a.nazwa); }
  return kot;
}

/**
 * Strażnik: każdy zawodnik w świecie (istniejący przy migracji, juniorzy akademii, regeny, wolni, nowe województwa)
 * dostaje kotwicę biografii. Indeks miejscowości budowany tylko, gdy ktoś jej nie ma. Zwraca liczbę nowych kotwic.
 */
/** Biografia osoby stworzonej w kreatorze (kariera zawodnika): kotwica z danych kreatora — klub startowy jest pierwszym
 *  klubem, miejscowość i województwo z klubu startowego — zamiast losowej przeszłości. Wydarzenia życia (`z`) zostają. */
export function kotwicaZKreatora(s: StanGry, z: Zawodnik, start: { sezon: number; klubId: string; klub: string }): KotwicaBio {
  const k = s.kluby[start.klubId];
  const kot: KotwicaBio = { x: (z.dna ?? haszDna(`zawodnik:${z.id}`)) >>> 0, r: start.sezon, w: z.wiek - Math.max(0, s.sezon - start.sezon), p: k?.poziom ?? 9, j: start.klub };
  if (k?.miasto) kot.m = k.miasto;
  const wj = k ? wojKlubu(k) : undefined; if (wj) kot.wj = wj;
  if (z.bio?.z?.length) kot.z = z.bio.z;
  return kot;
}

export function zapewnijBiografie(s: StanGry, lista?: (Zawodnik | undefined)[]): number {
  let ix: IndeksMiejsc | null = null;
  let pamiec: Map<string, unknown> | null = null;
  let n = 0;
  let nowi: Set<string> | null = null;
  for (const z of lista ?? Object.values(s.zawodnicy ?? {})) {
    if (!z || z.bio) continue;
    ix ??= indeksMiejsc(s);
    z.bio = utworzKotwice(s, z, ix, pamiec ??= new Map());
    (nowi ??= new Set()).add(z.id);
    n++;
  }
  // nowi zawodnicy (np. ze świata budowanego od góry): fikcyjne kluby w karierze → prawdziwe kluby z regionu, blisko domu
  if (nowi) uregulujKarieryFikcyjne(s, nowi);
  return n;
}

// ——————————————————————————— TREŚĆ ———————————————————————————

const ZACZYNAL_GDZIE = ["na orliku", "na boisku przy szkole", "na osiedlowym boisku", "na trawie za blokiem", "na boisku przy remizie", "na szkolnym boisku"];
const TRENER_PIERWSZY = ["pan od WF-u", "sąsiad, który prowadził żaków", "wujek, trener orlików", "ojciec kolegi z klasy", "miejscowy trener-społecznik"];
const POWODY_ODRZUCENIA = ["za niski", "za wolny", "za mało dynamiczny", "za słaby fizycznie", "zbyt nierówny", "„za mało agresywny”"];
const INNE_SPORTY = ["piłkę ręczną", "judo", "lekkoatletykę", "pływanie", "siatkówkę", "zapasy", "tenis stołowy", "koszykówkę"];

function sekcjaPochodzenie(s: StanGry, z: Zawodnik, kot: KotwicaBio, ix: IndeksMiejsc | null): SekcjaBio | null {
  const r = losB(kot.x, "poch");
  const t: string[] = [];
  if (!polak(z)) {
    const tlo = wez(r, ["z przedmieść stolicy", "z niewielkiego miasteczka na prowincji", "z portowego miasta", "z przemysłowego miasta", "z rolniczej okolicy", "z dużego miasta, z robotniczej dzielnicy"]);
    t.push(`Pochodzi ${zKraju(z.kraj!)} — ${tlo}.`);
    const sasiad = ["Czechy", "Słowacja", "Niemcy", "Litwa"].includes(z.kraj!);
    const wschod = ["Ukraina", "Białoruś", "Mołdawia", "Gruzja", "Armenia"].includes(z.kraj!);
    if (sasiad && kot.p >= 5) t.push(wez(r, ["Mieszka po drugiej stronie granicy i na treningi dojeżdża kilka razy w tygodniu.", "Pracuje w Polsce przy granicy, a w weekendy gra — tak było mu najprościej.", "Do klubu trafił przez kolegę z pracy, który grał tu wcześniej."]));
    else if (wschod && kot.p >= 4) t.push(wez(r, [`Do Polski przyjechał za pracą ${kot.w >= 24 ? "kilka lat temu" : "jako nastolatek, z rodzicami"}; piłkę traktował jako odskocznię, aż ktoś z klubu zobaczył go na orliku.`, "Przyjechał do Polski do pracy; do drużyny zaprosił go kolega z tej samej firmy.", "W Polsce zaczynał od pracy w magazynie, a grał po godzinach — w końcu klub zaproponował mu umowę."]));
    else if (kot.p <= 3) t.push(wez(r, ["Do Polski ściągnął go agent po udanym sezonie w lidze ojczystej.", "Trafił do Polski po testach w zimowym okresie przygotowawczym.", "W Polsce wylądował z polecenia kolegi z młodzieżowej reprezentacji, który grał tu wcześniej.", "Polska liga miała być dla niego trampoliną do lepszych lig — tak przynajmniej mówił na powitanie."]));
    else t.push(wez(r, ["W Polsce znalazł się trochę przypadkiem — przyjechał na testy z polecenia znajomego i został.", "Do Polski przyjechał na studia, a do piłki wrócił po latach przerwy.", "Przyjechał za partnerką, która dostała tu pracę; klub znalazł sobie sam."]));
    const pl = z.polski ?? 30;
    t.push(pl < 30 ? wez(r, ["Po polsku zna kilkanaście słów — na boisku dogaduje się gestami i po angielsku.", "Z językiem walczy: w szatni pomagają mu translator w telefonie i dobra wola kolegów."]) : pl < 70 ? wez(r, ["Polski łapie coraz lepiej; najszybciej nauczył się boiskowych komend.", "Mówi po polsku z wyraźnym akcentem, ale rozumie prawie wszystko."]) : "Mówi po polsku swobodnie, koledzy żartują, że lepiej niż połowa szatni.");
    return { klucz: "pochodzenie", ikona: "🌍", tytul: "Pochodzenie", tekst: t };
  }
  if (!kot.m) return null;
  const gdzie = wMiejscowosci(kot.m);
  t.push(wez(r, [`Urodził się i wychował ${gdzie}.`, `Rodzinne strony: ${kot.m}${kot.wj ? ` (woj. ${kot.wj})` : ""}.`, `Wychował się ${gdzie}${kot.wj ? `, woj. ${kot.wj}` : ""}.`]));
  const k = z.klubId ? s.kluby[z.klubId] : undefined;
  const dom = ix?.poNazwie.get(kot.m), pk = ix && k ? polozenieKlubu(ix, k) : undefined;
  if (k && dom && pk && dom.lat) {
    const d = Math.round(km(dom, pk) * 1.27);
    if (k.miasto === kot.m || d < 3) t.push(k.poziom <= 3 ? wez(r, ["Gra w klubie z rodzinnego miasta — mówi, że to coś więcej niż praca.", "Na trybunach zawsze siedzi ktoś z jego rodziny."]) : wez(r, ["Gra więc praktycznie pod domem — na stadion ma kilka minut.", "Na mecze u siebie przychodzi z buta, a na trybunach zawsze siedzi ktoś z rodziny.", "Dla miejscowych jest „swoim chłopakiem” — zna go pół miasta."]));
    else if (d <= 25) t.push(wez(r, [`Na treningi dojeżdża ok. ${d} km.`, `Do klubu ma ${d} km — dojeżdża z kolegą, który mieszka po drodze.`]));
    else if (d <= 80 && (k.poziom >= 4)) t.push(wez(r, [`Na treningi dojeżdża aż ${d} km, trzy razy w tygodniu — mówi, że w aucie najlepiej słucha się podcastów o taktyce.`, `Do klubu ma ok. ${d} km; po treningach wraca do domu późnym wieczorem.`]));
    else if (d > 80) t.push(wez(r, ["Dla piłki wyprowadził się z domu; w rodzinne strony wraca na święta i w przerwach między rundami.", "Od lat mieszka z dala od rodzinnego domu — mama do dziś pakuje mu słoiki na drogę."]));
  }
  return { klucz: "pochodzenie", ikona: "📍", tytul: "Pochodzenie", tekst: t };
}

function sekcjaJuniorzy(s: StanGry, z: Zawodnik, kot: KotwicaBio): SekcjaBio {
  const r = losB(kot.x, "jun");
  const t: string[] = [];
  const rokUr = kot.r - kot.w;
  const terazJunior = z.wiek <= 18;
  const pierwszy = kot.j ? `w klubie ${kot.j}` : wez(r, ["w miejscowym LKS-ie", "w szkółce przy miejscowym orliku", "w UKS-ie przy podstawówce", "w miejscowym klubie"]);
  const startW = zakresI(r, 5, 9);
  const br = z.poz === "BR";
  if (!polak(z)) {
    t.push(wez(r, [`Grać zaczynał jako ${startW}-latek na ulicy i w szkolnej drużynie.`, `W dzieciństwie trenował też ${wez(r, INNE_SPORTY)}, ale piłka wygrała.`, "Szkolił się w akademii klubu z rodzinnego miasta."]));
    if (kot.p <= 3) t.push(wez(r, ["W młodzieżowych rocznikach uchodził za jednego z ciekawszych zawodników w regionie.", "Przez młodzieżowe drużyny przeszedł bez fajerwerków — rozkręcił się dopiero jako senior."]));
  } else if (kot.a && kot.p <= 2 && czy(r, 0.6)) {
    t.push(`Zaczynał jako ${startW}-latek ${pierwszy}, ale już w wieku ${zakresI(r, 10, 13)} lat trafił do akademii klubu ${kot.a}.`);
    t.push(wez(r, ["Przeszedł tam wszystkie roczniki, grał w Centralnej Lidze Juniorów.", "W akademii był kapitanem swojego rocznika.", "W juniorach strzelał tyle, że trenerzy przesuwali go do starszych roczników.", "Mieszkał w bursie przy akademii — do domu wracał na weekendy."]));
  } else if (kot.a) {
    const wiekOdrz = zakresI(r, 15, 17);
    t.push(`Pierwsze kroki stawiał ${pierwszy}${czy(r, 0.5) ? ` — zaczynał ${wez(r, ZACZYNAL_GDZIE)}, a do klubu przyprowadził go ${wez(r, TRENER_PIERWSZY)}` : ""}.`);
    t.push(wez(r, [
      `W wieku ${zakresI(r, 12, 14)} lat wypatrzyli go skauci klubu ${kot.a}. Jako ${wiekOdrz}-latek usłyszał jednak, że jest ${wez(r, POWODY_ODRZUCENIA)}, i nie dostał propozycji kontraktu.`,
      `Kilka sezonów spędził w akademii klubu ${kot.a}, ale w wieku ${wiekOdrz} lat podziękowano mu — był ${wez(r, POWODY_ODRZUCENIA)}.`,
      `Był na testach w akademii klubu ${kot.a}; zaproszono go na drugi tydzień, potem na trzeci… i na tym się skończyło.`,
    ]));
    t.push(wez(r, ["Wrócił do domu i przez pół roku myślał o rzuceniu piłki.", "Mówi, że to odrzucenie było najlepszym, co go spotkało — zaczął wtedy naprawdę pracować.", "Wrócił do macierzystego klubu i tam odbudował się w juniorach starszych.", `${kot.p >= 5 ? "Do dziś" : "Długo"} ma do akademii żal — „nikt nie dał mi szansy”.`]));
  } else if (czy(r, 0.22) && !br) {
    t.push(wez(r, [`Do ${zakresI(r, 13, 15)}. roku życia grał tylko na podwórku i w szkolnych turniejach — do klubu zapisał się późno, ${pierwszy}.`, `W dzieciństwie trenował ${wez(r, INNE_SPORTY)}; piłkę wybrał dopiero jako ${zakresI(r, 12, 14)}-latek ${pierwszy}.`]));
    t.push(wez(r, ["Długo był rezerwowym w swoim roczniku — „późny rozwój”, mówili trenerzy.", `Jednego lata urósł ${zakresI(r, 9, 14)} cm i wszystko się zmieniło.`, "Nadrabiał zaległości techniczne godzinami pod blokiem, z piłką przy ścianie garażu."]));
  } else {
    t.push(`Grać zaczynał jako ${startW}-latek ${pierwszy}${czy(r, 0.4) ? `, ${wez(r, ZACZYNAL_GDZIE)}` : ""}.`);
    t.push(wez(r, ["Przeszedł tam wszystkie kategorie wiekowe — od żaka po juniora starszego.", "W juniorach grał w lidze wojewódzkiej, raz zagrał w kadrze okręgu.", "W trampkarzach był najmniejszy na boisku, ale „miał nogę”.", "Chodził do klasy sportowej o profilu piłkarskim.", `Pierwszy trener do dziś przychodzi na jego mecze${kot.p >= 6 ? " i stoi zawsze przy tej samej barierce" : ""}.`]));
  }
  if (br && czy(r, 0.4)) t.push(wez(r, ["Na bramkę trafił przypadkiem — w orlikach zastąpił chorego kolegę i już został między słupkami.", "Do 12. roku życia grał w polu; na bramkę przesunął go trener, bo „najlepiej łapał”.", "Ojciec też stał na bramce — rękawice dostał od niego na komunię."]));
  if (terazJunior && z.klubId) t.push(wez(r, ["Dziś uczy się jeszcze w szkole średniej i łączy ją z treningami.", "Na razie łączy szkołę z treningami — w tygodniu nie ma ani jednego wolnego popołudnia."]));
  void rokUr;
  return { klucz: "juniorzy", ikona: "🧒", tytul: "Juniorzy", tekst: t };
}

const KRAJE_PRACY: [string, string][] = [
  ["do Holandii", "w szklarniach"], ["do Norwegii", "na budowie"], ["do Niemiec", "w magazynie"], ["do Irlandii", "w zakładzie mięsnym"],
  ["do Wielkiej Brytanii", "na budowach"], ["na Islandię", "w przetwórni ryb"], ["do Belgii", "przy montażu okien"], ["do Szwecji", "w tartaku"], ["do Niemiec", "na taśmie w fabryce części"],
];

function sekcjaDroga(s: StanGry, z: Zawodnik, kot: KotwicaBio): SekcjaBio {
  const r = losB(kot.x, "droga");
  const t: string[] = [];
  const kar = z.kariera ?? [];
  const akt = z.klubId ? s.kluby[z.klubId] : undefined;
  if (!kar.length) {
    t.push(z.wiek <= 19 ? "Seniorską karierę dopiero zaczyna." : akt ? `W seniorach gra od niedawna — w klubie ${akt.nazwa}.` : "Szuka klubu — na razie trenuje indywidualnie.");
  } else {
    const [p0, ...reszta] = kar;
    const obecny = (w: typeof p0) => w.do === null;
    if (obecny(p0)) t.push(`Od początku seniorskiej kariery gra w klubie ${p0.klub} (od ${p0.od}).`);
    else t.push(`${p0.klub === kot.j ? "Seniorski debiut zaliczył w macierzystym klubie" : "Pierwsze seniorskie mecze rozegrał w klubie"} ${p0.klub} (${p0.od}${p0.do && p0.do !== p0.od ? `–${p0.do}` : ""}).`);
    const srodek = reszta.filter((w) => !obecny(w));
    if (srodek.length) t.push(`Później: ${srodek.map((w) => `${w.klub} (${w.od}${w.do && w.do !== w.od ? `–${w.do}` : ""}${w.wypozyczenie ? ", wypożyczenie" : ""})`).join(", ")}.`);
    const o = reszta.find(obecny);
    if (o) t.push(o.od >= s.sezon ? `Do klubu ${o.klub} trafił przed tym sezonem.` : `W klubie ${o.klub} występuje od ${o.od} roku.`);
    else if (!z.klubId) t.push("Obecnie pozostaje bez klubu.");
    const m = kar.reduce((a, w) => a + w.mecze, 0) + z.mecze, g = kar.reduce((a, w) => a + w.gole, 0) + z.gole;
    if (m > 0) t.push(`W seniorach: ${ileL(m, "mecz", "mecze", "meczów")}${z.poz !== "BR" ? `, ${ileL(g, "gol", "gole", "goli")}` : ""}.`);
  }
  // epizody sprzed kotwicy (spójne z wiekiem i poziomem)
  if (!z.realny && polak(z)) {
    const rokUr = kot.r - kot.w;
    const odR = rokUr + 19, doR = kot.r - 1;
    if (kot.p >= 5 && kot.w >= 22 && doR >= odR && czy(r, 0.24)) {
      const [dokad, gdzie] = wez(r, KRAJE_PRACY);
      const rok = zakresI(r, odR, doR);
      const ile = wez(r, ["pół roku", "rundę", "prawie rok", "dwa sezony"]);
      t.push(`W ${rok} roku wyjechał na ${ile} ${dokad} do pracy ${gdzie}. ${wez(r, ["Grał tam w polonijnej drużynie, ale szybko zatęsknił za prawdziwą ligą.", "Piłkę odstawił — wrócił, bo „bez meczów w sobotę nie dało się żyć”.", "Wrócił, gdy zadzwonił prezes z propozycją powrotu do składu.", "Zarobił na mieszkanie i wrócił do gry, jakby nigdy nie wyjeżdżał."])}`);
    } else if (kot.w >= 20 && czy(r, 0.12)) {
      t.push(wez(r, ["Jedną rundę stracił przez studia — sesja i praktyki nie dały się pogodzić z treningami.", "Był moment, gdy chciał skończyć z piłką; przekonał go kolega z drużyny i wrócił po kilku miesiącach.", "Zimą grywa w futsal w lidze halowej — mówi, że to najlepszy trening techniki."]));
    }
    if (kot.p >= 3 && kot.p <= 6 && kot.w >= 22 && czy(r, 0.18)) t.push(wez(r, ["Ma za sobą awans z drużyną o klasę wyżej — do dziś trzyma zdjęcie z szatni po ostatnim meczu tamtego sezonu.", "Przeżył też spadek — mówi, że ten sezon nauczył go więcej niż wszystkie zwycięstwa.", "Raz był bliski przejścia do klubu z wyższej ligi, ale transfer upadł w ostatnim dniu okna."]));
  }
  return { klucz: "droga", ikona: "🛤", tytul: "Droga do klubu", tekst: t };
}

const PRACA_REG: Record<string, string[]> = {
  ...Object.fromEntries(WOJ_GEN.filter((w) => w.praca).map((w) => [w.woj, w.praca as string[]])), // Województwa z generatora (scripts/wojewodztwa) — wojewodztwaGen
  "małopolskie": ["w pensjonacie u rodziny", "w hurtowni budowlanej", "w tartaku", "w piekarni", "w firmie transportowej"],
  "pomorskie": ["w stoczni remontowej", "w porcie", "w przetwórni ryb", "w firmie logistycznej", "w pensjonacie nad morzem"],
  "zachodniopomorskie": ["w porcie", "w przetwórni ryb", "w firmie budowlanej", "w hotelu nad morzem", "w składzie drewna"],
  "kujawsko-pomorskie": ["w cukrowni", "w zakładzie mięsnym", "u producenta okien", "w sadzie", "w firmie transportowej"],
  "warmińsko-mazurskie": ["w tartaku", "w mleczarni", "w gospodarstwie agroturystycznym", "w stoczni jachtowej", "w fabryce mebli"],
  "podlaskie": ["w mleczarni", "w tartaku", "w przetwórni owoców", "w firmie transportowej", "w fabryce mebli"],
  "lubuskie": ["w firmie logistycznej przy granicy", "w winnicy", "w fabryce mebli", "w zakładzie drzewnym", "w hurtowni"],
  "opolskie": ["w cementowni", "w zakładzie chemicznym", "u producenta okien", "w firmie budowlanej", "w gospodarstwie rolnym"],
  "dolnośląskie": ["w kopalni miedzi", "w kamieniołomie", "w uzdrowisku", "w firmie budowlanej", "w hucie szkła"],
  "śląskie": ["na kopalni", "w hucie", "w elektrowni", "w firmie transportowej", "w fabryce części samochodowych"],
  "wielkopolskie": ["w zakładzie przetwórstwa", "w fabryce mebli", "w centrum logistycznym", "w gospodarstwie rolnym", "w fabryce autobusów"],
  "mazowieckie": ["w centrum logistycznym", "w sadzie", "w firmie budowlanej", "w hurtowni", "w drukarni"],
  "łódzkie": ["w zakładzie włókienniczym", "w centrum logistycznym", "w elektrowni", "w sadzie", "w firmie budowlanej"],
  "lubelskie": ["w cukrowni", "w gospodarstwie sadowniczym", "w kopalni węgla", "w zakładach azotowych", "w firmie transportowej"],
  "podkarpackie": ["w zakładach lotniczych", "w hucie szkła", "w tartaku", "w firmie budowlanej", "w fabryce opon"],
  "świętokrzyskie": ["w kamieniołomie", "w cementowni", "w hucie", "w sadzie", "w firmie transportowej"],
};
const ZAWODY = ["elektryk", "mechanik samochodowy", "magazynier", "kierowca", "spawacz", "operator wózka widłowego", "monter okien", "stolarz", "hydraulik",
  "instalator fotowoltaiki", "kurier", "brukarz", "dekarz", "tynkarz", "operator CNC", "handlowiec", "informatyk", "księgowy", "nauczyciel WF-u",
  "fizjoterapeuta", "ratownik wodny (latem)", "strażak", "listonosz", "sprzedawca w sklepie z narzędziami", "barman w weekendy", "lakiernik", "ślusarz", "ogrodnik"];
const KIERUNKI = ["wychowanie fizyczne", "fizjoterapię", "zarządzanie", "budownictwo", "informatykę", "logistykę", "ekonomię", "mechanikę i budowę maszyn", "dietetykę", "turystykę i rekreację"];
const SZKOLY = ["technikum mechaniczne", "technikum budowlane", "technikum informatyczne", "liceum ogólnokształcące", "szkołę branżową (mechanik)", "technikum logistyczne"];

function sekcjaPozaBoiskiem(s: StanGry, z: Zawodnik, kot: KotwicaBio): SekcjaBio | null {
  const r = losB(kot.x, "praca");
  const t: string[] = [];
  const studia = (kot.z ?? []).some((e) => e[1] === "studia") && !(kot.z ?? []).some((e) => e[1] === "dyplom");
  const praca = [...(kot.z ?? [])].reverse().find((e) => e[1] === "praca" || e[1] === "awansPraca");
  if (z.wiek <= 18) {
    t.push(`Uczy się — ${wez(r, SZKOLY)}. ${wez(r, ["Nauczyciele przymykają oko na wyjazdy na mecze, o ile oceny się zgadzają.", "Matura to dla rodziców ważniejsza sprawa niż piłka.", "Na lekcjach podobno bywa zmęczony, ale zawsze przygotowany."])}`);
    return { klucz: "poza", ikona: "🎒", tytul: "Poza boiskiem", tekst: t };
  }
  const rg = losB(kot.x, "praca2");
  const miejsce = wez(rg, PRACA_REG[kot.wj ?? ""] ?? PRACA_REG["mazowieckie"]);
  if (z.kontraktTyp === "zawodowy") {
    t.push(wez(r, ["Żyje z piłki — to jego jedyny zawód.", "Utrzymuje się z gry w piłkę."]));
    if (polak(z) && z.wiek <= 26 && czy(r, 0.35)) t.push(`Zaocznie studiuje ${wez(r, KIERUNKI)} — „na wypadek, gdyby kolano powiedziało dość”.`);
    else if (z.wiek >= 28 && czy(r, 0.4)) t.push(wez(r, ["Myśli już o życiu po karierze: zrobił kurs trenerski UEFA C i prowadzi zajęcia z dziećmi.", "Po karierze chce otworzyć własną szkółkę piłkarską w rodzinnych stronach.", "Inwestuje w mieszkanie na wynajem — „piłka nie trwa wiecznie”."]));
  } else {
    if (studia) t.push(`Studiuje ${wez(r, KIERUNKI)}${z.kontraktTyp === "amator" ? ", a w weekendy dorabia" : ""}.`);
    else if (praca?.[2]) t.push(`Na co dzień pracuje — ${praca[2]}.`);
    else if (polak(z) && z.wiek <= 23 && czy(r, 0.45)) t.push(`Studiuje ${wez(r, KIERUNKI)} ${wez(r, ["zaocznie", "dziennie"])}; na treningi przyjeżdża prosto z zajęć.`);
    else if (polak(z) && kot.m && kot.p >= 7 && czy(r, 0.15)) t.push("Prowadzi z ojcem rodzinne gospodarstwo — w żniwa trener wie, że na treningu go nie będzie.");
    else t.push(`${z.kontraktTyp === "amator" ? "Na co dzień pracuje" : "Pieniądze z klubu to dodatek — na etacie pracuje"} ${czy(r, 0.45) ? miejsce : `jako ${wez(r, ZAWODY)}`}.`);
    t.push(wez(r, ["Na treningi przyjeżdża prosto z pracy, często bez obiadu.", "Pracuje na zmiany, więc zdarza mu się opuścić środowy trening.", "Szef jest kibicem klubu, więc z urlopem na wyjazdowe mecze nie ma problemu.", "Mówi, że po ośmiu godzinach pracy trening to dla niego odpoczynek.", "W sezonie bierze urlop na zgrupowanie — zamiast wakacji."]));
  }
  if (z.kontraktTyp !== "zawodowy" && kot.p >= 7 && polak(z) && czy(r, 0.2)) t.push("Jest też druhem w ochotniczej straży pożarnej — zdarzało się, że z treningu wyjeżdżał prosto do akcji.");
  return { klucz: "poza", ikona: "💼", tytul: "Poza boiskiem", tekst: t };
}

function sekcjaRodzina(s: StanGry, z: Zawodnik, kot: KotwicaBio): SekcjaBio | null {
  const r = losB(kot.x, "rodzina");
  const t: string[] = [];
  const st = stanRodziny(z, kot);
  if (z.wiek >= 19) {
    const dz = st.dzieci;
    const opisDzieci = dz.length === 0 ? "" : dz.length === 1 ? (dz[0].p === "c" ? `ma córkę${dz[0].i ? ` ${dz[0].i}` : ""}` : `ma syna${dz[0].i ? ` ${dz[0].i}` : ""}`)
      : (() => { const c = dz.filter((d) => d.p === "c").length, sy = dz.length - c; return `ma ${[sy ? (sy === 1 ? "syna" : `${SLOW[sy] ?? sy} synów`) : "", c ? (c === 1 ? "córkę" : `${SLOW[c] === "dwa" ? "dwie" : SLOW[c] ?? c} córki`) : ""].filter(Boolean).join(" i ")}`; })();
    if (st.zw === 3) t.push(`Żonaty${opisDzieci ? `, ${opisDzieci}` : ""}.`);
    else if (st.zw === 2) t.push(`Zaręczony${opisDzieci ? `, ${opisDzieci}` : ""} — ślub ${wez(r, ["planują na lato", "„jak skończy się sezon”", "ciągle przekładają"])}.`);
    else if (st.zw === 1) t.push(`Jest w związku${opisDzieci ? `, ${opisDzieci}` : ""}.`);
    else if (opisDzieci) t.push(pierwszaDuza(`${opisDzieci}.`));
    else if (z.wiek >= 24 && czy(r, 0.5)) t.push("Kawaler — w szatni uchodzi za specjalistę od wesel kolegów.");
  }
  if (!polak(z)) {
    t.push(wez(r, ["Rodzina została w domu; codziennie wieczorem rozmawiają przez wideo.", "Odwiedza go mama — zawsze przywozi ze sobą przyprawy, których w Polsce nie da się dostać.", "Rodzina mieszka z nim w Polsce; dzieci chodzą już do polskiej szkoły."]));
  } else {
    const kl = kot.j ? `w klubie ${kot.j}` : "w miejscowym klubie";
    const pool = [
      `Ojciec przez lata grał w klasie A${kot.j ? `, także w barwach klubu ${kot.j}` : ""} — do dziś ocenia każdy jego mecz.`,
      "Starszy brat też grał w piłkę, ale skończył po kontuzji; teraz jest jego najostrzejszym krytykiem.",
      "Młodszy brat trenuje w juniorach i podobno ma lepszą lewą nogę.",
      "Dziadek był kierownikiem drużyny w rodzinnej miejscowości — opowiada o meczach sprzed czterdziestu lat.",
      "Mama nie opuściła żadnego meczu u siebie, choć mówi, że nie zna przepisu o spalonym.",
      "Kuzyn też jest piłkarzem — raz zagrali przeciwko sobie i obaj wspominają to przy każdym świątecznym stole.",
      `Tata do dziś prowadzi drużynę oldbojów ${kl}.`,
      "W rodzinie nikt wcześniej nie grał — „talent nie wiadomo po kim”, śmieje się ojciec.",
    ];
    t.push(wez(r, pool));
  }
  return t.length ? { klucz: "rodzina", ikona: "👪", tytul: "Rodzina", tekst: t } : null;
}

const URAZY_CIEZKIE: [string, number, number][] = [
  ["zerwał więzadło krzyżowe przednie", 7, 10], ["złamał kość piszczelową", 5, 8], ["zerwał ścięgno Achillesa", 6, 9],
  ["przeszedł operację łąkotki", 2, 4], ["złamał kość śródstopia", 2, 4], ["zerwał więzadło poboczne w kolanie", 2, 4], ["zwichnął bark (skończyło się operacją)", 3, 5],
];
const URAZY_LEKKIE = ["naderwanego mięśnia dwugłowego uda", "skręconej kostki", "złamanego palca u ręki", "naciągniętej pachwiny", "stłuczonych żeber", "pękniętej kości nosa"];

function sekcjaZdrowie(s: StanGry, z: Zawodnik, kot: KotwicaBio): SekcjaBio | null {
  const r = losB(kot.x, "uraz");
  const t: string[] = [];
  const podatny = (z.podatnosc ?? 1) >= 1.2 || (z.cechy ?? []).includes("kontuzjogenny");
  const rokUr = kot.r - kot.w;
  if (kot.w >= 19 && czy(r, podatny ? 0.75 : 0.2)) {
    const [co, a, b] = wez(r, URAZY_CIEZKIE);
    const rok = zakresI(r, Math.max(rokUr + 17, kot.r - 8), kot.r - 1);
    const mies = zakresI(r, a, b);
    t.push(`W ${rok} roku ${co} i pauzował ${ileL(mies, "miesiąc", "miesiące", "miesięcy")}.`);
    t.push(wez(r, ["Rehabilitację opłacił częściowo z własnej kieszeni.", "Mówi, że wtedy pierwszy raz pomyślał o końcu kariery.", "Wrócił silniejszy — od tamtej pory nie odpuszcza ćwiczeń prewencyjnych.", "Do dziś przed każdym treningiem robi swój zestaw ćwiczeń na kolano."]));
  } else if (kot.w >= 18) {
    t.push(`Poważniejszych urazów dotąd unikał — najdłużej, ${ileL(zakresI(r, 2, 6), "tydzień", "tygodnie", "tygodni")}, pauzował z powodu ${wez(r, URAZY_LEKKIE)}.`);
  }
  if (z.urazy && z.urazy > 0) t.push(`W trakcie gry: ${ileL(z.urazy, "uraz", "urazy", "urazów")} w karierze${(z.podatnosc ?? 1) >= 1.25 ? " — sztab trzyma rękę na pulsie" : ""}.`);
  return t.length ? { klucz: "zdrowie", ikona: "🩹", tytul: "Zdrowie", tekst: t } : null;
}

const WOJ_PRZYM: Record<string, string> = {
  "małopolskie": "Małopolska", "pomorskie": "Pomorska", "zachodniopomorskie": "Zachodniopomorska", "kujawsko-pomorskie": "Kujawsko-Pomorska",
  "wielkopolskie": "Wielkopolska", "świętokrzyskie": "Świętokrzyska", "podkarpackie": "Podkarpacka", "lubelskie": "Lubelska", "mazowieckie": "Mazowiecka",
  "łódzkie": "Łódzka", "podlaskie": "Podlaska", "warmińsko-mazurskie": "Warmińsko-Mazurska", "dolnośląskie": "Dolnośląska", "lubuskie": "Lubuska",
  "opolskie": "Opolska", "śląskie": "Śląska",
};
const AG_TYP = ["Agencja Menedżerska", "Agencja Piłkarska", "Kancelaria Sportowa", "Grupa Menedżerska", "Agencja Sportowa"];
const AG_NAZWA = ["Długi Słupek", "Linia Boczna", "Pole Karne", "Szesnastka", "Krótki Róg", "Druga Linia", "Biała Kreda", "Złota Murawa", "Środek Pola",
  "Wolny Pas", "Trzecia Tercja", "Stały Fragment", "Prostopadła", "Na Dobieg", "Kreda i Murawa", "Pełna Szesnastka", "Dalekie Podanie", "Zza Pola Karnego", "Okienko"];
/** Wymyślona agencja (kompozycyjna, regionalna) — nigdy prawdziwa. */
export function wymyslonaAgencja(ziarno: string, woj?: string): string {
  const r = losDna(haszDna(`agencja|${ziarno}`));
  const typ = wez(r, AG_TYP), nazwa = wez(r, AG_NAZWA);
  const reg = woj && WOJ_PRZYM[woj] && r() < 0.55 ? `${WOJ_PRZYM[woj]} ` : "";
  return `${reg}${typ} „${nazwa}”`;
}
const AGENCJA_ANG = /\b(Sports?|Football|Management|Agency|Talent|Partners|Group|Elite|Apex|Vertex|Prime|Pro|Global|Star|Vision|United|Core|Summit|Atlas|Legacy|Premier|Top|Match|Goal|Pivot|Icon|Orbit|Vantage|Catalyst)\b/;
const REALNI = new Set([...AGENCI_REAL, ...AGENCJE_REAL]);

function sekcjaAgent(s: StanGry, z: Zawodnik, kot: KotwicaBio): SekcjaBio | null {
  const r = losB(kot.x, "agent");
  const t: string[] = [];
  const k = z.klubId ? s.kluby[z.klubId] : undefined;
  const woj = k ? wojKlubu(k) : kot.wj;
  if (z.agent) {
    if (REALNI.has(z.agent)) t.push(`Reprezentuje go: ${z.agent}.`); // prawdziwa agencja/osoba — bez dopowiadania czegokolwiek
    else if (/^[A-ZŁŚŻŹĆ][a-ząćęłńóśźż]+ [A-ZŁŚŻŹĆ][a-ząćęłńóśźż-]+$/.test(z.agent) && !AGENCJA_ANG.test(z.agent)) {
      t.push(`Jego sprawami zajmuje się ${z.agent} (${profilAgenta(z.agent).agencja}).`); // ta sama agencja co na rynku (generatorRynku)
      t.push(wez(r, ["Agencja prowadzi głównie zawodników z regionu i kilku trenerów.", "Agent zna wszystkich prezesów w okolicy — i każdy prezes zna jego numer.", "Agent bywa na meczach rzadko, ale zawsze wtedy, gdy na trybunach jest skaut.", "Z agentem zna się jeszcze ze szkoły — współpraca bardziej na zaufanie niż na papierze."]));
    } else t.push(`Reprezentuje go agencja ${z.agent}.`);
  } else if (z.kontraktTyp !== "zawodowy") {
    t.push(wez(r, ["Agenta nie ma — umowę z klubem negocjował sam, przy kawie z prezesem.", "Bez agenta. W sprawach kontraktu pomaga mu ojciec.", "Bez agenta — „u nas umowa to uścisk ręki i słowo prezesa”.", "Agenta nie potrzebuje: kolega z drużyny, który studiuje prawo, przegląda mu umowy."]));
  } else t.push("Obecnie bez agenta — sam rozmawia z klubem.");
  return { klucz: "agent", ikona: "🤝", tytul: "Agent", tekst: t };
}

/** Charakter spójny z ukrytymi cechami osobowości (umiejętności ukryte) i cechami specjalnymi zawodnika. */
function sekcjaCharakter(s: StanGry, z: Zawodnik, kot: KotwicaBio): SekcjaBio | null {
  const r = losB(kot.x, "char");
  const cechy = z.cechy ?? [];
  const kand: [number, string][] = [];
  const u = (k: Parameters<typeof um>[1]) => um(z, k);
  const prof = u("prof"), amb = u("ambic"), loj = u("lojal"), temp = u("temper"), pres = u("presja"), sport = u("sport"), przyw = u("przyw");
  const dodaj = (v: number, wys: string[], nis: string[]) => { if (v >= 66) kand.push([v - 50, wez(r, wys)]); else if (v <= 34) kand.push([50 - v, wez(r, nis)]); };
  dodaj(prof, ["Pierwszy przychodzi na trening, ostatni wychodzi z siłowni.", "Profesjonalista: dieta, sen, rozciąganie — wszystko ma rozpisane.", "Sam dokłada sobie treningi biegowe w dni wolne."], ["Za siłownią nie przepada; zdarza mu się wpaść na trening w ostatniej chwili.", "Trenerzy powtarzają, że z jego talentem mógłby więcej, gdyby bardziej o siebie dbał.", "Lubi dobrze zjeść — dietetyk klubowy ma z nim ciężkie życie."]);
  dodaj(amb, ["Głośno mówi, że chce zagrać wyżej.", "Ma plan: co sezon krok w górę.", "Wiesza sobie w szafce cele na sezon — i rozlicza się z nich."], ["Dobrze mu tam, gdzie jest — piłka ma być przyjemnością.", "Nie goni za karierą; ważniejsze są dla niego spokój i rodzina."]);
  dodaj(loj, ["Przywiązany do klubu — kilka razy odmawiał przenosin.", "O klubie mówi „my”, nawet w złych chwilach."], ["Nie ukrywa, że słucha ofert.", "Lojalność? „Liczy się to, co na papierze” — mówi otwarcie."]);
  dodaj(temp, ["Spokojny, rzadko daje się sprowokować.", "Na boisku chłodna głowa — kartki zbiera rzadko."], ["Porywczy — z sędziami dyskutuje częściej, niż powinien.", "Wybuchowy: potrafi się zagotować po jednym faulu."]);
  dodaj(pres, ["Nie boi się brać piłki w trudnych momentach; chętnie podchodzi do karnych.", "Im większa stawka, tym lepiej gra."], ["Pod presją potrafi się spalić — w ważnych meczach gra nerwowo.", "Przed dużymi meczami nie może spać."]);
  dodaj(sport, ["Fair play to dla niego świętość — pierwszy podaje rękę rywalowi.", "Sędziowie lubią go za spokój i szacunek."], ["Potrafi „pomóc sobie” na boisku — rywale za nim nie przepadają.", "Lubi prowokować rywali słownie."]);
  if (cechy.includes("lider") || przyw >= 72) kand.push([30, wez(r, ["W szatni ma posłuch — gdy mówi, wszyscy słuchają.", "Naturalny lider: to on zbiera zespół w kółko przed meczem."])]);
  if (cechy.includes("niespokojny")) kand.push([20, "Niespokojny duch — trudno mu długo usiedzieć w jednym miejscu."]);
  if (cechy.includes("nerwowy")) kand.push([18, "Nerwowy w grze — kartki to jego słaby punkt."]);
  kand.sort((a, b) => b[0] - a[0]);
  const t = kand.slice(0, 3).map((x) => x[1]);
  // humor / rola w szatni (z ziarna — nie zależy od cech meczowych)
  if (czy(r, 0.55)) t.push(wez(r, ["W szatni odpowiada za muzykę.", "Szatniowy żartowniś — nikt nie jest bezpieczny.", "Raczej cichy, ale jak już coś powie, cała szatnia leży.", "Pilnuje kasy drużynowej i kar za spóźnienia.", "Organizuje drużynowe wyjścia na kręgle."]));
  if (!t.length) t.push("Typ zawodnika „bez historii” — robi swoje i nie rzuca się w oczy.");
  return { klucz: "charakter", ikona: "🧠", tytul: "Charakter", tekst: t };
}

const ZUZEL: [number, number][] = [[53.01, 18.6], [52.73, 15.24], [51.84, 16.57], [53.12, 18.0], [53.48, 18.75], [51.94, 15.5], [50.81, 19.12], [50.1, 18.55], [50.01, 20.99], [50.04, 22.0], [49.69, 21.77], [51.25, 22.57], [51.11, 17.03], [50.67, 17.93], [51.65, 17.81], [52.54, 17.6], [53.15, 16.74], [54.35, 18.65], [51.61, 16.86]];

function sekcjaCiekawostki(s: StanGry, z: Zawodnik, kot: KotwicaBio, ix: IndeksMiejsc | null, realny: boolean): SekcjaBio | null {
  const r = losB(kot.x, "ciek");
  const kand: string[] = [];
  const poz = z.pozS ? ETYKIETA_POZ[z.pozS] : null;
  if (z.noga === "lewa") kand.push(wez(r, ["Lewonożny — w drużynie to rzadkość, trenerzy to cenią.", "Gra lewą nogą; prawa „służy do wsiadania do autobusu”."]));
  if (z.noga === "obie") kand.push("Gra obiema nogami równie dobrze — przy rzutach wolnych rywale nie wiedzą, z której strony się ustawić.");
  if (z.pozycjeDodatkowe?.length) kand.push(`W razie potrzeby gra też jako ${z.pozycjeDodatkowe.map((p) => ETYKIETA_POZ[p].toLowerCase()).join(" albo ")}.`);
  if (z.wzrost && z.wzrost >= 192 && z.poz !== "BR") kand.push(`Ma ${z.wzrost} cm wzrostu — przy stałych fragmentach zawsze idzie pod bramkę rywala.`);
  if (z.wzrost && z.wzrost <= 170) kand.push(`Ma tylko ${z.wzrost} cm, ale nadrabia zwrotnością.`);
  if (um(z, "szyb") >= 75 && z.poz !== "BR") kand.push("W testach szybkościowych zawsze jest w czołówce drużyny.");
  if (um(z, "wolne") >= 72) kand.push("Specjalista od rzutów wolnych — po treningach zostaje, by „postrzelać” jeszcze kwadrans.");
  if (um(z, "glow") >= 75 && z.poz !== "BR") kand.push("Gra głową to jego znak firmowy.");
  if (z.poz === "BR" && um(z, "nogi") >= 65) kand.push("Bramkarz, który gra nogami jak pomocnik — trenerzy lubią zaczynać od niego akcje.");
  if ((z.meczeKariera ?? 0) >= 300) kand.push(`Ma na koncie już ponad ${Math.floor((z.meczeKariera ?? 0) / 100) * 100} meczów w karierze.`);
  if (poz && z.wiek >= 30 && realny) kand.push(`Doświadczony zawodnik na pozycji: ${poz.toLowerCase()}.`);
  if (!realny) {
    if (z.numer > 0 && czy(r, 0.5)) kand.push(`Gra z numerem ${z.numer} — ${wez(r, ["bo z nim wygrał pierwszy turniej w orlikach", "bo był wolny, a on nie jest przesądny", "na cześć ulubionego piłkarza z dzieciństwa", "bo taki numer miał jego ojciec", "bo to data urodzin mamy"])}.`);
    const hobby: string[] = ["W wolnym czasie wędkuje — najlepiej mu się myśli nad wodą.", "Majsterkuje przy starym motocyklu.", "Gra w szachy przez internet — podobno na całkiem niezłym poziomie.", "W szatni słynie z domowego sernika.", "Gra na gitarze; raz zagrał na weselu kolegi z drużyny.", "Zbiera stare programy meczowe i szaliki.", "Biega z psem po lesie — nawet w dzień po meczu.", "Wieczorami gra w piłkarskie gry na konsoli — w szatni nie ma z nim szans.", "Jesienią chodzi na grzyby i przywozi koszami do szatni.", "Dużo czyta — w autokarze na wyjazd zawsze z książką.", "Fan kryminałów i seriali dokumentalnych o piłce."];
    const dom = kot.m && ix ? ix.poNazwie.get(kot.m) : undefined;
    if (dom?.lat) {
      if (ZUZEL.some(([a, b]) => km(dom, { lat: a, lon: b }) < 45)) hobby.push("Wielki kibic żużla — jeśli nie ma meczu, w niedzielę jest na stadionie żużlowym.");
      if (dom.lat > 54.2) hobby.push("Latem żegluje po Zatoce albo łowi ryby na Bałtyku.");
      if (dom.lat < 49.75 && dom.lon > 19 && dom.lon < 21.3) hobby.push("Zimą jeździ na nartach — klub woli o tym nie wiedzieć.");
      if (kot.wj === "warmińsko-mazurskie") hobby.push("Każde wakacje spędza na kajaku na mazurskich jeziorach.");
      if (kot.wj === "śląskie") hobby.push("Po dziadku przejął gołębie — hoduje je do dziś.");
    }
    if (!polak(z)) hobby.push("W polskiej kuchni zakochał się od pierwszego pieroga.", "Uczy kolegów z drużyny swojej muzyki — w autokarze leci jego playlista.");
    const h = wez(r, hobby);
    // spójność z rozmowami: pasja z charakteru osoby (generatorRozmow/pasje — te same tematy rozmów w grze)
    kand.push(zdaniePasjiBio(z.dna ?? dnaOsoby("zawodnik", z.id), infoZKotwicy(kot, polak(z))) ?? h);
  }
  if (!kand.length) return null;
  // stałe tasowanie z ziarna — 2–3 ciekawostki
  const t = kand.map((x) => [r(), x] as const).sort((a, b) => a[0] - b[0]).slice(0, realny ? 3 : 2 + (r() < 0.5 ? 1 : 0)).map((x) => x[1]);
  return { klucz: "ciekawostki", ikona: "💡", tytul: realny ? "Na boisku" : "Ciekawostki", tekst: t };
}

function sekcjaPlotki(s: StanGry, z: Zawodnik, kot: KotwicaBio): SekcjaBio | null {
  const r = losB(kot.x, `plotki|${s.sezon}`); // plotki zmieniają się co sezon
  const k = z.klubId ? s.kluby[z.klubId] : undefined;
  const t: string[] = [];
  if (!czy(r, 0.7)) return null;
  const kand: string[] = [];
  if (k && z.umiej >= 1) {
    const wyzej = Object.values(s.kluby).filter((c) => c.poziom === k.poziom - 1 && !c.rezerwaDla && wojKlubu(c) === wojKlubu(k));
    const lepszy = z.potencjal >= z.umiej + 6 || (z.forma ?? 0) >= 2;
    if (wyzej.length && lepszy) kand.push(`Na jednym z ostatnich meczów podobno widziano kogoś z klubu ${wez(r, wyzej).nazwa}.`);
  }
  if (z.prosiOTransfer) kand.push("W kuluarach mówi się, że ma dość i szuka nowego klubu.");
  if ((z.morale ?? 60) < 35) kand.push("Podobno ostatnio nie rozmawia z nikim w szatni.");
  if (z.wiek >= 33) kand.push("Krąży plotka, że to jego ostatni sezon — sam zbywa to śmiechem.");
  if (z.kontraktTyp !== "zawodowy" && polak(z)) kand.push(wez(r, ["Po mieście krąży plotka, że otwiera z bratem myjnię samochodową.", "Ponoć dostał propozycję pracy za granicą i bije się z myślami.", "Mówi się, że prezes obiecał mu pracę w firmie sponsora."]));
  kand.push(wez(r, ["Ponoć ma dostać opaskę kapitana, gdy obecny skończy karierę.", "Słychać, że w przerwie zimowej chce zmienić fryzurę na „szczęśliwą” sprzed lat.", "Podobno to on stoi za anonimowym profilem z memami o drużynie.", "Mówi się, że trener chce przestawić go na inną pozycję."]));
  t.push(`${wez(r, kand)} (niepotwierdzone)`);
  return { klucz: "plotki", ikona: "🗣", tytul: "Plotki", tekst: t };
}

function sekcjaZycie(z: Zawodnik, kot: KotwicaBio): SekcjaBio | null {
  const w = kot.z ?? [];
  if (!w.length) return null;
  const t = [...w].reverse().slice(0, 8).map(([d, kod, arg]) => `${d.slice(8, 10)}.${d.slice(5, 7)}.${d.slice(0, 4)} — ${(OPIS_ZYCIA[kod] ?? (() => kod))(z, arg)}`);
  return { klucz: "zycie", ikona: "📅", tytul: "Z życia (w trakcie gry)", tekst: t };
}

// ——— prawdziwi zawodnicy: wyłącznie neutralne, nieosobiste elementy ———
function biografiaRealna(s: StanGry, z: Zawodnik, kot: KotwicaBio): Biografia {
  const sekcje: SekcjaBio[] = [];
  const kar = z.kariera ?? [];
  const t: string[] = [];
  if (kar.length) {
    // spójna ścieżka (generatorKarier/sciezka.ts): wypożyczenia przy klubie-właścicielu, rezerwy w ramach klubu, sumy bez dublowania
    t.push(...opisSciezki(kar, { juniorzy: klubyJuniorskie(z).map((j) => j[0]), biezacy: { mecze: z.mecze, gole: z.gole }, bramkarz: z.poz === "BR" }));
  } else t.push("Brak danych o wcześniejszych klubach.");
  sekcje.push({ klucz: "droga", ikona: "🛤", tytul: "Ścieżka klubowa", tekst: t });
  if (z.kadry?.length) sekcje.push({ klucz: "kadra", ikona: "🏟", tytul: "Reprezentacje", tekst: z.kadry.map((k) => `${k.druzyna}: ${ileL(k.mecze, "mecz", "mecze", "meczów")}${z.poz !== "BR" && k.gole ? `, ${ileL(k.gole, "gol", "gole", "goli")}` : ""}${k.debiut ? `; debiut ${k.debiut.replace(/ vs (.+)$/, " (rywal: $1)")}` : ""}${k.turnieje?.length ? `; turnieje: ${k.turnieje.join(", ")}` : ""}.`) });
  const c = sekcjaCiekawostki(s, z, kot, null, true);
  if (c) sekcje.push(c);
  sekcje.push({ klucz: "uwaga", ikona: "ℹ️", tytul: "Informacja", tekst: ["Prawdziwy zawodnik — pokazujemy tylko dane sportowe. Gra nie dopisuje mu życiorysu prywatnego."] });
  const poz = z.pozS ? ETYKIETA_POZ[z.pozS].toLowerCase() : "zawodnik";
  return { realny: true, sekcje, zajawka: `${pierwszaDuza(poz)}${kar.length > 1 ? `, w karierze ${ileL(kar.length, "klub", "kluby", "klubów")}` : ""}.` };
}

/** Pełna biografia zawodnika do wyświetlenia (nie zmienia stanu gry). */
export function biografiaZawodnika(s: StanGry, z: Zawodnik, ix?: IndeksMiejsc): Biografia {
  const kot = z.bio ?? utworzKotwice(s, z, ix ??= indeksMiejsc(s));
  if (z.realny) return biografiaRealna(s, z, kot);
  ix ??= indeksMiejsc(s);
  const sekcje = [
    sekcjaPochodzenie(s, z, kot, ix), (z.tal ? sekcjaTalentu(s, z) : null) ?? sekcjaJuniorzy(s, z, kot), sekcjaDroga(s, z, kot), sekcjaPozaBoiskiem(s, z, kot),
    sekcjaRodzina(s, z, kot), sekcjaZdrowie(s, z, kot), sekcjaAgent(s, z, kot), sekcjaCharakter(s, z, kot),
    sekcjaCiekawostki(s, z, kot, ix, false), sekcjaPlotki(s, z, kot), sekcjaZycie(z, kot),
  ].filter((x): x is SekcjaBio => !!x && x.tekst.length > 0);
  const p = sekcje.find((x) => x.klucz === "pochodzenie")?.tekst[0];
  const j = sekcje.find((x) => x.klucz === "juniorzy")?.tekst[0];
  return { realny: false, sekcje, zajawka: [p, j].filter(Boolean).join(" ") };
}
