// Edytor wyglądu zawodnika (2.0.0) — krok „Wygląd” kreatora: podgląd na żywo (portret 3D w wieku 18/25/32/38/44/50,
// zbliżenie twarzy, sylwetka 3D w stroju klubu z obrotem), gotowe ustawienia (losuj, losuj twarz, losuj ciało, podobny do rodzica),
// zakładki Głowa / Twarz / Włosy / Ciało / Detale / Sprzęt i opis wpływu budowy na grę. Wartości: wygladSchemat.ts → engine/wygladOsoby.
import { KartaKolekcjonerska } from "../KartaKolekcjonerska"; // 2.1.12: Portret w kreatorze = karta z profilu
import type { StanGry } from "../../engine/types";
import { KAT_POZ as POZ_KAT } from "../../data/pozycje";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Pressable, Text, View, useWindowDimensions } from "react-native";
import { ocenNapis, type NapisKoszulki } from "../../engine/napisKoszulki";
import { KartaNapisu } from "./KartaNapisu";
import { GETRY_360, type Api360, type Cywil360Opcje, type Rekaw360 } from "../stroj360/typy";
import { Sterowanie360, UkladPodgladu, useSzerokiKreator, wysokoscPodgladu } from "../kreator/PodgladNaZywo";
import type { Klub, PozycjaSzczegolowa, Zawodnik } from "../../engine/types";
import { kluczWygladu, ustawWygladOsoby, wplywWygladu } from "../../engine/wygladOsoby";
import { umowaButowOsoby } from "../../engine/kompletMeczowy/getry";
import { bandazOsoby, opisBandaza } from "../../engine/generatorKorkow/akcesoria"; // 2.1.14: bandaż — to samo źródło co mecz i karta // 2.1.14: jedna osobista umowa na buty (to samo źródło co mecz i karta)
import { osobaSprzetuDna } from "../../engine/generatorKorkow";
import { czynnikiFizyczne } from "../../engine/budowa";
import { Twarz } from "../Twarz";
import { Stroj360 } from "../stroj360/Stroj360";
import { kity } from "../strojeDane";
import { Zakladki } from "../komponenty";
import { CZCIONKA, K, st, web } from "../styl";
import { OPCJE_2110, tloPortretu, wyborKarty } from "../../engine/wygladDodatki"; // 2.1.10: tło i poza portretu karty
import { KOL, ODST, PROM } from "../ds/tokeny";
import { KartaWplywu, PanelPodgladu, PasekGotowych, SekcjePol, Suwak, stlSekcji, useHistoria } from "../kreator/Ramka"; // wspólna rama kreatorów (zawodnik i klub)
import { szablonyWygladu, zapiszSzablon, usunSzablon, wczytajSzablon, type SzablonWygladu } from "./szablonyWygladu";
import { PrzyciskSkanera } from "../skaner/PrzyciskSkanera"; // łatka 1.17.1: skaner twarzy (wspólny dla 3 kreatorów)
import { POLA_WYGLADU, ZAKLADKI_WYGLADU, gotoweUstawienie, tylkoZmiany, wartoscTekst, type GotoweUstawienie, type PoleWygladu, type ZakladkaWygladu } from "./wygladSchemat";

export const WIEKI_PODGLADU = [18, 25, 32, 38, 44, 50];
/** 2.1.12: oś podglądu wieku zaczyna się od obecnego wieku postaci (15-latek: „15 l.”, nie „18 l.”). */
export const wiekiPodgladu = (wiekStart: number): number[] => [Math.round(wiekStart), ...WIEKI_PODGLADU.filter((w) => w > Math.round(wiekStart))];

export interface PropsEdytora {
  dna: number; imie: string; nazwisko: string; pozS: PozycjaSzczegolowa; wiekStart: number;
  wzrost: number; setWzrost: (w: number) => void; wzrostMin: number; wzrostMax: number;
  klub: Klub | null; jersey: string; dodatek?: string;
  v: Record<string, number>; setV: (v: Record<string, number>) => void; baza: Record<string, number>;
  /** zakładka startowa (testy/zrzuty) */ zakladka?: ZakladkaWygladu;
  /** łatka 1.12: napis na koszulce (karta w zakładce „Sprzęt”) i poziom ligi klubu (przepisy szczebla) */
  napis?: NapisKoszulki; setNapis?: (n: NapisKoszulki) => void; poziom?: number;
  /** 2.1.12: świat gry i numer — tryb „Portret” pokazuje wspólną kartę zawodnika (KartaKolekcjonerska, jak na profilu) */
  swiat?: StanGry | null; numer?: number;
  /** łatka 1.12 — kreator menedżera (ta sama rama): postać w ubraniu cywilnym, własna oś wieku, zakładka zamiast „Sprzętu” */
  cywil?: Cywil360Opcje; wieki?: number[]; zakladkaDodatkowa?: { et: string; tresc: ReactNode }; rolaTwarzy?: "trener";
}
const REKAW_360: Rekaw360[] = ["auto", "krotki", "dlugi", "termo"];

