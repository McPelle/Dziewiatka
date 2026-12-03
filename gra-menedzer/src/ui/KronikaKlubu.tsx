// „Historia i kronika” w podglądzie klubu (WidokKlubu): fakty, kalendarium, sezony, legendy i rekordziści, rywale,
// ludzie klubu, tradycje oraz bieżąca kronika (prasa lokalna, portale, kibice). Dane: engine/generatorSwiata.
// Fikcja gry jest zawsze podpisana („kronika gry”), fakty z danych gry — bez dopisku.
import { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { historiaKlubu, tekstWpisu, wpisyKlubu } from "../engine/generatorSwiata";
import type { Klub, StanGry } from "../engine/types";
import { K, st } from "./styl";
import { M } from "./motyw";
import { Twarz } from "./Twarz";
import { TabelaArchiwum } from "./TabelaArchiwum";
import { SkrotArchiwum } from "./SkrotArchiwum";
import type { GrupaArchiwum } from "../data/archiwum";

type Zakladka = "kronika" | "historia" | "legendy" | "rywale" | "ludzie" | "tradycje";
const ZAKLADKI: [Zakladka, string][] = [["kronika", "📰 Kronika"], ["historia", "📜 Historia"], ["legendy", "★ Legendy"], ["rywale", "⚔ Rywale"], ["ludzie", "👥 Ludzie"], ["tradycje", "🎪 Tradycje"]];
const Fikcja = () => <Text style={{ color: K.szary, fontSize: 10.5, fontStyle: "italic" }}> · kronika gry</Text>;
const Archiwum = () => <Text style={{ color: K.szary, fontSize: 10.5 }}> · 90minut.pl</Text>;

export function KronikaKlubu({ s, klub }: { s: StanGry; klub: Klub }) {
  const [otwarte, setOtwarte] = useState(false);
  const [zakl, setZakl] = useState<Zakladka>("kronika");
  const [ile, setIle] = useState(12);
  const [tabela, setTabela] = useState<{ g: GrupaArchiwum; n?: string } | null>(null);
  const h = useMemo(() => (otwarte ? historiaKlubu(s, klub.id) : null), [otwarte, s, klub.id, s.sezon, s.kolejka]); // eslint-disable-line react-hooks/exhaustive-deps
  const wpisy = useMemo(() => (otwarte ? wpisyKlubu(s, klub.id) : []), [otwarte, s, klub.id, s.sezon, s.kolejka]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <View style={[st.karta, { marginHorizontal: 0, marginTop: 14 }]}>
      <Pressable onPress={() => setOtwarte(!otwarte)} style={{ minHeight: 40, justifyContent: "center" }}>
        <Text style={st.naglowek}>📖 Historia i kronika {otwarte ? "▾" : "▸"}</Text>
        {!otwarte ? <Text style={st.maly}>Legendy, rekordziści, rywale, ludzie klubu, tradycje i lokalna prasa</Text> : null}
      </Pressable>
      {otwarte && h ? (<>
        <Text style={[st.maly, { marginBottom: 8 }]}>{h.wstep}</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
          {ZAKLADKI.map(([z, et]) => (
            <Pressable key={z} onPress={() => setZakl(z)} style={[st.chip, zakl === z ? st.chipAktywny : null, { minHeight: 34, paddingHorizontal: 10 }]}>
              <Text style={zakl === z ? st.chipTekstAktywny : [st.maly, { color: K.tekst }]}>{et}</Text>
            </Pressable>
          ))}
        </View>

        {zakl === "kronika" && (<>
          <Text style={[st.maly, { marginBottom: 4 }]}>Piszą o klubie: {h.media.gazeta} · {h.media.portal} · {h.media.radio} · {h.media.kibice}</Text>
          {wpisy.length === 0 ? <Text style={st.maly}>Kronika zapełni się w trakcie sezonu — wyniki, serie, jubileusze, transfery i rocznice.</Text> : null}
          {wpisy.slice(0, ile).map((w, i) => {
            const t = tekstWpisu(s, w);
            return (
              <View key={`${w.s}-${w.kol}-${w.t}-${i}`} style={{ paddingVertical: 7, borderTopWidth: 1, borderTopColor: K.linia }}>
                <Text style={[st.maly, { fontSize: 11, color: w.w >= 3 ? M.akcent : K.szary }]}>{t.ikona} {t.medium} · {t.kiedy}</Text>
                <Text style={[st.tekst, { fontSize: 14.5, fontWeight: w.w >= 2 ? "800" : "700", marginTop: 2 }]}>{t.naglowek}</Text>
                <Text style={[st.maly, { marginTop: 2 }]}>{t.lead}</Text>
              </View>
            );
          })}
          {wpisy.length > ile ? <Pressable onPress={() => setIle(ile + 15)} style={[st.przyciskMaly, { alignSelf: "flex-start", marginTop: 6 }]}><Text style={st.przyciskMalyTekst}>Starsze wpisy ({wpisy.length - ile})</Text></Pressable> : null}
        </>)}

        {zakl === "historia" && (<>
          {h.kalendarium.map((x, i) => (
            <View key={i} style={[st.wiersz, { alignItems: "flex-start", paddingVertical: 4, borderTopWidth: 1, borderTopColor: K.linia }]}>
              <Text style={{ color: M.akcent, width: 46, fontWeight: "800" }}>{x.rok}</Text>
              <Text style={[st.maly, { flex: 1, color: K.tekst }]}>{x.tekst}{x.zrodlo === "kronika" ? <Fikcja /> : x.zrodlo === "gra" ? <Text style={{ color: K.szary, fontSize: 10.5 }}> · w grze</Text> : x.zrodlo === "archiwum" ? <Archiwum /> : null}</Text>
            </View>
          ))}
          {/* prawdziwe archiwum sezonów (90minut.pl) — ten sam skrót co w Muzeum; poniżej tylko sezony gry i kroniki */}
          <SkrotArchiwum s={s} klub={klub} tytul="Archiwum sezonów (90minut.pl)" ile={6} odstep={10} />
          {h.sezony.some((x) => x.zrodlo !== "archiwum") ? <Text style={[st.naglowek, { marginTop: 10 }]}>Sezony</Text> : null}
          {h.sezony.filter((x) => x.zrodlo !== "archiwum").slice(0, 20).map((x) => {
            const wiersz = (
              <Text style={[st.maly, { paddingVertical: 1 }]}>
                {x.sezon}/{String((x.sezon + 1) % 100).padStart(2, "0")} · {x.zrodlo === "archiwum" && x.tabela?.grupa ? `${x.liga} (${x.tabela.grupa})` : x.liga} · {x.miejsce}. miejsce{x.druzyn ? `/${x.druzyn}` : ""}{x.pkt != null ? ` · ${x.pkt} pkt` : ""}{x.bz != null ? ` · ${x.bz}:${x.bs}` : ""}{x.wynik === "awans" ? " ⬆️" : x.wynik === "spadek" ? " ⬇️" : x.wynik === "mistrz" ? " 🏆" : ""}{x.zrodlo === "kronika" ? <Fikcja /> : x.zrodlo === "archiwum" ? <Archiwum /> : null}
                {x.tabela ? <Text style={{ color: K.niebieski }}> · tabela ›</Text> : null}
              </Text>
            );
            return x.tabela ? <Pressable key={x.sezon} onPress={() => setTabela({ g: x.tabela!, n: x.nazwaWTabeli })}>{wiersz}</Pressable> : <View key={x.sezon}>{wiersz}</View>;
          })}
          {h.sezony.some((x) => x.zrodlo === "kronika") ? <Text style={[st.maly, { fontSize: 11, marginTop: 4, fontStyle: "italic" }]}>Sezony sprzed startu gry to symulacja wsteczna kroniki gry — nie są to dane historyczne.</Text> : null}
          {h.rekordy.some((r) => r.zrodlo !== "archiwum") ? <Text style={[st.naglowek, { marginTop: 10 }]}>Rekordy</Text> : null}
          {h.rekordy.filter((r) => r.zrodlo !== "archiwum").map((r, i) => <Text key={i} style={[st.maly, { paddingVertical: 1 }]}>🏅 {r.etykieta}: <Text style={{ color: K.tekst, fontWeight: "800" }}>{r.wartosc}</Text>{r.kto ? ` — ${r.kto}` : ""}{r.zrodlo === "kronika" ? <Fikcja /> : r.zrodlo === "archiwum" ? <Archiwum /> : null}</Text>)}
        </>)}

        {zakl === "legendy" && (<>
          {h.legendy.length === 0 ? <Text style={st.maly}>{h.fakty.centralny ? "Prawdziwa historia klubu jest dobrze udokumentowana — gra nie dopisuje do niej zmyślonych legend. Nowe legendy powstaną w trakcie Twojej kariery (Muzeum klubu)." : "Klub jest zbyt młody na legendy — pierwsze rodzą się właśnie teraz."}</Text> : null}
          {h.legendy.map((l) => (
            <View key={l.osoba.id} style={[st.wiersz, { gap: 10, alignItems: "flex-start", paddingVertical: 7, borderTopWidth: 1, borderTopColor: K.linia }]}>
              <Twarz seed={l.osoba.id} dna={l.osoba.dna} rozmiar={42} rola="zawodnik" wiek={Math.min(60, s.sezon - l.osoba.rokUr)} jersey="#2a2f3a" />
              <View style={{ flex: 1 }}>
                <Text style={[st.tekst, { fontSize: 14, fontWeight: "800" }]}>{l.osoba.imie}{l.przydomek ? ` „${l.przydomek}”` : ""} {l.osoba.nazwisko}</Text>
                <Text style={[st.maly, { color: M.akcent }]}>{l.tytul} · {l.poz} · {l.od}–{l.do} · {l.mecze} m.{l.gole ? ` · ${l.gole} g.` : ""}<Fikcja /></Text>
                <Text style={[st.maly, { marginTop: 2 }]}>{l.opis}</Text>
              </View>
            </View>
          ))}
        </>)}

        {zakl === "rywale" && (<>
          {h.rywalizacje.length === 0 ? <Text style={st.maly}>Brak bliskich rywali w rozgrywkach.</Text> : null}
          {h.rywalizacje.map((r) => (
            <View key={r.klubId} style={{ paddingVertical: 6, borderTopWidth: 1, borderTopColor: K.linia }}>
              <Text style={[st.tekst, { fontSize: 14, fontWeight: "800" }]}>⚔ {r.nazwa}</Text>
              <Text style={st.maly}>{r.etykieta}{r.km != null ? ` · ${r.km} km` : ""}{r.bilans ? ` · bilans w karierze: ${r.bilans.w}-${r.bilans.r}-${r.bilans.p}` : ""}</Text>
              {r.anegdota ? <Text style={[st.maly, { fontStyle: "italic" }]}>{r.anegdota}</Text> : null}
            </View>
          ))}
        </>)}

        {zakl === "ludzie" && h.postacie.map((p) => (
          <View key={p.osoba.id} style={[st.wiersz, { gap: 10, alignItems: "flex-start", paddingVertical: 7, borderTopWidth: 1, borderTopColor: K.linia }]}>
            <Twarz seed={p.osoba.id} dna={p.osoba.dna} rozmiar={38} rola={p.rola.kod === "prezes" ? "prezes" : "inna"} wiek={s.sezon - p.osoba.rokUr} jersey="#3a3f4a" />
            <View style={{ flex: 1 }}>
              <Text style={[st.tekst, { fontSize: 14, fontWeight: "800" }]}>{p.osoba.imie} {p.osoba.nazwisko}</Text>
              <Text style={[st.maly, { color: M.akcent }]}>„{p.potocznie}” · {p.rola.nazwa}<Fikcja /></Text>
              <Text style={[st.maly, { marginTop: 2 }]}>{p.opis}</Text>
            </View>
          </View>
        ))}

        {zakl === "tradycje" && h.tradycje.map((t, i) => (
          <View key={i} style={{ paddingVertical: 6, borderTopWidth: 1, borderTopColor: K.linia }}>
            <Text style={[st.tekst, { fontSize: 14, fontWeight: "800" }]}>{t.ikona} {t.nazwa}<Fikcja /></Text>
            <Text style={st.maly}>{t.opis}</Text>
          </View>
        ))}
      </>) : null}
      <TabelaArchiwum grupa={tabela?.g ?? null} wyrozniona={tabela?.n} onClose={() => setTabela(null)} />
    </View>
  );
}
