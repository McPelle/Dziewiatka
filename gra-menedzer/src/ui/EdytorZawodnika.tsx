// Kreator / edytor zawodnika (profesjonalny): zakładki Dane · Wygląd · Pozycja · Atrybuty · Cechy · Kontrakt.
// Wygląd: WSPÓLNY kreator wyglądu z kariery zawodnika (ui/zawodnik/KreatorWygladu + engine/tworzenieZawodnika — twarz z
// unikalnego DNA, edytor od głowy do stóp, podgląd 18–50 lat, sylwetka 3D, strażnik unikalności, wpływ budowy) albo własne zdjęcie. Atrybuty: archetyp (styl gry) + ręczne strojenie,
// OVERALL liczony na żywo z atrybutów (jak u wszystkich zawodników gry). Tryb realistyczny pilnuje poziomu ligi.
import { ovrInt, ovrTxt } from "./format";
import { TekstZIkona } from "./Ikona";
import { useEffect, useMemo, useState } from "react";
import { Alert, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import type { Atrybuty, AtrybutKlucz, Cecha, KontraktTyp, Noga, Pozycja, PozycjaSzczegolowa, StanGry, Zawodnik } from "../engine/types";
import { Twarz } from "./Twarz";
import { EdytorWygladuKreatora, useKreatorWygladu, WyborTwarzy } from "./zawodnik/KreatorWygladu";
import { nadajWyglad, walidujWyglad } from "../engine/tworzenieZawodnika";
import { strojPortretu } from "./strojeDane";
import { sponsorzyStroju } from "./sponsorzyStroju";
import { uriHerbu } from "./Herb";
import { nowyZawodnik, zakresUmiej, zmienNumer } from "../engine/swiat";
import { generujAtrybuty, kluczoweAtryby, overall, SKILL } from "../engine/atrybuty";
import { ETYKIETA_POZ, KAT_POZ } from "../data/pozycje";
import { NARODOWOSCI } from "../data/narodowosci";
import { EdytorKadru, wybierzZdjecieDoKadru } from "./wizerunek/EdytorKadru";
import { osobaZawodnika, TEKST_PRYWATNOSCI, ustawWizerunek } from "./wizerunek";
import { K, KOLOR_POZ, st } from "./styl";
import { M } from "./motyw";
import { SuwakBudowy, opisSylwetkiDlugi } from "./BudowaInfo";
import { budowaZawodnika } from "../engine/budowaGra";
import { imieINazwisko } from "../engine/odmiana";
import { KartaRejestracji } from "./zawodnik/KartaRejestracji";
import { EdytorTozsamosci } from "./zawodnik/EdytorTozsamosci"; // 2.1.10: osobowość i pochodzenie — ten sam edytor co w kreatorze kariery zawodnika
import { tozsamoscPelna, walidujTozsamosc, zapiszTozsamosc, type TozsamoscZawodnika } from "../engine/tozsamosc";
import { wojKlubu } from "../engine/regiony";
import { opisRejestracji, przyjmijNowegoZawodnika, walidujNowegoZawodnika, type DaneRejestracji } from "../engine/rejestracjaZawodnika";
import { zmienNapisKoszulki, type NapisKoszulki } from "../engine/napisKoszulki";
import { ArkuszEkranu } from "./ds/arkusz";
import { komunikat } from "./okna";

// komunikaty w stylu gry (ui/okna) — bez systemowych okienek
const NOGI: [Noga, string][] = [["prawa", "Prawa"], ["lewa", "Lewa"], ["obie", "Obie nogi"]];
const KRAJE = ["Polska", ...NARODOWOSCI.map((n) => n.kraj).filter((k, i, a) => a.indexOf(k) === i).sort((a, b) => a.localeCompare(b, "pl"))];
const POZ_SZ: PozycjaSzczegolowa[] = ["BR", "LO", "SO", "PO", "LWA", "PWA", "DP", "SP", "LP", "PP", "OP", "LS", "PS", "NAP", "DN"];
const ATR_NAZWA: Record<AtrybutKlucz, string> = { br: "🧤 Bramkarstwo", obr: "🛡 Obrona", czy: "🧠 Czytanie gry", pod: "🎯 Podania", dry: "🪄 Drybling", str: "⚽ Strzał", szy: "⚡ Szybkość", fiz: "💪 Fizyczność", prz: "🫅 Przywództwo" };
const CECHY: [Cecha, string, string][] = [
  ["snajper", "⚽ Snajper", "częściej trafia z sytuacji"], ["egzekutor", "🎯 Egzekutor", "pewny przy karnych i wolnych"],
  ["lider", "🫅 Lider szatni", "podnosi morale drużyny"], ["talent", "🌟 Talent", "szybszy rozwój"],
  ["mur", "🧱 Mur obrony", "lepszy w defensywie"], ["szybki", "⚡ Błyskawiczny", "wygrywa pojedynki biegowe"],
  ["bigmecz", "🔥 Wielkie mecze", "lepszy w derbach i pucharze"], ["profesjonalista", "💎 Profesjonalista", "wolniej traci formę"],
  ["lojalny", "🤝 Lojalny", "rzadko prosi o transfer"], ["weteran", "🧠 Weteran", "doświadczenie i spokój"],
  ["nerwowy", "🤬 Nerwowy", "więcej kartek (wada)"], ["kontuzjogenny", "🩹 Szklany", "częstsze urazy (wada)"], ["niespokojny", "✈️ Niespokojny duch", "szybciej chce odejść (wada)"],
];
const WADY = new Set<Cecha>(["nerwowy", "kontuzjogenny", "niespokojny"]);
/** Archetypy (style gry) — przesunięcia atrybutów; po zastosowaniu overall wraca do zadanego poziomu. */
const ARCHETYPY: Record<Pozycja, [string, string, Partial<Atrybuty>][]> = {
  BR: [["🧱 Bramkarz na linii", "refleks i ustawienie", { br: 8, czy: 4, szy: -4 }], ["🦶 Bramkarz-libero", "gra nogami, wyjścia", { pod: 10, szy: 4, br: -2 }], ["📢 Dowódca pola karnego", "siła, komunikacja", { fiz: 8, prz: 14, br: 2 }]],
  OBR: [["🧱 Stoper-twardziel", "odbiór i walka", { obr: 8, fiz: 8, szy: -4, dry: -4 }], ["🎼 Wyprowadzający", "podania od tyłu", { pod: 10, czy: 4, fiz: -4 }], ["🏃 Ofensywny boczny", "rajdy i dośrodkowania", { szy: 10, dry: 6, obr: -4 }]],
  POM: [["🎼 Rozgrywający", "wizja i podania", { pod: 10, czy: 6, fiz: -6 }], ["🔁 Box-to-box", "wszędzie go pełno", { fiz: 8, obr: 4, str: 4, dry: -4 }], ["🧹 Szóstka", "odbiór i asekuracja", { obr: 10, czy: 6, dry: -6, str: -6 }], ["🪄 Dziesiątka", "drybling i ostatnie podanie", { dry: 10, pod: 4, obr: -8 }]],
  NAP: [["🦊 Lis pola karnego", "wykończenie i ustawianie się", { str: 10, czy: 6, szy: -4 }], ["⚡ Szybki napastnik", "gra za plecy obrońców", { szy: 12, dry: 4, fiz: -6 }], ["🗼 Target man", "gra tyłem, główki", { fiz: 12, str: 4, szy: -8 }], ["🎭 Fałszywa dziewiątka", "cofa się i rozgrywa", { pod: 8, dry: 6, str: -4 }]],
};
const klamp = (x: number) => Math.max(1, Math.min(99, Math.round(x)));
function naPoziom(poz: Pozycja, a: Atrybuty, cel: number): Atrybuty {
  const b = { ...a }; const d = cel - overall(poz, b);
  for (const k of SKILL) b[k] = klamp(b[k] + d);
  return b;
}

function Pole({ etyk, wartosc, onZmien, numer, ph }: { etyk: string; wartosc: string; onZmien: (t: string) => void; numer?: boolean; ph?: string }) {
  return (
    <View style={{ marginTop: 10 }}>
      <Text style={st.naglowek}>{etyk}</Text>
      <TextInput style={st.input} value={wartosc} onChangeText={onZmien} keyboardType={numer ? "numeric" : "default"} placeholder={ph} placeholderTextColor={K.szary} />
    </View>
  );
}
const Chip = ({ akt, t, onP, kolor }: { akt: boolean; t: string; onP: () => void; kolor?: string }) => (
  <Pressable onPress={onP} style={[st.chip, akt && (kolor ? { backgroundColor: kolor, borderColor: kolor } : st.chipAktywny)]}>
    <Text style={{ color: akt ? K.naZlocie : K.tekst, fontWeight: "700", fontSize: 12 }}>{t}</Text>
  </Pressable>
);
type Zakladka = "dane" | "wyglad" | "pozycja" | "atrybuty" | "cechy" | "kontrakt" | "rejestracja" | "osobowosc";
const ZAKLADKI: [Zakladka, string][] = [["dane", "👤 Dane"], ["wyglad", "🎨 Wygląd"], ["pozycja", "📍 Pozycja"], ["atrybuty", "📊 Atrybuty"], ["cechy", "⭐ Cechy"], ["kontrakt", "📝 Kontrakt"], ["rejestracja", "📋 Rejestracja"], ["osobowosc", "🧭 Osobowość"]];

/** Edytor zawodnika — edycja istniejącego albo tworzenie nowego (`nowy`). */
export function EdytorZawodnika({ s, zawodnikId, onClose, odswiez, nowy }: { s: StanGry; zawodnikId: string | null; onClose: () => void; odswiez: () => void; nowy?: boolean }) {
  const mojPoziom = s.kluby[s.mojKlub]?.poziom ?? 5;
  const [szkic] = useState<Zawodnik | null>(() => (nowy ? nowyZawodnik(s, mojPoziom, "POM", { wiek: 19 }) : null));
  const z = nowy ? szkic ?? undefined : zawodnikId ? s.zawodnicy[zawodnikId] : undefined;
  const [zak, setZak] = useState<Zakladka>("dane");
  const [tryb, setTryb] = useState<"kreator" | "zdjecie">("kreator");
  const [kraj, setKraj] = useState("Polska");
  const [pokazKraje, setPokazKraje] = useState(false);
  const [imie, setImie] = useState("");
  const [nazwisko, setNazwisko] = useState("");
  const [pozS, setPozS] = useState<PozycjaSzczegolowa>("SP");
  const [dodatkowe, setDodatkowe] = useState<PozycjaSzczegolowa[]>([]);
  const [noga, setNoga] = useState<Noga>("prawa");
  const [wiek, setWiek] = useState("");
  const [wzrost, setWzrost] = useState("");
  const [waga, setWaga] = useState(0); // kg (0 = jeszcze nie ustawiona — z DNA)
  const [numer, setNumer] = useState("");
  const [atr, setAtr] = useState<Atrybuty>({ br: 30, obr: 40, czy: 40, pod: 40, dry: 40, str: 40, szy: 40, fiz: 40, prz: 40 });
  const [potencjal, setPotencjal] = useState("");
  const [cechy, setCechyZ] = useState<Cecha[]>([]);
  const [kontraktDo, setKontraktDo] = useState("");
  const [kontraktTyp, setKontraktTyp] = useState<KontraktTyp>("amator");
  const [pensja, setPensja] = useState("");
  const [wychowanek, setWychowanek] = useState(false);
  const [realizm, setRealizm] = useState(true);
  const [zdjecie, setZdjecie] = useState<string | undefined>(undefined);
  const [kadrZrodlo, setKadrZrodlo] = useState<string | null>(null); // edytor kadru (generator wizerunku)
  // łatka 1.12: rejestracja w Extranecie (nowy zawodnik) i napis na koszulce — te same moduły co w kreatorze kariery zawodnika
  const [rej, setRej] = useState<DaneRejestracji>({ badania: true });
  const [napis, setNapis] = useState<NapisKoszulki>({ typ: "nazwisko" });
  const [tozs, setTozs] = useState<TozsamoscZawodnika>({}); const [miastoP, setMiastoP] = useState("");
  // wygląd: ten sam kreator co w karierze zawodnika (stan, propozycje twarzy, edytor od głowy do stóp)
  const kw = useKreatorWygladu({ swiat: s, ziarno: `edytor|${z?.id ?? "nowy"}`, wzrost: Number(wzrost) || 180, aktywny: !!z, dnaStart: nowy ? undefined : z?.dna, wygladStart: nowy ? undefined : z?.wyglad });

  useEffect(() => {
    if (!z) return;
    setImie(nowy ? "" : z.imie); setNazwisko(nowy ? "" : z.nazwisko); setPozS(z.pozS ?? (z.poz === "BR" ? "BR" : z.poz === "OBR" ? "SO" : z.poz === "NAP" ? "NAP" : "SP"));
    setDodatkowe(z.pozycjeDodatkowe ?? []); setNoga(z.noga); setWiek(String(z.wiek)); { const b = budowaZawodnika(z); setWzrost(String(z.wzrost ?? b.wzrost)); setWaga(Math.round(z.wagaMeczowa ?? z.waga ?? b.waga)); }
    setNumer(String(z.numer || "")); setAtr(z.atrybuty ?? generujAtrybuty(z.poz, z.umiej, z.wiek)); setPotencjal(ovrTxt(z.potencjal));
    setCechyZ(z.cechy ?? []); setKontraktDo(String(z.kontraktDo)); setKontraktTyp(z.kontraktTyp); setPensja(String(z.pensja ?? 0));
    setWychowanek(!!z.wychowanek); setZdjecie(z.zdjecie);
    setTryb(z.zdjecie ? "zdjecie" : "kreator"); setKraj(z.kraj ?? "Polska"); setNapis(z.napisKoszulki ?? { typ: "nazwisko" });
    { const { cieszynki, ...p } = tozsamoscPelna(z); setTozs({ ...p, cieszynki, woj: wojKlubu(s.kluby[s.mojKlub] ?? { nazwa: "", miasto: "" }), ...(z.tozsamosc ?? {}) }); setMiastoP(z.pochodzenie ?? ""); }
  }, [zawodnikId, szkic]);

  const poz: Pozycja = KAT_POZ[pozS];
  const ovr = ovrInt(overall(poz, atr));
  const [lo, hi] = zakresUmiej(mojPoziom);
  const limitOvr = Math.round(hi + 6); // realizm: najwyżej wyróżniający się zawodnik tej ligi
  const zaMocny = realizm && ovr > limitOvr;
  const klucz = useMemo(() => new Set(kluczoweAtryby(poz)), [poz]);

  const wgraj = async () => {
    const r = await wybierzZdjecieDoKadru();
    if (r === "BRAK_PICKERA") { komunikat("Wgrywanie zdjęcia z telefonu wymaga pakietu expo-image-picker. W wersji w przeglądarce działa od razu."); return; }
    if (r) setKadrZrodlo(r); // kadr na twarz → zdjęcie w IndexedDB, w zapisie tylko klucz
  };
  const liczba = (t: string, min: number, max: number, dom: number) => { const n = parseInt(t.replace(/[^0-9]/g, ""), 10); return isNaN(n) ? dom : Math.max(min, Math.min(max, n)); };
  const zmienAtr = (k: AtrybutKlucz, d: number) => setAtr((a) => {
    const b = { ...a, [k]: klamp(a[k] + d) };
    if (realizm && d > 0 && k !== "prz" && overall(poz, b) > limitOvr) return a; // realizm: nie przekraczamy poziomu ligi
    return b;
  });
  const ustawOvr = (cel: number) => setAtr((a) => ({ ...naPoziom(poz, a, cel), prz: a.prz }));
  const archetyp = (zmiany: Partial<Atrybuty>) => setAtr((a) => {
    const baza = generujAtrybuty(poz, ovr, liczba(wiek, 15, 45, 22));
    for (const [k, v] of Object.entries(zmiany) as [AtrybutKlucz, number][]) baza[k] = klamp(baza[k] + v);
    const wyn = naPoziom(poz, baza, ovr); wyn.prz = klamp((zmiany.prz ?? 0) + a.prz); return wyn;
  });
  const przelaczCeche = (c: Cecha) => setCechyZ((l) => l.includes(c) ? l.filter((x) => x !== c) : l.filter((x) => !WADY.has(x)).length >= 3 && !WADY.has(c) ? l : [...l, c]);
  const przelaczDodatkowa = (p: PozycjaSzczegolowa) => setDodatkowe((l) => l.includes(p) ? l.filter((x) => x !== p) : l.length >= 3 ? l : [...l, p]);

  const zapisz = () => {
    if (!z) return;
    if (!imie.trim() || !nazwisko.trim()) { komunikat("Podaj imię i nazwisko zawodnika."); setZak("dane"); return; }
    const bW = tryb === "kreator" ? walidujWyglad(s, kw.dnaW ?? undefined, kw.zmiany ?? undefined, z.dna) : [];
    if (bW.length) { komunikat(bW.join(" ")); setZak("wyglad"); return; }
    { const bR = walidujNowegoZawodnika({ wiek: liczba(wiek, 15, 45, z.wiek), imie: imie.trim(), nazwisko: nazwisko.trim() }, nowy ? rej : undefined, napis, mojPoziom);
      if (bR.length) { komunikat(bR.join("\n")); setZak(nowy && bR.some((x) => !x.startsWith("Napis")) ? "rejestracja" : "wyglad"); return; } }
    { const bT = walidujTozsamosc(s, tozs, { wiek: liczba(wiek, 15, 45, z.wiek), miasto: miastoP || undefined, poz }); if (bT.length) { komunikat(bT.join("\n")); setZak("osobowosc"); return; } }
    if (zaMocny) { komunikat(`Tryb realistyczny: overall ${ovr} przekracza poziom ligi (maks. ${limitOvr}). Obniż atrybuty albo wyłącz tryb realistyczny.`); setZak("atrybuty"); return; }
    z.imie = imie.trim(); z.nazwisko = nazwisko.trim();
    z.pozS = pozS; z.poz = poz; z.pozycjeDodatkowe = dodatkowe.filter((p) => p !== pozS);
    z.noga = noga; z.wiek = liczba(wiek, 15, 45, z.wiek);
    const wz = liczba(wzrost, 150, 210, 0); if (wz) z.wzrost = wz;
    if (waga >= 45 && waga <= 140) { const d = (z.waga ?? waga) - (z.wagaMeczowa ?? waga); z.wagaMeczowa = waga; z.waga = Math.round((waga + Math.max(0, d)) * 10) / 10; } // kreator: waga meczowa (nadwaga z urlopu zostaje)
    { const nr = liczba(numer, 1, 99, z.numer || 0); if (!nowy && z.klubId && nr !== z.numer) { const e = zmienNumer(s, z.id, nr, true); if (e) komunikat(e); } else z.numer = nr; } // zajęty → zamiana z kolegą
    z.atrybuty = { ...atr }; z.umiej = overall(poz, atr);
    z.potencjal = Math.max(z.umiej, liczba(potencjal, 1, 99, ovrInt(z.potencjal)));
    z.cechy = cechy.length ? cechy : undefined;
    z.kontraktDo = liczba(kontraktDo, s.sezon, s.sezon + (z.wiek < 18 ? 3 : 5), z.kontraktDo);
    z.kontraktTyp = kontraktTyp; z.pensja = liczba(pensja, 0, 2_000_000, z.pensja ?? 0);
    z.zdjecie = tryb === "zdjecie" ? zdjecie : undefined;
    // wspólne nadanie wyglądu (engine/tworzenieZawodnika — ten sam zapis co w kreatorze kariery zawodnika)
    if (tryb === "kreator" && kw.dnaW != null) nadajWyglad(s, z, { dna: kw.dnaW, wyglad: kw.zmiany ?? undefined, noga, bramkarz: pozS === "BR" });
    z.kraj = kraj === "Polska" ? undefined : kraj;
    if (wychowanek) z.wychowanek = s.kluby[s.mojKlub]?.nazwa; else if (nowy) z.wychowanek = undefined;
    zapiszTozsamosc(s, z, tozs, miastoP || undefined); // 2.1.10: charakter, cieszynki, pochodzenie, agent, rodzina, cel (engine/tozsamosc)
    if (nowy) {
      const k = s.kluby[s.mojKlub]; z.klubId = k.id; s.zawodnicy[z.id] = z; k.zawodnicy.push(z.id);
      if (!z.numer || k.zawodnicy.some((id) => id !== z.id && s.zawodnicy[id]?.numer === z.numer)) { for (let n = 2; n < 100; n++) if (!k.zawodnicy.some((id) => s.zawodnicy[id]?.numer === n)) { z.numer = n; break; } }
      s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: `✍️ ${imieINazwisko(z)} (${ETYKIETA_POZ[pozS]}, ${z.wiek} l., OVR ${ovrTxt(z.umiej)}) dołącza do kadry — zawodnik stworzony przez Ciebie.` });
      const r = przyjmijNowegoZawodnika(s, z, { rejestracja: rej, napis }); // Extranet + napis (ten sam moduł co kreator kariery zawodnika)
      if (r) s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: r });
    } else if ((z.napisKoszulki?.typ ?? "nazwisko") !== napis.typ || (z.napisKoszulki?.tekst ?? "") !== (napis.tekst ?? "")) {
      const e = zmienNapisKoszulki(s, z.id, napis, "menedzer"); if (e) komunikat(e);
    }
    ustawWizerunek(s, osobaZawodnika(z.id), z.zdjecie); // generator wizerunku: rejestr 2D/3D, karnacja i włosy modelu ze zdjęcia
    odswiez(); onClose();
  };

  // portret w stroju klubu zawodnika (kreator: klub gracza) — ta sama koszulka 3D co w grze
  const klubP = s.kluby[z?.klubId ?? s.mojKlub];
  const kitP = strojPortretu(s, { id: z?.id ?? "nowy", klubId: klubP?.id, poz: KAT_POZ[pozS] });
  const strojP = { jersey: kitP.baza, dodatek: kitP.dodatek, wzor: kitP.wzorSvg ?? kitP.wzor, sponsor: klubP ? sponsorzyStroju(s, klubP).piers : undefined, herb: klubP ? uriHerbu(klubP) : null, kolnierz: kitP.kolnierz };
  const Karta = () => (
    <View style={[st.karta, { marginHorizontal: 0, flexDirection: "row", gap: 12, alignItems: "center", borderColor: KOLOR_POZ[poz] }]}>
      <Twarz seed={imie + nazwisko} rozmiar={70} zdjecie={tryb === "zdjecie" ? zdjecie : undefined} dna={tryb === "kreator" ? kw.dnaW ?? undefined : undefined} kraj={kraj} wiek={liczba(wiek, 15, 45, 0) || undefined} {...strojP} />
      <View style={{ flex: 1 }}>
        <Text style={[st.tytul, { fontSize: 18 }]} numberOfLines={1}>{imie || "Imię"} {nazwisko || "Nazwisko"}</Text>
        <Text style={st.maly}>{ETYKIETA_POZ[pozS]} · {liczba(wiek, 15, 45, 0) || "?"} l. · {kraj}{wzrost ? ` · ${wzrost} cm` : ""}</Text>
        <Text style={st.maly}>Noga: {noga} · nr {numer || "—"}{cechy.length ? ` · ${cechy.length} cech` : ""}</Text>
      </View>
      <View style={{ alignItems: "center", minWidth: 54, padding: 6, borderRadius: 10, backgroundColor: zaMocny ? K.czerwony : KOLOR_POZ[poz] }}>
        <Text style={{ color: K.naZlocie, fontWeight: "900", fontSize: 22 }}>{ovr}</Text>
        <Text style={{ color: K.naZlocie, fontSize: 10, fontWeight: "800" }}>OVR</Text>
      </View>
    </View>
  );

  return (
    <ArkuszEkranu widoczny={!!z} onZamknij={onClose} wys="94%" kolumny={false} nakladki={<>
      {kadrZrodlo && <EdytorKadru zrodlo={kadrZrodlo} tytul="📷 Zdjęcie zawodnika — kadr na twarz" onAnuluj={() => setKadrZrodlo(null)} onGotowe={(k) => { setKadrZrodlo(null); setZdjecie(k); setTryb("zdjecie"); }} />}
    </>} ikona={nowy ? "➕" : "✏"} nadtytul={nowy ? "Nowy zawodnik" : "Edycja"} tytul={nowy ? "Kreator zawodnika" : "Edytor zawodnika"}>
      {z && (<>
              <Karta />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
                {ZAKLADKI.map(([k, n]) => <Chip key={k} akt={zak === k} t={n} onP={() => setZak(k)} />)}
              </ScrollView>

              {zak === "dane" && (<>
                <View style={[st.wiersz, { gap: 10 }]}>
                  <View style={{ flex: 1 }}><Pole etyk="Imię" wartosc={imie} onZmien={setImie} ph="np. Jan" /></View>
                  <View style={{ flex: 1 }}><Pole etyk="Nazwisko" wartosc={nazwisko} onZmien={setNazwisko} ph="np. Kowalski" /></View>
                </View>
                <View style={[st.wiersz, { gap: 10 }]}>
                  <View style={{ flex: 1 }}><Pole etyk="Wiek" wartosc={wiek} onZmien={setWiek} numer ph="15–45" /></View>
                  <View style={{ flex: 1 }}><Pole etyk="Numer" wartosc={numer} onZmien={setNumer} numer ph="1–99" /></View>
                </View>
                {/* budowa ciała (engine/budowa.ts): suwaki wzrostu i wagi + podgląd BMI i typu sylwetki */}
                <SuwakBudowy et="Wzrost" ikona="wzrost" v={Number(wzrost) || 180} min={155} max={205} jedn="cm" ustaw={(x) => setWzrost(String(x))} />
                <SuwakBudowy et="Waga meczowa" ikona="waga" v={waga || 75} min={50} max={115} jedn="kg" ustaw={setWaga} />
                {(() => { const h = (Number(wzrost) || 180) / 100, kg = waga || 75; const b = { wzrost: Number(wzrost) || 180, waga: kg, bmi: Math.round((kg / (h * h)) * 10) / 10, somatotyp: "mezomorfik" as const, szerokosc: 0.5 };
                  return <Text style={[st.maly, { marginTop: 6 }]}>BMI {String(b.bmi).replace(".", ",")} · {opisSylwetkiDlugi(b, true, { wiek: Number(wiek) || 25 })}</Text>; })()}
                <Text style={[st.naglowek, { marginTop: 12 }]}>Narodowość</Text>
                <View style={[st.wiersz, { flexWrap: "wrap" }]}>
                  {(pokazKraje ? KRAJE : KRAJE.slice(0, 12)).map((k) => <Chip key={k} akt={kraj === k} t={k} onP={() => setKraj(k)} />)}
                  <Chip akt={false} t={pokazKraje ? "▲ mniej" : `▼ wszystkie (${KRAJE.length})`} onP={() => setPokazKraje(!pokazKraje)} />
                </View>
                {kraj !== "Polska" ? <Text style={st.maly}>Cudzoziemiec — liczy się do limitu zawodników spoza UE w regulaminie ligi (jeśli kraj spoza UE).</Text> : null}
                <Pressable onPress={() => setWychowanek(!wychowanek)} style={[st.wiersz, { marginTop: 10, gap: 8 }]}>
                  <Text style={{ fontSize: 18 }}>{wychowanek ? "☑️" : "⬜"}</Text>
                  <Text style={st.tekst}>Wychowanek klubu ({s.kluby[s.mojKlub]?.nazwa}) — duma kibiców i premia zarządu</Text>
                </Pressable>
              </>)}

              {zak === "wyglad" && (<>
                <View style={[st.wiersz, { gap: 8, marginTop: 10 }]}>
                  {([["kreator", "🎨 Kreator twarzy"], ["zdjecie", "📷 Własne zdjęcie"]] as const).map(([k, n]) => (
                    <Pressable key={k} onPress={() => (k === "zdjecie" && !zdjecie ? wgraj() : setTryb(k))} style={[st.chip, { flex: 1, alignItems: "center", marginRight: 0 }, tryb === k && st.chipAktywny]}>
                      <Text style={{ color: tryb === k ? K.naZlocie : K.tekst, fontWeight: "800", fontSize: 12.5 }}>{n}</Text>
                    </Pressable>))}
                </View>
                <View style={[st.wiersz, { gap: 14, alignItems: "flex-start", marginTop: 10 }]}>
                  <View style={{ alignItems: "center", gap: 4 }}>
                    <Twarz seed={imie + nazwisko} rozmiar={110} zdjecie={tryb === "zdjecie" ? zdjecie : undefined} dna={tryb === "kreator" ? kw.dnaW ?? undefined : undefined} kraj={kraj} wiek={liczba(wiek, 15, 45, 0) || undefined} {...strojP} />
                    <Text style={[st.maly, { fontSize: 10.5 }]}>podgląd</Text>
                  </View>
                  {tryb === "kreator" ? (
                    <View style={{ flex: 1, gap: 8 }}>
                      <Text style={[st.maly, { fontWeight: "800" }]}>Twarz (unikalne DNA — nikt inny w świecie gry jej nie ma)</Text>
                      <Pressable onPress={kw.inneTwarze} style={[st.przyciskMaly, { alignSelf: "flex-start" }]}><TekstZIkona tekst="🎲 Pokaż inne twarze" styl={st.przyciskMalyTekst} /></Pressable>
                    </View>
                  ) : (
                    <View style={{ flex: 1, gap: 8 }}>
                      <Pressable style={[st.przyciskMaly, { alignItems: "center", borderColor: K.niebieski }]} onPress={wgraj}><TekstZIkona tekst={`📷 ${zdjecie ? "Zmień zdjęcie" : "Wgraj zdjęcie"}`} styl={[st.przyciskMalyTekst, { color: K.niebieski }]} kolorIkony={K.niebieski} /></Pressable>
                      {zdjecie && <Pressable style={[st.przyciskMaly, { alignItems: "center", borderColor: K.czerwony }]} onPress={() => { setZdjecie(undefined); setTryb("kreator"); }}><Text style={[st.przyciskMalyTekst, { color: K.czerwony }]}>Usuń zdjęcie</Text></Pressable>}
                      <Text style={[st.maly, { marginTop: 4 }]}>{TEKST_PRYWATNOSCI} Zdjęcie trafi na twarz zawodnika także w 3D (mecz, zbliżenia, zdjęcie drużyny).</Text>
                      <Text style={st.maly}>Twoje zdjęcie (np. selfie) z telefonu lub komputera — najlepiej twarz na wprost, jasne tło. Zostaje tylko na tym urządzeniu i pojawia się w składzie, profilu, na kartach i w meczu.</Text>
                    </View>
                  )}
                </View>
              </>)}
              {zak === "wyglad" && tryb === "kreator" && (<>
                <WyborTwarzy k={kw} wiek={liczba(wiek, 15, 45, 22)} jersey={kitP.baza} obecna={nowy ? undefined : z?.dna} />
                <EdytorWygladuKreatora k={kw} imie={imie} nazwisko={nazwisko} pozS={pozS} wiek={liczba(wiek, 15, 45, 22)} wzrost={Number(wzrost) || 180} setWzrost={(x) => setWzrost(String(x))}
                  wzrostMin={150} wzrostMax={205} klub={klubP ?? null} jersey={kitP.baza} napis={napis} setNapis={setNapis} swiat={s} numer={z?.numer || undefined} />
              </>)}

              {zak === "osobowosc" && (<View style={{ marginHorizontal: -12 }}>
                <EdytorTozsamosci s={s} t={tozs} setT={setTozs} miasto={miastoP} setMiasto={setMiastoP} wiek={liczba(wiek, 15, 45, 22)} ziarno={`edytor|${z.id}`} poz={poz} />
              </View>)}

              {zak === "rejestracja" && (nowy ? (
                <View style={{ marginHorizontal: -12 }}>
                  <KartaRejestracji z={{ wiek: liczba(wiek, 15, 45, 19), imie, nazwisko }} d={rej} setD={setRej} ctx={{ sezon: s.sezon, poziom: mojPoziom, klub: s.kluby[s.mojKlub]?.nazwa ?? "klub" }} ziarno={`edytor|${z.id}`} />
                </View>
              ) : (
                <Text style={[st.maly, { marginTop: 10 }]}>{z.rejestracja ? opisRejestracji(z) : "Zawodnik zarejestrowany w Extranecie przed sezonem (karta w zakładce Extranet klubu)."}</Text>
              ))}

              {zak === "pozycja" && (<>
                <Text style={[st.naglowek, { marginTop: 10 }]}>Pozycja główna</Text>
                <View style={[st.wiersz, { flexWrap: "wrap" }]}>{POZ_SZ.map((p) => <Chip key={p} akt={pozS === p} t={ETYKIETA_POZ[p]} kolor={KOLOR_POZ[KAT_POZ[p]]} onP={() => { setPozS(p); setDodatkowe((l) => l.filter((x) => x !== p)); }} />)}</View>
                <Text style={[st.naglowek, { marginTop: 10 }]}>Pozycje dodatkowe (do 3)</Text>
                <Text style={st.maly}>Na nich gra z pełną siłą. Na pozostałych traci na overallu (jak w prawdziwym ustawieniu).</Text>
                <View style={[st.wiersz, { flexWrap: "wrap" }]}>{POZ_SZ.filter((p) => p !== pozS).map((p) => <Chip key={p} akt={dodatkowe.includes(p)} t={ETYKIETA_POZ[p]} onP={() => przelaczDodatkowa(p)} />)}</View>
                <Text style={[st.naglowek, { marginTop: 10 }]}>Lepsza noga</Text>
                <View style={[st.wiersz, { flexWrap: "wrap" }]}>{NOGI.map(([n, t]) => <Chip key={n} akt={noga === n} t={t} onP={() => setNoga(n)} />)}</View>
              </>)}

              {zak === "atrybuty" && (<>
                <Pressable onPress={() => setRealizm(!realizm)} style={[st.wiersz, { marginTop: 10, gap: 8 }]}>
                  <Text style={{ fontSize: 18 }}>{realizm ? "☑️" : "⬜"}</Text>
                  <Text style={[st.tekst, { flex: 1 }]}>Tryb realistyczny — overall do {limitOvr} (typowo w tej lidze {lo}–{hi})</Text>
                </Pressable>
                <Text style={[st.naglowek, { marginTop: 10 }]}>Styl gry (archetyp)</Text>
                <View style={[st.wiersz, { flexWrap: "wrap" }]}>
                  {ARCHETYPY[poz].map(([n, op, zm]) => (
                    <Pressable key={n} onPress={() => archetyp(zm)} style={[st.chip, { paddingVertical: 6 }]}>
                      <Text style={{ color: K.tekst, fontWeight: "800", fontSize: 12 }}>{n}</Text><Text style={[st.maly, { fontSize: 10 }]}>{op}</Text>
                    </Pressable>))}
                </View>
                <Text style={[st.naglowek, { marginTop: 10 }]}>Poziom (overall)</Text>
                <View style={[st.wiersz, { flexWrap: "wrap" }]}>
                  {[["Rezerwowy", lo - 4], ["Typowy", Math.round((lo + hi) / 2)], ["Gwiazda ligi", hi + 2], ["Wybitny", limitOvr]].map(([n, v]) => <Chip key={n as string} akt={ovr === v} t={`${n} (${v})`} onP={() => ustawOvr(v as number)} />)}
                </View>
                {(Object.keys(ATR_NAZWA) as AtrybutKlucz[]).map((k) => (
                  <View key={k} style={[st.wiersz, { marginTop: 6, gap: 8 }]}>
                    <Text style={[st.tekst, { width: 130, fontSize: 13, fontWeight: klucz.has(k as never) ? "900" : "500", color: klucz.has(k as never) ? M.akcent : K.tekst }]}>{ATR_NAZWA[k]}</Text>
                    <Pressable onPress={() => zmienAtr(k, -5)} style={[st.przyciskMaly, { paddingHorizontal: 8, paddingVertical: 2 }]}><Text style={st.przyciskMalyTekst}>−5</Text></Pressable>
                    <Pressable onPress={() => zmienAtr(k, -1)} style={[st.przyciskMaly, { paddingHorizontal: 8, paddingVertical: 2 }]}><Text style={st.przyciskMalyTekst}>−</Text></Pressable>
                    <View style={{ flex: 1, height: 10, borderRadius: 5, backgroundColor: "rgba(255,255,255,0.1)", overflow: "hidden" }}>
                      <View style={{ width: `${atr[k]}%`, height: 10, backgroundColor: atr[k] >= 75 ? K.zielony : atr[k] >= 55 ? M.akcent : K.szary }} />
                    </View>
                    <Text style={[st.tekst, { width: 26, textAlign: "right", fontWeight: "800" }]}>{atr[k]}</Text>
                    <Pressable onPress={() => zmienAtr(k, 1)} style={[st.przyciskMaly, { paddingHorizontal: 8, paddingVertical: 2 }]}><Text style={st.przyciskMalyTekst}>+</Text></Pressable>
                    <Pressable onPress={() => zmienAtr(k, 5)} style={[st.przyciskMaly, { paddingHorizontal: 8, paddingVertical: 2 }]}><Text style={st.przyciskMalyTekst}>+5</Text></Pressable>
                  </View>))}
                <Text style={[st.maly, { marginTop: 6 }]}>Pogrubione — kluczowe dla pozycji ({ETYKIETA_POZ[pozS]}). Przywództwo nie wchodzi do overallu: decyduje o kapitaństwie.</Text>
                <Pole etyk={`Potencjał (sufit rozwoju, ≥ ${ovr})`} wartosc={potencjal} onZmien={setPotencjal} numer />
                {zaMocny ? <Text style={[st.maly, { color: K.czerwony, marginTop: 6 }]}>Overall {ovr} przekracza poziom ligi — obniż atrybuty albo wyłącz tryb realistyczny.</Text> : null}
              </>)}

              {zak === "cechy" && (<>
                <Text style={[st.maly, { marginTop: 10 }]}>Wybierz do 3 zalet. Wady są opcjonalne (dodają charakteru i realizmu).</Text>
                {CECHY.map(([c, n, op]) => (
                  <Pressable key={c} onPress={() => przelaczCeche(c)} style={[st.karta, st.wiersz, { marginHorizontal: 0, marginTop: 6, paddingVertical: 8, gap: 10, borderColor: cechy.includes(c) ? (WADY.has(c) ? K.czerwony : M.akcent) : K.linia }]}>
                    <Text style={{ fontSize: 16 }}>{cechy.includes(c) ? "☑️" : "⬜"}</Text>
                    <View style={{ flex: 1 }}><Text style={[st.tekst, { fontWeight: "800" }]}>{n}</Text><Text style={st.maly}>{op}</Text></View>
                  </Pressable>))}
              </>)}

              {zak === "kontrakt" && (<>
                <Text style={[st.naglowek, { marginTop: 10 }]}>Rodzaj umowy</Text>
                <View style={[st.wiersz, { flexWrap: "wrap" }]}>
                  {([["amator", "Amator (karta zawodnika)"], ["polprofesjonalny", "Półprofesjonalny"], ["zawodowy", "Kontrakt zawodowy"]] as [KontraktTyp, string][]).map(([k, n]) => <Chip key={k} akt={kontraktTyp === k} t={n} onP={() => setKontraktTyp(k)} />)}
                </View>
                <View style={[st.wiersz, { gap: 10 }]}>
                  <View style={{ flex: 1 }}><Pole etyk="Umowa do (rok)" wartosc={kontraktDo} onZmien={setKontraktDo} numer /></View>
                  <View style={{ flex: 1 }}><Pole etyk="Pensja (zł / kolejkę)" wartosc={pensja} onZmien={setPensja} numer /></View>
                </View>
                <Text style={[st.maly, { marginTop: 6 }]}>PZPN: zawodnik niepełnoletni może podpisać kontrakt najwyżej na 3 lata, pełnoletni — na 5 lat.</Text>
              </>)}

              <Pressable style={[st.przycisk, { marginHorizontal: 0, marginTop: 18, opacity: zaMocny ? 0.5 : 1 }]} onPress={zapisz}>
                <Text style={st.przyciskTekst}>{nowy ? "✍️ Podpisz zawodnika" : "💾 Zapisz zmiany"}</Text>
              </Pressable>
              <Pressable style={[st.przyciskMaly, { marginTop: 10, alignItems: "center" }]} onPress={onClose}><Text style={st.przyciskMalyTekst}>Anuluj</Text></Pressable>
      </>)}
    </ArkuszEkranu>
  );
}
