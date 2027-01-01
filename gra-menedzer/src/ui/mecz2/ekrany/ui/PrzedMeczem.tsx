// KOPIA dla nowego meczu — powstaje z src/ui/PrzedMeczem.tsx (public3d/mecz3d-nowy/narzedzia/wloz-do-gry.mjs). Zmieniaj źródło, nie ten plik.
import { odm } from "../../../../engine/losuj";
import { tekstRocznika } from "../../../wiekOsoby";
// Przed meczem (dla chętnych — każdy etap można zasymulować):
// 1) szatnia: przebranie z dresów w stroje meczowe, rozmowy zawodników, kitman, asystent; wybór strojów,
// 2) rozgrzewka 3D na boisku (obie drużyny, sztab, kibice się schodzą) z wyborem intensywności,
// 3) ostatnie słowa w szatni: mowa trenera i reakcje zawodników — potem wyjście z tunelu.
import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { Herb } from "../../../Herb";
import { Platform, Pressable, Text, View } from "react-native";
import type { MeczLive } from "../../../../engine/meczNaZywo";
import { MOWY_PRZED, mowaPrzedMeczem, ROZGRZEWKI, rozmowySzatni, zastosujRozgrzewke, type Kwestia, type MowaPrzed, type Rozgrzewka } from "../../../../engine/przedmecz";
import type { StanGry } from "../../../../engine/types";
import { NAZWA_JEZYKA, wypowiedz, wypowiedzTrenera, type Wypowiedz } from "../../../../engine/jezyki";
import { trenerKlubu } from "../../../../data/trenerzy";
import type { StrojeMeczu } from "../../../strojeDane";
import { CZCIONKA, K, st } from "../../../styl";
import { M, akcentA } from "../../../motyw";
import type { Cwiczenie } from "../../../three/Cwiczenia3D";
import { Cwiczenia3D, Szatnia3D } from "./leniwe/trojwymiar";
import { grafika3D } from "../../../leniwe/grafika";
import { mow, plecZImienia, zamilknij } from "../../../three/glos";
import { gwizdek } from "../../../three/dzwiek";
import type { Ustawienia3D } from "../../../three/Mecz3D";
import { liczySieJakoMlodziezowiec, wymogMlodziezowca } from "../../../../engine/swiat";
import { wMiejscowosci } from "../../../../engine/audyt2026/miejsce";
import { TablicaMeczu } from "../../../ds/ekranyGry";
import { TytulSekcji } from "../../../ds/ekrany";
import { Ikona, TekstZIkona } from "../../../Ikona";
import { kaskada } from "../../../ds/ruch";

type Etap = "start" | "szatnia" | "rozgrzewka" | "mowa";
const PLAN_ROZGRZEWKI: Cwiczenie[] = ["rozruch", "rozciaganie", "dziadek", "podania", "sprinty", "strzaly"];

/** Wybór mowy przez asystenta (gdy przedmecz symulowany). */
function mowaAsystenta(s: StanGry, m: MeczLive, derby: boolean): MowaPrzed {
  const ja = s.kluby[m.moja === "dom" ? m.dom.klubId : m.gosc.klubId], on = s.kluby[m.moja === "dom" ? m.gosc.klubId : m.dom.klubId];
  const r = (ja.renoma ?? 0.5) - (on.renoma ?? 0.5);
  return derby && m.moja === "dom" ? "kibice" : r < -0.12 ? "motywacja" : r > 0.12 ? "spokoj" : "taktyka";
}

