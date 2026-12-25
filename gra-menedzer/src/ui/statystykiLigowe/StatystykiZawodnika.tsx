// Punkty 34 i 35: statystyki zawodnika w profilu — minuty sezonu i kariery wg rozgrywek (liga, Puchar Polski, puchar ZPN,
// puchary UEFA, inny zespół klubu), średnia ocen sezonu, forma 5 ostatnich meczów (iskra), wskaźniki jak w serwisach
// ligowych: minuty na gola, gole i kanadyjka na 90 minut, % meczów od 1. minuty, % pełnych meczów, % minut drużyny, bilans.
import { useState } from "react";
import { Text, View } from "react-native";
import type { StanGry, Zawodnik } from "../../engine/types";
import {
  KODY_ROZGRYWEK, LZ, NAZWA_ROZGRYWEK, formaOcen, meczeDruzyny, opisFormy, sredniaOcen, statySezonu, wierszeKariery, wskazniki, sumuj, type Licznik,
} from "../../engine/statystykiLigowe";
import { KOL, ODST, TYP } from "../ds";
import { IskraFormy, kolorOceny, liczbaPL, MalyKafel, Sekcja, Segmenty, SiatkaKafli } from "./wspolne";

const KOLUMNY: [string, number][] = [["M", 30], ["Min", 46], ["G", 28], ["A", 28], ["ŻK", 30], ["Oc.", 36]];
function WierszTabeli({ etykieta, podpis, l, mocny }: { etykieta: string; podpis?: string; l: Licznik; mocny?: boolean }) {
  const oc = sredniaOcen(l);
  const v = [l[LZ.mecze], l[LZ.min], l[LZ.gole], l[LZ.asysty], l[LZ.zolte]];
  return (
    <View style={{ flexDirection: "row", alignItems: "center", minHeight: 40, borderTopWidth: 1, borderTopColor: KOL.linia }}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={1} style={[TYP.maly, { color: KOL.tekst, fontWeight: mocny ? "800" : "600" }]}>{etykieta}</Text>
        {podpis ? <Text numberOfLines={1} style={[TYP.mikro, { color: KOL.tekst3, fontWeight: "500" }]}>{podpis}</Text> : null}
      </View>
      {v.map((x, i) => <Text key={i} style={[TYP.maly, { width: KOLUMNY[i][1], textAlign: "right", color: KOL.tekst, fontWeight: mocny ? "800" : "500" }]}>{i === 1 ? liczbaPL(x) : x}</Text>)}
      <Text style={[TYP.maly, { width: KOLUMNY[5][1], textAlign: "right", fontWeight: "800", color: oc ? kolorOceny(oc) : KOL.tekst3 }]}>{oc ? liczbaPL(oc, 1) : "—"}</Text>
    </View>
  );
}
const Naglowek = ({ pierwsza }: { pierwsza: string }) => (
  <View style={{ flexDirection: "row", paddingBottom: ODST.xs }}>
    <Text style={[TYP.mikro, { color: KOL.tekst3, flex: 1 }]}>{pierwsza}</Text>
    {KOLUMNY.map(([n, w]) => <Text key={n} style={[TYP.mikro, { color: KOL.tekst3, width: w, textAlign: "right" }]}>{n}</Text>)}
  </View>
);

/** Mini wskaźnik formy do list (Skład, wybór jedenastki): iskra 5 ocen + średnia sezonu. */
export function MiniForma({ z, szer = 46 }: { z: Zawodnik; szer?: number }) {
  const f = formaOcen(z);
  if (!f.length) return null;
  const sr = f.reduce((a, b) => a + b, 0) / f.length;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }} accessibilityLabel={`Forma: średnia ${liczbaPL(sr, 1)} z ${f.length} meczów`}>
      <IskraFormy oceny={f} szer={szer} wys={18} />
      <Text style={[TYP.mikro, { color: kolorOceny(sr), fontSize: 11 }]}>{liczbaPL(sr, 1)}</Text>
    </View>
  );
}

