// Sieć skautów klubu (poza głównym skautem sztabu): zatrudnieni skauci z atrybutami, regionem, specjalizacją, pensją
// i umową + rynek kandydatów (silnik: engine/poprawkiGracza/siecSkautow.ts). Wstawiane w SkautPanel.
import { zlMies } from "../engine/przepisyKadrowe/pensje"; // punkt 43 (#19): pensje w zł/mies.
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { kosztSieciNaKolejke, limitSieci, przedluzSkauta, rynekSkautow, siecSkautow, zatrudnijSkauta, zwolnijSkauta } from "../engine/poprawkiGracza/siecSkautow";
import type { SkautSieci } from "../engine/poprawkiGracza/typy";
import type { StanGry } from "../engine/types";
import { narodowoscKraju } from "../data/narodowosci";
import { zl } from "./format";
import { K, st } from "./styl";
import { M } from "./motyw";
import { imieINazwisko } from "../engine/odmiana";

const info = (t: string) => { if (typeof window !== "undefined" && window.alert) window.alert(t); };
const pyt = (t: string) => typeof window === "undefined" || !window.confirm || window.confirm(t);

function Pasek({ t, v }: { t: string; v: number }) {
  const kol = v >= 15 ? K.zielony : v >= 10 ? M.akcent : K.szary;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 4, minWidth: 90 }}>
      <Text style={[st.maly, { fontSize: 10.5, width: 52 }]}>{t}</Text>
      <View style={{ width: 36, height: 5, borderRadius: 3, backgroundColor: K.linia }}><View style={{ width: `${(v / 20) * 100}%`, height: 5, borderRadius: 3, backgroundColor: kol }} /></View>
      <Text style={{ color: kol, fontSize: 11, fontWeight: "800" }}>{v}</Text>
    </View>
  );
}

function Wiersz({ s, sk, w, akcje }: { s: StanGry; sk: SkautSieci; w?: string; akcje: React.ReactNode }) {
  return (
    <View style={{ paddingVertical: 6, borderTopWidth: 1, borderTopColor: K.linia }}>
      <Text style={[st.tekst, { fontSize: 13.5, fontWeight: "700" }]}>{narodowoscKraju(sk.kraj ?? "Polska")?.flaga ?? "🇵🇱"} {sk.imie} {sk.nazwisko} <Text style={st.maly}>· {sk.wiek} l.</Text></Text>
      <Text style={[st.maly, { fontSize: 11.5 }]}>🧭 {sk.region} · {sk.specjalizacja}{sk.jezyki?.length ? ` · języki: ${sk.jezyki.join(", ")}` : ""} · {zlMies(s, sk.pensja)}{w ? ` · ${w}` : ""}</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 3 }}><Pasek t="Oko" v={sk.oko} /><Pasek t="Nos" v={sk.nos} /><Pasek t="Kontakty" v={sk.kontakty} /></View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 }}>{akcje}</View>
    </View>
  );
}

export function SiecSkautow({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const [rynek, setRynek] = useState(false);
  const siec = siecSkautow(s);
  const zajeci = new Set((s.misjeSkautow ?? []).map((m) => m.skautId).filter(Boolean));
  const btn = (t: string, kol: string, on: () => void) => <Pressable key={t} onPress={on} style={[st.przyciskMaly, { borderColor: kol, paddingVertical: 5, paddingHorizontal: 9 }]}><Text style={[st.przyciskMalyTekst, { color: kol, fontSize: 11.5 }]}>{t}</Text></Pressable>;
  return (
    <View style={[st.karta, { marginBottom: 8 }]}>
      <Text style={[st.tekst, { fontWeight: "800" }]}>🔭 Sieć skautów ({siec.length}/{limitSieci(s)})</Text>
      <Text style={[st.maly, { fontSize: 11.5 }]}>Każdy skaut sieci prowadzi jedną misję naraz, we własnym regionie widzi lepiej. Oko — trafność oceny umiejętności, nos — potencjału, kontakty — więcej nazwisk w raporcie. Koszt sieci: {zl(kosztSieciNaKolejke(s))}/kolejkę (w pensjach sztabu).</Text>
      {siec.map((sk) => (
        <Wiersz key={sk.id} s={s} sk={sk} w={`${zajeci.has(sk.id) ? "🚗 w terenie" : "✅ wolny"} · umowa do ${sk.kontraktDo}/${String((sk.kontraktDo + 1) % 100).padStart(2, "0")} · misje: ${sk.misje ?? 0}`} akcje={<>
          {sk.kontraktDo <= s.sezon + 1 && btn("Przedłuż o rok", K.zielony, () => { const b = przedluzSkauta(s, sk.id); if (b) info(b); odswiez(); })}
          {btn(`Zwolnij (odprawa ${zl(sk.pensja * 4)})`, K.czerwony, () => { if (pyt(`Zwolnić ${imieINazwisko(sk)}? Odprawa ${zl(sk.pensja * 4)}.`)) { const b = zwolnijSkauta(s, sk.id); if (b) info(b); odswiez(); } })}
        </>} />
      ))}
      {!siec.length && <Text style={[st.maly, { marginTop: 4 }]}>Na razie pracuje tylko główny skaut sztabu.</Text>}
      <Pressable onPress={() => setRynek(!rynek)} style={{ marginTop: 6 }}><Text style={{ color: M.akcent, fontWeight: "800", fontSize: 12.5 }}>{rynek ? "▾" : "▸"} Kandydaci na skautów</Text></Pressable>
      {rynek && rynekSkautow(s).map((sk) => (
        <Wiersz key={sk.id} s={s} sk={sk} w={`na start ${zl(sk.pensja * 2)}`} akcje={btn("Zatrudnij", K.zielony, () => { const b = zatrudnijSkauta(s, sk.id); if (b) info(b); odswiez(); })} />
      ))}
    </View>
  );
}
