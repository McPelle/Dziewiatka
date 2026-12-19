// Dziennik kariery trenera — oś czasu kluczowych momentów (dane: src/engine/dziennik.ts).
import { ArkuszEkranu } from "./ds/arkusz";
import { pozycjeOsi, type PozycjaOsi } from "./dziennikPozycje"; // P10: oś czasu jako płaska lista (lista wirtualna)
import { ODST } from "./ds/tokeny";
import { useEffect, useMemo, useState } from "react";
import { odm } from "../engine/losuj";
import { Pressable, ScrollView, Text, View } from "react-native";
import { aktualizujKronike, momentyDziennika, type MomentKariery, type TypMomentu } from "../engine/dziennik";
import type { StanGry } from "../engine/types";
import { K, st } from "./styl";
import { M } from "./motyw";
import { IkonaLubEmoji } from "./Ikona";
import { kaskada } from "./ds/ruch";
import { TytulSekcji } from "./ds/ekrany";
import { ChipIkony } from "./ds/ekranyGry";
import { web } from "./styl";

const sezTxt = (r: number) => `${r}/${String((r + 1) % 100).padStart(2, "0")}`;
const kiedy = (m: MomentKariery) => (m.kolejka <= 0 ? "przed sezonem" : m.kolejka >= 98 ? "koniec sezonu" : `${m.kolejka}. kolejka`);

/** Filtry osi czasu — JEDNA lista dla kariery menedżera i zawodnika (2.1.13); filtr bez wpisów się nie pokazuje (oba tryby). */
export const FILTRY_DZIENNIKA: { id: string; nazwa: string; typy?: TypMomentu[]; waga?: number }[] = [
  { id: "wszystko", nazwa: "Wszystko" },
  { id: "milowe", nazwa: "⭐ Kamienie milowe", waga: 3 },
  { id: "mecze", nazwa: "⚽ Mecze i oceny", typy: ["mecz", "debiut", "pierwszaWygrana", "pierwszyMecz", "derby", "pogrom", "jubileusz"] },
  { id: "trofea", nazwa: "🏆 Trofea", typy: ["tytul", "puchar", "awans", "spadek", "europa"] },
  { id: "kariera", nazwa: "💼 Kariera", typy: ["start", "nowyKlub", "odejscie", "zwolnienie", "kontrakt", "licencja"] },
  { id: "transfery", nazwa: "💰 Transfery", typy: ["kupno", "sprzedaz", "legenda", "nowyKlub"] },
  { id: "powolania", nazwa: "🇵🇱 Powołania", typy: ["powolanie"] },
  { id: "kontuzje", nazwa: "🩹 Kontuzje", typy: ["kontuzja"] },
  { id: "rytualy", nazwa: "🕯 Rytuały", typy: ["rytual"] },
  { id: "osiag", nazwa: "🏅 Osiągnięcia", typy: ["osiagniecie"] },
];
const FILTRY = FILTRY_DZIENNIKA;
const pasujeDoFiltra = (f: (typeof FILTRY_DZIENNIKA)[number], m: MomentKariery) => (!f.typy || f.typy.includes(m.typ)) && (!f.waga || (m.waga ?? 1) >= f.waga);

function kolorTypu(t: TypMomentu): string {
  if (t === "tytul" || t === "puchar" || t === "europa") return K.akcent;
  if (t === "awans" || t === "pierwszaWygrana" || t === "derby" || t === "pogrom") return K.zielony;
  if (t === "spadek" || t === "zwolnienie" || t === "kontuzja") return K.czerwony;
  if (t === "powolanie" || t === "mecz") return K.zielony;
  if (t === "rytual") return M.akcent;
  if (t === "kupno" || t === "sprzedaz" || t === "kontrakt" || t === "licencja") return K.niebieski;
  return K.szary;
}

