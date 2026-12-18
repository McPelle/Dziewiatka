// Ekran kariery zawodnika (łatka 2.0.0): belka w barwach klubu z twarzą zawodnika, zakładki „Mój zawodnik” | „Kalendarz” |
// „Mecze” | „Tabela” | „Dziennik”, a na dole stały pasek dnia z „Dalej” i „Do następnego meczu”. Dane wyłącznie z selektorów
// silnika (src/engine/karieraZawodnika — README.md); jedyne akcje: dzień po dniu, zajęcia dodatkowe, numer, zapis do slotu.
import { ZmianaNapisu } from "./KartaNapisu";
import { napisZawodnika } from "../../engine/napisKoszulki";
import { bezZrodel } from "../../engine/bezZrodel"; // teksty dla gracza bez źródeł i paragrafów
import { HerbKlubuNazwa } from "../HerbKlubuNazwa"; // herb przy klubie z historii kariery (strażnik herb-nazwy)
import { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import type { StanGry } from "../../engine/types";
import {
  profilZawodnika, decyzjaTrenera, statystykiSezonu, statystykiKariery, ostatnieMecze, najblizszeMecze, postepCelow,
  porownanieZRowiesnikami, dziennikZawodnika, przepisyKariery, mojZawodnik, kzStan, ustawAktywnosc, ustawAktywnoscDnia, wolneNumery, wybierzNumer,
  dalejDzienZawodnika, zapiszMeczNaZywoZawodnika, przygotujMeczZawodnika, anulujMeczZawodnika, statusTekst, nazwaFokusu, GRUPY_TRENINGU, INTENSYWNOSC, galeriaWygladu, czyKoniecKariery, dalejDzienPoKarierze,
  type AktywnoscDnia, type MeczZawodnika, type RaportDnia, type IntensywnoscTreningu, type StatySezonu,
} from "../../engine/karieraZawodnika";
import { dzisData } from "../../engine/karieraZawodnika/wspolne";
import { ETYKIETA_ATRYB } from "../../engine/atrybuty";
import type { AtrybutKlucz } from "../../engine/types";
import { BelkaEkranu } from "../ds/naglowki";
import { NaglowekZakladki, TytulSekcji } from "../ds/ekrany";
import { belkaZakladkiZawodnika } from "./belkiZakladek"; // 1.16: belki zakładek jak u menedżera (NaglowekZakladki)
import { KOL, ODST, PROM } from "../ds/tokeny";
import { Herb } from "../Herb";
import { Twarz, TwarzZawodnika } from "../Twarz";
import { OcenaOVR, PasekAtrybutu, Sekcja, SiatkaKafli, WierszDanych } from "../komponenty";
import { Tabela } from "../Tabela";
import { paletaKlubu } from "../motyw";
import { CZCIONKA, K, st, web } from "../styl";
import { odm, zl } from "../../engine/losuj";
import { komunikat, potwierdz } from "../okna";
import { zapiszSlot } from "../zapis";
import { KartaKolekcjonerska } from "../KartaKolekcjonerska";
import { SprzetZawodnika } from "../SprzetZawodnika";
import { HistoriaKariery } from "../HistoriaKariery";
import { PierscienOVR } from "../WykresyZawodnika";
import { ProfilZawodnika } from "../ProfilZawodnika"; // pełna karta menedżera (uraz, biografia, statystyki w barwach klubu, kadra) — na kopii stanu
import { KartaWychowankaModal } from "../akademia/KartaWychowanka"; // karta wychowanka akademii (szkoła, testy, urazy wzrostowe)
import { BiografiaZawodnika } from "../BiografiaZawodnika";
import { ListaWiadomosci } from "../ListaWiadomosci"; // ta sama skrzynka co na Pulpicie menedżera
import { wiadomosciZawodnika } from "../../engine/skrzynka";
import { opisPowrotu } from "../../engine/urazy";
import { statyKlubowe } from "../../engine/statyKlubowe";
import { naKadrze } from "../../engine/generatorReprezentacji";
import { OSIAGNIECIA_ZAWODNIKA } from "../../engine/osiagniecia"; // ten sam mechanizm osiągnięć co u trenera
import { Samouczek, KROKI_ZAWODNIKA } from "../Samouczek"; // powołania — ten sam rejestr co u menedżera
import { SwiatZawodnika, kopiaDoOdczytu } from "./SwiatZawodnika"; // hub „Świat”: ekrany menedżera tylko do odczytu
import { RaportMeczuZawodnika, kolorNoty, klubPoNazwie, ROLA_MECZU } from "./RaportMeczuZawodnika";
import { SzatniaZawodnika } from "./SzatniaZawodnika"; // 2.0.1: szatnia i trener
import { PanelBarazy } from "../PanelBarazy"; // baraże — ten sam panel co na Pulpicie menedżera
import { SekcjeOkresu } from "../SekcjeOkresu"; // okres przygotowawczy — te same sekcje co u menedżera (podgląd)
import { TreningNaZywo } from "../TreningNaZywo"; // ten sam trening na żywo 3D co u menedżera — prowadzi trener AI
import { dzisiaj } from "../../engine/dzien";
import { BocznyPasek } from "../ds/uklad"; // ten sam boczny pasek co u menedżera (komputer, tablet poziomo)
import { useUklad } from "../ds/responsywnosc";
import { PasekDolny } from "../ds/pasekDolny"; // ten sam dolny pasek co kariera menedżera (App.tsx)
import { ObszarZChowanymPaskiem } from "../ds/chowanyPasek";
import { SiatkaDzialow } from "../ds/siatkaDzialow"; // ta sama siatka działów co „Więcej” menedżera
import { type ZakZawodnika, MENU_ZAWODNIKA, MENU_PO_KARIERZE, DZIALY_ZAWODNIKA, GRUPY_DZIALOW, KOLOR_DZIALOW } from "../ds/menuKariery"; // menu obu karier w jednym miejscu
import { IKONY_MENU } from "../zasoby/ikonyMenu";
import { leniwy } from "../leniwe/leniwy";
import { grafika3D } from "../leniwe/grafika";
import type { MeczLive } from "../../engine/meczNaZywo";
import { KontraktZawodnika } from "./KontraktZawodnika"; // 2.0.2: kontrakty i transfery
import { ZycieZawodnika } from "../smaczki/PanelZycia"; // 2.0.6: jedna zakładka „Życie” — części A i B (wspólne z profilem u menedżera)
import { PanelKadry, PanelMediow, PanelSponsora } from "../rozglos/PanelRozglosu"; // 2.0.4: kadra, media, sponsor (wspólne z profilem u menedżera)
import { meczNaZywoDnia, zakonczMeczZawodnika, poMeczuNaZywoZawodnika, dzienMeczuZawodnika, doMeczuZawodnika, type MeczDniaZawodnika } from "../../engine/karieraZawodnika/mecz"; // 2.0.3: mecz z oczu zawodnika
import { kluczDnia } from "../../engine/planDnia";
// kalendarz 1:1 z karierą menedżera: te same komponenty (PanelDnia → PanelOkresu, KalendarzMiesiac, KartaDnia, PrzejscieDnia)
import { PanelDnia } from "../PanelDnia";
import { PrzejscieDnia } from "../PrzejscieDnia";
import { kartaDnia, type DzienKarty, type PerspektywaZawodnika } from "../perspektywaKalendarza";
import { MeczNaZywo } from "../MeczNaZywo";
import { PrzejscieZakladki } from "../ds/przejscia";
import { KolumnyUkladu } from "../ds/uklad";
import { rozmiarWLiniach } from "../ds/tekst";
import { DecyzjaOKoncu, PoKarierze } from "./PoKarierze"; // 2.0.5: koniec kariery i życie po niej
import { PanelHaliPlazy } from "../futsalPlaza/PanelHaliPlazy"; // 2.0.6 B: futsal i piłka plażowa

type Zak = ZakZawodnika;
const DNI_TYG = ["niedziela", "poniedziałek", "wtorek", "środa", "czwartek", "piątek", "sobota"];
const PL = (x: number, m = 1) => x.toFixed(m).replace(".", ",");
const IKONA_DNIA: Record<string, string> = { mecz: "⚽", europa: "⭐", puchar: "🏆", trening: "🏋", odprawa: "📋", regeneracja: "🩺", wolne: "☕" };
const STATUS_KOLOR: Record<string, string> = { XI: "#3fd47f", lawka: "#ffce47", pozaKadra: "#ff9f43", kontuzja: "#ff6470", zawieszenie: "#ff6470", zaMlody: "#9db0c6", niedostepny: "#ff6470" };
const STATUS_NAZWA: Record<string, string> = { XI: "PIERWSZY SKŁAD", lawka: "ŁAWKA", pozaKadra: "POZA KADRĄ", kontuzja: "URAZ", zawieszenie: "PAUZA", zaMlody: "ZA MŁODY", niedostepny: "NIEDOSTĘPNY" };

export function opisAktywnosci(a: AktywnoscDnia): string {
  return a.rodzaj === "trening1na1" ? `Trening 1:1 — ${nazwaFokusu(a.fokus).toLowerCase()} (${INTENSYWNOSC[a.intensywnosc].opis})` : a.rodzaj === "odpoczynek" ? "Odpoczynek" : "Tylko zajęcia z drużyną";
}
const kz0 = (s: StanGry) => kzStan(s).druzyna;
const nazwaDruzyny = (d: string) => (d === "seniorzy" ? "Seniorzy" : d === "U17" ? "U-17" : d === "U19" ? "U-19" : d);

// scena 3D paska nagłówka — ta sama co u menedżera (szatnia, tablica tabeli, mecze); zakładka KZ → scena
const ScenaNaglowka = leniwy<{ s: StanGry; zakladka: string }>(() => import("../tlo3d/ScenaNaglowka").then((m) => m.ScenaNaglowka), { opoznij: 900 });
const SCENA_ZAKLADKI: Partial<Record<Zak, string>> = { wiecej: "wiecej", zawodnik: "sklad", szatnia: "sklad", kontrakt: "transfery", kalendarz: "pulpit", mecze: "mecze", tabela: "tabela", dziennik: "pulpit", swiat: "wiecej" };

export function KarieraZawodnika({ s, odswiez, onMenu, onKarieraTrenera }: { s: StanGry; odswiez: () => void; onMenu: () => void; onKarieraTrenera?: (s: StanGry) => void }) {
  const koniec = czyKoniecKariery(s);
  const [zak0, setZak] = useState<Zak>(koniec ? "poKarierze" : "zawodnik");
  const zak: Zak = koniec && !MENU_PO_KARIERZE.some(([k]) => k === zak0) ? "poKarierze" : zak0;
  const u = useUklad();
  const zakladki = koniec ? MENU_PO_KARIERZE : MENU_ZAWODNIKA;
  // pozycja menu podświetlona dla działu (działy z huba „Więcej” podświetlają „Więcej” — jak podstrony u menedżera)
  const zakMenu: Zak = zakladki.some(([k]) => k === zak) ? zak : "wiecej";
  const pozycjeMenu = zakladki.map(([id, emoji, nazwa, ik], i) => ({ id, nazwa, emoji, ikona: ik ? IKONY_MENU[ik] : undefined, skrot: String(i + 1) }));
  // P10: zmiana zakładki jak u menedżera (ds/przejscia: belka barw + wjazd treści z kierunku zakładki; „ogranicz ruch” — bez ruchu)
  const kierZak = useRef<1 | -1>(1); const poprzZak = useRef(zak);
  if (poprzZak.current !== zak) { const ia = zakladki.findIndex(([k]) => k === poprzZak.current), ib = zakladki.findIndex(([k]) => k === zak); kierZak.current = ia >= 0 && ib >= 0 && ib < ia ? -1 : 1; poprzZak.current = zak; }
  // skróty klawiszowe 1–9 (zakładki) — jak w karierze menedżera
  useEffect(() => {
    if (Platform.OS !== "web" || typeof window === "undefined") return;
    const k = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (e.ctrlKey || e.metaKey || e.altKey || (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
      const i = Number(e.key) - 1; if (Number.isInteger(i) && i >= 0 && i < zakladki.length) setZak(zakladki[i][0]);
    };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, [zakladki]);
  const [pracuje, setPracuje] = useState<null | "dzien" | "mecz">(null);
  const [ostatni, setOstatni] = useState<RaportDnia | null>(null);
  const [okno, setOkno] = useState<{ mecze: MeczZawodnika[]; raport?: RaportDnia | null; przewinieto?: number } | null>(null);
  const [zapisuje, setZapisuje] = useState(false);
  const kz = kzStan(s);
  // po końcu kariery zawodnik jest poza kadrą — nagłówek z kopii w s.poKarierze (ta sama osoba)
  const z = s.zawodnicy[kz.zawodnikId] ?? s.poKarierze?.zawodnik ?? mojZawodnik(s);
  const klub = s.kluby[s.mojKlub];
  const pal = paletaKlubu(klub.nazwa);
  const dzis = dzisData(s);
  const dataTxt = `${DNI_TYG[dzis.getDay()]}, ${String(dzis.getDate()).padStart(2, "0")}.${String(dzis.getMonth() + 1).padStart(2, "0")}.${dzis.getFullYear()}`;

  // „Dalej”: ta sama kartka zmiany dnia co u menedżera (PrzejscieDnia — dzień liczony w tle animacji); dzień meczu bez kartki
  // (mecz rozgrywa się od razu, jak u menedżera) — wtedy kółko na przycisku
  const [przejscie, setPrzejscie] = useState<{ stary: DzienKarty; licz: () => DzienKarty | null } | null>(null);
  const pokazRaport = (r: RaportDnia) => { setOstatni(r); if (r.mecz) setOkno({ mecze: r.mecze?.length ? r.mecze : [r.mecz], raport: r }); };
  const liczDzien = (): DzienKarty | null => {
    let r: RaportDnia | null = null;
    try { r = koniec ? dalejDzienPoKarierze(s) : dalejDzienZawodnika(s); pokazRaport(r); }
    catch (e) { komunikat(`Błąd dnia: ${e instanceof Error ? e.message : e}`); }
    odswiez();
    return r?.mecz ? null : kartaDnia(s);
  };
  const dalej = () => {
    if (pracuje || przejscie) return;
    const stary = kartaDnia(s);
    let meczowy = false; try { meczowy = !koniec && dzienMeczuZawodnika(s); } catch { meczowy = false; }
    if (stary && !meczowy) { setPrzejscie({ stary, licz: liczDzien }); return; }
    setPracuje("dzien");
    setTimeout(() => { liczDzien(); setPracuje(null); }, 30);
  };
  // „Do meczu”: przewija dni i ZATRZYMUJE SIĘ w dniu meczu (jak doMeczu menedżera) — mecz na żywo w 3D albo „Dalej” (symulacja)
  const doMeczu = () => {
    if (pracuje || przejscie) return; setPracuje("mecz");
    setTimeout(() => {
      try {
        const { raporty, dzienMeczu } = doMeczuZawodnika(s);
        const r = raporty[raporty.length - 1];
        if (r) pokazRaport(!r.mecz ? { ...r, wpisy: [`⏩ Przewinięto ${odm(raporty.length, "dzień", "dni", "dni")}${dzienMeczu ? " — dziś mecz: zagraj na żywo (📺) albo „Dalej” (symulacja)." : "."}`, ...r.wpisy] } : r);
        if (dzienMeczu) setZak("kalendarz");
      } catch (e) { komunikat(`Błąd: ${e instanceof Error ? e.message : e}`); }
      setPracuje(null); odswiez();
    }, 30);
  };
  // mecz na żywo z oczu zawodnika (ten sam MeczNaZywo / Mecz3D co u menedżera; wynik idzie do protokołu)
  const [naZywo, setNaZywo] = useState<MeczDniaZawodnika | null>(null);
  const meczDnia = useMemo(() => { try { return meczNaZywoDnia(s); } catch { return null; } }, [s, `${s.licznikDni}|${s.dzien}|${s.kolejka}|${s.sezon}|${s.okres?.dzien}|${!!s.meczLive}|${!!s.meczLivePuchar}|${!!s.meczLiveSparing}|${!!s.meczLiveJun}|${s.taktyka.sklad.join()}`]); // eslint-disable-line react-hooks/exhaustive-deps
  const zagrajNaZywo = () => { if (!pracuje && meczDnia) setNaZywo(przygotujMeczZawodnika(s, meczDnia)); };
  const poMeczu = (m: MeczLive, md?: MeczDniaZawodnika) => {
    setNaZywo(null);
    try { pokazRaport(md ? zakonczMeczZawodnika(s, m, md) : poMeczuNaZywoZawodnika(s, m)); }
    catch (e) { komunikat(`Błąd meczu: ${e instanceof Error ? e.message : e}`); }
    odswiez();
  };
  const perspektywa: PerspektywaZawodnika = {
    zawodnikId: kz.zawodnikId, dalej, doMeczu, poMeczu, pracuje: !!pracuje || !!przejscie,
    raport: ostatni ? { ikona: IKONA_DNIA[ostatni.typ] ?? (ostatni.typ === "okres" ? "🏃" : "📅"), data: ostatni.data, tytul: ostatni.tytul, wpisy: ostatni.wpisy } : null,
    planDnia: (data) => <PlanZajec s={s} odswiez={odswiez} iso={kluczDnia(data)} etykieta={`${DNI_TYG[data.getDay()]} ${String(data.getDate()).padStart(2, "0")}.${String(data.getMonth() + 1).padStart(2, "0")}`} />,
    wlasnyPlan: (data) => !!kz.planDni?.[kluczDnia(data)],
    zagraj: zagrajNaZywo, meczDnia,
    zapiszMecz: (m, rozgrywki) => { zapiszMeczNaZywoZawodnika(s, m, rozgrywki); },
  };
  // trening na żywo 3D — ten sam co u menedżera; zajęcia prowadzi trener AI, wynik przez s.treningLive
  const [treningLive, setTreningLive] = useState(false);
  const treningDzis = !meczDnia && !czyKoniecKariery(s) && !s.okres && !s.koniecSezonu && kz.druzyna === "seniorzy" && (() => { try { return dzisiaj(s).typ === "trening"; } catch { return false; } })();
  const zapiszGre = () => {
    if (zapisuje) return; setZapisuje(true);
    zapiszSlot(s).then((m) => komunikat(`Zapisano: ${m.nazwa}.`), (e) => komunikat(e instanceof Error ? e.message : String(e))).finally(() => setZapisuje(false));
  };

  return (
    <View style={{ flex: 1, flexDirection: u.boczneMenu ? "row" : "column" }}>
    {u.boczneMenu ? <BocznyPasek pozycje={pozycjeMenu} aktywna={zakMenu} na={setZak} akcent={pal.akcent} /> : null}
    <View style={st.ekran}>
      <BelkaEkranu nadtytul="Kariera zawodnika" tytul={`${z.imie} ${z.nazwisko}`} podtytul={koniec ? `Po karierze · ${dataTxt}` : `${klub.nazwa} · ${nazwaDruzyny(kz.druzyna)} · ${dataTxt}`}
        znak={<TwarzZawodnika s={s} z={z} rozmiar={40} />} onWstecz={onMenu} barwy={{ tlo: pal.tlo, akcent: pal.akcent, akcent2: pal.akcent2 }}
        // P10: na telefonie i tablecie żywa scena 3D zakładki POD belką (jak pasek kariery menedżera — ten sam ScenaNaglowka, jeden renderer)
        tlo={!u.boczneMenu && Platform.OS === "web" && grafika3D() ? <ScenaNaglowka s={s} zakladka={SCENA_ZAKLADKI[zak] ?? "pulpit"} /> : undefined}
        prawy={<Pressable onPress={zapiszGre} accessibilityRole="button" accessibilityLabel="Zapisz grę" style={({ pressed }) => ({ minHeight: 44, paddingHorizontal: 12, borderRadius: PROM.m, justifyContent: "center", backgroundColor: pressed ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.25)", borderWidth: 1, borderColor: "rgba(255,255,255,0.2)" })}>
          {zapisuje ? <ActivityIndicator color={pal.akcent} /> : <Text style={{ color: "#fff", fontWeight: "800", fontSize: 13, fontFamily: CZCIONKA }}>Zapisz</Text>}
        </Pressable>} />
      {u.boczneMenu && Platform.OS === "web" && grafika3D() ? <View pointerEvents="none" style={{ height: 96, overflow: "hidden", borderBottomWidth: 1, borderBottomColor: KOL.linia }}><ScenaNaglowka s={s} zakladka={SCENA_ZAKLADKI[zak] ?? "pulpit"} /></View> : null}
      {/* telefon: dolny pasek jak u menedżera (chowa się przy przewijaniu w dół) — pasek dnia zostaje nad nim */}
      <ObszarZChowanymPaskiem klucz={zak} wlaczony={!u.boczneMenu} pasek={!u.boczneMenu ? <PasekDolny pozycje={pozycjeMenu} aktywna={zakMenu} na={setZak} akcent={pal.akcent} u={u} /> : null}>
      <PrzejscieZakladki klucz={zak} kierunek={kierZak.current} akcent={pal.akcent} akcent2="#ffffff">
      <ScrollView key={zak} style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 20 }}>
        {zakMenu === "wiecej" && zak !== "wiecej" ? (
          <Pressable onPress={() => setZak("wiecej")} accessibilityRole="button" accessibilityLabel="Wróć do działów" style={({ pressed }) => [st.chip, { alignSelf: "flex-start", marginHorizontal: 12, marginTop: 10, opacity: pressed ? 0.8 : 1 }]}>
            <Text style={{ color: K.tekst, fontWeight: "800", fontSize: 13, fontFamily: CZCIONKA }}>‹ Więcej · {DZIALY_ZAWODNIKA.find((d) => d.key === zak)?.nazwa}</Text>
          </Pressable>
        ) : null}
        {(() => { let b: ReturnType<typeof belkaZakladkiZawodnika> = null; try { b = belkaZakladkiZawodnika(s, zak); } catch { b = null; } return b ? <NaglowekZakladki key={`belka-${zak}`} nadtytul={b.nadtytul} tytul={b.tytul} podtytul={b.podtytul} statystyki={b.statystyki.length ? b.statystyki : undefined}
          znak={zak === "zawodnik" || zak === "wiecej" || zak === "poKarierze" ? <TwarzZawodnika s={s} z={z} rozmiar={44} /> : undefined} ikona={b.ikona} /> : null; })()}
        {zak === "wiecej" && <SiatkaDzialow dzialy={DZIALY_ZAWODNIKA} grupy={GRUPY_DZIALOW} kolory={KOLOR_DZIALOW} na={(d) => setZak(d.key)} />}
        {ostatni && !okno && zak !== "kalendarz" ? <KartaDnia r={ostatni} onZamknij={() => setOstatni(null)} /> : null}
        {zak === "zawodnik" && <MojZawodnik s={s} />}
        {zak === "szatnia" && <SzatniaZawodnika s={s} odswiez={odswiez} />}
        {zak === "kontrakt" && <KontraktZawodnika s={s} odswiez={odswiez} />}
        {zak === "zycie" && <ZycieZawodnika s={s} zid={z.id} odswiez={odswiez} />}
        {zak === "halaPlaza" && <PanelHaliPlazy s={s} zid={z.id} odswiez={odswiez} />}
        {zak === "kadra" && <PanelKadry s={s} zid={z.id} odswiez={odswiez} />}
        {zak === "media" && <PanelMediow s={s} zid={z.id} odswiez={odswiez} />}
        {zak === "sponsor" && <PanelSponsora s={s} zid={z.id} odswiez={odswiez} />}
        {zak === "kalendarz" && <KalendarzZawodnika s={s} odswiez={odswiez} zawodnik={perspektywa} />}
        {zak === "mecze" && <Mecze s={s} pokaz={(m) => setOkno({ mecze: [m] })} />}
        {zak === "tabela" && <TabelaOdczyt s={s} />}
        {zak === "dziennik" && <DziennikZawodnika s={s} />}
        {zak === "swiat" && <SwiatZawodnika s={s} zawodnik={perspektywa} />}
        {zak === "poKarierze" && <PoKarierze s={s} odswiez={odswiez} onKarieraTrenera={onKarieraTrenera} />}
        {zak === "dziennik" && !koniec ? <DecyzjaOKoncu s={s} odswiez={odswiez} /> : null}
      </ScrollView>
      </PrzejscieZakladki>
      {/* pasek dnia: data, „Dalej” (jeden dzień) i „Do następnego meczu” (szybki mecz) — kciuk, bezpieczny obszar u dołu */}
      {koniec ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, padding: ODST.m, borderTopWidth: 1, borderTopColor: KOL.linia, backgroundColor: "rgba(6,10,17,0.97)", ...web({ paddingBottom: "max(10px, env(safe-area-inset-bottom))" }) }}>
          <Text style={[st.maly, { color: K.tekst, flex: 1 }]} numberOfLines={2}>👟 {kz.koniec?.opis}</Text>
          <Pressable onPress={dalej} disabled={!!pracuje} accessibilityRole="button" accessibilityLabel="Dalej" style={[st.przycisk, { flex: 0.8, marginHorizontal: 0, marginTop: 0, marginBottom: 0, minHeight: 50, justifyContent: "center", opacity: pracuje ? 0.6 : 1 }]}>
            {pracuje === "dzien" ? <ActivityIndicator color={K.naZlocie} /> : <Text style={st.przyciskTekst} numberOfLines={1}>Dalej ›</Text>}
          </Pressable>
        </View>
      ) : <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: ODST.m, paddingTop: 8, paddingBottom: 10, borderTopWidth: 1, borderTopColor: KOL.linia,
        backgroundColor: "rgba(6,10,17,0.97)", ...web({ paddingBottom: "max(10px, env(safe-area-inset-bottom))", backgroundImage: "linear-gradient(180deg, rgba(20,32,50,0.97) 0%, rgba(6,10,17,0.99) 100%)", boxShadow: "0 -8px 20px rgba(0,0,0,0.5)" }) }}>
        {meczDnia ? (
          <Pressable testID="zagraj-mecz" onPress={zagrajNaZywo} disabled={!!pracuje} accessibilityRole="button" accessibilityLabel="Zagraj mecz z oczu zawodnika" style={[st.przycisk, { flex: 1.2, marginHorizontal: 0, marginTop: 0, marginBottom: 0, minHeight: 50, justifyContent: "center", backgroundColor: "#1d5a2c" }]}>
            <Text style={[st.przyciskTekst, { color: "#fff", fontSize: 14 }]} numberOfLines={1}>{meczDnia.rola === "lawka" ? "👁 Mecz (ławka)" : meczDnia.rola === "poza" ? "📺 Na żywo" : "👁 Zagraj mecz"}</Text>
          </Pressable>
        ) : null}
        {treningDzis ? <Pressable onPress={() => { if (!pracuje) setTreningLive(true); }} disabled={!!pracuje} accessibilityRole="button" accessibilityLabel="Trening na żywo" style={[st.przyciskDrugi, { flex: 1, marginHorizontal: 0, marginTop: 0, marginBottom: 0, minHeight: 50, justifyContent: "center" }]}>
          <Text style={[st.przyciskDrugiTekst, { fontSize: 14 }]} numberOfLines={1}>🏋 Trening</Text>
        </Pressable> : null}
        <Pressable onPress={doMeczu} disabled={!!pracuje} accessibilityRole="button" accessibilityLabel="Do następnego meczu" style={[st.przyciskDrugi, { flex: 1, marginHorizontal: 0, marginTop: 0, marginBottom: 0, minHeight: 50, opacity: pracuje ? 0.6 : 1 }]}>
          {pracuje === "mecz" ? <ActivityIndicator color={K.akcent} /> : <Text style={[st.przyciskDrugiTekst, { fontSize: 14 }]} numberOfLines={1}>⏩ Do meczu</Text>}
        </Pressable>
        <Pressable onPress={dalej} disabled={!!pracuje} accessibilityRole="button" accessibilityLabel="Dalej" style={[st.przycisk, { flex: 1.3, marginHorizontal: 0, marginTop: 0, marginBottom: 0, minHeight: 50, justifyContent: "center", opacity: pracuje ? 0.6 : 1 }]}>
          {pracuje === "dzien" ? <ActivityIndicator color={K.naZlocie} /> : <Text style={st.przyciskTekst} numberOfLines={1}>Dalej ›</Text>}
        </Pressable>
      </View>}
      </ObszarZChowanymPaskiem>
      <Samouczek s={s} odswiez={odswiez} kroki={KROKI_ZAWODNIKA} />
      {treningLive ? <TreningNaZywo s={s} dzien={dzisiaj(s)} onAnuluj={() => setTreningLive(false)} onKoniec={(ses) => { s.treningLive = ses; setTreningLive(false); dalej(); }} /> : null}
      {naZywo ? <MeczNaZywo s={s} para={naZywo.para} puchar={naZywo.puchar} opcje={naZywo.opcje} zawodnikId={z.id} onAnuluj={() => { anulujMeczZawodnika(s); setNaZywo(null); odswiez(); }} onKoniec={(m) => poMeczu(m, naZywo)} /> : null}
      {przejscie ? <PrzejscieDnia stary={przejscie.stary} licz={przejscie.licz} onKoniec={() => setPrzejscie(null)} /> : null}
      {okno ? <RaportMeczuZawodnika s={s} mecze={okno.mecze} raport={okno.raport} przewinieto={okno.przewinieto} onZamknij={() => setOkno(null)} /> : null}
    </View>
    </View>
  );
}

