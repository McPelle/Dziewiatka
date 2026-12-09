// Gra wieloosobowa na jednym urządzeniu (hot-seat) — ekran w „Więcej": zaproszenie menedżerów, kolejka, odejście.
import { useMemo, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { ChipyTrudnosci } from "./trudnosc/WyborTrudnosci";
import type { PoziomTrudnosci } from "../engine/trudnosc/poziomy";
import type { StanGry } from "../engine/types";
import { MAKS_MENEDZEROW, dodajMenedzera, klubyDoObjecia, kolejkaTury, usunMenedzera } from "../engine/hotseat";
import { CZCIONKA, K, st } from "./styl";
import { M } from "./motyw";
import { Herb } from "./Herb";

export function GraWieloosobowa({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const [imie, setImie] = useState("");
  const [szukaj, setSzukaj] = useState("");
  const [poziom, setPoziom] = useState<number>(() => s.kluby[s.mojKlub]?.poziom ?? 1);
  const [klubId, setKlubId] = useState<string | null>(null);
  const [trudnGoscia, setTrudnGoscia] = useState<PoziomTrudnosci>("sredni");
  const [info, setInfo] = useState<{ t: string; blad?: boolean } | null>(null);
  const h = s.hotseat;
  const kol = kolejkaTury(s);
  const ile = h?.gracze.length ?? 1;
  const wolne = useMemo(() => klubyDoObjecia(s), [s, ile]); // eslint-disable-line react-hooks/exhaustive-deps -- lista po dołączeniu/odejściu
  const poziomy = useMemo(() => [...new Set(wolne.map((k) => k.poziom))].sort((a, b) => a - b), [wolne]);
  const fraza = szukaj.trim().toLowerCase();
  const widoczne = wolne.filter((k) => fraza ? (k.nazwa.toLowerCase().includes(fraza) || k.miasto.toLowerCase().includes(fraza)) : k.poziom === poziom).slice(0, 40);
  const dodaj = () => {
    if (!klubId) { setInfo({ t: "Wybierz klub dla nowego menedżera.", blad: true }); return; }
    const blad = dodajMenedzera(s, imie, klubId, trudnGoscia); // każdy menedżer — własny poziom trudności (#1159)
    if (blad) { setInfo({ t: blad, blad: true }); return; }
    setInfo({ t: `Dołączył menedżer: ${imie.trim()}.` }); setImie(""); setKlubId(null); odswiez();
  };
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 40 }}>
      <View style={st.karta}>
        <Text style={[st.tekst, { fontWeight: "900" }]}>Kilka osób, jedno urządzenie</Text>
        <Text style={[st.maly, { marginTop: 6 }]}>
          Każdy menedżer prowadzi własny klub w tym samym świecie: ma swoją skrzynkę, zarząd, kibiców, kontrakt, sponsorów i taktykę.
          Gracie na zmianę — dzień kalendarza rusza dopiero, gdy wszyscy zakończą turę. Gdy czekasz, asystent prowadzi Twój zespół
          Twoją formacją, nastawieniem i jedenastką, a po powrocie dostajesz raport: wyniki, tabela, urazy, kartki, zmiany w kadrze i kasa.
        </Text>
        <Text style={[st.maly, { marginTop: 6 }]}>
          Mecze oglądać na żywo może gospodarz kalendarza; mecze pozostałych rozgrywa symulacja ich ustawieniem. Do {MAKS_MENEDZEROW} menedżerów.
        </Text>
      </View>

      {kol.length >= 2 && (
        <View style={st.karta}>
          <Text style={[st.tekst, { fontWeight: "900", marginBottom: 6 }]}>Menedżerowie (tura {(h?.tura ?? 0) + 1})</Text>
          {kol.map((x, i) => (
            <View key={i} style={[st.wiersz, { paddingVertical: 6, borderTopWidth: i ? 1 : 0, borderColor: K.linia }]}>
              <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: x.kolor, marginRight: 10 }} />
              <View style={{ flex: 1 }}>
                <Text style={[st.tekst, { fontWeight: x.status === "aktywny" ? "900" : "600" }]}>{x.imie}</Text>
                <Text style={st.maly}>{x.klub}{x.gospodarz ? " · gospodarz kalendarza" : ""} · {x.status === "aktywny" ? "gra teraz" : x.status === "gotowy" ? "tura zakończona" : "czeka"}</Text>
              </View>
              {x.status !== "aktywny" && (
                <Pressable style={[st.przyciskMaly, { paddingHorizontal: 12, marginBottom: 0 }]} accessibilityRole="button"
                  onPress={() => { const b = usunMenedzera(s, i); setInfo(b ? { t: b, blad: true } : { t: `${x.imie} kończy grę.` }); odswiez(); }}>
                  <Text style={st.przyciskMalyTekst}>Kończy grę</Text>
                </Pressable>
              )}
            </View>
          ))}
          {(h?.dziennik?.length ?? 0) > 0 && (
            <View style={{ marginTop: 8 }}>
              {h!.dziennik!.slice(0, 6).map((d, i) => <Text key={i} style={[st.maly, { fontSize: 12 }]}>Tura {d.tura + 1}: {d.tekst}</Text>)}
            </View>
          )}
        </View>
      )}

      {ile < MAKS_MENEDZEROW && (
        <View style={st.karta}>
          <Text style={[st.tekst, { fontWeight: "900" }]}>Zaproś menedżera</Text>
          <TextInput style={[st.input, { marginTop: 8 }]} value={imie} onChangeText={setImie} placeholder="Imię i nazwisko" placeholderTextColor={K.szary} maxLength={40} />
          <Text style={[st.maly, { marginTop: 8 }]}>Poziom trudności menedżera</Text>
          <ChipyTrudnosci wybrany={trudnGoscia} onWybierz={setTrudnGoscia} />
          <TextInput style={[st.input, { marginTop: 8 }]} value={szukaj} onChangeText={setSzukaj} placeholder="Szukaj klubu lub miasta" placeholderTextColor={K.szary} />
          {!fraza && (
            <View style={[st.wiersz, { flexWrap: "wrap", marginTop: 8 }]}>
              {poziomy.map((p) => (
                <Pressable key={p} onPress={() => setPoziom(p)} style={[st.chip, { marginRight: 6, marginBottom: 6 }, p === poziom && st.chipAktywny]} accessibilityRole="button">
                  <Text style={p === poziom ? st.chipTekstAktywny : st.maly} numberOfLines={1}>{s.ligi[p - 1]?.nazwa ?? `Poziom ${p}`}</Text>
                </Pressable>
              ))}
            </View>
          )}
          <View style={{ marginTop: 6 }}>
            {widoczne.map((k) => (
              <Pressable key={k.id} onPress={() => setKlubId(k.id)} accessibilityRole="button"
                style={[st.wiersz, { paddingVertical: 6, paddingHorizontal: 6, borderRadius: 10, backgroundColor: klubId === k.id ? "rgba(255,206,71,0.14)" : "transparent" }]}>
                <Herb klub={k} rozmiar={26} />
                <View style={{ flex: 1, marginLeft: 8 }}>
                  <Text style={[st.tekst, { fontSize: 14, fontWeight: klubId === k.id ? "900" : "500" }]} numberOfLines={1}>{k.nazwa}</Text>
                  <Text style={[st.maly, { fontSize: 12 }]} numberOfLines={1}>{k.miasto} · {s.ligi[k.poziom - 1]?.nazwa ?? ""}</Text>
                </View>
                {klubId === k.id && <Text style={{ color: M.akcent, fontWeight: "900", fontFamily: CZCIONKA }}>✓</Text>}
              </Pressable>
            ))}
            {!widoczne.length && <Text style={st.maly}>Brak wolnych klubów dla tego wyboru.</Text>}
          </View>
          <Pressable style={[st.przycisk, { marginHorizontal: 0, marginTop: 12, marginBottom: 0 }]} onPress={dodaj} accessibilityRole="button">
            <Text style={st.przyciskTekst}>👥 Dołącz do kariery</Text>
          </Pressable>
        </View>
      )}
      {info && <Text style={[st.maly, { marginHorizontal: 16, color: info.blad ? K.czerwony : K.zielony }]}>{info.t}</Text>}
    </ScrollView>
  );
}
