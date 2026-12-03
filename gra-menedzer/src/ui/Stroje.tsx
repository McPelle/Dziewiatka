import { Text, View } from "react-native";
import { aktywniSponsorzy, producentStrojow } from "../engine/sezon";
import type { Klub, StanGry } from "../engine/types";
import { barwyKlubu, barwyWyjazdowe, hashNazwy, odcien } from "./barwy";
import { Herb, kluczHerbu } from "./Herb";
import { HERBY } from "../data/herby";
import { Platform } from "react-native";
import { webglDostepny } from "./leniwe/stroj3d";
import { sponsorzyStroju, type SponsorzyStroju } from "./sponsorzyStroju";
import { LogoMarki } from "./LogoMarki";
import { K, st, web } from "./styl";

import { kity, type Kit } from "./strojeDane";
import { naszywkaLigi, StrojSvg, uriZasobu } from "./StrojSvg";

/** Obraz herbu klubu (uri) — na stroje 3D (herb wtopiony w tkaninę). */
export function uriHerbu(klub: Klub): string | null {
  if (klub.herbWlasny) return klub.herbWlasny;
  const k = kluczHerbu(klub); return (k && uriZasobu(HERBY[k])) || null;
}
export { kity };

/** Komplet (grafika SVG: koszulka z rękawami i kołnierzem, spodenki, getry) z naszywką ligi, herbem, producentem i sponsorem. */
function Koszulka({ kit, klub, sponsor, producent, skrot, numer, nazwisko, tyl, bramkarz, sponsorzy }: { kit: Kit; klub: Klub; sponsor?: string; producent?: string; skrot: string; numer?: number; nazwisko?: string; tyl?: boolean; bramkarz?: boolean; sponsorzy?: SponsorzyStroju }) {
  const W = 92, k = W / 100;
  const w3d = Platform.OS === "web" && webglDostepny(); // stroje 3D: herb i producent są nadrukiem na tkaninie
  return (
    <View style={{ alignItems: "center", width: W + 8, marginBottom: 12 }}>
      <View style={{ width: W, height: W * 1.5 }}>
        <StrojSvg kit={kit} szer={W} bramkarz={bramkarz} tyl={tyl} numer={tyl ? (numer && numer > 0 ? numer : bramkarz ? 1 : 10) : undefined}
          nazwisko={tyl ? nazwisko : undefined} sponsor={tyl ? undefined : sponsor ?? skrot} naszywka={naszywkaLigi(klub.poziom)}
          sponsorzy={sponsorzy} herb={uriHerbu(klub)} />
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
  return <Koszulka kit={kit} klub={klub} sponsor={sponsorGlowny} producent={producent} skrot={klub.skrot.replace(/\d+$/, "")} numer={numer} nazwisko={nazwisko} tyl bramkarz={bramkarz} sponsorzy={sponsorzyStroju(s, klub)} />;
}

export function Stroje({ s, klub }: { s: StanGry; klub: Klub }) {
  const kit = kity(klub);
  const moj = klub.id === s.mojKlub;
  const sponsorGlowny = moj ? aktywniSponsorzy(s).find((sp) => sp.typ === "glowny")?.nazwa : undefined;
  const producent = moj ? producentStrojow(s) : undefined;
  const sponzy = sponsorzyStroju(s, klub);
  const rzad = (kits: typeof kit.pole, bramkarz?: boolean) => (
    <View style={[st.wiersz, { flexWrap: "wrap", justifyContent: "space-around" }]}>
      {kits.map((kt) => (
        <Koszulka key={kt.nazwa} kit={kt} klub={klub} sponsor={sponsorGlowny} producent={producent} skrot={klub.skrot.replace(/\d+$/, "")} bramkarz={bramkarz} sponsorzy={sponzy} />
      ))}
    </View>
  );
  return (
    <View>
      <Text style={[st.naglowek, { marginTop: 4 }]}>Stroje zawodnika</Text>
      {rzad(kit.pole)}
      <Text style={[st.naglowek, { marginTop: 8 }]}>Stroje bramkarza</Text>
      {rzad(kit.bramkarz, true)}
      {moj && aktywniSponsorzy(s).length > 0 && (
        <Text style={[st.maly, { marginTop: 4 }]}>Sponsorzy na stroju: {aktywniSponsorzy(s).map((sp) => sp.nazwa).join(", ")}. Wygasły kontrakt = znika ze stroju.</Text>
      )}
    </View>
  );
}
