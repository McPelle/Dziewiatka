// Kreator zawodnika (sesja 6, obszar B) — JEDNO zapytanie dla sceny 3D (sesja 4 — ruch, cieszynki, tunel; sesja 5 — model
// ciała, sprzęt na ciele) o wszystkim, co gracz wybrał w kreatorze zawodnika (kariera zawodnika i „Stwórz zawodnika” menedżera)
// albo co generowany zawodnik ma z DNA. Nic tu się nie liczy od nowa — tylko zbiera istniejące źródła:
//   tożsamość (engine/tozsamosc: charakter, styl, rytuał → gest 3D, cieszynki → id3d), wygląd i sprzęt z kreatora
//   (engine/wygladDodatki: cechyWygladu — podeszwa, cholewka, krój rękawic, tatuaże, fryzura meczowa, plaster, poza i tło
//   portretu; engine/wygladOsoby: wyborSprzetu — tejpy, frotki, getry, rękaw, korki i rękawice — kolory).
// Deterministyczne (DNA + zapis), bez Math.random, bez wiedzy o trybie kariery.
import type { Zawodnik } from "../types";
import { charakterZawodnika, cieszynkaGolu, cieszynkiTozs, gestRytualu3d, rytualTozs, stylTozs, wychodziOstatni } from "../tozsamosc";
import { cechyWygladu, type CechyWygladu } from "../wygladDodatki";
import { wyborSprzetu, type WyborSprzetu } from "../wygladOsoby";
import { CIESZYNKI } from "../tozsamosc/katalog";

export interface Profil3dZawodnika {
  id: string;
  charakter: ReturnType<typeof charakterZawodnika>;
  styl: ReturnType<typeof stylTozs>;
  rytual: { id: ReturnType<typeof rytualTozs>; gest3d: 0 | 1 | 2 | 3; ostatniZTunelu: boolean };
  /** wybrane cieszynki z numerami animacji 3D (id3d) i ulubiona — rotację przy konkretnym golu daje `cieszynkaNaGol` */
  cieszynki: { id: string; id3d: number; ulubiona: boolean }[];
  wyglad: CechyWygladu;
  sprzet: WyborSprzetu;
}

/** Profil zawodnika dla sceny 3D (portret, tunel, cieszynka, model w meczu). */
export function profil3dZawodnika(z: Zawodnik): Profil3dZawodnika {
  const c = cieszynkiTozs(z);
  return {
    id: z.id, charakter: charakterZawodnika(z), styl: stylTozs(z),
    rytual: { id: rytualTozs(z), gest3d: gestRytualu3d(z), ostatniZTunelu: wychodziOstatni(z) },
    cieszynki: c.lista.map((id) => ({ id, id3d: CIESZYNKI.find((k) => k.id === id)?.id3d ?? 0, ulubiona: id === c.ulubiona })),
    wyglad: cechyWygladu(z.dna), sprzet: wyborSprzetu(z.dna),
  };
}

/** Cieszynka na konkretny gol (ważny gol → ulubiona, inaczej rotacja z hasza klucza meczu) — to samo, co raport dnia i rozgłos. */
export const cieszynkaNaGol = (z: Zawodnik, o: { wazny: boolean; klucz: string }) => cieszynkaGolu(z, o);
