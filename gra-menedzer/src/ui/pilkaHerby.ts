// Znaki na piłce (2.2.0): adres obrazka dla PilkaMeczu.herby — te same pliki co naszywka i oprawa (LogoLigi), a gdy rozgrywki nie
// mają znaku — znak PZPN. Moduły three nie importują plików (require), więc źródło rejestruje się samo przy imporcie tego modułu.
import type { HerbPilki } from "../engine/pilkaRozgrywek";
import { ustawZrodloHerbuPilki } from "./three/pilkaTekstura";
import { zrodloLogoLigi } from "./LogoLigi";
import { logoPzpnZnak } from "./odznakiOficjalne";
import { uriZasobu } from "./uriZasobu";

export function uriHerbuPilki(h: HerbPilki): string | undefined {
  if ("uri" in h) return h.uri;
  if ("pzpn" in h) return logoPzpnZnak()?.uri;
  const z = zrodloLogoLigi(h.nazwa, h.poziom); return z ? uriZasobu(z.src) : undefined;
}
ustawZrodloHerbuPilki(uriHerbuPilki);
