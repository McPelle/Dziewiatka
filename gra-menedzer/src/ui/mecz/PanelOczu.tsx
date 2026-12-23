// Łatka 2.0.3 — panel „z oczu zawodnika” w meczu na żywo. JEDEN panel dla obu trybów: kariera zawodnika (gracz jest piłkarzem)
// i menedżer („👁 Śledź zawodnika”). Nic tu nie liczy wyniku: szanse pokazuje silnik (silnikSymulacja/decyzje — ta sama funkcja,
// która potem rozlicza akcję w meczNaZywo), nota i minuty — notaNaZywo / minutyNaZywo (te same co protokół i statystyki ligowe).
import { Pressable, Text, View } from "react-native";
import type { StanGry } from "../../engine/types";
import type { MeczLive } from "../../engine/meczNaZywo";
import { IKONA_DECYZJI, NAZWA_DECYZJI, minutyNaZywo, notaNaZywo, kondycjaNaZywo, type Decyzja, type MomentDecyzji } from "../../engine/silnikSymulacja/decyzje";
import { ocenaSzansy, type OcenaSzansy } from "../../engine/silnikSymulacja/ocenaSzansy";
import { CZCIONKA, K, st } from "../styl";
import { M } from "../motyw";
import { dec } from "../format";

const proc = (p: number) => `${Math.round(p * 100)}%`;
/** Kolor szansy wg wartości (silnikSymulacja/ocenaSzansy) — stały, niezależny od motywu klubu (akcent bywa czerwony). */
const KOLOR_OCENY: Record<OcenaSzansy, string> = { dobra: K.zielony, srednia: "#f2c230", slaba: K.czerwony };
const kolorSzansy = (p: number, rodzaj: Decyzja, typ: MomentDecyzji["typ"]) => KOLOR_OCENY[ocenaSzansy(p, rodzaj, typ)];

/** Pasek z notą na żywo, kondycją, minutami i bilansem decyzji śledzonego zawodnika. */
export function HudOczu({ s, m }: { s: StanGry; m: MeczLive }) {
  const o = m.oczy; if (!o) return null;
  const z = s.zawodnicy[o.id]; if (!z) return null;
  const nota = notaNaZywo(m, o.id), kond = kondycjaNaZywo(s, o.id), min = minutyNaZywo(m, o.id);
  const n = o.noty, trend = n.length >= 2 ? n[n.length - 1][1] - n[Math.max(0, n.length - 4)][1] : 0;
  const udane = o.historia.filter((h) => h.sukces).length;
  const naBoisku = m.dom.naBoisku.includes(o.id) || m.gosc.naBoisku.includes(o.id);
  const status = naBoisku ? "na boisku" : m.dom.lawka.includes(o.id) || m.gosc.lawka.includes(o.id) ? "na ławce" : m.dom.czerwoni.includes(o.id) || m.gosc.czerwoni.includes(o.id) ? "czerwona kartka" : "poza boiskiem";
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 6, padding: 8, borderRadius: 10, backgroundColor: "rgba(10,16,30,0.8)", borderWidth: 1, borderColor: "#ffd84d66" }}>
      <View style={{ flex: 1.4 }}>
        <Text style={{ color: "#ffd84d", fontSize: 12, fontWeight: "900", fontFamily: CZCIONKA }} numberOfLines={1}>👁 {z.numer ? `${z.numer} ` : ""}{z.imie} {z.nazwisko}</Text>
        <Text style={[st.maly, { fontSize: 10.5 }]} numberOfLines={1}>{status} · {min}′ · ⚡ {udane}/{o.historia.length}</Text>
      </View>
      <View style={{ alignItems: "center", minWidth: 54 }}>
        <Text style={[st.maly, { fontSize: 9.5 /* ds: drobny druk — grafika TV/mapa/karta/boisko */ }]}>NOTA</Text>
        <Text testID="nota-na-zywo" style={{ color: nota == null ? K.szary : nota >= 7.5 ? K.zielony : nota < 5.5 ? K.czerwony : KOLOR_OCENY.srednia, fontSize: 20, fontWeight: "900", fontFamily: CZCIONKA }}>{nota == null ? "–" : dec(nota, 1)}<Text style={{ fontSize: 11, color: trend > 0.05 ? K.zielony : trend < -0.05 ? K.czerwony : K.szary }}>{trend > 0.05 ? " ▲" : trend < -0.05 ? " ▼" : ""}</Text></Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[st.maly, { fontSize: 9.5 /* ds: drobny druk — grafika TV/mapa/karta/boisko */ }]}>KONDYCJA {kond}%</Text>
        <View style={{ height: 6, borderRadius: 3, backgroundColor: K.karta2, marginTop: 2 }}><View style={{ width: `${kond}%`, height: 6, borderRadius: 3, backgroundColor: kond < 55 ? K.czerwony : kond < 70 ? KOLOR_OCENY.srednia : K.zielony }} /></View>
      </View>
    </View>
  );
}

/** Tytuł karty decyzji: sytuacja z silnika (gdzie jest piłka / kto ją ma) — podtytuł jej nie powtarza. */
export function tytulMomentu(mo: { typ: string; opis: string }): string {
  return mo.typ === "karny" ? `🎯 ${mo.opis}` : mo.typ === "sedzia" ? `🟨 ${mo.opis}` : mo.typ === "atak" ? `⚡ ${mo.opis} — co robisz?` : `🛡 ${mo.opis}`;
}

