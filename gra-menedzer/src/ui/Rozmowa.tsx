import { useEffect, useRef, useState } from "react";
import { Modal, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { Rozmowa3D } from "./three/Rozmowa3D";
import { grafika3D } from "./three/Stadion3DWidok";
import { mow, plecZImienia, zamilknij } from "./three/glos";
import { OpcjaRozmowy, TematRozmowy, TON_ETYKIETA, tematyRozmowy, zastosujRozmowe } from "../engine/rozmowy";
import type { StanGry, Zawodnik } from "../engine/types";
import { tlumaczDla, jezykiTrenera, jezykZawodnika, NAZWA_JEZYKA, NAZWA_POZIOMU, PO_JEZYKU, polski, poziom, rozumienie, wypowiedz } from "../engine/jezyki";
import { Twarz, TwarzZawodnika } from "./Twarz";
import { K, st, web } from "./styl";
import { M } from "./motyw";

export function Rozmowa({ s, z, widoczny, onClose, odswiez }: { s: StanGry; z: Zawodnik | undefined; widoczny: boolean; onClose: () => void; odswiez: () => void }) {
  const [temat, setTemat] = useState<TematRozmowy | null>(null);
  const [reakcja, setReakcja] = useState<string | null>(null);
  const [wynik, setWynik] = useState<{ delta: number; uwaga?: string } | null>(null);

  const [mowi, setMowi] = useState<"trener" | "zawodnik" | null>(null);
  // timery odpowiedzi — czyszczone przy zamknięciu okna/odmontowaniu (zawodnik nie „mówi” po zamknięciu)
  const timery = useRef<ReturnType<typeof setTimeout>[]>([]);
  const czysc = () => { timery.current.forEach(clearTimeout); timery.current = []; };
  useEffect(() => czysc, []);
  useEffect(() => { if (!widoczny) { czysc(); setTemat(null); setReakcja(null); setWynik(null); zamilknij(); } }, [widoczny]);
  // zawodnik zaczyna rozmowę na głos
  useEffect(() => { if (temat && !reakcja) { setMowi("zawodnik"); const w = wypowiedz(s, z, temat.kwestia); mow(w.tekst, "zawodnik", { przerwij: true, kto: z ? z.imie + z.nazwisko : "zawodnik", plec: "M", jezyk: w.glos }); const t = setTimeout(() => setMowi(null), 3500); return () => clearTimeout(t); } }, [temat?.id]);

  if (!z) return null;
  const tematy = tematyRozmowy(s, z);

  const wybierzOpcje = (o: OpcjaRozmowy) => {
    const r = zastosujRozmowe(s, z, o);
    // cudzoziemiec bez polskiego: część słów trenera do niego nie dociera
    const roz = rozumienie(s, z, s.kluby[s.mojKlub].zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean));
    if (roz < 0.95 && r.delta) { const strata = Math.round(r.delta * (1 - roz)); z.morale = Math.max(0, Math.min(100, z.morale - strata)); r.delta -= strata; r.uwaga = `${r.uwaga ? r.uwaga + " · " : ""}${tlumaczDla(s, jezykZawodnika(z)) ? `tłumaczy ${tlumaczDla(s, jezykZawodnika(z))!.imie} ${tlumaczDla(s, jezykZawodnika(z))!.nazwisko}` : "zrozumiał tylko część"}`; }
    setMowi("trener"); mow(o.tekst, "trener", { przerwij: true, kto: s.trener, plec: plecZImienia(s.trener) });
    // odpowiedź zawodnika po wypowiedzi trenera — z emocją wynikającą z rozmowy
    czysc();
    timery.current.push(setTimeout(() => { setReakcja(r.reakcja); setWynik({ delta: r.delta, uwaga: r.uwaga }); setMowi("zawodnik"); { const w = wypowiedz(s, z, r.reakcja, { ton: r.delta >= 0 ? "plus" : "minus" }); mow(w.tekst, "zawodnik", { kto: z.imie + z.nazwisko, plec: "M", jezyk: w.glos }); } timery.current.push(setTimeout(() => setMowi(null), 3500)); }, Platform.OS === "web" && grafika3D() ? 1800 : 0));
    odswiez();
  };
  const emocja = wynik ? Math.max(-1, Math.min(1, wynik.delta / 6)) : temat ? ((z.morale ?? 60) - 60) / 60 : 0;

  const Dymek = ({ tekst, trenera }: { tekst: string; trenera?: boolean }) => (
    <View style={[st.wiersz, { gap: 8, marginTop: 8, flexDirection: trenera ? "row-reverse" : "row" }]}>
      {trenera ? <Twarz seed={s.trenerSeed ?? s.trener} rozmiar={32} zdjecie={s.trenerZdjecie} jersey="#2b2f45"  rola="trener" dna={s.trenerDna} /> : <TwarzZawodnika s={s} z={z} rozmiar={32} />}
      <View style={{ flex: 1, backgroundColor: trenera ? K.karta2 : "rgba(90,169,255,0.14)", borderRadius: 14, padding: 10, maxWidth: "85%", borderWidth: 1, borderColor: trenera ? "rgba(255,206,71,0.25)" : "rgba(90,169,255,0.35)", ...(trenera ? { borderTopRightRadius: 4 } : { borderTopLeftRadius: 4 }), ...web({ backgroundImage: trenera ? "linear-gradient(180deg, #23344c 0%, #17263a 100%)" : "linear-gradient(180deg, rgba(90,169,255,0.28) 0%, rgba(40,80,140,0.22) 100%)", boxShadow: "0 3px 0 rgba(0,0,0,0.4), 0 8px 16px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.12)" }) }}>
        {(() => { if (trenera) return <Text style={st.tekst}>{tekst}</Text>; const w = wypowiedz(s, z, tekst, { ton: tekst === reakcja && wynik ? (wynik.delta >= 0 ? "plus" : "minus") : undefined }); return (<>
          <Text style={st.tekst}>{w.tekst}</Text>
          {w.tlumaczenie && <Text style={[st.maly, { fontStyle: "italic", marginTop: 3 }]}>↳ {w.poziom === "podstawy" ? "chodzi mu o to" : w.tlumaczNazwa ? `tłumaczy ${w.tlumaczNazwa}` : NAZWA_JEZYKA[w.jezyk]}: „{w.tlumaczenie}”</Text>}
        </>); })()}
      </View>
    </View>
  );

  return (
    <Modal visible={widoczny} transparent animationType="slide" onRequestClose={onClose}>
      <View style={st.zaslona}>
        <View style={[st.arkusz, { maxHeight: "88%" }]}>
          <ScrollView contentContainerStyle={{ padding: 18 }}>
            {Platform.OS === "web" && grafika3D() && <View style={{ marginBottom: 12 }}><Rozmowa3D trenerDna={s.trenerDna} klub={s.kluby[s.mojKlub]} z={z} emocja={emocja} mowi={mowi} trofea={0} /></View>}
            <View style={[st.wiersz, { gap: 12 }]}>
              <TwarzZawodnika s={s} z={z} rozmiar={44} />
              <View style={{ flex: 1 }}>
                <Text style={st.tytul}>Rozmowa: {z.imie} {z.nazwisko}</Text>
                <Text style={st.maly}>morale {Math.round(z.morale)}% · zaufanie do trenera {Math.round(z.relacja ?? 60)}%{z.prosiOTransfer ? " · chce odejść" : ""}{z.obietnica ? ` · 🤞 obietnica: ${z.obietnica.typ === "minuty" ? "minuty" : "kontrakt"}` : ""}</Text>
                {polski(z) < 100 && <Text style={[st.maly, { color: K.niebieski }]}>🗣 {NAZWA_JEZYKA[jezykZawodnika(z)]} · polski {Math.round(polski(z))}% ({NAZWA_POZIOMU[poziom(polski(z))]}){polski(z) < 55 ? ((jezykiTrenera(s)[jezykZawodnika(z)] ?? 0) >= 30 ? ` · rozmawiasz z nim ${PO_JEZYKU[jezykZawodnika(z)]} (${Math.round(jezykiTrenera(s)[jezykZawodnika(z)] ?? 0)}%)` : tlumaczDla(s, jezykZawodnika(z)) ? ` · tłumaczy ${tlumaczDla(s, jezykZawodnika(z))!.imie} ${tlumaczDla(s, jezykZawodnika(z))!.nazwisko}` : (jezykiTrenera(s).en ?? 0) >= 40 ? " · rozmawiacie po angielsku" : " · bez tłumacza — dogadujecie się z trudem") : ""}</Text>}
              </View>
              <Pressable onPress={onClose} hitSlop={8} accessibilityLabel="Zamknij rozmowę" style={{ width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", alignSelf: "flex-start", backgroundColor: K.karta2, borderWidth: 1, borderColor: K.liniaMocna }}>
                <Text style={{ color: K.tekst, fontSize: 18, fontWeight: "900" }}>✕</Text>
              </Pressable>
            </View>

            {!temat ? (
              <View style={{ marginTop: 14 }}>
                <Text style={st.naglowek}>O czym porozmawiacie?</Text>
                {tematy.map((t) => (
                  <Pressable key={t.id} style={[st.przyciskMaly, { marginTop: 8, alignItems: "flex-start" }]} onPress={() => { setTemat(t); setReakcja(null); }}>
                    <Text style={st.przyciskMalyTekst}>{t.ikona} {t.etykieta}</Text>
                  </Pressable>
                ))}
                {tematy.length === 0 && <>
                  <Text style={st.maly}>Brak tematów do omówienia w tej chwili.</Text>
                  <Pressable style={[st.przyciskMaly, { marginTop: 12, minHeight: 44, alignItems: "center", justifyContent: "center" }]} onPress={onClose}><Text style={st.przyciskMalyTekst}>Zamknij</Text></Pressable>
                </>}
              </View>
            ) : (
              <View style={{ marginTop: 10 }}>
                <Dymek tekst={temat.kwestia} />
                {reakcja ? (
                  <>
                    <Dymek tekst={reakcja} />
                    {wynik ? (
                      <Text style={[st.maly, { marginTop: 8, color: wynik.delta > 0 ? K.zielony : wynik.delta < 0 ? K.czerwony : K.szary, fontWeight: "800" }]}>
                        Morale {wynik.delta > 0 ? "+" : ""}{wynik.delta} → {Math.round(z.morale)}%{wynik.uwaga ? ` · ${wynik.uwaga}` : ""}
                      </Text>
                    ) : null}
                    <View style={[st.wiersz, { gap: 10, marginTop: 14 }]}>
                      <Pressable style={[st.przyciskMaly, { flex: 1, alignItems: "center", justifyContent: "center", minHeight: 48, marginBottom: 0, borderColor: K.niebieski }]} onPress={() => { setTemat(null); setReakcja(null); setWynik(null); }}>
                        <Text style={[st.przyciskMalyTekst, { color: K.niebieski }]}>← Inny temat</Text>
                      </Pressable>
                      <Pressable style={[st.przycisk, { flex: 1, marginHorizontal: 0, marginTop: 0, marginBottom: 0, minHeight: 48, paddingVertical: 0, justifyContent: "center" }]} onPress={onClose}>
                        <Text style={st.przyciskTekst}>Zakończ</Text>
                      </Pressable>
                    </View>
                  </>
                ) : (
                  <View style={{ marginTop: 10 }}>
                    <Text style={[st.maly, { marginBottom: 2 }]}>Twoja odpowiedź:</Text>
                    {temat.opcje.map((o, i) => (
                      <Pressable key={i} style={[st.karta, { marginHorizontal: 0, marginTop: 8 }]} onPress={() => wybierzOpcje(o)}>
                        <Text style={[st.tekst, { fontSize: 15 }]}>{o.tekst}</Text>
                        <Text style={[st.maly, { marginTop: 4, color: M.akcent }]}>{TON_ETYKIETA[o.ton]}{o.obietnica ? " · zobowiązanie do rozliczenia" : ""}{o.podwyzka ? ` · koszt: +${Math.round(o.podwyzka * 100)}% pensji` : ""}</Text>
                      </Pressable>
                    ))}
                  </View>
                )}
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
