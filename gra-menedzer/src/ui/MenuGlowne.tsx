import { Image, Platform, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { tekstWersji } from "./wersja";
import { nazwaLigi } from "../data/nazwyLigOficjalne";
import { silnikGry } from "./zapisMenu"; // liga klubu z silnika (wczytany razem ze stanem gry); menu rysuje się bez niego
import type { StanGry } from "../engine/types";
import { HerbGry } from "./Grafika";
import { Herb } from "./Herb";
import { Ikona } from "./Ikona";
import { TloStadion } from "./TloStadion";
import { grafika3D } from "./leniwe/grafika";
import { Biuro3D, Stadion3DMenu } from "./leniwe/trojwymiar"; // 3D ładowane po pokazaniu menu
import { LOGO_NAPIS, LOGO_NAPIS_WH } from "./zasoby/logo";
import type { Klub } from "../engine/types";
import { useUklad } from "./ds/responsywnosc";
import { PrzyciskMenu } from "./ds/ekranyGry";

/** Liczba województw w grze (SCIEZKI bez „losowych”) do stopki menu — stała, bo import SCIEZKI wciągał do paczki startowej
 *  dane lig wszystkich województw (ok. 0,9 MB źródeł do skompilowania przed menu). Zgodność z SCIEZKI: parytet-trybow sekcja 265. */
export const LICZBA_WOJEWODZTW_MENU = 16;
const KLUB_DEMO = { id: "demo", nazwa: "Dziewiątka", pojemnosc: 9000, poziom: 2, obiekty: { zadaszenie: 2, telebim: 1 }, oswietlenie: true, murawa: "naturalna", miasto: "", renoma: 0.6 } as unknown as Klub;
import { CZCIONKA, K, web } from "./styl";
import { useEffect, useState } from "react";
import { nastepnaCiekawostka as losowaCiekawostka } from "./menu/ciekawostkiLadowania";
import { PodpowiedzInstalacji } from "./magazyn/PodpowiedzInstalacji"; // 2.1.22
import { dzwiekiWlaczone, muzykaWlaczona, ustawDzwieki, ustawMuzyke } from "./muzyka";
import { Odtwarzacz } from "./Odtwarzacz";
import { okazjeDnia } from "./menu/poraDnia";
import { TarczaZywa } from "./menu/TarczaZywa";
import { PodtytulGry } from "./menu/PodtytulGry";

/** Przełącznik trybu gry w menu: dwa duże segmenty (cel dotyku 52 px), aktywny w złocie. */
function WyborTrybu({ tryb, na }: { tryb: TrybMenu; na: (t: TrybMenu) => void }) {
  const opcje: [TrybMenu, string, string, string][] = [["menedzer", "Kariera menedżera", "Menedżer", "teczka"], ["zawodnik", "Kariera zawodnika", "Zawodnik", "koszulka"]];
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: "row", padding: 4, borderRadius: 16, backgroundColor: "rgba(7,12,20,0.82)", borderWidth: 1, borderColor: K.liniaMocna, gap: 4, marginTop: 4 }}>
      {opcje.map(([t, nazwa, krotka, ik]) => {
        const akt = t === tryb;
        return (
          <Pressable key={t} onPress={() => na(t)} accessibilityRole="tab" accessibilityState={{ selected: akt }} accessibilityLabel={nazwa}
            style={({ pressed }) => ({ flex: 1, minHeight: 52, borderRadius: 12, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, paddingHorizontal: 6,
              backgroundColor: akt ? K.akcent : "transparent", transform: [{ scale: pressed ? 0.97 : 1 }],
              ...web(akt ? { backgroundImage: "linear-gradient(180deg, #fff0a6 0%, #ffd54a 28%, #f2b322 62%, #d6930f 100%)", boxShadow: "0 3px 0 #9c6a07, 0 0 14px rgba(255,206,71,0.35), inset 0 1px 0 rgba(255,255,255,0.7)" } : {}) })}>
            <Ikona nazwa={ik} rozmiar={18} kolor={akt ? K.naZlocie : K.szary} />
            <View style={{ flexShrink: 1 }}>
              <Text numberOfLines={1} style={{ color: akt ? "rgba(29,20,5,0.72)" : K.szary, fontSize: 10, fontWeight: "900", letterSpacing: 1.4, fontFamily: CZCIONKA }}>KARIERA</Text>
              <Text numberOfLines={1} style={{ color: akt ? K.naZlocie : K.tekst, fontSize: 15, fontWeight: "900", fontFamily: CZCIONKA }}>{krotka}</Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

// Ekran tytułowy „DZIEWIĄTKA” — wektorowa scena stadionowa w tle, herb, nazwa i przyciski.
type MetaM = { nazwa: string; herb?: string; liga: string; sezon: number };
export type TrybMenu = "menedzer" | "zawodnik";
const KLUCZ_TRYBU = "dz_tryb_menu";
function trybStartowy(): TrybMenu { try { return typeof window !== "undefined" && window.localStorage?.getItem(KLUCZ_TRYBU) === "zawodnik" ? "zawodnik" : "menedzer"; } catch { return "menedzer"; } }

/** Menu główne „Dziewiątka: Piłkarski Świat” (2.0.0): wybór trybu Kariera menedżera | Kariera zawodnika — każdy tryb ma własne
 *  „Kontynuuj”, „Nowa…” i „Wczytaj” (osobne autozapisy i sloty, ui/zapis.ts). Ostatni wybrany tryb zostaje zapamiętany. */
export function MenuGlowne({ stan, meta, czeka, naKontynuuj, naNowa, naWczytaj, naSzybki, naTrening, naWyzwania, metaKZ, naKontynuujKZ, naNowyZawodnik, naWczytajKZ }: { stan: StanGry | null; meta?: MetaM | null; czeka?: boolean; naKontynuuj: () => void; naNowa: () => void; naWczytaj: () => void; naSzybki?: () => void; /** tylko przy włączonym nowym meczu 3D */ naTrening?: () => void; naWyzwania?: () => void;
  /** kariera zawodnika: wizytówka autozapisu (imię i nazwisko, klub) albo null */ metaKZ?: MetaM | null; naKontynuujKZ?: () => void; naNowyZawodnik?: () => void; naWczytajKZ?: () => void }) {
  const [tryb, setTrybS] = useState<TrybMenu>(trybStartowy);
  const setTryb = (t: TrybMenu) => { setTrybS(t); try { window.localStorage?.setItem(KLUCZ_TRYBU, t); } catch { /* */ } };
  // zapis jeszcze się wczytuje → wizytówka klubu z szybkiego „meta” (menu od razu gotowe)
  const klub = stan ? stan.kluby[stan.mojKlub] : meta ? ({ nazwa: meta.nazwa, herb: meta.herb } as unknown as Klub) : null;
  // stan gry jest zawsze po silniku (ui/silnikGry.ts), więc mojaLiga jest już dostępna; awaryjnie — liga z wizytówki
  const liga = stan ? silnikGry()?.mojaLiga(stan) ?? (meta ? { nazwa: meta.liga } : null) : meta ? { nazwa: meta.liga } : null;
  const sezonMenu = stan ? stan.sezon : meta?.sezon;
  const [ciek, setCiek] = useState(losowaCiekawostka);
  const [muz, setMuz] = useState(muzykaWlaczona);
  const [dzw, setDzw] = useState(dzwiekiWlaczone);
  const [odtw, setOdtw] = useState(false);
  const { height: wys } = useWindowDimensions();
  const szerokie = useUklad().typ !== "telefon"; // tablet/komputer: przyciski w wyśrodkowanej kolumnie (ds/responsywnosc)
  // scena tytułowa: 56% na dużych telefonach, mniej na niskich (iPhone SE) — przyciski i ustawienia mieszczą się na ekranie
  const wysSceny = Math.round(Math.min(wys * 0.46, Math.max(wys * 0.34, wys - 470)));
  const [biuro, setBiuro] = useState(() => typeof window !== "undefined" && window.localStorage?.getItem("dz_biuro") !== "0");
  useEffect(() => { // 2.1.22: muzyką rządzi globalny menedżer (muzyka.ts: zainstalujMuzyke w App.tsx) — ekran jej nie startuje
    const t = setInterval(() => setCiek(losowaCiekawostka()), 12000);
    return () => clearInterval(t);
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: K.tlo, overflow: "hidden" }}>
      {/* SCENA TYTUŁOWA — stoi nieruchomo (to samo miejsce i rozmiar); przewija się tylko lista pod nią */}
      <View style={{ height: wysSceny, borderBottomWidth: 2, borderBottomColor: K.akcent, overflow: "hidden", zIndex: 2 }}>
        <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}>{/* UP2: rysunek stadionu pod sceną — zanim 3D narysuje pierwszą klatkę, nigdy nie ma czarnego tła */}{Platform.OS === "web" ? <View pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}><TloStadion /></View> : null}{Platform.OS === "web" ? (stan && biuro && grafika3D() ? <Biuro3D s={stan} klub={klub!} /> : <Stadion3DMenu s={stan} klub={stan ? klub! : KLUB_DEMO} />) : <TloStadion />}</View>
        {/* maska góry kadru: niebo sceny 3D (niebieski pas u góry na iPhonie) przechodzi w kolor nocnego stadionu, nie w błękit */}
        <View pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(5,8,14,0.35)", ...web({ backgroundColor: "transparent", backgroundImage: "linear-gradient(180deg, #05080e 0%, rgba(5,8,14,0.92) 14%, rgba(5,8,14,0.55) 30%, rgba(5,8,14,0.3) 48%, rgba(5,8,14,0.38) 100%)" }) }} />
        <View pointerEvents="none" style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingTop: Platform.OS === "android" ? 20 : 0 }}>
          {/* logo gry (Inkscape): tarcza z „9” i napis */}
          <TarczaZywa szer={132} miasto={stan ? klub?.miasto : undefined} />
          <Image source={{ uri: LOGO_NAPIS }} style={{ width: 300, height: 300 * LOGO_NAPIS_WH[1] / LOGO_NAPIS_WH[0], marginTop: 8 }} resizeMode="contain" />
          <PodtytulGry />
        </View>
      </View>
      {/* PRZYCISKI — własny obszar przewijania pod sceną (przycięty), z miękkim wygaszeniem przy górnej krawędzi */}
      <View style={{ flex: 1, overflow: "hidden" }}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={[{ flexGrow: 1 }, szerokie ? { width: "100%", maxWidth: 680, alignSelf: "center" } : null]} showsVerticalScrollIndicator={false}>
      <View style={{ padding: 18, paddingTop: 6, paddingBottom: 34, flexGrow: 1, justifyContent: "center", ...web({ paddingBottom: "calc(34px + env(safe-area-inset-bottom, 0px))" }) }}>
        {/* przyciski menu — wspólny kafel systemu wizualnego (ds/ekranyGry PrzyciskMenu): złoty dla akcji głównej, granat dla reszty,
            ikony wektorowe w kafelkach 3D, kaskadowe wejście (wyłączane w trybie lekkim), cel dotyku ≥ 72 px */}
        {/* wybór trybu gry: kariera menedżera | kariera zawodnika (ten sam świat, osobne zapisy) */}
        {naNowyZawodnik ? <WyborTrybu tryb={tryb} na={setTryb} /> : null}
        {tryb === "zawodnik" && naNowyZawodnik ? (<>
          {metaKZ ? (
            <PrzyciskMenu glowny onPress={naKontynuujKZ ?? (() => {})} nadtytul="Kontynuuj karierę zawodnika" tytul={metaKZ.nazwa} prawy="▶" indeks={0}
              znak={<View style={{ padding: 3 }}><Herb klub={{ nazwa: metaKZ.nazwa.replace(/^.*\((.*)\)$/, "$1"), herb: metaKZ.herb } as unknown as Klub} rozmiar={38} /></View>}
              podpis={`${metaKZ.liga ? nazwaLigi(metaKZ.liga) : ""} · sezon ${metaKZ.sezon}`} />
          ) : null}
          <PrzyciskMenu glowny={!metaKZ} onPress={naNowyZawodnik} ikona="koszulka" tytul="Nowy zawodnik" podpis="Akademia U-17/U-19 albo amator w klasie A–C" indeks={1} />
          {naWczytajKZ ? <PrzyciskMenu onPress={naWczytajKZ} ikona="dyskietka" tytul="Wczytaj zawodnika" podpis="Zapisane kariery zawodnika" indeks={2} /> : null}
        </>) : (<>
        {klub ? (
          <PrzyciskMenu glowny onPress={naKontynuuj} nadtytul="Kontynuuj karierę" tytul={klub.nazwa} prawy="▶" indeks={0}
            znak={<View style={{ padding: 3 }}><Herb klub={klub} rozmiar={38} /></View>}
            podpis={`${liga ? nazwaLigi(liga.nazwa) : ""} · sezon ${sezonMenu}${czeka ? " · wczytywanie…" : ""}`} />
        ) : null}
        <PrzyciskMenu glowny={!stan} onPress={naNowa} ikona="tarczaPlus" tytul="Nowa kariera" podpis="Wybierz ligę, województwo i klub" indeks={1} />
        <PrzyciskMenu onPress={naWczytaj} ikona="dyskietka" tytul="Wczytaj grę" podpis="Twoje zapisane kariery" indeks={2} />
        </>)}
        {naSzybki && <PrzyciskMenu onPress={naSzybki} ikona="blyskawica" tytul="Szybki mecz" podpis="Dowolne dwie drużyny, mecz na żywo w 3D" indeks={3} />}
        {naTrening && <PrzyciskMenu onPress={naTrening} ikona="bramka" tytul="Trening" podpis="Rzuty wolne, karne i rożne" indeks={4} />}
        {naWyzwania && <PrzyciskMenu onPress={naWyzwania} ikona="cel" tytul="Wyzwania" podpis="Scenariusze z celem: ratunek, z dna na szczyt, twierdza…" indeks={4} />}

        {Platform.OS === "web" ? <PodpowiedzInstalacji /> : null}
        {(() => { const n = okazjeDnia(new Date()).napis; return n ? <Text style={{ color: K.akcent, fontSize: 12.5, fontWeight: "800", textAlign: "center", marginTop: 14, fontFamily: CZCIONKA }}>{n}</Text> : null; })()}
        <View style={{ marginTop: 14, backgroundColor: "rgba(255,206,71,0.08)", borderRadius: 12, padding: 12, borderWidth: 1, borderColor: "rgba(255,206,71,0.25)" }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}><Ikona nazwa="zarowka" rozmiar={15} kolor={K.akcent} /><Text style={{ color: K.akcent, fontSize: 11, fontWeight: "900", letterSpacing: 1, fontFamily: CZCIONKA }}>CZY WIESZ, ŻE…</Text></View>
          <Text style={{ color: K.tekst, fontSize: 13, marginTop: 4, fontFamily: CZCIONKA }}>{ciek}</Text>
        </View>
        {Platform.OS === "web" && <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, rowGap: 8, marginTop: 10, justifyContent: "center" }}>
          <ChipUstawien ikona="sluchawki" t={muz ? "Muzyka: wł." : "Muzyka: wył."} wl={muz} on={() => { ustawMuzyke(!muz); setMuz(!muz); }} />
          <ChipUstawien ikona="sluchawki" t="Soundtrack" akcent wl={odtw} on={() => setOdtw(!odtw)} />
          {stan && <ChipUstawien ikona={biuro ? "aparat" : "stadion"} t={biuro ? "Tło: ujęcia (gabinet i stadion)" : "Tło: stadion"} wl={biuro} on={() => { const n = !biuro; window.localStorage?.setItem("dz_biuro", n ? "1" : "0"); setBiuro(n); }} />}
          <ChipUstawien ikona="megafon" t={dzw ? "Dźwięki: wł." : "Dźwięki: wył."} wl={dzw} on={() => { ustawDzwieki(!dzw); setDzw(!dzw); }} />
        </View>}
        {odtw && <View style={{ marginTop: 10 }}><Odtwarzacz kompakt /></View>}

        {(tryb === "zawodnik" && naNowyZawodnik ? !!metaKZ : !!stan) && <Text style={{ color: K.szary, fontSize: 11, textAlign: "center", marginTop: 12, opacity: 0.8, fontFamily: CZCIONKA }}>{tryb === "zawodnik" && naNowyZawodnik ? "Nowy zawodnik nadpisze autozapis kariery zawodnika (zapisy w „Wczytaj zawodnika” i kariera menedżera zostają)." : "Nowa kariera nadpisze obecny autozapis (zapisy w „Wczytaj grę” zostają)."}</Text>}
        <Text style={{ color: K.szary, fontSize: 10.5, textAlign: "center", marginTop: 22, opacity: 0.55, fontFamily: CZCIONKA }}>
          {LICZBA_WOJEWODZTW_MENU} województw · od klasy C po Ekstraklasę{Platform.OS === "web" && !grafika3D() ? " · 3D wyłączone w Więcej → Grafika" : ""}
        </Text>
        <Text style={{ color: K.szary, fontSize: 10.5, textAlign: "center", marginTop: 6, marginBottom: 8, opacity: 0.55, fontFamily: CZCIONKA }}>
          © {new Date().getFullYear()} McPelle. All rights reserved.
        </Text>
        {/* numer wersji — gracz widzi, czy łatka się wczytała (ten sam __WERSJA co pasek aktualizacji; w trybie dev „dev”) */}
        <Text accessibilityLabel={`Wersja gry ${tekstWersji()}`} style={{ color: K.szary, fontSize: 10.5, textAlign: "center", marginBottom: 8, opacity: 0.55, fontFamily: CZCIONKA, letterSpacing: 0.4 }}>{tekstWersji()}</Text>
      </View>
      </ScrollView>
        <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: 0, height: 22, ...web({ backgroundImage: "linear-gradient(180deg, rgba(7,12,20,0.95) 0%, rgba(7,12,20,0) 100%)" }) }} />
      </View>
    </View>
  );
}

/** Chip ustawień menu (muzyka, soundtrack, tło, dźwięki): ikona wektorowa zamiast emoji, cel dotyku 44 px, stan wł. w złocie. */
function ChipUstawien({ ikona, t, on, wl, akcent }: { ikona: string; t: string; on: () => void; wl?: boolean; akcent?: boolean }) {
  return (
    <Pressable onPress={on} accessibilityRole="switch" accessibilityState={{ checked: !!wl }} accessibilityLabel={t}
      style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 13, minHeight: 44, borderRadius: 22, borderWidth: 1,
        borderColor: akcent || wl ? "rgba(255,206,71,0.55)" : K.liniaMocna, backgroundColor: wl ? "rgba(255,206,71,0.08)" : "rgba(255,255,255,0.03)", transform: [{ scale: pressed ? 0.96 : 1 }] })}>
      <Ikona nazwa={ikona} rozmiar={16} kolor={wl || akcent ? K.akcent : K.szary} />
      <Text style={{ color: wl || akcent ? K.akcent : K.szary, fontSize: 12, fontWeight: "700", fontFamily: CZCIONKA }}>{t}</Text>
    </Pressable>
  );
}
