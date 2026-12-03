// Zastępcza kadra klubu zagranicznego bez prawdziwej kadry w danych (np. kluby z kolejnych sezonów symulacji): 23 zawodników
// z puli imion i nazwisk federacji (data/narodowosci.ts), deterministycznie z id klubu — ci sami zawodnicy przez cały sezon,
// więc klasyfikacja strzelców jest spójna. Gdy agent danych dopisze prawdziwą kadrę (kadry.ts) — ona ma pierwszeństwo.
import { narodowoscKraju } from "../../data/narodowosci";
import { KRAJE } from "./wspolczynniki";
import { hasz, rng } from "./los";
import type { ZawodnikSkladu } from "./symulacja";

const pamiec = new Map<string, ZawodnikSkladu[]>();
const UKLAD: [ZawodnikSkladu["poz"], number][] = [["BR", 3], ["OBR", 8], ["POM", 7], ["NAP", 5]];

/** Pule imion i nazwisk wg narodowości z prawdziwych kadr (imię i nazwisko losowane NIEZALEŻNIE — nowe, fikcyjne osoby). */
export type Pule = Map<string, { imiona: string[]; nazwiska: string[] }>;
export function puleZKadr(kadry: Record<string, [string, string, string, string, ...unknown[]][]>): Pule {
  const p: Pule = new Map();
  for (const lista of Object.values(kadry)) for (const [imie, nazwisko, , kraj] of lista) {
    if (!kraj) continue; const x = p.get(kraj) ?? { imiona: [], nazwiska: [] }; if (imie) x.imiona.push(imie); if (nazwisko) x.nazwiska.push(nazwisko); p.set(kraj, x);
  }
  return p;
}
export function kadraZastepcza(klucz: string, kodKraju: string, rok: number, pule?: Pule): ZawodnikSkladu[] {
  const kl = `${klucz}|${rok}`; const jest = pamiec.get(kl); if (jest) return jest;
  const krajN = KRAJE[kodKraju]?.nazwa;
  const n0 = narodowoscKraju(krajN); const zKadr = krajN ? pule?.get(krajN) : undefined;
  const nar = n0?.nazwiska.length ? n0 : zKadr && zKadr.nazwiska.length >= 8 ? zKadr : n0;
  const R = rng(hasz(klucz), rok, "kadra-zastepcza");
  const uzyte = new Set<string>(); const out: ZawodnikSkladu[] = []; let nr = 1;
  for (const [poz, n] of UKLAD) for (let i = 0; i < n; i++) {
    let imie = "", nazwisko = "";
    for (let p = 0; p < 6; p++) {
      imie = nar?.imiona.length ? nar.imiona[Math.floor(R() * nar.imiona.length)] : "";
      nazwisko = nar?.nazwiska.length ? nar.nazwiska[Math.floor(R() * nar.nazwiska.length)] : `Zawodnik ${nr}`;
      if (!uzyte.has(nazwisko)) break;
    }
    uzyte.add(nazwisko);
    out.push({ n: imie ? `${imie[0]}. ${nazwisko}` : nazwisko, poz, nr: poz === "BR" && i === 0 ? 1 : ++nr });
  }
  pamiec.set(kl, out); if (pamiec.size > 600) pamiec.delete(pamiec.keys().next().value!);
  return out;
}
