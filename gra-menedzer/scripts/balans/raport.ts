// Agregacja wyników karier i tabele raportu balansera (tekst; porównanie „przed / po” dwóch przebiegów).
import { SPONSOR_SEZON } from "../../src/engine/generatorFinansow/stawki";
import type { WynikKariery, ZapisSezonu, Szczebel } from "./kariera";
import { NAZWA_SZCZEBLA } from "./kariera";
import { STYLE, type Styl } from "./bot";

const srednia = (t: number[]) => (t.length ? t.reduce((a, b) => a + b, 0) / t.length : NaN);
const mediana = (t: number[]) => { if (!t.length) return NaN; const a = [...t].sort((x, y) => x - y); return a[Math.floor(a.length / 2)]; };
const pct = (a: number, b: number) => (b ? `${Math.round((100 * a) / b)}%` : "—");
const f1 = (x: number) => (Number.isFinite(x) ? x.toFixed(1).replace(".", ",") : "—");
const f2 = (x: number) => (Number.isFinite(x) ? x.toFixed(2).replace(".", ",") : "—");
export const zl = (n: number) => !Number.isFinite(n) ? "—" : Math.abs(n) >= 1e6 ? `${(n / 1e6).toFixed(2).replace(".", ",")} mln` : Math.abs(n) >= 1e4 ? `${Math.round(n / 1000)} tys.` : `${Math.round(n)}`;

/** Tabela tekstowa z wyrównaniem kolumn. */
export function tabela(naglowek: string[], wiersze: (string | number)[][]): string {
  const sz = naglowek.map((h, i) => Math.max(h.length, ...wiersze.map((w) => String(w[i] ?? "").length)));
  const linia = (w: (string | number)[]) => w.map((x, i) => (i === 0 ? String(x).padEnd(sz[i]) : String(x).padStart(sz[i]))).join("  ");
  return [linia(naglowek), sz.map((n) => "─".repeat(n)).join("  "), ...wiersze.map(linia)].join("\n");
}

/** Szczebel, na którym trener prowadzi drużynę PO sezonie `k` (0 = po pierwszym). */
export function poziomPo(w: WynikKariery, k: number): number {
  const z = w.sezony[k]; if (!z) return NaN;
  return z.poziom - (z.wynik === "awans" ? 1 : 0) + (z.wynik === "spadek" ? 1 : 0);
}
/** Najwyższy szczebel (najmniejszy numer) osiągnięty w pierwszych `h` sezonach; NaN, gdy kariera krótsza niż h. */
export function najwyzejW(w: WynikKariery, h: number): number {
  if (w.sezony.length < h) return NaN;
  let m = w.poziomStart; for (let k = 0; k < h; k++) m = Math.min(m, poziomPo(w, k)); return m;
}
const pierwszyAwans = (w: WynikKariery) => { const i = w.sezony.findIndex((z) => z.wynik === "awans"); return i < 0 ? null : i + 1; };
const awanse = (w: WynikKariery) => w.sezony.filter((z) => z.wynik === "awans").length;
const spadki = (w: WynikKariery) => w.sezony.filter((z) => z.wynik === "spadek").length;
const referencjaBudzetu = (poziom: number) => SPONSOR_SEZON[Math.max(0, Math.min(SPONSOR_SEZON.length - 1, poziom - 1))];
/** „Bankructwo”: koniec sezonu z długiem przekraczającym połowę rocznego budżetu sponsorskiego szczebla albo kara punktowa PZPN. */
const bankrut = (z: ZapisSezonu) => z.kara > 0 || z.kasaKoniec < -0.5 * referencjaBudzetu(z.poziom);