/** Karta ostatniego dnia (raport „Dalej”): tytuł, wpisy, trening. */
function KartaDnia({ r, onZamknij }: { r: RaportDnia; onZamknij: () => void }) {
  return (
    <View style={[st.karta, { borderColor: "rgba(255,206,71,0.35)" }]} accessibilityRole="summary">
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Text style={{ flex: 1, color: K.akcent, fontSize: 12, fontWeight: "900", letterSpacing: 1.2, textTransform: "uppercase", fontFamily: CZCIONKA }} numberOfLines={2}>{r.data} · {r.tytul}</Text>
        <Pressable onPress={onZamknij} accessibilityLabel="Zamknij raport dnia" style={{ width: 36, height: 36, alignItems: "center", justifyContent: "center" }}><Text style={{ color: K.szary, fontSize: 16, fontWeight: "900" }}>✕</Text></Pressable>
      </View>
      {r.trening ? <Text style={[st.maly, { color: K.tekst, marginTop: 4 }]}>🏋 {r.trening.opis}</Text> : null}
      {r.wpisy.slice(0, 6).map((w, i) => <Text key={i} style={[st.maly, { color: K.tekst, marginTop: 4 }]}>{w}</Text>)}
    </View>
  );
}

// ——— „Mój zawodnik” ———
/** Kolumna nazwiska w karcie profilu: kolumna treści − marginesy i padding karty − portret (96) − odstęp − ocena OVR. */
const szerNazwyProfilu = (u: { szer: number; szerMenu: number; maxTresc: number; kolumny: number }) =>
  (u.kolumny > 1 ? (Math.min(u.szer - u.szerMenu, u.maxTresc) - 12) / 2 : u.szer) - 24 - 28 - 96 - 14 - 86; // zapas: ocena OVR z podpisem i obwódka portretu
