// Karta ofert pracy dla trenera: szczegóły (liga, miejsce w tabeli, pensja, długość umowy, kiedy, odstępne, termin)
// i decyzje: przyjmij / negocjuj / rozmowa z zarządem (kontroferta) / odrzuć.
import { TekstZIkona } from "./Ikona";
import { Alert, Platform, Pressable, Text, View } from "react-native";
import { Herb } from "./Herb";
import { K, st } from "./styl";
import { M } from "./motyw";
import { zl } from "./format";
import { nazwaLigi } from "../data/nazwyLigOficjalne";
import { tabelaLigi } from "../engine/swiat";
import { dopKlubu, narzKlubu, zKlubem, zKlubu } from "../engine/odmiana";
import { licencjaPozwala, negocjujOferte, odrzucOferte, przyjmijOferte, rozmowaZZarzadem } from "../engine/ofertyPracy";
import { wymaganaLicencja } from "../engine/licencje";
import type { StanGry } from "../engine/types";

const info = (t: string) => (Platform.OS === "web" ? window.alert(t) : Alert.alert("", t));
const potwierdz = (tytul: string, tekst: string, ok: () => void, przycisk = "Tak") => {
  if (Platform.OS === "web") { if (window.confirm(`${tytul}\n\n${tekst}`)) ok(); }
  else Alert.alert(tytul, tekst, [{ text: "Anuluj", style: "cancel" }, { text: przycisk, onPress: ok }]);
};

export function OfertyPracyKarta({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const oferty = s.ofertyTrenera ?? [];
  if (!oferty.length) return null;
  const moj = s.kluby[s.mojKlub];
  return (
    <View style={[st.karta, { borderColor: M.akcent, borderWidth: 1 }]}>
      <Text style={st.naglowek}>📨 Oferty pracy dla Ciebie</Text>
      <Text style={[st.maly, { marginBottom: 6 }]}>Decyzja należy do Ciebie: przyjmij, negocjuj warunki, porozmawiaj z zarządem {dopKlubu(moj.nazwa)} albo odrzuć. Oferta bez odpowiedzi wygasa.</Text>
      {oferty.map((o, i) => {
        const kl = s.kluby[o.klubId]; if (!kl) return null;
        const liga = s.ligi[kl.poziom - 1];
        const t = liga ? tabelaLigi(s, liga) : []; const m = t.findIndex((w) => w.klubId === kl.id) + 1;
        const licOk = o.obecny || licencjaPozwala(s, kl);
        const skok = moj.poziom - kl.poziom;
        return (
          <View key={o.klubId + i} style={{ paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: K.linia }}>
            <View style={st.wiersz}>
              <Herb klub={kl} rozmiar={34} />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={[st.tekst, { fontWeight: "800" }]} numberOfLines={1}>{kl.nazwa}{o.obecny ? " · obecny klub" : ""}</Text>
                <Text style={st.maly}>{nazwaLigi(liga?.nazwa)}{!o.obecny && skok > 0 ? ` · ${skok} ${skok === 1 ? "szczebel" : "szczeble"} wyżej` : !o.obecny && skok < 0 ? " · niższa liga, ambitny klub" : ""}{m ? ` · ${m}. miejsce` : ""}</Text>
              </View>
            </View>
            <Text style={[st.maly, { marginTop: 4 }]}>
              💰 {zl(o.pensja)}/sezon · 📄 {o.lata ?? 1} {(o.lata ?? 1) === 1 ? "sezon" : "sezony"} · {o.kiedy === "teraz" ? "⚡ od razu (w trakcie sezonu)" : "🗓 od nowego sezonu"}
              {o.odstepne ? ` · odstępne ${zl(o.odstepne)} (płaci ${kl.nazwa})` : ""}{o.wazneDo != null ? ` · ważna do ${o.wazneDo + 1}. kolejki` : ""}
            </Text>
            {!licOk && <Text style={[st.maly, { color: K.czerwony, marginTop: 2 }]}>⚠ Wymagana licencja UEFA {wymaganaLicencja(kl.poziom, liga?.nazwa, s.sciezka)} — PZPN nie zatwierdzi umowy.</Text>}
            <View style={[st.wiersz, { flexWrap: "wrap", gap: 6, marginTop: 8 }]}>
              <Pressable style={[st.przyciskMaly, { borderColor: K.zielony }]} onPress={() => potwierdz("Zmiana klubu", o.obecny ? `Podpisać nową umowę ${zKlubem(kl.nazwa)}?` : `Przyjąć ofertę ${dopKlubu(kl.nazwa)} i odejść ${zKlubu(moj.nazwa)}${o.kiedy === "teraz" ? " w trakcie sezonu" : " po sezonie"}?`, () => { const b = przyjmijOferte(s, i); info(b ?? (o.obecny ? "Nowa umowa podpisana." : `Jesteś trenerem ${dopKlubu(kl.nazwa)}.`)); odswiez(); }, "Przyjmij")}>
                <TekstZIkona tekst={`✅ Przyjmij`} styl={[st.przyciskMalyTekst, { color: K.zielony }]} kolorIkony={K.zielony} />
              </Pressable>
              {!o.obecny && (
                <Pressable style={[st.przyciskMaly, { borderColor: M.akcent, opacity: o.negocjowana ? 0.5 : 1 }]} onPress={() => { info(negocjujOferte(s, i)); odswiez(); }}>
                  <TekstZIkona tekst={`🤝 Negocjuj`} styl={[st.przyciskMalyTekst, { color: M.akcent }]} kolorIkony={M.akcent} />
                </Pressable>
              )}
              {!o.obecny && (
                <Pressable style={[st.przyciskMaly, { borderColor: K.niebieski, opacity: o.kontra ? 0.5 : 1 }]} onPress={() => { info(rozmowaZZarzadem(s, i)); odswiez(); }}>
                  <TekstZIkona tekst={`🏛 Rozmowa z zarządem`} styl={[st.przyciskMalyTekst, { color: K.niebieski }]} kolorIkony={K.niebieski} />
                </Pressable>
              )}
              <Pressable style={[st.przyciskMaly, { borderColor: K.czerwony }]} onPress={() => potwierdz("Odrzucić ofertę?", `${kl.nazwa} dostanie odmowę — klub zatrudni kogoś innego.`, () => { const b = odrzucOferte(s, i); if (b) info(b); odswiez(); }, "Odrzuć")}>
                <Text style={[st.przyciskMalyTekst, { color: K.czerwony }]}>✖ Odrzuć</Text>
              </Pressable>
            </View>
          </View>
        );
      })}
    </View>
  );
}
