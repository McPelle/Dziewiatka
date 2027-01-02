// Twarz modeli postaci w scenach 3D (PILKARZ_GLB / CYWIL_GLB): te same parametry co portret 3D (twarzParametry.ts, z DNA osoby)
// → morfy głowy (kształt twarzy, wiek, pochodzenie, mimika), karnacja, kolor i siwienie włosów, brwi i zarost malowane w shaderze.
// Mimika w czasie: ustawEmocje (radość po golu, złość przy kartce, zmęczenie…), samoczynne mruganie z tempem osoby.
//
// Użycie (po stworzModel):
//   const t = ustawTwarz(model.g, { dna: z.dna, seed: z.imie + z.nazwisko, wiek: z.wiek, kraj: z.kraj, rola: "zawodnik" });
//   t?.ustawEmocje({ radosc: 1 }, 0.25);   // np. po golu; t?.ustawEmocje({}) — powrót do neutralnej miny osoby
// Aktualizacja (mruganie, płynne przejścia) dzieje się sama w onBeforeRender głowy — nie trzeba nic wołać co klatkę.
import { pora, oddechKroku, poraP, miejsce, zKrokami } from "../mecz2/silnik/obraz/szybkieWczytanie";
const kL0_ = miejsce(), kL1_ = miejsce(), kL2_ = miejsce(), kL3_ = miejsce(), kL4_ = miejsce(), kL5_ = miejsce(), kL6_ = miejsce(), kL7_ = miejsce(), kL8_ = miejsce(), kL9_ = miejsce(), kL10_ = miejsce(), kL11_ = miejsce(), kL12_ = miejsce();
import * as THREE from "three";
import { GLSL_NORMALNE, GLSL_NORMALNE_DEKL, KOREKTA, OKO, POWIEKI, RZESY_KR, zapasOka, NORMALNE_MATERIALU, uniformyNormalnych, wpiszNormalne } from "./twarzMeczu/ksztaltTwarzy4k";
import { mapaTwarzyOsoby, type MapaTwarzyLod } from "./twarzMeczu/wypiekTwarzy";
import { pikseleGlowy } from "./twarzMeczu/emocjeMeczu";
import { profilAktywny, type ProfilGrafiki } from "../jakosc4k/profil";
import { klonMaterialu } from "./klonMaterialu"; // 2.2.0 WY2: bez zamiany tekstur na tekst
import { maskaBrody, zbudujOkulary } from "./twarz3d";
import { oznaczTSL } from "./renderer/zgodnosc"; // P16
import { maskaLiniiWlosow } from "./postac4k/liniaWlosow4k"; // sesja 5: linia włosów wypalona w Blenderze
import { dopasujGlowe } from "./sylwetka3d";
import { jestKrotka, zMaszynka } from "./wlosy/fryzKrotka";
import { GLSL_MIMIKA, GLSL_MIMIKA_DEKL } from "./twarzMeczu/mimikaGlowy";
import { wspolneKsztalty } from "../jakosc4k/morfyBezBuforow";
import { poKolei } from "../mecz2/silnik/obraz/szybkieWczytanie";
import { wTleMeczu } from "../mecz2/silnik/obraz/dobudowa";
import { lzejszaGeometria } from "../mecz2/silnik/obraz/atrybuty";
import { odlozGeste, wezGeste } from "../mecz2/silnik/obraz/naKarcie";
import { DOPAS_S, DOPAS_T, geometriaGotowa, geometriaWlosow, geometriaWlosowKroki, glowaKart4k, glowaKart4kKroki, wagiTozsamosci, LOD_SCENY, przyczepDoGlowy, siatkaWlosowModelu, siatkaWlosowModeluKroki, maKartyWScenie, ruchWlosow } from "./wlosy/wlosyModelu"; // karty włosów jak na portrecie
import { nalozWizerunekNaModel } from "../wizerunek/wizerunek3d"; // generator wizerunku: zdjęcie gracza na głowie modelu (trener gracza, własni zawodnicy)
import { cechyWygladu } from "../../engine/wygladDodatki"; // 2.1.10: motyw i wielkość tatuażu z kreatora
import { materialZTatuazami } from "./tatuaze3d"; // tatuaże na przedramionach (generowane wzory)
import { swiatloKarnacji, GLSL_SKORA_JEDNOLITA, jasnoscKarnacji, PAS_NOGI, skoraJednolitaCPU, sredniaTekstury, stanSkory, ujednolicSkore, WILGOC_SKORY } from "./skoraJednolita"; // łatka 1.6: jedna skóra na całym ciele
import { GLSL_SKORA_4K, GLSL_SWIATLO_SKORY, klatkaSkory4k, maSkore4k, ODNIESIENIE_SKORY, uniformySkory4k } from "./twarzSkora4k"; // grafika 4K: skóra twarzy z map barwników, por i zmarszczek
import { barwaWlosow3D, dnaTwarzy, morfyMimiki, parametryTwarzy, silaDziecka, twarzZmierzona, uzupelnijOsobe, wyrazistaTwarz, type EmocjaTwarzy, type OsobaTwarzy, type ParametryTwarzy } from "./twarzParametry";
import { doklejPolysk, EMOCJE_MECZU, GLSL_ZYWA, twarzZywa, uniformyZywe, type TwarzZywa, type UniformyZywe } from "./twarzMeczu/twarzZywa";
import { doklejGalki, podlaczGalki } from "./twarzMeczu/galkiOczne"; // G50: gałki 4K obracają się za wzrokiem (sakkady, śledzenie piłki) // twarz żywa: LOD, oczy, emocje meczowe, skóra w zbliżeniu
import { doklejOsloneOka } from "./twarzMeczu/oslonaOka";
import { doklejJezyk, doklejZeby, GLSL_JAMA, GLSL_JAMA_KOLOR } from "./twarzMeczu/usta4k";

export type { EmocjaTwarzy, OsobaTwarzy } from "./twarzParametry";

/** Morfy obecne w glb modeli (dodaj_morfy.py). Pozostałe z portretu są pomijane. */
const MORFY_MODELU = ["nos_dl", "nos_szer", "nos_garb", "szczeka", "broda_wysun", "broda_dl", "broda_szer", "kosci_pol", "policzki", "brwi_luk", "czolo_poch", "uszy_odst",
  "usta_szer", "glowa_szer", "glowa_dl", "tusza", "afryka", "azja", "stary", "kobieta"];
const MIMIKA_MODELU = ["e_usmL", "e_usmP", "e_szczeka", "e_brwiDL", "e_brwiDP", "e_brwiWew", "e_smutek", "e_mrugL", "e_mrugP", "e_szerOczy", "e_rozciag", "e_zacisk"];
/** + składowe portretu, których model nie ma w morfach — rzutowane przez twarzZywa (mrużenie, nos, policzki, wargi, brwi zewn.). */
const MIMIKA_PELNA = [...MIMIKA_MODELU, "e_mruzL", "e_mruzP", "e_nosZmarszcz", "e_policzkiUn", "e_wargaGora", "e_brodaUn", "e_warDolDol", "e_brwiZewL", "e_brwiZewP"];
/** Dopasowanie głowy modelu do układu głowy portretowej: x_portret = (x_model − T) · S (z dodaj_morfy.py). */

export interface TwarzModelu {
  parametry: ParametryTwarzy;
  /** Płynne przejście do emocji (0..1 każda składowa); czas w sekundach. Pusty obiekt = neutralna mina osoby. */
  ustawEmocje(e: EmocjaTwarzy, czas?: number): void;
  /** Jednorazowe mrugnięcie. */
  mrugnij(): void;
  /** Usta w mowie (zywePostacie/mowa3d: e_szczeka, e_rozciag, e_zacisk) nakładane na emocję; null — koniec mowy. */
  ustawMowe?(w: Record<string, number> | null): void;
  /** Twarz żywa (twarzMeczu/twarzZywa): LOD, wzrok za piłką, mruganie, skóra w zbliżeniu; rig — wysiłek i oddech (zawodnik3d). */
  zywa?: TwarzZywa;
  /** Zwolnienie materiałów utworzonych dla twarzy (geometrie są współdzielone — nie są zwalniane). */
  zwolnij(): void;
}

/** Gotowe emocje dla zdarzeń meczowych. */
export const EMOCJE: Record<string, EmocjaTwarzy> = {
  neutralna: {}, gol: { radosc: 1, krzyk: 0.6 }, radosc: { radosc: 0.85 }, kartka: { zlosc: 0.9 }, krzyk: { zlosc: 0.6, krzyk: 1 },
  porazka: { smutek: 0.9, zmeczenie: 0.3 }, zmeczenie: { zmeczenie: 1 }, zdziwienie: { zdziwienie: 1 }, skupienie: { skupienie: 1 }, bol: { zlosc: 0.4, smutek: 0.5, krzyk: 0.4 },
  ...EMOCJE_MECZU, // emocje meczowe (frustracja, rozpacz, ból z zaciśniętymi oczami, rumieniec…) — twarzMeczu/emocjeMeczu.ts
};

const oczyszczone = new WeakSet<THREE.BufferGeometry>();

/** Zdecymowany model ma dziury w powierzchni twarzy wokół oczu, przez które widać wnętrze oczodołu (powierzchnie powiek
 *  i gałki 1–3 cm za twarzą, z normalnymi w dół/do tyłu) — poszarpane ciemne plamy pod okiem, oczy „wybałuszone” w ciemnej obwódce.
 *  Wierzchołki wnętrza oczodołu przesuwamy tuż za powierzchnię twarzy z normalną do przodu: dziury zalepia równo oświetlona skóra
 *  (oko malowane w shaderze). Raz na geometrię (wspólna dla klonów). */
const zalepione = new WeakSet<THREE.BufferGeometry>();
function zalepOczodoly(geo: THREE.BufferGeometry) {
  if (zalepione.has(geo)) return; zalepione.add(geo);
  if (geo.userData.postac4k) return; // 2.1.20: postać 4K ma prawdziwe oczy i powieki — oczodoły zostają otwarte
  const pos = geo.getAttribute("position") as THREE.BufferAttribute | undefined, nor = geo.getAttribute("normal") as THREE.BufferAttribute | undefined;
  if (!pos || !nor) return;
  const n = new THREE.Vector3();
  const tw = (i: number) => [(pos.getX(i) - DOPAS_T.x) * DOPAS_S, (pos.getY(i) - DOPAS_T.y) * DOPAS_S, (pos.getZ(i) - DOPAS_T.z) * DOPAS_S];
  const wOku = (x: number, y: number) => Math.abs(x) < 0.042 && y > -0.02 && y < 0.008; // z nasadą nosa (pas cienia między oczami)
  // powierzchnia twarzy przy oku (z ≥ 1,1 cm przed środkiem dopasowania) i wnętrze oczodołu (głębiej)
  const twarz: number[][] = [], wnetrze: number[] = [];
  for (let i = 0; i < pos.count; i++) { const [x, y, z] = tw(i); if (!wOku(x, y) || z < -0.02) continue; if (z >= 0.011) twarz.push([x, y, z, i]); else wnetrze.push(i); }
  // wnętrze: 2 mm za najbliższą powierzchnią twarzy (zalepia dziury, nie wystaje przed policzek), normalna do przodu
  for (const i of wnetrze) {
    const [x, y] = tw(i); let zMin = 1, d2 = 1;
    for (const [fx, fy, fz] of twarz) { if (Math.abs(x) > 0.004 && Math.sign(fx) !== Math.sign(x)) continue; const d = (fx - x) ** 2 + (fy - y) ** 2; if (d < 0.007 ** 2) zMin = Math.min(zMin, fz); else if (zMin > 0.5 && d < d2) { d2 = d; zMin = Math.min(zMin, fz) ; } }
    if (zMin > 0.5) continue;
    pos.setZ(i, (zMin - 0.002) / DOPAS_S + DOPAS_T.z);
    n.set(Math.sign(x) * Math.max(0, Math.abs(x) - 0.025) * 18, 0.05, 1).normalize(); nor.setXYZ(i, n.x, n.y, n.z);
  }
  // dolna powieka: normalne skierowane w dół (pas cienia pod okiem) — ku przodowi
  for (const [x, y, , i] of twarz) {
    if (y > 0.002 || y < -0.017) continue;
    n.fromBufferAttribute(nor, i); if (n.y > -0.4 && n.z > 0.3) continue;
    const c = new THREE.Vector3(Math.sign(x) * Math.max(0, Math.abs(x) - 0.025) * 18, -0.25, 1).normalize();
    n.lerp(c, 0.65).normalize(); nor.setXYZ(i, n.x, n.y, n.z);
  }
  pos.needsUpdate = true; nor.needsUpdate = true;
}

