// Łatka 1.12 — harness zrzutów kreatorów (react-native-web, esbuild; budowany przez scripts/latka112/zrzuty.mjs).
// ?ekran=zawodnik|menedzer|klubB|klubA — te same komponenty co w grze, na świecie z pliku swiat.json (nowaGra, ścieżka Tarnów).
import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import type { StanGry } from "../../src/engine/types";
import { useKreatorWygladu, EdytorWygladuKreatora } from "../../src/ui/zawodnik/KreatorWygladu";
import { KreatorMenedzera } from "../../src/ui/trener/KreatorMenedzera";
import { KreatorKlubu } from "../../src/ui/KreatorKlubu";
import type { NapisKoszulki } from "../../src/engine/napisKoszulki";

const q = new URLSearchParams(location.search);
const ekran = q.get("ekran") ?? "zawodnik";

function Zawodnik({ s }: { s: StanGry }) {
  const [wzrost, setWzrost] = useState(181);
  const [napis, setNapis] = useState<NapisKoszulki>({ typ: "nazwisko" });
  const kw = useKreatorWygladu({ swiat: s, ziarno: "harness112", wzrost, aktywny: true });
  const klub = s.kluby[s.mojKlub];
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 40 }}>
      <Text style={{ color: "#fff", fontSize: 17, fontWeight: "900", margin: 12 }}>Kreator zawodnika — Wygląd</Text>
      <EdytorWygladuKreatora k={kw} imie="Jakub" nazwisko="Wiśniewski" pozS="SP" wiek={18} wzrost={wzrost} setWzrost={setWzrost} wzrostMin={160} wzrostMax={205}
        klub={klub} jersey="#1f7a43" napis={napis} setNapis={setNapis} zakladka={(q.get("zak") as never) ?? undefined} />
    </ScrollView>
  );
}

function Strona() {
  const [s, setS] = useState<StanGry | null>(null);
  useEffect(() => { void fetch("swiat.json").then((r) => r.json()).then(setS); }, []);
  if (!s) return <Text style={{ color: "#fff" }}>Wczytywanie świata…</Text>;
  if (ekran === "menedzer") return <KreatorMenedzera s={s} onZamknij={() => undefined} />;
  if (ekran === "klubB" || ekran === "klubA") return <KreatorKlubu sw={s} idx={s.ligi.length - (ekran === "klubB" ? 1 : 2)} onUtworz={() => undefined} onWstecz={() => undefined} />;
  return <Zawodnik s={s} />;
}
createRoot(document.getElementById("root")!).render(<View style={{ flex: 1, backgroundColor: "#05080d" }}><Strona /></View>);
