// SPONSORZY WIDOCZNI NA STADIONIE (3D) — po podpisaniu umowy, znikają po jej wygaśnięciu. Co i gdzie — engine/reklamyStadionu
// (rozmieszczenie umów z generatorReklamStroju wg typu umowy, szczebla i rozgrywek meczu); tu tylko rysunek:
//   • naming rights: napis z logo na dachu/elewacji trybuny głównej + napis nad trybuną naprzeciw + pylon przy wejściu,
//   • nazwa trybuny: logo na elewacji trybuny naprzeciw głównej,
//   • sponsor główny: maty perspektywiczne „3D” na trawie obok bramek (szczebel centralny; ≥ 1 m od siatki — IFAB Reguła 1.13),
//   • ścianka do wywiadów (flash interview) przy wyjściu z tunelu: kafelki logo partnerów,
//   • rękaw tunelu (teleskopowy, w barwach klubu) z logo partnera medycznego/akademii,
//   • pasy z logo na wiatach ławek rezerwowych (napoje, medyczny),
//   • belka z logo nad telebimem / tablicą wyników,
//   • niższe ligi (klasa okręgowa i niżej — wg szczebla z bandyTV): banery z plandeki przywiązane do barierki wokół boiska.
// Bandy (LED / statyczne) rysuje stadion3d.ts — listę marek bierze stąd (`sponsorzyBand`).
// Stadion „czysty” (UEFA od fazy ligowej, Puchar Polski od 1/4 finału): klubowe nośniki znikają, na bandach — plansze
// rozgrywek i fair play. Kontekst meczu ustawia scena meczu: `ustawMeczReklam(mecz)` (domyślnie: mecz ligowy / zwykły dzień).
// Wydajność: banery, tunel i ławki — wspólny atlas logo (1 tekstura) i jedna scalona siatka trójkątów (1 wywołanie rysowania).
// Logo: logoSponsora (znak + krój z DNA nazwy, przezroczyste tło) — to samo, co na koszulkach, bandach i ekranie sponsorów.
import { zZaLawkami, type StrefaLawek } from "./liniiBoiska";
import * as THREE from "three";
import { UKLAD_MECZ3D, pasSponsoraLawki, type UkladLawek } from "./lawkaRezerwowych3d";
import { naTelefonie } from "../jakosc4k/pamiecKarty"; // telefon: banery 2048 px (na ekranie zajmują najwyżej kilkaset)
import { dostosujTeksture, skala4k, zrodlo4k, ZRODLO_4K } from "../jakosc4k/tekstury3d"; // 2.1.18: fundament 4K — banery w rozdzielczości profilu
import type { Klub, StanGry } from "../../engine/types";
import type { MeczOpis } from "../../engine/generatorNaszywek/typy";
import { planReklamStadionu as planSilnika, type NosnikReklamy, type PlanReklamStadionu } from "../../engine/reklamyStadionu";
import type { ObrysTrybuny } from "./stadion3d";
import { logoSponsora } from "../logoSponsora";
import { planBandTV, type PlanBandTV } from "../../engine/reklamyStadionu/bandyTV";
import { rotacjaLedMeczu } from "../../engine/reklamyStadionu/ledTresc";
import { czyPlansza, rysujPlanszeBandy } from "./zasoby/planszeBand";
import { barwyKlubu } from "../../data/barwy";
import { DL, SZ } from "./trybuny3d";

export type { NosnikReklamy };
let meczReklam: MeczOpis = null;
/** Scena meczu (Mecz3D) ustawia rozgrywki przed zbudowaniem stadionu: puchary UEFA / PP od 1/4 → stadion „czysty”. */
export function ustawMeczReklam(mecz: MeczOpis): void { meczReklam = mecz; }

/** Plan reklam stadionu z silnika (klub gracza: jego umowy; AI: wymyślone marki). */
export function planReklam(s: StanGry | null, klub: Klub): PlanReklamStadionu { return planSilnika(s, klub, meczReklam); }

