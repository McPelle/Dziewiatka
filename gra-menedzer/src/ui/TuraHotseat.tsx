// Gra wieloosobowa (hot-seat): panel tury na pulpicie i zasłona „przekaż urządzenie".
// W trybie wieloosobowym zastępuje panel dnia (hak w PanelDnia), dopóki wszyscy menedżerowie nie zakończą tury.
// Zasłona przekazania zakrywa ekran, żeby kolejna osoba nie podejrzała skrzynki i składu poprzedniej.
import { Modal, Pressable, Text, View } from "react-native";
import type { StanGry } from "../engine/types";
import { gospodarzKalendarza, kolejkaTury, potwierdzPrzekazanie, zakonczTure } from "../engine/hotseat";
import { dzisiaj, fmtData } from "../engine/dzien";
import { dataOkresu } from "../engine/okres";
import { CZCIONKA, K, st } from "./styl";
import { M } from "./motyw";
import { Herb } from "./Herb";

const STATUS: Record<string, string> = { aktywny: "gra teraz", gotowy: "tura zakończona", czeka: "czeka" };

export function TuraHotseat({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const h = s.hotseat; if (!h) return null;
  const kol = kolejkaTury(s);
  const ja = kol[h.aktywny];
  const klub = s.kluby[s.mojKlub];
  const data = (() => { try { return s.okres ? fmtData(dataOkresu(s)) : `${dzisiaj(s).nazwa} · ${fmtData(dzisiaj(s).data)}`; } catch { return ""; } })();
  const nastepny = (() => { for (let j = 1; j < kol.length; j++) { const x = kol[(h.aktywny + j) % kol.length]; if (x.status === "czeka") return x.imie; } return kol[gospodarzKalendarza(s)]?.imie; })();
  const wszyscy = kol.every((x, i) => i === h.aktywny || x.status === "gotowy");
  const zakoncz = () => { zakonczTure(s); odswiez(); };
  return (
    <View style={[st.karta, { borderColor: ja?.kolor ?? M.akcent, borderWidth: 1 }]}>
      <Text style={{ color: ja?.kolor ?? M.akcent, fontWeight: "900", fontSize: 12, letterSpacing: 0.6, fontFamily: CZCIONKA }}>GRA WIELOOSOBOWA · TURA {h.tura + 1}{data ? ` · ${data.toUpperCase()}` : ""}</Text>
      <View style={[st.wiersz, { marginTop: 6 }]}>
        {klub && <Herb klub={klub} rozmiar={34} />}
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={[st.tekst, { fontSize: 17, fontWeight: "900" }]}>{s.trener}</Text>
          <Text style={st.maly}>{klub?.nazwa ?? "bez klubu"} — Twoja tura</Text>
        </View>
      </View>
      <View style={{ marginTop: 10 }}>
        {kol.map((x, i) => (
          <View key={i} style={[st.wiersz, { paddingVertical: 4 }]}>
            <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: x.kolor, marginRight: 8, opacity: x.status === "czeka" ? 0.5 : 1 }} />
            <Text style={[st.maly, { flex: 1, color: x.status === "aktywny" ? K.tekst : K.szary, fontWeight: x.status === "aktywny" ? "800" : "400" }]} numberOfLines={1}>
              {x.imie} · {x.klub}{x.gospodarz ? " · gospodarz kalendarza" : ""}
            </Text>
            <Text style={[st.maly, { color: x.status === "gotowy" ? K.zielony : x.status === "aktywny" ? M.akcent : K.szary }]}>{x.status === "gotowy" ? "✓ " : ""}{STATUS[x.status]}</Text>
          </View>
        ))}
      </View>
      <Text style={[st.maly, { marginTop: 8 }]}>
        Ustaw skład, taktykę, transfery i trening, przeczytaj skrzynkę. Gdy czekasz na innych, Twój asystent gra Twoim ustawieniem.
        Dzień rusza, gdy wszyscy zakończą turę — rozgrywa go gospodarz kalendarza (najdłuższy sezon ligowy).
      </Text>
      <Pressable style={[st.przycisk, { marginHorizontal: 0, marginTop: 12, marginBottom: 0 }]} onPress={zakoncz} accessibilityRole="button">
        <Text style={st.przyciskTekst}>✅ Zakończ turę{wszyscy ? " — wszyscy gotowi" : nastepny ? ` — przekaż: ${nastepny}` : ""}</Text>
      </Pressable>
      <ZaslonaPrzekazania s={s} odswiez={odswiez} />
    </View>
  );
}

/** Zasłona na cały ekran: kto teraz bierze urządzenie. Nic z poprzedniej tury nie prześwituje. */
export function ZaslonaPrzekazania({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const h = s.hotseat; if (!h?.przekazanie) return null;
  const klub = s.kluby[s.mojKlub];
  const kolor = h.gracze[h.aktywny]?.kolor ?? M.akcent;
  const rozgrywa = !!h.dzienGotowy;
  return (
    <Modal visible transparent={false} animationType="fade" onRequestClose={() => { potwierdzPrzekazanie(s); odswiez(); }}>
      <View style={[st.ekran, { alignItems: "center", justifyContent: "center", padding: 24 }]}>
        <Text style={{ color: kolor, fontWeight: "900", letterSpacing: 1, fontSize: 13, fontFamily: CZCIONKA }}>PRZEKAŻ URZĄDZENIE</Text>
        {klub && <View style={{ marginTop: 18 }}><Herb klub={klub} rozmiar={84} /></View>}
        <Text style={[st.tytul, { marginTop: 16, textAlign: "center" }]}>{s.trener}</Text>
        <Text style={[st.maly, { marginTop: 4, textAlign: "center" }]}>{klub?.nazwa ?? ""}</Text>
        <Text style={[st.tekst, { marginTop: 18, textAlign: "center", maxWidth: 420 }]}>
          {rozgrywa ? "Wszyscy menedżerowie zakończyli turę. Rozegraj dzień przyciskiem „Dalej\"." : "Twoja tura. Poprzedni menedżer już skończył — reszta czeka."}
        </Text>
        <Pressable style={[st.przycisk, { marginTop: 26, paddingHorizontal: 26, backgroundColor: kolor }]} onPress={() => { potwierdzPrzekazanie(s); odswiez(); }} accessibilityRole="button">
          <Text style={[st.przyciskTekst, { color: "#0b1420" }]}>To ja — zaczynam</Text>
        </Pressable>
      </View>
    </Modal>
  );
}
