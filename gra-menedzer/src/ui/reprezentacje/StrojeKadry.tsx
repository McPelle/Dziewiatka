// Zakładki ekranu reprezentacji: „Stroje” (komplety 3D zawodnika i bramkarza z generatora strojów — ten sam co dla klubów,
// herb kadry, bez reklam, odznaki rozgrywek na rękawie; historia strojów), „Sztab” (biogramy, dane i rekordy kadry)
// i „Regulaminy” (zasady UEFA/FIFA). Źródła danych są wyłącznie w komentarzach i polach modułu — w UI ich nie pokazujemy. Dane: engine/generatorReprezentacji (stroje.ts, sztabOsoby.ts, regulaminy.ts).
import { useMemo, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { HISTORIA_STROJOW, KADRY, NASTEPNY_CYKL, REGULAMINY, STROJE_KADR, TRZECI_2026, herbKadryUri, kompletNaMecz, strojeKadry, sztabKadry, wiekOsoby, type Kat, type KompletR } from "../../engine/generatorReprezentacji";
import { naszywkaMeczu, rozgrywkiKadry } from "../../engine/generatorNaszywek";
import { dataGry } from "../../engine/extranet";
import type { Rozgrywki360 } from "../stroj360/typy";
import type { StanGry } from "../../engine/types";
import { naszywkiProjektu } from "../naszywkiObraz";
import { StrojSvg } from "../StrojSvg";
import { StrojObraz3D } from "../obraz3d/StrojObraz3D";
import { IkonaLubEmoji } from "../Ikona";
import { K, st } from "../styl";

/** Warianty naszywek kadry dla wszystkich rozgrywek kategorii (chipy + okno 360°): odznaka rozgrywek, kampania UEFA, gwiazdki, mistrz. */
export function wariantyNaszywekKadry(s: StanGry, kat: string, kraj: string, konf = "UEFA"): { etykieta: string; naszywki: ReturnType<typeof naszywkiProjektu>; opis: string; brak: boolean }[] {
  let data: Date | undefined; try { data = dataGry(s); } catch { data = undefined; }
  return rozgrywkiKadry(kat, konf).map((r) => {
    const nm = naszywkaMeczu(s, { rodzaj: "reprezentacja", repr: r.klucz, nazwa: r.nazwa, kraj, kat, skrot: r.skrot, konf: r.konf }, s.mojKlub, { data });
    return { etykieta: r.etykieta, naszywki: naszywkiProjektu(nm), brak: !nm.naszywki.some((n) => n.miejsce === "rekawPrawy"),
      opis: `${r.nazwa}: ${nm.naszywki.length ? nm.naszywki.map((n) => n.nazwa).join(" · ") : nm.brak ?? "bez naszywek"}` };
  });
}

function Naglowek({ ikona, t }: { ikona: string; t: string }) {
  return <View style={[st.wiersz, { gap: 8, marginBottom: 6 }]}><IkonaLubEmoji znak={ikona} rozmiar={18} /><Text style={st.naglowek}>{t}</Text></View>;
}

export function ZakladkaStroje({ s, kat }: { s: StanGry; kat: Kat }) {
  const warianty = useMemo(() => wariantyNaszywekKadry(s, kat, "POL"), [kat, s.sezon]); // eslint-disable-line react-hooks/exhaustive-deps
  const [wyb, setWyb] = useState(1);
  const iw = Math.min(wyb, warianty.length - 1), w = warianty[iw];
  const rozgrywki360: Rozgrywki360[] = useMemo(() => warianty.map((x) => ({ etykieta: x.etykieta, naszywki: x.naszywki, opis: x.opis })), [warianty]);
  const [tyl, setTyl] = useState(false);
  const [rywal, setRywal] = useState("Szwecja");
  const herb = herbKadryUri();
  const naszywki = w.naszywki;
  const komplety = strojeKadry(kat); const info = STROJE_KADR[kat];
  const wybor = kompletNaMecz(kat, rywal, true), wyborW = kompletNaMecz(kat, rywal, false);
  const karta = (k: KompletR) => <View key={k.id} style={{ width: 168, marginRight: 10, marginBottom: 10 }}>
    <StrojSvg kit={{ baza: k.baza, dodatek: k.dodatek, wzor: k.wzor, spodenki: k.spodenki, getry: k.getry }} szer={150} bramkarz={k.bramkarz} herb={herb} naszywki={naszywki} numer={k.bramkarz ? 1 : 9} tyl={tyl} nazwisko={tyl ? "POLSKA" : undefined} podglad360={{ nazwisko: "POLSKA", tytul: `${KADRY[kat].nazwa} — ${k.nazwa}`, rozgrywki: rozgrywki360, rozgrywkiStart: iw }} />
    <Text style={[st.tekst, { fontSize: 13.5, fontWeight: "800" }]}>{k.nazwa}</Text>
  </View>;
  return <>
    <View style={st.karta}>
      <Naglowek ikona="👕" t={`${KADRY[kat].nazwa} — stroje`} />
      <Text style={st.maly}>{info.opis}</Text>
      <View style={[st.wiersz, { flexWrap: "wrap", gap: 6, marginTop: 8 }]}>
        {warianty.map((x, i) => <Pressable key={x.etykieta} onPress={() => setWyb(i)} accessibilityRole="button" accessibilityState={{ selected: i === iw }} style={[st.chip, { paddingHorizontal: 10 }, i === iw && st.chipAktywny]}><Text style={[{ color: K.tekst, fontSize: 12.5 }, i === iw && st.chipTekstAktywny]}>{x.etykieta}</Text></Pressable>)}
        <Pressable onPress={() => setTyl((x) => !x)} style={[st.chip, { paddingHorizontal: 10 }]}><Text style={{ color: K.tekst, fontSize: 12.5 }}>{tyl ? "przód" : "tył"}</Text></Pressable>
      </View>
      <Text style={[st.maly, { fontSize: 11.5, marginTop: 4 }]}>{w.opis}</Text>
      <Text style={[st.maly, { fontSize: 11.5, marginTop: 2 }]}>{w.brak ? "W tym meczu bez odznaki rozgrywek na rękawie; reklam sponsorów na strojach reprezentacji nie ma." : "Prawy rękaw — odznaka rozgrywek, lewy — kampania UEFA (w rozgrywkach UEFA); reklam sponsorów na strojach reprezentacji nie ma."}</Text>
      <Text style={[st.naglowek, { marginTop: 10 }]}>Strój 360°</Text>
      <StrojObraz3D komplety={komplety.map((k) => ({ etykieta: k.nazwa, kit: { baza: k.baza, dodatek: k.dodatek, wzor: k.wzor, spodenki: k.spodenki, getry: k.getry }, bramkarz: k.bramkarz, numer: k.bramkarz ? 1 : 9 }))}
        szer={320} wys={420} herb={herb} naszywki={naszywki} nazwisko="POLSKA" osoba={`manekin:kadra:${kat}`} tytul={`${KADRY[kat].nazwa} — stroje`} style={{ alignSelf: "center", maxWidth: "100%" }} />
      <Text style={[st.naglowek, { marginTop: 10 }]}>Zawodnicy z pola</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>{komplety.filter((k) => !k.bramkarz).map(karta)}</ScrollView>
      <Text style={st.maly}>{TRZECI_2026.opis}</Text>
      <Text style={[st.naglowek, { marginTop: 10 }]}>Bramkarze</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>{komplety.filter((k) => k.bramkarz).map(karta)}</ScrollView>
    </View>
    <View style={st.karta}>
      <Naglowek ikona="🔎" t="Opis kompletów" />
      {komplety.map((k) => <View key={k.id} style={{ marginBottom: 10 }}>
        <Text style={[st.tekst, { fontWeight: "800" }]}>{k.nazwa}</Text>
        <Text style={[st.maly, { fontSize: 12.5 }]}>{k.opis}</Text>
      </View>)}
      <Text style={[st.maly, { fontSize: 12.5 }]}>{NASTEPNY_CYKL.opis}</Text>
    </View>
    <View style={st.karta}>
      <Naglowek ikona="⚖️" t="Dobór kompletu na mecz (kontrast z rywalem)" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>{["Szwecja", "Niemcy", "Anglia", "Szwajcaria", "Dania", "Austria", "Chorwacja", "Portugalia", "Hiszpania"].map((n) => <Pressable key={n} onPress={() => setRywal(n)} style={[st.chip, { marginRight: 6, paddingHorizontal: 10 }, rywal === n && st.chipAktywny]}><Text style={[{ color: K.tekst, fontSize: 12.5 }, rywal === n && st.chipTekstAktywny]}>{n}</Text></Pressable>)}</ScrollView>
      <Text style={[st.maly, { fontSize: 12.5, marginTop: 6 }]}>U siebie: {wybor.powod} Bramkarz: {wybor.bramkarz.nazwa}.</Text>
      <Text style={[st.maly, { fontSize: 12.5 }]}>Na wyjeździe: {wyborW.powod} Bramkarz: {wyborW.bramkarz.nazwa}.</Text>
    </View>
    <View style={st.karta}>
      <Naglowek ikona="📜" t="Historia strojów" />
      {HISTORIA_STROJOW.map((h) => <View key={h.rok} style={{ marginBottom: 10 }}>
        <View style={[st.wiersz, { gap: 8 }]}>
          <StrojSvg kit={h.dom} szer={64} plaski podglad360={{ tytul: `${h.rok} — ${h.okazja}` }} />{h.wyj && <StrojSvg kit={h.wyj} szer={64} plaski podglad360={{ tytul: `${h.rok} — ${h.okazja} (wyjazdowy)` }} />}
          <View style={{ flex: 1 }}><Text style={[st.tekst, { fontWeight: "800" }]}>{h.rok} — {h.okazja}</Text><Text style={[st.maly, { fontSize: 12 }]}>{h.opis}</Text></View>
        </View>
      </View>)}
    </View>
  </>;
}

/** Dane kadry A (rekordy i historia, stan po meczu ze Szwecją 17.11.2026). */
const DANE_A: [string, string][] = [
  ["Przydomki", "Biało-czerwoni, Orły"], ["Pierwszy mecz", "Węgry – Polska 1:0 (Budapeszt, 18.12.1921)"], ["Najwyższe zwycięstwo", "Polska – San Marino 10:0 (Kielce, 1.04.2009)"],
  ["Najwyższa porażka", "Dania – Polska 8:0 (Kopenhaga, 26.06.1948)"], ["Najwięcej występów", "Robert Lewandowski — 172; Piotr Zieliński 112, Jakub Błaszczykowski 109, Kamil Glik 103, Michał Żewłakow 102"],
  ["Najwięcej bramek", "Robert Lewandowski — 92; Włodzimierz Lubański 48, Grzegorz Lato 45, Kazimierz Deyna 41, Ernest Pol 39"], ["Kapitan", "Robert Lewandowski (wyznaczony przez Jana Urbana w sierpniu 2025)"],
  ["Największe sukcesy", "MŚ: 3. miejsce 1974 i 1982; igrzyska olimpijskie: złoto 1972, srebro 1976 i 1992; EURO: ćwierćfinał 2016"],
  ["MŚ 2026", "Bez awansu — porażka 2:3 ze Szwecją w finale baraży (Solna, 31.03.2026)"],
];
// źródło rekordów: pl.wikipedia.org/wiki/Reprezentacja_Polski_w_piłce_nożnej_mężczyzn

export function ZakladkaSztab({ kat, dzis }: { kat: Kat; dzis: string }) {
  const sz = sztabKadry(kat);
  return <>
    <View style={st.karta}>
      <Naglowek ikona="🧑‍💼" t={`Sztab — ${KADRY[kat].pelna}`} />
      {sz.map((c, i) => <View key={i} style={{ paddingVertical: 6, borderTopWidth: i ? 1 : 0, borderTopColor: K.linia }}>
        <Text style={[st.tekst, { fontSize: 14 }]}><Text style={{ fontWeight: "800" }}>{c.nazwa}</Text> — {c.funkcja}</Text>
        {c.bio ? <>
          <Text style={[st.maly, { fontSize: 12 }]}>ur. {c.bio.ur.split("-").reverse().join(".")} w miejscowości {c.bio.miejsce} ({wiekOsoby(c.bio.ur, dzis)} l.)</Text>
          {c.bio.zawodnik.length > 0 && <Text style={[st.maly, { fontSize: 12 }]}>Kariera zawodnicza: {c.bio.zawodnik.map(([l, k]) => `${k} (${l})`).join(", ")}{c.bio.reprezentacja?.length ? ` · reprezentacja: ${c.bio.reprezentacja.map(([l, k]) => `${k} ${l}`).join(", ")}` : ""}</Text>}
          {c.bio.trener.length > 0 && <Text style={[st.maly, { fontSize: 12 }]}>Kariera trenerska: {c.bio.trener.map(([l, k]) => `${k} (${l})`).join(", ")}</Text>}
        </> : null}
      </View>)}
    </View>
    {kat === "A" && <View style={st.karta}>
      <Naglowek ikona="🏅" t="Kadra A — historia i rekordy" />
      {DANE_A.map(([a, b]) => <Text key={a} style={[st.maly, { fontSize: 12.5, paddingVertical: 2 }]}><Text style={{ fontWeight: "800", color: K.tekst }}>{a}:</Text> {b}</Text>)}
    </View>}
  </>;
}

export function ZakladkaRegulaminy() {
  return <>{REGULAMINY.map((r) => <View key={r.id} style={st.karta}>
    <Naglowek ikona="📘" t={`${r.nazwa} (${r.organizator})`} />
    {r.zasady.map((z, i) => <Text key={i} style={[st.maly, { fontSize: 12.5, paddingVertical: 1 }]}>• {z}</Text>)}
  </View>)}</>;
}
