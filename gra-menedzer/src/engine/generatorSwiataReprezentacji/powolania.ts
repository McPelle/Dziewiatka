// Powołania zawodników gry przez WSZYSTKIE federacje (poza PZPN): każdy obcokrajowiec z dowolnej ligi gry (także III/IV liga —
// np. reprezentant Bahamów) może dostać powołanie, jeśli jest przydatny na tle puli swojego kraju (siła kraju z rankingu FIFA,
// ta sama skala OVR co kadra Polski). Jeden mechanizm z generatorem PZPN: rejestrujPowolania("swiat", fn) →
// naKadrzePrzedSkladem/powolaniNaDzien. Zasady: zał. 1 RSTP FIFA (obowiązek zwolnienia w oknach i na turnieje finałowe kadr A,
// terminy wyjazdu/powrotu, kadry młodzieżowe — bez obowiązku), kwalifikowalność (art. 5–9 Regulaminu stosowania Statutu FIFA).
// Skutki w klubie: wiadomość, nieobecność w treningu i meczach, zmęczenie podróżą (dystans, strefy czasowe), ryzyko urazu,
// świadczenia FIFA/UEFA dla klubów (program „Club Benefits”), dorobek reprezentacyjny (kadraStat), prestiż.
import { zapiszPrzelozenie } from "../przelozeniaMeczow"; // P95
import type { StanGry, Zawodnik } from "../types";
import { powolaniNaDzien, rejestrujPowolania, kwalifikujeSieDoPolski, type PowolanieInfo } from "../generatorReprezentacji/powolaniaApi";
import { nadajUraz, TYPY_URAZOW } from "../urazy";
import { odm } from "../losuj";
import { dateKolejki, kalendarzSzczebla } from "../kalendarz";
import { rng } from "../generatorWydarzen/los";
import { ziarno } from "../generatorReprezentacji/rozgrywki";
import { KADRY } from "../generatorReprezentacji/dane";
import { okna, plus, zIso, type OknoFifa, dataKr } from "./kalendarz";
import { kodKraju, nazwaKraju, PO_KODZIE, silaKat, silaZPunktow } from "./kraje";
import { hakiDnia, stanSwiata, wiadS } from "./stan";
import type { Edycja, StanSwiata } from "./typy";
import { kamienMilowy } from "./smaczki";
import { OKNA_U15, oknaSezonuU15 } from "./u15";
import { imieINazwisko } from "../odmiana";

/** Świadczenia dla klubów (zł; kurs w grze 1 USD ≈ 4 zł, 1 € ≈ 4,3 zł).
 *  • MŚ (FIFA Club Benefits 2026): min. 5000 USD za zawodnika za dzień turnieju (pula 250 mln USD) — fifa.com.
 *  • Eliminacje MŚ (FIFA, pula 100 mln USD „za zawodnika za mecz”): w grze ≈ 1360 USD/mecz — szacunek: 100 mln / (≈ 4600 zawodników × 16 meczów).
 *  • UEFA (EURO 2028: 140 mln €, LN i eliminacje: 104 mln €): EURO — stawka dzienna jak MŚ (tak liczy też generator PZPN);
 *    LN/eliminacje — w grze ≈ 2050 €/dzień zgrupowania: szacunek 104 mln € / (55 federacji × 23 zawodników × ≈ 40 dni okien w cyklu).
 *  Inne turnieje konfederacji — bez programu świadczeń (nie wypłacamy). */
export const SWIADCZENIA = { msDzien: 20000, euroDzien: 20000, elMsMecz: 5440, uefaDzien: 8800 } as const;

/** Próg powołania (OVR): zawodnik przydatny, gdy zbliża się do siły kadry (silniejsze kraje — wyżej). */
export function progPowolania(pkt: number, kat: string): number {
  const sila = kat === "A" ? silaZPunktow(pkt) : silaKat(pkt, kat);
  return sila - 4;
}

/** Podróż z Polski na zgrupowanie: dystans (km, w przybliżeniu — stolica), strefy czasowe, dni zwolnienia (zał. 1 RSTP: 4 dni,
 *  5 — gdy mecz na innym kontynencie) i dni powrotu. */
