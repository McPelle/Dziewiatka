// Ubiór sztabu i wyposażenie ławki w 3D — most między generatorem ubioru (src/engine/generatorUbioru/lawka.ts: ubiorSztabu,
// wyposazenieLawki, kolorSztabu, regulaminLawki) a modelem postaci (zawodnik3d.ts → stworzPostac z `cywil: true`).
//
//   ubiorSztabuKlubu(s, klub, rola, osobaId, o?) → UbiorSztabu (garnitur/płaszcz/dres/kamizelka medyczna…) z pogody dnia i szczebla
//   opcjePostaciSztabu(ub)                        → kolory i napis dla stworzPostac (koszulka, dodatek, spodnie, buty, napis LEKARZ…)
//   dodajAkcesoriaSztabu(p, ub)                    → torba medyczna, tablet, notatnik, tablica, bidony (w dłoniach; kość hand_r/hand_l)
//   lawka3d(wyp, kolor)                            → ławka wg regulaminu: fotele (podgrzewane — czerwone diody), wiata, koce, bidony
//
// Jedno miejsce dla scen poza meczem (szatnia, konferencja, zdjęcie drużyny); Mecz3D woła to samo przez hak (patrz raport/README).
// Materiały i geometrie współdzielone (pamięć podręczna wg koloru) — zero alokacji na klatkę.
import { pora, oddechKroku, poraP, miejsce, KROKOWE } from "./mecz2/silnik/obraz/szybkieWczytanie";
const kL0_ = miejsce(), kL1_ = miejsce(), kL2_ = miejsce();
import { lodowka3d, torbaMedyczna3d } from "./three/rzeczyLawki3d";
import { szafa4k, ubranieSztabu } from "./ubranieOsob"; // plan 9.6: prawdziwe ubrania sztabu
import * as THREE from "three";
import type { Klub, StanGry } from "../engine/types";
import { kolorSztabu, napisNaKolorze, wzorCzapkiZimowej, regulaminLawki, rozgrywkiLawki, ubiorSztabu, type RolaSztabuLawki, type UbiorSztabu, type WyposazenieLawki } from "../engine/generatorUbioru";
import type { Organizator } from "../engine/generatorUbioru";
import { szczebelPoziomu } from "../engine/obsadaSedziowska";
import { dataGry } from "../engine/extranet";
import { czapkaZimowa3d, znakiWierzchu, warunkiUbioru } from "./ubior3d";
import { czapkaDaszek4k } from "./three/odziez4k";
import { koloryOdziezy, odcienSpodni, zalozOdziez, zalozOdziezKroki } from "./three/odziez3d";
import { pogodaUbioruMeczu } from "./three/pogodaSwiatlo";
import { barwyKlubu } from "./barwy";
import { kity } from "./strojeDane";
import type { Postac } from "./three/zawodnik3d";
import type { OdziezSztabu3d } from "./three/pilkarzModel";
import { producentKlubu } from "../engine/generatorReklamStroju/sponsorzyKlubu"; // 1.6.3: marka odzieży = producent z umowy klubu

const SZCZEBLE = ["ekstraklasa", "1liga", "2liga", "3liga"];

/** Ubiór członka sztabu klubu na dziś (pogoda z planu pogody dnia; bez stanu gry — typowa jesień, 12°C). */
/** `o.mecz` (2.1.11): komplety meczu — strój, w którym drużyna gra dziś, koszulki obu drużyn i bramkarzy oraz sędziów: kolor sztabu
 *  wyraźnie inny od każdej z nich (rozróżnialność osób funkcyjnych, IFAB 4 / UEFA 9.01); bez meczu — domowy komplet klubu. */
