// „Obejrzyj” — mecz świata reprezentacji na żywo w 3D (istniejący ekran MeczNaZywo → Mecz3D, bez zmian w nich).
// Adapter: osobny, świeży świat gry (jak „Szybki mecz”), w którym dwa kluby Ekstraklasy zostają zastąpione reprezentacjami:
// nazwa kraju, flaga jako herb, stadion meczu, prawdziwe kadry z danych reprezentacji zagranicznych (trwałe id i DNA zawodników,
// wzrost i waga z danych), siła wg rankingu FIFA świata gry i kategorii wiekowej, prawdziwe komplety strojów (rejestrowane
// w słowniku strojów klubów na czas meczu). Wynik nie wpływa na świat reprezentacji ani na karierę.
import { useEffect, useState } from "react";
import { ActivityIndicator, Modal, Pressable, Text, View } from "react-native";
import { nowaGra } from "../../engine/swiat";
import { rozpocznijKariere } from "../../engine/sezon";
import { generujAtrybuty, overall } from "../../engine/atrybuty";
import type { Klub, Pozycja, StanGry, Zawodnik } from "../../engine/types";
import { nazwaKraju, nazwaRz, stanSwiata, type Edycja, type MeczS } from "../../engine/generatorSwiataReprezentacji";
import { flagaSvg, kompletyZ, wczytajReprezentacjeZ, type KatZ, type ReprezentacjaPelnaZ, type ReprezentacjaZ, type StadionZ } from "../../engine/reprezentacjeZagraniczne";
import { STROJE_KLUBOW, type StrojPole } from "../../data/stroje";
import { STROJE_BRAMKARZY } from "../../data/strojeBramkarzy";
import { bramkarzeZ } from "./strojeReprezentacji";
import { MeczNaZywo } from "../MeczNaZywo";
import type { MeczLive } from "../../engine/meczNaZywo";
import { K, st } from "../styl";

/** Obniżenie poziomu umiejętności kadr młodzieżowych względem kadry A. */
const MLODZIEZ: Record<string, number> = { A: 0, U21: 7, U20: 9, U19: 12, U18: 14, U17: 16, U16: 18, U15: 20 };
const WZORY = new Set(["jednolity", "pasy", "rekaw"]);

/** Poziom umiejętności (skala gry: Ekstraklasa 60–80) z punktów rankingu FIFA: ~1880 pkt → 87, 1500 → 70, 1100 → 52, ≤ 850 → 40. */
export const poziomKadry = (pkt: number, kat: string) => Math.max(30, Math.min(90, 52 + ((pkt - 1100) / 800) * 36) - (MLODZIEZ[kat] ?? 0));