const DALEKO: Record<string, [number, number]> = { POR: [2750, -1], ESP: [2300, 0], ISL: [2700, -1], IRL: [1800, -1], ENG: [1450, -1], SCO: [1600, -1], WAL: [1550, -1], NIR: [1650, -1], FRO: [2050, -1], GIB: [2900, 0],
  KAZ: [3300, 4], AZE: [2600, 3], ARM: [2300, 3], GEO: [2200, 3], TUR: [1550, 2], ISR: [2600, 1], CYP: [2300, 1], RUS: [1150, 2], MLT: [2050, 0], GRE: [1600, 1],
  // Audyt 2026: reszta UEFA — odległość po kole wielkim Warszawa → stolica (wsp. stolic z Wikipedii, haversine, zaokr. do 50 km);
  // strefa względem CET (EET +1, Mińsk UTC+3 → +2). Dotąd każdy kraj Europy = 1100 km (Czechy tyle co Luksemburg).
  FRA: [1350, 0], BEL: [1150, 0], NED: [1100, 0], GER: [500, 0], SUI: [1150, 0], ITA: [1300, 0], CRO: [800, 0], NOR: [1050, 0], DEN: [650, 0], AUT: [550, 0],
  SWE: [800, 0], UKR: [700, 1], HUN: [550, 0], SRB: [850, 0], SVK: [550, 0], SVN: [850, 0], CZE: [500, 0], BIH: [950, 0], ROU: [950, 1], ALB: [1200, 0],
  MKD: [1150, 0], FIN: [900, 1], MNE: [1100, 0], KOS: [1050, 0], BUL: [1050, 1], BLR: [500, 2], LUX: [1100, 0], EST: [850, 1], LVA: [550, 1], LTU: [400, 1],
  MDA: [800, 1], AND: [1800, 0], LIE: [1000, 0], SMR: [1100, 0] };
const KONF_PODROZ: Record<string, [number, number]> = { UEFA: [1100, 0], CAF: [5200, 1], AFC: [7000, 5], CONCACAF: [8600, -6], CONMEBOL: [11500, -5], OFC: [16000, 10] };
export function podrozKadry(kod: string): { km: number; strefy: number; zwolnienie: number; powrot: number; inny: boolean } {
  const k = PO_KODZIE[kod]; const [km, st] = DALEKO[kod] ?? KONF_PODROZ[k?.konf ?? "UEFA"];
  const inny = (k?.konf ?? "UEFA") !== "UEFA" || kod === "KAZ";
  return { km, strefy: Math.abs(st), zwolnienie: inny ? 5 : 4, powrot: inny ? 2 : 1, inny };
}

type Pow = StanSwiata["powolania"][number];
const losP = (s: StanGry, k: string) => rng(`swiat-pow|${ziarno(s)}|${k}`);

/** Źródło powołań dla generatora PZPN (rejestrujPowolania): powołania aktywne w dniu `t`. Tylko odczyt (lista ustalana w dniu ogłoszenia). */
export function powolaniaSwiata(s: StanGry, t: string): PowolanieInfo[] {
  const sw = (s as StanGry & { swiatReprezentacji?: StanSwiata }).swiatReprezentacji; if (!sw) return [];
  const out: PowolanieInfo[] = [];
  for (const p of sw.powolania) if (t >= p.od && t <= p.do) {
    const z = s.zawodnicy[p.id]; if (!z || kwalifikujeSieDoPolski(z)) continue;
    out.push({ zawodnikId: p.id, kraj: nazwaKraju(p.kraj), kat: p.kat, zgrupowanieId: `swiat:${p.kraj}:${p.kat}:${p.od}`, od: p.od, do: p.do, obowiazkowe: !!p.ob, zrodlo: "swiat" });
  }
  return out;
}
rejestrujPowolania("swiat", powolaniaSwiata);
hakiDnia.push(powolaniaDnia);

/** Najstarszy rocznik U-23 w sezonie rJ/rJ+1: turniej olimpijski i jego eliminacje (Puchar Azji U-23, PNA U-23, Preolímpico) —
 *  „urodzeni od 1.01. roku igrzysk − 23” (Paryż 2024: od 2001, Los Angeles 2028: od 2005); poza cyklem olimpijskim — rok turnieju − 23. */
