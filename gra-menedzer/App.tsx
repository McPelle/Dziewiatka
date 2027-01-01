import { IKONY_MENU } from "./src/ui/zasoby/ikonyMenu";
import { LOGO_TARCZA } from "./src/ui/zasoby/logo";
import { EkranLadowania } from "./src/ui/EkranLadowania";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Image, Platform, Pressable, SafeAreaView, Text, View } from "react-native";
import type { StanGry } from "./src/engine/types";
import { Herb } from "./src/ui/Herb";
import { MenuGlowne } from "./src/ui/MenuGlowne";
import { TerazGra } from "./src/ui/Odtwarzacz";
import { zainstalujMuzyke } from "./src/ui/muzyka";
import { poprosOTrwalosc, strazMagazynu } from "./src/ui/magazyn/magazyn"; // 2.1.22
import type { EkranRozgrzewki as EkranRozgrzewkiT } from "./src/ui/magazyn/Rozgrzewka"; // 2.1.22 (sesja 2)
import { portretyStartu } from "./src/ui/magazyn/rozgrzewkaDane";
import { ZaslonaRozgrzewki } from "./src/ui/magazyn/ZaslonaRozgrzewki";
import type { SzybkiMecz as SzybkiMeczT } from "./src/ui/SzybkiMecz";
import type { Wyzwania as WyzwaniaT } from "./src/ui/Wyzwania";
import { M, motywKlubu, paletaKlubu, zastosujMotyw } from "./src/ui/motyw";
import { BelkaEkranu } from "./src/ui/ds/naglowki";
import { KurtynaPrzejsc, MOTYW_GRY, przejdz, PrzejscieZakladki, type MotywPrzejscia } from "./src/ui/ds/przejscia";
import { wlaczPauzePortretow } from "./src/ui/ds/pauzaPrzewijania";
import { leniwy } from "./src/ui/leniwe/leniwy";
import { nowyMeczWlaczony, TreningNowy } from "./src/ui/mecz2/przelacznik"; // 2.3.0: trening na nowym silniku
import { uriHerbu } from "./src/ui/Herb";
// menu bez silnika gry: wizytówki zapisów z localStorage, a silnik i ciężka część zapisu (ui/zapis.ts) leniwie (ui/zapisMenu.ts)
import { metaMenu, metaMenuZawodnika, poStarcieSilnika, przygotujNowaGrePozniej, silnikGry, startujSilnik, usunZapis, wczytaj, wczytajDaneGry, wczytajKarieraZawodnika, zaladujSilnik, zapisz } from "./src/ui/zapisMenu"; // B5: przygotujNowaGrePozniej
import type { KarieraZawodnika as KarieraZawodnikaT } from "./src/ui/zawodnik/KarieraZawodnika";
import type { KreatorZawodnika as KreatorZawodnikaT } from "./src/ui/zawodnik/KreatorZawodnika";
import type { NowaGra as NowaGraT } from "./src/ui/NowaGra";
import type { Pulpit as PulpitT } from "./src/ui/Pulpit";
import type { Sklad as SkladT } from "./src/ui/Sklad";
import { CZCIONKA, K, st } from "./src/ui/styl";
import type { Tabela as TabelaT } from "./src/ui/Tabela";
import type { Terminarz as TerminarzT } from "./src/ui/Terminarz";
import type { Transfery as TransferyT } from "./src/ui/Transfery";
import type { WczytajGre as WczytajGreT } from "./src/ui/WczytajGre";
import type { Wiecej as WiecejT } from "./src/ui/Wiecej";
import { GranicaBledu } from "./src/ui/stabilnosc/GranicaBledu";
import { anulujAutozapis, czekaZapis, planujAutozapis, podepnijZapisPrzyWyjsciu, wznowienieNaStarcie, zapamietajKariere, zapiszTeraz, zapomnijKariere } from "./src/ui/stabilnosc/wznowienie";
import { zainstalujStrazWebgl } from "./src/ui/stabilnosc/strazWebgl";
import { zainstalujCzarnaSkrzynke } from "./src/ui/stabilnosc/czarnaSkrzynka";
import { useUklad, zainstalujResponsywnosc } from "./src/ui/ds/responsywnosc";
import { BocznyPasek, ObszarTresci } from "./src/ui/ds/uklad";
import { ObszarZChowanymPaskiem } from "./src/ui/ds/chowanyPasek";
import { OknaGry, komunikat, potwierdz } from "./src/ui/okna"; // komunikaty w stylu gry (bez systemowych okienek)
import { zapiszWstecz } from "./src/ui/stabilnosc/czarnaSkrzynka"; // 2.1.22: diagnostyka „wstecz” do menu
import { oknoDoPrzywrocenia, zapomnijOkna } from "./src/ui/stabilnosc/oknoPrzywrocenia"; // 2.1.22: powrót do otwartego okna po restarcie
import type * as NaglowekKarieryT from "./src/ui/ds/naglowekKariery"; // nagłówek kariery — ten sam w karierze zawodnika (przez ui/silnikGry.ts)
import type { WidokKlubu as WidokKlubuT } from "./src/ui/WidokKlubu";
import type { ProfilZawodnika as ProfilZawodnikaT } from "./src/ui/ProfilZawodnika";
import { PasekDolny } from "./src/ui/ds/pasekDolny"; // dolny pasek nawigacji — ten sam w karierze zawodnika
import { MENU_MENEDZERA, KLUCZ_IKONY_MENEDZERA, type ZakMenedzera } from "./src/ui/ds/menuKariery";
import { ToastAktualizacji } from "./src/ui/wersja"; // „Zaktualizowano do wersji X — co nowego” (raz po łatce)
import { ustawPodstaweWstecz, zainstalujWstecz } from "./src/ui/ds/wstecz";
import { zainstalujAutoJakosc } from "./src/ui/ds/autoJakosc";

