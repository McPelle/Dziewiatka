// Silnik dźwięku przestrzennego meczu — ładowany LENIWIE (src/ui/leniwe/dzwiekPrzestrzenny.ts) i wpinany hakiem
// w dzwiekMeczu: wszystkie zdarzenia (piłka, gwizdek, okrzyki, reakcje) dostają pozycję w stadionie i grają przez
// PannerNode względem kamery 3D (albo wirtualnej kamery TV, gdy widok 2D), gwar trybun rozkłada się na sektory,
// młyn i klatka gości grają rytmiczny doping (bębny, klaskanie, śpiew bez słów), okolica z OSM dokłada psy, auta,
// dzwon i kosiarkę, pogłos zależy od stadionu i pogody, a całość idzie przez ducking pod głos, limiter i (opcjonalnie) mono.
import type { StanGry } from "../../../engine/types";
import { Los, zakres } from "../dsp";
import { dzwiekMeczu } from "../dzwiekMeczu";
import type { ParametryZdarzenia, TypZdarzenia } from "../generator";
import { profilStadionu, type ProfilStadionu } from "../profil";
import { akustykaMeczu, profilPogody } from "./akustyka";
import { kameraTV, refObszaru, pozycjaBramki, pozycjaSedziego, punktWSektorze, ukladStadionu, wzgledem } from "./geometria";
import { GrafPrzestrzenny, budzetUrzadzenia, type BudzetUrzadzenia, type TrybPrzestrzeni } from "./graf";
import type { HakPrzestrzeni, PozycjaZdarzenia } from "./hak";
import { planDzwieku, type MeczDoPlanu, type OpcjePlanu } from "./plan";
import { warstwyTlumu } from "./reakcje";
import { zrodlaOtoczenia, type OsmDzwieku } from "./otoczenie";
import { WARSTWY_OPCJI, glosnoscWarstwy, przyciszanie, subskrybujPrzestrzen, trybPrzestrzeni } from "./ustawienia";
import type { Akustyka, PlanDzwieku, Sluchacz, UkladStadionu, Warstwa, Wektor, WarstwyTlumu, ZrodloOtoczenia } from "./typy";

const SR = 22050;
const TRYBUNY: TypZdarzenia[] = ["gol", "pudlo", "uuu", "obrona", "gwizdy", "buczenie", "oklaski"];

class SilnikPrzestrzenny implements HakPrzestrzeni {
  private graf: GrafPrzestrzenny | null = null;
  private u: UkladStadionu; private tl: WarstwyTlumu; private ak: Akustyka; private p: ProfilStadionu;
  private pilkaPoz: Wektor = [0, 0.2, 0];
  private kamera: Sluchacz | null = null; private kameraT = -9;
  private los: Los; private budzet: BudzetUrzadzenia;
  private obszary = new Map<string, AudioNode>();
  private doping: { buf: AudioBuffer | null; nast: number; gra: AudioBufferSourceNode | null }[] = [];
  private otocz: { z: ZrodloOtoczenia; nast: number; zagrane: Set<number>; licz: number }[] = [];
  private minuta = 0; private ostTrener: "dom" | "gosc" = "dom";
  private interwal: ReturnType<typeof setInterval> | null = null; private odsub: (() => void) | null = null;
  private zegar = { audio: 0, sciana: 0, zle: 0 };

  constructor(readonly plan: PlanDzwieku, private domId: string, osm: OsmDzwieku | null) {
    this.p = dzwiekMeczu.profil ?? profilStadionu({ klucz: plan.klucz, pojemnosc: plan.pojemnosc, poziom: plan.poziom, zadaszenie: plan.zadaszenie });
    this.u = ukladStadionu({ klucz: plan.klucz, pojemnosc: plan.pojemnosc, poziom: plan.poziom, trybuny: plan.trybuny, gosci: plan.gosci, mlynZa: plan.mlynZa });
    this.tl = warstwyTlumu(plan.widzow, this.u);
    this.ak = akustykaMeczu(this.p, plan.widzow, plan.pogoda);
    this.los = new Los(`przestrzen:${plan.klucz}`);
    this.budzet = budzetUrzadzenia();
    const zr = zrodlaOtoczenia(osm, this.p, { godzina: plan.godzina, dzienTygodnia: plan.dzienTygodnia, miesiac: plan.miesiac, pogoda: plan.pogoda, widzow: plan.widzow, noc: plan.noc });
    this.otocz = zr.slice(0, this.budzet.lekki ? 2 : 5).map((z) => ({ z, nast: z.naMin > 0 ? this.los.wykl(60 / z.naMin) : Infinity, zagrane: new Set(), licz: 0 }));
  }

