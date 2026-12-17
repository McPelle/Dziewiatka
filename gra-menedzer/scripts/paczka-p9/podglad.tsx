// Paczka P9 (runda 2) — PODGLĄD SCEN 3D poza meczem bez budowania gry (esbuild): szatnia (przed meczem / przerwa), ceremonie,
// gablota, feta, losowanie UEFA, ośrodek, baza treningowa, ćwiczenia, biuro, tło menu (stadion), mapa, murawa.
// Stan gry z silnika (scripts/paczka-p9/zrzuty2.mjs zapisuje stan.json obok podglądu). Adres: ?scena=<nazwa>
// Sterowanie z testu: window.__p9.mow(tekst, rola, kto) — prawdziwy mow() (sygnał mowy → usta postaci jak w grze).
import { useEffect, useState } from "react";
import { AppRegistry, Text, View } from "react-native";
import type { StanGry } from "../../src/engine/types";
import { kity } from "../../src/ui/strojeDane";
import { mow, ustawGlos } from "../../src/ui/three/glos";
import { Szatnia3D } from "../../src/ui/three/Szatnia3D";
import { CeremoniaMistrzostwa3D } from "../../src/ui/three/CeremoniaMistrzostwa3D";
import { CeremoniaPucharu3D } from "../../src/ui/CeremoniaPucharu3D";
import { Feta3D, Gablota3D } from "../../src/ui/three/Trofea3D";
import { LosowanieUefa3D } from "../../src/ui/three/LosowanieUefa3D";
import { Osrodek3D } from "../../src/ui/three/osrodek/Osrodek3D";
import { BazaTreningowa3D } from "../../src/ui/three/BazaTreningowa3D";
import { Cwiczenia3D } from "../../src/ui/three/Cwiczenia3D";
import { Biuro3D } from "../../src/ui/three/Biuro3D";
import { Stadion3DMenu } from "../../src/ui/three/Stadion3DMenu";
import { PodgladMurawy3D } from "../../src/ui/murawa/PodgladMurawy3D";

const q = new URLSearchParams(location.search), scena = q.get("scena") ?? "szatnia";

function Podglad() {
  const [s, setS] = useState<StanGry | null>(null);
  const [mowiId, setMowiId] = useState<string | null>(null);
  useEffect(() => {
    ustawGlos(false); // bez dźwięku — usta i tak w tempie tekstu (sygnał mowy)
    fetch("stan.json").then((r) => r.json()).then(setS);
    (window as unknown as { __p9: object }).__p9 = {
      mow: (tekst: string, rola: string, kto: string) => { if (rola === "zawodnik") setMowiId(kto); mow(tekst, rola as "trener", { kto }); },
    };
  }, []);
  if (!s) return <Text style={{ color: "#fff" }}>Wczytywanie stanu…</Text>;
  const klub = s.kluby[s.mojKlub], k = kity(klub), rywal = Object.values(s.kluby).find((x) => x.id !== klub.id && x.poziom === klub.poziom)!;
  const zaw = [...klub.zawodnicy].slice(0, 18);
  (window as unknown as { __p9z: string[] }).__p9z = zaw;
  const el = (() => {
    switch (scena) {
      case "szatnia": return <Szatnia3D s={s} klub={klub} zawodnicy={zaw} kit={k.pole[0]} kitBr={k.bramkarz[0]} nastroj={0.3} mowi={false} przed mowiId={mowiId} />;
      case "przerwa": return <Szatnia3D s={s} klub={klub} zawodnicy={zaw} kit={k.pole[0]} kitBr={k.bramkarz[0]} nastroj={-0.4} mowi={false} przerwa mowa={q.get("mowa") as "ochrzan" | null} />;
      case "mistrz": return <CeremoniaMistrzostwa3D s={s} klub={klub} liga={s.ligi[0].nazwa} />;
      case "puchar": return <View style={{ height: 620 }}><CeremoniaPucharu3D s={s} zwyciezca={klub.id} finalista={rywal.id} rodzaj="pp" onZamknij={() => undefined} /></View>;
      case "feta": return <Feta3D s={s} klub={klub} tytul="Mistrz Polski" />;
      case "gablota": return <Gablota3D historia={[{ sezon: 2024, wynik: "awans", liga: s.ligi[1].nazwa }, { sezon: 2025, wynik: "mistrz", liga: s.ligi[0].nazwa, puchar: "glowny" }] as never} />;
      case "losowanie": return <LosowanieUefa3D rozg="LM" miejsce="Monako" tytul="Losowanie fazy ligowej" koszyki={4} rok={2026}
        odslony={[{ koszyk: 1, tekst: "Klub A", nasz: false }, { koszyk: 2, tekst: klub.nazwa, nasz: true, pl: true }, { koszyk: 3, tekst: "Klub B" }, { koszyk: 4, tekst: "Klub C" }]} />;
      case "osrodek": return <Osrodek3D s={s} klub={klub} wysokosc={420} />;
      case "baza": return <BazaTreningowa3D s={s} klub={klub} wysokosc={420} />;
      case "cwiczenia": return <Cwiczenia3D s={s} klub={klub} grupy={[]} tempo={1} widzowie={0} wysokosc={420} />;
      case "biuro": return <View style={{ height: 600 }}><Biuro3D s={s} klub={klub} /></View>;
      case "menu": return <View style={{ height: 600 }}><Stadion3DMenu s={s} klub={klub} /></View>;
      case "murawa": return <PodgladMurawy3D poziom={80} wzor="pasy" pasy={12} wysokosc={28} logo={false} zuzycie={0.2} sztuczna={false} snieg={false} mokro={false} wymiary={[105, 68]} wysokoscWidoku={420} />;
    }
    return null;
  })();
  return <View style={{ flex: 1, padding: 8, backgroundColor: "#070c14" }}>{el}</View>;
}
AppRegistry.registerComponent("main", () => Podglad);
AppRegistry.runApplication("main", { rootTag: document.getElementById("root") });
