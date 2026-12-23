// Obsada sędziowska meczu (główny + asystenci + techniczny, VAR/AVAR) — DETERMINISTYCZNA: ten sam mecz
// (sezon, kolejka, gospodarz, gość, rozgrywki) zawsze dostaje tę samą obsadę — w zapowiedzi, na żywo, w 3D i w wyniku.
//
// Skład wg rozgrywek — zasady ze źródłami w zasady.ts (Konwencja Sędziowska PZPN, zał. 5–6; Postanowienia PZPN do Przepisów Gry):
// • Ekstraklasa — REALNI z list KS PZPN: główny, 2 asystentów, techniczny, VAR, AVAR (VAR/AVAR w centrum VAR PZPN od 2026/27);
// • I liga — j.w. (VAR i AVAR); II liga — główny, 2 asystentów, techniczny;
// • III liga — REALNI sędziowie grupy TopAmator C (lista KS PZPN 2026/27) + 2 asystentów (lista III ligi ZPN / szczebla centralnego),
//   bez sędziego technicznego (zał. 6: brak ryczałtu technicznego w III lidze);
// • IV liga / V liga / okręgówka — kolegium ZPN: sędzia + 2 asystentów (prawdziwi z list kolegium, gdzie publiczne; reszta generowani);
// • klasa A / B / C — kolegium podokręgu; czasem tylko sędzia główny, wtedy 2 KLUBOWYCH asystentów (art. 6 pkt 10 Postanowień PZPN);
// • Puchar Polski: runda wstępna — sędzia + 2 asystentów; od 1/32 i Superpuchar — komplet z technicznym, VAR i AVAR.
// Kolejka ligowa jest obsadzana CAŁA naraz (przydzialKolejki): żaden sędzia nie prowadzi dwóch meczów tego samego dnia,
// sędzia główny szczebla centralnego nie pochodzi z ZPN żadnej z drużyn (gdy jest wybór), w ZPN — nie z miejscowości klubów.
// Rotacja: ten sam arbiter nie prowadzi Twojej drużyny częściej niż co 4 kolejki.
import { varWMeczu } from "../przepisyIfab/var";
import { dopKlubu, imieINazwisko } from "../odmiana";
import { dnaOsoby, plecZImienia } from "../dna";
import { idTwarzySedziego } from "../../data/twarzeRealne";
import { Los } from "../generatorSwiata/los";
import { KS_PZPN, type SedziaKs } from "../../data/sedziowieKs";
import { BLEDY_SAMEGO_SEDZIEGO, bledySpalonego, szczebelPoziomu, tylkoSedziaGlowny, type Szczebel } from "../obsadaSedziowska";
import { ZPN } from "../zpn";
import type { Klub, StanGry, Wynik } from "../types";
import { aktywni, daneZpnKadry, kadraSedziow, kolegium, podokregGracza, sredniaHist, trendSedziego } from "./kadra";
import { bazaKarnych, bazaKartek, profilMeczowy, stylZDna } from "./styl";
import { DOP_KLASY, type KlasaSedziego, type OsobaObsady, type ProfilMeczowy, type SedziaGen } from "./typy";
import { przyNowejGrze } from "../resetModulow";
import { rundaPP, skladObsady, type RundaPP, type SkladObsady } from "./zasady";
import { rnd } from "../losuj"; // P43: losowość meczu z ziarnem (poza meczem — Math.random)

export type WynikSedzia = NonNullable<Wynik["sedzia"]>;
export interface OpcjeObsady { puchar?: "polski" | "woj"; derby?: boolean; /** nazwa rundy pucharu (np. „1/16 finału”, „Superpuchar Polski”) */ runda?: string }
export interface ObsadaMeczu {
  wynik: WynikSedzia;
  glowny: OsobaObsady; asystenci: OsobaObsady[]; techniczny?: OsobaObsady; varSedzia?: OsobaObsady; avarSedzia?: OsobaObsady;
  profil: ProfilMeczowy;
  /** Zgodność wsteczna szybkiej symulacji (szczebel centralny): średnia dawnej tendencji z hasza nazwiska w tej puli
   *  (na niej skalibrowano kalibracja.ts) — średnia kartek ligi zostaje taka jak przed generatorem. */
  zgodnosc: number;
  spoleczni: boolean;     // ZPN delegował tylko głównego — chorągiewki trzymają KLUBOWI asystenci (po jednym z każdej drużyny)
  /** kluby, które wystawiły klubowych asystentów [gospodarz, gość] (tylko gdy spoleczni) */
  klubowi?: [string, string];
  poziom: number;
  klucz: string;
  szczebel: Szczebel;
  sklad: SkladObsady;
  /** dzień meczu w kolejce (konflikty obsad): 0 pt, 1 sob, 2 nd, 3 pn; 9 — środek tygodnia (puchar) */
  dzien: number;
  /** średnia tendencja puli głównego (do przeliczenia profilu przy innej presji) */
  norma?: { kartki: number; karne: number };
}

