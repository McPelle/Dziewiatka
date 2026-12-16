// Mecz reprezentacji Polski: wyjściowa jedenastka i zmiany z powołanych, siła z jedenastki, wynik (rozgrywki.ts),
// strzelcy, kartki (UEFA: zawieszenie po 3. żółtej i każdej kolejnej nieparzystej w eliminacjach; czerwona — 1 mecz),
// urazy (odesłanie do klubu), zmęczenie, występy i gole w karierze reprezentacyjnej (z.kadry / z.kadraStat), debiuty, kapitan.
import { m20MeczKadry } from "../mlodziezowiec20";
import { hakiAsystenta } from "../generatorTaktyki/haki";
import { nadajUraz } from "../urazy";
import type { StanGry, Zawodnik } from "../types";
import { KADRY } from "./dane";
import { mlodziezowaSila } from "./kraje";
import { umiejPoza, type Poz } from "./pula";
import { losStaly, nrIso, pierwszyMecz, symulujWynik, zIso } from "./rozgrywki";
import type { Kat, KadrowiczPoza, MeczR, RozgrywkiR, StanReprezentacji, ZgrupowanieR } from "./typy";

export interface OsobaK { id: string; imie: string; nazwisko: string; poz: Poz; umiej: number; forma: number; z?: Zawodnik; p?: KadrowiczPoza }
export function osobaK(s: StanGry, st: StanReprezentacji, id: string): OsobaK | null {
  const z = s.zawodnicy[id]; if (z) return { id, imie: z.imie, nazwisko: z.nazwisko, poz: z.poz as Poz, umiej: z.umiej, forma: z.forma ?? 0, z };
  const p = st.poza[id]; if (p) return { id, imie: p.imie, nazwisko: p.nazwisko, poz: p.poz, umiej: umiejPoza(p, st.sezon), forma: 0, p };
  return null;
}

/** Średni OVR jedenastki, przy którym kadra gra „na swoim poziomie” (siła z rankingu). Skalibrowane testerem na świecie gry. */
export const REF_XI: Record<Kat, number> = { A: 83.5, U21: 80.5, U20: 73.5, U19: 69.5, U18: 64.5, U17: 64, U16: 60.5, U15: 57 };
export function silaPolski(kat: Kat, xiOvr: number): number {
  return mlodziezowaSila("Polska", kat) + Math.max(-7, Math.min(7, (xiOvr - REF_XI[kat]) * 0.55));
}

/** Żółte kartki zawodnika w rozgrywkach przed danym meczem → czy pauzuje (3., 5., 7.… żółta; czerwona — następny mecz). */
export function pauzuje(st: StanReprezentacji, roz: RozgrywkiR, mecz: MeczR, id: string): boolean {
  const wcz = roz.mecze.map((x) => st.mecze[x]).filter((m) => m && m.gd != null && m.data < mecz.data && (m.dom === "Polska" || m.gosc === "Polska")).sort((a, b) => a.data.localeCompare(b.data));
  let zolte = 0, pauza = false;
  for (const m of wcz) {
    if (pauza && m.sklad?.length) { pauza = false; if (!m.sklad.includes(id)) continue; }
    const k = (m.kartki ?? []).filter((x) => x.id === id);
    if (k.some((x) => x.k === "C")) { pauza = true; continue; }
    for (const _ of k) { zolte++; if (zolte >= 3 && zolte % 2 === 1) pauza = true; }
  }
  return pauza;
}

const FORMACJA: Record<Poz, number> = { BR: 1, OBR: 4, POM: 3, NAP: 3 };
/** Wyjściowa jedenastka + ławka z powołanych (bez rezerwowych listy, kontuzjowanych i pauzujących). */
export function ustawSklad(s: StanGry, st: StanReprezentacji, zg: ZgrupowanieR, roz: RozgrywkiR, m: MeczR): { xi: OsobaK[]; lawka: OsobaK[] } {
  const ludzie = (zg.powolani ?? []).filter((p) => !p.rez && !(zg.zwolnieni ?? []).some((x) => x.id === p.id)).map((p) => osobaK(s, st, p.id)).filter((o): o is OsobaK => !!o)
    .filter((o) => !(o.z && o.z.kontuzja > 0) && !(o.p?.uraz && o.p.uraz >= m.data) && !pauzuje(st, roz, m, o.id));
  const r = losStaly(s, `sklad|${m.id}`);
  // łatka 1.13 — asystent AUTO A–Z (generatorTaktyki/druzynaAZ): XI, ławka i role wg przepisów meczu reprezentacji ustawia
  // ten sam moduł dla selekcjonera AI i gracza-selekcjonera z AUTO (gracz-selekcjoner bez AUTO — dotychczasowy dobór niżej)
  if ((st.gracz?.kat !== m.kat || s.taktyka?.auto) && hakiAsystenta.kadra) {
    const as = hakiAsystenta.kadra(s, ludzie.map((o) => ({ id: o.id, poz: o.poz, umiej: o.umiej, forma: o.forma, kondycja: o.z?.kondycja, nazwisko: o.nazwisko })), roz.typ === "towarzyskie" || roz.typ === "turniej-towarzyski");
    const po = (ids: string[]) => ids.map((id) => ludzie.find((o) => o.id === id)).filter((o): o is OsobaK => !!o);
    if (as && as.xi.length === 11) { m.odprawa = as.zdania; return { xi: po(as.xi), lawka: po(as.lawka) }; }
  }
  const oc = (o: OsobaK) => o.umiej + o.forma * 0.4 + r.f() * 1.5;
  const xi: OsobaK[] = [];
  for (const poz of ["BR", "OBR", "POM", "NAP"] as Poz[]) xi.push(...ludzie.filter((o) => o.poz === poz).sort((a, b) => oc(b) - oc(a)).slice(0, FORMACJA[poz]));
  for (const o of ludzie.filter((x) => !xi.includes(x)).sort((a, b) => oc(b) - oc(a))) { if (xi.length >= 11) break; if (o.poz !== "BR") xi.push(o); }
  const lawka = ludzie.filter((o) => !xi.includes(o)).sort((a, b) => oc(b) - oc(a));
  return { xi, lawka };
}