export function ubiorSztabuKlubu(s: StanGry | null | undefined, klub: Klub, rola: RolaSztabuLawki, osobaId: string, o: { data?: Date; uefa?: boolean; reprezentacja?: boolean; temp?: number; mecz?: { stroj: { baza: string; dodatek: string }; zawodnicy: string[]; sedziowie: string[] } } = {}): UbiorSztabu {
  const szczebel = s ? String(szczebelPoziomu(s, klub.poziom)) : SZCZEBLE[klub.poziom - 1] ?? "zpn";
  const reg = regulaminLawki(rozgrywkiLawki(szczebel, { uefa: o.uefa, reprezentacja: o.reprezentacja }));
  const org: Organizator = o.uefa ? "UEFA" : klub.poziom >= 5 ? "ZPN" : "PZPN";
  let pog: ReturnType<typeof pogodaUbioruMeczu> | undefined;
  if (s && o.temp == null) { try { pog = pogodaUbioruMeczu(s, klub, o.data ?? dataGry(s)); } catch { pog = undefined; } }
  const w = warunkiUbioru(pog, org, `${klub.id}|${osobaId}`, { temp: o.temp ?? 12 });
  const barwy = barwyKlubu(klub.nazwa) as [string, string];
  let kit: { baza: string; dodatek: string } = { baza: barwy[0], dodatek: barwy[1] };
  try { kit = o.mecz?.stroj ?? kity(klub).pole[0] ?? kit; } catch { /* barwy */ }
  const ks = kolorSztabu(barwy, [kit.baza, kit.dodatek, ...(o.mecz?.zawodnicy ?? [])], o.mecz?.sedziowie ?? ["#111111"]);
  return ubiorSztabu({ id: osobaId }, rola, w, reg, ks);
}

/** Wariant bez obiektu klubu (zdjęcie drużyny: poziom, barwy i komplet z wejścia sceny). */
export function ubiorSztabuZBarw(poziom: number, barwy: [string, string], kit: { baza: string; dodatek: string }, rola: RolaSztabuLawki, osobaId: string, temp = 12): UbiorSztabu {
  const reg = regulaminLawki(rozgrywkiLawki(SZCZEBLE[poziom - 1] ?? "zpn"));
  const w = warunkiUbioru(undefined, poziom >= 5 ? "ZPN" : "PZPN", osobaId, { temp });
  return ubiorSztabu({ id: osobaId }, rola, w, reg, kolorSztabu(barwy, [kit.baza, kit.dodatek], ["#111111"]));
}

/** Opcje stworzPostac (model cywila) z ubioru sztabu. */
/** 1.6.3: z `odziez` (marka producenta z umowy — producentKlubu, herb, nazwa klubu) — dres, kurtka, bluza, polo i odzież medyczna dostają
 *  znak producenta (prawa pierś), herb (lewa) i nazwę klubu na plecach; garnitur i płaszcz — bez oznaczeń (odzież prywatna/oficjalna). */
export function opcjePostaciSztabu(ub: UbiorSztabu, odziez?: OdziezSztabu3d): { koszulka: string; dodatek: string; wzor: "jednolity" | "rekaw"; spodenki: string; getry: string; buty: string; napis?: string; napisKolor?: string; dlugiRekaw: boolean; odziez?: OdziezSztabu3d; ubranie?: ReturnType<typeof ubranieSztabu>; rekawiczki?: string } {
  const o = { ...opcjeBez(ub), ubranie: ubranieSztabu(ub) }; if (ub.rekawiczki) o.rekawiczki = "#15171b"; // 2.2.0: generator je wybierał, postać nie nosiła
  if (odziez && ub.gora !== "garnitur" && ub.gora !== "plaszcz") o.odziez = { marka: odziez.marka, herb: ub.herb || ub.gora === "dres" ? odziez.herb : undefined, nazwa: odziez.nazwa };
  return o;
}
/** 2.1.12: opcje postaci członka sztabu klubu dla scen (rozmowa, prezentacja, ceremonie, trening) — jedno źródło jak na ławce:
 *  generator ubioru z pogody dnia (we wnętrzu 20°C: bez płaszcza i czapki). Bez wyjątku — zawsze komplet z butami. */
