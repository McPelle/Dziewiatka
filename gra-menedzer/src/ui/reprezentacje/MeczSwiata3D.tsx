// „Obejrzyj” — mecz świata reprezentacji na żywo w 3D (istniejący ekran MeczNaZywo → Mecz3D, bez zmian w nich).
// Adapter: osobny, świeży świat gry (jak „Szybki mecz”), w którym dwa kluby Ekstraklasy zostają zastąpione reprezentacjami:
// nazwa kraju, flaga jako herb, stadion meczu, prawdziwe kadry z danych reprezentacji zagranicznych (trwałe id i DNA zawodników,
// wzrost i waga z danych), siła wg rankingu FIFA świata gry i kategorii wiekowej, prawdziwe komplety strojów (rejestrowane
// w słowniku strojów klubów na czas meczu). Wynik nie wpływa na świat reprezentacji ani na karierę.
import { useEffect, useState } from "react";
import { ActivityIndicator, Modal, Pressable, Text, View } from "react-native";
import type { StanGry } from "../../engine/types";
import { nazwaKraju, type Edycja, type MeczS } from "../../engine/generatorSwiataReprezentacji";
import type { KatZ, StadionZ } from "../../engine/reprezentacjeZagraniczne";
import { przygotujMeczSwiata3D } from "./swiat3d";
import { odtworzPamiecKariery } from "../zapis";
import { MeczNaZywo, type MeczZewn } from "../MeczNaZywo";
import type { MeczLive } from "../../engine/meczNaZywo";
import { K, st } from "../styl";

export function MeczSwiata3D({ s, e, m, kat, dzis, stadion, zewn, onZamknij: zamknij }: { s: StanGry; e: Edycja; m: MeczS; kat: KatZ; dzis: string; stadion?: StadionZ; /** pogoda, światło, sędziowie z kraju neutralnego (MeczSwiata) */ zewn?: MeczZewn; onZamknij: () => void }) {
  const onZamknij = () => { odtworzPamiecKariery(s, true); zamknij(); }; // 2.3.0: świat meczu zajął pamięć kariery — oddaj ją przed powrotem
  const [gra, setGra] = useState<[StanGry, string, string] | string | null>(null);
  const [wynik, setWynik] = useState<MeczLive | null>(null);
  useEffect(() => { let ok = true; przygotujMeczSwiata3D(s, e, m, kat, dzis, stadion).then((x) => ok && setGra(x), () => ok && setGra("Nie udało się przygotować meczu.")); return () => { ok = false; odtworzPamiecKariery(s, true); }; }, []);
  // mecz grupowy — bez pucharu (remis możliwy); pucharowy — dogrywka i karne; dwumecz — remis w 1. meczu, bilans w rewanżu
  const pierwszy = m.dw ? e.mecze.find((x) => x.dw === m.dw && x !== m) : undefined;
  const bilans = m.dw && m.ko && pierwszy?.ga != null ? { d: pierwszy.a === m.a ? pierwszy.ga : pierwszy.gb!, g: pierwszy.a === m.a ? pierwszy.gb! : pierwszy.ga } : undefined;
  const puchar = m.dw ? { nazwa: `${e.nazwa} — ${m.f}`, dogrywka: true, neutralny: !!m.n, ...(bilans ? { bilans } : { remis: true }) }
    : m.ko ? { nazwa: `${e.nazwa} — ${m.f}`, dogrywka: true, neutralny: !!m.n } : undefined;
  if (gra && typeof gra !== "string" && !wynik)
    return <MeczNaZywo s={gra[0]} para={[gra[1], gra[2]]} puchar={puchar} zewn={zewn} onAnuluj={onZamknij} onKoniec={setWynik} />;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onZamknij}>
      <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.7)", justifyContent: "center", padding: 24 }}>
        <View style={[st.karta, { marginHorizontal: 0 }]}>
          {!gra ? <><ActivityIndicator /><Text style={[st.maly, { textAlign: "center", marginTop: 6 }]}>Przygotowanie transmisji: kadry, stroje, stadion…</Text></>
            : typeof gra === "string" ? <Text style={[st.tekst, { textAlign: "center" }]}>{gra}</Text>
            : wynik ? <>
              <Text style={[st.tytul, { textAlign: "center" }]}>Koniec transmisji</Text>
              <Text style={[st.tytul, { fontSize: 24, textAlign: "center", marginVertical: 8 }]}>{nazwaKraju(m.a)} {wynik.gd}:{wynik.gg} {nazwaKraju(m.b)}</Text>
              <Text style={[st.maly, { textAlign: "center", color: K.szary }]}>Mecz obejrzany poza światem gry — nie zmienia wyniku w rozgrywkach.</Text>
            </> : null}
          <Pressable style={st.przyciskDrugi} onPress={onZamknij}><Text style={st.przyciskDrugiTekst}>Zamknij</Text></Pressable>
        </View>
      </View>
    </Modal>
  );
}