export const GLSL_TWARZ = /* glsl */ `
uniform vec3 uWlosyT; uniform float uSiwT;
uniform vec4 uZarT;  // styl, gęstość, cień po goleniu, -
uniform vec4 uBrwiT; // grubość, łuk, kąt, przerwa
uniform vec3 uOkoT; uniform float uOczy3d; uniform float uSkMokro; // 2.1.20: 1 = prawdziwe gałki oczne (postać 4K) — oko nie jest malowane na skórze
#ifdef SKORA_4K
uniform vec3 uTwOdn; uniform vec3 diffuse;
#endif
uniform vec4 uFrT;  // fryzura, długość, gęstość, boki (jak portret)
uniform vec2 uKrajT[9]; // krawędź „czapki” włosów: min/max elewacji co 22,5° azymutu (styk siatek skóry i czapki)
uniform vec3 uSkoraP;   // płaska karnacja (jak czapka bez tekstury) — skóra przy styku dostaje ten sam kolor, styk znika
uniform float uUpT; // włosy upięte (kok, kucyk, warkocz): kark zaczesany w górę, nie podgolony
uniform vec4 uUchoT; // ucho osoby: środek y, z, połowa wysokości i głębokości z zapasem
uniform vec4 uLinT; // linia włosów, zakola, łysina, tryb: 0 bez włosów, 1 malowane wg linii włosów, 2 czapka dłuższej fryzury (gęste włosy, linia nieco niżej)
#ifdef LINIA_W
uniform sampler2D tLiniaW; uniform float uLiniaW; uniform vec4 uKanalW, uKartW; // sesja 5: maski linii włosów z Blendera (postac4k/liniaWlosow4k.ts): uLiniaW = 1 po wczytaniu, uKanalW — kanał fryzury (waga), uKartW — strefa kart
#endif
varying vec3 vTw; varying vec3 vTwN; // vTwN: normalna spoczynkowa (wnętrze ust)
float h13t(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float szumT(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h13t(i), h13t(i + vec3(1,0,0)), f.x), mix(h13t(i + vec3(0,1,0)), h13t(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h13t(i + vec3(0,0,1)), h13t(i + vec3(1,0,1)), f.x), mix(h13t(i + vec3(0,1,1)), h13t(i + vec3(1,1,1)), f.x), f.y), f.z); }
// linia włosów (kąt elewacji w funkcji azymutu) — ta sama co w portrecie 3D (twarz3d.ts, FS_SKORA)
float liniaT(float az){
  float a = degrees(az); float h;
  if (a < 25.0) h = mix(29.0, 28.0, a / 25.0); else if (a < 45.0) h = mix(28.0, 23.0, (a - 25.0) / 20.0);
  else if (a < 58.0) h = mix(23.0, 12.0, (a - 45.0) / 13.0); else if (a < 66.0) h = mix(12.0, -8.0, (a - 58.0) / 8.0);
  else if (a < 72.0) h = mix(-8.0, -26.0, (a - 66.0) / 6.0); else if (a < 110.0) h = mix(-26.0, -24.0, (a - 72.0) / 38.0);
  else if (a < 150.0) h = mix(-24.0, -40.0, (a - 110.0) / 40.0); else h = mix(-40.0, -46.0, (a - 150.0) / 30.0);
  float przod = 1.0 - smoothstep(40.0, 75.0, a);
  return radians(h) + uLinT.x * przod + uLinT.y * 0.26 * exp(-pow((a - 40.0) / 16.0, 2.0)) + uLinT.y * 0.05 * przod;
}
${GLSL_ZYWA}
${GLSL_SKORA_JEDNOLITA}
${GLSL_SKORA_4K}
${GLSL_JAMA}
/** Brwi i zarost blondynów: ciemniejsze i mniej żółte niż włosy na głowie (jak u ludzi) — ten sam żółty ton był musztardową farbą. */
vec3 blondZar(vec3 k){ float l = dot(k, vec3(0.3, 0.55, 0.15)); return mix(k, mix(vec3(l), k, 0.6) * vec3(0.72, 0.61, 0.52), smoothstep(0.10, 0.36, l)); }
vec3 twarzKolor(vec3 alb){
  vec3 p = vTw; float ax = abs(p.x);
  // karnacja jak na portrecie: tekstura MakeHuman × mnożnik wychodzi szarawa (nasycenie ~0,24 wobec ~0,35 na portrecie) — żywsza skóra
  // (portret: „krew pod naskórkiem”); cała siatka skóry (twarz, szyja, kark), więc bez szwu
  // jedna funkcja skóry dla całego ciała (skoraJednolita.ts: przedramiona, dłonie, łydka nad getrem, dekolt — łatka 1.6)
  if (uSkoraP.r > 0.0) alb = skoraJednolita(alb, dot(uSkoraP, vec3(0.3, 0.55, 0.15)));
#ifdef SKORA_4K
  twUklad(p); vec3 brwiW = twBrwi(p, ax); // pochodne przed rozgałęzieniami
  if (gTwW > 0.0) { alb = mix(alb, twSkora(uSkoraP.r > 0.0 ? skoraJednolita(diffuse * uTwOdn, dot(uSkoraP, vec3(0.3, 0.55, 0.15))) : diffuse * uTwOdn, p, ax), gTwW); gTwAO = mix(1.0, gTwN.b, 0.9 * gTwW); /* ten napis podmienia kibiceZBliska.ceraWidza */ gTwAO *= 1.0 - 0.75 * gTwSt;
    if (uZSkora.x > 0.5) { float pot = clamp(uZSkora.z * 1.4 - 0.4, 0.0, 1.0), ile = max(uSkMokro * 0.5, pot * (0.16 + 0.6 * strefaT(p) + 0.3 * smoothstep(0.02, 0.05, p.y))) * gTwW; if (ile > 0.01) { twKrople(p, ile); twStruzki(p, max(uSkMokro * 0.5, pot * pot * 0.26) * gTwW * max(smoothstep(0.026, 0.038, ax), smoothstep(0.03, 0.045, p.y))); } } } // krople na skórze: deszcz, pot po wysiłku
#endif
  if (p.y < -0.2 || p.y > 0.2 || ax > 0.13) return alb;
  alb = zywaPodklad(alb, p, ax); // twarz żywa: rumieniec, bladość, w zbliżeniu zmarszczki, piegi, pieprzyki, blizna
#ifndef SKORA_4K
  if (uOczy3d > 0.5) { // 2.1.20 (E2): strefy barwne twarzy 4K (anatomia ukrwienia): czerwieńszy czubek nosa, policzki i uszy, chłodniejszy
    // cień pod oczami, jaśniejsze czoło — subtelnie (mnożniki), na każdej karnacji; bez tekstur (jedna funkcja, każda osoba)
    float wNos = exp(-pow(ax / 0.014, 2.0) - pow((p.y + 0.044) / 0.012, 2.0)) * smoothstep(0.02, 0.045, p.z);
    float wPol = exp(-pow((ax - 0.046) / 0.017, 2.0) - pow((p.y + 0.036) / 0.016, 2.0)) * smoothstep(-0.01, 0.015, p.z);
    float wUch = exp(-pow((ax - 0.08) / 0.012, 2.0) - pow((p.y + 0.011) / 0.03, 2.0) - pow((p.z + 0.08) / 0.03, 2.0));
    float wPod = exp(-pow((ax - 0.03) / 0.013, 2.0) - pow((p.y + 0.017) / 0.0055, 2.0)) * smoothstep(0.0, 0.02, p.z);
    float wCzo = exp(-pow(ax / 0.045, 2.0) - pow((p.y - 0.04) / 0.022, 2.0)) * smoothstep(0.0, 0.03, p.z);
    alb *= mix(vec3(1.0), vec3(1.05, 0.94, 0.97), clamp(wNos * 0.7 + wPol * 0.45 + wUch * 0.6, 0.0, 1.0)); // ukrwienie różowe (nie pomarańczowe)
    alb *= mix(vec3(1.0), vec3(0.9, 0.88, 0.93), wPod * 0.55);
    alb *= 1.0 + 0.045 * wCzo;
    // 2.1.20 (E2, usta wg N10): wargi z tekstury MakeHuman za różowe i z ostrym brzegiem — miękka maska (gauss poza brzeg warg):
    // mniej różu (lekko brązowawa czerwień), −28 % nasycenia; kontrast na krawędzi łagodnieje razem z maską
    float wUst = exp(-pow(ax / 0.029, 2.0) - pow((p.y + 0.072) / 0.012, 2.0)) * smoothstep(0.0, 0.02, p.z);
    float lUs = dot(alb, vec3(0.3, 0.55, 0.15));
    alb = mix(alb, mix(vec3(lUs), alb, 0.72) * vec3(0.96, 0.88, 0.83), wUst * 0.8);
    // bryła ust: delikatna linia między wargami i cień pod dolną wargą (bruzda wargowo-bródkowa); połysk dolnej wargi — strefaT
    float wLin = exp(-pow(ax / 0.022, 2.0) - pow((p.y + 0.0712) / 0.0012, 2.0)) * smoothstep(0.0, 0.02, p.z);
    float wPdW = exp(-pow(ax / 0.019, 2.0) - pow((p.y + 0.0885) / 0.0042, 2.0)) * smoothstep(-0.01, 0.015, p.z);
    alb *= (1.0 - 0.32 * wLin) * (1.0 - 0.4 * wPdW);
    float wRef = exp(-pow(ax / 0.009, 2.0) - pow((p.y + 0.0768) / 0.0028, 2.0)) * smoothstep(0.0, 0.02, p.z); // refleks wilgotnej dolnej wargi (N10)
    alb = mix(alb, alb * 1.45 + vec3(0.06), wRef);
    float wMen = zMenisk(p); alb = mix(alb, vec3(dot(alb, vec3(0.3, 0.55, 0.15))) * vec3(1.25, 0.82, 0.8) * 1.1 + vec3(0.03), wMen * 0.7); // G50: wilgotny, różowawy brzeg dolnej powieki
    // 2.1.20 (E2): okluzja wnęk twarzy (modelowanie formy jak w Gra B N10 — twarz nie „płaska”, oczy nie „namalowane”):
    // oczodół pod łukiem brwiowym, skrzydełka nosa, fałda nosowo-wargowa, cień pod kością policzkową
    float wOcz = exp(-pow((ax - 0.03) / 0.017, 2.0) - pow((p.y - 0.0055) / 0.005, 2.0)) * smoothstep(-0.015, 0.01, p.z)
      + 0.8 * exp(-pow((ax - 0.016) / 0.007, 2.0) - pow((p.y - 0.001) / 0.008, 2.0)) * smoothstep(-0.01, 0.015, p.z);
    float wNosB = exp(-pow((ax - 0.0165) / 0.0055, 2.0) - pow((p.y + 0.037) / 0.013, 2.0)) * smoothstep(0.02, 0.04, p.z);
    float wFal = exp(-pow((ax - 0.029) / 0.0075, 2.0) - pow((p.y + 0.062) / 0.012, 2.0)) * smoothstep(0.0, 0.025, p.z);
    float wPolC = exp(-pow((ax - 0.052) / 0.019, 2.0) - pow((p.y + 0.058) / 0.012, 2.0)) * smoothstep(-0.02, 0.01, p.z);
    // POWRÓT 1 (5): rzeźba kości policzkowych i żuchwy — cień pod kością policzkową mocniej, cień pod linią żuchwy, szczyt kości
    // policzkowej jaśniejszy (światło meczu płaskie z góry: bez tego twarz „płaska”)
    float wZuch = exp(-pow((ax - 0.052) / 0.022, 2.0) - pow((p.y + 0.098) / 0.012, 2.0)) * smoothstep(-0.05, 0.0, p.z);
    float wSzczyt = exp(-pow((ax - 0.047) / 0.013, 2.0) - pow((p.y + 0.024) / 0.008, 2.0)) * smoothstep(0.0, 0.02, p.z);
    alb *= max(0.45, 1.0 - 0.5 * wOcz - 0.4 * wNosB - 0.26 * wFal - 0.34 * wPolC - 0.22 * wZuch);
    alb *= 1.0 + 0.07 * wSzczyt;
  }
#endif
  vec3 kW = mix(uWlosyT * uWlosyT, vec3(0.3), uSiwT);
  // styk skóry z czapką (poszarpana krawędź siatki): pas skóry przy krawędzi w kolorze czapki — bez widocznego zygzaka
  if (uLinT.w > 0.5 && uLinT.w < 1.5 && uSkoraP.r > 0.0 && uOczy3d < 0.5) { // 2.1.20: nie dla postaci 4K (czapka przycięta do linii włosów — płaski pas dawał łaty na skroniach)
    vec3 q0 = p - vec3(0.0, 0.012, -0.072); float r0 = length(q0);
    float el0 = asin(clamp(q0.y / r0, -1.0, 1.0)), a0 = degrees(abs(atan(q0.x, q0.z))) / 22.5;
    int i0 = int(clamp(floor(a0), 0.0, 7.0)); float f0 = clamp(a0 - float(i0), 0.0, 1.0);
    vec2 k0 = mix(uKrajT[i0], uKrajT[i0 + 1], f0);
    // krótkie włosy/łysi: pas w kolorze skóry czapki; dłuższa fryzura (tryb skóry 1.25): pas we włosach — czapka zaczyna się od włosów
    vec3 kPas = uLinT.w > 1.2 ? mix(uWlosyT * uWlosyT, vec3(0.42, 0.41, 0.4), uSiwT * 0.9) * 1.05 * (0.85 + 0.3 * szumT(p * 380.0)) : uSkoraP;
    alb = mix(alb, kPas, smoothstep(k0.x - (uLinT.w > 1.2 ? 0.05 : 0.09), k0.x + 0.01, el0));
  }
  // włosy na głowie: malowane na skórze i na „czapce” włosów — gładka linia włosów, zakola, łysina, siwienie od skroni
  if (uLinT.w > 0.5) {
    vec3 q = p - vec3(0.0, 0.012, -0.072); float r = length(q);
    float el = asin(clamp(q.y / r, -1.0, 1.0)), az = abs(atan(q.x, q.z));
#ifdef LINIA_W
    if (uLiniaW > 0.5) {
      // sesja 5: linia włosów i boki z MASKI wypalonej w Blenderze z pojedynczych włosków (scripts/postac4k/liniaWlosow) — łuk przez
      // czoło, róg skroni, pion przed uchem, bokobrody, boki stopniowane do skóry, miękki brzeg. Mapa kątowa: X = |az|/180°,
      // Y = elewacja −56…52° (LINIA_WLOSOW_EL); linia i zakola osoby przesuwają tylko łuk czoła (do 50° — róg skroni i pion przed
      // uchem zostają jak w wypieku: przesunięcie zmienne w azymucie przekrzywiało pion w skos). Lustro TSL: portyPostaci.twarz
      vec3 uCM = vec3(0.077, uUchoT.x, uUchoT.y), uRM = vec3(0.021, uUchoT.z, uUchoT.w); // małżowina 4K; włosy zaczynają się kilka milimetrów nad uchem (było ok. 2 cm — łysy łuk)
      float uszyM = 1.0 - (1.0 - smoothstep(1.0, 1.2, length((vec3(ax, p.y, p.z) - uCM) / uRM))) * smoothstep(0.0725, 0.0755, ax);
      float bok = smoothstep(50.0, 75.0, degrees(az)) * (1.0 - smoothstep(0.05, 0.4, el)), krotkie = 1.0 - smoothstep(0.3, 1.6, uFrT.y);
      float siwF = clamp(uSiwT * (1.0 + bok * 0.9), 0.0, 1.0); siwF *= mix(siwF, 1.0, smoothstep(0.3, 0.8, siwF)); // pierwsze siwe włosy to pojedyncze nitki — zmieszane w farbie robiły z czarnych boków szarą plamę
#ifdef SKORA_4K
      if (uTwG > 0.5 && uSiwT > 0.01) { float bok2 = smoothstep(40.0, 80.0, degrees(az)) * (1.0 - smoothstep(0.0, 0.95, el)), s0 = clamp(uSiwT * (1.0 + bok2 * 0.9), 0.0, 1.0), nS = szumT(vec3(p.x * 1500.0, (p.y * 0.8 - p.z * 0.6) * 150.0, (p.z * 0.8 + p.y * 0.6) * 1500.0) + 41.0); siwF = mix(s0 * mix(s0, 1.0, smoothstep(0.3, 0.8, s0)), smoothstep(-0.2, 0.2, s0 - 0.15 - 0.7 * nS), 1.0 - smoothstep(0.0004, 0.0013, gTwPx)); } // siwieje włos po włosie (sól z pieprzem), od skroni w górę bez granicy — równa siwa farba kończyła się pod pasmami prostą kreską
#endif
      vec3 kG = mix(uWlosyT * uWlosyT, vec3(0.42, 0.41, 0.4), siwF * 0.9);
      kG = mix(kG, vec3(dot(kG, vec3(0.3, 0.55, 0.15))), 0.16) * 1.3;
#ifdef SKORA_4K
      float szG = uTwG > 0.5 ? 0.5 : szumT(p * vec3(380.0, 380.0, 120.0)); // postać 4K: odcienie dają cienkie pasemka niżej — szum w klockach 3 × 8 mm wychodził na skroniach jak kamuflaż i mech
#else
      float szG = szumT(p * vec3(380.0, 380.0, 120.0)); // jak dawna farba (jeden szum zamiast pięciu)
#endif
      kG *= 0.75 + 0.45 * szG * mix(1.0, 0.6, krotkie);
      float azD = degrees(az), przM = 1.0 - smoothstep(28.0, 50.0, azD);
      float elM = degrees(el - uLinT.x * przM - uLinT.y * 0.26 * exp(-pow((azD - 40.0) / 16.0, 2.0)) - uLinT.y * 0.05 * przM);
#ifdef SKORA_4K
      // grafika 4K: linia włosów nierówna jak u człowieka (kilka mm w górę i w dół, także przed uchem) — prosta krawędź wyglądała jak kask
      elM += (szumT(p * 95.0) - 0.5) * 3.6 + (szumT(p * 290.0) - 0.5) * 2.2 + (uTwO.w * 5.0 - 1.5) * exp(-pow(azD / 14.0, 2.0)) - (1.0 + 3.2 * uTwP.y) * exp(-pow((azD - 37.0) / 12.0, 2.0)); // osobniczy kształt: czubek na środku czoła, zaokrąglone rogi
      elM += 1.7 * smoothstep(0.6, 1.2, uFrT.y) * (1.0 - smoothstep(40.0, 62.0, azD)); // pod dłuższą fryzurą drobne włoski wychodzą ok. 3 mm przed pasma — linia włosów bez gołego uskoku
      float azW = az + ((szumT(p * 120.0 + 7.0) - 0.5) * 0.075 + (szumT(p * 330.0 + 3.0) - 0.5) * 0.03) * smoothstep(0.7, 1.0, az);
#else
      float azW = az;
#endif
      vec2 uvW = vec2(azW * 0.31830989, (elM + 56.0) / 108.0);
      float aW = dot(texture2D(tLiniaW, uvW), uKanalW), cW = dot(texture2D(tLiniaW, uvW, 2.5), uKanalW); // pokrycie włoskami (kanał fryzury); cień nasad (mipmapa ≈ 1,5 mm)
#ifdef SKORA_4K
      float gW = 0.0; for (int i = -2; i <= 2; i++) gW += dot(textureLod(tLiniaW, uvW + vec2(0.0, float(i) * 0.030), 5.0), uKanalW) * 0.2; // gęstość w paśmie ok. 1 cm: brzeg rzednie stopniowo
      gW = clamp(gW * 1.04 - 0.02, 0.0, 1.0); gW = mix(gW, smoothstep(0.12, 0.95, gW) * smoothstep(-0.02, 0.35, gW), uUpT * smoothstep(80.0, 105.0, azD)); /* upięte: na karku farba rzednie miękko, brzeg robią cienkie włoski */ gW *= mix(1.0, smoothstep(0.05, 0.9, gW) * mix(mix(0.42, 1.0, smoothstep(0.72, 1.0, gW)), 1.0, smoothstep(62.0, 92.0, azD)), uUpT); kG *= 1.0 + 0.3 * uUpT; /* między zaczesanymi pasmami widać skórę i włos w świetle, nie ciemną farbę — nad czołem robiły się z niej brązowe ząbki */ cW = min(cW, gW * 1.05); /* ciemne włosy na jasnej skórze: pierwsze milimetry to pojedyncze włoski */
#endif
      float kartW = smoothstep(uKartW.x, uKartW.y, elM) * (1.0 - smoothstep(uKartW.z, uKartW.w, cos(el) * sin(az))); // pod kartami (wypiek.py: strefa_kart)
      if (uKartW.x < 60.0) kartW = max(kartW, smoothstep(0.72, 0.90, q.y / r)); // czubek pod kartami: ta sama głębia co obok (bez jaśniejszego paska przedziałka)
#ifdef SKORA_4K
      kartW = max(kartW, smoothstep(0.9, 1.0, uFrT.w) * smoothstep(0.2, 0.65, gW)); // dłuższe boki: farba przy uchu tak gęsta jak włosy obok — bez szarej łaty między czarnymi pasmami
#endif
      float lysW = uszyM; if (uLinT.z > 0.0) lysW *= smoothstep(uLinT.z - 0.16, uLinT.z + 0.40, acos(clamp((q.y * 0.97 - q.z * 0.24) / r, -1.0, 1.0)) + (szumT(p * 60.0) - 0.5) * 0.16 + (szumT(p * 190.0) - 0.5) * 0.08); // łysina: włosy rzedną ku czubkowi na kilku centymetrach, bez równego brzegu
      float jW = smoothstep(0.03, 0.14, dot(kG, vec3(0.3, 0.55, 0.15))); vec3 kM = kG * mix(uKartW.x < 60.0 ? 0.8 : 1.0, mix(0.46, 0.9, jW) /* pod jasną grzywką nie ma ciemnej łaty */, kartW) * (0.7 + 0.3 * aW); // pojedyncze włoski (niskie pokrycie) nieco ciemniejsze od gęstych
      // jasne włosy (blond, rude): krótkie boki to ciemniejszy blond nad skórą, nie szary nalot (w świetle nieba robił się szarozielony)
      kM = mix(kM, vec3(dot(kM, vec3(0.3, 0.55, 0.15))), 0.25 * (1.0 - kartW) * (1.0 - jW)) * mix(vec3(1.0), vec3(1.26, 1.25, 1.18), jW * jW * (1.0 - siwF)) * (1.0 - 0.28 * siwF); // krótkie boki mniej nasycone (bez rudego połysku); jasne — cieplejsze, w cieniu nieba robiły się seledynowe
      kM = max(kM, vec3(0.029, 0.0248, 0.0225) * kartW); { float lM = dot(kM, vec3(0.3, 0.55, 0.15)); kM = max(mix(vec3(lM), kM, 1.0 + 0.2 * kartW * (1.0 - siwF) * smoothstep(0.012, 0.05, lM)), 0.0); } // pod pasmami: czarne włosy nie są czarną dziurą (zmierzone L* ok. 17, czyli 2–3% światła; krzywa obrazu gasi resztę), a głąb rudych i blond ma tę samą barwę co pasma
      // skóra między krótkimi włosami: ciemniejsza i chłodniejsza (nasady i cień włosów pod naskórkiem — szarawy prześwit, nie brąz)
      alb = mix(alb, mix(alb, vec3(dot(alb, vec3(0.3, 0.55, 0.15))), 0.45 * (1.0 - jW)) * mix(0.72, 0.84, jW) + kM * 0.08, cW * cW * lysW);
#ifdef SKORA_4K
      if (uTwG > 0.5) { // włoski z kafla (bez zbiegania się na czubku); maska z Blendera daje tylko gęstość: bliżej brzegu fryzury rzadziej
        vec3 w5 = twSkalp(p, q / r, smoothstep(0.25, 1.3, uFrT.y)); float ge = clamp(max(gW, smoothstep(0.80, 0.93, q.y / r) /* tylko ciemię; od 0,3 dosypywało włosy w zakolach i każdy miał prostą, niską linię */ * clamp(dot(textureLod(tLiniaW, vec2(0.6, 0.9), 6.0), uKanalW) * 1.05, 0.0, 1.0)) * lysW, 0.0, 1.0); ge = mix(ge, smoothstep(0.05, 0.40, ge) * lysW, (1.0 - smoothstep(0.1, 0.7, uFrT.y)) * (uLinT.z > 0.0 ? 0.0 : 1.0) * (0.55 + 0.45 * fract(uTwP.x * 3.7 + 0.31))); /* maszynka: gęsto od pierwszych milimetrów, brzeg kilka mm (przy łysieniu dalej rzednie powoli) */ /* czubek: gęstość fryzury z ciemienia (mapa kątowa ma na biegunie szwy) */
        float smW = 0.5; { float drW = 1.0 - smoothstep(0.0004, 0.0013, gTwPx), wl1 = p.y * 0.8 - p.z * 0.6, wl2 = p.z * 0.8 + p.y * 0.6; { smW = 0.5 + ((szumT(vec3(p.x * 1700.0, wl1 * 160.0, wl2 * 1700.0) + 13.0) * 0.6 + szumT(vec3(p.x * 3300.0, wl1 * 300.0, wl2 * 3300.0) + 29.0) * 0.4) - 0.5) * 1.3 * drW; float frS = 1.0 - smoothstep(34.0, 52.0, azD); if (frS > 0.0) { vec2 qF = vec2(atan(q.x, q.z) * cos(el), el) * r; smW = mix(smW, 0.5 + ((szumT(vec3(qF.x * 1700.0, qF.y * 170.0, 3.0) + 13.0) * 0.6 + szumT(vec3(qF.x * 3300.0, qF.y * 320.0, 7.0) + 29.0) * 0.4) - 0.5) * 1.3 * drW, frS); } /* nad czołem pasemka idą po krzywiźnie głowy w górę — kierunek z boków ciął je tu na plamki */ float jm = mix(0.85, 1.0, jW) * smoothstep(0.00006, 0.0002, gTwPx); w5 = mix(w5, vec3(0.38 + 0.5 * smW, 0.16 + 0.68 * smW, 0.78), jm); ge *= mix(1.0, smoothstep(0.0, 0.85, ge), jW); } } // jasne boki: cienkie pasemka z włosem (w dół i do tyłu) i dłuższe przejście do skóry — rozmyty kafel dawał plamki jak mech
        // brzeg fryzury rzednie na ok. 2 cm: z bliska włos po włosie (każdy ma swój los — jasność w kaflu), z dalszej odległości, gdy włos jest cieńszy niż piksel, kępkami; krótko strzyżone — kropkami
        float los5 = clamp((w5.y - 0.2) / 0.6, 0.0, 1.0), mi = smoothstep(0.00006, 0.0002, gTwPx), dlW = smoothstep(0.2, 1.1, uFrT.y), rz = 4.0 * ge * (1.0 - ge);
        float kl = szumT(vec3(p.x * 1250.0, p.y * mix(900.0, 300.0, dlW), p.z * 1250.0)), kl2 = szumT(vec3(p.x * 2300.0, p.y * 640.0, p.z * 2300.0) + 5.0), kl3 = szumT(vec3(p.x * 330.0, p.y * 130.0, p.z * 330.0) + 9.0); { float jp = mix(0.7, 1.0, smoothstep(0.0, 0.25, jW)); kl = mix(kl, smW, jp); kl2 = mix(kl2, 0.5, 0.85 * jp); kl3 = mix(kl3, 0.5, 0.9 * jp); } // szatyni też: szum kratkowy dawał na skroni łaty jak kamuflaż
        float poW = smoothstep(0.2, 0.55, w5.x) * smoothstep(-0.02, 0.14, ge * 1.16 - los5) * smoothstep(0.0, 0.05, ge), poK = pow(clamp((ge - 0.03 + ((kl - 0.5) * 0.5 + (kl2 - 0.5) * 0.4 + (kl3 - 0.5) * 0.28) * rz) / 0.95, 0.0, 1.0), 1.35), poS = smoothstep(1.02 - ge, 1.34 - ge * 0.72, w5.x * 0.72 + w5.z * 0.5);
        float po = mix(poS, mix(poW, poK, mi), smoothstep(0.0, 0.35, dlW));
        alb = mix(alb, mix(alb * mix(0.6, 0.92, jW), kM * mix(0.52, 0.94, jW), mix(mix(0.3, 0.85, dlW), 0.98, kartW * (1.0 - 0.5 * jW))), ge * mix(ge, 1.0, max(0.6 * kartW, 0.55 * (1.0 - jW))) * mix(0.42, 0.96, dlW) * mix(0.62 + 0.38 * w5.z, 1.0, 0.75 * kartW)); /* pod pasmami: cień we włosach, nie prześwit skóry (w świetle nieba siny) */ alb = mix(alb, kM * mix(0.55 + 0.95 * w5.y, 0.55 + 0.6 * kl + 0.4 * kl2, mi * dlW), po * (1.0 - 0.42 * jW * (1.0 - kartW)) /* jasne, krótkie boki: skóra prześwituje */); gTwWl = max(gTwWl, max(po, ge * 0.75)); gTwJas = max(gTwJas, jW * jW * (1.0 - 0.9 * siwF) * max(po, ge * 0.8)); /* siwe skronie nie świecą na biało */ gTwGl = kartW * ge; { float wS = max(po, ge * 0.75); gTwAO = mix(gTwAO, 0.96, wS); gTwN.xy = mix(gTwN.xy, vec2(0.5), wS); gTwZ.xy = mix(gTwZ.xy, vec2(0.5), wS); } } // pod włosami bez mapy cieni i wypukłości skóry: jej plamy (z twarzy ze skanów) wychodziły na skroniach jak kamuflaż i mech
      else
#endif
      alb = mix(alb, kM, aW * lysW);
    } else {
#endif
    float nW = szumT(p * 150.0) * 0.6 + szumT(p * 420.0) * 0.4;
    float pole = el - liniaT(az) + (nW - 0.5) * mix(0.035, 0.012, uOczy3d) + (uLinT.w > 1.5 ? 0.08 : 0.0); // 4K: mniejsze ząbki linii // dłuższa fryzura: włosy opadają nieco na czoło
    float wl = smoothstep(-0.012, 0.012, pole);
    if (uOczy3d > 0.5) { // 2.1.20 (E2): postać 4K — miękka linia włosów: szersze przejście ku czołu z pojedynczymi włoskami (jak Gra B N10), bez twardej krawędzi farby
      // E2 (sesja główna: „bez widocznej linii, włosy przechodzą w skórę ciemniejszym, przerzedzonym brzegiem”): gęsta farba
      // na ~3 mm zamiast 1,5 mm (koniec ząbkowanej krawędzi), rzadkie włoski dalej w czoło
      float wlM = smoothstep(-0.05, 0.016, pole), wlos = smoothstep(0.4, 0.62, szumT(p * vec3(900.0, 260.0, 900.0)));
      // POWRÓT 1 (pkt 12): ciągłe gęstnienie włosów ku górze (szum przesuwa linię, nie robi binarnych włosków) — bez ząbków i jasnej obwódki
      wl = smoothstep(-0.06, 0.03, pole + (wlos - 0.5) * 0.012) * mix(0.75 + 0.25 * wlos, 1.0, smoothstep(-0.004, 0.02, pole));
    }
    // uszy (bez włosów na małżowinie); 2.1.20: ucho głowy 4K wyżej i większe (pomiar siatki: x 0,074–0,095, y 1,72–1,80, z 0,018–0,080 m)
    vec3 uC = mix(vec3(0.0753, -0.0192, -0.0801), vec3(0.077, -0.011, -0.080), uOczy3d), uR = mix(vec3(0.017, 0.032, 0.024), vec3(0.021, 0.042, 0.031), uOczy3d);
    float uszy = smoothstep(1.0, 1.35, length((vec3(ax, p.y, p.z) - uC) / uR)); // uszy
    // 4K: z pełnej farby „czapki” zdejmujemy tylko małżowinę odstającą od czaszki (ax za skórą głowy) — elipsa ucha sama w sobie
    // wycinała łysy owal nad uchem (włosy rosną tuż przy nasadzie ucha)
    float uszyM = 1.0 - (1.0 - smoothstep(1.0, 1.2, length((vec3(ax, p.y, p.z) - uC) / uR))) * smoothstep(0.0725, 0.0755, ax); // próg ax: strojenie na zrzutach z boku (0,064 — łysy owal, 0,078 — farba na muszli)
    wl *= mix(uszy, uszyM, uOczy3d);
    if (uLinT.z > 0.0) { float d = acos(clamp((q.y * 0.97 - q.z * 0.24) / r, -1.0, 1.0)); wl *= smoothstep(uLinT.z - 0.1, uLinT.z + 0.08, d + (nW - 0.5) * 0.12); }
    wl *= smoothstep(-0.11, -0.085, p.y);
    float bok = smoothstep(50.0, 75.0, degrees(az)) * (1.0 - smoothstep(0.05, 0.4, el));
    float gestW = mix(uFrT.z, uFrT.w * mix(0.55, 1.0, smoothstep(-0.45, 0.15, el)), bok);
    if (uFrT.x > 2.5 && uFrT.x < 3.5) gestW *= 0.28; // ogolona: tylko cień włosów
    float krotkie = 1.0 - smoothstep(0.3, 1.6, uFrT.y);
    float pokrycie = wl * mix(1.0, (0.6 + 0.4 * szumT(p * 450.0)) * (0.55 + 0.4 * gestW), krotkie) * mix(gestW, 1.0, 0.35);
    if (uLinT.w > 1.5) pokrycie = 1.0; // czapka dłuższej fryzury — cała we włosach (styk ze skórą zamalowany włosami)
    if (uLinT.w > 1.2 && uLinT.w < 1.5) pokrycie = max(max(pokrycie, wl), smoothstep(0.0, 0.012, pole)); // 2.1.20 (sesja 5): za brzegiem pełna farba (nasady kart zaczynają się dalej) // 2.1.20 (E2): skóra głowy 4K pod kartami fryzury z objętością — pełna farba w linii włosów (bez skóry na przedziałku)
    if (uOczy3d > 0.5) pokrycie *= uszyM; // sesja 5 (24.12, zgłoszenie koordynatora): czubek ucha 4K bez farby włosów — pełna farba „czapki” (tryby 1,25/≥1,5) omijała maskę małżowiny
    float siw = clamp(uSiwT * (1.0 + bok * 0.9), 0.0, 1.0);
    vec3 kG = mix(uWlosyT * uWlosyT, vec3(0.42, 0.41, 0.4), siw * 0.9);
    kG *= 1.3 * (0.75 + 0.45 * szumT(p * vec3(380.0, 380.0, 120.0)) * mix(1.0, 0.6, krotkie));
    kG *= mix(0.75, 1.0, smoothstep(0.0, 0.08, pole)); // ciemniejsze nasady przy linii włosów
    if (uLinT.w > 1.2 && uLinT.w < 1.5) kG *= 0.62; // 2.1.20 (sesja 5): skóra głowy 4K pod kartami — farba jak głąb kart (jaśniejsza farba prześwitywała między pasmami grzywki)
    // 2.1.20 (E2): cień linii włosów — skóra tuż pod brzegiem nieco ciemniejsza (meszek, cień nasad), jak w Gra B N10
    // POWRÓT 1 (pkt 12): skóra głowy pod włosami = ciemniejsza skóra + kolor nasad (jasna skóra skalpu z tekstury MakeHuman
    // prześwitywała przez rzadszą farbę jako jasna obwódka na linii włosów)
    if (uOczy3d > 0.5) alb = mix(alb, alb * 0.7 + kG * 0.2, smoothstep(-0.022, 0.01, pole) * uszyM); // małżowina bez przyciemnienia skóry głowy
    if (uOczy3d > 0.5) alb *= 1.0 - 0.22 * exp(-pow((pole + 0.01) / 0.014, 2.0)) * smoothstep(1.0, 1.35, length((vec3(ax, p.y, p.z) - uC) / uR)) * smoothstep(-0.11, -0.085, p.y);
#ifdef SKORA_4K
    if (uTwG > 0.5 && uOczy3d > 0.5) { // grafika 4K: brzeg malowanych włosów rzednie kępkami na ok. 1,5 cm, a pod pasmami widać kierunek włosów
      float gP = clamp((pole + 0.055 + (szumT(p * 95.0) - 0.5) * 0.05) / 0.15, 0.0, 1.0) * uszyM * smoothstep(-0.115, -0.085, p.y), k1 = szumT(vec3(p.x * 760.0, p.y * 230.0, p.z * 760.0)), k2 = szumT(vec3(p.x * 1700.0, p.y * 420.0, p.z * 1700.0) + 5.0), rP = 4.0 * gP * (1.0 - gP);
      if (uLinT.z > 0.0) gP *= smoothstep(uLinT.z - 0.1, uLinT.z + 0.08, acos(clamp((q.y * 0.97 - q.z * 0.24) / r, -1.0, 1.0)));
      pokrycie = min(pokrycie, 1.0) * step(0.001, pokrycie) > 0.0 || gP > 0.0 ? smoothstep(0.08, 0.92, gP + ((k1 - 0.5) * 0.9 + (k2 - 0.5) * 0.45) * rP) * mix(1.0, (0.6 + 0.4 * k2) * (0.55 + 0.4 * gestW), krotkie) * mix(gestW, 1.0, 0.35) : 0.0; kG *= 0.6 + 0.55 * k1 + 0.35 * k2; }
#endif
    alb = mix(alb, kG, pokrycie);
#ifdef SKORA_4K
    gTwWl = max(gTwWl, pokrycie);
#endif
#ifdef LINIA_W
    }
#endif
  }
  // brwi
  // brwi jak na portrecie (twarz3d FS_SKORA): łuk z opadającym ogonem, pojedyncze włoski, miękki podkład — bez twardej „kreski” przez czoło
#ifdef SKORA_4K
  { vec3 kB = mix(min(blondZar(uWlosyT * uWlosyT * 0.9) * 0.9 + alb * 0.03, alb * 0.5), vec3(0.36, 0.325, 0.29), uSiwT * 0.55); brwiW.xz *= 1.0 - 0.28 * uSiwT; /* siwe brwi: cieplejsza szarość i rzadsze — neutralna szarość na skórze wyglądała na niebieską farbę */ alb = mix(alb, mix(alb * 0.6, kB, 0.5), brwiW.z * 0.62); alb = mix(alb, kB * (0.6 + 0.8 * brwiW.y), smoothstep(0.02, 0.5, brwiW.x) * 0.95); }
#else
  float u = (ax - 0.0075 - uBrwiT.w) / 0.046;
  float yb = 0.0062 + 0.0045 * sin(clamp(u, 0.0, 1.2) * 2.5) * (1.0 + uBrwiT.y) + uBrwiT.z * 0.006 * (u - 0.4) - smoothstep(0.75, 1.15, u) * 0.004;
  float gr = (0.0032 + 0.0026 * uBrwiT.x) * (1.15 - 0.55 * clamp(u, 0.0, 1.0));
  float zasB = smoothstep(-0.08, 0.06, u) * smoothstep(0.98, 0.78, u) * smoothstep(-0.03, -0.005, p.z) * smoothstep(0.062, 0.05, ax); // ogon brwi nie wchodzi na skroń
  float br = smoothstep(gr * 1.15, gr * 0.2, abs(p.y - yb)) * zasB * smoothstep(0.2, 0.6, szumT(vec3(p.x * 700.0 - p.y * 300.0 * sign(p.x), p.y * 260.0, p.z * 200.0)) + 0.3);
  float brMiek = smoothstep(gr * 2.4, gr * 0.6, abs(p.y - yb)) * zasB;
  alb *= 1.0 - brMiek * 0.1;
  alb = mix(alb, mix(min(uWlosyT * uWlosyT * 0.7, alb * 0.42), vec3(0.34, 0.305, 0.27), uSiwT * 0.5), br * 0.8 * (1.0 - 0.25 * uSiwT));
#endif
  // oczy (oczodoły zdecymowanego modelu są zamknięte — oko malowane: białko, tęczówka, źrenica, powieki, cień oczodołu)
  vec2 qo = vec2(ax - 0.0293, p.y + 0.0032);
  // zamknięty oczodół ma trójkąty z ciemnym fragmentem tekstury MakeHuman (rzęsy, wnętrze oka) — poszarpane plamy pod okiem i pas
  // przez nasadę nosa; w obrębie oczodołu tekstura wygładzana do koloru skóry (tylko ciemne plamy — reszta skóry bez zmian)
#ifndef SKORA_4K
  if (uSkoraP.r > 0.0 && p.z > -0.03) { // 2.1.20: tylko przód głowy — bez p.z oczodół malował dwa owale skóry na potylicy (we włosach)
    float oczodol = smoothstep(1.0, 0.7, length(vec2(qo.x / 0.0205, (qo.y + 0.0016) / 0.0098)));
    float nasada = smoothstep(0.019, 0.012, ax) * smoothstep(0.006, 0.002, abs(p.y + 0.0045)) * step(0.0, p.z + 0.01);
    vec3 gladka = mix(max(alb, uSkoraP * 1.2), uSkoraP * 1.3, 0.55); // jasność jak skóra wokół (bez jaśniejszego pasa nad okiem)
    alb = mix(alb, gladka, max(oczodol, nasada * 0.8));
    // głębia: fałd górnej powieki pod łukiem brwiowym, cień w kąciku przyśrodkowym — oko osadzone w oczodole, nie „na wierzchu”
    float faldG = exp(-pow(qo.x / 0.0135, 2.0) - pow((qo.y - 0.0085) / 0.0022, 2.0)); // fałd nad powieką ruchomą
    float powieka = smoothstep(0.0085, 0.005, qo.y) * smoothstep(0.002, 0.0045, qo.y) * smoothstep(0.017, 0.01, abs(qo.x));
    float kacik = exp(-pow((qo.x + 0.0135) / 0.0035, 2.0) - pow(qo.y / 0.0035, 2.0));
    float podOk = exp(-pow(qo.x / 0.012, 2.0) - pow((qo.y + 0.0078) / 0.0022, 2.0));
    alb *= 1.0 - faldG * 0.22 - powieka * 0.1 - kacik * 0.18 - podOk * 0.07;
  }
#endif
  // szpara powiekowa w kształcie migdała (wys./szer. ≈ 0,33 jak u człowieka): górny łuk wyżej i spłaszczony ku skroni, dolny płytszy
  // szpara jak na portrecie (≈ 26 × 10 mm): wcześniej 24 × 7,6 mm — wąska „szczelina”
  float hG = max(1e-5, (0.0055 - 0.0009 * clamp(qo.x / 0.013, 0.0, 1.0)) * zOtw(p.x)), hD = max(1e-5, 0.0039 * min(1.0, zOtw(p.x) * 1.6) * zDolna()); // powieki: mruganie, mrużenie (twarzZywa)
  float dE = length(vec2(qo.x / 0.013, qo.y / (qo.y > 0.0 ? hG : hD)));
  float bial = smoothstep(1.0, 0.8, dE) * step(0.0, p.z + 0.01);
  // tęczówka (r ≈ 5,4 mm portretu) większa niż szpara — przykryta górną powieką i dotyka dolnej: spokojne spojrzenie bez białka nad/pod
  vec2 qt = qo - vec2(0.0, 0.0006) - zWzrok(p.x); // wzrok za piłką (twarzZywa)
  float tecz = smoothstep(0.0056, 0.0048, length(qt));
  float zr = smoothstep(0.0021, 0.0015, length(qt));
  vec3 oko = mix(mix(vec3(0.42, 0.40, 0.38), vec3(0.6, 0.58, 0.55), uZSkora.x), uOkoT * uOkoT * 0.75, tecz); // białko przygaszone (małe oko z daleka nie „świeci”); w zbliżeniu jaśniejsze jak na portrecie
  oko = mix(oko, vec3(0.02), zr);
  oko *= 1.0 - smoothstep(-0.0015, hG, qo.y) * mix(0.5, 0.32, uZSkora.x); // cień górnej powieki i rzęs na gałce
  oko *= 1.0 - smoothstep(0.75, 1.0, abs(qo.x) / 0.013) * 0.25; // kąciki w cieniu (kulista gałka)
  // linia rzęs: wąski pas wzdłuż górnej krawędzi szpary; dolna powieka — delikatniejsza linia
  float brzeg = 1.0 - smoothstep(0.0, 0.22, abs(dE - 1.0));
  float rzesy = brzeg * smoothstep(-0.0015, 0.001, qo.y) * step(0.0, p.z + 0.01);
  float dolna = brzeg * smoothstep(0.001, -0.0015, qo.y) * step(0.0, p.z + 0.01);
#ifndef SKORA_4K
  alb *= 1.0 - rzesy * 0.55 - dolna * 0.15;
#endif
  alb = mix(alb, oko, bial * (1.0 - uOczy3d));
  // zarost
  float zs = uZarT.x;
  float gora = -0.058 + 0.038 * smoothstep(0.03, 0.068, ax) - p.y;
  float region = smoothstep(-0.003, 0.012, min(min(gora, p.y + 0.135), p.z + 0.068));
  float usta = length(vec2(ax / 0.028, (p.y + 0.071) / 0.0095));
  region *= smoothstep(1.0, 1.3, usta);
  float wasG = -0.0450 - 0.0085 * smoothstep(0.006, 0.031, ax) - 0.0022 * exp(-ax * ax / 0.000018); // górny brzeg wąsów: opada ku kącikom ust, wcięty pod rynienką nosa
  float wasy = smoothstep(0.036, 0.019, ax + (szumT(p * 420.0) - 0.5) * 0.003) * smoothstep(-0.067 + 0.0030 * smoothstep(0.004, 0.0, ax), -0.0605, p.y) * smoothstep(wasG, wasG - 0.0075, p.y);
  float brodka = smoothstep(0.031, 0.016, ax + (szumT(p * 420.0) - 0.5) * 0.004) * smoothstep(-0.072, -0.085, p.y) * step(-0.14, p.y);
  // wąsy i bródka tylko z przodu (jak region zarostu): bez tego maska po |x| i y powtarzała się na karku — pas pod linią włosów
  // i prostokąt „bródki” szerokości szyi (widoczne z tyłu, np. Strój 360°)
  float przodZ = smoothstep(-0.075, -0.06, p.z);
  wasy *= przodZ; brodka *= przodZ;
  float z = zs < 0.5 ? 0.0 : zs < 3.5 ? region : zs < 4.5 ? max(brodka, wasy) : zs < 5.5 ? max(region * 0.45, wasy) : wasy;
  float g = zs < 1.5 ? 0.6 : zs < 2.5 ? 0.75 : 0.9;
  // zarost jak na portrecie: kropki włosków (prześwituje skóra), kolor włosów z DNA, nigdy „czarna dziura” w cieniu
#ifdef SKORA_4K
  { // włoski z kafla: krótki zarost (kropki i kreski, skóra prześwituje, sinawy cień nasad) albo broda; brzeg strefy przerzedza się włos po włosie
    float nB = szumT(p * 130.0) - 0.5, nC = szumT(p * 46.0 + vec3(uTwP.x, uTwP.y, uTwP.x) * 9.0) - 0.5; // drobna i placowata nierówność — inna u każdego
    if (zs > 0.5 && zs < 5.5 && !(zs > 3.5 && zs < 4.5)) {
      float liniaB = -0.0605 + 0.0405 * pow(smoothstep(0.024, 0.071, ax), 1.25) + ((uTwP.x - 0.5) * 0.013 + 0.004 * uTwP.y) * smoothstep(0.028, 0.05, ax); // policzek: od bokobrodów łukiem do kącika ust, wysokość osobnicza
      float polB = smoothstep(-0.008, 0.021, liniaB - p.y + nB * 0.012 + nC * 0.009) * smoothstep(-0.150, -0.110, p.y + nB * 0.009) * smoothstep(-0.072, -0.050, p.z); // rzednie na ok. 3 cm, na szyi też — bez krawędzi
      float wasB = smoothstep(0.037, 0.021, ax + nB * 0.004) * smoothstep(-0.0680, -0.0652, p.y) * smoothstep(wasG + 0.001, wasG - 0.0065, p.y + nB * 0.003) * przodZ * mix(1.0, smoothstep(0.0385, 0.0340, p.z), smoothstep(-0.0615, -0.0575, p.y)); // wąsy sięgają brzegu wargi, nie wchodzą na spód nosa
      float lacz = exp(-pow((ax - 0.0315) / 0.0055, 2.0)) * smoothstep(-0.060, -0.066, p.y) * smoothstep(-0.098, -0.088, p.y) * przodZ; // wąsy schodzą do brody obok kącików ust
      polB = max(polB, exp(-pow((p.z + 0.057) / 0.0105, 2.0)) * smoothstep(0.058, 0.066, ax) * smoothstep(0.016, 0.002, p.y + nB * 0.01) * smoothstep(-0.062, -0.030, p.y) * step(1.5, zs) * 0.85); // bokobrody łączą brodę z włosami
      float gole = exp(-pow((ax - 0.0148) / 0.0068, 2.0) - pow((p.y + 0.0885) / 0.0046, 2.0)); // rzadsze miejsca po bokach kępki pod dolną wargą
      float wargi = smoothstep(0.90, 1.05, length(vec2(ax / 0.0262, (p.y + 0.0728) / (p.y > -0.0728 ? 0.0078 : 0.0100))) + nB * 0.10); // włosy tuż przy czerwieni wargi, bez jasnej obwódki
      float brB = polB * mix(0.74 + 0.34 * nC, 1.0, smoothstep(0.047, 0.022, ax)); // policzki rzadsze i placowate, broda gęsta
      wasB *= mix(1.0, 0.45 + 0.55 * smoothstep(0.0005, 0.0085, ax + nB * 0.003), fract(uTwP.x * 7.3 + uTwP.y * 3.1)) * (0.72 + 0.26 * fract(uTwP.y * 5.7 + 0.13)); // rynienka pod nosem rzadsza, gęstość wąsów u każdego inna — pełny, równy blok wyglądał jak przyklejony
      region = max(brB, wasB * 0.95) * wargi; z = zs < 3.5 ? max(region, max(wasB * 0.92, lacz * (0.45 + 0.5 * step(1.5, zs))) * wargi) * (1.0 - 0.55 * gole) : max(brB * 0.45, wasB) * wargi; }
    float dlugi = step(1.5, zs), krB = zs > 1.5 && zs < 2.5 ? 0.80 + 0.14 * uZarT.y : 1.0, br4 = clamp(z, 0.0, 1.0); /* krótka broda (styl 2) z włosów brody — jak na portrecie; z kropek kilkudniowego zarostu ginęła i zawodnik z brodą na awatarze był w meczu bez brody (AW1) */ vec3 w4 = br4 > 0.002 || uZarT.z > 0.0 ? twZarost(p, dlugi) : vec3(0.0); vec3 kZ = mix(blondZar(uWlosyT * uWlosyT * 0.95), vec3(0.34, 0.33, 0.32), uSiwT) + alb * 0.05; float jasZ = smoothstep(0.10, 0.36, dot(uWlosyT * uWlosyT, vec3(0.3, 0.55, 0.15))) * (1.0 - uSiwT), jasP = smoothstep(0.035, 0.15, dot(uWlosyT * uWlosyT, vec3(0.3, 0.55, 0.15))) * (1.0 - uSiwT); // jasP: jasny zarost nie ma ciemnych nasad pod skórą — bez podkładu (był równą oliwkową plamą), zostają włoski
    alb = mix(alb, alb * vec3(0.72, 0.75, 0.8), region * uZarT.z * (0.25 + 0.5 * w4.z) * (1.0 - 0.8 * jasP)); // cień po goleniu
    if (br4 > 0.002) { float miZ = smoothstep(0.00006, 0.0002, gTwPx), sk = p.y - ax * 0.35; // włosy rosną w dół i ku brodzie
      float k0 = szumT(vec3(p.x * 420.0, sk * 150.0, p.z * 420.0) + 11.0), k1 = szumT(vec3(p.x * 1150.0, sk * 340.0, p.z * 1150.0) + 3.0), k2 = szumT(vec3(p.x * 2300.0, sk * 700.0, p.z * 2300.0)), kepki = k0 * 0.4 + k1 * 0.36 + k2 * 0.24, gB = br4 * krB; // kępki 2 mm, pasemka i pojedyncze włosy: przy pełnym kryciu broda była gładką farbą
      float drB = 1.0 - smoothstep(0.0004, 0.0013, gTwPx), smJ = 0.5 + ((szumT(vec3((p.x + p.y * 0.22 * sign(p.x)) * 1700.0, sk * 170.0, p.z * 1700.0) + 13.0) * 0.6 + szumT(vec3((p.x + p.y * 0.22 * sign(p.x)) * 3300.0, sk * 320.0, p.z * 3300.0) + 29.0) * 0.4) - 0.5) * 1.5 * drB; kepki = mix(kepki, 0.5 + (smJ - 0.5) * 0.5, 0.9 * jasP); // jasny zarost: cienkie, długie pasemka (0,3–0,6 mm × 6 mm) zamiast plamek jak mech
      vec3 w6 = miZ > 0.0 ? twZarost(vec3(p.x, p.y - ax * 0.3, p.z) * 0.44 + 0.021, 1.0) : w4; w6 = mix(w6, vec3(0.2 + 0.5 * smJ, 0.2 + 0.6 * smJ, w6.z), 0.8 * jasP); /* ten sam kafel 2,3 raza większy: z dalszej odległości widać pasma włosów, nie jednolity kolor */
      float wlB = smoothstep(0.2, 0.55, w4.x) * smoothstep(-0.03, 0.16, gB * 1.18 - clamp((w4.y - 0.2) / 0.6, 0.0, 1.0)), dalB = clamp(gB * 1.16 - 0.36 - 0.26 * jasP + (0.5 + 0.45 * jasP) * smoothstep(0.15, 0.7, w6.x) + (kepki - 0.5) * (1.5 - 0.6 * gB), 0.0, 1.0) * smoothstep(0.0, 0.3, gB), kr1 = w4.x * br4 * (0.55 + 0.45 * g) * smoothstep(1.0 - br4 * 0.75 - 0.4, 1.0 - br4 * 0.75 + 0.3, 0.4 + 0.6 * w4.y), kr1d = clamp(br4 * (0.34 - 0.27 * jasP + (0.4 + 0.5 * jasP) * smoothstep(0.15 + 0.12 * jasP, 0.7, w6.x)) + (kepki - 0.5) * 1.2 * br4, 0.0, 1.0) * 0.72 /* jasny zarost: osobne włoski na skórze zamiast równego koloru */ * smoothstep(0.0, 0.25, br4);
      float smB = (1.0 - smoothstep(0.0003, 0.0008, gTwPx)) * dlugi, pasB = smB > 0.0 ? szumT(vec3((p.x + p.y * 0.22 * sign(p.x)) * 1000.0, sk * 130.0, p.z * 1000.0) + 17.0) * 0.58 + szumT(vec3((p.x + p.y * 0.22 * sign(p.x)) * 2200.0, sk * 260.0, p.z * 2200.0) + 23.0) * 0.42 : 0.5; vec3 kPas = vec3(mix(1.0, mix(0.5, 1.5, smoothstep(0.3, 0.7, pasB)), smB * 0.85)); // gęsta broda i wąsy: długie jasne i ciemne pasemka — bez nich była to gładka brązowa łatka
      float pok = (dlugi > 0.5 ? mix(wlB * (0.72 + 0.28 * smoothstep(0.3, 0.6, k0)), dalB * 0.9, miZ) : mix(kr1, kr1d, miZ)) * (1.0 - 0.3 * jasZ); // jasny zarost: skóra prześwituje mocniej
      alb = mix(alb, mix(alb * mix(0.66, 0.95, jasP), kZ, (0.3 + 0.2 * dlugi) * (1.0 - 0.4 * jasP)), br4 * mix(0.8, gB, dlugi) * mix(w4.z, 0.75, miZ) * mix(0.42, 0.62, dlugi) * (1.0 - mix(0.75, 0.45, dlugi) * jasP)); alb = mix(alb, kZ * kPas * mix(0.55 + 0.9 * w4.y, 0.3 + 0.85 * w6.y + 0.45 * k1 + 0.3 * k2, miZ), clamp(pok, 0.0, 1.0) * mix(0.8, 0.95, dlugi)); gTwWl = max(gTwWl, clamp(max(pok, gB * 0.7), 0.0, 1.0) * mix(0.45, 0.9, dlugi)); gTwJas = max(gTwJas, 0.8 * jasP * clamp(pok, 0.0, 1.0)); } } // włosy matowe — broda nie błyszczy jak skóra
#else
  float szB = szumT(p * 380.0);
  float kropki = mix(0.55, 1.0, szumT(p * 420.0 + 7.0)) * mix(0.7, 1.0, szumT(p * 140.0));
  float pokrZ = z * mix(kropki * g, kropki, smoothstep(0.75, 0.95, g)) * mix(0.75, 0.95, smoothstep(0.5, 0.9, g));
  alb *= mix(vec3(1.0), vec3(0.9, 0.91, 0.93), region * uZarT.z * 0.45);
  vec3 kz = mix(alb * vec3(0.55, 0.56, 0.6), kW, smoothstep(0.35, 0.9, g)) * (0.75 + 0.5 * szB);
  kz = max(kz, alb * 0.12 + kW * 1.2); // ciemny zarost nie zlewa się w czarną plamę (portret: jasne światło wypełniające) — brąz w kolorze włosów z DNA
  alb = mix(alb, kz, pokrZ);
#endif
  // wnętrze ust (otwarte usta: krzyk, zadyszka) — ciemne, nie różowy „język” z wewnętrznej strony wargi
  float wn = max(smoothstep(1.25, 0.9, length(vec2(ax / 0.026, (p.y + 0.071) / 0.013))) * smoothstep(0.0, -0.4, vTwN.z) * step(-0.04, p.z), zUsta(p, ax));
  return mix(alb, vec3(0.09, 0.03, 0.03), wn * 0.85);
}
`;

