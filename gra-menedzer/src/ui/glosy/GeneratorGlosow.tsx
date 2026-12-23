// Ekran „Głosy” (Więcej → Głosy, ładowany leniwie): pobranie polskich głosów gry (pasek postępu, offline), włącznik,
// GENERATOR GŁOSÓW — podgląd losowej osoby z gry, suwaki (płeć, wiek, wysokość, barwa, tempo, chrypka, akcent),
// „Posłuchaj”, przypisanie własnego głosu trenerowi gracza (zapis w stanie gry) i próbki ról (komentator, spiker…).
import { useEffect, useMemo, useState } from "react";
import { Platform, Pressable, ScrollView, Text, View } from "react-native";
import type { StanGry } from "../../engine/types";
import { CZCIONKA, K, st } from "../styl";
import { TekstZIkona } from "../Ikona";
import { odlegloscGlosow, profilGlosu, type Akcent, type Emocje, type ProfilGlosu, type RolaGlosu, type WlasnyGlos } from "./generator";
import { glosyAktywne, glosyObslugiwane, glosyPobrane, glosyWlaczone, manifestPobranych, silnikGlosow, subskrybujGlosy, ustawGlosyWlaczone, ustawWlasnyGlos, zarejestrujGlosyZeStanu } from "./stan";
import { parametryWebSpeech } from "./generator";
import { odm } from "../../engine/losuj";
import { dnaTreneraGracza } from "../wiekOsoby";

const AKCENTY: [Akcent, string][] = [["ogolnopolski", "ogólnopolski"], ["krakowsko-poznanski", "krakowsko-poznański"], ["slaski", "śląski"], ["podhalanski", "podhalański"], ["kresowy", "kresowy"], ["kaszubski", "kaszubski"], ["mazowiecki-gwarowy", "mazowiecki (gwara)"]];
const NAZWA_ROLI: Record<RolaGlosu, string> = { zawodnik: "zawodnik", trener: "trener", komentator: "komentator", spiker: "spiker stadionowy", dziennikarz: "dziennikarz", prezes: "prezes klubu", sztab: "członek sztabu", kibic: "kibic", kibice: "kibice", sedzia: "sędzia", tlumacz: "tłumacz", narrator: "lektor", agent: "agent", inna: "osoba" };
const ZDANIA: Record<RolaGlosu, string> = {
  trener: "Panowie, spokojnie. Gramy swoje, w drugiej połowie przyjdą okazje.", zawodnik: "Cieszę się z bramki, ale najważniejsze są trzy punkty dla drużyny.",
  komentator: "Strzał! Gol! Jest dwa do jednego w czterdziestej piątej minucie!", spiker: "Bramkę zdobył zawodnik z numerem dziewięć!",
  dziennikarz: "Trenerze, jak ocenia pan postawę zespołu w drugiej połowie?", prezes: "Zarząd liczy na awans, ale budżet mamy taki, jaki mamy.",
  sztab: "Uraz mięśnia dwugłowego, przerwa potrwa około trzech tygodni.", kibic: "Takiego meczu dawno tu nie widziałem!", kibice: "Jazda, jazda, biała gwiazda!",
  sedzia: "Panowie, jeszcze jedno takie wejście i będzie kartka.", tlumacz: "Zawodnik mówi, że czuje się tu bardzo dobrze.", narrator: "Witamy w podsumowaniu sezonu.", agent: "Mamy ofertę z zagranicy, warto porozmawiać.", inna: "Dzień dobry.",
};
const EMOCJE_ROLI: Partial<Record<RolaGlosu, Emocje>> = { komentator: { emocje: 1 }, spiker: { emocje: 0.6 }, kibice: { emocje: 0.7 } };

function posluchaj(profil: ProfilGlosu, rola: RolaGlosu, tekst: string, e: Emocje = {}) {
  if (glosyAktywne()) { void silnikGlosow().then((m) => { if (!m.mowNeuronowo(tekst, rola, profil, { ...e, przerwij: true })) systemowo(); }); return; }
  systemowo();
  function systemowo() {
    try {
      const w = parametryWebSpeech(profil, rola, e); const u = new SpeechSynthesisUtterance(tekst);
      u.lang = "pl-PL"; u.pitch = w.pitch; u.rate = w.rate; window.speechSynthesis.cancel(); window.speechSynthesis.speak(u);
    } catch { /* brak syntezy */ }
  }
}

