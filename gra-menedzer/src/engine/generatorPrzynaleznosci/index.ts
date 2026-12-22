// Generator przynależności terytorialnej klubów (README.md obok).
// Każdy klub ma STAŁE: województwo (ZPN), okręg/podokręg (OZPN/PPN/podokręg), powiat i gminę (TERYT) — dane 2026/27
// w src/data/przynaleznosc/ (16 ZPN, leniwie). Na tej podstawie silnik wyznacza „linię” klubu: dla każdego szczebla dokładnie
// jedną ligę/grupę, do której klub trafia po spadku lub awansie — zawsze w swoim ZPN, swoim podokręgu i swojej grupie
// terytorialnej (np. klub z Krakowa spada do klasy B podokręgu Kraków, nigdy Nowego Sącza czy Tarnowa).
// Moduł nie importuje engine/regiony.ts (to regiony.ts deleguje tu decyzje) — bez cykli importów.
import { SCIEZKI } from "../../data/sciezki";
import { danePrzynaleznosci, WOJ_PRZYNALEZNOSCI, podzialWoj, jednostkaZpn, jednostkiZNazwy, rodzajLigi } from "../../data/przynaleznosc";
import type { RodzajLigi } from "../../data/przynaleznosc";
import { wspolrzedneMiasta } from "../../data/miasta";
import type { Klub, StanGry } from "../types";

/** Zapis przynależności w klubie (stan gry) — ustalany raz, potem stały. */
export interface PrzynaleznoscZapis {
  woj: string;          // województwo ZPN, w którym klub gra (może różnić się od położenia gminy — wyjątki przygraniczne)
  jednostka: string;    // id jednostki, np. „MZPN/Wieliczka”, „SLA/Rybnik”, „OPO/Opole” (ZPN bez podokręgów)
  terc?: string;        // gmina (TERYT TERC, 7 cyfr) — powiat to 4 pierwsze cyfry
  liga?: string;        // liga klubu w danych 2026/27 (kotwica linii) — brak dla klubów spoza danych
}
export interface Przynaleznosc extends PrzynaleznoscZapis {
  zpn: string;          // skrót ZPN (MZPN, Śl. ZPN, …)
  podokreg: string;     // nazwa jednostki („PPN Wieliczka”); w ZPN bez podokręgów — nazwa ZPN
  okreg?: string;       // jednostka nadrzędna (OZPN w Małopolsce)
  gmina?: string;
  powiat?: string;
  zrodlo: "dane 2026/27" | "pierwszy zespół" | "miejscowość" | "najbliższy klub" | "liga" | "zapis";
  uwagi?: string;
}
export interface DocelowaLiga {
  poziom: number;       // 1 = Ekstraklasa … (jak indeks s.ligi + 1)
  nazwa: string;
  wGrze: boolean;       // false — grupa wirtualna (podokręg nie ma tej klasy w danych gry); klub gra wtedy poza symulacją
  jednostka: string;    // jednostka klubu (stała)
  powod: string;        // dlaczego ta grupa (kotwica / gmina / powiat / jednostka / odległość / jedyna)
}
type KlubWe = Pick<Klub, "nazwa" | "miasto"> & { woj?: string; przynaleznosc?: PrzynaleznoscZapis; rezerwaDla?: string };

// ——— drzewo lig (wszystkie ścieżki 16 województw, bez „Losowego regionu”) ———
interface Wezel {
  nazwa: string; poziom: number; woj?: string; rodzaj: RodzajLigi | null;
  dzieci: string[]; rodzice: string[]; kluby: string[];
  S: Set<string>;                 // jednostki obejmowane przez ligę (najdrobniejsze), z poddrzewem
  T: Set<string>;                 // jednostki wskazane nazwą grupy (puste — nazwa nic nie mówi, np. IV liga, „gr. 3”)
  ligiPod: Set<string>;           // ligi poddrzewa (z samą ligą)
  gm: Map<string, number>;        // `${terc}|${jedn}` → liczba klubów poddrzewa
  pw: Map<string, number>;        // `${powiat}|${jedn}` → …
  jn: Map<string, number>;        // jedn → …
  pkt: [number, number, string][]; // położenie klubów poddrzewa (lat, lon, jedn) — do najbliższej grupy
}
interface KlubDanych { nazwa: string; miasto: string; woj: string; terc: string; jedn: string; liga: string; poziom: number; skad: string; uwagi?: string }
let _w: Map<string, Wezel> | null = null;
let _k: Map<string, KlubDanych> | null = null;
let _miasto: Map<string, KlubDanych[]> | null = null; // `${woj}|${miasto}` → kluby

