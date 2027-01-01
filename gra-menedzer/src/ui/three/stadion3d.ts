import { stronaSektoraGosci } from "../../data/ksztaltyStadionow";
import { klasySasiadow } from "../../engine/generatorKibicow/reakcje";
import { rozlozWidownie } from "./rozlozWidownie";
import { flagaRozna, type WiatrRozny } from "./detaleBoiska";
// Stadion 3D budowany z danych klubu (Three.js): murawa z pasami koszenia, linie, bramki z siatkami, trybuny wg pojemności
// (klasa B — ławeczka i barierki, Ekstraklasa — 4 trybuny + narożniki + drugi poziom), dach, maszty oświetleniowe,
// bandy reklamowe z nazwami sponsorów, tablica wyników, kibice (instancje), otoczenie miasto/wieś, place budowy.
import { postacOsoby } from "./osoby3d";
import * as THREE from "three";
import { anizotropia4k, dostosujTeksture, zrodlo4k } from "../jakosc4k/tekstury3d"; import { cechyUrzadzenia, mapaCieni, parametryAktywne, tlumProfilu } from "../jakosc4k/profil"; // 2.1.18: fundament 4K — rozdzielczość i anizotropia wg profilu
import { KIBICE_ATLAS, KIBICE_KOL, KIBICE_MASKA, KIBICE_N, KIBICE_WIER } from "./zasoby/kibice";
import { KRZESLA_TEX } from "./zasoby/krzesla";
import { TRAWA_TEX } from "./zasoby/trawa";
import { BETON_PH_TEX, BLACHA_PH_TEX } from "./zasoby/konstrukcjePHDane"; // sesja 7: baza z Blendera + detal Poly Haven (CC0)
import { BLACHA_TRAPEZ_TEX, BLACHA_TRAPEZ_FAL } from "./zasoby/blachaTrapezDane"; // sesja 7: profil blachy trapezowej spodu dachów (ambientCG, CC0)
import type { Klub, StanGry } from "../../engine/types";
import type { Budowa } from "../../engine/budowy";
import { barwyKlubu, podobneBarwy } from "../../data/barwy";
import { ksztaltOgolny, ksztaltRealny, ksztaltZDachami } from "./ksztaltTrybun";
import { COFNIECIE_RZEDU, DL, SZ, DL as DL_SC, SZ as SZ_SC, DACH_FALE, Geo, frontBoku, kolor, budujTrybuny, type MiejscaKibicow, type Strona, type Trybuny3D } from "./trybuny3d";
import { typOtoczenia, zbudujOtoczenieKlubu } from "./otoczenie3d";
import { dodajDetale, dnaStadionu, lokalneFirmy, paletaBand, type OprawaTablicy } from "./detaleStadionu";
import { czesciDetalu } from "./zasobyBlender";
import { dzisiaj } from "../../engine/dzien";
const miesiacGry = (s: StanGry | null) => { try { return s ? dzisiaj(s).data.getMonth() + 1 : 9; } catch { return 9; } };
import { materialMurawy, ustawMurawe, wariantKoszenia } from "./zasoby/murawa";
import { ODSTEP_BAND, prostokatPokrywy, swiatloOpadu, type Opad } from "./pokrywaSniegu";
import { rysujReklame, zaladujReklamy } from "./zasoby/reklamy";
import { siatkaDlaStadionu, siatkaNaBramke, type SiatkaBramki } from "./siatkaBramki";
import { IFAB, planLinii, szerLiniiPx, zZaLawkami, type StrefaLawek } from "./liniiBoiska";
import { PAS_ZA_BRAMKA } from "../../engine/ukladTrybun";
import { dodajMiniMiasto } from "./miniMiasto/scena3d";
import { zbudujMaszt } from "./maszt3d";
import { UKLAD_MECZ3D, zbudujLawkeRezerwowych, zbudujStanowiskoCzwartego } from "./lawkaRezerwowych3d";
// układ ławek: po scaleniu sesji 4 — lawkiSzczebla(klub.poziom) z src/ui/mecz3d/lawki.ts (miejsca, odLinii, naOsobe, srodekLawki)
const UKLAD_LAWEK = UKLAD_MECZ3D;
import { dodajSponsorowStadionu, ledBand, planBand, rotacjaBand, sponsorzyBand } from "./sponsorzyStadionu3d";
import { atlasBand, geometriaBand, type SegmentBandy } from "./bandyScalone";
import { rekwizytyKibicow, type Rekwizyty } from "./zasoby/flagi";
import { teksturaFlagiKraju } from "./zasoby/flagaKraju3d";
import { naPodlodze, PRZED_KRZESLEM, GLSL_RUCH, GLSL_UKLAD_DEKL, podlaczRuchTlumu, U_CIEN, U_LATA, geometriaKibica3D, kibicElity, wybierzListe, indeksKibicaLod, materialKibica3D } from "./zasoby/kibic3d";
import { GLSL_UBIOR, GLSL_UBIOR_DEKL, U_UBIOR, czapkiZDaty, rozroznijSasiadow, ubiorKibica, uniformyBarw, wielkoscMlyna, zimaZDaty, type BarwyKadryKibicow, type TypKibica } from "./zasoby/ubiorKibicow";
import { kulturaTrybun } from "../../engine/flagi";
import { dataGry } from "../../engine/extranet";
import { dnaTla, profilWygladu } from "../../engine/dna";
import { nrKibicaMlyna, osobaTla } from "../../engine/budowaGra";
import { plecTla, ustawSezonWidowni } from "../../engine/generatorStarzenia/tlo";

export { DL, SZ, ustawWymiaryBoiska } from "./trybuny3d";
/** Wyposażenie boiska, które WOLNO postawić w pasie bezpieczeństwa wokół pola gry (bramki, chorągiewki, ławki rezerwowych,
 *  bandy, barierki, piłkochwyty, maty/ścianka/tunel sponsorów, ludzie) — tester kolizji (scripts/studio-grafiki/generatory/stadiony/kolizjeBoiska.ts) pomija je w pasie;
 *  każda inna bryła (trybuny, budynki, kontenery, tablice, maszty, otoczenie OSM) musi stać poza boiskiem z pasem 6 m / 7,5 m. */
/** Kafel tłumu: własne dane osób, wspólne wierzchołki kibica (kopia na każdy kafel zajmowała kilkanaście MB). */
function wspolnaSiatka(g: THREE.BufferGeometry): THREE.BufferGeometry { const w = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) w.setAttribute(k, a); w.setIndex(g.index); w.boundingBox = g.boundingBox; w.boundingSphere = g.boundingSphere; return w; }
/** światło odbite od murawy na spodzie dachu wg pory; zwiedzanie zmienia je razem z porą (zwiedzanie/pora.ts) */
export const ODBICIE_DACHU = { dzien: 0.32, wieczor: 0.14, noc: 0.03 } as const;
export function oznaczWyposazenie<T extends THREE.Object3D>(o: T, rodzaj: string): T { o.userData.wyposazenie = rodzaj; return o; }

/** Warstwa podłoża pod inną płaszczyzną (odstęp kilku cm): polygonOffset odsuwa ją w buforze głębi — bez migotania z daleka. */
export function podklad<M extends THREE.Material>(m: M, poziom: number): M { m.polygonOffset = true; m.polygonOffsetFactor = poziom; m.polygonOffsetUnits = poziom; return m; }
function rng(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
}
const canvas = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };

/** Tekstura murawy: pasy koszenia w kratkę, źdźbła trawy, wytarcia w polach karnych i bramkowych (zużycie w sezonie),
 *  ślady sędziów liniowych, ostre linie. `lekka` = mniejsza rozdzielczość dla telefonów. */
const _cacheMurawy = new Map<string, THREE.CanvasTexture>();
/** Tekstura murawy z pamięci podręcznej (generowanie 42 tys. kresek blokowało wątek przy każdym otwarciu meczu). */
/** Wariant murawy z DNA stadionu i ligi: liczba pasów koszenia, kratka, krzywe linie malowane wapnem (niższe ligi), kałuże po deszczu. */
interface WariantMurawy { pasy: number; kratka: boolean; krzywe: number; kaluze: boolean; ziarno: number; lysiny: number }
function wariantMurawy(klub: Klub, deszcz: boolean): WariantMurawy {
  const r = dnaStadionu("murawa:" + klub.nazwa), p = klub.poziom;
  return { pasy: [12, 14, 16, 18, 18, 20, 22, 24][Math.floor(r() * 8)], kratka: p <= 4 ? r() < 0.7 : r() < 0.25, krzywe: p >= 7 ? 0.25 + r() * 0.35 : 0, // tylko klasy A/B/C i subtelnie; wyżej linie proste i ostre
    kaluze: deszcz && p >= 4 && r() < (p >= 6 ? 0.85 : 0.45), ziarno: Math.floor(r() * 1e6), lysiny: p >= 7 ? 1.25 : p >= 5 ? 1.05 : 0.85 };
}
function teksturaMurawy(sztuczna: boolean, zuzycie: number, snieg: boolean, lekka = false, w?: WariantMurawy): THREE.CanvasTexture {
  const wr = w ?? { pasy: 18, kratka: true, krzywe: 0, kaluze: false, ziarno: 1, lysiny: 1 };
  const k = `${sztuczna}|${Math.round(zuzycie * 20)}|${snieg}|${lekka}|${zrodlo4k(664 / 1024)}|${JSON.stringify(wr)}|${DL}x${SZ}`; let t = _cacheMurawy.get(k);
  if (!t) { if (_cacheMurawy.size > 3) _cacheMurawy.clear(); t = rysujMurawe(sztuczna, Math.round(zuzycie * 20) / 20, snieg, lekka, wr); _cacheMurawy.set(k, t); }
  return t;
}
function rysujMurawe(sztuczna: boolean, zuzycie: number, snieg: boolean, lekka = false, w: WariantMurawy = { pasy: 18, kratka: true, krzywe: 0, kaluze: false, ziarno: 1, lysiny: 1 }): THREE.CanvasTexture {
  const S = lekka ? 1 : Math.max(1, Math.round(zrodlo4k(664 / 1024) / 1024)), c = canvas(1024 * S, 664 * S), g = c.getContext("2d")!; const W = c.width, H = c.height;
  const a = sztuczna ? "#2f8f45" : "#3c9c41", b = sztuczna ? "#2a8340" : "#327f36";
  const PASY = w.pasy; let hz = w.ziarno; const los = () => { hz = (Math.imul(hz ^ (hz >>> 15), 2246822507) + 0x9e3779b9) | 0; return ((hz >>> 0) % 10000) / 10000; };
  for (let i = 0; i < PASY; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect((i * W) / PASY, 0, W / PASY + 1, H); }
  // koszenie w poprzek (subtelna kratka — jak na stadionach zawodowych)
  if (!sztuczna && w.kratka) for (let j = 0; j < 10; j++) if (j % 2) { g.fillStyle = "rgba(0,0,0,0.045)"; g.fillRect(0, (j * H) / 10, W, H / 10 + 1); }
  // szum trawy
  const img = g.getImageData(0, 0, W, H);
  for (let i = 0; i < img.data.length; i += 4) { const n = (Math.random() - 0.5) * 16; img.data[i] += n * 0.5; img.data[i + 1] += n; img.data[i + 2] += n * 0.35; }
  g.putImageData(img, 0, 0);
  // źdźbła (krótkie kreski jaśniejsze/ciemniejsze)
  const zdzbla = lekka ? 9000 : 42000;
  g.lineWidth = S * 0.9;
  for (let i = 0; i < zdzbla; i++) {
    const x = Math.random() * W, y = Math.random() * H, l = (1.5 + Math.random() * 3) * S, kat = -Math.PI / 2 + (Math.random() - 0.5) * 0.9;
    g.strokeStyle = Math.random() < 0.5 ? "rgba(170,230,120,0.10)" : "rgba(10,50,15,0.12)";
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(kat) * l, y + Math.sin(kat) * l); g.stroke();
  }
  // lekkie przyciemnienie przy liniach bocznych (cień trybun, mniej słońca)
  const vg = g.createLinearGradient(0, 0, 0, H); vg.addColorStop(0, "rgba(0,0,0,0.10)"); vg.addColorStop(0.12, "rgba(0,0,0,0)"); vg.addColorStop(0.88, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,0.10)");
  g.fillStyle = vg; g.fillRect(0, 0, W, H);
  // wytarcia (łysiny): pola karne, bramkowe, środek, ścieżki liniowych — rosną z zużyciem
  zuzycie = Math.min(1, zuzycie * w.lysiny);
  if (!sztuczna && zuzycie > 0.05) {
    const lys = (cx: number, cy: number, rx: number, ry: number, siła: number) => {
      const gr = g.createRadialGradient(cx, cy, 2, cx, cy, Math.max(rx, ry));
      gr.addColorStop(0, `rgba(122,96,58,${Math.min(0.8, siła)})`); gr.addColorStop(0.6, `rgba(110,100,60,${Math.min(0.4, siła * 0.5)})`); gr.addColorStop(1, "rgba(120,95,55,0)");
      g.fillStyle = gr; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.fill();
    };
    lys(30 * S, 332 * S, 46 * S, 70 * S, zuzycie * 1.1); lys(994 * S, 332 * S, 46 * S, 70 * S, zuzycie * 1.1);
    lys(110 * S, 332 * S, 80 * S, 120 * S, zuzycie * 0.8); lys(914 * S, 332 * S, 80 * S, 120 * S, zuzycie * 0.8);
    lys(512 * S, 332 * S, 70 * S, 90 * S, zuzycie * 0.7);
    g.fillStyle = `rgba(120,100,60,${Math.min(0.25, zuzycie * 0.35)})`; g.fillRect(256 * S, 4 * S, 512 * S, 6 * S); g.fillRect(256 * S, H - 10 * S, 512 * S, 6 * S);
  }
  // kałuże po deszczu: pola bramkowe, przy linii bocznej (niższe ligi — gorszy drenaż)
  if (w.kaluze && !snieg) for (let i = 0; i < 7; i++) {
    const cx = (los() < 0.6 ? (los() < 0.5 ? 0.04 + los() * 0.1 : 0.86 + los() * 0.1) : 0.2 + los() * 0.6) * W, cy = (0.25 + los() * 0.5) * H, rx = (18 + los() * 40) * S, ry = (10 + los() * 22) * S;
    const gr = g.createRadialGradient(cx, cy, 1, cx, cy, rx); gr.addColorStop(0, "rgba(70,80,82,0.75)"); gr.addColorStop(0.7, "rgba(80,90,85,0.55)"); gr.addColorStop(1, "rgba(60,70,50,0)");
    g.fillStyle = gr; g.beginPath(); g.ellipse(cx, cy, rx, ry, los() * 3, 0, Math.PI * 2); g.fill();
    g.fillStyle = "rgba(230,240,255,0.18)"; g.beginPath(); g.ellipse(cx - rx * 0.2, cy - ry * 0.25, rx * 0.35, ry * 0.2, 0, 0, Math.PI * 2); g.fill(); // odbicie nieba
  }
  if (snieg) { g.fillStyle = "rgba(245,248,255,0.85)"; g.fillRect(0, 0, W, H); } // pokrywa jednolita na całej płycie (jak w PBR)
  // linie boiska (ostre, z delikatną poświatą); w niższych ligach malowane wapnem — krzywe, szersze, z przerwami
  const cl = w.krzywe > 0 ? canvas(W, H) : null, gL = g; const gli = cl ? cl.getContext("2d")! : g;
  { const g = gli;
  // linie z planu Przepisu 1 (liniiBoiska.ts — ten sam co shader murawy PBR): środek linii 6 cm od granicy pola gry, 12 cm
  // szerokości (min. 2 px); wcześniej ramka 0,5 m w głąb boiska (bramka za linią bramkową), linie ~35 cm i pola karne za szerokie
  const sx = W / DL, sy = H / SZ, X = (x: number) => (x + DL / 2) * sx, Y = (z: number) => (z + SZ / 2) * sy;
  g.strokeStyle = snieg ? "#ff5a1f" : "rgba(255,255,255,0.95)"; g.lineWidth = szerLiniiPx(W, DL) + w.krzywe * 1.2 * S; g.lineCap = "round";
  g.shadowColor = snieg ? "rgba(255,90,31,0.4)" : "rgba(255,255,255,0.35)"; g.shadowBlur = 2 * S;
  g.fillStyle = g.strokeStyle as string;
  for (const e of planLinii(DL, SZ)) {
    g.beginPath();
    if (e.rodzaj === "ramka") { g.strokeRect(X(e.cx - e.hx), Y(e.cz - e.hz), 2 * e.hx * sx, 2 * e.hz * sy); continue; }
    if (e.rodzaj === "odcinek") { g.moveTo(X(e.x0), Y(e.z0)); g.lineTo(X(e.x1), Y(e.z1)); g.stroke(); continue; }
    if (e.rodzaj === "luk") { g.ellipse(X(e.cx), Y(e.cz), e.r * sx, e.r * sy, 0, e.a0, e.a1); g.stroke(); continue; }
    g.ellipse(X(e.cx), Y(e.cz), Math.max(e.r * sx, 1.5 * S), Math.max(e.r * sy, 1.5 * S), 0, 0, Math.PI * 2); g.fill();
  }
  g.shadowBlur = 0; }
  if (cl) { // przesunięcie pasami (falujące linie) + wytarcia farby
    const tmp = canvas(W, H), gt = tmp.getContext("2d")!, n = 14, amp = w.krzywe * 1.6 * S;
    let f0 = los() * 6;
    for (let i = 0; i < n; i++) { const x0 = (i * W) / n; gt.drawImage(cl, x0, 0, W / n + 1, H, x0, Math.sin(f0 + i * 0.7) * amp, W / n + 1, H); }
    const gc = cl.getContext("2d")!; gc.clearRect(0, 0, W, H); f0 = los() * 6;
    for (let j = 0; j < n; j++) { const y0 = (j * H) / n; gc.drawImage(tmp, 0, y0, W, H / n + 1, Math.sin(f0 + j * 0.9) * amp, y0, W, H / n + 1); }
    gc.globalCompositeOperation = "destination-out"; for (let i = 0; i < 260 * w.krzywe; i++) { gc.fillStyle = `rgba(0,0,0,${0.3 + los() * 0.6})`; gc.beginPath(); gc.arc(los() * W, los() * H, (1 + los() * 4) * S, 0, Math.PI * 2); gc.fill(); }
    gL.globalAlpha = 0.88; gL.drawImage(cl, 0, 0); gL.globalAlpha = 1;
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; dostosujTeksture(t, undefined, { nazwa: "murawa-plotno", scena: "stadion" }); if (lekka) t.anisotropy = Math.min(4, t.anisotropy); return t;
}

/** Wypukłość trawy (bump) — drobny szum, powtarzany; nadaje murawie fakturę w świetle reflektorów i niskiego słońca. */
function teksturaFaktury(): THREE.Texture {
  // źdźbła trawy wyrenderowane w Blenderze (mapa wysokości) — powtarzane na całym boisku
  const t = new THREE.TextureLoader().load(TRAWA_TEX); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(70, 45); t.anisotropy = Math.max(8, anizotropia4k()); return t;
}

/** Trawa wokół boiska: pasy koszenia i szum (powtarzana). */
function teksturaOtoczeniaBoiska(snieg: boolean): THREE.CanvasTexture {
  const c = canvas(256, 256), g = c.getContext("2d")!;
  g.fillStyle = "#357f39"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#2f7533"; g.fillRect(0, 0, 128, 256);
  const img = g.getImageData(0, 0, 256, 256);
  for (let i = 0; i < img.data.length; i += 4) { const n = (Math.random() - 0.5) * 18; img.data[i] += n * 0.5; img.data[i + 1] += n; img.data[i + 2] += n * 0.35; }
  g.putImageData(img, 0, 0);
  if (snieg) { g.fillStyle = "rgba(245,248,255,0.85)"; g.fillRect(0, 0, 256, 256); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 6); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** Bramka z siatką (słupki 12 cm, 7,32 × 2,44 m). */
export function bramka(strona: -1 | 1, siatka: boolean, kolorSiatki = "255,255,255", wzorS?: SiatkaBramki): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0.2 });
  // Przepis 1: 7,32 m między WEWNĘTRZNYMI krawędziami słupków, 2,44 m od murawy do SPODU poprzeczki, słupki (12 cm) na linii
  // bramkowej — tylna krawędź słupka = zewnętrzna krawędź linii (x = ±DL/2); siatka zaczyna się za słupkami (x = 0 grupy)
  const r = IFAB.bramka.slupek / 2, W = IFAB.bramka.szer, H = IFAB.bramka.wys, x0 = -strona * r;
  const cyl = (len: number) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), mat);
  const s1 = cyl(H + 2 * r); s1.position.set(x0, (H + 2 * r) / 2, -W / 2 - r); const s2 = cyl(H + 2 * r); s2.position.set(x0, (H + 2 * r) / 2, W / 2 + r);
  const p = cyl(W + 4 * r); p.rotation.x = Math.PI / 2; p.position.set(x0, H + r, 0);
  s1.name = s2.name = "slupek"; p.name = "poprzeczka";
  for (const m of [s1, s2, p]) { m.castShadow = true; g.add(m); }
  if (siatka) {
    siatkaNaBramke(g, wzorS ?? { wzor: "kwadrat", kolor: kolorSiatki, grubosc: 2 }, strona); // wzór, kolor i napięcie siatki: siatkaBramki.ts (engine/osrodek)
  }
  g.position.set((strona * DL) / 2, 0, 0);
  return g;
}

/** Sterowanie bandami LED (szczebel centralny): przewijanie reklam i animacja „GOOOL!” w barwach strzelców. */
export interface Ledy { aktualizuj: (dt: number) => void; gol: (kolor: string, akcent: string, napis?: string) => void;
  /** plansza rozgrywek (oprawaRozgrywek: paleta + nazwa na belkę) — stała, bez migania, na `czas` s (wyjście drużyn, 2. połowa) */ plansza: (tlo: string, akcent: string, napis: string, czas?: number) => void;
  /** sesja 7: stadion „czysty” (UEFA / PP od 1/4 / kadry) — treść gola w barwach rozgrywek (engine/reklamyStadionu/ledTresc) */ czysty?: boolean }

