// Rachunek zysków i strat sezonu (audyt 9.12, pkt 31) — z księgi operacji finansowych (engine/ksiegaFinansow):
// tablica wyniku (PasekLiczb), kategorie przychodów i kosztów z porównaniem do poprzedniego sezonu, wykres kasy (próbki
// tygodniowe — słupki od zera, ujemne na czerwono), wskaźnik kosztów kadry UEFA (gdy gramy w Europie) i historia sezonów.
// Wpięty w arkusz Finanse jednym hakiem. Bez zależności od innych arkuszy; dane tylko do odczytu.
import { memo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { PasekLiczb } from "./ds/ekranyGry";
import { TytulSekcji, kwotaSkrot } from "./ds/ekrany";
import { K, st } from "./styl";
import { Sekcja } from "./komponenty";
import type { StanGry } from "../engine/types";
import { KATEGORIE, NAZWA_KATEGORII, type KategoriaKsiegi, type Sumy } from "../engine/ksiegaFinansow/typy";
import { razem } from "../engine/ksiegaFinansow/ksiega";
import { graWEuropie, progUefa, wskaznikRoku } from "../engine/ksiegaFinansow/uefaKosztyKadry";

const netto = (sumy: Sumy, kat: KategoriaKsiegi) => (sumy[kat]?.[0] ?? 0) - (sumy[kat]?.[1] ?? 0); // [wpływy, wydatki ≥ 0]
const znak = (n: number) => `${n > 0 ? "+" : ""}${kwotaSkrot(Math.round(n))}`;
const kolor = (n: number) => (n > 0 ? K.zielony : n < 0 ? K.czerwony : K.szary);
const sezonTxt = (sz: number) => { const r = sz >= 2000 ? sz : 2026 + sz; return `${r}/${String(r + 1).slice(2)}`; };

/** Słupki kasy (jedna seria): wysokość od linii zera, ujemne w kolorze ostrzegawczym, podpisy min / max / teraz. */
function WykresKasy({ punkty }: { punkty: [number, number][] }) {
  const [wybrany, setWybrany] = useState<number | null>(null);
  if (punkty.length < 2) return <Text style={[st.maly, { paddingVertical: 8 }]}>Wykres kasy pojawi się po pierwszych tygodniach sezonu.</Text>;
  const wart = punkty.map((p) => p[1]);
  const max = Math.max(0, ...wart), min = Math.min(0, ...wart), zakres = max - min || 1;
  const H = 96, zeroY = (max / zakres) * H;
  const data = (d: number) => new Date(d * 86400000).toLocaleDateString("pl-PL", { day: "numeric", month: "short" });
  const i = wybrany ?? punkty.length - 1;
  return (
    <View accessibilityRole="image" accessibilityLabel={`Kasa w sezonie: od ${kwotaSkrot(wart[0])} do ${kwotaSkrot(wart[wart.length - 1])}, najniżej ${kwotaSkrot(Math.min(...wart))}, najwyżej ${kwotaSkrot(Math.max(...wart))}`}>
      <Text style={[st.maly, { marginBottom: 6 }]}>{data(punkty[i][0])}: <Text style={{ color: kolor(punkty[i][1]), fontWeight: "900" }}>{kwotaSkrot(punkty[i][1])}</Text></Text>
      <View style={{ height: H, flexDirection: "row", alignItems: "stretch", gap: 2 }}>
        {punkty.map(([d, v], j) => {
          const h = Math.max(2, (Math.abs(v) / zakres) * H);
          const nad = v >= 0;
          return (
            <Pressable key={d} onPress={() => setWybrany(j)} accessibilityLabel={`${data(d)}: ${kwotaSkrot(v)}`} style={{ flex: 1, minWidth: 0 }}>
              <View style={{ position: "absolute", left: 0, right: 0, top: nad ? zeroY - h : zeroY, height: h, borderRadius: 2,
                backgroundColor: nad ? (j === i ? K.akcent : "rgba(255,206,71,0.55)") : (j === i ? K.czerwony : "rgba(255,100,112,0.6)") }} />
            </Pressable>
          );
        })}
        <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: zeroY, height: 1, backgroundColor: K.liniaMocna }} />
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 4 }}>
        <Text style={[st.maly, { fontSize: 11 }]}>{data(punkty[0][0])}</Text>
        <Text style={[st.maly, { fontSize: 11 }]}>najniżej {kwotaSkrot(Math.min(...wart))} · najwyżej {kwotaSkrot(Math.max(...wart))}</Text>
        <Text style={[st.maly, { fontSize: 11 }]}>{data(punkty[punkty.length - 1][0])}</Text>
      </View>
    </View>
  );
}

