// Ekran „Życie klubu” (Więcej → Klub): ludzie klubu z portretami z DNA, ich relacje, sprawy dnia, kalendarz klubu
// (walne, wybory, jubileusz, kontrola licencyjna, dotacje…), decyzje do podjęcia i pamięć decyzji trenera.
// Dane: engine/generatorZyciaKlubu (deterministycznie z DNA; stan w zapisie tylko dla klubu gracza).
import { useMemo, useState } from "react";
import { Alert, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { dataSlownie, migawkaZycia, NAZWA_RELACJI, NAZWA_SZCZEBLA, odpowiedzZycia, stanZycia } from "../engine/generatorZyciaKlubu";
import type { GrupaOsob, OsobaKlubu, SprawaDnia } from "../engine/generatorZyciaKlubu";
import type { RolaOsoby } from "../engine/dna";
import type { StanGry } from "../engine/types";
import { EMOJI, Ikona } from "./Ikona";
import { PustyStan, Sekcja, SiatkaKafli, WierszKarta, Zakladki } from "./komponenty";
import { akcentA, M } from "./motyw";
import { CZCIONKA, K, st } from "./styl";
import { Twarz, TwarzSztabu } from "./Twarz";
import { imieINazwisko } from "../engine/odmiana";

type Zakl = "dzis" | "ludzie" | "relacje" | "terminy" | "pamiec";
const info = (t: string) => (Platform.OS === "web" ? window.alert(t) : Alert.alert("Decyzja podjęta", t));
const GRUPY: [GrupaOsob, string, string][] = [
  ["zarzad", "Zarząd i władze", "teczka"], ["sztab", "Sztab", "ekierka"], ["obsluga", "Obsługa i biuro", "zebatka"],
  ["dzialacze", "Działacze", "osoby"], ["wolontariusze", "Wolontariusze", "serce"],
];
const rolaTwarzy = (o: OsobaKlubu): RolaOsoby => (o.rola === "prezes" || o.rola === "wlasciciel" ? "prezes" : o.rola === "trener" ? "trener" : o.grupa === "sztab" ? "sztab" : "inna");
/** Sekcja i PustyStan przyjmują znak (emoji → ikona Studia graficznego) — tu podajemy nazwę ikony. */
const em = (n: string) => Object.keys(EMOJI).find((k) => EMOJI[k] === n) ?? n;
const kolorSympatii = (v: number) => (v >= 65 ? K.zielony : v <= 35 ? K.czerwony : K.szary);
const KOLOR_REL: Record<string, string> = { przyjazn: K.zielony, wspolpraca: "#7fd8a8", neutralna: K.szary, chlod: "#f0b45a", konflikt: K.czerwony };

function Portret({ o, r = 38, s }: { o: OsobaKlubu; r?: number; s?: StanGry }) {
  // sztab, trener i prezes — w stroju sztabu bieżącego klubu (strojOsoby.ts); pozostali — po cywilnemu
  const rola = rolaTwarzy(o);
  if (s && (rola === "trener" || rola === "sztab" || rola === "prezes")) return <TwarzSztabu s={s} klubId={s.mojKlub} osobaId={o.id} seed={`${imieINazwisko(o)}`} dna={o.dna} rola={rola} wiek={o.wiek} rozmiar={r} />;
  return <Twarz seed={`${imieINazwisko(o)}`} dna={o.dna} rola={rola} wiek={o.wiek} rozmiar={r} jersey="#2a2f3a" />;
}

function WierszSprawy({ p }: { p: SprawaDnia }) {
  return (
    <View style={[st.wiersz, { alignItems: "flex-start", gap: 10, paddingVertical: 7, borderTopWidth: 1, borderTopColor: K.linia }]}>
      <View style={{ width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center", backgroundColor: p.waga >= 2 ? akcentA(0.14) : "rgba(255,255,255,0.05)" }}>
        <Ikona nazwa={p.ikona} rozmiar={16} kolor={p.waga >= 2 ? M.akcent : "#b9c8da"} />
      </View>
      <Text style={{ flex: 1, color: "#d4dfeb", fontSize: 13, lineHeight: 19, fontFamily: CZCIONKA }}>{p.tekst}</Text>
    </View>
  );
}

export function ZycieKlubu({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const [zakl, setZakl] = useState<Zakl>("dzis");
  const [rozwin, setRozwin] = useState<string | null>(null);
  const [wersja, setWersja] = useState(0);
  const m = useMemo(() => migawkaZycia(s, s.mojKlub), [s, s.licznikDni, wersja]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!m) return <PustyStan ikona={em("osoby")} tytul="Brak danych o klubie" />;
  const st0 = stanZycia(s);
  const imie = (id: string) => { const o = m.osoby.find((x) => x.id === id); return o ? `${imieINazwisko(o)}` : id; };
  const zarzadL = m.osoby.filter((o) => o.grupa === "zarzad").length;
  const kafle = [
    { etykieta: "Ludzie", wartosc: m.osoby.length, pod: `w tym zarząd: ${zarzadL}` },
    { etykieta: "Atmosfera", wartosc: `${m.atmosfera}/100`, kolor: m.atmosfera >= 60 ? K.zielony : m.atmosfera <= 40 ? K.czerwony : K.tekst },
    { etykieta: "Konflikty", wartosc: m.relacje.filter((r) => r.typ === "konflikt").length, kolor: m.relacje.some((r) => r.typ === "konflikt") ? K.czerwony : K.tekst },
  ];

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 40 }}>
      <View style={{ paddingHorizontal: 12, paddingTop: 10 }}>
        <Text style={st.maly}>{NAZWA_SZCZEBLA[m.szczebel as keyof typeof NAZWA_SZCZEBLA] ?? m.szczebel} · {dataSlownie(`${m.data.getFullYear()}-${m.data.getMonth() + 1}-${m.data.getDate()}`)}{st0.kadencja ? ` · kadencja zarządu nr ${st0.kadencja}` : ""}</Text>
        <SiatkaKafli kafle={kafle} styl={{ marginTop: 8 }} />
      </View>
      <Zakladki opcje={[["dzis", "Dziś"], ["ludzie", "Ludzie"], ["relacje", "Relacje"], ["terminy", "Terminy"], ["pamiec", "Pamięć"]]} wartosc={zakl} na={setZakl} />

      {zakl === "dzis" && <>
        {m.decyzje.length > 0 && (
          <Sekcja tytul="Do decyzji" ikona={em("pinezka")} akcent={M.akcent} styl={{ borderColor: akcentA(0.55), borderWidth: 1 }}>
            {m.decyzje.map((d, i) => {
              const dni = Math.max(0, d.termin - (s.licznikDni ?? 0));
              return (
                <View key={d.id} style={{ paddingTop: i ? 12 : 4, borderTopWidth: i ? 1 : 0, borderTopColor: K.linia, marginTop: i ? 8 : 0 }}>
                  <View style={[st.wiersz, { alignItems: "flex-start", gap: 10 }]}>
                    <View style={{ width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center", backgroundColor: akcentA(0.14), borderWidth: 1, borderColor: akcentA(0.5) }}>
                      <Ikona nazwa={d.ikona} rozmiar={18} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[st.tekst, { fontWeight: "800", fontSize: 15, lineHeight: 20 }]}>{d.tytul}</Text>
                      <Text style={{ color: dni <= 1 ? K.czerwony : K.szary, fontSize: 11.5, marginTop: 2, fontFamily: CZCIONKA }}>{dni <= 0 ? "ostatni dzień na decyzję" : `na decyzję: ${dni} ${dni === 1 ? "dzień" : "dni"}`}</Text>
                    </View>
                  </View>
                  <Text style={[st.maly, { marginTop: 8, color: "#c3d0df", fontSize: 13, lineHeight: 19 }]}>{d.tekst}</Text>
                  <View style={{ gap: 6, marginTop: 10 }}>
                    {d.opcje.map((o) => {
                      const dom = o.id === d.domyslna;
                      return (
                        <Pressable key={o.id} accessibilityRole="button" onPress={() => { info(odpowiedzZycia(s, d.id, o.id)); setWersja((v) => v + 1); odswiez(); }}
                          style={({ pressed }) => [st.przyciskMaly, { borderColor: dom ? akcentA(0.35) : akcentA(0.7), marginBottom: 0, minHeight: 44, justifyContent: "center", alignItems: "flex-start", opacity: pressed ? 0.75 : 1 }]}>
                          <Text style={[st.przyciskMalyTekst, { color: M.akcent, fontSize: 13.5, textAlign: "left" }]}>› {o.etykieta}</Text>
                          {o.opis || dom ? <Text style={[st.maly, { fontSize: 11.5, marginTop: 2, color: K.szary }]}>{[o.opis, dom ? "wariant domyślny, gdy nie odpowiesz" : ""].filter(Boolean).join(" · ")}</Text> : null}
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              );
            })}
          </Sekcja>
        )}
        <Sekcja tytul="Sprawy dnia" ikona={em("schowek")}>
          {m.sprawy.length ? m.sprawy.map((p, i) => <WierszSprawy key={i} p={p} />) : <PustyStan maly ikona={em("dom")} tytul="Spokojny dzień w klubie" />}
        </Sekcja>
        {st0.dziennik.length > 1 && (
          <Sekcja tytul="Ostatnie dni" ikona={em("kalendarz")}>
            {st0.dziennik.slice(1, 8).filter((d) => d.t).map((d) => (
              <View key={d.d} style={{ paddingVertical: 6, borderTopWidth: 1, borderTopColor: K.linia }}>
                <Text style={{ color: K.szary, fontSize: 11, fontFamily: CZCIONKA }}>{dataSlownie(d.data)}</Text>
                <Text style={{ color: "#d4dfeb", fontSize: 12.5, lineHeight: 18, fontFamily: CZCIONKA }}>{d.t}</Text>
              </View>
            ))}
          </Sekcja>
        )}
      </>}

      {zakl === "ludzie" && GRUPY.map(([g, tytul, ik]) => {
        const lista = m.osoby.filter((o) => o.grupa === g);
        if (!lista.length) return null;
        return (
          <Sekcja key={g} tytul={`${tytul} (${lista.length})`} ikona={em(ik)}>
            {lista.map((o) => {
              const otw = rozwin === o.id;
              return (
                <View key={o.id}>
                  <WierszKarta onPress={() => setRozwin(otw ? null : o.id)} wyrozniony={otw} lewy={<Portret o={o} s={s} />}
                    tytul={`${imieINazwisko(o)}`} meta={`${o.funkcja} · ${o.wiek} l.${o.zawod ? ` · ${o.zawod}` : ""}`}
                    prawy={o.sympatia != null ? <View style={{ alignItems: "flex-end" }}><Ikona nazwa="serce" rozmiar={14} kolor={kolorSympatii(o.sympatia)} /><Text style={{ color: kolorSympatii(o.sympatia), fontSize: 12, fontWeight: "800", fontFamily: CZCIONKA }}>{o.sympatia}</Text></View> : undefined} />
                  {otw && (
                    <View style={{ paddingHorizontal: 12, paddingVertical: 8, marginTop: 2, borderRadius: 10, backgroundColor: "rgba(255,255,255,0.03)" }}>
                      <Text style={{ color: K.tekst, fontSize: 12.5, lineHeight: 18, fontFamily: CZCIONKA }}>Charakter: {o.charakter.cechy.join(", ")}.</Text>
                      <Text style={{ color: K.szary, fontSize: 12.5, lineHeight: 18, fontFamily: CZCIONKA }}>Konik: {o.charakter.konik}. Słabostka: {o.charakter.slabostka}.</Text>
                      <Text style={{ color: K.szary, fontSize: 12, lineHeight: 18, fontFamily: CZCIONKA }}>W klubie mówią: „{o.potocznie}”{o.od ? ` · w klubie od ${o.od}` : ""}{o.sympatia != null ? ` · stosunek do Ciebie: ${o.sympatia}/100` : ""}</Text>
                    </View>
                  )}
                </View>
              );
            })}
          </Sekcja>
        );
      })}

      {zakl === "relacje" && (
        <Sekcja tytul="Kto z kim" ikona={em("osoby")}>
          {m.relacje.slice(0, 24).map((r) => (
            <View key={`${r.a}|${r.b}`} style={{ paddingVertical: 7, borderTopWidth: 1, borderTopColor: K.linia }}>
              <View style={[st.wiersz, { gap: 8 }]}>
                <Text style={{ flex: 1, color: K.tekst, fontSize: 13, fontWeight: "700", fontFamily: CZCIONKA }} numberOfLines={1}>{imie(r.a)} — {imie(r.b)}</Text>
                <Text style={{ color: KOLOR_REL[r.typ], fontSize: 12, fontWeight: "800", fontFamily: CZCIONKA }}>{NAZWA_RELACJI[r.typ]}</Text>
              </View>
              <Text style={{ color: K.szary, fontSize: 12, fontFamily: CZCIONKA }}>{r.powod}</Text>
            </View>
          ))}
        </Sekcja>
      )}

      {zakl === "terminy" && (
        <Sekcja tytul="Kalendarz klubu" ikona={em("kalendarz")}>
          {m.kalendarz.length ? m.kalendarz.map((w) => (
            <View key={`${w.data}|${w.kod}`} style={[st.wiersz, { alignItems: "flex-start", gap: 10, paddingVertical: 8, borderTopWidth: 1, borderTopColor: K.linia }]}>
              <View style={{ width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: w.waga >= 3 ? akcentA(0.16) : "rgba(255,255,255,0.05)" }}>
                <Ikona nazwa={w.ikona} rozmiar={17} kolor={w.waga >= 3 ? M.akcent : "#b9c8da"} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: K.szary, fontSize: 11, fontFamily: CZCIONKA }}>{dataSlownie(w.data)}</Text>
                <Text style={{ color: K.tekst, fontSize: 13.5, fontWeight: "800", fontFamily: CZCIONKA }}>{w.tytul}</Text>
                <Text style={{ color: "#c3d0df", fontSize: 12.5, lineHeight: 18, fontFamily: CZCIONKA }}>{w.opis}</Text>
              </View>
            </View>
          )) : <PustyStan maly ikona={em("kalendarz")} tytul="Nic zaplanowanego" />}
        </Sekcja>
      )}

      {zakl === "pamiec" && (
        <Sekcja tytul="Pamięć klubu — Twoje decyzje" ikona={em("ksiazka")}>
          {m.pamiec.length ? m.pamiec.slice(0, 30).map((p, i) => (
            <View key={i} style={{ paddingVertical: 7, borderTopWidth: 1, borderTopColor: K.linia }}>
              <Text style={{ color: K.szary, fontSize: 11, fontFamily: CZCIONKA }}>Sezon {p.sezon}/{String((p.sezon + 1) % 100).padStart(2, "0")}{p.domyslna ? " · bez odpowiedzi (wariant domyślny)" : ""}</Text>
              <Text style={{ color: K.tekst, fontSize: 13, fontWeight: "800", fontFamily: CZCIONKA }}>{p.tytul}: {p.etykieta}</Text>
              <Text style={{ color: "#c3d0df", fontSize: 12.5, lineHeight: 18, fontFamily: CZCIONKA }}>{p.skutek}</Text>
            </View>
          )) : <PustyStan maly ikona={em("ksiazka")} tytul="Jeszcze żadnych decyzji" podpowiedz="Sprawy klubu do rozstrzygnięcia pojawią się w wiadomościach i na karcie „Dziś”." />}
        </Sekcja>
      )}
    </ScrollView>
  );
}
