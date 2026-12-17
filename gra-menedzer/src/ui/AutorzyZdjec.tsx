// Licencje i autorzy materiałów gry. Zasada użytkownika: ZERO prawdziwych zdjęć osób w grze — twarze prawdziwych zawodników
// i trenerów są generowane na podobieństwo z publicznych opisów tekstowych (src/data/cechyRealnych.ts), bez zdjęć.
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { st } from "./styl";
import { LICENCJA_GLOSOW } from "./glosy/licencje";
import { NaglowekArkusza } from "./ds/naglowki";

export function AutorzyZdjec({ widoczny, onClose }: { widoczny: boolean; onClose: () => void }) {
  if (!widoczny) return null;
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={st.zaslona}>
        <View style={[st.arkusz, { maxHeight: "90%" }]}>
          <ScrollView contentContainerStyle={{ padding: 18 }}>
            <NaglowekArkusza ikona="📷" nadtytul="Licencje" tytul="Autorzy zdjęć" onZamknij={onClose} />
            <Text style={st.maly}>W grze nie ma prawdziwych zdjęć osób — wszystkie twarze to portrety wygenerowane dla gry. Wygląd znanych osób (zawodników, trenerów, kadrowiczów) jest przybliżony na podstawie publicznych opisów, bez zdjęć. Własne zdjęcie możesz wgrać w edytorze zawodnika — zostaje tylko na Twoim urządzeniu.</Text>
            <Text style={[st.maly, { marginTop: 6 }]}>Stadiony i ich otoczenie w meczu 3D i w podglądach stadionów reprezentacji (budynki, drogi, drzewa, boiska, wody) odwzorowano z danych OpenStreetMap — © autorzy OpenStreetMap, licencja ODbL (openstreetmap.org/copyright). Reklamy na bandach to wymyślone firmy.</Text>
            <Text style={[st.maly, { marginTop: 6 }]}>Mapa Polski i województw: granice województw i powiatów — Państwowy Rejestr Granic, © Główny Urząd Geodezji i Kartografii (dane otwarte, udostępniane bez opłat; opracowanie geojson: ppatrzyk/polska-geojson), uproszczone. Rzeki, jeziora i kraje sąsiednie — Natural Earth (naturalearthdata.com, domena publiczna). Autostrady i położenie boisk klubów — © autorzy OpenStreetMap, licencja ODbL. Rzeźba terenu — Terrain Tiles (AWS Open Data; SRTM — NASA/USGS, domena publiczna; EU-DEM — wytworzono z wykorzystaniem danych programu Copernicus finansowanego przez Unię Europejską). Podokręgi ZPN odwzorowano w grze z powiatów na podstawie siedzib klubów lig podokręgów (przybliżenie).</Text>
            <Text style={[st.maly, { marginTop: 6 }]}>Mapa 3D: zdjęcie satelitarne — Sentinel-2 cloudless 2016 (s2maps.eu) © EOX IT Services GmbH, licencja CC BY 4.0, zawiera zmodyfikowane dane Copernicus Sentinel 2016; rzeźba terenu — SRTM (domena publiczna) i EU-DEM (Copernicus) przez Terrain Tiles w AWS Open Data.</Text>
            <Text style={[st.maly, { marginTop: 6 }]}>Twarze i postacie osób w grze są generowane (to nie są zdjęcia prawdziwych osób): głowa, kształty twarzy i mimika pochodzą z zasobów MakeHuman / MPFB (licencja CC0, domena publiczna), przygotowanych w Blenderze (GPL; użyte jako narzędzie) i własnymi skryptami gry; fryzury, skóra, zmarszczki, siwienie, zarost i starzenie są generowane proceduralnie przez grę z „DNA” osoby.</Text>
            <Text style={[st.maly, { marginTop: 6 }]}>Skaner twarzy w kreatorach: wykrywanie punktów twarzy — MediaPipe Face Landmarker (biblioteka i model © Google LLC, licencja Apache 2.0), liczone wyłącznie w urządzeniu gracza; zdjęcie nie jest wysyłane ani zapisywane, a do gry trafiają tylko parametry naszej głowy 3D.</Text>
            <Text style={[st.maly, { marginTop: 6 }]}>{LICENCJA_GLOSOW}</Text>
            <Pressable style={[st.przycisk, { marginHorizontal: 0, marginTop: 16 }]} onPress={onClose} accessibilityRole="button"><Text style={st.przyciskTekst}>Zamknij</Text></Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
