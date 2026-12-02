// Trofea i nagrody w UI: lista trofeów (gablota kariery / historia klubu), nagrody zawodnika (profil), Galeria Sław
// (nagrody indywidualne świata gry) i katalog realnych nagród ze źródłami (data/nagrodyCentralne.ts, data/nagrodyZpn.ts).
import { useState } from "react";
import { Linking, Modal, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { NAGRODY_IND_CENTRALNE, POMINIETE_CENTRALNE, PREMIE_PP_CENTRALNY, TROFEA_CENTRALNE, type Zrodlo } from "../data/nagrodyCentralne";
import { NAGRODY_ZPN } from "../data/nagrodyZpn";
import { nagrodyZpnGracza, sezonNagrody } from "../engine/nagrody";
import type { StanGry, WpisNagrody, WpisTrofeum, Zawodnik } from "../engine/types";
import { zl } from "./format";
import { K, st } from "./styl";
import { M } from "./motyw";

const IKONA: Record<string, string> = { puchar: "🏆", statuetka: "🗿", patera: "🍽", medale: "🎖", tytul: "📜", voucher: "🎟" };
const MEDAL: Record<string, string> = { zloty: "🥇", srebrny: "🥈", brazowy: "🥉" };
export const ikonaTrofeum = (t: Pick<WpisTrofeum, "forma" | "medal" | "kod">) => (t.kod === "pp-zdobywca" || t.kod === "ekstraklasa-1" ? "🏆" : t.forma === "medale" && t.medal ? MEDAL[t.medal] : IKONA[t.forma ?? "puchar"] ?? "🏆");
const PEWN: Record<string, string> = { potwierdzone: "", prawdopodobne: "forma wg zdjęć/relacji", niepewne: "forma niepewna", "brak-danych": "forma nagrody nieustalona — tytuł" };

function otworz(url: string) { if (Platform.OS === "web") window.open(url, "_blank"); else void Linking.openURL(url); }
function Zrodla({ z }: { z: Zrodlo[] }) {
  if (!z.length) return null;
  return <View style={{ marginTop: 2 }}>{z.map((x, i) => <Pressable key={i} onPress={() => otworz(x.url)}><Text style={[st.maly, { fontSize: 10.5, color: K.niebieski }]} numberOfLines={1}>↗ {x.opis ?? x.url}</Text></Pressable>)}</View>;
}

/** Lista trofeów pogrupowana sezonami. */
export function ListaTrofeow({ trofea, pusty = "Gablota czeka na pierwsze trofeum." }: { trofea: WpisTrofeum[]; pusty?: string }) {
  if (!trofea.length) return <Text style={st.maly}>{pusty}</Text>;
  const sezony = [...new Set(trofea.map((t) => t.sezon))].sort((a, b) => b - a);
  const licz = (f: (t: WpisTrofeum) => boolean) => trofea.filter(f).length;
  return (
    <View>
      <View style={[st.wiersz, { justifyContent: "space-between", marginBottom: 8 }]}>
        {([["🏆", licz((t) => t.miejsce === 1 && !/^pp|superpuchar|jun|pn-/.test(t.kod) && !t.juniorzy), "mistrzostwa"], ["🥇", licz((t) => /^pp-(zdobywca|woj$|podokreg$)|superpuchar/.test(t.kod)), "puchary"], ["⬆", licz((t) => /awans/.test(t.kod)), "awanse"], ["🎖", licz((t) => t.forma === "medale" && t.medal !== "zloty"), "medale"]] as const).map(([ik, n, et]) => (
          <View key={et} style={{ alignItems: "center", flex: 1 }}>
            <Text style={{ fontSize: 18 }}>{ik}</Text>
            <Text style={{ color: K.tekst, fontSize: 20, fontWeight: "900" }}>{n}</Text>
            <Text style={[st.maly, { fontSize: 10.5 }]}>{et}</Text>
          </View>
        ))}
      </View>
      {sezony.map((sz) => (
        <View key={sz} style={{ paddingVertical: 6, borderTopWidth: 1, borderTopColor: K.linia }}>
          <Text style={[st.maly, { fontWeight: "800", color: M.akcent }]}>{sezonNagrody(sz)}</Text>
          {trofea.filter((t) => t.sezon === sz).map((t, i) => (
            <View key={i} style={{ flexDirection: "row", gap: 8, paddingVertical: 3 }}>
              <Text style={{ fontSize: 18, width: 24 }}>{ikonaTrofeum(t)}</Text>
              <View style={{ flex: 1 }}>
                <Text style={[st.tekst, { fontSize: 13.5, fontWeight: "700" }]}>{t.nazwa}{t.juniorzy ? " (juniorzy)" : ""}</Text>
                <Text style={[st.maly, { fontSize: 11 }]}>
                  {t.rozgrywki !== t.nazwa ? `${t.rozgrywki} · ` : ""}{t.klub}{t.medal ? ` · ${MEDAL[t.medal]} medale dla zawodników` : ""}{t.premia ? ` · ${zl(t.premia)}` : ""}{PEWN[t.pewnosc ?? ""] ? ` · ${PEWN[t.pewnosc!]}` : ""}
                </Text>
              </View>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

/** Lista nagród indywidualnych. */
export function ListaNagrod({ nagrody, pusty = "Brak wyróżnień.", pokazKto = true }: { nagrody: WpisNagrody[]; pusty?: string; pokazKto?: boolean }) {
  if (!nagrody.length) return <Text style={st.maly}>{pusty}</Text>;
  return (
    <View>
      {[...nagrody].reverse().map((n, i) => (
        <View key={i} style={{ flexDirection: "row", gap: 8, paddingVertical: 4, borderTopWidth: i ? 1 : 0, borderTopColor: K.linia }}>
          <Text style={{ fontSize: 16, width: 22 }}>{n.kod.startsWith("medal-") ? MEDAL[n.kod.slice(6)] ?? "🎖" : n.miesiac ? "📅" : n.kod.startsWith("pn-") ? "🗞" : n.kod.includes("plebiscyt") ? "🗳" : n.kod.includes("krol") ? "👟" : "🏅"}</Text>
          <View style={{ flex: 1 }}>
            <Text style={[st.tekst, { fontSize: 13, fontWeight: "700" }]}>{n.nazwa}</Text>
            <Text style={[st.maly, { fontSize: 11 }]}>{n.miesiac ? `${n.miesiac} · ` : `${sezonNagrody(n.sezon)} · `}{pokazKto && n.kto ? `${n.kto} · ` : ""}{n.klub ?? ""}{n.opis ? ` · ${n.opis}` : ""}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

/** Nagrody i medale zawodnika (profil). */
export function NagrodyZawodnika({ z }: { z: Zawodnik }) {
  const n = z.nagrody ?? [];
  if (!n.length) return null;
  const medale = n.filter((x) => x.kod.startsWith("medal-"));
  const ind = n.filter((x) => !x.kod.startsWith("medal-"));
  return (
    <View style={[st.karta, { marginHorizontal: 0 }]}>
      <Text style={st.naglowek}>🏅 Trofea, medale i nagrody</Text>
      <Text style={[st.maly, { marginBottom: 4 }]}>{medale.filter((x) => x.kod === "medal-zloty").length}× 🥇 · {medale.filter((x) => x.kod === "medal-srebrny").length}× 🥈 · {medale.filter((x) => x.kod === "medal-brazowy").length}× 🥉 · {ind.length} wyróżnień indywidualnych</Text>
      <ListaNagrod nagrody={n} pokazKto={false} />
    </View>
  );
}

type Zakladka = "gala" | "miesiac" | "plebiscyty" | "klub" | "katalog";
/** Galeria Sław: nagrody indywidualne świata gry + katalog realnych nagród ze źródłami. */
export function GaleriaSlaw({ s, widoczny, onClose }: { s: StanGry; widoczny: boolean; onClose: () => void }) {
  const [zak, setZak] = useState<Zakladka>("gala");
  const g = s.galeriaSlaw ?? [];
  const lista = zak === "gala" ? g.filter((w) => /^eks-/.test(w.kod) && !w.miesiac || w.kod === "krol-strzelcow" || w.kod === "xi-sezonu" && w.moj)
    : zak === "miesiac" ? g.filter((w) => !!w.miesiac)
    : zak === "plebiscyty" ? g.filter((w) => /^pn-|plebiscyt/.test(w.kod))
    : zak === "klub" ? g.filter((w) => w.klub === s.kluby[s.mojKlub]?.nazwa || w.moj) : [];
  const nz = nagrodyZpnGracza(s);
  return (
    <Modal visible={widoczny} transparent animationType="slide" onRequestClose={onClose}>
      <View style={st.zaslona}>
        <View style={[st.arkusz, { maxHeight: "94%" }]}>
          <ScrollView contentContainerStyle={{ padding: 18 }}>
            <Text style={[st.naglowek, { fontSize: 20 }]}>🌟 Galeria Sław</Text>
            <Text style={st.maly}>Tylko nagrody przyznawane naprawdę: Gala Ekstraklasy, nagrody miesięczne lig centralnych, plebiscyt tygodnika „Piłka Nożna”, plebiscyty regionalne potwierdzone w danych ZPN, król strzelców.</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 10 }}>
              {([["gala", "Gala i sezon"], ["miesiac", "Miesięczne"], ["plebiscyty", "Plebiscyty"], ["klub", "Twój klub"], ["katalog", "Katalog i źródła"]] as const).map(([k, t]) => (
                <Pressable key={k} onPress={() => setZak(k)} style={[st.chip, zak === k && st.chipAktywny]}>
                  <Text style={{ color: zak === k ? K.naZlocie : K.tekst, fontSize: 12, fontWeight: "700" }}>{t}</Text>
                </Pressable>
              ))}
            </ScrollView>
            {zak !== "katalog" ? <ListaNagrod nagrody={lista.slice(-150)} pusty="Pierwsze nagrody zostaną przyznane po miesiącu gry / po sezonie." /> : (
              <View>
                <Text style={st.naglowek}>Trofea szczebla centralnego</Text>
                {Object.values(TROFEA_CENTRALNE).map((t) => (
                  <View key={t.kod} style={{ paddingVertical: 5, borderTopWidth: 1, borderTopColor: K.linia }}>
                    <Text style={[st.tekst, { fontSize: 13, fontWeight: "700" }]}>{IKONA[t.forma]} {t.nazwa}{t.premia ? ` — ${zl(t.premia)}` : ""}</Text>
                    <Text style={[st.maly, { fontSize: 11 }]}>{t.opis} {PEWN[t.pewnosc] ? `(${PEWN[t.pewnosc]})` : ""}</Text>
                    <Zrodla z={t.zrodla} />
                  </View>
                ))}
                <Text style={[st.maly, { marginTop: 6 }]}>STS Puchar Polski — nagrody za etap odpadnięcia: I runda {zl(PREMIE_PP_CENTRALNY.przegranyWRundzie[1])}, 1/16 {zl(PREMIE_PP_CENTRALNY.przegranyWRundzie[2])}, 1/8 {zl(PREMIE_PP_CENTRALNY.przegranyWRundzie[3])}, ćwierćfinał {zl(PREMIE_PP_CENTRALNY.przegranyWRundzie[4])}, półfinał {zl(PREMIE_PP_CENTRALNY.przegranyWRundzie[5])}; zdobywca PP ZPN {zl(PREMIE_PP_CENTRALNY.zdobywcaWzpn)}, finalista PP ZPN {zl(PREMIE_PP_CENTRALNY.finalistaWzpn)}.</Text>
                <Zrodla z={PREMIE_PP_CENTRALNY.zrodla} />
                <Text style={[st.naglowek, { marginTop: 12 }]}>Nagrody indywidualne</Text>
                {Object.values(NAGRODY_IND_CENTRALNE).map((n) => n && (
                  <View key={n.kod} style={{ paddingVertical: 4, borderTopWidth: 1, borderTopColor: K.linia }}>
                    <Text style={[st.tekst, { fontSize: 13, fontWeight: "700" }]}>{n.nazwa}</Text>
                    <Text style={[st.maly, { fontSize: 11 }]}>{n.kto} · {n.kiedy}</Text>
                    <Zrodla z={n.zrodla} />
                  </View>
                ))}
                {nz && (
                  <View style={{ marginTop: 12 }}>
                    <Text style={st.naglowek}>{nz.zpn} ({nz.status === "uzupelnione" ? "dane pełne" : nz.status === "czesciowe" ? "dane częściowe" : "do uzupełnienia"})</Text>
                    {nz.pucharWoj && <View style={{ paddingVertical: 4 }}><Text style={[st.tekst, { fontSize: 13, fontWeight: "700" }]}>🏆 {nz.pucharWoj.nazwa}</Text><Text style={[st.maly, { fontSize: 11 }]}>{nz.pucharWoj.trofeumOpis}{nz.pucharWoj.medaleZwyciezca ? ` · medale${typeof nz.pucharWoj.medaleZwyciezca === "number" ? ` (${nz.pucharWoj.medaleZwyciezca} szt.)` : ""}` : ""}{nz.pucharWoj.premiaZwyciezca ? ` · ${zl(nz.pucharWoj.premiaZwyciezca)} / finalista ${zl(nz.pucharWoj.premiaFinalista ?? 0)}` : ""}</Text><Zrodla z={nz.pucharWoj.zrodla} /></View>}
                    {(nz.podokregi ?? []).map((p, i) => <View key={i} style={{ paddingVertical: 4 }}><Text style={[st.tekst, { fontSize: 13, fontWeight: "700" }]}>🏆 {p.nazwa}</Text><Text style={[st.maly, { fontSize: 11 }]}>{p.opis}</Text><Zrodla z={p.zrodla} /></View>)}
                    {nz.ligi.map((l, i) => <View key={i} style={{ paddingVertical: 4 }}><Text style={[st.tekst, { fontSize: 13, fontWeight: "700" }]}>{IKONA[l.forma]} {l.nazwa}{l.voucher ? ` + voucher ${zl(l.voucher)}` : ""}</Text><Text style={[st.maly, { fontSize: 11 }]}>Szczebel: {l.szczebel.join(", ")}{l.podokreg ? ` · podokręg ${l.podokreg}` : ""}{l.kiedy ? ` · ${l.kiedy}` : ""}</Text><Zrodla z={l.zrodla} /></View>)}
                    {nz.superpuchar && <View style={{ paddingVertical: 4 }}><Text style={[st.tekst, { fontSize: 13, fontWeight: "700" }]}>🍽 {nz.superpuchar.nazwa}</Text><Text style={[st.maly, { fontSize: 11 }]}>{nz.superpuchar.opis}</Text><Zrodla z={nz.superpuchar.zrodla} /></View>}
                    {(nz.plebiscyty ?? []).map((p, i) => <View key={i} style={{ paddingVertical: 4 }}><Text style={[st.tekst, { fontSize: 13, fontWeight: "700" }]}>🗳 {p.nazwa}</Text><Text style={[st.maly, { fontSize: 11 }]}>{p.organizator} · {p.kiedy}</Text><Zrodla z={p.zrodla} /></View>)}
                    {nz.uwagi && <Text style={[st.maly, { fontSize: 11 }]}>ℹ {nz.uwagi}</Text>}
                  </View>
                )}
                <Text style={[st.naglowek, { marginTop: 12 }]}>Pozostałe województwa</Text>
                <Text style={st.maly}>{Object.values(NAGRODY_ZPN).map((n) => `${n.woj}: ${n.status === "uzupelnione" ? "pełne" : n.status === "czesciowe" ? "częściowe" : "do uzupełnienia"}`).join(" · ")}</Text>
                <Text style={[st.naglowek, { marginTop: 12 }]}>Czego nie ma w grze i dlaczego</Text>
                {POMINIETE_CENTRALNE.map((p, i) => <Text key={i} style={[st.maly, { fontSize: 11 }]}>• {p.nazwa} — {p.powod}</Text>)}
              </View>
            )}
            <Pressable style={[st.przycisk, { marginHorizontal: 0, marginTop: 16 }]} onPress={onClose}><Text style={st.przyciskTekst}>Zamknij</Text></Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