export interface Metryki { [k: string]: number }
/** Główne metryki zbiorcze (do porównań przed/po i do statusów referencji). */
export function metryki(W: WynikKariery[]): Metryki {
  const ok = W.filter((w) => w.sezony.length);
  const B = ok.filter((w) => w.sc.szczebel === "B");
  const m: Metryki = {};
  const reachB = (h: number, cel: number) => { const t = B.filter((w) => w.sezony.length >= h); return t.length ? t.filter((w) => najwyzejW(w, h) <= cel).length / t.length : NaN; };
  for (const h of [5, 10, 20]) { m[`B→IV liga w ${h}`] = reachB(h, 5); m[`B→III liga w ${h}`] = reachB(h, 4); m[`B→centralne w ${h}`] = reachB(h, 3); m[`B→Ekstraklasa w ${h}`] = reachB(h, 1); }
  const sez = ok.flatMap((w) => w.sezony);
  m["awans / sezon"] = sez.filter((z) => z.wynik === "awans").length / Math.max(1, sez.length);
  m["spadek / sezon"] = sez.filter((z) => z.wynik === "spadek").length / Math.max(1, sez.length);
  m["kariery ze zwolnieniem"] = ok.filter((w) => w.zwolnienia > 0).length / Math.max(1, ok.length);
  m["kariery z wygaśnięciem umowy"] = ok.filter((w) => (w.wygasniecia ?? 0) > 0).length / Math.max(1, ok.length);
  m["zwolnienia / sezon"] = ok.reduce((a, w) => a + w.zwolnienia, 0) / Math.max(1, sez.length);
  m["sezony z bankructwem"] = sez.filter(bankrut).length / Math.max(1, sez.length);
  m["kasa koniec / budżet szczebla (mediana)"] = mediana(sez.map((z) => z.kasaKoniec / referencjaBudzetu(z.poziom)));
  m["kasa koniec / budżet szczebla (p90)"] = (() => { const a = sez.map((z) => z.kasaKoniec / referencjaBudzetu(z.poziom)).sort((x, y) => x - y); return a[Math.floor(a.length * 0.9)] ?? NaN; })();
  const amator = sez.filter((z) => z.poziom >= 6);
  m["klub amatorski z kasą > 500 tys. zł"] = amator.filter((z) => z.kasaKoniec > 500_000).length / Math.max(1, amator.length);
  m["przewaga bota (miejsca, norm.)"] = przewagaGracza(sez).przewaga;
  m["czas do 1. awansu (B, mediana)"] = mediana(B.map(pierwszyAwans).filter((x): x is number => x != null));
  return m;
}

/** Czy bot (gracz) osiąga lepsze miejsca niż AI o tej samej sile składu? (miejsce i ranking siły znormalizowane 0–1). */
export function przewagaGracza(sez: ZapisSezonu[]): { przewaga: number; kosze: { kosz: string; bot: number; ai: number; n: number }[] } {
  const K = 5; const ai: number[][] = Array.from({ length: K }, () => []), bot: number[][] = Array.from({ length: K }, () => []);
  const kosz = (r: number) => Math.min(K - 1, Math.floor(r * K));
  for (const z of sez) {
    if (!z.ai.length || z.n < 4) continue;
    for (const [r, m] of z.ai) ai[kosz(r)].push(m);
    bot[kosz(z.rankSily)].push((z.miejsce - 1) / Math.max(1, z.n - 1));
  }
  const kosze = ai.map((a, i) => ({ kosz: `${i * 20}–${i * 20 + 20}%`, bot: srednia(bot[i]), ai: srednia(a), n: bot[i].length }));
  // przewaga = średnio o ile (w ułamku tabeli) bot jest wyżej niż AI tej samej siły, ważone liczbą sezonów bota
  let s = 0, n = 0; for (const k of kosze) if (k.n && Number.isFinite(k.ai)) { s += (k.ai - k.bot) * k.n; n += k.n; }
  return { przewaga: n ? s / n : NaN, kosze };
}

