// Stadion neutralny meczu pucharowego dla widoku 3D: finał STS Pucharu Polski na PGE Narodowym (pkt 10 regulaminu —
// finał na obiekcie wskazanym przez PZPN). Lekki moduł (same typy) — importuje go Mecz3D.
import type { Klub } from "../types";

export const NARODOWY = { nazwa: "PGE Narodowy", miasto: "Warszawa", pojemnosc: 58_000 } as const;

/** Obiekt meczu pucharowego inny niż stadion gospodarza: PGE Narodowy (pseudo-klub) albo stadion klubu świata gry,
 *  na który przeniesiono mecz (pkt 13.6 — za mały obiekt gospodarza); inaczej undefined. */
export function stadionNeutralny(m: { puchar?: { obiekt?: string } }, gosp: Klub | undefined, kluby?: Record<string, Klub>): Klub | undefined {
  const ob = m.puchar?.obiekt;
  if (!gosp || !ob) return undefined;
  if (!ob.includes(NARODOWY.nazwa)) {
    const nazwa = ob.split(",")[0].trim();
    return kluby ? Object.values(kluby).find((k) => k.id !== gosp.id && !!k.stadion && k.stadion === nazwa) : undefined;
  }
  return { ...gosp, id: "neutralny:pge-narodowy", nazwa: NARODOWY.nazwa, stadion: NARODOWY.nazwa, miasto: NARODOWY.miasto, pojemnosc: NARODOWY.pojemnosc, poziom: 1, murawa: "podgrzewana", oswietlenie: true } as Klub;
}
