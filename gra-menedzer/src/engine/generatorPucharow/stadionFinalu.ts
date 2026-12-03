// Stadion neutralny meczu pucharowego dla widoku 3D: finał STS Pucharu Polski na PGE Narodowym (pkt 10 regulaminu —
// finał na obiekcie wskazanym przez PZPN). Lekki moduł (same typy) — importuje go Mecz3D.
import type { Klub } from "../types";

export const NARODOWY = { nazwa: "PGE Narodowy", miasto: "Warszawa", pojemnosc: 58_000 } as const;

/** Pseudo-klub z obiektem neutralnym (gdy mecz ma `puchar.obiekt` = PGE Narodowy), inaczej undefined. */
export function stadionNeutralny(m: { puchar?: { obiekt?: string } }, gosp: Klub | undefined): Klub | undefined {
  const ob = m.puchar?.obiekt;
  if (!gosp || !ob || !ob.includes(NARODOWY.nazwa)) return undefined;
  return { ...gosp, nazwa: NARODOWY.nazwa, miasto: NARODOWY.miasto, pojemnosc: NARODOWY.pojemnosc, poziom: 1, murawa: "podgrzewana", oswietlenie: true } as Klub;
}
