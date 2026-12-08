// Studio grafiki — pomiar „obrazów 3D” (wygląd 3D, koszt 2D): ekran strojów (podgląd na postaci + 8 miniatur kompletów)
// i zdjęcie drużyny na stanie z scripts/zdjecie-druzyny/podglad/stan.json. Budowany dwa razy przez pomiar.mjs: ze źródeł
// PRZED (stary kod: żywy podgląd 360° na ekranie) i PO (src/ui/obraz3d). Wynik: window.wynik (czasy, konteksty WebGL, pamięć).
import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import stan from "../zdjecie-druzyny/podglad/stan.json";
import { StrojSvg } from "../../src/ui/StrojSvg";
import { StrojObraz3D } from "@obraz3d";
import { rzedyZdjecia } from "../../src/ui/ZdjecieDruzyny";
import { wejscieZdjecia3D } from "../../src/ui/zdjecie/opis";
import { zdjecie3D } from "../../src/ui/zdjecie/zdjecie3d";

const q = new URLSearchParams(location.search);
const s: any = (stan as any).stan, zd: any = (stan as any).zdjecie;
const klub = s.kluby[s.mojKlub];
const kadra = (klub.zawodnicy ?? []).map((id: string) => s.zawodnicy[id]).filter(Boolean);
const pole = kadra.find((z: any) => z.poz !== "BR"), br = kadra.find((z: any) => z.poz === "BR");
const KITY = [
  { nazwa: "Domowy", baza: "#c8102e", dodatek: "#ffffff", wzor: "jednolity" }, { nazwa: "Wyjazdowy", baza: "#ffffff", dodatek: "#c8102e", wzor: "pasy" },
  { nazwa: "Trzeci", baza: "#111111", dodatek: "#ffd400", wzor: "szarfa" }, { nazwa: "BR", baza: "#c6f01a", dodatek: "#111111", wzor: "jednolity" },
  { nazwa: "Retro", baza: "#0b3d91", dodatek: "#ffffff", wzor: "poziome" }, { nazwa: "Połówki", baza: "#006b3f", dodatek: "#ffffff", wzor: "polowki" },
  { nazwa: "Szachownica", baza: "#d71920", dodatek: "#ffffff", wzor: "szachownica" }, { nazwa: "Rękawy", baza: "#ffffff", dodatek: "#1d428a", wzor: "rekaw" },
];
const t0 = performance.now();
const W: any = window; W.zdarzenia = [];
const zapisz = (n: string) => W.zdarzenia.push([n, Math.round(performance.now() - t0)]);

function Strona() {
  const [foto, setFoto] = useState<string | null>(null);
  useEffect(() => {
    if (q.get("foto") === "0") return;
    const we = wejscieZdjecia3D(s, zd, rzedyZdjecia(zd), 354 * Math.min(2, devicePixelRatio || 1));
    const t = performance.now();
    zdjecie3D(we).then((u) => { W.fotoMs = Math.round(performance.now() - t); zapisz("foto"); setFoto(u); });
  }, []);
  return (
    <ScrollView style={{ flex: 1, backgroundColor: "#0b1320" }} contentContainerStyle={{ padding: 10 }}>
      <Text style={{ color: "#fff", fontWeight: "800" }}>Strój na zawodniku</Text>
      <StrojObraz3D komplety={KITY.slice(0, 4).map((k, i) => ({ etykieta: k.nazwa, kit: k, bramkarz: i === 3, numer: i === 3 ? 1 : 10 }))} modele={{ pole, bramkarz: br }}
        szer={320} wys={420} poziom={klub.poziom} osoba={"manekin:" + klub.id} zawodnik={pole} tytul="Stroje" />
      <Text style={{ color: "#fff", fontWeight: "800", marginTop: 8 }}>Miniatury</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
        {KITY.map((k, i) => <View key={i} style={{ margin: 3 }} dataSet={{ mini: "1" }}><StrojSvg kit={k} szer={80} bramkarz={k.nazwa === "BR"} numer={i % 3 ? undefined : 9} sponsor="ODRACHEM" /></View>)}
      </View>
      <Text style={{ color: "#fff", fontWeight: "800", marginTop: 8 }}>Zdjęcie drużyny</Text>
      {foto ? <img src={foto} style={{ width: 354 }} data-foto="1" /> : <Text style={{ color: "#888" }}>…</Text>}
    </ScrollView>
  );
}
createRoot(document.getElementById("root")!).render(<Strona />);
