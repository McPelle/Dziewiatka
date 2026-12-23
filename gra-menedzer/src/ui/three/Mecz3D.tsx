// Widok meczu w 3D: postacie biegające za akcją, piłka po torze z łukami, bramkarze, sędzia i asystenci,
// realizacja jak w TV (kamera z boku / zza bramki / z góry / zbliżenie, automatyczny reżyser), powtórka gola w zwolnionym
// tempie, poświata reflektorów (bloom), głębia ostrości przy zbliżeniach, pogoda (deszcz, śnieg — piłka zimowa wg decyzji sędziego, mgła),
// kibice reagujący na akcje i dźwięk przestrzenny.
import { useEffect, useMemo, useRef, useState } from "react";
import type { MeczR } from "../../engine/generatorReprezentacji";
import { opaskaNaBoisku, przekazanieOpaski } from "../../engine/kapitanowie";
import { cieszynkaMeczu } from "../../engine/szatnia/cieszynki"; // 2.0.1: cieszynka wybrana przez zawodnika (oba tryby)
import { zmianaGracza, zmianaWstrzasnieniaGracza } from "../../engine/meczNaZywo";
import { urazGlowyNaBoisku } from "../../engine/lista2Reszta/naZywo";
import { reprZRodzajuR, type MeczOpis } from "../../engine/generatorNaszywek";
import { stanReprezentacji } from "../../engine/generatorReprezentacji";
import { kodKraju } from "../../engine/generatorSwiataReprezentacji";
import type { NaszywkiProjektu } from "./wzorStroju";
import type { RolaSztabuLawki } from "../../engine/generatorUbioru";
import { dodajAkcesoriaSztabu, dodajCzapkeISzalik, opcjePostaciSztabu, ubiorSztabuKlubu } from "../ubiorSztabu3d";
import { strojeMeczuKadry } from "../reprezentacje/strojeKadryMecz";
import { dzisiaj } from "../../engine/dzien";
import { decyzjaPilkiZimowej, pilkaDlaTozsamosci, pilkaRozgrywek, type PilkaMeczu } from "../../engine/pilki"; // łatka 1.11.2: oficjalna piłka rozgrywek 2026/27
import { materialPilki } from "./pilkaTekstura";
import { uriLogoOprawy } from "../logoOprawy";
import { szczebelPoziomu, tylkoSedziaGlowny } from "../../engine/obsadaSedziowska";
import { ladujModele, modeleGotowe, ustawBudoweTrenera, ustawDnaTrenera, ustawOszczednosc, statRigow, ustawZycie, zmienStroj, koszulkaZapasowa3d, opatrunek3d } from "./pilkarzModel";
import { oswietlenieTV, type OswietlenieTV } from "./tv/oswietlenieTV";
import { obiektywTV, type ObiektywTV } from "./tv/obiektywTV";
import { gestoscPary, paraZUst } from "./tv/paraZUst";
import { godzinaDziesietna, orientacjaBoiska, polozenieSlonca, poraZeSlonca } from "./tv/slonce";
import { podlaczStudio, ustawieniaStudia } from "./tv/studio";
import { View } from "react-native";
import * as THREE from "three";
import { barwyKlubu } from "../../data/barwy";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { BokehPass } from "three/examples/jsm/postprocessing/BokehPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { FORMACJE_SLOTY, przydzielSloty } from "../../engine/mecz";
import type { MeczLive, PunktAkcji } from "../../engine/meczNaZywo";
import type { Oprawa } from "../../engine/oprawy";
import { HERBY } from "../../data/herby";
import { kluczHerbu } from "../Herb";
import { uriObrazka } from "./Konferencja3D";
import type { PozycjaSzczegolowa, StanGry } from "../../engine/types";
import { osobaSztabuMeczu } from "../../engine/generatorSztabu/sztabWGrze";
import { numeryMeczowe, sliniakUZawodnika } from "../../engine/kompletMeczowy/nadruki"; // 1.15: numery wg protokołu (ligi ZPN), śliniak nie u niepełnoletnich (PP/SP) // 1.15: ludzie sztabu na ławce = osoby z karty sztabu
import { napisNaKoszulce } from "../../engine/napisKoszulki";
import { krojNaKoszulce } from "../../engine/wygladDodatki"; // 2.1.10: krój napisu (krój drużyny wg przepisów rozgrywek) // łatka 1.12: napis nad numerem wybrany przez zawodnika (przepisy szczebla meczu)
import type { StrojeMeczu } from "../strojeDane";
import { klinKameryTV } from "./klinKameryTV";
import { DL, SZ, mrozDachu, swiatla, uproscMaterialy, ustawWymiaryBoiska, zbudujStadion, zuzycieMurawy } from "./stadion3d";
import { kartkiSztabuTeraz, oprawaMeczuLive, pilkaZimowaMeczu, wiatrNaBoisku, type OprawaSzczebla } from "../../engine/realizmMeczu";
import { jestSpiker, spikerDoliczony, spikerFrekwencja, spikerKarny, spikerKoniec, spikerPirotechnika, spikerPowitanie, spikerPrzerwa, spikerZmiana } from "../../engine/spiker";
import { mow } from "./glos";
import { widokMurawy } from "../../engine/murawa/hak";
import { oprawaRozgrywek, stanBelki } from "../../engine/realizmMeczu/oprawaRozgrywek";
import { zaslonyUefa } from "../../engine/generatorSponsorow";
import { zaslonNaKoszulce, zaslonyDotycza } from "./realizm3d/zaslonySponsorow";
import { NAZWY_KAMER, zestawUjec, type KameraPowtorki } from "./realizm3d/ujeciaTV"; // generator zestawów ujęć powtórki
import { jakoscStartowa, profilLod, sprzetTeraz, telefonTeraz, zapamietajJakosc, zapamietanaJakosc, type ProfilLod } from "./realizm3d/profilLod"; // generator profilu LOD wg urządzenia
import { planCieszynki, type PlanCieszynki } from "./realizm3d/cieszynki"; // generator cieszynek (DNA + sytuacja meczu)
import { krokOperatora, nowyOperator } from "./realizm3d/operatorTV"; // operator kamery głównej: wyprzedzenie, strefa martwa, tłumienie krytyczne
import { ustawMeczReklam } from "./sponsorzyStadionu3d";
import { planBandTV } from "../../engine/reklamyStadionu/bandyTV";
import { elementyWgJakosci, planOprawyStadionu } from "../../engine/oprawaStadionu"; // łatka 1.11: oprawa stadionu wg rozgrywek
import { zbudujOpraweStadionu, type OprawaStadionu3D } from "./oprawaStadionu3d";
import { krokSiatek, trafienieSiatki } from "./siatkaReakcja"; // łatka 1.11: siatka reaguje lokalnie na gol
import { rozgrywkiMeczu } from "../../engine/generatorNaszywek/rozgrywki";
import { tozsamoscReprezentacji } from "../../engine/realizmMeczu/oprawaRozgrywek/reprezentacje";
import { gestRytualu3d, wychodziOstatni } from "../../engine/tozsamosc/przedmecz"; // 2.1.11: rytuał przedmeczowy przy wyjściu z tunelu
import { blokTeraz, glebokoscZBloku, linieSpalonego, rotacjaZagrania, szerokoscZBloku } from "./silnikSymulacja3d";
import { charakterBramkarza, postawaStylu, stylGry, type StylGry3D } from "./realizm3d/stylGry";
import { schowajKrzeslaWiaty, siedziskaLawki, wyposazenieLawkiMeczu } from "./realizm3d/lawkaMeczu3d";
import { czyEskorta, stworzEskorte, type Eskorta3D } from "./realizm3d/eskorta3d";
import { kadrTwarzy, OKNO_CIESZYNKI, PROG_KARNEGO } from "./twarzMeczu/zblizeniaTwarzy"; // zbliżenia twarzy w realizacji TV
import { ustawCelWzroku } from "./twarzMeczu/twarzZywa"; // twarze: wzrok za piłką, LOD
import { animuj, emocja, gest, gestZgiety, naGlowie, obrocDo, pochyl, skretGlowy, stworzPostac, stylPostaci, wDloni, wyglad3D, type Postac } from "./zawodnik3d";
import { zwolnijWidok } from "./sprzatanie";
import { podlaczSilnik } from "./debugSilnika";
import { ulepszObraz } from "./jakoscObrazu";
import { nadajZdarzenie3D, type RodzajKopniecia3D } from "./zdarzenia3d"; // łatka 1.8: jedna szyna zdarzeń 3D → dźwięk i komentarz
import { podlaczDzwiek3D } from "../dzwiek/most3d";
import { NapisyKomentarza } from "../komentarz3d/NapisyKomentarza";
import { ustawStanStroju } from "./zasoby/tkaniny";
import { naszywkaProjektu, strojMeczu } from "../naszywkiObraz";
import { DEBIUT_LM_OD, debiutantLM, fazaZDebiutem } from "../../engine/debiutLM";
import { dataGry } from "../../engine/extranet";
import { jestDerby } from "../../engine/derby";
import { stadionNeutralny } from "../../engine/generatorPucharow/stadionFinalu";
import { okazjeMeczu } from "../../engine/generatorKibicow/okazje";
import { kolorRekawaProjektu, malujProjekt, malujRekawy, projektZOpcji, wlaczRekawy } from "./wzorStroju";
import { opaskaKapitana3D } from "./wyglad3d2110";
import { wyjscieDruzyny, wychodziWWierzchu, fazaZdjecia, type WyjscieDruzyny } from "../../engine/generatorUbioru/wyjscie";
import { akredytacjaOsoby, nosiAkredytacje, type RolaAkredytacji } from "../../engine/generatorUbioru/akredytacje";
import { kamizelkaGps } from "../../engine/generatorUbioru/gps";
import { ubiorZawodnika, wierzchRezerwowego, znacznikiMeczu, zasadaZnacznika, kolorTasmyNumeru, type Ubior, type WarunkiUbioru } from "../../engine/generatorUbioru";
import { organizatorUbioru, warunkiUbioru, strojUbioru, opcjeModeluUbioru, warstwyPoUtworzeniu, nalozWierzch, zdejmijWierzch, opcjeSedziego3d, warstwySedziego, kamizelkaGps3d } from "../ubior3d";
import { pogodaUbioruMeczu } from "./pogodaSwiatlo";
import type { ProjektTekstura } from "./pilkarzModel";
import { ustawMurawe } from "./zasoby/murawa";
import { planMeczu, studioPogodySwiatla } from "./pogodaSwiatlo";
import { pozycjeRac, stworzRace, type Race } from "./zasoby/race";
import { czytelnaZObuStron, ulozNaTrybunie } from "./zasoby/naTrybunie";
import { flagiOprawy, meshOprawy } from "./zasoby/oprawaRender";
import { rysujFlage, proporcjaFlagi, naFontyFlag, naHerbFlagi } from "../flagaRysunek"; // prawdziwe flagi kibiców (napis, barwy, układ pól, symbol)
import type { Flaga } from "../../engine/flagi";
import type { OprawaGen } from "../../engine/generatorKibicow/typy";
import { celZewnetrzny, rejestrujStan, sledzony, wyczyscSledzenie, ustawSledzonego, sterowanieZewnetrzne, stanZawodnika } from "./ruch3d/sledzenie";
import { krokRuchu, kierunekLokalny, nowyStanRuchu, obrotCiala, type StanRuchu } from "./ruch3d/sterowanie";
import { krokPedu, nowyPed, type Ped } from "./ruch3d/pedCiala"; // 1.7: pęd całego ciała we wślizgu i upadku
import { naTorze, napiecieSiatki, parametryMurawy, R_PILKI as R_FIZ, WolnaPilka, zagraj, type KsztaltSiatki, type Zagranie } from "./fizykaPilki";
// łatka 1.11.1 — mechanika gry 3D: plan minuty z symulacji (strzały, faule, pojedynki, bramkarz), ustawienie bez piłki wg taktyki
import { SLOT_XY } from "./mechanika/formacja";
import { los01 } from "./mechanika/los";
import { celGolaX, czasZagrania, migawka, planMinuty, roznica, wysGola, type FaulPlanu, type PlanMinuty } from "./mechanika/plan";
import { nowyUstawiacz, type CelUstawienia } from "./mechanika/ustawienie";
import { profilTaktyki, type ProfilTaktyki } from "./mechanika/taktyka";
import { interwencja as interwencjaBr, ustawienieBramkarza } from "./mechanika/bramkarz";
import { dnaOsoby, dnaTla } from "../../engine/dna";
import { budowaSedziego, budowaTreneraGracza, budowaTreneraKlubu, osobaTlaZDna, postacMeczu, postacSwiata } from "../../engine/budowaGra";
import { dnaKibicaMiejsca, dnaSedziegoZapasowego, ludzieStadionu, osobyGrupy, osobaMeczu, postawaPolicji, type OsobaMeczu } from "../../engine/ludzieMeczu"; // 2.1.18: ludzie meczu z rejestru stadionu i miasta (stałe DNA, charakter, zachowanie)
import { zbudujMaskotke, type Maskotka3D } from "./maskotka3d"; // 2.1.18: maskotka klubu (własny projekt)
import { ustawRendererKoni, zbudujKonia, type Kon3D } from "./kon3d";
import { posadzOsobe, SIAD_KRZESLO } from "./posadzOsobe"; // 2.1.19: loża VIP — siad niezależny od klipu // 2.1.18: policja konna
import { zapewnijLudziKlubu } from "../../engine/ludzieSwiata"; // łatka 1.6.7: trwali ludzie świata (stewardzi, policja, gniazdowi, ultrasi, fotoreporter) — starzeją się co sezon // budowa ciała osób w 3D (sylwetka3d)
import { dnaTreneraKlubu } from "../../engine/generatorAkcji/trenerAI";
import { sedziaNaZywo } from "../../engine/generatorSedziow/obsada";
import type { KompletSedziego } from "../../engine/generatorSedziow/stroje";
import { parametryKlubowegoAsystenta3d, parametrySedziego3d } from "./strojSedziego3d";
import { producentKlubu } from "../../engine/generatorReklamStroju/sponsorzyKlubu";
import { gestStudia } from "./sedziowie3d";
import { klipyStudia, ladujRuchStudio } from "./ruchStudio"; // studio sędziów: gesty IFAB z klipów studia ruchu (rozgrzewka sędziów — Cwiczenia3D)
import { gwizdek, gwizdyTrybun, kopniecie, napiecie, oklaski, reakcjaTrybun, ustawKamereDzwieku } from "../dzwiek/zgodnosc";
import { planOtoczeniaMeczu, nowyRezyserTrybun, wierzchLawki, miejscePodajacego, celRozgrzewki } from "./otoczenieMeczu"; // otoczenie meczu wg szczebla: służby, media, podający, rozgrzewka, ławka, reakcje trybun
import { postacOsoby, postacZUbioru } from "./osoby3d";
import { ubiorOsoby, type UbiorOsoby, type WarunkiOsoby } from "../ubiorOsob";
import { aparatFoto, racaNaMurawie, rekwizytyPrzyBoisku, tablicaReczna } from "./otoczenieMeczu/sceneria3d";
import { podepnijDiagnostyke } from "./renderer/utworzRenderer";
import { dnaTreneraGracza } from "../wiekOsoby";
const uriHerbuKlubu = (k: { herbWlasny?: string; nazwa: string; herb?: string }) => k.herbWlasny ?? uriObrazka(HERBY[kluczHerbu(k) ?? ""]); // #1160: herb własny (fikcyjne nowe kluby, klub gracza) przed plikiem

export type Kamera = "auto" | "tv" | "bramka" | "gora" | "blisko" | "zawodnik" | "zawodnikGora" | "obrot" | "trybuna"; // 2.0.3: „zawodnikGora” — z góry nad śledzonym zawodnikiem
export interface Ustawienia3D { noc: boolean; pogoda: "slonce" | "deszcz" | "snieg" | "mgla"; widzowie: number; lekka: boolean; derby?: boolean; pusto?: boolean; godz?: string; wieczor?: boolean }

const WX = (x: number) => (x / 100 - 0.5) * DL, WZ = (y: number) => (y / 100 - 0.5) * SZ;
const odl = (a: THREE.Color, b: THREE.Color) => Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b);

/** Odcinek toru piłki: h — łuk, hk — wysokość końcowa, wyg — wygaszanie prędkości, krec — strona podkręcenia. */
interface Seg { a: THREE.Vector3; b: THREE.Vector3; h: number; hk: number; t: number; dur: number; p: PunktAkcji; wyg: number; krec: number; strzal: boolean; parada?: boolean; konY?: number;
  /** łatka 1.11.1: rozrzut z klucza (deterministyczny), decyzje planu minuty wykonane */ jit?: number; planGk?: boolean;
  /** fizyka: tor zagrania, czas gry od kontaktu, zamach (do kontaktu stopy), kopiący, prowadzenie piłki, piłka uwolniona */
  zag?: Zagranie; tt?: number; zamach?: number; czekaj?: number; start?: boolean; kopiacy?: string; prow?: boolean; wolna?: boolean }

/** Powtórka akcji na żądanie (przycisk „Powtórka gola”, skróty po meczu): bez efektów meczu i bez rozgrywania kolejnej minuty. */
export interface PowtorkaAkcji { sek: PunktAkcji[]; id: number }

/** Osoba z obsady sędziowskiej spoza puli PZPN (mecze świata reprezentacji: listy FIFA/UEFA) — DNA z trwałego klucza osoby. */
export interface SedziaZewn { imie: string; nazwisko: string; dna?: number; kraj?: string }
/** Mecz spoza świata klubowego (reprezentacje świata, „Obejrzyj”): pogoda i światło z miejsca meczu, obsada neutralna wg regulaminu,
 *  naszywki rozgrywek z generatora naszywek. Wszystko opcjonalne — bez tego Mecz3D zakłada mecz klubowy. */
export interface MeczZewn3D {
  /** data meczu (pora roku, słońce) — zamiast daty świata gry */ data?: Date;
  /** położenie stadionu (słońce, cienie) */ lat?: number; lon?: number;
  /** temperatura z modelu klimatu (ubiór, para z ust) */ temp?: number;
  /** obsada: główny, asystenci, czwarty (= sędzia techniczny przy linii) */ sedziowie?: { glowny: SedziaZewn; asystenci: [SedziaZewn, SedziaZewn]; czwarty?: SedziaZewn };
  /** naszywki rozgrywek (naszywkiProjektu(naszywkaMeczu(...))) — per strona; brak = z generatora dla meczu */ naszywki?: { dom?: NaszywkiProjektu; gosc?: NaszywkiProjektu };
  /** opis meczu dla generatora naszywek/reklam (rodzaj „reprezentacja”, repr, kraj, kat) — per strona */ opis?: { dom?: MeczOpis; gosc?: MeczOpis };
}

export function Mecz3D({ s, m, wersja, predkosc, kamera, ust, stroje: strojeWej, meczKadry, zewn, onKoniecSekwencji, onPowtorka, onBlad, onGol, aktywny = true, powtorkaAkcji = null, spiker: spikerWl = true, sledz }: {
  s: StanGry; m: MeczLive; wersja: number; predkosc: number; kamera: Kamera; ust: Ustawienia3D; stroje: StrojeMeczu;
  onKoniecSekwencji: () => void; onPowtorka: (p: boolean) => void; onBlad: () => void;
  /** false = scena wstrzymana (np. szatnia 3D w przerwie — jeden kontekst WebGL naraz rysuje). */
  aktywny?: boolean; powtorkaAkcji?: PowtorkaAkcji | null;
  /** false = bez zapowiedzi spikera (np. powtórka skrótu z Terminarza) */ spiker?: boolean;
  /** Piłka wpadła do siatki (nie w powtórce) — UI odsłania wynik, napis i lektora dopiero teraz. */
  onGol?: () => void;
  /** Mecz reprezentacji — stroje z kompletów kadry (strojeKadryMecz.ts). */
  meczKadry?: MeczR;
  /** Mecz świata reprezentacji (pogoda, sędziowie, naszywki) — MeczNaZywo przekazuje z MeczSwiata. */
  zewn?: MeczZewn3D;
  /** 2.0.3: śledzony zawodnik (mecz z oczu zawodnika / „śledź zawodnika” menedżera) — kamera zawodnika i wyróżnienie na murawie */
  sledz?: string | null;
}) {
  const stroje = useMemo(() => (meczKadry ? strojeMeczuKadry(meczKadry, strojeWej) : strojeWej), [meczKadry, strojeWej]);
  const host = useRef<any>(null);
  const stan = useRef({ predkosc, kamera, wersja: -1, onKoniecSekwencji, onPowtorka, aktywny, powtorkaAkcji, onGol, sledz });
  stan.current.predkosc = predkosc; stan.current.kamera = kamera; stan.current.onKoniecSekwencji = onKoniecSekwencji; stan.current.onPowtorka = onPowtorka;
  stan.current.aktywny = aktywny; stan.current.powtorkaAkcji = powtorkaAkcji; stan.current.onGol = onGol; stan.current.sledz = sledz;
  const [proba, setProba] = useState(0); // odbudowa sceny po utracie kontekstu WebGL (iPhone przy braku pamięci)
  const sterowanie = useRef<{ nowaSekwencja: () => void; stroje?: (st: StrojeMeczu) => void } | null>(null);
  // oba modele: piłkarz i cywil (trener, sztab, służby) — bez modelu cywila sztab powstawał jako postać zastępcza w stroju meczowym
  // (spodenki i getry zamiast spodni z ubioru sztabu); ladujModele czeka na cywila najwyżej 4 s
  const [model, setModel] = useState(modeleGotowe());
  ustawDnaTrenera(dnaTreneraGracza(s)); try { ustawBudoweTrenera(budowaTreneraGracza(s)); } catch { /* bez budowy — z DNA */ }
  useEffect(() => { void ladujRuchStudio().catch(() => false); }, []); // klipy studia ruchu: plik binarny pobierany przy wejściu w mecz 3D (raz, z pamięcią podręczną)
  useEffect(() => { if (model) return; let ok = true; const t = setTimeout(() => ok && setModel(true), 8000); ladujModele().finally(() => { if (ok) setModel(true); }); return () => { ok = false; clearTimeout(t); }; }, []);

  useEffect(() => {
    const el = host.current as unknown as HTMLElement | null;
    if (!model || !el || typeof document === "undefined") return;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" }); } catch { onBlad(); return; } ustawRendererKoni(renderer); // 2.1.20: KTX2 modelu konia
    podepnijDiagnostyke(renderer, "mecz");
    const W = () => el.clientWidth || 360, H = () => el.clientHeight || 220;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, ust.lekka ? 1.25 : 2));
    renderer.setSize(W(), H());
    renderer.shadowMap.enabled = !ust.lekka; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = ust.noc ? 1.05 : 1.0; // wieczór: patrz niżej
    renderer.domElement.style.width = "100%"; renderer.domElement.style.height = "100%"; renderer.domElement.style.display = "block";
    el.appendChild(renderer.domElement);
    // kamera obrotowa (powtórka): przeciągnij palcem/myszą, by obracać widok wokół piłki (przechwycenie wskaźnika na płótnie —
    // bez nasłuchu na window, który trzymał całą scenę w pamięci po wyjściu z meczu)
    let katObr = 0.6, wysObr = 7, ciagnie: { x: number; y: number } | null = null;
    const cv = renderer.domElement;
    const pDol = (e: PointerEvent) => { if (stan.current.kamera !== "obrot") return; ciagnie = { x: e.clientX, y: e.clientY }; try { cv.setPointerCapture(e.pointerId); } catch { /* */ } };
    const pRuch = (e: PointerEvent) => { if (!ciagnie) return; katObr -= (e.clientX - ciagnie.x) * 0.012; wysObr = Math.max(1.5, Math.min(30, wysObr + (e.clientY - ciagnie.y) * 0.05)); ciagnie = { x: e.clientX, y: e.clientY }; };
    const pGora = (e: PointerEvent) => { ciagnie = null; try { cv.releasePointerCapture(e.pointerId); } catch { /* */ } };
    cv.addEventListener("pointerdown", pDol); cv.addEventListener("pointermove", pRuch); cv.addEventListener("pointerup", pGora); cv.addEventListener("pointercancel", pGora);
    let dotyk = "";
    // utrata kontekstu (iOS przy presji pamięci): zatrzymanie pętli i odbudowa sceny; po kolejnych utratach — widok 2D
    const strataKontekstu = (e: Event) => { e.preventDefault(); anul = true; cancelAnimationFrame(raf); setTimeout(() => { if (proba >= 2) onBlad(); else setProba((p) => p + 1); }, 600); };
    cv.addEventListener("webglcontextlost", strataKontekstu);
    const scena = new THREE.Scene();
    // 2.0.3: wyróżnienie śledzonego zawodnika — pulsujący pierścień na murawie i znacznik nad głową (widoczne w każdej kamerze)
    const pierscienSl = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.86, 40), new THREE.MeshBasicMaterial({ color: 0xffd84d, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide }));
    pierscienSl.rotation.x = -Math.PI / 2; pierscienSl.renderOrder = 3; pierscienSl.visible = false; scena.add(pierscienSl);
    const znacznikSl = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.42, 4), new THREE.MeshBasicMaterial({ color: 0xffd84d, transparent: true, opacity: 0.95, depthWrite: false }));
    znacznikSl.rotation.x = Math.PI; znacznikSl.visible = false; scena.add(znacznikSl);
    const cam = new THREE.PerspectiveCamera(34, W() / H(), 0.5, 900); cam.position.set(0, 30, SZ / 2 + 52); cam.lookAt(0, 0, 0);
    const godzMeczu = parseInt((ust.godz ?? "").split(":")[0], 10); let wieczor = ust.wieczor ?? (!ust.noc && godzMeczu >= 17);
    // studio obrazu meczu (scripts/studio-meczu): obraz „TV” (światło z daty gry, obiektyw, ruch wtórny, reżyseria) albo „przed” do porównań;
    // data GRY (nie zegar urządzenia) — pora roku, słońce, temperatura; studio może ją nadpisać na potrzeby zrzutów
    const studio = ustawieniaStudia(), tvObraz = studio?.tv !== false;
    const dataMeczu = (() => { try { if (zewn?.data && !isNaN(+zewn.data)) return zewn.data; if (studio?.data) { const d = new Date(studio.data + "T12:00:00"); if (!isNaN(+d)) return d; } return dzisiaj(s).data; } catch { return new Date(2026, 8, 12); } })();
    ustawZycie(tvObraz);
    const kd = s.kluby[m.dom.klubId], kg = s.kluby[m.gosc.klubId];
    const prodKl = { dom: producentKlubu(s, kd), gosc: producentKlubu(s, kg) }; // 1.6.3: marka odzieży = producent z umowy klubu
    // oprawa szczebla (engine/realizmMeczu): wymiary boiska (niższe ligi — mniejsze, Przepis 1 IFAB: 90–120 × 45–90 m), tablica wyników,
    // spiker, chłopcy od piłek, fotoreporterzy, grafika; mecz świata reprezentacji — bez oprawy (stadiony pełnowymiarowe)
    let op: OprawaSzczebla | undefined; try { op = zewn ? undefined : oprawaMeczuLive(s, m); } catch { op = undefined; }
    // tryb deweloperski: test dużego stadionu (window.__mecz3dStadion = fragment nazwy klubu, __mecz3dWidzowie = liczba widzów)
    const testS = typeof window !== "undefined" && typeof __DEV__ !== "undefined" && __DEV__ ? (window as any).__mecz3dStadion as string | undefined : undefined;
    const kdS = (testS && Object.values(s.kluby).find((k) => k.nazwa.includes(testS))) || stadionNeutralny(m, kd, s.kluby) || kd; // finał STS PP — PGE Narodowy; mecz przeniesiony — stadion zastępczy
    if (kdS !== kd && kdS.nazwa === "PGE Narodowy" && !testS) { ust = { ...ust, widzowie: Math.max(ust.widzowie ?? 0, Math.round(kdS.pojemnosc * 0.85)) }; } // finał na neutralnym obiekcie: pełny Narodowy
    else if (kdS !== kd && testS) { ust = { ...ust, widzowie: (window as any).__mecz3dWidzowie ?? Math.round(kdS.pojemnosc * 0.9), derby: true, wieczor: true }; m.sektorGosci = 1200; }
    // studio pogody i światła (pogodaSwiatlo/): plan z daty gry, godziny, miasta klubu i generatora pogody — śnieg tylko zimą, jupitery tylko z masztami
    const pogPlan0 = tvObraz && !studio?.pogodaSwiatlo?.wylacz ? planMeczu(s, kdS, dataMeczu, studio?.godz ?? ust.godz, { pogoda: ust.pogoda, noc: ust.noc, lekka: ust.lekka, telefon: typeof navigator !== "undefined" && /iPhone|iPad|Android|Mobile/i.test(navigator.userAgent ?? ""), nadpisz: studio?.pogodaSwiatlo }) : undefined;
    // mecz za granicą (reprezentacje świata): słońce z położenia stadionu, temperatura z modelu klimatu miejsca meczu
    const pogPlan = pogPlan0 && zewn?.lat != null && zewn.lon != null ? (() => { const sl = polozenieSlonca(dataMeczu, pogPlan0.godz, orientacjaBoiska(kdS.nazwa), zewn.lat!, zewn.lon!);
      return { ...pogPlan0, lat: zewn.lat!, lon: zewn.lon!, slonce: sl, pora: poraZeSlonca(sl.wys), wysSt: sl.wys * 180 / Math.PI, temp: zewn.temp ?? pogPlan0.temp }; })() : pogPlan0;
    ustawWymiaryBoiska(kdS === kd && op ? op.boisko.dl : 105, kdS === kd && op ? op.boisko.szer : 68); // stadion zastępczy/neutralny — 105×68
    // wiatr z silnika meczu (hak realizmMeczu.wiatrNaBoisku): wieje w stronę bramki atakowanej przez drużynę „z wiatrem” — flagi, siatki, opady
    let wiatrSx = -1, wiatrJest = false; // kierunek dryfu opadów w trybie bez studia pogody (−x jak dotąd)
    { const wr = (() => { try { return wiatrNaBoisku(m); } catch { return null; } })();
      if (wr && wr.sila > 0.05) wiatrJest = true;
      if (wr && wr.sila > 0.05) wiatrSx = (wr.zWiatrem === "dom" ? 1 : -1) * (!m.karne && (m.polowa === 2 || m.polowa === 4) ? -1 : 1);
      if (pogPlan && wr && wr.sila > 0.05) { const sx = wiatrSx;
        pogPlan.wiatr = { ...pogPlan.wiatr, kier: [sx, 0], kmh: Math.max(pogPlan.wiatr.kmh, 14 + wr.sila * 32), porywy: Math.max(pogPlan.wiatr.porywy, 22 + wr.sila * 40) }; } }
    if (pogPlan) { ust = { ...ust, pogoda: pogPlan.pogoda }; if (pogPlan.jupitery.wlaczone && !ust.noc) wieczor = true; }
    const swS = swiatla(scena, ust.noc, ust.pogoda === "mgla", ust.lekka, wieczor, ust.pogoda === "snieg" || ust.pogoda === "deszcz" ? ust.pogoda : null);
    // hak sponsorów stadionu (sponsorzyStadionu3d): rozgrywki meczu przed budową stadionu — UEFA / PP od 1/4 → stadion „czysty”, reklamy z umów;
    // po budowie kontekst wraca do domyślnego (podgląd stadionu poza meczem nie dziedziczy pucharu)
    ustawMeczReklam(zewn?.opis?.dom ?? (meczKadry ? { rodzaj: "reprezentacja", nazwa: meczKadry.faza, kat: meczKadry.kat } : m));
    // 2.1.18: rejestr ludzi meczu (stadion gospodarza i obiektu, miasta) PRZED trybunami — blok miejsc kibiców i osoby służb
    try { zapewnijLudziKlubu(s, m.dom.klubId); zapewnijLudziKlubu(s, m.gosc.klubId); if (kdS.id !== m.dom.klubId) zapewnijLudziKlubu(s, kdS.id); } catch { /* rejestr — osoby z kluczy */ }
    const zajeteMeczu = new Set<number>(); // DNA osób meczu (zawodnicy obu klubów, sztab, ludzie stadionu) — kibice omijają je (unikalność N/N)
    try { for (const id of [m.dom.klubId, m.gosc.klubId]) { const k = s.kluby[id]; for (const zid of k?.zawodnicy ?? []) { const d = s.zawodnicy[zid]?.dna; if (d != null) zajeteMeczu.add(d >>> 0); } for (const p of Object.values(k?.sztab ?? {})) if (p && typeof (p as { dna?: number }).dna === "number") zajeteMeczu.add((p as { dna: number }).dna >>> 0); }
      for (const o of ludzieStadionu(s, m.dom.klubId)) zajeteMeczu.add(o.dna); } catch { /* bez listy — kibice z samego miejsca */ }
    const stad = zbudujStadion(s, kdS, { zajeteDna: zajeteMeczu, lozaVip: !ust.pusto && kdS.pojemnosc >= 3000, noc: ust.noc, wieczor, snieg: ust.pogoda === "snieg", deszcz: ust.pogoda === "deszcz", mroz: mrozDachu(pogPlan?.temp, m.realizm?.pogoda) /* dach rozsuwany zasunięty w mróz (plan pogody TV albo pogoda meczu) */, widzowie: ust.widzowie, lekka: ust.lekka, budowy: kdS === kd && m.dom.klubId === s.mojKlub ? s.budowy : undefined, tablica: kdS === kd ? op?.tablica : undefined,
      // duże stadiony: kibice gości w sektorze trybuny (osobne reakcje); małe boiska: „klatka” gości niżej
      goscie: !ust.pusto && kdS.pojemnosc >= 3000 && ((m.sektorGosci ?? 0) > 0 || ust.derby) ? { kolory: [stroje.gosc.pole.baza, stroje.gosc.pole.dodatek], ile: Math.min(900, m.sektorGosci ?? 300), klubId: meczKadry ? undefined : m.gosc.klubId, kraj: meczKadry && kg && kg.nazwa !== "Polska" ? kg.nazwa : undefined } : undefined });
    ustawMeczReklam(null);
    const golTab = [m.gd, m.gg]; // tablica wyników stadionu: gol pojawia się na niej dopiero po animacji gola 3D
    if (ust.lekka) uproscMaterialy(stad.grupa);
    scena.add(stad.grupa);
    // klin kamery TV: drzewa, domy i lampy otoczenia między kamerą (za schowaną trybuną) a linią boczną nie wchodzą w dół kadru
    const klinTV = stad.otoczenie ? klinKameryTV(stad.otoczenie, stad.grupa, SZ / 2) : null; if (klinTV) renderer.localClippingEnabled = true;
    // oświetlenie fizyczne: słońce z daty gry i godziny meczu, jupitery w miejscu masztów, wiązki w wilgotnym powietrzu, kaskada cieni
    const osw: OswietlenieTV | undefined = tvObraz ? oswietlenieTV(scena, swS, { data: dataMeczu, godz: godzinaDziesietna(studio?.godz ?? ust.godz), klucz: kdS.nazwa, noc: ust.noc, wieczor, pogoda: ust.pogoda, lekka: ust.lekka, reflektory: stad.reflektory, poziom: kdS.poziom,
      ...(pogPlan ? { lat: pogPlan.lat, lon: pogPlan.lon, zachm: pogPlan.zachm, cienMaks: pogPlan.profil.cienMaks } : {}) }) : undefined;
    const pogStudio = pogPlan ? studioPogodySwiatla({ scena, renderer, sw: swS, plan: pogPlan, stad, lekka: ust.lekka }) : undefined; // niebo z chmurami, opady, wiatr, mgła, murawa, jupitery, ekspozycja
    // post-processing: bloom (reflektory, bandy LED), głębia ostrości przy zbliżeniach
    // MSAA na render targetach (WebGL2) — bez tego antialias renderera nie działa w łańcuchu efektów (poszarpane linie i słupki)
    const composer = !ust.lekka && renderer.capabilities.isWebGL2 ? new EffectComposer(renderer, new THREE.WebGLRenderTarget(W(), H(), { type: THREE.HalfFloatType, samples: 4 })) : new EffectComposer(renderer);
    composer.addPass(new RenderPass(scena, cam));
    const bloom = new UnrealBloomPass(new THREE.Vector2(W(), H()), ust.noc ? 0.75 : 0.18, 0.6, ust.noc ? 0.82 : 0.95);
    if (!ust.lekka) composer.addPass(bloom);
    const bokeh = new BokehPass(scena, cam, { focus: 30, aperture: 0.00012, maxblur: 0.006 }); bokeh.enabled = false;
    if (!ust.lekka) composer.addPass(bokeh);
    composer.addPass(new OutputPass());
    // obiektyw TV po mapowaniu tonów: grading wg pory i pogody, winieta, rozmycie ruchu kamery, krople na szkle, grafika powtórki
    // grafika powtórki w barwach ROZGRYWEK (engine/realizmMeczu/oprawaRozgrywek — ta sama paleta co belka wyniku MeczNaZywo/OprawaTV);
    // bez oprawy (mecz świata reprezentacji, stary zapis) — barwy gospodarza jak dotąd
    const oprR = (() => { if (zewn) return undefined; try { return oprawaRozgrywek(s, m); } catch { return undefined; } })();
    let wersjaBelki = -1, zegarBelki: string | undefined; // zegar tablicy LED ze stanu belki (oprawaRozgrywek.stanBelki) — liczony raz na minutę meczu
    // bandy LED: plansza rozgrywek (paleta + nazwa na belkę) przy wyjściu drużyn i na początku 2. połowy
    const planszaBand = (czas: number) => { if (oprR && oprR.stylBelki.uklad !== "minimalny") stad.ledy?.plansza(oprR.paleta.tlo, oprR.paleta.akcent, oprR.krotka + (oprR.faza ? ` · ${oprR.faza}` : ""), czas); };
    // łatka 1.11: oprawa stadionu wg rozgrywek (engine/oprawaStadionu) — tablica centralna, łuk, postument, koło, flagi, owijki, kubiki
    // tożsamość rozgrywek liczona RAZ — oprawa stadionu i piłka meczowa z tego samego źródła (oba tryby kariery, mecze świata)
    const tozS = (() => { try { return oprR ?? (zewn?.opis?.dom ? (() => { const r = rozgrywkiMeczu(s, zewn.opis!.dom!, kd.id); return r.rodzaj === "reprezentacja" ? tozsamoscReprezentacji(r, null) : undefined; })() : undefined); } catch { return undefined; } })();
    // łatka 1.11.2: piłka meczowa wg rozgrywek (engine/pilkaRozgrywek) — ta sama reguła co relacja (realizmMeczu/pogodaLive) i podgląd
    const pm: PilkaMeczu = (() => { try { return tozS ? pilkaDlaTozsamosci(s, tozS, kd.id) : pilkaRozgrywek({ klucz: "sparing", rodzaj: "sparing", poziom: m.poziom, zpn: "", nazwa: "" }, {}); } catch { return pilkaRozgrywek({ klucz: "sparing", rodzaj: "sparing", poziom: m.poziom, zpn: "", nazwa: "" }, {}); } })();
    // piłka zimowa (łatka 1.11.3): decyzja sędziego z silnika meczu (realizmMeczu.pilkaZimowaMeczu → pilkaRozgrywek/zima — ta sama
    // w relacji, podglądzie i obu karierach); mecz świata bez danych boiska — ta sama funkcja z pogody sceny
    const zimaP = (zewn ? undefined : pilkaZimowaMeczu(s, m)) ?? decyzjaPilkiZimowej({ widok3d: ust.pogoda }).zimowa;
    const jakoscP = ust.lekka ? 0 : 2;
    const opSt: OprawaStadionu3D | undefined = (() => { try {
      const opisM = zewn?.opis?.dom ?? (meczKadry ? { rodzaj: "reprezentacja", nazwa: meczKadry.faza, kat: meczKadry.kat } as MeczOpis : m);
      const pb = planBandTV(s, kdS, opisM);
      const t = tozS;
      if (!t) return undefined;
      const plan = planOprawyStadionu({ t: { ...t, realizacja: oprR?.realizacja }, czysty: pb.czysty, led: pb.led });
      const bandy = stad.grupa.getObjectByName("bandy") as THREE.Mesh | undefined; let odl: number | undefined;
      if (bandy) { bandy.geometry.computeBoundingBox(); odl = Math.max(1.5, -(bandy.geometry.boundingBox!.min.z) - SZ / 2 - 0.075); }
      const o3 = zbudujOpraweStadionu(plan, { obrysy: stad.obrysy, bandyOdl: odl, jakosc: ust.lekka ? 0 : 2, lekka: !!ust.lekka, barierka: pb.rodzaj === "banery", logoUri: uriLogoOprawy(plan.logo), pilka: pm, zima: zimaP });
      scena.add(o3.grupa); return o3;
    } catch { return undefined; } })();
    let ledDolPol = 0, siatkaPelna = !ust.lekka; // LED ligi w doliczonym czasie (raz na połowę); siatka: lokalna reakcja na gol (poziom ≥ średni)
    const [kolTv1, kolTv2] = oprR ? [oprR.paleta.akcent, oprR.paleta.akcent2] : barwyKlubu(kd.nazwa);
    const obiektyw: ObiektywTV | undefined = tvObraz && !ust.lekka ? obiektywTV({ pogoda: ust.pogoda, pora: osw?.pora ?? (ust.noc ? "noc" : wieczor ? "zlota" : "dzien"), kol1: kolTv1 ?? "#c8102e", kol2: kolTv2 ?? "#ffffff", lekka: ust.lekka }) : undefined;
    if (tvObraz) { bloom.threshold = ust.noc ? 0.93 : 0.97; bloom.strength = ust.noc ? 0.6 : 0.2; } // obraz TV: kwitną światła (poświata HDR, LED), nie białe stroje
    if (obiektyw) { composer.addPass(obiektyw.pass); obiektyw.rozmiar(W() * renderer.getPixelRatio(), H() * renderer.getPixelRatio()); }
    // pogoda
    // opady animowane w shaderze (bufor statyczny, czas jako uniform) — bez przesuwania tysięcy punktów na CPU co klatkę
    let opadyU: { value: number } | null = null;
    if (!pogStudio && (ust.pogoda === "deszcz" || ust.pogoda === "snieg")) {
      const snieg = ust.pogoda === "snieg", n = snieg ? (ust.lekka ? 1500 : 5000) : (ust.lekka ? 1800 : 6000), naK = snieg ? 1 : 2;
      const pos = new Float32Array(n * naK * 3), baza = new Float32Array(n * naK), los = new Float32Array(n * naK);
      for (let i = 0; i < n; i++) {
        const x = (Math.random() - 0.5) * 160, y = Math.random() * 50, z = (Math.random() - 0.5) * 110, r = Math.random();
        if (snieg) { pos.set([x, y, z], i * 3); baza[i] = y; los[i] = r; }
        else { pos.set([x, y, z, x + 0.12, y + 0.9, z + 0.05], i * 6); baza[i * 2] = baza[i * 2 + 1] = y; los[i * 2] = los[i * 2 + 1] = r; } // smugi lekko pochylone wiatrem
      }
      const gm = new THREE.BufferGeometry(); gm.setAttribute("position", new THREE.BufferAttribute(pos, 3)); gm.setAttribute("aBaza", new THREE.BufferAttribute(baza, 1)); gm.setAttribute("aLos", new THREE.BufferAttribute(los, 1));
      const mat = snieg ? new THREE.PointsMaterial({ color: 0xffffff, size: 0.35, transparent: true, opacity: 0.8 }) : new THREE.LineBasicMaterial({ color: 0xc8d8ec, transparent: true, opacity: ust.noc ? 0.55 : 0.35 });
      const u = { value: 0 }; opadyU = u;
      mat.onBeforeCompile = (sh) => {
        sh.uniforms.uCzas = u;
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float uCzas; attribute float aBaza; attribute float aLos;")
          .replace("#include <begin_vertex>", `#include <begin_vertex>
float yN = mod(aBaza - uCzas * ${snieg ? "2.5" : "24.0"}, 50.0);
transformed.y += yN - aBaza;
transformed.x += ${snieg ? `sin(uCzas + aLos * 40.0) * 0.6${wiatrJest ? ` + ${(wiatrSx * 0.8).toFixed(2)} * mod(uCzas * 1.5 + aLos * 9.0, 8.0)` : ""}` : `${wiatrSx > 0 ? "" : "-"}mod(uCzas * 3.0 + aLos * 7.0, 6.0)`};`);
      };
      const ob = snieg ? new THREE.Points(gm, mat) : new THREE.LineSegments(gm, mat); ob.frustumCulled = false; scena.add(ob);
    }
    // race i dym (derby): świecące punkty nad trybuną + chmura dymu, zapalane na start i po golu gospodarzy
    let race: THREE.Points | undefined, dym: THREE.Mesh | undefined, raceT = ust.derby ? 8 : 0, racyEf: Race | undefined;
    /** młyn gospodarzy: trybuna za bramką (x < 0), inaczej trybuna naprzeciw kamery (N), inaczej największa */
    const obrysMlyna = () => { const o = stad.obrysy ?? []; return o.find((b) => Math.abs(b.srX) > DL / 2 && b.srX < 0) ?? o.find((b) => b.srZ < -SZ / 2) ?? o[0]; };
    if (!ust.pusto && ust.widzowie > 0) {
      // race w młynie gospodarzy (na kibicach, nie przed kamerą): miękki migoczący blask, dym z każdej racy, światło (pełna grafika)
      racyEf = stworzRace(pozycjeRac(60, obrysMlyna(), DL, SZ), ust.lekka); race = racyEf.punkty; scena.add(racyEf.grupa);
      dym = new THREE.Mesh(new THREE.SphereGeometry(1, 4, 3), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.0, depthWrite: false })); dym.visible = false; // dym: cząstki w racyEf
    }
    // piłka meczowa (zimą wersja zimowa) + cień — wzór paneli, barwy i znak marki z katalogu piłek 2026/27 (ui/three/pilkaTekstura)
    const matPilki = materialPilki(pm, { zima: zimaP, jakosc: jakoscP, lekka: !!ust.lekka });
    const pilka = new THREE.Mesh(new THREE.SphereGeometry(R_FIZ, 32, 22), matPilki);
    pilka.castShadow = true; scena.add(pilka); ustawCelWzroku(scena, pilka);
    const cienP = new THREE.Mesh(new THREE.CircleGeometry(0.3, 28), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.35, depthWrite: false }));
    cienP.rotation.x = -Math.PI / 2; scena.add(cienP);
    // ślady na murawie po deszczu: błoto i ślizgi zostają w polach karnych
    if (ust.pogoda === "deszcz") {
      const mat = new THREE.MeshBasicMaterial({ color: 0x3b2a17, transparent: true, opacity: 0.42, depthWrite: false }); let geoSladu: THREE.CircleGeometry | undefined;
      for (const sd of [-1, 1]) for (let i = 0; i < 10; i++) {
        const sl = new THREE.Mesh(geoSladu ??= new THREE.CircleGeometry(1, 32), mat); sl.rotation.x = -Math.PI / 2; sl.rotation.z = Math.random() * Math.PI; // 32 segmenty: plama rozciągnięta do ~4 m nie jest kanciasta
        const slizg = Math.random() < 0.5; sl.scale.set(slizg ? 2 + Math.random() * 1.8 : 0.7 + Math.random(), slizg ? 0.3 : 0.5 + Math.random() * 0.6, 1);
        sl.position.set(sd * (DL / 2 - 3 - Math.random() * 13), 0.016, (Math.random() - 0.5) * 28); scena.add(sl);
      }
    }
    // cienie od reflektorów: wieczorem każdy zawodnik ma 4 cienie (cztery maszty w narożnikach), jak w telewizji
    // jeden InstancedMesh na wszystkie cienie (zamiast 4 osobnych siatek na zawodnika); kierunek od masztu, długość z odległości
    const MASZTY = osw && osw.maszty.length >= 2 ? osw.maszty : [-1, 1].flatMap((x) => [-1, 1].map((z) => [x * (DL / 2 + 16), z * (SZ / 2 + 16)] as [number, number])); // obraz TV: prawdziwe maszty stadionu
    const cienie4 = ust.noc && !ust.lekka ? new THREE.InstancedMesh((() => { const g = new THREE.PlaneGeometry(0.5, 1); g.translate(0, 0.5, 0); g.rotateX(Math.PI / 2); return g; })(),
      new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide }), 4 * 60) : undefined;
    if (cienie4) { cienie4.count = 0; cienie4.frustumCulled = false; cienie4.position.y = 0.013; scena.add(cienie4); }
    const _cm = new THREE.Matrix4(), _cq = new THREE.Quaternion(), _cs = new THREE.Vector3(), _cp = new THREE.Vector3(), _osY = new THREE.Vector3(0, 1, 0);
    // postacie
    const postacie = new Map<string, Postac>();
    const strona = new Map<string, "dom" | "gosc">();
    // ubiór wg pory roku: od późnej jesieni do przedwiośnia (i przy śniegu) odzież termoaktywna z długim rękawem
    // pod koszulką i rękawiczki u części zawodników; bramkarz zawsze w rękawicach bramkarskich
    const mies = dataMeczu.getMonth() + 1; // miesiąc z DATY GRY (zegar telefonu dawał śnieg we wrześniu)
    // obraz TV: ubiór z temperatury meczu (data gry + godzina + pogoda), inaczej jak dotąd z miesiąca
    const tempM = zewn?.temp ?? osw?.temp; // mecz za granicą: temperatura z modelu klimatu miejsca
    const zimno = ust.pogoda === "snieg" || (tempM != null ? tempM < 4 : [11, 12, 1, 2, 3].includes(mies)), chlodno = (tempM != null ? tempM < 10 : [10, 4].includes(mies)) || ust.pogoda === "deszcz";
    // mróz: para z ust zawodników (jeden obiekt punktów dla wszystkich); obraz TV — obłoczki w rytmie oddechu (paraZUst)
    const mroz = ust.pogoda === "snieg" || [12, 1, 2].includes(mies);
    const gPary = osw ? gestoscPary(tempM ?? osw.temp, osw.wilgoc) : 0;
    const paraTV = osw && gPary > 0.05 ? paraZUst(gPary) : undefined; if (paraTV) scena.add(paraTV.punkty);
    const para = mroz && !osw ? new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(26 * 3), 3)), new THREE.PointsMaterial({ color: 0xf4f7fa, size: 0.32, transparent: true, opacity: 0.22, depthWrite: false })) : undefined;
    if (para) { para.frustumCulled = false; scena.add(para); }
    // ubiór z generatora ubioru (engine/generatorUbioru — jedno źródło w całej grze): pogoda meczu (pogodaUbioruMeczu — ta sama co
    // w scenie, prognozie i relacji), organizator (UEFA: skarpety w kolorze getrów), osoba (preferencje, wiek) — deterministycznie
    let pogUb: ReturnType<typeof pogodaUbioruMeczu> | undefined; try { pogUb = pogodaUbioruMeczu(s, kdS, dataMeczu, studio?.godz ?? ust.godz, ust.pogoda as never); } catch { pogUb = undefined; }
    const ubiory = new Map<string, Ubior>(); let warUb: WarunkiUbioru | undefined;
    const warunkiUb = (): WarunkiUbioru => (warUb ??= warunkiUbioru(zewn?.temp != null ? { temp: zewn.temp } : pogUb ?? (osw ? { temp: osw.temp } : undefined), organizatorUbioru(smSd.dom.naszywki.rozgrywki), `${m.dom.klubId}-${m.gosc.klubId}`, { temp: zimno ? 2 : chlodno ? 8 : 16, opad: ust.pogoda === "deszcz" ? "deszcz" : ust.pogoda === "snieg" ? "snieg" : null }));
    const ubiorPogodowy = (id: string, br: boolean, baza: string, dodatek: string, sd: "dom" | "gosc" = "dom") => {
      const z = s.zawodnicy[id], k = br ? stroje[sd].br : stroje[sd].pole;
      const ub = ubiorZawodnika({ id, wiek: z?.wiek, dna: z?.dna, wzrost: z?.wzrost, imie: z?.imie, nazwisko: z?.nazwisko, numer: z?.numer, kraj: z?.kraj }, warunkiUb(), strojUbioru({ baza, dodatek, wzor: k.wzor, spodenki: k.dodatek, getry: k.baza }, prodKl[sd]), br ? "bramkarz" : "pole");
      ubiory.set(id, ub); return opcjeModeluUbioru(ub);
    };
    // stan strojów (tkaniny PBR): brud rośnie z minutą, błoto przy deszczu (więcej w niższych ligach i na łysej murawie), przemoczenie w deszczu
    const stanStrojow = () => {
      const t = Math.min(1, (m.min ?? 0) / 90), deszcz = ust.pogoda === "deszcz", snieg = ust.pogoda === "snieg", niska = m.poziom >= 6;
      const st = { brud: Math.min(1, 0.06 + t * (niska ? 0.6 : 0.45)), bloto: deszcz ? (niska ? 0.15 + 0.7 * t : 0.05 + 0.35 * t) : niska && kd?.murawa !== "sztuczna" ? 0.15 * t : 0,
        mokro: deszcz ? Math.min(1, 0.35 + t * 2.5) : snieg ? Math.min(0.5, 0.1 + t) : 0 };
      for (const p of postacie.values()) { const sr = p.rig?.stroj; if (!sr) continue; ustawStanStroju(sr.kosz, st); if (sr.spod) ustawStanStroju(sr.spod, st); if (sr.getry) ustawStanStroju(sr.getry, st); }
    };
    // stroje jak na ekranie Stroje: projekt kompletu (wzorStroju.malujProjekt — wzór, kołnierz, sponsorzy na miejscach stroju) jako wspólna
    // tekstura drużyny (osobno bramkarz); sponsorzy z sponsorzyStroju (klub gracza — umowy, AI — fikcyjne marki z nazwy klubu)
    // naszywki rozgrywek TEGO meczu i reklamy wg regulaminu (generatorNaszywek / generatorReklamStroju / generatorBrandinguLig):
    // liga → naszywka ligi klubu, STS PP → logo PP na prawym rękawie i STS na śliniaku, UEFA → odznaka + tylko pierś i lewy rękaw
    // + edycja okolicznościowa (jubileusz, derby, 11.11, retro, charytatywna — generatorBrandinguLig/edycje), opaska kapitana
    // wg rozgrywek (osobna tekstura kapitana) i czarne opaski żałobne całej drużyny (pamięć zmarłego kibica — okazje meczu)
    const klDom = s.kluby[m.dom.klubId], klGosc = s.kluby[m.gosc.klubId];
    let dzienMeczu: Date | undefined; try { dzienMeczu = dataGry(s); } catch { dzienMeczu = undefined; }
    let derbyN: string | null = null; try { derbyN = jestDerby(s, m.dom.klubId, m.gosc.klubId); } catch { derbyN = null; }
    let zalobaN: string | null = null; try { zalobaN = klDom && klGosc && okazjeMeczu(s, klDom, klGosc, {}).some((x) => x.typ === "pamiec") ? "pamięć zmarłego kibica" : null; } catch { zalobaN = null; }
    const opcjeSm = (sd: "dom" | "gosc") => ({ kit: stroje[sd].pole, derby: derbyN, uSiebie: sd === "dom", data: dzienMeczu, zaloba: zalobaN });
    // mecz kadry (MeczR z generatora reprezentacji) albo świat reprezentacji: opis meczu dla generatora naszywek i reklam —
    // naszywka rozgrywek (LN, el. EURO/MŚ…), opaska kapitana wg UEFA/FIFA i brak reklam na strojach reprezentacji
    const opisKadry = (sd: "dom" | "gosc"): MeczOpis | undefined => {
      if (zewn?.opis?.[sd]) return zewn.opis[sd];
      if (!meczKadry) return undefined;
      let rodzajR = "TOW"; try { rodzajR = stanReprezentacji(s).rozgrywki[meczKadry.roz]?.rodzaj ?? "TOW"; } catch { /* stary zapis */ }
      const kraj = sd === "dom" ? meczKadry.dom : meczKadry.gosc;
      return { rodzaj: "reprezentacja", repr: reprZRodzajuR(rodzajR, meczKadry.faza, meczKadry.kat), kraj: kodKraju(kraj) ?? (kraj === "Polska" ? "POL" : undefined), kat: meczKadry.kat, nazwa: meczKadry.faza };
    };
    const smDom = strojMeczu(s, opisKadry("dom") ?? m, m.dom.klubId, opcjeSm("dom")), smGosc = strojMeczu(s, opisKadry("gosc") ?? m, m.gosc.klubId, opcjeSm("gosc"));
    const smSd = { dom: smDom, gosc: smGosc };
    const sponsorzySd = { dom: smDom.reklamy.naKoszulce, gosc: smGosc.reklamy.naKoszulce };
    // UEFA na wyjeździe w kraju z zakazem branży (generatorSponsorow.zaslonyUefa — kraj gospodarza = kraj rywala z losowania):
    // logo tego sponsora zasłonięte — pole na stroju zostaje gładkie (np. bukmacher w Hiszpanii/Włoszech, piwo we Francji)
    const zaslonyU = (() => { try { return !zewn && zaslonyDotycza(smGosc.reklamy.rozgrywki.rodzaj, m.gosc.klubId, s.mojKlub) ? zaslonyUefa(s) : null; } catch { return null; } })();
    if (zaslonyU) sponsorzySd.gosc = zaslonNaKoszulce(sponsorzySd.gosc, smGosc.reklamy.ekspozycja, zaslonyU.sponsorzy);
    const naszywkiSd = { dom: zewn?.naszywki?.dom ?? smDom.projekt, gosc: zewn?.naszywki?.gosc ?? smGosc.projekt };
    // P3 (pkt 52): naszywka „DEBUT” w LM 2026/27 — debiutant (pierwszy występ w LM w świecie gry, engine/debiutLM) nosi odznakę
    // Starball z niebieskim elementem debiutu; reszta drużyny — zwykłą. Osobny wariant tekstury (jak „bez śliniaka”), klucz „|deb”.
    const dataIso = dzienMeczu ? `${dzienMeczu.getFullYear()}-${String(dzienMeczu.getMonth() + 1).padStart(2, "0")}-${String(dzienMeczu.getDate()).padStart(2, "0")}` : "";
    const naszywkiDebiutuSd: { dom?: NaszywkiProjektu; gosc?: NaszywkiProjektu } = {};
    for (const sd of ["dom", "gosc"] as const) {
      const r = smSd[sd].naszywki?.rozgrywki; if (zewn || !r || r.rodzaj !== "uefa" || r.uefa !== "LM" || !fazaZDebiutem(r.fazaUefa) || r.sezon < DEBIUT_LM_OD || !naszywkiSd[sd]) continue;
      const lm = smSd[sd].naszywki.naszywki.find((n) => n.miejsce === "rekawPrawy" && n.emblemat.typ === "odznaka" && n.emblemat.wzor === "lm");
      if (!lm || lm.emblemat.typ !== "odznaka") continue;
      const p = naszywkaProjektu({ ...lm, id: `${lm.id}:debiut`, emblemat: { ...lm.emblemat, debiut: true } }); if (!p) continue;
      naszywkiDebiutuSd[sd] = { ...naszywkiSd[sd]!, prawy: [p, ...naszywkiSd[sd]!.prawy.slice(1)] };
    }
    const debiut = (sd: "dom" | "gosc", id: string) => !!naszywkiDebiutuSd[sd] && !!dataIso && debiutantLM(s, id, dataIso);
    // kapitan: klub gracza — wybrany kapitan; rywal — najstarszy z wyjściowej jedenastki
    const kapitanSd = { dom: "", gosc: "" };
    for (const sd of ["dom", "gosc"] as const) { const zz = m[sd]; kapitanSd[sd] = (zz as { opaska?: string }).opaska ?? opaskaNaBoisku(s, zz.klubId, zz.start) ?? (zz.klubId === s.mojKlub && s.kapitan && zz.start.includes(s.kapitan) ? s.kapitan : [...zz.start].sort((a, b) => (s.zawodnicy[b]?.wiek ?? 0) - (s.zawodnicy[a]?.wiek ?? 0) || a.localeCompare(b))[0] ?? ""); }
    const projekty = new Map<string, ProjektTekstura>(); const rekawyTex = new Map<string, THREE.Texture>();
    const projektDruzyny = (sd: "dom" | "gosc", br: boolean, kap = false, bezSliniaka = false, deb = false, wlasna: "czarna" | "barwy" | null = null): ProjektTekstura | undefined => {
      if (ust.lekka || typeof document === "undefined") return undefined;
      const kl = `${sd}|${br}|${kap}${bezSliniaka ? "|bs" : ""}${deb ? "|deb" : ""}${wlasna ? `|op${wlasna}` : ""}`; let pt = projekty.get(kl); if (pt) return pt; // P21: własna opaska na ramię — osobna tekstura (kilka w meczu)
      const k = br ? stroje[sd].br : stroje[sd].pole, c = document.createElement("canvas");
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      pt = { tex, gotowe: { value: 0 } }; projekty.set(kl, pt); const p0 = pt;
      // rękawy: osobna tekstura (naszywka rozgrywek, sponsor rękawa, opaska kapitana — wzorStroju.malujRekawy), wspólna dla drużyny
      const cR = document.createElement("canvas"), texR = new THREE.CanvasTexture(cR); texR.colorSpace = THREE.SRGBColorSpace; texR.anisotropy = 4; rekawyTex.set(kl, texR);
      const pr = projektZOpcji({ baza: k.baza, dodatek: k.dodatek, wzor: k.wzor ?? "jednolity", spodenki: k.dodatek, getry: k.baza, kolnierz: (k as { kolnierz?: string }).kolnierz, bramkarz: br, sponsorzy: sponsorzySd[sd], naszywki: (() => { const n = deb ? naszywkiDebiutuSd[sd] ?? naszywkiSd[sd] : naszywkiSd[sd]; return bezSliniaka && n ? { ...n, sliniak: undefined } : n; })(), edycja: br ? undefined : smSd[sd].edycjaProjektu, opaski: wlasna ? { ...smSd[sd].opaski(kap), wlasna } : smSd[sd].opaski(kap) });
      void Promise.all([malujProjekt(pr, 256, c, { rekawy: "osobno" }), malujRekawy(pr, 256, cR, { opaska3d: true })])
        .then(() => { tex.needsUpdate = true; texR.needsUpdate = true; p0.gotowe.value = 1; }).catch(() => undefined);
      return pt;
    };
    const stylGryMap = new Map<string, StylGry3D>();
    const charBrMap = new Map<string, ReturnType<typeof charakterBramkarza>>();
    const charBr = (id: string) => { let c = charBrMap.get(id); if (!c) { c = charakterBramkarza(s.zawodnicy[id]); charBrMap.set(id, c); } return c; };
    // 1.15: numery na koszulkach wg zasad drużyny (stałe z kadry bez dubli / meczowe 1–18 wg protokołu w ligach ZPN)
    const numerySd = { dom: zewn ? null : (() => { try { return numeryMeczowe(smSd.dom.nadruki, m.dom.start, m.dom.lawka, (x) => s.zawodnicy[x]); } catch { return null; } })(),
      gosc: zewn ? null : (() => { try { return numeryMeczowe(smSd.gosc.nadruki, m.gosc.start, m.gosc.lawka, (x) => s.zawodnicy[x]); } catch { return null; } })() };
    const rodzajSd = { dom: smSd.dom.naszywki?.rozgrywki?.rodzaj ?? "", gosc: smSd.gosc.naszywki?.rozgrywki?.rodzaj ?? "" };
    const postac = (id: string, sd: "dom" | "gosc") => {
      let p = postacie.get(id);
      if (!p) {
        const z = s.zawodnicy[id];
        const br = z?.poz === "BR";
        const k = br ? stroje[sd].br : stroje[sd].pole;
        const opUb = ubiorPogodowy(id, br, k.baza, k.dodatek, sd); // P21: ubiór przed projektem (własna opaska na ramię z kreatora)
        p = stworzPostac({ ...wyglad3D(z, { poziom: m.poziom }), koszulka: k.baza, dodatek: k.dodatek, wzor: k.wzor, spodenki: k.wzor === "jednolity" ? k.dodatek : k.dodatek, getry: k.baza, nr: numerySd[sd]?.get(id) ?? z?.numer ?? 0, nazwisko: z ? napisNaKoszulce(z, { poziom: m.poziom, uefa: /Liga (Mistrzów|Europy|Konferencji)/.test(m.puchar?.nazwa ?? ""), zawszeNapis: true }) : undefined, krojNapisu: krojNaKoszulce(z?.dna, { poziom: m.poziom, uefa: /Liga (Mistrzów|Europy|Konferencji)/.test(m.puchar?.nazwa ?? ""), klub: (sd === "dom" ? m.dom : m.gosc).klubId }), seed: [...id].reduce((a, c) => a + c.charCodeAt(0) * 7, 0), model: true, lekka: ust.lekka, sponsor: sponsorzySd[sd].piers, sponsorzy: sponsorzySd[sd], projekt: projektDruzyny(sd, br, id === kapitanSd[sd], !sliniakUZawodnika(rodzajSd[sd], z?.wiek), debiut(sd, id), ubiory.get(id)?.opaskaRamie ?? null), ...opUb });
        { const bs = !sliniakUZawodnika(rodzajSd[sd], z?.wiek), db = debiut(sd, id), pt = projektDruzyny(sd, br, id === kapitanSd[sd], bs, db), tR = rekawyTex.get(`${sd}|${br}|${id === kapitanSd[sd]}${bs ? "|bs" : ""}${db ? "|deb" : ""}`); if (pt && tR && p.rig?.stroj) wlaczRekawy(p.rig.stroj.kosz, tR, pt.gotowe, { poz: "vPozM", kotwica: "diffuseColor.rgb = mix(cT, cP, przod);" }); }
        { const ub = ubiory.get(id); if (ub) warstwyPoUtworzeniu(p.rig, ub); }
        if (id === kapitanSd[sd]) opaskaKap3d(sd, id, true, p); // 2.1.15: opaska kapitana 3D (nie nadruk)
        { const kl = s.kluby[m[sd].klubId], org = warunkiUb().organizator; const kg = kamizelkaGps({ id, poziom: (kl?.poziom ?? 9) <= 2 || org === "UEFA" || meczKadry ? 3 : 0, scena: "mecz", bramkarz: br, szczebel: kl?.poziom, kadra: !!meczKadry, organizator: org }); if (kg.nosi) kamizelkaGps3d(p.rig, kg, ust.lekka); } // 1.19 C: GPS w meczu (wyższe ligi, UEFA, kadry)
        if (ust.lekka && !p.rig) uproscMaterialy(p.g);
        if (ust.noc) p.g.traverse((o) => (o.castShadow = false)); // w nocy cienie od masztów (cienie4) zamiast cienia z góry
        if (p.rig) p.rig.stopyIK = true; // stopy bez ślizgania w staniu i wolnym ruchu
        // styl gry z umiejętności (realizm3d/stylGry): drybler drobniejszym krokiem, siłowy ciężej i szerzej, szybkościowiec z wymachem
        { const sg = stylGry(z); stylGryMap.set(id, sg); p.g.userData.masa = sg.masa; if (p.rig?.styl) p.rig.styl = postawaStylu(p.rig.styl, sg); }
        const startX = sd === "dom" ? -6 : 6;
        p.g.position.set(startX, 0, 0); scena.add(p.g); postacie.set(id, p); strona.set(id, sd);
        { const sr = p.rig?.stroj; if (sr) { stanStrojow(); } } // nowa postać (np. rezerwowy) — od razu z bieżącym stanem stroju
      }
      return p;
    };
    // opaska kapitana w trakcie meczu: przy zmianie, czerwonej kartce albo urazie kapitana silnik (engine/kapitanowie.przekazanieOpaski)
    // wskazuje zawodnika z najwyższym przywództwem — jego rękaw dostaje teksturę z opaską, rękaw poprzednika wraca do zwykłej
    // 2.1.15: opaska kapitana jako bryła 3D na lewym ramieniu (wyglad3d2110.opaskaKapitana3D) — przy przekazaniu przechodzi na nowego kapitana
    const opaskaKap3d = (sd: "dom" | "gosc", id: string, kap: boolean, pp?: Postac) => {
      const rig = (pp ?? postacie.get(id))?.rig; if (!rig) return;
      const br = s.zawodnicy[id]?.poz === "BR", k = br ? stroje[sd].br : stroje[sd].pole;
      try { opaskaKapitana3D(rig, kap ? smSd[sd].opaski(true)?.kapitan ?? null : null, !!ust.lekka, kolorRekawaProjektu({ wzor: k.wzor ?? "jednolity", baza: k.baza, dodatek: k.dodatek })); } catch { /* model bez rig */ }
    };
    const rekawKapitana = (sd: "dom" | "gosc", id: string, kap: boolean) => {
      opaskaKap3d(sd, id, kap);
      const sr = postacie.get(id)?.rig?.stroj; if (!sr) return;
      const br = s.zawodnicy[id]?.poz === "BR", bs = !sliniakUZawodnika(rodzajSd[sd], s.zawodnicy[id]?.wiek), db = debiut(sd, id), pt = projektDruzyny(sd, br, kap, bs, db), tR = rekawyTex.get(`${sd}|${br}|${kap}${bs ? "|bs" : ""}${db ? "|deb" : ""}`);
      if (pt && tR) wlaczRekawy(sr.kosz, tR, pt.gotowe, { poz: "vPozM", kotwica: "diffuseColor.rgb = mix(cT, cP, przod);" });
    };
    const aktualizujOpaski = () => {
      for (const sd of ["dom", "gosc"] as const) {
        const nowy = m[sd].opaska; if (!nowy || nowy === kapitanSd[sd]) continue;
        const stary = kapitanSd[sd]; kapitanSd[sd] = nowy;
        if (stary) rekawKapitana(sd, stary, false);
        rekawKapitana(sd, nowy, true);
      }
    };
    // 🤕 nad zawodnikiem z podejrzeniem wstrząśnienia mózgu (lista2Reszta: urazGlowyNaBoisku) — sprite z emoji, odświeżany co ~0,5 s
    const wstrzTex = (() => { if (typeof document === "undefined") return null; const c = document.createElement("canvas"); c.width = c.height = 96; const g = c.getContext("2d"); if (!g) return null;
      g.font = "72px serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("🤕", 48, 54); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
    const wstrzZnaki = new Map<string, THREE.Sprite>(); let wstrzT = 0;
    const aktualizujWstrzasnienia = (dtW: number) => {
      wstrzT -= dtW;
      if (wstrzT <= 0 && wstrzTex) {
        wstrzT = 0.5; const ids = new Set(urazGlowyNaBoisku(m));
        for (const [id, sp] of wstrzZnaki) if (!ids.has(id)) { scena.remove(sp); sp.material.dispose(); wstrzZnaki.delete(id); }
        for (const id of ids) if (!wstrzZnaki.has(id)) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: wstrzTex, transparent: true, depthWrite: false })); sp.scale.setScalar(0.5); scena.add(sp); wstrzZnaki.set(id, sp); }
      }
      for (const [id, sp] of wstrzZnaki) { const p = postacie.get(id); sp.visible = !!p?.g.visible; if (p) sp.position.set(p.g.position.x, p.g.position.y + 2.3, p.g.position.z); }
    };
    // obsada wg szczebla (Konwencja Sędziowska PZPN): Ekstraklasa / 1. i 2. Liga — sędzia techniczny; niżej trójka sędziowska;
    // w klasach A–C, gdy ZPN deleguje tylko głównego, chorągiewki trzymają asystenci społeczni z klubów (w ubraniach klubowych).
    // Strój ZINA TERRA, spodenki i getry czarne, cały zespół w jednym kolorze i z tą samą długością rękawa; naszywka Kolegium Sędziów.
    // Studio sędziów: komplet z rozgrywek (UEFA — getry w kolorze koszulki z czarnym V), skład z obsady (asystenci klubowi, techniczny).
    const idM = `${m.dom.klubId}-${m.gosc.klubId}`; // klucz meczu: obsada sędziowska, służby
    // mecz świata reprezentacji: obsada neutralna z list FIFA/UEFA (sędziowie z kraju trzeciego); czwarty sędzia przy linii = techniczny
    const zewnS = zewn?.sedziowie, osZ = (o: SedziaZewn) => ({ imie: o.imie, nazwisko: o.nazwisko, dna: o.dna ?? dnaOsoby("sedzia", `swiat:${o.kraj ?? ""}:${o.imie} ${o.nazwisko}`) });
    const obsSedz = zewnS ? { glowny: osZ(zewnS.glowny), asystenci: zewnS.asystenci.map(osZ), techniczny: zewnS.czwarty ? osZ(zewnS.czwarty) : undefined, spoleczni: false }
      : (() => { try { return sedziaNaZywo(s, m).obsada; } catch { return undefined; } })(); // DNA sędziów z obsady (trwałe osoby)
    const szczebel = szczebelPoziomu(s, m.poziom), spoleczni = obsSedz ? obsSedz.spoleczni : tylkoSedziaGlowny(s, m.poziom);
    // otoczenie meczu wg szczebla (otoczenieMeczu/plan): służby, policja, media, podający, rozgrzewka, ławka, reguły trybun + reżyser reakcji
    const otoP = planOtoczeniaMeczu({ szczebel, op, widzowie: ust.pusto ? 0 : ust.widzowie, pojemnosc: kdS.pojemnosc, plan: m.bezp?.plan, derby: !!ust.derby, puchar: !!m.puchar, sektorGosci: m.sektorGosci, lekka: ust.lekka, wieczor: !!(ust.noc || ust.wieczor || wieczor), klucz: idM });
    const rezTryb = nowyRezyserTrybun(otoP, dnaTla("inna", idM, 7));
    const dlugiSedz = zimno;
    const kompletS = (stroje as { kompletSedziow?: KompletSedziego }).kompletSedziow;
    const kS = kompletS ? { ...parametrySedziego3d(kompletS, dlugiSedz) } : { koszulka: stroje.sedzia.baza, dodatek: stroje.sedzia.dodatek, wzor: stroje.sedzia.wzor, spodenki: "#111111", getry: "#111111", skarpety: "#111111", dlugiRekaw: dlugiSedz, naszywka: true };
    // 2.1.12 (jeden organizm): każdy sędzia — opcje i warstwy modelu z jednego ubioru (engine/generatorUbioru/sedzia), jak zawodnicy
    const glS = { id: `sedzia-${idM}`, dna: obsSedz?.glowny.dna };
    const postacSedziego = (os: { id: string; dna?: number }, op: Omit<Parameters<typeof stworzPostac>[0], "koszulka" | "spodenki" | "getry">) => { const p = stworzPostac({ ...kS, ...opcjeSedziego3d(os, warunkiUb(), kS, glS), ...op }); warstwySedziego(p.rig, os, warunkiUb(), kS, glS); return p; };
    const sedzia = postacSedziego(glS, { dna: obsSedz?.glowny.dna ?? dnaSedziegoZapasowego(s, m.dom.klubId, "glowny"), budowa: obsSedz ? budowaSedziego(obsSedz.glowny, s.sezon) : undefined, rola: "sedzia", osoba: `sedzia-${idM}`, nr: 0, seed: 5, sedzia: true, model: true, lekka: ust.lekka }); scena.add(sedzia.g);
    const kDom = barwyKlubu(kd.nazwa), kGosc = barwyKlubu(kg.nazwa);
    const asystenci = spoleczni
      ? [stworzPostac({ dna: dnaTla("inna", m.dom.klubId, 11), rola: "inna", osoba: `asyst-${m.dom.klubId}`, ...parametryKlubowegoAsystenta3d(kDom[0]), nr: 0, seed: 11, model: true, lekka: ust.lekka }), stworzPostac({ dna: dnaTla("inna", m.gosc.klubId, 11), rola: "inna", osoba: `asyst-${m.gosc.klubId}`, ...parametryKlubowegoAsystenta3d(kGosc[0]), nr: 0, seed: 17, model: true, lekka: ust.lekka })] // asystenci klubowi w dresach klubów (art. 6 pkt 10 Postanowień PZPN)
      : [postacSedziego({ id: `as1-${idM}`, dna: obsSedz?.asystenci[0]?.dna }, { dna: obsSedz?.asystenci[0]?.dna ?? dnaSedziegoZapasowego(s, m.dom.klubId, "as1"), budowa: obsSedz?.asystenci[0] ? budowaSedziego(obsSedz.asystenci[0], s.sezon) : undefined, rola: "sedzia", osoba: `as1-${idM}`, nr: 0, seed: 11, model: true, lekka: ust.lekka }), postacSedziego({ id: `as2-${idM}`, dna: obsSedz?.asystenci[1]?.dna }, { dna: obsSedz?.asystenci[1]?.dna ?? dnaSedziegoZapasowego(s, m.dom.klubId, "as2"), budowa: obsSedz?.asystenci[1] ? budowaSedziego(obsSedz.asystenci[1], s.sezon) : undefined, rola: "sedzia", osoba: `as2-${idM}`, nr: 0, seed: 17, model: true, lekka: ust.lekka })];
    asystenci.forEach((a, i) => { a.g.position.set(i ? 25 : -25, 0, i ? -SZ / 2 - 1 : SZ / 2 + 1); scena.add(a.g); });
    for (const q of [sedzia, ...asystenci]) if (q.rig) q.rig.stopyIK = true;
    // chorągiewki asystentów (podnoszone przy spalonym)
    const szachownica = () => { const c = document.createElement("canvas"); c.width = c.height = 32; const x = c.getContext("2d")!; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? "#e6f52a" : "#ff6a00"; x.fillRect(i * 16, j * 16, 16, 16); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; return t; };
    const choragiewki = asystenci.map((a) => {
      const g = new THREE.Group();
      const kij = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.55), new THREE.MeshStandardMaterial({ color: 0x222222 })); kij.position.y = -0.3; g.add(kij);
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.2), new THREE.MeshStandardMaterial({ map: szachownica(), side: THREE.DoubleSide, emissive: new THREE.Color(0x221100) })); /* chorągiewka w szachownicę pomarańcz/żółty neon */ fl.position.set(0.14, -0.08, 0); g.add(fl);
      g.rotation.x = Math.PI; wDloni(a, 0, g, 0.02); return g; // w prawej dłoni (kość hand_r), drzewce wzdłuż ręki
    });
    let autKierT = 0, autKto = 0, autKier = 1, sedziaPosredniT = 0, sedziaKorzyscT = 0;
    let flagaT = 0, flagaKto = 0, kartkaT = 0, kartkaDla: Postac | undefined, sedziaGestT = 0, varGestT = 0, sedziaDolT = 0;
    // linia spalonego VAR (Ekstraklasa / I liga): przy anulowanym golu dwie linie przez całą szerokość boiska
    let varT = 0;
    // linie spalonego z silnika (PunktAkcji.spal: linia przedostatniego obrońcy, napastnik, różnica w cm) — grafika VAR z planszą
    const linieSp = linieSpalonego(SZ); scena.add(linieSp.grupa); let spalT = 0;
    // monitor VAR przy linii (Ekstraklasa / I liga) — przegląd OFR przy anulowanym golu. Sami sędziowie VAR/AVAR od 2026/27 pracują
    // w centrum VAR PZPN w Warszawie — przy stadionie nie ma wozu ani stanowiska VAR, tylko ten monitor (obszar przeglądu sędziego).
    const monitorVar = m.var ? (() => { const g = new THREE.Group(); const st = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.3, 0.1), new THREE.MeshLambertMaterial({ color: 0x222222 })); st.position.y = 0.65; g.add(st); const ek = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.45, 0.06), new THREE.MeshBasicMaterial({ color: 0x1a3a6a })); ek.position.set(0, 1.45, -0.04); ek.rotation.x = -0.2; g.add(ek); g.position.set(4, 0, SZ / 2 + 1.6); g.rotation.y = Math.PI; scena.add(g); return g; })() : undefined;
    const linieVar = [0x3aa0ff, 0xff3b30].map((c) => { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.12, SZ), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9, depthWrite: false })); l.rotation.x = -Math.PI / 2; l.position.y = 0.03; l.visible = false; scena.add(l); return l; });
    const kartka = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.13), new THREE.MeshBasicMaterial({ color: 0xffd600, side: THREE.DoubleSide }));
    kartka.visible = false; wDloni(sedzia, 0, kartka, 0.1); // kartka w prawej dłoni sędziego
    // ——— losowanie stron przed meczem (Przepis 8.1 IFAB; engine/kapitanowie.losowanieKapitanow → m.losowanie): kapitanowie z opaską
    // i sędzia w kole środkowym, wymiana proporczyków (puchary, wyższe ligi), rzut monetą, wybór bramki/rozpoczęcia, uścisk dłoni ———
    const los = m.min === 0 && !m.koniec ? m.losowanie : undefined;
    const LOS_CZAS = 8.2; let losT = 0, losStart: THREE.Vector3 | null = null, losCiecie = false;
    const kapLos = { dom: los?.kapitanDom && m.dom.naBoisku.includes(los.kapitanDom) ? los.kapitanDom : kapitanSd.dom, gosc: los?.kapitanGosc && m.gosc.naBoisku.includes(los.kapitanGosc) ? los.kapitanGosc : kapitanSd.gosc };
    const moneta = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.004, 24), new THREE.MeshStandardMaterial({ color: 0xd9b45a, metalness: 0.85, roughness: 0.3, emissive: 0x2b1d05 }));
    moneta.visible = false; scena.add(moneta);
    const proporczyki = los?.proporczyki ? (["dom", "gosc"] as const).map((sd) => { // proporczyk klubowy: trójkąt w barwach stroju z obszyciem
      const k = stroje[sd].pole, c = document.createElement("canvas"); c.width = 64; c.height = 96; const g = c.getContext("2d")!;
      g.fillStyle = k.dodatek; g.fillRect(0, 0, 64, 96); g.fillStyle = k.baza; g.beginPath(); g.moveTo(6, 4); g.lineTo(58, 4); g.lineTo(32, 86); g.closePath(); g.fill();
      g.fillStyle = k.dodatek; g.beginPath(); g.arc(32, 30, 11, 0, 7); g.fill();
      const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
      const ksz = new THREE.Shape(); ksz.moveTo(-0.11, 0); ksz.lineTo(0.11, 0); ksz.lineTo(0, -0.3); ksz.closePath();
      const geo = new THREE.ShapeGeometry(ksz); const uv = geo.getAttribute("position"); const uvA = new Float32Array(uv.count * 2);
      for (let i = 0; i < uv.count; i++) { uvA[i * 2] = (uv.getX(i) + 0.11) / 0.22; uvA[i * 2 + 1] = 1 + uv.getY(i) / 0.3; } geo.setAttribute("uv", new THREE.BufferAttribute(uvA, 2));
      const ms = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tx, side: THREE.DoubleSide, roughness: 0.8 })); ms.visible = false; scena.add(ms); return ms;
    }) : null;
    const _dlon = new THREE.Vector3();
    /** pozycja dłoni w świecie (kość hand_r/hand_l; bez szkieletu — przy biodrze) */
    const dlon = (p: Postac, reka: 0 | 1, out: THREE.Vector3) => { const k = p.rig?.kosci[reka === 0 ? "hand_r" : "hand_l"]; if (k) { p.g.updateMatrixWorld(); return k.getWorldPosition(out); } return out.set(p.g.position.x, 1.0, p.g.position.z); };
    /** gest w kierunku punktu świata (kierunek przeliczony do układu postaci) */
    const gestDo = (p: Postac, reka: 0 | 1, wx: number, wy: number, wz: number, w = 1) => {
      const r = p.g.rotation.y, dx = wx - p.g.position.x, dz = wz - p.g.position.z, c = Math.cos(r), sn = Math.sin(r);
      gest(p, reka, [dx * c - dz * sn, wy, dx * sn + dz * c], w);
    };
    /** chód/bieg do celu ze stałą prędkością i animacją zgodną z przemieszczeniem (bez ślizgania), hamowanie przed celem */
    const idzDo = (p: Postac, cel: THREE.Vector3, vMax: number, dtL: number, patrz?: number) => {
      const dx = cel.x - p.g.position.x, dz = cel.z - p.g.position.z, d = Math.hypot(dx, dz);
      const v = d > 0.06 ? Math.min(vMax, d * 2.4) : 0;
      if (v > 0) { const k = Math.min(d, v * dtL) / d; p.g.position.x += dx * k; p.g.position.z += dz * k; }
      obrocDo(p.g, v > 0.6 ? Math.atan2(dx, dz) : patrz ?? p.g.rotation.y, dtL, 7);
      anim(p, v, dtL); return d;
    };
    // ławki rezerwowych: rezerwowi siedzą, trenerzy stoją w strefie technicznej
    const lawkowiSet = new Set<Postac>();
    // siedziska ławki: krzesełka wiaty z Blendera stały oparciami do boiska i w innym rozstawie — zasłaniały siedzących rezerwowych;
    // chowamy je i stawiamy fotele z generatora ubioru (realizm3d/lawkaMeczu3d) dokładnie pod siedzącymi (rozstaw 0,62 m)
    const krzeslaWiaty = schowajKrzeslaWiaty(stad.grupa), ROZ_LAWKI = krzeslaWiaty ? 0.62 : 0.85;
    if (krzeslaWiaty) for (const sd of ["dom", "gosc"] as const) {
      const kl = s.kluby[m[sd].klubId]; if (!kl) continue;
      try {
        const wyp = wyposazenieLawkiMeczu(s, kl, { temp: tempM, uefa: /Liga (Mistrzów|Europy|Konferencji)/.test(m.puchar?.nazwa ?? ""), reprezentacja: !!(meczKadry || zewn) });
        const g = siedziskaLawki(wyp, kl, 9, ROZ_LAWKI, sd === "dom" ? -12 : 6, SZ / 2 + 2.66); if (ust.lekka) uproscMaterialy(g); scena.add(g);
      } catch { /* bez siedzisk — jak dawniej */ }
    }
    const posadz = (p: Postac, sd: "dom" | "gosc", i: number) => {
      p.g.visible = true; p.g.position.set((sd === "dom" ? -12 : 6) + i * ROZ_LAWKI, p.rig ? 0 : -0.38, SZ / 2 + 2.6); p.g.rotation.y = Math.PI; p.g.userData.sd = sd; p.g.userData.lawkaI = i;
      if (!p.rig) { p.uda.forEach((u) => (u.rotation.x = -1.45)); p.lydki.forEach((l) => (l.rotation.x = 1.45)); } else { p.poza = "siedzi"; p.pozaT = 1; }
      lawkowiSet.add(p);
      // ławka: parka / kurtka / bluza / bezrękawnik w barwach klubu wg pogody (generator ubioru); w upale sama koszulka meczowa
      { const id = [...postacie].find(([, x]) => x === p)?.[0]; const k = stroje[sd].pole; if (id && p.rig) nalozWierzch(p.rig, wierzchLawki(wierzchRezerwowego({ id, wiek: s.zawodnicy[id]?.wiek }, warunkiUb(), strojUbioru({ baza: k.baza, dodatek: k.dodatek, wzor: k.wzor }, prodKl[sd])), otoP, id, warunkiUb().temp, [k.baza, k.dodatek ?? k.baza]), ust.lekka, (() => { const kl = s.kluby[m[sd].klubId]; return kl ? uriHerbuKlubu(kl) : undefined; })() /* 2.11.1: herb i znak producenta na kurtce rezerwowego */); }
    };
    const rozgrzewka = new Set<Postac>(); let rozgrzewkaStart = false, rozgWymus = false; // rezerwowi rozgrzewający się przy linii (2. połowa)
    const wstanZLawki = (p: Postac) => { // rezerwowy wchodzi: wstaje, prostuje nogi, zostaje zwykłym zawodnikiem
      if (!lawkowiSet.delete(p) && !rozgrzewka.delete(p)) return;
      zdejmijWierzch(p.rig); // wchodzący zdejmuje kurtkę albo znacznik
      p.g.position.y = 0; p.poza = "stoi"; p.pozaT = 0; p.uda.forEach((u) => (u.rotation.x = 0)); p.lydki.forEach((l) => (l.rotation.x = 0)); p.tulow.rotation.x = 0;
      p.g.position.set(0, 0, SZ / 2 + 0.6); p.g.visible = true; // wejście przy linii środkowej (strefa zmian)
    };
    for (const [zz, sd] of [[m.dom, "dom"], [m.gosc, "gosc"]] as const) zz.lawka.slice(0, 7).forEach((id, i) => posadz(postac(id, sd), sd, i));
    // ubiór sztabu (generator ubioru → ubiorSztabu3d): barwy klubu, pogoda i data meczu, regulamin ławki rozgrywek (UEFA, reprezentacja)
    const opUbSztabu = { data: dataMeczu, uefa: /Liga (Mistrzów|Europy|Konferencji)/.test(m.puchar?.nazwa ?? ""), reprezentacja: !!(meczKadry || zewn), ...(tempM != null ? { temp: tempM } : {}) };
    const odzSd = (sd: "dom" | "gosc") => { const kl = s.kluby[m[sd].klubId]; return kl ? { marka: prodKl[sd], herb: uriHerbuKlubu(kl), nazwa: kl.nazwa } : undefined; }; // 1.6.3: odzież sztabu w marce producenta, z herbem i nazwą
    const ubiorSztabuSd = (sd: "dom" | "gosc", rola: RolaSztabuLawki, osobaId: string) => { const kl = s.kluby[m[sd].klubId]; try { return kl ? ubiorSztabuKlubu(s, kl, rola, osobaId, { ...opUbSztabu, mecz: { stroj: stroje[sd].pole, zawodnicy: [stroje.dom.pole.baza, stroje.gosc.pole.baza, stroje.dom.br.baza, stroje.gosc.br.baza], sedziowie: [stroje.sedzia.baza] } }) : undefined; } catch { return undefined; } }; // 2.1.11: sztab ≠ koszulki obu drużyn, bramkarzy i sędziów
    const trenerzy = (["dom", "gosc"] as const).map((sd) => {
      const kTr = sd === "dom" ? m.dom.klubId : m.gosc.klubId;
      const ubT = ubiorSztabuSd(sd, "trener", kTr === s.mojKlub ? "trener-moj" : `trener-${kTr}`);
      const t = stworzPostac({ dna: dnaTreneraKlubu(s, kTr), budowa: kTr !== s.mojKlub && s.kluby[kTr] ? budowaTreneraKlubu(s.kluby[kTr]) : undefined, rola: "trener", osoba: kTr === s.mojKlub ? "trener-moj" : `trener-${kTr}`, koszulka: "#1d2536", spodenki: "#1d2536", getry: "#1d2536", nr: 0, seed: sd === "dom" ? 21 : 44, model: true, cywil: true, lekka: ust.lekka, ...(ubT ? opcjePostaciSztabu(ubT, odzSd(sd)) : {}) });
      if (ubT) { dodajAkcesoriaSztabu(t, ubT); dodajCzapkeISzalik(t, ubT); } // 1.12: czapka i szalik (kreator menedżera / pogoda)
      t.g.position.set(sd === "dom" ? -9 : 9, 0, SZ / 2 + 1.2); t.g.rotation.y = Math.PI; if (t.rig) t.rig.maniera = true; scena.add(t.g); return { t, sd };
    });
    // sędzia techniczny przy linii środkowej z elektroniczną tablicą (doliczony czas, numery przy zmianach)
    const techniczny = postacSedziego({ id: `techniczny-${idM}`, dna: obsSedz?.techniczny?.dna }, { dna: obsSedz?.techniczny?.dna ?? dnaSedziegoZapasowego(s, m.dom.klubId, "tech"), budowa: obsSedz?.techniczny ? budowaSedziego(obsSedz.techniczny, s.sezon) : undefined, rola: "sedzia", osoba: `techniczny-${idM}`, nr: 0, seed: 29, model: true, lekka: ust.lekka });
    techniczny.g.position.set(0, 0, SZ / 2 + 1.7); techniczny.g.rotation.y = Math.PI; scena.add(techniczny.g);
    techniczny.g.visible = obsSedz ? !!obsSedz.techniczny : szczebel === "ekstraklasa" || szczebel === "1liga" || szczebel === "2liga"; // techniczny tylko, gdy jest w obsadzie (III liga — bez technicznego; PP od 1/32 — z technicznym)
    const tabC = document.createElement("canvas"); tabC.width = 256; tabC.height = 128;
    const tabTex = new THREE.CanvasTexture(tabC); tabTex.colorSpace = THREE.SRGBColorSpace;
    const tablica = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.42, 0.05), new THREE.MeshBasicMaterial({ map: tabTex }));
    tablica.position.set(0, 2.3, 0.12); tablica.visible = false; techniczny.g.add(tablica); // nad głową — trzymana oburącz (klip trzymaSzal)
    const rysujTab = (a: string, b?: string) => {
      const g = tabC.getContext("2d")!; g.fillStyle = "#0b0b0b"; g.fillRect(0, 0, 256, 128); g.strokeStyle = "#444"; g.lineWidth = 6; g.strokeRect(3, 3, 250, 122);
      g.textAlign = "center"; g.textBaseline = "middle";
      if (b === undefined) { g.fillStyle = "#ff2a2a"; g.font = "bold 96px Arial"; g.fillText(a, 128, 70); }
      else { g.font = "bold 72px Arial"; g.fillStyle = "#ff2a2a"; g.fillText(a, 68, 68); g.fillStyle = "#2aff5a"; g.fillText(b, 188, 68); g.fillStyle = "#666"; g.fillRect(126, 18, 4, 92); }
      tabTex.needsUpdate = true;
    };
    let tabT = 0, tabDolicz = 0;
    // służba medyczna każdej drużyny (fizjoterapeuta z torbą, lekarz) w ubiorze sztabu klubu (kamizelka/kurtka medyczna z napisem,
    // barwy klubu): siedzą na skraju ławki, przy urazie wbiegają oboje — za zgodą sędziego (Przepis 5.3 IFAB), potem wracają na ławkę
    const medycy = (["dom", "gosc"] as const).map((sd) => {
      const klubId = m[sd].klubId;
      const osoba = (rola: "fizjoterapeuta" | "lekarz", i: number) => {
        const id = `${rola === "lekarz" ? "lekarz" : "fizjo"}-${klubId}`, ub = ubiorSztabuSd(sd, rola, id);
        const p = stworzPostac({ dna: osobaSztabuMeczu(s, klubId, rola === "lekarz" ? "lekarz" : "fizjo")?.dna ?? dnaOsoby("sztab", id), rola: "sztab", osoba: id, koszulka: "#1f8f4a", spodenki: "#1d2536", getry: "#1d2536", nr: 0, seed: 33 + i + (sd === "dom" ? 0 : 7), model: true, cywil: true, lekka: ust.lekka, ...(ub ? opcjePostaciSztabu(ub, odzSd(sd)) : {}) });
        const akc = ub ? dodajAkcesoriaSztabu(p, ub) : [];
        if (rola === "fizjoterapeuta" && !ub?.akcesoria.includes("torbaMedyczna")) { const torba = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.18), new THREE.MeshLambertMaterial({ color: 0xc81818 })); wDloni(p, 1, torba, 0.12); akc.push(torba); }
        if (p.rig) p.rig.maniera = true;
        const baza = new THREE.Vector3((sd === "dom" ? -12 : 6) + (7 + i) * ROZ_LAWKI, 0, SZ / 2 + 2.6); // skraj ławki, za rezerwowymi
        p.g.position.copy(baza); p.g.rotation.y = Math.PI; p.g.traverse((o) => (o.castShadow = false)); p.g.visible = !ust.lekka; scena.add(p.g);
        return { p, baza, siedzi: true };
      };
      return { sd, fizjo: osoba("fizjoterapeuta", 0), lekarz: osoba("lekarz", 1) };
    });
    let medAkt: (typeof medycy)[number] | undefined; // służba medyczna na boisku (drużyna kontuzjowanego)
    // wyjście z tunelu (tylko na początku meczu), mur przy rzucie wolnym
    let wyjscie = m.min === 0 && !m.koniec && !studio?.bezWyjscia ? 10 : 0;
    // 1.19 C: dresy/kurtki przy wyjściu z tunelu (silnik: generatorUbioru/wyjscie) — zdejmowane po hymnie albo przy powitaniu
    const wyjscieUb: Partial<Record<"dom" | "gosc", WyjscieDruzyny>> = {}; const wWierzchu = new Set<string>();
    const wyjscieDr = (sd: "dom" | "gosc") => (wyjscieUb[sd] ??= (() => { const k = stroje[sd].pole; try { return wyjscieDruzyny({ klubId: m[sd].klubId, klucz: `${m.dom.klubId}-${m.gosc.klubId}-${s.sezon}-${s.kolejka}`, kadra: !!meczKadry || !!zewn?.opis, hymn: !!opSt && opSt.plan.hymn !== "brak" }, warunkiUb(), strojUbioru({ baza: k.baza, dodatek: k.dodatek, wzor: k.wzor }, prodKl[sd])); } catch { return { wierzch: null, kto: "wszyscy" as const, zdejmuja: "przyPowitaniu" as const }; } })());
    if (wyjscie > 0) planszaBand(12); // bandy LED w barwach rozgrywek na wyjście drużyn
    // ——— spiker zawodów (engine/spiker → głos roli „spiker”): powitanie, zmiany, doliczony czas, frekwencja, komunikat o pirotechnice,
    // przerwa, koniec, wykonawcy w serii karnych; tylko przy normalnym tempie (≤ 2×), gdy na obiekcie jest nagłośnienie (oprawa szczebla) ———
    const spikerJest = spikerWl && !zewn && !ust.pusto && ust.widzowie > 0 && !studio && jestSpiker(op?.spiker, m.poziom);
    const mowSpiker = (t: string, emocje = 0.3) => { if (!spikerJest || !t || stan.current.predkosc > 2 || !stan.current.aktywny) return; try { mow(t, "spiker", { kto: `spiker-${kd.nazwa}`, plec: "M", emocje }); } catch { /* bez głosu */ } };
    const spk = { powitanie: false, przerwa: m.polowa > 1 || m.koniec, frek: m.polowa > 2 || (m.polowa === 2 && m.min >= 70), koniec: m.koniec, piro: 0, karny: "" };
    // ——— dzieci wyprowadzające (eskorta): Ekstraklasa, I i II liga, puchary, okazje — jedna siatka instancjonowana ———
    const eskorta: Eskorta3D | undefined = wyjscie > 0 && czyEskorta(m.poziom, { puchar: !!m.puchar, okazja: !!derbyN || !!zalobaN, pusto: ust.pusto, widzowie: ust.widzowie }) ? stworzEskorte(22, [stroje.dom.pole.baza, stroje.dom.pole.dodatek], osobyGrupy(s, m.dom.klubId, "eskorta", 22).map((o) => ({ dna: o.dna, wzrost: postacMeczu(o).budowa.wzrost }))) : undefined; // 2.1.19: dzieci akademii z rejestru stadionu
    if (eskorta) scena.add(eskorta.obiekt);
    const tunelEsk = new THREE.Vector3(0, 0, SZ / 2 + 4);
    // ——— kartki dla sztabu (engine/realizmMeczu.kartkiSztabuTeraz): sędzia podchodzi do strefy technicznej i pokazuje kartkę;
    // po czerwonej ukarany odchodzi na trybunę; kara zakazu ławki (trenerNaTrybunach) — trener od początku na trybunie, w strefie asystent ———
    const kartkiSztabuWidziane = new Set<string>(); const kolejkaSztabu: { p: Postac; typ: "zolta" | "czerwona" }[] = [];
    const miejsceNaTrybunie = (sd: "dom" | "gosc", i: number) => {
      const ob = (stad.obrysy ?? []).filter((b) => b.srZ > SZ / 2 && Math.abs(b.srX) < DL / 2 + 10).sort((a, b) => Math.abs(a.srX) - Math.abs(b.srX))[0];
      const x0 = (sd === "dom" ? -7 : 7) + i * 0.6;
      return ob ? new THREE.Vector3(Math.max(ob.min.x + 1, Math.min(ob.max.x - 1, x0)), ob.min.y + 0.15, ob.min.z + 1.1) : new THREE.Vector3((sd === "dom" ? -16 : 16) + i * 0.6, 0, SZ / 2 + 7.5);
    };
    const naTrybune = (p: Postac, sd: "dom" | "gosc", natychmiast: boolean) => { p.g.userData.trybuna = { cel: miejsceNaTrybunie(sd, p.g.userData.rolaSztabu === "asystent" ? 1 : 0), dojscie: !natychmiast }; };
    /** osoba na trybunie (po czerwonej / kara): najpierw schodzi do wyjścia przy ławce, potem siedzi w pierwszym rzędzie trybuny */
    const ruchTrybuny = (p: Postac, dtL: number): boolean => {
      const tr = p.g.userData.trybuna as { cel: THREE.Vector3; dojscie: boolean } | undefined; if (!tr) return false;
      if (tr.dojscie) { const d = idzDo(p, tmp2.set(tr.cel.x, 0, Math.min(tr.cel.z, SZ / 2 + 5.5)), 1.6, dtL); if (d < 0.4) tr.dojscie = false; return true; }
      p.g.position.copy(tr.cel); p.g.rotation.y = Math.PI; p.poza = "siedzi"; p.pozaT = 1; anim(p, 0, dtL); emocja(p, "neutralna", 0.5); return true;
    };
    const asystentSd = (sd: "dom" | "gosc") => sztabLawki.find((x) => x.g.userData.sd === sd && x.g.userData.rolaSztabu === "asystent");
    // stałe fragmenty jako sceny (karny, rożny, aut): gra stoi, zawodnicy ustawiają się, potem wykonanie; opóźnienie wznowienia po aucie/wybiciu
    const spray = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false })); spray.rotation.x = -Math.PI / 2; spray.position.y = 0.025; spray.visible = false; scena.add(spray);
    let staly: { typ: "karny" | "rozny" | "aut"; t: number; poz: THREE.Vector3; atak?: "dom" | "gosc"; wyk?: string } | null = null, koniecOpozn = 0, sprayT = 0;
    let trzymaj = 0, murCzekaj = 0, murPkt: THREE.Vector3 | null = null, murIds: string[] = [], murSi = -1, murSrodek0: THREE.Vector3 | null = null;
    // ——— służby: stewardzi w kamizelkach wzdłuż trybun, policja przy sektorze gości, radiowozy przed stadionem ———
    const plan = m.bezp?.plan;
    // 2.1.12: ubiór każdej osoby spoza drużyn z jednego źródła (ui/ubiorOsob → three/osoby3d): pogoda dnia meczu, rozgrywki, barwy
    const wOs: WarunkiOsoby = { temp: tempM ?? undefined, opad: ust.pogoda === "snieg" || ust.pogoda === "deszcz" ? ust.pogoda : null, grupa: meczKadry || zewn ? "kadra" : /Liga (Mistrzów|Europy|Konferencji)/.test(m.puchar?.nazwa ?? "") ? "uefa" : otoP.grupa };
    const barwyDom = (kd ? barwyKlubu(kd.nazwa) : [stroje.dom.pole.baza, stroje.dom.pole.dodatek]) as [string, string];
    const ileSteward = otoP.sluzby.ile; // wg szczebla: stewardzi (impreza masowa) albo porządkowi z klubu
    const stewardzi: { p: Postac; baza: THREE.Vector3 }[] = [];
    try { zapewnijLudziKlubu(s, m.dom.klubId); zapewnijLudziKlubu(s, m.gosc.klubId); } catch { /* rejestr ludzi świata — osoby tła */ }
    for (let i = 0; i < ileSteward; i++) {
      // łatka 1.6.7: kierownik ochrony i stewardzi z etatu klubu — te same osoby co sezon (wiek z rejestru); reszta — osoby tła
      // 2.1.18: każdy steward z rejestru stadionu (kierownik ochrony i etatowi z ludzi świata, reszta służby — stałe osoby stadionu)
      const om = osobaMeczu(s, m.dom.klubId, "steward", i), os = postacMeczu(om);
      const p = postacOsoby(otoP.sluzby.rodzaj, os.osoba ?? `steward-${m.dom.klubId}-${i}`, { ...wOs, kamizelka: otoP.sluzby.kolory[i % 2] }, { dna: os.dna, budowa: os.budowa, seed: 300 + i, lekka: ust.lekka }, false);
      // stewardzi parami (rozmawiają ze sobą), pary rozstawione wzdłuż czterech stron boiska
      const para = i >> 1, strona = para % 4, nPar = Math.max(1, Math.ceil(ileSteward / 2) / 4), obok = (i & 1) * 1.2; let x = 0, z = 0, ry = 0;
      if (strona < 2) { x = -DL / 2 + 6 + ((para >> 2) / nPar) * (DL - 12) + obok; z = (strona ? -1 : 1) * (SZ / 2 + 5.2); ry = strona ? Math.PI : 0; }
      else { z = -SZ / 2 + 6 + ((para >> 2) / nPar) * (SZ - 12) + obok; x = (strona === 2 ? -1 : 1) * (DL / 2 + 5.5); ry = strona === 2 ? -Math.PI / 2 : Math.PI / 2; }
      p.g.userData.ry0 = ry;
      p.g.traverse((o) => (o.castShadow = false)); // daleko od kamery — bez przebiegu cieni
      if (p.rig) { p.rig.maniera = true; if (p.rig.styl?.telefon) { const tel = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.14, 0.012), new THREE.MeshBasicMaterial({ color: 0x111418 })); wDloni(p, 0, tel, 0.06); p.g.userData.telefon = true; } }
      p.g.userData.lm = om; // charakter (surowość: tempo reakcji na wtargnięcie), zachowanie (chód)
      p.g.position.set(x, 0, z); p.g.rotation.y = ry; scena.add(p.g); stewardzi.push({ p, baza: new THREE.Vector3(x, 0, z) });
    }
    const ilePolicji = otoP.policja.ile; // wg szczebla i planu zabezpieczenia (klasa B — bez policji)
    const policja: { p: Postac; baza: THREE.Vector3 }[] = [];
    for (let i = 0; i < ilePolicji; i++) {
      // 2.1.18: cały oddział z komendy miasta gospodarza (rejestr miasta — te same osoby bez względu na rywala); postawa z charakteru
      const om = osobaMeczu(s, m.dom.klubId, "policjant", i), os = postacMeczu(om);
      const p = postacOsoby("policjant", os.osoba, { ...wOs, tarcze: otoP.policja.tarcze }, { dna: os.dna, budowa: os.budowa, seed: 500 + i, lekka: ust.lekka }, false); p.g.traverse((o) => (o.castShadow = false)); if (p.rig) p.rig.maniera = !ust.derby && postawaPolicji(om) === "spokojna"; p.g.userData.lm = om;
      const tarcza = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.8, 0.04), new THREE.MeshLambertMaterial({ color: 0xbfd4ff, transparent: true, opacity: 0.55 })); tarcza.rotation.x = Math.PI / 2; if (otoP.policja.tarcze) wDloni(p, 1, tarcza, 0.05);
      const x = DL / 2 - 4 - (i % 6) * 1.1, z = -SZ / 2 - 5.2 - Math.floor(i / 6) * 1.1;
      p.g.position.set(x, 0, z); p.g.rotation.y = Math.PI; scena.add(p.g); policja.push({ p, baza: new THREE.Vector3(x, 0, z) });
    }
    // 2.1.12: ratownicy (zabezpieczenie medyczne imprezy masowej) przy narożnikach, przodem do boiska — ubiór z jednego źródła
    const ratownicy: Postac[] = [];
    for (let i = 0; i < otoP.ratownicy; i++) {
      const om = osobaMeczu(s, m.dom.klubId, "ratownik", i), os = postacMeczu(om); // 2.1.18: zespół medyczny stadionu (stałe osoby)
      const p = postacOsoby("ratownik", os.osoba, wOs, { dna: os.dna, budowa: os.budowa, seed: 600 + i, lekka: ust.lekka }, false); p.g.userData.lm = om;
      const x = (i % 2 ? 1 : -1) * (DL / 2 + 3.2), z = (i < 2 ? 1 : -1) * (SZ / 2 + 3.4);
      p.g.position.set(x, 0, z); p.g.rotation.y = Math.atan2(-x, -z); p.g.traverse((o) => (o.castShadow = false)); scena.add(p.g); ratownicy.push(p);
    }
    // 2.1.18: straż pożarna (impreza masowa — sprzęt gaśniczy i siły wg opinii PSP) przy narożniku po stronie gospodarzy, z gaśnicami
    const strazacy: Postac[] = [];
    for (let i = 0; i < otoP.strazacy; i++) {
      const om = osobaMeczu(s, m.dom.klubId, "strazak", i), os = postacMeczu(om);
      const p = postacOsoby("strazak", os.osoba, wOs, { dna: os.dna, budowa: os.budowa, seed: 640 + i, lekka: ust.lekka }); p.g.userData.lm = om;
      const x = -(DL / 2 + 5.4) + (i % 2) * 1.1, z = -(SZ / 2 - 2.5) + Math.floor(i / 2) * 1.3;
      p.g.position.set(x, 0, z); p.g.rotation.y = Math.atan2(-x, -z); p.g.traverse((o) => (o.castShadow = false)); scena.add(p.g); strazacy.push(p);
    }
    if (otoP.strazacy) { // wóz gaśniczy przed stadionem (obok radiowozów, po drugiej stronie)
      const w = new THREE.Group(), mR = new THREE.MeshStandardMaterial({ color: 0xc4161c, roughness: 0.4, metalness: 0.2 }), mB = new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.5 });
      const kab = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.6, 2.5), mR); kab.position.set(3.2, 1.5, 0); w.add(kab);
      const zab = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.9, 2.5), mR); zab.position.set(-0.6, 1.65, 0); w.add(zab);
      const pas = new THREE.Mesh(new THREE.BoxGeometry(7.45, 0.22, 2.52), mB); pas.position.y = 1.05; w.add(pas);
      const kog = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.16, 0.3), new THREE.MeshBasicMaterial({ color: 0x3a7bff })); kog.position.set(3.2, 2.9, 0); w.add(kog);
      for (const x of [-2.4, 0.6, 3.2]) for (const zz of [-1.25, 1.25]) { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 16), new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.9 })); k.rotation.x = Math.PI / 2; k.position.set(x, 0.5, zz); w.add(k); }
      w.position.set(-DL / 2 - 18, 0, -SZ / 2 - 26); scena.add(w);
    }
    // 2.1.18: policja konna (mecz podwyższonego ryzyka z policją w planie) — sekcja konna z komendy miasta gospodarza przy sektorze gości
    const konni: { kon: Kon3D; jezdziec: Postac; baza: THREE.Vector3 }[] = [];
    for (let i = 0; i < otoP.konni; i++) {
      const om = osobaMeczu(s, m.dom.klubId, "konny", i), os = postacMeczu(om);
      const kon = zbudujKonia(om.dna, { rozdzielczosc: ust.lekka ? 2048 : 4096 }); // 4K: profil najwyższy; lekki — 2048
      const j = postacOsoby("policjant", os.osoba, { ...wOs, konny: true }, { dna: os.dna, budowa: os.budowa, seed: 560 + i, lekka: ust.lekka }, false); j.g.userData.lm = om;
      j.poza = "siedzi"; j.pozaT = 999; kon.siodlo.add(j.g); // 2.1.19: jeździec w siodle konia (punkt siedziska z modelu konia; dosiad nakładany po animacji)
      const x = DL / 2 - 13 - i * 2.6, z = -SZ / 2 - 6.2;
      kon.g.position.set(x, 0, z); kon.g.rotation.y = -Math.PI / 2 + (i % 2 ? 0.25 : -0.2); kon.g.traverse((o) => (o.castShadow = false)); scena.add(kon.g);
      konni.push({ kon, jezdziec: j, baza: new THREE.Vector3(x, 0, z) });
    }
    // 2.1.19: loża VIP (środek trybuny głównej): goście klubu z rejestru stadionu (grupa „vip” — te same osoby na każdym meczu
    // gospodarzy), przeszklony front, ścianki boczne i daszek. Krzesełka loży wyłączone z tłumu (zbudujStadion: lozaVip).
    const vipy: Postac[] = [], lozaKrz: THREE.Group[] = [];
    if (stad.lozaVip && !ust.pusto) {
      const mz = stad.lozaVip, nM = mz.length / 3, ile = Math.min(ust.lekka ? 3 : 6, nM);
      const idx = Array.from({ length: nM }, (_, i) => i).sort((a, b) => (mz[a * 3 + 1] - mz[b * 3 + 1]) * 10 + Math.abs(mz[a * 3]) - Math.abs(mz[b * 3]));
      for (let i = 0; i < ile; i++) { const k = idx[i], om = osobaMeczu(s, m.dom.klubId, "vip", i), os = postacMeczu(om);
        const p = postacOsoby("vip", os.osoba, wOs, { dna: os.dna, budowa: os.budowa, seed: 600 + i, lekka: ust.lekka }, false); p.g.userData.lm = om;
        const krz = new THREE.Group(); krz.position.set(mz[k * 3], mz[k * 3 + 1] - 0.5, mz[k * 3 + 2]); krz.userData.siedziskoY = mz[k * 3 + 1] + 0.02; krz.rotation.y = Math.atan2(-mz[k * 3], -mz[k * 3 + 2]); // krzesełko (animacja postaci ustawia tylko pozę)
        p.poza = "siedzi"; p.pozaT = 999; krz.add(p.g); scena.add(krz); vipy.push(p); lozaKrz.push(krz); }
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, zN = 0, zF = 0, yN = Infinity;
      for (let i = 0; i < nM; i++) { const x = mz[i * 3], y = mz[i * 3 + 1], z = mz[i * 3 + 2]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); if (y < yN) { yN = y; zN = z; } if (y >= y1) zF = z; }
      const zn = Math.sign(zN) || 1, zPrz = zN - zn * 0.6, szyba = new THREE.MeshPhysicalMaterial({ color: "#a9bccd", transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0, side: THREE.DoubleSide, depthWrite: false });
      const rama = new THREE.MeshStandardMaterial({ color: "#2b2f36", roughness: 0.5, metalness: 0.6 }), loza = new THREE.Group(); loza.name = "lozaVip";
      const front = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0 + 1.2, 1.05), szyba); front.position.set((x0 + x1) / 2, yN - 0.35 + 0.52, zPrz); loza.add(front);
      const listwa = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0 + 1.2, 0.05, 0.06), rama); listwa.position.set((x0 + x1) / 2, yN - 0.35 + 1.05, zPrz); loza.add(listwa);
      const gl = Math.abs(zF - zN) + 1.4;
      for (const sx of [x0 - 0.6, x1 + 0.6]) { const sc = new THREE.Mesh(new THREE.PlaneGeometry(gl, (y1 - yN) + 2.6), szyba); sc.rotation.y = Math.PI / 2; sc.position.set(sx, (yN + y1) / 2 + 0.6, (zN + zF) / 2); loza.add(sc);
        const sl = new THREE.Mesh(new THREE.BoxGeometry(0.06, (y1 - yN) + 2.6, 0.06), rama); sl.position.set(sx, (yN + y1) / 2 + 0.6, zPrz); loza.add(sl); }
      const dach = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0 + 1.3, 0.08, gl), rama); dach.position.set((x0 + x1) / 2, y1 + 1.95, (zN + zF) / 2); loza.add(dach);
      scena.add(loza);
    }
    // 2.1.18: maskotka klubu gospodarzy (tylko gdy klub ją ma: tożsamość klubu / sklep kibica) — osoba w stroju z rejestru stadionu
    let maskotka: Maskotka3D | null = null;
    { const sk = s.mojKlub === m.dom.klubId ? s.sklepKibica?.maskotka : undefined, nazwaM = sk ? `${sk.zwierze} ${sk.imie}` : s.kluby[m.dom.klubId]?.tozsamosc?.maskotka;
      if (nazwaM && !ust.pusto) { const om = osobaMeczu(s, m.dom.klubId, "maskotka", 0); maskotka = zbudujMaskotke(nazwaM, barwyDom, { energia: om.charakter.energia, humor: om.charakter.humor, numer: String(1 + (om.dna % 99)), ultra: !ust.lekka, ziarno: om.dna }); maskotka.g.userData.lm = om;
        maskotka.g.position.set(-(DL / 2 - 9), 0, SZ / 2 + 3.4); maskotka.g.rotation.y = Math.PI; scena.add(maskotka.g); } }
    // B45: dalekie postacie służb jako uproszczona sylwetka (1 siatka z kolorami wierzchołków zamiast ~10 siatek ze szkieletem)
    const sylwetki: { p: Postac; s: THREE.Mesh; d: number }[] = [];
    const ostKamLod = new THREE.Vector3(0, -999, 0);
    const matSylw = new THREE.MeshLambertMaterial({ vertexColors: true });
    // d — odległość od kamery (m), od której postać rysowana jest jako sylwetka (mnożnik jakości w pętli)
    const sylwetka = (p: Postac, gora: string, dol: string, nogi?: string, d = 52) => {
      const czesci: [THREE.BufferGeometry, string][] = nogi
        ? [[new THREE.CylinderGeometry(0.2, 0.17, 0.62, 7).translate(0, 1.2, 0), gora], [new THREE.CylinderGeometry(0.17, 0.15, 0.3, 7).translate(0, 0.78, 0), dol], [new THREE.CylinderGeometry(0.15, 0.1, 0.64, 7).translate(0, 0.32, 0), nogi], [new THREE.SphereGeometry(0.12, 7, 5).translate(0, 1.65, 0), "#c99a78"]]
        : [[new THREE.CylinderGeometry(0.2, 0.17, 0.62, 7).translate(0, 1.2, 0), gora], [new THREE.CylinderGeometry(0.16, 0.12, 0.86, 7).translate(0, 0.45, 0), dol], [new THREE.SphereGeometry(0.12, 7, 5).translate(0, 1.65, 0), "#c99a78"]];
      const geos = czesci.map(([g, k]) => { const c = new THREE.Color(k), n = g.getAttribute("position").count, kol = new Float32Array(n * 3); for (let j = 0; j < n; j++) c.toArray(kol, j * 3); g.setAttribute("color", new THREE.BufferAttribute(kol, 3)); return g.toNonIndexed(); });
      const pos: number[] = [], kol: number[] = [], nor: number[] = [];
      for (const g of geos) { pos.push(...(g.getAttribute("position").array as Float32Array)); kol.push(...(g.getAttribute("color").array as Float32Array)); nor.push(...(g.getAttribute("normal").array as Float32Array)); g.dispose(); }
      const bg = new THREE.BufferGeometry(); bg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); bg.setAttribute("color", new THREE.Float32BufferAttribute(kol, 3)); bg.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      const sm = new THREE.Mesh(bg, matSylw); sm.visible = false; p.g.add(sm); sylwetki.push({ p, s: sm, d });
    };
    const sylwetkaOsoby = (p: Postac, d?: number) => { const u = p.g.userData.ubiorOsoby as UbiorOsoby | undefined; if (u) sylwetka(p, u.koszulka, u.spodnie, u.spodnie, d); else sylwetka(p, "#2b3038", "#1d2536", "#1d2536", d); }; // 2.1.12: LOD w kolorach ubioru osoby
    stewardzi.forEach((x) => sylwetkaOsoby(x.p)); policja.forEach((x) => sylwetkaOsoby(x.p)); ratownicy.forEach((p) => sylwetkaOsoby(p)); strazacy.forEach((p) => sylwetkaOsoby(p));
    if (ilePolicji) for (let i = 0; i < otoP.policja.radiowozy; i++) { // radiowozy / suki policyjne za trybuną gości
      const v = new THREE.Group(); const kar = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2, 1.9), new THREE.MeshLambertMaterial({ color: 0xf2f2f2 })); kar.position.y = 1.1; v.add(kar);
      const pas = new THREE.Mesh(new THREE.BoxGeometry(4.62, 0.35, 1.92), new THREE.MeshLambertMaterial({ color: 0x1846b8 })); pas.position.y = 0.9; v.add(pas);
      const kog = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.15, 0.3), new THREE.MeshBasicMaterial({ color: 0x3a7bff })); kog.position.y = 2.2; v.add(kog);
      v.position.set(DL / 2 + 16 + i * 5.5, 0, -SZ / 2 - 26); scena.add(v);
    }
    // armatka wodna („polewaczka") — tylko mecze podwyższonego ryzyka; użyta przy poważnej zadymie
    let armatka: THREE.Group | undefined, strumien: THREE.Mesh | undefined, armatkaT = 0;
    if (ust.derby && !ust.pusto && ust.widzowie > 0) {
      armatka = new THREE.Group();
      const mB = new THREE.MeshLambertMaterial({ color: 0xeef0f3 }), mN = new THREE.MeshLambertMaterial({ color: 0x1846b8 }), mC = new THREE.MeshLambertMaterial({ color: 0x222222 });
      const kab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.6, 2.5), mB); kab.position.set(3.4, 1.5, 0); armatka.add(kab);
      const zb = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.8, 2.5), mB); zb.position.set(-0.6, 1.6, 0); armatka.add(zb);
      const pas = new THREE.Mesh(new THREE.BoxGeometry(8.05, 0.4, 2.52), mN); pas.position.y = 1.2; armatka.add(pas);
      for (const [x, z] of [[3.4, 1.3], [3.4, -1.3], [-1.8, 1.3], [-1.8, -1.3], [0.2, 1.3], [0.2, -1.3]]) { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.4, 12), mC); k.rotation.x = Math.PI / 2; k.position.set(x, 0.55, z); armatka.add(k); }
      const wieza = new THREE.Group(); wieza.position.set(1.8, 3.1, 0); armatka.add(wieza);
      const lufa = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 1.4, 8), mC); lufa.rotation.z = Math.PI / 2; lufa.position.x = 0.6; wieza.add(lufa);
      const kog = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.18, 0.4), new THREE.MeshBasicMaterial({ color: 0x3a7bff })); kog.position.set(3.4, 2.9, 0); armatka.add(kog);
      strumien = new THREE.Mesh(new THREE.ConeGeometry(0.6, 14, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.5, depthWrite: false }));
      strumien.rotation.z = Math.PI / 2; strumien.position.x = 8; strumien.visible = false; wieza.add(strumien);
      armatka.position.set(DL / 2 + 12, 0, -SZ / 2 - 17); armatka.rotation.y = Math.PI * 0.85; scena.add(armatka);
    }
    const sektorGosci = (m.sektorGosci ?? 0) > 0 || m.komentarz.some((c) => c.tekst.startsWith("🧱")); // stare zapisy: z komentarza
    // „klatka" gości: sektor ogrodzony płotem 2,2 m (wymóg PZPN) w narożniku, kibice w barwach gości skaczą przy dopingu
    const gosciFani: THREE.InstancedMesh | undefined = (() => {
      if (m.zgodaMecz || ust.pusto || ust.widzowie <= 0 || !(sektorGosci || ust.derby) || kdS.pojemnosc >= 3000) return undefined; // mecz zgody — klatka pusta
      const x0 = DL / 2 - 14, z0 = -SZ / 2 - 5.5, szer = 14, gl = 9;
      const mPlot = new THREE.MeshBasicMaterial({ color: 0x9aa3ad, wireframe: true, transparent: true, opacity: 0.55 });
      for (const [px, pz, w, rot] of [[x0 + szer / 2, z0, szer, 0], [x0, z0 - gl / 2, gl, Math.PI / 2], [x0 + szer, z0 - gl / 2, gl, Math.PI / 2]] as [number, number, number, number][]) {
        const p = new THREE.Mesh(new THREE.PlaneGeometry(w, 2.2, Math.round(w * 2), 5), mPlot); p.position.set(px, 1.1 + 1.5, pz); p.rotation.y = rot; scena.add(p);
        const szpic = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, 0.06), new THREE.MeshBasicMaterial({ color: 0x555b63 })); szpic.position.set(px, 3.7, pz); szpic.rotation.y = rot; scena.add(szpic);
      }
      const n = ust.derby ? 140 : 60;
      const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.45, 1.05, 0.35), new THREE.MeshLambertMaterial({ color: 0xffffff }), n);
      const c1 = new THREE.Color(stroje.gosc.pole.baza), c2 = new THREE.Color(stroje.gosc.pole.dodatek), mat = new THREE.Matrix4();
      const zg = (m.wsparcie?.gosc ?? []).map((w) => [new THREE.Color(w.kolory[0]), new THREE.Color(w.kolory[1])]);
      for (let i = 0; i < n; i++) { mat.setPosition(x0 + 0.6 + Math.random() * (szer - 1.2), 2.2 + Math.floor(i / 35) * 0.7, z0 - 0.8 - Math.floor(i / 35) * 1.6 - Math.random() * 0.8); im.setMatrixAt(i, mat);
        const zgoda = zg.length && i % 4 === 3 ? zg[i % zg.length] : null; // co czwarty kibic w barwach zgody (bluzy, koszulki z herbem)
        im.setColorAt(i, zgoda ? zgoda[i % 2] : i % 3 ? c1 : c2); }
      // szaliki nad głowami (pół na pół przy zgodach) — unoszone przy dopingu
      const sz = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 0.12, 0.04), new THREE.MeshLambertMaterial({ color: 0xffffff }), n);
      for (let i = 0; i < n; i++) { mat.setPosition(x0 + 0.6 + (i * 0.37) % (szer - 1.2), 3.05 + Math.floor(i / 35) * 0.7, z0 - 0.8 - Math.floor(i / 35) * 1.6); sz.setMatrixAt(i, mat); sz.setColorAt(i, zg.length && i % 3 === 0 ? zg[i % zg.length][i % 2] : i % 2 ? c1 : c2); }
      sz.visible = false; scena.add(sz); (im as any).szaliki = sz;
      scena.add(im); return im;
    })();
    // oflagowanie: flagi dzielnic, fanklubów i grup — gospodarze za bramką i wzdłuż trybuny głównej, goście na płocie klatki
    const uFlagi = { value: 0 };
    const herbDom = (kd.herbWlasny ?? uriObrazka(HERBY[kluczHerbu(kd) ?? ""])), herbGosc = (kg.herbWlasny ?? uriObrazka(HERBY[kluczHerbu(kg) ?? ""]));
    const flagaMesh = (tekst: string, k1: string, k2: string, w: number, druga?: [string, string], f?: Flaga, herbUri?: string) => {
      const prop = f ? Math.min(6, Math.max(1.5, proporcjaFlagi(f))) : 4; // płot 4:1, transparent 6:1, sektorówka / flaga na kiju 1,5:1
      const c = document.createElement("canvas"); c.width = 384; c.height = Math.round(384 / prop); const g = c.getContext("2d")!;
      if (f) rysujFlage(g, f, 384, c.height); else {
      g.fillStyle = k1; g.fillRect(0, 0, 384, 96); g.fillStyle = k2; g.fillRect(0, 0, 384, 16); g.fillRect(0, 80, 384, 16);
      if (druga) { g.fillStyle = druga[0]; g.fillRect(192, 0, 192, 96); g.fillStyle = druga[1]; g.fillRect(192, 0, 192, 16); g.fillRect(192, 80, 192, 16); g.fillStyle = "#ffffff"; g.fillRect(189, 0, 6, 96); } // flaga zgody — pół na pół
      const jasny = new THREE.Color(k1); g.fillStyle = jasny.r * 0.3 + jasny.g * 0.59 + jasny.b * 0.11 > 0.55 ? "#111" : "#fff";
      g.font = `bold ${tekst.length > 16 ? 28 : 38}px Arial`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(tekst.slice(0, 24), 192, 50); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      let herbIm: HTMLImageElement | null = null;
      if (f) naFontyFlag(f, () => { rysujFlage(g, f, 384, c.height, herbIm); t.needsUpdate = true; });
      if (f) naHerbFlagi(f, herbUri, (im) => { herbIm = im; rysujFlage(g, f, 384, c.height, im); t.needsUpdate = true; }); // herb klubu z assets zamiast tarczy // krój gotyk/pędzel: odrysuj po wczytaniu fontu
      // flaga falująca na wietrze / przy dopingu (wierzchołki przesuwane w shaderze, wspólny czas)
      const mf = new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide });
      mf.onBeforeCompile = (sh) => { sh.uniforms.uCzasF = uFlagi; sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float uCzasF;").replace("#include <begin_vertex>", `#include <begin_vertex>
float fw = (position.x / ${w.toFixed(2)} + 0.5); transformed.z += sin(uCzasF * 3.1 + position.x * 2.2 + position.y * 1.5) * 0.09 * fw + sin(uCzasF * 5.3 + position.x * 4.0) * 0.03 * fw; transformed.y += sin(uCzasF * 2.0 + position.x) * 0.03 * fw;`); };
      mf.customProgramCacheKey = () => "flaga" + w.toFixed(2);
      czytelnaZObuStron(mf); // napis czytelny także od tyłu (kamera TV za barierką trybuny głównej)
      return new THREE.Mesh(new THREE.PlaneGeometry(w, w / prop, 10, 2), mf);
    };
    if (!ust.pusto && ust.widzowie > 0 && m.kultura) {
      const fd = m.kultura.dom.flagi;
      // płot młyna za bramką (2 rzędy po 15) + barierka trybuny głównej (2 rzędy po 20)
      fd.forEach((f, i) => {
        const fl = flagaMesh(f.tekst, f.kolory[0], f.kolory[1], 3.6, f.kolory2, f.wyglad?.ks === "kij" || f.wyglad?.ks === "sektorowka" ? { ...f, wyglad: { ...f.wyglad, ks: "plot" } } : f, herbDom); // na płocie: wygląd prawdziwej flagi w proporcji płotu
        const zaBramka = i % 3 !== 2, nr = zaBramka ? Math.floor(i / 3) * 2 + (i % 3) : Math.floor(i / 3);
        if (zaBramka) { const rz = Math.floor(nr / 15), poz = nr % 15; fl.position.set(-DL / 2 - 6.6 - rz * 0.6, 1.2 + rz * 1.15, -28 + poz * 4); fl.rotation.y = Math.PI / 2; }
        else { const rz = Math.floor(nr / 20), poz = nr % 20; fl.position.set(-42 + poz * 4.4, 1.15 + rz * 1.15, SZ / 2 + 6.3 + rz * 0.6); fl.rotation.y = Math.PI; }
        scena.add(fl);
      });
      // flagi zgód / układów obok flag klubów (klatka gości: na drugim rzędzie płotu; gospodarze: na barierce za bramką)
      (m.wsparcie?.gosc ?? []).slice(0, 4).forEach((w, i) => { const fl = flagaMesh(w.nazwa.toUpperCase(), w.kolory[0], w.kolory[1], 3); fl.position.set(DL / 2 - 12.5 + i * 3.3, 2.6, -SZ / 2 - 5.5); scena.add(fl); });
      (m.wsparcie?.dom ?? []).slice(0, 8).forEach((w, i) => { const fl = flagaMesh(w.nazwa.toUpperCase(), w.kolory[0], w.kolory[1], 3.4); fl.position.set(-DL / 2 - 6.9, 3.6, -14 + i * 4); fl.rotation.y = Math.PI / 2; scena.add(fl); });
      if (sektorGosci) [...m.kultura.gosc.flagi.filter((f) => f.typ === "ekipa"), ...m.kultura.gosc.flagi.filter((f) => f.typ !== "ekipa")].slice(0, 4).forEach((f, i) => {
        const fl = flagaMesh(f.tekst, f.kolory[0], f.kolory[1], 3, f.kolory2, f.wyglad?.ks === "plot" || !f.wyglad?.ks ? f : { ...f, wyglad: { ...f.wyglad!, ks: "plot" } }, herbGosc); fl.position.set(DL / 2 - 12.5 + i * 3.3, 1.5, -SZ / 2 - 5.4); scena.add(fl);
      });
      // flagi na kijach: prawdziwe flagi (najpierw te odczytane jako „na kiju”, potem ekipy i grupy) w młynie i w klatce gości
      const naKij = (fl: Flaga[], ile: number) => [...fl.filter((f) => f.wyglad?.ks === "kij"), ...fl.filter((f) => f.wyglad?.ks !== "kij" && f.typ !== "zgoda")].slice(0, ile)
        .map((f) => ({ ...f, wyglad: { u: f.wyglad?.u ?? "obszycie", k: f.wyglad?.k ?? [f.kolory[0], f.kolory[1]], n: f.wyglad?.n, sym: f.wyglad?.sym, font: f.wyglad?.font, ks: "kij" as const } }));
      const kijMat = new THREE.MeshLambertMaterial({ color: 0x2a2a2a });
      const flagaNaKiju = (f: Flaga, x: number, y: number, z: number, rotY: number, herbUri?: string) => {
        const g = new THREE.Group(), kij = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.6, 6), kijMat); kij.position.y = 1.3; g.add(kij);
        const fl = flagaMesh(f.tekst, f.kolory[0], f.kolory[1], 1.5, f.kolory2, f, herbUri); fl.position.set(0.77, 2.15, 0); g.add(fl);
        g.position.set(x, y, z); g.rotation.y = rotY; scena.add(g);
      };
      const obM = obrysMlyna();
      naKij(fd, m.kultura.dom.realne ? 8 : 4).forEach((f, i) => {
        const t = 0.25 + (i % 2) * 0.3; // dwa „piętra” młyna
        if (obM && Math.abs(obM.srX) > DL / 2) flagaNaKiju(f, obM.max.x - t * (obM.max.x - obM.min.x), obM.min.y + t * (obM.max.y - obM.min.y) + 0.4, obM.min.z + ((i + 0.5) / 8) * (obM.max.z - obM.min.z), Math.PI / 2, herbDom);
        else flagaNaKiju(f, -DL / 2 - 9 - (i % 2) * 2, 2 + (i % 2) * 1.2, -14 + i * 4, Math.PI / 2, herbDom);
      });
      if (sektorGosci) naKij(m.kultura.gosc.flagi, 2).forEach((f, i) => flagaNaKiju(f, DL / 2 - 11 + i * 6, 2.2, -SZ / 2 - 7, 0, herbGosc));
    }
    // gniazdowi (prowadzący doping): na podeście przodem do młyna, plecami do boiska, z megafonem; drugi w klatce gości
    const gniazdowi: { p: Postac; baza: THREE.Vector3; gosc: boolean }[] = [];
    const megafon = () => { const g = new THREE.Group(); const lej = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.32, 12, 1, true), new THREE.MeshLambertMaterial({ color: 0xf2f2f2, side: THREE.DoubleSide })); lej.rotation.x = Math.PI / 2; lej.position.z = 0.2; g.add(lej); return g; };
    if (!ust.pusto && ust.widzowie > 0 && (m.kultura?.dom.gniazdowy || ust.derby)) {
      const pod = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.8, 1.2), new THREE.MeshLambertMaterial({ color: 0x3a3f47 })); pod.position.set(-DL / 2 - 5.2, 0.4, 0); scena.add(pod);
      const gD = postacSwiata(s, m.dom.klubId, "gniazdowy", 0, { rola: "kibic", kontekst: m.dom.klubId, nr: 0, osoba: `gniazdowy-${m.dom.klubId}` }); // łatka 1.6.7: ten sam gniazdowy co sezon (starzeje się; następca z ultrasów)
      const p = postacOsoby("gniazdowy", gD.osoba ?? `gniazdowy-${m.dom.klubId}`, { ...wOs, barwy: [stroje.dom.pole.baza, stroje.dom.pole.dodatek] }, { dna: gD.dna, budowa: gD.budowa, seed: 401, lekka: ust.lekka });
      p.g.position.set(-DL / 2 - 5.2, 0.8, 0); p.g.rotation.y = -Math.PI / 2; scena.add(p.g); gniazdowi.push({ p, baza: p.g.position.clone(), gosc: false });
      if (sektorGosci) {
        const gG = postacSwiata(s, m.gosc.klubId, "gniazdowy", 0, { rola: "kibic", kontekst: m.gosc.klubId, nr: 0, osoba: `gniazdowy-${m.gosc.klubId}` });
        const q = postacOsoby("gniazdowy", gG.osoba ?? `gniazdowy-${m.gosc.klubId}`, { ...wOs, barwy: [stroje.gosc.pole.baza, stroje.gosc.pole.dodatek] }, { dna: gG.dna, budowa: gG.budowa, seed: 402, lekka: ust.lekka });
        q.g.position.set(DL / 2 - 7, 1.6, -SZ / 2 - 6.4); q.g.rotation.y = Math.PI; scena.add(q.g); gniazdowi.push({ p: q, baza: q.g.position.clone(), gosc: true });
      }
    }
    let ostGniazdo = m.komentarz.length;
    // zamaskowani pirotechnicy: czarne peleryny, kominiarki, race w górze (pokazywani przy każdej pirotechnice)
    const pirotechnicy: { p: Postac; raca: THREE.Mesh }[] = [];
    if (race && !ust.pusto) for (let i = 0; i < (ust.lekka ? 4 : 8); i++) {
      const os = postacMeczu(osobaMeczu(s, m.dom.klubId, "ultras", i)); // 2.1.18: ultrasi gospodarzy z rejestru (4 z ludzi świata + reszta grupy)
      const p = postacOsoby("pirotechnik", os.osoba, wOs, { dna: os.dna, budowa: os.budowa, seed: 700 + i, lysy: true, lekka: ust.lekka }, false); // kominiarka z ubioru osoby
      const peleryna = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.1, 10, 1, true), new THREE.MeshLambertMaterial({ color: 0x18181c, side: THREE.DoubleSide })); peleryna.position.y = 1.35; if (p.rig) { const k = p.rig.korzen.getObjectByName("spine_03"); if (k) { peleryna.position.y = -0.1; k.add(peleryna); } else p.g.add(peleryna); } else { peleryna.position.y = 0.35; p.tulow.add(peleryna); }
      const raca = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.35, 6), new THREE.MeshBasicMaterial({ color: 0xff2a10 })); wDloni(p, 0, raca, 0.08);
      const blask = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff5a1a, transparent: true, opacity: 0.9 })); blask.position.y = -0.2; raca.add(blask);
      p.g.visible = false; scena.add(p.g); pirotechnicy.push({ p, raca: blask });
    }
    // akcje specjalne kibiców: dach trybuny, dron z flagą, balony z transparentem, płonąca kukła
    const efekty: { obj: THREE.Object3D; t: number; typ: string; g: THREE.Object3D }[] = [];
    const timery: ReturnType<typeof setTimeout>[] = [];
    const usunGrupe = (g: THREE.Object3D) => { // koniec akcji kibiców: z efektów, ze sceny i z pamięci GPU
      for (let i = efekty.length - 1; i >= 0; i--) if (efekty[i].g === g) efekty.splice(i, 1);
      scena.remove(g); const tmpS = new THREE.Scene(); tmpS.add(g); zwolnijWidok(undefined, tmpS);
    };
    let ostWiz = "";
    const pokazWizual = (typ: string, sektor: "gospodarzy" | "gosci") => {
      const kol = sektor === "gosci" ? stroje.gosc.pole : stroje.dom.pole;
      const zS = sektor === "gosci" ? -SZ / 2 - 10 : SZ / 2 + 12, xS = sektor === "gosci" ? DL / 2 - 8 : -6;
      const g = new THREE.Group();
      if (typ === "dach") { for (let i = 0; i < 6; i++) { const p = postacOsoby("kibic", `dach-${sektor === "gosci" ? m.gosc.klubId : m.dom.klubId}-${i}`, { ...wOs, barwy: [kol.baza, kol.dodatek] }, { dna: dnaKibicaMiejsca(sektor === "gosci" ? m.gosc.klubId : m.dom.klubId, "G", 0, 900 + i) /* 2.1.18: kibice klubu sektora (blok ich stadionu, strefa sceny) */, seed: 900 + i, lekka: ust.lekka }, false); p.g.position.set(xS - 5 + i * 1.6, 15, zS + Math.sign(zS) * 6); p.poza = "radosc"; p.pozaT = 999; p.g.userData.postac = p; g.add(p.g); efekty.push({ obj: p.g, t: 0, typ: "postac", g }); } const fl = flagaMesh(sektor === "gosci" ? (m.kultura?.gosc.flagi[0]?.tekst ?? "") : (m.kultura?.dom.flagi[0]?.tekst ?? ""), kol.baza, kol.dodatek, 7); fl.position.set(xS, 17.6, zS + Math.sign(zS) * 6); g.add(fl); }
      if (typ === "dron") { const d = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.15, 0.6), new THREE.MeshLambertMaterial({ color: 0x222222 })); d.add(b); for (const [x, z] of [[0.4, 0.4], [-0.4, 0.4], [0.4, -0.4], [-0.4, -0.4]]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.02, 12), new THREE.MeshBasicMaterial({ color: 0x999999, transparent: true, opacity: 0.5 })); r.position.set(x, 0.1, z); d.add(r); } const fl = flagaMesh(m.kultura?.[sektor === "gosci" ? "gosc" : "dom"].flagi[0]?.tekst ?? "", kol.baza, kol.dodatek, 3); fl.position.y = -1.2; d.add(fl); d.position.set(0, 9, 0); g.add(d); efekty.push({ obj: d, t: 0, typ: "dron", g }); }
      if (typ === "balony") { for (let i = 0; i < 18; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), new THREE.MeshLambertMaterial({ color: i % 2 ? kol.baza : kol.dodatek })); b.position.set(xS - 6 + Math.random() * 12, 4 + Math.random() * 2, zS); g.add(b); efekty.push({ obj: b, t: Math.random(), typ: "balon", g }); } }
      if (typ === "kukla") { const p = postacOsoby("kibic", `kukla-${idM}-${sektor}`, { ...wOs, barwy: sektor === "gosci" ? [stroje.dom.pole.baza, stroje.dom.pole.dodatek] : [stroje.gosc.pole.baza, stroje.gosc.pole.dodatek] }, { seed: 950, lekka: ust.lekka }, false); /* kukła w barwach rywala */ p.g.position.set(xS, 4, zS); g.add(p.g); const ogien = new THREE.Mesh(new THREE.ConeGeometry(0.8, 2.6, 10), new THREE.MeshBasicMaterial({ color: 0xff6a00, transparent: true, opacity: 0.8 })); ogien.position.set(xS, 5, zS); g.add(ogien); efekty.push({ obj: ogien, t: 0, typ: "ogien", g }); }
      if (typ === "pirotechnika" && race && dym) { raceT = 9; }
      if (typ === "pirotechnika" && /murawę/.test(m.komentarz.find((c) => c.typ === "kibice")?.tekst ?? "")) racaM.start(xS + (Math.random() - 0.5) * 12, Math.sign(zS) * (SZ / 2 - 2 - Math.random() * 5)); // raca na murawie: gra przerwana (silnik: przerwaRac)
      scena.add(g); timery.push(setTimeout(() => usunGrupe(g), 30000));
    };
    // mecz zgody: wspólny blok kibiców obu klubów za bramką (przemieszani w swoich barwach), flagi gości na płocie gospodarzy
    let wspolny: THREE.InstancedMesh | undefined;
    if (m.zgodaMecz && !ust.pusto && ust.widzowie > 0) {
      const n = 220, mat = new THREE.Matrix4(), kol = [stroje.dom.pole.baza, stroje.dom.pole.dodatek, stroje.gosc.pole.baza, stroje.gosc.pole.dodatek].map((c) => new THREE.Color(c));
      wspolny = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 1.0, 0.34), new THREE.MeshLambertMaterial({ color: 0xffffff }), n);
      for (let i = 0; i < n; i++) { mat.setPosition(-DL / 2 - 8 - Math.floor(i / 44) * 1.3, 1.2 + Math.floor(i / 44) * 0.75, -18 + (i % 44) * 0.82 + Math.random() * 0.3); wspolny.setMatrixAt(i, mat); wspolny.setColorAt(i, kol[(i * 7 + Math.floor(i / 3)) % 4]); }
      scena.add(wspolny);
      (m.kultura?.gosc.flagi ?? []).slice(0, 8).forEach((f, i) => { const fl = flagaMesh(f.tekst, f.kolory[0], f.kolory[1], 3.4, f.kolory2, f.wyglad ? { ...f, wyglad: { ...f.wyglad, ks: "plot" } } : f, herbGosc); fl.position.set(-DL / 2 - 6.9, 2.35, -15 + i * 4); fl.rotation.y = Math.PI / 2; scena.add(fl); });
    }
    // transparent kibiców (wieszany na trybunie danego sektora)
    let transparent: THREE.Mesh | undefined, transT = 0, ostTrans = "";
    const pokazTransparent = (tekst: string, sektor: "gospodarzy" | "gosci") => {
      if (transparent) { scena.remove(transparent); transparent.geometry.dispose(); const tm = transparent.material as THREE.MeshBasicMaterial; tm.map?.dispose(); tm.dispose(); }
      const c = document.createElement("canvas"); c.width = 1024; c.height = 128; const g = c.getContext("2d")!;
      g.fillStyle = "#f4f1e8"; g.fillRect(0, 0, 1024, 128); g.fillStyle = sektor === "gosci" ? stroje.gosc.pole.baza : stroje.dom.pole.baza; g.fillRect(0, 0, 1024, 14); g.fillRect(0, 114, 1024, 14);
      g.fillStyle = "#111"; g.font = "bold 58px Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(tekst.slice(0, 32), 512, 66);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      transparent = new THREE.Mesh(new THREE.PlaneGeometry(sektor === "gosci" ? 13 : 30, sektor === "gosci" ? 1.6 : 3.6), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide }));
      czytelnaZObuStron(transparent.material as THREE.Material);
      const obT = sektor === "gosci" ? undefined : obrysMlyna(); // gospodarze: transparent w młynie (pierwsze rzędy), przodem do boiska
      if (sektor === "gosci") transparent.position.set(DL / 2 - 7, 3.0, -SZ / 2 - 5.45); else if (obT) ulozNaTrybunie(transparent, obT, 30, 3.6, DL, SZ, 0.0); else { transparent.position.set(-6, 4.2, -SZ / 2 - 9); transparent.rotation.x = -0.4; }
      scena.add(transparent); transT = 25;
    };
    // intruz na murawie (wtargnięcie kibica) — biegnie, stewardzi gonią i wyprowadzają
    // ——— osoby przy boisku: fotoreporterzy za bramkami, chłopcy od podawania piłek, kierownik drużyny i asystent trenera ———
    const fotografowie: Postac[] = [], chlopcy: { p: Postac; baza: THREE.Vector3 }[] = [], sztabLawki: Postac[] = [];
    // liczby z oprawy szczebla (realizmMeczu: fotoreporterzy — łącznie za obiema bramkami, podający — chłopcy od piłek); limit dla telefonu
    const ileFoto = otoP.foto.naBramke; // fotoreporterzy z oprawy szczebla (amatorsko: działacz z telefonem)
    const ileChlopcow = otoP.podajacy.ile; // chłopcy od piłek / juniorzy / działacz (klasa B)
    for (const sx of [-1, 1]) for (let i = 0; i < ileFoto; i++) {
      const fr = osobaMeczu(s, m.dom.klubId, "fotoreporter", (sx < 0 ? 0 : ileFoto) + i), frP = postacMeczu(fr); // 2.1.18: fotoreporterzy redakcji miasta (pierwszy — lokalna gazeta z ludzi świata)
      const p = postacOsoby("fotoreporter", frP.osoba, { ...wOs, amator: otoP.foto.amator || !otoP.foto.napis }, { dna: frP.dna, budowa: frP.budowa, seed: 1100 + i * 7 + sx, lekka: ust.lekka }, false); p.g.userData.lm = fr;
      wDloni(p, 0, aparatFoto(otoP.foto.amator), 0.05);
      const z = (i % 2 ? 1 : -1) * (6 + Math.floor(i / 2) * 3.5); p.g.position.set(sx * (DL / 2 + 2.4), 0, z); p.g.rotation.y = sx > 0 ? -Math.PI / 2 : Math.PI / 2; p.g.traverse((o) => (o.castShadow = false)); scena.add(p.g); fotografowie.push(p);
    }
    for (let i = 0; i < ileChlopcow; i++) { const dzial = otoP.podajacy.kto === "dzialacz"; // chłopcy od piłek (mniejsi), z zapasową piłką w dłoni
      // 2.1.18: podający — juniorzy akademii gospodarza z rejestru stadionu (11–17 lat: twarz zawsze z DNA, nigdy prawdziwa); działacz — steward klubowy
      const pod = dzial ? osobaMeczu(s, m.dom.klubId, "steward", ileSteward + i) : osobaMeczu(s, m.dom.klubId, "podajacy", i), podP = postacMeczu(pod);
      const ubP = ubiorOsoby(dzial ? "dzialacz" : "podajacy", podP.osoba, { ...wOs, barwy: barwyDom }); ubP.skala = otoP.podajacy.skala; // skala z planu szczebla (chłopcy / juniorzy / działacz)
      const p = postacZUbioru(ubP, { dna: podP.dna, budowa: dzial ? podP.budowa : undefined, osoba: podP.osoba, seed: 1300 + i, lekka: ust.lekka }, false); p.g.userData.lm = pod;
      const zap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), new THREE.MeshLambertMaterial({ color: ust.pogoda === "snieg" ? 0xff7a1a : 0xf2f2f2 })); wDloni(p, 1, zap, 0.05);
      const [pxP, pzP] = miejscePodajacego(otoP, i, DL, SZ), poz = new THREE.Vector3(pxP, 0, pzP);
      p.g.position.copy(poz); p.g.rotation.y = Math.atan2(-poz.x, -poz.z); p.g.traverse((o) => (o.castShadow = false)); scena.add(p.g); chlopcy.push({ p, baza: poz.clone() });
    }
    if (!ust.lekka) for (const sd of ["dom", "gosc"] as const) for (let i = 0; i < 2; i++) { // kierownik drużyny i asystent trenera (z notatnikiem) przy ławce
      const klubId = sd === "dom" ? m.dom.klubId : m.gosc.klubId;
      const ub = ubiorSztabuSd(sd, i ? "asystent" : "kierownik", `sztab-${klubId}-${i}`); // dres/kurtka/garnitur w barwach klubu wg pogody i regulaminu ławki
      const p = stworzPostac({ dna: osobaSztabuMeczu(s, klubId, i ? "asystent" : "kierownik")?.dna ?? dnaOsoby("sztab", `${klubId}-${i ? "asystent" : "kierownik"}`), // 1.15: prawdziwe osoby sztabu (karta sztabu = ta sama twarz)
      rola: "sztab", osoba: `sztab-${klubId}-${i}`, koszulka: i ? "#2b3448" : "#3a3f47", spodenki: "#1d2536", getry: "#1d2536", nr: 0, seed: 1500 + i + (sd === "dom" ? 0 : 9), model: true, cywil: true, lekka: ust.lekka, ...(ub ? opcjePostaciSztabu(ub, odzSd(sd)) : {}) });
      const wLewej = ub?.akcesoria.some((a) => a === "notatnik" || a === "tablet" || a === "tablicaTaktyczna");
      if (ub) dodajAkcesoriaSztabu(p, ub);
      if (i && !wLewej) { const notes = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 0.015), new THREE.MeshLambertMaterial({ color: 0xf0f0e8 })); wDloni(p, 1, notes, 0.06); }
      if (i || wLewej) p.g.userData.notatnik = true;
      if (p.rig) p.rig.maniera = true;
      p.g.position.set(sd === "dom" ? -13.6 + i * 0.9 : 12.6 + i * 0.9, 0, SZ / 2 + 2.0); p.g.rotation.y = Math.PI; p.g.userData.sd = sd; p.g.userData.rolaSztabu = i ? "asystent" : "kierownik"; scena.add(p.g); sztabLawki.push(p);
    }
    if (opSt?.plan.akredytacje) { // UEFA, kadry: imienne akredytacje na smyczy (kto i jaka karta — silnik: generatorUbioru/akredytacje)
      const ak = opSt.plan.akredytacje, roz = { napis: ak.napis, kolor: ak.kolor, klucz: `${s.sezon}|${ak.napis}` };
      const osobaKarty = (sd: "dom" | "gosc", rola: RolaAkredytacji) => { const kId = m[sd].klubId, kl = s.kluby[kId];
        if (rola === "trener") return kId === s.mojKlub && !s.karieraZawodnika ? { id: "trener-moj", nazwisko: s.trener } : { id: `trener-${kId}`, imie: kl?.trenerImie, nazwisko: kl?.trenerNazwisko };
        const o = osobaSztabuMeczu(s, kId, rola === "kierownik" ? "kierownik" : "asystent"); return { id: o?.id ?? `sztab-${kId}-${rola}`, imie: o?.imie, nazwisko: o?.nazwisko }; };
      for (const p of sztabLawki) { const sd = p.g.userData.sd as "dom" | "gosc", rola: RolaAkredytacji = p.g.userData.rolaSztabu === "kierownik" ? "kierownik" : "asystent"; if (nosiAkredytacje(rola, { organizator: "UEFA" })) opSt.akredytacja(p.g, p.rig?.kosci.neck_01, akredytacjaOsoby({ ...osobaKarty(sd, rola), rola }, roz)); }
      for (const md of medycy) for (const [o, rola] of [[md.fizjo, "fizjoterapeuta"], [md.lekarz, "lekarz"]] as const) { const kId = m[md.sd].klubId, os = osobaSztabuMeczu(s, kId, rola === "lekarz" ? "lekarz" : "fizjo"); opSt.akredytacja(o.p.g, o.p.rig?.kosci.neck_01, akredytacjaOsoby({ id: os?.id ?? `${rola}-${kId}`, imie: os?.imie, nazwisko: os?.nazwisko, rola }, roz)); }
      for (const x of trenerzy) opSt.akredytacja(x.t.g, x.t.rig?.kosci.neck_01, akredytacjaOsoby({ ...osobaKarty(x.sd, "trener"), rola: "trener" }, roz));
    }
    if (otoP.podajacy.stojaki || otoP.rozgrzewka.trener) scena.add(rekwizytyPrzyBoisku(otoP, DL, SZ, ust.pogoda === "snieg" ? "#ff7a1a" : "#f2f2f2")); // system wielu piłek, strefa rozgrzewki
    const tabR = tablicaReczna(); let tabRT = 0, tabRP: Postac | null = null; // ręczna tabliczka zmian (kierownik drużyny) — bez sędziego technicznego
    const pokazTabR = (sd: "dom" | "gosc", a: string, b: string) => { const kp = sztabLawki.find((x) => x.g.userData.sd === sd && x.g.userData.rolaSztabu === "kierownik"); if (!kp) return; kp.g.add(tabR.obj); tabR.obj.position.set(0, 2.05, 0.2); tabR.pokaz(a, b); tabRP = kp; tabRT = 5; };
    const racaM = racaNaMurawie(); scena.add(racaM.obj); // raca rzucona z sektora na murawę
    const dnaIntruza = dnaKibicaMiejsca(m.dom.klubId, "G", 1, (s.sezon * 64 + (s.kolejka ?? 0)) & 0xffff); // 2.1.18: kibic gospodarzy z rejestru stadionu (nie z pary klubów)
    const intruz = postacOsoby("kibic", `intruz-${m.dom.klubId}-${dnaIntruza}`, { ...wOs, barwy: barwyDom }, { dna: dnaIntruza, budowa: osobaTlaZDna("kibic", dnaIntruza, `intruz:${dnaIntruza}`).budowa, seed: 777, lekka: ust.lekka }, false); intruz.g.visible = false; scena.add(intruz.g);
    let intruzT = 0, ostInc = (m.incydenty ?? []).length, interwencja: THREE.Vector3 | null = null, interwencjaT = 0;
    // sektorówka (oprawa) nad trybuną główną — na wyjście drużyn i pierwsze minuty
    // oprawa (każda inna) — sektorówka / kartoniada / folie… nad trybuną gospodarzy; oprawa gości na klatce
    const rysujOprawe = (o: Oprawa, klubO: typeof kd, w: number, h: number) => {
      const rg = (o as Partial<OprawaGen>).render; if (rg) return meshOprawy(rg, w, h, uriHerbuKlubu(klubO)); // oprawa z generatora kibiców (warstwy)
      const c = document.createElement("canvas"); c.width = 1024; c.height = Math.round(1024 * h / w); const g = c.getContext("2d")!; const W2 = c.width, H2 = c.height;
      const [a, b] = o.kolory;
      const tlo = () => {
        if (o.uklad === "pasy_pion") for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(i * W2 / 16, 0, W2 / 16 + 1, H2); }
        else if (o.uklad === "pasy_poziom") for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(0, i * H2 / 6, W2, H2 / 6 + 1); }
        else if (o.uklad === "szachownica") for (let x = 0; x < 16; x++) for (let y = 0; y < 4; y++) { g.fillStyle = (x + y) % 2 ? a : b; g.fillRect(x * W2 / 16, y * H2 / 4, W2 / 16 + 1, H2 / 4 + 1); }
        else if (o.uklad === "ukos") { g.fillStyle = a; g.fillRect(0, 0, W2, H2); g.fillStyle = b; for (let i = -4; i < 20; i += 2) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64 + 64, 0); g.lineTo(i * 64 + 64 - H2, H2); g.lineTo(i * 64 - H2, H2); g.fill(); } }
        else if (o.uklad === "promienie") { g.fillStyle = a; g.fillRect(0, 0, W2, H2); g.fillStyle = b; for (let i = 0; i < 24; i += 2) { g.beginPath(); g.moveTo(W2 / 2, H2 / 2); g.arc(W2 / 2, H2 / 2, W2, (i / 24) * Math.PI * 2, ((i + 1) / 24) * Math.PI * 2); g.fill(); } }
        else if (o.uklad === "polowy") { g.fillStyle = a; g.fillRect(0, 0, W2, H2); g.fillStyle = b; g.fillRect(0, H2 / 2, W2, H2 / 2); }
        else if (o.uklad === "fale") { g.fillStyle = a; g.fillRect(0, 0, W2, H2); g.fillStyle = b; for (let y = 0; y < H2; y += 40) { g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= W2; x += 32) g.lineTo(x, y + Math.sin(x / 60) * 12); g.lineTo(W2, y + 18); g.lineTo(0, y + 18); g.fill(); } }
        else { g.fillStyle = a; g.fillRect(0, 0, W2, H2); g.fillStyle = b; g.fillRect(0, H2 * 0.25, W2, H2 * 0.5); }
      };
      tlo();
      // (łatka 1.10: wędrująca oprawa „Do boju Polsko” ma własny projekt z generatora — rysowana z warstw `render` powyżej)
      // motyw (obrazek) — przy prowokacji w barwach rywala
      const emoji = o.motyw.split(" ")[0];
      if (o.obrazliwa && o.rywalKolory) { g.fillStyle = o.rywalKolory[0]; g.beginPath(); g.arc(W2 * 0.15, H2 * 0.5, H2 * 0.42, 0, 7); g.fill(); g.strokeStyle = o.rywalKolory[1]; g.lineWidth = 10; g.stroke(); }
      g.font = `${Math.round(H2 * 0.6)}px serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(emoji, W2 * 0.15, H2 * 0.52);
      if (o.rodzaj !== "kartoniada") { g.fillText(emoji, W2 * 0.85, H2 * 0.52); }
      // hasło — wulgaryzmy zamazane czarnym paskiem
      const czesci = o.haslo.toUpperCase().split(/(\{[^}]*\})/).filter(Boolean);
      let rozm = Math.round(H2 * 0.2); g.font = `bold ${rozm}px Arial`;
      const szer = () => czesci.reduce((acc, t) => acc + g.measureText(t.replace(/[{}]/g, "")).width, 0);
      while (szer() > W2 * 0.62 && rozm > 18) { rozm -= 2; g.font = `bold ${rozm}px Arial`; }
      let x = W2 / 2 - szer() / 2; const y = H2 * 0.5;
      g.fillStyle = "rgba(0,0,0,0.45)"; g.fillRect(W2 * 0.18, y - rozm * 0.8, W2 * 0.64, rozm * 1.6);
      g.textAlign = "left";
      for (const t of czesci) { const czysty = t.replace(/[{}]/g, ""), wdt = g.measureText(czysty).width;
        g.fillStyle = "#ffffff"; g.fillText(czysty, x, y);
        if (t.startsWith("{")) { g.fillStyle = "#000"; g.fillRect(x - 3, y - rozm * 0.55, wdt + 6, rozm * 1.1); for (let k2 = 0; k2 < 14; k2++) { g.fillStyle = `rgba(60,60,60,${Math.random() * 0.8})`; g.fillRect(x + Math.random() * wdt, y - rozm * 0.5 + Math.random() * rozm, 8, 8); } }
        x += wdt; }
      if (o.rodzaj === "kartoniada" || o.rodzaj === "dwupoziomowa") { g.strokeStyle = "rgba(0,0,0,0.25)"; g.lineWidth = 1; for (let xx = 0; xx < W2; xx += 16) { g.beginPath(); g.moveTo(xx, 0); g.lineTo(xx, H2); g.stroke(); } for (let yy = 0; yy < H2; yy += 16) { g.beginPath(); g.moveTo(0, yy); g.lineTo(W2, yy); g.stroke(); } }
      if (o.rodzaj === "folie") { g.fillStyle = "rgba(255,255,255,0.18)"; for (let k2 = 0; k2 < 60; k2++) g.fillRect(Math.random() * W2, Math.random() * H2, 30, 4); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      // herb klubu na środku sektorówki (gdy motyw = herb)
      if (o.herb) { const uri = uriHerbuKlubu(klubO); if (uri) { const im = new Image(); im.onload = () => { const r = H2 * 0.8; g.drawImage(im, W2 / 2 - r / 2, H2 / 2 - r / 2, r, r); t.needsUpdate = true; }; im.src = uri; } }
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide }));
      return mesh;
    };
    // wszystkie oprawy meczu (derby / zgody: kilka) — każda pokazywana w swojej minucie
    const oprawy3D = (ust.pusto ? [] : (m.oprawyPlan ?? [])).map((p) => {
      const mesh = p.sektor === "gospodarzy" ? rysujOprawe(p.o, kd, Math.min(70, DL * 0.65), p.o.rodzaj === "dwupoziomowa" ? 13 : 9) : rysujOprawe(p.o, kg, 14, 3.2);
      // gospodarze: sektorówka NA kibicach młyna (wzdłuż nachylenia trybuny, przodem do boiska) — nie między kamerą TV a boiskiem
      let normalna = new THREE.Vector3(0, 0, 1); const ob = p.sektor === "gospodarzy" ? obrysMlyna() : undefined;
      if (p.sektor === "gospodarzy" && ob) normalna = ulozNaTrybunie(mesh, ob, Math.min(70, DL * 0.65), p.o.rodzaj === "dwupoziomowa" ? 13 : 9, DL, SZ, 0.12);
      else if (p.sektor === "gospodarzy") { mesh.position.set(0, 8.5, -SZ / 2 - 15); mesh.rotation.x = -0.45; } else mesh.position.set(DL / 2 - 7, 3.4, -SZ / 2 - 5.6);
      czytelnaZObuStron(mesh.material as THREE.Material);
      const rg = (p.o as Partial<OprawaGen>).render, rk = ob && rg ? flagiOprawy(rg, ob) : null; if (rk) { rk.obiekt.visible = false; scena.add(rk.obiekt); } // flagi na kijach w młynie
      mesh.visible = false; scena.add(mesh); return { p, mesh, pokazana: false, normalna, rk };
    });
    let radoscTrenera: "dom" | "gosc" | null = null, radoscT = 0, falaT = 0, doping = 0, dopingG = 0, ochT = 0, gwizdyT = 0, ostPrzysp = m.komentarz.length;
    // ——— zmiana stron: w 2. połowie i 2. części dogrywki drużyny atakują w przeciwną stronę (obrót boiska o 180°) ———
    /** łatka 1.11.1: połowa widoku — ostatnia akcja połowy (m.sekwencjaKonca) dogrywana jest jeszcze po starej stronie boiska */
    let polowaWidoku: number | undefined;
    const kierStron = () => { const pw = polowaWidoku ?? m.polowa; return !m.karne && (pw === 2 || pw === 4) ? -1 : 1; };
    let ostPolowa = m.polowa;
    // ujęcie „trybuna kibiców”: krótki przelot wzdłuż młyna (flagi na płocie i na kijach) — przed meczem, po przerwie i po bramce
    let trybunaT = wyjscie > 0 ? 4.5 : 0, trybunaSd: "dom" | "gosc" = "dom"; const TRYBUNA_CZAS = 4.5;
    const kadrTrybuny = (sd: "dom" | "gosc", t: number) => { // t 0..1 — postęp przelotu
      const ob = sd === "dom" ? obrysMlyna() : (stad.obrysy ?? []).find((b) => b.srX > DL / 2);
      const c = ob ? new THREE.Vector3(ob.srX, ob.min.y, ob.srZ) : sd === "dom" ? new THREE.Vector3(-DL / 2 - 8, 0.5, 0) : new THREE.Vector3(DL / 2 - 8, 0.5, -SZ / 2 - 6);
      const n = new THREE.Vector3(-c.x, 0, -c.z); if (n.lengthSq() < 1) n.set(1, 0, 0); n.normalize(); // od trybuny do boiska
      const bok = new THREE.Vector3(-n.z, 0, n.x), dl = ob ? Math.min(40, Math.max(10, Math.abs(n.x) > 0.5 ? ob.max.z - ob.min.z : ob.max.x - ob.min.x)) : 18;
      const gl = ob ? (Math.abs(n.x) > 0.5 ? ob.max.x - ob.min.x : ob.max.z - ob.min.z) : 6, h = ob ? ob.max.y - ob.min.y : 4;
      const przes = (t - 0.5) * dl * 0.7;
      // kamera nad boiskiem, wyżej niż płot i transparenty — w kadrze młyn z flagami na kijach, płot u dołu kadru
      camPoz.copy(c).addScaledVector(n, gl / 2 + 20).addScaledVector(bok, przes); camPoz.y = c.y + 5 + h * 0.55;
      camCel.copy(c).addScaledVector(n, -gl * 0.05).addScaledVector(bok, przes * 0.8); camCel.y = c.y + 1.5 + h * 0.4;
    };
    const PX = (x: number) => kierStron() * WX(x), PZ = (y: number) => kierStron() * WZ(y);
    // stan odtwarzania
    let segs: Seg[] = [], si = 0, czekaNaKrok = false, koniecSeg = false;
    let cieszTest = false, golDystans = 0, golGlowka = false, golKarny = false, planC: PlanCieszynki = { typ: 0, wariant: "brak", koledzy: true };
    let celebracja = 0, celebrT = 0, strzelec: string | undefined, golSd: "dom" | "gosc" = "dom", cieszynka = 0, powtorka = 0, powtT0 = 0, powtT1 = 0, powtT = 0;
    let emD = 0, emG = 0, czas = 0, czasGry = 0, rezyser: Kamera = "tv", rezT = 0, zblizenieT = 0;
    type Przebitka = { typ: "sedzia" | "lawka" | "trener" | "twarz"; t: number; sd?: "dom" | "gosc"; czekaj?: number; potem?: Przebitka; /** „twarz”: zbliżenie tej postaci */ p?: Postac };
    let przebitka: Przebitka | null = null; // „trener”: zbliżenie na trenera przy linii (gol, zmiana, kartka) — twarz ze zdjęcia gracza (src/ui/wizerunek)
    // obraz TV: powtórka z kilku ujęć (każde odtwarza akcję od nowa: zza bramki, niska kamera „szynowa” przy linii, obrotowa z bliska),
    // reakcje zawodników i ławki na zmarnowaną okazję (ręce na głowie)
    let ujPowt: { kam: KameraPowtorki; od: number; tempo: number }[] = [], ujI = 0, ujStop = 0, powtTempo = 0.5;
    let okazjaT = 0, okazjaSd: "dom" | "gosc" = "dom", okazjaX = 0;
    // powtórka na żądanie (przycisk / skróty): zapamiętany stan meczu, przywracany po odtworzeniu
    let powtAkcji: { segs: Seg[]; si: number; czeka: boolean; koniec: boolean; b: THREE.Vector3; konT: number; nowa?: boolean } | null = null, ostPowtId = -1;
    const camPoz = new THREE.Vector3(0, 30, SZ / 2 + 50), camCel = new THREE.Vector3(), celKamery = new THREE.Vector3(), opTV = nowyOperator();
    let slizgOk = false; const slizgStudia = () => slizgOk || (slizgOk = klipyStudia().includes("wslizgBokL")); // #56: paczka studia ruchu z wślizgami / bramkarzem 1 na 1 już wczytana
    // ——— nagranie do powtórki: bufor kołowy (próbki co ≥1/40 s czasu gry, ze znacznikiem czasu; tylko piłka i zawodnicy na boisku) ———
    const NAGR = 260, NAGR_P = 24, nagrBuf = new Float32Array(NAGR * (4 + NAGR_P * 3)), nagrIds: (string[] | null)[] = new Array(NAGR).fill(null);
    let nagrN = 0, nagrOst = -1e9, nagrLista: string[] = [];
    const nagrywaj = () => {
      if (czasGry - nagrOst < 1 / 40) return; nagrOst = czasGry;
      const i = nagrN % NAGR, o = i * (4 + NAGR_P * 3); nagrN++;
      nagrBuf[o] = czasGry; nagrBuf[o + 1] = pilka.position.x; nagrBuf[o + 2] = pilka.position.y; nagrBuf[o + 3] = pilka.position.z;
      nagrIds[i] = nagrLista;
      for (let k = 0; k < Math.min(NAGR_P, nagrLista.length); k++) { const p = postacie.get(nagrLista[k]); if (!p) continue; nagrBuf[o + 4 + k * 3] = p.g.position.x; nagrBuf[o + 5 + k * 3] = p.g.position.z; nagrBuf[o + 6 + k * 3] = p.g.rotation.y; }
    };
    /** Odtwarza stan nagrania z chwili `t` czasu gry (interpolacja między próbkami). */
    const odtworz = (t: number, dtR: number) => {
      const n = Math.min(nagrN, NAGR); if (n < 2) return;
      let a = -1; for (let j = 0; j < n; j++) { const i = (nagrN - 1 - j) % NAGR; if (nagrBuf[i * (4 + NAGR_P * 3)] <= t) { a = i; break; } }
      if (a < 0) a = (nagrN - n) % NAGR;
      const b = (a + 1) % NAGR, oa = a * (4 + NAGR_P * 3), ob = b * (4 + NAGR_P * 3);
      const ta = nagrBuf[oa], tb = nagrBuf[ob]; const w = b !== nagrN % NAGR && tb > ta ? Math.max(0, Math.min(1, (t - ta) / (tb - ta))) : 0;
      const L = (k: number) => nagrBuf[oa + k] + (nagrBuf[ob + k] - nagrBuf[oa + k]) * w;
      pilka.position.set(L(1), L(2), L(3));
      const ids = nagrIds[a] ?? [];
      ids.forEach((id, k) => { if (k >= NAGR_P) return; const p = postacie.get(id); if (!p) return; const x = L(4 + k * 3), z = L(5 + k * 3); const v = Math.hypot(x - p.g.position.x, z - p.g.position.z) / Math.max(0.001, dtR) * 0.5 / 0.5; p.g.position.x = x; p.g.position.z = z; p.g.rotation.y = nagrBuf[oa + 6 + k * 3]; anim(p, v * 0.5, dtR); });
    };

    // ——— piłka: realna kinematyka (prędkość wg typu zagrania, wygaszanie, lot z wysokością końcową, toczenie po ziemi) ———
    const R_PILKI = R_FIZ;
    // fizyka piłki: parametry murawy i pogody, wolna piłka (cannon-es: słupki, poprzeczka, siatki)
    // murawa klubu gracza z agenta murawy (engine/murawa/hak.widokMurawy): wzór koszenia, wysokość, logo w kole, zużycie, błoto
    const wmM = (() => { try { return kdS === kd ? widokMurawy(s, kd.id, { mokro: ust.pogoda === "deszcz", wielki: !!derbyN || !!m.puchar }) : null; } catch { return null; } })();
    // łatka 1.11.1: mróz (twarda murawa) z pogody meczu, wiatr z silnika (dryf piłki przy dalekich zagraniach; kierunek jak flagi i opady)
    const pogM = m.realizm?.pogoda, wiatrM = (() => { try { return wiatrNaBoisku(m); } catch { return null; } })();
    const warunkiM = { sztuczna: kd.murawa === "sztuczna", mokro: ust.pogoda === "deszcz", snieg: ust.pogoda === "snieg", zuzycie: wmM ? wmM.zuzycie : zuzycieMurawy(s, kd, kd.poziom >= 7, ust.pogoda === "deszcz" || ust.pogoda === "snieg"),
      mroz: ust.pogoda !== "snieg" && ust.pogoda !== "deszcz" && (pogM?.kod === "mroz" || (pogM?.temp ?? 10) <= -2),
      wiatr: wiatrM && wiatrM.sila > 0.05 ? { x: wiatrSx * wiatrM.sila * 8, z: (los01(m.dom.klubId, m.gosc.klubId, "wiatr") - 0.5) * wiatrM.sila * 4 } : undefined };
    // ślady wślizgów na murawie (ten mecz): ciemniejszy, zerwany pas trawy, na mokrej murawie błoto
    const sladyMat = new THREE.MeshBasicMaterial({ color: ust.pogoda === "deszcz" ? 0x3b2a17 : 0x2f5a22, transparent: true, opacity: ust.pogoda === "deszcz" ? 0.5 : 0.32, depthWrite: false });
    const sladyGeo = new THREE.CircleGeometry(1, 12); sladyGeo.rotateX(-Math.PI / 2);
    const slady: THREE.Mesh[] = [];
    const slad = (p: THREE.Vector3, ry: number) => { if (kd.murawa === "sztuczna") return; const m0 = slady.length >= 24 ? slady.shift()! : new THREE.Mesh(sladyGeo, sladyMat); m0.position.set(p.x + Math.sin(ry) * 0.9, 0.018, p.z + Math.cos(ry) * 0.9); m0.rotation.y = ry; m0.scale.set(0.28, 1, 1.3); if (!m0.parent) scena.add(m0); slady.push(m0); };
    const fiz = parametryMurawy(warunkiM), wolna = new WolnaPilka(DL, warunkiM);
    const zawXZ = { n: 0, xz: new Float32Array(64) }; // łatka 1.11.1: pozycje zawodników dla rykoszetów wolnej piłki (wypełniane co klatkę, gdy piłka wolna)
    wolna.onKontakt = (pw, x, y, z, v) => { if (!powtAkcji && powtorka <= 0) nadajZdarzenie3D({ typ: "kontakt", powierzchnia: pw, x, y, z, v }); }; // łatka 1.8: słupek/poprzeczka/siatka/murawa → dźwięk, komentarz
    const dryb: { sg?: unknown; fPop: number; vx: number; vz: number; dotyki: number } = { fPop: -1, vx: 0, vz: 0, dotyki: 0 }; // prowadzenie piłki: stan toczenia między dotknięciami
    // hak siatek (siatkaBramki → bramka.userData.siatka): kształt i napięcie siatki w fizyce piłki (odbicie, głębokość worka) i w wybrzuszeniu po golu
    stad.grupa.traverse((o) => { const k = o.userData.siatka as KsztaltSiatki | undefined; if (!k) return; try { wolna.ustawSiatke(o.position.x < 0 ? -1 : 1, k); } catch { /* dawny box 2 m */ }
      o.traverse((n) => { if (n.name === "siatka") n.userData.wybrzuszenie = napiecieSiatki(k).wybrzuszenie; }); });
    const wybrz = (n: THREE.Object3D) => (n.userData.wybrzuszenie as number | undefined) ?? 1;
    const _vT = new THREE.Vector3(), _pT = new THREE.Vector3();
    // ——— łatka 1.11.1: plan minuty (mechanika/plan) — z sekwencji i przyrostu statystyk symulacji: strzały, faule z licznika
    // silnika, pojedynki, decyzje bramkarza; klucz minuty = ziarno wszystkich decyzji widoku (bez Math.random → determinizm)
    let kluczMin = `${m.dom.klubId}|${m.gosc.klubId}|${m.polowa}|${m.min}`, planTeraz: PlanMinuty | null = null, migPrzed = migawka(m), poprzZd: string | undefined;
    const faulePo = new Set<FaulPlanu>(); // faule planu już pokazane w tej sekwencji
    const ustawiacz = nowyUstawiacz(), celeU = new Map<string, CelUstawienia>(), posE = new Map<string, { x: number; y: number }>();
    let atakPop: "dom" | "gosc" = m.pilka.strona, odZmianyT = 99;
    let profilT: Record<"dom" | "gosc", ProfilTaktyki> | null = null, faulCel: { id: string; x: number; z: number; do: number } | null = null;
    const profile = () => (profilT ??= { dom: profilTaktyki(s, m, "dom"), gosc: profilTaktyki(s, m, "gosc") });
    const planDla = (pkt: PunktAkcji[], live: boolean): PlanMinuty => {
      const mig = migawka(m), d = live ? roznica(migPrzed, mig) : { strz: [0, 0] as [number, number], faule: [0, 0] as [number, number], gole: [0, 0] as [number, number] };
      const kartkiN = live ? m.kartki.slice(Math.min(migPrzed.kartki, m.kartki.length)) : [];
      if (live) migPrzed = mig;
      return planMinuty({ klucz: kluczMin, sek: pkt, sd: (id) => (id ? strona.get(id) : undefined), br: (id) => !!id && s.zawodnicy[id]?.poz === "BR",
        atr: (id) => { const z = s.zawodnicy[id]; return z ? { odbior: z.atrybuty?.obr ?? z.umiej, agr: 50, sila: z.atrybuty?.fiz ?? z.umiej } : undefined; },
        delta: d, kartki: kartkiN.map((k) => ({ id: k.id, sd: k.klubId === m.dom.klubId ? "dom" : "gosc", typ: k.typ, opis: k.opis })), profil: profile(), poprzZd });
    };
    const budujSegmenty = (pkt: PunktAkcji[], start: THREE.Vector3, plan?: PlanMinuty | null) => {
      const out: Seg[] = []; let a = start.clone();
      for (const [j, p] of pkt.entries()) {
        const po = plan?.odcinki[j], jit = po?.jitter ?? los01(kluczMin, j, p.x, p.y, "v"), krecP: -1 | 1 = po?.krec ?? (los01(kluczMin, j, "k") < 0.5 ? -1 : 1);
        const gol = p.zdarzenie === "gol";
        const b = new THREE.Vector3(PX(gol ? celGolaX(p) : p.x), 0, PZ(p.y)); // łatka 1.11.1: wysoki gol celowany płycej — mija linię pod poprzeczką
        const d = a.distanceTo(b);
        const doBramki = Math.abs(b.x) > DL / 2 - 1.5 && Math.abs(b.z) < 12;
        // łatka 1.11.1: strzał wg planu minuty (ta sama reguła co licznik strzałów silnika — także strzał obok daleko od bramki i w mur)
        const strzal = po ? !!po.strzal : doBramki && (gol || p.zdarzenie === "obrona" || p.zdarzenie === "slupek" || p.zdarzenie === "strzal" || p.zdarzenie === "spalony");
        const h = p.h !== undefined ? p.h : d > 32 ? d * 0.09 : d > 22 ? d * 0.035 : 0;
        // wysokość końcowa: strzał „w okienko” / główka wpada wysoko, karny pod poprzeczkę; podania kończą się przy murawie
        const hk0 = p.hk !== undefined ? p.hk : strzal ? Math.min(2.25, h * 0.75) : 0, hk = gol ? wysGola(hk0) : hk0;
        const v0 = strzal ? 26 + jit * 6 : d > 32 ? 21 : d > 18 ? 17 : 13;
        const wyg = strzal ? 0.15 : ust.pogoda === "deszcz" ? 0.3 : 0.5; // wygaszanie (opór, tarcie); mokra murawa — piłka szybsza
        out.push({ a: a.clone(), b, h: strzal ? Math.min(h, 1.2) : h, hk, t: 0, dur: Math.max(0.35, d / v0 * (1 + wyg * 0.5)), p, wyg, krec: krecP, strzal, jit });
        a = b;
      }
      return out;
    };
    // poza i zamach kopiącego: piłka rusza w chwili kontaktu (stopa / głowa / ręce) zmierzonej w klipie
    const ustawKopniecie = (sg: Seg, n: Postac, kId: string | undefined) => {
      const wysoko = pilka.position.y > 1.1;
      const brK = s.zawodnicy[kId ?? ""]?.poz === "BR" && Math.abs(n.g.position.x) > DL / 2 - 8; // bramkarz: wyrzut ręką (krótko) albo wykop
      const dl = sg.a.distanceTo(sg.b);
      // łatka 1.11.1: wznowienie bramkarza z planu (wyrzut ręką / wykop z ręki / podanie nogą — wg dystansu i Taktyka.wznowienie)
      const wzn = !powtAkcji && brK ? planTeraz?.odcinki[si]?.bramkarz?.wzn : undefined;
      n.poza = wysoko && !brK ? "glowka" : sg.strzal ? "strzal" : si > 0 && segs[si - 1]?.p.zdarzenie === "aut" ? "aut" : wzn ? (wzn === "wyrzut" ? "wybicie" : wzn === "wykop" ? "strzal" : "podanie") : brK && dl < 30 ? "wybicie" : brK ? "strzal" : "podanie";
      n.pozaT = sg.strzal || (brK && n.poza === "strzal") ? 0.62 : n.poza === "wybicie" ? 0.7 : 0.5;
      if (brK && (wzn ? wzn === "wykop" : dl >= 30)) sg.h = Math.max(sg.h, 6); // wykop bramkarza — wysoka piłka
      else if (wzn === "wyrzut") sg.h = Math.max(sg.h, Math.min(1.2, dl * 0.05)); // wyrzut ręką: niski łuk
      n.g.userData.obieNogi = n.poza === "podanie" && !sg.strzal && sg.h <= 0.6 && dl < 25; // 1.7: krótkie podanie po ziemi — noga wg dopasowania ruchu (ta, która jest wolna)
      const lew = stylPostaci(n)?.lewonozny; if (sg.strzal || sg.h > 0.6) sg.krec = lew ? 1 : -1; // podkręcenie wg nogi (prawa — do środka w lewo)
      sg.zamach = n.g.position.distanceTo(pilka.position) < 3 ? (n.poza === "strzal" ? 0.43 : n.poza === "glowka" ? 0.33 : n.poza === "aut" ? 0.5 : n.poza === "wybicie" ? 0.42 : 0.4) : 0; // chwile kontaktu zmierzone w klipach (Blender)
      if (sg.zamach === 0) sg.zamach = 0.001;
    };
    /** Powtórka ostatnich ~3 s z nagrania (po golu; studio — na żądanie). */
    let powtStudio = false, zadanieZrzutu: ((url: string) => void) | null = null;
    const startPowtorki = (): boolean => {
      const ileNagr = Math.min(nagrN, NAGR); if (ileNagr <= 30) return false;
      const tKon = czasGry, tPocz = Math.max(nagrBuf[((nagrN - ileNagr) % NAGR) * (4 + NAGR_P * 3)], tKon - 3.2);
      powtT0 = tPocz; powtT1 = tKon; powtT = tPocz; powtorka = (tKon - tPocz) / 0.5 + 0.8; stan.current.onPowtorka(true); rezyser = "bramka";
      if (tvObraz) { // trzy ujęcia jak w transmisji: całość zza bramki, końcówka z niskiej kamery przy linii, strzał z bliska wokół piłki
        // generator ujęć TV (realizm3d/ujeciaTV): zestaw wg numeru gola i rodzaju strzału (dystans, główka, karny)
        ujPowt = zestawUjec({ tPocz, tKon, nrGola: Math.max(0, m.gd + m.gg - 1), dystans: golDystans, glowka: golGlowka, karny: golKarny });
        ujI = 0; ujStop = 0; powtorka = 99; obiektyw?.plansza(); obiektyw?.grafika(`POWTÓRKA · ${NAZWY_KAMER[ujPowt[0].kam]}`);
      }
      return true;
    };
    const nowaSekwencja = (pkt?: PunktAkcji[], live = !pkt) => {
      pkt = pkt ?? (m.sekwencja.length ? m.sekwencja : [{ x: 50, y: 50 }]);
      kluczMin = `${m.dom.klubId}|${m.gosc.klubId}|${polowaWidoku ?? m.polowa}|${m.min}`; profilT = null; faulePo.clear();
      planTeraz = planDla(pkt, live); poprzZd = pkt[pkt.length - 1]?.zdarzenie;
      if (m.karne) pilka.position.set(WX(89), R_PILKI, 0);
      // ciągłość: gdy piłka jest daleko od początku akcji (po golu, aucie, niecelnym strzale) — cięcie kamery i wznowienie z miejsca
      const p0 = pkt[0]; const start0 = new THREE.Vector3(PX(p0.x), R_PILKI, PZ(p0.y));
      if (pilka.position.distanceTo(start0) > 30 || Math.abs(pilka.position.x) > DL / 2 || Math.abs(pilka.position.z) > SZ / 2) { pilka.position.copy(start0); cam.position.lerp(camPoz, 1); }
      wolna.zatrzymaj(); pilka.position.y = Math.max(R_PILKI, pilka.position.y);
      segs = budujSegmenty(pkt, pilka.position, planTeraz); si = 0; czekaNaKrok = false; koniecSeg = false;
    };
    sterowanie.current = { nowaSekwencja: () => nowaSekwencja(), stroje: (st: StrojeMeczu) => { // B16: zmiana strojów bez przebudowy sceny
      for (const [id, p] of postacie) { const sd = strona.get(id); if (!sd) continue; const br = s.zawodnicy[id]?.poz === "BR"; const k = br ? st[sd].br : st[sd].pole;
        zmienStroj(p.rig, { koszulka: k.baza, dodatek: k.dodatek, wzor: k.wzor, spodenki: k.dodatek, getry: k.baza }); } } };
    const rozstawienie = () => {
      polowaWidoku = undefined; // łatka 1.11.1: koniec dogrywania ostatniej akcji połowy — od teraz strony bieżącej połowy
      // wszyscy na pozycje wyjściowe (początek, przerwa, po golu) — po stronie boiska z bieżącej połowy
      for (const [zz, sd] of [[m.dom, "dom"], [m.gosc, "gosc"]] as const) for (const r of przydzielSloty(s, zz.naBoisku, FORMACJE_SLOTY[zz.formacja] ? zz.formacja : "4-4-2")) {
        if (!r.id) continue; const [d, l] = SLOT_XY[r.slot] ?? [50, 50]; const p = postac(r.id, sd); wstanZLawki(p); emocja(p, "neutralna", 1.5);
        const x = sd === "dom" ? d * 0.48 : 100 - d * 0.48, y = sd === "dom" ? l : 100 - l; p.g.position.set(PX(x), 0, PZ(y)); p.g.visible = true;
      }
      pilka.position.set(0, R_PILKI, 0); wolna.zatrzymaj();
    };
    rozstawienie();

    const sloty = () => {
      const out: { id: string; sd: "dom" | "gosc"; d: number; l: number; br: boolean }[] = [];
      for (const [zz, sd] of [[m.dom, "dom"], [m.gosc, "gosc"]] as const) {
        const r0 = przydzielSloty(s, zz.naBoisku, FORMACJE_SLOTY[zz.formacja] ? zz.formacja : "4-4-2").filter((r) => r.id).map((r) => { const [d, l] = SLOT_XY[r.slot] ?? [50, 50]; return { id: r.id!, sd, d, l, br: r.slot === "BR" }; });
        // bez bramkarza (czerwona, brak rezerwowego BR) — do bramki idzie zawodnik z pola najbliżej własnej bramki
        if (r0.length && !r0.some((x) => x.br)) { const z = r0.slice().sort((a, b) => a.d - b.d)[0]; z.br = true; z.d = 3; z.l = 50; }
        out.push(...r0);
      }
      return out;
    };
    let ukladCache = sloty(), ukladWersja = -1;
    nagrLista = ukladCache.map((u) => u.id);

    // ——— kolejki zdarzeń (kilka kartek/zmian w jednym kroku — np. tryb „Tylko akcje”): odtwarzane po kolei ———
    let ostKartek = m.kartki.length, ostZmian = m.zmianyLog.length, ostUraz = m.urazy.length; let ostKoszulek = m.koszulkiZapasowe?.length ?? 0; // 1.19 C
    const kolejkaTab: (() => void)[] = [], kolejkaKartek: typeof m.kartki = [];
    // ——— animacja: każda postać dostaje animuj() dokładnie raz na klatkę (reszta — oddech w miejscu, bez „biegu w miejscu”) ———
    const animowane = new Set<Postac>();
    let skalaAnim = 1;
    const anim = (p: Postac, v: number, dtA: number) => { animowane.add(p); if (p.rig) p.rig.skalaCzasu = skalaAnim; animuj(p, v, p.rig ? dtA : dtA * skalaAnim); };
    /** zawodnik dobiega na pozycję z ustawienia (po wyjściu z tunelu), na miejscu — twarzą do środka boiska */
    const naPozycje = (p: Postac, id: string, vMax: number, dtL: number) => {
      const u = ukladCache.find((x) => x.id === id); if (!u) { anim(p, 0, dtL); return; }
      const x = u.sd === "dom" ? u.d * 0.48 : 100 - u.d * 0.48, y = u.sd === "dom" ? u.l : 100 - u.l;
      idzDo(p, tmp.set(PX(x), 0, PZ(y)), vMax, dtL, Math.atan2(-p.g.position.x, -p.g.position.z));
    };
    // scena losowania: sędzia twarzą do kamery głównej, kapitanowie po bokach twarzami do siebie; czas od startu sceny (ujemny — dochodzą)
    const S_REF = new THREE.Vector3(0, 0, -0.55), S_KAP = { dom: new THREE.Vector3(-0.75, 0, -0.05), gosc: new THREE.Vector3(0.75, 0, -0.05) }, _losC = new THREE.Vector3();
    const scenaLosowania = (p: Postac, sd: "dom" | "gosc" | null, dtL: number, id?: string) => {
      if (!los) { anim(p, 0, dtL); return; }
      const tL = losT > 0 ? LOS_CZAS - losT : -Math.max(0, wyjscie);
      if (sd === null) { // sędzia: pokazuje monetę, podrzuca kciukiem, moneta spada na murawę; potem uścisk dłoni z kapitanami
        idzDo(p, S_REF, 3.2, dtL, 0);
        if (tL >= 3.3 && tL < 4.05) gestZgiety(p, 0, [-0.15, -0.3, 1], [0, 0.6, 1]);
        else if (tL >= 4.05 && tL < 4.6) gest(p, 0, [-0.1, 0.8, 0.6]);
        else if (tL >= 5.15 && tL < 6.0) pochyl(p, 0.3);
        else if (tL >= 6.9 && tL < 7.6) gest(p, 0, [0.05, -0.3, 1]);
        if (tL >= 3.3 && tL < 4.05) { moneta.visible = true; dlon(p, 0, moneta.position); moneta.position.y += 0.04; moneta.rotation.set(0, 0, 0); losStart = null; }
        else if (tL >= 4.05 && tL < 5.15) { // lot: łuk ~1,1 m nad dłonią, obroty w locie, upadek przed sędzią
          if (!losStart) losStart = moneta.position.clone();
          const u = Math.min(1, (tL - 4.05) / 1.1);
          moneta.position.set(losStart.x * (1 - u), losStart.y + (0.003 - losStart.y) * u + 1.1 * 4 * u * (1 - u), losStart.z + (-0.2 - losStart.z) * u); moneta.rotation.x += dtL * 34;
        } else if (tL >= 5.15) { moneta.position.set(0, 0.003, -0.2); moneta.rotation.set(los.moneta === "orzeł" ? 0 : Math.PI, 0.6, 0); }
        return;
      }
      const inny = sd === "dom" ? "gosc" : "dom", kp = S_KAP[sd], ki = S_KAP[inny];
      if (tL >= 7.6 && id) { naPozycje(p, id, 5, dtL); return; } // po losowaniu — truchtem na pozycję
      const usc = tL >= 6.8; // uścisk dłoni: krok do rywala
      const patrz = tL >= 3.3 && tL < 6.0 ? Math.atan2(S_REF.x - kp.x, S_REF.z - kp.z) : Math.atan2(ki.x - kp.x, 0);
      idzDo(p, usc ? _losC.set(kp.x * 0.52, 0, kp.z) : kp, 3.4, dtL, patrz);
      if (tL >= 2.0 && tL < 3.3) { if (proporczyki) gestDo(p, 1, ki.x * 0.2, 0.05, ki.z); else gestDo(p, 0, S_REF.x, -0.25, S_REF.z); } // proporczyki albo powitanie sędziego
      else if (tL >= 3.3 && tL < 4.05 && los.wywoluje === sd) gest(p, 0, [0.05, 0.75, 0.6]); // wywołuje stronę monety
      else if (tL >= 5.15 && tL < 6.0) pochyl(p, 0.3); // patrzą na monetę
      else if (tL >= 6.0 && tL < 6.8 && los.wygral === sd) { // wybór: bramka (wskazuje stronę ataku w 1. połowie) albo rozpoczęcie (piłka)
        if (los.wybor === "bramka") gestDo(p, 0, sd === "dom" ? DL / 2 : -DL / 2, 0.15, 0); else gestDo(p, 0, 0, -0.7, 0);
      } else if (usc && tL < 7.6) gestDo(p, 0, 0, -0.3, kp.z); // uścisk dłoni kapitanów
      if (proporczyki && tL >= 0 && tL < 7.6) { // proporczyk w lewej dłoni; od połowy wymiany — u rywala
        const pr = proporczyki[sd === "dom" ? 0 : 1], uKogo = tL < 2.65 ? sd : inny, q = postacie.get(kapLos[uKogo]);
        if (q) { pr.visible = true; dlon(q, 1, pr.position); pr.position.y += 0.03; pr.rotation.set(0, q.g.rotation.y, 0); }
      } else if (proporczyki && tL >= 7.6) proporczyki[sd === "dom" ? 0 : 1].visible = false;
    };
    for (const x of trenerzy) x.t.g.userData.sd = x.sd;
    { const tnt = m.realizm?.trenerNaTrybunach, sdM: "dom" | "gosc" | null = s.mojKlub === m.dom.klubId ? "dom" : s.mojKlub === m.gosc.klubId ? "gosc" : null;
      if (tnt && sdM) { const tr = trenerzy.find((x) => x.sd === sdM)?.t; if (tr) naTrybune(tr, sdM, true); const as = asystentSd(sdM); if (as) as.g.userData.wStrefie = true; } }
    // sylwetki dalekich postaci: zawodnicy (w barwach stroju) od ~95 m, ławka, sztab, fotoreporterzy, chłopcy od piłek od ~45 m
    for (const [id, p] of postacie) { const sd = strona.get(id); if (!sd || !p.rig) continue; const k = s.zawodnicy[id]?.poz === "BR" ? stroje[sd].br : stroje[sd].pole; sylwetka(p, k.baza, k.dodatek, k.baza, 95); }
    for (const p of [...fotografowie, ...chlopcy.map((x) => x.p)]) if (p.rig) sylwetkaOsoby(p, 45);
    for (const p of [...sztabLawki, ...trenerzy.map((x) => x.t)]) if (p.rig) sylwetka(p, "#2b3038", "#1d2536", "#1d2536", 45);
    for (const p of medycy.flatMap((x) => [x.fizjo.p, x.lekarz.p])) if (p.rig) sylwetka(p, "#2b3038", "#1d2536", "#1d2536", 95); // siedzą — sylwetka dopiero z daleka (jak rezerwowi)
    const wszystkiePostacie = (): Postac[] => [...postacie.values(), sedzia, ...asystenci, techniczny, intruz, ...fotografowie, ...chlopcy.map((x) => x.p), ...sztabLawki, ...medycy.flatMap((x) => [x.fizjo.p, x.lekarz.p]), ...trenerzy.map((x) => x.t), ...stewardzi.map((x) => x.p), ...policja.map((x) => x.p), ...ratownicy, ...gniazdowi.map((x) => x.p), ...pirotechnicy.map((x) => x.p)];
    const AKCJE_NOGI = new Set<string>(["strzal", "podanie", "glowka", "przyjecieKlatka", "przyjecieUdo", "przyjeciePodeszwa", "wybicie", "aut"]); // silnik ruchu 1.7: ciało zwalnia pod klipem akcji
    const predk = new Map<Postac, number>(), predkV = new Map<Postac, THREE.Vector3>(), stanRuchu = new Map<Postac, StanRuchu>(), pedy = new Map<Postac, Ped>(); // bieżąca prędkość (m/s czasu gry) — przyspieszanie i hamowanie
    const lezyT = new Map<Postac, number>(); // krótkie leżenie po faulu
    /** łatka 1.11.1: faul z planu minuty (tylko faule z symulacji): sprawca (ukarany albo najbliższy rywal) doskakuje i fauluje
     *  wg rodzaju (wślizg od tyłu, podcięcie, popchnięcie, trzymanie), faulowany pada z pędem na czas z planu. `zd` — gdy faul nie ma
     *  punktu w sekwencji (licznik silnika), scena nadaje zdarzenie odcinka „faul” (gwizdek, gwizdy trybun, komentarz). */
    const wykonajFaul = (f: FaulPlanu, gdzie: THREE.Vector3, zd: boolean, bez?: string) => {
      if (faulePo.has(f)) return; faulePo.add(f);
      const sdO: "dom" | "gosc" = f.sd === "dom" ? "gosc" : "dom";
      const najbl = (sd: "dom" | "gosc", wokol: THREE.Vector3, wyklucz?: string) => { let best: string | undefined, bd = 1e9;
        for (const u of ukladCache) if (u.sd === sd && !u.br && u.id !== wyklucz) { const q = postacie.get(u.id); if (!q || lezyT.has(q)) continue; const dd = q.g.position.distanceToSquared(wokol); if (dd < bd) { bd = dd; best = u.id; } }
        return best; };
      const ofId = f.ofiara && postacie.has(f.ofiara) ? f.ofiara : najbl(sdO, gdzie, bez); const of = ofId ? postacie.get(ofId) : undefined;
      const spId = f.sprawca && postacie.has(f.sprawca) ? f.sprawca : najbl(f.sd, of?.g.position ?? gdzie); const sp0 = spId ? postacie.get(spId) : undefined;
      if (sp0 && of) {
        const dx = of.g.position.x - sp0.g.position.x, dz = of.g.position.z - sp0.g.position.z, l = Math.hypot(dx, dz) || 1;
        if (l > 1.2) faulCel = { id: spId!, x: of.g.position.x - (dx / l) * 0.9, z: of.g.position.z - (dz / l) * 0.9, do: czas + 0.8 }; // doskok do faulowanego
        if (f.rodzaj === "wslizgFaul") { sp0.poza = "wslizg"; sp0.pozaT = slizgStudia() ? 1.2 : 1.0; sp0.g.userData.slizgRadosc = false; sp0.g.userData.wslizgBlok = false; slad(sp0.g.position, sp0.g.rotation.y); }
        else if (f.rodzaj === "podciecie") { sp0.poza = "podanie"; sp0.pozaT = 0.5; }
        else if (p0Gest(sp0)) gestDo(sp0, f.rodzaj === "trzymanie" ? 1 : 0, of.g.position.x, f.rodzaj === "trzymanie" ? 1.1 : 1.35, of.g.position.z);
      }
      if (of && f.upadek > 0) { of.poza = "lezy"; of.pozaT = f.upadek; lezyT.set(of, f.upadek); }
      else if (of) of.g.userData.bark = { do: czas + 0.4, kx: Math.sin(of.g.rotation.y) * 0.4, kz: Math.cos(of.g.rotation.y) * 0.4 }; // trzymanie: szarpnięcie bez upadku
      if (zd && !powtAkcji) { nadajZdarzenie3D({ typ: "odcinek", zd: "faul", kto: ofId, poprzedni: spId, strona: sdO, x: gdzie.x, z: gdzie.z }); if (sdO === "dom") gwizdyT = 2; }
    };
    const p0Gest = (p: Postac) => !!p.rig;
    let gkNurek: { p: Postac; cel: THREE.Vector3; t: number } | null = null;
    let lezacyUraz: Postac | undefined, urazT = 0, urazCiezki = false;
    const nosze = new THREE.Mesh(new THREE.BoxGeometry(2, 0.08, 0.62), new THREE.MeshLambertMaterial({ color: 0xe8e8e8 })); nosze.visible = false; scena.add(nosze);
    const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), osObr = new THREE.Vector3();
    const tvRusztowanie = tvObraz && kdS.pojemnosc < 1500; // klasa B/A, okręgówka: brak trybuny głównej z podestem kamery
    const _kamD: [number, number, number] = [0, 0, 0], _celD: [number, number, number] = [0, 0, 0]; // dźwięk przestrzenny (bez alokacji co klatkę)
    const _rozm = new THREE.Vector2(), _ruchK = new THREE.Vector2(), _srodekPop = new THREE.Vector3(), _ndc = new THREE.Vector3(); let trybPop = "", camPop = new THREE.Vector3(), srodekOk = false;
    // start auto-jakości: telefon od poziomu 2 (bez szarpania pierwszych sekund), komputer od 3; studio może wymusić poziom
    // telefon/tablet: UA albo iPadOS (Safari przedstawia się jak Mac — rozpoznanie po ekranie dotykowym)
    const telefon = telefonTeraz();
    let ostatni = performance.now(), raf = 0, fpsAcc = 0, fpsN = 0, jakosc = studio?.jakosc ?? (tvObraz ? jakoscStartowa({ telefon, lekka: !!ust.lekka, ...sprzetTeraz(renderer.getContext(), W() * H() * (window.devicePixelRatio || 1) ** 2), zapamietana: zapamietanaJakosc() }) : 3) /* łatka 1.8: start wg sprzętu / poziomu z poprzedniego meczu */, jakoscZmianaT = 0, jakoscZapis = -1, klatkaNr = 0, widac = true, zapisKlatki: (t: number) => void = () => undefined;
    const obs = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver((w) => { widac = w[0]?.isIntersecting ?? true; }) : null; obs?.observe(el);
    // limit klatek na telefonie: gdy auto-jakość zeszła do poziomu ≤ 1 (telefon nie wyrabia 60), równe 30 kl./s zamiast szarpanych 35–45 —
    // płynniejszy obraz (stały odstęp klatek) i chłodniejszy iPhone; renderowanie co drugą ramkę ekranu (z tolerancją 4 ms)
    let blokadaWGore = 0; let cienStadionu: THREE.Mesh[] | null = null; // ciężkie siatki stadionu rzucające cień (wyłączane na telefonie przy niskiej jakości)
    let limit30 = false, lod: ProfilLod = profilLod({ telefon: false, lekka: false, jakosc: 3 });
    const petla = () => {
      raf = requestAnimationFrame(petla);
      if (limit30 && performance.now() - ostatni < 1000 / 30 - 4) return;
      const teraz = performance.now(); const dtReal = Math.min(1, (teraz - ostatni) / 1000); ostatni = teraz; zapisKlatki(teraz);
      if (!stan.current.aktywny) return; // przerwa z szatnią 3D — jedna scena WebGL naraz
      aktualizujOpaski(); aktualizujWstrzasnienia(dtReal);
      let dt = Math.min(studio?.dtMaks ?? 0.05, dtReal); czas += dt; klatkaNr++; // studio: większy krok przy programowym renderze (zrzuty z gry, nie z tunelu)
      // auto-jakość z prawdziwego czasu klatki: najpierw głębia ostrości, potem bloom, cienie i rozdzielczość; z histerezą w górę
      fpsAcc += dtReal; fpsN++;
      if (fpsAcc >= 2) { const fps = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0; perf.fps = fps;
        // cel ≥ 30 FPS: poniżej 31 — w dół (efekty → cienie/IK stóp → rzadszy mikser → rozdzielczość), powyżej 50 — w górę (histereza)
        // telefon: cel 60 kl./s (profilLod) — w górę tylko z zapasem czasu wątku i nie wcześniej niż 12 s po zejściu (bez huśtawki poziomów)
        const j0 = jakosc;
        if (studio?.jakosc != null) { /* studio: poziom wymuszony */ } else if (fps < lod.fpsNizej && jakosc > 0) { jakosc--; ustawJakosc(); blokadaWGore = czas + 12; }
        else if (czas > blokadaWGore && (limit30 ? perf.logika + perf.rysowanie < lod.msWyzej : fps > lod.fpsWyzej && perf.logika + perf.rysowanie < lod.msWyzej) && jakosc < (ust.lekka ? 2 : 3)) { jakosc++; ustawJakosc(); }
        // łatka 1.8: poziom ustalony (≥ 25 s bez zmian, scena widoczna) zapamiętany na następny mecz na tym urządzeniu
        if (jakosc !== j0) jakoscZmianaT = czas; else if (studio?.jakosc == null && tvObraz && widac && czas - jakoscZmianaT > 25 && jakoscZapis !== jakosc) { jakoscZapis = jakosc; zapamietajJakosc(jakosc); } } // z limitem 30 kl./s zapas mierzony czasem pracy klatki
      const tLog = performance.now();
      const sp = stan.current.predkosc;
      // dotyk: przeciąganie obraca kamerę tylko w trybie „obrót” — w innych palec przewija stronę
      const ta = stan.current.kamera === "obrot" ? "none" : "pan-y"; if (ta !== dotyk) { dotyk = ta; cv.style.touchAction = ta; }
      if (stan.current.wersja !== wersjaRef.current) {
        stan.current.wersja = wersjaRef.current;
        if (!powtAkcji) nadajZdarzenie3D({ typ: "minuta", min: m.min, polowa: m.polowa, gd: m.gd, gg: m.gg, dom: kd.nazwa, gosc: kg.nazwa, wazne: m.wazne?.typ === "przerwa" ? "przerwa" : m.wazne?.typ === "koniec" || m.koniec ? "koniec" : undefined }); // łatka 1.8
        // spiker: przerwa, frekwencja (2. połowa), koniec — z opóźnieniem, po komentatorze i gwizdku
        if (!spk.przerwa && m.wazne?.typ === "przerwa") { spk.przerwa = true; timery.push(setTimeout(() => mowSpiker(spikerPrzerwa(s, m)), 4000)); }
        if (!spk.frek && m.polowa === 2 && m.min >= 70) { spk.frek = true; mowSpiker(spikerFrekwencja(s, m, m.bezp?.widzowie ?? ust.widzowie)); }
        if (!spk.koniec && m.koniec) { spk.koniec = true; const kr: [number, number] | undefined = m.karne ? [m.karne.d.filter(Boolean).length, m.karne.g.filter(Boolean).length] : undefined;
          timery.push(setTimeout(() => mowSpiker(spikerKoniec(s, m, { sektorGosci: (m.sektorGosci ?? 0) > 0 && kdS.pojemnosc >= 3000, karne: kr }), 0.5), 5000)); }
        // kartki sztabu z tej minuty (hak realizmMeczu)
        try { for (const k of kartkiSztabuTeraz(m)) { const key = `${k.min}|${k.klubId}|${k.kto}|${k.typ}`; if (kartkiSztabuWidziane.has(key)) continue; kartkiSztabuWidziane.add(key);
          const sdK: "dom" | "gosc" = k.klubId === m.dom.klubId ? "dom" : "gosc", kto = k.kto === "trener" ? trenerzy.find((x) => x.sd === sdK)?.t : asystentSd(sdK);
          if (kto && !kto.g.userData.trybuna) kolejkaSztabu.push({ p: kto, typ: k.typ === "czerwona" ? "czerwona" : "zolta" }); } } catch { /* bez kartek sztabu */ }
        // murawa niszczy się w trakcie meczu (pola karne, środek): zużycie rośnie z minutą, szybciej na mokrym; sztuczna — bez zmian
        if (kd.murawa !== "sztuczna") { const dz = Math.min(1, (m.min ?? 0) / 90) * (ust.pogoda === "deszcz" ? 0.14 : ust.pogoda === "snieg" ? 0.1 : 0.06);
          materialyMurawy.forEach((mm, i) => ustawMurawe(mm, { zuzycie: Math.min(1, (zuzycieBaza[i] ?? 0) + dz) })); }
        // czas LED w doliczonym czasie obu połów należy do ligi (Ekstraklasa, 1.–3. Liga): plansza ligi na bandach
        if (opSt?.plan.ledDoliczonyLigi && oprR && ledDolPol !== m.polowa && ((m.polowa === 1 && m.min >= 45) || (m.polowa === 2 && m.min >= 90))) { ledDolPol = m.polowa; stad.ledy?.plansza(oprR.paleta.tlo, oprR.paleta.akcent, oprR.krotka, 50); }
        // łatka 1.11.1: ostatnia akcja połowy (silnik zeruje sekwencję na środek przy zmianie stron) — najpierw dogrywana po starej
        // stronie boiska (strzały i gole z tej minuty są widoczne), rozstawienie do nowej połowy po jej końcu (następna minuta / po golu)
        let dogrywka = false;
        if (polowaWidoku !== undefined && m.polowa !== polowaWidoku) rozstawienie();
        if (m.polowa !== ostPolowa) { const sk = m.sekwencjaKonca, stara = ostPolowa; ostPolowa = m.polowa; planszaBand(7); if (!ust.pusto && ust.widzowie > 0) { trybunaT = TRYBUNA_CZAS; trybunaSd = "dom"; }
          if (sk && sk.polowa === stara && sk.sek.length > 1 && !powtAkcji && !m.karne) { polowaWidoku = stara; dogrywka = true; nowaSekwencja(sk.sek, true); }
          else rozstawienie(); } // zmiana stron po przerwie / w dogrywce
        if (dogrywka) { /* sekwencja końca połowy już ustawiona */ } else if (!powtAkcji) nowaSekwencja(); else powtAkcji.nowa = true; // nowa minuta w trakcie powtórki — odegramy ją po powrocie
        stanStrojow();
        if (ukladWersja !== wersjaRef.current) { ukladCache = sloty(); ukladWersja = wersjaRef.current; nagrLista = ukladCache.map((u) => u.id); }
      }
      // powtórka akcji na żądanie — bez gwizdka, celebracji, trybun i bez rozgrywania kolejnej minuty
      const pa = stan.current.powtorkaAkcji;
      if (pa && pa.id !== ostPowtId) {
        ostPowtId = pa.id;
        if (!powtAkcji) powtAkcji = { segs, si, czeka: czekaNaKrok, koniec: koniecSeg, b: pilka.position.clone(), konT: 0 };
        pilka.position.set(PX(pa.sek[0]?.x ?? 50), R_PILKI, PZ(pa.sek[0]?.y ?? 50)); segs = budujSegmenty(pa.sek, pilka.position); si = 0; czekaNaKrok = false; koniecSeg = false; powtAkcji.konT = 0;
      }
      const gra = sp > 0 && powtorka <= 0;
      const dtg = gra ? dt * sp : 0; // czas gry
      if (gra) czasGry += dtg;
      skalaAnim = skalaTest ?? (powtorka > 0 ? (ujPowt.length ? powtTempo : 0.5) : gra ? Math.max(0.25, Math.min(2, sp)) : 1);
      animowane.clear();
      // ——— powtórka gola: ostatnie ~3 s czasu gry przed golem w zwolnionym tempie (0,5×), kończy się piłką w siatce ———
      if (powtorka > 0) {
        powtorka -= dt;
        if (ujPowt.length) { // kolejne ujęcia: koniec akcji → krótkie zatrzymanie → cięcie na następną kamerę od początku ujęcia
          const u0 = ujPowt[ujI]; powtTempo = u0.tempo;
          if (powtT < powtT1) powtT = Math.min(powtT1, powtT + dt * u0.tempo);
          else { ujStop += dt; if (ujStop > 0.45 && ujI < ujPowt.length - 1) { ujI++; ujStop = 0; powtT = ujPowt[ujI].od; obiektyw?.ciecie(); obiektyw?.grafika(`POWTÓRKA · ${NAZWY_KAMER[ujPowt[ujI].kam]}`); } else if (ujStop > 0.8 && ujI === ujPowt.length - 1) powtorka = 0; }
          if (powtorka <= 0) { ujPowt = []; obiektyw?.plansza(); obiektyw?.grafika(""); }
        } else powtT = Math.min(powtT1, powtT + dt * 0.5);
        odtworz(powtT, dt);
        if (powtorka <= 0 && powtStudio) { powtStudio = false; stan.current.onPowtorka(false); } // powtórka ze studia — mecz toczy się dalej bez zmian
        else if (powtorka <= 0) { stan.current.onPowtorka(false); rozstawienie(); czekaNaKrok = true; stan.current.onKoniecSekwencji(); }
      } else if (celebracja > 0) {
        celebracja -= dt; celebrT += dt;
        if (golSd === "dom") emD = Math.max(emD, 1); else emG = Math.max(emG, 1);
        const sc = strzelec ? postacie.get(strzelec) : undefined;
        if (sc && m.karne) { sc.poza = "radosc"; sc.pozaT = 0.3; anim(sc, 0, dt); }
        else if (sc) {
          // cieszynki: do narożnika, pod własny sektor, do ławki, ślizg na kolanach
          const xr = Math.sign(pilka.position.x || 1);
          const cel = cieszynka === 1 ? (golSd === "dom" ? tmp.set(xr * 20, 0, SZ / 2 - 1.5) : tmp.set(DL / 2 - 10, 0, -SZ / 2 + 1.5))
            : cieszynka === 2 ? tmp.set(golSd === "dom" ? -9 : 9, 0, SZ / 2 - 1) : tmp.set(xr * (DL / 2 - 4), 0, SZ / 2 - 2);
          const d0 = sc.g.position.distanceTo(cel);
          if (cieszynka === 6) { // kontaktowy gol: strzelec z piłką biegnie na środek — bez cieszynki, ponagla kolegów
            const c6 = tmp.set(0, 0, 0), d6 = sc.g.position.distanceTo(c6); sc.poza = d6 > 1 ? "bieg" : "stoi"; sc.pozaT = 0;
            if (d6 > 0.5) { sc.g.position.add(tmp2.subVectors(c6, sc.g.position).normalize().multiplyScalar(Math.min(d6, 6.5 * dt))); obrocDo(sc.g, Math.atan2(-sc.g.position.x, -sc.g.position.z), dt, 8); }
            if (celebrT > 1.2) gest(sc, Math.sin(celebrT * 3) > 0 ? 0 : 1, [Math.sin(celebrT * 3) > 0 ? -0.5 : 0.5, 0.6, 0.6]);
          }
          else if (cieszynka === 3 && celebrT < (slizgStudia() ? 1.9 : 0.9)) { if (sc.poza !== "wslizg") slad(sc.g.position, sc.g.rotation.y); sc.g.userData.slizgRadosc = true; sc.poza = "wslizg"; sc.pozaT = 0.3; sc.g.position.lerp(cel, dt * (celebrT < 0.8 ? 0.9 : 0.25)); } // ślizg na kolanach (klip studia: opad, odchylenie, ręce w górę)
          else if (cieszynka >= 4 && celebrT > 0.8) { // w miejscu: dłoń na herbie (4) albo ręce w górę do trybun (5)
            sc.poza = "stoi"; sc.pozaT = 0.3; obrocDo(sc.g, Math.atan2(-sc.g.position.x * 0.2, SZ / 2 + 10 - sc.g.position.z), dt, 4);
          }
          else { sc.poza = d0 > 1.5 ? "bieg" : "radosc"; sc.pozaT = d0 > 1.5 ? 0 : 0.3; if (d0 > 0.3) { sc.g.position.add(tmp2.subVectors(cel, sc.g.position).normalize().multiplyScalar(Math.min(d0, 7 * dt))); obrocDo(sc.g, Math.atan2(cel.x - sc.g.position.x, cel.z - sc.g.position.z), dt, 8); } }
          if (sc.rig && sc.poza === "bieg" && cieszynka !== 6 && planC.wariant !== "samolot") sc.rig.gornaPoza = "radosc"; // 1.7: cieszynka w biegu (warstwa górna na biegnących nogach)
          anim(sc, d0 > 1.5 && sc.poza === "bieg" ? 7 : 0, dt);
          if (cieszynka === 6) { /* bez gestów radości */ } else if (cieszynka === 4 && celebrT > 0.8) { gestZgiety(sc, 0, [-0.15, -0.5, 1], [0.85, 0.45, 0.15]); gest(sc, 1, [0.3, 1, 0.2]); } // całuje herb / wskazuje na herb
          if (cieszynka === 5 && celebrT > 0.8) { gest(sc, 0, [-0.35, 1, 0.15]); gest(sc, 1, [0.35, 1, 0.15]); }
          // warianty z generatora cieszynek (realizm3d/cieszynki): „samolot” w biegu, palec na ustach do trybun gospodarzy,
          // wskazanie nazwiska na plecach, skromnie (jedna ręka w górę) przy wysokim prowadzeniu
          if (planC.wariant === "samolot" && sc.poza === "bieg") { gest(sc, 0, [-1, 0.05, -0.1]); gest(sc, 1, [1, 0.05, -0.1]); }
          else if (planC.wariant === "cisza" && celebrT > 0.6) gestZgiety(sc, 0, [-0.25, -0.2, 0.9], [0.15, 1, 0.1]);
          else if (planC.wariant === "nazwisko" && celebrT > 0.6 && celebrT < 2.6) { gestZgiety(sc, 0, [-0.6, 0.6, -0.5], [-0.2, 0.5, -1]); gestZgiety(sc, 1, [0.6, 0.6, -0.5], [0.2, 0.5, -1]); }
          else if (planC.wariant === "skromnie" && celebrT > 0.5) gest(sc, 0, [-0.2, 1, 0.1]);
          emocja(sc, cieszynka === 6 ? "krzyk" : "gol", 0.25);
          for (const u of ukladCache) {
            const p = postacie.get(u.id); if (!p || p === sc) continue;
            if (u.sd === golSd && !planC.koledzy) { anim(p, 0, dt); emocja(p, "skupienie", 0.4); continue; } // kontaktowy gol: koledzy bez radości, gotowi do wznowienia
            if (u.sd === golSd && !u.br) { // koledzy dobiegają i ściskają strzelca
              const k = tmp2.copy(sc.g.position).add(new THREE.Vector3(Math.sin(p.faza * 3) * 1.1, 0, Math.cos(p.faza * 3) * 1.1)); const d = p.g.position.distanceTo(k);
              if (d > 0.3) { p.g.position.add(k.sub(p.g.position).normalize().multiplyScalar(Math.min(d, 6.5 * dt))); obrocDo(p.g, Math.atan2(sc.g.position.x - p.g.position.x, sc.g.position.z - p.g.position.z), dt, 8); }
              if (d < 1.2) { p.poza = "radosc"; p.pozaT = 0.3; } else if (p.rig && Math.sin(p.faza * 5.1) > -0.3) p.rig.gornaPoza = "radosc"; // dobiegając — ręce w górę
              anim(p, d > 1.2 ? 6 : 0, dt);
            } else if (u.sd === golSd) { anim(p, 0, dt); if (p.rig) { emocja(p, "radosc", 0.5); if (celebrT < 2.5) gest(p, 0, [-0.3, 1, 0.2]); } } // własny bramkarz: pięść w górę na swojej połowie
            else { anim(p, 0, dt); // rywale stoją zrezygnowani: ręce na głowie / na biodrach, bramkarz pochylony
              if (!p.rig) continue; emocja(p, "rozpacz", 0.6);
              const r3 = Math.floor(((Math.sin(p.faza * 7.3) + 1) / 2) * 3);
              if (u.br || r3 === 0) { pochyl(p, 0.55); gest(p, 0, [-0.12, -0.75, 0.65]); gest(p, 1, [0.12, -0.75, 0.65]); }
              else if (r3 === 1 && celebrT < 3) { gestZgiety(p, 0, [-0.7, 0.75, 0.1], [0.75, 0.55, -0.1]); gestZgiety(p, 1, [0.7, 0.75, 0.1], [-0.75, 0.55, -0.1]); }
              else if (p.rig) p.rig.rece = "biodra";
            }
          }
        }
        if (!siatkaPelna) for (const n of stad.siatki) n.scale.x = 1 + Math.sin(czas * (wybrz(n) > 1.5 ? 22 : 30)) * 0.08 * wybrz(n) * Math.max(0, celebracja - 2); // luźniejsza siatka faluje mocniej i wolniej
        if (celebracja <= 0) {
          if (cieszTest) { cieszTest = false; rozstawienie(); czekaNaKrok = true; stan.current.onKoniecSekwencji(); } // pokaz cieszynki w studiu — bez powtórki
          else if (!m.karne && startPowtorki()) { /* powtórka także w trybie lekkim (bez głębi ostrości) */ } else { if (!m.karne) rozstawienie(); czekaNaKrok = true; stan.current.onKoniecSekwencji(); }
        }
      } else if (wyjscie > 0) {
        // ——— wyjście z tunelu: sędziowie na czele, drużyny parami (kapitan z opaską prowadzi), ustawienie przy linii środkowej,
        // potem rozbiegnięcie na pozycje; kapitanowie idą do sędziego w kole środkowym na losowanie ———
        wyjscie -= dt; emD = Math.max(emD, 0.45); emG = Math.max(emG, 0.45);
        if (!spk.powitanie && wyjscie < 9.6) { spk.powitanie = true; mowSpiker(spikerPowitanie(s, m), 0.6); }
        const fazaW = wyjscie > 6 ? 0 : wyjscie > 2.4 ? 1 : 2;
        const druz = [[m.dom.naBoisku, -1, "dom"], [m.gosc.naBoisku, 1, "gosc"]] as const;
        for (const [ids0, str, sdW] of druz) {
          const kap = kapLos[sdW], ids1 = kap && ids0.includes(kap) ? [kap, ...ids0.filter((x) => x !== kap)] : ids0; // kapitan na czele
          const ids = [...ids1.filter((x) => x === kap || !wychodziOstatni(s.zawodnicy[x])), ...ids1.filter((x) => x !== kap && wychodziOstatni(s.zawodnicy[x]))]; // 2.1.11: rytuał „ostatni z tunelu” — na końcu pary
          ids.forEach((id, i) => {
            const p = postac(id, sdW);
            if (wyjscie > 9.9) { p.g.position.set(str * 0.7, 0, SZ / 2 + 3 + i * 1.1);
              const dW = wyjscieDr(sdW); if (dW.wierzch && p.rig && !wWierzchu.has(id) && wychodziWWierzchu(dW, { id, typ: ubiory.get(id)?.typ })) { nalozWierzch(p.rig, dW.wierzch, ust.lekka, odzSd(sdW)?.herb); wWierzchu.add(id); } }
            else if (wWierzchu.has(id) && fazaZdjecia(wyjscieDr(sdW), wyjscie)) { zdejmijWierzch(p.rig); wWierzchu.delete(id); } // zdejmuje przy hymnie / powitaniu
            if (fazaW < 2) {
              const cel = fazaW === 0 ? tmp.set(str * 0.7, 0, SZ / 2 - 1 - (10 - wyjscie) * 3 + i * 1.1) : tmp.set(str * (1.6 + i * 0.95), 0, 5);
              const d = idzDo(p, cel, fazaW === 0 ? 3.4 : 3.0, dt, 0);
              if (eskorta && i < 11) { const ei = (sdW === "dom" ? 0 : 11) + i; if (fazaW === 0) eskorta.ustaw(ei, p.g.position.x, p.g.position.z, p.g.rotation.y, str); else eskorta.ustaw(ei, p.g.position.x, p.g.position.z + 0.55, 0, 0); } // dziecko za rękę, potem przed zawodnikiem
              if (fazaW === 1 && d < 0.6) { // rytuały przy linii: przeżegnanie, klaśnięcie, poprawianie getrów, machanie do kibiców
                const stP = stylPostaci(p), zR = s.zawodnicy[id], rt = zR ? gestRytualu3d(zR) : stP ? stP.rytual % 4 : i % 4, /* 2.1.11: gest z rytuału przedmeczowego (engine/tozsamosc) */ okno = Math.sin(czas * (0.9 + (stP?.gesty ?? 0.2)) + (stP?.faza ?? i)) > 0.3;
                if (okno && wyjscie < 5.5) {
                  if (rt === 0) gestZgiety(p, 0, [-0.1, -0.35, 1], [0.12, 1, 0.3]);
                  else if (rt === 1) { p.poza = "klaszcze"; p.pozaT = 0.2; }
                  else if (rt === 2) { pochyl(p, 0.55); gest(p, 0, [-0.1, -1, 0.5]); gest(p, 1, [0.1, -1, 0.5]); }
                  else gest(p, (i % 2) as 0 | 1, [i % 2 ? 0.4 : -0.4, 0.9, 0.3], 0.9);
                }
              }
            } else if (los && id === kap) scenaLosowania(p, sdW, dt, id); // kapitan — do koła środkowego
            else naPozycje(p, id, 6.5, dt);
          });
        }
        if (fazaW < 2) idzDo(sedzia, tmp.set(0, 0, fazaW === 0 ? SZ / 2 - 2 - (10 - wyjscie) * 3 : 5), 3.4, dt, 0);
        else if (los) { scenaLosowania(sedzia, null, dt); pilka.position.set(-0.35, R_PILKI, -1.5); }
        else idzDo(sedzia, tmp.set(-7, 0, 6), 5, dt, Math.PI);
        if (wyjscie <= 0) { for (const id of wWierzchu) zdejmijWierzch(postacie.get(id)?.rig); wWierzchu.clear(); if (los) { losT = LOS_CZAS; losCiecie = true; } else { rozstawienie(); reakcjaTrybun("gol", true); nadajZdarzenie3D({ typ: "gwizdek", rodzaj: "start" }); } }
      } else if (losT > 0) {
        // ——— losowanie stron w kole środkowym (reszta drużyn dobiega na pozycje) ———
        losT -= dt; emD = Math.max(emD, 0.45); emG = Math.max(emG, 0.45);
        pilka.position.set(-0.35, R_PILKI, -1.5); // piłka za sędzią — nie zasłania monety i dłoni w zbliżeniu
        for (const [ids, sdW] of [[m.dom.naBoisku, "dom"], [m.gosc.naBoisku, "gosc"]] as const) for (const id of ids) {
          const p = postac(id, sdW); if (id === kapLos[sdW]) scenaLosowania(p, sdW, dt, id); else naPozycje(p, id, 6.5, dt);
        }
        scenaLosowania(sedzia, null, dt);
        if (losT <= 0) { moneta.visible = false; proporczyki?.forEach((x) => (x.visible = false)); rozstawienie(); reakcjaTrybun("gol", true); nadajZdarzenie3D({ typ: "gwizdek", rodzaj: "start" }); }
      } else if (staly && staly.t > 0) {
        staly.t -= dt * (sp >= 4 ? 3 : sp <= 0 ? 0 : 1); // ustawianie do stałego fragmentu (czas rzeczywisty, przy 4–8× szybciej)
        if (staly.t <= 0) staly = null;
      } else if (trzymaj > 0) {
        // ustawianie muru — sędzia odmierza 9,15 m; czas rzeczywisty, aż mur stanie (przy 4–8× bez czekania)
        trzymaj -= dt * (sp >= 4 ? 3 : 1); murCzekaj += dt;
        const murStoi = !murSrodek0 || murIds.every((id) => { const p = postacie.get(id); return !p || p.g.position.distanceTo(murSrodek0!) < 3.5; });
        if (trzymaj <= 0 && !murStoi && murCzekaj < 3.5) trzymaj = 0.05;
      } else if (intruzT > 0) {
        // wtargnięcie na murawę — gra stoi, aż stewardzi wyprowadzą kibica
      } else if (urazT > 0) {
        // przerwa na udzielenie pomocy — gra stoi
      } else if (sp > 0 && segs.length && !czekaNaKrok) {
        // ——— piłka po torze ———
        const sg = segs[si];
        if (sg) {
          if (!sg.start) {
            sg.start = true; wolna.zatrzymaj();
            const kId = si > 0 ? segs[si - 1].p.nosnik : undefined;
            const n = kId ? postacie.get(kId) : sg.p.nosnik ? postacie.get(sg.p.nosnik) : undefined;
            sg.kopiacy = kId ?? sg.p.nosnik;
            sg.prow = !!kId && kId === sg.p.nosnik && !sg.strzal && sg.a.distanceTo(sg.b) > 3; // ten sam zawodnik — prowadzi piłkę
            const przyj = n ? Math.max(0, ((n.g.userData.przyjDo as number) ?? 0) - czas) : 0;
            if (n && !sg.prow && przyj > 0) { sg.czekaj = przyj; sg.zamach = 0.01; } // najpierw dokończ przyjęcie piłki
            else if (n && !sg.prow) ustawKopniecie(sg, n, kId);
            else sg.zamach = 0;
            if (n && sg.prow && los01(kluczMin, si, "zwod") < 0.4) { n.poza = "zwod"; n.pozaT = 0.7; } // zwód na starcie prowadzenia
            // łatka 1.11.1: pojedynek w powietrzu — przy główce (strzał lub zgranie) najbliższy rywal w promieniu 2,5 m skacze razem
            if (n && n.poza === "glowka" && kId) { const sdK = strona.get(kId); let rw: Postac | undefined, bd = 6.25;
              for (const u of ukladCache) if (u.sd !== sdK && !u.br) { const q = postacie.get(u.id); if (!q) continue; const dd = q.g.position.distanceToSquared(n.g.position); if (dd < bd) { bd = dd; rw = q; } }
              if (rw) { rw.poza = "glowka"; rw.pozaT = 0.5; } }
            // łatka 1.11.1: bramkarz przy dośrodkowaniu — wyjście (chwyt / piąstka) tylko zgodnie z planem minuty (kto dalej ma piłkę w silniku)
            { const dec = planTeraz?.odcinki[si]?.bramkarz?.dosr;
              if (dec && dec !== "zostaje" && !powtAkcji) { const brSd: "dom" | "gosc" = sg.p.x > 50 ? "gosc" : "dom", gkU = ukladCache.find((u) => u.br && u.sd === brSd), gk = gkU ? postacie.get(gkU.id) : undefined;
                if (gk && gkU) { gkNurek = { p: gk, cel: sg.b.clone().setY(0), t: Math.max(0.6, sg.dur * 0.95) }; gk.g.userData.dosr = dec; gk.g.userData.dosrSi = si; } } }
            { const nx = segs[si + 1]; // łatka 1.8: okazja — piłka idzie do strzelca blisko bramki (komentarz i trybuny chwilę PRZED strzałem)
              const dB = Math.hypot(DL / 2 - Math.abs(sg.b.x), sg.b.z);
              if (!powtAkcji && nx?.strzal && dB < 24 && sg.p.nosnik) nadajZdarzenie3D({ typ: "okazja", kto: sg.p.nosnik, strona: strona.get(sg.p.nosnik) ?? (sg.b.x * kierStron() > 0 ? "dom" : "gosc"), x: sg.b.x, z: sg.b.z, dystans: dB }); }
            sg.tt = 0;
          }
          const n0 = sg.kopiacy ? postacie.get(sg.kopiacy) : undefined;
          if ((sg.czekaj ?? 0) > 0) { sg.czekaj! -= dt * skalaAnim; if (sg.czekaj! <= 0 && n0) ustawKopniecie(sg, n0, sg.kopiacy); }
          if ((sg.zamach ?? 0) > 0 && !((sg.czekaj ?? 0) > 0) || (sg.czekaj ?? 0) > 0) {
            // przyjęcie i ustawienie: piłka dochodzi do nogi wiodącej kopiącego (bez ślizgu), opada z wysokości
            if (!((sg.czekaj ?? 0) > 0)) sg.zamach! -= dt * skalaAnim;
            if (n0) { const ry = n0.g.rotation.y, lew = stylPostaci(n0)?.lewonozny ? -1 : 1, fx = Math.sin(ry), fz = Math.cos(ry);
              _pT.set(n0.g.position.x + fx * 0.42 - Math.cos(ry) * 0.12 * lew, R_PILKI, n0.g.position.z + fz * 0.42 + Math.sin(ry) * 0.12 * lew);
              pilka.position.lerp(_pT, 1 - Math.exp(-dt * 10)); }
            if (sg.zamach! <= 0 && !((sg.czekaj ?? 0) > 0)) {
              sg.zamach = 0; sg.a.copy(pilka.position);
              { // łatka 1.8: kontakt stopy z piłką → szyna zdarzeń 3D (dźwięk z miejsca kontaktu, komentarz)
                const dl = Math.hypot(sg.b.x - pilka.position.x, sg.b.z - pilka.position.z);
                const rodz: RodzajKopniecia3D = sg.strzal ? "strzal" : pilka.position.y > 1.3 ? "glowka" : sg.h > 0.6 || dl > 32 ? "dlugie" : "podanie";
                if (!powtAkcji) nadajZdarzenie3D({ typ: "kopniecie", rodzaj: rodz, kto: sg.kopiacy, strona: sg.kopiacy ? strona.get(sg.kopiacy) : undefined, x: pilka.position.x, z: pilka.position.z, sila: sg.strzal ? 1 : rodz === "dlugie" ? 0.7 : 0.4, dlugosc: dl, doKogo: sg.p.nosnik });
                else kopniecie(sg.strzal ? 1 : 0.4); } // powtórka akcji: sam dźwięk
            }
          }
          if (!sg.zamach && !sg.zag && !sg.prow) {
            // tor zagrania z fizyki: czas lotu wg typu (strzał 26–32 m/s, przerzut po łuku, podanie po ziemi), wysokość końcowa z silnika
            sg.a.copy(pilka.position);
            const d = Math.hypot(sg.b.x - sg.a.x, sg.b.z - sg.a.z), bY = R_PILKI + sg.hk;
            // fizyka zagrania z silnika (PunktAkcji.fiz): prędkość strzału, podkręcenie, rotacja górna/wsteczna, knuckleball
            const fz = sg.p.fiz, rz = rotacjaZagrania(sg.p);
            const T = czasZagrania(d, sg.h, sg.strzal, fz && fz.r === "s" ? Math.max(18, fz.v) : 26 + (sg.jit ?? 0.5) * 6); // łatka 1.11.1: wspólny z testerem
            sg.dur = Math.max(0.2, T);
            sg.zag = fz ? zagraj(sg.a, _pT.set(sg.b.x, bY, sg.b.z), sg.dur, sg.h, 0, fiz, { wPion: rz.krec, gorna: sg.h > 0.3 || sg.strzal ? rz.gorna : 0, knuckle: fz.r === "s" && !fz.k && !fz.t }, sg.jit)
              : zagraj(sg.a, _pT.set(sg.b.x, bY, sg.b.z), sg.dur, sg.h, sg.strzal || sg.h > 0.6 ? sg.krec : 0, fiz);
          }
          if (sg.prow && !sg.zag) { const d = Math.hypot(sg.b.x - sg.a.x, sg.b.z - sg.a.z); sg.dur = Math.max(0.6, d / 5.4); }
          const prev = tmp2.copy(pilka.position);
          if (!sg.zamach) {
            sg.tt = (sg.tt ?? 0) + dtg; sg.t = sg.tt / sg.dur;
            if (sg.prow && n0) { // prowadzenie piłki (silnik ruchu 1.7): dotknięcie w chwili wymachu nogi wiodącej (faza kroku postaci),
              // potem piłka toczy się z oporem murawy; siła dotknięcia z prędkości i długości kroku — przy następnym dotknięciu znów jest przy nodze
              const ry = n0.g.rotation.y, velN = predkV.get(n0), vP = velN ? Math.hypot(velN.x, velN.z) : 0, fR = n0.rig?.gen ? n0.rig.faza : undefined;
              const AR = fiz.toczenie * 9.81 * 1.6, fK = stylPostaci(n0)?.lewonozny ? 0.92 : 0.42;
              let dotyk = false;
              if (dryb.sg !== sg) { dryb.sg = sg; dryb.fPop = fR ?? -1; dotyk = true; dryb.dotyki = 0; }
              else if (fR != null) { const a0 = dryb.fPop; dotyk = a0 >= 0 && (a0 <= fR ? a0 < fK && fR >= fK : a0 < fK || fR >= fK); dryb.fPop = fR; }
              else { const faza = (sg.tt * 1.8) % 1; dotyk = faza < (sg.tt - dtg) * 1.8 % 1; }
              if (dotyk) {
                if (dryb.dotyki++ === 0 && !powtAkcji) nadajZdarzenie3D({ typ: "kopniecie", rodzaj: "prowadzenie", kto: sg.kopiacy, strona: sg.kopiacy ? strona.get(sg.kopiacy) : undefined, x: pilka.position.x, z: pilka.position.z, sila: 0.15 }); // pierwsze dotknięcie rajdu (komentarz + dźwięk)
                else kopniecie(0.15);
                const kx = vP > 0.5 ? velN!.x / vP : Math.sin(ry), kz = vP > 0.5 ? velN!.z / vP : Math.cos(ry);
                const L = (n0.rig?.Lkroku ?? 2.2) * (n0.g.scale.y || 1), T = vP > 0.5 ? Math.min(1.2, L / vP) : 0.6;
                const przed = (pilka.position.x - n0.g.position.x) * kx + (pilka.position.z - n0.g.position.z) * kz;
                const u = Math.max(0.5, vP + 0.5 * AR * T + (0.45 + vP * 0.06 - przed) / T * 0.9);
                dryb.vx = kx * u; dryb.vz = kz * u;
              }
              if (dtg > 0) { const v0 = Math.hypot(dryb.vx, dryb.vz); if (v0 > 1e-4) { const k0 = Math.max(0, v0 - AR * dtg) / v0; dryb.vx *= k0; dryb.vz *= k0; }
                pilka.position.x += dryb.vx * dtg; pilka.position.z += dryb.vz * dtg; }
              pilka.position.y += (R_PILKI - pilka.position.y) * Math.min(1, dt * 10);
              // smycz: piłka nigdy nie ucieka dalej niż ~2,6 m ani nie zostaje za plecami (zwrot, hamowanie) — miękkie przyciągnięcie przed stopę
              { const ox = pilka.position.x - n0.g.position.x, oz = pilka.position.z - n0.g.position.z, dd = Math.hypot(ox, oz), pr = ox * Math.sin(ry) + oz * Math.cos(ry);
                if (dd > 2.6 || pr < 0.1) { _pT.set(n0.g.position.x + Math.sin(ry) * 0.6, R_PILKI, n0.g.position.z + Math.cos(ry) * 0.6); pilka.position.lerp(_pT, 1 - Math.exp(-dt * 6)); } }
              if (n0.g.position.distanceTo(sg.b) < 1.2) sg.t = Math.max(sg.t, 1);
            } else if (sg.zag) {
              const z0 = sg.p.zdarzenie, doBramki = sg.strzal && (z0 === "gol" || z0 === "slupek" || z0 === "strzal" || z0 === "spalony");
              if (sg.wolna) wolna.krok(dtg, pilka.position, pilka.quaternion);
              else {
                naTorze(sg.zag, Math.min(sg.tt, sg.dur), pilka.position);
                // tuż przed bramką piłka staje się wolna: odbicie od słupka/poprzeczki i wpadanie do siatki liczy cannon-es
                if (doBramki && sg.tt >= sg.dur - 0.07) { naTorze(sg.zag, sg.dur - 0.07 - 1 / 120, _vT); _vT.subVectors(pilka.position, _vT).multiplyScalar(120); wolna.wypusc(pilka.position, _vT, sg.zag.wStart); wolna.zawodnicy = undefined; sg.wolna = true; }
              }
            }
          }
          if (!sg.wolna) { tmp.subVectors(pilka.position, prev); tmp.y = 0; const ds = tmp.length(); if (ds > 1e-4) { osObr.set(tmp.z, 0, -tmp.x).normalize(); pilka.rotateOnWorldAxis(osObr, ds / R_PILKI); } } // toczenie: ω = v / r
          const u = Math.min(1, sg.t);
          // bramkarz rzuca się chwilę przed dotarciem piłki — w stronę piłki (we własnym układzie: lustro klipu wg strony)
          if (sg.strzal && u > 0.55 && !sg.parada && (sg.p.zdarzenie === "obrona" || sg.p.zdarzenie === "gol")) {
            sg.parada = true;
            const gk = ukladCache.filter((x) => x.br).map((x) => postacie.get(x.id)!).filter(Boolean).sort((a, b) => a.g.position.distanceTo(sg.b) - b.g.position.distanceTo(sg.b))[0];
            if (gk && gk.g.position.distanceTo(sg.b) < 12) {
              const ry = gk.g.rotation.y; const lx = Math.cos(ry), lz = -Math.sin(ry); // lokalne +x postaci w świecie
              const bok = (sg.b.x - gk.g.position.x) * lx + (sg.b.z - gk.g.position.z) * lz;
              // łatka 1.11.1: rodzaj interwencji z mechanika/bramkarz (chwyt, koszyk, parada, parada wysoka nad poprzeczkę, gwiazda, noga, spóźniona)
              const iw = interwencjaBr(sg.p.zdarzenie === "gol" ? "gol" : "obrona", bok, sg.hk, sg.a.distanceTo(gk.g.position), `${kluczMin}|${si}`);
              const jedenNaJeden = (iw === "gwiazda" || iw === "noga") && slizgStudia();
              if (jedenNaJeden && iw === "gwiazda") { gk.poza = "bramkarzGwiazda" as Postac["poza"]; gk.pozaT = 1.0; gk.kierParady = bok >= 0 ? 1 : -1; }
              else if (jedenNaJeden) { gk.poza = "bramkarzNoga" as Postac["poza"]; gk.pozaT = 0.95; gk.kierParady = bok >= 0 ? 1 : -1; }
              else if (iw === "chwyt" || iw === "koszyk") { gk.g.userData.chwytDo = czas + 1.3 / Math.max(0.25, skalaAnim); gk.g.userData.chwytWys = sg.hk; gk.g.userData.chwyt = true; } // strzał w bramkarza: chwyt (ręce do piłki, „koszyk” przy niskim)
              else { gk.poza = "rzut"; gk.pozaT = 1.4; gk.kierParady = bok >= 0 ? 1 : -1; gk.g.userData.paradaWysoka = iw === "paradaWysoka" || sg.hk > 1.3; } // parada wysoka/niska (klipy generatora ruchu)
              if (!jedenNaJeden) gkNurek = { p: gk, cel: tmp.set(sg.b.x - Math.sign(sg.b.x) * 0.6, 0, sg.p.zdarzenie === "gol" ? gk.g.position.z + (sg.b.z - gk.g.position.z) * 0.55 : sg.b.z).clone(), t: 0.45 };
            }
          }
          if (sg.t >= 1) {
            sg.a.y = 0;
            const z = sg.p.zdarzenie, wPowt = !!powtAkcji;
            const nastepny = segs[si + 1];
            if (nastepny) nastepny.a.y = pilka.position.y;
            // przechwyt: piłka trafia do rywala — wślizg / doskok
            const odb = sg.p.nosnik ? postacie.get(sg.p.nosnik) : undefined, pop = si > 0 ? segs[si - 1].p.nosnik : undefined;
            if (odb && pop && strona.get(pop) !== strona.get(sg.p.nosnik!) && s.zawodnicy[sg.p.nosnik!]?.poz !== "BR" && planTeraz?.odcinki[si]?.pojedynek?.rodzaj === "wslizg") { odb.poza = "wslizg"; odb.pozaT = slizgStudia() ? 1.2 : 1.0; odb.g.userData.slizgRadosc = false; odb.g.userData.wslizgBlok = sg.strzal; slad(odb.g.position, odb.g.rotation.y); } // wślizg do końca (ze wstaniem; wcześniej ucięty w połowie klipu), blok przy strzale
            else if (odb && !sg.strzal && !sg.prow && sg.zag && odb.g.position.distanceTo(pilka.position) < 2.5) { // przyjęcie piłki: klatka / udo / podeszwa wg wysokości i prędkości
              const yP = pilka.position.y, vP = sg.zag.vKon.length();
              const typ = yP > 1.25 ? "przyjecieKlatka" : yP > 0.55 ? "przyjecieUdo" : vP > 7 ? "przyjeciePodeszwa" : "";
              if (typ) { odb.poza = typ as Postac["poza"]; odb.pozaT = 0.55; odb.g.userData.przyjDo = czas + 0.5 / Math.max(0.25, skalaAnim); }
            }
            if (odb && pop && odb.poza !== "wslizg" && planTeraz?.odcinki[si]?.pojedynek && !powtAkcji) { // łatka 1.11.1: pojedynek bez faulu (z planu): bark w bark, walka w powietrzu
              const pj = planTeraz.odcinki[si].pojedynek!, prz = postacie.get(pop);
              if (pj.rodzaj === "bark" && prz && prz.g.position.distanceTo(odb.g.position) < 3.5) { const dx = prz.g.position.x - odb.g.position.x, dz = prz.g.position.z - odb.g.position.z, l = Math.hypot(dx, dz) || 1;
                prz.g.userData.bark = { do: czas + 0.5, kx: dx / l, kz: dz / l }; odb.g.userData.bark = { do: czas + 0.35, kx: -dx / l * 0.3, kz: -dz / l * 0.3 }; }
              else if (pj.rodzaj === "powietrze" && prz && prz.g.position.distanceTo(odb.g.position) < 4) { prz.poza = "glowka"; prz.pozaT = 0.5; odb.poza = "glowka"; odb.pozaT = 0.5; }
            }
            // łatka 1.11.1: bramkarz po dośrodkowaniu — chwyt (piłka w rękach) albo piąstkowanie (ręka w górę, wyskok); dalej piłka wg silnika
            { const gkD = ukladCache.filter((u) => u.br).map((u) => postacie.get(u.id)).find((q) => q?.g.userData.dosrSi === si && q.g.userData.dosr);
              if (gkD && !wPowt) { const dec = gkD.g.userData.dosr as string; gkD.g.userData.dosr = undefined;
                if (dec === "chwyt" && odb === gkD) { gkD.g.userData.chwytDo = czas + 1.1; gkD.g.userData.chwytWys = Math.max(1.6, pilka.position.y); gkD.g.userData.chwyt = true; }
                else if (dec === "piastka" && gkD.g.position.distanceTo(pilka.position) < 4.5) { gestDo(gkD, 0, pilka.position.x, pilka.position.y + 0.4, pilka.position.z); gkD.g.userData.wyskok = czas + 0.45; } } }
            if (!wPowt) {
              const chwycil = z === "obrona" && !!sg.zag && ukladCache.some((x) => x.br && postacie.get(x.id)?.g.userData.chwyt);
              if (chwycil) for (const x of ukladCache) { const gp = x.br ? postacie.get(x.id) : undefined; if (gp?.g.userData.chwyt) { gp.g.userData.chwyt = false; pilka.position.set(gp.g.position.x + Math.sin(gp.g.rotation.y) * 0.35, 1.05, gp.g.position.z + Math.cos(gp.g.rotation.y) * 0.35); if (nastepny) nastepny.a.copy(pilka.position); } } // piłka złapana — zostaje w rękach
              if (z === "obrona" && sg.zag && !chwycil) { // parada: bramkarz odbija piłkę w bok / na rzut rożny — dalej wolna piłka
                const v = sg.zag.vKon, bok = Math.sign(pilka.position.z || 1);
                wolna.wypusc(pilka.position, _vT.set(-v.x * 0.25, Math.abs(v.length()) * 0.12 + 1.5, bok * (3 + los01(kluczMin, si, "par") * 4) + v.z * 0.2)); wolna.zawodnicy = zawXZ; // łatka 1.11.1: odbita piłka może trafić zawodnika (rykoszet)
              }
              if (z === "obrona") { ochT = 1; /* trybuny: most3d (scenariusz „obrona”) */ if (sg.b.x * kierStron() > 0) emD = Math.max(emD, 0.6); else emG = Math.max(emG, 0.6); }
              if (z === "slupek") { ochT = 1.2; emD = Math.max(emD, 0.7); emG = Math.max(emG, 0.7); }
              if (tvObraz && (z === "slupek" || z === "obrona" || (z === "strzal" && Math.abs(sg.b.x) > DL / 2 - 1)) ) { okazjaT = 2.2; okazjaSd = sg.b.x * kierStron() > 0 ? "dom" : "gosc"; okazjaX = Math.sign(sg.b.x || 1); } // zmarnowana okazja — ręce na głowie
              { // łatka 1.11.1: faule planu przy tym punkcie (wolny / faul przed karnym lub kartką / licznik silnika przed akcją)
                const fs = planTeraz?.faule.filter((f) => f.przy === si) ?? [];
                for (const f of fs) wykonajFaul(f, pilka.position, f.zrodlo === "licznik", si === 0 ? sg.p.nosnik : undefined);
                if (si === 0 && fs.some((f) => f.zrodlo === "licznik") && sg.p.nosnik) { const kw = postacie.get(sg.p.nosnik); if (kw) kw.g.userData.przyjDo = czas + 1.4; } // rzut wolny po faulu: chwila na ustawienie
                if (z === "faul" && odb && !fs.length) { odb.poza = "lezy"; odb.pozaT = 1.2; lezyT.set(odb, 1.2); } }
            }
            // rzut karny w meczu: ustawienie (piłka na 11. metrze, zawodnicy poza polem karnym, bramkarz na linii), skupienie
            if (z === "karny" && !m.karne && !wPowt) { staly = { typ: "karny", t: 2.8, poz: sg.b.clone(), wyk: sg.p.nosnik }; const pw = sg.p.nosnik ? postacie.get(sg.p.nosnik) : undefined; if (pw) emocja(pw, "skupienie"); }
            if (z === "rozny" && !wPowt) { staly = { typ: "rozny", t: 2.4, poz: sg.b.clone(), wyk: sg.p.nosnik, atak: sg.b.x * kierStron() > 0 ? "dom" : "gosc" }; }
            if (z === "aut" && !wPowt) { autKto = sg.b.x < 0 ? 0 : 1; autKierT = 2; const wyrzuca = m.pilka.strona === "dom" ? "gosc" : "dom"; autKier = (wyrzuca === "dom" ? 1 : -1) * kierStron(); }
            if (z === "strzal" && !wPowt && Math.abs(sg.b.x) > DL / 2 - 1) { ochT = 0.9; } // „uuu” po strzale obok — trybuna się podrywa (dźwięk: most3d)
            if (z === "faul" && !wPowt && odb && strona.get(sg.p.nosnik!) === "dom") { gwizdyT = 2; } // faul na gospodarzu — gwizdy trybun (dźwięk: most3d)
            // łatka 1.8: koniec odcinka → szyna zdarzeń 3D (komentarz w tej klatce, reakcje trybun i gwizdek ze scenariuszy dźwięku)
            if (!wPowt && z && z !== "gol" && !(m.karne && (z === "karny" || z === "wolny"))) {
              const nos = sg.p.nosnik, bramX = Math.sign(sg.b.x || 1) * DL / 2;
              const sd: "dom" | "gosc" | undefined = z === "strzal" || z === "obrona" || z === "slupek" ? (sg.kopiacy ? strona.get(sg.kopiacy) : undefined)
                : z === "rozny" ? (sg.b.x * kierStron() > 0 ? "dom" : "gosc") : z === "aut" ? (m.pilka.strona === "dom" ? "gosc" : "dom") : z === "spalony" ? (pop ? strona.get(pop) : undefined) : nos ? strona.get(nos) : undefined;
              const dyst = z === "strzal" || z === "obrona" || z === "slupek" ? Math.hypot(DL / 2 - Math.abs(sg.a.x), sg.a.z) : Math.hypot(bramX - sg.b.x, sg.b.z);
              nadajZdarzenie3D({ typ: "odcinek", zd: z, kto: nos, poprzedni: sg.kopiacy ?? pop, strona: sd, x: sg.b.x, z: sg.b.z, dystans: dyst });
            }
            if (z === "wolny" && !wPowt && los01(kluczMin, si, "posr") < 0.3) sedziaPosredniT = 3; // rzut wolny pośredni — ręka w górę do wykonania
            if (z === "faul" && !wPowt && si < segs.length - 1 && los01(kluczMin, si, "korz") < 0.5) { sedziaKorzyscT = 1.6; } // przywilej korzyści — obie ręce do przodu
            if (z === "wolny" && !m.karne && !wPowt) {
              murPkt = sg.b.clone(); murSi = si + 1; murIds = []; // gwizdek: most3d (odcinek „wolny”)
              const bramkaX = Math.sign(murPkt.x || 1) * DL / 2; const broni: "dom" | "gosc" = (bramkaX > 0) === (kierStron() > 0) ? "gosc" : "dom";
              const dBr = Math.hypot(bramkaX - murPkt.x, murPkt.z);
              if (dBr < 32) { // mur tylko w zasięgu strzału: 2–5 zawodników zależnie od odległości i kąta
                const kat = Math.abs(Math.atan2(murPkt.z, Math.abs(bramkaX - murPkt.x)));
                const ile = dBr < 20 ? (kat < 0.5 ? 5 : 4) : dBr < 26 ? 3 : 2;
                murIds = ukladCache.filter((u) => u.sd === broni && !u.br).map((u) => ({ id: u.id, d: postac(u.id, u.sd).g.position.distanceTo(murPkt!) })).sort((a, b) => a.d - b.d).slice(0, ile).map((x) => x.id);
                trzymaj = 1.2; murCzekaj = 0; sprayT = 6;
              } else { trzymaj = 0.5; murCzekaj = 0; }
            }
            if (z === "spalony") { // linie spalonego z różnicą w cm: przy zdarzeniu (ligi z VAR) i w każdej powtórce
              const spal = sg.p.spal ?? segs.find((x) => x.p.spal)?.p.spal;
              if (spal && (m.var || wPowt)) { linieSp.pokaz(spal, PX); spalT = wPowt ? 4.5 : 3.5; linieVar.forEach((l) => (l.visible = false)); }
            }
            if (z === "spalony" && !wPowt) {
              // chorągiewkę podnosi asystent z tej połowy; asystenci społeczni (klasy A–C) nie sygnalizują spalonych — gest sędziego
              if (spoleczni) sedziaGestT = 1.6; else { flagaKto = sg.b.x < 0 ? 0 : 1; flagaT = 2.2; }
              if (m.var && Math.abs(sg.b.x) > DL / 2 - 1) { // anulowany gol → VAR: linie z prawdziwych pozycji napastnika i przedostatniego obrońcy
                const sd = Math.sign(sg.b.x || 1); const napS = pop ? strona.get(pop) : undefined;
                const nap = pop ? postacie.get(pop) : undefined;
                const obrX = ukladCache.filter((u) => napS && u.sd !== napS).map((u) => postacie.get(u.id)!.g.position.x * sd).sort((a, b) => b - a);
                const xo = (obrX[1] ?? DL / 2 - 14) * sd;
                const xn = nap ? (Math.abs(nap.g.position.x) > Math.abs(xo) + 0.05 ? nap.g.position.x : xo + sd * (0.08 + Math.random() * 0.2)) : xo + sd * 0.15;
                if (!linieSp.grupa.visible) { linieVar[0].position.x = xo; linieVar[1].position.x = xn; linieVar.forEach((l) => (l.visible = true)); } varT = 3.5; varGestT = 3; }
            }
            if (z === "gol") {
              if (siatkaPelna) trafienieSiatki(stad.siatki, pilka.position, czas, 0.7 + (sg.strzal ? 0.35 : 0.15) + Math.min(0.45, (DL / 2 - Math.abs(sg.a.x)) / 50)); // worek w miejscu trafienia
              if (wPowt) { if (!siatkaPelna) for (const n of stad.siatki) n.scale.x = 1 + 0.08 * wybrz(n); }
              else {
                stan.current.onGol?.();
                const domGol = m.karne ? m.pilka.strona === "dom" : sg.p.x > 50; golSd = domGol ? "dom" : "gosc"; strzelec = sg.p.nosnik; celebracja = m.karne ? 1.3 : 4.2; celebrT = 0; // gwizdek: most3d (zdarzenie „gol”)
                golDystans = DL / 2 - Math.abs(sg.a.x); golKarny = segs.some((x) => x.p.zdarzenie === "karny"); golGlowka = sg.a.y > 1.2 && !golKarny; // do generatora ujęć powtórki
                { const scP = strzelec ? postacie.get(strzelec) : undefined; // generator cieszynek: firmowa z DNA + sytuacja (wynik, minuta, wyjazd, derby)
                  const bil = domGol ? m.gd - m.gg : m.gg - m.gd;
                  planC = scP && strzelec ? planCieszynki({ klucz: strzelec, firmowa: cieszynkaMeczu(s, s.zawodnicy[strzelec], stylPostaci(scP)?.cieszynka), wyjazd: !domGol, derby: !!derbyN, minuta: m.min, bilans: bil, karne: !!m.karne }) : { typ: 0, wariant: "brak", koledzy: true };
                  cieszynka = planC.typ; }
                radoscTrenera = golSd; radoscT = 4; if (domGol && race) raceT = 7; if (tvObraz && !m.karne) celebracja = 5.4; // obraz TV: czas na przebitki ławki i trybun
                if (!tvObraz && !m.karne && stan.current.kamera === "auto") przebitka = { typ: "trener", t: 2.4, sd: golSd, czekaj: celebracja }; // po cieszynce: trener strzelców przy linii
                for (const u of ukladCache) { const p = postacie.get(u.id); if (p) emocja(p, u.id === strzelec ? "gol" : u.sd === golSd ? "radosc" : "porazka", 0.25); } // mimika: strzelec krzyczy z radości, rywale zawiedzeni
                // trybuny wg strony: gol gospodarzy — ryk stadionu; gol gości — cisza na trybunach gospodarzy, szaleje klatka gości
                if (domGol) { emD = 1; } else { emG = 1; emD = Math.min(emD, 0.05); } // dźwięk trybun: most3d (scenariusz „gol”: ryk gospodarzy albo klatka gości + pomruk)
                { const gl = m.gole[m.gole.length - 1], wlasny = gl?.typ === "samoboj"; // łatka 1.8: gol → komentarz (strzelec, asysta, wynik) i dźwięk
                  const asy = gl?.asysta ?? (() => { const a = segs[si - 2]?.p.nosnik; return a && a !== strzelec && strona.get(a) === golSd ? a : undefined; })();
                  nadajZdarzenie3D({ typ: "gol", strona: golSd, kto: wlasny ? undefined : (gl?.strzelec ?? strzelec), asysta: wlasny ? undefined : asy, karny: golKarny || !!m.karne, glowka: golGlowka, dystans: golDystans, gd: m.gd, gg: m.gg, min: m.min }); }
                { const kStrz = s.kluby[domGol ? m.dom.klubId : m.gosc.klubId]; const [b1, b2] = barwyKlubu(kStrz?.nazwa ?? ""); if (domGol) stad.ledy?.gol(b1, b2, "GOOOL!"); golTab[domGol ? 0 : 1]++; }
                koniecSeg = true;
              }
            }
            si++;
            if (si >= segs.length && !koniecSeg) {
              czekaNaKrok = true;
              // rytm gry: wznowienie po aucie / wybiciu od bramki / chwycie bramkarza trwa (gra na czas — dłużej)
              if (!wPowt) koniecOpozn = 0.01 + (z === "aut" ? 1.5 : z === "strzal" ? 2.5 : z === "obrona" ? 1.5 : 0) * (m.okrzyk?.typ === "czas" ? 1.8 : 1);
              // łatka 1.11.1: faule z licznika silnika po akcji (faul po stracie / przy wznowieniu) — gwizdek i chwila przerwy
              if (!wPowt) { const fs = planTeraz?.faule.filter((f) => f.przy === -1) ?? []; for (const f of fs) wykonajFaul(f, pilka.position, true); if (fs.length) koniecOpozn += 1.6; }
            }
          }
        }
      }
      if (koniecOpozn > 0 && !powtAkcji) { koniecOpozn -= Math.max(dtg, sp > 0 ? dt * 0.25 : 0); if (koniecOpozn <= 0) { koniecOpozn = 0; stan.current.onKoniecSekwencji(); } }
      // wolna piłka po zakończonym odcinku (odbicie od słupka, piłka w siatce, niecelny strzał, parada) — symulacja cannon-es
      if (wolna.aktywna && powtorka <= 0 && !(segs[si]?.wolna && !czekaNaKrok && wyjscie <= 0 && losT <= 0)) { const dW = sp > 0 ? dt * Math.max(0.25, Math.min(4, sp)) : 0; if (dW > 0) wolna.krok(dW, pilka.position, pilka.quaternion); }
      // koniec powtórki na żądanie → powrót do stanu meczu (bez rozgrywania minuty)
      if (powtAkcji && czekaNaKrok) { powtAkcji.konT += dt; if (powtAkcji.konT > 1.5) { const pa0 = powtAkcji; powtAkcji = null; for (const n of stad.siatki) n.scale.x = 1;
        pilka.position.copy(pa0.b);
        if (pa0.nowa) nowaSekwencja(); else { segs = pa0.segs; si = pa0.si; czekaNaKrok = pa0.czeka; koniecSeg = pa0.koniec; } } }
      // ——— zawodnicy: cele i ruch ———
      if (powtorka <= 0 && celebracja <= 0 && wyjscie <= 0 && losT <= 0) {
        const bx = pilka.position.x, bz = pilka.position.z, k = kierStron();
        if (murPkt && si > murSi) { murPkt = null; murIds = []; }
        const murSrodek = murPkt && murIds.length ? murPkt.clone().add(tmp.set(Math.sign(murPkt.x || 1) * DL / 2 - murPkt.x, 0, -murPkt.z).normalize().multiplyScalar(9.15)) : null;
        murSrodek0 = murSrodek;
        const murKier = murPkt && murSrodek ? new THREE.Vector3().subVectors(murSrodek, murPkt).normalize() : null;
        // sędzia znaczy pianką linię muru (9,15 m)
        sprayT = Math.max(0, sprayT - dt); spray.visible = sprayT > 0 && !!murSrodek && !!murKier;
        if (spray.visible && murSrodek && murKier) { spray.position.set(murSrodek.x, 0.025, murSrodek.z); spray.rotation.z = Math.atan2(murKier.x, murKier.z) + Math.PI / 2; (spray.material as THREE.MeshBasicMaterial).opacity = Math.min(0.85, sprayT * 0.3); }
        // nowe kontuzje (po kolei) → leży, wbiega fizjoterapeuta, gra stoi; leżenie niezależne od tego, czy AI już zdjęło zawodnika
        if (m.urazy.length > ostUraz) { const u = m.urazy[ostUraz]; ostUraz++; lezacyUraz = postacie.get(u.id); if (stan.current.kamera === "auto" && tvObraz && lezacyUraz) przebitka = { typ: "twarz", t: 1.8, p: lezacyUraz, czekaj: 0.8 }; urazT = u.tyg >= 6 ? 9 : 6; urazCiezki = u.tyg >= 6; medAkt = medycy[u.klubId === m.gosc.klubId ? 1 : 0]; for (const q of [medAkt.fizjo, medAkt.lekarz]) { q.siedzi = false; q.p.poza = "stoi"; q.p.pozaT = 0; q.p.g.visible = true; } }
        if (urazT > 0) { urazT -= dt * Math.max(1, Math.min(3, sp * 0.6)); if (urazT <= 0 && lezacyUraz) { lezacyUraz.poza = "stoi"; lezacyUraz.pozaT = 0; lezacyUraz = undefined; } }
        const lezacy = urazT > 0 ? lezacyUraz : undefined;
        if (lezacy) { lezacy.poza = "lezy"; lezacy.pozaT = 1; anim(lezacy, 0, dt); emocja(lezacy, "bol", 0.2);
          // ciężki uraz: nosze — zawodnik znoszony za linię boczną
          nosze.visible = urazCiezki && urazT < 4.5;
          if (nosze.visible) { const cl = tmp.set(lezacy.g.position.x, 0, SZ / 2 + 2.2); const dn = lezacy.g.position.distanceTo(cl); if (urazT < 3.5 && dn > 0.1) lezacy.g.position.add(tmp2.subVectors(cl, lezacy.g.position).normalize().multiplyScalar(Math.min(dn, 1.8 * dt))); nosze.position.set(lezacy.g.position.x, 0.45, lezacy.g.position.z); lezacy.g.position.y = 0.5; }
        } else nosze.visible = false;
        for (const md of medycy) for (const [q, dx, dz] of [[md.fizjo, 0.7, 0.3], [md.lekarz, -0.7, 0.35]] as const) {
          const fz = q.p;
          if (q.siedzi) { if (fz.g.visible) { fz.poza = q === md.lekarz ? "siedziRekeSkrzyz" : "siedzi"; fz.pozaT = 1; anim(fz, 0, dt); } continue; } // P6: lekarz w długich spodniach siedzi z założonymi rękami — dłonie z klipu „siedzi” wchodziły w nogawki
          const naBoisku = md === medAkt && lezacy;
          const cel = naBoisku ? tmp.set(lezacy.g.position.x + dx, 0, lezacy.g.position.z + dz) : tmp.copy(q.baza);
          const d = fz.g.position.distanceTo(cel);
          if (d > 0.15) { const v = Math.min(d, (naBoisku ? 6.5 : 3.2) * dt); fz.g.position.add(tmp2.subVectors(cel, fz.g.position).normalize().multiplyScalar(v)); fz.g.rotation.y = Math.atan2(cel.x - fz.g.position.x, cel.z - fz.g.position.z); }
          fz.g.position.y = 0; anim(fz, d > 0.3 ? (naBoisku ? 6 : 3) : 0, dt);
          if (naBoisku && d < 0.3) { fz.g.rotation.y = dx > 0 ? -Math.PI / 2 : Math.PI / 2; pochyl(fz, 0.5); gest(fz, 0, [0, -0.55, 1]); gest(fz, 1, [0.1, -0.6, 1]); } // opatruje — pochylony, ręce do leżącego
          if (!naBoisku && d < 0.3) { q.siedzi = true; fz.g.rotation.y = Math.PI; fz.g.visible = !ust.lekka; if (md === medAkt && medAkt.fizjo.siedzi && medAkt.lekarz.siedzi) medAkt = undefined; } // z powrotem na ławce
        }
        const karneStr = m.karne ? m.pilka.strona : null; // kto strzela w serii karnych
        const ktoStrzela = m.karne ? segs[0]?.p.nosnik : undefined;
        if (m.karne && ktoStrzela && !m.koniec) { const nrK = m.karne.d.length + m.karne.g.length, kl = `${nrK}|${ktoStrzela}`; if (spk.karny !== kl) { spk.karny = kl; mowSpiker(spikerKarny(s, m, ktoStrzela, nrK), 0.5); } }
        let idxKolo = 0, murAtak: string | undefined; const idxKoloSd = { dom: 0, gosc: 0 }; void idxKolo;
        const xE = (k * bx / DL + 0.5) * 100, yE = (k * bz / SZ + 0.5) * 100; // piłka we współrzędnych silnika
        const atakuje = m.pilka.strona;
        const sgT = segs[si];
        const odbiorca = sgT && !czekaNaKrok ? sgT.p.nosnik : undefined;
        const nosnik = odbiorca ?? segs[Math.max(0, si - 1)]?.p.nosnik;
        const czasDoPilki = sgT && !czekaNaKrok ? Math.max(0.15, (1 - Math.min(1, sgT.t)) * sgT.dur) : 1;
        // łatka 1.11.1: ustawienie bez piłki (mechanika/ustawienie): formacja, blok i linia obrony z taktyki, pressing 1–3 zawodników wg
        // intensywności, asekuracja, krycie strefą/indywidualne, pułapka ofsajdowa, powrót po stracie, wybieganie, wsparcie
        { const atT = (nosnik ? strona.get(nosnik) : undefined) ?? atakuje;
          if (atT !== atakPop) { atakPop = atT; odZmianyT = 0; } else odZmianyT += dtg;
          posE.clear(); zawXZ.n = 0;
          for (const u of ukladCache) { const q = postacie.get(u.id); if (!q) continue; posE.set(u.id, { x: (k * q.g.position.x / DL + 0.5) * 100, y: (k * q.g.position.z / SZ + 0.5) * 100 });
            if (wolna.aktywna && zawXZ.n < 32 && !lezyT.has(q)) { zawXZ.xz[zawXZ.n * 2] = q.g.position.x; zawXZ.xz[zawXZ.n * 2 + 1] = q.g.position.z; zawXZ.n++; } }
          const doPrzodu = !!sgT && !czekaNaKrok && sgT.t < 0.3 && !sgT.strzal && (sgT.b.x - sgT.a.x) * k * (atT === "dom" ? 1 : -1) > 8;
          ustawiacz.klatka(ukladCache, (id) => posE.get(id), { x: xE, y: yE }, nosnik, profile(), { atakuje: atT, odZmiany: odZmianyT, podanieWPrzod: doPrzodu, czas: czasGry }, celeU); }
        // linia spalonego: głębokość (od własnej bramki, 0–100) przedostatniego zawodnika drużyny broniącej
        const linieCache: Partial<Record<"dom" | "gosc", number>> = {};
        const glebLinii = (sdO: "dom" | "gosc") => {
          if (linieCache[sdO] !== undefined) return linieCache[sdO]!;
          const gl = ukladCache.filter((u) => u.sd === sdO).map((u) => { const p = postacie.get(u.id); const xe = p ? (k * p.g.position.x / DL + 0.5) * 100 : 50; return sdO === "dom" ? xe : 100 - xe; }).sort((a, b) => a - b);
          return (linieCache[sdO] = gl[1] ?? 20);
        };
        const naBoiskuTeraz = new Set<Postac>(); let idxRozA = 0, idxRozO = 0;
        for (const u of ukladCache) {
          const p = postac(u.id, u.sd); naBoiskuTeraz.add(p);
          if (lawkowiSet.has(p)) wstanZLawki(p);
          if ((p.g.userData.czekaDo ?? 0) > czas) { p.g.rotation.y = Math.PI; p.poza = "stoi"; anim(p, 0, dt); if (p.rig) gest(p, 0, [-0.1, -1, 0.15]); continue; }
          p.g.visible = true; // wracający po zmianie powrotnej (klasa B) — znów widoczny
          if (lezacy === p) continue;
          const lt = lezyT.get(p); if (lt !== undefined) { const r = lt - dt; if (r > 0) { lezyT.set(p, r); p.poza = "lezy"; p.pozaT = 0.2;
              // 1.7: upadek z pędem (ruch3d/pedCiala) — faulowany leci dalej i hamuje, zamiast stanąć w miejscu w jednej klatce
              let pd = pedy.get(p); const vv = predkV.get(p); if (!pd || pd.rodzaj !== "upadek") { pd = nowyPed("upadek", vv?.x ?? 0, vv?.z ?? 0, p.g.rotation.y); pedy.set(p, pd); }
              const [ux, uz] = krokPedu(pd, sp > 0 ? dtg : 0); p.g.position.x += ux; p.g.position.z += uz; vv?.set(pd.kx * pd.v, 0, pd.kz * pd.v); const sr0 = stanRuchu.get(p); if (sr0) { sr0.vx = pd.kx * pd.v; sr0.vz = pd.kz * pd.v; }
              anim(p, 0, dt); continue; } lezyT.delete(p); pedy.delete(p); p.poza = "stoi"; p.pozaT = 0; }
          const prog = u.sd === "dom" ? xE : 100 - xE, lat = u.sd === "dom" ? yE : 100 - yE;
          // blok drużyny: linie 10–15 m od siebie, przesuw za piłką w bok i w głąb; wysokość linii z nastawienia
          const zesp = u.sd === "dom" ? m.dom : m.gosc;
          const wys = zesp.nastawienie === "ofensywne" ? 5 : zesp.nastawienie === "obronne" ? -4 : zesp.nastawienie === "autobus" ? -8 : 0;
          let d = u.d * 0.62 + 6 + wys + (atakuje === u.sd ? 10 : 0) + (prog - 50) * 0.42, l = u.l + (lat - 50) * 0.33;
          const cu = u.br ? undefined : celeU.get(u.id); // łatka 1.11.1: cel z ustawienia (blok z m.blok i taktyki drużyny — w obu karierach)
          if (cu) { d = u.sd === "dom" ? cu.x : 100 - cu.x; l = u.sd === "dom" ? cu.y : 100 - cu.y; }
          else { const bl = blokTeraz(m, u.sd); if (bl && atakuje !== u.sd && !u.br) { d = glebokoscZBloku(u.d, bl, 0) + (prog - 50) * 0.18; l = szerokoscZBloku(u.l, bl, lat, 0); } }
          if (u.br) { // bramkarz: krok za piłką wzdłuż linii (kąt), wyjście przy piłce w polu karnym
            d = 2 + (prog > 84 ? 0 : 0) + Math.max(0, (100 - prog) < 18 && Math.abs(lat - 50) < 22 ? (18 - (100 - prog)) * 0 : 0);
            const blisko = 100 - (u.sd === "dom" ? 100 - xE : xE); void blisko;
            const dBr = u.sd === "dom" ? xE : 100 - xE; // odległość piłki od własnej bramki (0–100)
            // charakter bramkarza (realizm3d/stylGry.charakterBramkarza): wychodzący gra wysoko jak „libero” przy piłce na połowie rywala
            // i śmielej wychodzi w polu karnym; liniowy trzyma się linii
            const chB = charBr(u.id), wyjM = dBr > 45 ? (chB.wyjscie - 2) * Math.min(1, (dBr - 45) / 25) : 0;
            // łatka 1.11.1: na dwusiecznej kąta piłka–słupki, odległość od linii z odległości piłki i charakteru (mechanika/bramkarz)
            const ub = ustawienieBramkarza(dBr * 1.05, (lat - 50) * 0.68, { wyjscie: Math.max(0, (chB.wyjscie - 5) / 6), przedpole: chB.przedpole }); void wyjM;
            d = 0.3 + ub.od / 1.05; l = 50 + ub.bok / 0.68;
          }
          // linia spalonego: napastnicy drużyny atakującej nie wybiegają za przedostatniego obrońcę przed podaniem
          if (atakuje === u.sd && !u.br) d = Math.min(d, Math.max(100 - glebLinii(u.sd === "dom" ? "gosc" : "dom") - 0.8, prog));
          d = Math.max(1, Math.min(96, d)); l = Math.max(3, Math.min(97, l));
          let tx = PX(u.sd === "dom" ? d : 100 - d), tz = PZ(u.sd === "dom" ? l : 100 - l);
          let vMaxDod = 0;
          if (sgT && (sgT.zamach ?? 0) > 0 && u.id === sgT.kopiacy && u.id !== odbiorca) { // dobieg do piłki: staje za nią, noga wiodąca obok piłki
            const kx = sgT.b.x - pilka.position.x, kz = sgT.b.z - pilka.position.z, L = Math.hypot(kx, kz) || 1, lew = stylPostaci(p)?.lewonozny ? -1 : 1;
            tx = pilka.position.x - (kx / L) * 0.42 + (kz / L) * 0.12 * lew; tz = pilka.position.z - (kz / L) * 0.42 - (kx / L) * 0.12 * lew; vMaxDod = 5;
          } else if (u.id === odbiorca && sgT) { tx = sgT.b.x - Math.sign(sgT.b.x - sgT.a.x) * 0.35; tz = sgT.b.z; const dd = Math.hypot(tx - p.g.position.x, tz - p.g.position.z); vMaxDod = Math.min(11, dd / czasDoPilki); } // wybiega do punktu odbioru
          else if (u.id === nosnik) { const kier = segs[si] && !czekaNaKrok ? tmp.subVectors(segs[si].b, segs[si].a).setY(0).normalize() : tmp.set(Math.sign(-bx || 1) * -1, 0, 0);
            // styl prowadzenia: drybler — piłka przy nodze i zwody (kołysanie w bok w rytmie dotknięć), siłowy/szybkościowiec — dłuższe prowadzenie
            const sgN = stylGryMap.get(u.id), dk = 0.55 * (sgN?.dotyk ?? 1), zw = sp > 0 && !czekaNaKrok ? (sgN?.zwod ?? 0) * 0.32 * Math.sin(czas * 6.5 * (sgN?.rytm ?? 1) + p.faza) : 0;
            tx = bx - kier.x * dk + kier.z * zw; tz = bz - kier.z * dk - kier.x * zw; } // za piłką, w kierunku zagrania

          if (u.br && !staly) { // rytuał bramkarza: przy piłce daleko podchodzi do słupka i dotyka go
            const stB = stylPostaci(p), dBr = u.sd === "dom" ? xE : 100 - xE;
            if (stB && stB.rytual % 2 === 0 && dBr > 62 && Math.sin(czas * 0.13 + stB.faza) > 0.75) { const sl = Math.sin(czas * 0.05 + stB.faza) > 0 ? 44.9 : 55.1; tx = PX(u.sd === "dom" ? 1 : 99); tz = PZ(u.sd === "dom" ? sl : 100 - sl); p.g.userData.slupek = true; } else p.g.userData.slupek = false;
          }
          if (staly && staly.t > 0) { // ustawienie do stałego fragmentu
            const g0 = staly.poz, sdB = Math.sign(g0.x || 1);
            if (staly.typ === "karny") {
              if (u.id === staly.wyk) { tx = g0.x - sdB * 1.7; tz = g0.z + 0.4; }
              else if (u.br && Math.sign(p.g.position.x) === sdB) { tx = sdB * (DL / 2 - 0.25); tz = 0; }
              else { const xLim = DL / 2 - 17.5 - (Math.abs(tz) < 10 ? 3.2 : 0); if (Math.sign(tx) === sdB && Math.abs(tx) > xLim) tx = sdB * (xLim - (Math.abs(tz) < 20 ? 0.5 : 0)); }
            } else if (staly.typ === "rozny") {
              if (u.id === staly.wyk) { tx = g0.x - sdB * 0.6; tz = g0.z - Math.sign(g0.z) * 0.6; }
              else if (u.br && Math.sign(p.g.position.x) === sdB) { tx = sdB * (DL / 2 - 0.6); tz = Math.sign(g0.z) * -1.5; }
              else if (u.sd === staly.atak) { const j = idxRozA++; if (j < 5) { tx = sdB * (DL / 2 - 6 - (j % 3) * 2.8); tz = -7 + j * 3.4; } }
              else { // obrona rożnego: jeden przy bliższym słupku, jeden na linii pola bramkowego (strefa), reszta kryje „człowiek do człowieka”
                // od strony bramki napastników z pola karnego (pozycje jak wyżej) — ten sam porządek co atakujący
                const j = idxRozO++, sZ = Math.sign(g0.z) || 1;
                if (j === 0) { tx = sdB * (DL / 2 - 0.4); tz = sZ * 3.2; }
                else if (j === 1) { tx = sdB * (DL / 2 - 5.2); tz = sZ * 2; }
                else if (j < 7) { const a = j - 2; tx = sdB * (DL / 2 - 6 - (a % 3) * 2.8 + 0.85); tz = -7 + a * 3.4 + 0.25; } }
            }
          }
          // IFAB 13.2 (od 2019): przy murze z 3+ zawodników atakujący stoją co najmniej 1 m od muru — jeden „zasłania” bramkarzowi
          if (murSrodek && murKier && murIds.length >= 3 && !u.br && !murIds.includes(u.id) && u.id !== nosnik && u.id !== odbiorca && strona.get(murIds[0]) !== u.sd && (murAtak === undefined || murAtak === u.id)) {
            murAtak = u.id; const bokM = (murIds.length - 1) / 2 * 0.55 + 1.05; tx = murSrodek.x - murKier.z * bokM; tz = murSrodek.z + murKier.x * bokM; }
          if (murSrodek && murKier && murIds.includes(u.id)) { const kk = murIds.indexOf(u.id) - (murIds.length - 1) / 2; tx = murSrodek.x - murKier.z * kk * 0.55; tz = murSrodek.z + murKier.x * kk * 0.55; }
          if (gkNurek && gkNurek.p === p) { tx = gkNurek.cel.x; tz = gkNurek.cel.z; vMaxDod = 7; }
          if (faulCel && faulCel.id === u.id) { if (faulCel.do > czas) { tx = faulCel.x; tz = faulCel.z; vMaxDod = 8; } else faulCel = null; }
          if (debugCel && debugCel.id === u.id && debugCel.do > czas) { tx = debugCel.x; tz = debugCel.z; }
          if (m.karne && !m.koniec) {
            // seria karnych: strzelec na 11. metrze, bramkarz rywala na linii, bramkarz strzelających przy polu karnym, reszta w kole środkowym
            if (u.id === ktoStrzela) { tx = WX(87.6); tz = -0.4; emocja(p, "skupienie"); }
            else if (u.br && u.sd !== karneStr) { tx = WX(99.4); tz = 0; }
            // IFAB 10.2: bramkarz drużyny wykonującej — na boisku, poza polem karnym, na linii bramkowej przy linii pola karnego
            else if (u.br) { tx = WX(99.75); tz = 20.75; }
            // pozostali uprawnieni — w kole środkowym; drużyny w dwóch szeregach, ramię w ramię, przodem do bramki
            else { const j = idxKoloSd[u.sd]++; tx = u.sd === "dom" ? -1.3 : 1.3; tz = (j - 4.5) * 0.58; }
          }
          if (m.koniec && celebracja <= 0) {
            // po meczu: podziękowania dla kibiców — gospodarze pod trybuną główną, goście pod sektorem gości
            const j = ukladCache.filter((x) => x.sd === u.sd).indexOf(u);
            if (u.sd === "dom") { tx = -14 + j * 2.6; tz = SZ / 2 - 1.6; } else { tx = DL / 2 - 4 - (j % 4) * 1.4; tz = -SZ / 2 + 1.6 + Math.floor(j / 4) * 1.2; }
          }
          const z = s.zawodnicy[u.id];
          const kond = (z?.kondycja ?? 80) / 100;
          // realne prędkości: sprint 7–9,5 m/s wg szybkości, wolniej przy zmęczeniu (poniżej 60% wyraźnie)
          const vmax = Math.max(vMaxDod, (cu && vMaxDod === 0 ? Math.min(1.25, cu.tempo) : 1) * (5.8 + ((z?.atrybuty?.szy ?? z?.umiej ?? 50) / 100) * 3.6) * (0.72 + 0.28 * kond) * (kond < 0.6 ? 0.88 : 1) * (m.min > 80 && kond < 0.6 && u.id !== odbiorca ? 0.85 : 1)); // w końcówce zmęczeni częściej chodzą
          { const cz = celZewnetrzny(u.id); if (cz) { tx = cz.x; tz = cz.z; if (cz.vmax) vMaxDod = cz.vmax; } } // tryb zawodnika: cel od gracza (ruch3d/sledzenie)
          tmp.set(tx - p.g.position.x, 0, tz - p.g.position.z);
          const dist = tmp.length();
          // silnik ruchu 1.7 (ruch3d/sterowanie): strefa martwa z histerezą, dobieg z profilem hamowania, przyspieszenie malejące
          // z prędkością, zakręt po łuku (ograniczone przyspieszenie dośrodkowe), obrót ciała sprężyną z limitem prędkości kątowej
          const wolno = m.koniec || m.karne;
          let vel = predkV.get(p); if (!vel) { vel = new THREE.Vector3(); predkV.set(p, vel); }
          let sr = stanRuchu.get(p); if (!sr) { sr = nowyStanRuchu(p.g.rotation.y); stanRuchu.set(p, sr); }
          if (Math.abs(Math.atan2(Math.sin(sr.kat - p.g.rotation.y), Math.cos(sr.kat - p.g.rotation.y))) > 1e-3) { sr.kat = p.g.rotation.y; sr.om = 0; } // kąt ustawiony przez scenę (mur, koniec meczu)
          sr.vx = vel.x; sr.vz = vel.z;
          const dtRuch = wolno ? dt : sp > 0 ? Math.max(dtg, murIds.includes(u.id) ? dt : 0) : 0;
          const kPilka = Math.atan2(bx - p.g.position.x, bz - p.g.position.z);
          const precyzyjny = u.id === nosnik || u.id === odbiorca || u.id === sgT?.kopiacy || vMaxDod > 0 || murIds.includes(u.id) || !!staly || m.karne || m.koniec;
          const opcR = { vmax, patrz: kPilka, tylem: true, bezwl: (p.g.userData.sylwetka as { bezwl?: number } | undefined)?.bezwl ?? 1, wolno: wolno ? 0.45 : 1, start: precyzyjny ? 0.08 : 0.55, stop: precyzyjny ? 0.05 : 0.12,
            akcja: p.pozaT > 0 && AKCJE_NOGI.has(p.poza) ? (p.poza === "przyjecieKlatka" || p.poza === "przyjecieUdo" ? 2.6 : 1.6) : undefined };
          // 1.7: wślizg — pęd całego ciała (ruch3d/pedCiala): wybicie, ślizg z tarciem, wstawanie w miejscu; sterowanie do celu wstrzymane
          let ped = p.poza === "wslizg" && p.pozaT > 0 ? pedy.get(p) : undefined;
          if (p.poza === "wslizg" && p.pozaT > 0 && !ped) { ped = nowyPed("wslizg", sr.vx, sr.vz, sr.kat); pedy.set(p, ped); }
          else if (!(p.poza === "wslizg" && p.pozaT > 0) && pedy.get(p)?.rodzaj === "wslizg") pedy.delete(p);
          if (ped) { const j = p.rig?.jednorazowa, [ux, uz] = krokPedu(ped, dtRuch, j ? p.rig!.akcje[j]?.getClip().duration : 1.3); p.g.position.x += ux; p.g.position.z += uz; sr.vx = ped.kx * ped.v; sr.vz = ped.kz * ped.v; }
          else if (sp <= 0 && !powtAkcji && !wolno) { const k0 = Math.max(0, 1 - 8 * dt); sr.vx *= k0; sr.vz *= k0; } // pauza — zawodnicy stają
          else if (dtRuch > 0) { const d0 = krokRuchu(sr, tmp.x, tmp.z, dtRuch, opcR); p.g.position.x += d0.x; p.g.position.z += d0.z; }
          vel.set(sr.vx, 0, sr.vz);
          if (murIds.includes(u.id) && sp >= 4) { p.g.position.set(tx, 0, tz); vel.set(0, 0, 0); sr.vx = sr.vz = 0; } // przy szybkim tempie mur staje od razu
          const v = vel.length(); predk.set(p, v);
          const vr = sp > 0 || wolno ? v : 0;
          // kierunek ciała: w biegu — zgodnie z ruchem; wolno „pod prąd” — przodem do piłki (bieg tyłem, krok dostawny), z histerezą
          const rot0 = p.g.rotation.y, dtObr = dt * Math.max(1, Math.min(4, sp));
          { const kRuch = Math.atan2(vel.x, vel.z); let dz = kRuch - rot0; dz = Math.atan2(Math.sin(dz), Math.cos(dz)); // zwrot o ~180° w biegu: obrót bioder (klip) zamiast obrotu w miejscu
            if (Math.abs(dz) > 2.3 && vr > 0.8 && vr < 4 && sr.patrzy < 0.3 && p.rig && (p.poza === "bieg" || p.poza === "stoi") && ((p.g.userData.zwrotDo as number) ?? 0) < czas) { p.poza = "zwrot"; p.pozaT = 0.55; p.g.userData.zwrotDo = czas + 2.5; } }
          const om = ped ? 0 : obrotCiala(sr, dtObr, opcR); p.g.rotation.y = sr.kat; // w ślizgu ciało nie skręca
          rejestrujStan(u.id, p.g.position.x, p.g.position.z, sr); if (p.rig) p.rig.priorytet = sledzony() === u.id;
          // pochylenie w łuku do środka skrętu: tg α ≈ v·ω / g (część daje klip sprintu łukiem)
          { const lean = Math.max(-0.2, Math.min(0.2, -om * vr * 0.05 * (1 - sr.patrzy))); p.g.rotation.z += (lean - p.g.rotation.z) * Math.min(1, dt * 6); }
          const tylem = sr.patrzy > 0.5 && vr > 0.6 && kierunekLokalny(sr).przod < -0.35;
          if (p.rig) p.rig.wstecz = tylem;
          if (p.rig) { // generator ruchu: cięższy krok przy niskiej kondycji i w końcówce; bramkarz w postawie gotowości, gdy piłka blisko
            p.rig.zmeczenie = m.koniec ? 0 : Math.max(0, Math.min(1, (0.6 - kond) / 0.3 + (m.min > 75 ? (m.min - 75) / 45 : 0) * (kond < 0.75 ? 1 : 0.3)));
            if (u.br) p.g.userData.bramkarzCzujny = !m.koniec && Math.hypot(bx - p.g.position.x, bz - p.g.position.z) < 26;
            // widoczne zmęczenie w przerwie gry: ręce na biodrach (przy jeszcze niższej kondycji — ręce na kolanach, niżej)
            p.rig.rece = !m.koniec && !m.karne && !u.br && kond < 0.62 && kond >= 0.48 && vr < 0.5 && (sp <= 0 || czekaNaKrok || Math.abs(bx - p.g.position.x) > 20) ? "biodra" : undefined;
          }
          if (p.rig) p.rig.patrz = p.g.userData.skan ? undefined : pilka.position; // silnik ruchu 1.7: głowa śledzi piłkę (pilkarzModel.patrzGlowa); skanowanie boiska ma pierwszeństwo
          anim(p, vr, dt);
          // rozgrywający „skanuje” boisko przed przyjęciem: głowa w obie strony, gdy piłka jest w drodze do niego
          if (u.id === odbiorca && p.rig && sgT && sgT.t < 0.7 && (stylGryMap.get(u.id)?.skan ?? 0) > 0.35) { skretGlowy(p, Math.sin(czas * 7 + p.faza) * 0.9 * (stylGryMap.get(u.id)?.skan ?? 0)); p.g.userData.skan = true; }
          else if (p.g.userData.skan) { skretGlowy(p, 0); p.g.userData.skan = false; } // korekta postawy trwała — zerowanie po skanowaniu
          // seria karnych: szeregi w kole środkowym trzymają się pod ramię
          if (m.karne && !m.koniec && !u.br && u.id !== ktoStrzela && dist < 0.6 && p.rig) { gest(p, 0, [-0.85, -0.55, 0.05], 0.8); gest(p, 1, [0.85, -0.55, 0.05], 0.8); }
          // bramkarz dyryguje obroną przy rożnym (komunikacja z charakteru bramkarza)
          if (u.br && staly && staly.typ === "rozny" && staly.t > 0.6 && p.rig && Math.sign(p.g.position.x) === Math.sign(staly.poz.x || 1) && charBr(u.id).komunikacja > 0.4) gest(p, Math.sin(czas * 1.7 + p.faza) > 0 ? 0 : 1, [Math.sin(czas * 1.7 + p.faza) > 0 ? -0.7 : 0.7, 0.55, 0.5]);
          { // łatka 1.11.1: wyskok bramkarza przy piąstkowaniu; bark w bark — przegrany odepchnięty w bok i pochylony (bez upadku)
            const wy = p.g.userData.wyskok as number | undefined; if (wy && wy > czas) p.g.position.y = Math.sin(((wy - czas) / 0.45) * Math.PI) * 0.45;
            const bk = p.g.userData.bark as { do: number; kx: number; kz: number } | undefined;
            if (bk && bk.do > czas) { const w = Math.min(1, (bk.do - czas) / 0.4); p.g.position.x += bk.kx * dtg * 2.2 * w; p.g.position.z += bk.kz * dtg * 2.2 * w;
              p.g.rotation.z = -(bk.kx * Math.cos(p.g.rotation.y) - bk.kz * Math.sin(p.g.rotation.y)) * 0.22 * w; } else if (bk) p.g.userData.bark = undefined; }
          if (murIds.includes(u.id) && si === murSi && segs[si] && !czekaNaKrok) { const tt = segs[si].t; if (tt > 0 && tt < 0.5) p.g.position.y = Math.sin((tt / 0.5) * Math.PI) * 0.38; } // mur podskakuje przy strzale
          // bramkarz: chwyt (ręce wychodzą do piłki na jej wysokości; nisko — „koszyk” z pochyleniem) i wyjście do rywala sam na sam
          // (niska postawa, ręce rozłożone nisko — skraca kąt), z charakteru bramkarza
          if (u.br && p.rig && ((p.g.userData.chwytDo as number) ?? 0) > czas) {
            const wys = (p.g.userData.chwytWys as number) ?? 0.6, yr = wys > 1.2 ? 0.75 : wys > 0.5 ? 0.1 : -0.55, po = Math.max(0, ((p.g.userData.chwytDo as number) - czas) - 0.9) > 0 ? 1 : 0.85;
            gestZgiety(p, 0, [-0.2, yr, 0.8], [0.35, yr + 0.25, 0.65], po); gestZgiety(p, 1, [0.2, yr, 0.8], [-0.35, yr + 0.25, 0.65], po);
            pochyl(p, wys < 0.5 ? 0.6 : wys < 1.2 ? 0.25 : -0.05); emocja(p, "skupienie", 0.3);
          } else if (u.br && p.rig && !gkNurek && sp > 0 && !staly && !m.karne && nosnik && strona.get(nosnik) !== u.sd) {
            const dN = Math.hypot(bx - p.g.position.x, bz - p.g.position.z);
            if (dN < 9 && Math.abs(p.g.position.x) > DL / 2 - 20) { const w = Math.min(1, (9 - dN) / 5) * (0.6 + charBr(u.id).przedpole * 0.4);
              pochyl(p, 0.3 * w); gest(p, 0, [-0.75, -0.45, 0.4], w); gest(p, 1, [0.75, -0.45, 0.4], w); emocja(p, "skupienie", 0.3); }
          }
          if (u.br && p.g.userData.slupek && dist < 0.6) { const bok = tz * -Math.sin(p.g.rotation.y); gest(p, bok > 0 ? 1 : 0, [bok > 0 ? 0.9 : -0.9, 0.1, 0.3]); } // dłoń na słupku
          if (!m.koniec && kond < 0.45 && (!p.emocjaT || p.emocjaT === "neutralna")) emocja(p, "zmeczenie", 1.5);
          if (murIds.includes(u.id) && murSrodek && dist < 0.6) { p.g.rotation.y = Math.atan2(bx - p.g.position.x, bz - p.g.position.z); gest(p, 0, [0.35, -1, 0.45]); gest(p, 1, [-0.35, -1, 0.45]); } // mur: ręce zasłaniają
          if (m.koniec && celebracja <= 0 && dist < 0.5) {
            p.g.rotation.y = u.sd === "dom" ? 0 : Math.PI;
            const sdK = m.gd + (m.puchar?.bilans?.d ?? 0), sgK = m.gg + (m.puchar?.bilans?.g ?? 0); // dwumecz: awans z bilansu
            const wygrani = m.karne?.zwyciezca ? m.karne.zwyciezca === u.sd : m.puchar?.remis ? (u.sd === "dom" ? m.gd > m.gg : m.gg > m.gd) : (u.sd === "dom" ? sdK > sgK : sgK > sdK);
            emocja(p, wygrani ? "radosc" : "porazka", 1);
            if (!wygrani && p.rig && (stylPostaci(p)?.reakcja ?? 0) === 3) { p.poza = "lezy"; p.pozaT = 0.2; } // przegrany leży na murawie
            else if (wygrani && Math.sin(czas * 0.7 + p.faza) > 0.6) { p.poza = "radosc"; p.pozaT = 0.2; }
            else if (p.rig) { p.poza = "klaszcze"; p.pozaT = 0.2; }
            else { p.ramiona[0].rotation.x = -1.35; p.ramiona[1].rotation.x = -1.35; const kl = Math.sin(czas * 13 + p.faza) * 0.28; p.ramiona[0].rotation.z = -0.32 + kl; p.ramiona[1].rotation.z = 0.32 - kl; }
          } else if (!m.koniec && vr < 0.4 && p.poza === "stoi" && (z?.kondycja ?? 100) < 48 && (sp <= 0 || czekaNaKrok || Math.abs(bx - p.g.position.x) > 25)) {
            // zmęczenie: w przerwie gry ręce na kolanach
            if (p.rig) { pochyl(p, 0.6); gest(p, 0, [-0.12, -0.75, 0.65]); gest(p, 1, [0.12, -0.75, 0.65]); }
            else { p.tulow.rotation.x = 0.55; p.ramiona[0].rotation.x = -0.7; p.ramiona[1].rotation.x = -0.7; }
          } else if (u.br && trzymaj > 0 && murIds.length && p.rig) gest(p, Math.sign(bz - p.g.position.z) * k > 0 ? 1 : 0, [Math.sign(bz - p.g.position.z) * 0.6, 0.35, 0.7]); // bramkarz ustawia mur
        }
        if (gkNurek) { gkNurek.t -= dtg || dt * 0.3; if (gkNurek.t <= 0) gkNurek = null; }
        // separacja: zawodnicy nie przenikają się (min. ~0,9 m — więcej dla masywnych), poza zawodnikiem przy piłce
        { const lista = ukladCache.map((u) => postacie.get(u.id)!).filter((p) => p && p !== lezacy);
          for (let i = 0; i < lista.length; i++) for (let j = i + 1; j < lista.length; j++) {
            const a = lista[i].g.position, b = lista[j].g.position, dx = b.x - a.x, dz = b.z - a.z, d2 = dx * dx + dz * dz;
            const dm = ((lista[i].g.userData.sylwetka?.promien ?? 0.3) + (lista[j].g.userData.sylwetka?.promien ?? 0.3)) * 1.5; // obrys z budowy ciała (sylwetka3d): masywni dalej
            if (d2 > dm * dm || d2 < 1e-6) continue; const d = Math.sqrt(d2), push = (dm - d) * Math.min(1, dt * 8) / d;
            // przepychanka: silniejszy (styl siłowy, masa z umiejętności) ustępuje mniej
            const ma = (lista[i].g.userData.masa as number) ?? 1, mb = (lista[j].g.userData.masa as number) ?? 1, wa = mb / (ma + mb), wb = ma / (ma + mb);
            a.x -= dx * push * wa; a.z -= dz * push * wa; b.x += dx * push * wb; b.z += dz * push * wb;
          } }
        // zawodnicy, którzy zeszli z boiska (zmiana, czerwona), schodzą do ławki; nowi rezerwowi z ławki wstają
        // 1.19 C: krwawiąca rana — zapasowa koszulka (numer bez nazwiska / z taśmy) i opatrunek; decyzja w silniku (generatorUbioru/krew)
        while (ostKoszulek < (m.koszulkiZapasowe?.length ?? 0)) { const zk = m.koszulkiZapasowe![ostKoszulek++]; const pk = postacie.get(zk.id); if (pk?.rig) { const kz = stroje[strona.get(zk.id) ?? "dom"]; koszulkaZapasowa3d(pk.rig, { ...zk, kolorTasmy: zk.kolorTasmy ? kolorTasmyNumeru(s.zawodnicy[zk.id]?.poz === "BR" ? kz.br.baza : kz.pole.baza) : null }); opatrunek3d(pk.rig, zk.opatrunek); } }
        while (ostZmian < m.zmianyLog.length) {
          const x = m.zmianyLog[ostZmian++]; const pw = postacie.get(x.wchodzi); if (pw) wstanZLawki(pw);
          { const nrZ = ostZmian; timery.push(setTimeout(() => mowSpiker(spikerZmiana(s, m, x.klubId, x.schodzi, x.wchodzi, nrZ)), 1500 + (nrZ % 3) * 6000)); }
          nadajZdarzenie3D({ typ: "zmiana", wchodzi: x.wchodzi, schodzi: x.schodzi, strona: x.klubId === m.dom.klubId ? "dom" : "gosc", kontuzja: x.powod === "kontuzja" }); // łatka 1.8: komentarz + oklaski dla schodzącego (most3d)
          const ps = postacie.get(x.schodzi); if (ps) ps.g.userData.doLinii = true;
          if (pw) { pw.g.position.set(1.2, 0, SZ / 2 + 1.1); pw.g.userData.czekaDo = czas + 3.4; } // wchodzący czeka przy linii obok sędziego technicznego
          kolejkaTab.push(() => rysujTab(String(s.zawodnicy[x.schodzi]?.numer ?? ""), String(s.zawodnicy[x.wchodzi]?.numer ?? "")));
          if (!techniczny.g.visible && otoP.tablicaZmian === "reczna") pokazTabR(x.klubId === m.dom.klubId ? "dom" : "gosc", String(s.zawodnicy[x.schodzi]?.numer ?? ""), String(s.zawodnicy[x.wchodzi]?.numer ?? ""));
          przebitka = stan.current.kamera === "auto" ? { typ: "trener", t: 2.5, sd: x.klubId === m.dom.klubId ? "dom" : "gosc", potem: { typ: "twarz", t: 1.5, p: pw, potem: { typ: "lawka", t: 1.6, sd: x.klubId === m.dom.klubId ? "dom" : "gosc" } } } : przebitka;
        }
        for (const [id, p] of postacie) {
          if (naBoiskuTeraz.has(p) || lawkowiSet.has(p) || rozgrzewka.has(p) || p === lezacy || !p.g.visible) continue;
          const czerw = m.dom.czerwoni.includes(id) || m.gosc.czerwoni.includes(id);
          // schodzący opuszcza boisko najbliższą linią (IFAB), potem za linią do ławki; czerwona — do tunelu
          if (p.g.userData.doLinii && Math.abs(p.g.position.z) < SZ / 2 + 1 && Math.abs(p.g.position.x) < DL / 2 + 1) {
            const zl = Math.sign(p.g.position.z || 1) * (SZ / 2 + 1.5), xl = Math.sign(p.g.position.x || 1) * (DL / 2 + 1.5);
            const doBoku = Math.abs(zl - p.g.position.z) <= Math.abs(xl - p.g.position.x);
            const cl = doBoku ? tmp.set(p.g.position.x, 0, zl) : tmp.set(xl, 0, p.g.position.z);
            const dl0 = p.g.position.distanceTo(cl); p.g.position.add(tmp2.subVectors(cl, p.g.position).normalize().multiplyScalar(Math.min(dl0, 2.4 * dt)));
            obrocDo(p.g, Math.atan2(cl.x - p.g.position.x, cl.z - p.g.position.z), dt, 6); anim(p, 2.4, dt); continue;
          }
          const cel = czerw ? tmp.set(0, 0, SZ / 2 + 6) : tmp.set(strona.get(id) === "dom" ? -9 : 9, 0, SZ / 2 + 3); // czerwona: do tunelu
          const d = p.g.position.distanceTo(cel); p.g.position.add(tmp2.subVectors(cel, p.g.position).normalize().multiplyScalar(Math.min(d, 2.2 * dt)));
          obrocDo(p.g, Math.atan2(cel.x - p.g.position.x, cel.z - p.g.position.z), dt, 6); anim(p, 2.2, dt);
          if (p.g.position.z > SZ / 2 + 2.5) p.g.visible = false;
        }
        // incydenty na trybunach: race (dym), interwencja stewardów / policji, wtargnięcie kibica
        if (m.zadyma && !m.zadyma.koniec) { const z = m.zadyma, zS = z.sektor === "gosci" ? -SZ / 2 - 8 : SZ / 2 + 8, xS = z.sektor === "gosci" ? DL / 2 - 10 : 0;
          if (["przepychanki", "starcie", "stewardzi", "policja", "opor", "wycofanie"].includes(z.faza)) { interwencja = new THREE.Vector3(xS, 0, Math.sign(zS) * (SZ / 2 + 5)); interwencjaT = Math.max(interwencjaT, 1.5); if (z.sektor === "gosci") emG = Math.max(emG, 0.9); else emD = Math.max(emD, 0.9); }
          if (z.armatka && (z.faza === "opor" || z.faza === "policja") && armatkaT <= 0) armatkaT = 6;
          if (z.faza === "opor" && race && dym && raceT <= 0) raceT = 5; }
        if ((m.incydenty ?? []).length > ostInc) {
          const inc = m.incydenty![m.incydenty!.length - 1]; ostInc = m.incydenty!.length;
          const zSek = inc.sektor === "gosci" ? -SZ / 2 - 8 : SZ / 2 + 8, xSek = inc.sektor === "gosci" ? DL / 2 - 10 : 0;
          if (inc.typ === "race" && spk.piro < 2) { const nr = spk.piro++; timery.push(setTimeout(() => mowSpiker(spikerPirotechnika(s, m, nr)), 2500)); } // komunikat porządkowy spikera
          if (inc.typ === "race" && race && dym && inc.sektor !== "gosci") { raceT = 9; const pa = race.geometry.getAttribute("position") as THREE.BufferAttribute; (pa.array as Float32Array).set(pozycjeRac(pa.count, obrysMlyna(), DL, SZ)); pa.needsUpdate = true; } // gospodarze: w młynie, nie przed kamerą
          else if (inc.typ === "race" && race && dym) { raceT = 9; (race.geometry.getAttribute("position") as THREE.BufferAttribute).array.forEach((_, i, a) => { if (i % 3 === 0) (a as Float32Array)[i] = xSek - 12 + Math.random() * 24; if (i % 3 === 1) (a as Float32Array)[i] = 3 + Math.random() * 1.5; if (i % 3 === 2) (a as Float32Array)[i] = zSek + Math.sign(zSek) * Math.random() * 8; }); race.geometry.getAttribute("position").needsUpdate = true; dym.position.set(xSek, 12, zSek + Math.sign(zSek) * 5); }
          if (inc.typ === "wtargniecie") { intruzT = inc.opanowany ? 5 : 8; intruz.g.visible = true; intruz.g.position.set(xSek, 0, Math.sign(zSek) * (SZ / 2 + 2)); }
          interwencja = new THREE.Vector3(xSek, 0, Math.sign(zSek) * (SZ / 2 + 5)); interwencjaT = inc.opanowany ? 6 : 10;
          if (armatka && !inc.opanowany && inc.typ === "bojka") armatkaT = 7;
        }
        if (intruzT > 0) {
          intruzT -= dt; const cel = tmp.set(Math.sin(czas * 0.8) * 8, 0, Math.cos(czas * 0.6) * 6);
          const z0 = intruz.g.position.clone(); intruz.g.position.lerp(cel, Math.min(1, dt * 0.9)); intruz.g.rotation.y = Math.atan2(cel.x - z0.x, cel.z - z0.z); anim(intruz, 6, dt);
          stewardzi.slice(0, 3).forEach((st0, i) => { const t2 = tmp.copy(intruz.g.position).add(new THREE.Vector3(i - 1, 0, 0.9)); st0.p.g.position.lerp(t2, Math.min(1, dt * 1.1 * (0.8 + (((st0.p.g.userData.lm as OsobaMeczu | undefined)?.charakter.surowosc ?? 10) / 20) * 0.5))); st0.p.g.rotation.y = Math.atan2(intruz.g.position.x - st0.p.g.position.x, intruz.g.position.z - st0.p.g.position.z); anim(st0.p, 6, dt); });
          if (intruzT <= 0) intruz.g.visible = false;
        } else stewardzi.forEach((st0, iS) => {
          // patrol: co trzeci steward przechadza się wzdłuż swojego odcinka (kilka metrów w obie strony)
          const patrol = iS % 3 === 2, ry0 = (st0.p.g.userData.ry0 as number) ?? 0, off = patrol ? Math.sin(czas * 0.06 + iS) * 4 : 0;
          const cel0 = tmp.copy(st0.baza).add(tmp2.set(Math.cos(ry0) * off, 0, -Math.sin(ry0) * off));
          const d = st0.p.g.position.distanceTo(cel0); if (d > 0.2) { const kr = Math.min(d, (patrol && d < 1.5 ? 1.2 : 3) * dt); st0.p.g.position.add(tmp2.subVectors(cel0, st0.p.g.position).normalize().multiplyScalar(kr)); obrocDo(st0.p.g, Math.atan2(cel0.x - st0.p.g.position.x, cel0.z - st0.p.g.position.z), dt, 4); anim(st0.p, kr / Math.max(1e-3, dt), dt); }
          else if (st0.p.g.userData.telefon && Math.sin(czas * 0.2 + (stylPostaci(st0.p)?.faza ?? 0)) > 0) { anim(st0.p, 0, dt); gestZgiety(st0.p, 0, [-0.1, -1, 0.25], [0.15, 0.55, 1]); } // część ochrony z telefonem w dłoni
          else { // rozmowa w parach: zwróceni do siebie, mówi raz jeden, raz drugi
            const j = stewardzi.indexOf(st0), par = stewardzi[j ^ 1], rozm = Math.sin(czas * 0.11 + (j >> 1) * 1.7);
            if (par && rozm > 0.2) { obrocDo(st0.p.g, Math.atan2(par.p.g.position.x - st0.p.g.position.x, par.p.g.position.z - st0.p.g.position.z), dt, 3); if (((Math.floor(czas * 0.4 + j * 0.3) + j) & 1) === 0) { st0.p.poza = "mowi"; st0.p.pozaT = 0.2; } anim(st0.p, 0, dt); }
            else obrocDo(st0.p.g, st0.p.g.userData.ry0 ?? 0, dt, 2);
          } });
        if (interwencjaT > 0) {
          interwencjaT -= dt;
          const grupa = (interwencja!.z < 0 ? policja : stewardzi.slice(3, 9));
          // kordon: jedna linia co 1,1 m przodem do sektora (policja z tarczami), stewardzi w dwóch rzędach przy płocie
          grupa.forEach((x, i) => { const t2 = tmp.copy(interwencja!).add(new THREE.Vector3((i - (grupa.length - 1) / 2) * 1.1, 0, grupa === policja ? 0 : Math.floor(i / 6) * 1.1));
            const d = x.p.g.position.distanceTo(t2); if (d > 0.15) { x.p.g.position.add(tmp2.subVectors(t2, x.p.g.position).normalize().multiplyScalar(Math.min(d, 4.5 * dt))); obrocDo(x.p.g, Math.atan2(t2.x - x.p.g.position.x, t2.z - x.p.g.position.z), dt, 6); anim(x.p, 4.5, dt); }
            else { obrocDo(x.p.g, interwencja!.z < 0 ? Math.PI : 0, dt, 4); anim(x.p, 0, dt); } });
        } else policja.forEach((x) => { const d = x.p.g.position.distanceTo(x.baza); if (d > 0.2) { x.p.g.position.lerp(x.baza, Math.min(1, dt * 0.8)); anim(x.p, 3, dt); } });
        for (const x of oprawy3D) { const w = !m.koniec && m.min >= x.p.min && m.min <= x.p.min + 3; if (x.rk) { x.rk.obiekt.visible = w; if (w) x.rk.aktualizuj(dt, 1); } x.mesh.visible = w && cam.position.clone().sub(x.mesh.position).dot(x.normalna) > 0; /* kamera za płótnem — nie zasłaniamy kadru */ if (w && !x.pokazana) { x.pokazana = true; if (x.p.sektor === "gosci") emG = Math.max(emG, 0.8); else emD = Math.max(emD, 0.8); if (x.p.o.pirotechnika && race && dym) raceT = 8; } }
        if (m.transparentTeraz && m.transparentTeraz.tekst + m.transparentTeraz.min !== ostTrans) { ostTrans = m.transparentTeraz.tekst + m.transparentTeraz.min; pokazTransparent(m.transparentTeraz.tekst, m.transparentTeraz.sektor); }
        if (transparent) { transT -= dt; transparent.visible = transT > 0; }
        if (m.wizualTeraz && m.wizualTeraz.typ + m.wizualTeraz.min !== ostWiz) { ostWiz = m.wizualTeraz.typ + m.wizualTeraz.min; pokazWizual(m.wizualTeraz.typ, m.wizualTeraz.sektor); }
        // 2.1.18: ludzie meczu — maskotka (radość po golu gospodarzy), policja konna (koń przestępuje, jeździec w siodle), strażacy
        if (maskotka) maskotka.aktualizuj(dt, celebracja > 0 && golSd === "dom" && celebrT < dt * 1.5);
        vipy.forEach((p, i) => { const w = lozaKrz[i].position.distanceTo(cam.position) < 75 * lod.mnSylwetek; p.g.visible = w; if (w) { p.poza = "siedzi"; p.pozaT = 1; anim(p, 0, dt); posadzOsobe(p.rig?.korzen, lozaKrz[i], SIAD_KRZESLO(lozaKrz[i].userData.siedziskoY as number)); } }); // 2.1.19: loża VIP (L3: daleko — za szybą niewidoczni, bez animacji)
        for (const k of konni) { k.kon.aktualizuj(dt, 0, k.kon.g.position.distanceTo(cam.position) / lod.mnSylwetek); k.jezdziec.poza = "siedzi"; k.jezdziec.pozaT = 1; anim(k.jezdziec, 0, dt); k.kon.dosiad(k.jezdziec.rig?.korzen); }
        for (const p of strazacy) anim(p, 0, dt);
        for (const e of efekty) { e.t += dt;
          if (e.typ === "dron") e.obj.position.set(Math.sin(e.t * 0.4) * 18, 9 + Math.sin(e.t * 2) * 0.3, Math.cos(e.t * 0.3) * 10);
          else if (e.typ === "balon") e.obj.position.y += dt * (0.8 + (e.t % 1) * 0.6);
          else if (e.typ === "ogien") e.obj.scale.set(1 + Math.sin(e.t * 20) * 0.15, 1 + Math.sin(e.t * 13) * 0.2, 1);
          else if (e.typ === "postac") { e.obj.position.y = 15 + Math.abs(Math.sin(e.t * 6)) * 0.3; const pp = e.obj.userData.postac as Postac | undefined; if (pp) anim(pp, 0, dt); } }
        // sędzia techniczny / sędzia główny: tablica z doliczonym czasem i numerami przy zmianach (kolejno, po 4,5 s)
        const klDol = m.polowa === 1 && m.min >= 46 ? 1 : m.polowa === 2 && m.min >= 91 ? 2 : 0; // po ogłoszeniu doliczonego czasu (silnik ustala go w 46./91. min)
        if (klDol && klDol !== tabDolicz && !m.koniec) { tabDolicz = klDol; const w = m.dolicz[klDol - 1]; mowSpiker(spikerDoliczony(s, m, w, klDol)); if (techniczny.g.visible) kolejkaTab.push(() => rysujTab(`+${w}`)); else sedziaDolT = 3; }
        if (tabT <= 0 && kolejkaTab.length) { kolejkaTab.shift()!(); tabT = 4.5; }
        tabT = Math.max(0, tabT - dt); tablica.visible = tabT > 0 && techniczny.g.visible;
        if (tabT > 0 && techniczny.rig) { techniczny.poza = "trzymaSzal"; techniczny.pozaT = 0.2; } // tablica oburącz nad głową
        anim(techniczny, 0, dt);
        if (tabT > 0 && !techniczny.rig) { gest(techniczny, 0, [-0.2, 1, 0.15]); gest(techniczny, 1, [0.2, 1, 0.15]); }
        // klipy studia sędziów to gesty całego ciała w miejscu — w biegu (sędzia/asystent przemieszcza się) nogi klipu ślizgałyby się
        // po murawie, więc w ruchu zostaje gest IK samych rąk na cyklu biegu, a klip dopiero, gdy postać stoi (QC klipów 12.2026)
        const gestKlip = (p: Postac, nazwa: string, v: number, t0 = 0.2) => v < 0.8 && gestStudia(p, nazwa, t0);
        let vSedz = 0;
        // sędzia w systemie diagonalnym (lewa przekątna): 12–20 m od piłki, z boku akcji, po stronie przeciwnej do asystenta tej połowy
        { const stronaD = bx < 0 ? -1 : 1; let tx = Math.max(-DL / 2 + 3, Math.min(DL / 2 - 3, bx - Math.sign(bx || 1) * Math.min(10, Math.abs(bx) * 0.4) )), tzS = Math.max(-SZ / 2 + 2.5, Math.min(SZ / 2 - 2.5, bz + stronaD * 11));
          if (varT > 1 && monitorVar) { tx = monitorVar.position.x - 0.8; tzS = monitorVar.position.z - 0.8; } // OFR: sędzia biegnie do monitora przy linii
          tmp.set(tx - sedzia.g.position.x, 0, tzS - sedzia.g.position.z); const ds = tmp.length();
          const vS = ds > 0.3 ? Math.min(ds, 7 * Math.max(dt * (sp > 0 ? 0.25 : 0), dtg)) : 0;
          if (vS > 0) sedzia.g.position.add(tmp.normalize().multiplyScalar(vS));
          obrocDo(sedzia.g, Math.atan2(bx - sedzia.g.position.x, bz - sedzia.g.position.z), dt, 6); vSedz = Math.min(8, vS / Math.max(1e-3, dt)); if (sedzia.rig) sedzia.rig.patrz = pilka.position; anim(sedzia, vSedz, dt); }
        // kartki (kolejka): sędzia podbiega do winnego i unosi kartkę prostą ręką
        while (ostKartek < m.kartki.length) kolejkaKartek.push(m.kartki[ostKartek++]);
        if (kartkaT <= 0 && kolejkaKartek.length) { const kk = kolejkaKartek.shift()!; (kartka.material as THREE.MeshBasicMaterial).color.set(kk.typ === "czerwona" ? 0xe01010 : 0xffd600); kartkaT = 2.4; kartkaDla = postacie.get(kk.id); nadajZdarzenie3D({ typ: "kartka", kolor: kk.typ === "czerwona" ? "czerwona" : "zolta", kto: kk.id, strona: strona.get(kk.id) ?? (kk.klubId === m.dom.klubId ? "dom" : "gosc") }); /* gwizdek i trybuny: most3d */ if (stan.current.kamera === "auto") przebitka = { typ: "sedzia", t: 2.2, potem: { typ: "twarz", t: 1.6, p: kartkaDla, potem: { typ: "trener", t: 2.0, sd: s.zawodnicy[kk.id]?.klubId === m.gosc.klubId ? "gosc" : "dom" } } }; }
        else if (kartkaT <= 0 && kolejkaSztabu.length) { // kartka dla sztabu: sędzia podchodzi do strefy technicznej
          const ks = kolejkaSztabu.shift()!; (kartka.material as THREE.MeshBasicMaterial).color.set(ks.typ === "czerwona" ? 0xe01010 : 0xffd600); kartkaT = 3.2; kartkaDla = ks.p; nadajZdarzenie3D({ typ: "kartka", kolor: ks.typ === "czerwona" ? "czerwona" : "zolta", kto: "", sztab: true });
          if (ks.typ === "czerwona") ks.p.g.userData.czerwonaSztab = true;
          if (stan.current.kamera === "auto") przebitka = { typ: "trener", t: 2.6, sd: (ks.p.g.userData.sd as "dom" | "gosc") ?? "dom" };
        }
        kartkaT = Math.max(0, kartkaT - dt); kartka.visible = kartkaT > 0;
        if (kartkaT > 0) {
          if (kartkaDla) { const d = sedzia.g.position.distanceTo(kartkaDla.g.position); if (d > 2.2) { const v0 = sedzia.g.position.clone(); sedzia.g.position.lerp(kartkaDla.g.position, Math.min(1, dt * 1.5)); vSedz = Math.max(vSedz, v0.distanceTo(sedzia.g.position) / Math.max(1e-3, dt)); } sedzia.g.rotation.y = Math.atan2(kartkaDla.g.position.x - sedzia.g.position.x, kartkaDla.g.position.z - sedzia.g.position.z); }
          if (!gestKlip(sedzia, "sedziaKartka", vSedz, 0.3)) gest(sedzia, 0, [-0.12, 1, 0.12 + (stylPostaci(sedzia)?.kartkaWprzod ?? 0)]); // każdy sędzia pokazuje kartkę po swojemu (klip studia ruchu, gdy wczytany)
          if (kartkaDla) { emocja(kartkaDla, "kartka", 0.2); const sw = stylPostaci(kartkaDla)?.reakcja ?? 0; // protest: ręce w górę albo łapanie się za głowę
            if (sw % 2 === 0) { gest(kartkaDla, 0, [-0.35, 0.85, 0.35]); gest(kartkaDla, 1, [0.35, 0.85, 0.35]); }
            else { gestZgiety(kartkaDla, 0, [-0.55, 0.75, 0.2], [0.75, 0.55, -0.1]); gestZgiety(kartkaDla, 1, [0.55, 0.75, 0.2], [-0.75, 0.55, -0.1]); } }
        } else if (staly && staly.t > 0.9 && (staly.typ === "karny" || staly.typ === "rozny")) { // sygnał IFAB: wskazanie punktu karnego / chorągiewki narożnej
          if (!gestKlip(sedzia, staly.typ === "karny" ? "sedziaKarny" : "sedziaRozny", vSedz)) gestDo(sedzia, 0, staly.poz.x, staly.typ === "karny" ? -0.35 : 0.15, staly.poz.z);
        } else if (sedziaPosredniT > 0 || sedziaKorzyscT > 0) {
          sedziaPosredniT = Math.max(0, sedziaPosredniT - dt); sedziaKorzyscT = Math.max(0, sedziaKorzyscT - dt);
          if (sedziaKorzyscT > 0) { if (!gestKlip(sedzia, "sedziaKorzysc", vSedz)) { gest(sedzia, 0, [-0.15, -0.1, 1]); gest(sedzia, 1, [0.15, -0.1, 1]); } } else if (!gestKlip(sedzia, "sedziaPosredni", vSedz)) gest(sedzia, 0, [-0.05, 1, 0.05]);
        } else if (sedziaGestT > 0 || varGestT > 0 || sedziaDolT > 0) {
          sedziaGestT = Math.max(0, sedziaGestT - dt); varGestT = Math.max(0, varGestT - dt); sedziaDolT = Math.max(0, sedziaDolT - dt);
          if (varGestT > 0) { if (!gestKlip(sedzia, varGestT > 1.8 ? "sedziaVarSluchawka" : "sedziaVarEkran", vSedz)) gest(sedzia, 0, [-0.9, 0.9, 0.2], 0.85); } // „check” VAR, potem zarys ekranu
          else gest(sedzia, 0, [-0.15, 1, 0.1]); // spalony (sam sędzia) albo doliczony czas — ręka w górę
        }
        flagaT = Math.max(0, flagaT - dt); autKierT = Math.max(0, autKierT - dt);
        if (varT > 0) { varT -= dt; if (varT <= 0) linieVar.forEach((l) => (l.visible = false)); }
        if (spalT > 0) { spalT -= dt; if (spalT <= 0) linieSp.pokaz(undefined, PX); }
        // asystenci: linia przedostatniego obrońcy (albo piłki, gdy bliżej bramki), bokiem do boiska; chorągiewka w górę przy spalonym
        asystenci.forEach((a, i) => {
          const sdP = i === 0 ? -1 : 1; // połowa (x<0 / x>0)
          const obrSd: "dom" | "gosc" = (sdP > 0) === (k > 0) ? "gosc" : "dom";
          const dO = glebLinii(obrSd); const xLin = PX(obrSd === "dom" ? dO : 100 - dO);
          const cel = sdP < 0 ? Math.min(-2, Math.max(-DL / 2, Math.min(xLin, bx))) : Math.max(2, Math.min(DL / 2, Math.max(xLin, bx)));
          const dx = cel - a.g.position.x; const v = Math.min(Math.abs(dx), 7 * dt) * Math.sign(dx); a.g.position.x += v;
          const vA = Math.abs(v) / Math.max(1e-3, dt); obrocDo(a.g, vA > 3.5 ? (dx > 0 ? Math.PI / 2 : -Math.PI / 2) : i === 0 ? Math.PI : 0, dt, 6); anim(a, vA, dt); // sprint — przodem, krok odstawny — twarzą do boiska
          if (staly && staly.t > 0.9 && (staly.typ === "karny" || staly.typ === "rozny") && Math.sign(staly.poz.x || 1) === sdP && !spoleczni) { // asystent tej połowy: rożny — chorągiewką w narożnik, karny — do linii bramkowej
            if (!gestKlip(a, staly.typ === "karny" ? "asystentKarny" : "asystentRozny", vA)) gestDo(a, 0, staly.poz.x, -0.2, staly.poz.z, 0.8);
          } else if (flagaT > 0 && flagaKto === i) { if (!gestKlip(a, "asystentSpalony", vA)) gest(a, 0, [0, 1, 0.1]); }
          else if (autKierT > 0 && autKto === i) { if (!gestKlip(a, autKier * (i === 0 ? -1 : 1) > 0 ? "asystentWrzutL" : "asystentWrzutP", vA)) gest(a, 0, [autKier * (i === 0 ? -1 : 1) * 0.75, 0.65, 0.1]); } // chorągiewka wskazuje kierunek wznowienia z autu
        });
        choragiewki.forEach((c, i) => { c.rotation.z = flagaT > 0 && flagaKto === i ? Math.sin(czas * 18) * 0.25 : 0; });
        // trenerzy przy linii: chodzą po strefie technicznej, gestykulują; radość po golu, rezygnacja po straconym
        radoscT = Math.max(0, radoscT - dt);
        for (const { t, sd } of trenerzy) {
          if (t.g.userData.czerwonaSztab && kartkaT <= 0) { delete t.g.userData.czerwonaSztab; naTrybune(t, sd, false); const as = asystentSd(sd); if (as) as.g.userData.wStrefie = true; }
          if (ruchTrybuny(t, dt)) continue; // trener po czerwonej / z karą zakazu ławki — na trybunie
          const cieszy = radoscT > 0 && radoscTrenera === sd, smutny = radoscT > 0 && radoscTrenera && radoscTrenera !== sd;
          const tx = (sd === "dom" ? -9 : 9) + Math.sin(czas * 0.4 + (sd === "dom" ? 0 : 1)) * 1.5, dx = tx - t.g.position.x; t.g.position.x = tx;
          const stT = stylPostaci(t), mt = stT?.maniera ?? (sd === "dom" ? 0 : 1);
          if (cieszy) { if (mt % 2) { anim(t, 0, dt); gest(t, 0, [-0.3, 1, 0.2]); gest(t, 1, [0.3, 1, 0.2]); } else { t.poza = "radosc"; t.pozaT = 0.2; anim(t, 0, dt); } }
          else if (smutny) { if (mt >= 2) { anim(t, 0, dt); gestZgiety(t, 0, [-0.55, 0.75, 0.2], [0.75, 0.55, -0.1]); gestZgiety(t, 1, [0.55, 0.75, 0.2], [-0.75, 0.55, -0.1]); } else { t.poza = "rekeSkrzyz"; t.pozaT = 0.2; anim(t, 0, dt); } }
          else if (Math.sin(czas * (stT?.gesty ?? 0.23) + (stT?.faza ?? (sd === "dom" ? 0 : 2))) > 0.55) { t.poza = "mowi"; t.pozaT = 0.2; anim(t, 0, dt); gest(t, 0, [-0.3, 0.2, 1], 0.7); } // wskazówki dla zawodników
          else if (mt === 3 && Math.sin(czas * 0.11 + (stT?.faza ?? 0)) > 0.6) { t.poza = "rekeSkrzyz"; t.pozaT = 0.2; anim(t, 0, dt); } // ręce założone
          else if (Math.sin(czas * 0.09 + (stT?.faza ?? 0) * 2) > 0.85) { anim(t, 0, dt); pochyl(t, 0.65); gest(t, 0, [-0.1, -0.7, 0.75]); gest(t, 1, [0.1, -0.7, 0.75]); } // pochyla się nisko przy linii, dłonie na kolanach (zamiast kucania — brak klipu)
          else { anim(t, Math.abs(dx) / Math.max(1e-3, dt), dt); } // spacer wzdłuż linii; w staniu maniera (ręce za plecami / na biodrach)
          emocja(t, cieszy ? "gol" : smutny ? (mt % 2 ? "krzyk" : "porazka") : "neutralna", 0.4);
          t.g.rotation.y = Math.PI + Math.atan2(bx - t.g.position.x, 30) * 0.5;
        }
        // nagrywanie do powtórki
        if (gra && !powtAkcji && segs.length) nagrywaj();
        // emocje trybun (osobno gospodarze i goście) i dźwięk: im bliżej bramki, tym głośniej
        const doBramki = Math.max(0, (Math.abs(bx) - 25) / 27);
        const atakDom = atakuje === "dom";
        emD = Math.max(emD * (1 - dt * 0.8), atakDom ? doBramki * 0.35 : doBramki * 0.12);
        emG = Math.max(emG * (1 - dt * 0.8), !atakDom ? doBramki * 0.35 : 0.05);
        napiecie(Math.min(1, doBramki + Math.max(emD, emG * 0.4) * 0.5), bx / 52);
      }
      const emocje = Math.max(emD, emG * 0.5);
      if (wspolny) wspolny.position.y = Math.abs(Math.sin(czas * 5)) * 0.2 * (0.4 + Math.max(emD, emG));
      if (gosciFani) { gosciFani.position.y = Math.abs(Math.sin(czas * 5)) * 0.18 * (0.4 + emG); const sz = (gosciFani as any).szaliki as THREE.InstancedMesh | undefined; if (sz) { sz.visible = emG > 0.55 || Math.sin(czas * 0.15) > 0.85; sz.position.y = gosciFani.position.y; } }
      if (strumien && armatka) { armatkaT = Math.max(0, armatkaT - dt); strumien.visible = armatkaT > 0; if (armatkaT > 0) { strumien.scale.set(1, 0.9 + Math.random() * 0.2, 1); (armatka.children[armatka.children.length - 2] as THREE.Object3D).rotation.y = Math.sin(czas * 1.5) * 0.3; } }
      if (race && dym) {
        raceT = Math.max(0, raceT - dt);
        racyEf?.aktualizuj(dt, raceT > 0);
        (dym.material as THREE.MeshBasicMaterial).opacity = Math.max(0, Math.min(0.45, raceT > 0 ? 0.45 : (dym.material as THREE.MeshBasicMaterial).opacity - dt * 0.03));
        dym.position.y = 12 + Math.sin(czas * 0.3) * 1.5;
        if (raceT > 0) emD = Math.max(emD, 0.5);
        if (pirotechnicy.length) {
          const pos = race.geometry.getAttribute("position") as THREE.BufferAttribute;
          pirotechnicy.forEach((x, i) => { x.p.g.visible = raceT > 0; if (raceT > 0) { x.p.g.position.set(pos.getX(i * 7), Math.max(1.2, pos.getY(i * 7) - 1.6), pos.getZ(i * 7)); x.p.g.rotation.y = pos.getZ(i * 7) > 0 ? Math.PI : 0; anim(x.p, 0, dt); gest(x.p, 0, [-0.15, 1, 0.2 + Math.sin(czas * 6 + i) * 0.15]); (x.raca.material as THREE.MeshBasicMaterial).opacity = 0.6 + Math.random() * 0.4; x.raca.scale.setScalar(0.8 + Math.random() * 0.6); } });
        }
      }
      // doping w rytmie: nowa przyśpiewka (młyn albo klatka gości) — sektory skaczą i kołyszą się w takt przez ~20 s
      if (m.komentarz.length > ostPrzysp) { for (const c of m.komentarz.slice(0, m.komentarz.length - ostPrzysp)) if (/^(🎵|🎤|🥁)/u.test(c.tekst)) { if (/Klatka gości|gości/.test(c.tekst)) dopingG = 1; else doping = 1; } ostPrzysp = m.komentarz.length; }
      doping = Math.max(0, doping - dt / 20); dopingG = Math.max(0, dopingG - dt / 20); ochT = Math.max(0, ochT - dt * 0.9); gwizdyT = Math.max(0, gwizdyT - dt * 0.6);
      if (gniazdowi.length) {
        const nowy = m.komentarz.length > ostGniazdo && m.komentarz.slice(0, m.komentarz.length - ostGniazdo).some((c) => c.tekst.startsWith("🎤") || c.tekst.startsWith("🎵") || c.tekst.startsWith("🥁"));
        ostGniazdo = m.komentarz.length; if (nowy) emD = Math.max(emD, 0.7);
        for (const gz of gniazdowi) { const zyw = 0.5 + (gz.gosc ? emG : emD); anim(gz.p, 0, dt); gz.p.g.position.y = gz.baza.y + Math.abs(Math.sin(czas * 4 * zyw)) * 0.18 * zyw; gest(gz.p, 1, [0.25, 0.25, 1]); gest(gz.p, 0, [-0.3, 1, 0.3 + Math.abs(Math.sin(czas * 6)) * 0.5 * zyw]); } // megafon przy ustach, druga ręka nakręca młyn
      }
      // rozgrzewka: od 55. minuty po dwóch rezerwowych z każdej drużyny truchta przy linii, przy chorągiewce rożnej
      if (!rozgrzewkaStart && ((m.polowa === 2 && m.min >= otoP.rozgrzewka.odMin) || rozgWymus) && !m.koniec) {
        rozgrzewkaStart = true;
        for (const sd of ["dom", "gosc"] as const) { let n = 0; for (const [id, p] of postacie) if (n < otoP.rozgrzewka.ile && lawkowiSet.has(p) && strona.get(id) === sd && p.rig) { lawkowiSet.delete(p); rozgrzewka.add(p); p.g.userData.sd = sd; n++; const zn = znacznikiMeczu(strojUbioru(stroje.dom.pole, prodKl.dom), strojUbioru(stroje.gosc.pole, prodKl.gosc), [stroje.dom.br.baza, stroje.gosc.br.baza, stroje.sedzia.baza], warunkiUb().organizator) /* 2.1.11: znacznik ≠ obie drużyny, bramkarze i sędziowie */; const kd = stroje[sd].pole, zz = zasadaZnacznika({ ...warunkiUb(), poziom: s.kluby[m[sd].klubId]?.poziom }, m[sd].klubId, kd.dodatek ?? kd.baza); /* 1.6.3: znacznik cały rok (w chłodzie na bluzie/kurtce); część klubów ZPN bez znaczników — bluza w barwach */ nalozWierzch(p.rig, zz.znacznik ? { rodzaj: "znacznik", kolor: zn[sd], dodatek: "#ffffff", herb: false, dlugi: false, rekaw: zz.pod ? "dlugi" : "brak", pod: zz.pod, marka: prodKl[sd] } : { rodzaj: zz.pod?.rodzaj ?? "bluza", kolor: kd.dodatek ?? kd.baza, dodatek: kd.baza, herb: true, dlugi: false, rekaw: "dlugi", marka: prodKl[sd] }, ust.lekka, odzSd(sd)?.herb); } }
      }
      { let j = 0; for (const p of rozgrzewka) { j++;
        const [rx, rz] = celRozgrzewki(otoP, p.g.userData.sd === "dom" ? "dom" : "gosc", j, czas, DL, SZ), cel = tmp.set(rx, 0, rz); // strefa rozgrzewki wg szczebla
        const d = p.g.position.distanceTo(cel); if (p.g.position.y !== 0) p.g.position.y = 0;
        if (d > 0.2) { p.g.position.add(tmp2.subVectors(cel, p.g.position).normalize().multiplyScalar(Math.min(d, 2.6 * dt))); obrocDo(p.g, Math.atan2(cel.x - p.g.position.x, cel.z - p.g.position.z), dt, 5); }
        anim(p, d > 0.2 ? 2.6 : 0, dt); } }
      // B45: dalekie postacie służb — uproszczone sylwetki (co 8. klatkę sprawdzana odległość od kamery)
      // sprawdzane co 2. klatkę i natychmiast po cięciu kamery (skok > 8 m) — bez „wyskakiwania” sylwetek w zbliżeniach
      const skokKam = cam.position.distanceToSquared(ostKamLod) > 64; if (skokKam) ostKamLod.copy(cam.position);
      if (klatkaNr % 2 === 0 || skokKam) { const prog2 = 0;
        // mnożnik progu: tryb lekki i niska jakość — wcześniejsze przejście na sylwetki (mniej wywołań rysowania na iPhonie)
        // progi z profilu LOD (lod.mnSylwetek — służby/sztab, na telefonie wcześniej; lod.mnZawodnikow — zawodnicy, sylwetka w kadrze TV)
        void prog2;
        for (const x of sylwetki) { const dal = x.p.g.visible && x.p.g.position.distanceToSquared(cam.position) > (x.d * (x.d >= 90 ? lod.mnZawodnikow : lod.mnSylwetek)) ** 2 && powtorka <= 0; x.s.visible = dal; if (x.p.rig) x.p.rig.korzen.visible = !dal; } }
      // rezerwowi siedzą na ławce przez cały mecz (także w tunelu, celebracji i powtórce)
      // fotoreporterzy: aparat przy oku, gdy akcja zbliża się do ich bramki; chłopcy od piłek podają piłkę przy aucie; sztab przy ławce
      for (const p of fotografowie) { const sx = Math.sign(p.g.position.x); anim(p, 0, dt); if (Math.sign(pilka.position.x) === sx && Math.abs(pilka.position.x) > 22) { gestZgiety(p, 0, [-0.25, -0.25, 1], [0.35, 0.85, 0.45]); gestZgiety(p, 1, [0.25, -0.3, 1], [-0.3, 0.6, 0.7]); obrocDo(p.g, Math.atan2(pilka.position.x - p.g.position.x, pilka.position.z - p.g.position.z), dt, 2); } }
      if (eskorta && wyjscie <= 2.4 && eskorta.obiekt.visible) { if (!eskorta.zejscie(dt, tunelEsk) && wyjscie <= 0) eskorta.obiekt.visible = false; } // dzieci schodzą do tunelu
      for (const x of chlopcy) { anim(x.p, 0, dt); if (autKierT > 1.6 && x.p.g.position.distanceTo(pilka.position) < 22) { x.p.poza = "aut"; x.p.pozaT = 0.5; } }
      tabRT = Math.max(0, tabRT - dt); tabR.obj.visible = tabRT > 0; if (tabRT > 0 && tabRP?.rig) { tabRP.poza = "trzymaSzal"; tabRP.pozaT = 0.2; } // kierownik z tabliczką nad głową
      for (const p of sztabLawki) { const sdS = p.g.userData.sd as "dom" | "gosc";
        if (p.g.userData.czerwonaSztab && kartkaT <= 0) { delete p.g.userData.czerwonaSztab; naTrybune(p, sdS, false); }
        if (ruchTrybuny(p, dt)) continue;
        if (p.g.userData.wStrefie) { // asystent prowadzi drużynę ze strefy technicznej (trener na trybunie)
          idzDo(p, tmp2.set((sdS === "dom" ? -9 : 9) + Math.sin(czas * 0.35 + p.faza) * 1.2, 0, SZ / 2 + 1.2), 1.4, dt, Math.PI);
          if (Math.sin(czas * 0.23 + p.faza) > 0.5) gest(p, 0, [-0.3, 0.2, 1], 0.7); continue; } if (radoscT > 0 && radoscTrenera === sdS) { p.poza = "radosc"; p.pozaT = 0.2; anim(p, 0, dt); } else { anim(p, 0, dt); if (p.g.userData.notatnik && Math.sin(czas * 0.3 + p.faza) > 0) gestZgiety(p, 1, [0.15, -0.8, 0.5], [-0.25, 0.3, 1]); } }
      // ławka żyje: przy groźnej akcji własnej drużyny rezerwowi wstają, po golu skaczą i przybijają piątki, po straconym — siadają zrezygnowani
      for (const p of lawkowiSet) {
        if (!p.rig) { p.tulow.rotation.x = 0.1 + Math.sin(czas + p.faza) * 0.03; animowane.add(p); continue; }
        const sdL = p.g.userData.sd as "dom" | "gosc", i = (p.g.userData.lawkaI as number) ?? 0, stP = stylPostaci(p);
        const golSw = radoscT > 0 && radoscTrenera === sdL, golRyw = radoscT > 0 && radoscTrenera && radoscTrenera !== sdL;
        const grozna = !m.koniec && (sdL === "dom" ? emD : emG) > 0.55 + (stP?.przestep ?? 0.5) * 0.25 && m.pilka.strona === sdL;
        const zLaw = SZ / 2 + 2.6;
        if (golSw || grozna) {
          p.g.position.z += (zLaw - 0.45 - p.g.position.z) * Math.min(1, dt * 4);
          if (golSw) { p.poza = "radosc"; p.pozaT = 0.3; anim(p, 0, dt); if (i % 2 === 0 && Math.sin(czas * 3 + i) > 0.3) gest(p, 0, [-0.55, 0.85, 0.2]); } // piątka z sąsiadem
          else { p.poza = "stoi"; p.pozaT = 0.3; anim(p, 0, dt); emocja(p, "skupienie", 0.4); }
        } else { p.g.position.z += (zLaw - p.g.position.z) * Math.min(1, dt * 3); p.poza = "siedzi"; p.pozaT = 1; anim(p, 0, dt); emocja(p, golRyw ? "porazka" : "neutralna", 0.8); }
      }
      // postacie, których nikt w tej klatce nie animował (celebracja, powtórka, tunel) — oddech w miejscu zamiast „biegu w miejscu”
      for (const p of wszystkiePostacie()) if (!animowane.has(p)) anim(p, 0, dt);
      // obraz TV: zmarnowana okazja — atakujący w polu karnym łapią się za głowę, trener przy linii też (po ~0,4 s, gdy już wolno biegną)
      if (okazjaT > 0) {
        okazjaT -= dt;
        if (okazjaT < 1.8 && powtorka <= 0 && celebracja <= 0) {
          const naGlowe = (p: Postac) => { gestZgiety(p, 0, [-0.75, 0.62, 0.18], [0.72, 0.55, -0.05]); gestZgiety(p, 1, [0.75, 0.62, 0.18], [-0.72, 0.55, -0.05]); };
          for (const u of ukladCache) { if (u.sd !== okazjaSd || u.br) continue; const p = postacie.get(u.id); if (!p || !p.g.visible || (predk.get(p) ?? 0) > 3.5) continue;
            if (Math.abs(p.g.position.x - okazjaX * DL / 2) < 24) { naGlowe(p); emocja(p, "frustracja", 0.4); } }
          const tr = trenerzy.find((x) => x.sd === okazjaSd)?.t; if (tr) naGlowe(tr);
        }
      }
      // para z ust: obłoczek na początku każdego wydechu (rytm oddechu z ruchu wtórnego postaci), u ust (kość głowy)
      if (paraTV) {
        for (const p of [...postacie.values(), sedzia, ...asystenci, ...trenerzy.map((x) => x.t)]) {
          const r = p.rig; if (!r || !p.g.visible || lawkowiSet.has(p)) continue;
          const n = r.wydechy ?? 0; if (n === p.g.userData.wydech) continue; p.g.userData.wydech = n;
          const gl = r.kosci.head; if (!gl) continue; gl.getWorldPosition(tmp);
          paraTV.wydech(tmp.x, tmp.y + 0.02, tmp.z, p.g.rotation.y, r.wysilek ?? 0.2, czas);
        }
        paraTV.klatka(czas, renderer.getDrawingBufferSize(_rozm).y / (2 * Math.tan(cam.fov * Math.PI / 360)));
      }
      if (para && klatkaNr % 2 === 0) { const a = para.geometry.getAttribute("position") as THREE.BufferAttribute; let n = 0;
        for (const u of ukladCache) { if (n >= 26) break; const p = postacie.get(u.id); if (!p || !p.g.visible) continue; const ry = p.g.rotation.y, wd = Math.sin(czas * 2.2 + p.faza * 3) * 0.5 + 0.5;
          a.setXYZ(n++, p.g.position.x + Math.sin(ry) * (0.2 + wd * 0.35), 1.66 + wd * 0.1, p.g.position.z + Math.cos(ry) * (0.2 + wd * 0.35)); }
        for (; n < 26; n++) a.setXYZ(n, 0, -10, 0); a.needsUpdate = true; (para.material as THREE.PointsMaterial).opacity = 0.12 + Math.sin(czas * 2.2) * 0.08 + 0.08; }
      cienP.position.set(pilka.position.x, 0.02, pilka.position.z); cienP.scale.setScalar(1 + pilka.position.y * 0.15);
      if (cienie4) {
        let n = 0;
        const dodaj = (p: Postac) => {
          if (!p.g.visible || n + 4 > 240) return;
          for (const [mx, mz] of MASZTY) {
            const dx = p.g.position.x - mx, dz = p.g.position.z - mz, d = Math.hypot(dx, dz);
            _cq.setFromAxisAngle(_osY, Math.atan2(dx, dz)); _cs.set(1, 1, Math.min(5, 1.85 * d / 34)); _cp.set(p.g.position.x, 0, p.g.position.z);
            cienie4.setMatrixAt(n++, _cm.compose(_cp, _cq, _cs));
          }
        };
        for (const p of postacie.values()) if (!lawkowiSet.has(p)) dodaj(p);
        dodaj(sedzia); asystenci.forEach(dodaj);
        cienie4.count = n; cienie4.instanceMatrix.needsUpdate = true;
      }
      krokSiatek(stad.siatki, czas); opSt?.aktualizuj(czas, wyjscie, dt);
      stad.aktualizuj(czas, emD, { emG, doping: Math.min(1, doping * 1.4), dopingG: Math.min(1, dopingG * 1.4), takt: 2.1, och: Math.min(1, ochT), gwizdy: Math.min(1, gwizdyT) }); stad.ledy?.aktualizuj(dt);
      // trybuny: reżyser reakcji (otoczenieMeczu/rezyserTrybun) — kartki, karne, VAR, koniec; fala, latarki i wychodzenie wg szczebla
      { const r = rezTryb.krok(dt, m, { gra, celebracjaDom: golSd === "dom" && celebracja > 0 && celebracja < 1, akcjaPodBramka: Math.abs(pilka.position.x) > DL / 2 - 22, wieczor: !!(ust.noc || ust.wieczor || wieczor) });
        emD = Math.max(emD, r.emD); emG = Math.max(emG, r.emG); ochT = Math.max(ochT, r.och); gwizdyT = Math.max(gwizdyT, r.gwizdy); doping = Math.max(doping, r.doping); dopingG = Math.max(dopingG, r.dopingG);
        if (klatkaNr % 10 === 0) { stad.fala?.(Math.max(r.fala, falaT > 0 ? Math.min(1, falaT / 3, (14 - falaT) / 2) : 0)); stad.latarki?.(r.latarki); stad.kibiceWychodza?.(r.wychodza); }
        for (const d of rezTryb.dzwieki()) { if (d.typ === "gwizdy") gwizdyTrybun(d.sila); else if (d.typ === "oklaski") oklaski(d.sila, 3); else reakcjaTrybun(d.typ, !!d.dom, d.sila); }
        racaM.krok(dt); }
      falaT = Math.max(0, falaT - dt);
      if (stad.tablica && oprR && wersjaBelki !== wersjaRef.current) { wersjaBelki = wersjaRef.current; try { const sb = stanBelki(m); zegarBelki = sb.zegar + (sb.dolicz ?? ""); } catch { zegarBelki = undefined; } }
      if (stad.tablica) { const bie = (id: string) => m.gole.filter((g) => g.min >= m.min && g.klubId === id).length; stad.tablica(s.kluby[m.dom.klubId]?.skrot ?? "GOSP", s.kluby[m.gosc.klubId]?.skrot ?? "GOŚĆ", Math.max(golTab[0], m.gd - bie(m.dom.klubId)), Math.max(golTab[1], m.gg - bie(m.gosc.klubId)), m.min, m.karne ? `${m.karne.d.filter(Boolean).length}:${m.karne.g.filter(Boolean).length}` : undefined, oprR ? { tlo: oprR.paleta.tlo, akcent: oprR.paleta.akcent, wynikTlo: oprR.paleta.wynikTlo, wynikTekst: oprR.paleta.wynikTekst, napis: oprR.krotka + (oprR.faza ? ` · ${oprR.faza}` : ""), zegar: zegarBelki } : undefined); }
      if (opadyU) opadyU.value = czas;
      uFlagi.value = czas * (1 + Math.min(1, doping) * 0.6);
      // ——— 2.0.3: śledzony zawodnik (oba tryby) — wybór z UI, pierścień i znacznik ———
      if (stan.current.sledz !== undefined && sledzony() !== (stan.current.sledz ?? null)) ustawSledzonego(stan.current.sledz ?? null);
      { const slId = stan.current.sledz ? sledzony() : null, ps = slId ? postacie.get(slId) : undefined, wid = !!ps && ps.g.visible && powtorka <= 0;
        pierscienSl.visible = wid; znacznikSl.visible = wid && stan.current.kamera !== "zawodnik";
        if (wid) { const puls = 1 + Math.sin(czas * 5) * 0.08; pierscienSl.position.set(ps!.g.position.x, 0.035, ps!.g.position.z); pierscienSl.scale.set(puls, puls, puls);
          znacznikSl.position.set(ps!.g.position.x, 2.55 + Math.sin(czas * 3) * 0.08, ps!.g.position.z); znacznikSl.rotation.y = czas * 1.5; } }
      // ——— kamera (reżyser) ———
      rezT -= dt; zblizenieT = Math.max(0, zblizenieT - dt);
      if (przebitka) { if ((przebitka.czekaj ?? 0) > 0) przebitka.czekaj = (przebitka.czekaj ?? 0) - dt; else { przebitka.t -= dt; if (przebitka.t <= 0) przebitka = przebitka.potem ?? null; } }
      const sgK = segs[si];
      // zbliżenie dopiero przy samym strzale (ostatni odcinek do bramki) i chwilę po nim
      if (sgK && sgK.strzal && !czekaNaKrok && sgK.t > 0) { rezyser = "blisko"; zblizenieT = 2.5; }
      if (stan.current.kamera === "auto" && rezyser === "blisko" && zblizenieT <= 0 && celebracja <= 0 && powtorka <= 0) rezyser = "tv";
      let tryb: Kamera | "powtObrot" | "szyna" | "lawkaTV" | "trybunaTV" | "odwrotna" | "pajak" = stan.current.kamera === "auto" ? (celebracja > 0 ? "blisko" : rezyser) : stan.current.kamera;
      if (powtorka > 0 && ujPowt.length) tryb = ujPowt[ujI].kam;
      else if (powtorka > 0) tryb = powtT1 > powtT0 && (powtT - powtT0) / (powtT1 - powtT0) > 0.55 ? "powtObrot" : "bramka"; // powtórka z dwóch ujęć: zza bramki, potem obrotowa
      const bx = pilka.position.x, bz = pilka.position.z;
      krokOperatora(opTV, dt, bx, bz, { rusztowanie: tvRusztowanie, tv: tvObraz, dl: DL, szer: SZ }); // operator kamery głównej (liczy zawsze — po powrocie do TV kadr już „na piłce”)
      const scK = celebracja > 0 && strzelec ? postacie.get(strzelec) : undefined;
      const autoKam = stan.current.kamera === "auto";
      // prezentacja: kamera reżysera tylko w trybie auto (wybrana kamera działa od razu); kadr ponad ławkami i sztabem (ławki x −12…−4 i 6…14)
      if (trybunaT > 0) trybunaT -= dt;
      if (stan.current.kamera === "trybuna" || (trybunaT > 0 && autoKam && powtorka <= 0 && !ust.pusto && ust.widzowie > 0)) { // przelot nad młynem / sektorem gości
        tryb = "trybunaTV"; kadrTrybuny(stan.current.kamera === "trybuna" ? "dom" : trybunaSd, stan.current.kamera === "trybuna" ? (Math.sin(czas * 0.25) + 1) / 2 : 1 - Math.max(0, trybunaT) / TRYBUNA_CZAS);
      }
      else if (losT > 0 && (autoKam || !tvObraz)) { // losowanie: zbliżenie z boku koła środkowego (sędzia przodem, kapitanowie z profilu); w locie monety — lekko w górę
        const tL = LOS_CZAS - losT, lot = tL > 4.05 && tL < 5.15 ? Math.max(0, moneta.position.y - 1.2) * 0.5 : 0;
        if (tL < 7.6) { camPoz.set(0.9, 1.7, 4.6); camCel.set(0, 1.05 + lot, -0.35); } else { if (tL - dt < 7.6) losCiecie = true; camPoz.set(0, 9, SZ / 2 + 16); camCel.set(0, 1, 0); } }
      else if (wyjscie > 0 && (autoKam || !tvObraz)) { if (tvObraz) { camPoz.set(wyjscie > 6 ? 1 : 0, wyjscie > 6 ? 6.5 : 12, SZ / 2 + (wyjscie > 6 ? 12 : 18)); camCel.set(0, 1.2, wyjscie > 6 ? SZ / 2 - 6 : 3); } else { camPoz.set(wyjscie > 6 ? 6 : 0, wyjscie > 6 ? 5 : 7, SZ / 2 + (wyjscie > 6 ? 12 : 20)); camCel.set(0, 1.2, wyjscie > 6 ? SZ / 2 - 6 : 4); } }
      else if (m.karne && !m.koniec && powtorka <= 0 && autoKam) { camPoz.set(WX(80), 3.2, 2.5); camCel.set(WX(100), 1, 0); }
      else if (m.koniec && celebracja <= 0 && autoKam && !powtAkcji) { camPoz.set(-4, 9, SZ / 2 + 22); camCel.set(0, 1, SZ / 2 - 6); }
      else if (tryb === "powtObrot") { const a = czas * 0.35; camPoz.set(Math.max(-DL / 2 - 3, Math.min(DL / 2 + 3, bx + Math.cos(a) * 13)), 5.5, Math.max(-SZ / 2 + 1, Math.min(SZ / 2 - 1, bz + Math.sin(a) * 13))); camCel.set(bx, 1, bz); } // obrót wokół piłki — w obrysie boiska (bez wjazdu w trybuny i ławki)
      else if (staly && staly.t > 0 && autoKam && powtorka <= 0) { // ujęcia stałych fragmentów: „high behind” przy karnym, zza bramki przy rożnym
        const g0 = staly.poz, sdB = Math.sign(g0.x || 1);
        if (staly.typ === "karny" && tvObraz && staly.t > PROG_KARNEGO && kadrTwarzy(staly.wyk ? postacie.get(staly.wyk) : undefined, camPoz, camCel)) tryb = "lawkaTV"; // zbliżenie: skupienie wykonawcy
        else if (staly.typ === "karny") { camPoz.set(g0.x - sdB * 9, 4.2, g0.z + 1.5); camCel.set(sdB * DL / 2, 1.2, 0); }
        else if (staly.typ === "rozny") { camPoz.set(sdB * (DL / 2 + 13), 8, -Math.sign(g0.z || 1) * 7); camCel.set(sdB * (DL / 2 - 9), 1, 0); }
      }
      else if (scK && autoKam && tvObraz && celebrT > 2.8) { // przebitki po golu: ławka strzelców (trener, rezerwowi), potem trybuna z kibicami
        if (celebrT < 3.9) { tryb = "lawkaTV"; const tr = trenerzy.find((x) => x.sd === golSd)?.t.g.position ?? tmp.set(golSd === "dom" ? -9 : 9, 0, SZ / 2 + 1.2); camPoz.set(tr.x + 1.5, 1.9, tr.z - 7.5); camCel.set(tr.x - 1.5, 1.4, tr.z + 1); }
        else { tryb = "trybunaTV"; kadrTrybuny(golSd, Math.min(1, (celebrT - 3.9) / 3)); } // trybuna strzelców: młyn z flagami (przelot)
      }
      else if (scK && autoKam && tvObraz && celebrT > OKNO_CIESZYNKI[0] && celebrT < OKNO_CIESZYNKI[1] && kadrTwarzy(scK, camPoz, camCel)) tryb = "lawkaTV"; // zbliżenie twarzy strzelca (krzyk radości)
      else if (scK && autoKam) { const p = scK.g.position; camPoz.set(p.x * 0.85, 4.5, Math.min(SZ / 2 + 6, p.z + 11)); camCel.set(p.x, 1.2, p.z); } // cieszynka strzelca w kadrze
      else if (przebitka && !((przebitka.czekaj ?? 0) > 0) && autoKam && powtorka <= 0) {
        if (przebitka.typ === "sedzia") { const p = sedzia.g.position; camPoz.set(p.x + 3, 2.6, p.z + 6); camCel.set(p.x, 1.8, p.z); }
        else if (przebitka.typ === "twarz") { if (kadrTwarzy(przebitka.p, camPoz, camCel)) tryb = "lawkaTV"; else przebitka.t = 0; } // zbliżenie twarzy (twarzMeczu/zblizeniaTwarzy)
        else if (przebitka.typ === "trener") { const tr = trenerzy.find((x) => x.sd === przebitka!.sd)?.t.g.position ?? tmp.set(przebitka.sd === "gosc" ? 9 : -9, 0, SZ / 2 + 1.2); camPoz.set(tr.x + 0.9, 1.75, tr.z - 3.1); camCel.set(tr.x, 1.55, tr.z); } // zbliżenie: trener w strefie technicznej
        else { const x = przebitka.sd === "gosc" ? 9 : -9; camPoz.set(x + 2, 2.4, SZ / 2 - 6); camCel.set(x, 1.2, SZ / 2 + 2); }
      }
      else if (tryb === "tv" || tryb === "auto") { // kamera TV: stały punkt na trybunie głównej, panorama za piłką i zoom wg odległości
        // obraz TV na małym boisku (bez trybuny, drzewa i płoty za linią): kamera na rusztowaniu tuż za linią, szerszy obiektyw
        if (tvRusztowanie) camPoz.set(0, 9, SZ / 2 + 13); else camPoz.set(0, 24, SZ / 2 + 46); camCel.set(opTV.x, 0, opTV.z); // panorama operatora (wyprzedzenie, strefa martwa)
        const fovCel = opTV.fov; if (Math.abs(cam.fov - fovCel) > 0.02) { cam.fov += (fovCel - cam.fov) * Math.min(1, dtReal * 6); cam.updateProjectionMatrix(); } // zoom operatora (odjazd przy długim podaniu) // obraz TV: ciaśniej (~40 m szerokości kadru jak w transmisji)
      }
      else if (tryb === "bramka") { const sd = Math.sign(bx || 1); camPoz.set(sd * (DL / 2 + 9), 8.5, bz * 0.3 + 6); camCel.set(bx * 0.8, 1, bz * 0.6); } // za bramką na podeście przed trybuną (dawniej w głębi trybuny — zasłaniały ją sektorówka i dach)
      else if (tryb === "obrot") { camPoz.set(bx + Math.cos(katObr) * 16, wysObr, bz + Math.sin(katObr) * 16); camCel.set(bx, 0.8, bz); }
      else if (tryb === "odwrotna") { // ujęcie odwrotne: zza pleców strzelca, nisko, w stronę bramki (teleobiektyw)
        const sdB = Math.sign(bx || 1), sp0 = strzelec ? postacie.get(strzelec)?.g.position : undefined, ox = sp0 ? sp0.x : bx - sdB * 4, oz = sp0 ? sp0.z : bz;
        const dx = sdB * DL / 2 - ox, dz = -oz, L = Math.hypot(dx, dz) || 1; camPoz.set(ox - (dx / L) * 7, 1.9, oz - (dz / L) * 7 + 0.8); camCel.set(sdB * DL / 2, 1.1, oz * 0.3); }
      else if (tryb === "pajak") { const sdB = Math.sign(bx || 1); camPoz.set(bx - sdB * 7, 15, bz * 0.7 + 6); camCel.set(bx + sdB * 3, 0.5, bz); } // kamera na linach nad polem karnym
      else if (tryb === "szyna") { camPoz.set(bx - Math.sign(bx || 1) * 8, 1.25, Math.abs(bx - Math.sign(bx || 1) * 8) < 16 ? SZ / 2 - 0.4 : SZ / 2 + 2.4); camCel.set(bx, 0.9, bz); } // niska kamera przy linii bocznej (teleobiektyw); przy ławkach — przed nimi, na linii (zadaszenia nie zasłaniają kadru)
      else if (tryb === "zawodnik") { // kamera zawodnika: z perspektywy piłkarza na boisku najbliżej piłki, patrzy na piłkę
        let best: Postac | null = null, bd = 1e9; const sl = sledzony(); if (sl && postacie.get(sl)?.g.visible) { best = postacie.get(sl)!; bd = -1; } // wybrany zawodnik (ruch3d/sledzenie)
        if (bd >= 0) for (const u of ukladCache) { const p = postacie.get(u.id); if (!p || !p.g.visible) continue; const d = (p.g.position.x - bx) ** 2 + (p.g.position.z - bz) ** 2; if (d < bd) { bd = d; best = p; } }
        if (best && tvObraz) { // obraz TV: kamera trzecioosobowa ~6 m za i ~3 m nad zawodnikiem najbliżej piłki (płynne przejęcie przez wygładzanie)
          const dx = bx - best.g.position.x, dz = bz - best.g.position.z, L = Math.hypot(dx, dz) || 1; camPoz.set(best.g.position.x - (dx / L) * 6, 3, best.g.position.z - (dz / L) * 6); camCel.set(bx + (dx / L) * 6, 0.9, bz + (dz / L) * 6); }
        else if (best) { const dx = bx - best.g.position.x, dz = bz - best.g.position.z, L = Math.hypot(dx, dz) || 1; camPoz.set(best.g.position.x - (dx / L) * 2.2, 1.75, best.g.position.z - (dz / L) * 2.2); camCel.set(bx + (dx / L) * 8, 0.8, bz + (dz / L) * 8); }
        else { camPoz.set(bx - Math.sign(bx || 1) * 12, 6, bz + 16); camCel.set(bx, 1, bz); } // nikogo na boisku (prezentacja, przerwa) — kadr na piłkę zamiast starego położenia kamery
      }
      else if (tryb === "gora") { camPoz.set(bx * 0.4, 105, 18); camCel.set(bx * 0.4, 0, 0); }
      else if (tryb === "zawodnikGora") { // 2.0.3: z góry nad śledzonym zawodnikiem (widać jego strefę, rywala i kolegów); bez śledzonego — nad piłką
        const sl = sledzony(), ps = sl ? postacie.get(sl) : undefined, px = ps && ps.g.visible ? ps.g.position.x : bx, pz = ps && ps.g.visible ? ps.g.position.z : bz;
        const cx = px * 0.75 + bx * 0.25, cz = pz * 0.75 + bz * 0.25; camPoz.set(cx, 30, cz + 11); camCel.set(cx, 0, cz); }
      else { camPoz.set(bx - Math.sign(bx || 1) * 12, 10, bz + 19); camCel.set(bx, 1, bz); }
      const fovInny = tryb === "szyna" ? 19 : tryb === "odwrotna" ? 24 : tryb === "pajak" ? 40 : tryb === "lawkaTV" || tryb === "trybunaTV" ? 28 : 34;
      if (tryb !== "tv" && tryb !== "auto" && Math.abs(cam.fov - fovInny) > 0.05) { cam.fov += (fovInny - cam.fov) * Math.min(1, dtReal * (tryb === "szyna" ? 8 : 3)); cam.updateProjectionMatrix(); }
      // cięcie (nowe ujęcie): kamera od razu na miejscu, bez „przelotu” przez boisko
      const ciecie = losCiecie || tvObraz && tryb !== trybPop && trybPop !== "" && (tryb === "szyna" || tryb === "lawkaTV" || tryb === "trybunaTV" || tryb === "powtObrot" || tryb === "odwrotna" || tryb === "pajak" || trybPop === "lawkaTV" || trybPop === "trybunaTV" || (powtorka > 0 && tryb === "bramka"));
      if (ciecie) { losCiecie = false; cam.position.copy(camPoz); celKamery.copy(camCel); if (tryb === "szyna" || tryb === "odwrotna" || tryb === "pajak") { cam.fov = fovInny; cam.updateProjectionMatrix(); } obiektyw?.ciecie(); srodekOk = false; }
      trybPop = tryb;
      if (debugKam) { debugKam.t -= dtReal; camPoz.copy(debugKam.poz); camCel.copy(debugKam.cel); cam.position.copy(camPoz); celKamery.copy(camCel); if (debugKam.t <= 0) debugKam = null; }
      // płynne prowadzenie kamery liczone z prawdziwego czasu (niezależne od liczby klatek)
      cam.position.lerp(camPoz, 1 - Math.exp(-dtReal * (tryb === "blisko" ? 3 : 2.2)));
      klinTV?.ustaw(tryb === "tv" || tryb === "auto" ? cam.position : null); // tylko ujęcie TV z trybuny głównej (inne kamery widzą pełne otoczenie)
      if ((tryb === "tv" || tryb === "auto") && opTV.ciecie) celKamery.copy(camCel); // nowa akcja (piłka przestawiona daleko): cięcie, bez przelotu kadru
      else celKamery.lerp(camCel, 1 - Math.exp(-dtReal * (tryb === "tv" || tryb === "auto" ? 12 : 5))); // TV: cel już wygładzony przez operatora
      cam.lookAt(celKamery);
      // głębia ostrości: powtórka, a w obrazie TV także zbliżenia i przebitki (drugi przebieg sceny — tylko najwyższa jakość)
      const zblizenie = tryb === "blisko" || tryb === "szyna" || tryb === "lawkaTV" || tryb === "trybunaTV" || tryb === "powtObrot" || tryb === "odwrotna";
      bokeh.enabled = jakosc >= 3 && (powtorka > 0 || (tvObraz && zblizenie && celebracja > 0));
      if (bokeh.enabled) { const u = bokeh.uniforms as any; u.focus.value = cam.position.distanceTo(tryb === "lawkaTV" || tryb === "trybunaTV" ? celKamery : pilka.position); u.aperture.value = tryb === "szyna" ? 0.0003 : 0.00012; }
      // obraz TV: kaskada cieni wokół kadru, ruch kamery na ekranie (rozmycie panoramy), czas obiektywu
      if (osw) osw.aktualizuj(celKamery, tryb === "gora" ? 75 : tryb === "zawodnikGora" ? 30 : zblizenie || tryb === "zawodnik" ? 18 : tryb === "bramka" ? 38 : 40, czas, jakosc, cam);
      pogStudio?.aktualizuj(czas, cam, celKamery);
      // dźwięk przestrzenny: słuchacz = kamera (co 3. klatkę; po cięciu od razu)
      if (klatkaNr % 3 === 0 || ciecie) { _kamD[0] = cam.position.x; _kamD[1] = cam.position.y; _kamD[2] = cam.position.z; _celD[0] = celKamery.x; _celD[1] = celKamery.y; _celD[2] = celKamery.z; ustawKamereDzwieku(_kamD, _celD); }
      if (obiektyw) {
        cam.updateMatrixWorld(); _ruchK.set(0, 0);
        if (srodekOk && !ciecie) { _ndc.copy(_srodekPop).project(cam); _ruchK.set(-_ndc.x * 0.5, -_ndc.y * 0.5).multiplyScalar(dtReal > 0 ? Math.min(1, (1 / 30) / dtReal) : 1); } // przesunięcie punktu ze środka poprzedniej klatki (na 1/30 s)
        cam.getWorldDirection(_srodekPop).multiplyScalar(40).add(cam.position); srodekOk = camPop.distanceToSquared(cam.position) < 64; camPop.copy(cam.position);
        obiektyw.klatka(czas, _ruchK, dtReal);
      }
      // poza ekranem (przewinięte zakładki) — logika gra dalej, bez rysowania; w pauzie rysujemy rzadziej
      if (!widac) return;
      const spokojnie = sp <= 0 && celebracja <= 0 && powtorka <= 0 && wyjscie <= 0 && losT <= 0 && !ciagnie && !powtAkcji;
      if (spokojnie && klatkaNr % 3 !== 0) return;
      klatkiRys++; const tRys = performance.now(); perf.logika = perf.logika * 0.95 + (tRys - tLog) * 0.05;
      if (ust.lekka || jakosc <= 0) renderer.render(scena, cam); else composer.render(dt);
      if (zadanieZrzutu) { const z = zadanieZrzutu; zadanieZrzutu = null; try { z(cv.toDataURL("image/png")); } catch { z(""); } } // studio: klatka zaraz po renderze
      perf.rysowanie = perf.rysowanie * 0.95 + (performance.now() - tRys) * 0.05;
    };
    // uchwyt testowy tylko w buildzie deweloperskim (smoke testy w przeglądarce): podgląd stanu meczu i kamera ustawiona na wskazany punkt
    const perf = { fps: 0, logika: 0, rysowanie: 0 }; // pomiar (tryb deweloperski)
    let klatkiRys = 0; // klatki z rysowaniem — mianownik licznika szkieletów (statRigow)
    let skalaTest: number | undefined, debugCel: { id: string; x: number; z: number; do: number } | null = null; // tylko test: zwolnione tempo animacji
    let debugKam: { poz: THREE.Vector3; cel: THREE.Vector3; t: number } | null = null;
    if (typeof window !== "undefined" && typeof __DEV__ !== "undefined" && __DEV__) (window as any).__mecz3d = { m, zaslony: () => ({ zaslony: zaslonyU, sponsorzyGosc: sponsorzySd.gosc, rodzaj: smGosc.reklamy.rozgrywki.rodzaj }), patrz: (p: number[], c: number[], t = 6) => { debugKam = { poz: new THREE.Vector3(...p), cel: new THREE.Vector3(...c), t }; },
      postacie: () => [...postacie.entries()].map(([id, p]) => ({ id, x: p.g.position.x, z: p.g.position.z })), sedzia: () => sedzia.g.position.toArray(), graj: (pkt: PunktAkcji[]) => nowaSekwencja(pkt), stan: () => ({ staly: staly?.typ, si, n: segs.length, czeka: czekaNaKrok, t: segs[si]?.t, tt: segs[si]?.tt, dur: segs[si]?.dur, zam: segs[si]?.zamach, prow: segs[si]?.prow, wol: wolna.aktywna, p: pilka.position.toArray().map((x) => +x.toFixed(2)), kop: segs[si]?.kopiacy ? postacie.get(segs[si]!.kopiacy!)?.g.position.toArray().map((x) => +x.toFixed(1)) : null, trz: trzymaj, ko: koniecOpozn, cel: celebracja }), tempoAnim: (x?: number) => { skalaTest = x; },
      trybuny: (r: { doping?: number; dopingG?: number; och?: number; fala?: number; gwizdy?: number; latarki?: boolean; emD?: number; emG?: number }) => { if (r.doping !== undefined) doping = r.doping; if (r.dopingG !== undefined) dopingG = r.dopingG; if (r.och !== undefined) ochT = r.och; if (r.fala !== undefined) falaT = r.fala; if (r.gwizdy !== undefined) gwizdyT = r.gwizdy; if (r.latarki !== undefined) stad.latarki?.(r.latarki); if (r.emD !== undefined) emD = r.emD; if (r.emG !== undefined) emG = r.emG; },
      cel: (i: number, x: number, z: number, t = 10) => { debugCel = { id: m.gosc.naBoisku[i], x, z, do: czas + t }; const p = postacie.get(m.gosc.naBoisku[i]); return p ? [p.g.position.x, p.g.position.z] : null; },
      pozG: (i: number) => { const p = postacie.get(m.gosc.naBoisku[i]); return p ? [p.g.position.x, p.g.position.z, (p.rig?.wstecz ? 1 : 0), predk.get(p) ?? 0] : null; },
      stopy: (i: number) => { const p = postacie.get(m.gosc.naBoisku[i]); const r = p?.rig; if (!r) return null; const v = new THREE.Vector3(); return ["foot_l", "foot_r"].map((n) => r.kosci[n]?.getWorldPosition(v).toArray().map((x) => +x.toFixed(3))); }, perf: () => ({ ...perf, goscie: stad.goscieDiag, jakosc, dpr: renderer.getPixelRatio(), wywolania: renderer.info.render.calls, trojkaty: renderer.info.render.triangles }), poza: (i: number, nazwa: string, t = 1.2, kier?: number) => { const p = postacie.get(m.dom.naBoisku[i]); if (p) { p.poza = nazwa as Postac["poza"]; p.pozaT = t; if (kier) p.kierParady = kier; } return p ? [p.g.position.x, p.g.position.z, p.g.rotation.y] : null; }, obiekt: (n: string) => (n === "sedzia" ? sedzia : n === "trener" ? trenerzy[0].t : undefined), asystenci: () => asystenci.map((x) => x.g.position.toArray()), trenerzy: () => trenerzy.map((x) => x.t.g.position.toArray()),
      // kontrola wizualna (scripts: zrzuty klipów sędziów, sztabu i opaski)
      klipySedziow: () => klipyStudia().filter((n) => /^(sedzia|asystent)/.test(n)).map((n) => [n.startsWith("asystent") ? "as1" : "sedzia", n]),
      osoba: (kto: string, poza: string) => {
        const p = kto === "sedzia" ? sedzia : kto === "as0" ? asystenci[0] : kto === "as1" ? asystenci[1] : kto === "techniczny" ? techniczny : kto === "fizjo" ? medycy[0].fizjo.p : kto === "lekarz" ? medycy[0].lekarz.p : undefined;
        if (!p) return null;
        if (poza === "pokaz") { p.g.visible = true; } else if (poza === "koniec") { p.pozaT = 0; } else { p.poza = poza as Postac["poza"]; p.pozaT = 99; }
        return [p.g.position.x, p.g.position.y, p.g.position.z, p.g.rotation.y];
      },
      losTest: (t = 0) => { // powtórka sceny losowania od chwili t (s); kapitanowie i sędzia od razu w kole środkowym
        if (!los) return null;
        wyjscie = 0; for (const id of wWierzchu) zdejmijWierzch(postacie.get(id)?.rig); wWierzchu.clear(); losT = LOS_CZAS - t; losStart = null; losCiecie = true;
        sedzia.g.position.copy(S_REF); for (const sd of ["dom", "gosc"] as const) { const p = postacie.get(kapLos[sd]); if (p) p.g.position.copy(S_KAP[sd]); }
        return { czas: LOS_CZAS, kapitanowie: kapLos };
      },
      losT: () => (losT > 0 ? +(LOS_CZAS - losT).toFixed(2) : null),
      // dodatkowy realizm (scripts: zrzuty dodatkowego realizmu): wymiary, tablica, spiker, style, kartka sztabu, trener na trybunie
      realizm: () => ({ boisko: [DL, SZ], tablica: op?.tablica ?? null, spiker: spikerJest, eskorta: !!eskorta, krzeslaWiaty, rozstawLawki: ROZ_LAWKI,
        style: [...stylGryMap.entries()].map(([id, sg]) => `${s.zawodnicy[id]?.nazwisko ?? id}: ${sg.typ}`), bramkarze: [m.dom.naBoisku, m.gosc.naBoisku].map((x) => x.find((id) => s.zawodnicy[id]?.poz === "BR")).map((id) => (id ? `${s.zawodnicy[id]?.nazwisko}: ${charBr(id).typ}` : null)) }),
      kartkaSztabu: (sd: "dom" | "gosc", typ: "zolta" | "czerwona") => { const t = trenerzy.find((x) => x.sd === sd)?.t; if (!t) return null; kolejkaSztabu.push({ p: t, typ }); return t.g.position.toArray(); },
      spalonyTest: (linia = 82, nap = 82.6, cm = 63) => { linieSp.pokaz({ linia, nap, cm, gwizdek: true }, PX); spalT = 30; return [PX(linia), PX(nap)]; },
      blok: () => ({ dom: blokTeraz(m, "dom") ?? null, gosc: blokTeraz(m, "gosc") ?? null }),
      trybunaTrenera: (sd: "dom" | "gosc") => { const t = trenerzy.find((x) => x.sd === sd)?.t; if (!t) return null; naTrybune(t, sd, true); const as = asystentSd(sd); if (as) as.g.userData.wStrefie = true; return miejsceNaTrybunie(sd, 0).toArray(); },
      opaskaTest: (rodzaj: "zmiana" | "czerwona") => {
        const sd = m.moja === "gosc" ? "gosc" : "dom", z = m[sd], stary = z.opaska; if (!stary) return null;
        if (rodzaj === "zmiana") { const br = s.zawodnicy[stary]?.poz === "BR"; const w = z.lawka.find((x) => (s.zawodnicy[x]?.poz === "BR") === br); if (!w) return null; if (m.zasady.wstrzasnienie && urazGlowyNaBoisku(m).includes(stary)) zmianaWstrzasnieniaGracza(s, m, stary, w); else zmianaGracza(s, m, stary, w); }
        else { z.czerwoni.push(stary); z.naBoisku = z.naBoisku.filter((x) => x !== stary); m.kartki.push({ min: m.min, klubId: z.klubId, id: stary, typ: "czerwona", opis: "test" } as (typeof m.kartki)[number]); przekazanieOpaski(s, z, stary, "czerwona", "test"); }
        const p = z.opaska ? postacie.get(z.opaska) : undefined;
        return { stary, nowy: z.opaska, prz: z.opaska ? s.zawodnicy[z.opaska]?.atrybuty?.prz : null, poz: p ? [p.g.position.x, p.g.position.z] : null };
      } };
    const materialyMurawy: THREE.Material[] = []; // murawa PBR (zasoby/murawa.ts) — tańsza ścieżka shadera przy niskim FPS
    stad.grupa.traverse((x) => { const mm = (x as THREE.Mesh).material as THREE.Material | undefined; if (mm && !Array.isArray(mm) && mm.userData?.murawa) materialyMurawy.push(mm); });
    // stan murawy klubu na dziś (engine/murawa — gracz: wzór koszenia, liczba pasów, zużycie z mapy boiska, śnieg, nawierzchnia);
    // rywale bez pełnego stanu — obraz jak dotąd (null)
    { const wm = wmM; // wzór wprost (shader: także szachownica, romby, pasy wzdłuż), wysokość koszenia, herb/rozeta w kole; w deszczu — błoto jako zużycie
      if (wm) for (const mm of materialyMurawy) ustawMurawe(mm, { wzor: wm.wzor, pasy: wm.pasy, zuzycie: ust.pogoda === "deszcz" ? wm.bloto : wm.zuzycie, wysokosc: wm.wysokoscMm, logo: wm.logo, sztuczna: wm.sztuczna, ...(wm.snieg > 0.3 ? { snieg: true } : {}) }); }
    const zuzycieBaza = materialyMurawy.map((mm) => Number((mm.userData.murawa as Record<string, THREE.IUniform>)?.uZuz?.value ?? 0)); // zużycie przed meczem (z sezonu)
    // generator silnika: uchwyt audytu (no-op poza audytem) + cienie kontaktowe postaci jedną siatką instancjonowaną (1 wywołanie
    // zamiast osobnego krążka cienia pod każdą postacią; do tego plamki pod stopami, słabnące w powietrzu). Mapowanie tonów bez zmian (ACES).
    podlaczSilnik({ renderer, scena, kamera: cam, composer });
    if (studio) (window as unknown as { __ludzieMeczu?: () => { g: string; nr: number; x: number; y: number; z: number }[] }).__ludzieMeczu = () => { // 2.1.19: studio — gdzie stoją osoby rejestru (zbliżenia do zrzutów)
      const out: { g: string; nr: number; x: number; y: number; z: number }[] = [], v = new THREE.Vector3();
      scena.traverse((o) => { const lm = o.userData.lm as OsobaMeczu | undefined; if (lm && o.visible) { o.getWorldPosition(v); out.push({ g: lm.grupa, nr: lm.nr, x: +v.x.toFixed(2), y: +v.y.toFixed(2), z: +v.z.toFixed(2) }); } }); return out; };
    zapisKlatki = podlaczStudio({ renderer, resetLicznikow: () => { statRigow.ms = statRigow.n = statRigow.pominiete = 0; klatkiRys = 0; }, perf: () => ({ ...perf, rigi_ms: +(statRigow.ms / Math.max(1, klatkiRys)).toFixed(3), rigi_n: +(statRigow.n / Math.max(1, klatkiRys)).toFixed(2), rigi_pominiete: +(statRigow.pominiete / Math.max(1, klatkiRys)).toFixed(2), jakosc, dpr: renderer.getPixelRatio(), wywolania: renderer.info.render.calls, trojkaty: renderer.info.render.triangles, tv: tvObraz, pora: osw?.pora, temp: osw?.temp, slonceSt: osw ? +(osw.slonce.wys * 180 / Math.PI).toFixed(1) : null, data: dataMeczu.toISOString().slice(0, 10) }),
      // pomiar kosztu klatki w zamrożonej scenie: n renderów z synchronizacją GPU (odczyt 1 piksela), wywołania i trójkąty na klatkę
      pomiar: (n = 4) => { const gl = renderer.getContext(), px = new Uint8Array(4); renderer.info.autoReset = false; renderer.info.reset(); const t0 = performance.now();
        for (let i = 0; i < n; i++) { if (ust.lekka || jakosc <= 0) renderer.render(scena, cam); else composer.render(0.016); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
        const w = { ms: +((performance.now() - t0) / n).toFixed(1), wywolania: Math.round(renderer.info.render.calls / n), trojkaty: Math.round(renderer.info.render.triangles / n), jakosc, tekstury: renderer.info.memory.textures, geometrie: renderer.info.memory.geometries };
        renderer.info.autoReset = true; return w; },
      kamera: () => undefined, zrzut: () => new Promise<string>((ok) => { zadanieZrzutu = ok; }), jakosc: (j: number) => { jakosc = Math.max(0, Math.min(3, j)); ustawJakosc(); return jakosc; }, powtorka: () => { if (powtorka > 0 || celebracja > 0) return false; powtStudio = startPowtorki(); return powtStudio; }, ujecie: (p: number[], c: number[], t = 6) => { debugKam = { poz: new THREE.Vector3(...p), cel: new THREE.Vector3(...c), t }; },
      rozbicie: () => { // profiler sceny dla LOD: ile kosztuje każda grupa (render z cieniami i efektami, jak w klatce)
        const raz = () => { renderer.info.autoReset = false; renderer.info.reset(); if (ust.lekka || jakosc <= 0) renderer.render(scena, cam); else composer.render(0.016); const w = { w: renderer.info.render.calls, t: renderer.info.render.triangles }; renderer.info.autoReset = true; return w; };
        const baza = raz(), wyn: { nazwa: string; wywolania: number; trojkaty: number }[] = [{ nazwa: "CAŁOŚĆ", wywolania: baza.w, trojkaty: baza.t }];
        // grupy > 25% trójkątów rozbijane głębiej (do 3 poziomów: stadion → trybuny → sektory), nazwa ze ścieżką
        const zejdz = (rodzic: THREE.Object3D, sciezka: string, poziom: number) => { for (const o of rodzic.children) { if (!o.visible) continue; o.visible = false; const w = raz(); o.visible = true; const nazwa = `${sciezka}${o.name || (o as THREE.Mesh).geometry?.type || o.type}#${rodzic.children.indexOf(o)}`;
          const im = o as THREE.InstancedMesh, mm = (o as THREE.Mesh).material as THREE.Material | undefined, gg = (o as THREE.Mesh).geometry;
          const opis = [im.isInstancedMesh ? `inst×${im.count}` : "", mm?.type ?? "", gg ? `${gg.index ? gg.index.count / 3 : (gg.attributes.position?.count ?? 0) / 3}tr` : "", Object.keys(o.userData).slice(0, 3).join("/"), o.castShadow ? "cień" : ""].filter(Boolean).join(" ");
          const dt = baza.t - w.t; if (baza.w - w.w > 0 || dt > 0) wyn.push({ nazwa: `${nazwa} [${opis}]`, wywolania: baza.w - w.w, trojkaty: dt });
          if (poziom < 3 && dt > baza.t * 0.25 && o.children.length) zejdz(o, nazwa + " › ", poziom + 1); } };
        zejdz(scena, "", 1);
        return wyn.sort((a, b) => b.trojkaty - a.trojkaty).slice(0, 40); },
      stanPowtorki: () => ({ trwa: powtorka > 0, ujecie: ujI, kamera: ujPowt[ujI]?.kam ?? (powtorka > 0 ? "bramka" : ""), postep: powtT1 > powtT0 ? +((powtT - powtT0) / (powtT1 - powtT0)).toFixed(3) : 0 }),
      animacja: () => { const out: number[][] = []; const v3 = new THREE.Vector3(); // próbka animacji (łatka 1.7): pozycja, kąt ciała, stopy w świecie, odległość od kamery
        for (const u of ukladCache) { const x = postacie.get(u.id); const k = x?.rig?.kosci; if (!x || !x.g.visible || !k?.foot_l || !k.foot_r) continue;
          const l = k.foot_l.getWorldPosition(v3).toArray(), r = k.foot_r.getWorldPosition(v3).toArray(), bl = x.rig?.korzen.getObjectByName("ball_l"), br = x.rig?.korzen.getObjectByName("ball_r");
          const pl = bl ? bl.getWorldPosition(v3).toArray() : l, pp = br ? br.getWorldPosition(v3).toArray() : r; // + przodostopie (punkt podparcia przy odbiciu) — miara poślizgu w podporze
          out.push([x.g.position.x, x.g.position.z, x.g.rotation.y, ...l, ...r, x.g.position.distanceTo(cam.position), ...pl, ...pp, x.rig?.klatkaNr ?? 0].map((v) => +v.toFixed(4))); } // + licznik rysowań szkieletu (poza kadrem szkielet stoi — bez oceny)
        return { t: czas, p: out }; },
      sledzenie: { // wspólny moduł obu karier (ruch3d/sledzenie) — test trybów: menedżer (nikt nie śledzony) / zawodnik (śledzony + cel od gracza)
        zawodnicy: () => ukladCache.filter((u) => !u.br && postacie.get(u.id)?.g.visible).map((u) => u.id),
        ustaw: (id: string | null) => ustawSledzonego(id), steruj: (id: string, x: number | null, z = 0) => sterowanieZewnetrzne(id, x == null ? null : { x, z }),
        stan: (id: string) => { const q = stanZawodnika(id), p0 = postacie.get(id); return q ? { x: q.x, z: q.z, v: Math.hypot(q.ruch.vx, q.ruch.vz), kat: q.ruch.kat, priorytet: !!p0?.rig?.priorytet, kamera: [cam.position.x, cam.position.z], cel: [celKamery.x, celKamery.z] } : null; } },
      ruch: () => ({ t: czas, p: [...postacie.values()].map((x) => [+x.g.position.x.toFixed(3), +x.g.position.z.toFixed(3)] as [number, number]), k: cam.position.toArray().map((v) => +v.toFixed(3)) as [number, number, number] }),
      otoczenie: { stan: () => ({ plan: otoP, dl: DL, szer: SZ, log: rezTryb.log.slice(-40) }), wymus: (typ: string) => { if (typ === "zmiana") { const nr = (sd: "dom" | "gosc", i: number) => String(s.zawodnicy[m[sd].lawka[i] ?? m[sd].naBoisku[i]]?.numer ?? ""); kolejkaTab.push(() => rysujTab("9", nr("dom", 0))); if (!techniczny.g.visible) pokazTabR("dom", "9", nr("dom", 0)); return; } if (typ === "rozgrzewka") { rozgWymus = true; return; } if (typ === "raca") { racaM.start(DL / 2 - 12, -SZ / 2 + 4); return; } if (typ === "gol") { radoscTrenera = "dom"; radoscT = 4; } rezTryb.wymus(typ); } },
      murawa: () => wmM, murawaTest: (wzor: string, logo: boolean) => { for (const mm of materialyMurawy) ustawMurawe(mm, { wzor: wzor as never, logo, pasy: 12 }); return true; },
      cieszynka: (typ: number, wariant = "brak", sledz = false) => { if (celebracja > 0 || powtorka > 0) return null; const id = [...m.dom.naBoisku].reverse().find((x) => s.zawodnicy[x]?.poz !== "BR" && postacie.get(x)); if (!id) return null;
        strzelec = id; golSd = "dom"; planC = { typ: Math.max(0, Math.min(6, typ)) as PlanCieszynki["typ"], wariant: wariant as PlanCieszynki["wariant"], koledzy: typ !== 6 }; cieszynka = planC.typ; celebracja = 4.2; celebrT = 0; cieszTest = true;
        const sc = postacie.get(id)!; sc.g.position.set(DL / 2 - 9, 0, (Math.random() - 0.5) * 8); if (sledz) ustawSledzonego(id); /* kamera zawodnika na strzelcu (klatki.mjs --cieszynka) */ return s.zawodnicy[id]?.nazwisko ?? id; } });
    ulepszObraz({ renderer, scena, kamera: cam, composer }, { kontakt: true });
    { const krazki: THREE.Mesh[] = []; // dawne krążki cieni pod postaciami z modelem (szkielet) — zastąpione cieniami kontaktowymi
      scena.traverse((o) => { const c = o as THREE.Mesh; const P = (c.geometry as THREE.CircleGeometry | undefined)?.parameters; if (c.isMesh && c.geometry?.type === "CircleGeometry" && P?.radius === 0.42 && (c.material as THREE.MeshBasicMaterial).color?.getHex() === 0) krazki.push(c); });
      for (const c of krazki) { let szk = false; c.parent?.traverse((x) => { if ((x as THREE.SkinnedMesh).isSkinnedMesh) szk = true; }); if (szk) c.visible = false; } }
    const ustawJakosc = () => {
      // generator profilu LOD (realizm3d/profilLod): gęstość aktualizacji szkieletów, limit 30 kl./s na telefonie, progi auto-jakości
      lod = profilLod({ telefon, lekka: !!ust.lekka, jakosc, wymuszona: studio?.jakosc != null });
      ustawOszczednosc(lod.oszczednosc); limit30 = lod.limit30;
      if (cienie4) cienie4.visible = jakosc >= 2;
      const pr = Math.min(window.devicePixelRatio || 1, ust.lekka ? 1.25 : 2) * (jakosc >= 2 ? 1 : jakosc === 1 ? 0.8 : 0.66);
      renderer.setPixelRatio(Math.max(1, pr)); composer.setPixelRatio(Math.max(1, pr)); composer.setSize(W(), H()); // nigdy poniżej 1 — „kwadratowy” obraz; najpierw wyłączane są efekty
      bloom.enabled = jakosc >= 2 && (ust.noc || wieczor);
      renderer.shadowMap.enabled = !ust.lekka && jakosc >= 1;
      // telefon, poziom ≤ 1: trybuny i otoczenie nie rzucają cienia (każda trybuna ~100 tys. trójkątów drugi raz w mapie cieni);
      // cień rzucają zawodnicy, sędziowie, bramki — to on „osadza” postacie na murawie. Poziom 2+: pełne cienie stadionu.
      if (telefon) { const bez = jakosc <= 1; if (!cienStadionu) { const lista: THREE.Mesh[] = []; stad.grupa.traverse((o) => { const mm = o as THREE.Mesh; if (mm.isMesh && mm.castShadow && (mm.geometry?.index?.count ?? mm.geometry?.attributes.position?.count ?? 0) > 6000) lista.push(mm); }); cienStadionu = lista; }
        for (const mm of cienStadionu) mm.castShadow = !bez; }
      for (const mm of materialyMurawy) ustawMurawe(mm, { proste: jakosc <= 1 }); // murawa PBR: przy niskim FPS jedna skala darni, mniej szumu
      opSt?.ustawJakosc(jakosc, !!ust.lekka); siatkaPelna = elementyWgJakosci(jakosc, !!ust.lekka).siatka === "pelna"; // łatka 1.11: oprawa stadionu i siatka wg poziomu
      if (!siatkaPelna) krokSiatek(stad.siatki, Infinity); // zejście na niski poziom w trakcie reakcji — siatka wraca do kształtu
      osw?.ustawJakosc(jakosc); obiektyw?.jakosc(jakosc); pogStudio?.ustawJakosc(jakosc); // obraz TV: mapa cieni 2048/1024, wiązki i mgła, rozmycie ruchu i krople
      obiektyw?.rozmiar(W() * renderer.getPixelRatio(), H() * renderer.getPixelRatio());
    };

    pogStudio?.podlaczWiatr(scena); // flagi kibiców i siatki bramek na wietrze (przed kompilacją shaderów)
    bloom.enabled = ust.noc || wieczor; // w dzień bloom prawie niewidoczny — szkoda pełnego łańcucha mip
    if (tvObraz || studio?.jakosc != null) ustawJakosc(); // poziom startowy (telefon 2 / studio) + efekty obrazu TV wg poziomu
    const wersjaRef = { current: wersja };
    (sterowanie.current as any).wersjaRef = wersjaRef;
    if (ust.lekka) uproscMaterialy(scena); // sędziowie, ławki itd.
    // shadery kompilowane w tle (bez zamrażania ekranu przy otwieraniu meczu)
    const r2 = renderer as THREE.WebGLRenderer & { compileAsync?: (s: THREE.Object3D, c: THREE.Camera) => Promise<unknown> };
    let anul = false; const go = () => { if (!anul) raf = requestAnimationFrame(petla); };
    { let ruszyl = false; const raz = () => { if (!ruszyl) { ruszyl = true; go(); } };
      timery.push(setTimeout(raz, 2000)); // iPhone: gdy kompilacja w tle się nie kończy — startujemy i tak (jak dawniej)
      try { if (r2.compileAsync) r2.compileAsync(scena, cam).then(raz, raz); else raz(); } catch { raz(); } }
    const resize = () => { const w = W(), h = H(); renderer.setSize(w, h); composer.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); obiektyw?.rozmiar(w * renderer.getPixelRatio(), h * renderer.getPixelRatio()); };
    // zmiana rozmiaru kontenera (obrót iPhone'a w PWA, pasek przewijania, przejście z widoku 2D) — nie tylko okna
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => resize()) : null; ro?.observe(el);
    window.addEventListener("resize", resize); timery.push(setTimeout(resize, 50));
    gwizdek(false, 1);
    if (m.min === 0 && !m.koniec && wyjscie <= 0) timery.push(setTimeout(() => nadajZdarzenie3D({ typ: "gwizdek", rodzaj: "start" }), 600)); // bez wyjścia drużyn (studio, wznowienie od 0')
    const odpDzwiek = podlaczDzwiek3D({ derby: !!ust.derby }); // łatka 1.8: dźwięk boiska i trybun ze zdarzeń 3D
    return () => { wyczyscSledzenie(); odpDzwiek();
      anul = true; cancelAnimationFrame(raf); wstrzTex?.dispose(); wstrzZnaki.forEach((sp) => sp.material.dispose()); window.removeEventListener("resize", resize); ro?.disconnect(); obs?.disconnect();
      timery.forEach(clearTimeout);
      cv.removeEventListener("pointerdown", pDol); cv.removeEventListener("pointermove", pRuch); cv.removeEventListener("pointerup", pGora); cv.removeEventListener("pointercancel", pGora);
      cv.removeEventListener("webglcontextlost", strataKontekstu);
      sterowanie.current = null; if (typeof window !== "undefined" && (window as any).__mecz3d?.m === m) delete (window as any).__mecz3d;
      ustawOszczednosc(0); ustawWymiaryBoiska(); linieSp.zwolnij(); // inne sceny (menu, szatnia, treningi) — boisko 105×68
      zwolnijWidok(renderer, scena, composer); // geometrie, materiały, tekstury, render targety efektów + forceContextLoss (limit kontekstów iOS)
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m, model, proba]);
  // nowa minuta z silnika → nowa sekwencja
  useEffect(() => { const w = (sterowanie.current as any)?.wersjaRef; if (w) w.current = wersja; }, [wersja]);
  useEffect(() => { sterowanie.current?.stroje?.(stroje); }, [stroje]);
  // łatka 1.8: komentarz zsynchronizowany ze zdarzeniami 3D (napisy domyślnie, głos z ustawień) — nakładka nad płótnem
  const kdK = s.kluby[m.dom.klubId];
  const opcjeKom = useMemo(() => ({ widzow: ust.pusto ? 0 : ust.widzowie ?? 0, pojemnosc: Math.max(1, kdK?.pojemnosc ?? 1000), derby: (() => { try { return /derb/i.test(String(jestDerby(s, m.dom.klubId, m.gosc.klubId) ?? "")); } catch { return false; } })(), uefa: /^Liga (Mistrzów|Europy|Konferencji)/.test(m.puchar?.nazwa ?? "") }), [m]);
  return (
    <View style={{ width: "100%", aspectRatio: 16 / 10, backgroundColor: "#0b1226", borderRadius: 10, overflow: "hidden" }}>
      <View ref={host} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0 }} />
      <NapisyKomentarza s={s} m={m} o={opcjeKom} wlaczony={spikerWl && !powtorkaAkcji} />
    </View>
  );
}
