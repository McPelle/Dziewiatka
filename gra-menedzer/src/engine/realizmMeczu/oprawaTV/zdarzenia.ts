// Grafiki zdarzeń meczu (dolne belki): gol i strzelec, kartka, zmiana, VAR, doliczony czas — z żywego stanu meczu (MeczLive).
// Lista jest CHRONOLOGICZNA i ma stałe klucze, więc UI pokazuje każdą grafikę raz (kolejka), a generator arkuszy i tester
// widzą ten sam komplet. Zegar MM:SS (realizacja TV) liczy UI; tu jest tylko minuta i doliczony czas z silnika.
import { haszDna } from "../../dna";
import type { MeczLive } from "../../meczNaZywo";
import type { StanGry } from "../../types";
import type { OprawaRozgrywek } from "../oprawaRozgrywek/typy";
import type { GrafikaZdarzenia, ProfilOprawyTV, StatystykiTV, WierszStatystykTV } from "./typy";

type MeczZd = Pick<MeczLive, "dom" | "gosc" | "gole" | "kartki" | "zmianyLog" | "komentarz" | "var" | "polowa" | "dolicz" | "min" | "zasady" | "staty" | "oceny"> & Partial<Pick<MeczLive, "dolUst">>;

const osoba = (s: StanGry, id: string) => { const z = s.zawodnicy[id]; return { nr: z?.numer, imie: z?.imie ?? "", nazwisko: z?.nazwisko ?? "?" }; };

/** Rodzaj incydentu VAR i decyzja z wpisu relacji (silnik meczu opisuje każdą interwencję jednym wpisem typu „var”). */
export function opisVar(tekst: string): { incydent: string; decyzja: string } {
  const t = tekst.toLowerCase();
  if (/spalon|linie var|cm spalonego/.test(t)) return { incydent: "MOŻLIWY SPALONY", decyzja: /uznan[ay]\b(?!.*nie)/.test(t) && !/nieuznan/.test(t) ? "GOL UZNANY" : "GOL NIEUZNANY" };
  if (/rzut karny|jedenast|karneg/.test(t)) return { incydent: "MOŻLIWY RZUT KARNY", decyzja: /odwołan|cofa|nie ma karnego/.test(t) ? "BEZ RZUTU KARNEGO" : "RZUT KARNY" };
  if (/ręk/.test(t)) return { incydent: "MOŻLIWE ZAGRANIE RĘKĄ", decyzja: /nieuznan/.test(t) ? "GOL NIEUZNANY" : "GRA TOCZY SIĘ DALEJ" };
  if (/czerwon/.test(t)) return { incydent: "MOŻLIWA CZERWONA KARTKA", decyzja: "CZERWONA KARTKA" };
  if (/faul/.test(t)) return { incydent: "MOŻLIWY FAUL W ATAKU", decyzja: /nieuznan/.test(t) ? "GOL NIEUZNANY" : "GOL UZNANY" };
  if (/uznan|check complete/.test(t)) return { incydent: "SPRAWDZANIE GOLA", decyzja: /nieuznan/.test(t) ? "GOL NIEUZNANY" : "GOL UZNANY" };
  return { incydent: "SPRAWDZANIE SYTUACJI", decyzja: /nieuznan/.test(t) ? "GOL NIEUZNANY" : "BEZ ZMIAN" };
}

