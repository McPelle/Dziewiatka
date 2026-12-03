import { narzOsoby } from "../engine/odmiana";
import { PrzyciskPrzewijania } from "./Przewijanie";
import { PrzejscieDnia, type DzienKarty } from "./PrzejscieDnia";
import { useState } from "react";
import { Alert, Platform, Pressable, Text, View } from "react-native";
import { KalendarzMiesiac } from "./KalendarzMiesiac";
import { MeczNaZywo } from "./MeczNaZywo";
import { PrzyciskUefa } from "./PrzyciskUefa";
import { PrzyciskSuperpucharu } from "./PrzyciskSuperpucharu";
import { zl } from "./format";
import { dalejDzien, doMeczu, fmtData } from "../engine/dzien";
import { dataOkresu, dniRazem, kosztObozuPrzyg, nazwaDnia, OBOZY_PRZYG, kandydatNaTesty, odrzucKandydata, odrzucWszystkichKandydatow, pozyskajKandydata, rywaleSparingowi, skrocUrlop, testySzczebel, wybierzOboz, zaplanujSparing } from "../engine/okres";
import type { StanGry } from "../engine/types";
import { jestMlodziezowcem } from "../engine/swiat";
import { CZCIONKA, K, pasek3D, st, szklo3D } from "./styl";
import { M } from "./motyw";

const komunikat = (t: string) => (Platform.OS === "web" ? window.alert(t) : Alert.alert("", t));

