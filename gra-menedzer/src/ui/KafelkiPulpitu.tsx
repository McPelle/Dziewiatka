// Pulpit jak w aplikacji klubowej (#56): kafelki — forma drużyny (ostatnie 5 wyników kolorami), tabela „wokół Ciebie”,
// finanse (kasa z animowaną liczbą i bilans kolejki). Animowane liczby (#53) — wartości „dobiegają” do celu.
import { useEffect, useRef, useState } from "react";
import { Text, View } from "react-native";
import { bilansKolejki, strefyTabeli } from "../engine/sezon";
import { tabelaLigi } from "../engine/swiat";
import type { StanGry } from "../engine/types";
import { CZCIONKA, K, plyta3D, st } from "./styl";
import { M } from "./motyw";
import { KropkiFormy } from "./komponenty";
import { KOLOR_STREFY, WierszTabeli, strefaMiejsca, type Strefa } from "./WierszTabeli";

const OPIS_STREFY: Record<Strefa, string> = { awans: "awans", lm: "Liga Mistrzów (el.)", le: "Liga Europy (el.)", lk: "Liga Konferencji (el.)", barazA: "baraż o awans", barazU: "baraż o utrzymanie", spadek: "spadek" };

import { zl } from "./format";
/** Liczba, która płynnie dobiega do nowej wartości (np. kasa po transferze). */
export function AnimLiczba({ wartosc, format = (n: number) => `${Math.round(n)}`, style }: { wartosc: number; format?: (n: number) => string; style?: object }) {
  const [v, setV] = useState(wartosc); const od = useRef(wartosc);
  useEffect(() => {
    const start = od.current, cel = wartosc, t0 = Date.now(), dl = 700; let raf = 0;
    const krok = () => { const p = Math.min(1, (Date.now() - t0) / dl), e = 1 - Math.pow(1 - p, 3); const x = start + (cel - start) * e; setV(x); od.current = x; if (p < 1) raf = requestAnimationFrame(krok); };
    raf = requestAnimationFrame(krok); return () => cancelAnimationFrame(raf);
  }, [wartosc]);
  return <Text style={style}>{format(v)}</Text>;
}

export function KafelkiPulpitu({ s }: { s: StanGry }) {
  const k = s.kluby[s.mojKlub]; const liga = s.ligi[k.poziom - 1]; if (!liga) return null;
  const t = tabelaLigi(s, liga); const i = t.findIndex((w) => w.klubId === s.mojKlub); const w = t[i];
  const okno = t.slice(Math.max(0, Math.min(i - 2, t.length - 5)), Math.max(0, Math.min(i - 2, t.length - 5)) + 5);
  const b = bilansKolejki(s); const strefy = strefyTabeli(s, k.poziom, t.length);
  // P6: w Ekstraklasie także miejsca pucharowe (jak legenda pełnej tabeli: LM 1–2, LK 3–4), gdy miejsce nie ma innej strefy
  const strefaKafla = (j: number): Strefa | null => strefaMiejsca(j, t.length, strefy) ?? (k.poziom === 1 && j >= 0 && j < 4 ? (j < 2 ? "lm" : "lk") : null);
  const kol = (r: string) => (r === "Z" || r === "W" ? K.zielony : r === "P" ? K.czerwony : K.szary);
  const Kafel = ({ tytul, children }: { tytul: string; children: React.ReactNode }) => (
    <View style={{ flexBasis: "48%", flexGrow: 1, backgroundColor: K.karta, borderRadius: 14, padding: 12, borderWidth: 1, borderColor: K.linia, ...plyta3D }}>
      <Text style={[st.naglowek, { marginBottom: 6 }]}>{tytul}</Text>{children}
    </View>);
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginHorizontal: 12, marginTop: 12 }}>
      <Kafel tytul="Forma">
        <KropkiFormy forma={w?.forma ?? []} rozmiar={24} />
        {!(w?.forma ?? []).length && <Text style={[st.maly, { fontSize: 11.5, marginTop: 4 }]}>Brak meczów w sezonie</Text>}
        <Text style={[st.maly, { marginTop: 6, fontSize: 12 }]}>Miejsce <Text style={{ color: K.tekst, fontWeight: "900" }}>{i + 1}.</Text> · <AnimLiczba wartosc={w?.pkt ?? 0} style={{ color: M.akcent, fontWeight: "900" }} /> pkt</Text>
      </Kafel>
      <Kafel tytul="Finanse">
        <AnimLiczba wartosc={k.kasa} format={zl} style={{ color: k.kasa < 0 ? K.czerwony : K.zielony, fontSize: 18, fontWeight: "900", fontFamily: CZCIONKA }} />
        <Text style={[st.maly, { fontSize: 12, marginTop: 4 }]}>Bilans kolejki: <Text style={{ color: b.bilans >= 0 ? K.zielony : K.czerwony, fontWeight: "800" }}>{b.bilans >= 0 ? "+" : ""}{zl(b.bilans)}</Text></Text>
      </Kafel>
      <View style={{ flexBasis: "100%", backgroundColor: K.karta, borderRadius: 14, padding: 12, borderWidth: 1, borderColor: K.linia, ...plyta3D }}>
        <Text style={[st.naglowek, { marginBottom: 6 }]}>Tabela wokół Ciebie</Text>
        {okno.map((x) => <WierszTabeli key={x.klubId} klub={s.kluby[x.klubId]} w={x} nr={t.indexOf(x) + 1} ja={x.klubId === s.mojKlub} strefa={strefaKafla(t.indexOf(x))} />)}
        {/* P6: legenda stref widocznych w skróconej tabeli (jak w pełnej tabeli) */}
        {(() => { const z = [...new Set(okno.map((x) => strefaKafla(t.indexOf(x))).filter((v): v is NonNullable<typeof v> => !!v))]; if (!z.length) return null;
          return <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 6 }}>{z.map((v) => (
            <View key={v} style={{ flexDirection: "row", alignItems: "center", gap: 5 }}><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: KOLOR_STREFY[v] }} /><Text style={[st.maly, { fontSize: 11 }]}>{OPIS_STREFY[v]}</Text></View>))}</View>; })()}
        {(() => { const z = i >= 0 ? strefaKafla(i) : null; if (!z) return null;
          const opis = ({ awans: "Jesteś w strefie awansu", lm: "Miejsce w eliminacjach Ligi Mistrzów", le: "Miejsce w eliminacjach Ligi Europy", lk: "Miejsce w eliminacjach Ligi Konferencji", barazA: "Jesteś w strefie baraży o awans", barazU: "Jesteś w strefie baraży o utrzymanie", spadek: "Jesteś w strefie spadkowej" } as Record<Strefa, string>)[z];
          return (<View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 6 }}>
            <View style={{ width: 3, height: 14, borderRadius: 2, backgroundColor: KOLOR_STREFY[z] }} />
            <Text style={[st.maly, { fontSize: 12, color: KOLOR_STREFY[z], fontWeight: "800" }]}>{opis}</Text>
          </View>); })()}
      </View>
    </View>
  );
}