/** Zgodność z testerem stadionu: lista nośników (bez band). Bez pełnego stanu świata — prosta logika z s.sponsorzy. */
export function planReklamStadionu(s: StanGry | null, klub: Klub): NosnikReklamy[] {
  if (s && (s as Partial<StanGry>).kluby?.[klub.id] && (s as Partial<StanGry>).ligi) return planReklam(s, klub).nosniki;
  if (!s || s.mojKlub !== klub.id) return [];
  const akt = (s.sponsorzy ?? []).filter((x) => (x.sezonDo ?? 0) >= (s.sezon ?? 0)); const typ = (...t: string[]) => akt.find((x) => t.includes(x.typ));
  const out: NosnikReklamy[] = [];
  const n = typ("stadionowy", "tytularny"); if (n) out.push({ rodzaj: "dach", sponsor: n.nazwa }, { rodzaj: "pylon", sponsor: n.nazwa });
  const t = typ("trybuna"); if (t) out.push({ rodzaj: "trybuna", sponsor: t.nazwa });
  const g = typ("glowny"); if (g && klub.poziom <= 3) out.push({ rodzaj: "mata", sponsor: g.nazwa });
  const tb = typ("telebim"); if (tb) out.push({ rodzaj: "telebim", sponsor: tb.nazwa });
  if (akt.length >= 2 && klub.poziom <= 4) out.push({ rodzaj: "scianka", sponsor: akt[0].nazwa, sponsorzy: akt.slice(0, 6).map((x) => x.nazwa) });
  return out;
}

/** Plan band w transmisji (engine/reklamyStadionu/bandyTV): rodzaj (LED / statyczne / banery), rotacja i treść — tylko aktywne
 *  umowy klubu, brak sponsora → plansze klubu i ligi; stadion czysty — rozgrywki i fair play. */
export function planBand(s: StanGry | null, klub: Klub): PlanBandTV { return planBandTV(s, klub, meczReklam); }

/** Marki/plansze na bandach (stadion3d.ts → bandy). `lokalne` — zgodność wywołania (firmy bez umowy nie trafiają już na bandy). */
export function sponsorzyBand(s: StanGry | null, klub: Klub, _lokalne?: string[]): string[] {
  try { return planBand(s, klub).lista; } catch { return []; }
}
/** Sesja 7: czasy ekspozycji plansz w rotacji LED (wg wartości umów — engine/reklamyStadionu/ledTresc) i stadion „czysty”. */
export function rotacjaBand(s: StanGry | null, klub: Klub): { czasy: number[]; czysty: boolean } {
  try { const p = planBand(s, klub); return { czasy: rotacjaLedMeczu(s, klub, meczReklam, p).sloty.map((x) => x.czas), czysty: p.czysty }; } catch { return { czasy: [], czysty: false }; }
}
/** Czy bandy meczu są ekranami LED (rotacja reklam, animacja gola, plansze rozgrywek). */
export function ledBand(s: StanGry | null, klub: Klub): boolean { try { return planBand(s, klub).led; } catch { return klub.poziom <= 3; } }

/** Tekstura z logo (SVG → canvas, przezroczyste tło). Rysowana asynchronicznie; do tego czasu — sam napis. */
function teksturaLogo(nazwy: string[], w: number, h: number, tlo: string | null, kafelki = false): THREE.CanvasTexture {
  { const sk = Math.max(skala4k(Math.max(w, h)), zrodlo4k(Math.min(w, h) / Math.max(w, h)) >= ZRODLO_4K ? ZRODLO_4K / Math.max(w, h) : 0) * naTelefonie(1, 0.5); w = Math.max(1, Math.round(w * sk)); h = Math.max(1, Math.round(h * sk)); } // źródło 4K: dłuższy bok 4096 na profilu 4K (rysunek proporcjonalny do w/h)
  const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d")!;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; dostosujTeksture(t, undefined, { nazwa: "baner-sponsora", scena: "stadion" }); t.anisotropy = Math.max(4, t.anisotropy);
  const tloRys = () => { x.clearRect(0, 0, w, h); if (tlo) { x.fillStyle = tlo; x.fillRect(0, 0, w, h); } };
  tloRys(); x.fillStyle = tlo ? "#ffffff" : "#f4f4f0"; x.font = `bold ${Math.round(h * (kafelki ? 0.12 : 0.5))}px sans-serif`; x.textAlign = "center"; x.textBaseline = "middle";
  if (!kafelki) x.fillText(nazwy[0].toUpperCase(), w / 2, h / 2, w * 0.94);
  if (typeof Image === "undefined") return t;
  const obrazy: (HTMLImageElement | null)[] = nazwy.map(() => null); let gotowe = 0;
  const rysuj = () => {
    tloRys();
    if (!kafelki) { const im = obrazy[0], L = logoSponsora(nazwy[0], { uklad: "poziomy" }); if (im) { const sk = Math.min((w * 0.94) / L.w, (h * 0.86) / L.h); x.drawImage(im, (w - L.w * sk) / 2, (h - L.h * sk) / 2, L.w * sk, L.h * sk); } }
    else { const kol = 3, rz = 4, cw = w / kol, ch = h / rz; for (let r = 0; r < rz; r++) for (let k = 0; k < kol; k++) { const i = (r * kol + k + (r % 2)) % nazwy.length, im = obrazy[i]; if (!im) continue; const L = logoSponsora(nazwy[i], { uklad: "poziomy" }), sk = Math.min((cw * 0.8) / L.w, (ch * 0.6) / L.h); x.drawImage(im, k * cw + (cw - L.w * sk) / 2, r * ch + (ch - L.h * sk) / 2, L.w * sk, L.h * sk); } }
    t.needsUpdate = true;
  };
  nazwy.forEach((n, i) => { const im = new Image(); im.onload = () => { obrazy[i] = im; if (++gotowe === nazwy.length || !kafelki) rysuj(); }; im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(logoSponsora(n, { uklad: "poziomy" }).svg); });
  return t;
}

