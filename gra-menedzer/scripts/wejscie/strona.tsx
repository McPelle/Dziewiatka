// Podgląd ekranów wejścia (EW1): prawdziwe elementy gry (ui/wejscie/Wejscie) na prawdziwym zapisie kariery, bez reszty aplikacji. Steruje podglad.mjs przez adres:
// #stan=kariera|brak|wczytywanie|zawodnik|obie — jaki zapis ma gracz.
import { createRoot } from "react-dom/client";
import { SafeAreaView } from "react-native";
import zapis from "../zdjecie-druzyny/podglad/stan.json";
import { zainstalujResponsywnosc } from "../../src/ui/ds/responsywnosc";
import { KurtynaPrzejsc } from "../../src/ui/ds/przejscia";
import { Wejscie } from "../../src/ui/wejscie/Wejscie";
import { st } from "../../src/ui/styl";
import { zaladujSilnik } from "../../src/ui/zapisMenu";

const W = window as any, stan = (zapis as any).stan, klub = stan.kluby[stan.mojKlub], q = new URLSearchParams(location.hash.slice(1)), tryb = q.get("stan") ?? "kariera";
zainstalujResponsywnosc(); W.klik = [] as string[]; const na = (n: string) => () => { W.klik.push(n); };
const meta = { nazwa: klub.nazwa, herb: klub.herb, liga: q.get("liga") ?? "Ekstraklasa", sezon: stan.sezon }, metaKZ = { nazwa: "Bartłomiej Wdowiarski-Konieczny (Jagiellonia Białystok)", liga: "Ekstraklasa", sezon: 3 };
const maStan = tryb === "kariera" || tryb === "obie", maKZ = tryb === "zawodnik" || tryb === "obie";
const rysuj = () => createRoot(document.getElementById("root")!).render(<><SafeAreaView style={st.ekran}><Wejscie stan={maStan ? stan : null} meta={tryb === "wczytywanie" ? meta : null} czeka={tryb === "wczytywanie"} naKontynuuj={na("kontynuuj")} naNowa={na("nowa")} naWczytaj={na("wczytaj")} naSzybki={na("szybki")} naWyzwania={na("wyzwania")}
  metaKZ={maKZ ? metaKZ : null} naKontynuujKZ={na("kontynuujKZ")} naNowyZawodnik={na("nowyZawodnik")} naWczytajKZ={na("wczytajKZ")} /></SafeAreaView><KurtynaPrzejsc /></>);
if (maStan) void zaladujSilnik().then(rysuj); else rysuj(); // stan gry jest zawsze po silniku, jak w App.tsx
