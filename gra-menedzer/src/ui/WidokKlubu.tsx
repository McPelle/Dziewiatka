import { POZIOMY_CEN, prognozaBiletow } from "../engine/prognozaBiletow"; // P86
import { ProfilZawodnika } from "./ProfilZawodnika";
import { wiekTreneraGracza, dnaTreneraGracza } from "./wiekOsoby";
import { grafika3D } from "./leniwe/grafika";
import { Osrodek3D, Stadion3DWidok } from "./leniwe/trojwymiar";
import { LegendaMiniMiasta } from "./miniMiasto/LegendaMiniMiasta";
import { LegendaOsrodka } from "./osrodek/LegendaOsrodka"; // 3D ładowane przy pierwszym użyciu
import { Extranet } from "./Extranet";
import { Ikona, TekstZIkona } from "./Ikona";
import { budowyKlubu, oglosPrzetarg, opisUtrudnien, trwaBudowa } from "../engine/budowy";
import { PrzetargPanel, TrwajaceBudowy } from "./Budowy";
import { useEffect, useState } from "react";
import { oknoOtwarte } from "./stabilnosc/oknoPrzywrocenia";
import { ListaTrybun, ProjektTrybunyModal } from "./ProjektTrybuny";
import { OPIS_STANDARDU, STANDARD_MN } from "../engine/projektTrybuny";
import { HistoriaTransferow } from "./HistoriaTransferow";
import { KronikaKlubu } from "./KronikaKlubu";
import { Alert, Modal, Platform, Pressable, Text, TextInput, View } from "react-native";
import { odm, odmSlowo } from "../engine/losuj";
import { dzisiaj } from "../engine/dzien";
import { dataOkresu } from "../engine/okres";
import { nazwaLigi } from "../data/nazwyLigOficjalne";
import { opisPrzynaleznosci } from "../engine/generatorPrzynaleznosci";
import STADIONY_JSON from "../../assets/stadiony.json";
import { liczba, zl } from "./format";
import { POZYCJE } from "../engine/mecz";
import {
  kosztObiektu, maOswietlenie, MAX_POZIOM_OBIEKTU, OBIEKTY_IKONY, OBIEKTY_NAZWY, OBIEKTY_OPIS, przychodObiektow, rozbudujObiekt, rozbudujStadion,
  wariantyRozbudowy, wymogObiektu,
} from "../engine/sezon";
import { WidokStadionu } from "./WidokStadionu";
import { tabelaLigi, urodzony } from "../engine/swiat";
import { narodowoscKraju } from "../data/narodowosci";
import { jezykKraju, NAZWA_JEZYKA } from "../engine/jezyki";
import type { Obiekty, RolaSztabu, StanGry } from "../engine/types";
import { NAZWA_ROLI } from "../engine/sztab";
import { EdytorKlubu } from "./EdytorKlubu";
import { Herb, kluczHerbu } from "./Herb";
import { HERBY } from "../data/herby";
import { przydomek } from "../data/przydomki";
import { stazTrenera, trenerKlubu } from "../data/trenerzy";
import { Twarz, TwarzSztabu, dnaOsoby } from "./Twarz";
import { dnaTreneraKlubu } from "../engine/generatorAkcji/trenerAI";
import { ProfilTreneraRywala } from "./menu/ProfilTreneraRywala";
import { Sponsorzy } from "./Sponsorzy";
import { Bezpieczenstwo } from "./Bezpieczenstwo";
import { TrybunyKibicow } from "./TrybunyKibicow";
import { KartaSztabu } from "./sztab/KartaSztabu"; // 1.15: sztab szkoleniowy klubu (każdy pracownik osobno, licencja, wpływ)
import { kulturaTrybun } from "../engine/flagi";
import { FlagaSvg } from "./FlagaSvg";
import { relacjeKlubuOpis } from "../engine/generatorKibicow/relacje";
import { opisSankcji } from "../engine/bezpieczenstwo";
import { Stroje } from "./Stroje";
import { K, KOLOR_POZ, st, web } from "./styl";
import { PasekArkusza } from "./ds/ekrany";
import { kaskada } from "./ds/ruch";
import { barwyKlubu } from "./barwy";
import { M } from "./motyw";
import { BudowaInfo } from "./BudowaInfo";
import { budowaTreneraGracza, budowaTreneraKlubu } from "../engine/budowaGra";
import { HerbKlubuNazwa } from "./HerbKlubuNazwa";
import { imieINazwisko } from "../engine/odmiana";
import { ArkuszEkranu } from "./ds/arkusz";
import { komunikat } from "./okna";

const STADIONY = STADIONY_JSON as Record<string, { stadion?: string; pojemnosc?: number; adres?: string; pelna?: string; rok?: number }>;
// komunikaty w stylu gry (ui/okna) — bez systemowych okienek

function Info({ etyk, wart }: { etyk: string; wart: string }) {
  return (
    <View style={[st.wiersz, { justifyContent: "space-between", paddingVertical: 5, borderTopWidth: 1, borderTopColor: K.linia }]}>
      <Text style={st.maly}>{etyk}</Text>
      <Text style={[st.tekst, { fontSize: 14, fontWeight: "600", flexShrink: 1, textAlign: "right", marginLeft: 10 }]}>{wart}</Text>
    </View>
  );
}

