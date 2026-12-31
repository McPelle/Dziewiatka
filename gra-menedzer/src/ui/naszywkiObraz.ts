// Obrazy naszywek i projekt stroju meczowego (2D/3D) z generatorów: generatorNaszywek (naszywki rozgrywek), generatorReklamStroju
// (sponsorzy na koszulce wg regulaminu TEGO meczu) i generatorBrandinguLig (śliniak, mistrz, okolicznościowe).
// Używane w Stroje (podgląd wersji ligowej / pucharowej / UEFA), Mecz3D (projekt drużyny) i portretach.
import { naszywkaMeczu, type Emblemat, type MeczOpis, type Naszywka, type NaszywkiMeczu, type OpcjeNaszywek } from "../engine/generatorNaszywek";
import { reklamyStroju, type ReklamyStroju } from "../engine/generatorReklamStroju";
import { zasadyReklam } from "../engine/generatorReklamStroju/zasady";
import { barwyKlubu } from "../data/barwy";
import type { StanGry } from "../engine/types";
import { zrodloLogoLigi, zrodloZasobuLigi } from "./LogoLigi";
import { uriLogo } from "./logoSponsora";
import type { EdycjaProjektu, NaszywkaProjektu, NaszywkiProjektu, OpaskiProjektu } from "./three/wzorStroju";
import { edycjaMeczu, opaskaKapitana, opaskaZalobna, type EdycjaStroju, type Opaska } from "../engine/generatorBrandinguLig/edycje";
import { kontrast } from "../engine/generatorNaszywek/rekawy";
import { uriHerbuGenerowanego } from "./herbGenSvg";
import { uriZasobu } from "./uriZasobu";
import { uriOdznakiRozgrywek, uriOdznakiTekstowej } from "./odznakaRekawa";
import { jasnyKolor, kontrastLogo, PLAKIETKA_ZAPAS } from "./kontrastLogo";
import { nadrukiDruzyny, rejestrujNadruki, sliniakMeczu, type NadrukiDruzyny, type SliniakMeczu } from "../engine/kompletMeczowy";
import { kolorEmblematu, uriNaszywkiLigi, uriSliniakaBetclic, znakLotto } from "./naszywkiWektorowe";
import { logoPzpnZnak, uriZnakuOficjalnego, znakOficjalnySponsora, KOLOR_PZPN } from "./odznakiOficjalne";
import { kluczZnakuZpn } from "./logoKlucz";
import { obrazNaszywkiReprezentacji } from "../engine/naszywkiReprezentacji";
import { obrazNaszywkiKonfederacji } from "./naszywkiKonfederacji";
import { obrazNaszywkiZagranicznej } from "./naszywkiZagraniczne";
import { LIGI_ZAGRANICZNE } from "../engine/generatorNaszywek/zagraniczne";
import { HERBY } from "../data/herby";
import { kluczHerbu } from "./herbKlucz";
import type { ZnakiOpaski } from "./three/opaskaZnaki";
import { herbKadryUri } from "../engine/generatorReprezentacji/stroje";
import { nazwaRz } from "../engine/generatorSwiataReprezentacji/kraje";
import { barwyNarodowe as barwyKadry } from "../engine/generatorBrandinguLig/opaskaKlubowa";
export { barwyKadry };
import { herbFederacji, kodKadry, svgFederacji, wczytajHerbyFederacji } from "./reprezentacje/herbFederacji";
// G60: mapa prawdziwych herbów federacji wczytywana od razu z modułem strojów — opaska kadry budowana przy starcie sceny nie
// dostaje neutralnego pola tylko dlatego, że leniwa mapa nie zdążyła się wczytać (herbKadry czyta ją synchronicznie)
void wczytajHerbyFederacji();
import "./naszywkiReprezentacjiOficjalne"; // prawdziwe pliki logo rozgrywek reprezentacji → rejestr silnika (#1162 C)

