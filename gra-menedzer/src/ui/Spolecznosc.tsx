import { useMemo, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import type { StanGry } from "../engine/types";
import { kanalKlubu, PLATFORMA, profileZawodnikow, profilKlubu, stanSpolecznosci, type Komentarz, type Post, type TypPostu } from "../engine/generatorSpolecznosci";
import { K, st } from "./styl";
import { M } from "./motyw";

// „Kibice w sieci” — wymyślona platforma społecznościowa: kanał klubu (wyniki, noty kibiców, memy, przecieki z szatni,
// transfery, kontuzje, lokalna grupa mieszkańców), profil klubu i profile zawodników. Treści z generatorSpolecznosci.
const FILTRY: { key: string; nazwa: string; typy?: TypPostu[] }[] = [
  { key: "wszystko", nazwa: "Wszystko" },
  { key: "mecze", nazwa: "⚽ Mecze", typy: ["wynik", "oceny", "zapowiedz", "sklad", "tabela", "rywal", "zawodnik"] },
  { key: "transfery", nazwa: "✍️ Transfery", typy: ["przyjscie", "odejscie"] },
  { key: "plotki", nazwa: "🤫 Plotki i prasa", typy: ["przeciek", "prasa", "kronika"] },
  { key: "memy", nazwa: "😂 Memy", typy: ["mem"] },
  { key: "lokalne", nazwa: "🏡 Lokalnie", typy: ["lokalne"] },
  { key: "profile", nazwa: "👤 Profile" },
];
const liczba = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(1).replace(".", ",")} mln` : n >= 1e4 ? `${Math.round(n / 1000)} tys.` : n.toLocaleString("pl"));

function KomentarzW({ k, wciecie }: { k: Komentarz; wciecie?: boolean }) {
  return (
    <View style={{ marginTop: 6, marginLeft: wciecie ? 18 : 0, paddingLeft: 8, borderLeftWidth: 2, borderLeftColor: wciecie ? K.linia : "rgba(90,169,255,0.35)" }}>
      <Text style={[st.maly, { fontWeight: "800", color: K.niebieski }]}>{k.autor.awatar} {k.autor.nick}<Text style={st.maly}>  · {k.autor.podpis}</Text></Text>
      <Text style={[st.tekst, { fontSize: 13.5 }]}>{k.tekst} <Text style={st.maly}>  ❤️ {k.polubienia}</Text></Text>
      {(k.odpowiedzi ?? []).map((o, i) => <KomentarzW key={i} k={o} wciecie />)}
    </View>
  );
}

function PostW({ p }: { p: Post }) {
  const [wiecej, setWiecej] = useState(false);
  const kom = wiecej ? p.komentarze : p.komentarze.slice(0, 3);
  return (
    <View style={[st.karta, { marginTop: 10 }]}>
      <Text style={[st.maly, { fontWeight: "900", color: p.autor.oficjalny ? M.akcent : K.niebieski }]}>
        {p.autor.awatar} {p.autor.nick}{p.autor.weryfikowany ? " ✔" : ""}<Text style={st.maly}>  · {p.autor.podpis}</Text>
      </Text>
      <Text style={st.maly}>{p.miejsce} · kolejka {p.kolejka + 1} · {p.kiedy}</Text>
      <Text style={[st.tekst, { marginTop: 6, fontSize: 14.5 }]}>{p.tekst}</Text>
      {p.udostepniono && <View style={{ marginTop: 6, padding: 8, borderRadius: 10, borderWidth: 1, borderColor: K.linia }}><Text style={[st.maly, { fontStyle: "italic" }]}>↪ {p.udostepniono}</Text></View>}
      {p.mem && (
        <View style={{ marginTop: 8, padding: 10, borderRadius: 12, backgroundColor: "rgba(0,0,0,0.35)", alignItems: "center" }}>
          <Text style={[st.tekst, { fontWeight: "900", textAlign: "center", textTransform: "uppercase" }]}>{p.mem.gora}</Text>
          <Text style={[st.maly, { marginVertical: 8, textAlign: "center" }]}>🖼 [{p.mem.scena}]</Text>
          <Text style={[st.tekst, { fontWeight: "900", textAlign: "center", textTransform: "uppercase" }]}>{p.mem.dol}</Text>
        </View>
      )}
      {p.noty && (
        <View style={{ marginTop: 6 }}>
          {p.noty.map((n) => (
            <Text key={n.id} style={[st.maly, { color: n.nota >= 7.5 ? K.zielony : n.nota < 5 ? K.czerwony : K.szary }]}>
              {n.nazwisko} — <Text style={{ fontWeight: "900" }}>{String(n.nota).replace(".", ",")}</Text> · {n.komentarz}
            </Text>
          ))}
        </View>
      )}
      {p.ankieta && (
        <View style={{ marginTop: 8 }}>
          <Text style={[st.maly, { fontWeight: "800" }]}>📊 {p.ankieta.pytanie} ({liczba(p.ankieta.glosy)} głosów)</Text>
          {p.ankieta.opcje.map((o, i) => (
            <View key={i} style={{ marginTop: 3, height: 20, borderRadius: 6, backgroundColor: "rgba(255,255,255,0.06)", overflow: "hidden", justifyContent: "center" }}>
              <View style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${Math.max(0, Math.min(100, o.proc))}%`, backgroundColor: "rgba(90,169,255,0.35)" }} />
              <Text style={[st.maly, { paddingHorizontal: 6 }]}>{o.tekst} — {o.proc}%</Text>
            </View>
          ))}
        </View>
      )}
      {p.hashtagi.length > 0 && <Text style={[st.maly, { marginTop: 6, color: K.niebieski }]}>{p.hashtagi.join(" ")}</Text>}
      <Text style={[st.maly, { marginTop: 4 }]}>❤️ {liczba(p.polubienia)}   ↻ {liczba(p.udostepnienia)}   💬 {p.komentarze.length}</Text>
      {kom.map((k, i) => <KomentarzW key={i} k={k} />)}
      {p.komentarze.length > 3 && (
        <Pressable onPress={() => setWiecej(!wiecej)}><Text style={[st.maly, { marginTop: 6, color: M.akcent, fontWeight: "800" }]}>{wiecej ? "Zwiń komentarze" : `Pokaż wszystkie komentarze (${p.komentarze.length})`}</Text></Pressable>
      )}
    </View>
  );
}