export function PrzedMeczem({ s, m, stroje, ust, wyborStrojow, onGotowe }: { s: StanGry; m: MeczLive; stroje: StrojeMeczu; ust: Ustawienia3D; wyborStrojow: ReactNode; onGotowe: () => void }) {
  const [etap, setEtap] = useState<Etap>("start");
  const [rozg, setRozg] = useState<Rozgrzewka>("normalna");
  const [wpisy, setWpisy] = useState<string[]>([]);
  const [kwestie, setKwestie] = useState<Kwestia[]>([]);
  const [ile, setIle] = useState(0); // ile kwestii już padło
  const [mowiTrener, setMowiTrener] = useState(false);
  const [nastroj, setNastroj] = useState(0);
  const [mowa, setMowa] = useState<MowaPrzed | null>(null);
  const [cwT, setCwT] = useState(0);
  const timer = useRef<any>(null);
  const moja = m.moja, mojZ = moja === "dom" ? m.dom : m.gosc, ich = moja === "dom" ? m.gosc : m.dom;
  const klub = s.kluby[mojZ.klubId], gospodarz = s.kluby[m.dom.klubId];
  const kit = stroje[moja].pole, kitBr = stroje[moja].br;
  const trener = s.trener ?? "Trener";
  const trenerAI = !!s.karieraZawodnika; // kariera zawodnika: rozgrzewkę i mowę wybiera trener AI (ta sama logika co asystent), gracz słucha
  const g3 = Platform.OS === "web" && grafika3D();
  /** Jak to powie konkretna osoba (cudzoziemiec — w swoim języku albo łamanym polskim). */
  const wyp = (q: Kwestia): Wypowiedz => s.zawodnicy[q.id] && !q.tekst.startsWith("(") ? wypowiedz(s, s.zawodnicy[q.id], q.tekst, { kat: q.kat }) : { tekst: q.tekst, glos: "pl-PL", jezyk: "pl", poziom: "plynny" };
  const kto = (id: string) => id === "kitman" ? "Kierownik drużyny (kitman)" : id === "asystent" ? "Asystent trenera" : id === "trener" ? trener : `${s.zawodnicy[id]?.numer ?? ""} ${s.zawodnicy[id]?.nazwisko ?? ""}`;

  // kolejne kwestie co ~3,4 s (z głosem — każdy zawodnik ma swój)
  useEffect(() => {
    if (ile >= kwestie.length) return;
    const q = kwestie[ile], w = wyp(q);
    if (!q.tekst.startsWith("(")) mow(w.tekst, q.id === "trener" ? "trener" : "zawodnik", { kto: q.id === "trener" ? trener : q.id, plec: q.id === "trener" ? plecZImienia(trener) : "M", przerwij: true, jezyk: w.glos });
    timer.current = setTimeout(() => setIle((i) => i + 1), 3400);
    return () => clearTimeout(timer.current);
  }, [ile, kwestie]);
  const timerMowy = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => { zamilknij(); clearTimeout(timer.current); clearTimeout(timerMowy.current); }, []);
  // rozgrzewka: zmiana ćwiczeń co ~12 s
  useEffect(() => { if (etap !== "rozgrzewka") return; const t = setInterval(() => setCwT((v) => v + 1), 12000); return () => clearInterval(t); }, [etap]);

  const mowiId = ile < kwestie.length ? kwestie[ile].id : null;
  const doSzatni = () => { setEtap("szatnia"); setKwestie(rozmowySzatni(s, m, "przebranie", { derby: ust.derby, deszcz: ust.pogoda === "deszcz" })); setIle(0); };
  const naRozgrzewke = () => { zamilknij(); setKwestie([]); setIle(0); setEtap("rozgrzewka"); gwizdek(); };
  const poRozgrzewce = (r: Rozgrzewka) => { const w = zastosujRozgrzewke(s, m, r); setWpisy(w); zamilknij(); setEtap("mowa"); setKwestie(rozmowySzatni(s, m, "wyjscie")); setIle(0); };
  const powiedzMowe = (t: MowaPrzed) => {
    const r = mowaPrzedMeczem(s, m, t, { derby: ust.derby }); setMowa(t); s.osiagnieciaFlagi = { ...(s.osiagnieciaFlagi ?? {}), mowa: true };
    setMowiTrener(true); mow(r.tekst, "trener", { kto: trener, plec: plecZImienia(trener), przerwij: true });
    setWpisy((w) => [`🗣 ${r.opis}`, ...w]);
    clearTimeout(timerMowy.current);
    timerMowy.current = setTimeout(() => { setMowiTrener(false); setNastroj(Math.max(-1, Math.min(1, r.efekt * 20))); setKwestie([{ id: "trener", tekst: r.tekst }, ...r.reakcje]); setIle(1); }, Math.min(9000, 1500 + r.tekst.length * 55));
  };
  const symulujWszystko = () => { zastosujRozgrzewke(s, m, "normalna"); mowaPrzedMeczem(s, m, mowaAsystenta(s, m, !!ust.derby), { derby: ust.derby }); koniec(); };
  const koniec = () => { zamilknij(); m.przedmecz = { ...(m.przedmecz ?? {}), gotowe: true }; onGotowe(); };

  const Dymki = () => (
    <View style={[st.karta, { marginHorizontal: 0, marginTop: 8 }]}>
      {kwestie.slice(0, ile + 1).filter((_, i) => i < kwestie.length).slice(-5).map((q, i, arr) => (
        (() => { const w = wyp(q); return (
        <View key={i} style={{ marginVertical: 2 }}>
          <Text style={[st.tekst, { fontSize: 13, color: i === arr.length - 1 && ile < kwestie.length ? K.tekst : K.szary }]}>
            <Text style={{ color: q.id === "trener" ? M.akcent : K.niebieski, fontWeight: "800" }}>{kto(q.id)}{w.jezyk !== "pl" ? ` (${w.poziom === "podstawy" ? "łamanym polskim" : NAZWA_JEZYKA[w.jezyk]})` : ""}: </Text>{q.tekst.startsWith("(") ? <Text style={{ fontStyle: "italic" }}>{q.tekst}</Text> : `„${w.tekst}”`}
          </Text>
          {w.tlumaczenie && <Text style={[st.maly, { fontSize: 11.5, marginLeft: 10, fontStyle: "italic" }]}>↳ {w.poziom === "podstawy" ? "chodzi mu o to" : w.tlumaczNazwa ? `tłumaczy ${w.tlumaczNazwa}` : "tłumaczenie"}: „{w.tlumaczenie}”</Text>}
        </View>); })()))}
      {!kwestie.length && <Text style={st.maly}>W szatni cisza — skupienie przed meczem.</Text>}
    </View>
  );

  if (etap === "start") return (
    <View>
      {/* zestawienie jak grafika TV (ds/ekranyGry TablicaMeczu): herby, VS, rozgrywki, stadion i godzina */}
      <TablicaMeczu wKarcie styl={{ marginTop: 0 }} nadtytul={m.puchar?.nazwa ?? "Przed meczem"}
        dom={{ znak: <Herb klub={s.kluby[m.dom.klubId]} rozmiar={56} />, nazwa: s.kluby[m.dom.klubId].nazwa, moj: m.dom.klubId === mojZ.klubId, podpis: "gospodarz" }}
        gosc={{ znak: <Herb klub={s.kluby[m.gosc.klubId]} rozmiar={56} />, nazwa: s.kluby[m.gosc.klubId].nazwa, moj: m.gosc.klubId === mojZ.klubId, podpis: "gość" }}
        podtytul={`${gospodarz.stadion ?? `Stadion ${wMiejscowosci(gospodarz.miasto)}`}${ust.godz ? ` · godz. ${ust.godz}` : ""}`} />
      <View style={[st.karta, { marginHorizontal: 0 }]}>
        <TytulSekcji wKarcie tytul="Plan przedmeczu" licznik={3} styl={{ marginTop: 0, marginBottom: 6 }} />
        <View style={{ gap: 6 }}>
          {[["koszulka", "Szatnia", "przebranie, rozmowy, wybór strojów"], ["pacholek", "Rozgrzewka", "na boisku (3D), intensywność"], ["megafon", "Mowa trenera", "ostatnie słowa przed wyjściem"]].map(([ik, t, o], i) => (
            <View key={t} style={[st.wiersz, { gap: 10, padding: 8, minHeight: 52, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.035)", borderWidth: 1, borderColor: K.linia, ...kaskada(i + 2, 50) }]}>
              <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: akcentA(0.16), borderWidth: 1, borderColor: akcentA(0.6), alignItems: "center", justifyContent: "center" }}><Text style={{ color: M.akcent, fontWeight: "900", fontSize: 12 }}>{i + 1}</Text></View>
              <Ikona nazwa={ik} rozmiar={20} kolor={M.akcent} />
              <View style={{ flex: 1 }}><Text style={{ color: K.tekst, fontWeight: "800", fontSize: 14, fontFamily: CZCIONKA }}>{t}</Text><Text style={[st.maly, { fontSize: 12 }]}>{o}</Text></View>
            </View>
          ))}
        </View>
        <Text style={[st.maly, { marginTop: 8 }]}>Możesz być przy wszystkim albo zostawić to sztabowi.</Text>
      </View>
      {(() => { // przepis PZPN o młodzieżowcu (wiek ≤ WIEK_MLODZIEZOWCA): brak młodzieżowca w jedenastce = walkower 0:3 po meczu
        const wym = m.puchar ? 0 : wymogMlodziezowca(klub.poziom, s.sciezka, s.ligi[klub.poziom - 1]?.nazwa); const ma = mojZ.start.filter((id) => s.zawodnicy[id] && liczySieJakoMlodziezowiec(s.zawodnicy[id], klub.poziom, s.sciezka)).length;
        if (!wym || ma >= wym) return null;
        return (
          <View style={[st.karta, { marginHorizontal: 0, borderColor: K.czerwony, borderWidth: 2 }]}>
            <Text style={[st.tekst, { color: K.czerwony, fontWeight: "900" }]}>⚠ Brak młodzieżowca w jedenastce: {ma}/{wym}</Text>
            <Text style={[st.maly, { marginTop: 4 }]}>Przepis PZPN: na tym szczeblu na boisku przez cały mecz musi być {odm(wym, "młodzieżowiec", "młodzieżowców", "młodzieżowców")} ({tekstRocznika(s.sezon)}). Bez tego mecz zostanie zweryfikowany jako walkower 0:3. Popraw skład w zakładce „Skład” przed rozpoczęciem.</Text>
          </View>
        ); })()}
      {(() => { const ryw = s.kluby[ich.klubId]; if (!ryw.trenerNazwisko) return null; const w = wypowiedzTrenera(ryw.trenerKraj, ryw.trenerPolski, Math.random() < 0.5 ? "szacunek" : "wygrac"); return (
        <View style={[st.karta, { marginHorizontal: 0 }]}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8 }}><Ikona nazwa="mikrofon" rozmiar={17} kolor={M.akcent} /><Text style={[st.naglowek, { marginBottom: 0, borderLeftWidth: 0, paddingLeft: 0 }]}>Trener rywala przed meczem</Text></View>
          <Text style={st.tekst}><Text style={{ color: K.niebieski, fontWeight: "800" }}>{trenerKlubu(ryw)}{w.jezyk !== "pl" ? ` (${w.poziom === "podstawy" ? "łamanym polskim" : NAZWA_JEZYKA[w.jezyk]})` : ""}: </Text>„{w.tekst}”</Text>
          {w.tlumaczenie && <Text style={[st.maly, { fontStyle: "italic", marginTop: 2 }]}>↳ {w.tlumacz ? "tłumacz" : "chodzi mu o to"}: „{w.tlumaczenie}”</Text>}
        </View>); })()}
      <Pressable style={st.przycisk} onPress={doSzatni}><Text style={st.przyciskTekst}>▶ Idę do szatni</Text></Pressable>
      <Pressable style={st.przyciskDrugi} onPress={symulujWszystko}><Text style={st.przyciskDrugiTekst}>⏩ Zasymuluj przedmecz (asystent)</Text></Pressable>
      {wyborStrojow}
    </View>
  );

  if (etap === "szatnia") return (
    <View>
      <TytulSekcji tytul="Szatnia — przebranie i rozmowy" styl={{ marginHorizontal: 0, marginTop: 4, marginBottom: 6 }} />
      {g3 && <Szatnia3D s={s} klub={klub} zawodnicy={[...mojZ.naBoisku, ...mojZ.lawka]} kit={kit} kitBr={kitBr} nastroj={0.1} mowi={false} przed mowiId={mowiId} />}
      <Dymki />
      <View style={[st.wiersz, { gap: 8, marginTop: 12, alignItems: "stretch" }]}>
        <Pressable style={[st.przycisk, { flex: 1, marginHorizontal: 0, marginTop: 0, marginBottom: 0, minHeight: 52, paddingVertical: 0, justifyContent: "center" }]} onPress={naRozgrzewke}><TekstZIkona tekst={`🏃 Na rozgrzewkę ›`} styl={st.przyciskTekst} kolorIkony={K.naZlocie} /></Pressable>
        <Pressable style={[st.przyciskMaly, { flex: 1, minHeight: 52, marginBottom: 0, alignItems: "center", justifyContent: "center" }]} onPress={() => poRozgrzewce("normalna")}><Text style={st.przyciskMalyTekst}>⏩ Rozgrzewka bez Ciebie</Text></Pressable>
      </View>
      {wyborStrojow}
    </View>
  );

  if (etap === "rozgrzewka") return (
    <View>
      <TytulSekcji tytul={`Rozgrzewka — ${ROZGRZEWKI[rozg].nazwa.toLowerCase()} · kibice się schodzą`} styl={{ marginHorizontal: 0, marginTop: 4, marginBottom: 6 }} />
      {g3 ? (
        <Cwiczenia3D s={s} klub={gospodarz} sedziowieMeczu={{ m, stroje }} widzowie={Math.round(ust.widzowie * 0.45)} noc={ust.noc} pogoda={ust.pogoda} tempo={rozg === "lekka" ? 0.75 : rozg === "intensywna" ? 1.35 : 1}
          grupy={[
            { ids: [...mojZ.naBoisku, ...mojZ.lawka.slice(0, 5)], kit, kitBr, strona: moja === "dom" ? -1 : 1, cwiczenie: PLAN_ROZGRZEWKI[cwT % PLAN_ROZGRZEWKI.length] },
            { ids: [...ich.naBoisku, ...ich.lawka.slice(0, 5)], kit: stroje[moja === "dom" ? "gosc" : "dom"].pole, kitBr: stroje[moja === "dom" ? "gosc" : "dom"].br, strona: moja === "dom" ? 1 : -1, cwiczenie: PLAN_ROZGRZEWKI[(cwT + 2) % PLAN_ROZGRZEWKI.length] },
          ]} />
      ) : <View style={[st.karta, { marginHorizontal: 0 }]}><Text style={st.tekst}>Drużyna rozgrzewa się na boisku…</Text></View>}
      <Text style={[st.maly, { marginTop: 6 }]}>Teraz: {["rozruch", "rozciąganie", "dziadek", "podania w parach", "sprinty", "strzały na bramkarza"][cwT % 6]} · rywal rozgrzewa się na drugiej połowie</Text>
      {trenerAI ? <Text style={[st.maly, { marginTop: 4 }]}>Intensywność ustala {trener}: {ROZGRZEWKI.normalna.nazwa.toLowerCase()}.</Text> : <TytulSekcji tytul="Intensywność rozgrzewki" styl={{ marginHorizontal: 0, marginBottom: 4 }} />}
      {(trenerAI ? [] : Object.keys(ROZGRZEWKI) as Rozgrzewka[]).map((r) => (
        <Pressable key={r} onPress={() => setRozg(r)} style={[st.karta, { marginHorizontal: 0, marginVertical: 3, borderColor: rozg === r ? M.akcent : K.linia, borderWidth: 1 }]}>
          <Text style={[st.tekst, { fontWeight: "800", color: rozg === r ? M.akcent : K.tekst }]}>{ROZGRZEWKI[r].ikona} {ROZGRZEWKI[r].nazwa}</Text>
          <Text style={st.maly}>{ROZGRZEWKI[r].opis}</Text>
        </Pressable>))}
      <Pressable style={st.przycisk} onPress={() => poRozgrzewce(trenerAI ? "normalna" : rozg)}><TekstZIkona tekst={`🚪 Koniec rozgrzewki — do szatni ›`} styl={st.przyciskTekst} kolorIkony={K.naZlocie} /></Pressable>
    </View>
  );

  // etap „mowa”
  return (
    <View>
      <TytulSekcji tytul="Szatnia — ostatnie minuty przed wyjściem" styl={{ marginHorizontal: 0, marginTop: 4, marginBottom: 6 }} />
      {g3 && <Szatnia3D s={s} klub={klub} zawodnicy={[...mojZ.naBoisku, ...mojZ.lawka]} kit={kit} kitBr={kitBr} nastroj={nastroj} mowi={mowiTrener} mowiId={mowiId === "trener" ? null : mowiId} />}
      {wpisy.map((w, i) => <Text key={i} style={[st.maly, { marginTop: 4, color: w.startsWith("🚑") ? K.czerwony : K.tekst }]}>{w}</Text>)}
      <Dymki />
      {!mowa && trenerAI ? (
        <Pressable style={st.przycisk} onPress={() => powiedzMowe(mowaAsystenta(s, m, !!ust.derby))}><Text style={[st.przyciskTekst, { fontFamily: CZCIONKA }]}>🗣 Słuchasz: mowa trenera {trener} ›</Text></Pressable>
      ) : !mowa ? (<>
        <TytulSekcji tytul="Twoja mowa do drużyny" styl={{ marginHorizontal: 0, marginBottom: 4 }} />
        {(Object.keys(MOWY_PRZED) as MowaPrzed[]).map((t) => (
          <Pressable key={t} onPress={() => powiedzMowe(t)} style={[st.karta, { marginHorizontal: 0, marginVertical: 3 }]}>
            <Text style={[st.tekst, { fontWeight: "800" }]}>{MOWY_PRZED[t].ikona} {MOWY_PRZED[t].nazwa}</Text>
            <Text style={st.maly}>{MOWY_PRZED[t].opis}</Text>
          </Pressable>))}
        <Pressable onPress={() => { mowaPrzedMeczem(s, m, mowaAsystenta(s, m, !!ust.derby), { derby: ust.derby }); koniec(); }} style={{ alignItems: "center", justifyContent: "center", marginTop: 6, minHeight: 44 }}><Text style={[st.maly, { color: K.niebieski }]}>⏩ Niech mówi asystent i wychodzimy</Text></Pressable>
      </>) : (
        <Pressable style={st.przycisk} onPress={koniec}><Text style={[st.przyciskTekst, { fontFamily: CZCIONKA }]}>🚶 Do tunelu ›</Text></Pressable>
      )}
    </View>
  );
}