export function WidokKlubu({ s, klubId, onClose, odswiez, onZawodnik }: { s: StanGry; klubId: string | null; onClose: () => void; odswiez: () => void; onZawodnik?: (id: string) => void }) {
  const [edycja, setEdycja] = useState(false);
  const [projektW, setProjektW] = useState<number | null>(null);
  const [stdTyp, setStdTyp] = useState<keyof Obiekty | null>(null); // wybór standardu wykonania obiektu // okno projektu trybuny (wariant rozbudowy)
  const [profil, setProfil] = useState<string | null>(null); // podgląd zawodnika (pełne dane, kariera, oferta) — gdy wywołujący nie obsługuje sam
  const [, setT] = useState(0);
  const odsw = () => { odswiez(); setT((x) => x + 1); };
  useEffect(() => (klubId ? oknoOtwarte("klub", klubId) : undefined), [klubId]); // 2.1.22: po restarcie strony wracamy do tego okna
  const klub = klubId ? s.kluby[klubId] : undefined;
  const moj = klubId === s.mojKlub;
  const real = klub ? STADIONY[klub.nazwa] : undefined;
  const liga = klub ? s.ligi[klub.poziom - 1] : undefined;
  const miejsce = klub && liga ? tabelaLigi(s, liga).findIndex((w) => w.klubId === klub.id) + 1 : 0;

  const kadra = klub ? [...klub.zawodnicy].map((id) => s.zawodnicy[id]).filter(Boolean).sort((a, b) => POZYCJE.indexOf(a.poz) - POZYCJE.indexOf(b.poz) || b.umiej - a.umiej) : [];

  const [widok3D, setWidok3D] = useState(true);
  // data urodzenia trenera — własny formularz zamiast window.prompt (walidacja + komunikat)
  const [urEdycja, setUrEdycja] = useState(false);
  const [urTekst, setUrTekst] = useState("");
  const [urBlad, setUrBlad] = useState<string | null>(null);
  const zapiszUr = () => {
    const v = urTekst.trim(); const m = v.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
    const d = m ? new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1])) : null;
    if (!m || !d || d.getDate() !== Number(m[1]) || d.getMonth() !== Number(m[2]) - 1) { setUrBlad("Podaj datę w formacie DD.MM.RRRR, np. 07.03.1985."); return; }
    const wiek = wiekTrenera(`${m[1].padStart(2, "0")}.${m[2].padStart(2, "0")}.${m[3]}`);
    if (wiek < 18 || wiek > 90) { setUrBlad("Trener musi mieć od 18 do 90 lat."); return; }
    s.trenerDataUr = `${m[1].padStart(2, "0")}.${m[2].padStart(2, "0")}.${m[3]}`; setUrEdycja(false); setUrBlad(null); odswiez();
  };
  /** Wiek z pełnej daty urodzenia względem bieżącego dnia gry. */
  const wiekTrenera = (dataUr: string) => {
    const [d, mi, r] = dataUr.split(".").map(Number);
    let dzis: Date; try { dzis = s.okres ? dataOkresu(s) : dzisiaj(s).data; } catch { dzis = new Date(s.sezon, 6, 1); }
    return dzis.getFullYear() - r - (dzis.getMonth() + 1 < mi || (dzis.getMonth() + 1 === mi && dzis.getDate() < d) ? 1 : 0);
  };
  const [baza3D, setBaza3D] = useState(false);
  const akcja = (f: () => string | null) => { const b = f(); odswiez(); if (b) komunikat(b); };

  return (<>
    <ArkuszEkranu widoczny={!!klub} onZamknij={onClose} kolumny={false}
      naglowek={klub ? <PasekArkusza nadtytul={moj ? "Mój klub" : "Klub"} kolor={barwyKlubu(klub.nazwa)[0]} onZamknij={onClose} etykieta="Zamknij widok klubu" /> : undefined}
      nakladki={<EdytorKlubu s={s} klubId={edycja ? klubId : null} onClose={() => setEdycja(false)} odswiez={odswiez} />}>
      {klub && (<>
              {/* baner klubu w jego barwach (nie w motywie gracza — to może być rywal): herb, przydomek, liga, liczby obiektu */}
              {(() => { const [b1, b2] = barwyKlubu(klub.nazwa); return (
                <View style={[{ borderRadius: 18, overflow: "hidden", borderWidth: 1, borderColor: "rgba(255,255,255,0.14)", backgroundColor: "#101b2a" },
                  web({ backgroundImage: `radial-gradient(120% 140% at 0% 0%, ${b1}99 0%, transparent 55%), linear-gradient(115deg, ${b1}55 0%, rgba(14,24,38,0.97) 58%, rgba(6,10,17,0.98) 100%)`, boxShadow: "0 14px 30px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.15)" })]}>
                  <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: 0, height: 3, flexDirection: "row" }}>
                    {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <View key={i} style={{ flex: 1, backgroundColor: i % 2 ? b2 : b1, opacity: 0.85 }} />)}
                  </View>
                  <View style={[st.wiersz, { gap: 14, padding: 14, paddingTop: 16 }]}>
                    <View style={web({ filter: "drop-shadow(0 6px 10px rgba(0,0,0,0.55))" })}><Herb klub={klub} rozmiar={64} /></View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={[st.tytul, { fontSize: 22, lineHeight: 26 }]} numberOfLines={2}>{klub.nazwa}</Text>
                      {przydomek(klub.nazwa) ? <Text style={[st.maly, { color: M.akcent, fontStyle: "italic" }]}>„{przydomek(klub.nazwa)}”</Text> : null}
                      <Text style={st.maly}>{klub.pozaLiga ? "Drużyna spoza lig — tylko Puchar Polski" : nazwaLigi(liga?.nazwa)}</Text>
                      {klub.opisPozaLiga ? <Text style={[st.maly, { color: M.akcent }]}>{klub.opisPozaLiga}</Text> : null}
                    </View>
                  </View>
                  <View style={{ flexDirection: "row", borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.08)", backgroundColor: "rgba(0,0,0,0.24)" }}>
                    {([
                      ["Miejsce", miejsce ? `${miejsce}.` : "—"],
                      ["Pojemność", liczba(real?.pojemnosc ?? klub.pojemnosc)],
                      ["Założony", String(klub.zalozony ?? real?.rok ?? "—")],
                      ["Kadra", String(klub.zawodnicy.length)],
                    ] as const).map(([e, v], i) => (
                      <View key={e} style={[{ flex: 1, alignItems: "center", paddingVertical: 9, borderLeftWidth: i ? 1 : 0, borderLeftColor: "rgba(255,255,255,0.08)" }, kaskada(i + 1, 50)]}>
                        <Text style={{ color: i === 0 ? M.akcent : K.tekst, fontSize: 16, fontWeight: "900" }} numberOfLines={1}>{v}</Text>
                        <Text style={{ color: K.szary, fontSize: 9.5, fontWeight: "900", letterSpacing: 1, textTransform: "uppercase", marginTop: 2 }} numberOfLines={1}>{e}</Text>
                      </View>
                    ))}
                  </View>
                </View>); })()}

              <View style={{ marginTop: 14 }}>
                {real?.pelna && <Info etyk="Pełna nazwa" wart={real.pelna} />}
                <Info etyk="Miasto" wart={klub.miasto} />
                {(() => { let t = ""; try { t = klub.pozaLiga ? "" : opisPrzynaleznosci(klub); } catch { /* brak danych przynależności */ } return t ? <Info etyk="Przynależność" wart={t} /> : null; })()}
                <Info etyk="Stadion" wart={real?.stadion ?? klub.stadion} />
                <Info etyk="Pojemność" wart={`${liczba(real?.pojemnosc ?? klub.pojemnosc)} ${odmSlowo(real?.pojemnosc ?? klub.pojemnosc, "miejsce", "miejsca", "miejsc")}`} />
                {klub.murawa ? <Info etyk="Murawa" wart={klub.murawa === "podgrzewana" ? "naturalna (podgrzewana)" : klub.murawa === "sztuczna" ? "sztuczna" : "naturalna"} /> : null}
                {(real?.adres || klub.adres) ? <Info etyk="Adres" wart={real?.adres ?? klub.adres} /> : null}
                {(klub.zalozony || real?.rok) ? <Info etyk="Rok założenia" wart={String(klub.zalozony ?? real?.rok)} /> : null}
              </View>

              <View style={{ marginTop: 14 }}>
                <Text style={st.naglowek}>👔 Trener</Text>
                <View style={[st.wiersz, { gap: 12, marginTop: 4 }]}>
                  <TwarzSztabu s={s} klubId={klub.id} osobaId={moj ? "trener-moj" : `trener:${klub.id}`} seed={moj ? (s.trenerSeed ?? s.trener ?? "Trener") : trenerKlubu(klub)} realna={!moj && !!klub.trenerReal} rozmiar={48} zdjecie={moj ? s.trenerZdjecie : undefined} rola="trener" wiek={moj ? wiekTreneraGracza(s) : klub.trenerWiek} dna={moj ? dnaTreneraGracza(s) : dnaTreneraKlubu(s, klub.id)} />
                  <View style={{ flex: 1 }}>
                    <Text style={[st.tekst, { fontSize: 15, fontWeight: "700" }]}>{moj ? `${s.trener} (Ty)` : trenerKlubu(klub)}</Text>
                    <Text style={st.maly}>
                      {moj ? (s.trenerLicencja ? `Licencja UEFA ${s.trenerLicencja}` : "Trener-menedżer") : [klub.trenerLicencja ? `Licencja UEFA ${klub.trenerLicencja}` : null, klub.trenerOd != null ? `w klubie od ${klub.trenerOd} (${stazTrenera(klub, s.sezon)} sez.)` : null].filter(Boolean).join(" · ")}
                    </Text>
                    {moj ? (
                      urEdycja ? (
                        <View style={{ marginTop: 4 }}>
                          <View style={[st.wiersz, { gap: 6 }]}>
                            <TextInput value={urTekst} onChangeText={(v) => { setUrTekst(v); setUrBlad(null); }} placeholder="DD.MM.RRRR" placeholderTextColor={K.szary} keyboardType="numbers-and-punctuation" maxLength={10} onSubmitEditing={zapiszUr}
                              style={[st.input, { flex: 1, minWidth: 0, paddingVertical: 9 }]} />
                            <Pressable onPress={zapiszUr} style={[st.przyciskMaly, { minHeight: 44, justifyContent: "center", marginBottom: 0, borderColor: M.akcent }]}><Text style={[st.przyciskMalyTekst, { color: M.akcent }]}>Zapisz</Text></Pressable>
                            <Pressable onPress={() => { setUrEdycja(false); setUrBlad(null); }} style={[st.przyciskMaly, st.przyciskIkona, { marginBottom: 0 }]}><Text style={st.przyciskMalyTekst}>✕</Text></Pressable>
                          </View>
                          {urBlad ? <Text style={[st.maly, { color: K.czerwony, marginTop: 4 }]}>{urBlad}</Text> : null}
                        </View>
                      ) : (
                        <Pressable onPress={() => { setUrTekst(s.trenerDataUr ?? ""); setUrEdycja(true); }} accessibilityRole="button" style={{ minHeight: 44, justifyContent: "center", alignSelf: "flex-start" }}>
                          <View style={[st.wiersz, { gap: 5 }]}><Ikona nazwa="tort" rozmiar={14} kolor={M.akcent} /><Text style={st.maly}>{s.trenerDataUr ? `ur. ${s.trenerDataUr} (${odm(wiekTrenera(s.trenerDataUr), "rok", "lata", "lat")})` : "data urodzenia — dotknij, aby ustawić"} ✎</Text></View>
                        </Pressable>
                      )
                    ) : (
                      <Text style={st.maly}>{klub.trenerReal ? "" : `🎂 ${urodzony(`${klub.trenerImie}${klub.trenerNazwisko}`, klub.trenerWiek, s.sezon)}`}{klub.trenerKraj ? `${klub.trenerReal ? "" : " · "}${narodowoscKraju(klub.trenerKraj)?.flaga ?? "🌍"} ${klub.trenerKraj} · ${NAZWA_JEZYKA[jezykKraju(klub.trenerKraj)]}, polski ${Math.round(klub.trenerPolski ?? 0)}%` : `${klub.trenerReal ? "" : " · "}🇵🇱 Polska`}</Text>
                    )}
                    <BudowaInfo b={moj ? budowaTreneraGracza(s) : budowaTreneraKlubu(klub)} maly />
                  </View>
                </View>
                {!moj && klub.trenerHistoria && klub.trenerHistoria.length ? (
                  <View style={{ marginTop: 8 }}>
                    <Text style={st.maly}>Kariera trenerska:</Text>
                    {klub.trenerHistoria.map((h, i) => (
                      <View key={i} style={[st.wiersz, { paddingVertical: 1, gap: 5 }]}><HerbKlubuNazwa s={s} nazwa={h.klub} rozmiar={13} /><Text style={st.maly}>{h.klub} ({h.od}{h.do ? `–${h.do}` : "–teraz"})</Text></View>
                    ))}
                  </View>
                ) : null}
                {!moj && <ProfilTreneraRywala s={s} klubId={klub.id} />}
              </View>

              {!moj && klub.sztab && Object.keys(klub.sztab).length ? (
                <View style={{ marginTop: 14 }}>
                  <Text style={st.naglowek}>🧰 Sztab szkoleniowy</Text>
                  {(Object.keys(klub.sztab) as RolaSztabu[]).map((rola) => {
                    const p = klub.sztab![rola];
                    if (!p) return null;
                    return (
                      <View key={rola} style={[st.wiersz, { gap: 10, paddingVertical: 4, borderTopWidth: 1, borderTopColor: K.linia }]}>
                        <TwarzSztabu s={s} klubId={klub.id} osobaId={`${klub.id}:${imieINazwisko(p)}`} seed={`${imieINazwisko(p)}`} rozmiar={30} wiek={p.wiek} rola="sztab" dna={p.dna ?? dnaOsoby("sztab", `${klub.id}:${imieINazwisko(p)}`)} />
                        <View style={{ flex: 1 }}>
                          <Text style={[st.tekst, { fontSize: 13 }]}>{p.imie} {p.nazwisko}</Text>
                          <Text style={st.maly}>{NAZWA_ROLI[rola]} · {"★".repeat(p.poziom)}{"☆".repeat(5 - p.poziom)}{p.kontraktDo != null ? ` · do ${p.kontraktDo}` : ""}</Text>
                          <Text style={[st.maly, { fontSize: 11 }]}>🎂 {urodzony(p.id ?? p.imie + p.nazwisko, p.wiek, s.sezon)} · {narodowoscKraju(p.kraj)?.flaga ?? "🇵🇱"} {p.kraj ?? "Polska"}{p.kraj && p.kraj !== "Polska" ? ` · polski ${Math.round(p.polski ?? 0)}%` : ""}</Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
              ) : null}

              {(() => { const kt = kulturaTrybun(s, klub); const sank = opisSankcji(klub); return (
                <View style={[st.karta, { marginHorizontal: 0, marginTop: 14 }]}>
                  <Text style={st.naglowek}>📣 Kibice</Text>
                  <Text style={st.maly}>🥁 {kt.mlyn}{kt.gniazdowy ? " · gniazdowy z megafonem, bęben" : ""}</Text>
                  {kt.grupy.length ? <Text style={st.maly}>👥 Grupy: {kt.grupy.join(" · ")}</Text> : null}
                  {(() => { const rk = relacjeKlubuOpis(s, klub); const zg = [...new Set([...rk.zgody, ...(kt.zgody ?? [])])]; return (<>
                    {zg.length ? <Text style={st.maly}>🤝 Zgody: {zg.join(", ")}</Text> : null}
                    {rk.uklady.length ? <Text style={st.maly}>🤝 Układy: {rk.uklady.join(", ")}</Text> : null}
                    {rk.kosy.length ? <Text style={st.maly}>⚔️ Kosy: {rk.kosy.join(", ")}</Text> : null}
                    {rk.byle.length ? <Text style={st.maly}>🕰️ Dawniej: {rk.byle.join(", ")}</Text> : null}
                    {rk.zagraniczne.length ? <Text style={st.maly}>🌍 Za granicą: {rk.zagraniczne.join(", ")}</Text> : null}
                  </>); })()}
                  <Text style={[st.maly, { marginTop: 4 }]}>🚩 Flagi na płocie ({kt.flagi.length}){kt.realne ? " — prawdziwe flagi kibiców" : ""}:</Text>
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 4, marginTop: 3 }}>
                    {kt.flagi.map((f, i) => <FlagaSvg key={i} f={f} wys={20} herb={HERBY[kluczHerbu(klub) ?? ""]} />)}
                  </View>
                  <Text style={[st.maly, { marginTop: 4 }]}>🎆 Opraw pokazanych przez kibiców: {(s.oprawyUzyte?.[klub.nazwa] ?? []).length} (żadna nie powtarza się w całej grze)</Text>
                  {sank.map((t, i) => <Text key={i} style={[st.maly, { color: K.czerwony }]}>{t}</Text>)}
                </View>); })()}
              <TrybunyKibicow s={s} klub={klub} /* łatka 1.10: oprawy, atmosfera i wędrująca oprawa — ten sam widok w obu karierach */ />
              <HistoriaTransferow s={s} klub={klub} onZawodnik={(id) => (onZawodnik ? onZawodnik(id) : setProfil(id))} />
              <KartaSztabu s={s} klubId={klub.id} styl={{ marginHorizontal: 0 }} />
              <KronikaKlubu s={s} klub={klub} />
              <View style={{ marginTop: 16 }}>
                <Stroje s={s} klub={klub} />
              </View>
              {moj && <View style={{ marginTop: 10 }}><Sponsorzy s={s} odswiez={odswiez} /></View>}
              {moj && <View style={{ marginTop: 10 }}><Bezpieczenstwo s={s} odswiez={odswiez} /></View>}
              {moj && <View style={{ marginTop: 10 }}><Extranet s={s} odswiez={odswiez} /></View>}

              <View style={{ marginTop: 18 }}>
                <Text style={st.naglowek}>🏟 Stadion z lotu ptaka</Text>
                <Text style={[st.maly, { marginBottom: 6 }]}>{real?.stadion ?? klub.stadion ?? "Stadion"} · {odm(klub.pojemnosc, "miejsce", "miejsca", "miejsc")} · trybuny i obiekty rosną razem z rozbudową</Text>
                {widok3D && projektW == null && Platform.OS === "web" && grafika3D() // okno projektu trybuny ma własny stadion 3D z duchem — jeden kontekst WebGL naraz (iOS)
                  ? <Stadion3DWidok s={moj ? s : null} swiat={s} klub={klub} />
                  : (
                    // plan 2D w ramie (jak tablica taktyczna): zaokrąglona karta, wewnętrzny cień, róża kierunków i podpisy obiektu
                    <View style={[{ borderRadius: 14, overflow: "hidden", borderWidth: 1, borderColor: K.liniaMocna, backgroundColor: "#16301c" }, web({ boxShadow: "0 10px 24px rgba(0,0,0,0.45), inset 0 0 0 1px rgba(255,255,255,0.05)" })]}>
                      <WidokStadionu klub={klub} oswietlenie={maOswietlenie(klub)} budowy={moj ? budowyKlubu(s) : undefined} />
                      <View pointerEvents="none" style={[{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }, web({ boxShadow: "inset 0 0 40px rgba(0,0,0,0.45)" })]} />
                      <View pointerEvents="none" style={{ position: "absolute", top: 8, right: 8, width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(6,10,17,0.72)", borderWidth: 1, borderColor: "rgba(255,255,255,0.25)" }}>
                        <Text style={{ color: "#fff", fontSize: 11, fontWeight: "900" }}>N</Text>
                        <View style={{ position: "absolute", top: 2, width: 0, height: 0, borderLeftWidth: 4, borderRightWidth: 4, borderBottomWidth: 5, borderLeftColor: "transparent", borderRightColor: "transparent", borderBottomColor: M.akcent }} />
                      </View>
                      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, padding: 8, backgroundColor: "rgba(6,10,17,0.82)", borderTopWidth: 1, borderTopColor: K.linia }}>
                        {[
                          `${liczba(klub.pojemnosc)} miejsc`,
                          maOswietlenie(klub) ? "Oświetlenie" : "Bez oświetlenia",
                          klub.murawa === "sztuczna" ? "Murawa sztuczna" : klub.murawa === "podgrzewana" ? "Murawa podgrzewana" : "Murawa naturalna",
                          ...(moj && budowyKlubu(s).length ? [`Budowy: ${budowyKlubu(s).length}`] : []),
                        ].map((t) => <Text key={t} style={{ color: K.tekst, fontSize: 11.5, fontWeight: "700", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, borderWidth: 1, borderColor: K.linia, backgroundColor: "rgba(255,255,255,0.05)" }}>{t}</Text>)}
                      </View>
                    </View>
                  )}
                {Platform.OS === "web" && grafika3D() && <Pressable onPress={() => setWidok3D(!widok3D)} style={{ marginTop: 6 }}><Text style={[st.maly, { color: M.akcent }]}>{widok3D ? "🗺 Pokaż plan 2D (z góry)" : "🏟 Pokaż stadion w 3D (obracaj palcem)"}</Text></Pressable>}
                {moj && <LegendaMiniMiasta klub={klub} />}
              </View>

              <View style={{ marginTop: 18 }}>
                <Text style={st.naglowek}>🏋 Ośrodek treningowy</Text>
                <Text style={[st.maly, { marginBottom: 6 }]}>Boiska, szatnie, sprzęt i boisko akademii — rosną ze szczeblem, z poziomem obiektu „Boiska treningowe” i akademii.</Text>
                {baza3D && Platform.OS === "web" && grafika3D() ? <Osrodek3D s={s} klub={klub} /> : <LegendaOsrodka s={s} klub={klub} />}
                {Platform.OS === "web" && grafika3D() && <Pressable onPress={() => setBaza3D(!baza3D)} style={[st.przyciskMaly, { marginTop: 6, alignSelf: "flex-start" }]}><Text style={st.przyciskMalyTekst}>{baza3D ? "✕ Zamknij widok 3D" : "🏋 Ośrodek treningowy 3D"}</Text></Pressable>}
              </View>

              {moj && (
                <View style={{ marginTop: 18 }}>
                  <TrwajaceBudowy s={s} />
                  <PrzetargPanel s={s} odswiez={odswiez} />
                  <Text style={st.naglowek}>🏗 Rozbudowa stadionu</Text>
                  <Text style={[st.maly, { marginBottom: 4 }]}>Każda budowa to przetarg: firmy podają cenę i czas, a w trakcie robót część miejsc jest wyłączona.</Text>
                  {wariantyRozbudowy(s).map((w, i) => (
                    <View key={w.nazwa} style={[st.wiersz, { justifyContent: "space-between", paddingVertical: 6, borderTopWidth: i ? 1 : 0, borderTopColor: K.linia }]}>
                      <View style={{ flex: 1 }}>
                        <Text style={st.tekst}>{w.nazwa}</Text>
                        <Text style={st.maly}>+{odm(w.miejsca, "miejsce", "miejsca", "miejsc")} → {liczba(klub.pojemnosc + w.miejsca)} · ok. {zl(w.koszt)}</Text>
                        <Text style={[st.maly, { fontSize: 11 }]}>W trakcie: {opisUtrudnien({ rodzaj: "stadion", wariant: i })}</Text>
                      </View>
                      <Pressable style={[st.przyciskMaly, trwaBudowa(s, { rodzaj: "stadion", wariant: i }) ? { opacity: 0.4 } : null]} onPress={() => { if (trwaBudowa(s, { rodzaj: "stadion", wariant: i })) komunikat("Na stadionie trwa już budowa."); else setProjektW(i); }}>
                        <Text style={st.przyciskMalyTekst}>{trwaBudowa(s, { rodzaj: "stadion", wariant: i }) ? "🚧 w budowie" : "🎨 Projekt trybuny"}</Text>
                      </Pressable>
                    </View>
                  ))}

                  <ListaTrybun s={s} />
                  <Modal visible={!!stdTyp} transparent animationType="fade" onRequestClose={() => setStdTyp(null)}>
                    <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "center", padding: 16 }}>
                      <View style={st.karta}>
                        <Text style={st.naglowek}>{stdTyp ? `${OBIEKTY_IKONY[stdTyp]} ${OBIEKTY_NAZWY[stdTyp]} — standard wykonania` : ""}</Text>
                        {stdTyp && (["ekonomiczny", "standard", "premium"] as const).map((sd) => (
                          <Pressable key={sd} style={{ paddingVertical: 8, borderTopWidth: 1, borderTopColor: K.linia }} onPress={() => { const t = stdTyp; setStdTyp(null); akcja(() => oglosPrzetarg(s, { rodzaj: "obiekt", typ: t, standard: sd })); }}>
                            <Text style={[st.tekst, { fontWeight: "800" }]}>{sd === "ekonomiczny" ? "💰 Ekonomiczny" : sd === "standard" ? "⚖️ Standard" : "⭐ Premium"} · ok. {zl(Math.round(kosztObiektu(s, stdTyp) * STANDARD_MN[sd].koszt / 100) * 100)}</Text>
                            <Text style={st.maly}>{OPIS_STANDARDU[stdTyp]?.[sd] ?? ""}</Text>
                          </Pressable>
                        ))}
                        <Pressable style={[st.przyciskMaly, { marginTop: 8, alignSelf: "flex-end" }]} onPress={() => setStdTyp(null)}><Text style={st.przyciskMalyTekst}>Anuluj</Text></Pressable>
                      </View>
                    </View>
                  </Modal>
                  <ProjektTrybunyModal s={s} wariant={projektW} onAnuluj={() => setProjektW(null)} onOglos={(p) => { const w = projektW!; setProjektW(null); akcja(() => oglosPrzetarg(s, { rodzaj: "stadion", wariant: w, projekt: p })); }} />
                  <Text style={[st.naglowek, { marginTop: 14 }]}>🏘 Obiekty wokół stadionu</Text>
                  {(Object.keys(OBIEKTY_NAZWY) as (keyof Obiekty)[]).map((typ) => {
                    const poz = klub.obiekty[typ] ?? 0;
                    const wym = wymogObiektu(klub, typ);
                    return (
                      <View key={typ} style={[st.wiersz, { justifyContent: "space-between", paddingVertical: 7, borderTopWidth: 1, borderTopColor: K.linia, gap: 8 }]}>
                        <View style={{ flex: 1 }}>
                          <Text style={st.tekst}>{OBIEKTY_IKONY[typ]} {OBIEKTY_NAZWY[typ]} <Text style={{ color: M.akcent }}>{"●".repeat(poz)}<Text style={{ color: K.szary }}>{"○".repeat(MAX_POZIOM_OBIEKTU - poz)}</Text></Text></Text>
                          <Text style={st.maly}>{OBIEKTY_OPIS[typ]}</Text>
                          {wym && poz < MAX_POZIOM_OBIEKTU ? <Text style={[st.maly, { color: K.czerwony }]}>🔒 {wym}</Text> : null}
                        </View>
                        {poz >= MAX_POZIOM_OBIEKTU ? (
                          <Text style={st.maly}>max</Text>
                        ) : (
                          trwaBudowa(s, { rodzaj: "obiekt", typ }) ? <Text style={[st.maly, { color: "#e0a030" }]}>🚧 w budowie</Text> :
                          <Pressable style={[st.przyciskMaly, wym ? { opacity: 0.4 } : null]} onPress={() => (wym ? komunikat(`🔒 ${wym}`) : setStdTyp(typ))}>
                            <TekstZIkona tekst={`📑 ${poz ? "Rozbuduj" : "Zbuduj"} · ok. ${zl(kosztObiektu(s, typ))}`} styl={st.przyciskMalyTekst} />
                          </Pressable>
                        )}
                      </View>
                    );
                  })}
                  <Text style={[st.maly, { marginTop: 6 }]}>Obiekty dają przychód w dniu meczu (teraz ~{zl(przychodObiektow(klub.obiekty, Math.min(klub.pojemnosc, 1000)))} przy 1000 widzów) i podnoszą frekwencję.</Text>
                </View>
              )}

              {moj && (
                <View style={{ marginTop: 18 }}>
                  <Text style={st.naglowek}>🎟 Bilety i karnety</Text>
                  <Text style={[st.maly, { marginBottom: 4 }]}>Cena biletu — drożej = większy wpływ z głowy, ale mniej kibiców na trybunach.</Text>
                  <View style={[st.wiersz, { flexWrap: "wrap", gap: 6 }]}>
                    {POZIOMY_CEN.map(([et, v]) => { // P86: te same poziomy co prognoza
                      const akt = Math.abs((s.cenaBiletu ?? 1) - v) < 0.01;
                      return (
                        <Pressable key={et} style={[st.przyciskMaly, { backgroundColor: akt ? M.akcent : K.karta }]} onPress={() => akcja(() => { s.cenaBiletu = v; return null; })}>
                          <Text style={[st.przyciskMalyTekst, { color: akt ? K.naZlocie : K.tekst }]}>{et}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                  {(() => { const pb = prognozaBiletow(s); if (!pb) return null; const naj = pb.wiersze.reduce((a, b) => (b.wplyw > a.wplyw ? b : a)); // P86: prognoza na najbliższy mecz u siebie (ten sam model co rozliczenie)
                    return (
                      <View style={{ marginTop: 8 }} accessibilityLabel="Prognoza biletów">
                        <Text style={st.maly}>Prognoza na mecz z {s.kluby[pb.rywal]?.nazwa ?? "rywalem"} ({pb.kolejka + 1}. kolejka){pb.derby ? " · derby — kibice mniej patrzą na cenę" : pb.elastycznosc > 1 ? " · słaba forma — kibice bardziej patrzą na cenę" : ""}:</Text>
                        {pb.wiersze.map((w) => (
                          <View key={w.et} style={[st.wiersz, { justifyContent: "space-between", paddingVertical: 2 }]}>
                            <Text style={[st.maly, { width: 124, color: Math.abs((s.cenaBiletu ?? 1) - POZIOMY_CEN.find((x) => x[0] === w.et)![1]) < 0.01 ? M.akcent : K.tekst }]}>{w.et} · {w.cena} zł</Text>
                            <Text style={[st.maly, { flex: 1, textAlign: "right" }]}>{w.widzowie.toLocaleString("pl-PL")} widzów</Text>
                            <Text style={[st.maly, { width: 96, textAlign: "right", color: w === naj ? K.zielony : K.tekst }]}>{w.wplyw.toLocaleString("pl-PL")} zł</Text>
                          </View>))}
                        <Text style={[st.maly, { fontSize: 10.5, color: K.szary }]}>Wpływ z bramki bez pogody, nastroju kibiców i terminu meczu — te liczą się w dniu meczu. Wyższa cena obniża też zaufanie kibiców. Elastyczność ceny: model gry.</Text>
                      </View>); })()}
                  <Text style={[st.maly, { marginTop: 8, marginBottom: 4 }]}>Karnety (% pojemności) — wpłata z góry na start sezonu + pewna frekwencja.</Text>
                  <View style={[st.wiersz, { flexWrap: "wrap", gap: 6 }]}>
                    {([["Brak", 0], ["15%", 0.15], ["30%", 0.30], ["45%", 0.45]] as [string, number][]).map(([et, v]) => {
                      const akt = Math.abs((s.karnety ?? 0) - v) < 0.01;
                      return (
                        <Pressable key={et} style={[st.przyciskMaly, { backgroundColor: akt ? M.akcent : K.karta }]} onPress={() => akcja(() => { s.karnety = v; return null; })}>
                          <Text style={[st.przyciskMalyTekst, { color: akt ? K.naZlocie : K.tekst }]}>{et}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                  <Text style={[st.maly, { marginTop: 6 }]}>Wpływ z karnetów naliczany na początku każdego sezonu. Zmiana ceny działa od najbliższego meczu u siebie.</Text>
                </View>
              )}

              <Text style={[st.naglowek, { marginTop: 18 }]}>Kadra ({kadra.length})</Text>
              {kadra.map((z) => (
                <Pressable key={z.id} onPress={() => (onZawodnik ? onZawodnik(z.id) : setProfil(z.id))} accessibilityRole="button" accessibilityLabel={`Zawodnik ${z.imie} ${z.nazwisko}`} style={[st.wiersz, { paddingVertical: 5, minHeight: 44, borderTopWidth: 1, borderTopColor: K.linia }]}>
                  <Text style={{ color: KOLOR_POZ[z.poz], width: 30, fontWeight: "700", fontSize: 12 }}>{z.poz}</Text>
                  <Text style={{ width: 28, color: K.szary }}>{z.numer || ""}</Text>
                  <Text style={[st.tekst, { flex: 1, fontSize: 14 }]} numberOfLines={1}>{z.imie} {z.nazwisko}</Text>
                  <Text style={{ color: K.tekst, fontWeight: "800" }}>{Math.floor(z.umiej)}</Text>
                </Pressable>
              ))}

              <View style={[st.wiersz, { gap: 10, marginTop: 16 }]}>
                {moj && (
                  <Pressable style={[st.przyciskMaly, { flex: 1, alignItems: "center", borderColor: K.niebieski }]} onPress={() => setEdycja(true)}>
                    <TekstZIkona tekst={`✎ Edytuj klub`} styl={[st.przyciskMalyTekst, { color: K.niebieski }]} kolorIkony={K.niebieski} />
                  </Pressable>
                )}
                <Pressable style={[st.przycisk, { flex: 1, marginHorizontal: 0, marginTop: 0 }]} onPress={onClose}>
                  <Text style={st.przyciskTekst}>Zamknij</Text>
                </Pressable>
              </View>
      </>)}
    </ArkuszEkranu>
    {!onZawodnik && <ProfilZawodnika s={s} zawodnikId={profil} onClose={() => setProfil(null)} odswiez={odsw} />}
  </>);
}

/** Jasne tło flagi (biel, żółć) → ciemny napis; inaczej biały napis był nieczytelny na białej fladze. */
function jasnyKolor(k: string): boolean {
  const h = /^#?([0-9a-f]{6}|[0-9a-f]{3})$/i.exec((k || "").trim()); if (!h) return /^(white|yellow|gold)$/i.test(k);
  const x = h[1].length === 3 ? h[1].split("").map((c) => c + c).join("") : h[1];
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(x.slice(i, i + 2), 16));
  return 0.299 * r + 0.587 * g + 0.114 * b > 165;
}
