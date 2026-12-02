// Laboratorium silnika — przebiegi symulacji na PRAWDZIWYM silniku gry (src/engine/*) i zbieranie statystyk.
//
// Trzy warstwy:
//  1. SEZONY  — pełne sezony kalendarza dziennego (dalejDzien → zagrajKolejke → nowySezon), jak w grze: wszystkie ligi
//               ścieżki, puchar, transfery AI, urazy w dniach, rozwój i starzenie. Z tego: wyniki, tabele, urazy,
//               transfery, OVR lig, krzywe rozwoju, niespodzianki pucharowe (drabinka pucharu ścieżki).
//  2. MECZE   — tysiące meczów ligowych danego szczebla przez zagrajMecz(…, zZdarzeniami = true) (ten sam model, co mecze
//               tła; w trybie ze zdarzeniami widać kartki, karne, urazy).
//  3. NA ŻYWO — mecze minuta po minucie (rozpocznijMeczNaZywo + dograjDoKonca) — model meczu oglądanego przez gracza.
//  + PUCHAR   — pary klubów różnych szczebli rozstrzygane jak mecze pucharowe AI (rozstrzygnij, dogrywka + karne).
import { nowaGra, tabelaLigi, PAUZA, silaKlubu } from "../../src/engine/swiat";
import { rozpocznijKariere, nowySezon, formacjaAI, strefyTabeli } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { ustawAutoBadania } from "../../src/engine/extranet";
import { autoSklad, zagrajMecz } from "../../src/engine/mecz";
import { rozpocznijMeczNaZywo, dograjDoKonca } from "../../src/engine/meczNaZywo";
import { rozstrzygnij } from "../../src/engine/rozstrzygniecie";
import { wpisyTransferow } from "../../src/engine/rejestrTransferow";
import { frekwencja } from "../../src/engine/derby";
import type { Nastawienie, StanGry, Wynik } from "../../src/engine/types";

/** Licznik wyników meczów (wspólny dla wszystkich warstw). */
export class StatMeczow {
  mecze = 0; gole = 0; dom = 0; remis = 0; gosc = 0; zero = 0; piecPlus = 0;
  zolte = 0; czerwone = 0; karne = 0; goleKarne = 0; urazy = 0; dniUrazow = 0; meczeZeZdarz = 0; meczeKarne = 0;
  wyniki = new Map<string, number>();
  /** Minuty goli w przedziałach 1–15, 16–30, 31–45+, 46–60, 61–75, 76–90+. */
  minuty = [0, 0, 0, 0, 0, 0];
  /** Prowadzący do przerwy: [wygrał, zremisował, przegrał]. */
  prowadzacyPrzerwa = [0, 0, 0];
  /** Żółte kartki w pojedynczych meczach (rozrzut = surowość sędziów i temperatura meczów). */
  zolteMecz: number[] = [];
  /** Gole w meczu z podziałem: [minuta, czy gospodarz]; wywoływać raz na mecz (po dodajWynik). */
  dodajGole(gole: { min: number; dom: boolean; polowa?: 1 | 2 }[], gd: number, gg: number) {
    let d1 = 0, g1 = 0;
    for (const g of gole) {
      const pierwsza = g.polowa ? g.polowa === 1 : g.min <= 45;
      const b = pierwsza ? Math.min(2, Math.floor((Math.max(1, g.min) - 1) / 15)) : g.min > 90 ? 5 : Math.max(3, Math.min(5, Math.floor((g.min - 1) / 15)));
      this.minuty[b]++;
      if (pierwsza) { if (g.dom) d1++; else g1++; }
    }
    if (d1 !== g1) { const r = d1 > g1 ? gd - gg : gg - gd; this.prowadzacyPrzerwa[r > 0 ? 0 : r === 0 ? 1 : 2]++; }
  }
  dodajWynik(gd: number, gg: number) {
    this.mecze++; this.gole += gd + gg;
    if (gd > gg) this.dom++; else if (gd < gg) this.gosc++; else this.remis++;
    if (gd + gg === 0) this.zero++;
    if (gd + gg >= 5) this.piecPlus++;
    const k = `${gd}:${gg}`; this.wyniki.set(k, (this.wyniki.get(k) ?? 0) + 1);
  }
  najczestsze(n = 6): { wynik: string; pct: number }[] {
    return [...this.wyniki.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([wynik, c]) => ({ wynik, pct: Math.round(1000 * c / Math.max(1, this.mecze)) / 10 }));
  }
}

