// STS Puchar Polski — szczebel centralny wg Regulaminu PP 2026/27 (uchwała PZPN VI/79, zrodla.ts REG_PZPN):
// • runda wstępna: 18 drużyn 2. ligi + miejsca 15–18 1. ligi (tabele POPRZEDNIEGO sezonu), stały schemat par (pkt 4.2), gospodarz — pierwszy w parze;
// • I runda: zwycięzcy wstępnej + 16 zdobywców PP ZPN + 1. liga 1–14 + Ekstraklasa, bez 5 drużyn grających w pucharach UEFA;
//   losowanie z dwóch koszyków (zdobywcy PP ZPN dostają rywali z koszyka II), zdobywca PP ZPN zawsze gospodarzem (pkt 5.2a, 11.2);
// • 1/16: 27 zwycięzców + 5 drużyn UEFA, jeden koszyk; od I rundy gospodarz — drużyna z niższej klasy (sezon bieżący), równe — pierwsza wylosowana;
// • finał 2 maja na PGE Narodowym, formalny gospodarz — zwycięzca pierwszej pary półfinałowej (pkt 10.2–10.3);
// • remis → dogrywka 2×15 i karne (12.1); 5 zmian, szósta w dogrywce (12.2); kartki 12.4–12.10; nagrody 14.1–14.5.
// • łatka 1.6.5: drużyny UEFA = polskie drużyny z generatora pucharów europejskich (lista dostępu dla miejsca Polski); przy innej liczbie
//   niż 5 runda wstępna obejmuje u+6 par (2025/26, 4 drużyny UEFA: miejsca 17–18 1. ligi — regulamin PZPN 2025/26), a 1/16 ma zawsze 32 drużyny.
import { losujPary } from "./losowanie";
import { dostawcaKadr } from "./kadry";
import { tabeleArchiwum, pucharyWojewodztwa } from "../../data/archiwum/index";
import { PREMIE_PP_CENTRALNY } from "../../data/nagrodyCentralne";
import { ZPN, type KodZpn } from "../zpn";
import { rokJesieni } from "../kalendarz";
import type { StanGry } from "../types";
import { oknaSts, RUNDY_STS } from "./terminy";
import { rng, zagraj, gospodarz, iso, silaDruzyny, jestRezerwaNazwa, KODY_ZPN, kodWoj } from "./model";
import { wojKlubu } from "../regiony";
import { REG_PZPN, REG_PZPN_2526, TERMINARZ_PZPN, TV_2627, WYNIKI_PP_2627 } from "./zrodla";
import type { Druzyna, KlasaPuch, MeczPuch, Rozgrywki, RundaPuch } from "./typy";

const KL: KlasaPuch[] = ["E", "1L", "2L", "III", "IV", "V", "OKR", "A", "B", "C"];
/** Drużyna z nazwy: klub świata gry (id, aktualny poziom) albo spoza świata (poziom z podpowiedzi). */
export function druzynaZNazwy(s: StanGry, nazwa: string, poziomDomyslny: number, miasto = ""): Druzyna {
  const k = Object.values(s.kluby).find((x) => x.nazwa === nazwa && !x.pozaLiga);
  const poziom = k && !k.pozaPiramida ? k.poziom : poziomDomyslny;
  const woj = k ? wojKlubu(k) : wojKlubu({ nazwa, miasto });
  return { klucz: k?.id ?? `n:${nazwa}`, id: k?.id, nazwa, miasto: k?.miasto ?? miasto, woj, kod: kodWoj(woj), poziom, klasa: KL[Math.min(9, poziom - 1)], rezerwa: !!k?.rezerwaDla || jestRezerwaNazwa(nazwa), sila: silaDruzyny(nazwa, poziom) };
}
const zKlubu = (s: StanGry, id: string): Druzyna => druzynaZNazwy(s, s.kluby[id].nazwa, s.kluby[id].poziom, s.kluby[id].miasto);

