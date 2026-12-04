// Autorzy zdjęć prawdziwych zawodników i trenerów (licencje CC wymagają podania autora i licencji).
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { AUTORZY_ZDJEC } from "./zasoby/zdjecia";
import { K, st } from "./styl";
import { LICENCJA_GLOSOW } from "./glosy/licencje";

export function AutorzyZdjec({ widoczny, onClose }: { widoczny: boolean; onClose: () => void }) {
  if (!widoczny) return null;
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={st.zaslona}>
        <View style={[st.arkusz, { maxHeight: "90%" }]}>
          <ScrollView contentContainerStyle={{ padding: 18 }}>
            <Text style={st.tytul}>📷 Autorzy zdjęć</Text>
            <Text style={st.maly}>Zdjęcia prawdziwych osób pochodzą z Wikimedia Commons i innych zbiorów na wolnych licencjach (CC BY, CC BY-SA, CC0, domena publiczna). Pozostałe twarze to portrety wygenerowane dla gry. Własne zdjęcie możesz wgrać w edytorze zawodnika — zostaje tylko na Twoim urządzeniu.</Text>
            <Text style={[st.maly, { marginTop: 6 }]}>Stadiony i ich otoczenie w meczu 3D i w podglądach stadionów reprezentacji (budynki, drogi, drzewa, boiska, wody) odwzorowano z danych OpenStreetMap — © autorzy OpenStreetMap, licencja ODbL (openstreetmap.org/copyright). Reklamy na bandach to wymyślone firmy.</Text>
            <Text style={[st.maly, { marginTop: 6 }]}>Mapa Polski i województw: granice województw i powiatów — Państwowy Rejestr Granic, © Główny Urząd Geodezji i Kartografii (dane otwarte, udostępniane bez opłat; opracowanie geojson: ppatrzyk/polska-geojson), uproszczone. Rzeki, jeziora i kraje sąsiednie — Natural Earth (naturalearthdata.com, domena publiczna). Autostrady i położenie boisk klubów — © autorzy OpenStreetMap, licencja ODbL. Rzeźba terenu — Terrain Tiles (AWS Open Data; SRTM — NASA/USGS, domena publiczna; EU-DEM — wytworzono z wykorzystaniem danych programu Copernicus finansowanego przez Unię Europejską). Podokręgi ZPN odwzorowano w grze z powiatów na podstawie siedzib klubów lig podokręgów (przybliżenie).</Text>
            <Text style={[st.maly, { marginTop: 6 }]}>Mapa 3D: zdjęcie satelitarne — Sentinel-2 cloudless 2016 (s2maps.eu) © EOX IT Services GmbH, licencja CC BY 4.0, zawiera zmodyfikowane dane Copernicus Sentinel 2016; rzeźba terenu — SRTM (domena publiczna) i EU-DEM (Copernicus) przez Terrain Tiles w AWS Open Data.</Text>
            <Text style={[st.maly, { marginTop: 6 }]}>Twarze i postacie osób w grze są generowane (nie przedstawiają prawdziwych osób): głowa, kształty twarzy i mimika pochodzą z zasobów MakeHuman / MPFB (licencja CC0, domena publiczna), przygotowanych w Blenderze (GPL; użyte jako narzędzie) i własnymi skryptami gry; fryzury, skóra, zmarszczki, siwienie, zarost i starzenie są generowane proceduralnie przez grę z „DNA” osoby.</Text>
            <Text style={[st.maly, { marginTop: 6 }]}>{LICENCJA_GLOSOW}</Text>
            {AUTORZY_ZDJEC.map((a) => (
              <View key={a.osoba + a.klub} style={{ paddingVertical: 6, borderTopWidth: 1, borderTopColor: K.linia }}>
                <Text style={[st.tekst, { fontWeight: "700" }]}>{a.osoba} <Text style={st.maly}>· {a.klub}</Text></Text>
                <Text style={st.maly}>fot. {a.autor || "autor nieznany"} · {a.licencja}{a.zrodlo ? ` · ${a.zrodlo}` : ""}</Text>
              </View>
            ))}
            <Pressable style={[st.przyciskMaly, { marginTop: 14, alignSelf: "center" }]} onPress={onClose}><Text style={st.przyciskMalyTekst}>Zamknij</Text></Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
