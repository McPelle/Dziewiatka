// Dobór podeszwy na mecz: nawierzchnia (naturalna / podgrzewana / hybryda / sztuczna / hala), wilgotność i twardość płyty
// (generatorPogody/boisko: kod stanu boiska) oraz pary, które zawodnik ma w szafce. Realia:
//  • FG — sucha i normalna trawa; SG (wkręty, często metalowe końcówki) — mokra/miękka naturalna i hybryda;
//    wkrętów nie używa się na sztucznej (regulaminy obiektów: niszczą trawę i grożą urazem);
//  • AG — sztuczna 3. generacji (krótkie, liczne kołki), TF — stare sztuczne, orliki i twarde/zmrożone boiska;
//  • MG — kompromis amatorów (trawa + sztuczna), IC — hala;
//  • FG na sztucznej — większe ryzyko „zablokowania” stopy (kolano); TF na mokrej trawie — poślizgnięcia.
import { KORKI_3D, NAZWA_PODESZWY, type ButyNaMecz, type Dopasowanie, type Podeszwa, type SprzetButow, type WarunkiMeczuSprzetu } from "./typy";
import { u01 } from "./kolory";
import { podeszwaDozwolona } from "../wygladDodatki";

const MOKRE = new Set(["miekka", "ciezka", "blotnista", "kaluze", "zalana", "rozmarzajaca", "mokra"]);
const TWARDE = new Set(["twarda", "zmrozona", "oblodzona"]);

/** Ocena podeszwy na warunki (idealne / dobre / słabe / złe). */
export function ocenaPodeszwy(p: Podeszwa, w: WarunkiMeczuSprzetu): Dopasowanie {
  const mokro = !!w.mokro || w.opad === "deszcz" || MOKRE.has(w.kodBoiska ?? ""), twardo = !!w.twardo || TWARDE.has(w.kodBoiska ?? "");
  switch (w.nawierzchnia) {
    case "hala": return p === "IC" ? "idealne" : p === "TF" ? "dobre" : "zle";
    case "sztuczna": return p === "AG" ? "idealne" : p === "TF" || p === "MG" ? "dobre" : p === "FG" ? "slabe" : "zle";
    default: // trawa (naturalna, podgrzewana, hybryda)
      if (twardo) return p === "TF" || p === "AG" || p === "MG" ? "idealne" : p === "FG" ? "dobre" : "zle";
      if (mokro) return p === "SG" ? "idealne" : p === "FG" || p === "MG" ? "slabe" : p === "AG" ? "slabe" : "zle";
      return p === "FG" ? "idealne" : p === "MG" || p === "SG" ? "dobre" : p === "AG" ? "slabe" : "zle";
  }
}
const RANGA: Record<Dopasowanie, number> = { idealne: 3, dobre: 2, slabe: 1, zle: 0 };

/** Która para na mecz (najlepsza z szafki; nawyk „zawsze wkręty” na trawie) + druga na przerwę, gdy pada. */
export function butyNaMecz(b: SprzetButow, w: WarunkiMeczuSprzetu): ButyNaMecz {
  let najl: Podeszwa = b.szafka[0] ?? "FG", r = -1;
  for (const p of b.szafka) { const o = RANGA[ocenaPodeszwy(p, w)]; if (o > r || (o === r && p === "FG")) { r = o; najl = p; } }
  const trawa = w.nawierzchnia !== "sztuczna" && w.nawierzchnia !== "hala";
  if (b.zawszeWkrety && trawa && b.szafka.includes("SG") && ocenaPodeszwy("SG", w) !== "zle") najl = "SG";
  // 2.1.10: podeszwa wybrana w kreatorze (lanki / wkręty / turfy) — gdy ma sens na tę nawierzchnię i pogodę (wygladDodatki.podeszwaDozwolona)
  if (w.preferowana && podeszwaDozwolona(w.preferowana, trawa, ocenaPodeszwy(w.preferowana, w))) najl = w.preferowana;
  let pozyczone = false;
  if ((!trawa && najl === "SG") || ocenaPodeszwy(najl, w) === "zle") { najl = w.nawierzchnia === "hala" ? "TF" : "MG"; pozyczone = true; } // wkręty na sztucznej/hali nie wolno, turfy w błocie to łyżwy — pożycza parę od kolegi
  const d = ocenaPodeszwy(najl, w);
  const mokro = !!w.mokro || w.opad === "deszcz" || MOKRE.has(w.kodBoiska ?? "");
  const druga: Podeszwa | null = trawa && najl === "FG" && b.szafka.includes("SG") && (w.opad === "deszcz" || (mokro && u01(b.id + "|druga") < 0.5)) ? "SG" : null;
  const uwaga = pozyczone ? `pożyczone ${NAZWA_PODESZWY[najl]} od kolegi z drużyny — własnej pary na to boisko nie ma` : d === "idealne" ? `${NAZWA_PODESZWY[najl]} — dobrze dobrane do boiska`
    : d === "dobre" ? `${NAZWA_PODESZWY[najl]} — wystarczą na te warunki`
      : d === "slabe" ? (trawa && mokro ? `${NAZWA_PODESZWY[najl]} na mokrej trawie — będzie się ślizgał` : `${NAZWA_PODESZWY[najl]} na sztucznej — kołki blokują się w trawie, ryzyko dla kolan`)
        : `nie ma odpowiedniej pary: ${NAZWA_PODESZWY[najl]} na ${w.nawierzchnia === "hala" ? "hali" : trawa ? "tym boisku" : "sztucznej"}`;
  return { podeszwa: najl, korki3d: KORKI_3D[najl], dopasowanie: d, uwaga, drugaPara: druga };
}