const KROK = { width: 44, height: 44, borderRadius: 22, alignItems: "center" as const, justifyContent: "center" as const, backgroundColor: K.karta2, borderWidth: 1, borderColor: K.liniaMocna };
const KROK_T = { color: K.tekst, fontSize: 20, fontWeight: "900" as const, marginTop: -2 };
function Suwak({ et, v, od, do: dd, krok, f, opis }: { et: string; v: number; od: number; do: number; krok: number; f: (x: number) => void; opis?: string }) {
  const n = Math.round((dd - od) / krok) + 1;
  return (
    <View style={{ marginTop: 10 }}>
      <View style={st.wiersz}><Text style={[st.maly, { flex: 1 }]}>{et}</Text><Text style={[st.maly, { color: K.tekst }]}>{opis ?? v.toFixed(2)}</Text></View>
      {/* suwak krokowy: „−” / „+” 44 px po bokach, pasek pokazuje wartość (segmenty były celami 27×22 px) */}
      <View style={[st.wiersz, { gap: 6, marginTop: 2 }]}>
        <Pressable onPress={() => f(+Math.max(od, v - krok).toFixed(3))} accessibilityRole="button" accessibilityLabel={`${et}: mniej`} style={KROK}><Text style={KROK_T}>−</Text></Pressable>
        <View accessibilityRole="adjustable" accessibilityLabel={`${et}: ${opis ?? v.toFixed(2)}`} style={[st.wiersz, { gap: 3, flex: 1 }]}>
          {Array.from({ length: n }, (_, i) => { const x = od + i * krok; const akt = x <= v + 1e-6; return (
            <View key={i} style={{ flex: 1, height: 22, borderRadius: 4, backgroundColor: akt ? K.akcent : "rgba(255,255,255,0.13)" }} />
          ); })}
        </View>
        <Pressable onPress={() => f(+Math.min(dd, v + krok).toFixed(3))} accessibilityRole="button" accessibilityLabel={`${et}: więcej`} style={KROK}><Text style={KROK_T}>+</Text></Pressable>
      </View>
    </View>
  );
}
function Chip({ et, akt, f }: { et: string; akt?: boolean; f: () => void }) {
  return (
    <Pressable onPress={f} accessibilityRole="button" style={[st.chip, { paddingVertical: 6, paddingHorizontal: 11 }, akt && st.chipAktywny]}>
      <TekstZIkona tekst={et} styl={{ color: akt ? K.naZlocie : K.tekst, fontSize: 12.5, fontWeight: akt ? "800" : "500", fontFamily: CZCIONKA }} kolorIkony={akt ? K.naZlocie : undefined} />
    </Pressable>
  );
}
const opisProfilu = (p: ProfilGlosu) => `${NAZWA_ROLI[p.rola]}, ${p.plec === "K" ? "kobieta" : "mężczyzna"}, ${p.wiek} l. · wysokość ${Math.round(p.f0)} Hz · barwa ×${p.formant.toFixed(2)} · tempo ×${p.tempo.toFixed(2)} · chrypka ${Math.round(p.chrypka * 100)}% · oddech ${Math.round(p.oddech * 100)}% · nosowość ${Math.round(p.nosowosc * 100)}% · akcent ${AKCENTY.find((a) => a[0] === p.akcent)?.[1]}`;

