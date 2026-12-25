// OPRAWA STADIONU MECZU (łatka 1.11) — czysta logika, bez three.js: co z „ubrania” obiektu stoi na tym meczu, wg rozgrywek,
// fazy i realizacji. Jedno źródło dla sceny 3D (ui/three/oprawaStadionu3d.ts) w OBU karierach (menedżer i zawodnik oglądają
// ten sam mecz) i dla testera (scripts/latka111/tester.ts).
//
// Elementy (realia — tylko w komentarzu, w grze bez źródeł):
//   • tablica centralna rozgrywek 6 × 1 m w 1. rzędzie reklam, naprzeciw kamery głównej, NIGDY na LED — Betclic 1.–3. Liga
//     (podręcznik marketingowy lig PZPN) i STS Puchar Polski do 1/2 finału (dalej stadion „czysty”);
//   • łuk wejściowy przed tunelem (drużyny i sędziowie przechodzą pod nim, zdejmowany po wyjściu) — 1. Liga, 2. Liga w meczu
//     TV, turnieje finałowe kadr (ściana/brama z identyfikacją turnieju); Ekstraklasa i UEFA łuku nie stosują;
//   • ekspozytor (postument) z oficjalną piłką przy wyjściu — Ekstraklasa, 1.–3. Liga, STS PP w meczu TV, UEFA, kadry;
//     w finałach i superpucharach na postumencie stoi trofeum;
//   • okrągły baner na kole środkowym (falowany przy wyjściu) — Ekstraklasa, 1./2. Liga TV, STS PP i Superpuchar w TV,
//     UEFA od play-off (LM gwiazdy, LE i LK fala), mecze kadr;
//   • flagi na masztach: UEFA — flaga organizatora i „RESPECT” na KAŻDYM meczu, flaga rozgrywek od play-off; FIFA i
//     konfederacje — flaga organizatora i „FAIR PLAY”; wszystkie flagi rysowane w grze (napis + barwy), bez logotypów;
//   • owijki czół trybun w barwach rozgrywek — stadion „czysty” UEFA, turnieje kadr, finał STS PP;
//   • kubiki 3D za chorągiewkami po stronie kamery — 1. Liga i 2. Liga w meczu TV;
//   • akredytacje na smyczy u sztabu przy ławce — UEFA (każda faza) i mecze kadr;
//   • czas LED w doliczonym czasie obu połów należy do ligi (Ekstraklasa, 1.–3. Liga z LED);
//   • niższe ligi: tylko bandy/banery klubowe (planBandTV), puchary ZPN — w finałach stół z trofeum i baner związku.
// Stadion „czysty” decyduje engine/reklamyStadionu (generatorReklamStroju.zasady) — tu tylko z niego korzystamy.
import type { Realizacja, TozsamoscRozgrywek } from "../realizmMeczu/oprawaRozgrywek/typy";
import { szczebelLigi, type Szczebel } from "../obsadaSedziowska";

/** Poziom jakości obrazu (auto-jakość 1.8: 0–3) w nazwach z ustawień: 0 niski, 1–2 średni, 3 wysoki. */
export type PoziomJakosci = "niski" | "sredni" | "wysoki";
export const poziomJakosci = (j: number): PoziomJakosci => (j <= 0 ? "niski" : j >= 3 ? "wysoki" : "sredni");

/** Skala oprawy TV: od pełnej realizacji (Ekstraklasa, UEFA, kadry) do nagrania telefonem w klasach A–C. */
export type SkalaTV = "pelna" | "transmisja" | "regionalna" | "lokalna" | "amatorska";
export const SKALA_TV: Record<Realizacja, SkalaTV> = { tv: "pelna", tv_lekka: "transmisja", stream_zpn: "regionalna", stream_klub: "lokalna", telefon: "amatorska" };
export const KOLEJNOSC_SKALI: SkalaTV[] = ["pelna", "transmisja", "regionalna", "lokalna", "amatorska"];
export const NAZWA_SKALI: Record<SkalaTV, string> = { pelna: "pełna realizacja TV", transmisja: "transmisja nadawcy", regionalna: "stream związku", lokalna: "lokalna transmisja klubu", amatorska: "nagranie z trybuny" };

/** Plansza (napis + barwy) — 1.11.2: z oryginalnym logo ROZGRYWEK (to samo co belka TV i naszywki; nigdy logo stacji TV). */
export interface PlanszaOprawy { tekst: string; pod?: string; tlo: string; akcent: string; /** rysuj logo rozgrywek obok napisu */ logo?: boolean;
  /** flaga państwowa reprezentacji (nazwa kraju) — UI rysuje prawdziwą flagę (data/reprezentacje-zagraniczne/flagi, domena publiczna) */ kraj?: string }
