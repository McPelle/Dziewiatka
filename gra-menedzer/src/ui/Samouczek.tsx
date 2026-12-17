// Samouczek na start kariery — krótki przewodnik po najważniejszych funkcjach (można pominąć i włączyć ponownie w Centrum klubu).
import { useState } from "react";
import { Modal, Pressable, Text, View } from "react-native";
import type { StanGry } from "../engine/types";
import { K, st } from "./styl";
import { M } from "./motyw";
import { KafelIkony } from "./Ikona";
import { anim, DOTYK, GRAD, ODST, PROM, TYP, WEB } from "./ds";
import { SCIEZKI } from "../data/sciezki";
import { zapisz } from "./zapis";

/** Liczba województw w grze (z danych ścieżek — nowe województwa wchodzą automatycznie; bez „Losowego regionu”). */
const LICZBA_WOJ = new Set(SCIEZKI.map((s) => s.nazwa.split(" — ")[0].trim()).filter((p) => !/losow/i.test(p))).size;

const KROKI: [string, string, string][] = [
  ["🏟", "Witaj, trenerze!", `Prowadzisz polski klub — od klasy C po Ekstraklasę, w ${LICZBA_WOJ} województwach. Grasz dzień po dniu: treningi, mecze, transfery, budowy, kibice, media.`],
  ["📅", "Kalendarz jak w Football Managerze", "Pasek tygodnia na pulpicie i 📅 Miesiąc. Dotknij dnia, by zaplanować zajęcia (trening, odnowa, wideo, sparing, integracja…). Widok roku i kolejne sezony — dotknij nazwy miesiąca."],
  ["🏋", "Trening — na żywo albo symulacja", "W dzień treningu wybierz 📺 Trening na żywo: boisko 3D, cały sztab, ćwiczenia, intensywność, pochwały i decyzje. Albo po prostu „Dalej” — sztab poprowadzi zajęcia."],
  ["⏱", "Przed meczem", "📺 Na żywo → szatnia (przebranie, rozmowy), rozgrzewka 3D, Twoja mowa — albo „Zasymuluj przedmecz”. Potem wyjście z tunelu i mecz w 3D."],
  ["⚽", "Mecz na żywo", "Zmiany, taktyka, okrzyki z ławki, mowa w przerwie, kamery TV. Puchar ma dogrywkę i karne. Wynik zapisuje się do ligi."],
  ["🗣", "Języki i tłumacze", "Cudzoziemcy mówią w swoim języku i uczą się polskiego. Zatrudnij tłumacza, zapisz ich na kurs albo sam ucz się języków (Sztab → Języki)."],
  ["🛡", "Kibice, ochrona, policja", "Wybierz firmę ochroniarską i obsadę (Klub → Bezpieczeństwo). Kibice mają flagi, oprawy (każda inna), zgody i kosy. Zadymy kosztują — kary, zakazy, wojewoda."],
  ["⚡", "Tryby gry", "Z menu głównego: ⚡ Szybki mecz (dowolne kluby albo reprezentacje świata, bez wpływu na karierę) i 🎯 Wyzwania — gotowe scenariusze, np. ratowanie klubu przed spadkiem z punktami ujemnymi. Po sezonie obejrzysz magazyn podsumowania."],
  ["🏅", "Osiągnięcia i trudność", "W Centrum klubu (Więcej) zobaczysz osiągnięcia, zmienisz poziom trudności (na wyższych trener rywala szybciej reaguje w meczu) i sposób liczenia meczów innych drużyn. Powodzenia!"],
];

/** Te same plansze samouczka w karierze zawodnika — treść dla roli zawodnika (decyzje klubu podejmuje trener AI). */
export const KROKI_ZAWODNIKA: [string, string, string][] = [
  ["⚽", "Witaj w karierze zawodnika!", "Grasz jednym piłkarzem w tym samym świecie co kariera menedżera: te same ligi, mecze, kadry, pogoda i przepisy. Skład, taktykę i zmiany ustala trener Twojego klubu."],
  ["📅", "Dzień po dniu", "„Dalej” to jeden dzień, „Do meczu” przewija do najbliższego meczu. W zakładce Kalendarz (ten sam co u menedżera: dzień, tydzień, miesiąc) dotknij dnia, by zaplanować zajęcia dodatkowe: trening 1:1, odpoczynek albo tylko drużyna; w dniu meczu zagrasz go na żywo w 3D."],
  ["📺", "Mecz na żywo", "W dniu meczu „📺 Na żywo” pokazuje mecz w 3D z szatnią, rozgrzewką i mową trenera. Decyzje podejmuje trener — Ty patrzysz, jak grasz."],
  ["🗣", "Szatnia", "Rozmawiaj z trenerem o minutach, pozycji i roli, buduj relacje z kolegami, głosuj na kapitana. Forma i postawa na treningu przekonują trenera."],
  ["🌍", "Świat", "Zakładka Świat to te same ekrany co w karierze menedżera: ligi, puchary, reprezentacje, przepisy, klub, media — tylko do odczytu."],
];