/** Sesja 5 (agent F): okluzja otoczenia twarzy 4K (wnęki: oczodół pod łukiem brwiowym, skrzydełka nosa, pod nosem, fałda
 *  nosowo-wargowa, kąciki ust, pod dolną wargą, pod kością policzkową, szyja pod żuchwą). Światło meczu w dzień to głównie
 *  światło otoczenia (półkula + mapa otoczenia) — bez okluzji wnęki świeciły jak czoło („płaska, biała twarz”). Mnoży światło
 *  pośrednie (pełne) i bezpośrednie rozproszone (×0,4 — mikrocień wnęk). Lustro TSL: portyPostaci (aoNode, SkoraLM). */
export const GLSL_AO_TWARZY = /* glsl */ `
float aoTwarzy(vec3 p){
#ifdef SKORA_4K
  if (gTwW > 0.5) return gTwAO * mix(1.0, 0.9, smoothstep(-0.2, -0.12, p.y));
#endif
  float ax = abs(p.x), prz = smoothstep(-0.02, 0.01, p.z);
  float ocz = exp(-pow((ax - 0.03) / 0.018, 2.0) - pow((p.y - 0.004) / 0.007, 2.0)) * prz + 0.8 * exp(-pow((ax - 0.015) / 0.007, 2.0) - pow((p.y - 0.0) / 0.009, 2.0)) * prz;
  float nosB = exp(-pow((ax - 0.017) / 0.006, 2.0) - pow((p.y + 0.042) / 0.01, 2.0)) * smoothstep(0.015, 0.035, p.z);
  float podN = exp(-pow(ax / 0.013, 2.0) - pow((p.y + 0.056) / 0.0055, 2.0)) * smoothstep(0.02, 0.04, p.z);
  float fal = exp(-pow((ax - 0.028) / 0.007, 2.0) - pow((p.y + 0.062) / 0.013, 2.0)) * prz;
  float kac = exp(-pow((ax - 0.026) / 0.005, 2.0) - pow((p.y + 0.072) / 0.005, 2.0)) * prz;
  float podW = exp(-pow(ax / 0.018, 2.0) - pow((p.y + 0.088) / 0.005, 2.0)) * prz;
  float polC = exp(-pow((ax - 0.052) / 0.018, 2.0) - pow((p.y + 0.058) / 0.012, 2.0)) * smoothstep(-0.03, 0.0, p.z);
  float szyja = exp(-pow((p.y + 0.128) / 0.018, 2.0)) * smoothstep(0.065, 0.03, ax) * smoothstep(-0.06, -0.02, p.z);
  float glowa = mix(1.0, 0.88, smoothstep(-0.2, -0.12, p.y)); // głowa zasłania sobie część nieba (otoczenie bez okluzji: twarz płaska)
  return glowa * clamp(1.0 - 0.55 * ocz - 0.45 * nosB - 0.5 * podN - 0.35 * fal - 0.35 * kac - 0.4 * podW - 0.25 * polC - 0.45 * szyja, 0.35, 1.0);
}
`;

/** Krawędź czapki włosów (w układzie głowy portretowej): dla 9 azymutów 0–180° min. i maks. elewacja wierzchołków brzegowych. */
const krajeCzapek = new WeakMap<THREE.BufferGeometry, THREE.Vector2[]>();
function krajCzapki(geo: THREE.BufferGeometry): THREE.Vector2[] {
  const z = krajeCzapek.get(geo); if (z) return z;
  const wynik = Array.from({ length: 9 }, () => new THREE.Vector2(9, -9));
  const idx = geo.index, pos = geo.getAttribute("position") as THREE.BufferAttribute | undefined;
  if (idx && pos) {
    const krawedzie = new Map<number, number>();
    const klucz = (a: number, b: number) => (a < b ? a * 65536 + b : b * 65536 + a);
    for (let i = 0; i < idx.count; i += 3) { const a = idx.getX(i), b = idx.getX(i + 1), c = idx.getX(i + 2); for (const k of [klucz(a, b), klucz(b, c), klucz(c, a)]) krawedzie.set(k, (krawedzie.get(k) ?? 0) + 1); }
    // wierzchołki brzegowe (krawędź w jednym trójkącie); siatka może mieć zduplikowane wierzchołki (szwy UV) — porównujemy położenia
    const v = new THREE.Vector3();
    for (const [k, n] of krawedzie) {
      if (n !== 1) continue;
      for (const w of [Math.floor(k / 65536), k % 65536]) {
        v.fromBufferAttribute(pos, w).sub(DOPAS_T).multiplyScalar(DOPAS_S); v.y -= 0.012; v.z += 0.072;
        const r = v.length(); if (r < 1e-4) continue;
        const el = Math.asin(Math.max(-1, Math.min(1, v.y / r))), az = Math.abs(Math.atan2(v.x, v.z)) * 180 / Math.PI;
        if (el < -0.9) continue;
        const i = Math.round(az / 22.5); const b = wynik[Math.max(0, Math.min(8, i))]; b.x = Math.min(b.x, el); b.y = Math.max(b.y, el);
      }
    }
    // puste przedziały — z sąsiadów
    for (let i = 0; i < 9; i++) if (wynik[i].x > 8) { const s = wynik[i - 1] ?? wynik[i + 1]; if (s && s.x < 8) wynik[i].copy(s); else wynik[i].set(9, 9); }
  }
  krajeCzapek.set(geo, wynik); return wynik;
}