const pierwszaDruzyna = (n: string) => n.replace(/\s+(II|III|IV)(?=\s|$)/, "");
/** Najdrobniejsze jednostki (OZPN → jego PPN). */
function rozwin(ids: Iterable<string>): string[] {
  const out = new Set<string>();
  for (const id of ids) {
    const woj = WOJ_KOD.get(id.split("/")[0]);
    const p = woj ? podzialWoj(woj) : undefined;
    const pod = p?.jednostki.filter((j) => j.nad === id) ?? [];
    if (pod.length) pod.forEach((j) => out.add(j.id)); else out.add(id);
  }
  return [...out];
}
let WOJ_KOD = new Map<string, string>();

function klubyDanych(): Map<string, KlubDanych> {
  if (_k) return _k;
  WOJ_KOD = new Map(WOJ_PRZYNALEZNOSCI.map((w) => [podzialWoj(w)!.kod, w] as const));
  const m = new Map<string, KlubDanych>();
  const ligaKlubu = new Map<string, { liga: string; poziom: number; miasto: string }>();
  for (const sc of SCIEZKI) {
    if (sc.nazwa === "Losowy region") continue;
    sc.ligi.forEach((l, i) => { for (const k of l.kluby ?? []) if (!ligaKlubu.has(k.nazwa)) ligaKlubu.set(k.nazwa, { liga: l.nazwa, poziom: i + 1, miasto: k.miasto }); });
  }
  for (const woj of WOJ_PRZYNALEZNOSCI) {
    const d = danePrzynaleznosci(woj)!;
    for (const [nazwa, [terc, ji, skad, uwagi]] of Object.entries(d.k)) {
      const l = ligaKlubu.get(nazwa); if (!l) continue;
      m.set(nazwa, { nazwa, miasto: l.miasto, woj, terc, jedn: d.j[ji], liga: l.liga, poziom: l.poziom, skad, uwagi });
    }
  }
  const mm = new Map<string, KlubDanych[]>();
  for (const k of m.values()) { const kl = `${k.woj}|${k.miasto}`; const a = mm.get(kl) ?? []; a.push(k); mm.set(kl, a); }
  _k = m; _miasto = mm;
  return m;
}