const nastAI = (s: StanGry, a: string, b: string): Nastawienie => {
  const d = s.kluby[a].renoma - s.kluby[b].renoma;
  return d > 0.25 ? "ofensywne" : d < -0.25 ? "obronne" : "zrownowazone";
};
const druz = (s: StanGry, id: string, rywal: string) => ({ klubId: id, sklad: autoSklad(s, id, formacjaAI(id)), formacja: formacjaAI(id), nastawienie: nastAI(s, id, rywal) });

/** Odnowa między kolejkami w warstwie MECZE (bez kalendarza): tydzień przerwy — kondycja wraca, urazy i kary schodzą. */
function odnowa(s: StanGry, kluby: string[]) {
  for (const k of kluby) for (const id of s.kluby[k]?.zawodnicy ?? []) {
    const z = s.zawodnicy[id]; if (!z) continue;
    z.kondycja = 100; z.kontuzja = 0; z.uraz = undefined; z.zawieszenie = Math.max(0, z.zawieszenie - 1);
  }
}

// ——————————————————————————————— WARSTWA 2: MECZE ———————————————————————————————
export function warstwaMeczow(poziom: number, minMeczow: number): StatMeczow {
  const st = new StatMeczow();
  while (st.mecze < minMeczow) {
    const s = nowaGra("Laboratorium");
    const liga = s.ligi[poziom - 1]; if (!liga) break;
    for (const kolejka of liga.terminarz) {
      for (const [d, g] of kolejka) {
        if (d === PAUZA || g === PAUZA || !s.kluby[d] || !s.kluby[g]) continue;
        const w = zagrajMecz(s, druz(s, d, g), druz(s, g, d), true, { domAtut: 1.05 + 0.6 * 0.12 }); // atut boiska jak przy ~60% zapełnienia (derby.ts)
        st.dodajWynik(w.gd, w.gg);
        zliczZdarzenia(st, w);
      }
      odnowa(s, liga.kluby);
      if (st.mecze >= minMeczow) break;
    }
  }
  return st;
}
function zliczZdarzenia(st: StatMeczow, w: Wynik) {
  st.meczeZeZdarz++;
  st.dodajGole((w.zdarzenia ?? []).filter((e) => e.typ === "gol" || e.typ === "samoboj").map((e) => ({ min: e.min, dom: e.klubId === w.dom })), w.gd, w.gg);
  st.zolteMecz.push((w.zdarzenia ?? []).filter((e) => e.typ === "zolta").length);
  for (const e of w.zdarzenia ?? []) {
    if (e.typ === "zolta") st.zolte++;
    else if (e.typ === "czerwona") st.czerwone++;
    else if (e.typ === "karny") { st.goleKarne++; }
    else if (e.typ === "kontuzja") { st.urazy++; const m = /ok\. (\d+) dni/.exec(e.opis ?? ""); if (m) st.dniUrazow += Number(m[1]); }
  }
}

