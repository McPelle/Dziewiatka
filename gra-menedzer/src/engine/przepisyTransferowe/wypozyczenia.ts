// P75 — wypożyczenie z opcją / obowiązkiem wykupu i klauzula odwołania (2.1.19), jedna reguła dla wszystkich klubów.
// FIFA RSTP art. 10 (wypożyczenia: umowa na piśmie, min. do następnego okresu rejestracyjnego, maks. 1 rok; wcześniejszy
// powrót = nowa rejestracja, więc tylko w oknie) — limity i gwarancje minut: przepisyKadrowe/wypozyczenia.ts. Opcja /
// obowiązek wykupu i klauzula odwołania to postanowienia umowy klubów (praktyka rynku, nie przepis) — kwoty i szanse: model gry.
// Wykup: generatorRynku/umowy.ts (opcjaWykupuAI, rozliczWykupyAI) — teraz także dla wypożyczeń zawodnika kariery i
// wypożyczeń AI z kadryLimity. Odwołanie: zimowe okno klubu-właściciela.
import type { Klub, StanGry, Zawodnik } from "../types";
import type { Rng } from "../generatorWydarzen/los";
import { opcjaWykupuAI } from "../generatorRynku/umowy";
import { oknoSzczebla } from "../generatorRynku/okna";
import { wiadomosc, wrocZWypozyczenia } from "../sezon";
import { imieINazwisko, dopKlubu } from "../odmiana";
import { wiescK } from "../kontrakty/stan";
import { poZmianieKlubu } from "../kontrakty/haki";
import { losPT } from "./los";
import { klauzulaMacierzystego } from "./macierzysty";

/** Klauzule nowego wypożyczenia (właściciel `wl` → wypożyczający `pl`): opcja/obowiązek wykupu i odwołanie zimą. */
export function klauzuleWypozyczenia(s: StanGry, z: Zawodnik, wl: Klub, pl: Klub, r: Rng): void {
  if (!z.wykup) opcjaWykupuAI(s, z, wl, pl, r);
  if (wl.poziom <= pl.poziom && r.szansa(0.3)) z.odwZima = true; else delete z.odwZima;
  klauzulaMacierzystego(s, z, wl, pl, r); // 2.1.20 (P79): nie gra przeciwko klubowi macierzystemu (liga)
}

/** Raz na kolejkę: w zimowym oknie klub-właściciel (AI) korzysta z klauzuli odwołania — gdy brakuje mu zawodników albo
 *  wypożyczony jest dziś lepszy niż jego podstawowa jedenastka. Klub menedżera odwołuje sam (Transfery → Odwołaj). */
export function odwolaniaAI(s: StanGry): void {
  const kariera = s.karieraZawodnika?.zawodnikId;
  for (const z of Object.values(s.zawodnicy)) {
    if (!z.odwZima || !z.macierzysty || !z.klubId || z.klubId === z.macierzysty) continue;
    const wl = s.kluby[z.macierzysty]; const pl = s.kluby[z.klubId]; if (!wl || !pl) { delete z.odwZima; continue; }
    if (wl.id === s.mojKlub && !s.karieraZawodnika) continue;
    if (oknoSzczebla(s, wl.poziom) !== "zimowe") continue;
    const kadra = wl.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean).sort((a, b) => b.umiej - a.umiej);
    const jedenasty = kadra[10]?.umiej ?? 0;
    const potrzeba = kadra.length < 18 || kadra.filter((x) => x.poz === z.poz).length < 2 || z.umiej > jedenasty + 2;
    if (!potrzeba || !losPT(s, "odwolanie", z.id, s.sezon, s.kolejka).szansa(0.35)) continue;
    odwolaj(s, z, wl, pl);
    if (z.id === kariera) { wiescK(s, z.id, "↩", `${wl.nazwa} korzysta z klauzuli odwołania — wracasz z wypożyczenia w ${pl.nazwa}.`); poZmianieKlubu(s, z, wl.id, "powrot"); }
  }
}

/** Wykonanie odwołania z klauzuli (wspólne). */
export function odwolaj(s: StanGry, z: Zawodnik, wl: Klub, pl: Klub): void {
  delete z.odwZima; z.wykup = undefined;
  if (pl.id === s.mojKlub && !s.karieraZawodnika) { s.taktyka.sklad = s.taktyka.sklad.filter((x) => x !== z.id); if (s.kapitan === z.id) s.kapitan = null; }
  wrocZWypozyczenia(s, z);
  if (pl.id === s.mojKlub && !s.karieraZawodnika) wiadomosc(s, `↩ ${wl.nazwa} odwołuje ${imieINazwisko(z)} z wypożyczenia (klauzula odwołania w zimowym oknie) — wraca do ${dopKlubu(wl.nazwa)}.`);
}