function drzewo(): Map<string, Wezel> {
  if (_w) return _w;
  const kd = klubyDanych();
  const m = new Map<string, Wezel>();
  const sciezkiLigi = new Map<string, string[]>();
  for (const sc of SCIEZKI) {
    if (sc.nazwa === "Losowy region") continue;
    sc.ligi.forEach((l, i) => {
      let w = m.get(l.nazwa);
      if (!w) { w = { nazwa: l.nazwa, poziom: i + 1, rodzaj: i >= 4 ? rodzajLigi(l.nazwa) : null, dzieci: [], rodzice: [], kluby: [], S: new Set(), T: new Set(), ligiPod: new Set(), gm: new Map(), pw: new Map(), jn: new Map(), pkt: [] }; m.set(l.nazwa, w); }
      w.poziom = Math.min(w.poziom, i + 1);
      const dz = sc.ligi[i + 1]?.nazwa; if (dz && !w.dzieci.includes(dz)) w.dzieci.push(dz);
      const ro = sc.ligi[i - 1]?.nazwa; if (ro && !w.rodzice.includes(ro)) w.rodzice.push(ro);
      for (const k of l.kluby ?? []) if (!w.kluby.includes(k.nazwa) && kd.get(k.nazwa)?.liga === l.nazwa) w.kluby.push(k.nazwa);
      const a = sciezkiLigi.get(l.nazwa) ?? []; if (!a.includes(sc.nazwa)) a.push(sc.nazwa); sciezkiLigi.set(l.nazwa, a);
    });
  }
  for (const w of m.values()) { w.dzieci.sort(); w.rodzice.sort(); }
  // województwo ligi (IV liga i niżej): większość jej klubów
  for (const w of m.values()) {
    if (w.poziom < 5) continue;
    const c = new Map<string, number>(); for (const n of w.kluby) { const x = kd.get(n)!.woj; c.set(x, (c.get(x) ?? 0) + 1); }
    w.woj = [...c].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0];
  }
  // poddrzewo: kluby, jednostki, statystyki terytorialne (od dołu)
  const klubyPod = new Map<string, Set<string>>();
  const zbierz = (n: string, stos: Set<string>): Set<string> => {
    const got = klubyPod.get(n); if (got) return got;
    const w = m.get(n)!; const out = new Set<string>(w.kluby); w.ligiPod.add(n);
    if (stos.has(n)) return out; stos.add(n);
    for (const d of w.dzieci) { for (const x of zbierz(d, stos)) out.add(x); for (const x of m.get(d)!.ligiPod) w.ligiPod.add(x); for (const x of m.get(d)!.S) w.S.add(x); }
    stos.delete(n);
    for (const nz of w.kluby) w.S.add(kd.get(nz)!.jedn);
    if (w.woj && w.poziom >= 5) for (const j of rozwin(jednostkiZNazwy(w.woj, n, sciezkiLigi.get(n) ?? []))) { w.S.add(j); w.T.add(j); }
    if (w.poziom >= 4) for (const nz of out) {
      const k = kd.get(nz)!; const inc = (mp: Map<string, number>, kl: string) => mp.set(kl, (mp.get(kl) ?? 0) + 1);
      inc(w.gm, `${k.terc}|${k.jedn}`); inc(w.pw, `${k.terc.slice(0, 4)}|${k.jedn}`); inc(w.jn, k.jedn);
      const p = wspolrzedneMiasta(k.miasto, k.woj); if (p) w.pkt.push([p[0], p[1], k.jedn]);
    }
    klubyPod.set(n, out);
    return out;
  };
  for (const w of m.values()) if (w.poziom === 1) zbierz(w.nazwa, new Set());
  for (const w of m.values()) if (!klubyPod.has(w.nazwa)) zbierz(w.nazwa, new Set());
  _w = m;
  return m;
}

/** Poziom ligi z danych (1 = Ekstraklasa) — undefined dla lig spoza danych (np. losowy region). */
export function poziomLigi(nazwa: string): number | undefined { return drzewo().get(nazwa)?.poziom; }
/** Jednostki obejmowane przez ligę (z poddrzewem). */
export function jednostkiLigi(nazwa: string): string[] { return [...(drzewo().get(nazwa)?.S ?? [])]; }
/** Województwo ligi (IV liga i niżej). */
export function wojLigiDanych(nazwa: string): string | undefined { return drzewo().get(nazwa)?.woj; }
/** Klub z danych 2026/27 (po nazwie). */
export function klubZDanych(nazwa: string): KlubDanych | undefined { return klubyDanych().get(nazwa); }
/** Wszystkie kluby danych (analiza). */
export function wszystkieKlubyDanych(): KlubDanych[] { return [...klubyDanych().values()]; }

const najczestszy = <T,>(xs: T[], klucz: (x: T) => string): string | undefined => {
  const c = new Map<string, number>(); for (const x of xs) c.set(klucz(x), (c.get(klucz(x)) ?? 0) + 1);
  return [...c].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0];
};
const km = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], (a[1] - b[1]) * 0.64) * 111;

/** Ustalenie przynależności klubu spoza danych (nowe kluby, klub gracza, rezerwy) — z miejscowości / najbliższego klubu,
 *  z podpowiedzią ligi, w której klub zaczyna (jednostka musi należeć do tej ligi). */