  /** Start: graf na kontekście silnika bazowego, hak, synteza dopingu. false = brak dźwięku. */
  start(): boolean {
    const ctx = dzwiekMeczu.kontekst, szyny = dzwiekMeczu.szyny;
    if (!ctx || !szyny) return false;
    const t = trybPrzestrzeni();
    const tryb: TrybPrzestrzeni = t !== "auto" ? t : ctx.destination.maxChannelCount < 2 ? "mono" : this.budzet.hrtf ? "hrtf" : "stereo";
    const warstwy: Partial<Record<Warstwa, number>> = {}; for (const { w } of WARSTWY_OPCJI) warstwy[w] = glosnoscWarstwy(w);
    this.graf = new GrafPrzestrzenny(ctx, { trybuny: szyny.trybuny, boisko: szyny.boisko, wyjscie: ctx.destination }, { tryb, maxZrodel: this.budzet.maxZrodel, powietrze: this.budzet.powietrze, wspPowietrza: this.ak.powietrze, warstwy });
    this.graf.ustawSluchacza(kameraTV(this.u, this.pilkaPoz), false);
    dzwiekMeczu.gosci = this.plan.gosci;
    dzwiekMeczu.podlaczHak(this, this.graf.wejscie);
    // rytmiczny doping sektorów — synteza w workerze (pętle)
    this.doping = this.plan.doping.sektory.map(() => ({ buf: null, nast: Infinity, gra: null }));
    this.plan.doping.sektory.forEach((d, i) => {
      const glos = { f0: this.p.f0, bebenF: d.sektor === "mlyn" ? this.p.bebenF : this.p.bebenF * 1.12, meskie: this.p.meskie };
      dzwiekMeczu.zlecSynteze({ r: "dopingRytm", d, glos, ziarno: `${this.plan.klucz}|doping-rytm|${d.sektor}`, sr: SR }, (w) => {
        const b = dzwiekMeczu.buforZ(w); if (!b || !this.graf) return;
        this.doping[i].buf = b; this.doping[i].nast = ctx.currentTime + (d.sektor === "mlyn" ? this.los.od(8, 25) : this.los.od(20, 45));
      }, 7);
    });
    this.interwal = setInterval(() => this.przycinaj(), 150);
    this.odsub = subskrybujPrzestrzen(() => this.ustawienia());
    return true;
  }

