// P47 — protokół zawodów (sprawozdanie sędziego) jak w systemie Extranet PZPN, zapisywany po meczu klubu gracza.
// Zawartość wg Regulaminu Rozgrywek o Mistrzostwo 1., 2. i 3. Ligi 2026/27 (uchwała Zarządu PZPN VI/78), art. 6:
//  • ust. 5–6: na ławce zawodnicy rezerwowi wpisani do protokołu i osoby funkcyjne (trener, asystent, lekarz, trener
//    bramkarzy, …, sprzętowy) — imiona i nazwiska wszystkich osób z ławki w sprawozdaniu;
//  • ust. 9: skład zawodników, podpis kapitana i kierownika drużyny;
//  • ust. 11: fakty meczowe potwierdzane po zawodach przez kierowników: wymiany (minuta, numery), kary indywidualne
//    (minuta, numery, powód), kontuzje, inne zdarzenia (np. przerwy w meczu z powodu zadymienia);
//  • ust. 14: sędzia wypełnia sprawozdanie w Extranecie w 12 godzin od zakończenia meczu.
// Wszystkie dane pochodzą z przebiegu meczu (MeczLive) i rejestrów gry — nic nie jest dopisywane.
import type { StanGry } from "../types";
import type { MeczLive } from "../meczNaZywo";
import { opaskaNaBoisku } from "../kapitanowie";
import { sedziaNaZywo } from "../generatorSedziow/obsada";
import { delegatNaMecz } from "../przepisyPzpn/delegat";
import { personelKlubu } from "../generatorSztabu/efekty";
import { DEF } from "../generatorSztabu/role";
import { szczebelLawki } from "../generatorSztabu/obsada";
import { NAZWA_ROLI_SZTABU, regulaminLawki, rozgrywkiLawki } from "../generatorUbioru/lawka";

export interface OsobaProtokolu { id: string; nr: number; nazwisko: string; br?: boolean; kapitan?: boolean; mlodziezowiec?: boolean }
export interface DruzynaProtokolu {
  klubId: string; nazwa: string; formacja: string;
  sklad: OsobaProtokolu[]; rezerwowi: OsobaProtokolu[];
  sztab: { funkcja: string; nazwisko: string }[];
  zmiany: { min: number; wchodzi: string; schodzi: string; powod: string }[];
  kary: { min: number; id: string; nr: number; kartka: "zolta" | "czerwona"; powod: string }[];
  gole: { min: number; id: string; nr: number; typ: string }[];
  kontuzje: { min: number; id: string; nr: number; opis: string }[];
}
export interface Protokol {
  sezon: number; kolejka: number; rozgrywki: string; obiekt: string; widzowie: number | null;
  dom: DruzynaProtokolu; gosc: DruzynaProtokolu; wynik: string; doliczony: [number, number];
  sedziowie: { glowny: string; asystenci: string[]; techniczny?: string; var?: string; avar?: string; spoleczni: boolean };
  delegat?: string;
  uwagi: string[];
}

const nazw = (s: StanGry, id: string) => { const z = s.zawodnicy[id]; return z ? [z.imie, z.nazwisko].filter(Boolean).join(" ") : "?"; };
const nr = (s: StanGry, id: string) => s.zawodnicy[id]?.numer ?? 0;

function druzyna(s: StanGry, m: MeczLive, sd: "dom" | "gosc"): DruzynaProtokolu {
  const z = m[sd]; const k = s.kluby[z.klubId];
  const kap = opaskaNaBoisku(s, z.klubId, z.start);
  const osoba = (id: string): OsobaProtokolu => ({ id, nr: nr(s, id), nazwisko: nazw(s, id), ...(s.zawodnicy[id]?.poz === "BR" ? { br: true } : {}), ...(id === kap ? { kapitan: true } : {}) });
  const weszli = m.zmianyLog.filter((x) => x.klubId === z.klubId).map((x) => x.wchodzi);
  const rez = [...new Set([...weszli, ...z.lawka])].filter((id) => !z.start.includes(id));
  // osoby funkcyjne: trener + personel z funkcją na ławce, w limicie regulaminu ławki szczebla
  const reg = regulaminLawki(rozgrywkiLawki(szczebelLawki(k?.poziom ?? 9), { uefa: /UEFA|Liga Mistrzów|Liga Europy|Liga Konferencji/i.test(m.puchar?.nazwa ?? "") }));
  const trener = z.klubId === s.mojKlub && !s.karieraZawodnika ? (s.trener ?? "") : [k?.trenerImie, k?.trenerNazwisko].filter(Boolean).join(" ");
  const sztab: { funkcja: string; nazwisko: string }[] = trener ? [{ funkcja: "trener", nazwisko: trener }] : [];
  let personel: ReturnType<typeof personelKlubu> = []; try { personel = personelKlubu(s, z.klubId); } catch { /* klub bez personelu */ }
  for (const c of personel) { const l = DEF[c.rola]?.lawka; if (!l || l === "trener" || sztab.length >= reg.osobFunkcyjnych) continue; if (sztab.some((x) => x.nazwisko === `${c.imie} ${c.nazwisko}`)) continue; sztab.push({ funkcja: NAZWA_ROLI_SZTABU[l], nazwisko: `${c.imie} ${c.nazwisko}` }); }
  // 2.1.23: zawodnik dopisany z juniorów bez numeru w kadrze seniorów — kierownik nadaje mu w protokole najniższy wolny numer
  const sk = z.start.map(osoba), rz = rez.map(osoba); const zajete = new Set([...sk, ...rz].map((o) => o.nr).filter((n) => n > 0));
  for (const o of [...sk, ...rz]) if (!(o.nr > 0)) { let n = 1; while (zajete.has(n)) n++; o.nr = n; zajete.add(n); }
  return {
    klubId: z.klubId, nazwa: k?.nazwa ?? z.klubId, formacja: z.formacja,
    sklad: sk, rezerwowi: rz, sztab,
    zmiany: m.zmianyLog.filter((x) => x.klubId === z.klubId).map((x) => ({ min: x.min, wchodzi: x.wchodzi, schodzi: x.schodzi, powod: x.powod })),
    kary: m.kartki.filter((x) => x.klubId === z.klubId).map((x) => ({ min: x.min, id: x.id, nr: nr(s, x.id), kartka: x.typ, powod: x.opis })),
    gole: m.gole.filter((g) => g.klubId === z.klubId).map((g) => ({ min: g.min, id: g.strzelec, nr: nr(s, g.strzelec), typ: g.typ })),
    kontuzje: m.urazy.filter((u) => u.klubId === z.klubId).map((u) => ({ min: u.min, id: u.id, nr: nr(s, u.id), opis: u.opis })),
  };
}

