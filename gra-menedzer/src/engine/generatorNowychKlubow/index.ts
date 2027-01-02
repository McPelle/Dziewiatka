// generatorNowychKlubow (#1160) — co sezon, bez końca, w najniższej klasie każdego z 16 województw zgłaszają się NOWE,
// FIKCYJNE kluby z PRAWDZIWYCH miejscowości (pula: OSM/PRNG/TERYT — boisko, ulice, obiekty niemieszkalne, kod, gmina, powiat;
// src/data/noweKluby.ts). Wymyślony jest wyłącznie klub: człon nazwy, herb, stroje, ludzie. Geografia — tylko z puli.
//
// Klub powstaje ISTNIEJĄCYMI generatorami gry (bez uproszczonych odpowiedników):
//   wprowadzKlub (sezon.ts: generujStadion, przypiszTrenera + DNA/sylwetka trenera, obsadzSztabKlubu, kadra nowyZawodnik,
//   nadajNumery) → nadajTozsamosc (generatorEpoki: barwy, przydomek, herbProjekt) → herb SVG studia (herb.ts, herbWlasny)
//   → przynależność ZPN (generatorPrzynaleznosci). Resztę (zarząd i prezes, kibice, sponsorzy, sklep, księga, historia,
//   rywale/derby, życie klubu, stroje 3+3 z barw, licencja) gra wylicza leniwie z klubu — jak dla każdego innego.
import type { MiejscowoscPuli, ObiektAdresowy } from "../../data/noweKluby";
import { NOWE_KLUBY } from "../daneLeniwe"; // punkt 35: dane poza paczką startową (wczytajDaneGry)
import { danePrzynaleznosci } from "../../data/przynaleznosc";
import { wMiejscowosci } from "../audyt2026/miejsce";
import { miejscowosciOkregu, nadajTozsamosc, nazwaNowegoKlubu, skrotKlubu } from "../generatorEpoki";
import { dnaKlubu } from "../generatorEpoki/tozsamosc";
import { przynaleznoscKlubu, trafiaDoLigi, wszystkieKlubyDanych, type PrzynaleznoscZapis } from "../generatorPrzynaleznosci";
import { nowaOsoba } from "../generatorSwiata/osoby";
import { Los } from "../generatorSwiata/los";
import { stanSwiata } from "../generatorSwiata/stan";
import { poisson } from "../losuj";
import { haszDna, kluczDna } from "../dna";
import { budowaTreneraKlubu } from "../budowaGra";
import { wojLigi } from "../regiony";
import { wspolrzedneMiasta } from "../../data/miasta";
import type { Klub, StanGry } from "../types";
import { projektHerbu, svgHerbu, uriSvg } from "./herb";
import { rejestrujNowyKlub } from "./rejestr";

export { projektHerbu, svgHerbu, uriSvg } from "./herb";
export { rejestrujNowyKlub } from "./rejestr";

type Wprowadz = (s: StanGry, d: { nazwa: string; skrot: string; miasto: string; herb?: string; stadion?: string; adres?: string }, poziom: number) => string;

const FORMY = /^(LKS|GKS|KS|UKS|LZS|GLKS|MKS|TS|AP|SKS|KP|GLZS|LUKS|FC|Akademia|Piłkarska|Football|Academy|Orlik|II|III|IV|\d+)$/i;
const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ł/g, "l");

const FORMA_PRAWNA = /^(LKS|GKS|KS|UKS|LZS|GLKS|MKS|TS|AP|SKS|KP|GLZS|LUKS)\s+/i;
export const kluczNazwyKlubu = (nazwa: string) => norm(nazwa.trim().replace(FORMA_PRAWNA, "")).replace(/\s+/g, " ");

/** Klucze nazw zajętych: wszystkie kluby danych gry i kluby tej kariery (bez formy prawnej — „LKS Węgrzce” = „TS Węgrzce”). */
export function kluczeZajetychNazw(s: StanGry): Set<string> {
  const z = new Set(wszystkieKlubyDanych().map((klub) => kluczNazwyKlubu(klub.nazwa)));
  for (const klub of Object.values(s.kluby)) if (klub?.nazwa) z.add(kluczNazwyKlubu(klub.nazwa)); // także fikcyjne kluby tej kariery (sesja 2)
  return z;
}

