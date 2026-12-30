// Ustawienia → Grafika: przełącznik diagnostyczny silnika grafiki 3D (Automatycznie / WebGPU / WebGL) i licznik klatek.
// Bez three.js (paczka startowa) — sonda WebGPU odpytuje navigator.gpu bezpośrednio.
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { K, st } from "../../styl";
import {
  ostatniaAwariaWebGPU, ostatniWybor, licznikFpsWlaczony, maNavigatorGpu, mniejBlyskow, ustawMniejBlyskow, ustawLicznikFps, ustawienieRenderera, ustawUstawienieRenderera,
  wyczyscAwarieWebGPU, type UstawienieRenderera,
} from "./ustawienia";
import { odswiezLicznikFps } from "./licznikFps";
import { opisOstatniejSceny, opisSondyGpu, type StanSondyGpu } from "./opisDiagnostyki";

const OPCJE: { v: UstawienieRenderera; t: string }[] = [{ v: "auto", t: "Automatycznie" }, { v: "webgpu", t: "WebGPU" }, { v: "webgl", t: "WebGL" }];

function useSondaGpu(): string {
  const [stan, setStan] = useState<StanSondyGpu>(maNavigatorGpu() ? { stan: "sprawdzam" } : { stan: "brak-api" });
  useEffect(() => {
    if (!maNavigatorGpu()) return; let zyje = true;
    (navigator as unknown as { gpu: { requestAdapter: () => Promise<{ isFallbackAdapter?: boolean } | null> } }).gpu.requestAdapter()
      .then((a) => { if (zyje) setStan(!a ? { stan: "brak-adaptera" } : { stan: "dostepne", programowe: !!a.isFallbackAdapter }); })
      .catch(() => { if (zyje) setStan({ stan: "blad" }); });
    return () => { zyje = false; };
  }, []);
  return opisSondyGpu(stan);
}

export function UstawieniaRenderera() {
  const [ust, setUst] = useState<UstawienieRenderera>(ustawienieRenderera());
  const [fps, setFps] = useState(licznikFpsWlaczony());
  const [blyski, setBlyski] = useState(mniejBlyskow());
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
            <Text style={[st.tekst, { fontSize: 13, color: ust === o.v ? "#0b1a10" : undefined }]}>{o.t}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={[st.maly, { marginTop: 6 }]}>{sonda}{sonda.endsWith("…") ? "" : "."}</Text>
      {ost ? <Text style={st.maly}>{opisOstatniejSceny(ost.tryb, ost.powod)}</Text> : null}
      {awaria ? (
        <Pressable onPress={() => { wyczyscAwarieWebGPU(); setUst(ustawienieRenderera()); }} style={{ minHeight: 44, justifyContent: "center" }}>
          <Text style={st.maly}>Ostatni problem z WebGPU ({new Date(awaria.t).toLocaleDateString("pl-PL")}): {awaria.powod}. Tryb automatyczny używa teraz WebGL. Dotknij, aby spróbować WebGPU ponownie.</Text>
        </Pressable>
      ) : null}
      <Pressable onPress={() => { const n = !fps; ustawLicznikFps(n); setFps(n); odswiezLicznikFps(n); }} style={[st.wiersz, { paddingVertical: 8, minHeight: 48, marginTop: 4 }]}>
        <View style={{ flex: 1 }}><Text style={st.tekst}>Licznik klatek</Text><Text style={st.maly}>W rogu ekranu: silnik (WebGPU/WebGL), klatki na sekundę, czas klatki i scena — do sprawdzenia płynności na tym urządzeniu.</Text></View>
        <View style={{ width: 44, height: 26, borderRadius: 13, backgroundColor: fps ? K.zielony : K.karta2, justifyContent: "center", padding: 3 }}><View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: "#fff", alignSelf: fps ? "flex-end" : "flex-start" }} /></View>
      </Pressable>
      <Pressable onPress={() => { const n = !blyski; ustawMniejBlyskow(n); setBlyski(n); }} style={[st.wiersz, { paddingVertical: 8, minHeight: 48 }]}>
        <View style={{ flex: 1 }}><Text style={st.tekst}>Ogranicz błyski</Text><Text style={st.maly}>Stroboskopy na trybunach pulsują powoli i łagodnie zamiast błyskać — dla osób wrażliwych na migotanie.</Text></View>
        <View style={{ width: 44, height: 26, borderRadius: 13, backgroundColor: blyski ? K.zielony : K.karta2, justifyContent: "center", padding: 3 }}><View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: "#fff", alignSelf: blyski ? "flex-end" : "flex-start" }} /></View>
      </Pressable>
    </View>
  );
}
