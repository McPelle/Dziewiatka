// Łatka 1.9 — transfer do klubu, z którym kibice dawnego klubu mają kosę: reakcja trybun (transparent, gwizdy przy
// najbliższym meczu tych klubów). Wołane z engine/rejestrTransferow.zapiszTransfer — jedyny punkt zapisu ruchów
// zawodników w obu trybach (menedżer i kariera zawodnika). Deterministycznie (ziarno: zawodnik + sezon).
import { Los } from "../generatorKibicow/los";
import { dopKlubu, imieINazwisko } from "../odmiana";
import type { StanGry, Zawodnik } from "../types";
import { relacjaKlubow } from "./siec";
import { zapewnijKibiceRelacji } from "./stan";
import { TRANSPARENTY_TRANSFER } from "./mecz";
import { podpisKlubow } from "../podpisKlubow";

/** Typy ruchu, przy których zawodnik realnie zmienia klub z własnej woli/umowy (bez powrotów z wypożyczeń, końców kariery). */
const RUCHY = new Set(["kupno", "wolny", "wypozyczenie", "klauzula", "bosman", "umowaWstepna", "transfer", "zgoda", "wymiana", "testy", "skauting", "odkup"]);
const _nazwy = new WeakMap<object, { n: string; m: Map<string, string> }>(); // n: podpis klubów (sesja 2: nowa nazwa klubu też trafia do mapy)
function idKlubu(s: StanGry, nazwa: string | undefined): string | undefined {
  if (!nazwa || !s.kluby) return undefined;
  const n = podpisKlubow(s.kluby); let c = _nazwy.get(s.kluby);
  if (!c || c.n !== n) {
    const m = new Map<string, string>(); for (const k of Object.values(s.kluby)) if (k && !m.has(k.nazwa)) m.set(k.nazwa, k.id);
    c = { n, m }; _nazwy.set(s.kluby, c);
  }
  return c.m.get(nazwa);
}

/** Reakcja kibiców na transfer (zwraca tekst wiadomości dla klubu gracza albo null). */
export function reakcjaNaTransfer(s: StanGry, z: Zawodnik, od: string | undefined, doK: string | undefined, typ: string): string | null {
  if (!RUCHY.has(typ) || !od || !doK || od === doK || !s.kluby) return null;
  const odId = idKlubu(s, od), doId = idKlubu(s, doK); if (!odId || !doId) return null;
  const rel = relacjaKlubow(s, odId, doId); if (rel?.typ !== "kosa") return null;
  const st = zapewnijKibiceRelacji(s);
  if (st.transfery.some((t) => t.z === z.id && t.od === odId && t.do === doId && t.sezon === s.sezon)) return null;
  st.transfery.push({ z: z.id, od: odId, do: doId, sezon: s.sezon });
  if (typeof z.morale === "number") z.morale = Math.max(0, z.morale - 3);
  if (odId !== s.mojKlub && doId !== s.mojKlub) return null;
  const los = new Los(`tr|${s.sezon}|${z.id}|${odId}`);
  const kto = imieINazwisko(z);
  const tekst = odId === s.mojKlub
    ? `😤 ${kto} odchodzi do ${dopKlubu(doK)} — klubu, z którym nasi kibice mają kosę. Na płocie pojawił się transparent „${los.jeden(TRANSPARENTY_TRANSFER)}”, a przy najbliższym meczu obu drużyn będą gwizdy.`
    : `😬 ${kto} przychodzi z ${dopKlubu(od)} — kibice obu klubów mają kosę. Na naszej trybunie część fanów przyjęła go chłodno, a trybuna ${dopKlubu(od)} szykuje gwizdy na najbliższy mecz.`;
  s.wiadomosci?.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst });
  return tekst;
}
