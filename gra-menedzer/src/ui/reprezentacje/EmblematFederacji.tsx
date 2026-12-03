// Emblemat federacji: prawdziwy herb (data/reprezentacje-zagraniczne/herby.ts — oryginał z wyciętym tłem, ładowany leniwie);
// gdy pliku brak — rysunek gry (emblematSvg.ts) wg opisu oryginału albo tarcza w barwach z kodem.
import { useEffect, useMemo, useState } from "react";
import { Image, type ImageSourcePropType } from "react-native";
import { SvgXml } from "react-native-svg";
import type { EmblematZ } from "../../data/reprezentacje-zagraniczne/typy";
import { emblematSvg } from "./emblematSvg";

let herby: Record<string, ImageSourcePropType> | null = null;
let wczyt: Promise<void> | null = null;
const wczytajHerby = () => (wczyt ??= import("../../data/reprezentacje-zagraniczne/herby").then((m) => { herby = m.HERBY_Z; }).catch(() => { wczyt = null; }));

export function EmblematFederacji({ emblemat, kod, barwy, rozmiar = 40 }: { emblemat?: EmblematZ; kod: string; barwy?: [string, string]; rozmiar?: number }) {
  const [herb, setHerb] = useState<ImageSourcePropType | undefined>(herby?.[kod]);
  useEffect(() => { let ok = true; if (!herby) void wczytajHerby().then(() => ok && setHerb(herby?.[kod])); else setHerb(herby[kod]); return () => { ok = false; }; }, [kod]);
  const xml = useMemo(() => emblematSvg(emblemat ?? { ksztalt: "tarcza", tlo: [barwy?.[0] ?? "#2b3140"], obwodka: barwy?.[1] ?? "#d7dbe2", tekst: { t: kod, kolor: barwy?.[1] ?? "#ffffff", miejsce: "srodek" }, opis: "" }, `em${kod}`), [emblemat, kod, barwy]);
  if (herb) return <Image source={herb} style={{ width: rozmiar, height: rozmiar * 1.2 }} resizeMode="contain" />;
  return <SvgXml xml={xml} width={rozmiar} height={rozmiar * 1.2} />;
}
