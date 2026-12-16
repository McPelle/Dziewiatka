// Smaczki (łatka 2.0.6) — Galeria Sław i okolica klubu: członkowie galerii, rekordy klubu, piłkarz miesiąca kibiców,
// lokalne plebiscyty, lokalne media i kalendarz wydarzeń w mieście. Ten sam ekran w hubie „Więcej” menedżera i w zakładce
// „Świat” kariery zawodnika (tam na kopii stanu). Dane wyłącznie z engine/smaczki (widokKlubuS).
import { ScrollView, Text, View } from "react-native";
import type { StanGry } from "../../engine/types";
import { widokKlubuS } from "../../engine/smaczki";
import { PustyStan, Sekcja, WierszDanych } from "../komponenty";
import { st } from "../styl";

const KAT: Record<string, string> = { legenda: "Legenda", wychowanek: "Wychowanek", snajper: "Snajper", kapitan: "Kapitan", zasluzony: "Zasłużony", trener: "Trener" };
const dataTxt = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;

export function GaleriaKlubu({ s, klubId }: { s: StanGry; klubId?: string }) {
  const kid = klubId ?? s.mojKlub; const k = s.kluby[kid];
  const w = widokKlubuS(s, kid);
  if (!k) return <PustyStan ikona="🌟" tytul="Brak klubu" />;
  const gal = w.ks?.galeria ?? [];
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 40 }}>
      <Sekcja tytul={`Galeria Sław — ${k.nazwa}`} ikona="🌟">
        {gal.length ? gal.map((g, i) => (
          <View key={g.id} style={{ marginTop: i ? 8 : 0, paddingTop: i ? 8 : 0, borderTopWidth: i ? 1 : 0, borderTopColor: "rgba(255,255,255,0.08)" }}>
            <Text style={[st.tekst, { fontWeight: "800" }]}>{g.imie} {g.nazwisko} · {KAT[g.kategoria] ?? g.kategoria}</Text>
            <Text style={st.maly}>{g.lata} · {g.opis}</Text>
            <Text style={st.maly}>W galerii od sezonu {g.sezon}/{String((g.sezon + 1) % 100).padStart(2, "0")}</Text>
          </View>
        )) : <Text style={st.maly}>Galeria jest jeszcze pusta. Zawodnik z 250 meczami albo 90 golami w barwach klubu (wychowanek — 180 meczów) trafi tu po zakończeniu sezonu.</Text>}
      </Sekcja>
      <Sekcja tytul="Rekordy klubu" ikona="📈">
        {w.ks?.rekordy.length ? w.ks.rekordy.map((r, i) => <WierszDanych key={r.kod} pierwszy={i === 0} etyk={r.opis} wart={`${r.wartosc} — ${r.kto}`} />) : <Text style={st.maly}>Rekordy zapiszą się po pierwszym tygodniu gry.</Text>}
      </Sekcja>
      {w.ks?.pilkarzMiesiaca.length ? (
        <Sekcja tytul="Piłkarz miesiąca kibiców" ikona="👍">
          {w.ks.pilkarzMiesiaca.slice(0, 10).map((p, i) => <WierszDanych key={p.m} pierwszy={i === 0} etyk={`${p.m.slice(5)}.${p.m.slice(0, 4)}`} wart={`${p.kto} (${p.glosy} głosów)`} />)}
        </Sekcja>
      ) : null}
      {w.plebiscyty.length ? (
        <Sekcja tytul="Plebiscyty lokalnej prasy" ikona="🗳">
          {w.plebiscyty.slice(-3).reverse().map((p) => (
            <View key={`${p.nazwa}${p.rok}`} style={{ marginTop: 6 }}>
              <Text style={[st.tekst, { fontWeight: "800" }]}>{p.nazwa} — {p.organizator}</Text>
              <Text style={st.maly}>Obszar: {p.obszar}</Text>
              {p.kategorie.map((kat) => <Text key={kat.kategoria} style={st.maly}>• {kat.kategoria}: {kat.lista.slice(0, 3).map((x, i) => `${i + 1}. ${x.kto} (${x.klub}, ${x.glosy} gł.)`).join(" · ") || "—"}</Text>)}
            </View>
          ))}
        </Sekcja>
      ) : null}
      {w.media ? (
        <Sekcja tytul="Media w okolicy" ikona="📰">
          <WierszDanych pierwszy etyk="Gazeta" wart={w.media.gazeta} />
          <WierszDanych etyk="Kibice w sieci" wart={w.media.fanpage} />
          <WierszDanych etyk="Radio" wart={w.media.radio} />
          <WierszDanych etyk="Portal" wart={w.media.portal} />
        </Sekcja>
      ) : null}
      {w.ks?.kalendarz?.lista.length ? (
        <Sekcja tytul="Kalendarz miasta" ikona="🎪">
          {w.ks.kalendarz.lista.map((e, i) => <WierszDanych key={e.id} pierwszy={i === 0} etyk={dataTxt(e.iso)} wart={`${e.nazwa}${e.dni > 1 ? ` (${e.dni} dni)` : ""}`} />)}
        </Sekcja>
      ) : null}
    </ScrollView>
  );
}