function wyprowadz(k: KlubWe, ligaPodp?: string): PrzynaleznoscZapis | null {
  const kd = klubyDanych(); drzewo();
  // rezerwy — jak pierwszy zespół (PZPN IX/140: ten sam klub, ten sam podokręg)
  const p1 = pierwszaDruzyna(k.nazwa);
  if (p1 !== k.nazwa) { const d = kd.get(p1); if (d) return { woj: d.woj, jednostka: d.jedn, terc: d.terc }; }
  const wez = ligaPodp ? _w!.get(ligaPodp) : undefined;
  const dozw = wez && wez.poziom >= 5 ? wez.S : undefined;
  const woj = k.woj ?? wez?.woj ?? najczestszy(WOJ_PRZYNALEZNOSCI.flatMap((w) => _miasto!.get(`${w}|${k.miasto}`) ?? []), (x) => x.woj);
  if (!woj || !podzialWoj(woj)) return null;
  const tuSame = _miasto!.get(`${woj}|${k.miasto}`) ?? [];
  const pasuje = (x: KlubDanych) => !dozw || dozw.has(x.jedn);
  let kand = tuSame.filter(pasuje);
  if (!kand.length) {
    const p = wspolrzedneMiasta(k.miasto, woj);
    if (p) {
      let best: KlubDanych | undefined, bd = Infinity;
      for (const x of kd.values()) { if (x.woj !== woj || !pasuje(x)) continue; const q = wspolrzedneMiasta(x.miasto, x.woj); if (!q) continue; const d = km(p, q); if (d < bd) { bd = d; best = x; } }
      if (best) kand = [best];
    }
  }
  if (!kand.length && wez) kand = wez.kluby.map((n) => kd.get(n)!).filter(pasuje);
  if (!kand.length) { const p = podzialWoj(woj)!; return { woj, jednostka: p.jednostki[0].id }; }
  const jedn = najczestszy(kand, (x) => x.jedn)!;
  const terc = najczestszy(kand.filter((x) => x.jedn === jedn), (x) => x.terc);
  // liga startowa = kotwica linii (jak liga 2026/27 klubów z danych): nowy klub zostaje w grupie, do której się zgłosił
  const liga = wez && wez.poziom >= 5 && wez.woj === woj && wez.S.has(jedn) ? wez.nazwa : undefined;
  return { woj, jednostka: jedn, terc, ...(liga ? { liga } : {}) };
}

const _przyn = new Map<string, Przynaleznosc | null>();
/** Przynależność klubu (ZPN / podokręg / powiat / gmina). `ligaPodp` — liga, w której klub zaczyna (dla klubów spoza danych). */
export function przynaleznoscKlubu(k: KlubWe, ligaPodp?: string): Przynaleznosc | null {
  const kl = `${k.nazwa}|${k.miasto}|${k.przynaleznosc?.jednostka ?? ""}|${k.przynaleznosc?.terc ?? ""}|${k.przynaleznosc?.liga ?? ""}|${ligaPodp ?? ""}`; // 2.1.23: także liga z zapisu (kotwica linii) — dwa kluby o tej samej nazwie i miejscowości z różnych gier dzieliły wpis
  if (_przyn.has(kl)) return _przyn.get(kl)!;
  const kd = klubyDanych().get(k.nazwa);
  let z: PrzynaleznoscZapis | null; let zrodlo: Przynaleznosc["zrodlo"]; let uwagi: string | undefined;
  if (k.przynaleznosc) { z = k.przynaleznosc; zrodlo = "zapis"; }
  else if (kd) { z = { woj: kd.woj, jednostka: kd.jedn, terc: kd.terc, liga: kd.liga }; zrodlo = "dane 2026/27"; uwagi = kd.uwagi; }
  else { z = wyprowadz(k, ligaPodp); zrodlo = pierwszaDruzyna(k.nazwa) !== k.nazwa && klubyDanych().has(pierwszaDruzyna(k.nazwa)) ? "pierwszy zespół" : (_miasto!.get(`${z?.woj}|${k.miasto}`)?.length ? "miejscowość" : "najbliższy klub"); }
  if (!z) { _przyn.set(kl, null); return null; }
  const p = podzialWoj(z.woj); const j = jednostkaZpn(z.jednostka); const d = danePrzynaleznosci(z.woj);
  const nad = j?.nad ? jednostkaZpn(j.nad) : undefined;
  const wynik: Przynaleznosc = {
    ...z, zpn: p?.skrot ?? z.woj, podokreg: p?.bezPodokregow ? (p?.skrot ?? "") : (j?.nazwa ?? z.jednostka), okreg: nad?.nazwa,
    gmina: z.terc ? d?.g[z.terc] : undefined, powiat: z.terc ? d?.p[z.terc.slice(0, 4)] : undefined, zrodlo, uwagi,
  };
  _przyn.set(kl, wynik);
  return wynik;
}

