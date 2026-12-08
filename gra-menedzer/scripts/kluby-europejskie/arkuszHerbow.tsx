// Arkusz dowodowy herbów klubów obcych — PRAWDZIWE komponenty UI (HerbKlubuNazwa, HerbEuro, Herb) w react-native-web.
// „przed” = to, co gra rysowała przed poprawką (emblemat z barw / zły herb), „teraz” = droga UI po poprawce.
// Build i zrzut:  bash scripts/kluby-europejskie/arkusz_herbow.sh [katalog]   (esbuild jak studio-grafiki/szybki.sh + Playwright)
import { AppRegistry, ScrollView, Text, View } from "react-native";
import type { Klub } from "../../src/engine/types";
import { HerbKlubuNazwa } from "../../src/ui/HerbKlubuNazwa";
import { HerbEuro } from "../../src/ui/HerbEuro";
import { Herb } from "../../src/ui/Herb";
import { HerbGenerowany } from "../../src/ui/HerbGen";
import { barwyKlubu } from "../../src/data/barwy";

type Wiersz = { opis: string; nazwa: string; kraj?: string; przed: "emblemat" | string; gosc?: boolean };
const SEKCJE: [string, Wiersz[]][] = [
  ["Polacy za granicą (reprezentacja, powołania)", [
    { opis: "K. Grabara", nazwa: "Juventus Turyn", kraj: "Włochy", przed: "emblemat" },
    { opis: "P. Zieliński", nazwa: "Inter Mediolan", kraj: "Włochy", przed: "obcy-uefa-50058" },
    { opis: "B. Mazurek", nazwa: "RB Salzburg", kraj: "Austria", przed: "emblemat" },
    { opis: "J. Bednarek", nazwa: "Porto", kraj: "Portugalia", przed: "obcy-uefa-50064" },
  ]],
  ["Kluby-goście LM/LE/LK (stary zapis, klub bez pola herbu)", [
    { opis: "tabela, mecz, strój", nazwa: "Chelsea", gosc: true, przed: "emblemat" },
    { opis: "tabela, mecz, strój", nazwa: "Lazio", gosc: true, przed: "emblemat" },
    { opis: "tabela, mecz, strój", nazwa: "VfL Wolfsburg", gosc: true, przed: "emblemat" },
    { opis: "tabela, mecz, strój", nazwa: "Sevilla", gosc: true, przed: "emblemat" },
    { opis: "eliminacje", nazwa: "Kalev Tallinn", kraj: "EST", przed: "emblemat" },
    { opis: "eliminacje", nazwa: "Araz Nakhchivan", kraj: "AZE", przed: "emblemat" },
  ]],
  ["Transfery, kariery, rynek", [
    { opis: "rejestr transferów", nazwa: "FC Metz", przed: "emblemat" },
    { opis: "kariera", nazwa: "FC Hansa Rostock", przed: "emblemat" },
    { opis: "kariera", nazwa: "Oxford United F.C.", przed: "emblemat" },
    { opis: "rynek zagraniczny", nazwa: "Sevilla (Hiszpania)", przed: "emblemat" },
    { opis: "trener (tymczasowo)", nazwa: "Pogoń Szczecin (tymczasowo)", przed: "emblemat" },
    { opis: "kariera", nazwa: "CSKA 1948 Sofia", przed: "obcy-uefa-2608297" },
  ]],
];
// świat gry ze „starymi” klubami-gośćmi (bez pola herb) — jak zapis sprzed poprawki
const kluby: Record<string, Klub> = {};
for (const [, w] of SEKCJE) for (const x of w) if (x.gosc) kluby[`g-${x.nazwa}`] = { id: `g-${x.nazwa}`, nazwa: x.nazwa, poziom: 1, zawodnicy: [], pozaPiramida: true, uefaKlucz: "XXX", krajUefa: "", goscUefa: 2026 } as unknown as Klub;
const s = { kluby };

const R = 40;
function Przed({ w }: { w: Wiersz }) {
  if (w.przed === "emblemat") { const [t, a] = barwyKlubu(w.nazwa.replace(/\s*\(.*\)$/, "")); return <HerbGenerowany nazwa={w.nazwa} tlo={t} akcent={a} rozmiar={R} />; }
  return <Herb klub={{ nazwa: w.nazwa, herb: w.przed } as Klub} rozmiar={R} />;
}
function Teraz({ w }: { w: Wiersz }) {
  if (w.gosc) return <Herb klub={kluby[`g-${w.nazwa}`]} rozmiar={R} />;
  if (w.kraj && /^[A-Z]{3}$/.test(w.kraj)) return <HerbEuro rywal={{ nazwa: w.nazwa, kraj: w.kraj, kolor: "#888888", kolor2: "#ffffff" }} rozmiar={R} />;
  return <HerbKlubuNazwa s={s} nazwa={w.nazwa} kraj={w.kraj} rozmiar={R} />;
}
function Arkusz() {
  return (
    <ScrollView style={{ flex: 1, backgroundColor: "#0f1a2e" }} contentContainerStyle={{ padding: 12, gap: 10 }}>
      <Text style={{ color: "#fff", fontSize: 17, fontWeight: "900" }}>Herby klubów obcych</Text>
      <View style={{ flexDirection: "row", paddingHorizontal: 4 }}>
        <Text style={{ flex: 1, color: "#8fa3bf", fontSize: 11 }}>klub</Text>
        <Text style={{ width: 56, color: "#8fa3bf", fontSize: 11, textAlign: "center" }}>przed</Text>
        <Text style={{ width: 56, color: "#8fa3bf", fontSize: 11, textAlign: "center" }}>teraz</Text>
      </View>
      {SEKCJE.map(([t, w]) => (
        <View key={t} style={{ backgroundColor: "#16233b", borderRadius: 12, padding: 8, gap: 4 }}>
          <Text style={{ color: "#ffd166", fontSize: 12.5, fontWeight: "800", marginBottom: 2 }}>{t}</Text>
          {w.map((x) => (
            <View key={x.nazwa} style={{ flexDirection: "row", alignItems: "center", minHeight: 48 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: "#fff", fontSize: 13.5, fontWeight: "700" }} numberOfLines={1}>{x.nazwa}</Text>
                <Text style={{ color: "#8fa3bf", fontSize: 11 }}>{x.opis}</Text>
              </View>
              <View style={{ width: 56, alignItems: "center" }}><Przed w={x} /></View>
              <View style={{ width: 56, alignItems: "center" }}><Teraz w={x} /></View>
            </View>
          ))}
        </View>
      ))}
    </ScrollView>
  );
}
AppRegistry.registerComponent("arkusz", () => Arkusz);
AppRegistry.runApplication("arkusz", { rootTag: document.getElementById("root") });
