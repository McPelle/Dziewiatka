// H13 (sesja 3) — Młodzieżowe Mistrzostwa Polski U-21 w piłce nożnej plażowej, w tle (wersja streszczona).
// Źródło: Regulamin Rozgrywek Piłki Plażowej na sezon 2026 (uchwała Zarządu PZPN nr II/29 z 19.02.2026) — rozgrywki MMP U-21 w katalogu
// rozgrywek PZPN; wycofanie z MMP U-21 → wykluczenie i 5000 zł kary (art. 12 ust. 1b); zgłoszenia do 18.05.2026 (art. 5 ust. 4–5);
// protokół 3–12 (art. 6 ust. 8); punktacja 3/2/1 (art. 8 ust. 1). Formuły turnieju regulamin nie podaje → MODEL GRY (README):
// 8 drużyn, 2 grupy po 4, półfinały A1–B2 / B1–A2, o 3. miejsce i finał, trzy dni od drugiej soboty sierpnia, obiekt neutralny;
// drużyny — zespoły U-21 klubów plażowych (z lig gry, inaczej fikcyjne); drużyna osoby: zawodnik, który w roku turnieju kończy najwyżej 21 lat
// i gra w piłkę plażową (wiek — model kategorii). Los: losFP "mmpPlazaFP".
import type { StanGry } from "../types";
import { dataB } from "../smaczkiB/stan";
import { losFP, stanFP } from "./stan";
import { MIASTA } from "./puchar";
import { sobotaOdT, zarejestruj } from "./swiat";
import type { DruzynaT } from "./turniej";

export const MMP_PLAZA = { druzyn: 8, wiekMax: 21, termin: [8, 8] as [number, number], tworzenie: "05-18" };
const RDZEN = ["Piasek", "Fala", "Mewa", "Bryza", "Wydma", "Muszla", "Latarnia", "Mola", "Przypływ", "Słońce"];
const rokUr = (s: StanGry, z: { dataUr?: string; wiek: number }) => (z.dataUr && /\d{4}$/.test(z.dataUr) ? Number(z.dataUr.slice(-4)) : dataB(s).getFullYear() - z.wiek);
export const juniorPlazowy = (s: StanGry, z: { dataUr?: string; wiek: number }, R: number) => R - rokUr(s, z) <= MMP_PLAZA.wiekMax && R - rokUr(s, z) >= 15;

zarejestruj({
  kod: "mmpPlazaU21", dysc: "plaza", rodzaj: "mlodziez", tag: "mmpPlazaFP", ikona: "🏖", organ: "PZPN — Komisja ds. Futsalu i Piłki Plażowej",
  nazwa: (R) => `Młodzieżowe Mistrzostwa Polski U-21 w piłce nożnej plażowej ${R}`,
  edycje: (dzis) => { const y = Number(dzis.slice(0, 4)); return [{ sezon: y, od: `${y}-${MMP_PLAZA.tworzenie}` }]; },
  druzyny: (s, R, osoby) => {
    const r = losFP(s, "mmpPlazaFP", R, "druzyny"); const out: DruzynaT[] = []; const uzyte = new Set<string>();
    for (const { z, o } of osoby) { const u = o.udzial.plaza; if (!u || u.sezon !== R || !juniorPlazowy(s, z, R)) continue; const n = `${u.druzyna} U-21`; if (!uzyte.has(n)) { uzyte.add(n); out.push({ nazwa: n, kraj: "", sila: Math.round(45 + r.f() * 30) }); } }
    const L = Object.values(stanFP(s).ligi).find((x) => x.kod === "pEkstra" && x.sezon === R);
    for (const d of r.tasuj([...(L?.druzyny ?? [])])) { if (out.length >= MMP_PLAZA.druzyn) break; const n = `${d.nazwa} U-21`; if (!uzyte.has(n)) { uzyte.add(n); out.push({ nazwa: n, kraj: d.miasto, sila: Math.round(Math.max(30, Math.min(80, d.sila - 8 + (r.f() - 0.5) * 16))) }); } }
    const woj = Object.keys(MIASTA);
    for (let p = 0; out.length < MMP_PLAZA.druzyn && p < 200; p++) { const m = r.wybierz(MIASTA[r.wybierz(woj)]); const n = `${r.wybierz(RDZEN)} ${m} U-21`; if (!uzyte.has(n)) { uzyte.add(n); out.push({ nazwa: n, kraj: m, sila: Math.round(35 + r.f() * 40) }); } }
    return out;
  },
  etapy: (R) => { const d = sobotaOdT(R, ...MMP_PLAZA.termin); return [
    { kod: "g", nazwa: "faza grupowa", data: d, typ: "grupy", grupa: 4, awans: 2, neutralny: true, dni: [0, 1, 1] },
    { kod: "f4", nazwa: "półfinały i finał", data: d, typ: "final4", neutralny: true, dni: [2, 2] },
  ]; },
  osoba: (s, z, o, E) => {
    const u = o.udzial.plaza ?? o.historia.find((h) => h.dysc === "plaza" && h.sezon === E.sezon); if (!u || u.sezon !== E.sezon || !juniorPlazowy(s, z, E.sezon)) return undefined;
    const n = `${u.druzyna} U-21`; const i = E.druzyny.findIndex((d) => d.nazwa === n); if (i >= 0) return i;
    // drużyna osoby zgłoszona po utworzeniu edycji — zastępuje ostatnią drużynę niezwiązaną z osobą (przed startem turnieju)
    const zajete = new Set(Object.values(E.osoby)); const k = [...E.druzyny.keys()].reverse().find((x) => !zajete.has(x));
    if (k === undefined) return undefined; E.druzyny[k] = { ...E.druzyny[k], nazwa: n }; return k;
  },
});
