// Poziom trudności (#1159) — wybór przy nowej karierze (NowaGra), panel w Więcej (obniżanie tylko w dół, historia zmian)
// i chipy w grze wieloosobowej. Styl etapu 5: KartaWyboru, ikony wektorowe (Ikona), tokeny ds/, cele dotyku ≥ 44 px.
import { memo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { KartaWyboru, Przelacznik, TytulSekcji, KOL, ODST, PROM, TYP, WEB, CIEN, GRAD } from "../ds";
import { Ikona } from "../Ikona";
import { useUklad } from "../ds/responsywnosc";
import { OPISY, opisPoziomu, PARAMETRY, POZIOMY, nazwaPoziomu, poziomTrudnosci, rangaPoziomu, tabelaRoznic, type PoziomTrudnosci } from "../../engine/trudnosc/poziomy";
import { nizszePoziomy, obnizPoziom, stanTrudnosci, jedenZapisAktywny } from "../../engine/trudnosc/stan";
import type { StanGry } from "../../engine/types";
import { potwierdz } from "../okna";

const web = (o: object) => (WEB ? o : {});
const SKROT: Record<PoziomTrudnosci, string> = { latwy: "Ł", sredni: "Ś", trudny: "T", bardzoTrudny: "BT", legendarny: "L" };

export const Gwiazdki = memo(function Gwiazdki({ ile, kolor, rozmiar = 12 }: { ile: number; kolor: string; rozmiar?: number }) {
  return (
    <View style={{ flexDirection: "row", gap: 1 }} accessibilityLabel={`${ile} na 5`}>
      {[1, 2, 3, 4, 5].map((n) => <Ikona key={n} nazwa="gwiazda" rozmiar={rozmiar} kolor={n <= ile ? kolor : "rgba(255,255,255,0.22)"} wypelnienie={n <= ile ? 0.9 : 0} />)}
    </View>
  );
});

/** Plakietka poziomu (nagłówki, profil, historia). */
export function PlakietkaPoziomu({ poziom }: { poziom: PoziomTrudnosci }) {
  const o = OPISY[poziom];
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", paddingHorizontal: 10, minHeight: 28, borderRadius: PROM.pelny, borderWidth: 1, borderColor: o.kolor, backgroundColor: "rgba(0,0,0,0.25)" }}>
      <Ikona nazwa={o.ikona} rozmiar={14} kolor={o.kolor} />
      <Text style={[TYP.mikro, { color: o.kolor, fontSize: 12 }]}>{o.nazwa}</Text>
    </View>
  );
}

/** Tabela różnic między poziomami (wyróżniona kolumna wybranego). */
export function TabelaRoznic({ wybrany }: { wybrany?: PoziomTrudnosci }) {
  const wiersze = tabelaRoznic();
  const kol = (p: PoziomTrudnosci) => (p === wybrany ? { backgroundColor: "rgba(255,255,255,0.07)" } : null);
  return (
    <View style={{ marginHorizontal: ODST.m, marginTop: ODST.s, borderRadius: PROM.l, borderWidth: 1, borderColor: KOL.linia, overflow: "hidden", backgroundColor: KOL.pow1, ...CIEN[1], ...web({ backgroundImage: GRAD.karta }) }}>
      <View style={{ flexDirection: "row", borderBottomWidth: 1, borderBottomColor: KOL.liniaMocna }}>
        <View style={{ flex: 1.6, padding: 6 }}><Text style={[TYP.etykieta, { fontSize: 9.5, color: KOL.tekst3 }]}>Różnice</Text></View>
        {POZIOMY.map((p) => (
          <View key={p} style={[{ flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 6 }, kol(p)]}>
            <Ikona nazwa={OPISY[p].ikona} rozmiar={14} kolor={OPISY[p].kolor} />
            <Text style={[TYP.mikro, { fontSize: 10, color: OPISY[p].kolor }]}>{SKROT[p]}</Text>
          </View>
        ))}
      </View>
      {wiersze.map((w, i) => (
        <View key={w.etykieta} style={{ flexDirection: "row", borderTopWidth: i ? 1 : 0, borderTopColor: "rgba(255,255,255,0.05)" }}>
          <View style={{ flex: 1.6, paddingHorizontal: 6, paddingVertical: 5, justifyContent: "center" }}><Text numberOfLines={2} style={[TYP.maly, { fontSize: 11, lineHeight: 13, color: KOL.tekst2 }]}>{w.etykieta}</Text></View>
          {w.wartosci.map((v, j) => (
            <View key={j} style={[{ flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 5, paddingHorizontal: 1 }, kol(POZIOMY[j])]}>
              <Text numberOfLines={2} style={[TYP.mikro, { fontSize: 9.5, lineHeight: 11, textAlign: "center", color: POZIOMY[j] === wybrany ? "#fff" : KOL.tekst3 }]}>{v}</Text>
            </View>
          ))}
        </View>
      ))}
      <Text style={[TYP.maly, { fontSize: 11, color: KOL.tekst3, padding: ODST.s }]}>Na każdym poziomie mecz rozgrywa ten sam uczciwy silnik — trudność nie dodaje ani nie odejmuje siły drużynom. Przepisy PZPN, ZPN i UEFA są takie same.</Text>
    </View>
  );
}

