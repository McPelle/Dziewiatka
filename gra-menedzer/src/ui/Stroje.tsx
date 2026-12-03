import { useState } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import { aktywniSponsorzy, producentStrojow } from "../engine/sezon";
import type { Klub, StanGry } from "../engine/types";
import { barwyKlubu, barwyWyjazdowe, hashNazwy, odcien } from "./barwy";
import { Herb, uriHerbu } from "./Herb";
import { webglDostepny } from "./leniwe/stroj3d";
import { sponsorzyStroju, type SponsorzyStroju } from "./sponsorzyStroju";
import { LogoMarki } from "./LogoMarki";
import { K, st, web } from "./styl";

import { kity, type Kit } from "./strojeDane";
import { naszywkaLigi, StrojSvg } from "./StrojSvg";
import { strojMeczu } from "./naszywkiObraz";
import { NAZWA_MIEJSCA } from "../engine/generatorReklamStroju";
import type { NaszywkiProjektu } from "./three/wzorStroju";

export { uriHerbu };
export { kity };

/** Komplet (grafika SVG: koszulka z rękawami i kołnierzem, spodenki, getry) z naszywką ligi, herbem, producentem i sponsorem. */
function Koszulka({ kit, klub, sponsor, producent, skrot, numer, nazwisko, tyl, bramkarz, sponsorzy, naszywki }: { kit: Kit; klub: Klub; sponsor?: string; producent?: string; skrot: string; numer?: number; nazwisko?: string; tyl?: boolean; bramkarz?: boolean; sponsorzy?: SponsorzyStroju; naszywki?: NaszywkiProjektu }) {
  const W = 92, k = W / 100;
  const w3d = Platform.OS === "web" && webglDostepny(); // stroje 3D: herb i producent są nadrukiem na tkaninie
  return (
    <View style={{ alignItems: "center", width: W + 8, marginBottom: 12 }}>
      <View style={{ width: W, height: W * 1.5 }}>
        <StrojSvg kit={kit} szer={W} bramkarz={bramkarz} tyl={tyl} numer={tyl ? (numer && numer > 0 ? numer : bramkarz ? 1 : 10) : undefined}
          nazwisko={tyl ? nazwisko : undefined} sponsor={tyl ? undefined : sponsor ?? skrot} naszywka={naszywkaLigi(klub.poziom)}
          sponsorzy={sponsorzy} naszywki={naszywki} herb={uriHerbu(klub)} />
        {!tyl && !w3d && (
          <>
            {/* herb klubu na lewej piersi zawodnika (na rysunku po prawej), logo producenta po drugiej stronie — naszyte/nadrukowane:
                bez tła i poświaty, tylko cienki cień haftu; lekko przygaszone jak nadruk na tkaninie */}
            <View style={{ position: "absolute", top: 13.5 * k, left: 57 * k, opacity: 0.96, ...web({ filter: "drop-shadow(0 0.5px 0.4px rgba(0,0,0,0.4)) saturate(0.92)" }) }}><Herb klub={klub} rozmiar={14} bezPoswiaty /></View>
            {producent ? <View style={{ position: "absolute", top: 15 * k, left: 31 * k, opacity: 0.9 }}><LogoMarki nazwa={producent} rozmiar={12} /></View> : null}
          </>
        )}
      </View>
      <Text style={[st.maly, { fontSize: 11, marginTop: 4, fontWeight: "700" }]}>{kit.nazwa}</Text>
    </View>
  );
}

/** Koszulka konkretnego zawodnika — strój domowy klubu z jego numerem i nazwiskiem. */
export function StrojZawodnika({ s, klub, numer, nazwisko, bramkarz }: { s: StanGry; klub: Klub; numer?: number; nazwisko?: string; bramkarz?: boolean }) {
  const k = kity(klub);
  const kit = bramkarz ? k.bramkarz[0] : k.pole[0];
  const moj = klub.id === s.mojKlub;
  const sponsorGlowny = moj ? aktywniSponsorzy(s).find((sp) => sp.typ === "glowny")?.nazwa : undefined;
  const producent = moj ? producentStrojow(s) : undefined;
  return <Koszulka kit={kit} klub={klub} sponsor={sponsorGlowny} producent={producent} skrot={klub.skrot.replace(/\d+$/, "")} numer={numer} nazwisko={nazwisko} tyl bramkarz={bramkarz} sponsorzy={sponsorzyStroju(s, klub)} naszywki={strojMeczu(s, null, klub.id).projekt} />;
}