export function opcjeSztabuSceny(s: StanGry | null | undefined, klub: Klub, rola: RolaSztabuLawki, osobaId: string, o: { wnetrze?: boolean; odziez?: OdziezSztabu3d } = {}): ReturnType<typeof opcjePostaciSztabu> {
  try { return opcjePostaciSztabu(ubiorSztabuKlubu(s, klub, rola, osobaId, o.wnetrze ? { temp: 20 } : {}), o.odziez); }
  catch { return { koszulka: "#1d2536", dodatek: "#2a3550", wzor: "rekaw", spodenki: "#1d2536", getry: "#1d2536", buty: "#16181c", dlugiRekaw: true }; }
}
/** 2.1.13: dres zawodnika przed meczem (szatnia: przychodzą w dresach i po kolei przebierają się w stroje) — odzież klubu z TEGO
 *  SAMEGO źródła co ławka, sztab i rozgrywka: kolor odzieży klubu (kolorSztabu — z barw i kompletu dnia), marka producenta z umowy
 *  sprzętowej (producentKlubu), herb na piersi i nazwa klubu na plecach (opcjePostaciSztabu). Zmiana kontraktu → nowy dres wszędzie. */
export function dresZawodnikaKlubu(s: StanGry | null | undefined, klub: Klub, osobaId: string, o: { herb?: string; kit?: { baza: string; dodatek: string } } = {}): ReturnType<typeof opcjePostaciSztabu> {
  const marka = producentKlubu(s, klub);
  const ub = ubiorSztabuKlubu(s, klub, "sprzetowy", osobaId, { temp: 20, ...(o.kit ? { mecz: { stroj: o.kit, zawodnicy: [], sedziowie: ["#111111"] } } : {}) });
  return opcjePostaciSztabu({ ...ub, gora: "dres", spodnie: ub.kolor, herb: true, czapka: "brak", szalik: false, rekawiczki: false, akcesoria: [] }, { marka, herb: o.herb, nazwa: klub.nazwa });
}
function opcjeBez(ub: UbiorSztabu): ReturnType<typeof opcjePostaciSztabu> {
  const ciemneButy = "#16181c";
  switch (ub.gora) {
    case "garnitur": return { koszulka: ub.kolor, dodatek: ub.krawat ?? "#e9ecef", wzor: "jednolity", spodenki: ub.spodnie, getry: ub.spodnie, buty: ciemneButy, dlugiRekaw: true };
    case "plaszcz": return { koszulka: ub.kolor, dodatek: ub.szalik ? ub.dodatek : ub.kolor, wzor: "jednolity", spodenki: ub.spodnie, getry: ub.spodnie, buty: ciemneButy, dlugiRekaw: true };
    case "kamizelkaMedyczna": case "kurtkaMedyczna":
      return { koszulka: ub.kolor, dodatek: ub.dodatek, wzor: "jednolity", spodenki: ub.spodnie, getry: ub.spodnie, buty: ciemneButy, napis: ub.napis, napisKolor: napisNaKolorze(ub.kolor), dlugiRekaw: ub.gora === "kurtkaMedyczna" };
    case "polo": return { koszulka: ub.kolor, dodatek: ub.dodatek, wzor: "jednolity", spodenki: ub.spodnie, getry: ub.spodnie, buty: ciemneButy, dlugiRekaw: false };
    case "dres": return { koszulka: ub.kolor, dodatek: ub.dodatek, wzor: "rekaw", spodenki: ub.spodnie, getry: ub.spodnie, buty: "#1d2638", dlugiRekaw: true };
    default: return { koszulka: ub.kolor, dodatek: ub.dodatek, wzor: "jednolity", spodenki: ub.spodnie, getry: ub.spodnie, buty: ciemneButy, napis: ub.napis, napisKolor: ub.napis ? napisNaKolorze(ub.kolor) : undefined, dlugiRekaw: true };
  }
}

