// STS Superpuchar Polski z udziałem klubu gracza: karta meczu w dniu Superpucharu (okres przygotowawczy albo pierwsze dni sezonu)
// i mecz na żywo (MeczNaZywo: jeden mecz na stadionie mistrza, przy remisie od razu rzuty karne — bez dogrywki). Po meczu —
// ceremonia wręczenia patery (MeczNaZywo → CeremoniaPucharu3D) i rozliczenie (engine/superpucharNaZywo.ts).
import { useState } from "react";
import { nazwaWyswietlana } from "../data/aliasyNazwKlubow";
import { Pressable, Text, View } from "react-native";
import type { StanGry } from "../engine/types";
import type { MeczLive } from "../engine/meczNaZywo";
import { rozliczSuperpuchar, superpucharGracza } from "../engine/superpucharNaZywo";
import type { OprawaMeczu } from "../engine/generatorPucharow/oprawa";
import { MeczNaZywo, zapisanyMecz } from "./MeczNaZywo";
import { K, st } from "./styl";
import { M } from "./motyw";

/** Ten sam przycisk w karierze menedżera i zawodnika (`zawodnikId`: mecz oczami zawodnika; `onMecz`: dziennik meczów zawodnika). */
export function PrzyciskSuperpucharu({ s, data, odswiez, onMecz, zawodnikId }: { s: StanGry; data: Date; odswiez: () => void; onMecz?: (m: MeczLive, rozgrywki: string) => void; zawodnikId?: string }) {
  const [live, setLive] = useState(false);
  const sp = superpucharGracza(s, data);
  if (!sp) return null;
  const [dom, gosc] = sp.para; const kd = s.kluby[dom], kg = s.kluby[gosc];
  const zapis = zapisanyMecz(s, sp.para);
  const oprawa: OprawaMeczu = { transmisja: "Kanał Stadion", medium: "tv", format: "STS Superpuchar Polski — transmisja na żywo", godz: "20:30", noc: false,
    obiekt: kd?.stadion ? `${kd.stadion}, ${kd.miasto}` : undefined, pojemnosc: kd?.pojemnosc, widzowie: kd ? Math.round(kd.pojemnosc * 0.8) : undefined,
    opis: ["📺 Kanał Stadion — mecz pokazywany w telewizji.", "🏆 Mistrz Polski kontra zdobywca Pucharu Polski, na stadionie mistrza.", "Trofeum: patera Superpucharu."], runda: "Superpuchar" };
  return (
    <View style={{ marginTop: 10, padding: 10, borderRadius: 10, borderWidth: 1, borderColor: M.akcent, backgroundColor: K.karta2 }}>
      <Text style={[st.maly, { color: M.akcent, fontWeight: "900" }]}>🏆 STS SUPERPUCHAR POLSKI · {sp.data.split("-").reverse().join(".")}</Text>
      <Text style={[st.tekst, { fontWeight: "800", marginTop: 2 }]}>{nazwaWyswietlana(kd?.nazwa)} — {nazwaWyswietlana(kg?.nazwa)} · 20:30</Text>
      <Text style={st.maly}>Jeden mecz na stadionie mistrza. Remis po 90 minutach — od razu rzuty karne, bez dogrywki.</Text>
      <View style={{ flexDirection: "row", gap: 8, marginTop: 8 }}>
        <Pressable style={[st.przyciskMaly, { flex: 1, minHeight: 44, justifyContent: "center", alignItems: "center", borderColor: M.akcent }]} onPress={() => setLive(true)}>
          <Text style={[st.przyciskMalyTekst, { color: M.akcent }]}>{zapis ? "▶ Wznów Superpuchar" : "📺 Superpuchar na żywo"}</Text>
        </Pressable>
      </View>
      {live && (
        <MeczNaZywo s={s} para={sp.para} zawodnikId={zawodnikId} puchar={{ nazwa: sp.nazwa, dogrywka: false, neutralny: false, oprawa }}
          onAnuluj={() => setLive(false)}
          onKoniec={(m) => {
            const karne = m.karne ? [m.karne.d.filter(Boolean).length, m.karne.g.filter(Boolean).length] : null;
            const domWygral = m.karne?.zwyciezca ? m.karne.zwyciezca === "dom" : m.gd > m.gg;
            onMecz?.(m, sp.nazwa); // kariera zawodnika: mecz w dzienniku meczów zawodnika
            rozliczSuperpuchar(s, domWygral, `${m.gd}:${m.gg}${karne ? ` (k. ${karne[0]}:${karne[1]})` : ""}`, true);
            setLive(false); odswiez();
          }} />
      )}
    </View>
  );
}