/** Tabele końcowe POPRZEDNIEGO sezonu (Ekstraklasa, 1. i 2. liga) — 2026/27: prawdziwe tabele 2025/26 (archiwum 90minut.pl). */
export function tabelePoprzednie(s: StanGry, sezon: number): { e: Druzyna[]; l1: Druzyna[]; l2: Druzyna[] } {
  const r = rokJesieni(sezon);
  const pp = (s as unknown as { _ppPoprz?: { e: string[]; l1: string[]; l2: string[]; sezon: number } })._ppPoprz;
  if (pp && rokJesieni(pp.sezon) === r - 1 && pp.e.length) { const f = (a: string[]) => a.filter((id) => s.kluby[id]).map((id) => zKlubu(s, id)); return { e: f(pp.e), l1: f(pp.l1), l2: f(pp.l2) }; }
  const arch = tabeleArchiwum("centralne", r - 1);
  const g = (p: number, dom: number) => (arch.find((x) => x.poziom === p)?.wiersze ?? []).sort((a, b) => a.miejsce - b.miejsce).map((w) => druzynaZNazwy(s, w.klubGry ?? w.nazwa.replace(/ \(.*\)$/, ""), dom));
  if (arch.length >= 3) return { e: g(1, 1), l1: g(2, 2), l2: g(3, 3) };
  const po = (p: number) => [...(s.ligi[p - 1]?.kluby ?? [])].filter((id) => s.kluby[id]).sort((a, b) => (s.kluby[b].renoma ?? 0) - (s.kluby[a].renoma ?? 0)).map((id) => zKlubu(s, id));
  return { e: po(1), l1: po(2), l2: po(3) };
}

/** 16 zdobywców PP ZPN z sezonu `sezon-1`: 2026/27 — prawdziwi zdobywcy 2025/26 (archiwum), dalej — zapis gry / symulacja. */
export function zdobywcyZpnArchiwum(s: StanGry, sezon: number): Druzyna[] | null {
  const r = rokJesieni(sezon) - 1; const out: Druzyna[] = [];
  for (const kod of KODY_ZPN) {
    const p = pucharyWojewodztwa(ZPN[kod].woj).find((x) => x.rok === r); if (!p) return null;
    // klub gracza bez kwalifikacji w grze (zaczyna karierę w PP ZPN) — jego miejsce zajmuje finalista
    const nazwa = s.kluby[s.mojKlub]?.nazwa === p.zwyciezca && s.kwalifikacjaPP !== sezon ? p.finalista : p.zwyciezca;
    const d = druzynaZNazwy(s, nazwa, 4); d.kod = kod; d.woj = ZPN[kod].woj; out.push(d);
  }
  return out;
}

/** Drużyny w pucharach UEFA (wchodzą od 1/16) bez danych generatora UEFA: zdobywca PP i kolejne miejsca Ekstraklasy do `ile`
 *  (lista dostępu 2026/27 — 5 miejsc; awaryjnie, gdy silnik pucharów europejskich nie jest załadowany). */
export function druzynyUefa(e: Druzyna[], zdobywcaPP?: Druzyna, ile = 5): Druzyna[] {
  const out: Druzyna[] = zdobywcaPP ? [zdobywcaPP] : [];
  for (const d of e) { if (out.length >= ile) break; if (!out.some((x) => x.nazwa === d.nazwa)) out.push(d); }
  return out;
}
/** Łatka 1.6.5: polskie drużyny w pucharach UEFA sezonu wg generatora pucharów europejskich (s.uefa.przydzialPL — lista dostępu
 *  dla miejsca Polski w rankingu, licencje, przesunięcia, obrońcy tytułów; minione sezony — archiwum s.uefaHist).
 *  undefined — sezon UEFA jeszcze nie utworzony (wtedy druzynyUefa). */
export function polskieDruzynyUefa(s: StanGry, sezon: number): string[] | undefined {
  const r = rokJesieni(sezon); const sz = s.uefa;
  if (sz && sz.rok === r && !sz.pozno && sz.przydzialPL?.length) return sz.przydzialPL.map((p) => p.nazwa);
  const h = s.uefaHist?.polska?.[r]?.druzyny; return h?.length ? h.map((d) => d.nazwa) : undefined;
}

