// P50 (2.1.22): powtórka meczu z zapisu zdarzeń — oś czasu (minuty z akcjami wyróżnione) i sytuacja na boisku 2D.
// Przeniesione z claude/agent-herby-2117 194d93db4 (decyzja sesji nadrzędnej). Dane: engine/powtorkaMeczu (tor piłki z silnika).
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import type { StanGry } from "../../engine/types";
import { powtorkaDlaWyniku, sytuacja, wazneMinuty } from "../../engine/powtorkaMeczu";
import { KOL, ODST, TYP } from "../ds";

const nazwaZ = (s: StanGry, id?: string) => { const z = id ? s.zawodnicy[id] : undefined; return z ? (z.imie ? `${z.imie[0]}. ${z.nazwisko}` : z.nazwisko) : ""; };
const Lin = ({ t, kol }: { t: string; kol?: string }) => <Text style={[TYP.maly, { color: kol ?? KOL.tekst2 }]}>{t}</Text>;
const Z_IKONA: Record<string, string> = { strzal: "🎯", gol: "⚽", obrona: "🧤", slupek: "🥅", rozny: "⛳", wolny: "🦶", karny: "⚪", faul: "⚠", aut: "↩", spalony: "🚩" };
/** P50: powtórka meczu z zapisu zdarzeń — oś czasu (minuty z akcjami wyróżnione) i sytuacja na boisku 2D. */
export function PowtorkaMeczu({ s, w }: { s: StanGry; w: { dom: string; gosc: string; gd: number; gg: number } }) {
  const p = powtorkaDlaWyniku(s, w);
  const [i, setI] = useState<number | null>(null);
  if (!p) return null;
  const waz = new Set(wazneMinuty(p));
  const syt = i != null ? sytuacja(p, i) : null;
  const D = new Set(s.kluby[p.dom]?.zawodnicy ?? []);
  const SZ = 300, WY = Math.round(SZ * 68 / 105);
  return (
    <View style={{ marginTop: ODST.m, borderTopWidth: 1, borderTopColor: KOL.linia, paddingTop: ODST.s }}>
      <Text style={[TYP.etykieta, { color: KOL.tekst3 }]}>Powtórka meczu — wybierz minutę</Text>
      <ScrollView horizontal style={{ marginTop: ODST.xs }}>
        {p.minuty.map((m, j) => (
          <Pressable key={j} onPress={() => setI(j)} accessibilityRole="button" accessibilityLabel={`minuta ${m[0]}`}
            style={{ paddingHorizontal: 5, paddingVertical: 3, marginRight: 2, borderRadius: 4, backgroundColor: i === j ? KOL.akcent : waz.has(j) ? KOL.pow3 : KOL.pow1 }}>
            <Text style={[TYP.mikro, { color: i === j ? KOL.naAkcencie : KOL.tekst2 }]}>{m[0]}'</Text>
          </Pressable>))}
      </ScrollView>
      {syt && (
        <View style={{ marginTop: ODST.s }}>
          <Lin t={`${syt.min}' (${syt.polowa === 1 ? "1. połowa" : syt.polowa === 2 ? "2. połowa" : "dogrywka"}) · wynik ${syt.wynik}${syt.zdarzenia.length ? ` · ${syt.zdarzenia.map((z) => Z_IKONA[z] ?? z).join(" ")}` : ""}`} kol={KOL.tekst} />
          <View style={{ width: SZ, height: WY, backgroundColor: KOL.murawa, borderWidth: 2, borderColor: KOL.kredaLinii, marginTop: ODST.xs, position: "relative", overflow: "hidden" }}>
            <View style={{ position: "absolute", left: SZ / 2 - 1, top: 0, bottom: 0, width: 2, backgroundColor: KOL.kredaLinii }} />
            <View style={{ position: "absolute", left: 0, top: WY * (1 - 40.32 / 68) / 2, width: SZ * 16.5 / 105, height: WY * 40.32 / 68, borderWidth: 2, borderLeftWidth: 0, borderColor: KOL.kredaLinii }} />
            <View style={{ position: "absolute", right: 0, top: WY * (1 - 40.32 / 68) / 2, width: SZ * 16.5 / 105, height: WY * 40.32 / 68, borderWidth: 2, borderRightWidth: 0, borderColor: KOL.kredaLinii }} />
            {syt.punkty.map((q, k) => (
              <View key={k} style={{ position: "absolute", left: (q.x / 100) * SZ - 5, top: (q.y / 100) * WY - 5, width: 10, height: 10, borderRadius: 5,
                backgroundColor: q.kto ? (D.has(q.kto) ? "#ffffff" : KOL.kartkaCzerwona) : KOL.zloto, opacity: 0.35 + 0.65 * ((k + 1) / syt.punkty.length) }} />))}
          </View>
          <Text style={[TYP.mikro, { color: KOL.tekst3, marginTop: ODST.xs }]}>Tor piłki w tej minucie (jaśniej — później). Biały — {s.kluby[p.dom]?.nazwa}, czerwony — {s.kluby[p.gosc]?.nazwa}.</Text>
          {syt.punkty.filter((q, k) => q.kto && q.kto !== syt.punkty[k - 1]?.kto).slice(-8).map((q, k) => <Lin key={k} t={`${nazwaZ(s, q.kto)}${q.zd ? ` ${Z_IKONA[q.zd] ?? ""}` : ""}`} />)}
        </View>
      )}
    </View>
  );
}

