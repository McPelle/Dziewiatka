// Puchar Polski na szczeblu ZPN (16 województw) — etap I w podokręgach/strefach/delegaturach albo jedna drabinka,
// warstwy wejścia klas (od najniższej), kwoty awansu z podokręgów, etap II z nazwami rund z regulaminu, gospodarz — niższa klasa,
// dogrywka/karne wg regulaminu, walkowery, drużyny niezrzeszone i rezerwy. Regulaminy: engine/ppZpn.ts (PP_ZPN, z konfigów województw).
import { losujPary } from "./losowanie";
import { dostawcaKadr } from "./kadry";
import { ZPN, type KodZpn } from "../zpn";
import { kwotaOkregu } from "../ppZpn";
import { nagrodyZpnKod } from "../../data/nagrodyZpn";
import { PREMIE_PP_CENTRALNY } from "../../data/nagrodyCentralne";
import type { StanGry } from "../types";
import { datyRundZpn } from "./terminy";
import { druzynyWojewodztwa, niezrzeszeni, zgloszona, regZpn, rng, zagraj, gospodarz, iso } from "./model";
import { ZRODLA_PP_ZPN, REG_PZPN } from "./zrodla";
import type { Druzyna, MeczPuch, Rozgrywki, RundaPuch } from "./typy";

const RZ = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
const NEUTRALNY_FINAL = new Set(["DOL", "MAZ", "WLKP"]); // finał na obiekcie wyznaczonym przez związek (zrodla.ts)

function tasuj<T>(a: T[], r: () => number): T[] { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; }

interface Plan { nazwa: string; wchodza: Druzyna[]; graja: [Druzyna, Druzyna][]; wolni: Druzyna[] }
/** Losowanie rundy: przy rundzie „dopasowującej” (pole > kwota) grają najpierw najniższe klasy, reszta ma wolny los. */
function losuj(pole: Druzyna[], mecze: number, r: () => number): { graja: [Druzyna, Druzyna][]; wolni: Druzyna[] } {
  const kol = tasuj(pole, r).sort((a, b) => b.poziom - a.poziom);
  const los = losujPary(kol.slice(0, mecze * 2), r, { klasa: (d) => d.poziom }); // losowanie.ts — jeden koszyk, gospodarz niższa klasa
  return { graja: los.pary, wolni: [...kol.slice(mecze * 2), ...(los.wolny ? [los.wolny] : [])] };
}

export interface OpcjeWoj { obronca?: string; /** zamiast symulacji: mecze z drogi gracza (silnik gry) */ }