function MojZawodnik({ s }: { s: StanGry }) {
  const uk = useUklad(); // P10: nazwisko w karcie profilu dopasowane do szerokości (2 linie, bez „…”)
  const z = mojZawodnik(s);
  const p = profilZawodnika(s);
  const d = decyzjaTrenera(s);
  const cele = postepCelow(s);
  const por = porownanieZRowiesnikami(s);
  const sez = statystykiSezonu(s).suma;
  const kar = statystykiKariery(s).suma;
  const ost = ostatnieMecze(s, 5);
  const naj = najblizszeMecze(s, 3);
  const [edycjaNr, setEdycjaNr] = useState(false);
  const [edycjaNapisu, setEdycjaNapisu] = useState(false);
  const [nr, setNr] = useState(String(p.numer ?? ""));
  const [, setW] = useState(0);
  const [karta, setKarta] = useState<null | "pelna" | "wychowanek">(null);
  const kopia = useMemo(() => (karta ? kopiaDoOdczytu(s) : null), [karta]); // eslint-disable-line react-hooks/exhaustive-deps -- kopia przy otwarciu
  const zapiszNr = () => { const e = wybierzNumer(s, Number(nr)); if (e) komunikat(e); else { setEdycjaNr(false); setW((x) => x + 1); } };
  const wolne = useMemo(() => (edycjaNr ? wolneNumery(s).slice(0, 30) : []), [edycjaNr]);
  return (
    <KolumnyUkladu maks={2}>
      {/* nagłówek zawodnika */}
      <View style={[st.karta, { flexDirection: "row", gap: 14, alignItems: "center" }]}>
        <TwarzZawodnika s={s} z={z} rozmiar={96} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={{ color: K.tekst, ...rozmiarWLiniach(`${p.imie} ${p.nazwisko}${p.numer ? `  #${p.numer}` : ""}`, szerNazwyProfilu(uk), 20, 12), fontWeight: "900", fontFamily: CZCIONKA }} numberOfLines={2} ellipsizeMode="tail">{p.imie} {p.nazwisko}{p.numer ? <Text style={{ color: K.akcent }}>  #{p.numer}</Text> : null}</Text>
          <Text style={st.maly} numberOfLines={2}>{p.pozycja} · {p.wiek} l. · noga {p.noga}</Text>
          {/* łatka 1.14: na wąskim ekranie (390 px) data urodzenia przechodzi do drugiego wiersza w całości, nie jest ucinana */}
          <Text style={st.maly} numberOfLines={2}>{p.wzrost ?? "—"} cm{p.waga ? ` · ${p.waga} kg` : ""} · {`ur. ${p.dataUr}`}</Text>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 }}>
            <Herb klub={s.kluby[p.klubId]} rozmiar={20} />
            <Text style={[st.maly, { color: K.tekst, flex: 1 }]} numberOfLines={2}>{p.klub} · {nazwaDruzyny(kz0(s))}</Text>
          </View>
        </View>
        <View style={{ alignItems: "center" }}>
          <OcenaOVR v={p.ovr} rozmiar={50} podpis="OVR" />
        </View>
      </View>
      <View style={[st.karta, { paddingVertical: 12 }]}>
        <WierszDanych pierwszy etyk="Potencjał (prognoza)" wart={`${p.potencjal.od}–${p.potencjal.do} · ${p.potencjal.opis}`} />
        <WierszDanych etyk="Rozgrywki" wart={p.liga} />
        <WierszDanych etyk="Status" wart={p.status} kolor={p.kontuzja > 0 ? K.czerwony : undefined} />
        {z.kontuzja > 0 && z.uraz ? <WierszDanych etyk="Uraz" wart={opisPowrotu(s, z)} kolor={K.czerwony} /> : null}
        {(() => { const k = statyKlubowe(s, z); return k.mecze ? <WierszDanych etyk={`W barwach: ${p.klub}`} wart={`${k.mecze} m · ${k.gole} g · ${k.asysty} a${z.poz === "BR" ? ` · ${k.czysteKonta} cz. k.` : ""}`} /> : null; })()}
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
          <Pressable onPress={() => setKarta("pelna")} accessibilityRole="button" style={[st.przyciskMaly, { marginBottom: 0 }]}><Text style={st.przyciskMalyTekst}>🗂 Pełna karta</Text></Pressable>
          {kz0(s) !== "seniorzy" ? <Pressable onPress={() => setKarta("wychowanek")} accessibilityRole="button" style={[st.przyciskMaly, { marginBottom: 0 }]}><Text style={st.przyciskMalyTekst}>🎓 Karta wychowanka</Text></Pressable> : null}
        </View>
      </View>
      {karta === "pelna" && kopia ? <ProfilZawodnika s={kopia} zawodnikId={z.id} onClose={() => setKarta(null)} odswiez={() => {}} /> : null}
      {karta === "wychowanek" && kopia ? <KartaWychowankaModal s={kopia} id={z.id} onClose={() => setKarta(null)} odswiez={() => {}} onProfil={() => setKarta("pelna")} /> : null}

      {/* decyzja trenera */}
      <Sekcja tytul="Decyzja trenera" ikona="📋" prawy={<View style={{ paddingHorizontal: 9, paddingVertical: 3, borderRadius: 10, backgroundColor: (STATUS_KOLOR[d.status] ?? K.szary) + "26", borderWidth: 1, borderColor: STATUS_KOLOR[d.status] ?? K.szary }}><Text style={{ color: STATUS_KOLOR[d.status] ?? K.szary, fontSize: 11, fontWeight: "900", letterSpacing: 0.8, fontFamily: CZCIONKA }}>{STATUS_NAZWA[d.status] ?? d.status}</Text></View>}>
        <Text style={[st.tekst, { fontWeight: "800" }]}>{d.trener}: {statusTekst(d)}</Text>
        {d.rywaleNaPozycji > 0 ? <Text style={[st.maly, { marginTop: 3 }]}>Hierarchia na pozycji: {d.miejsceWHierarchii}. z {d.rywaleNaPozycji}</Text> : null}
        {d.powody.map((x, i) => <Text key={i} style={[st.maly, { color: K.tekst, marginTop: 3 }]}>• {x}</Text>)}
      </Sekcja>

      {/* forma, kondycja, morale */}
      <Sekcja tytul="Forma i samopoczucie" ikona="❤">
        <SiatkaKafli kolumny={3} kafle={[
          { etykieta: "Forma", wartosc: p.forma > 0 ? `+${PL(p.forma)}` : PL(p.forma), kolor: p.forma > 0.3 ? "#3fd47f" : p.forma < -0.3 ? "#ff6470" : undefined, pod: p.formaOpis },
          { etykieta: "Kondycja", wartosc: `${p.kondycja}%`, kolor: p.kondycja >= 85 ? "#3fd47f" : p.kondycja >= 65 ? "#ffce47" : "#ff6470" },
          { etykieta: "Morale", wartosc: `${p.morale}`, kolor: p.morale >= 70 ? "#3fd47f" : p.morale >= 45 ? "#ffce47" : "#ff6470" },
        ]} />
      </Sekcja>

      {/* atrybuty */}
      <Sekcja tytul="Atrybuty" ikona="📊">
        <View style={{ alignItems: "center", marginBottom: 8 }}><PierscienOVR ovr={z.umiej} potencjal={z.potencjal} klucz={`kz-${z.id}`} /></View>
        {p.atrybuty.map((a) => <PasekAtrybutu key={a.klucz} etykieta={a.nazwa} v={a.wartosc} wyrozniony={a.klucz === (z.poz === "BR" ? "br" : z.poz === "OBR" ? "obr" : z.poz === "POM" ? "pod" : "str")} />)}
        {p.cechy.length ? <Text style={[st.maly, { marginTop: 6 }]}>Cechy: {p.cechy.join(", ")}</Text> : null}
      </Sekcja>

      {/* kontrakt */}
      <Sekcja tytul="Umowa i wartość" ikona="✍">
        <Text style={[st.maly, { color: K.tekst }]}>{p.umowa}</Text>
        <WierszDanych etyk="Wartość rynkowa" wart={zl(p.wartoscRynkowa.zl)} />
        <Text style={[st.maly, { fontSize: 11 }]}>szacunek rynkowy</Text>
        <WierszDanych etyk="Numer na koszulce" wart={
          <Text onPress={() => setEdycjaNr(!edycjaNr)} style={{ color: K.akcent, fontWeight: "900" }}>{p.numer ? `#${p.numer}` : "brak"} · zmień</Text>} />
        {edycjaNr ? (
          <View style={{ marginTop: 6 }}>
            <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
              <TextInput value={nr} onChangeText={(t) => setNr(t.replace(/\D/g, "").slice(0, 2))} keyboardType="number-pad" inputMode="numeric" maxLength={2} style={[st.input, { width: 80, textAlign: "center" }]} accessibilityLabel="Nowy numer" />
              <Pressable onPress={zapiszNr} style={[st.przyciskMaly, { marginBottom: 0 }]}><Text style={st.przyciskMalyTekst}>Ustaw</Text></Pressable>
            </View>
            <Text style={[st.maly, { marginTop: 4 }]} numberOfLines={2}>Wolne: {wolne.join(", ")}{wolne.length >= 30 ? "…" : ""}</Text>
          </View>
        ) : null}
        <WierszDanych etyk="Napis nad numerem" wart={
          <Text onPress={() => setEdycjaNapisu(!edycjaNapisu)} style={{ color: K.akcent, fontWeight: "900" }}>{napisZawodnika(s, z, { zawszeNapis: true }) ?? "—"} · zmień</Text>} />
        {edycjaNapisu ? <ZmianaNapisu s={s} z={z} kto="zawodnik" onZmiana={() => { setEdycjaNapisu(false); setW((x) => x + 1); }} /> : null}
      </Sekcja>

      {/* statystyki */}
      <Sekcja tytul={`Sezon ${s.sezon}/${String((s.sezon + 1) % 100).padStart(2, "0")}`} ikona="📈">
        <SiatkaKafli kolumny={4} kafle={[
          { etykieta: "Mecze", wartosc: sez.mecze }, { etykieta: "Gole", wartosc: sez.gole }, { etykieta: "Asysty", wartosc: sez.asysty },
          { etykieta: "Śr. nota", wartosc: sez.srNota != null ? PL(sez.srNota, 2) : "—", kolor: sez.srNota != null ? kolorNoty(sez.srNota) : undefined },
        ]} />
        <Text style={[st.maly, { marginTop: 6 }]}>Pierwszy skład: {sez.wXI} · minuty: {sez.minuty} · kartki: {sez.kartki}</Text>
        <Text style={[st.maly, { marginTop: 2 }]}>Kariera: {kar.mecze} meczów, {kar.gole} goli, {kar.asysty} asyst, {kar.minuty} min{kar.srNota != null ? `, średnia ${PL(kar.srNota, 2)}` : ""}</Text>
      </Sekcja>

      {/* mecze */}
      <Sekcja tytul="Ostatnie i najbliższe mecze" ikona="📅">
        {ost.length ? ost.map((m, i) => <WierszMeczu key={i} s={s} m={m} />) : <Text style={st.maly}>Jeszcze bez meczów.</Text>}
        {naj.length ? <Text style={[st.naglowek, { marginTop: 12, marginBottom: 4 }]}>Najbliższe</Text> : null}
        {naj.map((m, i) => (
          <View key={i} style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 5 }}>
            <Herb klub={klubPoNazwie(s, m.rywal)} rozmiar={24} />
            <Text style={[st.tekst, { flex: 1, fontSize: 14 }]} numberOfLines={1}>{m.dom ? "vs" : "@"} {m.rywal}</Text>
            <Text style={st.maly} numberOfLines={1}>{m.kolejka}. kol.</Text>
          </View>
        ))}
      </Sekcja>

      {/* cele */}
      <Sekcja tytul="Cele na sezon" ikona="🎯">
        {cele.length ? cele.map((c) => (
          <View key={c.id} style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 5 }}>
            <Text style={{ color: c.ok ? "#3fd47f" : K.szary, fontSize: 16, width: 20, textAlign: "center", fontWeight: "900" }}>{c.ok ? "✓" : "○"}</Text>
            <Text style={[st.tekst, { flex: 1, fontSize: 14 }]}>{c.tekst}</Text>
            <Text style={[st.maly, { color: c.ok ? "#3fd47f" : K.tekst, fontWeight: "800" }]}>{c.stan}</Text>
          </View>
        )) : <Text style={st.maly}>Cele pojawią się na starcie sezonu.</Text>}
      </Sekcja>

      {/* rówieśnicy */}
      <Sekcja tytul="Na tle rówieśników" ikona="👥">
        <SiatkaKafli kolumny={3} kafle={[
          { etykieta: "Miejsce", wartosc: `${por.miejsce}/${por.rowiesnikow}` },
          { etykieta: "Lepszy niż", wartosc: `${por.percentyl}%`, kolor: por.percentyl >= 75 ? "#3fd47f" : por.percentyl >= 40 ? "#ffce47" : "#ff9f43" },
          { etykieta: "Średni OVR", wartosc: PL(por.sredniaOvr) },
        ]} />
        <Text style={[st.maly, { marginTop: 6 }]}>Zawodnicy w Twoim wieku ({z.wiek} l.) na tej samej pozycji w całym świecie gry.{por.najlepszy ? ` Najlepszy: ${por.najlepszy.imie} ${por.najlepszy.nazwisko} (${por.najlepszy.klub}, OVR ${PL(por.najlepszy.ovr)}).` : ""}</Text>
      </Sekcja>

      <JakWygladalem s={s} />

      {/* wspólne klocki profilu menedżera (PARYTET_TRYBOW.md, 2.0.0): karta kolekcjonerska, sprzęt, historia kariery */}
      <Sekcja tytul="Karta zawodnika" ikona="🃏">
        <View style={{ alignItems: "center" }}><KartaKolekcjonerska zawodnik={z} s={s} szerokosc={170} /></View>
      </Sekcja>
      <View style={{ marginHorizontal: 12 }}><SprzetZawodnika s={s} z={z} /></View>
      <Sekcja tytul="Historia kariery" ikona="📜"><HistoriaKariery s={s} z={z} /></Sekcja>
      <Gablota s={s} />
      <Sekcja tytul="Biografia" ikona="📘"><BiografiaZawodnika s={s} z={z} /></Sekcja>

      <Sekcja tytul="Dziennik" ikona="📖">
        {dziennikZawodnika(s, 4).map((w, i) => <Text key={i} style={[st.maly, { color: K.tekst, marginTop: i ? 5 : 0 }]}>{w.ikona} <Text style={{ color: K.szary }}>{w.data}</Text> {w.tekst}</Text>)}
      </Sekcja>
    </KolumnyUkladu>
  );
}

