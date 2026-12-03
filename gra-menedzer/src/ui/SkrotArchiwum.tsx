// „Przed karierą”: skrót PRAWDZIWEGO archiwum sezonów klubu (src/data/archiwum, źródło 90minut.pl) — tabele końcowe
// (liga, miejsce, punkty, bilans bramek), rekordy z archiwum i Puchary Polski na szczeblu ZPN sprzed startu gry.
// Wspólny dla Muzeum klubu i zakładki „Historia” w podglądzie klubu (KronikaKlubu). Dotknięcie sezonu otwiera TabelaArchiwum.
// Gdy klub nie ma żadnych danych w archiwum (albo jest klubem własnym gracza) — sekcja się nie pokazuje (null).
import { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { pucharyKlubu, ZRODLO_ARCHIWUM, type GrupaArchiwum, type PucharArchiwum } from "../data/archiwum";
import { rekordyArchiwum, sezonyArchiwum, type RekordKlubu, type SezonHistorii } from "../engine/generatorSwiata/historia";
import { poziomStartowy, stanSwiata } from "../engine/generatorSwiata/stan";
import { narzKlubu } from "../engine/odmiana";
import { wojKlubu } from "../engine/regiony";
import type { Klub, StanGry } from "../engine/types";
import { Ikona } from "./Ikona";
import { K, st } from "./styl";
import { M } from "./motyw";
import { TabelaArchiwum } from "./TabelaArchiwum";

const sezTxt = (r: number) => `${r}/${String((r + 1) % 100).padStart(2, "0")}`;
const WYNIK: Record<SezonHistorii["wynik"], { t: string; k: string }> = {
  mistrz: { t: "Mistrz", k: K.akcent }, awans: { t: "Awans", k: K.zielony }, spadek: { t: "Spadek", k: K.czerwony }, utrzymanie: { t: "Utrzymanie", k: K.szary },
};

export interface DaneArchiwumKlubu { sezony: SezonHistorii[]; rekordy: RekordKlubu[]; puchary: PucharArchiwum[]; startSezon: number }

/** Archiwum klubu sprzed startu gry (null — brak danych / klub własny). */
export function daneArchiwumKlubu(s: StanGry, klub: Klub): DaneArchiwumKlubu | null {
  if (klub.wlasny) return null;
  const woj = klub.woj ?? wojKlubu(klub);
  const startSezon = stanSwiata(s).startSezon;
  const sezony = [...sezonyArchiwum(klub, woj, startSezon, poziomStartowy(s, klub.id)).values()].sort((a, b) => b.sezon - a.sezon);
  const puchary = pucharyKlubu(klub.nazwa, woj).filter((p) => p.rok < startSezon).sort((a, b) => b.rok - a.rok);
  if (!sezony.length && !puchary.length) return null;
  return { sezony, rekordy: rekordyArchiwum(sezony), puchary, startSezon };
}

function Naglowek({ ikona, tekst, rozmiar = 16 }: { ikona: string; tekst: string; rozmiar?: number }) {
  return (
    <View style={[st.wiersz, { gap: 6, marginBottom: 4 }]}>
      <Ikona nazwa={ikona} rozmiar={rozmiar + 2} />
      <Text style={[st.naglowek, { marginBottom: 0, fontSize: rozmiar }]}>{tekst}</Text>
    </View>
  );
}

/** Skrót archiwum: sezony (dotknij → pełna tabela), rekordy, puchary ZPN. `tytul` — nagłówek sekcji (Muzeum: „Przed karierą”). */
export function SkrotArchiwum({ s, klub, tytul = "Przed karierą", ile = 8, odstep = 0 }: { s: StanGry; klub: Klub; tytul?: string | null; ile?: number; odstep?: number }) {
  const [wszystkie, setWszystkie] = useState(false);
  const [tabela, setTabela] = useState<{ g: GrupaArchiwum; n?: string } | null>(null);
  const d = useMemo(() => daneArchiwumKlubu(s, klub), [s, klub.id, klub.nazwa]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!d) return null;
  const widoczne = wszystkie ? d.sezony : d.sezony.slice(0, ile);

  return (
    <View style={{ marginTop: odstep }}>
      {tytul ? <Naglowek ikona="kalendarz" tekst={tytul} /> : null}
      <Text style={[st.maly, { fontSize: 11.5, marginBottom: 4 }]}>
        Prawdziwe tabele końcowe sprzed startu gry ({sezTxt(d.startSezon)}){d.sezony.length ? " — dotknij sezonu, by zobaczyć całą tabelę" : ""}.
      </Text>
      {widoczne.map((x) => {
        const w = x.wynik === "utrzymanie" && !x.wynikPewny ? null : WYNIK[x.wynik];
        const gr = x.tabela?.grupa?.replace(/\s*\((.+)\)$/, " – $1");
        const liga = gr ? `${x.liga} (${/^[IVX]+$/.test(gr) ? `gr. ${gr}` : gr})` : x.liga;
        return (
          <Pressable key={x.sezon} disabled={!x.tabela} onPress={() => x.tabela && setTabela({ g: x.tabela, n: x.nazwaWTabeli })}
            style={({ pressed }) => [{ paddingVertical: 6, borderTopWidth: 1, borderTopColor: K.linia, opacity: pressed ? 0.6 : 1 }]}>
            <View style={[st.wiersz, { justifyContent: "space-between", gap: 8 }]}>
              <Text style={[st.tekst, { fontSize: 14, flex: 1 }]} numberOfLines={1}>
                <Text style={{ fontWeight: "800" }}>{sezTxt(x.sezon)}</Text> · {liga}
              </Text>
              {w ? <Text style={{ color: w.k, fontWeight: "800", fontSize: 12.5 }}>{w.t}</Text> : null}
            </View>
            <View style={[st.wiersz, { justifyContent: "space-between" }]}>
              <Text style={[st.maly, { fontSize: 12 }]}>
                <Text style={{ color: x.miejsce === 1 ? M.akcent : K.tekst, fontWeight: "800" }}>{x.miejsce}. miejsce</Text>
                {x.druzyn ? ` / ${x.druzyn}` : ""}{x.pkt != null ? ` · ${x.pkt} pkt` : ""}{x.m ? ` · ${x.m} m.` : ""}{x.bz != null ? ` · bramki ${x.bz}:${x.bs}` : ""}
              </Text>
              {x.tabela ? <Text style={[st.maly, { fontSize: 11, color: K.niebieski }]}>tabela ›</Text> : null}
            </View>
            {x.nazwaWTabeli && x.nazwaWTabeli !== klub.nazwa ? <Text style={[st.maly, { fontSize: 10.5 }]}>w tabeli jako „{x.nazwaWTabeli}”</Text> : null}
          </Pressable>
        );
      })}
      {d.sezony.length > ile ? (
        <Pressable onPress={() => setWszystkie(!wszystkie)} style={{ paddingVertical: 6 }}>
          <Text style={[st.maly, { color: K.niebieski }]}>{wszystkie ? "Pokaż mniej" : `Wszystkie sezony z archiwum (${d.sezony.length}) ›`}</Text>
        </Pressable>
      ) : null}

      {d.rekordy.length ? (
        <View style={{ marginTop: 10 }}>
          <Naglowek ikona="medal" tekst="Rekordy z archiwum" rozmiar={14} />
          {d.rekordy.map((r, i) => (
            <Text key={i} style={[st.maly, { paddingVertical: 1 }]}>
              {r.etykieta}: <Text style={{ color: K.tekst, fontWeight: "800" }}>{r.wartosc}</Text>{r.kto ? ` — ${r.kto}` : ""}
            </Text>
          ))}
        </View>
      ) : null}

      {d.puchary.length ? (
        <View style={{ marginTop: 10 }}>
          <Naglowek ikona="puchar" tekst={`Puchar Polski — szczebel ${d.puchary.every((p) => p.woj === "centralne") ? "centralny" : "ZPN"} (${d.puchary.length})`} rozmiar={14} />
          {d.puchary.map((p) => (
            <Text key={`${p.woj}-${p.rok}`} style={[st.maly, { paddingVertical: 1 }]}>
              <Text style={{ color: M.akcent, fontWeight: "800" }}>{sezTxt(p.rok)}</Text> · zwycięstwo w finale {p.wynik.replace(/(\d+)-(\d+)/g, "$1:$2")} z {narzKlubu(p.finalista)}
            </Text>
          ))}
        </View>
      ) : null}

      <Text style={[st.maly, { fontSize: 10.5, marginTop: 6, color: K.szary }]}>Źródło: {ZRODLO_ARCHIWUM} (archiwum sezonów)</Text>
      <TabelaArchiwum grupa={tabela?.g ?? null} wyrozniona={tabela?.n} onClose={() => setTabela(null)} />
    </View>
  );
}