export const rocznikU23 = (rJ: number): number => { const io = [rJ + 1, rJ + 2].find((y) => y % 4 === 0); return (io ?? rJ + 1) - 23; };
const rocznikKat = (k: KatMl, rJ: number): number => (k === "U23" ? rocznikU23(rJ) : KADRY[k].rocznik(rJ) ?? 0);
export type KatMl = "U17" | "U19" | "U20" | "U21" | "U23";
/** Kategorie młodzieżowe federacji wg konfederacji: UEFA — U-17, U-19, U-21 (ME UEFA); pozostałe — U-17, U-20 (MŚ FIFA i mistrzostwa
 *  kontynentalne U-17/U-20) i U-23 (turniej olimpijski i jego eliminacje). */
export const kategorieMlodziezowe = (konf: string | undefined): KatMl[] => (konf && konf !== "UEFA" ? ["U17", "U20", "U23"] : ["U17", "U19", "U21"]);

/** Kadra młodzieżowa wg ROCZNIKA w sezonie okna — najmłodsza kategoria konfederacji, w której zawodnik się mieści (regulaminy
 *  ME U-17/U-19 i U-21 UEFA, MŚ U-17/U-20 FIFA, turniej olimpijski U-23: „urodzeni od 1.01.…”; ta sama reguła co kadry PZPN —
 *  generatorReprezentacji/dane.ts). Za stary — null. `konf` brak = UEFA. */
export function katMlodziezowa(z: Pick<Zawodnik, "dataUr" | "wiek">, dataIso: string, konf?: string): KatMl | null {
  const rJ = Number(dataIso.slice(5, 7)) >= 7 ? Number(dataIso.slice(0, 4)) : Number(dataIso.slice(0, 4)) - 1;
  const rok = z.dataUr && /\d{4}$/.test(z.dataUr) ? Number(z.dataUr.slice(-4)) : Number(dataIso.slice(0, 4)) - z.wiek;
  for (const k of kategorieMlodziezowe(konf)) if (rok >= rocznikKat(k, rJ)) return k;
  return null;
}

/** Dorobek w karierze reprezentacyjnej zawodnika gry (z.kadry — profil „Kariera reprezentacyjna”, biografia): każda kategoria
 *  (A i młodzieżowe), debiut z datą i rywalem, turnieje finałowe. Kadra A — także kadraStat (zestawienia, kamienie milowe). */
export function zapiszDorobek(z: Zawodnik, p: Pow, mecze: { e: Edycja; m: { d: string; a: string; b: string } }[], zagral: number, gole: number): boolean {
  if (!zagral) return false;
  const kraj = nazwaKraju(p.kraj), druzyna = p.kat === "A" ? kraj : `${kraj} ${p.kat.replace("U", "U-")}`;
  const rJ = Number(p.od.slice(5, 7)) >= 7 ? Number(p.od.slice(0, 4)) : Number(p.od.slice(0, 4)) - 1;
  const d = (z.kadry ??= []);
  let w = d.find((x) => x.druzyna === druzyna);
  if (!w) { w = { druzyna, od: rJ, do: null, mecze: 0, gole: 0 }; d.push(w); }
  const debiut = !w.mecze;
  if (!w.mecze && !w.debiut) {
    const m0 = [...mecze].sort((a, b) => a.m.d.localeCompare(b.m.d))[0]?.m;
    w.debiut = m0 ? `${m0.d.split("-").reverse().join(".")} vs ${nazwaKraju(m0.a === p.kraj ? m0.b : m0.a)}` : p.od.split("-").reverse().join(".");
  }
  w.mecze += zagral; w.gole += gole; w.do = null;
  for (const { e } of mecze) if (e.def === "turniej" || e.def === "goldcup") { const t = e.nazwa; if (!(w.turnieje ??= []).includes(t)) w.turnieje.push(t); }
  return debiut;
}

/** P5 (punkt 55): kadra U-15 świata — zawodnik gry z rocznika U-15 (ta sama reguła rocznika co kadry PZPN) w oknie, w którym
 *  kadry U-15 grają (OKNA_U15: turnieje rozwojowe UEFA / mecze towarzyskie); poza tymi oknami — najmłodsza kategoria konfederacji. */
