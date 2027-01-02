// Piłkarz 3D z Blendera (MakeHuman/MPFB, CC0): szkielet + animacje (trucht, sprint, stoi, strzał, podanie, główka, wślizg,
// cieszynka, parada, leżenie, wyrzut z autu). Jedna siatka współdzielona przez wszystkich — każdy zawodnik dostaje własne
// materiały (barwy stroju, wzór pasy/rękawy, karnacja, włosy) i numer z nazwiskiem na plecach.
// Postać 4K: ok. 76 tys. trójkątów z bliska, dwa lżejsze plany z daleka (limity: parytet 167); cienie tylko w pełnej grafice.
import { pora, oddechKroku, poraP, miejsce } from "../mecz2/silnik/obraz/szybkieWczytanie";
const kL0_ = miejsce(), kL1_ = miejsce(), kL2_ = miejsce(), kL3_ = miejsce(), kL4_ = miejsce(), kL5_ = miejsce(), kL6_ = miejsce(), kL7_ = miejsce(), kL8_ = miejsce(), kL9_ = miejsce(), kL10_ = miejsce(), kL11_ = miejsce(), kL12_ = miejsce(), kL13_ = miejsce(), kL14_ = miejsce(), kL15_ = miejsce(), kL16_ = miejsce(), kL17_ = miejsce(), kL18_ = miejsce(), kL19_ = miejsce(), kL20_ = miejsce(), kL21_ = miejsce(), kL22_ = miejsce(), kL23_ = miejsce(), kL24_ = miejsce(), kL25_ = miejsce(), kL26_ = miejsce(), kL27_ = miejsce(), kL28_ = miejsce(), kL29_ = miejsce(), kL30_ = miejsce(), kL31_ = miejsce(), kL32_ = miejsce(), kL33_ = miejsce(), kL34_ = miejsce(), kL35_ = miejsce(), kL36_ = miejsce(), kL37_ = miejsce(), kL38_ = miejsce(), kL39_ = miejsce(), kL40_ = miejsce(), kL41_ = miejsce(), kL42_ = miejsce(), kL43_ = miejsce(), kL44_ = miejsce(), kL45_ = miejsce(), kL46_ = miejsce(), kL47_ = miejsce();
import { proporcjeZWygladu } from "../../engine/wygladOsoby";
import { nacieciaGetrow } from "./akcesoria3d";
import { dodatekTSL, oznaczTSL } from "./renderer/zgodnosc"; // P16: porty TSL postaci (WebGPU)
import { KOLNIERZ3D_GLSL, UNIFORMY_KOLNIERZA_GLSL, parametryKolnierza3d } from "./kolnierz3d";
import { halowkiOsoby, butySportoweOsoby } from "../../engine/generatorKorkow";
import * as THREE from "three";
import { klonMaterialu } from "./klonMaterialu";
import { GLSL_TWARZ_LOD, mapaTwarzyLod, type MapaTwarzyLod } from "./twarzMeczu/wypiekTwarzy";
import { zageszczSkoreKolana, zageszczSkoreKolanaKroki } from "./skoraKolana";
import { gladkiStrojKroki } from "./strojGladki4k";
import { przebudujButyKroki } from "./korki3d";
void przebudujButy;
import { przygotujKoszulkeKroki } from "./koszulkaHD";
import { krokMapySkory } from "./postac4k/skora4k";
import { odchudzModel, oddajPlik, oddech, poKolei } from "../mecz2/silnik/obraz/szybkieWczytanie";
import { nowyRuchStroju, ruchStroju } from "../mecz2/silnik/obraz/ruchStroju";
import { getrZeSkory, getrZeSkoryKroki, skarpetaPodGetrem } from "./getrZeSkory";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import { PILKARZ_GLB } from "./modelPilkarza";
import { mniejszaSkora, obrazNazwy } from "./sredniPamiec";
import { zeraWPostaci } from "../jakosc4k/morfyBezBuforow";
import { dopasujKrojStroju, KROJ_SPODENEK } from "./krojStroju";
import { CYWIL_GLB } from "./zasoby/cywil";
import { nalozTkanineCywilna, tkaninaDlaRoli } from "./zasoby/tkaninyCywilne";
import { nalozTkanine } from "./zasoby/tkaniny";
import { dodajKolnierzSzyi, dodajKolnierzSzyiKroki } from "./kolnierzSzyja3d"; // 2.1.18
import { kolnierzWidoczny, materialKolnierzaButa, materialSznurowek, sznurowkiWidoczne, kolorSznurowek } from "./postac4k/buty4k";
import { nalozMikrostruktureSkory, rozgrzejMapySkory } from "./postac4k/skora4k"; // 2.1.20 (sesja 5, E2): mikrostruktura skóry 4K // 2.1.20: postać 4K — dwa rodzaje korków
import { swiatloKarnacji, PAS_NOGI, PAS_RAK, SZORSTKOSC_SKORY, sredniaTekstury, sredniaTeksturySkory } from "./skoraJednolita"; // łatka 1.6: jedna skóra na całym ciele
import { wzorZPolem } from "./numerPlecow";
import { RZUT_KLATKI_VAR, RZUT_KLATKI_VERT } from "./rzutKlatki"; // 2.3.0: nadruk przypięty do klatki
import { szczegolyStrojuLod } from "./strojDaleki3d";
import { celBioder, celKieszeni, kciukNaBoku, maKieszenie, plaskoNaBiodrze } from "./receNaBiodrach";
import { celLawki, receRezerwowego, rozstawKolan, type ReceLawki } from "./receNaLawce"; import { receOdStroju } from "./receOdStroju"; // 2.2.0 (KB5): ręce poza strojem w każdej pozie
import { RZUT } from "./wzorStroju";
import { kodWzoru, WZOR_STROJU_GLSL } from "./wzorWShaderze";
import { PIERS_GLSL, uniformyPiersi, type PiersKoszulki } from "./piersKoszulki";
import { uriLogo } from "../logoSponsora"; // 1.6.3: znak partnera technicznego na koszulce sędziego
import type { SponsorzyStroju } from "../sponsorzyStroju";
const RZUT_K = RZUT.koszulka;
import { NADRUK_GLSL, nadrukNaSpodenkach, nowyNadruk, uniformyNadruku, type NadrukKoszulki } from "./nadrukKoszulki"; // 2.3.0: numer i nazwisko w tkaninie koszulki
import { nadrukiZawodnika } from "../../engine/kompletMeczowy/nadruki";
import { tekstKrojem } from "./krojNapisu"; // 2.1.10
import { krojRekawicOsoby } from "../../engine/generatorKorkow/akcesoria";
const KOD_KROJU_REKAWIC = { plaski: 1, negatyw: 2, rolowany: 3, hybryda: 4 } as const;
import { cechyWygladu, type KrojNapisu } from "../../engine/wygladDodatki";
import { haszDna, losDna, profilWygladu, type RolaOsoby } from "../../engine/dna";
import { budowaDo3D, nalozSylwetke, postawaSylwetki, type Sylwetka } from "./sylwetka3d";
import type { BudowaCiala } from "../../engine/budowa";
import { starzenieCiala, wiekDomyslny, wiekZRejestru } from "../../engine/generatorStarzenia"; // generator starzenia: postawa i chód z wiekiem
import { kolorButaLod, ksztaltButa, modelButa, plecionkaSznurowek } from "./korki4k";
import { podeszwaDomyslna } from "./podeszwy4k";
import { rDekoltu, yDekoltu, ksztaltLodOdziezy, maKolnierz, materialLodOdziezy, napisUbrania, ubierz4k, ubierz4kKroki, type OdziezOsoby } from "./odziez4k"; // grafika 4K
import { koloryButow, korkiDlaRoli, materialButa, materialyPodeszwy, przebudujButy, type RodzajKorkow } from "./korki3d"; // prawdziwe korki: cholewka, podeszwa z kołkami, getr na bucie
import { materialSkarpety, kolorSkarpety3d, skarpetyDomyslne, OBREB_GETRA_GLSL, OBREB_GETRA_VERT, FALDY_KOSTKI_CIEN, FALDY_KOSTKI_GLSL, FALDY_KOSTKI_NORMALNA, FALDY_KOSTKI_VERT, stopaPodGetrem } from "./skarpety3d"; // łatka 1.4: getry cięte nad kostką + skarpety antypoślizgowe
import { BRZEG_SPODENEK, LAJKRY_NAD_BRZEGIEM, GLSL_OPASKA_MASKA, uniformOpaski, hakKoszulki, hakNogawkiLod, ramieRekawa, type RamieRekawa, hakSpodenek, materialTermo, materialRekawic, ciecieLajkr, kolorLamowki, type BieliznaPostaci } from "./bielizna3d"; // łatka 1.6.2: brzegi rękawa/nogawki, termo, lajkry, golf
import { klipStudia, kontaktKlipu } from "./ruchStudio"; // studio ruchu (scripts/studio-ruchu): leniwie ładowane klipy z mocapu i modelu biomechanicznego
import { lustrzanyKlip, ustawSzkieletWzorcowy } from "./ruch3d/lustroKlipow";
import { cechyRigu, najlepszaChwila, wybierzWariant } from "./ruch3d/dopasowanieRuchu"; // łatka 1.7: dopasowanie ruchu przy wejściu w akcję i powrocie do biegu // łatka 1.7: lustrzane klipy (lewonożni) zamiast odbicia postaci
import { butyDaleko } from "./butyDaleko";
import { spodniePodKoszula } from "./spodniePodKoszula";
import { luznyStroj } from "./strojFaldy4k"; // grafika 4K: sylwetka stroju z symulacji tkaniny
import { brzegNogawkiOsoby, gladkiStroj, koszulkaNaUdzie, nogawkaOsoby, rownyDolKoszulki, spodenkiWPozie } from "./strojGladki4k"; // grafika 4K: strój bez rzeźby ciała, równy brzeg, długość nogawki osoby
import { poprawMorfyTwarzyKroki } from "./twarzMeczu/ksztaltTwarzy4k"; // grafika 4K: żuchwa, wargi i nos według miar ludzi
import { RABEK_KOSZULKI, rabekModelu } from "./rabekKoszulki";
import { plaskaKlatka } from "./klatkaKoszulki";
import { rowneWagi } from "./wagiKosci";
import { skoraUda } from "./skoraUda";
import { gladkiBark, gladkiBarkKroki } from "./wagiBarku";
void gladkiBark;
import { przygotujKoszulke } from "./koszulkaHD"; // 2.1.18: koszulka wysokopoligonowa (barki gładkie, Gra B)

let gltf: GLTF | null = null;
let gltfCywil: GLTF | null = null;
/** Oddech między krokami: następny krok w nowym zadaniu. */
const nowyTakt = () => new Promise<void>((r) => setTimeout(r, 0));
let ladowanie: Promise<boolean> | null = null;
((globalThis as { __poMeczu?: Set<() => void> }).__poMeczu ??= new Set()).add(() => { gltf = null; gltfCywil = null; ladowanie = null; });
(globalThis as { __wzorzec?: () => THREE.Object3D[] }).__wzorzec = () => [gltf, gltfCywil].flatMap((g) => (g ? [g.scene] : []));

export const modelGotowy = () => !!gltf;
/** Zapętlone klipy scen (szatnia, rozmowa, konferencja, prezentacja). */
const KLIPY_SCEN = ["mowi", "sluchaSiedzi", "siedziSmutny", "siedziRadosc", "rekeSkrzyz", "przyStole", "mowiPrzyStole", "podpis", "trzymaSzal", "siedziRekeSkrzyz"];
/** Wysokość siedziska (pod pośladkami) w klipach siedzących i blatu w „przyStole” — dla postaci o skali 1 (mnożyć przez g.scale.y). */
export const WYS_SIEDZISKA = 0.43, WYS_BLATU = 0.76;
/** Oba modele (piłkarz + cywil) gotowe — sceny z trenerem, prezesem, dziennikarzami. */
export const modeleGotowe = () => !!gltf && !!gltfCywil;
/** Wczytuje piłkarza i cywila (cywil dochodzi chwilę po piłkarzu). */
export function ladujModele(): Promise<boolean> {
  return ladujModelPilkarza().then((ok) => ok && new Promise<boolean>((r) => {
    const t0 = Date.now(); const czekaj = () => { if (gltfCywil) r(true); else if (Date.now() - t0 > 20000) r(false); else setTimeout(czekaj, 40); }; czekaj();
  }));
}
/** Mecz nie rusza bez modeli: na wolnym telefonie przygotowanie trwa dłużej niż dawne 6 s i pierwsi zawodnicy powstawali z prostych brył.
 *  Poddaje się dopiero, gdy model naprawdę nie daje się wczytać (180 nieudanych prób, ok. 45 s) albo po 3 minutach. */
export async function modeleNaMecz(anul: () => boolean): Promise<void> {
  const t0 = performance.now(); let nieudane = 0;
  while (!modeleGotowe() && !anul() && performance.now() - t0 < 180000) {
    if (!(await ladujModele().catch(() => false)) && !modeleGotowe() && ++nieudane >= 180) return;
    if (!modeleGotowe()) await new Promise((r) => setTimeout(r, 250));
  }
}
/** Kość rigu po nazwie (hand_r, head, spine_03…). */
export function koscRig(r: Rig | undefined, nazwa: string): THREE.Object3D | undefined { return r?.korzen.getObjectByName(nazwa) ?? undefined; }
/** Przyczepia rekwizyt do kości. `ob.position` podane w układzie postaci (g) w pozie spoczynkowej modelu (A-poza, przodem do +Z) —
 *  wołać zaraz po stworzeniu postaci, zanim mikser ją wyrenderuje. */
export function przyczep(g: THREE.Object3D, r: Rig | undefined, nazwa: string, ob: THREE.Object3D): boolean {
  const k = koscRig(r, nazwa); if (!k) return false;
  g.add(ob); g.updateMatrixWorld(true); k.attach(ob); return true;
}

/** Klipy bez kanałów skali i bez stałych przesunięć kości (zostaje ruch Root/pelvis): skala kości z nasionka osoby
 *  (proporcje ciała) przestaje być nadpisywana przez mikser, a mikser liczy ~3× mniej ścieżek (CPU na iPhonie). */
function przytnijKlipy(g: GLTF) {
  for (const c of g.animations) c.tracks = c.tracks.filter((t) => !t.name.endsWith(".scale") && (!t.name.endsWith(".position") || /^(Root|pelvis)\./.test(t.name)));
}

/** Model cywila (kurtka) miał własną pozę „stoi” z rozkraczonymi nogami (uda w pozie A) i ugiętymi kolanami — sylwetka
 *  pochylona do przodu — i sztywny dawny trucht. Szkielet, poza spoczynkowa i wiązanie skóry są te same co u piłkarza,
 *  więc cywil (kibic, ochrona, policja, trener) stoi i biega klipami lokomocji piłkarza (z nimi ta sama logika faz kroku). */
function zastapRuchCywila(c: GLTF, p: GLTF) {
  for (const n of [...LOKO, "przyspieszenie", "hamowanie"]) {
    const st = p.animations.find((a) => a.name === n); if (!st) continue;
    const i = c.animations.findIndex((a) => a.name === n);
    if (i >= 0) c.animations[i] = st.clone(); else c.animations.push(st.clone());
  }
}

/** Wczytuje model raz na całą grę (base64 w paczce — działa offline i w aplikacji PWA). */
export function ladujModelPilkarza(): Promise<boolean> {
  if (gltf) return Promise.resolve(true);
  if (ladowanie) return ladowanie;
  ladowanie = new Promise<boolean>((ok) => {
    try {
      const bin = atob(PILKARZ_GLB); const buf = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
      new GLTFLoader().parse(buf.buffer, "", (g) => {
        void (async () => { try { // 2.2.0 (WY2): każdy krok w osobnym zadaniu (kolejność i wynik bez zmian) — dotąd jedno zadanie ~3 s na telefonie w tle Klubu
        const krok = async (f: (s: THREE.Object3D) => void) => { try { f(g.scene); } catch { /* ten element modelu zostaje jak w pliku */ } await nowyTakt(); };
        przytnijKlipy(g); ustawSzkieletWzorcowy(g.scene); await nowyTakt();
        try { await poprawMorfyTwarzyKroki(g.scene); } catch { /* ten element modelu zostaje jak w pliku */ } await nowyTakt(); try { await poKolei(() => przebudujButyKroki(g.scene)); } catch { /* dawne buty */ } await nowyTakt();
        dopasujKrojStroju(g.scene); await nowyTakt(); // 2.1.11: współczesna długość spodenek (krojStroju)
        await krok(luznyStroj); try { await poKolei(() => gladkiStrojKroki(g.scene)); } catch { /* strój z rzeźbą ciała jak dotąd */ } await nowyTakt(); await krok(plaskaKlatka); await krok(skoraUda);
        await poKolei(() => przygotujKoszulkeKroki(g.scene)); await nowyTakt();
        try { await poKolei(() => gladkiBarkKroki(g.scene)); } catch { /* wagi barku jak w pliku */ } await nowyTakt(); await krok(rownyDolKoszulki); await krok(rabekModelu); await krok(rowneWagi); await krok(zeraWPostaci); (g as { parser?: unknown }).parser = undefined; // 2.3.0: puste kształty na wspólnych zerach (46 MB) i plik modelu (7 MB) nie leżą w pamięci
        try { await poKolei(() => zageszczSkoreKolanaKroki(g.scene)); while (!krokMapySkory(24)) await oddech(); } catch { /* policzy się przy pierwszej postaci */ }
        await mniejszaSkora(g.scene); gltf = g; oddajPlik(g); odchudzModel(g.scene); ok(true);
        try { const b2 = atob(CYWIL_GLB); const u2 = new Uint8Array(b2.length); for (let i = 0; i < b2.length; i++) u2[i] = b2.charCodeAt(i); new GLTFLoader().parse(u2.buffer, "", (c) => { przytnijKlipy(c); zastapRuchCywila(c, g); zeraWPostaci(c.scene); gltfCywil = c; oddajPlik(c); void mniejszaSkora(c.scene); }, () => undefined); } catch { /* bez cywila — postacie w strojach */ }
        } catch { ok(false); } })();
      }, () => ok(false));
    } catch { ok(false); }
  });
  void ladowanie.then((ok) => { if (!ok) ladowanie = null; }); // 2.3.0: nieudane wczytanie nie zostaje na całą sesję — następna próba zaczyna od nowa
  return ladowanie;
}

/** Rozgrzanie pamięci podręcznych pierwszej postaci 4K w bezczynności, po wczytaniu modelu w tle: mikrostruktura skóry (kafel
 *  1024², ~0,5 s) i siatka kołnierza 3D na wspólnej geometrii koszulki HD (~1 s) — liczone raz na sesję, dotąd przy pierwszym
 *  otwarciu widoku 360° / pierwszej postaci. Tylko pamięć CPU (tekstury trafiają do GPU dopiero przy rysowaniu postaci). */
function rozgrzejPostac(): void {
  // 2.1.23 (pomiar S2): tylko mikrostruktura skóry, w kawałkach ≤ 40 ms (bit w bit to samo co mapySkory). Kołnierz 3D (~2,9 s
  // jednym zadaniem na słabym telefonie) NIE jest rozgrzewany — liczy się jak w 2.1.22, przy pierwszej postaci.
  if (!gltf) return;
  rozgrzejMapySkory(40);
}
if (typeof window !== "undefined") setTimeout(() => { void ladujModelPilkarza(); }, 2500); // wczytanie w tle po starcie gry (jak 2.1.22 — bez rozgrzewania)
let rozgrzane = false;
/** 2.1.23 (pomiar S2, SE2 ×4): rozgrzanie skóry i kołnierza NIE w menu ani przy starcie kariery — dwa nieprzerywalne zadania
 *  ~1,9 s i ~2,9 s opóźniały „Kontynuuj” z 1,6 s do 10,5 s. Woła je dopiero ekran zawodnika (ProfilZawodnika), raz na sesję,
 *  w bezczynności, po wczytaniu modelu. Wynik ten sam (te same funkcje i pamięci podręczne co przy pierwszej postaci). */
export function rozgrzejPostacNaEkranie(): void {
  if (rozgrzane || typeof window === "undefined") return;
  rozgrzane = true;
  void ladujModelPilkarza().then((ok) => { if (ok) rozgrzejPostac(); });
}

export interface Rig {
  korzen: THREE.Object3D; mixer: THREE.AnimationMixer; akcje: Record<string, THREE.AnimationAction>;
  jednorazowa?: string; lustro: boolean;
  /** Gesty rąk (wskazanie / podniesienie ręki): kierunek ramienia w układzie postaci, nakładany na klip po animacji.
   *  Ustawiane co klatkę przez scenę (gest()); zdejmowane przed kolejną aktualizacją miksera — nie kumulują się. */
  cele?: { r?: THREE.Vector3; l?: THREE.Vector3; wr?: number; wl?: number; rp?: THREE.Vector3; lp?: THREE.Vector3 };
  /** Tempo animacji względem czasu rzeczywistego (zwolnione tempo powtórki, prędkość odtwarzania meczu). */
  skalaCzasu?: number;
  g?: THREE.Object3D; dtZal?: number; klatkaNr?: number;
  kosci: Record<string, THREE.Bone | undefined>; ost: number;
  /** but pary: układ kołków podeszwy (żywa nawierzchnia: odciski na murawie); null — boso */ but?: { model: import("../../engine/generatorKorkow/podeszwaModelu").ModelPodeszwy } | null;
  /** hak sceny po przeliczeniu miksera w tej klatce (sesja 4: korekta rąk względem stroju — mecz3d/ruch/korektaRak) */
  poMikserze?: (r: Rig) => void;
  tempo: number; // własny rytm kroku postaci (0,9–1,12)
  /** ramiona w staniu: oś przywodzenia do tułowia w układzie kości (ruchWtorny) */ przyCiele?: [THREE.Object3D, THREE.Vector3][]; /** kąt tego odwiedzenia [rad] */ wStaniu?: number;
  postawa: [THREE.Object3D, THREE.Quaternion][]; // własna maniera: pochylenie, głowa, ręce, stopy (lokalne korekty kości)
  /** Indywidualny styl osoby (postura + mechanika ruchu) — z hasza osoby, ten sam w każdej scenie. */
  styl?: StylOsoby;
  /** Kości modyfikowane po mikserze i ich wartości z miksera (przywracane przed kolejną aktualizacją — korekty się nie kumulują). */
  /** luźne stanie (trener, steward, medyk): położenie miednicy z miksera i policzona poprawka dla dalekich postaci */ zapMied?: THREE.Vector3; luz?: { dp: THREE.Vector3; q: [THREE.Object3D, THREE.Quaternion][] };
  zapK?: THREE.Object3D[]; zapQ?: THREE.Quaternion[]; bind?: Map<THREE.Object3D, THREE.Quaternion>;
  /** 2.1.26 [postac] G39: dłonie — kości palców (2 × 15), ich poza bind, wynik miksera z poprzedniej klatki i parametry osoby z DNA */ dlonie?: DlonieRig;
  /** Gesty sceny na tę klatkę: dodatkowe pochylenie tułowia (zmęczenie: ręce na kolanach), maniera w staniu (sceny ją włączają). */
  pochylenie?: number; maniera?: boolean; czasW?: number;
  /** Stałe ułożenie rąk w staniu (zdjęcie drużyny, sceny): ręce splecione za plecami / na biodrach — co klatkę, bez ponawiania przez scenę. */
  /** plan 9.6: rekwizyt trzymany oburącz (np. aparat) — punkty chwytu w układzie przedmiotu; dłonie dochodzą do nich co klatkę, gdy scena nie ustawia gestu */
  trzyma?: { ob: THREE.Object3D; r?: THREE.Vector3; l?: THREE.Vector3; /** ku czemu uchodzą łokcie (układ postaci) */ lokR: THREE.Vector3; lokL: THREE.Vector3 };
  rece?: "zaPlecami" | "biodra" | "luzno" | "kieszenie"; /** 2.2.0: w tej klatce dłonie leżą na biodrach — palce płasko (receNaBiodrach) */ naBiodrach?: boolean; /** kciuki do ułożenia na boku stroju po ułożeniu palców (receNaBiodrach.kciukNaBoku) */ kciukBok?: boolean; /** 2.2.0: siedzący rezerwowy — gdzie trzyma dłonie (receNaLawce) */ receLawki?: ReceLawki; /** spodenki ułożone jak w siadzie */ spodSiedzi?: boolean; /** o ile wyżej leżą dłonie siedzącego (m): grubość spodni dresowych */ receLawkiWyzej?: number;
  /** IK stóp: stopa na murawie trzymana w miejscu (bez ślizgania) w staniu i wolnym ruchu; ustawiane przez scenę meczu */
  /** materiały stroju (zmiana stroju bez przebudowy sceny) */ stroj?: { kosz: THREE.Material; spod?: THREE.Material; getry?: THREE.Material; /** skarpeta antypoślizgowa (getr cięty) */ skarpety?: THREE.Material; skarpetyWKolorGetra?: boolean; /** numer i nazwisko w tkaninie (nadrukKoszulki) */ nr?: { nadruk: NadrukKoszulki; nr: number; nazwisko?: string; kolor: string; kroj?: KrojNapisu; obwodka?: string | null; /** jednolite pole na wzorach (kolor) */ pole?: string | null } };
  stopyIK?: boolean; lockStopy?: { l: THREE.Vector3 | null; r: THREE.Vector3 | null }; blisko?: boolean; /** bieg tyłem (klip truchtu odtwarzany wstecz) */ wstecz?: boolean;
  /** Klipy z generatora ruchu (scripts/silnik): faza kroku z przebytej drogi (bez ślizgania przy niskim FPS), wspólna dla chodu/truchtu/sprintu. */
  gen?: boolean; faza?: number; vAkt?: number; Lkroku?: number;
  /** Zmęczenie 0..1 (scena: kondycja + minuta) — miesza klipy „@zmeczony” (cięższy krok). */ zmeczenie?: number; /** zmęczenie widoczne tylko na twarzy (pot, zadyszka, rumieniec) — scena meczu z minuty i ciała; bez wpływu na ruch */ zmeczenieTwarzy?: number;
  /** stan pomocniczy lokomocji: poprzednia pozycja/obrót/prędkość, wygładzone wagi kroku bocznego, biegu łukiem, postawy bramkarza, automatyczny start/hamowanie */
  pozPop?: THREE.Vector3; rotPop?: number; vPop?: number; wBok?: number; wLuk?: number; wGk?: number; auto?: { n: string; t: number; dl: number };
  /** ograniczenie prędkości kątowej korekt po mikserze (gesty, IK, postawa) — bez skoków kości */ korPrev?: THREE.Quaternion[];
  /** LOD: części postaci (siatki) i stan „daleko” */ czesci?: THREE.Mesh[]; lodDal?: boolean; /** koszulka HD (blisko kamery) */ lodHD?: boolean;
  /** Ruch wtórny (studio obrazu): wysiłek 0..1 (średnia prędkości z ~10 s), faza oddechu, licznik wydechów (para z ust),
   *  falowanie koszulki (x — czas, y — amplituda [m]) jako uniform shadera. */
  /** Sylwetka z budowy ciała (sylwetka3d.ts): skala, bezwładność (ciężsi wolniej ruszają), wyskok do główki. */ syl?: Sylwetka;
  wysilek?: number; oddechF?: number; wydechy?: number; pozOdd?: THREE.Vector3; vOdd?: number; falowanie?: { value: THREE.Vector2 };
  /** Silnik ruchu 1.7: punkt, na który patrzy głowa (zwykle pozycja piłki — referencja, bez kopiowania), wygładzone kąty
   *  spojrzenia, waga, kierunek „twarzy” w układzie kości głowy; wagi biegu tyłem i kroków w miejscu przy obrocie; bardzo blisko kamery (IK stóp na telefonie). */
  patrz?: THREE.Vector3; glY?: number; glP?: number; wPatrz?: number;
  /** 2.1.20 (pkt 37): skanowanie boiska — waga spojrzenia przez ramię (0..1; oczy idą z głową), licznik, kąt, numer spojrzenia */
  wSkan?: number; skanC?: number; skanCel?: number; skanYaw?: number; skanN?: number; przodGlowy?: THREE.Vector3; bokGlowy?: THREE.Vector3; wTyl?: number; wObr?: number; bardzoBlisko?: boolean; /** przesunięcie fazy LOD */ lodOff?: number; /** śledzony zawodnik (ruch3d/sledzenie): pełna jakość animacji bez względu na odległość */ priorytet?: boolean;
  /** Warstwa górna (łatka 1.7): poza górnej połowy ciała na tę klatkę (np. "radosc" — cieszynka w biegu), klip warstwy i jej waga */
  gornaPoza?: string; gornaKlip?: string; gornaCel?: string; wGora?: number;
}

/** Hasz osoby (FNV-1a, bez znaku: `>>>`) — ten sam dla portretu i postaci 3D we wszystkich scenach. */
export const haszOsoby = (klucz: string): number => haszDna(klucz);
/** DNA trenera gracza (StanGry.trenerDna) — zapamiętywane przez sceny ze stanem gry, używane przez sceny bez niego. */
let dnaTreneraGracza: number | undefined;
export function ustawDnaTrenera(dna: number | undefined) { if (dna != null) dnaTreneraGracza = dna; }
/** Budowa ciała trenera gracza (engine/budowaGra: budowaTreneraGracza) — jak DNA: zapamiętana przez sceny ze stanem gry. */
let budowaTreneraGracza: BudowaCiala | undefined;
export function ustawBudoweTrenera(b: BudowaCiala | undefined) { if (b) budowaTreneraGracza = b; }
/** Postura i mechanika ruchu osoby: ciągłe parametry z hasza (praktycznie żadne dwie osoby nie są takie same). Zakresy dobrane tak, by nie wykręcać ciał. */
export interface StylOsoby {
  wz: number; bud: number; nogi: number; tulowY: number; barki: number; tusza: number; glowa: number; rece: number; // proporcje
  pochyl: number; garb: number; glowaX: number; glowaY: number; glowaZ: number; stopy: number; // postawa
  tempo: number; krok: number; wymach: number; bioda: number; skretBarkow: number; podskok: number; pochylBieg: number; // ruch
  przestep: number; rozgl: number; faza: number; gesty: number; maniera: 0 | 1 | 2 | 3; lewonozny: boolean; cieszynka: number;
  getry: number; telefon: boolean; kartkaWprzod: number; rytual: number; reakcja: number;
  /** generator starzenia: domieszka cięższego chodu (klipy @zmeczony) u starszych osób 0..0.7 */ ciezkosc?: number;
}
/** Styl osoby z jej DNA (engine/dna.ts → profilWygladu): te same parametry postury, ruchu i zwyczajów w każdej scenie.
 *  Pola, których profil nie ma (proporcje tułowia/głowy, rozglądanie, telefon…), z dodatkowego strumienia tego samego DNA. */
export function stylZDna(dna: number, rola: RolaOsoby = "zawodnik", wiek?: number): StylOsoby {
  const p = profilWygladu(dna, rola), x = stylOsoby(dna), r = losDna((dna ^ 0x5bd1e995) >>> 0);
  const bud = Math.max(0.88, Math.min(1.14, p.postura.budowa));
  const st = stylZDnaBez(p, x, r, bud);
  if (wiek == null) return st;
  // generator starzenia: kifoza, głowa do przodu, krótszy i wolniejszy krok, mniejszy wymach rąk (czynni sportowcy praktycznie bez zmian)
  const a = starzenieCiala(dna, wiek, { rola, plec: p.plec });
  return { ...st, garb: st.garb + a.garb, pochyl: st.pochyl + a.pochylenie, glowaX: st.glowaX + a.glowa, tempo: st.tempo * a.tempo, krok: 1 + (st.krok - 1) * a.krok - (1 - a.krok) * 0.5,
    wymach: st.wymach * a.wymach, podskok: st.podskok * a.podskok, ciezkosc: a.ciezkosc };
}
function stylZDnaBez(p: ReturnType<typeof profilWygladu>, x: StylOsoby, r: () => number, bud: number): StylOsoby {
  return { ...x,
    wz: p.postura.wzrost, bud, nogi: p.postura.nogi, barki: p.postura.barki, tusza: Math.max(0.94, Math.min(1.2, 0.94 + (p.postura.budowa - 0.88) * 0.6)),
    pochyl: p.postura.pochylenie, garb: p.postura.garb, glowaX: p.postura.glowa, stopy: (p.postura.rozstaw - 1) * 0.35,
    tempo: p.ruch.tempo * p.ruch.kadencja, krok: 1 + (p.ruch.krok - 1) * 1.4, wymach: p.ruch.rece, bioda: 0.03 * p.ruch.biodra, skretBarkow: 0.055 * p.ruch.barki,
    podskok: 0.03 * p.ruch.podskok, pochylBieg: 0.08 * p.ruch.pochylenieBieg, przestep: p.ruch.nerwowosc, lewonozny: p.ruch.lewonozny,
    cieszynka: p.zwyczaje.cieszynka % 6, rytual: p.zwyczaje.rytual, reakcja: p.zwyczaje.reakcja, maniera: (p.zwyczaje.stanie % 4) as 0 | 1 | 2 | 3,
    getry: p.zwyczaje.getry ? 0.36 + r() * 0.11 : 9 };
}
export function stylOsoby(h0: number): StylOsoby {
  let h = (h0 ^ 0x9e3779b9) >>> 0;
  const l = (a: number, b: number) => { h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489917) >>> 0; h = (h ^ (h >>> 16)) >>> 0; return a + (h / 4294967296) * (b - a); };
  return {
    wz: l(0.92, 1.08), bud: l(0.91, 1.1), nogi: l(0.95, 1.06), tulowY: l(0.96, 1.05), barki: l(0.92, 1.1), tusza: l(0.94, 1.16), glowa: l(0.94, 1.06), rece: l(0.95, 1.06),
    pochyl: l(-0.05, 0.08), garb: l(-0.02, 0.1), glowaX: l(-0.08, 0.08), glowaY: l(-0.05, 0.05), glowaZ: l(-0.04, 0.04), stopy: l(-0.09, 0.09),
    tempo: l(0.88, 1.14), krok: l(0.86, 1.14), wymach: l(0.72, 1.3), bioda: l(0, 0.05), skretBarkow: l(0, 0.09), podskok: l(0, 0.06), pochylBieg: l(0, 0.13),
    przestep: l(0, 1), rozgl: l(0.02, 0.16), faza: l(0, Math.PI * 2), gesty: l(0.1, 0.35), maniera: Math.floor(l(0, 4)) as 0 | 1 | 2 | 3, lewonozny: l(0, 1) < 0.22, cieszynka: Math.floor(l(0, 6)),
    getry: l(0, 1) < 0.3 ? l(0.36, 0.47) : 9, telefon: l(0, 1) < 0.25, kartkaWprzod: l(0, 0.45), rytual: Math.floor(l(0, 6)), reakcja: Math.floor(l(0, 4)),
  };
}
/** Klip „stoi” trzyma ramiona do środka [rad]: o tyle trzeba je odwieść, żeby wisiały pionowo (pomiar: scripts/grafika4k, kąt ramienia w staniu). */
const REKA_KLIPU = 0.255;
const KOSCI_DYN = ["pelvis", "spine_01", "spine_02", "spine_03", "neck_01", "head", "clavicle_l", "clavicle_r", "upperarm_l", "upperarm_r", "lowerarm_l", "lowerarm_r", "hand_l", "hand_r", "thigh_l", "thigh_r", "calf_l", "calf_r", "foot_l", "foot_r"];
const _qd = new THREE.Quaternion(), _ed = new THREE.Euler();
const dodajObrot = (k: THREE.Object3D | undefined, x: number, y: number, z: number) => { if (k && (x || y || z)) k.quaternion.multiply(_qd.setFromEuler(_ed.set(x, y, z))); };
/** Amplituda klipu względem pozy spoczynkowej: k > 1 — większy zakres ruchu (dłuższy krok, większy wymach rąk). */
const amplituda = (r: Rig, k: THREE.Object3D | undefined, f: number) => { if (!k || Math.abs(f - 1) < 0.005) return; const b = r.bind?.get(k); if (!b) return; _qd.copy(b).slerp(k.quaternion, f); k.quaternion.copy(_qd); };

const _qCof = new THREE.Quaternion(), _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _va = new THREE.Vector3(), _vb = new THREE.Vector3(), _vc = new THREE.Vector3(), _qGr = new THREE.Quaternion(), _poz = new THREE.Vector3();
/** Celowanie kością (ramię → przedramię) w kierunek `kier` podany w świecie: obrót liczony z rzeczywistego położenia kości
 *  dziecka (bez założeń o osiach), więc nie skręca tułowia. Zwraca false, gdy kości brak. */
function celujKosc(k: THREE.Object3D | undefined, dziecko: THREE.Object3D | undefined, kier: THREE.Vector3, w: number) {
  if (!k || !dziecko || !k.parent) return;
  k.getWorldPosition(_va); dziecko.getWorldPosition(_vb); _vb.sub(_va); if (_vb.lengthSq() < 1e-8) return; _vb.normalize();
  _qa.setFromUnitVectors(_vb, kier); if (w < 1) _qa.slerp(_qb.identity(), 1 - w); // obrót w świecie
  k.parent.getWorldQuaternion(_qb); k.getWorldQuaternion(_qCof);
  // q_lok' = qp⁻¹ · R · q_świat
  k.quaternion.copy(_qb.invert().multiply(_qa).multiply(_qCof)); k.updateMatrixWorld(true);
}
const _H = new THREE.Vector3(), _K = new THREE.Vector3(), _A = new THREE.Vector3(), _T = new THREE.Vector3(), _P = new THREE.Vector3(), _D = new THREE.Vector3(), _K2 = new THREE.Vector3();
/** IK stóp (foot locking): w staniu i wolnym ruchu stopa dotykająca murawy zostaje w miejscu w świecie, a biodro–kolano–kostka
 *  dopasowują się analitycznym IK dwóch kości (kolano w stronę bieguna z animacji). Gdy stopa odjedzie > 0,28 m — „krok” (nowa blokada). */
function stopyIK(r: Rig) {
  if (!r.stopyIK || !r.blisko || r.jednorazowa || !r.g || oszczednosc >= 2 || (oszczednosc === 1 && !r.bardzoBlisko)) { r.lockStopy = undefined; return; }
  const wBieg = (r.akcje.trucht?.getEffectiveWeight() ?? 0) + (r.akcje.sprint?.getEffectiveWeight() ?? 0) + (r.akcje.biegTylem?.getEffectiveWeight() ?? 0);
  if (wBieg > 0.45) { r.lockStopy = undefined; return; }
  r.korzen.updateMatrixWorld(true);
  const L = (r.lockStopy ??= { l: null, r: null }), sk = r.g.scale.y;
  for (const st of ["l", "r"] as const) {
    const th = r.kosci["thigh_" + st], ca = r.kosci["calf_" + st], fo = r.kosci["foot_" + st]; if (!th || !ca || !fo) continue;
    th.getWorldPosition(_H); ca.getWorldPosition(_K); fo.getWorldPosition(_A);
    const naZiemi = _A.y < 0.15 * sk;
    if (!naZiemi) { L[st] = null; continue; }
    const lock = L[st];
    if (!lock || lock.distanceTo(_A) > 0.28 * sk) { L[st] = _A.clone(); continue; }
    _T.set(lock.x, _A.y, lock.z);
    const a = _K.distanceTo(_H), b = _A.distanceTo(_K);
    _D.subVectors(_T, _H); const dl = Math.min(Math.max(_D.length(), Math.abs(a - b) + 1e-3), a + b - 1e-3); _D.normalize();
    const ca2 = (a * a + dl * dl - b * b) / (2 * a * dl), sa = Math.sqrt(Math.max(0, 1 - ca2 * ca2));
    _P.subVectors(_K, _H); _P.addScaledVector(_D, -_P.dot(_D)); if (_P.lengthSq() < 1e-8) _P.set(0, 0, 1).applyQuaternion(r.g.quaternion); _P.normalize(); // biegun: kierunek kolana z animacji
    _K2.copy(_H).addScaledVector(_D, a * ca2).addScaledVector(_P, a * sa);
    celujKosc(th, ca, _K2.sub(_H).normalize(), 1);
    ca.getWorldPosition(_K);
    celujKosc(ca, fo, _T.sub(_K).normalize(), 1);
  }
}

/** Tryb oszczędny (automatyczna jakość meczu): 0 pełny, 1 bez IK stóp i rzadszy mikser dalej, 2 jeszcze rzadszy mikser. */
let oszczednosc = 0;
const OSZCZ_ODL: [number, number][] = [[85, 45], [60, 30], [40, 18]];
export function ustawOszczednosc(poziom: number) { oszczednosc = Math.max(0, Math.min(2, Math.round(poziom))); }

/** Ruch wtórny i „życie” postaci (studio obrazu meczu): oddech zależny od wysiłku, przenoszenie ciężaru w staniu, falowanie
 *  koszulki. Wyłączany do porównań przed/po (scripts/studio-meczu). */
let zycie = true;
export function ustawZycie(w: boolean) { zycie = w; }
const _pOdd = new THREE.Vector3();
const _odD = new THREE.Vector3(), _odM = new THREE.Vector3(), _odB = new THREE.Vector3(), _odQ = new THREE.Quaternion(), _odP = new THREE.Quaternion(), _odO = new THREE.Vector3(), _odI = new THREE.Matrix4();
/** Dłoń nie wchodzi w biodro ani udo: gdy mija ciało bliżej niż szerokość bioder (stanie, wymach w biegu), ramię odwodzi się o brakujący kąt. */
function odsunDlonie(r: Rig): void {
  if (r.g && r.jednorazowa === "sluchaSiedzi") { for (const st of ["l", "r"] as const) { const b = r.kosci["upperarm_" + st]; if (!b?.parent) continue; b.parent.updateWorldMatrix(true, false); b.parent.getWorldQuaternion(_odP); _odO.set(1, 0, 0).transformDirection(r.g.matrixWorld).applyQuaternion(_odP.invert()); b.quaternion.premultiply(_odQ.setFromAxisAngle(_odO, -0.09)); } return; } // 2.2.0: słuchający na siedząco trzymał dłoń 3 cm w brzuchu — ręce ciut do przodu
  if (!r.g || (r.jednorazowa && r.jednorazowa !== "hamowanie" && r.jednorazowa !== "przyspieszenie") || (r.g.userData.lodAkt as number | undefined) === 2) return; const kk = r.kosci, m = kk.pelvis; if (!m) return; m.updateWorldMatrix(true, false); _odI.copy(r.g.matrixWorld).invert(); _odM.setFromMatrixPosition(m.matrixWorld).applyMatrix4(_odI);
  const bio = r.syl?.dlonX ?? 0.232 * Math.max(0.94, r.syl?.szer ?? 1) + 0.03;
  for (const [st, zn] of [["l", 1], ["r", -1]] as const) { const d = kk["hand_" + st], b = kk["upperarm_" + st]; if (!d || !b?.parent) continue; d.updateWorldMatrix(true, false); _odD.setFromMatrixPosition(d.matrixWorld).applyMatrix4(_odI); _odB.setFromMatrixPosition(b.matrixWorld).applyMatrix4(_odI);
    const dz = Math.abs(_odD.z - _odM.z), dy = _odD.y - _odM.y; if (dy > 0.14 || dz > 0.21 || _odB.y - _odD.y < 0.25) continue; const t = Math.min(1, Math.max(0, (0.21 - dz) / 0.09)), tw = t * (3 - 2 * t) * t, xd = zn * (_odD.x - _odM.x); let brak = bio * tw - xd;
    if (brak <= 0) { if (r.syl?.dlonX == null || xd <= bio) continue; const u = Math.min(1, Math.max(0, (0.14 - dy) / 0.1)); brak = (bio - xd) * tw * u * u * (3 - 2 * u); } // osoba w ubraniu (sztab, służby): zwisająca ręka wraca do boku — poza stania zostawiała dłonie nawet 13 cm od kurtki
    b.parent.getWorldQuaternion(_odP); _odO.set(0, 0, 1).transformDirection(r.g.matrixWorld).applyQuaternion(_odP.invert()); b.quaternion.premultiply(_odQ.setFromAxisAngle(_odO, zn * Math.max(-0.4, Math.min(0.5, brak / (_odB.y - _odD.y))))); }
}
function ruchWtorny(r: Rig, dt: number, wSt: number) {
  if (!zycie || !r.g || dt <= 0) return;
  const kk = r.kosci, st = r.styl;
  // prędkość ciała z przesunięcia w świecie (niezależna od klipu) → wysiłek: szybko rośnie w sprincie, wolno opada (zadyszka po akcji)
  r.g.getWorldPosition(_pOdd);
  const v = r.pozOdd ? Math.min(12, _pOdd.distanceTo(r.pozOdd) / Math.max(1e-3, dt)) : 0; (r.pozOdd ??= new THREE.Vector3()).copy(_pOdd);
  r.vOdd = (r.vOdd ?? 0) + (v - (r.vOdd ?? 0)) * Math.min(1, dt * 4);
  const cel = Math.min(1, (r.vOdd ?? 0) / 6.5), w0 = r.wysilek ?? 0.15;
  r.wysilek = w0 + (cel - w0) * (1 - Math.exp(-dt / (cel > w0 ? 5 : 14)));
  const wys = r.wysilek + (r.zmeczenie ?? 0) * 0.3;
  // oddech: 14 oddechów/min w spoczynku → ~40 po sprincie; klatka piersiowa i barki unoszą się na wdechu
  const f = 0.23 + 0.45 * Math.min(1, wys), przed = Math.sin(r.oddechF ?? 0);
  r.oddechF = ((r.oddechF ?? (st?.faza ?? 0)) + 2 * Math.PI * f * dt) % (Math.PI * 2);
  const b = Math.sin(r.oddechF);
  if (przed > 0 && b <= 0) r.wydechy = (r.wydechy ?? 0) + 1; // początek wydechu (para z ust)
  const amp = (0.012 + 0.03 * Math.min(1, wys)) * (0.6 + 0.4 * wSt);
  dodajObrot(kk.spine_03, -b * amp, 0, 0); dodajObrot(kk.neck_01, b * amp * 0.6, 0, 0);
  dodajObrot(kk.clavicle_l, 0, 0, b * amp * 0.7); dodajObrot(kk.clavicle_r, 0, 0, -b * amp * 0.7);
  // przenoszenie ciężaru w staniu (kontrapost): miednica przechyla się na nogę podporową, tułów kontruje; IK stóp trzyma stopy
  if (wSt > 0.05) {
    for (const [b, os] of r.przyCiele ?? []) b.quaternion.multiply(_qR.setFromAxisAngle(os, -(r.wStaniu ?? 0.35) * wSt)); // w staniu ręce luźno OBOK ud (w biegu bez zmian); kąt z budowy osoby (sylwetka3d.reka) — jedna wartość dla wszystkich dawała ręce odstające u szczupłych
    const okres = 5.5 + (st?.przestep ?? 0.5) * 4, t = (r.czasW ?? 0) / okres * Math.PI * 2 + (st?.faza ?? 0);
    const s0 = Math.sin(t), sw = Math.sign(s0) * Math.pow(Math.abs(s0), 0.45) * wSt; // dłużej na jednej nodze, szybkie przejście
    dodajObrot(kk.pelvis, 0, 0, sw * 0.032); dodajObrot(kk.spine_01, 0, 0, -sw * 0.045); dodajObrot(kk.head, 0, 0, sw * 0.015);
  }
  // falowanie koszulki: amplituda rośnie z prędkością (+ podmuch wiatru w scenie przez skalę)
  if (r.falowanie) { r.falowanie.value.x = r.czasW ?? 0; r.falowanie.value.y = 0.0025 + Math.min(1, (r.vOdd ?? 0) / 7) * 0.009; }
}

/** 2.2.0: słaby telefon (bez fałd i gęstej siatki) — pas spodenek pod koszulką cofnięty ku osi ciała: rzadkie siatki przenikały się i dół
 *  koszulki wychodził poszarpany, z plamami spodenek. Poniżej rąbka koszulki kształt bez zmian. `ile` = 0 przy koszulce włożonej w spodenki
 *  (sprzet3d.ustawKoszulke): tam pas ma leżeć NA koszulce, a cofnięty chował się pod nią i styk był ząbkowany. */
function spodenkiPodKoszulka(m: THREE.Material, ile: { value: number }) {
  const poprz = m.onBeforeCompile.bind(m), klucz = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (sh, r) => { poprz(sh, r); sh.uniforms.uPasPod = ile; sh.vertexShader = "uniform float uPasPod;\n" + sh.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
{ vec2 osP = vec2(position.x, position.z - 0.035); transformed.xz -= osP / max(0.02, length(osP)) * 0.024 * uPasPod * smoothstep(${(RABEK_KOSZULKI - 0.012).toFixed(4)}, ${(RABEK_KOSZULKI + 0.02).toFixed(4)}, position.y); }`); };
  m.customProgramCacheKey = () => klucz() + "|podKosz2";
}
/** Falowanie koszulki w shaderze (przed kośćmi, wzdłuż normalnej): dół koszulki i rękawy luźniej, tułów mniej. */
export function dodajFalowanie(m: THREE.Material, u: { value: THREE.Vector2 }, spodenki = false) {
  dodatekTSL(m); // P16: w WebGPU bez falowania
  const poprz = m.onBeforeCompile.bind(m), poprzKlucz = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (sh, r) => {
    poprz(sh, r); sh.uniforms.uFal = u; sh.uniforms.uOpaska = uniformOpaski(m);
    // 2.2.0 (gracz: „fałdy czytelne z kadru całej postaci”, „spodenki jak rura”): fałdy w bryle — koszulka: rurkowe przy dole i skośne od pach, spodenki: rurkowe
    // wokół każdej nogawki; normalna z pochodnej, więc widać je w każdym wzorze. W ruchu głębsze i przesuwają się; tył koszulki i nogawek zostaje za ciałem.
    // Wzór: fałdy biegną od punktów podparcia (pacha, klatka, pas) w dół i skośnie (pluralsight.com „The 6 fold types”); amplitudy 5–9 mm — MODEL.
    sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\nuniform vec2 uFal; const float uRab = ${RABEK_KOSZULKI.toFixed(4)};\n` + GLSL_OPASKA_MASKA + (spodenki ? `
float fdW(vec3 p) { vec2 q = vec2(abs(p.x) - 0.135, p.z - 0.035); float k = atan(q.y, q.x), b = p.x > 0.0 ? 0.0 : 1.7, t = uFal.x * 5.0 * clamp((uFal.y - 0.003) * 160.0, 0.0, 1.0);
  return smoothstep(0.97, 0.74, p.y) * (0.0042 + uFal.y * 0.35) * (0.62 * sin(5.0 * k + b + 1.1 * sin(2.0 * k + b) + 7.0 * p.y) + 0.38 * sin(9.0 * k - 11.0 * p.y + b * 2.0 + t)); }` : `
float fdW(vec3 p) { if (abs(p.x) > 0.236 || p.y > 1.42) return 0.0; float k = atan(p.x, p.z - 0.035), s = sin(k), a = abs(s), r = clamp((uFal.y - 0.003) * 160.0, 0.0, 1.0), t = uFal.x * 4.0 * r;
  float dol = smoothstep(1.24, 1.02, p.y), sk = smoothstep(1.40, 1.30, p.y) * smoothstep(1.02, 1.14, p.y);
  float f = dol * (0.55 * sin(7.0 * k + 1.3 + 0.9 * sin(2.0 * k)) + 0.35 * smoothstep(uRab + 0.02, uRab + 0.1, p.y) * sin(12.0 * k + 9.0 * p.y + t)) + sk * (1.15 * pow(max(0.0, sin(30.0 * p.y + 8.5 * a + (s > 0.0 ? 0.6 : 2.4) + t * 0.6)), 1.6) * smoothstep(0.12, 0.55, a) * (1.0 - 0.35 * smoothstep(0.9, 1.0, a)) - 0.25);
  return f * (0.0046 + uFal.y * 0.4) * smoothstep(0.236, 0.2, abs(p.x)); }`))
      .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>
{ vec3 fa = normalize(cross(vec3(0.0, 1.0, 0.0), objectNormal) + vec3(1e-5)), fb = cross(objectNormal, fa); float f0 = fdW(position), e = 0.006;
  objectNormal = normalize(objectNormal - fa * (fdW(position + fa * e) - f0) / e - fb * (fdW(position + fb * e) - f0) / e); }`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
{ // przed kośćmi: normalna i pozycja w spoczynku. Rąbek koszulki (ostatnie ~7 cm) tylko poziomo, od osi ciała — normalne podwinięcia patrzą w dół i na boki, więc brzeg wychodził „pogryziony”
  float rab = ${spodenki ? "0.0" : "smoothstep(uRab + 0.075, uRab + 0.02, position.y) * step(abs(position.x), 0.236)"}; vec2 osR = vec2(position.x, position.z - 0.035); vec3 kier = normalize(mix(normal, vec3(osR.x, 0.0, osR.y) / max(0.02, length(osR)), rab));
  float luz = ${spodenki ? "0.35 + 0.65 * smoothstep(0.95, 0.7, position.y)" : "0.3 + 0.7 * smoothstep(1.22, 0.98, position.y) + 0.6 * smoothstep(0.2, 0.32, abs(position.x))"};
  float fal = sin(position.y * 23.0 + uFal.x * 10.0 + position.x * 9.0) * 0.6 + sin(position.x * 31.0 - uFal.x * 7.3 + position.z * 17.0) * 0.4; fal *= 1.0 - 0.8 * rab;
  float tyl = max(0.0, uFal.y - 0.003) * (1.0 + 0.35 * sin(uFal.x * 11.0 + position.x * 8.0)) * smoothstep(0.0, 0.7, -kier.z) * ${spodenki ? "smoothstep(0.9, 0.68, position.y) * 1.6" : "smoothstep(1.3, 1.0, position.y) * 2.6"};
  transformed += kier * (max(fdW(position), -0.0035) + max(fal, -0.35) * uFal.y * luz + tyl) * (1.0 - bzOpMaska()); }`); // 2.1.18: pod opaską bez falowania (taśma dociska); do środka najwyżej o luz materiału — bez przebić ciała
  };
  m.customProgramCacheKey = () => poprzKlucz() + (spodenki ? "|falS4" : "|fal4");
}

const _qGl = new THREE.Quaternion(), _qW = new THREE.Quaternion(), _qR = new THREE.Quaternion(), _qP = new THREE.Quaternion(), _qI = new THREE.Quaternion(), _vGl = new THREE.Vector3(), _vKier = new THREE.Vector3(), _vAkt = new THREE.Vector3();
/** Obrót kości w świecie o część `w` obrotu `R` (lokalnie: qp⁻¹ · R^w · q_świat). */
function obrocWSwiecie(k: THREE.Object3D, R: THREE.Quaternion, w: number) {
  if (!k.parent) return;
  _qP.identity().slerp(R, w); k.parent.getWorldQuaternion(_qI); k.getWorldQuaternion(_qW);
  k.quaternion.copy(_qI.invert().multiply(_qP).multiply(_qW)); k.updateMatrixWorld(true);
}
/** Głowa patrzy na piłkę (silnik ruchu 1.7): kąty spojrzenia w układzie postaci z limitami (szyja ±75° w bok, −43°…+23° w pionie),
 *  wygładzone jak ruch sakkadowy (szybko, bez skoków), rozdzielone na szyję (40%) i głowę. Obrót liczony w świecie z kierunku
 *  „twarzy” kości głowy (zapamiętanego w pozie spoczynkowej) — bez założeń o osiach rigu. W akcjach (strzał, parada…) głowę
 *  prowadzi klip; daleko od kamery — wyłączone (oszczędność). */
/** Spokojne stanie: głowa prawie pionowo. Klip i przenoszenie ciężaru przechylały ją o 3–5° na bok i na zbliżeniu usta i oczy wyglądały na krzywe; zostaje jedna trzecia przechyłu (u każdego inna). Tylko plan bliski. */
function prostujGlowe(r: Rig, w: number): void {
  const h = r.kosci.head; if (w < 0.05 || !h?.parent || !r.przodGlowy || !r.bokGlowy || !r.g || (r.g.userData.lodAkt as number | undefined ?? 0) > 0 || r.korzen.scale.x < 0) return;
  h.updateWorldMatrix(true, false); const a = Math.asin(Math.max(-1, Math.min(1, _vKier.copy(r.bokGlowy).transformDirection(h.matrixWorld).y))); _vAkt.copy(r.przodGlowy).transformDirection(h.matrixWorld);
  if (Math.abs(a) > 0.3 || Math.abs(_vAkt.y) > 0.7) return; obrocWSwiecie(h, _qR.setFromAxisAngle(_vAkt, -0.67 * a * Math.min(1, w)), 1);
}
function patrzGlowa(r: Rig, dt: number) {
  const cel = r.patrz, head = r.kosci.head, neck = r.kosci.neck_01, fwd = r.przodGlowy;
  const lustro = r.korzen.scale.x < 0;
  const wc = cel && !r.jednorazowa && r.blisko && oszczednosc < 2 && !lustro ? 1 : 0;
  r.wPatrz = lustro ? 0 : (r.wPatrz ?? 0) + (wc - (r.wPatrz ?? 0)) * (1 - Math.exp(-dt * 5));
  if (r.wPatrz < 0.02 || !cel || !head || !neck || !fwd || !r.g) return;
  neck.updateWorldMatrix(true, true);
  head.getWorldPosition(_vGl); r.g.getWorldQuaternion(_qGl);
  _vKier.subVectors(cel, _vGl).applyQuaternion(_qI.copy(_qGl).invert()); // kierunek do celu w układzie postaci
  let yaw = Math.max(-1.3, Math.min(1.3, Math.atan2(_vKier.x, _vKier.z))), pit = Math.max(-0.75, Math.min(0.4, Math.atan2(_vKier.y, Math.hypot(_vKier.x, _vKier.z))));
  // 2.1.20 (pkt 37): skanowanie boiska — co 2,5–7 s krótkie (0,3–0,6 s) spojrzenie przez ramię, zwykle na stronę bez piłki;
  // częściej u „rozglądających się” (DNA: styl.rozgl), nie w sprincie. Tylko obraz — kąt głowy nie wpływa na mecz
  { const st = r.styl, los = () => { r.skanN = (r.skanN ?? 0) + 1; const x = Math.sin(r.skanN * 12.9898 + (st?.faza ?? 0) * 78.233) * 43758.5453; return x - Math.floor(x); };
    r.skanC = (r.skanC ?? 0.8 + (st?.faza ?? 0) * 0.4) - dt;
    if (r.skanC <= 0) {
      if (r.skanCel) { r.skanCel = 0; r.skanC = Math.max(2.5, 7 - (st?.rozgl ?? 0.08) * 28) * (0.6 + 0.8 * los()); }
      else if ((r.vOdd ?? 0) < 5.5) { r.skanCel = 1; r.skanYaw = (los() < 0.7 ? -Math.sign(yaw || 1) : Math.sign(yaw || 1)) * (1.05 + 0.25 * los()); r.skanC = 0.3 + 0.3 * los(); }
      else r.skanC = 1;
    }
    r.wSkan = (r.wSkan ?? 0) + ((r.skanCel ?? 0) - (r.wSkan ?? 0)) * (1 - Math.exp(-dt * 12));
    if (r.wSkan > 0.01) { yaw += ((r.skanYaw ?? 0) - yaw) * r.wSkan; pit += (-0.06 - pit) * r.wSkan; } }
  const kS = 1 - Math.exp(-dt * 9);
  r.glY = r.glY == null ? yaw : r.glY + (yaw - r.glY) * kS; r.glP = r.glP == null ? pit : r.glP + (pit - r.glP) * kS;
  _vKier.set(Math.sin(r.glY) * Math.cos(r.glP), Math.sin(r.glP), Math.cos(r.glY) * Math.cos(r.glP)).applyQuaternion(_qGl); // pożądany kierunek w świecie
  const w = r.wPatrz * 0.85;
  head.getWorldQuaternion(_qW); _vAkt.copy(fwd).applyQuaternion(_qW).normalize();
  obrocWSwiecie(neck, _qR.setFromUnitVectors(_vAkt, _vKier), 0.4 * w);
  head.getWorldQuaternion(_qW); _vAkt.copy(fwd).applyQuaternion(_qW).normalize();
  obrocWSwiecie(head, _qR.setFromUnitVectors(_vAkt, _vKier), w);
}

/** Jedna klatka postaci: animacja (mixer) + gesty sceny. Wołane przy rysowaniu, więc działa też tam, gdzie scena nie woła animuj().
 *  Daleko od kamery mikser liczony rzadziej (co 2.–3. klatkę) — mniej pracy procesora na iPhonie przy ~100 postaciach. */
/** Licznik kosztu szkieletów (studio meczu, łatka 1.7): łączny czas klatkaRig [ms], liczba przeliczeń i pominięć (LOD). */
export const statRigow = { ms: 0, n: 0, pominiete: 0 };
// ——— 2.1.26 [postac] G39 (1): dłoń po mikserze ———
// Klipy ruchu (285 klipów studia ruchu: stała poza palców, śr. 32°; klipy modelu: palce w pozie bind) dawały „deskę” — palce
// prawie proste i równe, kciuk odstający. Gdy palce są w DOMYŚLNEJ pozie klipu (zgięcie stawu _02 względem bind < 40°), nakładamy
// ułożenie dłoni osoby: zgięcie stopniowane od wskazującego do małego (z DNA, bez losowania w meczu), staw _01 bez rozstawienia
// (splay), kciuk przy dłoni, nadgarstek w osi przedramienia; w sprincie dłoń półzamknięta (waga akcji sprint). Klipy celowe
// (radość, piąstkowanie, sygnały, chwyty bramkarza: 68–76°) — powyżej 60° bez zmian, między 40° a 60° płynne przejście.
// Oś zginania: z delty klipu względem bind dla stawu _02 (zawias); gdy klip trzyma palce w bind — oś samego zgięcia bind.
// Koszt: 2 × 15 kości, kilka operacji na kwaternionach, tylko w klatkach, w których mikser przeliczył pozę.
const PALCE_DL = ["index", "middle", "ring", "pinky"] as const;
export interface DlonieRig { k: THREE.Bone[]; bind: THREE.Quaternion[]; zap: THREE.Quaternion[]; os: THREE.Vector3[]; reka: (THREE.Bone | undefined)[];
  /** zgięcie _02 wskazującego [rad], przyrost na palec, kciuk, prostowanie nadgarstka (0..1) */ c0: number; dc: number; kc: number; nad: number }
/** Statystyka kosztu (tester / studio): łączny czas [ms] i liczba wywołań. */
export const statDloni = { ms: 0, n: 0 };
function przygotujDlonie(korzen: THREE.Object3D, h0: number, kosci: Record<string, THREE.Bone | undefined>): DlonieRig | undefined {
  const k: THREE.Bone[] = [];
  for (const st of ["l", "r"]) for (const f of ["thumb", ...PALCE_DL]) for (const j of [1, 2, 3]) { const b = korzen.getObjectByName(`${f}_0${j}_${st}`) as THREE.Bone | undefined; if (!b) return undefined; k.push(b); }
  const bind = k.map((b) => b.quaternion.clone());
  // oś zawiasu z samego zgięcia bind stawu _02 (zapas, gdy klip trzyma palce w bind); delta klipu nadpisze ją w pierwszej klatce
  const os = k.map((_, i) => { const q = bind[i - ((i % 3) - 1)] ?? bind[i]; const v = new THREE.Vector3(q.x, q.y, q.z); return v.lengthSq() > 1e-6 ? v.normalize() : new THREE.Vector3(1, 0, 0); });
  const u = (n: number) => (((h0 >>> n) ^ (h0 >>> (n + 11))) % 1000) / 1000;
  return { k, bind, zap: bind.map((q) => q.clone()), os, reka: [kosci.hand_l, kosci.hand_r], c0: 0.27 + u(3) * 0.2, dc: 0.09 + u(7) * 0.09, kc: 0.18 + u(13) * 0.2, nad: 0.62 + u(17) * 0.23 /* ręka zwisająca swobodnie: nadgarstek prawie prosty (do ok. 15°); z klipu zostawało ok. 30° i ostra fałda pod dłonią */ };
}
const _dq = new THREE.Quaternion(), _dq2 = new THREE.Quaternion(), _dv = new THREE.Vector3(), _dc = new THREE.Quaternion();
function ulozDlonie(r: Rig, d: DlonieRig) {
  const wS = r.jednorazowa ? 0 : r.akcje.sprint?.getEffectiveWeight() ?? 0;
  for (let s = 0; s < 2; s++) {
    const b0 = s * 15;
    // poza domyślna? średnie zgięcie _02 czterech palców względem bind
    let suma = 0;
    for (let f = 1; f <= 4; f++) { const i = b0 + f * 3 + 1; _dq.copy(d.bind[i]).invert().multiply(d.k[i].quaternion); const a = 2 * Math.acos(Math.min(1, Math.abs(_dq.w))); suma += a;
      if (a > 0.07) { _dv.set(_dq.x, _dq.y, _dq.z).multiplyScalar(_dq.w < 0 ? -1 : 1); if (_dv.lengthSq() > 1e-8) d.os[i].copy(_dv.normalize()); } }
    const sr = suma / 4, w = Math.max(0, Math.min(1, (1.047 - sr) / 0.349)); // pełna < 40°, zero > 60°
    if (w <= 0.001) continue;
    for (let f = 0; f <= 4; f++) {
      const kciuk = f === 0, i1 = b0 + f * 3, a = r.naBiodrach ? (kciuk ? 0.05 : 0.06) : kciuk ? d.kc + 0.25 * wS : d.c0 + d.dc * (f - 1) + 0.55 * wS; // sprint: dłoń półzamknięta
      const os2 = d.os[i1 + 1];
      for (let j = 0; j < 3; j++) {
        const i = i1 + j, kos = d.k[i];
        if (kciuk && j === 0) { _dc.copy(d.bind[i]); } // kciuk przy dłoni: staw nasady w pozie bind (bez odwiedzenia z klipu)
        else {
          // oś zawiasu _02 przeniesiona do układu stawu: _01 — przez bind _02, _03 — przez odwrotność bind _03; _01 bez rozstawienia
          _dv.copy(os2); if (j === 0) _dv.applyQuaternion(d.bind[i1 + 1]); else if (j === 2) _dv.applyQuaternion(_dq2.copy(d.bind[i]).invert());
          const kat = a * (j === 0 ? (kciuk ? 0.5 : 0.5) : j === 1 ? (kciuk ? 1 : 1.2) : 0.65); // dłoń w spoczynku: najwięcej zgina się staw środkowy, nasada mniej; od wskazującego do małego coraz mocniej
          _dc.copy(d.bind[i]).multiply(_dq.setFromAxisAngle(_dv, kat)); // kąt liczony od bind (zgięcie spoczynkowe zostaje)
        }
        kos.quaternion.slerp(_dc, w);
      }
    }
    // nadgarstek w osi przedramienia: część odchylenia dłoni z klipu zdjęta (w staniu i biegu)
    const rk = d.reka[s], bq = rk ? r.bind?.get(rk) : undefined; if (rk && bq && !r.naBiodrach) rk.quaternion.slerp(bq, d.nad * w); // na biodrach dłoń ułożona do boku (receNaBiodrach)
  }
}

export function klatkaRig(r: Rig, cam?: THREE.Camera) {
  const t0 = performance.now(), n0 = statRigow.n;
  klatkaRigW(r, cam);
  if (statRigow.n !== n0 && r.dlonie) { const t1 = performance.now(); ulozDlonie(r, r.dlonie); if (r.kciukBok) { r.kciukBok = false; kciukNaBoku(r, "l"); kciukNaBoku(r, "r"); } statDloni.ms += performance.now() - t1; statDloni.n++; } // G39: po mikserze, przed hakiem sceny
  if (statRigow.n !== n0) receOdStroju(r); // 2.2.0 (KB5): dłonie i przedramiona poza strojem w każdej pozie
  if (statRigow.n !== n0) r.poMikserze?.(r); // tylko gdy mikser przeliczył pozę (LOD pomija klatki — korekta się nie kumuluje)
  statRigow.ms += performance.now() - t0; if (statRigow.n === n0) statRigow.pominiete++;
}
const _lH = [new THREE.Vector3(), new THREE.Vector3()], _lK = [new THREE.Vector3(), new THREE.Vector3()], _lA = [new THREE.Vector3(), new THREE.Vector3()], _lQ = [new THREE.Quaternion(), new THREE.Quaternion()], _lM = new THREE.Vector3(), _lN = new THREE.Vector3(), _lD = new THREE.Vector3(), _lP = new THREE.Vector3(), _lI = new THREE.Matrix4(), _lG = new THREE.Quaternion(), _lq = new THREE.Quaternion(), _lp = new THREE.Quaternion(), _lOs = new THREE.Vector3();
const obrocKosc = (k: THREE.Object3D, os: THREE.Vector3, a: number) => { if (!k.parent) return; k.parent.getWorldQuaternion(_lp); k.quaternion.premultiply(_lq.setFromAxisAngle(_lOs.copy(os).applyQuaternion(_lp.invert()), a)); k.updateMatrixWorld(true); };
/** Luźne stanie osoby spoza boiska (trener, sztab, służby). Klip „stoi” to gotowość sportowca — POMIAR (arkusz osób, --postawa 1): kolana ugięte o 15–20°, biodra za kostkami, głowa 9–17 cm przed nimi, u wszystkich
 *  te same nogi. Człowiek czekający przy linii stoi prosto: kolano 170–178°, biodro 3–6 cm przed kostką, ciężar częściej na jednej nodze, druga luźna i lekko wysunięta. Która noga, jak mocno i jak daleko — osoba (DNA). */
function luzneStanie(r: Rig, w: number): void {
  const kk = r.kosci, m = kk.pelvis, st = r.styl; if (!r.g || !m?.parent || !st || !kk.spine_01 || !kk.spine_03 || !kk.neck_01) return; const nogi = (["l", "r"] as const).map((s) => [kk["thigh_" + s], kk["calf_" + s], kk["foot_" + s]] as const); if (nogi.some((n) => n.some((k) => !k))) return;
  const dalej = !r.blisko && r.luz && ((r.klatkaNr ?? 0) + (r.lodOff ?? 0)) % 24 !== 0; if (dalej) { m.position.addScaledVector(r.luz!.dp, w); for (const [k, q] of r.luz!.q) k.quaternion.multiply(_lq.identity().slerp(q, w)); return; } // z daleka ta sama poprawka przez 24 klatki
  const los = (x: number) => { const v = Math.sin(st.faza * 12.9898 + x * 78.233) * 43758.5453; return v - Math.floor(v); }, noga = los(1) < 0.5 ? 0 : 1, zn = noga ? -1 : 1, moc = los(2) < 0.25 ? 0.15 : 0.45 + 0.55 * los(3), przod = 0.034 + 0.03 * los(4), kat = (173 + 5 * los(5)) * (Math.PI / 180), tusza = Math.max(0, Math.min(1, ((r.syl?.budowa.bmi ?? 24) - 26) / 8));
  const przed = (r.zapK ?? []).map((k) => k.quaternion.clone()), p0 = m.position.clone();
  r.g.updateWorldMatrix(true, false); r.korzen.updateMatrixWorld(true); _lI.copy(r.g.matrixWorld).invert(); r.g.getWorldQuaternion(_lG); const L = (k: THREE.Object3D, v: THREE.Vector3) => v.setFromMatrixPosition(k.matrixWorld).applyMatrix4(_lI), osX = new THREE.Vector3(1, 0, 0).applyQuaternion(_lG), osZ = new THREE.Vector3(0, 0, 1).applyQuaternion(_lG), sk = r.g.getWorldScale(_lN).y;
  nogi.forEach(([a, b, c], i) => { L(a!, _lH[i]); L(b!, _lK[i]); L(c!, _lA[i]); c!.getWorldQuaternion(_lQ[i]); });
  const Hs = _lH[noga], As = _lA[noga], uda = _lH[noga].distanceTo(_lK[noga]), lyd = _lK[noga].distanceTo(_lA[noga]), D2 = uda * uda + lyd * lyd - 2 * uda * lyd * Math.cos(kat); if (Math.abs(_lA[0].y - _lA[1].y) > 0.05) return; // krok albo podskok
  _lM.addVectors(_lH[0], _lH[1]).multiplyScalar(0.5); _lN.addVectors(_lA[0], _lA[1]).multiplyScalar(0.5); const tilt = zn * moc * 0.055, dxS = Hs.x - _lM.x; // biodro nad nogą podporową wyżej
  const cz = _lN.z + przod / sk, cx = _lN.x + (As.x - _lN.x) * 0.42 * moc, hx = cx + dxS, hy = dxS * Math.sin(tilt), dH = Math.sqrt(Math.max(0.01, D2 - (hx - As.x) ** 2 - (cz - As.z) ** 2)), cy = As.y + dH - hy;
  _lD.set(cx - _lM.x, cy - _lM.y, cz - _lM.z).multiplyScalar(w); if (Math.abs(_lD.y) > 0.08) return; _lP.copy(_lD).applyQuaternion(_lG).multiplyScalar(sk); m.parent.getWorldQuaternion(_lp); m.parent.getWorldScale(_lOs); _lP.applyQuaternion(_lp.invert()).divideScalar(_lOs.y || 1); m.position.add(_lP); m.updateMatrixWorld(true); obrocKosc(m, osZ, tilt * w); obrocKosc(kk.spine_01, osZ, -tilt * w * 1.25);
  { const A2 = _lA[1 - noga]; A2.x += (A2.x - As.x > 0 ? 1 : -1) * 0.022 * moc * w; A2.z += (0.02 + 0.05 * los(6)) * moc * w; } // luźna noga krok w przód i w bok
  nogi.forEach(([a, b, c], i) => { L(a!, _lH[i]); const u = uda, d = lyd, T = _lA[i], v = _lM.subVectors(T, _lH[i]), dl = Math.min(Math.max(v.length(), Math.abs(u - d) + 1e-3), u + d - 1e-4); v.normalize(); const c2 = (u * u + dl * dl - d * d) / (2 * u * dl), s2 = Math.sqrt(Math.max(0, 1 - c2 * c2)); _lP.set((i ? -1 : 1) * 0.12, 0, 1); _lP.addScaledVector(v, -_lP.dot(v)).normalize(); // kolano do przodu i lekko na zewnątrz
    _lN.copy(_lH[i]).addScaledVector(v, u * c2).addScaledVector(_lP, u * s2); _lD.copy(_lN).sub(_lH[i]).normalize().applyQuaternion(_lG); celujKosc(a!, b!, _lD, 1); L(b!, _lK[i]); _lD.copy(T).sub(_lK[i]).normalize().applyQuaternion(_lG); celujKosc(b!, c!, _lD, 1);
    c!.parent!.getWorldQuaternion(_lp); c!.quaternion.copy(_lp.invert().multiply(_lQ[i])); c!.updateMatrixWorld(true); });
  // tułów: barki nad biodrami (z brzuchem — trochę za nimi), głowa zostaje pozioma; osobnicze pochylenie i garb dochodzą później
  { const S = L(kk.spine_01, new THREE.Vector3()), N = L(kk.neck_01, new THREE.Vector3()), cel = _lA[noga].z + (0.052 - 0.028 * tusza) / sk, a = Math.max(-0.2, Math.min(0.12, Math.atan2(N.z - cel, Math.max(0.2, N.y - S.y)))) * w; obrocKosc(kk.spine_01, osX, -a * 0.6); if (kk.spine_02) obrocKosc(kk.spine_02, osX, -a * 0.4); obrocKosc(kk.neck_01, osX, a * 0.55); if (kk.head) obrocKosc(kk.head, osX, a * 0.45); }
  if (w > 0.98) r.luz = { dp: m.position.clone().sub(p0), q: (r.zapK ?? []).map((k, i) => [k, przed[i].invert().multiply(k.quaternion)] as [THREE.Object3D, THREE.Quaternion]).filter(([k, q]) => /^(pelvis|spine|neck|head|thigh|calf|foot)/.test(k.name) && Math.abs(q.w) < 0.99999) };
}
function klatkaRigW(r: Rig, cam?: THREE.Camera) {
  let biodra = false, kieszenie = false;
  const t = performance.now() / 1000, dtR = Math.min(0.1, Math.max(0, t - (r.ost || t))); r.ost = t;
  r.dtZal = (r.dtZal ?? 0) + dtR * (r.skalaCzasu ?? 1);
  if (cam && r.g) {
    r.klatkaNr = (r.klatkaNr ?? 0) + 1;
    // odległość „ekranowa”: przy zbliżeniu obiektywu (TV, powtórka) postać jest większa w kadrze — liczy się jak bliższa (łatka 1.7)
    const zoom = (cam as THREE.PerspectiveCamera).isPerspectiveCamera ? cam.projectionMatrix.elements[5] / 3.27 : 1;
    const d2 = r.g.getWorldPosition(_poz).distanceToSquared(cam.position) / Math.max(0.3, zoom * zoom); r.blisko = d2 < 38 * 38 || !!r.priorytet; r.bardzoBlisko = d2 < 22 * 22 || !!r.priorytet;
    const [d3, d2p] = OSZCZ_ODL[oszczednosc]; const co = r.priorytet ? 1 : d2 > d3 * d3 ? 3 : d2 > d2p * d2p ? 2 : 1;
    // przesunięcie fazy LOD per postać: dalekie szkielety liczą się w różnych klatkach (równy koszt klatki, bez skoków co 3. klatkę)
    if (co > 1 && (r.klatkaNr + (r.lodOff ??= Math.floor(r.tempo * 997) % 6)) % co !== 0 && r.dtZal < 0.15) return;
  }
  statRigow.n++;
  const dtF = Math.min(0.5, r.dtZal); // pełny upływ czasu (do 0,5 s) — faza kroku liczona z przebytej drogi, nawet przy kilku FPS
  const dt = Math.min(0.15, r.dtZal); r.dtZal = 0;
  if (r.gen) fazaKroku(r, dtF);
  if (cam && r.czesci && r.g) lodPostaci(r, r.g.getWorldPosition(_poz).distanceToSquared(cam.position));
  // zdejmij gesty i korektę postawy z poprzedniej klatki: mikser nadpisuje kość tylko wtedy, gdy wartość z klipu się zmieniła —
  // przy stałych kanałach (pozy statyczne, stopy, głowa) korekty kumulowały się klatka po klatce i wykręcały ciało
  if (r.zapK && r.zapQ) for (let i = 0; i < r.zapK.length; i++) r.zapK[i].quaternion.copy(r.zapQ[i]); if (r.zapMied && r.kosci.pelvis) r.kosci.pelvis.position.copy(r.zapMied);
  const dl = r.dlonie; if (dl) for (let i = 0; i < dl.k.length; i++) dl.k[i].quaternion.copy(dl.zap[i]); // G39: wynik miksera (nie poprawka) — mikser pisze kość tylko przy zmianie klipu
  r.mixer.update(dt);
  if (dl) for (let i = 0; i < dl.k.length; i++) dl.zap[i].copy(dl.k[i].quaternion);
  if (r.zapK && r.zapQ) for (let i = 0; i < r.zapK.length; i++) r.zapQ[i].copy(r.zapK[i].quaternion); // wynik miksera — do przywrócenia
  if (r.maniera && r.kosci.pelvis) (r.zapMied ??= new THREE.Vector3()).copy(r.kosci.pelvis.position); else r.zapMied = undefined;
  r.czasW = (r.czasW ?? 0) + dt;
  // wyskok do główki: skoczność i waga osoby (sylwetka3d) dodane do lotu z klipu (oderwanie ~0,40 s, lądowanie ~0,97 s);
  // korzeń sceny nie ma ścieżek klipu, więc przesunięcie nie kumuluje się
  { const j = r.jednorazowa, a = j && /^glowka/.test(j) ? r.akcje[j] : undefined, sk = r.syl?.skok ?? 0, tl = a ? (a.time - 0.4) / 0.57 : -1;
    r.korzen.position.y = sk && tl > 0 && tl < 1 ? sk * Math.sin(Math.PI * tl) : 0; }
  const st = r.styl, kk = r.kosci;
  if (st) {
    // fazy klipów: bieg (trucht/sprint) i stanie — offsety modulowane fazą kroku
    const aT = r.akcje.trucht, aS = r.akcje.sprint, aSt = r.akcje.stoi;
    const wT = aT?.getEffectiveWeight() ?? 0, wS = aS?.getEffectiveWeight() ?? 0, wSt = r.jednorazowa ? 0 : aSt?.getEffectiveWeight() ?? 0;
    const wBieg = r.jednorazowa ? 0 : Math.min(1, wT + wS);
    const ak = wS > wT ? aS : aT, fi = ak ? (ak.time / Math.max(0.01, ak.getClip().duration)) * Math.PI * 2 : 0;
    const t = r.czasW;
    if (wBieg > 0.01) { // długość kroku i wymach rąk: amplituda klipu (faza zgodna z klipem, bez wykręcania)
      const fk = 1 + (st.krok - 1) * wBieg, fr = 1 + (st.wymach - 1) * wBieg;
      amplituda(r, kk.thigh_l, fk); amplituda(r, kk.thigh_r, fk); amplituda(r, kk.calf_l, fk); amplituda(r, kk.calf_r, fk);
      amplituda(r, kk.upperarm_l, fr); amplituda(r, kk.upperarm_r, fr); amplituda(r, kk.lowerarm_l, fr); amplituda(r, kk.lowerarm_r, fr);
    }
    if (r.maniera && !r.jednorazowa && wSt > 0.02) luzneStanie(r, Math.min(1, wSt));
    // tułów: pochylenie (stałe + w sprincie + zmęczenie), kołysanie bioder, skręt barków, garbienie, podskok głowy, rozglądanie się w staniu
    const pochyl = st.pochyl + st.pochylBieg * wS + (r.pochylenie ?? 0);
    const mikro = wSt * (Math.sin(t * (0.35 + st.przestep * 0.3) + st.faza) * 0.025 * (0.4 + st.przestep));
    dodajObrot(kk.spine_01, pochyl, 0, Math.sin(fi) * st.bioda * wBieg + mikro);
    dodajObrot(kk.spine_03, st.garb, Math.sin(fi) * st.skretBarkow * wBieg, -mikro * 0.6);
    dodajObrot(kk.neck_01, st.glowaX + Math.sin(fi * 2) * st.podskok * wBieg - (r.pochylenie ?? 0) * 0.4, Math.sin(t * 0.27 + st.faza * 1.7) * st.rozgl * wSt, 0);
    dodajObrot(kk.head, 0, st.glowaY, st.glowaZ);
    dodajObrot(kk.foot_l, 0, 0, st.stopy * wSt); dodajObrot(kk.foot_r, 0, 0, -st.stopy * wSt); // rozstaw stóp w staniu
    // maniera w staniu (trenerzy, stewardzi): ręce za plecami / na biodrach / „w kieszeniach”
    if ((r.maniera || r.rece) && wSt > 0.85 && !r.cele?.r && !r.cele?.l) {
      const c0 = (r.cele ??= {});
      if (r.rece === "zaPlecami") { c0.r = new THREE.Vector3(-0.16, -1, -0.32); c0.rp = new THREE.Vector3(0.7, -0.45, -0.38); c0.l = new THREE.Vector3(0.16, -1, -0.32); c0.lp = new THREE.Vector3(-0.7, -0.45, -0.38); c0.wr = c0.wl = 0.9; } // dłonie splecione na krzyżu
      else if (r.rece === "luzno") { // poza do zdjęcia stroju (okno 360°, obrazy postaci): ramiona odwiedzione, łokcie lekko ugięte, dłonie obok ud
        const sz = Math.min(1, Math.max(0, ((r.syl?.szer ?? 1) - 1) / 0.35)), a = 0.18 + 0.08 * sz, b = a + 0.08; // ok. 10–15° od tułowia (masywni szerzej)
        c0.r = new THREE.Vector3(-Math.sin(a), -Math.cos(a), 0.04); c0.rp = new THREE.Vector3(-Math.sin(b), -Math.cos(b), 0.26);
        c0.l = new THREE.Vector3(Math.sin(a), -Math.cos(a), 0.04); c0.lp = new THREE.Vector3(Math.sin(b), -Math.cos(b), 0.26); c0.wr = c0.wl = 1;
      }
      else if (r.rece === "biodra") { biodra = true; c0.r = new THREE.Vector3(-1, 0, 0); c0.l = new THREE.Vector3(1, 0, 0); c0.wr = c0.wl = 1; }
      else if (maKieszenie(r) && (r.rece === "kieszenie" || st.maniera === 3)) { kieszenie = true; c0.r = new THREE.Vector3(-1, 0, 0); c0.l = new THREE.Vector3(1, 0, 0); c0.wr = c0.wl = 1; } // 2.3.0 (KS3): dłonie w kieszeniach kurtki
      else if (st.maniera === 1) { c0.r = new THREE.Vector3(-0.2, -1, -0.4); c0.rp = new THREE.Vector3(0.42, -0.8, -0.42); c0.l = new THREE.Vector3(0.2, -1, -0.4); c0.lp = new THREE.Vector3(-0.42, -0.8, -0.42); c0.wr = c0.wl = 0.9; } // dłonie splecione za plecami
      else if (st.maniera === 2) { biodra = true; c0.r = new THREE.Vector3(-1, 0, 0); c0.l = new THREE.Vector3(1, 0, 0); c0.wr = c0.wl = 1; }
      else if (st.maniera === 3) { c0.r = new THREE.Vector3(-0.17, -1, -0.05); c0.rp = new THREE.Vector3(-0.08, -1, 0.16); c0.l = new THREE.Vector3(0.17, -1, -0.05); c0.lp = new THREE.Vector3(0.08, -1, 0.16); c0.wr = c0.wl = 0.85; } // przy udach
    }
  }
  if (r.jednorazowa === "siedzi" && !r.receLawki && !r.trzyma && r.g) { r.receLawki = receRezerwowego(0, Math.floor((r.styl?.faza ?? r.tempo) * 1e4)); r.receLawkiWyzej ??= r.korzen.getObjectByName("odziez-spodnie") ? 0.03 : 0; } // siedzący, któremu scena nie podała ułożenia rąk (ławka nowego silnika): własne z cech osoby — klip trzyma dłonie w powietrzu i sąsiedzi „trzymali się za ręce”
  const wLaw = r.receLawki && (!r.jednorazowa || r.jednorazowa === "siedzi") ? r.akcje.siedzi?.getEffectiveWeight() ?? 0 : 0, lawka = wLaw > 0.05 && !r.cele?.r && !r.cele?.l ? r.receLawki : undefined; { const sie = wLaw > 0.5; if (sie !== !!r.spodSiedzi) { r.spodSiedzi = sie; spodenkiWPozie(r.korzen, sie); } } // spodenki leżą na udach tylko w siadzie (rezerwowy nowego silnika wstaje na rozgrzewkę)
  if (lawka) { const c0 = (r.cele ??= {}); c0.r = new THREE.Vector3(-1, 0, 0); c0.l = new THREE.Vector3(1, 0, 0); c0.wr = c0.wl = wLaw; }
  r.pochylenie = 0; r.naBiodrach = biodra || kieszenie || !!lawka;
  ruchWtorny(r, dt, r.jednorazowa ? 0 : r.akcje.stoi?.getEffectiveWeight() ?? 0);
  for (const [k, q] of r.postawa) k.quaternion.multiply(q); // indywidualna postawa (korekty sceny, np. skręt głowy)
  stopyIK(r);
  patrzGlowa(r, dt); prostujGlowe(r, r.jednorazowa ? 0 : r.akcje.stoi?.getEffectiveWeight() ?? 0);
  if (r.trzyma && r.g && !r.cele?.r && !r.cele?.l) trzymajPrzedmiot(r); // plan 9.6: rekwizyt oburącz (aparat fotoreportera)
  const c = r.cele; if (!c || !r.g || (!c.r && !c.l)) { odsunDlonie(r); ograniczKorekty(r, dt); return; }
  r.g.updateWorldMatrix(true, false); r.korzen.updateMatrixWorld(true); if (lawka) rozstawKolan(r, lawka, wLaw); r.g.getWorldQuaternion(_qGr); // 2.2.0: najpierw postać, potem kości — inaczej cel dłoni liczył się z obrotu poprzedniej klatki
  for (const st of ["r", "l"] as const) {
    const kier = c[st]; if (!kier) continue;
    const w = (st === "r" ? c.wr : c.wl) ?? 1;
    const law = lawka ? celLawki(r, st, lawka) : null, bi = law ?? (biodra ? celBioder(r, st) : kieszenie ? celKieszeni(r, st) : null); if (bi) { kier.copy(bi.ramie); c[st === "r" ? "rp" : "lp"] = bi.przed; } // 2.2.0: dłonie na biodrach tej osoby, nie w brzuchu
    _vc.copy(kier).normalize().applyQuaternion(_qGr);
    const ram = r.kosci["upperarm_" + st], przed = r.kosci["lowerarm_" + st], dl = r.kosci["hand_" + st];
    celujKosc(ram, przed, _vc, w);
    const kp = st === "r" ? c.rp : c.lp; // przedramię: osobny kierunek (zgięty łokieć) albo ręka prosta
    if (kp) _vc.copy(kp).normalize().applyQuaternion(_qGr);
    celujKosc(przed, dl, _vc, kp ? w : w * 0.92);
    if (bi && dl) { const pal = dl.children.find((x) => /middle_01/.test(x.name)), kd = bi.dlon.applyQuaternion(_qGr), celuj = () => celujKosc(dl, pal, _vc.copy(kd), 1); celuj(); plaskoNaBiodrze(przed, dl, kd, celuj, law?.palce.applyQuaternion(_qGr)); if (!law) r.kciukBok = true; }
  }
  if (!biodra && !(c.rp && Math.abs(c.rp.x) > 0.5) && !r.trzyma && !lawka && !kieszenie) odsunDlonie(r); // poza „ręce na biodrach” zostaje przy ciele
  c.r = c.l = c.rp = c.lp = undefined; // gest trwa jedną klatkę — scena ustawia go ponownie
  ograniczKorekty(r, dt);
}

const _tS = new THREE.Vector3(), _tE = new THREE.Vector3(), _tW = new THREE.Vector3(), _tC = new THREE.Vector3(), _tP = new THREE.Vector3(), _tN = new THREE.Vector3(), _tQ = new THREE.Quaternion(), DLON = 0.088;
/** Kierunki ramienia i przedramienia, przy których środek dłoni trafia w punkt chwytu przedmiotu (dwa człony, łokieć ku wskazanej stronie). */
function trzymajPrzedmiot(r: Rig) {
  const t = r.trzyma!, c = (r.cele ??= {}); r.korzen.updateMatrixWorld(true); r.g!.getWorldQuaternion(_tQ).invert(); const sk = r.g!.getWorldScale(_tN).y;
  for (const st of ["r", "l"] as const) { const p = t[st]; if (!p) continue; const ra = r.kosci["upperarm_" + st], pr = r.kosci["lowerarm_" + st], dl = r.kosci["hand_" + st]; if (!ra || !pr || !dl) continue;
    _tS.setFromMatrixPosition(ra.matrixWorld); _tE.setFromMatrixPosition(pr.matrixWorld); _tW.setFromMatrixPosition(dl.matrixWorld); const a = _tS.distanceTo(_tE), b = _tE.distanceTo(_tW) + DLON * sk;
    t.ob.localToWorld(_tC.copy(p)); _tC.sub(_tS); const L = Math.min(a + b - 0.003, Math.max(Math.abs(a - b) + 0.003, _tC.length())), x = (a * a - b * b + L * L) / (2 * L), h = Math.sqrt(Math.max(0, a * a - x * x)); _tC.normalize().applyQuaternion(_tQ); // układ postaci
    _tP.copy(st === "r" ? t.lokR : t.lokL).addScaledVector(_tC, -_tC.dot(st === "r" ? t.lokR : t.lokL)).normalize(); const E = new THREE.Vector3().copy(_tC).multiplyScalar(x).addScaledVector(_tP, h), W = _tC.clone().multiplyScalar(L).sub(E).normalize(); E.normalize();
    if (st === "r") { c.r = E; c.rp = W; c.wr = 1; } else { c.l = E; c.lp = W; c.wl = 1; } }
}
/** Prędkość projektowa klipów z generatora ruchu [m/s] — długość cyklu kroku = v_proj × czas klipu. */
const V_PROJ: Record<string, number> = { chod: 1.45, trucht: 3.2, sprint: 6.5, biegTylem: 2.6, "chod@zmeczony": 1.45, "trucht@zmeczony": 3.2, "sprint@zmeczony": 6.5, sprintLukL: 6.5, sprintLukP: 6.5, krokBocznyL: 1.2, krokBocznyP: 1.2 };
/** Klipy lokomocji (zapętlone, mieszane wagami). */
const LOKO = ["stoi", "chod", "trucht", "sprint", "biegTylem", "chod@zmeczony", "trucht@zmeczony", "sprint@zmeczony", "sprintLukL", "sprintLukP", "krokBocznyL", "krokBocznyP", "bramkarzGotowy"];
/** Faza kroku z przebytej drogi: φ += v·dt / L (L = ważona długość cyklu). Wszystkie klipy chodu/biegu z generatora zaczynają się
 *  lądowaniem lewej stopy, więc ta sama faza w każdym = mieszanie bez „nożyc”, a stopa w podporze stoi (tempo nie zależy od FPS). */
function fazaKroku(r: Rig, dtF: number) {
  let sw = 0, sl = 0;
  for (const n in V_PROJ) { const a = r.akcje[n]; if (!a) continue; const w = a.getEffectiveWeight(); if (w > 0.001) { sw += w; sl += w * V_PROJ[n] * a.getClip().duration; } }
  const L = sw > 0.01 ? sl / sw : (r.Lkroku ?? 2.2); r.Lkroku = L;
  void dtF; // faza rośnie w lokomocjaGen() z rzeczywistego przesunięcia postaci (logika meczu ogranicza krok czasu do 0,05 s,
  // więc przy niskim FPS świat zwalnia — animacja liczona z czasu rysowania wyprzedzała ruch i stopy się ślizgały)
  for (const n in V_PROJ) { const a = r.akcje[n]; if (a) a.time = (r.faza ?? 0) * a.getClip().duration; }
}
const _qk = new THREE.Quaternion(), _qm = new THREE.Quaternion();
/** Korekty po mikserze (gesty, celowanie ręką, postawa) zmieniają się najwyżej o ~400°/s: włączenie/wyłączenie gestu albo skok
 *  czasu przy niskim FPS nie „teleportuje” kości (audyt: skoki przedramion/ramion do 150°/klatkę). Nogi z blokadą stóp — bez limitu. */
function ograniczKorekty(r: Rig, dt: number) {
  const K = r.zapK, M = r.zapQ; if (!K || !M) return;
  const pierwszy = !r.korPrev; const prev = (r.korPrev ??= K.map(() => new THREE.Quaternion()));
  const krok = Math.max(0.12, 7 * dt), nogi = !!r.lockStopy;
  for (let i = 0; i < K.length; i++) {
    const k = K[i]; _qm.copy(M[i]).invert(); _qk.copy(_qm).multiply(k.quaternion); // korekta = mikser⁻¹ · wynik
    if (pierwszy || (nogi && /^(thigh|calf|foot)/.test(k.name))) { prev[i].copy(_qk); continue; }
    prev[i].rotateTowards(_qk, krok);
    k.quaternion.copy(M[i]).multiply(prev[i]);
  }
}
const UKRYJ_DALEKO = new Set(["Dlonie", "Skarpety", "Lajkry", "Korki"]);
const CIEN_DALEKO = new Set(["Koszulka", "Spodenki", "SkoraLod", "StrojLod", "CzapkaZimowa"]); // siatki planu 1–2 (kamera TV) rzucają cień całej sylwetki
/** LOD postaci: dalej niż ~55 m drobne części (dłonie, skarpety, lajkry) nie są rysowane, a cień rzucają tylko koszulka i spodenki
 *  (mniej wywołań rysowania w przebiegu głównym i cieni); bliżej — pełna postać. Histereza 50/58 m. */
function lodPostaci(r: Rig, d2: number) {
  // 2.1.18: koszulka HD tylko blisko kamery (zbliżenia, powtórki, sceny) — histereza 14/18 m; dalej siatka bazowa (ta sama sylwetka)
  const hd = r.lodHD ? d2 < 18 * 18 : d2 < 14 * 14;
  if (hd !== r.lodHD) { r.lodHD = hd; for (const m of r.czesci ?? []) if (m.userData.geoHD) { m.geometry = hd ? m.userData.geoHD : m.userData.geoBaza;
    // 2.1.20 (sesja 5): twarzModelu usuwa zerowe morfy i wpływy tylko z geometrii, która była wtedy na siatce (HD albo baza) —
    // druga geometria zostawała z morfami przy morphTargetInfluences = undefined (stare ciało: błąd three WebGLMorphtargets.update)
    if (m.geometry.morphAttributes.position?.length && !m.morphTargetInfluences) m.updateMorphTargets(); } }
  const dal = r.lodDal ? d2 > 50 * 50 : d2 > 58 * 58; if (dal === !!r.lodDal) return; r.lodDal = dal;
  for (const m of r.czesci ?? []) {
    const cz = m.userData.czesc as string;
    if (UKRYJ_DALEKO.has(cz)) { const lk = r.g?.userData.lodAkt as number | undefined; if (lk === undefined) m.visible = !dal; else if (lk === 0) m.visible = true; else if (m.userData.widocznyL0 !== undefined) m.userData.widocznyL0 = true; } // 2.1.20: przy LOD 1/2 widoczność części pełnej postaci prowadzi ustawLod
    if (m.userData.cienBaza === undefined) m.userData.cienBaza = m.castShadow;
    m.castShadow = dal ? !!m.userData.cienBaza && CIEN_DALEKO.has(cz) : !!m.userData.cienBaza;
  }
}

const BAZA_SKORY = new THREE.Color("#e6c2a6");
export function odcienSkory(hex?: string) {
  const c = new THREE.Color(hex ?? "#e6c2a6");
  return new THREE.Color(Math.min(1.25, c.r / BAZA_SKORY.r), Math.min(1.25, c.g / BAZA_SKORY.g), Math.min(1.25, c.b / BAZA_SKORY.b));
}

/** Materiał stroju z wzorem liczonym w przestrzeni modelu (pasy pionowe / inne rękawy) — bez dodatkowych tekstur. */
/** Projekt kompletu z ekranu Stroje (wzorStroju.malujProjekt: wzór, kołnierz, sponsorzy, herb) jako tekstura rzutowana w przestrzeni modelu
 *  (te same panele RZUT co w stroj3d). Wspólny dla drużyny; „gotowe” = 1 po namalowaniu (do tego czasu wzór z uniformów). */
export interface ProjektTekstura { tex: THREE.Texture; gotowe: { value: number }; /** 2.3.0: napisy kompletu — kolor, obwódka przy wzorach, numer z przodu (reprezentacje, LaLiga, Ligue 1) */ napisy?: { kolor?: string; obwodka?: string | null; przod?: { cx: number; cy: number; h: number } | null; spodenki?: string; /** jednolite pole pod numerem na wzorach */ pole?: string | null } }
function materialStroju(baza: string, dodatek: string, wzor: "pasy" | "rekaw" | "jednolity" | undefined, lekka: boolean, projekt?: ProjektTekstura, nadr?: NadrukKoszulki, piers?: PiersKoszulki): THREE.Material {
  const M = lekka ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial;
  const m = new M({ color: baza }) as THREE.MeshStandardMaterial;
  if (projekt && projekt.tex.anisotropy < 8) { projekt.tex.anisotropy = 8; projekt.tex.generateMipmaps = true; } // nadruki ostre także pod kątem
  if ("roughness" in m) { m.roughness = 0.78; m.metalness = 0; }
  // wzór (pasy / inne rękawy) i KOŁNIERZYK: dekolt modelu to cięcie płaszczyzną po zdziesiątkowanej siatce (poszarpana linia) —
  // w shaderze rysujemy gładki, okrągły dekolt (z przodu niżej, z tyłu wyżej) poniżej tej linii i ściągacz w kolorze dodatku;
  // fragmenty koszulki powyżej krzywej dostają kolor skóry postaci (uSk, ustawiany po nałożeniu twarzy)
  const kd = new THREE.Color(dodatek), uSk = { value: new THREE.Color(0xd9b49a) };
  // wzór jako uniform (0 jednolity, 1 pasy, 2 inne rękawy) — zmiana stroju w trakcie meczu bez przebudowy sceny (B16)
  const uWzor = { value: kodWzoru(wzor) };
  m.userData.kolorSkoryDekoltu = uSk; m.userData.uDod = kd; m.userData.uWzor = uWzor;
  // 2.1.20 (E2 1a): 1 — kołnierz 3D przy szyi na ciele 4K: bez malowanego na koszulce dawnego dekoltu (elipsa „skóry” z obwódką na karku,
  // ciemny pas pod ściągaczem z przodu); siatka koszulki 4K kończy się na gładkiej linii dekoltu, ściągacz to pierścień 3D
  let uKolC3d: { value: THREE.Color } | undefined; // 2.1.18: kolor kołnierza dla kołnierza 3D przy szyi (kolnierzSzyja3d)
  // krój i kolor kołnierza z projektu (malujProjekt zapisuje je w dataset płótna) — odczyt przy każdym rysowaniu, bez haków w scenach
  // pełny kołnierz z generatora (#1155: kod „K1.…” w dataset.kolnierzKod — krój, wymiary, pasy, lamówka, guziki, taśma na karku)
  const kKol = new THREE.Color(dodatek), kK2 = new THREE.Color(), kK3 = new THREE.Color(), kK4 = new THREE.Color(), vP = new THREE.Vector4(), vQ = new THREE.Vector4();
  const plotnoP = () => (projekt?.tex.image as { dataset?: { kolnierz?: string; kolnierzKod?: string; kolorKolnierza?: string } } | undefined)?.dataset;
  const parK = () => { const d = plotnoP(); return parametryKolnierza3d(d?.kolnierzKod || undefined, d?.kolnierz, d?.kolorKolnierza || `#${kd.getHexString()}`); };
  const uKol = { get value() { return parK().typ; } };
  const uKolC = { get value() { const d = plotnoP(); return d?.kolorKolnierza ? kKol.set(d.kolorKolnierza) : kKol.set(parK().c1); } }; uKolC3d = uKolC; m.userData.uKolC = uKolC3d; const uKol3d = { value: 0 }; m.userData.uKol3d = uKol3d; const uDlugiR = { value: 0 }; m.userData.uDlugiR = uDlugiR; // 1 — długi rękaw: koniec krótkiego chowa się pod dłuższą częścią (bez schodka w połowie ramienia)
  const uKolP = { get value() { return vP.fromArray(parK().P); } }, uKolQ = { get value() { return vQ.fromArray(parK().Q); } };
  const uKolC2 = { get value() { return kK2.set(parK().c2); } }, uKolC3 = { get value() { return kK3.set(parK().c3); } }, uKolC4 = { get value() { return kK4.set(parK().c4); } };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uDod = { value: kd }; sh.uniforms.uSk = uSk; sh.uniforms.uWzor = uWzor; sh.uniforms.uKol = uKol; sh.uniforms.uKolC = uKolC; sh.uniforms.uKol3d = uKol3d; sh.uniforms.uDlugiR = uDlugiR; Object.assign(sh.uniforms, { uKolP, uKolQ, uKolC2, uKolC3, uKolC4 }, piers ? uniformyPiersi(piers) : {});
    if (nadr) Object.assign(sh.uniforms, uniformyNadruku(nadr));
    if (projekt) { sh.uniforms.uWzorTex = { value: projekt.tex }; sh.uniforms.uProj = projekt.gotowe; sh.uniforms.uRzut = { value: new THREE.Vector3(RZUT_K.x0, RZUT_K.y1, RZUT_K.s) }; }
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vPozM; " + RZUT_KLATKI_VAR + " uniform float uDlugiR;" + (projekt ? " varying vec3 vNorM;" : "")).replace("#include <begin_vertex>", "#include <begin_vertex>\nvPozM = position;\nif (uDlugiR > 0.5 && abs(position.x) > 0.2) { vec3 wR = vec3(abs(position.x), position.yz) - vec3(0.236, 1.511, 0.024), oR = vec3(0.653, -0.757, -0.011); float sR = dot(wR, oR); vec3 rR = wR - oR * sR; float lR = length(rR); if (lR < 0.125) transformed -= rR * vec3(sign(position.x), 1.0, 1.0) / max(lR, 0.01) * 0.0085 * smoothstep(0.106, 0.122, sR); }\n" + (projekt ? " vNorM = normal;" : ""));
    sh.vertexShader = sh.vertexShader.replace("#include <skinning_vertex>", "#include <skinning_vertex>" + RZUT_KLATKI_VERT); // nadruk prosty przy każdym ułożeniu rąk
    const proj = projekt ? `
if (uProj > 0.5) { // projekt kompletu (przód/tył z jednej tekstury, jak stroj3d)
  float przod = smoothstep(-0.3, 0.3, normalize(vNorM).z * 1.4 + (vPozM.z - 0.02) * 3.0);
  float xW = vPozM.y < 1.362 && abs(vPozM.x) < 0.24 ? clamp(vRzM.x, -0.187, 0.187) : vRzM.x; // bok luźnej koszulki pod pachą nie wchodzi w pas rękawa i wstawek (jasny klin w biegu i wślizgu)
  vec2 uP = clamp(vec2((xW - uRzut.x) / uRzut.z, (uRzut.y - vRzM.y) / uRzut.z), 0.002, 0.998);
  vec2 uT = clamp(vec2((-xW - uRzut.x) / uRzut.z, (uRzut.y - vRzM.y) / uRzut.z), 0.002, 0.998);
  vec3 cP = texture2D(uWzorTex, vec2(uP.x * 0.5, 1.0 - uP.y * 0.5)).rgb, cT = texture2D(uWzorTex, vec2(0.5 + uT.x * 0.5, 1.0 - uT.y * 0.5)).rgb;
  diffuseColor.rgb = mix(cT, cP, przod);
} else` : "";
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vPozM; " + RZUT_KLATKI_VAR + "\nuniform vec3 uDod; uniform vec3 uSk; uniform float uWzor; uniform float uKol3d;\n" + WZOR_STROJU_GLSL + (piers ? PIERS_GLSL : "") + UNIFORMY_KOLNIERZA_GLSL + "\n" + KOLNIERZ3D_GLSL + (nadr ? NADRUK_GLSL : "") + (projekt ? " varying vec3 vNorM; uniform sampler2D uWzorTex; uniform float uProj; uniform vec3 uRzut;" : ""))
      .replace("#include <color_fragment>", `#include <color_fragment>${proj}
if (uWzor > 0.5 && uWzor < 1.5) diffuseColor.rgb = mix(diffuseColor.rgb, uDod, pasyPionowe(vRzM.x, abs(vPozM.x))); else if (uWzor > 1.5 && uWzor < 2.5) diffuseColor.rgb = mix(diffuseColor.rgb, uDod, polaRekawow(abs(vPozM.x), ${SZEW_REKAWA("vPozM")}, vPozM.y)); else if (uWzor > 2.5) diffuseColor.rgb = mix(diffuseColor.rgb, uDod, wzorStroju(uWzor, vPozM, vRzM.x));${piers ? "\ndiffuseColor.rgb = piersKoszulki(diffuseColor.rgb, vec3(vPozM.x, vRzM.y, vPozM.z), vRzM.x);" : ""}${nadr ? "\ndiffuseColor.rgb = nadruk(diffuseColor.rgb, vRzM, gl_FrontFacing ? 1.0 : 0.0);" : ""}
if (uKol3d < 0.5 && vPozM.y > 1.47 && abs(vPozM.x) < 0.2) { // 2.1.18: przy kołnierzu 3D (kolnierzSzyja3d) bez malowania 2D — nadruk koszulki biegnie do szwu ściągacza
  // kołnierz przy szyi (kolnierz3d.ts): krawędź = elipsa wokół szyi, ściągacz o realnej szerokości (okrągły / V / polo / guzik / stójka);
  // w otworze (V, resztki siatki nad krawędzią) — skóra postaci (uSk)
  vec4 kk = kolnierz3dP(vPozM, uKol, uKolP);
  float otwor = 1.0 - smoothstep(-0.0008, 0.0008, kk.x);
  diffuseColor.rgb = kolorKolnierza3dP(diffuseColor.rgb, uKolC, uKolC2, uKolC3, uKolC4, vPozM, kk, uKol, uKolP, uKolQ);
  diffuseColor.rgb = mix(diffuseColor.rgb, uKolC, otwor); // 2.1.18: kołnierz zawsze zamknięty (kołnierz 3D) — siatka nad brzegiem w kolorze ściągacza, nie skóry (szpara z tyłu szyi)
}
bool faldP = !gl_FrontFacing && vPozM.y > 1.3 && vPozM.y < (vPozM.z > 0.02 ? 1.556 : 1.59) && abs(vPozM.x) < 0.2; // stroma fałda przy dekolcie widziana od spodu to dalej wierzch koszulki, nie jej wnętrze (1-pikselowe czarne kreski na białej)
if (!gl_FrontFacing && !faldP) diffuseColor.rgb = (vPozM.y > 1.555 && abs(vPozM.x) < 0.1 ? uKolC : diffuseColor.rgb) * (abs(vPozM.x) < 0.3 ? mix(0.7, 0.3, smoothstep(0.996, 1.012, vPozM.y)) : 0.3); // wnętrze koszulki; podwinięty dół jak wierzch (ciemny spód dawał ząbki na brzegu) widoczne nad kołnierzem — ciemne, nie tło`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\nif (faldP) { normal = -normal; nonPerturbedNormal = normal; }");
    if (nadr) sh.fragmentShader = sh.fragmentShader.replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.5, min(1.0, gNadruk));"); // folia nadruku gładsza niż dzianina
  };
  m.side = THREE.DoubleSide; // szpara między kołnierzem a szyją: widać wnętrze koszulki, nie tło (tylne ściany zasłonięte — tani test głębi)
  if (projekt) { m.userData.uProj = projekt.gotowe; m.userData.wzorRzut = { tex: projekt.tex, rzut: new THREE.Vector3(RZUT_K.x0, RZUT_K.y1, RZUT_K.s) }; } // 2.1.18: wypełnienie kołnierza 3D w nadruku
  m.customProgramCacheKey = () => (projekt ? "stroj|proj|kol9" : "stroj|kol9") + (piers ? "|piers" : "") + (nadr ? "|nadruk" : "");
  oznaczTSL(m, "stroj", { uSk, uDod: { value: kd }, uWzor, uKol3d, uKol, uKolC, uKolP, uKolQ, uKolC3, projekt, nadruk: nadr, rzut: [RZUT_K.x0, RZUT_K.y1, RZUT_K.s] }); // P16: port WebGPU
  return m;
}

/** Getry: powyżej progu (wys. w modelu) widać skórę — getry opuszczone do łydek u części zawodników. Próg jako uniform
 *  (`m.userData.uProg`) — okno 360° przełącza „getry wysoko / opuszczone” bez przebudowy postaci (ustawProgGetrow). */
function materialGetrow(kolor: string, prog: number, skora: THREE.Color, lekka: boolean, ciete = false, teksturaNog: THREE.Color | null = null): THREE.Material {
  const M = lekka ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial;
  const m = new M({ color: kolor }) as THREE.MeshStandardMaterial; if (ciete) m.side = THREE.DoubleSide; // getr cięty nad kostką odstaje przy brzegu: od spodu widać jego wnętrze (ciemne), nie murawę
  // odsłonięta łydka nad opuszczonym getrem: kolor skóry osoby — zaczątek z o.skora, a po nałożeniu twarzy (zawodnik3d) dokładnie
  // karnacja z DNA (userData.kolorSkoryNogi, ta sama co ręce i twarz); bez tkaniny getra (splot, AO, fałdy) na skórze
  const uSk = { value: (teksturaNog ?? new THREE.Color(0xe6c2a6)).clone().multiply(skora) }, uProg = { value: prog }, uCiete = { value: ciete ? 1 : 0 };
  // 1.6.3: długie lajkry pod opuszczonym getrem — rgb kolor lajkr, w = cięcie (9 = brak lajkr; ustawia ubior3d.warstwyPoUtworzeniu)
  const uLajG = { value: new THREE.Vector4(0, 0, 0, 9) };
  m.userData.uLajG = uLajG;
  // 2.1.20 (postać 4K): pod getrem leży prawdziwa skóra (siatka „Getry” z userData.skoraPod) — nad opuszczonym getrem tkanina
  // znika zamiast malować skórę kolorem: ta sama skóra co kolano, ręce i twarz (jednolita karnacja). Znacznik getrSkora, nie kolor
  // ujemny: przemoczenie i brud mnożą kolor po drodze — w deszczu kolana wychodziły białe albo czarne.
  const uPod = { value: 0 }; m.userData.uPod = uPod; const uZiarnoK = { value: 0.37 }; m.userData.uZiarnoK = uZiarnoK; // 2.3.0 (G43): fałdy getra przy kostce
  m.userData.uProg = uProg; m.userData.uCiete = uCiete; m.userData.kolorSkoryNogi = uSk; m.userData.teksturaNog = teksturaNog;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uSk = uSk; sh.uniforms.uProg = uProg; sh.uniforms.uCiete = uCiete; sh.uniforms.uLajG = uLajG; sh.uniforms.uPod = uPod; sh.uniforms.uZiarnoK = uZiarnoK;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying float vYM; varying vec3 vPGk; varying vec3 vNGk; varying float vZgK; uniform float uCiete;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvYM = position.y; vPGk = position; vNGk = normal;\n" + FALDY_KOSTKI_VERT + OBREB_GETRA_VERT); // brzeg getra ciętego odstaje (łatka 1.6.2)
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vYM; varying vec3 vPGk; varying vec3 vNGk; uniform vec3 uSk; uniform float uProg; uniform float uCiete; uniform vec4 uLajG; uniform float uPod;\n" + FALDY_KOSTKI_GLSL)
      .replace("#include <color_fragment>", "#include <color_fragment>\nbool getrSkora = vYM > uProg && vYM <= uLajG.w && uPod > 0.5;\nif (vYM > uProg) diffuseColor.rgb = vYM > uLajG.w ? uLajG.rgb * (0.94 + 0.06 * smoothstep(uProg, uProg + 0.012, vYM)) : uSk;\n" + OBREB_GETRA_GLSL + "\nif (uCiete < 0.5) " + FALDY_KOSTKI_CIEN("vPGk", "vNGk") + "\nif (!gl_FrontFacing) diffuseColor.rgb *= 0.3;")
      .replace("#include <lights_fragment_begin>", "if (getrSkora) discard;\n#include <lights_fragment_begin>") // 2.1.20: skóra spod getra // obręb getra ciętego nad kostką
      .replace("#include <aomap_fragment>", "if (vYM <= uProg) {\n#include <aomap_fragment>\n}") // AO splotu getra nie przyciemnia skóry
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>\nif (vYM > uProg) roughnessFactor = vYM > uLajG.w ? 0.42 : ${SZORSTKOSC_SKORY.toFixed(3)};`) // skóra jak materiał „Skora” (ta sama stała)
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n#ifdef USE_NORMALMAP\nif (vYM > uProg) normal = nonPerturbedNormal;\n#endif\n" + FALDY_KOSTKI_NORMALNA("vPGk", "vNGk", "uCiete < 0.5")); // bez splotu dzianiny na skórze (tkanina dokleja swój kod PRZED tym)
  };
  m.customProgramCacheKey = () => "getry-opuszczone-4";
  oznaczTSL(m, "getry", { uSk, uProg, uLajG, uPod }); // P16: port WebGPU
  return m;
}
/** Zmiana wysokości getra na żywo (okno 360°: chip „Getry wysoko / opuszczone”): próg w metrach modelu (≥ 1 — getry do kolana). */
export function ustawProgGetrow(r: Rig | undefined, prog: number) {
  if (!r) return;
  const u = (r.stroj?.getry?.userData as { uProg?: { value: number } } | undefined)?.uProg; if (u) u.value = prog;
  if (r.styl) r.styl.getry = prog;
}

/** 1.19 C: numer z taśmy na czystej zapasowej koszulce (krwawiąca rana) — cyfry sklejone z pasków taśmy (układ 7 odcinków,
 *  lekko krzywe końce i półprzezroczysty połysk), bez nazwiska. Deterministyczne z numeru. */
function numerZTasmy(nr: number): (g: CanvasRenderingContext2D, x: number, y: number, wys: number) => void { return (g, sx, sy, wys) => {
  g.save(); g.translate(sx, sy); g.scale(wys / 79, wys / 79); g.translate(-64, -65); // cyfra 70 + szerokość paska = pełna wysokość numeru
  const SEG: Record<string, string> = { "0": "abcdef", "1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc", "5": "afgcd", "6": "afgedc", "7": "abc", "8": "abcdefg", "9": "abcfgd" };
  const cyfry = String(nr).split(""), w = cyfry.length > 1 ? 34 : 44, h = 70, gr = 9, x0 = 64 - (cyfry.length * (w + 10) - 10) / 2, y0 = 30;
  let ziarno = nr * 7 + 3; const r = () => { ziarno = (ziarno * 1103515245 + 12345) & 0x7fffffff; return ziarno / 0x7fffffff; };
  const pasek = (x1: number, y1: number, x2: number, y2: number) => { g.save(); const dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy); g.translate(x1, y1); g.rotate(Math.atan2(dy, dx) + (r() - 0.5) * 0.06);
    g.fillStyle = "#ff0000"; g.globalAlpha = 0.93; g.fillRect(-2, -gr / 2, l + 4, gr); g.globalAlpha = 1; g.restore(); };
  cyfry.forEach((d, i) => { const x = x0 + i * (w + 10), y = y0, m = y + h / 2, b = y + h;
    for (const sg of SEG[d] ?? "") { if (sg === "a") pasek(x, y, x + w, y); if (sg === "b") pasek(x + w, y, x + w, m); if (sg === "c") pasek(x + w, m, x + w, b); if (sg === "d") pasek(x, b, x + w, b); if (sg === "e") pasek(x, m, x, b); if (sg === "f") pasek(x, y, x, m); if (sg === "g") pasek(x, m, x + w, m); } });
  g.restore(); };
}
/** 1.19 C: zapasowa koszulka po krwawiącej ranie (engine/generatorUbioru/krew): „pelna” — bez zmian, „bezNazwiska” — sam numer,
 *  „numerTasma” — numer z taśmy (kolor taśmy z silnika). Przemalowuje tylko maskę nadruku (te same materiały). */
export function koszulkaZapasowa3d(r: Rig | undefined, z: { koszulka: "pelna" | "bezNazwiska" | "numerTasma"; numer: number; kolorTasmy: string | null }) {
  const n = r?.stroj?.nr; if (!n || typeof document === "undefined" || z.koszulka === "pelna") return;
  n.kolor = z.koszulka === "numerTasma" ? z.kolorTasmy ?? n.kolor : n.kolor; n.nazwisko = undefined; n.nr = z.numer;
  n.nadruk.maluj({ nr: z.numer, kolor: n.kolor, kroj: n.kroj, obwodka: z.koszulka === "numerTasma" ? null : n.obwodka, pole: z.koszulka === "numerTasma" ? null : n.pole, tasma: z.koszulka === "numerTasma" ? numerZTasmy(z.numer) : undefined });
}
/** 1.19 C: opatrunek po krwawiącej ranie — biała opaska na głowie (rana głowy) albo plaster na łuku brwiowym. */
export function opatrunek3d(r: Rig | undefined, rodzaj: "opaska" | "plaster" | "tampon" | null) {
  const glowa = r?.kosci.head; if (!r || !glowa || !rodzaj || rodzaj === "tampon") return;
  const st = glowa.getObjectByName("opatrunek"); if (st) glowa.remove(st);
  const mat = new THREE.MeshStandardMaterial({ color: 0xf3f1ea, roughness: 0.95, side: THREE.DoubleSide });
  // opaska: szeroki bandaż elastyczny na czole, nad włosami (promień z zapasem na fryzurę); plaster: pasek nad łukiem brwiowym
  const geo = rodzaj === "opaska" ? new THREE.CylinderGeometry(0.103, 0.105, 0.036, 24, 1, true).scale(0.92, 1, 1.12).rotateX(-0.12) : new THREE.PlaneGeometry(0.036, 0.012);
  const mesh = new THREE.Mesh(geo, mat); mesh.name = "opatrunek";
  r.korzen.updateWorldMatrix(true, true);
  const pG = new THREE.Vector3().setFromMatrixPosition(glowa.matrixWorld), qK = r.korzen.getWorldQuaternion(new THREE.Quaternion()), sK = (r.korzen.getWorldScale(new THREE.Vector3()).y || 1) * 0.955; // głowa po poprawce bryły (sylwetka3d.GLOWA_BRYLA)
  const off = rodzaj === "opaska" ? new THREE.Vector3(0, 0.078, 0.004) : new THREE.Vector3(0.035, 0.07, 0.104);
  glowa.add(mesh); mesh.position.copy(glowa.worldToLocal(pG.clone().add(off.multiplyScalar(sK).applyQuaternion(qK))));
  const qG = glowa.getWorldQuaternion(new THREE.Quaternion()); mesh.quaternion.copy(qG.invert().multiply(qK)); if (rodzaj === "plaster") mesh.rotateZ(-0.35);
  const sG = glowa.getWorldScale(new THREE.Vector3()).y || 1; mesh.scale.multiplyScalar(sK / sG);
}
const kontrast = (hex: string) => { const c = new THREE.Color(hex); return c.r * 0.3 + c.g * 0.59 + c.b * 0.11 > 0.55 ? "#111111" : "#ffffff"; };

// korki w realnych kolorach kolekcji producentów: czarne, białe, neonowe, pomarańczowe, różowe, niebieskie, czerwone, złote, srebrne, turkusowe
const KORKI = ["#111111", "#f4f4f4", "#d4ff1e", "#ff5a1f", "#ff3d8b", "#1e88e5", "#d81e2a", "#c9a227", "#b9bec4", "#14c8c0", "#111111", "#f4f4f4", "#6a2cd8", "#ffe600"];
/** 1.6.3: oznaczenia odzieży klubowej sztabu (ubiorSztabu3d.opcjePostaciSztabu). */
export interface OdziezSztabu3d { marka?: string; herb?: string; nazwa?: string }
/** 2.1.13: wymiary napisu roli (kamizelki służb, mundur policji, ratownik, media): plecy — duży, przód — mniejszy, na piersi. */
export const NAPIS_ROLI = { plecy: { w: 0.36, h: 0.09, y: 1.38 }, przod: { w: 0.2, h: 0.05, y: 1.43, yPodZnakami: 1.37 } } as const;
const texNapisRoli = new Map<string, THREE.CanvasTexture>();
/** Tekstura napisu roli (jedna na napis i kolor; dłuższe napisy — mniejsza czcionka, bez wychodzenia poza kamizelkę). */
function teksturaNapisuRoli(napis: string, kolor: string): THREE.CanvasTexture {
  const k = `${napis}|${kolor}`; let t = texNapisRoli.get(k); if (t) return t;
  const c = document.createElement("canvas"); c.width = 256; c.height = 64; const x = c.getContext("2d")!; x.fillStyle = kolor; let f = 40; x.font = `bold ${f}px Arial`;
  while (f > 18 && typeof x.measureText === "function" && (x.measureText(napis)?.width ?? 0) > 240) { f -= 2; x.font = `bold ${f}px Arial`; }
  x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(napis, 128, 34);
  t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; texNapisRoli.set(k, t); return t;
}
/** sesja 7 (26.12): wysokość płótna napisu z numerem (×2,4 zwykłego): napis roli u góry, pod nim duży numer — jak na prawdziwych
 *  kamizelkach stewardów (STEWARD / 123). Ta sama płaszczyzna i to samo wywołanie rysowania co sam napis. */
const NAPIS_NR_H = 2.4;
function teksturaNapisuRoliNr(napis: string, nr: string, kolor: string): THREE.CanvasTexture {
  const k = `${napis}|${nr}|${kolor}`; let t = texNapisRoli.get(k); if (t) return t;
  const c = document.createElement("canvas"); c.width = 256; c.height = Math.round(64 * NAPIS_NR_H); const x = c.getContext("2d")!; x.fillStyle = kolor; let f = 40; x.font = `bold ${f}px Arial`;
  while (f > 18 && typeof x.measureText === "function" && (x.measureText(napis)?.width ?? 0) > 240) { f -= 2; x.font = `bold ${f}px Arial`; }
  x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(napis, 128, 34);
  x.font = "bold 86px Arial"; x.fillText(nr, 128, 64 + (c.height - 64) / 2 + 2);
  t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; texNapisRoli.set(k, t); return t;
}
export interface OpcjeModelu { /** słabszy telefon: herb, producent i sponsor na piersi bez atlasu (piersKoszulki) */ piers?: PiersKoszulki; /** 2.3.0: polo — kołnierz jak koszulka (krojKolnierza3d), bez kontrastowego ściągacza na dalszym planie */ koszulkaPolo?: boolean; /** 2.2.0: kod kołnierza (generatorKolnierzy), gdy nie ma projektu kompletu */ kolnierz?: string; /** plan 9.6: prawdziwe ubranie osoby spoza drużyn (kurtka, bluza, kamizelka, mundur, marynarka, spodnie) — odziez4k */ ubranie?: OdziezOsoby; /** kobieta: węższe barki, szyja i ramiona, drobniejsza budowa */ kobieta?: boolean; /** 2.1.20 (sesja 5): plaża — bose stopy (FIFA Beach Soccer Laws, Przepis 4: bez obuwia; dozwolone opaski/taping): bez butów, getrów i skarpet, stopy 4K z palcami */ boso?: boolean; /** 2.1.10: krój napisu na plecach (brak — wybór osoby z kreatora / DNA) */ krojNapisu?: KrojNapisu; /** P6: opaska na nadgarstek, taśma kinezjologiczna, nacięte getry (akcesoria3d) */ akcesoria?: import("./akcesoria3d").Akcesoria3D | null; /** 1.6.3: lajkry do kostki (sędziowie — tylko długie) */ lajkryDlugie?: boolean; /** getry cięte nad kostką + skarpeta antypoślizgowa / klasyczne (generatorUbioru: skarpety.styl); brak — nawyk z DNA */ skarpetyStyl?: import("../../engine/kompletMeczowy/getry").StylSkarpet; /** skarpeta owinięta taśmą w kolorze getra */ skarpetyTasma?: boolean; /** 2.1.14: marka butów z umowy osobistej (logo na skarpecie antypoślizgowej) */ skarpetyMarka?: string; /** 2.1.14: kolor bandaża na rękach (warstwa termo) */ bandazKolor?: string; /** wiek osoby (generator starzenia: postawa, chód); brak — z twarzy, rejestru wieku albo typowy dla roli */ wiek?: number; /** budowa ciała (engine/budowa.ts: budowaOsoby) — brak = z DNA i roli */ budowa?: BudowaCiala; /** skoczność 1–100 (wyskok do główki) */ skocz?: number; /** sponsor na piersi koszulki (tkaniny PBR) */ sponsor?: string; /** projekt kompletu z ekranu Stroje (tekstura drużyny) */ projekt?: ProjektTekstura; /** sponsorzy na miejscach stroju (sponsorzyStroju) — hak dla naszywki/decalu rękawa */ sponsorzy?: SponsorzyStroju; /** DNA osoby (engine/dna.ts) — źródło postury, ruchu i zwyczajów */ dna?: number; rola?: RolaOsoby; /** 1.6.3: marka partnera technicznego (sędziowie: znak na prawej piersi, bez tła) */ producent?: string; /** 1.6.3: odzież klubowa sztabu: znak producenta (prawa pierś), herb (lewa), nazwa klubu na plecach */ odziez?: OdziezSztabu3d; /** klucz osoby (id zawodnika, „trener-moj”…) — hasz postury i ruchu, stały we wszystkich scenach */ osoba?: string; naszywka?: boolean | { gora: string; linie: [string, string]; kolor: string }; dlugiRekaw?: boolean; /** termo z golfem (wysoki kołnierz pod szyją) zamiast okrągłego dekoltu — generatorUbioru: termo.kroj */ termoGolf?: boolean; lajkry?: string; skarpety?: string; termo?: string; /** 2.1.11: marka termo / lajkr (producent strojów klubu, sędziowie — partner kolegium) */ termoMarka?: string; lajkryMarka?: string; rekawiczki?: string; /** 1.6.3: rękawice bramkarskie (grube, lateks wnętrza, pasek na rzep) */ rekawiceBr?: { akcent?: string; dlon?: string; napis?: string; kroj?: import("../../engine/generatorKorkow/akcesoria").KrojRekawic; detale?: import("../../engine/generatorKorkow/akcesoria").DetaleRekawic }; rekawiceMarka?: string; cywil?: boolean; napis?: string; napisKolor?: string; /** sesja 7 (26.12): numer identyfikacyjny kamizelki służb (ubiorOsob.numerKamizelki) — pod napisem roli, plecy i pierś */ napisNr?: string; koszulka: string; dodatek?: string; wzor?: "pasy" | "rekaw" | "jednolity"; spodenki: string; getry: string; skora?: string; wlosy?: string; lysy?: boolean; nr: number; nazwisko?: string; seed: number; lekka?: boolean; /** 2.1.20 (sesja 5): poziom szczegółu postaci 4K — 0 bliski (pełny), 1 średni (~6 tys. trójkątów), 2 daleki (~3 tys., bez drobnych części); brak = 0 */ lod?: 0 | 1 | 2; buty?: string; /** akcent butów (kompletMeczowy: nogi.buty.akcent) */ butyAkcent?: string; /** wygląd butów z generatora korków (znak marki, wzór, krój, zużycie) — korki3d.WzorButa3d */ butyWzor?: import("./korki3d").WzorButa3d; /** kołki (kompletMeczowy: nogi.buty.korki); null — buty bez kołków; brak — wg roli */ korki?: RodzajKorkow | null }

/** 2.1.20 (sesja 5): poziom szczegółu postaci w locie (bez nowego klonu): 0 — pełna postać (wszystkie części, twarz, włosy, kołki,
 *  kołnierz), 1 — plan średni (~5,6 tys. trójkątów; + karty włosów długich fryzur), 2 — plan daleki (~2,8 tys.); poziomy 1–2 to
 *  po 2 siatki (2 wywołania rysowania; LOD 1 z kartami włosów — 3).
 *  Widoczność części pełnej postaci (np. ukryte sznurówki) zapamiętywana i przywracana. Wołać po złożeniu postaci (stworzPostac). */
export function ustawLod(g: THREE.Object3D, n: 0 | 1 | 2): void {
  g.userData.lodAkt = n;
  if (n > 0) (g.userData.lodDziecka as (() => void) | undefined)?.(); // 2.1.26 [postac]: dziecko z eskorty (dzieckoLod) — siatki planów 1–2 przy pierwszym użyciu
  g.traverse((x) => {
    const m = x as THREE.Mesh; if (!m.isMesh) return; if (n === 2 && !m.userData.dalekoTez) (m.userData.wlosyUkryte as (() => void) | undefined)?.(); /* z daleka kart włosów nie widać: gęsta fryzura schodzi z karty (twarzModelu.gestoscZaPlanem) */
    const ly = m.userData.lodyDziecka as (boolean | "glowa" | "T" | "C")[] | undefined;
    if (ly) { // dziecko: widoczność na poziomie (true — jak na planie bliskim), „glowa” — skóra planu bliskiego przycięta do głowy i szyi
      const u = m.userData, w = ly[n], tw = !!g.userData.lodTwarz, jest = w === true || ((w === "glowa" || w === "T") && tw) || (w === "C" && !tw); // „T”/„C”: plan średni z twarzą / bez (dzieckoLod)
      if (u.wlasnaLod) m.visible = jest;
      else if (n === 0) { if (u.widocznyL0 !== undefined) { m.visible = u.widocznyL0 as boolean; delete u.widocznyL0; } }
      else { if (u.widocznyL0 === undefined) u.widocznyL0 = m.visible; m.visible = jest && (u.widocznyL0 as boolean); }
      if (ly[n] === "glowa" && tw && u.geoGlowy && m.geometry !== u.geoGlowy) { u.geoL0 ??= m.geometry; m.geometry = u.geoGlowy as THREE.BufferGeometry; }
      else if (!(ly[n] === "glowa" && tw) && u.geoL0) { m.geometry = u.geoL0 as THREE.BufferGeometry; delete u.geoL0; }
      return;
    }
    const l = m.userData.lod as number | undefined;
    if (l === 1 || l === 2) { m.visible = l === n; return; }
    if (m.name === "krojKolnierza220") { m.visible = n < 2; const mt = m.material as THREE.Material; mt.polygonOffsetFactor = n ? -6 : -2; mt.polygonOffsetUnits = n ? -1500 : -2; return; } /* rzadsza siatka koszulki na planie średnim wystawała spod plisy kolorowymi plamkami */ // 2.2.0: kołnierz klubu także w planie średnim (kamera TV)
    if (m.userData.wszystkieLod) return; // sesja 5 (25.12): czapka zimowa — ta sama bryła na każdym planie (kilka tys. trójkątów; w kadrze TV nie znika)
    if ((n === 1 || (n === 2 && m.userData.dalekoTez)) && m.userData.czesc === "WlosyKarty") { if (m.userData.widocznyL0 !== undefined) { m.visible = m.userData.widocznyL0 as boolean; delete m.userData.widocznyL0; } return; } // długie włosy: karty także na planie średnim (sylwetka fryzury); 2.1.27 — długie i dredy też na planie ogólnym (dalekoTez, twarzModelu)
    if (m.userData.czesc === undefined && !(m as THREE.SkinnedMesh).isSkinnedMesh && m.parent === g) return; // cień pod postacią, rekwizyty sceny — bez zmian
    if (n === 0) { if (m.userData.widocznyL0 !== undefined) { m.visible = m.userData.widocznyL0 as boolean; delete m.userData.widocznyL0; } }
    else if (m.userData.widocznyL0 === undefined) { m.userData.widocznyL0 = m.visible; m.visible = false; }
  });
}

/** Tworzy postać z modelu (zwraca null, gdy model nie jest jeszcze wczytany). */
/** 1.19 C: nadgarstek cywila. Brzeg rękawa kurtki w siatce jest postrzępiony (trójkąty o różnej długości), a dłoń zaczyna się
 *  pod nim — między „zębami” rękawa prześwitywała skóra: ręka wyglądała na uciętą i doklejoną. Wierzchołki dłoni leżące
 *  pod rękawem (odległość do siatki kurtki w pozie spoczynkowej) dostają kolor rękawa — mankiet domyka się równo. */
const ROZMYCIE_MANKIETU = [0.026, 0.034] as const;
function mankietCywila(korzen: THREE.Object3D, kolor: string, skora: THREE.MeshStandardMaterial) {
  let dl: THREE.Mesh | undefined, ko: THREE.Mesh | undefined;
  korzen.traverse((x) => { const m = x as THREE.Mesh; if (!m.isMesh) return; if (m.userData.czesc === "Dlonie") dl = m; else if (m.userData.czesc === "Koszulka") ko = m; });
  if (!dl || !ko) return;
  const g = dl.geometry;
  if (!g.getAttribute("aRekaw")) {
    const pd = g.getAttribute("position"), pk = ko.geometry.getAttribute("position"), a = new Float32Array(pd.count);
    // tylko wierzchołki kurtki w strefie dłoni (pudełko dłoni + 3 cm) — rękaw przy nadgarstku
    g.computeBoundingBox(); const bb = g.boundingBox!.clone().expandByScalar(0.03); 
    // obręcz dłoni leży na brzegu rękawa (te same punkty w pozie spoczynkowej), ale z innymi wagami kości — w ruchu rozjeżdżała się
    // z rękawem w „zęby”. Obręcz dostaje wagi najbliższego wierzchołka rękawa (kości mapowane po nazwie), pas tuż nad nią — kolor rękawu.
    const kIdx: number[] = []; for (let j = 0; j < pk.count; j++) if (bb.containsPoint(new THREE.Vector3(pk.getX(j), pk.getY(j), pk.getZ(j)))) kIdx.push(j);
    const sD = (dl as THREE.SkinnedMesh).skeleton, sK = (ko as THREE.SkinnedMesh).skeleton;
    const siD = g.getAttribute("skinIndex"), swD = g.getAttribute("skinWeight"), siK = ko.geometry.getAttribute("skinIndex"), swK = ko.geometry.getAttribute("skinWeight");
    const mapa = new Map<number, number>(); if (sD && sK) sK.bones.forEach((b, j) => { const i = sD.bones.findIndex((x) => x.name === b.name); if (i >= 0) mapa.set(j, i); });
    for (let i = 0; i < pd.count; i++) {
      const x = pd.getX(i), y = pd.getY(i), z = pd.getZ(i); let d2 = 1, jn = -1;
      for (const j of kIdx) { const dx = pk.getX(j) - x, dy = pk.getY(j) - y, dz = pk.getZ(j) - z; const q = dx * dx + dy * dy + dz * dz; if (q < d2) { d2 = q; jn = j; } }
      const d = Math.sqrt(d2); a[i] = 1 - Math.min(1, Math.max(0, (d - ROZMYCIE_MANKIETU[0]) / (ROZMYCIE_MANKIETU[1] - ROZMYCIE_MANKIETU[0])));
      if (d < 0.003 && jn >= 0 && siD && swD && siK && swK && mapa.size) {
        let ok = true; const nowe: number[] = [];
        for (let c = 0; c < 4; c++) { const w = swK.getComponent(jn, c), b = mapa.get(siK.getComponent(jn, c)); if (w > 0 && b === undefined) ok = false; nowe.push(b ?? 0, w); }
        if (ok) for (let c = 0; c < 4; c++) { siD.setComponent(i, c, nowe[c * 2]); swD.setComponent(i, c, nowe[c * 2 + 1]); }
      }
    }
    if (siD) siD.needsUpdate = true; if (swD) swD.needsUpdate = true;
    g.setAttribute("aRekaw", new THREE.BufferAttribute(a, 1));
  }
  const m = klonMaterialu(skora); m.userData.skoraPostaci = true; m.userData.mankietCywila = true;
  const uK = { value: new THREE.Color(kolor).multiplyScalar(0.93) };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uMankiet = uK;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float aRekaw; varying float vRekaw;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvRekaw = aRekaw;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vRekaw; uniform vec3 uMankiet;").replace("#include <alphamap_fragment>", "#include <alphamap_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, uMankiet, smoothstep(0.35, 0.65, vRekaw));");
  };
  m.customProgramCacheKey = () => "mankietCywila1";
  oznaczTSL(m, "mankiet", { uK }); // P16: port WebGPU
  dl.material = m;
}
/** 2.1.20 (G5.19): długi rękaw na postaci 4K — przedramię pogrubione o grubość tkaniny (po normalnej), żeby przejście
 *  z rękawa koszulki do części „Przedramie” w kolorze rękawa nie robiło schodka przy łokciu. Kopia na rozmiar (pamięć podręczna). */
import { normalneLod, rekawLod, skoraBezUkrytej } from "../mecz2/silnik/obraz/lodPoprawki";
/** G5.19: osoby spoza drużyn z postaci 4K — wyłączone, dopóki generator nie da długich spodni. */
const CYWIL_4K = true;
/** G5.19: indeks trójkątów scalonego LOD wg osoby — zawodnik bez spodni (11), osoba w ubraniu cywilnym bez spodenek (5), getrów (6),
 *  skarpet (7), lajkr (3) i skóry nóg pod spodniami. Pamięć podręczna na geometrię źródłową i wariant. */
/** Kopia siatki z własnym tylko tym, co się po niej podmieni (tu: położenia). Kości, UV i kształty zostają te same — clone() powielał je w pamięci i na karcie dla każdej długości nogawki. */
function naTychSamychDanych(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const w = new THREE.BufferGeometry(); w.name = g.name; for (const k of Object.keys(g.attributes)) w.setAttribute(k, g.attributes[k]); w.setIndex(g.index); for (const q of g.groups) w.addGroup(q.start, q.count, q.materialIndex);
  for (const k of Object.keys(g.morphAttributes) as "position"[]) w.morphAttributes[k] = g.morphAttributes[k]; w.morphTargetsRelative = g.morphTargetsRelative; w.setDrawRange(g.drawRange.start, g.drawRange.count); w.userData = { ...g.userData }; w.boundingBox = g.boundingBox; w.boundingSphere = g.boundingSphere; return w;
}
const LYDKI = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
/** Dalsze plany zawodnika: łydka pod getrem cieńsza o ćwierć promienia — uproszczona skóra nie przebija przez uproszczony getr (wspólna siatka, liczona raz). */
function lydkiPodGetrem(g: THREE.BufferGeometry): THREE.BufferGeometry {
  let w = LYDKI.get(g); if (w) return w; const P = g.getAttribute("position"), nr = g.getAttribute("_czesc"), K = 12, sx = new Float32Array(K), sz = new Float32Array(K), n = new Float32Array(K), D = new Float32Array(P.count * 3); if (!nr) return g; const k = (y: number) => Math.max(0, Math.min(K - 1, Math.round((y / 0.48) * (K - 1)))), lyd = (i: number) => Math.round(nr.getX(i)) === 0 && P.getY(i) < 0.46;
  for (let i = 0; i < P.count; i++) if (lyd(i)) { const q = k(P.getY(i)); sx[q] += Math.abs(P.getX(i)); sz[q] += P.getZ(i); n[q]++; }
  for (let i = 0; i < P.count; i++) { let x = P.getX(i), z = P.getZ(i); const y = P.getY(i); if (lyd(i)) { const q = k(y), t = 0.25 * Math.min(1, Math.max(0, (0.458 - y) / 0.02)), cx = (sx[q] / n[q]) * (x < 0 ? -1 : 1), cz = sz[q] / n[q]; x += (cx - x) * t; z += (cz - z) * t; } D[i * 3] = x; D[i * 3 + 1] = y; D[i * 3 + 2] = z; }
  w = naTychSamychDanych(g); w.setAttribute("position", new THREE.BufferAttribute(D, 3)); w.userData = g.userData; w.boundingSphere = g.boundingSphere; LYDKI.set(g, w); return w;
}
const SR_PRZEDR = new WeakMap<THREE.Object3D, { k: THREE.Color | null }>();
/** Średni kolor tekstury skóry na przedramieniu — do przeliczenia barwy długiego rękawa na dalszych planach. */
function sredniaPrzedramion(sc: THREE.Object3D): THREE.Color | null {
  let z = SR_PRZEDR.get(sc); if (z) return z.k; let g: THREE.BufferGeometry | undefined, t: THREE.Texture | null = null; sc.traverse((x) => { const m = x as THREE.Mesh, mt = m.material as THREE.MeshStandardMaterial | undefined; if (!m.isMesh || !mt || m.geometry.userData.scalone) return; if (mt.name === "Przedramie") g ??= m.geometry; else if (mt.name === "Skora" && mt.map) t ??= mt.map; }); z = { k: g && t ? sredniaTekstury(g, t) : null }; SR_PRZEDR.set(sc, z); return z.k;
}
const LOD_IX = new WeakMap<THREE.BufferGeometry, Partial<Record<"z" | "c" | "zb" | "cb", THREE.BufferAttribute | null>>>();
// 2.1.26 (sesja 5, plaża — zgłoszenia S3: szaro-białe łydki i stopy, potem brak stóp na LOD 1/2): `boso` — z grupy stroju znika getr
// (n 6), który przykrywał skórę łydki (SkoraLod, materiał skóry jak ręce); kostka i stopa (7, 8) zostają dla kształtu stopy, w kolorze skóry.
function indeksLod(src: THREE.BufferGeometry, cywil: boolean, boso = false): THREE.BufferAttribute | null {
  const ix = src.getIndex(), nr = src.getAttribute("_czesc"), P = src.getAttribute("position"); if (!ix || !nr) return ix;
  const zap = LOD_IX.get(src) ?? {}; const kl = ((cywil ? "c" : "z") + (boso ? "b" : "")) as "z" | "c" | "zb" | "cb"; if (zap[kl] !== undefined) return zap[kl]!;
  const stroj = boso && src.userData.scalone !== "SkoraLod";
  const ukryj = (v: number) => { const n = Math.round(nr.getX(v));
    if (boso && P.getY(v) < (stroj ? 0.2 : 0.5)) return true; // 2.2.0: stopa i łydka na każdym planie z siatki „Stopy” (dawniej but w kolorze skóry: czarna podeszwa, szpara w kostce)
    if (!boso && !cywil && src.userData.scalone === "SkoraLod" && P.getY(v) < 0.33) return true; // 2.2.0: łydka zawsze pod getrem (najniższy brzeg 0,34 m) — skóra rzucała na getr cień: ciemne plamy na goleni z daleka
    if (stroj && n === 6) return true; // getr; stopa i kostka (7–8) zostają w kolorze skóry (skoraJednolita.ujednolicSkore)
    return cywil ? n === 5 || n === 6 || n === 7 || n === 3 || (n === 0 && P.getY(v) < 0.98) : n === 11 || (!boso && n === 0 && P.getY(v) < 0.445); }; // łydka pod getrem: z daleka przebijała przez uproszczony getr
  const wy: number[] = []; for (let t = 0; t < ix.count; t += 3) { const a = ix.getX(t), b = ix.getX(t + 1), c = ix.getX(t + 2); if (!(ukryj(a) && ukryj(b) && ukryj(c))) wy.push(a, b, c); }
  const at = wy.length === ix.count ? ix : new THREE.BufferAttribute(P.count > 65535 ? Uint32Array.from(wy) : Uint16Array.from(wy), 1);
  zap[kl] = at; LOD_IX.set(src, zap); return at;
}
/** 2.2.0 UBIÓR: w siatkach planu średniego i dalekiego jedna trzecia trójkątów getra i skarpety miała normalne odwrócone względem ściany
 *  (uproszczenie siatki) — na goleniach ciemne plamy z kamery TV. Normalna wierzchołka zgodna ze średnią swoich ścian; raz na geometrię.
 *  Tak samo barki koszulki (część 4): na prawym barku między kołnierzem a rękawem świecił granatowy trójkąt jak szczelina. */
function naprawNormalneNog(g: THREE.BufferGeometry): void {
  const N = g.getAttribute("normal"), P = g.getAttribute("position"), C = g.getAttribute("_czesc"), I = g.getIndex(); if (!N || !C || !I || g.userData.normalneNog) return; g.userData.normalneNog = true;
  const bark = (i: number) => Math.round(C.getX(i)) === 4 && P.getY(i) > 1.38, noga = (i: number) => { const n = Math.round(C.getX(i)); return (n >= 6 && n <= 8) || bark(i); }, wsp = new Map<string, number>(), id = (i: number) => { if (!bark(i)) return i; const k = `${Math.round(P.getX(i) * 1e4)},${Math.round(P.getY(i) * 1e4)},${Math.round(P.getZ(i) * 1e4)}`, j = wsp.get(k); if (j === undefined) wsp.set(k, i); return j ?? i; }, suma = new Map<number, THREE.Vector3>(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let t = 0; t < I.count; t += 3) { const v = [I.getX(t), I.getX(t + 1), I.getX(t + 2)]; if (!noga(v[0])) continue; a.fromBufferAttribute(P, v[0]); b.fromBufferAttribute(P, v[1]).sub(a); c.fromBufferAttribute(P, v[2]).sub(a); const f = b.clone().cross(c); for (const q of v) { const i = id(q); (suma.get(i) ?? suma.set(i, new THREE.Vector3()).get(i)!).add(f); } }
  const o = new Float32Array(N.count * 3); for (let i = 0; i < N.count; i++) { a.fromBufferAttribute(N, i); const f = suma.get(id(i)); if (f && f.lengthSq() > 1e-16) { f.normalize(); if (f.dot(a) < (bark(i) ? 0.75 : 0.3)) a.copy(f); } o.set([a.x, a.y, a.z], i * 3); }
  g.setAttribute("normal", new THREE.BufferAttribute(o, 3));
}
const REKAW_GEO = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
/** Luz długiego rękawa wzdłuż ramienia [odległość od barku / od łokcia, m → m]: przy końcu krótkiego rękawa materiał wychodzi spod niego na wierzch
 *  (bez schodka w połowie ramienia), dalej zwęża się do nadgarstka. */
const LUZ_RAMIE: [number, number][] = [[0.1, 0.002], [0.112, 0.0035], [0.119, 0.0072], [0.15, 0.0074], [0.22, 0.006], [0.271, 0.0053]], LUZ_PRZEDRAMIE: [number, number][] = [[0, 0.0054], [0.1, 0.0044], [0.2, 0.0034], [0.26, 0.0024]];
const zTablicy = (t: [number, number][], x: number) => { if (x <= t[0][0]) return t[0][1]; for (let k = 1; k < t.length; k++) if (x <= t[k][0]) return t[k - 1][1] + (t[k][1] - t[k - 1][1]) * ((x - t[k - 1][0]) / (t[k][0] - t[k - 1][0])); return t[t.length - 1][1]; };
function rekawNaPrzedramieniu(g: THREE.BufferGeometry): THREE.BufferGeometry {
  let w = REKAW_GEO.get(g); if (w) return w;
  w = naTychSamychDanych(g); const P = w.getAttribute("position"), N = w.getAttribute("normal"), Pn = new Float32Array(P.count * 3), B = [0.236, 1.511, 0.024], L = [0.413, 1.306, 0.021], D = [0.556, 1.17, 0.223]; // staw barkowy, łokieć, nadgarstek w pozie A
  const os = (a: number[], b: number[]) => { const v = b.map((x, k) => x - a[k]), d = Math.hypot(...v); return { a, u: v.map((x) => x / d), d }; }, r = os(B, L), q = os(L, D), rzut = (o: typeof r, x: number, y: number, z: number) => (x - o.a[0]) * o.u[0] + (y - o.a[1]) * o.u[1] + (z - o.a[2]) * o.u[2];
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), s = rzut(r, Math.abs(x), y, z), gr = s < r.d ? zTablicy(LUZ_RAMIE, s) : zTablicy(LUZ_PRZEDRAMIE, Math.max(0, rzut(q, Math.abs(x), y, z))); Pn[i * 3] = x + N.getX(i) * gr; Pn[i * 3 + 1] = y + N.getY(i) * gr; Pn[i * 3 + 2] = z + N.getZ(i) * gr; }
  w.setAttribute("position", new THREE.BufferAttribute(Pn, 3)); w.userData = { ...g.userData, wspolny: true, skoraPodRekawem: P }; REKAW_GEO.set(g, w); return w;
}
/** Skóra dalszych planów: płaski kolor ciała osoby i średnia jasność tekstury na twarzy, rękach i nogach. */
export interface SkoraLodU extends MapaTwarzyLod { uSkoraL: { value: THREE.Color }; uSrL: { value: THREE.Vector3 } }
/** 2.2.0: plan średni i daleki — rękaw, termo i rękawice leżą na siatce skóry; ich kolor nie przechodzi przez teksturę skóry, więc termo ma
 *  dokładnie kolor koszulki (zasada wspólna: 11 × 11, hala, plaża). */
function tkaninaNaSkorzeLod(m: THREE.Material, mankiet: THREE.Color | null, lajkryDo: number, lajkry: string): void {
  const lj = new THREE.Color(lajkry); if (lj.r * 0.3 + lj.g * 0.59 + lj.b * 0.11 > 0.5) lj.multiplyScalar(0.5); else lj.multiplyScalar(0.62).addScalar(0.02); const uLK = { value: lj }; // o ton inne niż spodenki — jak z bliska (bielizna3d)
  const uM = { value: mankiet ?? new THREE.Color(-1, -1, -1) }, uL = { value: lajkryDo }, sL: SkoraLodU = { uSkoraL: { value: new THREE.Color(-1, -1, -1) }, uSrL: { value: new THREE.Vector3(1, 1, 1) }, ...mapaTwarzyLod() }; m.userData.skoraLodU = sL; m.userData.uLajL = uL; // wartości wpisuje skoraJednolita.ujednolicSkore
  m.onBeforeCompile = (sh) => { sh.uniforms.uMankL = uM; sh.uniforms.uLajL = uL; sh.uniforms.uLajK = uLK; Object.assign(sh.uniforms, sL);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 aTkan; attribute vec3 aSpo; varying vec4 vTkan; varying vec3 vTkPozL; varying vec3 vSpoL;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvTkan = aTkan; vTkPozL = position; vSpoL = aSpo;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec4 vTkan; varying vec3 vTkPozL; varying vec3 vSpoL; uniform float uLajL; uniform vec3 uLajK; uniform vec3 uMankL; uniform vec3 uSkoraL; uniform vec3 uSrL; uniform sampler2D uTwarzL; uniform float uTwarzJ; float gWlL = 0.0;\n" + GLSL_TWARZ_LOD).replace("#include <color_fragment>", `if (uSkoraL.x >= 0.0) { float yL = vTkPozL.y, xL = abs(vTkPozL.x), lT = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15)), tw = smoothstep(1.56, 1.66, yL) * step(xL, 0.2), lS = max(1e-4, mix(xL > 0.2 ? uSrL.y : uSrL.z, uSrL.x, tw)); // jeden odcień skóry całego ciała jak z bliska; z tekstury zostaje światłocień, na twarzy też część barwy (usta, policzki)
  diffuseColor.rgb = mix(uSkoraL * pow(clamp(lT / lS, 0.25, 1.4), 0.75), diffuseColor.rgb * dot(uSkoraL, vec3(0.3, 0.55, 0.15)) / lS, 0.3 * tw);
  diffuseColor.rgb *= 1.0 - 0.38 * exp(-pow((yL - 1.631) / 0.022, 2.0)) * smoothstep(0.075, 0.035, xL) * smoothstep(0.0, 0.04, vTkPozL.z); } // cień pod brodą
vec3 skL = diffuseColor.rgb;\n#include <color_fragment>
if (vTkan.w > 0.5) { diffuseColor.rgb = vTkan.rgb / vTkan.w; float axL = abs(vTkPozL.x);
  if (uMankL.x >= 0.0 && axL > 0.4 && (axL - 0.417) * 0.587 - (vTkPozL.y - 1.278) * 0.567 + (vTkPozL.z - 0.088) * 0.578 > 0.182) diffuseColor.rgb = uMankL; }
else if (vTkPozL.y < 1.5) diffuseColor.rgb = skL; // mankiet długiego rękawa (rekawDlugi3d); przejście tkanina–skóra bez mnożnika tkaniny (jasny pasek na udzie pod nogawką)
if (uLajL > 0.0 && abs(vTkPozL.x) < 0.3 && vTkPozL.y > uLajL && vTkPozL.y < 0.95) diffuseColor.rgb = uLajK; // lajkry na udzie na piksel (rzędy siatki są co kilka centymetrów)
if (vTkan.w > 0.001 && abs(vTkPozL.x) < 0.3 && vTkPozL.y < uLajL) diffuseColor.rgb = skL; // krótkie lajkry kończą się z nogawką także z daleka; 2.3.0: bez smugi z barwienia między rzędami siatki
{ vec2 uvL = twLod(vSpoL), dxL = dFdx(uvL), dyL = dFdy(uvL); if (abs(dxL.x) > 0.4) dxL.x = 0.0; if (abs(dyL.x) > 0.4) dyL.x = 0.0; // twarz z mapy tej osoby (twarzMeczu/wypiekTwarzy): brwi, oczy, usta, zarost i linia włosów jak z bliska
  vec4 tL = textureGrad(uTwarzL, uvL, dxL, dyL); if (uTwarzJ > 0.5 && vSpoL.y > 1.556 && tL.a > 0.04) { vec3 kL = tL.rgb / tL.a; float wTL = smoothstep(1.558, 1.585, vSpoL.y); kL *= kL; diffuseColor.rgb = mix(diffuseColor.rgb, kL, wTL); gWlL = wTL * smoothstep(0.6, 0.35, dot(kL, vec3(0.3, 0.55, 0.15)) / max(1e-4, dot(uSkoraL, vec3(0.3, 0.55, 0.15)))); } }`)
      .replace("#include <aomap_fragment>", "#include <aomap_fragment>\nif (uSkoraL.x >= 0.0 && (vTkan.w < 0.5 || (abs(vTkPozL.x) < 0.3 && vTkPozL.y < uLajL))) { " + swiatloKarnacji("1.0 - gWlL") + " }");
  };
  m.customProgramCacheKey = () => "tkaninaSkoraLod14";
}
/** 2.2.0: szew rękawa we wzorze „rekaw” (|x| w spoczynku) — lekko pochylony, przy pasze dalej od tułowia: pionowa granica 0,21 m szła tam po boku tułowia, styczna do siatki, i na rzadkiej siatce
 *  dalszego planu wychodziły zęby. Ta sama linia z bliska, z daleka i w porcie WebGPU (portyPostaci). */
const SZEW_REKAWA = (p: string) => `(0.21 + 0.32 * (1.43 - ${p}.y))`;
/** 2.1.20 (sesja 5): wzór koszulki na LOD 1/2 liczony na piksel (pasy, rękawy, projekt kompletu z tekstury — ten sam rzut co
 *  materialStroju), nie w kolorach wierzchołków (rzadkie wierzchołki LOD dawały z pasów przypadkowe plamy, zgłoszenie sesji 4:
 *  skok w kadrze TV przy zmianie poziomu). Korpus koszulki ma biały kolor wierzchołka i aWzorL = 1. WebGPU: port „strojLod”. */
/** Cecha wzoru koszulki LOD: 1 + 10 × odległość (m) wierzchołka od brzegu wycięcia szyi; shader maluje z niej równy pasek ściągacza (z samych
 *  wierzchołków wychodziły trójkąty siatki). 0 — inne części stroju. */
const CECHA_LOD = new WeakMap<THREE.BufferGeometry, Float32Array>();
/** Krawędzie brzegu (użyte raz) wybranej części scalonej siatki; `id` — wierzchołek po sklejeniu powtórzonych położeń. */
function brzegiCzesciLod(src: THREE.BufferGeometry, czesc: number): [number, number][] {
  const P = src.getAttribute("position"), nr = src.getAttribute("_czesc"), ix = src.getIndex(); if (!nr || !ix) return [];
  const id = new Int32Array(P.count), poz = new Map<string, number>(), kraw = new Map<string, [number, number, number]>(); for (let i = 0; i < P.count; i++) { const k = `${Math.round(P.getX(i) * 1e4)},${Math.round(P.getY(i) * 1e4)},${Math.round(P.getZ(i) * 1e4)}`, j = poz.get(k); if (j === undefined) poz.set(k, i); id[i] = j ?? i; }
  for (let t = 0; t < ix.count; t += 3) { const v = [ix.getX(t), ix.getX(t + 1), ix.getX(t + 2)]; if (!v.every((q) => Math.round(nr.getX(q)) === czesc)) continue; for (let q = 0; q < 3; q++) { const a = id[v[q]], b = id[v[(q + 1) % 3]], k = a < b ? `${a},${b}` : `${b},${a}`, e = kraw.get(k); if (e) e[2]++; else kraw.set(k, [a, b, 1]); } }
  return [...kraw.values()].filter((e) => e[2] === 1).map((e) => [e[0], e[1]]);
}
const BRZEG_NOG_LOD = new WeakMap<object, number>();
/** Najwyższy punkt dolnego brzegu nogawki na uproszczonej siatce [m]. */
function brzegNogawkiLod(g: THREE.BufferGeometry): number {
  const P = g.getAttribute("position"), kl = (P as THREE.BufferAttribute).array as unknown as object; let w = BRZEG_NOG_LOD.get(kl); if (w !== undefined) return w; w = 0; for (const [a, b] of brzegiCzesciLod(g, 5)) for (const i of [a, b]) if (P.getY(i) < 0.82) w = Math.max(w, P.getY(i)); BRZEG_NOG_LOD.set(kl, w); return w;
}
const DEKOLT_LOD = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
/** Dekolt koszulki na dalszych planach dosunięty do szyi tak jak z bliska (tam kołnierz leży na szyi) — uproszczona siatka miała wycięcie o kilka centymetrów szersze i niższe. */
function dekoltLod(g: THREE.BufferGeometry): THREE.BufferGeometry {
  let w = DEKOLT_LOD.get(g); if (w) return w; const P = g.getAttribute("position"), nr = g.getAttribute("_czesc"), ZC = 0.03, K = 24, r = new Float32Array(K), y = new Float32Array(K), n = new Float32Array(K), kat = (i: number) => Math.atan2(P.getX(i), P.getZ(i) - ZC);
  for (const [a, b] of brzegiCzesciLod(g, 4)) for (const i of [a, b]) { if (P.getY(i) < 1.45 || Math.abs(P.getX(i)) > 0.16) continue; const k = ((Math.round((kat(i) / (2 * Math.PI)) * K) % K) + K) % K; r[k] += Math.hypot(P.getX(i), P.getZ(i) - ZC); y[k] += P.getY(i); n[k]++; }
  if (!nr || n.reduce((a, b) => a + b, 0) < 8) { DEKOLT_LOD.set(g, g); return g; } for (let k = 0; k < K; k++) if (n[k]) { r[k] /= n[k]; y[k] /= n[k]; } for (let q = 0; q < K; q++) for (let k = 0; k < K; k++) if (!r[k]) { const a = (k + 1) % K, b = (k + K - 1) % K; if (r[a] || r[b]) { r[k] = r[a] || r[b]; y[k] = y[a] || y[b]; } }
  for (let p = 0; p < 2; p++) for (const T of [r, y]) { const c = T.slice(); for (let k = 0; k < K; k++) T[k] = (c[(k + K - 1) % K] + 2 * c[k] + c[(k + 1) % K]) / 4; } const odc = (T: Float32Array, a: number) => { const q = ((a / (2 * Math.PI)) * K + K * 4) % K, i = Math.floor(q), f = q - i; return T[i] * (1 - f) + T[(i + 1) % K] * f; };
  const D = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { let x = P.getX(i), yy = P.getY(i), z = P.getZ(i); if (Math.round(nr.getX(i)) === 4 && yy > 1.42 && Math.abs(x) < 0.2) { const a = kat(i), q = Math.hypot(x, z - ZC), r0 = odc(r, a), y0 = odc(y, a), od = Math.hypot(Math.max(0, q - r0), Math.max(0, y0 - yy) * 0.6), t = Math.max(0, 1 - od / 0.06), v = t * t * (3 - 2 * t), dr = Math.min(0, rDekoltu(a) - r0) * v, dy = Math.max(0, yDekoltu(a) - y0) * v; if (v > 0) { const f = Math.max(0.02, q + dr) / Math.max(0.02, q); x *= f; z = ZC + (z - ZC) * f; yy += dy; } } D[i * 3] = x; D[i * 3 + 1] = yy; D[i * 3 + 2] = z; }
  w = naTychSamychDanych(g); w.setAttribute("position", new THREE.BufferAttribute(D, 3)); w.userData = g.userData; w.boundingSphere = g.boundingSphere; DEKOLT_LOD.set(g, w); return w;
}
const CECHA_LOD_N = new WeakMap<THREE.BufferGeometry, Float32Array>();
/** `numer` — dodatkowo −1 na spodenkach (część 5): tam shader maluje numer na nogawce (2.3.0). */
function cechaWzoruLod(src: THREE.BufferGeometry, numer = false): Float32Array {
  if (numer) { let n = CECHA_LOD_N.get(src); if (!n) { n = cechaWzoruLod(src).slice(); const nr = src.getAttribute("_czesc"); if (nr) for (let i = 0; i < n.length; i++) if (Math.round(nr.getX(i)) === 5) n[i] = -1; CECHA_LOD_N.set(src, n); } return n; }
  let w = CECHA_LOD.get(src); if (w) return w; const P = src.getAttribute("position"), nr = src.getAttribute("_czesc"), ix = src.getIndex(); w = new Float32Array(P.count); CECHA_LOD.set(src, w); if (!nr || !ix) return w;
  const kosz = (v: number) => Math.round(nr.getX(v)) === 4, id = new Int32Array(P.count), poz = new Map<string, number>(), kraw = new Map<string, [number, number, number]>();
  for (let i = 0; i < P.count; i++) { const k = `${Math.round(P.getX(i) * 1e4)},${Math.round(P.getY(i) * 1e4)},${Math.round(P.getZ(i) * 1e4)}`, j = poz.get(k); if (j === undefined) poz.set(k, i); id[i] = j ?? i; }
  for (let t = 0; t < ix.count; t += 3) { const v = [ix.getX(t), ix.getX(t + 1), ix.getX(t + 2)]; if (!v.every(kosz)) continue; for (let q = 0; q < 3; q++) { const a = id[v[q]], b = id[v[(q + 1) % 3]], k = a < b ? `${a},${b}` : `${b},${a}`, e = kraw.get(k); if (e) e[2]++; else kraw.set(k, [a, b, 1]); } }
  const brz: [THREE.Vector3, THREE.Vector3][] = [], pkt = (i: number) => new THREE.Vector3().fromBufferAttribute(P as THREE.BufferAttribute, i), l = new THREE.Line3(), c = new THREE.Vector3();
  for (const [a, b, n] of kraw.values()) if (n === 1 && P.getY(a) > 1.45 && P.getY(b) > 1.45 && Math.abs(P.getX(a)) < 0.16 && Math.abs(P.getX(b)) < 0.16) brz.push([pkt(a), pkt(b)]);
  for (let i = 0; i < P.count; i++) if (kosz(i)) { let d = 0.4; const p = pkt(i); if (p.y > 1.35 && Math.abs(p.x) < 0.26) for (const [a, b] of brz) { l.set(a, b).closestPointToPoint(p, true, c); d = Math.min(d, c.distanceTo(p)); } w[i] = 1 + 10 * d; }
  return w;
}
function wzorStrojuLod(m: THREE.Material, o: OpcjeModelu, dod: string, pr: ProjektTekstura | undefined, kol: THREE.Color, lam: THREE.Color | null, nadr?: NadrukKoszulki): void {
  const uWzor = { value: kodWzoru(o.wzor) }, uDod = { value: new THREE.Color(dod) }, uKosz = { value: new THREE.Color(o.koszulka) }, uKolL = { value: kol }, uLamL = { value: lam ?? new THREE.Color(o.koszulka) }, uLamS = { value: lam ? 0.118 : 9 };
  const uProj = pr?.gotowe ?? { value: 0 }, rz = [RZUT_K.x0, RZUT_K.y1, RZUT_K.s] as [number, number, number];
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uWzorL: uWzor, uDodL: uDod, uKoszL: uKosz, uKolL, uLamL, uLamS, uProjL: uProj, uRzutL: { value: new THREE.Vector3(...rz) }, uTexL: { value: pr?.tex ?? null } }, nadr ? uniformyNadruku(nadr) : {}, o.piers ? uniformyPiersi(o.piers) : {});
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float aWzorL; varying float vWzorL; varying vec3 vPozL;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvWzorL = aWzorL; vPozL = position;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vWzorL; varying vec3 vPozL; uniform float uWzorL; uniform vec3 uDodL; uniform vec3 uKoszL; uniform vec3 uKolL; uniform vec3 uLamL; uniform float uLamS; uniform float uProjL; uniform vec3 uRzutL;" + WZOR_STROJU_GLSL + (o.piers ? PIERS_GLSL : "") + (pr ? " uniform sampler2D uTexL;" : "") + (nadr ? NADRUK_GLSL : ""))
      .replace("#include <color_fragment>", `#include <color_fragment>
${nadr ? "if (vWzorL < -0.5) diffuseColor.rgb = nadrukNog(diffuseColor.rgb, vPozL); else " : ""}if (vWzorL > 0.5) {
  vec3 cw = uKoszL; float ax = abs(vPozL.x);
  if (uWzorL > 0.5 && uWzorL < 1.5) cw = mix(cw, uDodL, pasyPionowe(vPozL.x, ax)); else if (uWzorL > 1.5 && uWzorL < 2.5) cw = mix(cw, uDodL, polaRekawow(ax, ${SZEW_REKAWA("vPozL")}, vPozL.y)); else if (uWzorL > 2.5) cw = mix(cw, uDodL, wzorStroju(uWzorL, vPozL, vPozL.x));${o.piers ? "\n  cw = piersKoszulki(cw, vPozL, vPozL.x);" : ""}
  ${pr ? `if (uProjL > 0.5) { float przod = smoothstep(-0.12, 0.12, (vPozL.z - 0.02) * 3.0);
    float xW = vPozL.y < 1.362 && ax < 0.24 ? clamp(vPozL.x, -0.187, 0.187) : vPozL.x; vec2 uP = clamp(vec2((xW - uRzutL.x) / uRzutL.z, (uRzutL.y - vPozL.y) / uRzutL.z), 0.002, 0.998), uT = clamp(vec2((-xW - uRzutL.x) / uRzutL.z, (uRzutL.y - vPozL.y) / uRzutL.z), 0.002, 0.998);
    cw = mix(texture2D(uTexL, vec2(0.5 + uT.x * 0.5, 1.0 - uT.y * 0.5)).rgb, texture2D(uTexL, vec2(uP.x * 0.5, 1.0 - uP.y * 0.5)).rgb, przod); }` : ""}${nadr ? "\n  cw = nadruk(cw, vPozL, 1.0);" : ""}
  if (vWzorL < 1.17) cw = uKolL; else if (ax > 0.236 && dot(vec3(ax, vPozL.yz) - vec3(0.236, 1.511, 0.024), vec3(0.653, -0.757, -0.011)) > uLamS) cw = uLamL; // ściągacz przy szyi i lamówka krótkiego rękawa
  float mxW = max(cw.r, max(cw.g, cw.b)); if (mxW > 0.8) cw *= 0.8 / mxW; diffuseColor.rgb *= cw; // biel dzianiny jak z bliska
}`);
  };
  const kl = `strojLod3-${pr ? 1 : 0}${nadr ? "n" : ""}${o.piers ? "p" : ""}`; m.customProgramCacheKey = () => kl;
  oznaczTSL(m, "strojLod", { uWzor, uDod, uKosz, uKolL, uLamL, uLamS, projekt: pr, nadruk: nadr, rzut: rz });
}
/** 2.1.27 (G135): górny brzeg getra „do kolana” postaci 4K — pod rzepką i guzowatością piszczeli (pomiar modelu: staw 0,558 m, skóra
 *  ważona kością podudzia ≥ 0,95 do 0,49 m). Dawny brzeg siatki 0,53 m leżał na stawie (zygzak w zgięciu). */
export const BRZEG_GETRA_Y = 0.48;
/** 2.1.27 (G135 cz. 5): getr 4K jednym kawałkiem materiału — siatka z powierzchni nogi (getrZeSkory.ts) zamiast tuby modelu. */
function getrJednymKawalkiem(korzen: THREE.Object3D): void {
  let getr: THREE.SkinnedMesh | undefined, sk: THREE.SkinnedMesh | undefined;
  korzen.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh) return; const n = (m.material as THREE.Material | undefined)?.name; if (n === "Getry") getr ??= m; else if (n === "Skora" && !m.geometry.getAttribute("_czesc")) sk ??= m; });
  if (!getr || !sk || !getr.geometry.userData?.skoraPod) return;
  const kg = getr.skeleton?.bones ?? [], ks = sk.skeleton?.bones ?? []; if (kg.length !== ks.length || kg.some((b, i) => b !== ks[i])) return; // wagi skóry wprost: te same kości w tej samej kolejności
  // 2.2.0 UBIÓR: getr także z powierzchni uda (część „Lajkry” od 0,62 m), skarpeta przedłużona pod getr cięty
  let udo: THREE.SkinnedMesh | undefined; const te = (m: THREE.SkinnedMesh) => m.skeleton.bones.length === ks.length && m.skeleton.bones.every((b, i) => b === ks[i]);
  korzen.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh || !te(m)) return; const n = (m.material as THREE.Material | undefined)?.name; if (n === "Lajkry") udo ??= m; else if (n === "Skarpety") m.geometry = skarpetaPodGetrem(m.geometry, sk!.geometry); });
  const g = getrZeSkory(sk, getr, udo); if (g) { getr.geometry = g; getr.userData.zeSkory = true; } // znacznik na siatce (geometrię podmienia później zagęszczenie opasek)
}
/** getrJednymKawalkiem w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function getrJednymKawalkiemKroki(korzen: THREE.Object3D): Promise<void> {
  let getr: THREE.SkinnedMesh | undefined, sk: THREE.SkinnedMesh | undefined;
  if (pora()) await oddechKroku(); korzen.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh) return; const n = (m.material as THREE.Material | undefined)?.name; if (n === "Getry") getr ??= m; else if (n === "Skora" && !m.geometry.getAttribute("_czesc")) sk ??= m; });
  if (pora()) await oddechKroku(); if (!getr || !sk || !getr.geometry.userData?.skoraPod) return;
  if (pora()) await oddechKroku(); const kg = getr.skeleton?.bones ?? [], ks = sk.skeleton?.bones ?? []; if (pora()) await oddechKroku(); if (kg.length !== ks.length || kg.some((b, i) => b !== ks[i])) return; // wagi skóry wprost: te same kości w tej samej kolejności
  // 2.2.0 UBIÓR: getr także z powierzchni uda (część „Lajkry” od 0,62 m), skarpeta przedłużona pod getr cięty
  if (pora()) await oddechKroku(); let udo: THREE.SkinnedMesh | undefined; if (pora()) await oddechKroku(); const te = (m: THREE.SkinnedMesh) => m.skeleton.bones.length === ks.length && m.skeleton.bones.every((b, i) => b === ks[i]);
  if (pora()) await oddechKroku(); korzen.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh || !te(m)) return; const n = (m.material as THREE.Material | undefined)?.name; if (n === "Lajkry") udo ??= m; else if (n === "Skarpety") m.geometry = skarpetaPodGetrem(m.geometry, sk!.geometry); });
  if (pora()) await oddechKroku(); const g = (await getrZeSkoryKroki(sk, getr, udo)); if (pora()) await oddechKroku(); if (g) { if (pora()) await oddechKroku(); getr.geometry = g; if (pora()) await oddechKroku(); getr.userData.zeSkory = true; } // znacznik na siatce (geometrię podmienia później zagęszczenie opasek)
}
export function stworzModel(o: OpcjeModelu): { g: THREE.Group; rig: Rig } | null {
  // 2.1.20 (sesja 5, G5.19): osoby spoza drużyn (sztab, trener, ochrona, policja, sędziowie w dresie, dziennikarze) — ta sama
  // postać 4K co zawodnik: długi rękaw (kurtka/bluza z ubioru roli) i długie spodnie z warstw nóg w kolorze spodni.
  // Dawny model cywila (kurtka MakeHuman) zostaje tylko awaryjnie, gdy postać 4K nie jest wczytana.
  // długie spodnie: część „Spodnie” z generatora 4K (od pasa do kostki, 12 mm nad skórą) — spodenki, lajkry, getry i skarpety pod nią ukryte
  const c4k = CYWIL_4K && !!o.cywil && !!gltf, dlugi = !!o.dlugiRekaw || (c4k && o.dlugiRekaw !== false);
  const zrodlo = o.cywil && !c4k ? gltfCywil : gltf;
  if (!zrodlo) return null;
  const g = new THREE.Group();
  const korzen = SkeletonUtils.clone(zrodlo.scene); g.add(korzen); zageszczSkoreKolana(korzen); /* 2.1.27 (G135 cz. 4): gęsta skóra kolana 4K (raz na wspólną geometrię) */ getrJednymKawalkiem(korzen); /* 2.1.27 (G135): równy pierścień górnego brzegu getra 4K (raz na wspólną geometrię) */ korzen.userData.boso = !!o.boso; // 2.1.20: plaża — sprzęt i warstwy ubioru bez getrów, ochraniaczy i skarpet (sprzet3d, ubior3d)
  if (o.dna == null && o.osoba === "trener-moj" && dnaTreneraGracza != null) o = { ...o, dna: dnaTreneraGracza }; // sceny bez stanu gry (konferencja, rozmowa)
  if (!o.budowa && o.osoba === "trener-moj" && budowaTreneraGracza) o = { ...o, budowa: budowaTreneraGracza };
  const h0 = o.dna != null ? o.dna >>> 0 : haszDna(o.osoba ?? `seed:${o.seed}`), styl = stylZDna(h0, o.rola, o.wiek ?? (o as { twarzOs?: { wiek?: number } }).twarzOs?.wiek ?? wiekZRejestru(h0) ?? (o.rola ? wiekDomyslny(h0, o.rola) : undefined));
  const lekka = !!o.lekka; g.userData.lod = o.lod ?? 0; // 2.1.20: poziom szczegółu (twarzModelu: karty włosów tylko na poziomach 0–1)
  const M = lekka ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial;
  const dod = o.dodatek ?? o.spodenki;
  // 2.3.0: numer i nazwisko w tkaninie koszulki (nadrukKoszulki.ts) na każdym poziomie szczegółu; numer na prawej nogawce, gdy ma go komplet
  const nap = (o.projekt ?? o.piers)?.napisy, dsNr = !lekka && !o.cywil ? (o.projekt?.tex.image as { dataset?: { numer?: string } } | undefined) : undefined;
  const nadr = o.nr > 0 && typeof document !== "undefined" ? nowyNadruk({ lekka, przod: nap?.przod, nogawka: o.cywil || (o.osoba && nadrukiZawodnika(o.osoba)?.numerSpodenki === false) ? null : nap?.spodenki ?? kontrast(o.spodenki), waga: () => (dsNr?.dataset?.numer ? 0 : 1) }) : undefined; // numer w projekcie kompletu — bez drugiego
  let matNr: NonNullable<Rig["stroj"]>["nr"];
  if (nadr) { const kolor = nap?.kolor ?? kontrast(o.koszulka); matNr = { nadruk: nadr, nr: o.nr, nazwisko: o.nazwisko, kolor, kroj: o.krojNapisu ?? (o.dna != null ? cechyWygladu(o.dna).krojNapisu : undefined), // 2.1.10: krój z kreatora / DNA (mecz: krój drużyny wg przepisów)
    obwodka: nap ? nap.obwodka : o.wzor === "pasy" ? (kolor === "#ffffff" ? "#151515" : "#ffffff") : null, pole: nap ? nap.pole : wzorZPolem(o.wzor) ? o.koszulka : null }; nadr.maluj(matNr); }
  const matKosz = materialStroju(o.koszulka, dod, o.wzor, lekka, lekka || o.cywil ? undefined : o.projekt, nadr, lekka && !o.cywil ? o.piers : undefined); // wspólny dla tułowia i (przy długim rękawie) przedramion
  // długi rękaw przy wzorze „rekaw” (inne rękawy: kurtka pod kamizelką służb / plastronem fotoreportera, koszulka z rękawami w
  // kolorze dodatku): przedramię w kolorze RĘKAWA, nie tułowia — dawniej rękaw do łokcia w dodatku, a od łokcia w kolorze kamizelki
  let matRekawaC: THREE.Material | undefined;
  const matRekawa = () => o.wzor !== "rekaw" ? matKosz : (matRekawaC ??= materialStroju(dod, dod, "jednolity", lekka));
  let matSpod: THREE.Material | undefined, matGetry: THREE.Material | undefined, matSkarpet: THREE.Material | undefined;
  const skarp = skarpetyDomyslne({ ...o, rola: o.rola }); // łatka 1.4: nawyk skarpet (cięte + antypoślizgowe / klasyczne)
  // jeden materiał skóry na postać (skóra, przedramiona, dłonie, „włosy” łysych); mapa skóry szukana raz na model
  let matSkory: THREE.Material | null = null;
  function skora() {
    if (matSkory) return matSkory;
    const zr = zrodlo as GLTF & { _mapaSkory?: THREE.Texture | null };
    if (zr._mapaSkory === undefined) { zr._mapaSkory = null; zr.scene.traverse((x) => { const mm = (x as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (mm && mm.name === "Skora" && mm.map) { zr._mapaSkory = mm.map; mm.map.anisotropy = 8; } }); } // anizotropia: skóra ostra pod kątem kamery TV (audyt silnika)
    matSkory = new M({ color: odcienSkory(o.skora), map: zr._mapaSkory }); if ("roughness" in matSkory) (matSkory as THREE.MeshStandardMaterial).roughness = SZORSTKOSC_SKORY;
    if (!lekka) nalozMikrostruktureSkory(matSkory); // 2.1.20 (sesja 5, E2): skóra 4K — pory i mikrorelief (postac4k/skora4k)
    matSkory.userData.skoraPostaci = true; return matSkory; // skoraJednolita: źródło koloru skóry całego ciała
  }
  // korki (korki3d): jeden wariant kołków wg nawierzchni/roli, reszta usuwana z klonu; cholewka z rysunkiem (kolor, akcent, rant)
  const rodzajK: RodzajKorkow | null = o.korki !== undefined ? o.korki ?? (korkiDlaRoli(o.rola, o.cywil) ? "IC" : null) : /* zawodnik „bez kołków” = halówki */ (() => { const r = korkiDlaRoli(o.rola, o.cywil); const pr = r && o.dna != null ? cechyWygladu(o.dna).podeszwa : null; return pr ?? r; })(); // 2.1.10: podeszwa z kreatora (sceny bez kompletu meczowego)
  const nogaDy = o.cywil ? 0 : Math.max(0, brzegNogawkiOsoby(h0, o.boso ? "plaza" : rodzajK === "IC" ? "hala" : "boisko", haszDna(`kroj:${o.koszulka}${o.spodenki}`)) - KROJ_SPODENEK.brzeg); nogawkaOsoby(korzen, nogaDy); // długość spodenek: dyscyplina, krój kompletu, osoba
  // hala: osobna para zawodnika (ta sama marka, inny model i kolory) — sceny halowe podają komplet z boiska i podeszwę IC
  const hal = rodzajK === "IC" && o.butyWzor?.id && !/ Hala$/.test(o.butyWzor.spod?.model ?? "") ? halowkiOsoby(o.butyWzor.id) : null;
  const sportowe = !o.butyWzor && !o.boso && (!o.cywil || !o.ubranie || /^dres/.test(o.ubranie.spodnie ?? "")); // 2.2.0: przy dresie (i zawodnik bez danych pary) buty z marką i szwami, nie gładka bryła; garnitur, mundur i jeansy — jak dotąd
  const kolB = koloryButow(hal?.kolor ?? o.buty ?? KORKI[(h0 >>> 2) % KORKI.length], hal?.akcent ?? o.butyAkcent, rodzajK, h0, hal?.wzor ?? o.butyWzor ?? (sportowe ? butySportoweOsoby(h0, o.buty) : undefined));
  if (o.cywil && o.ubranie && !o.butyWzor && !sportowe) { const q = new THREE.Color(kolB.gorna), jas = q.r * 0.3 + q.g * 0.59 + q.b * 0.11, ciem = jas < 0.16; kolB.akcent = `#${q.clone().lerp(new THREE.Color(ciem ? "#6b6f75" : "#2a2c30"), ciem ? 0.16 : 0.12).getHexString()}`; kolB.cywil = true; kolB.podeszwa = kolB.kolki = ciem ? "#17181a" : "#ecebe6"; } // plan 9.6: buty cywilne i służbowe — ton w ton, ciemna guma pod ciemnymi
  const modelB = modelButa(kolB, !!o.cywil), rodzajS = rodzajK ?? "IC"; // „bez kołków” (null: kariera halowa, sztab, cywile) — płaska podeszwa, nie but bez spodu; bryła, wiązanie i materiał buta wprost z danych pary (karta sprzętu = model 3D)
  const zbedneKorki: THREE.Object3D[] = [], poziom = o.lod ?? 0, lodScalone: THREE.SkinnedMesh[] = [];
  korzen.traverse((ob) => {
    const sm = ob as THREE.SkinnedMesh; if (!sm.isMesh) return;
    if (sm.geometry.userData.scalone) { lodScalone.push(sm); return; } // 2.1.20: poziomy LOD 1/2 (scripts/postac4k/lod.mjs) — po pętli
    if (o.boso && (sm.userData.rodzajKorkow || /^(Buty|KolnierzButa|Sznurowki|Getry|Skarpety)$/.test((sm.material as THREE.Material).name))) { sm.visible = false; if (sm.userData.rodzajKorkow) { zbedneKorki.push(sm); return; } } // 2.1.20: boso (plaża)
    if (sm.userData.rodzajKorkow) {
      if (sm.userData.rodzajKorkow !== rodzajS) { zbedneKorki.push(sm); return; }
      sm.geometry = ksztaltButa(sm.geometry, modelB, kolB.spod?.model);
      sm.material = materialyPodeszwy(kolB, rodzajS, lekka); sm.userData.czesc = "Korki"; sm.castShadow = false; sm.receiveShadow = false;
      sm.frustumCulled = true; sm.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 2.2); return;
    }
    sm.castShadow = !lekka; sm.receiveShadow = false;
    // odrzucanie poza kadrem: sfera z zapasem na pozy (parada, leżenie, ręce w górze) zamiast frustumCulled = false
    sm.frustumCulled = true; sm.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 2.2);
    const nazwa = (sm.material as THREE.Material).name; sm.userData.czesc = nazwa; // część ciała/stroju — materiały są podmieniane (twarzModelu.ts rozpoznaje skórę i włosy)
    if (nazwa === "Buty" || nazwa === "Sznurowki" || nazwa === "KolnierzButa") sm.geometry = ksztaltButa(sm.geometry, modelB);
    if (nazwa === "Koszulka") { sm.material = matKosz; const hd = sm.geometry.userData.hdGeo as THREE.BufferGeometry | undefined; if (!lekka && hd) { sm.userData.geoBaza = sm.geometry; sm.geometry = hd; sm.userData.geoHD = hd; } } // 2.1.18: koszulka HD (koszulkaHD) — LOD: baza daleko
    else if (nazwa === "Spodenki") { sm.material = matSpod ??= new M({ color: o.spodenki }); if (!c4k) matSpod.side = THREE.DoubleSide; /* noga w górze, wślizg: widać wnętrze nogawki, nie trawę */ if (c4k) sm.visible = false; else { const hd = sm.geometry.userData.hdGeo as THREE.BufferGeometry | undefined; if (!lekka && hd) { sm.userData.geoBaza = sm.geometry; sm.geometry = hd; sm.userData.geoHD = hd; } } /* grafika 4K: gęsta siatka spodenek z bliska */ } // pod długimi spodniami ukryte (luźne nogawki wystawały stopniem nad kolanem)
    else if (nazwa === "Spodnie") { sm.material = matSpod ??= new M({ color: o.spodenki }); sm.visible = c4k; } // G5.19: długie spodnie osoby 4K (zawodnik — ukryte)
    else if (c4k && (nazwa === "Spodenki" || nazwa === "Getry" || nazwa === "Lajkry" || nazwa === "Skarpety")) { sm.material = matSpod ??= new M({ color: o.spodenki }); sm.visible = false; } // pod spodniami
    else if (nazwa === "Getry") { sm.material = matGetry ??= materialGetrow(o.getry, styl.getry, odcienSkory(o.skora), lekka, !o.cywil && skarp.styl === "ciete", sredniaTeksturySkory(zrodlo.scene, PAS_NOGI)); if (sm.geometry.userData.skoraPod) (matGetry.userData.uPod as { value: number }).value = 1; (matGetry.userData.uZiarnoK as { value: number }).value = skarp.ziarno ?? 0.37; } // część zawodników z getrami opuszczonymi; 2.1.20: postać 4K — skóra pod getrem
    else if (nazwa === "Buty") sm.material = sm.geometry.getAttribute("aBut") || sm.geometry.userData.but4k ? materialButa(kolB, lekka, !!sm.geometry.userData.postac4k, !!sm.geometry.userData.but4k) : new M({ color: kolB.gorna });
    else if (nazwa === "Sznurowki") { sm.material = materialSznurowek(o.cywil && o.ubranie && !sportowe ? kolB.akcent : kolorSznurowek(kolB.wzor?.sznurowki, kolB.gorna), lekka); if (sm.geometry.userData.but4k) plecionkaSznurowek(sm.material); sm.visible = !o.boso && (!o.cywil || !!o.ubranie || sportowe) && sznurowkiWidoczne(kolB.wzor?.kroj); sm.castShadow = false; } // 2.1.20: sznurówki 3D (buty4k)
    else if (nazwa === "KolnierzButa") { sm.material = materialKolnierzaButa(kolB.gorna, lekka, kolB.wzor?.kolnierz); sm.visible = !o.boso && !o.cywil && kolnierzWidoczny(kolB.wzor?.kroj, h0, kolB.wzor?.skarpeta); sm.castShadow = false; } // 2.1.20: postać 4K — korki „ze skarpetą” (buty4k)
    else if (nazwa === "Wlosy") { if (o.lysy) sm.material = skora(); else sm.material = new M({ color: o.wlosy ?? "#2b1d12" }); }
    else if (nazwa === "Skora") sm.material = skora();
    else if (nazwa === "Stopy") { sm.material = skora(); sm.visible = !!o.boso; if (o.boso) sm.userData.wszystkieLod = true; } // 2.1.20: bose stopy (plaża) — ta sama skóra
    else if (nazwa === "Lajkry") sm.material = c4k ? (matSpod ??= new M({ color: o.spodenki })) : skora(); // 1.6.6: pas uda pod nogawką — ten sam materiał co skóra: lajkry maluje shader bielizny (bieliznaWSkorze) od skośnego brzegu nogawki / cięcia w górę, niżej skóra bez szwu koloru
    else if (nazwa === "Skarpety") sm.material = c4k ? (matSpod ??= new M({ color: o.spodenki })) : o.cywil ? new M({ color: o.skarpety ?? "#f4f4f4" }) : skarp.styl === "klasyczne" ? (matGetry ??= materialGetrow(o.getry, styl.getry, odcienSkory(o.skora), lekka, false, sredniaTeksturySkory(zrodlo.scene, PAS_NOGI))) // klasyczny getr ze stopą: ta sama tkanina do buta
      : (matSkarpet = materialSkarpety(skarp, lekka)); // getr cięty nad kostką, pod nim skarpeta antypoślizgowa (kropki, ściągacz, taśma)
    else if (nazwa === "Przedramie" && dlugi && zrodlo === gltf && !lekka) { sm.material = matRekawa(); sm.geometry = rekawNaPrzedramieniu(sm.geometry); const uD = matKosz.userData.uDlugiR as { value: number } | undefined; if (uD) uD.value = 1; } // G5.19: długi rękaw bez schodka przy łokciu
    else if (nazwa === "Przedramie") sm.material = dlugi ? matRekawa() : o.termo ? materialTermo(o.termo, lekka, o.termoMarka) : skora(); // koszulka z długim rękawem albo termoaktywna pod spodem
    else if (nazwa === "Dlonie") sm.material = o.rekawiczki ? materialRekawic({ kolor: o.rekawiczki, bramkarskie: !!o.rekawiceBr, detale: o.rekawiceBr?.detale, kroj: o.rekawiceBr ? KOD_KROJU_REKAWIC[o.rekawiceBr.kroj ?? krojRekawicOsoby({ id: o.osoba ?? `seed:${o.seed}`, dna: o.dna })] : 0, akcent: o.rekawiceBr?.akcent, dlon: o.rekawiceBr?.dlon, napis: o.rekawiceBr?.napis, marka: o.rekawiceMarka }, lekka) : skora(); // 1.6.3: kształt i detale rękawic (bielizna3d)
    if (nazwa === "Skarpety" && !o.cywil && skarp.styl === "klasyczne" && sm.geometry.morphTargetsRelative) sm.geometry = stopaPodGetrem(sm.geometry); // bez uskoku na wysokości cięcia
    for (const mm of [sm.material as THREE.MeshStandardMaterial]) if ("roughness" in mm && nazwa !== "Koszulka" && !mm.userData.skarpety && !mm.userData.termo && !mm.userData.rekawice && !mm.userData.kolnierzButa && !mm.userData.oczy4k && !mm.userData.sznurowki && !mm.userData.skora4k && !mm.userData.but4k) { mm.roughness = nazwa === "Buty" ? 0.35 : mm.userData.skoraPostaci ? SZORSTKOSC_SKORY : 0.75; mm.metalness = 0; }
  });
  for (const z of zbedneKorki) z.parent?.remove(z); // inne warianty kołków — poza klonem (LOD nie może ich pokazać)
  // 2.1.20 (sesja 5): poziomy LOD 1/2 — 2 wywołania rysowania: skóra (tekstura × kolor wierzchołka: rękaw, rękawice, lajkry)
  // i strój/włosy/oczy w kolorach wierzchołków osoby (wzór pasy/rękawy jak shader koszulki, z położenia w spoczynku).
  // Geometria współdzielona (wierzchołki, wagi, morfy), własny tylko atrybut koloru. Przełączanie: ustawLod(g, n).
  const odz = c4k ? o.ubranie : undefined; let hdKosz: THREE.BufferGeometry | undefined, skG: THREE.BufferGeometry | undefined, spG: THREE.BufferGeometry | undefined; if (odz) korzen.traverse((x) => { const m = x as THREE.Mesh; if (!m.isMesh || m.geometry.userData.scalone) return; if (m.userData.czesc === "Koszulka") hdKosz ??= (m.userData.geoHD as THREE.BufferGeometry | undefined) ?? m.geometry; else if (m.userData.czesc === "Skora") skG ??= m.geometry; else if (m.userData.czesc === "Spodnie") spG ??= m.geometry; });
  const projL = lekka || o.cywil ? undefined : o.projekt; // projekt kompletu — wzór na LOD 1/2 z tej samej tekstury
  for (const sm of lodScalone) {
    const grupa = sm.geometry.userData.scalone as string, src0 = odz && hdKosz ? ksztaltLodOdziezy(sm.geometry, odz, { koszulka: hdKosz, skora: skG, spodnie: spG }, grupa === "SkoraLod") : grupa === "SkoraLod" && !o.cywil && !o.boso ? lydkiPodGetrem(sm.geometry) : grupa === "StrojLod" && !o.cywil ? dekoltLod(sm.geometry) : sm.geometry, src = grupa === "StrojLod" && c4k && !odz?.gora ? spodniePodKoszula(src0, 11) : src0, nr = src.getAttribute("_czesc"), P = src.getAttribute("position"); if (grupa === "StrojLod") naprawNormalneNog(src);
    const geo = new THREE.BufferGeometry(); for (const k of Object.keys(src.attributes)) geo.setAttribute(k, src.attributes[k]);
    for (const k of Object.keys(src.morphAttributes)) geo.morphAttributes[k] = src.morphAttributes[k];
    geo.morphTargetsRelative = src.morphTargetsRelative; geo.setIndex(skoraBezUkrytej(src, indeksLod(src, c4k, !!o.boso), c4k, !!o.boso, lodScalone)); geo.setAttribute("normal", normalneLod(src)); if (dlugi) geo.setAttribute("position", rekawLod(src)); geo.userData = src.userData; geo.boundingSphere = src.boundingSphere;
    const kol = new Float32Array(P.count * 3), c = new THREE.Color(), kSkora = new THREE.Color(odcienSkory(o.skora));
    const b4 = src.userData.but4Lod as Float32Array | undefined, butL = b4 && !o.boso ? kolorButaLod(kolB, o.cywil && o.ubranie && !sportowe ? kolB.akcent : kolorSznurowek(kolB.wzor?.sznurowki, kolB.gorna)) : null;
    // 2.2.0: tkanina na siatce skóry (rękaw, termo, rękawice) — kolor dzielony przez odcień skóry osoby × średnią tekstury (dotąd stałe ×1,45: białe rękawice wyglądały jak goła dłoń)
    const mapaS = (skora() as THREE.MeshStandardMaterial).map, sr = grupa !== "SkoraLod" ? null : (mapaS && sredniaTekstury(src, mapaS, PAS_RAK)) || sredniaTeksturySkory(zrodlo.scene, PAS_NOGI), ks = (v: number, t: number | undefined) => Math.max(0.06, v * (t ?? 0.69));
    const tk = grupa === "SkoraLod" ? new Float32Array(P.count * 4) : null; let iTk = 0; // aTkan: dokładny kolor tkaniny (WebGL — tkaninaNaSkorzeLod); kolor wierzchołka z podziałem zostaje dla WebGPU
    const kom = (hex: string) => { c.set(hex); if (tk) { tk[iTk * 4] = c.r; tk[iTk * 4 + 1] = c.g; tk[iTk * 4 + 2] = c.b; tk[iTk * 4 + 3] = 1; } return c.setRGB(c.r / ks(kSkora.r, sr?.r), c.g / ks(kSkora.g, sr?.g), c.b / ks(kSkora.b, sr?.b)); };
    const kKosz = new THREE.Color(o.koszulka), kDod = new THREE.Color(dod ?? o.koszulka);
    // kołnierz (kolor ściągacza jak shader koszulki) i lamówka krótkiego rękawa — widoczne z daleka, bez „przeskoku” przy zmianie poziomu
    const kKol = ((matKosz.userData as { uKolC?: { value: THREE.Color } }).uKolC?.value ?? kDod).clone(), kLam = kolorLamowki(o.termo ?? o.koszulka, dod, o.koszulka);
    const naWierzchu = c4k && !odz?.gora; /* 2.3.0: polo bez kurtki — kołnierzyk z daleka na piksel, nie smuga koloru */ const zWzorem = grupa === "StrojLod" && (naWierzchu || !!nadr || !o.cywil || !!projL || o.wzor === "pasy" || o.wzor === "rekaw"); // korpus koszulki: wzór, ściągacz, lamówka i nadruk na piksel (strojLod)
    let xRek = 0; if (grupa === "StrojLod") for (let i = 0; i < P.count; i++) if (Math.round(nr ? nr.getX(i) : 0) === 4 && P.getY(i) > 1.2) xRek = Math.max(xRek, Math.abs(P.getX(i)));
    for (let i = 0; i < P.count; i++) {
      const n = Math.round(nr ? nr.getX(i) : 0), x = P.getX(i); iTk = i;
      if (grupa === "SkoraLod") {
        if (c4k && n === 0 && P.getY(i) < 1.0 && !o.boso) kom(o.spodenki); // G5.19: z daleka nogi w spodniach (bez gołego kolana); 2.1.26: boso (plaża) — łydka i stopa w kolorze skóry, nie spodenek
        else if (n === 1 && !dlugi && o.termo) kom(o.termo); // 2.2.0: termo pod krótkim rękawem także z daleka
        else if (n === 1 && dlugi) kom(odz ? (odz.gora === "kamizelka" ? odz.c2 : odz.gora ? odz.c1 : o.koszulka) : o.wzor === "rekaw" ? dod : o.koszulka); /* przedramię długiego rękawa w kolorze rękawa (wzór „rekaw”: kurtka pod kamizelką) */
        else if (n === 2 && (o.rekawiceBr || o.rekawiczki)) { // 2.2.0: z daleka też widać parę — mankiet, wierzch, wnętrze i palce (dotąd cała dłoń w kolorze lateksu)
          const D = o.rekawiceBr?.detale, t = (Math.abs(x) - 0.417) * 0.587 - (P.getY(i) - 1.278) * 0.567 + (P.getZ(i) - 0.088) * 0.578, Nn = src.getAttribute("normal"), wn = Nn ? Nn.getX(i) * Math.sign(x) < -0.2 : false;
          kom(!o.rekawiceBr ? o.rekawiczki ?? "#222222" : t < 0.245 ? D?.mankiet ?? o.rekawiceBr.akcent ?? o.rekawiczki! : wn ? o.rekawiceBr.dlon ?? o.rekawiczki! : D && t > 0.36 ? D.czubki : o.rekawiczki ?? "#222222"); } else if (n === 3 && (c4k || (o.lajkry && P.getY(i) > KROJ_SPODENEK.brzeg + nogaDy + 0.004))) kom(c4k ? o.spodenki : o.lajkry!); else c.setRGB(1, 1, 1);
      } else if (n === 4) {
        const y = P.getY(i), z = P.getZ(i);
        c.copy((o.wzor === "pasy" && ((x + 0.5) * 7.5) % 1 > 0.5 && Math.abs(x) < 0.2) || (o.wzor === "rekaw" && Math.abs(x) > 0.21) ? kDod : kKosz);
        if (zWzorem) { c.setRGB(1, 1, 1); } // 2.2.0: kołnierz i lamówka też na piksel (wzorStrojuLod) — z kolorów rzadkich wierzchołków wychodziły ząbki
        else if (y > 1.565 && Math.hypot(x, z - 0.02) < 0.095) c.copy(o.cywil ? kKosz : kKol); // ściągacz kołnierza
        else if (!dlugi && !o.cywil && Math.abs(x) > xRek - 0.022 && y > 1.2) c.copy(kLam); // lamówka rękawa
        // pasy / rękawy / projekt — shader stroju LOD, jak na pełnym modelu
      }
      else if (o.boso && (n === 6 || n === 7 || n === 8 || n === 12)) c.copy(kSkora).multiplyScalar(0.85); // 2.1.20: boso (plaża) — z daleka łydka i stopa w kolorze skóry
      else if (n === 5 || n === 11 || (c4k && (n === 6 || n === 7))) c.set(o.spodenki); else if (n === 6) c.set(o.getry); else if (n === 7) c.set(kolB.wzor?.kroj === 1 && P.getY(i) < 0.134 ? kolB.gorna : o.skarpety ?? o.getry); else if (n === 8) { if (butL && b4) butL(b4[i * 4], b4[i * 4 + 1], b4[i * 4 + 2], c); else c.set(kolB.gorna); } else if (n === 12) c.set(kolB.podeszwa); // skarpeta buta, cholewka (wzór pary uśredniony), podeszwa
      else if (n === 9) { if (o.lysy) c.copy(kSkora).multiplyScalar(0.85); else c.set(o.wlosy ?? "#2b1d12"); } else c.set("#75685e"); // oko z daleka: białko, tęczówka, rzęsy i cień razem (jasne plamki wyglądały jak puste oczy)
      if (grupa === "StrojLod" && !(zWzorem && n === 4)) { const mx = Math.max(c.r, c.g, c.b); if (mx > BIEL_LOD) c.multiplyScalar(BIEL_LOD / mx); } // biel dzianiny jak z bliska (albedoTkanin i cień splotu) — z daleka spodenki robiły się kredowe
      kol[i * 3] = c.r; kol[i * 3 + 1] = c.g; kol[i * 3 + 2] = c.b;
    }
    geo.setAttribute("color", new THREE.BufferAttribute(kol, 3)); if (tk) { geo.setAttribute("aTkan", new THREE.BufferAttribute(tk, 4)); geo.setAttribute("aSpo", src.getAttribute("position")); } /* położenie spoczynkowe do mapy twarzy: wspólny bufor wszystkich osób */ if (zWzorem) geo.setAttribute("aWzorL", new THREE.BufferAttribute(cechaWzoruLod(src, !!nadr && !c4k), 1)); sm.geometry = geo;
    if (grupa === "SkoraLod") { const m = klonMaterialu(skora() as THREE.MeshStandardMaterial); m.vertexColors = true; m.userData = { ...m.userData, skoraPostaci: true, lodScalony: true }; tkaninaNaSkorzeLod(m, dlugi && !o.cywil && !o.rekawiceBr && !o.rekawiczki ? kolorLamowki(o.koszulka, dod) : null, o.cywil ? 0 : BRZEG_SPODENEK + nogaDy + LAJKRY_NAD_BRZEGIEM, o.lajkry ?? o.spodenki); sm.material = m; sm.userData.czesc = "SkoraLod"; }
    else { const m = new M({ vertexColors: true }); if ("roughness" in m) { (m as THREE.MeshStandardMaterial).roughness = 0.75; (m as THREE.MeshStandardMaterial).metalness = 0; } m.userData.lodScalony = true; if (grupa === "StrojLod" && !o.cywil) { m.side = THREE.DoubleSide; m.shadowSide = THREE.BackSide; } /* 2.3.0: z daleka też widać wnętrze nogawki — bez niego brzeg wyglądał na postrzępiony */ if (zWzorem) { if (odz?.gora) materialLodOdziezy(m, odz, lekka); else wzorStrojuLod(m, o, dod, projL, (o.cywil && !naWierzchu) || o.koszulkaPolo ? kKosz : kKol, dlugi || (o.cywil && !naWierzchu) ? null : kLam, nadr); if (!o.boso && !o.cywil) szczegolyStrojuLod(m, matGetry); /* fałdy i opuszczone getry także z daleka */ } if (grupa === "StrojLod" && !o.boso && (sportowe || !o.cywil)) butyDaleko(m, kolB); sm.material = m; sm.userData.czesc = "StrojLod"; }
    sm.userData.lod = geo.userData.lod; sm.castShadow = !lekka; sm.receiveShadow = false; sm.frustumCulled = true; sm.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 2.2);
  }
  if (!o.cywil) korzen.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh && m.geometry.userData.scalone === "StrojLod" && !Array.isArray(m.material)) hakNogawkiLod(m.material, nogaDy); }); // BL6: nogawka z daleka podjeżdża jak z bliska
  if (!o.cywil) { const B: Record<number, number> = {}, U: [number, { value: number }][] = []; korzen.traverse((x) => { const m = x as THREE.Mesh, g = m.isMesh ? m.geometry : undefined, l = (g?.userData.lod as number | undefined) ?? 0; if (g?.userData.scalone === "StrojLod") B[l] = Math.max(B[l] ?? 0, brzegNogawkiLod(g)); else if (g?.userData.scalone === "SkoraLod" && (m.material as THREE.Material).userData.uLajL) U.push([l, (m.material as THREE.Material).userData.uLajL as { value: number }]); }); for (const [l, u] of U) if (B[l]) u.value = Math.max(u.value, B[l] + 0.004); } // lajkry nie wychodzą spod uproszczonej nogawki (jasny pasek na udzie w kadrze TV)
  if (odz) { ubierz4k(korzen, odz, lekka); korzen.userData.kieszen4k = odz.gora ?? undefined; } // prawdziwe ubranie (przed napisami — te liczą położenie z siatki)
  if (c4k && !odz?.gora) korzen.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh && m.userData.czesc === "Spodnie") m.geometry = spodniePodKoszula(m.geometry); }); // koszulka na wierzchu: pas spodni pod rąbkiem
  if (nadr && matSpod && !c4k) nadrukNaSpodenkach(matSpod, nadr);
  if (o.cywil && !c4k && !o.rekawiczki) mankietCywila(korzen, o.koszulka, skora() as THREE.MeshStandardMaterial);
  // 1.6.4: płaskie naszywki na piersi koszulki — odległość od osi z siatki „Koszulka” (najdalej wysunięty punkt pod całą naszywką
  // + 3 mm), nie stała 0,145: na wypukłej klatce piersiowej stała płaszczyzna wchodziła w tkaninę (znak partnera sędziów widoczny
  // jako ułamek — półkole, trójkąt; tarcza PZPN z uciętym rogiem).
  const zPiersi = (x: number, y: number, w: number, h: number, zap: number) => { let z = -1;
    korzen.traverse((ob) => { const m = ob as THREE.Mesh; if (!m.isMesh || m.userData.czesc !== "Koszulka") return; const p = m.geometry.getAttribute("position");
      for (let i = 0; i < p.count; i++) { const vx = p.getX(i), vy = p.getY(i); if (Math.abs(vx - x) <= w / 2 + 0.01 && Math.abs(vy - y) <= h / 2 + 0.01) z = Math.max(z, p.getZ(i)); } });
    return z > 0.05 && z < 0.3 ? z + 0.003 : zap; };
  /** sesja 7 (26.12): plecy koszulki w pasie napisu (wierzchołki tułowia z < 0): środek w x, szerokość i powierzchnia — napis służb
   *  (STEWARD + numer) na plecach, nie szerszy niż plecy. Dawniej stała płaszczyzna 0,36 m na z = −0,16 wisiała ~6 cm za plecami
   *  (plecy z ≈ −0,10): z kamery z boku napis wyglądał na przesunięty i wychodził na bok. Brak danych — dawne wartości. */
  // tylko tułów |x| < 0,2 (rękawy są w tej samej siatce koszulki — x do ±0,35)
  const plecyKoszulki = (y: number, h: number) => { let x0 = Infinity, x1 = -Infinity, z = 1;
    korzen.traverse((ob) => { const m = ob as THREE.Mesh; if (!m.isMesh || m.userData.czesc !== "Koszulka") return; const p = m.geometry.getAttribute("position");
      for (let i = 0; i < p.count; i++) { const vz = p.getZ(i), vy = p.getY(i); if (vz < -0.03 && Math.abs(vy - y) <= h / 2 && Math.abs(p.getX(i)) < 0.2) { const vx = p.getX(i); x0 = Math.min(x0, vx); x1 = Math.max(x1, vx); z = Math.min(z, vz); } } });
    return x1 - x0 > 0.15 && x1 - x0 < 0.45 && z < -0.05 && z > -0.3 ? { x: (x0 + x1) / 2, w: x1 - x0, z: z - 0.004 } : null; };
  if (o.naszywka) { // emblemat Kolegium Sędziów na piersi (tarcza z herbem PZPN)
    korzen.updateMatrixWorld(true);
    const kosc = korzen.getObjectByName("spine_03") ?? korzen.getObjectByName("spine_02");
    if (kosc) {
      const c = document.createElement("canvas"); c.width = 64; c.height = 80; const x = c.getContext("2d")!;
      x.fillStyle = "#ffffff"; x.beginPath(); x.moveTo(4, 4); x.lineTo(60, 4); x.lineTo(60, 46); x.quadraticCurveTo(32, 78, 4, 46); x.closePath(); x.fill();
      const oz = typeof o.naszywka === "object" ? o.naszywka : null; /* 2.2.0: odznaka organu rozgrywek (strojSedziego3d.odznakaSedziego) */ x.fillStyle = oz?.kolor ?? "#c8102e"; x.fillRect(10, 10, 44, 18); x.fillStyle = "#ffffff"; x.font = "bold 11px Arial"; x.textAlign = "center"; x.fillText(oz?.gora ?? "PZPN", 32, 23);
      x.fillStyle = "#111111"; x.font = "bold 8px Arial"; x.fillText(oz?.linie[0] ?? "KOLEGIUM", 32, 40); x.fillText(oz?.linie[1] ?? "SĘDZIÓW", 32, 50);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.094), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
      pl.name = "odznakaSedziego"; pl.position.set(0.085, 1.43, zPiersi(0.085, 1.43, 0.075, 0.094, 0.145)); g.add(pl); g.updateMatrixWorld(true); kosc.attach(pl);
    }
  }
  if (o.naszywka && o.producent && typeof Image !== "undefined") { // 1.6.3: znak partnera technicznego kolegium na prawej piersi — sam znak, bez tła
    korzen.updateMatrixWorld(true);
    const kosc = korzen.getObjectByName("spine_03") ?? korzen.getObjectByName("spine_02");
    if (kosc) {
      const c = document.createElement("canvas"); c.width = c.height = 96; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      const im = new Image(); im.onload = () => { c.getContext("2d")!.drawImage(im, 4, 4, 88, 88); t.needsUpdate = true; };
      im.src = uriLogo(o.producent, { uklad: "znak", mono: kontrast(o.koszulka), sprzet: true });
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.052, 0.052), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
      pl.position.set(-0.085, 1.445, zPiersi(-0.085, 1.445, 0.052, 0.052, 0.145)); g.add(pl); g.updateMatrixWorld(true); kosc.attach(pl);
    }
  }
  if (o.odziez && typeof Image !== "undefined") { // 1.6.3: kurtka/dres/kamizelka sztabu w marce producenta z umowy klubu
    korzen.updateMatrixWorld(true);
    const kosc = korzen.getObjectByName("spine_03") ?? korzen.getObjectByName("spine_02");
    if (kosc) {
      const z = o.cywil && !c4k ? 0.165 : 0.145, kol = kontrast(o.koszulka);
      const znak = (uri: string | undefined, x: number, rozm: number) => { if (!uri) return;
        // 2.11.1: ta sama rozdzielczość i filtr co znaki na wierzchu rezerwowych (ubior3d.znakiWierzchu) — jakość 1:1
        const c = document.createElement("canvas"); c.width = c.height = 128; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
        const im = new Image(); im.onload = () => { const k = Math.min(120 / (im.width || 120), 120 / (im.height || 120)), w = (im.width || 120) * k, h = (im.height || 120) * k; c.getContext("2d")!.drawImage(im, 64 - w / 2, 64 - h / 2, w, h); t.needsUpdate = true; };
        im.src = uri;
        const pl = new THREE.Mesh(new THREE.PlaneGeometry(rozm, rozm), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
        pl.position.set(x, 1.44, z); g.add(pl); g.updateMatrixWorld(true); kosc.attach(pl); };
      znak(o.odziez.marka ? uriLogo(o.odziez.marka, { uklad: "znak", mono: kol, sprzet: true }) : undefined, -0.09, 0.05); // prawa pierś: znak producenta (bez tła)
      znak(o.odziez.herb, 0.09, 0.065); // lewa pierś: herb klubu (UEFA 44.02 — odzież niemeczowa)
      if (o.odziez.nazwa) { // plecy: nazwa klubu (pod napisem funkcji, jeśli jest)
        // 2.2.0: litery ok. 5 cm (dawniej 2 cm — nieczytelne nawet z bliska), długa nazwa w dwóch wierszach; kolor o większym kontraście do odzieży. MODEL: wymiary
        const c = document.createElement("canvas"); c.width = 768; c.height = 288; const x = c.getContext("2d")!; const tx = o.odziez.nazwa.toLocaleUpperCase("pl-PL"), sl = tx.split(/\s+/); x.font = "bold 100px Arial"; const sz = (t: string) => (x.measureText(t)?.width ?? t.length * 60);
        let W = [tx]; if (sl.length > 1 && sz(tx) > 900) { let naj = Infinity; for (let i = 1; i < sl.length; i++) { const a = sl.slice(0, i).join(" "), b = sl.slice(i).join(" "), m = Math.max(sz(a), sz(b)); if (m < naj) { naj = m; W = [a, b]; } } }
        const f = Math.min(132 / W.length + 14, (740 * 100) / Math.max(...W.map(sz))), jas = new THREE.Color(o.koszulka), L = 0.2126 * jas.r + 0.7152 * jas.g + 0.0722 * jas.b; x.fillStyle = 1.05 / (L + 0.05) >= 4.5 ? "#ffffff" : "#14181f"; x.font = `bold ${f}px Arial`;
        x.textAlign = "center"; x.textBaseline = "middle"; W.forEach((t, i) => x.fillText(t, 384, 144 + (i - (W.length - 1) / 2) * f * 1.12));
        const t = obrazNazwy(`${W.join("|")}|${x.fillStyle}`, c); t.colorSpace = THREE.SRGBColorSpace;
        const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.1275), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
        pl.position.set(0, o.napis ? 1.265 : 1.42, -(o.cywil && !c4k ? 0.175 : 0.16)); pl.rotation.y = Math.PI; g.add(pl); g.updateMatrixWorld(true); kosc.attach(pl);
      }
    }
  }
  if (o.napis) { // napis roli (POLICJA, STEWARD, OCHRONA, MEDIA…): duży na plecach i mniejszy na piersi — jak na prawdziwych kamizelkach
    korzen.updateMatrixWorld(true);
    const kosc = korzen.getObjectByName("spine_03") ?? korzen.getObjectByName("spine_02");
    if (kosc) {
      const nrK = o.napisNr, kH = nrK ? NAPIS_NR_H : 1; // z numerem: płaszczyzna wyższa w dół (napis zostaje na swoim miejscu)
      const t = nrK ? teksturaNapisuRoliNr(o.napis, nrK, o.napisKolor ?? "#ffffff") : teksturaNapisuRoli(o.napis, o.napisKolor ?? "#ffffff");
      const yPl = NAPIS_ROLI.plecy.y - NAPIS_ROLI.plecy.h * (kH - 1) / 2, hPl = NAPIS_ROLI.plecy.h * kH, pk = plecyKoszulki(yPl, hPl);
      const wPl = pk ? Math.min(NAPIS_ROLI.plecy.w, pk.w * 0.78) : NAPIS_ROLI.plecy.w; // proporcje tekstury zachowane (wysokość skalowana z szerokością)
      if (!(odz?.gora && napisUbrania(korzen, t, { x: 0, y: yPl, w: Math.min(0.30, wPl), h: hPl * (Math.min(0.30, wPl) / NAPIS_ROLI.plecy.w), tyl: true }, "napisRoliPlecy", lekka))) {
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(wPl, hPl * (wPl / NAPIS_ROLI.plecy.w)), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
      pl.name = "napisRoliPlecy"; pl.userData.wszystkieLod = true; // sesja 7 (26.12): napis służb także na planie średnim/dalekim (otoczenie meczu buduje osoby w LOD 2 — STEWARD/FOTO znikały)
       pl.position.set(pk?.x ?? 0, yPl, pk?.z ?? -0.16); pl.rotation.y = Math.PI; g.add(pl); g.updateMatrixWorld(true); kosc.attach(pl); }
      // 2.1.13: przód — mniejszy napis na piersi (nad mostkiem; pod znakami odzieży sztabu, gdy są), płaszczyzna na wypukłej klatce (zPiersi)
      const hP = NAPIS_ROLI.przod.h * kH, yP = (o.odziez ? NAPIS_ROLI.przod.yPodZnakami : NAPIS_ROLI.przod.y) - NAPIS_ROLI.przod.h * (kH - 1) / 2, wP = NAPIS_ROLI.przod.w, uG = odz?.gora, zam = uG === "kurtka" || uG === "mundur" || uG === "puchowka", kP = zam ? 0.56 : uG === "kamizelka" ? 0.74 : 1, xP = zam ? 0.082 : 0; // zamek przecinał napis na środku
      if (!(odz?.gora && napisUbrania(korzen, t, { x: xP, y: yP, w: wP * kP, h: hP * kP }, "napisRoliPrzod", lekka))) {
      const pp = new THREE.Mesh(new THREE.PlaneGeometry(wP * kP, hP * kP), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
      pp.name = "napisRoliPrzod"; pp.userData.wszystkieLod = true; pp.position.set(xP, yP, zPiersi(xP, yP, wP * kP, hP * kP, o.cywil && !c4k ? 0.165 : 0.145)); g.add(pp); g.updateMatrixWorld(true); kosc.attach(pp); }
    }
  }
  // jeden szkielet na postać: części (koszulka, spodenki, skóra…) po klonowaniu miały osobne kopie Skeleton → macierze kości
  // liczone kilka razy na klatkę; wspólny obiekt = jedno przeliczenie na postać (CPU). Lista części — LOD (lodPostaci).
  const czesci: THREE.Mesh[] = []; let szk: THREE.Skeleton | undefined;
  korzen.traverse((x) => {
    const sm = x as THREE.SkinnedMesh; if (!sm.isMesh || !sm.userData.czesc) return; czesci.push(sm);
    if (!sm.isSkinnedMesh) return;
    if (!szk) szk = sm.skeleton;
    else if (sm.skeleton !== szk && sm.skeleton.bones.length === szk.bones.length && sm.skeleton.bones.every((b, i) => b === szk!.bones[i])) sm.bind(szk, sm.bindMatrix);
  });
  const mixer = new THREE.AnimationMixer(korzen);
  const akcje: Record<string, THREE.AnimationAction> = {};
  for (const clip of zrodlo.animations) {
    const a = mixer.clipAction(clip); akcje[clip.name] = a;
    if (!["trucht", "sprint", "stoi", "radosc", "siedzi", "klaszcze", "biegTylem", "radoscPiesc", "radoscSamolot", "radoscSkok", ...LOKO, ...KLIPY_SCEN].includes(clip.name)) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; }
  }
  const gen = !!akcje.chod; // klipy z generatora ruchu (faza z drogi); model cywila ma dawne klipy — dawna logika
  for (const n of gen ? LOKO : ["stoi", "trucht", "sprint", "biegTylem"]) { const a = akcje[n]; if (a) { a.play(); a.setEffectiveWeight(n === "stoi" ? 1 : 0); a.time = ((h0 >>> 9) % 1000) / 1000 * a.getClip().duration; if (gen && V_PROJ[n]) a.timeScale = 0; } }
  // sylwetka z prawdziwej budowy ciała (engine/budowa.ts): wzrost co do centymetra (1 j. = 1 m), szerokość z wagi/BMI i somatotypu
  // (barki, klatka, talia/brzuszek, biodra, uda, łydki, ramiona), głowa bez liniowego wzrostu — sylwetka3d.ts. Proporcje osobnicze z DNA.
  const syl = nalozSylwetke(g, korzen, budowaDo3D(o, h0), { barki: styl.barki, nogi: styl.nogi, rece: styl.rece, wybor: proporcjeZWygladu(o.dna) }, o.skocz, !!o.kobieta, { osoba: o.dna ?? h0, sport: !o.cywil && (o.rola == null || ["zawodnik", "bramkarz", "junior", "sedzia"].includes(o.rola)), odziez: !!(o.cywil && o.ubranie) });
  const kosci: Record<string, THREE.Bone | undefined> = {};
  for (const n of KOSCI_DYN) kosci[n] = korzen.getObjectByName(n) as THREE.Bone | undefined;
  const postawa: [THREE.Object3D, THREE.Quaternion][] = [], przyCiele: [THREE.Object3D, THREE.Vector3][] = [];
  { let h = (h0 * 40503 + 17) >>> 0; const los = (a: number, b: number) => { h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489917) >>> 0; return a + ((h ^ (h >>> 16)) >>> 0) % 1000 / 1000 * (b - a); };
    const dodaj = (n: string, x: number, y: number, z: number) => { const b = korzen.getObjectByName(n); if (b) postawa.push([b, new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z))]); };
    dodaj("spine_01", los(-0.05, 0.07), 0, los(-0.025, 0.025)); dodaj("spine_03", los(-0.04, 0.05), los(-0.03, 0.03), 0);
    dodaj("neck_01", los(-0.07, 0.06), los(-0.05, 0.05), los(-0.012, 0.012)); dodaj("head", los(-0.05, 0.05) - 0.075 /* wzrok przed siebie: pozy spoczynkowe chyliły głowę o ok. 5° (mina „spode łba”) */, los(-0.05, 0.05), los(-0.013, 0.013) /* przechył do 1,5° — większy razem z szyją wyglądał jak krzywe usta i oczy */);
    for (const st of ["l", "r"]) { dodaj("upperarm_" + st, los(-0.06, 0.06), los(-0.05, 0.05), los(-0.045, 0.045) /* ±0,09 dawało dłoń 10 cm od uda */); dodaj("lowerarm_" + st, los(-0.1, 0.05), 0, 0); dodaj("foot_" + st, 0, 0, los(-0.08, 0.08)); }
  }
  const odw = postawaSylwetki(korzen, syl), odwiedzenie = odw.length ? 2 * Math.acos(Math.min(1, Math.abs(odw[0][1].w))) : 0; postawa.push(...odw); // masywni: ramiona lekko odwiedzione od tułowia
  for (const [n, kat] of [["clavicle", 0.03], ["upperarm", 0.075]] as const) for (const [st, zn] of [["l", -1], ["r", 1]] as const) { // grafika 4K: barki opadają, ręce wiszą przy tułowiu (obrót wokół osi przód–tył postaci, w układzie kości z pozy spoczynkowej)
    const b = korzen.getObjectByName(`${n}_${st}`); if (!b) continue; const q0 = new THREE.Quaternion(); for (let o: THREE.Object3D | null = b; o && o !== korzen; o = o.parent) q0.premultiply(o.quaternion);
    postawa.push([b, q0.clone().invert().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), zn * kat)).multiply(q0)]); if (n === "upperarm") przyCiele.push([b, new THREE.Vector3(0, 0, zn).applyQuaternion(q0.clone().invert())]); }
  const wStaniu = Math.max(0.08, Math.min(0.42, (syl.reka ?? 0.09) + REKA_KLIPU - odwiedzenie)); // w staniu dłoń tuż obok uda tej osoby
  const zapK = KOSCI_DYN.map((n) => kosci[n]).filter(Boolean) as THREE.Object3D[];
  // kierunek „twarzy” (przód postaci, +Z) w układzie kości głowy — do patrzenia na piłkę (patrzGlowa)
  let przodGlowy: THREE.Vector3 | undefined, bokGlowy: THREE.Vector3 | undefined;
  if (kosci.head) { g.updateMatrixWorld(true); const qh = kosci.head.getWorldQuaternion(new THREE.Quaternion()), qg = g.getWorldQuaternion(new THREE.Quaternion()); przodGlowy = new THREE.Vector3(0, 0, 1).applyQuaternion(qg).applyQuaternion(qh.invert()).normalize(); bokGlowy = new THREE.Vector3(1, 0, 0).applyQuaternion(qg).applyQuaternion(qh).normalize(); }
  const bind = new Map<THREE.Object3D, THREE.Quaternion>(zapK.map((k) => [k, k.quaternion.clone()]));
  const dlonie = przygotujDlonie(korzen, h0, kosci);
  // 2.2.0: strój zachowuje swój shader po uproszczeniu do Lamberta (uproscMaterialy — szatnia, rozmowy, ceremonie na słabym telefonie):
  // bez niego getr zakrywał całe udo (próg wysokości jest w shaderze), a koszulka i spodenki traciły numer i lamówki
  for (const m of [matKosz, matSpod, matGetry, matRekawaC, matSkarpet]) if (m && !lekka) m.userData.shaderDlaLamberta = m.userData.splotDlaLamberta = true;
  albedoTkanin(matKosz, matSpod, matGetry); // 2.1.24: biel tkaniny ≤ 0,8 liniowo (~90% sRGB) — prawdziwa biała dzianina, bez poświaty w zbliżeniach
  // tkaniny PBR (dzianina, splot, ściągacz, fałdy, szwy, nadruk sponsora; brud/błoto/deszcz przez ustawStanStroju) — pełna grafika, stroje meczowe
  if (!lekka && !o.cywil) { nalozTkanine(matKosz, "koszulka", { sponsor: o.projekt ? undefined : o.sponsor }); if (matRekawaC) nalozTkanine(matRekawaC, "koszulka", { sponsor: undefined }); if (matSpod) nalozTkanine(matSpod, "spodenki"); if (matGetry) nalozTkanine(matGetry, "getry"); } // z projektem sponsorzy są w jego teksturze
  // P9 r2: ubrania cywilne — wełna garnituru, dzianina swetra, dres sztabu (proceduralne mapy, bez zmian shadera; tylko pełna grafika)
  // P16: także w trybie lekkim (Lambert: sama mapa normalnych — jedna tekstura, bez zmiany shadera)
  else if (c4k && !lekka) { nalozTkanine(matKosz, "koszulka", { sponsor: undefined }); if (matRekawaC) nalozTkanine(matRekawaC, "koszulka", { sponsor: undefined }); if (matSpod) nalozTkanine(matSpod, "spodenki"); } // G5.19: tkaniny 4K (mipmapy, UV 1 = 1 m) — proceduralna faktura cywilna dawała morę na nowym UV
  else if (o.cywil) { const tk = tkaninaDlaRoli(o.rola, !!o.odziez); nalozTkanineCywilna(matKosz, tk); nalozTkanineCywilna(matSpod, tk === "dres" ? "dres" : "welna"); if (matRekawaC) nalozTkanineCywilna(matRekawaC, tk); }
  const falowanie = !lekka ? { value: new THREE.Vector2() } : undefined; if (falowanie) { dodajFalowanie(matKosz, falowanie); const ruch = { get value() { return Math.max(0, Math.min(1, (falowanie.value.y - 0.0025) / 0.0075)); } }; matKosz.userData.uTkRuch = ruch; if (matSpod) dodajFalowanie(matSpod, falowanie, true); if (matSpod) matSpod.userData.uTkRuch = ruch; } { const ruchU = nowyRuchStroju(); ruchStroju(matKosz, "koszulka", ruchU); if (!c4k) ruchStroju(matSpod, "spodenki", ruchU); for (const sm of lodScalone) if (sm.userData.czesc === "StrojLod") ruchStroju(sm.material as THREE.Material, c4k ? "koszulka" : "lod", ruchU); g.userData.ruchStroju = ruchU; } // fałdy stroju rosną z prędkością
  if (lekka && matSpod && !o.cywil) spodenkiPodKoszulka(matSpod, (korzen.userData.pasPodKoszulka = { value: 1 }));
  { const uda = (sm: THREE.SkinnedMesh) => ["thigh_l", "thigh_r", "pelvis"].map((n) => sm.skeleton.bones.findIndex((b) => b.name === n)) as [number, number, number]; korzen.traverse((x) => { const sm = x as THREE.SkinnedMesh; if (sm.isSkinnedMesh && (sm.material === matKosz || sm.userData.czesc === "StrojLod" || sm.userData.czesc === "Koszulka") && !Array.isArray(sm.material) && sm.geometry.getAttribute("aUdo")) koszulkaNaUdzie(sm.material as THREE.Material, uda(sm)); }); } // grafika 4K: dół koszulki kładzie się na podniesionym udzie
  // łatka 1.6.2 (bielizna3d): brzeg krótkiego rękawa i nogawki (lamówka, nitka, grubość, odstawanie), termo w dekolcie; skórę
  // (lajkry na udzie, termo/golf przy szyi) nakłada stworzPostac po twarzy — nalozBieliznePostaci(g.userData.bielizna)
  if (c4k) { // G5.19: kołnierz 3D zapięty pod szyję także dla kurtki/bluzy osoby 4K (bez lamówek spodenek i bielizny zawodnika)
    let ko: THREE.SkinnedMesh | undefined, sk: THREE.SkinnedMesh | undefined; g.traverse((x) => { const sm = x as THREE.SkinnedMesh; if (!sm.isSkinnedMesh) return; if (sm.material === matKosz) ko ??= sm; else if (sm.userData.czesc === "Skora") sk ??= sm; });
    if (!(globalThis as { __pieczeLekko?: boolean }).__pieczeLekko && ko && sk && !maKolnierz(odz) && dodajKolnierzSzyi(g, ko, sk, (matKosz.userData as { uKolC?: { value: THREE.Color } }).uKolC ?? { value: new THREE.Color(dod) }, lekka) && ko.geometry.userData.postac4k && matKosz.userData.uKol3d) (matKosz.userData.uKol3d as { value: number }).value = 1;
  }
  if (!o.cywil) {
    const termoTyp = o.termo ? (o.termoGolf ?? ((h0 >>> 7) % 100) < 22 ? 2 : 1) : 0;
    let kosciRamion: [number, number, number, number] | undefined; // 2.1.18: lamówka rękawa tylko na rękawie (nie na tułowiu przy pasze)
    g.traverse((x) => { const sm = x as THREE.SkinnedMesh; if (!kosciRamion && sm.isSkinnedMesh && sm.material === matKosz) { const ix = (re: RegExp) => sm.skeleton.bones.findIndex((b) => re.test(b.name)); kosciRamion = [ix(/upperarm.*_l$/i), ix(/upperarm.*_r$/i), ix(/lowerarm.*_l$/i), ix(/lowerarm.*_r$/i)]; if (kosciRamion[0] < 0) kosciRamion = undefined; } });
    let ramie: RamieRekawa | null = null; // 2.1.18: brzeg rękawa i strefa opaski w osi ramienia ze szkieletu (nie stała oś dawnego modelu)
    g.traverse((x) => { const sm = x as THREE.SkinnedMesh; if (!ramie && sm.isSkinnedMesh && sm.material === matKosz) ramie = ramieRekawa((sm.userData.geoBaza as THREE.BufferGeometry | undefined) ?? sm.geometry, sm.skeleton); });
    hakKoszulki(matKosz, { krotki: !dlugi, lamowka: kolorLamowki(o.termo ?? o.koszulka, dod, o.koszulka), termo: o.termo, termoTyp, kosciRamion, ramie });
    // 2.1.18: kołnierz 3D zapięty pod szyję (każdy krój, każdy profil — zawodnicy, bramkarze, sędziowie)
    { let ko: THREE.SkinnedMesh | undefined, sk: THREE.SkinnedMesh | undefined; g.traverse((x) => { const sm = x as THREE.SkinnedMesh; if (!sm.isSkinnedMesh) return; if (sm.material === matKosz) ko ??= sm; else if (sm.userData.czesc === "Skora") sk ??= sm; });
      const kc = (matKosz.userData as { uKolC?: { value: THREE.Color } }).uKolC ?? { value: new THREE.Color(dod) };
      if (!(globalThis as { __pieczeLekko?: boolean }).__pieczeLekko && ko && sk && (dodajKolnierzSzyi(g, ko, sk, kc, lekka) !== null || g.getObjectByName("kolnierzSzyi2118"))) { // 2.1.18: kołnierz już dodany wcześniej (postać 4K) — też bez malowanego kołnierza 2D (prostokątne łaty w kolorze ściągacza pod prążkiem)
        const u3 = (ko.material as THREE.Material).userData.uKol3d as { value: number } | undefined; if (u3) u3.value = 1; } }
    if (matSpod) hakSpodenek(matSpod, kolorLamowki(o.spodenki, o.dodatek, o.koszulka), nogaDy);
    g.userData.podOsoba = { dna: o.dna ?? o.seed, termo: o.termo, dlugi, koszulka: o.koszulka, kobieta: !!o.kobieta, wlosy: o.lysy ? undefined : o.wlosy }; /* 2.3.0 (G123): co było pod zdjętą koszulką — generatorUbioru/podKoszulka */ g.userData.podMarka = o.termoMarka ?? o.lajkryMarka; // 2.3.0 (G123): warstwa pod zdjętą koszulką — termo, przy długim rękawie barwa koszulki (przedramię zostaje), inaczej czarna
    g.userData.bielizna = { lajkry: o.lajkry, lajkryMarka: o.lajkry ? o.lajkryMarka : undefined, ciecie: ciecieLajkr("krotkie", h0) /* 2.1.18: lajkry (też sędziego) nigdy spod spodenek — WSPOLNE_ZASADY §2 */, nogawka: nogaDy + LAJKRY_NAD_BRZEGIEM /* nie wystają także w ujęciu z dołu */, termo: o.termo, termoTyp, rekawice: !!o.rekawiczki } satisfies BieliznaPostaci;
    // P6: akcesoria 3D — nacięte getry od razu (materiał getrów), opaska i taśma na skórze po twarzy (nalozAkcesoriaPostaci)
    if (o.akcesoria) { g.userData.akcesoria3d = o.akcesoria; if (o.akcesoria.getryNaciete && matGetry && skarp.styl === "ciete") nacieciaGetrow(matGetry); }
  }
  const rig: Rig = { but: o.boso ? null : { model: kolB.spod?.model ?? podeszwaDomyslna(rodzajS, h0) }, przodGlowy, bokGlowy, syl, gen, faza: ((h0 >>> 9) % 1000) / 1000, czesci, korzen, mixer, akcje, lustro: false, kosci, ost: 0, tempo: styl.tempo, postawa, przyCiele, wStaniu, g, styl, zapK, zapQ: zapK.map((k) => k.quaternion.clone()), bind, ...(dlonie ? { dlonie } : {}), stroj: { kosz: matKosz, spod: matSpod, getry: matGetry, nr: matNr, skarpety: matSkarpet, skarpetyWKolorGetra: !!matSkarpet && skarp.kolor.toLowerCase() === o.getry.toLowerCase() }, falowanie };
  // mikser z rysowania: haczyk na KAŻDEJ siatce ze szkieletem (raz na klatkę) — przy LOD 1/2 siatki LOD 0 są ukryte i sam
  // haczyk na pierwszej z nich nie odpalał miksera (dalecy zawodnicy w kamerze TV bez animacji; poprawka S4, G4.25)
  { let klatka = -1; const hak = (rend: THREE.WebGLRenderer, _s: THREE.Scene, cam: THREE.Camera) => { const f = rend.info.render.frame; if (f === klatka) return; klatka = f; const n0 = statRigow.n; if (!(rig as Rig & { policzona?: () => boolean }).policzona?.()) klatkaRig(rig, cam);
      if (statRigow.n !== n0) { const sz = new Set<THREE.Skeleton>(); korzen.traverse((x) => { const q = x as THREE.SkinnedMesh; if (q.isSkinnedMesh && q.visible) sz.add(q.skeleton); }); sz.forEach((q) => q.update()); } }; // three liczy macierze szkieletu przed tym hakiem: skóra była o klatkę starsza niż to, co przypięte do kości (włosy, plaster i opaska rozjeżdżały się z twarzą)
    korzen.traverse((x) => { if (!(x as THREE.SkinnedMesh).isSkinnedMesh) return; const kol = x.name === "kolnierzSzyi2118" ? x.onBeforeRender : null; /* kołnierz sam bierze kolor i budowę z koszulki */ x.onBeforeRender = (kol ? function (this: THREE.Object3D, ...a: unknown[]) { (kol as (...b: unknown[]) => void).apply(this, a); (hak as unknown as (...b: unknown[]) => void)(...a); } : hak) as unknown as THREE.Object3D["onBeforeRender"]; }); }
  ustawLod(g, poziom);
  return { g, rig };
}
/** stworzModel w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function stworzModelKroki(o: OpcjeModelu): Promise<{ g: THREE.Group; rig: Rig } | null> {
  // 2.1.20 (sesja 5, G5.19): osoby spoza drużyn (sztab, trener, ochrona, policja, sędziowie w dresie, dziennikarze) — ta sama
  // postać 4K co zawodnik: długi rękaw (kurtka/bluza z ubioru roli) i długie spodnie z warstw nóg w kolorze spodni.
  // Dawny model cywila (kurtka MakeHuman) zostaje tylko awaryjnie, gdy postać 4K nie jest wczytana.
  // długie spodnie: część „Spodnie” z generatora 4K (od pasa do kostki, 12 mm nad skórą) — spodenki, lajkry, getry i skarpety pod nią ukryte
  const c4k = CYWIL_4K && !!o.cywil && !!gltf, dlugi = !!o.dlugiRekaw || (c4k && o.dlugiRekaw !== false);
  if (pora()) await oddechKroku(); const zrodlo = o.cywil && !c4k ? gltfCywil : gltf;
  if (pora()) await oddechKroku(); if (!zrodlo) return null;
  if (pora()) await oddechKroku(); const g = new THREE.Group();
  if (pora()) await oddechKroku(); const korzen = SkeletonUtils.clone(zrodlo.scene); if (pora()) await oddechKroku(); g.add(korzen); if (pora()) await oddechKroku(); (await zageszczSkoreKolanaKroki(korzen)); /* 2.1.27 (G135 cz. 4): gęsta skóra kolana 4K (raz na wspólną geometrię) */ if (pora()) await oddechKroku(); (await getrJednymKawalkiemKroki(korzen)); /* 2.1.27 (G135): równy pierścień górnego brzegu getra 4K (raz na wspólną geometrię) */ if (pora()) await oddechKroku(); korzen.userData.boso = !!o.boso; // 2.1.20: plaża — sprzęt i warstwy ubioru bez getrów, ochraniaczy i skarpet (sprzet3d, ubior3d)
  if (pora()) await oddechKroku(); if (o.dna == null && o.osoba === "trener-moj" && dnaTreneraGracza != null) o = { ...o, dna: dnaTreneraGracza }; // sceny bez stanu gry (konferencja, rozmowa)
  if (pora()) await oddechKroku(); if (!o.budowa && o.osoba === "trener-moj" && budowaTreneraGracza) o = { ...o, budowa: budowaTreneraGracza };
  if (pora()) await oddechKroku(); const h0 = o.dna != null ? o.dna >>> 0 : haszDna(o.osoba ?? `seed:${o.seed}`), styl = stylZDna(h0, o.rola, o.wiek ?? (o as { twarzOs?: { wiek?: number } }).twarzOs?.wiek ?? wiekZRejestru(h0) ?? (o.rola ? wiekDomyslny(h0, o.rola) : undefined));
  if (pora()) await oddechKroku(); const lekka = !!o.lekka; if (pora()) await oddechKroku(); g.userData.lod = o.lod ?? 0; // 2.1.20: poziom szczegółu (twarzModelu: karty włosów tylko na poziomach 0–1)
  if (pora()) await oddechKroku(); const M = lekka ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial;
  if (pora()) await oddechKroku(); const dod = o.dodatek ?? o.spodenki;
  // 2.3.0: numer i nazwisko w tkaninie koszulki (nadrukKoszulki.ts) na każdym poziomie szczegółu; numer na prawej nogawce, gdy ma go komplet
  if (pora()) await oddechKroku(); const nap = (o.projekt ?? o.piers)?.napisy, dsNr = !lekka && !o.cywil ? (o.projekt?.tex.image as { dataset?: { numer?: string } } | undefined) : undefined;
  if (pora()) await oddechKroku(); const nadr = o.nr > 0 && typeof document !== "undefined" ? nowyNadruk({ lekka, przod: nap?.przod, nogawka: o.cywil || (o.osoba && nadrukiZawodnika(o.osoba)?.numerSpodenki === false) ? null : nap?.spodenki ?? kontrast(o.spodenki), waga: () => (dsNr?.dataset?.numer ? 0 : 1) }) : undefined; // numer w projekcie kompletu — bez drugiego
  if (pora()) await oddechKroku(); let matNr: NonNullable<Rig["stroj"]>["nr"];
  if (pora()) await oddechKroku(); if (nadr) { if (pora()) await oddechKroku(); const kolor = nap?.kolor ?? kontrast(o.koszulka); if (pora()) await oddechKroku(); matNr = { nadruk: nadr, nr: o.nr, nazwisko: o.nazwisko, kolor, kroj: o.krojNapisu ?? (o.dna != null ? cechyWygladu(o.dna).krojNapisu : undefined), // 2.1.10: krój z kreatora / DNA (mecz: krój drużyny wg przepisów)
    obwodka: nap ? nap.obwodka : o.wzor === "pasy" ? (kolor === "#ffffff" ? "#151515" : "#ffffff") : null, pole: nap ? nap.pole : wzorZPolem(o.wzor) ? o.koszulka : null }; if (pora()) await oddechKroku(); nadr.maluj(matNr); }
  if (pora()) await oddechKroku(); const matKosz = materialStroju(o.koszulka, dod, o.wzor, lekka, lekka || o.cywil ? undefined : o.projekt, nadr, lekka && !o.cywil ? o.piers : undefined); // wspólny dla tułowia i (przy długim rękawie) przedramion
  // długi rękaw przy wzorze „rekaw” (inne rękawy: kurtka pod kamizelką służb / plastronem fotoreportera, koszulka z rękawami w
  // kolorze dodatku): przedramię w kolorze RĘKAWA, nie tułowia — dawniej rękaw do łokcia w dodatku, a od łokcia w kolorze kamizelki
  if (pora()) await oddechKroku(); let matRekawaC: THREE.Material | undefined;
  if (pora()) await oddechKroku(); const matRekawa = () => o.wzor !== "rekaw" ? matKosz : (matRekawaC ??= materialStroju(dod, dod, "jednolity", lekka));
  if (pora()) await oddechKroku(); let matSpod: THREE.Material | undefined, matGetry: THREE.Material | undefined, matSkarpet: THREE.Material | undefined;
  if (pora()) await oddechKroku(); const skarp = skarpetyDomyslne({ ...o, rola: o.rola }); // łatka 1.4: nawyk skarpet (cięte + antypoślizgowe / klasyczne)
  // jeden materiał skóry na postać (skóra, przedramiona, dłonie, „włosy” łysych); mapa skóry szukana raz na model
  if (pora()) await oddechKroku(); let matSkory: THREE.Material | null = null;
  function skora() {
    if (matSkory) return matSkory;
    const zr = zrodlo as GLTF & { _mapaSkory?: THREE.Texture | null };
    if (zr._mapaSkory === undefined) { zr._mapaSkory = null; zr.scene.traverse((x) => { const mm = (x as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (mm && mm.name === "Skora" && mm.map) { zr._mapaSkory = mm.map; mm.map.anisotropy = 8; } }); } // anizotropia: skóra ostra pod kątem kamery TV (audyt silnika)
    matSkory = new M({ color: odcienSkory(o.skora), map: zr._mapaSkory }); if ("roughness" in matSkory) (matSkory as THREE.MeshStandardMaterial).roughness = SZORSTKOSC_SKORY;
    if (!lekka) nalozMikrostruktureSkory(matSkory); // 2.1.20 (sesja 5, E2): skóra 4K — pory i mikrorelief (postac4k/skora4k)
    matSkory.userData.skoraPostaci = true; return matSkory; // skoraJednolita: źródło koloru skóry całego ciała
  }
  // korki (korki3d): jeden wariant kołków wg nawierzchni/roli, reszta usuwana z klonu; cholewka z rysunkiem (kolor, akcent, rant)
  if (pora()) await oddechKroku(); const rodzajK: RodzajKorkow | null = o.korki !== undefined ? o.korki ?? (korkiDlaRoli(o.rola, o.cywil) ? "IC" : null) : /* zawodnik „bez kołków” = halówki */ (() => { const r = korkiDlaRoli(o.rola, o.cywil); const pr = r && o.dna != null ? cechyWygladu(o.dna).podeszwa : null; return pr ?? r; })(); // 2.1.10: podeszwa z kreatora (sceny bez kompletu meczowego)
  if (pora()) await oddechKroku(); const nogaDy = o.cywil ? 0 : Math.max(0, brzegNogawkiOsoby(h0, o.boso ? "plaza" : rodzajK === "IC" ? "hala" : "boisko", haszDna(`kroj:${o.koszulka}${o.spodenki}`)) - KROJ_SPODENEK.brzeg); if (pora()) await oddechKroku(); nogawkaOsoby(korzen, nogaDy); // długość spodenek: dyscyplina, krój kompletu, osoba
  // hala: osobna para zawodnika (ta sama marka, inny model i kolory) — sceny halowe podają komplet z boiska i podeszwę IC
  if (pora()) await oddechKroku(); const hal = rodzajK === "IC" && o.butyWzor?.id && !/ Hala$/.test(o.butyWzor.spod?.model ?? "") ? halowkiOsoby(o.butyWzor.id) : null;
  if (pora()) await oddechKroku(); const sportowe = !o.butyWzor && !o.boso && (!o.cywil || !o.ubranie || /^dres/.test(o.ubranie.spodnie ?? "")); // 2.2.0: przy dresie (i zawodnik bez danych pary) buty z marką i szwami, nie gładka bryła; garnitur, mundur i jeansy — jak dotąd
  if (pora()) await oddechKroku(); const kolB = koloryButow(hal?.kolor ?? o.buty ?? KORKI[(h0 >>> 2) % KORKI.length], hal?.akcent ?? o.butyAkcent, rodzajK, h0, hal?.wzor ?? o.butyWzor ?? (sportowe ? butySportoweOsoby(h0, o.buty) : undefined));
  if (pora()) await oddechKroku(); if (o.cywil && o.ubranie && !o.butyWzor && !sportowe) { if (pora()) await oddechKroku(); const q = new THREE.Color(kolB.gorna), jas = q.r * 0.3 + q.g * 0.59 + q.b * 0.11, ciem = jas < 0.16; if (pora()) await oddechKroku(); kolB.akcent = `#${q.clone().lerp(new THREE.Color(ciem ? "#6b6f75" : "#2a2c30"), ciem ? 0.16 : 0.12).getHexString()}`; if (pora()) await oddechKroku(); kolB.cywil = true; if (pora()) await oddechKroku(); kolB.podeszwa = kolB.kolki = ciem ? "#17181a" : "#ecebe6"; } // plan 9.6: buty cywilne i służbowe — ton w ton, ciemna guma pod ciemnymi
  if (pora()) await oddechKroku(); const modelB = modelButa(kolB, !!o.cywil), rodzajS = rodzajK ?? "IC"; // „bez kołków” (null: kariera halowa, sztab, cywile) — płaska podeszwa, nie but bez spodu; bryła, wiązanie i materiał buta wprost z danych pary (karta sprzętu = model 3D)
  if (pora()) await oddechKroku(); const zbedneKorki: THREE.Object3D[] = [], poziom = o.lod ?? 0, lodScalone: THREE.SkinnedMesh[] = [];
  if (pora()) await oddechKroku(); korzen.traverse((ob) => {
    const sm = ob as THREE.SkinnedMesh; if (!sm.isMesh) return;
    if (sm.geometry.userData.scalone) { lodScalone.push(sm); return; } // 2.1.20: poziomy LOD 1/2 (scripts/postac4k/lod.mjs) — po pętli
    if (o.boso && (sm.userData.rodzajKorkow || /^(Buty|KolnierzButa|Sznurowki|Getry|Skarpety)$/.test((sm.material as THREE.Material).name))) { sm.visible = false; if (sm.userData.rodzajKorkow) { zbedneKorki.push(sm); return; } } // 2.1.20: boso (plaża)
    if (sm.userData.rodzajKorkow) {
      if (sm.userData.rodzajKorkow !== rodzajS) { zbedneKorki.push(sm); return; }
      sm.geometry = ksztaltButa(sm.geometry, modelB, kolB.spod?.model);
      sm.material = materialyPodeszwy(kolB, rodzajS, lekka); sm.userData.czesc = "Korki"; sm.castShadow = false; sm.receiveShadow = false;
      sm.frustumCulled = true; sm.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 2.2); return;
    }
    sm.castShadow = !lekka; sm.receiveShadow = false;
    // odrzucanie poza kadrem: sfera z zapasem na pozy (parada, leżenie, ręce w górze) zamiast frustumCulled = false
    sm.frustumCulled = true; sm.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 2.2);
    const nazwa = (sm.material as THREE.Material).name; sm.userData.czesc = nazwa; // część ciała/stroju — materiały są podmieniane (twarzModelu.ts rozpoznaje skórę i włosy)
    if (nazwa === "Buty" || nazwa === "Sznurowki" || nazwa === "KolnierzButa") sm.geometry = ksztaltButa(sm.geometry, modelB);
    if (nazwa === "Koszulka") { sm.material = matKosz; const hd = sm.geometry.userData.hdGeo as THREE.BufferGeometry | undefined; if (!lekka && hd) { sm.userData.geoBaza = sm.geometry; sm.geometry = hd; sm.userData.geoHD = hd; } } // 2.1.18: koszulka HD (koszulkaHD) — LOD: baza daleko
    else if (nazwa === "Spodenki") { sm.material = matSpod ??= new M({ color: o.spodenki }); if (!c4k) matSpod.side = THREE.DoubleSide; /* noga w górze, wślizg: widać wnętrze nogawki, nie trawę */ if (c4k) sm.visible = false; else { const hd = sm.geometry.userData.hdGeo as THREE.BufferGeometry | undefined; if (!lekka && hd) { sm.userData.geoBaza = sm.geometry; sm.geometry = hd; sm.userData.geoHD = hd; } } /* grafika 4K: gęsta siatka spodenek z bliska */ } // pod długimi spodniami ukryte (luźne nogawki wystawały stopniem nad kolanem)
    else if (nazwa === "Spodnie") { sm.material = matSpod ??= new M({ color: o.spodenki }); sm.visible = c4k; } // G5.19: długie spodnie osoby 4K (zawodnik — ukryte)
    else if (c4k && (nazwa === "Spodenki" || nazwa === "Getry" || nazwa === "Lajkry" || nazwa === "Skarpety")) { sm.material = matSpod ??= new M({ color: o.spodenki }); sm.visible = false; } // pod spodniami
    else if (nazwa === "Getry") { sm.material = matGetry ??= materialGetrow(o.getry, styl.getry, odcienSkory(o.skora), lekka, !o.cywil && skarp.styl === "ciete", sredniaTeksturySkory(zrodlo.scene, PAS_NOGI)); if (sm.geometry.userData.skoraPod) (matGetry.userData.uPod as { value: number }).value = 1; (matGetry.userData.uZiarnoK as { value: number }).value = skarp.ziarno ?? 0.37; } // część zawodników z getrami opuszczonymi; 2.1.20: postać 4K — skóra pod getrem
    else if (nazwa === "Buty") sm.material = sm.geometry.getAttribute("aBut") || sm.geometry.userData.but4k ? materialButa(kolB, lekka, !!sm.geometry.userData.postac4k, !!sm.geometry.userData.but4k) : new M({ color: kolB.gorna });
    else if (nazwa === "Sznurowki") { sm.material = materialSznurowek(o.cywil && o.ubranie && !sportowe ? kolB.akcent : kolorSznurowek(kolB.wzor?.sznurowki, kolB.gorna), lekka); if (sm.geometry.userData.but4k) plecionkaSznurowek(sm.material); sm.visible = !o.boso && (!o.cywil || !!o.ubranie || sportowe) && sznurowkiWidoczne(kolB.wzor?.kroj); sm.castShadow = false; } // 2.1.20: sznurówki 3D (buty4k)
    else if (nazwa === "KolnierzButa") { sm.material = materialKolnierzaButa(kolB.gorna, lekka, kolB.wzor?.kolnierz); sm.visible = !o.boso && !o.cywil && kolnierzWidoczny(kolB.wzor?.kroj, h0, kolB.wzor?.skarpeta); sm.castShadow = false; } // 2.1.20: postać 4K — korki „ze skarpetą” (buty4k)
    else if (nazwa === "Wlosy") { if (o.lysy) sm.material = skora(); else sm.material = new M({ color: o.wlosy ?? "#2b1d12" }); }
    else if (nazwa === "Skora") sm.material = skora();
    else if (nazwa === "Stopy") { sm.material = skora(); sm.visible = !!o.boso; if (o.boso) sm.userData.wszystkieLod = true; } // 2.1.20: bose stopy (plaża) — ta sama skóra
    else if (nazwa === "Lajkry") sm.material = c4k ? (matSpod ??= new M({ color: o.spodenki })) : skora(); // 1.6.6: pas uda pod nogawką — ten sam materiał co skóra: lajkry maluje shader bielizny (bieliznaWSkorze) od skośnego brzegu nogawki / cięcia w górę, niżej skóra bez szwu koloru
    else if (nazwa === "Skarpety") sm.material = c4k ? (matSpod ??= new M({ color: o.spodenki })) : o.cywil ? new M({ color: o.skarpety ?? "#f4f4f4" }) : skarp.styl === "klasyczne" ? (matGetry ??= materialGetrow(o.getry, styl.getry, odcienSkory(o.skora), lekka, false, sredniaTeksturySkory(zrodlo.scene, PAS_NOGI))) // klasyczny getr ze stopą: ta sama tkanina do buta
      : (matSkarpet = materialSkarpety(skarp, lekka)); // getr cięty nad kostką, pod nim skarpeta antypoślizgowa (kropki, ściągacz, taśma)
    else if (nazwa === "Przedramie" && dlugi && zrodlo === gltf && !lekka) { sm.material = matRekawa(); sm.geometry = rekawNaPrzedramieniu(sm.geometry); const uD = matKosz.userData.uDlugiR as { value: number } | undefined; if (uD) uD.value = 1; } // G5.19: długi rękaw bez schodka przy łokciu
    else if (nazwa === "Przedramie") sm.material = dlugi ? matRekawa() : o.termo ? materialTermo(o.termo, lekka, o.termoMarka) : skora(); // koszulka z długim rękawem albo termoaktywna pod spodem
    else if (nazwa === "Dlonie") sm.material = o.rekawiczki ? materialRekawic({ kolor: o.rekawiczki, bramkarskie: !!o.rekawiceBr, detale: o.rekawiceBr?.detale, kroj: o.rekawiceBr ? KOD_KROJU_REKAWIC[o.rekawiceBr.kroj ?? krojRekawicOsoby({ id: o.osoba ?? `seed:${o.seed}`, dna: o.dna })] : 0, akcent: o.rekawiceBr?.akcent, dlon: o.rekawiceBr?.dlon, napis: o.rekawiceBr?.napis, marka: o.rekawiceMarka }, lekka) : skora(); // 1.6.3: kształt i detale rękawic (bielizna3d)
    if (nazwa === "Skarpety" && !o.cywil && skarp.styl === "klasyczne" && sm.geometry.morphTargetsRelative) sm.geometry = stopaPodGetrem(sm.geometry); // bez uskoku na wysokości cięcia
    for (const mm of [sm.material as THREE.MeshStandardMaterial]) if ("roughness" in mm && nazwa !== "Koszulka" && !mm.userData.skarpety && !mm.userData.termo && !mm.userData.rekawice && !mm.userData.kolnierzButa && !mm.userData.oczy4k && !mm.userData.sznurowki && !mm.userData.skora4k && !mm.userData.but4k) { mm.roughness = nazwa === "Buty" ? 0.35 : mm.userData.skoraPostaci ? SZORSTKOSC_SKORY : 0.75; mm.metalness = 0; }
  });
  if (pora()) await oddechKroku(); for (const z of zbedneKorki) { if (poraP(kL0_)) await oddechKroku(); z.parent?.remove(z); } // inne warianty kołków — poza klonem (LOD nie może ich pokazać)
  // 2.1.20 (sesja 5): poziomy LOD 1/2 — 2 wywołania rysowania: skóra (tekstura × kolor wierzchołka: rękaw, rękawice, lajkry)
  // i strój/włosy/oczy w kolorach wierzchołków osoby (wzór pasy/rękawy jak shader koszulki, z położenia w spoczynku).
  // Geometria współdzielona (wierzchołki, wagi, morfy), własny tylko atrybut koloru. Przełączanie: ustawLod(g, n).
  if (pora()) await oddechKroku(); const odz = c4k ? o.ubranie : undefined; if (pora()) await oddechKroku(); let hdKosz: THREE.BufferGeometry | undefined, skG: THREE.BufferGeometry | undefined, spG: THREE.BufferGeometry | undefined; if (pora()) await oddechKroku(); if (odz) korzen.traverse((x) => { const m = x as THREE.Mesh; if (!m.isMesh || m.geometry.userData.scalone) return; if (m.userData.czesc === "Koszulka") hdKosz ??= (m.userData.geoHD as THREE.BufferGeometry | undefined) ?? m.geometry; else if (m.userData.czesc === "Skora") skG ??= m.geometry; else if (m.userData.czesc === "Spodnie") spG ??= m.geometry; });
  if (pora()) await oddechKroku(); const projL = lekka || o.cywil ? undefined : o.projekt; // projekt kompletu — wzór na LOD 1/2 z tej samej tekstury
  if (pora()) await oddechKroku(); for (const sm of lodScalone) { if (poraP(kL28_)) await oddechKroku(); 
    const grupa = sm.geometry.userData.scalone as string, src0 = odz && hdKosz ? ksztaltLodOdziezy(sm.geometry, odz, { koszulka: hdKosz, skora: skG, spodnie: spG }, grupa === "SkoraLod") : grupa === "SkoraLod" && !o.cywil && !o.boso ? lydkiPodGetrem(sm.geometry) : grupa === "StrojLod" && !o.cywil ? dekoltLod(sm.geometry) : sm.geometry, src = grupa === "StrojLod" && c4k && !odz?.gora ? spodniePodKoszula(src0, 11) : src0, nr = src.getAttribute("_czesc"), P = src.getAttribute("position"); if (poraP(kL1_)) await oddechKroku(); if (grupa === "StrojLod") naprawNormalneNog(src);
    const geo = new THREE.BufferGeometry(); if (poraP(kL2_)) await oddechKroku(); for (const k of Object.keys(src.attributes)) geo.setAttribute(k, src.attributes[k]);
    if (poraP(kL3_)) await oddechKroku(); for (const k of Object.keys(src.morphAttributes)) geo.morphAttributes[k] = src.morphAttributes[k];
    geo.morphTargetsRelative = src.morphTargetsRelative; if (poraP(kL4_)) await oddechKroku(); geo.setIndex(skoraBezUkrytej(src, indeksLod(src, c4k, !!o.boso), c4k, !!o.boso, lodScalone)); if (poraP(kL5_)) await oddechKroku(); geo.setAttribute("normal", normalneLod(src)); if (poraP(kL6_)) await oddechKroku(); if (dlugi) geo.setAttribute("position", rekawLod(src)); geo.userData = src.userData; geo.boundingSphere = src.boundingSphere;
    if (poraP(kL7_)) await oddechKroku(); const kol = new Float32Array(P.count * 3), c = new THREE.Color(), kSkora = new THREE.Color(odcienSkory(o.skora));
    if (poraP(kL8_)) await oddechKroku(); const b4 = src.userData.but4Lod as Float32Array | undefined, butL = b4 && !o.boso ? kolorButaLod(kolB, o.cywil && o.ubranie && !sportowe ? kolB.akcent : kolorSznurowek(kolB.wzor?.sznurowki, kolB.gorna)) : null;
    // 2.2.0: tkanina na siatce skóry (rękaw, termo, rękawice) — kolor dzielony przez odcień skóry osoby × średnią tekstury (dotąd stałe ×1,45: białe rękawice wyglądały jak goła dłoń)
    if (poraP(kL9_)) await oddechKroku(); const mapaS = (skora() as THREE.MeshStandardMaterial).map, sr = grupa !== "SkoraLod" ? null : (mapaS && sredniaTekstury(src, mapaS, PAS_RAK)) || sredniaTeksturySkory(zrodlo.scene, PAS_NOGI), ks = (v: number, t: number | undefined) => Math.max(0.06, v * (t ?? 0.69));
    const tk = grupa === "SkoraLod" ? new Float32Array(P.count * 4) : null; let iTk = 0; // aTkan: dokładny kolor tkaniny (WebGL — tkaninaNaSkorzeLod); kolor wierzchołka z podziałem zostaje dla WebGPU
    const kom = (hex: string) => { c.set(hex); if (tk) { tk[iTk * 4] = c.r; tk[iTk * 4 + 1] = c.g; tk[iTk * 4 + 2] = c.b; tk[iTk * 4 + 3] = 1; } return c.setRGB(c.r / ks(kSkora.r, sr?.r), c.g / ks(kSkora.g, sr?.g), c.b / ks(kSkora.b, sr?.b)); };
    const kKosz = new THREE.Color(o.koszulka), kDod = new THREE.Color(dod ?? o.koszulka);
    // kołnierz (kolor ściągacza jak shader koszulki) i lamówka krótkiego rękawa — widoczne z daleka, bez „przeskoku” przy zmianie poziomu
    if (poraP(kL10_)) await oddechKroku(); const kKol = ((matKosz.userData as { uKolC?: { value: THREE.Color } }).uKolC?.value ?? kDod).clone(), kLam = kolorLamowki(o.termo ?? o.koszulka, dod, o.koszulka);
    const naWierzchu = c4k && !odz?.gora; /* 2.3.0: polo bez kurtki — kołnierzyk z daleka na piksel, nie smuga koloru */ const zWzorem = grupa === "StrojLod" && (naWierzchu || !!nadr || !o.cywil || !!projL || o.wzor === "pasy" || o.wzor === "rekaw"); // korpus koszulki: wzór, ściągacz, lamówka i nadruk na piksel (strojLod)
    let xRek = 0; if (poraP(kL11_)) await oddechKroku(); if (grupa === "StrojLod") for (let i = 0; i < P.count; i++) if (Math.round(nr ? nr.getX(i) : 0) === 4 && P.getY(i) > 1.2) xRek = Math.max(xRek, Math.abs(P.getX(i)));
    if (poraP(kL18_)) await oddechKroku(); for (let i = 0; i < P.count; i++) {
      const n = Math.round(nr ? nr.getX(i) : 0), x = P.getX(i); iTk = i;
      if (poraP(kL15_)) await oddechKroku(); if (grupa === "SkoraLod") {
        if (c4k && n === 0 && P.getY(i) < 1.0 && !o.boso) kom(o.spodenki); // G5.19: z daleka nogi w spodniach (bez gołego kolana); 2.1.26: boso (plaża) — łydka i stopa w kolorze skóry, nie spodenek
        else if (n === 1 && !dlugi && o.termo) kom(o.termo); // 2.2.0: termo pod krótkim rękawem także z daleka
        else if (n === 1 && dlugi) kom(odz ? (odz.gora === "kamizelka" ? odz.c2 : odz.gora ? odz.c1 : o.koszulka) : o.wzor === "rekaw" ? dod : o.koszulka); /* przedramię długiego rękawa w kolorze rękawa (wzór „rekaw”: kurtka pod kamizelką) */
        else if (n === 2 && (o.rekawiceBr || o.rekawiczki)) { // 2.2.0: z daleka też widać parę — mankiet, wierzch, wnętrze i palce (dotąd cała dłoń w kolorze lateksu)
          const D = o.rekawiceBr?.detale, t = (Math.abs(x) - 0.417) * 0.587 - (P.getY(i) - 1.278) * 0.567 + (P.getZ(i) - 0.088) * 0.578, Nn = src.getAttribute("normal"), wn = Nn ? Nn.getX(i) * Math.sign(x) < -0.2 : false;
          if (poraP(kL12_)) await oddechKroku(); kom(!o.rekawiceBr ? o.rekawiczki ?? "#222222" : t < 0.245 ? D?.mankiet ?? o.rekawiceBr.akcent ?? o.rekawiczki! : wn ? o.rekawiceBr.dlon ?? o.rekawiczki! : D && t > 0.36 ? D.czubki : o.rekawiczki ?? "#222222"); } else if (n === 3 && (c4k || (o.lajkry && P.getY(i) > KROJ_SPODENEK.brzeg + nogaDy + 0.004))) kom(c4k ? o.spodenki : o.lajkry!); else c.setRGB(1, 1, 1);
      } else if (n === 4) {
        const y = P.getY(i), z = P.getZ(i);
        if (poraP(kL13_)) await oddechKroku(); c.copy((o.wzor === "pasy" && ((x + 0.5) * 7.5) % 1 > 0.5 && Math.abs(x) < 0.2) || (o.wzor === "rekaw" && Math.abs(x) > 0.21) ? kDod : kKosz);
        if (poraP(kL14_)) await oddechKroku(); if (zWzorem) { c.setRGB(1, 1, 1); } // 2.2.0: kołnierz i lamówka też na piksel (wzorStrojuLod) — z kolorów rzadkich wierzchołków wychodziły ząbki
        else if (y > 1.565 && Math.hypot(x, z - 0.02) < 0.095) c.copy(o.cywil ? kKosz : kKol); // ściągacz kołnierza
        else if (!dlugi && !o.cywil && Math.abs(x) > xRek - 0.022 && y > 1.2) c.copy(kLam); // lamówka rękawa
        // pasy / rękawy / projekt — shader stroju LOD, jak na pełnym modelu
      }
      else if (o.boso && (n === 6 || n === 7 || n === 8 || n === 12)) c.copy(kSkora).multiplyScalar(0.85); // 2.1.20: boso (plaża) — z daleka łydka i stopa w kolorze skóry
      else if (n === 5 || n === 11 || (c4k && (n === 6 || n === 7))) c.set(o.spodenki); else if (n === 6) c.set(o.getry); else if (n === 7) c.set(kolB.wzor?.kroj === 1 && P.getY(i) < 0.134 ? kolB.gorna : o.skarpety ?? o.getry); else if (n === 8) { if (butL && b4) butL(b4[i * 4], b4[i * 4 + 1], b4[i * 4 + 2], c); else c.set(kolB.gorna); } else if (n === 12) c.set(kolB.podeszwa); // skarpeta buta, cholewka (wzór pary uśredniony), podeszwa
      else if (n === 9) { if (o.lysy) c.copy(kSkora).multiplyScalar(0.85); else c.set(o.wlosy ?? "#2b1d12"); } else c.set("#75685e"); // oko z daleka: białko, tęczówka, rzęsy i cień razem (jasne plamki wyglądały jak puste oczy)
      if (poraP(kL17_)) await oddechKroku(); if (grupa === "StrojLod" && !(zWzorem && n === 4)) { const mx = Math.max(c.r, c.g, c.b); if (poraP(kL16_)) await oddechKroku(); if (mx > BIEL_LOD) c.multiplyScalar(BIEL_LOD / mx); } // biel dzianiny jak z bliska (albedoTkanin i cień splotu) — z daleka spodenki robiły się kredowe
      kol[i * 3] = c.r; kol[i * 3 + 1] = c.g; kol[i * 3 + 2] = c.b;
    }
    if (poraP(kL19_)) await oddechKroku(); geo.setAttribute("color", new THREE.BufferAttribute(kol, 3)); if (poraP(kL21_)) await oddechKroku(); if (tk) { geo.setAttribute("aTkan", new THREE.BufferAttribute(tk, 4)); if (poraP(kL20_)) await oddechKroku(); geo.setAttribute("aSpo", src.getAttribute("position")); } /* położenie spoczynkowe do mapy twarzy: wspólny bufor wszystkich osób */ if (poraP(kL22_)) await oddechKroku(); if (zWzorem) geo.setAttribute("aWzorL", new THREE.BufferAttribute(cechaWzoruLod(src, !!nadr && !c4k), 1)); sm.geometry = geo;
    if (poraP(kL27_)) await oddechKroku(); if (grupa === "SkoraLod") { const m = klonMaterialu(skora() as THREE.MeshStandardMaterial); m.vertexColors = true; m.userData = { ...m.userData, skoraPostaci: true, lodScalony: true }; if (poraP(kL23_)) await oddechKroku(); tkaninaNaSkorzeLod(m, dlugi && !o.cywil && !o.rekawiceBr && !o.rekawiczki ? kolorLamowki(o.koszulka, dod) : null, o.cywil ? 0 : BRZEG_SPODENEK + nogaDy + LAJKRY_NAD_BRZEGIEM, o.lajkry ?? o.spodenki); sm.material = m; sm.userData.czesc = "SkoraLod"; }
    else { const m = new M({ vertexColors: true }); if ("roughness" in m) { (m as THREE.MeshStandardMaterial).roughness = 0.75; (m as THREE.MeshStandardMaterial).metalness = 0; } m.userData.lodScalony = true; if (grupa === "StrojLod" && !o.cywil) { m.side = THREE.DoubleSide; m.shadowSide = THREE.BackSide; } /* 2.3.0: z daleka też widać wnętrze nogawki — bez niego brzeg wyglądał na postrzępiony */ if (poraP(kL25_)) await oddechKroku(); if (zWzorem) { if (odz?.gora) materialLodOdziezy(m, odz, lekka); else wzorStrojuLod(m, o, dod, projL, (o.cywil && !naWierzchu) || o.koszulkaPolo ? kKosz : kKol, dlugi || (o.cywil && !naWierzchu) ? null : kLam, nadr); if (poraP(kL24_)) await oddechKroku(); if (!o.boso && !o.cywil) szczegolyStrojuLod(m, matGetry); /* fałdy i opuszczone getry także z daleka */ } if (poraP(kL26_)) await oddechKroku(); if (grupa === "StrojLod" && !o.boso && (sportowe || !o.cywil)) butyDaleko(m, kolB); sm.material = m; sm.userData.czesc = "StrojLod"; }
    sm.userData.lod = geo.userData.lod; sm.castShadow = !lekka; sm.receiveShadow = false; sm.frustumCulled = true; sm.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 2.2);
  }
  if (pora()) await oddechKroku(); if (!o.cywil) korzen.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh && m.geometry.userData.scalone === "StrojLod" && !Array.isArray(m.material)) hakNogawkiLod(m.material, nogaDy); }); // BL6: nogawka z daleka podjeżdża jak z bliska
  if (pora()) await oddechKroku(); if (!o.cywil) { if (pora()) await oddechKroku(); const B: Record<number, number> = {}, U: [number, { value: number }][] = []; if (pora()) await oddechKroku(); korzen.traverse((x) => { const m = x as THREE.Mesh, g = m.isMesh ? m.geometry : undefined, l = (g?.userData.lod as number | undefined) ?? 0; if (g?.userData.scalone === "StrojLod") B[l] = Math.max(B[l] ?? 0, brzegNogawkiLod(g)); else if (g?.userData.scalone === "SkoraLod" && (m.material as THREE.Material).userData.uLajL) U.push([l, (m.material as THREE.Material).userData.uLajL as { value: number }]); }); if (pora()) await oddechKroku(); for (const [l, u] of U) { if (poraP(kL29_)) await oddechKroku(); if (B[l]) u.value = Math.max(u.value, B[l] + 0.004); } } // lajkry nie wychodzą spod uproszczonej nogawki (jasny pasek na udzie w kadrze TV)
  if (pora()) await oddechKroku(); if (odz) { if (pora()) await oddechKroku(); (await ubierz4kKroki(korzen, odz, lekka)); if (pora()) await oddechKroku(); korzen.userData.kieszen4k = odz.gora ?? undefined; } // prawdziwe ubranie (przed napisami — te liczą położenie z siatki)
  if (pora()) await oddechKroku(); if (c4k && !odz?.gora) korzen.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh && m.userData.czesc === "Spodnie") m.geometry = spodniePodKoszula(m.geometry); }); // koszulka na wierzchu: pas spodni pod rąbkiem
  if (pora()) await oddechKroku(); if (nadr && matSpod && !c4k) nadrukNaSpodenkach(matSpod, nadr);
  if (pora()) await oddechKroku(); if (o.cywil && !c4k && !o.rekawiczki) mankietCywila(korzen, o.koszulka, skora() as THREE.MeshStandardMaterial);
  // 1.6.4: płaskie naszywki na piersi koszulki — odległość od osi z siatki „Koszulka” (najdalej wysunięty punkt pod całą naszywką
  // + 3 mm), nie stała 0,145: na wypukłej klatce piersiowej stała płaszczyzna wchodziła w tkaninę (znak partnera sędziów widoczny
  // jako ułamek — półkole, trójkąt; tarcza PZPN z uciętym rogiem).
  if (pora()) await oddechKroku(); const zPiersi = (x: number, y: number, w: number, h: number, zap: number) => { let z = -1;
    korzen.traverse((ob) => { const m = ob as THREE.Mesh; if (!m.isMesh || m.userData.czesc !== "Koszulka") return; const p = m.geometry.getAttribute("position");
      for (let i = 0; i < p.count; i++) { const vx = p.getX(i), vy = p.getY(i); if (Math.abs(vx - x) <= w / 2 + 0.01 && Math.abs(vy - y) <= h / 2 + 0.01) z = Math.max(z, p.getZ(i)); } });
    return z > 0.05 && z < 0.3 ? z + 0.003 : zap; };
  /** sesja 7 (26.12): plecy koszulki w pasie napisu (wierzchołki tułowia z < 0): środek w x, szerokość i powierzchnia — napis służb
   *  (STEWARD + numer) na plecach, nie szerszy niż plecy. Dawniej stała płaszczyzna 0,36 m na z = −0,16 wisiała ~6 cm za plecami
   *  (plecy z ≈ −0,10): z kamery z boku napis wyglądał na przesunięty i wychodził na bok. Brak danych — dawne wartości. */
  // tylko tułów |x| < 0,2 (rękawy są w tej samej siatce koszulki — x do ±0,35)
  if (pora()) await oddechKroku(); const plecyKoszulki = (y: number, h: number) => { let x0 = Infinity, x1 = -Infinity, z = 1;
    korzen.traverse((ob) => { const m = ob as THREE.Mesh; if (!m.isMesh || m.userData.czesc !== "Koszulka") return; const p = m.geometry.getAttribute("position");
      for (let i = 0; i < p.count; i++) { const vz = p.getZ(i), vy = p.getY(i); if (vz < -0.03 && Math.abs(vy - y) <= h / 2 && Math.abs(p.getX(i)) < 0.2) { const vx = p.getX(i); x0 = Math.min(x0, vx); x1 = Math.max(x1, vx); z = Math.min(z, vz); } } });
    return x1 - x0 > 0.15 && x1 - x0 < 0.45 && z < -0.05 && z > -0.3 ? { x: (x0 + x1) / 2, w: x1 - x0, z: z - 0.004 } : null; };
  if (pora()) await oddechKroku(); if (o.naszywka) { // emblemat Kolegium Sędziów na piersi (tarcza z herbem PZPN)
    if (pora()) await oddechKroku(); korzen.updateMatrixWorld(true);
    if (pora()) await oddechKroku(); const kosc = korzen.getObjectByName("spine_03") ?? korzen.getObjectByName("spine_02");
    if (pora()) await oddechKroku(); if (kosc) {
      if (pora()) await oddechKroku(); const c = document.createElement("canvas"); if (pora()) await oddechKroku(); c.width = 64; if (pora()) await oddechKroku(); c.height = 80; if (pora()) await oddechKroku(); const x = c.getContext("2d")!;
      if (pora()) await oddechKroku(); x.fillStyle = "#ffffff"; if (pora()) await oddechKroku(); x.beginPath(); if (pora()) await oddechKroku(); x.moveTo(4, 4); if (pora()) await oddechKroku(); x.lineTo(60, 4); if (pora()) await oddechKroku(); x.lineTo(60, 46); if (pora()) await oddechKroku(); x.quadraticCurveTo(32, 78, 4, 46); if (pora()) await oddechKroku(); x.closePath(); if (pora()) await oddechKroku(); x.fill();
      if (pora()) await oddechKroku(); const oz = typeof o.naszywka === "object" ? o.naszywka : null; /* 2.2.0: odznaka organu rozgrywek (strojSedziego3d.odznakaSedziego) */ if (pora()) await oddechKroku(); x.fillStyle = oz?.kolor ?? "#c8102e"; if (pora()) await oddechKroku(); x.fillRect(10, 10, 44, 18); if (pora()) await oddechKroku(); x.fillStyle = "#ffffff"; if (pora()) await oddechKroku(); x.font = "bold 11px Arial"; if (pora()) await oddechKroku(); x.textAlign = "center"; if (pora()) await oddechKroku(); x.fillText(oz?.gora ?? "PZPN", 32, 23);
      if (pora()) await oddechKroku(); x.fillStyle = "#111111"; if (pora()) await oddechKroku(); x.font = "bold 8px Arial"; if (pora()) await oddechKroku(); x.fillText(oz?.linie[0] ?? "KOLEGIUM", 32, 40); if (pora()) await oddechKroku(); x.fillText(oz?.linie[1] ?? "SĘDZIÓW", 32, 50);
      if (pora()) await oddechKroku(); const t = new THREE.CanvasTexture(c); if (pora()) await oddechKroku(); t.colorSpace = THREE.SRGBColorSpace;
      if (pora()) await oddechKroku(); const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.094), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
      if (pora()) await oddechKroku(); pl.name = "odznakaSedziego"; if (pora()) await oddechKroku(); pl.position.set(0.085, 1.43, zPiersi(0.085, 1.43, 0.075, 0.094, 0.145)); if (pora()) await oddechKroku(); g.add(pl); if (pora()) await oddechKroku(); g.updateMatrixWorld(true); if (pora()) await oddechKroku(); kosc.attach(pl);
    }
  }
  if (pora()) await oddechKroku(); if (o.naszywka && o.producent && typeof Image !== "undefined") { // 1.6.3: znak partnera technicznego kolegium na prawej piersi — sam znak, bez tła
    if (pora()) await oddechKroku(); korzen.updateMatrixWorld(true);
    if (pora()) await oddechKroku(); const kosc = korzen.getObjectByName("spine_03") ?? korzen.getObjectByName("spine_02");
    if (pora()) await oddechKroku(); if (kosc) {
      if (pora()) await oddechKroku(); const c = document.createElement("canvas"); if (pora()) await oddechKroku(); c.width = c.height = 96; if (pora()) await oddechKroku(); const t = new THREE.CanvasTexture(c); if (pora()) await oddechKroku(); t.colorSpace = THREE.SRGBColorSpace;
      if (pora()) await oddechKroku(); const im = new Image(); if (pora()) await oddechKroku(); im.onload = () => { c.getContext("2d")!.drawImage(im, 4, 4, 88, 88); t.needsUpdate = true; };
      if (pora()) await oddechKroku(); im.src = uriLogo(o.producent, { uklad: "znak", mono: kontrast(o.koszulka), sprzet: true });
      if (pora()) await oddechKroku(); const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.052, 0.052), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
      if (pora()) await oddechKroku(); pl.position.set(-0.085, 1.445, zPiersi(-0.085, 1.445, 0.052, 0.052, 0.145)); if (pora()) await oddechKroku(); g.add(pl); if (pora()) await oddechKroku(); g.updateMatrixWorld(true); if (pora()) await oddechKroku(); kosc.attach(pl);
    }
  }
  if (pora()) await oddechKroku(); if (o.odziez && typeof Image !== "undefined") { // 1.6.3: kurtka/dres/kamizelka sztabu w marce producenta z umowy klubu
    if (pora()) await oddechKroku(); korzen.updateMatrixWorld(true);
    if (pora()) await oddechKroku(); const kosc = korzen.getObjectByName("spine_03") ?? korzen.getObjectByName("spine_02");
    if (pora()) await oddechKroku(); if (kosc) {
      if (pora()) await oddechKroku(); const z = o.cywil && !c4k ? 0.165 : 0.145, kol = kontrast(o.koszulka);
      if (pora()) await oddechKroku(); const znak = (uri: string | undefined, x: number, rozm: number) => { if (!uri) return;
        // 2.11.1: ta sama rozdzielczość i filtr co znaki na wierzchu rezerwowych (ubior3d.znakiWierzchu) — jakość 1:1
        const c = document.createElement("canvas"); c.width = c.height = 128; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
        const im = new Image(); im.onload = () => { const k = Math.min(120 / (im.width || 120), 120 / (im.height || 120)), w = (im.width || 120) * k, h = (im.height || 120) * k; c.getContext("2d")!.drawImage(im, 64 - w / 2, 64 - h / 2, w, h); t.needsUpdate = true; };
        im.src = uri;
        const pl = new THREE.Mesh(new THREE.PlaneGeometry(rozm, rozm), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
        pl.position.set(x, 1.44, z); g.add(pl); g.updateMatrixWorld(true); kosc.attach(pl); };
      if (pora()) await oddechKroku(); znak(o.odziez.marka ? uriLogo(o.odziez.marka, { uklad: "znak", mono: kol, sprzet: true }) : undefined, -0.09, 0.05); // prawa pierś: znak producenta (bez tła)
      if (pora()) await oddechKroku(); znak(o.odziez.herb, 0.09, 0.065); // lewa pierś: herb klubu (UEFA 44.02 — odzież niemeczowa)
      if (pora()) await oddechKroku(); if (o.odziez.nazwa) { // plecy: nazwa klubu (pod napisem funkcji, jeśli jest)
        // 2.2.0: litery ok. 5 cm (dawniej 2 cm — nieczytelne nawet z bliska), długa nazwa w dwóch wierszach; kolor o większym kontraście do odzieży. MODEL: wymiary
        if (pora()) await oddechKroku(); const c = document.createElement("canvas"); if (pora()) await oddechKroku(); c.width = 768; if (pora()) await oddechKroku(); c.height = 288; if (pora()) await oddechKroku(); const x = c.getContext("2d")!; if (pora()) await oddechKroku(); const tx = o.odziez.nazwa.toLocaleUpperCase("pl-PL"), sl = tx.split(/\s+/); if (pora()) await oddechKroku(); x.font = "bold 100px Arial"; if (pora()) await oddechKroku(); const sz = (t: string) => (x.measureText(t)?.width ?? t.length * 60);
        if (pora()) await oddechKroku(); let W = [tx]; if (pora()) await oddechKroku(); if (sl.length > 1 && sz(tx) > 900) { if (pora()) await oddechKroku(); let naj = Infinity; if (pora()) await oddechKroku(); for (let i = 1; i < sl.length; i++) { if (poraP(kL30_)) await oddechKroku();  const a = sl.slice(0, i).join(" "), b = sl.slice(i).join(" "), m = Math.max(sz(a), sz(b)); if (m < naj) { naj = m; W = [a, b]; } } }
        if (pora()) await oddechKroku(); const f = Math.min(132 / W.length + 14, (740 * 100) / Math.max(...W.map(sz))), jas = new THREE.Color(o.koszulka), L = 0.2126 * jas.r + 0.7152 * jas.g + 0.0722 * jas.b; if (pora()) await oddechKroku(); x.fillStyle = 1.05 / (L + 0.05) >= 4.5 ? "#ffffff" : "#14181f"; if (pora()) await oddechKroku(); x.font = `bold ${f}px Arial`;
        if (pora()) await oddechKroku(); x.textAlign = "center"; if (pora()) await oddechKroku(); x.textBaseline = "middle"; if (pora()) await oddechKroku(); W.forEach((t, i) => x.fillText(t, 384, 144 + (i - (W.length - 1) / 2) * f * 1.12));
        if (pora()) await oddechKroku(); const t = obrazNazwy(`${W.join("|")}|${x.fillStyle}`, c); if (pora()) await oddechKroku(); t.colorSpace = THREE.SRGBColorSpace;
        if (pora()) await oddechKroku(); const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.1275), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
        if (pora()) await oddechKroku(); pl.position.set(0, o.napis ? 1.265 : 1.42, -(o.cywil && !c4k ? 0.175 : 0.16)); if (pora()) await oddechKroku(); pl.rotation.y = Math.PI; if (pora()) await oddechKroku(); g.add(pl); if (pora()) await oddechKroku(); g.updateMatrixWorld(true); if (pora()) await oddechKroku(); kosc.attach(pl);
      }
    }
  }
  if (pora()) await oddechKroku(); if (o.napis) { // napis roli (POLICJA, STEWARD, OCHRONA, MEDIA…): duży na plecach i mniejszy na piersi — jak na prawdziwych kamizelkach
    if (pora()) await oddechKroku(); korzen.updateMatrixWorld(true);
    if (pora()) await oddechKroku(); const kosc = korzen.getObjectByName("spine_03") ?? korzen.getObjectByName("spine_02");
    if (pora()) await oddechKroku(); if (kosc) {
      if (pora()) await oddechKroku(); const nrK = o.napisNr, kH = nrK ? NAPIS_NR_H : 1; // z numerem: płaszczyzna wyższa w dół (napis zostaje na swoim miejscu)
      if (pora()) await oddechKroku(); const t = nrK ? teksturaNapisuRoliNr(o.napis, nrK, o.napisKolor ?? "#ffffff") : teksturaNapisuRoli(o.napis, o.napisKolor ?? "#ffffff");
      if (pora()) await oddechKroku(); const yPl = NAPIS_ROLI.plecy.y - NAPIS_ROLI.plecy.h * (kH - 1) / 2, hPl = NAPIS_ROLI.plecy.h * kH, pk = plecyKoszulki(yPl, hPl);
      if (pora()) await oddechKroku(); const wPl = pk ? Math.min(NAPIS_ROLI.plecy.w, pk.w * 0.78) : NAPIS_ROLI.plecy.w; // proporcje tekstury zachowane (wysokość skalowana z szerokością)
      if (pora()) await oddechKroku(); if (!(odz?.gora && napisUbrania(korzen, t, { x: 0, y: yPl, w: Math.min(0.30, wPl), h: hPl * (Math.min(0.30, wPl) / NAPIS_ROLI.plecy.w), tyl: true }, "napisRoliPlecy", lekka))) {
      if (pora()) await oddechKroku(); const pl = new THREE.Mesh(new THREE.PlaneGeometry(wPl, hPl * (wPl / NAPIS_ROLI.plecy.w)), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
      if (pora()) await oddechKroku(); pl.name = "napisRoliPlecy"; if (pora()) await oddechKroku(); pl.userData.wszystkieLod = true; // sesja 7 (26.12): napis służb także na planie średnim/dalekim (otoczenie meczu buduje osoby w LOD 2 — STEWARD/FOTO znikały)
       if (pora()) await oddechKroku(); pl.position.set(pk?.x ?? 0, yPl, pk?.z ?? -0.16); if (pora()) await oddechKroku(); pl.rotation.y = Math.PI; if (pora()) await oddechKroku(); g.add(pl); if (pora()) await oddechKroku(); g.updateMatrixWorld(true); if (pora()) await oddechKroku(); kosc.attach(pl); }
      // 2.1.13: przód — mniejszy napis na piersi (nad mostkiem; pod znakami odzieży sztabu, gdy są), płaszczyzna na wypukłej klatce (zPiersi)
      if (pora()) await oddechKroku(); const hP = NAPIS_ROLI.przod.h * kH, yP = (o.odziez ? NAPIS_ROLI.przod.yPodZnakami : NAPIS_ROLI.przod.y) - NAPIS_ROLI.przod.h * (kH - 1) / 2, wP = NAPIS_ROLI.przod.w, uG = odz?.gora, zam = uG === "kurtka" || uG === "mundur" || uG === "puchowka", kP = zam ? 0.56 : uG === "kamizelka" ? 0.74 : 1, xP = zam ? 0.082 : 0; // zamek przecinał napis na środku
      if (pora()) await oddechKroku(); if (!(odz?.gora && napisUbrania(korzen, t, { x: xP, y: yP, w: wP * kP, h: hP * kP }, "napisRoliPrzod", lekka))) {
      if (pora()) await oddechKroku(); const pp = new THREE.Mesh(new THREE.PlaneGeometry(wP * kP, hP * kP), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
      if (pora()) await oddechKroku(); pp.name = "napisRoliPrzod"; if (pora()) await oddechKroku(); pp.userData.wszystkieLod = true; if (pora()) await oddechKroku(); pp.position.set(xP, yP, zPiersi(xP, yP, wP * kP, hP * kP, o.cywil && !c4k ? 0.165 : 0.145)); if (pora()) await oddechKroku(); g.add(pp); if (pora()) await oddechKroku(); g.updateMatrixWorld(true); if (pora()) await oddechKroku(); kosc.attach(pp); }
    }
  }
  // jeden szkielet na postać: części (koszulka, spodenki, skóra…) po klonowaniu miały osobne kopie Skeleton → macierze kości
  // liczone kilka razy na klatkę; wspólny obiekt = jedno przeliczenie na postać (CPU). Lista części — LOD (lodPostaci).
  if (pora()) await oddechKroku(); const czesci: THREE.Mesh[] = []; if (pora()) await oddechKroku(); let szk: THREE.Skeleton | undefined;
  if (pora()) await oddechKroku(); korzen.traverse((x) => {
    const sm = x as THREE.SkinnedMesh; if (!sm.isMesh || !sm.userData.czesc) return; czesci.push(sm);
    if (!sm.isSkinnedMesh) return;
    if (!szk) szk = sm.skeleton;
    else if (sm.skeleton !== szk && sm.skeleton.bones.length === szk.bones.length && sm.skeleton.bones.every((b, i) => b === szk!.bones[i])) sm.bind(szk, sm.bindMatrix);
  });
  if (pora()) await oddechKroku(); const mixer = new THREE.AnimationMixer(korzen);
  if (pora()) await oddechKroku(); const akcje: Record<string, THREE.AnimationAction> = {};
  if (pora()) await oddechKroku(); for (const clip of zrodlo.animations) { if (poraP(kL32_)) await oddechKroku(); 
    const a = mixer.clipAction(clip); akcje[clip.name] = a;
    if (poraP(kL31_)) await oddechKroku(); if (!["trucht", "sprint", "stoi", "radosc", "siedzi", "klaszcze", "biegTylem", "radoscPiesc", "radoscSamolot", "radoscSkok", ...LOKO, ...KLIPY_SCEN].includes(clip.name)) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; }
  }
  if (pora()) await oddechKroku(); const gen = !!akcje.chod; // klipy z generatora ruchu (faza z drogi); model cywila ma dawne klipy — dawna logika
  if (pora()) await oddechKroku(); for (const n of gen ? LOKO : ["stoi", "trucht", "sprint", "biegTylem"]) { if (poraP(kL36_)) await oddechKroku();  const a = akcje[n]; if (poraP(kL35_)) await oddechKroku(); if (a) { a.play(); if (poraP(kL33_)) await oddechKroku(); a.setEffectiveWeight(n === "stoi" ? 1 : 0); if (poraP(kL34_)) await oddechKroku(); a.time = ((h0 >>> 9) % 1000) / 1000 * a.getClip().duration; if (gen && V_PROJ[n]) a.timeScale = 0; } }
  // sylwetka z prawdziwej budowy ciała (engine/budowa.ts): wzrost co do centymetra (1 j. = 1 m), szerokość z wagi/BMI i somatotypu
  // (barki, klatka, talia/brzuszek, biodra, uda, łydki, ramiona), głowa bez liniowego wzrostu — sylwetka3d.ts. Proporcje osobnicze z DNA.
  if (pora()) await oddechKroku(); const syl = nalozSylwetke(g, korzen, budowaDo3D(o, h0), { barki: styl.barki, nogi: styl.nogi, rece: styl.rece, wybor: proporcjeZWygladu(o.dna) }, o.skocz, !!o.kobieta, { osoba: o.dna ?? h0, sport: !o.cywil && (o.rola == null || ["zawodnik", "bramkarz", "junior", "sedzia"].includes(o.rola)), odziez: !!(o.cywil && o.ubranie) });
  if (pora()) await oddechKroku(); const kosci: Record<string, THREE.Bone | undefined> = {};
  if (pora()) await oddechKroku(); for (const n of KOSCI_DYN) { if (poraP(kL37_)) await oddechKroku(); kosci[n] = korzen.getObjectByName(n) as THREE.Bone | undefined; }
  if (pora()) await oddechKroku(); const postawa: [THREE.Object3D, THREE.Quaternion][] = [], przyCiele: [THREE.Object3D, THREE.Vector3][] = [];
  if (pora()) await oddechKroku(); { if (pora()) await oddechKroku(); let h = (h0 * 40503 + 17) >>> 0; if (pora()) await oddechKroku(); const los = (a: number, b: number) => { h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489917) >>> 0; return a + ((h ^ (h >>> 16)) >>> 0) % 1000 / 1000 * (b - a); };
    if (pora()) await oddechKroku(); const dodaj = (n: string, x: number, y: number, z: number) => { const b = korzen.getObjectByName(n); if (b) postawa.push([b, new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z))]); };
    if (pora()) await oddechKroku(); dodaj("spine_01", los(-0.05, 0.07), 0, los(-0.025, 0.025)); if (pora()) await oddechKroku(); dodaj("spine_03", los(-0.04, 0.05), los(-0.03, 0.03), 0);
    if (pora()) await oddechKroku(); dodaj("neck_01", los(-0.07, 0.06), los(-0.05, 0.05), los(-0.012, 0.012)); if (pora()) await oddechKroku(); dodaj("head", los(-0.05, 0.05) - 0.075 /* wzrok przed siebie: pozy spoczynkowe chyliły głowę o ok. 5° (mina „spode łba”) */, los(-0.05, 0.05), los(-0.013, 0.013) /* przechył do 1,5° — większy razem z szyją wyglądał jak krzywe usta i oczy */);
    if (pora()) await oddechKroku(); for (const st of ["l", "r"]) { if (poraP(kL40_)) await oddechKroku();  dodaj("upperarm_" + st, los(-0.06, 0.06), los(-0.05, 0.05), los(-0.045, 0.045) /* ±0,09 dawało dłoń 10 cm od uda */); if (poraP(kL38_)) await oddechKroku(); dodaj("lowerarm_" + st, los(-0.1, 0.05), 0, 0); if (poraP(kL39_)) await oddechKroku(); dodaj("foot_" + st, 0, 0, los(-0.08, 0.08)); }
  }
  if (pora()) await oddechKroku(); const odw = postawaSylwetki(korzen, syl), odwiedzenie = odw.length ? 2 * Math.acos(Math.min(1, Math.abs(odw[0][1].w))) : 0; if (pora()) await oddechKroku(); postawa.push(...odw); // masywni: ramiona lekko odwiedzione od tułowia
  if (pora()) await oddechKroku(); for (const [n, kat] of [["clavicle", 0.03], ["upperarm", 0.075]] as const) { if (poraP(kL45_)) await oddechKroku(); for (const [st, zn] of [["l", -1], ["r", 1]] as const) { if (poraP(kL44_)) await oddechKroku();  // grafika 4K: barki opadają, ręce wiszą przy tułowiu (obrót wokół osi przód–tył postaci, w układzie kości z pozy spoczynkowej)
    const b = korzen.getObjectByName(`${n}_${st}`); if (!b) continue; const q0 = new THREE.Quaternion(); if (poraP(kL41_)) await oddechKroku(); for (let o: THREE.Object3D | null = b; o && o !== korzen; o = o.parent) q0.premultiply(o.quaternion);
    if (poraP(kL42_)) await oddechKroku(); postawa.push([b, q0.clone().invert().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), zn * kat)).multiply(q0)]); if (poraP(kL43_)) await oddechKroku(); if (n === "upperarm") przyCiele.push([b, new THREE.Vector3(0, 0, zn).applyQuaternion(q0.clone().invert())]); } }
  if (pora()) await oddechKroku(); const wStaniu = Math.max(0.08, Math.min(0.42, (syl.reka ?? 0.09) + REKA_KLIPU - odwiedzenie)); // w staniu dłoń tuż obok uda tej osoby
  if (pora()) await oddechKroku(); const zapK = KOSCI_DYN.map((n) => kosci[n]).filter(Boolean) as THREE.Object3D[];
  // kierunek „twarzy” (przód postaci, +Z) w układzie kości głowy — do patrzenia na piłkę (patrzGlowa)
  if (pora()) await oddechKroku(); let przodGlowy: THREE.Vector3 | undefined, bokGlowy: THREE.Vector3 | undefined;
  if (pora()) await oddechKroku(); if (kosci.head) { if (pora()) await oddechKroku(); g.updateMatrixWorld(true); if (pora()) await oddechKroku(); const qh = kosci.head.getWorldQuaternion(new THREE.Quaternion()), qg = g.getWorldQuaternion(new THREE.Quaternion()); if (pora()) await oddechKroku(); przodGlowy = new THREE.Vector3(0, 0, 1).applyQuaternion(qg).applyQuaternion(qh.invert()).normalize(); if (pora()) await oddechKroku(); bokGlowy = new THREE.Vector3(1, 0, 0).applyQuaternion(qg).applyQuaternion(qh).normalize(); }
  if (pora()) await oddechKroku(); const bind = new Map<THREE.Object3D, THREE.Quaternion>(zapK.map((k) => [k, k.quaternion.clone()]));
  if (pora()) await oddechKroku(); const dlonie = przygotujDlonie(korzen, h0, kosci);
  // 2.2.0: strój zachowuje swój shader po uproszczeniu do Lamberta (uproscMaterialy — szatnia, rozmowy, ceremonie na słabym telefonie):
  // bez niego getr zakrywał całe udo (próg wysokości jest w shaderze), a koszulka i spodenki traciły numer i lamówki
  if (pora()) await oddechKroku(); for (const m of [matKosz, matSpod, matGetry, matRekawaC, matSkarpet]) { if (poraP(kL46_)) await oddechKroku(); if (m && !lekka) m.userData.shaderDlaLamberta = m.userData.splotDlaLamberta = true; }
  if (pora()) await oddechKroku(); albedoTkanin(matKosz, matSpod, matGetry); // 2.1.24: biel tkaniny ≤ 0,8 liniowo (~90% sRGB) — prawdziwa biała dzianina, bez poświaty w zbliżeniach
  // tkaniny PBR (dzianina, splot, ściągacz, fałdy, szwy, nadruk sponsora; brud/błoto/deszcz przez ustawStanStroju) — pełna grafika, stroje meczowe
  if (pora()) await oddechKroku(); if (!lekka && !o.cywil) { if (pora()) await oddechKroku(); nalozTkanine(matKosz, "koszulka", { sponsor: o.projekt ? undefined : o.sponsor }); if (pora()) await oddechKroku(); if (matRekawaC) nalozTkanine(matRekawaC, "koszulka", { sponsor: undefined }); if (pora()) await oddechKroku(); if (matSpod) nalozTkanine(matSpod, "spodenki"); if (pora()) await oddechKroku(); if (matGetry) nalozTkanine(matGetry, "getry"); } // z projektem sponsorzy są w jego teksturze
  // P9 r2: ubrania cywilne — wełna garnituru, dzianina swetra, dres sztabu (proceduralne mapy, bez zmian shadera; tylko pełna grafika)
  // P16: także w trybie lekkim (Lambert: sama mapa normalnych — jedna tekstura, bez zmiany shadera)
  else if (c4k && !lekka) { if (pora()) await oddechKroku(); nalozTkanine(matKosz, "koszulka", { sponsor: undefined }); if (pora()) await oddechKroku(); if (matRekawaC) nalozTkanine(matRekawaC, "koszulka", { sponsor: undefined }); if (pora()) await oddechKroku(); if (matSpod) nalozTkanine(matSpod, "spodenki"); } // G5.19: tkaniny 4K (mipmapy, UV 1 = 1 m) — proceduralna faktura cywilna dawała morę na nowym UV
  else if (o.cywil) { if (pora()) await oddechKroku(); const tk = tkaninaDlaRoli(o.rola, !!o.odziez); if (pora()) await oddechKroku(); nalozTkanineCywilna(matKosz, tk); if (pora()) await oddechKroku(); nalozTkanineCywilna(matSpod, tk === "dres" ? "dres" : "welna"); if (pora()) await oddechKroku(); if (matRekawaC) nalozTkanineCywilna(matRekawaC, tk); }
  if (pora()) await oddechKroku(); const falowanie = !lekka ? { value: new THREE.Vector2() } : undefined; if (pora()) await oddechKroku(); if (falowanie) { if (pora()) await oddechKroku(); dodajFalowanie(matKosz, falowanie); if (pora()) await oddechKroku(); const ruch = { get value() { return Math.max(0, Math.min(1, (falowanie.value.y - 0.0025) / 0.0075)); } }; if (pora()) await oddechKroku(); matKosz.userData.uTkRuch = ruch; if (pora()) await oddechKroku(); if (matSpod) dodajFalowanie(matSpod, falowanie, true); if (pora()) await oddechKroku(); if (matSpod) matSpod.userData.uTkRuch = ruch; } if (pora()) await oddechKroku(); { if (pora()) await oddechKroku(); const ruchU = nowyRuchStroju(); if (pora()) await oddechKroku(); ruchStroju(matKosz, "koszulka", ruchU); if (pora()) await oddechKroku(); if (!c4k) ruchStroju(matSpod, "spodenki", ruchU); if (pora()) await oddechKroku(); for (const sm of lodScalone) { if (poraP(kL47_)) await oddechKroku(); if (sm.userData.czesc === "StrojLod") ruchStroju(sm.material as THREE.Material, c4k ? "koszulka" : "lod", ruchU); } if (pora()) await oddechKroku(); g.userData.ruchStroju = ruchU; } // fałdy stroju rosną z prędkością
  if (pora()) await oddechKroku(); if (lekka && matSpod && !o.cywil) spodenkiPodKoszulka(matSpod, (korzen.userData.pasPodKoszulka = { value: 1 }));
  if (pora()) await oddechKroku(); { if (pora()) await oddechKroku(); const uda = (sm: THREE.SkinnedMesh) => ["thigh_l", "thigh_r", "pelvis"].map((n) => sm.skeleton.bones.findIndex((b) => b.name === n)) as [number, number, number]; if (pora()) await oddechKroku(); korzen.traverse((x) => { const sm = x as THREE.SkinnedMesh; if (sm.isSkinnedMesh && (sm.material === matKosz || sm.userData.czesc === "StrojLod" || sm.userData.czesc === "Koszulka") && !Array.isArray(sm.material) && sm.geometry.getAttribute("aUdo")) koszulkaNaUdzie(sm.material as THREE.Material, uda(sm)); }); } // grafika 4K: dół koszulki kładzie się na podniesionym udzie
  // łatka 1.6.2 (bielizna3d): brzeg krótkiego rękawa i nogawki (lamówka, nitka, grubość, odstawanie), termo w dekolcie; skórę
  // (lajkry na udzie, termo/golf przy szyi) nakłada stworzPostac po twarzy — nalozBieliznePostaci(g.userData.bielizna)
  if (pora()) await oddechKroku(); if (c4k) { // G5.19: kołnierz 3D zapięty pod szyję także dla kurtki/bluzy osoby 4K (bez lamówek spodenek i bielizny zawodnika)
    if (pora()) await oddechKroku(); let ko: THREE.SkinnedMesh | undefined, sk: THREE.SkinnedMesh | undefined; if (pora()) await oddechKroku(); g.traverse((x) => { const sm = x as THREE.SkinnedMesh; if (!sm.isSkinnedMesh) return; if (sm.material === matKosz) ko ??= sm; else if (sm.userData.czesc === "Skora") sk ??= sm; });
    if (pora()) await oddechKroku(); if (!(globalThis as { __pieczeLekko?: boolean }).__pieczeLekko && ko && sk && !maKolnierz(odz) && (await dodajKolnierzSzyiKroki(g, ko, sk, (matKosz.userData as { uKolC?: { value: THREE.Color } }).uKolC ?? { value: new THREE.Color(dod) }, lekka)) && ko.geometry.userData.postac4k && matKosz.userData.uKol3d) (matKosz.userData.uKol3d as { value: number }).value = 1;
  }
  if (pora()) await oddechKroku(); if (!o.cywil) {
    if (pora()) await oddechKroku(); const termoTyp = o.termo ? (o.termoGolf ?? ((h0 >>> 7) % 100) < 22 ? 2 : 1) : 0;
    if (pora()) await oddechKroku(); let kosciRamion: [number, number, number, number] | undefined; // 2.1.18: lamówka rękawa tylko na rękawie (nie na tułowiu przy pasze)
    if (pora()) await oddechKroku(); g.traverse((x) => { const sm = x as THREE.SkinnedMesh; if (!kosciRamion && sm.isSkinnedMesh && sm.material === matKosz) { const ix = (re: RegExp) => sm.skeleton.bones.findIndex((b) => re.test(b.name)); kosciRamion = [ix(/upperarm.*_l$/i), ix(/upperarm.*_r$/i), ix(/lowerarm.*_l$/i), ix(/lowerarm.*_r$/i)]; if (kosciRamion[0] < 0) kosciRamion = undefined; } });
    if (pora()) await oddechKroku(); let ramie: RamieRekawa | null = null; // 2.1.18: brzeg rękawa i strefa opaski w osi ramienia ze szkieletu (nie stała oś dawnego modelu)
    if (pora()) await oddechKroku(); g.traverse((x) => { const sm = x as THREE.SkinnedMesh; if (!ramie && sm.isSkinnedMesh && sm.material === matKosz) ramie = ramieRekawa((sm.userData.geoBaza as THREE.BufferGeometry | undefined) ?? sm.geometry, sm.skeleton); });
    if (pora()) await oddechKroku(); hakKoszulki(matKosz, { krotki: !dlugi, lamowka: kolorLamowki(o.termo ?? o.koszulka, dod, o.koszulka), termo: o.termo, termoTyp, kosciRamion, ramie });
    // 2.1.18: kołnierz 3D zapięty pod szyję (każdy krój, każdy profil — zawodnicy, bramkarze, sędziowie)
    if (pora()) await oddechKroku(); { if (pora()) await oddechKroku(); let ko: THREE.SkinnedMesh | undefined, sk: THREE.SkinnedMesh | undefined; if (pora()) await oddechKroku(); g.traverse((x) => { const sm = x as THREE.SkinnedMesh; if (!sm.isSkinnedMesh) return; if (sm.material === matKosz) ko ??= sm; else if (sm.userData.czesc === "Skora") sk ??= sm; });
      if (pora()) await oddechKroku(); const kc = (matKosz.userData as { uKolC?: { value: THREE.Color } }).uKolC ?? { value: new THREE.Color(dod) };
      if (pora()) await oddechKroku(); if (!(globalThis as { __pieczeLekko?: boolean }).__pieczeLekko && ko && sk && ((await dodajKolnierzSzyiKroki(g, ko, sk, kc, lekka)) !== null || g.getObjectByName("kolnierzSzyi2118"))) { // 2.1.18: kołnierz już dodany wcześniej (postać 4K) — też bez malowanego kołnierza 2D (prostokątne łaty w kolorze ściągacza pod prążkiem)
        if (pora()) await oddechKroku(); const u3 = (ko.material as THREE.Material).userData.uKol3d as { value: number } | undefined; if (pora()) await oddechKroku(); if (u3) u3.value = 1; } }
    if (pora()) await oddechKroku(); if (matSpod) hakSpodenek(matSpod, kolorLamowki(o.spodenki, o.dodatek, o.koszulka), nogaDy);
    if (pora()) await oddechKroku(); g.userData.podOsoba = { dna: o.dna ?? o.seed, termo: o.termo, dlugi, koszulka: o.koszulka, kobieta: !!o.kobieta, wlosy: o.lysy ? undefined : o.wlosy }; /* 2.3.0 (G123): co było pod zdjętą koszulką — generatorUbioru/podKoszulka */ if (pora()) await oddechKroku(); g.userData.podMarka = o.termoMarka ?? o.lajkryMarka; // 2.3.0 (G123): warstwa pod zdjętą koszulką — termo, przy długim rękawie barwa koszulki (przedramię zostaje), inaczej czarna
    if (pora()) await oddechKroku(); g.userData.bielizna = { lajkry: o.lajkry, lajkryMarka: o.lajkry ? o.lajkryMarka : undefined, ciecie: ciecieLajkr("krotkie", h0) /* 2.1.18: lajkry (też sędziego) nigdy spod spodenek — WSPOLNE_ZASADY §2 */, nogawka: nogaDy + LAJKRY_NAD_BRZEGIEM /* nie wystają także w ujęciu z dołu */, termo: o.termo, termoTyp, rekawice: !!o.rekawiczki } satisfies BieliznaPostaci;
    // P6: akcesoria 3D — nacięte getry od razu (materiał getrów), opaska i taśma na skórze po twarzy (nalozAkcesoriaPostaci)
    if (pora()) await oddechKroku(); if (o.akcesoria) { if (pora()) await oddechKroku(); g.userData.akcesoria3d = o.akcesoria; if (pora()) await oddechKroku(); if (o.akcesoria.getryNaciete && matGetry && skarp.styl === "ciete") nacieciaGetrow(matGetry); }
  }
  if (pora()) await oddechKroku(); const rig: Rig = { but: o.boso ? null : { model: kolB.spod?.model ?? podeszwaDomyslna(rodzajS, h0) }, przodGlowy, bokGlowy, syl, gen, faza: ((h0 >>> 9) % 1000) / 1000, czesci, korzen, mixer, akcje, lustro: false, kosci, ost: 0, tempo: styl.tempo, postawa, przyCiele, wStaniu, g, styl, zapK, zapQ: zapK.map((k) => k.quaternion.clone()), bind, ...(dlonie ? { dlonie } : {}), stroj: { kosz: matKosz, spod: matSpod, getry: matGetry, nr: matNr, skarpety: matSkarpet, skarpetyWKolorGetra: !!matSkarpet && skarp.kolor.toLowerCase() === o.getry.toLowerCase() }, falowanie };
  // mikser z rysowania: haczyk na KAŻDEJ siatce ze szkieletem (raz na klatkę) — przy LOD 1/2 siatki LOD 0 są ukryte i sam
  // haczyk na pierwszej z nich nie odpalał miksera (dalecy zawodnicy w kamerze TV bez animacji; poprawka S4, G4.25)
  if (pora()) await oddechKroku(); { if (pora()) await oddechKroku(); let klatka = -1; if (pora()) await oddechKroku(); const hak = (rend: THREE.WebGLRenderer, _s: THREE.Scene, cam: THREE.Camera) => { const f = rend.info.render.frame; if (f === klatka) return; klatka = f; const n0 = statRigow.n; if (!(rig as Rig & { policzona?: () => boolean }).policzona?.()) klatkaRig(rig, cam);
      if (statRigow.n !== n0) { const sz = new Set<THREE.Skeleton>(); korzen.traverse((x) => { const q = x as THREE.SkinnedMesh; if (q.isSkinnedMesh && q.visible) sz.add(q.skeleton); }); sz.forEach((q) => q.update()); } }; // three liczy macierze szkieletu przed tym hakiem: skóra była o klatkę starsza niż to, co przypięte do kości (włosy, plaster i opaska rozjeżdżały się z twarzą)
    if (pora()) await oddechKroku(); korzen.traverse((x) => { if (!(x as THREE.SkinnedMesh).isSkinnedMesh) return; const kol = x.name === "kolnierzSzyi2118" ? x.onBeforeRender : null; /* kołnierz sam bierze kolor i budowę z koszulki */ x.onBeforeRender = (kol ? function (this: THREE.Object3D, ...a: unknown[]) { (kol as (...b: unknown[]) => void).apply(this, a); (hak as unknown as (...b: unknown[]) => void)(...a); } : hak) as unknown as THREE.Object3D["onBeforeRender"]; }); }
  if (pora()) await oddechKroku(); ustawLod(g, poziom);
  if (pora()) await oddechKroku(); return { g, rig };
}

const POZA_KLIP: Record<string, string> = { przyjecieKlatka: "przyjecieKlatka", przyjecieUdo: "przyjecieUdo", przyjeciePodeszwa: "przyjeciePodeszwa", zwod: "zwod", zwrot: "zwrot", wybicie: "wybicie", strzal: "strzal", podanie: "podanie", glowka: "glowka", wslizg: "wslizg", radosc: "radosc", rzut: "parada", lezy: "lezy", aut: "aut", siedzi: "siedzi", klaszcze: "klaszcze",
  // sceny (szatnia, rozmowa, konferencja, prezentacja): klipy z Blendera, zapętlone
  mowi: "mowi", sluchaSiedzi: "sluchaSiedzi", siedziSmutny: "siedziSmutny", siedziRadosc: "siedziRadosc", rekeSkrzyz: "rekeSkrzyz", przyStole: "przyStole", mowiPrzyStole: "mowiPrzyStole", podpis: "podpis", trzymaSzal: "trzymaSzal", siedziRekeSkrzyz: "siedziRekeSkrzyz",
  // generator ruchu (scripts/silnik): nowe akcje dostępne dla scen
  podanieGorne: "podanieGorne", przyspieszenie: "przyspieszenie", hamowanie: "hamowanie", bramkarzGotowy: "bramkarzGotowy", radoscSkok: "radoscSkok", radoscPiesc: "radoscPiesc", radoscKolana: "radoscKolana", radoscSamolot: "radoscSamolot" };
/** Cieszynka z DNA osoby (profilWygladu.zwyczaje.cieszynka → styl.cieszynka 0..5): różne klipy radości z generatora. */
const CIESZYNKI = ["radosc", "radoscSkok", "radoscPiesc", "radosc", "radoscSamolot", "radoscKolana"];
const _pl = new THREE.Vector3(), _pd = new THREE.Vector3();
const rampa = (x: number, a: number, b: number) => Math.min(1, Math.max(0, (x - a) / (b - a)));

/** Trwa przenikanie wagi (fadeIn/fadeOut) — wtedy waga należy do miksera. Uwaga: `isScheduled()` w three ≥ r1xx znaczy „akcja aktywna
 *  w mikserze” (prawda dla każdego grającego klipu), więc blokowało to KAŻDĄ zmianę wag lokomocji (postać biegła w pozie „stoi”). */
const trwaFade = (a: THREE.AnimationAction) => (a as unknown as { _weightInterpolant: unknown })._weightInterpolant != null;

/** Chwila kontaktu z piłką [s] w klipach generatora (te same wartości co zamach w Mecz3D) — start akcji przesunięty dopasowaniem
 *  ruchu jest zwalniany tak, żeby kontakt wypadł w tej samej chwili co dotąd (piłka rusza zgodnie z nogą). */
const KONTAKT_GEN: Record<string, number> = { strzal: 0.43, podanie: 0.4, glowka: 0.33, aut: 0.5, wybicie: 0.42, podanieGorne: 0.42, przyjecieKlatka: 0.3, przyjecieUdo: 0.3, przyjeciePodeszwa: 0.25 };
/** Dopasowanie ruchu przy wejściu w akcję z biegu: start klipu z chwili o ułożeniu nóg najbliższym obecnemu (do 0,15 s). */
function wejscieWAkcje(r: Rig, a: THREE.AnimationAction, klip: string) {
  const baza = klip.replace(/@lustro$/, ""), kc = KONTAKT_GEN[baza] ?? kontaktKlipu(baza); if (!kc) return;
  const f = cechyRigu(r.korzen); if (!f) return;
  const w = najlepszaChwila(a.getClip(), f, 0, Math.min(0.15, kc * 0.35), 0.6); if (!w || w[0] < 0.02) return;
  a.time = w[0]; a.timeScale = (kc - w[0]) / kc;
}
/** Dopasowanie ruchu przy powrocie z akcji do lokomocji: faza kroku zgodna z ostatnią pozą akcji (bez „nożyc”). */
function powrotDoBiegu(r: Rig, n: string) {
  const a = r.akcje[n]; if (!a || !V_PROJ[n]) return;
  const f = cechyRigu(r.korzen); if (!f) return;
  const w = najlepszaChwila(a.getClip(), f); if (w) r.faza = w[0] / a.getClip().duration;
}

/** Akcja z lustrzanym klipem (nazwa + "@lustro"), dokładana do rigu przy pierwszym użyciu; undefined — brak szkieletu wzorcowego. */
function akcjaLustrzana(r: Rig, klip: string): string | undefined {
  const n = klip + "@lustro"; if (r.akcje[n]) return n;
  const zr = r.akcje[klip], lc = lustrzanyKlip(zr.getClip()); if (!lc) return undefined;
  const a = r.mixer.clipAction(lc); a.setLoop(zr.loop, zr.repetitions); a.clampWhenFinished = zr.clampWhenFinished; r.akcje[n] = a;
  return n;
}

/** Steruje animacją: poza jednorazowa (strzał, parada…) albo mieszanie stoi/trucht/sprint wg prędkości (m/s). */
export function animujModel(r: Rig, poza: string, v: number, dt: number, lustro = false) {
  // przyjęcie piłki klatką w biegu: tylko górna połowa ciała (warstwa), nogi biegną dalej — bez zatrzymania „w klipie”
  if (poza === "przyjecieKlatka" && (v > 2.5 || (r.gornaCel === "przyjecieKlatka" && (r.wGora ?? 0) > 0.5)) && r.gen && !r.jednorazowa) { r.gornaPoza = "przyjecieKlatka"; poza = "bieg"; }
  let klip = POZA_KLIP[poza];
  if (klip === "parada" && r.akcje.paradaL) klip = lustro ? "paradaP" : "paradaL"; // parada z upadkiem w obie strony (osobne klipy zamiast lustra)
  if (klip === "paradaL" || klip === "paradaP") { // parada niska / wysoka (wysokość strzału ustawia scena: g.userData.paradaWysoka)
    const k2 = (r.g?.userData.paradaWysoka ? "paradaWysoka" : "paradaNiska") + (klip === "paradaP" ? "P" : "L"); if (r.akcje[k2]) klip = k2;
  }
  if (klip === "radosc" && r.styl && r.jednorazowa !== klip) { const k2 = CIESZYNKI[r.styl.cieszynka % CIESZYNKI.length]; if (r.akcje[k2]) klip = k2; }
  klip = klipStudia(r, poza, klip, lustro, v) ?? klip; // wariant ze studia ruchu (DNA osoby), gdy paczka już wczytana
  // lewonożni — lustrzany strzał/podanie; parada bez osobnych klipów stron — lustro wg strony. Łatka 1.7: lustrzany KLIP
  // (ruch kości lewej strony na prawej, ruch3d/lustroKlipow) zamiast odbicia całej postaci — numer na plecach się nie odwraca
  // krótkie podanie po ziemi w biegu (scena: g.userData.obieNogi): noga wg dopasowania ruchu — ta, która jest wolna w tej fazie kroku
  if (klip && r.jednorazowa && r.jednorazowa !== klip && r.jednorazowa.replace(/@lustro$/, "") === klip) klip = r.jednorazowa; // trwająca akcja zostaje w wybranym wariancie (klip / lustro)
  else if (klip && r.akcje[klip] && /^podanie/.test(klip) && r.g?.userData.obieNogi && v > 1) {
    const m = akcjaLustrzana(r, klip), f = m ? cechyRigu(r.korzen) : null;
    const w = m && f ? wybierzWariant([r.akcje[klip].getClip(), r.akcje[m].getClip()], f, r.styl?.lewonozny ? 1 : 0, 0.15, 0.6) : null;
    if (w) klip = w.i ? m! : klip;
  } else if (klip && r.akcje[klip] && ((lustro && klip === "parada" && !r.akcje.paradaL) || (r.styl?.lewonozny && /^(strzal|podanie)/.test(klip)))) klip = akcjaLustrzana(r, klip) ?? klip;
  if (klip && r.akcje[klip]) {
    if (r.jednorazowa !== klip) {
      // płynne przejście: pozy sceniczne (rozmowa, szatnia) przenikają się dłużej niż akcje meczowe
      const fade = KLIPY_SCEN.includes(klip) || klip === "siedzi" || klip === "klaszcze" ? 0.45 : klip === "radosc" || klip === "lezy" ? 0.25 : 0.14;
      const a = r.akcje[klip]; a.reset(); a.timeScale = 1; a.setEffectiveWeight(1); a.fadeIn(fade); a.play();
      if (!r.jednorazowa && v > 1 && a.loop === THREE.LoopOnce) wejscieWAkcje(r, a, klip);
      if (r.jednorazowa && r.akcje[r.jednorazowa]) r.akcje[r.jednorazowa].fadeOut(fade);
      for (const n of LOKO) r.akcje[n]?.fadeOut(fade);
      for (const n of ["przyspieszenie", "hamowanie"]) if (r.auto?.n === n) { r.akcje[n]?.fadeOut(fade); r.auto = undefined; }
      r.jednorazowa = klip;
    }
  } else {
    if (r.jednorazowa) {
      r.akcje[r.jednorazowa]?.fadeOut(0.2); r.jednorazowa = undefined;
      // wraca tylko klip dominujący wg prędkości (reszta z wagą 0) — bez mieszanki trzech klipów po każdym podaniu
      const dom = v < 1.25 ? "stoi" : v < 5.25 ? "trucht" : "sprint";
      if (r.gen && v > 0.5) powrotDoBiegu(r, v < 2.3 ? "chod" : dom);
      for (const n of r.gen ? LOKO : ["stoi", "trucht", "sprint", "biegTylem"]) { const a = r.akcje[n]; if (!a) continue; a.enabled = true; a.play(); a.stopFading(); if (n === dom) { a.setEffectiveWeight(1); a.fadeIn(0.2); } else a.setEffectiveWeight(0); }
    }
    if (r.gen) { lokomocjaGen(r, v, dt); warstwaGorna(r, dt); return; }
    // wagi biegu: 0–2,5 m/s stoi→trucht, 3,5–7 m/s trucht→sprint; tempo kroku rośnie z prędkością
    const wT = Math.min(1, Math.max(0, v / 2.5)), wS = Math.min(1, Math.max(0, (v - 3.5) / 3.5));
    // bieg tyłem: własny klip (krótkie kroki, ugięte kolana) zamiast truchtu
    const tyl = !!r.wstecz && !!r.akcje.biegTylem;
    const ws: Record<string, number> = { stoi: 1 - wT, trucht: tyl ? 0 : wT * (1 - wS), sprint: tyl ? 0 : wT * wS, biegTylem: tyl ? wT : 0 };
    for (const [n, w] of Object.entries(ws)) { const a = r.akcje[n]; if (!a) continue; if (a.getEffectiveWeight() !== w && !trwaFade(a)) a.setEffectiveWeight(w); }
    // tempo klipu dopasowane do prędkości (mniej ślizgania stóp): trucht ~3,2 m/s, sprint ~6,5 m/s przy tempie 1
    if (r.akcje.trucht) r.akcje.trucht.timeScale = Math.max(0.35, Math.min(1.8, v / 3.2)) * r.tempo * (r.wstecz && !r.akcje.biegTylem ? -1 : 1);
    if (r.akcje.biegTylem) r.akcje.biegTylem.timeScale = Math.max(0.5, Math.min(1.6, v / 2.6)) * r.tempo;
    if (r.akcje.sprint) r.akcje.sprint.timeScale = Math.max(0.6, Math.min(1.6, v / 6.5)) * r.tempo;
    if (r.akcje.stoi) r.akcje.stoi.timeScale = r.tempo;
  }
  warstwaGorna(r, dt);
}

/** Warstwa górnej połowy ciała (łatka 1.7): klip akcji ograniczony do tułowia, rąk i głowy, nakładany na lokomocję — nogi dalej
 *  biegną swoim cyklem (np. cieszynka w biegu: pięść, ręce w górę). Mikser uśrednia wagi, więc waga warstwy ×4 daje ~80% górnego
 *  klipu na górze ciała i 0% na nogach (nogi nie mają ścieżek w klipie warstwy). Scena ustawia r.gornaPoza co klatkę. */
const KOSCI_GORY = /^(spine_02|spine_03|clavicle_|upperarm_|lowerarm_|hand_|neck_01|head)/;
const pamiecGory = new WeakMap<THREE.AnimationClip, THREE.AnimationClip>();
const GORA_CIESZYNKI: Record<string, string> = { radosc: "radosc", radoscPiesc: "radoscPiesc", radoscSamolot: "radoscSamolot", radoscSkok: "radoscPiesc", radoscKolana: "radosc" };
function warstwaGorna(r: Rig, dt: number) {
  const chce = !r.jednorazowa && r.gornaPoza ? r.gornaPoza : undefined; r.gornaPoza = undefined;
  if (chce && chce !== r.gornaCel) {
    let baza = chce === "radosc" && r.styl ? CIESZYNKI[r.styl.cieszynka % CIESZYNKI.length] : chce; baza = GORA_CIESZYNKI[baza] ?? baza;
    const zr = r.akcje[baza]?.getClip() ?? r.akcje.radosc?.getClip();
    if (zr) {
      const n = zr.name + "@gora";
      if (!r.akcje[n]) { let c = pamiecGory.get(zr); if (!c) { c = new THREE.AnimationClip(n, zr.duration, zr.tracks.filter((t) => KOSCI_GORY.test(t.name))); pamiecGory.set(zr, c); } r.akcje[n] = r.mixer.clipAction(c); if (!/^radosc/.test(baza)) { r.akcje[n].setLoop(THREE.LoopOnce, 1); r.akcje[n].clampWhenFinished = true; } }
      if (r.gornaKlip && r.gornaKlip !== n) r.akcje[r.gornaKlip]?.stop();
      const a = r.akcje[n]; if (r.gornaKlip !== n || a.loop === THREE.LoopOnce || !a.isRunning()) { const w0 = r.gornaKlip === n ? a.getEffectiveWeight() : 0; a.reset(); a.setEffectiveWeight(w0); a.play(); }
      r.gornaKlip = n; r.gornaCel = chce;
    }
  }
  if (!chce) r.gornaCel = undefined;
  if (!r.gornaKlip) return;
  const cel = chce ? 1 : 0; r.wGora = (r.wGora ?? 0) + (cel - (r.wGora ?? 0)) * (dt > 0 ? 1 - Math.exp(-dt / 0.15) : 0);
  const a = r.akcje[r.gornaKlip];
  if (r.wGora < 0.01 && !chce) { a?.stop(); r.gornaKlip = r.gornaCel = undefined; r.wGora = 0; return; }
  a?.setEffectiveWeight(/^lawkaZaGlowe/.test(r.gornaKlip) ? r.wGora / (1.02 - r.wGora) : 4 * r.wGora);
}

/** Lokomocja z klipów generatora: stoi → chód → trucht → sprint (wagi z prędkości), bieg tyłem, krok dostawny (ruch w bok
 *  względem kierunku twarzy), sprint łukiem (pochylenie w zakręcie z prędkości kątowej), zmęczenie (klipy @zmeczony),
 *  postawa bramkarza, automatyczny start z miejsca i ostre hamowanie. Faza kroku — fazaKroku() (z przebytej drogi). */
function lokomocjaGen(r: Rig, v: number, dt: number) {
  const A = r.akcje, g = r.g;
  r.vAkt = v;
  // kierunek ruchu względem twarzy i prędkość kątowa (z pozycji/obrotu postaci między wywołaniami)
  let bok = 0, prz = 1, om = 0, dObr = 0;
  if (g && dt > 0) {
    g.getWorldPosition(_pl);
    if (r.pozPop) {
      _pd.subVectors(_pl, r.pozPop); _pd.y = 0; const d = _pd.length();
      if (d > 1e-4) { const ry = g.rotation.y; bok = (_pd.x * Math.cos(ry) - _pd.z * Math.sin(ry)) / d; prz = (_pd.x * Math.sin(ry) + _pd.z * Math.cos(ry)) / d; } // bok +1: w lewo postaci (+X modelu); prz +1: do przodu
      let dr = g.rotation.y - (r.rotPop ?? g.rotation.y); dr = Math.atan2(Math.sin(dr), Math.cos(dr)); om = dr / dt;
      // obrót w miejscu (łatka 1.7): stopy drobią w rytmie obrotu (łuk stopy ~0,3 m na radian) zamiast obrotu „kartonu” na sztywnych nogach
      dObr = (1 - rampa(v, 0.5, 1.3)) * Math.min(Math.abs(dr), 0.3) * 0.3;
      // faza kroku z przebytej drogi (długość cyklu klipu × skala postaci): stopa w podporze stoi na murawie przy każdym FPS i tempie meczu
      if (d < 1.5 && !r.jednorazowa) r.faza = ((r.faza ?? 0) + (d + dObr) / Math.max(0.4, (r.Lkroku ?? 2.2) * (g.scale.y || 1))) % 1;
    }
    (r.pozPop ??= new THREE.Vector3()).copy(_pl); r.rotPop = g.rotation.y;
  }
  const k = dt > 0 ? 1 - Math.exp(-dt / 0.18) : 0; // wygładzenie wag pomocniczych (bez przeskoków)
  // kierunek ruchu względem ciała — ciągłe mieszanie (łatka 1.7): przód / bok / tył z wygładzonymi wagami zamiast przełącznika
  const celTyl = A.biegTylem && v > 0.45 && v < 5.2 ? Math.max(r.wstecz ? 1 : 0, rampa(-prz, 0.3, 0.75)) : 0;
  r.wTyl = (r.wTyl ?? 0) + (celTyl - (r.wTyl ?? 0)) * k;
  const wTyl = r.wTyl, tyl = wTyl > 0.5;
  const celObr = A.krokBocznyL ? (1 - rampa(v, 0.6, 1.4)) * rampa(Math.abs(om), 0.7, 2.2) * Math.sign(om || 1) : 0;
  r.wObr = (r.wObr ?? 0) + (celObr - (r.wObr ?? 0)) * (dt > 0 ? 1 - Math.exp(-dt / 0.12) : 0);
  const celBok = v > 0.35 && v < 3.8 && A.krokBocznyL ? rampa(Math.abs(bok), 0.55, 0.86) * (1 - rampa(v, 3.2, 3.8)) * (1 - wTyl) : 0;
  r.wBok = (r.wBok ?? 0) + (celBok * Math.sign(bok || 1) - (r.wBok ?? 0)) * k;
  const celLuk = !tyl && v > 4.5 && A.sprintLukL ? rampa(Math.abs(om) * v, 2.5, 5.5) * Math.sign(om || 1) : 0;
  r.wLuk = (r.wLuk ?? 0) + (celLuk - (r.wLuk ?? 0)) * k;
  const celGk = g?.userData.bramkarzCzujny && v < 1.4 && A.bramkarzGotowy ? 1 : 0;
  r.wGk = (r.wGk ?? 0) + (celGk - (r.wGk ?? 0)) * k;
  // start z miejsca / ostre hamowanie: krótki klip nakładany na lokomocję (sam się wygasza)
  const vp = r.vPop ?? v; r.vPop = vp + (v - vp) * (dt > 0 ? 1 - Math.exp(-dt / 0.25) : 0);
  if (!r.auto && !tyl) {
    const n = vp < 0.6 && v > 2.2 && A.przyspieszenie ? "przyspieszenie" : vp > 5 && v < 1.6 && A.hamowanie ? "hamowanie" : "";
    if (n) { const bz = r.syl?.bezwl ?? 1, a = A[n]; a.reset(); a.setEffectiveWeight(0); a.timeScale = 1 / bz; a.play(); r.auto = { n, t: 0, dl: (n === "przyspieszenie" ? 0.8 : 0.9) * bz }; } // ciężsi dłużej się rozpędzają i hamują (bezwładność z masy)
  }
  let wAuto = 0;
  if (r.auto) { r.auto.t += dt; const t = r.auto.t; wAuto = Math.min(1, t / 0.1) * (1 - rampa(t, r.auto.dl - 0.25, r.auto.dl)); A[r.auto.n]?.setEffectiveWeight(wAuto); if (t >= r.auto.dl) { A[r.auto.n]?.stop(); r.auto = undefined; } }
  // wagi bazowe: 0,15–0,8 m/s stoi→chód, 1,9–2,7 chód→trucht, 4,2–6 trucht→sprint
  const wSt = 1 - rampa(v, 0.15, 0.8), wCh = rampa(v, 0.15, 0.8) * (1 - rampa(v, 1.9, 2.7)), wTr = rampa(v, 1.9, 2.7) * (1 - rampa(v, 4.2, 6)), wSp = rampa(v, 4.2, 6);
  const z = Math.min(1, Math.max(0, r.zmeczenie ?? 0, r.styl?.ciezkosc ?? 0)), bk = Math.abs(r.wBok ?? 0), lk = Math.abs(r.wLuk ?? 0), gk = r.wGk ?? 0;
  const ruch = 1 - wSt, reszta = (1 - bk) * (1 - wAuto), przod = 1 - wTyl;
  // kroki w miejscu przy obrocie: część wagi stania przechodzi na krok dostawny w stronę obrotu (faza z łuku stóp, dObr)
  const wo = Math.abs(r.wObr ?? 0) * wSt * (1 - wAuto), stWaga = wSt * (1 - wAuto) - wo;
  const ws: Record<string, number> = {
    stoi: stWaga * (1 - gk), bramkarzGotowy: stWaga * gk,
    chod: przod * wCh * reszta * (A["chod@zmeczony"] ? 1 - z : 1), "chod@zmeczony": przod * wCh * reszta * z,
    trucht: przod * wTr * reszta * (A["trucht@zmeczony"] ? 1 - z : 1), "trucht@zmeczony": przod * wTr * reszta * z,
    sprint: przod * wSp * reszta * (1 - lk) * (A["sprint@zmeczony"] ? 1 - z : 1), "sprint@zmeczony": przod * wSp * reszta * (1 - lk) * z,
    sprintLukL: przod * wSp * reszta * Math.max(0, r.wLuk ?? 0), sprintLukP: przod * wSp * reszta * Math.max(0, -(r.wLuk ?? 0)),
    krokBocznyL: ruch * Math.max(0, r.wBok ?? 0) * (1 - wAuto) + wo * ((r.wObr ?? 0) > 0 ? 1 : 0), krokBocznyP: ruch * Math.max(0, -(r.wBok ?? 0)) * (1 - wAuto) + wo * ((r.wObr ?? 0) < 0 ? 1 : 0),
    biegTylem: ruch * wTyl * (1 - wAuto),
  };
  if (g?.userData.sedziaMeczu) for (const n of ["krokBocznyL", "krokBocznyP"]) { const w = ws[n] * 0.6; ws[n] -= w; ws.stoi += w; } // 2.2.0: krok boczny to klip obrońcy (biodra 14 cm niżej) — sędzia idzie bokiem prawie wyprostowany (MODEL)
  for (const [n, w] of Object.entries(ws)) { const a = A[n]; if (!a) continue; if (a.getEffectiveWeight() !== w && !trwaFade(a)) a.setEffectiveWeight(w); }
  if (A.stoi) A.stoi.timeScale = r.tempo; if (A.bramkarzGotowy) A.bramkarzGotowy.timeScale = r.tempo;
}

/** Zmiana stroju postaci w locie (kolory, dodatek, wzór) — bez nowych materiałów i bez przebudowy sceny. */
/** 2.1.24 (sesja 5): albedo tkaniny stroju jak w realu — biała dzianina poliestrowa odbija ok. 80% światła (liniowo), nie 100%.
 * Kolor = 1,0 w ACES z ekspozycją sceny dawał biel ponad progiem bloomu (poświata spodenek w zbliżeniach). Odcień zostaje, skaluje
 * się tylko jasność koloru powyżej progu (kolor podstawowy i kolor dodatku wzoru). Koszt: zero (raz przy budowie / zmianie kompletu). */
const MAKS_ALBEDO_TKANINY = 0.8; const BIEL_LOD = 0.76;
function albedoTkanin(...mm: (THREE.Material | null | undefined)[]) {
  for (const m of mm) {
    const s = m as THREE.MeshStandardMaterial | undefined; if (!s?.color) continue;
    for (const c of [s.color, s.userData?.uDod as THREE.Color | undefined]) { if (!c || !(c as THREE.Color).isColor) continue; const mx = Math.max(c.r, c.g, c.b); if (mx > MAKS_ALBEDO_TKANINY) c.multiplyScalar(MAKS_ALBEDO_TKANINY / mx); }
  }
}
export function zmienStroj(r: Rig | undefined, k: { koszulka: string; dodatek: string; wzor?: "pasy" | "rekaw" | "jednolity"; spodenki: string; getry: string }) {
  if (!r?.stroj) return;
  const kz = r.stroj.kosz as THREE.MeshStandardMaterial; kz.color.set(k.koszulka); (kz.userData.uDod as THREE.Color | undefined)?.set(k.dodatek);
  const uw = kz.userData.uWzor as { value: number } | undefined; if (uw) uw.value = kodWzoru(k.wzor);
  const up = kz.userData.uProj as { value: number } | undefined; if (up) up.value = 0; // zmiana kompletu: wzór z kolorów (projekt dotyczył poprzedniego)
  (r.stroj.spod as THREE.MeshStandardMaterial | undefined)?.color.set(k.spodenki); (r.stroj.getry as THREE.MeshStandardMaterial | undefined)?.color.set(k.getry);
  albedoTkanin(r.stroj.kosz, r.stroj.spod, r.stroj.getry);
  if (r.stroj.skarpetyWKolorGetra) kolorSkarpety3d(r.stroj.skarpety, k.getry); // skarpeta antypoślizgowa w kolorze getra — razem z kompletem
  // numer i nazwisko na plecach: kolor kontrastowy do nowej koszulki (nowa maska tylko przy zmianie koloru), na wzorach jednolite pole
  const n = r.stroj.nr; if (n) { const kol = kontrast(k.koszulka); const pole = wzorZPolem(k.wzor) ? k.koszulka : null; if (kol !== n.kolor || n.obwodka || pole !== (n.pole ?? null)) { n.pole = pole; n.kolor = kol; n.obwodka = k.wzor === "pasy" ? (kol === "#ffffff" ? "#151515" : "#ffffff") : null; n.nadruk.maluj(n); } }
}
