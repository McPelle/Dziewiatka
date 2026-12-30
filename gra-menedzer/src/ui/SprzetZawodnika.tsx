// Karta zawodnika — sekcja „Sprzęt” (#1156): buty z generatora korków (marka wymyślona, model, krój, kolorystyka, pary w szafce,
// stan, umowa butowa, personalizacja), rękawice bramkarza, osobiste akcesoria i nawyki. Wszystko pochodne z DNA (bez zapisu).
import { napisRzepu } from "../engine/generatorUbioru";
import { useMemo } from "react";
import { Text, View } from "react-native";
import type { StanGry, Zawodnik } from "../engine/types";
import { rejestrujKlubSprzetu, sprzetZRejestru, rekawiceZRejestru, akcesoriaZawodnika, butyNaMecz, halowkiZRejestru, opisSpodu, wariantButa, NAZWA_PODESZWY, NAZWA_KATEGORII, type NawierzchniaMeczu } from "../engine/generatorKorkow";
import { NAZWA_KROJU_REKAWIC, NAZWA_WZORU_REKAWIC, NAZWA_PIASTKI } from "../engine/generatorKorkow/akcesoria";
import { opisSprzetu } from "../engine/generatorKorkow/smaczki";
import { nawierzchniaDomyslna } from "../engine/generatorPogody/boisko";
import { Sekcja } from "./komponenty";
import { Ikona } from "./Ikona";
import { CZCIONKA, K, st } from "./styl";
import { M } from "./motyw";
import { opisGetrowISkarpet, ochraniaczeZawodnika, umowaButowOsoby } from "../engine/kompletMeczowy/getry";
import { opisBandaza } from "../engine/generatorKorkow/akcesoria"; // 2.1.14: bandaż na rękach (bez marki, kolor termo)

const Pr = ({ e, w }: { e: string; w: string }) => (
  <View style={{ flexDirection: "row", paddingVertical: 3, gap: 8 }}>
    <Text style={{ width: 112, color: K.szary, fontSize: 11.5, fontFamily: CZCIONKA }}>{e}</Text>
    <Text style={{ flex: 1, color: K.tekst, fontSize: 12, fontWeight: "600", fontFamily: CZCIONKA }}>{w}</Text>
  </View>
);
const Probka = ({ kolory }: { kolory: string[] }) => (
  <View style={{ flexDirection: "row", gap: 3 }}>{kolory.map((c, i) => <View key={i} style={{ width: 14, height: 14, borderRadius: 3, backgroundColor: c, borderWidth: 1, borderColor: "rgba(255,255,255,0.25)" }} />)}</View>
);