// ——————————————————————————————— WARSTWA 3: NA ŻYWO ———————————————————————————————
export function warstwaNaZywo(poziom: number, ile: number): StatMeczow {
  const st = new StatMeczow();
  // Zasady zmian (limit, ławka) silnik na żywo bierze z ligi gracza — „gracz” to pierwszy klub tego szczebla,
  // którego mecze pomijamy (grają wyłącznie drużyny AI).
  const swiat = () => { const s0 = nowaGra("Laboratorium"); const l0 = s0.ligi[poziom - 1]; if (l0) s0.mojKlub = l0.kluby[0]; return { s0, l0 }; };
  let { s0: s, l0: liga } = swiat(); if (!liga) return st;
  let n = 0, kol = 0;
  while (n < ile) {
    if (kol > 0 && kol % liga.terminarz.length === 0) ({ s0: s, l0: liga } = swiat());
    const pary = liga.terminarz[kol++ % liga.terminarz.length].filter(([d, g]) => d !== PAUZA && g !== PAUZA && d !== s.mojKlub && g !== s.mojKlub);
    for (const [d, g] of pary) {
      if (n >= ile) break;
      const m = rozpocznijMeczNaZywo(s, d, g);
      dograjDoKonca(s, m);
      st.dodajWynik(m.gd, m.gg); st.meczeZeZdarz++; st.meczeKarne++;
      const zm = m.kartki.filter((k) => k.typ === "zolta").length; st.zolte += zm; st.zolteMecz.push(zm);
      st.dodajGole(m.gole.map((x) => ({ min: x.min, dom: x.klubId === m.dom.klubId })), m.gd, m.gg);
      st.czerwone += m.kartki.filter((k) => k.typ === "czerwona").length;
      st.karne += m.komentarz.filter((c) => c.typ === "karny" && c.tekst.includes("RZUT KARNY")).length;
      st.goleKarne += m.gole.filter((x) => x.typ === "karny").length;
      st.urazy += m.urazy.length; st.dniUrazow += m.urazy.reduce((a, u) => a + (u.dni ?? u.tyg * 7), 0);
      n++;
    }
    odnowa(s, liga.kluby);
  }
  return st;
}

// ——————————————————————————————— PUCHAR (mecze AI) ———————————————————————————————
export interface StatPucharu { roznica: number; mecze: number; niespodzianki: number }
/** Pary „niższa liga u siebie vs wyższa” rozstrzygane jak AI w pucharze (puchar.ts: siła = śr. XI + renoma × 6, dogrywka). */
export function warstwaPucharu(ileNaRoznice: number): StatPucharu[] {
  const s = nowaGra("Laboratorium");
  const sila = (id: string) => silaKlubu(s, id) + (s.kluby[id]?.renoma ?? 0.3) * 6;
  const wynik: StatPucharu[] = [];
  for (let roz = 1; roz <= 5; roz++) {
    const st: StatPucharu = { roznica: roz, mecze: 0, niespodzianki: 0 };
    for (let i = 0; i < ileNaRoznice; i++) {
      const pw = 1 + Math.floor(Math.random() * (s.ligi.length - roz)); // poziom wyższej drużyny
      const lw = s.ligi[pw - 1], ln = s.ligi[pw - 1 + roz]; if (!lw || !ln) continue;
      const a = ln.kluby[Math.floor(Math.random() * ln.kluby.length)], b = lw.kluby[Math.floor(Math.random() * lw.kluby.length)];
      const r = rozstrzygnij(sila(a), sila(b), { dogrywka: true });
      st.mecze++; if (r.zwyciezca === "dom") st.niespodzianki++;
    }
    wynik.push(st);
  }
  return wynik;
}

// ——————————————————————————————— WARSTWA 1: SEZONY ———————————————————————————————
export interface StatPoziomuSezon {
  mecze: StatMeczow;
  mistrz: number[]; spadek: number[]; ostatni: number[];
  urazy: number; dniUrazow: number; dniNiedost: number; dniKadry: number; klubSezony: number;
  przyjscia: number; ovrStart: number[]; ovrKoniec: number[];
  widzowie: number[]; pensjeMies: number[]; kwoty: number[]; serie: number[];
  rozwojSuma: number; rozwojN: number; kadraStart: number[]; kadraKoniec: number[];
  /** Rozbicie zmiany średniego OVR kadr szczebla (wszyscy zawodnicy): skąd przyszli, kto odszedł. */
  bilans: Record<"start" | "koniec" | "zostali" | "zGory" | "zGoryKlub" | "zDolu" | "nowi" | "odeszli", { n: number; suma: number }> & { zostaliDelta: number };
}
export interface WynikSezonow {
  poziomy: Record<number, StatPoziomuSezon>;
  rozwoj: Map<number, { suma: number; n: number }>; // wiek → suma zmian OVR
  rozwojBR: Map<number, { suma: number; n: number }>; // to samo — tylko bramkarze
  puchar: StatPucharu[];
  sezony: number; czasMs: number;
}

