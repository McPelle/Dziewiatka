// Tożsamość edycji turnieju (#1162 E): logo edycji, naszywka na rękaw (tylko turniej finałowy — eliminacje mają własną odznakę),
// maskotki, hasło i obrońca tytułu. Edycje bez prawdziwego logo — projekt gry (oznaczony dyskretnie). Dane:
// engine/naszywkiReprezentacji (pelnaEdycjaCyklu / pelnaEdycjaSwiata), deterministyczne z ziarna kariery i edycji.
import { useMemo } from "react";
import { Image, Text, View } from "react-native";
import type { StanGry } from "../../engine/types";
import { pelnaEdycjaCyklu, pelnaEdycjaKlucza, pelnaEdycjaSwiata, type PelnaEdycja } from "../../engine/naszywkiReprezentacji";
import { reprZEdycji } from "../../engine/generatorNaszywek/reprezentacje";
import { nazwaKraju } from "../../engine/generatorSwiataReprezentacji";
import { pilkaWpisu } from "../../engine/pilki";
import { PodgladPilki } from "../PodgladPilki";
import { K, st } from "../styl";
import { LogoEdycji } from "./NaszywkiMeczuR";

export function TozsamoscEdycji({ p, s, bezLogo = false }: { p: PelnaEdycja | null; s?: StanGry; bezLogo?: boolean }) {
  const pilka = useMemo(() => { try { return p ? pilkaWpisu(s, p.wpis, p.rok, p.gosp) : null; } catch { return null; } }, [s, p?.wpis.klucz, p?.rok, p?.gosp.join()]);
  if (!p) return null;
  const { toz } = p;
  return <View style={{ marginVertical: 4 }}>
    <View style={[st.wiersz, { justifyContent: "center", alignItems: "flex-end", gap: 14, flexWrap: "wrap" }]}>
      {!bezLogo ? <LogoEdycji o={p.logo} wys={96} /> : null}
      {p.naszywka ? <View style={{ alignItems: "center" }}><LogoEdycji o={p.naszywka} wys={40} /><Text style={[st.maly, { fontSize: 10.5, color: K.szary }]}>rękaw</Text></View> : null}
      {p.maskotki.length ? p.maskotki.map((m) => <View key={m.imie} style={{ alignItems: "center" }}>
        <Image source={{ uri: m.obraz.uri }} style={{ width: 128 * (m.obraz.w / m.obraz.h), height: 128 }} resizeMode="contain" accessibilityLabel={`Maskotka ${m.imie}`} />
        <Text style={[st.maly, { fontSize: 11.5, fontWeight: "800" }]}>{m.imie}</Text>
      </View>) : null}
    </View>
    {pilka ? <View style={{ alignItems: "center" }}><PodgladPilki p={pilka} rozmiar={48} kolor={K.tekst} /></View> : null}
    {p.generowana ? <>
      <Text style={[st.maly, { fontSize: 12, marginTop: 4, textAlign: "center", fontStyle: "italic" }]}>„{toz.haslo.en}” — {toz.haslo.pl}</Text>
      {p.maskotki.map((m) => <Text key={m.imie} style={[st.maly, { fontSize: 11.5, marginTop: 2 }]}>Maskotka: {m.opis}</Text>)}
    </> : null}
    {toz.obronca ? <Text style={[st.maly, { fontSize: 12, marginTop: 2 }]}>Obrońca tytułu: {nazwaKraju(toz.obronca)}</Text> : null}
    {p.generowana ? <Text style={[st.maly, { fontSize: 10.5, marginTop: 2, color: K.szary, textAlign: "center" }]}>{p.maskotki.some((m) => !m.prawdziwa) ? "Logo, piłka, maskotka i hasło edycji — projekt gry" : "Logo, piłka i hasło edycji — projekt gry"}</Text> : null}
  </View>;
}

/** Tożsamość edycji z cyklu gospodarzy (zakładka Gospodarze). */
export function TozsamoscCyklu({ s, k, rok, gosp }: { s: StanGry; k: string; rok: number; gosp: string[] }) {
  let p: PelnaEdycja | null = null;
  try { p = pelnaEdycjaCyklu(s, k, rok, gosp); } catch { p = null; }
  return <TozsamoscEdycji p={p} s={s} />;
}

/** Tożsamość edycji po kluczu katalogu (kobiety, młodzież, futsal, plaża). */
export function TozsamoscKlucza({ s, klucz, rok }: { s: StanGry; klucz: string; rok: number }) {
  let p: PelnaEdycja | null = null;
  try { p = pelnaEdycjaKlucza(s, klucz, rok); } catch { p = null; }
  return <TozsamoscEdycji p={p} s={s} />;
}

/** Tożsamość edycji świata reprezentacji (ekran turnieju) — tylko turnieje finałowe z gospodarzem. */
export function TozsamoscSwiata({ s, e }: { s: StanGry; e: { id: string; def?: string; skrot: string; konf: string; kat: string; rok: number; nazwa: string; gosp?: string[] } }) {
  let p: PelnaEdycja | null = null;
  try {
    const r = reprZEdycji(e as never, "");
    p = pelnaEdycjaSwiata(s, e, r.repr, r.skrot, r.konf);
    if (p && (p.wpis.typ !== "turniej" && p.wpis.typ !== "finaly" || !p.gosp.length)) p = null;
  } catch { p = null; }
  return <TozsamoscEdycji p={p} s={s} bezLogo />;
}
