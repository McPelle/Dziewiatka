// Raport meczu z perspektywy zawodnika (2.0.0): tablica wyniku, nota 1–10 z opisem, minuty, gole, asysty, kartki, rola.
// Dwa mecze jednego dnia (runda pucharu podokręgowego w ramach kolejki) — dwa bloki jeden pod drugim.
import { Pressable, Text, View } from "react-native";
import type { Klub, StanGry } from "../../engine/types";
import { derbyMeczu, protokolMeczu, type MeczZawodnika, type RaportDnia } from "../../engine/karieraZawodnika";
import { Relacja } from "../mecz/Relacja"; // ta sama relacja meczu co u menedżera: zdarzenia, oceny, sędziowie
import { TablicaMeczu } from "../ds/ekranyGry";
import { Herb } from "../Herb";
import { SiatkaKafli } from "../komponenty";
import { CZCIONKA, K, st, web } from "../styl";
import { ODST } from "../ds/tokeny";
import { NAZWA_DECYZJI, type Decyzja } from "../../engine/silnikSymulacja/decyzje";
import { ArkuszEkranu } from "../ds/arkusz";
import { RozbicieNoty } from "../mecz/RozbicieNoty"; // P46: plusy i minusy noty
import { StatystykiMeczu } from "../mecz/StatystykiMeczu"; // P44
import { TytulSekcji } from "../ds/ekrany";
import { rozbicieMeczuZawodnika } from "../../engine/rozbicieNoty";
import { mojZawodnik } from "../../engine/karieraZawodnika/wspolne";

export const ROLA_MECZU: Record<MeczZawodnika["rola"], string> = {
  XI: "Pierwszy skład", zLawki: "Wejście z ławki", lawka: "Cały mecz na ławce", pozaKadra: "Poza kadrą meczową", niedostepny: "Niedostępny (uraz lub pauza)",
};
export const kolorNoty = (n: number | null) => n == null ? K.szary : n >= 8 ? "#2fe0c8" : n >= 6.5 ? "#3fd47f" : n >= 5 ? "#ffce47" : "#ff6470";
const PL = (x: number) => (Math.round(x * 10) / 10).toFixed(1).replace(".", ",");

/** Herb rywala po nazwie (świat gry), w ostateczności herb generowany z nazwy. */
export function klubPoNazwie(s: StanGry, nazwa: string): Klub {
  for (const k of Object.values(s.kluby)) if (k?.nazwa === nazwa) return k;
  return { nazwa } as Klub;
}

export function BlokMeczu({ s, m }: { s: StanGry; m: MeczZawodnika }) {
  const moj = s.kluby[m.klubId] ?? s.kluby[s.mojKlub];
  const riv = klubPoNazwie(s, m.rywal);
  const [a, b] = m.wynik.split(":");
  const ja = { znak: <Herb klub={moj} rozmiar={52} />, nazwa: moj.nazwa, moj: true };
  const derby = derbyMeczu(s, m);
  const protokol = protokolMeczu(s, m);
  const on = { znak: <Herb klub={riv} rozmiar={52} />, nazwa: m.rywal };
  return (
    <View>
      <TablicaMeczu dom={m.dom ? ja : on} gosc={m.dom ? on : ja} wynik={m.dom ? [a, b] : [b, a]} wynikPodpis="KONIEC"
        nadtytul={m.rozgrywki} podtytul={`${m.data} · ${m.dom ? "u siebie" : "na wyjeździe"} · ${m.rezultat === "W" ? "zwycięstwo" : m.rezultat === "R" ? "remis" : "porażka"}${derby ? ` · ⚔ ${derby}` : ""}`} />
      <View style={[st.karta, { flexDirection: "row", alignItems: "center", gap: 14 }]}>
        <View accessibilityLabel={m.nota != null ? `Nota ${PL(m.nota)}` : "Bez noty"}
          style={{ width: 78, height: 78, borderRadius: 39, alignItems: "center", justifyContent: "center", borderWidth: 3, borderColor: kolorNoty(m.nota), backgroundColor: "rgba(0,0,0,0.3)", ...web({ boxShadow: `0 0 18px ${kolorNoty(m.nota)}55` }) }}>
          <Text style={{ color: kolorNoty(m.nota), fontSize: m.nota != null ? 28 : 18, fontWeight: "900", fontFamily: CZCIONKA }}>{m.nota != null ? PL(m.nota) : "—"}</Text>
          <Text style={{ color: K.szary, fontSize: 9.5, fontWeight: "900", letterSpacing: 1, fontFamily: CZCIONKA }}>NOTA</Text>
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={{ color: K.tekst, fontSize: 16, fontWeight: "900", fontFamily: CZCIONKA }}>{ROLA_MECZU[m.rola]}</Text>
          <Text style={[st.maly, { marginTop: 2 }]}>{m.nota != null ? `Ocena: ${m.opisNoty ?? ""}` : "Nie zagrałeś — bez noty."}</Text>
        </View>
      </View>
      <View style={{ marginHorizontal: ODST.m, marginTop: ODST.s }}>
        <SiatkaKafli kolumny={4} kafle={[
          { etykieta: "Minuty", wartosc: m.minuty },
          { etykieta: "Gole", wartosc: m.gole, kolor: m.gole ? "#3fd47f" : undefined },
          { etykieta: "Asysty", wartosc: m.asysty, kolor: m.asysty ? "#5aa9ff" : undefined },
          { etykieta: "Kartki", wartosc: m.kartki, kolor: m.kartki ? "#ffce47" : undefined },
        ]} />
      </View>
      {(() => { try { const r = rozbicieMeczuZawodnika(mojZawodnik(s), m); return r ? <View style={{ marginHorizontal: ODST.m, marginTop: ODST.s }}><RozbicieNoty r={r} /></View> : null; } catch { return null; } })()}
      {protokol ? <Relacja s={s} w={protokol} tytul="Protokół meczu" /> : null}
      {!protokol?.staty && m.staty ? <View style={[st.karta, { marginHorizontal: ODST.m, marginTop: ODST.s }]}><TytulSekcji wKarcie tytul="Statystyki meczu" /><StatystykiMeczu st={m.staty} /></View> : null /* P44: protokołu już nie ma w terminarzu — statystyki zapisane przy meczu */}
    </View>
  );
}