/** Gablota: nagrody indywidualne i medale (engine/nagrody: z.nagrody) oraz występy w reprezentacjach (z.kadry) — te same dane
 *  co w karcie zawodnika menedżera. */
function Gablota({ s }: { s: StanGry }) {
  const z = mojZawodnik(s);
  const nag = [...(z.nagrody ?? [])].reverse();
  const kad = z.kadry ?? [];
  const d = dzisData(s); const nk = (() => { try { return naKadrze(s, z.id, `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`); } catch { return null; } })();
  return (
    <Sekcja tytul="Gablota i reprezentacja" ikona="🏅">
      {nk && !nk.rezerwowy ? <Text style={[st.tekst, { fontWeight: "800", marginBottom: 6 }]}>🇵🇱 Powołanie: {nk.kraj} {nk.kat} · zgrupowanie {nk.od.split("-").reverse().join(".")}–{nk.do.split("-").reverse().join(".")}{nk.zwolniony ? " (klub nie zwolnił)" : ""}</Text> : null}
      {nag.length ? nag.slice(0, 12).map((n, i) => <Text key={i} style={[st.maly, { color: K.tekst, marginTop: i ? 4 : 0 }]}>🏅 {n.sezon}/{String((n.sezon + 1) % 100).padStart(2, "0")} · {n.nazwa}{n.miesiac ? ` (${n.miesiac})` : ""}{n.rozgrywki ? ` — ${n.rozgrywki}` : ""}</Text>)
        : <Text style={st.maly}>Jeszcze bez nagród — gala po sezonie, plebiscyty miesiąca i jedenastki kolejki czekają.</Text>}
      {kad.length ? kad.map((k, i) => <Text key={`k${i}`} style={[st.maly, { color: K.tekst, marginTop: 6 }]}>🇵🇱 {k.druzyna}: {k.mecze} {k.mecze === 1 ? "mecz" : "meczów"}, {k.gole} goli{k.debiut ? ` · debiut ${k.debiut}` : ""}</Text>)
        : <Text style={[st.maly, { marginTop: 6 }]}>Powołanie do reprezentacji przyjdzie za formę — selekcjonerzy patrzą na wszystkie ligi.</Text>}
      <Text style={[st.naglowek, { marginTop: 10, marginBottom: 4 }]}>Osiągnięcia</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {OSIAGNIECIA_ZAWODNIKA.map((o) => { const ma = s.osiagniecia?.[o.id]; return (
          <View key={o.id} accessibilityLabel={`${o.nazwa}: ${o.opis}${ma ? "" : " (zablokowane)"}`} style={{ paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10, borderWidth: 1, borderColor: ma ? K.akcent : K.linia, opacity: ma ? 1 : 0.45 }}>
            <Text style={[st.maly, { color: ma ? K.tekst : K.szary }]}>{o.ikona} {o.nazwa}</Text>
          </View>); })}
      </View>
    </Sekcja>
  );
}