/** Logo rozgrywek do oprawy: plik emblematu (assets/ligi) albo obraz wektorowy edycji (kadry); UI zamienia na obraz. */
export interface LogoOprawy { plik?: string; uri?: string; nazwa?: string; poziom?: number }
/** Krok ceremonii przedmeczowej (kolejność wg realiów rozgrywek). */
export type KrokCeremonii = "wyjscie" | "hymnRozgrywek" | "hymnyNarodowe" | "hymnPanstwowy" | "powitanie" | "zdjecia" | "losowanie" | "minutaCiszy";

export interface PlanOprawyStadionu {
  klucz: string;
  szczebel: Szczebel | null;
  skalaTV: SkalaTV;
  czysty: boolean;
  /** bandy LED na tym meczu (z planu band) */ led: boolean;
  /** w doliczonym czasie LED pokazuje planszę ligi */ ledDoliczonyLigi: boolean;
  tablicaCentralna: PlanszaOprawy | null;
  luk: PlanszaOprawy | null;
  postument: { co: "pilka" | "trofeum"; plansza: PlanszaOprawy } | null;
  koloSrodkowe: (PlanszaOprawy & { wzor: "gwiazdy" | "fala" | "logo" }) | null;
  flagi: PlanszaOprawy[];
  owijki: PlanszaOprawy | null;
  kubiki: PlanszaOprawy | null;
  akredytacje: { kolor: string; napis: string } | null;
  /** stół z trofeum i medalami przy linii (finały pucharów ZPN, superpuchary ZPN) */ stolTrofeum: boolean;
  /** baner związku na ogrodzeniu (finały pucharów ZPN) */ banerZwiazku: PlanszaOprawy | null;
  hymn: "narodowe" | "rozgrywek" | "brak";
  /** 1.11.2: logo rozgrywek na nośnikach (łuk, tablica, koło, owijki, postument) */ logo: LogoOprawy | null;
  /** 1.11.2: kolejność ceremonii przedmeczowej */ ceremonia: KrokCeremonii[];
  /** 1.11.2: hymn rozgrywek odtwarzany przy wyjściu (zdarzenie dźwiękowe) — nazwa po polsku, bez nagrań spoza gry */ hymnRozgrywek?: string;
}

export interface WejscieOprawyStadionu {
  /** tożsamość rozgrywek meczu (oprawaRozgrywek) — z realizacją, gdy znana */
  t: Pick<TozsamoscRozgrywek, "klucz" | "rodzaj" | "krotka" | "znak" | "organizator" | "paleta" | "uroczystosc" | "poziom"> & Partial<Pick<TozsamoscRozgrywek, "nazwaStadion" | "plikLogo" | "logoObraz" | "logo" | "kadra">> & { realizacja?: Realizacja };
  /** stadion „czysty” wg engine/reklamyStadionu */ czysty: boolean;
  /** bandy LED wg planu band */ led: boolean;
  /** mecz reprezentacji: kraje gospodarza i gościa (flagi państwowe na masztach) */ kraje?: [string, string];
}

/** Faza UEFA z klucza („LM:ligowa”). */
function fazaUefa(klucz: string): string { return klucz.split(":")[1] ?? ""; }

/** Realizacja typowa dla rozgrywek, gdy mecz jej nie podał (katalog, tester) — te same reguły co realizacjaMeczu. */
export function realizacjaTypowa(t: WejscieOprawyStadionu["t"]): Realizacja {
  switch (t.rodzaj) {
    case "uefa": case "superpuchar": case "reprezentacja": return "tv";
    case "pucharPolski": { const k = t.klucz.slice(3); return k === "wstepna" ? "stream_zpn" : k === "1/32" ? "tv_lekka" : "tv"; }
    case "superpucharZPN": return "stream_zpn";
    case "pucharZPN": return t.uroczystosc >= 2 ? "stream_zpn" : t.poziom <= 5 ? "stream_klub" : "telefon";
    case "pucharOkregowy": return t.poziom <= 5 ? "stream_klub" : "telefon";
    case "sparing": return t.poziom <= 3 ? "stream_klub" : "telefon";
    default: {
      const sz = szczebelRozgrywek(t);
      if (sz === "ekstraklasa") return "tv";
      if (sz === "1liga" || sz === "2liga") return "tv_lekka";
      if (sz === "3liga" || sz === "4liga") return "stream_klub";
      if (sz === "5liga" || sz === "okregowa") return "stream_klub";
      return "telefon";
    }
  }
}

