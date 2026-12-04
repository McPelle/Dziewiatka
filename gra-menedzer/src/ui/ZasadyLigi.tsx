// Zasady ligi 2026/27 pod tabelą: awans, spadek (także spadki zależne), ścieżka baraży, kolejność przy równej liczbie punktów,
// rezerwy, wycofanie, walkower, licencja, nagrody — opisane naturalnie, bez źródeł (generatorAwansowSpadkow). Rozwijane.
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { StanGry } from "../engine/types";
import { przepisyLigi, type EtapBarazu } from "../engine/generatorAwansowSpadkow";
import { dziennikBarazy, terminyBarazy } from "../engine/generatorAwansowSpadkow/wydarzenia";
import { dateKolejki, kalendarzSzczebla } from "../engine/kalendarz";
import { ileKolejek, strefyTabeli } from "../engine/sezon";
import { Ikona } from "./Ikona";
import { K, st } from "./styl";
import { M } from "./motyw";

const FORMAT: Record<EtapBarazu["format"], string> = { mecz: "1 mecz", dwumecz: "dwumecz", turniej: "turniej" };

function Sciezka({ tytul, etapy, kolor }: { tytul: string; etapy: EtapBarazu[]; kolor: string }) {
  if (!etapy.length) return null;
  return (
    <View style={{ marginTop: 8 }}>
      <Text style={[st.maly, { fontWeight: "800", color: kolor }]}>{tytul}</Text>
      {etapy.map((e, i) => (
        <View key={i} style={{ flexDirection: "row", gap: 8, marginTop: 6 }}>
          <View style={{ alignItems: "center", width: 16 }}>
            <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: kolor }} />
            {i < etapy.length - 1 ? <View style={{ width: 2, flex: 1, backgroundColor: kolor, opacity: 0.5, marginTop: 2 }} /> : null}
          </View>
          <View style={{ flex: 1, minWidth: 0, paddingBottom: 4 }}>
            <Text style={[st.tekst, { fontSize: 13, fontWeight: "700" }]}>{e.etap} · {FORMAT[e.format]}</Text>
            <Text style={[st.maly, { fontSize: 12 }]}>{e.uczestnicy}</Text>
            <Text style={[st.maly, { fontSize: 11.5 }]}>Gospodarz: {e.gospodarz} · remis: {e.remis}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

/** Wpisy do kalendarza: etapy baraży ligi gracza (po ostatniej kolejce) i jego mecze barażowe na żywo z wynikiem
 *  (dogrywka, rzuty karne). Hak w KalendarzMiesiac. */
export function wpisyBarazyKalendarz(s: StanGry): { data: Date; ikona: string; tekst: string }[] {
  const k = s.kluby[s.mojKlub]; const liga = k ? s.ligi[k.poziom - 1] : undefined; if (!liga) return [];
  let p: ReturnType<typeof przepisyLigi>; try { p = przepisyLigi(s, liga.poziom); } catch { return []; }
  const n = ileKolejek(s); const ost = dateKolejki(s.sezon, n, Math.max(0, liga.terminarz.length - 1), kalendarzSzczebla(liga.nazwa, liga.poziom));
  const out = [...terminyBarazy(ost, p.baraze.oAwans).map((x) => ({ ...x, ikona: "⚔️", tekst: `Baraże o awans: ${x.tekst}` })),
    ...terminyBarazy(ost, p.baraze.oUtrzymanie).map((x) => ({ ...x, ikona: "🛡", tekst: `Baraż o utrzymanie: ${x.tekst}` }))];
  const b = s.barazeGracza?.sezon === s.sezon ? s.barazeGracza : null;
  if (b) b.mecze.forEach((m, i) => { const d = new Date(ost); d.setDate(d.getDate() + 4 + i * 3);
    out.push({ data: d, ikona: "🔥", tekst: `${b.nazwa} — ${m.runda}${m.noga ? ` (${m.noga}. mecz)` : ""}: ${s.kluby[m.dom]?.nazwa ?? m.dom} — ${s.kluby[m.gosc]?.nazwa ?? m.gosc}${m.wynik ? ` ${m.wynik}` : " (na żywo z pulpitu)"}` }); });
  return out;
}

function DziennikBarazy({ s }: { s: StanGry }) {
  const nazwy = new Set(s.ligi.map((l) => l.nazwa));
  const d = dziennikBarazy(s).filter((x) => nazwy.has(x.liga) || x.gracza).slice(-12);
  if (!d.length) return null;
  return (
    <View style={{ marginTop: 8 }}>
      <Text style={[st.maly, { fontWeight: "800", color: K.tekst }]}>Baraże {d[0].sezon}/{String((d[0].sezon + 1) % 100).padStart(2, "0")} — wyniki</Text>
      {d.map((x, i) => (
        <Text key={i} style={[st.maly, { fontSize: 12, marginTop: 2, color: x.gracza ? M.akcent : undefined }]}>
          {x.karne ? "🎯 " : x.dogrywka ? "⏱ " : "• "}{x.dom} — {x.gosc}: {x.wynik} → {x.zwyciezca} <Text style={{ color: K.szary }}>({x.liga}, {x.etap})</Text>
        </Text>
      ))}
      <Text style={[st.maly, { fontSize: 11, color: K.szary, marginTop: 2 }]}>⏱ po dogrywce · 🎯 po rzutach karnych</Text>
    </View>
  );
}

/** „Przy obecnym układzie tabel” — te same liczby co kolory stref tabeli (prognoza spadków zależnych z tabel lig wyżej). */
function TerazWTabeli({ s, poziom }: { s: StanGry; poziom: number }) {
  const liga = s.ligi[poziom - 1]; if (!liga || poziom < 4) return null;
  let z: ReturnType<typeof strefyTabeli>; try { z = strefyTabeli(s, poziom, liga.kluby.length); } catch { return null; }
  const czesci: string[] = [];
  if (z.awans) czesci.push(`awans bezpośredni: ${z.awans}${z.dodatkoweAwanse ? ` (w tym ${z.dodatkoweAwanse} dodatkowo — z ligi wyżej spada mniej drużyn z okręgu)` : ""}`);
  if (z.barazA) czesci.push(`baraż o awans: ${z.barazA[0] === z.barazA[1] ? `${z.barazA[0]}.` : `${z.barazA[0]}.–${z.barazA[1]}.`} miejsce`);
  if (poziom < s.ligi.length) czesci.push(`spadek: ${z.spadek}${z.spadekMin != null && z.spadek !== z.spadekMin ? ` (bazowo ${z.spadekMin}; ${z.spadek > z.spadekMin ? "więcej" : "mniej"} przez spadki i awanse w ligach wyżej)` : ""}`);
  if (!czesci.length) return null;
  return (
    <View style={{ marginTop: 8 }}>
      <Text style={[st.maly, { fontWeight: "800", color: K.tekst }]}>Przy obecnym układzie tabel</Text>
      <Text style={[st.maly, { fontSize: 12.5, marginTop: 2 }]}>• {czesci.join(" · ")}. Ostateczna liczba zależy jeszcze od baraży.</Text>
    </View>
  );
}

export function ZasadyLigi({ s, poziom }: { s: StanGry; poziom: number }) {
  const [otwarte, setOtwarte] = useState(false);
  let p: ReturnType<typeof przepisyLigi>;
  try { p = przepisyLigi(s, poziom); } catch { return null; }
  const Akapit = ({ t, w }: { t: string; w: string[] }) => !w.length ? null : (
    <View style={{ marginTop: 8 }}>
      <Text style={[st.maly, { fontWeight: "800", color: K.tekst }]}>{t}</Text>
      {w.map((x, i) => <Text key={i} style={[st.maly, { fontSize: 12.5, marginTop: 2 }]}>• {x}</Text>)}
    </View>
  );
  return (
    <View style={st.karta}>
      <Pressable onPress={() => setOtwarte((x) => !x)} accessibilityRole="button" accessibilityLabel="Zasady ligi" style={{ flexDirection: "row", alignItems: "center", gap: 8, minHeight: 40 }}>
        <Ikona nazwa="dokument" rozmiar={20} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={st.naglowek}>Zasady ligi 2026/27</Text>
          <Text style={[st.maly, { fontSize: 11.5 }]} numberOfLines={1}>{p.organizator} · {p.liczebnosc}</Text>
        </View>
        <Text style={{ color: M.akcent, fontWeight: "900", fontSize: 16 }}>{otwarte ? "▲" : "▼"}</Text>
      </Pressable>
      <Akapit t="Awans" w={p.awans} />
      <Akapit t="Spadek" w={p.spadek} />
      <TerazWTabeli s={s} poziom={poziom} />
      {otwarte ? (
        <>
          <Sciezka tytul="Ścieżka baraży o awans" etapy={p.baraze.oAwans} kolor="#7fd0ff" />
          <Sciezka tytul="Baraż o utrzymanie" etapy={p.baraze.oUtrzymanie} kolor="#ffb347" />
          <DziennikBarazy s={s} />
          <Akapit t="Równa liczba punktów — decydują kolejno" w={p.kryteria.map((k, i) => `${i + 1}) ${k}`)} />
          <Akapit t="Licencja i uzupełnianie lig" w={[p.inne.licencja, p.inne.uzupelnianie]} />
          <Akapit t="Rezerwy, wycofanie, walkower, kary" w={[p.inne.rezerwy, p.inne.wycofanie, p.inne.walkower, p.inne.kary]} />
          <Akapit t="Nagrody" w={p.nagrody} />
        </>
      ) : (
        <Text style={[st.maly, { fontSize: 11.5, marginTop: 6 }]}>Dotknij nagłówka: ścieżka baraży, wyniki baraży, kolejność przy równej liczbie punktów, licencje i nagrody.</Text>
      )}
    </View>
  );
}
