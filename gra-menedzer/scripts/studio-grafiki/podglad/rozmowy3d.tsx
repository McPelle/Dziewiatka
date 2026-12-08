// Studio grafiki — PODGLĄD SCEN ROZMÓW 3D bez kariery: konferencja prasowa (scenografia wg szczebla) i rozmowa z zawodnikiem.
// Bundlowany przez scripts/studio-grafiki/rozmowy3d.mjs. Parametry adresu: ?scena=konferencja|rozmowa&poziom=1..9&klub=Nazwa
// Sterowanie z testu: window.__rozm.pytanie(tekst), .odpowiedz(tekst, reakcja, unik), .zawodnik(tekst, emocja), .trener(tekst)
// — wypowiedzi idą przez prawdziwy mow() (ui/three/glos), więc usta postaci są sterowane tym samym sygnałem co w grze.
import { useEffect, useState } from "react";
import { AppRegistry, View } from "react-native";
import { Konferencja3D } from "../../../src/ui/three/Konferencja3D";
import { Rozmowa3D } from "../../../src/ui/three/Rozmowa3D";
import { mow, ustawGlos } from "../../../src/ui/three/glos";
import type { Klub, Zawodnik } from "../../../src/engine/types";

const q = new URLSearchParams(location.search);
const poziom = +(q.get("poziom") ?? 1);
const klub = { id: "k-studio", nazwa: q.get("klub") ?? "Lech Poznań", poziom, kolory: ["#1a4fa0", "#ffffff"] } as unknown as Klub;
const zaw = { id: "z-studio-7", imie: "Kamil", nazwisko: "Nowak", numer: 7, poz: "ŚP", wiek: 24, kraj: "Polska", morale: 60, klubId: "k-studio" } as unknown as Zawodnik;
const DZ = [0, 1, 2, 3, 4, 5].map((i) => ({ klucz: `dz:${i}`, imie: ["Marek", "Anna", "Tomasz", "Piotr", "Kasia", "Jan"][i], nazwisko: "Redakcyjny", dna: 100003 + i * 7919, plec: (i === 1 || i === 4 ? "K" : "M") as "M" | "K" }));

function Podglad() {
  const [st, setSt] = useState({ nrP: 0, nrO: 0, pyt: "dz:1", reakcja: 0, unik: false, emocja: 0, mowi: null as "trener" | "zawodnik" | null });
  useEffect(() => {
    ustawGlos(false); // bez dźwięku w teście — usta i tak idą w tempie tekstu (sygnał mowy)
    (window as unknown as { __rozm: object }).__rozm = {
      pytanie: (tekst: string, kto = "dz:1") => { setSt((s) => ({ ...s, nrP: s.nrP + 1, pyt: kto })); setTimeout(() => mow(tekst, "dziennikarz", { kto }), 50); },
      odpowiedz: (tekst: string, reakcja = 0, unik = false) => { mow(tekst, "trener", { kto: "trener" }); setSt((s) => ({ ...s, nrO: s.nrO + 1, reakcja, unik })); },
      zawodnik: (tekst: string, emocja = 0) => { setSt((s) => ({ ...s, emocja, mowi: "zawodnik" })); mow(tekst, "zawodnik", { kto: "zawodnik" }); },
      trener: (tekst: string) => { setSt((s) => ({ ...s, mowi: "trener" })); mow(tekst, "trener", { kto: "trener" }); },
    };
  }, []);
  return (
    <View style={{ flex: 1, padding: 8, backgroundColor: "#070c14" }}>
      {q.get("scena") === "rozmowa"
        ? <Rozmowa3D klub={klub} z={zaw} emocja={st.emocja} mowi={st.mowi} trofea={3} trenerDna={4242} />
        : <Konferencja3D klub={klub} sponsorzy={["Hurtownia Bałtyk", "Piekarnia Złoty Kłos", "Auto-Serwis Mazur"]} typ="po" nastroj={0} nrPytania={st.nrP} nrOdpowiedzi={st.nrO} trenerDna={4242}
          poziom={poziom} dziennikarze={DZ.slice(0, poziom <= 3 ? 6 : poziom <= 5 ? 4 : 2)} pytajacy={st.pyt} reakcja={st.reakcja} unik={st.unik} />}
    </View>
  );
}
AppRegistry.registerComponent("main", () => Podglad);
AppRegistry.runApplication("main", { rootTag: document.getElementById("root") });