// ——— akcesoria (współdzielone materiały/geometrie) ———
const MAT = new Map<string, THREE.Material>();
const mat = (k: string, f: () => THREE.Material) => { let m = MAT.get(k); if (!m) { m = f(); m.userData.wspolny = true; MAT.set(k, m); } return m; };
const GEO = new Map<string, THREE.BufferGeometry>();
/** Dzianinowy prążek (pionowe żeberka) — DataTexture: działa w przeglądarce i w aplikacji (expo-gl) bez canvasu. */
const _prazki = new Map<number, THREE.DataTexture>();
function prazekDzianiny(zeberka: number, wys: number): THREE.DataTexture {
  let t = _prazki.get(zeberka); if (t) return t;
  const W = 128, H = 4, d = new Uint8Array(W * H * 4);
  for (let x = 0; x < W; x++) { const f = 0.5 + 0.5 * Math.cos((x / W) * zeberka * Math.PI * 2); const v = Math.round(255 * (0.78 + 0.22 * f));
    for (let y = 0; y < H; y++) d.set([v, v, v, 255], (y * W + x) * 4); }
  t = new THREE.DataTexture(d, W, H); t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, wys); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  _prazki.set(zeberka, t); return t;
}
const box = (x: number, y: number, z: number) => { const k = `${x}|${y}|${z}`; let g = GEO.get(k); if (!g) { g = new THREE.BoxGeometry(x, y, z); GEO.set(k, g); } return g; };
function teksturaEkranu(): THREE.Texture {
  const c = document.createElement("canvas"); c.width = 96; c.height = 64; const g = c.getContext("2d")!;
  g.fillStyle = "#0f2a1a"; g.fillRect(0, 0, 96, 64); g.strokeStyle = "#7fe0a0"; g.lineWidth = 1.5; g.strokeRect(4, 4, 88, 56); g.beginPath(); g.moveTo(48, 4); g.lineTo(48, 60); g.stroke();
  g.fillStyle = "#ffd54f"; for (const [x, y] of [[20, 20], [20, 44], [34, 32], [60, 18], [62, 46], [76, 32]]) { g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
import { torbaMedyka } from "./mecz2/silnik/obraz/torbaMedyka";
function przedmiot(rodzaj: UbiorSztabu["akcesoria"][number]): THREE.Object3D | null {
  const g = new THREE.Group(); g.name = `akcesorium-${rodzaj}`;
  if (rodzaj === "torbaMedyczna") {
    g.add(torbaMedyczna3d());
  } else if (rodzaj === "tablet") {
    const ob = new THREE.Mesh(box(0.25, 0.012, 0.17), mat("czarny", () => new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.6 }))); g.add(ob);
    const ek = new THREE.Mesh(box(0.23, 0.002, 0.15), mat("ekran", () => new THREE.MeshBasicMaterial({ map: teksturaEkranu() }))); ek.position.y = 0.007; g.add(ek);
  } else if (rodzaj === "notatnik") {
    const n = new THREE.Mesh(box(0.15, 0.014, 0.21), mat("notes", () => new THREE.MeshStandardMaterial({ color: 0x23272f, roughness: 0.8 }))); g.add(n);
  } else if (rodzaj === "tablicaTaktyczna") {
    const t = new THREE.Mesh(box(0.3, 0.012, 0.44), mat("tablica", () => new THREE.MeshStandardMaterial({ map: teksturaEkranu(), roughness: 0.5 }))); g.add(t);
  } else if (rodzaj === "bidony") {
    const cyl = GEO.get("bidon") ?? (GEO.set("bidon", new THREE.CylinderGeometry(0.035, 0.035, 0.22, 10)), GEO.get("bidon")!);
    for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(cyl, mat("bidon", () => new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.4 }))); b.position.set((i - 1) * 0.075, -0.13, 0); g.add(b); }
  } else return null;
  return g;
}

/** Przedmioty z ubioru sztabu w dłoniach postaci (torba i bidony w prawej, tablet/notatnik/tablica w lewej). Koc i parasol — sceny
 *  (ławka) przez lawka3d. Bez szkieletu (postać proceduralna) — przy biodrze. Skala kości kompensowana (model w cm/m). */
export function dodajAkcesoriaSztabu(p: Postac, ub: UbiorSztabu): THREE.Object3D[] {
  const out: THREE.Object3D[] = [];
  p.g.updateMatrixWorld(true);
  const ws = new THREE.Vector3();
  for (const a of ub.akcesoria) {
    if ((a as string) === "torbaMedyczna") { const t = torbaMedyka(); t.scale.setScalar(1 / (p.g.scale.x || 1)); t.position.set(-0.5, 0, 0.36); p.g.add(t); out.push(t); continue; }
    const o = przedmiot(a); if (!o) continue;
    const prawa = a === "torbaMedyczna" || a === "bidony";
    const kosc = p.rig?.kosci[prawa ? "hand_r" : "hand_l"];
    if (kosc) {
      kosc.getWorldScale(ws); const sk = p.g.scale.x || 1; o.scale.setScalar(sk / Math.max(1e-4, ws.x));
      if (!prawa) o.rotation.set(Math.PI / 2, 0, 0); // płasko w dłoni, ekranem do osoby
      kosc.add(o);
    } else { o.position.set(prawa ? 0.28 : -0.28, prawa ? 0.95 : 1.05, 0.12); p.g.add(o); }
    out.push(o);
  }
  return out;
}

