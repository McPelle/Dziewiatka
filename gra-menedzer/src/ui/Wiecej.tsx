import { Odtwarzacz } from "./Odtwarzacz";
import { UstawieniaDzwieku } from "./dzwiek/UstawieniaDzwieku";
import { postarzanieZdjec, ustawPostarzanieZdjec } from "../engine/generatorStarzenia"; // generator starzenia: opcja dla osób ze zdjęciem
import { HistoriaTransferow } from "./HistoriaTransferow";
import { useEffect, useRef, useState } from "react";
import { Osiagniecia } from "./Osiagniecia";
import { PanelTrudnosci } from "./trudnosc/WyborTrudnosci";
import { MapaWojewodztwa } from "./MapaWojewodztwa";
import { SerwisKraj } from "./SerwisKraj";
import { DniKlubu } from "./DniKlubu";
import { motywKlubu, paletaKlubu, ustawMotywKlubu, ustawZnakWodny, zastosujMotyw, znakWodny, akcentA } from "./motyw";
import { BelkaEkranu } from "./ds/naglowki";
import { WejscieStrony } from "./ds/przejscia";
import { tekstWersji, wersjaGry } from "./wersja"; // numer wersji w Ustawieniach (Grafika) // #1013: przejście przy otwarciu podstrony i powrocie do kafli
import { Herb } from "./Herb";
import { SklepKibica } from "./sklepKibica/SklepKibica";
import { Dziennik } from "./Dziennik";
import { KarieraTrenera, Muzeum } from "./leniwe/trojwymiar"; // ekrany z 3D ładowane przy pierwszym otwarciu
import { GaleriaZdjec, przygotujZdjecieDruzyny } from "./ZdjecieDruzyny";
import { AlbumKart } from "./AlbumKart";
import { GaleriaKlubu } from "./smaczki/GaleriaKlubu"; // 2.0.6: Galeria Sław, rekordy, plebiscyty i okolica (wspólne z kariera zawodnika)
import { WydzialGier } from "./WydzialGier";
import { WydzialDyscypliny } from "./WydzialDyscypliny";
import { GraWieloosobowa } from "./GraWieloosobowa";
import { Platform, Pressable, ScrollView, Text, View } from "react-native";
import { ProfilZawodnika } from "./ProfilZawodnika";
import type { Klub, StanGry } from "../engine/types";
import { ZapiszGre } from "./ZapiszGre";
import { liczbaGlosow } from "./three/glos";
import { lekkaGrafika } from "./leniwe/grafika";
import { Reprezentacja } from "./Reprezentacja";
import { PrasaKibice } from "./ZywySwiat";
import { zapiszSlot } from "./zapis";
import { Finanse } from "./Finanse";
import { Sztab } from "./Sztab";
import { Trening } from "./Trening";
import { Akademia } from "./Akademia";
import { WidokKlubu } from "./WidokKlubu";
import { Sponsorzy } from "./Sponsorzy";
import { InfoSekcjiRezerw } from "./rezerwy/EkranRezerw"; // rezerwy = sekcja klubu: sponsorzy i sklep klubu-matki
import { graczTrenerRezerw } from "../engine/rezerwyKlubu/matka";
import { Stroje } from "./Stroje";
import { PucharEkran } from "./PucharEkran";
import { PrzegladLig } from "./PrzegladLig";
import { Encyklopedia } from "./Encyklopedia";
import { AutorzyZdjec } from "./AutorzyZdjec";
import { ZycieKlubu } from "./ZycieKlubu";
import { SprawyZwiazkowe } from "./SprawyZwiazkowe";
import { CZCIONKA, cien, G, K, st, szklo3D, web } from "./styl";
import { M } from "./motyw";
import { KafelIkony } from "./Ikona";
import { leniwy } from "./leniwe/leniwy";
import { useUklad } from "./ds/responsywnosc";
import { NaglowekZakladki, TytulSekcji, kwotaSkrot } from "./ds/ekrany";
import { Ikona } from "./Ikona";
import { kaskada } from "./ds/ruch";
// Reprezentacje: kawałek ładowany przy pierwszym otwarciu (generatorReprezentacji + ekran)
const EkranReprezentacji = leniwy(() => import("./reprezentacje/EkranReprezentacji").then((m) => m.EkranReprezentacji));
// Głosy gry i generator głosów (ui/glosy) — kawałek ładowany przy pierwszym otwarciu
const GeneratorGlosow = leniwy(() => import("./glosy/GeneratorGlosow").then((m) => m.GeneratorGlosow));
// Przepisy i regulaminy PZPN/ZPN (engine/przepisyPzpn) — kawałek ładowany przy pierwszym otwarciu
const PrzepisyPzpn = leniwy(() => import("./przepisy/PrzepisyPzpn").then((m) => m.PrzepisyPzpn));
// Murawa (engine/murawa): koszenie i wzory, pielęgnacja, podgrzewanie, licencja — kawałek ładowany przy pierwszym otwarciu
const Murawa = leniwy(() => import("./murawa/Murawa").then((m) => m.Murawa));

