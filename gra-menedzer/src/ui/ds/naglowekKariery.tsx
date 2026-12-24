// Nagłówek kariery — JEDEN dla kariery menedżera (App.tsx) i kariery zawodnika (ui/zawodnik/KarieraZawodnika.tsx), łatka 2.1.9.
// Wiersz 1: „‹ Menu”, herb klubu z rokiem założenia, nazwa klubu i przydomek, „Nowa”. Wiersz 2: logo i nazwa rozgrywek,
// „kolejka X/Y · sezon”, kafel z kwotą (menedżer: budżet klubu; zawodnik: portfel). Pod spodem żywa scena 3D zakładki.
// Komputer / tablet poziomo: boczny pasek z tym samym znakiem gry u góry i „Menu główne / Nowa kariera” na dole.
import { Image, Platform, Pressable, Text, View } from "react-native";
import { zl } from "../../engine/losuj";
import { ileKolejek, mojaLiga } from "../../engine/sezon";
import type { StanGry } from "../../engine/types";
import { Herb, nazwaPierwszejDruzyny } from "../Herb";
import { LogoLigi } from "../LogoLigi";
import { TekstJednaLinia } from "../TekstJednaLinia";
import { TEKST_MIN } from "./tokeny";
import { AnimLiczba } from "../KafelkiPulpitu";
import { koloryMotywu, M, motywKlubu } from "../motyw";
import { przydomek } from "../../data/przydomki";
import { rokZalozenia } from "../../data/zalozenie";
import { nazwaLigi } from "../../data/nazwyLigOficjalne";
import { LOGO_NAPIS, LOGO_NAPIS_WH } from "../zasoby/logo";
import { PodtytulGry } from "../menu/PodtytulGry";
import { leniwy } from "../leniwe/leniwy";
import { grafika3D } from "../leniwe/grafika";
import { CZCIONKA, cien, CIENIE, G, K, st, web } from "../styl";
import type { Uklad } from "./responsywnosc";

/** Rozgrywki w drugim wierszu (domyślnie liga klubu; kariera zawodnika juniora: liga juniorów U-17 / U-19 — bez `poziom`,
 *  żeby logo nie udawało ligi seniorów tego szczebla). */
export interface RozgrywkiNaglowka { nazwa: string; poziom?: number; kolejka: number; ile: number }
/** Kafel z kwotą po prawej (domyślnie budżet klubu). */
export interface KafelNaglowka { wartosc: number; format: (n: number) => string; etykieta: string; kolor?: string }

// scena 3D paska nagłówka (szatnia, tablica tabeli, sala negocjacji…) — osobny kawałek JS, dochodzi po pokazaniu kariery
export const ScenaNaglowka = leniwy<{ s: StanGry; zakladka: string }>(() => import("../tlo3d/ScenaNaglowka").then((m) => m.ScenaNaglowka), { opoznij: 900 });

// boczny pasek (komputer): znak gry u góry, Menu i Nowa kariera na dole
export function GoraPaska() {
  return (
    <View style={{ alignItems: "center", paddingHorizontal: 16, paddingTop: 6, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.08)" }}>
      <Image source={{ uri: LOGO_NAPIS }} resizeMode="contain" style={{ width: 168, height: 168 * (LOGO_NAPIS_WH?.[1] ?? 1) / (LOGO_NAPIS_WH?.[0] ?? 4) }} />
      <PodtytulGry rozmiar={10} />
    </View>
  );
}
export function DolPaska({ onMenu, onNowa }: { onMenu: () => void; onNowa: () => void }) {
  const P = ({ t, ik, on, opis }: { t: string; ik: string; on: () => void; opis: string }) => (
    <Pressable onPress={on} accessibilityRole="button" accessibilityLabel={opis} style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 10, minHeight: 44, paddingHorizontal: 12, borderRadius: 10, backgroundColor: pressed ? "rgba(255,255,255,0.06)" : "transparent" })}>
      <Text style={{ color: K.akcent, fontSize: 18, width: 24, textAlign: "center", fontWeight: "900" }}>{ik}</Text>
      <Text style={{ color: "#c9d6e6", fontSize: 14, fontWeight: "700", fontFamily: CZCIONKA }}>{t}</Text>
    </Pressable>
  );
  return (
    <View style={{ paddingHorizontal: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.08)", gap: 2 }}>
      <P t="Menu główne" ik="‹" on={onMenu} opis="Menu główne" />
      <P t="Nowa kariera" ik="+" on={onNowa} opis="Nowa kariera" />
      <Text style={{ color: "rgba(255,255,255,0.35)", fontSize: 11, fontFamily: CZCIONKA, paddingHorizontal: 12, marginTop: 6 }}>Esc — wstecz · 1–6 — zakładki</Text>
    </View>
  );
}

