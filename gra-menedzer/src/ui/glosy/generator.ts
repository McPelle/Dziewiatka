// GENERATOR GŁOSÓW — każda osoba w grze ma własny, stały głos wyliczony z jej DNA (src/engine/dna.ts).
// Z dwóch modeli bazowych (męski „darkman”, żeński „gosia”) powstaje nieskończenie wiele głosów: płeć i wiek (wysokość,
// drżenie i chropowatość starszych, jaśniejsza barwa młodych), wysokość i zakres intonacji, barwa (formanty — z budowy
// ciała z tego samego DNA: wysocy mają dłuższy trakt głosowy, więc ciemniejszą barwę), tempo i rytm, chrypka, oddech,
// nosowość, EQ, akcent regionalny (prozodia + cechy wymowy: fonetyka krakowsko-poznańska, mazurzenie, akcent inicjalny
// górali), parametry modelu (noise_scale — ekspresja, noise_w — rytm, length_scale — tempo).
// Na to nakłada się charakter roli (komentator, spiker stadionowy, dziennikarz, kibice chórem…) i emocje wypowiedzi.
// Moduł jest mały i bez zależności od silnika — liczy też parametry awaryjnego głosu systemowego (Web Speech).
import { haszDna, losDna, profilWygladu, type RolaOsoby } from "../../engine/dna";
import type { ParametryDsp } from "./przetwarzanie";
import type { OpcjeWymowy } from "./fonetyka";

export type RolaGlosu = "zawodnik" | "trener" | "komentator" | "spiker" | "dziennikarz" | "prezes" | "sztab" | "kibic" | "kibice" | "sedzia" | "tlumacz" | "narrator" | "agent" | "inna";
export type Plec = "M" | "K";
export type ModelGlosu = "darkman" | "gosia" | "mc";
export type Akcent = "ogolnopolski" | "krakowsko-poznanski" | "slaski" | "podhalanski" | "kresowy" | "kaszubski" | "mazowiecki-gwarowy";

/** Stały profil głosu osoby (z DNA). */
export interface ProfilGlosu {
  klucz: string; dna: number; rola: RolaGlosu; plec: Plec; wiek: number; model: ModelGlosu;
  /** średnia wysokość [Hz] */ f0: number;
  /** barwa: mnożnik formantów */ formant: number;
  /** tempo mowy (mnożnik; >1 szybciej) */ tempo: number;
  /** rytm: zmienność długości głosek (noise_w modelu) */ rytm: number;
  /** ekspresja: zmienność barwy/wysokości w modelu (noise_scale) */ ekspresja: number;
  /** zakres intonacji (1 = typowy) */ intonacja: number;
  jitter: number; shimmer: number; drzenie: number;
  chrypka: number; oddech: number; nosowosc: number;
  cialo: number; jasnosc: number; obecnosc: number;
  akcent: Akcent;
}

/** Własny głos (ekran generatora: suwaki) — zapisywany w stanie gry dla trenera gracza. */
export interface WlasnyGlos { plec: Plec; wiek: number; /** −1…1 */ wysokosc: number; /** −1…1 */ barwa: number; /** −1…1 */ tempo: number; /** 0…1 */ chrypka: number; akcent?: Akcent; ziarno?: number }

export interface OpcjeOsoby { kto?: string; dna?: number; plec?: Plec; wiek?: number; region?: string; wlasny?: WlasnyGlos }

const zakres = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);
const ROLA_DNA: Record<RolaGlosu, RolaOsoby> = { zawodnik: "zawodnik", trener: "trener", komentator: "dziennikarz", spiker: "inna", dziennikarz: "dziennikarz", prezes: "prezes", sztab: "sztab", kibic: "kibic", kibice: "kibic", sedzia: "sedzia", tlumacz: "inna", narrator: "inna", agent: "inna", inna: "inna" };
const WIEK_ROLI: Record<RolaGlosu, [number, number]> = { zawodnik: [18, 35], trener: [34, 68], komentator: [28, 62], spiker: [28, 60], dziennikarz: [24, 60], prezes: [42, 76], sztab: [26, 66], kibic: [16, 78], kibice: [18, 50], sedzia: [24, 46], tlumacz: [24, 55], narrator: [30, 60], agent: [30, 60], inna: [20, 70] };