/** Bandy reklamowe wokół pola gry (LED z rotacją z umów / drukowane). Eksport dla hali i plaży (sesja 3): `pole` — wymiary pola
 *  (domyślnie boisko sceny DL × SZ), bandy w odległości `odl` od linii. */
export function zbudujBandy(sponsorzy: string[], led: boolean, odl = 4, paleta?: string[], czasy?: number[], pole?: { dl: number; sz: number }, strefa: StrefaLawek[] = []): { g: THREE.Group; ledy?: Ledy } {
  return bandy(sponsorzy, led, odl, paleta, strefa, czasy, pole); /* sesja 3: `strefa` — ławki hali/plaży (bandy za wiatami, wolna strefa zmian) */
}
function bandy(sponsorzy: string[], led: boolean, odl = 4, paleta = ["#f4f4f0", "#1e3d8f", "#c8102e", "#f2c230"], strefa: StrefaLawek[] = [], czasy?: number[], pole?: { dl: number; sz: number }): { g: THREE.Group; ledy?: Ledy } {
  const DL = pole?.dl ?? DL_SC, SZ = pole?.sz ?? SZ_SC; // lokalnie: wymiary pola (hala/plaża) albo boiska sceny
  const g = new THREE.Group();
  const lista = (sponsorzy.length ? sponsorzy : ["Twoja reklama tutaj"]).slice(0, led ? 8 : 16); // LED: ≤ 8 plansz w rotacji
  // LED (sesja 7, 4K): plansze 1024×128 px w siatce 4 × 2 (tekstura 4096×256 — limit tekstur telefonu); przewijanie planszy A → B
  // liczone w shaderze (uvLed): wszystkie bandy w jednym rytmie. Mipmapy z ciągłych pochodnych (bez szwu na granicy komórek).
  let pas: THREE.CanvasTexture | undefined, golTex: THREE.CanvasTexture | undefined, golCanvas: HTMLCanvasElement | undefined;
  const matyLed: THREE.MeshStandardMaterial[] = [];
  const LW = 1024, LH = 128, LKOL = 4;
  const nLed = Math.max(4, lista.length), lWier = Math.ceil(nLed / LKOL);
  const uLed = { uSlotA: { value: 0 }, uSlotB: { value: 1 }, uE: { value: 0 }, uKol: { value: LKOL }, uWier: { value: lWier }, uPas: { value: 1 } };
  if (led) {
    const c = canvas(LW * LKOL, LH * lWier), x = c.getContext("2d")!;
    const siatka = () => { x.fillStyle = "rgba(0,0,0,0.32)"; for (let px = 0; px < c.width; px += 4) x.fillRect(px, 0, 1, c.height); for (let py = 0; py < c.height; py += 4) x.fillRect(0, py, c.width, 1); }; // diody ekranu LED
    // projekty marek (atlas 1024×128 / w locie); gdy atlas jeszcze się wczytuje — przerysowanie po wczytaniu
    const rysujPas = () => { let wszystkie = true; for (let i = 0; i < nLed; i++) wszystkie = rysujReklame(x, lista[i % lista.length], (i % LKOL) * LW, Math.floor(i / LKOL) * LH, LW, LH) && wszystkie; return wszystkie; };
    if (!rysujPas()) void zaladujReklamy().then(() => { rysujPas(); siatka(); if (pas) pas.needsUpdate = true; });
    siatka();
    pas = new THREE.CanvasTexture(c); pas.colorSpace = THREE.SRGBColorSpace; pas.anisotropy = 8;
    golCanvas = canvas(LW, LH); golTex = new THREE.CanvasTexture(golCanvas); golTex.colorSpace = THREE.SRGBColorSpace; golTex.anisotropy = 8;
  }
  // wszystkie segmenty jako JEDNA siatka (bandyScalone: 1 wywołanie rysowania); drukowane — wspólny atlas canvas
  let i = 0; const segs: SegmentBandy[] = [];
  const segment = (x: number, z: number, rot: number, w: number) => { segs.push({ x, z, rot, w, i: i++ % lista.length }); };
  const W = 10;
  // 2.1.24 (sesja 3, wyjście drużyn): przy wylocie tunelu (środek linii bocznej od strony ławek, x = 0) przerwa w bandach jak na
  // prawdziwych stadionach — kolumny drużyn i rękaw tunelu nie przechodzą przez bandy (tylko boisko 11 × 11; hala/plaża — `pole`)
  const TUNEL = pole ? 0 : 2.2;
  const bliska = (x: number, w: number) => {
    const a = x - w / 2, b = x + w / 2; const z = (xx: number, ww: number) => zZaLawkami(strefa, xx, SZ / 2 + odl, ww / 2);
    if (!TUNEL || b <= -TUNEL || a >= TUNEL) { segment(x, z(x, w), Math.PI, w); return; }
    if (-TUNEL - a > 0.5) { const ww = -TUNEL - a, xx = a + ww / 2; segment(xx, z(xx, ww), Math.PI, ww); }
    if (b - TUNEL > 0.5) { const ww = b - TUNEL, xx = TUNEL + ww / 2; segment(xx, z(xx, ww), Math.PI, ww); }
  };
  for (let x = -DL / 2 + 5; x <= DL / 2 - 5; x += W) { segment(x, -SZ / 2 - odl, 0, W - 0.2); bliska(x, W - 0.2); }
  const zKonca = SZ >= 50 ? [-24, -14, 14, 24] : [-SZ / 4, SZ / 4]; // za bramkami: po dwie bandy z każdej strony bramki (hala: po jednej)
  for (const sx of [-1, 1]) for (const z of zKonca) segment(sx * (DL / 2 + (pole ? odl : 4.5)), z, sx * Math.PI / 2, Math.min(W - 0.2, SZ / 4));
  if (typeof document !== "undefined") {
    const at = led ? null : atlasBand(lista);
    const mat = led ? new THREE.MeshStandardMaterial({ map: pas, emissive: new THREE.Color(0xffffff), emissiveMap: pas, emissiveIntensity: 0.55, roughness: 0.5 }) : new THREE.MeshStandardMaterial({ map: at!.tex, roughness: 0.6 });
    if (led) {
      matyLed.push(mat); mat.userData.tekstury = [pas, golTex]; // plansza „GOL!” podmieniana w locie — zwalniana z materiałem
      mat.onBeforeCompile = (sh) => { // sesja 7: rotacja w siatce plansz (uvLed); tryb planszy pojedynczej (gol, rozgrywki): uPas = 0
        Object.assign(sh.uniforms, uLed);
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
uniform float uSlotA, uSlotB, uE, uKol, uWier, uPas;
vec2 uvLed(vec2 uv) {
  if (uPas < 0.5) return uv;
  float u = uv.x + uE; float s = u < 1.0 ? uSlotA : uSlotB; u = clamp(u < 1.0 ? u : u - 1.0, 0.001, 0.999);
  float kol = mod(s, uKol), wier = floor(s / uKol);
  return vec2((kol + u) / uKol, 1.0 - (wier + 1.0 - uv.y) / uWier);
}
vec4 probkaLed(sampler2D t, vec2 uv) { vec2 b = uPas < 0.5 ? uv : vec2(uv.x / uKol, uv.y / uWier); return textureGrad(t, uvLed(uv), dFdx(b), dFdy(b)); }`)
          .replace("#include <map_fragment>", THREE.ShaderChunk.map_fragment.replace("texture2D( map, vMapUv )", "probkaLed( map, vMapUv )"))
          .replace("#include <emissivemap_fragment>", THREE.ShaderChunk.emissivemap_fragment.replace("texture2D( emissiveMap, vEmissiveMapUv )", "probkaLed( emissiveMap, vEmissiveMapUv )"));
      };
      mat.customProgramCacheKey = () => "bandy-led-4k";
    }
    const m = new THREE.Mesh(geometriaBand(segs, at?.uv), mat); m.name = "bandy"; m.castShadow = true; g.add(m);
  }
  if (!led || !pas || !golTex || !golCanvas) return { g };
  // rytm: reklama stoi ~5 s, potem płynnie przesuwa się na następną (0,6 s)
  let tPas = 0, golT = 0, golKolor = "#c8102e", golAkcent = "#ffffff", golNapis = "GOOOL!", plansza = false;
  const rysujPlansze = () => { // tło z delikatnym gradientem, pasek akcentu, nazwa rozgrywek — przewijana w pętli wzdłuż bandy
    const x = golCanvas!.getContext("2d")!; x.setTransform(LW / 512, 0, 0, LH / 64, 0, 0); // sesja 7: rysunek w układzie 512×64, tekstura 1024×128 (4K)
    const gr = x.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, golKolor); gr.addColorStop(1, "#000000");
    x.fillStyle = golKolor; x.fillRect(0, 0, 512, 64); x.globalAlpha = 0.35; x.fillStyle = gr; x.fillRect(0, 0, 512, 64); x.globalAlpha = 1;
    x.fillStyle = golAkcent; x.fillRect(0, 56, 512, 8); x.fillRect(0, 0, 10, 64); x.fillRect(502, 0, 10, 64);
    x.font = "900 34px Arial"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(golNapis, 256, 30, 470);
    x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = "rgba(0,0,0,0.3)"; for (let px = 0; px < LW; px += 4) x.fillRect(px, 0, 1, LH);
    golTex!.needsUpdate = true;
  };
  const rysujGol = (faza: number) => {
    if (plansza) return;
    const x = golCanvas!.getContext("2d")!; const miga = Math.floor(faza * 6) % 2 === 0; x.setTransform(LW / 512, 0, 0, LH / 64, 0, 0);
    x.fillStyle = miga ? golKolor : golAkcent; x.fillRect(0, 0, 512, 64);
    x.fillStyle = miga ? golAkcent : golKolor; x.font = `900 ${golNapis.length > 10 ? 38 : 46}px Arial`; x.textAlign = "center"; x.textBaseline = "middle";
    x.fillText(golNapis, 256, 34, 400); x.fillText("★", 30, 34); x.fillText("★", 482, 34); // sesja 7: „GOL! NAZWISKO” mieści się między gwiazdami (bez nachodzenia)
    x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = "rgba(0,0,0,0.3)"; for (let px = 0; px < LW; px += 4) x.fillRect(px, 0, 1, LH);
    golTex!.needsUpdate = true;
  };
  const ledy: Ledy = {
    aktualizuj: (dt) => {
      if (golT > 0) {
        golT -= dt; rysujGol(4.5 - golT);
        if (golT <= 0) { plansza = false; uLed.uPas.value = 1; for (const m of matyLed) { m.map = pas!; m.emissiveMap = pas!; m.needsUpdate = true; } }
        return;
      }
      // sesja 7: czas ekspozycji planszy z rotacji LED (engine/reklamyStadionu/ledTresc — wartość umowy); brak — 5 s każda
      tPas += dt; const T = (j: number) => czasy?.[j % lista.length] ?? 5;
      let cyklT = 0; for (let j = 0; j < nLed; j++) cyklT += T(j) + 0.6;
      let w = tPas % cyklT, slot = 0; while (slot < nLed - 1 && w >= T(slot) + 0.6) { w -= T(slot) + 0.6; slot++; }
      const przejscie = w > T(slot) ? (w - T(slot)) / 0.6 : 0, e = przejscie * przejscie * (3 - 2 * przejscie);
      uLed.uSlotA.value = slot; uLed.uSlotB.value = (slot + 1) % nLed; uLed.uE.value = e; // sesja 7: przewijanie w shaderze (uvLed)
    },
    gol: (kolor, akcent, napis = "GOOOL!") => {
      plansza = false; golKolor = kolor; golAkcent = akcent; golNapis = napis; golT = 4.5; rysujGol(0); uLed.uPas.value = 0;
      for (const m of matyLed) { m.map = golTex!; m.emissiveMap = golTex!; m.needsUpdate = true; }
    },
    plansza: (tlo, akcent, napis, czas = 8) => {
      if (golT > 0 && !plansza) return; // nie przerywa animacji gola
      plansza = true; golKolor = tlo; golAkcent = akcent; golNapis = napis; golT = czas; rysujPlansze(); uLed.uPas.value = 0;
      for (const m of matyLed) { m.map = golTex!; m.emissiveMap = golTex!; m.needsUpdate = true; }
    },
  };
  return { g, ledy };
}

/** Wysokość kamery orbitalnej podglądu (tło menu, start podglądu stadionu) nad sceną stadionu: nad wysoką misą (dach > 30 m)
 *  kamera wznosi się (do ~42°), żeby krawędź dachu nie zasłaniała murawy. `y` — wysokość z dotychczasowej formuły. */
export function wysokoscKameryOrbity(grupa: THREE.Object3D, r: number, y: number): number {
  const h = (grupa.userData.wysokoscTrybun as number | undefined) ?? 0;
  return h <= 30 ? y : Math.max(y, r * Math.min(0.9, ((h - 30) / 30) * 0.9));
}
export interface OpcjeStadionu { /** budowa w krokach (scena meczu: Stadion3D.kroki wykonywane po kolei z przerwą na klatkę);
  bez tej opcji — jednym ciągiem jak dotąd (podglądy, menu, stara scena, testy) */ wKrokach?: boolean; wiatrRozny?: WiatrRozny; noc: boolean; wieczor?: boolean; snieg: boolean; deszcz: boolean; widzowie: number; budowy?: Budowa[]; lekka?: boolean;
  /** P6: mini-miasto dnia meczowego wokół stadionu (bramy, kasy, parkingi, budki) — tylko widok stadionu z menu */ miniMiasto?: boolean;
  /** mróz w dniu meczu (temperatura ≤ 0 °C z pogody meczu) — zasuwa dach rozsuwany jak deszcz i śnieg */ mroz?: boolean;
  /** 2.1.20 (sesja 5, G5.18): kibice 3D (postać 4K) w bliskich rzędach także w trybie lekkim — budżet osób na klatkę i zasięg [m]
   *  od kamery (dalej sylwetki z atlasu). Brak: z profilu jakości (tlumProfilu), w trybie lekkim bez kibiców 3D jak dotąd. */ kibice3d?: { budzet: number; zasieg: number };
  /** rodzaj tablicy wyników z oprawy szczebla meczu (realizmMeczu) — brak: z DNA obiektu */ tablica?: "telebim" | "elektroniczna" | "reczna" | "brak";
  /** mecz reprezentacji: barwy i koszulki kibiców gospodarzy i gości (ui/kibice/ubiorKadry) */ kadry?: [BarwyKadryKibicow | undefined, BarwyKadryKibicow | undefined];
  /** kibice gości w sektorze gości (róg trybuny za bramką gości): barwy i liczba — reagują osobno (emocje gości) */ goscie?: { kolory: [string, string]; /** mecz z kosą: szerszy pas buforowy */ kosa?: boolean; ile: number; /** P6: kibice reprezentacji — prawdziwa flaga państwa na kijach */ kraj?: string; /** mecz zgody: kibice obu klubów przemieszani w młynie, klatka gości pusta */ razem?: boolean };
  /** 2.2.0: grupy zgód i układów wspierające gospodarzy (w młynie) i gości (w ich sektorze) — w barwach swoich klubów */ przyjaciele?: { dom: [string, string][]; gosc: [string, string][]; /** ZG2: ilu przyjechało z każdej ekipy */ ileDom?: number[]; ileGosc?: number[] } }
/** Bieżące zachowanie trybun (Mecz3D → stadion): emocje gości, doping w rytmie, „och”, gwizdy. */
export interface ReakcjeTrybun { emG?: number; doping?: number; dopingG?: number; takt?: number; och?: number; gwizdy?: number; /** SW1: waga ostatniego gola gospodarzy i gości 0…1 (remis, prowadzenie — większa) */ waga?: [number, number] }
const OS_Y = new THREE.Vector3(0, 1, 0);
let _tekstKib: THREE.CanvasTexture | null = null;
/** Sylwetka kibica (głowa + tułów) — biała z przezroczystością; kolor koszulki/szalika nadaje kolor instancji. */
function teksturaKibica(): THREE.Texture {
  if (_tekstKib || typeof document === "undefined") return _tekstKib ?? new THREE.Texture();
  const c = document.createElement("canvas"); c.width = 32; c.height = 64; const g = c.getContext("2d")!;
  g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(16, 13, 7, 8, 0, 0, Math.PI * 2); g.fill(); // głowa
  g.beginPath(); g.moveTo(3, 64); g.lineTo(4, 34); g.quadraticCurveTo(16, 22, 28, 34); g.lineTo(29, 64); g.closePath(); g.fill(); // tułów
  g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(4, 40, 24, 3); // cień kołnierza
  _tekstKib = new THREE.CanvasTexture(c); _tekstKib.colorSpace = THREE.SRGBColorSpace; return _tekstKib;
}
/** Kibice z Blendera: atlas 16 osób (kobiety/mężczyźni, różny wiek i karnacja); ubranie góry barwione kolorem instancji
 *  (barwy klubu, szaliki, koszulki), spodnie ciemne, twarz i włosy bez zmian. aKafel = numer osoby w atlasie. */
/** próg LOD sprite'ów (m): bliżej kamery rysuje kibic 3D; 0 = wszyscy jako sprite (ustawiane w onBeforeRender siatki) */
const U_LOD_SPRITE = { value: 0 };
/** sesja 7: pasy koszenia w świetle jupiterów (wzorzec N4 @2:20 — wyraźne pasy): mocniejszy połysk nocą */
function nocnePasy(m: THREE.Material, k: number, kol = 1): THREE.Material { const U = m.userData.murawa as Record<string, THREE.IUniform> | undefined;
  if (U && k !== 1) U.uSheen.value *= k;
  // albedo darni stałe o każdej porze (uzgodnione z sesją 4): jasność nocą daje wyłącznie światło (jupitery, ekspozycja)
  if (U && kol !== 1) (U.uKol.value as THREE.Color).multiplyScalar(kol);
  return m; }
/** sesja 7: nocny spadek jasności trybun z wysokością (1 noc, 0,5 zmierzch, 0 dzień) — wspólny dla konstrukcji i krzesełek */
const U_NOC_WYS = { value: 0 };
/** sesja 7: siła rozproszonego światła jupiterów na tłumie dolnych rzędów nocą (kalibracja: porownanie-klatek ↔ N4) */
export const U_ROZBLASK = { value: 1.25 }; // 2.2.0: 0,8 → 1,25 — przy reflektorach trybuna jest czytelna także poza racami (MODEL)
function nocWysKrzesel(m: THREE.MeshStandardMaterial) {
  const prev = m.onBeforeCompile.bind(m), prevKey = m.customProgramCacheKey.bind(m); // łańcuch (mipMozaikiKrzesel z trybuny3d)
  m.onBeforeCompile = (sh, r) => { prev(sh, r);
    sh.uniforms.uNocWys = U_NOC_WYS;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying float vYw;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvec4 wpK = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nwpK = instanceMatrix * wpK;\n#endif\nvYw = (modelMatrix * wpK).y;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vYw; uniform float uNocWys;")
      .replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb *= mix(1.0, 0.6, smoothstep(3.0, 30.0, vYw) * uNocWys);");
  };
  m.customProgramCacheKey = () => prevKey() + "|krzesla-nocWys"; m.needsUpdate = true;
}
/** Ruch kibiców liczony w shaderze (wstawanie przy akcji, skoki po golu, młyn) — wspólne uniformy czasu i emocji. */
const U_KIB = { uCzas: { value: 0 }, uEmocje: { value: 0 }, uFala: { value: 0 }, uLatarki: { value: 0 }, uEmocjeG: { value: 0 }, uDoping: { value: 0 }, uDopingG: { value: 0 }, uTakt: { value: 2 }, uOch: { value: 0 }, uGwizdy: { value: 0 }, /** SW1: chwila ostatniego gola gospodarzy i gości (czas tłumu, 0 = brak) — część elity zdejmuje koszulki */ uGolD: { value: 0 }, uGolG: { value: 0 }, /** SW1: jaka część zdejmuje koszulki po tym golu — więcej po bramce na remis albo prowadzenie */ uWagaD: { value: 0.8 }, uWagaG: { value: 0.8 }, /** SW3: jaka część chętnych wchodzi na płot w spokojnej chwili meczu (derby i oprawa więcej) */ uPlotK: { value: 0.3 }, /** 1 = oprawa z szalików (oprawyKibicow.krokOpraw) */ uSzal: { value: 0 } };
let _texKib: [THREE.Texture, THREE.Texture] | null = null;
/** Materiał sylwetek z atlasu — osobny na trybunę (własny próg LOD `lodS`) i stadion (barwy klubu i gości: `barwy`
 *  z zasoby/ubiorKibicow.uniformyBarw), program wspólny (ten sam klucz). */
/** Sylwetka kibica z atlasu (impostor tłumu) — eksport dla hali i areny (sesja 3), ten sam materiał co na stadionie.
 *  Geometria: `geometriaSylwetkiKibica()`, atrybuty instancji: `atrybutyKibicow()`. `lodS.value` — promień LOD kibiców 3D
 *  (bliżej sylwetka się zwija, bo rysuje się kibic3d); 0 = zawsze sylwetka. */
export { materialKibica };
/** Wspólne uniformy animacji tłumu (uCzas, uEmocje, uFala, uDoping, uGwizdy…) — scena hali ustawia je co klatkę jak stadion. */
export const uniformyTlumu = () => U_KIB;
export const geometriaSylwetkiKibica = () => new THREE.PlaneGeometry(0.6, 1.2);
/** Atrybuty instancji sylwetek (n osób): aKafel (osoba w atlasie, +1000 = odbicie), aProg (próg wstawania; ujemny = młyn),
 *  aGosc (1 = sektor gości), aDna (ruch: faza, tempo, nerwowość, styl), aKurtka (kolor kurtki RGB 0..1). */
export function atrybutyKibicow(g: THREE.BufferGeometry, d: { kafel: Float32Array; prog: Float32Array; gosc?: Float32Array; dna: Float32Array; kurtka: Float32Array }): THREE.BufferGeometry {
  const n = d.kafel.length;
  g.setAttribute("aKafel", new THREE.InstancedBufferAttribute(d.kafel, 1)); g.setAttribute("aProg", new THREE.InstancedBufferAttribute(d.prog, 1));
  g.setAttribute("aGosc", new THREE.InstancedBufferAttribute(d.gosc ?? new Float32Array(n), 1)); g.setAttribute("aDna", new THREE.InstancedBufferAttribute(d.dna, 4));
  g.setAttribute("aKurtka", new THREE.InstancedBufferAttribute(d.kurtka, 3));
  return g;
}
function materialKibica(lodS: { value: number } = U_LOD_SPRITE, barwy: Record<string, THREE.IUniform> = uniformyBarw("#c8102e", "#ffffff")): THREE.MeshLambertMaterial {
  if (!_texKib) { const ld = new THREE.TextureLoader(); const mp = ld.load(KIBICE_ATLAS); mp.colorSpace = THREE.SRGBColorSpace; mp.magFilter = THREE.LinearFilter; _texKib = [mp, ld.load(KIBICE_MASKA)]; }
  const [mapa, maska] = _texKib;
  const m = new THREE.MeshLambertMaterial({ map: mapa, alphaTest: 0.5, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uMaska = { value: maska }; podlaczRuchTlumu(sh.uniforms); sh.uniforms.uCzas = U_KIB.uCzas; sh.uniforms.uEmocje = U_KIB.uEmocje; sh.uniforms.uFala = U_KIB.uFala; sh.uniforms.uLatarki = U_KIB.uLatarki;
    for (const k of ["uEmocjeG", "uDoping", "uDopingG", "uTakt", "uOch", "uGwizdy", "uSzal"] as const) sh.uniforms[k] = U_KIB[k];
    sh.uniforms.uLodS = lodS; sh.uniforms.uCienK = U_CIEN; sh.uniforms.uNocWys = U_NOC_WYS; sh.uniforms.uRozbl = U_ROZBLASK; sh.uniforms.uZima = U_UBIOR.uZima; sh.uniforms.uCzapki = U_UBIOR.uCzapki; Object.assign(sh.uniforms, barwy);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying float vYk; varying vec4 vRk; varying vec2 vSy;\nattribute float aKafel; attribute float aProg; attribute float aGosc; attribute vec4 aDna; attribute vec3 aKurtka; uniform float uCzas; uniform float uEmocje; uniform float uFala; uniform float uLatarki; uniform float uEmocjeG; uniform float uDoping; uniform float uDopingG; uniform float uTakt; uniform float uOch; uniform float uGwizdy; uniform float uSzal; " + GLSL_UKLAD_DEKL + " uniform float uLodS; varying float vInd; varying float vLat; varying float vGosc; varying float vMlyn; varying vec3 vKurtka;")
      .replace("#include <begin_vertex>", `#include <begin_vertex>
// ruch z DNA kibica (wspólny z kibicem 3D: zasoby/kibic3d.ts) — siedzi / wstaje, skacze, kołysze się, doping, „och”, gwizdy
${GLSL_RUCH}
vMlyn = mlyn; vKurtka = aKurtka;
// pokrycie trybun (sesja 7, Lech–Cracovia 80%): kafel atlasu = głowa…połowa ud. Dawniej siedzący miał 0,79 m od −0,57 do +0,22 m
// względem punktu miejsca (stopień +0,45 m): czubek głowy 0,21 m nad siedziskiem (0,455), a wszystko poniżej siedziska zasłaniało
// samo krzesełko — z kamery TV widać było tylko głowy (kropki) na tle krzesełek. Teraz siedzący: dół kafla tuż nad siedziskiem,
// czubek głowy 0,87 m nad nim (dorosły 1,79 m: 0,85–0,90 m), stojący: czubek ~1,79 m nad stopniem (punkt instancji = stopień + 0,45).
float hK = mix(0.70, 1.0, wstal);
// EM1: widz z płaskiej sylwetki też podnosi ręce — kafel dostaje miejsce nad głową i po bokach, ręce rysuje fragment (vRk: rodzaj 1 obie w górze, 2 jedna, 3 dłonie na głowie, 4 w objęciach; siła; klask; strona)
vSy = vec2(position.x / 0.6 + 0.5, position.y / 1.2 + 0.5); vRk = vec4(0.0);
{ float kR = rkA.x > 0.5 && rkA.x < 2.5 ? 1.0 : abs(rkA.x - 3.0) < 0.5 ? 2.0 : rkA.x < 0.5 && rkA.z > 0.8 ? 3.0 : abs(rkA.x - 4.0) < 0.5 ? 4.0 : 0.0; if (kR > 0.0 && rkW > 0.02) { float sK = aKafel >= 1000.0 ? -1.0 : 1.0; vRk = vec4(kR, rkW, rkA.x > 1.5 && rkA.x < 2.5 ? 1.0 - rkJ.z : 0.55 + rkA.y * 2.0 + rkJ.y, fract(ind * 71.3) > 0.5 ? 1.0 : -1.0); vSy = (vSy - vec2(0.5, 0.0)) * vec2(1.7, kR < 2.5 ? 1.42 : 1.02) + vec2(0.5, 0.0); transformed.x *= 1.7; transformed.y = (transformed.y + 0.6) * (kR < 2.5 ? 1.42 : 1.02) - 0.6; vMapUv = vec2(((aKafel >= 1000.0 ? 1.0 - vSy.x : vSy.x) + kx) / ${KIBICE_KOL}.0, (vSy.y + (${KIBICE_WIER}.0 - 1.0 - ky)) / ${KIBICE_WIER}.0); } }
transformed.x += kol * (transformed.y + 0.6) + (fract(ind * 13.7) - 0.5) * 0.08 * (transformed.y + 0.6);
transformed.y = (transformed.y + 0.6) * hK + mix(0.03, 0.14, wstal) + skok;
#ifdef USE_INSTANCING
vec4 wpK = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
// sesja 7 (S4: pusta trybuna za bramką w planie TV, pełna w powtórce): sylwetka z atlasu to płaski kafel zwrócony do środka boiska —
// kamera TV z trybuny głównej widzi trybunę za bramką pod kątem ~80° (kafle prawie bokiem: z każdego kibica pionowa kreska,
// między nimi krzesełka), powtórka zza bramki — na wprost. Kafel obracamy wokół pionu ku kamerze tak, by odchylenie od linii
// wzroku nie przekraczało 30° (szerokość ≥ 87% kafla) — przód zostaje przodem, tył (kamera za trybuną) tyłem; z przodu bez zmian.
{ vec3 fW = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz, pW = (modelMatrix * wpK).xyz; vec2 dC = cameraPosition.xz - pW.xz;
  if (dot(fW.xz, fW.xz) > 1e-8 && dot(dC, dC) > 1e-4) {
    float th = atan(dC.x, dC.y) - atan(fW.x, fW.z); th = mod(th + 3.14159265, 6.2831853) - 3.14159265;
    float tyl = step(1.5707963, abs(th)); float thP = th - tyl * sign(th) * 3.14159265; // kąt do przodu albo do tyłu kafla
    float fi = thP - clamp(thP, -0.5235988, 0.5235988), cf = cos(fi), sf = sin(fi);
    transformed.xz = vec2(transformed.x * cf + transformed.z * sf, -transformed.x * sf + transformed.z * cf); } }
float dK = abs(mod(atan(wpK.x, wpK.z) - uCzas * 1.1 + 3.14159, 6.28318) - 3.14159);
float fala = uFala * smoothstep(0.5, 0.0, dK); transformed.y += fala * (0.45 + 0.6 * (1.0 - hK) + max(0.0, transformed.y - 0.4) * 0.25);
vYk = (modelMatrix * wpK).y;
if (uLodS > 0.0 && distance((modelMatrix * wpK).xyz, cameraPosition) < uLodS * (0.8 + 0.4 * aDna.x)) transformed = vec3(0.0); // blisko: kibic 3D (ten sam próg per kibic co w kibic3d.ts)
#endif`)
      .replace("#include <uv_vertex>", `#include <uv_vertex>\nfloat kx = mod(aKafel, ${KIBICE_KOL}.0), ky = floor(aKafel / ${KIBICE_KOL}.0);\nfloat ux = aKafel >= 1000.0 ? 1.0 - vMapUv.x : vMapUv.x; kx = mod(mod(aKafel, 1000.0), ${KIBICE_KOL}.0); ky = floor(mod(aKafel, 1000.0) / ${KIBICE_KOL}.0);\nvMapUv = vec2((ux + kx) / ${KIBICE_KOL}.0, (vMapUv.y + (${KIBICE_WIER}.0 - 1.0 - ky)) / ${KIBICE_WIER}.0);`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vYk; varying vec4 vRk; varying vec2 vSy; uniform float uCienK; uniform float uNocWys; uniform float uRozbl;\nuniform sampler2D uMaska; varying float vInd; varying float vLat; varying float vGosc; varying float vMlyn; varying vec3 vKurtka;\n" + GLSL_UBIOR_DEKL + GLSL_UBIOR)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
// sesja 7: nocą rozproszone światło jupiterów (odbite od murawy i band) na dolnych rzędach — wzorzec N4: jasne dolne rzędy, ciemna góra misy
// wzorzec Lech–Cracovia (26.12): górny poziom też w świetle (spadek do 0,45 jak albedo krzesełek — nocWysKrzesel 0,42), a jasność
// liczona z albedo sprzed przyciemnienia tłumu sceny (TV ×0,25 działało tylko na kibiców, nie na krzesełka: nocą jasne puste
// krzesełka i ciemni ludzie — trybuny „puste”); barwa po krokach sceny zostaje (ton sektora dalekiego tłumu), poza gośćmi
{ float lPo = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)), lPrzed = dot(albKib, vec3(0.2126, 0.7152, 0.0722));
  // pokrycie (sesja 7): ton sektora sceny TV (barwa gospodarzy) nocą robił z ciemnych kurtek niebieską fakturę jak krzesełka Lecha —
  // światło trybun bierze barwę w połowie z ubrania (ta sama jasność), sektor gości w całości
  vec3 kibNoc = mix(diffuseColor.rgb * min(6.0, lPrzed / max(lPo, 1e-4)), albKib, max(vGosc, 0.5));
  totalEmissiveRadiance += kibNoc * vec3(1.0, 0.96, 0.9) * uRozbl * uNocWys * mix(0.62, 1.0, 1.0 - smoothstep(3.0, 24.0, vYk)); }
totalEmissiveRadiance += diffuseColor.rgb * uCienK;
totalEmissiveRadiance += vec3(1.0, 0.97, 0.9) * vLat * smoothstep(0.06, 0.0, distance(fract(vMapUv * vec2(${KIBICE_KOL}.0, ${KIBICE_WIER}.0)), vec2(0.58, 0.64))) * 2.5;`)
      .replace("#include <color_fragment>", `float mk = texture2D(uMaska, vMapUv).r;
// UWAGA (three r170): we fragmencie kolor instancji to USE_COLOR — USE_INSTANCING_COLOR jest zdefiniowane tylko w wierzchołkach.
// Dawne „#ifdef USE_INSTANCING_COLOR” wyłączało tu cały ubiór: tłum z atlasu był jednolicie biały/beżowy (surowy atlas z Blendera).
#if defined(USE_INSTANCING_COLOR) || defined(USE_COLOR)
#define KIB_KOLOR
#endif
float yk = fract(vMapUv.y * ${KIBICE_WIER}.0), xk = fract(vMapUv.x * ${KIBICE_KOL}.0);
#ifdef KIB_KOLOR
// ubiór (zasoby/ubiorKibicow.ts): koszulka (kolor instancji) albo kurtka (aKurtka) wg pory roku, szalik na szyi w barwach
float kurtka = kurtkaKibica(vInd, vMlyn), szal = szalikKibica(vInd, vMlyn);
vec3 tulow = mix(vColor, vKurtka, kurtka);
float gora = smoothstep(0.38, 0.44, yk);
vec3 ubr = mix(mix(vec3(0.16, 0.19, 0.26), vec3(0.05, 0.05, 0.06), step(0.6, fract(vInd * 4.3))), tulow, gora); // dżinsy albo ciemne spodnie
// szalik: pas przy kołnierzu (prążki w poprzek) i u części zwisające końce na piersi (prążki wzdłuż)
float pasSz = smoothstep(0.615, 0.63, yk) * smoothstep(0.715, 0.7, yk);
float konce = step(0.5, fract(vInd * 2.31)) * smoothstep(0.08, 0.06, abs(xk - 0.5 - (fract(vInd * 6.1) - 0.5) * 0.06)) * smoothstep(0.46, 0.5, yk) * step(yk, 0.66);
float sz = szal * max(pasSz, konce);
ubr = mix(ubr, kolorSzalika(pasSz > 0.5 ? xk * 4.0 : yk * 18.0, vGosc), sz);
// kurtka: część osób atlasu (Blender) ma gołe ręce i nogi poza maską ubrania (top bez rękawów, szorty) — w kurtce rękawy i nogawki
// zakrywają je (poniżej ramion: rękaw / spodnie / rękawiczka), żeby w grudniu nikt nie stał „w krótkim rękawie”
float golK = kurtka * step(yk, 0.6) * (1.0 - mk);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)) * 1.08), golK);
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * ubr * 1.15, max(max(mk, golK), sz * step(0.6, yk)));
#endif
diffuseColor.rgb *= mix(0.82 + vInd * 0.36, 1.0, mk); // odcień skóry / włosów różny u każdego
#ifdef KIB_KOLOR
// czapka zimowa (mechanizm pogody → U_UBIOR.uCzapki): górna część głowy, barwy klubu / ciemna / jasna, czasem pas i pompon
float czap = czapkaKibica(vInd) * step(0.855 + (fract(vInd * 2.9) - 0.5) * 0.03, yk) * (1.0 - mk) * step(0.5, texture2D(map, vMapUv).a);
gSwoiC = max(step(0.5, vMlyn), vGosc); vec3 kc = kolorCzapki(vInd, vGosc);
kc = mix(kc, barwa2(vGosc), step(0.55, fract(vInd * 5.1)) * step(0.5, fract((yk - 0.855) * 16.0)) * 0.85); // pas
kc = mix(kc, barwa2(vGosc) * 0.5 + 0.45, step(0.968, yk) * step(0.4, fract(vInd * 9.3))); // pompon
diffuseColor.rgb = mix(diffuseColor.rgb, kc, czap);
if (!gl_FrontFacing) { // widok od tyłu (kamera za trybuną): plecy kurtki i tył głowy zamiast lustrzanej twarzy
  float glowa = smoothstep(0.62, 0.66, yk);
  vec3 wl = vec3(0.05 + 0.25 * fract(vInd * 3.3), 0.04 + 0.18 * fract(vInd * 3.3), 0.03 + 0.12 * fract(vInd * 3.3));
  diffuseColor.rgb = mix(tulow * 0.75 * (0.85 + 0.3 * vInd), mix(wl, kc, czap), glowa);
}
// daleki tłum (#56): sylwetka na kilka pikseli → zamiast migoczącego alphaTest (szum pojedynczych pikseli z kamery TV) gęsty,
// miękki „dywan” ludzi jak w transmisji: pełny kafel, ubranie (koszulka/kurtka), szalik, ciemniejszy dół (spodnie, cień rzędu
// niżej), głowa ze skórą/włosami z DNA albo czapką, wąska szczelina na górze (rytm rzędów). Bliżej (> ~12 px) — pełny detal atlasu.
{ float pxK = fwidth(vMapUv.y) * ${KIBICE_WIER}.0, dal = smoothstep(0.075, 0.2, pxK);
  // pokrycie trybun (sesja 7): w średnim LOD (kafel ~8–30 px) mipmapa alfy i alphaTest 0,5 zjadały ręce, boki tułowia i kolana
  // (kafel w pasie tułowia ma tylko ~65% pełnych pikseli) — między siedzącymi prześwitywały krzesełka. Tułów i kolana (pas
  // yk 0,1–0,64, 88% szerokości kafla ≈ 0,53 m: barki z rękami siedzącego) dopełniamy kurtką, zanim wejdzie „dywan” dalekiego tłumu.
  float wyp = smoothstep(0.035, 0.08, pxK) * (1.0 - dal) * step(abs(xk - 0.5), 0.44) * step(0.1, yk) * step(yk, 0.64) * step(diffuseColor.a, 0.5);
  if (wyp > 0.0) { diffuseColor.rgb = mix(tulow * (0.78 + 0.3 * vInd), vec3(0.05, 0.055, 0.07), smoothstep(0.36, 0.2, yk) * 0.85); diffuseColor.a = mix(diffuseColor.a, 1.0, wyp); }
  if (dal > 0.0) {
    vec3 dalK = tulow * (0.78 + 0.3 * vInd);
    dalK = mix(dalK, kolorSzalika(xk * 3.0, vGosc), szal * smoothstep(0.56, 0.6, yk) * 0.9);
    dalK = mix(dalK, vec3(0.05, 0.055, 0.07), smoothstep(0.36, 0.2, yk) * 0.85);
    vec3 glw = mix(mix(vec3(0.36, 0.25, 0.19), vec3(0.07, 0.055, 0.045), step(0.45, fract(vInd * 7.13))), kc, czapkaKibica(vInd));
    dalK = mix(dalK, glw, smoothstep(0.6, 0.7, yk) * 0.8);
    diffuseColor.rgb = mix(diffuseColor.rgb, dalK, dal);
    diffuseColor.a = mix(diffuseColor.a, step(yk, 0.9), dal); } }