export function Spolecznosc({ s }: { s: StanGry }) {
  const [filtr, setFiltr] = useState("wszystko");
  const [ile, setIle] = useState(25);
  const kanal = useMemo(() => kanalKlubu(s, { kolejek: 5 }), [s, s.kolejka, s.sezon]);
  const profil = useMemo(() => profilKlubu(s), [s, s.kolejka, s.sezon]);
  const zawodnicy = useMemo(() => (filtr === "profile" ? profileZawodnikow(s) : []), [s, filtr]);
  const f = FILTRY.find((x) => x.key === filtr);
  const posty = f?.typy ? kanal.filter((p) => f.typy!.includes(p.typ)) : kanal;
  const hist = stanSpolecznosci(s).hist.slice(-12);
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 40 }}>
      <View style={[st.karta, { marginTop: 10 }]}>
        <Text style={[st.maly, { color: M.akcent, fontWeight: "900" }]}>📱 {PLATFORMA}</Text>
        <Text style={[st.tekst, { fontWeight: "900", fontSize: 17 }]}>{profil.nazwa} <Text style={st.maly}>{profil.handle}</Text></Text>
        <Text style={st.maly}>{profil.bio}</Text>
        <Text style={[st.maly, { marginTop: 4 }]}>👥 {liczba(profil.obserwujacy)} obserwujących · {profil.hashtag}{profil.grupaLokalna ? ` · 🏡 ${profil.grupaLokalna}` : ""}</Text>
        <Text style={[st.maly, { marginTop: 4, fontWeight: "800", color: profil.nastroj >= 60 ? K.zielony : profil.nastroj < 40 ? K.czerwony : K.szary }]}>Nastroje w sieci: {profil.opisNastroju} ({profil.nastroj}/100)</Text>
        {hist.length > 1 && (
          <View style={{ flexDirection: "row", alignItems: "flex-end", height: 28, gap: 3, marginTop: 4 }}>
            {hist.map((h, i) => <View key={i} style={{ flex: 1, height: Math.max(3, (h / 100) * 28), borderRadius: 2, backgroundColor: h >= 60 ? K.zielony : h < 40 ? K.czerwony : K.niebieski }} />)}
          </View>
        )}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10 }}>
        {FILTRY.map((x) => (
          <Pressable key={x.key} onPress={() => { setFiltr(x.key); setIle(25); }} style={{ paddingHorizontal: 12, paddingVertical: 7, marginRight: 6, borderRadius: 16, borderWidth: 1, borderColor: filtr === x.key ? M.akcent : K.linia, backgroundColor: filtr === x.key ? "rgba(255,206,71,0.12)" : "transparent" }}>
            <Text style={[st.maly, { fontWeight: "800", color: filtr === x.key ? M.akcent : K.szary }]}>{x.nazwa}</Text>
          </Pressable>
        ))}
      </ScrollView>
      {filtr === "profile" ? zawodnicy.map((z) => (
        <View key={z.id} style={[st.karta, { marginTop: 8 }]}>
          <Text style={[st.tekst, { fontWeight: "900" }]}>{z.nazwa}{z.weryfikowany ? " ✔" : ""} <Text style={st.maly}>{z.handle}</Text></Text>
          <Text style={st.maly}>{z.bio} · 👥 {liczba(z.obserwujacy)}</Text>
        </View>
      )) : posty.length === 0 ? <Text style={[st.maly, { marginTop: 12 }]}>Na razie cisza — kibice odezwą się po pierwszym meczu.</Text>
        : posty.slice(0, ile).map((p) => <PostW key={p.id} p={p} />)}
      {filtr !== "profile" && posty.length > ile && (
        <Pressable onPress={() => setIle(ile + 25)} style={[st.karta, { marginTop: 10, alignItems: "center" }]}><Text style={[st.maly, { color: M.akcent, fontWeight: "800" }]}>Starsze wpisy…</Text></Pressable>
      )}
    </ScrollView>
  );
}
