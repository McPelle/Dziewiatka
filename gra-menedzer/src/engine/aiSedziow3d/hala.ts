// Zespół sędziowski w meczu 3D futsalu i piłki plażowej — ten sam mechanizm co 11-osobowy (czysta funkcja migawki, decyzje z silnika,
// tylko sposób: ustawienie, ruch, gesty, gwizdek), różnice wyłącznie z przepisów:
// • Futsal — Przepisy Gry w Futsal FIFA 2025/26 (Practical Guidelines, „Positioning”, s. 137–151; „Signalling”, s. 124–129;
//   Przepis 1 — boisko; Przepis 5–6 — sędzia, drugi sędzia, trzeci sędzia, mierzący czas; Przepis 13 — faule akumulowane, DFKSAF);
// • Piłka plażowa — Przepisy Gry w Piłkę Nożną Plażową FIFA 2024/25 („Positioning”, s. 127–139; Przepis 1 — boisko 35–37 × 26–28 m,
//   pole karne 9 m, umowny punkt karny na środku linii pola karnego).
// Tekst wytycznych (obie dyscypliny): „Play should be between the referee and the second referee”, „diagonal system” (plaża: „wide
// diagonal”), „staying outside and parallel to the touchline”, jeden z sędziów „in line with, or behind, the second-last defending-team
// player or the ball if it is nearer the end line”, sędziowie zawsze przodem do boiska; mierzący czas siedzi przy stoliku.
// Pozycje stałych fragmentów — z tekstu tych rozdziałów (cytaty w README). MODEL GRY (README „Luki”): który sędzia stoi po stronie
// stolika (drugi sędzia), 1 m za linią boczną, prędkości, odległość „ok. 5 m” od punktu wrzutu w środku boiska.
import { zastepczy } from "./sygnaly";
import type { DecyzjeSedziow, Gest, IntencjaSedziego, KlipSedziego, MigawkaSedziow, RolaSedziego, Strona, V2 } from "./typy";
import { ruchKu } from "./ustawienie";

export type DyscyplinaHali = "futsal" | "plaza";

/** Wymiary (m): futsal — mecze międzynarodowe 38–42 × 20–25 (Przepis 1), domyślnie 40 × 20; bramka 3 × 2; punkt karny 6 m, punkt 10 m;
 *  pole karne — ćwiartki okręgu r = 6 m od słupków połączone linią 3,16 m. Plaża — 35–37 × 26–28, domyślnie 36 × 27; bramka 5,5 × 2,2;
 *  pole karne 9 m, umowny punkt karny 9 m. */
export const BOISKO_HALI = {
  futsal: { dl: 40, sz: 20, karny: 6, karny10: 10, poleKarne: 6, szerPolaKarnego: 3.16 + 2 * 6, linia5: 5 },
  plaza: { dl: 36, sz: 27, karny: 9, karny10: 9, poleKarne: 9, szerPolaKarnego: 26, linia5: 5 },
} as const;

export interface ZespolHali {
  dyscyplina: DyscyplinaHali;
  /** strona stolika mierzącego czas i stref zmian (z): ±1 */
  stronaStolika: 1 | -1;
  /** trzeci sędzia i mierzący czas — obowiązkowi w meczach międzynarodowych (Przepis 6); w kraju wg obsady (futsalPlaza/sedziowie) */
  trzeci: boolean;
  czasowy: boolean;
}

/** MODEL GRY: prędkości sędziów hali (brak danych pomiarowych w tej postaci — luka w README) */
export const RUCH_HALI = { vMax: 7.0, vBokiem: 3.5, bokiemDo: 4, zaLinia: 1, odliczanieOd: 0.4 } as const;

const sgn = (v: number): 1 | -1 => (v >= 0 ? 1 : -1);
const kl = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

/** Sędzia, który prowadzi połowę h: sędzia przy linii z = h·strona — przekątna (jak asystenci 11-os.: A1 przy z+ dla x > 0). */
const strona = (z: ZespolHali, id: "S" | "S2"): 1 | -1 => (id === "S2" ? z.stronaStolika : (-z.stronaStolika as 1 | -1));
const prowadzacy = (z: ZespolHali, h: 1 | -1): "S" | "S2" => (strona(z, "S2") === h ? "S2" : "S");

