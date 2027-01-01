// Zdjęcie drużyny w 3D — JEDNA scena i JEDEN renderer na całe zdjęcie (zamiast osobnego renderu stroju i portretu dla każdej
// osoby, które szły kolejką po jednym). Postacie z tego samego modelu co mecz (pilkarzModel → stworzPostac): twarz z DNA
// (twarzModelu), wzrost i sylwetka z budowy ciała (sylwetka3d), komplet z projektu stroju (wzorStroju.malujProjekt — herb,
// sponsorzy, naszywki ligi, opaska kapitana), bramkarze w prawdziwych strojach bramkarskich klubu, sztab w strojach klubowych
// (każda funkcja inaczej), pozy z klipów modelu: górny rząd na podeście z rękami za plecami, środkowy stoi, pierwszy siedzi na ławce.
// Wynik: jeden obraz WebP/JPEG (Blob) — UI trzyma go w pamięci i IndexedDB (zdjecie3d.ts), kolejne otwarcia są natychmiastowe.
import { producentOdziezy } from "../../engine/generatorUbioru";
import { kolorKontrastowy } from "../../engine/generatorUbioru/rekawiczki"; // rękawice bramkarza zawsze inne niż rękaw (łatka 1.4)
import { ubiorZawodnika } from "../../engine/generatorUbioru";
import { warstwyPoUtworzeniu } from "../ubior3d";
import { rozmiar4k, zrodlo4k } from "../jakosc4k/tekstury3d"; // 2.1.18: fundament 4K
import { opcjePostaciSztabu, ubiorSztabuZBarw } from "../ubiorSztabu3d";
import * as THREE from "three";
import { ladujModele, WYS_SIEDZISKA, type ProjektTekstura } from "../three/pilkarzModel";
import "../pilkaHerby"; // znaki rozgrywek i związku na piłce
import { polSzerokosci, UKLAD } from "./opis";
import { stworzPostac, ustawPozeZdjecia, wyglad3D, type Postac } from "../three/zawodnik3d";
import { nogiZawodnika } from "../../engine/kompletMeczowy";
import { opaskaKapitana3D } from "../three/wyglad3d2110";
import { kolorNapisow, kolorRekawaProjektu, malujProjekt, malujRekawy, projektZOpcji, RZUT, ukladPiersi, wlaczRekawy } from "../three/wzorStroju";
import { zwolnijScene } from "../three/sprzatanie";
import { oddajZasoby, oddechPracy, przygotujRender, ustawRozmiar, zRendererem } from "../obraz3d/renderer";
import { hakiKlatki, zamrozKsztalty } from "../obraz3d/zamrozKsztalty";
import { mapyDoKadru } from "../obraz3d/mapyDoKadru";
import { wlosyDoObrazka, zapomnijWlosyObrazkow } from "../three/wlosy/wlosyModelu";
import { poGpu } from "../obraz3d/gpu";
import { rysujTloStadionu } from "./tloStadionu";
export { odciskProjektu } from "../obraz3d/odcisk";
import { PILKA_TEX } from "../three/zasoby/pilka";
import { materialPilki } from "../three/pilkaTekstura";
import { dnaOsoby, type RolaOsoby } from "../../engine/dna";
import type { Kit } from "../strojeDane";
import type { FunkcjaSztabu, MiejsceNaZdjeciu, WejscieZdjecia3D, WynikZdjecia3D } from "./typy";
import { imieINazwisko } from "../../engine/odmiana";

const teraz = () => (typeof performance !== "undefined" ? performance.now() : Date.now());
const klatka = () => new Promise<void>((ok) => (typeof requestAnimationFrame !== "undefined" ? requestAnimationFrame(() => ok()) : setTimeout(ok, 0)));
const hasz = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const mieszaj = (a: string, b: string, t: number) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
const jasnosc = (hex: string) => { const c = new THREE.Color(hex); return c.r * 0.3 + c.g * 0.59 + c.b * 0.11; };

