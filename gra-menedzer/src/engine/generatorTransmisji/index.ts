// Generator transmisji i komentarza meczowego — publiczne API.
// Użycie (ekran meczu na żywo):
//   startTransmisji(s, m, { pogoda, widzowie, derby, godz, noc, puchar })  — raz, po rozpoczęciu meczu (idempotentne);
//   krokTransmisji(s, m)                                                   — po każdym krokMinuty / dograniu meczu;
//   m.transmisja.linie / .przed / .po                                      — relacja, studio przed i po meczu.
export { startTransmisji, krokTransmisji, pamiecTransmisji } from "./komentarz";
export { ekipaMeczu, mediumMeczu, podpisGlosu, grafikaStacji, type GrafikaStacji } from "./media";
export { statystykiTV, tabelaStatystyk } from "./statystyki";
export { studioPrzed, studioPo, naglowki } from "./studio";
export type { Ekipa, Glos, KontekstMeczu, LiniaTransmisji, Medium, PamiecTransmisji, StanTransmisji, StudioPo, StudioPrzed } from "./typy";
