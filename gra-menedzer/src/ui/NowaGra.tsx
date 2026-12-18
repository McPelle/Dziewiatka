import { PrzyciskWstecz } from "./PrzyciskWstecz";
import { TekstJednaLinia } from "./TekstJednaLinia";
import { KafelIkony } from "./Ikona";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ActivityIndicator, FlatList, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { SCIEZKI } from "../data/sciezki";
import { sortujGrupy } from "../engine/kolejnoscGrup";
import { sciezkaDlaKlubu } from "../engine/regiony";
import { silaKlubu } from "../engine/swiat";
import { rozpocznijKariereEtapami } from "../engine/sezon";
import { wykonajWKolejce, zbudujSwiatAsync } from "../engine/etapyAsync";
import { TworzeSwiat } from "./TworzeSwiat";
import { ustawTryb, type TrybGry } from "../engine/tryby";
import type { StanGry } from "../engine/types";
import { OcenaOVR } from "./komponenty";
import { Szkielet } from "./ds/komponenty";
import { Herb } from "./Herb";
import { LogoLigi, nazwaLogoSzczebla } from "./LogoLigi";
import Svg, { Path } from "react-native-svg";
import { kontur } from "../data/granice";
import { KreatorKlubu } from "./KreatorKlubu";
import { WyborTrudnosci } from "./trudnosc/WyborTrudnosci";
import { ustawPoziomStart } from "../engine/trudnosc/stan";
import type { PoziomTrudnosci } from "../engine/trudnosc/poziomy";
import { stworzWlasnyKlub } from "../engine/wlasnyKlub";
import { NAZWA_LICENCJI, STROJE_LAWKI, STYLE_PRACY, zastosujMenedzera, type DaneMenedzera } from "../engine/kreatorMenedzera";
import { leniwy } from "./leniwe/leniwy";
// łatka 1.12: kreator menedżera przed wyborem klubu — ten sam komponent co w profilu trenera (ładowany dopiero po wejściu)
const KreatorMenedzera = leniwy(() => import("./trener/KreatorMenedzera").then((m) => m.KreatorMenedzera));
import { cien, CZCIONKA, ikona3D, K, st, szklo3D } from "./styl";
import { nazwaLigi } from "../data/nazwyLigOficjalne";
import { odm } from "../engine/losuj";
import { ChipIkony, KartaWyboru, KrokiKreatora } from "./ds/ekranyGry";
import { TytulSekcji } from "./ds/ekrany";
import { KOL, ODST, TYP, WEB } from "./ds/tokeny";

import { WOJ_GEN } from "../data/wojewodztwaGen";
// Barwy oryginalnych herbów lig (wg szczebla) i województw (wg regionu) — własne, nie kopie logo.
const BARWY_LIGI: [string, string, string][] = [
  ["Ekstraklasa", "#123a22", "#ffce47"], // złoto-zielony premium
  ["Pierwsza Liga", "#263445", "#b9c6d6"], // srebrno-granatowy
  ["Druga Liga", "#2f2214", "#d9a066"], // brązowy
  ["Trzecia Liga", "#123320", "#36d989"], // szmaragdowy
];
const BARWY_WOJ: Record<string, [string, string]> = {
  ...Object.fromEntries(WOJ_GEN.map((w) => [w.etykieta, w.barwy])), // Województwa z generatora (scripts/wojewodztwa) — wojewodztwaGen
  "Małopolskie": ["#9c1b2e", "#ffffff"],
  "Pomorskie": ["#123a63", "#ffd34d"],
  "Zachodniopomorskie": ["#1b4b86", "#e24b4b"],
  "Kujawsko-pomorskie": ["#9c1b1b", "#f0c23a"],
  "Warmińsko-mazurskie": ["#a3172b", "#f2f2f2"],
  "Podlaskie": ["#b3122e", "#f5d36b"],
};
// Oryginalne logo lig (bez generowanych odznak) i kontury województw (prawdziwe granice) zamiast wymyślonych herbów.
const NAZWY_LOGO = ["PKO BP Ekstraklasa", "Betclic 1. Liga", "Betclic 2. Liga", "Betclic 3. Liga"];
const crestLigi = (idx: number, r = 38) => idx === 0
  ? <View style={{ width: r * 3.4, height: r, justifyContent: "center" }}><LogoLigi nazwa={NAZWY_LOGO[0]} poziom={1} rozmiar={r * 0.5} plakietka /></View> // pełne logo PKO BP Ekstraklasy
  : <View style={{ width: r * 1.25, height: r, alignItems: "center", justifyContent: "center" }}><LogoLigi nazwa={NAZWY_LOGO[Math.min(idx, 3)]} poziom={idx + 1} rozmiar={r * 0.7} maxSzer={r * 0.95} plakietka /></View>;
