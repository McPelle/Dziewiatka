// Panel sieci skautów: misje z filtrem (cel, region, dokładna pozycja BR→DN, wiek, OVR, potencjał, szczebel, kontrakt,
// noga, limit ceny), aktywne misje, analiza najbliższego rywala i raporty z przedziałem oceny + akcje (oferta, testy, obserwacja).
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { zl } from "./format";
import {
  aktywneMisje, analizaRywala, FILTR_DOMYSLNY, kosztMisjiFiltr, limitMisji, obserwujPonownie, odwolajMisje,
  POZYCJE_SKAUT, REGIONY_SKAUT, sciagnijTalent, usunRaport, wiekMinimalny, wyslijMisje, type RegionSkaut,
  dniDoPowrotu, planMisji,
} from "../engine/skauting";
import { osieRadaru, sredniaRadaru, wartosciRadaru } from "../engine/umiejetnosci";
import { RadarUmiejetnosci } from "./WykresyZawodnika";
import { poziomSztabu } from "../engine/sztab";
import { przelaczObserwowanego, zlozOferte } from "../engine/transfery";
import { mozeTesty, wezNaTesty } from "../engine/testy";
import { ETYKIETA_POZ } from "../data/pozycje";
import { narodowoscKraju } from "../data/narodowosci";
import type { FiltrSkauta, StanGry } from "../engine/types";
import { K, st } from "./styl";
import { M, akcentA } from "./motyw";

const info = (t: string) => { if (typeof window !== "undefined" && window.alert) window.alert(t); };
const KOLOR_OCENY = { A: "#2ecc71", B: "#3498db", C: "#f1c40f", D: "#95a5a6" } as const;
const WIEK: [string, number, number][] = [["10–14", 10, 14], ["15–17", 15, 17], ["15–19", 15, 19], ["18–21", 18, 21], ["U-23", 17, 23], ["22–28", 22, 28], ["26–31", 26, 31], ["29+", 29, 38], ["Dowolny", 15, 38]];
const OVR = [0, 30, 40, 50, 60, 70, 80];
const POT = [0, 50, 60, 70, 80, 85];
const CENA = [0, 20_000, 100_000, 500_000, 2_000_000, 10_000_000];

function Chip({ on, t, onPress, kolor = K.niebieski }: { on: boolean; t: string; onPress: () => void; kolor?: string }) {
  return (
    <Pressable onPress={onPress} style={[st.przyciskMaly, { borderColor: on ? kolor : K.linia, backgroundColor: on ? (kolor === M.akcent ? akcentA(0.2) : kolor + "33") : "transparent", paddingHorizontal: 8 }]}>
      <Text style={[st.przyciskMalyTekst, { color: on ? kolor : K.szary, fontSize: 11 }]}>{t}</Text>
    </Pressable>
  );
}
function Rzad({ tytul, children }: { tytul: string; children: React.ReactNode }) {
  return (
    <View style={{ marginTop: 6 }}>
      <Text style={[st.maly, { fontWeight: "700", marginBottom: 3 }]}>{tytul}</Text>
      <View style={[st.wiersz, { flexWrap: "wrap", gap: 5 }]}>{children}</View>
    </View>
  );
}

