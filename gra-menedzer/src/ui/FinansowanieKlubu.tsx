// P88 (2.1.22, sesja 2): finansowanie klubu — kredyt bankowy, pożyczka właściciela (podporządkowana), faktoring praw TV;
// kapitał własny netto wg zasady licencyjnej PZPN (engine/finansowanie). Decyzje gracza-menedżera.
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { StanGry } from "../engine/types";
import { finansowanie, kapitalWlasnyNetto, oferty, splacPozyczke, wezFaktoring, wezKredyt, wezPozyczkeWlasciciela, OPROCENTOWANIE_KREDYTU, PROWIZJA_FAKTORINGU, ZRODLO_LICENCJI } from "../engine/finansowanie";
import { Sekcja, WierszDanych } from "./komponenty";
import { zl } from "./format";
import { K, st } from "./styl";
import { M } from "./motyw";

export function FinansowanieKlubu({ s, onZmiana }: { s: StanGry; onZmiana?: () => void }) {
  const [, setV] = useState(0); const [kom, setKom] = useState<string | null>(null);
  const k = s.kluby[s.mojKlub]; if (!k || s.karieraZawodnika) return null;
  const f = finansowanie(s), o = oferty(s), kw = kapitalWlasnyNetto(s);
  const zrob = (wynik: string | null, ok: string) => { setKom(wynik ?? ok); setV((x) => x + 1); onZmiana?.(); };
  const Btn = ({ t, on, wyl }: { t: string; on: () => void; wyl?: boolean }) => (
    <Pressable disabled={wyl} onPress={on} accessibilityRole="button" style={[st.przyciskMaly, { opacity: wyl ? 0.45 : 1, minHeight: 44, justifyContent: "center" }]}><Text style={st.przyciskMalyTekst}>{t}</Text></Pressable>);
  const kr = o.kredytMax, pozK = Math.round(Math.max(100_000, kr * 0.5) / 10_000) * 10_000;
  return (
    <Sekcja tytul="Finansowanie" ikona="🏦" styl={{ marginHorizontal: 0 }}>
      <WierszDanych etyk="Kapitał własny netto (licencja)" wart={zl(kw)} kolor={kw >= 0 ? K.zielony : K.czerwony} pierwszy />
      {f.kredyty.map((x, i) => <WierszDanych key={`k${i}`} etyk={`Kredyt ${zl(x.kwota)} · rata ${zl(x.rata)} × ${x.ratPozostalo}`} wart={`−${zl(x.saldo)}`} kolor={K.czerwony} />)}
      {f.pozyczki.map((x, i) => (
        <View key={`p${i}`} style={[st.wiersz, { justifyContent: "space-between", gap: 6 }]}>
          <Text style={[st.maly, { flex: 1 }]}>Pożyczka właściciela {zl(x.saldo)} (podporządkowana, 0%) — od {x.odSezon}/{String((x.odSezon + 1) % 100).padStart(2, "0")}</Text>
          <Btn t="Spłać" on={() => zrob(splacPozyczke(s, i), "Pożyczka spłacona.")} />
        </View>))}
      {f.faktoring ? <WierszDanych etyk="Faktoring praw TV — do rozliczenia" wart={`−${zl(f.faktoring.doSplaty)}`} kolor={K.czerwony} /> : null}
      <View style={[st.wiersz, { flexWrap: "wrap", gap: 6, marginTop: 6 }]}>
        <Btn t={`Kredyt ${zl(Math.round(kr / 2 / 10_000) * 10_000)}`} wyl={kr < 20_000} on={() => zrob(wezKredyt(s, Math.round(kr / 2 / 10_000) * 10_000), "Kredyt wypłacony — raty co kolejkę.")} />
        <Btn t={`Pożyczka właściciela ${zl(pozK)}`} wyl={!o.pozyczkaMozliwa} on={() => zrob(wezPozyczkeWlasciciela(s, pozK), "Właściciel pożyczył klubowi pieniądze (podporządkowane, bez odsetek).")} />
        <Btn t={`Faktoring TV ${zl(o.faktoringMax)}`} wyl={o.faktoringMax <= 0} on={() => zrob(wezFaktoring(s), "Faktor wypłacił zaliczkę na poczet wpływów z praw TV.")} />
      </View>
      {kom ? <Text style={[st.maly, { color: M.akcent, marginTop: 4 }]}>{kom}</Text> : null}
      <Text style={[st.maly, { marginTop: 4 }]}>Kredyt i faktoring obniżają kapitał własny netto — przy ujemnym grozi licencja z nadzorem. Pożyczka właściciela podporządkowana i bez odsetek liczy się do kapitału ({ZRODLO_LICENCJI}).{!o.pozyczkaMozliwa && o.powodBrakuPozyczki ? ` Pożyczka właściciela: ${o.powodBrakuPozyczki}.` : ""}</Text>
      <Text style={[st.maly, { fontSize: 10.5, color: K.szary }]}>Model gry: oprocentowanie {String(OPROCENTOWANIE_KREDYTU * 100).replace(".", ",")}% rocznie, limit 25% planowanych przychodów, prowizja faktoringu {PROWIZJA_FAKTORINGU * 100}%, zaliczka do 80% pozostałych wpływów TV.</Text>
    </Sekcja>
  );
}
