// Punkt 39: zakładka „Kartki” w Składzie — kto pauzuje (i które mecze opuści), kto jest „jedną żółtą od pauzy”, ile kartek
// do progu wg przepisów szczebla, czerwone, kumulacja, kary pieniężne w klasach bez automatycznej pauzy, osobne ewidencje
// Pucharu Polski i pucharów UEFA, miejsce w klasyfikacji fair play. Dane: engine/statystykiLigowe → zestawienieKartek.
import { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { StanGry } from "../../engine/types";
import { zestawienieKartek, type WierszKartek } from "../../engine/statystykiLigowe";
import { DOTYK, KOL, ODST, PasekLiczb, PROM, TYP } from "../ds";
import { PustyStan } from "../komponenty";
import { M } from "../motyw";
import { Sekcja, Segmenty, WierszRankingu } from "./wspolne";

const Kartka = ({ kolor, n }: { kolor: string; n?: number }) => (
  <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
    <View style={{ width: 10, height: 14, borderRadius: 2, backgroundColor: kolor }} />
    {n != null ? <Text style={[TYP.liczba, { fontSize: 13, color: KOL.tekst }]}>{n}</Text> : null}
  </View>
);
const ZoltoCzerwona = ({ n }: { n: number }) => (
  <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
    <View style={{ width: 10, height: 14 }}>
      <View style={{ position: "absolute", left: 0, top: 0, width: 8, height: 12, borderRadius: 2, backgroundColor: KOL.kartkaZolta }} />
      <View style={{ position: "absolute", left: 3, top: 2, width: 8, height: 12, borderRadius: 2, backgroundColor: KOL.kartkaCzerwona }} />
    </View>
    <Text style={[TYP.liczba, { fontSize: 13, color: KOL.tekst }]}>{n}</Text>
  </View>
);

/** Kropki progu: wypełnione = żółte w bieżącym „cyklu” do pauzy. */
function KropkiProgu({ zolte, doProgu }: { zolte: number; doProgu: number | null }) {
  if (doProgu == null) return null;
  const cykl = 4; // progi PZPN co 4 napomnienia
  const pelne = Math.max(0, Math.min(cykl - 1, cykl - doProgu, zolte));
  return (
    <View style={{ flexDirection: "row", gap: 3 }} accessibilityLabel={`${doProgu} do pauzy`}>
      {Array.from({ length: cykl }, (_, i) => <View key={i} style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: i < pelne ? KOL.kartkaZolta : "rgba(255,255,255,0.12)", borderWidth: i === cykl - 1 ? 1 : 0, borderColor: KOL.kartkaCzerwona }} />)}
    </View>
  );
}

