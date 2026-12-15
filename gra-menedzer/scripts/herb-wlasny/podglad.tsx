// Podgląd do zrzutów (zrzuty.mjs, esbuild + react-native-web, bez expo export):
//   #kreator — PRAWDZIWY KreatorKlubu (ten sam komponent w karierze menedżera i zawodnika) na małym świecie testowym,
//   #stroj   — herb po obróbce: tekstura stroju z malarza gry (three/wzorStroju.malujProjekt — ta sama, którą dostaje 3D),
//              <Herb> w wierszu tabeli i w menu (te same komponenty co w grze).
import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { KreatorKlubu } from "../../src/ui/KreatorKlubu";
import { Herb } from "../../src/ui/Herb";
import { malujProjekt } from "../../src/ui/three/wzorStroju";
import type { Klub, StanGry } from "../../src/engine/types";

declare global { interface Window { __herb?: string; __gotowe?: boolean; __opcje?: unknown } }

function Kreator() {
  const sw = { sezon: 2026, kluby: {}, ligi: [{ nazwa: "Klasa B (Zalesie)", poziom: 9, kluby: [] }] } as unknown as StanGry;
  return <View style={{ height: "100vh" as unknown as number }}><KreatorKlubu sw={sw} idx={0} onWstecz={() => {}} onUtworz={(o) => { window.__opcje = o; }} /></View>;
}

function Stroj() {
  const [uri, setUri] = useState<string | null>(null);
  const herb = window.__herb!;
  useEffect(() => {
    malujProjekt({ baza: "#1d4fa8", dodatek: "#f5c400", wzor: "pasy", spodenki: "#ffffff", getry: "#1d4fa8", kolnierz: "V", herb, numer: "9", nazwisko: "NOWAK" }, 512, undefined, { staly: true })
      .then((c) => { const R = c.width / 2, o = document.createElement("canvas"); o.width = R; o.height = R; o.getContext("2d")!.drawImage(c, 0, 0, R, R, 0, 0, R, R); setUri(o.toDataURL()); window.__gotowe = true; });
  }, [herb]);
  const klub = { id: "moj", nazwa: "KS Orły Zalesie", skrot: "ORZ", herbWlasny: herb } as unknown as Klub;
  const wiersz = (poz: number, k: Klub, pkt: number, moj?: boolean) => (
    <View key={poz} style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8, paddingHorizontal: 12, backgroundColor: moj ? "rgba(255,206,71,0.12)" : "transparent", borderBottomWidth: 1, borderColor: "rgba(255,255,255,0.08)" }}>
      <Text style={{ color: "#9db0c6", width: 20 }}>{poz}.</Text>
      <Herb klub={k} rozmiar={26} />
      <Text style={{ color: "#f1f6fc", flex: 1, fontWeight: moj ? "900" : "600" }}>{k.nazwa}</Text>
      <Text style={{ color: "#f1f6fc", fontWeight: "900" }}>{pkt}</Text>
    </View>
  );
  return (
    <View style={{ backgroundColor: "#070c14", padding: 12, minHeight: "100vh" as unknown as number }}>
      <Text style={{ color: "#ffce47", fontWeight: "900", letterSpacing: 1.5, fontSize: 12 }}>HERB NA STROJU (tekstura 3D gry)</Text>
      {uri ? <img src={uri} style={{ width: 366, height: 366, borderRadius: 12, marginTop: 8, background: "#0f1a2e" }} /> : null}
      <Text style={{ color: "#ffce47", fontWeight: "900", letterSpacing: 1.5, fontSize: 12, marginTop: 14 }}>TABELA · MENU</Text>
      <View style={{ backgroundColor: "#101b2a", borderRadius: 14, marginTop: 8, overflow: "hidden" }}>
        {wiersz(1, klub, 31, true)}
        {wiersz(2, { id: "a", nazwa: "LKS Zieloni Mucharz" } as unknown as Klub, 28)}
        {wiersz(3, { id: "b", nazwa: "Sparta Zalesie" } as unknown as Klub, 25)}
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 14, marginTop: 14, backgroundColor: "#101b2a", borderRadius: 14, padding: 14 }}>
        <Herb klub={klub} rozmiar={72} />
        <View><Text style={{ color: "#f1f6fc", fontSize: 20, fontWeight: "900" }}>KS Orły Zalesie</Text><Text style={{ color: "#9db0c6" }}>Klasa B · sezon 2026/27</Text></View>
      </View>
    </View>
  );
}

const el = document.getElementById("root")!;
createRoot(el).render(location.hash === "#stroj" ? <Stroj /> : <Kreator />);