function katU15(z: Pick<Zawodnik, "dataUr" | "wiek">, o: OknoFifa): "U15" | null {
  const rJ = Number(o.od.slice(5, 7)) >= 7 ? Number(o.od.slice(0, 4)) : Number(o.od.slice(0, 4)) - 1;
  const idx = oknaSezonuU15(rJ).findIndex((x) => x.od === o.od);
  if (!OKNA_U15.includes(idx)) return null;
  const rok = z.dataUr && /\d{4}$/.test(z.dataUr) ? Number(z.dataUr.slice(-4)) : Number(o.od.slice(0, 4)) - z.wiek;
  const L = KADRY.U15.rocznik(rJ);
  return L != null && rok >= L ? "U15" : null;
}

/** Kandydaci gry (obcokrajowcy z każdej ligi, z kodem FIFA) — raz na dzień ogłoszenia. */
function kandydaci(s: StanGry): { z: Zawodnik; kod: string }[] {
  const out: { z: Zawodnik; kod: string }[] = [];
  for (const z of Object.values(s.zawodnicy)) {
    if (!z.kraj || z.kraj === "Polska" || !z.klubId || kwalifikujeSieDoPolski(z)) continue;
    const kod = kodKraju(z.kraj); if (!kod || !PO_KODZIE[kod]?.fifa || PO_KODZIE[kod].zawieszony) continue;
    out.push({ z, kod });
  }
  return out;
}

/** Ogłoszenie powołań na okno FIFA (10 dni przed) albo turniej finałowy kadr A (21 dni przed). Wołane z dnia świata. */
export function powolajNaOkno(s: StanGry, sw: StanSwiata, o: OknoFifa, cichy: boolean) {
  const r = losP(s, `okno|${o.od}`); const kand = kandydaci(s); if (!kand.length) return;
  const wTurnieju = turniejeKadrA(sw, o.od, o.do);
  const nowe: Pow[] = []; const naKraj: Record<string, number> = {};
  for (const { z, kod } of kand.sort((a, b) => b.z.umiej - a.z.umiej || a.z.id.localeCompare(b.z.id))) {
    if (wTurnieju.has(kod)) continue; // kraj gra w turnieju finałowym — osobne powołanie
    if (z.kontuzja > 0) continue; // kontuzjowanych federacje nie powołują (lekarz federacji)
    const pkt = sw.pkt[kod] ?? PO_KODZIE[kod].pkt0;
    let kat: string | null = null;
    const pA = progPowolania(pkt, "A");
    const szansaA = Math.max(0, Math.min(1, (z.umiej - pA + 3) / 6)) * (z.wiek <= 34 ? 1 : 0.6);
    if (szansaA > 0 && r.f() < szansaA && (naKraj[`${kod}A`] ?? 0) < 23) kat = "A";
    else if (z.wiek <= 22) { const kk = katU15(z, o) ?? katMlodziezowa(z, o.od, PO_KODZIE[kod]?.konf); if (!kk) continue; const p = progPowolania(pkt, kk); if (z.umiej >= p && r.szansa(Math.min(1, (z.umiej - p + 2) / 5)) && (naKraj[`${kod}${kk}`] ?? 0) < 23) kat = kk; }
    if (!kat) continue;
    naKraj[`${kod}${kat}`] = (naKraj[`${kod}${kat}`] ?? 0) + 1;
    const pod = podrozKadry(kod);
    // zał. 1 RSTP: zwolnienie najpóźniej w poniedziałek okna (o.od), powrót do klubu dzień po ostatnim meczu (inny kontynent — 2)
    nowe.push({ id: z.id, kraj: kod, kat, od: o.od, do: plus(o.do, pod.powrot), ob: kat === "A" ? 1 : 0 });
  }
  sw.powolania.push(...nowe);
  if (!cichy) wiadomoscKlubu(s, sw, nowe, `okno FIFA ${dataKr(o.od)}–${dataKr(o.do)}`);
}

