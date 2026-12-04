import { Animated, Image, Platform, Pressable, Text, useWindowDimensions, View } from "react-native";
import { nazwaLigi } from "../data/nazwyLigOficjalne";
import { mojaLiga } from "../engine/sezon";
import { SCIEZKI } from "../data/sciezki";
import type { StanGry } from "../engine/types";
import { HerbGry } from "./Grafika";
import { Herb } from "./Herb";
import { Ikona } from "./Ikona";
import { TloStadion } from "./TloStadion";
import { grafika3D } from "./leniwe/grafika";
import { Biuro3D, Stadion3DMenu } from "./leniwe/trojwymiar"; // 3D ładowane po pokazaniu menu
import { LOGO_NAPIS, LOGO_NAPIS_WH, LOGO_TARCZA, LOGO_TARCZA_WH } from "./zasoby/logo";
import type { Klub } from "../engine/types";

const KLUB_DEMO = { id: "demo", nazwa: "Dziewiątka", pojemnosc: 9000, poziom: 2, obiekty: { zadaszenie: 2, telebim: 1 }, oswietlenie: true, murawa: "naturalna", miasto: "", renoma: 0.6 } as unknown as Klub;
import { CZCIONKA, cien, G, K, web } from "./styl";
import { useEffect, useRef, useState } from "react";
import { nastepnaCiekawostka as losowaCiekawostka } from "./menu/ciekawostkiLadowania";
import { dzwiekiWlaczone, muzykaWlaczona, startMuzyki, ustawDzwieki, ustawMuzyke } from "./muzyka";
import { Odtwarzacz } from "./Odtwarzacz";
import { okazjeDnia } from "./menu/poraDnia";