/** Okno raportu meczu (albo dwóch meczów jednego dnia). `raporty` — dni przewinięte przez „Do następnego meczu”. */
export function RaportMeczuZawodnika({ s, mecze, raport, przewinieto, onZamknij }: { s: StanGry; mecze: MeczZawodnika[]; raport?: RaportDnia | null; przewinieto?: number; onZamknij: () => void }) {
  const dwa = mecze.length > 1;
  return (
    <ArkuszEkranu widoczny onZamknij={onZamknij} wejscie="fade" wys="94%" kolumny={false} tytul={dwa ? "Dwa mecze jednego dnia" : "Raport meczu"} nadtytul="Kariera zawodnika" ikona="⚽">
            {przewinieto && przewinieto > 1 ? <Text style={[st.maly, { textAlign: "center", marginTop: 8 }]}>Przewinięto {przewinieto} dni do meczu.</Text> : null}
            {mecze.map((m, i) => (
              <View key={i} style={i ? { marginTop: ODST.l, borderTopWidth: 1, borderTopColor: K.linia, paddingTop: ODST.s } : undefined}>
                {dwa ? <Text style={[st.naglowek, { marginHorizontal: ODST.m, marginTop: ODST.s, marginBottom: 0 }]}>Mecz {i + 1} z {mecze.length}</Text> : null}
                <BlokMeczu s={s} m={m} />
              </View>
            ))}
            {/* 2.0.3: mecz z oczu zawodnika — decyzje (rozliczone przez silnik meczu) i rozmowy po meczu (generator rozmów) */}
            {mecze.filter((x) => x.zOczu && x.zOczu.decyzje > 0).map((x, i) => (
              <View key={`o${i}`} style={[st.karta, { marginHorizontal: 0 }]}>
                <Text style={st.naglowek}>👁 Twoje decyzje: {x.zOczu!.udane}/{x.zOczu!.decyzje} udanych</Text>
                {x.zOczu!.lista.map((d, j) => <Text key={j} style={[st.maly, { color: d.sukces ? K.zielony : K.czerwony, marginTop: 2 }]}>{d.min} · {NAZWA_DECYZJI[d.rodzaj as Decyzja] ?? d.rodzaj} ({Math.round(d.szansa * 100)}%) — {d.efekt}</Text>)}
              </View>
            ))}
            {([["🎙 Wywiad przy linii", raport?.wywiad], ["📰 Wywiad dla mediów", raport?.media], ["🩺 Gabinet fizjoterapii", raport?.fizjo]] as const).map(([tyt, linie]) => linie?.length ? (
              <View key={tyt} style={[st.karta, { marginHorizontal: 0 }]}>
                <Text style={st.naglowek}>{tyt}</Text>
                {linie.map((l, i) => <Text key={i} style={[st.maly, { color: K.tekst, marginTop: i ? 4 : 0 }]}><Text style={{ fontWeight: "800", color: l.kto === "zawodnik" ? K.zielony : K.tekst }}>{l.mowca}: </Text>{l.tekst}</Text>)}
              </View>
            ) : null)}
            {raport?.wpisy?.length ? (
              <View style={[st.karta, { marginHorizontal: 0 }]}>
                <Text style={st.naglowek}>{raport.tytul}</Text>
                {raport.wpisy.map((w, i) => <Text key={i} style={[st.maly, { color: K.tekst, marginTop: i ? 4 : 0 }]}>{w}</Text>)}
              </View>
            ) : null}
            <Pressable onPress={onZamknij} accessibilityRole="button" style={[st.przycisk, { marginHorizontal: 0 }]}><Text style={st.przyciskTekst}>Dalej ›</Text></Pressable>
    </ArkuszEkranu>
  );
}
