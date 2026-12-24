// Mecz europejski klubu gracza w dniu kalendarza (LM / LE / LK): karta z rywalem i przycisk „na żywo” (MeczNaZywo z zasadami UEFA:
// 5 zmian w 3 przerwach, 12 rezerwowych, dwumecz z dogrywką i karnymi). Rozliczenie — generatorPucharowEuropejskich (przez most).
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { StanGry } from "../engine/types";
import { dalejDzien } from "../engine/dzien";
import { meczUefaDnia, ustawMeczUefaNaZywo, zaladujUefa } from "../engine/generatorPucharowEuropejskich/most";
import { MeczNaZywo, zapisanyMecz } from "./MeczNaZywo";
import { K, st } from "./styl";
import { M } from "./motyw";
import type { PerspektywaZawodnika } from "./perspektywaKalendarza";

/** Ten sam przycisk w karierze menedżera i zawodnika (`zawodnik`: mecz oczami zawodnika, po meczu dzień kariery zawodnika). */
export function PrzyciskUefa({ s, data, odswiez, pokazMecz, zawodnik }: { s: StanGry; data: Date; odswiez: () => void; pokazMecz?: () => void; zawodnik?: PerspektywaZawodnika }) {
  const [live, setLive] = useState(false);
  useEffect(() => { zaladujUefa().catch(() => {}); }, []); // silnik pucharów europejskich w tle (nadrabia dni po załadowaniu)
  const mu = meczUefaDnia(s, data);
  if (!mu) return null;
  const zapis = mu.para && !s.meczLiveUefa ? zapisanyMecz(s, mu.para) : null;
  return (
    <View style={{ marginTop: 10, padding: 10, borderRadius: 10, borderWidth: 1, borderColor: M.akcent, backgroundColor: K.karta2 }}>
      <Text style={[st.maly, { color: M.akcent, fontWeight: "900" }]}>⭐ {mu.nazwa.toUpperCase()} · {mu.etap}</Text>
      <Text style={[st.tekst, { fontWeight: "800", marginTop: 2 }]}>{mu.uSiebie ? `${s.kluby[s.mojKlub]?.nazwa} — ${mu.rywal}` : `${mu.rywal} — ${s.kluby[s.mojKlub]?.nazwa}`} · {mu.m.godz}</Text>
      {mu.puchar.bilans ? <Text style={st.maly}>Pierwszy mecz: {mu.puchar.bilans.g}:{mu.puchar.bilans.d} (z perspektywy gości rewanżu) · przy remisie w dwumeczu dogrywka i karne, bez goli na wyjeździe.</Text> : null}
      {s.meczLiveUefa ? <Text style={[st.maly, { color: K.zielony, marginTop: 4 }]}>Mecz obejrzany na żywo — wynik zostanie zaliczony po „Dalej”.</Text>
        : mu.para ? (
          <Pressable style={[st.przyciskMaly, { marginTop: 8, minHeight: 44, justifyContent: "center", alignItems: "center", borderColor: M.akcent }]} onPress={() => { ustawMeczUefaNaZywo(s, true, mu.para); setLive(true); }}>
            <Text style={[st.przyciskMalyTekst, { color: M.akcent }]}>{zapis ? "▶ Wznów mecz UEFA" : "📺 Mecz UEFA na żywo"}</Text>
          </Pressable>
        ) : <Text style={[st.maly, { marginTop: 4 }]}>Mecz zostanie rozegrany po „Dalej”.</Text>}
      {live && mu.para && (
        <MeczNaZywo s={s} para={mu.para} puchar={mu.puchar} zawodnikId={zawodnik?.zawodnikId}
          onAnuluj={() => { ustawMeczUefaNaZywo(s, false); setLive(false); }}
          onKoniec={(m) => { ustawMeczUefaNaZywo(s, false); s.meczLiveUefa = m; setLive(false); if (zawodnik) { zawodnik.poMeczu(m); return; } const mecz = dalejDzien(s); odswiez(); if (mecz) pokazMecz?.(); }} />
      )}
    </View>
  );
}