const KLUCZ_WOJ: Record<string, string> = { ...Object.fromEntries(WOJ_GEN.map((w) => [w.etykieta, w.woj])), "Małopolskie": "małopolskie", "Pomorskie": "pomorskie", "Zachodniopomorskie": "zachodniopomorskie", "Kujawsko-pomorskie": "kujawsko-pomorskie", "Warmińsko-mazurskie": "warmińsko-mazurskie", "Podlaskie": "podlaskie" };
// województwo = herb jego wojewódzkiego ZPN (oryginalne logo związku, bez tła)
const crestWoj = (label: string, r = 38) => <View style={{ width: r * 1.15, height: r * 1.15, alignItems: "center", justifyContent: "center" }}><LogoLigi nazwa={`${label} ZPN`} rozmiar={r * 0.8} maxSzer={r * 0.85} plakietka /></View>;

/** Najniższa klasa rozgrywkowa województwa (podlaskie kończy się na klasie A — brak klasy B). */
const najnizsza = (label: string) => WOJ_GEN.find((w) => w.etykieta === label)?.najnizsza ?? (label === "Podlaskie" ? "klasa A" : label === "Śląskie" ? "klasa B / C" : "klasa B");
// ——— Struktura wyboru: ligi krajowe + województwa (IV liga → najniższa klasa) ———
const PREF = (n: string) => n.split(" — ")[0].trim();
const WOJ_LABEL: Record<string, string> = {
  ...Object.fromEntries(WOJ_GEN.map((w) => [w.prefiks, w.etykieta])), // Województwa z generatora (scripts/wojewodztwa) — wojewodztwaGen
  "Małopolska": "Małopolskie", "Pomorskie": "Pomorskie", "Zachodniopomorskie": "Zachodniopomorskie", "Kujawsko-Pomorskie": "Kujawsko-pomorskie",
  "Warmińsko-Mazurskie": "Warmińsko-mazurskie", "Podlaskie": "Podlaskie", "Lubuskie": "Lubuskie", "Opolskie": "Opolskie", "Dolnośląskie": "Dolnośląskie", "Śląskie": "Śląskie",
};
// Województwa (alfabetycznie) → ich ścieżki.
const WOJEWODZTWA = (() => {
  const m: Record<string, { label: string; sciezki: typeof SCIEZKI }> = {};
  for (const s of SCIEZKI) {
    const p = PREF(s.nazwa);
    const label = WOJ_LABEL[p];
    if (!label) continue; // pomijamy „Losowy region”
    (m[label] ??= { label, sciezki: [] as any }).sciezki.push(s);
  }
  return Object.values(m).sort((a, b) => a.label.localeCompare(b.label, "pl"));
})();
// Grupy III ligi (idx 3) — bez losowego regionu.
const TRZECIA_GRUPY = (() => {
  const seen = new Set<string>();
  const out: { nazwa: string; sciezkaId: string }[] = [];
  for (const s of SCIEZKI) {
    if (!WOJ_LABEL[PREF(s.nazwa)]) continue;
    const n = s.ligi[3]?.nazwa;
    if (n && !seen.has(n)) { seen.add(n); out.push({ nazwa: n, sciezkaId: s.id }); }
  }
  return sortujGrupy(out, (g) => g.nazwa);
})();
// Klasyfikacja szczebla regionalnego po nazwie ligi.
function poziomLabel(nazwa: string): string {
  if (/IV liga/i.test(nazwa)) return "IV liga";
  if (/V liga/i.test(nazwa)) return "V liga";
  if (/okręgow/i.test(nazwa)) return "Klasa okręgowa";
  if (/Klasa A/i.test(nazwa)) return "Klasa A";
  if (/Klasa B/i.test(nazwa)) return "Klasa B";
  if (/Klasa C/i.test(nazwa)) return "Klasa C";
  return nazwa;
}
const KOLEJNOSC = ["IV liga", "V liga", "Klasa okręgowa", "Klasa A", "Klasa B", "Klasa C"];
// Dla województwa: szczeble (idx 4..8) → grupy (distinct nazwy).
function szczebleWoj(woj: { sciezki: typeof SCIEZKI }) {
  const seen = new Set<string>();
  const grupy: { label: string; nazwa: string; sciezkaId: string; idx: number }[] = [];
  for (const s of woj.sciezki) {
    for (let idx = 4; idx <= 9; idx++) { // do klasy C (śląskie: poziom 10)
      const n = s.ligi[idx]?.nazwa;
      if (n && !seen.has(n)) { seen.add(n); grupy.push({ label: poziomLabel(n), nazwa: n, sciezkaId: s.id, idx }); }
    }
  }
  // pogrupuj po szczeblu, zachowaj kolejność IV→C
  const poziomy: { label: string; grupy: typeof grupy }[] = [];
  for (const lab of KOLEJNOSC) {
    const g = sortujGrupy(grupy.filter((x) => x.label === lab), (x) => x.nazwa);
    if (g.length) poziomy.push({ label: lab, grupy: g });
  }
  return poziomy;
}

