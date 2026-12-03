// Karta meczu świata reprezentacji (rozwijana w terminarzu / tabelach ekranu „Świat reprezentacji”): korzysta z istniejących
// generatorów gry, bez własnych kopii — naszywki rozgrywek (generatorNaszywek), stroje kontrastujące z prawdziwych kompletów
// (reprezentacjeZagraniczne + strojeReprezentacji), obsada sędziowska z listy UEFA (generatorSedziow; tylko rozgrywki UEFA),
// stadion gospodarza w 3D (Stadion3DWidok, dane stadionów kolegi), pogoda (generatorPogody — tylko mecze w Polsce, bo model
// klimatu dotyczy Polski) i światło dzienne (wschód/zachód słońca z położenia stadionu, wzór astronomiczny NOAA).
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import type { StanGry } from "../../engine/types";
import { nazwaKraju, nazwaRz, type Edycja, type MeczS } from "../../engine/generatorSwiataReprezentacji";
import { wczytajReprezentacjeZ, type KatZ, type ReprezentacjaPelnaZ, type ReprezentacjaZ } from "../../engine/reprezentacjeZagraniczne";
import { naszywkaMeczu } from "../../engine/generatorNaszywek";
import { obsadaUefa, opisObsadyUefa, sedziowieUefaWczytani, wczytajSedziowUefa } from "../../engine/generatorSedziow";
import { lokalizacja, nrDaty, warunkiMeczu, ziarnoPogody } from "../../engine/generatorPogody";
import type { Klub } from "../../engine/types";
import { naszywkiProjektu } from "../naszywkiObraz";
import { Stadion3DWidok } from "../leniwe/trojwymiar";
import { StrojSvg } from "../StrojSvg";
import { K, st } from "../styl";
import { strojeMeczuZ } from "./strojeReprezentacji";