if (Platform.OS === "web") zainstalujStrazWebgl(); // konteksty WebGL: porzucone sceny zwalniane, limit jednoczesnych (iOS)
if (Platform.OS === "web") zainstalujCzarnaSkrzynke(); // przyczyna ostatniego restartu strony (localStorage dz_ostatni_restart)
// jeden system układu dla telefonu, tabletu i komputera (skala, boczne menu, kolumny — src/ui/ds/responsywnosc.ts),
// Esc / systemowe „wstecz” Androida / gest Safari → powrót w grze (src/ui/ds/wstecz.ts), auto-jakość grafiki 3D na słabszych urządzeniach
if (Platform.OS === "web") { zainstalujResponsywnosc(); zainstalujWstecz(); zainstalujAutoJakosc(); }

// Rzadziej otwierane ekrany jako osobne części JS (paczka startowa bez „Więcej”: encyklopedii, mapy Polski z reliefem,
// ustawień itd. — ok. 1,1 MB źródeł mniej do pobrania i skompilowania przed menu; pomiar: scripts/wydajnosc/bramka.mjs).
// „Więcej” dociąga się w tle kilka sekund po wejściu do kariery, więc pierwsze otwarcie zakładki jest natychmiastowe.
type PropsEkranu<T> = T extends (p: infer P) => unknown ? P : never;
const WczytywanieEkranu = () => <View style={{ padding: 40, alignItems: "center" }}><ActivityIndicator color={K.akcent} /></View>;
const Wiecej = leniwy<PropsEkranu<typeof WiecejT>>(() => import("./src/ui/Wiecej").then((m) => m.Wiecej), { zastepczy: WczytywanieEkranu });
// 2.1.22 (d): okna menu z silnikiem gry (nowa gra, wczytywanie, wyzwania) — osobne kawałki, wczytywane w tle zaraz po silniku
// (ui/silnikGry.ts — menu „Kontynuuj karierę” rysuje się bez niego); kliknięcie w menu przed ich wczytaniem — kółko pod kurtyną.
// Ekrany wchodzące do gry z menu (też szybki mecz i kreator zawodnika) najpierw wczytują silnik: hak „po meczu” i reszta
// dawnych importów statycznych App.tsx są gotowe przed pierwszym dniem gry, jak wcześniej.
const poSilniku = <T,>(f: () => Promise<T>) => () => zaladujSilnik().then(f);
const NowaGra = leniwy<PropsEkranu<typeof NowaGraT>>(poSilniku(() => import("./src/ui/NowaGra").then((m) => m.NowaGra)), { zastepczy: WczytywanieEkranu });
const WczytajGre = leniwy<PropsEkranu<typeof WczytajGreT>>(poSilniku(() => import("./src/ui/WczytajGre").then((m) => m.WczytajGre)), { zastepczy: WczytywanieEkranu });
const Wyzwania = leniwy<PropsEkranu<typeof WyzwaniaT>>(poSilniku(() => import("./src/ui/Wyzwania").then((m) => m.Wyzwania)), { zastepczy: WczytywanieEkranu });
const OKNA_MENU = [NowaGra, WczytajGre, Wyzwania];
// nagłówek kariery (ds/naglowekKariery, z danymi pulpitu i silnikiem) — w ui/silnikGry.ts; w karierze silnik jest zawsze wczytany
// (stan gry pochodzi z niego), więc to ten sam komponent rysowany od razu, bez zastępnika
const NaglowekKariery = (p: PropsEkranu<typeof NaglowekKarieryT.NaglowekKariery>) => { const S = silnikGry(); return S ? <S.NaglowekKariery {...p} /> : null; };
const GoraPaska = () => { const S = silnikGry(); return S ? <S.GoraPaska /> : null; };
const DolPaska = (p: PropsEkranu<typeof NaglowekKarieryT.DolPaska>) => { const S = silnikGry(); return S ? <S.DolPaska {...p} /> : null; };
const SzybkiMecz = leniwy<PropsEkranu<typeof SzybkiMeczT>>(poSilniku(() => import("./src/ui/SzybkiMecz").then((m) => m.SzybkiMecz)), { zastepczy: WczytywanieEkranu });
// 2.0.0: kariera zawodnika (kreator i ekran kariery) — osobne części JS, pobierane dopiero po wyborze trybu
const KreatorZawodnika = leniwy<PropsEkranu<typeof KreatorZawodnikaT>>(poSilniku(() => import("./src/ui/zawodnik/KreatorZawodnika").then((m) => m.KreatorZawodnika)), { zastepczy: WczytywanieEkranu });
const KarieraZawodnika = leniwy<PropsEkranu<typeof KarieraZawodnikaT>>(() => import("./src/ui/zawodnik/KarieraZawodnika").then((m) => m.KarieraZawodnika), { zastepczy: WczytywanieEkranu });
// 1.19 (start na iPhonie): ekrany kariery (Pulpit, Skład, Tabela, Terminarz, Transfery) też osobno — menu główne nie czeka na
// ich kod (ok. 2 MB JS mniej przed menu). Okna menu (nowa gra, wczytywanie, wyzwania) zostają w paczce startowej, żeby przyciski
// menu reagowały od razu (od 2.1.22 (d): w tle zaraz po silniku, OKNA_MENU); kod kariery wczytuje się przy wejściu do gry,
// pozostałe zakładki chwilę później w tle (EKRANY_W_TLE).
const Pulpit = leniwy<PropsEkranu<typeof PulpitT>>(() => import("./src/ui/Pulpit").then((m) => m.Pulpit), { zastepczy: WczytywanieEkranu });
const Sklad = leniwy<PropsEkranu<typeof SkladT>>(() => import("./src/ui/Sklad").then((m) => m.Sklad), { zastepczy: WczytywanieEkranu });
const Tabela = leniwy<PropsEkranu<typeof TabelaT>>(() => import("./src/ui/Tabela").then((m) => m.Tabela), { zastepczy: WczytywanieEkranu });
const Terminarz = leniwy<PropsEkranu<typeof TerminarzT>>(() => import("./src/ui/Terminarz").then((m) => m.Terminarz), { zastepczy: WczytywanieEkranu });
const Transfery = leniwy<PropsEkranu<typeof TransferyT>>(() => import("./src/ui/Transfery").then((m) => m.Transfery), { zastepczy: WczytywanieEkranu });
// 2.1.22 (c): okna przywracane po restarcie (podgląd klubu, profil zawodnika) — tylko w karierze, więc osobno: statyczny import
// wciągał do paczki startowej silnik 3D (ProfilZawodnika → PanelZycia → hala futsalu → stadion3d → model piłkarza, three.js:
// ok. 25 MB JS) i opóźniał menu z „Kontynuuj karierę”. Te same komponenty, wczytywane przy pierwszym otwarciu okna.
// ekran rozgrzewki przed wejściem do kariery: silnik portretów (Twarz, pula portretów) osobno; do wczytania ten sam ekran bez portretów
const EkranRozgrzewki = leniwy<PropsEkranu<typeof EkranRozgrzewkiT>>(() => import("./src/ui/magazyn/Rozgrzewka").then((m) => m.EkranRozgrzewki), { zastepczy: (p) => <ZaslonaRozgrzewki postep={0} opis={p.opis ?? "Przygotowuję grę…"} /> });
const WidokKlubu = leniwy<PropsEkranu<typeof WidokKlubuT>>(() => import("./src/ui/WidokKlubu").then((m) => m.WidokKlubu));
const ProfilZawodnika = leniwy<PropsEkranu<typeof ProfilZawodnikaT>>(() => import("./src/ui/ProfilZawodnika").then((m) => m.ProfilZawodnika));
/** Zakładki kariery dociągane w tle po wejściu do gry (Pulpit wczytuje się od razu — jest pierwszym ekranem). W menu nic się
 *  nie doczytuje: praca w tle zajęłaby wątek akurat wtedy, gdy gracz dotyka „Kontynuuj” albo „Nowa kariera”. */
