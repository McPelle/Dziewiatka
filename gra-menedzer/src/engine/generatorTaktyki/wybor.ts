// Generator taktyki — wybór zawodników tygodnia: ocena gotowości (forma z treningu, kondycja, wellness i obciążenia,
// morale, powrót po urazie, kartki), dobór jedenastki do slotów formacji (przydział + poprawa zamianami) z przepisami
// PZPN/ZPN (młodzieżowiec, limit spoza UE, bramkarz tylko w bramce) i ławka rezerwowych wg szczebla.
import { autoSklad, czyUE, dostepny, FORMACJE_SLOTY, limitSpozaUE, ocenaNaMecz } from "../mecz";
import { liczySieJakoMlodziezowiec, wymogMlodziezowca } from "../swiat";
import { dopasowanieDoSlotu, KAT_POZ } from "../../data/pozycje";
import { acwr, stanTreninguOdczyt } from "../generatorTreningu/stan";
import { dzisiaj } from "../urazy";
import { najlepszaRolaNaSlocie, przydzialWegierski, zPamieciaRol } from "./przydzial";
import type { Pozycja, PozycjaSzczegolowa, StanGry, Zawodnik } from "../types";

const NOGA_BOKU: Partial<Record<PozycjaSzczegolowa, "lewa" | "prawa">> = { LO: "lewa", LWA: "lewa", PO: "prawa", PWA: "prawa" };

export interface OcenaTygodnia { ocena: number; powody: string[]; ryzyko: boolean }

/** Ocena gotowości zawodnika na najbliższy mecz (wyżej = lepszy wybór). Bazą jest ocena asystenta silnika (`ocenaNaMecz`:
 *  OVR × kondycja + forma, morale), korekty: wellness i ACWR z monitoringu treningu, rytm meczowy po urazie, prośba
 *  o transfer, bariera językowa w obronie. Powody — krótkie hasła do raportu. */
export function ocenaTygodnia(s: StanGry, z: Zawodnik): OcenaTygodnia {
  let o = ocenaNaMecz(z);
  const powody: string[] = [];
  let ryzyko = false;
  if (z.forma >= 2) powody.push(`w formie (+${z.forma.toFixed(1).replace(".", ",")})`);
  else if (z.forma <= -2) powody.push(`słaba forma (${z.forma.toFixed(1).replace(".", ",")})`);
  if (z.kondycja < 75) { powody.push(`kondycja ${Math.round(z.kondycja)}%`); ryzyko = z.kondycja < 65; }
  if (z.klubId === s.mojKlub) {
    const r = stanTreninguOdczyt(s)?.obc?.[z.id];
    if (r) {
      const x = acwr(r);
      if (x > 1.5) { o *= 0.93; powody.push(`skok obciążeń (ACWR ${x.toFixed(2).replace(".", ",")})`); ryzyko = true; }
      if (r.w < 45) { o *= 0.95; powody.push(`słaby wellness (${Math.round(r.w)})`); }
      else if (r.w >= 80) o *= 1.01;
    }
  }
  if (z.powrotPoUrazie) {
    const ile = dzisiaj(s) - z.powrotPoUrazie;
    if (ile >= 0 && ile <= 10) { o *= 0.94; powody.push("brak rytmu meczowego po urazie"); ryzyko = true; }
  }
  if (z.prosiOTransfer) { o *= 0.97; powody.push("głowa przy transferze"); }
  if (z.kraj && z.kraj !== "Polska" && (z.polski ?? 100) < 25 && z.poz === "OBR") { o *= 0.98; powody.push("bariera językowa w komunikacji obrony"); }
  return { ocena: o, powody, ryzyko };
}

/** Zawodnicy dostępni na mecz (kadra + powołani do zespołu). */
export function dostepniNaMecz(s: StanGry, klubId: string, dodatkowi: string[] = []): Zawodnik[] {
  const k = s.kluby[klubId]; if (!k) return [];
  const ids = [...new Set([...k.zawodnicy, ...dodatkowi])];
  return ids.map((id) => s.zawodnicy[id]).filter((z): z is Zawodnik => !!z && dostepny(s, z));
}

