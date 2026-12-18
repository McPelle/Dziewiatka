// Sędziowie UEFA w pucharach europejskich (LM / LE / LK — od eliminacji do finału) i delegacje polskich sędziów za granicę.
//
// ŹRÓDŁA (zrodla.ts): kategorie sędziów UEFA na I połowę sezonu 2026/27 — okólnik UEFA nr 34/2026 (8.06.2026, stan na 1.07.2026,
// 291 sędziów: 35 Elite, 61 First, 195 Second); zespoły sędziowskie (asystenci) i VAR z MŚ 2026 — strona „2026 FIFA World Cup
// officials”; terminy LM 2026/27 — uefa.com („2026/27 Champions League: teams, dates, draws, format, final”); VAR: uefa.com 2023
// („Use of VAR to expand…”: LM i LE — od I rundy eliminacji w cyklu 2024–27, LK — od rundy play-off).
//
// ZASADY: neutralność — sędzia (i cały zespół) z kraju innego niż obie drużyny; zespół z jednej federacji (sędzia, 2 asystentów,
// 4. sędzia, VAR, AVAR — praktyka UEFA w rozgrywkach klubowych; 4. sędzia i VAR — inni sędziowie tej federacji z listy UEFA).
// MODEL GRY (oznaczony): przydział kategorii do faz (Elite — faza pucharowa LM i finały; First — faza ligowa LE/LK, eliminacje LM;
// Second — eliminacje LE/LK), wykluczenie sędziów z Rosji (rosyjskie drużyny zawieszone przez UEFA od 28.02.2022), dni LE/LK
// = czwartek tygodnia meczów LM. Asystenci spoza zespołów z MŚ 2026 nie są publikowani imiennie — gra generuje ich (DNA)
// z oznaczeniem „gen.”; polskich asystentów i VAR bierze z list KS PZPN (status FIFA).
import type { SedziaUefa, KategoriaUefa } from "../../data/sedziowieUefa";
import { KS_PZPN } from "../../data/sedziowieKs";
import { narodowoscKraju } from "../../data/narodowosci";
import { EURO_NIZSZE, EURO_SREDNIE, EURO_TOP } from "../../data/europa-kluby";
import { dnaOsoby, haszDna } from "../dna";
import { idTwarzySedziego } from "../../data/twarzeRealne";
import type { StanGry, Wynik } from "../types";
import { imieINazwisko } from "../odmiana";

type Dane = typeof import("../../data/sedziowieUefa");
type DaneZespolow = typeof import("../../data/sedziowieUefaZespoly");
let D: Dane | null = null;
/** P9/pkt 43: prawdziwe zespoły sędziowskie UEFA (obsady meczów LM/LE/LK) i pule osób w rolach wg federacji — moduł ocalony */
let Z: DaneZespolow | null = null;
let obietnica: Promise<void> | null = null;
/** Wczytuje listy UEFA (raz; leniwie — osobny kawałek paczki). Zespoły (P9) — drugi kawałek; brak = dotychczasowa obsada. */
export function wczytajSedziowUefa(): Promise<void> {
  if (D) return Promise.resolve();
  return (obietnica ??= Promise.all([import("../../data/sedziowieUefa"), import("../../data/sedziowieUefaZespoly").catch(() => null)])
    .then(([m, z]) => { D = m; Z = z; }, () => { obietnica = null; }));
}
/** P9: czy prawdziwe zespoły UEFA są wczytane (tester, parytet). */
export const zespolyUefaWczytane = () => Z !== null;
type RolaZespolu = "as" | "czwarty" | "var" | "avar";
/** „Imię|Nazwisko|KOD[|K]” → osoba z danych zespołów UEFA. */
const zWpisu = (w: string) => { const [imie, nazwisko, kod] = w.split("|"); return { imie, nazwisko, kod }; };
export const sedziowieUefaWczytani = () => D !== null;
void wczytajSedziowUefa();

