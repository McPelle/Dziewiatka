// Punkt 45: raport dyrektora sportowego „Mój klub na tle ligi” (zakładka „Raport” w Sztab → Personel): 12 miar
// (płace, średnia pensja, wartość i siła kadry, budżet, frekwencja, wiek, wychowankowie, obcokrajowcy, młodzieżowcy,
// bilans xG, stadion) z miejscem w lidze i paskiem na tle min–średnia–maks, efektywność „punkty za milion płac”
// i komentarz autora (DS, a bez niego kierownik / prezes / asystent). Wiadomość raz na rundę — engine/statystykiLigowe/raportDS.
import { useMemo } from "react";
import { Text, View } from "react-native";
import type { StanGry } from "../../engine/types";
import { raportDyrektora, type Miara } from "../../engine/statystykiLigowe";
import { KOL, ODST, PasekLiczb, TYP } from "../ds";
import { kwotaSkrot } from "../ds/ekrany";
import { PustyStan } from "../komponenty";
import { M } from "../motyw";
import { liczbaPL, PasekNaTleLigi, Sekcja } from "./wspolne";

const fmt = (m: Miara, v: number) =>
  m.jednostka === "zl" ? kwotaSkrot(v) : m.jednostka === "lata" ? `${liczbaPL(v, 1)} l.` : m.jednostka === "xg" ? `${v > 0 ? "+" : ""}${liczbaPL(v, 1)}` : m.jednostka === "proc" ? `${Math.round(v)}%` : liczbaPL(Math.round(v * 10) / 10, Number.isInteger(v) ? 0 : 1);

export function RaportDyrektora({ s }: { s: StanGry }) {
  const r = useMemo(() => raportDyrektora(s), [s, s.kolejka, s.dzien]);
  if (!r) return <Sekcja tytul="Mój klub na tle ligi"><PustyStan ikona="📊" tytul="Brak danych ligi" /></Sekcja>;
  const lepszeOdSredniej = r.miary.filter((m) => (m.wiecejLepiej ? m.moja > m.srednia : m.moja < m.srednia)).length;
  return (
    <View>
      <PasekLiczb wKarcie tytul={`Raport · runda ${r.runda}`} statystyki={[
        { e: "Miejsce", v: r.miejsce ? `${r.miejsce}/${r.druzyn}` : "—", kolor: M.akcent },
        { e: "Pkt/mln", v: liczbaPL(r.efektywnosc.pktNaMlnPlac, 1) },
        { e: "Efekt.", v: `${r.efektywnosc.miejsceEfekt}.` },
        { e: "Nad śr.", v: `${lepszeOdSredniej}/${r.miary.length}` },
      ]} />
      <Sekcja tytul="Komentarz" licznik={r.rola}>
        <Text style={[TYP.maly, { color: KOL.tekst3, marginBottom: ODST.xs }]}>{r.autor}</Text>
        {r.komentarz.map((t, i) => <Text key={i} style={[TYP.tresc, { color: KOL.tekst, marginTop: i ? ODST.s : 0 }]}>„{t}”</Text>)}
      </Sekcja>
      <Sekcja tytul="Mój klub na tle ligi" opis="Kropka — mój klub, kreska — średnia ligi, pasek od najniższej do najwyższej wartości. Zielony: lepiej niż średnia.">
        {r.miary.map((m) => (
          <View key={m.klucz} style={{ paddingVertical: ODST.s, borderTopWidth: 1, borderTopColor: KOL.linia, minHeight: 44 }}>
            <View style={{ flexDirection: "row", alignItems: "baseline", gap: ODST.s }}>
              <Text style={[TYP.maly, { color: KOL.tekst, fontWeight: "700", flex: 1 }]} numberOfLines={1}>{m.nazwa}</Text>
              <Text style={[TYP.liczba, { color: KOL.tekst, fontSize: 14 }]}>{fmt(m, m.moja)}</Text>
              <Text style={[TYP.mikro, { color: (m.wiecejLepiej ? m.miejsce <= 3 : m.miejsce > m.z - 3) ? KOL.sukces : (m.wiecejLepiej ? m.miejsce > m.z - 3 : m.miejsce <= 3) ? KOL.ostrzezenie : KOL.tekst3, width: 46, textAlign: "right" }]}>{m.miejsce}./{m.z}</Text>
            </View>
            <PasekNaTleLigi moja={m.moja} srednia={m.srednia} min={m.min} maks={m.maks} dobrzeWiecej={m.wiecejLepiej} />
            <Text style={[TYP.mikro, { color: KOL.tekst3, fontWeight: "500", marginTop: 2 }]}>średnia {fmt(m, m.srednia)} · najwyżej {fmt(m, m.maks)}{s.kluby[m.liderId] ? ` (${s.kluby[m.liderId].nazwa})` : ""}</Text>
          </View>
        ))}
      </Sekcja>
    </View>
  );
}
