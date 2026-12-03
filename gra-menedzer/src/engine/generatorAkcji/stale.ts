// Warianty stałych fragmentów gry: rzuty rożne, wolne, karne (sposób wykonania), dalekie wyrzuty z autu.
// Ustawienia taktyczne gracza (Taktyka.sfg) wybierają wariant; drużyny AI — wg profilu szczebla.
import type { Zawodnik } from "../types";
import { detale, IDX } from "../umiejetnosci";
import { Los } from "./los";
import type { Formy } from "./osoby";

export type WariantRoznego = "bliski" | "daleki" | "krotko" | "jedenasty" | "skraj" | "przedluzenie";
export function wariantRoznego(L: Los, ust?: "mieszane" | "bliski" | "daleki" | "krotko"): WariantRoznego {
  if (ust && ust !== "mieszane" && L.szansa(0.75)) return ust;
  return L.wazone<WariantRoznego>(["bliski", "daleki", "krotko", "jedenasty", "skraj", "przedluzenie"], (w) => ({ bliski: 3, daleki: 3, krotko: 1.2, jedenasty: 2, skraj: 0.8, przedluzenie: 1.5 })[w]);
}
const ROZNY_DOSR: Record<WariantRoznego, (w: Formy, L: Los) => string> = {
  bliski: (w, L) => L.wez([`${w.M} dośrodkowuje na bliższy słupek`, `mocna wrzutka ${w.D} na pierwszy słupek`]),
  daleki: (w, L) => L.wez([`${w.M} posyła piłkę na dalszy słupek`, `${w.M} dośrodkowuje daleko, za plecy obrońców`]),
  krotko: (w, L) => L.wez([`rożny rozegrany krótko, potem ${w.M} dogrywa z bliska`, `krótko do ${w.D}, odegranie i wrzutka z ostrego kąta`]),
  jedenasty: (w, L) => L.wez([`${w.M} kręci piłkę na jedenasty metr`, `wrzutka ${w.D} w sam środek pola karnego`]),
  skraj: (w, L) => L.wez([`${w.M} zagrywa płasko na skraj pola karnego`, `niespodzianka: ${w.M} wycofuje piłkę z rożnego przed szesnastkę`]),
  przedluzenie: (w, L) => L.wez([`${w.M} na bliższy słupek, tam przedłużenie głową`, `wrzutka ${w.D}, piłka muśnięta głową leci na dalszy słupek`]),
};
/** Gol po rożnym — zawiera „rzucie rożnym” (rozpoznaje go transmisja). */
export function tekstGolaZRoznego(L: Los, wariant: WariantRoznego, wyk: Formy | null, strzelec: Formy): string {
  const dosr = wyk ? ROZNY_DOSR[wariant](wyk, L) : "dośrodkowanie z narożnika";
  const fin = wariant === "skraj" ? L.wez([`${strzelec.M} uderza z pierwszej piłki`, `${strzelec.M} strzela płasko przez las nóg`]) : L.wez([`${strzelec.M} wygrywa pojedynek w powietrzu`, `${strzelec.M} najwyżej w polu karnym`, `${strzelec.M} wyskakuje przed obrońcą i trąca piłkę głową`, `${strzelec.M} z bliska, głową do siatki`]);
  return `⚽ GOL po rzucie rożnym! ${dosr[0].toUpperCase() + dosr.slice(1)}, ${fin}!`;
}
export function tekstObronyRoznego(L: Los, wariant: WariantRoznego, strzelec: Formy, br: Formy): string {
  return L.wez([`Rożny — ${strzelec.M} główkuje, ${br.M} broni!`, `Rzut rożny ${wariant === "bliski" ? "na bliższy słupek" : wariant === "daleki" ? "na dalszy słupek" : "w pole karne"}, ${strzelec.M} uderza głową, ${br.M} na posterunku.`, `Po rożnym ${strzelec.M} wyprzedził obrońców, ale ${br.M} wyłapuje piłkę.`]);
}

