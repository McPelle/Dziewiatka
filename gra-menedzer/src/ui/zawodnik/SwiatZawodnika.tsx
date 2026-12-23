// Zakładka „Świat” kariery zawodnika (łatka 2.0.0, PARYTET_TRYBOW.md: hub „Więcej” dla KZ) — te same ekrany co w karierze
// menedżera (ligi, puchary, reprezentacje, przepisy, kalendarz, klub, akademia, stroje, zdjęcia, karty, serwis, prasa,
// encyklopedia, licencje; od 2.1.11 też mapa województwa, dni klubu, prasa i kibice, wydział dyscypliny), bez własnych kopii. Ekrany klubu i rozgrywek dostają KOPIĘ stanu gry (tylko do odczytu): zawodnik
// nie podejmuje decyzji menedżera, a przyciski w tych ekranach nie zmieniają zapisu. Ustawienia urządzenia (muzyka, dźwięk,
// grafika) i zapis do pliku działają naprawdę.
import { useState } from "react";
import { Modal, Platform, ScrollView, Text, View } from "react-native";
import type { StanGry } from "../../engine/types";
import { BelkaEkranu } from "../ds/naglowki";
import { SiatkaDzialow } from "../ds/siatkaDzialow";
import { Herb } from "../Herb";
import { paletaKlubu } from "../motyw";
import { CZCIONKA, K, st } from "../styl";
import { leniwy } from "../leniwe/leniwy";
import { PrzegladLig } from "../PrzegladLig";
import { PucharEkran } from "../PucharEkran";
import { EuropejskiePuchary } from "../EuropejskiePuchary";
import { KalendarzMiesiac } from "../KalendarzMiesiac";
import type { PerspektywaZawodnika } from "../perspektywaKalendarza";
import { SprawyZwiazkowe } from "../SprawyZwiazkowe";
import { WydzialGier } from "../WydzialGier";
import { WydzialDyscypliny } from "../WydzialDyscypliny";
import { WidokKlubu } from "../WidokKlubu";
import { Akademia } from "../Akademia";
import { Stroje } from "../Stroje";
import { GaleriaZdjec } from "../ZdjecieDruzyny";
import { GaleriaKlubu } from "../smaczki/GaleriaKlubu"; // 2.0.6: ten sam ekran co w hubie „Więcej” menedżera
import { AlbumKart } from "../AlbumKart";
import { SerwisKraj } from "../SerwisKraj";
import { PrasaKibice } from "../ZywySwiat";
import { MapaWojewodztwa } from "../MapaWojewodztwa"; // 2.1.11: widżety „Klub i otoczenie” z „Więcej” menedżera — ten sam komponent
import { DniKlubu } from "../DniKlubu";
import { Reprezentacja } from "../Reprezentacja";
import { Encyklopedia } from "../Encyklopedia";
import { AutorzyZdjec } from "../AutorzyZdjec";
import { Odtwarzacz } from "../Odtwarzacz";
import { UstawieniaDzwieku } from "../dzwiek/UstawieniaDzwieku";
import { UstawieniaGrafiki } from "../Wiecej";
import { ZapiszGre } from "../ZapiszGre";
import { Sztab } from "../Sztab";
import { ProfilTrenera } from "../ProfilTrenera";
import { ZycieKlubu } from "../ZycieKlubu";
import { HistoriaTransferow } from "../HistoriaTransferow";
import { Spolecznosc } from "../Spolecznosc";
import { GieldaPlotek } from "../GieldaPlotek";
import { Extranet } from "../Extranet";
import { PucharyKraju } from "../PucharyKraju";
import { DecyzjeRezysera } from "../DecyzjeRezysera";
import { PodsumowanieSezonu } from "../PodsumowanieSezonu";
import { EkranRezerw } from "../rezerwy/EkranRezerw";
import { BazaTreningowa3D, KonferencjaEkran, LegendaBazy, Muzeum, Stadion3DWidok } from "../leniwe/trojwymiar";
import { grafika3D } from "../leniwe/grafika";

const EkranReprezentacji = leniwy(() => import("../reprezentacje/EkranReprezentacji").then((m) => m.EkranReprezentacji));
const Wyszukiwarka = leniwy(() => import("../Wyszukiwarka").then((m) => m.Wyszukiwarka)); // P116
const PrzepisyPzpn = leniwy(() => import("../przepisy/PrzepisyPzpn").then((m) => m.PrzepisyPzpn));
const Murawa = leniwy(() => import("../murawa/Murawa").then((m) => m.Murawa));
const GeneratorGlosow = leniwy(() => import("../glosy/GeneratorGlosow").then((m) => m.GeneratorGlosow));