export interface WynikWyboru { sklad: string[]; dopas: number[]; suma: number; mlodziezowcy: number; wymog: number; spozaUE: number; limitUE: number }

/** Najlepsza jedenastka dla formacji: przydział zawodnik ↔ slot (algorytm węgierski, z dopasowaniem do roli), poprawa zamianami
 *  (2-opt: zamiana slotów w XI i wymiana z rezerwowym), potem przepisy: młodzieżowiec i limit spoza UE (najmniejsza strata).
 *  Przy młodzieżowcu asystent lekko woli młodego bramkarza — gra 90 minut i nie blokuje zmian (zwyczaj niższych lig). */
export function wybierzJedenastke(s: StanGry, klubId: string, formacja: string, oceny: Map<string, number>, pula: Zawodnik[], rodzaj?: string): WynikWyboru {
  const krajowe = rodzaj !== "uefa" && rodzaj !== "reprezentacja"; // przepisy PZPN/ZPN o młodzieżowcu i limicie spoza UE nie obowiązują w UEFA
  const sloty = FORMACJE_SLOTY[formacja] ?? FORMACJE_SLOTY["4-4-2"];
  const n = pula.length, m = sloty.length;
  const ocena = pula.map((z) => oceny.get(z.id) ?? ocenaNaMecz(z));
  const W = (i: number, j: number) => {
    const z = pula[j];
    if ((z.poz === "BR") !== (sloty[i] === "BR")) return -1000 + ocena[j] * 0.01;
    // boczni obrońcy i wahadłowi na stronie swojej lepszej nogi (lewonożny na lewej) — przy niemal równej wartości
    // trener ustawia ich „po nodze” (łatka 1.5: prawonożny prawy obrońca na lewej, a lewonożny na prawej)
    const nb = NOGA_BOKU[sloty[i]];
    return ocena[j] * dopasowanieDoSlotu(z, sloty[i]) * (nb && z.noga === nb ? 1.02 : 1);
  };
  const Wm: number[][] = sloty.map((_, i) => pula.map((_, j) => W(i, j)));
  // 1) przydział optymalny (algorytm węgierski) — wartość pary z lekkim składnikiem roli: zawodnik idzie tam, gdzie
  //    może zagrać swoją najlepszą rolę (pomocnik box-to-box do środka pola, nie na skrzydło)
  const Wr: number[][] = zPamieciaRol(() => sloty.map((slot, i) => pula.map((z, j) => (Wm[i][j] <= -500 ? Wm[i][j] : Wm[i][j] * (1 + 0.1 * (najlepszaRolaNaSlocie(z, slot) - 1))))));
  const przyp = new Array<number>(m).fill(-1); const uzyty = new Uint8Array(n);
  if (n >= m) przydzialWegierski(Wr).forEach((j, i) => { przyp[i] = j; if (j >= 0) uzyty[j] = 1; });
  else {
    const T = pula.map((_, j) => sloty.map((_, i) => Wr[i][j]));
    przydzialWegierski(T).forEach((i, j) => { if (i >= 0) { przyp[i] = j; uzyty[j] = 1; } });
  }
  // 2) poprawa: zamiany w XI i wymiana z rezerwowym, dopóki coś zyskuje
  const wartosc = (i: number, j: number) => (j < 0 ? -2000 : Wr[i][j]);
  for (let iter = 0; iter < 6; iter++) {
    let lepiej = false;
    for (let a = 0; a < m; a++) for (let b = a + 1; b < m; b++) {
      const ja = przyp[a], jb = przyp[b];
      if (wartosc(a, jb) + wartosc(b, ja) > wartosc(a, ja) + wartosc(b, jb) + 1e-9) { przyp[a] = jb; przyp[b] = ja; lepiej = true; }
    }
    for (let a = 0; a < m; a++) for (let j = 0; j < n; j++) {
      if (uzyty[j]) continue;
      if (wartosc(a, j) > wartosc(a, przyp[a]) + 1e-9) { if (przyp[a] >= 0) uzyty[przyp[a]] = 0; przyp[a] = j; uzyty[j] = 1; lepiej = true; }
    }
    if (!lepiej) break;
  }
  // 3) przepisy: młodzieżowiec (U-21 wg szczebla)
  const pz = s.kluby[klubId]?.poziom ?? 1;
  const wymog = krajowe ? wymogMlodziezowca(pz, s.sciezka, s.ligi[pz - 1]?.nazwa) : 0;
  const mlody = pula.map((z) => liczySieJakoMlodziezowiec(z, pz, s.sciezka));
  const ileM = () => przyp.filter((j) => j >= 0 && mlody[j]).length;
  let straz = 0;
  while (ileM() < wymog && straz++ < 12) {
    let best: { i: number; j: number; strata: number } | null = null;
    for (let j = 0; j < n; j++) {
      if (uzyty[j] || !mlody[j]) continue;
      for (let i = 0; i < m; i++) {
        const jj = przyp[i]; if (jj >= 0 && mlody[jj]) continue;
        if ((pula[j].poz === "BR") !== (sloty[i] === "BR")) continue;
        let strata = wartosc(i, jj) - wartosc(i, j);
        if (sloty[i] === "BR") strata *= 0.85; // młody bramkarz: 90 minut na boisku, wszystkie zmiany wolne
        if (!best || strata < best.strata) best = { i, j, strata };
      }
    }
    if (!best) break;
    if (przyp[best.i] >= 0) uzyty[przyp[best.i]] = 0;
    przyp[best.i] = best.j; uzyty[best.j] = 1;
  }
  // 4) przepisy: limit zawodników spoza UE na boisku (na szczeblu ZPN Ukraińcy nie są liczeni)
  const limitUE = krajowe ? limitSpozaUE(pz, s.sciezka, s.ligi[pz - 1]?.nazwa) : 99;
  const ue = pula.map(czyUE);
  const liczony = pula.map((z, j) => !ue[j] && !(pz >= 5 && z.kraj === "Ukraina"));
  const ileUE = () => przyp.filter((j) => j >= 0 && liczony[j]).length;
  straz = 0;
  while (ileUE() > limitUE && straz++ < 12) {
    let best: { i: number; j: number; strata: number } | null = null;
    const bezZapasu = ileM() <= wymog;
    for (let j = 0; j < n; j++) {
      if (uzyty[j] || liczony[j]) continue;
      for (let i = 0; i < m; i++) {
        const jj = przyp[i]; if (jj < 0 || !liczony[jj]) continue;
        if ((pula[j].poz === "BR") !== (sloty[i] === "BR")) continue;
        if (mlody[jj] && !mlody[j] && bezZapasu) continue;
        const strata = wartosc(i, jj) - wartosc(i, j);
        if (!best || strata < best.strata) best = { i, j, strata };
      }
    }
    if (!best) break;
    uzyty[przyp[best.i]] = 0; przyp[best.i] = best.j; uzyty[best.j] = 1;
  }
  // 5) po przepisach (młodzieżowiec, limit spoza UE podmieniają zawodników) — jeszcze raz zamiany slotów W OBRĘBIE XI
  //    (skład się nie zmienia, przepisy zostają spełnione): np. dwaj boczni po „złych” stronach wracają na swoje nogi
  for (let iter = 0; iter < 6; iter++) {
    let lepiej = false;
    for (let a = 0; a < m; a++) for (let b = a + 1; b < m; b++) {
      const ja = przyp[a], jb = przyp[b];
      if (wartosc(a, jb) + wartosc(b, ja) > wartosc(a, ja) + wartosc(b, jb) + 1e-9) { przyp[a] = jb; przyp[b] = ja; lepiej = true; }
    }
    if (!lepiej) break;
  }
  const sklad = przyp.map((j) => (j >= 0 ? pula[j].id : "")).filter(Boolean);
  const dopas = przyp.map((j, i) => (j >= 0 ? dopasowanieDoSlotu(pula[j], sloty[i]) : 0));
  const suma = przyp.reduce((a, j, i) => a + (j >= 0 ? Math.max(0, Wm[i][j]) : 0), 0);
  return { sklad, dopas, suma, mlodziezowcy: ileM(), wymog, spozaUE: ileUE(), limitUE };
}