const URAZY_KADRA: [string, number, number][] = [["naciągnięcie mięśnia dwugłowego uda", 7, 21], ["stłuczenie stawu skokowego", 4, 10], ["uraz mięśnia przywodziciela", 10, 24], ["skręcenie stawu kolanowego", 14, 35], ["stłuczenie uda", 3, 8], ["naderwanie mięśnia łydki", 12, 28]];

export interface WynikMeczuPL { m: MeczR; debiuty: string[]; urazy: { id: string; typ: string; dni: number }[]; strzelcy: string[]; moi: string[] }

/** Rozgrywa mecz z udziałem Polski (wynik + statystyki zawodników). `gospodarzSila`/`goscSila` dla rywala z tabeli krajów. */
export function rozegrajMeczPolski(s: StanGry, st: StanReprezentacji, roz: RozgrywkiR, m: MeczR, zg: ZgrupowanieR | undefined): WynikMeczuPL {
  const kat = m.kat; const def = KADRY[kat];
  const r = losStaly(s, `mecz|${m.id}`);
  const nz = m.naZywo; // łatka 1.13: mecz obejrzany na żywo — skład, strzelcy i kartki z meczu (naZywo.ts)
  const osoby = (ids: string[]) => ids.map((id) => osobaK(s, st, id)).filter((o): o is OsobaK => !!o);
  const { xi, lawka } = nz ? { xi: osoby(nz.xi), lawka: osoby(nz.zagrali.filter((id) => !nz.xi.includes(id))) } : zg ? ustawSklad(s, st, zg, roz, m) : { xi: [], lawka: [] };
  const xiOvr = xi.length ? xi.reduce((a, o) => a + o.umiej + o.forma * 0.3, 0) / xi.length - (11 - xi.length) * 2.5 : REF_XI[kat] - 4;
  const sPL = silaPolski(kat, xiOvr);
  const plDom = m.dom === "Polska";
  if (m.gd == null) {
    const sD = plDom ? sPL : mlodziezowaSila(m.dom, kat), sG = plDom ? mlodziezowaSila(m.gosc, kat) : sPL;
    const w = symulujWynik(r, sD, sG, !!m.neutralny, !!m.pucharowy, pierwszyMecz(st, m), m.kat === "U17" && !m.rewanzZa);
    m.gd = w.gd; m.gg = w.gg; if (w.karne) m.karne = w.karne;
  }
  // zmiany: 3–5 z ławki (w młodszych kadrach więcej)
  const ileZmian = nz ? lawka.length : Math.min(lawka.length, kat === "A" || kat === "U21" ? r.int(3, def.zmiany) : r.int(4, def.zmiany));
  const zmiennicy = nz ? lawka : r.tasuj(lawka.filter((o) => o.poz !== "BR").slice(0, ileZmian + 2)).slice(0, ileZmian);
  const grali = [...xi, ...zmiennicy];
  m.sklad = grali.map((o) => o.id);
  const nasze = plDom ? m.gd! : m.gg!;
  const strzelcy: string[] = [];
  if (nz) {
    strzelcy.push(...nz.strzelcy);
    const nazw = strzelcy.map((id) => (id === "sam." ? "gol samobójczy" : osobaK(s, st, id)?.nazwisko ?? "?"));
    if (plDom) m.sd = nazw; else m.sg = nazw;
  } else if (!m.realny || !(plDom ? m.sd : m.sg)?.length) {
    for (let i = 0; i < nasze; i++) {
      if (r.szansa(0.03)) { strzelcy.push("sam."); continue; }
      const st0 = r.wazone(grali, (o) => ({ NAP: 5, POM: 2.2, OBR: 0.6, BR: 0.005 })[o.poz] * Math.max(4, o.umiej - 45) * (xi.includes(o) ? 1 : 0.45)) ?? grali[0];
      if (st0) strzelcy.push(st0.id);
    }
    const nazw = strzelcy.map((id) => (id === "sam." ? "gol samobójczy" : osobaK(s, st, id)?.nazwisko ?? "?"));
    if (plDom) m.sd = nazw; else m.sg = nazw;
  } else {
    // realny mecz: strzelców z rzeczywistości przypisujemy zawodnikom po nazwisku (jeśli byli w składzie gry)
    for (const n of (plDom ? m.sd : m.sg) ?? []) { const o = grali.find((x) => x.nazwisko === n.replace(/^sam\. .*/, "")); if (o) strzelcy.push(o.id); }
  }
  // kartki
  m.kartki = nz ? [...nz.kartki] : [];
  if (!nz) for (const o of grali) { const p = xi.includes(o) ? 0.075 : 0.035; if (r.szansa(p * (o.poz === "OBR" ? 1.4 : o.poz === "BR" ? 0.4 : 1))) m.kartki.push({ id: o.id, k: r.szansa(0.035) ? "C" : "Z" }); }
  // statystyki i skutki
  const debiuty: string[] = [], urazy: WynikMeczuPL["urazy"] = [], moi: string[] = [];
  const dzien = m.data; const sezonJ = zIso(m.data).getMonth() >= 6 ? zIso(m.data).getFullYear() : zIso(m.data).getFullYear() - 1;
  for (const o of grali) {
    const gole = strzelcy.filter((x) => x === o.id).length;
    if (o.z) {
      const z = o.z; const d = (z.kadry ??= []);
      let w = d.find((x) => x.druzyna === def.nazwa);
      if (!w) { w = { druzyna: def.nazwa, od: sezonJ, do: null, mecze: 0, gole: 0 }; d.push(w); }
      if (w.mecze === 0) debiuty.push(o.id);
      w.mecze++; w.gole += gole; w.do = null;
      z.reprezentant = def.nazwa;
      if (kat === "A") { const k = (z.kadraStat ??= { kraj: "Polska", mecze: 0, gole: 0 }); if (!k.debiut) k.debiut = `${dzien.split("-").reverse().join(".")} vs ${plDom ? m.gosc : m.dom}`; k.kraj = "Polska"; k.mecze = Math.max(k.mecze + 1, w.mecze); k.gole = Math.max(k.gole + gole, w.gole); }
      z.kondycja = Math.max(45, z.kondycja - (xi.includes(o) ? 7 : 3));
      if (z.klubId === s.mojKlub) moi.push(o.id);
    } else if (o.p) {
      const c = (o.p.czapki[kat] ??= [0, 0]); if (c[0] === 0) { debiuty.push(o.id); o.p.debiut ??= dzien; } c[0]++; c[1] += gole;
    }
    if (r.szansa(0.011)) {
      const [typ, a, b] = r.wybierz(URAZY_KADRA); const dni = r.int(a, b);
      urazy.push({ id: o.id, typ, dni });
      if (o.z) { if (o.z.kontuzja === 0) nadajUraz(s, o.z, typ, dni, false); }
      else if (o.p) { const d = zIso(dzien); d.setDate(d.getDate() + dni); o.p.uraz = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }
    }
  }
  m20MeczKadry(s, kat, roz.rodzaj, xi.map((o) => o.id), zmiennicy.map((o) => o.id), m.id); // Młodzieżowiec 2.0: minuty w kadrze (engine/mlodziezowiec20)
  // kapitan: najwięcej występów w kadrze wśród jedenastki
  const cz = (o: OsobaK) => (o.z ? (o.z.kadry ?? []).find((x) => x.druzyna === def.nazwa)?.mecze ?? 0 : o.p?.czapki[kat]?.[0] ?? 0);
  const kap = [...xi].sort((a, b) => cz(b) - cz(a))[0];
  if (kap && zg) zg.kapitan = kap.id;
  if (kap && kat === "A") st.kapitan = kap.id;
  // MVP meczu
  const mvp = r.wazone(grali, (o) => o.umiej - 40 + strzelcy.filter((x) => x === o.id).length * 25 + (o.poz === "BR" && (plDom ? m.gg : m.gd) === 0 ? 15 : 0));
  if (mvp) m.mvp = mvp.id;
  m.widzowie ??= plDom ? Math.round((kat === "A" ? 42000 : kat === "U21" ? 9000 : 2500) * (0.75 + r.f() * 0.3)) : undefined;
  void nrIso;
  return { m, debiuty, urazy, strzelcy: strzelcy.filter((x) => x !== "sam."), moi };
}

/** Mecz bez udziału Polski (tabela grupy) — sam wynik z siły. */
export function rozegrajMeczInny(s: StanGry, m: MeczR) {
  if (m.gd != null) return;
  const r = losStaly(s, `mecz|${m.id}`);
  const w = symulujWynik(r, mlodziezowaSila(m.dom, m.kat), mlodziezowaSila(m.gosc, m.kat), !!m.neutralny, !!m.pucharowy, undefined, m.kat === "U17");
  m.gd = w.gd; m.gg = w.gg; if (w.karne) m.karne = w.karne;
}
