// H14 (sesja 3) — rozgrywki kobiet w hali i na plaży, w tle (katalog + tabele; postacie gry to mężczyźni — bez osób w składach).
// Futsal kobiet:
//  • Ekstraliga Futsalu Kobiet — Regulamin Rozgrywek o Mistrzostwo Ekstraligi Futsalu Kobiet na sezon 2021/2022 i następne (PZPN), art. 1:
//    12 drużyn w 2 grupach po 6 (I — północ, II — południe), mecz i rewanż; miejsca 1–4 → ćwierćfinały w dwumeczach II4–I1, II3–I2, I3–II2,
//    I4–II1; Final Four (półfinały, mecz o 3. miejsce, finał; gospodarza wybiera Komisja ds. Futsalu i Piłki Plażowej PZPN); 6. miejsca spadają,
//    5. miejsca — baraż z 2. drużynami grup I ligi.
//  • I liga futsalu kobiet — uchwała Zarządu PZPN nr VIII/130 z 30.08.2017: 2 grupy po maks. 6 drużyn, zwycięzcy grup awansują, 2. miejsca — baraż.
//  • Puchar Polski w Futsalu Kobiet — uchwała Zarządu PZPN nr II/30 z 11.08.2025: etap I w WZPN (16 zdobywców) → runda wstępna (16) → I runda
//    (8 + 32 drużyny I ligi) → 1/16 (+12 Ekstraligi) → 1/8 → 1/4 → 1/2 jednym meczem (gospodarz — niższa klasa) → finał w dwumeczu (pkt 10.1).
// Piłka plażowa kobiet — Regulamin Rozgrywek Piłki Plażowej na sezon 2026 (uchwała Zarządu PZPN nr II/29 z 19.02.2026): art. 1 ust. 1 f–h;
//  • Ekstraklasa kobiet (art. 2 ust. 3 pkt 7): maks. 6 drużyn, każdy z każdym (jedna runda — art. 2 ust. 1), wszystkie grają w MP;
//  • Puchar Polski kobiet (pkt 6): formuła wg liczby zgłoszeń (Komisja) — MODEL: 8 drużyn, ćwierćfinały, półfinały, finał;
//  • Mistrzostwa Polski kobiet (pkt 8): 8 drużyn — 6 z Ekstraklasy + 2 z Pucharu; grupa 1: miejsca 1, 4, 5 Ekstraklasy + drużyna z Pucharu,
//    grupa 2: miejsca 2, 3, 6 + zdobywca Pucharu.
// MODEL GRY (README): drużyny i siła (fikcyjne — brak oficjalnych list w dostępnych źródłach), terminy, przydział ZPN do grup Ekstraligi
// (jak grupy I ligi futsalu mężczyzn), losowanie par Pucharu bez makroregionów, po grupach MP kobiet finał zwycięzców i mecz o 3. miejsce drugich.
// Los: losFP "kobietyFP".
import type { StanGry } from "../types";
import { losFP } from "./stan";
import { MIASTA } from "./puchar";
import { GRUPY_I_LIGI } from "./piramida";
import { odczytSwiata, type DruzynaT } from "./turniej";
import { sobotaOdT, zarejestruj } from "./swiat";

const RDZEN_K = ["Iskra", "Perła", "Gwiazda", "Wilga", "Sarenka", "Lotos", "Jaskółka", "Akwarela", "Malwa", "Nike", "Sowa", "Kalina"];
function druzynyK(s: StanGry, kod: string, R: number, n: number, woj: string[], silaOd: number, silaZakres: number, uzyte = new Set<string>()): DruzynaT[] {
  const r = losFP(s, "kobietyFP", kod, R, woj.join(","), n); const out: DruzynaT[] = [];
  for (let p = 0; out.length < n && p < 400; p++) {
    const w = woj[out.length % woj.length]; const m = r.wybierz(MIASTA[w] ?? ["Warszawa"]); const nazwa = `${r.wybierz(RDZEN_K)} ${m}`;
    if (uzyte.has(nazwa)) continue; uzyte.add(nazwa); out.push({ nazwa, kraj: m, sila: Math.round(silaOd + r.f() * silaZakres) });
  }
  return out;
}
const co14 = (n: number, od = 0) => Array.from({ length: n }, (_, i) => od + i * 14);
export const KOBIETY = {
  ekstraliga: { druzyn: 12, grup: 2, wGrupie: 6, cf: [[[1, 4], [0, 1]], [[1, 3], [0, 2]], [[0, 3], [1, 2]], [[0, 4], [1, 1]]] as [[number, number], [number, number]][], spadek: 6, baraz: 5 },
  iLiga: { grup: 2, wGrupie: 6 }, pp: { wzpn: 16, iLiga: 32, ekstraliga: 12 },
  plaza: { ekstraklasa: 6, mp: 8, grupyMP: [[0, 3, 4, 7], [1, 2, 5, 6]] },
};