/** Wiersz kategorii: nazwa, saldo sezonu, zmiana wobec poprzedniego sezonu. */
function WierszKategorii({ nazwa, teraz, poprz, pierwszy }: { nazwa: string; teraz: number; poprz?: number; pierwszy?: boolean }) {
  return (
    <View style={[st.wiersz, { minHeight: 34, paddingVertical: 6, gap: 8, borderTopWidth: pierwszy ? 0 : 1, borderTopColor: K.linia }]}>
      <Text numberOfLines={2} style={{ color: K.szary, fontSize: 13.5, flex: 1, minWidth: 0 }}>{nazwa}</Text>
      <Text style={{ color: kolor(teraz), fontSize: 14, fontWeight: "800", minWidth: 84, textAlign: "right" }}>{znak(teraz)}</Text>
      <Text style={{ color: K.szary, fontSize: 12, minWidth: 76, textAlign: "right" }}>{poprz == null ? "—" : znak(poprz)}</Text>
    </View>
  );
}

export const RachunekSezonu = memo(function RachunekSezonu({ s }: { s: StanGry }) {
  const ks = s.ksiega;
  const kk = ks?.kluby[s.mojKlub];
  const [pokazHistorie, setPokazHistorie] = useState(false);
  // bez useMemo: stan gry zmienia się w miejscu (te same referencje), a liczenie jest tanie
  const dane = (() => {
    if (!ks || !kk) return null;
    const poprz = [...ks.historia].reverse().find((h) => h.sezon === ks.sezon - 1 && h.klubId === s.mojKlub);
    const r = razem(kk.sumy), rp = poprz ? razem(poprz.sumy) : undefined;
    const kat = KATEGORIE.filter((x) => netto(kk.sumy, x) !== 0 || (poprz && netto(poprz.sumy, x) !== 0));
    const przych = kat.filter((x) => netto(kk.sumy, x) > 0 || (netto(kk.sumy, x) === 0 && poprz && netto(poprz.sumy, x) > 0));
    const koszt = kat.filter((x) => !przych.includes(x));
    return { poprz, r, rp, przych, koszt };
  })();
  if (!ks || !kk || !dane) return null;
  const { poprz, r, rp, przych, koszt } = dane;
  const uefa = graWEuropie(s) ? wskaznikRoku(s, s.mojKlub) : null; // 2.1.20 P90: rok kalendarzowy, amortyzacja kart
  const prog = progUefa(s.sezon);

  return (
    <Sekcja tytul={`Rachunek wyników ${sezonTxt(ks.sezon)}`} ikona="📒" styl={{ marginHorizontal: 0 }}>
      <PasekLiczb wKarcie styl={{ marginTop: 4, marginBottom: 6 }} statystyki={[
        { e: "Przychody", v: kwotaSkrot(Math.round(r.przychody)), kolor: K.zielony },
        { e: "Koszty", v: kwotaSkrot(Math.round(r.koszty)), kolor: K.czerwony },
        { e: "Wynik", v: znak(r.wynik), kolor: kolor(r.wynik) },
      ]} />
      <Text style={[st.maly, { marginBottom: 4 }]}>
        Kasa na starcie sezonu {kwotaSkrot(Math.round(kk.start))}, teraz {kwotaSkrot(Math.round(s.kluby[s.mojKlub]?.kasa ?? 0))}.
        {rp ? ` Poprzedni sezon: ${znak(rp.wynik)}.` : ""}
      </Text>

      <TytulSekcji wKarcie tytul="Przychody" prawy={<Text style={[st.maly, { fontSize: 11 }]}>teraz · poprzedni</Text>} />
      {przych.map((x, i) => <WierszKategorii key={x} pierwszy={i === 0} nazwa={NAZWA_KATEGORII[x]} teraz={netto(kk.sumy, x)} poprz={poprz ? netto(poprz.sumy, x) : undefined} />)}
      <TytulSekcji wKarcie tytul="Koszty" prawy={<Text style={[st.maly, { fontSize: 11 }]}>teraz · poprzedni</Text>} />
      {koszt.map((x, i) => <WierszKategorii key={x} pierwszy={i === 0} nazwa={NAZWA_KATEGORII[x]} teraz={netto(kk.sumy, x)} poprz={poprz ? netto(poprz.sumy, x) : undefined} />)}

      <TytulSekcji wKarcie tytul="Kasa w sezonie" />
      <WykresKasy punkty={ks.kasa} />

      {uefa ? (
        <>
          <TytulSekcji wKarcie tytul="Wskaźnik kosztów kadry UEFA" />
          <Text style={[st.maly, { marginTop: 2 }]}>
            Płace, premie i amortyzacja transferów za rok kalendarzowy to <Text style={{ color: uefa.wskaznik > prog ? K.czerwony : uefa.wskaznik > prog - 10 ? K.akcent : K.zielony, fontWeight: "900" }}>{Math.round(uefa.wskaznik)}%</Text> przychodów (limit {prog}%).
            {uefa.wskaznik > prog ? " Po sezonie grozi kara finansowa, a przy dużym przekroczeniu — mniej miejsc na liście A." : ""}
          </Text>
        </>
      ) : null}

      {ks.historia.length ? (
        <>
          <TytulSekcji wKarcie tytul="Historia sezonów" licznik={ks.historia.length} prawy={
            <Pressable onPress={() => setPokazHistorie((x) => !x)} accessibilityRole="button" hitSlop={10} style={{ minHeight: 44, justifyContent: "center", paddingHorizontal: 6 }}>
              <Text style={{ color: K.akcent, fontWeight: "800", fontSize: 13 }}>{pokazHistorie ? "Zwiń" : "Pokaż"}</Text>
            </Pressable>} />
          {pokazHistorie ? [...ks.historia].reverse().map((h, i) => {
            const t = razem(h.sumy);
            return (
              <View key={`${h.sezon}-${h.klubId}`} style={{ paddingVertical: 7, borderTopWidth: i ? 1 : 0, borderTopColor: K.linia }}>
                <View style={[st.wiersz, { justifyContent: "space-between", gap: 8 }]}>
                  <Text numberOfLines={1} style={{ color: K.tekst, fontWeight: "800", fontSize: 14, flex: 1, minWidth: 0 }}>{sezonTxt(h.sezon)} · {h.nazwa}</Text>
                  <Text style={{ color: kolor(t.wynik), fontWeight: "900", fontSize: 14 }}>{znak(t.wynik)}</Text>
                </View>
                <Text numberOfLines={2} style={[st.maly, { fontSize: 12 }]}>
                  {h.liga} · przychody {kwotaSkrot(t.przychody)}, koszty {kwotaSkrot(t.koszty)} · kasa na koniec {kwotaSkrot(h.koniec)}
                  {h.ligaAI ? ` · średni wynik rywali ${znak(h.ligaAI.przychody - h.ligaAI.koszty)}` : ""}
                  {h.wskaznikKadry != null ? ` · koszty kadry ${Math.round(h.wskaznikKadry)}%` : ""}
                </Text>
              </View>
            );
          }) : null}
        </>
      ) : null}
    </Sekcja>
  );
});