export function KartkiDruzyny({ s, onZawodnik }: { s: StanGry; onZawodnik?: (id: string) => void }) {
  const d = useMemo(() => zestawienieKartek(s), [s, s.kolejka, s.dzien]);
  const [ewid, setEwid] = useState<"liga" | "pp" | "ue">("liga");
  const rywal = (id?: string) => (id ? s.kluby[id]?.nazwa ?? "—" : "—");
  const pauzuja = d.wiersze.filter((w) => w.pauza > 0);
  const zagrozeni = d.wiersze.filter((w) => w.zagrozony);
  const zKartkami = d.wiersze.filter((w) => w.zolte || w.czerwone || w.zoltoCzerwone);
  const pp = d.wiersze.filter((w) => w.pp), ue = d.wiersze.filter((w) => w.ue);
  const nazwa = (w: WierszKartek) => `${w.z.imie} ${w.z.nazwisko}`;
  return (
    <View>
      <PasekLiczb wKarcie tytul="Dyscyplina drużyny" statystyki={[
        { e: "Żółte", v: d.razem.zolte, kolor: KOL.kartkaZolta },
        { e: "Czerwone", v: d.razem.czerwone + d.razem.zoltoCzerwone, kolor: KOL.kartkaCzerwona },
        { e: "Pauzują", v: d.razem.pauzuja, kolor: d.razem.pauzuja ? KOL.blad : undefined },
        { e: "Fair play", v: d.miejsceFairPlay ? `${d.miejsceFairPlay}.` : "—", kolor: M.akcent },
      ]} />
      <View style={{ marginHorizontal: ODST.m, marginTop: ODST.m }}>
        <Segmenty opcje={[["liga", "Liga"], ["pp", `Puchar Polski${pp.length ? ` · ${pp.length}` : ""}`], ["ue", `UEFA${ue.length ? ` · ${ue.length}` : ""}`]]} wartosc={ewid} na={setEwid} />
      </View>

      {ewid === "liga" ? (
        <>
          <Sekcja tytul="Pauzują" licznik={pauzuja.length || undefined} wariant={pauzuja.length ? "wyrozniona" : undefined}>
            {pauzuja.length ? pauzuja.map((w) => (
              <Pressable key={w.z.id} onPress={() => onZawodnik?.(w.z.id)} accessibilityRole="button" accessibilityLabel={`${nazwa(w)}, pauza ${w.pauza}`}
                style={{ minHeight: DOTYK, paddingVertical: ODST.xs, borderTopWidth: 1, borderTopColor: KOL.linia }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: ODST.s }}>
                  <Text style={[TYP.trescMocna, { color: KOL.tekst, flex: 1 }]} numberOfLines={1}>{nazwa(w)} <Text style={{ color: KOL.tekst3, fontWeight: "500" }}>{w.z.poz}</Text></Text>
                  <Text style={[TYP.liczba, { color: KOL.blad }]}>{w.pauza} {w.pauza === 1 ? "mecz" : w.pauza < 5 ? "mecze" : "meczów"}</Text>
                </View>
                {w.pauzaNa?.length ? <Text style={[TYP.maly, { color: KOL.tekst3 }]}>Opuści: {w.pauzaNa.map((m) => `${m.kolejka + 1}. kol. ${m.dom ? "z" : "u"} ${rywal(m.rywal)}`).join(", ")}</Text> : null}
              </Pressable>
            )) : <Text style={[TYP.maly, { color: KOL.tekst3 }]}>Nikt nie pauzuje — cała kadra do dyspozycji.</Text>}
          </Sekcja>
          {!d.bezPauz ? (
            <Sekcja tytul="Jedną żółtą od pauzy" licznik={zagrozeni.length || undefined}>
              {zagrozeni.length ? zagrozeni.map((w) => (
                <Pressable key={w.z.id} onPress={() => onZawodnik?.(w.z.id)} accessibilityRole="button" style={{ minHeight: DOTYK, paddingVertical: ODST.xs, borderTopWidth: 1, borderTopColor: KOL.linia }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: ODST.s }}>
                    <Text style={[TYP.trescMocna, { color: KOL.tekst, flex: 1 }]} numberOfLines={1}>{nazwa(w)}</Text>
                    <Kartka kolor={KOL.kartkaZolta} n={w.zolte} />
                  </View>
                  {w.nastepnyMecz ? <Text style={[TYP.maly, { color: KOL.ostrzezenie }]}>Żółta w meczu z {rywal(w.nastepnyMecz.rywal)} = {w.pauzaProgu === 2 ? "2 mecze" : "pauza"}{w.stracony ? ` (opuści mecz z ${rywal(w.stracony.rywal)})` : ""}.</Text> : null}
                </Pressable>
              )) : <Text style={[TYP.maly, { color: KOL.tekst3 }]}>Nikt nie stoi na progu pauzy.</Text>}
            </Sekcja>
          ) : null}
          <Sekcja tytul="Ewidencja ligowa" licznik={zKartkami.length || undefined} opis={d.regula}>
            {zKartkami.length ? (
              <>
                <View style={{ flexDirection: "row", paddingBottom: ODST.xs }}>
                  <Text style={[TYP.mikro, { color: KOL.tekst3, flex: 1 }]}>ZAWODNIK</Text>
                  <Text style={[TYP.mikro, { color: KOL.tekst3, width: 92, textAlign: "center" }]}>KARTKI</Text>
                  <Text style={[TYP.mikro, { color: KOL.tekst3, width: 82, textAlign: "right" }]}>{d.bezPauz ? "KARA" : "DO PAUZY"}</Text>
                </View>
                {zKartkami.map((w) => (
                  <Pressable key={w.z.id} onPress={() => onZawodnik?.(w.z.id)} accessibilityRole="button" accessibilityLabel={`${nazwa(w)}: ${w.zolte} żółtych`}
                    style={{ flexDirection: "row", alignItems: "center", minHeight: DOTYK, borderTopWidth: 1, borderTopColor: KOL.linia }}>
                    <Text style={[TYP.tresc, { color: KOL.tekst, flex: 1, fontSize: 14 }]} numberOfLines={1}>{w.z.nazwisko} <Text style={{ color: KOL.tekst3, fontSize: 12 }}>{w.z.poz}</Text></Text>
                    <View style={{ width: 92, flexDirection: "row", justifyContent: "center", gap: ODST.s }}>
                      <Kartka kolor={KOL.kartkaZolta} n={w.zolte} />
                      {w.zoltoCzerwone ? <ZoltoCzerwona n={w.zoltoCzerwone} /> : null}
                      {w.czerwone ? <Kartka kolor={KOL.kartkaCzerwona} n={w.czerwone} /> : null}
                    </View>
                    <View style={{ width: 82, alignItems: "flex-end", gap: 2 }}>
                      {d.bezPauz
                        ? <Text style={[TYP.maly, { color: KOL.tekst2 }]}>{w.kara ? `${w.kara.toLocaleString("pl-PL")} zł` : "—"}</Text>
                        : <><KropkiProgu zolte={w.zolte} doProgu={w.doProgu} /><Text style={[TYP.mikro, { color: w.zagrozony ? KOL.ostrzezenie : KOL.tekst3 }]}>{w.pauza ? `pauza ${w.pauza}` : w.doProgu != null ? `jeszcze ${w.doProgu}` : ""}</Text></>}
                    </View>
                  </Pressable>
                ))}
              </>
            ) : <PustyStan maly ikona="🟨" tytul="Czysta karta" podpowiedz="W tym sezonie bez kartek w lidze." />}
          </Sekcja>
          {d.fairPlay.some((f) => f.mecze > 0) ? (
            <Sekcja tytul="Fair play ligi" opis="Punkty karne: żółta 1, czerwona 3. Mniej punktów — wyżej.">
              {d.fairPlay.slice(0, 5).map((f, i) => <WierszRankingu key={f.klubId} nr={i + 1} klub={s.kluby[f.klubId]} tytul={s.kluby[f.klubId]?.nazwa ?? "—"} podpis={`${f.zolte} żół. · ${f.czerwone} czerw. · ${f.mecze} m.`} wartosc={`${f.pkt}`} moj={f.klubId === s.mojKlub} />)}
              {d.miejsceFairPlay && d.miejsceFairPlay > 5 ? <Text style={[TYP.maly, { color: KOL.tekst2, marginTop: ODST.xs }]}>Twoja drużyna: {d.miejsceFairPlay}. miejsce.</Text> : null}
            </Sekcja>
          ) : null}
        </>
      ) : (
        <Sekcja tytul={ewid === "pp" ? "Puchar Polski — osobna ewidencja" : "Puchary UEFA — osobna ewidencja"} opis={ewid === "pp" ? d.pucharRegula : d.uefaRegula}>
          {(ewid === "pp" ? pp : ue).length ? (ewid === "pp" ? pp : ue).map((w) => {
            const e = (ewid === "pp" ? w.pp : w.ue)!;
            return (
              <View key={w.z.id} style={{ flexDirection: "row", alignItems: "center", minHeight: DOTYK, borderTopWidth: 1, borderTopColor: KOL.linia, gap: ODST.s }}>
                <Text style={[TYP.tresc, { color: KOL.tekst, flex: 1, fontSize: 14 }]} numberOfLines={1}>{nazwa(w)}</Text>
                <Kartka kolor={KOL.kartkaZolta} n={e.zolte} />
                <Text style={[TYP.maly, { width: 96, textAlign: "right", color: e.pauza ? KOL.blad : KOL.tekst3 }]}>{e.pauza ? `pauza ${e.pauza}` : e.doProgu != null ? `do pauzy ${e.doProgu}` : "—"}</Text>
              </View>
            );
          }) : <PustyStan maly ikona={ewid === "pp" ? "🏆" : "⭐"} tytul="Bez kartek" podpowiedz={ewid === "pp" ? "Kartki z Pucharu Polski nie wliczają się do ligi." : "Kartki z pucharów UEFA liczone są osobno."} />}
        </Sekcja>
      )}
      <View style={{ height: ODST.l, borderRadius: PROM.s }} />
    </View>
  );
}