function przygotujMaterial(m: THREE.Material, p: ParametryTwarzy, trybWlosow = 1, kraj?: THREE.Vector2[], skoraP?: THREE.Color, zu: UniformyZywe = uniformyZywe(p), oczy3d = false): THREE.Material {
  const mat = klonMaterialu(m) as THREE.MeshStandardMaterial;
  const s4 = maSkore4k(oczy3d, m);
  const mW = oczy3d && trybWlosow > 0.5 && !(m as THREE.MeshLambertMaterial).isMeshLambertMaterial ? maskaLiniiWlosow(p) : null;
  // (2.1.20: próba „sheen” jako rozpraszania podpowierzchniowego odrzucona — czerwona poświata na włosach malowanych na skórze)
  const uNor = uniformyNormalnych(); NORMALNE_MATERIALU.set(mat, uNor);
  const uni = {
    uKrajT: { value: kraj ?? Array.from({ length: 9 }, () => new THREE.Vector2(9, 9)) }, uSkoraP: { value: skoraP ?? new THREE.Color(0, 0, 0) },
    uFrT: { value: new THREE.Vector4(p.fryzura, p.dlugosc, p.gestosc, p.boki) }, uLinT: { value: new THREE.Vector4(p.linia, p.zakola, p.lysina, trybWlosow) }, uUchoT: { value: new THREE.Vector4(-0.011, -0.08, 0.0365, 0.029) }, uUpT: { value: /^(kucyk|warkocz|kok|kokM)$/.test(p.fryzura3d ?? "") ? 1 : 0 },
    uWlosyT: { value: new THREE.Color(...barwaWlosow3D(p.wlosy)) }, uSiwT: { value: p.siwizna },
    uZarT: { value: new THREE.Vector4(p.zarost, p.zarostDl, p.zarostCien, 0) }, uBrwiT: { value: new THREE.Vector4(p.brwiGrub, p.brwiLuk, p.brwiKat, p.brwiPrzerwa) },
    uTwS: { value: DOPAS_S }, uOkoT: { value: new THREE.Color(p.oczy[0], p.oczy[1], p.oczy[2]) }, uOczy3d: { value: oczy3d ? 1 : 0 }, uTwT: { value: DOPAS_T.clone() }, uSkMokro: WILGOC_SKORY, ...zu, ...uNor,
    // sesja 5: maska linii włosów z Blendera — tylko skóra 4K w pełnej grafice (profil słaby, Lambert: bez tekstury i bez kodu w shaderze)
    ...(s4 ? { ...uniformySkory4k(p, kolorSkory3D(p)), uTwOdn: { value: new THREE.Color(...ODNIESIENIE_SKORY) } } : {}),
    ...(mW ? { tLiniaW: { value: mW.tex }, uLiniaW: mW.gotowa, uKanalW: { value: mW.kanal }, uKartW: { value: mW.kart } } : {}),
  };
  if (mW || s4) mat.defines = { ...(mat.defines ?? {}), ...(mW ? { LINIA_W: "" } : {}), ...(s4 ? { SKORA_4K: "" } : {}) };
  mat.onBeforeCompile = (sh, renderer) => {
    Object.assign(sh.uniforms, uni); if (s4) { klatkaSkory4k(renderer); sh.fragmentShader = sh.fragmentShader.replace("uniform vec3 diffuse;", ""); } // deklaracja przeniesiona przed funkcję twarzy
    const lekka = mat.defines?.MIMIKA_GLOWY !== undefined; /* „Średni”: lodKsztalt.lekkaGlowa */ sh.vertexShader = GLSL_NORMALNE_DEKL + (lekka ? GLSL_MIMIKA_DEKL : "") + "uniform float uTwS; uniform vec3 uTwT; varying vec3 vTw; varying vec3 vTwN;\n" + sh.vertexShader.replace("#include <beginnormal_vertex>", GLSL_NORMALNE).replace("#include <begin_vertex>", "#include <begin_vertex>\n" + (lekka ? GLSL_MIMIKA : "") + "  vTw = (position - uTwT) * uTwS; vTwN = normal;");
    // 2.1.20 (E2, skóra wg N10 — nie wosk): „wrap lighting” rozproszenia podpowierzchniowego — światło owija się za granicę
    // cienia (miękkie przejście zamiast twardej linii), w strefie przejścia ciepły, czerwonawy pas (krew pod naskórkiem); połysk bez
    // zmian (twarde dotNL). Tylko skóra 4K (uOczy3d), lustro TSL: portyPostaci.SkoraLM
    sh.fragmentShader = sh.fragmentShader.replace("#include <lights_physical_pars_fragment>", THREE.ShaderChunk.lights_physical_pars_fragment.replace(
      "reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );", s4 ? GLSL_SWIATLO_SKORY :
      "if (uOczy3d > 0.5) { float nlW = dot( geometryNormal, directLight.direction ); float wrW = saturate( ( nlW + 0.25 ) / 1.25 ); float trW = smoothstep( -0.4, 0.1, nlW ) * ( 1.0 - smoothstep( 0.1, 0.55, nlW ) );\n    reflectedLight.directDiffuse += directLight.color * ( wrW * vec3( 0.93, 0.95, 0.96 ) + trW * vec3( 0.08, 0.03, 0.015 ) ) * BRDF_Lambert( material.diffuseColor ) * mix( 1.0, aoTwarzy( vTw ), 0.4 ); }\n  else reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );"));
    sh.fragmentShader = doklejPolysk(GLSL_TWARZ + sh.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\n  diffuseColor.rgb = twarzKolor(diffuseColor.rgb);\n" + (s4 ? GLSL_JAMA_KOLOR : ""))
      // 2.1.20 (E2): rozpraszanie podpowierzchniowe (przybliżenie): światło przechodzące pod naskórkiem wychodzi ciepłe na krawędziach
      // i w półcieniu (uszy, nos, kontur twarzy) — ×albedo skóry (na ciemnych włosach malowanych na skórze prawie zero); lustro TSL
      .replace("#include <aomap_fragment>", "#include <aomap_fragment>\n  float wlC = 0.0;\n#ifdef SKORA_4K\n  wlC = gTwWl; /* włosy i zarost na skórze: bez tego doświetlenia (czarne boki robiły się sine) */\n#endif\n  " + swiatloKarnacji("1.0 - wlC") + "\n#ifdef SKORA_4K\n  { vec3 pS = reflectedLight.directSpecular; reflectedLight.directSpecular = pS / (1.0 + pS / (0.35 + 2.0 * clamp(uSkMokro + uZSkora.z, 0.0, 1.0))); } /* sucha skóra nie ma białych błysków (światło z boku robiło na skrzydełku nosa biały kawałek jak plaster); mokra i spocona błyszczy */\n  reflectedLight.indirectDiffuse *= mix(vec3(1.0), mix(vec3(1.74, 1.55, 1.34), vec3(2.05, 1.70, 1.30), gTwGl) /* pod pasmami to samo ciepłe światło co w pasmach: w cieniu prześwitywała tam szara skóra */, gTwJas); /* jasne włosy malowane na skórze: światło błądzi między nimi jak w pasmach fryzury (material4k), inaczej boki blondyna były w cieniu oliwkowe */\n#endif\n\n  if (uOczy3d > 0.5) { float aoTw = aoTwarzy(vTw);\n#ifdef SKORA_4K\n    float wgU = gTwW * smoothstep(1.15, 0.8, length(vec2(abs(vTw.x) / 0.0278, (vTw.y + 0.0722) / 0.0132))) * smoothstep(0.0, 0.03, vTw.z); aoTw = mix(aoTw, max(aoTw, 0.8), wgU); reflectedLight.indirectDiffuse *= mix(vec3(1.0), vec3(2.0, 1.75, 1.7), wgU * smoothstep(-0.0742, -0.0722, vTw.y) * smoothstep(0.25, -0.45, dot(normal, viewMatrix[1].xyz))); /* spód górnej wargi dostaje różowe światło odbite od dolnej — bez tego był czarną kreską */\n#endif\n    reflectedLight.indirectDiffuse *= aoTw; reflectedLight.indirectSpecular *= aoTw; }\n  reflectedLight.directDiffuse *= gJama; reflectedLight.indirectDiffuse *= gJama; reflectedLight.directSpecular *= gJama; reflectedLight.indirectSpecular *= gJama * gJama; /* wnętrze ust */\n  if (uOczy3d > 0.5) { float frS = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.5); \n#ifndef SKORA_4K\n    reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(0.42, 0.1, 0.1) * frS * 0.2;\n#else\n    reflectedLight.indirectDiffuse *= mix(vec3(1.0), vec3(1.12, 0.97, 0.94), frS);\n#endif\n }")) // pot: połysk (twarzZywa)
      // 2.1.20 (E2): naturalny połysk strefy T (czoło, grzbiet nosa, kości policzkowe) — blik modeluje formę w płaskim świetle meczu; lustro TSL
      // 2.1.20 (pkt 44): pory skóry 4K w zbliżeniu (LOD 2) — zaburzenie normalnej z szumu wysokości (pochodne ekranowe, bez tekstury);
      // mocniej na nosie i w strefie T, bez warg; wygaszone, gdy por jest mniejszy od piksela (bez migotania z daleka)
      .replace("#include <lights_physical_fragment>", s4 ? "#include <lights_physical_fragment>\n  material.specularColor *= mix(0.75, 0.25, gTwWl) * (1.0 - 0.85 * gTwGl); material.specularF90 *= mix(0.85, 0.2, gTwWl) * (1.0 - 0.85 * gTwGl);" : "#include <lights_physical_fragment>") // skóra: słabszy odblask niż plastik; włosy na głowie matowe
      .replace("#include <normal_fragment_maps>", s4 ? `#include <normal_fragment_maps>
  gTwNG = normal; if (gTwW > 0.0 && uZSkora.x > 0.5) normal = twNormalna(normal, -vViewPosition);` : `#include <normal_fragment_maps>
  if (uOczy3d > 0.5 && uZSkora.x > 0.5) {
    vec3 ppP = vTw * 900.0, pgP = vTw * vec3(300.0, 380.0, 300.0); // pory ~1 mm i ziarno (bruzdki) skóry ~3 mm
    float stP = (0.55 + 0.45 * strefaT(vTw)) * (1.0 - exp(-pow(abs(vTw.x) / 0.03, 2.0) - pow((vTw.y + 0.075) / 0.014, 2.0)));
    float hP = ((szumT(ppP) * 0.6 + szumT(ppP * 2.3 + 7.1) * 0.4) * 0.00012 * (1.0 - smoothstep(0.35, 0.9, length(fwidth(ppP))))
      + szumT(pgP + 3.7) * 0.0003 * (1.0 - smoothstep(0.6, 1.4, length(fwidth(pgP))))) * stP;
    vec2 dhP = vec2(dFdx(hP), dFdy(hP)); vec3 vSxP = dFdx(-vViewPosition), vSyP = dFdy(-vViewPosition);
    vec3 R1P = cross(vSyP, normal), R2P = cross(normal, vSxP); float fDetP = dot(vSxP, R1P);
    normal = normalize(abs(fDetP) * normal - sign(fDetP) * (dhP.x * R1P + dhP.y * R2P));
  }
#ifdef SKORA_4K
  { vec3 kx = dFdx(-vViewPosition), ky = dFdy(-vViewPosition), r1 = cross(ky, normal), r2 = cross(normal, kx), pX = dFdx(vTw), pY = dFdy(vTw), t1 = r1 * pX.x + r2 * pY.x, t2 = r1 * pX.y + r2 * pY.y, t3 = r1 * pX.z + r2 * pY.z; /* kopuła kropli z jej wzoru, nie z różnic pikseli — ostry błysk przy każdej odległości */
    if (gKrW > 0.0) normal = normalize(normal + (t1 * inversesqrt(dot(t1, t1) + 1e-20) * gKrD.x + t2 * inversesqrt(dot(t2, t2) + 1e-20) * gKrD.y + t3 * inversesqrt(dot(t3, t3) + 1e-20) * gKrD.z) * gKrW); }
#endif`)
      .replace("roughnessFactor = zPolysk(roughnessFactor);", "#ifdef SKORA_4K\n  roughnessFactor = mix(mix(roughnessFactor, mix(0.62, 0.47, gTwZ.b) * (1.0 + (0.5 - gTwN.b) * 0.25) /* sucha skóra: na nosie i czole miękki odblask, nie mokra kreska (pomiary skóry: szorstkość 0,45–0,6); pot i deszcz dodają połysk niżej */, gTwW), 0.86, gTwWl);\n#endif\n  roughnessFactor = zPolysk(roughnessFactor);\n#ifndef SKORA_4K\n  if (uOczy3d > 0.5) roughnessFactor *= 1.0 - 0.45 * strefaT(vTw);\n#endif\n  roughnessFactor *= 1.0 - 0.45 * uSkMokro; diffuseColor.rgb *= 1.0 - 0.08 * uSkMokro; // 2.1.20: mokra skóra w deszczu\n#ifdef SKORA_4K\n  roughnessFactor = mix(roughnessFactor, 0.06, gKrW); diffuseColor.rgb *= 1.0 - gKrC;\n#endif\n  if (uOczy3d > 0.5) roughnessFactor = mix(roughnessFactor, 0.12, zMenisk(vTw)); // G50: film łzowy na brzegu powieki — ostry, wilgotny blik")
      .replace("vec3 twarzKolor(vec3 alb){", GLSL_AO_TWARZY + "float strefaT(vec3 p){ float ax = abs(p.x); return clamp((smoothstep(0.0, 0.04, p.y) * smoothstep(0.075, 0.05, p.y) * smoothstep(0.06, 0.03, ax) + exp(-pow(ax / 0.008, 2.0) - pow((p.y + 0.02) / 0.022, 2.0)) + 0.7 * exp(-pow((ax - 0.045) / 0.014, 2.0) - pow((p.y + 0.03) / 0.01, 2.0)) + 2.0 * exp(-pow(ax / 0.015, 2.0) - pow((p.y + 0.0775) / 0.0045, 2.0))) * smoothstep(-0.01, 0.02, p.z), 0.0, 1.0); }\nvec3 twarzKolor(vec3 alb){");
  };
  mat.customProgramCacheKey = () => (mW ? "twarzModelu94lw" : "twarzModelu94") + (s4 ? "s4" : "");
  mat.userData.twarz = uni;
  if (!s4) oznaczTSL(mat, "twarz", uni); // P16: port WebGPU (portyPostaci.ts — ta sama funkcja twarzy w TSL)
  return mat;
}

const _gW = new THREE.Vector3();
/** 2.3.0 (pamięć nowego meczu, „Słaby”): gęsta fryzura (1–3 MB na osobę) leży na karcie tylko, dopóki ktoś ją ogląda. Podmieniał ją wyłącznie krok twarzy, a ten rusza przy rysowaniu głowy z bliska; z kamery TV tej głowy nie ma
 *  w kadrze, więc gęste włosy z rozgrzewki i ze zbliżeń zostawały do końca meczu (22 zawodników: ok. 28 MB od pierwszego gwizdka). Plan ogólny chowa włosy (pilkarzModel.ustawLod) i od razu oddaje gęste. Na planie średnim ciało
 *  jest już uproszczone, ale włosy nadal z kart: gęste od głowy wysokiej na 29 px (niżej różnicy nie widać), a schodzą poniżej 23 px. Siatkę zwalnia jak dotąd naKarcie.odlozGeste, czyli dopiero gdy nikt nie ma jej na głowie.
 *  „Słaby” (telefon z najmniejszą pamięcią): na planie średnim dopiero od 40 px, a kto od 3 s nie był w kadrze (stoi obok albo za kamerą, która pokazuje kogoś innego), oddaje gęstą fryzurę od razu, nie po zmianie planu.
 *  PRZEŁĄCZNIK PROFILU jak w porządkach karty (LUDZIE_POZA_KADREM): czas w ms, 0 — nigdy. W 4K osoba wracająca w kadr miałaby przez kilka klatek rzadsze włosy, dlatego domyślnie wyłączone. */
const GESTE_PLAN1: [number, number] = [29, 23], GESTE_PLAN1_SLABY: [number, number] = [40, 33], WLOSY_POZA_KADREM: Record<ProfilGrafiki, number> = { slaby: 3000, sredni: 0, wysoki: 0, ultra: 0 }; interface GesteGlowy { g: Map<THREE.Mesh, { t: number; oddaj: () => void }>; /** ostatni przegląd i ostatnie rysowanie */ t: number; r: number }
const PUSTE = (): void => undefined; /** Kto zszedł z boiska, skończył mecz albo został już tylko obrazem (człowiek upieczony, widz z bliska), nie może być trzymany przez własne włosy: materiał włosów pamięta ich siatkę, a te funkcje całą osobę. */
const odepnijWlosy = (w: THREE.Mesh): void => { w.onBeforeRender = PUSTE; for (const k of ["wlosyUkryte", "siatkiWlosow", "przygotujGestosc", "zapomnijWlosy"]) delete w.userData[k]; };
function gestoscZaPlanem(w: THREE.Mesh, glowa: THREE.Mesh, zywa: () => TwarzZywa | null, ustaw: (l: number) => void): void {
  const rzadka = w.geometry, trwa = () => !!(globalThis as { __mecz3dTrwa?: boolean }).__mecz3dTrwa; const prof = profilAktywny().profil, [odPx, doPx] = prof === "slaby" ? GESTE_PLAN1_SLABY : GESTE_PLAN1, poza = (globalThis as { __wlosyPozaKadrem?: number }).__wlosyPozaKadrem ?? WLOSY_POZA_KADREM[prof]; let nr = 0; w.userData.wlosyUkryte = () => { if (trwa()) ustaw(0); };
  w.onBeforeRender = (r, s, c) => { const z = zywa(); if (!z || !trwa()) return; const geste = ((w.userData.geoPrzedCzapka as THREE.BufferGeometry | undefined) ?? w.geometry) !== rzadka;
    if (poza > 0) { const t = performance.now(), K = (s.userData.gesteGlowy ??= { g: new Map(), t, r: t }) as GesteGlowy; if (t - K.r > 1500) for (const q of K.g.values()) q.t = t; /* gra stała: czas poza kadrem nie biegnie */ K.r = t; if (geste || z.lod > 0) K.g.set(w, { t, oddaj: () => ustaw(0) }); if (t - K.t > 500) { K.t = t; for (const [m, q] of K.g) if (t - q.t > poza) { K.g.delete(m); q.oddaj(); } } }
    if (glowa.visible) { if (!geste && z.lod > 0) ustaw(z.lod); return; } // znów z bliska: rządzi krok twarzy
    if (z.lod > 0 || nr++ % 8) return; const k = c as THREE.PerspectiveCamera, px = pikseleGlowy(_gW.setFromMatrixPosition(w.matrixWorld).distanceTo(c.position), k.isPerspectiveCamera ? k.fov / Math.max(0.01, k.zoom) : 30, r.domElement.height || 800);
    if (px >= (geste ? doPx : odPx) !== geste) ustaw(geste ? 0 : 1); };
}

/**
 * Ustawia twarz modelu (obiekt z stworzModel: model.g albo rig.korzen) według osoby.
 * Zwraca uchwyt do mimiki albo null, gdy model nie ma morfów twarzy.
 */
