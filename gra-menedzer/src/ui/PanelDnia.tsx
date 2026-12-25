import { PrzyciskPrzewijania } from "./Przewijanie";
import { TekstZIkona } from "./Ikona";
import { PrzejscieDnia, type DzienKarty } from "./PrzejscieDnia";
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { dalejDzien, doMeczu, dzisiaj, fmtData, planTygodnia } from "../engine/dzien";
import type { StanGry } from "../engine/types";
import { CZCIONKA, K, st, szklo3D } from "./styl";
import { M, akcentA } from "./motyw";
import { PanelOkresu } from "./PanelOkresu";
import { MeczNaZywo, zapisanyMecz } from "./MeczNaZywo";
import { KalendarzMiesiac } from "./KalendarzMiesiac";
import { KartaDnia } from "./KartaDnia";
import { paraMojegoMeczu, zasadySparingu } from "../engine/meczNaZywo";
import { meczPucharuGracza } from "../engine/puchar";
import { TreningNaZywo } from "./TreningNaZywo";
import { PrzyciskUefa } from "./PrzyciskUefa";
import { PrzyciskSuperpucharu } from "./PrzyciskSuperpucharu";
import { PrzyciskSuperpucharuUefa } from "./PrzyciskSuperpucharuUefa";
import { dzwiekUI, ustawNastroj } from "./muzyka";
import { hotseatCzekaNaTure } from "../engine/hotseat/stan";
import { TuraHotseat } from "./TuraHotseat";
import { kartaDnia, type PerspektywaZawodnika } from "./perspektywaKalendarza";
import { dalejDzienWEtapach } from "./dzienEtapami"; // 2.1.25: „Dalej” etapami (ten sam dzień co dalejDzien)
import type { MeczDniaZawodnika } from "../engine/karieraZawodnika/mecz";

/** Panel kalendarza: dzisiejszy dzień, plan tygodnia, raport ostatniego dnia, przyciski Dalej / Do meczu, mecze na żywo.
 *  Jeden komponent w karierze menedżera (pulpit) i zawodnika (zakładka „Kalendarz”) — `zawodnik` podaje perspektywę
 *  zawodnika: „Dalej” liczy dzień kariery zawodnika, mecz na żywo ogląda się jego oczami, karta dnia planuje jego zajęcia. */
