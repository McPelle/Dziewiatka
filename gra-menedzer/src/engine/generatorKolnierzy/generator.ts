// Generator kołnierzy: szablon kroju drużyny (deterministycznie z ziarna: id drużyny, grupa kompletów, numer rozwiązania kolizji)
// z profilu producenta i szczebla, dane realne (realne.ts) i drużyny pochodne (rezerwy, juniorzy, młodzieżówki — wariant
// kroju pierwszej drużyny). Kolory ról rozwiązywane na paletę konkretnego kompletu → kod tekstowy (kod.ts) w `Kit.kolnierz`.
// Unikalność: numery rozwiązań kolizji z rejestru całego świata (rozwiazania.ts ← scripts/kolnierze/buduj.ts).
import { koduj, krojBazowy, RODZINA_V } from "./kod";
import { FLAGI_BARWY, PROFILE, PRODUCENT_REALNY, profilDruzyny } from "./profile";
import { KOLNIERZE_REALNE } from "./realne";
import { ROZWIAZANIA, SPAKOWANE } from "./rozwiazania";
import { druzynaKadry, druzynaKlubu } from "./rejestr";
import type { DruzynaKolnierza, GrupaKompletu, OpisKolnierza, RolaKompletuK, SzablonKolnierza, TypKroju } from "./typy";

