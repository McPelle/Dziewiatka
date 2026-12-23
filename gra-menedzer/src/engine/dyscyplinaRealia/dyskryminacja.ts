// P27 — kary po meczu za zachowania dyskryminacyjne kibiców (osobno od procedury 3 kroków w trakcie meczu — spiker/bezpieczenstwo).
//  • PZPN (RD art. 67 § 1–2, zweryfikowane w 1.17 — generatorDyscypliny/przepisy.ts DYSKRYMINACJA): klub — kara pieniężna
//    co najmniej 5 000 zł (nakłada generatorDyscypliny/kibice), dodatkowo do 3 pkt ujemnych za pierwsze naruszenie, do 6 za
//    drugie; wśród kar zasadniczych m.in. mecz bez udziału publiczności. MODEL GRY (pewne: false): pierwsze naruszenie —
//    sama kara pieniężna; drugie w ciągu 2 sezonów (okres jak UEFA DR art. 25) — 3 pkt ujemne i mecz bez publiczności;
//    trzecie i kolejne — 6 pkt ujemnych i mecz bez publiczności.
//  • UEFA (DR 2024 art. 14 ust. 2–3, art. 25): co najmniej kara pieniężna i częściowe zamknięcie stadionu (mecz u siebie) albo
//    zakaz sprzedaży biletów kibicom gości (wyjazd); recydywa w ciągu 2 lat — środek dodatkowy z art. 14 ust. 3: mecz bez
//    publiczności. Kwota kary — model gry (jak inne kary UEFA w trybunyKibicow/uefa.ts).
import type { StanGry } from "../types";
import { DYSKRYMINACJA } from "../generatorDyscypliny/przepisy";
import { DYSKRYMINACJA_UEFA } from "./zrodla";

export interface WpisDyskryminacji { klubId: string; sezon: number; rozgrywki: "pzpn" | "uefa" }
type ZRejestrem = StanGry & { rejestrDyskryminacji?: WpisDyskryminacji[] };
const rejestr = (s: StanGry) => ((s as ZRejestrem).rejestrDyskryminacji ??= []);
/** Wcześniejsze naruszenia klubu w ciągu 2 sezonów (bieżący i poprzedni) w danych rozgrywkach. */
export const naruszeniaDyskryminacji = (s: StanGry, klubId: string, rozgrywki: "pzpn" | "uefa") =>
  rejestr(s).filter((x) => x.klubId === klubId && x.rozgrywki === rozgrywki && s.sezon - x.sezon < DYSKRYMINACJA_UEFA.recydywaLata).length;

export interface SankcjaPzpn { n: number; pkt: number; bezPublicznosci: boolean; tresc: string; pewne: boolean; zrodlo: string }
/** Rejestruje naruszenie (mecz z dyskryminacją w sektorze kibiców klubu) i zwraca sankcje dodatkowe po meczu. */
export function sankcjaDyskryminacjiPzpn(s: StanGry, klubId: string): SankcjaPzpn {
  const n = naruszeniaDyskryminacji(s, klubId, "pzpn") + 1;
  rejestr(s).push({ klubId, sezon: s.sezon, rozgrywki: "pzpn" });
  const pkt = n === 1 ? 0 : n === 2 ? DYSKRYMINACJA.maxPktPierwsze : DYSKRYMINACJA.maxPktDrugie;
  const bez = n >= 2;
  return { n, pkt, bezPublicznosci: bez, pewne: false, zrodlo: `${DYSKRYMINACJA.zrodlo} (wymiar w granicach przepisu przyjęty w grze)`,
    tresc: n === 1 ? "pierwsze naruszenie — kara pieniężna; kolejne naruszenie grozi odjęciem punktów i meczem bez publiczności"
      : `${n}. naruszenie w ciągu 2 sezonów — odjęcie ${pkt} pkt i rozegranie najbliższego meczu u siebie bez udziału publiczności` };
}

export interface SankcjaUefa { n: number; euro: number; zamkniecie: boolean; zakazWyjazdu: boolean; bezPublicznosci: boolean; tresc: string }
export function sankcjaDyskryminacjiUefa(s: StanGry, klubId: string, dom: boolean, poziomRenomy = 0.5): SankcjaUefa {
  const n = naruszeniaDyskryminacji(s, klubId, "uefa") + 1;
  rejestr(s).push({ klubId, sezon: s.sezon, rozgrywki: "uefa" });
  const euro = Math.round((40 + 20 * Math.min(3, n - 1)) * 1000 * (0.75 + poziomRenomy * 0.5) / 500) * 500; // model gry
  const rec = n >= 2;
  const tresc = `${euro.toLocaleString("pl-PL")} € kary${dom ? "; częściowe zamknięcie stadionu na najbliższy mecz u siebie" : "; zakaz sprzedaży biletów kibicom klubu na najbliższy mecz wyjazdowy"}${rec ? "; recydywa w ciągu 2 lat — najbliższy mecz u siebie bez publiczności" : ""}`;
  return { n, euro, zamkniecie: dom, zakazWyjazdu: !dom, bezPublicznosci: rec, tresc };
}