const REPR = SCIEZKI[0]; // dowolna ścieżka ma ligi krajowe (te same kluby)

type Widok =
  | { typ: "root" }
  | { typ: "trzecia" }
  | { typ: "woj"; wi: number }
  | { typ: "wojLevel"; wi: number; label: string; grupy: { nazwa: string; sciezkaId: string; idx: number }[] }
  | { typ: "kluby"; sciezkaId: string; idx: number; tytul: string; powrot: Widok }
  | { typ: "kreator"; sciezkaId: string; idx: number; powrot: Widok }
  | { typ: "budowa" } | { typ: "budowaWoj"; wi: number };

/** Odmiana: 1 grupa, 2–4 grupy, 5+ grup (12–14 grup). */
const grupyTxt = (n: number) => `${n} ${n === 1 ? "grupa" : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? "grupy" : "grup"}`;

/** Trener bez wpisanego nazwiska — losowe polskie imię i nazwisko (zamiast „Trener”). */
const domyslnyTrener = () => { const I = ["Marek", "Tomasz", "Piotr", "Krzysztof", "Andrzej", "Paweł", "Michał", "Jarosław"], N = ["Nowak", "Kowalczyk", "Zieliński", "Wójcik", "Lewandowski", "Kamiński", "Dąbrowski", "Mazur"]; return `${I[Math.floor(Math.random() * I.length)]} ${N[Math.floor(Math.random() * N.length)]}`; };

/** `onKreatorKlubu` — 2.0.0: kreator klubu ma własną belkę i kroki, więc rodzic chowa wtedy belkę „Nowa kariera” (jeden nagłówek). */
/** `daneGotowe` (punkt 35): ekran wyboru ligi pokazuje się od razu po dotknięciu „Nowa kariera”, a dane gry (ui/zapis.ts → wczytajDaneGry)
 *  dociągają się w tle — świat ligi (lista klubów, kreatory) budujemy dopiero, gdy są gotowe; do tego czasu szkielet listy. */
/** Dane gry jeszcze się wczytują (pierwsze sekundy po starcie) — krótki ekran zamiast budowy świata bez danych. */
function CzekaNaDane({ onWstecz, nakladka }: { onWstecz: () => void; nakladka?: boolean }) {
  return (
    <View style={[nakladka ? { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, zIndex: 50, backgroundColor: K.tlo } : st.ekran, { alignItems: "center", justifyContent: "center", padding: 24, gap: 14 }]}>
      <ActivityIndicator color={K.akcent} />
      <Text style={[st.tekst, { textAlign: "center" }]}>Wczytywanie danych gry…</Text>
      <Pressable accessibilityRole="button" onPress={onWstecz} style={{ paddingVertical: 8, paddingHorizontal: 18 }}><Text style={{ color: K.szary, fontWeight: "700" }}>‹ Wstecz</Text></Pressable>
    </View>
  );
}