/** „Jak wyglądałem”: portrety z kolejnych sezonów (ten sam generator starzenia co w karierze menedżera) + zapowiedź „jako trener”. */
function JakWygladalem({ s }: { s: StanGry }) {
  const z = mojZawodnik(s);
  const [wszystkie, setWszystkie] = useState(false);
  const g = galeriaWygladu(s);
  const lista = wszystkie || g.length <= 8 ? g : [...g.filter((x) => !x.przyszlosc).slice(-6), ...g.filter((x) => x.przyszlosc)];
  return (
    <Sekcja tytul="Jak wyglądałem" ikona="🖼" prawy={g.length > 8 ? <Pressable onPress={() => setWszystkie((x) => !x)} accessibilityRole="button"><Text style={{ color: K.akcent, fontSize: 12, fontWeight: "800", fontFamily: CZCIONKA }}>{wszystkie ? "Ostatnie" : "Wszystkie"}</Text></Pressable> : undefined}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingVertical: 4 }}>
        {lista.map((x) => {
          const pal = x.klub ? paletaKlubu(x.klub) : null;
          return (
            <View key={`${x.sezon}-${x.rola}`} style={{ alignItems: "center", width: 84, opacity: x.przyszlosc ? 0.85 : 1 }} accessibilityLabel={`${x.przyszlosc ? "W przyszłości" : `Sezon ${x.sezon}`}: ${x.wiek} lat`}>
              <Twarz seed={z.imie + z.nazwisko} dna={z.dna} wiek={x.wiek} rola={x.rola} rozmiar={74} jersey={x.przyszlosc ? "#2b3444" : pal?.akcent ?? "#1f7a43"} dodatek={pal?.akcent2} />
              <Text style={{ color: K.tekst, fontSize: 12, fontWeight: "800", marginTop: 3, fontFamily: CZCIONKA }}>{x.wiek} l.</Text>
              <Text style={[st.maly, { fontSize: 10.5, textAlign: "center" }]} numberOfLines={2}>{x.przyszlosc ? "jako trener?" : `${x.sezon}/${String((x.sezon + 1) % 100).padStart(2, "0")}${x.klub ? ` · ${x.klub}` : ""}`}</Text>
            </View>
          );
        })}
      </ScrollView>
      <Text style={[st.maly, { marginTop: 4 }]}>Twarz z każdego sezonu liczy ten sam generator starzenia co u wszystkich postaci w grze — z Twoich genów z kreatora.</Text>
    </Sekcja>
  );
}

