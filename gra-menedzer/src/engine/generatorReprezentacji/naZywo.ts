// Łatka 1.13 — mecz reprezentacji NA ŻYWO z kalendarza zawodnika (powołanie → dzień meczu kadry → MeczNaZywo / Mecz3D).
// Jedna droga jak każdy mecz kariery zawodnika (karieraZawodnika/mecz.ts: meczNaZywoDnia → przygotujMeczZawodnika →
// MeczNaZywo → zakonczMeczZawodnika). Silnik meczu na żywo gra drużynami klubowymi, więc na czas meczu powstają dwie
// drużyny meczowe (goście jednego meczu, jak kadra rywala juniorów — rywalJun.ts): kadra Polski z powołanych (osoby gry;
// kadrowicze spoza ligi — st.poza — z ich imieniem, pozycją, umiejętnościami i DNA) i kadra rywala (siła z tabeli krajów,
// imiona z narodowości rywala). Skład, ławkę i role ustawia asystent AUTO A–Z (generatorTaktyki/druzynaAZ: ustawKadreAZ);
// przepisy meczu reprezentacji (zmiany, 12 rezerwowych — przepis 3 IFAB / regulaminy UEFA) z generatorTaktyki/przepisy.
// Po meczu wynik, skład, strzelcy i kartki trafiają do meczu kadry (MeczR.naZywo) — rozegrajMeczPolski liczy z nich
// występy, gole, debiuty i kapitana (te same liczniki z.kadry, co przy symulacji); drużyny meczowe znikają.
import type { Klub, StanGry, Zawodnik } from "../types";
import { dataGry } from "../extranet";
import { nowyZawodnik } from "../swiat";
import { rozwinAtrybuty } from "../atrybuty";
import { NARODOWOSCI } from "../../data/narodowosci";
import { haszDna } from "../dna";
import type { MeczLive, OpcjeStartu } from "../meczNaZywo";
import { hakiAsystenta } from "../generatorTaktyki/haki";
import { regulyZmianMeczu } from "../generatorTaktyki/przepisy";
import { KADRY, SZTABY } from "./dane";
import { mlodziezowaSila } from "./kraje";
import { pauzuje, REF_XI } from "./mecz";
import { losStaly, pierwszyMecz } from "./rozgrywki";
import { wynikRealny } from "./etapy";
import { obsadyDniaR, obsadzDzienKadr } from "./sedziowie";
import { ustawObsadeZewnetrzna } from "../generatorSedziow/obsada";
import { reprezentacjeAktywne, stanReprezentacji } from "./studio";
import type { Kat, MeczR, StanReprezentacji } from "./typy";

export const KLUB_KADRY_PL = "kadra-pl", KLUB_KADRY_RYWAL = "kadra-rywal";
export interface MeczKadryDnia { meczId: string; kat: Kat; kadra: string; rywal: string; plDom: boolean; nazwa: string; pucharowy: boolean; towarzyski: boolean }
type GoscieKadry = { kluby: string[]; zawodnicy: string[] };
const goscie = (s: StanGry) => s as StanGry & { goscieKadry?: GoscieKadry };
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const WIEK: Record<Kat, [number, number]> = { A: [22, 32], U21: [18, 21], U20: [18, 20], U19: [17, 19], U18: [16, 18], U17: [15, 17], U16: [14, 16], U15: [13, 15] };

/** Mecz kadry z udziałem zawodnika w dniu gry: Polska gra dziś, zawodnik jest na liście powołanych (nie rezerwowej),
 *  nie został odesłany do klubu, jest zdrowy i nie pauzuje za kartki. */