export function NowaGra({ onStart, onKreatorKlubu, daneGotowe = true }: { onStart: (s: StanGry) => void; onKreatorKlubu?: (aktywny: boolean) => void; daneGotowe?: boolean }) {
  const [trener, setTrener] = useState("");
  const [tryb, setTryb] = useState<TrybGry>("kariera");
  const [ziarno, setZiarno] = useState(0);
  const [trudn, setTrudn] = useState<PoziomTrudnosci>("sredni"); // poziom trudności (#1159)
  const [jedenZapis, setJedenZapis] = useState(false);
  const [widok, setWidok] = useState<Widok>({ typ: "root" });
  const [menedzer, setMenedzer] = useState<DaneMenedzera | null>(null); // łatka 1.12: wynik kreatora menedżera (stosowany po wyborze klubu)
  const [kreatorM, setKreatorM] = useState(false);
  /** Wspólne zakończenie startu (lista klubów i kreator klubu): trener, kreator menedżera, tryb i trudność. */
  const zakonczStart = (sw: StanGry) => {
    if (menedzer) { try { zastosujMenedzera(sw, menedzer); } catch (e) { console.warn(e); sw.trener = `${menedzer.imie} ${menedzer.nazwisko}`; } }
    ustawTryb(sw, tryb); ustawPoziomStart(sw, trudn, { jedenZapis }); // engine/trudnosc (#1159)
    onStart(sw);
  };
  const wKreatorze = widok.typ === "kreator";
  useEffect(() => { onKreatorKlubu?.(wKreatorze); }, [wKreatorze]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => onKreatorKlubu?.(false), []); // eslint-disable-line react-hooks/exhaustive-deps
  const cache = useRef<Map<string, StanGry>>(new Map());
  const wBudowie = useRef<Map<string, Promise<StanGry>>>(new Map());
  const [, setGotowe] = useState(0);
  /** Start kariery w toku (paczka P17): nakładka „Tworzę świat…” nad ekranem, drugi klik nic nie robi. */
  const [startuje, setStartuje] = useState<string | null>(null);

  // Świat ścieżki (paczka P17 — JEDEN SILNIK): budowany kawałkami (engine/etapyAsync → nowaGraEtapami, ten sam kod co nowaGra),
  // więc wątek główny nie staje na 1–2 s. Gotowy świat trafia do pamięci podręcznej; ekrany pokazują do tego czasu „Tworzę świat…”.
  const kluczSwiata = (sciezkaId: string) => sciezkaId + ":" + ziarno;
  const gotowySwiat = (sciezkaId: string) => cache.current.get(kluczSwiata(sciezkaId));
  const swiatAsync = (sciezkaId: string): Promise<StanGry> => {
    const key = kluczSwiata(sciezkaId);
    const jest = cache.current.get(key); if (jest) return Promise.resolve(jest);
    let p = wBudowie.current.get(key);
    if (!p) {
      p = zbudujSwiatAsync(trener || "Trener", SCIEZKI.find((x) => x.id === sciezkaId)!).then((sw) => {
        cache.current.set(key, sw); wBudowie.current.delete(key); setGotowe((x) => x + 1); return sw;
      }, (e) => { wBudowie.current.delete(key); throw e; });
      wBudowie.current.set(key, p);
    }
    return p;
  };
  /** Budowa świata po narysowaniu klatki (ekran z paskiem postępu jest już widoczny). */
  const Buduj = ({ id }: { id: string }) => <PoKlatce zrob={() => { swiatAsync(id).catch((e) => console.warn("budowa świata", e)); }} />;
  /** Start kariery kawałkami (rozpocznijKariereEtapami — ten sam kod co rozpocznijKariere), potem wspólne zakończenie. */
  const startujKariere = async (przygotuj: () => Promise<{ sw: StanGry; klubId: string }>) => {
    if (startuje) return;
    setStartuje("Tworzę świat…");
    try {
      const { sw, klubId } = await przygotuj();
      setStartuje("Przygotowuję start kariery…");
      await wykonajWKolejce(() => rozpocznijKariereEtapami(sw, klubId), { etykieta: "Przygotowuję start kariery…" });
      zakonczStart(sw);
    } catch (e) { console.warn("start kariery", e); setStartuje(null); }
  };
  const otworzKluby = (sciezkaId: string, idx: number, tytul: string, powrot: Widok) => setWidok({ typ: "kluby", sciezkaId, idx, tytul, powrot });
  const wybierz = (sciezkaId0: string, klubId0: string) => startujKariere(async () => {
    // Ścieżka zawsze zgodna z województwem i podokręgiem wybranego klubu (spadki tylko do JEGO grup).
    let sciezkaId = sciezkaId0, klubId = klubId0;
    const stary = await swiatAsync(sciezkaId0);
    const k0 = stary.kluby[klubId0];
    const sc = k0 ? sciezkaDlaKlubu(k0, k0.poziom - 1) : null;
    if (k0 && sc && sc.id !== sciezkaId0) {
      const nowy = await swiatAsync(sc.id);
      const id = Object.values(nowy.kluby).find((x) => x.nazwa === k0.nazwa)?.id;
      if (id) {
        sciezkaId = sc.id; klubId = id;
        // ta sama kadra, którą widziałeś na liście (bez ponownego losowania): kopiujemy zawodników ze świata podglądu
        const nk = nowy.kluby[id];
        if (!nk.wlasny && !(nk as { _kadraZListy?: boolean })._kadraZListy) {
          for (const zid of nk.zawodnicy) delete nowy.zawodnicy[zid];
          nk.zawodnicy = k0.zawodnicy.filter((zid) => stary.zawodnicy[zid]).map((zid) => {
            const nid = `l${zid}`; nowy.zawodnicy[nid] = { ...JSON.parse(JSON.stringify(stary.zawodnicy[zid])), id: nid, klubId: id }; return nid;
          });
          (nk as { _kadraZListy?: boolean })._kadraZListy = true;
        }
      }
    }
    const sw = await swiatAsync(sciezkaId);
    sw.trener = trener.trim() || domyslnyTrener();
    return { sw, klubId };
  });

  // pasek kroku kreatora (pod belką „Nowa kariera”): wstecz 44 px, tytuł kroku, podpis i kropki postępu Liga → Grupa → Klub
  const Pasek = ({ tytul, pod, onBack, krok }: { tytul: string; pod?: string; onBack: () => void; krok?: number }) => (
    <View style={{ paddingBottom: ODST.m, backgroundColor: K.pas, borderBottomWidth: 1, borderBottomColor: K.liniaMocna, ...(WEB ? { backgroundImage: "linear-gradient(180deg, rgba(255,255,255,0.03) 0%, rgba(0,0,0,0.12) 100%)" } as object : {}) }}>
      <View style={[st.wiersz, { paddingHorizontal: 12, paddingTop: 10 }]}>
        <PrzyciskWstecz onPress={onBack} />
        <View style={{ flex: 1, marginLeft: 12, minWidth: 0 }}>
          <TekstJednaLinia rozmiar={16} style={{ color: K.tekst, fontWeight: "900", fontFamily: CZCIONKA }}>{tytul}</TekstJednaLinia>
          {pod ? <TekstJednaLinia rozmiar={12} style={{ color: K.szary, fontFamily: CZCIONKA }}>{pod}</TekstJednaLinia> : null}
        </View>
      </View>
      {krok != null ? <KrokiKreatora kroki={["Liga", "Grupa", "Klub"]} aktywny={krok} /> : null}
    </View>
  );

  // pozycja listy wyboru — wspólna karta systemu (ds/ekranyGry KartaWyboru): znak (logo ligi / herb ZPN / ikona wektorowa), tytuł, podpis
  let nr = 0; // kolejny indeks kaskady wejścia (ds/ruch — wyłączana w trybie lekkim)
  const Pozycja = ({ ikona, herb, tytul, pod, onPress, zlote }: { ikona?: string; herb?: ReactNode; tytul: string; pod?: string; onPress: () => void; zlote?: boolean }) => (
    <KartaWyboru znak={herb} ikona={herb ? undefined : ikona} tytul={tytul} podtytul={pod} onPress={onPress} wyrozniona={zlote} indeks={nr++} />
  );

  // ——— Kreator własnego klubu ———
  if (widok.typ === "kreator" && !daneGotowe) return <CzekaNaDane onWstecz={() => setWidok(widok.powrot)} />;
  if (widok.typ === "kreator") {
    const sw = gotowySwiat(widok.sciezkaId);
    if (!sw) return (
      <View style={st.ekran}>
        <Pasek tytul="Własny klub" pod="Tworzę świat ligi…" onBack={() => setWidok(widok.powrot)} />
        <TworzeSwiat /><Buduj id={widok.sciezkaId} />
      </View>
    );
    return <>
      <KreatorKlubu sw={sw} idx={widok.idx} onWstecz={() => setWidok(widok.powrot)} onUtworz={(o) => startujKariere(async () => {
        sw.trener = trener.trim() || domyslnyTrener();
        return { sw, klubId: stworzWlasnyKlub(sw, o) };
      })} />
      {startuje ? <TworzeSwiat nakladka tytul={startuje} /> : null}
    </>;
  }

  // ——— Droga od zera: własny klub w najniższej klasie wybranego województwa → aż do Ekstraklasy ———
  if (widok.typ === "budowa") {
    return (
      <ScrollView style={st.ekran} contentContainerStyle={{ paddingBottom: 28 }}>
        <Pasek tytul="Droga od zera" pod="Własny klub od najniższej klasy do Ekstraklasy" onBack={() => setWidok({ typ: "root" })} />
        <View style={[st.karta, { borderColor: K.akcent }]}>
          <Text style={st.tekst}>Zakładasz nowy klub w swojej miejscowości i zgłaszasz go do najniższej klasy rozgrywkowej województwa (jak każdy nowy klub w Polsce). Awans po awansie — klasa C (gdzie istnieje), B, A, okręgówka, IV liga, III liga… aż do Ekstraklasy i europejskich pucharów.</Text>
        </View>
        <TytulSekcji tytul="Wybierz województwo" licznik={WOJEWODZTWA.length} />
        {WOJEWODZTWA.map((w, i) => (
          <Pozycja key={w.label} herb={crestWoj(w.label)} tytul={w.label} pod={`start: ${najnizsza(w.label)} · ${grupyTxt(new Set(w.sciezki.map((s) => s.ligi[s.ligi.length - 1].nazwa)).size)}`} onPress={() => setWidok({ typ: "budowaWoj", wi: i })} />
        ))}
      </ScrollView>
    );
  }
  if (widok.typ === "budowaWoj") {
    const woj = WOJEWODZTWA[widok.wi];
    const seen = new Set<string>();
    const grupy = sortujGrupy(woj.sciezki.map((s) => ({ s, n: s.ligi[s.ligi.length - 1].nazwa })).filter((x) => !seen.has(x.n) && seen.add(x.n)), (x) => x.n);
    return (
      <ScrollView style={st.ekran} contentContainerStyle={{ paddingBottom: 28 }}>
        <Pasek tytul={woj.label} pod="Wybierz grupę najniższej klasy (Twój podokręg)" onBack={() => setWidok({ typ: "budowa" })} />
        {grupy.map(({ s, n }) => (
          <Pozycja key={n} herb={<View style={{ width: 46, height: 38, alignItems: "center", justifyContent: "center" }}><LogoLigi nazwa={n} rozmiar={24} maxSzer={36} plakietka /></View>} tytul={nazwaLigi(n)} pod={`droga: ${s.ligi.slice(4).map((l) => poziomLabel(l.nazwa)).reverse().join(" → ")} → III liga → … → Ekstraklasa`}
            onPress={() => setWidok({ typ: "kreator", sciezkaId: s.id, idx: s.ligi.length - 1, powrot: widok })} />
        ))}
      </ScrollView>
    );
  }

  // ——— Ekran klubów ———
  if (widok.typ === "kluby") {
    // płynność: budowa świata ligi trwa na telefonie 1–3 s — najpierw pokazujemy ekran klubów ze szkieletem listy
    // (reakcja na dotknięcie w jednej klatce), a świat budujemy dopiero po narysowaniu klatki
    if (!daneGotowe || !gotowySwiat(widok.sciezkaId)) {
      const id = widok.sciezkaId;
      return (
        <View style={st.ekran}>
          <Pasek tytul="Wybierz klub" pod={`${nazwaLigi(widok.tytul)} · ${daneGotowe ? "losowanie kadr…" : "wczytywanie danych gry…"}`} onBack={() => setWidok(widok.powrot)} krok={2} />
          {daneGotowe ? <><TworzeSwiat /><Buduj id={id} /></> : null}
          <View style={{ paddingHorizontal: 12, paddingTop: 8, gap: 8 }}>
            {Array.from({ length: 7 }, (_, i) => <Szkielet key={i} wys={i ? 62 : 70} promien={14} />)}
          </View>
        </View>
      );
    }
    const sw = gotowySwiat(widok.sciezkaId)!;
    const liga = sw.ligi[widok.idx];
    const kluby = [...liga.kluby].sort((a, b) => sw.kluby[a].nazwa.localeCompare(sw.kluby[b].nazwa, "pl"));
    return (
      <View style={st.ekran}>
        <Pasek tytul="Wybierz klub" pod={`${nazwaLigi(widok.tytul)} · ${odm(kluby.length, "klub", "kluby", "klubów")}`} onBack={() => setWidok(widok.powrot)} krok={2} />
        <FlatList
          data={kluby}
          keyExtractor={(id) => id}
          contentContainerStyle={{ paddingBottom: 28, paddingTop: 4 }}
          ListHeaderComponent={<>
            <KartaWyboru wyrozniona ikona="tarczaPlus" tytul="Stwórz własny klub w tej lidze" podtytul="Nazwa, barwy, herb, stadion, właściciel, budżet — od zera"
              onPress={() => setWidok({ typ: "kreator", sciezkaId: widok.sciezkaId, idx: widok.idx, powrot: widok })} />
            <TytulSekcji tytul="Kluby" licznik={kluby.length} styl={{ marginTop: ODST.m }} />
          </>}
          renderItem={({ item, index }) => {
            const k = sw.kluby[item];
            return (
              <KartaWyboru znak={<Herb klub={k} rozmiar={40} />} tytul={k.nazwa} linieTytulu={2} podtytul={k.miasto} akcja="Wybierz ›" indeks={index}
                etykieta={`Wybierz ${k.nazwa}`} dodatek={<View style={{ marginHorizontal: 2 }}><OcenaOVR v={silaKlubu(sw, item)} rozmiar={36} /></View>}
                onPress={() => wybierz(widok.sciezkaId, item)} />
            );
          }}
        />
        {startuje ? <TworzeSwiat nakladka tytul={startuje} /> : null}
      </View>
    );
  }

  // ——— Grupy III ligi ———
  if (widok.typ === "trzecia") {
    return (
      <View style={st.ekran}>
        <Pasek tytul="Betclic 3. Liga" pod={`Wybierz grupę · ${TRZECIA_GRUPY.length} grupy`} onBack={() => setWidok({ typ: "root" })} krok={1} />
        <ScrollView contentContainerStyle={{ paddingTop: 4, paddingBottom: 26 }}>
          {TRZECIA_GRUPY.map((g) => (
            <Pozycja key={g.nazwa} herb={crestLigi(3)} tytul={nazwaLigi(g.nazwa)} pod="III liga" onPress={() => otworzKluby(g.sciezkaId, 3, g.nazwa, { typ: "trzecia" })} />
          ))}
        </ScrollView>
      </View>
    );
  }

  // ——— Szczeble województwa ———
  if (widok.typ === "woj") {
    const woj = WOJEWODZTWA[widok.wi];
    const poziomy = szczebleWoj(woj);
    return (
      <View style={st.ekran}>
        <Pasek tytul={woj.label} pod={`Wybierz szczebel (IV liga → ${najnizsza(woj.label)})`} onBack={() => setWidok({ typ: "root" })} krok={1} />
        <ScrollView contentContainerStyle={{ paddingTop: 4, paddingBottom: 26 }}>
          {poziomy.map((p) => (
            <Pozycja key={p.label} herb={<View style={{ width: 46, height: 38, alignItems: "center", justifyContent: "center" }}><LogoLigi nazwa={nazwaLogoSzczebla(p.grupy.map((g) => g.nazwa), `${p.label} ${woj.label}`)} rozmiar={24} maxSzer={36} plakietka /></View>} tytul={p.label} pod={p.grupy.length > 1 ? grupyTxt(p.grupy.length) : nazwaLigi(p.grupy[0].nazwa)}
              onPress={() => p.grupy.length > 1 ? setWidok({ typ: "wojLevel", wi: widok.wi, label: p.label, grupy: p.grupy }) : otworzKluby(p.grupy[0].sciezkaId, p.grupy[0].idx, p.grupy[0].nazwa, { typ: "woj", wi: widok.wi })} />
          ))}
        </ScrollView>
      </View>
    );
  }

  // ——— Grupy wewnątrz szczebla województwa ———
  if (widok.typ === "wojLevel") {
    const woj = WOJEWODZTWA[widok.wi];
    return (
      <View style={st.ekran}>
        <Pasek tytul={`${woj.label} · ${widok.label}`} pod={`Wybierz grupę · ${grupyTxt(widok.grupy.length)}`} onBack={() => setWidok({ typ: "woj", wi: widok.wi })} krok={1} />
        <ScrollView contentContainerStyle={{ paddingTop: 4, paddingBottom: 26 }}>
          {widok.grupy.map((g) => (
            <Pozycja key={g.nazwa} herb={<View style={{ width: 46, height: 38, alignItems: "center", justifyContent: "center" }}><LogoLigi nazwa={g.nazwa} rozmiar={24} maxSzer={36} plakietka /></View>} tytul={nazwaLigi(g.nazwa)} onPress={() => otworzKluby(g.sciezkaId, g.idx, g.nazwa, { typ: "wojLevel", wi: widok.wi, label: widok.label, grupy: widok.grupy })} />
          ))}
        </ScrollView>
      </View>
    );
  }

  // ——— ROOT ———
  return (
    <ScrollView style={st.ekran} contentContainerStyle={{ paddingBottom: 30 }}>
      {kreatorM && !daneGotowe ? <CzekaNaDane onWstecz={() => setKreatorM(false)} nakladka /> : null}
      {kreatorM && daneGotowe && !gotowySwiat(SCIEZKI[0].id) ? <><TworzeSwiat nakladka /><Buduj id={SCIEZKI[0].id} /></> : null}
      {kreatorM && daneGotowe && gotowySwiat(SCIEZKI[0].id) ? <KreatorMenedzera s={gotowySwiat(SCIEZKI[0].id)!} poczatek={menedzer} onZamknij={() => setKreatorM(false)}
        onGotowe={(d) => { setMenedzer(d); setTrener(`${d.imie} ${d.nazwisko}`); }} /> : null}
      <KrokiKreatora kroki={["Liga", "Grupa", "Klub"]} aktywny={0} />
      <View style={st.karta}>
        <Text style={st.naglowek}>Imię i nazwisko trenera</Text>
        <TextInput style={st.input} value={trener} onChangeText={setTrener} placeholder="np. Jan Kowalski" placeholderTextColor={K.szary} accessibilityLabel="Imię i nazwisko trenera" />
        <KartaWyboru ikona="osoba" wyrozniona={!menedzer} tytul={menedzer ? `Menedżer: ${menedzer.imie} ${menedzer.nazwisko}` : "Kreator menedżera — Ty na ławce"} linieTytulu={2} onPress={() => setKreatorM(true)} styl={{ marginTop: ODST.s }}
          podtytul={menedzer ? `${NAZWA_LICENCJI[menedzer.licencja]} · ${STYLE_PRACY[menedzer.profil.styl]?.et ?? ""} · ${STROJE_LAWKI.find(([v]) => v === menedzer.profil.strojLawka.gora)?.[1] ?? ""} — dotknij, by zmienić` : "Twarz, wygląd 3D, strój na ławkę, licencja i styl pracy (możesz pominąć)"} />
        <Text style={[st.naglowek, { marginTop: 12 }]}>Tryb gry</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 4 }}>
          {([["kariera", "stadion", "Kariera", "pełne sezony"], ["runda", "blyskawica", "Sezon jednej rundy", "każdy z każdym raz"], ["ratuj", "ostrzezenie", "Ratuj klub", "start z długiem"]] as [TrybGry, string, string, string][]).map(([t, ik, et]) => (
            <ChipIkony key={t} ikona={ik} tekst={et} aktywny={tryb === t} onPress={() => setTryb(t)} />
          ))}
        </View>
        <Text style={[TYP.maly, { color: KOL.tekst3, marginTop: 2 }]}>{tryb === "kariera" ? "Pełne sezony: jesień i wiosna, awanse, spadki, puchary." : tryb === "runda" ? "Każdy z każdym raz — krótszy sezon." : "Klub startuje z długiem — ratuj finanse i utrzymanie."}</Text>
        <Pressable onPress={() => { cache.current.clear(); setZiarno(ziarno + 1); }} accessibilityRole="button" style={{ marginTop: 6, minHeight: 44, justifyContent: "center", alignSelf: "flex-start" }}>
          <Text style={[st.maly, { color: K.niebieski, fontWeight: "700" }]}>↻ Wylosuj kadry od nowa</Text>
        </Pressable>
        {ziarno > 0 && <Text style={[st.maly, { color: K.zielony }]}>✓ Nowe kadry wylosowane (losowanie nr {ziarno}) — zobaczysz je po wybraniu klubu.</Text>}
      </View>

      <WyborTrudnosci wybrany={trudn} onWybierz={(p) => { setTrudn(p); if (p !== "legendarny") setJedenZapis(false); }} jedenZapis={jedenZapis} onJedenZapis={setJedenZapis} />

      <KartaWyboru wyrozniona ikona="tarczaPlus" tytul="Załóż własny klub — droga od zera" linieTytulu={2} onPress={() => setWidok({ typ: "budowa" })} styl={{ marginTop: ODST.m }}
        podtytul={`Herb, barwy, stadion, kibice, rywal — start w najniższej klasie dowolnego z ${WOJEWODZTWA.length} województw i marsz aż do Ekstraklasy`} />

      <TytulSekcji tytul="Ligi krajowe" licznik={4} />
      <Pozycja herb={crestLigi(0)} tytul={nazwaLigi(REPR.ligi[0].nazwa)} pod="Najwyższy poziom" zlote onPress={() => otworzKluby(REPR.id, 0, REPR.ligi[0].nazwa, { typ: "root" })} />
      <Pozycja herb={crestLigi(1)} tytul={nazwaLigi(REPR.ligi[1].nazwa)} onPress={() => otworzKluby(REPR.id, 1, REPR.ligi[1].nazwa, { typ: "root" })} />
      <Pozycja herb={crestLigi(2)} tytul={nazwaLigi(REPR.ligi[2].nazwa)} onPress={() => otworzKluby(REPR.id, 2, REPR.ligi[2].nazwa, { typ: "root" })} />
      <Pozycja herb={crestLigi(3)} tytul="Betclic 3. Liga" pod={`${TRZECIA_GRUPY.length} grupy`} onPress={() => setWidok({ typ: "trzecia" })} />

      <TytulSekcji tytul="Województwa — IV liga i niżej" licznik={WOJEWODZTWA.length} styl={{ marginTop: ODST.xl }} />
      {WOJEWODZTWA.map((w, i) => (
        <Pozycja key={w.label} herb={crestWoj(w.label)} tytul={w.label} pod={`IV liga → ${najnizsza(w.label)}`} onPress={() => setWidok({ typ: "woj", wi: i })} />
      ))}
      <View style={{ height: 8 }} />
    </ScrollView>
  );
}

/** Wywołuje `zrob` po narysowaniu bieżącej klatki (dwa requestAnimationFrame) — ciężka praca nie opóźnia reakcji na dotknięcie. */
function PoKlatce({ zrob }: { zrob: () => void }) {
  useEffect(() => {
    let a = 0, b = 0;
    const raf = typeof requestAnimationFrame !== "undefined" ? requestAnimationFrame : (f: FrameRequestCallback) => setTimeout(() => f(0), 16) as unknown as number;
    a = raf(() => { b = raf(() => zrob()) as number; }) as number;
    return () => { if (typeof cancelAnimationFrame !== "undefined") { cancelAnimationFrame(a); cancelAnimationFrame(b); } };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
