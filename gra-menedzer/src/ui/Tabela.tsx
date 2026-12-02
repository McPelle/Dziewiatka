import { strefyTabeli } from "../engine/sezon";
import { ProfilZawodnika } from "./ProfilZawodnika";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { silaKlubu, tabelaLigi } from "../engine/swiat";
import type { StanGry, Zawodnik } from "../engine/types";
import { BoiskoXI } from "./BoiskoXI";
import { Herb } from "./Herb";
import { LogoLigi } from "./LogoLigi";
import { WidokKlubu } from "./WidokKlubu";
import { K, st, web } from "./styl";
import { nazwaLigi } from "../data/nazwyLigOficjalne";

/** Szerokości kolumn tabeli — wspólne dla nagłówka i wierszy (herb 22 px + odstęp 6). */
const KOL = { nr: 30, herb: 28, ovr: 32, liczba: 26, br: 46, pkt: 30 };
type Widok = "tabela" | "strzelcy" | "asysty" | "konta" | "xi";
const WIDOKI: [Widok, string][] = [["tabela", "Tabela"], ["strzelcy", "Strzelcy"], ["asysty", "Asysty"], ["konta", "Czyste konta"], ["xi", "⭐ XI kolejki"]];

export function Tabela({ s }: { s: StanGry }) {
  const [poziom, setPoziom] = useState(s.kluby[s.mojKlub].poziom);
  const [widok, setWidok] = useState<Widok>("tabela");
  const [podglad, setPodglad] = useState<string | null>(null);
  const [profil, setProfil] = useState<string | null>(null);
  const [, setT] = useState(0);
  const [xiIdx, setXiIdx] = useState<number | null>(null);
  const liga = s.ligi[poziom - 1];
  const tabela = tabelaLigi(s, liga);
  const strefy = strefyTabeli(s, poziom, tabela.length);
  const wStrefie = (i: number, z: [number, number] | null) => !!z && i + 1 >= z[0] && i + 1 <= z[1];

  const zawodnicyLigi = (): Zawodnik[] =>
    liga.kluby.flatMap((kid) => s.kluby[kid].zawodnicy.map((id) => s.zawodnicy[id]));
  const ranking = (klucz: "gole" | "asysty" | "czysteKonta") =>
    zawodnicyLigi().filter((z) => z[klucz] > 0).sort((a, b) => b[klucz] - a[klucz] || b.mecze - a.mecze).slice(0, 20);

  return (
    <View style={st.ekran}>
      {/* wybór ligi — osobny pasek z logo ligi */}
      <View style={{ flexShrink: 0, backgroundColor: "rgba(0,0,0,0.25)", borderBottomWidth: 1, borderBottomColor: K.linia }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, flexShrink: 0, height: 58, minHeight: 58 }} contentContainerStyle={{ paddingHorizontal: 12, height: 58, gap: 8, alignItems: "center" }}>
          {s.ligi.map((l) => {
            const ak = l.poziom === poziom;
            return (
              <Pressable key={l.poziom} onPress={() => setPoziom(l.poziom)}
                style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, minHeight: 40, borderRadius: 12, borderWidth: 1, borderColor: ak ? K.akcent : K.linia, backgroundColor: ak ? "rgba(255,196,0,0.16)" : "rgba(255,255,255,0.04)" }}>
                <LogoLigi nazwa={l.nazwa} poziom={l.poziom} rozmiar={20} />
                <Text style={{ color: ak ? K.akcent : K.tekst, fontWeight: ak ? "900" : "700", fontSize: 13 }}>{nazwaLigi(l.nazwa)}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
      {/* widoki — zakładki z podkreśleniem (inny wygląd niż wybór ligi, nic się nie zlewa) */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, flexShrink: 0, height: 48, minHeight: 48, borderBottomWidth: 1, borderBottomColor: K.linia }} contentContainerStyle={{ paddingHorizontal: 8, alignItems: "stretch", height: 48 }}>
        {WIDOKI.map(([id, n]) => {
          const ak = widok === id;
          return (
            <Pressable key={id} onPress={() => setWidok(id)} style={{ height: 48, justifyContent: "center", paddingHorizontal: 12, borderBottomWidth: 3, borderBottomColor: ak ? K.akcent : "transparent" }}>
              <Text style={{ color: ak ? K.tekst : K.szary, fontWeight: ak ? "900" : "600", fontSize: 14, lineHeight: 20 }}>{n}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <ScrollView contentContainerStyle={{ paddingBottom: 30 }}>
        <View style={[st.wiersz, { gap: 10, paddingHorizontal: 14, paddingTop: 8 }]}>
          <LogoLigi nazwa={liga.nazwa} poziom={liga.poziom} rozmiar={34} />
          <Text style={[st.tytul, { fontSize: 17, flex: 1 }]}>{nazwaLigi(liga.nazwa)}</Text>
        </View>
        {widok === "xi" ? (
          (() => {
            const hist = s.xiHistoria ?? (s.xiKolejki ? [s.xiKolejki] : []);
            if (!hist.length) return <View style={st.karta}><Text style={st.naglowek}>⭐ Najlepsza jedenastka kolejki</Text><Text style={st.maly}>Rozegraj kolejkę — po niej wybierzemy XI kolejki Twojej ligi.</Text></View>;
            const idx = xiIdx == null ? hist.length - 1 : Math.max(0, Math.min(hist.length - 1, xiIdx));
            const xi = hist[idx];
            return (
              <View style={st.karta}>
                <View style={[st.wiersz, { justifyContent: "space-between", marginBottom: 8 }]}>
                  <Pressable disabled={idx <= 0} onPress={() => setXiIdx(idx - 1)} style={[st.przyciskMaly, st.przyciskIkona, { opacity: idx <= 0 ? 0.3 : 1 }]}><Text style={st.przyciskMalyTekst}>◀</Text></Pressable>
                  <View style={{ alignItems: "center" }}>
                    <Text style={st.naglowek}>⭐ XI kolejki {xi.kolejka}</Text>
                    <Text style={st.maly}>{xi.liga} · 4-4-2 · {idx + 1}/{hist.length}</Text>
                  </View>
                  <Pressable disabled={idx >= hist.length - 1} onPress={() => setXiIdx(idx + 1)} style={[st.przyciskMaly, st.przyciskIkona, { opacity: idx >= hist.length - 1 ? 0.3 : 1 }]}><Text style={st.przyciskMalyTekst}>▶</Text></Pressable>
                </View>
                <BoiskoXI gracze={xi.gracze} mojaNazwa={s.kluby[s.mojKlub].nazwa} />
                <Text style={[st.maly, { marginTop: 10 }]}>Ocena 1–10 za mecz; najlepsi na pozycji tworzą jedenastkę kolejki. Twoi zawodnicy mają białą obwódkę. ◀▶ przegląda kolejki.</Text>
              </View>
            );
          })()
        ) : widok === "tabela" ? (
          <>
            <View style={[st.karta, { paddingHorizontal: 8 }]}>
              <View style={[st.wiersz, { paddingBottom: 6 }]}>
                <Text style={[st.maly, { width: KOL.nr }]}>#</Text>
                <Text style={[st.maly, { flex: 1, marginLeft: KOL.herb }]}>Drużyna</Text>
                <Text style={[st.maly, { width: KOL.ovr, textAlign: "center" }]}>OVR</Text>
                {["M", "W", "R", "P"].map((h) => (
                  <Text key={h} style={[st.maly, { width: KOL.liczba, textAlign: "center" }]}>{h}</Text>
                ))}
                <Text style={[st.maly, { width: KOL.br, textAlign: "center" }]}>Br</Text>
                <Text style={[st.maly, { width: KOL.pkt, textAlign: "center" }]}>Pkt</Text>
              </View>
              {tabela.map((w, i) => {
                const k = s.kluby[w.klubId];
                const moj = w.klubId === s.mojKlub;
                const kolor = i < strefy.awans ? K.zielony : i >= tabela.length - strefy.spadek ? K.czerwony : wStrefie(i, strefy.barazA) ? "#7fd0ff" : wStrefie(i, strefy.barazU) ? "#ffb347" : "transparent";
                return (
                  <Pressable key={w.klubId} onPress={() => setPodglad(w.klubId)} style={[st.wiersz, { paddingVertical: 7, marginVertical: 1.5, borderRadius: 10, backgroundColor: moj ? "rgba(255,206,71,0.12)" : i % 2 ? "rgba(255,255,255,0.025)" : "transparent" },
                    web(moj ? { backgroundImage: "linear-gradient(90deg, rgba(255,206,71,0.28), rgba(255,206,71,0.06))", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.18), 0 0 14px rgba(255,206,71,0.25)" } : { boxShadow: "inset 0 1px 0 rgba(255,255,255,0.03)" })]}>
                    <View style={[{ width: KOL.nr - 6, height: 24, borderRadius: 7, alignItems: "center", justifyContent: "center", marginRight: 6, backgroundColor: kolor === "transparent" ? "rgba(255,255,255,0.06)" : kolor },
                      web({ backgroundImage: kolor === K.zielony ? "linear-gradient(180deg,#6ff0a4,#1f9a52)" : kolor === K.czerwony ? "linear-gradient(180deg,#ff8a93,#c22b38)" : kolor === "#7fd0ff" ? "linear-gradient(180deg,#a9e2ff,#3a8fc7)" : kolor === "#ffb347" ? "linear-gradient(180deg,#ffd08a,#d9822b)" : "linear-gradient(180deg,rgba(255,255,255,0.12),rgba(255,255,255,0.03))", boxShadow: "0 2px 0 rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.35)" })]}>
                      <Text style={{ color: kolor === "transparent" ? K.tekst : "#08130c", fontWeight: "900", fontSize: 12 }}>{i + 1}</Text>
                    </View>
                    <Herb klub={k} rozmiar={22} />
                    <Text numberOfLines={1} style={[st.tekst, { flex: 1, marginLeft: KOL.herb - 22, fontWeight: moj ? "800" : "400", fontSize: 14 }]}>{k.nazwa}{k.karaPunktowa ? ` (−${k.karaPunktowa} pkt)` : ""}</Text>
                    <Text style={{ width: KOL.ovr, textAlign: "center", color: K.akcent, fontWeight: "800", fontSize: 12.5 }}>{silaKlubu(s, w.klubId).toFixed(0)}</Text>
                    {[w.m, w.w, w.r, w.p].map((x, j) => (
                      <Text key={j} style={[st.maly, { width: KOL.liczba, textAlign: "center" }]}>{x}</Text>
                    ))}
                    <Text style={[st.maly, { width: KOL.br, textAlign: "center" }]}>{w.bz}:{w.bs}</Text>
                    <Text style={[st.tekst, { width: KOL.pkt, textAlign: "center", fontWeight: "900", color: moj ? K.akcent : K.tekst, fontSize: 15 }, web({ textShadow: "0 1px 4px rgba(0,0,0,0.6)" })]}>{w.pkt}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={[st.maly, { marginHorizontal: 12, marginTop: 8 }]}>{[
              strefy.awans ? `Zielone: awans bezpośredni (${strefy.awans})` : "",
              strefy.barazA ? `niebieskie: baraż o awans (${strefy.barazA[0] === strefy.barazA[1] ? strefy.barazA[0] : `${strefy.barazA[0]}–${strefy.barazA[1]}`}. miejsce)` : "",
              strefy.barazU ? `pomarańczowe: baraż o utrzymanie — dwumecz z ${s.ligi[poziom] ? `drużyną z niższej ligi (${nazwaLigi(s.ligi[poziom].nazwa)})` : "drużyną z niższej ligi"} (${strefy.barazU[0] === strefy.barazU[1] ? strefy.barazU[0] : `${strefy.barazU[0]}–${strefy.barazU[1]}`}.)` : "",
              strefy.spadek ? `czerwone: spadek (${strefy.spadek}${poziom === 4 && /3\.? ?Liga/i.test(liga.nazwa) ? " bazowo — liczba zależy od spadkowiczów z II ligi, wg uchwały PZPN VI/85" : ""})` : "",
            ].filter(Boolean).join(" · ")}</Text>
            <View style={st.karta}>
              <Text style={st.naglowek}>Najlepsza obrona</Text>
              {[...tabela].sort((a, b) => a.bs - b.bs).slice(0, 3).map((w, i) => (
                <Text key={w.klubId} style={st.maly}>{i + 1}. {s.kluby[w.klubId].nazwa} — straconych bramek: {w.bs}</Text>
              ))}
            </View>
          </>
        ) : (
          <View style={st.karta}>
            <Text style={st.naglowek}>
              {widok === "strzelcy" ? "Król strzelców" : widok === "asysty" ? "Król asyst" : "Czyste konta (bramkarze)"} — {nazwaLigi(liga.nazwa)}
            </Text>
            {(() => {
              const klucz = widok === "strzelcy" ? "gole" : widok === "asysty" ? "asysty" : "czysteKonta";
              const lista = ranking(klucz as "gole" | "asysty" | "czysteKonta");
              if (!lista.length) return <Text style={st.maly}>Brak danych — rozegraj kilka kolejek.</Text>;
              return lista.map((z, i) => (
                <Pressable key={z.id} onPress={() => setProfil(z.id)} style={[st.wiersz, { paddingVertical: 6, minHeight: 44, borderTopWidth: i ? 1 : 0, borderTopColor: K.linia }]}>
                  <Text style={[st.maly, { width: 24 }]}>{i + 1}.</Text>
                  {z.klubId && s.kluby[z.klubId] ? <Herb klub={s.kluby[z.klubId]} rozmiar={18} /> : null}
                  <View style={{ flex: 1, marginLeft: 6 }}>
                    <Text numberOfLines={1} style={[st.tekst, { fontSize: 14, fontWeight: z.klubId === s.mojKlub ? "800" : "400" }]}>{z.imie} {z.nazwisko}</Text>
                    <Text style={st.maly} numberOfLines={1}>{z.klubId ? s.kluby[z.klubId]?.nazwa ?? "" : ""}</Text>
                  </View>
                  <Text style={{ color: K.akcent, fontSize: 18, fontWeight: "900", width: 36, textAlign: "right" }}>
                    {widok === "strzelcy" ? z.gole : widok === "asysty" ? z.asysty : z.czysteKonta}
                  </Text>
                </Pressable>
              ));
            })()}
          </View>
        )}
      </ScrollView>
      <WidokKlubu s={s} klubId={podglad} onClose={() => setPodglad(null)} odswiez={() => setT((x) => x + 1)} />
      <ProfilZawodnika s={s} zawodnikId={profil} onClose={() => setProfil(null)} odswiez={() => setT((x) => x + 1)} />
    </View>
  );
}