type Tryb = "modal" | "inline" | "ustawienia";
type Wpis = { key: string; ikona: string; nazwa: string; opis: string; grupa: string; tryb: Tryb };
export const WPISY_SWIATA: Wpis[] = [
  { key: "ligi", ikona: "🌍", nazwa: "Wszystkie ligi", opis: "Tabele, kluby i zawodnicy całej piramidy", grupa: "Rozgrywki", tryb: "modal" },
  { key: "szukaj", ikona: "🔎", nazwa: "Szukaj", opis: "Zawodnicy, kluby, sędziowie i ligi — z filtrami", grupa: "Rozgrywki", tryb: "inline" },
  { key: "kalendarz", ikona: "🗓", nazwa: "Kalendarz", opis: "Miesiąc drużyny: mecze, treningi, wolne", grupa: "Rozgrywki", tryb: "modal" },
  { key: "puchar", ikona: "🏆", nazwa: "Puchar", opis: "Drabinka i wyniki pucharów", grupa: "Rozgrywki", tryb: "inline" },
  { key: "europa", ikona: "⭐", nazwa: "Puchary europejskie", opis: "Grupy, drabinki i polskie kluby", grupa: "Rozgrywki", tryb: "modal" },
  { key: "reprezentacje", ikona: "🇵🇱", nazwa: "Reprezentacje", opis: "Kadry od A do U-15: terminarz, powołani", grupa: "Rozgrywki", tryb: "inline" },
  { key: "przepisy", ikona: "⚖️", nazwa: "Przepisy i regulaminy", opis: "Okna, kartki, młodzieżowiec, awanse", grupa: "Rozgrywki", tryb: "inline" },
  { key: "zwiazek", ikona: "📜", nazwa: "Sprawy związkowe", opis: "Decyzje związku, uprawnienia, licencje", grupa: "Rozgrywki", tryb: "inline" },
  { key: "wydzial", ikona: "🟨", nazwa: "Wydział gier", opis: "Kartki, pauzy, kary i sprawy dyscyplinarne", grupa: "Rozgrywki", tryb: "inline" },
  { key: "pucharyKraju", ikona: "🥇", nazwa: "Puchary kraju", opis: "Puchar Polski i puchary ZPN", grupa: "Rozgrywki", tryb: "modal" },
  { key: "mapa", ikona: "🗺", nazwa: "Mapa województwa", opis: "Kluby regionu, derby i odległości", grupa: "Rozgrywki", tryb: "inline" },
  { key: "dyscyplina", ikona: "⚖", nazwa: "Wydział dyscypliny", opis: "Kary, zawieszenia i sprawy przed komisją", grupa: "Rozgrywki", tryb: "inline" },
  { key: "extranet", ikona: "🪪", nazwa: "Extranet", opis: "Karta zawodnika, badania, uprawnienia", grupa: "Rozgrywki", tryb: "inline" },
  { key: "klub", ikona: "🏟", nazwa: "Mój klub", opis: "Stadion, kadra, historia klubu", grupa: "Klub", tryb: "modal" },
  { key: "stadion", ikona: "🏟", nazwa: "Stadion 3D", opis: "Obiekt, trybuny, oświetlenie", grupa: "Klub", tryb: "inline" },
  { key: "baza", ikona: "🏋", nazwa: "Ośrodek treningowy", opis: "Boiska i zaplecze, gdzie trenujesz", grupa: "Klub", tryb: "inline" },
  { key: "murawa", ikona: "🌱", nazwa: "Murawa", opis: "Stan boiska, na którym grasz", grupa: "Klub", tryb: "inline" },
  { key: "sztab", ikona: "🧰", nazwa: "Sztab", opis: "Trenerzy, fizjoterapeuci, lekarz", grupa: "Klub", tryb: "modal" },
  { key: "trener", ikona: "🧑‍🏫", nazwa: "Profil trenera", opis: "Styl, charakter i kariera trenera", grupa: "Klub", tryb: "modal" },
  { key: "zycie", ikona: "👥", nazwa: "Życie klubu", opis: "Ludzie klubu i wydarzenia", grupa: "Klub", tryb: "inline" },
  { key: "rezerwy", ikona: "🔁", nazwa: "Rezerwy", opis: "Drugi zespół klubu", grupa: "Klub", tryb: "inline" },
  { key: "historiaTr", ikona: "🔄", nazwa: "Historia transferów", opis: "Kto przyszedł, kto odszedł", grupa: "Klub", tryb: "inline" },
  { key: "muzeum", ikona: "🏛", nazwa: "Muzeum klubu", opis: "Legendy, trofea, numery", grupa: "Klub", tryb: "modal" },
  { key: "rezyser", ikona: "🎬", nazwa: "Wokół klubu", opis: "Sprawy i afery, o których się mówi", grupa: "Klub", tryb: "inline" },
  { key: "akademia", ikona: "🎓", nazwa: "Akademia", opis: "Rocznik U-17 i U-19, wychowankowie", grupa: "Klub", tryb: "modal" },
  { key: "dniKlubu", ikona: "🎉", nazwa: "Dni klubu", opis: "Święta klubu, rocznice i wydarzenia", grupa: "Klub", tryb: "inline" },
  { key: "stroje", ikona: "🎽", nazwa: "Stroje", opis: "Komplety meczowe drużyny", grupa: "Klub", tryb: "inline" },
  { key: "zdjecia", ikona: "📸", nazwa: "Zdjęcia drużyny", opis: "Galeria — jedno na sezon", grupa: "Klub", tryb: "modal" },
  { key: "karty", ikona: "🃏", nazwa: "Album kart", opis: "Karty kadry i karty specjalne", grupa: "Klub", tryb: "inline" },
  { key: "galeriaSlaw", ikona: "🌟", nazwa: "Galeria Sław i okolica", opis: "Galeria Sław, rekordy, plebiscyty, media i wydarzenia w mieście", grupa: "Klub", tryb: "inline" },
  { key: "serwis", ikona: "📰", nazwa: "Wiadomości z kraju", opis: "Serwis, prasa lokalna i kibice", grupa: "Media", tryb: "inline" },
  { key: "prasa", ikona: "🗞", nazwa: "Prasa i kibice", opis: "Nagłówki gazet i nastroje trybun", grupa: "Media", tryb: "inline" },
  { key: "kibicownik", ikona: "📱", nazwa: "Kibicownik", opis: "Media społecznościowe kibiców", grupa: "Media", tryb: "inline" },
  { key: "plotki", ikona: "🗞", nazwa: "Giełda plotek", opis: "Plotki transferowe", grupa: "Media", tryb: "inline" },
  { key: "konferencja", ikona: "🎤", nazwa: "Konferencja prasowa", opis: "Co trener powiedział mediom", grupa: "Media", tryb: "inline" },
  { key: "podsumowanie", ikona: "📺", nazwa: "Podsumowanie sezonu", opis: "Plansze sezonu ligi", grupa: "Media", tryb: "inline" },
  { key: "encyklopedia", ikona: "📚", nazwa: "Encyklopedia", opis: "Historia polskiej piłki, rekordy", grupa: "Media", tryb: "modal" },
  { key: "autorzy", ikona: "📷", nazwa: "Licencje i autorzy zdjęć", opis: "Zdjęcia i mapy na wolnych licencjach", grupa: "Media", tryb: "modal" },
  { key: "muzyka", ikona: "🎧", nazwa: "Muzyka i dźwięk", opis: "Soundtrack, głośność, dźwięk meczu", grupa: "Ustawienia", tryb: "ustawienia" },
  { key: "glosy", ikona: "🎙", nazwa: "Głosy", opis: "Głosy postaci i komentatora", grupa: "Media", tryb: "inline" },
  { key: "grafika", ikona: "🎨", nazwa: "Grafika", opis: "3D, lekka grafika, motyw w barwach klubu", grupa: "Ustawienia", tryb: "ustawienia" },
  { key: "zapis", ikona: "💾", nazwa: "Zapisz jako…", opis: "Slot, nowy zapis albo plik", grupa: "Ustawienia", tryb: "ustawienia" },
];
const GRUPY = ["Rozgrywki", "Klub", "Media", "Ustawienia"];
const KOLOR: Record<string, string> = { Rozgrywki: "#5aa9ff", Klub: "#ffce47", Media: "#1ee68f", Ustawienia: "#c58bff" };