/** Człon nazwy (bez formy prawnej, numeru i słów nazwy miejscowości): „LKS Sokół Prężyna” → „sokol”. */
export function czlonNazwy(nazwa: string, miejscowosc: string): string {
  const mm = new Set(miejscowosc.split(/[\s-]+/).map(norm));
  return nazwa.split(/[\s-]+/).filter((w) => w && !FORMY.test(w) && !mm.has(norm(w))).map(norm).join(" ");
}

/** Nazwa zawiera prawdziwą miejscowość w poprawnej (urzędowej) formie — jako całe słowa. */
export const nazwaZMiejscowoscia = (nazwa: string, m: string) => new RegExp(`(^|\\s)${m.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(\\s|$)`).test(nazwa);

/** Człony nazw PRAWDZIWYCH klubów tej miejscowości (dane gry i listy ZPN 2026/27 + kluby w zapisie). */
export function czlonyPrawdziwych(s: StanGry, m: string, woj: string): Set<string> {
  const out = new Set<string>();
  for (const d of wszystkieKlubyDanych()) if (d.miasto === m && d.woj === woj) out.add(czlonNazwy(d.nazwa, m));
  for (const k of Object.values(s.kluby)) if (k.miasto === m && k.prawdziwy) out.add(czlonNazwy(k.nazwa, m));
  return out;
}

const NIE_UL = /^(ul\.|al\.|aleja|plac|pl\.|rynek|osiedle|os\.|skwer|bulwar|rondo|park|droga|trakt|szosa|wybrzeże)\b/i;
const PRIORYTET: Record<string, number> = { pitch: 9, sports_centre: 9, stadium: 9, school: 7, community_centre: 7, fire_station: 7, townhall: 6, kindergarten: 5, place_of_worship: 5, library: 5, shop: 4, office: 3, post_office: 4 };

export interface AdresNowego { tekst: string; ulica?: string; nr?: string; kod: string; obiekt?: string }

/** Prawdziwy adres klubu: DOWOLNA prawdziwa ulica miejscowości (pula ulic OSM/TERYT ULIC), domyślnie ulica przy boisku;
 *  numer WYŁĄCZNIE z obiektu niemieszkalnego na tej ulicy (boisko, szkoła, świetlica, remiza, sklep, kościół…).
 *  Brak takiego obiektu → sama ulica albo „ul. X (boisko)”. Wieś bez nazw ulic → „Miejscowość NR” z obiektu (addr:place). */
export function adresZPuli(e: MiejscowoscPuli, los: Los): AdresNowego {
  const ob = e.obiekty;
  const naUlicy = (u: string) => ob.filter((o) => o.ulica === u && o.nr).sort((a, b) => (PRIORYTET[b.rodzaj ?? ""] ?? 1) - (PRIORYTET[a.rodzaj ?? ""] ?? 1));
  const zUl = (u: string) => (NIE_UL.test(u) || u === e.m ? u : `ul. ${u}`); // „ulica” o nazwie wsi (addr:street = miejscowość) — bez „ul.”
  const kodOb = (o?: ObiektAdresowy) => (o?.kod && /^\d\d-\d\d\d$/.test(o.kod) ? o.kod : e.kod);
  const ulicaBoiska = e.ulicaPrzyBoisku && e.ulice.includes(e.ulicaPrzyBoisku) ? e.ulicaPrzyBoisku : undefined; // tylko ulica tej miejscowości
  // 1) ulica boiska: numer boiska (addr:housenumber) albo obiekt niemieszkalny na niej, inaczej „(boisko)”
  if (ulicaBoiska) {
    const o = naUlicy(ulicaBoiska)[0];
    const nr = e.boisko.nr ?? o?.nr;
    const kod = kodOb(e.boisko.nr ? undefined : o);
    return { tekst: `${zUl(ulicaBoiska)}${nr ? " " + nr : " (boisko)"}, ${kod} ${e.m}`, ulica: ulicaBoiska, nr: nr ?? undefined, kod, obiekt: e.boisko.nr ? "boisko" : o?.rodzaj ?? "boisko" };
  }
  // 2) dowolna ulica miejscowości; preferowane te z obiektem niemieszkalnym (wtedy jest numer)
  const zNumerem = e.ulice.filter((u) => naUlicy(u).length);
  if (zNumerem.length || e.ulice.length) {
    const u = zNumerem.length ? los.z(zNumerem) : los.z(e.ulice);
    const o = naUlicy(u)[0];
    const kod = kodOb(o);
    return { tekst: `${zUl(u)}${o ? " " + o.nr : ""}, ${kod} ${e.m}`, ulica: u, nr: o?.nr, kod, obiekt: o?.rodzaj ?? undefined };
  }
  // 3) wieś bez nazw ulic: numeracja „Miejscowość NR” (addr:place) z obiektu niemieszkalnego
  const op = ob.find((o) => !o.ulica && o.miejsce === e.m);
  const kod = kodOb(op);
  return op ? { tekst: `${e.m} ${op.nr}, ${kod} ${e.m}`, nr: op.nr, kod, obiekt: op.rodzaj ?? undefined } : { tekst: `${e.m} (boisko), ${e.kod} ${e.m}`, kod: e.kod, obiekt: "boisko" };
}

