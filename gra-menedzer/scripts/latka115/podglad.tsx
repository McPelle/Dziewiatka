// Łatka 1.15 — podgląd do zrzutów (bundlowany przez scripts/latka115/zrzuty.mjs, esbuild jak studio grafiki, prawdziwe zasoby).
// Bez parametru — cała gra (App: szybki mecz 3D z napisami na strojach). ?scena=sztab — karta sztabu (prawdziwy świat z nowaGra),
// ?scena=wywiad — wywiad po meczu 3D (zawodnik przy stole), ?scena=rozmowa — rozmowa z trenerem 3D (wspólna scena obu karier).
import { useEffect, useState } from "react";
import { AppRegistry, ScrollView, Text, View } from "react-native";
import App from "../../App";
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { stanPersonelu } from "../../src/engine/generatorSztabu";
import { KartaSztabu } from "../../src/ui/sztab/KartaSztabu";
import { Wywiad3D } from "../../src/ui/rozglos/Wywiad3D";
import { Rozmowa3DScena } from "../../src/ui/szatnia/Rozmowa3DScena";
import { ustawGlos } from "../../src/ui/three/glos";
import { K, st } from "../../src/ui/styl";
import type { StanGry } from "../../src/engine/types";

const q = new URLSearchParams(location.search);
const scena = q.get("scena");

function swiatTestowy(): StanGry {
  const s = nowaGra("Jan Testowy", SCIEZKI.find((x) => x.id === "krakow-i") ?? SCIEZKI[0]);
  rozpocznijKariere(s, s.ligi[+(q.get("liga") ?? 2)].kluby[0]);
  stanPersonelu(s);
  return s;
}

function Podglad() {
  const [s] = useState(swiatTestowy);
  const [odp, setOdp] = useState<string | undefined>();
  const k = s.kluby[s.mojKlub];
  const zaw = k.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean);
  const junior = zaw.find((z) => z.wiek <= 19) ?? zaw[0];
  const gracz = zaw.find((z) => z.poz !== "BR" && z.wiek >= 21) ?? zaw[0];
  useEffect(() => { ustawGlos(false); (window as unknown as { __l115: object }).__l115 = { odpowiedz: (t: string) => setOdp(t) }; }, []);
  return (
    <ScrollView style={{ flex: 1, backgroundColor: K.tlo }} contentContainerStyle={{ paddingVertical: 12 }}>
      <Text style={[st.naglowek, { marginHorizontal: 16, marginBottom: 6 }]}>{k.nazwa}</Text>
      {scena === "sztab" ? <KartaSztabu s={s} klubId={k.id} junior={junior.id} /> : null}
      {scena === "wywiad" ? (
        <View style={{ marginHorizontal: 12 }}>
          <Wywiad3D s={s} zid={gracz.id} wywiad={{ id: "w-l115", pytanie: "Dwa gole i asysta — to był Pana najlepszy mecz w tym sezonie?", reporter: "Marek Redakcyjny", redakcja: "Gazeta Krakowska", rez: "W" }} odpowiedz={odp} />
          <Text style={[st.tekst, { fontStyle: "italic", marginTop: 6 }]}>Marek Redakcyjny: „Dwa gole i asysta — to był Pana najlepszy mecz w tym sezonie?”</Text>
          {odp ? <Text style={[st.tekst, { marginTop: 6 }]}>{gracz.imie} {gracz.nazwisko}: „{odp}”</Text> : null}
        </View>
      ) : null}
      {scena === "rozmowa" ? (
        <View style={{ marginHorizontal: 12 }}>
          <Rozmowa3DScena s={s} zid={gracz.id} decyzja="obietnica" trenerNazwa={s.trener} linie={[
            { kto: "zawodnik", tekst: "Trenerze, trenuję na sto procent. Chciałbym dostać więcej minut w lidze." },
            { kto: "trener", tekst: "Widzę Twoją pracę. Jeszcze dwa tygodnie cierpliwości — w pucharze zagrasz od pierwszej minuty." },
          ]} />
          <Text style={[st.tekst, { marginTop: 6 }]}>Ty: „Trenerze, trenuję na sto procent. Chciałbym dostać więcej minut w lidze.”</Text>
          <Text style={[st.tekst, { marginTop: 4 }]}>{k.trenerImie} {k.trenerNazwisko}: „Widzę Twoją pracę. Jeszcze dwa tygodnie cierpliwości — w pucharze zagrasz od pierwszej minuty.”</Text>
        </View>
      ) : null}
    </ScrollView>
  );
}
AppRegistry.registerComponent("main", () => (scena ? Podglad : App));
AppRegistry.runApplication("main", { rootTag: document.getElementById("root") });