/** Kraje grające w danym okresie w turnieju finałowym kadr A (MŚ, EURO, Copa, PNA, Puchar Azji, Złoty Puchar, OFC). */
function turniejeKadrA(sw: StanSwiata, od: string, doD: string): Set<string> {
  const out = new Set<string>();
  for (const e of Object.values(sw.edycje)) if (e.kat === "A" && (e.def === "turniej" || e.def === "goldcup") && !e.par?.zwol && e.par?.start && e.par.start <= plus(doD, 21) && (e.par.ko?.[e.par.ko.length - 1]?.[1] ?? "") >= od) for (const g of e.grupy) for (const k of g.d) out.add(k);
  return out;
}
/** Powołania na turniej finałowy (lista 21 dni przed startem; zgrupowanie od 14 dni przed pierwszym meczem — w grze, orientacyjnie). */
export function powolajNaTurniej(s: StanGry, sw: StanSwiata, e: Edycja, cichy: boolean) {
  const start = e.par?.start; if (!start) return;
  const koniec = e.par?.ko?.[e.par.ko.length - 1]?.[1] ?? plus(start, 30);
  const ucz = new Set(e.grupy.flatMap((g) => g.d)); const r = losP(s, `turniej|${e.id}`);
  const nowe: Pow[] = []; const naKraj: Record<string, number> = {};
  for (const { z, kod } of kandydaci(s).sort((a, b) => b.z.umiej - a.z.umiej || a.z.id.localeCompare(b.z.id))) {
    if (!ucz.has(kod) || z.kontuzja > 1) continue;
    const pkt = sw.pkt[kod] ?? PO_KODZIE[kod].pkt0; const p = progPowolania(pkt, "A");
    if (z.umiej < p - 2 || !r.szansa(Math.max(0, Math.min(1, (z.umiej - p + 3) / 6))) || (naKraj[kod] ?? 0) >= 26) continue;
    naKraj[kod] = (naKraj[kod] ?? 0) + 1;
    nowe.push({ id: z.id, kraj: kod, kat: "A", od: plus(start, -14), do: plus(koniec, 1), ob: 1, mecze: [e.id] });
  }
  sw.powolania.push(...nowe);
  if (!cichy) wiadomoscKlubu(s, sw, nowe, `${e.nazwa}`);
}
/** Odpadnięcie z turnieju — powrót do klubu dzień po ostatnim meczu kraju. */
export function skrocTurniej(sw: StanSwiata, e: Edycja) {
  for (const p of sw.powolania) if (p.mecze?.includes(e.id)) {
    const ost = e.mecze.filter((m) => m.a === p.kraj || m.b === p.kraj).reduce((a, m) => (m.d > a ? m.d : a), "");
    const odpadl = e.stan === "koniec" || e.mecze.some((m) => m.ko && m.ga != null && (m.a === p.kraj || m.b === p.kraj) && zwyc(m) !== p.kraj && m.f !== "mecz o 3. miejsce" && !m.dw) || (e.awans && e.etap !== "grupy" && !e.awans.includes(p.kraj));
    if (odpadl && ost) p.do = plus(ost, podrozKadry(p.kraj).powrot);
  }
}
const zwyc = (m: { a: string; b: string; ga?: number; gb?: number; k?: [number, number] }) => (m.ga! > m.gb! ? m.a : m.ga! < m.gb! ? m.b : m.k ? (m.k[0] > m.k[1] ? m.a : m.b) : undefined);

function wiadomoscKlubu(s: StanGry, sw: StanSwiata, nowe: Pow[], co: string) {
  const moi = nowe.filter((p) => s.zawodnicy[p.id]?.klubId === s.mojKlub); if (!moi.length) return;
  const txt = moi.map((p) => { const z = s.zawodnicy[p.id]; const pod = podrozKadry(p.kraj); return `${imieINazwisko(z)} — ${nazwaKraju(p.kraj)}${p.kat === "A" ? "" : ` ${p.kat.replace("U", "U-")}`} (${pod.km.toLocaleString("pl-PL")} km${pod.strefy ? `, ${pod.strefy} h różnicy czasu` : ""})`; });
  const ob = moi.some((p) => p.ob); const mlodz = moi.some((p) => !p.ob);
  wiadS(s, sw, `Powołania do reprezentacji (${co}): ${txt.join("; ")}.${ob ? " Kadry A: obowiązek zwolnienia (przepisy FIFA) — zawodnicy opuszczają treningi i mecze klubu na czas zgrupowania." : ""}${mlodz ? " Kadry młodzieżowe: zwolnienie nieobowiązkowe — klub wyraził zgodę." : ""}`.trim(), true);
}

