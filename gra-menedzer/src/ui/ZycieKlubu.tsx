// Ekran „Życie klubu” (Więcej → Klub): ludzie klubu z portretami z DNA, ich relacje, sprawy dnia, kalendarz klubu
// (walne, wybory, jubileusz, kontrola licencyjna, dotacje…), decyzje do podjęcia i pamięć decyzji trenera.
// Dane: engine/generatorZyciaKlubu (deterministycznie z DNA; stan w zapisie tylko dla klubu gracza).
import { useMemo, useState } from "react";
import { Alert, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { dataSlownie, migawkaZycia, NAZWA_KAT, NAZWA_RELACJI, NAZWA_SZCZEBLA, odpowiedzZycia, stanZycia, terminyZdarzen } from "../engine/generatorZyciaKlubu";
import type { GrupaOsob, KatZd, OsobaKlubu, SprawaDnia, Ustroj, WpisKroniki } from "../engine/generatorZyciaKlubu";
import type { RolaOsoby } from "../engine/dna";
import type { StanGry } from "../engine/types";
import { EMOJI, Ikona } from "./Ikona";
import { PustyStan, Sekcja, SiatkaKafli, WierszDanych, WierszKarta, Zakladki } from "./komponenty";
import { akcentA, M } from "./motyw";
import { CZCIONKA, K, st } from "./styl";
import { Twarz, TwarzSztabu } from "./Twarz";
import { imieINazwisko } from "../engine/odmiana";
import { komunikat } from "./okna";

type Zakl = "dzis" | "kronika" | "klub" | "ludzie" | "terminy";
const info = (t: string) => komunikat(t, "Decyzja podjęta"); // okno w stylu gry (ui/okna)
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

const MIES = ["styczeń", "luty", "marzec", "kwiecień", "maj", "czerwiec", "lipiec", "sierpień", "wrzesień", "październik", "listopad", "grudzień"];
const kolorMier = (v: number) => (v >= 62 ? K.zielony : v <= 38 ? K.czerwony : K.tekst);
const slowoMier = (v: number) => (v >= 75 ? "bardzo dobre" : v >= 62 ? "dobre" : v > 38 ? "poprawne" : v > 25 ? "napięte" : "złe");
const NAZWA_WL: Record<Ustroj["wlasciciel"], string> = { czlonkowie: "członkowie stowarzyszenia", miasto: "samorząd (100% udziałów/akcji)", prywatny: "właściciel prywatny", akcjonariusze: "akcjonariusze" };

/** Wiersz kroniki sezonu (zdarzenie, decyzja albo termin kalendarza klubu). */
function WierszKroniki({ w }: { w: WpisKroniki }) {
  const wyr = w.waga >= 3 || w.decyzja;
  return (
    <View style={[st.wiersz, { alignItems: "flex-start", gap: 10, paddingVertical: 7, borderTopWidth: 1, borderTopColor: K.linia }]}>
      <View style={{ width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center", backgroundColor: wyr ? akcentA(0.14) : "rgba(255,255,255,0.05)" }}>
        <Ikona nazwa={w.ikona} rozmiar={16} kolor={wyr ? M.akcent : "#b9c8da"} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: K.szary, fontSize: 11, fontFamily: CZCIONKA }}>{dataSlownie(w.data)} · {NAZWA_KAT[w.kat as KatZd] ?? (w.kat === "decyzja" ? "Twoja decyzja" : w.kat === "kalendarz" ? "kalendarz klubu" : w.kat)}{w.decyzja ? " · decyzja" : ""}</Text>
        <Text style={{ color: wyr ? K.tekst : "#d4dfeb", fontSize: 13, lineHeight: 19, fontWeight: wyr ? "700" : "400", fontFamily: CZCIONKA }}>{w.tekst}</Text>
      </View>
    </View>
  );
}

function Chipy<T extends string>({ opcje, wart, na }: { opcje: [T, string][]; wart: T; na: (v: T) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: 12, marginTop: 10 }}>
      {opcje.map(([v, et]) => {
        const akt = v === wart;
        return (
          <Pressable key={v} accessibilityRole="button" accessibilityState={{ selected: akt }} onPress={() => na(v)} style={[st.chip, akt && st.chipAktywny, { minHeight: 34, paddingVertical: 5, paddingHorizontal: 11 }]}>
            <Text style={[{ color: K.tekst, fontSize: 12.5, fontWeight: "700", fontFamily: CZCIONKA }, akt && st.chipTekstAktywny]}>{et}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function ZycieKlubu({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const [zakl, setZakl] = useState<Zakl>("dzis");
  const [rozwin, setRozwin] = useState<string | null>(null);
  const [wersja, setWersja] = useState(0);
  const [kat, setKat] = useState<string>("wszystko");
  const [ile, setIle] = useState(60);
  const m = useMemo(() => migawkaZycia(s, s.mojKlub), [s, s.licznikDni, wersja]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!m) return <PustyStan ikona={em("osoby")} tytul="Brak danych o klubie" />;
  const st0 = stanZycia(s);
  const imie = (id: string) => { const o = m.osoby.find((x) => x.id === id); return o ? `${imieINazwisko(o)}` : id; };
  const zarzadL = m.osoby.filter((o) => o.grupa === "zarzad").length;
  const dzienNr = s.licznikDni ?? 0;
  const wydarzeniaDnia = m.kronika.filter((w) => w.d === dzienNr && !w.decyzja);
  const sezonKr = m.kronika.filter((w) => w.sezon === s.sezon);
  const katObecne = [...new Set(sezonKr.map((w) => w.kat))];
  const kronikaF = (kat === "wszystko" ? m.kronika : kat === "wazne" ? m.kronika.filter((w) => w.waga >= 3 || w.decyzja) : m.kronika.filter((w) => w.kat === kat));
  const plan = terminyZdarzen(s, s.sezon, s.sezon + 1).filter((w) => w.data.getTime() >= m.data.getTime() - 3600e3).sort((a, b) => a.data.getTime() - b.data.getTime()).slice(0, 12);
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
      <Zakladki opcje={[["dzis", "Dziś"], ["kronika", "Kronika"], ["klub", "Klub"], ["ludzie", "Ludzie"], ["terminy", "Terminy"]]} wartosc={zakl} na={setZakl} />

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
        {wydarzeniaDnia.length > 0 && (
          <Sekcja tytul="Dziś w klubie" ikona={em("gwiazda")}>
            {wydarzeniaDnia.map((w, i) => <WierszKroniki key={`${w.kod}|${i}`} w={w} />)}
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

      {zakl === "ludzie" && m.relacje.length > 0 && (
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
      {zakl === "terminy" && plan.length > 0 && (
        <Sekcja tytul="Stałe daty i sprawy w toku" ikona={em("pinezka")}>
          {plan.map((w, i) => (
            <View key={`${w.tekst}|${i}`} style={{ paddingVertical: 7, borderTopWidth: i ? 1 : 0, borderTopColor: K.linia }}>
              <Text style={{ color: K.szary, fontSize: 11, fontFamily: CZCIONKA }}>{w.data.getDate()} {MIES[w.data.getMonth()]} {w.data.getFullYear()}</Text>
              <Text style={{ color: w.waga >= 3 ? K.tekst : "#d4dfeb", fontSize: 13, fontWeight: w.waga >= 3 ? "800" : "600", fontFamily: CZCIONKA }}>{w.ikona} {w.tekst}</Text>
            </View>
          ))}
        </Sekcja>
      )}

      {zakl === "kronika" && <>
        <Chipy opcje={[["wszystko", "Wszystko"], ["wazne", "Najważniejsze"], ...katObecne.map((k) => [k, NAZWA_KAT[k as KatZd] ?? (k === "decyzja" ? "decyzje" : k === "kalendarz" ? "kalendarz" : k)] as [string, string])]} wart={kat} na={(v) => { setKat(v); setIle(60); }} />
        <Sekcja tytul={`Kronika sezonu ${s.sezon}/${String((s.sezon + 1) % 100).padStart(2, "0")}`} ikona={em("ksiazka")} prawy={<Text style={st.maly}>{sezonKr.length} wpisów</Text>}>
          {kronikaF.length ? (() => {
            let ost = "";
            return kronikaF.slice(0, ile).map((w, i) => {
              const nag = `${w.data.slice(0, 7)}|${w.sezon}`;
              const pokaz = nag !== ost; ost = nag;
              const [r, mm] = w.data.split("-").map(Number);
              return (
                <View key={`${w.d}|${w.kod}|${i}`}>
                  {pokaz && <Text style={{ color: M.akcent, fontSize: 12, fontWeight: "900", marginTop: i ? 12 : 2, marginBottom: 2, textTransform: "uppercase", letterSpacing: 0.6, fontFamily: CZCIONKA }}>{MIES[mm - 1]} {r}{w.sezon !== s.sezon ? " · poprzedni sezon" : ""}</Text>}
                  <WierszKroniki w={w} />
                </View>
              );
            });
          })() : <PustyStan maly ikona={em("ksiazka")} tytul="Kronika jest jeszcze pusta" podpowiedz="Wydarzenia z życia klubu będą tu zapisywane dzień po dniu." />}
          {kronikaF.length > ile && (
            <Pressable accessibilityRole="button" onPress={() => setIle((v) => v + 60)} style={[st.przyciskMaly, { marginTop: 10, minHeight: 40, justifyContent: "center" }]}>
              <Text style={[st.przyciskMalyTekst, { color: M.akcent }]}>Pokaż starsze ({kronikaF.length - ile})</Text>
            </Pressable>
          )}
        </Sekcja>
      </>}

      {zakl === "klub" && <>
        {m.mier && (
          <View style={{ paddingHorizontal: 12, marginTop: 12 }}>
            <SiatkaKafli kafle={[
              { etykieta: "Wizerunek w mieście", wartosc: Math.round(m.mier.wiz), pod: slowoMier(m.mier.wiz), kolor: kolorMier(m.mier.wiz) },
              { etykieta: m.ustroj?.gmina.wies ? "Relacje z gminą" : "Relacje z miastem", wartosc: Math.round(m.mier.gmina), pod: slowoMier(m.mier.gmina), kolor: kolorMier(m.mier.gmina) },
              { etykieta: "Klimat z kibicami", wartosc: Math.round(m.mier.trybuny), pod: slowoMier(m.mier.trybuny), kolor: kolorMier(m.mier.trybuny) },
            ]} />
          </View>
        )}
        {m.ustroj && (
          <Sekcja tytul="Ustrój klubu" ikona={em("teczka")}>
            <WierszDanych pierwszy etyk="Forma prawna" wart={m.ustroj.nazwaFormy} />
            <WierszDanych etyk="Najwyższa władza" wart={m.ustroj.organWlascicielski} />
            <WierszDanych etyk="Kto jest właścicielem" wart={NAZWA_WL[m.ustroj.wlasciciel]} />
            <WierszDanych etyk="Organ kontroli" wart={m.ustroj.rada ? "rada nadzorcza" : m.ustroj.komisjaRewizyjna ? "komisja rewizyjna" : "zgromadzenie wspólników"} />
            <WierszDanych etyk="Rejestr" wart={m.ustroj.rejestr} />
            {m.ustroj.skladki && <WierszDanych etyk="Składki członkowskie" wart="tak" />}
            <WierszDanych etyk="Status OPP (1,5% podatku)" wart={m.ustroj.opp ? "tak" : "nie"} />
            {st0.kadencja ? <WierszDanych etyk="Kadencja zarządu" wart={`nr ${st0.kadencja}`} /> : null}
          </Sekcja>
        )}
        {m.ustroj && (
          <Sekcja tytul={m.ustroj.gmina.wies ? "Gmina" : "Miasto"} ikona={em("dom")}>
            <WierszDanych pierwszy etyk="Mieszkańców" wart={`ok. ${m.ustroj.gmina.tys >= 10 ? Math.round(m.ustroj.gmina.tys) : m.ustroj.gmina.tys.toFixed(1).replace(".", ",")} tys.`} />
            <WierszDanych etyk="Władza wykonawcza" wart={m.ustroj.gmina.wlodarz} />
            <WierszDanych etyk="Organ stanowiący" wart={m.ustroj.gmina.rada} />
            <WierszDanych etyk="Urząd" wart={m.ustroj.gmina.urzad} />
          </Sekcja>
        )}
        {sezonKr.length > 0 && (
          <Sekcja tytul="Sezon w liczbach" ikona={em("wykres")}>
            {katObecne.map((k) => [k, sezonKr.filter((w) => w.kat === k).length] as [string, number]).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, n], i) => (
              <WierszDanych key={k} pierwszy={!i} etyk={NAZWA_KAT[k as KatZd] ?? (k === "decyzja" ? "Twoje decyzje" : k === "kalendarz" ? "kalendarz klubu" : k)} wart={n} />
            ))}
          </Sekcja>
        )}
      </>}

      {zakl === "kronika" && (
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