export function SprzetZawodnika({ s, z }: { s: StanGry; z: Zawodnik }) {
  const dane = useMemo(() => {
    try {
      const k = z.klubId ? s.kluby[z.klubId] : undefined;
      // sesja 2: ekran tylko czyta — zegar sprzętu (zużycie butów → ryzyko urazu) przestawia logika dnia, nie otwarcie ekranu
      const data: Date | undefined = undefined;
      if (k) rejestrujKlubSprzetu(s as never, k.id);
      const os = { id: z.id, dna: z.dna, wiek: z.wiek, imie: z.imie, nazwisko: z.nazwisko, umiej: z.umiej, kraj: z.kraj, poz: z.poz, bramkarz: z.poz === "BR", poziom: k?.poziom ?? 8, klubId: z.klubId };
      const b = sprzetZRejestru(os, { sezon: s.sezon, data });
      const naw = ((k?.murawa as NawierzchniaMeczu | undefined) ?? nawierzchniaDomyslna(k?.poziom ?? 8)) as NawierzchniaMeczu;
      const skarpety = opisGetrowISkarpet({ id: z.id, dna: z.dna, wiek: z.wiek, bramkarz: z.poz === "BR", poziom: k?.poziom ?? 8 }); // 2.1.12: wysokość getra z wyboru gracza
      const ochraniacze = ochraniaczeZawodnika({ id: z.id, dna: z.dna, wiek: z.wiek, wzrost: z.wzrost, poziom: k?.poziom ?? 8, bramkarz: z.poz === "BR" }).opis;
      const umowa = umowaButowOsoby({ id: z.id, dna: z.dna, wiek: z.wiek, bramkarz: z.poz === "BR", poziom: k?.poziom ?? 8 }); // 2.1.14
      const h = halowkiZRejestru(os, { sezon: s.sezon, data }); // osobna para na halę — ta sama w meczu halowym
      return { hala: `${h.model} — ${h.kolorystyka.nazwa}, ${wariantButa(h).opis}; ${opisSpodu(h, "IC")}`, umowa, skarpety, ochraniacze, b, op: opisSprzetu(b), mecz: butyNaMecz(b, { nawierzchnia: naw }), naw, r: z.poz === "BR" ? rekawiceZRejestru(os, { sezon: s.sezon }) : null, ak: akcesoriaZawodnika(os, { sezon: s.sezon }, k?.barwyWlasne) };
    } catch { return null; }
  }, [s, z]);
  if (!dane) return null;
  const { b, op, mecz, r, ak, skarpety, ochraniacze, umowa, hala } = dane, k = b.kolorystyka;
  const akc: string[] = [];
  if (ak.opaskaNadgarstek?.rodzaj === "tasma") akc.push(`taśma na ${ak.opaskaNadgarstek.reka === "obie" ? "obu nadgarstkach" : `${ak.opaskaNadgarstek.reka === "lewa" ? "lewym" : "prawym"} nadgarstku`}`); // frotki — wiersz „Frotki” (umowa na buty)
  if (ak.tasmaKinezjo) akc.push(`taśma kinezjologiczna (${{ lydka: "łydka", udo: "udo", bark: "bark", kolano: "kolano" }[ak.tasmaKinezjo.miejsce]})`);
  if (ak.getryNaciete) akc.push("nacięte getry na łydkach");
  if (ak.tasmaPalce) akc.push("palce oklejone taśmą");
  return (
    <Sekcja tytul="Sprzęt" ikona="torba" styl={{ marginHorizontal: 0, marginTop: 14 }} prawy={<Probka kolory={[k.baza, k.akcent, k.podeszwa]} />}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 6 }}>
        <Ikona nazwa="pilka" rozmiar={15} kolor={M.akcent} />
        <Text style={{ color: K.tekst, fontSize: 14, fontWeight: "900", fontFamily: CZCIONKA, flex: 1 }}>{b.model}</Text>
        <Text style={[st.maly, { marginTop: 0, fontSize: 11 }]}>{NAZWA_KATEGORII[b.kategoria].split(" (")[0]}</Text>
      </View>
      {op.wiersze.map(([e, w]) => <Pr key={e} e={e} w={w} />)}
      <Pr e="Na swoje boisko" w={`${NAZWA_PODESZWY[mecz.podeszwa]} — ${mecz.uwaga.split(" — ").slice(1).join(" — ") || "dobrane"}`} />
      <Pr e="Halówki" w={hala} />
      {r ? <Pr e="Rękawice" w={`${r.model}, ${NAZWA_KROJU_REKAWIC[r.kroj]}, lateks ${r.lateks === "twardy" ? "twardy (sztuczna)" : "meczowy"}${r.usztywniacze ? ", usztywniacze palców" : ""}, wierzch: ${NAZWA_WZORU_REKAWIC[r.detale.wzor]}, piąstka ${NAZWA_PIASTKI[r.detale.piastka]}, mankiet ${["krótki", "średni", "długi"][r.detale.dlMankietu]}, na rzepie ${napisRzepu(z) ?? r.marka.nazwa}; ${r.parNaSezon} ${r.parNaSezon === 1 ? "para" : r.parNaSezon < 5 ? "pary" : "par"} na sezon`} /> : null}
      {r ? <Pr e="Rytuał" w={r.nawyk} /> : null}
      <Pr e="Umowa na buty" w={`${umowa.marka} — buty, skarpety antypoślizgowe, frotki i opaska na włosy w jednej marce`} />
      <Pr e="Skarpety" w={skarpety} />
      <Pr e="Antypoślizgowe" w={umowa.skarpety} />
      <Pr e="Frotki" w={umowa.frotki ?? "brak"} />
      <Pr e="Opaska na włosy" w={umowa.opaska ?? "brak"} />
      <Pr e="Bandaż" w={opisBandaza(ak.bandaz)} />
      <Pr e="Ochraniacze" w={ochraniacze} />
      {akc.length ? <Pr e="Dodatki" w={akc.join(", ")} /> : null}
      <Pr e="Nawyki" w={ak.nawyki.join("; ")} />
      {op.smaczki.map((t, i) => <Text key={i} style={[st.maly, { fontSize: 11.5, marginTop: 4, color: M.akcent }]}>{t}</Text>)}
    </Sekcja>
  );
}
