// Łatka 2.1.10: „Zmień fryzurę” w karierze zawodnika (Życie) — fryzura, długość, kolor, pasemka, fryzura meczowa i zarost.
// Te same pola co w kreatorze wyglądu (wygladSchemat → POLA_FRYZURY); zapis w danych zawodnika (z.wyglad — nadpisania na DNA),
// od razu widać na portrecie i na modelu 3D (rejestr wyglądu).
import { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { StanGry } from "../../engine/types";
import { KLUCZ_WERSJI_SPRZETU, WERSJA_SPRZETU, ustawWygladOsoby } from "../../engine/wygladOsoby";
import { POLA_FRYZURY } from "../../engine/wygladDodatki";
import { POLE, wartosciBazowe } from "./wygladSchemat";
import { TwarzZawodnika } from "../Twarz";
import { komunikat } from "../okna";
import { K, st } from "../styl";

const DLUGOSCI: [string, number][] = [["krótko", 0.4], ["średnio", 1.4], ["długo", 2.4]];

export function ZmianaFryzury({ s, zid, odswiez }: { s: StanGry; zid: string; odswiez?: () => void }) {
  const z = s.zawodnicy[zid];
  const [otwarte, setOtwarte] = useState(false);
  const baza = useMemo(() => (z?.dna != null && otwarte ? wartosciBazowe(z.dna, z.wzrost ?? 180, z.wiek) : null), [z?.dna, otwarte]); // eslint-disable-line react-hooks/exhaustive-deps
  const [v, setV] = useState<Record<string, number>>({});
  const [, setT] = useState(0);
  if (!z || z.dna == null) return null;
  const teraz = (id: string) => v[id] ?? z.wyglad?.v[id] ?? baza?.[id] ?? 0;
  const zapisz = () => {
    if (!Object.keys(v).length) { setOtwarte(false); return; }
    const w = z.wyglad ?? { wersja: 1 as const, v: { [KLUCZ_WERSJI_SPRZETU]: WERSJA_SPRZETU } };
    z.wyglad = { wersja: 1, v: { ...w.v, ...v } };
    ustawWygladOsoby(z.dna, z.wyglad); setV({}); setT((x) => x + 1);
    komunikat("Nowa fryzura gotowa — widać ją na portrecie i w meczu."); odswiez?.();
  };
  const Chip = ({ t, akt, na }: { t: string; akt: boolean; na: () => void }) => (
    <Pressable onPress={na} accessibilityRole="button" accessibilityState={{ selected: akt }} style={[st.przyciskMaly, { minHeight: 36, marginBottom: 0, borderColor: akt ? K.akcent : K.linia, backgroundColor: akt ? "rgba(255,206,71,0.14)" : undefined }]}>
      <Text style={[st.przyciskMalyTekst, { fontSize: 12.5, color: akt ? K.akcent : K.tekst }]}>{t}</Text>
    </Pressable>
  );
  const Opcje = ({ id }: { id: (typeof POLA_FRYZURY)[number] }) => {
    const p = POLE[id]; if (!p) return null;
    if (id === "dlugosc") return <Grupa et="Długość">{DLUGOSCI.map(([t, x]) => <Chip key={t} t={t} akt={Math.abs(teraz(id) - x) < 0.5} na={() => setV((o) => ({ ...o, [id]: x }))} />)}</Grupa>;
    if (id === "pasemka") return <Grupa et="Rozjaśnienia">{[["brak", 0], ["delikatne", 0.4], ["mocne", 0.85]].map(([t, x]) => <Chip key={t as string} t={t as string} akt={Math.abs(teraz(id) - (x as number)) < 0.2} na={() => setV((o) => ({ ...o, [id]: x as number }))} />)}</Grupa>;
    return <Grupa et={p.et}>{(p.opcje ?? []).map((t, i) => <Chip key={t} t={t} akt={Math.round(teraz(id)) === i} na={() => setV((o) => ({ ...o, [id]: i }))} />)}</Grupa>;
  };
  return (
    <View style={[st.karta, { marginTop: 10 }]}>
      <View style={[st.wiersz, { gap: 10 }]}>
        <TwarzZawodnika key={JSON.stringify(z.wyglad?.v ?? {})} s={s} z={z} rozmiar={52} />
        <View style={{ flex: 1 }}>
          <Text style={st.naglowek}>💇 Fryzura</Text>
          <Text style={st.maly}>Fryzura na co dzień i na mecz (opaska, kucyk, kok, warkoczyki), kolor i zarost.</Text>
        </View>
        <Pressable onPress={() => (otwarte ? zapisz() : setOtwarte(true))} accessibilityRole="button" style={[st.przyciskMaly, { minHeight: 44, justifyContent: "center", marginBottom: 0 }]}>
          <Text style={st.przyciskMalyTekst}>{otwarte ? (Object.keys(v).length ? "Zapisz" : "Zamknij") : "Zmień fryzurę"}</Text>
        </Pressable>
      </View>
      {otwarte && baza ? <View style={{ marginTop: 8, gap: 8 }}>{POLA_FRYZURY.map((id) => <Opcje key={id} id={id} />)}</View> : null}
    </View>
  );
}
function Grupa({ et, children }: { et: string; children: React.ReactNode }) {
  return (
    <View>
      <Text style={[st.maly, { fontWeight: "800", color: K.tekst, marginBottom: 4 }]}>{et}</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>{children}</View>
    </View>
  );
}