// ——— komplety: projekt drużyny malowany RAZ na rodzaj (pole / bramkarz / kapitan), numery dorysowane na kopii płótna ———
const R = 256; // panel tekstury (płótno 512 px): zdjęcie ma ~60 px na osobę — wystarczy z zapasem
const panelK = RZUT.koszulka, panelS = RZUT.spodenki;
function napisNa(g: CanvasRenderingContext2D, t: string, x: number, y: number, wys: number, panel: { x0: number; y1: number; s: number }, oy: number, kol: string, obw: string | null) {
  const px = ((x - panel.x0) / panel.s) * R, py = oy + ((panel.y1 - y) / panel.s) * R, H = (wys / panel.s) * R;
  g.save(); g.font = `900 ${H}px 'Arial Black', 'Helvetica Neue', Arial, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
  if (obw) { g.lineWidth = Math.max(1.5, H * 0.12); g.strokeStyle = obw; g.lineJoin = "round"; g.strokeText(t, px, py); }
  g.fillStyle = kol; g.fillText(t, px, py); g.restore();
}

/** Tabliczka pod numerem na koszulce wzorzystej (pasy, szachownica…): jednolite pole w kolorze bazy, jak na prawdziwych
 *  strojach w pasy — przepisy rozgrywek wymagają numeru wyraźnie kontrastującego z koszulką. */
function tabliczkaNa(g: CanvasRenderingContext2D, cyfr: number, x: number, y: number, wys: number, panel: { x0: number; y1: number; s: number }, oy: number, kol: string) {
  const px = ((x - panel.x0) / panel.s) * R, py = oy + ((panel.y1 - y) / panel.s) * R, H = (wys / panel.s) * R;
  const w = H * (0.5 + 0.68 * cyfr), h = H * 1.18, rr = H * 0.16, x0 = px - w / 2, y0 = py - h / 2;
  g.save(); g.fillStyle = kol; g.beginPath();
  g.moveTo(x0 + rr, y0); g.lineTo(x0 + w - rr, y0); g.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + rr); g.lineTo(x0 + w, y0 + h - rr); g.quadraticCurveTo(x0 + w, y0 + h, x0 + w - rr, y0 + h);
  g.lineTo(x0 + rr, y0 + h); g.quadraticCurveTo(x0, y0 + h, x0, y0 + h - rr); g.lineTo(x0, y0 + rr); g.quadraticCurveTo(x0, y0, x0 + rr, y0); g.closePath(); g.fill(); g.restore();
}

interface Komplet { /** 2.1.15: kolor rękawa — opaska kapitana 3D kontrastowa do niego */ kolorRekawa: string; k: Kit; baza: string; dodatek: string; spodenki: string; getry: string; plotno: HTMLCanvasElement; wzorzysty: boolean; rekawy: THREE.Texture | null; /** środek numeru na piersi (ukladPiersi: pod sponsorem, bez kolizji) */ numerY: number }
async function komplet(we: WejscieZdjecia3D, br: boolean, kap: boolean): Promise<Komplet> {
  const k = br ? we.bramkarz : we.pole;
  const p = projektZOpcji({ baza: k.baza, dodatek: k.dodatek, wzor: k.wzorSvg ?? k.wzor ?? "jednolity", spodenki: k.spodenki, getry: k.getry, kolnierz: k.kolnierz, bramkarz: br,
    herb: we.herb, sponsorzy: we.sponsorzy, naszywki: we.naszywki, edycja: br ? undefined : we.edycja, opaski: kap ? we.opaskaKapitana : undefined });
  const plotno = document.createElement("canvas");
  // rękawy osobno (generator rękawów: opaska kapitana zawsze na lewym, naszywka ligi na prawym, sponsor rękawa) — jak w meczu
  let rekawy: THREE.Texture | null = null;
  try {
    const cR = document.createElement("canvas");
    await Promise.all([malujProjekt(p, R, plotno, { rekawy: "osobno", staly: true }), malujRekawy(p, R, cR, { staly: true, opaska3d: true })]); // stały rozmiar: kopia płótna na zawodnika
    rekawy = new THREE.CanvasTexture(cR); rekawy.colorSpace = THREE.SRGBColorSpace; rekawy.anisotropy = 4;
  } catch {
    rekawy = null;
    try { await malujProjekt(p, R, plotno, { staly: true }); } catch { plotno.width = plotno.height = 2 * R; } // zapas: rękawy w rzucie projektu
  }
  const numerY = ukladPiersi(p, { numerPrzod: 0.095 }).numer?.cy ?? 1.205; // płótno drużyny bez numeru (p.numer puste) — numer dokłada projektZawodnika
  return { k, baza: p.baza, dodatek: p.dodatek, spodenki: p.spodenki, getry: p.getry, plotno, wzorzysty: p.wzor !== "jednolity" && p.wzor !== "rekaw", rekawy, numerY, kolorRekawa: kolorRekawaProjektu(p) };
}
/** Projekt konkretnego zawodnika: kopia płótna drużyny + numer na piersi (pod sponsorem) i na prawej nogawce spodenek. */
function projektZawodnika(km: Komplet, numer: number): ProjektTekstura {
  const c = document.createElement("canvas"); c.width = c.height = 2 * R;
  const g = c.getContext("2d")!; g.drawImage(km.plotno, 0, 0);
  if (numer > 0) {
    const kol = kolorNapisow({ baza: km.baza });
    if (km.numerY > 0) { // numer na piersi pod sponsorem (ukladPiersi — bez kolizji z herbem, producentem, sponsorem)
      if (km.wzorzysty) tabliczkaNa(g, String(numer).length, 0, km.numerY, 0.095, panelK, 0, km.baza); // numer na jednolitym polu, nie na pasach
      napisNa(g, String(numer), 0, km.numerY, 0.095, panelK, 0, kol, null);
    }
    napisNa(g, String(numer), -0.1, 0.86, 0.1, panelS, R, kolorNapisow({ baza: km.spodenki }), null);
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return { tex, gotowe: { value: 1 } };
}

// ——— stroje sztabu: komplety treningowe/wyjściowe klubu, inne dla każdej funkcji (rozpoznawalne na zdjęciu) ———
function strojSztabu(f: FunkcjaSztabu, we: WejscieZdjecia3D): { koszulka: string; dodatek: string; wzor: "jednolity" | "rekaw" | "pasy"; spodenki: string; getry: string } {
  const [k1, k2] = we.kolory;
  const ciemny = jasnosc(k1) > 0.6 ? mieszaj(k2, "#000000", 0.35) : mieszaj(k1, "#000000", 0.45);
  const spodnie = "#1b1f29";
  switch (f) {
    case "trener": return { koszulka: ciemny, dodatek: k1 === "#ffffff" ? k2 : k1, wzor: "jednolity", spodenki: spodnie, getry: "#111111" }; // kurtka klubowa (ciemna, wyłogi w barwach)
    case "asystent": return { koszulka: k1, dodatek: k2, wzor: "rekaw", spodenki: spodnie, getry: "#111111" }; // dres klubowy: barwa główna, rękawy w drugiej
    case "bramkarzy": return { koszulka: we.bramkarz.baza, dodatek: we.bramkarz.dodatek, wzor: "rekaw", spodenki: spodnie, getry: "#111111" }; // komplet treningowy bramkarzy
    case "kondycja": return { koszulka: k2, dodatek: k1, wzor: "rekaw", spodenki: mieszaj(k1, "#000000", 0.5), getry: "#111111" };
    case "fizjo": return { koszulka: "#f3f4f6", dodatek: k1, wzor: "jednolity", spodenki: mieszaj(k1, "#000000", 0.55), getry: "#111111" }; // sztab medyczny — jasny
    default: return { koszulka: "#596170", dodatek: k1, wzor: "jednolity", spodenki: spodnie, getry: "#111111" };
  }
}

// ——— tło: trybuna w barwach klubu z banerem (herb, nazwa, sezon), bandy, murawa w pasy ———
function obraz(uri: string | null): Promise<HTMLImageElement | null> {
  if (!uri) return Promise.resolve(null);
  return new Promise((ok) => { const im = new Image(); const t = setTimeout(() => ok(null), 2500); im.onload = () => { clearTimeout(t); ok(im); }; im.onerror = () => { clearTimeout(t); ok(null); }; im.src = uri; });
}
function teksturaTrybuny(we: WejscieZdjecia3D, herb: HTMLImageElement | null, sz: number, wy: number, banerDo: number): THREE.CanvasTexture {
  // tło 2048 px na szerokość przy dużym zdjęciu (DPR 3), inaczej 1536 — krzesełka trybuny bez rozmycia
  // malowane w układzie W × H jak dotąd (2.1.18: 4K — do 4096 px), a płótno ma najwyżej dwa razy gęściej niż gotowe zdjęcie (2.3.0: 4096 px przy zdjęciu 808 px karta i tak pomniejszała)
  const c = document.createElement("canvas"), W = Math.max(rozmiar4k(we.szer > 1400 ? 2048 : 1536, wy / sz), zrodlo4k(wy / sz)), H = Math.round(W * wy / sz), sk = Math.min(1, (2 * we.szer) / W);
  c.width = Math.round(W * sk); c.height = Math.round(H * sk); const g = c.getContext("2d")!, [k1, k2] = we.kolory; g.scale(c.width / W, c.height / H);
  let tloStadionu = false;
  if (we.stadion) { try { rysujTloStadionu(g, W, H, W / sz, we.stadion, we.kolory); tloStadionu = true; } catch { tloStadionu = false; } }
  if (!tloStadionu) { // zapas: trybuna w barwach klubu
    g.fillStyle = "#2b2f36"; g.fillRect(0, 0, W, H * 0.03); // krawędź dachu
    const y0 = H * 0.03, rz = Math.max(10, Math.round(H / 34));
    for (let y = y0, i = 0; y < H; y += rz, i++) { g.fillStyle = i % 2 ? mieszaj(k1, "#000000", 0.14) : k1; g.fillRect(0, y, W, rz * 0.72); g.fillStyle = mieszaj(k2 === k1 ? "#000000" : k2, "#000000", 0.4); g.fillRect(0, y + rz * 0.72, W, rz * 0.28); }
    g.fillStyle = "rgba(70,76,86,0.9)"; for (const x of [0.1, 0.3, 0.7, 0.9]) g.fillRect(W * x - 10, y0, 20, H);
  }
  // baner z herbem
  const bh = Math.min(H * 0.22, Math.max(H * 0.08, banerDo * H - H * 0.05)), bw = Math.min(W * 0.62, bh * 6.5), bx = (W - bw) / 2, by = banerDo * H - bh;
  g.fillStyle = mieszaj(k1, "#000000", 0.2); g.fillRect(bx, by, bw, bh); g.lineWidth = 8; g.strokeStyle = k2 === k1 ? "#ffffff" : k2; g.strokeRect(bx + 4, by + 4, bw - 8, bh - 8);
  let tx = bx + bw * 0.06;
  if (herb) { const s = bh * 0.8, a = herb.naturalWidth / Math.max(1, herb.naturalHeight); const w = a > 1 ? s : s * a, h = a > 1 ? s / a : s; g.drawImage(herb, tx + (s - w) / 2, by + (bh - h) / 2, w, h); tx += s + bw * 0.03; }
  const kolT = jasnosc(mieszaj(k1, "#000000", 0.2)) > 0.6 ? "#111111" : "#ffffff";
  const maxW = bx + bw - tx - bw * 0.04;
  const linia = (t: string, rozm: number, y: number, kol: string) => { g.font = `900 ${rozm}px 'Arial Black', Arial, sans-serif`; g.fillStyle = kol; g.textAlign = "left"; /* tło stadionu zostawia wyśrodkowanie: herb zasłaniał nazwę klubu i sezon */ g.textBaseline = "middle"; const w = g.measureText(t).width; g.save(); g.translate(tx, y); if (w > maxW) g.scale(maxW / w, 1); g.fillText(t, 0, 0); g.restore(); };
  linia(we.klubNazwa.toLocaleUpperCase("pl-PL"), bh * 0.32, by + bh * 0.38, kolT);
  linia(`SEZON ${we.podpisSezonu}${we.podpisLigi ? " · " + we.podpisLigi : ""}`, bh * 0.16, by + bh * 0.72, mieszaj(kolT, k1, 0.25));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function teksturaMurawy(): THREE.CanvasTexture {
  const c = document.createElement("canvas"); c.width = 256; c.height = 16; const g = c.getContext("2d")!;
  g.fillStyle = "#2f8f46"; g.fillRect(0, 0, 256, 16); g.fillStyle = "#29803f"; g.fillRect(128, 0, 128, 16);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

/** Render progresywny: chce() — czy ktoś czeka (okno otwarte), daj(uri) — obraz w niskiej rozdzielczości przed pełnym. */
export interface PodgladZdjecia { chce: () => boolean; daj: (uri: string) => void; /** czy ktoś jeszcze czeka na zdjęcie (2.3.0: zamknięte okno przerywa ustawianie drużyny) */ potrzebne?: () => boolean }

// sztab: buty treningowe / halówki w neutralnych kolorach (czarne, grafitowe, białe, granatowe) — nie korki meczowe
const BUTY_SZTABU = ["#16181c", "#16181c", "#3a3d44", "#e9e9e6", "#1d2638"];
const RAKIWICE = ["#f2f2f2", "#c6ff00", "#ff4fa0", "#111111", "#ff7a00"];

/** Renderuje zdjęcie drużyny. null — brak WebGL / modelu. */
export async function renderujZdjecie3D(we: WejscieZdjecia3D, podglad?: PodgladZdjecia): Promise<WynikZdjecia3D | null> {
  const czasy: Record<string, number> = {}; let t = teraz(); const odc = (n: string) => { const x = teraz(); czasy[n] = Math.round(x - t); t = x; };
  const [ok, herb] = await Promise.all([ladujModele(), obraz(we.herb)]);
  if (!ok) return null;
  odc("modele");
  // komplety drużyny (równolegle): pole, bramkarz, kapitan z opaską
  const kapitanJest = [...we.tyl, ...we.srodek, ...we.przod].some((m) => m.typ === "zawodnik" && m.o.kapitan);
  const [kPole, kBr, kKap] = await Promise.all([komplet(we, false, false), komplet(we, true, false), kapitanJest && we.opaskaKapitana ? komplet(we, false, true) : Promise.resolve(null)]);
  odc("stroje");

  // wspólny renderer offscreen (obraz3d/renderer.ts): jeden kontekst na całą grafikę z 3D, zwalniany zaraz po pracy
  return zRendererem("zdjecie", async (renderer) => {
  ustawRozmiar(renderer, we.szer, we.wys);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.setClearColor(0x000000, 1);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scena = new THREE.Scene();
  try {
    scena.add(new THREE.HemisphereLight(0xe8f0ff, 0x45603a, 1.25));
    const slonce = new THREE.DirectionalLight(0xfff1dc, 2.1); slonce.position.set(-3, 7, 9); scena.add(slonce); scena.add(slonce.target);
    // cienie: słońce z lewej-góry — postacie rzucają cień na murawę, podest i ławkę, ręce na tułów (mapa ~1,5k: ostra, a lekka)
    slonce.castShadow = true; slonce.shadow.mapSize.set(1536, 1536); slonce.shadow.bias = -0.0006; slonce.shadow.normalBias = 0.03; slonce.shadow.radius = 3;
    const lampa = new THREE.DirectionalLight(0xffffff, 0.9); lampa.position.set(2.5, 2, 10); scena.add(lampa); // błysk fotografa: twarze bez głębokich cieni

    // ——— rzędy: pozycje, staffaż (ludzie z różnych rzędów między sobą), wysokości ———
    const { SP, SP_PRZOD } = UKLAD;
    const RZ = { tyl: { z: -0.85, y: 0.72 }, srodek: { z: -0.08, y: 0 }, przod: { z: 0.72, y: 0 } };
    const xRzedu = (n: number, sp: number, prz: number) => Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * sp + prz);
    const nP = we.przod.length, nS = we.srodek.length, nT = we.tyl.length;
    const przS = (nS - nP) % 2 === 0 ? SP / 2 : 0, przT = (nT - nS) % 2 === 0 ? (przS ? 0 : SP / 2) : przS;
    const pozycje: { m: MiejsceNaZdjeciu; x: number; rzad: "tyl" | "srodek" | "przod" }[] = [
      ...xRzedu(nT, SP, przT).map((x, i) => ({ m: we.tyl[i], x, rzad: "tyl" as const })),
      ...xRzedu(nS, SP, przS).map((x, i) => ({ m: we.srodek[i], x, rzad: "srodek" as const })),
      ...xRzedu(nP, SP_PRZOD, 0).map((x, i) => ({ m: we.przod[i], x, rzad: "przod" as const })),
    ];
    const polSzer = Math.max(polSzerokosci(nT, nS, nP), Math.max(...pozycje.map((p) => Math.abs(p.x))) + 0.42);

    // kamera: teleobiektyw z kilku metrów, lekko z góry; dół kadru = stopy pierwszego rzędu, nad głowami zostaje miejsce na baner
    const aspekt = we.szer / we.wys, fov = 24;
    const cam = new THREE.PerspectiveCamera(fov, aspekt, 0.5, 80);
    const hfov = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(fov / 2)) * aspekt);
    const D = polSzer / Math.tan(hfov / 2) + RZ.przod.z + 0.3;
    const ndcY = (p: THREE.Vector3) => p.clone().project(cam).y;
    const stopy = new THREE.Vector3(0, 0, RZ.przod.z + 0.55);
    let lo = -1, hi = 3; // wysokość punktu celowania: bisekcja, aż stopy pierwszego rzędu trafią w 93% wysokości kadru
    for (let i = 0; i < 24; i++) { const ty = (lo + hi) / 2; cam.position.set(0, 2.45, D); cam.lookAt(0, ty, 0); cam.updateMatrixWorld(); if (ndcY(stopy) < -0.86) hi = ty; else lo = ty; }
    // ——— postacie (w kawałkach po kilka — interfejs nie zamarza na telefonie) ———
    // 2.3.0 (pamięć telefonu): zdjęcie to jedna chwila. Osoba dostaje budowę, pozę i uśmiech, a gdy powstaje następna, jej 81–105 kształtów na siatkę składa się w jeden i znika z pamięci razem z włosami.
    // Dotąd 25 osób leżało na karcie z kompletem kształtów: 770–830 MB, także na najsłabszym telefonie — Safari zamykało grę przy otwarciu zdjęcia. Teraz rozmiar tekstur też jest dobrany do zdjęcia (osoba ma na nim ok. 80 px szerokości).
    let doZamrozenia: Postac | null = null; const zamroz = () => { const q = doZamrozenia; doZamrozenia = null; if (!q) return; mapyDoKadru(q.g, true); wlosyDoObrazka(() => zamrozKsztalty(renderer, scena, cam, q.g)); zapomnijWlosyObrazkow(); };
    const postacie: { p: Postac; rzad: string; stoiSztab: boolean }[] = [];
    let n = 0;
    for (const { m, x, rzad } of pozycje) {
      let p: Postac;
      const siedzi = rzad === "przod";
      if (m.typ === "zawodnik") {
        const o = m.o, br = o.poz === "BR", z = m.z;
        const w = z ? wyglad3D(z, { poziom: we.poziom }) : (() => { const dna = dnaOsoby("zawodnik", o.id); return { dna, osoba: o.id, rola: br ? "bramkarz" as const : "zawodnik" as const, twarzOs: { dna, seed: o.imie + o.nazwisko, kraj: o.kraj, rola: (br ? "bramkarz" : "zawodnik") as RolaOsoby, cechy: o.twarz } }; })();
        const km = br ? kBr : o.kapitan && kKap ? kKap : kPole;
        const h = hasz(o.id);
        // ubiór z generatora ubioru (jak w meczu 3D i oknie 360°): sesja latem — lajkry w kolorze spodenek, skarpety i taśma w kolorze
        // getra, getry wg zwyczaju z DNA (nagolennik pod getrem), buty z kompletu meczowego
        const ub = (() => { try { return ubiorZawodnika({ id: o.id, dna: z?.dna, wiek: z?.wiek, kraj: o.kraj, wzrost: z?.wzrost }, { temp: 18, organizator: "PZPN", poziom: we.poziom }, { koszulka: km.baza, dodatek: km.dodatek, wzor: km.k.wzor, spodenki: km.spodenki, getry: km.getry, producent: we.sponsorzy?.producent }, br ? "bramkarz" : "pole"); } catch { return null; } })();
        const bt = ub?.nogi?.buty ?? (() => { try { return nogiZawodnika({ id: o.id, dna: z?.dna, wiek: z?.wiek }, { temp: 16, poziom: we.poziom }, km.getry, br).buty; } catch { return null; } })(); // korki z kompletu meczowego (jak w meczu)
        p = wlosyDoObrazka(() => stworzPostac({ ...w, ...(bt ? { buty: bt.kolor, butyAkcent: bt.akcent, korki: bt.korki, butyWzor: bt.wzor } : {}), koszulka: km.baza, dodatek: km.dodatek, wzor: km.k.wzor, spodenki: km.spodenki, getry: km.getry, nr: 0, nazwisko: o.nazwisko, seed: h % 997, model: true,
          projekt: projektZawodnika(km, o.numer), sponsor: we.sponsorzy?.piers, sponsorzy: we.sponsorzy, dlugiRekaw: br, rekawiceBr: br ? { akcent: ub?.rekawiczki?.akcent, dlon: ub?.rekawiczki?.dlon, napis: ub?.rekawiczki?.napis ?? undefined } : undefined, rekawiceMarka: ub?.rekawiczki?.marka, rekawiczki: br ? (ub?.rekawiczki?.kolor ?? kolorKontrastowy([RAKIWICE[h % RAKIWICE.length]], [km.baza])) : undefined, lajkry: ub?.lajkry?.kolor, skarpety: ub?.skarpety.kolor, skarpetyStyl: ub?.skarpety.styl, skarpetyTasma: ub?.skarpety.tasma }));
        if (ub) try { warstwyPoUtworzeniu(p.rig, ub); } catch { /* model bez rig */ }
        const kosz = p.rig?.stroj?.kosz;
        if (km.rekawy && kosz) wlaczRekawy(kosz, km.rekawy, { value: 1 }, { poz: "vPozM", kotwica: "diffuseColor.rgb = mix(cT, cP, przod);" });
        if (o.kapitan && p.rig && we.opaskaKapitana?.kapitan) try { opaskaKapitana3D(p.rig, we.opaskaKapitana.kapitan, false, km.kolorRekawa); } catch { /* model bez rig */ } // 2.1.15: opaska kapitana 3D
      } else {
        // 2.11.1: odzież sztabu na zdjęciu jak na meczu — znak AKTUALNEGO producenta z umowy, herb i nazwa klubu (zasada 1:1)
        const odzSztabu = { marka: we.sponsorzy?.producent ?? producentOdziezy({ koszulka: we.pole.baza, dodatek: we.pole.dodatek ?? we.pole.baza, spodenki: we.pole.dodatek ?? we.pole.baza, getry: we.pole.baza }), herb: we.herb ?? undefined, nazwa: we.klubNazwa };
        // trener: ubiór z generatora ubioru (garnitur / polo / dres klubowy wg szczebla; sesja zdjęciowa latem) — ui/ubiorSztabu3d.ts
        const s = m.p, ub = s.funkcja === "trener" ? (() => { try { const o = opcjePostaciSztabu(ubiorSztabuZBarw(we.poziom ?? 5, we.kolory, we.pole, "trener", s.klucz, 21), odzSztabu); return { koszulka: o.koszulka, dodatek: o.dodatek, wzor: o.wzor, spodenki: o.spodenki, getry: o.getry, odziez: o.odziez }; } catch { return { ...strojSztabu(s.funkcja, we), odziez: odzSztabu }; } })() : { ...strojSztabu(s.funkcja, we), odziez: odzSztabu };
        p = wlosyDoObrazka(() => stworzPostac({ ...ub, buty: BUTY_SZTABU[hasz(s.klucz + "|buty") % BUTY_SZTABU.length], dna: s.dna, budowa: s.budowa, rola: s.funkcja === "trener" ? "trener" : "sztab", osoba: s.klucz, nr: 0, seed: hasz(s.klucz) % 997, model: true, cywil: true, dlugiRekaw: true,
          twarzOs: { dna: s.dna, seed: `${imieINazwisko(s)}`.trim(), wiek: s.wiek, kraj: s.kraj, rola: s.funkcja === "trener" ? "trener" : "sztab" } }));
      }
      const h = hasz(`${x}|${rzad}`) / 4294967296;
      // pozy (studio ruchu: ustawPozeZdjecia — od razu, bez pozy T): górny rząd ręce za plecami, środkowy stoi, pierwszy siedzi;
      // sztab stojący po swojemu (z DNA: ręce za plecami albo na biodrach)
      ustawPozeZdjecia(p, siedzi ? (m.typ === "sztab" ? "siedziRekeSkrzyz" : "siedzi") : rzad === "tyl" ? "rekeZaPlecami" : m.typ === "sztab" ? (hasz(m.p.klucz) % 2 ? "rekeNaBiodrach" : "rekeZaPlecami") : "stoi", siedzi ? 0.2 + h * 0.2 : h);
      // pozycja PO pozie: animuj() (wołane przez ustawPozeZdjecia) zeruje p.g.position.y
      const r = RZ[rzad as keyof typeof RZ], k = p.g.scale.y || 1;
      p.g.position.set(x, siedzi ? Math.max(0, 0.46 - WYS_SIEDZISKA * k) : r.y, r.z + (siedzi ? 0 : ((hasz(String(x)) % 7) - 3) * 0.008));
      p.g.rotation.y = -x * 0.025; // lekko w stronę obiektywu (fotograf stoi pośrodku)
      p.twarzM?.ustawEmocje({ radosc: 0.3 + h * 0.35 }, 0.05); // „uśmiech do zdjęcia”, każdy trochę inaczej
      p.g.traverse((x) => { const mm = x as THREE.Mesh; if (!mm.isMesh) return; if (mm.geometry instanceof THREE.CircleGeometry && !mm.userData?.czesc) { mm.visible = false; return; } mm.castShadow = true; mm.receiveShadow = true; }); // prawdziwy cień zamiast plamy
      scena.add(p.g); postacie.push({ p, rzad, stoiSztab: m.typ === "sztab" && !siedzi });
      const ta = p; wlosyDoObrazka(() => hakiKlatki(renderer, scena, cam, ta.g)); zamroz(); doZamrozenia = p; // pierwsza „klatka” tej osoby (uśmiech rusza), a poprzednia ma już gotową minę
      if (podglad?.potrzebne && !podglad.potrzebne()) return null; // okno zamknięte
      if (++n % 6 === 0) await klatka(); else await oddechPracy(); // 2.1.24 (sesja 2): oddech po każdej postaci (jedno zadanie = jedna postać, nie 6: było ok. 5 s na słabym telefonie); klatki co 6 jak dotąd
    }
    await new Promise((ok) => setTimeout(ok, 60)); zamroz(); // uśmiech ostatniej osoby dochodzi przez ok. 50 ms
    odc("postacie");

    // ——— ławka, podest, piłka kapitana, tło, murawa ———
    const drewno = new THREE.MeshStandardMaterial({ color: 0xd9d2c2, roughness: 0.8 });
    const lawka = new THREE.Mesh(new THREE.BoxGeometry(nP * SP_PRZOD + 0.5, 0.06, 0.42), drewno); lawka.position.set(0, 0.43, RZ.przod.z - 0.02); lawka.castShadow = lawka.receiveShadow = true; scena.add(lawka);
    for (const sx of [-1, 1]) for (let i = 0; i <= Math.ceil(nP / 3); i++) { const nog = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.42, 0.36), new THREE.MeshStandardMaterial({ color: 0x6e6a62 })); nog.position.set(sx * (i * SP_PRZOD * 3 * 0.5 + 0.1), 0.2, RZ.przod.z - 0.02); if (Math.abs(nog.position.x) < nP * SP_PRZOD / 2) scena.add(nog); }
    const podest = new THREE.Mesh(new THREE.BoxGeometry(nT * SP + 1.2, RZ.tyl.y, 0.75), new THREE.MeshStandardMaterial({ color: 0x3a3f48, roughness: 0.9 })); podest.position.set(przT, RZ.tyl.y / 2, RZ.tyl.z); podest.castShadow = podest.receiveShadow = true; scena.add(podest);
    const kap = pozycje.find((q) => q.m.typ === "zawodnik" && q.m.o.kapitan && q.rzad === "przod");
    if (kap) { // łatka 1.11.2: oficjalna piłka ligi klubu (bez danych — dawna tekstura)
      const mp = we.pilka ? materialPilki(we.pilka, { zima: false, jakosc: 3, lekka: false }) : (() => { const tp = new THREE.TextureLoader().load(PILKA_TEX); tp.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: tp, roughness: 0.5 }); })();
      const pil = new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 16), mp); pil.position.set(kap.x, 0.11, RZ.przod.z + 0.52); pil.rotation.set(0.4, 0.8, 0); scena.add(pil); }

    // tło: płaszczyzna dokładnie w kadrze na głębokości zTla (od murawy do górnej krawędzi kadru)
    const zTla = -2.6;
    const naTle = (ny: number) => { const v = new THREE.Vector3(0, ny, 0.5).unproject(cam).sub(cam.position); const s = (zTla - cam.position.z) / v.z; return cam.position.y + v.y * s; };
    const yGora = naTle(1) + 0.05, odlTla = D - zTla;
    const szerTla = 2 * odlTla * Math.tan(hfov / 2) * 1.08, wysTla = yGora;
    const glowyTyl = ndcY(new THREE.Vector3(0, RZ.tyl.y + 1.98, RZ.tyl.z)); // górna krawędź głów górnego rzędu (NDC)
    const banerDo = Math.max(0.1, Math.min(0.3, (yGora - naTle(Math.min(0.98, glowyTyl + 0.03))) / wysTla)); // dolna krawędź banera (ułamek wysokości tła od góry) tuż nad głowami
    const tlo = new THREE.Mesh(new THREE.PlaneGeometry(szerTla, wysTla), new THREE.MeshBasicMaterial({ map: teksturaTrybuny(we, herb, szerTla, wysTla, banerDo), toneMapped: false }));
    tlo.position.set(0, wysTla / 2, zTla); scena.add(tlo);
    const bandy = new THREE.Mesh(new THREE.PlaneGeometry(szerTla, 0.55), new THREE.MeshBasicMaterial({ color: 0x15171c, toneMapped: false })); bandy.position.set(0, 0.275, zTla + 0.05); scena.add(bandy);
    const tm = teksturaMurawy(); tm.repeat.set(szerTla / 5, 1);
    const murawa = new THREE.Mesh(new THREE.PlaneGeometry(szerTla, D + 4), new THREE.MeshStandardMaterial({ map: tm, roughness: 1 })); murawa.rotation.x = -Math.PI / 2; murawa.position.set(0, 0, zTla + (D + 4) / 2); murawa.receiveShadow = true; scena.add(murawa);
    // kamera cienia: obejmuje drużynę (ortograficzna wzdłuż słońca)
    { const c = slonce.shadow.camera; const R = polSzer + 1.2; c.left = -R; c.right = R; c.top = 3.2; c.bottom = -2.4; c.near = 2; c.far = 25; slonce.target.position.set(0, 0.8, 0); c.updateProjectionMatrix(); }

    // ——— kompilacja shaderów (równolegle, jeśli przeglądarka umie) i jedna klatka ———
    await przygotujRender(renderer, scena, cam, 12); // 2.1.23: tekstury, shadery i siatki w krótkich zadaniach
    odc("shadery");
    // render progresywny: gdy ktoś czeka na zdjęcie (okno otwarte), najpierw szybka klatka w niskiej rozdzielczości
    // (ta sama scena i skompilowane shadery — koszt to tylko piksele), potem pełna
    if (podglad?.chce()) {
      const pelny = [we.szer, we.wys] as const;
      const sk = 0.4, ws = Math.max(64, Math.round(we.szer * sk)), hs = Math.max(32, Math.round(we.wys * sk));
      renderer.setSize(ws, hs, false); renderer.render(scena, cam); await poGpu(renderer.getContext());
      const cp = document.createElement("canvas"); cp.width = ws; cp.height = hs; cp.getContext("2d")!.drawImage(renderer.domElement, 0, 0);
      const bp = await new Promise<Blob | null>((ok) => { try { cp.toBlob((b) => ok(b), "image/jpeg", 0.75); } catch { ok(null); } });
      if (bp) podglad.daj(URL.createObjectURL(bp));
      odc("podglad");
      await klatka(); // przeglądarka pokazuje podgląd, zanim zajmiemy ją pełną klatką
      ustawRozmiar(renderer, pelny[0], pelny[1]);
    }
    await oddechPracy(); renderer.render(scena, cam);
    odc("render");
    await poGpu(renderer.getContext(), 15000); // pełna klatka (cienie, ~25 postaci): wątek wolny, gdy GPU rysuje — odczyt już bez czekania
    odc("gpu");
    // JPEG: kodowanie kilka razy szybsze od WebP (Safari i tak nie koduje WebP), zdjęcie bez przezroczystości
    // kopia klatki do płótna 2D (jeden odczyt z GPU), a kodowanie JPEG asynchronicznie poza wątkiem gry
    const c2 = document.createElement("canvas"); c2.width = we.szer; c2.height = we.wys; c2.getContext("2d")!.drawImage(renderer.domElement, 0, 0);
    odc("odczyt");
    const wynik = await new Promise<Blob | null>((ok) => { try { c2.toBlob((b) => ok(b), "image/jpeg", 0.9); } catch { ok(null); } });
    odc("eksport");
    if (!wynik) return null;
    return { uri: URL.createObjectURL(wynik), czasy, blob: wynik };
  } finally {
    try { zwolnijScene(scena); } catch { /* */ }
    oddajZasoby(); ustawRozmiar(renderer, 2, 2); zapomnijWlosyObrazkow(); // 2.3.0: karta i bufor zdjęcia wolne od razu (tekstury schowane w uniformach zostawały do końca kontekstu)
  }
  });
}

/** Wstępne ładowanie (ekran klubu): modele piłkarza i cywila sparsowane zawczasu — pierwsze zdjęcie bez czekania na nie. */
export function rozgrzej(): Promise<boolean> { return ladujModele(); }