export type RozgrywkiUefa = "LM" | "LE" | "LK";
export type FazaUefa = "kwal" | "playoff" | "liga" | "ko" | "final";
export interface OsobaUefa { imie: string; nazwisko: string; kraj: string; dna: number; real: boolean; kat?: KategoriaUefa;
  /** pkt 42 (P5/P8): id twarzy z wzoru (parametry ze skanera zdjęcia na wolnej licencji — samego zdjęcia w grze nie ma; data/twarzeRealne); brak / null — twarz generowana z `dna` */ twarzZdjecieId?: string | null;
  /** P5/pkt 57: funkcja w zespole (dane o osobie — z listy: sędzia / asystent / VAR) */ funkcja?: "sędzia" | "asystent" | "VAR";
  /** P5/pkt 57: data / rok urodzenia i rok wpisu na listę FIFA — tylko ze źródła oficjalnego lub Wikidata; brak — null (LUKI_P5) */
  urodzony?: string | null; fifaOd?: number | null;
  /** P5/pkt 57: osoba nieopublikowana imiennie (brak oficjalnej listy) — bez zmyślonego nazwiska */ anonim?: boolean }
export interface ObsadaUefa {
  glowny: OsobaUefa; asystenci: [OsobaUefa, OsobaUefa]; czwarty: OsobaUefa; varSedzia?: OsobaUefa; avarSedzia?: OsobaUefa;
  kraj: string; var: boolean; opis: string; wynik: NonNullable<Wynik["sedzia"]>;
}

const NAZWA: Record<RozgrywkiUefa, string> = { LM: "Liga Mistrzów", LE: "Liga Europy", LK: "Liga Konferencji" };
/** Faza z nazwy etapu (engine/europa.ts): „2. runda eliminacji”, „Runda play-off eliminacji”, „Faza ligowa”, „1/8 finału”, „FINAŁ”. */
export function fazaUefa(nazwa: string): FazaUefa {
  const n = nazwa.toLowerCase();
  if (/finał$|^finał|final$/.test(n) && !/1\/|ćwierć|pół/.test(n)) return "final";
  if (/eliminac|kwalif/.test(n)) return /play-off/.test(n) ? "playoff" : "kwal";
  if (/ligow/.test(n)) return "liga";
  return "ko";
}
/** Kategorie, z których UEFA wyznacza sędziego (MODEL GRY — UEFA nie publikuje reguły; Elite = faza pucharowa LM). */
function kategorie(r: RozgrywkiUefa, f: FazaUefa): KategoriaUefa[] {
  if (f === "final") return r === "LK" ? ["Elite", "First"] : ["Elite"];
  if (r === "LM") return f === "ko" ? ["Elite"] : f === "liga" ? ["Elite", "Elite", "First"] : f === "playoff" ? ["Elite", "First"] : ["First", "Second"];
  if (r === "LE") return f === "ko" ? ["Elite", "First"] : f === "liga" ? ["First", "Elite"] : ["Second", "First"];
  return f === "ko" ? ["First", "Elite"] : f === "liga" ? ["First", "Second"] : ["Second"];
}
/** VAR: LM i LE od I rundy eliminacji, LK od rundy play-off (uefa.com 2023, cykl 2024–27). */
export const varWMeczuUefa = (r: RozgrywkiUefa, f: FazaUefa) => r !== "LK" || f !== "kwal";

const bezPl = (x: string) => x.normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/ł/g, "l").replace(/Ł/g, "L").toLowerCase();
/** Polski sędzia z listy UEFA → zapis z polskimi znakami (listy KS PZPN). */
function poPolsku(o: Pick<SedziaUefa, "imie" | "nazwisko" | "kraj">): { imie: string; nazwisko: string } {
  if (o.kraj !== "POL") return o;
  for (const l of Object.values(KS_PZPN)) for (const r of Object.values(l)) { const x = r.find((y) => bezPl(y.nazwisko) === bezPl(o.nazwisko) && bezPl(y.imie) === bezPl(o.imie)); if (x) return x; }
  return o;
}
/** P4/pkt 57b: data urodzenia i rok wpisu na listę FIFA (Wikidane, przez dane list) — klucz „KOD|imię nazwisko” bez znaków
 *  diakrytycznych (polscy sędziowie mają w grze zapis z polskimi znakami). Brak w danych — null (bez zgadywania). */
