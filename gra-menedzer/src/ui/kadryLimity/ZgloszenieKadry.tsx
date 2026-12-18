// Karta „Zgłoszenie do rozgrywek” (Kadra i Transfery): limit kadry / lista A i B Ekstraklasy, ostrzeżenie o zawodnikach
// spoza listy, wycofanie ze zgłoszenia i przesunięcie do rezerw. Logika: src/engine/kadryLimity.
import { useState } from "react";
import { Alert, Platform, Pressable, Text, View } from "react-native";
import { KOL, ODST, PROM, TYP, Przycisk, Odznaka, akcentA } from "../ds";
import { imieINazwisko } from "../../engine/odmiana";
import { listaZgloszen, maRezerwy, przelaczZgloszenie, przesunDoRezerw, stanKadryLim, zasadyKadry } from "../../engine/kadryLimity";
import type { StanGry } from "../../engine/types";
import { komunikat as oknoGry } from "../okna";

const komunikat = (t: string) => oknoGry(t, "Zgłoszenie do rozgrywek"); // okno w stylu gry (ui/okna)

function ileNieMiesci(n: number): string {
  const d = n % 10, ns = n % 100;
  return n === 1 ? "Jeden zawodnik nie mieści się" : d >= 2 && d <= 4 && (ns < 12 || ns > 14) ? `${n} zawodnicy nie mieszczą się` : `${n} zawodników nie mieści się`;
}

function Pasek({ etyk, n, max, pod }: { etyk: string; n: number; max: number; pod?: string }) {
  const ponad = n > max, pelny = n === max;
  const kol = ponad ? KOL.ostrzezenie : pelny ? KOL.akcent : KOL.sukces;
  return (
    <View style={{ flexBasis: "47%", flexGrow: 1, padding: ODST.s, borderRadius: PROM.m, borderWidth: 1, borderColor: ponad ? KOL.ostrzezenie : KOL.linia, backgroundColor: "rgba(255,255,255,0.03)" }}>
      <Text style={[TYP.mikro, { color: KOL.tekst3 }]}>{etyk}</Text>
      <Text style={[TYP.liczba, { color: ponad ? KOL.ostrzezenie : KOL.tekst, fontSize: 18 }]}>{n}<Text style={{ color: KOL.tekst3, fontSize: 13 }}> / {max}</Text></Text>
      <View style={{ height: 4, borderRadius: 2, backgroundColor: "rgba(255,255,255,0.08)", marginTop: 4, overflow: "hidden" }}>
        <View style={{ width: `${Math.min(100, (n / Math.max(1, max)) * 100)}%`, height: 4, backgroundColor: kol }} />
      </View>
      {pod ? <Text style={[TYP.mikro, { color: KOL.tekst3, marginTop: 2 }]} numberOfLines={2}>{pod}</Text> : null}
    </View>
  );
}