/** Pełny PP danego ZPN w sezonie `sezon` (zdobywca → STS PP w sezonie sezon+1). */
export function pucharWojewodzki(s: StanGry, kod: string, sezon: number, ziarno: number, o: OpcjeWoj = {}): Rozgrywki {
  const reg = regZpn(kod); const z = ZPN[kod as KodZpn];
  const wszystkie = druzynyWojewodztwa(s, kod);
  const uczestnicy = [...niezrzeszeni(kod, sezon, ziarno, wszystkie), ...wszystkie].filter((d) => zgloszona(s, kod, d, sezon));
  const kadra = dostawcaKadr(s, sezon); // rejestr występów drużyn tego samego klubu (rezerwy) — regulamin PP pkt 3
  const obronca = reg.obronca === "1/8" && o.obronca ? uczestnicy.find((d) => d.nazwa === o.obronca) : undefined;
  const warstwa = (d: Druzyna) => {
    if (reg.wejscieII?.includes(d.klasa as never)) return 99;
    const i = reg.warstwy.findIndex((w) => w.includes(d.klasa as never) || (d.klasa === "V" && w.includes("OKR") && !reg.warstwy.some((x) => x.includes("V"))));
    return i < 0 ? reg.warstwy.length - 1 : i;
  };
  const etapI = uczestnicy.filter((d) => d !== obronca && warstwa(d) < 99);
  const grupy = new Map<string, Druzyna[]>();
  for (const d of etapI) { const g = reg.etapI === "woj" ? "woj" : d.okreg ?? ""; grupy.set(g, [...(grupy.get(g) ?? []), d]); }

  // ——— etap I: plan każdej grupy (podokręg / strefa / drabinka wojewódzka) ———
  const plany = new Map<string, Plan[]>(); const awans: Druzyna[] = []; const podokregi: Rozgrywki["podokregi"] = [];
  const meczeGrupy = new Map<string, MeczPuch[][]>();
  for (const [g, lista] of [...grupy].sort((a, b) => a[0].localeCompare(b[0], "pl"))) {
    const kwota = reg.etapI === "woj" ? reg.rozmiarII ?? 16 : kwotaOkregu(reg, g);
    const r = rng(ziarno, "pp", kod, sezon, g);
    const war: Druzyna[][] = reg.warstwy.map(() => []); for (const d of lista) war[warstwa(d)].push(d);
    let alive: Druzyna[] = []; let w = 0; const plan: Plan[] = [];
    const nast = () => { while (w < war.length && !war[w].length) w++; };
    for (let guard = 0; guard < 30; guard++) {
      nast(); let wch: Druzyna[] = [];
      if (w < war.length) {
        const ost = w === war.length - 1;
        if (!(ost && reg.poznoPrzy && alive.length + war[w].length > reg.poznoPrzy && alive.length > 1)) { wch = war[w]; w++; nast(); }
      }
      const pole = [...alive, ...wch]; const dalej = w < war.length;
      if (!dalej && pole.length <= kwota) { alive = pole; break; }
      if (pole.length < 2) { alive = pole; if (!dalej) break; continue; } // jedna drużyna czeka na kolejną warstwę
      const ile = dalej ? Math.floor(pole.length / 2) : Math.min(Math.floor(pole.length / 2), pole.length - kwota);
      const { graja, wolni } = losuj(pole, ile, r);
      plan.push({ nazwa: "", wchodza: wch, graja, wolni });
      alive = [...wolni, ...graja.map(([a]) => a)]; // tymczasowo — zwycięzców ustala symulacja niżej (zastępujemy po rozegraniu)
      // rozegranie od razu (deterministyczne) — potrzebne do kolejnych losowań
      const nr = plan.length - 1; const mecze: MeczPuch[] = [];
      for (const [d, gs] of graja) mecze.push(zagraj(`${kod}|${sezon}|${g}|${nr}|${d.klucz}|${gs.klucz}`, d, gs, "", { dogrywka: reg.dogI, ziarno, walkowery: true, kadra }));
      const zw = new Set(mecze.map((m) => m.zwyciezca));
      alive = [...wolni, ...graja.flat().filter((x) => zw.has(x.klucz))];
      (meczeGrupy.get(g) ?? meczeGrupy.set(g, []).get(g)!).push(mecze);
    }
    // nazwy rund: prefiksy z regulaminu (LZPN, WMZPN), finały podokręgu (kwota 1), inaczej numeracja
    let pref: string | undefined; const lic = new Map<string, number>();
    plan.forEach((p, i) => {
      const nowy = reg.prefiksy?.find(([kl]) => p.wchodza.some((d) => kl.includes(d.klasa as never)))?.[1]; if (nowy) pref = nowy;
      const pole = p.graja.length * 2 + p.wolni.length; const ostWej = plan.reduce((m, q, j) => (q.wchodza.length ? j : m), 0);
      if (pref) { const n = (lic.get(pref) ?? 0) + 1; lic.set(pref, n); p.nazwa = n === 1 ? pref : `${pref} — ${n}. etap`; }
      else if (kwota === 1 && pole <= 16 && i >= ostWej) p.nazwa = pole <= 2 ? "Finał" : pole <= 4 ? "Półfinał" : pole <= 8 ? "Ćwierćfinał" : "1/8 finału";
      else p.nazwa = `${RZ[i] ?? i + 1} runda`;
    });
    plany.set(g, plan); awans.push(...alive);
    if (reg.etapI === "podokreg" && kwota === 1) {
      const fin = meczeGrupy.get(g)?.at(-1)?.[0]; const zw = alive[0];
      const nag = nagrodyZpnKod(kod)?.podokregi?.find((p) => new RegExp(p.wzor, "i").test(g));
      podokregi.push({ okreg: g || "—", zwyciezca: zw?.nazwa, finalista: fin ? (fin.zwyciezca === fin.dom.klucz ? fin.gosc.nazwa : fin.dom.nazwa) : undefined, nazwa: nag?.nazwa ?? `Puchar Polski ${reg.nazwaEtapuI.split(" (")[0]} — ${g}` });
    }
  }
  // ——— etap II (wojewódzki) ———
  const odII = uczestnicy.filter((d) => warstwa(d) === 99);
  let pole = [...awans, ...odII, ...(obronca ? [obronca] : [])];
  const cel = 2 ** reg.rundyII.length;
  let elim = 0; for (let n = pole.length; n > cel; n -= Math.min(Math.floor(n / 2), n - cel)) elim++;
  const ileI = Math.max(0, ...[...plany.values()].map((p) => p.length));
  const daty = datyRundZpn(kod, sezon, ileI, elim + reg.rundyII.length).map(iso);
  const rundy: RundaPuch[] = [];
  // rundy etapu I z datami (grupy wyrównane do końca etapu — finały podokręgów w jednym terminie)
  for (let i = 0; i < ileI; i++) {
    for (const [g, plan] of plany) {
      const j = i - (ileI - plan.length); if (j < 0) continue; const p = plan[j];
      const mecze = (meczeGrupy.get(g)?.[j] ?? []).map((m) => ({ ...m, data: daty[i] }));
      rundy.push({ nazwa: p.nazwa, etap: reg.etapI === "woj" ? "woj" : "podokreg", okreg: reg.etapI === "woj" ? undefined : g, data: daty[i], wchodza: p.wchodza.map((d) => d.klucz), wolnyLos: p.wolni.map((d) => d.klucz), mecze, dogrywka: reg.dogI });
    }
  }
  const r2 = rng(ziarno, "pp2", kod, sezon);
  const nazwyII = [...Array.from({ length: elim }, (_, i) => `Runda eliminacyjna etapu wojewódzkiego${elim > 1 ? ` ${RZ[i]}` : ""}`), ...reg.rundyII];
  let finalista: Druzyna | undefined;
  nazwyII.forEach((nazwa, k) => {
    const nr = k - elim; const final = k === nazwyII.length - 1;
    const mecze = k < elim ? Math.min(Math.floor(pole.length / 2), pole.length - cel) : Math.max(0, pole.length - 2 ** (reg.rundyII.length - nr - 1));
    if (pole.length < 2) return;
    const { graja, wolni } = losuj(pole, Math.min(mecze, Math.floor(pole.length / 2)), r2);
    const dog = nr >= 0 && nr >= reg.dogIIod || (reg.dogIIod === 0 && k < elim);
    const neutr = final && NEUTRALNY_FINAL.has(kod);
    const wyn = graja.map(([d, g]) => zagraj(`${kod}|${sezon}|II|${k}|${d.klucz}|${g.klucz}`, d, g, daty[ileI + k], { dogrywka: dog, ziarno, kadra, neutralny: neutr, obiekt: neutr ? "stadion wyznaczony przez Zarząd związku" : undefined }));
    if (final) for (const m of wyn) m.widzowie = Math.round(m.widzowie * 2.5 / 10) * 10;
    const zw = new Set(wyn.map((m) => m.zwyciezca));
    rundy.push({ nazwa, etap: "woj", data: daty[ileI + k], wchodza: k === 0 ? [...odII, ...(obronca ? [obronca] : [])].map((d) => d.klucz) : [], wolnyLos: wolni.map((d) => d.klucz), mecze: wyn, dogrywka: dog });
    if (final && wyn[0]) finalista = wyn[0].zwyciezca === wyn[0].dom.klucz ? wyn[0].gosc : wyn[0].dom;
    pole = [...wolni, ...graja.flat().filter((x) => zw.has(x.klucz))];
  });
  const nag = nagrodyZpnKod(kod)?.pucharWoj;
  const nazwaP = nag?.nazwa ?? z?.pucharKrotki ?? `Puchar Polski na szczeblu ${z?.dop ?? kod}`;
  return {
    kod, nazwa: nazwaP, organizator: z?.mian ?? kod, logo: nazwaP, rundy, zwyciezca: pole.length === 1 ? pole[0] : undefined, finalista, uczestnikow: uczestnicy.length, podokregi,
    zasady: zasadyWoj(kod),
    zrodla: [...(ZRODLA_PP_ZPN[kod] ?? []), REG_PZPN],
    nagrody: [
      { za: "zdobywca", kwota: nag?.premiaZwyciezca ?? PREMIE_PP_CENTRALNY.zdobywcaWzpn, rzecz: nag?.trofeumOpis },
      { za: "finalista", kwota: nag?.premiaFinalista ?? PREMIE_PP_CENTRALNY.finalistaWzpn, rzecz: nag?.inneFinalista ?? (nag?.medaleFinalista ? "medale" : undefined) },
      ...(nag?.premiaPolfinalista ? [{ za: "półfinalista", kwota: nag.premiaPolfinalista }] : []),
      { za: "awans", rzecz: "zdobywca gra w STS Pucharze Polski (szczebel centralny) w następnym sezonie — od I rundy, zawsze u siebie (regulamin PZPN pkt 5.2a)" },
    ],
  };
}