/** Kopia stanu do ekranów menedżera otwieranych z kariery zawodnika — kliknięcia w nich nie zmieniają gry. */
export function kopiaDoOdczytu(s: StanGry): StanGry {
  try { return structuredClone(s); } catch { return JSON.parse(JSON.stringify(s)) as StanGry; }
}

const BANER = "Podgląd — tylko do odczytu. Decyzje klubu podejmują trener i zarząd; nic, co tu klikniesz, nie zmienia Twojej kariery.";
function BanerOdczytu() {
  return (
    <View accessibilityRole="text" style={{ marginHorizontal: 12, marginTop: 8, marginBottom: 4, padding: 10, borderRadius: 12, borderWidth: 1, borderColor: "rgba(90,169,255,0.5)", backgroundColor: "rgba(90,169,255,0.12)" }}>
      <Text style={[st.maly, { color: "#cfe3ff", fontWeight: "700" }]}>👁 {BANER}</Text>
    </View>
  );
}

/** `zawodnik` — perspektywa kalendarza zawodnika: kalendarz miesiąca działa na prawdziwym stanie (jak w zakładce „Kalendarz”),
 *  bo jedyna akcja w nim to plan zajęć dodatkowych zawodnika. */
export function SwiatZawodnika({ s, zawodnik }: { s: StanGry; zawodnik?: PerspektywaZawodnika }) {
  const [otw, setOtw] = useState<string | null>(null);
  const [kopia, setKopia] = useState<StanGry | null>(null);
  const [zapis, setZapis] = useState(false);
  const nic = () => {};
  const otworz = (w: Wpis) => {
    if (w.key === "zapis") { setZapis(true); return; }
    setKopia(w.tryb === "ustawienia" ? null : kopiaDoOdczytu(s)); setOtw(w.key);
  };
  const zamknij = () => { setOtw(null); setKopia(null); };
  const wpis = WPISY_SWIATA.find((w) => w.key === otw);
  const klub = s.kluby[s.mojKlub];
  const o = kopia; // ekrany klubu i rozgrywek widzą tylko kopię
  const pelny = wpis && wpis.tryb !== "modal";
  return (
    <View>
      <BanerOdczytu />
      <SiatkaDzialow dzialy={WPISY_SWIATA} grupy={GRUPY} kolory={KOLOR} na={otworz} /> {/* ta sama siatka działów co hub „Więcej” menedżera */}
      <ZapiszGre s={s} otwarte={zapis} onClose={() => setZapis(false)} />

      {/* ekrany pełnoekranowe (jak „inline” w hubie menedżera) */}
      <Modal visible={!!pelny} animationType="slide" onRequestClose={zamknij} transparent={false}>
        {wpis && pelny ? (
          <View style={[st.ekran, { flex: 1 }]}>
            <BelkaEkranu tytul={wpis.nazwa} ikona={wpis.ikona} podtytul={wpis.opis} nadtytul={wpis.tryb === "ustawienia" ? "Ustawienia" : "Świat · podgląd"} onWstecz={zamknij}
              barwy={paletaKlubu(klub?.nazwa ?? "")} znak={klub ? <Herb klub={klub} rozmiar={36} /> : undefined} />
            {wpis.tryb !== "ustawienia" ? <BanerOdczytu /> : null}
            <View style={{ flex: 1 }}>
              {o && otw === "puchar" && <PucharEkran s={o} odswiez={nic} />}
              {o && otw === "reprezentacje" && <EkranReprezentacji s={o} odswiez={nic} />}
              {o && otw === "przepisy" && <PrzepisyPzpn s={o} odswiez={nic} />}
              {o && otw === "szukaj" && <Wyszukiwarka s={o} odswiez={nic} />}
              {o && otw === "zwiazek" && <SprawyZwiazkowe s={o} odswiez={nic} />}
              {o && otw === "wydzial" && <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 40 }}><WydzialGier s={o} odswiez={nic} /><WydzialDyscypliny s={o} odswiez={nic} /></ScrollView>}
              {o && otw === "mapa" && <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 40 }}><MapaWojewodztwa s={o} odswiez={nic} /></ScrollView>}
              {o && otw === "dyscyplina" && <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 40 }}><WydzialDyscypliny s={o} odswiez={nic} /></ScrollView>}
              {o && otw === "dniKlubu" && <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 40 }}><DniKlubu s={o} odswiez={nic} /></ScrollView>}
              {o && otw === "prasa" && <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 40 }}><PrasaKibice s={o} /></ScrollView>}
              {o && otw === "stroje" && <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 40 }}><Stroje s={o} klub={o.kluby[o.mojKlub]} /></ScrollView>}
              {o && otw === "karty" && <View style={{ flex: 1 }}><AlbumKart s={o} /></View>}
              {o && otw === "galeriaSlaw" && <GaleriaKlubu s={o} />}
              {o && otw === "serwis" && <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 40 }}><SerwisKraj s={o} /><PrasaKibice s={o} /><Reprezentacja s={o} /></ScrollView>}
              {o && otw === "extranet" && <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 40 }}><Extranet s={o} odswiez={nic} /></ScrollView>}
              {o && otw === "stadion" && <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 40 }}>{Platform.OS === "web" && grafika3D() ? <Stadion3DWidok s={o} klub={o.kluby[o.mojKlub]} wysokosc={420} /> : <Text style={[st.maly, { margin: 16 }]}>Widok 3D stadionu jest dostępny w wersji przeglądarkowej z grafiką 3D.</Text>}</ScrollView>}
              {o && otw === "baza" && <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 40 }}>{Platform.OS === "web" && grafika3D() ? <BazaTreningowa3D s={o} klub={o.kluby[o.mojKlub]} wysokosc={380} /> : null}<LegendaBazy klub={o.kluby[o.mojKlub]} /></ScrollView>}
              {o && otw === "murawa" && <Murawa s={o} odswiez={nic} />}
              {o && otw === "zycie" && <ZycieKlubu s={o} odswiez={nic} />}
              {o && otw === "rezerwy" && <EkranRezerw s={o} odswiez={nic} />}
              {o && otw === "historiaTr" && <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 40 }}><HistoriaTransferow s={o} klub={o.kluby[o.mojKlub]} /></ScrollView>}
              {o && otw === "rezyser" && <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 40 }}><DecyzjeRezysera s={o} odswiez={nic} /></ScrollView>}
              {o && otw === "kibicownik" && <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 40 }}><Spolecznosc s={o} /></ScrollView>}
              {o && otw === "plotki" && <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 40 }}><GieldaPlotek s={o} /></ScrollView>}
              {o && otw === "konferencja" && (o.konferencja ? <KonferencjaEkran s={o} odswiez={nic} /> : <Text style={[st.maly, { margin: 16 }]}>Konferencja prasowa odbywa się po meczu — trener odpowiada na pytania dziennikarzy.</Text>)}
              {o && otw === "podsumowanie" && <PodsumowanieSezonu s={o} onZamknij={zamknij} />}
              {o && otw === "glosy" && <GeneratorGlosow s={o} odswiez={nic} />}
              {otw === "muzyka" && <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 40 }}><Odtwarzacz /><UstawieniaDzwieku /></ScrollView>}
              {otw === "grafika" && <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 40 }}>{Platform.OS === "web" ? <UstawieniaGrafiki klub={klub} /> : <Text style={[st.maly, { margin: 16 }]}>Ustawienia grafiki są dostępne w wersji przeglądarkowej.</Text>}</ScrollView>}
            </View>
          </View>
        ) : null}
      </Modal>

      {/* ekrany z własnym oknem (jak „modal” w hubie menedżera) — na kopii stanu */}
      {o ? <>
        <PrzegladLig s={o} widoczny={otw === "ligi"} onClose={zamknij} odswiez={nic} />
        <KalendarzMiesiac s={zawodnik ? s : o} widoczny={otw === "kalendarz"} onClose={zamknij} zawodnik={zawodnik} />
        <EuropejskiePuchary s={o} widoczny={otw === "europa"} onClose={zamknij} />
        <WidokKlubu s={o} klubId={otw === "klub" ? o.mojKlub : null} onClose={zamknij} odswiez={nic} />
        <Akademia s={o} widoczny={otw === "akademia"} onClose={zamknij} odswiez={nic} />
        <GaleriaZdjec s={o} widoczny={otw === "zdjecia"} onClose={zamknij} />
        <PucharyKraju s={o} widoczny={otw === "pucharyKraju"} onClose={zamknij} />
        <Sztab s={o} widoczny={otw === "sztab"} onClose={zamknij} odswiez={nic} />
        <ProfilTrenera s={o} widoczny={otw === "trener"} onClose={zamknij} odswiez={nic} />
        <Muzeum s={o} widoczny={otw === "muzeum"} onClose={zamknij} odswiez={nic} />
      </> : null}
      <Encyklopedia widoczny={otw === "encyklopedia"} onClose={zamknij} />
      <AutorzyZdjec widoczny={otw === "autorzy"} onClose={zamknij} />
    </View>
  );
}