export function ustawTwarz(obiekt: THREE.Object3D | { g: THREE.Object3D } | { korzen: THREE.Object3D }, osoba: OsobaTwarzy, emocja?: EmocjaTwarzy): TwarzModelu | null {
  const root: THREE.Object3D = (obiekt as { g?: THREE.Object3D }).g ?? (obiekt as { korzen?: THREE.Object3D }).korzen ?? (obiekt as THREE.Object3D);
  let p = wyrazistaTwarz(parametryTwarzy({ ...uzupelnijOsobe(osoba), nastroj: 0 }), twarzZmierzona(osoba)); p = zMaszynka(p); // ta sama osoba co na portrecie (imię, wiek, kraj z rejestru portretów)
  const glowy: THREE.Mesh[] = [];
  const nowe: THREE.Material[] = [];
  let mapaLod: ReturnType<typeof mapaTwarzyOsoby> | null = null;
  root.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh || !m.morphTargetDictionary) return;
    if (m.morphTargetDictionary.nos_dl == null) return;
    const geo = m.geometry;
    const nazwa = (m.material as THREE.Material).name;
    // siatki bez danych twarzy (koszulka, buty…): zerowe morfy usuwamy raz (geometria wspólna dla klonów) — tańszy shader
    const ma = geo.morphAttributes.position;
    if (ma && !oczyszczone.has(geo)) {
      oczyszczone.add(geo);
      const pusta = ma.every((a) => { const arr = a.array as Float32Array; for (let i = 0; i < arr.length; i += 7) if (arr[i] !== 0) return false; return true; });
      if (pusta) { geo.morphAttributes = {}; }
    }
    if (!geo.morphAttributes.position) { m.morphTargetInfluences = undefined; m.morphTargetDictionary = undefined; return; }
    glowy.push(m);
    void nazwa;
  });
  if (!glowy.length) return null;
  // kolory: skóra (materiał „Skora” — jeden na postać) i włosy
  // materiał skóry ma teksturę MakeHuman (twarz ≈ BAZA_TWARZY) — kolor materiału jest MNOŻNIKIEM tekstury, nie kolorem skóry
  // (wcześniej kolor skóry × tekstura = skóra ciemna i pomarańczowo-czerwona, inna niż na portrecie)
  const skoraKol = mnoznikSkory(p);
  const lysy = lysyModel(p);
  // część rozpoznawana po userData.czesc (pilkarzModel.ts — materiały są tam podmieniane, nazwy z glb giną)
  const czesc = (m: THREE.Mesh) => (m.userData.czesc as string | undefined) ?? (m.material as THREE.Material).name;
  let matSkory: THREE.Material | null = null;
  const skoraM = glowy.find((m) => czesc(m) === "Skora") ?? glowy.find((m) => czesc(m) !== "Wlosy");
  const czapka = glowy.find((m) => m !== skoraM && czesc(m) === "Wlosy");
  const krajC = czapka ? krajCzapki(czapka.geometry) : undefined;
  const objetosc = !lysy && [2, 4, 5, 6, 7].includes(p.fryzura % 10) && p.lysina < 0.3;
  // skóra pod włosami bez tekstury (czapka, łysina) — jasność jak czoło z teksturą (pomiar zrzutów: przy 0,93 czapka była o ~40% jaśniejsza
  // od twarzy — jasny „kask” nad czołem łysych i krótko ostrzyżonych)
  // Sesja 5 (agent F, skóra w zbliżeniu „prawie biała”): albedo skóry 4K w granicach fizycznych. Karnacja z palety portretu
  // (#f6d6b8 — rysunek) ÷ BAZA_TWARZY × tekstura MakeHuman dawała u jasnych karnacji albedo czerwieni ~0,87–0,9 (skóra żywa:
  // ≤ ~0,6–0,65 przy 650 nm) — w świetle meczu ACES ściskał twarz do bieli bez cieni i porów. Mnożnik skalowany tak, by kanał
  // maks. tekstury twarzy × mnożnik × skoraJednolita (×1,03) ≤ ALBEDO_SKORY_MAKS; ten sam mnożnik idzie na dłonie, przedramiona
  // i (ujednolicSkore) łydki i dekolt — jedna skóra. Ciemne i średnie karnacje bez zmian. Tylko postać 4K (stary model — bez zmian).
  let fAlb = 1;
  if (skoraM?.geometry.userData.postac4k) { const mm0 = skoraM.material as THREE.MeshStandardMaterial, tw = mm0?.map ? sredniaTekstury(skoraM.geometry, mm0.map, PAS_TWARZY_4K) : null;
    if (tw) { const opal = p.opalenizna > 0 ? kolorSkory3D(p).r / Math.max(1e-4, kolorSkory3D({ ...p, opalenizna: 0 }).r) : 1 /* granica liczona dla skóry bez opalenizny — inaczej każda jasna karnacja wracała do tej samej jasności i opalenizny z kreatora nie było widać */, a = (Math.max(skoraKol.r * tw.r, skoraKol.g * tw.g, skoraKol.b * tw.b) * 1.03) / opal; if (a > ALBEDO_SKORY_MAKS) { fAlb = ALBEDO_SKORY_MAKS / a; skoraKol.multiplyScalar(fAlb); } } }
  const skoraPlaska = kolorSkory3D(p).multiplyScalar(0.6);
  { const l = skoraPlaska.r * 0.3 + skoraPlaska.g * 0.55 + skoraPlaska.b * 0.15, k = l > 0.12 ? 1.3 : 1.05; // nasycenie jak skóra twarzy (shader: mnożnik 1,38)
    skoraPlaska.setRGB(Math.max(0, l + (skoraPlaska.r - l) * k), Math.max(0, l + (skoraPlaska.g - l) * k), Math.max(0, l + (skoraPlaska.b - l) * k)); }
  // łatka 1.6 (jedna skóra): odcień płaskiej karnacji (styk z czapką, łysina, skóra pod włosami) = odcień skóry ciała (średnia
  // tekstury nóg po tej samej funkcji skóry — pomiar: czoło po shaderze twarzy ma ten odcień, a tekstura czoła jest czerwieńsza);
  // jasność zostaje (dopasowana pomiarem zrzutów — brwi i pas nad okiem liczą się od niej). Wcześniej u jasnych karnacji: blady,
  // sinawy pas nad czołem i dekolt.
  { const mm0 = skoraM?.material as THREE.MeshStandardMaterial | undefined, sr = mm0?.map ? sredniaTekstury(skoraM!.geometry, mm0.map, PAS_NOGI) : null;
    if (sr) { const l0 = jasnoscKarnacji(skoraPlaska), c = skoraJednolitaCPU(skoraKol.clone().multiply(sr), l0), l1 = jasnoscKarnacji(c); if (l1 > 1e-4) skoraPlaska.copy(c.multiplyScalar(l0 / l1)); } }
  skoraPlaska.multiplyScalar(fAlb); // ta sama granica albedo dla płaskiej karnacji (skóra głowy pod farbą włosów, łysina)
  const zu = uniformyZywe(p); // twarz żywa: wspólne uniformy skóry i czapki włosów
  if (skoraM) {
    zalepOczodoly(skoraM.geometry);
    const mm = skoraM.material as THREE.MeshStandardMaterial;
    if (!mm.userData.twarz) { if ("color" in mm) mm.color.copy(skoraKol); /* dłonie/przedramiona tej postaci */ const nm = przygotujMaterial(mm, p, objetosc || (!!skoraM.geometry.userData.postac4k && maKartyWScenie(p)) ? 1.25 : 1, krajC, skoraPlaska, zu, !!skoraM.geometry.userData.postac4k) as THREE.MeshStandardMaterial; nm.color.copy(skoraKol); nowe.push(nm); skoraM.material = nm; matSkory = nm; }
    else { mm.color.copy(skoraKol); matSkory = mm; }
  }
  // pozostałe części w materiale skóry (dłonie, przedramiona, nogi przy opuszczonych getrach) — ta sama karnacja
  root.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || m === skoraM) return; const c = czesc(m); if (c === "Dlonie" || c === "Przedramie" || c === "SkoraLod") { const mm = m.material as THREE.MeshStandardMaterial; if (mm.map && "color" in mm) mm.color.copy(skoraKol); } });
  // tatuaże (dane realnych osób: ParametryTwarzy.tatuaze) — generowane wzory na skórze przedramion (tatuaze3d.ts; bez nowych atrybutów — iOS)
  if ((p.tatuaze ?? 0) > 0) root.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh || czesc(m) !== "Przedramie") return;
    const mm = m.material as THREE.MeshStandardMaterial; if (!mm.map || mm.userData?.tatuaze) return; // długi rękaw / termo — bez skóry
    const cw = cechyWygladu(osoba.dna); const nm = materialZTatuazami(mm, m.geometry, p.tatuaze ?? 0, p.tatuazZiarno ?? dnaTwarzy(osoba), p.tatuazBlakniecie ?? 0, cw.tatuazMotyw, cw.tatuazWielkosc); if (nm) { nowe.push(nm); m.material = nm; }
  });
  // „czapka” włosów modelu: ta sama farba co na skórze (linia włosów, zakola, łysina, siwienie) — bez poszarpanej krawędzi siatki.
  // Krótkie fryzury i łysi: czapka przy czaszce, włosy malowane wg linii włosów; dłuższe (objętość): czapka cała we włosach.
  for (const m of glowy) {
    if (m === skoraM || czesc(m) !== "Wlosy") continue;
    const src = (matSkory ?? m.material) as THREE.MeshStandardMaterial;
    // 2.1.20 (E2): w postaci 4K czapka to skóra głowy (te same UV atlasu MakeHuman, pod nią nie ma drugiej skóry) — ten sam materiał
    // co skóra (tekstura, pory) i ta sama farba włosów: poza linią włosów zwykła skóra, bez płaskich łat; dawny model — bez tekstury
    const g4k = !!m.geometry.userData.postac4k;
    const baza = klonMaterialu(src) as THREE.MeshStandardMaterial; if (!g4k) baza.map = null; baza.onBeforeCompile = () => undefined; // dawny model: UV czapki inne niż skóry
    const nm = przygotujMaterial(baza, p, g4k ? (objetosc ? 1.25 : 1) : objetosc ? 2 : 1, g4k ? krajC : undefined, g4k ? skoraPlaska : undefined, zu, g4k) as THREE.MeshStandardMaterial; baza.dispose();
    if (g4k) nm.color.copy(skoraKol); else { nm.color.copy(skoraPlaska); if ("roughness" in nm) { nm.roughness = 0.8; nm.metalness = 0; } }
    nowe.push(nm); m.material = nm;
    // 2.1.20 (E2): w postaci 4K pod czapką jest pełna skóra głowy z tą samą farbą włosów — czapka zbędna; widoczny był tylko
    // pierścień jej brzegu (cienki szew przez czoło) i łaty na skroniach, gdzie przebijała przez skórę. Geometria zostaje dla kart.
    m.visible = !g4k;
    if (m.userData.czapkaOryg) m.geometry = m.userData.czapkaOryg as THREE.BufferGeometry;
  }
  // skóra całego ciała jak twarz (łatka 1.6): przedramiona, dłonie, łydka nad getrem, dekolt — ta sama funkcja i jasność karnacji
  if (skoraM) { const sk = stanSkory(root); sk.jas.value = jasnoscKarnacji(skoraPlaska); sk.los.value = p.ziarno; sk.wiek.value = p.wiek; ujednolicSkore(root); }
  let foto = false; try { foto = nalozWizerunekNaModel(root, osoba); } catch { foto = false; } // zdjęcie z generatora wizerunku (src/ui/wizerunek)
  // okulary — jak na portrecie (trener, prezes, dziennikarz…): przyczepione do kości głowy, w miejscu oczu modelu
  // fryzura z kart włosów (wlosy/karty.ts — ta sama co na portrecie, LOD sceny) przy kości głowy; krótkie — malowane na czapce
  root.getObjectByName("wlosyKarty")?.removeFromParent(); // ponowne ustawienie twarzy tego modelu — bez podwójnej fryzury
  // morfy tożsamości
  const baza: Record<string, number> = {};
  for (const n of MORFY_MODELU) baza[n] = p.morfy[n] ?? 0;
  // 2.1.20: postać 4K — wszystkie morfy tożsamości portretu (nos, oczy, brwi, czoło, uszy, usta, szyja, wiek, płeć…), jedna twarz z DNA
  const slownik = glowy[0].morphTargetDictionary ?? {};
  if (slownik.oczy_wiel != null) for (const n of Object.keys(slownik)) if (!/^(e_|c_)/.test(n) && n !== "lysy" && n !== "grzywka") baza[n] = p.morfy[n] ?? 0;
  // 2.1.20 (E2, twarz wg N10 — bryła): morf „rzezba” modelu 4K (generuj.py: łuk brwiowy, kości policzkowe, zapadnięcie policzka,
  // kąt żuchwy). Waga z DNA (kości policzkowe osoby), dorośli mężczyźni ~1, kobiety ~0,35, dzieci słabiej — deterministycznie
  if (slownik.rzezba != null) {
    const dor = Math.max(0, Math.min(1, (p.wiek - 13) / 9)), kp = Math.max(0, Math.min(1, ((p.morfy.kosci_pol ?? 0) + 0.5) / 1.4));
    baza[KOREKTA] = 1; baza[RZESY_KR] = p.plec === "M" ? 1 : p.dziecko ? 0.7 : 0.2; baza.rzezba = (p.plec === "M" ? 0.42 : 0.18) /* było 1 / 0,35 — dopóki światło nie szło za kształtem, rzeźby prawie nie było widać */ * (0.75 + 0.5 * kp) * (0.25 + 0.75 * dor) * (p.dziecko ? 1 - silaDziecka(p.dziecko) : 1);
  }
  if (skoraM && slownik[OKO] != null) baza[OKO] = zapasOka(skoraM, (n) => baza[n] ?? 0); // gałka nie przebija skóry wokół oka przy żadnym kształcie oczu
  let kosz4k: THREE.Mesh | undefined; if (skoraM?.geometry.userData.postac4k) root.traverse((o) => { const m = o as THREE.Mesh; if (!kosz4k && m.isMesh && czesc(m) === "Koszulka") kosz4k = m; });
  const g4k = skoraM?.geometry.userData.postac4k ? glowaKart4k(skoraM, czapka, kosz4k, wagiTozsamosci(skoraM, baza)) : null; /* grafika 4K: zawsze czaszka z kształtem osoby — na spoczynkowej karty czubka chowały się pod wyższą głową („łysy krąg” na czubku) */ // 2.1.20: karty na czaszce postaci 4K; agent F: pod opaską — czaszka po morfach tożsamości (ta sama co pas opaski, wyglad3d2110.opaskaDopasowana)
  if (g4k?.obrysUcha) for (const m of glowy) { const mt = Array.isArray(m.material) ? m.material[0] : m.material, U = (mt?.userData.twarz as { uUchoT?: { value: THREE.Vector4 } } | undefined)?.uUchoT; if (U) U.value.set(g4k.obrysUcha[0], g4k.obrysUcha[1], g4k.obrysUcha[2] + 0.0045, g4k.obrysUcha[3] + 0.0045); } // włosy malowane też od ok. 5 mm nad uchem tej osoby
  const kartyW = !foto ? siatkaWlosowModelu(p, kolorWlosow3D(p), g4k) : null;
  // 2.3.0 (pamięć): funkcje żyjące razem z twarzą nie trzymają kopii głowy (`g4k`, 0,6 MB na osobę — w meczu ok. 190 kopii, 110 MB). Gęstsze karty liczą ją jeszcze raz, z tych samych danych.
  const maGlowe4k = !!g4k, geoSkory = skoraM?.geometry, geoKosz = kosz4k?.geometry, wagiGlowy = maGlowe4k ? wagiTozsamosci(skoraM!, baza) : undefined;
  const glowaZnow = maGlowe4k ? zKrokami(() => glowaKart4k({ geometry: geoSkory } as THREE.Mesh, undefined, geoKosz && ({ geometry: geoKosz } as THREE.Mesh), wagiGlowy), async () => (await glowaKart4kKroki({ geometry: geoSkory } as THREE.Mesh, undefined, geoKosz && ({ geometry: geoKosz } as THREE.Mesh), wagiGlowy))) : null;
  // 2.1.27 (tożsamość, koordynator: ta sama osoba nie może być z daleka łysa): długie włosy i dredy — karty także na planie ogólnym
  // (LOD 2, pilkarzModel.ustawLod); krótkie fryzury z daleka malowane na bryle planu (kolorujLod) jak dotąd. Ta sama, współdzielona geometria kart.
  // koszt (zrzuty.mjs --koszt-kart, profil słaby, 22 postaci na LOD 2): +10% wywołań i czasu rysowania — karty na LOD 2 tylko na mocnych
  // profilach (pełny materiał skóry); słaby (Lambert, lekka) — malowana fryzura z obrysem długich włosów i połyskiem (kolorujLod)
  const lekkaPostac = (skoraM?.material as THREE.Material | undefined)?.type === "MeshLambertMaterial";
  if (kartyW && p.dlugosc >= DLUGIE_WLOSY_DALEKO && !lekkaPostac) kartyW.userData.dalekoTez = true;
  { // dalsze plany: barwa twarzy z małej mapy tej osoby zamiast kolorów rzadkich wierzchołków (mapa powstaje przy pierwszym rysowaniu; do tego czasu i bez WebGL — kolory z kolorujLod)
    const uT = (matSkory as THREE.Material | null)?.userData.twarz as { uTwG?: { value: number }; uLiniaW?: { value: number } } | undefined, lody: THREE.Mesh[] = [], bryly: THREE.Mesh[] = []; let oczy: THREE.Mesh | null = null;
    root.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const c = czesc(m); if (c === "SkoraLod" && (m.material as THREE.Material).userData.skoraLodU) lody.push(m); else if (c === "StrojLod") bryly.push(m); else if (c === "Oczy") oczy ??= m; });
    if (skoraM && uT?.uTwG && lody.length) { const m0 = skoraM as THREE.Object3D, krotka = jestKrotka(p.fryzura3d) || !p.fryzura3d;
      mapaLod = mapaTwarzyOsoby({ skora: skoraM, oczy, gotowa: () => uT.uTwG!.value > 0.5 && (uT.uLiniaW?.value ?? 1) > 0.5, U: lody.map((m) => (m.material as THREE.Material).userData.skoraLodU as MapaTwarzyLod), lekka: !/^(ultra|wysoki)$/.test(profilAktywny().profil), kacik: 0.0027 + 0.001 * Math.max(-0.6, Math.min(0.9, p.morfy.usta_kaciki ?? 0)), po: async () => { const zK = (globalThis as { __zKarty?: (o: THREE.Object3D[], co?: RegExp) => Promise<() => void> }).__zKarty; if (krotka) await zK?.(bryly, /^position$/); const oddajB = krotka ? await zK?.(bryly, /^(normal|_czesc)$/) : undefined; // krótkie włosy: linię i boki daje mapa, a kanciasta bryła włosów planu chowa się w czaszce (jej brzeg wyglądał jak czapka)
        if (krotka) for (const m of bryly) { const g = m.geometry, P = g.getAttribute("position") as THREE.BufferAttribute, N = g.getAttribute("normal"), C = g.getAttribute("_czesc"); if (!C || !N || [P, N, C].some((a) => (a as unknown as { _t?: unknown })._t === null)) continue; for (let i = 0; i < P.count; i++) if (Math.round(C.getX(i)) === 9) P.setXYZ(i, P.getX(i) - N.getX(i) * 0.02, P.getY(i) - N.getY(i) * 0.02, P.getZ(i) - N.getZ(i) * 0.02); P.needsUpdate = true; }
        oddajB?.(); if (krotka) for (let o: THREE.Object3D | null = m0; o; o = o.parent) (o.userData.poMapieTwarzy as (() => void) | undefined)?.(); /* dziecko z eskorty: własne siatki dalszych planów (dzieckoLod) */ } });
      for (const m of lody) { const b = new THREE.Mesh(BUDZIK.geo, BUDZIK.mat); b.name = "krokMapyTwarzy"; b.userData.lod = m.userData.lod; b.frustumCulled = false; b.renderOrder = -60; b.raycast = () => undefined; b.userData.pomocniczy = true; b.onBeforeRender = (r) => { if (mapaLod?.krok(r)) queueMicrotask(() => b.removeFromParent()); }; m.add(b); } } }
  kolorujLod(root, p, kolorWlosow3D(p), skoraPlaska, lysy); // 2.1.20: poziomy LOD 1/2 — linia włosów i oczy osoby w kolorach wierzchołków
  if (kartyW && przyczepDoGlowy(root, skoraM, kartyW, DOPAS_S, DOPAS_T)) { nowe.push(kartyW.material as THREE.Material); const rd = kartyW.getObjectByName("wlosyRdzen") as THREE.Mesh | undefined; if (rd) nowe.push(rd.material as THREE.Material); } // + rdzeń długiej fryzury (wlosyModelu)
  if (p.okulary > 0 && !foto) {
    const glowa = root.getObjectByName("head");
    if (glowa) {
      const ok = zbudujOkulary(p.okulary); (ok.userData.mat as THREE.MeshStandardMaterial).color.setRGB(p.kolorOkularow[0], p.kolorOkularow[1], p.kolorOkularow[2]);
      ok.scale.setScalar(1 / DOPAS_S); ok.position.set(0, -0.0052, 0.03).divideScalar(DOPAS_S).add(DOPAS_T);
      // położenie w układzie kości głowy z macierzy wiązania skóry (poza spoczynkowa siatki), a nie z bieżącej pozy: skale kości
      // (długość tułowia i wielkość głowy z budowy ciała — sylwetka3d.ts) przesuwają głowę, a okulary mają zostać na oczach
      const sm = skoraM as THREE.SkinnedMesh | undefined, ik = sm?.isSkinnedMesh ? sm.skeleton.bones.indexOf(glowa as THREE.Bone) : -1;
      if (sm && ik >= 0) { ok.updateMatrix(); glowa.add(ok); sm.skeleton.boneInverses[ik].clone().multiply(sm.bindMatrix).multiply(ok.matrix).decompose(ok.position, ok.quaternion, ok.scale); }
      else { root.add(ok); root.updateWorldMatrix(true, true); glowa.attach(ok); /* 2.2.0: razem z rodzicami — twarz doczytana między ruchem postaci a klatką przypinała włosy do starego miejsca (odlatywały nad głowę) */ }
      ok.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m && !nowe.includes(m)) nowe.push(m); });
    }
  }
  oczyPostaci4k(root, p, nowe, zu);
  const ustaw = (w: Record<string, number>) => {
    if (w.e_mrugL != null && baza[POWIEKI]) w[POWIEKI] = baza[POWIEKI] * (1 - Math.min(1, Math.max(w.e_mrugL, w.e_mrugP ?? 0))); // mrugnięcie zamyka oko do końca także przy szerzej otwartych powiekach
    for (const m of glowy) { const d = m.morphTargetDictionary!, inf = m.morphTargetInfluences!; for (const [k, v] of Object.entries(w)) { const i = d[k]; if (i != null) inf[i] = v; } }
  };
  baza.grzywka = 0; // morf „grzywka” (podniesienie włosów) — po naprawie modelu niepotrzebny
  // skorupa włosów przy czaszce: łysi, ogoleni i krótko ostrzyżeni; objętość tylko dla dłuższych fryzur (jak grubość włosów portretu)
  baza.lysy = g4k ? (kartyW ? 0.92 : 1) /* 2.1.20 (E2): postać 4K — czapka przy czaszce (objętość dają karty, krótkie są malowane): bez stopnia „kasku” na czole i skroniach */ : kartyW ? 0.7 /* czapka przy czaszce — objętość dają karty */ : lysy || p.fryzura === 3 ? 1 : p.fryzura === 1 ? 0.9 : p.fryzura === 0 ? 0.7 : p.fryzura === 2 || p.fryzura === 7 ? Math.max(0.3, 0.6 - p.dlugosc * 0.12) : 0.25;
  ustaw(baza); { const U = skoraM ? NORMALNE_MATERIALU.get(skoraM.material as THREE.Material) : undefined; if (skoraM && U && skoraM.geometry.userData.postac4k && !(globalThis as { __pieczeLekko?: boolean }).__pieczeLekko) wpiszNormalne(skoraM, U); } // światło na twarzy z kształtu tej osoby
  { const kg = skoraM?.geometry.userData.postac4k ? root.getObjectByName("head") : undefined; if (kg && skoraM) dopasujGlowe(kg, skoraM, wagiTozsamosci(skoraM, baza)); } // grafika 4K: wielkość głowy w ludzkich granicach
  // twarz żywa: LOD, oczy (mruganie, wzrok), emocje meczowe na skórze — twarzMeczu/twarzZywa.ts
  // zbliżenie (LOD 2): karty włosów w gęstości portretu (rzadkie karty sceny z bliska wyglądają jak kolce); plan średni/ogólny — rzadkie
  // 2.1.20 (sesja 5): postać 4K — plan średni (radość, zmiana, ławka) w gęstości 0,6 zamiast rzadkich kart planu ogólnego („makaron”)
  const gestosc = (l: number) => (l === 2 ? 1 : maGlowe4k && l === 1 ? LOD_SREDNI_4K : LOD_SCENY);
  let czekaLod: number | null = null; // gęstsze karty liczą się kilkadziesiąt ms — najwyżej jedna osoba na ok. 40 ms (zbliżenie grupy nie zacina obrazu); gotowe od razu
  const wlosyLod = () => { if (czekaLod == null || !kartyW) return; const t = performance.now(); if (t - OST_WLOSY.t < 40 && !geometriaGotowa(p, gestosc(czekaLod), glowaZnow)) return; const l = czekaLod; czekaLod = null; if (!geometriaGotowa(p, gestosc(l), glowaZnow)) OST_WLOSY.t = t + 1; podmienWlosy(l); };
  const wlosyG = new Map<number, THREE.BufferGeometry | null>(), wlosyCzeka = new Set<number>(); let planW = 1; if (kartyW) wlosyG.set(LOD_SCENY, kartyW.geometry);
  /** fryzura pokazywana teraz (bez skrócenia pod czapką) */ let pokazana: THREE.BufferGeometry | null = kartyW?.geometry ?? null; /** pod czapką jedna kopia na gęstość: nowa przy każdej zmianie planu zostawała na karcie, a jej wspólne tablice znikały razem ze starą */
  const podCzapka = (g: THREE.BufferGeometry, f: (g: THREE.BufferGeometry) => THREE.BufferGeometry): THREE.BufferGeometry => { const u = g.userData as { podF?: unknown; podG?: THREE.BufferGeometry }; if (u.podF !== f || !u.podG) { u.podF = f; u.podG = f(g); } return u.podG; };
  const podmienWlosy: (l: number) => void = kartyW ? zKrokami((l: number) => { planW = l; const q = gestosc(l); if (wlosyG.get(q)?.userData.oddana) wlosyG.delete(q);
    if (!wlosyG.has(q)) { if (wTleMeczu()) { if (!wlosyCzeka.has(q)) { wlosyCzeka.add(q); void poKolei(() => geometriaWlosowKroki(p, q, glowaZnow), true).then((w0) => { const w = lzejszaGeometria(w0, true); wlosyG.set(q, w); if (gestosc(planW) === q) podmienWlosy(planW); else if (w && q !== LOD_SCENY) odlozGeste(w, () => { for (const [n, x] of wlosyG) if (x === w) wlosyG.delete(n); }); /* kamera odjechała, zanim się policzyły: nie czekają w pamięci do końca meczu */ }, () => undefined).finally(() => wlosyCzeka.delete(q)); } return; } wlosyG.set(q, lzejszaGeometria(geometriaWlosow(p, q, glowaZnow), true)); }
    let g: THREE.BufferGeometry | null = wlosyG.get(q) ?? null; if (g && pokazana !== g) { if (pokazana && pokazana !== wlosyG.get(LOD_SCENY)) { const stara = pokazana; queueMicrotask(() => odlozGeste(stara, () => { for (const [n, x] of wlosyG) if (x === stara) wlosyG.delete(n); })); } if (g !== wlosyG.get(LOD_SCENY)) wezGeste(g); const uP = pokazana?.userData as { podF?: unknown; podG?: THREE.BufferGeometry } | undefined, podT = kartyW.userData.podCzapke; if (uP && podT && !uP.podG && kartyW.geometry !== pokazana) { uP.podF = podT; uP.podG = kartyW.geometry; } /* kopia zrobiona przy zakładaniu czapki */ pokazana = g; }
    // sesja 5 (25.12): czapka zimowa założona (ubior3d.czapkaZimowa3d) — nowa gęstość kart też pod dzianiną (dawniej zbliżenie podmieniało
    // kopię spod czapki na pełną fryzurę: dredy i kosmyki przebijały czapkę z bliska); oryginał nowej gęstości zostaje do zdjęcia czapki
    const podCz = kartyW.userData.podCzapke as ((g: THREE.BufferGeometry) => THREE.BufferGeometry) | undefined;
    if (g && podCz) { kartyW.userData.geoPrzedCzapka = g; g = podCzapka(g, podCz); }
    if (g) { kartyW.geometry = g; const rd = kartyW.getObjectByName("wlosyRdzen") as THREE.Mesh | undefined; if (rd) rd.geometry = g; } }, async (l: number) => { planW = l; if (pora()) await oddechKroku(); const q = gestosc(l); if (pora()) await oddechKroku(); if (wlosyG.get(q)?.userData.oddana) wlosyG.delete(q);
    if (pora()) await oddechKroku(); if (!wlosyG.has(q)) { if (pora()) await oddechKroku(); if (wTleMeczu()) { if (pora()) await oddechKroku(); if (!wlosyCzeka.has(q)) { if (pora()) await oddechKroku(); wlosyCzeka.add(q); if (pora()) await oddechKroku(); void poKolei(() => geometriaWlosowKroki(p, q, glowaZnow), true).then((w0) => { const w = lzejszaGeometria(w0, true); wlosyG.set(q, w); if (gestosc(planW) === q) podmienWlosy(planW); else if (w && q !== LOD_SCENY) odlozGeste(w, () => { for (const [n, x] of wlosyG) if (x === w) wlosyG.delete(n); }); /* kamera odjechała, zanim się policzyły: nie czekają w pamięci do końca meczu */ }, () => undefined).finally(() => wlosyCzeka.delete(q)); } if (pora()) await oddechKroku(); return; } if (pora()) await oddechKroku(); wlosyG.set(q, lzejszaGeometria((await geometriaWlosowKroki(p, q, glowaZnow)), true)); }
    if (pora()) await oddechKroku(); let g: THREE.BufferGeometry | null = wlosyG.get(q) ?? null; if (pora()) await oddechKroku(); if (g && pokazana !== g) { if (pora()) await oddechKroku(); if (pokazana && pokazana !== wlosyG.get(LOD_SCENY)) { if (pora()) await oddechKroku(); const stara = pokazana; if (pora()) await oddechKroku(); queueMicrotask(() => odlozGeste(stara, () => { for (const [n, x] of wlosyG) if (x === stara) wlosyG.delete(n); })); } if (pora()) await oddechKroku(); if (g !== wlosyG.get(LOD_SCENY)) wezGeste(g); if (pora()) await oddechKroku(); const uP = pokazana?.userData as { podF?: unknown; podG?: THREE.BufferGeometry } | undefined, podT = kartyW.userData.podCzapke; if (pora()) await oddechKroku(); if (uP && podT && !uP.podG && kartyW.geometry !== pokazana) { if (pora()) await oddechKroku(); uP.podF = podT; if (pora()) await oddechKroku(); uP.podG = kartyW.geometry; } /* kopia zrobiona przy zakładaniu czapki */ if (pora()) await oddechKroku(); pokazana = g; }
    // sesja 5 (25.12): czapka zimowa założona (ubior3d.czapkaZimowa3d) — nowa gęstość kart też pod dzianiną (dawniej zbliżenie podmieniało
    // kopię spod czapki na pełną fryzurę: dredy i kosmyki przebijały czapkę z bliska); oryginał nowej gęstości zostaje do zdjęcia czapki
    if (pora()) await oddechKroku(); const podCz = kartyW.userData.podCzapke as ((g: THREE.BufferGeometry) => THREE.BufferGeometry) | undefined;
    if (pora()) await oddechKroku(); if (g && podCz) { if (pora()) await oddechKroku(); kartyW.userData.geoPrzedCzapka = g; if (pora()) await oddechKroku(); g = podCzapka(g, podCz); }
    if (pora()) await oddechKroku(); if (g) { if (pora()) await oddechKroku(); kartyW.geometry = g; if (pora()) await oddechKroku(); const rd = kartyW.getObjectByName("wlosyRdzen") as THREE.Mesh | undefined; if (pora()) await oddechKroku(); if (rd) rd.geometry = g; } }) : () => undefined;
  const naLod = kartyW ? (l: number, poprz: number) => { if (gestosc(l) !== gestosc(poprz)) czekaLod = l; } : undefined;
  if (kartyW) gestoscZaPlanem(kartyW, glowy[0], () => zywa, (l) => { czekaLod = null; podmienWlosy(l); });
  if (kartyW) { kartyW.userData.zapomnijWlosy = () => { wlosyG.clear(); odepnijWlosy(kartyW); }; /* kto zszedł, oddaje z karty wszystkie gęstości włosów, nie tylko tę, którą ma na głowie */ kartyW.userData.siatkiWlosow = () => [...wlosyG.values()]; }
  if (kartyW) kartyW.userData.przygotujGestosc = zKrokami((l: number) => { if (!wlosyG.has(gestosc(l)) || wlosyG.get(gestosc(l))?.userData.oddana) wlosyG.set(gestosc(l), lzejszaGeometria(geometriaWlosow(p, gestosc(l), glowaZnow), true)); }, async (l: number) => { if (!wlosyG.has(gestosc(l)) || wlosyG.get(gestosc(l))?.userData.oddana) wlosyG.set(gestosc(l), lzejszaGeometria((await geometriaWlosowKroki(p, gestosc(l), glowaZnow)), true)); });
  const zywa = skoraM && matSkory ? twarzZywa({ p, skora: skoraM, baza, ustaw, uni: zu, S: DOPAS_S, T: DOPAS_T, naLod, potCiala: stanSkory(root).pot }) : null;
  if (zywa && emocja) zywa.emocja = emocja;
  // mimika w czasie
  let cel = morfyMimiki(p.mimika, emocja ?? {}), akt: Record<string, number> = { ...cel }, tempo = 6;
  let doMrug = 1 + Math.random() * 3, mrug = 0, ost = performance.now();
  let mowa: Record<string, number> | null = null; const kG = root.getObjectByName("head"), ruchW = kartyW && kG ? ruchWlosow(kartyW, kG) : null;
  const krok = (r?: THREE.WebGLRenderer, s?: THREE.Object3D, c?: THREE.Camera) => {
    const t = performance.now(), dt = Math.min(0.1, (t - ost) / 1000); ost = t;
    if (zywa && r && c) { const l = zywa.sprawdzLod(r, c); wlosyLod(); if (l === 0) return; } // plan ogólny: bez mimiki (twarzZywa)
    const eP = zywa?.krokPrzebiegu(dt); if (eP) cel = morfyMimiki(p.mimika, eP); // E5: przebieg emocji w czasie (twarzMeczu/przebiegEmocji — narastanie, szczyt, wygaszenie)
    const a = 1 - Math.exp(-tempo * dt);
    for (const k of MIMIKA_PELNA) akt[k] = (akt[k] ?? 0) + ((cel[k] ?? 0) - (akt[k] ?? 0)) * a;
    if (!zywa || !r) { doMrug -= dt; if (doMrug <= 0) { mrug = 0.16; doMrug = (60 / p.mimika.mruganie) * (0.5 + Math.random()); } }
    const m = mrug > 0 ? Math.sin((1 - mrug / 0.16) * Math.PI) : 0; mrug = Math.max(0, mrug - dt);
    const w: Record<string, number> = {};
    for (const k of MIMIKA_PELNA) w[k] = akt[k] ?? 0;
    w.e_mrugL = Math.max(w.e_mrugL, m); w.e_mrugP = Math.max(w.e_mrugP, m);
    if (mowa) for (const k in mowa) w[k] = Math.min(1, (w[k] ?? 0) * 0.5 + mowa[k]); // mowa: usta z osi głosek, emocja przytłumiona (mówiąc trudno się szeroko uśmiechać)
    if (ruchW) ruchW.klatka(dt); // długie włosy i dredy za ruchem głowy
    if (zywa && r && s) zywa.klatka(w, dt, r, s); // oczy, mruganie, skóra, rzut mimiki na morfy modelu
    ustaw(w);
  };
  const glowna = glowy[0], stary = glowna.onBeforeRender;
  let klatka = -1;
  glowna.onBeforeRender = function (r, s, c, g, mt, gr) { const f = r.info.render.frame; if (f !== klatka) { klatka = f; krok(r, s, c); } stary.call(this, r, s, c, g, mt, gr); };
  // Nowy silnik meczu liczy pozę przed rysowaniem i pomija wtedy haki WSZYSTKICH siatek ze szkieletem (cialo3d.policzPoze) — razem z pozą znikał krok twarzy: w meczu nikt nie mrugał, nie patrzył
  // za piłką, nie miał miny, a włosy zostawały w wersji z daleka. Krok woła więc też mały niewidoczny obiekt przy skórze głowy (bez szkieletu; rysowany pierwszy, tylko gdy widać pełną skórę).
  for (const b of glowna.children.filter((x) => x.name === "krokTwarzy")) b.removeFromParent();
  const zywe: THREE.Object3D[] = []; root.traverse((o) => { if (typeof o.userData.krokZywy === "function") zywe.push(o); });
  const budzik = new THREE.Mesh(BUDZIK.geo, BUDZIK.mat); budzik.name = "krokTwarzy"; budzik.frustumCulled = false; budzik.renderOrder = -60; budzik.raycast = () => undefined; budzik.userData.pomocniczy = true;
  budzik.onBeforeRender = (r, s, c) => { const f = r.info.render.frame; if (f !== klatka) { klatka = f; krok(r, s, c); } for (const o of zywe) (o.userData.krokZywy as () => void)(); }; glowna.add(budzik);
  krok(); wspolneKsztalty(root);
  return {
    parametry: p,
    ustawEmocje(e: EmocjaTwarzy, czas = 0.3) { cel = morfyMimiki(p.mimika, e); tempo = 3 / Math.max(0.05, czas); if (zywa) zywa.emocja = e; },
    mrugnij() { mrug = 0.16; zywa?.mrugnij(); },
    zywa: zywa ?? undefined,
    ustawMowe(w) { mowa = w; },
    zwolnij() { mapaLod?.zwolnij(); glowna.onBeforeRender = stary; budzik.removeFromParent(); kartyW?.removeFromParent(); for (const m of nowe) m.dispose(); },
  };
}
/** ustawTwarz w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function ustawTwarzKroki(obiekt: THREE.Object3D | { g: THREE.Object3D } | { korzen: THREE.Object3D }, osoba: OsobaTwarzy, emocja?: EmocjaTwarzy): Promise<TwarzModelu | null> {
  const root: THREE.Object3D = (obiekt as { g?: THREE.Object3D }).g ?? (obiekt as { korzen?: THREE.Object3D }).korzen ?? (obiekt as THREE.Object3D);
  if (pora()) await oddechKroku(); let p = wyrazistaTwarz(parametryTwarzy({ ...uzupelnijOsobe(osoba), nastroj: 0 }), twarzZmierzona(osoba)); if (pora()) await oddechKroku(); p = zMaszynka(p); // ta sama osoba co na portrecie (imię, wiek, kraj z rejestru portretów)
  if (pora()) await oddechKroku(); const glowy: THREE.Mesh[] = [];
  if (pora()) await oddechKroku(); const nowe: THREE.Material[] = [];
  if (pora()) await oddechKroku(); let mapaLod: ReturnType<typeof mapaTwarzyOsoby> | null = null;
  if (pora()) await oddechKroku(); root.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh || !m.morphTargetDictionary) return;
    if (m.morphTargetDictionary.nos_dl == null) return;
    const geo = m.geometry;
    const nazwa = (m.material as THREE.Material).name;
    // siatki bez danych twarzy (koszulka, buty…): zerowe morfy usuwamy raz (geometria wspólna dla klonów) — tańszy shader
    const ma = geo.morphAttributes.position;
    if (ma && !oczyszczone.has(geo)) {
      oczyszczone.add(geo);
      const pusta = ma.every((a) => { const arr = a.array as Float32Array; for (let i = 0; i < arr.length; i += 7) if (arr[i] !== 0) return false; return true; });
      if (pusta) { geo.morphAttributes = {}; }
    }
    if (!geo.morphAttributes.position) { m.morphTargetInfluences = undefined; m.morphTargetDictionary = undefined; return; }
    glowy.push(m);
    void nazwa;
  });
  if (pora()) await oddechKroku(); if (!glowy.length) return null;
  // kolory: skóra (materiał „Skora” — jeden na postać) i włosy
  // materiał skóry ma teksturę MakeHuman (twarz ≈ BAZA_TWARZY) — kolor materiału jest MNOŻNIKIEM tekstury, nie kolorem skóry
  // (wcześniej kolor skóry × tekstura = skóra ciemna i pomarańczowo-czerwona, inna niż na portrecie)
  if (pora()) await oddechKroku(); const skoraKol = mnoznikSkory(p);
  if (pora()) await oddechKroku(); const lysy = lysyModel(p);
  // część rozpoznawana po userData.czesc (pilkarzModel.ts — materiały są tam podmieniane, nazwy z glb giną)
  if (pora()) await oddechKroku(); const czesc = (m: THREE.Mesh) => (m.userData.czesc as string | undefined) ?? (m.material as THREE.Material).name;
  if (pora()) await oddechKroku(); let matSkory: THREE.Material | null = null;
  if (pora()) await oddechKroku(); const skoraM = glowy.find((m) => czesc(m) === "Skora") ?? glowy.find((m) => czesc(m) !== "Wlosy");
  if (pora()) await oddechKroku(); const czapka = glowy.find((m) => m !== skoraM && czesc(m) === "Wlosy");
  if (pora()) await oddechKroku(); const krajC = czapka ? krajCzapki(czapka.geometry) : undefined;
  if (pora()) await oddechKroku(); const objetosc = !lysy && [2, 4, 5, 6, 7].includes(p.fryzura % 10) && p.lysina < 0.3;
  // skóra pod włosami bez tekstury (czapka, łysina) — jasność jak czoło z teksturą (pomiar zrzutów: przy 0,93 czapka była o ~40% jaśniejsza
  // od twarzy — jasny „kask” nad czołem łysych i krótko ostrzyżonych)
  // Sesja 5 (agent F, skóra w zbliżeniu „prawie biała”): albedo skóry 4K w granicach fizycznych. Karnacja z palety portretu
  // (#f6d6b8 — rysunek) ÷ BAZA_TWARZY × tekstura MakeHuman dawała u jasnych karnacji albedo czerwieni ~0,87–0,9 (skóra żywa:
  // ≤ ~0,6–0,65 przy 650 nm) — w świetle meczu ACES ściskał twarz do bieli bez cieni i porów. Mnożnik skalowany tak, by kanał
  // maks. tekstury twarzy × mnożnik × skoraJednolita (×1,03) ≤ ALBEDO_SKORY_MAKS; ten sam mnożnik idzie na dłonie, przedramiona
  // i (ujednolicSkore) łydki i dekolt — jedna skóra. Ciemne i średnie karnacje bez zmian. Tylko postać 4K (stary model — bez zmian).
  if (pora()) await oddechKroku(); let fAlb = 1;
  if (pora()) await oddechKroku(); if (skoraM?.geometry.userData.postac4k) { if (pora()) await oddechKroku(); const mm0 = skoraM.material as THREE.MeshStandardMaterial, tw = mm0?.map ? sredniaTekstury(skoraM.geometry, mm0.map, PAS_TWARZY_4K) : null;
    if (pora()) await oddechKroku(); if (tw) { if (pora()) await oddechKroku(); const opal = p.opalenizna > 0 ? kolorSkory3D(p).r / Math.max(1e-4, kolorSkory3D({ ...p, opalenizna: 0 }).r) : 1 /* granica liczona dla skóry bez opalenizny — inaczej każda jasna karnacja wracała do tej samej jasności i opalenizny z kreatora nie było widać */, a = (Math.max(skoraKol.r * tw.r, skoraKol.g * tw.g, skoraKol.b * tw.b) * 1.03) / opal; if (pora()) await oddechKroku(); if (a > ALBEDO_SKORY_MAKS) { if (pora()) await oddechKroku(); fAlb = ALBEDO_SKORY_MAKS / a; if (pora()) await oddechKroku(); skoraKol.multiplyScalar(fAlb); } } }
  if (pora()) await oddechKroku(); const skoraPlaska = kolorSkory3D(p).multiplyScalar(0.6);
  if (pora()) await oddechKroku(); { if (pora()) await oddechKroku(); const l = skoraPlaska.r * 0.3 + skoraPlaska.g * 0.55 + skoraPlaska.b * 0.15, k = l > 0.12 ? 1.3 : 1.05; // nasycenie jak skóra twarzy (shader: mnożnik 1,38)
    if (pora()) await oddechKroku(); skoraPlaska.setRGB(Math.max(0, l + (skoraPlaska.r - l) * k), Math.max(0, l + (skoraPlaska.g - l) * k), Math.max(0, l + (skoraPlaska.b - l) * k)); }
  // łatka 1.6 (jedna skóra): odcień płaskiej karnacji (styk z czapką, łysina, skóra pod włosami) = odcień skóry ciała (średnia
  // tekstury nóg po tej samej funkcji skóry — pomiar: czoło po shaderze twarzy ma ten odcień, a tekstura czoła jest czerwieńsza);
  // jasność zostaje (dopasowana pomiarem zrzutów — brwi i pas nad okiem liczą się od niej). Wcześniej u jasnych karnacji: blady,
  // sinawy pas nad czołem i dekolt.
  if (pora()) await oddechKroku(); { if (pora()) await oddechKroku(); const mm0 = skoraM?.material as THREE.MeshStandardMaterial | undefined, sr = mm0?.map ? sredniaTekstury(skoraM!.geometry, mm0.map, PAS_NOGI) : null;
    if (pora()) await oddechKroku(); if (sr) { if (pora()) await oddechKroku(); const l0 = jasnoscKarnacji(skoraPlaska), c = skoraJednolitaCPU(skoraKol.clone().multiply(sr), l0), l1 = jasnoscKarnacji(c); if (pora()) await oddechKroku(); if (l1 > 1e-4) skoraPlaska.copy(c.multiplyScalar(l0 / l1)); } }
  if (pora()) await oddechKroku(); skoraPlaska.multiplyScalar(fAlb); // ta sama granica albedo dla płaskiej karnacji (skóra głowy pod farbą włosów, łysina)
  if (pora()) await oddechKroku(); const zu = uniformyZywe(p); // twarz żywa: wspólne uniformy skóry i czapki włosów
  if (pora()) await oddechKroku(); if (skoraM) {
    if (pora()) await oddechKroku(); zalepOczodoly(skoraM.geometry);
    if (pora()) await oddechKroku(); const mm = skoraM.material as THREE.MeshStandardMaterial;
    if (pora()) await oddechKroku(); if (!mm.userData.twarz) { if (pora()) await oddechKroku(); if ("color" in mm) mm.color.copy(skoraKol); /* dłonie/przedramiona tej postaci */ if (pora()) await oddechKroku(); const nm = przygotujMaterial(mm, p, objetosc || (!!skoraM.geometry.userData.postac4k && maKartyWScenie(p)) ? 1.25 : 1, krajC, skoraPlaska, zu, !!skoraM.geometry.userData.postac4k) as THREE.MeshStandardMaterial; if (pora()) await oddechKroku(); nm.color.copy(skoraKol); if (pora()) await oddechKroku(); nowe.push(nm); if (pora()) await oddechKroku(); skoraM.material = nm; if (pora()) await oddechKroku(); matSkory = nm; }
    else { if (pora()) await oddechKroku(); mm.color.copy(skoraKol); if (pora()) await oddechKroku(); matSkory = mm; }
  }
  // pozostałe części w materiale skóry (dłonie, przedramiona, nogi przy opuszczonych getrach) — ta sama karnacja
  if (pora()) await oddechKroku(); root.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || m === skoraM) return; const c = czesc(m); if (c === "Dlonie" || c === "Przedramie" || c === "SkoraLod") { const mm = m.material as THREE.MeshStandardMaterial; if (mm.map && "color" in mm) mm.color.copy(skoraKol); } });
  // tatuaże (dane realnych osób: ParametryTwarzy.tatuaze) — generowane wzory na skórze przedramion (tatuaze3d.ts; bez nowych atrybutów — iOS)
  if (pora()) await oddechKroku(); if ((p.tatuaze ?? 0) > 0) root.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh || czesc(m) !== "Przedramie") return;
    const mm = m.material as THREE.MeshStandardMaterial; if (!mm.map || mm.userData?.tatuaze) return; // długi rękaw / termo — bez skóry
    const cw = cechyWygladu(osoba.dna); const nm = materialZTatuazami(mm, m.geometry, p.tatuaze ?? 0, p.tatuazZiarno ?? dnaTwarzy(osoba), p.tatuazBlakniecie ?? 0, cw.tatuazMotyw, cw.tatuazWielkosc); if (nm) { nowe.push(nm); m.material = nm; }
  });
  // „czapka” włosów modelu: ta sama farba co na skórze (linia włosów, zakola, łysina, siwienie) — bez poszarpanej krawędzi siatki.
  // Krótkie fryzury i łysi: czapka przy czaszce, włosy malowane wg linii włosów; dłuższe (objętość): czapka cała we włosach.
  if (pora()) await oddechKroku(); for (const m of glowy) { if (poraP(kL5_)) await oddechKroku(); 
    if (m === skoraM || czesc(m) !== "Wlosy") continue;
    const src = (matSkory ?? m.material) as THREE.MeshStandardMaterial;
    // 2.1.20 (E2): w postaci 4K czapka to skóra głowy (te same UV atlasu MakeHuman, pod nią nie ma drugiej skóry) — ten sam materiał
    // co skóra (tekstura, pory) i ta sama farba włosów: poza linią włosów zwykła skóra, bez płaskich łat; dawny model — bez tekstury
    const g4k = !!m.geometry.userData.postac4k;
    if (poraP(kL0_)) await oddechKroku(); const baza = klonMaterialu(src) as THREE.MeshStandardMaterial; if (!g4k) baza.map = null; baza.onBeforeCompile = () => undefined; // dawny model: UV czapki inne niż skóry
    if (poraP(kL1_)) await oddechKroku(); const nm = przygotujMaterial(baza, p, g4k ? (objetosc ? 1.25 : 1) : objetosc ? 2 : 1, g4k ? krajC : undefined, g4k ? skoraPlaska : undefined, zu, g4k) as THREE.MeshStandardMaterial; if (poraP(kL2_)) await oddechKroku(); baza.dispose();
    if (poraP(kL3_)) await oddechKroku(); if (g4k) nm.color.copy(skoraKol); else { nm.color.copy(skoraPlaska); if ("roughness" in nm) { nm.roughness = 0.8; nm.metalness = 0; } }
    if (poraP(kL4_)) await oddechKroku(); nowe.push(nm); m.material = nm;
    // 2.1.20 (E2): w postaci 4K pod czapką jest pełna skóra głowy z tą samą farbą włosów — czapka zbędna; widoczny był tylko
    // pierścień jej brzegu (cienki szew przez czoło) i łaty na skroniach, gdzie przebijała przez skórę. Geometria zostaje dla kart.
    m.visible = !g4k;
    if (m.userData.czapkaOryg) m.geometry = m.userData.czapkaOryg as THREE.BufferGeometry;
  }
  // skóra całego ciała jak twarz (łatka 1.6): przedramiona, dłonie, łydka nad getrem, dekolt — ta sama funkcja i jasność karnacji
  if (pora()) await oddechKroku(); if (skoraM) { if (pora()) await oddechKroku(); const sk = stanSkory(root); if (pora()) await oddechKroku(); sk.jas.value = jasnoscKarnacji(skoraPlaska); if (pora()) await oddechKroku(); sk.los.value = p.ziarno; if (pora()) await oddechKroku(); sk.wiek.value = p.wiek; if (pora()) await oddechKroku(); ujednolicSkore(root); }
  if (pora()) await oddechKroku(); let foto = false; if (pora()) await oddechKroku(); try { if (pora()) await oddechKroku(); foto = nalozWizerunekNaModel(root, osoba); } catch { if (pora()) await oddechKroku(); foto = false; } // zdjęcie z generatora wizerunku (src/ui/wizerunek)
  // okulary — jak na portrecie (trener, prezes, dziennikarz…): przyczepione do kości głowy, w miejscu oczu modelu
  // fryzura z kart włosów (wlosy/karty.ts — ta sama co na portrecie, LOD sceny) przy kości głowy; krótkie — malowane na czapce
  if (pora()) await oddechKroku(); root.getObjectByName("wlosyKarty")?.removeFromParent(); // ponowne ustawienie twarzy tego modelu — bez podwójnej fryzury
  // morfy tożsamości
  if (pora()) await oddechKroku(); const baza: Record<string, number> = {};
  if (pora()) await oddechKroku(); for (const n of MORFY_MODELU) { if (poraP(kL6_)) await oddechKroku(); baza[n] = p.morfy[n] ?? 0; }
  // 2.1.20: postać 4K — wszystkie morfy tożsamości portretu (nos, oczy, brwi, czoło, uszy, usta, szyja, wiek, płeć…), jedna twarz z DNA
  if (pora()) await oddechKroku(); const slownik = glowy[0].morphTargetDictionary ?? {};
  if (pora()) await oddechKroku(); if (slownik.oczy_wiel != null) for (const n of Object.keys(slownik)) { if (poraP(kL7_)) await oddechKroku(); if (!/^(e_|c_)/.test(n) && n !== "lysy" && n !== "grzywka") baza[n] = p.morfy[n] ?? 0; }
  // 2.1.20 (E2, twarz wg N10 — bryła): morf „rzezba” modelu 4K (generuj.py: łuk brwiowy, kości policzkowe, zapadnięcie policzka,
  // kąt żuchwy). Waga z DNA (kości policzkowe osoby), dorośli mężczyźni ~1, kobiety ~0,35, dzieci słabiej — deterministycznie
  if (pora()) await oddechKroku(); if (slownik.rzezba != null) {
    if (pora()) await oddechKroku(); const dor = Math.max(0, Math.min(1, (p.wiek - 13) / 9)), kp = Math.max(0, Math.min(1, ((p.morfy.kosci_pol ?? 0) + 0.5) / 1.4));
    if (pora()) await oddechKroku(); baza[KOREKTA] = 1; if (pora()) await oddechKroku(); baza[RZESY_KR] = p.plec === "M" ? 1 : p.dziecko ? 0.7 : 0.2; if (pora()) await oddechKroku(); baza.rzezba = (p.plec === "M" ? 0.42 : 0.18) /* było 1 / 0,35 — dopóki światło nie szło za kształtem, rzeźby prawie nie było widać */ * (0.75 + 0.5 * kp) * (0.25 + 0.75 * dor) * (p.dziecko ? 1 - silaDziecka(p.dziecko) : 1);
  }
  if (pora()) await oddechKroku(); if (skoraM && slownik[OKO] != null) baza[OKO] = zapasOka(skoraM, (n) => baza[n] ?? 0); // gałka nie przebija skóry wokół oka przy żadnym kształcie oczu
  if (pora()) await oddechKroku(); let kosz4k: THREE.Mesh | undefined; if (pora()) await oddechKroku(); if (skoraM?.geometry.userData.postac4k) root.traverse((o) => { const m = o as THREE.Mesh; if (!kosz4k && m.isMesh && czesc(m) === "Koszulka") kosz4k = m; });
  if (pora()) await oddechKroku(); const g4k = skoraM?.geometry.userData.postac4k ? (await glowaKart4kKroki(skoraM, czapka, kosz4k, wagiTozsamosci(skoraM, baza))) : null; /* grafika 4K: zawsze czaszka z kształtem osoby — na spoczynkowej karty czubka chowały się pod wyższą głową („łysy krąg” na czubku) */ // 2.1.20: karty na czaszce postaci 4K; agent F: pod opaską — czaszka po morfach tożsamości (ta sama co pas opaski, wyglad3d2110.opaskaDopasowana)
  if (pora()) await oddechKroku(); if (g4k?.obrysUcha) for (const m of glowy) { if (poraP(kL9_)) await oddechKroku();  const mt = Array.isArray(m.material) ? m.material[0] : m.material, U = (mt?.userData.twarz as { uUchoT?: { value: THREE.Vector4 } } | undefined)?.uUchoT; if (poraP(kL8_)) await oddechKroku(); if (U) U.value.set(g4k.obrysUcha[0], g4k.obrysUcha[1], g4k.obrysUcha[2] + 0.0045, g4k.obrysUcha[3] + 0.0045); } // włosy malowane też od ok. 5 mm nad uchem tej osoby
  if (pora()) await oddechKroku(); const kartyW = !foto ? (await siatkaWlosowModeluKroki(p, kolorWlosow3D(p), g4k)) : null;
  // 2.3.0 (pamięć): funkcje żyjące razem z twarzą nie trzymają kopii głowy (`g4k`, 0,6 MB na osobę — w meczu ok. 190 kopii, 110 MB). Gęstsze karty liczą ją jeszcze raz, z tych samych danych.
  if (pora()) await oddechKroku(); const maGlowe4k = !!g4k, geoSkory = skoraM?.geometry, geoKosz = kosz4k?.geometry, wagiGlowy = maGlowe4k ? wagiTozsamosci(skoraM!, baza) : undefined;
  if (pora()) await oddechKroku(); const glowaZnow = maGlowe4k ? zKrokami(() => glowaKart4k({ geometry: geoSkory } as THREE.Mesh, undefined, geoKosz && ({ geometry: geoKosz } as THREE.Mesh), wagiGlowy), async () => (await glowaKart4kKroki({ geometry: geoSkory } as THREE.Mesh, undefined, geoKosz && ({ geometry: geoKosz } as THREE.Mesh), wagiGlowy))) : null;
  // 2.1.27 (tożsamość, koordynator: ta sama osoba nie może być z daleka łysa): długie włosy i dredy — karty także na planie ogólnym
  // (LOD 2, pilkarzModel.ustawLod); krótkie fryzury z daleka malowane na bryle planu (kolorujLod) jak dotąd. Ta sama, współdzielona geometria kart.
  // koszt (zrzuty.mjs --koszt-kart, profil słaby, 22 postaci na LOD 2): +10% wywołań i czasu rysowania — karty na LOD 2 tylko na mocnych
  // profilach (pełny materiał skóry); słaby (Lambert, lekka) — malowana fryzura z obrysem długich włosów i połyskiem (kolorujLod)
  if (pora()) await oddechKroku(); const lekkaPostac = (skoraM?.material as THREE.Material | undefined)?.type === "MeshLambertMaterial";
  if (pora()) await oddechKroku(); if (kartyW && p.dlugosc >= DLUGIE_WLOSY_DALEKO && !lekkaPostac) kartyW.userData.dalekoTez = true;
  if (pora()) await oddechKroku(); { // dalsze plany: barwa twarzy z małej mapy tej osoby zamiast kolorów rzadkich wierzchołków (mapa powstaje przy pierwszym rysowaniu; do tego czasu i bez WebGL — kolory z kolorujLod)
    if (pora()) await oddechKroku(); const uT = (matSkory as THREE.Material | null)?.userData.twarz as { uTwG?: { value: number }; uLiniaW?: { value: number } } | undefined, lody: THREE.Mesh[] = [], bryly: THREE.Mesh[] = []; if (pora()) await oddechKroku(); let oczy: THREE.Mesh | null = null;
    if (pora()) await oddechKroku(); root.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const c = czesc(m); if (c === "SkoraLod" && (m.material as THREE.Material).userData.skoraLodU) lody.push(m); else if (c === "StrojLod") bryly.push(m); else if (c === "Oczy") oczy ??= m; });
    if (pora()) await oddechKroku(); if (skoraM && uT?.uTwG && lody.length) { if (pora()) await oddechKroku(); const m0 = skoraM as THREE.Object3D, krotka = jestKrotka(p.fryzura3d) || !p.fryzura3d;
      if (pora()) await oddechKroku(); mapaLod = mapaTwarzyOsoby({ skora: skoraM, oczy, gotowa: () => uT.uTwG!.value > 0.5 && (uT.uLiniaW?.value ?? 1) > 0.5, U: lody.map((m) => (m.material as THREE.Material).userData.skoraLodU as MapaTwarzyLod), lekka: !/^(ultra|wysoki)$/.test(profilAktywny().profil), kacik: 0.0027 + 0.001 * Math.max(-0.6, Math.min(0.9, p.morfy.usta_kaciki ?? 0)), po: async () => { const zK = (globalThis as { __zKarty?: (o: THREE.Object3D[], co?: RegExp) => Promise<() => void> }).__zKarty; if (krotka) await zK?.(bryly, /^position$/); const oddajB = krotka ? await zK?.(bryly, /^(normal|_czesc)$/) : undefined; // krótkie włosy: linię i boki daje mapa, a kanciasta bryła włosów planu chowa się w czaszce (jej brzeg wyglądał jak czapka)
        if (krotka) for (const m of bryly) { const g = m.geometry, P = g.getAttribute("position") as THREE.BufferAttribute, N = g.getAttribute("normal"), C = g.getAttribute("_czesc"); if (!C || !N || [P, N, C].some((a) => (a as unknown as { _t?: unknown })._t === null)) continue; for (let i = 0; i < P.count; i++) if (Math.round(C.getX(i)) === 9) P.setXYZ(i, P.getX(i) - N.getX(i) * 0.02, P.getY(i) - N.getY(i) * 0.02, P.getZ(i) - N.getZ(i) * 0.02); P.needsUpdate = true; }
        oddajB?.(); if (krotka) for (let o: THREE.Object3D | null = m0; o; o = o.parent) (o.userData.poMapieTwarzy as (() => void) | undefined)?.(); /* dziecko z eskorty: własne siatki dalszych planów (dzieckoLod) */ } });
      if (pora()) await oddechKroku(); for (const m of lody) { if (poraP(kL11_)) await oddechKroku();  const b = new THREE.Mesh(BUDZIK.geo, BUDZIK.mat); b.name = "krokMapyTwarzy"; b.userData.lod = m.userData.lod; b.frustumCulled = false; b.renderOrder = -60; b.raycast = () => undefined; b.userData.pomocniczy = true; b.onBeforeRender = (r) => { if (mapaLod?.krok(r)) queueMicrotask(() => b.removeFromParent()); }; if (poraP(kL10_)) await oddechKroku(); m.add(b); } } }
  if (pora()) await oddechKroku(); kolorujLod(root, p, kolorWlosow3D(p), skoraPlaska, lysy); // 2.1.20: poziomy LOD 1/2 — linia włosów i oczy osoby w kolorach wierzchołków
  if (pora()) await oddechKroku(); if (kartyW && przyczepDoGlowy(root, skoraM, kartyW, DOPAS_S, DOPAS_T)) { if (pora()) await oddechKroku(); nowe.push(kartyW.material as THREE.Material); if (pora()) await oddechKroku(); const rd = kartyW.getObjectByName("wlosyRdzen") as THREE.Mesh | undefined; if (pora()) await oddechKroku(); if (rd) nowe.push(rd.material as THREE.Material); } // + rdzeń długiej fryzury (wlosyModelu)
  if (pora()) await oddechKroku(); if (p.okulary > 0 && !foto) {
    if (pora()) await oddechKroku(); const glowa = root.getObjectByName("head");
    if (pora()) await oddechKroku(); if (glowa) {
      if (pora()) await oddechKroku(); const ok = zbudujOkulary(p.okulary); if (pora()) await oddechKroku(); (ok.userData.mat as THREE.MeshStandardMaterial).color.setRGB(p.kolorOkularow[0], p.kolorOkularow[1], p.kolorOkularow[2]);
      if (pora()) await oddechKroku(); ok.scale.setScalar(1 / DOPAS_S); if (pora()) await oddechKroku(); ok.position.set(0, -0.0052, 0.03).divideScalar(DOPAS_S).add(DOPAS_T);
      // położenie w układzie kości głowy z macierzy wiązania skóry (poza spoczynkowa siatki), a nie z bieżącej pozy: skale kości
      // (długość tułowia i wielkość głowy z budowy ciała — sylwetka3d.ts) przesuwają głowę, a okulary mają zostać na oczach
      if (pora()) await oddechKroku(); const sm = skoraM as THREE.SkinnedMesh | undefined, ik = sm?.isSkinnedMesh ? sm.skeleton.bones.indexOf(glowa as THREE.Bone) : -1;
      if (pora()) await oddechKroku(); if (sm && ik >= 0) { if (pora()) await oddechKroku(); ok.updateMatrix(); if (pora()) await oddechKroku(); glowa.add(ok); if (pora()) await oddechKroku(); sm.skeleton.boneInverses[ik].clone().multiply(sm.bindMatrix).multiply(ok.matrix).decompose(ok.position, ok.quaternion, ok.scale); }
      else { if (pora()) await oddechKroku(); root.add(ok); if (pora()) await oddechKroku(); root.updateWorldMatrix(true, true); if (pora()) await oddechKroku(); glowa.attach(ok); /* 2.2.0: razem z rodzicami — twarz doczytana między ruchem postaci a klatką przypinała włosy do starego miejsca (odlatywały nad głowę) */ }
      if (pora()) await oddechKroku(); ok.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m && !nowe.includes(m)) nowe.push(m); });
    }
  }
  if (pora()) await oddechKroku(); oczyPostaci4k(root, p, nowe, zu);
  if (pora()) await oddechKroku(); const ustaw = (w: Record<string, number>) => {
    if (w.e_mrugL != null && baza[POWIEKI]) w[POWIEKI] = baza[POWIEKI] * (1 - Math.min(1, Math.max(w.e_mrugL, w.e_mrugP ?? 0))); // mrugnięcie zamyka oko do końca także przy szerzej otwartych powiekach
    for (const m of glowy) { const d = m.morphTargetDictionary!, inf = m.morphTargetInfluences!; for (const [k, v] of Object.entries(w)) { const i = d[k]; if (i != null) inf[i] = v; } }
  };
  if (pora()) await oddechKroku(); baza.grzywka = 0; // morf „grzywka” (podniesienie włosów) — po naprawie modelu niepotrzebny
  // skorupa włosów przy czaszce: łysi, ogoleni i krótko ostrzyżeni; objętość tylko dla dłuższych fryzur (jak grubość włosów portretu)
  if (pora()) await oddechKroku(); baza.lysy = g4k ? (kartyW ? 0.92 : 1) /* 2.1.20 (E2): postać 4K — czapka przy czaszce (objętość dają karty, krótkie są malowane): bez stopnia „kasku” na czole i skroniach */ : kartyW ? 0.7 /* czapka przy czaszce — objętość dają karty */ : lysy || p.fryzura === 3 ? 1 : p.fryzura === 1 ? 0.9 : p.fryzura === 0 ? 0.7 : p.fryzura === 2 || p.fryzura === 7 ? Math.max(0.3, 0.6 - p.dlugosc * 0.12) : 0.25;
  if (pora()) await oddechKroku(); ustaw(baza); if (pora()) await oddechKroku(); { if (pora()) await oddechKroku(); const U = skoraM ? NORMALNE_MATERIALU.get(skoraM.material as THREE.Material) : undefined; if (pora()) await oddechKroku(); if (skoraM && U && skoraM.geometry.userData.postac4k && !(globalThis as { __pieczeLekko?: boolean }).__pieczeLekko) wpiszNormalne(skoraM, U); } // światło na twarzy z kształtu tej osoby
  if (pora()) await oddechKroku(); { if (pora()) await oddechKroku(); const kg = skoraM?.geometry.userData.postac4k ? root.getObjectByName("head") : undefined; if (pora()) await oddechKroku(); if (kg && skoraM) dopasujGlowe(kg, skoraM, wagiTozsamosci(skoraM, baza)); } // grafika 4K: wielkość głowy w ludzkich granicach
  // twarz żywa: LOD, oczy (mruganie, wzrok), emocje meczowe na skórze — twarzMeczu/twarzZywa.ts
  // zbliżenie (LOD 2): karty włosów w gęstości portretu (rzadkie karty sceny z bliska wyglądają jak kolce); plan średni/ogólny — rzadkie
  // 2.1.20 (sesja 5): postać 4K — plan średni (radość, zmiana, ławka) w gęstości 0,6 zamiast rzadkich kart planu ogólnego („makaron”)
  if (pora()) await oddechKroku(); const gestosc = (l: number) => (l === 2 ? 1 : maGlowe4k && l === 1 ? LOD_SREDNI_4K : LOD_SCENY);
  if (pora()) await oddechKroku(); let czekaLod: number | null = null; // gęstsze karty liczą się kilkadziesiąt ms — najwyżej jedna osoba na ok. 40 ms (zbliżenie grupy nie zacina obrazu); gotowe od razu
  if (pora()) await oddechKroku(); const wlosyLod = () => { if (czekaLod == null || !kartyW) return; const t = performance.now(); if (t - OST_WLOSY.t < 40 && !geometriaGotowa(p, gestosc(czekaLod), glowaZnow)) return; const l = czekaLod; czekaLod = null; if (!geometriaGotowa(p, gestosc(l), glowaZnow)) OST_WLOSY.t = t + 1; podmienWlosy(l); };
  if (pora()) await oddechKroku(); const wlosyG = new Map<number, THREE.BufferGeometry | null>(), wlosyCzeka = new Set<number>(); if (pora()) await oddechKroku(); let planW = 1; if (pora()) await oddechKroku(); if (kartyW) wlosyG.set(LOD_SCENY, kartyW.geometry);
  /** fryzura pokazywana teraz (bez skrócenia pod czapką) */ if (pora()) await oddechKroku(); let pokazana: THREE.BufferGeometry | null = kartyW?.geometry ?? null; /** pod czapką jedna kopia na gęstość: nowa przy każdej zmianie planu zostawała na karcie, a jej wspólne tablice znikały razem ze starą */
  if (pora()) await oddechKroku(); const podCzapka = (g: THREE.BufferGeometry, f: (g: THREE.BufferGeometry) => THREE.BufferGeometry): THREE.BufferGeometry => { const u = g.userData as { podF?: unknown; podG?: THREE.BufferGeometry }; if (u.podF !== f || !u.podG) { u.podF = f; u.podG = f(g); } return u.podG; };
  if (pora()) await oddechKroku(); const podmienWlosy: (l: number) => void = kartyW ? zKrokami((l: number) => { planW = l; const q = gestosc(l); if (wlosyG.get(q)?.userData.oddana) wlosyG.delete(q);
    if (!wlosyG.has(q)) { if (wTleMeczu()) { if (!wlosyCzeka.has(q)) { wlosyCzeka.add(q); void poKolei(() => geometriaWlosowKroki(p, q, glowaZnow), true).then((w0) => { const w = lzejszaGeometria(w0, true); wlosyG.set(q, w); if (gestosc(planW) === q) podmienWlosy(planW); else if (w && q !== LOD_SCENY) odlozGeste(w, () => { for (const [n, x] of wlosyG) if (x === w) wlosyG.delete(n); }); /* kamera odjechała, zanim się policzyły: nie czekają w pamięci do końca meczu */ }, () => undefined).finally(() => wlosyCzeka.delete(q)); } return; } wlosyG.set(q, lzejszaGeometria(geometriaWlosow(p, q, glowaZnow), true)); }
    let g: THREE.BufferGeometry | null = wlosyG.get(q) ?? null; if (g && pokazana !== g) { if (pokazana && pokazana !== wlosyG.get(LOD_SCENY)) { const stara = pokazana; queueMicrotask(() => odlozGeste(stara, () => { for (const [n, x] of wlosyG) if (x === stara) wlosyG.delete(n); })); } if (g !== wlosyG.get(LOD_SCENY)) wezGeste(g); const uP = pokazana?.userData as { podF?: unknown; podG?: THREE.BufferGeometry } | undefined, podT = kartyW.userData.podCzapke; if (uP && podT && !uP.podG && kartyW.geometry !== pokazana) { uP.podF = podT; uP.podG = kartyW.geometry; } /* kopia zrobiona przy zakładaniu czapki */ pokazana = g; }
    // sesja 5 (25.12): czapka zimowa założona (ubior3d.czapkaZimowa3d) — nowa gęstość kart też pod dzianiną (dawniej zbliżenie podmieniało
    // kopię spod czapki na pełną fryzurę: dredy i kosmyki przebijały czapkę z bliska); oryginał nowej gęstości zostaje do zdjęcia czapki
    const podCz = kartyW.userData.podCzapke as ((g: THREE.BufferGeometry) => THREE.BufferGeometry) | undefined;
    if (g && podCz) { kartyW.userData.geoPrzedCzapka = g; g = podCzapka(g, podCz); }
    if (g) { kartyW.geometry = g; const rd = kartyW.getObjectByName("wlosyRdzen") as THREE.Mesh | undefined; if (rd) rd.geometry = g; } }, async (l: number) => { planW = l; if (pora()) await oddechKroku(); const q = gestosc(l); if (pora()) await oddechKroku(); if (wlosyG.get(q)?.userData.oddana) wlosyG.delete(q);
    if (pora()) await oddechKroku(); if (!wlosyG.has(q)) { if (pora()) await oddechKroku(); if (wTleMeczu()) { if (pora()) await oddechKroku(); if (!wlosyCzeka.has(q)) { if (pora()) await oddechKroku(); wlosyCzeka.add(q); if (pora()) await oddechKroku(); void poKolei(() => geometriaWlosowKroki(p, q, glowaZnow), true).then((w0) => { const w = lzejszaGeometria(w0, true); wlosyG.set(q, w); if (gestosc(planW) === q) podmienWlosy(planW); else if (w && q !== LOD_SCENY) odlozGeste(w, () => { for (const [n, x] of wlosyG) if (x === w) wlosyG.delete(n); }); /* kamera odjechała, zanim się policzyły: nie czekają w pamięci do końca meczu */ }, () => undefined).finally(() => wlosyCzeka.delete(q)); } if (pora()) await oddechKroku(); return; } if (pora()) await oddechKroku(); wlosyG.set(q, lzejszaGeometria((await geometriaWlosowKroki(p, q, glowaZnow)), true)); }
    if (pora()) await oddechKroku(); let g: THREE.BufferGeometry | null = wlosyG.get(q) ?? null; if (pora()) await oddechKroku(); if (g && pokazana !== g) { if (pora()) await oddechKroku(); if (pokazana && pokazana !== wlosyG.get(LOD_SCENY)) { if (pora()) await oddechKroku(); const stara = pokazana; if (pora()) await oddechKroku(); queueMicrotask(() => odlozGeste(stara, () => { for (const [n, x] of wlosyG) if (x === stara) wlosyG.delete(n); })); } if (pora()) await oddechKroku(); if (g !== wlosyG.get(LOD_SCENY)) wezGeste(g); if (pora()) await oddechKroku(); const uP = pokazana?.userData as { podF?: unknown; podG?: THREE.BufferGeometry } | undefined, podT = kartyW.userData.podCzapke; if (pora()) await oddechKroku(); if (uP && podT && !uP.podG && kartyW.geometry !== pokazana) { if (pora()) await oddechKroku(); uP.podF = podT; if (pora()) await oddechKroku(); uP.podG = kartyW.geometry; } /* kopia zrobiona przy zakładaniu czapki */ if (pora()) await oddechKroku(); pokazana = g; }
    // sesja 5 (25.12): czapka zimowa założona (ubior3d.czapkaZimowa3d) — nowa gęstość kart też pod dzianiną (dawniej zbliżenie podmieniało
    // kopię spod czapki na pełną fryzurę: dredy i kosmyki przebijały czapkę z bliska); oryginał nowej gęstości zostaje do zdjęcia czapki
    if (pora()) await oddechKroku(); const podCz = kartyW.userData.podCzapke as ((g: THREE.BufferGeometry) => THREE.BufferGeometry) | undefined;
    if (pora()) await oddechKroku(); if (g && podCz) { if (pora()) await oddechKroku(); kartyW.userData.geoPrzedCzapka = g; if (pora()) await oddechKroku(); g = podCzapka(g, podCz); }
    if (pora()) await oddechKroku(); if (g) { if (pora()) await oddechKroku(); kartyW.geometry = g; if (pora()) await oddechKroku(); const rd = kartyW.getObjectByName("wlosyRdzen") as THREE.Mesh | undefined; if (pora()) await oddechKroku(); if (rd) rd.geometry = g; } }) : () => undefined;
  if (pora()) await oddechKroku(); const naLod = kartyW ? (l: number, poprz: number) => { if (gestosc(l) !== gestosc(poprz)) czekaLod = l; } : undefined;
  if (pora()) await oddechKroku(); if (kartyW) gestoscZaPlanem(kartyW, glowy[0], () => zywa, (l) => { czekaLod = null; podmienWlosy(l); });
  if (pora()) await oddechKroku(); if (kartyW) { if (pora()) await oddechKroku(); kartyW.userData.zapomnijWlosy = () => { wlosyG.clear(); odepnijWlosy(kartyW); }; /* kto zszedł, oddaje z karty wszystkie gęstości włosów, nie tylko tę, którą ma na głowie */ if (pora()) await oddechKroku(); kartyW.userData.siatkiWlosow = () => [...wlosyG.values()]; }
  if (pora()) await oddechKroku(); if (kartyW) kartyW.userData.przygotujGestosc = zKrokami((l: number) => { if (!wlosyG.has(gestosc(l)) || wlosyG.get(gestosc(l))?.userData.oddana) wlosyG.set(gestosc(l), lzejszaGeometria(geometriaWlosow(p, gestosc(l), glowaZnow), true)); }, async (l: number) => { if (!wlosyG.has(gestosc(l)) || wlosyG.get(gestosc(l))?.userData.oddana) wlosyG.set(gestosc(l), lzejszaGeometria((await geometriaWlosowKroki(p, gestosc(l), glowaZnow)), true)); });
  if (pora()) await oddechKroku(); const zywa = skoraM && matSkory ? twarzZywa({ p, skora: skoraM, baza, ustaw, uni: zu, S: DOPAS_S, T: DOPAS_T, naLod, potCiala: stanSkory(root).pot }) : null;
  if (pora()) await oddechKroku(); if (zywa && emocja) zywa.emocja = emocja;
  // mimika w czasie
  if (pora()) await oddechKroku(); let cel = morfyMimiki(p.mimika, emocja ?? {}), akt: Record<string, number> = { ...cel }, tempo = 6;
  if (pora()) await oddechKroku(); let doMrug = 1 + Math.random() * 3, mrug = 0, ost = performance.now();
  if (pora()) await oddechKroku(); let mowa: Record<string, number> | null = null; if (pora()) await oddechKroku(); const kG = root.getObjectByName("head"), ruchW = kartyW && kG ? ruchWlosow(kartyW, kG) : null;
  if (pora()) await oddechKroku(); const krok = (r?: THREE.WebGLRenderer, s?: THREE.Object3D, c?: THREE.Camera) => {
    const t = performance.now(), dt = Math.min(0.1, (t - ost) / 1000); ost = t;
    if (zywa && r && c) { const l = zywa.sprawdzLod(r, c); wlosyLod(); if (l === 0) return; } // plan ogólny: bez mimiki (twarzZywa)
    const eP = zywa?.krokPrzebiegu(dt); if (eP) cel = morfyMimiki(p.mimika, eP); // E5: przebieg emocji w czasie (twarzMeczu/przebiegEmocji — narastanie, szczyt, wygaszenie)
    const a = 1 - Math.exp(-tempo * dt);
    for (const k of MIMIKA_PELNA) akt[k] = (akt[k] ?? 0) + ((cel[k] ?? 0) - (akt[k] ?? 0)) * a;
    if (!zywa || !r) { doMrug -= dt; if (doMrug <= 0) { mrug = 0.16; doMrug = (60 / p.mimika.mruganie) * (0.5 + Math.random()); } }
    const m = mrug > 0 ? Math.sin((1 - mrug / 0.16) * Math.PI) : 0; mrug = Math.max(0, mrug - dt);
    const w: Record<string, number> = {};
    for (const k of MIMIKA_PELNA) w[k] = akt[k] ?? 0;
    w.e_mrugL = Math.max(w.e_mrugL, m); w.e_mrugP = Math.max(w.e_mrugP, m);
    if (mowa) for (const k in mowa) w[k] = Math.min(1, (w[k] ?? 0) * 0.5 + mowa[k]); // mowa: usta z osi głosek, emocja przytłumiona (mówiąc trudno się szeroko uśmiechać)
    if (ruchW) ruchW.klatka(dt); // długie włosy i dredy za ruchem głowy
    if (zywa && r && s) zywa.klatka(w, dt, r, s); // oczy, mruganie, skóra, rzut mimiki na morfy modelu
    ustaw(w);
  };
  if (pora()) await oddechKroku(); const glowna = glowy[0], stary = glowna.onBeforeRender;
  if (pora()) await oddechKroku(); let klatka = -1;
  if (pora()) await oddechKroku(); glowna.onBeforeRender = function (r, s, c, g, mt, gr) { const f = r.info.render.frame; if (f !== klatka) { klatka = f; krok(r, s, c); } stary.call(this, r, s, c, g, mt, gr); };
  // Nowy silnik meczu liczy pozę przed rysowaniem i pomija wtedy haki WSZYSTKICH siatek ze szkieletem (cialo3d.policzPoze) — razem z pozą znikał krok twarzy: w meczu nikt nie mrugał, nie patrzył
  // za piłką, nie miał miny, a włosy zostawały w wersji z daleka. Krok woła więc też mały niewidoczny obiekt przy skórze głowy (bez szkieletu; rysowany pierwszy, tylko gdy widać pełną skórę).
  if (pora()) await oddechKroku(); for (const b of glowna.children.filter((x) => x.name === "krokTwarzy")) { if (poraP(kL12_)) await oddechKroku(); b.removeFromParent(); }
  if (pora()) await oddechKroku(); const zywe: THREE.Object3D[] = []; if (pora()) await oddechKroku(); root.traverse((o) => { if (typeof o.userData.krokZywy === "function") zywe.push(o); });
  if (pora()) await oddechKroku(); const budzik = new THREE.Mesh(BUDZIK.geo, BUDZIK.mat); if (pora()) await oddechKroku(); budzik.name = "krokTwarzy"; if (pora()) await oddechKroku(); budzik.frustumCulled = false; if (pora()) await oddechKroku(); budzik.renderOrder = -60; if (pora()) await oddechKroku(); budzik.raycast = () => undefined; if (pora()) await oddechKroku(); budzik.userData.pomocniczy = true;
  if (pora()) await oddechKroku(); budzik.onBeforeRender = (r, s, c) => { const f = r.info.render.frame; if (f !== klatka) { klatka = f; krok(r, s, c); } for (const o of zywe) (o.userData.krokZywy as () => void)(); }; if (pora()) await oddechKroku(); glowna.add(budzik);
  if (pora()) await oddechKroku(); krok(); if (pora()) await oddechKroku(); wspolneKsztalty(root);
  if (pora()) await oddechKroku(); return {
    parametry: p,
    ustawEmocje(e: EmocjaTwarzy, czas = 0.3) { cel = morfyMimiki(p.mimika, e); tempo = 3 / Math.max(0.05, czas); if (zywa) zywa.emocja = e; },
    mrugnij() { mrug = 0.16; zywa?.mrugnij(); },
    zywa: zywa ?? undefined,
    ustawMowe(w) { mowa = w; },
    zwolnij() { mapaLod?.zwolnij(); glowna.onBeforeRender = stary; budzik.removeFromParent(); kartyW?.removeFromParent(); for (const m of nowe) m.dispose(); },
  };
}

