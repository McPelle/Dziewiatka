// Legenda „mini-miasta” wokół stadionu (bez three.js — działa też bez WebGL i przy planie 2D): bramy, kasy, parkingi,
// gastronomia, sklep, służby dnia meczowego i otoczenie boiska w niższych ligach; co jest i co przybędzie z rozbudową.
// Plan: engine/miniMiasto (planMiniMiasta) — ten sam, z którego scena 3D stawia budki, kasy i auta.
import { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { Klub } from "../../engine/types";
import { planMiniMiasta } from "../../engine/miniMiasto";
import { K, st } from "../styl";
import { odm } from "../../engine/losuj";

const SKALA = { boisko: "boisko bez trybun", male: "mały obiekt", srednie: "stadion średni", duze: "duży stadion", arena: "arena" } as const;

export function LegendaMiniMiasta({ klub }: { klub: Klub }) {
  const [otwarta, setOtwarta] = useState(false);
  const p = useMemo(() => planMiniMiasta({ klub, widzowie: Math.round((klub.pojemnosc ?? 0) * 0.6), goscie: Math.round((klub.pojemnosc ?? 0) * 0.03) }), // eslint-disable-line react-hooks/exhaustive-deps
    [klub.id, klub.poziom, klub.pojemnosc, klub.obiekty?.parking, klub.obiekty?.kasy, klub.obiekty?.gastronomia, klub.obiekty?.sklep, klub.obiekty?.toalety, klub.obiekty?.strefaKibica]);
  const miejsc = p.parkingi.reduce((a, x) => a + x.miejsc, 0);
  const skrot = [SKALA[p.skala], p.masowa ? "impreza masowa" : "poniżej 1000 miejsc", p.kolowroty ? odm(p.kolowroty, "kołowrót", "kołowroty", "kołowrotów") : odm(p.bramy.length, "furtka", "furtki", "furtek"),
    miejsc ? `parking: ${odm(miejsc, "miejsce", "miejsca", "miejsc")}` : "auta na trawie", odm(p.gastronomia.length, "punkt z jedzeniem", "punkty z jedzeniem", "punktów z jedzeniem")].join(" · ");
  return (
    <View style={{ marginTop: 8 }}>
      <Pressable onPress={() => setOtwarta(!otwarta)}>
        <Text style={[st.tekst, { fontWeight: "700" }]}>🎟 Wokół stadionu {otwarta ? "▴" : "▾"}</Text>
        <Text style={st.maly}>{skrot}</Text>
      </Pressable>
      {otwarta && (
        <View style={{ marginTop: 6 }}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 4 }}>
            {p.legenda.map((l) => (
              <Text key={l.nazwa} style={[st.maly, { fontSize: 11, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, borderWidth: 1, borderColor: l.jest ? K.akcent : K.linia, color: l.jest ? K.tekst : K.szary }]}>
                {l.jest ? "✓" : "🔒"} {l.nazwa}{!l.jest && l.wymog ? ` (${l.wymog})` : ""}
              </Text>
            ))}
          </View>
          <View style={{ marginTop: 6 }}>
            {!!p.bramy.length && <Text style={[st.maly, { fontSize: 11.5 }]}>🚪 Wejścia: {p.bramy.map((b) => b.dla === "furtka" ? "furtka" : `${b.nr ? "brama " + b.nr : "brama"}${b.dla === "goscie" ? " (goście)" : b.dla === "vip" ? " (VIP)" : b.dla === "media" ? " (media)" : b.dla === "rodzinna" ? " (rodzinna)" : ""}`).join(", ")}{p.kasy ? ` · kasy: ${p.kasy}` : ""}</Text>}
            {!!p.parkingi.length && <Text style={[st.maly, { fontSize: 11.5 }]}>🅿️ {p.parkingi.map((x) => `${x.nazwa} ${x.miejsc}`).join(" · ")}</Text>}
            {!!p.gastronomia.length && <Text style={[st.maly, { fontSize: 11.5 }]}>🌭 {p.gastronomia.slice(0, 8).map((g) => g.nazwa).join(", ")}{p.gastronomia.length > 8 ? ` i ${p.gastronomia.length - 8} więcej` : ""}</Text>}
            {p.sklep && <Text style={[st.maly, { fontSize: 11.5 }]}>🧣 {p.sklep.nazwa}{p.sklep.rodzaj === "stolik" ? " (stolik przy wejściu)" : p.sklep.rodzaj === "kontener" ? " (kontener)" : p.sklep.rodzaj === "megastore" ? " (megastore)" : ""}</Text>}
            {(p.sluzby.karetki > 0 || p.sluzby.radiowozy > 0 || p.sluzby.wozyTV > 0) && <Text style={[st.maly, { fontSize: 11.5 }]}>🚑 W dniu meczu: {[p.sluzby.karetki && odm(p.sluzby.karetki, "karetka", "karetki", "karetek"), p.sluzby.radiowozy && odm(p.sluzby.radiowozy, "radiowóz", "radiowozy", "radiowozów"), p.sluzby.wozyTV && odm(p.sluzby.wozyTV, "wóz TV", "wozy TV", "wozów TV"), p.sluzby.strazPozarna && "straż pożarna"].filter(Boolean).join(", ")}</Text>}
            {p.nizsze && <Text style={[st.maly, { fontSize: 11.5 }]}>🪧 Bandy na płocie: {p.nizsze.banery.slice(0, 6).join(", ")}{p.nizsze.banery.length > 6 ? "…" : ""} · {p.nizsze.bilet}</Text>}
            {p.ciekawostki.slice(0, 4).map((c, i) => <Text key={i} style={[st.maly, { fontSize: 11.5, color: K.szary }]}>• {c}</Text>)}
          </View>
        </View>
      )}
    </View>
  );
}
