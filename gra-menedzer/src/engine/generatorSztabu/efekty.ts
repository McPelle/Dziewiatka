// Wpływ personelu na resztę gry + haki dla innych modułów (czytaj, nie licz od nowa):
// • ławka w limicie regulaminu (generatorUbioru/lawka → regulaminLawki) — kto siedzi w strefie technicznej, kto na trybunie;
// • jakość greenkeepera (murawa), koordynatora akademii (akademia), SLO i kierownika ds. bezpieczeństwa (kibice/incydenty),
//   rzecznika (media), kierownika (dokumenty/Extranet), lekarza (powroty) — wartości 0..1;
// • personel dowolnego klubu (także AI) — wirtualny, deterministyczny; sztab AI „przychodzi z trenerem” (klucz z id trenera).
import { regulaminLawki, zpnLawki, rozgrywkiLawki, type RolaSztabuLawki } from "../generatorUbioru/lawka";
import { osobyKlubu } from "../generatorZyciaKlubu/ludzie";
import { Los } from "../generatorSwiata/los";
import type { Klub, StanGry } from "../types";
import { funkcjeLaczone, obsadaSzczebla, szczebelLawki } from "./obsada";
import { kontekstKlubu, nowyCzlonek, sredniaAtr, zOsobyKlubu, zPracownika, Z_ZYCIA } from "./osoby";
import { DEF } from "./role";
import { jakosc, personelOdczyt, rdzenRoli, stanPersonelu } from "./stan";
import type { CzlonekSztabu, RolaPersonelu } from "./typy";
import { odm } from "../losuj";

const cl01 = (v: number) => Math.max(0, Math.min(1, v));
const atrRoli = (s: StanGry, r: RolaPersonelu, a: string): number => {
  const st = personelOdczyt(s); if (!st) return 0;
  const c = st.osoby.find((o) => o.rola === r) ?? st.osoby.find((o) => o.funkcje?.includes(r));
  if (!c) return 0;
  return ((c.atr[a] ?? sredniaAtr(c)) / 20) * (c.rola === r ? 1 : 0.6);
};

/** Greenkeeper 0..1 (murawa: pielęgnacja + zima; zadanie „murawa” +10%). Hak dla src/engine/murawa. */
export const jakoscGreenkeepera = (s: StanGry) => { const st = personelOdczyt(s); const z = st?.osoby.find((o) => o.rola === "greenkeeper")?.zadanie === "murawa" ? 1.1 : 1; return cl01(((atrRoli(s, "greenkeeper", "mur") * 2 + atrRoli(s, "greenkeeper", "zima")) / 3) * z); };
/** Koordynator akademii 0..1 (szkolenie + talenty; zadanie „nabor” podbija talenty). Hak dla agenta akademii. */
export const jakoscKoordynatora = (s: StanGry) => cl01((atrRoli(s, "koordynatorAkademii", "szk") + atrRoli(s, "koordynatorAkademii", "tal")) / 2);
/** Mnożnik ryzyka incydentów kibiców na meczach u siebie (0,7..1,15): SLO + kierownik ds. bezpieczeństwa. Hak dla kibiców/zadym. */
export const mnoznikIncydentow = (s: StanGry) => {
  const slo = atrRoli(s, "slo", "deesk"), bez = atrRoli(s, "bezpieczenstwo", "plan");
  return Math.max(0.7, Math.min(1.15, 1.15 - slo * 0.2 - bez * 0.25));
};
/** Rzecznik 0..1 (media + kryzysy). Hak dla rozmów/konferencji i wizerunku. */
export const jakoscRzecznika = (s: StanGry) => cl01((atrRoli(s, "rzecznik", "med") + atrRoli(s, "rzecznik", "kryz")) / 2);
/** Kierownik 0..1 (dokumenty i Extranet) — 0 = trener sam pilnuje papierów. Hak dla Extranetu/protokołów. */
export const jakoscKierownika = (s: StanGry) => atrRoli(s, "kierownik", "dok");
/** Premia do skuteczności stałych fragmentów (0..0,05) — asystent z zadaniem „sfg”. Hak dla meczu na żywo / 3D. */
export const bonusSfgSztabu = (s: StanGry) => { const st = personelOdczyt(s); const c = st?.osoby.find((o) => (o.rola === "asystent" || o.rola === "asystent2") && o.zadanie === "sfg"); return c ? Math.min(0.05, jakosc(c) * 0.01) : 0; };

export interface MiejsceLawki { rola: RolaSztabuLawki; osoba?: CzlonekSztabu; trener?: boolean; strefa: "lawka" | "dodatkowe" | "trybuna" }
const NA_LAWCE: Partial<Record<RolaPersonelu, RolaSztabuLawki>> = Object.fromEntries(Object.values(DEF).filter((d) => d.lawka).map((d) => [d.rola, d.lawka])) as Partial<Record<RolaPersonelu, RolaSztabuLawki>>;
const KOLEJ: RolaSztabuLawki[] = ["trener", "asystent", "lekarz", "kierownik", "fizjoterapeuta", "trenerBramkarzy", "trenerPrzygotowania", "asystent2", "analityk", "masazysta", "sprzetowy"];

