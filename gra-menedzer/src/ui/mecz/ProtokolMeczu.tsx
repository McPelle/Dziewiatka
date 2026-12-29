// P47 (2.1.22, sesja 2): protokół meczu w układzie protokołu PZPN Extranet — składy obu drużyn z numerami, minuty gry,
// bramki, kartki i zmiany; stadion i widzowie. Dane: engine/protokolMeczu (z zapisu meczu). Zwijany, żeby relacja się nie wydłużała.
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { StanGry, Wynik } from "../../engine/types";
import { protokolMeczu, type DruzynaProtokolu, type KartkaProtokolu, type ProtokolMeczu as Protokol, type WierszProtokolu } from "../../engine/protokolMeczu";
import { KATEGORIE_KARTEK } from "../../engine/protokolMeczuKartki";
import { K, st } from "../styl";
import { TytulSekcji } from "../ds/ekrany";

const mins = (l: number[]) => l.map((m) => `${m}'`).join(", ");
// P47 (2.1.26): powód kartki i kategoria przepisu (Przepis 12.3; sztab — Przepis 5.3 i 12) — dopisane pod wierszem
function PowodyKartek({ k }: { k: KartkaProtokolu[] }) {
  if (!k.length) return null;
  return <>{k.map((x, i) => { const kat = KATEGORIE_KARTEK[x.kategoria];
    return <Text key={i} style={[st.maly, { marginLeft: 30, color: K.szary }]}>{x.typ === "zolta" ? "🟨" : "🟥"} {x.min}' — {x.powod || kat.nazwa}{x.kategoria !== "brak" && x.kategoria !== "OF" && x.powod && x.powod !== kat.nazwa ? ` (${kat.nazwa}, ${kat.przepis})` : kat.przepis ? ` (${kat.przepis})` : ""}</Text>; })}</>;
}
function Wiersz({ w }: { w: WierszProtokolu }) {
  const zdarz = [w.gole.length ? `⚽ ${mins(w.gole)}${w.karne.length ? ` (k. ${mins(w.karne)})` : ""}` : "", w.samoboje.length ? `⚽ sam. ${mins(w.samoboje)}` : "",
    w.zolte.length ? `🟨 ${mins(w.zolte)}` : "", w.czerwone.length ? `🟥 ${mins(w.czerwone)}` : ""].filter(Boolean).join("  ");
  return (
    <View style={{ flexDirection: "row", alignItems: "center", paddingVertical: 3, gap: 6, borderTopWidth: 1, borderTopColor: K.linia }}>
      <Text style={[st.maly, { width: 24, textAlign: "right", color: K.tekst, fontWeight: "800" }]}>{w.nr ?? "–"}</Text>
      <Text style={[st.maly, { flex: 1, color: w.od == null ? K.szary : K.tekst }]} numberOfLines={1}>{w.nazwa}</Text>
      <Text style={[st.maly, { width: 58, textAlign: "right" }]}>{w.od == null ? "—" : `${w.od}'–${w.do}'`}</Text>
      {zdarz ? <Text style={[st.maly, { maxWidth: 150 }]} numberOfLines={1}>{zdarz}</Text> : null}
    </View>
  );
}
function WierszZPowodami({ w }: { w: WierszProtokolu }) { return <><Wiersz w={w} /><PowodyKartek k={w.kartki} /></>; }
function Druzyna({ d }: { d: DruzynaProtokolu }) {
  return (
    <View style={{ marginTop: 8 }} accessibilityLabel={`Protokół: ${d.nazwa}`}>
      <Text style={[st.tekst, { fontWeight: "900" }]} numberOfLines={1}>{d.nazwa}</Text>
      <Text style={[st.maly, { marginTop: 2 }]}>Skład podstawowy</Text>
      {d.xi.length ? d.xi.map((w) => <WierszZPowodami key={w.id} w={w} />) : <Text style={st.maly}>brak zapisu składu</Text>}
      {d.rezerwowi.length ? <><Text style={[st.maly, { marginTop: 4 }]}>Rezerwowi</Text>{d.rezerwowi.map((w) => <WierszZPowodami key={w.id} w={w} />)}</> : null}
      {d.sztab.length ? <><Text style={[st.maly, { marginTop: 4 }]}>Osoby funkcyjne na ławce</Text>{d.sztab.map((o, i) => (
        <View key={i} style={{ paddingVertical: 3, borderTopWidth: 1, borderTopColor: K.linia }}>
          <Text style={[st.maly, { color: K.tekst }]} numberOfLines={1}>{o.nazwa} · {o.funkcja}{o.kartki.length ? `  ${o.kartki.map((x) => `${x.typ === "zolta" ? "🟨" : "🟥"} ${x.min}'`).join("  ")}` : ""}</Text>
          <PowodyKartek k={o.kartki} />
        </View>))}</> : null}
    </View>
  );
}

// P47 (2.1.26): delegat meczowy, obserwator i uwagi (PZPN: obsada meczu w Extranecie, sprawozdanie sędziego, raport delegata)
const OBSERWACJA: Record<string, string> = { stadion: "na stadionie", tv: "z transmisji", komisja: "z nagrania (komisja)" };
function OsobyIUwagi({ p }: { p: Protokol }) {
  const sd = p.sedzia, dl = sd?.delegat;
  const obs = sd?.obserwacja === "brak" ? "bez obserwatora" : sd?.obserwacja ? `${sd.obserwator ?? "obserwator kolegium sędziów"} (${OBSERWACJA[sd.obserwacja] ?? sd.obserwacja})` : null;
  if (!dl && !obs && !p.uwagi.length) return null;
  return (
    <View style={{ marginTop: 8 }}>
      {dl ? <Text style={st.maly}>Delegat meczowy ({dl.organ}): {dl.nazwisko}{dl.ocena ? ` · organizacja: ${dl.ocena}` : ""}</Text> : null}
      {obs ? <Text style={st.maly}>Obserwator: {obs}</Text> : null}
      {p.uwagi.length ? <><Text style={[st.maly, { marginTop: 4 }]}>Uwagi</Text>{p.uwagi.map((u, i) => <Text key={i} style={[st.maly, { color: K.szary }]}>{u}</Text>)}</> : null}
    </View>
  );
}

export function ProtokolMeczu({ s, w }: { s: StanGry; w: Wynik }) {
  const [otwarty, setOtwarty] = useState(false);
  const p = protokolMeczu(s, w); if (!p) return null;
  return (
    <View style={{ marginTop: 6 }}>
      <Pressable onPress={() => setOtwarty((x) => !x)} accessibilityRole="button" accessibilityState={{ expanded: otwarty }} style={{ minHeight: 44, justifyContent: "center" }}>
        <TytulSekcji wKarcie tytul={`Protokół meczu ${otwarty ? "▴" : "▾"}`} />
      </Pressable>
      {otwarty ? (
        <View>
          <Text style={st.maly}>Wynik {p.wynik}{p.stadion ? ` · ${p.stadion}` : ""}{p.widzowie != null ? ` · widzów: ${p.widzowie.toLocaleString("pl-PL")}` : ""}</Text>
          {p.druzyny.map((d) => <Druzyna key={d.klubId} d={d} />)}
          <OsobyIUwagi p={p} />
          {!p.pelny ? <Text style={[st.maly, { marginTop: 6 }]}>Starszy zapis meczu — bez składu rywala.</Text> : null}
        </View>
      ) : null}
    </View>
  );
}
