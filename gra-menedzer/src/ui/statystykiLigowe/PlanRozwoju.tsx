// Punkt 42: indywidualny plan rozwoju zawodnika (profil, tylko własny klub). Wybór do 3 celów z propozycji dopasowanych
// do zawodnika (KartaWyboru), rozmowa przy ustaleniu (reakcja zależna od ambicji i morale), postęp w trakcie sezonu
// i rozliczenie po sezonie (engine/statystykiLigowe/plan → rozliczPlany w pierwszym dniu nowego sezonu).
import { useState } from "react";
import { Text, View } from "react-native";
import type { StanGry, Zawodnik } from "../../engine/types";
import { ostatnieRozliczenie, postepPlanu, propozycjeCelow, ustalPlan, usunPlan, type CelPlanu } from "../../engine/statystykiLigowe";
import { KartaWyboru, KOL, ODST, PasekPostepu, Przycisk, TYP } from "../ds";
import { M } from "../motyw";
import { Sekcja } from "./wspolne";

const IKONA: Record<CelPlanu["r"], string> = {
  ovr: "📈", minuty: "⏱️", mecze: "👕", gole: "⚽", asysty: "🎯", czysteKonta: "🧤", ocena: "⭐", pozycja: "🧭", slabszaNoga: "🏃", waga: "⚖️", bezKartek: "⚠️",
};

export function PlanRozwojuKarta({ s, z, odswiez }: { s: StanGry; z: Zawodnik; odswiez: () => void }) {
  const [wybor, setWybor] = useState<number[] | null>(null);
  const [odp, setOdp] = useState<string | null>(null);
  if (z.klubId !== s.mojKlub) return null;
  const stan = postepPlanu(s, z);
  const rozl = ostatnieRozliczenie(s, z.id);
  const prop = wybor ? propozycjeCelow(s, z) : [];

  if (wybor) {
    return (
      <Sekcja tytul="Nowy plan rozwoju" licznik={`${wybor.length}/3`} wariant="wyrozniona" opis="Wybierz do trzech celów na sezon. Zawodnik usłyszy je w rozmowie, a po sezonie rozliczysz plan — dotrzymany podnosi morale i zaufanie, niedotrzymany (zwłaszcza obiecane minuty) je obniża.">
        <View style={{ marginHorizontal: -ODST.m }}>
          {prop.map((c, i) => (
            <KartaWyboru key={i} ikona={IKONA[c.r]} tytul={c.tekst} linieTytulu={2} indeks={i} zaznaczona={wybor.includes(i)}
              onPress={() => setWybor((w) => (w!.includes(i) ? w!.filter((x) => x !== i) : w!.length >= 3 ? w! : [...w!, i]))} />
          ))}
        </View>
        <View style={{ flexDirection: "row", gap: ODST.s, marginTop: ODST.m }}>
          <View style={{ flex: 1 }}><Przycisk tekst="Anuluj" wariant="drugi" onPress={() => setWybor(null)} /></View>
          <View style={{ flex: 1 }}><Przycisk tekst="Ustal plan" wylaczony={!wybor.length} onPress={() => { setOdp(ustalPlan(s, z, wybor.map((i) => prop[i]))); setWybor(null); odswiez(); }} /></View>
        </View>
      </Sekcja>
    );
  }

  return (
    <Sekcja tytul="Plan rozwoju" licznik={stan ? `${stan.cele.filter((c) => c.ok).length}/${stan.cele.length}` : undefined}
      opis={stan ? `Ustalony ${stan.p.ustalony}${stan.p.rozmowa === "ambicja" ? " · zawodnik przyjął go ambitnie" : stan.p.rozmowa === "niechetnie" ? " · zawodnik przyjął go bez przekonania" : ""}. Rozliczenie po sezonie.` : "Indywidualne cele na sezon: rozwój, minuty, liczby, nawyki. Rozliczenie po ostatniej kolejce."}>
      {odp ? <Text style={[TYP.maly, { color: M.akcent, marginBottom: ODST.s, fontStyle: "italic" }]}>{odp}</Text> : null}
      {stan ? stan.cele.map((c, i) => (
        <View key={i} style={{ paddingVertical: ODST.xs, borderTopWidth: i ? 1 : 0, borderTopColor: KOL.linia, minHeight: 44 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: ODST.s }}>
            <Text style={{ fontSize: 16 }}>{IKONA[c.c.r]}</Text>
            <Text style={[TYP.maly, { color: KOL.tekst, flex: 1, fontWeight: "700" }]}>{c.c.tekst}</Text>
            <Text style={[TYP.mikro, { color: c.ok ? KOL.sukces : KOL.tekst3 }]}>{c.ok ? "✓ " : ""}{c.stan}</Text>
          </View>
          <View style={{ marginTop: 4 }}><PasekPostepu v={Math.round(c.postep * 100)} kolor={c.ok ? KOL.sukces : M.akcent} wys={6} /></View>
        </View>
      )) : null}
      {rozl ? (
        <View style={{ marginTop: ODST.s, padding: ODST.s, borderRadius: 10, backgroundColor: "rgba(255,255,255,0.04)" }}>
          <Text style={[TYP.etykieta, { color: KOL.tekst3 }]}>Rozliczenie {rozl.sezon}/{String((rozl.sezon + 1) % 100).padStart(2, "0")} — {rozl.werdykt}</Text>
          {rozl.cele.map((c, i) => <Text key={i} style={[TYP.maly, { color: c.ok ? KOL.sukces : KOL.blad }]}>{c.ok ? "✓" : "✗"} {c.tekst} — {c.stan}</Text>)}
        </View>
      ) : null}
      <View style={{ flexDirection: "row", gap: ODST.s, marginTop: ODST.m }}>
        <View style={{ flex: 1 }}><Przycisk tekst={stan ? "Zmień cele" : "Ustal plan"} wariant={stan ? "drugi" : "glowny"} onPress={() => { setOdp(null); setWybor([]); }} /></View>
        {stan ? <View style={{ flex: 1 }}><Przycisk tekst="Usuń plan" wariant="tekst" onPress={() => { usunPlan(s, z.id); setOdp(null); odswiez(); }} /></View> : null}
      </View>
    </Sekcja>
  );
}