export function NaglowekKariery({ s, zakladka, u, onMenu, onNowa, rozgrywki, kafel }: { s: StanGry; zakladka: string; u: Uklad; onMenu: () => void; onNowa: () => void; rozgrywki?: RozgrywkiNaglowka; kafel?: KafelNaglowka }) {
  const klub = s.kluby[s.mojKlub];
  const liga = rozgrywki ? { nazwa: rozgrywki.nazwa } : mojaLiga(s);
  const ile = rozgrywki ? rozgrywki.ile : ileKolejek(s);
  const kol = rozgrywki ? rozgrywki.kolejka : Math.min(ile, (s.kolejka ?? 0) + 1);
  const kaf: KafelNaglowka = kafel ?? { wartosc: klub.kasa, format: zl, etykieta: "Budżet" };
  const mot = koloryMotywu(s.kluby[s.mojKlub]?.nazwa ?? "");
  const akc = motywKlubu() ? M.akcent : K.akcent;
  // smaczki: przydomek (z danych albo tożsamości klubu), rok założenia pod herbem, odznaka ligi przy herbie
  const baza = nazwaPierwszejDruzyny(klub.nazwa) ?? klub.nazwa;
  const pd = klub.tozsamosc?.przydomek || przydomek(baza);
  const rok = klub.zalozony ?? rokZalozenia(baza);
  // wielkość nagłówka wg układu (ds/responsywnosc): telefon 1, tablet 1,3, komputer 1,5 (do tego skala całego interfejsu)
  const f = u.typ === "desktop" ? 1.5 : u.typ === "tablet" ? 1.3 : 1;
  const fs = (v: number) => Math.round(v * f * 10) / 10;
  const dl = klub.nazwa.length;
  return (
    <View style={[{ paddingHorizontal: 12 * Math.min(f, 1.5), paddingTop: Platform.OS === "android" ? 32 : 9 * f, paddingBottom: 9 * f, backgroundColor: K.tlo, borderBottomWidth: 1, borderBottomColor: K.zlotoLinia, overflow: "hidden", ...cien, ...web({ backgroundImage: `linear-gradient(100deg, ${mot.tlo}66 0%, rgba(8,13,22,0.96) 38%, rgba(6,10,17,0.98) 100%)`, boxShadow: CIENIE.naglowek }) }]}>
      {/* scena 3D zakładki pod treścią paska + gradient czytelności (napisy zawsze na ciemnym tle po lewej) */}
      {Platform.OS === "web" && grafika3D() ? <>
        <ScenaNaglowka s={s} zakladka={zakladka} />
        <View pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, ...web({ backgroundImage: `linear-gradient(100deg, ${mot.tlo}55 0%, ${mot.tlo}00 34%), ${G.naglowek}` }) }} />
      </> : null}
      {/* P6: bez pasków w barwach klubu u góry (czytały się jak niebieski pasek) — złota linia u dołu z motywu */}
      <View style={st.wiersz}>
      {u.boczneMenu ? null : <Pressable onPress={onMenu} style={({ pressed }) => [{ flexDirection: "row", alignItems: "center", minHeight: 44, minWidth: 44, paddingVertical: 6, paddingHorizontal: 8, borderRadius: 12, backgroundColor: "rgba(0,0,0,0.22)", borderWidth: 1, borderColor: "rgba(255,255,255,0.22)", marginRight: 8, opacity: pressed ? 0.8 : 1 }]}>
        <Text style={{ color: akc, fontSize: 16, fontWeight: "900", marginRight: 2 }}>‹</Text>
        <Text style={{ color: "#fff", fontSize: fs(11), fontWeight: "800", fontFamily: CZCIONKA }}>Menu</Text>
      </Pressable>}
      <View style={{ alignItems: "center" }}>
        {/* herb bez tła (zasada gry: herby i emblematy bez kafelka/obrysu) — czytelność daje ciemny gradient nagłówka po lewej */}
        <Herb klub={klub} rozmiar={Math.round(40 * f)} />
        {rok ? <Text style={{ color: "rgba(255,255,255,0.7)", fontSize: Math.max(TEKST_MIN, fs(8.5)), fontWeight: "800", letterSpacing: 0.6, marginTop: 2, fontFamily: CZCIONKA }}>EST. {rok}</Text> : null}
      </View>
      <View style={{ flex: 1, marginLeft: 12 * f }}>
        <Text numberOfLines={2} style={{ color: "#fff", fontWeight: "900", fontSize: fs(dl > 24 ? 13 : dl > 16 ? 15 : 17), lineHeight: fs(dl > 24 ? 16 : dl > 16 ? 18 : 21), letterSpacing: 0.2 * f, textTransform: "uppercase", fontFamily: CZCIONKA, ...web({ textShadow: "0 2px 8px rgba(0,0,0,0.7)" }) }}>{klub.nazwa}</Text>
        {pd ? <Text numberOfLines={1} style={{ color: akc, fontSize: fs(11), fontWeight: "800", fontStyle: "italic", marginTop: 1, fontFamily: CZCIONKA }}>„{pd}”</Text> : null}
      </View>
      {u.boczneMenu ? null : <Pressable onPress={onNowa} style={({ pressed }) => [{ marginLeft: 6, minHeight: 44, minWidth: 44, justifyContent: "center", backgroundColor: "rgba(0,0,0,0.22)", borderWidth: 1, borderColor: "rgba(255,255,255,0.22)", borderRadius: 14, paddingHorizontal: 12, paddingVertical: 6, opacity: pressed ? 0.8 : 1 }]}>
        <Text style={{ color: "#fff", fontSize: fs(11), fontWeight: "800", fontFamily: CZCIONKA }}>Nowa</Text>
      </Pressable>}
      </View>
      {/* drugi rząd: pełna nazwa ligi + kolejka/sezon i budżet — nic się nie ucina */}
      <View style={[st.wiersz, { marginTop: 7 * f, gap: 8 * f }]}>
        {/* emblemat ligi jako plakietka z generatora kontrastu (scripts/loga-lig/kontrast.py) — nigdy nie zlewa się z tłem, nie zasłania herbu */}
        {liga?.nazwa ? <LogoLigi nazwa={liga.nazwa} poziom={rozgrywki ? rozgrywki.poziom : klub.poziom} rozmiar={Math.round(22 * f)} maxSzer={Math.round(44 * f)} znak plakietka /> : null}
        <View style={{ flex: 1 }}>
          <TekstJednaLinia rozmiar={fs(11.5)} min={Math.max(TEKST_MIN, fs(8.5))} style={{ color: "rgba(255,255,255,0.85)", fontWeight: "800", fontFamily: CZCIONKA }}>{liga?.nazwa ? nazwaLigi(liga.nazwa) : "Liga"}</TekstJednaLinia>
          <Text numberOfLines={1} style={{ color: "rgba(255,255,255,0.6)", fontSize: fs(10.5), fontWeight: "700", fontFamily: CZCIONKA }}>kolejka {kol}/{ile} · sezon {s.sezon}/{String((s.sezon + 1) % 100).padStart(2, "0")}</Text>
        </View>
        <View style={{ alignItems: "flex-end", paddingHorizontal: 10 * f, paddingVertical: 3 * f, borderRadius: 10 * f, backgroundColor: "rgba(255,206,71,0.10)", borderWidth: 1, borderColor: "rgba(255,206,71,0.35)" }}>
          <AnimLiczba wartosc={kaf.wartosc} format={kaf.format} style={{ color: kaf.kolor ?? K.akcent, fontSize: fs(14), fontWeight: "900", fontFamily: CZCIONKA }} />
          <Text style={{ color: "rgba(255,255,255,0.6)", fontSize: Math.max(TEKST_MIN, fs(9)), fontWeight: "700", letterSpacing: 1, textTransform: "uppercase", fontFamily: CZCIONKA }}>{kaf.etykieta}</Text>
        </View>
      </View>
    </View>
  );
}
