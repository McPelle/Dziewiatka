// Silnik dźwięku meczu na żywo (Web Audio): gwar trybun w dwóch pętlach (spokój ↔ wrzenie, przenikanie wg emocji),
// pogłos stadionu (ConvolverNode z odpowiedzią impulsową profilu), pogoda i otoczenie, zdarzenia z boiska i z trybun.
// Ciężkie rzeczy (reakcje tłumu, przyśpiewki, pętle) liczone są w tle po kilka ms na raz (generatory) i trzymane
// w puli — gol brzmi od razu, a po użyciu pula dorabia nowy wariant (każdy inny, deterministyczny z klucza + licznika).
// Autoodtwarzanie: kontekst powstaje/wznawia się dopiero po geście (start() wołany z dotknięcia; inaczej czekamy na
// pierwszy pointerdown/keydown). Głośność i wyciszenie — localStorage (ekran: Więcej → Muzyka → Dźwięk meczu).
import { Los, Praca, Stereo, zakres, zapetl } from "./dsp";
import { deszczP, otoczenieP, wiatrP } from "./efekty";
import { wygeneruj, wygenerujP, type ParametryZdarzenia, type TypZdarzenia, type Wygenerowany } from "./generator";
import { POZIOMY } from "./mikser";
import { odpowiedzImpulsowa } from "./poglos";
import { profilStadionu, type KodPogody, type ProfilStadionu, type WejscieStadionu } from "./profil";
import { gwarP, skalaTlumu } from "./tlum";
import { PRZYSPIEWKI } from "../../data/przyspiewki";
import { doGlosu } from "../../engine/przyspiewki";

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
export interface StartDzwieku extends WejscieStadionu { widzow: number; emocja?: number; pogoda?: KodPogody; sedzia?: string; gospodarz?: string; gosc?: string }

const SR_TLUM = 22050, SR_EF = 44100;
const CIEZKIE: TypZdarzenia[] = ["gol", "golGosci", "pudlo", "uuu", "obrona", "gwizdy", "buczenie", "oklaski", "doping"];
const PULA: Partial<Record<TypZdarzenia, number>> = { gol: 2, pudlo: 1, uuu: 1, obrona: 1, gwizdy: 1, oklaski: 1, golGosci: 1, doping: 1 };
const teraz = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

interface Zadanie { gen: Praca<unknown>; gotowe: (v: unknown) => void; prio: number; anuluj?: boolean }
interface Petla { src: AudioBufferSourceNode; g: GainNode }

class DzwiekMeczu {
  private ctx: AudioContext | null = null;
  private wyj: GainNode | null = null; private komp: DynamicsCompressorNode | null = null; private przytl: BiquadFilterNode | null = null;
  private trybuny: GainNode | null = null; private boisko: GainNode | null = null; private poglos: ConvolverNode | null = null; private wysylka: GainNode | null = null;
  private bedA: Petla | null = null; private bedB: Petla | null = null; private pogoda: Petla[] = []; private otocz: Petla | null = null;
  private p: ProfilStadionu | null = null; private widzow = 0; private emocja = 0.2; private emocjaCel = 0.2;
  private licz: Record<string, number> = {};
  private pula = new Map<TypZdarzenia, Wygenerowany[]>(); private wToku = new Map<TypZdarzenia, number>();
  private zadania: Zadanie[] = []; private pompaT: ReturnType<typeof setTimeout> | null = null;
  private auto: ReturnType<typeof setInterval> | null = null; private losAuto: Los | null = null;
  private nastOkrzyk = 0; private nastDoping = 0; private ostatnie = new Map<string, number>();
  private gospodarz = ""; private miasto = ""; private sedzia = ""; private dziala = false;
  private odblokowanie: (() => void) | null = null;

