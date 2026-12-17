// Rozstanie z klubem z własnej inicjatywy (engine/karuzelaTrenerska/rozstanie): porozumienie stron (odprawa),
// rezygnacja (kara umowna), zapowiedź odejścia z końcem sezonu. Zwinięta karta na Pulpicie.
import { useState } from "react";
import { Alert, Platform, Pressable, Text, View } from "react-native";
import { TekstZIkona } from "../Ikona";
import { K, st } from "../styl";
import { zl } from "../format";
import { opcjeRozstania, rozstanieZKlubem, stanKaruzeli, type TypRozstania } from "../../engine/karuzelaTrenerska";
import type { StanGry } from "../../engine/types";

const potwierdz = (tytul: string, tekst: string, ok: () => void) => {
  if (Platform.OS === "web") { if (window.confirm(`${tytul}\n\n${tekst}`)) ok(); }
  else Alert.alert(tytul, tekst, [{ text: "Anuluj", style: "cancel" }, { text: "Tak", style: "destructive", onPress: ok }]);
};
const UMOWA = { zawodowy: "zawodowa", polprofesjonalny: "półzawodowa", amator: "amatorska" } as const;
const ZARZAD = { zatrzymuje: "chce Cię zatrzymać", obojetny: "nie będzie robił problemów", chetnie: "chętnie się rozstanie" } as const;

export function RozstanieKarta({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const [otw, setOtw] = useState(false);
  const o = opcjeRozstania(s);
  if (!o) return null;
  const zap = stanKaruzeli(s).zapowiedz;
  const zrob = (typ: TypRozstania, tytul: string, tekst: string) => potwierdz(tytul, tekst, () => { const b = rozstanieZKlubem(s, typ); if (b) (Platform.OS === "web" ? window.alert(b) : Alert.alert("", b)); setOtw(false); odswiez(); });
  return (
    <View style={[st.karta, { borderColor: K.linia, borderWidth: 1 }]}>
      <Pressable style={[st.wiersz, { justifyContent: "space-between" }]} onPress={() => setOtw(!otw)}>
        <Text style={st.naglowek}>🚪 Rozstanie z klubem</Text>
        <Text style={[st.maly, { fontWeight: "800" }]}>{otw ? "▲" : "▼"}</Text>
      </Pressable>
      {zap?.sezon === s.sezon ? <Text style={[st.maly, { color: K.czerwony }]}>Zapowiedziałeś odejście z końcem sezonu {s.sezon}/{String((s.sezon + 1) % 100).padStart(2, "0")}.</Text> : null}
      {otw && (
        <View style={{ marginTop: 6 }}>
          <Text style={st.maly}>Umowa {UMOWA[o.typUmowy]}, zostało ok. {o.pozostaloSezonow.toLocaleString("pl")} sezonu ({zl(o.wartoscPozostala)}). Zarząd {ZARZAD[o.postawaZarzadu]}. {o.miejsce ? `${o.miejsce}. miejsce na ${o.druzyn} — ` : ""}{o.reakcjaKibicow}.</Text>
          <Pressable style={[st.przyciskMaly, { marginTop: 8, borderColor: K.niebieski }]} onPress={() => zrob("porozumienie", "Porozumienie stron?", o.odprawa ? `Odprawa dla Ciebie: ${zl(o.odprawa)}. Umowa zostanie rozwiązana od razu.` : "Zarząd zgadza się tylko bez odprawy. Umowa zostanie rozwiązana od razu.")}>
            <TekstZIkona tekst={`🤝 Porozumienie stron${o.odprawa ? ` · odprawa ${zl(o.odprawa)}` : " · bez odprawy"}`} styl={[st.przyciskMalyTekst, { color: K.niebieski }]} kolorIkony={K.niebieski} />
          </Pressable>
          <Pressable style={[st.przyciskMaly, { marginTop: 6, borderColor: K.czerwony }]} onPress={() => zrob("rezygnacja", "Rezygnacja z pracy?", o.karaRezygnacji ? `Jednostronne rozwiązanie umowy — kara umowna ${zl(o.karaRezygnacji)} z Twoich oszczędności, renoma w dół.` : "Umowa amatorska — bez kosztów, ale środowisko zapamięta odejście w trakcie sezonu.")}>
            <TekstZIkona tekst={`🚪 Rezygnacja${o.karaRezygnacji ? ` · kara ${zl(o.karaRezygnacji)}` : ""}`} styl={[st.przyciskMalyTekst, { color: K.czerwony }]} kolorIkony={K.czerwony} />
          </Pressable>
          {o.mozliwaZapowiedz && (
            <Pressable style={[st.przyciskMaly, { marginTop: 6 }]} onPress={() => zrob("zapowiedz", "Zapowiedzieć odejście?", "Dokończysz sezon, ale umowa nie zostanie przedłużona. Zarząd i szatnia przyjmą to chłodno.")}>
              <TekstZIkona tekst="📣 Odejdę z końcem sezonu" styl={st.przyciskMalyTekst} kolorIkony={K.tekst} />
            </Pressable>
          )}
          <Text style={[st.maly, { marginTop: 6, fontSize: 10.5 }]}>Po rozstaniu zaczyna się okres bez pracy: kursy, staże, studio TV i czekanie na oferty.</Text>
        </View>
      )}
    </View>
  );
}
