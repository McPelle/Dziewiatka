// Mecze UEFA klubu gracza po zakończeniu sezonu ligowego (finały LM / LE / LK na przełomie maja i czerwca): karta na pulpicie
// „Koniec sezonu” z meczem na żywo (MeczNaZywo z zasadami UEFA) albo rozegraniem silnikiem gry — przed przejściem do nowego sezonu.
import { TekstZIkona } from "./Ikona";
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { StanGry } from "../engine/types";
import { meczeUefaPoSezonie, rozegrajUefaPoSezonie, ustawMeczUefaNaZywo, zaladujUefa } from "../engine/generatorPucharowEuropejskich/most";
import { MeczNaZywo } from "./MeczNaZywo";
import { K, st } from "./styl";
import { M } from "./motyw";

const dt = (t: string) => `${t.slice(8)}.${t.slice(5, 7)}.${t.slice(0, 4)}`;

export function FinalUefaPoSezonie({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const [gotowy, setGotowy] = useState(false);
  const [live, setLive] = useState(false);
  useEffect(() => { zaladujUefa().then(() => setGotowy(true), () => {}); }, []);
  if (!gotowy || !s.koniecSezonu) return null;
  const lista = meczeUefaPoSezonie(s); const mu = lista[0];
  if (!mu) return null;
  const nasz = s.kluby[s.mojKlub]?.nazwa;
  return (
    <View style={[st.karta, { borderColor: M.akcent, borderWidth: 1 }]}>
      <Text style={[st.maly, { color: M.akcent, fontWeight: "900" }]}>⭐ {mu.nazwa.toUpperCase()} · {mu.etap.toUpperCase()}</Text>
      <Text style={[st.tekst, { fontWeight: "800", marginTop: 2 }]}>{mu.uSiebie ? `${nasz} — ${mu.rywal}` : `${mu.rywal} — ${nasz}`}</Text>
      <Text style={st.maly}>{dt(mu.m.data)}, {mu.m.godz}{mu.m.obiekt ? ` · ${mu.m.obiekt}` : ""} · liga już zakończona — sezon trwa, dopóki gramy w Europie.</Text>
      {mu.puchar.dogrywka ? <Text style={[st.maly, { color: K.szary }]}>Przy remisie dogrywka 2×15 min i rzuty karne.</Text> : null}
      <View style={[st.wiersz, { gap: 8, marginTop: 8 }]}>
        {mu.para && (
          <Pressable style={[st.przycisk, { flex: 1, marginHorizontal: 0, marginTop: 0, marginBottom: 0, minHeight: 50, paddingVertical: 0, justifyContent: "center" }]} onPress={() => { ustawMeczUefaNaZywo(s, true, mu.para); setLive(true); }}>
            <TekstZIkona tekst={`📺 Na żywo`} styl={st.przyciskTekst} kolorIkony={K.naZlocie} />
          </Pressable>)}
        <Pressable style={[st.przyciskMaly, { flex: 1, minHeight: 50, marginBottom: 0, alignItems: "center", justifyContent: "center" }]} onPress={() => { rozegrajUefaPoSezonie(s, mu.m.data); odswiez(); }}>
          <Text style={st.przyciskMalyTekst}>⏩ Rozegraj</Text>
        </Pressable>
      </View>
      {lista.length > 1 && <Text style={[st.maly, { marginTop: 6, color: K.szary }]}>Kolejne mecze: {lista.slice(1).map((x) => `${dt(x.m.data)} ${x.rywal}`).join(", ")}</Text>}
      {live && mu.para && (
        <MeczNaZywo s={s} para={mu.para} puchar={mu.puchar}
          onAnuluj={() => { ustawMeczUefaNaZywo(s, false); setLive(false); }}
          onKoniec={(m) => { ustawMeczUefaNaZywo(s, false); s.meczLiveUefa = m; setLive(false); rozegrajUefaPoSezonie(s, mu.m.data); odswiez(); }} />
      )}
    </View>
  );
}
