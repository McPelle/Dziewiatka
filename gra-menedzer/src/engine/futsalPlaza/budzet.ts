// H32 (sesja 3) — budżet sekcji / drużyny futsalu i piłki plażowej: sponsorzy, nagrody, premie, koszty (wersja streszczona; od 2.1.26 saldo
// sekcji futsalu klubu 11-osobowego trafia po sezonie do kasy klubu — finaly.ksiegujSekcje). Los: losFP "budzetFP".
// Źródła (kwoty z regulaminów): Superpuchar Polski w futsalu — 10 000 zł zwycięzca / 5 000 zł finalista (uchwała PZPN II/24 z 11.08.2025, art. 4);
// MMP U-19 w futsalu — 6 / 5 / 3 / 2 tys. zł za miejsca 1–4 (II/28 z 11.08.2025, art. 9); piłka plażowa 2026 — wpisowe Ekstraklasa M 1000 zł,
// I liga 500 zł (II/29 z 19.02.2026, art. 5 ust. 3), nagrody kobiet: mistrz Polski 13 000 zł, zdobywca Pucharu 12 000 zł (art. 15); kary za
// niestawienie: I liga futsalu 5000 zł, II liga 2000 zł (II/25 z 11.08.2025, art. 9 ust. 4), plaża 1000 zł (II/29 art. 12 ust. 1);
// koszty sędziów Futsal Ekstraklasy pokrywa PZPN (Regulamin Futsal Ekstraklasy art. 3.7 i 25.1).
// MODEL GRY (README): sponsorzy i producent z umów drużyny (umowy.ts — wspólny kod 11 × 11, kwoty z widełek generatorSponsorow), dotacja miasta, premie dla zawodników za zwycięstwo, koszty podróży
// i sędziów niższych lig, zwrot kosztów zawodników (z umów w grze), wynajem hali / areny (obiekty.ts).
import type { StanGry } from "../types";
import { losFP, stanFP } from "./stan";
import { obiektDruzyny } from "./obiekty";
import { frekwencjaDruzyny } from "./frekwencja";
import { licencjaLigi } from "./licencja";
import { karaSekcji } from "./przepisyMeczu";
import type { Dyscyplina, LigaFP } from "./typy";
import { szczebelFinansowyFP, umowyDruzynyFP } from "./umowy";
import { szczebelSponsorski, widelki } from "../generatorSponsorow/szczebel";
import { MARGINES, PREMIA_ZWYCIESTWA_AMATOROW, zPoziomu } from "../generatorFinansow/stawki";
import { ochronaAI } from "../generatorFinansow/rownowaga";
const NAZWA_TYPU: Partial<Record<string, string>> = { glowny: "główny", rekaw: "rękaw", plecy: "plecy", techniczny: "techniczny", spodenki: "spodenki", bandy: "bandy", napoje: "napoje", medialny: "medialny" };

export const NAGRODY_REGULAMINOWE = { superpuchar: [10000, 5000], mmpU19: [6000, 5000, 3000, 2000], plazaKobiety: { mp: 13000, pp: 12000 }, wpisowePlaza: { pEkstra: 1000, pI: 500 }, karyNiestawienie: { fI: 5000, fII: 2000, plaza: 1000 } };
/** P132 (sesja 3): plaża — ubezpieczenie NNW zawodników zgłoszonych do drużyny (PZPN II/29 art. 6 ust. 6 i art. 14 ust. 3 — wymóg bez kwoty).
 *  MODEL GRY: składka za zawodnika na sezon (kwoty w regulaminach i w repozytorium nie ma) × 12 miejsc w protokole. */
export const NNW_PLAZY = { skladkaZawodnika: 50, zawodnikow: 12 };
const SPONSOR: Record<number, [number, number]> = { 1: [150000, 600000], 2: [40000, 150000], 3: [10000, 40000], 4: [2000, 10000], 5: [0, 3000] };
export interface PozycjaBudzetu { tytul: string; kwota: number; model?: boolean }
export interface BudzetFP { druzyna: string; sezon: number; przychody: PozycjaBudzetu[]; koszty: PozycjaBudzetu[]; saldo: number }

