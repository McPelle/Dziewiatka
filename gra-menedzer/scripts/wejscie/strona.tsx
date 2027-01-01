// Podgląd ekranów wejścia (EW1): prawdziwe elementy gry (ui/wejscie/Wejscie) na prawdziwym zapisie kariery, bez reszty aplikacji. Steruje podglad.mjs przez adres:
// #stan=kariera|brak|wczytywanie|zawodnik|obie — jaki zapis ma gracz (ladowanie — ekran wczytywania kariery); &nazwa=… — inna nazwa klubu na karcie (długie nazwy), &dymek=1 — dymek „Teraz gra” jak w grze, &trening=1 — kafel treningu.
import { createRoot } from "react-dom/client";
import { SafeAreaView } from "react-native";
import zapis from "../zdjecie-druzyny/podglad/stan.json";
import { zainstalujResponsywnosc } from "../../src/ui/ds/responsywnosc";
import { KurtynaPrzejsc } from "../../src/ui/ds/przejscia";
import { TerazGra } from "../../src/ui/Odtwarzacz";
import { startMuzyki } from "../../src/ui/muzyka";
import { Wejscie } from "../../src/ui/wejscie/Wejscie";
import { st } from "../../src/ui/styl";
import { EkranLadowania } from "../../src/ui/EkranLadowania";
import { zaladujSilnik } from "../../src/ui/zapisMenu";

const W = window as any, stan = (zapis as any).stan, klub = stan.kluby[stan.mojKlub], q = new URLSearchParams(location.hash.slice(1)), tryb = q.get("stan") ?? "kariera";
if (q.get("nazwa")) klub.nazwa = q.get("nazwa");
zainstalujResponsywnosc(); W.klik = [] as string[]; const na = (n: string) => () => { W.klik.push(n); };
const meta = { nazwa: klub.nazwa, herb: klub.herb, liga: q.get("liga") ?? "Ekstraklasa", sezon: stan.sezon }, metaKZ = { nazwa: "Bartłomiej Wdowiarski-Konieczny (Jagiellonia Białystok)", liga: "Ekstraklasa", sezon: 3 };
const maStan = tryb === "kariera" || tryb === "obie", maKZ = tryb === "zawodnik" || tryb === "obie";
const rysuj = () => createRoot(document.getElementById("root")!).render(<><SafeAreaView style={st.ekran}>{q.get("dymek") ? <TerazGra /> : null}<Wejscie stan={maStan ? stan : null} meta={tryb === "wczytywanie" ? meta : null} czeka={tryb === "wczytywanie"} naKontynuuj={na("kontynuuj")} naNowa={na("nowa")} naWczytaj={na("wczytaj")} naSzybki={na("szybki")} naWyzwania={na("wyzwania")}
  metaKZ={maKZ ? metaKZ : null} naKontynuujKZ={na("kontynuujKZ")} naNowyZawodnik={na("nowyZawodnik")} naWczytajKZ={na("wczytajKZ")} naTrening={q.get("trening") ? na("trening") : undefined} /></SafeAreaView><KurtynaPrzejsc /></>);
if (q.get("dymek")) window.addEventListener("pointerdown", () => setTimeout(startMuzyki, 1500), { once: true });
if (tryb === "ladowanie") createRoot(document.getElementById("root")!).render(<EkranLadowania tekst="Wczytywanie kariery…" />); else if (maStan) void zaladujSilnik().then(rysuj); else rysuj(); // stan gry jest zawsze po silniku, jak w App.tsx