let INDEKS_OSOB: Map<string, { urodzony: string | null; fifaOd: number | null }> | null = null;
export function daneOsobyUefa(imie: string, nazwisko: string, kraj: string): { urodzony: string | null; fifaOd: number | null } {
  if (!D) return { urodzony: null, fifaOd: null };
  const kl = (kod: string, n: string) => `${kod}|${bezPl(n).replace(/[^a-z]/g, "")}`;
  if (!INDEKS_OSOB) {
    INDEKS_OSOB = new Map();
    for (const [k, v] of Object.entries(D.DANE_OSOB_UEFA ?? {})) { const [kod, n] = k.split("|"); INDEKS_OSOB.set(kl(kod, n), v); }
    for (const x of D.SEDZIOWIE_UEFA) INDEKS_OSOB.set(kl(x.kraj, `${x.imie} ${x.nazwisko}`), { urodzony: x.urodzony ?? null, fifaOd: x.fifaOd ?? null });
  }
  const kod = D.KRAJE_UEFA[kraj] ? kraj : Object.keys(D.KRAJE_UEFA).find((k) => D!.KRAJE_UEFA[k] === kraj) ?? kraj;
  return INDEKS_OSOB.get(kl(kod, `${imie} ${nazwisko}`)) ?? { urodzony: null, fifaOd: null };
}
/** P15 (pkt 42): polski sędzia z list KS PZPN to TA SAMA osoba w Ekstraklasie i w pucharach — to samo DNA co w obsadzie
 *  krajowej (`obsada.osobaRealna`: „imię nazwisko|centralny”), więc i ta sama twarz z wzoru (data/twarzeRealne, jeden silnik). */
let KS_OSOBY: Set<string> | null = null;
const zKsPzpn = (o: { imie: string; nazwisko: string }) => {
  if (!KS_OSOBY) { KS_OSOBY = new Set(); for (const l of Object.values(KS_PZPN)) for (const r of Object.values(l)) for (const x of r) KS_OSOBY.add(`${x.imie} ${x.nazwisko}`); }
  return KS_OSOBY.has(`${o.imie} ${o.nazwisko}`);
};
const osoba = (o: { imie: string; nazwisko: string }, kraj: string, kat?: KategoriaUefa): OsobaUefa => {
  const pl = kraj === "Polska" && zKsPzpn(o);
  const dna = dnaOsoby("sedzia", pl ? `${o.imie} ${o.nazwisko}|centralny` : `${o.imie} ${o.nazwisko}|uefa:${kraj}`);
  const twarz = pl ? idTwarzySedziego(dna) : null;
  return { imie: o.imie, nazwisko: o.nazwisko, kraj, kat, real: true, dna, ...(twarz ? { twarzZdjecieId: twarz } : {}), ...daneOsobyUefa(o.imie, o.nazwisko, kraj) };
};
const PODOBNY: Record<string, string> = { Szkocja: "Anglia", Irlandia: "Anglia", "Irlandia Północna": "Anglia", Walia: "Anglia", Gibraltar: "Anglia", Malta: "Włochy", Andora: "Hiszpania", "San Marino": "Włochy", Luksemburg: "Niemcy", Liechtenstein: "Niemcy", "Wyspy Owcze": "Dania", Kazachstan: "Ukraina", Izrael: "Turcja", Cypr: "Grecja", Mołdawia: "Rumunia" };
/** Asystent bez publicznej listy — osoba GENEROWANA (DNA), oznaczona „gen.”: imię i nazwisko złożone z imion i nazwisk
 *  RÓŻNYCH sędziów tej federacji z listy UEFA (typowe dla kraju; nigdy pełne imię i nazwisko prawdziwej osoby);
 *  kraj z 1 sędzią na liście — pula kraju podobnego, a gdy i tej brak — dane narodowości gry. */
