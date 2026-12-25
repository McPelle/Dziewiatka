// Klocki pozostałych ekranów gry (#69, etap 4) — menu startowe, kreator nowej kariery, Szybki mecz, Wyzwania, Wczytaj,
// przedmecz i raport meczu, Taktyka, Reprezentacje, Więcej, arkusze klubu (Trening, Akademia, Sztab, Finanse) i Sponsorzy.
// Ten sam język co ds/ekrany (etap 3): karta w barwach motywu (motyw.M — zmienne CSS barw klubu; poza karierą złoto gry),
// pasek akcentu z lewej, ukośny połysk, wersaliki z rozstrzeleniem, cyfry tabelaryczne, ikony wektorowe zamiast emoji.
//  • PasekLiczb      — „tablica wyników” 2–4 liczb (jak pasek NaglowekZakladki, ale samodzielna karta: w arkuszach pod NaglowekArkusza);
//  • KartaWyboru     — wiersz wyboru (liga, województwo, grupa, klub, wyzwanie, zapis): znak, tytuł, podtytuł, akcja „Wybierz”;
//  • PrzyciskMenu    — duży kafel menu startowego (główny w złocie / drugi w granacie), ikona w kafelku 3D;
//  • TablicaMeczu    — zestawienie meczu jak grafika TV: herby, nazwy, „VS” albo wynik w szklanej tablicy, nadtytul/podtytuł;
//  • KrokiKreatora   — kroki kreatora (Liga → Grupa → Klub) z kropkami postępu;
//  • ChipIkony       — chip 44 px z ikoną wektorową (rzędy zakładek ekranów: Reprezentacje, Sponsorzy, tryby gry);
//  • Przelacznik     — przełącznik wł./wył. z celem dotyku 44 px.
// Zasady: tokeny ds/tokeny, cele dotyku ≥ 44 px, animacje wyłącznie transform/opacity przez ds/ruch (anim/kaskada — same
// wyłączają się w trybie lekkim i przy „ogranicz ruch”), rozmiary tylko z useUklad (bez własnych progów).
import { memo, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { IKONY, Ikona, KafelIkony, ikonaDla, rozdzielEmoji } from "../Ikona";
import { M, akcentA } from "../motyw";
import { G } from "../styl";
import { CIEN, DOTYK, GRAD, KOL, ODST, PROM, RUCH, TYP, WEB } from "./tokeny";
import { anim, kaskada, ozdobnyRuch } from "./ruch";
import { useUklad } from "./responsywnosc";
import { etykietaLiczby, rozmiarLiczby, type StatNaglowka } from "./ekrany";

const web = (o: Record<string, unknown>) => (WEB ? (o as object) : {});
/** Tło karty w barwach motywu — to samo co NaglowekZakladki (radialna poświata akcentu + gradient tła klubu). */
const TLO_KARTY = () => web({ backgroundImage: `radial-gradient(120% 140% at 0% 0%, ${akcentA(0.18)} 0%, transparent 52%), linear-gradient(115deg, ${M.tloKlubu} 0%, rgba(14,24,38,0.97) 56%, rgba(6,10,17,0.98) 100%)` });
const POLYSK = () => web({ backgroundImage: "linear-gradient(112deg, transparent 0 62%, rgba(255,255,255,0.045) 62% 70%, transparent 70% 100%)" });

/** Samodzielna „tablica wyników”: 2–4 liczby z etykietami, przegrody, kaskadowe wejście. `wKarcie` — bez marginesów poziomych
 *  (w arkuszu z własnym paddingiem). */
export const PasekLiczb = memo(function PasekLiczb({ statystyki, styl, wKarcie, tytul }: { statystyki: StatNaglowka[]; styl?: object; wKarcie?: boolean; tytul?: string }) {
  const u = useUklad();
  const duzy = u.typ !== "telefon";
  if (!statystyki.length) return null;
  return (
    <View style={[{ marginHorizontal: wKarcie ? 0 : ODST.m, marginTop: ODST.s, borderRadius: PROM.l, overflow: "hidden", borderWidth: 1, borderColor: M.akcentBrzeg, backgroundColor: KOL.pow1, ...CIEN[1], ...TLO_KARTY(), ...anim("wejscie", { czas: RUCH.sredni }) }, styl]}>
      <View pointerEvents="none" style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 4, backgroundColor: M.akcent }} />
      {tytul ? <Text numberOfLines={1} style={[TYP.etykieta, { color: M.akcent, letterSpacing: 2, fontSize: 10.5, paddingLeft: ODST.l, paddingTop: ODST.s }]}>{tytul}</Text> : null}
      <View style={{ flexDirection: "row", paddingLeft: 4 }}>
        {statystyki.map((st, i) => (
          <View key={st.e} style={{ flex: 1, minWidth: 0, paddingVertical: duzy ? ODST.m : ODST.s + 2, paddingHorizontal: 4, alignItems: "center", justifyContent: "center", borderLeftWidth: i ? 1 : 0, borderLeftColor: "rgba(255,255,255,0.07)", ...kaskada(i + 1, 50) }}>
            {typeof st.v === "string" || typeof st.v === "number"
              ? <Text numberOfLines={1} style={[duzy ? TYP.h2 : TYP.h3, { color: st.kolor ?? KOL.tekst, fontWeight: "900" }, rozmiarLiczby(String(st.v), duzy, statystyki.length, u.szer)]}>{st.v}</Text>
              : <View style={{ minHeight: duzy ? 24 : 21, justifyContent: "center" }}>{st.v}</View>}
            <Text numberOfLines={1} style={[TYP.etykieta, { color: KOL.tekst3, marginTop: 2 }, etykietaLiczby(st.e, duzy, statystyki.length, u.szer)]}>{st.e}</Text>
          </View>
        ))}
      </View>
    </View>
  );
});

