// Atrapa przeglądarki dla testu aktualizacji jednym zamachem (łatka „punkt 44”) — jak scripts/latka119a, ale z całym cyklem
// życia service workera: serwer z wydaniami (tylko BIEŻĄCE wydanie jest na serwerze — jak GitHub Pages), pamięć podręczna
// (CacheStorage), rejestracja (installing / waiting / active, kolejka zadań update, skipWaiting, controllerchange, clients.claim),
// strony (karty) uruchamiające PRAWDZIWE skrypty z index.html danej wersji (pasekAktualizacji.js + aktualizacja.js),
// nawigacja przez PRAWDZIWY sw.js (handler „fetch” z mode: navigate). Czas — prawdziwy (krótkie limity przez window.__dzAktCfg).
import { createHash } from "node:crypto";
import { MessageChannel } from "node:worker_threads";

export const ZAKRES = "https://gra.test/";
const spij = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
const TYPY: Record<string, string> = { ".html": "text/html", ".js": "application/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".glb": "model/gltf-binary", ".webp": "image/webp" };

// ───────────── serwer ─────────────
export class Serwer {
  wydania = new Map<string, Map<string, Buffer>>(); // wersja → (ścieżka „./…” → treść)
  aktualna = "";
  podmiana = new Map<string, Buffer>(); // np. stary sw.js z pamięci CDN przy nowym wersja-gry.json
  online = true; zawieszony = false; predkosc = 40 * 1048576; // B/s
  bajty = 0; pobrane: string[] = []; // ścieżki pobrane do końca
  bajtyPliku = new Map<string, number>();
  private strumienie = new Set<ReadableStreamDefaultController>();
  dodaj(wersja: string, pliki: Map<string, Buffer>) { this.wydania.set(wersja, pliki); }
  wydaj(wersja: string) { this.aktualna = wersja; }
  rozlacz() { this.online = false; for (const s of this.strumienie) { try { s.error(new TypeError("network error")); } catch { /* */ } } this.strumienie.clear(); }
  zeruj() { this.bajty = 0; this.pobrane = []; this.bajtyPliku.clear(); }
  async fetch(u: string | { url: string }, init: { signal?: AbortSignal; cache?: string } = {}): Promise<Response> {
    const url = new URL(typeof u === "string" ? u : u.url, ZAKRES);
    if (init.signal?.aborted) throw new DOMException("aborted", "AbortError");
    if (!this.online) { await spij(2); throw new TypeError("Failed to fetch"); }
    if (this.zawieszony) return new Promise((_, nie) => { init.signal?.addEventListener("abort", () => nie(new DOMException("aborted", "AbortError"))); });
    await spij(3);
    let p = "." + url.pathname.slice(new URL(ZAKRES).pathname.length - 1); if (p === "./") p = "./index.html";
    const b = this.podmiana.get(p) ?? this.wydania.get(this.aktualna)?.get(p);
    if (!b) return new Response("nie ma", { status: 404 });
    const ja = this; const KAW = 64 * 1024; let i = 0;
    let kontroler: ReadableStreamDefaultController;
    const strumien = new ReadableStream({
      start(c) { kontroler = c; ja.strumienie.add(c); init.signal?.addEventListener("abort", () => { try { c.error(new DOMException("aborted", "AbortError")); } catch { /* */ } ja.strumienie.delete(c); }); },
      async pull(c) {
        if (!ja.online) { try { c.error(new TypeError("network error")); } catch { /* */ } return; }
        if (i >= b.length) { ja.strumienie.delete(c); ja.pobrane.push(p); c.close(); return; }
        const k = b.subarray(i, Math.min(b.length, i + KAW)); i += k.length;
        await spij(Math.max(1, (k.length / ja.predkosc) * 1000));
        if (!ja.online) { try { c.error(new TypeError("network error")); } catch { /* */ } return; }
        ja.bajty += k.length; ja.bajtyPliku.set(p, (ja.bajtyPliku.get(p) ?? 0) + k.length);
        c.enqueue(new Uint8Array(k));
      },
      cancel() { ja.strumienie.delete(kontroler); },
    });
    const ext = p.slice(p.lastIndexOf("."));
    return new Response(strumien, { status: 200, headers: { "Content-Type": TYPY[ext] ?? "application/octet-stream", "Content-Length": String(b.length) } });
  }
}

// ───────────── pamięć podręczna ─────────────
type Wpis = { status: number; headers: [string, string][]; body: ArrayBuffer };
const urlZ = (r: string | { url: string }) => new URL(typeof r === "string" ? r : r.url, ZAKRES).href;
class Pamiec {
  m = new Map<string, Wpis>();
  async match(r: string | { url: string }, o?: { ignoreSearch?: boolean }) {
    await spij(0); const u = urlZ(r);
    const w = this.m.get(u) ?? (o?.ignoreSearch ? this.m.get(u.split("?")[0]) ?? [...this.m.entries()].find(([k]) => k.split("?")[0] === u.split("?")[0])?.[1] : undefined);
    return w ? new Response(w.body.slice(0), { status: w.status, headers: w.headers }) : undefined;
  }
  async put(r: string | { url: string }, res: Response) { const body = await res.arrayBuffer(); await spij(0); this.m.set(urlZ(r), { status: res.status, headers: [...res.headers.entries()], body }); }
  async delete(r: string | { url: string }) { await spij(0); return this.m.delete(urlZ(r)); }
  async keys() { await spij(0); return [...this.m.keys()].map((url) => ({ url })); }
  async addAll(l: string[]) { for (const p of l) { const r = await fetch(p); await this.put(p, r); } }
}
export class Pamieci {
  pam = new Map<string, Pamiec>();
  async open(n: string) { await spij(0); if (!this.pam.has(n)) this.pam.set(n, new Pamiec()); return this.pam.get(n)!; }
  async keys() { await spij(0); return [...this.pam.keys()]; }
  async has(n: string) { return this.pam.has(n); }
  async delete(n: string) { await spij(0); return this.pam.delete(n); }
  async match(r: string | { url: string }, o?: { ignoreSearch?: boolean }) { for (const c of this.pam.values()) { const x = await c.match(r, o); if (x) return x; } return undefined; }
}

// ───────────── service worker ─────────────
type Sluch = { strona: Strona | null; f: (e: any) => void };
let nrPracownika = 0;
export class Pracownik {
  nr = ++nrPracownika; state = "parsed"; skip = false; id = "";
  private sluch = new Map<string, ((e: any) => void)[]>();
  private sluchStanu: Sluch[] = [];
  constructor(public env: Przegladarka, public zrodlo: string) {
    const ja = this;
    const self: any = {
      registration: { scope: ZAKRES },
      clients: { claim: async () => env.claim(ja), matchAll: async () => env.klienci() },
      skipWaiting: () => { ja.skip = true; env.rej?.poSkip(ja); return Promise.resolve(); },
      addEventListener: (t: string, f: (e: any) => void) => { ja.sluch.set(t, [...(ja.sluch.get(t) ?? []), f]); },
    };
    new Function("self", "caches", "fetch", "location", zrodlo)(self, env.caches, (u: any, i: any) => env.serwer.fetch(u, i), new URL(ZAKRES + "sw.js"));
    this.id = /const ID = "([^"]+)"/.exec(zrodlo)?.[1] ?? "?";
  }
  /** zdarzenie w service workerze; zwraca obietnicę waitUntil (install/activate/message) i odpowiedź respondWith (fetch) */
  zdarzenie(typ: string, dane: Record<string, unknown> = {}) {
    const czekaj: Promise<unknown>[] = []; let odp: Promise<Response> | null = null;
    for (const f of this.sluch.get(typ) ?? []) f({ ...dane, waitUntil: (p: Promise<unknown>) => czekaj.push(p), respondWith: (p: Promise<Response>) => { odp = p; } });
    return { gotowe: Promise.all(czekaj), odp: odp as Promise<Response> | null };
  }
  ustawStan(s: string) { this.state = s; for (const l of [...this.sluchStanu]) if (!l.strona?.zamknieta) setTimeout(() => { if (!l.strona?.zamknieta) l.f({ target: this }); }, 0); }
  dodajSluchStanu(strona: Strona, f: (e: any) => void) { this.sluchStanu.push({ strona, f }); }
  wiadomosc(data: unknown, ports?: unknown[]) { setTimeout(() => this.zdarzenie("message", { data, ports: ports ?? [] }), 0); }
}

