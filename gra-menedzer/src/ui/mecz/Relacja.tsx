// Relacja z rozegranego meczu (wynik, przebieg minuta po minucie, sędziowie, statystyki, oceny, analiza) — wspólna dla
// terminarza klubu, pucharu i karty meczu (src/ui/mecz/KartaMeczu.tsx). Wydzielona z Terminarz.tsx (bez cyklu importów).
import { numerPrzepisu, powodKartkiZOpisu } from "../../engine/przepisyIfab/raport";
import { nazwaWyswietlana } from "../../data/aliasyNazwKlubow";
import { Text, View } from "react-native";
import { mojaLiga } from "../../engine/sezon";
import type { StanGry, Wynik } from "../../engine/types";
import { rytualyPrzedMeczem, tekstRytualuTunel } from "../../engine/tozsamosc/przedmecz";
import { Herb } from "../Herb";
import { daneKs } from "../../data/sedziowie";
import { kartaObserwatora } from "../../engine/generatorSedziow/smaczki";
import { CZCIONKA, K, st, web } from "../styl";
import { M, akcentA } from "../motyw";
import { PlakietkaPoz } from "../komponenty";
import { TwarzZawodnika } from "../Twarz";
import { dec, zl } from "../format";
import { AnalizaPoMeczu } from "../realizm/AnalizaMeczu";
import { analizaDlaWyniku } from "../../engine/realizmMeczu/analiza";
import { opisGolaTla } from "../../engine/generatorAkcji/tla";
import { TablicaMeczu } from "../ds/ekranyGry";
import { TytulSekcji, ZnakWyniku, rodzajWyniku } from "../ds/ekrany";
import { Ikona } from "../Ikona";
import { KOL, PROM } from "../ds/tokeny";
import { Pressable } from "react-native";
import { useState } from "react";
import { RozbicieNoty } from "./RozbicieNoty"; // P46: plusy i minusy noty
import { StatystykiMeczu } from "./StatystykiMeczu"; // P44
import { ProtokolMeczu } from "./ProtokolMeczu"; // P47
import { PowtorkaMeczu } from "./PowtorkaMeczu"; // P50
import { statystykiWyniku } from "../../engine/statystykiMeczu";
import { rozbicieZWyniku } from "../../engine/rozbicieNoty";
import { kaskada } from "../ds/ruch";
import { OPIS_PREMII, sumaPremiiMeczu } from "../../engine/kontrakty/premieMeczu"; // punkt 41
import { mojZawodnik } from "../../engine/karieraZawodnika/wspolne";

/** Znak zdarzenia w przebiegu meczu: ikona wektorowa (gol, zmiana, kontuzja, VAR) albo kartka w kolorze (zamiast emoji). */
function ZnakZdarzenia({ typ }: { typ: string }) {
  if (typ === "zolta" || typ === "czerwona") return <View style={{ width: 11, height: 15, borderRadius: 2, backgroundColor: typ === "zolta" ? KOL.kartkaZolta : KOL.kartkaCzerwona, transform: [{ rotate: "8deg" }] }} />;
  const n = { gol: "pilka", samoboj: "pilka", var: "ekierka", kontuzja: "krzyz", zmiana: "transfer", zawieszenie: "klodka", karny: "cel", przepis: "ekierka" }[typ];
  return n ? <Ikona nazwa={n} rozmiar={15} kolor={typ === "kontuzja" ? KOL.blad : typ === "samoboj" ? KOL.tekst3 : typ === "gol" ? M.akcent : KOL.tekst2} /> : <Text style={{ color: KOL.tekst3 }}>•</Text>;
}

const KOLOR_OCENY = (o: number) => (o >= 8.5 ? K.zielony : o >= 7 ? K.akcent : o >= 5.5 ? K.szary : K.czerwony);

