import { narzOsoby, imieINazwisko } from "../engine/odmiana";
import { TekstZIkona } from "./Ikona";
import { PrzyciskPrzewijania } from "./Przewijanie";
import { PrzejscieDnia, type DzienKarty } from "./PrzejscieDnia";
import { useState } from "react";
import { Alert, Platform, Pressable, Text, View } from "react-native";
import { KalendarzMiesiac } from "./KalendarzMiesiac";
import { MeczNaZywo } from "./MeczNaZywo";
import { PrzyciskUefa } from "./PrzyciskUefa";
import { PrzyciskSuperpucharu } from "./PrzyciskSuperpucharu";
import { PrzyciskSuperpucharuUefa } from "./PrzyciskSuperpucharuUefa";
import { dalejDzien, doMeczu, fmtData } from "../engine/dzien";
import { dataOkresu, dniRazem, nazwaDnia, kandydatNaTesty, odrzucKandydata, odrzucWszystkichKandydatow, pozyskajKandydata, skrocUrlop, testySzczebel } from "../engine/okres";
import type { StanGry } from "../engine/types";
import { jestMlodziezowcem } from "../engine/swiat";
import { CZCIONKA, K, pasek3D, st, szklo3D } from "./styl";
import { M } from "./motyw";
import { SekcjeOkresu } from "./SekcjeOkresu";
import { odm } from "../engine/losuj";
import { kartaDnia, type PerspektywaZawodnika } from "./perspektywaKalendarza";
import { dalejDzienWEtapach } from "./dzienEtapami"; // 2.1.25: „Dalej” etapami
import type { MeczDniaZawodnika } from "../engine/karieraZawodnika/mecz";
import { komunikat, potwierdz } from "./okna";
import { zasadySparingu } from "../engine/meczNaZywo"; // S6: sparing — IFAB 3.2 „Other matches”

// komunikaty w stylu gry (ui/okna) — bez systemowych okienek

/** Panel okresu przygotowawczego (lato / zima): dni, urlop (z możliwością skrócenia), obóz, sparingi, testy, kandydaci.
 *  W karierze zawodnika (`zawodnik`) ten sam panel bez decyzji menedżera (urlop, obóz, kandydaci ustala klub). */
