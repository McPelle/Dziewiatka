// 2.1.20 (sesja 3) — źródło sceny meczu 3D (MeczGrany3D sesji 4) dla meczu hali / plaży: minuty silnika hali (minutaFP) i profil dyscypliny
// z prawdziwym obiektem gospodarza (profilDyscypliny3d → stadionFP). Bez Reacta (kontrole w Node).
import type { StanGry } from "../../engine/types";
import type { LigaFP, MeczFP } from "../../engine/futsalPlaza/typy";
import { pilkaFP } from "../../engine/pilki";
import { minutaFP, skladZastepczyFP } from "../../engine/futsalPlaza/minutaFP";
import { halaZRozstrzygnieciem, zRozstrzygnieciem } from "../mecz2/rozstrzygniecie";
import type { HalaSceny } from "../mecz3d/mostFP";
import type { ProfilSceny } from "../mecz3d/dyscyplinaSceny";
import { profilDyscypliny3d, wyjsciePlazyFP } from "./profilDyscypliny3d";
import type { Obiekt } from "./obiekt3dBudowa";
import { reklamyStrojuFP, umowyDruzynyFP } from "../../engine/futsalPlaza/umowy";
import { skladMeczowyFP } from "../../engine/futsalPlaza/skladyFP";
import type { SponsorzyStroju } from "../sponsorzyStroju";
import { decyzjeTicku } from "../../engine/aiZawodnika3d/decyzje";
import type { AiZewnetrzne } from "../mecz3d/rdzen/hakAI";
import { aiSedziowHaliDlaRdzenia } from "../../engine/aiSedziow3d";
import { RUCH_HALI, type DecyzjeSedziow, type Gest, type MigawkaSedziow } from "../../engine/aiSedziow3d";
import type { MinutaFP } from "../../engine/futsalPlaza/minutaFP";
import { odswiezLawkeFP, rezerwowiNaLawceFP } from "./lawkaFP";
import { strojeMeczuFP } from "./strojeFP";
import { obsadaFP } from "../../engine/futsalPlaza/sedziowie";
import type { FazaFP } from "../../engine/futsalPlaza/oprawaTV";
import { temperaturaPlazy } from "../../engine/futsalPlaza/nawierzchnia";

/** 2.1.24: ustawienie przy rzucie z 10 m (DFKSAF) z gotowego modułu AI hali (engine/aiZawodnika3d/hala — ustawSfgHali, Futsal Laws
 *  2025/26, Przepis 13: bez muru, pozostali za linią piłki ≥ 5 m i poza polem karnym, bramkarz ≥ 5 m) — tylko w przerwie przed rzutem
 *  („dfksaf” w migawce rdzenia); poza nią brak intencji = ruch rdzenia jak dotąd. */
export const aiRzutu10mFP = (s: StanGry): AiZewnetrzne => (mig) => (mig.przepis?.rodzaj === "dfksaf" && mig.dyscyplina === "futsal" ? decyzjeTicku(s, mig) : []);

/** 2.1.26 (oprawa 3D): zespół sędziowski hali / plaży z gotowego modułu AI sędziów (engine/aiSedziow3d/hala — aiSedziowHaliDlaRdzenia,
 *  G6-69: ustawienie diagonalne, gesty, gwizdek, sygnały przy stoliku) z obsadą meczu (futsalPlaza/sedziowie.obsadaFP — ci sami sędziowie co
 *  plansza sędziów i relacja): trzeci sędzia i mierzący czas tylko, gdy są w obsadzie. Stolik po stronie ławek (+z — hala3d / arena3d). */
export function aiSedziowMeczuFP(s: StanGry, L: LigaFP, kol: number, m: MeczFP) {
  let ob: { trzeci?: string; czas?: string } | undefined; try { const o = obsadaFP(s, L, kol, m.a, m.b); ob = { trzeci: o.trzeci, czas: o.czas }; } catch { ob = undefined; }
  return aiSedziowHaliDlaRdzenia(L.dysc, { obsada: ob, stronaStolika: 1 });
}

/** 2.2.0 (H25): chwile sygnałów sędziów w minucie sceny [s od startu minuty rdzenia] — MODEL GRY: scena nie zna sekundy zdarzenia
 *  w minucie (tryb skrótu skraca minutę do kilku sekund), więc time-out pokazuje się zaraz po starcie minuty, odliczanie 4 s po nim. */
