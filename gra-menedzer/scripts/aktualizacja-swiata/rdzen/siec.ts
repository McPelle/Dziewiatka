// Uczciwy klient HTTP programu aktualizacji świata.
//  • ogólna nazwa klienta (bez podszywania się pod przeglądarkę, bez danych osobowych),
//  • robots.txt każdego hosta (rdzen/robots.ts) — ścieżka zabroniona = nie pobieramy,
//  • limity tempa na host (stałe minimum + Crawl-delay z robots.txt), pamięć podręczna z TTL (gzip),
//  • blokady NIE są obchodzone: 403/405/429/503, wyzwanie AWS WAF / Cloudflare / captcha → host oznaczony jako zablokowany
//    do końca przebiegu, wynik „blokada” trafia do raportu. Wikipedia/Wikidata przy 429 — natychmiastowe wycofanie.
//  • bez proxy, czytników, przeglądarek bezgłowych; bez Facebooka, Instagrama i wyników Google.
import { createHash } from "crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import { dirname, join } from "path";
import { gunzipSync, gzipSync } from "zlib";
import { dozwolone, parsujRobots, type Reguly } from "./robots";
import { KATALOG_PROGRAMU } from "./sciezki";

export const KLIENT = "DziewiatkaAktualizacjaSwiata/1.0 (program danych gry hobbystycznej; pamiec podreczna i odstepy miedzy zapytaniami)";

/** Hosty, których program nigdy nie odpytuje (zasady projektu), niezależnie od robots.txt. */
const ZAKAZANE = [/(^|\.)facebook\.com$/, /(^|\.)instagram\.com$/, /(^|\.)google\.[a-z.]+$/, /(^|\.)fb\.com$/, /(^|\.)tiktok\.com$/, /(^|\.)x\.com$/, /(^|\.)twitter\.com$/];
/** Hosty Wikimedia: przy 429 wycofujemy się od razu (polecenie gracza), bez czekania i ponawiania. */
const WIKIMEDIA = /(^|\.)(wikipedia|wikidata|wikimedia)\.org$/;
/** Minimalny odstęp między zapytaniami do jednego hosta [s] (Crawl-delay z robots.txt może go wydłużyć). */
const ODSTEP: Record<string, number> = {
  "www.90minut.pl": 2.0, "www.transfermarkt.pl": 6.0, "regiowyniki.pl": 1.5, "pl.wikipedia.org": 3.0, "en.wikipedia.org": 3.0,
  "www.wikidata.org": 2.0, "query.wikidata.org": 3.0, "www.laczynaspilka.pl": 2.0, "www.pzpn.pl": 2.0,
};
const ODSTEP_DOMYSLNY = 2.0;
const ZNACZNIKI_WYZWANIA = [/Human Verification/i, /awsWafCookieDomainList/, /cf-chl-|challenge-platform|Just a moment\.\.\./i, /g-recaptcha|hcaptcha|captcha-delivery/i, /Attention Required! \| Cloudflare/i];

export interface Odpowiedz { ok: boolean; status: number; tekst: string; url: string; zPamieci: boolean; blokada?: string; robots?: boolean }
export interface StatHosta { zapytania: number; pamiec: number; blokada?: string; robotsZakaz: number; bledy: number }

export const STAT: Record<string, StatHosta> = {};
const ZABLOKOWANE = new Map<string, string>();
const ROBOTS = new Map<string, Reguly | "brak-dostepu">();
const OSTATNIO = new Map<string, number>();

const stat = (h: string): StatHosta => (STAT[h] ??= { zapytania: 0, pamiec: 0, robotsZakaz: 0, bledy: 0 });
const czekaj = (ms: number) => new Promise((r) => setTimeout(r, ms));
let katalogPamieci = join(KATALOG_PROGRAMU, ".pamiec");
export function ustawPamiec(k: string): void { katalogPamieci = k; }
/** Tryb bez sieci: tylko pamięć podręczna (testy, powtórka raportu). */
export let BEZ_SIECI = false;
export function ustawBezSieci(v: boolean): void { BEZ_SIECI = v; }