// Hub „Więcej” — pełne menu wszystkich działów klubu. Karty pogrupowane, z ikoną i krótkim opisem.
type Tryb = "modal" | "inline";
type Wpis = { key: string; ikona: string; nazwa: string; opis: string; grupa: string; tryb: Tryb };

const WPISY: Wpis[] = [
  { key: "trening", ikona: "🏃", nazwa: "Trening", opis: "Plan, fokus i intensywność", grupa: "Zespół", tryb: "modal" },
  { key: "akademia", ikona: "🎓", nazwa: "Akademia", opis: "Młodzież i wychowankowie", grupa: "Zespół", tryb: "modal" },
  { key: "sztab", ikona: "🧰", nazwa: "Sztab", opis: "Asystenci i specjaliści", grupa: "Zespół", tryb: "modal" },
  { key: "stroje", ikona: "🎽", nazwa: "Stroje", opis: "Barwy i komplety meczowe", grupa: "Zespół", tryb: "inline" },
  { key: "finanse", ikona: "💰", nazwa: "Finanse", opis: "Budżet, wpływy i koszty", grupa: "Klub", tryb: "modal" },
  { key: "muzyka", ikona: "🎧", nazwa: "Muzyka", opis: "Soundtrack, głośność i dźwięk meczu", grupa: "Klub", tryb: "inline" },
  { key: "glosy", ikona: "🎙", nazwa: "Głosy", opis: "Polskie głosy postaci, generator głosów, głos Twojego trenera", grupa: "Klub", tryb: "inline" },
  { key: "historiaTr", ikona: "🔄", nazwa: "Historia transferów", opis: "Przyszli i odeszli — sezon po sezonie", grupa: "Klub", tryb: "inline" },
  { key: "zycie", ikona: "👥", nazwa: "Życie klubu", opis: "Ludzie, sprawy dnia, zebrania i decyzje", grupa: "Klub", tryb: "inline" },
  { key: "zwiazek", ikona: "📜", nazwa: "Sprawy związkowe", opis: "Decyzje, młodzieżowiec, obywatelstwa, licencje akademii, przepisy", grupa: "Klub", tryb: "inline" },
  { key: "sponsorzy", ikona: "🤝", nazwa: "Sponsorzy", opis: "Umowy, patroni i naming", grupa: "Klub", tryb: "inline" },
  { key: "murawa", ikona: "🌱", nazwa: "Murawa", opis: "Koszenie i wzory, pielęgnacja, podgrzewanie, greenkeeper, licencja boiska", grupa: "Klub", tryb: "inline" },
  { key: "sklep", ikona: "🛍", nazwa: "Sklep kibica", opis: "Koszulki, szaliki, gadżety, magazyn, akcje i sprzedaż", grupa: "Klub", tryb: "inline" },
  { key: "karty", ikona: "🃏", nazwa: "Album kart", opis: "Karty kadry i karty specjalne", grupa: "Zespół", tryb: "inline" },
  { key: "dziennik", ikona: "📖", nazwa: "Dziennik kariery", opis: "Najważniejsze chwile trenera", grupa: "Klub", tryb: "modal" },
  { key: "muzeum", ikona: "🏛", nazwa: "Muzeum klubu", opis: "Legendy, trofea, numery", grupa: "Klub", tryb: "modal" },
  { key: "galeriaSlaw", ikona: "🌟", nazwa: "Galeria Sław i okolica", opis: "Galeria Sław, rekordy klubu, plebiscyty, lokalne media, wydarzenia w mieście", grupa: "Klub", tryb: "inline" },
  { key: "zdjecia", ikona: "📸", nazwa: "Zdjęcia drużyny", opis: "Galeria — jedno na sezon", grupa: "Zespół", tryb: "modal" },
  { key: "klub", ikona: "🏟", nazwa: "Mój klub", opis: "Stadion, infrastruktura, dane", grupa: "Klub", tryb: "modal" },
  { key: "kariera", ikona: "📈", nazwa: "Kariera trenera", opis: "Historia, trofea i licencja", grupa: "Klub", tryb: "modal" },
  { key: "wieluGraczy", ikona: "👥", nazwa: "Gra wieloosobowa", opis: "Kilku menedżerów na jednym urządzeniu — na zmianę", grupa: "Rozgrywki", tryb: "inline" },
  { key: "puchar", ikona: "🏆", nazwa: "Puchar", opis: "Drabinka i wyniki pucharów", grupa: "Rozgrywki", tryb: "inline" },
  { key: "przepisy", ikona: "⚖️", nazwa: "Przepisy i regulaminy", opis: "Licencja, awanse i spadki, okna, wypożyczenia, cennik meczu, kartki", grupa: "Rozgrywki", tryb: "inline" },
  { key: "reprezentacje", ikona: "🇵🇱", nazwa: "Reprezentacje", opis: "Kadry PZPN od A do U-15: terminarz, tabele, powołani, ranking FIFA", grupa: "Rozgrywki", tryb: "inline" },
  { key: "ligi", ikona: "🌍", nazwa: "Wszystkie ligi", opis: "Każda liga, klub i zawodnik", grupa: "Rozgrywki", tryb: "modal" },
  { key: "encyklopedia", ikona: "📚", nazwa: "Encyklopedia", opis: "Historia polskiej piłki, kadra, rekordy", grupa: "Rozgrywki", tryb: "modal" },
  { key: "autorzy", ikona: "📷", nazwa: "Licencje i autorzy zdjęć", opis: "Zdjęcia i mapy na wolnych licencjach — autorzy i warunki licencji", grupa: "Rozgrywki", tryb: "modal" },
];
const GRUPY = ["Zespół", "Klub", "Rozgrywki"];