function WierszMeczu({ s, m, onPress }: { s: StanGry; m: MeczZawodnika; onPress?: () => void }) {
  const kol = m.rezultat === "W" ? "#4fd98a" : m.rezultat === "P" ? "#ff7a84" : "#a9b7c8";
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? "button" : undefined} style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 6, minHeight: 44, opacity: pressed ? 0.7 : 1 })}>
      <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: kol, alignItems: "center", justifyContent: "center" }}><Text style={{ color: "#0b1424", fontSize: 12, fontWeight: "900" }}>{m.rezultat}</Text></View>
      <Herb klub={klubPoNazwie(s, m.rywal)} rozmiar={22} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={[st.tekst, { fontSize: 14 }]} numberOfLines={1}>{m.wynik}{m.karne ? ` (${m.karne})` : ""} {m.dom ? "vs" : "@"} {m.rywal}</Text>
        <Text style={[st.maly, { fontSize: 11.5 }]} numberOfLines={1}>{m.data} · {m.rozgrywki} · {ROLA_MECZU[m.rola].toLowerCase()}{m.minuty ? ` · ${m.minuty}'` : ""}{m.gole ? ` · ⚽${m.gole}` : ""}{m.asysty ? ` · 🅰${m.asysty}` : ""}</Text>
      </View>
      <Text style={{ color: kolorNoty(m.nota), fontSize: 17, fontWeight: "900", minWidth: 34, textAlign: "right", fontFamily: CZCIONKA }}>{m.nota != null ? PL(m.nota) : "—"}</Text>
    </Pressable>
  );
}