export function generowanySedziaUefa(kraj: string, klucz: string): OsobaUefa { return generowany(kraj, klucz); }
function generowany(kraj: string, klucz: string): OsobaUefa {
  const h = haszDna(`asystent-uefa:${kraj}:${klucz}`);
  const kod = (k: string) => Object.entries(D!.KRAJE_UEFA).find(([, n]) => n === k)?.[0];
  const pula = (k: string) => D!.SEDZIOWIE_UEFA.filter((x) => x.kraj === kod(k));
  let p = pula(kraj); if (p.length < 2) p = p.concat(pula(PODOBNY[kraj] ?? ""));
  const realne = new Set(D!.SEDZIOWIE_UEFA.map((x) => `${x.imie} ${x.nazwisko}`));
  if (p.length >= 2) {
    for (let i = 0; i < 8; i++) {
      const a = p[(h + i * 7) % p.length], b = p[((h >>> 8) + i * 13 + 1) % p.length];
      if (a === b) continue;
      const imie = a.imie.split(" ")[0], nazwisko = b.nazwisko;
      if (!realne.has(`${imie} ${nazwisko}`)) return { imie, nazwisko, kraj, real: false, dna: dnaOsoby("sedzia", `uefa-gen:${kraj}:${klucz}`) };
    }
  }
  const ok = (x?: ReturnType<typeof narodowoscKraju>) => (x && x.imiona.length && x.nazwiska.length ? x : undefined);
  const n = ok(narodowoscKraju(kraj)) ?? ok(narodowoscKraju(PODOBNY[kraj] ?? "Niemcy")) ?? narodowoscKraju("Niemcy")!;
  return { imie: n.imiona[h % n.imiona.length], nazwisko: n.nazwiska[(h >>> 8) % n.nazwiska.length], kraj, real: false, dna: dnaOsoby("sedzia", `uefa-gen:${kraj}:${klucz}`) };
}

export const nazwaOsobyUefa = (o: OsobaUefa) => nazwaOs(o);
const nazwaOs = (o: OsobaUefa) => (o.anonim ? `${o.nazwisko} (${o.kraj}) — nazwisko nieopublikowane` : `${imieINazwisko(o)} (${o.kraj}${o.real ? "" : ", gen."})`);
/** P5/pkt 57: miejsce w zespole bez oficjalnej listy imiennej — bez nazwiska (zasada: tylko prawdziwe dane osób). */
export const anonimUefa = (kraj: string, rola: string): OsobaUefa => ({ imie: "", nazwisko: rola, kraj, real: false, anonim: true, dna: dnaOsoby("sedzia", `anonim:${kraj}:${rola}`) });

/**
 * Obsada meczu pucharu UEFA (deterministyczna z `klucz`). `krajDom`/`krajGosc` — kraje drużyn (nazwy jak w grze, np. „Polska”).
 * Gdy listy UEFA nie są jeszcze wczytane — undefined (wołający zostaje przy dotychczasowej obsadzie).
 */
