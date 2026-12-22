// Spiker stadionowy (2.1.18) — napisy spikera (osobny przełącznik w Ustawieniach dźwięku). Mały pasek u góry ekranu, przezroczysty
// dla dotyku, najwyżej dwie linie — nie zasłania gry (komentarz ma napisy na dole).
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { sluchajSpikera, type LiniaSpikera } from "./glosSpikera";
import { napisySpikera, subskrybujSpikera, tlumaczenieSpikera } from "./ustawienia";

export function NapisySpikera({ wlaczony = true }: { wlaczony?: boolean }) {
  const [wl, setWl] = useState(napisySpikera());
  const [pl, setPl] = useState(tlumaczenieSpikera()); // S7: spiker za granicą — polskie tłumaczenie (osobny przełącznik)
  const [linie, setLinie] = useState<(LiniaSpikera & { do: number })[]>([]);
  useEffect(() => subskrybujSpikera(() => { setWl(napisySpikera()); setPl(tlumaczenieSpikera()); }), []);
  useEffect(() => {
    if (!wlaczony || !wl) { setLinie([]); return; }
    const odp = sluchajSpikera((l) => setLinie((x) => [...x.slice(-1), { ...l, do: Date.now() + Math.min(6000, 1800 + l.tekst.length * 45) }]));
    const zegar = setInterval(() => setLinie((x) => (x.some((y) => y.do < Date.now()) ? x.filter((y) => y.do >= Date.now()) : x)), 300);
    return () => { odp(); clearInterval(zegar); };
  }, [wlaczony, wl]);
  if (!wlaczony || !wl || !linie.length) return null;
  return (
    <View pointerEvents="none" style={{ position: "absolute", top: "9%", left: 0, right: 0, alignItems: "center", paddingHorizontal: 16 }}>
      {linie.map((l) => (
        <View key={l.id} style={{ maxWidth: "80%", marginTop: 3, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 5, backgroundColor: l.kto === "kibice" ? "rgba(90,20,20,0.55)" : "rgba(20,40,20,0.6)" }}>
          <Text style={{ color: "#e8f4e0", fontSize: 12, fontWeight: "700", textAlign: "center" }} numberOfLines={2}>📢 {l.autor}: {pl && l.pl ? l.pl : l.tekst}</Text>
        </View>
      ))}
    </View>
  );
}
