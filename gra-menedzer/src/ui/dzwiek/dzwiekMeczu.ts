// Silnik dźwięku meczu na żywo (Web Audio): gwar trybun w dwóch pętlach (spokój ↔ wrzenie, przenikanie wg emocji),
// pogłos stadionu (ConvolverNode z odpowiedzią impulsową profilu), pogoda i otoczenie, zdarzenia z boiska i z trybun.
// Cała synteza idzie do dwóch Web Workerów (lekki: boisko — gwizdek, piłka, okrzyki; ciężki: trybuny, pętle, pogoda),
// główny wątek tylko kopiuje gotowe bufory do Web Audio. Bez workera — awaryjnie po kawałku w czasie bezczynności.
// Reakcje trzymane są w puli — gol brzmi od razu, a po użyciu pula dorabia nowy wariant (każdy inny, deterministyczny z klucza + licznika).
// Autoodtwarzanie: kontekst powstaje/wznawia się dopiero po geście (start() wołany z dotknięcia; inaczej czekamy na
// pierwszy pointerdown/keydown). Głośność i wyciszenie — localStorage (ekran: Więcej → Muzyka → Dźwięk meczu).
import { Los, Praca, zakres } from "./dsp";
import type { ParametryZdarzenia, TypZdarzenia } from "./generator";
import { POZIOMY } from "./mikser";
import { profilStadionu, rt60Przy, type KodPogody, type ProfilStadionu, type WejscieStadionu } from "./profil";
import { skalaTlumu } from "./tlum";
import { ustawPoglosObiektu } from "../glosy/stan";
import { wykonajZlecenie, type DoWorkera, type Wynik, type ZWorkera, type Zlecenie } from "./zlecenia";
import { KOD_WORKERA } from "./workerKod";
import { daneDopingu } from "../../engine/generatorKibicow/doping";
import { doGlosu } from "../../engine/przyspiewki";
import type { HakPrzestrzeni, PozycjaZdarzenia } from "./przestrzen/hak";
import { reakcjaNaAkcje, type KontekstReakcji, type RodzajAkcji } from "./przestrzen/reakcje";

// ——— ustawienia (localStorage) ———
const LS = (k: string, d: string) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
const zapiszLS = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* */ } };
const sluchacze = new Set<() => void>();
const powiadom = () => sluchacze.forEach((f) => { try { f(); } catch { /* */ } });
export const subskrybujDzwiekMeczu = (f: () => void) => { sluchacze.add(f); return () => { sluchacze.delete(f); }; };
export const glosnoscMeczu = () => zakres(Number(LS("dzwiekMeczuGlosnosc", "0.8")) || 0, 0, 1);
export const glosnoscTrybun = () => zakres(Number(LS("dzwiekMeczuTrybuny", "0.8")) || 0, 0, 1);
export const wyciszonyMecz = () => LS("dzwiekMeczuWyciszony", "0") === "1";
export function ustawGlosnoscMeczu(v: number) { zapiszLS("dzwiekMeczuGlosnosc", String(zakres(v, 0, 1))); dzwiekMeczu.odswiezGlosnosc(); powiadom(); }
export function ustawGlosnoscTrybun(v: number) { zapiszLS("dzwiekMeczuTrybuny", String(zakres(v, 0, 1))); dzwiekMeczu.odswiezGlosnosc(); powiadom(); }
export function ustawWyciszenieMeczu(v: boolean) { zapiszLS("dzwiekMeczuWyciszony", v ? "1" : "0"); dzwiekMeczu.odswiezGlosnosc(); powiadom(); }

/** Parametry startu meczu. */
export interface StartDzwieku extends WejscieStadionu { widzow: number; emocja?: number; pogoda?: KodPogody; sedzia?: string; gospodarz?: string; gosc?: string; /** Kibice gości (klatka). */ gosciKibicow?: number }

const SR_TLUM = 22050, SR_EF = 44100;
const CIEZKIE: TypZdarzenia[] = ["gol", "golGosci", "pudlo", "uuu", "obrona", "gwizdy", "buczenie", "oklaski", "doping"];
const PULA: Partial<Record<TypZdarzenia, number>> = { gol: 2, pudlo: 1, uuu: 1, obrona: 1, gwizdy: 1, oklaski: 1, golGosci: 1, doping: 1 };
/** Wysyłka do pogłosu źródła punktowego w trybie przestrzennym (bufor bez wypalonej odległości). */
const POGLOS_PUNKTU = 0.2;
const teraz = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

interface Zadanie { z: Zlecenie; gotowe: (w: Wynik) => void; prio: number; epoka: number; gen?: Praca<Wynik> }
interface Petla { src: AudioBufferSourceNode; g: GainNode; cel: AudioNode; sw?: GainNode; rodzaj: "gwar" | "pogoda" | "otoczenie" }