/** Linia: przedostatni zawodnik drużyny broniącej bramki h albo piłka, gdy bliżej linii końcowej. */
function linia(m: MigawkaSedziow, h: 1 | -1, L2: number): number {
  const obr = m.druzyny.find((d) => d.kier === -h);
  const gl = (obr?.zawodnicy ?? []).map((q) => h * q.p[0]).sort((a, b) => b - a);
  const drugiOd = gl.length >= 2 ? gl[1] : 0;
  return h * kl(Math.max(drugiOd, h * m.pilka.p[0]), -2, L2);
}

/** Pozycje przy przerwie w grze (tekst rozdziału „Positioning” obu Przepisów). undefined = zwykła gra. */
export function ustawienieHali(m: MigawkaSedziow, z: ZespolHali, id: RolaSedziego): V2 | undefined {
  const p = m.przepis; if (!p) return undefined;
  const B = BOISKO_HALI[z.dyscyplina], L2 = (m.boisko?.dl ?? B.dl) / 2, W2 = (m.boisko?.sz ?? B.sz) / 2, poza = W2 + RUCH_HALI.zaLinia;
  const [mx, mz] = p.miejsce; const h = sgn(mx);
  const kierW = p.sd != null ? (m.druzyny.find((d) => d.sd === p.sd)?.kier ?? 1) : h;
  const blizszy: "S" | "S2" = strona(z, "S") === sgn(mz) ? "S" : "S2";
  const pz = z.dyscyplina === "plaza";
  if (id === "T3" || id === "CZ") {
    // trzeci sędzia: DFKSAF (futsal) — w linii znaku 5 m w polu karnym; wolny przy polu karnym (plaża) — 5 m od sędziego w stronę bramki
    if (id === "T3" && !pz && p.rodzaj === "dfksaf") return [h * (L2 - B.linia5), z.stronaStolika * poza];
    if (id === "T3" && pz && p.rodzaj === "wolny" && Math.abs((L2 - kierW * mx) - B.poleKarne) <= 5) return [mx + kierW * 5, strona(z, blizszy) * poza];
    if (id === "T3" && pz && p.rodzaj === "wznowienie") return [0, z.stronaStolika * poza]; // na wysokości linii środkowej
    return undefined;
  }
  const S = id as "S" | "S2";
  switch (p.rodzaj) {
    case "rozny": // bliższy: linia boczna ok. 5 m (plaża 6–8 m) od łuku; drugi: ten sam koniec, druga strona, róg linii bocznej i końcowej
      return S === blizszy ? [h * (L2 - (pz ? 7 : 5)), sgn(mz) * poza] : [h * L2, -sgn(mz) * poza];
    case "aut": { // wrzut / wprowadzenie z autu: bliższy ok. 5 m od punktu; przy rogu drugi w rogu tego samego końca
      if (S === blizszy) return [kl(mx - h * 5, -L2, L2), sgn(mz) * poza];
      return Math.abs(mx) > L2 - 8 ? [h * L2, -sgn(mz) * poza] : undefined;
    }
    case "wolny": { // bliższy w linii miejsca rzutu; drugi w linii przedostatniego obrońcy albo linii końcowej (plaża: na linii bramkowej)
      if (S === blizszy) return [mx, strona(z, S) * poza];
      return [pz ? kierW * L2 : linia(m, kierW, L2), strona(z, S) * poza];
    }
    case "dfksaf": case "karny": { // w linii punktu (6 m / 10 m; plaża — umowny 9 m) ok. 5 m od niego; drugi na przecięciu linii końcowej i pola karnego
      const odl = p.rodzaj === "dfksaf" ? B.karny10 : B.karny;
      const pr = prowadzacy(z, h);
      if (S === pr) return pz ? [h * (L2 - odl), strona(z, S) * poza] : [h * (L2 - odl), strona(z, S) * 5];
      return pz ? [h * L2, strona(z, S) * 5] : [h * L2, strona(z, S) * B.szerPolaKarnego / 2];
    }
    case "rzutOdBramki": { // w linii bramkarza (plaża: w linii krawędzi pola karnego), drugi — normalnie
      if (S !== prowadzacy(z, h)) return undefined;
      const br = m.druzyny.find((d) => d.kier === -h)?.zawodnicy.find((q) => q.bramkarz);
      return [pz ? h * (L2 - B.poleKarne) : (br?.p[0] ?? h * (L2 - 3)), strona(z, S) * poza];
    }
    case "wznowienie": { // futsal: jeden po stronie stref zmian 1 m od linii środkowej po stronie wykonującej drużyny, drugi w linii
      // przedostatniego zawodnika drużyny niewykonującej; plaża: jeden na linii bramkowej po stronie strefy zmian, drugi przy znakach 5 m
      const k = kierW; const przyStoliku: "S" | "S2" = strona(z, "S2") === z.stronaStolika ? "S2" : "S";
      if (pz) return S === przyStoliku ? [k * L2, z.stronaStolika * poza] : [k * B.linia5, -z.stronaStolika * poza];
      return S === przyStoliku ? [-k * 1, z.stronaStolika * poza] : [linia(m, k, L2), -z.stronaStolika * poza];
    }
    default: return undefined;
  }
}