// ——— „Kalendarz”: ten sam kalendarz co w karierze menedżera (PanelDnia / PanelOkresu / KalendarzMiesiac / KartaDnia),
// z perspektywy zawodnika; pod nim domyślne zajęcia dodatkowe ———
function KalendarzZawodnika({ s, odswiez, zawodnik }: { s: StanGry; odswiez: () => void; zawodnik: PerspektywaZawodnika }) {
  return (
    // P16: na tablecie / komputerze dwie kolumny (dzień i baraże | okres i zajęcia), na telefonie jedna
    <KolumnyUkladu maks={2}>
      {s.koniecSezonu ? (
        <View style={st.karta}>
          <Text style={[st.tekst, { fontWeight: "900" }]}>🏁 Koniec sezonu {s.sezon}/{String((s.sezon + 1) % 100).padStart(2, "0")}</Text>
          <Text style={[st.maly, { marginTop: 4 }]}>„Dalej” zamyka sezon: rozliczenie celów, awanse i spadki, nowa umowa i cele.</Text>
        </View>
      ) : <PanelDnia s={s} odswiez={odswiez} pokazMecz={() => {}} zawodnik={zawodnik} />}
      {/* baraże — ten sam panel co na pulpicie menedżera; mecz w dzienniku meczów zawodnika */}
      <PanelBarazy s={s} odswiez={odswiez} zawodnikId={zawodnik.zawodnikId} onMecz={zawodnik.zapiszMecz} />
      {s.okres ? <SekcjeOkresuOdczyt s={s} /> : null}
      <Sekcja tytul="Zajęcia dodatkowe (domyślne)" ikona="🏋">
        <PlanZajec s={s} odswiez={odswiez} iso={null} />
      </Sekcja>
    </KolumnyUkladu>
  );
}

/** Zajęcia dodatkowe zawodnika: domyślne (`iso` = null) albo na konkretny dzień (karta dnia kalendarza). */
function PlanZajec({ s, odswiez, iso, etykieta }: { s: StanGry; odswiez: () => void; iso: string | null; etykieta?: string }) {
  const kz = kzStan(s);
  const [, setW] = useState(0);
  const akt: AktywnoscDnia = iso ? (kz.planDni?.[iso] ?? kz.aktywnosc) : kz.aktywnosc;
  const ustaw = (a: AktywnoscDnia | null) => { if (iso) ustawAktywnoscDnia(s, iso, a); else if (a) ustawAktywnosc(s, a); setW((x) => x + 1); odswiez(); };
  const fokus = akt.rodzaj === "trening1na1" ? akt.fokus : { grupa: "szy" as AtrybutKlucz };
  const intens: IntensywnoscTreningu = akt.rodzaj === "trening1na1" ? akt.intensywnosc : "normalna";
  return (
    <View>
      {iso ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 6, marginBottom: 4 }}>
          <Text style={[st.naglowek, { flex: 1, marginTop: 0 }]}>🏋 Twoje zajęcia{etykieta ? `: ${etykieta}` : ""}</Text>
          {kz.planDni?.[iso] ? <Pressable onPress={() => ustaw(null)} style={[st.przyciskMaly, { marginBottom: 0, minHeight: 36, paddingVertical: 4 }]}><Text style={[st.przyciskMalyTekst, { fontSize: 12 }]}>Domyślne</Text></Pressable> : null}
        </View>
      ) : null}
      <Text style={[st.maly, { marginBottom: 6 }]}>{iso ? `${opisAktywnosci(akt)}${kz.planDni?.[iso] ? " · plan tylko na ten dzień" : " · domyślne"}. Po zajęciach z drużyną.` : "Codziennie po zajęciach z drużyną (dotknij dnia w kalendarzu, by zaplanować inaczej)."}</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
        {([["trening1na1", "Trening 1:1"], ["odpoczynek", "Odpoczynek"], ["druzyna", "Tylko drużyna"]] as const).map(([r, t]) => (
          <Pressable key={r} onPress={() => ustaw(r === "trening1na1" ? { rodzaj: r, fokus, intensywnosc: intens } : { rodzaj: r })} accessibilityRole="button" accessibilityState={{ selected: akt.rodzaj === r }}
            style={[st.chip, akt.rodzaj === r && st.chipAktywny]}><Text style={[{ color: K.tekst, fontWeight: "700", fontFamily: CZCIONKA }, akt.rodzaj === r && st.chipTekstAktywny]}>{t}</Text></Pressable>
        ))}
      </View>
      {akt.rodzaj === "trening1na1" ? (<>
        <Text style={[st.naglowek, { marginTop: 10, marginBottom: 6 }]}>Grupa umiejętności</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
          {GRUPY_TRENINGU.map((g) => {
            const a = "grupa" in akt.fokus && akt.fokus.grupa === g;
            return <Pressable key={g} onPress={() => ustaw({ rodzaj: "trening1na1", fokus: { grupa: g }, intensywnosc: intens })} accessibilityRole="button" accessibilityState={{ selected: a }} style={[st.chip, a && st.chipAktywny, { paddingHorizontal: 11 }]}>
              <Text style={[{ color: K.tekst, fontWeight: "700", fontSize: 13, fontFamily: CZCIONKA }, a && st.chipTekstAktywny]}>{ETYKIETA_ATRYB[g]}</Text></Pressable>;
          })}
        </View>
        <Text style={[st.naglowek, { marginTop: 10, marginBottom: 6 }]}>Intensywność</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
          {(Object.keys(INTENSYWNOSC) as IntensywnoscTreningu[]).map((k) => {
            const a = intens === k;
            return <Pressable key={k} onPress={() => ustaw({ rodzaj: "trening1na1", fokus, intensywnosc: k })} accessibilityRole="button" accessibilityState={{ selected: a }} style={[st.chip, a && st.chipAktywny]}>
              <Text style={[{ color: K.tekst, fontWeight: "700", fontFamily: CZCIONKA }, a && st.chipTekstAktywny]}>{k === "lekka" ? "Lekka" : k === "normalna" ? "Normalna" : "Mocna"} <Text style={{ fontSize: 11 }}>(−{INTENSYWNOSC[k].kondycja} kond.)</Text></Text></Pressable>;
          })}
        </View>
        <Text style={[st.maly, { marginTop: 4 }]}>Mocniej = szybszy rozwój, ale większe zmęczenie i ryzyko urazu. Przed meczem lepiej lekko albo odpoczynek.</Text>
      </>) : null}
    </View>
  );
}

