import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { ZASADY_AMATORA, stanRynku } from "../engine/generatorRynku";
import type { StanGry } from "../engine/types";
import { K, st } from "./styl";
import { M } from "./motyw";
import { zl } from "./format";
import { HerbKlubuNazwa } from "./HerbKlubuNazwa";

const gwiazdki = (w = 2) => "★".repeat(Math.max(1, Math.min(5, w))) + "☆".repeat(5 - Math.max(1, Math.min(5, w)));

/** Giełda plotek i kronika rynku (generatorRynku): plotki z wiarygodnością źródła, potwierdzenia/dementi,
 *  wyjazdy za granicę i zasady zmiany klubu amatora. Zamiast zasypywać skrzynkę wiadomości. */
export function GieldaPlotek({ s }: { s: StanGry }) {
  const [otwarta, ustawOtwarta] = useState(false);
  const [zakl, ustawZakl] = useState<"plotki" | "zagranica" | "amatorzy">("plotki");
  const st0 = s.rynekGen ? stanRynku(s) : undefined;
  const plotki = [...(st0?.pl ?? [])].reverse();
  const moje = plotki.filter((p) => p.moj && !p.st).length;
  return (
    <View style={st.karta}>
      <Pressable onPress={() => ustawOtwarta(!otwarta)}>
        <Text style={st.naglowek}>🗞 Giełda plotek {plotki.length ? `(${plotki.length}${moje ? ` · o Twoich: ${moje}` : ""})` : ""} {otwarta ? "▲" : "▼"}</Text>
      </Pressable>
      {otwarta && (
        <View>
          <View style={[st.wiersz, { gap: 6, marginBottom: 6 }]}>
            {(["plotki", "zagranica", "amatorzy"] as const).map((x) => (
              <Pressable key={x} style={[st.przyciskMaly, zakl === x && { borderColor: M.akcent }]} onPress={() => ustawZakl(x)}>
                <Text style={st.przyciskMalyTekst}>{x === "plotki" ? "Plotki" : x === "zagranica" ? "Zagranica" : "Zasady amatora"}</Text>
              </Pressable>
            ))}
          </View>
          {zakl === "plotki" && (plotki.length ? plotki.slice(0, 25).map((p) => (
            <View key={p.id} style={{ paddingVertical: 4, borderBottomWidth: 1, borderBottomColor: K.linia }}>
              <Text style={[st.maly, { color: p.moj ? M.akcent : K.tekst }]}>{p.t}</Text>
              <Text style={[st.maly, { fontSize: 10.5, color: K.szary }]}>
                {p.zr} · {gwiazdki(p.w)} · {p.st === "potw" ? "✅ potwierdzone" : p.st === "dem" ? "❌ nic z tego / dementi" : "⏳ niepotwierdzone"}
              </Text>
            </View>
          )) : <Text style={st.maly}>Cisza na rynku — plotki pojawiają się głównie w oknach transferowych.</Text>)}
          {zakl === "zagranica" && ((st0?.zagr ?? []).length ? [...(st0?.zagr ?? [])].reverse().slice(0, 25).map((x, i) => (
            <View key={i} style={[st.wiersz, { paddingVertical: 2, gap: 4, flexWrap: "wrap" }]}>
              <Text style={st.maly}>{x.t === "wyjazd" ? "🌍" : x.t === "przyjazd" ? "🛬" : x.t === "emigracja" ? "✈️" : "🏠"} {x.s}/{String((x.s + 1) % 100).padStart(2, "0")} · {x.n}:</Text>
              <HerbKlubuNazwa s={s} nazwa={x.od} rozmiar={13} /><Text style={st.maly}>{x.od} →</Text>
              <HerbKlubuNazwa s={s} nazwa={x.do} rozmiar={13} brak={x.t === "emigracja" ? "praca" : "bezKlubu"} /><Text style={st.maly}>{x.do}{x.kw > 0 ? ` (${zl(x.kw)})` : ""}</Text>
            </View>
          )) : <Text style={st.maly}>Brak ruchów zagranicznych w tym sezonie.</Text>)}
          {zakl === "amatorzy" && ZASADY_AMATORA.map((t, i) => <Text key={i} style={[st.maly, { paddingVertical: 2 }]}>• {t}</Text>)}
        </View>
      )}
    </View>
  );
}
