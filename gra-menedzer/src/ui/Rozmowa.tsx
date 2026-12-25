// Rozmowa — okno dialogowe generatora rozmów (engine/generatorRozmow): zawodnicy, sztab, prezes, agenci.
// Każda kwestia ma emocję (mimika 3D, intonacja głosu, etykieta), mowę ciała (didaskalia), pauzy, przerwania;
// rozmowa ma scenę (miejsce, kto zaczyna), wątki poboczne, eskalację i dopytania, a na końcu bilans skutków.
import { ROLA_GLOSU_ROZMOWCY } from "./glosy/rolaRozmowcy"; // pkt 46: barwa głosu z roli rozmówcy
import { wiekTreneraGracza, dnaTreneraGracza } from "./wiekOsoby";
import { useEffect, useRef, useState } from "react";
import { oznaczEkran } from "./stabilnosc/czarnaSkrzynka";
import { Modal, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { Rozmowa3D } from "./three/Rozmowa3D";
import { grafika3D } from "./three/Stadion3DWidok";
import { mow, plecZImienia, zamilknij } from "./three/glos";
import { TON_ETYKIETA, type Ton } from "../engine/rozmowy";
import type { StanGry, Zawodnik } from "../engine/types";
import { jezykiTrenera, jezykZawodnika, NAZWA_JEZYKA, NAZWA_POZIOMU, PO_JEZYKU, polski, poziom, tlumaczDla } from "../engine/jezyki";
import { infoEmocji, kartaRozmowcy, odpowiedzWRozmowie, przerwijRozmowe, rozmowcaAgent, rozmowcaZawodnik, rozpocznijRozmowe, tematyDostepne, type Kwestia, type Rozmowca, type Sesja } from "../engine/generatorRozmow";
import { Twarz, TwarzSztabu, TwarzZawodnika } from "./Twarz";
import { PORTRET_ROZMOWCY } from "./ubiorOsob"; // 2.1.13: portret rozmówcy w stroju swojej roli
import { K, st, web } from "./styl";
import { M, akcentA } from "./motyw";
import { TekstZIkona } from "./Ikona";
import { DOTYK, TYP } from "./ds/tokeny";
import { PrzyciskZamknij } from "./ds/zamknij";

/** 2.1.13: portret rozmówcy — twarz i ubiór roli z jednego mapowania (ui/ubiorOsob: PORTRET_ROZMOWCY): agent w garniturze, sztab
 *  i prezes w odzieży klubu (TwarzSztabu — ta sama co w gabinecie i na ławce), skaut, dziennikarz, kibic, sędzia — w stroju swojej roli. */
function PortretRozmowcy({ s, r, rozmiar, nastroj }: { s: StanGry; r: Rozmowca; rozmiar: number; nastroj?: number }) {
  const p = PORTRET_ROZMOWCY[r.rola] ?? PORTRET_ROZMOWCY.asystent;
  // Z7 (2.1.26): wiek, kraj i płeć rozmówcy jak na kartach sztabu (dotąd brak: płeć z technicznego klucza „p:…”, wiek domyślny z DNA)
  if (p.ubior === "sztabKlubu" || p.ubior === "prezesKlubu") return <TwarzSztabu s={s} klubId={s.mojKlub} osobaId={r.klucz} seed={r.klucz} rozmiar={rozmiar} dna={r.dna} rola={p.ubior === "prezesKlubu" ? "prezes" : "sztab"} nastroj={nastroj} wiek={r.wiek} kraj={r.kraj} plec={r.plec} />;
  return <Twarz seed={r.klucz} rozmiar={rozmiar} dna={r.dna} rola={p.twarz} ubior={p.ubior === "druzyna" ? undefined : p.ubior} nastroj={nastroj} wiek={r.wiek} kraj={r.kraj} plec={r.plec} />;
}
const NAZWA_ROLI: Record<string, string> = { zawodnik: "zawodnik", asystent: "asystent trenera", bramkarzy: "trener bramkarzy", fizjo: "fizjoterapeuta", kondycja: "trener przygotowania", skaut: "skaut", analityk: "analityk", lekarz: "lekarz klubowy", kierownik: "kierownik drużyny", prezes: "prezes", agent: "agent", dziennikarz: "dziennikarz" };

export function Rozmowa({ s, z, rozmowca, cel, widoczny, onClose, odswiez }: { s: StanGry; z?: Zawodnik; rozmowca?: Rozmowca; cel?: Record<string, string>; widoczny: boolean; onClose: () => void; odswiez: () => void }) {
  const [ses, setSes] = useState<Sesja | null>(null);
  useEffect(() => (widoczny ? oznaczEkran("rozmowa") : undefined), [widoczny]); // czarna skrzynka + pasek nowej wersji czeka
  const [widoczne, setWidoczne] = useState<Kwestia[]>([]);
  const [czeka, setCzeka] = useState(false);
  const [mowi, setMowi] = useState<"trener" | "zawodnik" | null>(null);
  const [blad, setBlad] = useState<string | null>(null);
  const [agent, setAgent] = useState<Rozmowca | null>(null);
  const timery = useRef<ReturnType<typeof setTimeout>[]>([]);
  const czysc = () => { timery.current.forEach(clearTimeout); timery.current = []; };
  useEffect(() => czysc, []);
  useEffect(() => { if (!widoczny) { czysc(); setSes(null); setWidoczne([]); setCzeka(false); setBlad(null); setAgent(null); zamilknij(); } }, [widoczny]);

  const r: Rozmowca | undefined = agent ?? rozmowca ?? (z ? rozmowcaZawodnik(s, z) : undefined);
  if (!r) return null;
  const zz = r.z;
  const celR = agent && z ? { zaw: z.id } : cel;
  const trzyD = Platform.OS === "web" && grafika3D() && !!zz;
  const plecTrenera = plecZImienia(s.trener);

  /** Pokazuj kwestie po kolei — z pauzami i głosem (intonacja wg emocji). */
  const odtworz = (lista: Kwestia[]) => {
    czysc(); setCzeka(true);
    let t = 0;
    lista.forEach((k, i) => {
      t += i === 0 ? 0 : Math.min(2600, (k.pauza ?? 400) + (lista[i - 1].kto === "narrator" ? 300 : Math.min(1800, lista[i - 1].tekst.length * 28)) * (trzyD ? 1 : 0.35));
      timery.current.push(setTimeout(() => {
        setWidoczne((w) => [...w, k]);
        if (k.kto === "narrator") return;
        const e = infoEmocji(k.emocja);
        setMowi(k.kto === "trener" ? "trener" : "zawodnik");
        if (k.kto === "trener") mow(k.tekst, "trener", { przerwij: true, kto: s.trener, plec: plecTrenera, dna: dnaTreneraGracza(s), wiek: wiekTreneraGracza(s), intonacja: { ton: e.ton, tempo: e.tempo } }); // P6: głos spójny z wyglądem
        else mow(k.tekst, ROLA_GLOSU_ROZMOWCY[r.rola] ?? "zawodnik", { przerwij: !!k.przerywa || i === 0, kto: `${r.imie} ${r.nazwisko}`, dna: r.dna, wiek: r.wiek, plec: r.plec, jezyk: k.glos, /* sesja 7: głos z DNA osoby — ten sam co w wywiadzie i szatni 3D */ intonacja: { ton: e.ton, tempo: e.tempo } });
      }, t));
    });
    timery.current.push(setTimeout(() => { setCzeka(false); setMowi(null); }, t + 900));
  };

  const start = (temat?: string, inicjatywa?: "npc" | "trener") => {
    try {
      const n = rozpocznijRozmowe(s, r, { temat, inicjatywa, cel: celR });
      setSes(n); setWidoczne([]); setBlad(null); odtworz(n.wezel.kwestie); odswiez();
    } catch (e) { setBlad("Nie ma teraz o czym rozmawiać."); }
  };
  const wybierz = (id: string) => {
    if (!ses || czeka) return;
    const nowe = odpowiedzWRozmowie(s, ses, id);
    setSes({ ...ses }); odtworz(nowe); odswiez();
  };
  const zakoncz = () => { if (ses && !ses.zakonczona) { const n = przerwijRozmowe(ses); setSes({ ...ses }); odtworz(n); odswiez(); } else onClose(); };

  const tematy = ses ? [] : tematyDostepne(s, r, celR);
  let karta: ReturnType<typeof kartaRozmowcy> | null = null;
  if (!ses && r.rola !== "agent") { try { karta = kartaRozmowcy(s, r); } catch { karta = null; } }
  const GRUPY: [string, string][] = [["sport", r.rola === "zawodnik" ? "⚽ Sprawy sportowe" : "📋 Sprawy klubu"], ["szatnia", "👥 Szatnia"], ["praca", "💼 Jego sprawy"], ["prywatne", "🏠 Prywatnie i pasje"]];
  const ost = [...widoczne].reverse().find((k) => k.kto === "npc");
  const infoOst = infoEmocji(ost?.emocja);
  const emocja = ost ? infoOst.walencja : ((zz?.morale ?? 60) - 60) / 60;

  const Dymek = ({ k }: { k: Kwestia }) => {
    if (k.kto === "narrator") return <Text style={[st.maly, { fontStyle: "italic", marginTop: 8, textAlign: "center", color: K.szary }]}>{k.tekst}</Text>;
    const trenera = k.kto === "trener";
    const e = infoEmocji(k.emocja);
    return (
      <View style={[st.wiersz, { gap: 8, marginTop: 8, flexDirection: trenera ? "row-reverse" : "row" }]}>
        {trenera ? <TwarzSztabu s={s} klubId={s.mojKlub} osobaId="trener-moj" seed={s.trenerSeed ?? s.trener} wiek={wiekTreneraGracza(s)} rozmiar={32} zdjecie={s.karieraZawodnika ? undefined : s.trenerZdjecie} realna={!!s.karieraZawodnika && !!s.kluby[s.mojKlub]?.trenerReal} rola="trener" dna={dnaTreneraGracza(s)} /* Z7: kariera zawodnika — trener AI klubu */ />
          : zz ? <TwarzZawodnika s={s} z={zz} rozmiar={32} /> : <PortretRozmowcy s={s} r={r} rozmiar={32} nastroj={e.walencja} />}
        <View style={{ flex: 1, backgroundColor: trenera ? K.karta2 : "rgba(90,169,255,0.14)", borderRadius: 14, padding: 10, maxWidth: "85%", borderWidth: 1, borderColor: trenera ? akcentA(0.25) : "rgba(90,169,255,0.35)", ...(trenera ? { borderTopRightRadius: 4 } : { borderTopLeftRadius: 4 }), ...web({ backgroundImage: trenera ? "linear-gradient(180deg, #23344c 0%, #17263a 100%)" : "linear-gradient(180deg, rgba(90,169,255,0.28) 0%, rgba(40,80,140,0.22) 100%)", boxShadow: "0 3px 0 rgba(0,0,0,0.4), 0 8px 16px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.12)" }) }}>
          {k.gest ? <Text style={[st.maly, { fontStyle: "italic", marginBottom: 3 }]}>({k.gest})</Text> : null}
          <Text style={st.tekst}>{k.tekst}</Text>
          {k.tlumaczenie ? <Text style={[st.maly, { fontStyle: "italic", marginTop: 3 }]}>↳ {k.tlumacz ? `tłumaczy ${k.tlumacz}` : "chodzi mu o to"}: „{k.tlumaczenie}”</Text> : null}
          {!trenera && k.emocja !== "neutralna" ? <Text style={[st.maly, { marginTop: 3, opacity: 0.75 }]}>{e.ikona} {e.etykieta}</Text> : null}
        </View>
      </View>
    );
  };

  const b = ses?.bilans;
  return (
    <Modal visible={widoczny} transparent animationType="slide" onRequestClose={onClose}>
      <View style={st.zaslona}>
        <View style={[st.arkusz, { maxHeight: "90%" }]}>
          <ScrollView contentContainerStyle={{ padding: 18 }}>
            {trzyD && zz && <View style={{ marginBottom: 12 }}><Rozmowa3D trenerDna={dnaTreneraGracza(s)} klub={(zz.klubId ? s.kluby[zz.klubId] : undefined) ?? s.kluby[s.mojKlub]} z={zz} emocja={emocja} mowi={mowi} trofea={0} mina={ost ? infoOst.mina : undefined} /></View>}
            <View style={[st.wiersz, { gap: 12 }]}>
              {zz ? <TwarzZawodnika s={s} z={zz} rozmiar={44} /> : <PortretRozmowcy s={s} r={r} rozmiar={44} nastroj={emocja} />}
              <View style={{ flex: 1 }}>
                {/* nagłówek jak NaglowekArkusza (ds): nadtytuł wersalikami w akcencie, nazwisko TYP.h2 */}
                <Text numberOfLines={1} style={[TYP.etykieta, { color: M.akcent, letterSpacing: 2 }]}>Rozmowa</Text>
                <Text numberOfLines={2} style={[TYP.h2, { color: "#fff" }]}>{r.imie} {r.nazwisko}</Text>
                {zz ? <Text style={st.maly}>morale {Math.round(zz.morale)}% · zaufanie do trenera {Math.round(zz.relacja ?? 60)}%{zz.prosiOTransfer ? " · chce odejść" : ""}{zz.obietnica ? ` · 🤞 obietnica: ${zz.obietnica.typ === "minuty" ? "minuty" : "kontrakt"}` : ""}</Text>
                  : <Text style={st.maly}>{NAZWA_ROLI[r.rola] ?? r.rola}{r.rola === "agent" && r.opis ? ` · ${r.opis}` : ""}</Text>}
                {zz && polski(zz) < 100 && <Text style={[st.maly, { color: K.niebieski }]}>🗣 {NAZWA_JEZYKA[jezykZawodnika(zz)]} · polski {Math.round(polski(zz))}% ({NAZWA_POZIOMU[poziom(polski(zz))]}){polski(zz) < 55 ? ((jezykiTrenera(s)[jezykZawodnika(zz)] ?? 0) >= 30 ? ` · rozmawiasz z nim ${PO_JEZYKU[jezykZawodnika(zz)]}` : tlumaczDla(s, jezykZawodnika(zz)) ? ` · tłumaczy ${tlumaczDla(s, jezykZawodnika(zz))!.imie} ${tlumaczDla(s, jezykZawodnika(zz))!.nazwisko}` : " · bez tłumacza — dogadujecie się z trudem") : ""}</Text>}
              </View>
              <View style={{ alignSelf: "flex-start" }}><PrzyciskZamknij onPress={onClose} etykieta="Zamknij rozmowę" /></View>
            </View>

            {!ses ? (
              <View style={{ marginTop: 14 }}>
                {karta && (
                  <View style={{ marginBottom: 10, padding: 10, borderRadius: 12, backgroundColor: K.karta2, borderWidth: 1, borderColor: K.liniaMocna }}>
                    <Text style={[st.maly, { fontWeight: "800" }]}>🧬 Charakter: {[...karta.cechy, karta.sposob].join(" · ")}</Text>
                    {karta.powiedzonko ? <Text style={[st.maly, { fontStyle: "italic", marginTop: 2 }]}>💬 „{karta.powiedzonko}”</Text> : null}
                    {karta.pasje.length ? <Text style={[st.maly, { marginTop: 2 }]}>Pasje: {karta.pasje.join(" · ")}</Text> : null}
                    {karta.marzenie ? <Text style={[st.maly, { marginTop: 2 }]}>🌟 Marzenie: {karta.marzenie}</Text> : null}
                    {karta.przyjaciel || karta.konflikt ? <Text style={[st.maly, { marginTop: 2 }]}>{karta.przyjaciel ? `🤝 trzyma z: ${karta.przyjaciel}` : ""}{karta.przyjaciel && karta.konflikt ? " · " : ""}{karta.konflikt ? `⚡ iskrzy z: ${karta.konflikt}` : ""}</Text> : null}
                    {karta.rozmow ? <Text style={[st.maly, { marginTop: 2, color: K.szary }]}>📒 Rozmawialiście już {karta.rozmow} {karta.rozmow === 1 ? "raz" : "razy"} — pamięta, co mówiłeś.</Text> : null}
                    {karta.ukryte.map((u, i) => <Text key={i} style={[st.maly, { marginTop: 2, color: K.szary }]}>{u}</Text>)}
                  </View>
                )}
                <Text style={st.naglowek}>O czym porozmawiacie?</Text>
                {GRUPY.map(([g, et]) => {
                  const lista = tematy.filter((t) => t.grupa === g);
                  if (!lista.length) return null;
                  return (
                    <View key={g} style={{ marginTop: 8 }}>
                      <TekstZIkona tekst={et} styl={[st.maly, { fontWeight: "800", color: K.szary }]} kolorIkony={M.akcent} />
                      {lista.map((t) => (
                        <Pressable key={t.id} accessibilityRole="button" style={[st.przyciskMaly, { marginTop: 6, alignItems: "flex-start", justifyContent: "center", minHeight: DOTYK }]} onPress={() => start(t.id, "trener")}>
                          <TekstZIkona tekst={`${t.ikona} ${t.etykieta}`} styl={st.przyciskMalyTekst} prawy={t.pilnosc >= 0.6 ? <Text style={{ color: K.czerwony, fontWeight: "900" }}>{"  !"}</Text> : undefined} />
                        </Pressable>
                      ))}
                    </View>
                  );
                })}
                {tematy.length > 0 && <Pressable style={[st.przyciskMaly, { marginTop: 8, alignItems: "flex-start", borderColor: K.niebieski }]} onPress={() => start(undefined, "npc")}>
                  <TekstZIkona tekst={`👂 Wysłuchaj — niech ${r.plec === "K" ? "sama" : "sam"} zacznie`} styl={[st.przyciskMalyTekst, { color: K.niebieski }]} kolorIkony={K.niebieski} />
                </Pressable>}
                {!agent && z && !rozmowca && (z.prosiOTransfer || z.kontraktDo - s.sezon <= 1 || !!z.agent) && z.kontraktTyp !== "amator" && <Pressable style={[st.przyciskMaly, { marginTop: 8, alignItems: "flex-start", borderColor: M.akcent }]} onPress={() => { setAgent(rozmowcaAgent(s, z)); setSes(null); setWidoczne([]); }}>
                  <TekstZIkona tekst="📞 Zadzwoń do agenta zawodnika" styl={[st.przyciskMalyTekst, { color: M.akcent }]} kolorIkony={M.akcent} />
                </Pressable>}
                {agent && <Pressable style={[st.przyciskMaly, { marginTop: 8, alignItems: "flex-start" }]} onPress={() => setAgent(null)}><Text style={st.przyciskMalyTekst}>← Wróć do rozmowy z zawodnikiem</Text></Pressable>}
                {(tematy.length === 0 || blad) && <>
                  <Text style={st.maly}>{blad ?? "Brak tematów do omówienia w tej chwili."}</Text>
                  <Pressable style={[st.przyciskMaly, { marginTop: 12, minHeight: 44, alignItems: "center", justifyContent: "center" }]} onPress={onClose}><Text style={st.przyciskMalyTekst}>Zamknij</Text></Pressable>
                </>}
              </View>
            ) : (
              <View style={{ marginTop: 10 }}>
                {widoczne.map((k, i) => <Dymek key={i} k={k} />)}
                {czeka && <Text style={[st.maly, { marginTop: 8, opacity: 0.6 }]}>…</Text>}
                {!czeka && !ses.zakonczona && (
                  <View style={{ marginTop: 10 }}>
                    <Text style={[st.maly, { marginBottom: 2 }]}>Twoja odpowiedź:</Text>
                    {ses.wezel.opcje.map((o) => (
                      <Pressable key={o.id} style={[st.karta, { marginHorizontal: 0, marginTop: 8 }]} onPress={() => wybierz(o.id)}>
                        <Text style={[st.tekst, { fontSize: 15 }]}>{o.tekst}</Text>
                        <Text style={[st.maly, { marginTop: 4, color: M.akcent }]}>{TON_ETYKIETA[o.ton as Ton] ?? o.ton}{o.uwaga ? ` · ${o.uwaga}` : ""}</Text>
                      </Pressable>
                    ))}
                    <Pressable onPress={zakoncz} accessibilityRole="button" style={{ marginTop: 6, minHeight: DOTYK, justifyContent: "center", alignSelf: "flex-start", paddingRight: 12 }}><Text style={[st.maly, { color: K.szary }]}>↩ Utnij rozmowę</Text></Pressable>
                  </View>
                )}
                {!czeka && ses.zakonczona && b && (
                  <>
                    <Text style={[st.maly, { marginTop: 10, fontWeight: "800", color: b.morale + b.relacja + b.sympatia > 0 ? K.zielony : b.morale + b.relacja + b.sympatia < 0 ? K.czerwony : K.szary }]}>
                      {zz ? `Morale ${b.morale > 0 ? "+" : ""}${b.morale} → ${Math.round(zz.morale)}% · zaufanie ${b.relacja > 0 ? "+" : ""}${b.relacja}` : `Relacja ${b.sympatia > 0 ? "+" : ""}${b.sympatia}`}
                      {b.szatnia ? ` · szatnia ${b.szatnia > 0 ? "▲" : "▼"}` : ""}{b.zarzad ? ` · zarząd ${b.zarzad > 0 ? "+" : ""}${b.zarzad}` : ""}{b.kasa ? ` · kasa ${b.kasa > 0 ? "+" : ""}${b.kasa} zł` : ""}
                    </Text>
                    {b.uwagi.length > 0 && <Text style={[st.maly, { marginTop: 4 }]}>{[...new Set(b.uwagi)].join(" · ")}</Text>}
                    <View style={[st.wiersz, { gap: 10, marginTop: 14 }]}>
                      <Pressable style={[st.przyciskMaly, { flex: 1, alignItems: "center", justifyContent: "center", minHeight: 48, marginBottom: 0, borderColor: K.niebieski }]} onPress={() => { czysc(); setSes(null); setWidoczne([]); zamilknij(); }}>
                        <Text style={[st.przyciskMalyTekst, { color: K.niebieski }]}>← Inny temat</Text>
                      </Pressable>
                      <Pressable style={[st.przycisk, { flex: 1, marginHorizontal: 0, marginTop: 0, marginBottom: 0, minHeight: 48, paddingVertical: 0, justifyContent: "center" }]} onPress={onClose}>
                        <Text style={st.przyciskTekst}>Zakończ</Text>
                      </Pressable>
                    </View>
                  </>
                )}
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