#endif
if (vRk.x > 0.0) { // EM1: uniesione ręce sylwetki (metry w kaflu: x od osi, y od dołu kafla; barki 0,76, czubek głowy 1,17)
  if (vSy.x < 0.0 || vSy.x > 1.0 || vSy.y > 1.0) diffuseColor.a = 0.0;
  vec2 pR = vec2((vSy.x - 0.5) * 0.6, vSy.y * 1.2); float sR = pR.x > 0.0 ? 1.0 : -1.0; if (vRk.x < 1.5 || vRk.x > 2.5 || sR * vRk.w > 0.0) {
    pR.x = abs(pR.x); float roz = clamp(vRk.z, 0.0, 1.2); vec2 bR = vec2(0.17, 0.77), lR = vRk.x > 3.5 ? vec2(0.36, 0.72) : vRk.x > 2.5 ? vec2(0.33, 0.98) : vec2(0.25 + 0.09 * roz, 1.03), dR = vRk.x > 3.5 ? vec2(0.48, 0.8) : vRk.x > 2.5 ? vec2(0.11, 1.15) : vec2(0.05 + 0.33 * roz, 1.36 - 0.06 * roz);
    lR = mix(vec2(0.22, 0.52), lR, vRk.y); dR = mix(vec2(0.2, 0.3), dR, vRk.y); vec2 q1 = pR - bR, e1 = lR - bR, q2 = pR - lR, e2 = dR - lR; float t1 = clamp(dot(q1, e1) / dot(e1, e1), 0.0, 1.0), t2 = clamp(dot(q2, e2) / dot(e2, e2), 0.0, 1.0), d1 = length(q1 - e1 * t1) - 0.055, d2 = length(q2 - e2 * t2) - mix(0.046, 0.032, t2), d3 = length(pR - dR - normalize(e2) * 0.04) - 0.05, dd = min(d1, min(d2, d3)), pxR = fwidth(pR.y);
    if (dd < pxR * 0.35) { vec3 skR = vec3(0.56, 0.36, 0.27) * (0.85 + 0.3 * vInd), rkR = skR;
#ifdef KIB_KOLOR
      rkR = tulow * (0.8 + 0.3 * vInd); if (kurtka < 0.5 && t2 > 0.1) rkR = skR;
#endif
      diffuseColor.rgb = d3 < min(d1, d2) || t2 > 0.93 ? skR : d1 < d2 ? rkR : rkR; diffuseColor.a = 1.0; } } }
vec3 albKib = diffuseColor.rgb; // albedo kibica przed krokami sceny (np. przyciemnienie tłumu TV) — do nocnego światła trybun`);
  };
  m.customProgramCacheKey = () => "kibic-atlas";
  return m;
}
/** Obrys miejsc trybuny (wszystkie krzesełka, nie tylko zajęte) — do ustawiania opraw, transparentów i sektorówek na kibicach. */
export interface ObrysTrybuny { klucz: string; min: THREE.Vector3; max: THREE.Vector3; srX: number; srZ: number }
export interface Stadion3D { /** grupa otoczenia (miasto/wieś/OSM) — klin kamery TV */ otoczenie?: THREE.Object3D; /** obrysy trybun z miejscami (S, N, W, E, narożniki…) */ obrysy?: ObrysTrybuny[]; grupa: THREE.Group; kibice?: THREE.InstancedMesh; kibiceBaza: Float32Array; reflektory: THREE.Object3D[]; siatki: THREE.Mesh[]; aktualizuj: (t: number, emocje: number, r?: ReakcjeTrybun) => void; ledy?: Ledy; goscieDiag?: string[];
  /** tablica wyników (skróty drużyn, wynik, minuta) — przerysowywana tylko przy zmianie */ tablica?: (dom: string, gosc: string, gd: number, gg: number, min: number, karne?: string, oprawa?: OprawaTablicy) => void;
  /** fala meksykańska (0 = brak, 1 = pełna), latarki telefonów, wychodzenie kibiców (ułamek, który wyszedł) */ fala?: (sila: number) => void; latarki?: (wl: boolean) => void; kibiceWychodza?: (ulamek: number) => void;
  /** tylko przy OpcjeStadionu.wKrokach: kroki budowy do wykonania PO KOLEI (między nimi przerwa na klatkę). Lista rośnie w trakcie
   *  (kibice — krok na trybunę): iterować `for (let i = 0; i < kroki.length; i++)`. Po ostatnim kroku obiekt jest kompletny,
   *  identyczny jak bez kroków; do tego czasu poza `grupa` pola stadionu mogą być puste. */ kroki?: (() => void)[];
  /** dokończenie budowy od razu (pozostałe kroki jednym ciągiem) — np. przy przerwaniu ładowania */ dokoncz?: () => void }

