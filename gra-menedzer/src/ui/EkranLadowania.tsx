// Ekran ładowania z logo gry (Inkscape) — przy starcie aplikacji i wczytywaniu kariery.
// Studio graficzne: tło „noc meczowa” z poświatą reflektora, logo z delikatnym „oddechem” światła i pasek postępu
// z przesuwającym się blaskiem (animacje CSS przez react-native-web: tylko opacity/transform — tanie na iPhonie).
import { useEffect, useState } from "react";
import { ActivityIndicator, Image, Platform, Text, View } from "react-native";
import { nastepnaCiekawostka } from "./menu/ciekawostkiLadowania";
import { LOGO_NAPIS, LOGO_NAPIS_WH, LOGO_TARCZA, LOGO_TARCZA_WH } from "./zasoby/logo";
import { CZCIONKA, G, K, web } from "./styl";
import { TarczaZywa } from "./menu/TarczaZywa";
import { PodtytulGry } from "./menu/PodtytulGry";

const W = Platform.OS === "web";
const oddech = web({ animationKeyframes: [{ "0%": { opacity: 0.55, transform: [{ scale: 0.96 }] }, "50%": { opacity: 1, transform: [{ scale: 1.04 }] }, "100%": { opacity: 0.55, transform: [{ scale: 0.96 }] } }], animationDuration: "2400ms", animationIterationCount: "infinite", animationTimingFunction: "ease-in-out" });
const wejscie = web({ animationKeyframes: [{ from: { opacity: 0, transform: [{ translateY: 10 }] }, to: { opacity: 1, transform: [{ translateY: 0 }] } }], animationDuration: "520ms", animationTimingFunction: "cubic-bezier(0.2, 0.8, 0.2, 1)", animationFillMode: "both" });
const blask = web({ animationKeyframes: [{ from: { transform: [{ translateX: -120 }] }, to: { transform: [{ translateX: 220 }] } }], animationDuration: "1300ms", animationIterationCount: "infinite", animationTimingFunction: "ease-in-out" });

/** Ciekawostka zmieniana co 6 s (z płynnym wejściem) — czekanie na wczytanie kariery mija szybciej. */
function Ciekawostka({ pierwsza }: { pierwsza?: string }) {
  const [t, setT] = useState(() => pierwsza ?? nastepnaCiekawostka());
  const [n, setN] = useState(0);
  useEffect(() => { const i = setInterval(() => { setT(nastepnaCiekawostka()); setN((x) => x + 1); }, 6000); return () => clearInterval(i); }, []);
  return (
    <View style={{ marginTop: 28, maxWidth: 340, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 14, borderWidth: 1, borderColor: "rgba(255,206,71,0.22)", backgroundColor: "rgba(255,206,71,0.06)" }}>
      <Text style={{ color: K.akcent, fontSize: 10.5, fontWeight: "900", letterSpacing: 1.4, textAlign: "center", fontFamily: CZCIONKA }}>CZY WIESZ, ŻE…</Text>
      <Text key={n} style={{ color: K.tekst, fontSize: 13, lineHeight: 18, marginTop: 5, textAlign: "center", fontFamily: CZCIONKA, ...wejscie }}>{t}</Text>
    </View>
  );
}

// noc meczowa: dwa snopy jupiterów z górnych narożników i poświata nad murawą (statyczne gradienty — zero kosztu klatek)
const TLO_NOCY = "radial-gradient(55% 40% at 0% 0%, rgba(255,248,220,0.16) 0%, rgba(255,248,220,0.04) 50%, rgba(255,248,220,0) 75%), "
  + "radial-gradient(55% 40% at 100% 0%, rgba(255,248,220,0.16) 0%, rgba(255,248,220,0.04) 50%, rgba(255,248,220,0) 75%), "
  + "radial-gradient(90% 30% at 50% 108%, rgba(60,160,80,0.22) 0%, rgba(60,160,80,0) 70%), "
  + "radial-gradient(70% 45% at 50% 38%, rgba(255,206,71,0.10) 0%, rgba(255,206,71,0) 60%)";

export function EkranLadowania({ tekst, bezCiekawostek, pierwszaCiekawostka }: { tekst?: string; bezCiekawostek?: boolean; pierwszaCiekawostka?: string }) {
  return (
    <View style={{ flex: 1, backgroundColor: K.tlo, alignItems: "center", justifyContent: "center", padding: 24, ...web({ backgroundImage: `${TLO_NOCY}, ${G.tlo}`, paddingTop: "max(24px, env(safe-area-inset-top))", paddingBottom: "max(24px, env(safe-area-inset-bottom))" }) }}>
      <View style={{ alignItems: "center", ...wejscie }}>
        <View style={{ alignItems: "center", justifyContent: "center" }}>
          {W ? <View style={{ position: "absolute", width: 200, height: 200, borderRadius: 100, ...web({ backgroundImage: "radial-gradient(circle, rgba(255,206,71,0.32) 0%, rgba(255,206,71,0) 65%)" }), ...oddech }} /> : null}
          {/* żywa tarcza (murawa z pasami koszenia, piłka, jupitery nocą) — ten sam rozmiar co obraz, więc układ nie skacze */}
          {W ? <View style={web({ filter: "drop-shadow(0 10px 18px rgba(0,0,0,0.6))" })}><TarczaZywa szer={120} /></View>
            : <Image source={{ uri: LOGO_TARCZA }} style={{ width: 120, height: 120 * LOGO_TARCZA_WH[1] / LOGO_TARCZA_WH[0] }} resizeMode="contain" />}
        </View>
        <Image source={{ uri: LOGO_NAPIS }} style={{ width: 260, height: 260 * LOGO_NAPIS_WH[1] / LOGO_NAPIS_WH[0], marginTop: 10 }} resizeMode="contain" />
        <PodtytulGry rozmiar={12} />
        {W ? (
          <View style={{ width: 140, height: 4, borderRadius: 2, marginTop: 26, overflow: "hidden", backgroundColor: "rgba(255,255,255,0.08)" }}>
            <View style={{ width: 80, height: 4, borderRadius: 2, ...web({ backgroundImage: "linear-gradient(90deg, rgba(255,206,71,0) 0%, #ffce47 50%, rgba(255,206,71,0) 100%)" }), ...blask }} />
          </View>
        ) : <ActivityIndicator color={K.akcent} style={{ marginTop: 22 }} />}
        {tekst ? <Text style={{ color: K.szary, marginTop: 12, fontFamily: CZCIONKA, fontSize: 13, letterSpacing: 0.3 }}>{tekst}</Text> : null}
        {bezCiekawostek ? null : <Ciekawostka pierwsza={pierwszaCiekawostka} />}
      </View>
    </View>
  );
}