/** Etykieta do UI: „MZPN / PPN Wieliczka / pow. wielicki / gm. Niepołomice”. */
export function opisPrzynaleznosci(k: KlubWe): string {
  const p = przynaleznoscKlubu(k); if (!p) return "";
  const pod = p.podokreg === p.zpn ? "bez podokręgów" : (p.okreg ? `${p.okreg} · ${p.podokreg}` : p.podokreg);
  const pow = p.powiat ? (/^[A-ZŁŚŻŹĆ]/.test(p.powiat) ? `m. ${p.powiat}` : `pow. ${p.powiat}`) : undefined;
  return [p.zpn, pod, pow, p.gmina ? `gm. ${p.gmina}` : undefined].filter(Boolean).join(" / ");
}

const ETYKIETA: Record<RodzajLigi, string> = { IV: "IV liga", V: "V liga", OKR: "Klasa okręgowa", A: "Klasa A", B: "Klasa B", C: "Klasa C" };

/** Wybór jednej grupy spośród dzieci ligi dla klubu (stała reguła ZPN: jednostka → gmina → powiat → najbliższa). */
function wybierzDziecko(w: Pick<Wezel, "dzieci">, p: PrzynaleznoscZapis, jedn: Set<string>, kotwica?: string, scisle = false): { n: string; powod: string } | null {
  const W = drzewo();
  const dz = w.dzieci.map((n) => W.get(n)!);
  if (kotwica) {
    const zK = dz.filter((x) => x.ligiPod.has(kotwica));
    const zKj = zK.filter((x) => [...jedn].some((j) => x.S.has(j)));
    const wyb = (zKj.length ? zKj : zK)[0];
    if (wyb) return { n: wyb.nazwa, powod: wyb.nazwa === kotwica ? "liga klubu 2026/27" : "nad ligą klubu 2026/27" };
  }
  // grupy jednostki klubu: najpierw wskazane nazwą (np. „Klasa B (Kraków II)”), potem bez jednostki w nazwie, ale obejmujące ją
  // składem/poddrzewem; grupa z nazwą INNEJ jednostki — tylko gdy innej drogi nie ma (realne przejścia między podokręgami z danych)
  const maJ = (x: Wezel) => [...jedn].some((j) => x.S.has(j));
  const zNazwa = dz.filter((x) => [...jedn].some((j) => x.T.has(j)));
  const bezNazwy = dz.filter((x) => !x.T.size && maJ(x));
  const ok = zNazwa.length ? zNazwa : bezNazwy.length ? bezNazwy : scisle ? [] : dz.filter(maJ);
  if (!ok.length) return null;
  if (ok.length === 1) return { n: ok[0].nazwa, powod: dz.length === 1 ? "jedyna grupa niżej" : "jedyna grupa jednostki" };
  const ile = (mp: Map<string, number>, pref: string | undefined) => { if (!pref) return 0; let c = 0; for (const j of jedn) c += mp.get(`${pref}|${j}`) ?? 0; return c; };
  const ileJ = (x: Wezel) => { let c = 0; for (const j of jedn) c += x.jn.get(j) ?? 0; return c; };
  const gm = ok.map((x) => ile(x.gm, p.terc)); const mg = Math.max(...gm);
  let kand = ok;
  if (mg > 0) { kand = ok.filter((_, i) => gm[i] === mg); if (kand.length === 1) return { n: kand[0].nazwa, powod: "gmina" }; }
  const pw = kand.map((x) => ile(x.pw, p.terc?.slice(0, 4))); const mp = Math.max(...pw);
  if (mp > 0) { kand = kand.filter((_, i) => pw[i] === mp); if (kand.length === 1) return { n: kand[0].nazwa, powod: "powiat" }; }
  const zJ = kand.filter((x) => ileJ(x) > 0); if (zJ.length) kand = zJ; if (kand.length === 1) return { n: kand[0].nazwa, powod: "jednostka" };
  // najbliższa grupa (położenie klubów tej jednostki w poddrzewie) — od gminy klubu (pierwszy klub danych z tej gminy) lub miejscowości
  const poz = punktKlubu(p);
  if (poz) {
    const odl = kand.map((x) => { let b = Infinity; for (const [la, lo, j] of x.pkt) if (jedn.has(j)) b = Math.min(b, km(poz, [la, lo])); return b; });
    const mn = Math.min(...odl);
    if (Number.isFinite(mn)) { const i = odl.indexOf(mn); return { n: kand[i].nazwa, powod: "najbliższa grupa" }; }
  }
  return { n: kand[0].nazwa, powod: "pierwsza grupa jednostki" };
}
const _pkt = new Map<string, [number, number] | null>();
function punktKlubu(p: PrzynaleznoscZapis): [number, number] | null {
  const kl = `${p.woj}|${p.terc}`; if (_pkt.has(kl)) return _pkt.get(kl)!;
  let w: [number, number] | null = null;
  for (const x of klubyDanych().values()) if (x.terc === p.terc) { const q = wspolrzedneMiasta(x.miasto, x.woj); if (q) { w = q; break; } }
  _pkt.set(kl, w); return w;
}