/** Pełny raport tekstowy. */
export function raport(W: WynikKariery[], opis: string): string {
  const out: string[] = [];
  const ok = W.filter((w) => w.sezony.length);
  const bledy = W.filter((w) => w.blad);
  const sez = ok.flatMap((w) => w.sezony);
  out.push(`BALANSER ROZGRYWKI — ${opis}`);
  out.push(`Kariery: ${W.length} (z błędem: ${bledy.length}), sezony łącznie: ${sez.length}, śr. czas sezonu: ${f1(srednia(ok.map((w) => w.czasMs / Math.max(1, w.sezony.length))) / 1000)} s`);
  for (const b of bledy.slice(0, 5)) out.push(`  ⚠ kariera ${b.sc.nr} (${b.sc.styl}, ${b.sc.sciezkaId}, ${b.sc.szczebel}): ${b.blad}`);

  // 1. Szczebel startowy
  out.push("\n## 1. Wg szczebla startowego (trener: szczebel prowadzonego klubu po sezonie; awanse/spadki wywalczone)");
  const SZ = [...new Set(ok.map((w) => w.sc.szczebel))] as Szczebel[];
  out.push(tabela(["start", "karier", "awans/sez", "spadek/sez", "≥1 awans w 5", "≥1 awans w 10", "1. awans (med.)", "zwolnieni", "bankr./sez", "kasa/budżet (med.)"],
    SZ.map((sz) => {
      const t = ok.filter((w) => w.sc.szczebel === sz); const ss = t.flatMap((w) => w.sezony);
      const w5 = t.filter((w) => w.sezony.length >= 5), w10 = t.filter((w) => w.sezony.length >= 10);
      return [NAZWA_SZCZEBLA[sz], t.length, f2(ss.filter((z) => z.wynik === "awans").length / Math.max(1, ss.length)), f2(ss.filter((z) => z.wynik === "spadek").length / Math.max(1, ss.length)),
        pct(w5.filter((w) => w.sezony.slice(0, 5).some((z) => z.wynik === "awans")).length, w5.length), pct(w10.filter((w) => w.sezony.slice(0, 10).some((z) => z.wynik === "awans")).length, w10.length),
        f1(mediana(t.map(pierwszyAwans).filter((x): x is number => x != null))), pct(t.filter((w) => w.zwolnienia > 0).length, t.length),
        pct(ss.filter(bankrut).length, ss.length), f2(mediana(ss.map((z) => z.kasaKoniec / referencjaBudzetu(z.poziom))))];
    })));

  // 2. Kariery z klasy B
  const B = ok.filter((w) => w.sc.szczebel === "B");
  if (B.length) {
    out.push("\n## 2. Start w klasie B — odsetek karier, które dotarły do szczebla w H sezonach (wg stylu)");
    const H = [5, 10, 20].filter((h) => B.some((w) => w.sezony.length >= h));
    const wiersz = (nazwa: string, t: WynikKariery[]) => [nazwa, t.length, ...H.flatMap((h) => { const q = t.filter((w) => w.sezony.length >= h); return [pct(q.filter((w) => najwyzejW(w, h) <= 5).length, q.length), pct(q.filter((w) => najwyzejW(w, h) <= 4).length, q.length), pct(q.filter((w) => najwyzejW(w, h) <= 3).length, q.length)]; })];
    out.push(tabela(["styl", "n", ...H.flatMap((h) => [`IV/${h}`, `III/${h}`, `centr/${h}`])],
      [...STYLE.filter((st) => B.some((w) => w.sc.styl === st)).map((st) => wiersz(st, B.filter((w) => w.sc.styl === st))), wiersz("RAZEM", B),
        ...(["latwy", "sredni", "trudny"] as const).map((tr) => wiersz(`klub ${tr}`, B.filter((w) => w.sc.trudnosc === tr)))]));
    out.push(`Najwyżej z klasy B: ${(() => { const m = Math.min(...B.map((w) => Math.min(w.poziomStart, ...w.sezony.map((_, k) => poziomPo(w, k))))); return `${m}. szczebel`; })()} · mediana sezonów do 1. awansu: ${f1(mediana(B.map(pierwszyAwans).filter((x): x is number => x != null)))} (bez awansu: ${pct(B.filter((w) => pierwszyAwans(w) == null).length, B.length)})`);
  }

  // 3. Style — wpływ decyzji
  out.push("\n## 3. Style gry — wpływ decyzji (średnie na sezon; „siła vs liga” = śr. XI minus średnia ligi, w połowie sezonu)");
  const st = (styl: Styl) => ok.filter((w) => w.sc.styl === styl);
  out.push(tabela(["styl", "sez.", "awans/sez", "spadek/sez", "miejsce (norm.)", "siła vs liga", "morale", "zarząd", "zwoln./sez", "bankr.", "kupieni", "wydane", "sprzedani", "wpływy", "budowy+akad.", "juniorzy"],
    STYLE.filter((x) => st(x).length).map((x) => {
      const ss = st(x).flatMap((w) => w.sezony);
      const sr = (f: (z: ZapisSezonu) => number) => srednia(ss.map(f));
      return [x, ss.length, f2(sr((z) => +(z.wynik === "awans"))), f2(sr((z) => +(z.wynik === "spadek"))), f2(sr((z) => (z.miejsce - 1) / Math.max(1, z.n - 1))), f1(sr((z) => z.silaVsLiga)),
        Math.round(sr((z) => z.morale)), Math.round(sr((z) => z.zarzad)), f2(st(x).reduce((a, w) => a + w.zwolnienia, 0) / Math.max(1, ss.length)), pct(ss.filter(bankrut).length, ss.length),
        f1(sr((z) => z.d.kupieni)), zl(sr((z) => z.d.wydaneTransfery)), f1(sr((z) => z.d.sprzedani)), zl(sr((z) => z.d.wplywySprzedaz)), zl(sr((z) => z.d.wydaneBudowy)), f1(sr((z) => z.d.juniorzyPromowani))];
    })));

  // 4. Trudność klubu
  out.push("\n## 4. Klub łatwy / średni / trudny (startowy: 3 najsilniejsze / środek / 3 najsłabsze składy ligi)");
  out.push(tabela(["klub", "karier", "awans/sez", "spadek/sez", "1. sezon: miejsce (norm.)", "kariery ze zwolnieniem", "zwolnienie w 1–2 sezonie"],
    (["latwy", "sredni", "trudny"] as const).map((tr) => {
      const t = ok.filter((w) => w.sc.trudnosc === tr); const ss = t.flatMap((w) => w.sezony);
      return [tr, t.length, f2(ss.filter((z) => z.wynik === "awans").length / Math.max(1, ss.length)), f2(ss.filter((z) => z.wynik === "spadek").length / Math.max(1, ss.length)),
        f2(srednia(t.map((w) => (w.sezony[0].miejsce - 1) / Math.max(1, w.sezony[0].n - 1)))), pct(t.filter((w) => w.zwolnienia > 0).length, t.length),
        pct(t.filter((w) => w.sezony.slice(0, 2).some((z) => z.zwolniony)).length, t.length)];
    })));

  // 5. Gracz vs AI
  const pg = przewagaGracza(sez);
  out.push("\n## 5. Gracz vs AI tej samej siły (ranking siły składu w lidze → średnie znormalizowane miejsce; 0 = mistrz, 1 = ostatni)");
  out.push(tabela(["ranking siły", "sezony bota", "miejsce bota", "miejsce AI", "różnica"], pg.kosze.map((k) => [k.kosz, k.n, f2(k.bot), f2(k.ai), f2(k.ai - k.bot)])));
  out.push(`Przewaga bota: ${f2(pg.przewaga)} tabeli (≈ ${f1(pg.przewaga * 15)} miejsca w lidze 16 drużyn). Dodatnia = gracz wyciska więcej niż AI z tym samym składem.`);

  // 6. Pieniądze / exploity
  out.push("\n## 6. Pieniądze i sondy exploitów");
  const pozWys = [...new Set(sez.map((z) => z.poziom))].sort((a, b) => a - b);
  out.push(tabela(["szczebel", "sezony", "kasa koniec (med.)", "kasa koniec (p90)", "maks.", "budżet ref.", "maks./budżet", "dług > ½ budżetu", "kara PZPN"],
    pozWys.map((p) => {
      const ss = sez.filter((z) => z.poziom === p); const k = ss.map((z) => z.kasaKoniec).sort((a, b) => a - b);
      return [p, ss.length, zl(mediana(k)), zl(k[Math.floor(k.length * 0.9)]), zl(k[k.length - 1]), zl(referencjaBudzetu(p)), f1(k[k.length - 1] / referencjaBudzetu(p)), pct(ss.filter((z) => z.kasaKoniec < -0.5 * referencjaBudzetu(p)).length, ss.length), pct(ss.filter((z) => z.kara > 0).length, ss.length)];
    })));
  const H = ok.filter((w) => w.sc.styl === "handlarz").flatMap((w) => w.sezony);
  if (H.length) {
    const zysk = H.map((z) => z.d.wplywySprzedaz - z.d.kosztSprzedanych);
    const doBud = H.map((z) => (z.d.wplywySprzedaz - z.d.kosztSprzedanych) / referencjaBudzetu(z.poziom));
    out.push(`Handlarz (kup tanio → wystaw po wartości): sprzedanych ${f1(srednia(H.map((z) => z.d.sprzedani)))}/sez., zysk z obrotu (wpływy − koszt zakupu sprzedanych) mediana ${zl(mediana(zysk))}, śr. ${zl(srednia(zysk))}/sez. = ${f2(srednia(doBud))}× budżetu sponsorskiego szczebla.`);
  }
  const rozm = ok.filter((w) => w.sc.styl === "rozsadny" || w.sc.styl === "mlodziezowy").flatMap((w) => w.sezony), bezR = ok.filter((w) => w.sc.styl === "bierny" || w.sc.styl === "oszczedny").flatMap((w) => w.sezony);
  out.push(`Rozmowy indywidualne co tydzień: morale ${Math.round(srednia(rozm.map((z) => z.morale)))} vs bez rozmów ${Math.round(srednia(bezR.map((z) => z.morale)))}; konferencje: śr. ${f1(srednia(rozm.map((z) => z.d.konferencjeZarzad)))} pkt zaufania zarządu/sezon z odpowiedzi (${f1(srednia(rozm.map((z) => z.d.konferencje)))} odpowiedzi).`);
  const ag = ok.filter((w) => w.sc.styl === "agresywny");
  if (ag.length) out.push(`Agresywny: przyjęte oferty pracy z wyższych lig ${f2(srednia(ag.flatMap((w) => w.sezony.map((z) => z.d.ofertyPracyPrzyjete))))}/sez.`);
  return out.join("\n");
}

