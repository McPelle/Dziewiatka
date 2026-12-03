// Obsada sędziowska meczu (główny + asystenci + techniczny, VAR/AVAR) — DETERMINISTYCZNA: ten sam mecz
// (sezon, kolejka, gospodarz, gość, rozgrywki) zawsze dostaje tę samą obsadę — w zapowiedzi, na żywo, w 3D i w wyniku.
//
// Realia (Konwencja Sędziowska PZPN, regulaminy ZPN; uproszczenia — w README):
// • Ekstraklasa / I liga / II liga — REALNI sędziowie z list KS PZPN (sedziowieKs.ts): główny, 2 asystentów, techniczny;
//   VAR w Ekstraklasie i I lidze, AVAR w Ekstraklasie; Puchar Polski (szczebel centralny) — jak Ekstraklasa.
// • III liga — sędziowie III ligi (w grze: generowani, z kolegium województwa), asystenci z listy III ligi, techniczny.
// • IV liga / V liga / okręgówka — sędziowie wojewódzcy; trójka sędziowska.
// • Klasa A / B / C — kolegium podokręgu; często tylko sędzia główny (asystenci społeczni z klubów: obsadaSedziowska.ts).
// Neutralność: sędzia nie z miejscowości żadnego z klubów; ten sam arbiter nie prowadzi Twojej drużyny częściej niż co 4 kolejki.
import { dopKlubu } from "../odmiana";
import { dnaOsoby, plecZImienia } from "../dna";
import { Los } from "../generatorSwiata/los";
import { KS_PZPN, type SedziaKs } from "../../data/sedziowieKs";
import { szczebelPoziomu, tylkoSedziaGlowny, type Szczebel } from "../obsadaSedziowska";
import type { StanGry, Wynik } from "../types";
import { aktywni, daneZpnKadry, kadraSedziow, kolegium, sredniaHist, trendSedziego } from "./kadra";
import { bazaKarnych, bazaKartek, profilMeczowy, stylZDna } from "./styl";
import { DOP_KLASY, type KlasaSedziego, type OsobaObsady, type ProfilMeczowy, type SedziaGen } from "./typy";

export type WynikSedzia = NonNullable<Wynik["sedzia"]>;
export interface OpcjeObsady { puchar?: "polski" | "woj"; derby?: boolean }
export interface ObsadaMeczu {
  wynik: WynikSedzia;
  glowny: OsobaObsady; asystenci: OsobaObsady[]; techniczny?: OsobaObsady; varSedzia?: OsobaObsady; avarSedzia?: OsobaObsady;
  profil: ProfilMeczowy;
  /** Zgodność wsteczna szybkiej symulacji (szczebel centralny): średnia dawnej tendencji z hasza nazwiska w tej puli
   *  (na niej skalibrowano kalibracja.ts) — średnia kartek ligi zostaje taka jak przed generatorem. */
  zgodnosc: number;
  spoleczni: boolean;     // ZPN delegował tylko głównego (asystenci społeczni z klubów)
  poziom: number;
  klucz: string;
}

// ——— przełącznik (laboratorium przed/po) ———
let WLACZONY = true;
/** Laboratorium: wyłączenie wpływu profilu sędziego na silnik (zachowanie sprzed generatora). */
export function ustawGeneratorSedziow(on: boolean) { WLACZONY = on; PAMIEC = new WeakMap(); }
export const generatorSedziowWlaczony = () => WLACZONY;

// ——— osoby ———
export function osobaRealna(o: { imie: string; nazwisko: string }): OsobaObsady {
  const dna = dnaOsoby("sedzia", `${o.imie} ${o.nazwisko}|centralny`);
  return { klucz: `ks:${o.imie} ${o.nazwisko}`, imie: o.imie, nazwisko: o.nazwisko, dna, plec: plecZImienia(o.imie), real: true, styl: stylZDna(dna, true) };
}
export function osobaGen(o: SedziaGen): OsobaObsady {
  return { klucz: o.id, imie: o.imie, nazwisko: o.nazwisko, dna: o.dna, plec: o.plec, real: false, styl: stylZDna(o.dna, false), gen: o };
}
const pelne = (o: { imie: string; nazwisko: string }) => `${o.imie} ${o.nazwisko}`;