export function GeneratorGlosow({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const [, setT] = useState(0);
  const [postep, setPostep] = useState<{ z: number; r: number } | null>(null);
  const [blad, setBlad] = useState<string | null>(null);
  const [ziarno, setZiarno] = useState(() => (Math.random() * 1e9) | 0);
  const [rolaLos, setRolaLos] = useState<RolaGlosu>("zawodnik");
  const [w, setW] = useState<WlasnyGlos>(() => (s.glosTrenera as WlasnyGlos | undefined) ?? { plec: "M", wiek: 45, wysokosc: 0, barwa: 0, tempo: 0, chrypka: 0.2, akcent: "ogolnopolski" });
  useEffect(() => subskrybujGlosy(() => setT((x) => x + 1)), []);
  useEffect(() => { zarejestrujGlosyZeStanu(s as never); }, [s]);
  const losowa = useMemo(() => profilGlosu(rolaLos, { kto: `podglad-${ziarno}`, dna: ziarno >>> 0 }), [rolaLos, ziarno]);
  const wlasny = useMemo(() => profilGlosu("trener", { kto: s.trener, dna: dnaTreneraGracza(s), wlasny: w }), [w, s.trener, s.trenerDna]);
  const zDna = useMemo(() => profilGlosu("trener", { kto: s.trener, dna: dnaTreneraGracza(s) }), [s.trener, s.trenerDna]);
  if (Platform.OS !== "web") return null;
  const man = manifestPobranych();
  const obsl = glosyObslugiwane();
  const ustaw = (z: Partial<WlasnyGlos>) => setW((x) => ({ ...x, ...z }));
  const pobierz = () => {
    setBlad(null); setPostep({ z: 0, r: 1 });
    void silnikGlosow().then((m) => m.pobierzGlosy((z, r) => setPostep({ z, r }))).then(() => { setPostep(null); void silnikGlosow().then((m) => m.rozgrzej()); }).catch((e) => { setPostep(null); setBlad(e instanceof Error ? e.message : "Nie udało się pobrać głosów."); });
  };
  const przypisany = !!s.glosTrenera;
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 40 }}>
      <View style={st.karta}>
        <Text style={st.naglowek}>🎙 Głosy gry</Text>
        <Text style={st.maly}>Naturalne polskie głosy dla wszystkich postaci: komentatora, spikera, dziennikarzy, zawodników, trenerów, prezesów, sztabu i kibiców. Każda osoba ma własny, stały głos. Po pobraniu działają bez internetu.</Text>
        {!obsl && <Text style={[st.maly, { marginTop: 8, color: K.czerwony ?? "#ff6b6b" }]}>Ta przeglądarka nie obsługuje głosów gry — postacie mówią głosem systemowym (też z indywidualną wysokością i tempem).</Text>}
        {obsl && !man && !postep && (
          <Pressable onPress={pobierz} style={[st.przyciskMaly, { marginTop: 10, alignSelf: "flex-start" }]}><TekstZIkona tekst="⬇ Pobierz głosy gry — 45 MB" styl={st.przyciskMalyTekst} /></Pressable>
        )}
        {postep && (
          <View style={{ marginTop: 10 }}>
            <View style={{ height: 10, borderRadius: 5, backgroundColor: "rgba(255,255,255,0.12)", overflow: "hidden" }}><View style={{ width: `${Math.round((100 * postep.z) / Math.max(1, postep.r))}%`, height: 10, backgroundColor: K.akcent }} /></View>
            <Text style={[st.maly, { marginTop: 4 }]}>Pobieranie… {(postep.z / 1048576).toFixed(1)} z {(postep.r / 1048576).toFixed(1)} MB</Text>
          </View>
        )}
        {blad && <Text style={[st.maly, { marginTop: 6, color: "#ff8a80" }]}>{blad}</Text>}
        {man && (
          <View style={[st.wiersz, { gap: 6, marginTop: 10, flexWrap: "wrap" }]}>
            <Chip et={glosyWlaczone() ? "Głosy gry: włączone" : "Głosy gry: wyłączone"} akt={glosyWlaczone()} f={() => ustawGlosyWlaczone(!glosyWlaczone())} />
            <Chip et={`Usuń (${(man.rozmiar / 1048576).toFixed(0)} MB)`} f={() => { void silnikGlosow().then((m) => m.usunGlosy()); }} />
          </View>
        )}
      </View>

      <View style={st.karta}>
        <Text style={st.naglowek}>🎲 Generator głosów — losowa osoba</Text>
        <View style={[st.wiersz, { gap: 6, flexWrap: "wrap" }]}>
          {(["zawodnik", "trener", "dziennikarz", "prezes", "sztab", "kibic", "sedzia"] as RolaGlosu[]).map((r) => <Chip key={r} et={NAZWA_ROLI[r]} akt={rolaLos === r} f={() => setRolaLos(r)} />)}
        </View>
        <Text style={[st.maly, { marginTop: 8 }]}>{opisProfilu(losowa)}</Text>
        <View style={[st.wiersz, { gap: 8, marginTop: 10 }]}>
          <Pressable onPress={() => setZiarno((Math.random() * 1e9) | 0)} style={st.przyciskMaly}><TekstZIkona tekst="🎲 Losuj osobę" styl={st.przyciskMalyTekst} /></Pressable>
          <Pressable onPress={() => posluchaj(losowa, rolaLos, ZDANIA[rolaLos])} style={st.przyciskMaly}><TekstZIkona tekst="▶ Posłuchaj" styl={st.przyciskMalyTekst} /></Pressable>
        </View>
      </View>

      <View style={st.karta}>
        <Text style={st.naglowek}>🧑‍💼 Twój głos trenera</Text>
        <Text style={st.maly}>{przypisany ? "Trener mówi głosem ustawionym poniżej." : "Teraz trener mówi głosem wynikającym z jego wyglądu (DNA)."} {s.trener}</Text>
        <View style={[st.wiersz, { gap: 6, marginTop: 8 }]}>
          <Chip et="Mężczyzna" akt={w.plec === "M"} f={() => ustaw({ plec: "M" })} />
          <Chip et="Kobieta" akt={w.plec === "K"} f={() => ustaw({ plec: "K" })} />
        </View>
        <Suwak et="Wiek" v={w.wiek} od={18} do={80} krok={4} f={(x) => ustaw({ wiek: Math.round(x) })} opis={odm(w.wiek, "rok", "lata", "lat")} />
        <Suwak et="Wysokość" v={w.wysokosc} od={-1} do={1} krok={0.2} f={(x) => ustaw({ wysokosc: x })} opis={w.wysokosc < -0.3 ? "niski" : w.wysokosc > 0.3 ? "wysoki" : "średni"} />
        <Suwak et="Barwa" v={w.barwa} od={-1} do={1} krok={0.2} f={(x) => ustaw({ barwa: x })} opis={w.barwa < -0.3 ? "ciemna, pełna" : w.barwa > 0.3 ? "jasna" : "neutralna"} />
        <Suwak et="Tempo" v={w.tempo} od={-1} do={1} krok={0.2} f={(x) => ustaw({ tempo: x })} opis={w.tempo < -0.3 ? "wolne" : w.tempo > 0.3 ? "szybkie" : "zwykłe"} />
        <Suwak et="Chrypka" v={w.chrypka} od={0} do={1} krok={0.1} f={(x) => ustaw({ chrypka: x })} opis={`${Math.round(w.chrypka * 100)}%`} />
        <Text style={[st.maly, { marginTop: 10 }]}>Akcent</Text>
        <View style={[st.wiersz, { gap: 6, marginTop: 5, flexWrap: "wrap" }]}>
          {AKCENTY.map(([a, et]) => <Chip key={a} et={et} akt={(w.akcent ?? "ogolnopolski") === a} f={() => ustaw({ akcent: a })} />)}
        </View>
        <Text style={[st.maly, { marginTop: 8 }]}>{opisProfilu(wlasny)} · różnica od głosu z DNA: {odlegloscGlosow(wlasny, zDna).toFixed(1)}</Text>
        <View style={[st.wiersz, { gap: 8, marginTop: 10, flexWrap: "wrap" }]}>
          <Pressable onPress={() => posluchaj(wlasny, "trener", ZDANIA.trener)} style={st.przyciskMaly}><TekstZIkona tekst="▶ Posłuchaj" styl={st.przyciskMalyTekst} /></Pressable>
          <Pressable onPress={() => posluchaj(wlasny, "trener", "Co to było?! Tak się nie gra! Chcę widzieć walkę!", { emocje: 0.9 })} style={st.przyciskMaly}><TekstZIkona tekst="▶ Ochrzan w szatni" styl={st.przyciskMalyTekst} /></Pressable>
          <Pressable onPress={() => { s.glosTrenera = { ...w }; ustawWlasnyGlos(s.trener, s.glosTrenera as WlasnyGlos); odswiez(); }} style={[st.przyciskMaly, przypisany && { borderColor: K.akcent }]}><TekstZIkona tekst={`✓ Przypisz trenerowi`} styl={st.przyciskMalyTekst} /></Pressable>
          {przypisany && <Pressable onPress={() => { delete s.glosTrenera; ustawWlasnyGlos(s.trener, undefined); odswiez(); }} style={st.przyciskMaly}><Text style={st.przyciskMalyTekst}>↺ Głos z DNA</Text></Pressable>}
        </View>
      </View>

      <View style={st.karta}>
        <Text style={st.naglowek}>📣 Charakter ról</Text>
        <Text style={st.maly}>Komentator ożywia się przy golu, spiker mówi przez nagłośnienie z pogłosem trybun, dziennikarz — neutralnie, kibice — chórem.</Text>
        <View style={[st.wiersz, { gap: 6, marginTop: 8, flexWrap: "wrap" }]}>
          {(["komentator", "spiker", "dziennikarz", "kibice", "prezes"] as RolaGlosu[]).map((r) => (
            <Chip key={r} et={`▶ ${NAZWA_ROLI[r]}`} f={() => posluchaj(profilGlosu(r, { kto: r === "dziennikarz" ? "Redakcja sportowa" : r }), r, ZDANIA[r], EMOCJE_ROLI[r])} />
          ))}
        </View>
      </View>
    </ScrollView>
  );
}