/** Średnia wysokość głosu (Hz) wg płci i wieku (krzywe z badań fonetycznych: u mężczyzn spadek do ~50 r.ż. i wzrost u starszych; u kobiet stały spadek). */
/** Sesja 7: dwa męskie modele Piper (darkman i mc_speech) — druga barwa dla komentatorów, spikerów i postaci. Wybór z DNA osoby
 *  (stały dla osoby, ~45% „mc”), ale tylko gdy model „mc” jest pobrany (stare pobrania mają tylko darkman i gosię). */
let _mc: boolean | null = null;
export const ustawDostepnoscMc = (v: boolean | null) => { _mc = v; };
function mcPobrany(): boolean {
  if (_mc !== null) return _mc;
  try { const s = typeof localStorage !== "undefined" ? localStorage.getItem("dz_glosy_manifest") : null; return !!s && !!JSON.parse(s)?.pliki?.mc; } catch { return false; }
}
function modelMeski(dna: number): ModelGlosu { return mcPobrany() && ((haszDna(`model-meski:${dna}`) % 100) < 45) ? "mc" : "darkman"; }

export function f0Wieku(plec: Plec, wiek: number): number {
  if (plec === "M") return wiek < 16 ? 160 - (wiek - 12) * 10 : wiek < 50 ? 122 - (wiek - 16) * 0.35 : 110 + (wiek - 50) * 0.35;
  return wiek < 16 ? 235 : 218 - Math.max(0, wiek - 18) * 0.62;
}

/** Akcent z regionu (województwo/okręg, dowolny zapis) i DNA. Regiony przyszłe/nieznane → ogólnopolski z rzadkimi wyjątkami. */
export function akcentZRegionu(region: string | undefined, rola: RolaGlosu, wiek: number, r: () => number): Akcent {
  const reg = (region ?? "").toLowerCase();
  const media = rola === "komentator" || rola === "dziennikarz" || rola === "spiker" || rola === "narrator" || rola === "tlumacz";
  if (media) return r() < 0.06 ? "krakowsko-poznanski" : "ogolnopolski"; // media: wymowa staranna, ogólnopolska
  const gwarowo = rola === "kibic" || rola === "kibice" || rola === "prezes" || (wiek > 55 && rola !== "zawodnik");
  const x = r();
  if (/śl|sl[aą]sk|opol|katowic|gliwic|zabrz|chorz|bytom|ryb/.test(reg)) return x < 0.55 ? "slaski" : "krakowsko-poznanski";
  if (/podhal|nowotar|zakopan|tatr|podhale/.test(reg)) return x < (gwarowo ? 0.6 : 0.3) ? "podhalanski" : "krakowsko-poznanski";
  if (/małopol|malopol|krak|wielkopol|poznań|poznan|tarn|nowy sącz|sądec/.test(reg)) return x < (gwarowo && /sącz|sadec|limanow|nowotar/.test(reg) ? 0.15 : 0) ? "podhalanski" : x < 0.75 ? "krakowsko-poznanski" : "ogolnopolski";
  if (/kaszub|pomor|gdańsk|gdansk|kartuz|kościer|koscier|wejher|puck/.test(reg)) return x < (gwarowo ? 0.25 : 0.1) ? "kaszubski" : "ogolnopolski";
  if (/podlas|białyst|bialyst|lubel|suwał|suwal|sejn|kresy|wileń|lwów/.test(reg)) return x < (gwarowo ? 0.25 : 0.1) ? "kresowy" : "ogolnopolski";
  if (/mazow|płock|plock|ostrołęk|ostrolek|siedl|radom|kurp/.test(reg)) return x < (gwarowo ? 0.12 : 0.03) ? "mazowiecki-gwarowy" : "ogolnopolski";
  if (/łódz|lodz|świętokrz|swietokrz|kielc|kujaw|bydgos|toruń|torun/.test(reg)) return x < 0.12 ? "krakowsko-poznanski" : "ogolnopolski";
  if (reg) return "ogolnopolski";
  // brak regionu: rzadkie akcenty z DNA
  return x < 0.1 ? "krakowsko-poznanski" : x < 0.14 ? "slaski" : x < (gwarowo ? 0.17 : 0.15) ? "kresowy" : x < (gwarowo ? 0.19 : 0.155) ? "podhalanski" : "ogolnopolski";
}