/** Okres przygotowawczy: plan obozu, testów i sparingów drużyny — wspólne `SekcjeOkresu` na kopii stanu (decyduje trener i klub). */
function SekcjeOkresuOdczyt({ s }: { s: StanGry }) {
  const kopia = useMemo(() => kopiaDoOdczytu(s), [s, s.licznikDni]); // eslint-disable-line react-hooks/exhaustive-deps -- nowa kopia po każdym dniu
  return <SekcjeOkresu s={kopia} odswiez={() => {}} />;
}

// ——— „Mecze”: najbliższe, ostatnie, statystyki sezonu i kariery ———
function Mecze({ s, pokaz }: { s: StanGry; pokaz: (m: MeczZawodnika) => void }) {
  const ost = ostatnieMecze(s, 20);
  const naj = najblizszeMecze(s, 5);
  const sez = statystykiSezonu(s);
  const kar = statystykiKariery(s);
  const Wiersz = ({ w }: { w: StatySezonu }) => (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 6, borderTopWidth: 1, borderTopColor: K.linia }}>
      <Text style={[st.maly, { width: 56, color: K.tekst }]}>{w.sezon}/{String((w.sezon + 1) % 100).padStart(2, "0")}</Text>
      <HerbKlubuNazwa s={s} nazwa={w.klub} rozmiar={16} />
      <Text style={[st.maly, { flex: 1, color: K.tekst }]} numberOfLines={1}>{w.klub} ({nazwaDruzyny(w.druzyna)})</Text>
      <Text style={[st.maly, { width: 92, textAlign: "right" }]}>{w.mecze} m · {w.gole} g · {w.asysty} a</Text>
      <Text style={{ width: 38, textAlign: "right", color: kolorNoty(w.ileNot ? w.sumaNot / w.ileNot : null), fontWeight: "900", fontFamily: CZCIONKA }}>{w.ileNot ? PL(w.sumaNot / w.ileNot, 2) : "—"}</Text>
    </View>
  );
  return (
    <>
      <Sekcja tytul="Najbliższe mecze" ikona="📅">
        {naj.length ? naj.map((m, i) => (
          <View key={i} style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 6 }}>
            <Herb klub={klubPoNazwie(s, m.rywal)} rozmiar={26} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[st.tekst, { fontSize: 14 }]} numberOfLines={1}>{m.dom ? "u siebie" : "wyjazd"}: {m.rywal}</Text>
              <Text style={[st.maly, { fontSize: 11.5 }]} numberOfLines={1}>{m.rozgrywki} · {m.kolejka}. kolejka</Text>
            </View>
          </View>
        )) : <Text style={st.maly}>Brak meczów w terminarzu.</Text>}
      </Sekcja>
      <Sekcja tytul="Ostatnie mecze" ikona="⚽">
        {ost.length ? ost.map((m, i) => <WierszMeczu key={i} s={s} m={m} onPress={() => pokaz(m)} />) : <Text style={st.maly}>Jeszcze bez meczów — „Do meczu” przewinie do najbliższego.</Text>}
      </Sekcja>
      <Sekcja tytul="Statystyki sezonu" ikona="📈">
        <SiatkaKafli kolumny={4} kafle={[
          { etykieta: "Mecze", wartosc: sez.suma.mecze }, { etykieta: "Minuty", wartosc: sez.suma.minuty }, { etykieta: "Gole", wartosc: sez.suma.gole }, { etykieta: "Asysty", wartosc: sez.suma.asysty },
        ]} />
        {sez.wiersze.map((w, i) => <Wiersz key={i} w={w} />)}
      </Sekcja>
      <Sekcja tytul="Statystyki kariery" ikona="🏆">
        <SiatkaKafli kolumny={4} kafle={[
          { etykieta: "Mecze", wartosc: kar.suma.mecze }, { etykieta: "W XI", wartosc: kar.suma.wXI }, { etykieta: "Gole", wartosc: kar.suma.gole },
          { etykieta: "Śr. nota", wartosc: kar.suma.srNota != null ? PL(kar.suma.srNota, 2) : "—", kolor: kar.suma.srNota != null ? kolorNoty(kar.suma.srNota) : undefined },
        ]} />
        {kar.wiersze.map((w, i) => <Wiersz key={i} w={w} />)}
      </Sekcja>
    </>
  );
}

function DziennikZawodnika({ s }: { s: StanGry }) {
  const wpisy = dziennikZawodnika(s, 60);
  const prz = przepisyKariery();
  return (
    <>
      <Sekcja tytul="Dziennik kariery" ikona="📖">
        {wpisy.length ? wpisy.map((w, i) => (
          <View key={i} style={{ flexDirection: "row", gap: 8, paddingVertical: 6, borderTopWidth: i ? 1 : 0, borderTopColor: K.linia }}>
            <Text style={{ fontSize: 16, width: 22 }}>{w.ikona}</Text>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[st.maly, { fontSize: 11 }]}>{w.data}</Text>
              <Text style={[st.tekst, { fontSize: 14 }]}>{w.tekst}</Text>
            </View>
          </View>
        )) : <Text style={st.maly}>Pusto — dziennik zapełni się z każdym dniem.</Text>}
      </Sekcja>
      <Sekcja tytul="Wiadomości z klubu" ikona="💬">
        <ListaWiadomosci s={s} lista={wiadomosciZawodnika(s, mojZawodnik(s).id)} przypiete={false} />
      </Sekcja>
      <Sekcja tytul="Przepisy (status zawodnika)" ikona="⚖">
        {prz.map((p) => (
          <View key={p.id} style={{ paddingVertical: 5 }}>
            <Text style={[st.maly, { color: K.tekst }]}>{p.zweryfikowany ? "✓" : "◌"} {bezZrodel(p.tresc)}</Text>
            {p.zweryfikowany ? null : <Text style={[st.maly, { fontSize: 11 }]}>reguła gry</Text>}
          </View>
        ))}
      </Sekcja>
    </>
  );
}

/** Wspólna `Tabela` (z ligą w liczbach i fair play) na kopii stanu: profile i kluby otwierane z tabeli mają akcje menedżera,
 * a w karierze zawodnika są tylko podglądem (PARYTET_TRYBOW.md, ryzyko 13). */
function TabelaOdczyt({ s }: { s: StanGry }) {
  const kopia = useMemo(() => kopiaDoOdczytu(s), [s, s.licznikDni, s.kolejka, s.sezon]); // eslint-disable-line react-hooks/exhaustive-deps -- nowa kopia po każdym dniu
  return <Tabela s={kopia} />;
}
