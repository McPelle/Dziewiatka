import { Text } from "react-native";
import { zl } from "./format";
import { budzetKlubu, charakterystykaFinansow, planGracza } from "../engine/generatorFinansow";
import type { Klub, StanGry } from "../engine/types";
import { K, st } from "./styl";
import { Sekcja, WierszDanych } from "./komponenty";

/** Struktura budżetu klubu na sezon (generatorFinansow): skąd pieniądze i na co idą. Dla klubu gracza dopłata właściciela
 *  to kwota zatwierdzona na start sezonu; bilety, bufet i sklep wg planu (realne wpływy liczy mecz). */
export function StrukturaBudzetu({ s, klub }: { s: StanGry; klub?: Klub }) {
  const k = klub ?? s.kluby[s.mojKlub];
  if (!k) return null;
  const b = budzetKlubu(s, k);
  const moj = k.id === s.mojKlub;
  const g = moj ? planGracza(s) : null;
  const przychody = b.przychody.map((x) => (moj && x.kod === "wlasciciel" ? { ...x, kwota: g!.doplata, opis: "zatwierdzone na sezon" } : moj && x.kod === "sponsorzy" ? { ...x, nazwa: "Stali partnerzy (umowy wieloletnie)", kwota: g!.partnerzy } : x));
  const razemP = przychody.reduce((a, x) => a + x.kwota, 0);
  return (
    <Sekcja tytul="Struktura budżetu (plan sezonu)" ikona="🧾" styl={{ marginHorizontal: 0 }}>
      <Text style={[st.maly, { marginBottom: 6 }]}>{charakterystykaFinansow(s, k)}</Text>
      <Text style={[st.tekst, { fontWeight: "800", marginTop: 4 }]}>Przychody — {zl(razemP)}</Text>
      {przychody.map((x, i) => <WierszDanych key={x.kod} pierwszy={i === 0} etyk={x.nazwa} wart={x.kwota ? zl(x.kwota) : "wg wyników"} kolor={x.kwota ? K.zielony : K.szary} />)}
      <Text style={[st.tekst, { fontWeight: "800", marginTop: 10 }]}>Koszty — {zl(b.kosztyRazem)}</Text>
      {b.koszty.map((x, i) => <WierszDanych key={x.kod} pierwszy={i === 0} etyk={x.nazwa} wart={zl(x.kwota)} kolor={K.czerwony} />)}
      {moj ? <Text style={[st.maly, { marginTop: 6 }]}>Umowy sponsorskie negocjujesz osobno (Więcej → Sponsorzy) — dochodzą do planu. Bilety, bufet i sklep to szacunek z frekwencji.</Text> : null}
    </Sekcja>
  );
}
