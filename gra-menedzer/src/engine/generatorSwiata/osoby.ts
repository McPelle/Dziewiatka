// Generowane osoby świata (legendy, rekordziści, ludzie klubu): imię wg pokolenia i regionu, nazwisko z regionalnej puli,
// unikalne DNA wyglądu (engine/dna.ts) — więc twarz legendy jest zawsze ta sama na każdym ekranie.
import { NAZWISKA, NAZWISKA_GORALSKIE, NAZWISKA_KASZUBSKIE, NAZWISKA_MAZURSKIE, NAZWISKA_PODLASKIE, NAZWISKA_SLASKIE } from "../../data/nazwy";
import { haszDna } from "../dna";
import { Los } from "./los";
import { bezImiennika, imiennikRealnej } from "../osobyGenerowane/bariera";
import { IMIONA_K_MLODE, IMIONA_K_STARE, IMIONA_M_MLODE, IMIONA_M_SLASK, IMIONA_M_SREDNIE, IMIONA_M_STARE, ZDROBNIENIA } from "./slowniki";

export interface OsobaSwiata {
  id: string;            // trwały klucz (klub + rola + nr) — też źródło DNA
  imie: string;
  nazwisko: string;
  plec: "M" | "K";
  rokUr: number;
  dna: number;
  zdrobnienie?: string;  // „Heniu”, „Basia”
}

/** Nazwisko z puli regionu (fakt etnograficzny — regionalne pule z data/nazwy.ts), inaczej z ogólnopolskiej. */
export function nazwiskoRegionu(los: Los, woj: string | undefined, miasto = ""): string {
  const w = woj ?? "";
  if (w === "pomorskie" && los.szansa(0.4)) return los.z(NAZWISKA_KASZUBSKIE);
  if ((w === "śląskie" || w === "opolskie") && los.szansa(0.3)) return los.z(NAZWISKA_SLASKIE);
  if (w === "małopolskie" && /Zakopane|Nowy Targ|Limanowa|Szczawnica|Rabka|Czarny Dunajec|Bukowina|Poronin|Biały Dunajec|Kościelisko|Jabłonka|Łapsze/.test(miasto) && los.szansa(0.5)) return los.z(NAZWISKA_GORALSKIE);
  if (w === "podlaskie" && los.szansa(0.25)) return los.z(NAZWISKA_PODLASKIE);
  if (w === "warmińsko-mazurskie" && los.szansa(0.25)) return los.z(NAZWISKA_MAZURSKIE);
  return los.z(NAZWISKA);
}

/** Żeńska forma nazwiska (Kowalski → Kowalska); nazwiska nieodmienne bez zmian. */
export function nazwiskoZenskie(n: string): string {
  if (/(ski|cki|dzki)$/.test(n)) return n.slice(0, -1) + "a";
  if (/(ny|wy)$/.test(n)) return n.slice(0, -1) + "a";
  return n;
}

export function noweImie(los: Los, plec: "M" | "K", rokUr: number, woj?: string): string {
  if (plec === "K") return los.z(rokUr < 1968 ? IMIONA_K_STARE : IMIONA_K_MLODE);
  if ((woj === "śląskie" || woj === "opolskie") && rokUr < 1975 && los.szansa(0.3)) return los.z(IMIONA_M_SLASK);
  return los.z(rokUr < 1952 ? IMIONA_M_STARE : rokUr < 1976 ? IMIONA_M_SREDNIE : IMIONA_M_MLODE);
}

export function nowaOsoba(los: Los, id: string, o: { rokUr: number; plec?: "M" | "K"; woj?: string; miasto?: string; nazwisko?: string }): OsobaSwiata {
  const plec = o.plec ?? "M";
  let imie = noweImie(los, plec, o.rokUr, o.woj);
  let nazw = o.nazwisko ?? nazwiskoRegionu(los, o.woj, o.miasto);
  // nie imiennik prawdziwej osoby z danych gry (sztab, sędziowie, działacze…): osobny strumień z id — bez kolizji los się nie zmienia
  if (imiennikRealnej(imie, nazw)) {
    const l2 = new Los(`${id}#realny`);
    ({ imie, nazwisko: nazw } = bezImiennika(imie, nazw, () => noweImie(l2, plec, o.rokUr, o.woj), o.nazwisko ? undefined : () => nazwiskoRegionu(l2, o.woj, o.miasto)));
  }
  const zdr = ZDROBNIENIA[imie];
  return {
    id, imie, nazwisko: plec === "K" ? nazwiskoZenskie(nazw) : nazw, plec, rokUr: o.rokUr,
    dna: haszDna(`swiat:${id}`), // DNA z trwałego klucza osoby (unikalne per klub/rola/numer)
    ...(zdr ? { zdrobnienie: los.z(zdr) } : {}),
  };
}

/** „pan Heniu” / „pani Basia” (forma, jaką mówi się na boisku). */
export const potocznie = (o: OsobaSwiata) => `${o.plec === "K" ? "pani" : "pan"} ${o.zdrobnienie ?? o.imie}`;
export const pelne = (o: Pick<OsobaSwiata, "imie" | "nazwisko">) => `${o.imie} ${o.nazwisko}`;