/** R35: zużycie murawy z liczby meczów rozegranych na tym boisku w sezonie (gospodarz w lidze), pory roku i pogody — zamiast
 *  „kolejka % 17”, które resetowało murawę w połowie rundy. Podgrzewana regeneruje się lepiej; po przerwie zimowej odrost. */
export function zuzycieMurawy(s: StanGry, klub: Klub, nisko: boolean, mokro: boolean): number {
  const liga = s.ligi[klub.poziom - 1];
  let mecze = 0; for (const kol of liga?.wyniki ?? []) for (const w of kol ?? []) if ((w as { dom?: string }).dom === klub.id) mecze++;
  const odrost = (s.kolejka ?? 0) > (liga?.terminarz.length ?? 30) / 2 ? 0.55 : 1; // runda wiosenna: murawa po zimie częściowo odrośnięta
  const typ = klub.murawa === "podgrzewana" ? 0.35 : klub.murawa === "sztuczna" ? 0.1 : nisko ? 1 : 0.65;
  return Math.min(0.85, (mecze * 0.07 * odrost + (mokro ? 0.08 : 0)) * typ);
}

/** Buduje cały stadion z otoczeniem. */
export { mrozDachu } from "./dachMroz";

export function zbudujStadion(s: StanGry | null, klub: Klub, o: OpcjeStadionu): Stadion3D {
  // budowa jako generator: te same instrukcje w tej samej kolejności (to samo losowanie r()), przerwy tylko między działami —
  // bez wKrokach wszystko od razu (wynik bit w bit jak dotąd); z wKrokach pierwszy dział od razu, reszta w Stadion3D.kroki
  U_LATA.value = ustawSezonWidowni(s?.sezon); // ST2: ta sama osoba na tym samym miejscu, co sezon o rok starsza
  const wynik = {} as Stadion3D, gen = budujStadion(s, klub, o, wynik), ms: Record<string, number> = {};
  const krok = (): boolean => { const t0 = performance.now(); const r = gen.next(); const nazwa = r.done ? "koniec" : r.value; ms[nazwa] = Math.round((ms[nazwa] ?? 0) + performance.now() - t0); return !r.done; };
  if (typeof window !== "undefined") (window as unknown as { __stadionKrokiMs?: Record<string, number> }).__stadionKrokiMs = ms; // diagnostyka (studio): czasy działów ostatniej budowy
  if (!o.wKrokach) { while (krok()) { /* jednym ciągiem */ } wynik.grupa.userData.krokiMs = ms; return wynik; }
  const kroki: (() => void)[] = []; let koniec = false;
  const dalej = () => { if (koniec) return; if (krok()) kroki.push(dalej); else { koniec = true; wynik.grupa.userData.krokiMs = ms; } };
  dalej(); // pierwszy dział (podłoże, murawa, bramki, ławki, bandy) od razu — grupa istnieje
  wynik.kroki = kroki; wynik.dokoncz = () => { while (!koniec) dalej(); };
  wynik.grupa.userData.krokiMs = ms;
  return wynik;
}