/** Wiersz wyboru (karta): znak po lewej (herb, logo ligi, ikona), tytuł, podtytuł, opcjonalny `dodatek` (np. OVR), po prawej
 *  pigułka akcji (`akcja`, np. „Wybierz ›”) albo strzałka. Cała karta to cel dotyku (≥ 64 px). `wyrozniona` — złota ramka. */
export const KartaWyboru = memo(function KartaWyboru({ znak, ikona, tytul, podtytul, dodatek, akcja, onPress, wyrozniona, zaznaczona, indeks = 0, etykieta, styl, linieTytulu = 1, dodatekPodTekstem }: {
  znak?: ReactNode; ikona?: string; tytul: string; podtytul?: string; dodatek?: ReactNode; akcja?: string; onPress: () => void;
  wyrozniona?: boolean; zaznaczona?: boolean; indeks?: number; etykieta?: string; styl?: object; linieTytulu?: number;
  /** na telefonie `dodatek` pod podtytułem zamiast obok (długi podtytuł + szeroki dodatek) */ dodatekPodTekstem?: boolean;
}) {
  const u = useUklad();
  const ak = wyrozniona || zaznaczona;
  // P7 (punkt 53): na telefonie dodatek (gwiazdki, OVR, opis) pod tekstem — obok ścieśniał podtytuł do „Realia polskiej pił…”
  const dodatekPod = !!dodatek && !!dodatekPodTekstem && u.typ === "telefon";
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={etykieta ?? (podtytul ? `${tytul}, ${podtytul}` : tytul)} accessibilityState={zaznaczona ? { selected: true } : undefined}
      style={({ pressed }) => [{
        flexDirection: "row", alignItems: "center", gap: ODST.m, minHeight: 64, marginHorizontal: ODST.m, marginTop: ODST.s, paddingVertical: ODST.s + 2, paddingLeft: ODST.l, paddingRight: ODST.m,
        borderRadius: PROM.l, overflow: "hidden", borderWidth: ak ? 1.5 : 1, borderColor: ak ? M.akcent : KOL.linia, backgroundColor: KOL.pow1, ...CIEN[1],
        ...web({ backgroundColor: "rgba(14,24,38,0.97)", backgroundImage: ak ? GRAD.kartaWyrozniona : GRAD.karta }),
        transform: [{ scale: pressed ? 0.98 : 1 }], ...kaskada(indeks, 30),
      }, styl]}>
      {ak ? <View pointerEvents="none" style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 4, backgroundColor: M.akcent }} /> : null}
      {znak ? <View style={{ minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" }}>{znak}</View>
        : ikona ? <KafelIkony znak={ikonaDla(ikona) ? ikona : undefined} nazwa={ikonaDla(ikona) ? undefined : ikona} rozmiar={u.typ === "telefon" ? 42 : 48} /> : null}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={linieTytulu} style={[TYP.trescMocna, { color: KOL.tekst, fontSize: tytul.length > 22 ? 14.5 : 15.5, fontWeight: "800" }]}>{tytul}</Text>
        {podtytul ? <Text numberOfLines={3} style={[TYP.maly, { color: KOL.tekst3, marginTop: 1, fontSize: 12.5 }]}>{podtytul}</Text> : null}
        {dodatekPod ? <View style={{ marginTop: 4, alignSelf: "flex-start" }}>{dodatek}</View> : null}
      </View>
      {dodatekPod ? null : dodatek}
      {akcja ? (
        <View style={{ minHeight: 36, paddingHorizontal: 12, borderRadius: PROM.pelny, justifyContent: "center", backgroundColor: akcentA(0.14), borderWidth: 1, borderColor: M.akcentBrzeg }}>
          <Text numberOfLines={1} style={[TYP.mikro, { color: M.akcent, fontSize: 12.5, fontWeight: "900" }]}>{akcja}</Text>
        </View>
      ) : <Text style={{ color: M.akcent, fontSize: 22, fontWeight: "900", marginLeft: 2 }}>›</Text>}
    </Pressable>
  );
});