const POLA_BEZ_BRAMKARZA = POLA_WYGLADU.filter((x) => !x.tylkoBramkarz); // P21: rękawice bramkarskie tylko u bramkarza

export function EdytorWygladu(p: PropsEdytora) {
  const [zak, setZak] = useState<ZakladkaWygladu | "ekstra">(p.zakladka ?? "glowa");
  const wieki = p.wieki ?? wiekiPodgladu(p.wiekStart);
  const [wiekP, setWiekP] = useState(wieki[0]);
  const zakladki: [ZakladkaWygladu | "ekstra", string][] = p.zakladkaDodatkowa ? [...ZAKLADKI_WYGLADU.filter(([z]) => z !== "sprzet"), ["ekstra", p.zakladkaDodatkowa.et]] : ZAKLADKI_WYGLADU;
  const [widok, setWidok] = useState<"twarz" | "zblizenie" | "sylwetka">("sylwetka");
  const [api, setApi] = useState<Api360 | null>(null);
  const okno = useWindowDimensions(); const szeroki = useSzerokiKreator();
  const [ziarno, setZiarno] = useState(1);
  const [wer, setWer] = useState(0);
  const czas = useRef<ReturnType<typeof setTimeout> | null>(null);
  const v = p.v;
  // 2.1.10: porównanie przed/po — wygląd z chwili otwarcia kreatora (przełącznik nad podglądem)
  const start = useRef(p.v); const [przed, setPrzed] = useState(false);
  const zmieniony = JSON.stringify(tylkoZmiany(v, p.baza).v) !== JSON.stringify(tylkoZmiany(start.current, p.baza).v);
  // podgląd na żywo: rejestr wyglądu (wspólny moduł) po krótkiej przerwie w przesuwaniu suwaka
  useEffect(() => {
    if (czas.current) clearTimeout(czas.current);
    czas.current = setTimeout(() => { ustawWygladOsoby(p.dna, tylkoZmiany(przed ? start.current : v, p.baza)); setWer((x) => x + 1); }, 60); // krótka przerwa: suwak nie buduje postaci co klatkę, a zmiana jest widoczna od razu
    return () => { if (czas.current) clearTimeout(czas.current); };
  }, [v, p.dna, p.baza, przed]);
  useEffect(() => () => { if (przed) ustawWygladOsoby(p.dna, tylkoZmiany(v, p.baza)); }, [przed]); // eslint-disable-line react-hooks/exhaustive-deps -- wyjście z „przed” zawsze wraca do bieżącego wyglądu
  const ustawP = (x: Record<string, number>) => { setPrzed(false); p.setV(x); };
  const hist = useHistoria(v, ustawP);
  const [szablony, setSzablony] = useState<SzablonWygladu[]>(() => szablonyWygladu());
  const ustaw = (id: string, x: number) => hist.ustaw({ ...v, [id]: x });
  const preset = (r: GotoweUstawienie) => { const n = ziarno + 1; setZiarno(n); hist.ustaw(gotoweUstawienie(r, p.dna, v, n, p.wzrost)); };
  const bramkarz = p.pozS === "BR";
  const wplyw = useMemo(() => wplywWygladu(tylkoZmiany(v, p.baza), bramkarz), [v, p.baza, bramkarz]);
  const waga = v.waga ?? 75, bmi = waga / (p.wzrost / 100) ** 2;
  const cz = czynnikiFizyczne({ wzrost: p.wzrost, waga, bmi }, bramkarz);
  const kw = kluczWygladu(p.dna) + "|" + wer;
  const rola = p.rolaTwarzy ?? (wiekP < 19 ? "junior" : "zawodnik");
  const zawodnik3d = useMemo(() => ({
    id: osobaSprzetuDna(p.dna)?.id ?? `kz-podglad-${p.dna}`, imie: p.imie || "Jan", nazwisko: p.nazwisko || "Nowak", dna: p.dna, wiek: wiekP, wzrost: p.wzrost, waga, wagaMeczowa: waga,
    poz: bramkarz ? "BR" : POZ_KAT[p.pozS] ?? "POM", pozS: p.pozS, numer: p.numer || 9, umiej: 30, potencjal: 50, atrybuty: {}, kariera: [], kontuzja: 0, forma: 0, kondycja: 100, morale: 70, klubId: p.klub?.id ?? null, wyglad: tylkoZmiany(v, p.baza),
  }) as unknown as Zawodnik, [p.dna, p.imie, p.nazwisko, wiekP, p.wzrost, waga, bramkarz, p.pozS, p.klub, kw, p.numer]); // eslint-disable-line react-hooks/exhaustive-deps
  // 2.1.14: umowa na buty postaci z podglądu (ten sam id co sylwetka 3D) — marka butów = marka skarpet, frotek i opaski
  const umowa = useMemo(() => { try { return umowaButowOsoby({ id: zawodnik3d.id, dna: p.dna, wiek: wiekP, bramkarz, poziom: p.poziom }); } catch { return null; } }, [zawodnik3d, p.dna, wiekP, bramkarz, p.poziom]);
  const ocena = useMemo(() => ocenNapis({ imie: p.imie || "Jan", nazwisko: p.nazwisko || "Nowak" }, p.napis, p.poziom ?? 6), [p.imie, p.nazwisko, p.napis, p.poziom]);
  const napisPlecy = ocena.dozwolony ? ocena.naKoszulce : (p.nazwisko || "NOWAK").toLocaleUpperCase("pl");
  // po zmianie napisu scena pokazuje plecy (napis nad numerem)
  const pierwszyNapis = useRef(true);
  useEffect(() => { if (pierwszyNapis.current) { pierwszyNapis.current = false; return; } api?.pokaz("plecy"); }, [napisPlecy]); // eslint-disable-line react-hooks/exhaustive-deps
  const komplety = useMemo(() => {
    if (!p.klub) return [{ etykieta: "Strój", kit: { baza: p.jersey, dodatek: p.dodatek ?? "#ffffff", wzor: "jednolity" } }];
    const k = kity(p.klub); const kit = (bramkarz ? k.bramkarz[0] : k.pole[0]) ?? { baza: p.jersey, dodatek: "#fff", wzor: "jednolity" };
    return [{ etykieta: bramkarz ? "Bramkarski" : "Domowy", kit, bramkarz }];
  }, [p.klub, bramkarz, p.jersey, p.dodatek]);

  const wys3d = wysokoscPodgladu(okno.width, okno.height, szeroki);
  const szer3d = szeroki ? 360 : Math.min(okno.width - 24, 420);
  const podglad = (
    <View style={{ alignItems: "center", paddingTop: 6 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 6, marginBottom: 4 }}>
        {([["sylwetka", "Postać 3D"], ["twarz", "Portret"], ["zblizenie", "Twarz z bliska"]] as const).map(([w, t]) => (
          <Pressable key={w} onPress={() => setWidok(w)} accessibilityRole="button" accessibilityState={{ selected: widok === w }} accessibilityLabel={`Podgląd: ${t}`}
            style={{ paddingVertical: 4, paddingHorizontal: 10, borderRadius: 14, borderWidth: 1, borderColor: widok === w ? K.akcent : K.linia, backgroundColor: widok === w ? "rgba(255,206,71,0.16)" : "transparent" }}>
            <Text style={{ color: widok === w ? K.akcent : K.szary, fontSize: 12, fontWeight: "800", fontFamily: CZCIONKA }}>{t}</Text>
          </Pressable>
        ))}
        <Pressable onPress={() => setPrzed((x) => !x)} disabled={!zmieniony && !przed} accessibilityRole="switch" accessibilityState={{ checked: przed, disabled: !zmieniony && !przed }} accessibilityLabel="Porównaj wygląd przed zmianami i po"
          style={{ paddingVertical: 4, paddingHorizontal: 10, borderRadius: 14, borderWidth: 1, borderColor: przed ? "#5aa9ff" : K.linia, backgroundColor: przed ? "rgba(90,169,255,0.18)" : "transparent", opacity: !zmieniony && !przed ? 0.45 : 1 }}>
          <Text style={{ color: przed ? "#9ccaff" : K.szary, fontSize: 12, fontWeight: "800", fontFamily: CZCIONKA }}>{przed ? "◀ Przed · pokaż po" : "⇆ Przed / po"}</Text>
        </Pressable>
      </View>
      {przed ? <Text style={{ color: "#9ccaff", fontSize: 11.5, fontWeight: "900", letterSpacing: 1, fontFamily: CZCIONKA, marginBottom: 2 }}>PRZED ZMIANAMI</Text> : null}
      {widok === "sylwetka" ? (
        <View style={{ width: "100%", alignItems: "center" }}>
          {/* jedna scena przez cały kreator: zmiana wyglądu = nowy klucz `odswiez`, bez ponownego montowania */}
          <Stroj360 komplety={komplety} zawodnik={zawodnik3d} numer={9} nazwisko={napisPlecy} szer={szer3d} wys={wys3d} tryb="postac" podglad cywil={p.cywil}
            odswiez={`${kw}|${wiekP}|${p.wzrost}`} getry={GETRY_360[v.getry ?? 0] ?? "auto"} rekaw={REKAW_360[v.rekaw ?? 0] ?? "auto"} onApi={setApi} />
          <Sterowanie360 api={api} />
        </View>
      ) : widok === "twarz" && p.swiat ? (
        // 2.1.12: portret = ta sama karta zawodnika co na profilu (twarz, nazwisko, numer, pozycja, statystyki) — bez pustego prostokąta
        <View style={{ height: wys3d, justifyContent: "center", alignItems: "center" }}>
          <KartaKolekcjonerska key={`${kw}|${wiekP}`} zawodnik={zawodnik3d} s={p.swiat} szerokosc={Math.max(120, Math.min(200, Math.round((wys3d - 12) / 1.42)))} />
        </View>
      ) : (
        <View style={[{ height: wys3d, justifyContent: "center", alignItems: "center" }, widok === "twarz" && v.kartaTlo != null ? { borderRadius: 18, paddingHorizontal: 18, backgroundColor: tloPortretu(OPCJE_2110.kartaTlo[Math.round(v.kartaTlo)] ?? "barwy", p.jersey).kolor } : null, widok === "twarz" && v.kartaTlo != null ? web({ backgroundImage: tloPortretu(OPCJE_2110.kartaTlo[Math.round(v.kartaTlo)] ?? "barwy", p.jersey).gradient }) : null]}>
          <Twarz key={`${kw}|${wiekP}|${widok}`} nastroj={widok === "twarz" ? wyborKarty(p.dna).nastroj ?? undefined : undefined} seed={`kz${p.dna}`} dna={p.dna} rola={rola} wiek={wiekP} rozmiar={widok === "zblizenie" ? Math.min(230, wys3d - 10) : Math.min(150, wys3d - 10)} jersey={p.jersey} dodatek={p.dodatek} bezRamki={widok === "zblizenie"} />
        </View>
      )}
    </View>
  );
  return (
    <UkladPodgladu podglad={podglad}>
      {/* ——— oś czasu: starzenie (ten sam generator co u wszystkich postaci) ——— */}
      <PanelPodgladu widoki={[]} widok={widok} setWidok={setWidok}
        os={wieki} osEt={(w) => `${w} l.`} osA11y={(w) => `Wiek ${w} lat`} punkt={wiekP} setPunkt={setWiekP}
        opis="Starzenie liczy ten sam generator co u wszystkich postaci — siwienie, zakola i zmarszczki według genów z zakładki Włosy i Twarz. Przeciągnij postać, by obrócić; szczypanie / kółko — przybliżenie.">
        <Text style={[st.maly, { textAlign: "center" }]}>Wiek na podglądzie</Text>
      </PanelPodgladu>
      {/* ——— łatka 1.17.1: skaner twarzy z selfie (wynik = suwaki poniżej, do ręcznej korekty) ——— */}
      <PrzyciskSkanera dna={p.dna} wiek={p.wiekStart} rola={p.rolaTwarzy ?? (p.wiekStart < 19 ? "junior" : "zawodnik")} v={v} baza={p.baza} onZastosuj={(n) => hist.ustaw(n)} />
      {/* ——— gotowe ustawienia ——— */}
      <PasekGotowych przyciski={(p.zakladkaDodatkowa ? [["losuj", "🎲 Losuj"], ["twarz", "🙂 Losuj twarz"], ["cialo", "💪 Losuj ciało"], ["rodzic", "👨‍👦 Podobny do rodzica"]] : [["losuj", "🎲 Losuj"], ["twarz", "🙂 Losuj twarz"], ["cialo", "💪 Losuj ciało"], ["rodzic", "👨‍👦 Podobny do rodzica"], ["sprzet", "🎒 Losuj sprzęt"]]) as readonly (readonly [GotoweUstawienie, string])[]} na={preset}
        cofnij={hist.cofnij} mozeCofnac={hist.moze} reset={() => hist.ustaw({ ...p.baza })} resetEt="↺ Z DNA" resetA11y="Przywróć wygląd z DNA" />
      {/* ——— P21: moje szablony wyglądu (zapis lokalny, do 5; wczytanie przez historię — cofnij działa) ——— */}
      <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 6, marginHorizontal: ODST.m, marginTop: 6 }}>
        <Pressable onPress={() => setSzablony(zapiszSzablon(v))} accessibilityRole="button" accessibilityLabel="Zapisz jako szablon" style={[st.przyciskMaly, { marginBottom: 0 }]}><Text style={[st.przyciskMalyTekst, { fontSize: 13 }]}>💾 Zapisz jako szablon</Text></Pressable>
        {szablony.map((sz, i) => (
          <View key={`${sz.kiedy}-${i}`} style={{ flexDirection: "row", gap: 2 }}>
            <Pressable onPress={() => hist.ustaw(wczytajSzablon(v, sz))} accessibilityRole="button" accessibilityLabel={`Wczytaj szablon ${sz.nazwa}`} style={[st.przyciskMaly, { marginBottom: 0 }]}><Text style={[st.przyciskMalyTekst, { fontSize: 12 }]}>📂 Wczytaj: {sz.nazwa}</Text></Pressable>
            <Pressable onPress={() => setSzablony(usunSzablon(i))} accessibilityRole="button" accessibilityLabel={`Usuń szablon ${sz.nazwa}`} style={[st.przyciskMaly, { marginBottom: 0, paddingHorizontal: 8 }]}><Text style={[st.przyciskMalyTekst, { fontSize: 12 }]}>✕</Text></Pressable>
          </View>
        ))}
      </View>
      {/* ——— zakładki ——— */}
      <Zakladki opcje={zakladki} wartosc={zak} na={setZak} />
      {zak === "ekstra" ? p.zakladkaDodatkowa?.tresc : null}
      {zak === "cialo" ? (
        <View style={[st.karta, { marginTop: ODST.s }]}>
          <Text style={stlS.sek}>Wzrost</Text>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Suwak p={{ id: "wzrost", zak: "cialo", sek: "", et: "Wzrost", min: p.wzrostMin, max: p.wzrostMax, krok: 1 }} v={p.wzrost} na={(x) => p.setWzrost(Math.round(x))} />
          </View>
          <Text style={[st.maly, { textAlign: "right" }]}>{p.wzrost} cm · BMI {bmi.toFixed(1).replace(".", ",")}</Text>
        </View>
      ) : null}
      {zak === "sprzet" && p.setNapis ? <KartaNapisu napis={p.napis} setNapis={p.setNapis} ocena={ocena} /> : null}
      {zak === "sprzet" ? <KartaWplywu tytul="Bandaż na rękach" linie={[(() => { try { return opisBandaza(bandazOsoby({ id: zawodnik3d.id, dna: p.dna, bramkarz })); } catch { return "brak"; } })()]} stopka="Taśma elastyczna bez marki: z nawyku biała, cielista albo czarna, wybrana tutaj — w kolorze koszulki termo. Bramkarz — pod rękawicą." /> : null}
      {zak === "sprzet" ? <KartaWplywu tytul="Umowa na buty" linie={umowa?.linie ?? []} stopka="Jedna osobista umowa: buty, skarpety antypoślizgowe, frotki i opaska na włosy noszą tę samą markę — nie markę producenta strojów klubu. Zmiana butów zmienia markę wszystkich." /> : null}
      <SekcjePol pola={bramkarz ? POLA_WYGLADU : POLA_BEZ_BRAMKARZA} zak={zak as ZakladkaWygladu} v={v} baza={p.baza} ustaw={ustaw} tekst={(pole, x) => wartoscTekst(pole as PoleWygladu, x)} />
      {zak === "cialo" ? (
        <KartaWplywu tytul="Wpływ budowy na grę (łagodny)" linie={wplyw.opisy}
          glowny={`Gra głową ${cz.powietrze >= 0.3 ? "lepsza" : cz.powietrze <= -0.3 ? "słabsza" : "przeciętna"} · starcia ${cz.starcia >= 0.3 ? "mocniejsze" : cz.starcia <= -0.3 ? "słabsze" : "przeciętne"} · zwrotność ${cz.zwrotnosc >= 0.3 ? "większa" : cz.zwrotnosc <= -0.3 ? "mniejsza" : "przeciętna"}${cz.wytrzymalosc <= -0.3 ? " · szybciej się męczysz" : ""}${bramkarz ? ` · zasięg ${cz.zasieg >= 0.3 ? "duży" : cz.zasieg <= -0.3 ? "mały" : "przeciętny"}` : ""}.`}
          stopka="Wzrost i waga działają w meczu przez ten sam silnik co u każdego piłkarza; proporcje dają najwyżej ±2 punkty atrybutów na starcie." />
      ) : null}
    </UkladPodgladu>
  );
}

const stlS = { sek: stlSekcji };
export { PROM };
