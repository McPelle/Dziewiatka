import { IKONY_MENU } from "./src/ui/zasoby/ikonyMenu";
import { TekstJednaLinia } from "./src/ui/TekstJednaLinia";
import { LOGO_NAPIS, LOGO_NAPIS_WH, LOGO_TARCZA, LOGO_TARCZA_WH } from "./src/ui/zasoby/logo";
import { EkranLadowania } from "./src/ui/EkranLadowania";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Image, Platform, Pressable, SafeAreaView, Text, View } from "react-native";
import { zl } from "./src/engine/losuj";
import { ileKolejek, mojaLiga } from "./src/engine/sezon";
import type { StanGry } from "./src/engine/types";
import { Herb } from "./src/ui/Herb";
import { MenuGlowne } from "./src/ui/MenuGlowne";
import { TerazGra } from "./src/ui/Odtwarzacz";
import { startMuzyki } from "./src/ui/muzyka";
import type { SzybkiMecz as SzybkiMeczT } from "./src/ui/SzybkiMecz";
import { Wyzwania } from "./src/ui/Wyzwania";
import { koloryMotywu, M, motywKlubu, paletaKlubu, zastosujMotyw } from "./src/ui/motyw";
import { BelkaEkranu } from "./src/ui/ds/naglowki";
import { KurtynaPrzejsc, MOTYW_GRY, przejdz, PrzejscieZakladki, type MotywPrzejscia } from "./src/ui/ds/przejscia";
import { klimat, zastosujKlimat } from "./src/ui/ds/klimat";
import { wlaczPauzePortretow } from "./src/ui/ds/pauzaPrzewijania";
import { leniwy } from "./src/ui/leniwe/leniwy";
import { grafika3D } from "./src/ui/leniwe/grafika";
import { LogoLigi } from "./src/ui/LogoLigi";
import { przydomek } from "./src/data/przydomki";
import { rokZalozenia } from "./src/data/zalozenie";
import { nazwaPierwszejDruzyny, uriHerbu } from "./src/ui/Herb";
import { AnimLiczba } from "./src/ui/KafelkiPulpitu";
import { metaMenu, metaMenuZawodnika, wczytajKarieraZawodnika } from "./src/ui/zapis";
import { czyKarieraZawodnika } from "./src/engine/karieraZawodnika/wspolne";
import type { KarieraZawodnika as KarieraZawodnikaT } from "./src/ui/zawodnik/KarieraZawodnika";
import type { KreatorZawodnika as KreatorZawodnikaT } from "./src/ui/zawodnik/KreatorZawodnika";
import { PodtytulGry } from "./src/ui/menu/PodtytulGry";
import { NowaGra } from "./src/ui/NowaGra";
import type { Pulpit as PulpitT } from "./src/ui/Pulpit";
import type { Sklad as SkladT } from "./src/ui/Sklad";
import { web, CZCIONKA, cien, CIENIE, G, K, st } from "./src/ui/styl";
import type { Tabela as TabelaT } from "./src/ui/Tabela";
import type { Terminarz as TerminarzT } from "./src/ui/Terminarz";
import type { Transfery as TransferyT } from "./src/ui/Transfery";
import { WczytajGre } from "./src/ui/WczytajGre";
import type { Wiecej as WiecejT } from "./src/ui/Wiecej";
import { usunZapis, wczytaj, wczytajDaneGry, zapisz } from "./src/ui/zapis";
import { podlaczPomiar } from "./src/ui/pomiarWydajnosci";
import { nazwaLigi } from "./src/data/nazwyLigOficjalne";
import "./src/engine/generatorSpolecznosci"; // rejestruje hak „po meczu” (wpisy kibiców w sieci) w zywySwiat.hakiPoMeczu
import { GranicaBledu } from "./src/ui/stabilnosc/GranicaBledu";
import { anulujAutozapis, czekaZapis, planujAutozapis, podepnijZapisPrzyWyjsciu, wznowienieNaStarcie, zapamietajKariere, zapiszTeraz, zapomnijKariere } from "./src/ui/stabilnosc/wznowienie";
import { zainstalujStrazWebgl } from "./src/ui/stabilnosc/strazWebgl";
import { zainstalujCzarnaSkrzynke } from "./src/ui/stabilnosc/czarnaSkrzynka";
import { useUklad, zainstalujResponsywnosc, type Uklad } from "./src/ui/ds/responsywnosc";
import { BocznyPasek, ObszarTresci } from "./src/ui/ds/uklad";
import { ObszarZChowanymPaskiem } from "./src/ui/ds/chowanyPasek";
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
const SzybkiMecz = leniwy<PropsEkranu<typeof SzybkiMeczT>>(() => import("./src/ui/SzybkiMecz").then((m) => m.SzybkiMecz), { zastepczy: WczytywanieEkranu });
// 2.0.0: kariera zawodnika (kreator i ekran kariery) — osobne części JS, pobierane dopiero po wyborze trybu
const KreatorZawodnika = leniwy<PropsEkranu<typeof KreatorZawodnikaT>>(() => import("./src/ui/zawodnik/KreatorZawodnika").then((m) => m.KreatorZawodnika), { zastepczy: WczytywanieEkranu });
const KarieraZawodnika = leniwy<PropsEkranu<typeof KarieraZawodnikaT>>(() => import("./src/ui/zawodnik/KarieraZawodnika").then((m) => m.KarieraZawodnika), { zastepczy: WczytywanieEkranu });
// 1.19 (start na iPhonie): ekrany kariery (Pulpit, Skład, Tabela, Terminarz, Transfery) też osobno — menu główne nie czeka na
// ich kod (ok. 2 MB JS mniej przed menu). Okna menu (nowa gra, wczytywanie, wyzwania) zostają w paczce startowej, żeby przyciski
// menu reagowały od razu; kod kariery wczytuje się przy wejściu do gry, pozostałe zakładki chwilę później w tle (EKRANY_W_TLE).
const Pulpit = leniwy<PropsEkranu<typeof PulpitT>>(() => import("./src/ui/Pulpit").then((m) => m.Pulpit), { zastepczy: WczytywanieEkranu });
const Sklad = leniwy<PropsEkranu<typeof SkladT>>(() => import("./src/ui/Sklad").then((m) => m.Sklad), { zastepczy: WczytywanieEkranu });
const Tabela = leniwy<PropsEkranu<typeof TabelaT>>(() => import("./src/ui/Tabela").then((m) => m.Tabela), { zastepczy: WczytywanieEkranu });
const Terminarz = leniwy<PropsEkranu<typeof TerminarzT>>(() => import("./src/ui/Terminarz").then((m) => m.Terminarz), { zastepczy: WczytywanieEkranu });
const Transfery = leniwy<PropsEkranu<typeof TransferyT>>(() => import("./src/ui/Transfery").then((m) => m.Transfery), { zastepczy: WczytywanieEkranu });
/** Zakładki kariery dociągane w tle po wejściu do gry (Pulpit wczytuje się od razu — jest pierwszym ekranem). W menu nic się
 *  nie doczytuje: praca w tle zajęłaby wątek akurat wtedy, gdy gracz dotyka „Kontynuuj” albo „Nowa kariera”. */
