// P68 — klauzula odsprzedaży (sell-on) i klauzule wypożyczenia widoczne dla zawodnika (2.1.19). Wypłata: sezon.ts →
// wyplacOdsprzedaz (jedna funkcja, wołana przy każdej sprzedaży z kwotą: AI–AI, sprzedaż i zakup menedżera, wyjazd za
// granicę, wymiana — od wartości przyjętej w umowie), z księgowaniem po obu stronach. Procent liczony od całej kwoty
// kolejnego transferu (model gry; w praktyce umowy bywają też „od zysku”).
import type { StanGry, Zawodnik } from "../types";
import { zl } from "../losuj";
import { zKlubem } from "../odmiana";

/** Wiersze dla ekranu kontraktu (kariera zawodnika i profil zawodnika): [etykieta, wartość]. */
export function klauzuleTransferowe(s: StanGry, z: Zawodnik): [string, string][] {
  const out: [string, string][] = [];
  if (z.odsprzedaz) out.push(["Klauzula odsprzedaży", `${z.odsprzedaz.proc}% kwoty następnego transferu dla ${s.kluby[z.odsprzedaz.klubId]?.nazwa ?? "poprzedniego klubu"}`]);
  if (z.macierzysty && z.wykup) out.push([z.wykup.obowiazek ? "Obowiązek wykupu" : "Opcja wykupu", `${zl(z.wykup.kwota)} (${s.kluby[z.klubId ?? ""]?.nazwa ?? "klub wypożyczający"})`]);
  if (z.macierzysty && z.odwZima) out.push(["Klauzula odwołania", `${s.kluby[z.macierzysty]?.nazwa ?? "klub macierzysty"} może Cię odwołać w zimowym oknie`]);
  if (z.macierzysty && z.bezMacierz) out.push(["Mecze z klubem macierzystym", `nie gra w meczach ligowych ${zKlubem(s.kluby[z.macierzysty]?.nazwa ?? "klubem macierzystym")} (klauzula umowy; w pucharach bez ograniczeń)`]); // 2.1.20 (P79)
  if (z.przyszlyKlub && z.przyszlyKlub.klubId !== z.klubId) out.push(["Umowa wstępna", `od 1 lipca: ${s.kluby[z.przyszlyKlub.klubId]?.nazwa ?? "nowy klub"}`]);
  return out;
}