export function obsadaUefa(o: { rozgrywki: RozgrywkiUefa; etap: string; krajDom: string; krajGosc: string; klucz: string; zajeci?: Set<string>;
  /** paczka P5 (mecze kadr): kategorie UEFA zamiast reguły pucharów, VAR wg rozgrywek kadr, nazwa rozgrywek do opisu */
  kategorie?: KategoriaUefa[]; varMeczu?: boolean; nazwa?: string;
  /** P5/pkt 57: tylko prawdziwe osoby — zamiast generowanych miejsce bez nazwiska (mecze kadr) */ tylkoRealni?: boolean }): ObsadaUefa | undefined {
  if (!D) return undefined;
  const faza = fazaUefa(o.etap);
  const kraje = D.KRAJE_UEFA;
  const krajKodu = (k: string) => kraje[k] ?? k;
  const wykl = new Set([o.krajDom, o.krajGosc, "Rosja"]); // neutralność + RUS (model)
  const kat = o.kategorie?.length ? o.kategorie : kategorie(o.rozgrywki, faza);
  const h = haszDna(`uefa:${o.rozgrywki}:${o.klucz}`);
  const katW = kat[h % kat.length];
  let pula = D.SEDZIOWIE_UEFA.filter((x) => x.kat === katW && !wykl.has(krajKodu(x.kraj)) && !o.zajeci?.has(`${x.imie} ${x.nazwisko}`));
  if (!pula.length) pula = D.SEDZIOWIE_UEFA.filter((x) => !wykl.has(krajKodu(x.kraj)));
  const g = pula[(h >>> 4) % pula.length];
  const kraj = krajKodu(g.kraj);
  const gp = poPolsku(g);
  const glowny = osoba(gp, kraj, g.kat);
  // zespół z tej samej federacji — bez powtórzeń osób
  const uzyte = new Set<string>([`${glowny.imie} ${glowny.nazwisko}`]);
  const wez = (x: OsobaUefa) => { uzyte.add(`${x.imie} ${x.nazwisko}`); return x; };
  const wolny = (x: { imie: string; nazwisko: string }) => !uzyte.has(`${x.imie} ${x.nazwisko}`) && !uzyte.has(`${poPolsku(x as SedziaUefa).imie} ${poPolsku(x as SedziaUefa).nazwisko}`);
  const nazwiskaZesp = () => new Set([...uzyte].map((n) => n.split(" ").slice(1).join(" ")));
  const ROLA: Record<string, string> = { "4": "4. sędzia", var: "sędzia VAR", avar: "asystent VAR", a1: "asystent", a2: "asystent" };
  const gen = (rola: string) => {
    if (o.tylkoRealni) return anonimUefa(krajKodu(g.kraj), ROLA[rola] ?? "asystent");
    for (let i = 0; i < 16; i++) { const x = generowany(kraj, `${o.klucz}:${rola}:${i}`); if (wolny(x) && !nazwiskaZesp().has(x.nazwisko)) return wez(x); }
    for (let i = 0; i < 12; i++) { const x = generowany(kraj, `${o.klucz}:${rola}:${i}`); if (wolny(x)) return wez(x); }
    return wez(generowany(kraj, `${o.klucz}:${rola}`));
  };
  const zNazwy = (n: string) => { const [i, ...r] = n.split(" "); return { imie: i, nazwisko: r.join(" ") }; };
  // P9/pkt 43: PRAWDZIWY zespół sędziego z obsad UEFA (najczęstsi asystenci, 4. sędziowie, VAR, AVAR — malejąco), potem osoby
  // wyznaczane przez UEFA w tej roli w federacji sędziego; dopiero gdy obu brak — dotychczasowe źródła i osoby generowane
  const zesp = Z?.ZESPOLY_UEFA[`${g.imie}|${g.nazwisko}|${g.kraj}`], pulaF = Z?.PULE_UEFA[g.kraj];
  const zZespolu = (rola: RolaZespolu, salt: number): OsobaUefa | undefined => {
    // tylko osoby federacji sędziego (zespół z jednej federacji — zasada gry, neutralność wobec obu drużyn)
    for (const w of zesp?.[rola] ?? []) { const x = zWpisu(w); if (x.kod !== g.kraj) continue; const pp = poPolsku({ ...x, kraj: x.kod }); if (wolny(pp) && wolny(x)) return wez(osoba(pp, krajKodu(x.kod))); }
    const p = (pulaF?.[rola] ?? []).map(zWpisu).filter((x) => wolny(x) && wolny(poPolsku({ ...x, kraj: x.kod })));
    if (!p.length) return undefined;
    const x = p[(h >>> salt) % p.length]; return wez(osoba(poPolsku({ ...x, kraj: x.kod }), krajKodu(x.kod)));
  };
  const rodacy = D.SEDZIOWIE_UEFA.filter((x) => x.kraj === g.kraj && x !== g);
  const zListy = (salt: number): OsobaUefa | undefined => { const w = rodacy.filter(wolny); if (!w.length) return undefined; const x = w[(h >>> salt) % w.length]; return wez(osoba(poPolsku(x), kraj, x.kat)); };
  const czwarty = zZespolu("czwarty", 9) ?? zListy(9) ?? gen("4");
  const jestVar = o.varMeczu ?? varWMeczuUefa(o.rozgrywki, faza);
  let varS: OsobaUefa | undefined, avarS: OsobaUefa | undefined;
  if (jestVar) { varS = zZespolu("var", 13); avarS = zZespolu("avar", 15); }
  if (jestVar && !varS) {
    if (g.kraj === "POL") {
      const v = KS_PZPN.ekstraklasa.glowni.concat(KS_PZPN.ekstraklasa.var).filter((x) => x.fifa === "VAR FIFA");
      const u = [...new Map(v.map((x) => [`${x.imie} ${x.nazwisko}`, x])).values()].filter(wolny);
      if (u.length) varS = wez(osoba(u[(h >>> 13) % u.length], kraj));
      const u2 = u.filter(wolny); if (u2.length && !avarS) avarS = wez(osoba(u2[(h >>> 15) % u2.length], kraj));
    } else {
      const msVar = D.VAR_UEFA_MS2026.filter((v) => v.kraj === g.kraj).map((v) => zNazwy(v.imieNazwisko)).filter(wolny);
      if (msVar.length) varS = wez(osoba(msVar[(h >>> 13) % msVar.length], kraj));
    }
  }
  if (jestVar) {
    varS ??= zListy(15) ?? gen("var");
    avarS ??= zListy(17) ?? gen("avar");
  }
  // asystenci na końcu: generowani nie dostają nazwisk osób już wybranych do zespołu
  const asystenci = ((): [OsobaUefa, OsobaUefa] => {
    if (g.asystenci?.length) { const a = g.asystenci.map((n) => wez(osoba(zNazwy(n), kraj))); return [a[0], a[1] ?? zZespolu("as", 7) ?? gen("a2")]; }
    if (zesp?.as.length) { const a1 = zZespolu("as", 7); if (a1) return [a1, zZespolu("as", 11) ?? gen("a2")]; }
    if (g.kraj === "POL") {
      const fifa = KS_PZPN.ekstraklasa.asystenci.filter((x) => x.fifa === "asystent FIFA" && wolny(x));
      const a1 = fifa[(h >>> 7) % fifa.length], reszta = fifa.filter((x) => x !== a1), a2 = reszta[(h >>> 11) % reszta.length];
      return [wez(osoba(a1, kraj)), wez(osoba(a2, kraj))];
    }
    const p1 = zZespolu("as", 7); return [p1 ?? gen("a1"), (p1 && zZespolu("as", 11)) || gen("a2")];
  })();
  const nazwaR = o.nazwa ?? NAZWA[o.rozgrywki];
  const opis = `${nazwaR} — ${o.etap}: sędzia kategorii ${g.kat} UEFA (${kraj})`;
  const wynik: NonNullable<Wynik["sedzia"]> = {
    glowny: nazwaOs(glowny), styl: "normalny", asystenci: asystenci.map(nazwaOs), techniczny: nazwaOs(czwarty),
    var: jestVar, avar: jestVar, varSedzia: varS ? nazwaOs(varS) : undefined, avarSedzia: avarS ? nazwaOs(avarS) : undefined,
    klasa: `sędzia UEFA (${g.kat}) — ${nazwaR}`, fifa: true, real: true, region: "międzynarodowy",
  };
  return { glowny, asystenci, czwarty, varSedzia: varS, avarSedzia: avarS, kraj, var: jestVar, opis, wynik };
}

