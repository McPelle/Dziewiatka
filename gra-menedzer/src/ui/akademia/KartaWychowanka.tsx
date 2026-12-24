// Karta wychowanka akademii: nagłówek, ścieżka rozwoju, wiek biologiczny, testy motoryczne (centyle wobec rocznika
import { potencjalWidoczny, tekstPotencjalu } from "../../engine/potencjalWidoczny"; // P62
// akademii), szkoła, rodzina, umowa / agent i składniki rozwoju. Wszystko liczone z silnika (engine/akademia).
import { Alert, Platform, Pressable, Text, View } from "react-native";
import type { StanGry } from "../../engine/types";
import {
  kartaWychowanka, maKontraktAkademii, podpiszPierwszyKontrakt, podpiszUmoweSzkoleniowa, rozmowaZRodzicami, skladnikiRozwoju, stanAkademii,
} from "../../engine/akademia";
import { promujJuniora, promujJunioraDoRezerw, rezerwyDlaJuniora } from "../../engine/juniorzy";
import { dataGry } from "../../engine/extranet";
import { K, st } from "../styl";
import { M } from "../motyw";
import { OcenaOVR, WierszDanych } from "../komponenty";
import { Twarz, TwarzZawodnika } from "../Twarz";
import { IkonaLubEmoji } from "../Ikona";
import { odm } from "../../engine/losuj";
import { ArkuszEkranu } from "../ds/arkusz";
import { komunikat } from "../okna";

// komunikaty w stylu gry (ui/okna) — bez systemowych okienek

export function Pasek({ wartosc, kolor = M.akcent2, wys = 7 }: { wartosc: number; kolor?: string; wys?: number }) {
  return (
    <View style={{ height: wys, borderRadius: wys / 2, backgroundColor: "rgba(255,255,255,0.08)", overflow: "hidden", flex: 1 }}>
      <View style={{ width: `${Math.max(2, Math.min(100, wartosc))}%`, height: "100%", backgroundColor: kolor, borderRadius: wys / 2 }} />
    </View>
  );
}

