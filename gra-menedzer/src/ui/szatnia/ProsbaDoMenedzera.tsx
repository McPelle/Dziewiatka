// Szatnia (łatka 2.0.1) — prośba zawodnika do gracza-menedżera (profil zawodnika). Ten sam model co w karierze zawodnika:
// ocenProsbe = rada asystenta (u zawodnika: decyzja trenera AI), zastosujDecyzjeProsby = skutki decyzji gracza.
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { StanGry } from "../../engine/types";
import { ocenProsbe, prosbaZawodnika, zastosujDecyzjeProsby, nazwaProsby, type WynikProsby } from "../../engine/szatnia";
import { Sekcja } from "../komponenty";
import { K, st } from "../styl";

const ODP: Record<string, string> = { minuty: "Dostaniesz minuty w najbliższych meczach.", karne: "Od następnego meczu wykonujesz karne.", wolne: "Od następnego meczu bierzesz rzuty wolne.", rozne: "Od następnego meczu bijesz rożne." };

export function ProsbaDoMenedzera({ s, zid, odswiez }: { s: StanGry; zid: string; odswiez: () => void }) {
  const [wynik, setWynik] = useState<WynikProsby | null>(null);
  const p = prosbaZawodnika(s, zid);
  if (!p && !wynik) return null;
  const z = s.zawodnicy[zid];
  const oc = p ? ocenProsbe(s, zid, p, "spokojnie") : null;
  const decyduj = (zgoda: boolean) => {
    if (!p || !oc) return;
    const klucz = p.temat === "minuty" ? "minuty" : p.temat === "rola" ? p.rola : "";
    setWynik(zastosujDecyzjeProsby(s, zid, p, "spokojnie", zgoda ? (p.temat === "minuty" ? "obietnica" : "zgoda") : "odmowa", zgoda ? ODP[klucz] : "Nie teraz — moja decyzja jest inna."));
    odswiez();
  };
  return (
    <Sekcja tytul="Prośba zawodnika" ikona="💬" styl={{ marginHorizontal: 0, marginTop: 14 }}>
      {wynik ? (<>
        <Text style={[st.tekst, { fontWeight: "800", color: wynik.decyzja === "odmowa" ? "#ff6470" : "#3fd47f" }]}>{wynik.decyzja === "odmowa" ? "Odmówiłeś" : "Zgodziłeś się"}</Text>
        {wynik.skutki.map((x, i) => <Text key={i} style={[st.maly, { color: K.tekst, marginTop: 3 }]}>• {x}</Text>)}
      </>) : p && oc ? (<>
        <Text style={[st.tekst, { fontStyle: "italic" }]}>„Trenerze, {p.temat === "minuty" ? "chcę grać więcej — siedzenie na ławce mnie wykańcza" : `chciałbym przejąć: ${nazwaProsby(p).toLowerCase()}`}.” — {z.imie} {z.nazwisko}</Text>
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