// ───────────── rejestracja ─────────────
export class Rejestracja {
  installing: Pracownik | null = null; waiting: Pracownik | null = null; active: Pracownik | null = null;
  private kolejka: Promise<unknown> = Promise.resolve();
  sluchUpdate: Sluch[] = [];
  instalacje: string[] = []; aktywacje: string[] = [];
  constructor(public env: Przegladarka) {}
  update(): Promise<void> {
    let ok!: () => void, nie!: (e: unknown) => void; const p = new Promise<void>((a, b) => { ok = a; nie = b; });
    this.kolejka = this.kolejka.then(() => this.zadanie(ok, nie)).catch(() => {});
    return p;
  }
  private async zadanie(ok: () => void, nie: (e: unknown) => void) {
    let src: string;
    try { const r = await this.env.serwer.fetch(ZAKRES + "sw.js"); if (!r.ok) throw new Error("sw.js " + r.status); src = await r.text(); } catch (e) { nie(e); return; }
    const naj = this.installing ?? this.waiting ?? this.active;
    if (naj && naj.zrodlo === src) { ok(); return; }
    const w = new Pracownik(this.env, src);
    this.installing = w; w.ustawStan("installing"); this.instalacje.push(w.id);
    for (const l of [...this.sluchUpdate]) if (!l.strona?.zamknieta) setTimeout(() => { if (!l.strona?.zamknieta) l.f({}); }, 0);
    ok(); // jak w przeglądarce: obietnica update() rozwiązana przed zdarzeniem „install”
    await spij(0);
    const udane = await w.zdarzenie("install").gotowe.then(() => true, () => false);
    if (this.installing === w) this.installing = null;
    if (!udane) { w.ustawStan("redundant"); return; }
    if (this.waiting) { const s = this.waiting; this.waiting = null; s.ustawStan("redundant"); }
    this.waiting = w; w.ustawStan("installed");
    if (!this.active || w.skip) await this.aktywuj();
  }
  poSkip(w: Pracownik) { if (this.waiting === w) void this.aktywuj(); }
  async aktywuj() {
    const w = this.waiting; if (!w) return; this.waiting = null;
    const stary = this.active; this.active = w; w.ustawStan("activating"); this.aktywacje.push(w.id);
    if (stary) stary.ustawStan("redundant");
    // strony kontrolowane przez starego dostają nowego (controllerchange) — jak w algorytmie Activate
    for (const s of this.env.strony) if (!s.zamknieta && s.kontroler && s.kontroler === stary) s.zmienKontrolera(w);
    await w.zdarzenie("activate").gotowe.catch(() => {});
    w.ustawStan("activated");
  }
  /** czekaj, aż aktywny worker skończy aktywację (zapytania strony w tym czasie czekają) */
  async gotowy() { for (let i = 0; i < 2000 && this.active && this.active.state === "activating"; i++) await spij(2); return this.active; }
}