/** Profil głosu osoby — deterministycznie z DNA (ta sama osoba = zawsze ten sam głos). */
export function profilGlosu(rola: RolaGlosu, o: OpcjeOsoby = {}): ProfilGlosu {
  const klucz = o.kto ?? rola;
  const dna = (o.dna ?? haszDna(`glos:${rola === "kibice" ? "kibice" : rola === "komentator" || rola === "spiker" ? rola : "osoba"}:${klucz}`)) >>> 0;
  const r = losDna((dna ^ 0x9e3779b9) >>> 0); // osobny strumień niż wygląd (ta sama osoba, niezależne cechy)
  const g = () => (r() + r() + r() - 1.5) / 0.866; // ~N(0,1)
  const [w0, w1] = WIEK_ROLI[rola];
  const plec: Plec = o.wlasny?.plec ?? o.plec ?? (rola === "dziennikarz" ? (r() < 0.38 ? "K" : "M") : rola === "tlumacz" ? (r() < 0.6 ? "K" : "M") : rola === "kibic" ? (r() < 0.22 ? "K" : "M") : rola === "sztab" ? (r() < 0.2 ? "K" : "M") : rola === "prezes" ? (r() < 0.08 ? "K" : "M") : "M");
  const wiek = Math.round(o.wlasny?.wiek ?? o.wiek ?? w0 + (w1 - w0) * (r() + r()) / 2);
  const wyg = profilWygladu(dna, ROLA_DNA[rola], plec);
  const wzrost = wyg.postura.wzrost, budowa = wyg.postura.budowa;
  const stary = zakres((wiek - 55) / 25, 0, 1), mlody = zakres((24 - wiek) / 8, 0, 1);
  // wysokość: wiek + osobnicza (±1,5 półtonu SD) + słaba zależność od wzrostu
  const f0 = f0Wieku(plec, wiek) * Math.pow(2, (g() * 1.6) / 12) * Math.pow(wzrost, -0.6);
  // formanty: długość traktu głosowego ~ wzrost; młodzi jaśniej, starsi minimalnie ciemniej
  const formant = zakres(Math.pow(wzrost, -1.1) * (1 + g() * 0.035) * (1 + 0.04 * mlody - 0.02 * stary), 0.86, 1.16);
  const chrypkaBaza = Math.pow(r(), 2.2) * 0.55; // większość czysto, część wyraźnie zachrypnięta
  const p: ProfilGlosu = {
    klucz, dna, rola, plec, wiek, model: plec === "K" ? "gosia" : modelMeski(dna),
    f0, formant,
    tempo: zakres(Math.exp(g() * 0.07) * (1 - 0.06 * stary + 0.03 * mlody), 0.8, 1.25),
    rytm: zakres(0.45 + g() * 0.15, 0.15, 0.9),
    ekspresja: zakres(0.5 + g() * 0.06, 0.35, 0.62), // noise_scale: umiarkowanie (żywo, bez „chropowatości” modelu)
    intonacja: zakres(Math.exp(g() * 0.18), 0.65, 1.5),
    jitter: 0.004 + 0.008 * stary + chrypkaBaza * 0.006,
    shimmer: 0.03 + 0.06 * stary + chrypkaBaza * 0.05,
    drzenie: stary > 0.4 ? 0.006 + 0.02 * stary * r() : 0,
    chrypka: zakres(chrypkaBaza + (rola === "trener" ? 0.12 : 0) + (rola === "kibic" || rola === "kibice" ? 0.15 : 0) + 0.12 * stary, 0, 0.85),
    oddech: zakres(Math.pow(r(), 1.6) * 0.45 + (plec === "K" ? 0.08 : 0) + 0.1 * stary, 0, 0.7),
    nosowosc: zakres(Math.pow(r(), 3) * 0.7, 0, 0.7),
    cialo: zakres((budowa - 1) * 10 + g() * 1.3 + (plec === "M" ? 0.8 : -0.5), -3, 4.5),
    jasnosc: zakres(g() * 1.8 + 1.5 * mlody - 2.5 * stary, -6, 3.5),
    obecnosc: zakres(g() * 1.6 + 0.8, -2.5, 4),
    akcent: o.wlasny?.akcent ?? akcentZRegionu(o.region, rola, wiek, r),
  };
  if (o.wlasny) zastosujWlasny(p, o.wlasny);
  return p;
}