/** Atlas logo: komórki 512×128 (tło + logo), 2 kolumny. Zwraca teksturę i UV komórki. */
function atlasLogo(komorki: { nazwa: string; tlo: string }[]): { tex: THREE.CanvasTexture; uv: (i: number) => [number, number, number, number] } {
  const kol = 2, rz = Math.max(1, Math.ceil(komorki.length / kol)), CW = 512, CH = 128;
  const c = document.createElement("canvas"); c.width = CW * kol; c.height = CH * rz; const x = c.getContext("2d")!;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  komorki.forEach((k, i) => {
    const cx = (i % kol) * CW, cy = Math.floor(i / kol) * CH;
    if (czyPlansza(k.nazwa)) { rysujPlanszeBandy(x, k.nazwa, cx, cy, CW, CH); return; }
    x.fillStyle = k.tlo; x.fillRect(cx, cy, CW, CH);
    const ciemne = new THREE.Color(k.tlo).getHSL({ h: 0, s: 0, l: 0 }).l < 0.45;
    x.fillStyle = ciemne ? "#ffffff" : "#1b1f24"; x.font = "bold 54px sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(k.nazwa.toUpperCase(), cx + CW / 2, cy + CH / 2, CW * 0.9);
    if (typeof Image === "undefined") return;
    const L = logoSponsora(k.nazwa, { uklad: "poziomy", ...(ciemne ? { mono: "#ffffff" } : {}) }); const im = new Image();
    im.onload = () => { x.fillStyle = k.tlo; x.fillRect(cx, cy, CW, CH); const sk = Math.min((CW * 0.88) / L.w, (CH * 0.78) / L.h); x.drawImage(im, cx + (CW - L.w * sk) / 2, cy + (CH - L.h * sk) / 2, L.w * sk, L.h * sk); tex.needsUpdate = true; };
    im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(L.svg);
  });
  return { tex, uv: (i) => { const u0 = (i % kol) / kol, v1 = 1 - Math.floor(i / kol) / rz; return [u0, v1 - 1 / rz, u0 + 1 / kol, v1]; } };
}

/** Scalona siatka prostokątów z atlasu (1 wywołanie rysowania). */
class Kwadraty {
  pos: number[] = []; uv: number[] = []; nor: number[] = [];
  /** środek, szerokość, wysokość, obrót wokół Y (normalna = +z po obrocie), pochylenie, UV */
  dodaj(c: THREE.Vector3, w: number, h: number, rotY: number, uv: [number, number, number, number], pochyl = 0, tyl = true) {
    // materiał jednostronny: druga strona osobnym prostokątem (napis czytelny z obu stron, nie w lustrze)
    if (tyl) this.dodaj(c.clone().add(new THREE.Vector3(Math.sin(rotY), 0, Math.cos(rotY)).multiplyScalar(-0.015)), w, h, rotY + Math.PI, uv, -pochyl, false);
    const m = new THREE.Matrix4().makeRotationY(rotY).multiply(new THREE.Matrix4().makeRotationX(pochyl)).setPosition(c);
    const v = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([a, b]) => new THREE.Vector3(a, b, 0).applyMatrix4(m));
    const n = new THREE.Vector3(0, 0, 1).transformDirection(m);
    const [u0, v0, u1, v1] = uv, U = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
    for (const i of [0, 1, 2, 0, 2, 3]) { this.pos.push(v[i].x, v[i].y, v[i].z); this.uv.push(U[i][0], U[i][1]); this.nor.push(n.x, n.y, n.z); }
  }
  mesh(tex: THREE.Texture): THREE.Mesh | null {
    if (!this.pos.length) return null;
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3));
    return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, side: THREE.FrontSide }));
  }
}