const bezPrefiksu = (t: string, p: RegExp) => t.replace(p, "").trim();

/** TERC gminy z puli (nazwa gminy + powiat z OSM) w słowniku przynależności województwa. */
function tercGminy(woj: string, gmina: string, powiat: string): string | undefined {
  const d = danePrzynaleznosci(woj); if (!d) return undefined;
  const g = norm(bezPrefiksu(gmina, /^gmina\s+/i)), p = norm(bezPrefiksu(powiat, /^powiat\s+/i));
  const kand = Object.entries(d.g).filter(([, n]) => norm(n) === g);
  return (kand.find(([t]) => norm(d.p[t.slice(0, 4)] ?? "") === p) ?? kand[0])?.[0];
}

/** Historia założenia (tekst kroniki, deterministyczny z DNA): kto, kiedy, przy jakim obiekcie, skąd barwy i nazwa. */
export function historiaZalozenia(k: Klub, e: MiejscowoscPuli, rok: number, los: Los, barwy: string): string {
  const zal = nowaOsoba(los, `${k.id}:zalozyciel`, { rokUr: rok - los.int(28, 58), woj: e.woj, miasto: e.m });
  const drugi = nowaOsoba(los, `${k.id}:zalozyciel2`, { rokUr: rok - los.int(22, 45), woj: e.woj, miasto: e.m });
  const gdzie = wMiejscowosci(e.m);
  const powod = los.z([
    `Przez lata młodzież ${gdzie} jeździła grać do sąsiednich wsi — boisko stało puste.`,
    `Pomysł narodził się po turnieju dzikich drużyn na festynie gminnym.`,
    `Impulsem był wyremontowany obiekt — szkoda było, żeby służył tylko szkole.`,
    `Grupa byłych zawodników okolicznych klubów chciała grać „u siebie”.`,
    `Do gry namówili się ojcowie chłopców z drużyny orlików i absolwenci miejscowej szkoły.`,
  ]);
  const obiekt = e.boisko.mini ? "boisku przy szkole" : "gminnym boisku";
  const forma = /^(LZS|LKS|GLKS|GLZS)\b/.test(k.nazwa) ? "stowarzyszenie kultury fizycznej" : /^UKS|^LUKS/.test(k.nazwa) ? "uczniowski klub sportowy" : /^(AP|Akademia)/.test(k.nazwa) ? "akademia piłkarska" : "stowarzyszenie sportowe";
  return `${k.nazwa} — ${forma} założone w ${rok} r. ${gdzie} (gm. ${bezPrefiksu(e.gmina, /^gmina\s+/i)}, ${e.powiat.replace(/^powiat\s+/i, "pow. ")}). ${powod} `
    + `Zebranie założycielskie zwołali ${zal.imie} ${zal.nazwisko} (pierwszy prezes) i ${drugi.imie} ${drugi.nazwisko}; `
    + `klub zarejestrowano w starostwie i zgłoszono do rozgrywek najniższej klasy ZPN. Barwy ${barwy} wybrano na zebraniu, mecze rozgrywa na ${obiekt}.`;
}