/** Linia włosów (elewacja w funkcji azymutu) — lustro GLSL liniaT (twarzKolor). */
function liniaWlosowJS(az: number, p: ParametryTwarzy): number {
  const a = (az * 180) / Math.PI, L = (x: number, y: number, t: number) => x + (y - x) * t; let h: number;
  if (a < 25) h = L(29, 28, a / 25); else if (a < 45) h = L(28, 23, (a - 25) / 20); else if (a < 58) h = L(23, 12, (a - 45) / 13);
  else if (a < 66) h = L(12, -8, (a - 58) / 8); else if (a < 72) h = L(-8, -26, (a - 66) / 6); else if (a < 110) h = L(-26, -24, (a - 72) / 38);
  else if (a < 150) h = L(-24, -40, (a - 110) / 40); else h = L(-40, -46, (a - 150) / 30);
  const t = Math.min(1, Math.max(0, (a - 40) / 35)), przod = 1 - t * t * (3 - 2 * t);
  return (h * Math.PI) / 180 + p.linia * przod + p.zakola * 0.26 * Math.exp(-(((a - 40) / 16) ** 2)) + p.zakola * 0.05 * przod;
}
/** 2.1.20 (sesja 5): poziomy LOD 1/2 (scalony strój — atrybut _czesc): czapka włosów wg linii włosów osoby (zakola, łysina, uszy —
 *  jak farba w shaderze twarzy, w wierzchołkach) i oczy (tęczówka z DNA, białko) — bez przeskoku koloru głowy przy zmianie poziomu. */