// jednostronna (FrontSide): napis czyta się tylko od strony normalnej — z tyłu (kamera główna za trybuną S, elewacja od ulicy
// widziana od boiska) nie świeci w lustrze; nośnik wolnostojący dostaje osobny tył (tylNosnika). Test: scripts/stadiony-dane/test-napisy-od-boiska.ts
const plaszczyzna = (tex: THREE.Texture, w: number, h: number, przezr = true) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, transparent: przezr, alphaTest: przezr ? 0.05 : 0, roughness: 0.6, side: THREE.FrontSide }));
/** Tył nośnika bez napisu (obudowa ekranu, rama ścianki): płyta tuż za płaszczyzną z napisem (m — już ustawiona). */
const tylNosnika = (m: THREE.Mesh, w: number, h: number, gl: number, kolor: number): THREE.Mesh => {
  const t = new THREE.Mesh(new THREE.BoxGeometry(w, h, gl), new THREE.MeshStandardMaterial({ color: kolor, roughness: 0.8, metalness: 0.2 }));
  t.rotation.copy(m.rotation); t.position.copy(m.position).add(new THREE.Vector3(0, 0, -(gl / 2 + 0.05)).applyEuler(m.rotation)); t.name = "tylNosnika"; return t;
};

/** Dodaje nośniki reklam sponsorów do sceny stadionu. Zwraca nośniki (do diagnostyki / testów). */
export function dodajSponsorowStadionu(grupa: THREE.Group, s: StanGry | null, klub: Klub, o: { obrysy: ObrysTrybuny[]; lekka: boolean; nisko: boolean; /** barierka z banerami zamiast band (okręgówka i niżej, wg szczebla) */ barierka?: boolean }): NosnikReklamy[] {
  if (typeof document === "undefined") return [];
  const pelny = planReklam(s, klub), plan = pelny.nosniki;
  const S = o.obrysy.find((b) => b.klucz === "S"), N = o.obrysy.find((b) => b.klucz === "N");
  const g = new THREE.Group(); g.name = "sponsorzyStadionu";
  const [kol1] = (klub as Klub & { barwyWlasne?: [string, string] }).barwyWlasne ?? barwyKlubu(klub.nazwa);
  // atlas: banery na barierce (niższe ligi), tunel, ławki
  const komorki: { nazwa: string; tlo: string }[] = []; const kom = (nazwa: string, tlo: string) => { let i = komorki.findIndex((k) => k.nazwa === nazwa && k.tlo === tlo); if (i < 0) { komorki.push({ nazwa, tlo }); i = komorki.length - 1; } return i; };
  const zad: ((uv: ReturnType<typeof atlasLogo>["uv"], q: Kwadraty) => void)[] = [];
  for (const n of plan) {
    if ((n.rodzaj === "dach" || n.rodzaj === "elewacja") && S) { // nazwa obiektu: elewacja trybuny głównej od ulicy + napis na szczycie trybuny naprzeciw (widać go w transmisji)
      const w = Math.min(46, (S.max.x - S.min.x) * 0.45), h = w / 6.5, tex = teksturaLogo([n.sponsor], 1024, 158, null);
      const ul = plaszczyzna(tex, w, h); ul.position.set(0, Math.max(h / 2 + 2.5, S.max.y * 0.6), S.max.z + 0.6); g.add(ul);
      if (N && n.rodzaj === "dach") { const w2 = Math.min(40, (N.max.x - N.min.x) * 0.4), h2 = w2 / 6.5; const m = plaszczyzna(tex, w2, h2); m.position.set(0, N.max.y + h2 / 2 + 0.6, N.min.z + 0.5); g.add(m); }
    }
    if (n.rodzaj === "pylon") {
      const z = (S ? S.max.z : SZ / 2 + 12) + 10, x = DL / 2 - 6;
      const slup = new THREE.Mesh(new THREE.BoxGeometry(2.6, 9, 0.8), new THREE.MeshStandardMaterial({ color: 0x23272d, roughness: 0.5, metalness: 0.4 })); slup.position.set(x, 4.5, z); g.add(slup);
      const tex = teksturaLogo([n.sponsor], 256, 768, "#ffffff", false);
      for (const zn of [-1, 1]) { const m = plaszczyzna(tex, 2.3, 6.9, false); m.position.set(x, 5.2, z + zn * 0.41); m.rotation.y = zn > 0 ? 0 : Math.PI; g.add(m); }
    }
    if (n.rodzaj === "trybuna" && N) { const w = Math.min(36, (N.max.x - N.min.x) * 0.4), h = w / 5; const m = plaszczyzna(teksturaLogo([n.sponsor], 1024, 205, null), w, h); m.position.set(0, Math.max(2.5, N.max.y * 0.55), N.min.z - 0.4); m.rotation.y = Math.PI; g.add(m); }
    if (n.rodzaj === "mata") { // maty perspektywiczne obok bramek, za linią bramkową, ≥ 1 m od siatki (bok siatki: z = ±3,66)
      const tex = teksturaLogo([n.sponsor], 512, 128, null);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        // napis czyta się z kamery głównej (+z, MeczGrany3D: Rezyser(1)) — góra liter od boiska (za linią końcową), czytanie ku
        // dalszemu narożnikowi po lewej (−z) i ku bliższemu po prawej (+z); z kamery za bramką (od boiska) tak samo. Było odwrotnie (do góry nogami).
        const m = plaszczyzna(tex, 6, 1.6); m.rotation.x = -Math.PI / 2; m.rotation.z = sx > 0 ? -Math.PI / 2 : Math.PI / 2;
        m.position.set(sx * (DL / 2 + 1.6), 0.02, sz * 8.2); m.renderOrder = 2; const mm = m.material as THREE.MeshStandardMaterial; mm.polygonOffset = true; mm.polygonOffsetFactor = -2; g.add(m);
      }
    }
    if (n.rodzaj === "scianka") {
      const nazwy = n.sponsorzy?.length ? n.sponsorzy : [n.sponsor]; const m = plaszczyzna(teksturaLogo(nazwy, 768, 512, "#ffffff", true), 4.2, 2.6, false);
      m.position.set(-16, 1.4, SZ / 2 + 4.2); m.rotation.y = Math.PI; m.name = "sciankaSponsorow"; g.add(m, tylNosnika(m, 4.2, 2.6, 0.04, 0x2a2d31));
      const stopa = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.12, 0.6), new THREE.MeshStandardMaterial({ color: 0x333333 })); stopa.position.set(-16, 0.06, SZ / 2 + 4.3); g.add(stopa);
    }
    if (n.rodzaj === "telebim") { // 2.1.25 (scena 26.12): ekran podwieszony pod krawędzią dachu trybuny NAPRZECIW (N) — twarzą do boiska i kamery głównej
      // za trybuną S (wcześniej wisiał w powietrzu przed dachem trybuny S i kamera widziała jego tył); bez trybuny N — dawne miejsce nad S
      const m = plaszczyzna(teksturaLogo([n.sponsor], 512, 128, "#101418", false), 8, 2, false); m.name = "telebimSponsora";
      if (N) { const y = N.max.y + 1.6, z = N.max.z - 0.8; m.position.set(DL / 2 - 4, y, z); g.add(m, tylNosnika(m, 8.3, 2.3, 0.35, 0x1b1f24));
        const matL = new THREE.MeshStandardMaterial({ color: 0x2a2e33, roughness: 0.6, metalness: 0.6 }); // cięgna do dźwigarów dachu
        for (const dx of [-3.4, 3.4]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.2, 5), matL); l.position.set(DL / 2 - 4 + dx, y + 1.15 + 1.6, z - 0.2); g.add(l); } }
      else { const z = S ? S.min.z + 2 : SZ / 2 + 10; m.position.set(DL / 2 - 4, (S?.max.y ?? 8) + 1.5, z); m.rotation.y = Math.PI; g.add(m, tylNosnika(m, 8.3, 2.3, 0.35, 0x1b1f24)); } } // ekran twarzą do boiska, z tyłu obudowa (z kamery głównej widać tył, nie napis w lustrze)
    if (n.rodzaj === "tunel" && !o.nisko) { // teleskopowy rękaw tunelu między ławkami: półwalec w barwach klubu, logo po bokach
      const dl = Math.max(4, Math.min(9, (S ? S.min.z : SZ / 2 + 9) - SZ / 2 - 1.2)), z0 = SZ / 2 + 1.2;
      const rek = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, dl, 14, 1, true, 0, Math.PI), new THREE.MeshStandardMaterial({ color: kol1, roughness: 0.55, side: THREE.DoubleSide }));
      rek.rotation.set(Math.PI / 2, Math.PI / 2, 0); rek.position.set(0, 0.95, z0 + dl / 2); g.add(rek); // oś wzdłuż z, łuk u góry
      for (const sx of [-1, 1]) { const sc = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.95, dl), rek.material); sc.position.set(sx * 1.45, 0.475, z0 + dl / 2); g.add(sc); }
      const i = kom(n.sponsor, "#ffffff");
      zad.push((uv, q) => { for (const sx of [-1, 1]) q.dodaj(new THREE.Vector3(sx * 1.47, 1.15, z0 + dl * 0.45), dl * 0.7, dl * 0.7 / 4, sx * Math.PI / 2, uv(i)); q.dodaj(new THREE.Vector3(0, 2.55, z0 + 0.02), 2.6, 0.65, Math.PI, uv(i)); });
    }
    if (n.rodzaj === "lawka") { // pas z logo na tylnej krawędzi wiaty ławki (od strony kamery głównej)
      const i = kom(n.sponsor, plan.filter((x) => x.rodzaj === "lawka").length > 1 ? "#ffffff" : kol1);
      const sx = plan.filter((x) => x.rodzaj === "lawka").indexOf(n) === 0 ? -1 : 1, oba = plan.filter((x) => x.rodzaj === "lawka").length === 1;
      // wysoko w ligach z wiatą proceduralną (lawkaRezerwowych3d): pas na tylnej ścianie wiaty z jej położenia; niżej — wiata z Blendera
      zad.push((uv, q) => { for (const k of oba ? [-1, 1] : [sx]) { if (o.nisko) { q.dodaj(new THREE.Vector3(k * 9, 2.15, SZ / 2 + 3.5), 7.2, 0.5, 0, uv(i)); continue; }
        const ps = pasSponsoraLawki((grupa.userData.ukladLawek as UkladLawek | undefined) ?? UKLAD_MECZ3D, k as -1 | 1); q.dodaj(new THREE.Vector3(ps.x, ps.y, ps.z), Math.min(7.2, ps.szer), 0.5, 0, uv(i)); } });
    }
  }
  // niższe ligi: banery z plandeki na barierce wokół boiska (barierka stadion3d: z = ±(SZ/2 + 3), wys. 1,05 m)
  const pb = (() => { try { return planBand(s, klub); } catch { return null; } })();
  if ((o.barierka ?? o.nisko) && pb && pb.rodzaj === "banery" && pb.lista.length) { // okręgówka do 8, klasa A kilka, B 1–3, C najwyżej jeden (bandyTV)
    const lista = pb.lista.slice(0, pb.maxBanerow || 8), tla = ["#ffffff", "#f3e7c9", "#1e3d8f", "#2f6b35", "#c8102e"];
    const idx = lista.map((nz, j) => kom(nz, tla[(j * 3 + nz.length) % tla.length]));
    // mało banerów (klasa B/C) — tylko na barierce naprzeciw kamery głównej, po jednym; więcej — obie strony, co trzecie pole wolne
    const ile = idx.length <= 3 ? idx.length : idx.length * 2, lawki = (grupa.userData.strefaLawek ?? []) as StrefaLawek[]; // barierka obchodzi ławki rezerwowych od tyłu
    zad.push((uv, q) => { let j = 0, n = 0; for (const z of [-SZ / 2 - 2.96, SZ / 2 + 2.96]) for (let x = -DL / 2 + 8 + (idx.length <= 3 ? 18 : 0); x <= DL / 2 - 8 && n < ile; x += idx.length <= 3 ? 21 : 13, j++) { if (idx.length > 3 && j % 3 === 2) continue; q.dodaj(new THREE.Vector3(x, 0.62, z > 0 ? zZaLawkami(lawki, x, z + 0.04, 1.5) - 0.04 : z), 3, 0.85, z > 0 ? Math.PI : 0, uv(idx[n % idx.length]), (j % 2 ? 0.03 : -0.02)); n++; } }); // twarzą do boiska
  }
  if (komorki.length && zad.length) { const at = atlasLogo(komorki), q = new Kwadraty(); for (const f of zad) f(at.uv, q); const m = q.mesh(at.tex); if (m) { m.name = "reklamyAtlas"; g.add(m); } }
  if (!o.lekka) g.traverse((x) => { if ((x as THREE.Mesh).isMesh) (x as THREE.Mesh).castShadow = true; });
  g.userData.plan = pelny;
  grupa.add(g);
  return plan;
}