/** Referencje realne (szacunki autora balansera — źródła w README) i status metryk. */
export const REFERENCJE: { m: string; od: number; do: number; zrodlo: string }[] = [
  { m: "B→IV liga w 5", od: 0.03, do: 0.25, zrodlo: "3 awanse w 5 sezonów — rzadkie (bogaty sponsor/gmina), typowo 0–1 awans" },
  { m: "B→IV liga w 10", od: 0.08, do: 0.4, zrodlo: "kluby z ambicjami robią to w dekadę (90minut.pl, regionalne historie klubów)" },
  { m: "B→centralne w 10", od: 0, do: 0.05, zrodlo: "5 awansów w 10 sezonów — pojedyncze przypadki w Polsce (inwestor)" },
  { m: "B→Ekstraklasa w 10", od: 0, do: 0.005, zrodlo: "praktycznie się nie zdarza (Nieciecza: ok. 16 lat z niższych klas)" },
  { m: "B→Ekstraklasa w 20", od: 0, do: 0.03, zrodlo: "wyjątki (Nieciecza, Wieczysta — z dużym kapitałem)" },
  { m: "awans / sezon", od: 0.1, do: 0.3, zrodlo: "w lidze 14–16 drużyn awansuje 1–2 (+ baraże); bot gra przeciętnymi i silnymi klubami" },
  { m: "spadek / sezon", od: 0.03, do: 0.2, zrodlo: "2–4 spadki na ligę; trudne kluby częściej" },
  { m: "kariery ze zwolnieniem", od: 0.15, do: 0.6, zrodlo: "rotacja trenerów w Polsce wysoka (Ekstraklasa ~50% klubów zmienia trenera w sezonie)" },
  { m: "sezony z bankructwem", od: 0, do: 0.05, zrodlo: "kary punktowe za długi — pojedyncze kluby na szczebel" },
  { m: "klub amatorski z kasą > 500 tys. zł", od: 0, do: 0.02, zrodlo: "klub okręgówki/A/B ma budżet kilkanaście–kilkadziesiąt tys. zł/rok" },
  { m: "kasa koniec / budżet szczebla (p90)", od: 0, do: 3, zrodlo: "rezerwy kilku rocznych budżetów to rzadkość w polskiej piłce" },
  { m: "przewaga bota (miejsca, norm.)", od: -0.05, do: 0.12, zrodlo: "zarządzanie ma dawać przewagę, ale nie miażdżącą (≤ ~2 miejsca)" },
];
export function statusy(m: Metryki): string {
  return tabela(["metryka", "gra", "referencja", "status", "źródło / uzasadnienie"], REFERENCJE.filter((r) => r.m in m).map((r) => {
    const v = m[r.m]; const proc = r.m.includes("kasa koniec") ? false : !r.m.includes("przewaga");
    const fmt = (x: number) => (proc ? `${Math.round(x * 1000) / 10}%` : f2(x));
    return [r.m, Number.isFinite(v) ? fmt(v) : "—", `${fmt(r.od)}–${fmt(r.do)}`, !Number.isFinite(v) ? "—" : v < r.od ? "ZA_MAŁO" : v > r.do ? "ZA_DUŻO" : "OK", r.zrodlo];
  }));
}
export function porownanie(przed: Metryki, po: Metryki): string {
  const klucze = [...new Set([...Object.keys(przed), ...Object.keys(po)])];
  return tabela(["metryka", "przed", "po", "zmiana"], klucze.map((k) => [k, f2(przed[k]), f2(po[k]), f2(po[k] - przed[k])]));
}
