// Panel sieci skautów: misje z filtrem (cel, region, dokładna pozycja BR→DN, wiek, OVR, potencjał, szczebel, kontrakt,
// noga, limit ceny), aktywne misje, analiza najbliższego rywala i raporty z przedziałem oceny + akcje (oferta, testy, obserwacja).
import { TekstZIkona } from "./Ikona";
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
import { ETYKIETA_POZ, KAT_POZ, SKROT_POZ } from "../data/pozycje";
import { SiecSkautow } from "./SiecSkautow";
import { OcenaRaportu } from "./Gwiazdki";
import { ocenaGwiazdek, planObserwacji, zlecObserwacje } from "../engine/skautingZlecenia";
import { statusPrawny, zaprosNaTestyZKlubu } from "../engine/poprawkiGracza/testy";
import { siecSkautow, wolniSkauciSieci, poziomSkautaSieci } from "../engine/poprawkiGracza/siecSkautow";
import { narodowoscKraju } from "../data/narodowosci";
import type { FiltrSkauta, StanGry } from "../engine/types";
import { LZ, statySezonu, wskazniki } from "../engine/statystykiLigowe"; // P49
import { liczbaPL } from "./statystykiLigowe/wspolne";
import { K, st } from "./styl";
import { M, akcentA } from "./motyw";
import { inicjalINazwisko, dopKlubu } from "../engine/odmiana";
import { odm } from "../engine/losuj";
import { komunikat } from "./okna";
import { PasekPorownania } from "./PorownanieZawodnikow"; // P115: porównanie zawodników
import { zapisaneFiltry, zapiszFiltr, usunFiltr } from "../engine/wyszukiwarka"; // P116: zapisane filtry
import { TextInput } from "react-native";
import { listaPorownania, przelaczPorownanie } from "../engine/porownanieZawodnikow";

