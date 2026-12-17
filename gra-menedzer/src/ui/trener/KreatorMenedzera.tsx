// Kreator menedżera (łatka 1.12) — TA SAMA rama co kreator zawodnika i klubu (ui/kreator/Ramka, ui/kreator/PodgladNaZywo,
// ui/zawodnik/KreatorWygladu + EdytorWygladu): unikalne DNA twarzy (strażnik unikalności), edytor od głowy do stóp,
// starzenie (oś wieku), podgląd 3D 360° na żywo — tu w ubraniu na ławkę (generator ubioru sztabu: garnitur / dres / kurtka /
// płaszcz, czapka, szalik, pogoda). Dalej licencja trenerska (UEFA C → A; Pro tylko kursem), przeszłość i styl pracy.
// Zapis: engine/kreatorMenedzera.zastosujMenedzera — ten sam stan trenera gracza (trenerDna, trenerWyglad, trenerProfil) czytają
// ławka 3D, szatnia, konferencje i biuro; wygląd starzeje się z sezonami wspólnym generatorem. Działa w obu trybach gry.
import { useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import type { StanGry } from "../../engine/types";
import {
  CZAPKI, POMPONY, NAZWA_LICENCJI, OPIS_LICENCJI, STROJE_LAWKI, STYLE_PRACY, SZALIKI, daneZStanu, licencjaMaks, walidujMenedzera, wymaganiaLicencji, zastosujMenedzera,
  type DaneMenedzera, type Przeszlosc, type StylPracy,
} from "../../engine/kreatorMenedzera";
import type { Licencja } from "../../engine/licencje";
import { BelkaEkranu } from "../ds/naglowki";
import { KrokiKreatora } from "../ds/ekranyGry";
import { TytulSekcji } from "../ds/ekrany";
import { ODST } from "../ds/tokeny";
import { CZCIONKA, K, st } from "../styl";
import { ListaBledow, PasekKrokow, stlSekcji } from "../kreator/Ramka";
import { SkanerKreatora, useKreatorWygladu, WyborTwarzy } from "../zawodnik/KreatorWygladu";
import { EdytorWygladu } from "../zawodnik/EdytorWygladu";
import { POGODY_360, type Cywil360Opcje, type Pogoda360 } from "../stroj360/typy";
import { barwyKlubu } from "../barwy";
import { kity } from "../strojeDane";
import { nazwaLigi } from "../../data/nazwyLigOficjalne";

const KROKI = ["Dane", "Twarz", "Wygląd i ławka", "Licencja i styl"];
const LICENCJE: Licencja[] = ["C", "B", "A", "PRO"];
const RANGA: Record<Licencja, number> = { C: 0, B: 1, A: 2, PRO: 3 };

const Chip = ({ t, akt, on, wyl }: { t: string; akt: boolean; on: () => void; wyl?: boolean }) => (
  <Pressable onPress={on} disabled={wyl} accessibilityRole="button" accessibilityState={{ selected: akt, disabled: !!wyl }} accessibilityLabel={t}
    style={{ paddingVertical: 6, paddingHorizontal: 11, borderRadius: 14, borderWidth: 1, borderColor: akt ? K.akcent : K.linia, backgroundColor: akt ? "rgba(255,206,71,0.16)" : "transparent", marginRight: 6, marginBottom: 6, opacity: wyl ? 0.4 : 1 }}>
    <Text style={{ color: akt ? K.akcent : K.tekst, fontSize: 13, fontWeight: "700", fontFamily: CZCIONKA }}>{t}</Text>
  </Pressable>
);
const Pole = ({ et, children, pod }: { et: string; children: React.ReactNode; pod?: string }) => (
  <View style={{ marginTop: ODST.m }}>
    <Text style={{ color: K.szary, fontSize: 12, fontWeight: "800", letterSpacing: 1, textTransform: "uppercase", marginBottom: 6, fontFamily: CZCIONKA }}>{et}</Text>
    {children}
    {pod ? <Text style={[st.maly, { marginTop: 4 }]}>{pod}</Text> : null}
  </View>
);

/** Kreator menedżera — pełnoekranowe okno (profil trenera; nowa gra). */
/** `onGotowe` (nowa gra): kreator nie zapisuje do `s` (świat podglądu), tylko oddaje dane — NowaGra stosuje je tym samym
 *  zastosujMenedzera po wyborze klubu. `poczatek` — dane z wcześniejszego przejścia kreatora (powrót do edycji przed startem). */
export function KreatorMenedzera({ s, onZamknij, onZapisano, onGotowe, poczatek }: { s: StanGry; onZamknij: () => void; onZapisano?: () => void; onGotowe?: (d: DaneMenedzera) => void; poczatek?: DaneMenedzera | null }) {
  const start = useMemo(() => poczatek ?? daneZStanu(s, s.trenerDna ?? 0), [s, poczatek]);
  const [krok, setKrok] = useState(0);
  const [imie, setImie] = useState(start.imie);
  const [nazwisko, setNazwisko] = useState(start.nazwisko);
  const [dataUr, setDataUr] = useState(start.dataUr);
  const [miasto, setMiasto] = useState(start.miasto ?? "");
  const [wzrost, setWzrost] = useState(start.wzrost);
  const [profil, setProfil] = useState(start.profil);
  const [licencja, setLicencja] = useState<Licencja>(start.licencja === "PRO" ? "A" : start.licencja);
  const [pogoda, setPogoda] = useState<Pogoda360>("chlod");
  const wiek = (() => { const m = /(\d{4})$/.exec(dataUr.trim()); return m ? s.sezon - +m[1] : 40; })();
  const kw = useKreatorWygladu({ swiat: s, ziarno: `menedzer|${s.trenerSeed ?? s.trener}`, wzrost, aktywny: krok >= 1, dnaStart: poczatek?.dna ?? s.trenerDna ?? start.dna, wygladStart: start.wyglad });
  const klub = s.kluby[s.mojKlub];
  const barwy = (klub ? barwyKlubu(klub.nazwa) : ["#1f3b73", "#f2f2f2"]) as [string, string];
  const kit = useMemo(() => { try { const k = klub ? kity(klub).pole[0] : null; return k ? { baza: k.baza, dodatek: k.dodatek } : { baza: barwy[0], dodatek: barwy[1] }; } catch { return { baza: barwy[0], dodatek: barwy[1] }; } }, [klub, barwy]);
  const temp = POGODY_360.find((p) => p.id === pogoda)?.temp ?? 8;
  const cywil: Cywil360Opcje = useMemo(() => ({ pref: profil.strojLawka, temp, poziom: klub?.poziom ?? 6, barwy, kit }), [profil.strojLawka, temp, klub?.poziom, barwy, kit]);
  const maks = licencjaMaks(profil.przeszlosc);
  const licW = RANGA[licencja] > RANGA[maks] ? maks : licencja;
  const dane: DaneMenedzera | null = kw.dnaW != null ? { imie: imie.trim(), nazwisko: nazwisko.trim(), dataUr: dataUr.trim(), miasto, wzrost, dna: kw.dnaW, wyglad: kw.zmiany ?? undefined, licencja: licW, profil } : null;
  const bledy = dane ? walidujMenedzera(s, dane) : ["Wybierz twarz."];
  const wym = useMemo(() => wymaganiaLicencji(s, licW), [s, licW]);
  const ustawPrzeszlosc = (p: Przeszlosc) => setProfil({ ...profil, przeszlosc: p });
  const pl = profil.przeszlosc;

  const krokDane = (
    <View style={st.karta}>
      <Pole et="Imię"><TextInput value={imie} onChangeText={setImie} placeholder="np. Marek" placeholderTextColor={K.szary} maxLength={30} style={st.input} accessibilityLabel="Imię" /></Pole>
      <Pole et="Nazwisko"><TextInput value={nazwisko} onChangeText={setNazwisko} placeholder="np. Kowalczyk" placeholderTextColor={K.szary} maxLength={30} style={st.input} accessibilityLabel="Nazwisko" /></Pole>
      <Pole et="Data urodzenia" pod={`DD.MM.RRRR · wychodzi ${wiek} l. (kursy licencyjne od 18 lat)`}>
        <TextInput value={dataUr} onChangeText={(t) => setDataUr(t.replace(/[^\d.]/g, "").slice(0, 10))} placeholder="DD.MM.RRRR" placeholderTextColor={K.szary} maxLength={10} style={st.input} accessibilityLabel="Data urodzenia" />
      </Pole>
      <Pole et="Skąd pochodzisz"><TextInput value={miasto} onChangeText={setMiasto} placeholder="np. Gniezno" placeholderTextColor={K.szary} maxLength={40} style={st.input} accessibilityLabel="Miejsce pochodzenia" /></Pole>
      <Pole et="Wzrost" pod={`${wzrost} cm`}>
        <View style={{ flexDirection: "row", flexWrap: "wrap" }}>{[-5, -1, 1, 5].map((d) => <Chip key={d} t={d > 0 ? `+${d}` : String(d)} akt={false} on={() => setWzrost((w) => Math.max(150, Math.min(210, w + d)))} />)}</View>
      </Pole>
    </View>
  );

  const krokTwarz = (
    <>
      <TytulSekcji tytul="Twarz" prawy={<Pressable onPress={kw.inneTwarze} accessibilityRole="button" style={[st.przyciskMaly, { marginBottom: 0 }]}><Text style={[st.przyciskMalyTekst, { fontSize: 13 }]}>Pokaż inne</Text></Pressable>} />
      <Text style={[st.maly, { marginHorizontal: ODST.l, marginTop: 4 }]}>Unikalne DNA — nikt inny w świecie gry (piłkarze, trenerzy, sędziowie) nie ma tej twarzy. Będzie się starzeć z każdym sezonem.</Text>
      <WyborTwarzy k={kw} wiek={wiek} jersey={barwy[0]} obecna={s.trenerDna} />
      <SkanerKreatora k={kw} wiek={wiek} rola="trener" />
    </>
  );

  const lawka = (
    <View style={[st.karta, { marginTop: ODST.s }]}>
      <Text style={stlSekcji}>Strój na ławkę</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 4 }}>{STROJE_LAWKI.map(([v, t]) => <Chip key={v} t={t} akt={profil.strojLawka.gora === v} on={() => setProfil({ ...profil, strojLawka: { ...profil.strojLawka, gora: v } })} />)}</View>
      <Text style={stlSekcji}>Czapka</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 4 }}>{CZAPKI.map(([v, t]) => <Chip key={v} t={t} akt={profil.strojLawka.czapka === v} on={() => setProfil({ ...profil, strojLawka: { ...profil.strojLawka, czapka: v } })} />)}</View>
      {profil.strojLawka.czapka === "zimowa" || profil.strojLawka.czapka === "auto" ? <>
        <Text style={stlSekcji}>Czapka zimowa</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 4 }}>{POMPONY.map(([v, t]) => <Chip key={v} t={t} akt={(profil.strojLawka.pompon ?? "tak") === v} on={() => setProfil({ ...profil, strojLawka: { ...profil.strojLawka, pompon: v } })} />)}</View>
      </> : null}
      <Text style={stlSekcji}>Szalik</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 4 }}>{SZALIKI.map(([v, t]) => <Chip key={v} t={t} akt={profil.strojLawka.szalik === v} on={() => setProfil({ ...profil, strojLawka: { ...profil.strojLawka, szalik: v } })} />)}</View>
      <Text style={stlSekcji}>Pogoda na podglądzie</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 4 }}>{POGODY_360.map((p) => <Chip key={p.id} t={p.etykieta} akt={pogoda === p.id} on={() => setPogoda(p.id)} />)}</View>
      <Text style={[st.maly, { marginTop: 4 }]}>Twój wybór wygrywa, ale pogoda ma głos jak u każdego trenera: w deszczu i mrozie dres zamienia się w kurtkę sztabu, w upale marynarka zostaje w szatni. Regulamin ławki (UEFA, PZPN) — ten sam co w meczu.</Text>
    </View>
  );
  const krokWyglad = kw.dnaW != null ? (
    <EdytorWygladu dna={kw.dnaW} imie={imie} nazwisko={nazwisko} pozS="SP" wiekStart={wiek} wzrost={wzrost} setWzrost={setWzrost} wzrostMin={150} wzrostMax={210}
      klub={null} jersey={barwy[0]} dodatek={barwy[1]} v={{ ...kw.baza, ...kw.v }} setV={kw.setV} baza={kw.baza}
      cywil={cywil} rolaTwarzy="trener" wieki={[wiek, wiek + 5, wiek + 10, wiek + 20].filter((x) => x <= 90)} zakladkaDodatkowa={{ et: "Ławka", tresc: lawka }} />
  ) : null;

  const krokLicencja = (
    <>
      <TytulSekcji tytul="Przeszłość" />
      <View style={st.karta}>
        <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
          <Chip t="Od zera (bez kariery piłkarskiej)" akt={pl.typ === "odZera"} on={() => ustawPrzeszlosc({ typ: "odZera" })} />
          <Chip t="Były piłkarz — amator" akt={pl.typ === "pilkarz" && pl.szczebel === "amator"} on={() => ustawPrzeszlosc({ typ: "pilkarz", szczebel: "amator", lat: pl.typ === "pilkarz" ? pl.lat : 10 })} />
          <Chip t="Były piłkarz — zawodowiec" akt={pl.typ === "pilkarz" && pl.szczebel === "zawodowy"} on={() => ustawPrzeszlosc({ typ: "pilkarz", szczebel: "zawodowy", lat: pl.typ === "pilkarz" ? pl.lat : 10 })} />
        </View>
        {pl.typ === "pilkarz" ? (
          <Pole et="Lata gry">
            <View style={{ flexDirection: "row", flexWrap: "wrap" }}>{[5, 10, 15, 20].map((l) => <Chip key={l} t={`${l} lat`} akt={pl.lat === l} on={() => ustawPrzeszlosc({ ...pl, lat: l })} />)}</View>
          </Pole>
        ) : null}
        <Text style={[st.maly, { marginTop: 6 }]}>{pl.typ === "odZera" ? "Zaczynasz od kursu UEFA C — szatnia musi Ci uwierzyć." : pl.szczebel === "zawodowy" ? "Byli zawodowcy mają skróconą ścieżkę kursów — możesz zacząć nawet z UEFA A." : "Doświadczenie z boiska pozwala zacząć z UEFA B."}</Text>
      </View>
      <TytulSekcji tytul="Licencja trenerska na start" />
      <View style={st.karta}>
        <View style={{ flexDirection: "row", flexWrap: "wrap" }}>{LICENCJE.map((l) => <Chip key={l} t={NAZWA_LICENCJI[l]} akt={licW === l} wyl={l === "PRO" || RANGA[l] > RANGA[maks]} on={() => setLicencja(l)} />)}</View>
        <Text style={st.maly}>{OPIS_LICENCJI[licW]}</Text>
        <Text style={[st.maly, { marginTop: 8, fontWeight: "800" }]}>Kogo możesz prowadzić (wymogi sezonu {s.sezon}/{String((s.sezon + 1) % 100).padStart(2, "0")}):</Text>
        {wym.map((w) => <Text key={w.liga} style={[st.maly, { color: w.ok ? K.tekst : K.szary }]}>{w.ok ? "✓" : "✗"} {nazwaLigi(w.liga)} — {NAZWA_LICENCJI[w.wymagana]}</Text>)}
      </View>
      <TytulSekcji tytul="Styl pracy" />
      {(Object.keys(STYLE_PRACY) as StylPracy[]).map((id) => (
        <Pressable key={id} onPress={() => setProfil({ ...profil, styl: id })} accessibilityRole="button" accessibilityState={{ selected: profil.styl === id }}
          style={[st.karta, { borderColor: profil.styl === id ? K.akcent : K.linia, paddingVertical: 10 }]}>
          <Text style={[st.tekst, { fontWeight: "900", color: profil.styl === id ? K.akcent : K.tekst }]}>{STYLE_PRACY[id].et}</Text>
          <Text style={st.maly}>{STYLE_PRACY[id].opis}</Text>
          <Text style={[st.maly, { color: K.akcent }]}>{STYLE_PRACY[id].wplyw}</Text>
        </Pressable>
      ))}
      <ListaBledow bledy={bledy} />
    </>
  );

  const zapisz = () => {
    if (!dane || bledy.length) return;
    if (onGotowe) { onGotowe(dane); onZamknij(); return; }
    try { zastosujMenedzera(s, dane); onZapisano?.(); onZamknij(); }
    catch (e) { /* walidacja silnika */ console.warn(e); }
  };
  const mozeDalej = krok === 0 ? imie.trim().length >= 2 && nazwisko.trim().length >= 2 : krok === 1 ? kw.dnaW != null : krok === 2 ? true : !bledy.length;
  return (
    <Modal visible animationType="slide" onRequestClose={onZamknij}>
      <View style={st.ekran}>
        <BelkaEkranu tytul="Kreator menedżera" ikona="🧥" nadtytul="Ty na ławce" podtytul={`${imie || "Imię"} ${nazwisko || "Nazwisko"} · ${NAZWA_LICENCJI[licW]}`} onWstecz={() => (krok > 0 ? setKrok(krok - 1) : onZamknij())} />
        <KrokiKreatora kroki={KROKI} aktywny={krok} />
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
          {krok === 0 ? krokDane : krok === 1 ? krokTwarz : krok === 2 ? krokWyglad : krokLicencja}
        </ScrollView>
        <PasekKrokow wstecz={() => (krok > 0 ? setKrok(krok - 1) : onZamknij())} dalej={() => (krok < 3 ? setKrok(krok + 1) : zapisz())} mozeDalej={mozeDalej} etDalej={krok < 3 ? "Dalej ›" : onGotowe ? "Dalej: wybór klubu ›" : "✔ Zapisz menedżera"} />
      </View>
    </Modal>
  );
}
