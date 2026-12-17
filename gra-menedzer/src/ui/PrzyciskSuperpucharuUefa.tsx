// Paczka P3 (pkt 47) — Superpuchar UEFA z udziałem klubu gracza (zwycięzca LM albo LE): karta meczu w dniu meczu (sierpień,
// neutralny stadion wskazany przez UEFA) i mecz na żywo (MeczNaZywo: jeden mecz, przy remisie od razu rzuty karne — regulamin,
// art. 12). Po meczu — ceremonia (replika trofeum, 50 złotych i 50 srebrnych medali — art. 9) i rozliczenie
// (engine/superpucharUefa). Ten sam przycisk w karierze menedżera i zawodnika (jak PrzyciskSuperpucharu).
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { StanGry } from "../engine/types";
import type { MeczLive } from "../engine/meczNaZywo";
import { opisMeczuSuperpucharuUefa, rozliczSuperpucharUefa, superpucharUefaGracza } from "../engine/superpucharUefa";
import { goscSuperpucharuUefa } from "../engine/generatorPucharowEuropejskich/most";
import type { OprawaMeczu } from "../engine/generatorPucharow/oprawa";
import { MeczNaZywo, zapisanyMecz } from "./MeczNaZywo";
import { K, st } from "./styl";

export function PrzyciskSuperpucharuUefa({ s, data, odswiez, onMecz, zawodnikId }: { s: StanGry; data: Date; odswiez: () => void; onMecz?: (m: MeczLive, rozgrywki: string) => void; zawodnikId?: string }) {
  const [live, setLive] = useState(false);
  const sp = superpucharUefaGracza(s, data, (k) => goscSuperpucharuUefa(s, k));
  if (!sp) return null;
  const [lm, le] = sp.para; const kl = s.kluby[lm], ke = s.kluby[le];
  const op = opisMeczuSuperpucharuUefa(sp.sp);
  const zapis = zapisanyMecz(s, sp.para);
  const oprawa: OprawaMeczu = { transmisja: "Kanał Stadion", medium: "tv", format: "Superpuchar UEFA — transmisja na żywo", godz: sp.sp.godz, noc: true,
    obiekt: op.obiekt, opis: ["📺 Kanał Stadion — mecz pokazywany w telewizji.", "🏆 Zwycięzca Ligi Mistrzów kontra zwycięzca Ligi Europy, na neutralnym stadionie wskazanym przez UEFA.", "Stadion „czysty” — oprawa organizatora, bez reklam klubowych."], runda: "Superpuchar UEFA" };
  return (
    <View style={{ marginTop: 10, padding: 10, borderRadius: 10, borderWidth: 1, borderColor: "#f14d04", backgroundColor: K.karta2 }}>
      <Text style={[st.maly, { color: "#f14d04", fontWeight: "900", letterSpacing: 0.6 }]}>🏆 SUPERPUCHAR UEFA · {sp.sp.data.split("-").reverse().join(".")} · {sp.sp.godz}</Text>
      <Text style={[st.tekst, { fontWeight: "800", marginTop: 2 }]}>{kl?.nazwa} — {ke?.nazwa}</Text>
      <Text style={st.maly}>{op.obiekt}{sp.sp.kraj ? ` (${sp.sp.kraj})` : ""}. Zwycięzca Ligi Mistrzów kontra zwycięzca Ligi Europy — jeden mecz, przy remisie od razu rzuty karne.</Text>
      <View style={{ flexDirection: "row", gap: 8, marginTop: 8 }}>
        <Pressable style={[st.przyciskMaly, { flex: 1, minHeight: 44, justifyContent: "center", alignItems: "center", borderColor: "#f14d04" }]} onPress={() => setLive(true)}>
          <Text style={[st.przyciskMalyTekst, { color: "#f14d04" }]}>{zapis ? "▶ Wznów Superpuchar UEFA" : "📺 Superpuchar UEFA na żywo"}</Text>
        </Pressable>
      </View>
      {live && (
        <MeczNaZywo s={s} para={sp.para} zawodnikId={zawodnikId} puchar={{ nazwa: sp.nazwa, dogrywka: false, neutralny: true, oprawa }}
          onAnuluj={() => setLive(false)}
          onKoniec={(m) => {
            const karne = m.karne ? [m.karne.d.filter(Boolean).length, m.karne.g.filter(Boolean).length] : null;
            const lmWygral = m.karne?.zwyciezca ? m.karne.zwyciezca === "dom" : m.gd > m.gg;
            onMecz?.(m, sp.nazwa);
            rozliczSuperpucharUefa(s, lmWygral, `${m.gd}:${m.gg}${karne ? ` (k. ${karne[0]}:${karne[1]})` : ""}`, true);
            setLive(false); odswiez();
          }} />
      )}
    </View>
  );
}