const WLOSY_LOD = new WeakSet<THREE.BufferAttribute>();
/** Ile włosów (0–1) jest w tym miejscu czaszki na dalszych planach: linia włosów osoby, uszy, łysina, kark (układ portretu). */
function kryciaWlosowLod(x: number, y: number, z: number, p: ParametryTwarzy, lysy: boolean): number {
  if (lysy) return 0; const ss = (e0: number, e1: number, v: number) => { const t = Math.min(1, Math.max(0, (v - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
  const qy = y - 0.012, qz = z + 0.072, r = Math.hypot(x, qy, qz), el = Math.asin(Math.max(-1, Math.min(1, qy / r))), az = Math.abs(Math.atan2(x, qz));
  let w = ss(-0.012, 0.012, el - liniaWlosowJS(az, p) + 0.04) * ss(1.0, 1.35, Math.hypot((Math.abs(x) - 0.077) / 0.021, (y + 0.011) / 0.042, (z + 0.08) / 0.031));
  if (p.lysina > 0) { const d = Math.acos(Math.max(-1, Math.min(1, (qy * 0.97 - qz * 0.24) / r))); w *= ss(p.lysina - 0.1, p.lysina + 0.08, d); }
  // 2.1.27: długie włosy i dredy (bez kart na LOD 2 na słabym profilu) — obrys schodzi z tyłu głowy niżej (do karku), barwa z połyskiem (o ton jaśniejsza), żeby z daleka nie zlewała się ze skórą jak łysina; krótkie fryzury bez zmian
  const dol = p.dlugosc >= DLUGIE_WLOSY_DALEKO && az > 1.6 ? -0.2 : -0.11; return w * ss(dol, dol + 0.025, y);
}
function kolorujLod(root: THREE.Object3D, p: ParametryTwarzy, kW: THREE.Color, kS: THREE.Color, lysy: boolean): void {
  const ss = (e0: number, e1: number, x: number) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
  const iris = new THREE.Color().setRGB(p.oczy[0], p.oczy[1], p.oczy[2], THREE.SRGBColorSpace), bial = new THREE.Color(0.78, 0.74, 0.7), c = new THREE.Color();
  const kWD = kW.clone().lerp(new THREE.Color(1, 1, 1), 0.015), jS = Math.min(1, (kS.r * 0.3 + kS.g * 0.6 + kS.b * 0.1) / 0.4); // połysk długich włosów z daleka (2.1.27); jasność skóry
  root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.userData.czesc === "SkoraLod") rysyLod(m, p, kW, kS, lysy); });
  root.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh || m.userData.czesc !== "StrojLod") return;
    const P = m.geometry.getAttribute("position"), nr = m.geometry.getAttribute("_czesc"), K = m.geometry.getAttribute("color") as THREE.BufferAttribute | undefined; if (!nr || !K) return;
    if (!WLOSY_LOD.has(P as THREE.BufferAttribute)) { // bryła włosów 4 mm nad czaszką (raz na siatkę): rzadka siatka planu przecinała się ze skórą — łatki na głowie
      WLOSY_LOD.add(P as THREE.BufferAttribute); const N = m.geometry.getAttribute("normal"); for (let i = 0; i < P.count; i++) if (Math.round(nr.getX(i)) === 9) P.setXYZ(i, P.getX(i) + N.getX(i) * 0.004, P.getY(i) + N.getY(i) * 0.004, P.getZ(i) + N.getZ(i) * 0.004); P.needsUpdate = true; }
    // grafika 4K: poza linią włosów (czoło, skronie, uszy, łysina) bryła włosów chowa się pod czaszką — widać skórę, nie pas pomalowany na jej kolor
    const NW = m.geometry.getAttribute("normal"), D = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { D[i * 3] = P.getX(i); D[i * 3 + 1] = P.getY(i); D[i * 3 + 2] = P.getZ(i); } m.geometry.setAttribute("position", new THREE.BufferAttribute(D, 3));
    for (let i = 0; i < P.count; i++) {
      const n = Math.round(nr.getX(i)); if (n !== 9 && n !== 10) continue;
      const x = (P.getX(i) - DOPAS_T.x) * DOPAS_S, y = (P.getY(i) - DOPAS_T.y) * DOPAS_S, z = (P.getZ(i) - DOPAS_T.z) * DOPAS_S;
      if (n === 10) { const os = Math.hypot(Math.abs(x) - 0.0296, y + 0.003); c.copy(bial).lerp(iris, os < 0.008 ? 0.8 : 0.35).multiplyScalar(0.3 + 0.12 * jS); } // z daleka oko to ciemniejsza plamka (tęczówka, rzęsy i cień powiek razem), nie białe „ślepia”
      else {
        const w = kryciaWlosowLod(x, y, z, p, lysy), dlugie = p.dlugosc >= DLUGIE_WLOSY_DALEKO && !lysy;
        const w2 = (1 - ss(0.3, 0.7, w)) * 0.016; D[i * 3] -= NW.getX(i) * w2; D[i * 3 + 1] -= NW.getY(i) * w2; D[i * 3 + 2] -= NW.getZ(i) * w2; c.copy(dlugie ? kWD : kW);
      }
      K.setXYZ(i, c.r, c.g, c.b);
    }
    K.needsUpdate = true;
  });
}