export function meczKadryDnia(s: StanGry, zid: string): MeczKadryDnia | null {
  if (!reprezentacjeAktywne() || !s.kluby?.[s.mojKlub] || s.okres || s.koniecSezonu) return null;
  const z = s.zawodnicy[zid]; if (!z || z.kontuzja > 0) return null;
  const st = stanReprezentacji(s); const t = iso(dataGry(s));
  for (const m of Object.values(st.mecze).sort((a, b) => a.id.localeCompare(b.id))) {
    if (m.gd != null || m.data !== t || (m.dom !== "Polska" && m.gosc !== "Polska") || m.naZywo || wynikRealny(m)) continue; // wynik prawdziwy (rozegrany w rzeczywistości) — bez meczu na żywo
    const zg = st.zgrupowania.find((x) => x.mecze.includes(m.id)); const roz = st.rozgrywki[m.roz];
    if (!zg?.powolani || !roz || zg.zakonczone) continue;
    if (!zg.powolani.some((p) => p.id === zid && !p.rez) || (zg.zwolnieni ?? []).some((x) => x.id === zid) || pauzuje(st, roz, m, zid)) continue;
    const plDom = m.dom === "Polska";
    return { meczId: m.id, kat: m.kat, kadra: KADRY[m.kat].nazwa, rywal: plDom ? m.gosc : m.dom, plDom, nazwa: `${KADRY[m.kat].nazwa} — ${m.faza}`, pucharowy: !!m.pucharowy, towarzyski: roz.typ === "towarzyskie" || roz.typ === "turniej-towarzyski" };
  }
  return null;
}

/** Drużyna meczowa (gość jednego meczu) na wzór klubu zawodnika — te same pola, które czyta mecz na żywo i scena 3D. */
function klubMeczowy(s: StanGry, id: string, nazwa: string, zawodnicy: string[], barwy: [string, string], trener: string, miejsce?: string): Klub {
  const wzor = JSON.parse(JSON.stringify(s.kluby[s.mojKlub])) as Klub;
  for (const k of ["herb", "herbWlasny", "herbProjekt", "tozsamosc", "strojePola", "strojeBramkarskie", "projektKlubu", "zakladanie", "rezerwaId", "rezerwaDla", "sztab", "kolnierzSol", "trybuny", "trenerId", "trenerDna", "trenerKraj", "trenerPolski", "wycofany", "polaczonyZ", "przynaleznosc", "woj", "sankcje", "stadionZastepczy", "trenerCialoId", "trenerWzrost", "trenerWaga"] as const) delete (wzor as unknown as Record<string, unknown>)[k];
  const [ti, ...tn] = trener.split(" ");
  return { ...wzor, id, nazwa, skrot: nazwa.slice(0, 3).toUpperCase(), miasto: miejsce ?? wzor.miasto, poziom: 1, renoma: 0.95, zawodnicy, juniorzy: [], prawdziwy: false, wlasny: false, barwyWlasne: barwy,
    stadion: miejsce ?? wzor.stadion, trenerImie: ti, trenerNazwisko: tn.join(" ") || ti, trenerReal: false, kasa: 0 };
}

function gosc(s: StanGry, poz: Zawodnik["poz"], ovr: number, wiek: number, imie?: string, nazwisko?: string, dna?: number, kraj?: string): Zawodnik {
  const z = nowyZawodnik(s, 1, poz, { wiek });
  rozwinAtrybuty(z, ovr - z.umiej);
  z.potencjal = Math.max(z.potencjal, z.umiej); z.kontuzja = 0; z.zawieszenie = 0; z.kondycja = 95; z.forma = 0; z.pensja = 0;
  if (imie) z.imie = imie; if (nazwisko) z.nazwisko = nazwisko; if (dna != null) z.dna = dna >>> 0;
  if (kraj) z.kraj = kraj; else delete z.kraj;
  return z;
}

