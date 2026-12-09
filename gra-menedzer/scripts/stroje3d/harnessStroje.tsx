// Studio strojów 3D — harness ekranu „Stroje” (Więcej → Stroje: obraz z 3D + chipy kompletów, okno 360° po dotknięciu) na stanie
// nowej gry z stanKlubow.ts (stan.json obok strony). Parametry: ?klub=<id klubu> (domyślnie KSZO). Budowany przez zrzutyStroje.mjs.
import { createRoot } from "react-dom/client";
import { ScrollView, Text, View } from "react-native";
import { Stroje } from "../../src/ui/Stroje";

const q = new URLSearchParams(location.search);
void fetch("stan.json").then((r) => r.json()).then((j: { stan: any; kluby: Record<string, string> }) => { // eslint-disable-line @typescript-eslint/no-explicit-any
  const s = j.stan; const id = q.get("klub") ?? j.kluby.p4; const klub = s.kluby[id];
  s.mojKlub = id;
  createRoot(document.getElementById("root")!).render(
    <ScrollView style={{ flex: 1, backgroundColor: "#05080d" }} contentContainerStyle={{ padding: 10 }}>
      <Text style={{ color: "#fff", fontSize: 16, fontWeight: "800" }}>{klub.nazwa} — Stroje</Text>
      <View><Stroje s={s} klub={klub} /></View>
    </ScrollView>,
  );
});
