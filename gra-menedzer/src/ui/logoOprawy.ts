// Łatka 1.11.2: adres obrazka oficjalnego logo rozgrywek dla oprawy stadionu 3D (łuk, koło, tablice, LED, postument).
// Te same zasoby co naszywki i belka TV (assets/ligi przez LogoLigi, logo edycji reprezentacji jako wektor) — moduły 3D
// dostają gotowy adres (bez require() w silniku/three), plan oprawy niesie tylko opis logo (engine/oprawaStadionu: LogoOprawy).
import type { LogoOprawy } from "../engine/oprawaStadionu";
import { zrodloLogoLigi, zrodloZasobuLigi } from "./LogoLigi";
import { uriZasobu } from "./uriZasobu";

export function uriLogoOprawy(l: LogoOprawy | null | undefined): string | undefined {
  if (!l) return undefined;
  if (l.uri) return l.uri;
  if (l.plik === "ekstraklasa_100") return uriZasobu(zrodloZasobuLigi("ekstraklasa100").src);
  if (!l.nazwa) return undefined;
  const z = zrodloLogoLigi(l.nazwa, l.poziom);
  return z ? uriZasobu(z.src) : undefined;
}
