// Zasłonięte logo sponsora na stroju w meczu UEFA na wyjeździe w kraju z zakazem branży (generatorSponsorow.zaslonyUefa:
// np. bukmacher w Hiszpanii, Włoszech, Holandii, piwo we Francji). Czysty moduł (bez three.js) — Mecz3D i tester CLI.
import type { Ekspozycja, SponsorzyNaStroju } from "../../../engine/generatorReklamStroju";

/** Czy zasłony dotyczą tego meczu: rozgrywki UEFA, klub gracza jest gościem (gospodarz = rywal z kraju zakazu). */
export const zaslonyDotycza = (rodzaj: string | undefined, goscId: string, mojKlub: string | undefined) => rodzaj === "uefa" && !!mojKlub && goscId === mojKlub;

/** Napisy na koszulce bez sponsorów z listy zasłon — pole zostaje gładkie (producent zostaje zawsze). */
export function zaslonNaKoszulce(naKoszulce: SponsorzyNaStroju, ekspozycja: Ekspozycja[], sponsorzy: string[]): SponsorzyNaStroju {
  const napisy = new Set(ekspozycja.filter((e) => e.naStroju && sponsorzy.includes(e.nazwa)).map((e) => e.napis));
  if (!napisy.size) return naKoszulce;
  return Object.fromEntries(Object.entries(naKoszulce).filter(([k, v]) => k === "producent" || !napisy.has(v as string))) as SponsorzyNaStroju;
}
