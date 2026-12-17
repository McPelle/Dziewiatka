// Karta meczu reprezentacji (terminarz i wyniki kadr PZPN A → U-15): mecz rozegrany → relacja (wynik, strzelcy, kartki,
// skład Polski, zawodnik meczu, sędzia, widzowie); przyszły → zapowiedź (forma, tabela grupy, bezpośrednie mecze,
// kontuzje i odesłani ze zgrupowania, przewidywana jedenastka, stadion, sędzia). Dane: engine/generatorReprezentacji.
import { useMemo } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import type { StanGry } from "../../engine/types";
import { dataSlownie, tabelaGrupy, type MeczR, type StanReprezentacji } from "../../engine/generatorReprezentacji";
import { umiejPoza } from "../../engine/generatorReprezentacji/pula";
import { imieINazwisko } from "../../engine/odmiana";
import { WierszDanych } from "../komponenty";
import { CZCIONKA, K, st } from "../styl";
import { M, akcentA } from "../motyw";
import { FlagaKraju } from "./FlagaKraju";
import { WierszKadrowicza } from "./WierszKadrowicza";
import { LogoEdycji, StrojeMeczuR, logoMeczuR } from "./NaszywkiMeczuR";

type Znak = "W" | "R" | "P";
const KOL: Record<Znak, string> = { W: K.zielony, R: "#e8c547", P: K.czerwony };
const POZ = ["BR", "OBR", "POM", "NAP"] as const;
const UKLAD: Record<(typeof POZ)[number], number> = { BR: 1, OBR: 4, POM: 3, NAP: 3 }; // przewidywana jedenastka 4-3-3

function formaKraju(st0: StanReprezentacji, m: MeczR, kraj: string): Znak[] {
  return Object.values(st0.mecze).filter((x) => x.kat === m.kat && x.gd != null && x.data < m.data && (x.dom === kraj || x.gosc === kraj))
    .sort((a, b) => b.data.localeCompare(a.data)).slice(0, 5).map((x) => {
      const my = x.dom === kraj ? x.gd! : x.gg!, oni = x.dom === kraj ? x.gg! : x.gd!;
      const k = x.karne ? (x.dom === kraj ? x.karne[0] - x.karne[1] : x.karne[1] - x.karne[0]) : 0;
      return my > oni || (my === oni && k > 0) ? "W" : my === oni && !k ? "R" : "P";
    });
}