/** Krótki opis obsady do ścieżki pucharu (engine/europa.ts: e.sciezka[].sedzia). */
/** P4/pkt 57b: „ur. 1984, na liście FIFA od 2014” — tylko z danych (Wikidane); brak obu — pusto. */
export function metrykaSedziego(o: OsobaUefa): string {
  const c = [o.urodzony ? `ur. ${o.urodzony.length === 10 ? o.urodzony.split("-").reverse().join(".") : o.urodzony}` : "", o.fifaOd ? `na liście FIFA od ${o.fifaOd}` : ""].filter(Boolean);
  return c.length ? ` [${c.join(", ")}]` : "";
}
export function opisObsadyUefa(o: ObsadaUefa): string {
  return `${nazwaOs(o.glowny)}${metrykaSedziego(o.glowny)} · asyst.: ${o.asystenci.map(nazwaOs).join(", ")} · 4.: ${nazwaOs(o.czwarty)}${o.varSedzia ? ` · VAR: ${nazwaOs(o.varSedzia)}` : ""}${o.avarSedzia ? ` · AVAR: ${nazwaOs(o.avarSedzia)}` : ""}`;
}

// ——— terminy LM 2026/27 (uefa.com) i delegacje polskich sędziów ———
const D26 = (m: number, d: number, r = 2026) => new Date(r, m - 1, d);
/** Dni meczowe LM 2026/27: [data, etap] (wtorek/środa; MD8 — jedna środa). Kolejne sezony — ten sam dzień tygodnia rok później (model). */
const TERMINY_LM_2026: [Date, string][] = [
  [D26(9, 8), "1. kolejka fazy ligowej"], [D26(10, 13), "2. kolejka fazy ligowej"], [D26(10, 20), "3. kolejka fazy ligowej"], [D26(11, 3), "4. kolejka fazy ligowej"],
  [D26(11, 24), "5. kolejka fazy ligowej"], [D26(12, 8), "6. kolejka fazy ligowej"], [D26(1, 19, 2027), "7. kolejka fazy ligowej"], [D26(1, 27, 2027), "8. kolejka fazy ligowej"],
  [D26(2, 16, 2027), "runda play-off fazy pucharowej (1. mecz)"], [D26(2, 23, 2027), "runda play-off fazy pucharowej (rewanż)"],
  [D26(3, 9, 2027), "1/8 finału (1. mecz)"], [D26(3, 16, 2027), "1/8 finału (rewanż)"], [D26(4, 6, 2027), "ćwierćfinał (1. mecz)"], [D26(4, 13, 2027), "ćwierćfinał (rewanż)"],
  [D26(4, 27, 2027), "półfinał (1. mecz)"], [D26(5, 4, 2027), "półfinał (rewanż)"], [D26(6, 5, 2027), "FINAŁ (Madryt, Estadio Metropolitano)"],
];
export function terminyLM(sezon: number): [Date, string][] {
  const r = sezon >= 2000 ? sezon : 2026 + sezon;
  if (r === 2026) return TERMINY_LM_2026;
  return TERMINY_LM_2026.map(([d, e]) => { const x = new Date(d); x.setFullYear(d.getFullYear() + (r - 2026)); while (x.getDay() !== d.getDay()) x.setDate(x.getDate() + 1); return [x, e.replace(/ \(Madryt.*\)/, "")] as [Date, string]; });
}
const KLUBY = [...EURO_TOP, ...EURO_SREDNIE, ...EURO_NIZSZE].filter((k) => k.kraj !== "Polska");
const dataPl = (d: Date) => `${d.getDate()}.${String(d.getMonth() + 1).padStart(2, "0")}`;