const PL_BARWY: Record<string, string> = { "#ffffff": "biało", "#c8102e": "czerwono", "#1560bd": "niebiesko", "#0a7d3b": "zielono", "#ffd200": "żółto", "#16181d": "czarno", "#000000": "czarno", "#1a3d8f": "granatowo", "#5b2a86": "fioletowo", "#e35205": "pomarańczowo", "#0a5c2b": "zielono" };
const opisBarw = (b: [string, string]) => { const a = PL_BARWY[b[0].toLowerCase()], c = PL_BARWY[b[1].toLowerCase()]; return a && c ? `${a}-${c.replace(/o$/, "e")}` : "klubowe"; };

/** Ile nowych klubów zgłasza się w JEDNEJ grupie najniższej klasy (częstość z list ZPN) — undefined: brak danych (stary model). */
export function ileNowychWGrupie(woj: string | undefined): number | undefined {
  const c = woj ? NOWE_KLUBY.dane().CZESTOSC_NOWYCH[woj] : undefined;
  return c ? Math.min(3, poisson(c.nowe)) : undefined;
}
/** Szansa wycofania pojedynczej drużyny najniższej klasy w sezonie (z list ZPN) — undefined: brak danych. */
export function szansaWycofaniaNajnizszej(woj: string | undefined, rozmiarGrupy: number): number | undefined {
  const c = woj ? NOWE_KLUBY.dane().CZESTOSC_NOWYCH[woj] : undefined;
  return c && rozmiarGrupy > 0 ? Math.min(0.25, c.wycofane / rozmiarGrupy) : undefined;
}

/** Wolne miejscowości puli dla grupy (bez klubu w grze, boisko niezajęte); okręg grupy — po najbliższej miejscowości z klubem. */
/** Po ilu sezonach od wycofania miejscowość klubu wraca do puli nowych klubów. */
export const LAT_DO_ODNOWY = 5;

/** P5 (punkt 24): fikcyjny klub (nowy klub z gry, nie z danych) wycofany z rozgrywek, który przez LAT_DO_ODNOWY sezonów nie
 *  wrócił, zostaje formalnie rozwiązany — nie reaktywuje się, a jego miejscowość i boisko wracają do puli nowych klubów
 *  (bez ryzyka, że po założeniu nowego klubu w tej miejscowości stary wróci obok niego). Zwraca nazwy rozwiązanych. */
export function rozwiazStareWycofane(s: StanGry): string[] {
  const out: string[] = [];
  for (const k of Object.values(s.kluby)) {
    if (k.prawdziwy !== false || k.wlasny || k.rozwiazany || !k.wycofany || !k.pozaPiramida) continue;
    if (s.sezon - k.wycofany.sezon < LAT_DO_ODNOWY) continue;
    k.rozwiazany = s.sezon; out.push(k.nazwa);
  }
  return out;
}

export function wolneMiejscowosci(s: StanGry, ost: number): MiejscowoscPuli[] {
  const woj = wojLigi(s.ligi[ost]?.nazwa ?? "")?.[0];
  const pula = woj ? NOWE_KLUBY.dane().PULA_MIEJSCOWOSCI[woj] : undefined;
  if (!woj || !pula?.length) return [];
  // miejscowość klubu, który się wycofał i od lat nie wrócił, znów może mieć klub (jak w rzeczywistości: po upadku klubu
  // ktoś po latach zakłada nowy) — pula się odnawia, kluby nigdy się nie kończą, a każdy jest w prawdziwej miejscowości
  const trwa = (k: Klub) => !k.rozwiazany && !(k.wycofany && s.sezon - k.wycofany.sezon >= LAT_DO_ODNOWY);
  const zajete = new Set(Object.values(s.kluby).filter((k) => (k.woj ?? woj) === woj && trwa(k)).map((k) => k.miasto));
  const boiska = new Set(Object.values(s.kluby).filter(trwa).map((k) => k.adresUrzedowy?.osmBoisko).filter(Boolean));
  const okreg = new Set(miejscowosciOkregu(s, ost));
  const liga = s.ligi[ost].nazwa;
  const wolne = pula.filter((e) => !zajete.has(e.m) && !boiska.has(e.boisko.osm));
  // okręg wg GMINY kandydata (jednostka ZPN z TERC — kluby z danych z tej gminy, a gdy ich brak — z powiatu); „sąsiad” (najbliższa
  // miejscowość z klubem, dopasowana po nazwie) tylko, gdy gminy nie da się przypisać — homonimy (np. dwie Połomie) wciągały
  // do grupy wsie z innego podokręgu (Gogołowa, gm. Mszana → klasa B Bytom)
  const wOkregu = wolne.filter((e) => {
    const p = przynaleznoscMiejscowosci(woj, e);
    if (p) return trafiaDoLigi({ nazwa: `__nowy__ ${e.m}`, miasto: e.m, woj, przynaleznosc: p }, liga) === true;
    return !!e.sasiad && okreg.has(e.sasiad);
  });
  if (!okreg.size) return wolne;
  if (wOkregu.length) return wOkregu;
  // P5 (punkt 24): podokręg grupy wyczerpał pulę — nowe zgłoszenie z SĄSIEDNIEGO podokręgu tego samego województwa
  // (najbliższa jednostka ZPN; klub zachowuje swoją przynależność, gra w grupie najbliższej siedziby)
  return zSasiedniegoPodokregu(s, ost, woj, wolne, [...okreg]);
}