// ——— losowanie ———
export function hasz(s: string): number { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function los(ziarno: number) {
  let a = ziarno >>> 0;
  const f = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return { f, i: (a0: number, b0: number) => a0 + Math.floor(f() * (b0 - a0 + 1)), szansa: (p: number) => f() < p,
    waga: <T extends string>(w: Partial<Record<T, number>>): T => { const e = Object.entries(w) as [T, number][]; const s = e.reduce((x, [, v]) => x + v, 0); let r = f() * s; for (const [k, v] of e) { if ((r -= v) < 0) return k; } return e[e.length - 1][0]; } };
}
type Los = ReturnType<typeof los>;

// ——— kolory ———
const rgb = (h: string) => { const x = h.replace("#", ""); const n = parseInt(x.length === 3 ? x.split("").map((c) => c + c).join("") : x.slice(0, 6), 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
/** Różnica barw (redmean) — skala jak ui/strojeDane.roznicaKolorow. */
export function roznica(a: string, b: string): number {
  const [r1, g1, b1] = rgb(a), [r2, g2, b2] = rgb(b), rm = (r1 + r2) / 2;
  return Math.sqrt((2 + rm / 256) * (r1 - r2) ** 2 + 4 * (g1 - g2) ** 2 + (2 + (255 - rm) / 256) * (b1 - b2) ** 2);
}
const NEUTRALNE = ["#f4f4f2", "#151515", "#16213a", "#c9a227", "#9aa3ad"];
/** Paleta kompletu: dodatek, baza, potem neutralne (biel, czerń, granat, złoto, srebro) bez barw zbyt bliskich już obecnym. */
export function paleta(baza: string, dodatek: string): string[] {
  const p = [dodatek, baza];
  for (const n of NEUTRALNE) if (p.every((x) => roznica(x, n) >= 90)) p.push(n);
  return p;
}
const KONTRAST = 110;
function kolor(r: string | number, pal: string[]): string { return typeof r === "string" ? r : pal[((r % pal.length) + pal.length) % pal.length]; }
/** Kolor pasa / lamówki: kontrastowy do ściągacza (≥ 110) — inaczej kolejny z palety. */
function kontrastowy(r: string | number, c1: string, pal: string[]): string {
  if (typeof r === "string") return r;
  for (let k = 0; k < pal.length; k++) { const c = pal[(r + k) % pal.length]; if (roznica(c, c1) >= KONTRAST) return c; }
  return roznica(c1, "#ffffff") > 300 ? "#ffffff" : "#151515";
}

// ——— szablon ———
const SZER: Record<TypKroju, [number, number]> = {
  okragly: [9, 13], V: [10, 14], polo: [18, 24], henley: [10, 13], stojka: [16, 20], zakladka: [11, 14], mandaryn: [15, 20],
  kopertowy: [10, 13], sznurowany: [11, 14], szpicWstawka: [11, 14], wyciecie: [10, 13], podwojny: [14, 20],
};
const GLAB: Partial<Record<TypKroju, [number, number, number]>> = { // od, do, krok [mm]
  V: [40, 72, 4], zakladka: [44, 60, 4], sznurowany: [44, 64, 4], szpicWstawka: [56, 72, 4], polo: [52, 80, 4], henley: [36, 70, 2], stojka: [52, 80, 4], wyciecie: [14, 22, 2],
};
/** Rodziny z podpowiedzi danych (Wikipedia kit). */
const RODZINY: Record<string, TypKroju[]> = {
  v: RODZINA_V, okragly: ["okragly", "wyciecie", "kopertowy", "podwojny", "henley"], polo: ["polo", "henley", "stojka"], stojka: ["stojka", "mandaryn"], guzik: ["henley"],
};
export const rodzinaZWskazowki = (w?: string): TypKroju[] | undefined => RODZINY[(w ?? "").toLowerCase()];

const DOMYSLNE: SzablonKolnierza = { typ: "okragly", szer: 12, glab: 0, guziki: 0, pasy: 0, uklad: 0, lam: false, wst: 0, gladki: false, gs: 0, c1: 0, c2: 2, c3: 3, c4: 2 };
const GLAB_DOM: Partial<Record<TypKroju, number>> = { V: 56, zakladka: 52, sznurowany: 52, szpicWstawka: 64, polo: 64, henley: 46, stojka: 64, wyciecie: 18 };

function wazony(profil: string, poziom: number, bramkarz: boolean, dozw?: TypKroju[]): Partial<Record<TypKroju, number>> {
  const w: Partial<Record<TypKroju, number>> = { ...PROFILE[profil]?.kroje };
  const mn = (t: TypKroju, m: number) => { if (w[t]) w[t] = w[t]! * m; };
  if (poziom >= 4) { mn("sznurowany", 0); mn("mandaryn", 0.5); mn("zakladka", 0.6); mn("kopertowy", 0.5); }
  if (poziom >= 7) { mn("szpicWstawka", 1.3); mn("polo", 1.2); }
  if (bramkarz) { mn("okragly", 1.3); mn("V", 1.2); mn("henley", 0.7); mn("sznurowany", 0); mn("kopertowy", 0.7); mn("mandaryn", 0.7); mn("szpicWstawka", 0.8); }
  if (dozw) {
    for (const k of Object.keys(w) as TypKroju[]) if (!dozw.includes(k)) delete w[k];
    if (!Object.keys(w).length) for (const t of dozw) w[t] = t === dozw[0] ? 4 : 1;
  }
  return w;
}
function ok(s: SzablonKolnierza): boolean { return krojBazowy({ ...s, c1: "#000000", c2: "#000000", c3: "#000000", c4: "#000000" }) !== null; }

function nowySzablon(L: Los, profil: string, poziom: number, bramkarz: boolean, dozw?: TypKroju[]): SzablonKolnierza {
  const P = PROFILE[profil] ?? PROFILE.Z, pro = poziom <= 3;
  for (let proba = 0; proba < 40; proba++) {
    const typ = L.waga(wazony(profil, poziom, bramkarz, dozw));
    const [s0, s1] = SZER[typ];
    let szer = L.i(s0, s1);
    if (typ === "okragly" && L.szansa(0.1)) szer = L.i(14, 17); // szeroki ściągacz (jak „szeroki czarny kołnierzyk”)
    const g = GLAB[typ]; const glab = g ? g[0] + g[2] * L.i(0, Math.floor((g[1] - g[0]) / g[2])) : 0;
    const guziki = typ === "polo" ? L.waga({ 1: 2, 2: 5, 3: 3 } as Record<string, number>) : typ === "henley" ? L.waga({ 1: 4, 2: 4, 3: 2 } as Record<string, number>) : "0";
    const pasy = L.szansa(bramkarz ? Math.max(P.pasy, 0.6) : P.pasy) ? L.waga({ 1: 5, 2: 4, 3: 1 } as Record<string, number>) : "0";
    const wst = L.szansa(pro || poziom === 0 ? 0.3 : 0.07) ? L.waga({ 1: 6, 2: 4 } as Record<string, number>) : "0"; // napis (3) — tylko drużyny pochodne i dane realne
    const r1 = bramkarz ? L.i(0, 4) : L.szansa(0.5) ? 0 : L.szansa(0.36) ? 1 : L.i(2, 4);
    const s: SzablonKolnierza = {
      typ, szer, glab, guziki: Number(guziki), pasy: Number(pasy), uklad: L.i(0, 2), lam: L.szansa(P.lam), wst: Number(wst) as SzablonKolnierza["wst"],
      gladki: L.szansa(P.gladki), gs: L.waga({ 0: 6, 1: 3, 2: 1 } as Record<string, number>) === "0" ? 0 : L.i(1, 2),
      c1: r1, c2: L.i(0, 5), c3: L.i(0, 5), c4: L.i(0, 5),
    };
    if (s.c2 === s.c1) s.c2 = (s.c1 as number) + 1;
    if (s.c3 === s.c1) s.c3 = (s.c1 as number) + 2;
    if (ok(s)) return s;
  }
  return { ...DOMYSLNE };
}
/** Wariant szablonu pierwszej drużyny (rezerwy, juniorzy, młodzieżówki): ten sam producent i krój, inny detal. */
const MUTACJE: ((s: SzablonKolnierza) => SzablonKolnierza)[] = [
  (s) => ({ ...s, wst: s.wst === 3 ? 2 : 3 }),
  (s) => ({ ...s, lam: !s.lam }),
  (s) => ({ ...s, pasy: (s.pasy + 1) % 4 }),
  (s) => ({ ...s, gladki: !s.gladki }),
  (s) => ({ ...s, szer: s.szer + (s.szer > SZER[s.typ][0] ? -1 : 1) }),
  (s) => ({ ...s, uklad: (s.uklad + 1) % 3, pasy: s.pasy || 1 }),
  (s) => ({ ...s, c1: typeof s.c1 === "number" ? s.c1 + 1 : 0 }),
  (s) => ({ ...s, glab: s.glab ? s.glab + (s.glab >= 60 ? -4 : 4) : s.glab, gs: s.guziki ? (s.gs + 1) % 3 : s.gs }),
  (s) => ({ ...s, wst: 3 }), // 8: taśma z napisem na karku (zespół rezerw / juniorów / młodzieżówka — pierwsze drużyny jej nie dostają z generatora)
];
/** Pierwsza mutacja wg kategorii drużyny pochodnej — każda kategoria zmienia INNY, widoczny detal, więc rezerwy, juniorzy U-19/U-17/U-15
 *  i młodzieżówki tej samej drużyny nigdy nie mają kołnierza pierwszej drużyny ani siebie nawzajem (bez wpisów w rejestrze). */
const PIERWSZA: Record<string, number[]> = {
  II: [8, 6], III: [8, 6, 1], IV: [8, 6, 2], U19: [8], U17: [8, 1], U15: [8, 2],
  "R-U21": [8], "R-U20": [8, 1], "R-U19": [8, 2], "R-U18": [8, 6], "R-U17": [8, 1, 2], "R-U16": [8, 2, 6], "R-U15": [8, 1, 6],
};
function kategoriaPochodnej(id: string): string {
  if (id.includes("|")) return id.split("|")[1];
  const m = /\s(II|III|IV)$/.exec(id); if (m) return m[1];
  const r = /^repr:[^:]+:(.+)$/.exec(id); return r ? `R-${r[1]}` : "";
}
function mutuj(s: SzablonKolnierza, sol: number, h: number, kat: string): SzablonKolnierza {
  let w = s;
  for (const i of PIERWSZA[kat] ?? [h % MUTACJE.length]) w = MUTACJE[i](w);
  if (sol > 0) { w = MUTACJE[(h + sol) % MUTACJE.length](w); if (sol >= MUTACJE.length) w = MUTACJE[(h + 3 + Math.floor(sol / MUTACJE.length)) % MUTACJE.length](w); }
  return ok(w) ? w : s;
}

/** Klucz rejestru rozwiązań (48 bitów: dwa skróty) — spakowany rejestr zamiast pełnych nazw (mniejszy pakiet gry). */
export function kluczRozwiazania(k: string): string { return hasz(k).toString(36) + (hasz("#" + k) & 0xffff).toString(36).padStart(4, "0"); }
let _spak: Map<string, number> | null = null;
/** Numer rozwiązania kolizji grupy: wpis budowy (ROZWIAZANIA, pełny klucz) albo spakowany rejestr gry. */
export function solDla(k: string): number {
  const b = ROZWIAZANIA[k]; if (b !== undefined) return b;
  if (!_spak) { _spak = new Map(); for (const w of SPAKOWANE ? SPAKOWANE.split(",") : []) { const [a, v] = w.split("="); _spak.set(a, parseInt(v, 36)); } }
  return _spak.get(kluczRozwiazania(k)) ?? 0;
}
/** Budowa rejestru: wyłącz spakowany rejestr (liczy się tylko ROZWIAZANIA). */
export function bezSpakowanych() { _spak = new Map(); pamSz.clear(); }

/** Drużyna nadrzędna (rezerwy „X II”, juniorzy „X|U19”, młodzieżówka „repr:K:U21” → kadra A). */
export function rodzicDruzyny(id: string): string | null {
  if (id.includes("|")) return id.split("|")[0];
  const m = /^(.*)\s+(II|III|IV)$/.exec(id); if (m) return m[1];
  const r = /^repr:([^:]+):(.+)$/.exec(id); if (r && r[2] !== "A") return `repr:${r[1]}:A`;
  return null;
}
const rodzajDruzyny = (id: string): "klub" | "euro" | "kadra" => (id.startsWith("repr:") ? "kadra" : id.startsWith("euro:") ? "euro" : "klub");
function profilId(d: DruzynaKolnierza): string {
  const kl = d.id.startsWith("repr:") ? `repr:${d.id.split(":")[1]}` : d.id;
  return PRODUCENT_REALNY[kl] ?? profilDruzyny(hasz(kl + "|producent"), d.poziom, d.kraj && !d.id.startsWith("repr:") ? "euro" : rodzajDruzyny(d.id));
}

/** Numery rozwiązań kolizji nadane w czasie gry (kluby spoza rejestru — kolnierzeSwiata.ts): `grupa` → numer drużyny,
 *  `^grupa` → numer drużyny nadrzędnej (rezerwy klubu spoza rejestru). Brak klucza = rejestr (solDla). */
export type SolKolnierza = Partial<Record<string, number>>;
const pamSz = new Map<string, SzablonKolnierza>();
/** Szablon grupy kompletów drużyny (deterministyczny; `sol` — numer rozwiązania kolizji z rejestru albo nadany w świecie gry;
 *  `solRodzica` — numery drużyny nadrzędnej nadane w świecie gry). */
export function szablonGrupy(d: DruzynaKolnierza, grupa: GrupaKompletu | "wyj", dozw?: TypKroju[], solW?: number, solRodzica?: SolKolnierza): SzablonKolnierza {
  const sol = solW ?? solDla(`${d.id}#${grupa}`);
  const solR = solRodzica?.[`^${grupa}`];
  const kl = `${d.id}#${grupa}#${sol}#${d.poziom}#${dozw?.join(",") ?? ""}#${solR ?? ""}`;
  const z = pamSz.get(kl); if (z) return z;
  const br = grupa === "bramkarz";
  const rodzic = rodzicDruzyny(d.id);
  let s: SzablonKolnierza;
  if (rodzic && sol < 64) {
    const rr = KOLNIERZE_REALNE[rodzic]?.[grupa === "pole" ? "dom" : grupa === "trzeci" ? "trzeci" : grupa === "wyj" ? "wyj" : "br"];
    const baza = rr ? { ...DOMYSLNE, glab: GLAB_DOM[rr.typ] ?? 0, ...rr } : szablonGrupy(rodzic.startsWith("repr:") ? druzynaKadry(rodzic.split(":")[1], "A") : druzynaKlubu(rodzic), grupa, dozw, solR);
    s = mutuj(baza, sol, hasz(d.id), kategoriaPochodnej(d.id));
  } else {
    const L = los(hasz(`${d.id}|${grupa}|${sol}`));
    s = nowySzablon(L, profilId(d), d.poziom, br, dozw);
  }
  if (pamSz.size > 20000) pamSz.clear();
  pamSz.set(kl, s);
  return s;
}

/** Kolory ról → opis kompletu (paleta kompletu, kontrast pasów do ściągacza, flaga / barwy na taśmie karku). */
export function rozwiaz(s: SzablonKolnierza, baza: string, dodatek: string, d: Pick<DruzynaKolnierza, "barwy" | "kraj" | "id">): OpisKolnierza {
  const pal = paleta(baza, dodatek);
  const c1 = kolor(s.c1, pal);
  let c2 = kontrastowy(s.c2, c1, pal), c3 = kontrastowy(s.c3, c1, pal), c4 = kolor(s.c4, pal), wst = s.wst;
  if (s.pasy >= 2 && c3 === c2 && typeof s.c3 === "number") { const inny = pal.find((c) => c !== c2 && roznica(c, c1) >= KONTRAST); if (inny) c3 = inny; }
  if (wst === 1) {
    const kraj = d.kraj ?? (d.id.startsWith("repr:") ? d.id.split(":")[1] : "Polska");
    const f = FLAGI_BARWY[kraj] ?? FLAGI_BARWY.Polska;
    if (f.length >= 3) [c2, c3, c4] = f; else { wst = 2; [c2, c3] = f; }
  } else if (wst === 2) {
    const b = d.barwy?.length && d.barwy.length >= 2 ? d.barwy : [baza, dodatek];
    [c2, c3] = [b[0], b[1]];
  }
  // taśma flagi / barw nadpisała kolory pasów: pasy i lamówka tylko, gdy nadal odcinają się od ściągacza
  let pasy = s.pasy, lam = s.lam;
  if (wst === 1 || wst === 2) { if (pasy && (roznica(c1, c2) < KONTRAST || (pasy >= 2 && roznica(c1, c3) < KONTRAST))) pasy = 0; if (lam && roznica(c1, c3) < KONTRAST) lam = false; }
  else { // kolory bezwzględne (dane realne / wariant drużyny pochodnej) — pas zawsze odcina się od ściągacza
    if ((pasy || s.typ === "sznurowany") && roznica(c1, c2) < KONTRAST) c2 = kontrastowy(2, c1, pal);
    if ((pasy >= 2 || lam || s.typ === "szpicWstawka") && roznica(c1, c3) < KONTRAST) c3 = kontrastowy(3, c1, pal);
  }
  return { ...s, wst, pasy, lam, c1, c2, c3, c4 };
}

/** Komplet na wejściu: rola i kolory (kity — strojeDane, kompletyZ, KOMPLETY_2026). */
export interface KompletWe { rola: RolaKompletuK; baza: string; dodatek: string; /** krój z danych ("okragly" | "v" | "polo" | "stojka" | stary krój 3D) */ wskazowka?: string }
const famKey = (w?: string) => (rodzinaZWskazowki(w) ?? []).join(",");

/** Grupa kompletu: domowy i wyjazdowy dzielą szablon (jak w katalogach — ten sam krój), chyba że dane mówią inaczej; trzeci
 *  w ~40% też; bramkarskie — osobny szablon. */
export function grupaKompletu(d: DruzynaKolnierza, k: KompletWe, dom?: KompletWe): GrupaKompletu | "wyj" {
  if (k.rola === "br") return "bramkarz";
  if (k.rola === "dom") return "pole";
  const zgodny = !k.wskazowka || !dom?.wskazowka || famKey(k.wskazowka) === famKey(dom.wskazowka);
  if (k.rola === "wyj") return zgodny ? "pole" : "wyj";
  return zgodny && hasz(d.id + "|trzeci") % 10 < 4 ? "pole" : "trzeci";
}

/** Szablon kołnierza konkretnego kompletu (dane realne → szablon grupy). */
export function szablonKompletu(d: DruzynaKolnierza, k: KompletWe, dom?: KompletWe, sol?: number, solSwiata?: SolKolnierza): SzablonKolnierza {
  const rr = KOLNIERZE_REALNE[d.id]?.[k.rola];
  if (rr) return { ...DOMYSLNE, glab: GLAB_DOM[rr.typ] ?? 0, ...rr };
  const g = grupaKompletu(d, k, dom);
  const wsk = g === "pole" ? (dom?.wskazowka ?? k.wskazowka) : k.wskazowka;
  return szablonGrupy(d, g, rodzinaZWskazowki(wsk), sol ?? solSwiata?.[g], solSwiata);
}

/** Kody kołnierzy kompletów drużyny (w kolejności wejścia) — wpisywane do `Kit.kolnierz`. */
export function kolnierzeDruzyny(d: DruzynaKolnierza, komplety: KompletWe[], solSwiata?: SolKolnierza): string[] {
  const dom = komplety.find((k) => k.rola === "dom");
  return komplety.map((k) => koduj(rozwiaz(szablonKompletu(d, k, dom, undefined, solSwiata), k.baza, k.dodatek, d)));
}
