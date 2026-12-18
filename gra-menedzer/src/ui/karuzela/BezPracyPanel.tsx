// Okres „trener bez pracy” (engine/karuzelaTrenerska/bezPracy): stan przerwy, plan tygodnia, kurs licencyjny, oferty,
// dziennik przerwy. Wyświetlany na Pulpicie, gdy trener jest bez klubu (nad dawną listą klubów od agenta).
import { useState } from "react";
import { Alert, Platform, Pressable, Text, View } from "react-native";
import { Herb } from "../Herb";
import { TekstZIkona } from "../Ikona";
import { K, st } from "../styl";
import { M } from "../motyw";
import { zl } from "../format";
import { nazwaLigi } from "../../data/nazwyLigOficjalne";
import { KURSY, nastepnaLicencja } from "../../engine/licencje";
import {
  AKTYWNOSCI, czekajDoOferty, czekajTydzien, kursBezKlubu, odrzucOferteBezPracy, opisRenomy, przyjmijOferteBezPracy, renomaTrenera, stanKaruzeli, ustawPlan, zapewnijBezPracy,
  type AktywnoscBezPracy,
} from "../../engine/karuzelaTrenerska";
import type { StanGry } from "../../engine/types";
import { komunikat } from "../okna";

const info = (t: string) => komunikat(t); // okno w stylu gry (ui/okna)
const POWOD: Record<string, string> = { zwolniony: "zwolnienie", wygasl: "koniec umowy", rezygnacja: "rezygnacja", porozumienie: "porozumienie stron" };

function Pasek({ v, kolor }: { v: number; kolor: string }) {
  return <View style={{ height: 6, backgroundColor: K.linia, borderRadius: 3, marginTop: 3 }}><View style={{ width: `${Math.max(2, Math.min(100, v))}%`, height: 6, backgroundColor: kolor, borderRadius: 3 }} /></View>;
}