function zamienKlub(w: StanGry, id: string, kod: string, r: ReprezentacjaPelnaZ, kat: KatZ, pkt: number, stadion: StadionZ | undefined, flaga: string | null): boolean {
  const kadra = r.kategorie[kat]; const lista = kadra?.zawodnicy ?? [];
  if (lista.length < 11 || !lista.some((z) => z.poz === "BR")) return false;
  const k = w.kluby[id]; const nazwa = nazwaKraju(kod);
  for (const zid of k.zawodnicy) delete w.zawodnicy[zid];
  const L = poziomKadry(pkt, kat); const nowi: string[] = [];
  lista.slice(0, 26).forEach((z, i) => {
    const poz: Pozycja = z.poz || "POM"; const wiek = z.wiek ?? 26;
    // siła: najlepsi (pierwsi w kadrze, kapitan) nieco wyżej — rozrzut ±4 wokół poziomu kraju
    const Lz = L + (z.kapitan ? 2 : 0) + 3 - ((i * 7) % 8);
    const at = generujAtrybuty(poz, Lz, wiek); const um = overall(poz, at);
    const zz = {
      id: `swiat3d:${z.id}`, imie: z.imie, nazwisko: z.nazwisko, poz, atrybuty: at, kraj: nazwa === "Polska" ? undefined : nazwa, wiek, umiej: um, potencjal: um,
      kondycja: 100, forma: 0, pensja: 0, klubId: id, kontuzja: 0, podatnosc: 1, urazy: 0, gole: 0, asysty: 0, czysteKonta: 0, mecze: 0,
      kontraktTyp: "zawodowy", kontraktDo: w.sezon + 2, kartki: 0, zawieszenie: 0, morale: 75, prosiOTransfer: false, noga: "prawa",
      numer: z.nr ?? i + 1, kariera: [], dna: z.dna, wzrost: z.wzrost, waga: z.waga,
    } as unknown as Zawodnik;
    w.zawodnicy[zz.id] = zz; nowi.push(zz.id);
  });
  const kity = kompletyZ(r as unknown as ReprezentacjaZ, kat);
  if (kity.length) STROJE_KLUBOW[nazwa] = kity.slice(0, 3).map((x): StrojPole => ({ nazwa: x.nazwa, baza: x.baza, dodatek: x.dodatek, wzor: (WZORY.has(x.wzor) ? x.wzor : "jednolity") as StrojPole["wzor"], spodenki: x.spodenki, getry: x.getry }));
  const br = bramkarzeZ(nazwa, kity); if (br.length) STROJE_BRAMKARZY[nazwa] = br.map((x) => ({ nazwa: x.nazwa, baza: x.baza, dodatek: x.dodatek, wzor: "jednolity" }));
  w.kluby[id] = { ...k, nazwa, skrot: kod, miasto: stadion?.miasto ?? nazwa, stadion: stadion?.nazwa ?? `Stadion narodowy (${nazwa})`, pojemnosc: stadion?.pojemnosc ?? 30000,
    renoma: Math.min(1, 0.6 + L / 200), zawodnicy: nowi, juniorzy: [], herbWlasny: flaga ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(flaga)}` : undefined, prawdziwy: false } as Klub;
  return true;
}

/** Przygotowanie świata meczu: [świat, id gospodarza, id gościa] albo opis braku. */
async function przygotuj(s: StanGry, e: Edycja, m: MeczS, kat: KatZ, dzis: string, stadion?: StadionZ): Promise<[StanGry, string, string] | string> {
  const [ra, rb, fa, fb] = await Promise.all([wczytajReprezentacjeZ(nazwaRz(m.a), dzis), wczytajReprezentacjeZ(nazwaRz(m.b), dzis), flagaSvg(nazwaRz(m.a), m.a), flagaSvg(nazwaRz(m.b), m.b)]);
  if (!ra || !rb) return "Brak danych kadry jednej z drużyn.";
  const w = nowaGra("Trener"); const ek = w.ligi[0]?.kluby ?? []; if (ek.length < 2) return "Nie udało się przygotować meczu.";
  const P = stanSwiata(s).pkt; void e;
  if (!zamienKlub(w, ek[0], m.a, ra, kat, P[m.a] ?? 1000, stadion, fa)) return `Brak pełnej kadry: ${nazwaKraju(m.a)} (${kat}).`;
  if (!zamienKlub(w, ek[1], m.b, rb, kat, P[m.b] ?? 1000, stadion, fb)) return `Brak pełnej kadry: ${nazwaKraju(m.b)} (${kat}).`;
  rozpocznijKariere(w, ek[0]); w.okres = undefined;
  return [w, ek[0], ek[1]];
}

export function MeczSwiata3D({ s, e, m, kat, dzis, stadion, onZamknij }: { s: StanGry; e: Edycja; m: MeczS; kat: KatZ; dzis: string; stadion?: StadionZ; onZamknij: () => void }) {
  const [gra, setGra] = useState<[StanGry, string, string] | string | null>(null);
  const [wynik, setWynik] = useState<MeczLive | null>(null);
  useEffect(() => { let ok = true; przygotuj(s, e, m, kat, dzis, stadion).then((x) => ok && setGra(x), () => ok && setGra("Nie udało się przygotować meczu.")); return () => { ok = false; }; }, []);
  // mecz grupowy — bez pucharu (remis możliwy); pucharowy — dogrywka i karne; dwumecz — remis w 1. meczu, bilans w rewanżu
  const pierwszy = m.dw ? e.mecze.find((x) => x.dw === m.dw && x !== m) : undefined;
  const bilans = m.dw && m.ko && pierwszy?.ga != null ? { d: pierwszy.a === m.a ? pierwszy.ga : pierwszy.gb!, g: pierwszy.a === m.a ? pierwszy.gb! : pierwszy.ga } : undefined;
  const puchar = m.dw ? { nazwa: `${e.nazwa} — ${m.f}`, dogrywka: true, neutralny: !!m.n, ...(bilans ? { bilans } : { remis: true }) }
    : m.ko ? { nazwa: `${e.nazwa} — ${m.f}`, dogrywka: true, neutralny: !!m.n } : undefined;
  if (gra && typeof gra !== "string" && !wynik)
    return <MeczNaZywo s={gra[0]} para={[gra[1], gra[2]]} puchar={puchar} onAnuluj={onZamknij} onKoniec={setWynik} />;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onZamknij}>
      <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.7)", justifyContent: "center", padding: 24 }}>
        <View style={[st.karta, { marginHorizontal: 0 }]}>
          {!gra ? <><ActivityIndicator /><Text style={[st.maly, { textAlign: "center", marginTop: 6 }]}>Przygotowanie transmisji: kadry, stroje, stadion…</Text></>
            : typeof gra === "string" ? <Text style={[st.tekst, { textAlign: "center" }]}>{gra}</Text>
            : wynik ? <>
              <Text style={[st.tytul, { textAlign: "center" }]}>Koniec transmisji</Text>
              <Text style={[st.tytul, { fontSize: 24, textAlign: "center", marginVertical: 8 }]}>{nazwaKraju(m.a)} {wynik.gd}:{wynik.gg} {nazwaKraju(m.b)}</Text>
              <Text style={[st.maly, { textAlign: "center", color: K.szary }]}>Mecz obejrzany poza światem gry — nie zmienia wyniku w rozgrywkach.</Text>
            </> : null}
          <Pressable style={st.przyciskDrugi} onPress={onZamknij}><Text style={st.przyciskDrugiTekst}>Zamknij</Text></Pressable>
        </View>
      </View>
    </Modal>
  );
}