function zastosujWlasny(p: ProfilGlosu, w: WlasnyGlos) {
  p.f0 = f0Wieku(w.plec, w.wiek) * Math.pow(2, (w.wysokosc * 5) / 12);
  p.formant = zakres(1 + w.barwa * 0.12, 0.86, 1.16);
  p.tempo = zakres(Math.exp(w.tempo * 0.22), 0.78, 1.28);
  p.chrypka = zakres(w.chrypka, 0, 0.9);
  p.jitter = 0.004 + 0.012 * w.chrypka; p.shimmer = 0.03 + 0.08 * w.chrypka;
  const stary = zakres((w.wiek - 55) / 25, 0, 1);
  p.drzenie = stary > 0.4 ? 0.012 * stary : 0;
  p.jasnosc = zakres(p.jasnosc * 0.5 - 2.5 * stary + 2 * zakres((24 - w.wiek) / 8, 0, 1), -6, 3.5);
}

// ———————————————————————— podobieństwo głosów ————————————————————————
/** Odległość percepcyjna dwóch profili w jednostkach „ledwie słyszalnej różnicy” (JND). < 1 ≈ brzmią tak samo. */
export function odlegloscGlosow(a: ProfilGlosu, b: ProfilGlosu): number {
  if (a.model !== b.model) return 10;
  const st = (x: number, y: number) => Math.abs(12 * Math.log2(x / y));
  const d = [
    st(a.f0, b.f0) / 1.2, // półtony; ~1,2 st rozróżnialne dla barwy mówcy
    Math.abs(Math.log(a.formant / b.formant)) / 0.035,
    Math.abs(Math.log(a.tempo / b.tempo)) / 0.07,
    Math.abs(a.intonacja - b.intonacja) / 0.18,
    Math.abs(a.chrypka - b.chrypka) / 0.15, Math.abs(a.oddech - b.oddech) / 0.18, Math.abs(a.nosowosc - b.nosowosc) / 0.18,
    Math.abs(a.cialo - b.cialo) / 2.5, Math.abs(a.jasnosc - b.jasnosc) / 2.5, Math.abs(a.obecnosc - b.obecnosc) / 2.5,
    Math.abs(a.rytm - b.rytm) / 0.2, Math.abs(a.ekspresja - b.ekspresja) / 0.12, Math.abs(a.drzenie - b.drzenie) / 0.012,
    a.akcent !== b.akcent ? 1.5 : 0,
  ];
  return Math.sqrt(d.reduce((s, x) => s + x * x, 0));
}
/** Podobieństwo 0…1 (1 = identyczne). */
export const podobienstwoGlosow = (a: ProfilGlosu, b: ProfilGlosu) => Math.exp(-odlegloscGlosow(a, b) / 2);

/** Rejestr głosów użytych w sesji: gdy nowa osoba brzmiałaby prawie jak już słyszana (odległość < 1 JND), jej profil
 *  jest deterministycznie rozsuwany (ziarno z klucza; kolejność nie ma znaczenia — przesuwa się osoba o większym DNA). */
