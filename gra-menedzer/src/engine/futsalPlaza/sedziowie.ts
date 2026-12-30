// H27 (sesja 3) — sędziowie futsalu i piłki plażowej: kategorie PZPN, obsady meczów (wersja streszczona, ten sam kod w 4 karierach).
// Źródła: Konwencja Sędziowska PZPN (tekst jednolity — uchwała Zarządu PZPN nr VII/93 z 13.06.2022, zm. IX/133 z 24.09.2024): szczebel
// centralny futsalu (Ekstraklasa, I i II liga, Puchar Polski na szczeblu centralnym), w Kolegium Sędziów PZPN — Zespół Futsalu KS PZPN
// (ZF KS PZPN); te same zasady obejmują sędziów prowadzących wyłącznie futsal albo wyłącznie piłkę plażową (Definicje pkt 4 i 16, § 28 ust. 2).
// Uchwała Zarządu PZPN nr III/34 z 9.02.2022 („Zasady awansów i spadków sędziów szczebla centralnego futsalu”): poziomy Ekstraklasa i TopAmator
// (grupy A, B, C), uprawnienia na jeden sezon, limit wieku 48 lat, liczbę sędziów w klasach ustala ZF KS PZPN przed sezonem, TopAmator A może
// prowadzić mecze Ekstraklasy (rozdz. I pkt 2 i 8, rozdz. II pkt 1–3); pierwsze zgłoszenie na listę FIFA — sędzia Ekstraklasy z co najmniej
// 15 meczami w Ekstraklasie, znajomość angielskiego (rozdz. VII). Regulamin Futsal Ekstraklasy (tekst jednolity 28.08.2024) art. 25.1 — obsady
// sędziów i obserwatorów wyznacza ZF KS PZPN. Przepisy Gry w Futsal FIFA 2025/26, Przepis 5–6: dwóch sędziów (sędzia i drugi sędzia) oraz do
// trzech asystentów (trzeci sędzia, czwarty sędzia, mierzący czas); trzeci sędzia i mierzący czas obowiązkowi w meczach międzynarodowych.
// Przepisy Gry w Piłkę Nożną Plażową FIFA 2024/25, Przepis 5–6: dwóch sędziów + trzeci sędzia, czwarty sędzia, mierzący czas.
// MODEL GRY (README): liczebność klas (Ekstraklasa 24, TopAmator A/B/C po 20, plaża 16), wiek i doświadczenie, obsada meczów niższych lig
// (dwóch sędziów z TopAmator B/C), w Ekstraklasie i I lidze — trzeci sędzia i mierzący czas (Przepisy dopuszczają, regulaminy nie przesądzają),
// sędziowie ZPN dla III lig — „sędziowie ZPN” bez imion, awanse/spadki po sezonie wg oceny (los), osoby wygenerowane — unikalne w puli.
import { imiennikRealnej } from "../osobyGenerowane/bariera";
import type { StanGry } from "../types";
import { IMIONA, NAZWISKA } from "../../data/nazwy";
import { losFP, stanFP } from "./stan";
import type { Dyscyplina, LigaFP } from "./typy";

export type KlasaSedziego = "Ekstraklasa" | "TopAmator A" | "TopAmator B" | "TopAmator C" | "plaża";
export interface SedziaFP { id: string; imie: string; nazwisko: string; wiek: number; klasa: KlasaSedziego; fifa?: boolean; meczeE: number; mecze: number; ocena: number }
export interface StanSedziow { sezon: number; futsal: SedziaFP[]; plaza: SedziaFP[] }
export const SEDZIOWIE_FP = { limitWieku: 48, fifaMeczeE: 15, klasy: { Ekstraklasa: 24, "TopAmator A": 20, "TopAmator B": 20, "TopAmator C": 20, plaża: 16 } as Record<KlasaSedziego, number> };
const nazwa = (x: SedziaFP) => `${x.imie} ${x.nazwisko}`;

