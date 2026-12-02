import { Text, View } from "react-native";
import { aktywniSponsorzy, producentStrojow } from "../engine/sezon";
import type { Klub, StanGry } from "../engine/types";
import { barwyKlubu, barwyWyjazdowe, emblematLigi, hashNazwy, odcien } from "./barwy";
import { Herb } from "./Herb";
import { LogoMarki } from "./LogoMarki";
import { K, st, web } from "./styl";

import { kity, type Kit } from "./strojeDane";
import { StrojSvg } from "./StrojSvg";
export { kity };

/** Komplet (grafika SVG: koszulka z rękawami i kołnierzem, spodenki, getry) z naszywką ligi, herbem, producentem i sponsorem. */
function Koszulka({ kit, klub, sponsor, producent, skrot, numer, nazwisko, tyl, bramkarz }: { kit: Kit; klub: Klub; sponsor?: string; producent?: string; skrot: string; numer?: number; nazwisko?: string; tyl?: boolean; bramkarz?: boolean }) {
  const emb = emblematLigi(klub.poziom);
  const W = 92, k = W / 100;
  return (
    <View style={{ alignItems: "center", width: W + 8, marginBottom: 12 }}>
      <View style={{ width: W, height: W * 1.5 }}>
        <StrojSvg kit={kit} szer={W} bramkarz={bramkarz} tyl={tyl} numer={tyl ? (numer && numer > 0 ? numer : bramkarz ? 1 : 10) : undefined}
          nazwisko={tyl ? nazwisko : undefined} sponsor={tyl ? undefined : sponsor ?? skrot} naszywka={{ skrot: emb.skrot.replace(/\d+$/, ""), kolor: emb.kolor }} />
        {!tyl && (
          <>
            {/* herb klubu na piersi (z lekkim cieniem) i logo producenta */}
            <View style={{ position: "absolute", top: 15 * k, left: 31 * k, ...web({ filter: "drop-shadow(0 1px 1px rgba(0,0,0,0.45))" }) }}><Herb klub={klub} rozmiar={14} /></View>
            {producent ? <View style={{ position: "absolute", top: 16 * k, left: 58 * k, opacity: 0.95 }}><LogoMarki nazwa={producent} rozmiar={12} /></View> : null}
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
  return <Koszulka kit={kit} klub={klub} sponsor={sponsorGlowny} producent={producent} skrot={klub.skrot.replace(/\d+$/, "")} numer={numer} nazwisko={nazwisko} tyl bramkarz={bramkarz} />;
}

export function Stroje({ s, klub }: { s: StanGry; klub: Klub }) {
  const kit = kity(klub);
  const moj = klub.id === s.mojKlub;
  const sponsorGlowny = moj ? aktywniSponsorzy(s).find((sp) => sp.typ === "glowny")?.nazwa : undefined;
  const producent = moj ? producentStrojow(s) : undefined;
  const rzad = (kits: typeof kit.pole, bramkarz?: boolean) => (
    <View style={[st.wiersz, { flexWrap: "wrap", justifyContent: "space-around" }]}>
      {kits.map((kt) => (
        <Koszulka key={kt.nazwa} kit={kt} klub={klub} sponsor={sponsorGlowny} producent={producent} skrot={klub.skrot.replace(/\d+$/, "")} bramkarz={bramkarz} />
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