/** Powrót ze zgrupowania (dzień po `do`): mecze w kadrze, zmęczenie podróżą, ryzyko urazu, świadczenia dla klubu, prestiż. */
export function powrotyZKadr(s: StanGry, sw: StanSwiata, t: string, cichy: boolean) {
  const wroc = sw.powolania.filter((p) => plus(p.do, 1) === t); if (!wroc.length) return;
  const wiad: string[] = []; const kasa: Record<string, number> = {};
  for (const p of wroc) {
    const z = s.zawodnicy[p.id]; if (!z) continue;
    const r = losP(s, `powrot|${p.id}|${p.od}`); const pod = podrozKadry(p.kraj);
    // mecze kraju w czasie zgrupowania (świat gry)
    const mecze = Object.values(sw.edycje).filter((e) => e.kat === p.kat).flatMap((e) => e.mecze.filter((m) => (m.a === p.kraj || m.b === p.kraj) && m.d >= p.od && m.d <= p.do && m.ga != null).map((m) => ({ e, m })));
    const nMeczow = p.kat === "A" ? mecze.length : Math.max(mecze.length, 2);
    const sila = progPowolania(sw.pkt[p.kraj] ?? 1200, p.kat) + 4; const rola = z.umiej >= sila + 2 ? 0.9 : z.umiej >= sila - 1 ? 0.6 : 0.3;
    let zagral = 0, gole = 0;
    for (let i = 0; i < nMeczow; i++) if (r.szansa(rola)) { zagral++; if (r.szansa(z.poz === "NAP" ? 0.28 : z.poz === "POM" ? 0.1 : z.poz === "OBR" ? 0.04 : 0)) gole++; }
    p.dni = zIso(p.do) - zIso(p.od) + 1; let milowy = "";
    // zmęczenie: obciążenie meczowe + podróż (dystans i strefy czasowe — jet lag); ryzyko urazu rośnie z dystansem
    const zm = Math.round(zagral * 4 + pod.km / 2500 + pod.strefy * 1.2);
    z.kondycja = Math.max(40, (z.kondycja ?? 100) - zm);
    z.morale = Math.min(100, z.morale + (zagral ? 5 : 2));
    z.reprezentant = p.kat === "A" ? nazwaKraju(p.kraj) : `${nazwaKraju(p.kraj)} ${p.kat.replace("U", "U-")}`;
    if (p.kat === "A" && zagral) { const k = (z.kadraStat ??= { kraj: nazwaKraju(p.kraj), mecze: 0, gole: 0 }); if (k.kraj === nazwaKraju(p.kraj)) { const przed = k.mecze; k.mecze += zagral; k.gole += gole; if (!przed) k.debiut = p.od; milowy = kamienMilowy(przed, k.mecze); } }
    if (zapiszDorobek(z, p, mecze.slice(0, zagral), zagral, gole) && !milowy) milowy = p.kat === "A" ? "debiut w reprezentacji" : `debiut w kadrze ${p.kat.replace("U", "U-")}`; // historia kariery: wszystkie kategorie, debiut z rywalem, turnieje
    let uraz = "";
    if (zagral && r.szansa(0.025 * zagral * (1 + pod.strefy / 12))) { const t2 = r.wazone(TYPY_URAZOW.filter((x) => x.lekki || x.dni[1] <= 42), (x) => x.waga)!; const dni = r.int(t2.dni[0], t2.dni[1]); nadajUraz(s, z, t2.typ, dni); uraz = `${t2.typ}, ok. ${dni} dni`; }
    // świadczenia dla klubu (tylko kadry A; Polaków rozlicza generator PZPN)
    if (p.ob && z.klubId && s.kluby[z.klubId]) {
      const msT = p.mecze?.some((id) => /^ms\d/.test(id)); const euroT = p.mecze?.some((id) => /^euro\d/.test(id));
      const uefa = PO_KODZIE[p.kraj]?.konf === "UEFA";
      const elMs = mecze.filter(({ e }) => e.id.startsWith("elms")).length;
      const kw = msT ? p.dni * SWIADCZENIA.msDzien : euroT ? p.dni * SWIADCZENIA.euroDzien : uefa ? (mecze.some(({ e }) => /^(ln|eleuro|elms)/.test(e.id)) ? p.dni * SWIADCZENIA.uefaDzien : 0) : elMs * SWIADCZENIA.elMsMecz;
      if (kw > 0) { s.kluby[z.klubId].kasa += kw; kasa[z.klubId] = (kasa[z.klubId] ?? 0) + kw; }
    }
    if (z.klubId === s.mojKlub) wiad.push(`${imieINazwisko(z)} (${nazwaKraju(p.kraj)}${p.kat === "A" ? "" : ` ${p.kat.replace("U", "U-")}`}: ${zagral ? `${odm(zagral, "mecz", "mecze", "meczów")}${gole ? `, ${odm(gole, "gol", "gole", "goli")}` : ""}` : "bez występu"}${milowy ? `, ${milowy.toUpperCase()}` : ""}${zm > 0 ? `; zmęczenie −${zm}` : ""}${uraz ? `; uraz: ${uraz}` : ""})`);
  }
  if (!cichy && wiad.length) {
    const k = kasa[s.mojKlub];
    wiadS(s, sw, `Powrót z kadr narodowych: ${wiad.join("; ")}.${k ? ` Świadczenia dla klubu (program FIFA/UEFA „Club Benefits”): ${Math.round(k).toLocaleString("pl-PL")} zł.` : ""}`, true);
  }
  // porządek: stare powołania (po 400 dniach)
  if (sw.powolania.length > 400) sw.powolania = sw.powolania.filter((p) => zIso(p.do) > zIso(t) - 400);
}