export type WariantWolnego = "nadMurem" | "podMurem" | "rogal" | "krotkiRog" | "sila" | "rozegrany";
export function wariantWolnego(L: Los, wyk: Zawodnik | undefined): WariantWolnego {
  const wol = wyk ? detale(wyk)[IDX.wolne] : 50, moc = wyk ? detale(wyk)[IDX.dyst] : 50;
  return L.wazone<WariantWolnego>(["nadMurem", "podMurem", "rogal", "krotkiRog", "sila", "rozegrany"], (w) => ({ nadMurem: 2 + wol / 40, podMurem: 0.6, rogal: 1 + wol / 50, krotkiRog: 1, sila: 0.6 + moc / 60, rozegrany: 0.8 })[w]);
}
/** Gol z wolnego — zawiera „rzutu wolnego”. */
export function tekstGolaZWolnego(L: Los, w: WariantWolnego, wyk: Formy): string {
  const t: Record<WariantWolnego, string[]> = {
    nadMurem: [`${wyk.M} przymierzył nad murem w okienko`, `${wyk.M} przerzuca mur, piłka spada tuż pod poprzeczkę`],
    podMurem: [`mur podskoczył, a ${wyk.M} uderzył po ziemi pod nogami`, `${wyk.M} sprytnie pod skaczącym murem`],
    rogal: [`${wyk.M} podkręcił piłkę rogalem przy słupku`, `${wyk.M} uderza z falsem — bramkarz tylko odprowadza piłkę wzrokiem`],
    krotkiRog: [`${wyk.M} zaskakuje strzałem w krótki róg`, `bramkarz ustawił się za murem, a ${wyk.M} trafia w jego róg`],
    sila: [`${wyk.M} huknął z całej siły — przez mur i do siatki`, `bomba ${wyk.D}, rykoszet od muru zmylił bramkarza`],
    rozegrany: [`wolny rozegrany na dwa podania, a ${wyk.M} uderza bez przyjęcia`, `trik z rzutu wolnego: przebiegnięcie nad piłką, strzał ${wyk.D}`],
  };
  return `⚽ GOL z rzutu wolnego! ${L.wez(t[w])}!`;
}

export type WariantKarnego = "rog" | "srodek" | "poprzeczka" | "panenka" | "zatrzymanie" | "plasko";
export function wariantKarnego(L: Los, wyk: Zawodnik | undefined): WariantKarnego {
  const opan = wyk ? detale(wyk)[IDX.opan] : 50;
  return L.wazone<WariantKarnego>(["rog", "srodek", "poprzeczka", "panenka", "zatrzymanie", "plasko"], (w) => ({ rog: 4, srodek: 1, poprzeczka: 1.4, panenka: opan > 72 ? 0.35 : 0.03, zatrzymanie: 0.8, plasko: 2.5 })[w]);
}
export function tekstKarnegoGol(L: Los, w: WariantKarnego, wyk: Formy, br: Formy): string {
  const t: Record<WariantKarnego, string[]> = {
    rog: [`${wyk.M} pewnie w róg`, `${wyk.M} mocno w ${L.wez(["lewy", "prawy"])} róg, ${br.M} wyczuł stronę, ale nie sięgnął`],
    srodek: [`${wyk.M} w sam środek — ${br.M} rzucił się w bok`, `${wyk.M} z zimną krwią w środek bramki`],
    poprzeczka: [`${wyk.M} pod poprzeczkę, nie do obrony`, `${wyk.M} wali w górny róg`],
    panenka: [`${wyk.M} PANENKĄ! Delikatna podcinka w środek, ${br.M} leży w rogu`],
    zatrzymanie: [`${wyk.M} z zatrzymaniem w rozbiegu — ${br.M} rusza pierwszy, piłka w drugim rogu`],
    plasko: [`${wyk.M} płasko przy słupku, ${br.M} w drugą stronę`, `${wyk.M} po ziemi, tuż przy słupku`],
  };
  return `⚽ GOL! ${L.wez(t[w])} — z jedenastu metrów.`;
}
export function tekstKarnegoObrona(L: Los, wyk: Formy, br: Formy): string {
  return L.wez([`🧤 OBRONIŁ! ${br.M} wyczuł intencje ${wyk.D}!`, `🧤 OBRONIŁ! ${br.M} rzuca się w róg i odbija piłkę!`, `🧤 OBRONIŁ! ${br.M} czekał do końca, ${wyk.M} uderzył za lekko.`, `🧤 OBRONIŁ! Nogą! ${br.M} zostaje w środku i zatrzymuje strzał ${wyk.D}.`]);
}
export function tekstKarnegoPudlo(L: Los, wyk: Formy): string {
  return L.wez([`😱 ${wyk.M} PUDŁUJE z karnego — piłka nad poprzeczką!`, `😱 ${wyk.M} PUDŁUJE z karnego — obok słupka!`, `😱 ${wyk.M} trafia w słupek z jedenastu metrów! Pudło!`, `😱 ${wyk.M} poślizgnął się przy strzale — piłka wysoko w trybunach. PUDŁO!`]);
}

/** Opis rzutu wolnego bez gola (mur / obrona). */
export function tekstWolnegoMur(L: Los, wyk: Formy): string {
  return L.wez([`Rzut wolny: ${wyk.M} uderza w mur.`, `Wolny ${wyk.D} — piłka odbija się od muru.`, `${wyk.M} z wolnego prosto w mur, kibice gwiżdżą.`, `Rzut wolny rozegrany na dwa tempa — ${wyk.M} trafia w ustawionych obrońców.`]);
}
export function tekstWolnegoObrona(L: Los, wyk: Formy, br: Formy): string {
  return L.wez([`Rzut wolny ${wyk.D} — ${br.M} wybija na róg!`, `${wyk.M} z wolnego nad murem, ${br.M} paruje piłkę spod poprzeczki!`, `Groźny wolny ${wyk.D}, ${br.M} w świetnym stylu na rzut rożny.`]);
}