const EKRANY_W_TLE = [Pulpit, Sklad, Tabela, Terminarz, Transfery];
/** Wznowienie po ubiciu karty: kariera zawodnika zapamiętuje „zakładkę” z prefiksem kz: (src/ui/stabilnosc/wznowienie.ts). */
const ZAKLADKA_KZ = "kz:zawodnik";

type Zakladka = ZakMenedzera;
type Ekran = "trening" | "szybki" | "wyzwania" | "menu" | "nowa" | "gra" | "wczytaj" | "nowyZawodnik" | "zawodnik" | "wczytajZawodnik";
const ZAKLADKI = MENU_MENEDZERA; // menu kariery — wspólne źródło z karierą zawodnika (ds/menuKariery)

// ikony 3D z Blendera dla zakładek dolnego paska
const KLUCZ_IKONY = KLUCZ_IKONY_MENEDZERA;

// Kurtyna przejść (ds/przejscia) nad wszystkimi ekranami — także nad ekranami ładowania.
export default function App() {
  // ostatnia linia obrony: błąd poza zakładkami nie zostawia pustego ekranu — „Spróbuj ponownie” montuje grę od nowa,
  // a kariera wraca sama z autozapisu (src/ui/stabilnosc/wznowienie.ts)
  return <><GranicaBledu nazwa="gra" naBlad={() => { zapiszTeraz(); }}><AppGry /></GranicaBledu><KurtynaPrzejsc /></>;
}

// motyw kurtyny: poza karierą granat i złoto gry z tarczą, w karierze barwy i herb klubu
const motywGry = (podpis: string, kierunek: 1 | -1 = 1): Partial<MotywPrzejscia> => ({ ...MOTYW_GRY, kierunek, podpis, znak: <Image source={{ uri: LOGO_TARCZA }} resizeMode="contain" style={{ width: 92, height: 104 }} /> });
function motywKariery(s: StanGry | null, kierunek: 1 | -1 = 1): Partial<MotywPrzejscia> {
  const klub = s?.kluby[s.mojKlub];
  if (!klub) return motywGry("Dziewiątka", kierunek);
  const p = paletaKlubu(klub.nazwa);
  return { tlo: p.tlo, akcent: p.akcent, akcent2: p.akcent2, barwy: p.barwy, kierunek, podpis: klub.nazwa, obraz: uriHerbu(klub), znak: <Herb klub={klub} rozmiar={104} /> };
}