zarejestruj({
  kod: "ekstraligaK", dysc: "futsal", rodzaj: "kobiety", tag: "kobietyFP", ikona: "♀️", organ: "PZPN",
  nazwa: (R) => `Ekstraliga Futsalu Kobiet ${R}/${String(R + 1).slice(2)}`,
  edycje: (dzis) => { const y = Number(dzis.slice(0, 4)); return [y - 1, y].map((R) => ({ sezon: R, od: `${R}-09-15` })); },
  druzyny: (s, R) => { const u = new Set<string>(); return [...druzynyK(s, "ekstraligaK", R, 6, GRUPY_I_LIGI[0].woj, 45, 35, u), ...druzynyK(s, "ekstraligaK", R, 6, GRUPY_I_LIGI[1].woj, 45, 35, u)]; },
  etapy: (R) => [
    { kod: "g", nazwa: "faza zasadnicza", data: sobotaOdT(R, 10, 1), typ: "grupy", grupyStale: [[0, 1, 2, 3, 4, 5], [6, 7, 8, 9, 10, 11]], rewanz: true, awans: 4, dni: co14(10) },
    { kod: "cf", nazwa: "ćwierćfinał", data: sobotaOdT(R + 1, 4, 1), typ: "dwumecz", pary: KOBIETY.ekstraliga.cf, dni: [0, 7] },
    { kod: "f4", nazwa: "Final Four", data: sobotaOdT(R + 1, 5, 8), typ: "final4", neutralny: true, dni: [0, 1] },
  ],
});
zarejestruj({
  kod: "iLigaK", dysc: "futsal", rodzaj: "kobiety", tag: "kobietyFP", ikona: "♀️", organ: "PZPN",
  nazwa: (R) => `I liga futsalu kobiet ${R}/${String(R + 1).slice(2)}`,
  edycje: (dzis) => { const y = Number(dzis.slice(0, 4)); return [y - 1, y].map((R) => ({ sezon: R, od: `${R}-09-15` })); },
  druzyny: (s, R) => { const u = new Set<string>(); return [...druzynyK(s, "iLigaK", R, 6, GRUPY_I_LIGI[0].woj, 25, 30, u), ...druzynyK(s, "iLigaK", R, 6, GRUPY_I_LIGI[1].woj, 25, 30, u)]; },
  etapy: (R) => [{ kod: "g", nazwa: "rozgrywki grupowe", data: sobotaOdT(R, 10, 8), typ: "grupy", grupyStale: [[0, 1, 2, 3, 4, 5], [6, 7, 8, 9, 10, 11]], rewanz: true, awans: 1, dni: co14(10) }],
});
zarejestruj({
  kod: "ppK", dysc: "futsal", rodzaj: "kobiety", tag: "kobietyFP", ikona: "♀️", organ: "PZPN (etap I — WZPN)",
  nazwa: (R) => `Puchar Polski w Futsalu Kobiet ${R}/${String(R + 1).slice(2)}`,
  edycje: (dzis) => { const y = Number(dzis.slice(0, 4)); return [y - 1, y].map((R) => ({ sezon: R, od: `${R}-09-15` })); },
  druzyny: (s, R) => { const u = new Set<string>(); const W = Object.keys(MIASTA);
    return [...druzynyK(s, "ppK", R, 16, W, 10, 25, u), ...druzynyK(s, "ppK", R, 32, W, 25, 30, u), ...druzynyK(s, "ppK", R, 12, W, 45, 35, u)]; },
  etapy: (R) => { const sob = (m: number, d: number, r = R) => sobotaOdT(r, m, d); const iL = Array.from({ length: 32 }, (_, i) => 16 + i), ek = Array.from({ length: 12 }, (_, i) => 48 + i);
    return [
      { kod: "rw", nazwa: "runda wstępna", data: sob(10, 17), typ: "ko", wchodza: Array.from({ length: 16 }, (_, i) => i), losuj: true, gospodarzSlabszy: true },
      { kod: "r1", nazwa: "I runda", data: sob(11, 14), typ: "ko", wchodza: iL, losuj: true, gospodarzSlabszy: true },
      { kod: "r16", nazwa: "1/16 finału", data: sob(12, 5), typ: "ko", wchodza: ek, losuj: true, gospodarzSlabszy: true },
      { kod: "r8", nazwa: "1/8 finału", data: sob(2, 6, R + 1), typ: "ko", losuj: true, gospodarzSlabszy: true },
      { kod: "r4", nazwa: "1/4 finału", data: sob(3, 6, R + 1), typ: "ko", losuj: true, gospodarzSlabszy: true },
      { kod: "r2", nazwa: "1/2 finału", data: sob(4, 3, R + 1), typ: "ko", losuj: true, gospodarzSlabszy: true },
      { kod: "f", nazwa: "finał", data: sob(5, 1, R + 1), typ: "dwumecz", dni: [0, 7] },
    ]; },
});
// piłka plażowa kobiet (rok kalendarzowy)
const edycjePlazy = (od: string) => (dzis: string) => { const y = Number(dzis.slice(0, 4)); return [{ sezon: y, od: `${y}-${od}` }]; };
zarejestruj({
  kod: "plazaEKK", dysc: "plaza", rodzaj: "kobiety", tag: "kobietyFP", ikona: "♀️", organ: "PZPN",
  nazwa: (R) => `Ekstraklasa piłki nożnej plażowej kobiet ${R}`, edycje: edycjePlazy("05-18"),
  druzyny: (s, R) => druzynyK(s, "plazaEKK", R, KOBIETY.plaza.ekstraklasa, Object.keys(MIASTA), 40, 40),
  etapy: (R) => [{ kod: "g", nazwa: "turniej ligowy", data: sobotaOdT(R, 7, 4), typ: "grupy", grupyStale: [[0, 1, 2, 3, 4, 5]], awans: 6, neutralny: true, dni: [0, 0, 1, 1, 2] }],
});
zarejestruj({
  kod: "plazaPPK", dysc: "plaza", rodzaj: "kobiety", tag: "kobietyFP", ikona: "♀️", organ: "PZPN",
  nazwa: (R) => `Puchar Polski kobiet w piłce nożnej plażowej ${R}`, edycje: edycjePlazy("05-18"),
  druzyny: (s, R) => { const W = odczytSwiata(s)?.[`plazaEKK|${R}`]; const u = new Set((W?.druzyny ?? []).map((d) => d.nazwa)); return [...(W?.druzyny ?? druzynyK(s, "plazaEKK", R, 6, Object.keys(MIASTA), 40, 40)), ...druzynyK(s, "plazaPPK", R, 2, Object.keys(MIASTA), 25, 35, u)]; },
  etapy: (R) => [
    { kod: "cf", nazwa: "ćwierćfinał", data: sobotaOdT(R, 7, 18), typ: "ko", losuj: true, neutralny: true },
    { kod: "f4", nazwa: "półfinały i finał", data: sobotaOdT(R, 7, 18), typ: "final4", neutralny: true, dni: [1, 1] },
  ],
});
zarejestruj({
  kod: "plazaMPK", dysc: "plaza", rodzaj: "kobiety", tag: "kobietyFP", ikona: "♀️", organ: "PZPN",
  nazwa: (R) => `Mistrzostwa Polski kobiet w piłce nożnej plażowej ${R}`, edycje: edycjePlazy("08-01"),
  druzyny: (s, R) => {
    const W = odczytSwiata(s); const EK = W?.[`plazaEKK|${R}`], PP = W?.[`plazaPPK|${R}`];
    if (!EK?.koniec || !EK.etapy[0]?.tabele) return druzynyK(s, "plazaMPK", R, 8, Object.keys(MIASTA), 30, 45);
    const ek = EK.etapy[0].tabele[0].map((w) => EK.druzyny[w.i]);
    const pp = (PP?.klasyfikacja ?? []).map((i) => PP!.druzyny[i]).filter((d) => !ek.some((x) => x.nazwa === d.nazwa));
    const dop = druzynyK(s, "plazaMPK", R, 2, Object.keys(MIASTA), 25, 35, new Set(ek.map((d) => d.nazwa)));
    return [...ek, pp[0] ?? dop[0], pp[1] ?? dop[1]]; // 0–5: miejsca 1–6 Ekstraklasy, 6: najlepsza drużyna Pucharu spoza Ekstraklasy, 7: druga
  },
  etapy: (R) => { const d = sobotaOdT(R, 8, 15); return [
    { kod: "g", nazwa: "faza grupowa", data: d, typ: "grupy", grupyStale: KOBIETY.plaza.grupyMP, awans: 2, neutralny: true, dni: [0, 0, 1] },
    { kod: "o3", nazwa: "mecz o 3. miejsce", data: d, typ: "ko", zEtapu: ["g"], pary: [[[0, 2], [1, 2]]], neutralny: true, dni: [2] },
    { kod: "f", nazwa: "finał", data: d, typ: "ko", zEtapu: ["g"], pary: [[[0, 1], [1, 1]]], neutralny: true, dni: [2] },
  ]; },
});