export interface SkladSts { wstepna: [Druzyna, Druzyna][]; pierwsza: Druzyna[]; zpn: Druzyna[]; uefa: Druzyna[] }
/** Ilu drużyn 1. ligi (z dołu tabeli) gra w rundzie wstępnej przy `u` drużynach w pucharach UEFA — tak, by 1/16 miała 32 drużyny:
 *  2026/27 (5 drużyn UEFA): miejsca 15–18 (4); 2025/26 (4 drużyny UEFA): miejsca 17–18 (2) — oba wg regulaminów PZPN; inne liczby — model. */
export const ile1LwWstepnej = (u: number, n2 = 18) => Math.max(0, Math.min(18, 2 * (u + 6) - n2)); // u + 6 par wstępnej: (x + n2) / 2
/** Skład STS PP sezonu wg pkt 2.2, 4.1–4.2, 5.1, 6.1 regulaminu. `uefaNazwy` — polskie drużyny w pucharach UEFA (generator UEFA). */
export function skladSts(s: StanGry, sezon: number, zpn: Druzyna[], zdobywcaPPpoprz?: string, uefaNazwy = polskieDruzynyUefa(s, sezon)): SkladSts {
  const t = tabelePoprzednie(s, sezon);
  const ppZw = zdobywcaPPpoprz ? [...t.e, ...t.l1, ...t.l2].find((d) => d.nazwa === zdobywcaPPpoprz) ?? druzynaZNazwy(s, zdobywcaPPpoprz, 2) : rokJesieni(sezon) === 2026 ? t.e.find((d) => d.nazwa === "Górnik Zabrze") : undefined;
  const uefa = uefaNazwy?.length ? uefaNazwy.map((n) => [...t.e, ...t.l1, ...t.l2].find((d) => d.nazwa === n) ?? (ppZw?.nazwa === n ? ppZw : druzynaZNazwy(s, n, 1))) : druzynyUefa(t.e, ppZw);
  const u = new Set(uefa.map((d) => d.nazwa));
  // schemat pkt 4.2 (2026/27): 15**–18*, 16**–17*, 17**–16*, 18**–15*, 1*–14*, 2*–13*, … 7*–8*  (** 1. liga, * 2. liga; gospodarz — pierwszy);
  // 2025/26 (4 drużyny UEFA): 17**–18*, 18**–17*, 1*–16*, … 8*–9* — ogólnie: x najniższych drużyn 1. ligi z x najniższymi 2. ligi, reszta 2. ligi „pierwszy z ostatnim”
  // drużyny grające w pucharach UEFA (np. zdobywca PP z 1. ligi) nie grają w rundzie wstępnej ani w I rundzie (pkt 5.1, 6.1)
  const l1 = t.l1.filter((d) => !u.has(d.nazwa)), l2 = t.l2.filter((d) => !u.has(d.nazwa)); const wst: [Druzyna, Druzyna][] = [];
  const x = ile1LwWstepnej(uefa.length, l2.length);
  if (t.l1.length >= 18 && t.l2.length >= 18 && l1.length >= x && l2.length >= x) {
    const n1 = l1.length, n2 = l2.length;
    for (let i = 0; i < x; i++) wst.push([l1[n1 - x + i], l2[n2 - 1 - i]]);
    const m = n2 - x; for (let i = 0; i < Math.floor(m / 2); i++) wst.push([l2[i], l2[m - 1 - i]]);
  }
  const wWst = new Set(wst.flat().map((d) => d.nazwa));
  const pierwsza = [...t.e, ...l1].filter((d) => !u.has(d.nazwa) && !wWst.has(d.nazwa));
  return { wstepna: wst, pierwsza, zpn, uefa };
}

const TV_STACJA = "Kanał Stadion";           // wymyślona stacja (generatorTransmisji/media.ts)
const STREAM = "Związkowa platforma wideo";   // wymyślona platforma streamingowa związku
/** Transmisje: I runda i 1/16 — 9 meczów w TV, reszta w streamie związku; od 1/8 wszystkie mecze w TV (źródło TV_2627). */
function transmisja(runda: number, nr: number, ile: number): string {
  if (runda === 0) return "streamy klubowe";
  if (runda >= 3) return TV_STACJA;
  return nr < Math.min(9, ile) ? TV_STACJA : STREAM;
}

