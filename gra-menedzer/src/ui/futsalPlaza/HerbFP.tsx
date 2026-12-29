// Herb klubu hali i plaży: prawdziwy herb klubu z oficjalnego źródła ligi (data/herbyFutsal.ts — także z logo sponsora,
// decyzja gracza 23.12), a gdy go brak — NEUTRALNE pole ze skrótem nazwy (2.1.27, G61: nic nie zmyślamy — dawniej emblemat
// wymyślony z nazwy; kolory neutralne jak pole kadr bez pliku, reprezentacje/herbFederacji.poleNeutralne). Klub trafia na listę luk
// docs/LUKI_HALA_PLAZA.md (scripts/luki-fp/tabela.ts).
import { Image, Text, View } from "react-native";
import { HERBY_FUTSAL } from "../../data/herbyFutsal";
import { skrotTV } from "../../engine/futsalPlaza/grafikaTV";
import { barwyKlubu } from "../../data/barwy";
import { barwyKadryPoNazwie, kodKadry } from "../reprezentacje/herbFederacji";
import { EmblematFederacji } from "../reprezentacje/EmblematFederacji";

/** Ten sam herb sekcji futsalu dla klubu o nazwie z tabeli ligi (np. „Legia Warszawa” w futsalu = herb sekcji futsalu). */
export const maHerbFP = (nazwa: string) => !!HERBY_FUTSAL[nazwa.trim()] || !!kodKadry(nazwa);
export function HerbFP({ nazwa, rozmiar = 16 }: { nazwa: string; rozmiar?: number }) {
  const z = HERBY_FUTSAL[nazwa.trim()];
  if (z) return <View style={{ width: rozmiar, height: rozmiar, alignItems: "center", justifyContent: "center" }}><Image source={z} style={{ width: rozmiar, height: rozmiar }} resizeMode="contain" /></View>;
  // G60 (sesja 7): drużyna reprezentacji („Polska”, „Hiszpania U-19”, „Portugalia (kobiety)”) — herb z tego samego źródła co kadry
  // (herbFederacji.ts: oryginał z herby.ts; rysunek gry tylko dla kraju bez pliku)
  const kod = kodKadry(nazwa);
  if (kod) return <View style={{ width: rozmiar, height: rozmiar, alignItems: "center", justifyContent: "center" }}><EmblematFederacji kod={kod} rozmiar={rozmiar / 1.2} /></View>;
  // neutralne pole (brak prawdziwego herbu): skrót nazwy, bez rysunku udającego herb i bez barw z modelu
  return <View accessibilityLabel={`${nazwa}: brak herbu w danych`} style={{ width: rozmiar, height: rozmiar, borderRadius: rozmiar * 0.16, backgroundColor: "#2b3140", borderWidth: Math.max(1, rozmiar * 0.05), borderColor: "#d7dbe2", alignItems: "center", justifyContent: "center" }}>
    <Text numberOfLines={1} style={{ color: "#d7dbe2", fontWeight: "700", fontSize: Math.max(6, rozmiar * 0.3) }}>{skrotTV(nazwa).slice(0, 3)}</Text></View>;
}
/** Barwy drużyny hali/plaży (belka TV, plansza składu, portret zastępczy): kadra — z danych strojów kraju (komplet domowy kadry A,
 *  herbFederacji.barwyKadry), klub — barwy z nazwy jak dotąd. Jedno źródło dla oprawy (G60, sesja 7). */
export const barwyDruzynyFP = (nazwa: string): [string, string] => barwyKadryPoNazwie(nazwa) ?? (barwyKlubu(nazwa).slice(0, 2) as [string, string]);
/** Herb na belce TV (BelkaHalowaTV, parametr sesji 7): belka podaje skrót z tablicy, herb szukamy po pełnej nazwie z tabeli ligi
 *  (prawdziwy herb klubu futsalowego albo neutralne pole — G61). Drużyna A jest rysowana pierwsza. */
export function herbBelki(t: { a: string; b: string; nazwaA?: string; nazwaB?: string }) {
  let i = 0;
  return (skr: string, r: number) => { const nz = t.a === t.b ? (i++ === 0 ? t.nazwaA : t.nazwaB) : skr === t.a ? t.nazwaA : t.nazwaB; return <HerbFP nazwa={nz ?? skr} rozmiar={r} />; };
}
