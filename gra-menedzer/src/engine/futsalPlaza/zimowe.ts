// H10 (sesja 3) — zimowe turnieje halowe w tle (MODEL GRY, opisany w README): w przerwie zimowej kluby piłki 11-osobowej grają
// jednodniowe turnieje halowe na przepisach futsalu. Brak ogólnopolskiego regulaminu — format, termin i uczestnicy to model:
// 8 drużyn (kluby osób gry + kluby z ich ligi), 2 grupy po 4 „każdy z każdym”, półfinały (A1–B2, B1–A2), mecz o 3. miejsce i finał
// tego samego dnia, druga sobota stycznia. Osobny los: losFP "zimoweFP". Mecze na przepisach futsalu (remis w ko → dogrywka, karne).
import type { StanGry } from "../types";
import { losFP } from "./stan";
import { sobotaOdT, zarejestruj } from "./swiat";
import type { DruzynaT } from "./turniej";

export const ZIMOWE = { druzyn: 8, grupa: 4, termin: [1, 8] as [number, number], tworzenie: "12-01" };
const silaKlubu = (poziom: number, f: number) => Math.round(Math.max(20, 82 - poziom * 6 + (f - 0.5) * 14));

zarejestruj({
  kod: "zimHala", dysc: "futsal", rodzaj: "zimowe", tag: "zimoweFP", ikona: "❄️", organ: "turniej towarzyski klubów (model gry)",
  nazwa: (R) => `Zimowy Turniej Halowy ${R + 1}`,
  edycje: (dzis) => { const y = Number(dzis.slice(0, 4)); return [y - 1, y].map((R) => ({ sezon: R, od: `${R}-${ZIMOWE.tworzenie}` })); },
  druzyny: (s, R, osoby) => {
    const r = losFP(s, "zimoweFP", R, "druzyny"); const ids: string[] = [];
    for (const { z } of osoby) if (z.klubId && s.kluby[z.klubId] && !ids.includes(z.klubId)) ids.push(z.klubId);
    const baza = ids[0] ? s.kluby[ids[0]] : undefined;
    const pula = Object.values(s.kluby).filter((k) => !ids.includes(k.id) && !k.wycofany && !k.pozaLiga && (!baza || k.poziom === baza.poziom) && (!baza?.woj || !k.woj || k.woj === baza.woj || baza.poziom <= 2));
    for (const k of r.tasuj(pula)) { if (ids.length >= ZIMOWE.druzyn) break; ids.push(k.id); }
    return ids.slice(0, ZIMOWE.druzyn).map((id): DruzynaT => { const k = s.kluby[id]; return { nazwa: k.nazwa, kraj: k.miasto, sila: silaKlubu(k.poziom, r.f()) }; });
  },
  etapy: (R) => { const d = sobotaOdT(R + 1, ...ZIMOWE.termin); return [
    { kod: "g", nazwa: "faza grupowa", data: d, typ: "grupy", grupa: ZIMOWE.grupa, awans: 2, neutralny: true, dni: [0, 0, 0] },
    { kod: "f4", nazwa: "półfinały i finał", data: d, typ: "final4", neutralny: true, dni: [0, 0] },
  ]; },
  osoba: (s, z, _o, E) => { const k = z.klubId ? s.kluby[z.klubId] : undefined; return k ? E.druzyny.findIndex((d) => d.nazwa === k.nazwa) : undefined; },
});
