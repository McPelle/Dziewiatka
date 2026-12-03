// Emblemat federacji — WŁASNY rysunek gry (emblematSvg.ts) wg opisu oryginału; brak opisu → tarcza w barwach flagi z kodem.
import { useMemo } from "react";
import { SvgXml } from "react-native-svg";
import type { EmblematZ } from "../../data/reprezentacje-zagraniczne/typy";
import { emblematSvg } from "./emblematSvg";

export function EmblematFederacji({ emblemat, kod, barwy, rozmiar = 40 }: { emblemat?: EmblematZ; kod: string; barwy?: [string, string]; rozmiar?: number }) {
  const xml = useMemo(() => emblematSvg(emblemat ?? { ksztalt: "tarcza", tlo: [barwy?.[0] ?? "#2b3140"], obwodka: barwy?.[1] ?? "#d7dbe2", tekst: { t: kod, kolor: barwy?.[1] ?? "#ffffff", miejsce: "srodek" }, opis: "zastępczy znak gry" }, `em${kod}`), [emblemat, kod, barwy]);
  return <SvgXml xml={xml} width={rozmiar} height={rozmiar * 1.2} />;
}