/** Symulacja STS PP (deterministyczna). `zKariery` — mecze rozegrane już przez silnik gry (droga gracza): nazwa rundy → pary. */
export function stsPP(s: StanGry, sezon: number, ziarno: number, sklad: SkladSts): Rozgrywki {
  const okna = oknaSts(sezon); const dni = (i: number) => { const [a, b] = okna[i]; const out: string[] = []; for (const x = new Date(a); x <= b; x.setDate(x.getDate() + 1)) out.push(iso(x)); return out; };
  const rundy: RundaPuch[] = [];
  const kadra = dostawcaKadr(s, sezon); // jeden rejestr występów na całe rozgrywki (pkt 3 — kilka drużyn klubu)
  const gr = (i: number, pary: [Druzyna, Druzyna][], wchodza: Druzyna[], wolni: Druzyna[] = []): Druzyna[] => {
    const d = dni(i); const fin = i === 6;
    const mecze: MeczPuch[] = pary.map(([a, b], n) => {
      const m = zagraj(`STS|${sezon}|${i}|${a.klucz}|${b.klucz}`, a, b, d[n % d.length], { dogrywka: true, ziarno, kadra, neutralny: fin, obiekt: fin ? "PGE Narodowy, Warszawa" : undefined });
      m.transmisja = transmisja(i, n, pary.length);
      if (fin) m.widzowie = 44000 + Math.round(rng(ziarno, "fin", sezon)() * 9000 / 10) * 10; // finały 2023–2026: 44,7–51,2 tys. (encyklopedia)
      else if (i >= 4) m.widzowie = Math.round(m.widzowie * 1.8 / 10) * 10;
      return m;
    });
    rundy.push({ nazwa: RUNDY_STS[i], etap: "centralny", data: d[0], daty: d, wchodza: wchodza.map((x) => x.klucz), wolnyLos: wolni.map((x) => x.klucz), mecze, dogrywka: true });
    const zw = new Set(mecze.map((m) => m.zwyciezca));
    return [...wolni, ...pary.flat().filter((x) => zw.has(x.klucz))];
  };
  // runda wstępna (schemat stały)
  const poWst = gr(0, sklad.wstepna, sklad.wstepna.flat());
  // I runda — koszyk I (zdobywcy PP ZPN, gospodarze) + koszyk II
  const r1 = rng(ziarno, "sts1", sezon);
  const zpnK = new Set(sklad.zpn.map((d) => d.klucz)); const klasa = (d: Druzyna) => d.poziom;
  const los1 = losujPary([...sklad.zpn, ...poWst, ...sklad.pierwsza], r1, { klasa, koszykI: (d) => zpnK.has(d.klucz) }); // losowanie.ts — ten sam kod co w silniku gry
  let pole = gr(1, los1.pary, [...sklad.zpn, ...sklad.pierwsza], los1.wolny ? [los1.wolny] : []);
  pole = [...pole, ...sklad.uefa];
  for (let i = 2; i <= 6 && pole.length >= 2; i++) {
    const r = rng(ziarno, "sts", sezon, i); const los = losujPary(pole, r, { klasa, final: i === 6 }); const pary = los.pary;
    if (i === 6) { const pf = rundy[5]?.mecze[0]; const gosp = pf ? pf.zwyciezca : undefined; if (pary[0] && gosp && pary[0][1].klucz === gosp) pary[0] = [pary[0][1], pary[0][0]]; } // formalny gospodarz finału (pkt 10.2)
    pole = gr(i, pary, i === 2 ? sklad.uefa : [], los.wolny ? [los.wolny] : []);
  }
  const fin = rundy[6]?.mecze[0];
  return {
    kod: "STS", nazwa: "STS Puchar Polski", organizator: "PZPN", logo: "STS Puchar Polski", rundy,
    zwyciezca: fin ? (fin.zwyciezca === fin.dom.klucz ? fin.dom : fin.gosc) : undefined, finalista: fin ? (fin.zwyciezca === fin.dom.klucz ? fin.gosc : fin.dom) : undefined,
    uczestnikow: sklad.wstepna.length * 2 + sklad.pierwsza.length + sklad.zpn.length + sklad.uefa.length,
    zasady: ZASADY_STS, zrodla: [REG_PZPN, ...(sklad.uefa.length !== 5 ? [REG_PZPN_2526] : []), TERMINARZ_PZPN, WYNIKI_PP_2627, TV_2627],
    nagrody: [
      { za: "zdobywca", kwota: PREMIE_PP_CENTRALNY.zdobywca, rzecz: "przechodni Puchar Polski + replika na własność + 40 medali; eliminacje Ligi Europy UEFA" },
      { za: "finalista", kwota: PREMIE_PP_CENTRALNY.finalista, rzecz: "40 medali" },
      ...[5, 4, 3, 2, 1].map((r) => ({ za: `przegrany: ${RUNDY_STS[r]}`, kwota: PREMIE_PP_CENTRALNY.przegranyWRundzie[r] })),
      { za: "zdobywca PP ZPN (start w I rundzie)", kwota: PREMIE_PP_CENTRALNY.zdobywcaWzpn }, { za: "finalista PP ZPN", kwota: PREMIE_PP_CENTRALNY.finalistaWzpn },
    ],
  };
}
function tasuj<T>(a: T[], r: () => number): T[] { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; }