// ───────────── DOM (tyle, ile potrzebują pasek i aktualizacja.js) ─────────────
class El {
  id = ""; style: Record<string, string> = {}; textContent = ""; innerHTML = ""; dzieci: El[] = []; rodzic: El | null = null; disabled = false;
  onclick: ((e: any) => void) | null = null; offsetWidth = 0; podlaczony = false;
  private sl = new Map<string, ((e: any) => void)[]>();
  private klasy = new Set<string>();
  classList = { add: (k: string) => this.klasy.add(k), remove: (k: string) => this.klasy.delete(k), contains: (k: string) => this.klasy.has(k) };
  constructor(public tag: string, public dok: Dok) { dok.wszystkie.push(this); }
  setAttribute(k: string, v: string) { if (k === "style") for (const d of v.split(";")) { const [a, b] = d.split(":"); if (a && b) this.style[a.trim().replace(/-([a-z])/g, (_, x) => x.toUpperCase())] = b.trim(); } }
  appendChild(c: El) { c.rodzic = this; this.dzieci.push(c); const pod = (e: El, v: boolean) => { e.podlaczony = v; e.dzieci.forEach((x) => pod(x, v)); }; pod(c, this.podlaczony); return c; }
  remove() { if (this.rodzic) this.rodzic.dzieci = this.rodzic.dzieci.filter((x) => x !== this); this.rodzic = null; const od = (e: El) => { e.podlaczony = false; e.dzieci.forEach(od); }; od(this); }
  get parentNode() { return this.rodzic; }
  removeChild(c: El) { c.remove(); }
  addEventListener(t: string, f: (e: any) => void) { this.sl.set(t, [...(this.sl.get(t) ?? []), f]); }
  wyslij(t: string) { const e = { preventDefault() { /* */ }, stopPropagation() { /* */ } }; for (const f of this.sl.get(t) ?? []) f(e); if (t === "click" && this.onclick) this.onclick(e); }
  get widoczny() { return this.podlaczony && this.style.display !== "none"; }
}
class Dok {
  wszystkie: El[] = []; body: El; visibilityState = "visible";
  private sl = new Map<string, ((e: any) => void)[]>();
  constructor(public strona: Strona) {
    this.body = new El("body", this); this.body.podlaczony = true;
    const dodaj = (id: string, rodzic: El = this.body, styl = "") => { const e = new El("div", this); e.id = id; if (styl) e.setAttribute("style", styl); rodzic.appendChild(e); return e; };
    const start = dodaj("start"); dodaj("startNapis", start);
    dodaj("root");
    const nw = dodaj("nowa-wersja", this.body, "display:none"); dodaj("nw-tekst", nw); const po = dodaj("nw-postep", nw); dodaj("nw-postep-pasek", po);
    const pr = dodaj("nw-przyciski", nw); const ok = new El("button", this); ok.id = "nw-ok"; pr.appendChild(ok); const pz = new El("button", this); pz.id = "nw-pozniej"; pr.appendChild(pz);
  }
  getElementById(id: string) { return this.wszystkie.find((e) => e.id === id && e.podlaczony) ?? null; }
  createElement(t: string) { return new El(t, this); }
  querySelector(s: string) { return /aria-modal/.test(s) && this.strona.okno.otwarte ? {} : null; }
  addEventListener(t: string, f: (e: any) => void) { this.sl.set(t, [...(this.sl.get(t) ?? []), f]); }
  wyslij(t: string) { for (const f of this.sl.get(t) ?? []) f({}); }
}