/** Pompon z włóczki: kula z nieregularnymi kępkami (jedna geometria dla wszystkich). */
function geometriaPompona(): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(0.03, 4), P = g.getAttribute("position"), v = new THREE.Vector3(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const n = Math.sin(v.x * 700 + v.y * 310) * Math.sin(v.y * 640 + v.z * 280) * Math.sin(v.z * 760 + v.x * 190); v.multiplyScalar(1 + 0.16 * n); P.setXYZ(i, v.x, v.y * 0.92, v.z); } g.computeVertexNormals(); return g;
}

/** Łatka 1.12: czapka (z daszkiem / zimowa) i szalik z ubioru sztabu — na kości głowy i szyi (wybór w kreatorze menedżera albo
 *  generator wg pogody). Wcześniej generator je wybierał, ale postać ich nie nosiła. Ponowne wywołanie podmienia elementy. */
export function dodajCzapkeISzalik(p: Postac, ub: Pick<UbiorSztabu, "czapka" | "szalik" | "kolor" | "dodatek" | "pompon" | "barwyKlubu">): void {
  const r = p.rig; if (!r) return;
  const kolCz = ub.kolor === "#1c1f26" || ub.kolor === "#14161b" ? "#2a2e36" : ub.kolor;
  czapkaDaszek4k(r, ub.czapka === "z daszkiem" ? kolCz : null); // plan 9.6: kliny i profilowany daszek, włosy schowane
  const glowa = r.kosci.head, szyja = r.kosci.neck_01 ?? r.kosci.head;
  for (const [k, n] of [[glowa, "czapkaZimowa"], [szyja, "szalikSztabu"]] as const) { const o = k?.getObjectByName(n); if (o) k!.remove(o); }
  r.korzen.updateMatrixWorld(true);
  const qK = r.korzen.getWorldQuaternion(new THREE.Quaternion()), sK = r.korzen.getWorldScale(new THREE.Vector3()).y || 1;
  const przypnij = (kosc: THREE.Object3D, g: THREE.Object3D, dy: number, dz: number) => {
    const cel = new THREE.Vector3().setFromMatrixPosition(kosc.matrixWorld).add(new THREE.Vector3(0, dy * sK, dz * sK).applyQuaternion(qK));
    kosc.add(g); g.position.copy(kosc.worldToLocal(cel));
    g.quaternion.copy(kosc.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qK));
    g.scale.setScalar(sK / (kosc.getWorldScale(new THREE.Vector3()).y || 1));
    g.traverse((o) => { (o as THREE.Mesh).castShadow = true; });
  };
  if (ub.czapka === "zimowa" && glowa) { // czapka-beanie w barwach klubu (generatorUbioru/czapkaZimowa): obszerna kopuła zakrywająca
    // włosy, wywinięty otok w barwie korpusu (ciemniejszy odcień), dzianinowy prążek, mały pompon w barwie dodatkowej albo bez
    const wz = wzorCzapkiZimowej(ub, ub.pompon ?? true);
    // plan 9.6: dzianina dopasowana do czaszki i fryzury (ta sama co u zawodników), otok i pompon w swoich barwach
    czapkaZimowa3d(r, wz.korpus); const cz = glowa.getObjectByName("czapkaZimowa") as THREE.Mesh | undefined;
    if (cz && Array.isArray(cz.material)) { const [m0, m1] = cz.material as THREE.MeshStandardMaterial[]; cz.material = [m0, mat(`czapkaO4k${m1.type}${m1.normalMap ? 1 : 0}${wz.otok}`, () => { const m = m1.clone(); m.color.set(wz.otok); return m; })];
      if (wz.pompon) { const P = cz.geometry.getAttribute("position"); let t = 0; for (let i = 1; i < P.count; i++) if (P.getY(i) > P.getY(t)) t = i; const pp = new THREE.Mesh(GEO.get("pompon4k") ?? (GEO.set("pompon4k", geometriaPompona()), GEO.get("pompon4k")!), mat(`czapkaP${wz.pompon}`, () => new THREE.MeshStandardMaterial({ color: wz.pompon!, roughness: 1 }))); pp.position.set(P.getX(t) * 0.5, P.getY(t) + 0.018, P.getZ(t)); cz.add(pp); } }
  }
  if (ub.szalik && szyja && !r.korzen.getObjectByName("odziez-szalik")) { // szalik: pętla wokół szyi + dwa końce na piersi, w barwach (dodatek / kolor)
    const g = new THREE.Group(); g.name = "szalikSztabu";
    const m1 = mat(`szalik${ub.dodatek}`, () => new THREE.MeshStandardMaterial({ color: ub.dodatek, roughness: 0.95 }));
    const tor = GEO.get("szalikT") ?? (GEO.set("szalikT", new THREE.TorusGeometry(0.075, 0.026, 8, 20).rotateX(Math.PI / 2).scale(1, 1, 1.15)), GEO.get("szalikT")!);
    g.add(new THREE.Mesh(tor, m1));
    for (const x of [-0.035, 0.03]) { const e = new THREE.Mesh(box(0.055, 0.22, 0.02), m1); e.position.set(x, -0.12, 0.095); e.rotation.z = x * 2; g.add(e); }
    przypnij(szyja, g, -0.01, 0.0);
  }
}

