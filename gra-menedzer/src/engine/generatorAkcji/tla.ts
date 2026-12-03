// Mecze tła (zwykła symulacja engine/mecz.ts): przy golu zapisujemy tylko KRÓTKI kod akcji (kilkanaście bajtów w zapisie),
// a pełny opis składamy leniwie przy wyświetlaniu — deterministycznie z ziarna (mecz, minuta, strzelec, kod).
// Format kodu: „budowa[~s|~g|~d][@asystentId][!b]” lub „rozny:wariant[@wykonawcaId]”, „wolny:wariant[!b]”, „karny:wariant”.
// ~s sam na sam, ~g główka, ~d z dystansu (mecze tła: główka/dystans wynikają z Zdarzenie.opis; mecze na żywo zapisują je w kodzie).
import type { Nastawienie, StanGry, Wynik, Zawodnik, Zdarzenie } from "../types";
import { aktorzyZDruzyny, budujAkcje, NAZWA_BUDOWY, type Budowa, type Finisz } from "./akcje";
import { komentarzBledu, opisBleduBramkarza, szansaBleduBramkarza } from "./bramkarze";
import { Los } from "./los";
import { formy } from "./osoby";
import { tekstGolaZRoznego, tekstGolaZWolnego, tekstKarnegoGol, wariantKarnego, wariantRoznego, wariantWolnego, type WariantKarnego, type WariantRoznego, type WariantWolnego } from "./stale";
import { charakterTrenera, stylAkcjiTrenera } from "./trenerAI";
import { golUznanySporny } from "./sporne";

export interface GolTla { domId: string; goscId: string; klubId: string; min: number; strzelec: Zawodnik; asystent?: Zawodnik; typ: "karny" | "wolny" | "rozny" | "zGry"; rodz: "glowa" | "dystans" | "pole" | "sfg"; nastawienie?: Nastawienie; roznica?: number }

const rywalBramkarz = (s: StanGry, klubId: string): Zawodnik | undefined =>
  (s.kluby[klubId]?.zawodnicy ?? []).map((id) => s.zawodnicy[id]).filter((z) => z && z.poz === "BR" && z.kontuzja === 0).sort((a, b) => b.umiej - a.umiej)[0];

const finiszZ = (rodz: GolTla["rodz"], L: Los): Finisz => (rodz === "glowa" ? "glowka" : rodz === "dystans" ? "dalekie" : L.szansa(0.28) ? "samnasam" : "pole");

/** Kod akcji gola meczu tła (wołane w zagrajMecz). Bez Math.random — nie zmienia przebiegu symulacji. */
export function kodAkcjiGola(s: StanGry, g: GolTla): string {
  const L = new Los(`tlo|${s.sezon}|${s.kolejka}|${g.domId}|${g.goscId}|${g.min}|${g.strzelec.id}`);
  const poziom = s.kluby[g.domId]?.poziom ?? 6;
  const rywal = g.klubId === g.domId ? g.goscId : g.domId;
  if (g.typ === "karny") return `karny:${wariantKarnego(L, g.strzelec)}`;
  if (g.typ === "rozny") return `rozny:${wariantRoznego(L)}${g.asystent ? `@${g.asystent.id}` : ""}`;
  const br = rywalBramkarz(s, rywal);
  if (g.typ === "wolny") return `wolny:${wariantWolnego(L, g.strzelec)}${L.szansa(szansaBleduBramkarza(poziom, br, "wolny")) ? "!b" : ""}`;
  const finisz = finiszZ(g.rodz, L);
  const ch = charakterTrenera(s, g.klubId);
  const styl = stylAkcjiTrenera(ch, g.nastawienie ?? "zrownowazone", g.roznica ?? 0, g.min, L);
  const P = budujAkcje({ L: L.pod("b"), poziom, finisz, styl, aktorzy: { strzelec: g.strzelec, asystent: g.asystent }, minuta: g.min });
  const blad = L.szansa(szansaBleduBramkarza(poziom, br, finisz));
  return `${P.budowa}${finisz === "samnasam" ? "~s" : ""}${g.asystent ? `@${g.asystent.id}` : ""}${blad ? "!b" : ""}`;
}