  // ——— hak ———
  parametry(typ: TypZdarzenia, par: ParametryZdarzenia): ParametryZdarzenia {
    if (typ === "gwizdek") return { ...par, styl: par.styl ?? this.plan.sedzia, klucz: par.klucz?.startsWith("sedzia:") ? this.plan.sedzia.klucz : par.klucz ?? this.plan.sedzia.klucz };
    if (typ === "okrzykTrenera") {
      const klub = par.klucz?.startsWith("trener:") ? par.klucz.slice(7) : "";
      this.ostTrener = klub && klub !== this.domId ? "gosc" : "dom";
      return { ...par, klucz: this.ostTrener === "dom" ? this.plan.trenerzy.dom : this.plan.trenerzy.gosc };
    }
    return par;
  }
  pozycja(typ: TypZdarzenia, par: ParametryZdarzenia): PozycjaZdarzenia | null {
    if (!this.graf) return null;
    const L = this.los;
    if (par.skad === "gosci" || typ === "golGosci") return this.u.gosci ? { obszar: "gosci", warstwa: "trybuny" } : { obszar: "dom", warstwa: "trybuny" };
    if (typ === "doping" || typ === "beben") return { obszar: "mlyn", warstwa: "doping" };
    if (par.skad === "dom" || par.skad === "wszyscy" || TRYBUNY.includes(typ)) {
      if (typ === "gol") this.psyReaguja();
      return { obszar: par.skad === "wszyscy" ? "wszyscy" : "dom", warstwa: "trybuny" };
    }
    if (typ === "okrzykKibica") { const s = this.u.sektory[Math.min(this.u.sektory.length - 1, Math.floor(L.f() * this.u.sektory.length))]; return { punkt: punktWSektorze(s, L), warstwa: "trybuny" }; }
    if (par.x != null && (typ === "kopniecie" || typ === "odbicie" || typ === "okrzykZawodnika")) this.pilkaPoz = [zakres(par.x, -1, 1) * 50, 0.2, this.pilkaPoz[2]];
    const b = this.pilkaPoz;
    switch (typ) {
      case "kopniecie": return { punkt: [b[0], 0.2, b[2]], warstwa: "boisko" };
      case "odbicie": return { punkt: par.powierzchnia && par.powierzchnia !== "murawa" && par.powierzchnia !== "sztuczna" && par.powierzchnia !== "cialo" ? pozycjaBramki(b[0]) : [b[0], 0.1, b[2]], warstwa: "boisko" };
      case "gwizdek": return { punkt: pozycjaSedziego(b, this.minuta), warstwa: "boisko" };
      case "okrzykZawodnika": return { punkt: [b[0] + L.z() * 15, 1.7, zakres(b[2] + L.z() * 18, -33, 33)], warstwa: "boisko" };
      case "okrzykBramkarza": { const g = pozycjaBramki(b[0]); return { punkt: [g[0] - Math.sign(g[0]) * 4, 1.8, 0], warstwa: "boisko" }; }
      case "okrzykTrenera": return { punkt: this.ostTrener === "dom" ? this.u.laweczki.dom : this.u.laweczki.gosc, warstwa: "boisko" };
    }
    return null;
  }
  wejscie(poz: PozycjaZdarzenia) {
    const g = this.graf; if (!g) return null;
    if ("punkt" in poz) { const z = g.zrodlo(poz.punkt, poz.warstwa); return { wezel: z.wezel, zwolnij: z.zwolnij }; }
    return { wezel: this.obszar(poz.obszar, poz.warstwa), zwolnij: () => undefined };
  }
  wejsciePetli(rodzaj: "gwar" | "pogoda" | "otoczenie"): AudioNode | null {
    const g = this.graf; if (!g) return null;
    if (rodzaj === "pogoda") return g.warstwy.pogoda;
    if (rodzaj === "otoczenie") return g.warstwy.otoczenie;
    // gwar: sektory z wagą z frekwencji, dekorelowane opóźnieniami (jedna pętla → kilka „różnych” trybun)
    const ile = this.budzet.lekki ? 2 : 5;
    const sekt = this.u.sektory.map((s, i) => ({ id: `sektor:${s.id}`, poz: s.poz, w: this.tl.sektory[i].g + 1e-3, ref: refObszaru(this.u, s.poz) })).sort((a, b) => b.w - a.w).slice(0, ile);
    return g.powierzchnia(sekt, "trybuny", true);
  }
  profilIR(p: ProfilStadionu, zap: number) { return profilPogody(p, this.ak, zap); }
  pilka(x: number, z?: number) { this.pilkaPoz = [zakres(x, -1, 1) * 52, 0.2, zakres(z ?? this.pilkaPoz[2] / 34, -1, 1) * 34]; }
  minuta_(min: number) { this.minuta = min; }
  /** Kamera z widoku 3D (pozycja i punkt patrzenia w układzie boiska). */
  ustawKamere(poz: Wektor, cel: Wektor) { this.kamera = { poz, cel }; this.kameraT = dzwiekMeczu.kontekst?.currentTime ?? 0; }

  tik(t: number) {
    const g = this.graf; if (!g) return;
    // słuchacz: kamera 3D (gdy świeża) albo wirtualna kamera TV prowadząca piłkę
    const s = this.kamera && t - this.kameraT < 1.5 ? this.kamera : kameraTV(this.u, this.pilkaPoz);
    g.ustawSluchacza(s);
    // wiatr kołysze trybunami (dźwięk „pływa”) — co sekundę, małe przesunięcia
    if (this.ak.kolysanie > 0.3 && Math.floor(t * 4) % 4 === 0) for (const sk of this.u.sektory) g.przesunKotwice(`sektor:${sk.id}`, "trybuny", [sk.poz[0] + this.los.z() * this.ak.kolysanie, sk.poz[1], sk.poz[2] + this.los.z() * this.ak.kolysanie], 0.8);
    this.tikDoping(t);
    this.tikOtoczenie(t);
    this.straznik(t);
  }
  stop() {
    if (this.interwal) clearInterval(this.interwal); this.interwal = null;
    this.odsub?.(); this.odsub = null;
    for (const d of this.doping) { try { d.gra?.stop(); } catch { /* */ } }
    this.graf?.zwolnijWszystko(); this.graf = null; this.obszary.clear();
    if (aktywny === this) aktywny = null;
  }