const KAT: Record<string, KatZ | undefined> = { A: "A", U23: "U21", U21: "U21", U20: "U20", U19: "U19", U17: "U17" };
/** Rodzaj meczu dla naszywek (generatorNaszywek: „reprezentacja”). */
function repr(e: Edycja): "eliminacjeME" | "ligaNarodow" | "eliminacjeMS" | "turniej" | "towarzyski" {
  if (/^eleuro/.test(e.id)) return "eliminacjeME";
  if (/^elms|^ic\d/.test(e.id)) return "eliminacjeMS";
  if (/^ln\d/.test(e.id)) return "ligaNarodow";
  if (e.def === "tow" || e.def === "seria") return "towarzyski";
  return "turniej";
}
/** Wschód i zachód słońca (UTC) — uproszczony algorytm NOAA; null w dzień/noc polarną. */
function slonce(dIso: string, lat: number, lon: number): [string, string] | null {
  const d = new Date(`${dIso}T12:00:00Z`); const n = Math.floor((d.getTime() - Date.UTC(d.getUTCFullYear(), 0, 0)) / 864e5);
  const g = (2 * Math.PI / 365) * (n - 1);
  const eqt = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const dek = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const la = (lat * Math.PI) / 180;
  const cosH = Math.cos((90.833 * Math.PI) / 180) / (Math.cos(la) * Math.cos(dek)) - Math.tan(la) * Math.tan(dek);
  if (cosH < -1 || cosH > 1) return null;
  const h = (Math.acos(cosH) * 180) / Math.PI;
  const fmt = (min: number) => { const m = ((Math.round(min) % 1440) + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; };
  return [fmt(720 - 4 * (lon + h) - eqt), fmt(720 - 4 * (lon - h) - eqt)];
}
/** Mecz wieczorny przy sztucznym świetle: zachód słońca (czas słoneczny miejsca ≈ UTC + dł./15) przed typową godziną 20:45. */
const wieczor = (sw: [string, string] | null, lon?: number) => { if (!sw || lon == null) return false; const [h, mi] = sw[1].split(":").map(Number); const lok = (h * 60 + mi + (lon / 15) * 60 + 1440) % 1440; return lok < 20 * 60 + 45; };
function klubStadionu(r: ReprezentacjaPelnaZ, kat: KatZ, s: { nazwa: string; miasto?: string; pojemnosc?: number }): Klub {
  return { id: `swiat-stadion:${r.kod}:${kat}`, nazwa: r.kraj, skrot: r.kod, miasto: s.miasto ?? r.kraj, poziom: 1, renoma: 0.8, kasa: 0, zawodnicy: [], prawdziwy: true,
    stadion: s.nazwa, pojemnosc: s.pojemnosc ?? 10000, adres: "", murawa: "naturalna", obiekty: { gastronomia: 2, parking: 2, sklep: 1 } } as unknown as Klub;
}

export function MeczSwiata({ s, e, m, dzis }: { s: StanGry; e: Edycja; m: MeczS; dzis: string }) {
  const kat = KAT[e.kat];
  const [dane, setDane] = useState<{ a: ReprezentacjaPelnaZ | null; b: ReprezentacjaPelnaZ | null } | undefined>(undefined);
  const [sedziowie, setSedziowie] = useState(sedziowieUefaWczytani());
  const uefa = /UEFA/.test(e.konf) && !/CONMEBOL/.test(e.konf);
  useEffect(() => { let ok = true; Promise.all([wczytajReprezentacjeZ(nazwaRz(m.a), dzis), wczytajReprezentacjeZ(nazwaRz(m.b), dzis)]).then(([a, b]) => ok && setDane({ a, b }), () => ok && setDane({ a: null, b: null })); return () => { ok = false; }; }, [m.a, m.b]);
  useEffect(() => { if (uefa && !sedziowie) wczytajSedziowUefa().then(() => setSedziowie(true), () => undefined); }, [uefa]);
  const naszywki = useMemo(() => { try { return naszywkiProjektu(naszywkaMeczu(s, { rodzaj: "reprezentacja", repr: repr(e), nazwa: m.f }, s.mojKlub)); } catch { return undefined; } }, [e.id, m.f]);
  const stroje = useMemo(() => (dane && kat ? strojeMeczuZ({ r: dane.a as unknown as ReprezentacjaZ | null, kraj: nazwaRz(m.a) }, { r: dane.b as unknown as ReprezentacjaZ | null, kraj: nazwaRz(m.b) }, kat) : null), [dane, kat]);
  const obsada = uefa && sedziowie && e.kat === "A" ? obsadaUefa({ rozgrywki: "LM", etap: m.f === "finał" ? "FINAŁ" : m.ko || m.dw ? "1/8 finału" : "Faza ligowa", krajDom: nazwaRz(m.a), krajGosc: nazwaRz(m.b), klucz: `swiat:${e.id}:${m.d}:${m.a}:${m.b}` }) : undefined;
  const stadion = !m.n && kat ? dane?.a?.kategorie[kat]?.stadiony?.[0] : undefined;
  const wPolsce = !m.n && m.a === "POL";
  const pogoda = useMemoPogoda(s, wPolsce && dane ? stadion?.miasto ?? "Warszawa" : null, m.d);
  if (dane === undefined) return <ActivityIndicator style={{ margin: 8 }} />;
  const sw = stadion?.lat != null && stadion.lon != null ? slonce(m.d, stadion.lat, stadion.lon) : null;
  return (
    <View style={{ marginTop: 6, padding: 8, borderRadius: 8, backgroundColor: K.karta2 }}>
      <Text style={[st.maly, { fontWeight: "800" }]}>{e.nazwa}</Text>
      <Text style={st.maly}>
        {m.n ? `Teren neutralny${e.gosp?.length ? ` — gospodarz turnieju: ${e.gosp.map(nazwaKraju).join(", ")}` : ""} (stadion turnieju nieprzypisany w grze)` : stadion ? `${stadion.nazwa}${stadion.miasto ? `, ${stadion.miasto}` : ""}${stadion.pojemnosc ? ` (${stadion.pojemnosc.toLocaleString("pl-PL")} miejsc)` : ""}` : `Mecz u siebie: ${nazwaKraju(m.a)} (brak stadionu w źródłach)`}
      </Text>
      {sw ? <Text style={st.maly}>Światło dzienne w dniu meczu: wschód {sw[0]}, zachód {sw[1]} (czas UTC, z położenia stadionu)</Text> : null}
      {pogoda ? <Text style={st.maly}>Pogoda (generator pogody, klimat Polski): {pogoda}</Text> : null}
      {stroje ? (
        <View style={[st.wiersz, { justifyContent: "center", gap: 12, marginTop: 6 }]}>
          {([[m.a, stroje.dom], [m.b, stroje.gosc]] as const).map(([k, kit]) => (
            <View key={k} style={{ alignItems: "center" }}>
              <StrojSvg kit={kit} szer={56} naszywki={naszywki} />
              <Text style={st.maly}>{nazwaKraju(k)}: {kit.nazwa}</Text>
            </View>
          ))}
        </View>
      ) : <Text style={[st.maly, { color: K.szary }]}>Stroje: brak kompletów jednej z drużyn w danych kadr.</Text>}
      {stroje?.uwagi?.map((u, i) => <Text key={i} style={[st.maly, { color: K.szary }]}>{u}</Text>)}
      {obsada ? <Text style={[st.maly, { marginTop: 4 }]}>Sędziowie (lista UEFA, kraj neutralny — {obsada.kraj}): {opisObsadyUefa(obsada)}</Text>
        : <Text style={[st.maly, { color: K.szary, marginTop: 4 }]}>{uefa ? "Sędziowie: wczytywanie listy UEFA…" : "Sędziowie: obsada z listy FIFA konfederacji — gra ma tylko listę UEFA (brak danych do obsady)."}</Text>}
      {stadion && dane.a && kat ? (
        <View style={{ height: 200, borderRadius: 8, overflow: "hidden", marginTop: 6 }}>
          <Stadion3DWidok s={null} swiat={s} klub={klubStadionu(dane.a, kat, stadion)} wysokosc={200} noc={wieczor(sw, stadion.lon)} />
        </View>
      ) : null}
    </View>
  );
}
/** Pogoda meczu w Polsce z generatora pogody (deterministyczna: miasto, dzień, ziarno świata). */
function useMemoPogoda(s: StanGry, miasto: string | null, d: string): string | null {
  return useMemo(() => {
    if (!miasto) return null;
    try {
      const [y, mm, dd] = d.split("-").map(Number);
      const w = warunkiMeczu({ ziarno: ziarnoPogody(s), lok: lokalizacja(miasto), nr: nrDaty(new Date(y, mm - 1, dd)), godz: "20:45", klubId: "pzpn-narodowy", poziom: 1 });
      return `${miasto}, 20:45: ${w.opis} (${Math.round(w.temp)}°C), murawa: ${w.boisko.nazwa}${w.decyzja.tekst ? ` — ${w.decyzja.tekst}` : ""}`;
    } catch { return null; }
  }, [miasto, d]);
}