export function ostatniMecz(s: StanGry): Wynik | null {
  const liga = mojaLiga(s);
  for (let r = liga.wyniki.length - 1; r >= 0; r--) {
    const w = liga.wyniki[r]?.find((x) => x.dom === s.mojKlub || x.gosc === s.mojKlub);
    if (w?.zdarzenia) return w;
  }
  return null;
}

export function Relacja({ s, w, tytul }: { s: StanGry; w: Wynik; tytul?: string }) {
  const dom = s.kluby[w.dom];
  const gosc = s.kluby[w.gosc];
  return (
    <View style={st.karta}>
      {/* wynik jak grafika TV (ds/ekranyGry TablicaMeczu) + plakietka W/R/P z perspektywy Twojego klubu (ds/ekrany ZnakWyniku) */}
      <TablicaMeczu wKarcie styl={{ marginTop: 0 }} nadtytul={tytul ?? "Ostatni mecz"} wynik={[w.gd, w.gg]} wynikPodpis="KONIEC"
        dom={{ znak: <Herb klub={dom} rozmiar={50} />, nazwa: nazwaWyswietlana(dom.nazwa), moj: dom.id === s.mojKlub }}
        gosc={{ znak: <Herb klub={gosc} rozmiar={50} />, nazwa: nazwaWyswietlana(gosc.nazwa), moj: gosc.id === s.mojKlub }}
        dodatek={(dom.id === s.mojKlub || gosc.id === s.mojKlub) ? (() => { const moje = dom.id === s.mojKlub ? w.gd : w.gg, ich = dom.id === s.mojKlub ? w.gg : w.gd; const r = rodzajWyniku(moje, ich); return (
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingBottom: 10 }}>
            <ZnakWyniku tekst={r === "W" ? "WYGRANA" : r === "P" ? "PORAŻKA" : "REMIS"} rodzaj={r} szer={92} />
            {w.staty?.xg ? <Text style={[st.maly, { color: KOL.tekst3 }]}>xG {dec(w.staty.xg[0], 1)}:{dec(w.staty.xg[1], 1)}</Text> : null}
          </View>); })() : null} />
      {(() => { // 2.1.11: rytuał przedmeczowy (engine/tozsamosc/przedmecz) — zawodnik kariery albo jeden z Twoich, z hasza meczu
        const ids = (w.oceny ?? []).map((o) => o.id); if (!ids.length) return null;
        const p = rytualyPrzedMeczem(ids.map((id) => s.zawodnicy[id]), `${w.dom}|${w.gosc}|${w.gd}:${w.gg}`, { priorytet: s.karieraZawodnika?.zawodnikId })[0];
        return p ? <Text style={[st.maly, { marginTop: 6, textAlign: "center" }]}>{tekstRytualuTunel(p, `${p.imie ? `${p.imie[0]}. ` : ""}${p.nazwisko}`)}</Text> : null;
      })()}
      <View style={{ marginTop: 6 }}>
        <TytulSekcji wKarcie tytul="Przebieg meczu" />
        {(() => {
          // Relacja chronologiczna (minuta po minucie) z narastającym wynikiem.
          const zdarz = [...(w.zdarzenia ?? [])].filter((z) => z.typ !== "zawieszenie" && z.typ !== "karny").sort((a, b) => a.min - b.min);
          let gd = 0, gg = 0;
          return zdarz.map((z, i) => {
            const zaw = s.zawodnicy[z.zawodnikId];
            const nazw = zaw ? `${zaw.imie ? `${zaw.imie[0]}. ` : ""}${zaw.nazwisko}` : "—";
            const lewo = z.klubId === w.dom;
            if (z.typ === "gol" || z.typ === "samoboj") { if (lewo) gd++; else gg++; }
            const gol = z.typ === "gol" || z.typ === "samoboj";
            const opis = z.typ === "gol" ? `${nazw}${z.opis === "rzut karny" ? " (k.)" : ""}`
              : z.typ === "samoboj" ? z.opis
              : z.typ === "var" || z.typ === "przepis" ? `${z.typ === "przepis" && zaw && /^opatrywany/.test(z.opis) ? `${nazw} — ${z.opis}` : z.opis}${numerPrzepisu(z) ? ` · ${numerPrzepisu(z)}` : ""}` // P18: numer przepisu IFAB; przepis: rzut sędziowski, procedura karnego, wolny pośredni, gol z wrzutu (engine/przepisyIfab); 2.1.22: opieka po faulu — z nazwiskiem zawodnika
              : (z.typ === "zolta" || z.typ === "czerwona") && powodKartkiZOpisu(z) ? `${nazw} (${powodKartkiZOpisu(z)})` // #38 rezerwowy; P8/P108: powód kartki (Przepis 12)
              : nazw;
            const Opis = <View style={{ flex: 1, flexDirection: lewo ? "row-reverse" : "row", alignItems: "center", gap: 6 }}>
              <ZnakZdarzenia typ={z.typ} /><Text style={[st.tekst, { flexShrink: 1, fontSize: 14, textAlign: lewo ? "right" : "left", fontWeight: gol ? "800" : "500" }]}>{opis}</Text></View>;
            return (
              <View key={i}>
              <View style={[st.wiersz, { paddingVertical: 4, minHeight: 32 }]}>
                {lewo ? Opis : <View style={{ flex: 1 }} />}
                <View style={{ width: 62, alignItems: "center" }}>
                  <View style={{ minWidth: 40, paddingHorizontal: 6, minHeight: 22, borderRadius: PROM.pelny, alignItems: "center", justifyContent: "center", backgroundColor: gol ? akcentA(0.16) : "rgba(255,255,255,0.05)", borderWidth: 1, borderColor: gol ? M.akcentBrzeg : K.linia }}>
                    <Text style={[st.maly, { fontSize: 11.5, fontWeight: "800", color: gol ? M.akcent : KOL.tekst2 }]}>{z.min}'{gol ? ` ${gd}:${gg}` : ""}</Text>
                  </View>
                </View>
                {lewo ? <View style={{ flex: 1 }} /> : Opis}
              </View>
              {(() => { const ak = z.typ === "gol" ? opisGolaTla(s, w, z) : null; return ak ? <Text style={[st.maly, { textAlign: lewo ? "left" : "right", fontStyle: "italic", opacity: 0.8, marginBottom: 2 }]}>{ak}</Text> : null; })() /* generator akcji: jak padł gol */}
              </View>
            );
          });
        })()}
        {(w.zdarzenia ?? []).filter((z) => z.typ !== "zawieszenie" && z.typ !== "karny").length === 0 && <Text style={[st.maly, { textAlign: "center" }]}>Bez bramek i kontuzji.</Text>}
        {w.kara ? <Text style={[st.maly, { textAlign: "center", marginTop: 6, color: K.czerwony }]}>Kary dyscyplinarne za kartki (taryfikator PZPN/ZPN): {zl(-w.kara)}</Text> : null}
      </View>
      <PremieMeczu s={s} w={w} /* punkt 41: premie wypłacone za ten mecz (raport meczu — engine/kontrakty/premieMeczu) */ />
      {w.sedzia && (
        <View style={{ marginTop: 6 }}>
          <TytulSekcji wKarcie tytul="Sędziowie" />
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 }}><Ikona nazwa="gwizdek" rozmiar={16} kolor={KOL.tekst2} /><Text style={[st.maly, { textAlign: "center", color: KOL.tekst }]}>{w.sedzia.glowny}{w.sedzia.fifa ? " · FIFA" : ""} ({w.sedzia.styl})</Text></View>
          {(() => { const [i0, ...r] = w.sedzia!.glowny.split(" "); const d = daneKs(i0, r.join(" ")); return d ? <Text style={[st.maly, { textAlign: "center", color: K.szary }]}>{[d.zpn, d.miasto, d.kat?.toLowerCase(), d.fifa].filter(Boolean).join(" · ")}</Text> : null; })()}
          {w.sedzia.klasa && <Text style={[st.maly, { textAlign: "center", color: w.sedzia.real ? K.zielony : K.szary }]}>{w.sedzia.klasa}</Text>}
          {w.sedzia.asystenci.length > 0 && <Text style={[st.maly, { textAlign: "center" }]}>Asystenci: {w.sedzia.asystenci.join(", ")}</Text>}
          {w.sedzia.klubowi && w.sedzia.asystenci.length === 0 && <Text style={[st.maly, { textAlign: "center" }]}>Asystenci klubowi: {[nazwaWyswietlana(s.kluby[w.dom]?.nazwa) ?? "gospodarze", nazwaWyswietlana(s.kluby[w.gosc]?.nazwa) ?? "goście"].join(" i ")} (kolegium delegowało tylko sędziego głównego)</Text> /* P22 */}
          {w.sedzia.techniczny && <Text style={[st.maly, { textAlign: "center" }]}>Techniczny (4.): {w.sedzia.techniczny}</Text>}
          {w.sedzia.var && (
            <Text style={[st.maly, { textAlign: "center" }]}>
              VAR: {w.sedzia.varSedzia ?? "tak"}{w.sedzia.avar ? ` · AVAR: ${w.sedzia.avarSedzia ?? "tak"}` : ""}
            </Text>
          )}
          {(() => { let t: string | undefined; try { t = kartaObserwatora(s, w); } catch { t = undefined; } return t ? <Text style={[st.maly, { textAlign: "center", color: K.szary, marginTop: 2 }]}>{t}</Text> : null; })() /* studio sędziów: historia ocen obserwatora */}
        </View>
      )}
      {(() => { const sm = statystykiWyniku(w); return sm ? <View style={{ marginTop: 6 }}><TytulSekcji wKarcie tytul="Statystyki meczu" /><StatystykiMeczu st={sm} /></View> : null; })() /* P44: wspólne pełne statystyki (engine/statystykiMeczu) */}
      <ProtokolMeczu s={s} w={w} /* P47: protokół jak w Extranecie */ />
      <PowtorkaMeczu s={s} w={w} /* P50: powtórka z zapisu toru piłki (mecze oglądane) */ />
      <OcenyMeczu s={s} w={w} />
      <AnalizaPoMeczu s={s} a={analizaDlaWyniku(s, w)} /* realizm meczu: heatmapy, xG, skróty (mecze obejrzane na żywo) */ />
    </View>
  );
}

