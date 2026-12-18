// Wybór siatek bramkowych (Murawa → Koszenie): wzór oczek, kolor, napięcie i grubość linki — z ograniczeniami szczebla,
// ceną kompletu (z zapasowym w Ekstraklasie i I lidze), uwagami przepisowymi i podglądem 3D. Zakup schodzi z kasy klubu;
// stadion 3D (karta klubu, mecz) pokazuje nowy komplet od razu (siatkaBramki.siatkaDlaStadionu czyta s.osrodek.siatka).
import { useMemo, useState } from "react";
import { Alert, Platform, Pressable, Text, View } from "react-native";
import type { StanGry } from "../../engine/types";
import { barwyKlubu } from "../../data/barwy";
import { NAZWA_KOLORU, NAZWA_NAPIECIA, NAZWA_WZORU, OPIS_NAPIECIA, dostepneSiatki, kosztSiatki, siatkaKlubu, uwagiSiatki, type KolorSiatki, type NapiecieSiatki, type WyborSiatki, type WzorOczek } from "../../engine/osrodek/siatki";
import { kupSiatki, siatkaNaStadionie } from "../../engine/osrodek/stan";
import { Sekcja } from "../komponenty";
import { K, st } from "../styl";
import { zl } from "../format";
import { leniwy } from "../leniwe/leniwy";
import { grafika3D } from "../leniwe/grafika";
import type * as P from "../three/osrodek/PodgladSiatki3D";
import { komunikat } from "../okna";

const Podglad = leniwy<Parameters<typeof P.PodgladSiatki3D>[0]>(() => import("../three/osrodek/PodgladSiatki3D").then((m) => m.PodgladSiatki3D), { zastepczy: () => <View style={{ height: 220, borderRadius: 10, backgroundColor: "#9cc6ee" }} /> });
// komunikaty w stylu gry (ui/okna) — bez systemowych okienek

function Chip({ tekst, akt, onPress }: { tekst: string; akt?: boolean; onPress: () => void }) {
  return <Pressable onPress={onPress} style={[st.chip, akt && st.chipAktywny, { paddingVertical: 5, minHeight: 34 }]}><Text style={{ color: akt ? K.naZlocie : K.tekst, fontSize: 12.5, fontWeight: "800" }}>{tekst}</Text></Pressable>;
}

export function WyborSiatki({ s, odsw }: { s: StanGry; odsw: () => void }) {
  const k = s.kluby[s.mojKlub];
  const teraz = siatkaNaStadionie(s, k.id);
  const [w, setW] = useState<WyborSiatki>({ wzor: teraz.wzor, kolor: teraz.kolor === "szara" ? "biala" : teraz.kolor, napiecie: teraz.napiecie, lina: Math.round(teraz.lina) });
  const d = dostepneSiatki(k.poziom);
  const barwy: [string, string] = k.barwyWlasne ?? barwyKlubu(k.nazwa);
  const spec = useMemo(() => siatkaKlubu(k, barwy, w), [w.wzor, w.kolor, w.napiecie, w.lina, k.poziom]); // eslint-disable-line react-hooks/exhaustive-deps
  const koszt = kosztSiatki(w, k.poziom);
  const takSamo = teraz.zrodlo === "wybor" && teraz.wzor === w.wzor && teraz.kolor === w.kolor && teraz.napiecie === w.napiecie && Math.round(teraz.lina) === w.lina;
  return (
    <Sekcja tytul="Siatki bramkowe" ikona="🥅">
      <Text style={[st.maly, { marginBottom: 6 }]}>Teraz: {NAZWA_WZORU[teraz.wzor]}, {NAZWA_KOLORU[teraz.kolor]}, {NAZWA_NAPIECIA[teraz.napiecie]} · linka {String(teraz.lina).replace(".", ",")} mm{teraz.zapasowa ? " · komplet zapasowy w magazynie" : ""}.</Text>
      {grafika3D() ? <Podglad spec={spec} /> : null}
      <Text style={[st.maly, { marginTop: 8, fontWeight: "700" }]}>Wzór oczek</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 }}>{d.wzory.map((x: WzorOczek) => <Chip key={x} tekst={NAZWA_WZORU[x]} akt={w.wzor === x} onPress={() => setW({ ...w, wzor: x })} />)}</View>
      <Text style={[st.maly, { marginTop: 8, fontWeight: "700" }]}>Kolor</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 }}>{d.kolory.map((x: KolorSiatki) => <Chip key={x} tekst={NAZWA_KOLORU[x]} akt={w.kolor === x} onPress={() => setW({ ...w, kolor: x })} />)}</View>
      <Text style={[st.maly, { marginTop: 8, fontWeight: "700" }]}>Napięcie</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 }}>{d.napiecia.map((x: NapiecieSiatki) => <Chip key={x} tekst={NAZWA_NAPIECIA[x].split(" (")[0]} akt={w.napiecie === x} onPress={() => setW({ ...w, napiecie: x })} />)}</View>
      <Text style={[st.maly, { fontSize: 11.5, marginTop: 4 }]}>{OPIS_NAPIECIA[w.napiecie]}</Text>
      <Text style={[st.maly, { marginTop: 8, fontWeight: "700" }]}>Grubość linki</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 }}>{[3, 4, 5, 6].filter((x) => k.poziom <= 4 || x <= 4).map((x) => <Chip key={x} tekst={`${x} mm`} akt={w.lina === x} onPress={() => setW({ ...w, lina: x })} />)}</View>
      {uwagiSiatki(spec, k.poziom).map((u, i) => <Text key={i} style={[st.maly, { fontSize: 11.5, color: K.szary, marginTop: 3 }]}>• {u}</Text>)}
      <Pressable disabled={takSamo} onPress={() => { const r = kupSiatki(s, w); komunikat(r.tekst); if (r.ok) odsw(); }} style={[st.przyciskDrugi, { marginHorizontal: 0, marginTop: 10, opacity: takSamo ? 0.45 : 1 }]}>
        <Text style={st.przyciskDrugiTekst}>{takSamo ? "Ten komplet już wisi" : `Zamów komplet — ${zl(koszt)}`}</Text>
      </Pressable>
    </Sekcja>
  );
}