/** Najdalej tyle km od środka grupy może leżeć miejscowość z sąsiedniego podokręgu (dojazdy na mecze najniższej klasy). */
export const KM_SASIEDNI = 45;
const kmMiedzy = (a: [number, number], b: [number, number]) => {
  const R = 6371, rad = Math.PI / 180, dLat = (b[0] - a[0]) * rad, dLon = (b[1] - a[1]) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};
/** Jednostki ZPN (podokręgi) klubów grupy `ost`. */
export function jednostkiGrupy(s: StanGry, ost: number): Set<string> {
  return new Set(s.ligi[ost]?.kluby.map((id) => s.kluby[id]?.przynaleznosc?.jednostka).filter((x): x is string => !!x) ?? []);
}
/** Wolne miejscowości puli z najbliższego INNEGO podokręgu województwa (w promieniu KM_SASIEDNI od środka grupy),
 *  posortowane od najbliższej. Pusta lista — w okolicy nie ma już wolnych miejscowości (nic nie wymyślamy). */
export function zSasiedniegoPodokregu(s: StanGry, ost: number, woj: string, wolne: MiejscowoscPuli[], okreg: string[]): MiejscowoscPuli[] {
  const pkt = okreg.map((m) => wspolrzedneMiasta(m, woj)).filter((x): x is [number, number] => !!x);
  if (!pkt.length) return [];
  const sr: [number, number] = [pkt.reduce((a, p) => a + p[0], 0) / pkt.length, pkt.reduce((a, p) => a + p[1], 0) / pkt.length];
  const swoje = jednostkiGrupy(s, ost);
  const kand = wolne.map((e) => ({ e, km: kmMiedzy(sr, [e.lat, e.lon]), j: przynaleznoscMiejscowosci(woj, e)?.jednostka }))
    .filter((x) => x.j && !swoje.has(x.j) && x.km <= KM_SASIEDNI).sort((a, b) => a.km - b.km || a.e.m.localeCompare(b.e.m));
  if (!kand.length) return [];
  const j = kand[0].j; // najbliższy sąsiedni podokręg
  return kand.filter((x) => x.j === j).slice(0, 12).map((x) => x.e);
}

const _przynM = new Map<string, PrzynaleznoscZapis | null>();
/** Przynależność ZPN prawdziwej miejscowości z puli: gmina (TERC) z podziału administracyjnego → jednostka (podokręg) klubów
 *  z danych gry z tej gminy, a gdy w gminie nie ma klubu — z tego powiatu. null — gminy nie da się dopasować. */
