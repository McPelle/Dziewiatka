// Szybki mecz reprezentacji: dowolne dwie kadry świata (ranking FIFA świata gry), mecz towarzyski albo pucharowy na żywo w 3D.
// Korzysta z gotowego adaptera „Obejrzyj” (reprezentacje/MeczSwiata3D → swiat3d: prawdziwe kadry, flagi, komplety strojów,
// naszywki meczu towarzyskiego) — bez własnych kopii. Nie wpływa na karierę ani na świat reprezentacji.
import { useMemo, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import type { StanGry } from "../engine/types";
import { KRAJE_SWIATA, NAZWA_KONF, nazwaKraju, type Edycja, type Konf, type MeczS } from "../engine/generatorSwiataReprezentacji";
import { MeczSwiata3D } from "./reprezentacje/MeczSwiata3D";
import { FlagaKraju } from "./reprezentacje/FlagaKraju";
import { dataGry } from "../engine/extranet";
import { K, st } from "./styl";

const KAT: { k: "A" | "U21" | "U19" | "U17"; n: string }[] = [{ k: "A", n: "Seniorzy" }, { k: "U21", n: "U-21" }, { k: "U19", n: "U-19" }, { k: "U17", n: "U-17" }];

export function SzybkiMeczReprezentacji({ s }: { s: StanGry }) {
  const [a, setA] = useState<string | null>("POL"), [b, setB] = useState<string | null>(null);
  const [konf, setKonf] = useState<Konf | "">("UEFA");
  const [szukaj, setSzukaj] = useState("");
  const [kat, setKat] = useState<"A" | "U21" | "U19" | "U17">("A");
  const [puchar, setPuchar] = useState(false);
  const [gram, setGram] = useState<{ e: Edycja; m: MeczS } | null>(null);
  const lista = useMemo(() => {
    const f = szukaj.trim().toLowerCase();
    return KRAJE_SWIATA.filter((k) => k.fifa && !k.zawieszony && (f ? k.n.toLowerCase().includes(f) : !konf || k.konf === konf)).sort((x, y) => x.miejsce0 - y.miejsce0).slice(0, 80);
  }, [szukaj, konf]);
  const wybierz = (kod: string) => { if (!a || (a && b)) { setA(kod); setB(null); } else if (kod !== a) setB(kod); };
  const start = () => {
    if (!a || !b) return;
    let dzis = "2026-12-04"; try { const dg: unknown = dataGry(s); dzis = dg instanceof Date ? dg.toISOString().slice(0, 10) : String(dg); } catch { /* świat bez kalendarza */ }
    const m: MeczS = { d: dzis, a, b, f: puchar ? "mecz o wszystko" : "mecz towarzyski", ...(puchar ? { ko: 1 as const } : {}) };
    const e: Edycja = { id: "szybki-tow", def: "tow", nazwa: "Mecz towarzyski", skrot: "Tow.", kat, konf: "FIFA", rok: Number(dzis.slice(0, 4)), I: [1, 1], stan: "trwa", etap: "", grupy: [], mecze: [m], zasady: [], zrodla: [] } as unknown as Edycja;
    setGram({ e, m });
  };
  const Kraj = ({ kod }: { kod: string | null }) => (
    <View style={{ flex: 1, alignItems: "center", padding: 8, backgroundColor: K.karta, borderRadius: 12, borderWidth: 1, borderColor: kod ? K.akcent : K.linia }}>
      {kod ? <FlagaKraju kraj={nazwaKraju(kod)} kod={kod} wys={30} /> : <Text style={{ fontSize: 30 }}>❔</Text>}
      <Text style={[st.tekst, { fontSize: 13, textAlign: "center", marginTop: 4 }]}>{kod ? nazwaKraju(kod) : "wybierz"}</Text>
    </View>);
  return (
    <View>
      <View style={[st.wiersz, { gap: 8, marginTop: 12, alignItems: "center" }]}><Kraj kod={a} /><Text style={[st.tytul, { fontSize: 18 }]}>vs</Text><Kraj kod={b} /></View>
      <Text style={[st.maly, { marginTop: 6 }]}>{!a ? "Dotknij reprezentacji gospodarzy (nią sterujesz)." : !b ? "Teraz rywal." : "Gotowe — dotknij innego kraju, by zmienić wybór."}</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 5, marginTop: 8 }}>
        {KAT.map((x) => <Pressable key={x.k} onPress={() => setKat(x.k)} style={[st.chip, { marginBottom: 0 }, kat === x.k && st.chipAktywny]}><Text style={{ color: kat === x.k ? K.naZlocie : K.tekst, fontSize: 12.5 }}>{x.n}</Text></Pressable>)}
      </View>
      <Pressable onPress={() => setPuchar(!puchar)} style={[st.przyciskMaly, { marginTop: 8, alignItems: "flex-start", borderColor: puchar ? K.akcent : K.linia }]}>
        <Text style={st.przyciskMalyTekst}>{puchar ? "✅" : "⬜"} Mecz o wszystko (przy remisie dogrywka i rzuty karne)</Text>
      </Pressable>
      <Pressable disabled={!a || !b} onPress={start} style={[st.przycisk, { opacity: a && b ? 1 : 0.4 }]}><Text style={st.przyciskTekst}>▶ Graj mecz</Text></Pressable>
      <TextInput value={szukaj} onChangeText={setSzukaj} placeholder="Szukaj kraju…" placeholderTextColor={K.szary} style={[st.input, { marginTop: 12 }]} />
      {!szukaj && <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 5, marginTop: 8 }}>
        {(Object.keys(NAZWA_KONF) as Konf[]).map((c) => <Pressable key={c} onPress={() => setKonf(c)} style={[st.chip, { marginBottom: 0 }, konf === c && st.chipAktywny]}><Text style={{ color: konf === c ? K.naZlocie : K.tekst, fontSize: 12.5 }}>{c}</Text></Pressable>)}
      </View>}
      {lista.map((k) => (
        <Pressable key={k.kod} onPress={() => wybierz(k.kod)} style={[st.wiersz, { gap: 10, paddingVertical: 7, minHeight: 44, borderBottomWidth: 1, borderBottomColor: K.linia, backgroundColor: k.kod === a || k.kod === b ? "rgba(255,206,71,0.12)" : "transparent" }]}>
          <FlagaKraju kraj={k.n} kod={k.kod} wys={20} />
          <View style={{ flex: 1 }}><Text style={[st.tekst, { fontSize: 13.5 }]}>{k.n}</Text><Text style={st.maly}>{k.miejsce0}. w rankingu FIFA · {k.konf}</Text></View>
          <Text style={{ color: K.akcent }}>{k.kod === a ? "🏠" : k.kod === b ? "🚌" : "›"}</Text>
        </Pressable>))}
      {gram && <MeczSwiata3D s={s} e={gram.e} m={gram.m} kat={kat} dzis={gram.m.d} onZamknij={() => setGram(null)} />}
    </View>
  );
}