/** `kompakt` — sam licznik i ostrzeżenie (zakładka Transfery); pełna wersja z listą — zakładka Kadra. */
export function ZgloszenieKadry({ s, odswiez, kompakt }: { s: StanGry; odswiez: () => void; kompakt?: boolean }) {
  const [rozwin, setRozwin] = useState(false);
  const [zasady, setZasady] = useState(false);
  const k = s.kluby[s.mojKlub];
  if (!k || s.zwolniony) return null;
  const w = listaZgloszen(s, s.mojKlub);
  const p = w.przepisy;
  const wyc = new Set(stanKadryLim(s).wyc);
  const ponad = w.poza.filter((x) => !wyc.has(x.id));
  const n = k.zawodnicy.length;
  const rez = maRezerwy(s);
  const odznaka = ponad.length ? `${ponad.length} poza listą` : n >= p.limit ? "kadra pełna" : `wolne: ${p.limit - n}`;
  const lista = (rozwin ? w.poza : w.poza.slice(0, 4));

  return (
    <View style={{ marginHorizontal: 12, marginTop: 12, padding: ODST.m, borderRadius: PROM.l, borderWidth: 1, borderColor: ponad.length ? KOL.ostrzezenie : akcentA(0.3), backgroundColor: "rgba(255,255,255,0.035)" }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: ODST.s }}>
        <Text style={[TYP.etykieta, { color: KOL.akcent }]} numberOfLines={1}>Zgłoszenie do rozgrywek</Text>
        <Odznaka tekst={odznaka} kolor={ponad.length ? KOL.ostrzezenie : n >= p.limit ? KOL.akcent : KOL.sukces} puls={ponad.length > 0} />
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: ODST.xs, marginTop: ODST.s }}>
        {p.listaA && p.listaB ? <>
          <Pasek etyk="Lista A" n={w.A.length} max={p.listaA.max} pod={`dowolni ${w.liczby.dowolni}/${p.listaA.dowolne} · szkoleni w PL ${w.liczby.federacja} · wychow. ${w.liczby.klub}`} />
          <Pasek etyk="Lista B (młodzieżowcy)" n={w.B.length} max={p.listaB.maxGra} pod={`młodzi cudzoziemcy ${w.liczby.bObcy}/${p.listaB.obcyMax}`} />
        </> : <Pasek etyk="Kadra pierwszego zespołu" n={n} max={p.limit} pod={p.protokol ? `do protokołu meczowego ${p.protokol} nazwisk` : "zgłoszeni do gry w lidze"} />}
      </View>
      {ponad.length > 0 && (
        <Text style={[TYP.maly, { color: KOL.ostrzezenie, marginTop: ODST.s }]}>
          ⚠️ {ileNieMiesci(ponad.length)} na liście — w meczach ligowych nie zagra. Nowych zawodników nie zgłosisz, dopóki nie zrobisz miejsca: sprzedaż, wypożyczenie, rozwiązanie umowy{rez ? " albo rezerwy" : ""}.
        </Text>
      )}
      {!ponad.length && n >= p.limit && (
        <Text style={[TYP.maly, { color: KOL.tekst2, marginTop: ODST.s }]}>Kadra pełna — kolejnego zawodnika zgłosisz dopiero po czyimś odejściu.</Text>
      )}
      {!kompakt && w.poza.length > 0 && (
        <View style={{ marginTop: ODST.s }}>
          {lista.map((x) => {
            const z = s.zawodnicy[x.id]; if (!z) return null;
            const wycofany = wyc.has(x.id);
            return (
              <View key={x.id} style={{ flexDirection: "row", alignItems: "center", gap: ODST.s, paddingVertical: ODST.xs, borderTopWidth: 1, borderTopColor: KOL.linia }}>
                <View style={{ flex: 1 }}>
                  <Text style={[TYP.maly, { color: KOL.tekst, fontWeight: "700" }]} numberOfLines={1}>{imieINazwisko(z)} · {z.poz} · {Math.floor(z.umiej)}</Text>
                  <Text style={[TYP.mikro, { color: wycofany ? KOL.tekst3 : KOL.ostrzezenie }]} numberOfLines={2}>{x.powod}</Text>
                </View>
                {rez && <Pressable accessibilityRole="button" onPress={() => { const b = przesunDoRezerw(s, x.id); odswiez(); komunikat(b ?? `${imieINazwisko(z)} przesunięty do rezerw — trenuje i gra w drugim zespole.`); }} style={{ minHeight: 44, justifyContent: "center", paddingHorizontal: ODST.s }}>
                  <Text style={[TYP.mikro, { color: KOL.akcent, fontWeight: "700" }]}>Do rezerw</Text>
                </Pressable>}
                {wycofany && <Pressable accessibilityRole="button" onPress={() => { komunikat(przelaczZgloszenie(s, x.id)); odswiez(); }} style={{ minHeight: 44, justifyContent: "center", paddingHorizontal: ODST.s }}>
                  <Text style={[TYP.mikro, { color: KOL.sukces, fontWeight: "700" }]}>Zgłoś</Text>
                </Pressable>}
              </View>
            );
          })}
          {w.poza.length > 4 && <Pressable onPress={() => setRozwin(!rozwin)} style={{ minHeight: 44, justifyContent: "center" }}><Text style={[TYP.mikro, { color: KOL.akcent }]}>{rozwin ? "Zwiń" : `Pokaż wszystkich (${w.poza.length})`}</Text></Pressable>}
        </View>
      )}
      {!kompakt && ponad.length > 0 && (
        <Text style={[TYP.mikro, { color: KOL.tekst3, marginTop: ODST.xs }]}>Możesz też wycofać ze zgłoszenia kogoś innego (profil zawodnika → Transfery i kontrakt), żeby zrobić miejsce na liście dla lepszego.</Text>
      )}
      <View style={{ marginTop: ODST.s }}>
        <Przycisk tekst={zasady ? "Ukryj zasady" : "Zasady zgłoszeń"} wariant="drugi" maly onPress={() => setZasady(!zasady)} />
      </View>
      {zasady && zasadyKadry(p).map((t, i) => <Text key={i} style={[TYP.mikro, { color: KOL.tekst2, marginTop: ODST.xs }]}>• {t}</Text>)}
    </View>
  );
}

/** Przycisk do profilu zawodnika: wycofaj / przywróć zgłoszenie. */
export function PrzyciskZgloszenia({ s, zId, odswiez }: { s: StanGry; zId: string; odswiez: () => void }) {
  const k = s.kluby[s.mojKlub];
  if (!k || !k.zawodnicy.includes(zId)) return null;
  const wyc = stanKadryLim(s).wyc.includes(zId);
  return <Przycisk tekst={wyc ? "Zgłoś do rozgrywek" : "Wycofaj ze zgłoszenia"} ikona={wyc ? "📝" : "🚫"} wariant="drugi" maly onPress={() => { komunikat(przelaczZgloszenie(s, zId)); odswiez(); }} />;
}