function WierszMomentu({ m, ostatni, i = 0 }: { m: MomentKariery; ostatni: boolean; i?: number }) {
  const kol = kolorTypu(m.typ);
  const mocny = (m.waga ?? 1) >= 3;
  return (
    <View style={[{ flexDirection: "row", gap: 10 }, kaskada(i, 35)]}>
      <View style={{ width: 32, alignItems: "center" }}>
        {/* węzeł osi czasu: ikona wektorowa w kolorze typu, kamienie milowe większe i z poświatą */}
        <View style={[{ width: mocny ? 32 : 26, height: mocny ? 32 : 26, borderRadius: 16, backgroundColor: K.karta2, borderWidth: 2, borderColor: kol, alignItems: "center", justifyContent: "center", marginTop: mocny ? 0 : 3 },
          web({ boxShadow: mocny ? `0 0 12px ${kol}66, inset 0 1px 0 rgba(255,255,255,0.2)` : "inset 0 1px 0 rgba(255,255,255,0.12)" })]}>
          <IkonaLubEmoji znak={m.ikona} rozmiar={mocny ? 16 : 13} kolor={kol} />
        </View>
        {!ostatni && <View style={{ flex: 1, width: 2, backgroundColor: K.liniaMocna, marginTop: 2 }} />}
      </View>
      <View style={{ flex: 1, paddingBottom: 12 }}>
        <Text style={[st.tekst, { fontSize: mocny ? 15 : 13.5, fontWeight: mocny ? "800" : "700", color: mocny ? K.tekst : K.tekst }]}>{m.tytul}</Text>
        {m.opis ? <Text style={[st.maly, { fontSize: 12.5 }]}>{m.opis}</Text> : null}
        <Text style={[st.maly, { fontSize: 11, color: kol, marginTop: 1 }]}>{m.data ?? kiedy(m)}{m.klub ? ` · ${m.klub}` : ""}</Text>
      </View>
    </View>
  );
}

const PozycjaOsiWiersz = ({ p }: { p: PozycjaOsi }) => p.t === "sezon"
  ? <TytulSekcji wKarcie tytul={`Sezon ${sezTxt(p.sezon)}`} licznik={odm(p.ile, "wpis", "wpisy", "wpisów")} styl={{ marginBottom: 10, marginTop: ODST.m }} />
  : <WierszMomentu m={p.m} i={p.i} ostatni={p.ostatni} />;
const PUSTY_DZIENNIK = "Dziennik jest jeszcze pusty — pierwsze wpisy pojawią się po rozegraniu meczu.";

/** Oś czasu (bez okna) — do osadzania w innych widokach. */
export function OsCzasu({ momenty }: { momenty: MomentKariery[] }) {
  const sezony = useMemo(() => {
    const m = new Map<number, MomentKariery[]>();
    for (const x of momenty) m.set(x.sezon, [...(m.get(x.sezon) ?? []), x]);
    return [...m.entries()].sort((a, b) => b[0] - a[0]); // najnowszy sezon na górze
  }, [momenty]);
  if (!momenty.length) return <Text style={st.maly}>Dziennik jest jeszcze pusty — pierwsze wpisy pojawią się po rozegraniu meczu.</Text>;
  return (
    <View>
      {sezony.map(([sezon, lista]) => (
        <View key={sezon} style={{ marginBottom: 6 }}>
          <TytulSekcji wKarcie tytul={`Sezon ${sezTxt(sezon)}`} licznik={odm(lista.length, "wpis", "wpisy", "wpisów")} styl={{ marginBottom: 10 }} />
          {lista.map((m, i) => <WierszMomentu key={m.klucz} m={m} i={i} ostatni={i === lista.length - 1} />)}
        </View>
      ))}
    </View>
  );
}