/** Seria rzutów karnych: sędzia na linii końcowej ok. 2 m od bramki (plaża — po stronie przeciwnej do ławek), drugi sędzia w linii punktu
 *  karnego ok. 3 m (plaża — po stronie ławek), trzeci sędzia: futsal — koło środkowe, plaża — linia bramkowa 2 m od bramki z drugiej strony. */
export function seriaKarnychHali(z: ZespolHali, h: 1 | -1, b?: { dl: number; sz: number }): Partial<Record<RolaSedziego, V2>> {
  const B = BOISKO_HALI[z.dyscyplina], L2 = (b?.dl ?? B.dl) / 2, W2 = (b?.sz ?? B.sz) / 2, sl = z.stronaStolika;
  const pol = z.dyscyplina === "futsal" ? 1.5 : 2.75; // pół szerokości bramki
  const out: Partial<Record<RolaSedziego, V2>> = { S: [h * L2, -sl * (pol + 2)], S2: [h * (L2 - B.karny), sl * 3] };
  if (z.trzeci) out.T3 = z.dyscyplina === "futsal" ? [0, 0] : [h * L2, sl * (pol + 2)];
  if (z.czasowy) out.CZ = [0, sl * (W2 + 3)];
  return out;
}

/** Decyzje zespołu sędziowskiego hali / plaży na tick. */
export function decyzjeHali(m: MigawkaSedziow, z: ZespolHali): DecyzjeSedziow {
  const B = BOISKO_HALI[z.dyscyplina], L2 = (m.boisko?.dl ?? B.dl) / 2, W2 = (m.boisko?.sz ?? B.sz) / 2, poza = W2 + RUCH_HALI.zaLinia;
  const k = m.tryb === "skrot" ? 0.35 : 1;
  const ball: V2 = [m.pilka.p[0], m.pilka.p[2]];
  const g = (klip: KlipSedziego, od: number, dl: number, o: Partial<Gest> = {}): Gest => ({ klip, ...(zastepczy(klip) ? { zastepczy: zastepczy(klip) } : {}), od, do: od + dl * k, ...o });
  const role: RolaSedziego[] = ["S", "S2", ...(z.trzeci ? ["T3" as const] : []), ...(z.czasowy ? ["CZ" as const] : [])];
  const stolik: V2 = [0, z.stronaStolika * (W2 + 3)];
  const out: IntencjaSedziego[] = [];
  // ostatnie zdarzenie do gestu / gwizdka
  const ev = m.zdarzenia.filter((e) => e.t <= m.t && m.t - e.t <= 12);
  for (const id of role) {
    const me = m.sedziowie.find((x) => x.id === id);
    let cel: V2, patrz: V2 = ball, zadanie = "", gest: Gest | undefined, gwizdek: IntencjaSedziego["gwizdek"];
    const p0: V2 = me?.p ?? (id === "CZ" || id === "T3" ? stolik : [0, (id === "S2" ? z.stronaStolika : -z.stronaStolika) * poza]);
    if (id === "CZ") { cel = stolik; patrz = ball; zadanie = "mierzący czas przy stoliku"; }
    else if (id === "T3") {
      cel = ustawienieHali(m, z, id) ?? (m.lotnyBramkarz != null ? [-(m.druzyny.find((d) => d.sd === m.lotnyBramkarz)?.kier ?? 1) * L2, z.stronaStolika * poza] : [stolik[0] + 1.5, stolik[1] - 1]);
      zadanie = m.lotnyBramkarz != null && !m.przepis ? "na linii końcowej drużyny z lotnym bramkarzem (gol / brak gola)" : "trzeci sędzia przy stoliku";
    } else {
      const S = id as "S" | "S2", sd = strona(z, S);
      const sfg = ustawienieHali(m, z, S);
      // w grze: każdy sędzia przy swojej linii, w linii przedostatniego obrońcy „swojej” połowy (przekątna — gra między sędziami)
      cel = sfg ?? [linia(m, sd, L2), sd * poza];
      patrz = [cel[0], 0]; zadanie = sfg ? `ustawienie przy: ${m.przepis!.rodzaj}` : "przekątna — w linii przedostatniego obrońcy";
    }
    // gesty i gwizdki z silnika
    if (id === "S" || id === "S2") {
      const S = id as "S" | "S2", sd = strona(z, S);
      for (const e of ev) {
        const h = sgn(e.x), blizej = Math.abs(p0[1] - e.z) <= Math.abs(-p0[1] - e.z);
        if (e.typ === "faul" && blizej) { gwizdek = m.t - e.t < 0.5 && m.t >= e.t + 0.3 ? { t: e.t + 0.3, rodzaj: e.kartka ? "mocny" : "krotki" } : gwizdek; gest = e.kartka && m.t >= e.t + 3 ? g("sedziaKartka", e.t + 3, 2.5, { kartka: e.kartka }) : g("sedziaWskazanie", e.t + 0.6, 2.4); zadanie = "gwiżdże faul"; }
        if ((e.typ === "aut" || e.typ === "rozny" || e.typ === "obok" || e.typ === "rzutOdBramki") && sgn(e.z) === sd) // sygnalizuje sędzia przy tej linii
          gest = g(e.typ === "aut" ? "sedziaAut" : e.typ === "rozny" ? "sedziaRozny" : "sedziaOdBramki", e.t + 0.4, 2.4, { kierunek: [e.x + (e.typ === "aut" ? 8 : 0) * h, e.z] });
        if (e.typ === "wznowienie" && S === prowadzacy(z, -sgn(ball[0] || 1) as 1 | -1)) gwizdek = m.t - e.t < 0.5 ? { t: e.t, rodzaj: "krotki" } : gwizdek;
        if (e.typ === "gol" && m.t - e.t < 6 * k) { // sędzia bliższy stolika podchodzi do mierzącego czas i trzeciego sędziego z numerem strzelca
          const blizszyStolika: "S" | "S2" = strona(z, "S2") === z.stronaStolika ? "S2" : "S";
          if (S === blizszyStolika) { cel = [0, z.stronaStolika * (W2 + 1)]; patrz = stolik; zadanie = "podaje mierzącemu czas numer strzelca"; }
        }
      }
      // odliczanie 4 s (futsal: rożny, wrzut, rzut od bramki, wolne; bramkarz z piłką na własnej połowie; plaża: bramkarz, wolne, wrzut)
      const licz = m.przepis && m.gotowyOd != null && ["rozny", "aut", "rzutOdBramki", "wolny", "dfksaf"].includes(m.przepis.rodzaj) && !(z.dyscyplina === "plaza" && m.przepis.rodzaj === "rozny") ? m.gotowyOd
        : m.bramkarzZPilka ? m.bramkarzZPilka.od : undefined;
      const liczy = licz != null && S === (m.przepis ? (strona(z, "S") === sgn(m.przepis.miejsce[1]) ? "S" : "S2") : prowadzacy(z, sgn(ball[0])));
      if (liczy && m.t >= licz + RUCH_HALI.odliczanieOd) { const n = Math.min(4, 1 + Math.floor(m.t - licz - RUCH_HALI.odliczanieOd)); gest = g("futsalOdliczanie", licz + RUCH_HALI.odliczanieOd, 4.6, { licznik: n }); zadanie = `odlicza 4 s (${n})`; }
      // piąty faul akumulowany: sygnał sędziego bliższego stolika (ręka w górze, otwarta dłoń); szósty i kolejne — DFKSAF z 10 m (silnik)
      if (m.faulAkumulowany && m.faulAkumulowany.ile === 5 && m.t - m.faulAkumulowany.t < 4 * k && sd === z.stronaStolika) { gest = g("sedziaPiatyFaul", m.faulAkumulowany.t + 0.8, 2.5); zadanie = "sygnał: piąty faul akumulowany"; }
      if (m.czasDlaDruzyny && m.t - m.czasDlaDruzyny.t < 3 * k && sd === z.stronaStolika) { gest = g("futsalCzas", m.czasDlaDruzyny.t, 2.5); zadanie = "czas dla drużyny (time-out)"; }
    }
    if (id === "CZ") {
      if (m.faulAkumulowany && m.faulAkumulowany.ile === 5 && m.t - m.faulAkumulowany.t < 3 * k) { gest = g("czasowySygnal", m.faulAkumulowany.t + 0.5, 1.5); zadanie = "sygnał dźwiękowy: piąty faul akumulowany"; }
      if (m.czasDlaDruzyny && m.t - m.czasDlaDruzyny.t < 3 * k) { gest = g("czasowySygnal", m.czasDlaDruzyny.t, 1.5); zadanie = "sygnał dźwiękowy: czas dla drużyny"; }
    }
    const kond = me?.kondycja ?? 1;
    const stoi = id === "CZ" || (gest && (gest.klip === "futsalOdliczanie" || gest.klip === "sedziaKartka")) ? true : false;
    if (stoi) cel = p0;
    const r = ruchKu(p0, cel, patrz, id === "CZ" ? 0 : RUCH_HALI.vMax, kond, id === "S" || id === "S2" ? (Math.abs(cel[0] - p0[0]) < RUCH_HALI.bokiemDo ? RUCH_HALI.vBokiem : 0) : 0);
    out.push({ id, ruch: { cel, v: r.v, patrz, chod: r.chod }, ...(gest && m.t >= gest.od && m.t < gest.do ? { gest } : {}), ...(gwizdek ? { gwizdek } : {}), zadanie });
  }
  return { intencje: out };
}