const nowyPoziom = (): StatPoziomuSezon => ({ mecze: new StatMeczow(), mistrz: [], spadek: [], ostatni: [], urazy: 0, dniUrazow: 0, dniNiedost: 0, dniKadry: 0, klubSezony: 0, przyjscia: 0, ovrStart: [], ovrKoniec: [], widzowie: [], pensjeMies: [], kwoty: [], serie: [], rozwojSuma: 0, rozwojN: 0, kadraStart: [], kadraKoniec: [],
  bilans: { start: { n: 0, suma: 0 }, koniec: { n: 0, suma: 0 }, zostali: { n: 0, suma: 0 }, zGory: { n: 0, suma: 0 }, zGoryKlub: { n: 0, suma: 0 }, zDolu: { n: 0, suma: 0 }, nowi: { n: 0, suma: 0 }, odeszli: { n: 0, suma: 0 }, zostaliDelta: 0 } });
const mediana = (t: number[]) => { if (!t.length) return NaN; const a = [...t].sort((x, y) => x - y); return a[Math.floor(a.length / 2)]; };
export { mediana };

/** Średni OVR „szesnastki” (16 najlepszych) klubów ligi. */
function ovrLigi(s: StanGry, poziom: number): number {
  const l = s.ligi[poziom - 1]; if (!l) return 0;
  const sr = l.kluby.map((k) => { const u = (s.kluby[k]?.zawodnicy ?? []).map((id) => s.zawodnicy[id]?.umiej ?? 0).sort((a, b) => b - a).slice(0, 16); return u.reduce((a, b) => a + b, 0) / Math.max(1, u.length); });
  return sr.reduce((a, b) => a + b, 0) / Math.max(1, sr.length);
}

const sredniaKadra = (s: StanGry, poziom: number) => { const l = s.ligi[poziom - 1]; return l ? l.kluby.reduce((a, k) => a + (s.kluby[k]?.zawodnicy.length ?? 0), 0) / Math.max(1, l.kluby.length) : 0; };