/** Szczebel ligi rozgrywek (null — puchar, UEFA, kadry). */
export function szczebelRozgrywek(t: Pick<TozsamoscRozgrywek, "klucz" | "rodzaj" | "poziom">): Szczebel | null {
  if (t.rodzaj !== "liga" && t.rodzaj !== "baraz") return null;
  return szczebelLigi(t.klucz.replace(/^(liga|baraz):/, "").replace(/@.*$/, ""), t.poziom);
}

/** Nazwa rozgrywek na nośnikach stadionu — 1.11.2: PEŁNA oficjalna nazwa z partnerem tytularnym, jak w rzeczywistości
 *  („PKO BP EKSTRAKLASA”, „BETCLIC 1. LIGA”, „STS PUCHAR POLSKI”; zgłoszenie gracza do oprawy 1.11). */
export function nazwaNaStadion(t: Pick<TozsamoscRozgrywek, "krotka"> & Partial<Pick<TozsamoscRozgrywek, "nazwaStadion">>): string {
  return t.nazwaStadion ?? t.krotka;
}

/** Hymn rozgrywek przy wyjściu drużyn (UEFA od play-off; turnieje i mecze o punkty kadr — hymn organizatora). */
function hymnRozgrywek(t: WejscieOprawyStadionu["t"], uefaPelna: boolean): string | undefined {
  // Superpuchar UEFA (P3): brak oficjalnego źródła o hymnie tego meczu — bez hymnu rozgrywek (luka: docs/LUKI_P3.txt)
  if (t.rodzaj === "uefa" && t.klucz.startsWith("SUP")) return undefined;
  if (t.rodzaj === "uefa" && uefaPelna) return t.klucz.startsWith("LM") ? "hymn Ligi Mistrzów" : t.klucz.startsWith("LE") ? "hymn Ligi Europy" : "hymn Ligi Konferencji";
  if (t.rodzaj === "reprezentacja" && t.kadra && t.kadra.repr !== "towarzyski") return t.organizator === "FIFA" ? "hymn FIFA" : t.organizator === "UEFA" ? (t.kadra.repr.startsWith("ligaNarodow") ? "hymn Ligi Narodów" : "hymn UEFA") : undefined; // pozostałe konfederacje: brak źródła — bez hymnu
  return undefined;
}

const TURNIEJ_KADR = (t: WejscieOprawyStadionu["t"]) => t.rodzaj === "reprezentacja" && t.uroczystosc >= 2;

