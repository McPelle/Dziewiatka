// Kreator własnego klubu (2.0.0) — LUSTRO kreatora zawodnika (ui/zawodnik/KreatorZawodnika.tsx), krok po kroku:
//   zawodnik: Start · Klub · Zawodnik · Rejestracja · Twarz · Wygląd   →   klub: Start · Liga · Formalności · Klub · Herb · Wygląd
// Te same klocki (BelkaEkranu, KrokiKreatora, KartaWyboru, PasekKrokow, ListaBledow, ui/kreator/Ramka), ten sam układ
// edytora (podgląd 3D na żywo + oś czasu, gotowe ustawienia, zakładki z suwakami i wyborami, karta wpływu) i ten sam wzór
// zapisu (DNA + wartości → engine/tworzenieKlubu.projektKlubu → OpcjeKlubu → stworzWlasnyKlub). JEDEN komponent dla obu
// trybów: kariera menedżera (NowaGra → „Własny klub”) i kariera zawodnika („Zacznij w swoim klubie”).
import { useMemo, useState } from "react";
import { Image, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { silaKlubu } from "../engine/swiat";
import type { StanGry } from "../engine/types";
import type { OpcjeKlubu } from "../engine/wlasnyKlub";
import { FORMY, NABORY, OBIEKTY, SZTABY, ZAKLADANIE_DOMYSLNE, procesZakladania, trybDolaczenia, type ZakladanieKlubu } from "../engine/zakladanieKlubu";
import { ARCHETYPY, polaKlubu, projektKlubu, walidujKlub, type DaneKlubu } from "../engine/tworzenieKlubu";
import { BelkaEkranu } from "./ds/naglowki";
import { KartaWyboru, KrokiKreatora } from "./ds/ekranyGry";
import { TytulSekcji } from "./ds/ekrany";
import { ODST } from "./ds/tokeny";
import { HerbGenerowany } from "./HerbGen";
import { Herb } from "./Herb";
import { CZCIONKA, K, st } from "./styl";
import { nazwaLigi } from "../data/nazwyLigOficjalne";
import { liczba } from "./format";
import { odmSlowo } from "../engine/losuj";
import { ListaBledow, PasekKrokow } from "./kreator/Ramka";
import { useKreatorKlubu, WyborHerbu } from "./klub/KreatorHerbu";
import { EdytorKlubu } from "./klub/EdytorKlubu";
import { PanelHerbuWlasnego } from "./herbWlasny/PanelHerbuWlasnego"; // własny herb z pliku: obróbka jak nasz proces herbów (engine/herbWlasny)

const KROKI = ["Start", "Liga", "Formalności", "Klub", "Herb", "Wygląd"];
// łatka 1.12: krok „Formalności” — proces zakładania wg PZPN (forma prawna i KRS, zgłoszenie do ZPN, licencja/uprawnienia, obiekt, kadra, sztab)
const K_FORM = 2, K_KLUB = 3, K_HERB = 4, K_WYGLAD = 5;
const PREFIKSY = ["KS", "MKS", "GKS", "LKS", "LZS", "UKS", "AKS", "TS", "Sparta", "Orzeł", "Polonia", "Victoria", "Start", "Unia", "Iskra", "Błękitni", "Czarni", "Zieloni", "Grom", "Huragan", "Sokół", "Piast", "Górnik", "Stal", "Odra", "Warta"];

function Pole({ etykieta, children, podpowiedz }: { etykieta: string; children: React.ReactNode; podpowiedz?: string }) {
  return (
    <View style={{ marginTop: ODST.m }}>
      <Text style={{ color: K.szary, fontSize: 12, fontWeight: "800", letterSpacing: 1, textTransform: "uppercase", marginBottom: 6, fontFamily: CZCIONKA }}>{etykieta}</Text>
      {children}
      {podpowiedz ? <Text style={{ color: K.szary, fontSize: 12, marginTop: 4, fontFamily: CZCIONKA }}>{podpowiedz}</Text> : null}
    </View>
  );
}
function Wpis({ v, set, ph, et, max, wiele, num }: { v: string; set: (x: string) => void; ph: string; et: string; max?: number; wiele?: boolean; num?: boolean }) {
  return <TextInput value={v} onChangeText={set} placeholder={ph} placeholderTextColor={K.szary} maxLength={max ?? 40} multiline={wiele} keyboardType={num ? "number-pad" : "default"} accessibilityLabel={et}
    style={[st.input, wiele ? { minHeight: 70, textAlignVertical: "top" } : null]} />;
}

export function KreatorKlubu({ sw, idx, onUtworz, onWstecz }: { sw: StanGry; idx: number; onUtworz: (o: OpcjeKlubu) => void; onWstecz: () => void }) {
  const liga = sw.ligi[idx];
  // dopisanie tylko w klasach B i C (oraz w klasie A, gdy niżej nie ma B/C w tym województwie) — wyżej wyłącznie zastąpienie
  const otwarta = trybDolaczenia(sw, idx) === "dopisanie";
  const [zakl, setZakl] = useState<ZakladanieKlubu>(ZAKLADANIE_DOMYSLNE);
  const kluby = useMemo(() => [...liga.kluby].sort((a, b) => silaKlubu(sw, a) - silaKlubu(sw, b)), [sw, liga]);
  const [krok, setKrok] = useState(0);
  const [archetyp, setArchetyp] = useState<string | null>(null);
  const [zastep, setZastep] = useState(kluby[0]);
  const [nazwa, setNazwa] = useState("");
  const [skrot, setSkrot] = useState("");
  const [miasto, setMiasto] = useState("");
  const [rok, setRok] = useState(String(sw.sezon));
  const [stadion, setStadion] = useState("");
  const [mono, setMono] = useState("");
  const [przydomek, setPrzydomek] = useState("");
  const [motto, setMotto] = useState("");
  const [grupa, setGrupa] = useState("");
  const [historia, setHistoria] = useState("");
  const [herbPlik, setHerbPlik] = useState<string | undefined>();

  // rywale: kluby ligi (stała lista — indeks w wartościach kreatora nie przeskakuje przy zmianie zastępowanego klubu)
  const rywaleId = useMemo(() => liga.kluby.slice(0, 30), [liga.kluby]);
  const rywaleN = useMemo(() => rywaleId.map((id) => sw.kluby[id]?.nazwa ?? id), [rywaleId, sw]);
  const pola = useMemo(() => polaKlubu(liga.poziom, rywaleN), [liga.poziom, rywaleN]);
  const kk = useKreatorKlubu({ sw, ziarno: `${liga.nazwa}|${sw.sezon}`, poziom: liga.poziom, ligaKluby: liga.kluby, rywale: rywaleId.length, aktywny: krok >= 0 });
  const rokN = Number(rok) || sw.sezon;
  const dane: DaneKlubu = useMemo(() => ({
    nazwa, skrot, miasto, rokZalozenia: rokN, historia, mono, przydomek, motto, grupaKibicow: grupa, stadion, zastepujeId: zastep, dolacz: otwarta, herbWlasny: herbPlik, rywale: rywaleId,
  }), [nazwa, skrot, miasto, rokN, historia, mono, przydomek, motto, grupa, stadion, zastep, otwarta, herbPlik, rywaleId]);
  const opcje = useMemo(() => {
    if (kk.dnaW == null) return null;
    const o = projektKlubu(dane, kk.dnaW, kk.v, liga.poziom);
    o.zakladanie = zakl;
    if (o.tozsamosc?.rywal === zastep && !otwarta) o.tozsamosc = { ...o.tozsamosc, rywal: undefined };
    return o;
  }, [dane, kk.dnaW, kk.v, liga.poziom, zastep, otwarta, zakl]);
  const proces = useMemo(() => procesZakladania(sw, idx, zakl, { pojemnosc: opcje?.pojemnosc, budzet: opcje?.budzet }), [sw, idx, zakl, opcje?.pojemnosc, opcje?.budzet]);
  const bledy = useMemo(() => (opcje ? walidujKlub(sw, opcje) : []), [sw, opcje]);
  const barwyRegionu = useMemo(() => liga.kluby.flatMap((id) => sw.kluby[id]?.barwyWlasne ?? []), [liga.kluby, sw]);

  const wybierzArchetyp = (id: string | null) => {
    setArchetyp(id);
    const a = ARCHETYPY.find((x) => x.id === id);
    kk.setV({ ...kk.baza, ...(a?.v ?? {}), rywal: kk.v.rywal ?? kk.baza.rywal });
    setKrok(1);
  };
  const losujNazwe = () => setNazwa(`${PREFIKSY[Math.floor(Math.random() * PREFIKSY.length)]} ${miasto.trim() || "Zalesie"}`);
  const wstecz = () => (krok > 0 ? setKrok(krok - 1) : onWstecz());
  const zaloz = () => { if (opcje && !bledy.length) onUtworz(opcje); };

  const krokStart = (
    <>
      <TytulSekcji tytul="Jaki to będzie klub?" />
      <Text style={[st.maly, { marginHorizontal: ODST.l, marginTop: 4 }]}>Archetyp to punkt startowy (jak ścieżka zawodnika) — wszystko zmienisz później w edytorze.</Text>
      {ARCHETYPY.map((a, i) => (
        <KartaWyboru key={a.id} ikona={a.et.split(" ")[0]} tytul={a.et.split(" ").slice(1).join(" ")} podtytul={a.opis} indeks={i} zaznaczona={archetyp === a.id} linieTytulu={2}
          akcja={archetyp === a.id ? "Wybrano" : "Wybierz"} onPress={() => wybierzArchetyp(a.id)} />
      ))}
      <KartaWyboru ikona="🧬" tytul="Od zera — z DNA klubu" podtytul="bez archetypu: herb, barwy i obiekty losowane z DNA" indeks={ARCHETYPY.length} zaznaczona={archetyp === "dna"} linieTytulu={2}
        akcja={archetyp === "dna" ? "Wybrano" : "Wybierz"} onPress={() => wybierzArchetyp("dna")} />
    </>
  );

  const krokLiga = otwarta ? (
    <View style={[st.karta, { borderColor: K.akcent }]}>
      <Text style={st.naglowek}>Zgłoszenie do rozgrywek: {nazwaLigi(liga.nazwa)}</Text>
      <Text style={st.tekst}>➕ Twój klub dołączy jako NOWA, dodatkowa drużyna — nikogo nie zastępuje.</Text>
      <Text style={[st.maly, { marginTop: 4 }]}>W klasach B i C (a w klasie A — tylko gdy to najniższa klasa w województwie) liczba drużyn nie jest stała: ZPN przyjmuje nowe zgłoszenia, a grupa powiększy się z {kluby.length} do {kluby.length + 1} zespołów.</Text>
    </View>
  ) : (
    <>
      <TytulSekcji tytul="Którą drużynę zastępujesz?" licznik={kluby.length} />
      <Text style={[st.maly, { marginHorizontal: ODST.l, marginTop: 4 }]}>{/klasa a/i.test(liga.nazwa) ? "W tym województwie pod klasą A są jeszcze klasy B/C — nowe kluby zgłasza się tam, a klasa A ma stałą liczbę drużyn." : "Od Ekstraklasy do klasy A liczba drużyn jest stała (regulaminy PZPN i ZPN)"} Twój klub zajmie miejsce wybranej drużyny (np. wycofała się z rozgrywek albo przejmujesz jej miejsce i licencję).</Text>
      {kluby.map((id, i) => (
        <KartaWyboru key={id} znak={<Herb klub={sw.kluby[id]} rozmiar={40} />} tytul={sw.kluby[id].nazwa} indeks={Math.min(i, 12)} zaznaczona={zastep === id}
          podtytul={sw.kluby[id].miasto} akcja={zastep === id ? "Wybrano" : "Wybierz"} onPress={() => setZastep(id)} />
      ))}
    </>
  );

  // ——— krok 2: formalności (engine/zakladanieKlubu — te same kroki i wpływ w obu trybach gry) ———
  const Opcje = <T extends string>({ et, mapa, v, na }: { et: string; mapa: Record<T, { et: string; opis: string }>; v: T; na: (x: T) => void }) => (
    <>
      <TytulSekcji tytul={et} />
      {(Object.keys(mapa) as T[]).map((id, i) => (
        <KartaWyboru key={id} ikona={v === id ? "✅" : "▫️"} tytul={mapa[id].et} podtytul={mapa[id].opis} indeks={i} zaznaczona={v === id} linieTytulu={2}
          akcja={v === id ? "Wybrano" : "Wybierz"} onPress={() => na(id)} />
      ))}
    </>
  );
  const krokFormalnosci = (
    <>
      <Text style={[st.maly, { marginHorizontal: ODST.l, marginTop: 8 }]}>Zakładasz klub jak w prawdziwym życiu: podmiot prawny, zgłoszenie do związku, uprawnienia trenera, boisko, ludzie. Każda decyzja ma koszt, czas i wpływ na start.</Text>
      <Opcje et="Forma prawna" mapa={FORMY} v={zakl.forma} na={(forma) => setZakl({ ...zakl, forma })} />
      <Opcje et="Gdzie gracie" mapa={OBIEKTY} v={zakl.obiekt} na={(obiekt) => setZakl({ ...zakl, obiekt })} />
      <Opcje et="Pierwsza kadra" mapa={NABORY} v={zakl.kadra} na={(kadra) => setZakl({ ...zakl, kadra })} />
      <Opcje et="Sztab" mapa={SZTABY} v={zakl.sztab} na={(sztab) => setZakl({ ...zakl, sztab })} />
      <TytulSekcji tytul="Droga do pierwszego meczu" />
      <View style={st.karta}>
        {proces.kroki.map((k, i) => (
          <View key={k.id} style={{ flexDirection: "row", gap: 8, marginTop: i ? 8 : 0 }}>
            <Text style={{ color: k.ok ? K.zielony : K.czerwony, fontWeight: "900", width: 22, fontFamily: CZCIONKA }}>{i + 1}.</Text>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[st.tekst, { fontWeight: "800" }]}>{k.tytul.replace(/^\d+\.\s*/, "")}</Text>
              <Text style={st.maly}>{k.opis}</Text>
              <Text style={[st.maly, { color: K.akcent }]}>{k.koszt ? `${liczba(k.koszt)} zł` : "bez kosztów"}{k.tygodnie ? ` · ${k.tygodnie} ${odmSlowo(k.tygodnie, "tydzień", "tygodnie", "tygodni")}` : ""}{k.wplyw ? ` · ${k.wplyw}` : ""}</Text>
            </View>
          </View>
        ))}
        <Text style={[st.tekst, { fontWeight: "900", marginTop: 10 }]}>Razem: {liczba(proces.koszt)} zł · ok. {proces.tygodnie} {odmSlowo(proces.tygodnie, "tydzień", "tygodnie", "tygodni")} przed startem rozgrywek</Text>
      </View>
      <ListaBledow bledy={proces.bledy} />
    </>
  );

  const krokKlub = (
    <View style={st.karta}>
      <Pole etykieta="Nazwa klubu" podpowiedz="Własna nazwa — bez prawdziwych marek i klubów; nie może powtarzać istniejącej.">
        <Wpis v={nazwa} set={setNazwa} ph="np. KS Orły Zalesie" et="Nazwa klubu" />
        <Pressable onPress={losujNazwe} accessibilityRole="button" style={[st.przyciskMaly, { alignSelf: "flex-start", marginTop: 6 }]}><Text style={st.przyciskMalyTekst}>🎲 Podpowiedz nazwę</Text></Pressable>
      </Pole>
      <Pole etykieta="Skrót (3–4 litery)" podpowiedz="Unikalny w lidze."><Wpis v={skrot} set={(x) => setSkrot(x.toUpperCase())} ph="np. ORZ" et="Skrót" max={4} /></Pole>
      <Pole etykieta="Miasto / miejscowość"><Wpis v={miasto} set={setMiasto} ph="np. Zalesie" et="Miasto" /></Pole>
      <Pole etykieta="Rok założenia" podpowiedz={`1880–${sw.sezon}. Pojawia się na wstędze herbu i liczy jubileusze.`}><Wpis v={rok} set={(x) => setRok(x.replace(/\D/g, "").slice(0, 4))} ph={String(sw.sezon)} et="Rok założenia" max={4} num /></Pole>
      <Pole etykieta="Nazwa stadionu"><Wpis v={stadion} set={setStadion} ph="np. Stadion Gminny w Zalesiu" et="Nazwa stadionu" /></Pole>
      <Pole etykieta="Przydomek drużyny"><Wpis v={przydomek} set={setPrzydomek} ph="np. Orły, Kolejarze, Duma Zalesia" et="Przydomek" /></Pole>
      <Pole etykieta="Motto (na fladze)"><Wpis v={motto} set={setMotto} ph="np. Zawsze wierni barwom" et="Motto" max={50} /></Pole>
      <Pole etykieta="Grupa kibiców (flaga na płocie)"><Wpis v={grupa} set={setGrupa} ph="np. Ultras Zalesie" et="Grupa kibiców" /></Pole>
      <Pole etykieta="Krótka historia (opcjonalnie)"><Wpis v={historia} set={setHistoria} ph="np. Klub założyli robotnicy cukrowni w 1946 r.…" et="Historia klubu" max={400} wiele /></Pole>
    </View>
  );

  const krokHerb = (
    <>
      <TytulSekcji tytul="Herb" prawy={<Pressable onPress={kk.inneHerby} accessibilityRole="button" style={[st.przyciskMaly, { marginBottom: 0 }]}><Text style={[st.przyciskMalyTekst, { fontSize: 13 }]}>Pokaż inne</Text></Pressable>} />
      <Text style={[st.maly, { marginHorizontal: ODST.l, marginTop: 4 }]}>Każda propozycja to unikalne DNA klubu: herb i barwy różne od klubów tej ligi. Szczegóły (kształt, podział, godło, gwiazdki, wstęga, barwy) zmienisz w następnym kroku.</Text>
      <WyborHerbu k={kk} nazwa={nazwa} rok={rokN} poziom={liga.poziom} />
      <View style={[st.karta, herbPlik ? { borderColor: K.niebieski } : null]}>
        <Text style={st.naglowek}>…albo wgraj własny herb</Text>
        <PanelHerbuWlasnego herb={herbPlik} onHerb={setHerbPlik} />
      </View>
      <View style={st.karta}>
        <Pole etykieta="Monogram w herbie" podpowiedz="1–3 litery; puste = z nazwy. Godło z edytora zastępuje monogram.">
          <Wpis v={mono} set={(x) => setMono(x.toUpperCase().slice(0, 3))} ph="np. KSZ" et="Monogram" max={3} />
        </Pole>
      </View>
    </>
  );

  const krokWyglad = kk.dnaW != null && opcje ? (
    <>
      <TytulSekcji tytul="Klub od herbu po zarząd" />
      <Text style={[st.maly, { marginHorizontal: ODST.l, marginTop: 4 }]}>DNA klubu to punkt startowy — zmień, co chcesz. Projekt zapisze się z klubem (te same dane w obu trybach gry).</Text>
      <EdytorKlubu sw={sw} dna={kk.dnaW} dane={dane} poziom={liga.poziom} pola={pola} v={kk.v} setV={kk.setV} baza={kk.baza} barwyRegionu={barwyRegionu} />
      <TytulSekcji tytul="Podsumowanie" />
      <View style={[st.karta, { flexDirection: "row", alignItems: "center", gap: 12, borderColor: opcje.barwy[0] }]}>
        {herbPlik ? <Image source={{ uri: herbPlik }} style={{ width: 64, height: 64 }} resizeMode="contain" />
          : <HerbGenerowany nazwa={nazwa.trim() || "Nowy Klub"} tlo={opcje.barwy[0]} akcent={opcje.barwy[1]} rok={rokN} rozmiar={64} projekt={opcje.herbProjekt} />}
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={{ color: K.tekst, fontSize: 18, fontWeight: "900", fontFamily: CZCIONKA }} numberOfLines={2}>{nazwa.trim() || "Twój klub"}{skrot.trim() ? ` (${skrot.trim()})` : ""}</Text>
          {przydomek.trim() ? <Text style={[st.maly, { color: K.akcent }]}>„{przydomek.trim()}”</Text> : null}
          <Text style={st.maly} numberOfLines={2}>{miasto.trim() || "miasto"} · zał. {rokN} · {opcje.tozsamosc?.maskotka}</Text>
          <Text style={st.maly} numberOfLines={2}>{stadion.trim() || "Stadion Miejski"} · {liczba(opcje.pojemnosc)} {odmSlowo(opcje.pojemnosc, "miejsce", "miejsca", "miejsc")} · murawa {opcje.murawa}</Text>
          <Text style={st.maly} numberOfLines={2}>{nazwaLigi(liga.nazwa)} · {otwarta ? "nowa drużyna w grupie" : `zamiast: ${sw.kluby[zastep]?.nazwa}`}</Text>
          <Text style={st.maly} numberOfLines={2}>{FORMY[zakl.forma].et} · {OBIEKTY[zakl.obiekt].et.toLowerCase()} · start: {liczba(proces.koszt)} zł</Text>
        </View>
      </View>
      <ListaBledow bledy={bledy} />
    </>
  ) : null;

  const mozeDalej = krok === 0 ? false : krok === 1 ? otwarta || !!zastep : krok === K_FORM ? !proces.bledy.length : krok === K_KLUB ? nazwa.trim().length >= 3 && miasto.trim().length >= 2 : krok === K_HERB ? kk.dnaW != null : !!opcje && !bledy.length;
  return (
    <View style={st.ekran}>
      <BelkaEkranu tytul="Załóż własny klub" ikona="🏗" nadtytul="Kreator klubu" podtytul={`Start: ${nazwaLigi(liga.nazwa)}`} onWstecz={wstecz} />
      <KrokiKreatora kroki={KROKI} aktywny={krok} />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
        {krok === 0 ? krokStart : krok === 1 ? krokLiga : krok === K_FORM ? krokFormalnosci : krok === K_KLUB ? krokKlub : krok === K_HERB ? krokHerb : krokWyglad}
      </ScrollView>
      {krok > 0 ? <PasekKrokow wstecz={wstecz} dalej={() => (krok < K_WYGLAD ? setKrok(krok + 1) : zaloz())} mozeDalej={mozeDalej} etDalej={krok < K_WYGLAD ? "Dalej ›" : "⚽ Zakładamy klub!"} /> : null}
    </View>
  );
}