const EKRANY_W_TLE = [Pulpit, Sklad, Tabela, Terminarz, Transfery];
/** Wznowienie po ubiciu karty: kariera zawodnika zapamiętuje „zakładkę” z prefiksem kz: (src/ui/stabilnosc/wznowienie.ts). */
const ZAKLADKA_KZ = "kz:zawodnik";

type Zakladka = ZakMenedzera;
type Ekran = "szybki" | "wyzwania" | "menu" | "nowa" | "gra" | "wczytaj" | "nowyZawodnik" | "zawodnik" | "wczytajZawodnik";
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
  useEffect(() => { // soundtrack startuje po pierwszym dotknięciu (zasady autoodtwarzania przeglądarek) i gra w całej grze
    if (Platform.OS !== "web" || typeof window === "undefined") return;
    const go = () => startMuzyki(); window.addEventListener("pointerdown", go, { once: true });
    return () => window.removeEventListener("pointerdown", go);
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
  const [stanKZ, setStanKZ] = useState<StanGry | null>(null);
  const [czekaKZ, setCzekaKZ] = useState(wznowKZ);
  const [, setWersjaKZ] = useState(0);
  const [zakladka, setZakladka] = useState<Zakladka>(() => (wznow && ZAKLADKI.some(([id]) => id === wznow.zakladka) ? (wznow.zakladka as Zakladka) : "pulpit"));
  const [ekran, setEkran] = useState<Ekran>("menu");
  // kierunek przejścia zakładek (belka i treść jadą zgodnie z kolejnością na dolnym pasku)
  const kierZakladki = useRef<1 | -1>(1);
  const naZakladke = (z: Zakladka) => { kierZakladki.current = ZAKLADKI.findIndex(([id]) => id === z) >= ZAKLADKI.findIndex(([id]) => id === zakladka) ? 1 : -1; setZakladka(z); };
  const [czekaNaZapis, setCzekaNaZapis] = useState(!!wznow);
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
        if (Platform.OS === "web") window.alert("Nie udało się wczytać zapisu z pamięci telefonu. Zamknij grę całkiem i otwórz ponownie (zapis nie zniknął).");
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
  useEffect(() => podlaczPomiar(stan, odswiez)); // scripts/wydajnosc (aktywne tylko pod narzędziem pomiaru)

  // Krótki ekran wczytywania przy wejściu do gry (jak w grach na PC).
  // wejście do kariery za kurtyną w barwach klubu (ds/przejscia); kariera montuje się pod zasłoną z herbem
  const wejdzDoGry = (s: StanGry | null = stan, z: Zakladka = "pulpit") => przejdz(() => { setZakladka(z); setEkran("gra"); }, motywKariery(s));
  const wejdzDoKZ = (s: StanGry) => przejdz(() => { setStanKZ(s); setEkran("zawodnik"); }, motywKariery(s));
  // wczytany stan dowolnego trybu (import z pliku/schowka trafia tu z obu ekranów „Wczytaj”) → właściwa kariera
  const wczytanoStan = (s: StanGry) => { zapisz(s); if (czyKarieraZawodnika(s)) wejdzDoKZ(s); else { setStan(s); wejdzDoGry(s); } };
  const [ladujeKZ, setLadujeKZ] = useState(false);
  const kontynuujKZ = () => {
    if (stanKZ) { wejdzDoKZ(stanKZ); return; }
    setLadujeKZ(true);
    wczytajKarieraZawodnika().then((s) => { setLadujeKZ(false); if (s) wejdzDoKZ(s); else if (Platform.OS === "web") window.alert("Nie znaleziono zapisu kariery zawodnika."); }, () => { setLadujeKZ(false); if (Platform.OS === "web") window.alert("Nie udało się wczytać kariery zawodnika."); });
  };
  const nowyZawodnik = () => {
    if (metaMenuZawodnika() && Platform.OS === "web" && !window.confirm("Zacząć nową karierę zawodnika? Obecny autozapis zawodnika zostanie nadpisany (zapisy w slotach zostają).")) return;
    doEkranu("nowyZawodnik", "Nowy zawodnik");
  };
  // wznowienie kariery zawodnika po ubiciu karty (iOS): autozapis zawodnika → od razu jego ekran
  useEffect(() => {
    if (!czekaKZ) return;
    let k = false;
    wczytajKarieraZawodnika().then((s) => { if (k) return; setCzekaKZ(false); if (s) { setStanKZ(s); setEkran("zawodnik"); } else zapomnijKariere(); }, () => { if (!k) { setCzekaKZ(false); zapomnijKariere(); } });
    return () => { k = true; };
  }, []);
  const doEkranu = (e: Ekran, podpis: string, kier: 1 | -1 = 1) => przejdz(() => setEkran(e), motywGry(podpis, kier));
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

  const doMenu = async (nowa?: boolean) => {
    if (nowa) {
      const ok = Platform.OS === "web" ? window.confirm("Zacząć nową karierę? Obecny zapis zniknie.") : true;
      if (!ok) return;
      zapomnijKariere(); anulujAutozapis(); // świadome wyjście z kariery — następny start pokaże menu; stary stan nie wróci
      await usunZapis(); przejdz(() => { setStan(null); setEkran("nowa"); }, motywGry("Nowa kariera"));
    } else { zapomnijKariere(); przejdz(() => setEkran("menu"), motywKariery(stan, -1)); }
  };
  // 2.0.5: były zawodnik obejmuje klub jako trener — ta sama osoba i ten sam świat przechodzą do kariery menedżera
  // (engine/koniecKariery/przejscie.ts); stan od teraz zapisuje się jako kariera menedżera
  const zKZdoTrenera = (s: StanGry) => { anulujAutozapis(); setStanKZ(null); setStan(s); zapisz(s); wejdzDoGry(s); };
  const zKZdoMenu = () => { if (czekaZapis()) zapiszTeraz(); zapomnijKariere(); przejdz(() => setEkran("menu"), motywKariery(stanKZ, -1)); };

  // motyw w barwach klubu tylko w karierze: zmienne CSS na <html> ustawiane po wejściu do gry, zdejmowane w menu/wyborze klubu
  const klubKariery = ekran === "gra" && stan ? stan.kluby[stan.mojKlub] ?? null : ekran === "zawodnik" && stanKZ ? stanKZ.kluby[stanKZ.mojKlub] ?? null : null;
  const stanKlimatu = ekran === "zawodnik" ? stanKZ : stan;
  useEffect(() => { zastosujMotyw(klubKariery); });
  // płynność: w karierze kolejka portretów 3D czeka, dopóki użytkownik przewija listę (ds/pauzaPrzewijania)
  useEffect(() => (ekran === "gra" ? wlaczPauzePortretow() : undefined), [ekran]);
  // klimat ekranów kariery (ds/klimat): pora dnia + dzień meczowy + zima → jedna warstwa gradientu CSS (--dz-klimat), liczona
  // tylko przy zmianie dnia w grze albo godziny na zegarze (nie przy każdym renderze)
  const kluczKlimatu = klubKariery && stanKlimatu ? `${ekran}|${stanKlimatu.sezon}|${stanKlimatu.kolejka}|${stanKlimatu.dzien ?? 0}|${stanKlimatu.okres ? 1 : 0}|${new Date().getHours()}` : "";
  useEffect(() => { try { zastosujKlimat(kluczKlimatu && stanKlimatu ? klimat(stanKlimatu) : null); } catch { /* klimat to tylko ozdoba */ } }, [kluczKlimatu]);

  // podstawa „wstecz” (Esc, przycisk wstecz Androida, gest Safari): zakładka kariery → Klub → menu; ekrany spoza kariery → menu
  useEffect(() => {
    if (ekran === "menu") { ustawPodstaweWstecz(null, false); return; }
    ustawPodstaweWstecz(() => {
      if (ekran === "gra") { if (zakladka !== "pulpit") naZakladke("pulpit"); else doMenu(); return true; }
      if (ekran === "zawodnik") { zKZdoMenu(); return true; }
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
      {ekran === "menu" && <MenuGlowne stan={stan} meta={laduje ? metaMenu() : null} czeka={czekaNaZapis} naKontynuuj={() => (laduje ? setCzekaNaZapis(true) : wejdzDoGry())} naNowa={() => doEkranu("nowa", "Nowa kariera")} naWczytaj={() => doEkranu("wczytaj", "Wczytaj grę")} naSzybki={() => doEkranu("szybki", "Szybki mecz")} naWyzwania={() => doEkranu("wyzwania", "Wyzwania")}
        metaKZ={metaMenuZawodnika()} naKontynuujKZ={kontynuujKZ} naNowyZawodnik={nowyZawodnik} naWczytajKZ={() => doEkranu("wczytajZawodnik", "Wczytaj zawodnika")} />}
      {/* ekrany spoza kariery na szerokim ekranie: wyśrodkowany panel (formularze i listy nie rozciągają się na 1920 px) */}
      {ekran === "szybki" && <ObszarTresci maks={1100}><SzybkiMecz onWstecz={() => doEkranu("menu", "Menu", -1)} /></ObszarTresci>}
      {ekran === "wyzwania" && <ObszarTresci maks={1100}><Wyzwania ukonczone={stan?.osiagnieciaFlagi} onWstecz={() => doEkranu("menu", "Menu", -1)} onStart={(s) => { setStan(s); zapisz(s); wejdzDoGry(s); }} /></ObszarTresci>}
      {ekran === "wczytaj" && <ObszarTresci maks={1100}><WczytajGre onWczytaj={wczytanoStan} onWstecz={() => doEkranu("menu", "Menu", -1)} /></ObszarTresci>}
      {ekran === "wczytajZawodnik" && <ObszarTresci maks={1100}><WczytajGre tryb="zawodnik" onWczytaj={wczytanoStan} onWstecz={() => doEkranu("menu", "Menu", -1)} /></ObszarTresci>}
      {ekran === "nowyZawodnik" && <ObszarTresci maks={1100}><KreatorZawodnika onWstecz={() => doEkranu("menu", "Menu", -1)} onStart={(s) => { zapisz(s); wejdzDoKZ(s); }} /></ObszarTresci>}
      {ekran === "zawodnik" && stanKZ && <ObszarTresci maks={1100}><GranicaBledu nazwa="kariera zawodnika" naBlad={() => zapisz(stanKZ)}><KarieraZawodnika s={stanKZ} odswiez={odswiezKZ} onMenu={zKZdoMenu} onKarieraTrenera={zKZdoTrenera} /></GranicaBledu></ObszarTresci>}
      {ekran === "nowa" && (
        <ObszarTresci maks={1100}>
          {kreatorKlubuNowej ? null : <HeroStart onWstecz={stan ? () => doEkranu("menu", "Menu", -1) : undefined} />}
          <NowaGra daneGotowe={daneGotowe} onStart={(s) => { setStan(s); zapisz(s); wejdzDoGry(s); }} onKreatorKlubu={setKreatorKlubuNowej} />
        </ObszarTresci>
      )}
      {ekran === "gra" && stan && (
        <View style={{ flex: 1, flexDirection: u.boczneMenu ? "row" : "column" }}>
          {/* komputer / tablet poziomo: stały boczny pasek nawigacji zamiast dolnych zakładek */}
          {u.boczneMenu && <BocznyPasek pozycje={ZAKLADKI.map(([id, emoji, nazwa], i) => ({ id, nazwa, emoji, ikona: IKONY_MENU[KLUCZ_IKONY[id]], skrot: String(i + 1) }))} aktywna={zakladka} na={naZakladke}
            akcent={motywKlubu() ? M.akcent : K.akcent} gora={<GoraPaska />} dol={<DolPaska onMenu={() => doMenu()} onNowa={() => doMenu(true)} />} />}
          <View style={{ flex: 1, minWidth: 0 }}>
          <GranicaBledu nazwa="nagłówek" zapas={<View style={{ height: 8 }} />}><NaglowekKlubu s={stan} zakladka={zakladka} u={u} onMenu={() => doMenu()} onNowa={() => doMenu(true)} /></GranicaBledu>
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

// scena 3D paska nagłówka (szatnia, tablica tabeli, sala negocjacji…) — osobny kawałek JS, dochodzi po pokazaniu kariery
const ScenaNaglowka = leniwy<{ s: StanGry; zakladka: string }>(() => import("./src/ui/tlo3d/ScenaNaglowka").then((m) => m.ScenaNaglowka), { opoznij: 900 });

// boczny pasek (komputer): znak gry u góry, Menu i Nowa kariera na dole
function GoraPaska() {
  return (
    <View style={{ alignItems: "center", paddingHorizontal: 16, paddingTop: 6, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.08)" }}>
      <Image source={{ uri: LOGO_NAPIS }} resizeMode="contain" style={{ width: 168, height: 168 * (LOGO_NAPIS_WH?.[1] ?? 1) / (LOGO_NAPIS_WH?.[0] ?? 4) }} />
      <PodtytulGry rozmiar={10} />
    </View>
  );
}
function DolPaska({ onMenu, onNowa }: { onMenu: () => void; onNowa: () => void }) {
  const P = ({ t, ik, on, opis }: { t: string; ik: string; on: () => void; opis: string }) => (
    <Pressable onPress={on} accessibilityRole="button" accessibilityLabel={opis} style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 10, minHeight: 44, paddingHorizontal: 12, borderRadius: 10, backgroundColor: pressed ? "rgba(255,255,255,0.06)" : "transparent" })}>
      <Text style={{ color: K.akcent, fontSize: 18, width: 24, textAlign: "center", fontWeight: "900" }}>{ik}</Text>
      <Text style={{ color: "#c9d6e6", fontSize: 14, fontWeight: "700", fontFamily: CZCIONKA }}>{t}</Text>
    </Pressable>
  );
  return (
    <View style={{ paddingHorizontal: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.08)", gap: 2 }}>
      <P t="Menu główne" ik="‹" on={onMenu} opis="Menu główne" />
      <P t="Nowa kariera" ik="+" on={onNowa} opis="Nowa kariera" />
      <Text style={{ color: "rgba(255,255,255,0.35)", fontSize: 11, fontFamily: CZCIONKA, paddingHorizontal: 12, marginTop: 6 }}>Esc — wstecz · 1–6 — zakładki</Text>
    </View>
  );
}

function NaglowekKlubu({ s, zakladka, u, onMenu, onNowa }: { s: StanGry; zakladka: string; u: Uklad; onMenu: () => void; onNowa: () => void }) {
  const klub = s.kluby[s.mojKlub];
  const liga = mojaLiga(s);
  const ile = ileKolejek(s);
  const kol = Math.min(ile, (s.kolejka ?? 0) + 1);
  const mot = koloryMotywu(s.kluby[s.mojKlub]?.nazwa ?? "");
  const akc = motywKlubu() ? M.akcent : K.akcent;
  // smaczki: przydomek (z danych albo tożsamości klubu), rok założenia pod herbem, odznaka ligi przy herbie
  const baza = nazwaPierwszejDruzyny(klub.nazwa) ?? klub.nazwa;
  const pd = klub.tozsamosc?.przydomek || przydomek(baza);
  const rok = klub.zalozony ?? rokZalozenia(baza);
  // wielkość nagłówka wg układu (ds/responsywnosc): telefon 1, tablet 1,3, komputer 1,5 (do tego skala całego interfejsu)
  const f = u.typ === "desktop" ? 1.5 : u.typ === "tablet" ? 1.3 : 1;
  const fs = (v: number) => Math.round(v * f * 10) / 10;
  const dl = klub.nazwa.length;
  return (
    <View style={[{ paddingHorizontal: 12 * Math.min(f, 1.5), paddingTop: Platform.OS === "android" ? 32 : 9 * f, paddingBottom: 9 * f, backgroundColor: K.tlo, borderBottomWidth: 1, borderBottomColor: K.zlotoLinia, overflow: "hidden", ...cien, ...web({ backgroundImage: `linear-gradient(100deg, ${mot.tlo}66 0%, rgba(8,13,22,0.96) 38%, rgba(6,10,17,0.98) 100%)`, boxShadow: CIENIE.naglowek }) }]}>
      {/* scena 3D zakładki pod treścią paska + gradient czytelności (napisy zawsze na ciemnym tle po lewej) */}
      {Platform.OS === "web" && grafika3D() ? <>
        <ScenaNaglowka s={s} zakladka={zakladka} />
        <View pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, ...web({ backgroundImage: `linear-gradient(100deg, ${mot.tlo}55 0%, ${mot.tlo}00 34%), ${G.naglowek}` }) }} />
      </> : null}
      {/* P6: bez pasków w barwach klubu u góry (czytały się jak niebieski pasek) — złota linia u dołu z motywu */}
      <View style={st.wiersz}>
      {u.boczneMenu ? null : <Pressable onPress={onMenu} style={({ pressed }) => [{ flexDirection: "row", alignItems: "center", minHeight: 44, minWidth: 44, paddingVertical: 6, paddingHorizontal: 8, borderRadius: 12, backgroundColor: "rgba(0,0,0,0.22)", borderWidth: 1, borderColor: "rgba(255,255,255,0.22)", marginRight: 8, opacity: pressed ? 0.8 : 1 }]}>
        <Text style={{ color: akc, fontSize: 16, fontWeight: "900", marginRight: 2 }}>‹</Text>
        <Text style={{ color: "#fff", fontSize: fs(11), fontWeight: "800", fontFamily: CZCIONKA }}>Menu</Text>
      </Pressable>}
      <View style={{ alignItems: "center" }}>
        {/* P6: herb na ciemnym medalionie ze złotym otokiem — nie zlewa się ze sceną 3D ani z barwami klubu w tle */}
        <View style={{ width: Math.round(46 * f), height: Math.round(46 * f), borderRadius: Math.round(23 * f), alignItems: "center", justifyContent: "center", backgroundColor: K.medalion, borderWidth: Platform.OS === "web" ? 0 : 1.5, borderColor: K.zlotoLinia, ...web({ backgroundImage: G.medalion, boxShadow: CIENIE.medalion }) }}>
          <Herb klub={klub} rozmiar={Math.round(34 * f)} bezPoswiaty />
        </View>
        {rok ? <Text style={{ color: "rgba(255,255,255,0.7)", fontSize: fs(8.5), fontWeight: "800", letterSpacing: 0.6, marginTop: 2, fontFamily: CZCIONKA }}>EST. {rok}</Text> : null}
      </View>
      <View style={{ flex: 1, marginLeft: 12 * f }}>
        <Text numberOfLines={2} style={{ color: "#fff", fontWeight: "900", fontSize: fs(dl > 24 ? 13 : dl > 16 ? 15 : 17), lineHeight: fs(dl > 24 ? 16 : dl > 16 ? 18 : 21), letterSpacing: 0.2 * f, textTransform: "uppercase", fontFamily: CZCIONKA, ...web({ textShadow: "0 2px 8px rgba(0,0,0,0.7)" }) }}>{klub.nazwa}</Text>
        {pd ? <Text numberOfLines={1} style={{ color: akc, fontSize: fs(11), fontWeight: "800", fontStyle: "italic", marginTop: 1, fontFamily: CZCIONKA }}>„{pd}”</Text> : null}
      </View>
      {u.boczneMenu ? null : <Pressable onPress={onNowa} style={({ pressed }) => [{ marginLeft: 6, minHeight: 44, minWidth: 44, justifyContent: "center", backgroundColor: "rgba(0,0,0,0.22)", borderWidth: 1, borderColor: "rgba(255,255,255,0.22)", borderRadius: 14, paddingHorizontal: 12, paddingVertical: 6, opacity: pressed ? 0.8 : 1 }]}>
        <Text style={{ color: "#fff", fontSize: fs(11), fontWeight: "800", fontFamily: CZCIONKA }}>Nowa</Text>
      </Pressable>}
      </View>
      {/* drugi rząd: pełna nazwa ligi + kolejka/sezon i budżet — nic się nie ucina */}
      <View style={[st.wiersz, { marginTop: 7 * f, gap: 8 * f }]}>
        {/* emblemat ligi jako plakietka z generatora kontrastu (scripts/loga-lig/kontrast.py) — nigdy nie zlewa się z tłem, nie zasłania herbu */}
        {liga?.nazwa ? <LogoLigi nazwa={liga.nazwa} poziom={klub.poziom} rozmiar={Math.round(22 * f)} maxSzer={Math.round(44 * f)} znak plakietka /> : null}
        <View style={{ flex: 1 }}>
          <TekstJednaLinia rozmiar={fs(11.5)} min={fs(8.5)} style={{ color: "rgba(255,255,255,0.85)", fontWeight: "800", fontFamily: CZCIONKA }}>{liga?.nazwa ? nazwaLigi(liga.nazwa) : "Liga"}</TekstJednaLinia>
          <Text numberOfLines={1} style={{ color: "rgba(255,255,255,0.6)", fontSize: fs(10.5), fontWeight: "700", fontFamily: CZCIONKA }}>kolejka {kol}/{ile} · sezon {s.sezon}/{String((s.sezon + 1) % 100).padStart(2, "0")}</Text>
        </View>
        <View style={{ alignItems: "flex-end", paddingHorizontal: 10 * f, paddingVertical: 3 * f, borderRadius: 10 * f, backgroundColor: "rgba(255,206,71,0.10)", borderWidth: 1, borderColor: "rgba(255,206,71,0.35)" }}>
          <AnimLiczba wartosc={klub.kasa} format={zl} style={{ color: K.akcent, fontSize: fs(14), fontWeight: "900", fontFamily: CZCIONKA }} />
          <Text style={{ color: "rgba(255,255,255,0.6)", fontSize: fs(9), fontWeight: "700", letterSpacing: 1, textTransform: "uppercase", fontFamily: CZCIONKA }}>Budżet</Text>
        </View>
      </View>
    </View>
  );
}