const unikat = (a: SedziaKs[]) => { const w = new Set<string>(); return a.filter((x) => { const k = pelne(x); if (w.has(k)) return false; w.add(k); return true; }); };
function pulaCentralna(poziom: number, rola: "glowni" | "asystenci" | "techniczni" | "var", cup: boolean): SedziaKs[] {
  const kl = cup || poziom <= 1 ? "ekstraklasa" : poziom === 2 ? "1liga" : "2liga";
  if (rola === "glowni") return cup || poziom <= 1 ? KS_PZPN.ekstraklasa.glowni : poziom === 2 ? unikat([...KS_PZPN["1liga"].glowni, ...KS_PZPN.ekstraklasa.glowni]) : unikat([...KS_PZPN["2liga"].glowni, ...KS_PZPN["1liga"].glowni]);
  if (rola === "var") return unikat([...KS_PZPN.ekstraklasa.var, ...KS_PZPN["1liga"].var]);
  let a = KS_PZPN[kl][rola];
  if (a.length < 8) a = unikat([...a, ...KS_PZPN[kl === "2liga" ? "1liga" : "ekstraklasa"][rola]]);
  return a;
}

/** Sędziowie odsunięci decyzją Kolegium (skarga uznana) — engine/wydzialGier.ts. */
function odsunieci(s: StanGry): Set<string> {
  const W = (s as unknown as { wydzial?: { sedziowie?: { skarga?: string; sedzia: string; sezonKary?: number; odsunietyDo?: number }[] } }).wydzial;
  return new Set((W?.sedziowie ?? []).filter((o) => o.skarga === "uznana" && o.sezonKary === s.sezon && (o.odsunietyDo ?? 0) > s.kolejka).map((o) => o.sedzia));
}

const klasaSzczebla = (sz: Szczebel): KlasaSedziego => sz === "3liga" ? "3liga" : sz === "4liga" || sz === "5liga" ? "4liga" : sz === "okregowa" ? "okregowa" : sz === "A" ? "A" : "B";

/** Kolegium (podokręg) gracza z nazwy ścieżki: „Małopolska — Żabno / Tarnów” → „Tarnów” (pierwsza część pasująca do listy kolegiów). */
export function podokregGracza(s: StanGry, okregi: string[]): string | undefined {
  const r = (s as unknown as { sciezka?: string }).sciezka ?? ""; const i = r.indexOf(" — "); if (i < 0) return undefined;
  const czesci = r.slice(i + 3).replace(/\s+[IVX]+$/, "").split(/\s*[/,]\s*/).map((x) => x.replace(/\s+[IVX]+$/, "").trim());
  const norm = (x: string) => x.toLowerCase().replace(/\./g, "");
  for (const c of czesci) { const o = okregi.find((x) => norm(x) === norm(c) || norm(x).startsWith(norm(c)) || norm(c).startsWith(norm(x))); if (o) return o; }
  return undefined;
}

let PAMIEC = new WeakMap<StanGry, Map<string, ObsadaMeczu>>();

/** Obsada meczu — deterministyczna i zapamiętana (wołana wielokrotnie: zapowiedź, mecz na żywo, wynik, 3D). */
export function obsadaNaMecz(s: StanGry, domId: string, goscId: string, opts: OpcjeObsady = {}): ObsadaMeczu {
  // klucz losowania osób (bez derby — ta sama obsada niezależnie od tego, kto pyta) i klucz pamięci (z derby — profil presji)
  const klucz = `${s.sezon}|${s.kolejka}|${domId}|${goscId}|${opts.puchar ?? "liga"}`;
  const kluczMem = `${klucz}|${opts.derby ? 1 : 0}|${WLACZONY ? 1 : 0}`;
  let mem = PAMIEC.get(s); if (!mem) { mem = new Map(); PAMIEC.set(s, mem); }
  const z = mem.get(kluczMem); if (z) return z;
  const o = zbudujObsade(s, domId, goscId, opts, klucz);
  if (mem.size > 64) mem.clear();
  mem.set(kluczMem, o);
  return o;
}

