import { glowneTrofeum, trofeaSezonuGracza } from "../engine/nagrody";
import { wiekTreneraGracza } from "./wiekOsoby";
import { ujednolicNazwyLig } from "../engine/nazwaLigiTekst"; // audyt 307: wewnętrzne nazwy lig w starszych wiadomościach → oficjalne
import { IkonaLubEmoji, KafelIkony, TekstZIkona } from "./Ikona";
import { ikonaTrofeum } from "./Trofea";
import type { WpisTrofeum } from "../engine/types";
import { ProfilTrenera } from "./ProfilTrenera";
import { CoDzisWazne } from "./ZywySwiat";
import { OfertyPracyKarta } from "./OfertyPracy";
import { DecyzjeRezysera } from "./DecyzjeRezysera";
import { dopKlubu, narzKlubu } from "../engine/odmiana";
import { odm } from "../engine/losuj";
import { Feta3D, KarieraTrenera, KonferencjaEkran } from "./leniwe/trojwymiar"; // ekrany z 3D ładowane przy pierwszym otwarciu
import { grafika3D } from "./leniwe/grafika";
import { KolumnyUkladu } from "./ds/uklad";
import { bilansZRywalem } from "../engine/zywySwiat";
import { Samouczek } from "./Samouczek";
import { PodsumowanieSezonu } from "./PodsumowanieSezonu";
import { KartaWyzwania } from "./Wyzwania";
import { KafelkiPulpitu } from "./KafelkiPulpitu";
import { MeczNaZywo } from "./MeczNaZywo";
import { FinalUefaPoSezonie } from "./FinalUefaPoSezonie"; // finały LM/LE/LK po zakończeniu ligi (na żywo)
import { barazDoRozegrania, symulujBarazGracza, zapiszBaraz, kalMojejLigi } from "../engine/sezon";
import { nowiWKlubie, Prezentacja } from "./Prezentacja";
import { prognozaMeczu } from "../engine/pogoda";
import { useEffect, useState } from "react";
import { przygotujZdjecieDruzyny } from "./ZdjecieDruzyny";
import { PustyStan } from "./komponenty";
import { KartkaKalendarza, KropkiFormy, Odznaka } from "./ds/komponenty";
import { kaskada } from "./ds/ruch";
import { KafelSkrotu, NaglowekZakladki } from "./ds/ekrany";
import { PasekTerminow } from "./statystykiLigowe/PasekTerminow";
import { klimat } from "./ds/klimat";
import { dataGry } from "../engine/extranet";
import { Alert, Modal, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { sezonTxt, zl } from "./format";
import { jestDerby, jestPrzyjazn } from "../engine/derby";
import { bilansKolejki, ileKolejek, kosztObozu, latTrenera, mojaLiga, nowySezon, OBOZY, obozDostepny, premiaZaCel, przejmijKlub, przyjmijOferteTrenera, stylRywala, wolneKlubyDlaZwolnionego, wyslijNaOboz, zagrajKolejke } from "../engine/sezon";
import { sezonCelu } from "../engine/celeZarzadu"; // termin celu „2027/28”
import { tabelaLigi } from "../engine/swiat";
import { pogodaDniaKlubu } from "../engine/pogoda/index";
import { dataKolejki } from "../engine/kalendarz";
import type { StanGry } from "../engine/types";
import { KontraktTrenera } from "./KontraktTrenera";
import { KartaMeczu, type MeczKarty } from "./mecz/KartaMeczu";
import { PanelDnia } from "./PanelDnia";
import { Finanse } from "./Finanse";
import { Scouting } from "./Scouting";
import { Sztab } from "./Sztab";
import { WidokKlubu } from "./WidokKlubu";
import { Herb } from "./Herb";
import { TwarzSztabu } from "./Twarz";
import { EdytorKadru, wybierzZdjecieDoKadru } from "./wizerunek/EdytorKadru";
import { OSOBA_TRENERA, ustawWizerunek } from "./wizerunek";
import { K, pasek3D, st, web, CZCIONKA } from "./styl";
import { M, akcentA } from "./motyw";
import { ZnakWodny } from "./ZnakWodny";
import { nazwaLigi } from "../data/nazwyLigOficjalne";
import { przypieteWiadomosci } from "../engine/skrzynka";

const komunikat = (t: string) => (Platform.OS === "web" ? window.alert(t) : Alert.alert("", t));

export function Pulpit({ s, odswiez, pokazMecz }: { s: StanGry; odswiez: () => void; pokazMecz: () => void }) {
  const klimatDnia = (() => { try { return klimat(s); } catch { return { dzien: "zwykly" as const, podpis: "", pora: "dzien" as const, zima: false }; } })();
  const [feta, setFeta] = useState<string | null>(null);
  useEffect(() => przygotujZdjecieDruzyny(s, 7000), [s.mojKlub, s.sezon]); // eslint-disable-line react-hooks/exhaustive-deps -- zdjęcie drużyny 3D przygotowane w bezczynności po starcie (zimne otwarcie bez czekania)
  const [fetaTrofea, setFetaTrofea] = useState<WpisTrofeum[]>([]);
  const [magazyn, setMagazyn] = useState(false);
  const [wszystkieWiad, setWszystkieWiad] = useState(false);
  const [barazLive, setBarazLive] = useState<[string, string] | null>(null);
  const [widokKlub, setWidokKlub] = useState<string | null>(null);
  const [kariera, setKariera] = useState(false);
  const [profilTr, setProfilTr] = useState(false);
  const [kadrTrenera, setKadrTrenera] = useState<string | null>(null); // generator wizerunku: kadr zdjęcia trenera
  const [scout, setScout] = useState<string | null>(null);
  const [kartaM, setKartaM] = useState<MeczKarty | null>(null); // karta meczu (zapowiedź najbliższego meczu)
  const [sztabOtw, setSztabOtw] = useState(false);
  const [finanse, setFinanse] = useState(false);
  const [podglad, setPodglad] = useState(false);
  const [podgladP, setPodgladP] = useState(false);
  const klub = s.kluby[s.mojKlub];
  const liga = mojaLiga(s);
  const tabela = tabelaLigi(s, liga);
  const miejsce = tabela.findIndex((w) => w.klubId === s.mojKlub) + 1;
  // klub poza tabelą ligi (np. po wypadnięciu z piramidy) — pusty wiersz zamiast wysypania pulpitu
  const wiersz = tabela[miejsce - 1] ?? { pkt: 0, bz: 0, bs: 0, forma: [] as string[] };
  const para = liga.terminarz[s.kolejka]?.find(([a, b]) => a === s.mojKlub || b === s.mojKlub);
  const rywalId = para ? (para[0] === s.mojKlub ? para[1] : para[0]) : null;
  const bilans = bilansKolejki(s);
  const niedostepni = Object.entries(s.niedostepni).filter(([id]) => s.zawodnicy[id]);

  if (s.zwolniony) {
    const oferty = wolneKlubyDlaZwolnionego(s);
    const wygasl = s.powodWolny === "wygasl";
    return (
      <ScrollView style={st.ekran} contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={st.karta}>
          <Text style={st.tytul}>{wygasl ? "Kontrakt wygasł — jesteś bez klubu" : "Zostałeś zwolniony"}</Text>
          <Text style={[st.maly, { marginTop: 6 }]}>
            {wygasl
              ? "Twoja umowa dobiegła końca i nie została przedłużona. Znajdź klub, który szuka trenera, i podpisz nowy kontrakt."
              : "Zarząd się z Tobą rozstał. Poniższe kluby szukają trenera — wybierz nowy klub i zacznij od nowa."}
          </Text>
          {s.trenerAgent ? <Text style={[st.maly, { marginTop: 6, color: K.niebieski }]}>📞 Twój agent {s.trenerAgent} załatwił rozmowy z klubami bez trenera.</Text> : null}
        </View>
        <Pressable style={[st.przyciskMaly, { marginHorizontal: 12, marginTop: 10, alignItems: "center", borderColor: K.niebieski }]} onPress={() => setKariera(true)}>
          <TekstZIkona tekst={`📋 Twoja kariera trenera`} styl={[st.przyciskMalyTekst, { color: K.niebieski }]} kolorIkony={K.niebieski} />
        </Pressable>
        {(s.ofertyTrenera ?? []).length > 0 && (
          <View>
            <Text style={[st.naglowek, { marginHorizontal: 14, marginTop: 14 }]}>📨 Oferty pracy (agent)</Text>
            {(s.ofertyTrenera ?? []).map((o, i) => { const kl = s.kluby[o.klubId]; if (!kl) return null; return (
              <Pressable key={o.klubId} style={[st.karta, st.wiersz, { marginTop: 8, borderColor: o.obecny ? M.akcent : K.linia, borderWidth: o.obecny ? 1 : 0 }]} onPress={() => { const b = przyjmijOferteTrenera(s, i); setKariera(false); odswiez(); if (b) komunikat(b); }}>
                <Herb klub={kl} rozmiar={40} />
                <View style={{ marginLeft: 12, flex: 1 }}>
                  <Text style={st.tekst}>{kl.nazwa}{o.obecny ? "  · obecny klub" : ""}</Text>
                  <Text style={st.maly}>{nazwaLigi(s.ligi[kl.poziom - 1]?.nazwa)} · {zl(o.pensja)}/sezon{o.lata ? ` · ${o.lata} sez.` : ""}</Text>
                </View>
                <Text style={{ color: M.akcent, fontWeight: "700" }}>{o.obecny ? "Zostań ›" : "Podpisz ›"}</Text>
              </Pressable>
            ); })}
          </View>
        )}
        <Text style={[st.naglowek, { marginHorizontal: 14, marginTop: 14 }]}>Kluby bez trenera</Text>
        {oferty.map((id) => (
          <Pressable key={id} style={[st.karta, st.wiersz, { marginTop: 8 }]} onPress={() => { przejmijKlub(s, id); setKariera(false); odswiez(); }}>
            <Herb klub={s.kluby[id]} rozmiar={40} />
            <View style={{ marginLeft: 12, flex: 1 }}>
              <Text style={st.tekst}>{s.kluby[id].nazwa}</Text>
              <Text style={st.maly}>{nazwaLigi(s.ligi[s.kluby[id].poziom - 1]?.nazwa)}</Text>
            </View>
            <Text style={{ color: M.akcent, fontWeight: "700" }}>Podpisz ›</Text>
          </Pressable>
        ))}
        <KarieraTrenera s={s} widoczny={kariera} onClose={() => setKariera(false)} odswiez={odswiez} />
      {profilTr && <ProfilTrenera s={s} widoczny={profilTr} onClose={() => setProfilTr(false)} odswiez={odswiez} />}
      </ScrollView>
    );
  }

  return (
    <ScrollView style={st.ekran} contentContainerStyle={{ paddingBottom: 24 }}>
      <Samouczek s={s} odswiez={odswiez} />
      {s.samouczekZrobiony && (() => { const n = nowiWKlubie(s)[0]; return n ? <Prezentacja s={s} id={n} onClose={() => { s.znaniZawodnicy = [...(s.znaniZawodnicy ?? []), n]; odswiez(); }} /> : null; })()}
      {/* tablet poziomo / komputer: karty pulpitu w dwóch kolumnach (ds/uklad → KolumnyUkladu), telefon bez zmian */}
      <KolumnyUkladu maks={2}>
      {/* belka klubu (ds/ekrany → NaglowekZakladki): herb, liga, sezon, kluczowe liczby tabeli i forma — najważniejsze na górze */}
      <NaglowekZakladki onPress={() => setWidokKlub(klub.id)} tlo={<ZnakWodny klub={klub} />}
        znak={<View style={web({ filter: "drop-shadow(0 4px 8px rgba(0,0,0,0.5))" })}><Herb klub={klub} rozmiar={56} /></View>}
        nadtytul={nazwaLigi(liga.nazwa)} tytul={klub.nazwa} podtytul={`Sezon ${sezonTxt(s.sezon)} · trener ${s.trener}`}
        dodatek={(klub.seria ?? 0) !== 0 && (() => { const se = klub.seria ?? 0; const dobra = se > 0; const n = Math.abs(se); return (
            <View style={{ marginTop: 5, alignSelf: "flex-start", backgroundColor: dobra ? "rgba(63,212,127,0.16)" : "rgba(255,100,112,0.16)", borderWidth: 1, borderColor: dobra ? K.zielony : K.czerwony, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 }}>
              <Text style={{ color: dobra ? K.zielony : K.czerwony, fontWeight: "800", fontSize: 12 }}>{dobra ? "🔥" : "🥶"} {dobra ? `${odm(n, "zwycięstwo", "zwycięstwa", "zwycięstw")} z rzędu` : `${odm(n, "porażka", "porażki", "porażek")} z rzędu`}</Text>
            </View>
          ); })()}
        prawy={<Text style={{ color: M.akcent, fontSize: 22, fontWeight: "900" }}>›</Text>}
        statystyki={[
          { e: "Miejsce", v: miejsce ? `${miejsce}.` : "—", kolor: M.akcent },
          { e: "Punkty", v: wiersz.pkt },
          { e: "Bramki", v: `${wiersz.bz}:${wiersz.bs}` },
          { e: "Forma", v: <KropkiFormy forma={wiersz.forma} rozmiar={13} /> },
        ]} />
      <PasekTerminow s={s} />{/* punkt 44: nadchodzące terminy z odliczaniem (engine/statystykiLigowe/terminy) */}

      <View style={[st.karta, { marginTop: 8 }]}>
        <Pressable style={[st.wiersz, { alignItems: "center" }]} onPress={() => setKariera(true)}>
          <TwarzSztabu s={s} klubId={s.mojKlub} osobaId="trener-moj" seed={s.trenerSeed ?? s.trener} wiek={wiekTreneraGracza(s)} rozmiar={56} zdjecie={s.trenerZdjecie} rola="trener" dna={s.trenerDna} />
          <View style={{ marginLeft: 12, flex: 1 }}>
            <Text style={[st.tekst, { fontWeight: "800", fontSize: 17 }]} numberOfLines={1}>{s.trener}</Text>
            {s.trenerLicencja ? <View style={{ marginTop: 1 }}><TekstZIkona tekst={`🎓 Licencja UEFA ${s.trenerLicencja}`} styl={{ color: M.akcent, fontWeight: "700", fontSize: 14 }} kolorIkony={M.akcent} /></View> : null}
            <Text style={[st.maly, { marginTop: 1 }]}>Kontrakt do {s.trenerKontraktDo ?? "—"}{latTrenera(s) === 0 ? " (ostatni sezon)" : ""} · {zl(s.trenerPensja ?? 0)}/sezon</Text>
          </View>
          <Text style={{ color: M.akcent, fontSize: 20, fontWeight: "900" }}>›</Text>
        </Pressable>
        <View style={[st.wiersz, { gap: 8, marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: K.linia, flexWrap: "wrap" }]}>
        <Pressable style={[st.przyciskMaly, { borderColor: K.niebieski }]} onPress={async () => {
          const r = await wybierzZdjecieDoKadru();
          if (r === "BRAK_PICKERA") { komunikat("Wgrywanie zdjęcia z telefonu wymaga pakietu expo-image-picker. Na komputerze (web) działa od razu."); return; }
          if (r) setKadrTrenera(r);
        }}>
          <TekstZIkona tekst={`📷 ${s.trenerZdjecie ? "Zmień" : "Wgraj"}`} styl={[st.przyciskMalyTekst, { color: K.niebieski }]} kolorIkony={K.niebieski} />
        </Pressable>
        <Pressable style={[st.przyciskMaly, { borderColor: M.akcent }]} onPress={() => setProfilTr(true)}>
          <TekstZIkona tekst={`✏️ Edytuj`} styl={[st.przyciskMalyTekst, { color: M.akcent }]} kolorIkony={M.akcent} />
        </Pressable>
        {s.trenerZdjecie ? (
          <Pressable style={[st.przyciskMaly, { borderColor: K.czerwony }]} onPress={() => { ustawWizerunek(s, OSOBA_TRENERA, undefined); odswiez(); }}>
            <Text style={[st.przyciskMalyTekst, { color: K.czerwony }]}>Usuń</Text>
          </Pressable>
        ) : null}
        </View>
        {kadrTrenera && <EdytorKadru zrodlo={kadrTrenera} tytul="📷 Zdjęcie trenera — kadr na twarz" onAnuluj={() => setKadrTrenera(null)} onGotowe={(k) => { setKadrTrenera(null); ustawWizerunek(s, OSOBA_TRENERA, k); odswiez(); }} />}
      </View>

      {/* skróty: sztab i finanse jako dwa kafle obok siebie (ds/ekrany → KafelSkrotu) */}
      <View style={{ flexDirection: "row", gap: 8, marginHorizontal: 12, marginTop: 8 }}>
        <KafelSkrotu ikona="🧰" tytul="Sztab" podpis="Zarządzaj" onPress={() => setSztabOtw(true)} />
        <KafelSkrotu ikona="💰" tytul="Finanse" podpis={zl(klub.kasa)} kolorPodpisu={klub.kasa < 0 ? K.czerwony : K.zielony} odznaka={s.kluby[s.mojKlub]?.karaPunktowa ? "kara" : undefined} onPress={() => setFinanse(true)} />
      </View>

      <KontraktTrenera s={s} odswiez={odswiez} />

      <OfertyPracyKarta s={s} odswiez={odswiez} />

      <DecyzjeRezysera s={s} odswiez={odswiez} />

      <View style={st.karta}>
        {/* nagłówek kolejki z kartką kalendarza (data gry, odwraca się przy zmianie dnia) i nastrojem dnia (dzień meczowy: puls) */}
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          {!s.koniecSezonu && (() => { let d: Date | null = null; try { d = dataGry(s); } catch { d = null; } return d && !isNaN(+d) ? <KartkaKalendarza data={d} meczowy={klimatDnia.dzien === "meczowy"} rozmiar={52} /> : null; })()}
          <View style={{ flex: 1 }}>
            <Text style={st.naglowek}>{s.koniecSezonu ? "Koniec sezonu" : `Kolejka ${s.kolejka + 1} z ${ileKolejek(s)}`}</Text>
            {!s.koniecSezonu && (() => {
              const kal = dataKolejki(s.sezon, ileKolejek(s), s.kolejka, kalMojejLigi(s));
              return (
                <Text style={[st.maly, { marginTop: -2, marginBottom: 4 }]}>
                  {kal.pierwszaWiosenna ? "❄️ Po przerwie zimowej · " : ""}{kal.tekst} · runda {kal.runda}
                </Text>
              );
            })()}
            {!s.koniecSezonu && (() => {
              // mechanizm pogody (engine/pogoda): aura dnia w mieście klubu — temperatura teraz, zjawisko dnia, pora roku
              let p: ReturnType<typeof pogodaDniaKlubu> | null = null;
              try { p = pogodaDniaKlubu({ ...s } as StanGry, s.mojKlub, undefined, 13); } catch { p = null; }
              if (!p) return null;
              const zj = p.zjawiska.find((z) => z.waga >= 0.3);
              return (
                <Text style={[st.maly, { marginTop: -2, marginBottom: 4 }]} numberOfLines={2}>
                  Dziś, {p.miasto}: <Text style={{ color: p.temp <= 0 ? "#8fc1ff" : p.temp >= 28 ? "#ffa25a" : K.tekst, fontWeight: "800" }}>{p.temp}°C</Text> ({p.tMin}…{p.tMax}°C), {zj ? zj.opis : p.nazwa} · {p.poraNazwa}{p.poraTermNazwa !== p.poraNazwa ? ` (termicznie: ${p.poraTermNazwa})` : ""}
                </Text>
              );
            })()}
            {!s.koniecSezonu && klimatDnia.dzien !== "zwykly" ? <Odznaka tekst={klimatDnia.podpis} puls={klimatDnia.dzien === "meczowy"} kolor={klimatDnia.dzien === "meczowy" ? "#ff5a5a" : undefined} /> : null}
          </View>
        </View>
        {s.koniecSezonu ? (
          <Text style={st.tekst}>{miejsce ? `Zajęliście ${miejsce}. miejsce (${wiersz.pkt} pkt).` : "Sezon zakończony."}</Text>
        ) : rywalId ? (<>
          {/* zapowiedź jak w transmisji: gospodarz — VS — gość */}
          {(() => { const dom = s.kluby[para![0]], gosc = s.kluby[para![1]]; const blok = (k: typeof dom, moj: boolean) => (
            <View style={{ flex: 1, alignItems: "center" }}>
              <View style={{ padding: 6, ...web({ filter: moj ? "drop-shadow(0 0 7px rgba(30,230,143,0.55))" : "drop-shadow(0 5px 7px rgba(0,0,0,0.45))" }) }}><Herb klub={k} rozmiar={62} /></View>{/* herb bez kafelka — „mój” klub: zielona poświata po kształcie herbu */}
              <Text numberOfLines={2} style={{ color: K.tekst, fontWeight: "900", fontSize: 13.5, textAlign: "center", marginTop: 6, textTransform: "uppercase", letterSpacing: 0.3, fontFamily: CZCIONKA }}>{k.nazwa}</Text>
            </View>);
            return (
              <Pressable accessibilityRole="button" accessibilityLabel="Zapowiedź meczu" onPress={() => setKartaM({ dom: dom.id, gosc: gosc.id, liga, kolejka: s.kolejka, rozgrywki: nazwaLigi(liga.nazwa) })} style={({ pressed }) => [st.wiersz, { alignItems: "center", marginTop: 4, marginBottom: 12, paddingVertical: 10, borderRadius: 14, backgroundColor: "rgba(0,0,0,0.25)", opacity: pressed ? 0.75 : 1, ...web({ backgroundImage: ("radial-gradient(80% 120% at 50% 50%, " + akcentA(0.10) + " 0%, rgba(0,0,0,0) 60%)") }) }]}>
                {blok(dom, dom.id === s.mojKlub)}
                <View style={{ alignItems: "center", paddingHorizontal: 6 }}>
                  <Text style={{ color: M.akcent, fontSize: 26, fontWeight: "900", fontStyle: "italic", fontFamily: CZCIONKA, ...web({ textShadow: ("0 0 14px " + akcentA(0.5)) }) }}>VS</Text>
                  <Text style={{ color: K.szary, fontSize: 10, fontWeight: "800", marginTop: 2 }}>zapowiedź ›</Text>
                </View>
                {blok(gosc, gosc.id === s.mojKlub)}
              </Pressable>);
          })()}
          <View style={st.wiersz}>
            <View style={{ flex: 1 }}>
              <Text style={st.tekst}>{para![0] === s.mojKlub ? "🏟 Mecz u siebie" : "🚌 Mecz wyjazdowy"} · rywal: <Text style={{ fontWeight: "800" }}>{s.kluby[rywalId].nazwa}</Text></Text>
              <Text style={st.maly}>{s.kolejka === 0 ? `inauguracja sezonu · ${s.kluby[para![0]].miasto}` : `rywal na ${tabela.findIndex((w) => w.klubId === rywalId) + 1}. miejscu`}</Text>
              {(() => { const b = bilansZRywalem(s, s.kluby[rywalId]?.nazwa ?? ""); return b.mecze ? <Text style={st.maly}>📜 Bilans: {b.w}W {b.r}R {b.p}P{b.ostatni ? ` · ostatnio ${b.ostatni.my}:${b.ostatni.oni}` : ""}</Text> : <Text style={st.maly}>📜 Pierwszy mecz z tym rywalem w Twojej karierze</Text>; })()}
              {jestDerby(s, s.mojKlub, rywalId) ? (
                <View style={{ marginTop: 5, alignSelf: "flex-start", backgroundColor: "rgba(255,100,112,0.16)", borderWidth: 1, borderColor: K.czerwony, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 }}>
                  <Text style={{ color: K.czerwony, fontWeight: "800", fontSize: 12 }}>⚔ {jestDerby(s, s.mojKlub, rywalId)} · mecz podwyższonego ryzyka</Text>
                </View>
              ) : jestPrzyjazn(s, s.mojKlub, rywalId) ? (
                <View style={{ marginTop: 5, alignSelf: "flex-start", backgroundColor: "rgba(63,212,127,0.16)", borderWidth: 1, borderColor: K.zielony, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 }}>
                  <Text style={{ color: K.zielony, fontWeight: "800", fontSize: 12 }}>🤝 {jestPrzyjazn(s, s.mojKlub, rywalId)}</Text>
                </View>
              ) : null}
              <View style={[st.wiersz, { gap: 8, marginTop: 8, flexWrap: "wrap" }]}>
                <Pressable style={[st.przyciskMaly, { alignSelf: "flex-start", borderColor: K.niebieski }]} onPress={() => setScout(rywalId)}>
                  <TekstZIkona tekst={`🔍 Scouting rywala`} styl={[st.przyciskMalyTekst, { color: K.niebieski }]} kolorIkony={K.niebieski} />
                </Pressable>
                <Pressable style={[st.przyciskMaly, { alignSelf: "flex-start", borderColor: M.akcent }]} onPress={() => setPodglad((v) => !v)}>
                  <TekstZIkona tekst={`📋 Podgląd meczu ${podglad ? "⌃" : "⌄"}`} styl={[st.przyciskMalyTekst, { color: M.akcent }]} kolorIkony={M.akcent} />
                </Pressable>
              </View>
              {podglad && (() => {
                const tab = tabelaLigi(s, liga);
                const wierszR = tab.find((w) => w.klubId === rywalId);
                const wierszMoj = tab.find((w) => w.klubId === s.mojKlub);
                const forma = (w?: typeof wierszR) => (w?.forma ?? []).slice(-5).join("") || "—";
                const seriaR = s.kluby[rywalId].seria ?? 0;
                const gospodarz = para![0];
                const prog = prognozaMeczu(s, s.kluby[gospodarz].miasto, s.kolejka, liga.terminarz.length), pog = prog.p;
                // H2H w tym sezonie
                const h2h: string[] = [];
                for (const kol of liga.wyniki) for (const w of kol ?? []) {
                  if ((w.dom === s.mojKlub && w.gosc === rywalId) || (w.dom === rywalId && w.gosc === s.mojKlub)) {
                    const uMnie = w.dom === s.mojKlub;
                    h2h.push(`${uMnie ? w.gd : w.gg}:${uMnie ? w.gg : w.gd}`);
                  }
                }
                const kluczowi = [...s.kluby[rywalId].zawodnicy].map((id) => s.zawodnicy[id]).filter(Boolean)
                  .sort((a, b) => b.umiej - a.umiej).slice(0, 4);
                return (
                  <View style={[st.karta, { marginTop: 8, backgroundColor: "rgba(255,255,255,0.03)" }]}>
                    <Text style={[st.tekst, { fontWeight: "800", marginBottom: 4 }]}>📋 {s.kluby[rywalId].nazwa}</Text>
                    <Text style={st.maly}>Pozycja: {tab.findIndex((w) => w.klubId === rywalId) + 1}. ({wierszR?.pkt ?? 0} pkt) · Ty: {tab.findIndex((w) => w.klubId === s.mojKlub) + 1}. ({wierszMoj?.pkt ?? 0} pkt)</Text>
                    <Text style={st.maly}>Forma rywala: <Text style={{ color: K.tekst, fontWeight: "700" }}>{forma(wierszR)}</Text> · Twoja: {forma(wierszMoj)}</Text>
                    <Text style={st.maly}>Styl gry rywala: <Text style={{ color: K.tekst, fontWeight: "700" }}>{stylRywala(s, rywalId)}</Text></Text>
                    {seriaR !== 0 && <Text style={[st.maly, { color: seriaR > 0 ? K.zielony : K.czerwony }]}>Passa rywala: {seriaR > 0 ? `🔥 ${odm(seriaR, "zwycięstwo", "zwycięstwa", "zwycięstw")} z rzędu` : `🥶 ${odm(-seriaR, "porażka", "porażki", "porażek")} z rzędu`}</Text>}
                    <Text style={st.maly}>Prognoza u gospodarza ({s.kluby[gospodarz].miasto}): {pog.ikona} {pog.nazwa}, {prog.temp}°C · pewność {prog.pewnosc}%{pog.gole < 1 ? " — trudne warunki" : ""}</Text>
                    {prog.szczegoly ? <Text style={st.maly}>{prog.szczegoly}</Text> : null}
                    {prog.temp >= 30 ? <Text style={[st.maly, { color: "#ffa25a" }]}>Upał w godzinie meczu — przy odczuwalnej powyżej 32°C sędzia zarządza przerwy na schłodzenie (ok. 30. i 75. minuty). Rotacja i nawodnienie.</Text>
                      : pog.kod === "snieg" ? <Text style={[st.maly, { color: "#8fc1ff" }]}>Śnieg w prognozie — jeśli płyta będzie pod śniegiem, sędzia zarządzi grę piłką zimową, linie odśnieżane przed meczem.</Text>
                      : prog.temp <= 0 ? <Text style={[st.maly, { color: "#8fc1ff" }]}>Mróz w godzinie meczu — dłuższa rozgrzewka, termika pod koszulkami; twarda murawa zwiększa ryzyko urazów.</Text> : null}
                    <Text style={st.maly}>Mecze w tym sezonie: {h2h.length ? h2h.join(", ") : "jeszcze nie graliście"}</Text>
                    <Text style={[st.maly, { marginTop: 4 }]}>Kluczowi zawodnicy rywala:</Text>
                    {kluczowi.map((z) => (
                      <Text key={z.id} style={st.maly}>  • {z.poz} {z.imie} {z.nazwisko} — OVR {Math.floor(z.umiej)}</Text>
                    ))}
                  </View>
                );
              })()}
            </View>
          </View>
        </>) : (
          <Text style={st.tekst}>W tej kolejce pauzujecie.</Text>
        )}
        {niedostepni.length > 0 && !s.koniecSezonu && (
          <Text style={[st.maly, { marginTop: 8, color: M.akcent }]}>
            Nie przyjdą: {niedostepni.map(([id, p]) => `${s.zawodnicy[id]?.nazwisko ?? "?"} (${p})`).join(", ")}
          </Text>
        )}
      </View>

      {s.puchar && s.puchar.przeciwnik && (s.puchar.faza === "regionalny" || s.puchar.faza === "glowny") && (() => {
        const rid = s.puchar.przeciwnik!;
        const ryw = s.kluby[rid];
        if (!ryw) return null;
        const ligaR = s.ligi.find((l) => l.kluby.includes(rid));
        const tabR = ligaR ? tabelaLigi(s, ligaR) : [];
        const wR = tabR.find((w) => w.klubId === rid);
        const forma = (wR?.forma ?? []).slice(-5).join("") || "—";
        const seriaR = ryw.seria ?? 0;
        const teraz = s.puchar.harmonogram?.includes(s.kolejka);
        let pog: { ikona: string; nazwa: string } = { ikona: "", nazwa: "—" }; // aura dnia u rywala z generatora pogody (wcześniej losowana przy każdym odświeżeniu)
        try { const pd = pogodaDniaKlubu({ ...s } as StanGry, rid); pog = { ikona: pd.ikona, nazwa: `${pd.nazwa}, ${pd.tMin}…${pd.tMax}°C` }; } catch { /* bez pogody */ }
        const kluczowi = [...ryw.zawodnicy].map((id) => s.zawodnicy[id]).filter(Boolean).sort((a, b) => b.umiej - a.umiej).slice(0, 4);
        return (
          <View style={st.karta}>
            <View style={[st.wiersz, { justifyContent: "space-between", alignItems: "center" }]}>
              <Text style={[st.naglowek, { flex: 1, marginRight: 8 }]} numberOfLines={2}>🏆 Puchar — {s.puchar.nazwaRundy}</Text>
              <Pressable style={[st.przyciskMaly, { borderColor: M.akcent, minHeight: 40, justifyContent: "center" }]} onPress={() => setPodgladP((v) => !v)}>
                <Text style={[st.przyciskMalyTekst, { color: M.akcent }]}>Podgląd {podgladP ? "⌃" : "⌄"}</Text>
              </Pressable>
            </View>
            <View style={st.wiersz}>
              <Herb klub={ryw} />
              <View style={{ marginLeft: 10, flex: 1 }}>
                <Text style={st.tekst}>{teraz ? `${ryw.nazwa} — gracie w tej kolejce` : `Ostatni rywal: ${ryw.nazwa} · kolejny po losowaniu rundy`}</Text>
                <Text style={st.maly}>{ligaR ? nazwaLigi(ligaR.nazwa) : "?"}{wR ? ` · ${tabR.findIndex((w) => w.klubId === rid) + 1}. miejsce` : ""}</Text>
              </View>
            </View>
            {podgladP && (
              <View style={[st.karta, { marginTop: 8, backgroundColor: "rgba(255,255,255,0.03)" }]}>
                <Text style={st.maly}>Forma rywala: <Text style={{ color: K.tekst, fontWeight: "700" }}>{forma}</Text></Text>
                {seriaR !== 0 && <Text style={[st.maly, { color: seriaR > 0 ? K.zielony : K.czerwony }]}>Passa rywala: {seriaR > 0 ? `🔥 ${odm(seriaR, "zwycięstwo", "zwycięstwa", "zwycięstw")} z rzędu` : `🥶 ${odm(-seriaR, "porażka", "porażki", "porażek")} z rzędu`}</Text>}
                <Text style={st.maly}>Siła rywala (śr. OVR 11 najlepszych): {(() => { const xi = [...ryw.zawodnicy].map((id) => s.zawodnicy[id]).filter(Boolean).sort((a, b) => b.umiej - a.umiej).slice(0, 11); return Math.round(xi.reduce((a, z) => a + z.umiej, 0) / Math.max(1, xi.length)); })()}</Text>
                <Text style={st.maly}>Pogoda ({ryw.miasto}): {pog.ikona} {pog.nazwa}</Text>
                {s.puchar.sciezka && s.puchar.sciezka.length > 0 && (
                  <Text style={st.maly}>Wasza droga w pucharze: {odm(s.puchar.sciezka.length, "runda", "rundy", "rund")} za sobą</Text>
                )}
                <Text style={[st.maly, { marginTop: 4 }]}>Kluczowi zawodnicy rywala:</Text>
                {kluczowi.map((z) => (
                  <Text key={z.id} style={st.maly}>  • {z.poz} {z.imie} {z.nazwisko} — OVR {Math.floor(z.umiej)}</Text>
                ))}
              </View>
            )}
          </View>
        );
      })()}

      <KartaWyzwania s={s} />
      {s.koniecSezonu && (magazyn || s.magazynSezon !== s.sezon) && <PodsumowanieSezonu s={s} onZamknij={() => { s.magazynSezon = s.sezon; setMagazyn(false); odswiez(); }} />}
      {s.koniecSezonu && s.barazeGracza?.sezon === s.sezon && (() => { const b = s.barazeGracza!; const nast = barazDoRozegrania(s); return (
        <View style={[st.karta, { borderColor: K.czerwony }]}>
          <Text style={st.naglowek}>⚔️ {b.nazwa}</Text>
          {b.mecze.map((m, i) => { const moj = m.dom === s.mojKlub || m.gosc === s.mojKlub; return (
            <View key={i} style={[st.wiersz, { gap: 6, paddingVertical: 5, borderBottomWidth: 1, borderBottomColor: K.linia, backgroundColor: moj ? akcentA(0.08) : "transparent" }]}>
              <Text style={[st.maly, { width: 74, fontSize: 11 }]}>{m.runda.replace(" baraży", "")}</Text>
              <Herb klub={s.kluby[m.dom]} rozmiar={18} /><Text style={[st.tekst, { flex: 1, fontSize: 12.5, fontWeight: moj ? "800" : "400" }]} numberOfLines={1}>{s.kluby[m.dom].nazwa} — {s.kluby[m.gosc].nazwa}</Text><Herb klub={s.kluby[m.gosc]} rozmiar={18} />
              <Text style={{ color: m.zwyc ? (m.zwyc === s.mojKlub ? K.zielony : moj ? K.czerwony : K.tekst) : M.akcent, fontWeight: "800", fontSize: 12, minWidth: 54, textAlign: "right" }}>{m.wynik ?? "—"}</Text>
            </View>); })}
          {nast ? (<>
            <Text style={[st.maly, { marginTop: 6 }]}>{nast.noga === 1 ? "Pierwszy mecz dwumeczu — remis możliwy, rozstrzygnięcie w rewanżu." : nast.noga === 2 ? "Rewanż — liczy się bilans dwumeczu; przy remisie dogrywka 2×15 i rzuty karne (regulamin PZPN)." : b.format ? `Jeden mecz, gospodarz z losowania · przy remisie ${b.dogrywka === false ? "od razu rzuty karne" : "dogrywka 2×15 i rzuty karne"}.` : `Jeden mecz u wyżej sklasyfikowanego · przy remisie ${b.dogrywka === false ? "od razu rzuty karne (regulamin ZPN)" : "dogrywka 2×15 i rzuty karne (regulamin PZPN)"}.`}</Text>
            <View style={[st.wiersz, { gap: 8, marginTop: 8 }]}>
              <Pressable style={[st.przycisk, { flex: 1, marginHorizontal: 0, marginTop: 0, marginBottom: 0, minHeight: 50, paddingVertical: 0, justifyContent: "center" }]} onPress={() => setBarazLive([nast.dom, nast.gosc])}><TekstZIkona tekst={`📺 Na żywo`} styl={st.przyciskTekst} kolorIkony={K.naZlocie} /></Pressable>
              <Pressable style={[st.przyciskMaly, { flex: 1, minHeight: 50, marginBottom: 0, alignItems: "center", justifyContent: "center" }]} onPress={() => { symulujBarazGracza(s); odswiez(); }}><Text style={st.przyciskMalyTekst}>⏩ Symuluj</Text></Pressable>
            </View></>) : <Text style={[st.maly, { marginTop: 6 }]}>Twoje baraże zakończone — rozstrzygnięcie (także pozostałych par) wejdzie w życie przy zakończeniu sezonu.</Text>}
        </View>); })()}
      {barazLive && (() => { const nast = barazDoRozegrania(s); return <MeczNaZywo s={s} para={barazLive} puchar={{ nazwa: `${s.barazeGracza?.nazwa ?? "Baraż"} — ${nast?.runda ?? ""}`, dogrywka: nast?.noga === 1 ? false : s.barazeGracza?.dogrywka ?? true, neutralny: false,
          remis: nast?.noga === 1, bilans: nast?.noga === 2 ? (() => { const n1 = s.barazeGracza!.mecze.find((x) => x.noga === 1)!; return { d: n1.gg ?? 0, g: n1.gd ?? 0 }; })() : undefined }} onAnuluj={() => setBarazLive(null)}
        onKoniec={(m) => { setBarazLive(null); zapiszBaraz(s, m.gd, m.gg, m.polowa >= 3, m.karne?.zwyciezca ? [m.karne.d.filter(Boolean).length, m.karne.g.filter(Boolean).length] : undefined); odswiez(); }} />; })()}
      {s.koniecSezonu && <FinalUefaPoSezonie s={s} odswiez={odswiez} />}
      {s.koniecSezonu && <Pressable style={[st.przyciskMaly, { marginHorizontal: 12, marginTop: 10 }]} onPress={() => setMagazyn(true)}><TekstZIkona tekst={`📺 Magazyn — podsumowanie sezonu`} styl={st.przyciskMalyTekst} /></Pressable>}
      {s.koniecSezonu ? (
        <Pressable style={st.przycisk} onPress={() => { const sezKon = s.sezon; nowySezon(s); const h = s.historia?.[s.historia.length - 1]; const tr = trofeaSezonuGracza(s, sezKon).filter((t) => !t.juniorzy && (t.model3d || t.medal)); const gl = glowneTrofeum(tr);
          if (((h && (h.wynik === "awans" || h.wynik === "mistrz" || h.puchar)) || gl) && s.fetaSezon !== sezKon) { s.fetaSezon = sezKon; setFetaTrofea(tr); setFeta(gl ? (gl.kod === "ekstraklasa-1" ? "MISTRZOSTWO POLSKI" : gl.kod === "pp-zdobywca" ? "PUCHAR POLSKI" : gl.forma === "medale" ? (gl.medal === "srebrny" ? "WICEMISTRZOSTWO" : "BRĄZOWE MEDALE") : /awans/.test(gl.kod) ? "AWANS" : gl.kod.startsWith("pp-") ? "PUCHAR" : "MISTRZOSTWO") : h?.wynik === "mistrz" ? "MISTRZOSTWO" : h?.wynik === "awans" ? "AWANS" : h?.puchar === "glowny" ? "PUCHAR POLSKI" : "PUCHAR ZPN"); } odswiez(); }}>
          <Text style={st.przyciskTekst}>Zakończ sezon — awanse i spadki ›</Text>
        </Pressable>
      ) : (
        <>
          {feta && (
            <Modal visible transparent animationType="fade" onRequestClose={() => setFeta(null)}>
              <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.85)", justifyContent: "center", padding: 14 }}>
                <Text style={{ color: M.akcent, fontSize: 30, fontWeight: "900", textAlign: "center", marginBottom: 8 }}>🏆 {feta}!</Text>
                {Platform.OS === "web" && grafika3D()
                  ? <Feta3D s={s} klub={s.kluby[s.mojKlub]} model={glowneTrofeum(fetaTrofea)?.model3d ?? null} tytul={glowneTrofeum(fetaTrofea)?.nazwa ?? (feta === "AWANS" ? "Awans" : feta === "MISTRZOSTWO" ? "Mistrzostwo" : feta === "PUCHAR POLSKI" ? "Puchar Polski" : "Puchar")} />
                  : <View style={{ alignItems: "center", paddingVertical: 18 }}>
                      <Herb klub={s.kluby[s.mojKlub]} rozmiar={110} />
                      <Text style={{ fontSize: 44, marginTop: 12 }}>🎉🏆🎉</Text>
                      <Text style={[st.tekst, { textAlign: "center", marginTop: 8, fontWeight: "800" }]}>{s.kluby[s.mojKlub].nazwa} — {feta === "AWANS" ? "awans!" : feta === "MISTRZOSTWO" ? "mistrzostwo!" : "puchar w gablocie!"}</Text>
                    </View>}
                {fetaTrofea.length > 0 && (
                  <View style={{ marginTop: 8 }}>
                    {fetaTrofea.map((t, i) => <Text key={i} style={{ color: "#f1dca0", textAlign: "center", fontSize: 13.5, fontWeight: "700" }}>{ikonaTrofeum(t)} {t.nazwa}{t.medal ? ` · ${t.medal === "zloty" ? "złote" : t.medal === "srebrny" ? "srebrne" : "brązowe"} medale dla zawodników` : ""}</Text>)}
                    <Text style={[st.maly, { textAlign: "center", fontSize: 11 }]}>Trofea trafiły do gabloty (Kariera trenera · Muzeum klubu).</Text>
                  </View>
                )}
                <Pressable style={st.przycisk} onPress={() => { setFeta(null); setFetaTrofea([]); }}><Text style={st.przyciskTekst}>Świętujemy — dalej ›</Text></Pressable>
              </View>
            </Modal>
          )}
          <PanelDnia s={s} odswiez={odswiez} pokazMecz={() => { if (rywalId) pokazMecz(); }} />
          <CoDzisWazne s={s} />
        </>
      )}

      <KafelkiPulpitu s={s} />

      <View style={st.karta}>
        <Text style={st.naglowek}>Zarząd · cel: {s.cel}</Text>
        {s.celDlugo && <Text style={[st.maly, { marginBottom: 4 }]}>🎯 Długofalowo: {s.celDlugo.opis} (do sezonu {sezonCelu(s.celDlugo.doSezonu)})</Text>}
        <View style={{ height: 10, backgroundColor: K.karta2, borderRadius: 5, overflow: "hidden", ...pasek3D }}>
          <View style={{ width: `${s.zarzad}%`, height: 10, backgroundColor: s.zarzad > 50 ? K.zielony : s.zarzad > 25 ? M.akcent : K.czerwony }} />
        </View>
        <Text style={[st.maly, { marginTop: 6 }]}>Zaufanie zarządu: {Math.round(s.zarzad)}%</Text>
        {s.zaufanieKibicow != null && (
          <>
            <View style={{ height: 8, backgroundColor: K.karta2, borderRadius: 4, overflow: "hidden", marginTop: 6, ...pasek3D }}>
              <View style={{ width: `${s.zaufanieKibicow}%`, height: 8, backgroundColor: s.zaufanieKibicow > 55 ? K.zielony : s.zaufanieKibicow > 30 ? M.akcent : K.czerwony }} />
            </View>
            <Text style={[st.maly, { marginTop: 4 }]}>❤ Zaufanie kibiców: {Math.round(s.zaufanieKibicow)}% <Text style={{ color: K.szary }}>(wpływa na frekwencję)</Text></Text>
          </>
        )}
        <Text style={[st.maly, { marginTop: 2 }]}>🎯 Za zrealizowanie celu: premia <Text style={{ color: M.akcent, fontWeight: "700" }}>{zl(premiaZaCel(s))}</Text> i wzrost zaufania.</Text>
      </View>

      {obozDostepny(s) && (
        <View style={st.karta}>
          <Text style={st.naglowek}>🏕 Przerwa — obóz piłkarski</Text>
          <Text style={[st.maly, { marginBottom: 6 }]}>Wyślij kadrę na zgrupowanie: rozwój (młodzi najwięcej), pełna forma i lepsze morale. Raz na sezon.</Text>
          {OBOZY.map((o, i) => (
            <View key={o.id} style={[st.wiersz, { justifyContent: "space-between", paddingVertical: 6, borderTopWidth: 1, borderTopColor: K.linia }]}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <Text style={[st.tekst, { fontSize: 14, fontWeight: "600" }]}>{o.nazwa}</Text>
                <Text style={st.maly}>{o.opis}</Text>
              </View>
              <Pressable style={[st.przyciskMaly, { borderColor: M.akcent }]} onPress={() => { const b = wyslijNaOboz(s, i); odswiez(); if (b) komunikat(b); }}>
                <Text style={[st.przyciskMalyTekst, { color: M.akcent }]}>{kosztObozu(s, i) === 0 ? "Za darmo" : zl(kosztObozu(s, i))}</Text>
              </Pressable>
            </View>
          ))}
        </View>
      )}

      <View style={st.karta}>
        <Text style={st.naglowek}>Finanse</Text>
        <Text style={[st.tytul, { color: klub.kasa < 0 ? K.czerwony : K.tekst }]}>{zl(klub.kasa)}</Text>
        <Text style={st.maly}>
          Na kolejkę: sponsor {zl(bilans.sponsor)} + bilety ~{zl(bilans.bilety)} − pensje {zl(bilans.pensje)} ={" "}
          <Text style={{ color: bilans.bilans < 0 ? K.czerwony : K.zielony }}>{zl(bilans.bilans)}</Text>
        </Text>
      </View>

      <View style={st.karta}>
        <View style={[st.wiersz, { gap: 10, marginBottom: 4 }]}>
          <KafelIkony znak="💬" rozmiar={34} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={[st.naglowek, { marginBottom: 0 }]}>Wiadomości</Text>
            <Text style={[st.maly, { fontSize: 12 }]}>Zarząd, media, sztab i rynek</Text>
          </View>
          {s.wiadomosci.length > 0 && <Odznaka tekst={`${Math.min(s.wiadomosci.length, 12)}`} />}
        </View>
        {s.wiadomosci.length === 0 && <PustyStan maly ikona="📭" tytul="Skrzynka pusta" podpowiedz="Wiadomości od zarządu, mediów i sztabu pojawią się tutaj." />}
        {/* skrzynka jak w FM: ikona tematu w kółku, treść, nowa wiadomość wyróżniona */}
        {/* ważne wiadomości (nagroda, zarząd, trofea, awanse) przypięte, gdy zasłania je natłok nowych (engine/skrzynka.ts) */}
        {przypieteWiadomosci(s, wszystkieWiad ? 12 : 5).map((w, i) => (
          <View key={`p${i}`} style={[st.wiersz, { alignItems: "flex-start", gap: 8, paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: K.linia }]}>
            <Text style={{ color: M.akcent, fontSize: 9.5, fontWeight: "900", letterSpacing: 1.2, marginTop: 3 }}>WAŻNE</Text>
            <Text style={[st.maly, { flex: 1, minWidth: 0, color: K.tekst, fontSize: 13, lineHeight: 18 }]}>{ujednolicNazwyLig(w.tekst, s.ligi).replace(/ {2,}/g, " ")}</Text>
          </View>
        ))}
        {s.wiadomosci.slice(0, wszystkieWiad ? 12 : 5).map((w, i) => {
          const m = w.tekst.match(/^([^\w\sĄĆĘŁŃÓŚŹŻąćęłńóśźż„"'(«\-–—]{1,4})\s+/);
          const ik = m ? m[1] : "📰"; const tekst = ujednolicNazwyLig(m ? w.tekst.slice(m[0].length) : w.tekst, s.ligi).replace(/ {2,}/g, " ").replace(/ ([,.;:!?])(?=\s|$)/g, "$1"); // jednoimienni zawodnicy („ Adriano”) i puste wstawki nie zostawiają podwójnych spacji
          return (
            <View key={i} style={[st.wiersz, { alignItems: "flex-start", gap: 10, paddingVertical: 9, paddingHorizontal: i === 0 ? 8 : 0, marginHorizontal: i === 0 ? -8 : 0, borderRadius: i === 0 ? 10 : 0, borderTopWidth: i > 1 ? 1 : 0, borderTopColor: K.linia, backgroundColor: i === 0 ? akcentA(0.07) : "transparent" }, kaskada(i, 35)]}>
              <View style={{ width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: i === 0 ? akcentA(0.16) : "rgba(255,255,255,0.05)", borderWidth: 1, borderColor: i === 0 ? akcentA(0.6) : K.linia }}>
                <IkonaLubEmoji znak={ik} rozmiar={16} kolor={i === 0 ? M.akcent : "#b9c8da"} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                {i === 0 ? <Text style={{ color: M.akcent, fontSize: 9.5, fontWeight: "900", letterSpacing: 1.2, marginBottom: 1 }}>NAJNOWSZA</Text> : null}
                <Text style={[st.maly, { color: i === 0 ? K.tekst : "#c3d0df", fontSize: 13, lineHeight: 18, fontWeight: i === 0 ? "600" : "400" }]}>{tekst}</Text>
              </View>
            </View>
          );
        })}
        {s.wiadomosci.length > 5 && (
          <Pressable onPress={() => setWszystkieWiad((x) => !x)} accessibilityRole="button" accessibilityState={{ expanded: wszystkieWiad }} style={{ minHeight: 44, alignItems: "center", justifyContent: "center", borderTopWidth: 1, borderTopColor: K.linia }}>
            <Text style={{ color: M.akcent, fontWeight: "800", fontSize: 13.5 }}>{wszystkieWiad ? "Zwiń ▲" : `Pokaż więcej (${Math.min(12, s.wiadomosci.length) - 5}) ▼`}</Text>
          </Pressable>
        )}
      </View>

      {s.historia.length > 0 && (
        <View style={st.karta}>
          <Text style={st.naglowek}>Historia kariery</Text>
          {s.historia.map((h) => (
            <Text key={h.sezon} style={st.maly}>
              {sezonTxt(h.sezon)}: {h.liga}, {h.miejsce}. miejsce {h.wynik === "awans" ? "⬆ awans" : h.wynik === "spadek" ? "⬇ spadek" : h.wynik === "mistrz" ? "🏆 mistrz Polski" : ""}
            </Text>
          ))}
        </View>
      )}
      </KolumnyUkladu>
      <WidokKlubu s={s} klubId={widokKlub} onClose={() => setWidokKlub(null)} odswiez={odswiez} />
      <KarieraTrenera s={s} widoczny={kariera} onClose={() => setKariera(false)} odswiez={odswiez} />
      {profilTr && <ProfilTrenera s={s} widoczny={profilTr} onClose={() => setProfilTr(false)} odswiez={odswiez} />}
      <Scouting s={s} rywalId={scout} onClose={() => setScout(null)} />
      <KartaMeczu s={s} mecz={kartaM} onClose={() => setKartaM(null)} />
      <Sztab s={s} widoczny={sztabOtw} onClose={() => setSztabOtw(false)} odswiez={odswiez} />
      <Finanse s={s} widoczny={finanse} onClose={() => setFinanse(false)} />
      <KonferencjaEkran s={s} odswiez={odswiez} />
    </ScrollView>
  );
}

