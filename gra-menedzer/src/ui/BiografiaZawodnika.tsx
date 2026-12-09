// Sekcja „Biografia” w profilu zawodnika (engine/generatorKarier) — zwinięta: zajawka + 2 pierwsze części; rozwinięta: całość.
import { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { biografiaZawodnika } from "../engine/generatorKarier";
import type { StanGry, Zawodnik } from "../engine/types";
import { Sekcja } from "./komponenty";
import { CZCIONKA, K, st } from "./styl";
import { M } from "./motyw";

export function BiografiaZawodnika({ s, z }: { s: StanGry; z: Zawodnik }) {
  const [pelna, setPelna] = useState(false);
  const zyc = z.bio?.z?.length ?? 0;
  const bio = useMemo(() => { try { return biografiaZawodnika(s, z); } catch { return null; } }, [s, z, z.klubId, zyc, s.sezon]);
  if (!bio || !bio.sekcje.length) return null;
  const widoczne = pelna ? bio.sekcje : bio.sekcje.slice(0, 2);
  return (
    <Sekcja tytul="Biografia" ikona="📖" styl={{ marginHorizontal: 0, marginTop: 14 }}
      prawy={bio.sekcje.length > 2 ? <Pressable onPress={() => setPelna(!pelna)}><Text style={{ color: M.akcent, fontSize: 11, fontFamily: CZCIONKA }}>{pelna ? "zwiń ▴" : "więcej ▾"}</Text></Pressable> : undefined}>
      {widoczne.map((x) => (
        <View key={x.klucz} style={{ paddingVertical: 4 }}>
          <Text style={{ color: K.szary, fontSize: 11, fontWeight: "800", fontFamily: CZCIONKA, letterSpacing: 0.6 }}>{x.ikona} {x.tytul.toUpperCase()}</Text>
          {x.klucz === "zycie"
            ? x.tekst.map((t, i) => <Text key={i} style={[st.maly, { color: K.tekst, fontSize: 12.5, marginTop: 1 }]}>• {t}</Text>)
            : <Text style={[st.maly, { color: K.tekst, fontSize: 12.5, lineHeight: 18, marginTop: 1 }]}>{x.tekst.join(" ")}</Text>}
        </View>
      ))}
      {!pelna && bio.sekcje.length > 2 && (
        <Pressable onPress={() => setPelna(true)} accessibilityRole="button" style={{ minHeight: 44, justifyContent: "center", alignSelf: "flex-start", paddingRight: 12 }}>
          <Text style={[st.maly, { color: M.akcent }]}>Pokaż całą biografię ({bio.sekcje.length - 2} więcej)</Text>
        </Pressable>
      )}
    </Sekcja>
  );
}