function* budujStadion(s: StanGry | null, klub: Klub, o: OpcjeStadionu, wynik: Stadion3D): Generator<string, void, unknown> {
  const r = rng(klub.nazwa);
  const grupa = new THREE.Group(); wynik.grupa = grupa;
  const [kol1, kol2] = barwyKlubu(klub.nazwa);
  const poj = klub.pojemnosc;
  const nisko = klub.poziom >= 7;
  // duże obiekty (≥ 30 tys.) — typ obiektu z danych (pierścienie, narożniki, dach, bieżnia); reszta — ręczne opracowania i OSM
  const ksReal = ksztaltRealny(klub);
  const ks = ksztaltZDachami(ksReal ?? ksztaltOgolny(klub, kol1, kol2), klub);
  const matBeton = new THREE.MeshStandardMaterial({ color: 0x8d8f8a, roughness: 0.95 });
  // teren
  // podłoże warstwami (teren −2 cm, trawa wokół 0, boisko +1 cm): z orbity menu (~300 m) odstęp 1 cm jest poniżej rozdzielczości
  // bufora głębi — niższe warstwy odsunięte polygonOffset (audyt 3D: z-fighting murawy z daleka)
  const teren = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), podklad(new THREE.MeshStandardMaterial({ color: o.snieg ? 0xe8eef2 : 0x3d6b35, roughness: 1 }), 2));
  teren.rotation.x = -Math.PI / 2; teren.position.y = -0.02; teren.receiveShadow = true; grupa.add(teren);
  // murawa
  const zuzycie = s ? zuzycieMurawy(s, klub, nisko, o.deszcz || o.snieg) : 0.2;
  // murawa wokół boiska (pas do band i za nie — pokrywaSniegu: śnieg na całej płycie i wokół niej, każdy wymiar boiska)
  const pokr = prostokatPokrywy(DL, SZ, !!ks.bieznia);
  // od strony kamery głównej (+z) pas sięga pod trybunę główną: w szerokim planie TV kamera stoi w trybunie S (schowanej), dół
  // kadru to ziemia ok. 40–50 m od osi — dawniej grunt otoczenia (otoczenie/teren: strefa stadionu w kolorze trawy miesiąca,
  // w grudniu #777a58 — brązowo-żółty pas odcięty od boiska). Teraz ta sama murawa co wokół boiska (materiał, uniformy, pogoda).
  const zaS = ks.bieznia ? 0 : Math.max(0, frontBoku("S") + 18 - pokr.sz / 2);
  const gMur = new THREE.PlaneGeometry(pokr.dl, pokr.sz + zaS); gMur.translate(0, -zaS / 2, 0); // lokalne y = −z świata
  const murawa = new THREE.Mesh(gMur);
  murawa.rotation.x = -Math.PI / 2; murawa.receiveShadow = true; grupa.add(murawa);
  // pełna grafika: murawa PBR (zasoby/murawa.ts) — darń z map źdźbeł, pasy koszenia z połyskiem zależnym od kąta kamery,
  // jakość wg ligi, zużycie, błoto, kałuże, szron, śnieg; tryb lekki: dotychczasowa tekstura z canvasu
  const opMur = o.lekka ? null : { poziom: klub.poziom, ...wariantKoszenia(klub.nazwa, klub.poziom), zuzycie, mokro: o.deszcz ? 1 : 0, kaluze: wariantMurawy(klub, o.deszcz).kaluze,
    snieg: o.snieg, szron: !o.snieg && (o.noc || o.wieczor) && [11, 12, 1, 2].includes(miesiacGry(s)) ? 0.55 : 0, sztuczna: klub.murawa === "sztuczna", ziarno: dnaStadionu("murawa-pbr:" + klub.nazwa)() * 1000 };
  murawa.material = opMur ? materialMurawy({ ...opMur, linie: false }) : new THREE.MeshStandardMaterial({ map: teksturaOtoczeniaBoiska(o.snieg), roughness: 0.95 }); // canvas tylko w trybie lekkim (pełny: PBR)
  podklad(murawa.material as THREE.Material, 1);
  const pole = new THREE.Mesh(new THREE.PlaneGeometry(DL, SZ), opMur ? nocnePasy(materialMurawy({ ...opMur, linie: true, wymiary: [DL, SZ] }), 1) /* sesja 7: nocny mnożnik pasów zbędny po kalibracji światła sesji 4 — noc 9,4% jak dzień */ : new THREE.MeshStandardMaterial({ map: teksturaMurawy(klub.murawa === "sztuczna", zuzycie, o.snieg, !!o.lekka, wariantMurawy(klub, o.deszcz)), ...(o.lekka ? {} : { bumpMap: teksturaFaktury(), bumpScale: 0.6 }), roughness: o.deszcz ? 0.55 : 0.92 }));
  pole.rotation.x = -Math.PI / 2; pole.position.y = 0.01; pole.receiveShadow = true; grupa.add(pole);
  const siatki: THREE.Mesh[] = [];
  const dnaS = dnaStadionu(klub.nazwa);
  const kolSiatki = dnaS() < 0.55 ? "255,255,255" : ["30,60,160", "200,30,40", "240,200,40", "40,140,60", "20,20,20"][Math.floor(dnaS() * 5)];
  const wzorSiatki = siatkaDlaStadionu(s, klub); // generator siatek (engine/osrodek): wybór gracza albo DNA obiektu + szczebel
  for (const st of [-1, 1] as const) { const b = bramka(st, !nisko || r() < 0.4, kolSiatki, wzorSiatki); oznaczWyposazenie(b, "bramka"); grupa.add(b); b.traverse((x) => { if (x.name === "siatka") siatki.push(x as THREE.Mesh); }); }
  // chorągiewki rożne
  const ruchChoragiewek: ((t: number) => void)[] = [];
  const choragiewkiRozne: THREE.Mesh[] = [];
  const kolChor = [kol1, kol1, "#f2c230", "#ff6a1a", "#e0e83a", "#c8102e"][Math.floor(dnaS() * 6)];
  for (const x of [-DL / 2, DL / 2]) for (const z of [-SZ / 2, SZ / 2]) {
    const kij = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.5), new THREE.MeshStandardMaterial({ color: 0xffffff }));
    kij.position.set(x, 0.75, z); oznaczWyposazenie(kij, "choragiewka"); grupa.add(kij);
    if (o.wiatrRozny) {
      const { fl, krok } = flagaRozna(!!o.lekka, kolChor, o.wiatrRozny, x*0.17 + z*0.41);
      fl.position.set(x, 1.34, z); oznaczWyposazenie(fl, "choragiewka"); grupa.add(fl);
      ruchChoragiewek.push(krok);
      continue;
    }
    const gFl = new THREE.PlaneGeometry(0.45, 0.32); gFl.translate(Math.sign(x) * 0.22, 0, 0); // płachta na zewnątrz boiska, obrót wokół drzewca
    const fl = new THREE.Mesh(gFl, new THREE.MeshStandardMaterial({ color: kolChor, side: THREE.DoubleSide })); fl.position.set(x, 1.35, z); oznaczWyposazenie(fl, "choragiewka"); grupa.add(fl); choragiewkiRozne.push(fl);
  }
  // ławki rezerwowych + strefa techniczna
  const lawki: THREE.Object3D[] = [];
  grupa.userData.ukladLawek = UKLAD_LAWEK; // jedno źródło dla pasa sponsora ławki (sponsorzyStadionu3d)
  for (const sx of [-1, 1]) {
    const wiata = klub.poziom >= 6 ? czesciDetalu("wiata") : null; // niższe ligi: rama z rur, poliwęglan, drewniana ławka
    if (wiata) { // model ma początek w narożniku — wyśrodkowany na ±9 m (rezerwowi Mecz3D siedzą wokół ±9 m), przód jak dotąd
      const w = new THREE.Group(), bw = new THREE.Box3(); for (const c of wiata) { c.geo.computeBoundingBox(); bw.union(c.geo.boundingBox!); }
      for (const c of wiata) { const m = new THREE.Mesh(c.geo, c.mat); m.castShadow = !o.lekka; m.position.set(-(bw.min.x + bw.max.x) / 2, 0, -(bw.min.z + bw.max.z) / 2); w.add(m); }
      w.position.set(sx * 9, 0, SZ / 2 + 2.6 - (bw.min.z + bw.max.z) / 2); w.rotation.y = Math.PI; oznaczWyposazenie(w, "lawka"); grupa.add(w); lawki.push(w); continue; }
    // sesja 7: wiata proceduralna (poliwęglan na stalowych żebrach, fotele w barwach klubu) — UEFA SIR 2025 art. 8.01;
    // fotele w miejscach rezerwowych z Mecz3D (gospodarze od x = −12, goście od x = 6), materiał „krzeslo”
    const lb = zbudujLawkeRezerwowych(sx as -1 | 1, UKLAD_LAWEK, kol1, !!o.lekka);
    oznaczWyposazenie(lb, "lawka"); grupa.add(lb); lawki.push(lb);
  }
  if (klub.poziom <= 3) { const st4 = zbudujStanowiskoCzwartego(!!o.lekka, UKLAD_LAWEK); oznaczWyposazenie(st4, "lawka"); grupa.add(st4); } // sędzia techniczny (Ekstraklasa, 1. i 2. Liga)
  // strefa ławek (obrys brył): bandy, barierka i banery na niej obchodzą ławki od tyłu (audyt 3D: barierka/banda przez wiatę)
  const strefa: StrefaLawek[] = lawki.map((l) => { l.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(l); return { x0: b.min.x, x1: b.max.x, zTyl: b.max.z }; });
  grupa.userData.strefaLawek = strefa;
  // bandy (sponsorzy) — IV/V liga i wyżej; okręgówka i niżej barierka z banerami (rodzaj wg SZCZEBLA z bandyTV, nie numeru
  // poziomu — w części województw poziomy się przesuwają; banery na barierce rysuje dodajSponsorowStadionu)
  const lokalne = lokalneFirmy(klub.nazwa, klub.miasto ?? "", 8);
  const sponsorzy = sponsorzyBand(s, klub, lokalne); // sponsorzyStadionu3d: umowy z nośnikiem „bandy” (aktywne), czysty stadion w pucharach
  const barierka = (() => { try { return planBand(s, klub).rodzaj === "banery"; } catch { return nisko; } })();
  let ledy: Ledy | undefined;
  if (!barierka) { const rot = rotacjaBand(s, klub); const b = bandy(sponsorzy, ledBand(s, klub), ks.bieznia ? ODSTEP_BAND.bieznia : ODSTEP_BAND.boki, paletaBand(klub.nazwa, kol1, kol2), strefa, rot.czasy); oznaczWyposazenie(b.g, "bandy"); grupa.add(b.g); ledy = b.ledy; if (ledy) ledy.czysty = rot.czysty; }
  else {
    // barierki z rur (jedna scalona siatka zamiast ~80 osobnych)
    const g = new Geo(), rura = kolor(0x9aa0a6);
    for (const z0 of [-SZ / 2 - ODSTEP_BAND.barierka, SZ / 2 + ODSTEP_BAND.barierka]) {
      // przęsła co 3 m; przy ławkach rezerwowych barierka odchodzi za ich tył (łącznik w poprzek)
      let zPop: number | null = null; const nP = Math.round((DL + 6) / 3), kP = (DL + 6) / nP;
      for (let i = 0; i < nP; i++) {
        const x = -DL / 2 - 3 + i * kP, z = zZaLawkami(strefa, x + kP / 2, z0, kP / 2);
        g.box(x + kP / 2, 1.05, z, kP, 0.06, 0.06, rura); g.box(x, 0.52, z, 0.05, 1.05, 0.05, rura);
        if (zPop != null && zPop !== z) { g.box(x, 1.05, (z + zPop) / 2, 0.06, 0.06, Math.abs(z - zPop), rura); g.box(x, 0.52, zPop, 0.05, 1.05, 0.05, rura); }
        zPop = z;
      }
      g.box(DL / 2 + 3, 0.52, zPop ?? z0, 0.05, 1.05, 0.05, rura);
    }
    grupa.add(oznaczWyposazenie(new THREE.Mesh(g.zbuduj(), new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.6, roughness: 0.4 })), "barierka"));
  }
  yield "boisko-bandy";
  // ——— trybuny: prawdziwy kształt stadionu (#31) albo typowy wg pojemności ———
  const matTryb = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide });
  // rzędy krzesełek z Blendera nakładane w shaderze na skośne płaszczyzny trybun (bez UV): u wzdłuż trybuny, v wzdłuż wysokości
  { const tk = new THREE.TextureLoader().load(KRZESLA_TEX); tk.wrapS = tk.wrapT = THREE.RepeatWrapping; tk.anisotropy = 4;
    const tb = new THREE.TextureLoader().load(BETON_PH_TEX); tb.wrapS = tb.wrapT = THREE.RepeatWrapping; tb.anisotropy = 4;
    const tm = new THREE.TextureLoader().load(BLACHA_PH_TEX); tm.wrapS = tm.wrapT = THREE.RepeatWrapping; tm.anisotropy = 4;
    const tt = new THREE.TextureLoader().load(BLACHA_TRAPEZ_TEX); tt.wrapS = tt.wrapT = THREE.RepeatWrapping; tt.anisotropy = 4; // 256 × 4 px (1 KB pamięci GPU z mipmapami)
    matTryb.userData.tekstury = [tk, tb, tm, tt]; // tekstury z shadera (onBeforeCompile) — zwolnijScene zwalnia je razem z materiałem
    matTryb.onBeforeCompile = (sh) => {
      sh.uniforms.uNocWys = U_NOC_WYS; sh.uniforms.uKrz = { value: tk }; sh.uniforms.uOdbicie = matTryb.userData.uOdbicie = { value: ODBICIE_DACHU[o.noc ? "noc" : o.wieczor ? "wieczor" : "dzien"] }; sh.uniforms.uBet = { value: tb }; sh.uniforms.uBla = { value: tm }; sh.uniforms.uTrap = { value: tt };
      // sesja 7: atrybut „rodzaj” z Geo (trybuny3d): 2 — stopień trybuny (beton z góry), 1 — dach (blacha); brak atrybutu → 0
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vPosW; varying vec3 vNorW; attribute float rodzaj; varying float vRodzaj;")
        .replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvPosW = (modelMatrix * vec4(transformed, 1.0)).xyz; vNorW = normalize(mat3(modelMatrix) * objectNormal); vRodzaj = rodzaj;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vPosW; varying vec3 vNorW; varying float vRodzaj; uniform float uOdbicie; uniform float uNocWys; uniform sampler2D uKrz; uniform sampler2D uBet; uniform sampler2D uBla; uniform sampler2D uTrap;")
        .replace("#include <color_fragment>", `#include <color_fragment>
float ny = abs(vNorW.y); float odbicieDach = 0.0;
if (vRodzaj > 500.0) { // dach z drogą wzdłuż trybuny (trybuny3d: DACH_FALE + droga): blacha z góry, od spodu fale trapezu (ambientCG), światło odbite
  if (ny > 0.9) diffuseColor.rgb *= 0.75 + texture2D(uBla, vPosW.xz / 3.0).r * 0.35;
  if (vNorW.y * (gl_FrontFacing ? 1.0 : -1.0) < -0.5) { odbicieDach = uOdbicie;${o.lekka ? "" : `
    float tcT = (vRodzaj - ${DACH_FALE}.0) / ${(BLACHA_TRAPEZ_FAL * 0.3).toFixed(2)}, falNaPx = fwidth(tcT) * ${BLACHA_TRAPEZ_FAL}.0; // fala 0,3 m (T-135/T-160 na dachach stadionów)
    diffuseColor.rgb *= 1.0 + (texture2D(uTrap, vec2(tcT, 0.5)).r - 0.5) * (1.0 - smoothstep(0.2, 0.45, falNaPx));`} } // z daleka (fala < ~3 px) średnia — bez mory; tryb lekki (słabe telefony): bez fal
} else if (vRodzaj > 3.5) { // membrana dachu: gładka tkanina, od spodu prześwituje dzienne światło
  odbicieDach = uOdbicie * 1.5 * step(vRodzaj, 4.5) * smoothstep(0.12, 0.4, -vNorW.y * (gl_FrontFacing ? 1.0 : -1.0)); // tylko spód dachu; powłoka elewacji (rodzaj 5) nie świeci
} else if (vRodzaj > 2.5) { // okładzina z paneli (ściany tylne, balustrady poziomów, domknięcie pod dachem): fugi 1,5 × 1,25 m, odcienie paneli
  float u3 = abs(vNorW.z) > abs(vNorW.x) ? vPosW.x : vPosW.z;
  vec2 pk = vec2(u3 / 1.5, vPosW.y / 1.25), id = floor(pk), fr = fract(pk);
  float odc = fract(sin(dot(id, vec2(12.9898, 78.233))) * 43758.5453);
  float fuga = max(step(0.965, fr.x), step(0.95, fr.y));
  diffuseColor.rgb *= (0.9 + 0.12 * odc) * (1.0 - 0.26 * fuga) * (0.86 + texture2D(uBet, vec2(u3 / 9.0, vPosW.y / 9.0)).r * 0.22);
} else if (vRodzaj > 1.5) { // stopnie trybun: beton (krzesełka są osobnymi modelami)
  diffuseColor.rgb *= 0.78 + texture2D(uBet, vPosW.xz / 4.0).r * 0.36;
} else if (vRodzaj > 0.5) { // dach: blacha na poszyciu, płatwie gładkie; spód — światło odbite od murawy i trybun
  if (ny > 0.9) diffuseColor.rgb *= 0.75 + texture2D(uBla, vPosW.xz / 3.0).r * 0.35;
  if (vNorW.y * (gl_FrontFacing ? 1.0 : -1.0) < -0.5) odbicieDach = uOdbicie; // dzień 0,32; nocą prawie brak (ciemna misa — wzorzec N4)
} else if (ny > 0.76 && ny < 0.935 && vPosW.y > 0.4) {
  float u = abs(vNorW.z) > abs(vNorW.x) ? vPosW.x : vPosW.z;
  float krz = texture2D(uKrz, vec2(u / 4.0, vPosW.y / 0.8)).r;
  diffuseColor.rgb *= 0.45 + krz * 1.1;
} else if (ny < 0.3 && vPosW.y > 0.2) { // ściany, elewacje, filary — beton z zaciekami (rzut boczny)
  float u2 = abs(vNorW.z) > abs(vNorW.x) ? vPosW.x : vPosW.z;
  diffuseColor.rgb *= 0.7 + texture2D(uBet, vec2(u2 / 6.0, vPosW.y / 6.0)).r * 0.5;
} else if (ny >= 0.935 && vPosW.y > 5.0) { // dachy trybun — blacha falista (rzut z góry)
  diffuseColor.rgb *= 0.75 + texture2D(uBla, vPosW.xz / 3.0).r * 0.35;
}
// sesja 7: nocą jupitery świecą na boisko — trybuny ciemnieją z wysokością (wzorzec N4: jasne dolne rzędy, ciemna góra misy)
if (vRodzaj < 0.5 || (vRodzaj > 1.5 && vRodzaj < 500.0)) diffuseColor.rgb *= mix(1.0, 0.42, smoothstep(3.0, 30.0, vPosW.y) * uNocWys);`).replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * odbicieDach;");
    };
    matTryb.customProgramCacheKey = () => (o.lekka ? "trybuna-krzesla-l" : "trybuna-krzesla"); matTryb.userData.shaderDlaLamberta = true; }
  const zrodla: MiejscaKibicow[] = [];
  let tryb: Trybuny3D | undefined;
  if (poj < 150) {
    // klasa B: ławeczki i kilka krzesełek przy linii
    const lawkiPoz: number[] = [];
    const g = new Geo(), drewno = kolor(o.snieg ? 0xb8a890 : 0x8a5a2b), noga = kolor(0x555555);
    const zL = frontBoku("S") + 0.3; // ławeczki za pasem bezpieczeństwa (było SZ/2 + 6: przód ławki 5,8 m od linii)
    for (let i = 0; i < 4; i++) {
      const x0 = -15 + i * 10;
      g.box(x0, 0.45, zL, 5, 0.08, 0.4, drewno);
      for (const dx of [-2.2, 2.2]) g.box(x0 + dx, 0.2, zL, 0.08, 0.4, 0.35, noga);
      for (let x = -2; x <= 2; x += 0.6) lawkiPoz.push(x0 + x, 1.0, zL + 0.4);
    }
    const m = new THREE.Mesh(g.zbuduj(), matTryb); m.castShadow = !o.lekka; grupa.add(m);
    zrodla.push({ klucz: "L", dolne: lawkiPoz, gorne: [] });
  } else {
    tryb = yield* budujTrybuny(ks, poj, matTryb, { lekka: !!o.lekka, snieg: o.snieg, kol1, kol2, y0: klub.poziom <= 3 ? 1.2 : nisko ? 0.5 : 0.9, dachZamkniety: o.deszcz || o.snieg || !!o.mroz }, Math.floor(r() * 1e6));
    grupa.add(tryb.grupa); zrodla.push(...tryb.miejsca);
    // sesja 7 (wzorzec Gra B N4): nocą misa ciemna — trybuny dostają ułamek natężenia murawy (Ekstraklasa ~1500–2000 lx na
    // płycie, trybuny wielokrotnie mniej), a stożki jupiterów w scenie świecą na nie prawie jak na boisko; ściemniamy albedo
    // konstrukcji i krzesełek (kibice, LED, światła zostają jasne)
    const zmrok = o.noc ? 0.55 : o.wieczor ? 0.75 : 1;
    U_NOC_WYS.value = o.noc ? 1 : o.wieczor ? 0.5 : 0;
    tryb.grupa.traverse((x) => { const mm = (x as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (mm && /^krzeslaTrybun/.test(mm.name ?? "") && !mm.userData.nocWys) { mm.userData.nocWys = true; nocWysKrzesel(mm); } });
    if (zmrok < 1) { matTryb.color.setScalar(zmrok); tryb.grupa.traverse((x) => { const mm = (x as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (mm && /^krzeslaTrybun/.test(mm.name ?? "")) mm.color.setScalar(zmrok); }); }
    grupa.userData.wysokoscTrybun = tryb.gora; // kamery orbitalne podglądu (Stadion3DWidok/Menu): wyżej nad wysoką misą
  }
  yield "trybuny-wykonczenie";
  const strony = tryb?.strony ?? {};
  // ——— kibice (instancje; osobno dla każdej trybuny, by chować je razem z trybuną przy kamerze „na trybunie") ———
  // każdy kibic: próg wstawania (różne reakcje), czy ma szalik; młyn (trybuna za bramką gospodarzy) stoi i skacze cały mecz
  const limity: { n: number }[] = [];
  const goscieDiag: string[] = []; // diagnostyka: ilu kibiców gości w sektorach (tryb deweloperski)
  const rekwizyty: Rekwizyty[] = []; // flagi kibiców (zasoby/flagi.ts)
  const grupyKibicow: { im: THREE.InstancedMesh; baza: Float32Array; prog: Float32Array; mlyn: boolean; szal?: THREE.InstancedMesh; szalIdx?: Int32Array; yaw: Float32Array }[] = [];
  const obrysy: ObrysTrybuny[] = zrodla.filter((z) => z.klucz !== "L").map((z) => {
    const min = new THREE.Vector3(Infinity, Infinity, Infinity), max = new THREE.Vector3(-Infinity, -Infinity, -Infinity); let sx = 0, sz = 0, n = 0;
    const p = new THREE.Vector3(); for (const arr of [z.dolne, z.gorne]) for (let i = 0; i + 2 < arr.length; i += 3) { min.min(p.set(arr[i], arr[i + 1], arr[i + 2])); max.max(p); sx += arr[i]; sz += arr[i + 2]; n++; }
    return { klucz: z.klucz, min, max, srX: n ? sx / n : 0, srZ: n ? sz / n : 0 };
  }).filter((o) => Number.isFinite(o.min.x));
  const wsz = zrodla.reduce((a, z) => a + (z.dolne.length + z.gorne.length) / 3, 0);
  // gęsto: miejsca co ~0,55 m w każdym rzędzie; kibic = lekka sylwetka (2 trójkąty) zwrócona do boiska → dużo więcej postaci
  const tl4k = tlumProfilu(parametryAktywne(), !!o.lekka); // 2.1.18: LOD tłumu z profilu (lekka jak dotąd: 9000; średni/wysoki/4K 32 000 — sesja 7; kibice 3D 40/60 m)
  const zajete = Math.round(wsz * Math.min(1, o.widzowie / Math.max(1, poj))); // Astra (test-7): zajęte miejsca osobno od limitu rysowania
  const limitWidowni = tl4k.maks;
  const ile = Math.min(limitWidowni, zajete);
  if (ile > 0) {
    // ubiór tłumu (zasoby/ubiorKibicow.ts): barwy klubu i gości w uniformach materiału; pora roku z daty gry (studio pogody
    // nadpisuje ją potem temperaturą dnia meczu — pogodaSwiatlo/sezon3d.ts)
    const resztaP = { dom: [...(o.przyjaciele?.ileDom ?? (o.przyjaciele?.dom ?? []).map(() => 40))], gosc: [...(o.przyjaciele?.ileGosc ?? (o.przyjaciele?.gosc ?? []).map(() => 40))] };
    const [kibD1, kibD2] = o.kadry?.[0]?.k ?? [kol1, kol2], barwyU = uniformyBarw(kibD1, kibD2, o.goscie?.kolory, o.kadry, o.kadry?.[0] ? undefined : o.goscie?.razem ? [o.goscie.kolory, [kibD1, kibD2]] : [o.przyjaciele?.dom[0], o.przyjaciele?.gosc[0]]); // mecz kadr: barwy i koszulki reprezentacji
    { let d = new Date(); try { if (s) d = dataGry(s); } catch { /* podgląd bez stanu gry */ } U_UBIOR.uZima.value = zimaZDaty(d); U_UBIOR.uCzapki.value = czapkiZDaty(d); }
    const geoK = new THREE.PlaneGeometry(0.6, 1.2), matK = materialKibica(U_LOD_SPRITE, barwyU);
    // bliski poziom szczegółu: kibic 3D (pełna grafika) — ta sama pozycja, kolor i DNA co sylwetka z atlasu
    const bez3d = o.kibice3d ? o.kibice3d.budzet <= 0 : !!o.lekka; // G5.18: bliskie rzędy z postaci 4K także w trybie lekkim (opcja kibice3d)
    const k3d = bez3d ? null : materialKibica3D(U_KIB, barwyU, { uNocWys: U_NOC_WYS, uRozbl: U_ROZBLASK, realny: true }), geo3d = bez3d ? null : geometriaKibica3D(), LOD_3D = o.kibice3d?.zasieg ?? (tl4k.pelneDo || 40);
    // LOD kibiców 3D — wspólny budżet klatki (zgłoszenie agenta meczu: kamera TV z trybuny głównej miała w zasięgu 40 m
    // ok. 3 tys. kibiców 3D × 260 trójkątów ≈ 0,86 mln trójkątów na klatkę). Raz na klatkę (renderer.info.render.frame):
    // kafle poza stożkiem widzenia kamery odpadają, reszta od najbliższych, aż do BUDZET_3D osób; promień LOD R maleje do
    // odległości pierwszego kafla ponad budżet — i ten sam R dostają sylwetki z atlasu (shader zwija je tylko bliżej niż R),
    // więc nie ma dziur ani podwójnych postaci. Dalej zawsze sylwetka (2 trójkąty).
    const BUDZET_3D = o.kibice3d?.budzet ?? (tl4k.budzet3d || 700), lodKl: { frame: number; cam: THREE.Camera | null; R: number } = { frame: -1, cam: null, R: LOD_3D };
    const kafle3d: { im: THREE.InstancedMesh; bx: THREE.Box3; bw?: THREE.Box3; idx: number[]; lim: (cam: THREE.Camera) => number; c: number }[] = [];
    const frustum = new THREE.Frustum(), pmK = new THREE.Matrix4();
    const wybierzLod = (r: THREE.WebGLRenderer, cam: THREE.Camera): number => {
      if (!k3d) return 0;
      if (r.info.render.frame === lodKl.frame && cam === lodKl.cam) return lodKl.R;
      lodKl.frame = r.info.render.frame; lodKl.cam = cam;
      pmK.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); frustum.setFromProjectionMatrix(pmK);
      const kand: [number, (typeof kafle3d)[number]][] = [];
      for (const kf of kafle3d) { kf.c = 0; kf.bw ??= kf.bx.clone().applyMatrix4(kf.im.matrixWorld).expandByScalar(1.5); const d = kf.bw.distanceToPoint(cam.position); if (d < LOD_3D * 1.2 && frustum.intersectsBox(kf.bw)) kand.push([d, kf]); }
      kand.sort((a, b) => a[0] - b[0]);
      let R = LOD_3D, suma = 0;
      for (const [d, kf] of kand) {
        if (d >= R * 1.2) break;
        const lim = kf.lim(cam); let c = 0; while (c < kf.idx.length && kf.idx[c] < lim) c++;
        const waga = c * (d * 2.7 / cam.projectionMatrix.elements[5] > 5 ? 0.4 : 1); /* dalszy kafel ma krótszą listę trójkątów */ if (suma + waga > BUDZET_3D && suma > BUDZET_3D * 0.5) { R = d / 1.2; break; }
        suma += waga; kf.c = c;
      }
      lodKl.R = R; k3d.lod.value = R; return R;
    };
    (geoK as unknown as { parameters: { height: number } }).parameters.height = 0.9;
    const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1), col = new THREE.Color();
    U_CIEN.value = o.noc ? 0 : o.wieczor ? 0.08 : 0.2;
    const kultW = (() => { try { return s ? kulturaTrybun(s, klub, [kol1, kol2]) : null; } catch { return null; } })(), wlkM = wielkoscMlyna(o.widzowie, kultW ?? { gniazdowy: true, pirotechnika: 0.5 });
    // 2.2.0: komplet na każdym profilu. Zwykli kibice ponad tylu, ilu gra liczyła dotąd, biorą wygląd z puli 3000 gotowych osób — start sceny bez wydłużenia
    const OSOBNO = tl4k.budzet3d ? 22000 : 9000, PULA = 3000, pulaOs = new Map<number, { pw: ReturnType<typeof profilWygladu>; bd: ReturnType<typeof osobaTla>["budowa"]; ub: ReturnType<typeof ubiorKibica>; dna: number }>(); let policzeni = 0;
    const zg: 1 | -1 = stronaSektoraGosci(klub.nazwa) === "W" ? -1 : 1; grupa.userData.stronaGosci = zg; // sektor gości po stronie W: młyn za drugą bramką; strony N i S na razie jak E
    const wybrane = rozlozWidownie(zrodla, zajete, limitWidowni, DL, SZ, r, { mlyn: wlkM.mlyn * 1.1, goscie: o.goscie?.razem ? 0 : Math.min(o.goscie?.ile ?? 0, zajete * 0.5), bufor: o.goscie?.kosa ? 11 : 5.5, strona: zg });
    yield "widownia";

    for (let zi = 0; zi < zrodla.length; zi++) {
      const z = zrodla[zi];
      const dol = wybrane[zi].dol, gor = wybrane[zi].gor, n = dol.length + gor.length;
      if (!n) continue;
      const lodS = { value: 0 }, im = new THREE.InstancedMesh(geoK, k3d ? materialKibica(lodS, barwyU) : matK, n), baza = new Float32Array(n * 3), yaw = new Float32Array(n);
      const kafel = new Float32Array(n), aDna = new Float32Array(n * 4), progDna = new Float32Array(n), aKurtka = new Float32Array(n * 3), dnaK = new Uint32Array(n);
      // młyn (trybuna za bramką gospodarzy) — znany przed ubiorem: tam więcej koszulek meczowych, klubowych bluz i szalików
      let sx = 0; for (const i of dol) sx += z.dolne[i * 3]; for (const i of gor) sx += z.gorne[i * 3]; const srX = sx / n;
      const zaBramka = Math.abs(srX) > DL / 2 - 2 && srX * zg < 0, mlyn = zaBramka && wlkM.mlyn > 0; // młyn tylko w klubie, który go ma (engine/flagi: gniazdowy)
      // rodzaje kibiców (życzenie gracza 29.12): młyn zwarty na środku trybuny za bramką, z boku mała bojówka bez barw; środek dołu trybuny głównej — goście
      // honorowi; trybuna za drugą bramką i skraje — rodziny; reszta — zwykli kibice
      const typy: TypKibica[] = new Array(n).fill("zwykly"); { const w: [number, number, number][] = []; for (const i of dol) w.push([z.dolne[i * 3], z.dolne[i * 3 + 1], z.dolne[i * 3 + 2]]); for (const i of gor) w.push([z.gorne[i * 3], z.gorne[i * 3 + 1], z.gorne[i * 3 + 2]]);
        const cz = ile / Math.max(1, zajete), naj = (ilu: number, f: (q: [number, number, number]) => number, typ: TypKibica, tylko?: TypKibica) => w.map((q, i) => [f(q), i]).filter(([, i]) => !tylko || typy[i] === tylko).sort((a, b) => a[0] - b[0]).slice(0, Math.round(ilu)).forEach(([, i]) => { typy[i] = typ; });
        if (mlyn) { const yM = w.reduce((a, q) => Math.min(a, q[1]), 99); naj(wlkM.mlyn * cz, (q) => Math.abs(q[2]) + (q[1] - yM) * 1.4, "mlyn"); naj(wlkM.bojowka * cz, (q) => Math.hypot(q[2] * 0.62, (q[1] - yM - 0.6) * 2.2), "bojowka", "mlyn"); /* SW1: zwarta grupa w dolnych rzędach przy płocie, naprzeciw prowadzącego */ }
        else if (z.klucz === "S") { for (let i = 0; i < w.length; i++) if (Math.abs(w[i][0]) < 9 && w[i][1] > 2.4 && w[i][1] < 6 && klub.poziom <= 6) typy[i] = "vip"; else if (Math.abs(w[i][0]) > DL * 0.36) typy[i] = "rodzina"; }
        else if (z.klucz === (zg > 0 ? "E" : "W") || z.klucz === "X" || (z.klucz === "N" && w.length)) for (let i = 0; i < w.length; i++) if (z.klucz !== "N" || w[i][0] * zg > DL * 0.3) typy[i] = "rodzina"; }
      // sektor gości (te same miejsca co niżej: róg za bramką gości) — na wyjazd jeżdżą młodzi, jak w młynie
      const mlodzi = new Set<number>(); if (o.goscie && !o.goscie.razem && o.goscie.ile > 0 && (z.klucz === "W" || z.klucz === "E")) { const q = [...dol.map((i) => [z.dolne[i * 3], z.dolne[i * 3 + 2] + z.dolne[i * 3 + 1] * 0.5]), ...gor.map((i) => [z.gorne[i * 3], z.gorne[i * 3 + 2] + z.gorne[i * 3 + 1] * 0.5])]; q.map((v, i) => [v[0], v[1], i]).filter((v) => v[0] * zg > 0).sort((a, b) => a[1] - b[1]).slice(0, o.goscie.ile + 20).forEach((v) => mlodzi.add(v[2])); }
      const gK = geoK.clone(); gK.setAttribute("aKafel", new THREE.InstancedBufferAttribute(kafel, 1)); im.geometry = gK;
      let k = 0;
      // każdy kibic = osoba z DNA miejsca (dnaTla: kibic, stadion+trybuna, nr krzesełka) — ten sam karnetowicz co mecz;
      // profilWygladu: wzrost, budowa, barki (macierz), tempo i nerwowość ruchu, styl reakcji, próg wstawania, ubiór, sylwetka z atlasu
      for (const [arr, lista, gora] of [[z.dolne, dol, 0], [z.gorne, gor, 1]] as [number[], number[], number][]) for (const i of lista) {
        const nrO = typy[k] === "mlyn" || typy[k] === "bojowka" || mlodzi.has(k) ? nrKibicaMlyna(`${klub.nazwa}:${z.klucz}:${gora}`, i) : i, zPuli = ++policzeni > OSOBNO && typy[k] === "zwykly", nrP = zPuli ? Math.floor((((Math.imul(i + 1, 2654435761) >>> 0) + zi * 7919) % 1000003) % PULA) : 0;
        let os = zPuli ? pulaOs.get(nrP) : undefined; if (!os) { const kl = zPuli ? `${klub.nazwa}:pula` : `${klub.nazwa}:${z.klucz}:${gora}`, nr = zPuli ? nrP : nrO, d = dnaTla("kibic", kl, nr); os = { dna: d, pw: profilWygladu(d, "kibic"), bd: osobaTla("kibic", kl, nr).budowa, ub: ubiorKibica(d, kibD1, kibD2, { kadra: !!o.kadry?.[0], mlyn: typy[k] === "mlyn", typ: typy[k] }) }; if (zPuli) pulaOs.set(nrP, os); }
        const { dna, pw } = os, rD = (dna >>> 8) / 16777216;
        const wX = z.klucz === "E" || z.klucz === "W", wZ = z.klucz === "N" || z.klucz === "S", los15 = (rD - 0.5) * 0.15; /* rozrzut wzdłuż rzędu: w poprzek stojący wchodził w krzesełko */ v.set(arr[i * 3] + (wZ ? los15 : 0), arr[i * 3 + 1], arr[i * 3 + 2] + (wX ? los15 : 0));
        baza[k * 3] = v.x; baza[k * 3 + 1] = v.y; baza[k * 3 + 2] = v.z;
        { const nap = wX ? (v.x > 0 ? -Math.PI / 2 : Math.PI / 2) : wZ ? (v.z > 0 ? Math.PI : 0) : NaN, dk = Math.atan2(-v.x, -v.z), d0 = Math.atan2(Math.sin(dk - nap), Math.cos(dk - nap)); yaw[k] = nap === nap ? nap + Math.max(-0.42, Math.min(0.42, d0)) : dk; } /* tułów najwyżej 24° od kierunku krzesełka, resztę dopatruje głowa */ yaw[k] += (pw.postura.glowa + pw.postura.pochylenie) * 0.6 /* patrzą na boisko */; q.setFromAxisAngle(OS_Y, yaw[k]);
        { const bd = os.bd, wz = bd.wzrost / 179, sz = Math.sqrt((bd.bmi / 26) * wz) * (0.94 + (pw.postura.barki - 0.94) * 0.5); sc.set(sz, wz, 0.85 + sz * 0.15); v.y += naPodlodze(wz); } // budowa ciała (engine/budowaGra: osobaTla — także dzieci i młodzież): prawdziwy wzrost i tusza kibica
        mtx.compose(v, q, sc); im.setMatrixAt(k, mtx);
        { const u = os.ub; im.setColorAt(k, col.set(u.koszulka)); col.set(u.kurtka).toArray(aKurtka, k * 3); dnaK[k] = dna; } // koszulka + kurtka z DNA (pora roku wybiera warstwę w shaderze)
        kafel[k] = ((dna >>> 11) % KIBICE_N) + (((dna >>> 20) & 1) ? 1000 : 0); // +1000 = odbicie lustrzane
        aDna[k * 4] = ((dna >>> 2) % 9973) / 9973; aDna[k * 4 + 1] = 0.8 * pw.ruch.tempo * pw.ruch.kadencja; aDna[k * 4 + 2] = pw.ruch.nerwowosc; aDna[k * 4 + 3] = (pw.zwyczaje.reakcja + pw.zwyczaje.cieszynka / 8) / 4;
        progDna[k] = Math.min(0.99, Math.max(0.01, 0.15 + pw.ruch.nerwowosc * 0.6 + (pw.mimika.neutralna + 0.6) * 0.2 * (rD - 0.5) * 2)); // nerwowi wstają szybciej
        k++;
      }
      gK.setAttribute("aDna", new THREE.InstancedBufferAttribute(aDna, 4)); gK.setAttribute("aKurtka", new THREE.InstancedBufferAttribute(aKurtka, 3));
      q.identity(); sc.set(1, 1, 1);
      const nDol = dol.length, ukryj = z.ukryj;
      const limit = { n }; // wychodzenie kibiców przed końcem (Stadion3D.kibiceWychodza)
      // LOD: trybuna blisko kamery → najbliżsi kibice jako bryły 3D (shader zwija dalszych), reszta jako sylwetki z atlasu
      const bMin = new THREE.Vector3(Infinity, Infinity, Infinity), bMax = new THREE.Vector3(-Infinity, -Infinity, -Infinity);
      for (let i = 0; i < n; i++) { bMin.min(v.set(baza[i * 3], baza[i * 3 + 1], baza[i * 3 + 2])); bMax.max(v); }
      const obrysK = new THREE.Box3(bMin, bMax); let blisko = false, obrysW: THREE.Box3 | null = null;
      // 2.1.20 (sesja 5): odległość w układzie świata (jak kafle 3D) — trybuna przesunięta/obrócona: obrys lokalny dawał „daleko”,
      // sylwetki z atlasu nie zwijały się nad kibicami 3D (płaskie kafle na bryłach z bliska — „szachownica” w powtórce i zbliżeniu)
      im.onBeforeRender = (r, _s, cam) => { const u = ukryj ? ukryj(cam) : 0; im.count = Math.min(limit.n, u === 2 ? 0 : u === 1 ? nDol : n);
        obrysW ??= obrysK.clone().applyMatrix4(im.matrixWorld);
        blisko = !!k3d && obrysW.distanceToPoint(cam.position) < LOD_3D * 1.2; lodS.value = blisko ? wybierzLod(r, cam) : 0; };
      limity.push(limit);
      im.castShadow = false; im.name = "kibice:" + z.klucz; grupa.add(im);
      const prog = progDna;
      // szaliki: ok. 12% kibiców (w młynie 60%) — gruby pasiasty szalik w barwach klubu, unoszony nad głowę i wymachiwany
      let yMl = 99; for (let i = 0; i < n; i++) if (typy[i] === "mlyn") yMl = Math.min(yMl, baza[i * 3 + 1]);
      gK.setAttribute("aProg", new THREE.InstancedBufferAttribute(Float32Array.from(prog, (p, i) => (typy[i] === "mlyn" ? -(0.01 + Math.min(1, Math.max(0, (baza[i * 3 + 1] - yMl) / 6)) * 0.98) /* zapał: pierwsze rzędy dopingują najmocniej */ : typy[i] === "bojowka" ? -(1.01 + p) : typy[i] === "vip" || typy[i] === "rodzina" ? Math.min(0.99, p * 0.6 + 0.4) : p)), 1));
      // sektor gości: róg trybuny za bramką gości (dolny poziom) — barwy gości i osobne reakcje
      const aGosc = new Float32Array(n);
      const barwyOs = new Map<number, [string, string]>(), ubierz = (i: number, b: [string, string], gosc: boolean) => { const u = ubiorKibica(dnaK[i], b[0], b[1], { gosc, mlyn: !gosc }); im.setColorAt(i, col.set(u.koszulka)); col.set(u.kurtka).toArray(aKurtka, i * 3); };
      if (o.goscie?.razem) { let ile = 0; for (let i = 0; i < n; i++) if (typy[i] === "mlyn" && ile < o.goscie.ile && (Math.sin(i * 12.9898) * 43758.5453) % 1 > 0.1) { aGosc[i] = 1; ubierz(i, o.goscie.kolory, true); ile++; } }
      else if (o.goscie && o.goscie.ile > 0 && (z.klucz === "W" || z.klucz === "E")) {
        let ile = 0;
        // zwarty blok w rogu trybuny za bramką gości (x > 0, ujemne z): najbliżsi narożnika pierwsi, oba poziomy
        const kand = Array.from({ length: n }, (_, i) => i).filter((i) => baza[i * 3] * zg > 0).sort((p, q) => (baza[p * 3 + 2] + baza[p * 3 + 1] * 0.5) - (baza[q * 3 + 2] + baza[q * 3 + 1] * 0.5));
        for (const i of kand) { if (ile >= o.goscie.ile) break; aGosc[i] = 1; const u = ubiorKibica(dnaK[i], o.goscie.kolory[0], o.goscie.kolory[1], { gosc: true, kadra: !!o.kadry?.[1] }); im.setColorAt(i, col.set(u.koszulka)); col.set(u.kurtka).toArray(aKurtka, i * 3); ile++; }
      }
      // SW1: elita — w młynie i w sektorze gości (dolne rzędy, środek); mężczyźni, wysocy, bez barw. MODEL: 5% gości, najwyżej 45
      const elita = new Set<number>(), /** pierwszy rząd elity: część opiera się łokciami o płot */ przyPlocie = new Set<number>(), /** SW3: wchodzą na płot (kibic3d: naPlocie) */ wspina = new Set<number>(); { for (let i = 0; i < n; i++) if (typy[i] === "bojowka" && !aGosc[i]) elita.add(i); const g = Array.from({ length: n }, (_, i) => i).filter((i) => aGosc[i] === 1 && !o.goscie?.razem); if (g.length > 40 && !o.kadry?.[0] && !o.kadry?.[1]) { const y0 = g.reduce((a, i) => Math.min(a, baza[i * 3 + 1]), 99), sr = g.reduce((a, i) => a + baza[i * 3 + 2], 0) / g.length; g.sort((a, b) => Math.hypot((baza[a * 3 + 2] - sr) * 0.62, (baza[a * 3 + 1] - y0 - 0.6) * 2.2) - Math.hypot((baza[b * 3 + 2] - sr) * 0.62, (baza[b * 3 + 1] - y0 - 0.6) * 2.2)).slice(0, Math.min(45, Math.round(g.length * 0.05))).forEach((i) => elita.add(i)); }
        // SW3: pierwszy rząd przy płocie, do 9 m od środka grupy, mężczyźni; część z nich nie jest z elity, ale na płocie bez koszulki albo w czerni wygląda tak samo
        if (elita.size && !o.kadry?.[0] && !o.kadry?.[1]) for (const g of [false, true]) { const el = [...elita].filter((i) => (aGosc[i] === 1) === g); if (!el.length) continue; const y0 = el.reduce((a, i) => Math.min(a, baza[i * 3 + 1]), 99), sx = el.reduce((a, i) => a + baza[i * 3], 0) / el.length, sz = el.reduce((a, i) => a + baza[i * 3 + 2], 0) / el.length; const kand = Array.from({ length: n }, (_, i) => i).filter((i) => (aGosc[i] === 1) === g && (g || typy[i] === "mlyn" || typy[i] === "bojowka") && baza[i * 3 + 1] < y0 + 0.22 && plecTla(dnaK[i], "kibic") !== "K" && (dnaK[i] >>> 11) % 100 < 62).map((i) => [Math.hypot(baza[i * 3] - sx, baza[i * 3 + 2] - sz), i] as const).filter((q) => q[0] < 10).sort((a, b) => a[0] - b[0]); const na: number[] = []; for (const [, i] of kand) { if (na.length >= (g ? 12 : 22)) break; if (na.some((j) => Math.hypot(baza[i * 3] - baza[j * 3], baza[i * 3 + 2] - baza[j * 3 + 2]) < 1)) continue; /* metr odstępu: ręce i kolana nie wchodzą w sąsiada */ na.push(i); elita.add(i); wspina.add(i); } /* dwa pierwsze rzędy w środku grupy: sami jej ludzie, bez przypadkowych widzów w pasiastych koszulkach */ for (let i = 0; i < n; i++) if ((aGosc[i] === 1) === g && (g || typy[i] === "mlyn") && baza[i * 3 + 1] < y0 + 0.6 && plecTla(dnaK[i], "kibic") !== "K" && Math.hypot(baza[i * 3] - sx, baza[i * 3 + 2] - sz) < 7.5) elita.add(i); }
        const naPl: { m: THREE.Matrix4; ind: number; gosc: boolean }[] = (grupa.userData.naPlocie ??= []); /* kibiceNaPlocie: race w ich rękach */
        const yE = [...elita].reduce((a, i) => Math.min(a, baza[i * 3 + 1]), 99); for (const i of elita) if (baza[i * 3 + 1] < yE + 0.22 && (dnaK[i] >>> 7) % 100 < 58 && !wspina.has(i)) przyPlocie.add(i);
        const aPr = gK.getAttribute("aProg") as THREE.InstancedBufferAttribute, p0 = new THREE.Vector3(); for (const i of elita) { if (aPr.getX(i) > -1) aPr.setX(i, -(1.01 + prog[i])); const u = ubiorKibica(dnaK[i], kibD1, kibD2, { typ: "bojowka" }), lE = (aDna[i * 4] * 33.1 + 0.17) % 1, cie = 1 - THREE.MathUtils.smoothstep(U_UBIOR.uZima.value, 0.05, 0.6); im.setColorAt(i, col.set(lE < (aGosc[i] ? 0.52 : 0.34) * cie ? "#c99c80" : u.koszulka)); /* bez koszulki (kibic3d: golyE): z daleka kolor skóry */ col.set(u.kurtka).toArray(aKurtka, i * 3); im.getMatrixAt(i, mtx); mtx.decompose(p0, q, sc); const wz = 1 + ((dnaK[i] >>> 7) % 100) / 1400; p0.y += naPodlodze(wz) - naPodlodze(sc.y); if (przyPlocie.has(i) || wspina.has(i)) { p0.x += Math.sin(yaw[i]) * COFNIECIE_RZEDU; p0.z += Math.cos(yaw[i]) * COFNIECIE_RZEDU; } /* przy płocie: miejsce zmierzone do płotu, bez cofnięcia rzędu od balustrady */ sc.set(1.02, wz, 1.02); im.setMatrixAt(i, mtx.compose(p0, q, sc)); if (wspina.has(i)) naPl.push({ m: mtx.clone(), ind: aDna[i * 4], gosc: aGosc[i] === 1 }); } q.identity(); sc.set(1, 1, 1); }
      // zgody i układy: każda ekipa stoi razem, tylu ludzi, ilu przyjechało (ZG2), w barwach swojego klubu; miejsce w sektorze stałe dla meczu
      if (o.przyjaciele) for (const [l, ile, g] of [[o.przyjaciele.dom, resztaP.dom, false], [o.przyjaciele.gosc, resztaP.gosc, true]] as const) { if (!l.length || (g && o.goscie?.razem)) continue; const m = Array.from({ length: n }, (_, i) => i).filter((i) => !elita.has(i) && (g ? aGosc[i] === 1 : typy[i] === "mlyn" && !aGosc[i])); if (!m.length) continue;
        l.forEach((b, e) => { if (ile[e] <= 0) return; const h = rng(`${klub.nazwa}:zgoda:${z.klucz}:${g}:${b.join()}:${e}`), wolne = m.filter((i) => !barwyOs.has(i)); if (!wolne.length) return; const a = wolne[Math.floor(h() * wolne.length)], d = (i: number) => (baza[i * 3] - baza[a * 3]) ** 2 + ((baza[i * 3 + 1] - baza[a * 3 + 1]) * 1.6) ** 2 + (baza[i * 3 + 2] - baza[a * 3 + 2]) ** 2; for (const i of wolne.sort((p, q) => d(p) - d(q)).slice(0, Math.min(ile[e], Math.round(m.length * 0.5)))) { barwyOs.set(i, b); ubierz(i, b, g); ile[e]--; } (grupa.userData.ekipy ??= []).push({ gosc: g, nr: e, x: baza[a * 3], y: baza[a * 3 + 1], z: baza[a * 3 + 2] }); });
        if (typeof window !== "undefined") (window as unknown as { __wsparcie3d?: unknown }).__wsparcie3d = { ekipy: grupa.userData.ekipy, zostaloDom: [...resztaP.dom], zostaloGosc: [...resztaP.gosc], gdzie: [...((window as unknown as { __wsparcie3d?: { gdzie?: number[][] } }).__wsparcie3d?.gdzie ?? []), ...[...barwyOs.keys()].slice(0, 400).filter((_, q) => q % 40 === 0).map((i) => [baza[i * 3], baza[i * 3 + 1], baza[i * 3 + 2]].map((v) => +v.toFixed(1)))] }; } // diagnostyka zrzutów
      if (im.instanceColor) im.instanceColor.needsUpdate = true; (gK.getAttribute("aKurtka") as THREE.InstancedBufferAttribute).needsUpdate = true;
      { const kl = klasySasiadow(baza, n).klasy; for (let i = 0; i < n; i++) aDna[i * 4 + 1] += 10 * kl[i]; } // EM1: sąsiedzi mają różne zestawy ruchów
      if (im.instanceColor) { rozroznijSasiadow({ n, poz: baza, dna: aDna, koszulka: im.instanceColor.array as Float32Array, kurtka: aKurtka, kadra: (i) => o.kadry?.[aGosc[i] ? 1 : 0]?.wzor ?? 0, barwy: (i) => barwyOs.get(i) ?? (aGosc[i] && o.goscie ? o.goscie.kolory : [kibD1, kibD2]), pomin: (i) => elita.has(i),
        nowy: (i, los) => (barwyOs.has(i) ? ubiorKibica(dnaTla("kibic", `${klub.nazwa}:${z.klucz}:s${los}`, i), barwyOs.get(i)![0], barwyOs.get(i)![1], { gosc: !!aGosc[i] }) : aGosc[i] && o.goscie ? ubiorKibica(dnaTla("kibic", `${klub.nazwa}:${z.klucz}:s${los}`, i), o.goscie.kolory[0], o.goscie.kolory[1], { gosc: true, kadra: !!o.kadry?.[1] }) : ubiorKibica(dnaTla("kibic", `${klub.nazwa}:${z.klucz}:s${los}`, i), kibD1, kibD2, { kadra: !!o.kadry?.[0], mlyn: typy[i] === "mlyn", typ: typy[i] })) }); im.instanceColor.needsUpdate = true; }
      gK.setAttribute("aGosc", new THREE.InstancedBufferAttribute(aGosc, 1));
      // kibice 3D: kafle ~14 m (po ok. kilkaset osób) z kopią danych instancji (ta sama osoba = ten sam wygląd i ruch co sylwetka);
      // rysowane tylko kafle w zasięgu LOD — koszt wierzchołków ograniczony do najbliższych kibiców
      if (k3d && geo3d) {
        // narożniki (X: wszystkie rogi w jednym źródle, średnie x ≈ 0) — kafle 14 × 14 m w obu osiach: dawniej pas po x przez całą
        // szerokość (z od −74 do +77 m) liczył do budżetu 3D kibiców z rogu po drugiej stronie boiska (sesja 7, plan TV przy polu karnym)
        const osX = Math.abs(srX) > DL / 2 - 2, rogi = z.klucz === "X", kafle = new Map<string, number[]>();
        const geoE = elita.size ? kibicElity() : null; /* SW1: potężni mają własną siatkę, więc własne kafle */ const KAFEL_M = 7; // 2.2.0: 14 → 7 m i 3 m w górę: pełna bryła tylko tuż przy kamerze, mniej osób poza kadrem
        for (let i = 0; i < n; i++) { const kl0 = rogi ? `${Math.floor(baza[i * 3] / KAFEL_M)}:${Math.floor(baza[i * 3 + 2] / KAFEL_M)}:${Math.floor(baza[i * 3 + 1] / 6)}` : `${Math.floor((osX ? baza[i * 3 + 2] : baza[i * 3]) / KAFEL_M)}:${Math.floor(baza[i * 3 + 1] / 3)}`, kl = elita.has(i) && geoE ? `${wspina.has(i) ? "W" : "E"}${kl0}` : kl0; let l = kafle.get(kl); if (!l) kafle.set(kl, (l = [])); l.push(i); }
        const aP = gK.getAttribute("aProg") as THREE.InstancedBufferAttribute, aG = gK.getAttribute("aGosc") as THREE.InstancedBufferAttribute, aD = gK.getAttribute("aDna") as THREE.InstancedBufferAttribute;
        // ta sama osoba w obu LOD: kopia koszulki (kolor instancji), kurtki, progu, sektora gości i DNA ruchu
        for (const idx of kafle.values()) {
          const eK = !!geoE && elita.has(idx[0]), zE = eK ? (wspina.has(idx[0]) ? geoE!.plot : geoE!) : null, m = idx.length, g3 = zE ? wspolnaSiatka(zE.geo) : wspolnaSiatka(geo3d), im3 = new THREE.InstancedMesh(g3, k3d.mat, m), bx = new THREE.Box3();
          const p3 = new Float32Array(m), g3a = new Float32Array(m), d3 = new Float32Array(m * 4), ku3 = new Float32Array(m * 3);
          idx.forEach((i, j) => { im.getMatrixAt(i, mtx); im3.setMatrixAt(j, mtx); im.getColorAt(i, col); im3.setColorAt(j, col); p3[j] = aP.getX(i) - (wspina.has(i) ? 4 : przyPlocie.has(i) ? 2 : 0); g3a[j] = aG.getX(i) + (!elita.has(i) && plecTla(dnaK[i], "kibic") === "K" ? 2 : 0); /* 2.2.0: płeć kibica 3D (kibic3d: aPG.y) */ for (let c = 0; c < 4; c++) d3[j * 4 + c] = aD.array[i * 4 + c]; for (let c = 0; c < 3; c++) ku3[j * 3 + c] = aKurtka[i * 3 + c]; bx.expandByPoint(v.set(baza[i * 3], baza[i * 3 + 1], baza[i * 3 + 2])); });
          g3.setAttribute("aKurtka", new THREE.InstancedBufferAttribute(ku3, 3));
          { const pg = new Float32Array(m * 2); for (let j = 0; j < m; j++) { pg[j * 2] = p3[j]; pg[j * 2 + 1] = g3a[j]; } g3.setAttribute("aPG", new THREE.InstancedBufferAttribute(pg, 2)); } // spakowane (limit 16 atrybutów)
          g3.setAttribute("aDna", new THREE.InstancedBufferAttribute(d3, 4)); // 2.1.20: DNA ruchu i wyglądu kibica 3D (było w komentarzu — wszyscy kibice 3D z DNA 0: jednakowi)
          im3.frustumCulled = false; im3.castShadow = false; im3.name = "kibice3d:" + z.klucz; im3.userData.osoby = idx; /* EM1: numery tych samych osób w sylwetkach */ const lodI = zE ? zE.indeks : indeksKibicaLod(); if (lodI.daleko && g3.getIndex()?.count === lodI.blisko) { g3.setIndex(lodI.indeks); g3.setDrawRange(0, lodI.blisko); }
          // widoczni ci sami co w sylwetkach: indeksy < bieżącej liczby (wychodzenie, schowana trybuna) — lista rosnąca, więc licznik od początku
          const kf = { im: im3, bx, idx, c: 0, lim: (cam: THREE.Camera) => { const u = ukryj ? ukryj(cam) : 0; return Math.min(limit.n, u === 2 ? 0 : u === 1 ? nDol : n); } }; kafle3d.push(kf);
          im3.onBeforeRender = (r, _s, cam) => { wybierzLod(r, cam); im3.count = kf.c; if (lodI.daleko && g3.getIndex() === lodI.indeks) { const d = ((kf as { bw?: THREE.Box3 }).bw?.distanceToPoint(cam.position) ?? 0) * 2.7 / cam.projectionMatrix.elements[5]; wybierzListe(g3, lodI, d, eK ? 14 : 5); } }; im3.userData.limKib = (cam: THREE.Camera) => { const l = kf.lim(cam); let c = 0; while (c < idx.length && idx[c] < l) c++; return c; }; // 2.2.0: kibiceZBliska
          grupa.add(im3);
        }
      }
      if (o.goscie) goscieDiag.push(`${z.klucz}:${aGosc.reduce((a, b) => a + b, 0)}/${n}`);
      // szalik tylko u zajętego, widocznego kibica (uwaga koordynatora, zrzuty sesji 3: szaliki „nad pustymi miejscami”): indeksy
      // bez powtórzeń i rosnąco — liczba rysowanych = szaliki osób o indeksie < bieżącej liczby kibiców (wychodzenie, schowany górny poziom)
      const ileSz0 = Math.round(n * (mlyn ? 0.6 : 0.12)); // poza młynem szalik ma co ósmy kibic
      const szalIdx = (() => { const zb = new Set<number>(); for (let p = 0; p < ileSz0; p++) zb.add(Math.floor(r() * n)); for (const i of zb) if (elita.has(i) || typy[i] === "vip") zb.delete(i); for (const i of barwyOs.keys()) zb.add(i); /* ZG3: w ekipie zgody szalik ma każdy */ return Int32Array.from([...zb].sort((a, b) => a - b)); })(); // tyle samo losowań co dawniej (dalsza losowość stadionu bez zmian)
      const ileSz = szalIdx.length;
      let szal: THREE.InstancedMesh | undefined;
      const szalEkipy = (b: [string, string] | undefined, g: boolean): [string, string] | undefined => (b && podobneBarwy(b[0], g && o.goscie ? o.goscie.kolory[0] : kibD1) ? [b[1], b[0]] : b); // te same barwy co gospodarze: szalik z odwróconym tłem
      if (ileSz && !o.lekka) {
        // szalik: gruby (17 cm), oświetlony, w pasy barw klubu z frędzlami na końcach
        // szalik w sektorze gości — w barwach gości (kolor instancji = barwa 1, aK2 = pasy i frędzle)
        const gSz = new THREE.BoxGeometry(1.0, 0.17, 0.04, 4, 1, 1), mSz = new THREE.MeshLambertMaterial({ color: 0xffffff }), aK2 = new Float32Array(ileSz * 3);
        const hSz = Array.from({ length: ileSz }, (_, j) => { const x = Math.sin(j * 0.9 * 91.7) * 4375.85, w = x - Math.floor(x); return barwyOs.has(szalIdx[j]) ? w * 0.45 : w; /* ekipa zgody częściej trzyma szaliki w górze */ }), kolSz = Array.from({ length: ileSz }, (_, j) => j).sort((a, b) => hSz[a] - hSz[b]), uWid = { value: n };
        gSz.setAttribute("aFaza", new THREE.InstancedBufferAttribute(Float32Array.from(kolSz, (j) => j * 0.9), 1)); gSz.setAttribute("aHs", new THREE.InstancedBufferAttribute(Float32Array.from({ length: ileSz * 2 }, (_, i) => (i % 2 ? szalIdx[kolSz[i >> 1]] : hSz[kolSz[i >> 1]])), 2));
        for (let i = 0; i < ileSz; i++) col.set(szalEkipy(barwyOs.get(szalIdx[kolSz[i]]), !!aGosc[szalIdx[kolSz[i]]])?.[1] ?? (aGosc[szalIdx[kolSz[i]]] && o.goscie ? o.goscie.kolory[1] : kibD2)).toArray(aK2, i * 3), ((t) => { if (t && i % 2) col.set(t).toArray(aK2, i * 3); })(o.kadry?.[aGosc[szalIdx[kolSz[i]]] ? 1 : 0]?.trzecia); // kadra: co drugi szalik z trzecią barwą
        gSz.setAttribute("aK2", new THREE.InstancedBufferAttribute(aK2, 3));
        mSz.onBeforeCompile = (sh) => { // wymachiwanie szalikiem nad głową — w shaderze (bez przeliczania macierzy na CPU)
          sh.uniforms.uCzas = U_KIB.uCzas; sh.uniforms.uEmocje = U_KIB.uEmocje; sh.uniforms.uSzal = U_KIB.uSzal; sh.uniforms.uWid = uWid;
          sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vSzX; varying float vSzY; varying float vWz; varying vec3 vK2;")
            .replace("#include <color_fragment>", "#include <color_fragment>\nfloat pas = vWz < 0.2 ? step(0.5, fract(vSzX * 4.5)) : vWz < 0.4 ? step(0.0, vSzX) : vWz < 0.6 ? step(0.22, abs(vSzY)) : vWz < 0.8 ? step(0.34, abs(vSzX)) : step(0.5, fract(vSzX * 9.0)) * step(0.2, abs(vSzX)); /* każdy szalik z innym wzorem */ float konc = step(0.46, abs(vSzX));\ndiffuseColor.rgb = mix(mix(diffuseColor.rgb, vK2, pas * 0.85), vK2 * 0.8, konc);");
          sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float aFaza; attribute vec2 aHs; uniform float uWid; uniform float uSzal; attribute vec3 aK2; uniform float uCzas; uniform float uEmocje; varying float vSzX; varying float vSzY; varying float vWz; varying vec3 vK2;")
            .replace("#include <begin_vertex>", `#include <begin_vertex>
vSzX = position.x; vK2 = aK2; transformed.y -= (position.x * position.x) * 0.25; // lekko zwisa między dłońmi
float kat = sin(uCzas * ${mlyn ? "5.0" : "8.0"} + aFaza) * 0.6; float ck = cos(kat), sk = sin(kat);
transformed.xy = vec2(ck * transformed.x - sk * transformed.y, sk * transformed.x + ck * transformed.y);
transformed.y += abs(sin(uCzas * 4.0 + aFaza)) * 0.15;
// 2.2.0: szalik w górze tylko w chwilach śpiewu (początek meczu, co ok. minutę i po golu) i nie u wszystkich; poza tym na szyi (zwój w kibic3d)
{ float hSz = aHs.x, spiew = max(smoothstep(0.86, 0.97, cos(uCzas * 0.1)) * 0.6, smoothstep(0.55, 0.9, uEmocje) * 0.45) + 0.03; if (uSzal < -0.5) spiew = -0.1; /* po stracie i porażce szaliki w dół */ else if (uSzal > 0.5) spiew = 1.05; else if (uSzal > 0.2) spiew = max(spiew, 0.42) /* SW5: część wita pilota szalikiem nad głową */; vWz = fract(hSz * 17.3); vSzY = uv.y - 0.5; transformed *= smoothstep(hSz - 0.03, hSz + 0.03, spiew) * step(aHs.y + 0.5, uWid); transformed.z += ${PRZED_KRZESLEM.toFixed(2)}; }`);
        };
        mSz.customProgramCacheKey = () => "szalik2" + (mlyn ? "M" : "");
        szal = new THREE.InstancedMesh(gSz, mSz, ileSz);
        for (let i = 0; i < ileSz; i++) { const b = szalIdx[kolSz[i]]; szal.setColorAt(i, col.set(szalEkipy(barwyOs.get(b), !!aGosc[b])?.[0] ?? (aGosc[b] && o.goscie ? o.goscie.kolory[0] : kibD1)));
          v.set(baza[b * 3], baza[b * 3 + 1] + 1.16, baza[b * 3 + 2]); q.setFromAxisAngle(OS_Y, Math.atan2(-baza[b * 3], -baza[b * 3 + 2])); sc.set(1, 1, 1); mtx.compose(v, q, sc); szal.setMatrixAt(i, mtx); }
        szal.visible = mlyn;
        szal.frustumCulled = false; { const sz0 = szal; sz0.onBeforeRender = (_r, _s, cam) => { const u = ukryj ? ukryj(cam) : 0, wid = Math.min(limit.n, u === 2 ? 0 : u === 1 ? nDol : n);
          let c = 0; if (obrysK.distanceToPoint(cam.position) < 110) { const gl = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, sp = Math.max(gl(0.86, 0.97, Math.cos(U_KIB.uCzas.value * 0.1)) * 0.6, gl(0.55, 0.9, U_KIB.uEmocje.value) * 0.45, U_KIB.uSzal.value > 0.5 ? 1.05 : U_KIB.uSzal.value > 0.2 ? 0.42 : 0) + 0.03; while (U_KIB.uSzal.value > -0.5 && c < ileSz && hSz[kolSz[c]] < sp + 0.031) c++; } uWid.value = wid; sz0.count = c; /* tylko szaliki właśnie uniesione (kolejność wg progu; ten sam wzór co w shaderze) */ }; } // te same osoby co sylwetki (schowana trybuna/górny poziom, wychodzenie); LOD: dalej niż 110 m szalik ma < 1 px — nie rysujemy
        grupa.add(szal);
      }
      // młyn: flagi na drzewcach i flagi wywieszone na płocie przed pierwszym rzędem (barwy klubu; tylko pełna grafika)
      if (mlyn && !o.lekka && n > 12) {
        const pf: number[] = [], ileF = Math.min(28, Math.max(3, Math.round(n * 0.06)));
        let yMin = Infinity; for (let i = 0; i < n; i++) yMin = Math.min(yMin, baza[i * 3 + 1]);
        // drzewca od drugiego rzędu: płachta (0,8 m) z pierwszego rzędu powiewała nad pasem bezpieczeństwa (audyt 3D, przenikanie)
        for (let k = 0; k < ileF; k++) { let b = Math.floor(r() * n); for (let p = 0; p < 8 && baza[b * 3 + 1] < yMin + 0.3; p++) b = Math.floor(r() * n);
          if (baza[b * 3 + 1] < yMin + 0.3) continue; pf.push(baza[b * 3] + (r() - 0.5) * 0.3, baza[b * 3 + 1] + 1.01, baza[b * 3 + 2]); }
        const rzad = Array.from({ length: n }, (_, i) => i).filter((i) => baza[i * 3 + 1] < yMin + 0.3).sort((a, b) => Math.abs(baza[a * 3 + 2]) - Math.abs(baza[b * 3 + 2])); // od środka trybuny
        const pp: number[] = [], ob: number[] = [], zajete: number[] = [];
        for (const i of rzad) { const zz = baza[i * 3 + 2]; if (zajete.some((q) => Math.abs(q - zz) < 3.4) || ob.length >= 6) continue; zajete.push(zz); const kier = Math.sign(-baza[i * 3]) || 1; pp.push(-kier * Math.max(Math.abs(baza[i * 3] + kier * 0.85), DL / 2 + PAS_ZA_BRAMKA + 0.05), baza[i * 3 + 1] - 0.55, zz); ob.push(kier * Math.PI / 2); }
        for (const rk of [...(pf.length ? [rekwizytyKibicow({ pozycje: pf, kolory: [kol1, kol2], rodzaj: "drzewce", ziarno: Math.floor(r() * 1e6) })] : []), ...(ob.length ? [rekwizytyKibicow({ pozycje: pp, obroty: ob, kolory: [kol1, kol2], rodzaj: "plot", ziarno: Math.floor(r() * 1e6) })] : [])]) {
          const im2 = rk.obiekt, nn = im2.count;
          if (ukryj) im2.onBeforeRender = (_r, _s, cam) => { im2.count = ukryj(cam) === 0 ? nn : 0; }; // trybuna przy kamerze schowana
          im2.userData.rekwizytMlyna = true; /* 2.2.0: w meczu zastępuje je otoczenieMeczu/plotnaMlyna */ grupa.add(im2); rekwizyty.push(rk);
        }
      }
      // sektor gości: kilka flag na drzewcach w barwach gości (osobne losowanie — nie przesuwa losów reszty stadionu)
      const gIdx = o.goscie && !o.lekka ? Array.from({ length: n }, (_, i) => i).filter((i) => aGosc[i]) : [];
      if (o.goscie && gIdx.length > 30) {
        const rg = rng(klub.nazwa + ":goscie:" + z.klucz), pf: number[] = [];
        for (let k = 0; k < Math.min(8, Math.round(gIdx.length / 60) + 2); k++) { const b = gIdx[Math.floor(rg() * gIdx.length)]; pf.push(baza[b * 3] + (rg() - 0.5) * 0.3, baza[b * 3 + 1] + 1.01, baza[b * 3 + 2]); }
        const rk = rekwizytyKibicow({ pozycje: pf, kolory: o.goscie.kolory, rodzaj: "drzewce", ziarno: Math.floor(rg() * 1e6), flaga: o.goscie.kraj ? teksturaFlagiKraju(o.goscie.kraj, o.goscie.kolory) : null }), im2 = rk.obiekt, nn = im2.count;
        if (ukryj) im2.onBeforeRender = (_r, _s, cam) => { im2.count = ukryj(cam) === 0 ? nn : 0; };
        im2.userData.rekwizytMlyna = !o.goscie.kraj; grupa.add(im2); rekwizyty.push(rk);
      }
      if (z.drogi) (grupa.userData.drogiWyjsc ??= {})[z.klucz] = z.drogi;
      grupyKibicow.push({ im, baza, prog, mlyn, szal, szalIdx, yaw });
      yield `kibice:${z.klucz}`; // krok na trybunę (profilWygladu, ubiór, szaliki, flagi)
    }
  }
  const glowni = grupyKibicow.slice().sort((a, b) => b.baza.length - a.baza.length)[0];
  const kibice = glowni?.im, kibiceBaza = glowni?.baza ?? new Float32Array(0);
  // ——— oświetlenie: maszty w narożnikach albo reflektory pod dachem zamkniętej misy ———
  const reflektory: THREE.Object3D[] = [];
  const oswietlenie = klub.oswietlenie ?? klub.poziom <= 3;
  if (tryb?.swiatlaDach) {
    const m = tryb.swiatlaDach.material as THREE.MeshStandardMaterial;
    if (oswietlenie && (o.noc || o.wieczor)) { m.emissive.set(0xfff6d8); m.emissiveIntensity = o.noc ? 8 : 4; } // sesja 7: jasny pierścień lamp z bloomem (wzorzec N4)
    reflektory.push(...(tryb.swiatlaDachWsz?.length ? tryb.swiatlaDachWsz : [tryb.swiatlaDach]), ...(tryb.glowiceDachu ?? [])); // znaczniki: położenia głowic dla oswietlenieTV
  } else if (oswietlenie) {
    let maszty: { x: number; z: number; h: number; boczny?: boolean }[] = tryb?.maszty.length ? tryb.maszty : [-1, 1].flatMap((x) => [-1, 1].map((z) => ({ x: x * (DL / 2 + 16), z: z * (SZ / 2 + 16), h: 26 })));
    { // układ masztów z DNA obiektu: 4 narożne (typowo), 6 albo 8 niższych wzdłuż boków (częste na mniejszych stadionach)
      const wm = dnaS();
      if (!ks.bieznia && klub.poziom >= 3 && wm < 0.4) {
        const ile = wm < 0.22 ? 3 : 4, hB = klub.poziom >= 6 ? 16 : 20;
        maszty = [-1, 1].flatMap((sz) => Array.from({ length: ile }, (_, i) => ({ x: (-0.5 + i / (ile - 1)) * (DL - 20), z: sz * (frontBoku("S") + (strony[sz > 0 ? "S" : "N"] ?? 0) + 3), h: hB, boczny: true })));
      }
    }
    const matMaszt = new THREE.MeshStandardMaterial({ color: 0xb8bcc0, metalness: 0.7, roughness: 0.3 });
    const matPanel = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: new THREE.Color(o.noc || o.wieczor ? 0xfff6d8 : 0x000000), emissiveIntensity: o.noc ? 3 : o.wieczor ? 2 : 0 });
    for (const mp of maszty) {
      const h = mp.boczny ? mp.h : Math.max(mp.h, klub.poziom <= 2 ? 40 : 26);
      // sesja 7: maszt proceduralny (słup stożkowy, drabina z koszem, podest, rama z osobnymi naświetlaczami) zamiast modelu z Blendera
      const [rz, kol] = mp.boczny ? [2, 4] : klub.poziom <= 1 ? [4, 8] : klub.poziom <= 3 ? [3, 7] : klub.poziom <= 5 ? [3, 5] : [2, 4];
      const mb = zbudujMaszt(h, rz, kol, !!o.lekka);
      if (mb) {
        mb.position.set(mp.x, 0, mp.z); mb.rotation.y = Math.atan2(mp.x, mp.z); grupa.add(mb); // naświetlacze (lokalne -Z) skierowane na środek boiska
        mb.traverse((x) => { const mm = (x as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (mm && mm.name === "lampa") { mm.emissiveIntensity = o.noc ? 8 : o.wieczor ? 4 : 0.15; } });
        const glowa = new THREE.Object3D(); glowa.position.set(mp.x, h + 1, mp.z); grupa.add(glowa); reflektory.push(glowa); continue;
      }
      const maszt = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.6, h), matMaszt);
      maszt.position.set(mp.x, h / 2, mp.z); maszt.castShadow = !o.lekka; grupa.add(maszt);
      const panel = new THREE.Mesh(new THREE.BoxGeometry(6, 3, 0.5), matPanel);
      panel.position.set(mp.x, h + 1, mp.z); panel.lookAt(0, 0, 0); grupa.add(panel); reflektory.push(panel);
    }
  }
  yield "oswietlenie";
  // ——— tablica wyników (modele z Blendera w detalach stadionu; prosta bryła tylko, gdy modele jeszcze niewczytane) ———
  const tp = tryb?.tablica;
  const detale = dodajDetale(grupa, { nazwa: klub.nazwa, skrot: klub.skrot ?? klub.nazwa.slice(0, 3), poziom: klub.poziom, poj, kol1, kol2, ks, strony, y0: klub.poziom <= 3 ? 1.2 : nisko ? 0.5 : 0.9,
    noc: o.noc, snieg: o.snieg, deszcz: o.deszcz, lekka: !!o.lekka, telebimy: tryb?.telebimy, tablicaZawieszona: tp && tp.zawieszona ? { x: tp.x, y: tp.y, z: tp.z } : null, dachS: !!ks.trybuny.S?.dach, rodzajTablicy: o.tablica });
  if (!czesciDetalu("tablica_reczna") && o.tablica !== "brak" && !tryb?.telebimy) {
  const elektr = klub.poziom <= 4;
  const tab = new THREE.Mesh(new THREE.BoxGeometry(elektr ? 12 : 5, elektr ? 5 : 2.4, 0.4), new THREE.MeshStandardMaterial({ color: elektr ? 0x111111 : 0x1d3d1d, emissive: elektr ? new THREE.Color(0x223344) : new THREE.Color(0), emissiveIntensity: 0.6 }));
  if (tp && tp.zawieszona) tab.position.set(tp.x, tp.y, tp.z);
  else if (tp && tp.y > 0) {
    tab.position.set(tp.x, tp.y + (elektr ? 3 : 1.5), tp.z);
    for (const dz of [-3, 3]) { const n = new THREE.Mesh(new THREE.BoxGeometry(0.3, tab.position.y, 0.3), matBeton); n.position.set(tp.x - 0.4, tab.position.y / 2, tp.z + (elektr ? dz : dz / 2.5)); grupa.add(n); }
  } else {
    tab.position.set(tp ? tp.x : -(DL / 2 + 10), elektr ? 14 : 2.6, 0);
    const n = new THREE.Mesh(new THREE.CylinderGeometry(elektr ? 0.3 : 0.08, elektr ? 0.3 : 0.08, tab.position.y), matBeton); n.position.set(tab.position.x - 0.3, tab.position.y / 2, 0); grupa.add(n);
  }
  tab.rotation.y = Math.PI / 2; tab.name = "tablica"; grupa.add(tab);
  }
  // ——— małe boisko (niższe ligi): ogrodzenie z siatki, budynek klubowy z szatniami ———
  if (klub.poziom >= 6 || poj < 1500) {
    const dP = dnaStadionu("plot:" + klub.nazwa), rodzPlotu = dP() < 0.6 ? "siatka" : dP() < 0.65 ? "panele" : "beton"; // ogrodzenie z DNA obiektu
    const g = new Geo(), slup = kolor(rodzPlotu === "panele" ? 0x2f5a3a : [0x4f6b52, 0x6a6e72, 0x3a4a6a][Math.floor(dP() * 3)]);
    const mur = kolor([0xf0ead8, 0xe8e0c8, 0xdfe6e0, 0xe9d6b0, 0xd8dfe8, 0xc9b49a, 0xf2e6c8, 0xb5523a][Math.floor(dP() * 8)]), dachK = kolor(o.snieg ? 0xeef2f5 : [0x5a5d62, 0x8a3b2a, 0x3d3f44, 0x6b2e22][Math.floor(dP() * 4)]);
    const zS0 = Math.max(SZ / 2 + 16, frontBoku("S") + (strony.S ?? 0) + 5), zN = Math.max(SZ / 2 + 14, frontBoku("N") + (strony.N ?? 0) + 5), xE = DL / 2 + 14 + (strony.E ?? 0), xW = DL / 2 + 14 + (strony.W ?? 0);
    // budynek klubowy (szatnie) przy narożniku trybuny głównej (losy z DNA w tej samej kolejności co dotąd)
    const bW = 10 + Math.floor(dP() * 10), bD = 6 + Math.floor(dP() * 4), pietro = klub.poziom <= 6 && dP() < 0.3, bH = pietro ? 6.6 : 3.6 + dP() * 0.8;
    // przód budynku 8 m od linii bocznej (było min(…) z płotem: przy płytkiej działce budynek i maszt flagi wchodziły w pas
    // bezpieczeństwa 6 m) — płot odsuwamy za budynek
    const bx = (dP() < 0.5 ? -1 : 1) * (DL / 2 + 2 - bW / 2 + dP() * 6), bz = Math.max(frontBoku("S") + 2.2, SZ / 2 + 8) + bD / 2, zS = Math.max(zS0, bz + bD / 2 + 2);
    const pts: [number, number][] = [[-xW, -zN], [xE, -zN], [xE, zS], [-xW, zS]];
    const siatkaPos: number[] = [], siatkaUv: number[] = [];
    for (let i = 0; i < 4; i++) {
      const [x0, z0] = pts[i], [x1, z1] = pts[(i + 1) % 4], L = Math.hypot(x1 - x0, z1 - z0), H = 2.4;
      if (rodzPlotu === "beton") { // płot z płyt betonowych (ażurowe przęsła 2 m)
        const rot = -Math.atan2(z1 - z0, x1 - x0), szary = kolor(o.snieg ? 0xe0e2e2 : 0x9a9a92), ciem = kolor(0x7a7a72);
        for (let s = 0; s + 2 <= L; s += 2) { const cx = x0 + ((x1 - x0) * (s + 1)) / L, cz = z0 + ((z1 - z0) * (s + 1)) / L; g.box(cx, 0.9, cz, 1.95, 1.8, 0.08, szary, rot); g.box(cx, 0.45, cz, 1.6, 0.25, 0.1, ciem, rot); }
        for (let s = 0; s <= L; s += 2) g.box(x0 + ((x1 - x0) * s) / L, 1, z0 + ((z1 - z0) * s) / L, 0.16, 2, 0.16, ciem);
        continue;
      }
      for (let s = 0; s <= L; s += rodzPlotu === "panele" ? 2.5 : 3) g.box(x0 + ((x1 - x0) * s) / L, H / 2, z0 + ((z1 - z0) * s) / L, 0.08, H, 0.08, slup);
      siatkaPos.push(x0, 0, z0, x1, 0, z1, x1, H, z1, x0, 0, z0, x1, H, z1, x0, H, z0);
      siatkaUv.push(0, 0, L / 1.2, 0, L / 1.2, H / 1.2, 0, 0, L / 1.2, H / 1.2, 0, H / 1.2);
    }
    if (klub.poziom < 8 || dP() < 0.45) { // w klasie A/B często same kontenery (detale stadionu)
    grupa.userData.budynekKlubowy = { x: bx, z: bz, w: bW, d: bD, h: bH }; // zwiedzanie stadionu (zwiedzanie/ujecia.ts): ujęcie „Budynek klubowy”
    g.box(bx, bH / 2, bz, bW, bH, bD, mur);
    if (dP() < 0.5) g.box(bx, bH + 0.15, bz, bW + 0.6, 0.3, bD + 0.6, dachK);
    else { const hD = bD * 0.35; g.quad([bx - bW / 2 - 0.3, bH, bz - bD / 2 - 0.3], [bx + bW / 2 + 0.3, bH, bz - bD / 2 - 0.3], [bx + bW / 2 + 0.3, bH + hD, bz], [bx - bW / 2 - 0.3, bH + hD, bz], dachK);
      g.quad([bx + bW / 2 + 0.3, bH, bz + bD / 2 + 0.3], [bx - bW / 2 - 0.3, bH, bz + bD / 2 + 0.3], [bx - bW / 2 - 0.3, bH + hD, bz], [bx + bW / 2 + 0.3, bH + hD, bz], dachK);
      g.tri([bx - bW / 2, bH, bz + bD / 2], [bx - bW / 2, bH, bz - bD / 2], [bx - bW / 2, bH + hD, bz], mur); g.tri([bx + bW / 2, bH, bz - bD / 2], [bx + bW / 2, bH, bz + bD / 2], [bx + bW / 2, bH + hD, bz], mur); }
    g.box(bx + bW * 0.2, 1.1, bz - bD / 2 - 0.02, 1.2, 2.2, 0.06, kolor([0x6b4a2e, 0x34404c, 0x8a2a2a, 0xdddddd][Math.floor(dP() * 4)]));
    for (let dx = -bW / 2 + 1.8; dx < bW / 2 - 1; dx += 2.6 + dP() * 1.2) if (Math.abs(dx - bW * 0.2) > 1.4) for (const yy of pietro ? [1.8, 4.9] : [2.0]) g.box(bx + dx, yy, bz - bD / 2 - 0.02, 1.4, 1.0, 0.06, kolor(0x34404c));
    }
    // maszt z flagą klubu
    g.box(bx + 9.5, 4, bz - 2, 0.12, 8, 0.12, kolor(0xdddddd)); g.box(bx + 10.5, 7.3, bz - 2, 2, 1.2, 0.04, kolor(kol1)); g.box(bx + 10.5, 6.7, bz - 2, 2, 0.6, 0.05, kolor(kol2));
    const m = new THREE.Mesh(g.zbuduj(), matTryb); m.castShadow = !o.lekka; grupa.add(m);
    const cv = canvas(32, 32), x = cv.getContext("2d")!; x.strokeStyle = "rgba(70,95,75,0.9)"; x.lineWidth = 2;
    x.beginPath(); x.moveTo(0, 16); x.lineTo(16, 0); x.lineTo(32, 16); x.lineTo(16, 32); x.closePath(); x.stroke();
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
    const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.Float32BufferAttribute(siatkaPos, 3)); sg.setAttribute("uv", new THREE.Float32BufferAttribute(siatkaUv, 2)); sg.computeVertexNormals();
    const siatka = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, depthWrite: false })); siatka.name = "siatkaOgrodzenia"; grupa.add(siatka);
  }
  yield "detale";
  // ——— otoczenie: metropolia / miasto / wieś (#32) ———
  const obrysB = (ks as { obrysMisy?: [number, number][] }).obrysMisy;
  const typ = typOtoczenia(klub, s, ksReal); let otoczenieGr: THREE.Group | undefined;
  { // prawdziwe otoczenie z OSM (bez zabudowy w prostokącie stadionu) albo proceduralne
    const bz = !!ks.bieznia, mx = Math.max(strony.E ?? 0, strony.W ?? 0), mz = Math.max(strony.S ?? 0, strony.N ?? 0);
    const strefa = { hx: Math.max(DL / 2 + 20, (bz ? 89.6 : frontBoku("W")) + mx + 8), hz: Math.max(SZ / 2 + 22, frontBoku("S", bz) + mz + 8) };
    if (obrysB) { strefa.hx = Math.max(...obrysB.map((p) => Math.abs(p[0]))) + 3; strefa.hz = Math.max(...obrysB.map((p) => Math.abs(p[1]))) + 3; } // prawdziwa bryła: bez drzew i dróg w budynku
    const ot = zbudujOtoczenieKlubu(klub, typ, r, (tryb?.zasieg ?? 75) + 18, matTryb, { noc: o.noc, wieczor: o.wieczor, snieg: o.snieg, deszcz: o.deszcz, miesiac: miesiacGry(s), lekka: !!o.lekka }, 70 + Math.sqrt(poj) * 0.9, strefa); // orbita kamery menu (Stadion3DMenu/Widok)
    if (ot.osm) teren.visible = false; // podłoże daje otoczenie OSM (warstwy użytków, dróg, wód)
    ot.grupa.userData.otoczenie = true; otoczenieGr = ot.grupa; // klin kamery TV (klinKameryTV) tnie tylko otoczenie
    grupa.add(ot.grupa);
  }
  yield "otoczenie";
  // ——— place budowy: ogrodzenie, dźwig, robotnicy ———
  for (const b of o.budowy ?? []) {
    const bud = new THREE.Group();
    const strona: Strona = b.cel.rodzaj === "stadion" ? (["S", "N", "W", "E"] as Strona[]).find((x) => !strony[x]) ?? "S" : "S";
    const pos = b.cel.rodzaj === "stadion" ? (strona === "S" ? [0, SZ / 2 + 30] : strona === "N" ? [0, -SZ / 2 - 30] : strona === "W" ? [-DL / 2 - 30, 0] : [DL / 2 + 30, 0]) : [70 + r() * 30, -60 + r() * 120];
    const plac = new THREE.Mesh(new THREE.PlaneGeometry(36, 18), new THREE.MeshStandardMaterial({ color: 0x8a7a5c, roughness: 1 })); plac.rotation.x = -Math.PI / 2; plac.position.y = 0.03; bud.add(plac);
    const sieg = new THREE.Mesh(new THREE.BoxGeometry(36, 1.8, 18), new THREE.MeshBasicMaterial({ color: 0xff7a1a, wireframe: true })); sieg.position.y = 0.9; bud.add(sieg);
    const zolty = new THREE.MeshStandardMaterial({ color: 0xffcc00, metalness: 0.3 });
    const wieza = new THREE.Mesh(new THREE.BoxGeometry(1.4, 34, 1.4), zolty); wieza.position.set(6, 17, 0); bud.add(wieza);
    const wys = new THREE.Mesh(new THREE.BoxGeometry(34, 1, 1), zolty); wys.position.set(-4, 34, 0); wys.name = "wysiegnik"; bud.add(wys);
    const lina = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 20), new THREE.MeshStandardMaterial({ color: 0x222222 })); lina.position.set(-14, 24, 0); bud.add(lina);
    for (let i = 0; i < 6; i++) { const w = robotnik(`${klub.id}-${b.cel.rodzaj}-${i}`, o); w.position.set(-14 + r() * 28, 0, -7 + r() * 14); w.rotation.y = r() * 6; w.userData.ry0 = w.rotation.y; w.name = "robotnik"; bud.add(w); }
    const kop = new THREE.Mesh(new THREE.BoxGeometry(4, 2.4, 2.4), zolty); kop.position.set(-8, 1.2, 4); bud.add(kop);
    const pozP = b.cel.rodzaj === "stadion" ? b.cel.projekt?.poz : undefined; // miejsce wybrane w projekcie trybuny (plan 2D / duch 3D)
    if (pozP) { bud.position.set(pozP.x, 0, pozP.z); bud.rotation.y = (pozP.rot * Math.PI) / 180; } else bud.position.set(pos[0], 0, pos[1]); grupa.add(bud);
  }
  // obiekty animowane zebrane raz (było: traverse całego stadionu w każdej klatce)
  const dzwigi: THREE.Object3D[] = [], robotnicy: THREE.Object3D[] = [];
  grupa.traverse((x) => { if (x.name === "wysiegnik") dzwigi.push(x); if (x.name === "robotnik") robotnicy.push(x); });
  let tRekw = 0, emG0 = 0;
  const aktualizuj = (t: number, emocje: number, rk?: ReakcjeTrybun) => {
    U_KIB.uEmocjeG.value = rk?.emG ?? emocje; U_KIB.uDoping.value = rk?.doping ?? 0; U_KIB.uDopingG.value = rk?.dopingG ?? 0; U_KIB.uTakt.value = rk?.takt ?? 2; U_KIB.uOch.value = rk?.och ?? 0; U_KIB.uGwizdy.value = rk?.gwizdy ?? 0;
    // kibice: siedzą; przy groźnej akcji wstają (każdy z innym progiem), przy golu skaczą; młyn stoi i skacze cały mecz —
    // wszystko w shaderze (uniform czasu i emocji); na CPU tylko widoczność szalików
    if (rk?.waga) [U_KIB.uWagaD.value, U_KIB.uWagaG.value] = rk.waga; { const g = U_KIB.uEmocjeG.value; if (emocje > 0.92 && U_KIB.uEmocje.value <= 0.92) U_KIB.uGolD.value = t; if (rk?.emG != null && g > 0.92 && emG0 <= 0.92) U_KIB.uGolG.value = t; if (t < U_KIB.uGolD.value) U_KIB.uGolD.value = 0; if (t < U_KIB.uGolG.value) U_KIB.uGolG.value = 0; emG0 = g; } // gol: szczyt emocji swoich kibiców
    U_KIB.uCzas.value = t; U_KIB.uEmocje.value = emocje;
    for (const g of grupyKibicow) if (g.szal) g.szal.visible = g.mlyn || emocje > 0.35 || (rk?.doping ?? 0) > 0.4; // szaliki w górę przy dopingu
    for (const x of dzwigi) x.rotation.y = Math.sin(t * 0.15) * 0.6;
    for (const x of robotnicy) x.rotation.y = (x.userData.ry0 ?? 0) + Math.sin(t * 0.7 + x.id) * 0.5; // 2.1.12: praca w miejscu, stopy na ziemi (wcześniej podskoki nad placem)
    for (const krok of ruchChoragiewek) krok(t);
    for (const f of choragiewkiRozne) f.rotation.y = Math.sin(t * 2.2 + f.position.z) * 0.25; // chorągiewki rożne na wietrze
    detale.aktualizuj(t); // flagi, dym z grilla
    const dtR = Math.min(0.1, Math.max(0, t - tRekw)); tRekw = t; for (const x of rekwizyty) x.aktualizuj(dtR, Math.max(rk?.doping ?? 0, emocje * 0.8)); // flagi łopoczą szybciej przy dopingu
  };
  // fala meksykańska / latarki telefonów (wieczorem, nocą) / wychodzenie kibiców (ułamek 0..1 — najpierw górne rzędy i końce list)
  const fala = (sila: number) => { U_KIB.uFala.value = Math.max(0, Math.min(1, sila)); };
  const latarki = (wl: boolean) => { U_KIB.uLatarki.value = wl ? 1 : 0; };
  const kibiceWychodza = (ulamek: number) => { const f = Math.max(0, Math.min(0.95, ulamek)); grupyKibicow.forEach((g, i) => { g.im.userData.limitWidzow ??= limity[i]; if ((grupa.userData.wychodzaIda as Set<string> | undefined)?.has(g.im.name.slice(7))) return; /* EM1: sektor przy kamerze opróżnia się schodami (wychodzenie3d) */ if (limity[i]) limity[i].n = Math.round((g.baza.length / 3) * (1 - f)); }); };
  fala(0); latarki(false);
  try { dodajSponsorowStadionu(grupa, s, klub, { obrysy, lekka: !!o.lekka, nisko, barierka }); const gs = grupa.getObjectByName("sponsorzyStadionu"); if (gs) oznaczWyposazenie(gs, "reklamy"); } catch { /* reklamy to dodatek — nigdy nie psują sceny */ }
  if (o.miniMiasto) { try { dodajMiniMiasto(grupa, s, klub, { obrysy: obrysB ? obrysy.map((q) => { // obiekty wokół stadionu za ścianą budynku, nie za ostatnim rzędem
    const min = q.min.clone(), max = q.max.clone(), xs = obrysB.map((p) => p[0]), zs = obrysB.map((p) => p[1]);
    if (q.klucz === "S") max.z = Math.max(...zs); if (q.klucz === "N") min.z = Math.min(...zs); if (q.klucz === "E") max.x = Math.max(...xs); if (q.klucz === "W") min.x = Math.min(...xs);
    return { ...q, min, max };
  }) : obrysy, lekka: !!o.lekka, noc: o.noc, wieczor: !!o.wieczor, snieg: o.snieg, deszcz: o.deszcz, widzowie: o.widzowie, goscie: o.goscie?.ile, kol1, kol2, skrot: klub.skrot, zasieg: tryb?.zasieg ?? 75 }); } catch { /* mini-miasto to dodatek — nigdy nie psuje sceny */ } }
  grupa.userData.trybuny = { fala, latarki, kibiceWychodza }; // 2.1.24: reżyser trybun nowej sceny (hak otoczenia) — fala, latarki, wychodzenie
  grupa.userData.obrysy = obrysy; // 2.1.24: obrysy trybun dla haka otoczenia nowej sceny (mecz3d/haki — kontekst daje samą grupę): młyn, race, oprawy
  Object.assign(wynik, { obrysy, grupa, kibice, kibiceBaza, reflektory, siatki, aktualizuj, ledy, tablica: detale.tablica, fala, latarki, kibiceWychodza, goscieDiag, otoczenie: otoczenieGr });
}

