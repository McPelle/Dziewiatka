// Studio grafiki — harness „3D wszędzie” (#33): ekran z elementami przerobionymi na obrazy 3D — duże herby (nagłówek 104 px,
// karta meczu 2 × 56 px), lista trofeów (modele z Blendera), medale w nagrodach — oraz 20 wierszy z małymi herbami (zostają 2D).
// Wariant PRZED = ten sam kod z wyłączonym 3D (localStorage dz_3d=0 → grafika 2D), więc porównanie jest uczciwe.
// window.przelacz() — odmontowanie/zamontowanie ekranu (test pamięci przy wejściach i wyjściach).
import { createRoot } from "react-dom/client";
import { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { Herb } from "../../src/ui/Herb";
import { ListaNagrod, ListaTrofeow } from "../../src/ui/Trofea";

const KLUBY: any[] = [
  { id: "c", nazwa: "Cracovia", herb: "320", poziom: 1 }, { id: "l", nazwa: "Legia Warszawa", herb: "305", poziom: 1 },
  { id: "p", nazwa: "Lech Poznań", herb: "307", poziom: 1 }, { id: "w", nazwa: "Wisła Kraków", herb: "312", poziom: 2 }, { id: "r", nazwa: "Poprad Rytro", herb: "5889", poziom: 8 },
];
const T = (sezon: number, kod: string, nazwa: string, model3d: string | null, forma: string, medal?: string) => ({ sezon, kod, nazwa, rozgrywki: nazwa, klub: "Cracovia", model3d, forma, medal });
const TROFEA: any[] = [
  T(2030, "ekstraklasa-1", "Mistrzostwo Polski", "ekstraklasa", "statuetka", "zloty"), T(2030, "pp-zdobywca", "STS Puchar Polski", "pp", "puchar"),
  T(2029, "superpuchar", "Superpuchar Polski", "superpuchar", "puchar"), T(2029, "ekstraklasa-2", "Wicemistrzostwo Polski", null, "medale", "srebrny"),
  T(2028, "liga1-1", "Mistrzostwo 1. Ligi", "liga1", "puchar"), T(2027, "liga2-1", "Mistrzostwo 2. Ligi", "liga2", "puchar"),
  T(2026, "liga3-1", "Mistrzostwo III ligi", "liga3", "puchar"), T(2025, "pp-woj", "Puchar Polski ZPN", "zpn", "puchar"), T(2025, "ekstraklasa-3", "Brązowe medale", null, "medale", "brazowy"),
];
const NAGRODY: any[] = [{ sezon: 2030, kod: "medal-zloty", nazwa: "Złoty medal MP", kto: "", rozgrywki: "Ekstraklasa" }, { sezon: 2029, kod: "medal-srebrny", nazwa: "Srebrny medal MP", kto: "", rozgrywki: "Ekstraklasa" }, { sezon: 2028, kod: "medal-brazowy", nazwa: "Brązowy medal", kto: "" }];
const W: any = window; const t0 = performance.now(); W.t0 = t0;

function Ekran() {
  return (
    <ScrollView style={{ flex: 1, backgroundColor: "#0b1320" }} contentContainerStyle={{ padding: 10 }} testID="przewijany">
      <View style={{ alignItems: "center" }}><Herb klub={KLUBY[0]} rozmiar={104} /><Text style={{ color: "#fff", fontWeight: "900", fontSize: 18 }}>Cracovia</Text></View>
      <View style={{ flexDirection: "row", justifyContent: "space-around", alignItems: "center", backgroundColor: "#13233a", borderRadius: 12, padding: 10, marginVertical: 8 }}>
        <Herb klub={KLUBY[1]} rozmiar={56} /><Text style={{ color: "#fff", fontSize: 22, fontWeight: "900" }}>2 : 1</Text><Herb klub={KLUBY[2]} rozmiar={56} />
      </View>
      <Text style={{ color: "#ffce47", fontWeight: "800", marginTop: 6 }}>Gablota</Text>
      <ListaTrofeow trofea={TROFEA} />
      <Text style={{ color: "#ffce47", fontWeight: "800", marginTop: 6 }}>Medale</Text>
      <ListaNagrod nagrody={NAGRODY} pokazKto={false} />
      <Text style={{ color: "#ffce47", fontWeight: "800", marginTop: 6 }}>Tabela (małe herby — 2D)</Text>
      {Array.from({ length: 20 }, (_, i) => (
        <View key={i} style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 4 }}><Text style={{ color: "#9fb3a6", width: 20 }}>{i + 1}.</Text><Herb klub={KLUBY[i % 5]} rozmiar={24} /><Text style={{ color: "#fff" }}>{KLUBY[i % 5].nazwa}</Text></View>
      ))}
    </ScrollView>
  );
}
function Strona() {
  const [n, setN] = useState(1);
  W.przelacz = () => setN((x) => (x > 0 ? 0 : 1 + Math.abs(x)));
  return n > 0 ? <Ekran key={n} /> : <View style={{ flex: 1 }} />;
}
createRoot(document.getElementById("root")!).render(<Strona />);