/** Dalsze plany: brwi i zarost osoby w kolorach wierzchołków skóry (mnożnik barwy) — w kadrze TV widać, kto ma brodę, a twarz nie jest pusta. */
function rysyLod(m: THREE.Mesh, p: ParametryTwarzy, kW: THREE.Color, kS: THREE.Color, lysy = false): void {
  const P = m.geometry.getAttribute("position"), nr = m.geometry.getAttribute("_czesc"), K = m.geometry.getAttribute("color") as THREE.BufferAttribute | undefined; if (!nr || !K) return; const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const fW = [kW.r / Math.max(0.03, kS.r), kW.g / Math.max(0.03, kS.g), kW.b / Math.max(0.03, kS.b)].map((v) => Math.max(0.04, Math.min(1.4, v)));
  const f = [kW.r / Math.max(0.03, kS.r), kW.g / Math.max(0.03, kS.g), kW.b / Math.max(0.03, kS.b)].map((v) => Math.max(0.14, Math.min(0.95, v * 0.85))), br = p.zarost > 0 ? (p.zarost >= 2 ? 0.7 + 0.3 * p.zarostDl : 0.32 + 0.34 * p.zarostDl) : p.zarostCien * 0.14; // siła jak z bliska (pomiar kolorSkory: broda)
  for (let i = 0; i < P.count; i++) { if (Math.round(nr.getX(i)) !== 0 || P.getY(i) < 1.6) continue; const x = (P.getX(i) - DOPAS_T.x) * DOPAS_S, y = (P.getY(i) - DOPAS_T.y) * DOPAS_S, z = (P.getZ(i) - DOPAS_T.z) * DOPAS_S, ax = Math.abs(x); { const wl = kryciaWlosowLod(x, y, z, p, lysy); if (wl > 0.3) { const u = ss(0.3, 0.8, wl); K.setXYZ(i, 1 - u + u * fW[0], 1 - u + u * fW[1], 1 - u + u * fW[2]); continue; } } /* pod bryłą włosów czaszka w kolorze włosów: rzadkie trójkąty przecinały się i do czasu mapy twarzy z tyłu głowy prześwitywały łaty skóry */ if (z < -0.08) continue;
    const yb = 0.0128 + 0.0024 * Math.sin(Math.min(1, Math.max(0, (ax - 0.012) / 0.036)) * 2.5), b = z > -0.02 ? Math.exp(-(((y - yb) / 0.0062) ** 2)) * ss(0.006, 0.014, ax) * (1 - ss(0.046, 0.056, ax)) * 0.62 * Math.min(1, p.brwiGest) : 0;
    const z0 = p.zarost === 2 ? 1 - ss(0.024, 0.036, ax) : 1, zr = y < -0.030 ? Math.max(maskaBrody(x, y, z), Math.exp(-(((y + 0.0475) / 0.005) ** 2)) * (1 - ss(0.018, 0.026, ax)) * (z > 0 ? 1 : 0)) * z0 * br * (1 - 0.75 * Math.exp(-((ax / 0.022) ** 2 + ((y + 0.0605) / 0.0065) ** 2))) : 0, w = Math.max(b, zr); if (w < 0.02) continue; K.setXYZ(i, 1 - w + w * f[0], 1 - w + w * f[1], 1 - w + w * f[2]); }
  K.needsUpdate = true;
}

/** 2.1.20 (E2): barwa tęczówki 3D — kolor oczu z portretu (paleta) z odcieniem i jasnością osoby (±) i siłą cieplejszego
 *  pierścienia przy źrenicy (heterochromia centralna) — deterministycznie z morfów tożsamości: dwie osoby o tym samym
 *  „kolorze oczu” nie mają identycznych tęczówek. */
export function teczowka4k(p: ParametryTwarzy): { kolor: [number, number, number]; srodek: number } {
  let h = 0; for (const [k, v] of Object.entries(p.morfy)) { if (/^(e_|m_)/.test(k)) continue; h = (((h * 31 + Math.round(v * 997) + k.length) % 1000003) + 1000003) % 1000003; } // zawsze ≥ 0 (ujemne morfy)
  const r1 = (h % 1000) / 1000, r2 = ((h / 1000) % 1000) / 1000, r3 = ((h * 7) % 997) / 997;
  const j = 0.88 + 0.24 * r1, c = p.oczy;
  const kolor = [c[0] * j * (0.95 + 0.1 * r3), c[1] * j, c[2] * j * (1.05 - 0.1 * r3)].map((x) => Math.min(1, x)) as [number, number, number];
  return { kolor, srodek: 0.2 + 0.45 * r2 };
}

/** 2.1.20: oczy postaci 4K — gałka (tekstura: białko, rąbek, tęczówka w skali szarości w kanale A) barwiona kolorem oczu z DNA,
 *  rogówka przezroczysta i lśniąca (odblask światła, wilgoć). */
function oczyPostaci4k(root: THREE.Object3D, p: ParametryTwarzy, nowe: THREE.Material[], zu?: UniformyZywe) {
  root.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh) return;
    const c = (m.userData.czesc as string | undefined) ?? (m.material as THREE.Material).name;
    if (c === "Oczy") {
      const zr = m.material as THREE.MeshStandardMaterial; if (zr.userData.oczy4k) return;
      const mat = new THREE.MeshStandardMaterial({ map: zr.map, roughness: 0.75, metalness: 0, envMapIntensity: 0.12 }); // białko matowe pod rogówką: blik daje rogówka/film łzowy, nie odbicie studia w pasach
      // tekstura oka (scripts/postac4k/tekstury.py): białko RGB; w tęczówce R = jasność zrębu (włókna, krypty, kołnierz),
      // B = 1 − promień w tęczówce (1 źrenica … 0 rąbek), A = maska tęczówki ze źrenicą. Kolor z DNA (sRGB), środek cieplejszy (barwnik przy źrenicy).
      const tk = teczowka4k(p);
      const uT = { value: new THREE.Color().setRGB(tk.kolor[0], tk.kolor[1], tk.kolor[2], THREE.SRGBColorSpace) }, uS = { value: tk.srodek };
      const uG = zu ? podlaczGalki(m, zu.uZWzrok) : null; // G50: obrót gałki za wzrokiem (twarzMeczu/galkiOczne)
      mat.onBeforeCompile = (sh) => { sh.uniforms.uTecz = uT; sh.uniforms.uSrodek = uS; if (uG) doklejGalki(sh, uG);
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vPO;").replace("#include <begin_vertex>", uG ? "#include <begin_vertex>\nvPO = (galkaM() * vec4(position, 1.0)).xyz; // cień powieki zostaje przy powiece" : "#include <begin_vertex>\nvPO = position;");
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec3 uTecz;\nuniform float uSrodek;\nvarying vec3 vPO;")
          .replace("#include <map_fragment>", `#ifdef USE_MAP
// źrenica w dziennym świetle: ok. 2,5–3 mm (w teksturze 36% tęczówki, jak o zmroku) — wzór włókien rozciągnięty do środka
vec2 cI = distance(vMapUv, vec2(0.2881, 0.7080)) < distance(vMapUv, vec2(0.7051, 0.2949)) ? vec2(0.2881, 0.7080) : vec2(0.7051, 0.2949), dI = vMapUv - cI; float rI = length(dI) / 0.11523, rI2 = rI < 0.27 ? rI * 1.27 : 0.37 + (rI - 0.27) * 0.863;
vec4 tO = textureGrad(map, rI < 1.0 ? cI + dI * (rI2 / max(rI, 1e-4)) : vMapUv, dFdx(vMapUv) * 0.45, dFdy(vMapUv) * 0.45); // ostrzejsza próbka: z kilku metrów tęczówka mieszała się z białkiem i ciemnobrązowe oczy robiły się jasnoszare
float rT = 1.0 - pow(tO.b, 0.4545), gT = tO.r; // tekstura sRGB → B z powrotem w skali liniowej promienia
float lT = dot(uTecz, vec3(0.3, 0.55, 0.15)); vec3 srodek = mix(uTecz, vec3(0.42, 0.27, 0.1) * mix(0.2, 1.0, smoothstep(0.02, 0.16, lT)), uSrodek); // cieplejszy środek przy źrenicy; w ciemnobrązowych oczach też ciemny (jasny bursztyn robił z nich oczy piwne)
vec3 tecz = mix(srodek, uTecz, smoothstep(0.15, 0.5, rT)) * (0.25 + 1.0 * gT);
tecz *= 1.35 * mix(1.3, 1.0, smoothstep(0.01, 0.10, lT)) /* ciemny brąz też ma być widoczny */ * (1.0 - 0.82 * smoothstep(0.80, 0.99, rT)) * smoothstep(0.265, 0.30, rI); // rogówka zbiera światło jak soczewka: na zdjęciach w dzień widać kolor tęczówki, ciemny, cienki rąbek i czarną źrenicę
{ float zI = max(tecz.g, tecz.b), nI = clamp((zI - tecz.r) / max(zI, 1e-3), 0.0, 1.0); tecz = mix(tecz, vec3(dot(tecz, vec3(0.3, 0.55, 0.15))) * vec3(0.98, 1.0, 1.03), 0.76 * nI); } // niebieskie i zielone oczy ludzi są szaroniebieskie i szarozielone; czysty błękit wyglądał jak szkła kontaktowe
vec3 bial = mix(tO.rgb * vec3(0.70, 0.645, 0.60), vec3(0.2, 0.18, 0.17), clamp(tO.a * 300.0, 0.0, 1.0)); /* białko nie jest białe: na zdjęciach ma jasność skóry policzka albo mniejszą */ // brzeg maski: rąbek, nie kodowane kanały
diffuseColor.rgb *= mix(bial, tecz, tO.a);
#endif
// okluzja oczodołu (gałka w pozycji spoczynkowej modelu: środek ±0,0329 / 1,7691): cień powieki górnej i rzęs, ciemniejsze kąciki
float dyO = vPO.y - 1.7691, dxO = abs(abs(vPO.x) - 0.0329);
float cpO = (1.0 - 0.45 * smoothstep(-0.0022, 0.0034, dyO)) * (1.0 - 0.5 * smoothstep(0.0018, 0.0046, dyO)) * (1.0 - 0.22 * smoothstep(-0.0028, -0.0058, dyO)) * (1.0 - 0.5 * smoothstep(0.0055, 0.0135, dxO)); // cień górnej powieki i rzęs na gałce, ciemniejsze kąciki
#ifdef USE_MAP
cpO = mix(cpO, sqrt(cpO), 0.7 * tO.a); // tęczówka leży głębiej i dostaje światło przez całą rogówkę: cień powieki słabszy niż na białku
#endif
diffuseColor.rgb *= cpO;`)
          // 2.1.20 (E2, oczy wg N10 — „martwe”): wilgotny refleks (catchlight) w układzie kamery — ostry blik źródła światła u góry z boku
          // i miękki połysk filmu łzowego; blik rogówki z mapy otoczenia/światła kierunkowego bywał niewidoczny (kąt, brak mapy). Pod powieką
          // górną (dyO > 0) wygaszony — cień powieki na gałce zostaje. Lustro TSL: portyPostaci.oczy4k (emissiveNode)
          .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
{ vec3 nO = normalize(normal); float ckl = pow(max(dot(nO, normalize(vec3(-0.115, 0.055, 0.992))), 0.0), 1200.0) * 1.35; // jeden jasny blik przy górnym brzegu źrenicy (ok. 1,2 mm), nie szklista plama

  totalEmissiveRadiance += vec3(ckl) * (1.0 - smoothstep(0.004, 0.007, vPO.y - 1.7691)); }`); doklejOsloneOka(sh, "galka", "vPO.y - 1.7691"); };
      mat.customProgramCacheKey = () => (uG ? "oczy4k-22g" : "oczy4k-22"); oznaczTSL(mat, "oczy4k", { uTecz: uT, uSrodek: uS, ...(uG ?? {}) }); /* port WebGPU: portyPostaci.oczy4k */ mat.userData.oczy4k = true; nowe.push(mat); m.material = mat; m.receiveShadow = false; // cień powieki = okluzja w shaderze (mapa cieni na małej gałce dawała pasy)
    } else if (c === "Rzesy") {
      const zr = m.material as THREE.Material; if (zr.userData.oczy4k) return;
      // rzęsy: kolor włosów przyciemniony (rzęsy są ciemniejsze od włosów; siwieją późno), lekki połysk keratyny
      const w = new THREE.Color().setRGB(...barwaWlosow3D(p.wlosy), THREE.SRGBColorSpace).multiplyScalar(0.42);
      const mat = new THREE.MeshStandardMaterial({ color: w, roughness: 0.7, envMapIntensity: 0.4, metalness: 0, side: THREE.DoubleSide });
      mat.userData.oczy4k = true; nowe.push(mat); m.material = mat; m.castShadow = false;
    } else if (c === "Rogowka") {
      const zr = m.material as THREE.MeshStandardMaterial; if (zr.userData.oczy4k) return;
      // rogówka i film łzowy: sam odblask dodawany do gałki (baza czarna, dodawanie) — biała baza z kryciem 10% robiła z oka „mleczną” szybę bez źrenicy
      const mat = new THREE.MeshPhysicalMaterial({ color: 0x000000, transparent: true, blending: THREE.AdditiveBlending, roughness: 0.03, metalness: 0, depthWrite: false, envMapIntensity: 0.3 /* odbicie nieba na rogówce zakrywało tęczówkę — oczy były szkliste i prawie białe */, ior: 1.376 });
      let galka: THREE.BufferGeometry | undefined; root.traverse((x) => { const q = x as THREE.Mesh; if (!galka && q.isMesh && q.userData.czesc === "Oczy") galka = q.geometry; });
      const uG = zu && galka ? podlaczGalki(m, zu.uZWzrok, galka) : null; // G50: rogówka obraca się razem z gałką, blik idzie z okiem
      mat.onBeforeCompile = (sh) => { if (uG) doklejGalki(sh, uG);
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying float vYO;").replace("#include <begin_vertex>", uG ? "#include <begin_vertex>\nvYO = (galkaM() * vec4(position, 1.0)).y - 1.7691;" : "#include <begin_vertex>\nvYO = position.y - 1.7691;");
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vYO;"); doklejOsloneOka(sh, "rogowka", "vYO"); };
      mat.customProgramCacheKey = () => (uG ? "rogowka4k-3g" : "rogowka4k-3"); if (uG) oznaczTSL(mat, "rogowka4k", uG);
      mat.userData.oczy4k = true; nowe.push(mat); m.material = mat; m.renderOrder = 2; m.castShadow = false;
    } else if (c === "Zeby" || c === "Jezyk") {
      // grafika 4K: brzeg górnych siekaczy 2,5 mm niżej — jak u człowieka tuż pod górną wargą (dotąd uśmiech i krzyk odsłaniały tylko dolne zęby). Geometria wspólna: raz
      { const gz = m.geometry; if (!gz.userData.zebyNizej) { gz.userData.zebyNizej = true; gz.translate(0, -0.0025, 0); } }
      const zr = m.material as THREE.MeshStandardMaterial; if (zr.userData.oczy4k) return;
      // 2.1.20 (G5.16): zęby i język z pomocników MakeHuman (CC0). Zęby: kość słoniowa (nie biel, nie szarość), z wiekiem z DNA
      // cieplejsze i żółtsze; przygaszone, bo wnętrze ust jest w cieniu (bez „świecących” zębów). Język: ciemnoróżowy, wilgotny
      const wiek = Math.max(16, Math.min(80, p.wiek ?? 28)), st = Math.max(0, Math.min(1, (wiek - 25) / 45));
      const mat = c === "Zeby"
        // sesja 5 (24.12): z teksturą łuku z generatora (tekstura_zebow: 16 zębów, szczeliny, dziąsło, brzeg sieczny) — bez niej
        // zęby były jednolitym pasem; kolor = mnożnik wieku na teksturze (szkliwo w teksturze już kremowe)
        ? new THREE.MeshStandardMaterial({ map: zr.map ?? null, color: zr.map ? new THREE.Color().setRGB(1.0 - 0.03 * st, 1.0 - 0.06 * st, 1.0 - 0.12 * st, THREE.SRGBColorSpace)
          : new THREE.Color().setRGB(0.9 - 0.04 * st, 0.87 - 0.06 * st, 0.8 - 0.1 * st, THREE.SRGBColorSpace), roughness: 0.24, metalness: 0, envMapIntensity: 0.4 })
        : new THREE.MeshStandardMaterial({ color: new THREE.Color().setRGB(0.66, 0.41, 0.39, THREE.SRGBColorSpace), roughness: 0.38, metalness: 0, envMapIntensity: 0.4 });
      // grafika 4K: osobne korony, dziąsło u nasady, język z brodawkami, ciemno w głębi (twarzMeczu/usta4k); bez uniformów twarzy (dawny widok) — sama mapa łuku
      if (zu) { if (c === "Zeby") doklejZeby(mat, p.morfy, p.skora[0] * 0.3 + p.skora[1] * 0.55 + p.skora[2] * 0.15, wiek, zu.uZUsta); else doklejJezyk(mat, p.morfy, zu.uZUsta); }
      mat.userData.oczy4k = true; nowe.push(mat); m.material = mat; m.castShadow = false;
    }
  });
}

/** Średni kolor twarzy na teksturze skóry modeli (policzki/czoło MakeHuman) — do przeliczenia karnacji na mnożnik tekstury. */
const BAZA_TWARZY = new THREE.Color("#d6a07c");
/** Karnacja osoby (sRGB → liniowy THREE.Color) z opalenizną — jak na portrecie 3D. */
export function kolorSkory3D(p: ParametryTwarzy): THREE.Color {
  const j0 = p.skora[0] * 0.3 + p.skora[1] * 0.55 + p.skora[2] * 0.15, o = (p.opalenizna > 0 ? p.opalenizna : p.opalenizna * 0.2 /* blada: tylko odrobinę jaśniejsza */) * Math.min(1, Math.max(0.25, (j0 - 0.3) / 0.35)) /* na ciemnej skórze opalenizna prawie nie zmienia barwy */, r = Math.min(1, p.skora[0] * (1 - o * 0.28)), g = Math.min(1, p.skora[1] * (1 - o * 0.46)), b = Math.min(1, p.skora[2] * (1 - o * 0.64)) /* mocna opalenizna (0,5): o 14, 23 i 32% ciemniej — dawniej 6, 9 i 12%, nie było jej widać */, l = r * 0.3 + g * 0.55 + b * 0.15, t = Math.min(1, Math.max(0, (l - 0.5) / 0.22)), d = 0.24 * (1 - t * t * (3 - 2 * t)); // śniada i ciemna skóra mniej nasycona (melanina gasi czerwień — bez pomarańczu)
  const jc = 1 + 0.15 * (1 - Math.min(1, Math.max(0, (l - 0.24) / 0.2))); // najciemniejsza karnacja jaśniejsza o jedną trzecią (liniowo): w cieniu trybun ginęły rysy
  const br = 1 - Math.min(1, Math.max(0, (l - 0.24) / 0.2)); // ciemna skóra jest brązowa, nie czerwonawa: kąt barwy ok. 65° (pomiary: PMC3465481), a krew z map skóry i tak dokłada czerwień
  return new THREE.Color().setRGB((r + (l - r) * d) * jc * (1 - 0.012 * br), (g + (l - g) * d) * jc * (1 + 0.032 * br), (b + (l - b) * d) * jc * (1 - 0.03 * br), THREE.SRGBColorSpace);
}
/** Sesja 5 (agent F): maks. albedo (liniowe, kanał najjaśniejszy) skóry twarzy postaci 4K — skóra jasna ~0,55–0,65 w czerwieni (dobrane zrzutami: 0,62 — twarz nadal blada). */
export const ALBEDO_SKORY_MAKS = 0.56;
/** Pas twarzy na siatce skóry 4K (pozycja spoczynkowa, m) — średnia tekstury twarzy do granicy albedo. */
const PAS_TWARZY_4K = { y: [1.68, 1.82] as [number, number], xMax: 0.06, nzMin: 0.4 };
/** Mnożnik dla materiału z teksturą skóry: tekstura × mnożnik ≈ karnacja osoby. */
/** Gęstość kart włosów postaci 4K w planie średnim (twarzZywa: poziom 1). */
const LOD_SREDNI_4K = 0.6;
const OST_WLOSY = { t: -1e9 };
/** Pusty trójkąt, który nic nie rysuje — tylko jego onBeforeRender jest wołany w każdej klatce, w której widać twarz. */
const BUDZIK = { geo: new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(9), 3)), mat: new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false, side: THREE.DoubleSide }) }; BUDZIK.mat.name = "krokTwarzy";
export function mnoznikSkory(p: ParametryTwarzy): THREE.Color {
  const c = kolorSkory3D(p);
  return new THREE.Color(Math.min(1.35, c.r / BAZA_TWARZY.r), Math.min(1.35, c.g / BAZA_TWARZY.g), Math.min(1.35, c.b / BAZA_TWARZY.b));
}
/** Kolor włosów z siwizną (jak w portrecie: siwe pasma mieszane do jasnej szarości). */
export function kolorWlosow3D(p: ParametryTwarzy): THREE.Color {
  const sw = p.siwizna, w = barwaWlosow3D(p.wlosy);
  return new THREE.Color().setRGB(w[0] * (1 - sw) + 0.66 * sw, w[1] * (1 - sw) + 0.65 * sw, w[2] * (1 - sw) + 0.63 * sw, THREE.SRGBColorSpace);
}
/** Czy na modelu „czapka” włosów ma być w kolorze skóry (łysy, ogolony, mocno łysiejący) — ta sama reguła co portret. */
/** Od tej długości fryzury (ParametryTwarzy.dlugosc) karty włosów zostają też na LOD 2 (2.1.27). MODEL. */
export const DLUGIE_WLOSY_DALEKO = 0.5;
export function lysyModel(p: ParametryTwarzy): boolean { return p.fryzura === 3 || p.lysina > 0.55 || p.dlugosc < 0.3; }

/** Kolor skóry osoby (sRGB hex) — do materiałów, które nie są głową (np. dłonie, przedramiona). */
export function kolorSkory(osoba: OsobaTwarzy): string {
  return "#" + kolorSkory3D(parametryTwarzy(uzupelnijOsobe(osoba))).getHexString(THREE.SRGBColorSpace);
}
/** Kolor włosów osoby (z siwizną) i czy jest łysa/ogolona — dla starszego API stworzModel (opcje wlosy/lysy). */
export function wlosyOsoby(osoba: OsobaTwarzy): { wlosy: string; lysy: boolean } {
  const p = parametryTwarzy(uzupelnijOsobe(osoba));
  return { wlosy: "#" + kolorWlosow3D(p).getHexString(THREE.SRGBColorSpace), lysy: lysyModel(p) };
}