export function BezPracyPanel({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const [czeka, setCzeka] = useState(false);
  const [ost, setOst] = useState<string[]>([]);
  const bp = zapewnijBezPracy(s);
  if (!bp) return null;
  const renoma = renomaTrenera(s);
  const cel = nastepnaLicencja(s);
  const kurs = s.kursLicencji;
  const krok = (f: () => string[]) => { setCzeka(true); setTimeout(() => { try { setOst(f().slice(-4)); } finally { setCzeka(false); odswiez(); } }, 30); };
  return (
    <View>
      <View style={[st.karta, { borderColor: M.akcent, borderWidth: 1 }]}>
        <Text style={st.naglowek}>🧭 Trener bez klubu · {bp.tygodnie} {bp.tygodnie === 1 ? "tydzień" : "tyg."}</Text>
        <Text style={st.maly}>Ostatnio: {bp.klub} ({POWOD[bp.powod] ?? bp.powod}). Świat gra dalej — liga, puchary, karuzela trenerska.</Text>
        <View style={[st.wiersz, { gap: 12, marginTop: 8 }]}>
          <View style={{ flex: 1 }}><Text style={st.maly}>Renoma: <Text style={{ color: K.tekst, fontWeight: "800" }}>{renoma}</Text> · {opisRenomy(renoma)}</Text><Pasek v={renoma} kolor={M.akcent} /></View>
          <View style={{ flex: 1 }}><Text style={st.maly}>Świeżość: <Text style={{ color: K.tekst, fontWeight: "800" }}>{bp.swiezosc}</Text></Text><Pasek v={bp.swiezosc} kolor={K.zielony} /></View>
        </View>
        <Text style={[st.maly, { marginTop: 6 }]}>💰 Oszczędności: <Text style={{ color: K.tekst, fontWeight: "800" }}>{zl(bp.portfel)}</Text> · 🎓 UEFA {s.trenerLicencja ?? "C"}{kurs ? ` · kurs UEFA ${kurs.cel}: ${kurs.pozostalo} tyg. do egzaminu` : ""} · staże {bp.staze} · TV {bp.wystepyTV}</Text>
        {bp.staz ? <Text style={[st.maly, { marginTop: 4, color: K.niebieski }]}>🧳 Staż w toku: {bp.staz.klub}{bp.staz.kraj ? ` (${bp.staz.kraj})` : ""} — jeszcze {bp.staz.tygodnie} tyg.</Text> : null}
      </View>

      {bp.oferty.length > 0 && (
        <View style={[st.karta, { borderColor: K.zielony, borderWidth: 1 }]}>
          <Text style={st.naglowek}>📨 Telefony od klubów</Text>
          {bp.oferty.map((o, i) => { const kl = s.kluby[o.klubId]; if (!kl) return null; return (
            <View key={o.klubId} style={{ paddingVertical: 8, borderTopWidth: i ? 1 : 0, borderTopColor: K.linia }}>
              <View style={st.wiersz}>
                <Herb klub={kl} rozmiar={34} />
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={[st.tekst, { fontWeight: "800" }]} numberOfLines={1}>{kl.nazwa}{o.tymczasowy ? " · strażak" : ""}</Text>
                  <Text style={st.maly} numberOfLines={2}>{nazwaLigi(s.ligi[kl.poziom - 1]?.nazwa)} · {o.powod}</Text>
                </View>
              </View>
              <Text style={[st.maly, { marginTop: 4 }]}>💰 {zl(o.pensja)}/sezon · 📄 {o.tymczasowy ? "do końca sezonu" : `${o.lata} ${o.lata === 1 ? "sezon" : "sezony"}`} · 🎯 {o.cel}{o.premia ? ` · premia ${zl(o.premia)}` : ""} · ważna {o.wazneTygodni} tyg.</Text>
              {o.warunkowo ? <Text style={[st.maly, { color: K.czerwony, marginTop: 2 }]}>⚠ {o.warunkowo}</Text> : null}
              <View style={[st.wiersz, { gap: 6, marginTop: 6 }]}>
                <Pressable style={[st.przyciskMaly, { borderColor: K.zielony }]} onPress={() => { const b = przyjmijOferteBezPracy(s, i); odswiez(); info(b ?? `Jesteś trenerem: ${kl.nazwa}.`); }}>
                  <TekstZIkona tekst="✅ Podpisz" styl={[st.przyciskMalyTekst, { color: K.zielony }]} kolorIkony={K.zielony} />
                </Pressable>
                <Pressable style={[st.przyciskMaly, { borderColor: K.czerwony }]} onPress={() => { odrzucOferteBezPracy(s, i); odswiez(); }}>
                  <Text style={[st.przyciskMalyTekst, { color: K.czerwony }]}>✖ Odmów</Text>
                </Pressable>
              </View>
            </View>
          ); })}
        </View>
      )}

      <View style={st.karta}>
        <Text style={st.naglowek}>🗓 Plan na tydzień</Text>
        <View style={[st.wiersz, { flexWrap: "wrap", gap: 6, marginTop: 6 }]}>
          {(Object.keys(AKTYWNOSCI) as AktywnoscBezPracy[]).map((a) => (
            <Pressable key={a} style={[st.przyciskMaly, bp.plan === a && { backgroundColor: M.akcent, borderColor: M.akcent }]} onPress={() => { const b = ustawPlan(s, a); if (b) info(b); odswiez(); }}>
              <TekstZIkona tekst={`${AKTYWNOSCI[a].ikona} ${AKTYWNOSCI[a].nazwa}`} styl={[st.przyciskMalyTekst, bp.plan === a ? { color: K.naZlocie } : {}]} kolorIkony={bp.plan === a ? K.naZlocie : K.tekst} />
            </Pressable>
          ))}
        </View>
        <Text style={[st.maly, { marginTop: 6 }]}>{AKTYWNOSCI[bp.plan].opis}</Text>
        {cel && !kurs ? (
          <Pressable style={[st.przyciskMaly, { marginTop: 8, borderColor: K.niebieski, alignSelf: "flex-start" }]} onPress={() => { const b = kursBezKlubu(s); odswiez(); info(b ?? `Zapisany na kurs UEFA ${cel}.`); }}>
            <TekstZIkona tekst={`🎓 Kurs UEFA ${cel} (${zl(KURSY[cel].koszt)}, ${KURSY[cel].tygodnie} tyg.)`} styl={[st.przyciskMalyTekst, { color: K.niebieski }]} kolorIkony={K.niebieski} />
          </Pressable>
        ) : null}
        <View style={[st.wiersz, { gap: 8, marginTop: 12 }]}>
          <Pressable disabled={czeka} style={[st.przycisk, { flex: 1, marginHorizontal: 0, opacity: czeka ? 0.5 : 1 }]} onPress={() => krok(() => czekajTydzien(s))}>
            <Text style={st.przyciskTekst}>{czeka ? "…" : "⏭ Tydzień dalej"}</Text>
          </Pressable>
          <Pressable disabled={czeka} style={[st.przyciskMaly, { justifyContent: "center", opacity: czeka ? 0.5 : 1 }]} onPress={() => krok(() => czekajDoOferty(s, 6))}>
            <Text style={st.przyciskMalyTekst}>⏩ Do oferty</Text>
          </Pressable>
        </View>
        {ost.length ? <Text style={[st.maly, { marginTop: 6, color: K.niebieski }]}>{ost.join(" · ")}</Text> : null}
      </View>

      <View style={st.karta}>
        <Text style={st.naglowek}>📓 Dziennik przerwy</Text>
        {bp.wpisy.slice(0, 8).map((w, i) => (
          <Text key={i} style={[st.maly, { marginTop: 4 }]}>{w.ikona} <Text style={{ color: K.tekst }}>tydz. {w.tydzien}</Text> — {w.tekst}</Text>
        ))}
        {stanKaruzeli(s).rozstania.length > 0 && <Text style={[st.maly, { marginTop: 8 }]}>Rozstania w karierze: {stanKaruzeli(s).rozstania.slice(-4).map((r) => `${r.klub} (${r.sezon}, ${r.typ})`).join(" · ")}</Text>}
      </View>
    </View>
  );
}