/** Kod akcji gola z meczu NA ŻYWO (meczNaZywo → ScenGol.akcja → meczZeScenariusza → Zdarzenie.akcja). */
export function kodAkcjiNaZywo(a: { rodzaj: "zGry"; budowa: Budowa; finisz: Finisz; asystent?: string; blad?: boolean } | { rodzaj: "rozny" | "wolny" | "karny"; wariant: string; asystent?: string; blad?: boolean }): string {
  const as = a.asystent ? `@${a.asystent}` : "", b = a.blad ? "!b" : "";
  if (a.rodzaj === "zGry") return `${a.budowa}${({ samnasam: "~s", glowka: "~g", dalekie: "~d", pole: "" } as Record<Finisz, string>)[a.finisz]}${as}${b}`;
  return `${a.rodzaj}:${a.wariant}${a.rodzaj === "rozny" ? as : ""}${a.rodzaj === "wolny" ? b : ""}`;
}
/** Krótki opis sposobu (Zdarzenie.opis gola) z kodu — ten sam słownik co mecze tła. */
export function opisSposobuZKodu(kod: string | undefined): string {
  if (!kod) return "";
  const k = czytajKod(kod);
  return k.rodzaj === "karny" ? "rzut karny" : k.rodzaj === "wolny" ? "rzut wolny" : k.rodzaj === "rozny" ? "główką po rzucie rożnym" : k.finisz === "glowka" ? "główką" : k.finisz === "dalekie" ? "strzał z dystansu" : "";
}

export interface Kod { rodzaj: string; wariant?: string; asystent?: string; blad: boolean; samnasam: boolean; finisz?: Finisz }
/** Rozbiór kodu akcji (do transmisji, relacji, etykiet). */
export function czytajKod(k: string): Kod {
  const blad = k.includes("!b"); k = k.replace("!b", "");
  const fm = /~([sgd])/.exec(k); k = k.replace(/~[sgd]/, "");
  const finisz: Finisz | undefined = fm ? ({ s: "samnasam", g: "glowka", d: "dalekie" } as Record<string, Finisz>)[fm[1]] : undefined;
  const [glowna, asystent] = k.split("@");
  const [rodzaj, wariant] = glowna.split(":");
  return { rodzaj, wariant, asystent, blad, samnasam: finisz === "samnasam", finisz };
}

/** Krótka etykieta akcji (np. do listy zdarzeń): „kontratak”, „rzut rożny na bliższy słupek”. */
export function etykietaAkcji(kod: string | undefined): string | null {
  if (!kod) return null;
  const k = czytajKod(kod);
  if (k.rodzaj === "karny") return "rzut karny";
  if (k.rodzaj === "rozny") return "po rzucie rożnym";
  if (k.rodzaj === "wolny") return "z rzutu wolnego";
  const n = NAZWA_BUDOWY[k.rodzaj as Budowa];
  return n ? n + (k.blad ? " · błąd bramkarza" : "") : null;
}