/** Znak prawdziwego sponsora tytularnego (śliniak Betclic 1./2./3. Ligi) — wektor z polem znaku, bez zmian w logotypie. */
const jestBetclic = (e: Emblemat) => e.typ === "sponsor" && /^betclic$/i.test(e.nazwa.trim());

const jestLotto = (e: Emblemat) => e.typ === "sponsor" && e.nazwa === "LOTTO"; // PK101: partner główny Ekstraklasy
/** Naszywka tekstowa (RESPECT, 11.11, „100 LAT”, odznaki reprezentacji, plakietka ligi) — oryginalne odznaki z generatora odznakaRekawa. */
export function uriNaszywkiTekstowej(tekst: string, tlo: string, kolor: string): { uri: string; prop: number } {
  return uriOdznakiTekstowej(tekst, tlo, kolor);
}

/** Krótka nazwa rozgrywek na tekstową naszywkę („Klasa B, grupa 3” → „KLASA B”). */
export function skrotLigi(n: string): string {
  return n.replace(/[,(—–].*$/, "").replace(/\s+(grupa|gr\.).*$/i, "").trim().toUpperCase().slice(0, 18);
}

/** Obraz emblematu (uri + proporcja) albo null. */
export function obrazEmblematu(e: Emblemat): { uri: string; prop: number; /** znak z własnym polem (naszywka = cały kształt znaku) */ pole?: boolean } | null {
  if (e.typ === "odznaka" && e.wzor === "ligaZagraniczna") return obrazNaszywkiZagranicznej(e); // liga klubu zagranicznego: tylko oryginał (#84)
  const nk = obrazNaszywkiKonfederacji(e); if (nk) return nk; // CONMEBOL/CONCACAF/CAF/AFC/OFC: prawdziwy znak konfederacji (#1162 D)
  const nr = obrazNaszywkiReprezentacji(e); if (nr) return { uri: nr.uri, prop: nr.prop, pole: true }; // reprezentacje: wszystkie rozgrywki świata, edycje, kampanie (wektor, bez tła)
  if (e.typ === "tekst") return uriNaszywkiTekstowej(e.tekst, e.tlo, e.kolor);
  if (jestBetclic(e)) return { ...uriSliniakaBetclic(), pole: true }; // czerwony prostokąt z białym znakiem (oryginał, bez zmian)
  if (jestLotto(e)) { const l = znakLotto(); return { uri: l.uri, prop: l.prop }; }
  if (e.typ === "sponsor") { const o = znakOficjalnySponsora(e.nazwa); if (o) return { ...o, pole: true }; return { uri: uriLogo(e.nazwa, { uklad: "poziomy" }), prop: 2.6 }; }
  if (e.typ === "odznaka") { const o = uriZnakuOficjalnego(e); if (o) return { ...o, pole: true }; return uriOdznakiRozgrywek(e); }
  if (e.typ === "zasob" && (e.klucz === "ekstraklasaRekaw" || e.klucz === "ekstraklasaRekaw100")) return naszywkaEkstraklasy(e.klucz === "ekstraklasaRekaw100"); // biały znak; wariant granatowy — naszywkaProjektu
  if (e.typ === "zasob" && (e.klucz === "l1" || e.klucz === "l2" || e.klucz === "l3")) return { ...uriNaszywkiLigi(e.klucz), pole: true }; // cały znak z polem, wektor
  const z = e.typ === "zasob" ? zrodloZasobuLigi(e.klucz) : zrodloLogoLigi(e.nazwaLigi, e.poziom, e.zpn, e.woj);
  const uri = z ? uriZasobu(z.src) : undefined;
  if (uri && z) return { uri, prop: z.prop };
  // liga / PP ZPN bez emblematu w zasobach (ścieżka domyślna, region losowy): PRAWDZIWY znak związku (#1162) — wojewódzki ZPN
  // klubu, a gdy województwa brak — znak PZPN (organizator rozgrywek w Polsce); nigdy wymyślona odznaka ani sam napis
  if (e.typ === "liga") {
    const kz = kluczZnakuZpn(e.woj, e.nazwaLigi); const zz = kz ? zrodloZasobuLigi(kz as never) : null; const uz = zz ? uriZasobu(zz.src) : undefined;
    if (uz && zz) return { uri: uz, prop: zz.prop };
    const p = logoPzpnZnak(); if (p) return p;
    return uriNaszywkiTekstowej(skrotLigi(e.nazwaLigi), "#ffffff", "#1d3557");
  }
  return null;
}

/** Łatka 1.6.6: naszywka rękawa PKO Bank Polski Ekstraklasy (sponsor tytularny 2026/27) bez tła — piłka Ekstraklasy nad nazwą
 *  sponsora, w dwóch kolorach (biały na ciemną tkaninę, granat na jasną; wybór wg koloru rękawa jak warianty znaku Betclic). */
const EKSTRAKLASA_GRANAT = require("../../assets/ligi/ekstraklasa_rekaw_granat.png");
/** 1.6.6: 100. sezon (2026/27) — złota piłka z „100” nad napisem (biały / granatowy wg rękawa), logo jubileuszowe ekstraklasa.org. */
const EKSTRAKLASA100_GRANAT = require("../../assets/ligi/ekstraklasa100_rekaw_granat.png");
/** 2.2.0: Futsal Ekstraklasa — białe logo monochromatyczne na ciemne tło. ŹRÓDŁO: „Księga znaku Futsal Ekstraklasy sp. z o.o.” (futsalekstraklasa.pl/uploads/ksiega_znaku.pdf), pkt 1b
 *  i 4: na jasnym, kontrastowym tle wersja kolorowa, na ciemnym — monochromatyczna biała. Obraz wycięty z formy 1b księgi. Rękaw prawy: Regulamin strojów meczowych FE, pkt 17.2. */
const FUTSAL_EKSTRA_BIALE = require("../../assets/ligi/futsal_ekstraklasa_biale.png");
function wariantyFutsalEkstra(e: Emblemat, uri: string): { warianty?: { kolor: string; uri: string }[] } {
  if (e.typ !== "zasob" && e.typ !== "liga") return {}; const z = e.typ === "zasob" ? zrodloZasobuLigi(e.klucz) : zrodloLogoLigi(e.nazwaLigi, e.poziom, e.zpn, e.woj), b = z?.plik === "futsal_ekstraklasa" ? uriZasobu(FUTSAL_EKSTRA_BIALE) : undefined;
  return b ? { warianty: [{ kolor: "#002d5c", uri }, { kolor: "#ffffff", uri: b }] } : {};
}
function naszywkaEkstraklasy(jub = false): { uri: string; prop: number } {
  const z = zrodloZasobuLigi(jub ? "ekstraklasaRekaw100" : "ekstraklasaRekaw"); return { uri: uriZasobu(z.src) ?? "", prop: z.prop };
}
/** Warianty kolorystyczne naszywki Ekstraklasy (biały / granat) — od sesji 7 NIE używane na koszulce ani opasce (jeden plik u wszystkich). */
export function wariantyNaszywkiEkstraklasy(jub = false): { kolor: string; uri: string }[] {
  return [{ kolor: "#ffffff", uri: naszywkaEkstraklasy(jub).uri }, { kolor: "#0e1d45", uri: uriZasobu(jub ? EKSTRAKLASA100_GRANAT : EKSTRAKLASA_GRANAT) ?? "" }].filter((w) => w.uri);
}

/** Kolor dominujący znaku (obwódka haftu naszywki bez tła na tkaninie w tym samym kolorze). */
function kolorZnaku(e: Emblemat): string | undefined {
  if (e.typ === "zasob" || e.typ === "liga") {
    const z = e.typ === "zasob" ? zrodloZasobuLigi(e.klucz) : zrodloLogoLigi(e.nazwaLigi, e.poziom, e.zpn, e.woj);
    if (!z && e.typ === "liga") { const kz = kluczZnakuZpn(e.woj, e.nazwaLigi); return kz ? kolorEmblematu(zrodloZasobuLigi(kz as never).plik) : KOLOR_PZPN; }
    return kolorEmblematu(z?.plik);
  }
  if (e.typ === "tekst") return e.tlo;
  return undefined;
}
/** Naszywka → element projektu 3D (wzorStroju). Bez dodatkowej plakietki/prostokąta: naszywka to kształt samego znaku — z jego
 *  własnym polem, jeśli pole jest częścią znaku (Betclic: czerwone pole; odznaki UEFA/PZPN), wektorowo; znak bez pola, który
 *  zlewa się z koszulką, dostaje haftowaną obwódkę w kształcie znaku (naszywkiWektorowe.obwodkaHaftu), nigdy prostokąt. */
export function naszywkaProjektu(n: Naszywka): NaszywkaProjektu | null {
  const o = obrazEmblematu(n.emblemat); if (!o) return null;
  const prop = Math.max(0.5, Math.min(4.2, o.prop));
  // znak z własnym polem (Betclic, ligi 1–3, odznaki UEFA/PZPN): bez obwódki haftu, z cieniem grubości naszywki
  // Sesja 7 (gracz 25.12): naszywka Ekstraklasy — JEDEN plik u wszystkich 18 klubów (biały znak, bez zamiany na wariant granatowy wg
  // rękawu); kontrast na jasnej tkaninie daje obwódka haftu w kształcie znaku (kolor #ffffff → obwodkaHaftu), tak samo na opasce.
  if (n.emblemat.typ === "zasob" && (n.emblemat.klucz === "ekstraklasaRekaw" || n.emblemat.klucz === "ekstraklasaRekaw100")) return { id: n.id, uri: o.uri, prop, obwodka: "transparent", promien: 0, kolor: "#ffffff" };
  if (jestLotto(n.emblemat)) return { id: n.id, ...znakLotto() };
  return o.pole ? { id: n.id, uri: o.uri, prop, obwodka: "transparent", promien: 0, pole: true } : { id: n.id, uri: o.uri, prop, obwodka: "transparent", promien: 0, kolor: kolorZnaku(n.emblemat), ...wariantyFutsalEkstra(n.emblemat, o.uri) };
}

/** (Dawniej: plakietka naszywki.) Tło i obwódka emblematu ligi na plakietce UI — naszywki na strojach są bez tła (naszywkaProjektu).
 *  Tło i obwódka naszywki z emblematem ligi: generator kontrastu (scripts/loga-lig/kontrast.py). Emblematy ZPN (konwencja gry) zawsze
 *  dostają plakietkę z generatora; regulaminowe (Ekstraklasa, PP, UEFA) zachowują swoje tło, chyba że logo zlałoby się z nim
 *  (tło jasne vs logo wymagające ciemnego — i odwrotnie). */
export function tloNaszywki(n: Naszywka): { tlo?: string; obwodka: string } {
  const e = n.emblemat;
  if (e.typ !== "liga" && e.typ !== "zasob") return { tlo: n.styl.tlo, obwodka: n.styl.obwodka };
  const z = e.typ === "zasob" ? zrodloZasobuLigi(e.klucz) : zrodloLogoLigi(e.nazwaLigi, e.poziom, e.zpn, e.woj);
  const k = kontrastLogo(z?.plik, z?.src);
  if (!k) return { tlo: n.styl.tlo ?? PLAKIETKA_ZAPAS.tlo, obwodka: n.styl.obwodka };
  if (e.typ === "zasob" && jasnyKolor(n.styl.tlo) === k.jasne) return { tlo: n.styl.tlo, obwodka: n.styl.obwodka };
  return { tlo: k.tlo, obwodka: k.jasne ? n.styl.obwodka : "#c0c6d0" };
}

/** Zestaw naszywek meczu → układ na koszulce (prawy rękaw: góra→dół; lewy; śliniak; plecy nad nazwiskiem; nad herbem). */
export function naszywkiProjektu(nm: NaszywkiMeczu): NaszywkiProjektu {
  const w: NaszywkiProjektu = { prawy: [], lewy: [], nadHerbem: [] };
  // pole sponsora na piersi i numer z przodu wg rozgrywek (UEFA 200 cm², PZPN 350 cm²; reprezentacje: bez sponsora, numer z przodu)
  try { const z = zasadyReklam(nm.rozgrywki); w.piersMaxCm2 = z.miejsca.includes("piers") ? (z.limity.piers ?? 350) : nm.rozgrywki.rodzaj === "reprezentacja" ? 0 : undefined; } catch { /* rozgrywki bez zasad */ }
  if (nm.rozgrywki.rodzaj === "reprezentacja") w.numerPrzod = true;
  // ligi zagraniczne z obowiązkowym numerem z przodu (LaLiga, Ligue 1) — tylko w meczach ligi
  const lz = nm.rozgrywki.krajKlubu ? LIGI_ZAGRANICZNE[nm.rozgrywki.krajKlubu] : undefined;
  if (lz?.numerPrzod && (nm.rozgrywki.rodzaj === "liga" || nm.rozgrywki.rodzaj === "baraz")) w.numerPrzod = true;
  let glowna: NaszywkaProjektu | null = null;
  for (const n of nm.naszywki) {
    const p = naszywkaProjektu(n); if (!p) continue;
    // prawy rękaw: DOKŁADNIE jedna naszywka rozgrywek (pierwsza wygrywa); pod nią tylko inny znak (kampania UEFA), nigdy duplikat
    if (n.miejsce === "rekawPrawy") { if (!glowna) { glowna = p; w.prawy.unshift(p); } }
    else if (n.miejsce === "rekawPrawyPod") { if (!w.prawy.some((x) => x.uri === p.uri) && w.prawy.length < 2) w.prawy.push(p); }
    else if (n.miejsce === "rekawLewy") w.lewy.push(p); else if (n.miejsce === "sliniak" || n.miejsce === "piersSrodek") w.sliniak = p; // piersSrodek: p.liniaHerbu — ukladPiersi kładzie go między producentem a herbem
    else if (n.miejsce === "plecyNadNazwiskiem") w.plecy = p; else w.nadHerbem.push(p);
  }
  return w;
}

type StanUI = Pick<StanGry, "ligi" | "kluby" | "sezon" | "mojKlub"> & { sponsorzy?: StanGry["sponsorzy"]; trofeaKlubow?: StanGry["trofeaKlubow"] };

export interface OpcjeStrojuMeczu extends OpcjeNaszywek {
  /** komplet meczu (barwy do edycji okolicznościowej i liczenia kolorów) */ kit?: { baza: string; dodatek: string; wzor?: string };
  /** nazwa derbów (engine/derby.ts → jestDerby) */ derby?: string | null;
  uSiebie?: boolean;
  /** powód żałoby (np. „pamięć zmarłego kibica”) → czarne opaski całej drużyny */ zaloba?: string | null;
  /** bez edycji okolicznościowej (podgląd zwykłego kompletu) */ bezEdycji?: boolean;
  /** G41: herb drużyny na opasce (kadra: godło/herb związku jak na koszulce); brak — herb klubu z danych gry */ herbOpaski?: string;
  /** G41: futsal / plaża (opaskaPrzepisy) */ dyscyplina?: "pilka" | "futsal" | "plaza";
}
export interface StrojMeczu {
  naszywki: NaszywkiMeczu; projekt: NaszywkiProjektu; reklamy: ReklamyStroju;
  edycja: EdycjaStroju | null; edycjaProjektu?: EdycjaProjektu;
  kapitan: Opaska; zaloba: Opaska | null;
  /** 2.2.0: herb drużyny na koszulkę — klub: herb z menu, reprezentacja: godło / herb związku (nie flaga) */ herb?: string;
  /** opaski do projektu: zawodnik (kapitan = true → opaska kapitańska) */ opaski: (kapitan: boolean) => OpaskiProjektu | undefined;
  /** numery i nazwiska wg szczebla (kompletMeczowy/nadruki) — zarejestrowane dla składu klubu (sceny 3D) */ nadruki: NadrukiDruzyny;
  /** śliniak sponsora tytularnego w tym meczu (tylko liga/baraż Betclic 1.–3. Liga) */ sliniak: SliniakMeczu;
}

/** Wszystko do stroju klubu w meczu: naszywki (silnik + obrazy), reklamy (sponsorzy wg regulaminu), edycja okolicznościowa
 *  (jubileusz, derby, 11.11, retro, charytatywna, „różowa”) i opaski (kapitan wg rozgrywek, żałoba). */
export function strojMeczu(s: StanUI, mecz: MeczOpis, klubId: string, o: OpcjeStrojuMeczu = {}): StrojMeczu {
  const naszywki = naszywkaMeczu(s, mecz, klubId, o);
  const r = naszywki.rozgrywki;
  const edycja = o.bezEdycji ? null : edycjaMeczu(s as never, r, klubId, { derby: o.derby, data: o.data, u_siebie: o.uSiebie, barwy: o.kit ? [o.kit.baza, o.kit.dodatek] : undefined, wzor: o.kit?.wzor });
  // G41 (wzór gracza 25.12): opaska w BARWACH DRUŻYNY — klub: barwy klubu z danych gry (nie kolory kompletu: biały komplet wyjazdowy
  // nie robi białej opaski klubowi bez bieli w barwach); reprezentacja: barwy narodowe (barwyKadry).
  // 2.2.0: klub — opaska w barwach AKTUALNEGO kompletu (o.kit: koszulka i dodatek), gdy te dwie barwy się różnią; brzegi opaski zawsze
  // w barwie odcinającej się od rękawa (opaskaNaRekaw). Komplet jednobarwny albo nieznany — barwy klubu.
  const kadra = r.rodzaj === "reprezentacja" && !!r.kraj;
  const barwyKompletu: [string, string] | undefined = o.kit && !kadra && kontrast(o.kit.baza, o.kit.dodatek) >= 1.5 ? [o.kit.baza, o.kit.dodatek] : undefined;
  const barwyOpaski: [string, string] | undefined = (kadra ? barwyKadry(r.kraj!) : undefined) ?? barwyKompletu ?? (s.kluby[klubId] && !kadra ? ((s.kluby[klubId] as { barwyWlasne?: [string, string] }).barwyWlasne ?? barwyKlubu(s.kluby[klubId].nazwa)) : undefined) ?? (o.kit ? [o.kit.baza, o.kit.dodatek] : undefined);
  const druzyna = kadra ? { id: `kadra:${r.kraj}`, nazwa: nazwaRz(r.kraj!), kraj: r.kraj! } : s.kluby[klubId] ? { id: klubId, nazwa: s.kluby[klubId].nazwa } : undefined;
  const kapitan = opaskaKapitana(r, { data: o.data, barwy: barwyOpaski, dyscyplina: o.dyscyplina, druzyna }); // 2.1.18 / G41: opaska z przepisów (opaskaPrzepisy)
  const zaloba = opaskaZalobna(o.zaloba);
  const k = s.kluby[klubId], lg = s.ligi.find((l) => l.kluby.includes(klubId));
  const nadruki = nadrukiDruzyny(klubId, s.sezon, k?.poziom ?? r.poziom, lg?.nazwa ?? r.nazwaLigi);
  rejestrujNadruki(k?.zawodnicy, nadruki); // ui/ubior3d: zawodnik bez nazwiska na plecach w ligach ZPN, które ich nie noszą
  const projekt = naszywkiProjektu(naszywki);
  const herb = o.herbOpaski ?? (kadra ? herbKadry(r.kraj!, barwyOpaski) : k ? uriHerbuDruzyny(k) : undefined); // 2.2.0: jeden herb na koszulkę (sceny meczu) i opaskę
  const znaki = znakiOpaski(kapitan, projekt, herb); // G41: kadra — godło/herb związku jak na koszulce
  return {
    herb, nadruki, sliniak: sliniakMeczu(naszywki),
    naszywki, projekt, reklamy: reklamyStroju(s, mecz, klubId), edycja, edycjaProjektu: edycja?.projekt as EdycjaProjektu | undefined, kapitan, zaloba,
    opaski: (kap) => (kap || zaloba ? { kapitan: kap ? { kolor: kapitan.kolor, napis: kapitan.napis, obwodka: kapitan.obwodka, znak: kapitan.znak, ...(znaki ? { znaki } : {}), ...(kapitan.tlo ? { tlo: kapitan.tlo } : {}), ...(kapitan.zapas ? { zapas: kapitan.zapas } : {}), ...(k?.opaskaWariant && !kadra ? { wariant: k.opaskaWariant } : {}) } : undefined, zaloba: !!zaloba } : undefined),
  };
}

/** G41: godło / herb związku na opaskę kadry — TEN SAM obraz co na koszulce: Polska herbKadryUri() (StrojeKadry, NaszywkiMeczuR,
 *  Twarz), inne federacje herbFederacji (prawdziwy plik, ładowany leniwie) albo rysunek gry svgFederacji (EmblematFederacji, herb 3D). */
export function herbKadry(kod: string, barwy?: [string, string]): string | undefined {
  if (/^(POL|polska)$/i.test(kod)) return herbKadryUri();
  try { const f = herbFederacji(kod.toUpperCase()); if (f) return uriZasobu(f as never) ?? uriObr(f); void wczytajHerbyFederacji(); } catch { /* bez mapy herbów */ }
  try { return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgFederacji(kod.toUpperCase(), undefined, barwy))}`; } catch { return undefined; }
}
/** G41: opaska kapitana sceny poza meczem (ceremonia mistrzostwa, feta, gablota) — znane rozgrywki i herb → TA SAMA opaska co
 *  w meczu (strojMeczu: barwy klubu, herb w tle, „C” + znak rozgrywek); błąd danych → null (wyglad3d2110.opaskaKlubowa — zapas). */
export function opaskaSceny(s: StanUI, klubId: string, mecz?: MeczOpis): OpaskiProjektu["kapitan"] | null {
  try { return strojMeczu(s, (mecz ?? null) as MeczOpis, klubId, { bezEdycji: true }).opaski(true)?.kapitan ?? null; } catch { return null; }
}
/** G41: opaska kapitana hali / plaży (mecz 5 × 5 — scena MeczGrany3D z HalaSceny): ten sam wzór co 11 × 11 — tło w barwach drużyny,
 *  herb drużyny jako znak wodny, „C” + znak rozgrywek = naszywka prawego rękawu kompletu hali (HalaSceny.projekt → naszywki.prawy[0],
 *  futsalPlaza/umowy.naszywkiFP); przepisy z opaskaPrzepisy (futsalKrajowy / plazaKrajowa; UEFA/FIFA/BSWW wg organizatora). */
export function opaskaHali(o: { dyscyplina: "futsal" | "plaza"; druzyna: { id: string; nazwa: string; /** kadra: kod FIFA (inaczej z nazwy — kodKadry) */ kraj?: string }; barwy?: [string, string]; naszywki?: NaszywkiProjektu; herb?: string | null;
  organizator?: "PZPN" | "ZPN" | "UEFA" | "FIFA"; nazwaRozgrywek?: string }): OpaskiProjektu["kapitan"] {
  // G53/G60 (sesja 7): reprezentacja w hali / na plaży jak w 11 × 11 (strojMeczu) — barwy narodowe (barwyKadry), herb związku z TEGO
  // SAMEGO źródła co na koszulce (herbKadry → herbFederacji / godło RP), przepisy kadry: mecz międzypaństwowy, domyślnie organizator
  // UEFA (futsalUefa: herb ostry, bez znaku rozgrywek; plaża — BSWW), turniej finałowy FIFA — organizator „FIFA” z wywołania
  const kod = o.druzyna.kraj ?? kodKadry(o.druzyna.nazwa);
  const bk = kod ? barwyKadry(kod) : undefined;
  const r = { rodzaj: "liga" as const, nazwa: o.nazwaRozgrywek ?? (o.dyscyplina === "futsal" ? "Futsal" : "Piłka plażowa"), poziom: 5, nazwaLigi: `${o.dyscyplina}:hala`, organizator: o.organizator ?? (kod ? "UEFA" : "PZPN"), sezon: 0 };
  const kap = opaskaKapitana(r as never, { barwy: bk ?? o.barwy ?? barwyKlubu(o.druzyna.nazwa), druzyna: kod ? { ...o.druzyna, kraj: kod } : o.druzyna, dyscyplina: o.dyscyplina });
  const znaki = znakiOpaski(kap, o.naszywki ?? { prawy: [], lewy: [], nadHerbem: [] }, (kod ? herbKadry(kod, bk) : undefined) ?? o.herb ?? undefined);
  return { kolor: kap.kolor, napis: kap.napis, obwodka: kap.obwodka, znak: kap.znak, ...(znaki ? { znaki } : {}), ...(kap.tlo ? { tlo: kap.tlo } : {}), ...(kap.zapas ? { zapas: kap.zapas } : {}) };
}
const uriObr = (x: unknown): string | undefined => (typeof x === "string" ? x : (x as { uri?: string; default?: string } | undefined)?.uri ?? (typeof (x as { default?: unknown })?.default === "string" ? (x as { default: string }).default : undefined));
/** Herb drużyny do opaski: herb własny (nowe kluby, klub gracza) przed plikiem z HERBY, a bez pliku — herb rysowany przez grę — jak Mecz3D.uriHerbuKlubu. */
function uriHerbuDruzyny(k: { nazwa: string; herb?: string; herbWlasny?: string }): string | undefined {
  if (k.herbWlasny) return k.herbWlasny;
  try { const kl = kluczHerbu(k as never); return kl && HERBY[kl] ? uriZasobu(HERBY[kl] as never) ?? uriObr(HERBY[kl]) : uriHerbuGenerowanego(k as never); } catch { return undefined; }
}
/** G41: znaki opaski kapitana z przepisów (edycje.opaskaKapitana → herb/znakRozgrywek) i z TEJ SAMEJ naszywki prawego rękawa
 *  (projekt.prawy[0] ← naszywkaMeczu) — żadnej drugiej tabeli rozgrywek; brak logo ligi → znak ZPN/PZPN, dokładnie jak naszywka. */
export function znakiOpaski(kap: Opaska, projekt: NaszywkiProjektu, herbUri: string | undefined): ZnakiOpaski | undefined {
  const n = kap.znakRozgrywek ? projekt.prawy[0] : undefined;
  const z: ZnakiOpaski = {
    ...(kap.herb && herbUri ? { herb: { uri: herbUri, tryb: kap.herb } } : {}),
    ...(n?.uri ? { znakR: { uri: n.uri, prop: n.prop, ...(n.pole ? { pole: true } : {}), ...(n.kolor ? { kolor: n.kolor } : {}), ...(n.warianty ? { warianty: n.warianty } : {}) } } : {}),
  };
  return z.herb || z.znakR ? z : undefined;
}