/** Ławka rezerwowych wg przepisów szczebla: rezerwowy bramkarz, rezerwowy młodzieżowiec (gdy jest wymóg — zmiana
 *  młodzieżowca tylko na młodzieżowca), pokrycie każdej linii, potem najlepsi i najbardziej uniwersalni. */
export function wybierzLawke(s: StanGry, klubId: string, xi: string[], oceny: Map<string, number>, pula: Zawodnik[], ile: number, rodzaj?: string): string[] {
  const wolni = pula.filter((z) => !xi.includes(z.id)).sort((a, b) => (oceny.get(b.id) ?? 0) - (oceny.get(a.id) ?? 0));
  const out: string[] = [];
  const dodaj = (z?: Zawodnik) => { if (z && !out.includes(z.id) && out.length < ile) out.push(z.id); };
  dodaj(wolni.find((z) => z.poz === "BR"));
  const pz = s.kluby[klubId]?.poziom ?? 1;
  if (rodzaj !== "uefa" && rodzaj !== "reprezentacja" && wymogMlodziezowca(pz, s.sciezka, s.ligi[pz - 1]?.nazwa) > 0) dodaj(wolni.find((z) => z.poz !== "BR" && liczySieJakoMlodziezowiec(z, pz, s.sciezka)));
  for (const linia of ["OBR", "POM", "NAP"] as Pozycja[]) if (!out.some((id) => s.zawodnicy[id]?.poz === linia)) dodaj(wolni.find((z) => z.poz === linia));
  const uniw = (z: Zawodnik) => (oceny.get(z.id) ?? 0) * (1 + Math.min(3, z.pozycjeDodatkowe?.length ?? 0) * 0.03);
  for (const z of [...wolni].filter((z) => z.poz !== "BR").sort((a, b) => uniw(b) - uniw(a))) dodaj(z);
  return out;
}