export function PanelOkresu({ s, odswiez, zawodnik }: { s: StanGry; odswiez: () => void; zawodnik?: PerspektywaZawodnika }) {
  const [plan, setPlan] = useState(false);
  const o = s.okres!;
  const d = dataOkresu(s);
  const razem = dniRazem(o);
  const raport = zawodnik ? zawodnik.raport : s.raportyDni?.[0];
  const md: MeczDniaZawodnika | null = zawodnik ? zawodnik.meczDnia : null;
  const [miesiac, setMiesiac] = useState(false);
  const [sparingLive, setSparingLive] = useState<[string, string] | null>(null);
  const [przejscie, setPrzejscie] = useState<{ stary: DzienKarty; nowy?: DzienKarty; licz?: () => DzienKarty | null; liczEtapami?: (gotowe: (n: DzienKarty | null) => void) => void } | null>(null);
  const kand = zawodnik ? [] : (o.kandydaci ?? []).map((id) => s.zawodnicy[id]).filter((z) => z && !z.klubId);
  return (
    <View style={[st.karta, { borderColor: K.niebieski, borderWidth: 1 }]}>
      {przejscie && <PrzejscieDnia stary={przejscie.stary} nowy={przejscie.nowy} licz={przejscie.licz} liczEtapami={przejscie.liczEtapami} onKoniec={() => setPrzejscie(null)} />}
      <View style={[st.wiersz, { alignItems: "flex-start", gap: 10 }]}>
        <Text style={{ flex: 1, color: K.niebieski, fontWeight: "900", fontSize: 12, letterSpacing: 0.6, fontFamily: CZCIONKA, lineHeight: 17 }}>
          {o.rodzaj === "lato" ? "☀️ OKRES LETNI" : "❄️ PRZERWA ZIMOWA"}{"\n"}{nazwaDnia(d).toUpperCase()} {fmtData(d)}
        </Text>
        <Pressable onPress={() => setMiesiac(true)} style={[st.przyciskMaly, { paddingVertical: 6 }]}><TekstZIkona tekst={`📅 Miesiąc`} styl={st.przyciskMalyTekst} /></Pressable>
      </View>
      <KalendarzMiesiac s={s} widoczny={miesiac} onClose={() => setMiesiac(false)} odswiez={odswiez} zawodnik={zawodnik} />
      <Text style={[st.tekst, { fontSize: 17, fontWeight: "900", marginTop: 6 }]}>
        {o.dzien < o.dniUrlopu ? `🏖 Urlop — dzień ${o.dzien + 1} z ${o.dniUrlopu}` : `🏃 Przygotowania — dzień ${o.dzien - o.dniUrlopu + 1} z ${o.dniPrzygotowan}`}
      </Text>
      <View style={{ height: 6, backgroundColor: K.karta2, borderRadius: 3, marginTop: 8, overflow: "hidden", ...pasek3D }}>
        <View style={{ width: `${(o.dzien / razem) * 100}%`, height: 6, backgroundColor: K.niebieski }} />
      </View>
      <Text style={[st.maly, { marginTop: 4 }]}>Start {o.rodzaj === "lato" ? "sezonu" : "rundy wiosennej"} za {razem - o.dzien === 1 ? "1 dzień" : `${razem - o.dzien} dni`}.{o.skroconyUrlop ? ` Urlop skrócony o ${o.skroconyUrlop} dni.` : ""}</Text>

      {!zawodnik && o.faza === "urlop" && o.dzien < o.dniUrlopu && (
        <View style={[st.wiersz, { gap: 6, marginTop: 8, flexWrap: "wrap" }]}>
          {[3, 7].map((n) => (
            <Pressable key={n} style={[st.przyciskMaly, { borderColor: M.akcent }]} onPress={() => {
              potwierdz(`Skrócić urlop o ${odm(n, "dzień", "dni", "dni")}? Dłuższe przygotowania, ale zawodnicy będą niezadowoleni (morale ↓, zaufanie do trenera ↓).`, () => { const b = skrocUrlop(s, n); odswiez(); if (b) komunikat(b); }, "Skróć");
            }}>
              <TekstZIkona tekst={`✂ Skróć urlop o ${odm(n, "dzień", "dni", "dni")}`} styl={[st.przyciskMalyTekst, { color: M.akcent }]} kolorIkony={M.akcent} />
            </Pressable>
          ))}
        </View>
      )}

      {!zawodnik && <SekcjeOkresu s={s} odswiez={odswiez} />}
      {zawodnik && (() => { const sp = o.sparingi.filter((x) => x.dzien >= o.dzien && !x.wynik).slice(0, 3); return sp.length ? <Text style={[st.maly, { marginTop: 8 }]}>🤝 Sparingi: {sp.map((x) => `${fmtData(dataOkresu(s, x.dzien))} — ${x.rywal}`).join(" · ")}{o.oboz ? ` · ⛺ obóz od ${fmtData(dataOkresu(s, o.oboz.od))}` : ""}</Text> : null; })()}
      {!zawodnik && testySzczebel(s) && <Text style={[st.maly, { marginTop: 6 }]}>🧪 Zawodnicy na testach trenują i grają sparingi z drużyną — z każdym sparingiem ocena ich umiejętności jest dokładniejsza (Transfery → Testy).</Text>}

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
                <Pressable accessibilityLabel={`Odrzuć ${imieINazwisko(z)}`} hitSlop={6} onPress={() => { odrzucKandydata(s, z.id); odswiez(); }}
                  style={{ width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", borderWidth: 1.5, borderColor: K.czerwony, backgroundColor: "rgba(255,90,90,0.08)" }}>
                  <Text style={{ color: K.czerwony, fontSize: 17, fontWeight: "900" }}>✕</Text>
                </Pressable>
              </View>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 6 }}>
              <Pressable style={[st.przyciskMaly, { flexGrow: 1, minHeight: 40, alignItems: "center", justifyContent: "center", marginBottom: 0, borderColor: K.zielony }]} onPress={() => { const b = pozyskajKandydata(s, z.id); odswiez(); komunikat(b ?? `Rozmowy kontraktowe z ${narzOsoby(z)} — oczekiwania jutro (Transfery → Negocjacje).`); }}>
                <TekstZIkona tekst={`🤝 Negocjuj`} styl={[st.przyciskMalyTekst, { color: K.zielony }]} kolorIkony={K.zielony} />
              </Pressable>
              {testySzczebel(s) && (
                <Pressable style={[st.przyciskMaly, { flexGrow: 1, minHeight: 40, alignItems: "center", justifyContent: "center", marginBottom: 0, borderColor: K.niebieski }]} onPress={() => { const b = kandydatNaTesty(s, z.id); odswiez(); komunikat(b ?? `${imieINazwisko(z)} na testach (Transfery → Testy).`); }}>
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
      <PrzyciskUefa s={s} data={d} odswiez={odswiez} zawodnik={zawodnik} />
      <PrzyciskSuperpucharu s={s} data={d} odswiez={odswiez} zawodnikId={zawodnik?.zawodnikId} onMecz={zawodnik?.zapiszMecz} />
      <PrzyciskSuperpucharuUefa s={s} data={d} odswiez={odswiez} zawodnikId={zawodnik?.zawodnikId} onMecz={zawodnik?.zapiszMecz} />
      <Pressable style={[st.przycisk, { marginHorizontal: 0, marginTop: 12, marginBottom: 0 }]} onPress={() => {
          if (zawodnik) { if (!zawodnik.pracuje) zawodnik.dalej(); return; } // dzień kariery zawodnika (ta sama kartka PrzejscieDnia)
          const urlop = (x: typeof o) => x.dzien < x.dniUrlopu;
          const stary = { data: d, nazwa: nazwaDnia(d), ikona: urlop(o) ? "🏖" : "🏃", tytul: urlop(o) ? "Urlop" : "Przygotowania" };
          // kartka pojawia się od razu, dzień liczony w tle jej animacji (PrzejscieDnia → licz) — bez zamrożenia przycisku
          const poDniu = () => { odswiez(); return s.okres ? kartaDnia(s) : null; };
          setPrzejscie({ stary, licz: () => { dalejDzien(s); return poDniu(); },
            // 2.1.25: dzień okresu przygotowawczego etapami (ui/dzienEtapami) — ten sam wynik co dalejDzien
            liczEtapami: (gotowe) => dalejDzienWEtapach(s, { gotowe: () => gotowe(poDniu()), blad: (e) => { console.error("Dalej — błąd dnia:", e); odswiez(); gotowe(null); } }) });
        }}>
          <Text style={st.przyciskTekst}>Dalej ›</Text>
        </Pressable>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
        {(() => { const sp = o.sparingi.find((x) => x.dzien === o.dzien && !x.wynik); const rk = sp && Object.values(s.kluby).find((x) => x.nazwa === sp.rywal && x.id !== s.mojKlub); if (!sp || (zawodnik && !md && rk)) return null;
          return (
            <Pressable style={[st.przyciskMaly, { flexGrow: 1, minHeight: 44, alignItems: "center", justifyContent: "center", marginBottom: 0, borderColor: M.akcent }]} onPress={() => { if (rk && zawodnik) zawodnik.zagraj(); else if (rk) setSparingLive([s.mojKlub, rk.id]); else komunikat(`Sparing z „${sp.rywal}” to ekipa spoza lig — wynik poznasz po kliknięciu „Dalej”.`); }}>
              <Text style={[st.przyciskMalyTekst, { color: M.akcent }]}>{rk ? "📺 Sparing na żywo" : "🤝 Sparing dziś"}</Text>
            </Pressable>
          ); })()}
        <Pressable style={[st.przyciskMaly, { flexGrow: 1, minHeight: 44, alignItems: "center", justifyContent: "center", marginBottom: 0, borderColor: K.niebieski }]} onPress={() => {
          if (zawodnik) { if (!zawodnik.pracuje) zawodnik.doMeczu(); return; }
          if (o.dzien < o.dniUrlopu) { let g = 0; while (s.okres && s.okres.dzien < s.okres.dniUrlopu && g++ < 200) dalejDzien(s); }
          else doMeczu(s);
          odswiez();
        }}>
          <Text style={[st.przyciskMalyTekst, { color: K.niebieski }]}>{zawodnik ? "⏩ Do meczu" : o.dzien < o.dniUrlopu ? "⏩ Koniec urlopu" : "⏩ Do startu rozgrywek"}</Text>
        </Pressable>
      </View>
      {!zawodnik && <View style={{ marginTop: 8 }}><PrzyciskPrzewijania s={s} odswiez={odswiez} /></View>}
      {sparingLive && <MeczNaZywo s={s} para={sparingLive} opcje={{ zasady: zasadySparingu(s) }} puchar={{ nazwa: `Sparing — ${s.kluby[sparingLive[1]]?.nazwa ?? ""}`, dogrywka: false, neutralny: false, remis: true }} onAnuluj={() => setSparingLive(null)} onKoniec={(m) => { setSparingLive(null); s.meczLiveSparing = m; dalejDzien(s); odswiez(); komunikat("Sparing rozegrany — relacja w zakładce Mecze."); }} />}
    </View>
  );
}