/** Zasady PP danego ZPN w punktach (do ekranu zasad). */
export function zasadyWoj(kod: string): string[] {
  const r = regZpn(kod); const z = ZPN[kod as KodZpn];
  const dog = r.dogI ? "w każdym meczu dogrywka 2×15, potem karne" : r.dogIIod >= 99 ? "zawsze od razu rzuty karne (bez dogrywki)" : r.dogIIod === 0 ? "etap I — od razu karne; etap wojewódzki — dogrywka i karne" : `do rundy „${r.rundyII[r.dogIIod - 1] ?? r.rundyII[0]}” od razu karne, od „${r.rundyII[r.dogIIod] ?? "Finał"}” dogrywka 2×15 i karne`;
  return [
    `Obowiązkowo: ${r.obow.join(", ")}${r.dobr.length ? `; dobrowolnie (zgłoszenie): ${r.dobr.join(", ")}` : ""}${r.nz ? "; dopuszczone drużyny niezrzeszone" : ""}. Drużyny rezerw (II zespoły) grają na równi z innymi.`,
    "Kilka drużyn jednego klubu (I zespół i rezerwy): zawodnik, który wystąpił w jednej z nich, nie gra w meczach drugiej; po odpadnięciu jednej drużyny najwyżej 3 jej zawodników może zagrać w tej, która przeszła dalej (jak w regulaminie PZPN).",
    `Etap I: ${r.nazwaEtapuI}${r.kwoty ? ` — awans: ${Object.entries(r.kwoty).map(([o, n]) => `${o} ${n}`).join(", ")}` : r.etapI === "podokreg" ? " — z każdego okręgu 1 drużyna" : ""}. Klasy wchodzą warstwami: ${r.warstwy.map((w) => w.join("+")).join(" → ")}${r.wejscieII?.length ? `; ${r.wejscieII.join(", ")} od etapu wojewódzkiego` : ""}${r.obronca === "1/8" ? "; obrońca trofeum od 1/8" : ""}.`,
    `Etap wojewódzki: ${r.rundyII.join(" → ")}. Gospodarzem jest drużyna niższej klasy, przy równych — wylosowana jako pierwsza.`,
    `Rozstrzygnięcie: ${dog}. Wymiany: ${r.zmiany ?? z?.zmiany.IV ?? 5} zawodników.`,
    `Kartki: osobna ewidencja pucharowa (2. ŻK — 1 mecz pauzy, 4. — ${kod === "WM" ? 1 : 2}); żółte z etapu ZPN anulowane po awansie do szczebla centralnego, kary za czerwone przechodzą (regulamin PZPN pkt 12.6–12.7).`,
    "Walkower (drużyna nie stawiła się): 3:0 dla rywala, kara wg regulaminu związku; wycofanie zgłoszenia przed meczem — bez kary (WMZPN: kara wg klasy).",
  ];
}
