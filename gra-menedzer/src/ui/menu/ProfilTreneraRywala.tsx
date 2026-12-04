// Profil trenera rywala (karta w podglądzie klubu): styl gry i plan B, temperament, skłonność do ryzyka, jak reaguje
// w meczu (od której minuty rzuca drużynę do ataku, kiedy się cofa, czy zmienia wcześnie) — z tego samego charakteru,
// którym trener AI faktycznie prowadzi mecz (generatorAkcji/trenerAI: charakterTrenera z DNA trenera), więc profil
// mówi prawdę o zachowaniu rywala na boisku.
import { Text, View } from "react-native";
import { charakterTrenera, NAZWA_STYLU, type Temperament } from "../../engine/generatorAkcji/trenerAI";
import type { StanGry } from "../../engine/types";
import { M } from "../motyw";
import { CZCIONKA, K, st } from "../styl";

const TEMP: Record<Temperament, string> = { spokojny: "spokojny", nerwowy: "nerwowy przy linii", pragmatyk: "pragmatyk", hazardzista: "hazardzista", uparty: "uparty", analityk: "analityk" };

function Pasek({ et, v, lewo, prawo }: { et: string; v: number; lewo: string; prawo: string }) {
  return (
    <View style={{ marginTop: 6 }}>
      <Text style={[st.maly, { fontWeight: "800" }]}>{et}</Text>
      <View style={{ height: 6, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.1)", marginTop: 3 }}>
        <View style={{ position: "absolute", left: `${Math.round(Math.max(0, Math.min(1, v)) * 92)}%`, top: -2, width: 10, height: 10, borderRadius: 5, backgroundColor: M.akcent }} />
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 2 }}>
        <Text style={{ color: K.szary, fontSize: 10, fontFamily: CZCIONKA }}>{lewo}</Text>
        <Text style={{ color: K.szary, fontSize: 10, fontFamily: CZCIONKA }}>{prawo}</Text>
      </View>
    </View>
  );
}

export function ProfilTreneraRywala({ s, klubId }: { s: StanGry; klubId: string }) {
  let ch: ReturnType<typeof charakterTrenera>;
  try { ch = charakterTrenera(s, klubId); } catch { return null; }
  const zmiany = ch.zmianyPrzesun < -4 ? "zmienia wcześnie" : ch.zmianyPrzesun > 4 ? "zmienia późno" : "zmiany w typowych minutach";
  return (
    <View style={{ marginTop: 10, padding: 10, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.04)", borderWidth: 1, borderColor: K.linia }}>
      <Text style={[st.maly, { fontWeight: "900", color: M.akcent, letterSpacing: 0.5 }]}>PROFIL SZKOLENIOWCA</Text>
      <Text style={[st.tekst, { fontSize: 13, marginTop: 4 }]}>{ch.opis.charAt(0).toUpperCase() + ch.opis.slice(1)}.</Text>
      <Text style={[st.maly, { marginTop: 4 }]}>Styl: {NAZWA_STYLU[ch.styl]}{ch.styl2 !== ch.styl ? ` · plan B: ${NAZWA_STYLU[ch.styl2]}` : ""} · temperament: {TEMP[ch.temperament]}</Text>
      <Pasek et="Ryzyko" v={ch.ryzyko} lewo="asekurant" prawo="va banque" />
      <Pasek et="Elastyczność" v={ch.elastycznosc} lewo="trzyma się planu" prawo="reaguje na każdy ruch" />
      <Text style={[st.maly, { marginTop: 6 }]}>W meczu: przegrywając otwiera grę od ok. {ch.ofensywaOd}. min · prowadząc cofa zespół od ok. {ch.obronaOd}. min · {zmiany}{ch.przerwaMn > 1.2 ? " · chętnie zmienia w przerwie" : ""}.</Text>
    </View>
  );
}
