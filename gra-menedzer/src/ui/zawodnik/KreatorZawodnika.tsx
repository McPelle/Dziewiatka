// Kreator kariery zawodnika (łatka 2.0.0): 4 kroki — Start (akademia U-17 / U-19 albo amator w klasie A–C, województwo,
// podokręg) → Klub (lista klubów startowych z silnika, numer na koszulce) → Zawodnik (imię, nazwisko, data urodzenia, pozycja,
// noga, wzrost) → Rejestracja (1.12: Extranet PZPN, zgoda rodzica, badania, smaczki) → Twarz (propozycje z unikalnym DNA) → Wygląd (edytor od głowy do stóp: Głowa / Twarz / Włosy / Ciało / Detale / Sprzęt,
// podgląd 18–50 lat i sylwetka 3D, podsumowanie, walidacja silnika) → start kariery.
// Silnik: src/engine/karieraZawodnika (README.md). Ekran ładowany leniwie (App.tsx), więc nie obciąża paczki startowej.
import { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import type { Klub, Noga, PozycjaSzczegolowa, StanGry } from "../../engine/types";
import {
  sciezkiStartowe, swiatDlaKreatoraEtapami, klubyStartowe, propozycjeTwarzy, walidujKreator, stworzKariereZawodnikaEtapami, wiekZDaty,
  WIEK_STARTU, OPIS_STARTU, WZROST_MIN, WZROST_MAX, type DaneKreatora, type TypStartu, type KlubStartowy,
} from "../../engine/karieraZawodnika";
import { ETYKIETA_POZ, KAT_POZ } from "../../data/pozycje";
import { BelkaEkranu } from "../ds/naglowki";
import { KartaWyboru, KrokiKreatora } from "../ds/ekranyGry";
import { TytulSekcji } from "../ds/ekrany";
import { Herb } from "../Herb";
import { Twarz } from "../Twarz";
import { paletaKlubu } from "../motyw";
import { CZCIONKA, K, st, web } from "../styl";
import { KOL, ODST, PROM } from "../ds/tokeny";
import { komunikat } from "../okna";
import { odm } from "../../engine/losuj";
import { WyborTrudnosci } from "../trudnosc/WyborTrudnosci"; // TEN SAM wybór poziomu (kafle, gwiazdki, opis) co w nowej karierze menedżera (NowaGra)
import { ustawPoziomStart } from "../../engine/trudnosc/stan";
import type { PoziomTrudnosci } from "../../engine/trudnosc/poziomy";
// kreator klubu: TEN SAM komponent i silnik co „Własny klub” w karierze menedżera (ui/KreatorKlubu, engine/wlasnyKlub)
import { KreatorKlubu } from "../KreatorKlubu";
import { TworzeSwiat } from "../TworzeSwiat";
import { wykonajWKolejce } from "../../engine/etapyAsync";
import { stworzWlasnyKlub } from "../../engine/wlasnyKlub";
import { ListaBledow, PasekKrokow } from "../kreator/Ramka"; // wspólna rama kreatorów (zawodnik i klub)
import { EdytorWygladuKreatora, SkanerKreatora, useKreatorWygladu, WyborTwarzy } from "./KreatorWygladu";
import type { ZakladkaWygladu } from "./wygladSchemat";
import { KartaRejestracji } from "./KartaRejestracji";
import type { DaneRejestracji } from "../../engine/rejestracjaZawodnika";
import type { NapisKoszulki } from "../../engine/napisKoszulki";
import { EdytorTozsamosci, tozsamoscZEdytora } from "./EdytorTozsamosci"; // 2.1.10: osobowość i pochodzenie (wspólne z kreatorem menedżera)
import type { TozsamoscZawodnika } from "../../engine/tozsamosc";
import { wojKlubu } from "../../engine/regiony";
import { KartaWojewodztwa, WOJ_LABEL, najnizszaKlasa } from "../kreator/Wojewodztwa"; // ta sama karta województwa (herb ZPN) co w nowej karierze menedżera

const KROKI = ["Start", "Klub", "Zawodnik", "Osobowość", "Rejestracja", "Twarz", "Wygląd"];
// numery kroków (łatka 1.12: krok „Rejestracja” — Extranet PZPN, zgoda rodzica, badania, smaczki)
const K_OS = 3, K_REJ = 4, K_TWARZ = 5, K_WYGLAD = 6; // 2.1.10: krok „Osobowość”
const TYPY: { typ: TypStartu; tytul: string; opis: string; ikona: string }[] = [
  { typ: "akademiaU17", tytul: "Akademia — juniorzy młodsi U-17", opis: "liga juniorów, od 16 l. szansa w seniorach", ikona: "🎓" },
  { typ: "akademiaU19", tytul: "Akademia — juniorzy starsi U-19", opis: "ostatni krok przed seniorami", ikona: "📖" },
  { typ: "amator", tytul: "Amator w klasie A–C", opis: "od razu piłka seniorska w lokalnym klubie", ikona: "⚽" },
];
const POZYCJE = Object.keys(ETYKIETA_POZ) as PozycjaSzczegolowa[];
const NOGI: [Noga, string][] = [["prawa", "Prawa"], ["lewa", "Lewa"], ["obie", "Obie"]];
const PREF_WOJ = (n: string) => n.split(" — ")[0].trim();
const RESZTA = (n: string) => n.split(" — ").slice(1).join(" — ").trim() || n;

/** Domyślna data urodzenia dla ścieżki: środek dozwolonego wieku na 1 lipca sezonu. */
function domyslnaData(typ: TypStartu, sezon: number): string {
  const [lo, hi] = WIEK_STARTU[typ];
  const wiek = Math.round((lo + hi) / 2);
  return `15.03.${sezon - wiek}`;
}

function Chip({ t, akt, on, maly }: { t: string; akt: boolean; on: () => void; maly?: boolean }) {
  return (
    <Pressable onPress={on} accessibilityRole="button" accessibilityState={{ selected: akt }} accessibilityLabel={t}
      style={({ pressed }) => [st.chip, akt && st.chipAktywny, maly && { paddingHorizontal: 11 }, { transform: [{ scale: pressed ? 0.96 : 1 }] }]}>
      <Text style={[{ color: K.tekst, fontSize: maly ? 13 : 14, fontWeight: "700", fontFamily: CZCIONKA }, akt && st.chipTekstAktywny]}>{t}</Text>
    </Pressable>
  );
}

function Pole({ etykieta, children, podpowiedz }: { etykieta: string; children: React.ReactNode; podpowiedz?: string }) {
  return (
    <View style={{ marginTop: ODST.m }}>
      <Text style={{ color: K.szary, fontSize: 12, fontWeight: "800", letterSpacing: 1, textTransform: "uppercase", marginBottom: 6, fontFamily: CZCIONKA }}>{etykieta}</Text>
      {children}
      {podpowiedz ? <Text style={{ color: K.szary, fontSize: 12, marginTop: 4, fontFamily: CZCIONKA }}>{podpowiedz}</Text> : null}
    </View>
  );
}

export function KreatorZawodnika({ onStart, onWstecz, zakladkaWygladu }: { onStart: (s: StanGry) => void; onWstecz: () => void; zakladkaWygladu?: ZakladkaWygladu }) {
  const [krok, setKrok] = useState(0);
  const [typ, setTyp] = useState<TypStartu | null>(null);
  const [woj, setWoj] = useState<string | null>(null);
  const [sciezkaId, setSciezkaId] = useState<string | null>(null);
  const [swiat, setSwiat] = useState<StanGry | null>(null);
  const [buduje, setBuduje] = useState(false);
  const [klubId, setKlubId] = useState<string | null>(null);
  const [szukaj, setSzukaj] = useState("");
  const [numer, setNumer] = useState("9");
  const [imie, setImie] = useState("");
  const [nazwisko, setNazwisko] = useState("");
  const [dataUr, setDataUr] = useState("");
  const [pozS, setPozS] = useState<PozycjaSzczegolowa>("NAP");
  const [noga, setNoga] = useState<Noga>("prawa");
  const [wzrost, setWzrost] = useState(178);
  const [startuje, setStartuje] = useState(false);
  const [trudn, setTrudn] = useState<PoziomTrudnosci>("sredni"); // poziom trudności świata (engine/trudnosc — jak u menedżera)
  const [wlasny, setWlasny] = useState(false); // ścieżka „Zacznij w swoim klubie”
  const [rej, setRej] = useState<DaneRejestracji>({ badania: true });
  const [napis, setNapis] = useState<NapisKoszulki>({ typ: "nazwisko" });
  const [tozs, setTozs] = useState<TozsamoscZawodnika>({}); const [miastoP, setMiastoP] = useState("");

  // województwa (bez „Losowy region”) → ich ścieżki (podokręgi / grupy najniższych klas)
  const wojewodztwa = useMemo(() => {
    const m = new Map<string, { id: string; nazwa: string }[]>();
    for (const sc of sciezkiStartowe()) { if (/losow/i.test(sc.nazwa)) continue; const w = PREF_WOJ(sc.nazwa); if (!m.has(w)) m.set(w, []); m.get(w)!.push({ id: sc.id, nazwa: sc.nazwa }); }
    return [...m.entries()].sort((a, b) => (WOJ_LABEL[a[0]] ?? a[0]).localeCompare(WOJ_LABEL[b[0]] ?? b[0], "pl")); // kolejność jak w nowej karierze menedżera
  }, []);
  const sciezkiWoj = woj ? wojewodztwa.find(([w]) => w === woj)?.[1] ?? [] : [];

  const kluby: KlubStartowy[] = useMemo(() => (swiat && typ ? klubyStartowe(swiat, typ) : []), [swiat, typ]);
  const klubyWidoczne = useMemo(() => { const q = szukaj.trim().toLowerCase(); return q ? kluby.filter((k) => `${k.nazwa} ${k.miasto} ${k.liga}`.toLowerCase().includes(q)) : kluby; }, [kluby, szukaj]);
  const klub: Klub | null = swiat && klubId ? swiat.kluby[klubId] ?? null : null;
  const wiek = swiat ? wiekZDaty(dataUr, swiat.sezon) : null;
  // wygląd: wspólny kreator wyglądu (ui/zawodnik/KreatorWygladu — ten sam co w kreatorze zawodnika menedżera)
  const kw = useKreatorWygladu({ swiat, ziarno: `${imie}|${nazwisko}|${dataUr}`, wzrost, wiek: wiek ?? 17, aktywny: krok >= K_TWARZ });
  const dnaW = kw.dnaW, dna = kw.dna;
  const zmianyWygladu = kw.zmiany;
  const dane: DaneKreatora | null = typ && klubId ? {
    imie: imie.trim(), nazwisko: nazwisko.trim(), dataUr: dataUr.trim(), pozS, noga, wzrost,
    ...(dnaW != null ? { dna: dnaW } : {}), start: typ, klubId, ...(numer.trim() ? { numer: Number(numer) } : {}),
    ...(zmianyWygladu ? { wyglad: zmianyWygladu } : {}),
    rejestracja: rej, ...(napis.typ !== "nazwisko" ? { napis } : {}),
    tozsamosc: tozsamoscZEdytora(tozs, `${imie}|${nazwisko}|${dataUr}`, klub ? wojKlubu(klub) : undefined, KAT_POZ[pozS]), ...(miastoP || klub?.miasto ? { miasto: miastoP || klub?.miasto } : {}),
  } : null;
  const bledy = swiat && dane ? walidujKreator(swiat, dane) : [];

  const wybierzSciezke = (id: string) => {
    if (!typ) return;
    setSciezkaId(id); setBuduje(true); setKlubId(null); setSzukaj("");
    // świat budujemy kawałkami (paczka P17 — ten sam silnik co kariera menedżera: nowaGraEtapami), z paskiem „Tworzę świat…”
    wykonajWKolejce(() => swiatDlaKreatoraEtapami(id)).then((s) => {
      setSwiat(s); if (!dataUr) setDataUr(domyslnaData(typ, s.sezon)); setKrok(1); setBuduje(false);
    }, (e) => { komunikat(`Nie udało się przygotować świata gry: ${e instanceof Error ? e.message : e}`); setBuduje(false); });
  };
  const wybierzTyp = (t: TypStartu, wl = false) => {
    setTyp(t); setWlasny(wl);
    if (swiat) { setDataUr(domyslnaData(t, swiat.sezon)); setKlubId(null); }
    else setDataUr("");
  };
  const start = () => {
    if (!swiat || !dane) return;
    const b = walidujKreator(swiat, dane);
    if (b.length) { komunikat(b.join("\n")); return; }
    setStartuje(true);
    // start kariery kawałkami (rozpocznijKariereEtapami — jak u menedżera); błąd danych → komunikat
    ustawPoziomStart(swiat, trudn);
    wykonajWKolejce(() => stworzKariereZawodnikaEtapami(swiat, dane), { etykieta: "Przygotowuję start kariery…" }).then(onStart,
      (e) => { setStartuje(false); komunikat(e instanceof Error ? e.message : String(e)); });
  };
  const wstecz = () => (krok > 0 ? setKrok(krok - 1) : onWstecz());
  const barwy = klub ? paletaKlubu(klub.nazwa) : null;

  // ——— krok 0: start ———
  const krokStart = (
    <>
      <TytulSekcji tytul="Ścieżka startu" licznik={TYPY.length + 1} />
      {TYPY.map((x, i) => (
        <KartaWyboru key={x.typ} ikona={x.ikona} tytul={x.tytul} indeks={i} zaznaczona={typ === x.typ && !wlasny} linieTytulu={2}
          podtytul={`Wiek ${WIEK_STARTU[x.typ][0]}–${WIEK_STARTU[x.typ][1]} l. · ${x.opis}`} akcja={typ === x.typ && !wlasny ? "Wybrano" : "Wybierz"} onPress={() => wybierzTyp(x.typ)} />
      ))}
      <KartaWyboru ikona="🏗" tytul="Zacznij w swoim klubie" indeks={TYPY.length} zaznaczona={wlasny} linieTytulu={2}
        podtytul={`Wiek ${WIEK_STARTU.amator[0]}–${WIEK_STARTU.amator[1]} l. · zakładasz własny klub i grasz w nim od najniższej klasy`}
        akcja={wlasny ? "Wybrano" : "Wybierz"} onPress={() => wybierzTyp("amator", true)} />
      {typ ? (<>
        <WyborTrudnosci kariera="zawodnik" wybrany={trudn} onWybierz={setTrudn} />
        <TytulSekcji tytul="Województwo" licznik={wojewodztwa.length} styl={{ marginTop: ODST.xl }} />
        {wojewodztwa.map(([w, sc], i) => {
          const et = WOJ_LABEL[w] ?? w;
          return <KartaWojewodztwa key={w} label={et} indeks={i} zaznaczona={woj === w} akcja={woj === w ? "Wybrano" : undefined}
            pod={typ === "amator" ? `${najnizszaKlasa(et) === "klasa A" ? "klasa A" : `klasa A → ${najnizszaKlasa(et)}`} · ${odm(sc.length, "podokręg", "podokręgi", "podokręgów")}` : `akademie klubów województwa · ${odm(sc.length, "podokręg", "podokręgi", "podokręgów")}`}
            onPress={() => { setWoj(w); if (sc.length === 1) wybierzSciezke(sc[0].id); }} />;
        })}
      </>) : null}
      {typ && woj && sciezkiWoj.length > 1 ? (<>
        <TytulSekcji tytul={typ === "amator" ? "Podokręg i klasa" : "Podokręg"} licznik={sciezkiWoj.length} />
        <Text style={[st.maly, { marginHorizontal: ODST.l, marginTop: 4 }]}>{typ === "amator" ? "Kluby klas A–C wybranego podokręgu." : "Akademie klubów województwa do klasy A — niższe ligi z wybranego podokręgu."}</Text>
        {sciezkiWoj.map((sc, i) => (
          <KartaWyboru key={sc.id} ikona="📍" tytul={RESZTA(sc.nazwa)} indeks={i} zaznaczona={sciezkaId === sc.id} onPress={() => wybierzSciezke(sc.id)} akcja="Wybierz" />
        ))}
      </>) : null}
    </>
  );

  // ——— krok 1: klub ———
  const krokKlub = (
    <>
      <TytulSekcji tytul={typ === "amator" ? "Klub amatorski" : "Akademia klubu"} licznik={kluby.length} />
      {kluby.length > 12 ? <TextInput value={szukaj} onChangeText={setSzukaj} placeholder="Szukaj klubu, miasta lub ligi" placeholderTextColor={K.szary} style={[st.input, { marginHorizontal: ODST.m, marginTop: ODST.s }]} accessibilityLabel="Szukaj klubu" /> : null}
      {klubyWidoczne.slice(0, 80).map((k, i) => (
        <KartaWyboru key={k.klubId} znak={<Herb klub={swiat!.kluby[k.klubId]} rozmiar={40} />} tytul={k.nazwa} indeks={Math.min(i, 12)} zaznaczona={klubId === k.klubId}
          podtytul={`${k.liga}${typ !== "amator" ? ` · akademia ${"★".repeat(k.akademia)}${"☆".repeat(Math.max(0, 5 - k.akademia))}` : ""}`}
          akcja={klubId === k.klubId ? "Wybrano" : "Wybierz"} onPress={() => setKlubId(k.klubId)} />
      ))}
      {klubyWidoczne.length > 80 ? <Text style={[st.maly, { textAlign: "center", marginTop: 8 }]}>Pokazano 80 z {klubyWidoczne.length} — zawęź wyszukiwanie.</Text> : null}
      {!kluby.length ? <Text style={[st.maly, { margin: ODST.l }]}>Brak klubów dla tej ścieżki w wybranym podokręgu — wróć i wybierz inny.</Text> : null}
      <View style={[st.karta]}>
        <Pole etykieta="Numer na koszulce" podpowiedz="1–99. Zajęty w kadrze seniorów — dostaniesz najbliższy wolny.">
          <TextInput value={numer} onChangeText={(t) => setNumer(t.replace(/\D/g, "").slice(0, 2))} keyboardType="number-pad" inputMode="numeric" maxLength={2} style={[st.input, { width: 96, textAlign: "center", fontSize: 20, fontWeight: "900" }]} accessibilityLabel="Numer na koszulce" />
        </Pole>
      </View>
    </>
  );

  // ——— krok 2: dane zawodnika ———
  const [lo, hi] = typ ? WIEK_STARTU[typ] : [0, 0];
  const krokDane = (
    <View style={st.karta}>
      <Pole etykieta="Imię"><TextInput value={imie} onChangeText={setImie} placeholder="np. Jakub" placeholderTextColor={K.szary} autoCapitalize="words" maxLength={30} style={st.input} accessibilityLabel="Imię" /></Pole>
      <Pole etykieta="Nazwisko"><TextInput value={nazwisko} onChangeText={setNazwisko} placeholder="np. Nowak" placeholderTextColor={K.szary} autoCapitalize="words" maxLength={30} style={st.input} accessibilityLabel="Nazwisko" /></Pole>
      <Pole etykieta="Data urodzenia" podpowiedz={swiat ? `DD.MM.RRRR · ${OPIS_STARTU[typ!]}: ${lo}–${hi} lat na 1 lipca ${swiat.sezon}${wiek != null ? ` · wychodzi ${wiek} l.` : ""}` : undefined}>
        <TextInput value={dataUr} onChangeText={(t) => setDataUr(t.replace(/[^\d.]/g, "").slice(0, 10))} placeholder="DD.MM.RRRR" placeholderTextColor={K.szary} keyboardType="numbers-and-punctuation" maxLength={10}
          style={[st.input, wiek != null && (wiek < lo || wiek > hi) ? { borderColor: K.czerwony } : null]} accessibilityLabel="Data urodzenia" />
      </Pole>
      <Pole etykieta="Pozycja">
        <View style={{ flexDirection: "row", flexWrap: "wrap" }}>{POZYCJE.map((p) => <Chip key={p} maly t={ETYKIETA_POZ[p]} akt={pozS === p} on={() => setPozS(p)} />)}</View>
      </Pole>
      <Pole etykieta="Lepsza noga">
        <View style={{ flexDirection: "row", flexWrap: "wrap" }}>{NOGI.map(([n, t]) => <Chip key={n} t={t} akt={noga === n} on={() => setNoga(n)} />)}</View>
      </Pole>
      <Pole etykieta="Wzrost" podpowiedz={`${WZROST_MIN}–${WZROST_MAX} cm. Wyżsi lepiej grają głową, niżsi są zwrotniejsi.`}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          {[-5, -1].map((d) => <Pressable key={d} onPress={() => setWzrost((w) => Math.max(WZROST_MIN, w + d))} accessibilityLabel={`Wzrost ${d}`} style={[st.przyciskMaly, st.przyciskIkona]}><Text style={st.przyciskMalyTekst}>{d}</Text></Pressable>)}
          <Text style={{ color: K.tekst, fontSize: 22, fontWeight: "900", minWidth: 84, textAlign: "center", fontFamily: CZCIONKA }}>{wzrost} cm</Text>
          {[1, 5].map((d) => <Pressable key={d} onPress={() => setWzrost((w) => Math.min(WZROST_MAX, w + d))} accessibilityLabel={`Wzrost +${d}`} style={[st.przyciskMaly, st.przyciskIkona]}><Text style={st.przyciskMalyTekst}>+{d}</Text></Pressable>)}
        </View>
      </Pole>
    </View>
  );

  // ——— krok 3: osobowość i pochodzenie (2.1.10 — ten sam edytor co u menedżera tworzącego piłkarza) ———
  const krokOs = swiat && klub && typ ? (
    <>
      <EdytorTozsamosci s={swiat} t={tozs} setT={setTozs} miasto={miastoP || klub.miasto} setMiasto={setMiastoP} wiek={wiek ?? 17} start={typ} wojDomyslne={wojKlubu(klub)} ziarno={`${imie}|${nazwisko}|${dataUr}`} poz={KAT_POZ[pozS]} />
      <ListaBledow bledy={bledy.filter((b) => /Późny|Powrót|Klub młodzieżowy|Miasto pochodzenia|Cieszynk|Ulubiona/.test(b))} />
    </>
  ) : null;

  // ——— krok 4: rejestracja w Extranecie PZPN (ten sam komponent co u menedżera tworzącego piłkarza) ———
  const krokRej = swiat && klub ? (
    <>
      <TytulSekcji tytul="Rejestracja w związku" />
      <Text style={[st.maly, { marginHorizontal: ODST.l, marginTop: 4 }]}>Zanim zagrasz, klub zgłasza Cię w Extranecie PZPN, a związek potwierdza zgłoszenie. Bez badań lekarskich nie trafisz do protokołu meczowego.</Text>
      <KartaRejestracji z={{ wiek: wiek ?? 17, dataUr, imie, nazwisko }} d={rej} setD={setRej} ctx={{ sezon: swiat.sezon, poziom: klub.poziom, klub: klub.nazwa }} ziarno={`${imie}|${nazwisko}|${dataUr}`} />
    </>
  ) : null;

  // ——— krok 4: twarz ———
  const rolaTwarzy = (wiek ?? 17) < 19 ? "junior" : "zawodnik";
  const krokTwarz = (
    <>
      <TytulSekcji tytul="Twarz" prawy={<Pressable onPress={kw.inneTwarze} accessibilityRole="button" style={[st.przyciskMaly, { marginBottom: 0 }]}><Text style={[st.przyciskMalyTekst, { fontSize: 13 }]}>Pokaż inne</Text></Pressable>} />
      <Text style={[st.maly, { marginHorizontal: ODST.l, marginTop: 4 }]}>Każda propozycja to unikalna twarz — nikt inny w świecie gry jej nie ma. Z wiekiem będzie dojrzewać.</Text>
      <WyborTwarzy k={kw} wiek={wiek ?? 17} jersey={barwy?.akcent ?? "#1f7a43"} />
      <SkanerKreatora k={kw} wiek={wiek ?? 17} rola={rolaTwarzy} />
    </>
  );

  // ——— krok 4: wygląd + podsumowanie ———
  const krokWyglad = dnaW != null ? (
    <>
      <TytulSekcji tytul="Wygląd od głowy do stóp" />
      <Text style={[st.maly, { marginHorizontal: ODST.l, marginTop: 4 }]}>Twarz z DNA to punkt startowy — zmień, co chcesz. Wygląd zapisze się z zawodnikiem i będzie się starzał z każdym sezonem.</Text>
      <EdytorWygladuKreatora k={kw} imie={imie} nazwisko={nazwisko} pozS={pozS} wiek={wiek ?? 17} wzrost={wzrost} setWzrost={setWzrost} wzrostMin={WZROST_MIN} wzrostMax={WZROST_MAX}
        klub={klub} jersey={barwy?.akcent ?? "#1f7a43"} zakladka={zakladkaWygladu} napis={napis} setNapis={setNapis} swiat={swiat} numer={Number(numer) || undefined} />
      <TytulSekcji tytul="Podsumowanie" />
      <View style={st.karta}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          {klub ? <Herb klub={klub} rozmiar={44} /> : null}
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={{ color: K.tekst, fontSize: 18, fontWeight: "900", fontFamily: CZCIONKA }} numberOfLines={1}>{imie || "Imię"} {nazwisko || "Nazwisko"}{numer ? ` · #${numer}` : ""}</Text>
            <Text style={st.maly} numberOfLines={2}>{ETYKIETA_POZ[pozS]} · noga {noga} · {wzrost} cm{wiek != null ? ` · ${wiek} l.` : ""}</Text>
            <Text style={st.maly} numberOfLines={2}>{klub?.nazwa} · {typ ? OPIS_STARTU[typ] : ""}</Text>
            <Text style={st.maly} numberOfLines={2}>Extranet: {rej.badania ? "z badaniami" : "bez badań"}{(wiek ?? 18) < 18 ? ` · zgoda rodzica ${rej.zgodaRodzica ? "✓" : "— brak"}` : ""}{rej.idol ? ` · idol: ${rej.idol}` : ""}</Text>
          </View>
        </View>
        {dna == null ? <Text style={[st.maly, { marginTop: 8 }]}>Nie wybrano twarzy — dostaniesz losową, też unikalną.</Text> : null}
      </View>
      <ListaBledow bledy={bledy} />
    </>
  ) : null;

  // „Zacznij w swoim klubie”: kreator klubu z kariery menedżera 1:1 (najniższa klasa ścieżki, jak „Droga od zera”)
  if (wlasny && krok === 1 && swiat && !klubId) {
    return <KreatorKlubu sw={swiat} idx={swiat.ligi.length - 1} onWstecz={() => setKrok(0)} onUtworz={(o) => {
      try { const id = stworzWlasnyKlub(swiat, o); setKlubId(id); setKrok(2); }
      catch (e) { komunikat(e instanceof Error ? e.message : String(e)); }
    }} />;
  }

  const mozeDalej = krok === 0 ? false : krok === 1 ? !!klubId : krok === 2 ? !!imie.trim() && !!nazwisko.trim() && wiek != null
    : krok === K_OS ? !bledy.some((b) => /Późny|Powrót|Klub młodzieżowy|Miasto pochodzenia|Cieszynk|Ulubiona/.test(b)) : krok === K_REJ ? (wiek ?? 18) >= 18 || !!rej.zgodaRodzica : krok === K_TWARZ ? dnaW != null : !bledy.length;
  return (
    <View style={st.ekran}>
      <BelkaEkranu tytul="Nowy zawodnik" ikona="👕" nadtytul="Kariera zawodnika" podtytul={krok === 0 ? "Akademia albo piłka amatorska — zacznij od dołu" : klub ? `${klub.nazwa}${typ ? ` · ${OPIS_STARTU[typ]}` : ""}` : undefined}
        onWstecz={wstecz} {...(barwy && krok > 0 ? { barwy: { tlo: barwy.tlo, akcent: barwy.akcent, akcent2: barwy.akcent2 } } : {})} />
      <KrokiKreatora kroki={KROKI} aktywny={krok} />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
        {krok === 0 ? krokStart : krok === 1 ? krokKlub : krok === 2 ? krokDane : krok === K_OS ? krokOs : krok === K_REJ ? krokRej : krok === K_TWARZ ? krokTwarz : krokWyglad}
      </ScrollView>
      {krok > 0 ? <PasekKrokow wstecz={wstecz} dalej={() => (krok < K_WYGLAD ? setKrok(krok + 1) : start())} mozeDalej={mozeDalej} pracuje={startuje} etDalej={krok < K_WYGLAD ? "Dalej ›" : "Rozpocznij karierę"} /> : null}
      {buduje || startuje ? <TworzeSwiat nakladka tytul={startuje ? "Przygotowuję start kariery…" : undefined} /> : null}
    </View>
  );
}