export function budzetDruzyny(s: StanGry, L: LigaFP, druzyna: string, zwrotZaMecz = 0): BudzetFP {
  const r = losFP(s, "budzetFP", L.key, druzyna); const p = Math.max(1, Math.min(5, L.poziom + (L.dysc === "plaza" ? 1 : 0)));
  const [sMin, sMax] = SPONSOR[p]; const idx = L.druzyny.findIndex((d) => d.nazwa === druzyna); const dr = L.druzyny[idx];
  const mecze = L.terminarz.filter((k) => k.some(([a, b]) => a === idx || b === idx)).length; const domowe = L.dysc === "plaza" ? 0 : Math.ceil(mecze / 2);
  const ob = obiektDruzyny(s, druzyna, dr?.miasto ?? "", L.dysc as Dyscyplina, L.poziom);
  const zaokr = (x: number) => Math.round(x / 100) * 100;
  // 2.1.20: sponsorzy i producent strojów z umów drużyny (wspólny kod 11 × 11: umowyKlubu), kwoty z widełek szczebla generatora sponsorów
  // (generatorSponsorow.widelki — te same co dla klubów 11 × 11 na tym szczeblu; szczebel finansowy hali — umowy.szczebelFinansowyFP, MODEL).
  // Dwa losowania strumienia zostają zużyte jak dawniej (dotacja miasta bez zmian).
  r.f(); r.f(); void sMin; void sMax;
  const sz = szczebelSponsorski(szczebelFinansowyFP(L));
  const u01 = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };
  const um = umowyDruzynyFP(s, L, druzyna);
  const przychody: PozycjaBudzetu[] = um.sponsorzy.map((x) => { const [a, b] = widelki(sz, x.typ); return { tytul: `sponsor — ${x.nazwa} (${NAZWA_TYPU[x.typ] ?? x.typ})`, kwota: zaokr(a + u01(`${L.key}|${druzyna}|${x.nazwa}`) * (b - a)), model: true }; });
  if (um.producent) { const [a, b] = widelki(sz, "producent"); przychody.push({ tytul: `producent strojów — ${um.producent} (sprzęt i świadczenie)`, kwota: zaokr(a + u01(`${L.key}|${druzyna}|prod`) * (b - a)), model: true }); }
  przychody.push({ tytul: "dotacja miasta", kwota: zaokr((SPONSOR[p][0] + r.f() * (SPONSOR[p][1] - SPONSOR[p][0])) * 0.4), model: true });
  const fr = frekwencjaDruzyny(s, L, druzyna); if (fr?.mecze) przychody.push({ tytul: `bilety (${fr.mecze} meczów, śr. ${fr.srednia} widzów)`, kwota: fr.przychod, model: true }); // H35
  // premie z regulaminów: Superpuchar (futsal) — gdy drużyna w nim grała
  const SP = Object.values(stanFP(s).finaly ?? {}).find((f) => f.typ === "superpuchar" && f.sezon === L.sezon && f.druzyny.some((d) => d.nazwa === druzyna));
  if (SP && SP.klasyfikacja.length) { const m = SP.klasyfikacja.indexOf(SP.druzyny.findIndex((d) => d.nazwa === druzyna)); if (m >= 0 && m <= 1) przychody.push({ tytul: `nagroda — ${SP.nazwa}`, kwota: NAGRODY_REGULAMINOWE.superpuchar[m] }); }
  const wyg = L.wyniki.flatMap((k) => k ?? []).filter((m) => (m.a === idx && m.ga > m.gb) || (m.b === idx && m.gb > m.ga)).length;
  // 2.1.20 (zasada planu budżetu klubów 11 × 11 — generatorFinansow: klub planuje wydatki z przychodów, z marginesem MARGINES szczebla):
  // ligi centralne futsalu (FE, I, II liga) — fundusz wynagrodzeń = przychody − pozostałe koszty − margines (nie mniej niż zwroty z umów);
  // III liga ZPN i plaża — amatorzy: zwrot kosztów z umów i premia za zwycięstwo jak w klasach amatorskich (PREMIA_ZWYCIESTWA_AMATOROW.A × 14),
  // brakującą część sezonu pokrywają gmina i składki członków (jak budżet samorządowy klubów amatorskich 11 × 11). MODEL: szczebel finansowy.
  const amator = L.dysc === "plaza" || L.kod === "fZPN"; const szF = szczebelFinansowyFP(L);
  const premia = amator ? PREMIA_ZWYCIESTWA_AMATOROW.A * 14 : zaokr((p <= 2 ? 500 : p <= 3 ? 200 : 50) * 14);
  // FE art. 14.2: co najmniej pięciu zawodników jednej drużyny z kartką w meczu — kara 500 zł dla klubu
  const kartkiKara = L.kod === "fEkstra" ? L.wyniki.flatMap((k) => k ?? []).filter((m) => (m.a === idx || m.b === idx) && (() => { const j = m.a === idx ? 0 : 1; return (m.zolte?.[j] ?? 0) + (m.czerw?.[j] ?? 0) >= 5; })()).length * 500 : 0;
  // P134 (sesja 3): kary walkowerowe — walkowery z L.wyniki, w których drużyna była winna (MeczFP.wo, walkower obustronny — obie); kwota
  // z KARY_SEKCJI (karaSekcji: niestawienie I liga futsalu 5000 zł, II liga 2000 zł — PZPN II/25 art. 9 ust. 4; plaża 1000 zł — II/29 art. 12
  // ust. 1), a gdy brak kodu — kara zapisana w meczu (m.wo.kara). Walkower bez kary (np. nieuprawniony po proteście) — bez kosztu.
  const kodKary = L.dysc === "plaza" ? "niestawienie-plaza" : L.kod === "fI" ? "niestawienie-fI" : L.kod === "fII" ? "niestawienie-fII" : "";
  const woKary = L.wyniki.flatMap((k) => k ?? []).filter((m) => m.wo?.kara && (m.wo.winna === 2 ? m.a === idx || m.b === idx : (m.wo.winna === 0 ? m.a : m.b) === idx));
  const karyWo = woKary.reduce((x, m) => x + (karaSekcji(kodKary)?.zl ?? m.wo!.kara!), 0);
  const koszty: PozycjaBudzetu[] = [
    { tytul: L.dysc === "plaza" ? "arena plażowa (sezon)" : `wynajem hali (${domowe} meczów u siebie)`, kwota: L.dysc === "plaza" ? ob.koszt : ob.koszt * domowe, model: true },
    amator ? { tytul: "zwrot kosztów zawodników (14 w protokole)", kwota: zaokr(zwrotZaMecz * 14 * mecze), model: true }
      : { tytul: "wynagrodzenia zawodników (14 w protokole)", kwota: zaokr(zwrotZaMecz * 14 * mecze), model: true },
    ...(fr?.mecze ? [{ tytul: "porządek i bezpieczeństwo meczów", kwota: zaokr(ochronaAI(fr.srednia, fr.mecze, szF)), model: true }] : []),
    ...(kartkiKara ? [{ tytul: "kary za kartki", kwota: kartkiKara }] : []),
    ...(karyWo ? [{ tytul: `kary walkowerowe (${woKary.length})`, kwota: karyWo }] : []),
    { tytul: "podróże", kwota: zaokr((p <= 2 ? 2500 : 800) * Math.max(0, mecze - domowe)), model: true },
    { tytul: L.kod === "fEkstra" ? "sędziowie (pokrywa PZPN)" : "sędziowie", kwota: L.kod === "fEkstra" ? 0 : zaokr((p <= 3 ? 600 : 300) * domowe), model: L.kod !== "fEkstra" },
    { tytul: `premie za zwycięstwa (${wyg})`, kwota: premia * wyg, model: true },
  ];
  if (L.dysc === "plaza") koszty.push({ tytul: `ubezpieczenie NNW zawodników (${NNW_PLAZY.zawodnikow} w protokole)`, kwota: NNW_PLAZY.skladkaZawodnika * NNW_PLAZY.zawodnikow, model: true });
  if (L.dysc === "plaza" && (L.kod === "pEkstra" || L.kod === "pI")) koszty.push({ tytul: "wpisowe", kwota: NAGRODY_REGULAMINOWE.wpisowePlaza[L.kod] });
  // P134: kara licencyjna (zł) w kosztach sezonu
  const lic = licencjaLigi(s, L, druzyna); if (lic?.sankcja && /zł/.test(lic.sankcja)) koszty.push({ tytul: "kara licencyjna (Komisja ds. Licencji Klubowych)", kwota: Number(lic.sankcja.split(" ")[0]) });
  const sum = (x: PozycjaBudzetu[]) => x.reduce((a, y) => a + y.kwota, 0);
  if (!amator) { // fundusz zawodników (wynagrodzenia + premie za zwycięstwa) z przychodów minus pozostałe koszty, minus margines; premie najwyżej 30% funduszu
    const w = koszty.find((x) => x.tytul.startsWith("wynagrodzenia")), pr = koszty.find((x) => x.tytul.startsWith("premie"));
    const reszta = sum(przychody) - (sum(koszty) - (w?.kwota ?? 0) - (pr?.kwota ?? 0)); const fundusz = Math.max(w?.kwota ?? 0, zaokr(reszta * (1 - zPoziomu(MARGINES, szF))));
    // KONTROLA 154 (finanse 10 sezonów): premie mieszczą się w funduszu — gdy fundusz = zwroty z umów (dolna granica), premia nie dochodzi
    // ponad plan (dawniej dopisywana na wierzch dawała 15% drużyn II ligi z deficytem). MODEL: plan budżetu jak generatorFinansow.
    if (pr) pr.kwota = Math.min(pr.kwota, zaokr(fundusz * 0.3), Math.max(0, fundusz - (w?.kwota ?? 0))); if (w) w.kwota = Math.max(w.kwota, fundusz - (pr?.kwota ?? 0)); }
  else { const brak = sum(koszty) - sum(przychody); if (brak > 0) przychody.push({ tytul: "gmina i składki członków (pokrycie kosztów sezonu)", kwota: Math.ceil(brak / 100) * 100, model: true }); }
  return { druzyna, sezon: L.sezon, przychody, koszty, saldo: sum(przychody) - sum(koszty) };
}