/** Duży kafel menu startowego. `glowny` — złoty (akcja główna), inaczej granat ze szklanym połyskiem. `znak` zastępuje
 *  ikonę (np. herb klubu przy „Kontynuuj karierę”). Wciśnięcie: zjazd o 3 px (transform), bez animacji układu. */
export const PrzyciskMenu = memo(function PrzyciskMenu({ tytul, podpis, nadtytul, ikona, znak, onPress, glowny, indeks = 0, prawy }: {
  tytul: string; podpis?: string; nadtytul?: string; ikona?: string; znak?: ReactNode; onPress: () => void; glowny?: boolean; indeks?: number; prawy?: string;
}) {
  const tekst = glowny ? KOL.naAkcencie ?? "#1d1405" : KOL.tekst;
  const tekst2 = glowny ? "rgba(29,20,5,0.74)" : KOL.tekst3;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={podpis ? `${tytul}. ${podpis}` : tytul}
      style={({ pressed }) => [{
        flexDirection: "row", alignItems: "center", gap: ODST.m, minHeight: 72, marginTop: ODST.m, paddingVertical: ODST.m, paddingHorizontal: ODST.l - 2, borderRadius: PROM.l,
        borderWidth: 1, borderColor: glowny ? "#c48a0d" : "rgba(255,255,255,0.12)", backgroundColor: glowny ? "#ffce47" : KOL.pow2, ...CIEN[1],
        ...web(glowny
          ? { backgroundImage: G.zloto, boxShadow: `0 ${pressed ? 2 : 6}px 0 #9c6a07, 0 16px 30px rgba(0,0,0,0.5), 0 0 24px rgba(255,206,71,0.32), inset 0 2px 0 rgba(255,255,255,0.75)` }
          : { backgroundImage: "linear-gradient(160deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.02) 40%, rgba(0,0,0,0.25) 100%), linear-gradient(180deg, #1a2a40, #0d1726)", boxShadow: `0 ${pressed ? 2 : 6}px 0 #03070d, 0 14px 26px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.14)` }),
        transform: [{ translateY: pressed ? 4 : 0 }], ...kaskada(indeks + 1, 45),
      }]}>
      {/* połysk ukośny — ten sam motyw co belki ekranów i kurtyna przejść */}
      <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, borderRadius: PROM.l, ...POLYSK() }} />
      {znak ? <View style={{ width: 46, height: 46, alignItems: "center", justifyContent: "center" }}>{znak}</View>
        : ikona ? (glowny
          ? <View style={{ width: 46, height: 46, borderRadius: 13, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(0,0,0,0.12)", borderWidth: 1, borderColor: "rgba(0,0,0,0.12)" }}><Ikona nazwa={ikona} rozmiar={25} kolor="#1d1405" /></View>
          : <KafelIkony nazwa={ikona} rozmiar={46} kolor={KOL.zloto} />) : null}
      <View style={{ flex: 1, minWidth: 0 }}>
        {nadtytul ? <Text numberOfLines={1} style={[TYP.etykieta, { color: glowny ? tekst : KOL.zloto, fontSize: 10.5, letterSpacing: 1.6 }]}>{nadtytul}</Text> : null}
        <Text numberOfLines={2} style={[TYP.h3, { color: tekst, fontSize: 17, fontWeight: "900" }]}>{tytul}</Text>
        {podpis ? <Text numberOfLines={2} style={[TYP.maly, { color: tekst2, fontSize: 12, fontWeight: "700", marginTop: 1 }]}>{podpis}</Text> : null}
      </View>
      <Text style={{ color: glowny ? tekst : KOL.zloto, fontSize: prawy ? 20 : 24, fontWeight: "900" }}>{prawy ?? "›"}</Text>
    </Pressable>
  );
});

