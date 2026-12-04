// Tekst zawsze w JEDNEJ linii: czcionka zmniejsza się do szerokości miejsca (nazwy lig ze sponsorem, np. „Gdańsk: Klasa B "R-GOL.com" Grupa 1”).
// Szerokość pojemnika z onLayout; szerokość tekstu szacowana z liczby znaków (wersaliki i cyfry szersze), z zapasem — bez „…” i bez łamania.
import { useState } from "react";
import { Text, View, type TextStyle, type StyleProp } from "react-native";

/** Przybliżona szerokość tekstu w em (pogrubiony krój interfejsu). */
export function szerokoscEm(t: string): number {
  let w = 0;
  for (const ch of t) {
    if (/[ilI.,:;'"!|()\[\]\s]/.test(ch)) w += 0.3;
    else if (/[mwMW@]/.test(ch)) w += 0.86;
    else if (/[A-ZĄĆĘŁŃÓŚŹŻ0-9]/.test(ch)) w += 0.66;
    else w += 0.56;
  }
  return w;
}

/** Rozmiar czcionki, by tekst zmieścił się w szerokości `szer` (px). */
export function rozmiarDoSzerokosci(t: string, szer: number, max: number, min = 9): number {
  if (!(szer > 0)) return max;
  return Math.max(min, Math.min(max, Math.floor((szer / Math.max(1, szerokoscEm(t) * 1.06)) * 10) / 10));
}

export function TekstJednaLinia({ children, style, rozmiar, min = 9 }: { children: string; style?: StyleProp<TextStyle>; rozmiar: number; min?: number }) {
  const [szer, setSzer] = useState(0);
  const fs = rozmiarDoSzerokosci(children, szer, rozmiar, min);
  return (
    <View style={{ alignSelf: "stretch", minWidth: 0 }} onLayout={(e) => setSzer(e.nativeEvent.layout.width)}>
      <Text numberOfLines={1} style={[style, { fontSize: fs }]}>{children}</Text>
    </View>
  );
}