/** Statystyka meczu jak w grach konsolowych: wartości po bokach, etykieta pośrodku, pod spodem dwustronny pasek proporcji. */
/** Punkt 41: premie wypłacone za mecz (Wynik.premie — zapis z miejsc wypłaty). Menedżer: wszystkie premie klubu;
 *  kariera zawodnika: tylko premie z jego kontraktu. */
function PremieMeczu({ s, w }: { s: StanGry; w: Wynik }) {
  let ja: string | undefined;
  if (s.karieraZawodnika) { try { ja = mojZawodnik(s)?.id; } catch { ja = undefined; } if (!ja) return null; }
  const lista = (w.premie ?? []).filter((p) => ja == null || p.id === ja);
  if (!lista.length) return null;
  const kto = (id?: string) => { const z = id ? s.zawodnicy[id] : undefined; return id ? (z ? `${z.imie ? `${z.imie[0]}. ` : ""}${z.nazwisko}` : "—") : "Drużyna"; };
  return (
    <View style={{ marginTop: 6 }}>
      <TytulSekcji wKarcie tytul={ja ? "Twoje premie za mecz" : "Premie za mecz"} licznik={lista.length} />
      {lista.map((p, i) => (
        <View key={`${p.id ?? "d"}-${p.za}-${i}`} style={[st.wiersz, { minHeight: 28 }]}>
          <Text style={[st.maly, { flex: 1, color: KOL.tekst }]} numberOfLines={1}>{ja ? "" : `${kto(p.id)} — `}{OPIS_PREMII[p.za]}{p.ile > 1 ? ` ×${p.ile}` : ""}</Text>
          <Text style={[st.maly, { fontWeight: "800", color: KOL.tekst }]}>{zl(p.kwota)}</Text>
        </View>
      ))}
      <Text style={[st.maly, { textAlign: "right", marginTop: 2, color: KOL.tekst2 }]}>Razem: {zl(sumaPremiiMeczu({ premie: lista }))}</Text>
    </View>
  );
}