export function warstwaSezonow(ileSezonow: number, log: (t: string) => void = () => {}): WynikSezonow {
  const t0 = Date.now();
  const s = nowaGra("Laboratorium");
  // Gracz-bot w Ekstraklasie: kalendarz gry biegnie wg kolejek ligi gracza, a Ekstraklasa ma ich najwięcej (34) —
  // dzięki temu wszystkie ligi rozgrywają pełny sezon w kalendarzu dziennym (a nie „dogrywkę” w nowySezon).
  const l1 = s.ligi[0]; rozpocznijKariere(s, l1.kluby[l1.kluby.length - 1]);
  const poziomy: Record<number, StatPoziomuSezon> = {};
  for (const l of s.ligi) poziomy[l.poziom] = nowyPoziom();
  const rozwoj = new Map<number, { suma: number; n: number }>();
  const rozwojBR = new Map<number, { suma: number; n: number }>();
  const pucharAcc = new Map<number, StatPucharu>();
  const ovr0: Record<number, number> = {};
  for (const l of s.ligi) ovr0[l.poziom] = ovrLigi(s, l.poziom);
  let sezony = 0;
  for (let sz = 0; sz < ileSezonow; sz++) {
    const migawka = new Map<string, { wiek: number; umiej: number; br: boolean; poziom: number; klub: string }>();
    for (const z of Object.values(s.zawodnicy)) if (z.klubId && s.kluby[z.klubId]) migawka.set(z.id, { wiek: z.wiek, umiej: z.umiej, br: z.poz === "BR", poziom: s.kluby[z.klubId].poziom, klub: z.klubId });
    for (const l of s.ligi) poziomy[l.poziom].kadraStart.push(sredniaKadra(s, l.poziom));
    const nTrans0 = wpisyTransferow(s).length;
    for (const l of s.ligi) poziomy[l.poziom].ovrStart.push(ovrLigi(s, l.poziom));
    const poprzUraz = new Map<string, number>(); // id → dzień początku ostatnio zliczonego urazu (albo -1)
    let dni = 0;
    while (!s.koniecSezonu && dni++ < 800) {
      s.zarzad = Math.max(s.zarzad, 70); s.zwolniony = false; // gracz-bot nie może zostać zwolniony (tło ma grać dalej)
      ustawAutoBadania(s, true);
      dalejDzien(s);
      // urazy: nowy uraz = pojawienie się z.kontuzja > 0 (lub nowy obiekt urazu); dni niedostępności = dzienne zliczenie
      for (const l of s.ligi) {
        const P = poziomy[l.poziom];
        for (const kid of l.kluby) for (const id of s.kluby[kid]?.zawodnicy ?? []) {
          const z = s.zawodnicy[id]; if (!z) continue;
          P.dniKadry++;
          if (z.kontuzja > 0 && z.kontuzja < 90) {
            P.dniNiedost++;
            const od = z.uraz?.od ?? -2;
            if (poprzUraz.get(id) !== od || (!z.uraz && !poprzUraz.has(id))) {
              poprzUraz.set(id, od); P.urazy++;
              P.dniUrazow += z.uraz ? z.uraz.do - z.uraz.od : z.kontuzja * 7;
            }
          } else poprzUraz.delete(id);
        }
      }
    }
    // wyniki i tabele
    for (const l of s.ligi) {
      const P = poziomy[l.poziom];
      for (const k of l.wyniki) for (const w of k ?? []) if (!w.anulowany) P.mecze.dodajWynik(w.gd, w.gg);
      const t = tabelaLigi(s, l).filter((r) => r.m > 0).sort((a, b) => (3 * b.w + b.r) - (3 * a.w + a.r));
      if (t.length >= 4) {
        const ppm = (r: { w: number; r: number; m: number }) => (3 * r.w + r.r) / Math.max(1, r.m); // punkty sportowe (bez kar PZPN za długi)
        P.mistrz.push(ppm(t[0])); P.ostatni.push(ppm(t[t.length - 1]));
        const sp = strefyTabeli(s, l.poziom, t.length).spadek;
        if (sp > 0) P.spadek.push(ppm(t[t.length - sp]));
      }
      P.klubSezony += l.kluby.length;
      // najdłuższa seria zwycięstw w lidze (kolejność kolejek)
      const seria = new Map<string, number>(); let maks = 0;
      for (const k of l.wyniki) for (const w of k ?? []) {
        if (w.anulowany) continue;
        const [zw, pr] = w.gd > w.gg ? [w.dom, w.gosc] : w.gg > w.gd ? [w.gosc, w.dom] : [null, null];
        if (zw && pr) { const n = (seria.get(zw) ?? 0) + 1; seria.set(zw, n); seria.set(pr, 0); maks = Math.max(maks, n); }
        else { seria.set(w.dom, 0); seria.set(w.gosc, 0); }
      }
      P.serie.push(maks);
      // frekwencja (baza z derby.ts, jak w grze przed modyfikatorami klubu gracza; ≤ pojemność) — wszystkie pary ostatniej rundy
      const pary = l.terminarz.slice(-Math.ceil(l.terminarz.length / 2)).flat().filter(([d, g]) => d !== PAUZA && g !== PAUZA && s.kluby[d] && s.kluby[g]);
      for (const [d, g] of pary) P.widzowie.push(Math.min(s.kluby[d].pojemnosc || 1e9, frekwencja(s, d, g)));
      // pensje miesięczne: pensja za kolejkę × kolejki ligi / 12 — 16 najlepszych zawodników każdego klubu
      for (const kid of l.kluby) {
        const zs = (s.kluby[kid]?.zawodnicy ?? []).map((id) => s.zawodnicy[id]).filter(Boolean).sort((a, b) => b.umiej - a.umiej).slice(0, 16);
        for (const z of zs) P.pensjeMies.push(z.pensja * l.terminarz.length / 12);
      }
    }
    // puchar ścieżki: zwycięzca pary = klub, który pojawia się w kolejnej rundzie tej samej fazy (lub zdobywca)
    const h = s.puchar?.historia ?? [];
    for (let r = 0; r < h.length; r++) {
      const nast = h.slice(r + 1).find((x) => x.faza === h[r].faza);
      const dalej = new Set(nast ? nast.pary.flatMap((p) => [p.dom, p.gosc]) : [s.puchar?.zdobywcaRegion, s.puchar?.zdobywcaGlowny].filter(Boolean) as string[]);
      for (const p of h[r].pary) {
        const pd = s.kluby[p.dom]?.poziom, pg = s.kluby[p.gosc]?.poziom; if (!pd || !pg || pd === pg) continue;
        const nizszy = pd > pg ? p.dom : p.gosc, wyzszy = pd > pg ? p.gosc : p.dom;
        if (!dalej.has(nizszy) && !dalej.has(wyzszy)) continue;
        const roz = Math.abs(pd - pg); const acc = pucharAcc.get(roz) ?? { roznica: roz, mecze: 0, niespodzianki: 0 };
        acc.mecze++; if (dalej.has(nizszy)) acc.niespodzianki++; pucharAcc.set(roz, acc);
      }
    }
    // transfery: przyrost rejestru w tym sezonie (wraz z oknem po sezonie) — przyjścia do klubów wg szczebla
    const sezonWpisy = () => wpisyTransferow(s).slice(nTrans0);
    const poNazwie = new Map(Object.values(s.kluby).map((k) => [k.nazwa, k.poziom]));
    nowySezon(s);
    for (const w of sezonWpisy()) {
      if (!w.do) continue; const p = poNazwie.get(w.do); if (!p || !poziomy[p]) continue;
      poziomy[p].przyjscia++;
      if ((w.t === "kupno" || w.t === "klauzula") && w.k) poziomy[p].kwoty.push(w.k);
    }
    for (const l of s.ligi) { poziomy[l.poziom].ovrKoniec.push(ovrLigi(s, l.poziom)); poziomy[l.poziom].kadraKoniec.push(sredniaKadra(s, l.poziom)); }
    // rozwój: zmiana OVR zawodnika w ciągu roku wg wieku na początku sezonu
    for (const [id, m] of migawka) {
      const z = s.zawodnicy[id]; if (!z) continue;
      const mapa = m.br ? rozwojBR : rozwoj;
      const a = mapa.get(m.wiek) ?? { suma: 0, n: 0 }; a.suma += z.umiej - m.umiej; a.n++; mapa.set(m.wiek, a);
      const P = poziomy[m.poziom]; if (P) { P.rozwojSuma += z.umiej - m.umiej; P.rozwojN++; }
    }
    // bilans przepływów zawodników między szczeblami (diagnoza dryfu OVR)
    { const dodaj = (b: { n: number; suma: number }, u: number) => { b.n++; b.suma += u; };
      const teraz = new Map<string, number>();
      for (const l of s.ligi) for (const kid of l.kluby) for (const id of s.kluby[kid]?.zawodnicy ?? []) if (s.zawodnicy[id]) teraz.set(id, l.poziom);
      for (const [id, m] of migawka) { const P = poziomy[m.poziom]; if (!P) continue; dodaj(P.bilans.start, m.umiej); if (teraz.get(id) !== m.poziom) dodaj(P.bilans.odeszli, m.umiej); }
      for (const [id, pz] of teraz) {
        const P = poziomy[pz]; if (!P) continue; const z = s.zawodnicy[id]; const m = migawka.get(id);
        dodaj(P.bilans.koniec, z.umiej);
        if (!m) dodaj(P.bilans.nowi, z.umiej);
        else if (m.poziom === pz) { dodaj(P.bilans.zostali, z.umiej); P.bilans.zostaliDelta += z.umiej - m.umiej; }
        else if (m.poziom < pz) { dodaj(P.bilans.zGory, z.umiej); if (z.klubId === m.klub) dodaj(P.bilans.zGoryKlub, z.umiej); } else dodaj(P.bilans.zDolu, z.umiej);
      } }
    sezony++;
    log(`  sezon ${sezony}/${ileSezonow} (${s.sezon - 1}) — ${dni} dni, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  }
  for (const l of s.ligi) if (!poziomy[l.poziom].ovrStart.length) poziomy[l.poziom].ovrStart.push(ovr0[l.poziom]);
  return { poziomy, rozwoj, rozwojBR, puchar: [...pucharAcc.values()].sort((a, b) => a.roznica - b.roznica), sezony, czasMs: Date.now() - t0 };
}