/** Przygotuj mecz kadry na żywo: drużyny meczowe, składy i role (asystent AUTO A–Z), przepisy meczu reprezentacji. */
export function przygotujKadreNaZywo(s: StanGry, md: MeczKadryDnia): { para: [string, string]; opcje: OpcjeStartu; puchar: { nazwa: string; dogrywka: boolean; neutralny: boolean; remis?: boolean; bilans?: { d: number; g: number } } } | null {
  usunKadreNaZywo(s);
  const st = stanReprezentacji(s); const m = st.mecze[md.meczId]; if (!m) return null;
  const zg = st.zgrupowania.find((x) => x.mecze.includes(m.id)); const roz = st.rozgrywki[m.roz]; if (!zg?.powolani || !roz) return null;
  const g: GoscieKadry = { kluby: [KLUB_KADRY_PL, KLUB_KADRY_RYWAL], zawodnicy: [] };
  goscie(s).goscieKadry = g;
  // Polska: powołani (osoby gry — bez zmian; kadrowicze spoza ligi — na czas meczu jako goście z ich danymi)
  const pl: string[] = [];
  for (const p of zg.powolani) {
    if (p.rez || (zg.zwolnieni ?? []).some((x) => x.id === p.id) || pauzuje(st, roz, m, p.id)) continue;
    const z = s.zawodnicy[p.id];
    if (z) { if (z.kontuzja === 0) pl.push(z.id); continue; }
    const o = st.poza[p.id]; if (!o || (o.uraz && o.uraz >= m.data)) continue;
    const zg0 = gosc(s, o.poz, Math.round(o.umiej), Math.max(15, Number(o.dataUr.slice(-4)) ? st.sezon + 1 - Number(o.dataUr.slice(-4)) : 24), o.imie, o.nazwisko, o.dna);
    delete s.zawodnicy[zg0.id]; zg0.id = o.id; s.zawodnicy[o.id] = zg0; g.zawodnicy.push(o.id); pl.push(o.id);
  }
  // rywal: siła z tabeli krajów (ta sama co w symulacji: mlodziezowaSila), imiona z narodowości rywala
  const n = NARODOWOSCI.find((x) => x.kraj === md.rywal);
  const cel = REF_XI[md.kat] + Math.max(-12, Math.min(12, (mlodziezowaSila(md.rywal, md.kat) - mlodziezowaSila("Polska", md.kat)) / 0.55));
  const ry: string[] = []; const [w0, w1] = WIEK[md.kat];
  const sklad: Zawodnik["poz"][] = ["BR", "BR", "OBR", "OBR", "OBR", "OBR", "OBR", "OBR", "OBR", "POM", "POM", "POM", "POM", "POM", "POM", "POM", "NAP", "NAP", "NAP", "NAP", "NAP", "OBR", "POM"];
  sklad.forEach((poz, i) => {
    const h = haszDna(`${m.id}|${md.rywal}|${i}`);
    const im = n ? n.imiona[h % n.imiona.length] : undefined, na = n ? n.nazwiska[(h >>> 8) % n.nazwiska.length] : undefined;
    const z = gosc(s, poz, Math.round(cel + ((h >>> 16) % 9) - 4 - (i >= 11 ? 3 : 0)), w0 + ((h >>> 4) % (w1 - w0 + 1)), im, na, undefined, md.rywal);
    z.klubId = KLUB_KADRY_RYWAL; g.zawodnicy.push(z.id); ry.push(z.id);
  });
  for (const id of g.zawodnicy) if (pl.includes(id)) s.zawodnicy[id].klubId = KLUB_KADRY_PL;
  const sztab = SZTABY[md.kat]?.selekcjoner ?? "Selekcjoner";
  s.kluby[KLUB_KADRY_PL] = klubMeczowy(s, KLUB_KADRY_PL, md.kadra, pl, ["#ffffff", "#dc143c"], st.selekcjonerzy?.[md.kat] ?? sztab, md.plDom ? m.miejsce : undefined);
  const b = haszDna(md.rywal); const PAL = ["#1d3f8f", "#f2c500", "#0b7a3e", "#e3742a", "#6b1f7a", "#111111", "#8a1c1c", "#5aa9e6"];
  s.kluby[KLUB_KADRY_RYWAL] = klubMeczowy(s, KLUB_KADRY_RYWAL, md.rywal, ry, [PAL[b % PAL.length], PAL[(b >>> 5) % PAL.length] === PAL[b % PAL.length] ? "#ffffff" : PAL[(b >>> 5) % PAL.length]], `Trener ${md.rywal}`, md.plDom ? undefined : m.miejsce);
  // skład i role: asystent AUTO A–Z (ten sam moduł co selekcjoner AI w symulacji)
  const ludzie = (ids: string[]) => ids.map((id) => s.zawodnicy[id]).filter(Boolean).map((z) => ({ id: z.id, poz: z.poz as "BR", umiej: z.umiej, forma: z.forma ?? 0, kondycja: z.kondycja, nazwisko: z.nazwisko }));
  const ustaw = (ids: string[]) => {
    const d = hakiAsystenta.kadra?.(s, ludzie(ids), md.towarzyski);
    return d && d.xi.length === 11 ? { sklad: d.xi, formacja: d.formacja, nastawienie: "zrownowazone" as const, lawka: d.lawka } : undefined;
  };
  const sPL = ustaw(pl), sRY = ustaw(ry);
  if (!sPL || !sRY) { usunKadreNaZywo(s); return null; }
  const reg = regulyZmianMeczu(s, "reprezentacja", md.towarzyski);
  const para: [string, string] = md.plDom ? [KLUB_KADRY_PL, KLUB_KADRY_RYWAL] : [KLUB_KADRY_RYWAL, KLUB_KADRY_PL];
  // P5/pkt 57: zespół sędziowski kadr (UEFA/FIFA, neutralny) — ten sam w zapowiedzi, relacji na żywo i wyniku (oba tryby kariery)
  const ob = obsadyDniaR(st, m.data).get(m.id); obsadzDzienKadr(st, m.data);
  if (ob) ustawObsadeZewnetrzna(para[0], para[1], { wynik: ob.wynik, glowny: ob.glowny });
  const p1 = pierwszyMecz(st, m); // rewanż dwumeczu: liczy się suma bramek (gospodarz rewanżu był gościem 1. meczu)
  return {
    para,
    opcje: { dom: md.plDom ? sPL : sRY, gosc: md.plDom ? sRY : sPL, moja: md.plDom ? "dom" : "gosc", atut: m.neutralny ? 1 : 1.12,
      zasady: { limit: reg.limit, okna: reg.okienka, powrotne: false, lawka: reg.rezerwowi, opis: reg.opis } },
    puchar: { nazwa: md.nazwa, dogrywka: md.pucharowy && !(md.kat === "U17" && !m.rewanzZa), neutralny: !!m.neutralny, ...(md.pucharowy ? {} : { remis: true }), ...(p1 ? { bilans: { d: p1.gg, g: p1.gd } } : {}) },
  };
}