/** Plan oprawy stadionu na mecz. Deterministyczny: zależy tylko od rozgrywek, fazy, realizacji i planu band. */
export function planOprawyStadionu(w: WejscieOprawyStadionu): PlanOprawyStadionu {
  const { t, czysty, led } = w;
  const r = t.realizacja ?? realizacjaTypowa(t);
  const sz = szczebelRozgrywek(t);
  const P = t.paleta;
  const maLogo = !!(t.logoObraz || t.plikLogo || t.logo);
  const pl = (tekst: string, pod?: string, odwr = false): PlanszaOprawy => ({ tekst, pod, tlo: odwr ? P.akcent : P.tlo, akcent: odwr ? P.tlo : P.akcent, logo: maLogo });
  const nazwa = nazwaNaStadion(t);
  const tv = r === "tv" || r === "tv_lekka";
  const uefa = t.rodzaj === "uefa", kadra = t.rodzaj === "reprezentacja";
  const fU = uefa ? fazaUefa(t.klucz) : "";
  const uefaPelna = uefa && fU !== "eliminacje"; // od play-off: koło, flaga rozgrywek, hymn rozgrywek
  const ppRunda = t.rodzaj === "pucharPolski" ? t.klucz.slice(3) : "";
  const finalPP = ppRunda === "final";
  const supUefa = uefa && fU === "superpuchar"; // P3: Superpuchar UEFA — jeden mecz o trofeum, stadion czysty
  const finalUefa = uefa && (fU === "final" || supUefa);
  const finalKadr = kadra && t.uroczystosc >= 3;
  const ligaCentr = sz === "1liga" || sz === "2liga" || sz === "3liga";

  const tablicaCentralna = czysty ? null
    : ligaCentr ? pl(nazwa, t.znak)
    : t.rodzaj === "pucharPolski" && ppRunda !== "final" ? pl(nazwa, t.znak)
    : null;
  const luk = (sz === "1liga" || (sz === "2liga" && tv)) ? pl(nazwa, t.znak) : TURNIEJ_KADR(t) ? pl(nazwa, t.znak) : null;
  const trofeum = finalPP || finalUefa || finalKadr || t.rodzaj === "superpuchar";
  const postument = (sz === "ekstraklasa" || ligaCentr || (t.rodzaj === "pucharPolski" && tv) || t.rodzaj === "superpuchar" || uefa || kadra)
    ? { co: trofeum ? "trofeum" as const : "pilka" as const, plansza: pl(nazwa, t.znak) } : null;
  const kolo = sz === "ekstraklasa" || sz === "1liga" || (sz === "2liga" && tv) || (t.rodzaj === "pucharPolski" && r === "tv") || t.rodzaj === "superpuchar" || uefaPelna || kadra;
  const wzor = supUefa ? "logo" as const : uefa ? (t.klucz.startsWith("LM") ? "gwiazdy" as const : "fala" as const) : "logo" as const;
  const flagi: PlanszaOprawy[] = [];
  if (uefa) { flagi.push({ tekst: "UEFA", tlo: "#0b1f4b", akcent: "#ffffff" }, { tekst: "RESPECT", tlo: "#ffffff", akcent: "#0b1f4b" }); if (uefaPelna) flagi.push(pl(nazwa, t.znak)); }
  // sesja 7: mecz towarzyski kadr organizuje związek gospodarza (nie UEFA/FIFA) — bez flag organizatora i „RESPECT”/„FAIR PLAY”
  else if (kadra && (t.kadra?.repr === "towarzyski" || t.klucz.startsWith("repr:towarzyski:"))) { /* bez flag rozgrywek */ }
  // UEFA (eliminacje, Liga Narodów, EURO): Regulamin Ligi Narodów UEFA 2026/27 art. 50.01 — na KAŻDYM meczu flagi UEFA, FIFA,
  // rozgrywek i Respect oraz flagi państwowe obu drużyn (https://documents.uefa.com/r/Regulations-of-the-UEFA-Nations-League-2026/27/Article-50-Match-protocol-Online)
  else if (kadra && (t.organizator || "UEFA") === "UEFA") {
    flagi.push({ tekst: "UEFA", tlo: "#0b1f4b", akcent: "#ffffff" }, { tekst: "FIFA", tlo: "#1d3f8f", akcent: "#ffffff" }, pl(nazwa, t.znak), { tekst: "RESPECT", tlo: "#ffffff", akcent: "#0b1f4b" });
    for (const k of w.kraje ?? []) flagi.push({ tekst: k.toUpperCase(), tlo: "#ffffff", akcent: "#0b1f4b", kraj: k });
  }
  else if (kadra) { const org = t.organizator || "UEFA"; flagi.push({ tekst: org.toUpperCase(), tlo: org === "FIFA" ? "#1d3f8f" : "#0b1f4b", akcent: "#ffffff" }, { tekst: org === "UEFA" ? "RESPECT" : "FAIR PLAY", tlo: "#ffffff", akcent: "#0b1f4b" }, pl(nazwa, t.znak)); }
  const owijki = (czysty && uefa) || TURNIEJ_KADR(t) || finalPP ? pl(nazwa, t.znak) : null;
  const kubiki = sz === "1liga" || (sz === "2liga" && tv) ? pl(nazwa) : null;
  // sesja 7 (2.1.26): mecz towarzyski kadr — akredytacje wydaje związek gospodarza, nie UEFA/FIFA (jak flagi wyżej): PZPN u siebie,
  // za granicą nazwa kraju gospodarza (skrótów obcych związków gra nie ma — nie zmyślamy)
  const towarzyskiKadr = kadra && (t.kadra?.repr === "towarzyski" || t.klucz.startsWith("repr:towarzyski:"));
  const akredytacje = uefa || kadra ? { kolor: uefa ? "#0b1f4b" : t.organizator === "FIFA" && !(towarzyskiKadr && w.kraje) ? "#1d3f8f" : P.tlo,
    napis: uefa ? "UEFA" : towarzyskiKadr && w.kraje ? (w.kraje[0] === "Polska" ? "PZPN" : w.kraje[0].toUpperCase()) : (t.organizator || "UEFA").toUpperCase() } : null;
  const finalZpn = (t.rodzaj === "pucharZPN" && t.uroczystosc >= 2) || t.rodzaj === "superpucharZPN";
  const hR = hymnRozgrywek(t, uefaPelna);
  // ceremonia (kolejność jak w realiach): wyjście → hymn rozgrywek (UEFA/kadry) → hymny narodowe (kadry) / hymn państwowy (finał
  // STS PP) → powitanie → zdjęcia drużyn (mecze z oprawą TV) → losowanie stron
  const ceremonia: KrokCeremonii[] = ["wyjscie"];
  if (hR) ceremonia.push("hymnRozgrywek");
  if (kadra) ceremonia.push("hymnyNarodowe"); else if (finalPP) ceremonia.push("hymnPanstwowy");
  ceremonia.push("powitanie"); if (tv) ceremonia.push("zdjecia"); ceremonia.push("losowanie");
  // logo rozgrywek: emblemat (assets/ligi) albo logo edycji (kadry); niższe ligi — tylko gdy rozgrywki mają nośniki
  const logo: LogoOprawy | null = t.logoObraz ? { uri: t.logoObraz.uri } : t.plikLogo || t.logo ? { plik: t.plikLogo, nazwa: t.logo?.nazwa, poziom: t.logo?.poziom } : null;
  return {
    logo, ceremonia, hymnRozgrywek: hR,
    klucz: t.klucz, szczebel: sz, skalaTV: SKALA_TV[r], czysty, led,
    ledDoliczonyLigi: led && !czysty && (sz === "ekstraklasa" || ligaCentr),
    tablicaCentralna, luk, postument,
    koloSrodkowe: kolo ? { ...pl(nazwa, t.znak), wzor } : null,
    flagi, owijki, kubiki, akredytacje,
    stolTrofeum: finalZpn,
    banerZwiazku: finalZpn ? pl(nazwa, t.organizator) : null,
    hymn: kadra || finalPP ? "narodowe" : uefaPelna && hR ? "rozgrywek" : "brak",
  };
}