/** Obsada ławki klubu gracza w limicie regulaminu (osoby funkcyjne łącznie z trenerem). Nadmiar: miejsca dodatkowe albo trybuna. */
export function obsadaLawki(s: StanGry, o: { uefa?: boolean; sparing?: boolean } = {}): { limit: number; miejsca: MiejsceLawki[]; regulamin: string } {
  const k = s.kluby[s.mojKlub];
  const reg = regulaminLawki(rozgrywkiLawki(szczebelLawki(k.poziom), o), zpnLawki(s, k.poziom));
  const st = stanPersonelu(s);
  const chetni: MiejsceLawki[] = [{ rola: "trener", trener: true, strefa: "lawka" }];
  for (const r of KOLEJ.slice(1)) {
    const c = st.osoby.find((x) => NA_LAWCE[x.rola] === r && !(r === "analityk" && !reg.tablet));
    if (c) chetni.push({ rola: r, osoba: c, strefa: "lawka" });
  }
  let i = 0;
  for (const m of chetni) { m.strefa = i < reg.osobFunkcyjnych ? "lawka" : i < reg.osobFunkcyjnych + reg.dodatkoweMiejsca ? "dodatkowe" : "trybuna"; i++; }
  return { limit: reg.osobFunkcyjnych, miejsca: chetni, regulamin: `${reg.rezerwowych} rezerwowych i ${odm(reg.osobFunkcyjnych, "osoba funkcyjna", "osoby funkcyjne", "osób funkcyjnych")} (z trenerem)${reg.dodatkoweMiejsca ? `, ${odm(reg.dodatkoweMiejsca, "miejsce dodatkowe", "miejsca dodatkowe", "miejsc dodatkowych")} za zgodą sędziego` : ""}` };
}
/** Osoby sztabu dla `lawkaDruzyny({ osobySztabu })` (generatorUbioru) — twarz i budowa z DNA w 3D. */
export function osobySztabuLawki(s: StanGry): Partial<Record<RolaSztabuLawki, { id: string; wiek?: number; dna?: number }>> {
  const out: Partial<Record<RolaSztabuLawki, { id: string; wiek?: number; dna?: number }>> = {};
  for (const m of obsadaLawki(s).miejsca) if (m.osoba && m.strefa !== "trybuna") out[m.rola] = { id: m.osoba.id, wiek: m.osoba.wiek, dna: m.osoba.dna };
  return out;
}

const _ai = new WeakMap<object, Map<string, CzlonekSztabu[]>>();
/** Personel dowolnego klubu. Klub gracza — stan; klub AI — wirtualny (deterministyczny, trenerzy przychodzą z trenerem klubu). */
export function personelKlubu(s: StanGry, klubId: string): CzlonekSztabu[] {
  if (klubId === s.mojKlub) return stanPersonelu(s).osoby;
  const k = s.kluby[klubId]; if (!k) return [];
  const trener = k.trenerId ?? `${k.trenerImie ?? ""} ${k.trenerNazwisko ?? ""}`.trim();
  const klucz = `${klubId}|${k.poziom}|${s.sezon}|${trener}`;
  let m = _ai.get(s); if (!m) { m = new Map(); _ai.set(s, m); }
  const z = m.get(klucz); if (z) return z;
  const wynik = zbudujAI(s, k, trener);
  if (m.size > 80) m.clear();
  m.set(klucz, wynik);
  return wynik;
}
const Z_TRENEREM = new Set<RolaPersonelu>(["asystent2", "psycholog", "dietetyk"]); // etaty z Klub.sztab; „z trenerem” przychodzą drugi asystent i specjaliści
function zbudujAI(s: StanGry, k: Klub, trener: string): CzlonekSztabu[] {
  const ctx = kontekstKlubu(k);
  const los = new Los("obsada-ai", k.id);
  let ludzie: ReturnType<typeof osobyKlubu> = [];
  try { ludzie = osobyKlubu(s, k.id); } catch { /* */ }
  const out: CzlonekSztabu[] = [];
  // etaty Klub.sztab — prawdziwe osoby klubu AI (obsadzSztabKlubu w sztab.ts)
  for (const [rd, p] of Object.entries(k.sztab ?? {})) if (p) { const c = zPracownika(s, ctx, ({ asystent: "asystent", bramkarzy: "bramkarzy", fizjo: "fizjo", kondycja: "kondycja", analityk: "analityk", skaut: "szefSkautingu" } as Record<string, RolaPersonelu>)[rd], p); c.rdzen = rd as CzlonekSztabu["rdzen"]; out.push(c); }
  for (const m of obsadaSzczebla(k.poziom)) for (let i = 0; i < (m.ile ?? 1); i++) {
    if (rdzenRoli(m.rola)) continue;
    if (!los.szansa(m.szansa)) continue;
    const zt = Z_TRENEREM.has(m.rola) && !!trener;
    const zz = i === 0 ? ludzie.find((o) => Z_ZYCIA[o.rola] === m.rola) : undefined;
    const c = zz ? zOsobyKlubu(s, ctx, m.rola, zz, m) : nowyCzlonek(s, ctx, m.rola, zt ? `${k.id}:${m.rola}:${i}:t:${trener}` : `${k.id}:${m.rola}:${i}`, { forma: m.forma, tylkoMecze: m.tylkoMecze, kwMax: m.kwMax, kwMin: m.kwMin });
    if (zt) { c.zTrenerem = true; c.smaczki.push({ kod: "zTrenerem", opis: "Przyszedł do klubu razem z obecnym trenerem." }); }
    out.push(c);
  }
  const fl = funkcjeLaczone(k.poziom, new Set(out.map((o) => o.rola)));
  for (const o of out) if (fl[o.rola]) o.funkcje = fl[o.rola];
  return out;
}