function dekoduj(buf: Buffer, typ: string | null): string {
  const zNaglowka = typ?.match(/charset=([\w-]+)/i)?.[1];
  const podglad = buf.subarray(0, 2048).toString("latin1");
  const zMeta = podglad.match(/<meta[^>]+charset=["']?([\w-]+)/i)?.[1];
  const kod = (zNaglowka ?? zMeta ?? "utf-8").toLowerCase();
  try { return new TextDecoder(kod === "iso-8859-2" || kod === "latin2" ? "iso-8859-2" : kod).decode(buf); } catch { return buf.toString("utf8"); }
}

async function surowe(url: string, timeoutMs = 40_000): Promise<{ status: number; buf: Buffer; typ: string | null; retryAfter: string | null }> {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), timeoutMs);
  try {
    const r = await fetch(url, { headers: { "User-Agent": KLIENT, "Accept-Language": "pl,en;q=0.5" }, redirect: "follow", signal: ac.signal });
    return { status: r.status, buf: Buffer.from(await r.arrayBuffer()), typ: r.headers.get("content-type"), retryAfter: r.headers.get("retry-after") };
  } finally { clearTimeout(t); }
}

async function regulyHosta(u: URL): Promise<Reguly | "brak-dostepu"> {
  const klucz = u.protocol + "//" + u.host;
  const jest = ROBOTS.get(klucz);
  if (jest) return jest;
  const plik = join(katalogPamieci, "_robots", u.host.replace(/[^\w.-]/g, "_") + (u.protocol === "http:" ? "_http" : "") + ".txt");
  let reg: Reguly | "brak-dostepu";
  if (existsSync(plik) && Date.now() - JSON.parse(readFileSync(plik + ".meta", "utf8")).t < 24 * 3600e3) {
    const m = JSON.parse(readFileSync(plik + ".meta", "utf8")) as { t: number; status: number };
    reg = m.status >= 500 ? "brak-dostepu" : parsujRobots(m.status === 200 ? readFileSync(plik, "utf8") : "", KLIENT);
  } else if (BEZ_SIECI) {
    reg = { allow: [], disallow: [] };
  } else {
    let status = 0, tekst = "";
    try { const r = await surowe(`${u.protocol}//${u.host}/robots.txt`, 20_000); status = r.status; tekst = r.buf.toString("utf8"); } catch { status = 599; }
    mkdirSync(dirname(plik), { recursive: true });
    writeFileSync(plik, tekst); writeFileSync(plik + ".meta", JSON.stringify({ t: Date.now(), status }));
    // RFC 9309: 4xx → brak ograniczeń; 5xx / brak połączenia → traktujemy jak pełny zakaz (nie zgadujemy).
    // 403 na samym robots.txt to zwykle zapora przed botami — też nie wchodzimy.
    reg = status >= 500 || status === 403 ? "brak-dostepu" : parsujRobots(status === 200 ? tekst : "", KLIENT);
  }
  ROBOTS.set(klucz, reg);
  return reg;
}

export interface OpcjePobierania { ttlGodz?: number; odswiez?: boolean }