const info = (t: string) => komunikat(t); // okno w stylu gry (ui/okna)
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
  const [sort, setSort] = useState<"gw" | "ocena" | "pot" | "ovr" | "wiek">("gw");
  const [rozwin, setRozwin] = useState<string | null>(null);
  const [filtrPoz, setFiltrPoz] = useState<string>("wszystkie");
  const [ktoJedzie, setKtoJedzie] = useState<string | undefined>(undefined);
  const siec = siecSkautow(s);
  const wolniSieci = wolniSkauciSieci(s);
  const wybrane = f.pozycje?.length ? f.pozycje : f.pozycja !== "dowolna" ? [f.pozycja] : [];
  const ustawPoz = (lista: typeof POZYCJE_SKAUT) => ust({ pozycje: lista.length > 1 ? lista : undefined, pozycja: lista.length === 1 ? lista[0] : "dowolna" });
  const przelaczPoz = (p: (typeof POZYCJE_SKAUT)[number]) => ustawPoz(wybrane.includes(p) ? wybrane.filter((x) => x !== p) : [...wybrane, p]);
  const GRUPY: [string, (typeof POZYCJE_SKAUT)[number][]][] = [["Obrona", POZYCJE_SKAUT.filter((p) => KAT_POZ[p] === "OBR")], ["Pomoc", POZYCJE_SKAUT.filter((p) => KAT_POZ[p] === "POM")], ["Atak", POZYCJE_SKAUT.filter((p) => KAT_POZ[p] === "NAP")]];
  const opisPoz = (ff: FiltrSkauta) => ff.pozycje?.length ? ff.pozycje.map((p) => SKROT_POZ[p]).join("/") : ff.pozycja === "dowolna" ? "każda poz." : SKROT_POZ[ff.pozycja];
  const ust = (x: Partial<FiltrSkauta>) => setF({ ...f, ...x });
  const lvl = poziomSztabu(s, "skaut");
  const skaut = s.kluby[s.mojKlub]?.sztab?.skaut;
  const misje = aktywneMisje(s);
  const limit = limitMisji(s);
  const regiony: readonly RegionSkaut[] = f.cel === "kluby" ? REGIONY_SKAUT.filter((r) => r === "Moje województwo" || r === "Polska") : REGIONY_SKAUT;
  const reg = regiony.includes(region) ? region : regiony[0];
  const raporty = Object.values(s.raportySkauta ?? {}).filter((r) => s.zawodnicy[r.zId]);
  const posort = raporty.filter((r) => filtrPoz === "wszystkie" || s.zawodnicy[r.zId].pozS === filtrPoz || (s.zawodnicy[r.zId].pozycjeDodatkowe ?? []).includes(filtrPoz as (typeof POZYCJE_SKAUT)[number])).sort((a, b) => {
    if (sort === "gw") { const ga = ocenaGwiazdek(s, a), gb = ocenaGwiazdek(s, b); return gb.teraz + gb.potencjal * 0.6 - (ga.teraz + ga.potencjal * 0.6); }
    if (sort === "ocena") return a.ocena.localeCompare(b.ocena) || b.potMax - a.potMax;
    if (sort === "pot") return b.potMax + b.potMin - a.potMax - a.potMin;
    if (sort === "ovr") return b.ovrMax + b.ovrMin - a.ovrMax - a.ovrMin;
    return s.zawodnicy[a.zId].wiek - s.zawodnicy[b.zId].wiek;
  });

  return (
    <View>
      <PasekPorownania s={s} />
      <Text style={[st.naglowek, { marginTop: 14 }]}>🔎 Sieć skautów</Text>
      <SiecSkautow s={s} odswiez={odswiez} />
      {!lvl && !siec.length ? (
        <Text style={[st.maly, { marginBottom: 6 }]}>Zatrudnij skauta (wyżej), aby wysyłać misje: talenty, zawodników z klubów i wolnych — na konkretną pozycję.</Text>
      ) : (
        <View style={[st.karta, { marginBottom: 8 }]}>
          <Text style={st.maly}>{lvl ? <>Główny skaut: <Text style={{ color: K.tekst, fontWeight: "700" }}>{skaut?.imie} {skaut?.nazwisko}</Text>{skaut?.specjalizacja ? ` · specjalizacja: ${skaut.specjalizacja}` : ""}</> : "Bez głównego skauta — misje prowadzą skauci sieci"} · misje w terenie {misje.length}/{limit}</Text>

          <Rzad tytul="Cel misji">
            <Chip on={f.cel === "talenty"} t="🌱 Talenty (bez klubu)" onPress={() => ust({ cel: "talenty", wiekOd: 15, wiekDo: 19 })} />
            <Chip on={f.cel === "kluby"} t="🏟 Zawodnicy z klubów" onPress={() => ust({ cel: "kluby", wiekOd: 18, wiekDo: 30 })} />
            <Chip on={f.cel === "wolni"} t="🆓 Wolni (od zaraz)" onPress={() => ust({ cel: "wolni", wiekOd: 18, wiekDo: 33 })} />
          </Rzad>
          <Rzad tytul="Region">
            {regiony.map((r) => <Chip key={r} on={reg === r} t={r} onPress={() => setRegion(r)} />)}
          </Rzad>
          <Rzad tytul="Pozycje szczegółowe (można zaznaczyć kilka)">
            <Chip on={!wybrane.length} t="Dowolna" onPress={() => ustawPoz([])} kolor={M.akcent} />
            <Chip on={wybrane.length === 1 && wybrane[0] === "BR"} t="BR · Bramkarz" onPress={() => przelaczPoz("BR")} kolor={M.akcent} />
            {GRUPY.map(([g, lista]) => <Chip key={g} on={lista.every((p) => wybrane.includes(p))} t={g === "Atak" ? "Cały atak" : `Cała ${g.toLowerCase()}`} onPress={() => ustawPoz(lista.every((p) => wybrane.includes(p)) ? wybrane.filter((p) => !lista.includes(p)) : [...new Set([...wybrane, ...lista])])} />)}
          </Rzad>
          {GRUPY.map(([g, lista]) => (
            <View key={g} style={[st.wiersz, { flexWrap: "wrap", gap: 5, marginTop: 3 }]}>
              <Text style={[st.maly, { fontSize: 11, width: 52 }]}>{g}</Text>
              {lista.map((p) => <Chip key={p} on={wybrane.includes(p)} t={`${SKROT_POZ[p]} · ${ETYKIETA_POZ[p]}`} onPress={() => przelaczPoz(p)} kolor={M.akcent} />)}
            </View>))}
          {wybrane.length > 0 && <Text style={[st.maly, { fontSize: 11 }]}>Szukane pozycje: {wybrane.map((p) => SKROT_POZ[p]).join(", ")} (liczą się też pozycje dodatkowe zawodnika).</Text>}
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
              <Rzad tytul="Status zawodnika">
                {([["dowolny", "Dowolny"], ["wypozyczenie", "Do wypożyczenia"], ["doKwoty", "Do kupienia (w limicie wartości)"], ["klauzula", "Z klauzulą odstępnego"]] as const).map(([k, tt]) => <Chip key={k} on={(f.status ?? "dowolny") === k} t={tt} onPress={() => ust({ status: k })} />)}
              </Rzad>
            </>
          )}
          <Rzad tytul="Dopasowanie do naszej taktyki (formacja i role)">
            {[0, 60, 75, 90].map((d) => <Chip key={d} on={(f.minDopasowanie ?? 0) === d} t={d ? `≥ ${d}%` : "bez progu"} onPress={() => ust({ minDopasowanie: d || undefined })} />)}
          </Rzad>
          <Rzad tytul="Lepsza noga">
            {(["dowolna", "lewa", "prawa"] as const).map((n) => <Chip key={n} on={f.noga === n} t={n} onPress={() => ust({ noga: n })} />)}
          </Rzad>
          {siec.length > 0 && (
            <Rzad tytul="Kto jedzie">
              <Chip on={!ktoJedzie} t={lvl ? "Główny skaut / automatycznie" : "Automatycznie (najlepszy wolny)"} onPress={() => setKtoJedzie(undefined)} kolor={M.akcent} />
              {wolniSieci.map((x) => <Chip key={x.id} on={ktoJedzie === x.id} t={`${inicjalINazwisko(x)} · ${x.region === reg ? "zna region · " : ""}poz. ${poziomSkautaSieci(x, reg, f)}/5`} onPress={() => setKtoJedzie(x.id)} kolor={M.akcent} />)}
            </Rzad>
          )}
          {/* P116: zapisane filtry skautingu (w zapisie gry) */}
          <ZapisaneFiltry s={s} f={f} ustaw={(x) => setF({ ...FILTR_DOMYSLNY, ...x })} odswiez={odswiez} />
          <Pressable disabled={misje.length >= limit} onPress={() => { const b = wyslijMisje(s, reg, f, ktoJedzie && wolniSieci.some((x) => x.id === ktoJedzie) ? ktoJedzie : undefined); if (b) info(b); else setKtoJedzie(undefined); odswiez(); }}
            style={[st.przyciskMaly, { marginTop: 10, alignItems: "center", borderColor: K.zielony, opacity: misje.length >= limit ? 0.5 : 1 }]}>
            <TekstZIkona tekst={`📤 Wyślij skauta · ${zl(kosztMisjiFiltr(s, reg, f))} · ok. ${odm(planMisji(s, reg, f).dni, "dzień", "dni", "dni")}`} styl={[st.przyciskMalyTekst, { color: K.zielony }]} kolorIkony={K.zielony} />
          </Pressable>
          <Text style={[st.maly, { fontSize: 10, marginTop: 4 }]}>Przepisy: pierwszy kontrakt od 15 lat, cudzoziemcy z UE od 16, spoza UE od 18; niepełnoletni maks. na 3 lata. Wolni zawodnicy mogą być rejestrowani także poza oknem.</Text>

          {misje.length > 0 && (
            <View style={{ marginTop: 8 }}>
              <Text style={[st.maly, { fontWeight: "700" }]}>Misje w terenie:</Text>
              {misje.map((m) => (
                <View key={m.id} style={[st.wiersz, { justifyContent: "space-between", paddingVertical: 3 }]}>
                  <Text style={[st.maly, { flex: 1 }]}>🧭 {(() => { const x = siec.find((y) => y.id === m.skautId); return x ? `${inicjalINazwisko(x)} · ` : ""; })()}{m.region} · {m.filtr.cel} · {opisPoz(m.filtr)} · {m.filtr.wiekOd}–{m.filtr.wiekDo} l. — raport za ok. {dniDoPowrotu(s, m)} dni{m.mecze ? ` (obejrzy ~${m.mecze} ${m.mecze === 1 ? "mecz" : "mecze"})` : ""}</Text>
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

      {/* Krótka lista i zlecone obserwacje (#1158): gwiazdki z ostatniego raportu, termin raportu */}
      {((s.obserwowani ?? []).length > 0 || (s.personel?.obserwacje ?? []).length > 0) && (
        <View style={[st.karta, { marginTop: 10 }]}>
          <TekstZIkona tekst={`⭐ Krótka lista (${(s.obserwowani ?? []).filter((id) => s.zawodnicy[id]).length})`} styl={[st.tekst, { fontWeight: "800" }]} />
          {(s.personel?.obserwacje ?? []).map((o) => { const z = s.zawodnicy[o.zId]; return z ? <Text key={o.id} style={[st.maly, { marginTop: 3 }]}>Obserwacja: {z.imie} {z.nazwisko} — {o.skaut}, raport za {odm(Math.max(0, o.dzienDo - (s.licznikDni ?? 0)), "dzień", "dni", "dni")}{o.priorytet === "pilny" ? " (pilnie)" : ""}</Text> : null; })}
          {(s.obserwowani ?? []).map((id) => s.zawodnicy[id]).filter((z) => z && z.klubId !== s.mojKlub).slice(0, 25).map((z) => {
            const r = s.raportySkauta?.[z.id];
            return (
              <Pressable key={z.id} onPress={() => profil(z.id)} style={{ paddingVertical: 5, borderTopWidth: 1, borderTopColor: K.linia }}>
                <Text style={[st.tekst, { fontSize: 13 }]} numberOfLines={1}>{z.imie} {z.nazwisko} <Text style={st.maly}>· {z.wiek} l. · {z.pozS ? SKROT_POZ[z.pozS] : z.poz} · {z.klubId ? s.kluby[z.klubId]?.nazwa : "bez klubu"}</Text></Text>
                {r ? <OcenaRaportu o={ocenaGwiazdek(s, r, z)} kompakt /> : <Text style={st.maly}>Brak raportu — zleć obserwację.</Text>}
              </Pressable>
            );
          })}
        </View>
      )}
      {/* Raporty */}
      {raporty.length > 0 && (
        <View style={[st.karta, { marginBottom: 8 }]}>
          <Text style={[st.tekst, { fontWeight: "800" }]}>🗂 Raporty skautów ({raporty.length})</Text>
          <View style={[st.wiersz, { flexWrap: "wrap", gap: 5, marginTop: 4 }]}>
            {([["gw", "Gwiazdki"], ["ocena", "Rekomendacja"], ["pot", "Potencjał"], ["ovr", "OVR"], ["wiek", "Wiek"]] as const).map(([k, t]) => <Chip key={k} on={sort === k} t={t} onPress={() => setSort(k)} kolor={M.akcent} />)}
          </View>
          <View style={[st.wiersz, { flexWrap: "wrap", gap: 4, marginTop: 4 }]}>
            {["wszystkie", ...POZYCJE_SKAUT].map((p) => <Chip key={p} on={filtrPoz === p} t={p === "wszystkie" ? p : SKROT_POZ[p as (typeof POZYCJE_SKAUT)[number]]} onPress={() => setFiltrPoz(p)} />)}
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
                    <Text style={st.maly}>{z.wiek} l. · {z.pozS ? SKROT_POZ[z.pozS] : z.poz}{z.pozycjeDodatkowe?.length ? ` (${z.pozycjeDodatkowe.map((p) => SKROT_POZ[p]).join(", ")})` : ""} · {klub ? klub.nazwa : z.klubId === s.mojKlub ? "Twój klub" : "bez klubu"} · noga {z.noga ?? "?"}</Text>
                    <Text style={st.maly}>OVR <Text style={{ color: K.tekst }}>{r.ovrMin === r.ovrMax ? r.ovrMin : `${r.ovrMin}–${r.ovrMax}`}</Text> · pot. <Text style={{ color: M.akcent }}>{r.potMin}–{r.potMax}</Text> · obserwacje: {r.obs}{r.cena ? ` · wart. ~${zl(r.cena)}` : ""} · pensja ~{zl(r.pensja)}/kol.</Text>
                    <OcenaRaportu o={ocenaGwiazdek(s, r, z)} />
                    {(() => { const l = statySezonu(s, z).razem, w = wskazniki(l); return w.goleNa90 != null // P49: wskaźniki na 90 minut (wspólne z profilem i porównaniem)
                      ? <Text style={st.maly}>Sezon: {l[LZ.min]} min · na 90': gole {liczbaPL(w.goleNa90, 2)} · asysty {liczbaPL(w.asystyNa90 ?? 0, 2)} · kartki {liczbaPL(w.kartkiNa90 ?? 0, 2)}{z.poz === "BR" && w.czysteKontaNa90 != null ? ` · cz. konta ${liczbaPL(w.czysteKontaNa90, 2)}` : ""}{w.xgNa90 != null ? ` · xG ${liczbaPL(w.xgNa90, 2)} · kl. podania ${liczbaPL(w.kluczoweNa90 ?? 0, 2)} · strzały ${liczbaPL(w.strzalyNa90 ?? 0, 2)}` : ""}</Text> : null; })()}
                    {r.zl?.zrodlo === "agent" && <Text style={[st.maly, { color: K.czerwony, fontSize: 10.5 }]}>Raport od agenta zawodnika — bez potwierdzenia naszego skauta</Text>}
                    {r.zl?.dopasowanie && <Text style={st.maly}>Pasuje: {r.zl.dopasowanie.slot.toLowerCase()} · {r.zl.dopasowanie.rola} · {r.zl.dopasowanie.proc}%</Text>}
                    {r.mocne.length > 0 && <Text style={[st.maly, { color: K.zielony }]}>＋ {r.mocne.join(", ")}</Text>}
                    {r.slabe.length > 0 && <Text style={[st.maly, { color: K.czerwony }]}>－ {r.slabe.join(", ")}</Text>}
                    {r.uwagi.map((u, i) => <Text key={i} style={[st.maly, { fontSize: 10 }]}>⚖️ {u}</Text>)}
                  </Pressable>
                  {r.obs >= 2 || r.ovrMax - r.ovrMin <= 8 ? (() => { // mała pajęczyna: profil umiejętności (dokładny dopiero po kilku obserwacjach) na tle Twojej kadry na tej pozycji
                    const osie = osieRadaru(z); const moi = s.kluby[s.mojKlub].zawodnicy.map((id) => s.zawodnicy[id]).filter((x) => x && x.poz === z.poz);
                    return <Pressable onPress={() => profil(z.id)} accessibilityLabel="Profil umiejętności"><RadarUmiejetnosci maly rozmiar={66} osie={osie.map((o) => o.etykieta)} wartosci={wartosciRadaru(z, osie)} porownanie={sredniaRadaru(moi, osie)} klucz={`sk${z.id}`} /></Pressable>;
                  })() : null}
                </View>
                {rozwin === z.id && r.zl && (
                  <View style={{ marginTop: 6, padding: 8, borderRadius: 8, backgroundColor: akcentA(0.06), gap: 3 }}>
                    {r.zl.skaut && <Text style={st.maly}>Obserwował(a): {r.zl.skaut}{r.zl.mecze ? ` · ${odm(r.zl.mecze, "mecz", "mecze", "meczów")}` : ""}{r.zl.dni ? ` · ${odm(r.zl.dni, "dzień", "dni", "dni")}` : ""}</Text>}
                    {r.zl.charakter.length > 0 && <Text style={st.maly}>Charakter: {r.zl.charakter.join("; ")}</Text>}
                    <Text style={st.maly}>Koszty: {r.zl.koszty.kwota ? `kwota ~${zl(r.zl.koszty.kwota)}` : "bez kwoty odstępnego"}{r.zl.koszty.klauzula ? ` · klauzula ${zl(r.zl.koszty.klauzula)}` : ""}{r.zl.koszty.wypozyczenie ? ` · wypożyczenie ~${zl(r.zl.koszty.wypozyczenie)}` : ""} · pensja ~{zl(r.zl.koszty.pensja)}/kol.{r.zl.koszty.agent ? ` · prowizja agenta ~${zl(r.zl.koszty.agent)}` : ""}{r.zl.koszty.ekwiwalent ? ` · ekwiwalent za wyszkolenie ~${zl(r.zl.koszty.ekwiwalent)}` : ""}</Text>
                    {r.zl.ryzyka.map((x, i) => <Text key={`r${i}`} style={[st.maly, { color: K.czerwony }]}>Ryzyko: {x}</Text>)}
                    {r.zl.smaczki.map((x, i) => <Text key={`s${i}`} style={[st.maly, { fontStyle: "italic" }]}>{x}</Text>)}
                  </View>
                )}
                <View style={[st.wiersz, { flexWrap: "wrap", gap: 5, marginTop: 4 }]}>
                  {r.zl && <Chip on={rozwin === z.id} t={rozwin === z.id ? "Zwiń raport" : "Pełny raport"} onPress={() => setRozwin(rozwin === z.id ? null : z.id)} kolor={M.akcent} />}
                  {z.klubId !== s.mojKlub && <Chip on={!!(s.personel?.obserwacje ?? []).find((o) => o.zId === z.id)} t={(s.personel?.obserwacje ?? []).find((o) => o.zId === z.id) ? "Obserwacja w toku" : "Zleć obserwację"} onPress={() => { const p = planObserwacji(s, z.id); const b = zlecObserwacje(s, z.id); info(b ?? `Pojedzie: ${p?.skaut.nazwa}. Raport za ok. ${p?.dni} dni (${p?.mecze} ${p?.mecze === 1 ? "mecz" : "mecze"}), koszt ${zl(p?.koszt ?? 0)}.`); odswiez(); }} kolor={K.niebieski} />}
                  <Chip on={false} t="🔍 Obserwuj ponownie" onPress={() => { const b = obserwujPonownie(s, z.id); if (b) info(b); odswiez(); }} />
                  <Chip on={obserw} t={obserw ? "⭐ Na liście" : "☆ Na listę obserwowanych"} onPress={() => { przelaczObserwowanego(s, z.id); odswiez(); }} kolor={M.akcent} />
                  <Chip on={listaPorownania().includes(z.id)} t={listaPorownania().includes(z.id) ? "⚖ W porównaniu" : "⚖ Porównaj"} onPress={() => { const e = przelaczPorownanie(z.id); if (e) komunikat(e); odswiez(); }} />
                  {talent && z.wiek >= minW && <Chip on={false} t="✍️ Ściągnij do akademii" onPress={() => { const b = sciagnijTalent(s, z.id); if (b) info(b); else usunRaport(s, z.id); odswiez(); }} kolor={K.zielony} />}
                  {talent && z.wiek < minW && <Text style={st.maly}>podpis od {minW} l.</Text>}
                  {!talent && !z.klubId && <Chip on={false} t="🤝 Negocjuj kontrakt" onPress={() => { const b = zlozOferte(s, z.id, { kwota: 0, pensja: r.pensja, lata: 2 }); info(b ?? "Rozmowy rozpoczęte — Transfery → Negocjacje."); odswiez(); }} kolor={K.zielony} />}
                  {!talent && !z.klubId && mozeTesty(s) && <Chip on={false} t="🧪 Zaproś na testy" onPress={() => { s.testRynek = [...new Set([...(s.testRynek ?? []), z.id])]; const b = wezNaTesty(s, z.id); if (b) { s.testRynek = (s.testRynek ?? []).filter((x) => x !== z.id); info(b); } odswiez(); }} kolor={K.niebieski} />}
                  {klub && <Chip on={false} t="💼 Oferta (profil)" onPress={() => profil(z.id)} kolor={K.zielony} />}
                  {klub && z.klubId !== s.mojKlub && mozeTesty(s) && !(s.kluby[s.mojKlub].testowani ?? []).includes(z.id) && <Chip on={false} t="🧪 Poproś klub o testy" onPress={() => { const b = zaprosNaTestyZKlubu(s, z.id); info(b ?? `Prośba wysłana do ${dopKlubu(klub.nazwa)} — odpowiedź w ciągu kilku dni.`); odswiez(); }} kolor={K.niebieski} />}
                  {klub && (() => { const sp = statusPrawny(s, z); return <Text style={[st.maly, { fontSize: 10.5, width: "100%" }]}>{sp.etykieta}</Text>; })()}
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

/** P116: zapisane filtry misji skauta — zastosuj, zapisz bieżący, usuń. */
function ZapisaneFiltry({ s, f, ustaw, odswiez }: { s: StanGry; f: FiltrSkauta; ustaw: (f: FiltrSkauta) => void; odswiez: () => void }) {
  const [nazwa, setNazwa] = useState("");
  const l = zapisaneFiltry(s);
  return (
    <View style={{ marginTop: 10 }}>
      <Text style={st.maly}>💾 Zapisane filtry</Text>
      <View style={[st.wiersz, { flexWrap: "wrap", gap: 5, marginTop: 4 }]}>
        {l.map((x) => <Chip key={x.nazwa} on={JSON.stringify(x.filtr) === JSON.stringify(f)} t={x.nazwa} onPress={() => ustaw(x.filtr)} />)}
        {l.map((x) => <Chip key={`u${x.nazwa}`} on={false} t={`✕ ${x.nazwa}`} onPress={() => { usunFiltr(s, x.nazwa); odswiez(); }} kolor={K.czerwony} />)}
      </View>
      <View style={[st.wiersz, { gap: 6, marginTop: 6 }]}>
        <TextInput value={nazwa} onChangeText={setNazwa} placeholder="Nazwa filtra (np. lewy obrońca do 21 lat)" placeholderTextColor={K.szary} style={[st.input, { flex: 1, minWidth: 0 }]} accessibilityLabel="Nazwa zapisywanego filtra" maxLength={40} />
        <Chip on={false} t="Zapisz filtr" onPress={() => { const e = zapiszFiltr(s, nazwa, f); if (e) komunikat(e); else { setNazwa(""); odswiez(); } }} kolor={K.zielony} />
      </View>
    </View>
  );
}
