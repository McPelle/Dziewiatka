// Punkt 39: zestawienie kartek i pauz drużyny — trzy OSOBNE ewidencje, jak w przepisach:
//  • liga — Regulamin Dyscyplinarny PZPN: 4. i 8. napomnienie = 1 mecz, 12. i każde kolejne czwarte = 2 mecze; od IV ligi
//    w dół o automatycznej pauzie decyduje wojewódzki ZPN (np. Śląski ZPN w okręgówce i klasie A — tylko kary pieniężne);
//    po czerwonej za dwie żółte obie żółte wliczają się do sumy (RD art. 63 § 4), pauza za czerwoną nakłada się na pauzę za kartki (kumulacja);
//  • Puchar Polski — osobna ewidencja: 2. napomnienie = 1 mecz, 4. = 2, każde kolejne parzyste = 2; zerowanie po ćwierćfinale;
//  • puchary UEFA — eliminacje: 3., 5., 7.… żółta = pauza; od fazy ligowej 4., 6.…; zerowanie po play-off i po ćwierćfinałach.
// Liczby biorą z ewidencji silnika (z.kartki, z.zawieszenie, s.puchar.kartki, s.uefa.kartki) — tu nic nie liczymy od nowa;
// dokładamy plan: na który mecz wypadnie pauza, kto „jedną od pauzy”, klasyfikacja fair play ligi z agregatów.
import { PAUZA_ZA_NAPOMNIENIA, PAUZA_PUCHAR, bezPauzyZaZolte, kwotaZaNapomnienie, TARYFA_ZOLTYCH } from "../generatorDyscypliny/przepisy";
import { zwiazekGracza } from "../generatorDyscypliny/organy";
import { pauzaZaZolta } from "../generatorPucharowEuropejskich/regulamin";
import { typLigi } from "../regulyZpn";
import type { StanGry, Zawodnik } from "../types";
import { LZ } from "./typy";
import { klasyfikacjaFairPlay } from "../fairPlay";
import { statySezonu } from "./odczyt";

export interface MeczPlanu { kolejka: number; rywal: string; dom: boolean }
export interface WierszKartek {
  z: Zawodnik;
  zolte: number;            // ewidencja ligowa (łatka 1.17: z obiema żółtymi z meczu zakończonego czerwoną za drugą żółtą)
  czerwone: number; zoltoCzerwone: number;
  pauza: number;            // mecze pauzy do odbycia (kumulacja)
  pauzaNa?: MeczPlanu[];    // mecze, które opuści
  doProgu: number | null;   // ile żółtych do pauzy (null = brak pauz za żółte w tej klasie)
  pauzaProgu: number;       // ile meczów da najbliższy próg
  kara?: number;            // kara pieniężna przy najbliższym progu (taryfikator ZPN)
  zagrozony: boolean;       // jedna żółta od pauzy
  nastepnyMecz?: MeczPlanu; // jeśli dostanie żółtą w nim — opuści kolejny (`stracony`)
  stracony?: MeczPlanu;
  pp?: { zolte: number; pauza: number; doProgu: number | null };
  ue?: { zolte: number; pauza: number; doProgu: number | null };
}
export interface ZestawienieKartek {
  wiersze: WierszKartek[];
  regula: string;           // opis przepisu w tej klasie (bez numerów artykułów)
  bezPauz: boolean;
  razem: { zolte: number; czerwone: number; zoltoCzerwone: number; pauzuja: number; zagrozeni: number };
  fairPlay: { klubId: string; pkt: number; zolte: number; czerwone: number; mecze: number }[]; // rosnąco (mniej = lepiej)
  miejsceFairPlay: number | null;
  pucharRegula: string; uefaRegula: string;
}

/** Najbliższe mecze ligowe klubu (od bieżącej kolejki). */
export function najblizszeMecze(s: StanGry, klubId: string, ile = 6): MeczPlanu[] {
  const k = s.kluby[klubId]; const liga = k ? s.ligi[k.poziom - 1] : undefined; if (!liga) return [];
  const out: MeczPlanu[] = [];
  for (let r = s.kolejka; r < liga.terminarz.length && out.length < ile; r++) {
    if (liga.wyniki[r]?.length && r < s.kolejka) continue;
    const p = liga.terminarz[r]?.find(([d, g]) => d === klubId || g === klubId);
    if (p) out.push({ kolejka: r, rywal: p[0] === klubId ? p[1] : p[0], dom: p[0] === klubId });
  }
  return out;
}

function nastepnyProg(kartki: number): { n: number; pauza: number } {
  for (let n = kartki + 1; n < kartki + 30; n++) { const p = PAUZA_ZA_NAPOMNIENIA.pauza(n); if (p > 0) return { n, pauza: p }; }
  return { n: kartki + 4, pauza: 1 };
}
/** Puchar: pauza przy 2., 4. i każdej kolejnej parzystej żółtej (progi z PAUZA_PUCHAR + silnik engine/puchar.ts). */
function progPucharu(zolte: number, _wm: boolean): number | null {
  const pierwszy = PAUZA_PUCHAR.progi[0]?.[0] ?? 2;
  const n = Math.max(pierwszy, zolte + 1 + ((zolte + 1) % 2));
  return n - zolte;
}