/** Skrót dziennika: ostatnie kamienie milowe (np. w Karierze trenera). */
export function DziennikSkrot({ s, ile = 4, onWiecej }: { s: StanGry; ile?: number; onWiecej?: () => void }) {
  const ost = momentyDziennika(s).filter((m) => (m.waga ?? 1) >= 2).slice(-ile).reverse();
  return (
    <View>
      <Text style={st.naglowek}>📖 Dziennik kariery</Text>
      {ost.length === 0 ? <Text style={st.maly}>Brak wpisów.</Text> : ost.map((m) => (
        <View key={m.klucz} style={[st.wiersz, { gap: 8, paddingVertical: 5, borderTopWidth: 1, borderTopColor: K.linia }]}>
          <Text style={{ fontSize: 16 }}>{m.ikona}</Text>
          <View style={{ flex: 1 }}>
            <Text style={[st.tekst, { fontSize: 13.5, fontWeight: "700" }]} numberOfLines={2}>{m.tytul}</Text>
            <Text style={[st.maly, { fontSize: 11 }]}>{sezTxt(m.sezon)} · {kiedy(m)}</Text>
          </View>
        </View>
      ))}
      {onWiecej && (
        <Pressable onPress={onWiecej} accessibilityRole="button" style={{ marginTop: 2, minHeight: 44, justifyContent: "center", alignSelf: "flex-start", paddingRight: 12 }}><Text style={[st.maly, { color: K.niebieski }]}>Cały dziennik ({odm(momentyDziennika(s).length, "wpis", "wpisy", "wpisów")}) →</Text></Pressable>
      )}
    </View>
  );
}

