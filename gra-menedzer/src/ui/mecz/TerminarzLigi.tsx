// Terminarz i wyniki kolejki całej ligi (każdy szczebel Twojej piramidy): wybór ligi i kolejki, wszystkie mecze z herbami
// i wynikami. Dotknięcie meczu → karta meczu (relacja albo zapowiedź) — src/ui/mecz/KartaMeczu.tsx.
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import type { StanGry } from "../../engine/types";
import { mojaLiga } from "../../engine/sezon";
import { dataKolejki, kalendarzSzczebla } from "../../engine/kalendarz";
import { nazwaLigi } from "../../data/nazwyLigOficjalne";
import { Herb } from "../Herb";
import { CZCIONKA, K, st } from "../styl";
import { M, akcentA } from "../motyw";
import type { MeczKarty } from "./KartaMeczu";

export function TerminarzLigi({ s, otworz }: { s: StanGry; otworz: (m: MeczKarty) => void }) {
  const moja = mojaLiga(s);
  const [li, setLi] = useState(() => Math.max(0, s.ligi.indexOf(moja)));
  const liga = s.ligi[li] ?? moja;
  const n = liga.terminarz.length;
  const [kol, setKol] = useState(() => Math.min(Math.max(0, n - 1), s.kolejka));
  const r = Math.min(Math.max(0, kol), Math.max(0, n - 1));
  if (!n) return null;
  const kal = kalendarzSzczebla(liga.nazwa, liga.poziom ?? li + 1);
  const data = dataKolejki(s.sezon, n, r, kal).tekst;
  const pary = liga.terminarz[r] ?? [];
  const wyniki = liga.wyniki[r] ?? [];
  const pauzuje = liga.kluby.filter((id) => !pary.some(([a, b]) => a === id || b === id));
  const Strzalka = ({ t, d }: { t: string; d: number }) => (
    <Pressable onPress={() => setKol(Math.min(n - 1, Math.max(0, r + d)))} disabled={(d < 0 && r === 0) || (d > 0 && r >= n - 1)} style={{ width: 40, height: 36, alignItems: "center", justifyContent: "center", borderRadius: 10, backgroundColor: K.karta2, opacity: (d < 0 && r === 0) || (d > 0 && r >= n - 1) ? 0.35 : 1 }}>
      <Text style={{ color: K.tekst, fontSize: 16, fontWeight: "900" }}>{t}</Text>
    </Pressable>
  );
  return (
    <View style={st.karta}>
      <Text style={st.naglowek}>Terminarz i wyniki ligi</Text>
      {s.ligi.length > 1 && <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
        {s.ligi.map((l, i) => (
          <Pressable key={i} onPress={() => { setLi(i); setKol(Math.min(Math.max(0, l.terminarz.length - 1), s.kolejka)); }} style={[st.chip, { marginRight: 6, marginBottom: 0 }, li === i && st.chipAktywny]}>
            <Text style={[{ color: K.tekst, fontSize: 12.5, fontWeight: "700" }, li === i && st.chipTekstAktywny]} numberOfLines={1}>{nazwaLigi(l.nazwa)}</Text>
          </Pressable>))}
      </ScrollView>}
      <View style={[st.wiersz, { gap: 8, marginBottom: 6 }]}>
        <Strzalka t="◀" d={-1} />
        <View style={{ flex: 1, alignItems: "center" }}>
          <Text style={{ color: r === s.kolejka ? M.akcent : K.tekst, fontWeight: "900", fontSize: 15, fontFamily: CZCIONKA }}>{r + 1}. kolejka</Text>
          <Text style={st.maly}>{data}</Text>
        </View>
        <Strzalka t="▶" d={1} />
      </View>
      {pary.map(([d, g], i) => {
        const w = wyniki.find((x) => x && x.dom === d && x.gosc === g);
        const kd = s.kluby[d], kg = s.kluby[g]; if (!kd || !kg) return null;
        const moj = d === s.mojKlub || g === s.mojKlub;
        return (
          <Pressable key={i} onPress={() => otworz({ dom: d, gosc: g, wynik: w ?? null, liga, kolejka: r, rozgrywki: nazwaLigi(liga.nazwa), data })}
            style={({ pressed }) => [st.wiersz, { minHeight: 44, paddingVertical: 5, borderTopWidth: 1, borderTopColor: K.linia, gap: 6, opacity: pressed ? 0.6 : 1 }, moj && { backgroundColor: akcentA(0.08), borderRadius: 8 }]}>
            <Text numberOfLines={2} style={[st.tekst, { flex: 1, fontSize: 13, textAlign: "right", fontWeight: d === s.mojKlub ? "900" : "600" }]}>{kd.nazwa}</Text>
            <Herb klub={kd} rozmiar={20} />
            <View style={{ minWidth: 50, paddingVertical: 3, borderRadius: 6, backgroundColor: w ? "rgba(0,0,0,0.3)" : "transparent", borderWidth: 1, borderColor: w ? K.linia : "transparent" }}>
              <Text style={{ color: w ? K.tekst : K.szary, fontWeight: "900", textAlign: "center", fontSize: 14 }}>{w ? (w.anulowany ? "anul." : `${w.gd}:${w.gg}${w.walkower ? " vo" : ""}`) : "–:–"}</Text>
            </View>
            <Herb klub={kg} rozmiar={20} />
            <Text numberOfLines={2} style={[st.tekst, { flex: 1, fontSize: 13, fontWeight: g === s.mojKlub ? "900" : "600" }]}>{kg.nazwa}</Text>
          </Pressable>
        );
      })}
      {pauzuje.length > 0 && <Text style={[st.maly, { marginTop: 6 }]}>Pauzuje: {pauzuje.map((id) => s.kluby[id]?.nazwa).filter(Boolean).join(", ")}</Text>}
    </View>
  );
}