const REJESTR = new Map<string, ProfilGlosu>();
export function rozsunGlos(p: ProfilGlosu): ProfilGlosu {
  // sesja 7: tożsamość = DNA (+ rola, + własny głos) — ta sama osoba wołana pod różnym kluczem (id, „Imię Nazwisko”) to jeden głos,
  // a nie „kolizja” z samą sobą (wcześniej porównanie po kluczu rozsuwało osobę względem niej samej)
  const kl = `${p.dna}|${p.rola}|${p.f0.toFixed(3)}`; // f0 rozróżnia osobę z „własnym” głosem gracza
  const ist = REJESTR.get(kl);
  if (ist) return ist;
  let q = p;
  for (let proba = 0; proba < 12; proba++) {
    let kolizja: ProfilGlosu | null = null;
    for (const x of REJESTR.values()) if (x.dna !== q.dna && odlegloscGlosow(x, q) < 1) { kolizja = x; break; }
    if (!kolizja) break;
    // ziarno z DNA (nie z klucza): ta sama osoba rozsuwa się tak samo, jakkolwiek ją wołamy
    const r = losDna(haszDna(`rozsun:${p.dna}:${proba}`));
    // po kilku próbach kierunek losowy (przy ścianie zakresu stały kierunek wracał na tę samą kolizję) i ruch w rytmie / intonacji
    const k = proba < 4 ? (kolizja.dna < q.dna ? 1 : -1) : (r() < 0.5 ? 1 : -1);
    const d = proba < 4 ? 0 : 1;
    q = { ...q, f0: q.f0 * Math.pow(2, (k * (1.3 + r()) * 1.2) / 12), formant: zakres(q.formant * (1 + k * 0.04 * (1 + r())), 0.86, 1.16), tempo: zakres(q.tempo * (1 - k * 0.05), 0.8, 1.25),
      rytm: zakres(q.rytm + d * k * 0.25, 0.15, 0.9), intonacja: zakres(q.intonacja - d * k * 0.2, 0.65, 1.5) };
  }
  if (REJESTR.size > 4000) REJESTR.clear();
  REJESTR.set(kl, q);
  return q;
}

// ———————————————————————— parametry wypowiedzi ————————————————————————
/** Średnia wysokość modeli bazowych [Hz] (zmierzona testerem: scripts/glosy/tester.ts --kalibracja). */
export const F0_MODELU: Record<ModelGlosu, number> = { darkman: 114, gosia: 206, mc: 110 }; // mc: mediana zmierzona na syntezie (sesja 7, 23.12)

export interface Wypowiedz {
  model: ModelGlosu;
  /** noise_scale, length_scale, noise_w */ skale: [number, number, number];
  dsp: ParametryDsp;
  wymowa: OpcjeWymowy;
}
export interface Emocje { emocje?: number; intonacja?: { ton?: number; tempo?: number }; /** 2.1.18: nagłośnienie spikera wg szczebla — pełne (głośniki stadionu), skromne (kilka głośników), megafon (klasa C) */ naglosnienie?: "pelne" | "skromne" | "megafon" ; /** sesja 7: obiekt meczu (z dźwięku meczu) — spiker przez nagłośnienie tego stadionu / hali */ obiekt?: { rt60: number; odleglosc?: number; pojemnosc?: number; hala?: boolean; otwarte?: boolean } }

/** Sesja 7 (2.1.24): obiekt meczu dla nagłośnienia spikera z pogłosu dźwięku meczu (glosy/stan.ustawPoglosObiektu) — jedno miejsce dla
 *  silnika głosów (silnik.zObiektem) i testów; ta sama droga dla stadionu 11 × 11, hali i plaży (dzwiekFP → dzwiekMeczu). Zaokrąglone
 *  (rt60 do 0,1 s, odległość do 1 m), żeby pamięć kwestii trafiała. */
export const obiektZPoglosu = (p: { rt60: number; odleglosc?: number; pojemnosc?: number; hala?: boolean; otwarte?: boolean }): NonNullable<Emocje["obiekt"]> =>
  ({ rt60: Math.round(p.rt60 * 10) / 10, odleglosc: p.odleglosc != null ? Math.round(p.odleglosc) : undefined, pojemnosc: p.pojemnosc, hala: p.hala, otwarte: p.otwarte });