function AppGry() {
  useEffect(() => { // 2.1.22: jeden globalny menedżer muzyki (muzyka.ts) — start przy pierwszym geście, wznawianie po tle, bez start/stop w ekranach
    if (Platform.OS !== "web" || typeof window === "undefined") return;
    zainstalujMuzyke();
    // 2.1.22: magazyn — wykrycie wyczyszczonej pamięci offline (ciche ponowne pobranie) i prośba o trwały magazyn przy pierwszym geście
    void strazMagazynu();
    const trwalosc = () => { void poprosOTrwalosc(); window.removeEventListener("pointerup", trwalosc); };
    window.addEventListener("pointerup", trwalosc);
  }, []);
  const [stan, setStan] = useState<StanGry | null>(null);
  const [laduje, setLaduje] = useState(true);
  const [kreatorKlubuNowej, setKreatorKlubuNowej] = useState(false); // 2.0.0: kreator klubu ma własną belkę — bez podwójnego nagłówka
  const [, setWersja] = useState(0);
  // iOS ubił kartę w trakcie kariery (pamięć, tło, aktualizacja) → po starcie wracamy sami do kariery, na tę samą zakładkę
  const [wznowW] = useState(() => (Platform.OS === "web" ? wznowienieNaStarcie() : null));
  // 2.0.0: wznowienie kariery zawodnika (osobny autozapis) — kariera menedżera wczytuje się wtedy w tle tylko dla menu
  const wznowKZ = wznowW?.zakladka === ZAKLADKA_KZ;
  const wznow = wznowKZ ? null : wznowW;
  // 2.1.22 (sesja 2): po restarcie strony — to samo okno co przed nim (podgląd klubu / profil zawodnika), tylko kariera menedżera
  const [oknoPrzywr, setOknoPrzywr] = useState(() => { const w = Platform.OS === "web" ? oknoDoPrzywrocenia() : null; return wznowW && !wznowKZ && !wznowW.lekko ? w : null; });
  const [stanKZ, setStanKZ] = useState<StanGry | null>(null);
  const [czekaKZ, setCzekaKZ] = useState(wznowKZ);
  const [, setWersjaKZ] = useState(0);
  const [zakladka, setZakladka] = useState<Zakladka>(() => (wznow && ZAKLADKI.some(([id]) => id === wznow.zakladka) ? (wznow.zakladka as Zakladka) : "pulpit"));
  const [ekran, setEkran] = useState<Ekran>("menu");
  // kierunek przejścia zakładek (belka i treść jadą zgodnie z kolejnością na dolnym pasku)
  const kierZakladki = useRef<1 | -1>(1);
  const naZakladke = (z: Zakladka) => { kierZakladki.current = ZAKLADKI.findIndex(([id]) => id === z) >= ZAKLADKI.findIndex(([id]) => id === zakladka) ? 1 : -1; setZakladka(z); };
  const [czekaNaZapis, setCzekaNaZapis] = useState(!!wznow);
  // 2.1.22 (d): silnik gry i ciężka część zapisu (ui/zapisMenu.ts → ui/silnikGry.ts) dopiero, gdy menu z „Kontynuuj karierę”
  // jest już widoczne i przyjmuje dotyk: dwie klatki po pierwszym obrazie + chwila na wejście przycisków (kaskada). Przy wznowieniu
  // kariery od razu; kliknięcie w menu (Kontynuuj, Nowa kariera, Wczytaj…) też otwiera bramę od razu. Do tego czasu dane gry
  // i autozapis (efekty niżej) czekają. Po silniku — w tle okna menu (OKNA_MENU), żeby przyciski menu nie czekały na kod.
  useEffect(() => {
    if (wznowW) { startujSilnik(); return; }
    let t: ReturnType<typeof setTimeout> | undefined; let k1 = 0, k2 = 0;
    k1 = requestAnimationFrame(() => { k2 = requestAnimationFrame(() => { t = setTimeout(startujSilnik, 500); }); });
    return () => { cancelAnimationFrame(k1); cancelAnimationFrame(k2); if (t) clearTimeout(t); };
  }, []);
  useEffect(() => {
    let stop = false;
    poStarcieSilnika().then(async () => { for (const o of OKNA_MENU) { if (stop) return; await new Promise((ok) => setTimeout(ok, 150)); await o.wczytaj().catch(() => { /* offline: przy otwarciu */ }); } }, () => { /* offline */ });
    return () => { stop = true; };
  }, []);
  // dane gry w osobnych częściach paczki (przynależność, flagi) — silnik ich potrzebuje przed nową grą/wczytaniem
  const [daneGotowe, setDaneGotowe] = useState(false);
  useEffect(() => { let k = false; const sprobuj = () => wczytajDaneGry().then(() => { if (!k) setDaneGotowe(true); }, () => { if (!k) setTimeout(sprobuj, 2000); }); sprobuj(); return () => { k = true; }; }, []);
  // zapis wczytuje się w tle — menu jest od razu gotowe do klikania
  useEffect(() => {
    // wczytanie zapisu w tle; gdy pamięć telefonu nie odpowiada — ponowna próba, a menu i tak działa
    let koniec = false;
    // JEDNO wczytanie (duża kariera na iPhonie: parse + migracje to kilka–kilkanaście sekund; drugie równoległe wczytanie
    // podwajało szczyt pamięci przy wznowieniu); po 25 s komunikat, ale spóźniony wynik i tak trafia do gry
    const t = setTimeout(async () => {
      const p = wczytaj().catch(() => "czas" as const);
      const w = await Promise.race([p, new Promise<"czas">((r) => setTimeout(() => r("czas"), 25000))]);
      if (koniec) return;
      if (w === "czas") {
        setLaduje(false); setCzekaNaZapis(false);
        komunikat("Nie udało się wczytać zapisu z pamięci telefonu. Zamknij grę całkiem i otwórz ponownie (zapis nie zniknął).");
        p.then((x) => { if (!koniec && x && x !== "czas") setStan((st0) => st0 ?? x); });
        return;
      }
      if (!w) { zapomnijKariere(); setCzekaNaZapis(false); } // brak zapisu — wznowienie niemożliwe, zostaje menu
      setStan(w); setLaduje(false);
    }, 30);
    return () => { koniec = true; clearTimeout(t); };
  }, []);

  const odswiez = useCallback(() => {
    setWersja((w) => w + 1);
    // autozapis w wolnej chwili (bez przycięć przy klikaniu): po 1,5 s spokoju, ale najpóźniej co 8 s przy ciągłym „Dalej”,
    // i od razu, gdy aplikacja idzie w tło (src/ui/stabilnosc/wznowienie.ts)
    if (stan) planujAutozapis(() => zapisz(stan));
  }, [stan]);
  const odswiezKZ = useCallback(() => {
    setWersjaKZ((w) => w + 1);
    if (stanKZ) planujAutozapis(() => zapisz(stanKZ)); // zapis kariery zawodnika — własne klucze (ui/zapis.ts rozpoznaje tryb)
  }, [stanKZ]);
  // zapis przy wyjściu / w tle: aktywna kariera (zawodnika na jej ekranie, inaczej menedżera)
  const stanRef = useRef(stan); stanRef.current = ekran === "zawodnik" && stanKZ ? stanKZ : stan;
  useEffect(() => { podepnijZapisPrzyWyjsciu(() => (stanRef.current ? zapisz(stanRef.current) : undefined)); }, []);
  useEffect(() => { // scripts/wydajnosc (aktywne tylko pod narzędziem pomiaru); hak jest w silniku — po bramie startu
    const S = silnikGry(); if (S) { S.podlaczPomiar(stan, odswiez); return; }
    let k = false; poStarcieSilnika().then((S2) => { if (!k) S2.podlaczPomiar(stan, odswiez); }, () => { /* offline */ });
    return () => { k = true; };
  });

  // Krótki ekran wczytywania przy wejściu do gry (jak w grach na PC).
  // wejście do kariery za kurtyną w barwach klubu (ds/przejscia); kariera montuje się pod zasłoną z herbem
  // 2.1.22 (sesja 2): przed pierwszym wejściem do kariery — ekran wczytywania (silnik portretów + pierwsze portrety, maks. 1 s)
  const [rozgrzewka, setRozgrzewka] = useState<{ s: StanGry; ids: string[]; dalej: () => void } | null>(null);
  const poRozgrzewce = (s: StanGry | null, zawodnikId: string | null, dalej: () => void) => {
    if (!s || rozgrzano.current) { dalej(); return; }
    rozgrzano.current = true; setRozgrzewka({ s, ids: portretyStartu(s, zawodnikId), dalej });
  };
  const rozgrzano = useRef(false);
  // 2.3.0: szybki mecz i wyzwania budują własny świat w tej samej pamięci — przed powrotem kariera dostaje swoją z powrotem
  const oddajPamiec = (s: StanGry | null) => { silnikGry()?.zapis.odtworzPamiecKariery(s); };
  const wejdzDoGry = (s: StanGry | null = stan, z: Zakladka = "pulpit") => { oddajPamiec(s); poRozgrzewce(s, null, () => przejdz(() => { setZakladka(z); setEkran("gra"); }, motywKariery(s))); };
  const wejdzDoKZ = (s: StanGry) => { oddajPamiec(s); poRozgrzewce(s, s.karieraZawodnika?.zawodnikId ?? null, () => przejdz(() => { setStanKZ(s); setEkran("zawodnik"); }, motywKariery(s))); };
  // wczytany stan dowolnego trybu (import z pliku/schowka trafia tu z obu ekranów „Wczytaj”) → właściwa kariera
  const wczytanoStan = (s: StanGry) => { zapisz(s); if (silnikGry()!.czyKarieraZawodnika(s)) wejdzDoKZ(s); else { setStan(s); wejdzDoGry(s); } };
  const [ladujeKZ, setLadujeKZ] = useState(false);
  const kontynuujKZ = () => {
    startujSilnik();
    if (stanKZ) { wejdzDoKZ(stanKZ); return; }
    setLadujeKZ(true);
    wczytajKarieraZawodnika().then((s) => { setLadujeKZ(false); if (s) wejdzDoKZ(s); else komunikat("Nie znaleziono zapisu kariery zawodnika."); }, () => { setLadujeKZ(false); komunikat("Nie udało się wczytać kariery zawodnika."); });
  };
  const nowyZawodnik = () => {
    if (metaMenuZawodnika()) potwierdz("Zacząć nową karierę zawodnika? Obecny autozapis zawodnika zostanie nadpisany (zapisy w slotach zostają).", () => doEkranu("nowyZawodnik", "Nowy zawodnik"), "Zacznij");
    else doEkranu("nowyZawodnik", "Nowy zawodnik");
  };
  // wznowienie kariery zawodnika po ubiciu karty (iOS): autozapis zawodnika → od razu jego ekran
  useEffect(() => {
    if (!czekaKZ) return;
    let k = false;
    wczytajKarieraZawodnika().then((s) => { if (k) return; setCzekaKZ(false); if (s) { setStanKZ(s); setEkran("zawodnik"); } else zapomnijKariere(); }, () => { if (!k) { setCzekaKZ(false); zapomnijKariere(); } });
    return () => { k = true; };
  }, []);
  const doEkranu = (e: Ekran, podpis: string, kier: 1 | -1 = 1) => { startujSilnik(); przejdz(() => setEkran(e), motywGry(podpis, kier)); };
  const u = useUklad();
  useEffect(() => { if (czekaNaZapis && !laduje) { setCzekaNaZapis(false); if (stan) wejdzDoGry(stan, wznow && ekran === "menu" ? zakladka : "pulpit"); } }, [czekaNaZapis, laduje, stan]);
  // gdzie jest gracz — do wznowienia po ubiciu karty; wyjście do menu / nowa gra = świadome opuszczenie kariery
  // punkt 44 (scripts/paczka/aktualizacja.js): po powrocie do aplikacji w MENU nowa wersja instaluje się od razu (bez paska);
  // w karierze — pasek na zwykłym ekranie. Tylko web (na natywnym nie ma window.__dzEkranGry).
  useEffect(() => { if (Platform.OS === "web" && typeof window !== "undefined") (window as unknown as { __dzEkranGry?: string }).__dzEkranGry = ekran; }, [ekran]);
  useEffect(() => { if (Platform.OS === "web" && ekran === "gra" && stan) zapamietajKariere(zakladka); }, [ekran, zakladka, !!stan]);
  useEffect(() => { if (Platform.OS === "web" && ekran === "zawodnik" && stanKZ) zapamietajKariere(ZAKLADKA_KZ); }, [ekran, !!stanKZ]);
  // 1.19: znacznik czasu startu (pomiar: scripts/latka119a/start.mjs) i zakładki kariery w tle po wejściu do gry
  useEffect(() => { if (typeof window !== "undefined") { const w = window as unknown as { __dzStart?: Record<string, number> }; (w.__dzStart ??= {}).menu ??= typeof performance !== "undefined" ? Math.round(performance.now()) : 0; } }, []);
  useEffect(() => {
    if (ekran !== "gra") return;
    let stop = false;
    const t = setTimeout(async () => { for (const e of EKRANY_W_TLE) { if (stop) return; await e.wczytaj().catch(() => { /* offline: przy otwarciu */ }); await new Promise((ok) => setTimeout(ok, 120)); } }, 1500);
    return () => { stop = true; clearTimeout(t); };
  }, [ekran === "gra"]);
  // część „Więcej” w tle po wejściu do kariery (bez czekania przy pierwszym otwarciu zakładki)
  useEffect(() => { if (ekran !== "gra") return; const t = setTimeout(() => { Wiecej.wczytaj().catch(() => { /* offline: wczyta się przy otwarciu */ }); }, 6000); return () => clearTimeout(t); }, [ekran === "gra"]);
  // wyjście z kariery do menu: oczekujący autozapis od razu (menu pokazuje „Kontynuuj” z aktualnym stanem)
  useEffect(() => { if (ekran !== "gra" && ekran !== "zawodnik" && czekaZapis()) zapiszTeraz(); }, [ekran]);

  const doMenu = (nowa?: boolean) => {
    if (nowa) {
      potwierdz("Zacząć nową karierę? Obecny zapis zniknie.", async () => {
        zapomnijKariere(); anulujAutozapis(); // świadome wyjście z kariery — następny start pokaże menu; stary stan nie wróci
        await usunZapis(); przejdz(() => { setStan(null); setEkran("nowa"); }, motywGry("Nowa kariera"));
      }, "Zacznij");
    } else { zapomnijKariere(); zapomnijOkna(); przejdz(() => setEkran("menu"), motywKariery(stan, -1)); }
  };
  // 2.0.5: były zawodnik obejmuje klub jako trener — ta sama osoba i ten sam świat przechodzą do kariery menedżera
  // (engine/koniecKariery/przejscie.ts); stan od teraz zapisuje się jako kariera menedżera
  const zKZdoTrenera = (s: StanGry) => { anulujAutozapis(); setStanKZ(null); setStan(s); zapisz(s); wejdzDoGry(s); };
  const zKZdoMenu = () => { if (czekaZapis()) zapiszTeraz(); zapomnijKariere(); zapomnijOkna(); przejdz(() => setEkran("menu"), motywKariery(stanKZ, -1)); };

  // motyw w barwach klubu tylko w karierze: zmienne CSS na <html> ustawiane po wejściu do gry, zdejmowane w menu/wyborze klubu
  const klubKariery = ekran === "gra" && stan ? stan.kluby[stan.mojKlub] ?? null : ekran === "zawodnik" && stanKZ ? stanKZ.kluby[stanKZ.mojKlub] ?? null : null;
  const stanKlimatu = ekran === "zawodnik" ? stanKZ : stan;
  useEffect(() => { zastosujMotyw(klubKariery); });
  // płynność: w karierze kolejka portretów 3D czeka, dopóki użytkownik przewija listę (ds/pauzaPrzewijania)
  useEffect(() => (ekran === "gra" ? wlaczPauzePortretow() : undefined), [ekran]);
  // klimat ekranów kariery (ds/klimat): pora dnia + dzień meczowy + zima → jedna warstwa gradientu CSS (--dz-klimat), liczona
  // tylko przy zmianie dnia w grze albo godziny na zegarze (nie przy każdym renderze)
  const kluczKlimatu = klubKariery && stanKlimatu ? `${ekran}|${stanKlimatu.sezon}|${stanKlimatu.kolejka}|${stanKlimatu.dzien ?? 0}|${stanKlimatu.okres ? 1 : 0}|${new Date().getHours()}` : "";
  useEffect(() => { const S = silnikGry(); if (!S) return; /* przed silnikiem: menu bez klimatu */ try { S.zastosujKlimat(kluczKlimatu && stanKlimatu ? S.klimat(stanKlimatu) : null); } catch { /* klimat to tylko ozdoba */ } }, [kluczKlimatu]);

  // podstawa „wstecz” (Esc, przycisk wstecz Androida, gest Safari): zakładka kariery → Klub → menu; ekrany spoza kariery → menu
  useEffect(() => {
    if (ekran === "menu") { ustawPodstaweWstecz(null, false); return; }
    ustawPodstaweWstecz(() => {
      // 2.1.22 (sesja 2): „wstecz” na Pulpicie (gest od krawędzi w Safari, przycisk Androida, Esc) NIE wyrzuca już do menu startowego
      // — dwa przypadkowe gesty przy przewijaniu list zawodników kończyły karierę na ekranie „Wczytaj / Nowa / Kontynuuj”. Pytamy.
      if (ekran === "gra") { if (zakladka !== "pulpit") naZakladke("pulpit"); else { zapiszWstecz(); potwierdz("Wyjść do menu głównego? Kariera jest zapisana.", () => doMenu(), "Wyjdź"); } return true; }
      if (ekran === "zawodnik") { zapiszWstecz(); potwierdz("Wyjść do menu głównego? Kariera jest zapisana.", () => zKZdoMenu(), "Wyjdź"); return true; }
      doEkranu("menu", "Menu", -1); return true;
    }, true);
  });
  // skróty klawiszowe kariery (komputer): 1–6 = zakładki (jak kolejność w menu)
  useEffect(() => {
    if (Platform.OS !== "web" || ekran !== "gra" || !u.mysz) return;
    const k = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
      const t = e.target as HTMLElement | null; if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      if (document.querySelector('[aria-modal="true"][role="dialog"]')) return;
      const i = "123456".indexOf(e.key); if (i >= 0 && ZAKLADKI[i]) { naZakladke(ZAKLADKI[i][0]); e.preventDefault(); }
    };
    document.addEventListener("keydown", k); return () => document.removeEventListener("keydown", k);
  });

  if (laduje && ekran !== "menu") return <EkranLadowania tekst="Wczytywanie kariery…" />;
  if (czekaNaZapis && wznow && ekran === "menu") return <EkranLadowania tekst="Wznawianie kariery…" />;
  if ((czekaKZ || ladujeKZ) && ekran === "menu") return <EkranLadowania tekst={czekaKZ ? "Wznawianie kariery zawodnika…" : "Wczytywanie kariery zawodnika…"} />;
  // punkt 35: „Nowa kariera” otwiera wybór ligi od razu — NowaGra sama czeka na dane przed budową świata (lista klubów, kreatory)
  if (!daneGotowe && ekran !== "menu" && ekran !== "gra" && ekran !== "nowa") return <EkranLadowania tekst="Wczytywanie danych gry…" />;

  return (
    <SafeAreaView style={st.ekran}>
      <StatusBar style="light" />
      <TerazGra />
      <ToastAktualizacji />
      {rozgrzewka ? <EkranRozgrzewki s={rozgrzewka.s} ids={rozgrzewka.ids} kiedy="kariera" opis="Przygotowuję karierę…" onGotowe={() => { const d = rozgrzewka.dalej; setRozgrzewka(null); d(); }} /> : null}
      <OknaGry />
      {oknoPrzywr && stan && ekran === "gra" && !czekaNaZapis ? (oknoPrzywr.typ === "klub"
        ? <WidokKlubu s={stan} klubId={stan.kluby[oknoPrzywr.id] ? oknoPrzywr.id : null} onClose={() => setOknoPrzywr(null)} odswiez={odswiez} />
        : <ProfilZawodnika s={stan} zawodnikId={stan.zawodnicy[oknoPrzywr.id] ? oknoPrzywr.id : null} onClose={() => setOknoPrzywr(null)} odswiez={odswiez} />) : null}
      {ekran === "menu" && <MenuGlowne stan={stan} meta={laduje ? metaMenu() : null} czeka={czekaNaZapis} naKontynuuj={() => { startujSilnik(); if (laduje) setCzekaNaZapis(true); else wejdzDoGry(); }} naNowa={() => doEkranu("nowa", "Nowa kariera")} naWczytaj={() => doEkranu("wczytaj", "Wczytaj grę")} naSzybki={() => doEkranu("szybki", "Szybki mecz")} naWyzwania={() => doEkranu("wyzwania", "Wyzwania")} naTrening={nowyMeczWlaczony() ? () => doEkranu("trening", "Trening") : undefined}
        metaKZ={metaMenuZawodnika()} naKontynuujKZ={kontynuujKZ} naNowyZawodnik={nowyZawodnik} naWczytajKZ={() => doEkranu("wczytajZawodnik", "Wczytaj zawodnika")} />}
      {/* ekrany spoza kariery na szerokim ekranie: wyśrodkowany panel (formularze i listy nie rozciągają się na 1920 px) */}
      {ekran === "szybki" && <ObszarTresci maks={1100}><SzybkiMecz onWstecz={() => doEkranu("menu", "Menu", -1)} /></ObszarTresci>}
      {ekran === "trening" && <ObszarTresci maks={1100}><TreningNowy kariera={stan ?? stanKZ} onWstecz={() => doEkranu("menu", "Menu", -1)} /></ObszarTresci>}
      {ekran === "wyzwania" && <ObszarTresci maks={1100}><Wyzwania ukonczone={stan?.osiagnieciaFlagi} onWstecz={() => doEkranu("menu", "Menu", -1)} onStart={(s) => { przygotujNowaGrePozniej(s); setStan(s); zapisz(s); wejdzDoGry(s); }} /></ObszarTresci>}
      {ekran === "wczytaj" && <ObszarTresci maks={1100}><WczytajGre onWczytaj={wczytanoStan} onWstecz={() => doEkranu("menu", "Menu", -1)} /></ObszarTresci>}
      {ekran === "wczytajZawodnik" && <ObszarTresci maks={1100}><WczytajGre tryb="zawodnik" onWczytaj={wczytanoStan} onWstecz={() => doEkranu("menu", "Menu", -1)} /></ObszarTresci>}
      {ekran === "nowyZawodnik" && <ObszarTresci maks={1100}><KreatorZawodnika onWstecz={() => doEkranu("menu", "Menu", -1)} onStart={(s) => { przygotujNowaGrePozniej(s); planujAutozapis(() => zapisz(s)); wejdzDoKZ(s); }} /></ObszarTresci>}
      {/* kariera zawodnika: ta sama obudowa co kariera menedżera (pasek przy krawędzi, treść w ObszarTresci) */}
      {ekran === "zawodnik" && stanKZ && <View style={{ flex: 1 }}><GranicaBledu nazwa="kariera zawodnika" naBlad={() => zapisz(stanKZ)}><KarieraZawodnika s={stanKZ} odswiez={odswiezKZ} onMenu={zKZdoMenu} onNowa={nowyZawodnik} onKarieraTrenera={zKZdoTrenera} /></GranicaBledu></View>}
      {ekran === "nowa" && (
        <ObszarTresci maks={1100}>
          {kreatorKlubuNowej ? null : <HeroStart onWstecz={stan ? () => doEkranu("menu", "Menu", -1) : undefined} />}
          <NowaGra daneGotowe={daneGotowe} onStart={(s) => { przygotujNowaGrePozniej(s); setStan(s); planujAutozapis(() => zapisz(s)); wejdzDoGry(s); }} onKreatorKlubu={setKreatorKlubuNowej} />
        </ObszarTresci>
      )}
      {ekran === "gra" && stan && (
        <View style={{ flex: 1, flexDirection: u.boczneMenu ? "row" : "column" }}>
          {/* komputer / tablet poziomo: stały boczny pasek nawigacji zamiast dolnych zakładek */}
          {u.boczneMenu && <BocznyPasek pozycje={ZAKLADKI.map(([id, emoji, nazwa], i) => ({ id, nazwa, emoji, ikona: IKONY_MENU[KLUCZ_IKONY[id]], skrot: String(i + 1) }))} aktywna={zakladka} na={naZakladke}
            akcent={motywKlubu() ? M.akcent : K.akcent} gora={<GoraPaska />} dol={<DolPaska onMenu={() => doMenu()} onNowa={() => doMenu(true)} />} />}
          <View style={{ flex: 1, minWidth: 0 }}>
          <GranicaBledu nazwa="nagłówek" zapas={<View style={{ height: 8 }} />}><NaglowekKariery s={stan} zakladka={zakladka} u={u} onMenu={() => doMenu()} onNowa={() => doMenu(true)} /></GranicaBledu>
          {/* dolne zakładki chowają się przy przewijaniu w dół i wracają przy przewinięciu w górę (ds/chowanyPasek, #952/#960) */}
          <ObszarZChowanymPaskiem klucz={zakladka} wlaczony={!u.boczneMenu}
            pasek={!u.boczneMenu ? <PasekDolny pozycje={ZAKLADKI.map(([id, emoji, nazwa]) => ({ id, nazwa, emoji, ikona: IKONY_MENU[KLUCZ_IKONY[id]] }))} aktywna={zakladka} na={naZakladke} akcent={motywKlubu() ? M.akcent : K.akcent} u={u} /> : null}>
          <ObszarTresci>
          <PrzejscieZakladki klucz={zakladka} kierunek={kierZakladki.current} akcent={motywKlubu() ? M.akcent : K.akcent} akcent2={motywKlubu() ? M.akcent2 : "#ffffff"} onSwipe={(d) => { const i = ZAKLADKI.findIndex(([id]) => id === zakladka); const n = ZAKLADKI[i + d]; if (n) naZakladke(n[0]); }}>
            {/* błąd jednego ekranu nie zrywa gry: komunikat w miejscu zakładki + natychmiastowy zapis (src/ui/stabilnosc) */}
            <GranicaBledu nazwa={zakladka} klucz={zakladka} naBlad={() => zapisz(stan)} naWroc={zakladka !== "pulpit" ? () => naZakladke("pulpit") : undefined} wrocTekst="Do zakładki Klub">
            {zakladka === "pulpit" && <Pulpit s={stan} odswiez={odswiez} pokazMecz={() => naZakladke("mecze")} />}
            {zakladka === "sklad" && <Sklad s={stan} odswiez={odswiez} />}
            {zakladka === "tabela" && <Tabela s={stan} />}
            {zakladka === "mecze" && <Terminarz s={stan} />}
            {zakladka === "transfery" && <Transfery s={stan} odswiez={odswiez} />}
            {zakladka === "wiecej" && <Wiecej s={stan} odswiez={odswiez} />}
            </GranicaBledu>
          </PrzejscieZakladki>
          </ObszarTresci>
          </ObszarZChowanymPaskiem>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

// Pasek marki nad kreatorem nowej gry — wspólny renderer nagłówków (ds/naglowki).
function HeroStart({ onWstecz }: { onWstecz?: () => void }) {
  return <BelkaEkranu tytul="Nowa kariera" podtytul="Liga, województwo i klub — albo własny klub od zera" onWstecz={onWstecz} />;
}