/** Dzień powołań (z dnia świata): ogłoszenie na okno (10 dni przed), na turniej (21 dni przed), powroty, skracanie turniejów. */
export function powolaniaDnia(s: StanGry, sw: StanSwiata, t: string, cichy: boolean) {
  const rok = Number(t.slice(0, 4));
  for (const o of [...okna(rok), ...okna(rok + 1)]) if (plus(o.od, -10) === t) powolajNaOkno(s, sw, o, cichy);
  for (const e of Object.values(sw.edycje)) {
    if (e.kat !== "A" || (e.def !== "turniej" && e.def !== "goldcup") || !e.par?.start) continue;
    if (e.par.zwol) continue; // turniej poza kalendarzem FIFA (kluby nie muszą zwalniać) albo tylko dla lig krajowych (CHAN)
    if (plus(e.par.start, -21) === t) powolajNaTurniej(s, sw, e, cichy);
    if (e.par.start <= t) skrocTurniej(sw, e);
  }
  powrotyZKadr(s, sw, t, cichy);
}

// ——— przerwy ligowe: wniosek o przełożenie meczu (I, II, III liga) ———
/** Art. 18 regulaminów 1., 2. i 3. ligi PZPN 2026/27: powołanie co najmniej jednego zawodnika do reprezentacji na mecz w oficjalnym
 *  terminie FIFA może być podstawą wniosku o przełożenie; decyduje organ prowadzący (DRK PZPN), nie ma obowiązku zgody.
 *  Ekstraklasa w oknach nie gra (kalendarz.ts: przerwyFifa) — wniosek zbędny. Zgoda → mecz w terminie rezerwowym
 *  (jak przełożenie z powodu aury w sezon.ts: zaległość), powołani zagrają po powrocie. Wołane z sezon.ts po naKadrzePrzedSkladem. */
