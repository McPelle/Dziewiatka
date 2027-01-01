// Znak gry „Dziewiątka” (kafel ikony: biała „9” w złocie, render z Blendera, scripts/studio-grafiki/generatory/logoGry) — „żywy” w menu:
// co kilka sekund przesuwa się po nim refleks światła (jak odbicie jupiterów na metalowej odznace), a całość
// delikatnie „oddycha” poświatą. Refleks to pasek gradientu przycięty maską w kształcie znaku (mask-image = ten sam obraz),
// animowany wyłącznie transformacją (kompozytor — bez kosztu JS w klatce). Tryb lekki i „ogranicz ruch” → herb statyczny.
import { Image, Platform, View } from "react-native";
import { LOGO_TARCZA, LOGO_TARCZA_WH } from "../zasoby/logo";
import { ozdobnyRuch } from "../ds/ruch";

const KLATKI = `@keyframes dz-herb-refleks{0%,62%{transform:translateX(-130%) skewX(-18deg)}100%{transform:translateX(150%) skewX(-18deg)}}
@keyframes dz-herb-oddech{0%,100%{opacity:.55;transform:scale(.96)}50%{opacity:.9;transform:scale(1.03)}}`;
let wstrzykniete = false;
function wstrzyknijKlatki() {
  if (wstrzykniete || typeof document === "undefined") return;
  const s = document.createElement("style"); s.textContent = KLATKI; document.head.appendChild(s); wstrzykniete = true;
}

export function HerbZywy({ szer = 132 }: { szer?: number }) {
  const wys = (szer * LOGO_TARCZA_WH[1]) / LOGO_TARCZA_WH[0];
  const obraz = <Image source={{ uri: LOGO_TARCZA }} style={{ width: szer, height: wys }} resizeMode="contain" accessibilityLabel="Logo Dziewiątka" />;
  if (Platform.OS !== "web" || typeof document === "undefined" || !ozdobnyRuch()) return <View style={{ width: szer, height: wys }}>{obraz}</View>;
  wstrzyknijKlatki();
  const maska = `url("${LOGO_TARCZA}")`;
  const css = (o: Record<string, unknown>) => o as object;
  return (
    <View style={css({ width: szer, height: wys, filter: "drop-shadow(0 6px 12px rgba(0,0,0,0.55))" })}>
      {/* ciepła poświata za herbem */}
      <View pointerEvents="none" style={css({ position: "absolute", left: "-14%", top: "-10%", width: "128%", height: "120%", borderRadius: 9999,
        backgroundImage: "radial-gradient(closest-side, rgba(255,200,90,0.30), rgba(255,200,90,0) 70%)", animation: "dz-herb-oddech 5.5s ease-in-out infinite" })} />
      {obraz}
      {/* refleks: pas światła w masce herbu */}
      <View pointerEvents="none" style={css({ position: "absolute", left: 0, top: 0, width: szer, height: wys, overflow: "hidden",
        WebkitMaskImage: maska, maskImage: maska, WebkitMaskSize: "100% 100%", maskSize: "100% 100%", WebkitMaskRepeat: "no-repeat", maskRepeat: "no-repeat" })}>
        <View style={css({ position: "absolute", top: 0, bottom: 0, left: 0, width: "60%", mixBlendMode: "screen",
          backgroundImage: "linear-gradient(90deg, rgba(255,250,235,0) 0%, rgba(255,250,235,0.55) 50%, rgba(255,250,235,0) 100%)",
          animation: "dz-herb-refleks 6.5s cubic-bezier(.45,.05,.35,1) infinite", willChange: "transform" })} />
      </View>
    </View>
  );
}