export function KartaMeczuR({ s, st0, m, onClose, profil }: { s: StanGry; st0: StanReprezentacji; m: MeczR | null; onClose: () => void; profil: (id: string) => void }) {
  const dane = useMemo(() => {
    if (!m) return null;
    const pl = m.dom === "Polska" ? "dom" : m.gosc === "Polska" ? "gosc" : null;
    const r = st0.rozgrywki[m.roz];
    const grupa = r?.grupy.find((g) => g.druzyny.includes(m.dom) && g.druzyny.includes(m.gosc));
    const h2h = Object.values(st0.mecze).filter((x) => x.id !== m.id && x.gd != null && ((x.dom === m.dom && x.gosc === m.gosc) || (x.dom === m.gosc && x.gosc === m.dom))).sort((a, b) => b.data.localeCompare(a.data)).slice(0, 6);
    const zg = st0.zgrupowania.find((z) => z.mecze.includes(m.id));
    const powolani = (zg?.powolani ?? []).filter((p) => !p.rez);
    const ovr = (id: string) => s.zawodnicy[id]?.umiej ?? (st0.poza[id] ? umiejPoza(st0.poza[id], st0.sezon) : 0);
    const zw = new Map((zg?.zwolnieni ?? []).map((x) => [x.id, x.powod]));
    const nieobecni = powolani.filter((p) => zw.has(p.id) || (s.zawodnicy[p.id]?.kontuzja ?? 0) > 0).map((p) => ({ id: p.id, powod: zw.get(p.id) ?? "kontuzja" }));
    const zdolni = powolani.filter((p) => !nieobecni.some((n) => n.id === p.id));
    const xi = POZ.flatMap((poz) => zdolni.filter((p) => p.poz === poz).sort((a, b) => ovr(b.id) - ovr(a.id)).slice(0, UKLAD[poz]));
    return { pl, r, grupa, h2h, zg, nieobecni, xi };
  }, [m, st0, s]);
  if (!m || !dane) return null;
  const gr = m.gd != null;
  const os = (id: string) => s.zawodnicy[id] ?? st0.poza[id];
  const nazwa = (id: string) => { const z = os(id); return z ? imieINazwisko(z) : "—"; };
  const klub = (id: string) => { const z = s.zawodnicy[id]; if (z) return z.klubId ? s.kluby[z.klubId]?.nazwa : undefined; return st0.poza[id]?.klub; };
  const Forma = ({ f }: { f: Znak[] }) => f.length ? <View style={{ flexDirection: "row", gap: 3 }}>{[...f].reverse().map((z, i) => <View key={i} style={{ width: 20, height: 20, borderRadius: 5, backgroundColor: KOL[z], alignItems: "center", justifyContent: "center" }}><Text style={{ color: "#10231a", fontWeight: "900", fontSize: 11 }}>{z === "W" ? "Z" : z}</Text></View>)}</View> : <Text style={st.maly}>—</Text>;
  const Strona = ({ kraj }: { kraj: string }) => <View style={{ flex: 1, alignItems: "center", gap: 6 }}><FlagaKraju kraj={kraj} wys={34} /><Text style={{ color: K.tekst, fontWeight: kraj === "Polska" ? "900" : "700", fontSize: 14, textAlign: "center", fontFamily: CZCIONKA }} numberOfLines={2}>{kraj}</Text></View>;
  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <View style={[st.ekran, { paddingTop: 6 }]}>
        <View style={[st.wiersz, { paddingHorizontal: 12, paddingVertical: 8 }]}>
          <Pressable onPress={onClose} style={{ paddingVertical: 6, paddingRight: 10 }}><Text style={[st.tekst, { color: M.akcent, fontWeight: "800" }]}>← Wróć</Text></Pressable>
          <Text style={[st.tekst, { flex: 1, fontWeight: "900", textAlign: "right" }]}>{gr ? "Relacja z meczu" : "Zapowiedź meczu"}</Text>
        </View>
        <ScrollView contentContainerStyle={{ paddingBottom: 36 }}>
          <View style={st.karta}>
            <View style={{ alignItems: "center", marginBottom: 6 }}><LogoEdycji o={logoMeczuR(s, st0, m)} wys={70} /></View>
            <Text style={[st.maly, { textAlign: "center", marginBottom: 8 }]}>{[dane.r?.nazwa, m.faza, dataSlownie(m.data) + (m.orient && !gr ? " (termin orientacyjny)" : "")].filter(Boolean).join(" · ")}</Text>
            <View style={[st.wiersz, { justifyContent: "space-between" }]}>
              <Strona kraj={m.dom} />
              <View style={{ marginHorizontal: 10, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 12, backgroundColor: gr ? "rgba(0,0,0,0.35)" : akcentA(0.12), borderWidth: 1, borderColor: gr ? K.liniaMocna : M.akcent }}>
                <Text style={{ color: gr ? K.tekst : M.akcent, fontSize: gr ? 32 : 22, fontWeight: "900", textAlign: "center", fontFamily: CZCIONKA }}>{gr ? `${m.gd}:${m.gg}` : "vs"}</Text>
                {gr && m.karne ? <Text style={[st.maly, { textAlign: "center" }]}>karne {m.karne[0]}:{m.karne[1]}</Text> : null}
              </View>
              <Strona kraj={m.gosc} />
            </View>
          </View>
          <StrojeMeczuR s={s} st0={st0} m={m} />
          {gr ? <>
            <View style={st.karta}>
              <Text style={st.naglowek}>Przebieg</Text>
              <View style={[st.wiersz, { alignItems: "flex-start" }]}>
                <View style={{ flex: 1 }}>{(m.sd ?? []).map((t, i) => <Text key={i} style={st.tekst}>⚽ {t}</Text>)}</View>
                <View style={{ flex: 1, alignItems: "flex-end" }}>{(m.sg ?? []).map((t, i) => <Text key={i} style={[st.tekst, { textAlign: "right" }]}>{t} ⚽</Text>)}</View>
              </View>
              {!(m.sd?.length || m.sg?.length) && <Text style={[st.maly, { textAlign: "center" }]}>{m.gd || m.gg ? "Strzelcy nieznani." : "Bez bramek."}</Text>}
              {(m.kartki ?? []).length > 0 && <Text style={[st.maly, { marginTop: 6 }]}>Kartki (Polska): {m.kartki!.map((k) => `${k.k === "C" ? "🟥" : "🟨"} ${nazwa(k.id)}`).join(", ")}</Text>}
              {m.mvp ? <Text style={[st.maly, { marginTop: 4 }]}>⭐ Zawodnik meczu: {os(m.mvp) ? nazwa(m.mvp) : m.mvp}</Text> : null}
              {m.sedzia ? <Text style={[st.maly, { marginTop: 4 }]}>🧑‍⚖️ Sędzia: {m.sedzia}</Text> : null}
              {m.sedziowie ? <Text style={[st.maly, { marginTop: 2 }]}>Zespół sędziowski: {m.sedziowie}{m.sedziaVar ? "" : " · bez VAR"}</Text> : null}
              {m.miejsce ? <Text style={[st.maly, { marginTop: 4 }]}>🏟 {m.miejsce}{m.widzowie ? ` · ${m.widzowie.toLocaleString("pl-PL")} widzów` : ""}</Text> : null}
            </View>
            {(m.sklad ?? []).length > 0 && <View style={st.karta}>
              <Text style={st.naglowek}>Zagrali (Polska)</Text>
              {m.sklad!.map((id) => { const z = os(id); return z ? <WierszKadrowicza key={id} s={s} imie={z.imie} nazwisko={z.nazwisko} klub={klub(id)} onPress={() => profil(id)} wyrozniony={s.zawodnicy[id]?.klubId === s.mojKlub} /> : null; })}
            </View>}
          </> : <>
            <View style={st.karta}>
              <Text style={st.naglowek}>Przed meczem</Text>
              <View style={[st.wiersz, { justifyContent: "space-between", paddingVertical: 4 }]}><Forma f={formaKraju(st0, m, m.dom)} /><Text style={st.maly}>forma</Text><Forma f={formaKraju(st0, m, m.gosc)} /></View>
              {dane.grupa && dane.r && <View style={{ marginTop: 8 }}>
                <Text style={[st.maly, { fontWeight: "800" }]}>{dane.r.grupy.length > 1 ? `Grupa ${dane.grupa.nazwa}` : "Tabela"}</Text>
                {tabelaGrupy(st0, dane.r, dane.grupa).map((w, i) => <View key={w.d} style={[st.wiersz, { paddingVertical: 3, borderTopWidth: 1, borderTopColor: K.linia }]}>
                  <Text style={[st.tekst, { flex: 1, fontSize: 13, fontWeight: w.d === m.dom || w.d === m.gosc ? "900" : "400", color: w.d === "Polska" ? M.akcent : K.tekst }]} numberOfLines={1}>{i + 1}. {w.d}</Text>
                  <Text style={[st.maly, { width: 70, textAlign: "right" }]}>{w.m} m. · {w.bz}:{w.bs}</Text>
                  <Text style={[st.tekst, { width: 34, textAlign: "right", fontWeight: "900" }]}>{w.pkt}</Text>
                </View>)}
              </View>}
            </View>
            <View style={st.karta}>
              <Text style={st.naglowek}>Bezpośrednie mecze</Text>
              {dane.h2h.length ? dane.h2h.map((x) => <Text key={x.id} style={[st.tekst, { fontSize: 13, paddingVertical: 2 }]}>{dataSlownie(x.data)}: {x.dom} <Text style={{ fontWeight: "900", color: M.akcent }}>{x.gd}:{x.gg}</Text> {x.gosc}</Text>)
                : <Text style={st.maly}>Pierwszy mecz tych drużyn w tej kategorii w grze.</Text>}
            </View>
            {dane.pl && <View style={st.karta}>
              <Text style={st.naglowek}>Przewidywana jedenastka Polski</Text>
              {dane.xi.length ? dane.xi.map((p) => { const z = os(p.id); return z ? <WierszKadrowicza key={p.id} s={s} imie={z.imie} nazwisko={z.nazwisko} klub={klub(p.id)} onPress={() => profil(p.id)} wyrozniony={s.zawodnicy[p.id]?.klubId === s.mojKlub} /> : null; })
                : <Text style={st.maly}>Powołania zostaną ogłoszone przed zgrupowaniem{dane.zg ? ` (${dataSlownie(dane.zg.ogloszenie)})` : ""}.</Text>}
              {dane.nieobecni.length > 0 && <>
                <Text style={[st.maly, { fontWeight: "800", marginTop: 8 }]}>Kontuzje i odesłani ze zgrupowania</Text>
                {dane.nieobecni.map((n) => <Text key={n.id} style={[st.maly, { fontSize: 12.5 }]}>{nazwa(n.id)} — {n.powod}</Text>)}
              </>}
            </View>}
            <View style={st.karta}>
              <Text style={st.naglowek}>Stadion i sędziowie</Text>
              <WierszDanych pierwszy etyk="Stadion" wart={m.miejsce ?? "do ustalenia"} />
              {m.neutralny ? <WierszDanych etyk="Uwaga" wart="teren neutralny" /> : null}
              <WierszDanych etyk="Sędzia" wart={m.sedzia ?? "obsadę wyznacza federacja kilka dni przed meczem"} />
              {m.sedziowie ? <WierszDanych etyk="Zespół" wart={m.sedziowie} /> : null}
              {m.sedziaKlasa ? <WierszDanych etyk="Obsada" wart={m.sedziaKlasa} /> : null}
              {m.sedziowie ? <WierszDanych etyk="VAR" wart={m.sedziaVar ? "tak" : "nie"} /> : null}
            </View>
          </>}
        </ScrollView>
      </View>
    </Modal>
  );
}