/** Sesja 7: nagłośnienie spikera na konkretnym obiekcie. Opóźnienia z geometrii (prędkość dźwięku 343 m/s; MODEL rozmieszczenia):
 *  — pełne (stadion): głośniki na wszystkich trybunach, słuchacz na trybunie słyszy też te naprzeciw (≈ 2 × odległość widza od środka)
 *    i za bramkami (≈ 1,5 ×); nowoczesny system z opóźnieniami stref — słabe echo, maleje z dachem (mniejszy rozrzut);
 *  — skromne: kilka głośników na słupach przy boisku, bez synchronizacji — wyraźne „podwójne” echo z dalszych słupów (≈ 40–100 m różnicy drogi);
 *  — megafon: jedno źródło, bez echa; hala: głośniki pod dachem blisko widzów — opóźnienie robi już odpowiedź impulsowa hali;
 *  plaża / plener bez trybun: brak odbić od trybuny naprzeciw. Zaokrąglone, żeby pamięć kwestii trafiała (ten sam obiekt → ten sam klucz). */
export function paSpikera(n: "pelne" | "skromne" | "megafon", o: NonNullable<Emocje["obiekt"]>): NonNullable<ParametryDsp["pa"]> {
  const r2 = (x: number) => Math.round(x * 100) / 100, od = Math.max(10, o.odleglosc ?? 30);
  if (n === "megafon" || o.hala || (o.otwarte && !o.hala)) return { rodzaj: o.hala && n !== "megafon" ? "pelne" : n, echo: [] };
  if (n === "skromne") return { rodzaj: n, echo: [{ t: r2((40 + od) / 343), g: 0.32 }, { t: r2((95 + od) / 343), g: 0.16 }] };
  const duzy = (o.pojemnosc ?? 0) >= 15000;
  return { rodzaj: n, echo: [{ t: r2((2 * od) / 343), g: duzy ? 0.1 : 0.16 }, { t: r2((1.5 * od) / 343), g: duzy ? 0.06 : 0.1 }].sort((a, b) => a.t - b.t) };
}