// kolor akcentu grup kafelków (jak sekcje menu w grach konsolowych)
const KOLOR_GRUPY: Record<string, string> = { "Zespół": "#1ee68f", "Klub": "#ffce47", "Rozgrywki": "#5aa9ff" };
export function Wiecej({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const [otw, setOtw] = useState<string | null>(null);
  const u = useUklad(); const szerKafla = `${100 / (u.typ === "telefon" ? 2 : u.szer - u.szerMenu >= 900 ? 4 : 3)}%`; // kafle Centrum klubu: 2 / 3 / 4 w rzędzie (ds/responsywnosc)
  useEffect(() => przygotujZdjecieDruzyny(s), [s.mojKlub, s.sezon]); // eslint-disable-line react-hooks/exhaustive-deps -- zdjęcie drużyny 3D gotowe w tle (okno otwiera się od razu)
  const [oknoZapisu, setOknoZapisu] = useState(false);
  const [profil, setProfil] = useState<string | null>(null);
  // baner informacji zwrotnej w motywie (zamiast blokującego window.alert)
  const [info, setInfo] = useState<{ t: string; blad?: boolean } | null>(null);
  const pokazInfo = (t: string, blad?: boolean) => { setInfo({ t, blad }); setTimeout(() => setInfo((x) => (x?.t === t ? null : x)), 3500); };
  const wrocil = useRef(false); // powrót z podstrony „inline” → kafle wjeżdżają z lewej (przy wejściu w zakładkę przeciera już przejście zakładek)
  const zamknij = () => { wrocil.current = !!(otw && WPISY.find((w) => w.key === otw)?.tryb === "inline"); setOtw(null); };

  // Ekran pełnoekranowy dla widoków typu „inline” (Sponsorzy, Stroje, Puchar) z paskiem powrotu.
  const inlineOtwarte = otw && WPISY.find((w) => w.key === otw)?.tryb === "inline" ? otw : null;
  if (inlineOtwarte) {
    const wpis = WPISY.find((w) => w.key === inlineOtwarte)!;
    return (
      <WejscieStrony klucz={inlineOtwarte} kierunek={1} akcent={motywKlubu() ? M.akcent : K.akcent} akcent2={motywKlubu() ? M.akcent2 : "#ffffff"}>
      <View style={st.ekran}>
        {/* wspólny renderer nagłówków (ds/naglowki) w barwach klubu — ten sam język co kurtyna przejść i belki poza karierą */}
        <BelkaEkranu wewnatrz tytul={wpis.nazwa} ikona={wpis.ikona} podtytul={wpis.opis} nadtytul={s.kluby[s.mojKlub]?.nazwa ?? "Centrum klubu"} onWstecz={zamknij}
          barwy={motywKlubu() ? paletaKlubu(s.kluby[s.mojKlub]?.nazwa ?? "") : undefined} znak={s.kluby[s.mojKlub] ? <Herb klub={s.kluby[s.mojKlub]} rozmiar={36} /> : undefined} />
        <View style={{ flex: 1 }}>
          {inlineOtwarte === "muzyka" && <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 40 }}><Odtwarzacz /><UstawieniaDzwieku /></ScrollView>}
          {inlineOtwarte === "historiaTr" && <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 40 }}><HistoriaTransferow s={s} klub={s.kluby[s.mojKlub]} /></ScrollView>}
          {inlineOtwarte === "sponsorzy" && <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 40 }}>{graczTrenerRezerw(s) ? <InfoSekcjiRezerw s={s} rodzaj="sponsorzy" /> : <Sponsorzy s={s} odswiez={odswiez} />}</ScrollView>}
          {inlineOtwarte === "sklep" && <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 40 }}>{graczTrenerRezerw(s) ? <InfoSekcjiRezerw s={s} rodzaj="sklep" /> : <SklepKibica s={s} odswiez={odswiez} />}</ScrollView>}
          {inlineOtwarte === "karty" && <View style={{ flex: 1 }}><AlbumKart s={s} /></View>}
          {inlineOtwarte === "galeriaSlaw" && <GaleriaKlubu s={s} />}
          {inlineOtwarte === "stroje" && <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 40 }}><Stroje s={s} klub={s.kluby[s.mojKlub]} /></ScrollView>}
          {inlineOtwarte === "puchar" && <PucharEkran s={s} odswiez={odswiez} />}
          {inlineOtwarte === "zycie" && <ZycieKlubu s={s} odswiez={odswiez} />}
          {inlineOtwarte === "zwiazek" && <SprawyZwiazkowe s={s} odswiez={odswiez} />}
          {inlineOtwarte === "reprezentacje" && <EkranReprezentacji s={s} odswiez={odswiez} />}
          {inlineOtwarte === "glosy" && <GeneratorGlosow s={s} odswiez={odswiez} />}
          {inlineOtwarte === "przepisy" && <PrzepisyPzpn s={s} odswiez={odswiez} />}
          {inlineOtwarte === "murawa" && <Murawa s={s} odswiez={odswiez} />}
          {inlineOtwarte === "wieluGraczy" && <GraWieloosobowa s={s} odswiez={odswiez} />}
        </View>
      </View>
      </WejscieStrony>
    );
  }

  const klub = s.kluby[s.mojKlub];
  const animKafle = wrocil.current; wrocil.current = false;
  return (
    <WejscieStrony klucz="kafle" kierunek={-1} animuj={animKafle} akcent={motywKlubu() ? M.akcent : K.akcent} akcent2={motywKlubu() ? M.akcent2 : "#ffffff"}>
    <View style={st.ekran}>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        {/* belka ekranu w barwach klubu — ten sam klocek co zakładki kariery (ds/ekrany NaglowekZakladki, etap 3) */}
        <NaglowekZakladki nadtytul="Centrum klubu" tytul={klub.nazwa} podtytul="Wszystkie działy w jednym miejscu" znak={<Herb klub={klub} rozmiar={44} />}
          statystyki={[
            { e: "Działy", v: WPISY.length },
            { e: "Kasa", v: kwotaSkrot(klub.kasa), kolor: klub.kasa < 0 ? K.czerwony : K.zielony },
            { e: "Sezon", v: `${s.sezon}/${String((s.sezon + 1) % 100).padStart(2, "0")}` },
          ]} />
        <View style={{ flexDirection: "row", gap: 8, marginHorizontal: 12, marginTop: 10 }}>
          <Pressable
            onPress={async () => {
              try { const m = await zapiszSlot(s); pokazInfo(`✓ Zapisano: ${m.nazwa} · sezon ${m.sezon}`); }
              catch (e) { pokazInfo(e instanceof Error ? e.message : "Nie udało się zapisać.", true); }
            }}
            style={({ pressed }) => [st.przyciskDrugi, { flex: 1, marginHorizontal: 0, marginTop: 0, marginBottom: 0, borderColor: akcentA(0.55), opacity: pressed ? 0.9 : 1 }]}
          >
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 }}><Ikona nazwa="blyskawica" rozmiar={16} kolor={M.akcent} /><Text style={st.przyciskDrugiTekst}>Szybki zapis</Text></View>
            <Text style={{ color: K.szary, fontSize: 11, textAlign: "center", fontFamily: CZCIONKA }}>{s.slotId ? "nadpisuje zapis tej kariery" : "tworzy zapis tej kariery"}</Text>
          </Pressable>
          <Pressable
            onPress={() => setOknoZapisu(true)}
            style={({ pressed }) => [{ flex: 1, backgroundColor: M.akcent, borderRadius: 14, paddingVertical: 14, alignItems: "center", justifyContent: "center", opacity: pressed ? 0.9 : 1, ...cien, ...web({ backgroundImage: G.zloto, boxShadow: "0 4px 0 #9c6a07, 0 10px 18px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.7)", transform: pressed ? "translateY(3px)" : "none" }) }]}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}><Ikona nazwa="dyskietka" rozmiar={17} kolor={K.naZlocie} /><Text style={{ color: K.naZlocie, fontSize: 15, fontWeight: "900", fontFamily: CZCIONKA }}>Zapisz jako…</Text></View>
            <Text style={{ color: K.naZlocie, fontSize: 10.5, fontFamily: CZCIONKA }}>wybierz slot / nowy / plik</Text>
          </Pressable>
        </View>
        {info && <View style={{ marginHorizontal: 12, marginTop: 8, padding: 10, borderRadius: 12, borderWidth: 1, borderColor: info.blad ? K.czerwony : K.zielony, backgroundColor: info.blad ? "rgba(255,100,112,0.12)" : "rgba(63,212,127,0.12)" }}>
          <Text style={[st.maly, { color: info.blad ? K.czerwony : K.zielony, fontWeight: "700" }]}>{info.t}</Text>
        </View>}
        <ZapiszGre s={s} otwarte={oknoZapisu} onClose={() => setOknoZapisu(false)} />
        {GRUPY.map((grupa) => (
          <View key={grupa} style={{ marginTop: 14 }}>
            <TytulSekcji tytul={grupa} kolor={KOLOR_GRUPY[grupa]} licznik={WPISY.filter((w) => w.grupa === grupa).length} styl={{ marginTop: 0, marginBottom: 8 }} />
            <View style={{ flexDirection: "row", flexWrap: "wrap", paddingHorizontal: 8 }}>
              {WPISY.filter((w) => w.grupa === grupa).map((w, i) => (
                <View key={w.key} style={{ width: szerKafla as unknown as number, padding: 4, ...kaskada(i, 30) }}>
                  <Pressable
                    onPress={() => setOtw(w.key)} accessibilityRole="button" accessibilityLabel={`${w.nazwa}: ${w.opis}`}
                    style={({ pressed }) => [{
                      backgroundColor: K.karta, borderRadius: 16, padding: 14, borderWidth: 1, borderColor: K.linia, borderTopWidth: 3, borderTopColor: KOLOR_GRUPY[grupa] ?? K.akcent2,
                      minHeight: 112, ...cien, transform: [{ translateY: pressed ? 3 : 0 }],
                      ...web({ backgroundColor: "rgba(16,27,42,0.84)", backgroundImage: `linear-gradient(160deg, ${(KOLOR_GRUPY[grupa] ?? "#1ee68f")}26 0%, rgba(255,255,255,0.03) 45%, rgba(10,16,26,0.4) 100%)`, boxShadow: pressed ? "0 1px 0 rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.08)" : "0 4px 0 rgba(0,0,0,0.45), 0 10px 20px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.10)" }),
                    }]}
                  >
                    <View style={{ marginBottom: 10, alignSelf: "flex-start" }}><KafelIkony znak={w.ikona} kolor={KOLOR_GRUPY[grupa] ?? M.akcent} /></View>
                    <Text style={{ color: K.tekst, fontSize: 15.5, fontWeight: "800", fontFamily: CZCIONKA }}>{w.nazwa}</Text>
                    <Text style={{ color: K.szary, fontSize: 12, marginTop: 2, fontFamily: CZCIONKA }}>{w.opis}</Text>
                  </Pressable>
                </View>
              ))}
            </View>
          </View>
        ))}
        {/* widżety klubu pod kafelkami działów — menu zaczyna się od razu pod zapisem */}
        <TytulSekcji tytul="Klub i otoczenie" styl={{ marginTop: 20 }} />
        <PanelTrudnosci s={s} odswiez={odswiez} />
        <Osiagniecia s={s} odswiez={odswiez} />
        <MapaWojewodztwa s={s} odswiez={odswiez} />
        <WydzialGier s={s} odswiez={odswiez} />
        <WydzialDyscypliny s={s} odswiez={odswiez} />
        <SerwisKraj s={s} />
        <DniKlubu s={s} odswiez={odswiez} />
        <PrasaKibice s={s} />
        <Reprezentacja s={s} />
        {Platform.OS === "web" && <UstawieniaGrafiki klub={s.kluby[s.mojKlub]} />}
        <Text style={{ color: K.szary, fontSize: 11, textAlign: "center", marginTop: 20, opacity: 0.7, fontFamily: CZCIONKA }}>
          Dziewiątka · © {new Date().getFullYear()} McPelle. All rights reserved.
        </Text>
      </ScrollView>

      {/* Widoki typu „modal” renderują własne okno sterowane widocznością. */}
      <Finanse s={s} widoczny={otw === "finanse"} onClose={zamknij} />
      <Dziennik s={s} widoczny={otw === "dziennik"} onClose={zamknij} />
      <Muzeum s={s} widoczny={otw === "muzeum"} onClose={zamknij} odswiez={odswiez} />
      <GaleriaZdjec s={s} widoczny={otw === "zdjecia"} onClose={zamknij} odswiez={odswiez} />
      <Sztab s={s} widoczny={otw === "sztab"} onClose={zamknij} odswiez={odswiez} />
      <Trening s={s} widoczny={otw === "trening"} onClose={zamknij} odswiez={odswiez} otworzProfil={(id) => { setOtw(null); setProfil(id); }} />
      <ProfilZawodnika s={s} zawodnikId={profil} onClose={() => { setProfil(null); setOtw("trening"); }} odswiez={odswiez} />
      <Akademia s={s} widoczny={otw === "akademia"} onClose={zamknij} odswiez={odswiez} />
      <KarieraTrenera s={s} widoczny={otw === "kariera"} onClose={zamknij} odswiez={odswiez} />
      <WidokKlubu s={s} klubId={otw === "klub" ? s.mojKlub : null} onClose={zamknij} odswiez={odswiez} />
      <PrzegladLig s={s} widoczny={otw === "ligi"} onClose={zamknij} odswiez={odswiez} />
      <Encyklopedia widoczny={otw === "encyklopedia"} onClose={zamknij} />
      <AutorzyZdjec widoczny={otw === "autorzy"} onClose={zamknij} />
    </View>
    </WejscieStrony>
  );
}