// Ekran tytułowy „DZIEWIĄTKA” — wektorowa scena stadionowa w tle, herb, nazwa i przyciski.
export function MenuGlowne({ stan, meta, czeka, naKontynuuj, naNowa, naWczytaj, naSzybki, naWyzwania }: { stan: StanGry | null; meta?: { nazwa: string; herb?: string; liga: string; sezon: number } | null; czeka?: boolean; naKontynuuj: () => void; naNowa: () => void; naWczytaj: () => void; naSzybki?: () => void; naWyzwania?: () => void }) {
  // zapis jeszcze się wczytuje → wizytówka klubu z szybkiego „meta” (menu od razu gotowe)
  const klub = stan ? stan.kluby[stan.mojKlub] : meta ? ({ nazwa: meta.nazwa, herb: meta.herb } as unknown as Klub) : null;
  const liga = stan ? mojaLiga(stan) : meta ? { nazwa: meta.liga } : null;
  const sezonMenu = stan ? stan.sezon : meta?.sezon;
  const [ciek, setCiek] = useState(losowaCiekawostka);
  const [muz, setMuz] = useState(muzykaWlaczona);
  const [dzw, setDzw] = useState(dzwiekiWlaczone);
  const [odtw, setOdtw] = useState(false);
  const { height: wys, width: szerOkna } = useWindowDimensions();
  const [szer, setSzer] = useState(szerOkna);
  const [wysOkna, setWysOkna] = useState(wys);
  // scena tytułowa: 56% na dużych telefonach, mniej na niskich (iPhone SE) — przyciski i ustawienia mieszczą się na ekranie
  const wysSceny = Math.round(Math.min(wys * 0.46, Math.max(wys * 0.34, wys - 470)));
  const [biuro, setBiuro] = useState(() => typeof window !== "undefined" && window.localStorage?.getItem("dz_biuro") !== "0");
  useEffect(() => { // muzyka startuje po pierwszym dotknięciu (zasady autoodtwarzania przeglądarek), gaśnie po wyjściu z menu
    if (Platform.OS !== "web") return;
    const go = () => startMuzyki(); window.addEventListener("pointerdown", go, { once: true });
    const t = setInterval(() => setCiek(losowaCiekawostka()), 12000);
    return () => { window.removeEventListener("pointerdown", go); clearInterval(t); }; // muzyka gra dalej w karierze
  }, []);

  // Zwijana scena tytułowa: lista przycisków przewija się POD sceną (nigdy na logo). Przy przewijaniu scena odjeżdża w górę
  // (transform), a tarcza „9” i napis płynnie maleją do niskiego paska u góry — tylko transform/opacity, bez zmian układu.
  const H_MIN = 64;
  const zwin = Math.max(1, wysSceny - H_MIN);
  const hT = 132 * LOGO_TARCZA_WH[1] / LOGO_TARCZA_WH[0], hN = 300 * LOGO_NAPIS_WH[1] / LOGO_NAPIS_WH[0];
  const yT = wysSceny / 2 - (hT + 8 + hN) / 2 + hT / 2, yN = yT + hT / 2 + 8 + hN / 2; // środki logo w pełnej scenie
  const skT = Math.min(0.4, 48 / hT), skN = 0.42; // skala w pasku
  const wT = 132 * skT, wN = 300 * skN, razem = wT + 10 + wN;
  const yPasek = zwin + H_MIN / 2; // środek paska we współrzędnych sceny (scena przesunięta o −zwin)
  const przew = useRef(new Animated.Value(0)).current;
  const it = (wy: number[]) => przew.interpolate({ inputRange: [0, zwin], outputRange: wy, extrapolate: "clamp" });
  const it3 = (wy: number[]) => przew.interpolate({ inputRange: [0, zwin * 0.45, zwin], outputRange: wy, extrapolate: "clamp" });
  const naPrzewin = Animated.event([{ nativeEvent: { contentOffset: { y: przew } } }], { useNativeDriver: Platform.OS !== "web" });
  return (
    <View style={{ flex: 1, backgroundColor: K.tlo, overflow: "hidden" }} onLayout={(e) => { setSzer(e.nativeEvent.layout.width); setWysOkna(e.nativeEvent.layout.height); }}>
      {/* PRZYCISKI — własny obszar przewijania pod sceną; górny margines = wysokość sceny */}
      <Animated.ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, paddingTop: wysSceny, minHeight: wysOkna + zwin /* zawsze da się zwinąć scenę do paska */ }} onScroll={naPrzewin} scrollEventThrottle={16} showsVerticalScrollIndicator={false}>
      <View style={{ padding: 18, paddingBottom: 34, flexGrow: 1, justifyContent: "flex-start", ...web({ paddingBottom: "calc(34px + env(safe-area-inset-bottom, 0px))" }) }}>
        {klub ? (
          <Pressable onPress={naKontynuuj} style={({ pressed }) => [{ backgroundColor: K.akcent, borderRadius: 16, padding: 15, flexDirection: "row", alignItems: "center", opacity: pressed ? 0.96 : 1, ...cien, ...web({ backgroundImage: G.zloto, boxShadow: "0 6px 0 #9c6a07, 0 16px 30px rgba(0,0,0,0.5), 0 0 24px rgba(255,206,71,0.35), inset 0 2px 0 rgba(255,255,255,0.75)", transform: pressed ? "translateY(4px)" : "none" }) }]}>
            <View style={{ padding: 3 }}><Herb klub={klub} rozmiar={36} /></View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={{ color: K.naZlocie, fontSize: 11.5, fontWeight: "900", letterSpacing: 1, textTransform: "uppercase", fontFamily: CZCIONKA }}>Kontynuuj karierę</Text>
              <Text numberOfLines={1} style={{ color: K.naZlocie, fontSize: 17, fontWeight: "900", fontFamily: CZCIONKA }}>{klub.nazwa}</Text>
              <Text numberOfLines={1} style={{ color: "rgba(29,20,5,0.72)", fontSize: 12, fontWeight: "700", fontFamily: CZCIONKA }}>{liga ? nazwaLigi(liga.nazwa) : ""} · sezon {sezonMenu}{czeka ? " · wczytywanie…" : ""}</Text>
            </View>
            <Text style={{ color: K.naZlocie, fontSize: 24, fontWeight: "900" }}>▶</Text>
          </Pressable>
        ) : null}

        <Pressable onPress={naNowa} style={({ pressed }) => [{ marginTop: stan ? 12 : 0, backgroundColor: stan ? K.karta : K.akcent, borderRadius: 16, padding: 15, flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: stan ? K.liniaMocna : K.akcent, opacity: pressed ? 0.9 : 1, ...cien }]}>
          <View style={{ width: 42, height: 42, borderRadius: 12, backgroundColor: stan ? K.karta2 : "rgba(0,0,0,0.12)", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: stan ? K.linia : "transparent" }}>
            <Text style={{ fontSize: 22, color: stan ? K.akcent : K.naZlocie, fontWeight: "900" }}>＋</Text>
          </View>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={{ color: stan ? K.tekst : K.naZlocie, fontSize: 17, fontWeight: "900", fontFamily: CZCIONKA }}>Nowa kariera</Text>
            <Text style={{ color: stan ? K.szary : "rgba(29,20,5,0.72)", fontSize: 12, fontWeight: "700", fontFamily: CZCIONKA }}>Wybierz ligę, województwo i klub</Text>
          </View>
          <Text style={{ color: stan ? K.akcent : K.naZlocie, fontSize: 22, fontWeight: "900" }}>›</Text>
        </Pressable>

        {/* Wczytaj grę */}
        <Pressable onPress={naWczytaj} style={({ pressed }) => [{ marginTop: 12, backgroundColor: K.karta, borderRadius: 16, padding: 15, flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: "rgba(255,255,255,0.12)", opacity: pressed ? 0.95 : 1, ...cien, ...web({ backgroundImage: "linear-gradient(160deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.02) 40%, rgba(0,0,0,0.25) 100%), linear-gradient(180deg, #1a2a40, #0d1726)", boxShadow: "0 6px 0 #03070d, 0 14px 26px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.14)", transform: pressed ? "translateY(4px)" : "none" }) }]}>
          <View style={{ width: 44, height: 44, borderRadius: 13, backgroundColor: K.karta2, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "rgba(255,255,255,0.14)", ...web({ backgroundImage: G.ciemny, boxShadow: "inset 0 1px 0 rgba(255,255,255,0.25), 0 3px 6px rgba(0,0,0,0.5)" }) }}>
            <Ikona nazwa="dyskietka" rozmiar={23} kolor={K.akcent} />
          </View>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={{ color: K.tekst, fontSize: 17, fontWeight: "900", fontFamily: CZCIONKA }}>Wczytaj grę</Text>
            <Text style={{ color: K.szary, fontSize: 12, fontWeight: "700", marginTop: 1, fontFamily: CZCIONKA }}>Twoje zapisane kariery</Text>
          </View>
          <Text style={{ color: K.akcent, fontSize: 22, fontWeight: "900" }}>›</Text>
        </Pressable>

        {/* Szybki mecz */}
        {naSzybki && <Pressable onPress={naSzybki} style={({ pressed }) => [{ marginTop: 12, backgroundColor: K.karta, borderRadius: 16, padding: 15, flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: "rgba(255,255,255,0.12)", opacity: pressed ? 0.95 : 1, ...cien, ...web({ backgroundImage: "linear-gradient(160deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.02) 40%, rgba(0,0,0,0.25) 100%), linear-gradient(180deg, #1a2a40, #0d1726)", boxShadow: "0 6px 0 #03070d, 0 14px 26px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.14)", transform: pressed ? "translateY(4px)" : "none" }) }]}>
          <View style={{ width: 44, height: 44, borderRadius: 13, backgroundColor: K.karta2, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "rgba(255,255,255,0.14)", ...web({ backgroundImage: G.ciemny, boxShadow: "inset 0 1px 0 rgba(255,255,255,0.25), 0 3px 6px rgba(0,0,0,0.5)" }) }}>
            <Ikona nazwa="blyskawica" rozmiar={23} kolor={K.akcent} />
          </View>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={{ color: K.tekst, fontSize: 17, fontWeight: "900", fontFamily: CZCIONKA }}>Szybki mecz</Text>
            <Text style={{ color: K.szary, fontSize: 12, fontWeight: "700", marginTop: 1, fontFamily: CZCIONKA }}>Dowolne dwie drużyny, mecz na żywo w 3D</Text>
          </View>
          <Text style={{ color: K.akcent, fontSize: 22, fontWeight: "900" }}>›</Text>
        </Pressable>}

        {naWyzwania && <Pressable onPress={naWyzwania} style={({ pressed }) => [{ marginTop: 12, backgroundColor: K.karta, borderRadius: 16, padding: 15, flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: "rgba(255,255,255,0.12)", opacity: pressed ? 0.95 : 1, ...cien, ...web({ backgroundImage: "linear-gradient(160deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.02) 40%, rgba(0,0,0,0.25) 100%), linear-gradient(180deg, #1a2a40, #0d1726)", boxShadow: "0 6px 0 #03070d, 0 14px 26px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.14)", transform: pressed ? "translateY(4px)" : "none" }) }]}>
          <View style={{ width: 44, height: 44, borderRadius: 13, backgroundColor: K.karta2, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "rgba(255,255,255,0.14)", ...web({ backgroundImage: G.ciemny, boxShadow: "inset 0 1px 0 rgba(255,255,255,0.25), 0 3px 6px rgba(0,0,0,0.5)" }) }}>
            <Ikona nazwa="cel" rozmiar={23} kolor={K.akcent} />
          </View>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={{ color: K.tekst, fontSize: 17, fontWeight: "900", fontFamily: CZCIONKA }}>Wyzwania</Text>
            <Text style={{ color: K.szary, fontSize: 12, fontWeight: "700", marginTop: 1, fontFamily: CZCIONKA }}>Scenariusze z celem: ratunek, z dna na szczyt, twierdza…</Text>
          </View>
          <Text style={{ color: K.akcent, fontSize: 22, fontWeight: "900" }}>›</Text>
        </Pressable>}

        {(() => { const n = okazjeDnia(new Date()).napis; return n ? <Text style={{ color: K.akcent, fontSize: 12.5, fontWeight: "800", textAlign: "center", marginTop: 14, fontFamily: CZCIONKA }}>{n}</Text> : null; })()}
        <View style={{ marginTop: 14, backgroundColor: "rgba(255,206,71,0.08)", borderRadius: 12, padding: 12, borderWidth: 1, borderColor: "rgba(255,206,71,0.25)" }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}><Ikona nazwa="zarowka" rozmiar={15} kolor={K.akcent} /><Text style={{ color: K.akcent, fontSize: 11, fontWeight: "900", letterSpacing: 1, fontFamily: CZCIONKA }}>CZY WIESZ, ŻE…</Text></View>
          <Text style={{ color: K.tekst, fontSize: 13, marginTop: 4, fontFamily: CZCIONKA }}>{ciek}</Text>
        </View>
        {Platform.OS === "web" && <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, rowGap: 8, marginTop: 10, justifyContent: "center" }}>
          <Pressable onPress={() => { ustawMuzyke(!muz); setMuz(!muz); }} style={{ paddingHorizontal: 12, minHeight: 40, justifyContent: "center", borderRadius: 20, borderWidth: 1, borderColor: K.liniaMocna }}><Text style={{ color: K.szary, fontSize: 12, fontFamily: CZCIONKA }}>{muz ? "🎵 Muzyka: wł." : "🔇 Muzyka: wył."}</Text></Pressable>
          <Pressable onPress={() => setOdtw(!odtw)} style={{ paddingHorizontal: 12, minHeight: 40, justifyContent: "center", borderRadius: 20, borderWidth: 1, borderColor: K.akcent }}><Text style={{ color: K.akcent, fontSize: 12, fontFamily: CZCIONKA }}>🎧 Soundtrack</Text></Pressable>
          {stan && <Pressable onPress={() => { const n = !biuro; window.localStorage?.setItem("dz_biuro", n ? "1" : "0"); setBiuro(n); }} style={{ paddingHorizontal: 12, minHeight: 40, justifyContent: "center", borderRadius: 20, borderWidth: 1, borderColor: K.liniaMocna }}><Text style={{ color: K.szary, fontSize: 12, fontFamily: CZCIONKA }}>{biuro ? "🗄 Tło: biuro" : "🏟 Tło: stadion"}</Text></Pressable>}
          <Pressable onPress={() => { ustawDzwieki(!dzw); setDzw(!dzw); }} style={{ paddingHorizontal: 12, minHeight: 40, justifyContent: "center", borderRadius: 20, borderWidth: 1, borderColor: K.liniaMocna }}><Text style={{ color: K.szary, fontSize: 12, fontFamily: CZCIONKA }}>{dzw ? "🔔 Dźwięki: wł." : "🔕 Dźwięki: wył."}</Text></Pressable>
        </View>}
        {odtw && <View style={{ marginTop: 10 }}><Odtwarzacz kompakt /></View>}

        {stan && <Text style={{ color: K.szary, fontSize: 11, textAlign: "center", marginTop: 12, opacity: 0.8, fontFamily: CZCIONKA }}>Nowa kariera nadpisze obecny autozapis (zapisy w „Wczytaj grę” zostają).</Text>}
        <Text style={{ color: K.szary, fontSize: 10.5, textAlign: "center", marginTop: 22, opacity: 0.55, fontFamily: CZCIONKA }}>
          {new Set(SCIEZKI.map((s) => s.nazwa.split(" — ")[0].trim()).filter((p) => !/losow/i.test(p))).size} województw · od klasy C po Ekstraklasę{Platform.OS === "web" && (window as any).__WERSJA ? ` · v.${(window as any).__WERSJA}` : ""}{Platform.OS === "web" && !grafika3D() ? " · 3D wyłączone w Więcej → Grafika" : ""}
        </Text>
        <Text style={{ color: K.szary, fontSize: 10.5, textAlign: "center", marginTop: 6, marginBottom: 8, opacity: 0.55, fontFamily: CZCIONKA }}>
          © {new Date().getFullYear()} McPelle. All rights reserved. · A McPelle project
        </Text>
      </View>
      </Animated.ScrollView>

      {/* SCENA TYTUŁOWA (nad listą) */}
      <Animated.View style={{ position: "absolute", top: 0, left: 0, right: 0, height: wysSceny, transform: [{ translateY: it([0, -zwin]) }] }}>
        <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, overflow: "hidden", borderBottomWidth: 2, borderBottomColor: K.akcent, backgroundColor: K.tlo }}>
          <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}>{Platform.OS === "web" ? (stan && biuro && grafika3D() ? <Biuro3D s={stan} klub={klub!} /> : <Stadion3DMenu s={stan} klub={stan ? klub! : KLUB_DEMO} />) : <TloStadion />}</View>
          {/* maska góry kadru: niebo sceny 3D (niebieski pas u góry na iPhonie) przechodzi w kolor nocnego stadionu, nie w błękit */}
          <View pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(5,8,14,0.35)", ...web({ backgroundColor: "transparent", backgroundImage: "linear-gradient(180deg, #05080e 0%, rgba(5,8,14,0.92) 14%, rgba(5,8,14,0.55) 30%, rgba(5,8,14,0.3) 48%, rgba(5,8,14,0.38) 100%)" }) }} />
          {/* przyciemnienie zwiniętego paska — logo czytelne na każdej scenie */}
          <Animated.View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: H_MIN + 20, backgroundColor: "rgba(5,8,14,0.82)", opacity: it([0, 1]) }} />
        </View>
        {/* logo gry (Inkscape): tarcza z „9” i napis — w pełnej scenie jedno pod drugim, w pasku obok siebie */}
        <Animated.Image pointerEvents="none" source={{ uri: LOGO_TARCZA }} resizeMode="contain" style={{ position: "absolute", width: 132, height: hT, left: szer / 2 - 66, top: yT - hT / 2, transform: [{ translateX: it([0, -razem / 2 + wT / 2]) }, { translateY: it([0, yPasek - yT]) }, { scale: it([1, skT]) }] }} />
        {/* napis: pełny gaśnie w pierwszej części zwijania (tarcza przejeżdża nad pustym miejscem), w pasku pojawia się mały obok tarczy */}
        <Animated.Image pointerEvents="none" source={{ uri: LOGO_NAPIS }} resizeMode="contain" style={{ position: "absolute", width: 300, height: hN, left: szer / 2 - 150, top: yN - hN / 2, opacity: it3([1, 0, 0]), transform: [{ translateY: it([0, zwin * 0.3]) }, { scale: it3([1, 0.82, 0.82]) }] }} />
        <Animated.Image pointerEvents="none" source={{ uri: LOGO_NAPIS }} resizeMode="contain" style={{ position: "absolute", width: wN, height: hN * skN, left: szer / 2 + razem / 2 - wN, top: yPasek - (hN * skN) / 2, opacity: it3([0, 0, 1]) }} />
        {/* miękkie wygaszenie górnej krawędzi listy pod sceną */}
        <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: wysSceny, height: 26, ...web({ backgroundImage: "linear-gradient(180deg, rgba(7,12,20,0.95) 0%, rgba(7,12,20,0) 100%)" }) }} />
      </Animated.View>
    </View>
  );
}