export function przynaleznoscMiejscowosci(woj: string, e: MiejscowoscPuli): PrzynaleznoscZapis | null {
  const kl = `${woj}|${e.gmina}|${e.powiat}`;
  if (_przynM.has(kl)) return _przynM.get(kl)!;
  const terc = tercGminy(woj, e.gmina, e.powiat);
  let wynik: PrzynaleznoscZapis | null = null;
  if (terc) {
    const kluby = wszystkieKlubyDanych().filter((d) => d.woj === woj);
    const czesta = (xs: { jedn: string }[]) => { const c = new Map<string, number>(); for (const x of xs) c.set(x.jedn, (c.get(x.jedn) ?? 0) + 1); return [...c].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0]; };
    const jedn = czesta(kluby.filter((d) => d.terc === terc)) ?? czesta(kluby.filter((d) => d.terc?.slice(0, 4) === terc.slice(0, 4)));
    if (jedn) wynik = { woj, jednostka: jedn, terc };
  }
  _przynM.set(kl, wynik);
  return wynik;
}

/** Czy dla województwa grupy jest pula (true → nowe kluby tylko z puli; false → stary model gry). */
export const maPule = (s: StanGry, ost: number) => { const w = wojLigi(s.ligi[ost]?.nazwa ?? "")?.[0]; return !!(w && NOWE_KLUBY.dane().PULA_MIEJSCOWOSCI[w]?.length); };