/** Wynik meczu kadry rozegranego na żywo → mecz kadry (MeczR): wynik, kto zagrał, strzelcy, kartki. Drużyny meczowe znikają;
 *  występy i gole liczy rozegrajMeczPolski (dzień kalendarza kadr — reprezentacjeDnia). */
export function zapiszKadreNaZywo(s: StanGry, meczId: string, ml: MeczLive): MeczR | null {
  const st: StanReprezentacji = stanReprezentacji(s); const m = st.mecze[meczId]; if (!m || m.gd != null) { usunKadreNaZywo(s); return null; }
  const plZ = ml.dom.klubId === KLUB_KADRY_PL ? ml.dom : ml.gosc; const plDom = ml.dom.klubId === KLUB_KADRY_PL;
  m.gd = ml.gd; m.gg = ml.gg;
  if (ml.karne?.zwyciezca) { const d = ml.karne.d.filter(Boolean).length, g = ml.karne.g.filter(Boolean).length; m.karne = [d, g]; }
  m.naZywo = {
    xi: [...plZ.start], zagrali: [...plZ.zagrali],
    strzelcy: ml.gole.filter((x) => x.klubId === KLUB_KADRY_PL && x.typ !== "samoboj").map((x) => x.strzelec).concat(ml.gole.filter((x) => x.klubId === KLUB_KADRY_PL && x.typ === "samoboj").map(() => "sam.")),
    kartki: ml.kartki.filter((k) => plZ.zagrali.includes(k.id)).map((k) => ({ id: k.id, k: k.typ === "czerwona" ? "C" as const : "Z" as const })),
    oceny: Object.fromEntries(plZ.zagrali.filter((id) => ml.oceny[id] != null).map((id) => [id, Math.round(ml.oceny[id] * 10) / 10])),
    minuty: Object.fromEntries(plZ.zagrali.map((id) => { const kon = ml.polowa >= 3 ? 120 : 90; const wej = ml.zmianyLog.find((x) => x.wchodzi === id)?.min ?? 0; const zej = ml.zmianyLog.find((x) => x.schodzi === id)?.min ?? ml.kartki.find((k) => k.id === id && k.typ === "czerwona")?.min ?? kon; return [id, Math.max(1, Math.min(kon, zej - wej))]; })),
  };
  void plDom;
  usunKadreNaZywo(s);
  return m;
}