export function PanelDnia({ s, odswiez, pokazMecz, zawodnik }: { s: StanGry; odswiez: () => void; pokazMecz: () => void; zawodnik?: PerspektywaZawodnika }) {
  const [rozwin, setRozwin] = useState(true);
  // pkt 49: nastrój kariery dla muzyki — punkty na mecz z ostatnich 5 meczów sezonu (0–3 → −1…1)
  const nMeczow = s.archiwumMeczow?.length ?? 0;
  useEffect(() => { const ost = (s.archiwumMeczow ?? []).filter((m) => m.sezon === s.sezon).slice(-5); if (!ost.length) { ustawNastroj(0); return; }
    ustawNastroj((ost.reduce((a, m) => a + (m.my > m.oni ? 3 : m.my === m.oni ? 1 : 0), 0) / ost.length - 1.5) / 1.5); }, [nMeczow, s.sezon]);
  const [naZywo, setNaZywo] = useState<[string, string] | null>(null);
  const [pucharLive, setPucharLive] = useState<ReturnType<typeof meczPucharuGracza>>(null);
  const [sparingLive, setSparingLive] = useState<[string, string] | null>(null);
  const [miesiac, setMiesiac] = useState(false);
  const [treningLive, setTreningLive] = useState(false);
  const [karta, setKarta] = useState<number | null>(null);
  const [przejscie, setPrzejscie] = useState<{ stary: DzienKarty; nowy?: DzienKarty; licz?: () => DzienKarty | null; liczEtapami?: (gotowe: (n: DzienKarty | null) => void) => void } | null>(null);
  if (!zawodnik && hotseatCzekaNaTure(s)) return <TuraHotseat s={s} odswiez={odswiez} />; // gra wieloosobowa: dzień rusza, gdy wszyscy zakończą turę
  if (s.okres) return <PanelOkresu s={s} odswiez={odswiez} zawodnik={zawodnik} />;
  const plan = planTygodnia(s);
  const d = dzisiaj(s);
  const raport = zawodnik ? zawodnik.raport : s.raportyDni?.[0];
  // kariera zawodnika: mecz dnia jego drużyny (liga, puchar, sparing, liga juniorów) — to samo wejście „na żywo”
  const md: MeczDniaZawodnika | null = zawodnik ? zawodnik.meczDnia : null;
  // policzone raz na render (zapisanyMecz czyta i parsuje zapis z localStorage)
  const paraLigi = zawodnik ? (md && (md.rodzaj === "liga" || md.rodzaj === "junior") ? md.para : null) : d.typ === "mecz" ? paraMojegoMeczu(s) : d.typ === "zalegly" && d.zalegly ? [d.zalegly.dom, d.zalegly.gosc] as [string, string] : null;
  const zapisLigi = paraLigi ? zapisanyMecz(s, paraLigi) : null;
  const meczPucharu = zawodnik ? (md?.rodzaj === "puchar" ? meczPucharuGracza(s) : null) : d.typ === "puchar" ? meczPucharuGracza(s) : null;
  const zapisPucharu = meczPucharu && !s.meczLivePuchar ? zapisanyMecz(s, meczPucharu.para) : null;
  const boczny = [st.przyciskMaly, { flexGrow: 1, minHeight: 44, justifyContent: "center" as const, alignItems: "center" as const, marginBottom: 0 }];
  const dalej = () => {
    if (zawodnik) { if (!zawodnik.pracuje) zawodnik.dalej(); return; } // dzień kariery zawodnika (ta sama kartka PrzejscieDnia)
    const stary = { data: d.data, nazwa: d.nazwa, ikona: d.ikona, tytul: d.tytul };
    const poDniu = (mecz: boolean): DzienKarty | null => {
      odswiez();
      if (mecz) { pokazMecz(); return null; }
      return s.okres ? null : kartaDnia(s);
    };
    const policz = (): DzienKarty | null => poDniu(dalejDzien(s));
    // 2.1.25: zwykły dzień etapami (ui/dzienEtapami) — ten sam wynik co dalejDzien, bez jednej długiej blokady wątku
    const liczEtapami = (gotowe: (n: DzienKarty | null) => void) => dalejDzienWEtapach(s, {
      gotowe: (mecz) => gotowe(poDniu(mecz)),
      blad: (e) => { console.error("Dalej — błąd dnia:", e); odswiez(); gotowe(null); },
    });
    // dzień meczowy: jak dawniej (mecz rozgrywa się od razu i przechodzimy do relacji); zwykły dzień: kartka kalendarza
    // pojawia się NATYCHMIAST po dotknięciu, a silnik liczy dzień w tle jej animacji (bez zamrożonego przycisku)
    if (d.typ === "mecz" || d.typ === "zalegly" || d.typ === "europa" || meczPucharu) { policz(); return; }
    setPrzejscie({ stary, licz: policz, liczEtapami });
  };
  return (
    <View style={[st.karta, { borderColor: M.akcent, borderWidth: 1 }]}>
      {przejscie && <PrzejscieDnia stary={przejscie.stary} nowy={przejscie.nowy} licz={przejscie.licz} liczEtapami={przejscie.liczEtapami} onKoniec={() => setPrzejscie(null)} />}
      <View style={[st.wiersz, { justifyContent: "space-between" }]}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: M.akcent, fontWeight: "900", fontSize: 12, letterSpacing: 0.6, fontFamily: CZCIONKA }}>{d.nazwa.toUpperCase()} · {fmtData(d.data)}</Text>
          <Text style={[st.tekst, { fontSize: 17, fontWeight: "900", marginTop: 2 }]}>{d.ikona} {d.tytul}</Text>
        </View>
        <Pressable onPress={() => setMiesiac(true)} style={[st.przyciskMaly, { minHeight: 40, justifyContent: "center" }]}><TekstZIkona tekst={`📅 Miesiąc`} styl={st.przyciskMalyTekst} /></Pressable>
      </View>
      {/* pasek tygodnia — dotknij dnia, by go zaplanować */}
      <View style={[st.wiersz, { marginTop: 10, gap: 4 }]}>
        {plan.map((p) => {
          const teraz = p.idx === d.idx, minal = p.idx < d.idx;
          return (
            <Pressable key={p.idx} onPress={() => setKarta(p.idx)} style={{ flex: 1, alignItems: "center", paddingVertical: 6, borderRadius: 8, backgroundColor: teraz ? akcentA(0.18) : K.karta2, borderWidth: teraz ? 1 : (p.akt || zawodnik?.wlasnyPlan(p.data)) ? 1 : 0, borderColor: p.akt || zawodnik?.wlasnyPlan(p.data) ? K.niebieski : M.akcent, opacity: minal ? 0.45 : 1 }}>
              <Text style={{ fontSize: 10, color: K.szary, fontWeight: "800", fontFamily: CZCIONKA }}>{p.nazwa.slice(0, 3)}</Text>
              <Text style={{ fontSize: 15 }}>{p.ikona}</Text>
              <Text style={{ fontSize: 10, color: K.szary, fontFamily: CZCIONKA }}>{p.data.getDate()}</Text>
            </Pressable>
          );
        })}
      </View>
      {raport && (
        <Pressable onPress={() => setRozwin(!rozwin)} style={{ marginTop: 10, backgroundColor: K.karta2, borderRadius: 10, padding: 10, ...szklo3D }}>
          <Text style={[st.maly, { fontWeight: "800", color: K.tekst }]}>{raport.ikona} Raport: {raport.data} — {raport.tytul} {rozwin ? "▲" : "▼"}</Text>
          {rozwin && raport.wpisy.map((w, i) => <Text key={i} style={[st.maly, { marginTop: 3 }]}>{w}</Text>)}
        </Pressable>
      )}
      <PrzyciskUefa s={s} data={d.data} odswiez={odswiez} pokazMecz={pokazMecz} zawodnik={zawodnik} />
      <PrzyciskSuperpucharu s={s} data={d.data} odswiez={odswiez} zawodnikId={zawodnik?.zawodnikId} onMecz={zawodnik?.zapiszMecz} />
      <PrzyciskSuperpucharuUefa s={s} data={d.data} odswiez={odswiez} zawodnikId={zawodnik?.zawodnikId} onMecz={zawodnik?.zapiszMecz} />
      {/* główny przycisk na całą szerokość, poboczne akcje pod nim (zawijane) — na 375 px nic się nie ściska */}
      <Pressable style={[st.przycisk, { marginHorizontal: 0, marginTop: 12, marginBottom: 0 }]} onPress={() => { dzwiekUI(d.typ === "mecz" || d.typ === "zalegly" || d.typ === "europa" || meczPucharu ? "gwizdek" : "klik"); dalej(); }}>
        <Text style={st.przyciskTekst}>{d.typ === "mecz" ? "⚽ Rozegraj mecz ›" : d.typ === "zalegly" ? (s.meczLive ? "📋 Zatwierdź wynik zaległego meczu ›" : "📋 Rozegraj zaległy mecz ›") : d.typ === "europa" ? (s.meczLiveUefa ? "⭐ Zatwierdź wynik meczu UEFA ›" : "⭐ Rozegraj mecz europejski ›") : meczPucharu ? (s.meczLivePuchar ? "🏆 Zatwierdź wynik pucharu ›" : "🏆 Rozegraj mecz pucharowy ›") : d.typ === "puchar" ? "Dalej › (puchar bez naszego udziału)" : `Dalej › ${plan[d.idx + 1]?.nazwa ?? ""}`}</Text>
      </Pressable>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
        {paraLigi && (
          <Pressable testID={zawodnik ? "zagraj-mecz" : undefined} style={[boczny, { borderColor: M.akcent }]} onPress={() => (zawodnik ? zawodnik.zagraj() : setNaZywo(paraLigi))}>
            <Text style={[st.przyciskMalyTekst, { color: M.akcent }]}>{zapisLigi ? `▶ Wznów (${zapisLigi.m.min}')` : "📺 Na żywo"}</Text>
          </Pressable>
        )}
        {(zawodnik ? !!zawodnik.trening : true) && (d.typ === "trening" && (!d.akt || d.akt.rodzaj === "trening")) && (
          <Pressable style={[boczny, { borderColor: M.akcent }]} onPress={() => (zawodnik ? zawodnik.trening?.() : setTreningLive(true))}>
            <TekstZIkona tekst={`📺 Trening na żywo`} styl={[st.przyciskMalyTekst, { color: M.akcent }]} kolorIkony={M.akcent} />
          </Pressable>
        )}
        {meczPucharu && !s.meczLivePuchar && (
          <Pressable style={[boczny, { borderColor: M.akcent }]} onPress={() => (zawodnik ? zawodnik.zagraj() : setPucharLive(meczPucharu))}>
            <Text style={[st.przyciskMalyTekst, { color: M.akcent }]}>{zapisPucharu ? "▶ Wznów puchar" : "🏆 Puchar na żywo"}</Text>
          </Pressable>
        )}
        {zawodnik && md?.rodzaj === "sparing" && (
          <Pressable style={[boczny, { borderColor: M.akcent }]} onPress={() => zawodnik.zagraj()}>
            <TekstZIkona tekst={`📺 Sparing na żywo`} styl={[st.przyciskMalyTekst, { color: M.akcent }]} kolorIkony={M.akcent} />
          </Pressable>
        )}
        {!zawodnik && d.akt?.rodzaj === "sparing" && d.akt.rywalId && s.kluby[d.akt.rywalId] && (
          <Pressable style={[boczny, { borderColor: M.akcent }]} onPress={() => setSparingLive(d.akt!.uSiebie !== false ? [s.mojKlub, d.akt!.rywalId!] : [d.akt!.rywalId!, s.mojKlub])}>
            <TekstZIkona tekst={`📺 Sparing na żywo`} styl={[st.przyciskMalyTekst, { color: M.akcent }]} kolorIkony={M.akcent} />
          </Pressable>
        )}
        {d.typ !== "mecz" && (
          <Pressable style={[boczny, { borderColor: K.niebieski }]} onPress={() => { if (zawodnik) { if (!zawodnik.pracuje) zawodnik.doMeczu(); return; } doMeczu(s); odswiez(); }}>
            <Text style={[st.przyciskMalyTekst, { color: K.niebieski }]}>⏩ Do meczu</Text>
          </Pressable>
        )}
      </View>
      {!zawodnik && (
        <View style={[st.wiersz, { gap: 8, marginTop: 8 }]}>
          <View style={{ flex: 1 }}><PrzyciskPrzewijania s={s} odswiez={odswiez} onMecz={pokazMecz} /></View>
        </View>
      )}
      <KalendarzMiesiac s={s} widoczny={miesiac} onClose={() => setMiesiac(false)} odswiez={odswiez} zawodnik={zawodnik} />
      {karta !== null && <KartaDnia s={s} data={plan[karta]?.data ?? null} dzis={d.data} odswiez={odswiez} zawodnik={zawodnik}
        wydarzenia={plan[karta] ? [{ ikona: plan[karta].ikona, tekst: plan[karta].tytul }] : []}
        zablokowany={plan[karta]?.typ === "mecz" || plan[karta]?.typ === "zalegly" ? "Dzień meczu — rozruch i mecz." : plan[karta]?.typ === "puchar" ? "Mecz pucharowy." : plan[karta]?.typ === "europa" ? "Mecz w europejskich pucharach." : karta < d.idx ? "Ten dzień już minął." : null}
        onClose={() => setKarta(null)} />}
      {!zawodnik && treningLive && <TreningNaZywo s={s} dzien={d} onAnuluj={() => setTreningLive(false)} onKoniec={(ses) => { s.treningLive = ses; s.osiagnieciaFlagi = { ...(s.osiagnieciaFlagi ?? {}), trening: true }; setTreningLive(false); dalejDzien(s); odswiez(); }} />}
      {pucharLive && <MeczNaZywo s={s} para={pucharLive.para} puchar={pucharLive} onAnuluj={() => setPucharLive(null)} onKoniec={(m) => { setPucharLive(null); s.meczLivePuchar = m; const mecz = dalejDzien(s); odswiez(); if (mecz) pokazMecz(); }} />}
      {sparingLive && <MeczNaZywo s={s} para={sparingLive} opcje={{ zasady: zasadySparingu(s) }} puchar={{ nazwa: `Sparing — ${s.kluby[sparingLive[0] === s.mojKlub ? sparingLive[1] : sparingLive[0]]?.nazwa ?? ""}`, dogrywka: false, neutralny: false, remis: true }} onAnuluj={() => setSparingLive(null)} onKoniec={(m) => { setSparingLive(null); s.meczLiveSparing = m; const mecz = dalejDzien(s); odswiez(); if (mecz) pokazMecz(); }} />}
      {naZywo && <MeczNaZywo s={s} para={naZywo} onAnuluj={() => setNaZywo(null)} onKoniec={(m) => { setNaZywo(null); s.meczLive = m; const mecz = dalejDzien(s); odswiez(); if (mecz) pokazMecz(); }} />}
    </View>
  );
}