/** Wybór poziomu przy nowej karierze — TEN SAM komponent w karierze menedżera (NowaGra) i zawodnika (KreatorZawodnika, krok „Start”).
 *  `kariera="zawodnik"`: bez trybu „jeden zapis” (zapisy kariery zawodnika go nie obsługują); poziom w trakcie kariery można tylko obniżyć — jak u menedżera (2.1.11). */
export function WyborTrudnosci({ wybrany, onWybierz, jedenZapis = false, onJedenZapis, kariera = "menedzer" }: { wybrany: PoziomTrudnosci; onWybierz: (p: PoziomTrudnosci) => void; jedenZapis?: boolean; onJedenZapis?: (v: boolean) => void; kariera?: "menedzer" | "zawodnik" }) {
  const [tabela, setTabela] = useState(false);
  const u = useUklad();
  const o = opisPoziomu(wybrany, kariera); // 2.1.12: opis dla kariery (zawodnik — bez „zarządu z klasy B”)
  return (
    <View>
      <TytulSekcji tytul="Poziom trudności" licznik={POZIOMY.length} styl={{ marginTop: ODST.xl }} />
      {POZIOMY.map((p, i) => (
        <KartaWyboru key={p} ikona={OPISY[p].ikona} tytul={OPISY[p].nazwa} podtytul={opisPoziomu(p, kariera).krotko} zaznaczona={p === wybrany} indeks={i} onPress={() => onWybierz(p)}
          etykieta={`Poziom ${OPISY[p].nazwa}: ${opisPoziomu(p, kariera).krotko}`} akcja={p === wybrany ? "Wybrany" : undefined}
          dodatekPodTekstem dodatek={<View style={u.typ === "telefon" ? { flexDirection: "row", alignItems: "center", gap: 8 } : { alignItems: "flex-end", gap: 2 }}><Gwiazdki ile={OPISY[p].gwiazdki} kolor={OPISY[p].kolor} /><Text style={[TYP.mikro, { fontSize: 10, color: KOL.tekst3 }]}>{OPISY[p].dla}</Text></View>} />
      ))}
      <View style={{ marginHorizontal: ODST.m, marginTop: ODST.s, padding: ODST.m, borderRadius: PROM.l, borderWidth: 1, borderColor: o.kolor, backgroundColor: KOL.pow1, ...web({ backgroundImage: GRAD.karta }) }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Ikona nazwa={o.ikona} rozmiar={20} kolor={o.kolor} />
          <Text style={[TYP.h3, { color: KOL.tekst, flex: 1 }]}>{o.nazwa}</Text>
          <Gwiazdki ile={o.gwiazdki} kolor={o.kolor} rozmiar={14} />
        </View>
        <Text style={[TYP.maly, { color: KOL.tekst2, marginTop: 6 }]}>{o.opis}</Text>
        {PARAMETRY[wybrany].jedenZapisMozliwy && onJedenZapis ? (
          <View style={{ flexDirection: "row", alignItems: "center", marginTop: ODST.s, gap: 8 }}>
            <Ikona nazwa="dyskietka" rozmiar={18} kolor={o.kolor} />
            <View style={{ flex: 1 }}>
              <Text style={[TYP.trescMocna, { color: KOL.tekst, fontSize: 14 }]}>Tryb „jeden zapis”</Text>
              <Text style={[TYP.maly, { color: KOL.tekst3, fontSize: 12 }]}>Bez wczytywania wcześniejszych zapisów — każda decyzja zostaje na zawsze.</Text>
            </View>
            <Przelacznik wl={jedenZapis} onPress={() => onJedenZapis(!jedenZapis)} etykieta="Tryb jeden zapis" />
          </View>
        ) : null}
        <Text style={[TYP.maly, { color: KOL.tekst3, fontSize: 11.5, marginTop: ODST.s }]}>Poziom można później tylko obniżyć (Więcej → Poziom trudności), z adnotacją w historii kariery — tak samo w karierze menedżera i zawodnika.</Text>
      </View>
      <Pressable onPress={() => setTabela(!tabela)} accessibilityRole="button" accessibilityState={{ expanded: tabela }}
        style={{ minHeight: 44, justifyContent: "center", marginHorizontal: ODST.l, flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start" }}>
        <Ikona nazwa="slupki" rozmiar={16} kolor={KOL.info} />
        <Text style={[TYP.trescMocna, { color: KOL.info, fontSize: 13.5 }]}>{tabela ? "Ukryj tabelę różnic" : "Pokaż tabelę różnic"}</Text>
      </Pressable>
      {tabela ? <TabelaRoznic wybrany={wybrany} /> : null}
    </View>
  );
}

/** Panel w Więcej: obecny poziom, obniżenie (tylko w dół), historia zmian. */
export function PanelTrudnosci({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const [tabela, setTabela] = useState(false);
  const p = poziomTrudnosci(s), o = opisPoziomu(p, s.karieraZawodnika ? "zawodnik" : "menedzer");
  const st = stanTrudnosci(s);
  const nizsze = nizszePoziomy(s);
  const obniz = (na: PoziomTrudnosci) => potwierdz(`Obniżyć poziom z „${o.nazwa}” na „${OPISY[na].nazwa}”? Powrót na trudniejszy poziom nie będzie możliwy, a zmiana trafi do historii kariery${jedenZapisAktywny(s) ? " (tryb „jeden zapis” zostanie wyłączony)" : ""}.`, () => { obnizPoziom(s, na); odswiez(); }, "Obniż");
  const sezony = POZIOMY.filter((x) => (st.sezony[x] ?? 0) > 0).map((x) => `${OPISY[x].nazwa}: ${st.sezony[x]}`).join(" · ");
  return (
    <View>
      <TytulSekcji tytul="Poziom trudności" />
      <View style={{ marginHorizontal: ODST.m, marginTop: ODST.s, padding: ODST.m, borderRadius: PROM.l, borderWidth: 1.5, borderColor: o.kolor, backgroundColor: KOL.pow1, ...CIEN[1], ...web({ backgroundImage: GRAD.kartaWyrozniona }) }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <Ikona nazwa={o.ikona} rozmiar={26} kolor={o.kolor} />
          <View style={{ flex: 1 }}>
            <Text style={[TYP.h3, { color: KOL.tekst }]}>{o.nazwa}</Text>
            <Text style={[TYP.maly, { color: KOL.tekst3, fontSize: 12 }]}>{o.krotko}</Text>
          </View>
          <Gwiazdki ile={o.gwiazdki} kolor={o.kolor} rozmiar={14} />
        </View>
        <Text style={[TYP.maly, { color: KOL.tekst2, marginTop: 6, fontSize: 12.5 }]}>Start kariery: {nazwaPoziomu(st.start)}{rangaPoziomu(st.najnizszy) < rangaPoziomu(st.start) ? ` · najłatwiej: ${nazwaPoziomu(st.najnizszy)}` : ""}{jedenZapisAktywny(s) ? " · tryb „jeden zapis”" : ""}{sezony ? ` · sezony — ${sezony}` : ""}</Text>
        {nizsze.length ? (
          <>
            <Text style={[TYP.etykieta, { color: KOL.tekst3, fontSize: 10, marginTop: ODST.m }]}>Obniż poziom</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 }}>
              {nizsze.map((n) => (
                <Pressable key={n} onPress={() => obniz(n)} accessibilityRole="button" accessibilityLabel={`Obniż na ${OPISY[n].nazwa}`}
                  style={({ pressed }) => [{ flexDirection: "row", alignItems: "center", gap: 6, minHeight: 44, paddingHorizontal: 12, borderRadius: PROM.pelny, borderWidth: 1, borderColor: OPISY[n].kolor, backgroundColor: KOL.pow2, transform: [{ scale: pressed ? 0.96 : 1 }] }]}>
                  <Ikona nazwa={OPISY[n].ikona} rozmiar={15} kolor={OPISY[n].kolor} />
                  <Text style={{ color: KOL.tekst, fontSize: 13, fontWeight: "800" }}>{OPISY[n].nazwa}</Text>
                </Pressable>
              ))}
            </View>
          </>
        ) : <Text style={[TYP.maly, { color: KOL.tekst3, fontSize: 12, marginTop: ODST.s }]}>To najłatwiejszy poziom.</Text>}
        <Text style={[TYP.maly, { color: KOL.tekst3, fontSize: 11.5, marginTop: ODST.s }]}>Podwyższyć poziomu w trakcie kariery nie można — osiągnięcia za trudne poziomy liczą się tylko bez obniżania.</Text>
        {st.zmiany.length ? (
          <View style={{ marginTop: ODST.s }}>
            <Text style={[TYP.etykieta, { color: KOL.tekst3, fontSize: 10 }]}>Historia zmian</Text>
            {st.zmiany.map((z, i) => (
              <Text key={i} style={[TYP.maly, { color: KOL.tekst2, fontSize: 12 }]}>Sezon {z.sezon}/{String((z.sezon + 1) % 100).padStart(2, "0")}, {z.kolejka}. kolejka{z.klub ? ` (${z.klub})` : ""}: {nazwaPoziomu(z.z)} → {nazwaPoziomu(z.na)}</Text>
            ))}
          </View>
        ) : null}
      </View>
      <Pressable onPress={() => setTabela(!tabela)} accessibilityRole="button" style={{ minHeight: 44, justifyContent: "center", marginHorizontal: ODST.l, alignSelf: "flex-start" }}>
        <Text style={[TYP.trescMocna, { color: KOL.info, fontSize: 13.5 }]}>{tabela ? "Ukryj tabelę różnic" : "Pokaż tabelę różnic"}</Text>
      </Pressable>
      {tabela ? <TabelaRoznic wybrany={p} /> : null}
    </View>
  );
}

/** Chipy poziomu (gra wieloosobowa — nowy menedżer wybiera swój poziom). */
export function ChipyTrudnosci({ wybrany, onWybierz }: { wybrany: PoziomTrudnosci; onWybierz: (p: PoziomTrudnosci) => void }) {
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
      {POZIOMY.map((p) => (
        <Pressable key={p} onPress={() => onWybierz(p)} accessibilityRole="radio" accessibilityState={{ selected: p === wybrany }} accessibilityLabel={OPISY[p].nazwa}
          style={{ flexDirection: "row", alignItems: "center", gap: 5, minHeight: 44, paddingHorizontal: 11, borderRadius: PROM.pelny, borderWidth: 1, borderColor: p === wybrany ? OPISY[p].kolor : KOL.linia, backgroundColor: p === wybrany ? "rgba(255,255,255,0.08)" : KOL.pow2 }}>
          <Ikona nazwa={OPISY[p].ikona} rozmiar={14} kolor={OPISY[p].kolor} />
          <Text style={{ color: KOL.tekst, fontSize: 12.5, fontWeight: "800" }}>{OPISY[p].nazwa}</Text>
        </Pressable>
      ))}
    </View>
  );
}