class DzwiekMeczu {
  private ctx: AudioContext | null = null;
  private wyj: GainNode | null = null; private komp: DynamicsCompressorNode | null = null; private przytl: BiquadFilterNode | null = null;
  private trybuny: GainNode | null = null; private boisko: GainNode | null = null; private poglos: ConvolverNode | null = null; private wysylka: GainNode | null = null;
  private bedA: Petla | null = null; private bedB: Petla | null = null; private pogoda: Petla[] = []; private otocz: Petla | null = null;
  private p: ProfilStadionu | null = null; private widzow = 0; private emocja = 0.2; private emocjaCel = 0.2;
  private licz: Record<string, number> = {};
  private pula = new Map<TypZdarzenia, Wynik[]>(); private wToku = new Map<TypZdarzenia, number>();
  private zadania: Zadanie[] = []; private pompaT: ReturnType<typeof setTimeout> | null = null;
  private workery: Worker[] | null | undefined; private czekaja = new Map<number, Zadanie>(); private nastId = 1; private epoka = 0;
  private auto: ReturnType<typeof setInterval> | null = null; private losAuto: Los | null = null;
  private nastOkrzyk = 0; private nastDoping = 0; private ostatnie = new Map<string, number>();
  private gospodarz = ""; private miasto = ""; private sedzia = ""; private dziala = false;
  private odblokowanie: (() => void) | null = null;
  private stat = { glownyMs: 0, maxMs: 0, zlecen: 0, wynikow: 0 };
  /** Silnik przestrzenny (ładowany leniwie — przestrzen/index.ts) i jego hak. */
  private hak: HakPrzestrzeni | null = null; private wyjscieDo: AudioNode | null = null;
  private ciszaT: GainNode | null = null;
  /** Diagnostyka: czas pracy dźwięku na głównym wątku (ms), najdłuższy pojedynczy kawałek, czy działają workery. */
  statystyki() { return { ...this.stat, workery: !!this.workery, kolejkaGlowna: this.zadania.length, czeka: this.czekaja.size }; }
  private licz_(t0: number) { const d = teraz() - t0; this.stat.glownyMs += d; if (d > this.stat.maxMs) this.stat.maxMs = d; }

  /** Czy przeglądarka daje Web Audio. */
  dostepny(): boolean { return typeof window !== "undefined" && !!((window as any).AudioContext || (window as any).webkitAudioContext) && LS("dz_dzwiek_wyl", "0") !== "1"; } // „dz_dzwiek_wyl” — wyłącznik diagnostyczny (pomiary wydajności)
  get aktywny() { return this.dziala; }

  /** Start dźwięku meczu (najlepiej z obsługi dotknięcia — zasady autoodtwarzania). */
  start(u: StartDzwieku) {
    if (!this.dostepny()) return;
    this.stop();
    try {
      this.ctx ??= new ((window as any).AudioContext || (window as any).webkitAudioContext)();
      this.odblokuj();
      const c = this.ctx!;
      this.p = profilStadionu(u); this.widzow = Math.max(0, Math.round(u.widzow)); this.emocja = this.emocjaCel = u.emocja ?? 0.2;
      this.gospodarz = u.gospodarz ?? u.nazwaKlubu ?? ""; this.miasto = u.miasto ?? ""; this.sedzia = u.sedzia ?? u.klucz;
      this.gosci = Math.max(0, Math.round(u.gosciKibicow ?? 0));
      this.licz = {}; this.pula.clear(); this.wToku.clear(); this.ostatnie.clear();
      this.losAuto = new Los(`${u.klucz}|auto`);
      // łańcuch: [trybuny + boisko + pogłos] → przytłumienie (śnieg/mgła) → kompresor → głośność → wyjście
      this.wyj = c.createGain(); this.komp = c.createDynamicsCompressor(); this.komp.threshold.value = -14; this.komp.ratio.value = 3; this.komp.attack.value = 0.01; this.komp.release.value = 0.25;
      this.przytl = c.createBiquadFilter(); this.przytl.type = "lowpass"; this.przytl.frequency.value = 18000;
      const hp = c.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 45; // bez dudnienia poniżej słyszalnego basu
      this.przytl.connect(hp); hp.connect(this.komp); this.komp.connect(this.wyj); this.wyj.connect(this.wyjscieDo ?? c.destination);
      this.trybuny = c.createGain(); this.boisko = c.createGain(); this.ciszaT = c.createGain(); this.trybuny.connect(this.ciszaT); this.ciszaT.connect(this.przytl); this.boisko.connect(this.przytl);
      this.poglos = c.createConvolver(); this.poglos.normalize = false; this.wysylka = c.createGain(); this.wysylka.gain.value = POZIOMY.poglos;
      this.przebudujPoglos();
      this.wysylka.connect(this.poglos); this.poglos.connect(this.przytl);
      this.dziala = true; this.odswiezGlosnosc();
      // kolejność pracy w tle: gwar spokojny → gol → reszta puli → gwar wrzący → pogoda/otoczenie
      this.zbudujGwar(0.15, "A");
      this.dopelnijPule("gol");
      this.zbudujGwar(0.85, "B");
      for (const t of Object.keys(PULA) as TypZdarzenia[]) if (t !== "gol") this.dopelnijPule(t);
      this.ustawPogode(u.pogoda ?? "slonce");
      if (this.p.okolica.ptaki + this.p.okolica.ruch > 0) this.zlec({ r: "otoczenie", o: { ...this.p.okolica, ptaki: u.pogoda === "deszcz" || u.pogoda === "snieg" || u.pogoda === "sztorm" ? 0 : this.p.okolica.ptaki }, sek: 24, ziarno: `${u.klucz}|otoczenie`, sr: SR_TLUM }, (w) => { this.otocz = this.petla(w, POZIOMY.otoczenie * (1 - skalaTlumu(this.widzow).masa * 0.8), "otoczenie"); }, 5);
      this.nastOkrzyk = c.currentTime + 3; this.nastDoping = c.currentTime + this.losAuto.od(20, 50);
      this.auto = setInterval(() => this.tik(), 250);
      if (typeof document !== "undefined") document.addEventListener("visibilitychange", this.widocznosc);
    } catch { this.dziala = false; }
  }

