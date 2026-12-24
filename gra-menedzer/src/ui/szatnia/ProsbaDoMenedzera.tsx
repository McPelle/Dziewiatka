// Szatnia (łatka 2.0.1) — prośba zawodnika do gracza-menedżera (profil zawodnika). Ten sam model co w karierze zawodnika:
// ocenProsbe = rada asystenta (u zawodnika: decyzja trenera AI), zastosujDecyzjeProsby = skutki decyzji gracza.
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { StanGry } from "../../engine/types";
import { ocenProsbe, prosbaZawodnika, zastosujDecyzjeProsby, slowaProsby, type WynikProsby } from "../../engine/szatnia";
import { RozmowaWidok } from "./RozmowaWidok";
import { Rozmowa3DScena } from "./Rozmowa3DScena"; // 1.15: rozmowa w 3D (żywe postacie) — ta sama scena co w karierze zawodnika
import { Sekcja } from "../komponenty";
import { K, st } from "../styl";

export function ProsbaDoMenedzera({ s, zid, odswiez }: { s: StanGry; zid: string; odswiez: () => void }) {
  const [wynik, setWynik] = useState<WynikProsby | null>(null);
  const p = prosbaZawodnika(s, zid);
  if (!p && !wynik) return null;
  const z = s.zawodnicy[zid];
  const oc = p ? ocenProsbe(s, zid, p, "spokojnie") : null;
  const kto = { zawodnik: `${z.imie} ${z.nazwisko}`, trener: s.trener || "Trener" };
  const glosy = { zawodnik: { dna: z.dna, wiek: z.wiek } }; // pkt 46: ten sam głos co w scenie 3D
  const decyduj = (zgoda: boolean) => {
    if (!p || !oc) return;
    // słowa trenera (gracza) układa wspólny generator rozmów — ten sam co u trenera AI w karierze zawodnika
    setWynik(zastosujDecyzjeProsby(s, zid, p, "spokojnie", zgoda ? (p.temat === "minuty" ? "obietnica" : "zgoda") : "odmowa"));
    odswiez();
  };
  return (
    <Sekcja tytul="Prośba zawodnika" ikona="💬" styl={{ marginHorizontal: 0, marginTop: 14 }}>
      {wynik ? (<>
        <Text style={[st.tekst, { fontWeight: "800", color: wynik.decyzja === "odmowa" ? "#ff6470" : "#3fd47f" }]}>{wynik.decyzja === "odmowa" ? "Odmówiłeś" : "Zgodziłeś się"}</Text>
        <Rozmowa3DScena s={s} zid={zid} linie={wynik.rozmowa ?? []} decyzja={wynik.decyzja} trenerNazwa={s.trener} />
        <RozmowaWidok linie={wynik.rozmowa ?? []} kto={kto} glosy={glosy} />
        {wynik.skutki.map((x, i) => <Text key={i} style={[st.maly, { color: K.tekst, marginTop: 3 }]}>• {x}</Text>)}
      </>) : p && oc ? (<>
        <RozmowaWidok linie={slowaProsby(s, zid, p, "spokojnie")} kto={kto} glosy={glosy} />
        <Text style={[st.maly, { marginTop: 6, color: K.tekst }]}>Asystent radzi: {oc.zalecenie === "odmowa" ? "odmówić" : "zgodzić się"}.</Text>
        {oc.argumenty.map((a, i) => <Text key={i} style={[st.maly, { marginTop: 2 }]}>{a}</Text>)}
        <View style={{ flexDirection: "row", gap: 8, marginTop: 8 }}>
          <Pressable onPress={() => decyduj(true)} accessibilityRole="button" style={[st.przyciskMaly, { flex: 1, alignItems: "center" }]}><Text style={st.przyciskMalyTekst}>{p.temat === "minuty" ? "Obiecaj minuty" : "Zgoda"}</Text></Pressable>
          <Pressable onPress={() => decyduj(false)} accessibilityRole="button" style={[st.przyciskMaly, { flex: 1, alignItems: "center" }]}><Text style={st.przyciskMalyTekst}>Odmów</Text></Pressable>
        </View>
      </>) : null}
    </Sekcja>
  );
}