export interface StronaMeczu { znak: ReactNode; nazwa: string; moj?: boolean; podpis?: string }
/** Zestawienie meczu jak grafika TV: dwie strony (herb + nazwa), pośrodku „VS” albo wynik w szklanej tablicy, nad nimi
 *  nadtytuł (rozgrywki), pod nimi podtytuł (stadion, godzina). `wynikPodpis` — napis pod wynikiem (KONIEC, karne…). */
export const TablicaMeczu = memo(function TablicaMeczu({ dom, gosc, wynik, wynikPodpis, nadtytul, podtytul, styl, wKarcie, dodatek }: {
  dom: StronaMeczu; gosc: StronaMeczu; wynik?: [number | string, number | string] | null; wynikPodpis?: string; nadtytul?: string; podtytul?: string; styl?: object; wKarcie?: boolean; dodatek?: ReactNode;
}) {
  const u = useUklad();
  const duzy = u.typ !== "telefon";
  const Strona = ({ x, i }: { x: StronaMeczu; i: number }) => (
    <View style={{ flex: 1, minWidth: 0, alignItems: "center", ...anim(i ? "wejscie-bok" : "wejscie", { czas: RUCH.wolny, opoznienie: 60 }) }}>
      <View style={{ ...web({ filter: `drop-shadow(0 4px 10px rgba(0,0,0,0.55))` }) }}>{x.znak}</View>
      <Text numberOfLines={2} style={[TYP.trescMocna, { color: KOL.tekst, fontSize: x.nazwa.length > 18 ? 12.5 : 13.5, lineHeight: 17, textAlign: "center", marginTop: ODST.s, fontWeight: x.moj ? "900" : "700" }]}>{x.nazwa}</Text>
      {x.podpis ? <Text numberOfLines={1} style={[TYP.mikro, { color: KOL.tekst3, marginTop: 1 }]}>{x.podpis}</Text> : null}
      {x.moj ? <View style={{ marginTop: 4, width: 22, height: 3, borderRadius: 2, backgroundColor: M.akcent }} /> : null}
    </View>
  );
  return (
    <View style={[{ marginHorizontal: wKarcie ? 0 : ODST.m, marginTop: ODST.m, borderRadius: PROM.l, overflow: "hidden", borderWidth: 1, borderColor: M.akcentBrzeg, backgroundColor: KOL.pow1, ...CIEN[2], ...TLO_KARTY(), ...anim("wejscie", { czas: RUCH.sredni }) }, styl]}>
      <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, ...POLYSK() }} />
      <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: 0, height: 3, backgroundColor: M.akcent, opacity: 0.85 }} />
      {nadtytul ? <Text numberOfLines={1} style={[TYP.etykieta, { color: M.akcent, letterSpacing: 2, fontSize: 10.5, textAlign: "center", marginTop: ODST.m }]}>{nadtytul}</Text> : null}
      <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: ODST.m, paddingTop: nadtytul ? ODST.s : ODST.l, paddingBottom: ODST.m, gap: ODST.s }}>
        <Strona x={dom} i={0} />
        {wynik ? (
          <View style={{ alignItems: "center", paddingHorizontal: duzy ? 18 : 14, paddingVertical: 6, borderRadius: PROM.m, backgroundColor: "rgba(0,0,0,0.45)", borderWidth: 1, borderColor: KOL.liniaMocna,
            ...web({ backgroundImage: "linear-gradient(180deg, #2a2f36 0%, #07090c 55%, #000 100%)", boxShadow: "inset 0 2px 6px rgba(0,0,0,0.6), 0 1px 0 rgba(255,255,255,0.08)" }), ...anim("skala", { czas: RUCH.wolny, opoznienie: 120 }) }}>
            <Text style={[TYP.wyswietlacz, { color: "#fff", fontSize: duzy ? 38 : 32, lineHeight: duzy ? 42 : 36, letterSpacing: 1 }]}>{wynik[0]}<Text style={{ color: KOL.tekst3 }}>:</Text>{wynik[1]}</Text>
            {wynikPodpis ? <Text style={[TYP.etykieta, { color: KOL.tekst3, fontSize: 10, letterSpacing: 1.6 }]}>{wynikPodpis}</Text> : null}
          </View>
        ) : (
          <View style={{ alignItems: "center", justifyContent: "center", width: duzy ? 64 : 54, ...anim("skala", { czas: RUCH.wolny, opoznienie: 120 }) }}>
            <Text style={[TYP.h1, { color: M.akcent, fontStyle: "italic", fontSize: duzy ? 30 : 26 }, web({ textShadow: `0 0 18px ${akcentA(0.55)}` })]}>VS</Text>
          </View>
        )}
        <Strona x={gosc} i={1} />
      </View>
      {podtytul ? (
        <View style={{ borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.07)", backgroundColor: "rgba(0,0,0,0.22)", paddingVertical: ODST.s, paddingHorizontal: ODST.m }}>
          <Text numberOfLines={2} style={[TYP.maly, { color: KOL.tekst2, textAlign: "center", fontSize: 12.5 }]}>{podtytul}</Text>
        </View>
      ) : null}
      {dodatek}
    </View>
  );
});

