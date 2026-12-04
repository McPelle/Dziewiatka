// Sparing w trakcie sezonu: ocena terminu, wolne terminy, rozesłanie zaproszenia do wielu klubów (także zagranicznych)
// i wybór rywala spośród odpowiedzi (silnik: engine/poprawkiGracza/sparingi.ts). Wstawiane w KartaDnia.
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { ocenaTerminu, odpowiedziWidoczne, opisDaty, przyjmijOdpowiedz, rozeslijZaproszenia, wolneTerminy, zamknijZaproszenie, zaproszeniaOtwarte, ZASIEGI, dataZKlucza, type ZasiegZaproszenia } from "../engine/poprawkiGracza/sparingi";
import { kluczDnia } from "../engine/planDnia";
import type { StanGry } from "../engine/types";
import { K, st } from "./styl";
import { M } from "./motyw";
import { zl } from "./format";

export function ZaproszeniaSparingu({ s, data, dzis, uSiebie, graja, odswiez, komunikat }: {
  s: StanGry; data: Date; dzis: Date; uSiebie: boolean; graja: "rezerwowi" | "mieszany" | "pierwszy"; odswiez: () => void; komunikat: (t: string) => void;
}) {
  const [zasieg, setZasieg] = useState<ZasiegZaproszenia>("okolica");
  const [zagr, setZagr] = useState(false);
  const [pokazTerminy, setPokazTerminy] = useState(false);
  const ocena = ocenaTerminu(s, data, dzis);
  const otwarte = zaproszeniaOtwarte(s);
  const tegoDnia = otwarte.find((z) => z.data === kluczDnia(data));
  const chip = (akt: boolean, t: string, on: () => void, key?: string) => (
    <Pressable key={key ?? t} onPress={on} style={[st.chip, { marginBottom: 0, paddingVertical: 4, minHeight: 32 }, akt && st.chipAktywny]}><Text style={{ color: akt ? K.naZlocie : K.tekst, fontSize: 12 }}>{t}</Text></Pressable>
  );
  return (
    <View style={{ marginTop: 10, padding: 10, borderRadius: 12, borderWidth: 1, borderColor: K.linia, backgroundColor: "rgba(255,255,255,0.03)" }}>
      <Text style={[st.naglowek, { marginBottom: 6 }]}>Zaproszenie do wielu klubów</Text>
      {tegoDnia ? <Text style={[st.maly, { color: M.akcent }]}>📅 Sparing {opisDaty(data)} — {tegoDnia.uSiebie ? "u siebie" : "na wyjeździe"}, {tegoDnia.graja === "pierwszy" ? "pierwszy skład" : tegoDnia.graja === "mieszany" ? "skład mieszany" : "rezerwowi"}{tegoDnia.zagraniczni ? ", także kluby zagraniczne" : ""}.</Text> : (<>
      <Text style={[st.maly, { color: ocena.ok ? (ocena.dobry ? K.zielony : M.akcent) : K.czerwony }]}>{ocena.ok ? (ocena.dobry ? "✅ " : "⚠ ") : "⛔ "}{ocena.etykieta}</Text>
      {ocena.uwaga && <Text style={[st.maly, { fontSize: 12 }]}>{ocena.uwaga}</Text>}</>)}
      {ocena.ok && !tegoDnia && (<>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 5, marginTop: 6 }}>{ZASIEGI.map(([z, n]) => chip(zasieg === z, n, () => setZasieg(z), z))}</View>
        <Text style={[st.maly, { fontSize: 11.5, marginTop: 2 }]}>{ZASIEGI.find((x) => x[0] === zasieg)?.[2]}</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 5, marginTop: 6 }}>{chip(zagr, zagr ? "🌍 Także kluby zagraniczne ✓" : "🌍 Także kluby zagraniczne", () => setZagr(!zagr))}</View>
        {zagr && <Text style={[st.maly, { fontSize: 11.5 }]}>{ocena.przerwa ? "W przerwie odpowiedzą też kluby z dalszych krajów." : "W tygodniu między kolejkami — tylko sąsiedzi zza granicy."} Mecz międzynarodowy klub zgłasza do PZPN.</Text>}
        <Pressable style={[st.przycisk, { marginHorizontal: 0, marginTop: 8 }]} onPress={() => { const b = rozeslijZaproszenia(s, data, dzis, { uSiebie, graja, zasieg, zagraniczni: zagr }); komunikat(b ? `❌ ${b}` : "📨 Zaproszenie rozesłane — odpowiedzi przyjdą w ciągu kilku dni (wiadomości + ta karta)."); odswiez(); }}>
          <Text style={st.przyciskTekst}>📨 Roześlij zaproszenie ({uSiebie ? "u siebie" : "wyjazd"})</Text>
        </Pressable>
      </>)}
      {tegoDnia && (() => {
        const widoczne = odpowiedziWidoczne(s, tegoDnia);
        const czeka = tegoDnia.odpowiedzi.length - widoczne.length;
        return (<View style={{ marginTop: 6 }}>
          <Text style={[st.tekst, { fontSize: 13, fontWeight: "800" }]}>📨 Rozesłano do {tegoDnia.rozeslano ?? "?"} klubów · odpowiedzi: {widoczne.length}{czeka ? ` (czeka jeszcze ${czeka})` : ""}</Text>
          {widoczne.filter((o) => o.ok).map((o) => (
            <Pressable key={o.nazwa} onPress={() => { const b = przyjmijOdpowiedz(s, tegoDnia.id, o.nazwa, dzis); komunikat(b ? `❌ ${b}` : `✅ Umówiony sparing: ${o.nazwa}.`); odswiez(); }}
              style={[st.wiersz, { gap: 8, paddingVertical: 6, borderTopWidth: 1, borderTopColor: K.linia }]}>
              <View style={{ flex: 1 }}>
                <Text style={[st.tekst, { fontSize: 13 }]} numberOfLines={1}>✅ {o.nazwa}{o.kraj ? ` · ${o.kraj}` : o.p ? ` · ${o.p}. szczebel` : ""}</Text>
                <Text style={[st.maly, { fontSize: 11.5 }]} numberOfLines={2}>{o.powod}</Text>
              </View>
              <Text style={{ color: M.akcent, fontWeight: "800", fontSize: 12 }}>{o.oplata ? zl(o.oplata) + " · " : ""}Wybierz ›</Text>
            </Pressable>))}
          {widoczne.filter((o) => !o.ok).map((o) => <Text key={o.nazwa} style={[st.maly, { fontSize: 11.5, marginTop: 2 }]} numberOfLines={2}>❌ {o.nazwa}{o.kraj ? ` (${o.kraj})` : ""}: {o.powod}</Text>)}
          {!widoczne.length && <Text style={st.maly}>Kluby jeszcze nie odpowiedziały — przewiń kalendarz o dzień lub dwa.</Text>}
          {czeka === 0 && (tegoDnia.bezOdpowiedzi ?? 0) > 0 && <Text style={[st.maly, { fontSize: 11.5 }]}>Bez odpowiedzi: {tegoDnia.bezOdpowiedzi} klubów.</Text>}
          <Pressable style={[st.przyciskMaly, { marginTop: 6, alignSelf: "flex-start" }]} onPress={() => { zamknijZaproszenie(s, tegoDnia.id); komunikat("Zaproszenie zamknięte."); odswiez(); }}><Text style={st.przyciskMalyTekst}>Zamknij zaproszenie</Text></Pressable>
        </View>);
      })()}
      {otwarte.filter((z) => z !== tegoDnia).length > 0 && <Text style={[st.maly, { fontSize: 11.5, marginTop: 6 }]}>Inne otwarte zaproszenia: {otwarte.filter((z) => z !== tegoDnia).map((z) => `${opisDaty(dataZKlucza(z.data))} (${odpowiedziWidoczne(s, z).filter((o) => o.ok).length} zgód)`).join(", ")}</Text>}
      <Pressable onPress={() => setPokazTerminy(!pokazTerminy)} style={{ marginTop: 6 }}><Text style={{ color: M.akcent, fontSize: 12, fontWeight: "800" }}>{pokazTerminy ? "▾" : "▸"} Wolne terminy na sparing (6 tygodni)</Text></Pressable>
      {pokazTerminy && wolneTerminy(s, dzis).map((t) => <Text key={t.klucz} style={[st.maly, { fontSize: 11.5 }]}>• {opisDaty(t.data)} — {t.ocena.etykieta}</Text>)}
    </View>
  );
}
