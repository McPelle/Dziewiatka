// Ekran kariery zawodnika (łatka 2.0.0; obudowa 1:1 z karierą menedżera od 2.1.9): nagłówek kariery (ds/naglowekKariery),
// dolny/boczny pasek zakładek, „Więcej” z zapisem (ds/zapisKariery), „Twoje mecze” (mecz/ListaTwoichMeczow), dzień w kalendarzu (PanelDnia).
// Dane wyłącznie z selektorów silnika (src/engine/karieraZawodnika — README.md); akcje: dzień po dniu, zajęcia dodatkowe, numer, zapis.
import { OdprawaRywala } from "../taktyka/OdprawaRywala"; // sesja 6: P39 (wspólny komponent z Taktyką menedżera)
import { PanelPrzelozen } from "../mecz/PanelPrzelozen"; // P95
import { ZmianaNapisu } from "./KartaNapisu";
import { napisZawodnika } from "../../engine/napisKoszulki";
import { bezZrodel } from "../../engine/bezZrodel"; // teksty dla gracza bez źródeł i paragrafów
import { HerbKlubuNazwa } from "../HerbKlubuNazwa"; // herb przy klubie z historii kariery (strażnik herb-nazwy)
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ActivityIndicator, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import type { KatJun, StanGry } from "../../engine/types";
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
import { NaglowekZakladki } from "../ds/ekrany";
import { belkaZakladkiZawodnika } from "./belkiZakladek"; // 1.16: belki zakładek jak u menedżera (NaglowekZakladki)
import { Herb } from "../Herb";
import { Twarz, TwarzZawodnika } from "../Twarz";
import { OcenaOVR, PasekAtrybutu, Sekcja, SiatkaKafli, WierszDanych } from "../komponenty";
import { Tabela } from "../Tabela";
import { PanelDziennika } from "../Dziennik";
import { KafelkiPulpitu } from "../KafelkiPulpitu";
import { PodgladSkladu } from "../PodgladSkladu"; // 2.1.13: XI na boisku (podgląd) // 2.1.13: wspólne kafle pulpitu // 2.1.13: wspólny Dziennik kariery (jak u menedżera)
import { M, motywKlubu, paletaKlubu } from "../motyw";
import { CZCIONKA, K, st, web } from "../styl";
import { odm, zl } from "../../engine/losuj";
import { komunikat, potwierdz } from "../okna";
import { KartaKolekcjonerska } from "../KartaKolekcjonerska";
import { SprzetZawodnika } from "../SprzetZawodnika";
import { HistoriaKariery } from "../HistoriaKariery";
import { PrzebiegSezonu } from "../historia/PrzebiegSezonu"; // punkt 194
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
import { MojTydzien } from "./MojTydzien";
import { opinieOPotencjale } from "../../engine/potencjalWidoczny"; // P62
import { TestyPrzygotowan } from "./TestyPrzygotowan"; // P65
import { PlanNauki } from "./PlanNauki"; // P57
import { RozwojMinuty } from "./RozwojMinuty"; // P58
import { PanelDostepnosci } from "../dostepnosc/PanelDostepnosci"; // P118 // P113: tygodniowe podsumowanie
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
import { KolumnyUkladu, ObszarTresci } from "../ds/uklad";
import { rozmiarWLiniach } from "../ds/tekst";
import { DecyzjaOKoncu, PoKarierze } from "./PoKarierze"; // 2.0.5: koniec kariery i życie po niej
import { PanelHaliPlazy } from "../futsalPlaza/PanelHaliPlazy"; // 2.0.6 B: futsal i piłka plażowa
// 2.1.9 „jeden organizm”: obudowa kariery menedżera — nagłówek, boczny pasek, zapis, lista meczów, okna — te same komponenty
import { NaglowekKariery, GoraPaska, DolPaska } from "../ds/naglowekKariery";
import { PasekZapisu } from "../ds/zapisKariery";
import { ListaTwoichMeczow, pozycjeTerminarza, type PozycjaMeczu } from "../mecz/ListaTwoichMeczow";
import { TerminarzLigi } from "../mecz/TerminarzLigi"; // 2.1.11: cała kolejka ligi — ten sam komponent co Terminarz menedżera
import { KartaMeczu, type MeczKarty } from "../mecz/KartaMeczu"; // karta meczu (relacja / zapowiedź) — wspólna z menedżerem
import { Osiagniecia } from "../Osiagniecia"; // 2.1.11: ta sama lista osiągnięć co w Centrum klubu menedżera
import { PanelTrudnosci } from "../trudnosc/WyborTrudnosci"; // 2.1.11: zmiana poziomu w trakcie kariery — ten sam panel co w „Więcej” menedżera
import type { RodzajWyniku } from "../ds/ekrany";
import { GranicaBledu } from "../stabilnosc/GranicaBledu";
import { mojaLiga } from "../../engine/sezon";
import { mojaLigaJun } from "../../engine/ligaJuniorow";
import { portfelZawodnika } from "../../engine/kontrakty/portfel";
import { KartaCeluKariery, KartaOsobowosci } from "./EdytorTozsamosci"; // 2.1.10: cel kariery i osobowość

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