/** Kroki kreatora: numerowane kropki połączone kreską, bieżący krok w akcencie (z pulsującą obwódką tylko w pełnym ruchu). */
export const KrokiKreatora = memo(function KrokiKreatora({ kroki, aktywny, styl }: { kroki: string[]; aktywny: number; styl?: object }) {
  return (
    <View accessibilityRole="progressbar" accessibilityLabel={`Krok ${aktywny + 1} z ${kroki.length}: ${kroki[aktywny] ?? ""}`}
      style={[{ flexDirection: "row", alignItems: "center", marginHorizontal: ODST.l, marginTop: ODST.m }, styl]}>
      {kroki.map((k, i) => {
        const zrobiony = i < aktywny, teraz = i === aktywny;
        // 1.12: przy 4+ krokach (kreatory zawodnika, klubu, menedżera) na wąskim ekranie nazwy nachodziły na siebie — nazwa tylko bieżącego kroku
        const zNazwa = kroki.length <= 3 || teraz;
        return (
          <View key={k} style={[{ flexDirection: "row", alignItems: "center" }, i < kroki.length - 1 ? (teraz && kroki.length > 3 ? { flexGrow: 1, flexShrink: 0, flexBasis: "auto" } : { flex: 1, minWidth: 0 }) : null]}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexShrink: zNazwa && kroki.length > 3 ? 0 : 1, minWidth: 0 }}>
              <View style={{ width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center", backgroundColor: zrobiony ? M.akcent : teraz ? akcentA(0.18) : "rgba(255,255,255,0.05)", borderWidth: 1.5, borderColor: zrobiony || teraz ? M.akcent : KOL.liniaMocna }}>
                {zrobiony ? <Ikona nazwa="zaznacz" rozmiar={13} kolor={KOL.naAkcencie} grubosc={3} /> : <Text style={[TYP.mikro, { color: teraz ? M.akcent : KOL.tekst3, fontSize: 11 }]}>{i + 1}</Text>}
              </View>
              {zNazwa ? <Text numberOfLines={1} style={[TYP.etykieta, { fontSize: 10, letterSpacing: 1, flexShrink: kroki.length > 3 ? 0 : 1, color: teraz ? "#fff" : zrobiony ? KOL.tekst2 : KOL.tekst3 }]}>{k}</Text> : null}
            </View>
            {i < kroki.length - 1 ? <View style={{ flex: 1, height: 2, marginHorizontal: 8, borderRadius: 1, backgroundColor: zrobiony ? M.akcent : KOL.linia, opacity: zrobiony ? 0.8 : 1 }} /> : null}
          </View>
        );
      })}
    </View>
  );
});