/** 2.2.0: odzież sztabu jako bryła (three/odziez3d): kurtka klubowa, długi płaszcz ławkowy (mróz) albo palto, bluza dresowa, kamizelka
 *  medyczna i luźne spodnie w innym odcieniu; herb i producent na kurtce, napis roli na jej plecach. Garnitur i polo — jak dotąd (sam strój
 *  modelu). Zwraca true, gdy założono górę. Wołać raz, po stworzPostac i przed akcesoriami. */
export function ubierzSztab(p: Postac, ub: UbiorSztabu, o: { marka?: string; herb?: string; lekka?: boolean; mroz?: boolean; koc?: boolean; krotkie?: boolean; /** kolor spodni / spodenek inny niż odcień góry */ spodnie?: string } = {}): boolean {
  const r = p.rig; if (!r || szafa4k() /* ubranie z szafy odziez4k jest już częścią postaci */ || o.lekka || (ub.gora === "garnitur" && !o.krotkie)) return false;
  if (o.krotkie) { zalozOdziez(r, "spodenki", koloryOdziezy(o.spodnie ?? odcienSpodni(ub.kolor), ub.dodatek)); return zalozOdziez(r, "polo", koloryOdziezy(ub.kolor, ub.dodatek)); } // plaża: polo i krótkie spodenki
  const kr = ub.gora === "plaszcz" ? "palto" as const : ub.gora === "kurtkaSztabu" || ub.gora === "kurtkaMedyczna" ? (o.mroz ? "plaszcz" as const : "kurtka" as const) : ub.gora === "dres" || ub.gora === "bluzaSztabu" ? "bluza" as const : ub.gora === "kamizelkaMedyczna" ? "bezrekawnik" as const : ub.gora === "polo" ? "polo" as const : null;
  if (ub.gora !== "plaszcz") zalozOdziez(r, "spodnie", koloryOdziezy(o.spodnie ?? odcienSpodni(ub.kolor), ub.dodatek));
  if (!kr || !zalozOdziez(r, kr, koloryOdziezy(ub.kolor, ub.gora === "plaszcz" ? ub.kolor : ub.dodatek))) return false;
  if (ub.gora !== "plaszcz") znakiWierzchu(r, { rodzaj: "kurtka", kolor: ub.kolor, dodatek: ub.dodatek, herb: ub.herb || ub.gora === "dres", dlugi: false, rekaw: "dlugi", ...(o.marka ? { marka: o.marka } : {}) }, o.herb);
  const s = new THREE.Vector3(); r.korzen.updateMatrixWorld(true); // napis LEKARZ / FIZJOTERAPEUTA z koszulki na kurtkę
  for (const n of ["napisRoliPlecy", "napisRoliPrzod"]) { const m = r.korzen.getObjectByName(n); if (m?.parent) { m.parent.getWorldScale(s); if (n === "napisRoliPrzod") m.visible = false; else m.translateZ(((kr === "plaszcz" ? 0.055 : 0.04) * (p.g.scale.y || 1)) / (s.y || 1)); } }
  if (o.koc) zalozOdziez(r, "koc", koloryOdziezy(ub.kolor, ub.dodatek));
  return true;
}
/** ubierzSztab w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function ubierzSztabKroki(p: Postac, ub: UbiorSztabu, o: { marka?: string; herb?: string; lekka?: boolean; mroz?: boolean; koc?: boolean; krotkie?: boolean; /** kolor spodni / spodenek inny niż odcień góry */ spodnie?: string } = {}): Promise<boolean> {
  const r = p.rig; if (pora()) await oddechKroku(); if (!r || szafa4k() /* ubranie z szafy odziez4k jest już częścią postaci */ || o.lekka || (ub.gora === "garnitur" && !o.krotkie)) return false;
  if (pora()) await oddechKroku(); if (o.krotkie) { if (pora()) await oddechKroku(); (await zalozOdziezKroki(r, "spodenki", koloryOdziezy(o.spodnie ?? odcienSpodni(ub.kolor), ub.dodatek))); if (pora()) await oddechKroku(); return (await zalozOdziezKroki(r, "polo", koloryOdziezy(ub.kolor, ub.dodatek))); } // plaża: polo i krótkie spodenki
  if (pora()) await oddechKroku(); const kr = ub.gora === "plaszcz" ? "palto" as const : ub.gora === "kurtkaSztabu" || ub.gora === "kurtkaMedyczna" ? (o.mroz ? "plaszcz" as const : "kurtka" as const) : ub.gora === "dres" || ub.gora === "bluzaSztabu" ? "bluza" as const : ub.gora === "kamizelkaMedyczna" ? "bezrekawnik" as const : ub.gora === "polo" ? "polo" as const : null;
  if (pora()) await oddechKroku(); if (ub.gora !== "plaszcz") (await zalozOdziezKroki(r, "spodnie", koloryOdziezy(o.spodnie ?? odcienSpodni(ub.kolor), ub.dodatek)));
  if (pora()) await oddechKroku(); if (!kr || !(await zalozOdziezKroki(r, kr, koloryOdziezy(ub.kolor, ub.gora === "plaszcz" ? ub.kolor : ub.dodatek)))) return false;
  if (pora()) await oddechKroku(); if (ub.gora !== "plaszcz") znakiWierzchu(r, { rodzaj: "kurtka", kolor: ub.kolor, dodatek: ub.dodatek, herb: ub.herb || ub.gora === "dres", dlugi: false, rekaw: "dlugi", ...(o.marka ? { marka: o.marka } : {}) }, o.herb);
  if (pora()) await oddechKroku(); const s = new THREE.Vector3(); if (pora()) await oddechKroku(); r.korzen.updateMatrixWorld(true); // napis LEKARZ / FIZJOTERAPEUTA z koszulki na kurtkę
  if (pora()) await oddechKroku(); for (const n of ["napisRoliPlecy", "napisRoliPrzod"]) { if (poraP(kL2_)) await oddechKroku();  const m = r.korzen.getObjectByName(n); if (poraP(kL1_)) await oddechKroku(); if (m?.parent) { m.parent.getWorldScale(s); if (poraP(kL0_)) await oddechKroku(); if (n === "napisRoliPrzod") m.visible = false; else m.translateZ(((kr === "plaszcz" ? 0.055 : 0.04) * (p.g.scale.y || 1)) / (s.y || 1)); } }
  if (pora()) await oddechKroku(); if (o.koc) (await zalozOdziezKroki(r, "koc", koloryOdziezy(ub.kolor, ub.dodatek)));
  if (pora()) await oddechKroku(); return true;
}