/** Protokół z zakończonego meczu na żywo (oglądanego, z oczu zawodnika albo nieoglądanego — ten sam model). */
export function protokolZMeczu(s: StanGry, m: MeczLive): Protokol {
  const n = (o?: { imie: string; nazwisko: string }) => (o ? `${o.imie} ${o.nazwisko}` : undefined);
  let sedziowie: Protokol["sedziowie"] = { glowny: "?", asystenci: [], spoleczni: false };
  try { const o = sedziaNaZywo(s, m).obsada; sedziowie = { glowny: n(o.glowny)!, asystenci: o.spoleczni ? [] : o.asystenci.map((a) => n(a)!), techniczny: n(o.techniczny), var: m.var ? n(o.varSedzia) : undefined, avar: m.var ? n(o.avarSedzia) : undefined, spoleczni: o.spoleczni }; } catch { /* brak obsady */ }
  let delegat: string | undefined;
  if (!m.puchar) try { const d = delegatNaMecz(s, m.dom.klubId, m.gosc.klubId); if (d) delegat = `${d.imie} ${d.nazwisko} (${d.kto})`; } catch { /* brak delegata */ }
  const kd = s.kluby[m.dom.klubId];
  const uwagi: string[] = [];
  for (const i of m.incydenty ?? []) uwagi.push(`${i.min}' — ${i.opis}${i.opanowany ? "" : " (sytuacja nieopanowana przez służby porządkowe)"}`);
  if (m.krok3) uwagi.push(`${m.krok3}' — mecz zakończony przez sędziego (procedura przeciw zachowaniom rasistowskim, krok 3)`);
  for (const c of m.chlodzenie ?? []) uwagi.push(`${c}' — przerwa na schłodzenie`);
  if (sedziowie.spoleczni) uwagi.push("asystenci klubowi (po jednym z każdej drużyny) — związek wyznaczył tylko sędziego głównego");
  const ligi = s.ligi.find((l) => l.kluby.includes(m.dom.klubId) && l.kluby.includes(m.gosc.klubId));
  return {
    sezon: s.sezon, kolejka: s.kolejka, rozgrywki: m.puchar?.nazwa ?? ligi?.nazwa ?? "mecz", obiekt: m.puchar?.obiekt ?? kd?.stadion ?? kd?.miasto ?? "",
    widzowie: m.bezp ? m.bezp.widzowie : null,
    dom: druzyna(s, m, "dom"), gosc: druzyna(s, m, "gosc"),
    wynik: `${m.gd}:${m.gg}${m.karne ? ` (k. ${m.karne.d.filter(Boolean).length}:${m.karne.g.filter(Boolean).length})` : ""}`,
    doliczony: [m.dolicz[0], m.dolicz[1]], sedziowie, delegat, uwagi,
  };
}

export const MAKS_PROTOKOLOW = 60;
type ZProt = StanGry & { protokoly?: Protokol[] };
export const protokoly = (s: StanGry): Protokol[] => (s as ZProt).protokoly ?? [];
/** Zapis protokołu meczu klubu gracza (hak: statystykiMeczu/zapis — po każdym meczu liczonym na żywo). */
export function zapiszProtokol(s: StanGry, m: MeczLive) {
  if (m.dom.klubId !== s.mojKlub && m.gosc.klubId !== s.mojKlub) return;
  const p = protokolZMeczu(s, m);
  const x = s as ZProt;
  x.protokoly = [p, ...(x.protokoly ?? []).filter((a) => !(a.sezon === p.sezon && a.kolejka === p.kolejka && a.dom.klubId === p.dom.klubId && a.gosc.klubId === p.gosc.klubId && a.rozgrywki === p.rozgrywki))].slice(0, MAKS_PROTOKOLOW);
}
/** Protokół dla wyniku z relacji (para, wynik, sezon). */
export function protokolDlaWyniku(s: StanGry, w: { dom: string; gosc: string; gd: number; gg: number }): Protokol | undefined {
  return protokoly(s).find((p) => p.sezon === s.sezon && p.dom.klubId === w.dom && p.gosc.klubId === w.gosc && p.wynik.startsWith(`${w.gd}:${w.gg}`));
}