export function Samouczek({ s, odswiez, kroki = KROKI }: { s: StanGry; odswiez: () => void; kroki?: [string, string, string][] }) {
  const [krok, setKrok] = useState(0);
  if (s.samouczekZrobiony) return null;
  const [ik, tyt, opis] = kroki[krok];
  // zapis od razu: zamknięcie gry tuż po pominięciu samouczka nie może pokazać go ponownie przy następnym starcie
  const koniec = () => { s.samouczekZrobiony = true; odswiez(); void zapisz(s).catch(() => {}); };
  const ost = krok + 1 >= kroki.length;
  const web = (o: object) => (WEB ? o : {});
  // karta w systemie wizualnym (ds): ikona wektorowa w kafelku 3D, kropki postępu w akcencie klubu, przycisk w barwie motywu
  return (
    <Modal visible transparent animationType="fade" onRequestClose={koniec}>
      <View style={{ flex: 1, backgroundColor: "rgba(3,6,12,0.74)", justifyContent: "center", padding: 22, ...web({ backdropFilter: "blur(4px)", WebkitBackdropFilter: "blur(4px)" }) }}>
        <View key={krok} style={[st.karta, { marginHorizontal: 0, paddingVertical: ODST.xl, paddingHorizontal: ODST.l, borderRadius: PROM.l, borderColor: M.akcentBrzeg, borderWidth: 1, alignItems: "center", ...web({ backgroundImage: GRAD.kartaWyrozniona, boxShadow: "0 24px 60px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.1)" }), ...anim("skala") }]}>
          <View style={{ position: "absolute", top: 0, left: ODST.xl, right: ODST.xl, height: 3, borderBottomLeftRadius: 3, borderBottomRightRadius: 3, backgroundColor: M.akcent }} />
          <KafelIkony znak={ik} rozmiar={64} />
          <Text style={[TYP.etykieta, { color: M.akcent, marginTop: ODST.m }]}>Samouczek · {krok + 1} z {kroki.length}</Text>
          <Text style={[TYP.h2, { color: K.tekst, textAlign: "center", marginTop: ODST.xs }]}>{tyt}</Text>
          <Text style={[TYP.tresc, { color: "#c3d1e1", textAlign: "center", marginTop: ODST.s }]}>{opis}</Text>
          <View style={{ flexDirection: "row", gap: 6, marginTop: ODST.l }} accessibilityLabel={`Krok ${krok + 1} z ${kroki.length}`}>
            {kroki.map((_, i) => <View key={i} style={{ width: i === krok ? 18 : 6, height: 6, borderRadius: 3, backgroundColor: i <= krok ? M.akcent : "rgba(255,255,255,0.18)" }} />)}
          </View>
          <View style={[st.wiersz, { gap: ODST.s, marginTop: ODST.l, alignSelf: "stretch" }]}>
            {krok > 0 && <Pressable accessibilityRole="button" style={[st.przyciskMaly, { flex: 1, alignItems: "center", justifyContent: "center", minHeight: DOTYK, marginBottom: 0 }]} onPress={() => setKrok(krok - 1)}><Text style={st.przyciskMalyTekst}>‹ Wstecz</Text></Pressable>}
            <Pressable accessibilityRole="button" style={({ pressed }) => [{ flex: 2, minHeight: DOTYK + 4, borderRadius: PROM.m, alignItems: "center", justifyContent: "center", backgroundColor: M.akcent, transform: [{ scale: pressed ? 0.98 : 1 }] }, web({ boxShadow: "0 4px 0 rgba(0,0,0,0.35), 0 10px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.45)" })]} onPress={() => (ost ? koniec() : setKrok(krok + 1))}>
              <Text style={[TYP.trescMocna, { color: M.naAkcencie, fontWeight: "900" }]}>{ost ? "Zaczynamy!" : "Dalej ›"}</Text>
            </Pressable>
          </View>
          <Pressable accessibilityRole="button" onPress={koniec} style={{ alignItems: "center", justifyContent: "center", minHeight: DOTYK, marginTop: ODST.xs, paddingHorizontal: ODST.l }}><Text style={[TYP.maly, { color: K.szary, textDecorationLine: "underline" }]}>Pomiń samouczek</Text></Pressable>
        </View>
      </View>
    </Modal>
  );
}