/** Ławka wg wyposażenia (wyposazenieLawki): fotele kubełkowe w barwie sztabu (podgrzewane — czerwony pasek grzałki), wiata
 *  (zadaszona), koce złożone na co drugim fotelu, skrzynka bidonów. Grupa o szerokości ~0,55 m na miejsce, oś x wzdłuż ławki. */
export function lawka3d(wyp: WyposazenieLawki, kolor: string, miejsc = Math.min(wyp.miejsc, 16), /** odstęp miejsc (m) — Mecz3D: pod siedzących rezerwowych */ rozstaw = 0.55): THREE.Group {
  const g = new THREE.Group(); g.name = "lawka-sztabu";
  const szer = miejsc * rozstaw;
  const mFotel = mat(`fotel${kolor}`, () => new THREE.MeshStandardMaterial({ color: kolor, roughness: 0.45 }));
  const mRama = mat("rama", () => new THREE.MeshStandardMaterial({ color: 0x9aa3ad, metalness: 0.6, roughness: 0.35 }));
  const mDrewno = mat("drewno", () => new THREE.MeshStandardMaterial({ color: 0x8a6a45, roughness: 0.85 }));
  const mGrzalka = mat("grzalka", () => new THREE.MeshBasicMaterial({ color: 0xff3b2f }));
  const mKoc = mat("koc", () => new THREE.MeshStandardMaterial({ color: 0x3b4252, roughness: 1 }));
  if (wyp.typ === "lawkaDrewniana") { const l = new THREE.Mesh(box(szer, 0.05, 0.35), mDrewno); l.position.y = 0.45; g.add(l); }
  else for (let i = 0; i < miejsc; i++) {
    const x = -szer / 2 + rozstaw / 2 + i * rozstaw;
    const s = new THREE.Mesh(box(0.48, 0.07, 0.45), mFotel); s.position.set(x, 0.45, 0); g.add(s);
    const o = new THREE.Mesh(box(0.48, wyp.typ === "foteleStadionowe" ? 0.62 : 0.4, 0.06), mFotel); o.position.set(x, wyp.typ === "foteleStadionowe" ? 0.78 : 0.68, -0.2); g.add(o);
    if (wyp.podgrzewane) { const h = new THREE.Mesh(box(0.3, 0.012, 0.02), mGrzalka); h.position.set(x, 0.49, 0.2); g.add(h); }
    if (wyp.koce && i % 2 === 0 && i / 2 < wyp.koce) { const k = new THREE.Mesh(box(0.36, 0.06, 0.26), mKoc); k.position.set(x, 0.52, 0.02); g.add(k); }
  }
  const rama = new THREE.Mesh(box(szer + 0.1, 0.05, 0.05), mRama); rama.position.set(0, 0.42, -0.2); g.add(rama);
  if (wyp.zadaszona) {
    const mDach = mat(wyp.typ === "wiataProsta" ? "dachBlacha" : "dachAkryl", () => new THREE.MeshStandardMaterial(wyp.typ === "wiataProsta" ? { color: 0x6b737d, roughness: 0.6, metalness: 0.3 } : { color: 0xbfd6e6, roughness: 0.1, transparent: true, opacity: 0.35 }));
    const dach = new THREE.Mesh(box(szer + 0.3, 0.03, 1.1), mDach); dach.position.set(0, 1.75, 0.15); dach.rotation.x = -0.12; g.add(dach);
    const tyl = new THREE.Mesh(box(szer + 0.3, 1.3, 0.03), mDach); tyl.position.set(0, 1.08, -0.42); g.add(tyl);
    for (const sx of [-1, 1]) { const bok = new THREE.Mesh(box(0.03, 1.3, 1.0), mDach); bok.position.set(sx * (szer / 2 + 0.15), 1.08, 0.08); g.add(bok); }
  }
  if (wyp.skrzynkaNapojow) {
    const sk = lodowka3d(); sk.position.set(szer / 2 + 0.45, 0, 0.3); g.add(sk);
  }
  return g;
}

KROKOWE.ubierzSztab = ubierzSztabKroki as never;