// ───────────── strona (karta gry) ─────────────
let nrStrony = 0;
export class Strona {
  nr = ++nrStrony; zamknieta = false; wersja = ""; numer = ""; gra: string | null = null; tStart = Date.now(); tGry = 0;
  dok: Dok; okno: any; kontener: any; kontroler: Pracownik | null;
  zapisy = 0; przeladowanie = false;
  private timery = new Set<ReturnType<typeof setTimeout>>(); private interwaly = new Set<ReturnType<typeof setInterval>>();
  private sl = new Map<string, ((e: any) => void)[]>();
  private proksy = new Map<Pracownik, any>();
  constructor(public env: Przegladarka, public html: string, kontroler: Pracownik | null, public cfg: Record<string, number>) {
    this.kontroler = kontroler;
    this.wersja = /__WERSJA_SW = "([^"]+)"/.exec(html)?.[1] ?? "";
    this.numer = /__WERSJA_NUMER = "([^"]+)"/.exec(html)?.[1] ?? "";
    this.dok = new Dok(this);
    const ja = this;
    this.okno = { otwarte: false, __dzAktCfg: cfg, __dzEkranGry: "menu", fetch: true, AbortController, MessageChannel,
      __dzPrzedPrzeladowaniem: async () => { ja.zapisy++; await spij(5); },
      __dzSkrzynka: { zajety: () => false, przeladowanie: () => { /* */ } },
      addEventListener: (t: string, f: any) => { ja.sl.set(t, [...(ja.sl.get(t) ?? []), f]); } };
    const rejF = () => this.rejestracja();
    this.kontener = {
      get controller() { return ja.kontroler ? ja.proxy(ja.kontroler) : null; },
      getRegistration: async () => { await spij(1); return env.rej ? rejF() : undefined; },
      register: async () => { await spij(1); if (!env.rej) { env.rej = new Rejestracja(env); void env.rej.update(); } return rejF(); },
      get ready() { return (async () => { while (!env.rej?.active) await spij(5); return rejF(); })(); },
      addEventListener: (t: string, f: any) => { ja.sl.set("sw:" + t, [...(ja.sl.get("sw:" + t) ?? []), f]); },
    };
  }
  emituj(t: string, e: any) { if (this.zamknieta) return; for (const f of this.sl.get(t) ?? []) f(e); }
  proxy(w: Pracownik | null) {
    if (!w) return null; if (this.proksy.has(w)) return this.proksy.get(w);
    const ja = this;
    const p = { get state() { return w.state; }, scriptURL: ZAKRES + "sw.js", postMessage: (d: unknown, porty?: unknown[]) => { if (!ja.zamknieta) w.wiadomosc(d, porty); }, addEventListener: (t: string, f: any) => { if (t === "statechange") w.dodajSluchStanu(ja, f); } };
    this.proksy.set(w, p); return p;
  }
  private rejF: any = null;
  rejestracja() {
    if (this.rejF) return this.rejF; const ja = this, r = this.env.rej!;
    this.rejF = { get installing() { return ja.proxy(r.installing); }, get waiting() { return ja.proxy(r.waiting); }, get active() { return ja.proxy(r.active); },
      update: () => (ja.zamknieta ? Promise.resolve() : r.update()), addEventListener: (t: string, f: any) => { if (t === "updatefound") r.sluchUpdate.push({ strona: ja, f }); } };
    return this.rejF;
  }
  zmienKontrolera(w: Pracownik) { this.kontroler = w; setTimeout(() => this.emituj("sw:controllerchange", {}), 0); }
  // timery strony giną razem z nią (jak w przeglądarce)
  st = (f: () => void, ms?: number) => { const t = setTimeout(() => { this.timery.delete(t); if (!this.zamknieta) f(); }, ms); this.timery.add(t); return t; };
  si = (f: () => void, ms?: number) => { const t = setInterval(() => { if (!this.zamknieta) f(); }, ms); this.interwaly.add(t); return t; };
  async pobierz(u: string, init: any = {}) {
    if (this.zamknieta) throw new TypeError("strona zamknięta");
    const url = new URL(u, ZAKRES).href;
    if (this.kontroler) { const { odp } = this.kontroler.zdarzenie("fetch", { request: { url, method: "GET", mode: "cors", cache: init.cache } }); if (odp) return odp; }
    return this.env.serwer.fetch(url, init);
  }
  uruchom() {
    const ja = this;
    const skrypty = [...this.html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
    const glob = { window: this.okno, document: this.dok, navigator: { serviceWorker: this.kontener, get onLine() { return ja.env.serwer.online; }, connection: undefined },
      location: { reload: () => { if (!ja.zamknieta) ja.env.przeladuj(ja); }, href: ZAKRES }, sessionStorage: this.env.sesja, localStorage: this.env.trwala,
      fetch: (u: string, i: any) => this.pobierz(u, i), setTimeout: this.st, clearTimeout: (t: any) => clearTimeout(t), setInterval: this.si, clearInterval: (t: any) => clearInterval(t),
      MessageChannel, AbortController };
    const nazwy = Object.keys(glob), wart = Object.values(glob);
    // [0] numer i wersja, [1] pasekAktualizacji.js, [2] aktualizacja.js (kolejny — ładowanie gry: tu zastąpione startem atrapy)
    new Function(...nazwy, skrypty[0])(...wart);
    new Function(...nazwy, skrypty[1])(...wart);
    new Function(...nazwy, skrypty[2])(...wart);
    const start = () => { ja.gra = ja.wersja; ja.tGry = Date.now(); ja.env.dziennik.push(`start gry ${ja.numer} (strona ${ja.nr})`); ja.st(() => ja.dok.getElementById("start")?.remove(), 30); };
    this.okno.__dzAktualizacja.start(start);
    this.st(() => { this.kontener.register("./sw.js").then((r: any) => { if (!this.zamknieta) this.okno.__dzAktualizacja.poStarcie(r); }); }, 20); // „load”
  }
  zamknij() { this.zamknieta = true; for (const t of this.timery) clearTimeout(t); for (const t of this.interwaly) clearInterval(t); }
  // gracz
  get A() { return this.okno.__dzAktualizacja; }
  get pasek() { return this.okno.__dzPasekAktualizacji?.stan(); }
  get pasekWidoczny() { const e = this.dok.getElementById("nowa-wersja"); return !!e && e.style.display === "block" && e.classList.contains("widoczny"); }
  kliknij(id: string) { const e = this.dok.getElementById(id); if (!e) return false; this.env.klikniecia.push(`${id} (strona ${this.nr})`); this.dok.wyslij("pointerdown"); e.wyslij("pointerdown"); e.wyslij("click"); return true; }
  powrot() { this.dok.visibilityState = "visible"; this.dok.wyslij("visibilitychange"); }
}