/** Ustawienia grafiki: 3D (stadion, menu, mecz) i tryb lekki dla słabszych telefonów. */
export function UstawieniaGrafiki({ klub }: { klub?: Klub }) {
  const ls = typeof window !== "undefined" ? window.localStorage : undefined;
  const [g3d, setG3d] = useState(ls?.getItem("dz_3d") !== "0");
  const [lekka, setLekka] = useState(lekkaGrafika());
  const [mot, setMot] = useState(motywKlubu());
  const [wm, setWm] = useState(znakWodny());
  const [animDnia, setAnimDnia] = useState(ls?.getItem("dz_animDnia") !== "0");
  const [postarz, setPostarz] = useState(postarzanieZdjec());
  const Prz = ({ t, opis, on, v }: { t: string; opis: string; on: () => void; v: boolean }) => (
    <Pressable onPress={on} style={[st.wiersz, { paddingVertical: 8, minHeight: 48, borderTopWidth: 1, borderTopColor: K.linia }]}>
      <View style={{ flex: 1 }}><Text style={st.tekst}>{t}</Text><Text style={st.maly}>{opis}</Text></View>
      <View style={{ width: 44, height: 26, borderRadius: 13, backgroundColor: v ? K.zielony : K.karta2, justifyContent: "center", padding: 3 }}><View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: "#fff", alignSelf: v ? "flex-end" : "flex-start" }} /></View>
    </Pressable>
  );
  return (
    <View style={[st.karta, { marginTop: 10 }]}>
      <Text style={st.naglowek}>🎨 Grafika</Text>
      <Prz t="Grafika 3D" opis="Stadion 3D w menu i w zakładce klubu, szatnia w przerwie. Mecz jest zawsze w 3D (na słabszym telefonie z niższą jakością obrazu)." v={g3d} on={() => { const n = !g3d; ls?.setItem("dz_3d", n ? "1" : "0"); setG3d(n); }} />
      <Text style={[st.maly, { marginTop: 8 }]}>🗣 Polskie głosy w tym urządzeniu: {liczbaGlosow().M} męskie, {liczbaGlosow().K} damskie{liczbaGlosow().inne ? `, ${liczbaGlosow().inne} inne` : ""}. Mężczyźni mówią męskim głosem, kobiety damskim; każda postać ma własny ton. Więcej głosów (iPhone): Ustawienia → Dostępność → Treść mówiona → Głosy → Polski — pobierz wszystkie, gra użyje ich sama.</Text>
      <Prz t="Animacja zmiany dnia" opis="Kartka kalendarza po „Dalej” (ok. 1 s). Wyłącz, by przechodzić od razu." v={animDnia} on={() => { const n = !animDnia; ls?.setItem("dz_animDnia", n ? "1" : "0"); setAnimDnia(n); }} />
      <Prz t="Motyw w barwach klubu" opis="W karierze: akcenty, nagłówki, paski, zakładki, przyciski i tło w barwach Twojego klubu (menu gry bez zmian)." v={mot} on={() => { const n = !mot; ustawMotywKlubu(n); setMot(n); zastosujMotyw(klub ?? null); }} />
      <Prz t="Herb w tle (znak wodny)" opis="Duży, delikatny herb klubu w tle ekranów kariery." v={wm} on={() => { const n = !wm; ustawZnakWodny(n); setWm(n); zastosujMotyw(klub ?? null); }} />
      <Prz t="Postarzaj model 3D ze zdjęcia" opis="Osoby z Twoim zdjęciem: model 3D z czasem siwieje i łysieje jak inni, zaczynając od wyglądu ze zdjęcia. Samo zdjęcie się nie zmienia." v={postarz} on={() => { const n = !postarz; ustawPostarzanieZdjec(n); setPostarz(n); }} />
      <Prz t="Lekka grafika" opis={`Szybkie materiały, bez cieni i poświaty — grafika 3D startuje od razu i chodzi płynnie (na iPhonie domyślnie włączona).${ls?.getItem("dz_lekka_auto") === "1" ? " Włączona automatycznie — to urządzenie nie radziło sobie z pełną grafiką." : ""}`} v={lekka} on={() => { const n = !lekka; ls?.setItem("dz_lekka", n ? "1" : "0"); ls?.removeItem("dz_lekka_auto"); setLekka(n); }} />
      <Text style={[st.maly, { marginTop: 10, textAlign: "center", opacity: 0.75 }]}>{tekstWersji()}</Text>
      {wersjaGry().coNowego.length ? <Text style={[st.maly, { marginTop: 4, textAlign: "center", opacity: 0.6 }]}>Co nowego: {wersjaGry().coNowego.join(" · ")}</Text> : null}
    </View>
  );
}