/** G6-69 (prośba sesji 4): sędziowie hali / plaży dla rdzenia bez MeczLive — zespół z profilu dyscypliny i obsady meczu
 *  (futsalPlaza/sedziowie.obsadaFP: sedzia, drugi, trzeci?, czas?). Futsal: Przepisy Gry w Futsal FIFA 2025/26, Przepis 5–6
 *  (sędzia i drugi sędzia na boisku; trzeci sędzia i mierzący czas przy stoliku). Plaża: Przepisy Gry w Piłkę Nożną Plażową FIFA
 *  2024/25, Przepis 5–6 (dwóch sędziów, trzeci sędzia, mierzący czas). Bez obsady — dwóch sędziów na boisku. Wyjątek nie zatrzymuje
 *  meczu (pusta lista). */
export function aiSedziowHaliDlaRdzenia(dyscyplina: DyscyplinaHali, opcje: { obsada?: { trzeci?: string; czas?: string }; stronaStolika?: 1 | -1 } = {}): (mr: MigawkaSedziow) => DecyzjeSedziow {
  const z: ZespolHali = { dyscyplina, stronaStolika: opcje.stronaStolika ?? 1, trzeci: !!opcje.obsada?.trzeci, czasowy: !!opcje.obsada?.czas };
  return (mr) => { try { return decyzjeHali(mr, z); } catch { return { intencje: [] }; } };
}
