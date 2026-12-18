// Łatka 2.1.10: własna tarcza lig juniorów (U-17 / U-19) — zamiast ogólnej plakietki „•”. Bez cudzych logotypów: prosta tarcza
// w barwach szczebla rozgrywek juniorów (gra nie używa emblematów związków dla lig juniorów):
//   • Centralna Liga Juniorów — granat ze złotym obrysem,
//   • makroregionalne — butelkowa zieleń ze srebrnym obrysem,
//   • wojewódzkie (A1/B1) — bordo z białym obrysem,
//   • okręgowe — grafit z białym obrysem.
// Ten sam komponent w tabeli (pasek lig, belka) i w nagłówku kariery (LogoLigi → naglowekKariery).
import Svg, { Path, Text as SvgText } from "react-native-svg";
import { View } from "react-native";
import { web } from "./styl";

import { KOLORY_TARCZY_JUN, kategoriaJun, szczebelJun } from "./tarczaJuniorowDane";
export { KOLORY_TARCZY_JUN, czyLigaJuniorow, kategoriaJun, szczebelJun } from "./tarczaJuniorowDane";

export function TarczaJuniorow({ nazwa, rozmiar = 28, cien }: { nazwa: string; rozmiar?: number; cien?: boolean }) {
  const k = KOLORY_TARCZY_JUN[szczebelJun(nazwa)], u = kategoriaJun(nazwa), w = rozmiar * 0.86, h = rozmiar;
  return (
    <View accessibilityLabel={`Tarcza ligi juniorów ${u}`} style={[{ width: w, height: h }, cien !== false ? web({ filter: "drop-shadow(0 1px 2px rgba(0,0,0,0.55))" }) : null]}>
      <Svg width={w} height={h} viewBox="0 0 86 100">
        <Path d="M43 3 L82 14 L82 50 C82 74 64 90 43 97 C22 90 4 74 4 50 L4 14 Z" fill={k.tlo} stroke={k.obrys} strokeWidth={6} />
        <Path d="M10 30 L76 30 L76 38 L10 38 Z" fill={k.pas} opacity={0.9} />
        <SvgText x={43} y={24} fontSize={15} fontWeight="900" fill={k.tekst} textAnchor="middle">LJ</SvgText>
        <SvgText x={43} y={70} fontSize={27} fontWeight="900" fill={k.tekst} textAnchor="middle">{u.replace("U-", "U")}</SvgText>
      </Svg>
    </View>
  );
}