export function StatystykiZawodnika({ s, z }: { s: StanGry; z: Zawodnik }) {
  const [widok, setWidok] = useState<"sezon" | "kariera">("sezon");
  const sez = statySezonu(s, z);
  const kar = wierszeKariery(z);
  const f = formaOcen(z), of = opisFormy(z);
  if (!sez.razem[LZ.mecze] && !kar.length && !f.length) {
    return (
      <Sekcja tytul="Statystyki" opis={z.klubId === s.mojKlub || s.ligi[(s.kluby[s.mojKlub]?.poziom ?? 1) - 1]?.kluby.includes(z.klubId ?? "") ? "Pierwsze minuty i oceny pojawią się po meczu." : "Szczegółowe minuty i oceny zbieramy dla zawodników Twojej ligi."} />
    );
  }
  const r = sez.razem;
  const w = wskazniki(r, meczeDruzyny(s, z.klubId));
  const sr = sredniaOcen(r);
  const kody = KODY_ROZGRYWEK.filter((k) => sez.wg[k]?.[LZ.mecze] || sez.wg[k]?.[LZ.zolte]);
  const karSuma = sumuj(...kar.map((x) => x.razem));
  return (
    <Sekcja tytul="Statystyki" prawy={f.length ? <View style={{ flexDirection: "row", alignItems: "center", gap: ODST.xs }}><IskraFormy oceny={f} szer={70} /><Text style={[TYP.mikro, { color: of.kolor === "dobra" ? KOL.sukces : of.kolor === "slaba" ? KOL.blad : KOL.tekst2 }]}>{of.tekst}</Text></View> : undefined}>
      <Segmenty opcje={[["sezon", `Sezon ${s.sezon}/${String((s.sezon + 1) % 100).padStart(2, "0")}`], ["kariera", "Kariera"]]} wartosc={widok} na={setWidok} />
      {widok === "sezon" ? (
        <>
          <SiatkaKafli>
            <MalyKafel e="Minuty" v={liczbaPL(r[LZ.min])} pod={w.procMinutDruzyny != null && z.klubId ? `${Math.min(100, w.procMinutDruzyny)}% minut ligi drużyny` : undefined} />
            <MalyKafel e="Śr. ocen" v={sr ? liczbaPL(sr, 1) : "—"} kolor={sr ? kolorOceny(sr) : undefined} pod={`${r[LZ.ileOcen]} ocen`} />
            <MalyKafel e="Od 1. min" v={`${w.procWyj}%`} pod={`${r[LZ.wyj]} z ${r[LZ.mecze]} m.`} />
            {z.poz === "BR"
              ? <MalyKafel e="Cz. konta" v={r[LZ.czysteKonta]} pod={r[LZ.mecze] ? `${Math.round((r[LZ.czysteKonta] / r[LZ.mecze]) * 100)}% meczów` : undefined} />
              : <MalyKafel e="Min / gol" v={w.minNaGola ?? "—"} pod={w.goleNa90 != null ? `${liczbaPL(w.goleNa90, 2)} gola / 90'` : undefined} />}
            <MalyKafel e="G + A" v={r[LZ.gole] + r[LZ.asysty]} pod={w.kanadyjkaNa90 != null ? `${liczbaPL(w.kanadyjkaNa90, 2)} / 90'` : undefined} />
            <MalyKafel e="Bilans" v={w.bilans} pod={`${w.procZwyciestw}% zwycięstw`} />
            <MalyKafel e="Pełne" v={`${w.procPelnych}%`} pod={`wszedł ${r[LZ.wszedl]} · zszedł ${r[LZ.zszedl]}`} />
            <MalyKafel e="Kartki" v={`${r[LZ.zolte]} / ${r[LZ.czerwone] + r[LZ.zoltoCzerwone]}`} pod="żółte / czerwone" />
            {r[LZ.karne] ? <MalyKafel e="Z karnych" v={r[LZ.karne]} /> : null}
          </SiatkaKafli>
          {w.goleNa90 != null ? ( // P49: wskaźniki „na 90 minut” (jedno źródło: statystykiLigowe/odczyt — też porównanie i skauting)
            <View style={{ marginTop: ODST.m }} accessibilityLabel="Na 90 minut">
              <Text style={[TYP.etykieta, { color: KOL.tekst3, marginBottom: ODST.xs }]}>Na 90 minut</Text>
              <SiatkaKafli>
                {z.poz === "BR" && w.czysteKontaNa90 != null ? <MalyKafel e="Cz. konta / 90'" v={liczbaPL(w.czysteKontaNa90, 2)} /> : null}
                <MalyKafel e="Gole / 90'" v={liczbaPL(w.goleNa90, 2)} />
                <MalyKafel e="Asysty / 90'" v={liczbaPL(w.asystyNa90 ?? 0, 2)} />
                <MalyKafel e="G + A / 90'" v={liczbaPL(w.kanadyjkaNa90 ?? 0, 2)} />
                <MalyKafel e="Kartki / 90'" v={liczbaPL(w.kartkiNa90 ?? 0, 2)} />
                {w.xgNa90 != null ? <>{/* P49 (sesja 2): liczby z modelu meczu na żywo na 90 minut (statystykiLigowe/odczyt.modelNa90) */}
                  <MalyKafel e="xG / 90'" v={liczbaPL(w.xgNa90, 2)} />
                  <MalyKafel e="Strzały / 90'" v={liczbaPL(w.strzalyNa90 ?? 0, 2)} pod={`celne ${liczbaPL(w.celneNa90 ?? 0, 2)}`} />
                  <MalyKafel e="Kl. podania / 90'" v={liczbaPL(w.kluczoweNa90 ?? 0, 2)} />
                  <MalyKafel e="Podania / 90'" v={liczbaPL(w.podaniaNa90 ?? 0, 1)} pod={`celne ${liczbaPL(w.podaniaCelneNa90 ?? 0, 1)}`} />
                  <MalyKafel e="Przechwyty / 90'" v={liczbaPL(w.przechwytyNa90 ?? 0, 2)} />
                  <MalyKafel e="Poj. wygrane / 90'" v={liczbaPL(w.pojedynkiWNa90 ?? 0, 2)} />
                </> : null}
              </SiatkaKafli>
            </View>
          ) : null}
          {kody.length ? (
            <View style={{ marginTop: ODST.m }}>
              <Naglowek pierwsza="ROZGRYWKI" />
              {kody.map((k) => <WierszTabeli key={k} etykieta={NAZWA_ROZGRYWEK[k]} l={sez.wg[k]!} />)}
              {kody.length > 1 ? <WierszTabeli etykieta="Razem" l={r} mocny /> : null}
            </View>
          ) : null}
          {f.length ? (
            <View style={{ flexDirection: "row", gap: ODST.xs, marginTop: ODST.m, flexWrap: "wrap" }}>
              <Text style={[TYP.etykieta, { color: KOL.tekst3, width: "100%" }]}>Ostatnie oceny</Text>
              {f.map((o, i) => (
                <View key={i} style={{ minWidth: 40, paddingVertical: ODST.xs, alignItems: "center", borderRadius: 8, backgroundColor: "rgba(255,255,255,0.05)", borderBottomWidth: 3, borderBottomColor: kolorOceny(o) }}>
                  <Text style={[TYP.liczba, { color: KOL.tekst, fontSize: 14 }]}>{liczbaPL(o, 1)}</Text>
                </View>
              ))}
            </View>
          ) : null}
          {sez.bd ? <Text style={[TYP.maly, { color: KOL.tekst3, marginTop: ODST.s }]}>{sez.bd} {sez.bd === 1 ? "mecz" : "meczów"} sprzed aktualizacji gry — bez minut i ocen.</Text> : null}
        </>
      ) : (
        kar.length ? (
          <View>
            <Naglowek pierwsza="SEZON · KLUB" />
            {kar.map((x, i) => <WierszTabeli key={i} etykieta={`${x.s}/${String((x.s + 1) % 100).padStart(2, "0")}`} podpis={s.kluby[x.k]?.nazwa ?? "inny klub"} l={x.razem} />)}
            {kar.length > 1 ? <WierszTabeli etykieta="Razem" l={karSuma} mocny /> : null}
            <Text style={[TYP.maly, { color: KOL.tekst3, marginTop: ODST.s }]}>Kariera od początku Twojej przygody z klubem: mecze w Twojej lidze i w klubie.{karSuma[LZ.min] ? ` Średnio ${Math.round(karSuma[LZ.min] / Math.max(1, karSuma[LZ.mecze]))} minut na mecz.` : ""}</Text>
          </View>
        ) : <Text style={[TYP.maly, { color: KOL.tekst3 }]}>Jeszcze bez historii.</Text>
      )}
    </Sekcja>
  );
}