export function KartaWychowankaModal({ s, id, onClose, odswiez, onProfil }: { s: StanGry; id: string | null; onClose: () => void; odswiez: () => void; onProfil: (id: string) => void }) {
  const z = id ? s.zawodnicy[id] : undefined;
  if (!z) return null;
  const sa = stanAkademii(s);
  const k = kartaWychowanka(s, z, sa);
  const wAkademii = (s.kluby[s.mojKlub]?.juniorzy ?? []).includes(z.id);
  const miesiac = dataGry(s).getMonth() + 1;
  const skladniki = skladnikiRozwoju(s, z, sa, miesiac);
  const umowa = sa?.umowy[z.id];
  const kontrakt = maKontraktAkademii(s, z.id);
  const wzrost = sa?.wzrostowe?.[z.id];
  const akcja = (f: () => string | null) => { const b = f(); odswiez(); if (b) komunikat(b); };
  const kolStanu = { zrobione: K.zielony, teraz: M.akcent, przed: K.szary, pominiete: K.szary } as const;

  return (
    <ArkuszEkranu widoczny={true} onZamknij={onClose} wys="94%" kolumny={false} ikona="🎓" nadtytul="Karta wychowanka" tytul={`${z.imie} ${z.nazwisko}`}>
            <View style={[st.wiersz, { gap: 12 }]}>
              <TwarzZawodnika s={s} z={z} rozmiar={64} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[st.tytul, { fontSize: 19 }]} numberOfLines={2}>{k.naglowek}</Text>
                <Text style={st.maly}>{odm(z.wiek, "rok", "lata", "lat")} · urodzony w {["I", "II", "III", "IV"][k.kwartal - 1]} kwartale{z.wychowanek ? ` · wychowanek: ${z.wychowanek}` : ""}</Text>
              </View>
              <OcenaOVR v={z.umiej} rozmiar={40} podpis={`pot. ${tekstPotencjalu(s, z)}`} />
            </View>
            {k.status.map((t, i) => <Text key={i} style={[st.maly, { marginTop: 4 }]}>{t}</Text>)}
            {wzrost && <Text style={[st.maly, { marginTop: 6, color: K.czerwony }]}>Uraz przeciążeniowy okresu wzrostu: {wzrost[0]} — trening ograniczony, rozwój wolniejszy.</Text>}

            <Text style={[st.naglowek, { marginTop: 16 }]}>Ścieżka rozwoju</Text>
            {k.sciezka.map((e, i) => (
              <View key={i} style={[st.wiersz, { alignItems: "flex-start", gap: 10, paddingVertical: 5 }]}>
                <View style={{ alignItems: "center", width: 26 }}>
                  <View style={{ width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: kolStanu[e.stan], alignItems: "center", justifyContent: "center", opacity: e.stan === "przed" || e.stan === "pominiete" ? 0.55 : 1 }}>
                    <IkonaLubEmoji znak={e.ikona} rozmiar={13} kolor={kolStanu[e.stan]} />
                  </View>
                  {i < k.sciezka.length - 1 && <View style={{ width: 2, height: 14, backgroundColor: K.linia, marginTop: 2 }} />}
                </View>
                <View style={{ flex: 1, opacity: e.stan === "przed" || e.stan === "pominiete" ? 0.6 : 1 }}>
                  <Text style={[st.tekst, { fontSize: 14, fontWeight: e.stan === "teraz" ? "800" : "600", color: e.stan === "teraz" ? M.akcent : K.tekst }]}>{e.tytul}</Text>
                  <Text style={st.maly}>{e.opis}</Text>
                </View>
              </View>
            ))}

            <Text style={[st.naglowek, { marginTop: 16 }]}>Wiek biologiczny</Text>
            <WierszDanych pierwszy etyk="Metrykalny / biologiczny" wart={`${k.bio.metrykalny.toFixed(1).replace(".", ",")} / ${k.bio.biologiczny.toFixed(1).replace(".", ",")} roku`} kolor={k.bio.biologiczny < k.bio.metrykalny - 0.5 ? K.niebieski : k.bio.biologiczny > k.bio.metrykalny + 0.5 ? M.akcent : undefined} />
            <WierszDanych etyk="Szczyt skoku wzrostowego" wart={`ok. ${k.bio.phv.toFixed(1).replace(".", ",")} r.ż. · ${k.bio.faza}`} />
            <Text style={[st.maly, { marginTop: 4 }]}>{k.bio.opis}</Text>

            <Text style={[st.naglowek, { marginTop: 16 }]}>Testy motoryczne (centyl w roczniku akademii)</Text>
            {k.testy.map((t) => (
              <View key={t.nazwa} style={[st.wiersz, { gap: 8, paddingVertical: 4 }]}>
                <Text style={[st.maly, { width: 128 }]} numberOfLines={1}>{t.nazwa}</Text>
                <Text style={[st.tekst, { width: 62, fontSize: 13, fontWeight: "700" }]}>{t.wynik}</Text>
                <Pasek wartosc={t.centyl} kolor={t.centyl >= 75 ? K.zielony : t.centyl <= 25 ? K.czerwony : M.akcent2} />
                <Text style={[st.maly, { width: 30, textAlign: "right" }]}>{t.centyl}</Text>
              </View>
            ))}

            <Text style={[st.naglowek, { marginTop: 16 }]}>Szkoła</Text>
            <WierszDanych pierwszy etyk="Szkoła" wart={k.szkola.nazwa} />
            <WierszDanych etyk="Klasa" wart={k.szkola.klasa} />
            <WierszDanych etyk="Średnia ocen" wart={k.szkola.srednia.toFixed(2).replace(".", ",")} kolor={k.szkola.srednia < 3 ? K.czerwony : k.szkola.srednia >= 4.5 ? K.zielony : undefined} />
            <WierszDanych etyk="Zachowanie" wart={k.szkola.zachowanie} />
            {k.szkola.matura && <WierszDanych etyk={`Matura ${k.szkola.matura.rok}`} wart={k.szkola.matura.wynik} kolor={k.szkola.matura.zdana ? K.zielony : K.czerwony} />}
            <Text style={[st.maly, { marginTop: 4 }]}>{k.szkola.uwaga}</Text>

            <Text style={[st.naglowek, { marginTop: 16 }]}>Rodzina</Text>
            <View style={[st.wiersz, { gap: 14, marginBottom: 6 }]}>
              {[k.rodzina.ojciec, k.rodzina.matka].map((r, i) => (
                <View key={i} style={[st.wiersz, { gap: 8, flex: 1 }]}>
                  <Twarz seed={`${r.imie} ${r.nazwisko}`} dna={r.dna} rola="inna" ubior="rodzina" wiek={z.wiek + 27 + i} rozmiar={40} />
                  <View style={{ flex: 1 }}>
                    <Text style={[st.tekst, { fontSize: 13 }]} numberOfLines={1}>{r.imie} {r.nazwisko}</Text>
                    <Text style={[st.maly, { fontSize: 11.5 }]} numberOfLines={2}>{i ? "mama" : "tata"} · {r.zawod}</Text>
                  </View>
                </View>
              ))}
            </View>
            <WierszDanych pierwszy etyk="Rodzice" wart={k.rodzina.typ} />
            <WierszDanych etyk="Dojazd na treningi" wart={k.rodzina.internat ? "internat klubu" : k.rodzina.dojazd} />
            <Text style={[st.maly, { marginTop: 4 }]}>{k.rodzina.opis}</Text>

            <Text style={[st.naglowek, { marginTop: 16 }]}>Umowa i otoczenie</Text>
            <Text style={st.tekst}>{k.umowa ? k.umowa.opis : "Brak umowy z klubem — przy odejściu należy się tylko ekwiwalent za wyszkolenie."}</Text>
            {k.agent && (
              <View style={{ marginTop: 8 }}>
                <Text style={[st.tekst, { color: K.czerwony, fontSize: 14 }]}>Wokół chłopaka krąży menedżer {k.agent.kto}{k.agent.klub ? ` (${k.agent.klub})` : ""}.</Text>
                <View style={[st.wiersz, { gap: 8, marginTop: 4 }]}>
                  <Text style={[st.maly, { width: 90 }]}>Presja</Text>
                  <Pasek wartosc={k.agent.presja} kolor={k.agent.presja >= 60 ? K.czerwony : M.akcent} />
                  <Text style={[st.maly, { width: 30, textAlign: "right" }]}>{k.agent.presja}</Text>
                </View>
              </View>
            )}

            {skladniki.length > 0 && (
              <>
                <Text style={[st.naglowek, { marginTop: 16 }]}>Co wpływa na rozwój</Text>
                {skladniki.map((x) => (
                  <WierszDanych key={x.nazwa} etyk={x.nazwa} wart={`${x.wplyw > 0 ? "+" : ""}${Math.round(x.wplyw * 100)}%`} kolor={x.wplyw > 0 ? K.zielony : x.wplyw < 0 ? K.czerwony : undefined} />
                ))}
              </>
            )}

            <View style={{ gap: 6, marginTop: 16 }}>
              {wAkademii && !umowa && z.wiek >= 12 && (
                <Pressable style={[st.przyciskMaly, { borderColor: K.niebieski }]} onPress={() => sa && akcja(() => podpiszUmoweSzkoleniowa(s, sa, z.id))}>
                  <Text style={[st.przyciskMalyTekst, { color: K.niebieski }]}>Umowa szkoleniowa z rodzicami</Text>
                </Pressable>
              )}
              {wAkademii && !kontrakt && z.wiek >= 16 && (
                <Pressable style={[st.przyciskMaly, { borderColor: M.akcent }]} onPress={() => sa && akcja(() => podpiszPierwszyKontrakt(s, sa, z.id))}>
                  <Text style={[st.przyciskMalyTekst, { color: M.akcent }]}>Pierwszy kontrakt zawodowy</Text>
                </Pressable>
              )}
              {wAkademii && (
                <Pressable style={st.przyciskMaly} onPress={() => sa && akcja(() => rozmowaZRodzicami(s, sa, z.id))}>
                  <Text style={st.przyciskMalyTekst}>Rozmowa z rodzicami</Text>
                </Pressable>
              )}
              {wAkademii && (
                <Pressable style={[st.przyciskMaly, { borderColor: K.zielony }]} onPress={() => akcja(() => promujJuniora(s, z.id))}>
                  <Text style={[st.przyciskMalyTekst, { color: K.zielony }]}>Powołaj do pierwszej drużyny</Text>
                </Pressable>
              )}
              {wAkademii && rezerwyDlaJuniora(s) && (
                <Pressable style={[st.przyciskMaly, { borderColor: K.niebieski }]} onPress={() => akcja(() => promujJunioraDoRezerw(s, z.id))}>
                  <Text style={[st.przyciskMalyTekst, { color: K.niebieski }]}>Do rezerw</Text>
                </Pressable>
              )}
              <Pressable style={st.przyciskMaly} onPress={() => onProfil(z.id)}>
                <Text style={st.przyciskMalyTekst}>Pełny profil zawodnika</Text>
              </Pressable>
            </View>

            <Pressable style={[st.przycisk, { marginHorizontal: 0, marginTop: 14 }]} onPress={onClose}>
              <Text style={st.przyciskTekst}>Zamknij</Text>
            </Pressable>
    </ArkuszEkranu>
  );
}