function zbudujObsade(s: StanGry, domId: string, goscId: string, opts: OpcjeObsady, klucz: string): ObsadaMeczu {
  const kd = s.kluby[domId], kg = s.kluby[goscId];
  const poziom = Math.min(kd?.poziom ?? 9, kg?.poziom ?? 9);
  const k = kadraSedziow(s);
  const los = new Los(k.ziarno, "obsada", klucz);
  const zakaz = odsunieci(s);
  // rotacja: arbiter Twojej drużyny nie częściej niż co 4 kolejki
  const moj = domId === s.mojKlub || goscId === s.mojKlub;
  const niedawno = new Set(moj ? k.moje.filter((m) => m.sezon === s.sezon && s.kolejka - m.kolejka < 4 && s.kolejka - m.kolejka > 0).map((m) => m.glowny) : []);
  const uzyte = new Set<string>();
  const cup = opts.puchar === "polski";
  const centralny = poziom <= 3;

  let norma: { kartki: number; karne: number } | undefined, zgodnosc = 1; // średnia tendencja puli, z której losowano głównego
  const ustawNorme = <T,>(pula: T[], waga: (x: T) => number, osoba: (x: T) => OsobaObsady) => {
    if (norma || !pula.length) return; let w = 0, a = 0, b = 0;
    for (const x of pula) { const o = osoba(x), q = waga(x); w += q; a += q * bazaKartek(o.styl); b += q * bazaKarnych(o.styl); }
    norma = { kartki: a / w, karne: b / w };
  };
  const wybierzKs = (pula: SedziaKs[], waga = true): OsobaObsady | undefined => {
    const wolne = pula.filter((x) => !uzyte.has(pelne(x)) && !zakaz.has(pelne(x)) && !niedawno.has(pelne(x)));
    const src = wolne.length ? wolne : pula.filter((x) => !uzyte.has(pelne(x)));
    if (!src.length) return undefined;
    if (waga) ustawNorme(src, (r) => 1 + (r.mecze ?? 1), osobaRealna);
    if (waga && zgodnosc === 1) zgodnosc = pula.reduce((a, r) => a + 0.72 + (hashTekst(pelne(r)) % 1000) / 1000 * 0.56, 0) / pula.length;
    const x = waga ? los.wazone(src, (r) => 1 + (r.mecze ?? 1)) : los.z(src);
    uzyte.add(pelne(x)); return osobaRealna(x);
  };
  const miasta = new Set([kd?.miasto, kg?.miasto].filter(Boolean) as string[]);
  const wybierzGen = (klasy: KlasaSedziego[], rola: "glowny" | "asystent" | "dowolna", okreg?: string): OsobaObsady | undefined => {
    for (const kl of klasy) {
      const baza = aktywni(k).filter((o) => o.klasa === kl && (rola === "dowolna" || o.rola === rola) && !uzyte.has(pelne(o)) && !miasta.has(o.okreg));
      const wolne = baza.filter((o) => !zakaz.has(pelne(o)) && !niedawno.has(pelne(o)));
      const zOkregu = okreg ? wolne.filter((o) => o.okreg === okreg) : [];
      const src = zOkregu.length >= 2 ? zOkregu : wolne.length ? wolne : baza;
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
    glowny = wybierzKs(pulaCentralna(poziom, "glowni", cup));
    const pA = pulaCentralna(poziom, "asystenci", cup);
    asystenci = [wybierzKs(pA, false), wybierzKs(pA, false)].filter(Boolean) as OsobaObsady[];
    techniczny = wybierzKs(pulaCentralna(poziom, "techniczni", cup), false);
    if (cup || poziom <= 2) varS = wybierzKs(pulaCentralna(poziom, "var", cup), false);
    if (cup || poziom === 1) avarS = wybierzKs(pulaCentralna(poziom, "var", cup), false);
    klasa = cup ? "Puchar Polski (szczebel centralny)" : `${poziom === 1 ? "Ekstraklasa" : poziom === 2 ? "I liga" : "II liga"} (szczebel centralny)`;
    region = "szczebel centralny";
  } else {
    const sz = szczebelPoziomu(s, poziom);
    const kl = klasaSzczebla(sz);
    const podokreg = podokregGracza(s, zpn.okregi);
    const okreg = kl === "A" || kl === "B" || kl === "okregowa" ? podokreg : undefined;
    const lancuch = (od: KlasaSedziego) => ["3liga", "4liga", "okregowa", "A", "B"].slice(["3liga", "4liga", "okregowa", "A", "B"].indexOf(od)) as KlasaSedziego[];
    glowny = wybierzGen(lancuch(kl), "glowny", okreg);
    spoleczni = (kl === "A" || kl === "B") && tylkoSedziaGlowny(s, poziom);
    if (!spoleczni) {
      const klA: KlasaSedziego[] = kl === "3liga" ? ["3liga", "4liga"] : kl === "4liga" ? ["4liga", "okregowa"] : kl === "okregowa" ? ["okregowa", "A"] : kl === "A" ? ["B", "A"] : ["B", "A"];
      const rolaA = kl === "A" || kl === "B" ? "dowolna" : "asystent";
      for (let i = 0; i < 2; i++) { const a = wybierzGen(klA, rolaA, okreg) ?? wybierzGen(klA, "dowolna", okreg); if (a) asystenci.push(a); }
    }
    const wPucharze = !!opts.puchar;
    if (poziom <= 4 || (wPucharze && poziom <= 5)) techniczny = wybierzGen(kl === "3liga" ? ["4liga", "3liga"] : ["4liga", "okregowa"], "glowny");
    const etykieta = glowny?.gen ? `${DOP_KLASY[glowny.gen.klasa]} (${kolegium(k, glowny.gen)})` : `${DOP_KLASY[kl]} (${zpn.mian})`;
    klasa = opts.puchar === "polski" ? `Puchar Polski (szczebel ${zpn.mian}) — sędzia ${etykieta}` : opts.puchar === "woj" ? `${zpn.pucharKrotki} — sędzia ${etykieta}` : `sędzia ${etykieta}`;
    region = kl === "3liga" && !opts.puchar ? "szczebel centralny (KS PZPN)" : zpn.mian;
  }
  if (!glowny) glowny = osobaRealna(KS_PZPN.ekstraklasa.glowni[0]); // awaryjnie (nie powinno wystąpić)
  const trend = trendSedziego(glowny.gen);
  const profil = profilMeczowy(glowny.dna, glowny.styl, { norma, poziom, derby: opts.derby, puchar: !!opts.puchar, ziarno: klucz, sezon: s.sezon, kolejka: s.kolejka, real: glowny.real, trend });
  const fifa = glowny.real ? !!KS_PZPN.ekstraklasa.glowni.concat(KS_PZPN["1liga"].glowni, KS_PZPN["2liga"].glowni).find((x) => pelne(x) === pelne(glowny!) && x.fifa === "sędzia FIFA") : undefined;
  const wynik: WynikSedzia = {
    glowny: pelne(glowny), styl: profil.styl, asystenci: asystenci.map(pelne), techniczny: techniczny ? pelne(techniczny) : undefined,
    var: !!varS, avar: !!avarS, varSedzia: varS ? pelne(varS) : undefined, avarSedzia: avarS ? pelne(avarS) : undefined,
    klasa, fifa: fifa || undefined, real: glowny.real, region,
  };
  return { wynik, glowny, asystenci, techniczny, varSedzia: varS, avarSedzia: avarS, profil, zgodnosc, spoleczni, poziom, klucz };
}

// ——— haki silnika meczu (mecz.ts / meczNaZywo.ts) ———

function hashTekst(t: string): number { let h = 2166136261; for (const c of t) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

/** Szybka symulacja (mecz.ts, mecz gracza): obsada + tendencja sędziego. Przy wyłączonym generatorze — zachowanie
 *  sprzed generatora (tendencja z hasza nazwiska + szum szczebla). */
export function sedziaDoSymulacji(s: StanGry, domId: string, goscId: string, opts: OpcjeObsady, jitter: number, losuj: (a: number, b: number) => number): { sedzia: WynikSedzia; sur: number; dom: number; gosc: number; karne: number } {
  const o = obsadaNaMecz(s, domId, goscId, opts);
  if (!WLACZONY) {
    const sur = Math.max(0.55, Math.min(1.5, 0.72 + (hashTekst(o.wynik.glowny) % 1000) / 1000 * 0.56 + losuj(-jitter, jitter)));
    return { sedzia: { ...o.wynik, styl: sur >= 1.15 ? "surowy" : sur <= 0.85 ? "łagodny" : "normalny" }, sur, dom: 1, gosc: 1, karne: 1 };
  }
  return { sedzia: o.wynik, sur: Math.max(0.55, Math.min(1.5, o.profil.kartki * o.zgodnosc)), dom: o.profil.dom, gosc: o.profil.gosc, karne: o.profil.karne };
}

/** Mecz na żywo: profil sędziego (mnożniki minutowe). Neutralny (1) przy wyłączonym generatorze. */
export interface SedziaLive { kartki: (klubId: string) => number; karne: number; faule: number; korzysc: number; obsada: ObsadaMeczu }
export function sedziaNaZywo(s: StanGry, m: { dom: { klubId: string }; gosc: { klubId: string }; puchar?: { nazwa: string }; bezp?: { derby: boolean } }): SedziaLive {
  const opts: OpcjeObsady = { puchar: m.puchar ? (/Puchar Polski/i.test(m.puchar.nazwa) ? "polski" : "woj") : undefined, derby: !!m.bezp?.derby };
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
export function komentarzKorzysci(s: StanGry, sl: SedziaLive, druzynaFaulowana: string): string | null {
  if (!WLACZONY || Math.random() >= 0.006 * sl.korzysc) return null;
  const g = sl.obsada.glowny; const k = s.kluby[druzynaFaulowana]?.nazwa ?? "gospodarzy";
  const w = [`👐 Faul na zawodniku ${dopKlubu(k)}, ale sędzia ${g.nazwisko} rozkłada ręce — korzyść, gramy dalej!`, `👐 Sędzia ${g.nazwisko} nie przerywa gry — ${k} zostaje przy piłce, korzyść.`, `👐 Sędzia ${g.nazwisko} pokazuje korzyść, a ${k} wychodzi z kontrą.`];
  return w[Math.floor(Math.random() * w.length)];
}
