// Logo edycji i stroje meczu reprezentacji z naszywkami TEGO meczu (engine/naszywkiReprezentacji): karta meczu kadr PZPN
// (KartaMeczuR), karta meczu świata, ekran turnieju. Naszywki zależą od rodzaju meczu (towarzyski, LN, eliminacje, turniej…),
// edycji (rok, gospodarze) i drużyny (gwiazdki, odznaka mistrza / obrońcy). Grafika wektorowa bez tła.
import { useMemo } from "react";
import { Image, Text, View } from "react-native";
import type { StanGry } from "../../engine/types";
import { kolnierzeKadry } from "../../engine/generatorKolnierzy/kadry";
import { KOMPLETY_2026, herbKadryUri, strojeRywala, type MeczR, type StanReprezentacji } from "../../engine/generatorReprezentacji";
import { kodKraju } from "../../engine/generatorSwiataReprezentacji";
import { naszywkaMeczu, reprZEdycji, reprZRodzajuR } from "../../engine/generatorNaszywek";
import { logoEdycjiSwiata, logoRozgrywekPZPN, rokEdycji, wpisDlaRozgrywek, type ObrazR } from "../../engine/naszywkiReprezentacji";
import { naszywkiProjektu } from "../naszywkiObraz";
import { StrojSvg } from "../StrojSvg";
import { K, st } from "../styl";

/** Logo edycji (bez tła, wektor) w zadanej wysokości. */
export function LogoEdycji({ o, wys = 64 }: { o: Pick<ObrazR, "uri" | "prop"> | null | undefined; wys?: number }) {
  if (!o) return null;
  return <Image source={{ uri: o.uri }} style={{ width: wys * o.prop, height: wys }} resizeMode="contain" accessibilityLabel="Logo rozgrywek" />;
}

const data = (m: MeczR) => new Date(`${m.data}T12:00:00`);
/** Logo edycji rozgrywek meczu kadry PZPN. */
export function logoMeczuR(s: StanGry, st0: StanReprezentacji, m: MeczR): ObrazR | null {
  try {
    const repr = reprZRodzajuR(st0.rozgrywki[m.roz]?.rodzaj ?? "TOW", m.faza, m.kat);
    const w = wpisDlaRozgrywek({ repr, kat: m.kat, konf: "UEFA" });
    return logoRozgrywekPZPN(s, repr, w.cykl ? rokEdycji(w.cykl, data(m), w.typ === "eliminacje") : undefined, m.kat);
  } catch { return null; }
}

/** Stroje obu drużyn w meczu kadry z naszywkami tego meczu (prawy rękaw — rozgrywki, lewy — kampania). */
export function StrojeMeczuR({ s, st0, m }: { s: StanGry; st0: StanReprezentacji; m: MeczR }) {
  const strony = useMemo(() => {
    const repr = reprZRodzajuR(st0.rozgrywki[m.roz]?.rodzaj ?? "TOW", m.faza, m.kat);
    return [m.dom, m.gosc].map((kraj) => {
      const kod = kraj === "Polska" ? "POL" : kodKraju(kraj);
      let nm; try { nm = naszywkaMeczu(s, { rodzaj: "reprezentacja", repr, kraj: kod, kat: m.kat, nazwa: m.faza }, s.mojKlub, { data: data(m) }); } catch { nm = undefined; }
      let kit;
      if (kraj === "Polska") { const pl = KOMPLETY_2026.find((k) => k.id === m.stroje?.pl) ?? KOMPLETY_2026.find((k) => !k.bramkarz); kit = pl ? { baza: pl.baza, dodatek: pl.dodatek, wzor: pl.wzor, spodenki: pl.spodenki, getry: pl.getry, kolnierz: kolnierzeKadry("Polska", String(m.kat), KOMPLETY_2026)[KOMPLETY_2026.indexOf(pl)] } : undefined; }
      else { const r = strojeRywala(kraj, m.kat); const k = (m.stroje?.rywal === "wyjazdowy" ? r.wyj : m.stroje?.rywal === "trzeci" ? r.trzeci : r.dom) ?? r.dom; kit = { baza: k.baza, dodatek: k.dodatek ?? k.spodenki, wzor: k.wzor, spodenki: k.spodenki, getry: k.getry ?? k.baza }; }
      return { kraj, kit, naszywki: nm ? naszywkiProjektu(nm) : undefined, opis: nm?.naszywki.filter((n) => n.miejsce.startsWith("rekaw")).map((n) => n.nazwa).join(" · ") ?? "" };
    });
  }, [m.id, m.data, s.sezon]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <View style={st.karta}>
      <Text style={st.naglowek}>Stroje i naszywki</Text>
      <View style={[st.wiersz, { justifyContent: "space-around", alignItems: "flex-start" }]}>
        {strony.map((x) => <View key={x.kraj} style={{ alignItems: "center", flex: 1 }}>
          {x.kit ? <StrojSvg kit={x.kit as never} szer={120} herb={x.kraj === "Polska" ? herbKadryUri() : undefined} naszywki={x.naszywki} numer={9} /> : null}
          <Text style={[st.tekst, { fontSize: 13, fontWeight: "800", marginTop: 4 }]} numberOfLines={1}>{x.kraj}</Text>
        </View>)}
      </View>
      <Text style={[st.maly, { fontSize: 11.5, marginTop: 6, color: K.szary }]}>{strony[0]?.opis}</Text>
    </View>
  );
}

/** Logo edycji świata reprezentacji (lista rozgrywek, ekran turnieju, karta meczu świata). */
export function logoSwiata(s: StanGry, e: { id: string; def?: string; skrot: string; konf: string; kat: string; rok: number; nazwa: string; gosp?: string[] }): ObrazR | null {
  try { const r = reprZEdycji(e as never, ""); return logoEdycjiSwiata(s, e, r.repr, r.skrot, r.konf); } catch { return null; }
}
/** Logo rozgrywek kadr PZPN (zakładka Tabele) — edycja z sezonu rozgrywek. */
export function logoRozgrywkiR(s: StanGry, r: { rodzaj: string; kat: string; sezon: number; typ: string }): ObrazR | null {
  try {
    const repr = reprZRodzajuR(r.rodzaj, "", r.kat), w = wpisDlaRozgrywek({ repr, kat: r.kat, konf: "UEFA" });
    const turniej = r.typ === "turniej";
    return logoRozgrywekPZPN(s, repr, w.cykl ? rokEdycji(w.cykl, new Date(r.sezon + (turniej ? 1 : 0), turniej ? 4 : 9, 1), w.typ === "eliminacje") : undefined, r.kat);
  } catch { return null; }
}
