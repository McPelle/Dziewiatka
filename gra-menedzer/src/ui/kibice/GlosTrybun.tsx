// „Głos trybun”: zaufanie kibiców z wyjaśnieniem (punkt równowagi, składniki, ostatnie zmiany, sezony), grupy kibiców
// i sondaże przed decyzjami klubu. Silnik: engine/zaufanieKibicow.
import { useState } from "react";
import { Alert, Platform, Pressable, Text, View } from "react-native";
import type { StanGry } from "../../engine/types";
import { IKONA_TEMATU, NAZWA_TEMATU, segmentyKibicow, sondazeKlubu, tematyDostepne, wyjasnienieZaufania, zlecSondaz, type Sondaz } from "../../engine/zaufanieKibicow";
import { Okno } from "../ds/komponenty";
import { K, pasek3D, st } from "../styl";
import { M } from "../motyw";
import { komunikat } from "../okna";

const info = (t: string) => komunikat(t); // okno w stylu gry (ui/okna)
const znak = (v: number) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v) >= 10 ? Math.round(Math.abs(v)) : Math.abs(v).toFixed(1).replace(".", ",").replace(",0", "")}`;
const kolor = (z: number) => (z > 55 ? K.zielony : z > 30 ? M.akcent : K.czerwony);
const STAN: Record<string, string> = { przekroczony: "cel przekroczony", spelniony: "cel zrealizowany", niespelniony: "cel niezrealizowany" };

/** Pasek zaufania kibiców na Pulpicie (karta Zarząd) z przyciskiem „Głos trybun”. */
export function ZaufanieKibicowPasek({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const [otwarte, setOtwarte] = useState(false);
  if (s.zaufanieKibicow == null) return null;
  let w: ReturnType<typeof wyjasnienieZaufania> | null = null;
  try { w = wyjasnienieZaufania(s); } catch { w = null; }
  const z = s.zaufanieKibicow;
  const trend = w ? (w.trend7 >= 1 ? "rośnie" : w.trend7 <= -1 ? "spada" : "stabilne") : "";
  return (
    <>
      <View style={{ height: 8, backgroundColor: K.karta2, borderRadius: 4, overflow: "hidden", marginTop: 6, ...pasek3D }}>
        <View style={{ width: `${z}%`, height: 8, backgroundColor: kolor(z) }} />
        {w ? <View style={{ position: "absolute", left: `${Math.max(0, Math.min(99, w.rownowaga))}%`, top: 0, bottom: 0, width: 2, backgroundColor: "rgba(255,255,255,0.75)" }} /> : null}
      </View>
      <Text style={[st.maly, { marginTop: 4 }]}>❤ Zaufanie kibiców: {Math.round(z)}%{w ? <Text style={{ color: K.szary }}> · {w.nastroj.toLowerCase()} · {trend}</Text> : null}</Text>
      {w ? <Text style={[st.maly, { color: K.szary, fontSize: 12, marginTop: 2 }]} numberOfLines={3}>{w.podsumowanie}</Text> : null}
      <Pressable testID="glos-trybun" accessibilityRole="button" onPress={() => setOtwarte(true)}
        style={({ pressed }) => [st.przyciskMaly, { marginTop: 6, marginBottom: 0, minHeight: 44, justifyContent: "center", alignSelf: "flex-start", opacity: pressed ? 0.75 : 1 }]}>
        <Text style={[st.przyciskMalyTekst, { color: M.akcent }]}>Głos trybun: dlaczego i sondaże</Text>
      </Pressable>
      {otwarte ? <GlosTrybun s={s} onZamknij={() => setOtwarte(false)} odswiez={odswiez} /> : null}
    </>
  );
}

function Pasek({ v, max, kol }: { v: number; max: number; kol: string }) {
  return (
    <View style={{ height: 6, backgroundColor: K.karta2, borderRadius: 3, overflow: "hidden", flex: 1 }}>
      <View style={{ width: `${Math.max(2, Math.min(100, (Math.abs(v) / max) * 100))}%`, height: 6, backgroundColor: kol }} />
    </View>
  );
}

const Naglowek = ({ t }: { t: string }) => <Text style={[st.naglowek, { marginTop: 18, marginBottom: 6, fontSize: 15 }]}>{t}</Text>;

function WynikSondazu({ p }: { p: Sondaz }) {
  const trwa = !p.wynik;
  return (
    <View style={{ paddingVertical: 10, borderTopWidth: 1, borderTopColor: K.linia }}>
      <Text style={[st.tekst, { fontWeight: "800", fontSize: 14 }]}>{IKONA_TEMATU[p.temat]} {NAZWA_TEMATU[p.temat]} <Text style={{ color: K.szary, fontWeight: "400", fontSize: 12 }}>· sezon {p.sezon}/{String((p.sezon + 1) % 100).padStart(2, "0")}</Text></Text>
      <Text style={[st.maly, { color: "#c3d0df", marginTop: 2, lineHeight: 18 }]}>{p.pytanie}</Text>
      {trwa ? <Text style={[st.maly, { color: M.akcent, marginTop: 4 }]}>Głosowanie trwa: {p.kanal}.</Text> : (
        <View style={{ marginTop: 6, gap: 4 }}>
          {[...p.opcje].sort((a, b) => (p.wynik![b.id] ?? 0) - (p.wynik![a.id] ?? 0)).map((o) => {
            const v = p.wynik![o.id] ?? 0; const wyb = p.decyzja === o.id;
            return (
              <View key={o.id}>
                <Text style={[st.maly, { fontSize: 12, color: wyb ? K.tekst : K.szary, fontWeight: wyb ? "800" : "400" }]}>{Math.round(v * 100)}% · {o.t}{wyb ? "  (decyzja klubu)" : ""}</Text>
                <Pasek v={v} max={1} kol={o.id === p.zwyciezca ? K.zielony : wyb ? M.akcent : "#5d7290"} />
              </View>
            );
          })}
          <Text style={[st.maly, { fontSize: 11.5, color: K.szary }]}>Głosów: {(p.glosy ?? 0).toLocaleString("pl-PL")} · {p.kanal}{p.decyzja ? ` · ${p.zgodna === false ? "decyzja wbrew większości" : p.zgodna ? "decyzja zgodna z głosem kibiców" : "czeka na decyzję"}` : " · czeka na decyzję klubu (karta „Do decyzji”)"}</Text>
          {(p.grupy ?? []).filter((g) => g.glosy >= 3).sort((a, b) => b.glosy - a.glosy).slice(0, 5).map((g) => {
            const [id, v] = Object.entries(g.pref).sort((a, b) => b[1] - a[1])[0];
            return <Text key={g.g} style={[st.maly, { fontSize: 11.5, color: K.szary }]}>• {g.g}: {Math.round(v * 100)}% za „{p.opcje.find((o) => o.id === id)?.t}” ({g.glosy} gł.)</Text>;
          })}
        </View>
      )}
    </View>
  );
}

export function GlosTrybun({ s, onZamknij, odswiez }: { s: StanGry; onZamknij: () => void; odswiez: () => void }) {
  const [, setN] = useState(0);
  const w = wyjasnienieZaufania(s);
  const k = s.kluby[s.mojKlub];
  const seg = k ? segmentyKibicow(s, k) : [];
  const tematy = tematyDostepne(s);
  const sondaze = sondazeKlubu(s);
  const maxSk = Math.max(5, ...w.skladniki.map((x) => Math.abs(x.v)));
  return (
    <Okno widoczny onZamknij={onZamknij} nadtytul="Głos trybun" tytul={`Zaufanie kibiców: ${Math.round(w.wartosc)}/100`}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <View style={{ width: 64, height: 64, borderRadius: 32, borderWidth: 4, borderColor: kolor(w.wartosc), alignItems: "center", justifyContent: "center" }}>
          <Text style={{ color: K.tekst, fontSize: 22, fontWeight: "900" }}>{Math.round(w.wartosc)}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[st.tekst, { fontWeight: "800", fontSize: 16 }]}>{w.nastroj}</Text>
          <Text style={[st.maly, { color: K.szary }]}>Punkt równowagi: {Math.round(w.rownowaga)} · ostatni tydzień: {znak(Math.round(w.trend7 * 10) / 10)}</Text>
          {w.oczekiwane ? <Text style={[st.maly, { color: K.szary }]}>Kibice oczekują ok. {Math.max(1, Math.round(w.oczekiwane))}. miejsca{w.miejsce ? `, jesteście ${w.miejsce}.` : ""}</Text> : null}
        </View>
      </View>
      <Text style={[st.maly, { marginTop: 10, color: "#c3d0df", lineHeight: 19 }]}>{w.podsumowanie} Dobre wyniki cieszą tym mniej, im wyżej już jest zaufanie; seria porażek boli symetrycznie. Bez nowych bodźców nastroje wracają do punktu równowagi.</Text>

      <Naglowek t="Co waży na nastrojach" />
      {w.skladniki.length ? w.skladniki.map((x, i) => (
        <View key={i} style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 3 }}>
          <Text style={[st.maly, { width: 44, textAlign: "right", color: x.v >= 0 ? K.zielony : K.czerwony, fontWeight: "800" }]}>{znak(x.v)}</Text>
          <View style={{ flex: 1 }}>
            <Text style={[st.maly, { fontSize: 12.5 }]}>{x.t}</Text>
            <Pasek v={x.v} max={maxSk} kol={x.v >= 0 ? K.zielony : K.czerwony} />
          </View>
        </View>
      )) : <Text style={st.maly}>Sezon dopiero się zaczyna.</Text>}

      <Naglowek t="Ostatnie zmiany" />
      {w.ostatnie.filter((x) => Math.abs(x.d) >= 0.1 || x.kat === "sondaz").slice(0, 14).map((x, i) => (
        <View key={i} style={{ flexDirection: "row", gap: 8, paddingVertical: 3 }}>
          <Text style={[st.maly, { width: 44, textAlign: "right", color: x.d > 0 ? K.zielony : x.d < 0 ? K.czerwony : K.szary, fontWeight: "800" }]}>{Math.abs(x.d) >= 0.1 ? znak(x.d) : "·"}</Text>
          <Text style={[st.maly, { flex: 1, fontSize: 12.5 }]}>{x.t}</Text>
        </View>
      ))}

      <Naglowek t="Sondaże wśród kibiców" />
      <Text style={[st.maly, { color: K.szary, marginBottom: 6 }]}>Zapytaj trybuny przed decyzją. Decyzja zgodna z wynikiem buduje zaufanie, wbrew wyraźnej większości — kosztuje.</Text>
      <View style={{ gap: 6 }}>
        {tematy.map((t) => (
          <Pressable key={t.temat} testID={`sondaz-${t.temat}`} accessibilityRole="button" disabled={!t.ok}
            onPress={() => { const b = zlecSondaz(s, t.temat); info(b ?? `Ogłoszono sondaż: ${NAZWA_TEMATU[t.temat].toLowerCase()}. Wyniki za kilka dni.`); setN((n) => n + 1); odswiez(); }}
            style={({ pressed }) => [st.przyciskMaly, { marginBottom: 0, minHeight: 44, justifyContent: "center", alignItems: "flex-start", opacity: !t.ok ? 0.5 : pressed ? 0.75 : 1 }]}>
            <Text style={[st.przyciskMalyTekst, { color: t.ok ? M.akcent : K.szary, textAlign: "left" }]}>Zleć sondaż: {NAZWA_TEMATU[t.temat]}</Text>
            {!t.ok && t.powod ? <Text style={[st.maly, { fontSize: 11.5, color: K.szary }]}>{t.powod}</Text> : null}
          </Pressable>
        ))}
      </View>
      {sondaze.map((p) => <WynikSondazu key={p.id} p={p} />)}

      <Naglowek t="Kto jest na trybunach" />
      {seg.map((g) => (
        <View key={g.id} style={{ paddingVertical: 3 }}>
          <Text style={[st.maly, { fontSize: 12.5 }]}>{g.nazwa} · {Math.round(g.udzial * 100)}%</Text>
          <Pasek v={g.udzial} max={0.35} kol="#5d9cec" />
        </View>
      ))}

      {w.historia.length ? <Naglowek t="Poprzednie sezony" /> : null}
      {w.historia.map((h) => (
        <Text key={h.sezon} style={[st.maly, { fontSize: 12.5, paddingVertical: 2 }]}>
          {h.sezon}/{String((h.sezon + 1) % 100).padStart(2, "0")} · {h.liga}{h.miejsce ? `, ${h.miejsce}. miejsce` : ""} · {h.stan ? STAN[h.stan] : h.cel} · zaufanie {Math.round(h.start)} → {Math.round(h.koniec)} (min {Math.round(h.min)}, max {Math.round(h.max)})
        </Text>
      ))}
    </Okno>
  );
}