/** Panel okresu przygotowawczego (lato / zima): dni, urlop (z możliwością skrócenia), obóz, sparingi, testy, kandydaci. */
export function PanelOkresu({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const [rywale, setRywale] = useState(() => rywaleSparingowi(s));
  const [plan, setPlan] = useState(false);
  const o = s.okres!;
  const d = dataOkresu(s);
  const razem = dniRazem(o);
  const raport = s.raportyDni?.[0];
  const [miesiac, setMiesiac] = useState(false);
  const [sparingLive, setSparingLive] = useState<[string, string] | null>(null);
  const [przejscie, setPrzejscie] = useState<{ stary: DzienKarty; nowy: DzienKarty } | null>(null);
  const dzienSparingu = Math.max(o.dzien + 1, o.dniUrlopu + 2);
  const kand = (o.kandydaci ?? []).map((id) => s.zawodnicy[id]).filter((z) => z && !z.klubId);
  return (
    <View style={[st.karta, { borderColor: K.niebieski, borderWidth: 1 }]}>
      {przejscie && <PrzejscieDnia stary={przejscie.stary} nowy={przejscie.nowy} onKoniec={() => setPrzejscie(null)} />}
      <View style={[st.wiersz, { alignItems: "flex-start", gap: 10 }]}>
        <Text style={{ flex: 1, color: K.niebieski, fontWeight: "900", fontSize: 12, letterSpacing: 0.6, fontFamily: CZCIONKA, lineHeight: 17 }}>
          {o.rodzaj === "lato" ? "☀️ OKRES LETNI" : "❄️ PRZERWA ZIMOWA"}{"\n"}{nazwaDnia(d).toUpperCase()} {fmtData(d)}
        </Text>
        <Pressable onPress={() => setMiesiac(true)} style={[st.przyciskMaly, { paddingVertical: 6 }]}><Text style={st.przyciskMalyTekst}>📅 Miesiąc</Text></Pressable>
      </View>
      <KalendarzMiesiac s={s} widoczny={miesiac} onClose={() => setMiesiac(false)} odswiez={odswiez} />
      <Text style={[st.tekst, { fontSize: 17, fontWeight: "900", marginTop: 6 }]}>
        {o.dzien < o.dniUrlopu ? `🏖 Urlop — dzień ${o.dzien + 1} z ${o.dniUrlopu}` : `🏃 Przygotowania — dzień ${o.dzien - o.dniUrlopu + 1} z ${o.dniPrzygotowan}`}
      </Text>
      <View style={{ height: 6, backgroundColor: K.karta2, borderRadius: 3, marginTop: 8, overflow: "hidden", ...pasek3D }}>
        <View style={{ width: `${(o.dzien / razem) * 100}%`, height: 6, backgroundColor: K.niebieski }} />
      </View>
      <Text style={[st.maly, { marginTop: 4 }]}>Start {o.rodzaj === "lato" ? "sezonu" : "rundy wiosennej"} za {razem - o.dzien === 1 ? "1 dzień" : `${razem - o.dzien} dni`}.{o.skroconyUrlop ? ` Urlop skrócony o ${o.skroconyUrlop} dni.` : ""}</Text>

      {o.faza === "urlop" && o.dzien < o.dniUrlopu && (
        <View style={[st.wiersz, { gap: 6, marginTop: 8, flexWrap: "wrap" }]}>
          {[3, 7].map((n) => (
            <Pressable key={n} style={[st.przyciskMaly, { borderColor: M.akcent }]} onPress={() => {
              const ok = Platform.OS !== "web" || window.confirm(`Skrócić urlop o ${n} dni? Dłuższe przygotowania, ale zawodnicy będą niezadowoleni (morale ↓, zaufanie do trenera ↓).`);
              if (ok) { const b = skrocUrlop(s, n); odswiez(); if (b) komunikat(b); }
            }}>
              <Text style={[st.przyciskMalyTekst, { color: M.akcent }]}>✂ Skróć urlop o {n} dni</Text>
            </Pressable>
          ))}
        </View>
      )}

      <Text style={[st.naglowek, { marginTop: 12 }]}>⛺ Obóz</Text>
      {o.oboz ? (
        <Text style={st.maly}>{OBOZY_PRZYG.find((x) => x.id === o.oboz!.id)?.nazwa} — od dnia {o.oboz.od - o.dniUrlopu + 1} przygotowań, {o.oboz.dni} dni.</Text>
      ) : OBOZY_PRZYG.map((ob) => (
        <View key={ob.id} style={[st.wiersz, { paddingVertical: 5, borderTopWidth: 1, borderTopColor: K.linia, gap: 8 }]}>
          <View style={{ flex: 1 }}>
            <Text style={[st.tekst, { fontSize: 13.5 }]}>{ob.nazwa} <Text style={st.maly}>({ob.dni} dni)</Text></Text>
            <Text style={st.maly}>{ob.opis}</Text>
          </View>
          <Pressable style={st.przyciskMaly} onPress={() => { const b = wybierzOboz(s, ob.id); odswiez(); if (b) komunikat(b); }}>
            <Text style={st.przyciskMalyTekst}>{kosztObozuPrzyg(s, ob.id) ? zl(kosztObozuPrzyg(s, ob.id)) : "za darmo"}</Text>
          </Pressable>
        </View>
      ))}

      <Text style={[st.naglowek, { marginTop: 12 }]}>🤝 Sparingi ({o.sparingi.length})</Text>
      {o.sparingi.map((sp, i) => (
        <Text key={i} style={st.maly}>• {nazwaDnia(dataOkresu(s, sp.dzien))} {fmtData(dataOkresu(s, sp.dzien))}: {sp.rywal}{sp.wynik ? ` — ${sp.wynik}` : ""}</Text>
      ))}
      <Pressable style={[st.przyciskMaly, { marginTop: 6, alignSelf: "flex-start" }]} onPress={() => { setPlan(!plan); setRywale(rywaleSparingowi(s)); }}>
        <Text style={st.przyciskMalyTekst}>{plan ? "Zamknij" : "＋ Zaplanuj sparing"} {plan ? "" : `(najbliższy wolny termin: ${fmtData(dataOkresu(s, dzienSparingu))})`}</Text>
      </Pressable>
      {plan && rywale.map((r, i) => (
        <Pressable key={i} style={[st.wiersz, { paddingVertical: 5, borderTopWidth: 1, borderTopColor: K.linia }]} onPress={() => { const b = zaplanujSparing(s, r.nazwa, r.typ, dzienSparingu); setPlan(false); odswiez(); if (b) komunikat(b); }}>
          <Text style={{ width: 24 }}>{r.typ === "zagraniczny" ? "🌍" : r.typ === "orlik" ? "🏟" : r.typ === "test" ? "🧪" : "⚽"}</Text>
          <View style={{ flex: 1 }}><Text style={[st.tekst, { fontSize: 13.5 }]}>{r.nazwa}</Text><Text style={st.maly}>{r.opis}</Text></View>
        </Pressable>
      ))}
      {testySzczebel(s) && <Text style={[st.maly, { marginTop: 6 }]}>🧪 Zawodnicy na testach trenują i grają sparingi z drużyną — z każdym sparingiem ocena ich umiejętności jest dokładniejsza (Transfery → Testy).</Text>}

      {kand.length > 0 && (
        <>
          <View style={[st.wiersz, { marginTop: 12, justifyContent: "space-between" }]}>
            <Text style={[st.naglowek, { marginTop: 0, flex: 1 }]}>👀 Wyróżnieni do pozyskania (za darmo)</Text>
            <Pressable onPress={() => { const n = odrzucWszystkichKandydatow(s); odswiez(); komunikat(`Odrzucono ${n} ${n === 1 ? "zawodnika" : "zawodników"} — lista wyczyszczona.`); }} style={[st.przyciskMaly, { borderColor: K.czerwony }]}>
              <Text style={[st.przyciskMalyTekst, { color: K.czerwony }]}>✕ Odrzuć wszystkich</Text>
            </Pressable>
          </View>
          <Text style={[st.maly, { marginTop: 2 }]}>Podpisz od razu, weź na testy (ocenisz go na treningach) albo odrzuć ✕ — odrzucony znika z listy i trafia na rynek wolnych zawodników.</Text>
          {kand.map((z) => (
            <View key={z.id} style={{ paddingVertical: 8, borderTopWidth: 1, borderTopColor: K.linia }}>
              <View style={[st.wiersz, { gap: 8 }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[st.tekst, { fontSize: 14 }]}>{z.imie} {z.nazwisko}</Text>
                  <Text style={st.maly}>{z.poz} · {z.wiek} l. · OVR ~{Math.floor(z.umiej)}{jestMlodziezowcem(z) ? " · młodzieżowiec" : ""}</Text>
                </View>
                <Pressable accessibilityLabel={`Odrzuć ${z.imie} ${z.nazwisko}`} hitSlop={6} onPress={() => { odrzucKandydata(s, z.id); odswiez(); }}
                  style={{ width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", borderWidth: 1.5, borderColor: K.czerwony, backgroundColor: "rgba(255,90,90,0.08)" }}>
                  <Text style={{ color: K.czerwony, fontSize: 17, fontWeight: "900" }}>✕</Text>
                </Pressable>
              </View>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 6 }}>
              <Pressable style={[st.przyciskMaly, { flexGrow: 1, minHeight: 40, alignItems: "center", justifyContent: "center", marginBottom: 0, borderColor: K.zielony }]} onPress={() => { const b = pozyskajKandydata(s, z.id); odswiez(); komunikat(b ?? `Rozmowy kontraktowe z ${narzOsoby(z)} — oczekiwania jutro (Transfery → Negocjacje).`); }}>
                <Text style={[st.przyciskMalyTekst, { color: K.zielony }]}>🤝 Negocjuj</Text>
              </Pressable>
              {testySzczebel(s) && (
                <Pressable style={[st.przyciskMaly, { flexGrow: 1, minHeight: 40, alignItems: "center", justifyContent: "center", marginBottom: 0, borderColor: K.niebieski }]} onPress={() => { const b = kandydatNaTesty(s, z.id); odswiez(); komunikat(b ?? `${z.imie} ${z.nazwisko} na testach (Transfery → Testy).`); }}>
                  <Text style={[st.przyciskMalyTekst, { color: K.niebieski }]}>Testy</Text>
                </Pressable>
              )}
              </View>
            </View>
          ))}
        </>
      )}

      {raport && (
        <View style={{ marginTop: 10, backgroundColor: K.karta2, borderRadius: 10, padding: 10, ...szklo3D }}>
          <Text style={[st.maly, { fontWeight: "800", color: K.tekst }]}>{raport.ikona} {raport.data} — {raport.tytul}</Text>
          {raport.wpisy.map((w, i) => <Text key={i} style={[st.maly, { marginTop: 3 }]}>{w}</Text>)}
        </View>
      )}
      <PrzyciskUefa s={s} data={d} odswiez={odswiez} />
      <PrzyciskSuperpucharu s={s} data={d} odswiez={odswiez} />
      <Pressable style={[st.przycisk, { marginHorizontal: 0, marginTop: 12, marginBottom: 0 }]} onPress={() => {
          const urlop = (x: typeof o) => x.dzien < x.dniUrlopu;
          const stary = { data: d, nazwa: nazwaDnia(d), ikona: urlop(o) ? "🏖" : "🏃", tytul: urlop(o) ? "Urlop" : "Przygotowania" };
          dalejDzien(s); odswiez();
          if (s.okres) { const n = dataOkresu(s); setPrzejscie({ stary, nowy: { data: n, nazwa: nazwaDnia(n), ikona: urlop(s.okres) ? "🏖" : "🏃", tytul: urlop(s.okres) ? `Urlop — dzień ${s.okres.dzien + 1}` : `Przygotowania — dzień ${s.okres.dzien - s.okres.dniUrlopu + 1}` } }); }
        }}>
          <Text style={st.przyciskTekst}>Dalej ›</Text>
        </Pressable>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
        {(() => { const sp = o.sparingi.find((x) => x.dzien === o.dzien && !x.wynik); const rk = sp && Object.values(s.kluby).find((x) => x.nazwa === sp.rywal && x.id !== s.mojKlub); if (!sp) return null;
          return (
            <Pressable style={[st.przyciskMaly, { flexGrow: 1, minHeight: 44, alignItems: "center", justifyContent: "center", marginBottom: 0, borderColor: M.akcent }]} onPress={() => { if (rk) setSparingLive([s.mojKlub, rk.id]); else komunikat(`Sparing z „${sp.rywal}” to ekipa spoza lig — wynik poznasz po kliknięciu „Dalej”.`); }}>
              <Text style={[st.przyciskMalyTekst, { color: M.akcent }]}>{rk ? "📺 Sparing na żywo" : "🤝 Sparing dziś"}</Text>
            </Pressable>
          ); })()}
        <Pressable style={[st.przyciskMaly, { flexGrow: 1, minHeight: 44, alignItems: "center", justifyContent: "center", marginBottom: 0, borderColor: K.niebieski }]} onPress={() => {
          if (o.dzien < o.dniUrlopu) { let g = 0; while (s.okres && s.okres.dzien < s.okres.dniUrlopu && g++ < 200) dalejDzien(s); }
          else doMeczu(s);
          odswiez();
        }}>
          <Text style={[st.przyciskMalyTekst, { color: K.niebieski }]}>{o.dzien < o.dniUrlopu ? "⏩ Koniec urlopu" : "⏩ Do startu rozgrywek"}</Text>
        </Pressable>
      </View>
      <View style={{ marginTop: 8 }}><PrzyciskPrzewijania s={s} odswiez={odswiez} /></View>
      {sparingLive && <MeczNaZywo s={s} para={sparingLive} puchar={{ nazwa: `Sparing — ${s.kluby[sparingLive[1]]?.nazwa ?? ""}`, dogrywka: false, neutralny: false, remis: true }} onAnuluj={() => setSparingLive(null)} onKoniec={(m) => { s.meczLiveSparing = m; setSparingLive(null); dalejDzien(s); odswiez(); komunikat("Sparing rozegrany — relacja w zakładce Mecze."); }} />}
    </View>
  );
}