/** Pozycja „naturalna” slotu jako kategoria (pomocnicze do raportu). */
export const kategoriaSlotu = (p: PozycjaSzczegolowa): Pozycja => KAT_POZ[p];

/** Skład klubu AI — rdzeń oceny asystenta tanią ścieżką (sesja 6, decyzja koordynatora 23.12): te same reguły co AUTO gracza
 *  (ocena tygodnia: forma, kondycja, obciążenia; przydział do slotów algorytmem węgierskim z rolą; młodzieżowiec i limit spoza UE),
 *  jedna formacja (trener AI ją wybiera — formacjaAI), bez planu pod rywala. ≈ 0,8 ms na klub. Strażnik: brak pełnej XI → dawny dobór. */
export function skladKlubuAI(s: StanGry, klubId: string, formacja: string, dodatkowi: string[] = [], rodzaj = "liga"): string[] {
  const pula = dostepniNaMecz(s, klubId, dodatkowi);
  const oceny = new Map(pula.map((z) => [z.id, ocenaTygodnia(s, z).ocena]));
  const w = wybierzJedenastke(s, klubId, formacja, oceny, pula, rodzaj);
  return w.sklad.length === 11 && new Set(w.sklad).size === 11 ? w.sklad : autoSklad(s, klubId, formacja, dodatkowi);
}