// ——— przełącznik (laboratorium przed/po) ———
let WLACZONY = true;
/** Laboratorium: wyłączenie wpływu profilu sędziego na silnik (zachowanie sprzed generatora). */
export function ustawGeneratorSedziow(on: boolean) { WLACZONY = on; PAMIEC = new WeakMap(); KOLEJKI = new WeakMap(); }
export const generatorSedziowWlaczony = () => WLACZONY;

// ——— osoby ———
export function osobaRealna(o: { imie: string; nazwisko: string }): OsobaObsady {
  const dna = dnaOsoby("sedzia", `${o.imie} ${o.nazwisko}|centralny`);
  const twarz = idTwarzySedziego(dna); // P8 (pkt 42): twarz z wzoru (parametry ze skanera; zdjęć w grze brak) — klucz = to samo DNA
  return { klucz: `ks:${imieINazwisko(o)}`, imie: o.imie, nazwisko: o.nazwisko, dna, plec: plecZImienia(o.imie), real: true, styl: stylZDna(dna, true), ...(twarz ? { twarzZdjecieId: twarz } : {}) };
}
/** Osoba z kadry kolegium (generowana albo PRAWDZIWA z listy kolegium — wtedy real: true, styl neutralny). */
export function osobaGen(o: SedziaGen): OsobaObsady {
  const real = o.real != null;
  return { klucz: o.id, imie: o.imie, nazwisko: o.nazwisko, dna: o.dna, plec: o.plec, real, styl: stylZDna(o.dna, real), gen: o };
}
const pelne = (o: { imie: string; nazwisko: string }) => `${o.imie} ${o.nazwisko}`;

const unikat = (a: SedziaKs[]) => { const w = new Set<string>(); return a.filter((x) => { const k = pelne(x); if (w.has(k)) return false; w.add(k); return true; }); };
/** Grupa TopAmator C (uprawnieni do III ligi — Konwencja § 41 ust. 3). W danych KS: na liście technicznych II ligi. */
const TOP_C = unikat(KS_PZPN["2liga"].techniczni.filter((x) => /TOP-AMATOR C/.test(x.kat ?? "")));
function pulaCentralna(poziom: number, rola: "glowni" | "asystenci" | "techniczni" | "var", cup: boolean): SedziaKs[] {
  const kl = cup || poziom <= 1 ? "ekstraklasa" : poziom === 2 ? "1liga" : "2liga";
  if (rola === "glowni") return cup || poziom <= 1 ? KS_PZPN.ekstraklasa.glowni : poziom === 2 ? unikat([...KS_PZPN["1liga"].glowni, ...KS_PZPN.ekstraklasa.glowni]) : unikat([...KS_PZPN["2liga"].glowni, ...KS_PZPN["1liga"].glowni]);
  if (rola === "var") return unikat([...KS_PZPN.ekstraklasa.var, ...KS_PZPN["1liga"].var]);
  let a = KS_PZPN[kl][rola];
  if (a.length < 12) a = unikat([...a, ...KS_PZPN[kl === "2liga" ? "1liga" : "ekstraklasa"][rola]]);
  return a;
}

/** Sędziowie odsunięci decyzją Kolegium (skarga uznana) — engine/wydzialGier.ts — i zawieszeni (kary.ts). */
function odsunieci(s: StanGry): Set<string> {
  const W = (s as unknown as { wydzial?: { sedziowie?: { skarga?: string; sedzia: string; sezonKary?: number; odsunietyDo?: number }[] } }).wydzial;
  const z = new Set((W?.sedziowie ?? []).filter((o) => o.skarga === "uznana" && o.sezonKary === s.sezon && (o.odsunietyDo ?? 0) > s.kolejka).map((o) => o.sedzia));
  for (const o of Object.values(kadraSedziow(s).osoby)) if (o.zawieszonyDo && o.zawieszonyDo.s === s.sezon && o.zawieszonyDo.k > s.kolejka) z.add(pelne(o));
  return z;
}