export function SkautPanel({ s, odswiez, profil }: { s: StanGry; odswiez: () => void; profil: (id: string) => void }) {
  const [f, setF] = useState<FiltrSkauta>({ ...FILTR_DOMYSLNY });
  const [region, setRegion] = useState<RegionSkaut>("Moje województwo");
  const [sort, setSort] = useState<"ocena" | "pot" | "ovr" | "wiek">("ocena");
  const [filtrPoz, setFiltrPoz] = useState<string>("wszystkie");
  const ust = (x: Partial<FiltrSkauta>) => setF({ ...f, ...x });
  const lvl = poziomSztabu(s, "skaut");
  const skaut = s.kluby[s.mojKlub]?.sztab?.skaut;
  const misje = aktywneMisje(s);
  const limit = limitMisji(s);
  const regiony: readonly RegionSkaut[] = f.cel === "kluby" ? REGIONY_SKAUT.filter((r) => r === "Moje województwo" || r === "Polska") : REGIONY_SKAUT;
  const reg = regiony.includes(region) ? region : regiony[0];
  const raporty = Object.values(s.raportySkauta ?? {}).filter((r) => s.zawodnicy[r.zId]);
  const posort = raporty.filter((r) => filtrPoz === "wszystkie" || s.zawodnicy[r.zId].pozS === filtrPoz).sort((a, b) => {
    if (sort === "ocena") return a.ocena.localeCompare(b.ocena) || b.potMax - a.potMax;
    if (sort === "pot") return b.potMax + b.potMin - a.potMax - a.potMin;
    if (sort === "ovr") return b.ovrMax + b.ovrMin - a.ovrMax - a.ovrMin;
    return s.zawodnicy[a.zId].wiek - s.zawodnicy[b.zId].wiek;
  });

  return (
    <View>
      <Text style={[st.naglowek, { marginTop: 14 }]}>🔎 Sieć skautów</Text>
      {!lvl ? (
        <Text style={[st.maly, { marginBottom: 6 }]}>Zatrudnij skauta (wyżej), aby wysyłać misje: talenty, zawodników z klubów i wolnych — na konkretną pozycję.</Text>
      ) : (
        <View style={[st.karta, { marginBottom: 8 }]}>
          <Text style={st.maly}>Główny skaut: <Text style={{ color: K.tekst, fontWeight: "700" }}>{skaut?.imie} {skaut?.nazwisko}</Text>{skaut?.specjalizacja ? ` · specjalizacja: ${skaut.specjalizacja}` : ""} · misje w terenie {misje.length}/{limit}</Text>

          <Rzad tytul="Cel misji">
            <Chip on={f.cel === "talenty"} t="🌱 Talenty (bez klubu)" onPress={() => ust({ cel: "talenty", wiekOd: 15, wiekDo: 19 })} />
            <Chip on={f.cel === "kluby"} t="🏟 Zawodnicy z klubów" onPress={() => ust({ cel: "kluby", wiekOd: 18, wiekDo: 30 })} />
            <Chip on={f.cel === "wolni"} t="🆓 Wolni (od zaraz)" onPress={() => ust({ cel: "wolni", wiekOd: 18, wiekDo: 33 })} />
          </Rzad>
          <Rzad tytul="Region">
            {regiony.map((r) => <Chip key={r} on={reg === r} t={r} onPress={() => setRegion(r)} />)}
          </Rzad>
          <Rzad tytul="Pozycja (dokładna)">
            <Chip on={f.pozycja === "dowolna"} t="Dowolna" onPress={() => ust({ pozycja: "dowolna" })} kolor={M.akcent} />
            {POZYCJE_SKAUT.map((p) => <Chip key={p} on={f.pozycja === p} t={`${p} · ${ETYKIETA_POZ[p]}`} onPress={() => ust({ pozycja: p })} kolor={M.akcent} />)}
          </Rzad>
          <Rzad tytul="Wiek">
            {WIEK.map(([t, a, b]) => <Chip key={t} on={f.wiekOd === a && f.wiekDo === b} t={t} onPress={() => ust({ wiekOd: a, wiekDo: b })} />)}
          </Rzad>
          <Rzad tytul="Minimalny OVR (obecne umiejętności)">
            {OVR.map((o) => <Chip key={o} on={f.minOvr === o} t={o ? `${o}+` : "bez progu"} onPress={() => ust({ minOvr: o })} />)}
          </Rzad>
          <Rzad tytul="Minimalny potencjał">
            {POT.map((o) => <Chip key={o} on={f.minPot === o} t={o ? `${o}+` : "bez progu"} onPress={() => ust({ minPot: o })} />)}
          </Rzad>
          <Rzad tytul="Maksymalny OVR (do)">
            {[0, 40, 50, 60, 70, 80].map((o) => <Chip key={o} on={(f.maxOvr ?? 0) === o} t={o ? `do ${o}` : "bez limitu"} onPress={() => ust({ maxOvr: o })} />)}
          </Rzad>
          <Rzad tytul="Maksymalny potencjał (do)">
            {[0, 60, 70, 80, 90].map((o) => <Chip key={o} on={(f.maxPot ?? 0) === o} t={o ? `do ${o}` : "bez limitu"} onPress={() => ust({ maxPot: o })} />)}
          </Rzad>
          {(((f.maxOvr ?? 0) > 0 && f.maxOvr! < f.minOvr) || ((f.maxPot ?? 0) > 0 && f.maxPot! < f.minPot)) && <Text style={[st.maly, { color: K.czerwony }]}>⚠ Górna granica jest niższa od dolnej — popraw widełki.</Text>}
          <Text style={st.maly}>Skaut przywiezie zawodników mieszczących się w widełkach: obecny OVR {f.minOvr || "dowolny"}{(f.maxOvr ?? 0) > 0 ? `–${f.maxOvr}` : "+"}, potencjał {f.minPot || "dowolny"}{(f.maxPot ?? 0) > 0 ? `–${f.maxPot}` : "+"}. Raport podaje przedział — skaut może się pomylić o kilka punktów.</Text>
          {f.cel === "kluby" && (
            <>
              <Rzad tytul="Szczebel lig">
                {([["moj", "Moja liga"], ["wyzej", "1–2 wyżej"], ["nizej", "1–2 niżej"], ["wszystkie", "±2 szczeble"]] as const).map(([k, t]) => <Chip key={k} on={f.szczebel === k} t={t} onPress={() => ust({ szczebel: k })} />)}
              </Rzad>
              <Rzad tytul="Kontrakt">
                <Chip on={f.kontrakt === "dowolny"} t="Dowolny" onPress={() => ust({ kontrakt: "dowolny" })} />
                <Chip on={f.kontrakt === "wygasajacy"} t="Wygasa po sezonie (umowa wstępna)" onPress={() => ust({ kontrakt: "wygasajacy" })} />
              </Rzad>
              <Rzad tytul="Maks. wartość">
                {CENA.map((c) => <Chip key={c} on={f.maxCena === c} t={c ? `≤ ${zl(c)}` : "bez limitu"} onPress={() => ust({ maxCena: c })} />)}
              </Rzad>
            </>
          )}
          <Rzad tytul="Lepsza noga">
            {(["dowolna", "lewa", "prawa"] as const).map((n) => <Chip key={n} on={f.noga === n} t={n} onPress={() => ust({ noga: n })} />)}
          </Rzad>
          <Pressable disabled={misje.length >= limit} onPress={() => { const b = wyslijMisje(s, reg, f); if (b) info(b); odswiez(); }}
            style={[st.przyciskMaly, { marginTop: 10, alignItems: "center", borderColor: K.zielony, opacity: misje.length >= limit ? 0.5 : 1 }]}>
            <Text style={[st.przyciskMalyTekst, { color: K.zielony }]}>📤 Wyślij skauta · {zl(kosztMisjiFiltr(s, reg, f))} · ok. {planMisji(s, reg, f).dni} dni</Text>
          </Pressable>
          <Text style={[st.maly, { fontSize: 10, marginTop: 4 }]}>Przepisy: pierwszy kontrakt od 15 lat (PZPN), cudzoziemcy z UE od 16, spoza UE od 18 (FIFA art. 19); niepełnoletni maks. 3 lata (art. 18). Wolni zawodnicy mogą być rejestrowani także poza oknem.</Text>

          {misje.length > 0 && (
            <View style={{ marginTop: 8 }}>
              <Text style={[st.maly, { fontWeight: "700" }]}>Misje w terenie:</Text>
              {misje.map((m) => (
                <View key={m.id} style={[st.wiersz, { justifyContent: "space-between", paddingVertical: 3 }]}>
                  <Text style={[st.maly, { flex: 1 }]}>🧭 {m.region} · {m.filtr.cel} · {m.filtr.pozycja === "dowolna" ? "każda poz." : m.filtr.pozycja} · {m.filtr.wiekOd}–{m.filtr.wiekDo} l. — raport za ok. {dniDoPowrotu(s, m)} dni{m.mecze ? ` (obejrzy ~${m.mecze} ${m.mecze === 1 ? "mecz" : "mecze"})` : ""}</Text>
                  <Pressable onPress={() => { odwolajMisje(s, m.id); odswiez(); }}><Text style={[st.maly, { color: K.czerwony }]}>odwołaj</Text></Pressable>
                </View>
              ))}
            </View>
          )}
        </View>
      )}

      {/* Analiza rywala */}
      <View style={[st.karta, { marginBottom: 8 }]}>
        <View style={[st.wiersz, { justifyContent: "space-between" }]}>
          <Text style={[st.tekst, { fontWeight: "800" }]}>📋 Analiza najbliższego rywala</Text>
          <Pressable onPress={() => { const b = analizaRywala(s); if (b) info(b); odswiez(); }} style={[st.przyciskMaly, { borderColor: M.akcent }]}>
            <Text style={[st.przyciskMalyTekst, { color: M.akcent }]}>Zleć</Text>
          </Pressable>
        </View>
        {s.raportRywala && s.raportRywala.sezon === s.sezon && s.raportRywala.kolejka === s.kolejka
          ? s.raportRywala.tekst.map((t, i) => <Text key={i} style={[st.maly, { marginTop: 2 }]}>{t}</Text>)
          : <Text style={st.maly}>Skaut/analityk obejrzy rywala przed meczem: siła, groźni zawodnicy, absencje, forma + bonus taktyczny.</Text>}
      </View>

      {/* Raporty */}
      {raporty.length > 0 && (
        <View style={[st.karta, { marginBottom: 8 }]}>
          <Text style={[st.tekst, { fontWeight: "800" }]}>🗂 Raporty skautów ({raporty.length})</Text>
          <View style={[st.wiersz, { flexWrap: "wrap", gap: 5, marginTop: 4 }]}>
            {([["ocena", "Rekomendacja"], ["pot", "Potencjał"], ["ovr", "OVR"], ["wiek", "Wiek"]] as const).map(([k, t]) => <Chip key={k} on={sort === k} t={t} onPress={() => setSort(k)} kolor={M.akcent} />)}
          </View>
          <View style={[st.wiersz, { flexWrap: "wrap", gap: 4, marginTop: 4 }]}>
            {["wszystkie", ...POZYCJE_SKAUT].map((p) => <Chip key={p} on={filtrPoz === p} t={p} onPress={() => setFiltrPoz(p)} />)}
          </View>
          {posort.map((r) => {
            const z = s.zawodnicy[r.zId];
            const klub = z.klubId ? s.kluby[z.klubId] : undefined;
            const talent = (s.odkryci ?? []).includes(z.id);
            const obserw = (s.obserwowani ?? []).includes(z.id);
            const minW = wiekMinimalny(z);
            return (
              <View key={r.zId} style={{ paddingVertical: 6, borderTopWidth: 1, borderTopColor: K.linia }}>
                <View style={[st.wiersz, { gap: 8, alignItems: "flex-start" }]}>
                  <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: KOLOR_OCENY[r.ocena], alignItems: "center", justifyContent: "center" }}>
                    <Text style={{ color: "#111", fontWeight: "900" }}>{r.ocena}</Text>
                  </View>
                  <Pressable style={{ flex: 1 }} onPress={() => profil(z.id)}>
                    <Text style={[st.tekst, { fontSize: 14 }]} numberOfLines={1}>{narodowoscKraju(z.kraj)?.flaga ?? "🇵🇱"} {z.imie} {z.nazwisko} {obserw ? "⭐" : ""}</Text>
                    <Text style={st.maly}>{z.wiek} l. · {z.pozS ?? z.poz} · {klub ? klub.nazwa : z.klubId === s.mojKlub ? "Twój klub" : "bez klubu"} · noga {z.noga ?? "?"}</Text>
                    <Text style={st.maly}>OVR <Text style={{ color: K.tekst }}>{r.ovrMin === r.ovrMax ? r.ovrMin : `${r.ovrMin}–${r.ovrMax}`}</Text> · pot. <Text style={{ color: M.akcent }}>{r.potMin}–{r.potMax}</Text> · obserwacje: {r.obs}{r.cena ? ` · wart. ~${zl(r.cena)}` : ""} · pensja ~{zl(r.pensja)}/kol.</Text>
                    {r.mocne.length > 0 && <Text style={[st.maly, { color: K.zielony }]}>＋ {r.mocne.join(", ")}</Text>}
                    {r.slabe.length > 0 && <Text style={[st.maly, { color: K.czerwony }]}>－ {r.slabe.join(", ")}</Text>}
                    {r.uwagi.map((u, i) => <Text key={i} style={[st.maly, { fontSize: 10 }]}>⚖️ {u}</Text>)}
                  </Pressable>
                  {r.obs >= 2 || r.ovrMax - r.ovrMin <= 8 ? (() => { // mała pajęczyna: profil umiejętności (dokładny dopiero po kilku obserwacjach) na tle Twojej kadry na tej pozycji
                    const osie = osieRadaru(z); const moi = s.kluby[s.mojKlub].zawodnicy.map((id) => s.zawodnicy[id]).filter((x) => x && x.poz === z.poz);
                    return <Pressable onPress={() => profil(z.id)} accessibilityLabel="Profil umiejętności"><RadarUmiejetnosci maly rozmiar={66} osie={osie.map((o) => o.etykieta)} wartosci={wartosciRadaru(z, osie)} porownanie={sredniaRadaru(moi, osie)} klucz={`sk${z.id}`} /></Pressable>;
                  })() : null}
                </View>
                <View style={[st.wiersz, { flexWrap: "wrap", gap: 5, marginTop: 4 }]}>
                  <Chip on={false} t="🔍 Obserwuj ponownie" onPress={() => { const b = obserwujPonownie(s, z.id); if (b) info(b); odswiez(); }} />
                  <Chip on={obserw} t={obserw ? "⭐ Na liście" : "☆ Na listę obserwowanych"} onPress={() => { przelaczObserwowanego(s, z.id); odswiez(); }} kolor={M.akcent} />
                  {talent && z.wiek >= minW && <Chip on={false} t="✍️ Ściągnij do akademii" onPress={() => { const b = sciagnijTalent(s, z.id); if (b) info(b); else usunRaport(s, z.id); odswiez(); }} kolor={K.zielony} />}
                  {talent && z.wiek < minW && <Text style={st.maly}>podpis od {minW} l.</Text>}
                  {!talent && !z.klubId && <Chip on={false} t="🤝 Negocjuj kontrakt" onPress={() => { const b = zlozOferte(s, z.id, { kwota: 0, pensja: r.pensja, lata: 2 }); info(b ?? "Rozmowy rozpoczęte — Transfery → Negocjacje."); odswiez(); }} kolor={K.zielony} />}
                  {!talent && !z.klubId && mozeTesty(s) && <Chip on={false} t="🧪 Zaproś na testy" onPress={() => { s.testRynek = [...new Set([...(s.testRynek ?? []), z.id])]; const b = wezNaTesty(s, z.id); if (b) { s.testRynek = (s.testRynek ?? []).filter((x) => x !== z.id); info(b); } odswiez(); }} kolor={K.niebieski} />}
                  {klub && <Chip on={false} t="💼 Oferta (profil)" onPress={() => profil(z.id)} kolor={K.zielony} />}
                  <Chip on={false} t="🗑" onPress={() => { usunRaport(s, z.id); odswiez(); }} kolor={K.czerwony} />
                </View>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}