  stop() {
    ustawPoglosObiektu(null);
    this.dziala = false;
    if (this.auto) clearInterval(this.auto); this.auto = null;
    if (this.pompaT) { clearTimeout(this.pompaT); try { (window as any).cancelIdleCallback?.(this.pompaT); } catch { /* */ } } this.pompaT = null;
    this.zadania = []; this.czekaja.clear(); this.epoka++;
    for (const w of this.workery ?? []) { try { w.postMessage({ epoka: this.epoka, anuluj: true }); } catch { /* */ } }
    for (const l of [this.bedA, this.bedB, this.otocz, ...this.pogoda]) if (l) { try { l.src.stop(); } catch { /* */ } try { l.g.disconnect(); } catch { /* */ } }
    this.bedA = this.bedB = this.otocz = null; this.pogoda = [];
    try { this.wyj?.disconnect(); } catch { /* */ }
    this.wyj = this.komp = this.przytl = this.trybuny = this.boisko = this.poglos = this.wysylka = null;
    if (typeof document !== "undefined") document.removeEventListener("visibilitychange", this.widocznosc);
    try { this.hak?.stop(); } catch { /* */ } this.hak = null; this.wyjscieDo = null; this.ciszaT = null;
    try { if (this.ctx && this.ctx.state === "running") void this.ctx.suspend(); } catch { /* */ }
  }

  /** Frekwencja (ułamek pojemności 0–1 albo liczba widzów) i emocja trybun 0–1. */
  ustawTlum(frekwencja: number, emocja?: number) {
    if (emocja != null) this.emocjaCel = zakres(emocja, 0, 1);
    if (!this.p) return;
    const w = frekwencja <= 1 ? Math.round(frekwencja * this.p.pojemnosc) : Math.round(frekwencja);
    if (Math.abs(w - this.widzow) > Math.max(30, this.widzow * 0.3)) { this.widzow = w; this.pula.clear(); this.zbudujGwar(0.15, "A"); this.zbudujGwar(0.85, "B"); for (const t of Object.keys(PULA) as TypZdarzenia[]) this.dopelnijPule(t); }
    else this.widzow = w;
  }
  /** Zgodność ze starym API: napięcie akcji 0–1 → emocja. */
  napiecie(n: number) { this.emocjaCel = zakres(0.15 + n * 0.7, 0, 1); }