/** Delegacje polskich sędziów UEFA w danym dniu meczowym (deterministycznie). Puste, gdy listy niewczytane. */
export function delegacjePolakow(sezon: number, data: Date, etap: string): string[] {
  if (!D) return [];
  const polacy = D.SEDZIOWIE_UEFA.filter((x) => x.kraj === "POL");
  const ko = !/fazy ligowej/.test(etap);
  const wynik: string[] = [];
  const plan: [RozgrywkiUefa, KategoriaUefa[], number][] = ko ? [["LM", ["Elite"], 0.5], ["LE", ["First"], 0.3]] : [["LM", ["Elite"], 0.55], ["LE", ["First"], 0.45], ["LK", ["Second"], 0.35]];
  if (/FINAŁ/.test(etap)) return [];
  const zajeci = new Set<string>();
  for (const [r, kat, p] of plan) {
    const h = haszDna(`delegacja:${sezon}:${data.getTime()}:${r}`);
    if ((h % 1000) / 1000 >= p) continue;
    const kand = polacy.filter((x) => kat.includes(x.kat) && !zajeci.has(x.nazwisko));
    if (!kand.length) continue;
    const g = kand[(h >>> 10) % kand.length]; zajeci.add(g.nazwisko);
    // mecz: dwa realne kluby z różnych krajów (bez polskich), poziom wg rozgrywek
    const pula = r === "LM" ? KLUBY.filter((k) => (k as { sila?: number }).sila == null || ((k as { sila?: number }).sila ?? 0) >= 75) : KLUBY;
    const a = pula[(h >>> 3) % pula.length];
    const rest = pula.filter((k) => k.kraj !== a.kraj);
    const b = rest[(h >>> 13) % rest.length];
    const dzien = new Date(data); if (r !== "LM") dzien.setDate(dzien.getDate() + (data.getDay() === 2 ? 2 : 1)); // LE/LK — czwartek (model)
    const ob = obsadaUefa({ rozgrywki: r, etap: ko ? etap : "Faza ligowa", krajDom: a.kraj, krajGosc: b.kraj, klucz: `${sezon}:${data.getTime()}:${r}:pl` });
    const gl = poPolsku(g);
    const zespol = ob && ob.kraj === "Polska" ? ob : undefined;
    const pl = (o: OsobaUefa) => `${o.imie} ${o.nazwisko}`;
    const asy = zespol ? ` Asystenci: ${zespol.asystenci.map(pl).join(" i ")}; techniczny: ${pl(zespol.czwarty)}${zespol.varSedzia ? `; VAR: ${pl(zespol.varSedzia)}` : ""}.` : "";
    wynik.push(`🌍 ${imieINazwisko(gl)} (kategoria ${g.kat} UEFA) poprowadzi mecz ${r === "LM" ? "Ligi Mistrzów" : r === "LE" ? "Ligi Europy" : "Ligi Konferencji"}: ${a.nazwa} – ${b.nazwa} (${etap}, ${dataPl(dzien)}).${asy}`);
  }
  return wynik;
}

/** Wiadomości o delegacjach Polaków do `doDaty` (idempotentne — znacznik `k.uefaDo`; pierwszy raz: tylko ostatnie 8 dni). */
export function wiadomosciDelegacji(s: StanGry, k: { uefaDo?: number }, doDaty: Date, kolejka: number): number {
  if (!D) return 0;
  const od = k.uefaDo ?? doDaty.getTime() - 8 * 864e5;
  let n = 0;
  for (const [d, etap] of terminyLM(s.sezon)) {
    const t = d.getTime(); if (t <= od || t > doDaty.getTime()) continue;
    for (const tekst of delegacjePolakow(s.sezon, d, etap)) { s.wiadomosci.unshift({ sezon: s.sezon, kolejka, tekst }); n++; }
  }
  k.uefaDo = Math.max(od, doDaty.getTime());
  return n;
}