const klasaSzczebla = (sz: Szczebel): KlasaSedziego => sz === "3liga" ? "3liga" : sz === "4liga" || sz === "5liga" ? "4liga" : sz === "okregowa" ? "okregowa" : sz === "A" ? "A" : "B";
const ZPN_WOJ: Record<string, string> = Object.fromEntries(Object.values(ZPN).map((z) => [z.woj, z.mian]));
/** ZPN klubu („Mazowiecki ZPN”) — jak w listach KS PZPN (pole zpn). */
export const zpnKlubu = (k?: Klub) => (k?.woj ? ZPN_WOJ[k.woj] : undefined);

export { podokregGracza } from "./kadra";

let PAMIEC = new WeakMap<StanGry, Map<string, ObsadaMeczu>>();
let KOLEJKI = new WeakMap<StanGry, Map<string, Map<string, ObsadaMeczu>>>();

function hashTekst(t: string): number { let h = 2166136261; for (const c of t) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
/** Dzień meczu w tygodniu kolejki (konflikty obsad): 0 piątek, 1 sobota, 2 niedziela, 3 poniedziałek. */
export function dzienMeczuObsady(domId: string, poziom: number, kolejka: number): number {
  let h = 0; for (const c of domId) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  if (poziom <= 3) return (h + kolejka) % 4; // 0 piątek, 1 sobota, 2 niedziela, 3 poniedziałek (szczebel centralny)
  return h % 2 === 0 ? 1 : 2; // niżej: sobota / niedziela — ta sama skala dni (sędzia z listy KS bywa też na liście ZPN)
}

/** Obsada meczu — deterministyczna i zapamiętana (wołana wielokrotnie: zapowiedź, mecz na żywo, wynik, 3D).
 *  Mecz ligowy bieżącej kolejki → z przydziału całej kolejki (bez konfliktów); puchar → osobno (dzień pucharowy). */
// P5/pkt 57: obsada z zewnątrz (mecz kadry na żywo — zespół UEFA/FIFA z generatorSedziow/reprezentacje.ts). Klucz „dom|gość”.
const ZEWN = new Map<string, { wynik: WynikSedzia; glowny: { imie: string; nazwisko: string; dna: number; twarzZdjecieId?: string | null } }>();
/** Ustawia (albo zdejmuje, gdy `w` puste) obsadę z zewnątrz dla pary drużyn meczowych — relacja i wynik pokażą ten zespół. */
export function ustawObsadeZewnetrzna(domId: string, goscId: string, w?: { wynik: WynikSedzia; glowny: { imie: string; nazwisko: string; dna: number; twarzZdjecieId?: string | null } }) {
  const k = `${domId}|${goscId}`; if (w) ZEWN.set(k, w); else ZEWN.delete(k);
}
przyNowejGrze(() => ZEWN.clear());

export function obsadaNaMecz(s: StanGry, domId: string, goscId: string, opts: OpcjeObsady = {}): ObsadaMeczu {
  const zw = ZEWN.get(`${domId}|${goscId}`);
  if (zw) {
    const o = obsadaNaMeczWew(s, domId, goscId, opts);
    return { ...o, glowny: { ...o.glowny, imie: zw.glowny.imie, nazwisko: zw.glowny.nazwisko, dna: zw.glowny.dna, real: true, gen: undefined, twarzZdjecieId: zw.glowny.twarzZdjecieId ?? null }, wynik: { ...zw.wynik, styl: o.wynik.styl } };
  }
  return obsadaNaMeczWew(s, domId, goscId, opts);
}
function obsadaNaMeczWew(s: StanGry, domId: string, goscId: string, opts: OpcjeObsady = {}): ObsadaMeczu {
  if (!opts.puchar) {
    const z = przydzialKolejki(s).get(`${domId}|${goscId}`);
    if (z) return opts.derby ? zPresja(s, z, true) : z;
  }
  const klucz = `${s.sezon}|${s.kolejka}|${domId}|${goscId}|${opts.puchar ?? "liga"}${opts.runda ? `|${opts.runda}` : ""}`;
  const kluczMem = `${klucz}|${opts.derby ? 1 : 0}|${WLACZONY ? 1 : 0}`;
  let mem = PAMIEC.get(s); if (!mem) { mem = new Map(); PAMIEC.set(s, mem); }
  const z = mem.get(kluczMem); if (z) return z;
  const o = zbudujObsade(s, domId, goscId, opts, klucz, new Set(), 9);
  if (mem.size > 64) mem.clear();
  mem.set(kluczMem, o);
  return o;
}

/** Ta sama obsada z profilem liczonym przy innej presji (derby). */
function zPresja(s: StanGry, o: ObsadaMeczu, derby: boolean): ObsadaMeczu {
  const g = o.glowny;
  const profil = profilMeczowy(g.dna, g.styl, { norma: o.norma, poziom: o.poziom, derby, puchar: false, ziarno: o.klucz, sezon: s.sezon, kolejka: s.kolejka, real: g.real, trend: trendSedziego(g.gen) });
  return { ...o, profil, wynik: { ...o.wynik, styl: profil.styl } };
}

/**
 * Przydział obsad CAŁEJ kolejki ligowej (wszystkie ligi świata gry, od Ekstraklasy po klasę B) — bez konfliktów:
 * ta sama osoba nie występuje w dwóch meczach tego samego dnia (w żadnej funkcji). Kolejność: od najwyższego szczebla.
 * Zapamiętany per stan gry i kolejka. `kolejka` domyślnie bieżąca.
 */
export function przydzialKolejki(s: StanGry, kolejka = s.kolejka): Map<string, ObsadaMeczu> {
  let mem = KOLEJKI.get(s); if (!mem) { mem = new Map(); KOLEJKI.set(s, mem); }
  const kk = `${s.sezon}|${kolejka}|${WLACZONY ? 1 : 0}`;
  const z = mem.get(kk); if (z) return z;
  const wynik = new Map<string, ObsadaMeczu>();
  if (mem.size > 6) mem.clear();
  mem.set(kk, wynik);
  const dni = new Map<number, Set<string>>();
  const zapamiet = s.kolejka; (s as { kolejka: number }).kolejka = kolejka; // obsada liczona „na” daną kolejkę (rotacja, zawieszenia)
  try {
    for (const liga of [...s.ligi].sort((a, b) => a.poziom - b.poziom)) {
      for (const [d, g] of liga.terminarz[kolejka] ?? []) {
        if (!s.kluby[d] || !s.kluby[g]) continue;
        const poziom = Math.min(s.kluby[d].poziom ?? 9, s.kluby[g].poziom ?? 9);
        const dzien = dzienMeczuObsady(d, poziom, kolejka);
        const zaj = dni.get(dzien) ?? dni.set(dzien, new Set()).get(dzien)!;
        const klucz = `${s.sezon}|${kolejka}|${d}|${g}|liga`;
        const o = zbudujObsade(s, d, g, {}, klucz, zaj, dzien);
        for (const x of [o.glowny, ...o.asystenci, o.techniczny, o.varSedzia, o.avarSedzia]) if (x) zaj.add(pelne(x));
        wynik.set(`${d}|${g}`, o);
      }
    }
  } finally { (s as { kolejka: number }).kolejka = zapamiet; }
  return wynik;
}

function zbudujObsade(s: StanGry, domId: string, goscId: string, opts: OpcjeObsady, klucz: string, zajeci: Set<string>, dzien: number): ObsadaMeczu {
  const kd = s.kluby[domId], kg = s.kluby[goscId];
  const poziom = Math.min(kd?.poziom ?? 9, kg?.poziom ?? 9);
  const k = kadraSedziow(s);
  const los = new Los(k.ziarno, "obsada", klucz);
  const zakaz = odsunieci(s);
  // rotacja: arbiter Twojej drużyny nie częściej niż co 4 kolejki
  const moj = domId === s.mojKlub || goscId === s.mojKlub;
  const niedawno = new Set(moj ? k.moje.filter((m) => m.sezon === s.sezon && s.kolejka - m.kolejka < 4 && s.kolejka - m.kolejka > 0).map((m) => m.glowny) : []);
  const uzyte = new Set<string>(zajeci); // zajęci tego dnia (inne mecze) + już wybrani do tego meczu
  const cup = opts.puchar === "polski";
  const runda: RundaPP | undefined = cup ? rundaPP(opts.runda) : undefined;
  const sz: Szczebel = szczebelPoziomu(s, poziom);
  const sklad = skladObsady(sz, opts.puchar, runda);
  const centralny = cup || poziom <= 3;
  const zpnyKlubow = new Set([zpnKlubu(kd), zpnKlubu(kg)].filter(Boolean) as string[]);

  let norma: { kartki: number; karne: number } | undefined, zgodnosc = 1; // średnia tendencja puli, z której losowano głównego
  const ustawNorme = <T,>(pula: T[], waga: (x: T) => number, osoba: (x: T) => OsobaObsady) => {
    if (norma || !pula.length) return; let w = 0, a = 0, b = 0;
    for (const x of pula) { const o = osoba(x), q = waga(x); w += q; a += q * bazaKartek(o.styl); b += q * bazaKarnych(o.styl); }
    norma = { kartki: a / w, karne: b / w };
  };
  /** Wybór z listy KS PZPN; `neutralny` — najpierw osoby spoza ZPN obu drużyn. */
  const wybierzKs = (pula: SedziaKs[], waga = true, neutralny = false): OsobaObsady | undefined => {
    const wolne = pula.filter((x) => !uzyte.has(pelne(x)) && !zakaz.has(pelne(x)) && !niedawno.has(pelne(x)));
    const neut = neutralny ? wolne.filter((x) => !x.zpn || !zpnyKlubow.has(x.zpn)) : wolne;
    const src = neut.length ? neut : wolne.length ? wolne : pula.filter((x) => !uzyte.has(pelne(x)));
    if (!src.length) return undefined;
    if (waga) ustawNorme(src, (r) => 1 + (r.mecze ?? 1), osobaRealna);
    if (waga && zgodnosc === 1) zgodnosc = pula.reduce((a, r) => a + 0.72 + (hashTekst(pelne(r)) % 1000) / 1000 * 0.56, 0) / pula.length;
    const x = waga ? los.wazone(src, (r) => 1 + (r.mecze ?? 1)) : los.z(src);
    uzyte.add(pelne(x)); return osobaRealna(x);
  };
  const miasta = new Set([kd?.miasto, kg?.miasto].filter(Boolean) as string[]);
  const wybierzGen = (klasy: KlasaSedziego[], rola: "glowny" | "asystent" | "dowolna", okreg?: string, przejscia: readonly number[] = [0, 1]): OsobaObsady | undefined => {
    // dwa przejścia: najpierw wolni (bez odsuniętych i bez niedawnych arbitrów drużyny gracza) w całym łańcuchu klas, potem ktokolwiek wolny
    for (const pass of przejscia) for (const kl of klasy) {
      const baza = aktywni(k).filter((o) => o.klasa === kl && (rola === "dowolna" || o.rola === rola) && !uzyte.has(pelne(o)) && !miasta.has(o.okreg));
      const wolne = baza.filter((o) => !zakaz.has(pelne(o)) && !niedawno.has(pelne(o)));
      const zOkregu = okreg ? wolne.filter((o) => o.okreg === okreg || !o.okreg) : [];
      const src = zOkregu.length >= 2 ? zOkregu : wolne.length ? wolne : pass ? baza : [];
      if (!src.length) continue;
      if (rola === "glowny") ustawNorme(src, (o) => 0.6 + Math.max(0, sredniaHist(o) - 7.6), osobaGen);
      const x = los.wazone(src, (o) => 0.6 + Math.max(0, sredniaHist(o) - 7.6)); // lepiej oceniani dostają więcej obsad
      uzyte.add(pelne(x)); return osobaGen(x);
    }
    return undefined;
  };

  let glowny: OsobaObsady | undefined, asystenci: OsobaObsady[] = [], techniczny: OsobaObsady | undefined, varS: OsobaObsady | undefined, avarS: OsobaObsady | undefined;
  let klasa: string, region: string, spoleczni = false;
  const zpn = daneZpnKadry(k);
  if (centralny) {
    const pulaG = cup && runda === "wstepna" ? unikat([...KS_PZPN["2liga"].glowni, ...KS_PZPN["1liga"].glowni]) : pulaCentralna(poziom, "glowni", cup);
    glowny = wybierzKs(pulaG, true, true);
    const pA = pulaCentralna(cup && runda === "wstepna" ? 3 : poziom, "asystenci", cup && runda !== "wstepna");
    asystenci = [wybierzKs(pA, false), wybierzKs(pA, false)].filter(Boolean) as OsobaObsady[];
    if (sklad.techniczny) techniczny = wybierzKs(pulaCentralna(poziom, "techniczni", cup), false);
    if (sklad.var) varS = wybierzKs(pulaCentralna(poziom, "var", cup), false);
    if (sklad.avar) avarS = wybierzKs(pulaCentralna(poziom, "var", cup), false);
    klasa = cup ? (runda === "superpuchar" ? "Superpuchar Polski (szczebel centralny)" : "Puchar Polski (szczebel centralny)") : `${poziom === 1 ? "Ekstraklasa" : poziom === 2 ? "I liga" : "II liga"} (szczebel centralny)`;
    region = "szczebel centralny";
  } else if (sz === "3liga" && !opts.puchar) {
    // III liga: sędzia z grupy TopAmator C (lista KS PZPN), spoza ZPN drużyn; asystenci — lista III ligi ZPN (prawdziwi / generowani)
    glowny = wybierzKs(TOP_C, true, true) ?? wybierzGen(["3liga", "4liga"], "glowny");
    for (let i = 0; i < 2; i++) { const a = wybierzGen(["3liga", "4liga"], "asystent") ?? wybierzKs(pulaCentralna(3, "asystenci", false), false); if (a) asystenci.push(a); }
    klasa = "III liga (szczebel centralny — obsada KS PZPN, sędzia TopAmator C)";
    region = "szczebel centralny (KS PZPN)";
  } else {
    const kl = klasaSzczebla(sz);
    const podokreg = podokregGracza(s, zpn.okregi);
    const okreg = kl === "A" || kl === "B" || kl === "okregowa" ? podokreg : undefined;
    const lancuch = (od: KlasaSedziego) => ["3liga", "4liga", "okregowa", "A", "B"].slice(["3liga", "4liga", "okregowa", "A", "B"].indexOf(od)) as KlasaSedziego[];
    // IV liga: także sędziowie z uprawnieniami wyższych lig (np. lista 4 Ligi Podkarpackiej 2026/27) — tu: łańcuch od III ligi ZPN
    // brak wolnych w klasie (wiele meczów tego dnia) — sędzia z wyższej klasy (prowadzi też niższe mecze), potem niższej
    const wyzsze = (od: KlasaSedziego) => (["3liga", "4liga", "okregowa", "A", "B"] as KlasaSedziego[]).slice(0, ["3liga", "4liga", "okregowa", "A", "B"].indexOf(od)).reverse();
    const klG: KlasaSedziego[] = kl === "4liga" ? ["4liga", "3liga", "okregowa", "A"] : [...lancuch(kl).slice(0, 1), ...wyzsze(kl), ...lancuch(kl).slice(1)];
    const klD: KlasaSedziego[] = kl === "4liga" ? ["4liga", "3liga", "okregowa", "A"] : [...lancuch(kl), ...wyzsze(kl)];
    // najpierw każdy wolny i nie-niedawny (główny, potem dowolna rola), dopiero potem dopuszczamy niedawnego arbitra drużyny gracza
    glowny = wybierzGen(klG, "glowny", okreg, [0]) ?? wybierzGen(klD, "dowolna", okreg, [0])
      ?? wybierzGen(klG, "glowny", okreg, [1]) ?? wybierzGen(klD, "dowolna", okreg, [1]);
    if (sklad.mozliwiKlubowi) spoleczni = moj ? tylkoSedziaGlowny(s, poziom) : (hashTekst(`${klucz}|spoleczni`) % 1000) / 1000 < (sz === "C" ? 0.85 : sz === "B" ? 0.6 : 0.2);
    if (!spoleczni) {
      const klA: KlasaSedziego[] = kl === "3liga" ? ["3liga", "4liga"] : kl === "4liga" ? ["4liga", "okregowa"] : kl === "okregowa" ? ["okregowa", "A"] : ["B", "A"];
      const rolaA = kl === "A" || kl === "B" ? "dowolna" : "asystent";
      const wszystkie: KlasaSedziego[] = [...klA, ...(["3liga", "4liga", "okregowa", "A", "B"] as KlasaSedziego[]).filter((x) => !klA.includes(x))];
      for (let i = 0; i < 2; i++) { const a = wybierzGen(klA, rolaA, okreg) ?? wybierzGen(klA, "dowolna", okreg) ?? (sklad.mozliwiKlubowi ? undefined : wybierzGen(wszystkie, "dowolna")); if (a) asystenci.push(a); }
      // brak wolnych asystentów związkowych w klasach A/B/C — kolegium deleguje samego sędziego, chorągiewki u klubowych (art. 6 pkt 10)
      if (asystenci.length < 2 && sklad.mozliwiKlubowi) { for (const a of asystenci) uzyte.delete(pelne(a)); asystenci = []; spoleczni = true; }
    }
    const etykieta = glowny?.gen ? `${DOP_KLASY[glowny.gen.klasa]} (${kolegium(k, glowny.gen)})` : `${DOP_KLASY[kl]} (${zpn.mian})`;
    klasa = opts.puchar === "polski" ? `Puchar Polski (szczebel ${zpn.mian}) — sędzia ${etykieta}` : opts.puchar === "woj" ? `${zpn.pucharKrotki} — sędzia ${etykieta}` : `sędzia ${etykieta}`;
    region = zpn.mian;
  }
  if (!glowny) glowny = osobaRealna(KS_PZPN.ekstraklasa.glowni[0]); // awaryjnie (nie powinno wystąpić)
  const trend = trendSedziego(glowny.gen);
  const profil = profilMeczowy(glowny.dna, glowny.styl, { norma, poziom, derby: opts.derby, puchar: !!opts.puchar, ziarno: klucz, sezon: s.sezon, kolejka: s.kolejka, real: glowny.real, trend });
  const fifa = glowny.real && !glowny.gen ? !!KS_PZPN.ekstraklasa.glowni.concat(KS_PZPN["1liga"].glowni, KS_PZPN["2liga"].glowni).find((x) => pelne(x) === pelne(glowny!) && x.fifa === "sędzia FIFA") : undefined;
  const klubowi: [string, string] | undefined = spoleczni ? [kd?.nazwa ?? "gospodarze", kg?.nazwa ?? "goście"] : undefined;
  const wynik: WynikSedzia = {
    glowny: pelne(glowny), styl: profil.styl, asystenci: asystenci.map(pelne), techniczny: techniczny ? pelne(techniczny) : undefined,
    var: !!varS, avar: !!avarS, varSedzia: varS ? pelne(varS) : undefined, avarSedzia: avarS ? pelne(avarS) : undefined,
    klasa, fifa: fifa || undefined, real: glowny.real, region, ...(spoleczni ? { klubowi: true as const } : {}), // P22: klubowi asystenci (klasy A–C, PZPN art. 6 pkt 10)
  };
  return { wynik, glowny, asystenci, techniczny, varSedzia: varS, avarSedzia: avarS, profil, zgodnosc, spoleczni, klubowi, poziom, klucz, szczebel: sz, sklad, dzien, norma };
}

// ——— haki silnika meczu (mecz.ts / meczNaZywo.ts) ———

/** Szybka symulacja (mecz.ts, mecz gracza): obsada + tendencja sędziego. Przy wyłączonym generatorze — zachowanie
 *  sprzed generatora (tendencja z hasza nazwiska + szum szczebla). */
export function sedziaDoSymulacji(s: StanGry, domId: string, goscId: string, opts: OpcjeObsady, jitter: number, losuj: (a: number, b: number) => number): { sedzia: WynikSedzia; sur: number; dom: number; gosc: number; karne: number; faule: number; korzysc: number; techniczny: boolean } {
  const o = obsadaNaMecz(s, domId, goscId, opts);
  if (!WLACZONY) {
    const sur = Math.max(0.55, Math.min(1.5, 0.72 + (hashTekst(o.wynik.glowny) % 1000) / 1000 * 0.56 + losuj(-jitter, jitter)));
    return { sedzia: { ...o.wynik, styl: sur >= 1.15 ? "surowy" : sur <= 0.85 ? "łagodny" : "normalny" }, sur, dom: 1, gosc: 1, karne: 1, faule: 1, korzysc: 1, techniczny: !!o.techniczny };
  }
  return { sedzia: o.wynik, sur: Math.max(0.55, Math.min(1.5, o.profil.kartki * o.zgodnosc)), dom: o.profil.dom, gosc: o.profil.gosc, karne: o.profil.karne, faule: o.profil.faule, korzysc: o.profil.korzysc, techniczny: !!o.techniczny }; // P21: próg fauli i korzyść jak w meczu na żywo
}

/** Mecz na żywo: profil sędziego (mnożniki minutowe). Neutralny (1) przy wyłączonym generatorze. */
export interface SedziaLive { kartki: (klubId: string) => number; karne: number; faule: number; korzysc: number; obsada: ObsadaMeczu }
export function sedziaNaZywo(s: StanGry, m: { dom: { klubId: string }; gosc: { klubId: string }; puchar?: { nazwa: string }; bezp?: { derby: boolean } }): SedziaLive {
  const opts: OpcjeObsady = { puchar: m.puchar ? (/Puchar Polski/i.test(m.puchar.nazwa) ? "polski" : "woj") : undefined, derby: !!m.bezp?.derby, runda: m.puchar?.nazwa };
  const o = obsadaNaMecz(s, m.dom.klubId, m.gosc.klubId, opts);
  if (!WLACZONY) return { kartki: () => 1, karne: 1, faule: 1, korzysc: 0, obsada: o };
  const p = o.profil;
  return { kartki: (id) => p.kartki * (id === m.dom.klubId ? p.dom : p.gosc), karne: p.karne, faule: p.faule, korzysc: p.korzysc, obsada: o };
}

// ——— relacja na żywo ———
type MLive = Parameters<typeof sedziaNaZywo>[1] & { komentarz: { min: string; typ: string; tekst: string; strona?: "dom" | "gosc" }[] };
const WSTEP = new WeakSet<object>();
/** Jednorazowo (pierwsza minuta relacji): kto sędziuje i jak (bez ocen; realnym — tylko neutralny styl). Idempotentne
 *  także po wczytaniu zapisu (znacznik w komentarzu). */
export function wstepSedziegoNaZywo(s: StanGry, m: MLive, tekst: (s: StanGry, o: ObsadaMeczu) => string) {
  if (WSTEP.has(m)) return; WSTEP.add(m);
  if (m.komentarz.some((c) => c.tekst.startsWith("🧑‍⚖️"))) return;
  m.komentarz.unshift({ min: "1'", typ: "info", tekst: tekst(s, sedziaNaZywo(s, m).obsada) });
}
/** Korzyść (sędzia puszcza grę po faulu) — krótki komentarz do relacji, rzadko; null = brak. */
export function komentarzKorzysci(s: StanGry, sl: SedziaLive, druzynaFaulowana: string, klucz = ""): string | null {
  // deterministycznie z klucza meczu i minuty (sesja 6, 23.12): ta sama korzyść przy tym samym ziarnie meczu — w relacji i w 3D
  const u = (co: string) => (hashTekst(`${sl.obsada.klucz}|korzysc|${klucz}|${druzynaFaulowana}|${co}`) % 1000003) / 1000003;
  if (!WLACZONY || u("czy") >= 0.006 * sl.korzysc) return null;
  const g = sl.obsada.glowny; const k = s.kluby[druzynaFaulowana]?.nazwa ?? "gospodarzy";
  const w = [`👐 Faul na zawodniku ${dopKlubu(k)}, ale sędzia ${g.nazwisko} rozkłada ręce — korzyść, gramy dalej!`, `👐 Sędzia ${g.nazwisko} nie przerywa gry — ${k} zostaje przy piłce, korzyść.`, `👐 Sędzia ${g.nazwisko} pokazuje korzyść, a ${k} wychodzi z kontrą.`];
  return w[Math.floor(u("tekst") * w.length)];
}

// ——— jedno źródło prawdy dla silników (sesja 6, 23.12) ———
/** Czy mecz ma VAR: skład obsady wg Konwencji Sędziowskiej PZPN (zał. 6: Ekstraklasa, I liga; Puchar Polski od 1/32 finału
 *  i Superpuchar) — to samo dla symulacji, meczu na żywo, 3D i relacji. */
export function varMeczu(s: StanGry, domId: string, goscId: string, puchar?: string): boolean {
  if (puchar && /sparing|towarzysk/i.test(puchar)) return false;
  void goscId; // 2.1.19 (sesja 3, scalenie): jedna tabela VAR w obu silnikach — przepisyIfab/var.varWMeczu (P20: liga, PP z rundą, Superpuchar, UEFA, kadry)
  return varWMeczu(s, domId, puchar);
}
/** Błędy oceny spalonego w KONKRETNYM meczu: z obsady tego meczu (ZPN delegował tylko sędziego → asystenci klubowi). null = pełna
 *  obsada albo VAR. Ta sama obsada, którą widać w relacji i w 3D. */
export function bledySpalonegoMeczu(s: StanGry, m: Parameters<typeof sedziaNaZywo>[1] & { var: boolean }): ReturnType<typeof bledySpalonego> {
  if (m.var) return null;
  let sp: boolean;
  try { sp = sedziaNaZywo(s, m).obsada.spoleczni; } catch { return bledySpalonego(s, Math.min(s.kluby[m.dom.klubId]?.poziom ?? 9, s.kluby[m.gosc.klubId]?.poziom ?? 9)); }
  return sp ? BLEDY_SAMEGO_SEDZIEGO : null;
}
