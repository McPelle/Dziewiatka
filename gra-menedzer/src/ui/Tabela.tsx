import { strefyTabeli } from "../engine/sezon";
import { nazwaWyswietlana } from "../data/aliasyNazwKlubow";
import { ProfilZawodnika } from "./ProfilZawodnika";
import { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { silaKlubu, tabelaLigi } from "../engine/swiat";
import type { StanGry, Zawodnik } from "../engine/types";
import { BoiskoXI } from "./BoiskoXI";
import { Herb } from "./Herb";
import { LogoLigi } from "./LogoLigi";
import { WidokKlubu } from "./WidokKlubu";
import { K, st, web } from "./styl";
import { M, akcentA } from "./motyw";
import { PlakietkaPoz, PustyStan } from "./komponenty";
import { TwarzZawodnika } from "./Twarz";
import { nazwaLigi } from "../data/nazwyLigOficjalne";
import { ZasadyLigi } from "./ZasadyLigi";
import { TabelaFairPlay } from "./TabelaFairPlay";
import { LigaWLiczbach } from "./statystykiLigowe/LigaWLiczbach"; // punkt 43
import { CeremoniaMistrza } from "./CeremoniaMistrza";
import { statyKlubowe } from "../engine/statyKlubowe";
import { kwalifikacjaEuropejska } from "../engine/europa";
import { KOLOR_STREFY, LegendaStref, NaglowekZakladki, type StrefaLegendy } from "./ds/ekrany";
import { strefaMiejsca } from "./WierszTabeli"; // Z16
import { useUklad, uklad, wg } from "./ds/responsywnosc";
import { wierszWirtualny } from "./ds/listaStopniowa";
import type { KatJun } from "../engine/types";
import { mojaLigaJun } from "../engine/ligaJuniorow";
import { TabelaJuniorow } from "./TabelaJuniorow"; // 2.1.10: kariera juniora — tabela jego ligi juniorów // P10: wiersze tabel i strzelców poza ekranem nie są układane

/** Szerokości kolumn tabeli — wspólne dla nagłówka i wierszy (herb 22 px + odstęp 6). */
const KOL = { nr: 30, herb: 28, ovr: 30, liczba: 24, br: 42, pkt: 30, rb: 34, forma: 56 };
type Widok = "tabela" | "strzelcy" | "asysty" | "konta" | "xi" | "fairplay" | "liczby";
const WIDOKI: [Widok, string][] = [["tabela", "Tabela"], ["strzelcy", "Strzelcy"], ["asysty", "Asysty"], ["konta", "Czyste konta"], ["xi", "⭐ XI kolejki"], ["fairplay", "Fair play"], ["liczby", "Liczby"]];

/** `juniorzy` (kariera zawodnika w U-17/U-19): pasek lig zaczyna się od ligi juniorów zawodnika i na niej otwiera (poziom 0). */
export function Tabela({ s, juniorzy, zawodnik }: { s: StanGry; juniorzy?: KatJun; zawodnik?: string }) {
  const ligaJun = juniorzy ? (() => { try { return mojaLigaJun(s, juniorzy); } catch { return undefined; } })() : undefined;
  const [poziom, setPoziom] = useState(ligaJun ? 0 : s.kluby[s.mojKlub].poziom);
  const [widok, setWidok] = useState<Widok>("tabela");
  const [podglad, setPodglad] = useState<string | null>(null);
  const [profil, setProfil] = useState<string | null>(null);
  const [, setT] = useState(0);
  const [xiIdx, setXiIdx] = useState<number | null>(null);
  const u = useUklad();
  const [pelna, setPelna] = useState(() => uklad().typ !== "telefon"); // widok kolumn: skrót (M, +/−, forma, pkt) albo pełny (OVR, W, R, P, bramki); tablet/komputer od razu pełna
  const wys = wg(u, { telefon: 7, tablet: 8, desktop: 9 }), herbW = wg(u, { telefon: 22, desktop: 26 });
  // pasek lig: od razu przewinięty do ligi wybranej (np. własnej IV ligi), żeby nie trzeba było jej szukać za Ekstraklasą
  const pasekLig = useRef<{ scrollTo: (o: { x: number; animated?: boolean }) => void } | null>(null), pozycjeLig = useRef<Record<number, number>>({}), przewinieto = useRef(false);
  useEffect(() => { const x = pozycjeLig.current[poziom]; if (x != null) pasekLig.current?.scrollTo({ x: Math.max(0, x - 12), animated: true }); }, [poziom]);
  const liga = s.ligi[Math.max(0, poziom - 1)];
  const tabela = tabelaLigi(s, liga);
  const strefy = strefyTabeli(s, poziom, tabela.length);
  // puchary europejskie z Ekstraklasy (engine/europa → lista dostępu UEFA): mistrz i wicemistrz — eliminacje LM, kolejne — LK
  // (zdobywca Pucharu Polski nieznany w trakcie sezonu — gdy wygra klub z czołówki, 3. miejsce przechodzi do LE)
  const euro = (i: number) => (poziom === 1 ? kwalifikacjaEuropejska(1, i + 1, false) : null);
  // Z16 (2.1.26): strefa miejsca z tej samej funkcji co skrócona tabela na pulpicie (WierszTabeli.strefaMiejsca) — z pominięciem
  // drużyn bez prawa awansu (rezerwy: strefa awansu i baraży przechodzi na kolejne drużyny); dotąd pełna tabela tego nie robiła
  const kolorStrefy = (i: number): string => { const z = strefaMiejsca(i, tabela.length, strefy);
    return z === "awans" || z === "spadek" ? KOLOR_STREFY[z]
    : euro(i) === "LM" ? KOLOR_STREFY.lm : euro(i) === "LE" ? KOLOR_STREFY.le : euro(i) === "LK" ? KOLOR_STREFY.lk
    : z ? KOLOR_STREFY[z] : "transparent"; };
  const zakres = (z: [number, number]) => (z[0] === z[1] ? `${z[0]}.` : `${z[0]}–${z[1]}.`);
  const legenda: StrefaLegendy[] = [
    ...(strefy.awans ? [{ kolor: KOLOR_STREFY.awans, tekst: `Awans · ${zakres([1, strefy.awans])}` }] : []),
    ...(poziom === 1 ? [{ kolor: KOLOR_STREFY.lm, tekst: "Liga Mistrzów (el.) · 1–2." }, { kolor: KOLOR_STREFY.lk, tekst: "Liga Konferencji (el.) · 3–4." }] : []),
    ...(strefy.barazA ? [{ kolor: KOLOR_STREFY.barazA, tekst: `Baraż o awans · ${zakres(strefy.barazA)}` }] : []),
    ...(strefy.barazU ? [{ kolor: KOLOR_STREFY.barazU, tekst: `Baraż o utrzymanie · ${zakres(strefy.barazU)}` }] : []),
    ...(strefy.spadek ? [{ kolor: KOLOR_STREFY.spadek, tekst: `Spadek · ${zakres([tabela.length - strefy.spadek + 1, tabela.length])}` }] : []),
  ];
  const mojeMiejsce = tabela.findIndex((w) => w.klubId === s.mojKlub);
  const rozegrane = liga.wyniki.filter((k) => k && k.length).length;

  const zawodnicyLigi = (): Zawodnik[] =>
    liga.kluby.flatMap((kid) => s.kluby[kid].zawodnicy.map((id) => s.zawodnicy[id]));
  const ranking = (klucz: "gole" | "asysty" | "czysteKonta") =>
    zawodnicyLigi().filter((z) => statyKlubowe(s, z)[klucz] > 0).sort((a, b) => statyKlubowe(s, b)[klucz] - statyKlubowe(s, a)[klucz] || statyKlubowe(s, b).mecze - statyKlubowe(s, a).mecze).slice(0, 20); // tylko dorobek w barwach klubu z tej ligi (audyt 2026 r6)

  return (
    <View style={st.ekran}>
      {/* wybór ligi — osobny pasek z logo ligi */}
      <View style={{ flexShrink: 0, backgroundColor: K.tlo, borderBottomWidth: 1, borderBottomColor: K.linia, zIndex: 2, ...web({ backgroundImage: "linear-gradient(rgba(0,0,0,0.25), rgba(0,0,0,0.25))" }) }}>{/* 2.1.12: pasek nieprzezroczysty — bez prześwitu innej tabeli za nagłówkiem */}
        <ScrollView ref={pasekLig as never} horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, flexShrink: 0, height: 58, minHeight: 58 }} contentContainerStyle={{ paddingHorizontal: 12, height: 58, gap: 8, alignItems: "center" }}>
          {ligaJun ? (
            <Pressable key="jun" onPress={() => setPoziom(0)} accessibilityRole="tab" accessibilityState={{ selected: poziom === 0 }} onLayout={(e) => { pozycjeLig.current[0] = e.nativeEvent.layout.x; }}
              style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, minHeight: 40, borderRadius: 12, borderWidth: 1, borderColor: poziom === 0 ? M.akcent : K.linia, backgroundColor: poziom === 0 ? "rgba(255,196,0,0.16)" : "rgba(255,255,255,0.04)" }}>
              <LogoLigi nazwa={ligaJun.nazwa} rozmiar={18} plakietka />
              <Text style={{ color: poziom === 0 ? M.akcent : K.tekst, fontWeight: poziom === 0 ? "900" : "700", fontSize: 13 }}>{ligaJun.nazwa}</Text>
            </Pressable>) : null}
          {s.ligi.map((l) => {
            const ak = l.poziom === poziom;
            return (
              <Pressable key={l.poziom} onPress={() => setPoziom(l.poziom)} accessibilityRole="tab" accessibilityState={{ selected: ak }} onLayout={(e) => { pozycjeLig.current[l.poziom] = e.nativeEvent.layout.x; if (l.poziom === poziom && !przewinieto.current) { przewinieto.current = true; pasekLig.current?.scrollTo({ x: Math.max(0, e.nativeEvent.layout.x - 12), animated: false }); } }}
                style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, minHeight: 40, borderRadius: 12, borderWidth: 1, borderColor: ak ? M.akcent : K.linia, backgroundColor: ak ? "rgba(255,196,0,0.16)" : "rgba(255,255,255,0.04)" }}>
                <LogoLigi nazwa={l.nazwa} poziom={l.poziom} rozmiar={16} plakietka />
                <Text style={{ color: ak ? M.akcent : K.tekst, fontWeight: ak ? "900" : "700", fontSize: 13 }}>{nazwaLigi(l.nazwa)}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
      {poziom === 0 && ligaJun ? <ScrollView contentContainerStyle={{ paddingBottom: 30 }}><TabelaJuniorow s={s} liga={ligaJun} zawodnik={zawodnik} /></ScrollView> : <>
      {/* widoki — zakładki z podkreśleniem (inny wygląd niż wybór ligi, nic się nie zlewa) */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, flexShrink: 0, height: 48, minHeight: 48, borderBottomWidth: 1, borderBottomColor: K.linia }} contentContainerStyle={{ paddingHorizontal: 8, alignItems: "stretch", height: 48 }}>
        {WIDOKI.map(([id, n]) => {
          const ak = widok === id;
          return (
            <Pressable key={id} onPress={() => setWidok(id)} accessibilityRole="tab" accessibilityState={{ selected: ak }} style={{ height: 48, justifyContent: "center", paddingHorizontal: 12, borderBottomWidth: 3, borderBottomColor: ak ? M.akcent : "transparent" }}>
              <Text style={{ color: ak ? K.tekst : K.szary, fontWeight: ak ? "900" : "600", fontSize: 14, lineHeight: 20 }}>{n}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <ScrollView contentContainerStyle={{ paddingBottom: 30 }}>
        {/* belka ligi (ds/ekrany → NaglowekZakladki): logo ligi, Twoje miejsce, punkty, strata do lidera, postęp sezonu */}
        <NaglowekZakladki znak={<View style={{ width: 48, height: 46, alignItems: "center", justifyContent: "center", overflow: "hidden" }}><LogoLigi nazwa={liga.nazwa} poziom={liga.poziom} rozmiar={36} znak maxSzer={46} plakietka /></View>}
          nadtytul={widok === "tabela" ? `Tabela · ${tabela.length} drużyn` : WIDOKI.find(([id]) => id === widok)?.[1].replace("⭐ ", "") ?? "Tabela"} tytul={nazwaLigi(liga.nazwa)}
          prawy={widok === "tabela" ? (
            <Pressable onPress={() => setPelna((x) => !x)} accessibilityRole="switch" accessibilityState={{ checked: pelna }} accessibilityLabel="Przełącz kolumny tabeli" style={[st.przyciskMaly, { minHeight: 44, justifyContent: "center", marginBottom: 0, paddingHorizontal: 10 }]}>
              <Text style={[st.przyciskMalyTekst, { fontSize: 12.5 }]}>{pelna ? "◧ Skrót" : "▦ Pełna"}</Text>
            </Pressable>) : undefined}
          statystyki={mojeMiejsce >= 0 ? [
            { e: "Miejsce", v: `${mojeMiejsce + 1}.`, kolor: kolorStrefy(mojeMiejsce) === "transparent" ? M.akcent : kolorStrefy(mojeMiejsce) },
            { e: "Punkty", v: tabela[mojeMiejsce].pkt },
            { e: mojeMiejsce === 0 ? "Przewaga" : "Do lidera", v: (() => { const d = mojeMiejsce === 0 ? tabela[0].pkt - (tabela[1]?.pkt ?? 0) : tabela[0].pkt - tabela[mojeMiejsce].pkt; return d ? (mojeMiejsce === 0 ? `+${d}` : `−${d}`) : "0"; })() },
            { e: "Kolejki", v: `${rozegrane}/${liga.terminarz.length}` },
          ] : [
            { e: "Lider", v: tabela[0] ? `${tabela[0].pkt} pkt` : "—", kolor: M.akcent },
            { e: "Drużyn", v: tabela.length },
            { e: "Kolejki", v: `${rozegrane}/${liga.terminarz.length}` },
          ]} />
        {widok === "liczby" ? (
          <LigaWLiczbach s={s} liga={liga} onZawodnik={setProfil} onKlub={setPodglad} />
        ) : widok === "fairplay" ? (
          <TabelaFairPlay s={s} liga={liga} onKlub={setPodglad} />
        ) : widok === "xi" ? (
          (() => {
            const hist = s.xiHistoria ?? (s.xiKolejki ? [s.xiKolejki] : []);
            if (!hist.length) return <View style={st.karta}><Text style={st.naglowek}>⭐ Najlepsza jedenastka kolejki</Text><PustyStan ikona="⭐" tytul="Jeszcze bez jedenastki kolejki" podpowiedz="Rozegraj kolejkę — po niej wybierzemy XI kolejki Twojej ligi." /></View>;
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
                <BoiskoXI s={s} gracze={xi.gracze} mojaNazwa={s.kluby[s.mojKlub].nazwa} />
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
                {pelna ? <>
                  <Text style={[st.maly, { width: KOL.ovr, textAlign: "center" }]}>OVR</Text>
                  {["M", "W", "R", "P"].map((h) => (
                    <Text key={h} style={[st.maly, { width: KOL.liczba, textAlign: "center" }]}>{h}</Text>
                  ))}
                  <Text style={[st.maly, { width: KOL.br, textAlign: "center" }]}>Br</Text>
                </> : <>
                  <Text style={[st.maly, { width: KOL.liczba, textAlign: "center" }]}>M</Text>
                  <Text style={[st.maly, { width: KOL.rb, textAlign: "center" }]}>+/−</Text>
                  <Text style={[st.maly, { width: KOL.forma, textAlign: "center" }]}>Forma</Text>
                </>}
                <Text style={[st.maly, { width: KOL.pkt, textAlign: "center" }]}>Pkt</Text>
              </View>
              {tabela.map((w, i) => {
                const k = s.kluby[w.klubId];
                const moj = w.klubId === s.mojKlub;
                const kolor = kolorStrefy(i);
                return (
                  <Pressable key={w.klubId} onPress={() => setPodglad(w.klubId)} accessibilityRole="button" accessibilityLabel={`${i + 1}. ${nazwaWyswietlana(k.nazwa)}, ${w.pkt} pkt`} style={[wierszWirtualny(44), st.wiersz, { paddingVertical: wys, minHeight: 40, marginVertical: 1.5, borderRadius: 10, borderLeftWidth: 3, borderLeftColor: kolor, paddingLeft: 2, backgroundColor: moj ? akcentA(0.12) : i % 2 ? "rgba(255,255,255,0.025)" : "transparent" },
                    web(moj ? { backgroundImage: ("linear-gradient(90deg, " + akcentA(0.28) + ", " + akcentA(0.06) + ")"), boxShadow: ("inset 0 1px 0 rgba(255,255,255,0.18), 0 0 14px " + akcentA(0.25)) } : { boxShadow: "inset 0 1px 0 rgba(255,255,255,0.03)" })]}>
                    <View style={[{ width: KOL.nr - 6, height: 24, borderRadius: 7, alignItems: "center", justifyContent: "center", marginRight: 6, backgroundColor: kolor === "transparent" ? "rgba(255,255,255,0.06)" : kolor },
                      web({ backgroundImage: kolor === "transparent" ? "linear-gradient(180deg,rgba(255,255,255,0.12),rgba(255,255,255,0.03))" : `linear-gradient(180deg, rgba(255,255,255,0.35), rgba(255,255,255,0) 60%), linear-gradient(180deg, ${kolor}, ${kolor})`, boxShadow: "0 2px 0 rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.35)" })]}>
                      <Text style={{ color: kolor === "transparent" ? K.tekst : "#08130c", fontWeight: "900", fontSize: 12 }}>{i + 1}</Text>
                    </View>
                    <Herb klub={k} rozmiar={herbW} />
                    <Text numberOfLines={3} /* Z8: 320 px — „Bruk-Bet Termalica Nieciecza” w 3 liniach */ style={[st.tekst, { flex: 1, minWidth: 0, marginLeft: Math.max(6, KOL.herb - 22), fontWeight: moj ? "800" : "500", fontSize: k.nazwa.length > 20 ? 12.5 : k.nazwa.length > 15 ? 13.5 : 14, lineHeight: k.nazwa.length > 15 ? 16 : undefined }]}>{nazwaWyswietlana(k.nazwa)}{k.karaPunktowa ? ` (−${k.karaPunktowa} pkt)` : ""}{k.wycofanaZRozgrywek != null ? " (wycofana)" : ""}</Text>
                    {pelna ? <>
                      <Text style={{ width: KOL.ovr, textAlign: "center", color: M.akcent, fontWeight: "800", fontSize: 12.5 }}>{silaKlubu(s, w.klubId).toFixed(0)}</Text>
                      {[w.m, w.w, w.r, w.p].map((x, j) => (
                        <Text key={j} style={[st.maly, { width: KOL.liczba, textAlign: "center" }]}>{x}</Text>
                      ))}
                      <Text style={[st.maly, { width: KOL.br, textAlign: "center" }]}>{w.bz}:{w.bs}</Text>
                    </> : <>
                      <Text style={[st.maly, { width: KOL.liczba, textAlign: "center" }]}>{w.m}</Text>
                      <Text style={[st.maly, { width: KOL.rb, textAlign: "center", fontWeight: "700", color: w.bz - w.bs > 0 ? K.zielony : w.bz - w.bs < 0 ? K.czerwony : K.szary }]}>{w.bz - w.bs > 0 ? "+" : ""}{w.bz - w.bs}</Text>
                      <View style={{ width: KOL.forma, flexDirection: "row", justifyContent: "center", gap: 2 }}>
                        {Array.from({ length: 5 }, (_, j) => { const r = w.forma.slice(-5)[j]; return <View key={j} style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: !r ? "rgba(255,255,255,0.12)" : r === "W" || r === "Z" ? K.zielony : r === "P" ? K.czerwony : "#8a9bb0" }} />; })}
                      </View>
                    </>}
                    <Text style={[st.tekst, { width: KOL.pkt, textAlign: "center", fontWeight: "900", color: moj ? M.akcent : K.tekst, fontSize: 15 }, web({ textShadow: "0 1px 4px rgba(0,0,0,0.6)" })]}>{w.pkt}</Text>
                  </Pressable>
                );
              })}
            </View>
            <LegendaStref strefy={legenda} />
            {(strefy.barazU || (strefy.spadek && poziom === 4 && /3\.? ?Liga/i.test(liga.nazwa))) ? <Text style={[st.maly, { marginHorizontal: 12, marginTop: 6, fontSize: 12 }]}>{[
              strefy.barazU ? `Baraż o utrzymanie z ${s.ligi[poziom] ? `drużyną z niższej ligi (${nazwaLigi(s.ligi[poziom].nazwa)})` : "drużyną z niższej ligi"}.` : "",
              strefy.spadek && poziom === 4 && /3\.? ?Liga/i.test(liga.nazwa) ? `Spadek: ${strefy.spadek} bazowo — rośnie o spadkowiczów z 2. Ligi z województw tej grupy.` : "",
            ].filter(Boolean).join(" ")}</Text> : null}
            {poziom === 1 ? <Text style={[st.maly, { marginHorizontal: 12, marginTop: 6, fontSize: 12 }]}>Zdobywca Pucharu Polski gra w Lidze Europy — gdy to klub z czołowej dwójki, jego miejsce przechodzi na 3. drużynę, a Liga Konferencji na 4. i 5.</Text> : null}
            <ZasadyLigi s={s} poziom={poziom} />
            <CeremoniaMistrza s={s} poziom={poziom} />
            <View style={st.karta}>
              <Text style={st.naglowek}>Najlepsza obrona</Text>
              {[...tabela].sort((a, b) => a.bs - b.bs).slice(0, 3).map((w, i) => (
                <View key={w.klubId} style={[st.wiersz, { gap: 8, paddingVertical: 6, borderTopWidth: i ? 1 : 0, borderTopColor: K.linia }]}>
                  <Text style={[st.maly, { width: 18, fontWeight: "800" }]}>{i + 1}.</Text>
                  <Herb klub={s.kluby[w.klubId]} rozmiar={22} />
                  <Text style={[st.tekst, { flex: 1, fontSize: 14 }]} numberOfLines={2} /* Z8: długie nazwy klubów bez „…” */>{nazwaWyswietlana(s.kluby[w.klubId].nazwa)}</Text>
                  <Text style={{ color: K.zielony, fontWeight: "900", fontSize: 15 }}>{w.bs}</Text>
                  <Text style={[st.maly, { fontSize: 11 }]}>str.</Text>
                </View>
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
              if (!lista.length) return <PustyStan ikona={widok === "strzelcy" ? "⚽" : widok === "asysty" ? "🎯" : "🧤"} tytul="Brak danych" podpowiedz="Ranking pojawi się po pierwszych kolejkach." />;
              return lista.map((z, i) => (
                <Pressable key={z.id} onPress={() => setProfil(z.id)} style={[wierszWirtualny(44), st.wiersz, { paddingVertical: 6, minHeight: 44, borderTopWidth: i ? 1 : 0, borderTopColor: K.linia }]}>
                  <Text style={[st.maly, { width: 24 }]}>{i + 1}.</Text>
                  <TwarzZawodnika s={s} z={z} rozmiar={34} />
                  <View style={{ flex: 1, marginLeft: 8, minWidth: 0 }}>
                    <Text numberOfLines={1} style={[st.tekst, { fontSize: 14, fontWeight: z.klubId === s.mojKlub ? "800" : "400" }]}>{z.imie} {z.nazwisko}</Text>
                    <View style={[st.wiersz, { gap: 5, marginTop: 2 }]}>
                      <PlakietkaPoz poz={z.poz} maly />
                      {z.klubId && s.kluby[z.klubId] ? <Herb klub={s.kluby[z.klubId]} rozmiar={14} /> : null}
                      <Text style={[st.maly, { flex: 1 }]} numberOfLines={1}>{z.klubId ? nazwaWyswietlana(s.kluby[z.klubId]?.nazwa) ?? "" : ""}</Text>
                    </View>
                  </View>
                  <Text style={{ color: M.akcent, fontSize: 18, fontWeight: "900", width: 36, textAlign: "right" }}>
                    {statyKlubowe(s, z)[widok === "strzelcy" ? "gole" : widok === "asysty" ? "asysty" : "czysteKonta"]}
                  </Text>
                </Pressable>
              ));
            })()}
          </View>
        )}
      </ScrollView>
      </>}
      <WidokKlubu s={s} klubId={podglad} onClose={() => setPodglad(null)} odswiez={() => setT((x) => x + 1)} />
      <ProfilZawodnika s={s} zawodnikId={profil} onClose={() => setProfil(null)} odswiez={() => setT((x) => x + 1)} />
    </View>
  );
}