export const ZASADY_STS = [
  "Szczebel centralny: 16 zdobywców PP ZPN z poprzedniego sezonu, 18 drużyn 2. ligi, 18 drużyn 1. ligi i 18 Ekstraklasy z poprzedniego sezonu (pkt 2.2).",
  "Runda wstępna: 2. liga + miejsca 15–18 1. ligi, pary wg stałego schematu (15.–18. z 1. ligi u siebie z 18.–15. z 2. ligi; 1.–7. z 2. ligi z 14.–8.) (pkt 4.1–4.3). Gdy Polska ma w pucharach UEFA inną liczbę drużyn niż 5, z 1. ligi do rundy wstępnej trafia tyle drużyn, by w 1/16 grały 32 (np. 4 drużyny UEFA → miejsca 17–18, jak w regulaminie 2025/26).",
  "I runda: losowanie z dwóch koszyków — zdobywcy PP ZPN dostają rywali z koszyka II i zawsze są gospodarzami; drużyny grające w pucharach UEFA (2026/27: 5) dołączają w 1/16 (pkt 5, 6.1, 11.2).",
  "Od 1/16 jeden koszyk; gospodarz — drużyna z niższej klasy w bieżącym sezonie, przy równych — wylosowana jako pierwsza (pkt 6.2–9.2).",
  "Drużyny tego samego klubu: zawodnik, który zagrał w jednej, nie może grać w innej; po odpadnięciu jednej drużyny najwyżej 3 jej zawodników może grać w tej, która przeszła dalej; I drużyna — ta z najwyższej klasy (pkt 3).",
  "Finał: 2 maja na PGE Narodowym w Warszawie; formalny gospodarz — zwycięzca pierwszej pary półfinałowej (pkt 10.2–10.3).",
  "Remis: dogrywka 2×15 min, potem rzuty karne (pkt 12.1). Wymiany: 5 zawodników, szósta tylko w dogrywce, w maks. 3 przerwach w grze (pkt 12.2).",
  "Kartki: 2. żółta — 1 mecz pauzy, 4. — 2 mecze, każda kolejna parzysta — 2 mecze; kary odbywane w pucharze; żółte zerowane po ćwierćfinałach; żółte z etapu ZPN anulowane (pkt 12.4–12.10).",
  "Nagrody netto: odpadnięcie w I rundzie 15 tys. zł, 1/16 — 45 tys., 1/8 — 90 tys., 1/4 — 190 tys., 1/2 — 380 tys., finalista 1 mln, zdobywca 5 mln zł; zdobywcy PP ZPN 50 tys., finaliści PP ZPN 25 tys. (pkt 14.3, 14.5).",
  "Zdobywca gra w eliminacjach Ligi Europy UEFA (miejsce wylicza generator pucharów europejskich). Mecze od I rundy filmowane, VAR wg decyzji PZPN (pkt 12.11c, 15.4).",
  "Rezygnacja z gry na szczeblu centralnym — brak prawa startu w 2 kolejnych edycjach (pkt 2.4). Rezerwy dopuszczone (pkt 3: zasady gry więcej niż jednej drużyny klubu).",
];