/** Robotnik budowlany (2.1.12): pełna postać z ubiorem roli (kamizelka z napisem, spodnie robocze, buty, kask) z jednego źródła
 *  (ui/ubiorOsob → three/osoby3d) — wcześniej bryła z pudełek bez rąk i nóg. Pogoda jak na stadionie (śnieg: kurtka pod kamizelką). */
function robotnik(id: string, o: OpcjeStadionu): THREE.Group {
  const p = postacOsoby("robotnik", `budowa-${id}`, { opad: o.snieg ? "snieg" : o.deszcz ? "deszcz" : null, temp: o.snieg || o.mroz ? -2 : undefined }, { seed: 900, lekka: !!o.lekka }, false);
  p.g.traverse((x) => (x.castShadow = false));
  return p.g;
}

/** Niebo jako gradient (dzień / wieczór / noc z gwiazdami) — tło sceny. */
export function teksturaNieba(pora: "dzien" | "wieczor" | "noc", mgla: boolean): THREE.CanvasTexture {
  const c = canvas(16, 512), g = c.getContext("2d")!; const gr = g.createLinearGradient(0, 0, 0, 512);
  const st: [number, string][] = mgla ? [[0, "#9aa4ab"], [1, "#c9d0d4"]]
    : pora === "noc" ? [[0, "#01030a"], [0.55, "#0a1530"], [0.85, "#1b2a4d"], [1, "#2a3556"]]
    : pora === "wieczor" ? [[0, "#22346e"], [0.45, "#7b5aa0"], [0.72, "#f08a5a"], [0.9, "#ffc27a"], [1, "#ffe0a8"]]
    : [[0, "#3f86d6"], [0.6, "#8fc0ef"], [1, "#d7ecfb"]];
  for (const [o, k] of st) gr.addColorStop(o, k);
  g.fillStyle = gr; g.fillRect(0, 0, 16, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** Światło sceny: dzień (słońce z cieniem), wieczór (niskie złote słońce, długie cienie + reflektory) albo noc pod reflektorami. */
export interface SwiatlaSceny { slonce: THREE.DirectionalLight; hemi: THREE.HemisphereLight; kontra?: THREE.DirectionalLight; spoty: THREE.SpotLight[]; gwiazdy?: THREE.Points }
/** `opad`: przy śniegu/deszczu niebo zaciągnięte — słońce przygaszone, cień słaby i rozmyty (pokrywaSniegu.swiatloOpadu). */
/** Kamera cienia słońca obejmuje całe boisko z pasem 6 m i postaciami do 3 m — liczone w układzie światła (nocą „słońce”
 *  stoi prawie pionowo i obrócony prostokąt ±75 × ±55 m ucinał cień w narożnikach; audyt 3D). Tylko poszerza. */
/** UWAGA (jedno miejsce na pudło cienia słońca): scena meczu MeczGrany3D liczy pudło z kadru w mecz3d/cienSlonca.ts (ruchoma
 *  kamera, pas przed trybunami — tu za mały zasięg dawał trójkątne kliny). Nie dodawać trzeciej — rozszerzać jedną z tych dwóch. */
export function objmijCieniemBoisko(sl: THREE.DirectionalLight, zapas = 6): void {
  const c = sl.shadow.camera as THREE.OrthographicCamera, k = new THREE.OrthographicCamera(), v = new THREE.Vector3();
  k.position.copy(sl.position); k.lookAt(sl.target.position); k.updateMatrixWorld(true); const odw = k.matrixWorld.clone().invert();
  for (const x of [-DL / 2 - zapas, DL / 2 + zapas]) for (const z of [-SZ / 2 - zapas, SZ / 2 + zapas]) for (const y of [0, 3]) {
    v.set(x, y, z).applyMatrix4(odw); c.left = Math.min(c.left, v.x - 1); c.right = Math.max(c.right, v.x + 1); c.bottom = Math.min(c.bottom, v.y - 1); c.top = Math.max(c.top, v.y + 1);
    c.near = Math.max(0.5, Math.min(c.near, -v.z - 20)); c.far = Math.max(c.far, -v.z + 20);
  }
  c.updateProjectionMatrix();
}
export function swiatla(scena: THREE.Scene, noc: boolean, mgla: boolean, lekka: boolean, wieczor = false, opad?: Opad): SwiatlaSceny {
  const so = swiatloOpadu(opad);
  const pora = noc ? "noc" : wieczor ? "wieczor" : "dzien";
  scena.background = teksturaNieba(pora, mgla);
  const horyzont = new THREE.Color(mgla ? 0xb9c2c8 : noc ? 0x1b2a4d : wieczor ? 0xe9a273 : 0xc4def3);
  scena.fog = new THREE.Fog(horyzont, mgla ? 40 : 160, mgla ? 170 : 560);
  const hemi = new THREE.HemisphereLight(noc ? 0x6b7aa8 : wieczor ? 0xffc79a : 0xdfeeff, noc ? 0x1a2a1a : wieczor ? 0x4a3a2a : 0x445533, noc ? 0.55 : wieczor ? 0.7 : 0.9); scena.add(hemi);
  const slonce = new THREE.DirectionalLight(noc ? 0xfff4dd : wieczor ? 0xffa35a : 0xfff2d8, noc ? 1.6 : wieczor ? 2.6 : 2.4);
  if (noc) slonce.position.set(20, 90, 30); else if (wieczor) slonce.position.set(120, 32, 70); else slonce.position.set(60, 80, 45);
  hemi.intensity *= so.hemi; if (!noc) slonce.intensity *= so.slonce; if (opad === "snieg") hemi.groundColor.set(0x9aa0a8); slonce.shadow.intensity = so.cienMaks; slonce.shadow.radius = so.promienCienia;
  slonce.castShadow = true; { const m = mapaCieni(parametryAktywne(), lekka ? 1024 : 2048, cechyUrzadzenia().ios ? 2048 : cechyUrzadzenia().maxTekstura); /* iPhone: 16 MB zamiast 64 MB na cień podglądu */ slonce.shadow.mapSize.set(m, m); } // 2.1.18: 4K 4096
  const c = slonce.shadow.camera as THREE.OrthographicCamera; c.left = -75; c.right = 75; c.top = 55; c.bottom = -55; c.near = 10; c.far = 260; slonce.shadow.bias = -0.0004;
  objmijCieniemBoisko(slonce);
  scena.add(slonce);
  let kontra: THREE.DirectionalLight | undefined; const spoty: THREE.SpotLight[] = []; let gwiazdy: THREE.Points | undefined;
  if (wieczor) { kontra = new THREE.DirectionalLight(0x7f8cff, 0.35); kontra.position.set(-60, 40, -50); scena.add(kontra); }
  if (noc || wieczor) for (const x of [-1, 1]) for (const z of [-1, 1]) { const sp = new THREE.SpotLight(0xfff1e7, /* ok. 5800 K — UEFA Stadium Lighting Guide 2023 (temperatura barwowa 4200–6200 K) */ noc ? 900 : 380, 220, 0.75, 0.6, 1.3); sp.position.set(x * (DL / 2 + 16), 34, z * (SZ / 2 + 16)); sp.target.position.set(-x * 8, 0, -z * 6); scena.add(sp, sp.target); spoty.push(sp); }
  if (noc && !lekka && !mgla) {
    // gwiazdy na niebie
    const n = 400, poz = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const th = Math.random() * Math.PI * 2, ph = Math.random() * 0.45 + 0.08, R = 600; poz[i * 3] = Math.cos(th) * Math.cos(ph) * R; poz[i * 3 + 1] = Math.sin(ph) * R; poz[i * 3 + 2] = Math.sin(th) * Math.cos(ph) * R; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(poz, 3));
    gwiazdy = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.8 })); scena.add(gwiazdy);
  }
  return { slonce, hemi, kontra, spoty, gwiazdy };
}