export function zestawienieKartek(s: StanGry): ZestawienieKartek {
  const k = s.kluby[s.mojKlub];
  const liga = k ? s.ligi[k.poziom - 1] : undefined;
  const typ = typLigi(liga?.nazwa ?? "");
  const zw = zwiazekGracza(s);
  const bez = !!bezPauzyZaZolte(zw.kod, typ);
  const plan = najblizszeMecze(s, s.mojKlub, 8);
  const pk = (s.puchar as unknown as { kartki?: { zolte: Record<string, number>; pauza: Record<string, number> } } | undefined)?.kartki;
  const uk = (s.uefa as unknown as { kartki?: { zolte: Record<string, number>; pauza: Record<string, number> } } | undefined)?.kartki;
  const uefaLigowa = !!(s.uefa as unknown as { kartki?: { z?: string[] } } | undefined)?.kartki?.z?.includes("LP");
  const wm = zw.kod === "WM";
  const wiersze: WierszKartek[] = [];
  for (const id of k?.zawodnicy ?? []) {
    const z = s.zawodnicy[id]; if (!z) continue;
    const st = statySezonu(s, z).wg.L;
    const zolte = z.kartki ?? 0;
    const pauza = Math.max(0, z.zawieszenie ?? 0);
    const prog = bez ? null : nastepnyProg(zolte);
    const doProgu = prog ? prog.n - zolte : null;
    const kara = bez && typ ? (() => { const t = TARYFA_ZOLTYCH[zw.kod]; if (!t) return undefined; const n = Math.ceil((zolte + 1) / t.prog) * t.prog; return kwotaZaNapomnienie(zw.kod, typ, n) || undefined; })() : undefined;
    const w: WierszKartek = {
      z, zolte, czerwone: st?.[LZ.czerwone] ?? 0, zoltoCzerwone: st?.[LZ.zoltoCzerwone] ?? 0, pauza,
      pauzaNa: pauza ? plan.slice(0, pauza) : undefined, doProgu, pauzaProgu: prog?.pauza ?? 0, kara,
      zagrozony: doProgu === 1 && pauza === 0,
    };
    if (w.zagrozony) { w.nastepnyMecz = plan[0]; w.stracony = plan.slice(1, 1 + (prog?.pauza ?? 1)).pop() ?? plan[1]; }
    const ppZ = pk?.zolte[id] ?? 0, ppP = pk?.pauza[id] ?? 0;
    if (ppZ || ppP) w.pp = { zolte: ppZ, pauza: ppP, doProgu: progPucharu(ppZ, wm) };
    const ueZ = uk?.zolte[id] ?? 0, ueP = uk?.pauza[id] ?? 0;
    if (ueZ || ueP) { let d: number | null = null; for (let n = ueZ + 1; n < ueZ + 6; n++) if (pauzaZaZolta(n, uefaLigowa)) { d = n - ueZ; break; } w.ue = { zolte: ueZ, pauza: ueP, doProgu: d }; }
    wiersze.push(w);
  }
  wiersze.sort((a, b) => b.pauza - a.pauza || Number(b.zagrozony) - Number(a.zagrozony) || b.zolte - a.zolte || (b.czerwone + b.zoltoCzerwone) - (a.czerwone + a.zoltoCzerwone));
  // klasyfikacja fair play ligi — wspólny moduł engine/fairPlay (żółta 1 pkt, żółto-czerwona i czerwona po 3 pkt)
  const fairPlay = liga ? klasyfikacjaFairPlay(s, liga).map((r) => ({ klubId: r.klubId, pkt: r.pkt, zolte: r.zolte, czerwone: r.czerwone + r.zoltoCzerwone, mecze: r.m })) : [];
  const ma = fairPlay.some((f) => f.mecze > 0);
  const miejsceFairPlay = ma ? fairPlay.findIndex((f) => f.klubId === s.mojKlub) + 1 || null : null;
  const regula = bez
    ? `${zw.mian}: w tej klasie za żółte kartki nie ma automatycznej pauzy — są kary pieniężne${TARYFA_ZOLTYCH[zw.kod] ? ` co ${TARYFA_ZOLTYCH[zw.kod].prog}. napomnienie` : ""}. Czerwona kartka nadal oznacza dyskwalifikację.`
    : (k?.poziom ?? 9) <= 4
      ? "Regulamin Dyscyplinarny PZPN: 4. i 8. żółta kartka — 1 mecz pauzy, 12. i każda kolejna czwarta — 2 mecze. Po czerwonej kartce za dwie żółte obie żółte wliczają się do sumy. Pauza za czerwoną dolicza się do pauzy za kartki."
      : `${zw.mian} stosuje progi PZPN: 4. i 8. żółta — 1 mecz, 12. i co czwarta kolejna — 2 mecze. Druga żółta w meczu = czerwona i 1 mecz pauzy.`;
  return {
    wiersze, regula, bezPauz: bez,
    razem: {
      zolte: wiersze.reduce((a, w) => a + w.zolte, 0), czerwone: wiersze.reduce((a, w) => a + w.czerwone, 0), zoltoCzerwone: wiersze.reduce((a, w) => a + w.zoltoCzerwone, 0),
      pauzuja: wiersze.filter((w) => w.pauza > 0).length, zagrozeni: wiersze.filter((w) => w.zagrozony).length,
    },
    fairPlay, miejsceFairPlay,
    pucharRegula: wm ? "Puchar Polski (etap ZPN): osobna ewidencja — 2. żółta 1 mecz, 4. żółta 1 mecz (regulamin WMZPN), kolejne parzyste — 2. Zerowanie po ćwierćfinale." : "Puchar Polski: osobna ewidencja — 2. żółta 1 mecz, 4. — 2 mecze, każda kolejna parzysta — 2. Kartki zerują się po ćwierćfinale.",
    uefaRegula: "Puchary UEFA: w eliminacjach pauza po 3., 5., 7. żółtej, od fazy ligowej po 4. i 6. Kartki zerują się po play-off i po ćwierćfinałach.",
  };
}