  // ——— wnętrze ———
  private obszar(o: "dom" | "gosci" | "mlyn" | "wszyscy", w: Warstwa): AudioNode {
    const k = `${o}|${w}`, g = this.graf!; let n = this.obszary.get(k);
    if (n) return n;
    if (o === "mlyn") n = g.kotwica("mlyn", this.u.mlyn, w, refObszaru(this.u, this.u.mlyn));
    else if (o === "gosci" && this.u.gosci) n = g.kotwica("gosci", this.u.gosci, w, refObszaru(this.u, this.u.gosci));
    else {
      // reakcja całych trybun: sektory gospodarzy, opóźnienie = droga dźwięku do kamery (daleka trybuna „dochodzi” później)
      const sekt = this.u.sektory.filter((s) => s.udzial > 0.04).map((s) => ({ id: `sektor:${s.id}`, poz: s.poz, w: s.udzial, ref: refObszaru(this.u, s.poz) }));
      const wej = g.ctx.createGain(), suma = sekt.reduce((a, b) => a + b.w, 0) || 1, sl = g.sluchacz;
      for (const s of sekt) {
        const d = g.ctx.createDelay(1), gg = g.ctx.createGain();
        d.delayTime.value = Math.min(0.5, wzgledem(s.poz, sl).d / this.ak.c); gg.gain.value = Math.sqrt(s.w / suma);
        wej.connect(d); d.connect(gg); gg.connect(g.kotwica(s.id, s.poz, w, s.ref));
      }
      n = wej;
    }
    this.obszary.set(k, n); return n;
  }
  private tikDoping(t: number) {
    const g = this.graf!, ctx = g.ctx, e = dzwiekMeczu.emocjaTrybun;
    this.plan.doping.sektory.forEach((d, i) => {
      const st = this.doping[i]; if (!st?.buf || st.gra || t < st.nast) return;
      // rytmiczny doping: 2–4 obiegi pętli, wejście/wyjście płynne; częściej przy emocjach
      const obiegi = 2 + Math.round(e * 2), dl = st.buf.duration * obiegi;
      const src = ctx.createBufferSource(), gg = ctx.createGain();
      src.buffer = st.buf; src.loop = true; gg.gain.value = 0;
      const sila = zakres(0.45 + 0.6 * d.sila * (0.6 + 0.4 * e), 0.1, 1.2);
      gg.gain.setTargetAtTime(sila, t, 0.6); gg.gain.setTargetAtTime(0, t + dl - 1.2, 0.5);
      const cel = d.sektor === "gosci" && this.u.gosci ? this.obszar("gosci", "doping") : this.obszar("mlyn", "doping");
      src.connect(gg); gg.connect(cel); src.start(t); src.stop(t + dl + 1);
      st.gra = src; src.onended = () => { st.gra = null; try { gg.disconnect(); } catch { /* */ } };
      st.nast = t + dl + this.los.wykl(d.co) * (1.4 - e * 0.6);
      // zgoda: druga trybuna odpowiada zaraz po (wspólny doping na zmianę)
      if (this.plan.doping.wspolny) for (const [j, inny] of this.doping.entries()) if (j !== i && inny.buf && !inny.gra) inny.nast = Math.min(inny.nast, t + dl + 0.5);
    });
  }
  private tikOtoczenie(t: number) {
    for (const o of this.otocz) {
      const z = o.z;
      // harmonogram w minutach meczu (dzwon o pełnej godzinie, kosiarka od…)
      for (const m of z.harmonogram) if (!o.zagrane.has(m) && this.minuta >= m) { o.zagrane.add(m); this.zagrajOtoczenie(o, z.rodzaj === "kosiarka" ? 40 : 24); }
      if (t >= o.nast) { o.nast = t + this.los.wykl(60 / Math.max(0.01, z.naMin)); this.zagrajOtoczenie(o, z.rodzaj === "auto" || z.rodzaj === "traktor" ? this.los.od(6, 11) : z.rodzaj === "pociag" ? this.los.od(14, 22) : 3); }
    }
  }
  private zagrajOtoczenie(o: { z: ZrodloOtoczenia; licz: number }, sek: number) {
    const z = o.z, n = ++o.licz;
    dzwiekMeczu.zlecSynteze({ r: "otoczenieJedno", rodzaj: z.rodzaj, ziarno: `${z.ziarno}|${z.rodzaj === "pies" ? n % 3 : n}`, sek, sr: SR }, (w) => {
      const g = this.graf, b = dzwiekMeczu.buforZ(w); if (!g || !b) return;
      const ctx = g.ctx, src = ctx.createBufferSource(), gg = ctx.createGain(), zr = g.zrodlo(z.poz, "otoczenie", z.rodzaj === "dzwon" ? 60 : 15);
      gg.gain.value = z.g * 0.9; src.buffer = b; src.connect(gg); gg.connect(zr.wezel);
      if (z.do) g.przejazd(zr, z.poz, z.do, b.duration);
      src.onended = () => { try { gg.disconnect(); } catch { /* */ } zr.zwolnij(); };
      src.start();
    }, 8);
  }
  /** Psy na wsi odpowiadają na gola (tłum je budzi). */
  private psyReaguja() { for (const o of this.otocz) if (o.z.rodzaj === "pies" && this.los.szansa(0.7)) setTimeout(() => this.zagrajOtoczenie(o, 3), this.los.od(1200, 3500)); }
  /** Ducking pod komentarz/głos (speechSynthesis) — co 150 ms. */
  private przycinaj() {
    const mowi = przyciszanie() && typeof window !== "undefined" && !!window.speechSynthesis?.speaking;
    this.graf?.przycisz(mowi || zewnetrzneMowienie > 0);
  }
  private ustawienia() {
    const g = this.graf; if (!g) return;
    for (const { w } of WARSTWY_OPCJI) g.ustawWarstwe(w, glosnoscWarstwy(w));
    const t = trybPrzestrzeni(), ctx = g.ctx;
    const nowy: TrybPrzestrzeni = t !== "auto" ? t : ctx.destination.maxChannelCount < 2 ? "mono" : this.budzet.hrtf ? "hrtf" : "stereo";
    if (nowy !== g.tryb) g.ustawTryb(nowy);
  }
  /** Strażnik CPU: gdy zegar audio wyraźnie nie nadąża za ścianą (przerwy w dźwięku) — tańszy tryb. */
  private straznik(t: number) {
    const teraz = typeof performance !== "undefined" ? performance.now() / 1000 : Date.now() / 1000;
    const z = this.zegar, dA = t - z.audio, dS = teraz - z.sciana;
    if (z.sciana > 0 && dS > 0.2 && dS < 2) { if (dA < dS * 0.8) z.zle++; else z.zle = Math.max(0, z.zle - 1); if (z.zle >= 6) { z.zle = 0; this.graf?.degraduj(); } }
    z.audio = t; z.sciana = teraz;
  }
  diagnostyka() {
    return { plan: { widzow: this.plan.widzow, gosci: this.plan.gosci, pogoda: this.plan.pogoda.kod, nastroj: this.plan.atmosfera.nastroj }, tlum: this.tl.opis, akustyka: this.ak.opis, budzet: this.budzet, graf: this.graf ? { tryb: this.graf.tryb, kotwic: this.graf.liczbaKotwic, ...this.graf.stat } : null, otoczenie: this.otocz.map((o) => o.z.opis), doping: this.plan.doping.sektory.length };
  }
}

