// Flaga państwowa reprezentacji (wektor SVG z Wikimedia Commons — symbol państwowy, domena publiczna). Dane ładowane leniwie
// (engine/reprezentacjeZagraniczne → data/reprezentacje-zagraniczne/flagi.ts). Brak flagi w danych → szara plakietka z kodem.
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { SvgXml } from "react-native-svg";
import { flagaSvg } from "../../engine/reprezentacjeZagraniczne";

const pamiec = new Map<string, string | null>();
/** Proporcje z viewBox (szer./wys.), domyślnie 3:2. */
const proporcje = (svg: string) => { const m = svg.match(/viewBox="\s*[-\d.e]+[ ,]+[-\d.e]+[ ,]+([\d.e]+)[ ,]+([\d.e]+)/); return m ? Number(m[1]) / Number(m[2]) : 1.5; };

export function FlagaKraju({ kraj, wys = 18, kod }: { kraj: string; wys?: number; kod?: string }) {
  const [svg, setSvg] = useState<string | null | undefined>(pamiec.get(kraj));
  useEffect(() => {
    if (pamiec.has(kraj)) { setSvg(pamiec.get(kraj)); return; }
    let ok = true;
    flagaSvg(kraj, kod).then((x) => { pamiec.set(kraj, x); if (ok) setSvg(x); }, () => ok && setSvg(null));
    return () => { ok = false; };
  }, [kraj]);
  if (!svg) return (
    <View style={{ width: wys * 1.5, height: wys, backgroundColor: "#3a3f48", borderRadius: 2, alignItems: "center", justifyContent: "center" }}>
      {kod ? <Text style={{ color: "#fff", fontSize: wys * 0.42, fontWeight: "800" }}>{kod}</Text> : null}
    </View>
  );
  // pełna flaga w jej prawdziwych proporcjach (viewBox z danych; „meet” — bez przycinania pasów, gwiazd i herbów)
  const p = Math.min(2.6, Math.max(0.8, proporcje(svg)));
  return (
    <View style={{ width: wys * p, height: wys, borderRadius: 2, overflow: "hidden", borderWidth: 0.5, borderColor: "rgba(0,0,0,0.25)" }}>
      <SvgXml xml={svg} width={wys * p} height={wys} preserveAspectRatio="xMidYMid meet" />
    </View>
  );
}