// ───────────── przeglądarka ─────────────
class Magazyn { m = new Map<string, string>(); getItem(k: string) { return this.m.get(k) ?? null; } setItem(k: string, v: string) { this.m.set(k, String(v)); } removeItem(k: string) { this.m.delete(k); } }
export class Przegladarka {
  serwer = new Serwer(); caches = new Pamieci(); rej: Rejestracja | null = null;
  strony: Strona[] = []; dziennik: string[] = []; klikniecia: string[] = []; przeladowania = 0;
  sesja = new Magazyn(); trwala = new Magazyn();
  cfg: Record<string, number> = {};
  get strona() { return this.strony.filter((s) => !s.zamknieta).slice(-1)[0]; }
  klienci() { return this.strony.filter((s) => !s.zamknieta).map((s) => ({ postMessage: (d: unknown) => setTimeout(() => s.emituj("sw:message", { data: d }), 0) })); }
  async claim(w: Pracownik) { for (const s of this.strony) if (!s.zamknieta && s.kontroler !== w) s.zmienKontrolera(w); }
  /** nawigacja: aktywny service worker (jego handler „fetch”, mode: navigate) albo sieć */
  async otworz(): Promise<Strona> {
    const akt = this.rej ? await this.rej.gotowy() : null;
    let html: string;
    if (akt) { const { odp } = akt.zdarzenie("fetch", { request: { url: ZAKRES, method: "GET", mode: "navigate" } }); html = await (await odp!).text(); }
    else html = await (await this.serwer.fetch(ZAKRES)).text();
    const s = new Strona(this, html, akt, this.cfg); this.strony.push(s);
    this.dziennik.push(`otwarcie strony ${s.nr}: wersja ${s.numer}${akt ? "" : " (z sieci)"}`);
    s.uruchom(); return s;
  }
  przeladuj(s: Strona) { s.zamknij(); s.przeladowanie = true; this.przeladowania++; this.dziennik.push(`przeładowanie strony ${s.nr}`); setTimeout(() => void this.otworz(), 5); }
  /** zamknięcie aplikacji (iOS: zabita w tle / gracz zamknął) — bez kart oczekująca wersja aktywuje się sama */
  async zamknijWszystko() { for (const s of this.strony) s.zamknij(); await spij(20); if (this.rej?.waiting) await this.rej.aktywuj(); }
}

// ───────────── sztuczne wydania ─────────────
export function bajtyLosowe(n: number, ziarno: string) { const b = Buffer.alloc(n); let h = createHash("sha256").update(ziarno).digest(); for (let i = 0; i < n; i += 32) { h.copy(b, i, 0, Math.min(32, n - i)); h = createHash("sha256").update(h).digest(); } return b; }
