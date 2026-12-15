// Kreator własnego klubu (profesjonalny): Herb · Klub · Barwy · Stadion · Tożsamość i kibice · Zarząd i budżet · Liga.
// Herb: projektant (kształt, wzór heraldyczny, monogram, barwy) ALBO własny plik herbu (PNG z przezroczystością).
import { TekstZIkona } from "./Ikona";
import { useMemo, useState } from "react";
import { Alert, Image, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { silaKlubu } from "../engine/swiat";
import type { StanGry, StrojBramkarskiWlasny, WlasnoscKlubu } from "../engine/types";
import { ligaOtwarta, type OpcjeKlubu } from "../engine/wlasnyKlub";
import { HerbGenerowany, WZORY_HERBU } from "./HerbGen";
import { Herb } from "./Herb";
import { wybierzZdjecie } from "./zdjecie";
import { CZCIONKA, K, st, szklo3D } from "./styl";
import { nazwaLigi } from "../data/nazwyLigOficjalne";
import { liczba } from "./format";
import { Stroj360 } from "./stroj360/Stroj360";
import { odmSlowo } from "../engine/losuj";
import { roznicaKolorow } from "./strojeDane";

const komunikat = (t: string) => (Platform.OS === "web" ? window.alert(t) : Alert.alert("", t));
const PALETA = ["#c8102e", "#8b0000", "#0033a0", "#00a3e0", "#1a237e", "#006a3c", "#2e7d32", "#7cb342", "#ffd100", "#ff6f00", "#000000", "#ffffff", "#6a1b9a", "#9e9e9e", "#7b1e1e", "#f06292", "#00838f", "#c0a062"];
// Projektant strojów bramkarskich (łatka 1.6.6): barwy typowe dla bramkarzy (neon, czerń, pomarańcz, róż, fiolet, turkus…)
const PALETA_BR = ["#c6ff00", "#f1c40f", "#ffb300", "#ff7a00", "#d81b60", "#ff4081", "#26c6da", "#a7ffeb", "#1b8a3a", "#1565c0", "#5e35b1", "#6a1b9a", "#b71c1c", "#111111", "#37474f", "#7f8c8d", "#ffffff", "#8d6e63"];
const WZORY_BR: [StrojBramkarskiWlasny["wzor"], string][] = [["jednolity", "Jednolity"], ["rekaw", "Kontrastowe rękawy"], ["pasy", "Pasy"]];
const BR_START: StrojBramkarskiWlasny[] = [{ baza: "#c6ff00", dodatek: "#111111", wzor: "jednolity" }, { baza: "#111111", dodatek: "#f1c40f", wzor: "jednolity" }, { baza: "#ff7a00", dodatek: "#111111", wzor: "rekaw" }];
const WLASCICIELE: [WlasnoscKlubu, string, string][] = [
  ["stowarzyszenie", "🤝 Stowarzyszenie kibiców", "mało kasy, ogromne wsparcie trybun"],
  ["samorzad", "🏛 Gmina / miasto", "stabilna dotacja, małe ambicje"],
  ["inwestor", "💼 Prywatny inwestor", "pieniądze są, ale cierpliwość krótka"],
  ["spolka", "📈 Spółka akcyjna", "profesjonalne zarządzanie"],
];
const POJEMNOSCI = (poziom: number) => poziom <= 1 ? [8000, 15000, 25000, 40000] : poziom <= 3 ? [2000, 4000, 8000, 12000] : poziom <= 5 ? [500, 1000, 2500, 4000] : [100, 200, 500, 1000];
const NAZWY_WZOROW: Record<string, string> = { pas: "Pas poziomy", slupy: "Słupy", skos: "Skos", szewron: "Szewron", polowa: "Półdzielony", cwiartki: "Ćwiartki", solid: "Jednolity", gwiazda: "Gwiazda", luk: "Łuk" };
const PREFIKSY = ["KS", "MKS", "GKS", "LKS", "LZS", "UKS", "AKS", "TS", "Sparta", "Orzeł", "Polonia", "Victoria", "Start", "Unia", "Iskra", "Błękitni", "Czarni", "Zieloni", "Grom", "Huragan", "Sokół", "Piast", "Górnik", "Stal", "Wisła", "Odra", "Warta"];
const HYMNY = ["„Naprzód, nasz klubie!”", "„Jedna miłość — jeden klub”", "„Od pokoleń z wami”", "„Serce z naszej ziemi”", "„Pieśń trybun”"];
const MASKOTKI = ["🦅 Orzeł", "🐺 Wilk", "🦁 Lew", "🐻 Niedźwiedź", "🐗 Dzik", "🦌 Jeleń", "🐝 Pszczoła", "🦊 Lis", "🐂 Byk", "🐉 Smok", "⚓ Kotwica", "⛏ Górnik"];
type Zak = "herb" | "klub" | "barwy" | "stadion" | "tozsamosc" | "zarzad" | "liga";
const ZAK: [Zak, string][] = [["herb", "🛡 Herb"], ["klub", "📋 Klub"], ["barwy", "🎨 Barwy"], ["stadion", "🏟 Stadion"], ["tozsamosc", "📣 Tożsamość"], ["zarzad", "💼 Zarząd"], ["liga", "🏆 Liga"]];

function Pole({ etyk, v, set, ph, max, wiele }: { etyk: string; v: string; set: (x: string) => void; ph: string; max?: number; wiele?: boolean }) {
  return (
    <View style={{ marginTop: 10 }}>
      <Text style={st.maly}>{etyk}</Text>
      <TextInput value={v} onChangeText={set} placeholder={ph} placeholderTextColor={K.szary} maxLength={max ?? 40} multiline={wiele}
        style={{ color: K.tekst, backgroundColor: K.karta, borderRadius: 10, borderWidth: 1, borderColor: K.linia, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, marginTop: 4, fontFamily: CZCIONKA, minHeight: wiele ? 70 : undefined, textAlignVertical: wiele ? "top" : "auto" }} />
    </View>
  );
}

export function KreatorKlubu({ sw, idx, onUtworz, onWstecz }: { sw: StanGry; idx: number; onUtworz: (o: OpcjeKlubu) => void; onWstecz: () => void }) {
  const liga = sw.ligi[idx];
  const kluby = [...liga.kluby].sort((a, b) => silaKlubu(sw, a) - silaKlubu(sw, b));
  const [zak, setZak] = useState<Zak>("herb");
  const [nazwa, setNazwa] = useState("");
  const [skrot, setSkrot] = useState("");
  const [miasto, setMiasto] = useState("");
  const [rok, setRok] = useState("2026");
  const [b1, setB1] = useState(PALETA[0]);
  const [b2, setB2] = useState(PALETA[11]);
  const [stadion, setStadion] = useState("");
  const [poj, setPoj] = useState(POJEMNOSCI(liga.poziom)[0]);
  const [murawa, setMurawa] = useState<"naturalna" | "sztuczna" | "podgrzewana">(liga.poziom <= 2 ? "podgrzewana" : liga.poziom >= 7 ? "sztuczna" : "naturalna");
  const [oswietlenie, setOswietlenie] = useState(liga.poziom <= 3);
  const [wl, setWl] = useState<WlasnoscKlubu>("stowarzyszenie");
  const [budzet, setBudzet] = useState<OpcjeKlubu["budzet"]>("sredni");
  const [akademia, setAkademia] = useState(1);
  const [zastep, setZastep] = useState(kluby[0]);
  // herb
  const [herbTryb, setHerbTryb] = useState<"projekt" | "plik">("projekt");
  const [herbPlik, setHerbPlik] = useState<string | undefined>();
  const [kolo, setKolo] = useState(false);
  const [wzor, setWzor] = useState<string>("pas");
  const [mono, setMono] = useState("");
  // tożsamość
  const [przydomek, setPrzydomek] = useState("");
  const [motto, setMotto] = useState("");
  const [hymn, setHymn] = useState(HYMNY[0]);
  const [maskotka, setMaskotka] = useState(MASKOTKI[0]);
  const [grupa, setGrupa] = useState("");
  const [rywal, setRywal] = useState<string | undefined>();
  const [historia, setHistoria] = useState("");
  // stroje bramkarskie: „auto” = generator kontrastowych kompletów (jak dotąd), „wlasne” = 3 komplety z projektanta
  const [brTryb, setBrTryb] = useState<"auto" | "wlasne">("auto");
  const [brKity, setBrKity] = useState<StrojBramkarskiWlasny[]>(BR_START);
  const [brIdx, setBrIdx] = useState(0);
  const ustawBr = (zm: Partial<StrojBramkarskiWlasny>) => { setBrTryb("wlasne"); setBrKity((l) => l.map((x, i) => (i === brIdx ? { ...x, ...zm } : x))); };
  const brKolizja = (k: StrojBramkarskiWlasny) => [b1, b2].some((c) => roznicaKolorow(k.baza, c) < 110);

  const ok = nazwa.trim().length >= 3 && miasto.trim().length >= 2;
  const otwarta = ligaOtwarta(liga.nazwa);
  const rokN = Number(rok) || 2026;
  const projekt = { kolo, wzor, mono: mono.trim() || undefined };
  const sasiedzi = useMemo(() => [...liga.kluby].filter((id) => id !== zastep || otwarta).slice(0, 30), [liga.kluby, zastep, otwarta]);

  const wgrajHerb = async () => {
    const r = await wybierzZdjecie({ max: 256, png: true });
    if (r === "BRAK_PICKERA") { komunikat("Wgrywanie pliku z telefonu wymaga pakietu expo-image-picker. W wersji w przeglądarce działa od razu."); return; }
    if (r) { setHerbPlik(r); setHerbTryb("plik"); }
  };
  const losujNazwe = () => {
    const m = miasto.trim() || "Zalesie";
    setNazwa(`${PREFIKSY[Math.floor(Math.random() * PREFIKSY.length)]} ${m}`);
  };

  const Chip = ({ akt, t, onPress, pod }: { akt: boolean; t: string; onPress: () => void; pod?: string }) => (
    <Pressable onPress={onPress} style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: akt ? K.akcent : K.linia, backgroundColor: akt ? "rgba(255,206,71,0.14)" : K.karta, marginRight: 6, marginTop: 6 }}>
      <Text style={{ color: akt ? K.akcent : K.tekst, fontWeight: "800", fontFamily: CZCIONKA }}>{t}</Text>
      {pod ? <Text style={[st.maly, { fontSize: 10.5 }]}>{pod}</Text> : null}
    </Pressable>
  );
  const Paleta = ({ v, set, kolory = PALETA }: { v: string; set: (x: string) => void; kolory?: string[] }) => (
    <View style={[st.wiersz, { flexWrap: "wrap", marginTop: 4 }]}>
      {kolory.map((c) => <Pressable key={c} onPress={() => set(c)} style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: c, margin: 3, borderWidth: v === c ? 3 : 1, borderColor: v === c ? K.akcent : "rgba(255,255,255,0.3)" }} />)}
    </View>
  );
  const HerbPodglad = ({ r }: { r: number }) => herbTryb === "plik" && herbPlik
    ? <Image source={{ uri: herbPlik }} style={{ width: r, height: r }} resizeMode="contain" />
    : <HerbGenerowany nazwa={nazwa.trim() || "Nowy Klub"} tlo={b1} akcent={b2} rok={rokN} rozmiar={r} projekt={projekt} />;

  return (
    <View style={st.ekran}>
      <View style={[st.wiersz, { paddingHorizontal: 12, paddingVertical: 10, backgroundColor: K.pas, borderBottomWidth: 1, borderBottomColor: K.liniaMocna }]}>
        <Pressable onPress={onWstecz} style={{ flexDirection: "row", alignItems: "center", paddingVertical: 6, paddingHorizontal: 10, borderRadius: 12, backgroundColor: K.karta2, borderWidth: 1, borderColor: K.linia, ...szklo3D }}>
          <Text style={{ color: K.akcent, fontSize: 16, fontWeight: "900", marginRight: 4 }}>‹</Text>
          <Text style={{ color: K.tekst, fontSize: 13, fontWeight: "700", fontFamily: CZCIONKA }}>Wstecz</Text>
        </Pressable>
        <View style={{ marginLeft: 12, flex: 1 }}>
          <Text style={{ color: K.tekst, fontSize: 15, fontWeight: "800", fontFamily: CZCIONKA }}>🏗 Załóż własny klub</Text>
          <Text style={{ color: K.szary, fontSize: 11.5, fontFamily: CZCIONKA }} numberOfLines={1}>Start: {nazwaLigi(liga.nazwa)}</Text>
        </View>
      </View>
      <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        {/* wizytówka klubu */}
        <View style={[st.karta, st.wiersz, { gap: 14, marginHorizontal: 0, borderColor: b1 }]}>
          <HerbPodglad r={78} />
          <View style={{ flex: 1 }}>
            <Text style={st.tytul} numberOfLines={2}>{nazwa.trim() || "Twój klub"}</Text>
            {przydomek.trim() ? <Text style={[st.maly, { color: K.akcent }]}>„{przydomek.trim()}”</Text> : null}
            <Text style={st.maly}>{miasto.trim() || "miasto"} · zał. {rok || "2026"} · {maskotka}</Text>
            <Text style={st.maly}>{stadion.trim() || "Stadion Miejski"} · {liczba(poj)} {odmSlowo(poj, "miejsce", "miejsca", "miejsc")} · murawa {murawa}</Text>
            {motto.trim() ? <Text style={[st.maly, { fontStyle: "italic" }]}>„{motto.trim()}”</Text> : null}
          </View>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 6 }}>
          {ZAK.map(([k, n]) => <Chip key={k} akt={zak === k} t={n} onPress={() => setZak(k)} />)}
        </ScrollView>

        {zak === "herb" && (<>
          <View style={[st.wiersz, { gap: 8, marginTop: 10 }]}>
            <Chip akt={herbTryb === "projekt"} t="🎨 Projektant herbu" onPress={() => setHerbTryb("projekt")} />
            <Chip akt={herbTryb === "plik"} t="📁 Własny herb (plik)" onPress={() => (herbPlik ? setHerbTryb("plik") : wgrajHerb())} />
          </View>
          <View style={{ alignItems: "center", marginVertical: 12 }}><HerbPodglad r={130} /></View>
          {herbTryb === "projekt" ? (<>
            <Text style={st.naglowek}>Kształt</Text>
            <View style={[st.wiersz, { flexWrap: "wrap" }]}><Chip akt={!kolo} t="🛡 Tarcza" onPress={() => setKolo(false)} /><Chip akt={kolo} t="⭕ Okrągła odznaka" onPress={() => setKolo(true)} /></View>
            <Text style={[st.naglowek, { marginTop: 10 }]}>Wzór heraldyczny</Text>
            <View style={[st.wiersz, { flexWrap: "wrap" }]}>{WZORY_HERBU.map((w) => <Chip key={w} akt={wzor === w} t={NAZWY_WZOROW[w] ?? w} onPress={() => setWzor(w)} />)}</View>
            <Pole etyk="Monogram w herbie (1–3 litery, puste = z nazwy)" v={mono} set={(x) => setMono(x.toUpperCase().slice(0, 3))} ph="np. KSZ" max={3} />
            <Text style={[st.naglowek, { marginTop: 10 }]}>Barwy herbu</Text>
            <Text style={st.maly}>Tło (barwa podstawowa)</Text><Paleta v={b1} set={setB1} />
            <Text style={[st.maly, { marginTop: 6 }]}>Akcent (barwa dodatkowa)</Text><Paleta v={b2} set={setB2} />
            <Text style={[st.maly, { marginTop: 6 }]}>Rok założenia ({rok}) pojawia się na wstędze herbu w większych widokach.</Text>
          </>) : (<>
            <Pressable style={[st.przyciskMaly, { alignItems: "center", borderColor: K.niebieski }]} onPress={wgrajHerb}><Text style={[st.przyciskMalyTekst, { color: K.niebieski }]}>📁 {herbPlik ? "Zmień plik herbu" : "Wgraj plik herbu"}</Text></Pressable>
            {herbPlik && <Pressable style={[st.przyciskMaly, { alignItems: "center", borderColor: K.czerwony, marginTop: 6 }]} onPress={() => { setHerbPlik(undefined); setHerbTryb("projekt"); }}><Text style={[st.przyciskMalyTekst, { color: K.czerwony }]}>Usuń plik</Text></Pressable>}
            <Text style={[st.maly, { marginTop: 6 }]}>Najlepiej PNG z przezroczystym tłem (herb bez tła), kwadratowy. Plik zostaje tylko na Twoim urządzeniu i pokazuje się w tabelach, terminarzu, meczu i na stadionie.</Text>
          </>)}
        </>)}

        {zak === "klub" && (<>
          <Pole etyk="Nazwa klubu" v={nazwa} set={setNazwa} ph="np. KS Orły Zalesie" />
          <Pressable onPress={losujNazwe} style={[st.przyciskMaly, { alignSelf: "flex-start", marginTop: 6 }]}><TekstZIkona tekst={`🎲 Podpowiedz nazwę`} styl={st.przyciskMalyTekst} /></Pressable>
          <Pole etyk="Skrót (3–4 litery)" v={skrot} set={setSkrot} ph="np. ORZ" max={4} />
          <Pole etyk="Miasto / miejscowość" v={miasto} set={setMiasto} ph="np. Zalesie" />
          <Pole etyk="Rok założenia" v={rok} set={(x) => setRok(x.replace(/\D/g, "").slice(0, 4))} ph="2026" max={4} />
          <Pole etyk="Krótka historia klubu (opcjonalnie)" v={historia} set={setHistoria} ph="np. Klub założyli robotnicy cukrowni w 1946 r.…" max={400} wiele />
        </>)}

        {zak === "barwy" && (<>
          <Text style={[st.naglowek, { marginTop: 12 }]}>Barwy klubowe</Text>
          <Text style={st.maly}>Podstawowa</Text><Paleta v={b1} set={setB1} />
          <Text style={[st.maly, { marginTop: 6 }]}>Dodatkowa</Text><Paleta v={b2} set={setB2} />
          <Text style={[st.naglowek, { marginTop: 12 }]}>Stroje</Text>
          {/* Studio strojów 3D: nowe komplety od razu na manekinie — obrót palcem/myszą o 360° */}
          <Stroj360 komplety={[{ etykieta: "Domowy", kit: { baza: b1, dodatek: b2, wzor: "jednolity" } }, { etykieta: "Wyjazdowy", kit: { baza: b2, dodatek: b1, wzor: "jednolity" } }, { etykieta: "Trzeci", kit: { baza: "#1d1d1d", dodatek: b1, wzor: "jednolity" } }]}
            numer={9} szer={260} wys={330} osoba="manekin:kreator" tytul="Nowe stroje klubu" style={{ marginTop: 6, alignSelf: "center", maxWidth: "100%" }} />
          <Text style={st.maly}>Stroje rozwiniesz później w zakładce Więcej → Stroje (sponsor na koszulce, wzory).</Text>
          <Text style={[st.naglowek, { marginTop: 14 }]}>Stroje bramkarskie (3 komplety)</Text>
          <View style={[st.wiersz, { flexWrap: "wrap" }]}>
            <Chip akt={brTryb === "auto"} t="🤖 Automatyczne" pod="kontrastowe, dobiera gra" onPress={() => setBrTryb("auto")} />
            <Chip akt={brTryb === "wlasne"} t="🧤 Własny projekt" pod="3 komplety bramkarza" onPress={() => setBrTryb("wlasne")} />
          </View>
          {brTryb === "wlasne" && (<>
            <View style={[st.wiersz, { flexWrap: "wrap", marginTop: 4 }]}>
              {brKity.map((k, i) => <Chip key={i} akt={brIdx === i} t={`Bramkarski ${i + 1}`} pod={brKolizja(k) ? "⚠ zlewa się z barwami" : undefined} onPress={() => setBrIdx(i)} />)}
            </View>
            <Stroj360 key={`br${brIdx}`} komplety={[{ etykieta: `Bramkarski ${brIdx + 1}`, kit: { baza: brKity[brIdx].baza, dodatek: brKity[brIdx].dodatek, wzor: brKity[brIdx].wzor }, bramkarz: true }]}
              numer={1} szer={260} wys={330} osoba="manekin:kreator-br" tytul="Stroje bramkarskie" style={{ marginTop: 6, alignSelf: "center", maxWidth: "100%" }} />
            <Text style={[st.maly, { marginTop: 6 }]}>Bramkarski {brIdx + 1} — koszulka</Text><Paleta v={brKity[brIdx].baza} set={(c) => ustawBr({ baza: c })} kolory={PALETA_BR} />
            <Text style={[st.maly, { marginTop: 6 }]}>Bramkarski {brIdx + 1} — dodatek (wykończenia; rękawy we wzorze „Kontrastowe rękawy”)</Text><Paleta v={brKity[brIdx].dodatek} set={(c) => ustawBr({ dodatek: c })} kolory={PALETA_BR} />
            <View style={[st.wiersz, { flexWrap: "wrap" }]}>{WZORY_BR.map(([w, n]) => <Chip key={w} akt={brKity[brIdx].wzor === w} t={n} onPress={() => ustawBr({ wzor: w })} />)}</View>
            <Text style={[st.maly, { marginTop: 6 }]}>Bramkarz musi odróżniać się od obu drużyn (PZPN) — gdy żaden z Twoich kompletów nie pasuje do meczu, sędzia każe założyć zapasową koszulkę.</Text>
          </>)}
        </>)}

        {zak === "stadion" && (<>
          <Pole etyk="Nazwa stadionu" v={stadion} set={setStadion} ph="np. Stadion Gminny w Zalesiu" />
          <Text style={[st.naglowek, { marginTop: 14 }]}>Pojemność</Text>
          <View style={[st.wiersz, { flexWrap: "wrap" }]}>{POJEMNOSCI(liga.poziom).map((p) => <Chip key={p} akt={poj === p} t={`${liczba(p)} ${odmSlowo(p, "miejsce", "miejsca", "miejsc")}`} onPress={() => setPoj(p)} />)}</View>
          <Text style={[st.naglowek, { marginTop: 14 }]}>Murawa</Text>
          <View style={[st.wiersz, { flexWrap: "wrap" }]}>
            <Chip akt={murawa === "naturalna"} t="🌱 Naturalna" pod="standard" onPress={() => setMurawa("naturalna")} />
            <Chip akt={murawa === "sztuczna"} t="🟩 Sztuczna" pod="gra także zimą" onPress={() => setMurawa("sztuczna")} />
            <Chip akt={murawa === "podgrzewana"} t="🔥 Podgrzewana" pod="−15% budżetu startowego" onPress={() => setMurawa("podgrzewana")} />
          </View>
          <Pressable onPress={() => setOswietlenie(!oswietlenie)} style={[st.wiersz, { marginTop: 12, gap: 8 }]}>
            <Text style={{ fontSize: 18 }}>{oswietlenie ? "☑️" : "⬜"}</Text>
            <Text style={[st.tekst, { flex: 1 }]}>💡 Maszty oświetleniowe (mecze pod światłami, wymóg licencyjny od II ligi) — −8% budżetu startowego</Text>
          </Pressable>
        </>)}

        {zak === "tozsamosc" && (<>
          <Pole etyk="Przydomek drużyny" v={przydomek} set={setPrzydomek} ph="np. Orły, Kolejarze, Duma Zalesia" />
          <Pole etyk="Motto / hasło klubu (pojawi się na fladze)" v={motto} set={setMotto} ph="np. Zawsze wierni barwom" max={50} />
          <Pole etyk="Nazwa grupy kibiców (flaga na płocie)" v={grupa} set={setGrupa} ph="np. Ultras Zalesie" />
          <Text style={[st.naglowek, { marginTop: 12 }]}>Maskotka</Text>
          <View style={[st.wiersz, { flexWrap: "wrap" }]}>{MASKOTKI.map((m) => <Chip key={m} akt={maskotka === m} t={m} onPress={() => setMaskotka(m)} />)}</View>
          <Text style={[st.naglowek, { marginTop: 12 }]}>Hymn klubu</Text>
          <View style={[st.wiersz, { flexWrap: "wrap" }]}>{HYMNY.map((h) => <Chip key={h} akt={hymn === h} t={h} onPress={() => setHymn(h)} />)}</View>
          <Text style={[st.naglowek, { marginTop: 12 }]}>Odwieczny rywal (derby)</Text>
          <Text style={st.maly}>Mecze z nim będą derbami: większa frekwencja, gorętsza atmosfera, większa presja.</Text>
          <View style={[st.wiersz, { flexWrap: "wrap" }]}>
            <Chip akt={!rywal} t="— brak —" onPress={() => setRywal(undefined)} />
            {sasiedzi.map((id) => <Chip key={id} akt={rywal === id} t={sw.kluby[id].nazwa} onPress={() => setRywal(id)} />)}
          </View>
        </>)}

        {zak === "zarzad" && (<>
          <Text style={[st.naglowek, { marginTop: 14 }]}>Właściciel</Text>
          <View style={[st.wiersz, { flexWrap: "wrap" }]}>{WLASCICIELE.map(([k, t, pod]) => <Chip key={k} akt={wl === k} t={t} pod={pod} onPress={() => setWl(k)} />)}</View>
          <Text style={[st.naglowek, { marginTop: 14 }]}>Budżet na start</Text>
          <View style={[st.wiersz, { flexWrap: "wrap" }]}>
            <Chip akt={budzet === "skromny"} t="Skromny" pod="60% typowego dla ligi" onPress={() => setBudzet("skromny")} />
            <Chip akt={budzet === "sredni"} t="Średni" pod="typowy dla ligi" onPress={() => setBudzet("sredni")} />
            <Chip akt={budzet === "bogaty"} t="Bogaty sponsor" pod="180% typowego" onPress={() => setBudzet("bogaty")} />
          </View>
          <Text style={[st.naglowek, { marginTop: 14 }]}>Akademia młodzieży na start</Text>
          <View style={[st.wiersz, { flexWrap: "wrap" }]}>
            {[1, 2, 3].map((a) => <Chip key={a} akt={akademia === a} t={"⭐".repeat(a)} pod={a === 1 ? "podstawowa" : `−${(a - 1) * 12}% budżetu, lepsi wychowankowie`} onPress={() => setAkademia(a)} />)}
          </View>
        </>)}

        {zak === "liga" && (otwarta ? (
          <View style={[st.karta, { marginHorizontal: 0, marginTop: 10, borderColor: K.akcent }]}>
            <Text style={st.naglowek}>Zgłoszenie do rozgrywek: {nazwaLigi(liga.nazwa)}</Text>
            <Text style={st.tekst}>➕ Twój klub dołączy jako NOWA, dodatkowa drużyna — nikogo nie zastępuje.</Text>
            <Text style={[st.maly, { marginTop: 4 }]}>W klasach A, B i C liczba drużyn nie jest stała (nowe zgłoszenia do ZPN): grupa powiększy się z {kluby.length} do {kluby.length + 1} zespołów.</Text>
          </View>
        ) : (<>
          <Text style={[st.naglowek, { marginTop: 14 }]}>Którą drużynę zastępujesz w lidze?</Text>
          <Text style={st.maly}>Od Ekstraklasy do klasy okręgowej liczba drużyn jest stała — Twój klub zajmie miejsce wybranej drużyny (np. wycofała się z rozgrywek).</Text>
          {kluby.map((id) => (
            <Pressable key={id} onPress={() => setZastep(id)} style={[st.karta, st.wiersz, { marginTop: 6, marginHorizontal: 0, paddingVertical: 8, borderColor: zastep === id ? K.akcent : K.linia, borderWidth: 1 }]}>
              <Herb klub={sw.kluby[id]} rozmiar={26} />
              <Text style={[st.tekst, { flex: 1, marginLeft: 10 }]} numberOfLines={1}>{sw.kluby[id].nazwa}</Text>
              {zastep === id ? <Text style={{ color: K.akcent, fontWeight: "900" }}>✓</Text> : null}
            </Pressable>
          ))}
        </>))}

        <Pressable disabled={!ok} onPress={() => onUtworz({
          nazwa, skrot, miasto, rokZalozenia: rokN, barwy: [b1, b2], stadion, pojemnosc: poj, wlasciciel: wl, budzet, zastepujeId: zastep, dolacz: otwarta,
          herbWlasny: herbTryb === "plik" ? herbPlik : undefined, herbProjekt: herbTryb === "projekt" ? projekt : undefined,
          tozsamosc: { przydomek: przydomek.trim() || undefined, motto: motto.trim() || undefined, hymn, maskotka, grupaKibicow: grupa.trim() || undefined, rywal: rywal && rywal !== zastep ? rywal : undefined, historia: historia.trim() || undefined },
          akademia, murawa, oswietlenie, strojeBramkarskie: brTryb === "wlasne" ? brKity : undefined,
        })} style={[st.przycisk, { marginHorizontal: 0, marginTop: 18, opacity: ok ? 1 : 0.4 }]}>
          <TekstZIkona tekst={`⚽ Zakładamy klub!`} styl={st.przyciskTekst} kolorIkony={K.naZlocie} />
        </Pressable>
        {!ok ? <Text style={[st.maly, { textAlign: "center", marginTop: 6 }]}>Podaj nazwę (min. 3 znaki) i miasto — zakładka 📋 Klub.</Text> : null}
      </ScrollView>
    </View>
  );
}
