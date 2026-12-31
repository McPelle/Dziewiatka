// Oprawy kibicowskie — każda jest INNA i nigdy się nie powtarza (niepisana zasada polskich trybun).
// Oprawy składa generator kibiców (engine/generatorKibicow): rodzaj (sektorówka, kartoniada, flagi na kijach, folie, malowany
// transparent, oprawa dwupoziomowa, choreografia z szalikami, pirotechniczna), motyw, hasło (tylko neutralne/pozytywne),
// układ barw i okazja. Łatka 1.10: strażnik unikalności w całej grze (hasz projektu w s.trybunyKibicow.hasze), skala od małej
// (klasa C) do wielkiej (Ekstraklasa, derby, puchary), wędrująca oprawa „Do boju Polsko” (własny projekt, trybunyKibicow/wedrujaca.ts).
import type { Klub, StanGry } from "./types";
import { planOprawGen, pogodaZeStanu } from "./generatorKibicow";
import type { OprawaGen } from "./generatorKibicow/typy";
import { pokazWedrujaca } from "./trybunyKibicow/wedrujaca";
import { dopiszOprawe, zapewnijTrybuny } from "./trybunyKibicow/stan";
import { osobaSwiata } from "./ludzieSwiata/odczyt";
import { kontekstReprezentacji } from "./generatorNaszywek/reprezentacje";
import { oprawaKadryRywala, planKadryPolski } from "./trybunyKibicow/doBojuPolsko";
import { FLAGI_BARWY } from "./generatorKolnierzy/profile";
import { barwyKlubu } from "../data/barwy";

export type RodzajOprawy = "sektorowka" | "kartoniada" | "flagi_na_kijach" | "folie" | "transparent_malowany" | "dwupoziomowa" | "szaliki" | "pirotechniczna";
export type UkladBarw = "pasy_pion" | "pasy_poziom" | "szachownica" | "ukos" | "promienie" | "srodek" | "fale" | "polowy"; // polowy: dwa poziome pola jak flaga (oprawa „Do boju Polsko”)
export interface Oprawa {
  id: string; klub: string; rodzaj: RodzajOprawy; motyw: string; haslo: string; uklad: UkladBarw; okazja: string;
  kolory: [string, string]; herb: boolean; opis: string; sezon: number; pirotechnika: boolean;
  obrazliwa?: boolean; // zawsze false — od łatki 1.10 gra nie generuje opraw obraźliwych ani prowokacji (pole zostaje dla starych zapisów)
  rywalKolory?: [string, string];
}

export const NAZWA_RODZAJU: Record<RodzajOprawy, string> = {
  sektorowka: "sektorówka na całą trybunę", kartoniada: "kartoniada", flagi_na_kijach: "flagi na kijach", folie: "folie w barwach",
  transparent_malowany: "ręcznie malowany transparent", dwupoziomowa: "oprawa dwupoziomowa (sektorówka + kartoniada)", szaliki: "choreografia z szalikami", pirotechniczna: "pokaz pirotechniczny",
};
export interface PokazOprawy { o: Oprawa; min: number; sektor: "gospodarzy" | "gosci" }
/**
 * Plan opraw na mecz — mocne sceny robią kilka-kilkanaście opraw w sezonie; derby i podwyższone ryzyko: 2–4 oprawy
 * na mecz (wyjście drużyn, start 2. połowy, w trakcie), zgody: wspólne oprawy obu sektorów. Każda oprawa inna.
 */
export function planOpraw(s: StanGry, kd: Klub, kg: Klub, o: { derby: string | null; zgoda: string | null; puchar?: boolean; final?: boolean; gosci: number; silaD: number; silaG: number; widzowie?: number; pogoda?: string }): PokazOprawy[] {
  // Oprawy składa generator kibiców (engine/generatorKibicow): okazje z żywego stanu gry (derby/kosa, zgoda, jubileusz,
  // awans, pożegnanie legendy…), siła sceny, liczba kibiców i pogoda; hasła bez wulgaryzmów; pełny opis warstw dla 3D (o.render).
  // paczka P2: mecz reprezentacji (świat meczu z kontekstem kadr) — kibice kadr, nie klubów: Polska „Do boju Polsko”
  // (wierny motyw biało-czerwonej oprawy z hasłem), rywal — flagi na kijach w barwach flagi kraju
  if (kontekstReprezentacji(s)) {
    const kadry: PokazOprawy[] = [];
    for (const [k, r, sektor] of [[kd, kg, "gospodarzy"], [kg, kd, "gosci"]] as const) {
      if (sektor === "gosci" && o.gosci <= 0) continue;
      const fl = FLAGI_BARWY[k.nazwa], kol: [string, string] = fl ? [fl[0], fl[1] ?? fl[0]] : barwyKlubu(k.nazwa);
      // 2.2.0: kibice Polski za każdym razem inaczej — druga oprawa po przerwie
      if (k.nazwa === "Polska") planKadryPolski(s.sezon, r.nazwa, sektor, 2, `${kontekstReprezentacji(s)?.edycja?.id ?? ""}:${s.kolejka}`, kontekstReprezentacji(s)?.nrOpraw).forEach((x, i) => kadry.push({ o: x, min: (sektor === "gosci" ? 1 : 0) + i * 46, sektor }));
      else kadry.push({ o: oprawaKadryRywala(k.nazwa, kol, s.sezon, sektor), min: sektor === "gospodarzy" ? 0 : 1, sektor });
    }
    return kadry.sort((a, b) => a.min - b.min);
  }
  const out: PokazOprawy[] = planOprawGen(s, kd, kg, { ...o, pogoda: o.pogoda ?? pogodaZeStanu(s, kd.miasto) });
  // łatka 1.10: wędrująca oprawa „Do boju Polsko” (własny projekt) — jeśli akurat jest u gospodarza i jeszcze jej nie pokazał
  const w = pokazWedrujaca(s, kd, kg, o.widzowie ?? Math.max(1, Math.round(kd.pojemnosc * 0.5)));
  if (w) { for (const p of out) if (p.sektor === "gospodarzy" && p.min === 0) p.min = 3; out.unshift({ o: w, min: 0, sektor: "gospodarzy" }); }
  for (const p of out) { // lista opraw do widoku trybun (oba tryby) — z hasłem, skalą i haszem projektu
    const g = p.o as OprawaGen; const kl = p.sektor === "gospodarzy" ? kd : kg;
    dopiszOprawe(s, { sezon: s.sezon, kolejka: s.kolejka, klub: kl.nazwa, rywal: (p.sektor === "gospodarzy" ? kg : kd).nazwa, sektor: p.sektor, rodzaj: NAZWA_RODZAJU[p.o.rodzaj], skala: g.skala ?? "średnia", haslo: p.o.haslo, opis: p.o.opis, pirotechnika: p.o.pirotechnika, hasz: g.hasz ?? p.o.id, wedrujaca: g.id?.startsWith("wedrujaca|") || undefined, gniazdowy: ((o) => (o ? `${o.imie} ${o.nazwisko}` : undefined))(osobaSwiata(s, kl.id, "gniazdowy")) });
    zapewnijTrybuny(s).licz.oprawy++;
  }
  return out.sort((a, b) => a.min - b.min);
}