/** Nota za mecz kadry rozegrany symulacją kalendarza kadr (bez meczu na żywo): wynik drużyny, gole, czerwona kartka i stały
 *  rozrzut z ziarna meczu i zawodnika (ten sam mecz = ta sama nota przy każdym odczycie). */
function notaSymulacji(s: StanGry, m: MeczR, zid: string, plDom: boolean, gole: number): number {
  const my = plDom ? m.gd! : m.gg!, oni = plDom ? m.gg! : m.gd!;
  const r = losStaly(s, `nota|${m.id}|${zid}`);
  const czerwona = (m.kartki ?? []).some((k) => k.id === zid && k.k === "C");
  const n = 6 + (my > oni ? 0.4 : my < oni ? -0.4 : 0) + gole * 0.8 - (czerwona ? 1.5 : 0) + (r.f() - 0.5) * 1.2;
  return Math.round(Math.max(3, Math.min(10, n)) * 10) / 10;
}

/** Mecze kadry zawodnika rozegrane w danym dniu (na żywo albo symulacją kalendarza kadr) — do dziennika meczów kariery. */
export function meczeKadryZawodnika(s: StanGry, zid: string, dataIso: string): { kadra: string; nazwa: string; rywal: string; dom: boolean; my: number; oni: number; xi: boolean; minuty: number; gole: number; kartki: number; nota: number | null }[] {
  if (!reprezentacjeAktywne() || !s.kluby?.[s.mojKlub]) return [];
  const st = stanReprezentacji(s); const z = s.zawodnicy[zid]; if (!z) return [];
  const out: ReturnType<typeof meczeKadryZawodnika> = [];
  for (const m of Object.values(st.mecze)) {
    if (m.data !== dataIso || m.gd == null || !(m.sklad ?? []).includes(zid)) continue;
    const plDom = m.dom === "Polska"; const nz = m.naZywo;
    const xi = nz ? nz.xi.includes(zid) : (m.sklad ?? []).indexOf(zid) < 11;
    const gole = nz ? nz.strzelcy.filter((x) => x === zid).length : ((plDom ? m.sd : m.sg) ?? []).filter((n) => n === z.nazwisko).length;
    out.push({ kadra: KADRY[m.kat].nazwa, nazwa: `${KADRY[m.kat].nazwa} — ${m.faza}`, rywal: plDom ? m.gosc : m.dom, dom: plDom, my: plDom ? m.gd! : m.gg!, oni: plDom ? m.gg! : m.gd!, xi,
      minuty: nz?.minuty?.[zid] ?? (xi ? 90 : 25), gole, kartki: (m.kartki ?? []).filter((k) => k.id === zid).length, nota: nz?.oceny?.[zid] ?? notaSymulacji(s, m, zid, plDom, gole) });
  }
  return out;
}

/** Drużyny meczowe kadr znikają ze świata (po meczu, przy przerwanym meczu i na starcie następnego dnia). */
export function usunKadreNaZywo(s: StanGry) {
  const g = goscie(s).goscieKadry; if (!g) return;
  ustawObsadeZewnetrzna(KLUB_KADRY_PL, KLUB_KADRY_RYWAL); ustawObsadeZewnetrzna(KLUB_KADRY_RYWAL, KLUB_KADRY_PL); // P5/pkt 57
  for (const id of g.zawodnicy) delete s.zawodnicy[id];
  for (const k of g.kluby) delete s.kluby[k];
  delete goscie(s).goscieKadry;
}