export const SYGNALY_SEDZIOW_FP = { timeout: 0.5, odliczanie: 0.6, poTimeoucie: 3.2, wznowienie: 2.4 } as const;

/** 2.2.0 (H25 — time-out i 4 sekundy widoczne w meczu 3D): AI sędziów hali z minutami silnika (minutaFP: `timeouty` — wpisy relacji,
 *  FIFA Futsal Laws 2025/26, Przepis 7.3; `czterySekundy` — MeczFP.c4 z wyniku silnika). Do migawki sędziów dokłada
 *  `czasDlaDruzyny` (gotowy gest „futsalCzas” sędziego po stronie stolika i sygnał mierzącego czas — engine/aiSedziow3d/hala) i ścieżkę
 *  odliczania (gotowy gest „futsalOdliczanie” — ręka, palce), po odliczeniu gwizdek i wskazanie kierunku wznowienia dla rywala
 *  („sedziaWskazanie”; MODEL: silnik zapisuje tylko liczbę przekroczeń, nie rodzaj wznowienia). Tylko obraz: sędziowie nie dotykają
 *  piłki ani zawodników, bez losowania — sekwencja, gole i wynik minuty bez zmian. `minuta` woła źródło przy każdej minucie silnika. */
export function sygnalySedziowFP(baza: (m: MigawkaSedziow) => DecyzjeSedziow) {
  let nast: Pick<MinutaFP, "timeouty" | "czterySekundy"> | null = null, t0: number | undefined;
  let plan: { to?: { t: number; sd: 0 | 1 }; c4?: { od: number; sd: 0 | 1; kto?: string } } = {};
  return {
    minuta(w: Pick<MinutaFP, "timeouty" | "czterySekundy">) { nast = w; },
    ai(mig: MigawkaSedziow): DecyzjeSedziow {
      const start = (mig as MigawkaSedziow & { t0?: number }).t0 ?? 0, S = SYGNALY_SEDZIOW_FP;
      if (start !== t0) { // nowa minuta rdzenia: plan sygnałów z minuty silnika pobranej przed nią
        t0 = start; const w = nast; nast = null; plan = {};
        const to = w?.timeouty?.[0], c4 = w?.czterySekundy?.[0];
        if (to) plan.to = { t: start + S.timeout, sd: to.kto };
        if (c4) plan.c4 = { od: start + (to ? S.poTimeoucie : S.odliczanie), sd: c4.kto };
      }
      const k = mig.tryb === "skrot" ? 0.35 : 1, koniecLicz = plan.c4 ? plan.c4.od + RUCH_HALI.odliczanieOd + 4.6 * k : 0;
      const m: MigawkaSedziow = { ...mig,
        ...(plan.to && mig.t >= plan.to.t ? { czasDlaDruzyny: { t: plan.to.t, sd: plan.to.sd } } : {}),
        ...(plan.c4 && mig.t >= plan.c4.od && mig.t < koniecLicz ? { bramkarzZPilka: { od: plan.c4.od, sd: plan.c4.sd } } : {}) };
      const d = baza(m);
      if (plan.c4) {
        const lic = d.intencje.find((i) => i.gest?.klip === "futsalOdliczanie"); if (lic) plan.c4.kto = lic.id;
        const kto = plan.c4.kto ?? "S";
        if (mig.t >= koniecLicz && mig.t < koniecLicz + S.wznowienie * k) { // gwizdek i wskazanie: wznowienie dla rywala drużyny, która przekroczyła 4 s
          const kier = mig.druzyny.find((x) => x.sd === plan.c4!.sd)?.kier ?? 1, [bx, , bz] = mig.pilka.p;
          const gest: Gest = { klip: "sedziaWskazanie", od: koniecLicz, do: koniecLicz + S.wznowienie * k, kierunek: [bx - kier * 8, bz] };
          return { ...d, intencje: d.intencje.map((i) => (i.id === kto ? { ...i, gest, ...(mig.t - koniecLicz < 0.5 ? { gwizdek: { t: koniecLicz, rodzaj: "krotki" as const } } : {}), zadanie: "4 sekundy — wznowienie dla rywala" } : i)) };
        }
      }
      return d;
    },
  };
}