/** Profil osoby + rola + emocje → parametry syntezy i przetwarzania jednej wypowiedzi. */
export function parametryWypowiedzi(p: ProfilGlosu, rola: RolaGlosu, e: Emocje = {}): Wypowiedz {
  const em = zakres(e.emocje ?? 0, -1, 1), ton = e.intonacja?.ton ?? 0, tmp = e.intonacja?.tempo ?? 0;
  let f0 = p.f0 * Math.pow(2, (ton * 6) / 12), tempo = p.tempo * (1 + tmp), intonacja = p.intonacja, ekspresja = p.ekspresja, rytm = p.rytm;
  let akustyka: ParametryDsp["akustyka"] = "zwykla", chor = 0, krzyk = 0, przeciaganie = 0, poziomDb = -19;
  let pa: ParametryDsp["pa"];
  const pobudz = Math.max(0, em);
  switch (rola) {
    case "komentator": // dynamiczny: szybciej, szerzej melodycznie; przy golu krzyk i przeciągnięcie
      tempo *= 1.07 + pobudz * 0.12; intonacja *= 1.25 + pobudz * 0.55; ekspresja = Math.min(0.68, ekspresja + 0.06 + pobudz * 0.08);
      f0 *= 1 + pobudz * 0.32; krzyk = pobudz > 0.5 ? (pobudz - 0.4) * 1.1 : 0; przeciaganie = pobudz > 0.85 ? 0.6 : 0; akustyka = "studio"; poziomDb = -18 + pobudz * 3; break;
    case "spiker": // stadionowy: wolno, dobitnie, nagłośnienie i pogłos trybun
      tempo *= 0.9; intonacja *= 1.1; f0 *= 1.06 + pobudz * 0.1; krzyk = 0.15 + pobudz * 0.2; przeciaganie = 0.2 + pobudz * 0.3; akustyka = "stadion"; poziomDb = -17;
      // 2.1.18: megafon (klasa C) — istniejący filtr pasmowy 320–3400 Hz („telefon”), mocniej i bez pogłosu trybun; skromne głośniki — ciszej
      if (e.naglosnienie === "megafon") { akustyka = "telefon"; krzyk = Math.min(1, krzyk + 0.25); poziomDb = -15; }
      else if (e.naglosnienie === "skromne") poziomDb = -20;
      if (e.obiekt) { akustyka = "stadion"; pa = paSpikera(e.naglosnienie ?? "pelne", e.obiekt); }
      break;
    case "dziennikarz": case "narrator": case "tlumacz": // neutralnie, czysto
      intonacja *= 0.95; akustyka = "studio"; break;
    case "kibice": // chóralnie: monotonnie, głośno, wiele gardeł
      tempo *= 0.92; intonacja = 0.7; f0 *= 1.2 + pobudz * 0.12; krzyk = 0.45; akustyka = "chor"; chor = 6; przeciaganie = 0.3; poziomDb = -17; break;
    case "kibic": krzyk = 0.35 + pobudz * 0.5; f0 *= 1.1 + pobudz * 0.2; break;
    case "prezes": tempo *= 0.95; intonacja *= 0.9; break;
    case "trener": if (pobudz > 0.4) { krzyk = (pobudz - 0.3) * 0.8; f0 *= 1 + pobudz * 0.2; } break;
    case "sedzia": intonacja *= 0.85; tempo *= 1.02; break;
    default: break;
  }
  if (em < 0) { tempo *= 1 + em * 0.1; f0 *= 1 + em * 0.06; intonacja *= 1 + em * 0.35; ekspresja *= 1 + em * 0.15; } // smutek/zmęczenie: wolniej, niżej, płasko
  rytm = zakres(rytm * (1 + pobudz * 0.4), 0.1, 1);
  const ak = p.akcent;
  const wymowa: OpcjeWymowy = { sandhi: ak === "krakowsko-poznanski" || ak === "slaski" || ak === "podhalanski", mazurzenie: ak === "podhalanski" || ak === "mazowiecki-gwarowy", akcentInicjalny: ak === "podhalanski" && (rola === "kibic" || rola === "kibice") };
  if (ak === "slaski" || ak === "kresowy" || ak === "kaszubski") tempo *= ak === "kresowy" ? 0.95 : 0.97;
  const dsp: ParametryDsp = {
    ton: f0 / F0_MODELU[p.model], formant: p.formant, intonacja: zakres(intonacja, 0.4, 2.2),
    // chrypka bez szumu: szorstkość z nieregularności okresów (jitter) i amplitudy (shimmer)
    jitter: p.jitter + 0.004 * p.chrypka, shimmer: p.shimmer + 0.04 * p.chrypka, drzenie: p.drzenie,
    chrypka: zakres(p.chrypka + krzyk * 0.1, 0, krzyk > 0.3 ? 0.55 : 0.9), oddech: p.oddech, nosowosc: p.nosowosc,
    cialo: p.cialo, jasnosc: p.jasnosc + krzyk * 1.5, obecnosc: p.obecnosc,
    melodia: ak === "slaski" ? "slaska" : ak === "kresowy" ? "kresowa" : ak === "podhalanski" ? "podhalanska" : ak === "kaszubski" ? "kaszubska" : "brak",
    przeciaganie, akustyka, chor, krzyk: zakres(krzyk, 0, 1), ziarno: p.dna, poziomDb,
    ...(pa ? { pa } : {}),
  };
  return { model: p.model, skale: [ekspresja, 1 / zakres(tempo, 0.6, 1.6), rytm], dsp, wymowa };
}

// ———————————————————————— awaryjnie: Web Speech ————————————————————————
/** Parametry głosu systemowego (gdy brak modeli/WASM): wysokość i tempo wynikają z tego samego profilu. */
export function parametryWebSpeech(p: ProfilGlosu, rola: RolaGlosu, e: Emocje = {}): { pitch: number; rate: number; volume: number } {
  const w = parametryWypowiedzi(p, rola, e);
  const bazowe = p.plec === "K" ? 205 : 115; // typowa wysokość głosów systemowych
  const f0 = w.dsp.ton * F0_MODELU[p.model];
  // Web Speech: pitch 0–2 (1 = naturalna); ~1 oktawa na jednostkę
  const pitch = zakres(1 + Math.log2(f0 / bazowe) * 0.9 + (w.dsp.formant - 1) * 0.8, 0.3, 1.9);
  const rate = zakres(1 / w.skale[1], 0.6, 1.6);
  return { pitch, rate, volume: rola === "spiker" && e.naglosnienie === "megafon" ? 0.8 : rola === "spiker" && e.naglosnienie === "skromne" ? 0.9 : 1 };
}