export function wniosekOPrzelozenie(s: StanGry, dataMeczu: Date): void {
  try { powolaniWInnychKlubach(s); } catch { /* tylko AI — błąd nie psuje kolejki */ }
  const k = s.kluby?.[s.mojKlub]; if (!k || k.poziom < 2 || k.poziom > 4) return;
  const t = `${dataMeczu.getFullYear()}-${String(dataMeczu.getMonth() + 1).padStart(2, "0")}-${String(dataMeczu.getDate()).padStart(2, "0")}`;
  const ok = okna(dataMeczu.getFullYear()).find((o) => t >= o.od && t <= o.do); if (!ok) return;
  const pow = powolaniNaDzien(s, t).filter((p) => p.obowiazkowe && !p.rezerwowy && !p.zwolniony && s.zawodnicy[p.zawodnikId]?.klubId === s.mojKlub);
  if (!pow.length) return;
  const sw = stanSwiata(s); const klucz = `${t}|${s.kolejka}`;
  if ((sw.wnioski ??= []).some((w) => w.mecz === klucz)) return;
  const r = rng(`swiat-wniosek|${ziarno(s)}|${klucz}`);
  const zgoda = r.szansa(pow.length >= 3 ? 0.85 : pow.length === 2 ? 0.6 : 0.35);
  sw.wnioski.push({ data: t, mecz: klucz, ile: pow.length, zgoda }); if (sw.wnioski.length > 30) sw.wnioski = sw.wnioski.slice(-30);
  const nazwy = pow.map((p) => `${s.zawodnicy[p.zawodnikId].nazwisko} (${p.kraj})`).join(", ");
  zapiszPrzelozenie(s, { powod: "kadra", organ: "organ prowadzący rozgrywki (PZPN)", opis: `powołani do reprezentacji: ${nazwy}`, zgoda }); // P95
  if (zgoda) {
    for (const p of pow) if (/^powołanie/.test(s.niedostepni[p.zawodnikId] ?? "")) delete s.niedostepni[p.zawodnikId];
    (s as { zaleglosc?: number }).zaleglosc = ((s as { zaleglosc?: number }).zaleglosc ?? 0) + 1;
    wiadS(s, sw, `Wniosek o przełożenie meczu (powołani: ${nazwy}) — organ prowadzący rozgrywki WYRAZIŁ ZGODĘ. Mecz w terminie rezerwowym, reprezentanci zagrają po powrocie ze zgrupowania.`, true);
  } else wiadS(s, sw, `Wniosek o przełożenie meczu (powołani: ${nazwy}) — organ prowadzący rozgrywki ODMÓWIŁ (zgoda nie jest obowiązkowa). Gracie bez reprezentantów.`, true);
}

/** Zawodnicy KLUBÓW AI powołani (PZPN i inne federacje, obowiązkowo) w dniu meczu swojej ligi — niedostępni (s.niedostepni jest
 *  zerowane przed każdą kolejką; skład AI dobiera autoSklad → dostepny). Data meczu — z kalendarza szczebla danej ligi
 *  (Ekstraklasa ma przerwy w oknach FIFA, niższe ligi grają). Twój klub — generator PZPN (naKadrzePrzedSkladem). */
export function powolaniWInnychKlubach(s: StanGry) {
  const pd: Record<string, Set<string>> = {};
  for (const l of s.ligi) {
    if (!l.terminarz?.length || s.kolejka >= l.terminarz.length) continue;
    const d = dateKolejki(s.sezon, l.terminarz.length, s.kolejka, kalendarzSzczebla(l.nazwa, l.poziom));
    const t = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    if (!okna(d.getFullYear()).some((o) => t >= o.od && t <= o.do) && !turniejTrwa(s, t)) continue;
    const ids = (pd[t] ??= new Set(powolaniNaDzien(s, t).filter((p) => !p.rezerwowy && !p.zwolniony && (p.obowiazkowe || p.zrodlo === "swiat")).map((p) => p.zawodnikId)));
    for (const kid of l.kluby) { if (kid === s.mojKlub) continue; for (const id of s.kluby[kid]?.zawodnicy ?? []) if (ids.has(id)) s.niedostepni[id] = "powołanie do reprezentacji"; }
  }
}
const turniejTrwa = (s: StanGry, t: string) => !!(s as StanGry & { swiatReprezentacji?: StanSwiata }).swiatReprezentacji?.powolania.some((p) => p.mecze && t >= p.od && t <= p.do);