const _linia = new Map<string, DocelowaLiga[] | null>();
/** Linia klubu: dla każdego szczebla (indeks = poziom − 1) jedna liga/grupa — od Ekstraklasy do najniższej klasy jego podokręgu.
 *  Ostatni element może być grupą wirtualną (wGrze: false), gdy podokręg nie ma w danych gry tej klasy. null — klub nieznany. */
export function liniaKlubu(k: KlubWe): DocelowaLiga[] | null {
  const p = przynaleznoscKlubu(k); if (!p) return null;
  const kl = `${p.woj}|${p.jednostka}|${p.terc ?? ""}|${p.liga ?? ""}`;
  if (_linia.has(kl)) return _linia.get(kl)!;
  const W = drzewo();
  const jedn = new Set(rozwin([p.jednostka]));
  const kotwica = p.liga && W.has(p.liga) ? p.liga : undefined;
  const korzen = [...W.values()].filter((x) => x.poziom === 1).sort((a, b) => a.nazwa.localeCompare(b.nazwa))[0];
  const out: DocelowaLiga[] = [];
  let cur: Wezel | undefined = korzen;
  if (cur) out.push({ poziom: 1, nazwa: cur.nazwa, wGrze: true, jednostka: p.jednostka, powod: kotwica === cur.nazwa ? "liga klubu 2026/27" : "liga centralna" });
  // najniższa klasa jednostki (np. PPN Gorlice nie ma klasy B) — poniżej niej linia się kończy, bez grupy wirtualnej
  const dno = podzialWoj(p.woj)?.najnizszaKlasa?.[p.jednostka]?.rodzaj;
  while (cur && cur.dzieci.length && !(dno && cur.rodzaj === dno)) {
    const kot: string | undefined = kotwica && cur.ligiPod.has(kotwica) && cur.nazwa !== kotwica ? kotwica : undefined;
    let wyb = wybierzDziecko(cur, p, jedn, kot);
    if (!wyb && cur.poziom >= 5) {
      // liga nadrzędna nie ma grupy jednostki klubu (np. okręgówka „Kraków III / Myślenice” ma w danych tylko klasę A Myślenice):
      // spadkowicz trafia do grupy SWOJEJ jednostki tej samej klasy, choć ta podlega innej lidze nadrzędnej (regulaminy ZPN —
      // przydział do grup wg przynależności terytorialnej)
      const r = W.get(cur.dzieci[0])!.rodzaj; const c: Wezel = cur;
      const wszystkie = [...W.values()].filter((x) => x.poziom === c.poziom + 1 && x.woj === p.woj && x.rodzaj === r).map((x) => x.nazwa).sort();
      const w2 = wybierzDziecko({ dzieci: wszystkie }, p, jedn, undefined, true);
      if (w2) wyb = { n: w2.n, powod: `grupa jednostki spod innej ligi nadrzędnej (${w2.powod})` };
    }
    if (!wyb) {
      const r = W.get(cur.dzieci[0])!.rodzaj; const j = jednostkaZpn(p.jednostka);
      out.push({ poziom: cur.poziom + 1, nazwa: `${r ? ETYKIETA[r] : `Liga ${cur.poziom + 1}. poziomu`} — ${j?.nazwa ?? p.jednostka}`, wGrze: false, jednostka: p.jednostka, powod: "brak grupy jednostki w danych gry (grupa wirtualna)" });
      break;
    }
    cur = W.get(wyb.n)!;
    out.push({ poziom: cur.poziom, nazwa: cur.nazwa, wGrze: true, jednostka: p.jednostka, powod: cur.poziom <= 3 ? "liga centralna" : wyb.powod });
  }
  _linia.set(kl, out);
  return out;
}