function nowy(r: ReturnType<typeof losFP>, klasa: KlasaSedziego, uzyte: Set<string>, n: number): SedziaFP {
  let imie = "", nazw = "";
  for (let p = 0; p < 60 && (!imie || uzyte.has(`${imie} ${nazw}`) || imiennikRealnej(imie, nazw)); p++) { imie = r.wybierz(IMIONA as readonly string[]); nazw = r.wybierz(NAZWISKA as readonly string[]); }
  uzyte.add(`${imie} ${nazw}`);
  const wiek = klasa === "Ekstraklasa" ? r.int(30, 46) : r.int(24, 44);
  return { id: `sfp${n}`, imie, nazwisko: nazw, wiek, klasa, meczeE: klasa === "Ekstraklasa" ? r.int(0, 60) : 0, mecze: 0, ocena: Math.round(60 + r.f() * 35), fifa: undefined };
}
/** Pula sędziów sezonu R (lazy; nowe pole opcjonalne zapisu `sedziowie`). */
export function sedziowieFP(s: StanGry, R: number): StanSedziow {
  const st = stanFP(s) as { sedziowie?: StanSedziow }; const S = st.sedziowie;
  if (S && S.sezon === R) return S;
  const r = losFP(s, "sedziowieFP", R); const uzyte = new Set<string>(Object.values(s.zawodnicy).map((z) => `${z.imie} ${z.nazwisko}`)); let n = 0;
  let futsal: SedziaFP[]; let plaza: SedziaFP[];
  if (!S) {
    futsal = (["Ekstraklasa", "TopAmator A", "TopAmator B", "TopAmator C"] as KlasaSedziego[]).flatMap((k) => Array.from({ length: SEDZIOWIE_FP.klasy[k] }, () => nowy(r, k, uzyte, n++)));
    plaza = Array.from({ length: SEDZIOWIE_FP.klasy["plaża"] }, () => nowy(r, "plaża", uzyte, n++));
  } else {
    // nowy sezon (III/34): limit wieku 48, awanse i spadki wg oceny (model), uzupełnienie z niższej klasy / nowi sędziowie
    for (const x of [...S.futsal, ...S.plaza]) { uzyte.add(nazwa(x)); x.wiek++; x.ocena = Math.round(Math.max(40, Math.min(99, x.ocena + (r.f() - 0.5) * 16))); x.mecze = 0; }
    n = [...S.futsal, ...S.plaza].reduce((a, x) => Math.max(a, Number(x.id.slice(3)) + 1), 0);
    const zost = S.futsal.filter((x) => x.wiek <= SEDZIOWIE_FP.limitWieku);
    const klasy: KlasaSedziego[] = ["Ekstraklasa", "TopAmator A", "TopAmator B", "TopAmator C"];
    // 2 najsłabsi w klasie spadają, 2 najlepsi z klasy niżej awansują (model); z najniższej klasy najsłabsi odchodzą
    const G = klasy.map((k) => zost.filter((x) => x.klasa === k).sort((a, b) => b.ocena - a.ocena));
    for (let i = 0; i < klasy.length - 1; i++) { const dol = G[i].slice(-2), gora = G[i + 1].slice(0, 2); G[i] = [...G[i].slice(0, -2), ...gora]; G[i + 1] = [...G[i + 1].slice(2), ...dol].sort((a, b) => b.ocena - a.ocena); }
    const nowe: SedziaFP[] = [];
    klasy.forEach((k, i) => { const lista = G[i].slice(0, SEDZIOWIE_FP.klasy[k]).map((x) => ({ ...x, klasa: k })); while (lista.length < SEDZIOWIE_FP.klasy[k]) lista.push(nowy(r, k, uzyte, n++)); nowe.push(...lista); });
    futsal = nowe;
    plaza = S.plaza.filter((x) => x.wiek <= SEDZIOWIE_FP.limitWieku); while (plaza.length < SEDZIOWIE_FP.klasy["plaża"]) plaza.push(nowy(r, "plaża", uzyte, n++));
  }
  for (const x of futsal) x.fifa = x.klasa === "Ekstraklasa" && x.meczeE >= SEDZIOWIE_FP.fifaMeczeE && x.ocena >= 85 ? true : undefined;
  return (st.sedziowie = { sezon: R, futsal, plaza });
}

export interface ObsadaFP { sedzia: string; drugi: string; trzeci?: string; czas?: string; organ: string; klasa: string }
/** Obsada meczu ligi (deterministyczna: liga, kolejka, para). */
export function obsadaFP(s: StanGry, L: LigaFP, kol: number, a: number, b: number): ObsadaFP {
  const r = losFP(s, "sedziowieFP", "obsada", L.key, kol, a, b); const R = L.sezon; const S = sedziowieFP(s, R);
  if (L.dysc === "plaza") { const p = r.tasuj([...S.plaza]); return { sedzia: nazwa(p[0]), drugi: nazwa(p[1]), trzeci: L.poziom === 1 ? nazwa(p[2]) : undefined, czas: L.poziom === 1 ? nazwa(p[3]) : undefined, organ: "Kolegium Sędziów PZPN (sędziowie piłki plażowej)", klasa: "plaża" }; }
  if (L.kod === "fZPN" || L.kod === "fLato") return { sedzia: "sędzia ZPN", drugi: "sędzia ZPN", organ: "Kolegium Sędziów wojewódzkiego ZPN", klasa: "ZPN" };
  const kl: KlasaSedziego[] = L.kod === "fEkstra" ? ["Ekstraklasa", "TopAmator A"] : L.kod === "fI" ? ["TopAmator A", "TopAmator B"] : ["TopAmator B", "TopAmator C"];
  const p = r.tasuj(S.futsal.filter((x) => kl.includes(x.klasa))); const gl = p.find((x) => x.klasa === kl[0]) ?? p[0];
  const reszta = p.filter((x) => x !== gl); const pelna = L.poziom <= 2;
  return { sedzia: nazwa(gl), drugi: nazwa(reszta[0]), trzeci: pelna ? nazwa(reszta[1]) : undefined, czas: pelna ? nazwa(reszta[2]) : undefined, organ: "Zespół Futsalu Kolegium Sędziów PZPN", klasa: gl.klasa };
}
export function sedziowieDoUI(s: StanGry, R: number, d: Dyscyplina) {
  const S = (stanFP(s) as { sedziowie?: StanSedziow }).sedziowie; if (!S || S.sezon !== R) return undefined;
  const L = d === "futsal" ? S.futsal : S.plaza; const klasy = [...new Set(L.map((x) => x.klasa))];
  return klasy.map((k) => ({ klasa: k, liczba: L.filter((x) => x.klasa === k).length, fifa: L.filter((x) => x.klasa === k && x.fifa).length }));
}