/** Wszystkie grafiki zdarzeń meczu do tej chwili (wg profilu oprawy — skromne realizacje dostają mniej albo nic). */
export function zdarzeniaTV(s: StanGry, m: MeczZd, o: OprawaRozgrywek, p: ProfilOprawyTV): GrafikaZdarzenia[] {
  const out: { t: number; g: GrafikaZdarzenia }[] = [];
  const strona = (klubId: string) => (klubId === m.dom.klubId ? "dom" as const : "gosc" as const);
  const minNum = (x: string | number) => typeof x === "number" ? x : parseInt(x, 10) || 0;
  if (p.gol !== "brak") {
    let gd = 0, gg = 0; const wMeczu = new Map<string, number>();
    m.gole.forEach((g, i) => {
      if (g.klubId === m.dom.klubId) gd++; else gg++;
      const n = (wMeczu.get(g.strzelec) ?? 0) + (g.typ === "samoboj" ? 0 : 1); wMeczu.set(g.strzelec, n);
      const z = s.zawodnicy[g.strzelec]; const os = osoba(s, g.strzelec);
      // z.gole rośnie dopiero po meczu (mecz.zakonczMecz) — w trakcie: gole sezonu + gole w tym meczu
      const wSezonie = p.golSezon && g.typ !== "samoboj" && z && o.rodzaj === "liga" ? z.gole + n : undefined;
      const as = g.asysta ? s.zawodnicy[g.asysta] : undefined;
      out.push({ t: g.min * 10 + 1, g: { typ: "gol", klucz: `gol:${i}`, strona: strona(g.klubId), klubId: g.klubId, ...os, min: `${g.min}'`, rodzaj: g.typ, wMeczu: n, wSezonie, asysta: as ? `${as.imie} ${as.nazwisko}`.trim() : undefined, wynik: [gd, gg] } });
    });
  }
  if (p.kartka !== "brak") {
    const zolte = new Set<string>();
    m.kartki.forEach((k, i) => {
      const druga = k.typ === "czerwona" && zolte.has(k.id); if (k.typ === "zolta") zolte.add(k.id);
      // druga żółta zapisana jako żółta + czerwona w tej samej minucie — jedna grafika (druga żółta)
      if (k.typ === "zolta" && m.kartki.some((x, j) => j > i && x.id === k.id && x.typ === "czerwona" && x.min === k.min) && m.kartki.slice(0, i).some((x) => x.id === k.id && x.typ === "zolta")) return;
      out.push({ t: k.min * 10 + 2, g: { typ: "kartka", klucz: `kartka:${i}`, strona: strona(k.klubId), klubId: k.klubId, ...osoba(s, k.id), min: `${k.min}'`, kolor: druga ? "druga_zolta" : k.typ, powod: k.opis || undefined } });
    });
  }
  if (p.zmiana !== "brak") {
    const ile = new Map<string, number>();
    m.zmianyLog.forEach((z, i) => {
      const n = (ile.get(z.klubId) ?? 0) + 1; ile.set(z.klubId, n);
      const limit = m.zasady?.limit && m.zasady.limit < 99 ? m.zasady.limit : undefined;
      out.push({ t: z.min * 10 + 3, g: { typ: "zmiana", klucz: `zmiana:${i}`, strona: strona(z.klubId), klubId: z.klubId, min: `${z.min}'`, wchodzi: osoba(s, z.wchodzi), schodzi: osoba(s, z.schodzi), kontuzja: z.powod === "kontuzja", ktora: n, limit } });
    });
  }
  if (p.var && m.var) {
    // komentarz jest od najnowszego; bierzemy pierwszy wpis VAR każdej minuty (kolejne to linie spalonego do tej samej akcji)
    const widziane = new Set<string>();
    for (const c of [...m.komentarz].reverse()) {
      if (c.typ !== "var" || !/VAR|nieuznan|spalon|weryfik|check complete/i.test(c.tekst)) continue;
      const mn = minNum(c.min); if (widziane.has(c.min)) continue; widziane.add(c.min);
      const { incydent, decyzja } = opisVar(c.tekst);
      out.push({ t: mn * 10 + 0.5, g: { typ: "var", klucz: `var:${c.min}:${haszDna(c.tekst) % 997}`, etap: "decyzja", incydent, decyzja } });
    }
  }
  if (p.doliczony !== "brak") {
    for (const pol of [1, 2] as const) {
      const ogl = m.dolUst?.[pol - 1]; const n = m.dolicz?.[pol - 1] ?? 0;
      if (ogl && n > 0 && (m.polowa > pol || m.min >= (pol === 1 ? 45 : 90))) out.push({ t: (pol === 1 ? 45 : 90) * 10 + 4, g: { typ: "doliczony", klucz: `dol:${pol}`, minuty: n, polowa: pol } });
    }
  }
  return out.sort((a, b) => a.t - b.t).map((x) => x.g);
}

/** Statystyki w przerwie i po meczu w stylu rozgrywek (pełne — z xG i zawodnikiem meczu; podstawowe — bez). */
export function statystykiTV(s: StanGry, m: MeczZd, p: ProfilOprawyTV, etap: "przerwa" | "koniec"): StatystykiTV | null {
  if (p.statystyki === "brak") return null;
  const st = m.staty; const posD = st.posN ? Math.round((st.posD / st.posN) * 100) : 50;
  const w = (etykieta: string, a: number, b: number, fmt = (x: number) => String(x)): WierszStatystykTV => ({ etykieta, dom: fmt(a), gosc: fmt(b), udzial: a + b > 0 ? a / (a + b) : 0.5 });
  const wiersze: WierszStatystykTV[] = [{ etykieta: "POSIADANIE PIŁKI", dom: `${posD}%`, gosc: `${100 - posD}%`, udzial: posD / 100 }, w("STRZAŁY", st.strz[0], st.strz[1]), w("STRZAŁY CELNE", st.celne[0], st.celne[1])];
  if (p.statystyki === "pelne") wiersze.push(w("GOLE OCZEKIWANE (xG)", st.xg[0], st.xg[1], (x) => x.toFixed(2).replace(".", ",")));
  wiersze.push(w("RZUTY ROŻNE", st.rozne[0], st.rozne[1]), w("FAULE", st.faule[0], st.faule[1]), w("SPALONE", st.spalone[0], st.spalone[1]));
  const zolte = (id: string) => m.kartki.filter((k) => k.klubId === id && k.typ === "zolta").length;
  if (p.statystyki === "pelne") wiersze.push(w("ŻÓŁTE KARTKI", zolte(m.dom.klubId), zolte(m.gosc.klubId)));
  let zawodnikMeczu: StatystykiTV["zawodnikMeczu"];
  if (p.zawodnikMeczu && etap === "koniec") {
    const naj = Object.entries(m.oceny ?? {}).filter(([id]) => !!s.zawodnicy[id]).sort((a, b) => b[1] - a[1])[0];
    if (naj) { const z = s.zawodnicy[naj[0]]; const klubId = [...m.dom.zagrali, ...m.dom.start].includes(naj[0]) ? m.dom.klubId : m.gosc.klubId; zawodnikMeczu = { imie: z.imie, nazwisko: z.nazwisko, klubId, ocena: naj[1].toFixed(1).replace(".", ",") }; }
  }
  return { naglowek: etap === "przerwa" ? "STATYSTYKI · 1. POŁOWA" : "STATYSTYKI MECZU", wiersze, zawodnikMeczu };
}