/** Liga/grupa, do której klub trafia na szczeblu `poziom` (1 = Ekstraklasa). null — klub nieznany albo poniżej jego najniższej klasy. */
export function docelowaLiga(k: KlubWe, poziom: number): DocelowaLiga | null {
  return liniaKlubu(k)?.[poziom - 1] ?? null;
}
/** Najniższa klasa podokręgu klubu — tu wraca klub po wycofaniu (upadku finansowym, PZPN XII/183 § 19). */
export function najnizszaLiga(k: KlubWe): DocelowaLiga | null {
  const l = liniaKlubu(k); return l?.length ? l[l.length - 1] : null;
}
export const ligaPoWycofaniu = najnizszaLiga;
/** Czy liga `nazwaLigi` leży na linii klubu (jego grupa na tym szczeblu). null — nie da się rozstrzygnąć (liga spoza danych / klub nieznany). */
export function trafiaDoLigi(k: KlubWe, nazwaLigi: string): boolean | null {
  const poz = poziomLigi(nazwaLigi); if (!poz) return null;
  const l = liniaKlubu(k); if (!l) return null;
  return l[poz - 1]?.nazwa === nazwaLigi;
}

/** Utrwala przynależność wszystkich klubów stanu gry (nowa gra, wczytanie zapisu, nowe kluby po sezonie) — raz ustalona się nie zmienia. */
export function zapewnijPrzynaleznosc(s: StanGry): number {
  let n = 0;
  const ligaKlubu = new Map<string, string>();
  for (const l of s.ligi ?? []) for (const id of l.kluby) ligaKlubu.set(id, l.nazwa);
  for (const k of Object.values(s.kluby ?? {})) {
    if (k.przynaleznosc) continue;
    const p = przynaleznoscKlubu(k, ligaKlubu.get(k.id));
    if (!p) continue;
    k.przynaleznosc = { woj: p.woj, jednostka: p.jednostka, ...(p.terc ? { terc: p.terc } : {}), ...(p.liga ? { liga: p.liga } : {}) };
    n++;
  }
  return n;
}

/** Inne grupy TEJ SAMEJ klasy, w których klub może grać zgodnie z przynależnością (jego podokręg/jednostka, jego ZPN) —
 *  do przeniesienia nadmiarowej drużyny z przepełnionej grupy (wydział gier ustala skład grup po zgłoszeniach).
 *  Kolejność: grupy wskazane nazwą jednostki klubu, potem obejmujące ją; w każdej `kluby` = liczebność wg danych 2026/27. */
export function inneGrupyJednostki(k: KlubWe, nazwaLigi: string): { nazwa: string; kluby: number }[] {
  const p = przynaleznoscKlubu(k); if (!p) return [];
  const W = drzewo(); const w = W.get(nazwaLigi); if (!w || !w.rodzaj) return [];
  const jedn = new Set(rozwin([p.jednostka]));
  const kand = [...W.values()].filter((x) => x.nazwa !== nazwaLigi && x.poziom === w.poziom && x.woj === p.woj && x.rodzaj === w.rodzaj && [...jedn].some((j) => x.S.has(j)));
  const zNazwa = (x: Wezel) => ([...jedn].some((j) => x.T.has(j)) ? 0 : 1);
  return kand.sort((a, b) => zNazwa(a) - zNazwa(b) || a.kluby.length - b.kluby.length || a.nazwa.localeCompare(b.nazwa)).map((x) => ({ nazwa: x.nazwa, kluby: x.kluby.length }));
}
