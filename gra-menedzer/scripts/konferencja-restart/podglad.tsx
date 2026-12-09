// Podgląd do testu pamięci konferencji / rozmowy 3D (scripts/konferencja-restart/pamiec.mjs) — BEZ kariery.
// Scena montuje się i odmontowuje tyle razy, ile chce test (jak kolejne konferencje pomeczowe w karierze), z prawdziwym
// strażnikiem kontekstów WebGL (stabilnosc/strazWebgl) i czarną skrzynką (stabilnosc/czarnaSkrzynka).
// Sterowanie: window.__kr.pokaz("konferencja" | "rozmowa", poziom), .pytanie(t, kto), .odpowiedz(t, reakcja, unik), .ukryj()
import { useEffect, useState } from "react";
import { AppRegistry, View } from "react-native";
import { Konferencja3D } from "../../src/ui/three/Konferencja3D";
import { Rozmowa3D } from "../../src/ui/three/Rozmowa3D";
import { mow, ustawGlos } from "../../src/ui/three/glos";
import { zainstalujStrazWebgl } from "../../src/ui/stabilnosc/strazWebgl";
import { zainstalujCzarnaSkrzynke, oznaczEkran } from "../../src/ui/stabilnosc/czarnaSkrzynka";
import type { Klub, Zawodnik } from "../../src/engine/types";

zainstalujStrazWebgl();
zainstalujCzarnaSkrzynke();
const zaw = { id: "z-kr-7", imie: "Kamil", nazwisko: "Nowak", numer: 7, poz: "ŚP", wiek: 24, kraj: "Polska", morale: 60, klubId: "k-kr" } as unknown as Zawodnik;
const DZ = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ klucz: `dz:${i}`, imie: ["Marek", "Anna", "Tomasz", "Piotr", "Kasia", "Jan", "Ewa", "Adam"][i], nazwisko: "Redakcyjny", dna: 100003 + i * 7919, plec: (i === 1 || i === 4 || i === 6 ? "K" : "M") as "M" | "K" }));
type St = { scena: "" | "konferencja" | "rozmowa"; poziom: number; cykl: number; nrP: number; nrO: number; pyt: string; reakcja: number; unik: boolean; mowi: "trener" | "zawodnik" | null };

function Podglad() {
  const [st, setSt] = useState<St>({ scena: "", poziom: 1, cykl: 0, nrP: 0, nrO: 0, pyt: "dz:1", reakcja: 0, unik: false, mowi: null });
  useEffect(() => {
    ustawGlos(false);
    (window as unknown as { __kr: object }).__kr = {
      pokaz: (scena: "konferencja" | "rozmowa", poziom = 1) => { oznaczEkran(scena); setSt((s) => ({ ...s, scena, poziom, cykl: s.cykl + 1, nrP: 0, nrO: 0 })); },
      ukryj: () => { oznaczEkran(null); setSt((s) => ({ ...s, scena: "" })); },
      pytanie: (tekst: string, kto = "dz:1") => { setSt((s) => ({ ...s, nrP: s.nrP + 1, pyt: kto, mowi: "zawodnik" })); setTimeout(() => mow(tekst, "dziennikarz", { kto }), 50); },
      odpowiedz: (tekst: string, reakcja = 0, unik = false) => { mow(tekst, "trener", { kto: "trener" }); setSt((s) => ({ ...s, nrO: s.nrO + 1, reakcja, unik, mowi: "trener" })); },
    };
  }, []);
  const klub = { id: `k-kr-${st.poziom}`, nazwa: st.poziom <= 2 ? "Lech Poznań" : "Orzeł Kolbuszowa", poziom: st.poziom, kolory: ["#1a4fa0", "#ffffff"] } as unknown as Klub;
  return (
    <View style={{ flex: 1, padding: 8, backgroundColor: "#070c14" }}>
      {st.scena === "rozmowa" ? <Rozmowa3D key={st.cykl} klub={klub} z={zaw} emocja={st.reakcja / 10} mowi={st.mowi} trofea={3} trenerDna={4242} /> : null}
      {st.scena === "konferencja" ? <Konferencja3D key={st.cykl} klub={klub} sponsorzy={["Hurtownia Bałtyk", "Piekarnia Złoty Kłos"]} typ="po" nastroj={-1} nrPytania={st.nrP} nrOdpowiedzi={st.nrO} trenerDna={4242}
        poziom={st.poziom} dziennikarze={DZ.slice(0, st.poziom <= 3 ? 8 : st.poziom <= 5 ? 4 : 2)} pytajacy={st.pyt} reakcja={st.reakcja} unik={st.unik} /> : null}
    </View>
  );
}
AppRegistry.registerComponent("main", () => Podglad);
AppRegistry.runApplication("main", { rootTag: document.getElementById("root") });