let aktywny: SilnikPrzestrzenny | null = null;
let zewnetrzneMowienie = 0;

/** Start dźwięku przestrzennego meczu (po dzwiekMeczu.start). `wid3D` — czy widok 3D (otoczenie OSM i tak wczytane). */
export async function uruchom(s: StanGry, m: MeczDoPlanu, o: OpcjePlanu & { wid3D?: boolean }) {
  aktywny?.stop(); aktywny = null;
  if (!dzwiekMeczu.aktywny) return null;
  const plan = planDzwieku(s, m, o);
  // okolica z OSM tylko tam, gdzie ją słychać (niższe ligi) — i bez dociągania 9 MB danych na słabym telefonie w 2D
  let osm: OsmDzwieku | null = null;
  if (plan.poziom >= 4 && (o.wid3D || !budzetUrzadzenia().lekki)) {
    try { const mod = await import("../../three/otoczenieDane"); osm = mod.otoczenieKlubu(plan.nazwaKlubu); } catch { osm = null; }
  }
  if (!dzwiekMeczu.aktywny) return null;
  const sil = new SilnikPrzestrzenny(plan, m.dom.klubId, osm);
  if (!sil.start()) return null;
  aktywny = sil;
  if (typeof window !== "undefined") (window as any).__dzwiekPrzestrzenny = { diagnostyka: () => aktywny?.diagnostyka() };
  return sil;
}
export function ustawKamere(poz: Wektor, cel: Wektor) { aktywny?.ustawKamere(poz, cel); }
/** Zewnętrzny komentarz (np. lektor transmisji spoza speechSynthesis): przycisz trybuny na czas mówienia. */
export function mowienie(wl: boolean) { zewnetrzneMowienie = Math.max(0, zewnetrzneMowienie + (wl ? 1 : -1)); }
export function zatrzymaj() { aktywny?.stop(); aktywny = null; }