/** Oceny Twoich zawodników z ostatniego meczu (1–10) + zawodnik meczu. */
function OcenyMeczu({ s, w }: { s: StanGry; w: Wynik }) {
  const [otwarty, setOtwarty] = useState<string | null>(null); // P46: rozbicie noty po dotknięciu wiersza
  // oceny zapisane przy tym meczu; starsze zapisy gry — tylko gdy to ostatni mecz
  const ost = ostatniMecz(s);
  const zrodlo = w.oceny ?? (ost && ost.dom === w.dom && ost.gosc === w.gosc && ost.gd === w.gd && ost.gg === w.gg ? s.ostatnieOceny : undefined);
  const oceny = (zrodlo ?? []).filter((o) => s.zawodnicy[o.id]).sort((a, b) => b.ocena - a.ocena);
  if (!oceny.length) return null;
  const best = oceny[0];
  return (
    <View style={{ marginTop: 6 }}>
      <TytulSekcji wKarcie tytul="Oceny zawodników" licznik={oceny.length} />
      {best && (
        <View style={[st.wiersz, { backgroundColor: akcentA(0.14), borderRadius: 10, padding: 8, marginBottom: 6, minHeight: 48, borderWidth: 1, borderColor: M.akcentBrzeg }]}>
          <View style={{ marginRight: 8 }}><Ikona nazwa="gwiazda" rozmiar={20} kolor={M.akcent} wypelnienie={0.9} /></View>
          <Text style={[st.tekst, { flex: 1, fontWeight: "800" }]}>Najlepszy w drużynie: {s.zawodnicy[best.id].imie} {s.zawodnicy[best.id].nazwisko}</Text>
          <Text style={{ color: KOLOR_OCENY(best.ocena), fontWeight: "900", fontSize: 18 }}>{dec(best.ocena, 1)}</Text>
        </View>
      )}
      {oceny.map((o, i) => {
        const z = s.zawodnicy[o.id];
        const rb = otwarty === o.id ? rozbicieZWyniku(s, { ...w, oceny: zrodlo }, o.id) : null;
        return (
          <View key={o.id}>
          <Pressable onPress={() => setOtwarty(otwarty === o.id ? null : o.id)} accessibilityRole="button" accessibilityLabel={`${z.imie} ${z.nazwisko}, nota ${dec(o.ocena, 1)} — pokaż rozbicie noty`} style={[st.wiersz, { paddingVertical: 5, minHeight: 44, borderTopWidth: 1, borderTopColor: K.linia, ...kaskada(i, 25) }]}>
            <TwarzZawodnika s={s} z={z} rozmiar={30} />
            <View style={{ marginHorizontal: 8 }}><PlakietkaPoz poz={z.poz} maly /></View>
            <Text style={[st.tekst, { flex: 1, fontSize: 14 }]} numberOfLines={1}>{z.imie} {z.nazwisko}</Text>
            <View style={{ width: 44, height: 26, borderRadius: PROM.xs, backgroundColor: KOLOR_OCENY(o.ocena), alignItems: "center", justifyContent: "center", ...web({ boxShadow: "0 2px 0 rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.4)" }) }}>
              <Text style={{ color: "#10231a", fontWeight: "900", fontSize: 13 }}>{dec(o.ocena, 1)}</Text>
            </View>
          </Pressable>
          {rb ? <View style={{ paddingHorizontal: 6, paddingBottom: 6 }}><RozbicieNoty r={rb} /></View> : null}
          </View>
        );
      })}
    </View>
  );
}
