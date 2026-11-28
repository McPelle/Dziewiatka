// 📚 Encyklopedia polskiej piłki: mistrzowie, Puchar i Superpuchar, królowie strzelców, rekordy, reprezentacja,
// kluby, legendy, stadiony, PZPN, ciekawostki. Zakładki + wyszukiwarka + zwijane sekcje; źródła przy każdej sekcji.
import { useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { ENCYKLOPEDIA } from "../data/encyklopedia";
import { K, st } from "./styl";

const ZAKLADKI: [string, string][] = [
  ["mistrzowie", "🏆 Mistrzowie"], ["puchar", "🥇 Puchar i Superpuchar"], ["krolowieStrzelcow", "👑 Królowie strzelców"],
  ["rekordy", "📊 Rekordy"], ["reprezentacja", "🇵🇱 Reprezentacja"], ["kluby", "🏟 Kluby"], ["legendy", "⭐ Legendy"],
  ["stadiony", "🏗 Stadiony"], ["pzpn", "⚖️ PZPN i rozgrywki"], ["ciekawostki", "💡 Ciekawostki"],
];
// Czytelne etykiety kluczy z danych.
const ETYKIETY: Record<string, string> = {
  sezony: "Sezony", finaly: "Finały", rekordy: "Rekordy", superpuchar: "Superpuchar Polski", mecze: "Mecze", lista: "Lista",
  goleEkstraklasa: "Klub 100 — gole w najwyższej lidze", meczeEkstraklasa: "Najwięcej meczów w najwyższej lidze", tytulyMistrzowskie: "Tytuły mistrzowskie klubów",
  pucharPolskiTytuly: "Zdobywcy Pucharu Polski", najwyzszeZwyciestwa: "Najwyższe zwycięstwa", frekwencja: "Frekwencja", serie: "Serie",
  najmlodsiDebiutanci: "Najmłodsi debiutanci", najstarsi: "Najstarsi zawodnicy", golWSezonie: "Najwięcej goli w sezonie", transfery: "Rekordowe transfery",
  historia: "Kamienie milowe", mistrzostwaSwiata: "Mistrzostwa świata", mistrzostwaEuropy: "Mistrzostwa Europy", igrzyskaOlimpijskie: "Igrzyska olimpijskie",
  ligaNarodow: "Liga Narodów", selekcjonerzy: "Selekcjonerzy", najwiecejWystepow: "Najwięcej występów w kadrze", najlepsiStrzelcy: "Najlepsi strzelcy kadry",
  rankingFIFA: "Ranking FIFA", aktualnaKadra: "Aktualna kadra", turnieje: "Turnieje", brakAwansu: "Eliminacje bez awansu", edycje: "Edycje", kamienie: "Kamienie milowe",
  zawodnicy: "Zawodnicy", sztab: "Sztab", fakty: "Fakty", udzialy: "Udziały", najlepszyWynik: "Najlepszy wynik", bilansNaMS: "Bilans na MŚ", bilansNaME: "Bilans na ME",
  selekcjoner: "Selekcjoner", kapitan: "Kapitan", rekordzista: "Rekordzista", stan: "Stan na", uwagi: "Uwagi", opis: "Opis",
};
const TYTUL_POLA = ["sezon", "data", "rok", "nazwisko", "zawodnik", "klub", "nazwa", "stadion", "turniej", "edycja", "kategoria"];
const UKRYTE = new Set(["zrodla", "zrodlo", "faktyZrodla", "id"]);
const etyk = (k: string) => ETYKIETY[k] ?? k.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());

function wartoscTekst(v: unknown): string {
  if (v == null) return "—";
  if (Array.isArray(v)) return v.map((x) => (typeof x === "object" ? Object.values(x as object).filter((y) => typeof y !== "object").join(" ") : String(x))).join(", ");
  if (typeof v === "object") return Object.entries(v as object).filter(([k]) => !UKRYTE.has(k)).map(([k, x]) => `${etyk(k)}: ${wartoscTekst(x)}`).join(" · ");
  return String(v);
}
function Zrodla({ v }: { v: unknown }) {
  const lista = (Array.isArray(v) ? v : v ? [v] : []).map(String);
  if (!lista.length) return null;
  const dom = [...new Set(lista.map((u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; } }))];
  return <Text style={[st.maly, { fontSize: 10, opacity: 0.7, marginTop: 2 }]}>📎 Źródła: {dom.join(", ")}</Text>;
}

function Element({ x, q }: { x: unknown; q: string }) {
  if (typeof x !== "object" || x == null) return <Text style={[st.maly, { color: K.tekst, paddingVertical: 2 }]}>• {String(x)}</Text>;
  const o = x as Record<string, unknown>;
  const tk = TYTUL_POLA.filter((k) => o[k] != null && typeof o[k] !== "object").slice(0, 2);
  const tytul = tk.map((k) => String(o[k])).join(" · ");
  const reszta = Object.entries(o).filter(([k]) => !UKRYTE.has(k) && !tk.includes(k));
  return (
    <View style={{ paddingVertical: 5, borderTopWidth: 1, borderTopColor: K.linia }}>
      {!!tytul && <Text style={[st.tekst, { fontSize: 13.5, fontWeight: "800" }]}>{podswietl(tytul, q)}</Text>}
      {reszta.map(([k, v]) => (
        <Text key={k} style={[st.maly, { marginTop: 1 }]}><Text style={{ color: K.szary }}>{etyk(k)}: </Text><Text style={{ color: K.tekst }}>{podswietl(wartoscTekst(v), q)}</Text></Text>
      ))}
      {"zrodlo" in o && typeof o.zrodlo === "string" && <Zrodla v={o.zrodlo} />}
    </View>
  );
}
function podswietl(t: string, q: string) {
  if (!q) return t;
  const i = t.toLowerCase().indexOf(q.toLowerCase());
  if (i < 0) return t;
  return <>{t.slice(0, i)}<Text style={{ backgroundColor: "rgba(255,206,71,0.35)" }}>{t.slice(i, i + q.length)}</Text>{t.slice(i + q.length)}</>;
}
const pasuje = (x: unknown, q: string) => !q || JSON.stringify(x).toLowerCase().includes(q.toLowerCase());

