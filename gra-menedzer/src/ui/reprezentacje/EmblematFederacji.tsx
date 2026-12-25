// Emblemat federacji: prawdziwy herb (data/reprezentacje-zagraniczne/herby.ts — oryginał z wyciętym tłem, ładowany leniwie);
// gdy pliku brak — NEUTRALNE pole (kod FIFA w barwach ze strojów kraju; G60, sesja 7). Wybór: herbFederacji.ts
// (wspólny z herbem 3D — three/herb3d.ts).
import { useEffect, useMemo, useState } from "react";
import { Image, type ImageSourcePropType } from "react-native";
import { SvgXml } from "react-native-svg";
import type { EmblematZ } from "../../data/reprezentacje-zagraniczne/typy";
import { herbFederacji, herbyFederacjiWczytane, svgFederacji, wczytajHerbyFederacji } from "./herbFederacji";

export function EmblematFederacji({ emblemat, kod, barwy, rozmiar = 40 }: { emblemat?: EmblematZ; kod: string; barwy?: [string, string]; rozmiar?: number }) {
  const [herb, setHerb] = useState<ImageSourcePropType | undefined>(herbFederacji(kod));
  const [wczytane, setWczytane] = useState(herbyFederacjiWczytane()); // po wczytaniu mapy herbów i spisu strojów — pole w barwach strojów kraju
  useEffect(() => { let ok = true; if (!herbyFederacjiWczytane()) void wczytajHerbyFederacji().then(() => { if (ok) { setHerb(herbFederacji(kod)); setWczytane(true); } }); else setHerb(herbFederacji(kod)); return () => { ok = false; }; }, [kod]);
  const xml = useMemo(() => svgFederacji(kod, emblemat, barwy), [emblemat, kod, barwy, wczytane]); // eslint-disable-line react-hooks/exhaustive-deps
  if (herb) return <Image source={herb} style={{ width: rozmiar, height: rozmiar * 1.2 }} resizeMode="contain" />;
  return <SvgXml xml={xml} width={rozmiar} height={rozmiar * 1.2} />;
}