/** Zamiana ciężkich materiałów (PBR) na lekkie (Lambert) — błyskawiczne przygotowanie grafiki na telefonach. */
export function uproscMaterialy(obj: THREE.Object3D, opcje: { twarze?: boolean } = {}) {
  const cache = new Map<THREE.Material, THREE.Material>();
  obj.traverse((o) => {
    const mesh = o as THREE.Mesh; const m = mesh.material as THREE.Material | THREE.Material[] | undefined;
    if (!m || Array.isArray(m) || !(m instanceof THREE.MeshStandardMaterial)) return;
    let n = cache.get(m);
    if (!n && m.userData.wersjaLekka) { n = (m.userData.wersjaLekka as () => THREE.Material)(); cache.set(m, n); } // ubrania 4K mają własny lekki materiał
    if (!n) {
      n = new THREE.MeshLambertMaterial({ color: m.color, vertexColors: m.vertexColors, map: m.map, transparent: m.transparent, opacity: m.opacity, alphaTest: m.alphaTest, side: m.side, emissive: m.emissive, emissiveIntensity: m.emissiveIntensity, emissiveMap: m.emissiveMap, depthWrite: m.depthWrite });
      // trybuny: rzędy krzesełek / beton / blacha nakładane w shaderze działają i w Lambercie — bez tego na telefonie trybuna była gładkim szarym klockiem
      // P16: sceny rozmów (opcje.twarze) — twarz z DNA zostaje w Lambercie (oczy, brwi, mruganie, wnętrze ust; mimika z morfów) — uproszczona mimika trybu lekkiego
      // 2.2.0: strój — shader tkaniny korzysta ze splotu (mapa normalnych i jej układ styczny); bez mapy getr się nie kompilował i znikał
      if (m.userData.splotDlaLamberta && m.normalMap) { const l = n as THREE.MeshLambertMaterial; l.normalMap = m.normalMap; l.normalScale.copy(m.normalScale); }
      if (m.userData.shaderDlaLamberta || (opcje.twarze && m.userData.twarz && !m.userData.foto)) { const { STANDARD: _s, PHYSICAL: _p, ...def } = ((m as { defines?: Record<string, unknown> }).defines ?? {}); /* bez własnych defines (SKORA_4K, LINIA_W) shader skóry się nie kompilował — szatnia na słabym telefonie bez głów */ if (Object.keys(def).length) n.defines = { ...(n.defines ?? {}), ...def }; n.onBeforeCompile = m.onBeforeCompile; n.customProgramCacheKey = () => m.customProgramCacheKey() + "-lambert"; }
      cache.set(m, n);
    }
    mesh.material = n;
  });
}