/** 2.1.13: wspólny stan Dziennika (filtr, odświeżenie kroniki, momenty) — arkusz menedżera i zakładka zawodnika. */
function useDziennik(s: StanGry, widoczny: boolean) {
  const [filtr, setFiltr] = useState("wszystko");
  const [wersja, setWersja] = useState(0);
  useEffect(() => { if (widoczny) { aktualizujKronike(s); setWersja((v) => v + 1); } }, [widoczny, s]);
  const f = FILTRY.find((x) => x.id === filtr) ?? FILTRY[0];
  const wszystkie = momentyDziennika(s);
  const momenty = useMemo(() => momentyDziennika(s).filter((m) => pasujeDoFiltra(f, m)), [s, f, wersja, wszystkie.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const pozycje = useMemo(() => pozycjeOsi(momenty), [momenty]);
  return { filtr, setFiltr, wszystkie, pozycje };
}

/** Pasek liczb kariery i filtry — wspólne dla obu karier (te same liczby, te same filtry; puste filtry ukryte). */
export function NaglowekDziennika({ wszystkie, filtr, setFiltr }: { wszystkie: MomentKariery[]; filtr: string; setFiltr: (f: string) => void }) {
  const ile = (t: TypMomentu[]) => wszystkie.filter((m) => t.includes(m.typ)).length;
  const typyMeczow = FILTRY.find((x) => x.id === "mecze")!.typy!;
  const widoczne = FILTRY.filter((x) => x.id === "wszystko" || x.id === filtr || wszystkie.some((m) => pasujeDoFiltra(x, m)));
  return (
    <>
      {/* pasek liczb kariery (jak tablica wyników): ikona wektorowa, liczba, etykieta wersalikami */}
      <View style={[{ flexDirection: "row", marginBottom: 12, borderRadius: 14, borderWidth: 1, borderColor: K.linia, backgroundColor: "rgba(0,0,0,0.22)", overflow: "hidden" }, web({ boxShadow: "inset 0 1px 0 rgba(255,255,255,0.06)" })]}>
        {([["🏆", ile(["tytul", "puchar"]), "Trofea", K.akcent], ["📈", ile(["awans"]), "Awanse", K.zielony], ["⚽", ile(typyMeczow), "Mecze", K.czerwony], ["🤝", ile(["start", "nowyKlub"]), "Kluby", K.niebieski], ["🏅", ile(["osiagniecie"]), "Osiągn.", M.akcent]] as const).map(([ik, n, et, kol], i) => (
          <View key={et} style={[{ alignItems: "center", flex: 1, paddingVertical: 10, borderLeftWidth: i ? 1 : 0, borderLeftColor: K.linia }, kaskada(i, 45)]}>
            <IkonaLubEmoji znak={ik} rozmiar={17} kolor={n ? kol : K.szary} />
            <Text style={{ color: n ? K.tekst : K.szary, fontSize: 19, fontWeight: "900", marginTop: 2 }}>{n}</Text>
            <Text style={{ color: K.szary, fontSize: 9.5, fontWeight: "900", letterSpacing: 1, textTransform: "uppercase" }} numberOfLines={1}>{et}</Text>
          </View>
        ))}
      </View>
      {/* filtry w jednym przewijanym rzędzie (zamiast trzech rzędów chipów) */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginHorizontal: -(ODST.l + 2), marginBottom: 8 }} contentContainerStyle={{ paddingHorizontal: ODST.l + 2 }}>
        {widoczne.map((x) => (
          <ChipIkony key={x.id} tekst={x.nazwa} aktywny={filtr === x.id} onPress={() => setFiltr(x.id)} styl={{ marginBottom: 0 }} />
        ))}
      </ScrollView>
    </>
  );
}

export function Dziennik({ s, widoczny, onClose }: { s: StanGry; widoczny: boolean; onClose: () => void }) {
  const { filtr, setFiltr, wszystkie, pozycje } = useDziennik(s, widoczny);
  return (
    // P10: wspólny arkusz (ds/arkusz) + lista wirtualna — po wielu sezonach setki wpisów, a montowane są tylko widoczne
    <ArkuszEkranu widoczny={widoczny} onZamknij={onClose} ikona="📖" nadtytul={s.trener} tytul="Dziennik kariery" podtytul="Najważniejsze chwile na ławce trenerskiej."
      lista={{ dane: pozycje, render: (p: PozycjaOsi) => <PozycjaOsiWiersz p={p} />, klucz: (p: PozycjaOsi) => (p.t === "sezon" ? `s${p.sezon}` : p.m.klucz) }}>
            <NaglowekDziennika wszystkie={wszystkie} filtr={filtr} setFiltr={setFiltr} />
            {!pozycje.length ? <Text style={st.maly}>{PUSTY_DZIENNIK}</Text> : null}
    </ArkuszEkranu>
  );
}

/** 2.1.13 („jeden organizm”): Dziennik kariery w zakładce kariery zawodnika — TEN SAM pasek liczb, filtry i wiersze osi czasu co
 *  arkusz menedżera (dane: wspólny dziennik engine/dziennik.ts — wpisy zawodnika „kz|…”: mecze z notą, transfery, powołania, urazy,
 *  rytuały). Osadzony w przewijanym ekranie zakładki: wiersze porcjami (najnowsze najpierw), „Pokaż starsze”. */
export function PanelDziennika({ s, porcja = 60 }: { s: StanGry; porcja?: number }) {
  const { filtr, setFiltr, wszystkie, pozycje } = useDziennik(s, true);
  const [ile, setIle] = useState(porcja);
  useEffect(() => setIle(porcja), [filtr, porcja]);
  const widoczne = pozycje.slice(0, ile);
  return (
    <View>
      <NaglowekDziennika wszystkie={wszystkie} filtr={filtr} setFiltr={setFiltr} />
      {!pozycje.length ? <Text style={st.maly}>{PUSTY_DZIENNIK}</Text> : widoczne.map((p) => <PozycjaOsiWiersz key={p.t === "sezon" ? `s${p.sezon}` : p.m.klucz} p={p} />)}
      {pozycje.length > ile ? (
        <Pressable onPress={() => setIle((x) => x + porcja)} accessibilityRole="button" style={{ minHeight: 44, justifyContent: "center", alignSelf: "flex-start", paddingRight: 12 }}>
          <Text style={[st.maly, { color: K.niebieski }]}>Pokaż starsze wpisy ({odm(pozycje.length - ile, "pozycja", "pozycje", "pozycji")}) →</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