/** Pełny opis gola z meczu tła (leniwie, deterministycznie). null — brak kodu (stare zapisy). */
export function opisGolaTla(s: StanGry, w: Wynik, z: Zdarzenie): string | null {
  if (z.typ !== "gol" || !z.akcja) return null;
  const k = czytajKod(z.akcja);
  const L = new Los(`opis|${w.dom}|${w.gosc}|${z.min}|${z.zawodnikId}|${z.akcja}`);
  const st = s.zawodnicy[z.zawodnikId]; if (!st) return null;
  const rywal = z.klubId === w.dom ? w.gosc : w.dom;
  const br = rywalBramkarz(s, rywal);
  const poziom = s.kluby[w.dom]?.poziom ?? 6;
  const as = k.asystent ? s.zawodnicy[k.asystent] : undefined;
  if (k.rodzaj === "karny") return tekstKarnegoGol(L, (k.wariant ?? "rog") as WariantKarnego, formy(st), formy(br)).replace(/^⚽ GOL! /, "");
  if (k.rodzaj === "rozny") return tekstGolaZRoznego(L, (k.wariant ?? "bliski") as WariantRoznego, as ? formy(as) : null, formy(st)).replace(/^⚽ GOL po rzucie rożnym! (?:(\p{Lu})(?!\.))?/u, (_, x?: string) => "Rzut rożny: " + (x ? x.toLowerCase() : ""));
  let t: string;
  if (k.rodzaj === "wolny") t = tekstGolaZWolnego(L, (k.wariant ?? "nadMurem") as WariantWolnego, formy(st)).replace(/^⚽ GOL z rzutu wolnego! (?:(\p{Lu})(?!\.))?/u, (_, x?: string) => "Rzut wolny: " + (x ? x.toLowerCase() : ""));
  else {
    const finisz: Finisz = k.finisz ?? (z.opis.includes("główk") ? "glowka" : z.opis.includes("dystans") ? "dalekie" : "pole");
    const kadra = (s.kluby[z.klubId]?.zawodnicy ?? []).map((id) => s.zawodnicy[id]).filter(Boolean);
    const rywale = (s.kluby[rywal]?.zawodnicy ?? []).map((id) => s.zawodnicy[id]).filter((x) => x && x.poz === "OBR");
    const akt = aktorzyZDruzyny(kadra, L, { strzelec: st, asystent: as, rywal: rywale.length ? L.wez(rywale) : undefined, rywalBramkarz: br });
    const P = budujAkcje({ L, poziom, finisz, budowa: k.rodzaj as Budowa, aktorzy: akt });
    const fs = formy(st), juz = P.tekst.includes(fs.M) || P.tekst.includes(fs.D) || P.tekst.includes(fs.N);
    const kto = juz ? "" : `${fs.M} `; // strzelec już wymieniony — bez powtarzania nazwiska
    const fin = finisz === "glowka" ? `${kto}${L.wez(juz ? ["uderza głową do siatki", "trąca piłkę głową do bramki", "wygrywa walkę w powietrzu i trafia"] : ["głową do siatki", "trąca piłkę głową", "wygrywa walkę w powietrzu"])}` : finisz === "dalekie" ? `${kto}${L.wez(["uderza z dystansu", "huknął zza pola karnego", "strzela z dwudziestu metrów"])}` : finisz === "samnasam" ? `${kto}${L.wez(["mija bramkarza", "pewnie wykańcza sam na sam", "lobuje wychodzącego bramkarza"])}` : `${kto}${L.wez(["wykańcza z bliska", "strzela po ziemi w róg", "dopada do piłki i trafia"])}`;
    t = `${P.tekst.replace(/\.$/, "")} — ${fin}.`;
  }
  if (k.blad && br) t += ` Ale to prezent: ${opisBleduBramkarza(L, formy(br), k.rodzaj === "wolny" ? "wolny" : "pole", poziom)}. ${komentarzBledu(L, formy(br), poziom)}`;
  return t.replace(/\s+/g, " ").replace(/!\./g, "!");
}

/** Opis interwencji VAR w meczu tła powiązany z prawdziwym golem (zamiast ogólnika). Bez golów — null. */
export function opisVarTla(s: StanGry, domId: string, goscId: string, gole: { min: number; zawodnikId: string }[], ziarno: string): { min: number; opis: string } | null {
  if (!gole.length) return null;
  const L = new Los(`var|${s.sezon}|${s.kolejka}|${domId}|${goscId}|${ziarno}`);
  const g = L.wez(gole);
  const t = golUznanySporny({ L, var: true, sedziaSam: false, poziom: 1 }, formy(s.zawodnicy[g.zawodnikId]));
  return t ? { min: g.min, opis: t.replace(/^📺 /, "") } : null;
}
