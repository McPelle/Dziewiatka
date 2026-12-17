// Ustawienia → Grafika: przełącznik diagnostyczny silnika grafiki 3D (Automatycznie / WebGPU / WebGL) i licznik klatek.
// Bez three.js (paczka startowa) — sonda WebGPU odpytuje navigator.gpu bezpośrednio.
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { K, st } from "../../styl";
import {
  ostatniaAwariaWebGPU, ostatniWybor, licznikFpsWlaczony, maNavigatorGpu, ustawLicznikFps, ustawienieRenderera, ustawUstawienieRenderera,
  wyczyscAwarieWebGPU, type UstawienieRenderera,
} from "./ustawienia";
import { odswiezLicznikFps } from "./licznikFps";

const OPCJE: { v: UstawienieRenderera; t: string }[] = [{ v: "auto", t: "Automatycznie" }, { v: "webgpu", t: "WebGPU" }, { v: "webgl", t: "WebGL" }];

function useSondaGpu(): string {
  const [opis, setOpis] = useState(maNavigatorGpu() ? "sprawdzam…" : "niedostępne w tej przeglądarce");
  useEffect(() => {
    if (!maNavigatorGpu()) return; let zyje = true;
    (navigator as unknown as { gpu: { requestAdapter: () => Promise<{ info?: { vendor?: string; architecture?: string }; isFallbackAdapter?: boolean } | null> } }).gpu.requestAdapter()
      .then((a) => { if (!zyje) return; setOpis(!a ? "brak adaptera (sterownik lub blokada GPU)" : `dostępne${a.isFallbackAdapter ? " (programowe)" : ""}${a.info?.vendor ? ` — ${a.info.vendor}${a.info.architecture ? " " + a.info.architecture : ""}` : ""}`); })
      .catch(() => { if (zyje) setOpis("błąd sondy"); });
    return () => { zyje = false; };
  }, []);
  return opis;
}

export function UstawieniaRenderera() {
  const [ust, setUst] = useState<UstawienieRenderera>(ustawienieRenderera());
  const [fps, setFps] = useState(licznikFpsWlaczony());
  const sonda = useSondaGpu();
  const awaria = ostatniaAwariaWebGPU(), ost = ostatniWybor();
  return (
    <View style={{ borderTopWidth: 1, borderTopColor: K.linia, paddingVertical: 8 }}>
      <Text style={st.tekst}>Silnik grafiki 3D</Text>
      <Text style={st.maly}>Automatycznie: WebGPU tam, gdzie działa (np. iPhone z iOS 26, nowy Chrome), w pozostałych przypadkach WebGL. Sceny, których efekty nie mają jeszcze wersji WebGPU, same zostają na WebGL. Zmiana działa od następnej sceny 3D.</Text>
      <View style={{ flexDirection: "row", gap: 6, marginTop: 8 }}>
        {OPCJE.map((o) => (
          <Pressable key={o.v} accessibilityRole="button" accessibilityState={{ selected: ust === o.v }} onPress={() => { ustawUstawienieRenderera(o.v); setUst(o.v); }}
            style={{ flex: 1, minHeight: 44, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: ust === o.v ? K.zielony : K.karta2 }}>
            <Text style={[st.tekst, { fontSize: 13, color: ust === o.v ? "#fff" : undefined }]}>{o.t}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={[st.maly, { marginTop: 6 }]}>WebGPU w tym urządzeniu: {sonda}.</Text>
      {ost ? <Text style={st.maly}>Ostatnia scena: {ost.tryb === "webgpu" ? "WebGPU" : "WebGL"} — {ost.powod}.</Text> : null}
      {awaria ? (
        <Pressable onPress={() => { wyczyscAwarieWebGPU(); setUst(ustawienieRenderera()); }} style={{ minHeight: 44, justifyContent: "center" }}>
          <Text style={st.maly}>Ostatni problem z WebGPU ({new Date(awaria.t).toLocaleDateString("pl-PL")}): {awaria.powod}. Tryb automatyczny używa teraz WebGL. Dotknij, aby spróbować WebGPU ponownie.</Text>
        </Pressable>
      ) : null}
      <Pressable onPress={() => { const n = !fps; ustawLicznikFps(n); setFps(n); odswiezLicznikFps(n); }} style={[st.wiersz, { paddingVertical: 8, minHeight: 48, marginTop: 4 }]}>
        <View style={{ flex: 1 }}><Text style={st.tekst}>Licznik klatek</Text><Text style={st.maly}>W rogu ekranu: silnik (WebGPU/WebGL), klatki na sekundę, czas klatki i scena — do sprawdzenia płynności na tym urządzeniu.</Text></View>
        <View style={{ width: 44, height: 26, borderRadius: 13, backgroundColor: fps ? K.zielony : K.karta2, justifyContent: "center", padding: 3 }}><View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: "#fff", alignSelf: fps ? "flex-end" : "flex-start" }} /></View>
      </Pressable>
    </View>
  );
}