/** Wersje stroju w podglądzie: ligowa / pucharowa / UEFA (naszywki i reklamy wg regulaminu danych rozgrywek). */
type Wersja = "liga" | "puchar" | "uefa";
const OPIS_WERSJI: Record<Wersja, string> = { liga: "Ligowa", puchar: "Pucharowa", uefa: "UEFA" };
function meczWersji(w: Wersja, klub: Klub): string | null {
  if (w === "liga") return null;
  if (w === "uefa") return "Liga Mistrzów — 2. runda eliminacji";
  return klub.poziom <= 4 ? "STS Puchar Polski — 1/16 STS Pucharu Polski" : "Puchar Polski (ZPN) — I runda";
}

export function Stroje({ s, klub }: { s: StanGry; klub: Klub }) {
  const kit = kity(klub);
  const moj = klub.id === s.mojKlub;
  const [wersja, setWersja] = useState<Wersja>("liga");
  const sponsorGlowny = moj ? aktywniSponsorzy(s).find((sp) => sp.typ === "glowny")?.nazwa : undefined;
  const producent = moj ? producentStrojow(s) : undefined;
  const sm = strojMeczu(s, meczWersji(wersja, klub), klub.id);
  const sponzy: SponsorzyStroju = sm.reklamy.naKoszulce;
  const rzad = (kits: typeof kit.pole, bramkarz?: boolean) => (
    <View style={[st.wiersz, { flexWrap: "wrap", justifyContent: "space-around" }]}>
      {kits.map((kt) => (
        <Koszulka key={kt.nazwa} kit={kt} klub={klub} sponsor={sponzy.piers ?? sponsorGlowny} producent={producent} skrot={klub.skrot.replace(/\d+$/, "")} bramkarz={bramkarz} sponsorzy={sponzy} naszywki={sm.projekt} />
      ))}
    </View>
  );
  const wersje: Wersja[] = klub.poziom <= 1 ? ["liga", "puchar", "uefa"] : ["liga", "puchar"];
  return (
    <View>
      <View style={[st.wiersz, { gap: 6, marginTop: 4, flexWrap: "wrap" }]}>
        {wersje.map((w) => (
          <Pressable key={w} onPress={() => setWersja(w)} style={{ paddingVertical: 5, paddingHorizontal: 10, borderRadius: 14, borderWidth: 1, borderColor: wersja === w ? K.akcent : K.liniaMocna, backgroundColor: wersja === w ? K.akcent + "33" : "transparent" }}>
            <Text style={[st.maly, { fontWeight: "700" }]}>Wersja {OPIS_WERSJI[w].toLowerCase()}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={[st.maly, { marginTop: 4 }]}>{sm.naszywki.rozgrywki.nazwa}: {sm.naszywki.naszywki.length ? sm.naszywki.naszywki.map((n) => n.nazwa).join(" · ") : sm.naszywki.brak}</Text>
      <Text style={[st.naglowek, { marginTop: 4 }]}>Stroje zawodnika</Text>
      {rzad(kit.pole)}
      <Text style={[st.naglowek, { marginTop: 8 }]}>Stroje bramkarza</Text>
      {rzad(kit.bramkarz, true)}
      <Text style={[st.maly, { marginTop: 4 }]}>Na koszulce: {Object.entries(sponzy).filter(([m]) => m !== "producent").map(([m, n]) => `${n} (${NAZWA_MIEJSCA[m as keyof typeof NAZWA_MIEJSCA] ?? m})`).join(", ") || "bez reklam"}.</Text>
      {sm.reklamy.utraceni.length > 0 && (
        <Text style={[st.maly, { marginTop: 2, color: K.akcent }]}>Bez koszulki w tej wersji: {sm.reklamy.utraceni.map((e) => e.nazwa).join(", ")} — klauzula: ekspozycja zastępcza na stadionie i w programie.</Text>
      )}
      <Text style={[st.maly, { marginTop: 2, opacity: 0.8 }]}>{sm.reklamy.zasady.opis}.</Text>
      {moj && aktywniSponsorzy(s).length > 0 && (
        <Text style={[st.maly, { marginTop: 4 }]}>Wygasły kontrakt = znika ze stroju; nadmiarowi sponsorzy — bandy, ścianka, program meczowy (zakładka Sponsorzy).</Text>
      )}
    </View>
  );
}