  /** Czy przeglądarka daje Web Audio. */
  dostepny(): boolean { return typeof window !== "undefined" && !!((window as any).AudioContext || (window as any).webkitAudioContext); }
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
      this.licz = {}; this.pula.clear(); this.wToku.clear(); this.ostatnie.clear();
      this.losAuto = new Los(`${u.klucz}|auto`);
      // łańcuch: [trybuny + boisko + pogłos] → przytłumienie (śnieg/mgła) → kompresor → głośność → wyjście
      this.wyj = c.createGain(); this.komp = c.createDynamicsCompressor(); this.komp.threshold.value = -14; this.komp.ratio.value = 3; this.komp.attack.value = 0.01; this.komp.release.value = 0.25;
      this.przytl = c.createBiquadFilter(); this.przytl.type = "lowpass"; this.przytl.frequency.value = 18000;
      const hp = c.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 45; // bez dudnienia poniżej słyszalnego basu
      this.przytl.connect(hp); hp.connect(this.komp); this.komp.connect(this.wyj); this.wyj.connect(c.destination);
      this.trybuny = c.createGain(); this.boisko = c.createGain(); this.trybuny.connect(this.przytl); this.boisko.connect(this.przytl);
      this.poglos = c.createConvolver(); this.poglos.normalize = false; this.wysylka = c.createGain(); this.wysylka.gain.value = POZIOMY.poglos;
      this.poglos.buffer = this.bufor(odpowiedzImpulsowa(this.p, this.widzow / this.p.pojemnosc, SR_TLUM));
      this.wysylka.connect(this.poglos); this.poglos.connect(this.przytl);
      this.dziala = true; this.odswiezGlosnosc();
      // kolejność pracy w tle: gwar spokojny → gol → reszta puli → gwar wrzący → pogoda/otoczenie
      this.zbudujGwar(0.15, "A");
      this.dopelnijPule("gol");
      this.zbudujGwar(0.85, "B");
      for (const t of Object.keys(PULA) as TypZdarzenia[]) if (t !== "gol") this.dopelnijPule(t);
      this.ustawPogode(u.pogoda ?? "slonce");
      if (this.p.okolica.ptaki + this.p.okolica.ruch > 0) this.praca(otoczenieP({ ...this.p.okolica, ptaki: u.pogoda === "deszcz" || u.pogoda === "snieg" || u.pogoda === "sztorm" ? 0 : this.p.okolica.ptaki }, 24, new Los(`${u.klucz}|otoczenie`), SR_TLUM), (s) => { this.otocz = this.petla(s as Stereo, POZIOMY.otoczenie * (1 - skalaTlumu(this.widzow).masa * 0.8), this.trybuny!); }, 1);
      this.nastOkrzyk = c.currentTime + 3; this.nastDoping = c.currentTime + this.losAuto.od(20, 50);
      this.auto = setInterval(() => this.tik(), 250);
      if (typeof document !== "undefined") document.addEventListener("visibilitychange", this.widocznosc);
    } catch { this.dziala = false; }
  }

  stop() {
    this.dziala = false;
    if (this.auto) clearInterval(this.auto); this.auto = null;
    if (this.pompaT) { clearTimeout(this.pompaT); try { (window as any).cancelIdleCallback?.(this.pompaT); } catch { /* */ } } this.pompaT = null;
    for (const z of this.zadania) z.anuluj = true; this.zadania = [];
    for (const l of [this.bedA, this.bedB, this.otocz, ...this.pogoda]) if (l) { try { l.src.stop(); } catch { /* */ } try { l.g.disconnect(); } catch { /* */ } }
    this.bedA = this.bedB = this.otocz = null; this.pogoda = [];
    try { this.wyj?.disconnect(); } catch { /* */ }
    this.wyj = this.komp = this.przytl = this.trybuny = this.boisko = this.poglos = this.wysylka = null;
    if (typeof document !== "undefined") document.removeEventListener("visibilitychange", this.widocznosc);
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
  zdarzenie(typ: TypZdarzenia, par: ParametryZdarzenia = {}) {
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
    if (CIEZKIE.includes(typ)) {
      const lista = this.pula.get(typ);
      if (lista?.length && !par.tekst && par.udzial == null) { this.graj(lista.shift()!, par.sila); this.dopelnijPule(typ); return; }
      this.praca(wygenerujP(typ, par, this.p, this.widzow, this.nast(typ), SR_TLUM), (w) => this.graj(w as Wygenerowany, 1), 10);
      return;
    }
    if (typ === "okrzykKibica") { this.praca(wygenerujP(typ, par, this.p, this.widzow, this.nast(typ), SR_TLUM), (w) => this.graj(w as Wygenerowany), 8); return; }
    if (typ === "gwizdek" && !par.klucz) par = { ...par, klucz: this.sedzia };
    try { this.graj(wygeneruj(typ, par, this.p, this.widzow, this.nast(typ), SR_EF)); } catch { /* */ }
  }

  /** Pogoda: deszcz/wichura (krople + szum), wiatr (porywy, flagi), śnieg i mgła (przytłumienie). */
  ustawPogode(kod: KodPogody, sila = 1) {
    if (!this.ctx || !this.p || !this.przytl) return;
    for (const l of this.pogoda) { try { l.g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.8); l.src.stop(this.ctx.currentTime + 4); } catch { /* */ } }
    this.pogoda = [];
    this.przytl.frequency.setTargetAtTime(kod === "snieg" ? 6000 : kod === "mgla" ? 9000 : 18000, this.ctx.currentTime, 1);
    const p = this.p, los = new Los(`${p.klucz}|pogoda|${kod}`);
    if (kod === "deszcz" || kod === "sztorm") this.praca(deszczP((kod === "sztorm" ? 1.2 : 0.6) * sila, p.dach, 9, los.pod("d"), SR_TLUM), (s) => { this.pogoda.push(this.petla(s as Stereo, POZIOMY.pogoda, this.boisko!)); }, 2);
    if (kod === "wiatr" || kod === "sztorm" || kod === "snieg" || kod === "mroz") this.praca(wiatrP((kod === "sztorm" ? 1.2 : kod === "wiatr" ? 0.75 : 0.35) * sila, 14, los.pod("w"), SR_TLUM), (s) => { this.pogoda.push(this.petla(s as Stereo, POZIOMY.pogoda, this.boisko!)); }, 2);
  }

  odswiezGlosnosc() {
    if (!this.ctx || !this.wyj) return;
    const t = this.ctx.currentTime;
    this.wyj.gain.setTargetAtTime(wyciszonyMecz() ? 0 : glosnoscMeczu(), t, 0.08);
    this.trybuny?.gain.setTargetAtTime(glosnoscTrybun() * 1.25, t, 0.08);
  }

  // ——— wnętrze ———
  private widocznosc = () => {
    if (!this.ctx || !this.dziala) return;
    if (document.hidden) void this.ctx.suspend().catch(() => undefined); else void this.ctx.resume().catch(() => undefined);
  };
  /** Wznowienie po pierwszym geście (gdy start() padł poza gestem i kontekst jest wstrzymany). */
  private odblokuj() {
    const c = this.ctx; if (!c || c.state !== "suspended" || this.odblokowanie || typeof window === "undefined") { if (c?.state === "suspended") void c.resume().catch(() => undefined); return; }
    const f = () => { void c.resume().catch(() => undefined); if (c.state === "running") { for (const e of ["pointerdown", "keydown", "touchend"]) window.removeEventListener(e, f); this.odblokowanie = null; } };
    this.odblokowanie = f; for (const e of ["pointerdown", "keydown", "touchend"]) window.addEventListener(e, f);
    void c.resume().catch(() => undefined);
  }
  private nast(typ: string) { return (this.licz[typ] = (this.licz[typ] ?? 0) + 1); }
  private bufor(s: Stereo): AudioBuffer { const b = this.ctx!.createBuffer(2, s.l.length, s.sr); b.copyToChannel(s.l as Float32Array<ArrayBuffer>, 0); b.copyToChannel(s.r as Float32Array<ArrayBuffer>, 1); return b; }
  private graj(w: Wygenerowany, sila = 1) {
    if (!this.ctx || !this.trybuny || !this.boisko || !this.wysylka) return;
    const c = this.ctx, src = c.createBufferSource(), g = c.createGain(), sk = skalaTlumu(this.widzow);
    src.buffer = this.bufor(w.s);
    g.gain.value = (w.trybuny ? POZIOMY.trybuny * sk.glosnosc : POZIOMY.boisko) * zakres(sila, 0.1, 1.5);
    const cel = w.trybuny ? this.trybuny : this.boisko;
    src.connect(g); g.connect(cel);
    const sw = c.createGain(); sw.gain.value = w.poglos; g.connect(sw); sw.connect(this.wysylka);
    src.onended = () => { try { g.disconnect(); sw.disconnect(); } catch { /* */ } };
    src.start();
  }
  private petla(s: Stereo, poziom: number, cel: AudioNode, wyslij = 0): Petla {
    const c = this.ctx!, src = c.createBufferSource(), g = c.createGain();
    src.buffer = this.bufor(zapetl(s, 0.6)); src.loop = true;
    g.gain.value = 0; g.gain.setTargetAtTime(poziom, c.currentTime, 1.2);
    src.connect(g); g.connect(cel); if (wyslij > 0 && this.wysylka) { const sw = c.createGain(); sw.gain.value = wyslij; g.connect(sw); sw.connect(this.wysylka); }
    src.start(c.currentTime, (s.l.length / s.sr) * (this.losAuto?.f() ?? 0) * 0.5);
    return { src, g };
  }
  private zbudujGwar(e: number, ktory: "A" | "B") {
    if (!this.p) return;
    const p = this.p, w = this.widzow, sek = ktory === "A" ? 11.3 : 9.7; // różne długości — pętle nie zgrywają się
    this.praca(gwarP(p, w, e, sek, new Los(`${p.klucz}|gwar|${ktory}|${w}`), SR_TLUM), (s) => {
      if (!this.dziala || !this.trybuny) return;
      const stara = ktory === "A" ? this.bedA : this.bedB;
      if (stara && this.ctx) { stara.g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.6); try { stara.src.stop(this.ctx.currentTime + 3); } catch { /* */ } }
      const l = this.petla(s as Stereo, 0, this.trybuny, 0.35);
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
    this.praca(wygenerujP(typ, par, this.p, widzow, this.nast(typ), SR_TLUM), (w) => {
      this.wToku.set(typ, Math.max(0, (this.wToku.get(typ) ?? 1) - 1));
      if (widzow !== this.widzow) return;
      const l = this.pula.get(typ) ?? []; l.push(w as Wygenerowany); this.pula.set(typ, l);
    }, typ === "gol" ? 1 : 4);
  }
  /** Co druga przyśpiewka — krótki fragment prawdziwej przyśpiewki klubu (data/przyspiewki), bez wulgaryzmów. */
  private fragmentPrzyspiewki(): string | undefined {
    const l = (PRZYSPIEWKI[this.gospodarz]?.przyspiewki ?? []).filter((x) => x.typ !== "rywal");
    const n = this.licz.doping ?? 0; if (!l.length || n % 2 === 0) return undefined;
    const kand = l.map((x) => x.tekst.split(/(?<=[!.?])\s+/)[0].replace(/[„”"]/g, "")).filter((t) => t.length >= 6 && t.length <= 48 && doGlosu(t) === t);
    return kand.length ? kand[(n >> 1) % kand.length] : undefined;
  }
  /** Kolejka pracy w tle: wyższy priorytet (mniejsza liczba) najpierw, ~5 ms na kawałek, żeby nie gubić klatek 3D. */
  private praca<T>(gen: Praca<T>, gotowe: (v: T) => void, prio: number) {
    const z: Zadanie = { gen: gen as Praca<unknown>, gotowe: gotowe as (v: unknown) => void, prio };
    const i = this.zadania.findIndex((x) => x.prio > prio); if (i < 0) this.zadania.push(z); else this.zadania.splice(i, 0, z);
    this.planujPompe(0);
  }
  /** Praca w czasie bezczynności przeglądarki (między klatkami), awaryjnie zwykłym zegarem. */
  private planujPompe(ms: number) {
    if (this.pompaT) return;
    const ric = typeof window !== "undefined" ? (window as any).requestIdleCallback : undefined;
    this.pompaT = ric ? (ric((d: { timeRemaining: () => number }) => this.pompa(Math.min(8, Math.max(3, d.timeRemaining()))), { timeout: 300 }) as any) : setTimeout(() => this.pompa(4), ms);
  }
  private pompa = (budzet = 4) => {
    this.pompaT = null; const t0 = teraz();
    while (this.zadania.length && teraz() - t0 < budzet) {
      const z = this.zadania[0];
      if (z.anuluj) { this.zadania.shift(); continue; }
      let r: IteratorResult<void, unknown>;
      try { r = z.gen.next(); } catch { this.zadania.shift(); continue; }
      if (r.done) { this.zadania.shift(); if (this.dziala) { try { z.gotowe(r.value); } catch { /* */ } } }
    }
    if (this.zadania.length) this.planujPompe(16);
  };
  /** Życie trybun co 250 ms: wygładzanie emocji, pojedyncze okrzyki, przyśpiewki młyna. */
  private tik() {
    if (!this.ctx || !this.p || !this.losAuto || this.ctx.state !== "running") return;
    const t = this.ctx.currentTime, L = this.losAuto;
    this.emocja += (this.emocjaCel - this.emocja) * 0.08;
    this.emocjaCel += (0.25 - this.emocjaCel) * 0.01; // po akcji trybuny wracają do „normy”
    this.mieszajGwar();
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
export const dzwiekMeczu = new DzwiekMeczu();
/** Synchroniczny podgląd (np. przycisk „Test” w ustawieniach) — pojedynczy efekt bez meczu. */
export function zagrajProbe(typ: TypZdarzenia, par: ParametryZdarzenia = {}) {
  if (!dzwiekMeczu.dostepny()) return;
  if (!dzwiekMeczu.aktywny) { dzwiekMeczu.start({ klucz: "proba", pojemnosc: 3000, poziom: 5, widzow: 0 }); setTimeout(() => dzwiekMeczu.stop(), 4000); }
  dzwiekMeczu.zdarzenie(typ, par);
}
