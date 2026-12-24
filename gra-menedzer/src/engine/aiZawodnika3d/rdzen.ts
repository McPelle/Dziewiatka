// AI zawodnika 3D (sesja 6) — adapter do haka rdzenia sesji 4 (src/ui/mecz3d/rdzen/hakAI.ts: AiZewnetrzne = (m) => IntencjaZawodnika[]).
// Typy wejścia poniżej odwzorowują hakAI.ts strukturalnie (bez importu z ui — silnik nie zależy od warstwy widoku).
// Różnice formatu: piłka p/v = [x, y(w górę), z]; kondycja 0–1; zamiast jednego wymogu — kolejka `wymogi` (do 3); klub, formacja,
// nastawienie i minuta — z meczu na żywo (MeczLive), który odgrywa rdzeń.
import type { MeczLive } from "../meczNaZywo";
import type { StanGry } from "../types";
import { decyzjeTicku } from "./decyzje";
import type { IntencjaZawodnika, MigawkaSwiata, V2 } from "./typy";

export interface MigawkaRdzenia {
  t: number; ziarno: string;
  pilka: { p: [number, number, number]; v: [number, number, number]; wlasciciel?: string; wLocie?: { odbiorca?: string; czas?: number } };
  posiada: 0 | 1 | null;
  druzyny: [DruzynaRdzenia, DruzynaRdzenia];
  przepis?: { rodzaj: string; sd?: 0 | 1; miejsce: [number, number] };
  wymogi: { typ: "podanie" | "strzal" | "prowadzenie" | "przerwa"; kto?: string; doKogo?: string; cel: [number, number]; za: number }[];
}
interface DruzynaRdzenia { sd: 0 | 1; kier: 1 | -1; zawodnicy: { id: string; p: [number, number]; v: [number, number]; h: [number, number]; kondycja: number; bramkarz: boolean; sterowany?: true }[] }

const RODZAJE = new Set(["rozny", "wolny", "karny", "aut", "rzutOdBramki", "wznowienie"]);

/** Przekład migawki rdzenia na migawkę modułu AI (z danymi meczu na żywo). */
export function migawkaZRdzenia(s: StanGry, mr: MigawkaRdzenia, mecz: MeczLive | undefined = s.meczLive): MigawkaSwiata {
  const zesp = (sd: 0 | 1) => (sd === 0 ? mecz?.dom : mecz?.gosc);
  const druzyny = mr.druzyny.map((d) => {
    const z = zesp(d.sd);
    return {
      klubId: z?.klubId ?? "", kier: d.kier, formacja: z?.formacja ?? "4-4-2", nastawienie: z?.nastawienie ?? "zrownowazone",
      zawodnicy: d.zawodnicy.map((x) => ({ id: x.id, p: x.p, v: x.v, kondycja: x.kondycja <= 1 ? x.kondycja * 100 : x.kondycja, ...(x.sterowany ? { sterowany: true } : {}) })),
    };
  }) as MigawkaSwiata["druzyny"];
  const w = [...mr.wymogi].sort((a, b) => a.za - b.za)[0];
  const graczSd = mecz && !mecz.tlo ? (mecz.moja === "dom" ? 0 : 1) : undefined;
  return {
    t: mr.t, min: mecz?.min ?? 0, polowa: mecz?.polowa ?? 1, ziarno: mr.ziarno,
    pilka: { p: [mr.pilka.p[0], mr.pilka.p[2], mr.pilka.p[1]], v: [mr.pilka.v[0], mr.pilka.v[2], mr.pilka.v[1]], ...(mr.pilka.wlasciciel ? { wlasciciel: mr.pilka.wlasciciel } : {}), ...(mr.pilka.wLocie ? { wLocie: mr.pilka.wLocie } : {}) },
    posiada: mr.posiada, druzyny, ...(mecz ? { wynik: [mecz.gd, mecz.gg] as [number, number] } : {}),
    ...(mr.przepis && RODZAJE.has(mr.przepis.rodzaj) && mr.przepis.sd != null ? { przepis: { rodzaj: mr.przepis.rodzaj as NonNullable<MigawkaSwiata["przepis"]>["rodzaj"], sd: mr.przepis.sd, miejsce: mr.przepis.miejsce as V2 } } : {}),
    ...(w ? { wymog: { typ: w.typ, za: w.za, cel: w.cel as V2, ...(w.kto ? { kto: w.kto } : {}), ...(w.doKogo ? { doKogo: w.doKogo } : {}) } } : {}),
    ...(graczSd != null ? { graczSd: graczSd as 0 | 1 } : {}),
  };
}

/** Funkcja dla haka rdzenia (`odgrywaczMeczu(s, m, { ai: aiDlaRdzenia(s, m) })`). Wyjątek nie zatrzymuje meczu — wtedy AI rdzenia. */
export function aiDlaRdzenia(s: StanGry, mecz?: MeczLive): (mr: MigawkaRdzenia) => IntencjaZawodnika[] {
  return (mr) => { try { return decyzjeTicku(s, migawkaZRdzenia(s, mr, mecz ?? s.meczLive)); } catch { return []; } };
}