/** Kluczowy moment: opcje z szansami (z silnika) — wybór gracza rozgrywa następna minuta meczu. */
export function DecyzjaOczu({ s, m, onWybor }: { s: StanGry; m: MeczLive; onWybor: (r: Decyzja) => void }) {
  const o = m.oczy; const mo = o?.moment; if (!o || !mo) return null;
  const ryw = mo.rywal ? s.zawodnicy[mo.rywal] : undefined;
  return (
    <View testID="decyzja-oczu" style={{ marginTop: 6, padding: 10, borderRadius: 12, backgroundColor: "rgba(20,14,2,0.92)", borderWidth: 2, borderColor: "#ffd84d" }}>
      <Text style={{ color: "#ffd84d", fontWeight: "900", fontSize: 14, fontFamily: CZCIONKA }}>{tytulMomentu(mo)}</Text>
      {/* podtytuł: tylko minuta i rywal — sytuacja jest już w tytule (bez powtórzeń) */}
      <Text style={[st.maly, { marginBottom: 6 }]}>{mo.minTxt}{ryw ? ` · ${mo.typ === "karny" ? "bramkarz" : "rywal"}: ${ryw.nazwisko}` : ""}</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {mo.opcje.map((op) => (
          <Pressable key={op.rodzaj} testID={`decyzja-${op.rodzaj}`} onPress={() => onWybor(op.rodzaj)} style={{ flexGrow: 1, minWidth: 96, minHeight: 44, paddingVertical: 6, paddingHorizontal: 9, borderRadius: 10, backgroundColor: "rgba(255,255,255,0.07)", borderWidth: 1, borderColor: kolorSzansy(op.szansa, op.rodzaj, mo.typ) }}>
            <Text style={{ color: K.tekst, fontWeight: "900", fontSize: 13, fontFamily: CZCIONKA }}>{IKONA_DECYZJI[op.rodzaj]} {op.nazwa}</Text>
            <Text style={{ color: kolorSzansy(op.szansa, op.rodzaj, mo.typ), fontWeight: "800", fontSize: 12 }}>{op.rodzaj === "strzal" || mo.typ === "karny" ? "gol" : op.rodzaj === "symulacja" ? "karny" : mo.typ === "sedzia" ? "bez kartki" : "udane"} {proc(op.szansa)}</Text>
            <Text style={[st.maly, { fontSize: 10 }]} numberOfLines={2}>{op.opis}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

/** Ostatnie decyzje (wynik z silnika: szansa, skutek, nota przed → po) i głosy z ławki / od kolegów. */
export function DziennikOczu({ s, m, ile = 6 }: { s: StanGry; m: MeczLive; ile?: number }) {
  const o = m.oczy; if (!o) return null;
  const h = [...o.historia].reverse().slice(0, ile), g = [...(o.glosy ?? [])].reverse().slice(0, ile);
  const z = s.zawodnicy[o.id];
  return (
    <View>
      <Text style={st.naglowek}>👁 {z ? `${z.imie} ${z.nazwisko}` : "Zawodnik"} — decyzje</Text>
      {!h.length && <Text style={st.maly}>Jeszcze żadnej decyzji — piłka nie dotarła w kluczowym momencie.</Text>}
      {h.map((x, i) => (
        <Text key={i} style={{ color: x.sukces ? K.zielony : K.czerwony, fontSize: 12, marginVertical: 2, fontFamily: CZCIONKA }}>
          <Text style={{ color: K.szary, fontWeight: "800" }}>{x.minTxt} </Text>{IKONA_DECYZJI[x.rodzaj]} {NAZWA_DECYZJI[x.rodzaj]} ({proc(x.szansa)}) — {x.efekt}{x.auto ? " · auto" : ""} <Text style={{ color: K.szary }}>nota {dec(x.nota[0], 1)} → {dec(x.nota[1], 1)}</Text>
        </Text>
      ))}
      {g.length > 0 && <Text style={[st.naglowek, { marginTop: 8 }]}>🗣 Ławka i koledzy</Text>}
      {g.map((x, i) => (
        <Text key={i} style={{ color: x.rodzaj === "lawka" ? M.akcent : K.tekst, fontSize: 12, marginVertical: 2, fontFamily: CZCIONKA }}>
          <Text style={{ color: K.szary, fontWeight: "800" }}>{x.min} </Text>{x.rodzaj === "lawka" ? "📋" : "🗨"} <Text style={{ fontWeight: "800" }}>{x.kto}:</Text> „{x.tekst}”
        </Text>
      ))}
    </View>
  );
}

/** Najnowszy głos (podpowiedź / okrzyk) jako dymek pod obrazem meczu. */
export function OstatniGlos({ m }: { m: MeczLive }) {
  const g = m.oczy?.glosy?.[m.oczy.glosy.length - 1]; if (!g) return null;
  const minNum = parseInt(g.min, 10); if (Number.isFinite(minNum) && m.min - minNum > 3) return null;
  return (
    <View style={{ marginTop: 4, padding: 7, borderRadius: 10, backgroundColor: "rgba(0,0,0,0.55)", borderLeftWidth: 3, borderLeftColor: g.rodzaj === "lawka" ? M.akcent : K.niebieski }}>
      <Text style={{ color: K.tekst, fontSize: 12, fontFamily: CZCIONKA }}><Text style={{ fontWeight: "900" }}>{g.rodzaj === "lawka" ? "📋 " : "🗨 "}{g.kto}: </Text>„{g.tekst}”</Text>
    </View>
  );
}