// scena 3D nagłówka kariery (ds/naglowekKariery → tlo3d/ScenaNaglowka) — ta sama co u menedżera; zakładka KZ → scena
const SCENA_ZAKLADKI: Partial<Record<Zak, string>> = { wiecej: "wiecej", zawodnik: "sklad", szatnia: "sklad", kontrakt: "transfery", kalendarz: "pulpit", mecze: "mecze", tabela: "tabela", dziennik: "pulpit", swiat: "wiecej", sklad: "sklad" };

export function KarieraZawodnika({ s, odswiez, onMenu, onNowa, onKarieraTrenera }: { s: StanGry; odswiez: () => void; onMenu: () => void; onNowa?: () => void; onKarieraTrenera?: (s: StanGry) => void }) {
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
  const kz = kzStan(s);
  // po końcu kariery zawodnik jest poza kadrą — nagłówek z kopii w s.poKarierze (ta sama osoba)
  const z = s.zawodnicy[kz.zawodnikId] ?? s.poKarierze?.zawodnik ?? mojZawodnik(s);
  const klub = s.kluby[s.mojKlub];
  const pal = paletaKlubu(klub.nazwa);
  // nagłówek kariery = nagłówek menedżera (ds/naglowekKariery): junior — liga juniorów U-17 / U-19 zamiast ligi seniorów;
  // kafel z kwotą: portfel zawodnika (u menedżera budżet klubu)
  const rozgrywki = useMemo(() => {
    if (kz.druzyna === "seniorzy") return undefined;
    try { const l = mojaLigaJun(s, kz.druzyna); return l ? { nazwa: l.nazwa, kolejka: Math.min(l.terminarz.length, l.wyniki.length + 1), ile: l.terminarz.length } : undefined; } catch { return undefined; }
  }, [s, kz.druzyna, s.kolejka, s.sezon]); // eslint-disable-line react-hooks/exhaustive-deps
  const portfel = (() => { try { return portfelZawodnika(s, z.id).saldo; } catch { return 0; } })();
  const nowa = onNowa ?? onMenu;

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
    trening: undefined,
  };
  // trening na żywo 3D — ten sam co u menedżera; zajęcia prowadzi trener AI, wynik przez s.treningLive
  const [treningLive, setTreningLive] = useState(false);
  const treningDzis = !meczDnia && !czyKoniecKariery(s) && !s.okres && !s.koniecSezonu && kz.druzyna === "seniorzy" && (() => { try { return dzisiaj(s).typ === "trening"; } catch { return false; } })();
  perspektywa.trening = treningDzis ? () => { if (!pracuje) setTreningLive(true); } : undefined;

  // „Dalej” po końcu kariery i na przełomie sezonu — ten sam główny przycisk co „Dalej — nowy sezon” na pulpicie menedżera
  const przyciskDalej = (tekst: string) => (
    <Pressable onPress={dalej} disabled={!!pracuje} accessibilityRole="button" accessibilityLabel="Dalej" style={[st.przycisk, { opacity: pracuje ? 0.6 : 1 }]}>
      {pracuje === "dzien" ? <ActivityIndicator color={K.naZlocie} /> : <Text style={st.przyciskTekst}>{tekst}</Text>}
    </Pressable>
  );
  const dzial = zakMenu === "wiecej" && zak !== "wiecej" ? DZIALY_ZAWODNIKA.find((d) => d.key === zak) : undefined;

  // Obudowa 1:1 z karierą menedżera (App.tsx): boczny pasek z tym samym znakiem i „Menu / Nowa” (komputer), nagłówek kariery
  // (ds/naglowekKariery), dolny pasek zakładek (ds/pasekDolny), przejście zakładek, a dzień przesuwa się w kalendarzu (PanelDnia),
  // jak na pulpicie menedżera — bez osobnego paska dnia.
  return (
    <View style={{ flex: 1, flexDirection: u.boczneMenu ? "row" : "column" }}>
    {u.boczneMenu ? <BocznyPasek pozycje={pozycjeMenu} aktywna={zakMenu} na={setZak} akcent={motywKlubu() ? M.akcent : K.akcent} gora={<GoraPaska />} dol={<DolPaska onMenu={onMenu} onNowa={nowa} />} /> : null}
    <View style={{ flex: 1, minWidth: 0 }}>
      <GranicaBledu nazwa="nagłówek" zapas={<View style={{ height: 8 }} />}>
        <NaglowekKariery s={s} zakladka={SCENA_ZAKLADKI[zak] ?? "pulpit"} u={u} onMenu={onMenu} onNowa={nowa} rozgrywki={rozgrywki}
          kafel={{ wartosc: portfel, format: zl, etykieta: "Portfel", kolor: portfel < 0 ? K.czerwony : undefined }} />
      </GranicaBledu>
      {/* telefon: dolny pasek jak u menedżera (chowa się przy przewijaniu w dół) */}
      <ObszarZChowanymPaskiem klucz={zak} wlaczony={!u.boczneMenu} pasek={!u.boczneMenu ? <PasekDolny pozycje={pozycjeMenu} aktywna={zakMenu} na={setZak} akcent={motywKlubu() ? M.akcent : K.akcent} u={u} /> : null}>
      <ObszarTresci>
      <PrzejscieZakladki klucz={zak} kierunek={kierZak.current} akcent={motywKlubu() ? M.akcent : K.akcent} akcent2={motywKlubu() ? M.akcent2 : "#ffffff"}
        onSwipe={(d) => { const i = zakladki.findIndex(([k]) => k === zakMenu); const n = zakladki[i + d]; if (n) setZak(n[0]); }}>
      <View style={st.ekran}>
        {/* dział z „Więcej” — ta sama belka podstrony co działy „Więcej” menedżera (BelkaEkranu wewnątrz, powrót do kafli) */}
        {dzial ? <BelkaEkranu wewnatrz tytul={dzial.nazwa} ikona={dzial.ikona} podtytul={dzial.opis} nadtytul={klub?.nazwa ?? "Centrum zawodnika"} onWstecz={() => setZak("wiecej")}
          barwy={motywKlubu() ? pal : undefined} znak={klub ? <Herb klub={klub} rozmiar={36} /> : undefined} /> : null}
      <ScrollView key={zak} style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }}>
        {(() => { if (dzial) return null; let b: ReturnType<typeof belkaZakladkiZawodnika> = null; try { b = belkaZakladkiZawodnika(s, zak); } catch { b = null; } return b ? <NaglowekZakladki key={`belka-${zak}`} nadtytul={b.nadtytul} tytul={b.tytul} podtytul={b.podtytul} statystyki={b.statystyki.length ? b.statystyki : undefined}
          znak={zak === "zawodnik" || zak === "wiecej" || zak === "poKarierze" ? <TwarzZawodnika s={s} z={z} rozmiar={44} /> : undefined} ikona={b.ikona} /> : null; })()}
        {/* „Więcej”: zapis jak u menedżera (Szybki zapis / Zapisz jako… / zielony pasek), potem kafle działów */}
        {zak === "wiecej" && <PasekZapisu s={s} />}
        {zak === "wiecej" && <SiatkaDzialow dzialy={DZIALY_ZAWODNIKA} grupy={GRUPY_DZIALOW} kolory={KOLOR_DZIALOW} na={(d) => setZak(d.key)} />}
        {/* 2.1.11: poziom trudności w trakcie kariery (tylko w dół) — ten sam panel co w „Więcej” menedżera; silnik czyta s.trudnosc na bieżąco */}
        {zak === "wiecej" && <View style={{ marginTop: 16 }}><PanelTrudnosci s={s} odswiez={odswiez} /></View>}
        {zak === "wiecej" && <PanelDostepnosci />}
        {ostatni && !okno && zak !== "kalendarz" ? <KartaDnia r={ostatni} onZamknij={() => setOstatni(null)} /> : null}
        {zak === "poKarierze" && koniec ? (
          <View style={st.karta}>
            <Text style={[st.tekst, { fontWeight: "900" }]}>👟 {kz.koniec?.opis}</Text>
            {przyciskDalej("Dalej ›")}
          </View>
        ) : null}
        {zak === "zawodnik" && <MojZawodnik s={s} pokaz={(m) => setOkno({ mecze: [m] })} />}
        {zak === "szatnia" && <SzatniaZawodnika s={s} odswiez={odswiez} />}
        {/* 2.1.13: podgląd składu — to samo boisko i te same karty co edytor składu menedżera, tylko do odczytu; Ty wyróżniony */}
        {zak === "sklad" && <Sekcja tytul="Skład drużyny" ikona="👕"><PodgladSkladu s={s} zawodnik={z.id} juniorzy={kz.druzyna !== "seniorzy" ? (kz.druzyna as KatJun) : undefined} /></Sekcja>}
        {zak === "kontrakt" && <KontraktZawodnika s={s} odswiez={odswiez} />}
        {zak === "zycie" && <ZycieZawodnika s={s} zid={z.id} odswiez={odswiez} />}
        {zak === "halaPlaza" && <PanelHaliPlazy s={s} zid={z.id} odswiez={odswiez} />}
        {zak === "kadra" && <PanelKadry s={s} zid={z.id} odswiez={odswiez} />}
        {zak === "media" && <PanelMediow s={s} zid={z.id} odswiez={odswiez} />}
        {zak === "sponsor" && <PanelSponsora s={s} zid={z.id} odswiez={odswiez} />}
        {zak === "kalendarz" && <KalendarzZawodnika s={s} odswiez={odswiez} zawodnik={perspektywa} dalejSezon={przyciskDalej("Dalej — nowy sezon ›")} />}
        {zak === "mecze" && <Mecze s={s} pokaz={(m) => setOkno({ mecze: [m] })} />}
        {zak === "tabela" && <TabelaOdczyt s={s} />}
        {zak === "dziennik" && <DziennikZawodnika s={s} />}
        {zak === "cel" && (<><KartaCeluKariery s={s} z={z} styl={{ marginTop: 10 }} /><KartaOsobowosci s={s} z={z} styl={{ marginTop: 14 }} /></>)}
        {zak === "swiat" && <SwiatZawodnika s={s} zawodnik={perspektywa} />}
        {zak === "poKarierze" && <PoKarierze s={s} odswiez={odswiez} onKarieraTrenera={onKarieraTrenera} />}
        {zak === "dziennik" && !koniec ? <DecyzjaOKoncu s={s} odswiez={odswiez} /> : null}
      </ScrollView>
      </View>
      </PrzejscieZakladki>
      </ObszarTresci>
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
function MojZawodnik({ s, pokaz }: { s: StanGry; pokaz: (m: MeczZawodnika) => void }) {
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
          <Text style={st.maly} numberOfLines={2}>{p.wzrost ?? "—"} cm{p.waga ? ` · ${Math.round(p.waga)} kg` : ""} · {`ur. ${p.dataUr}`}</Text>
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
        <WierszDanych pierwszy etyk="Potencjał — zdaniem trenera" wart={`${p.potencjal.od}–${p.potencjal.do} · ${p.potencjal.opis}`} />
        {(() => { const a = opinieOPotencjale(s, z).agent; return <WierszDanych etyk="Potencjał — zdaniem agenta" wart={`${a.od}–${a.do} · ${a.opis}`} />; })()}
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

      {/* P113: „Mój tydzień” — podsumowanie minionego tygodnia */}
      <MojTydzien s={s} />

      {/* forma, kondycja, morale */}
      <Sekcja tytul="Forma i samopoczucie" ikona="❤">
        <SiatkaKafli kolumny={3} kafle={[
          { etykieta: "Forma", wartosc: p.forma > 0 ? `+${PL(p.forma)}` : PL(p.forma), kolor: p.forma > 0.3 ? "#3fd47f" : p.forma < -0.3 ? "#ff6470" : undefined, pod: p.formaOpis },
          { etykieta: "Kondycja", wartosc: `${p.kondycja}%`, kolor: p.kondycja >= 85 ? "#3fd47f" : p.kondycja >= 65 ? "#ffce47" : "#ff6470" },
          { etykieta: "Morale", wartosc: `${p.morale}`, kolor: p.morale >= 70 ? "#3fd47f" : p.morale >= 45 ? "#ffce47" : "#ff6470" },
        ]} />
      </Sekcja>

      {/* P65: testy okresu przygotowawczego i porównanie z poprzednim */}
      <TestyPrzygotowan z={z} />
      <PlanNauki s={s} z={z} edycja />
      <RozwojMinuty s={s} z={z} />

      {/* atrybuty */}
      <Sekcja tytul="Atrybuty" ikona="📊">
        <View style={{ alignItems: "center", marginBottom: 8 }}><PierscienOVR ovr={z.umiej} potencjal={Math.round((p.potencjal.od + p.potencjal.do) / 2)} klucz={`kz-${z.id}`} /></View>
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
      {/* ostatnie i najbliższe — te same wiersze co „Twoje mecze” (mecz/ListaTwoichMeczow) */}
      <ListaTwoichMeczow tytul="Ostatnie i najbliższe mecze" puste="Jeszcze bez meczów."
        pozycje={[...ost.slice().reverse().map((m, i) => pozycjaZMeczu(s, m, `o${i}`, () => pokaz(m))), ...naj.map((m, i) => pozycjaNajblizszego(s, m, `n${i}`, i === 0))]} />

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
      {s.pozycjeSezonu?.miejsca.length && s.pozycjeSezonu.sezon === s.sezon ? ( /* punkt 194: ten sam klocek co w karierze trenera */
        <Sekcja tytul={`Przebieg sezonu — ${s.kluby[s.pozycjeSezonu.klubId]?.nazwa ?? "klub"}`} ikona="📈">
          <Text style={st.maly}>{s.pozycjeSezonu.liga} · miejsce po kolejkach</Text>
          <PrzebiegSezonu pozycje={s.pozycjeSezonu.miejsca} druzyn={s.pozycjeSezonu.druzyn} />
        </Sekcja>
      ) : null}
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
      {/* 2.1.11: osiągnięcia — ten sam komponent co w Centrum klubu menedżera (src/ui/Osiagniecia.tsx), baza zawodnika */}
      <Osiagniecia s={s} odswiez={() => {}} baza={OSIAGNIECIA_ZAWODNIKA} ustawienia={false} />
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


// ——— „Kalendarz”: ten sam kalendarz co w karierze menedżera (PanelDnia / PanelOkresu / KalendarzMiesiac / KartaDnia),
// z perspektywy zawodnika; pod nim domyślne zajęcia dodatkowe ———
function KalendarzZawodnika({ s, odswiez, zawodnik, dalejSezon }: { s: StanGry; odswiez: () => void; zawodnik: PerspektywaZawodnika; dalejSezon: ReactNode }) {
  return (
    // P16: na tablecie / komputerze dwie kolumny (dzień i baraże | okres i zajęcia), na telefonie jedna
    <KolumnyUkladu maks={2}>
      {s.koniecSezonu ? (
        <View style={st.karta}>
          <Text style={[st.tekst, { fontWeight: "900" }]}>🏁 Koniec sezonu {s.sezon}/{String((s.sezon + 1) % 100).padStart(2, "0")}</Text>
          <Text style={[st.maly, { marginTop: 4 }]}>„Dalej” zamyka sezon: rozliczenie celów, awanse i spadki, nowa umowa i cele.</Text>
          {dalejSezon}
        </View>
      ) : <PanelDnia s={s} odswiez={odswiez} pokazMecz={() => {}} zawodnik={zawodnik} />}
      {/* 2.1.13: kafle pulpitu jak u menedżera (forma, najbliższy mecz, liga, tabela wokół Ciebie) — drużyna zawodnika, także juniorzy;
          bez finansów klubu (decyzje klubu) */}
      <KafelkiPulpitu s={s} juniorzy={kzStan(s).druzyna !== "seniorzy" ? (kzStan(s).druzyna as KatJun) : undefined} finanse={false} />
      {/* sesja 6 (P39): ta sama odprawa przedmeczowa co w Taktyce menedżera — przygotowuje ją trener klubu zawodnika */}
      {kzStan(s).druzyna === "seniorzy" && !s.koniecSezonu ? <Sekcja tytul="Odprawa trenera przed meczem" ikona="📋"><OdprawaRywala s={s} /></Sekcja> : null}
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
  return <SekcjeOkresu s={kopia} odswiez={() => {}} odczyt />; // 2.1.12: decyzje klubowe tylko do odczytu
}

// ——— „Mecze”: „Twoje mecze” jak w zakładce Mecze menedżera (ta sama lista, ten sam wiersz) + nota zawodnika; pod spodem
// pozostałe mecze (puchary, sparingi) tymi samymi wierszami i statystyki sezonu i kariery ———
/** Nota i minuty zawodnika w wierszu meczu (dopisek przed wynikiem). */
function NotaWiersza({ m }: { m: MeczZawodnika }) {
  return (
    <View style={{ alignItems: "flex-end", minWidth: 40 }}>
      <Text style={{ color: kolorNoty(m.nota), fontSize: 16, fontWeight: "900", fontFamily: CZCIONKA }}>{m.nota != null ? PL(m.nota) : "—"}</Text>
      <Text style={{ color: K.szary, fontSize: 10 }} numberOfLines={1}>{m.minuty ? `${m.minuty}'` : ROLA_MECZU[m.rola].toLowerCase()}{m.gole ? ` ⚽${m.gole}` : ""}{m.asysty ? ` 🅰${m.asysty}` : ""}</Text>
    </View>
  );
}
const MIES_KR = ["sty", "lut", "mar", "kwi", "maj", "cze", "lip", "sie", "wrz", "paź", "lis", "gru"];
/** Mecz z dziennika zawodnika → wiersz listy „Twoje mecze”. */
function pozycjaZMeczu(s: StanGry, m: MeczZawodnika, klucz: string, onPress?: () => void): PozycjaMeczu {
  const moj = s.kluby[m.klubId] ?? s.kluby[s.mojKlub]; const ryw = klubPoNazwie(s, m.rywal);
  const [dd, mm] = m.data.split(".").map(Number);
  const rodzaj = m.rezultat as RodzajWyniku;
  return { klucz, r: m.kolejka - 1, nr: /^Liga/.test(m.rozgrywki) ? `${m.kolejka}.` : m.rozgrywki.slice(0, 8), data: dd && mm ? `${dd} ${MIES_KR[mm - 1]}` : m.data, miesiac: mm ? mm - 1 : undefined,
    dom: m.dom ? moj : ryw, gosc: m.dom ? ryw : moj, uSiebie: m.dom, wynik: `${m.wynik}${m.karne ? " k." : ""}`, rodzaj, rozegrany: true, biezacy: false, dodatek: <NotaWiersza m={m} />, onPress };
}
/** Najbliższy mecz (bez daty w terminarzu juniorów) → wiersz listy. */
function pozycjaNajblizszego(s: StanGry, m: { rywal: string; dom: boolean; kolejka: number }, klucz: string, nastepny: boolean): PozycjaMeczu {
  const moj = s.kluby[s.mojKlub]; const ryw = klubPoNazwie(s, m.rywal);
  return { klucz, r: m.kolejka - 1, nr: `${m.kolejka}.`, dom: m.dom ? moj : ryw, gosc: m.dom ? ryw : moj, uSiebie: m.dom, wynik: nastepny ? "TERAZ" : "–", rodzaj: null, rozegrany: false, biezacy: nastepny };
}

function Mecze({ s, pokaz }: { s: StanGry; pokaz: (m: MeczZawodnika) => void }) {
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
  const kz = kzStan(s);
  // terminarz ligi drużyny zawodnika: seniorzy — liga klubu, akademia — liga juniorów (kolejki w dniach kolejek seniorów)
  const liga = mojaLiga(s);
  const lj = kz.druzyna !== "seniorzy" ? mojaLigaJun(s, kz.druzyna) : undefined;
  const zLigi = (m: MeczZawodnika) => m.sezon === s.sezon && m.druzyna === kz.druzyna && (kz.druzyna === "seniorzy" ? m.rozgrywki === "Liga" : /^Liga juniorów/.test(m.rozgrywki));
  const wszystkie = ostatnieMecze(s, 400).filter((m) => m.sezon === s.sezon);
  const ligowe = new Map(wszystkie.filter(zLigi).map((m) => [m.kolejka, m]));
  const pozycje = useMemo(() => {
    try {
      return lj ? pozycjeTerminarza(s, { terminarz: lj.terminarz, wyniki: lj.wyniki, nazwaLigi: liga.nazwa, biezaca: lj.wyniki.length, ileSeniorow: liga.terminarz.length })
        : pozycjeTerminarza(s, { terminarz: liga.terminarz, wyniki: liga.wyniki, nazwaLigi: liga.nazwa, biezaca: s.kolejka, fifa: true });
    } catch { return []; }
  }, [s, s.sezon, s.kolejka, s.licznikDni, kz.druzyna]); // eslint-disable-line react-hooks/exhaustive-deps
  const inne = wszystkie.filter((m) => !zLigi(m));
  // 2.1.11 „jeden organizm”: terminarz całej ligi i karta meczu — te same komponenty co Terminarz menedżera, na kopii stanu (podgląd)
  const kopia = useMemo(() => kopiaDoOdczytu(s), [s, s.licznikDni, s.kolejka, s.sezon]); // eslint-disable-line react-hooks/exhaustive-deps
  const [karta, setKarta] = useState<MeczKarty | null>(null);
  return (
    <>
      <ListaTwoichMeczow podpis="Dotknij rozegranego meczu: Twoja nota, minuty i relacja."
        pozycje={pozycje.map((p) => { const m = ligowe.get(p.r + 1); return m ? { ...p, dodatek: <NotaWiersza m={m} />, onPress: () => pokaz(m) } : p; })} />
      {inne.length ? <ListaTwoichMeczow tytul="Puchary, sparingi i inne mecze" pozycje={inne.slice().reverse().map((m, i) => pozycjaZMeczu(s, m, `i${i}`, () => pokaz(m)))} /> : null}
      <TerminarzLigi s={kopia} otworz={setKarta} juniorzy={kz.druzyna !== "seniorzy" ? kz.druzyna : undefined} />
      <KartaMeczu s={kopia} mecz={karta} onClose={() => setKarta(null)} />
      <PanelPrzelozen s={s} />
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
  const prz = przepisyKariery();
  return (
    <>
      {/* 2.1.13: ten sam Dziennik kariery co u menedżera (ui/Dziennik: pasek liczb, filtry, oś czasu) — wpisy zawodnika */}
      <Sekcja tytul="Dziennik kariery" ikona="📖">
        <PanelDziennika s={s} />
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
  const kz = kzStan(s); // 2.1.10: junior — tabela otwiera się na jego lidze juniorów (U-17/U-19), drużyna wyróżniona
  return <Tabela s={kopia} juniorzy={kz.druzyna !== "seniorzy" ? kz.druzyna : undefined} zawodnik={kz.zawodnikId} />;
}