/** 2.1.27 (nagrania transmisji MŚ w piłce plażowej): bramkarz po paradzie zostaje na piasku na boku, zanim wstanie [s] — MODEL (bez źródła
 *  liczbowego; w transmisjach bramkarz zwykle leży chwilę po rzucie). Scena trzyma końcową klatkę klipu parady. */
export const LEZENIE_PO_PARADZIE_PLAZA = 1.4;
/** 2.1.27: godzina meczu plażowego dla światła sceny (słońce wysoko — krótkie, ostre cienie jak w transmisjach turniejów w środku dnia) —
 *  MODEL: silnik plaży nie podaje godzin meczów (terminarz ma tylko daty, rozgrywki.terminy); data — z terminarza ligi (L.terminy). */
export const GODZINA_MECZU_PLAZA = "13:00";
/** Termin meczu plaży dla pory dnia sceny (poraMeczu: data + godzina + miasto → słońce); hala — brak (pod dachem bez słońca).
 *  2.1.27 (G58: plaża to lato — kibice, rezerwowi i sędziowie bez kurtek, bluz i długich rękawów): z `s` także temperatura dnia meczu
 *  z silnika plaży (nawierzchnia.temperaturaPlazy — ta sama co relacja, upał i przerwy na napój: H43, P139; MODEL GRY: VI 20–30 °C,
 *  VII–VIII 24–36 °C) — dla doboru ubioru sceny (generator ubioru zawodników i sędziów, tłum). Scena nie zna klubu plaży w planie pogody
 *  (plan pogody 11 × 11 z klubu), więc bez niej ubiór szedł z zapasu miesiąca (16 °C — długie rękawy, rękawiczki). Losowanie — bez nowego:
 *  ten sam los „pogodaFP” z daty co dzień meczu. */
export function terminScenyFP(L: LigaFP, kol: number, s?: StanGry): { data: Date; godz: string; temp?: number } | undefined {
  if (L.dysc !== "plaza") return undefined;
  const d = L.terminy?.[kol]; const data = d ? new Date(`${d}T12:00:00`) : undefined;
  if (!data || Number.isNaN(data.getTime())) return undefined;
  let temp: number | undefined; try { temp = s && d ? temperaturaPlazy(s, d) : undefined; } catch { temp = undefined; }
  return { data, godz: GODZINA_MECZU_PLAZA, ...(temp != null ? { temp } : {}) };
}