/** Chip z ikoną wektorową (emoji z mapy Ikona albo nazwa ikony) — cel dotyku 44 px, aktywny w akcencie motywu. */
export function ChipIkony({ tekst, ikona, aktywny, onPress, licznik, kolor, styl }: { tekst: string; ikona?: string; aktywny?: boolean; onPress: () => void; licznik?: number | string; kolor?: string; styl?: object }) {
  // wiodące emoji napisu („🏆 Mistrzowie”) → ikona wektorowa; emoji bez odpowiednika w Ikona → bez ikony (nigdy systemowe emoji)
  const [em, reszta] = ikona ? [null, tekst] : rozdzielEmoji(tekst);
  if (em) { tekst = reszta; ikona = em; }
  const n = ikona ? (ikonaDla(ikona) ?? (IKONY[ikona] ? ikona : undefined)) : undefined;
  const kTekst = aktywny ? KOL.naAkcencie : kolor ?? KOL.tekst;
  return (
    <Pressable onPress={onPress} accessibilityRole="tab" accessibilityState={{ selected: !!aktywny }} accessibilityLabel={licznik ? `${tekst} (${licznik})` : tekst}
      style={({ pressed }) => [{ flexDirection: "row", alignItems: "center", gap: 6, minHeight: DOTYK, paddingHorizontal: 13, marginRight: ODST.s, marginBottom: ODST.s, borderRadius: PROM.pelny,
        borderWidth: 1, borderColor: aktywny ? M.akcent : kolor ?? "rgba(255,255,255,0.10)", backgroundColor: aktywny ? M.akcent : KOL.pow2,
        ...web(aktywny ? { boxShadow: `0 2px 0 rgba(0,0,0,0.45), 0 0 12px ${akcentA(0.4)}, inset 0 1px 0 rgba(255,255,255,0.5)` } : { backgroundImage: GRAD.szklo, boxShadow: "0 2px 0 rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.12)" }),
        transform: [{ scale: pressed ? 0.96 : 1 }] }, styl]}>
      {n ? <Ikona nazwa={n} rozmiar={16} kolor={aktywny ? KOL.naAkcencie : kolor ?? M.akcent} /> : null}
      <Text numberOfLines={1} style={{ color: kTekst, fontSize: 13, fontWeight: "800" }}>{tekst}</Text>
      {licznik ? <View style={{ minWidth: 20, height: 20, paddingHorizontal: 5, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: aktywny ? "rgba(0,0,0,0.18)" : KOL.blad }}><Text style={{ color: "#fff", fontSize: 11, fontWeight: "900" }}>{licznik}</Text></View> : null}
    </Pressable>
  );
}

/** Przełącznik wł./wył.: tor 52×30 w środku celu dotyku 44 px (hitSlop nie wystarcza na webie — cel to cały Pressable). */
export function Przelacznik({ wl, onPress, etykieta }: { wl: boolean; onPress: () => void; etykieta: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="switch" accessibilityState={{ checked: wl }} accessibilityLabel={etykieta}
      style={{ minWidth: DOTYK + 12, minHeight: DOTYK, alignItems: "center", justifyContent: "center" }}>
      <View style={{ width: 52, height: 30, borderRadius: 15, backgroundColor: wl ? KOL.sukces : KOL.linia, justifyContent: "center", padding: 3 }}>
        <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: "#fff", transform: [{ translateX: wl ? 22 : 0 }], ...web({ boxShadow: "0 2px 4px rgba(0,0,0,0.4)", ...(ozdobnyRuch() ? { transition: `transform ${RUCH.szybki}ms ${RUCH.wejscie}` } : {}) }) }} />
      </View>
    </Pressable>
  );
}