/** Co z oprawy budować/animować na danym poziomie jakości (auto-jakość 1.8). Ciężkie elementy: animacje tkanin, owijki
 *  (duże powierzchnie z przezroczystością na całym obwodzie), cienie rzucane przez oprawę, drobne detale (smycze). */
export interface ElementyJakosci {
  tablicaCentralna: boolean; luk: boolean; postument: boolean; kubiki: boolean; koloSrodkowe: boolean; flagi: boolean;
  owijki: boolean; akredytacje: boolean;
  /** falowanie banera koła (wierzchołki co klatkę) */ falowanieKola: boolean;
  /** łopotanie flag (shader) */ flagiAnimowane: boolean;
  /** elementy oprawy rzucają cienie (mapa cieni) */ cienieOprawy: boolean;
  /** siatka bramki po golu: lokalne wybrzuszenie w miejscu trafienia (pełna) albo dawne drganie całej siatki (prosta) */ siatka: "pelna" | "prosta";
}
export const CIEZKIE_ELEMENTY: (keyof ElementyJakosci)[] = ["owijki", "akredytacje", "falowanieKola", "flagiAnimowane", "cienieOprawy"];

export function elementyWgJakosci(jakosc: number, lekka = false): ElementyJakosci {
  const p = lekka ? "niski" : poziomJakosci(jakosc), j = lekka ? 0 : jakosc;
  return {
    tablicaCentralna: true, luk: true, postument: true, kubiki: true, koloSrodkowe: true, flagi: true,
    owijki: p !== "niski", akredytacje: p !== "niski",
    falowanieKola: j >= 2, flagiAnimowane: j >= 2,
    cienieOprawy: p === "wysoki",
    siatka: p === "niski" ? "prosta" : "pelna",
  };
}

/** Lista elementów planu do opisu (tester, diagnostyka). */
export function elementyPlanu(p: PlanOprawyStadionu): string[] {
  const e: string[] = [];
  if (p.tablicaCentralna) e.push("tablica centralna"); if (p.luk) e.push("łuk"); if (p.postument) e.push(p.postument.co === "trofeum" ? "trofeum na postumencie" : "piłka na postumencie");
  if (p.koloSrodkowe) e.push("koło środkowe"); if (p.flagi.length) e.push(`flagi ×${p.flagi.length}`); if (p.owijki) e.push("owijki trybun"); if (p.kubiki) e.push("kubiki");
  if (p.akredytacje) e.push("akredytacje"); if (p.stolTrofeum) e.push("stół z trofeum"); if (p.banerZwiazku) e.push("baner związku"); if (p.ledDoliczonyLigi) e.push("LED ligi w doliczonym");
  if (p.czysty) e.push("czysty stadion");
  return e;
}