/** Zakłada fikcyjny klub w prawdziwej miejscowości z puli. null — pula okręgu wyczerpana (nic nie wymyślamy). */
export function zalozKlubZPuli(s: StanGry, ost: number, wprowadz: Wprowadz, n = 0): string | null {
  const woj = wojLigi(s.ligi[ost]?.nazwa ?? "")?.[0];
  if (!woj) return null;
  const kand = wolneMiejscowosci(s, ost);
  if (!kand.length) return null;
  const ziarno = stanSwiata(s).ziarno;
  const los = new Los(ziarno, "nowyKlubPula", s.sezon, ost, n, Object.keys(s.kluby).length);
  const rok = s.sezon + 1;
  // Nazw istniejących klubów nie przydzielamy ponownie, także poza ligami tej kariery.
  const zajeteNazwy = kluczeZajetychNazw(s);
  for (let proba = 0; proba < 6; proba++) {
    const e = los.wazone(kand, (x) => (x.boisko.mini ? 1 : 3) * (NOWE_KLUBY.dane().OSM_BOISK_NOWYCH[x.boisko.osm] ? 2 : 1) * (x.obiekty.length ? 1.5 : 1));
    const realne = czlonyPrawdziwych(s, e.m, woj);
    let nazwa: string | undefined;
    for (let p = 0; p < 12 && !nazwa; p++) {
      const nz = nazwaNowegoKlubu(s, ziarno, e.m, woj, rok, n * 31 + p + proba * 101 + Object.keys(s.kluby).length).nazwa;
      if (!nazwaZMiejscowoscia(nz, e.m)) continue;                 // zawsze z prawdziwą miejscowością w formie urzędowej
      if (realne.has(czlonNazwy(nz, e.m))) continue;               // nie powtarza członu prawdziwego klubu tej miejscowości
      if (zajeteNazwy.has(kluczNazwyKlubu(nz))) continue;
      if (Object.values(s.kluby).some((k) => k.nazwa === nz)) continue;
      nazwa = nz;
    }
    if (!nazwa) continue;
    const adres = adresZPuli(e, los);
    const adresUrzedowy: NonNullable<Klub["adresUrzedowy"]> = {
      ...(adres.ulica ? { ulica: adres.ulica } : {}), ...(adres.nr ? { nr: adres.nr } : {}), kod: adres.kod, miejscowosc: e.m,
      gmina: bezPrefiksu(e.gmina, /^gmina\s+/i), powiat: e.powiat.replace(/^powiat\s+/i, ""), woj, ...(adres.obiekt ? { obiekt: adres.obiekt } : {}),
      lat: e.boisko.lat, lon: e.boisko.lon, osmBoisko: e.boisko.osm, osmMiejsce: e.osmMiejsce, ...(e.teryt ? { teryt: e.teryt } : {}),
    };
    rejestrujNowyKlub({ nazwa, adresUrzedowy }); // współrzędne miejscowości przed generatorami (odległości, pogoda, przynależność)
    const szkolny = /^(UKS|AP|Akademia|LUKS)|Academy/.test(nazwa);
    const id = wprowadz(s, { nazwa, skrot: skrotKlubu(nazwa), miasto: e.m, adres: adres.tekst, stadion: `${szkolny || e.boisko.mini ? "Orlik" : "Boisko"} ${wMiejscowosci(e.m)}` }, ost + 1);
    const k = s.kluby[id];
    k.prawdziwy = false; k.zalozony = rok; k.renoma = 0.05; k.kasa = Math.round(k.kasa * 0.5); k.woj = woj;
    k.adresUrzedowy = adresUrzedowy;
    const osm = NOWE_KLUBY.dane().OSM_BOISK_NOWYCH[e.boisko.osm];
    k.pojemnosc = e.boisko.mini ? los.int(40, 120) : los.int(100, 400);
    const naw = (e.boisko.nawierzchnia ?? "").toLowerCase();
    k.murawa = osm?.obiekt?.murawa ?? (/artificial|artifical|syntetic|plastic|tartan/.test(naw) ? "sztuczna" : /grass|natural/.test(naw) ? "naturalna" : k.murawa);
    if (osm?.obiekt?.oswietlenie) k.oswietlenie = true;
    // przynależność ZPN: jednostka z okręgu grupy, gmina (TERYT TERC) z prawdziwego podziału administracyjnego
    // (jednostka z gminy miejscowości — ta sama reguła co dobór puli okręgu; zapas: najbliższy klub z danych)
    const pg = przynaleznoscMiejscowosci(woj, e);
    const pz = pg ?? przynaleznoscKlubu({ nazwa, miasto: e.m, woj }, s.ligi[ost].nazwa);
    const terc = tercGminy(woj, e.gmina, e.powiat);
    if (pz) k.przynaleznosc = { woj: pz.woj, jednostka: pz.jednostka, ...(terc ?? pz.terc ? { terc: terc ?? pz.terc } : {}), liga: s.ligi[ost].nazwa };
    nadajTozsamosc(s, k, rok); // barwy, herbProjekt (HerbGen — zapas), przydomek; rejestruje miejscowość i boisko OSM
    const barwy = k.barwyWlasne ?? ["#ffffff", "#c8102e"];
    const projekt = projektHerbu(dnaKlubu(k), nazwa, e.m, rok, barwy, e.typ);
    k.herbWlasny = uriSvg(svgHerbu(projekt));
    k.herb = `nowy-${id}`;
    // trener: trwałe id + DNA (twarz, chód, charakter) i sylwetka — jak zapewnijDna / zapewnijBudowe dla trenerów klubów AI
    if (k.trenerNazwisko) {
      k.trenerId = `${(k.trenerImie ?? "").trim()} ${k.trenerNazwisko.trim()}`.trim() + (k.trenerKraj && k.trenerKraj !== "Polska" ? `|${k.trenerKraj}` : "");
      k.trenerDna = haszDna(kluczDna("trener", k.trenerId));
      const bud = budowaTreneraKlubu(k); k.trenerWzrost = bud.wzrost; k.trenerWaga = bud.waga; k.trenerCialoId = k.trenerId;
      // dotychczasowa praca: zespół młodzieżowy / rezerwy najbliższego klubu z okolicy (prawdziwy klub z gry)
      const sas = Object.values(s.kluby).find((x) => x.miasto === e.sasiad && x.prawdziwy && !x.pozaLiga);
      if (sas) k.trenerHistoria = [{ klub: `${sas.nazwa} (juniorzy)`, od: rok - los.int(2, 6), do: rok - 1 }];
    }
    k.juniorPoziom ??= ost + 1; // szczebel juniorski = szczebel seniorów (jak inicjalizujJuniorPoziom)
    const sasiedni = !!pz?.jednostka && !jednostkiGrupy(s, ost).has(pz.jednostka) && jednostkiGrupy(s, ost).size > 0;
    k.tozsamosc = { ...(k.tozsamosc ?? {}), historia: historiaZalozenia(k, e, rok, los, opisBarw(barwy)) + (sasiedni ? ` Klub należy do podokręgu ${pz!.jednostka}; w najbliższej okolicy nie było grupy z wolnym miejscem, więc pierwszy sezon gra w grupie sąsiedniego podokręgu (${s.ligi[ost].nazwa}).` : "") };
    return id;
  }
  return null;
}