  /** Zdarzenie dźwiękowe meczu. */
  zdarzenie(typ: TypZdarzenia, par: ParametryZdarzenia = {}) { const t0 = teraz(); dziennik("z", typ, this.dziala); try { this.zdarzenieW(typ, par); } finally { this.licz_(t0); } }
  private zdarzenieW(typ: TypZdarzenia, par: ParametryZdarzenia) {
    if (!this.dziala || !this.ctx || !this.p) return;
    if (this.ctx.state === "suspended") void this.ctx.resume().catch(() => undefined);
    const t = this.ctx.currentTime, kl = typ === "gwizdek" ? `${typ}:${par.rodzaj ?? ""}` : typ;
    // te same zdarzenia z dwóch źródeł (widok 3D + relacja) w krótkim odstępie — grają raz
    const okno = CIEZKIE.includes(typ) ? 1.5 : typ === "gwizdek" ? 0.25 : 0;
    if (okno && t - (this.ostatnie.get(kl) ?? -9) < okno) return;
    this.ostatnie.set(kl, t);
    if (typ === "gol") { this.emocjaCel = 1; this.nastDoping = Math.min(this.nastDoping, t + 6); }
    if (typ === "golGosci") this.emocjaCel = Math.max(0.1, this.emocjaCel - 0.3);
    if (typ === "doping" && !par.tekst) par = { ...par, tekst: this.gospodarz, miasto: this.miasto };
    if (typ === "gwizdek" && !par.klucz) par = { ...par, klucz: this.sedzia };
    // przestrzeń: pozycja ustalana w chwili zdarzenia; źródło punktowe syntezowane w środku panoramy (kierunek daje PannerNode)
    let poz: PozycjaZdarzenia | null = null;
    try { if (this.hak?.parametry) par = this.hak.parametry(typ, par); } catch { /* */ }
    try { poz = this.hak?.pozycja(typ, par) ?? null; } catch { poz = null; }
    const ucin = par.ucin;
    // źródło punktowe: bez „wypalonej” panoramy i odległości — kierunek, odległość i powietrze daje PannerNode
    if (poz && "punkt" in poz) par = { ...par, x: 0, odleglosc: 3 };
    if (CIEZKIE.includes(typ)) {
      const lista = this.pula.get(typ);
      if (lista?.length && (!par.tekst || par.tekst === this.gospodarz) && par.udzial == null && par.sek == null) { this.graj(lista.shift()!, par.sila, poz, ucin); this.dopelnijPule(typ); return; }
      this.zlec({ r: "zdarzenie", typ, par, p: this.p, widzow: this.widzow, licznik: this.nast(typ), sr: SR_TLUM }, (w) => this.graj(w, 1, poz, ucin), 0);
      return;
    }
    if (typ === "okrzykKibica") { this.zlec({ r: "zdarzenie", typ, par, p: this.p, widzow: this.widzow, licznik: this.nast(typ), sr: SR_TLUM }, (w) => this.graj(w, 1, poz), 8); return; }
    this.zlec({ r: "zdarzenie", typ, par, p: this.p, widzow: this.widzow, licznik: this.nast(typ), sr: SR_EF }, (w) => this.graj(w, 1, poz), 0, true);
  }