/** Źródło sceny dla meczu `m` kolejki `kol` ligi `L` w obiekcie gospodarza: minuty silnika hali + profil dyscypliny z obiektem. */
export function scenaMeczuFP(s: StanGry, L: LigaFP, kol: number, m: MeczFP, obiekt: Obiekt & { /** 2.3.0: herby na ubraniu sztabu (Mecz3DFP.herbDruzyny) */ herbySztabu?: [string | undefined, string | undefined] }, nazwy: [string, string], /** 2.1.27: rozgrywki meczu dla wyjścia na plaży (faza, kadra) */ rozgrywki: { faza?: FazaFP; kadra?: boolean } = {}): { hala: HalaSceny; dyscyplina: ProfilSceny & { przedmecz?: ReturnType<typeof wyjsciePlazyFP> }; termin?: { data: Date; godz: string; temp?: number }; /** 2.2.0: komplety meczu dobrane jak w 11 × 11 (strojeFP) */ stroje?: ReturnType<typeof strojeMeczuFP> } {
  // 2.1.20: kadry z prawdziwych osób świata (skladyFP — ta sama osoba co w 11 × 11: twarz, nazwisko, numer); niepełna kadra → skład zastępczy
  m = zRozstrzygnieciem(s, L, kol, m);
  const ka = skladMeczowyFP(s, L, m.a), kb = skladMeczowyFP(s, L, m.b);
  const pelne = ka.piatka.length === 5 && kb.piatka.length === 5;
  const sklady: [string[], string[]] = pelne ? [ka.piatka, kb.piatka] : [skladZastepczyFP(L, 0), skladZastepczyFP(L, 1)]; // bramkarz pierwszy
  // 2.2.0 (H25): futsal — sędziowie z modułu AI sędziów hali z obsadą meczu i sygnałami time-outu / 4 sekund z minut silnika
  const syg = L.dysc === "futsal" ? sygnalySedziowFP(aiSedziowMeczuFP(s, L, kol, m)) : null;
  let lawkaObiektu: ReturnType<typeof rezerwowiNaLawceFP> | undefined; // 2.2.0: postacie na ławkach (kto wszedł na boisko, znika z ławki)
  const hala: HalaSceny = {
    pilka: pilkaFP({ dysc: L.dysc, poziom: L.poziom, nazwa: L.nazwa, klucz: L.key, faza: rozgrywki.faza, sezon: s.sezon }),
    zrodlo: { klucz: `${L.key}|${kol}|${m.a}|${m.b}`, dyscyplina: L.dysc, dlugosc: L.dysc === "futsal" ? 40 : 36, sklady, ...(pelne ? { lawka: [ka.lawka, kb.lawka] as [string[], string[]] } : {}),
      ...(pelne && L.dysc === "futsal" ? { lotnyBramkarz: (sd: 0 | 1) => { const l = sd ? kb.lawka : ka.lawka; return [...l].reverse().find((id) => s.zawodnicy[id] && s.zawodnicy[id].poz !== "BR"); } } : {}), // 2.2.0: ostatni zmiennik z pola (nie rotuje w pierwszych czwórkach — asystentFP)
      poZmianach: (gra) => odswiezLawkeFP(lawkaObiektu, gra),
      minuta: (min) => { const w = minutaFP(s, L, kol, m, min, sklady, pelne ? [ka.lawka, kb.lawka] : undefined, { dl: obiekt.dl }); syg?.minuta(w); return w; },
      ...(L.dysc === "futsal" ? { ai: aiRzutu10mFP(s) } : {}), ...(syg ? { aiSedziow: syg.ai } : {}) }, // 2.1.24: punkt 10 m z długości boiska obiektu
    // komplet z nadrukami: sponsorzy i producent z umów drużyny (wspólny kod 11 × 11 — umowyKlubu + rozmiescUmowy); herb dokłada widok (Mecz3DFP)
    projekt: (sd) => ({ sponsorzy: reklamyStrojuFP(s, L, nazwy[sd]) as SponsorzyStroju }), // naszywki rozgrywek i herb dokłada widok (Mecz3DFP — moduły obrazów tylko w przeglądarce)
    ...(L.dysc === "plaza" ? { lezeniePoParadzie: LEZENIE_PO_PARADZIE_PLAZA } : {}),
    nazwy, zawodnik: (id) => { const n = Number(id.split(":").pop()); return Number.isFinite(n) ? { numer: n + 1 } : undefined; }, // numery 1–5 (bramkarz „1” — UEFA Futsal CL art. 37.01)
  };
  const termin = terminScenyFP(L, kol, s);
  const stroje = strojeMeczuFP(nazwy, L.nazwa, L.poziom, L.dysc), profil = profilDyscypliny3d(L.dysc, { obiekt }), miejsca = profil.szczegoly?.lawki;
  // 2.2.0: rezerwowi w znacznikach na ławkach obiektu (lawkaFP)
  const obiektZLawka: typeof profil.obiekt = (lekka) => { const st = profil.obiekt(lekka);
    if (pelne && stroje && miejsca) st.grupa.add(lawkaObiektu = rezerwowiNaLawceFP({ s, lawka: [ka.lawka, kb.lawka], stroje, miejsca, plaza: L.dysc === "plaza", ...(termin?.temp != null ? { temp: termin.temp } : {}), poziom: L.poziom ?? 1, nazwy, marki: [0, 1].map((i) => umowyDruzynyFP(s, L, nazwy[i]).producent) as [string | undefined, string | undefined], ...(obiekt.herbySztabu ? { herby: obiekt.herbySztabu } : {}) }, lekka)); return st; };
  return { hala: halaZRozstrzygnieciem(m, hala), dyscyplina: { ...profil, obiekt: obiektZLawka, dyscyplina: L.dysc, przedmecz: wyjsciePlazyFP(L, rozgrywki), ...({ nazwaRozgrywek: [L.nazwa, (rozgrywki as { etap?: string }).etap].filter(Boolean).join(" · ") } as object) }, ...(termin ? { termin } : {}), stroje }; // 2.1.27: wyjście na plaży wg rangi (przedmecz), termin plaży
}