/** GET z robots.txt, limitem tempa, pamięcią podręczną i wykrywaniem blokad. Nigdy nie rzuca wyjątku. */
export async function pobierz(url: string, o: OpcjePobierania = {}): Promise<Odpowiedz> {
  const u = new URL(url);
  const host = u.host;
  const st = stat(host);
  const nie = (blokada: string, status = 0, robots = false): Odpowiedz => ({ ok: false, status, tekst: "", url, zPamieci: false, blokada, robots });
  if (ZAKAZANE.some((r) => r.test(u.hostname))) return nie("źródło wykluczone zasadami projektu");
  const klucz = createHash("sha1").update(url).digest("hex");
  const plik = join(katalogPamieci, host.replace(/[^\w.-]/g, "_"), klucz + ".gz");
  const ttl = (o.ttlGodz ?? 20) * 3600e3;
  if (!o.odswiez && existsSync(plik)) {
    const meta = JSON.parse(readFileSync(plik + ".meta", "utf8")) as { t: number; status: number; typ: string | null };
    if (BEZ_SIECI || Date.now() - meta.t < ttl) {
      st.pamiec++;
      return { ok: meta.status === 200, status: meta.status, tekst: dekoduj(gunzipSync(readFileSync(plik)), meta.typ), url, zPamieci: true };
    }
  }
  if (BEZ_SIECI) return nie("tryb bez sieci (brak w pamięci podręcznej)");
  const zabl = ZABLOKOWANE.get(host);
  if (zabl) return nie(zabl);
  const reg = await regulyHosta(u);
  if (reg === "brak-dostepu") { st.robotsZakaz++; st.blokada ??= "robots.txt niedostępny (zapora/5xx) — host pomijany"; return nie(st.blokada, 0, true); }
  if (!dozwolone(reg, u.pathname + u.search)) { st.robotsZakaz++; return nie("robots.txt zabrania tej ścieżki", 0, true); }
  const odstep = Math.max(ODSTEP[host] ?? ODSTEP_DOMYSLNY, reg.crawlDelay ?? 0) * 1000;
  const minelo = Date.now() - (OSTATNIO.get(host) ?? 0);
  if (minelo < odstep) await czekaj(odstep - minelo);
  for (let proba = 0; proba < 2; proba++) {
    OSTATNIO.set(host, Date.now());
    st.zapytania++;
    try {
      const r = await surowe(url);
      const tekst = dekoduj(r.buf, r.typ);
      const wyzwanie = ZNACZNIKI_WYZWANIA.find((z) => z.test(tekst.slice(0, 6000)));
      if (r.status === 429 && WIKIMEDIA.test(u.hostname)) {
        const p = "HTTP 429 (limit Wikimedia) — wycofanie bez ponawiania";
        ZABLOKOWANE.set(host, p); st.blokada = p; return nie(p, 429);
      }
      if (r.status === 429 && proba === 0 && Number(r.retryAfter) > 0 && Number(r.retryAfter) <= 60) { await czekaj(Number(r.retryAfter) * 1000); continue; }
      if ([403, 405, 429, 503].includes(r.status) || wyzwanie) {
        const p = wyzwanie ? `wyzwanie anty-botowe (${String(wyzwanie).slice(1, 30)}) — nie obchodzimy` : `HTTP ${r.status} — host pomijany do końca przebiegu`;
        ZABLOKOWANE.set(host, p); st.blokada = p; return nie(p, r.status);
      }
      if (r.status === 200 || r.status === 404 || r.status === 410) {
        mkdirSync(dirname(plik), { recursive: true });
        writeFileSync(plik, gzipSync(r.buf)); writeFileSync(plik + ".meta", JSON.stringify({ t: Date.now(), status: r.status, typ: r.typ }));
      }
      return { ok: r.status === 200, status: r.status, tekst, url, zPamieci: false };
    } catch (e) {
      st.bledy++;
      if (proba === 1) return nie(`błąd sieci: ${(e as Error).message}`);
      await czekaj(5000);
    }
  }
  return nie("nieznany błąd");
}

/** Sprawdzenie dostępności hosta bez pobierania treści (robots + jedna strona). */
export async function sonda(url: string): Promise<{ robots: string; status: number; blokada?: string }> {
  const u = new URL(url);
  const reg = await regulyHosta(u);
  if (reg === "brak-dostepu") return { robots: "niedostępny (zapora/5xx)", status: 0, blokada: "robots.txt niedostępny" };
  if (!dozwolone(reg, u.pathname + u.search)) return { robots: "zakaz ścieżki", status: 0, blokada: "robots.txt" };
  const r = await pobierz(url, { ttlGodz: 12 });
  return { robots: "pozwala", status: r.status, blokada: r.blokada };
}

export function hostZablokowany(host: string): string | undefined { return ZABLOKOWANE.get(host); }