  /** Pogoda: deszcz/wichura (krople + szum), wiatr (porywy, flagi), śnieg i mgła (przytłumienie). */
  ustawPogode(kod: KodPogody, sila = 1) {
    if (!this.ctx || !this.p || !this.przytl) return;
    for (const l of this.pogoda) { try { l.g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.8); l.src.stop(this.ctx.currentTime + 4); } catch { /* */ } }
    this.pogoda = [];
    this.przytl.frequency.setTargetAtTime(kod === "snieg" ? 6000 : kod === "mgla" ? 9000 : 18000, this.ctx.currentTime, 1);
    const p = this.p, los = new Los(`${p.klucz}|pogoda|${kod}`);
    const z = `${p.klucz}|pogoda|${kod}`; void los;
    if (kod === "deszcz" || kod === "sztorm") this.zlec({ r: "deszcz", I: (kod === "sztorm" ? 1.2 : 0.6) * sila, dach: p.dach, sek: 9, ziarno: `${z}|d`, sr: SR_TLUM }, (w) => { this.pogoda.push(this.petla(w, POZIOMY.pogoda, "pogoda")); }, 2);
    if (kod === "wiatr" || kod === "sztorm" || kod === "snieg" || kod === "mroz") this.zlec({ r: "wiatr", W: (kod === "sztorm" ? 1.2 : kod === "wiatr" ? 0.75 : 0.35) * sila, sek: 14, ziarno: `${z}|w`, sr: SR_TLUM }, (w) => { this.pogoda.push(this.petla(w, POZIOMY.pogoda, "pogoda")); }, 2);
  }

  // ——— API dla silnika przestrzennego (przestrzen/index.ts) i relacji ———
  /** Wpina silnik przestrzenny: wyjście przez jego master (ducking, limiter, mono), pętle i zdarzenia przez PannerNode. */
  podlaczHak(h: HakPrzestrzeni, wyjscie: AudioNode | null) {
    this.hak = h; this.wyjscieDo = wyjscie;
    if (this.wyj && this.ctx) { try { this.wyj.disconnect(); } catch { /* */ } this.wyj.connect(wyjscie ?? this.ctx.destination); }
    for (const l of [this.bedA, this.bedB, this.otocz, ...this.pogoda]) if (l) this.przepnij(l);
    this.przebudujPoglos();
  }
  private przepnij(l: Petla) {
    const cel = this.celPetli(l.rodzaj); if (cel === l.cel) return;
    try { l.g.disconnect(); } catch { /* */ } l.g.connect(cel); if (l.sw) l.g.connect(l.sw); l.cel = cel;
  }
  /** Odpowiedź impulsowa stadionu (z poprawką pogody, gdy jest silnik przestrzenny). */
  przebudujPoglos() {
    if (!this.p) return;
    const zap = this.widzow / this.p.pojemnosc;
    let p = this.p; try { p = this.hak?.profilIR?.(this.p, zap) ?? this.p; } catch { /* */ }
    this.zlec({ r: "ir", p, zap, sr: SR_TLUM }, (w) => { if (this.poglos) this.poglos.buffer = this.bufor(w); try { ustawPoglosObiektu({ l: w.l.slice(), r: w.r.slice(), sr: w.sr, rt60: rt60Przy(p, zap), otwarte: !!p.stanowiskoOtwarte, odleglosc: p.odleglosc, pojemnosc: p.pojemnosc, hala: !!p.hala }); } catch { /* */ } }, 0, true);
  }
  /** Synteza w workerze dla modułów zewnętrznych (doping rytmiczny, otoczenie). */
  zlecSynteze(z: Zlecenie, gotowe: (w: Wynik) => void, prio = 6) { if (this.dziala) this.zlec(z, gotowe, prio); }
  buforZ(w: Wynik): AudioBuffer | null { return this.ctx ? this.bufor(w) : null; }
  get kontekst(): AudioContext | null { return this.ctx; }
  get profil(): ProfilStadionu | null { return this.p; }
  get liczbaWidzow() { return this.widzow; }
  get emocjaTrybun() { return this.emocja; }
  /** Szyny warstw (dla silnika przestrzennego): trybuny (przed ciszą/pogłosem), boisko. */
  get szyny() { return this.trybuny && this.boisko ? { trybuny: this.trybuny, boisko: this.boisko } : null; }
  /** Minuta meczu (dla harmonogramu otoczenia w silniku przestrzennym). */
  ustawMinute(min: number) { try { this.hak?.minuta_?.(min); } catch { /* */ } }
  /** Pozycja piłki z widoku 3D/relacji (x wzdłuż boiska −1…1). */
  ustawPilke(x: number, z?: number) { try { this.hak?.pilka(x, z); } catch { /* */ } }
  /** Cisza trybun (np. przed strzałem z karnego): przyciszenie o `db` na `sek`. */
  cisza(db: number, sek: number) {
    if (!this.ctx || !this.ciszaT) return;
    const t = this.ctx.currentTime, g = this.ciszaT.gain;
    g.cancelScheduledValues(t); g.setTargetAtTime(Math.pow(10, db / 20), t, 0.2); g.setTargetAtTime(1, t + sek, 0.15);
  }
  /** Reakcja dźwiękowa na akcję (scenariusz z przestrzen/reakcje.ts): okazja, gol, nieuznany gol, faul, karny… */
  akcja(rodzaj: RodzajAkcji, k: Omit<KontekstReakcji, "widzow" | "gosci"> & { gosci?: number }, bezGwizdka = false) {
    dziennik("a", rodzaj, this.dziala);
    if (!this.dziala || !this.ctx) return;
    const sc = reakcjaNaAkcje(rodzaj, { ...k, widzow: this.widzow, gosci: k.gosci ?? this.gosci }, `${this.p?.klucz}|${this.nast(`akcja:${rodzaj}`)}`);
    if (sc.emocja != null) this.emocjaCel = Math.max(this.emocjaCel, sc.emocja);
    if (sc.cisza) setTimeout(() => this.cisza(sc.cisza!.db, sc.cisza!.sek), sc.cisza.od * 1000);
    for (const kr of sc.kroki) {
      if (bezGwizdka && kr.typ === "gwizdek") continue; // gwizdki sędziego gra scena (bez dublowania)
      const f = () => this.zdarzenie(kr.typ, { ...kr.par, skad: kr.skad });
      if (kr.t <= 0.01) f(); else setTimeout(f, kr.t * 1000);
    }
  }
  /** Liczba kibiców gości (do reakcji klatki). */
  gosci = 0;

  odswiezGlosnosc() {
    if (!this.ctx || !this.wyj) return;
    const t = this.ctx.currentTime;
    this.wyj.gain.setTargetAtTime(wyciszonyMecz() ? 0 : glosnoscMeczu(), t, 0.08);
    this.trybuny?.gain.setTargetAtTime(glosnoscTrybun() * 1.25, t, 0.08);
  }

  // ——— wnętrze ———
  private widocznosc = () => {
    if (!this.ctx || !this.dziala) return;
    // karta w tle: najpierw płynne wyciszenie (bez trzasku), potem wstrzymanie kontekstu (zero CPU)
    const c = this.ctx;
    if (document.hidden) { this.wyj?.gain.setTargetAtTime(0, c.currentTime, 0.05); setTimeout(() => { if (document.hidden && c.state === "running") void c.suspend().catch(() => undefined); }, 350); }
    else { void c.resume().then(() => this.odswiezGlosnosc()).catch(() => undefined); }
  };
  /** Wznowienie po pierwszym geście (gdy start() padł poza gestem i kontekst jest wstrzymany). */
  private odblokuj() {
    const c = this.ctx; if (!c || c.state !== "suspended" || this.odblokowanie || typeof window === "undefined") { if (c?.state === "suspended") void c.resume().catch(() => undefined); return; }
    const f = () => { void c.resume().catch(() => undefined); if (c.state === "running") { for (const e of ["pointerdown", "keydown", "touchend"]) window.removeEventListener(e, f); this.odblokowanie = null; } };
    this.odblokowanie = f; for (const e of ["pointerdown", "keydown", "touchend"]) window.addEventListener(e, f);
    void c.resume().catch(() => undefined);
  }
  private nast(typ: string) { return (this.licz[typ] = (this.licz[typ] ?? 0) + 1); }
  private bufor(s: { l: Float32Array; r: Float32Array; sr: number }): AudioBuffer { const b = this.ctx!.createBuffer(2, s.l.length, s.sr); b.copyToChannel(s.l as Float32Array<ArrayBuffer>, 0); b.copyToChannel(s.r as Float32Array<ArrayBuffer>, 1); return b; }
  private graj(w: Wynik, sila = 1, poz: PozycjaZdarzenia | null = null, ucin?: number) {
    if (!this.ctx || !this.trybuny || !this.boisko || !this.wysylka) return;
    const c = this.ctx, src = c.createBufferSource(), g = c.createGain(), sk = skalaTlumu(this.widzow);
    src.buffer = this.bufor(w);
    g.gain.value = (w.trybuny ? POZIOMY.trybuny * sk.glosnosc : POZIOMY.boisko) * zakres(sila, 0.1, 1.5);
    let we: { wezel: AudioNode; zwolnij: () => void } | null = null;
    try { we = poz ? this.hak?.wejscie(poz) ?? null : null; } catch { we = null; }
    const cel = we?.wezel ?? (w.trybuny ? this.trybuny : this.boisko);
    src.connect(g); g.connect(cel);
    // pogłos: wysyłka przed panerem; dla źródła punktowego skalowana jak dawne tłumienie odległości (~22 m)
    const sw = c.createGain(); sw.gain.value = w.poglos * (we && poz && "punkt" in poz ? POGLOS_PUNKTU : 1); g.connect(sw); sw.connect(this.wysylka);
    src.onended = () => { try { g.disconnect(); sw.disconnect(); } catch { /* */ } we?.zwolnij(); };
    src.start();
    if (ucin != null && ucin > 0) { g.gain.setTargetAtTime(0, c.currentTime + ucin, 0.22); try { src.stop(c.currentTime + ucin + 1.5); } catch { /* */ } }
  }
  private celPetli(rodzaj: Petla["rodzaj"]): AudioNode { let n: AudioNode | null = null; try { n = this.hak?.wejsciePetli(rodzaj) ?? null; } catch { n = null; } return n ?? (rodzaj === "gwar" ? this.trybuny! : rodzaj === "otoczenie" ? this.trybuny! : this.boisko!); }
  private petla(s: Wynik, poziom: number, rodzaj: Petla["rodzaj"], wyslij = 0): Petla {
    const c = this.ctx!, src = c.createBufferSource(), g = c.createGain(), cel = this.celPetli(rodzaj);
    src.buffer = this.bufor(s); src.loop = true; // pętla przenikana już w workerze
    g.gain.value = 0; g.gain.setTargetAtTime(poziom, c.currentTime, 1.2);
    let sw: GainNode | undefined;
    src.connect(g); g.connect(cel); if (wyslij > 0 && this.wysylka) { sw = c.createGain(); sw.gain.value = wyslij; g.connect(sw); sw.connect(this.wysylka); }
    src.start(c.currentTime, (s.l.length / s.sr) * (this.losAuto?.f() ?? 0) * 0.5);
    return { src, g, cel, sw, rodzaj };
  }
  private zbudujGwar(e: number, ktory: "A" | "B") {
    if (!this.p) return;
    const p = this.p, w = this.widzow, sek = ktory === "A" ? 11.3 : 9.7; // różne długości — pętle nie zgrywają się
    this.zlec({ r: "gwar", p, widzow: w, e, sek, ziarno: `${p.klucz}|gwar|${ktory}|${w}`, sr: SR_TLUM }, (s) => {
      if (!this.dziala || !this.trybuny) return;
      const stara = ktory === "A" ? this.bedA : this.bedB;
      if (stara && this.ctx) { stara.g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.6); try { stara.src.stop(this.ctx.currentTime + 3); } catch { /* */ } }
      const l = this.petla(s, 0, "gwar", 0.35);
      if (ktory === "A") this.bedA = l; else this.bedB = l;
      this.mieszajGwar(true);
    }, ktory === "A" ? 0 : 3);
  }
  private mieszajGwar(od = false) {
    if (!this.ctx) return;
    const sk = skalaTlumu(this.widzow), e = this.emocja, baza = POZIOMY.gwar * sk.glosnosc * (this.widzow > 0 ? 1 : 0);
    const a = this.bedB ? Math.cos((e * Math.PI) / 2) : 1, b = Math.sin((e * Math.PI) / 2) * (0.8 + 0.4 * e);
    this.bedA?.g.gain.setTargetAtTime(baza * a, this.ctx.currentTime, od ? 1.2 : 0.35);
    this.bedB?.g.gain.setTargetAtTime(baza * b, this.ctx.currentTime, od ? 1.2 : 0.35);
  }
  private dopelnijPule(typ: TypZdarzenia) {
    if (!this.p) return;
    const ile = PULA[typ] ?? 0, ma = (this.pula.get(typ)?.length ?? 0) + (this.wToku.get(typ) ?? 0);
    if (ma >= ile) return;
    if (ma + 1 < ile) setTimeout(() => this.dopelnijPule(typ), 0); // kolejne warianty
    if ((typ === "doping" && (this.p.mlyn < 0.12 || this.widzow < 40)) || (this.widzow < 1 && typ !== "doping")) return;
    this.wToku.set(typ, (this.wToku.get(typ) ?? 0) + 1);
    const par: ParametryZdarzenia = typ === "doping" ? { tekst: this.gospodarz, miasto: this.miasto, powtorzen: 2, przyspiewka: this.fragmentPrzyspiewki() } : {};
    const widzow = this.widzow;
    this.zlec({ r: "zdarzenie", typ, par, p: this.p, widzow, licznik: this.nast(typ), sr: SR_TLUM }, (w) => {
      this.wToku.set(typ, Math.max(0, (this.wToku.get(typ) ?? 1) - 1));
      if (widzow !== this.widzow) return;
      const l = this.pula.get(typ) ?? []; l.push(w); this.pula.set(typ, l);
    }, typ === "gol" ? 1 : 4);
  }
  /** Co druga przyśpiewka — krótki fragment prawdziwej przyśpiewki klubu (data/przyspiewki), bez wulgaryzmów. */
  private fragmentPrzyspiewki(): string | undefined {
    const l = (daneDopingu(this.gospodarz)?.przyspiewki ?? []).filter((x) => x.typ !== "rywal");
    const n = this.licz.doping ?? 0; if (!l.length || n % 2 === 0) return undefined;
    const kand = l.map((x) => x.tekst.split(/(?<=[!.?])\s+/)[0].replace(/[„”"]/g, "")).filter((t) => t.length >= 6 && t.length <= 48 && doGlosu(t) === t);
    return kand.length ? kand[(n >> 1) % kand.length] : undefined;
  }
  /** Workery syntezy z kodu w workerKod.ts (Blob URL); null = brak (awaryjnie główny wątek). */
  private daj(lekkie: boolean): Worker | null {
    if (this.workery === undefined) {
      try {
        if (typeof Worker === "undefined" || typeof Blob === "undefined" || typeof URL === "undefined") throw new Error("brak");
        const url = URL.createObjectURL(new Blob([KOD_WORKERA], { type: "text/javascript" }));
        this.workery = [new Worker(url), new Worker(url)];
        for (const w of this.workery) {
          w.onmessage = (e: MessageEvent) => this.odbior(e.data as ZWorkera);
          w.onerror = () => { this.workery = null; const stare = [...this.czekaja.values()]; this.czekaja.clear(); for (const z of stare) this.wstaw(z); };
        }
      } catch { this.workery = null; }
    }
    return this.workery ? this.workery[lekkie ? 0 : 1] : null;
  }
  private odbior(m: ZWorkera) {
    const z = this.czekaja.get(m.id); if (!z) return; this.czekaja.delete(m.id);
    if (m.epoka !== this.epoka || !this.dziala || !m.w) return;
    const t0 = teraz(); this.stat.wynikow++;
    try { z.gotowe(m.w); } catch { /* */ }
    this.licz_(t0);
  }
  /** Zlecenie syntezy: do workera (lekki — boisko, natychmiast; ciężki — trybuny/pętle wg priorytetu). */
  private zlec(z: Zlecenie, gotowe: (w: Wynik) => void, prio: number, lekkie = false) {
    const zad: Zadanie = { z, gotowe, prio, epoka: this.epoka }; this.stat.zlecen++;
    const w = this.daj(lekkie);
    if (w) { const id = this.nastId++; this.czekaja.set(id, zad); const m: DoWorkera = { id, epoka: this.epoka, prio, z }; w.postMessage(m); return; }
    this.wstaw(zad);
  }
  // ——— awaryjnie (brak Web Workera): główny wątek po kawałku ≤ 3 ms w czasie bezczynności ———
  private wstaw(zad: Zadanie) {
    const i = this.zadania.findIndex((x) => x.prio > zad.prio); if (i < 0) this.zadania.push(zad); else this.zadania.splice(i, 0, zad);
    this.planujPompe(0);
  }
  private planujPompe(ms: number) {
    if (this.pompaT) return;
    const ric = typeof window !== "undefined" ? (window as any).requestIdleCallback : undefined;
    this.pompaT = ric ? (ric((d: { timeRemaining: () => number }) => this.pompa(Math.min(3, Math.max(1, d.timeRemaining()))), { timeout: 300 }) as any) : setTimeout(() => this.pompa(3), ms);
  }
  private pompa = (budzet = 3) => {
    this.pompaT = null; const t0 = teraz(); const tStat = t0;
    while (this.zadania.length && teraz() - t0 < budzet) {
      const z = this.zadania[0];
      if (z.epoka !== this.epoka) { this.zadania.shift(); continue; }
      z.gen ??= wykonajZlecenie(z.z);
      let r: IteratorResult<void, Wynik>;
      try { r = z.gen.next(); } catch { this.zadania.shift(); continue; }
      if (r.done) { this.zadania.shift(); if (this.dziala) { try { z.gotowe(r.value); } catch { /* */ } } }
    }
    this.licz_(tStat);
    if (this.zadania.length) this.planujPompe(16);
  };
  /** Życie trybun co 250 ms: wygładzanie emocji, pojedyncze okrzyki, przyśpiewki młyna. */
  private tik() {
    if (!this.ctx || !this.p || !this.losAuto || this.ctx.state !== "running") return;
    const tStat = teraz(); try { this.tikW(); } finally { this.licz_(tStat); }
  }
  private tikW() {
    if (!this.ctx || !this.p || !this.losAuto) return;
    const t = this.ctx.currentTime, L = this.losAuto;
    this.emocja += (this.emocjaCel - this.emocja) * 0.08;
    this.emocjaCel += (0.25 - this.emocjaCel) * 0.01; // po akcji trybuny wracają do „normy”
    this.mieszajGwar();
    try { this.hak?.tik?.(t); } catch { /* */ }
    if (this.widzow > 0 && t >= this.nastOkrzyk) {
      this.zdarzenie("okrzykKibica", { x: L.z() * 0.9, sila: 0.7 + 0.3 * this.emocja });
      const czest = this.widzow < 300 ? 0.1 + 0.15 * this.emocja : 0.05 + 0.08 * this.emocja;
      this.nastOkrzyk = t + L.wykl(1 / czest);
    }
    if (t >= this.nastDoping) {
      const dop = this.pula.get("doping");
      if (dop?.length) { this.graj(dop.shift()!, 0.6 + 0.5 * Math.max(this.emocja, this.p.mlyn)); this.dopelnijPule("doping"); }
      this.nastDoping = t + L.od(25, 70) * (1.3 - this.p.mlyn * 0.6);
    }
  }
}

/** Jedyny silnik dźwięku meczu w aplikacji. */
/** Diagnostyka (tester w przeglądarce): localStorage „dz_dzwiek_log” = "1" → window.__dzwiekLog [rodzaj „a” akcja / „z” zdarzenie, nazwa, czy gra, ms]. */
function dziennik(r: "a" | "z", nazwa: string, gra: boolean) {
  try { if (typeof window === "undefined" || localStorage.getItem("dz_dzwiek_log") !== "1") return;
    const w = window as unknown as { __dzwiekLog?: [string, string, boolean, number][] }; (w.__dzwiekLog ??= []).push([r, nazwa, gra, Math.round(performance.now())]); } catch { /* — */ }
}
export const dzwiekMeczu = new DzwiekMeczu();
try { if (typeof window !== "undefined" && localStorage.getItem("dz_dzwiek_log") === "1") (window as unknown as { __dzwiekTest?: unknown }).__dzwiekTest = {
  wycisz: (v: boolean) => ustawWyciszenieMeczu(v), aktywny: () => dzwiekMeczu.aktywny, glosnosc: () => (dzwiekMeczu as unknown as { wyj?: GainNode }).wyj?.gain.value ?? null }; } catch { /* — */ }
if (typeof window !== "undefined") (window as any).__dzwiekMeczu = dzwiekMeczu; // diagnostyka: __dzwiekMeczu.statystyki()
/** Synchroniczny podgląd (np. przycisk „Test” w ustawieniach) — pojedynczy efekt bez meczu. */
export function zagrajProbe(typ: TypZdarzenia, par: ParametryZdarzenia = {}) {
  if (!dzwiekMeczu.dostepny()) return;
  if (!dzwiekMeczu.aktywny) { dzwiekMeczu.start({ klucz: "proba", pojemnosc: 3000, poziom: 5, widzow: 0 }); setTimeout(() => dzwiekMeczu.stop(), 4000); }
  dzwiekMeczu.zdarzenie(typ, par);
}