function Lista({ lista, q }: { lista: unknown[]; q: string }) {
  const [ile, setIle] = useState(40);
  const f = lista.filter((x) => pasuje(x, q));
  if (!f.length) return <Text style={st.maly}>Brak wyników dla „{q}”.</Text>;
  return (
    <View>
      {f.slice(0, ile).map((x, i) => <Element key={i} x={x} q={q} />)}
      {f.length > ile && (
        <Pressable onPress={() => setIle(ile + 60)} style={[st.przyciskMaly, { alignItems: "center", marginTop: 6, borderColor: K.akcent }]}>
          <Text style={[st.przyciskMalyTekst, { color: K.akcent }]}>Pokaż więcej ({f.length - ile})</Text>
        </Pressable>
      )}
    </View>
  );
}

function Sekcja({ nazwa, v, q, gl }: { nazwa: string; v: unknown; q: string; gl: number }) {
  const [otw, setOtw] = useState(gl === 0 || !!q);
  if (UKRYTE.has(nazwa) || !pasuje(v, q)) return null;
  if (v == null || typeof v !== "object") return (
    <Text style={[st.maly, { marginTop: 3 }]}><Text style={{ color: K.szary }}>{etyk(nazwa)}: </Text><Text style={{ color: K.tekst }}>{podswietl(String(v), q)}</Text></Text>
  );
  const o = v as Record<string, unknown>;
  const tresc = Array.isArray(v) ? <Lista lista={v} q={q} /> : (
    <View>
      {typeof o.opis === "string" && <Text style={[st.maly, { marginBottom: 4 }]}>{o.opis}</Text>}
      {Object.entries(o).filter(([k]) => k !== "opis").map(([k, x]) => <Sekcja key={k} nazwa={k} v={x} q={q} gl={gl + 1} />)}
      <Zrodla v={o.zrodla ?? o.zrodlo} />
    </View>
  );
  if (gl === 0) return tresc;
  return (
    <View style={{ marginTop: 8, borderLeftWidth: 2, borderLeftColor: K.akcent, paddingLeft: 8 }}>
      <Pressable onPress={() => setOtw(!otw)}>
        <Text style={[st.tekst, { fontWeight: "800", fontSize: 14 }]}>{otw ? "▾" : "▸"} {etyk(nazwa)}{Array.isArray(v) ? ` (${v.length})` : ""}</Text>
      </Pressable>
      {(otw || !!q) && tresc}
    </View>
  );
}

export function Encyklopedia({ widoczny, onClose }: { widoczny: boolean; onClose: () => void }) {
  const [tab, setTab] = useState("mistrzowie");
  const [q, setQ] = useState("");
  const meta = ENCYKLOPEDIA.meta as { tytul: string; stanNa: string; opis: string };
  const trafienia = useMemo(() => (q.length >= 3 ? ZAKLADKI.filter(([k]) => pasuje(ENCYKLOPEDIA[k], q)).map(([k]) => k) : []), [q]);
  return (
    <Modal visible={widoczny} transparent animationType="slide" onRequestClose={onClose}>
      <View style={st.zaslona}>
        <View style={[st.arkusz, { maxHeight: "92%", paddingBottom: 16 }]}>
          <ScrollView contentContainerStyle={{ padding: 16 }} stickyHeaderIndices={[1]}>
            <View>
              <Text style={st.tytul}>{meta.tytul}</Text>
              <Text style={[st.maly, { marginBottom: 6 }]}>{meta.opis} Stan na {meta.stanNa}.</Text>
            </View>
            <View style={{ backgroundColor: K.tlo ?? "#0d1117", paddingBottom: 6 }}>
              <TextInput value={q} onChangeText={setQ} placeholder="Szukaj: klub, piłkarz, sezon, stadion…" placeholderTextColor={K.szary}
                style={{ borderWidth: 1, borderColor: K.linia, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 7, color: K.tekst, marginBottom: 6 }} />
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={[st.wiersz, { gap: 6 }]}>
                  {ZAKLADKI.map(([k, t]) => {
                    const on = tab === k, traf = trafienia.includes(k);
                    return (
                      <Pressable key={k} onPress={() => setTab(k)} style={[st.przyciskMaly, { borderColor: on ? K.akcent : traf ? K.zielony : K.linia, backgroundColor: on ? "rgba(255,206,71,0.15)" : "transparent" }]}>
                        <Text style={[st.przyciskMalyTekst, { color: on ? K.akcent : traf ? K.zielony : K.szary }]}>{t}{traf && !on ? " •" : ""}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </ScrollView>
            </View>
            <View style={[st.karta, { marginHorizontal: 0, marginTop: 6 }]}>
              <Sekcja key={tab + q} nazwa={tab} v={ENCYKLOPEDIA[tab]} q={q.length >= 2 ? q : ""} gl={0} />
              {q.length >= 2 && !pasuje(ENCYKLOPEDIA[tab], q) && <Text style={st.maly}>W tej zakładce brak „{q}”.{trafienia.length ? ` Zobacz zakładki oznaczone •.` : ""}</Text>}
            </View>
            <Pressable style={[st.przycisk, { marginHorizontal: 0, marginTop: 10 }]} onPress={onClose}>
              <Text style={st.przyciskTekst}>Zamknij</Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
