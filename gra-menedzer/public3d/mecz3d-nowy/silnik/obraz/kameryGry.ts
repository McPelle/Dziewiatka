// KAMERY GRY DO WYBORU (KG1): widoki drużyny z boku, z góry i wzdłuż boiska oraz kamera zawodnika za plecami prowadzonego.
// Wzór rodzajów i suwaków: EA SPORTS FC 26 (Tele Broadcast, Tele, Co-op, Classic, Dynamic, End to End, Broadcast, Legacy, Tactical, GameCam, Pro; wysokość i zbliżenie 0–20,
// w kamerze Pro także szybkość i kołysanie — fifauteam.com/fc-26-camera, fifplay.com/fc-26-camera) i eFootball (Blimp). Nazwy, liczby i zachowanie własne (MODEL).
// Zasady: kamera wygładza punkt, za którym idzie, a nie samą siebie, więc obraz nie faluje; piłka zawsze zostaje w kadrze; nic nie stoi w ścianie hali ani w trybunie
// (trybuna z kamerą w środku chowa się sama: trybuny3d.ukryjWszystko); gałka działa względem kamery (`kier`).
import * as THREE from "three";
import type { Ujecie } from "../../../../src/ui/mecz3d/rdzen/rezyser";
import { HX, HZ } from "../gra/model";

type V3 = [number, number, number];
export type IdKamery = "transmisja" | "meczowa" | "bliska" | "daleka" | "szeroka" | "klasyczna" | "dynamiczna" | "taktyczna" | "srodek" | "wzdluz" | "zlotu";
export type Dysc = "11" | "futsal" | "plaza";
export interface UstawieniaKamery { id: IdKamery; /** 0–20 */ wys: number; /** 0–20 */ zoom: number }
export interface UstawieniaZawodnika { wl: boolean; wys: number; zoom: number; /** jak szybko obraca się za grą 0–20 */ szyb: number; /** jak bardzo buja się na boki 0–20 */ kol: number }
export const KAMERY: readonly { id: IdKamery; nazwa: string; opis: string }[] = [
  { id: "transmisja", nazwa: "Transmisja", opis: "Jak w telewizji: z boku, z wysoka." }, { id: "meczowa", nazwa: "Meczowa", opis: "Z boku, bliżej gry niż transmisja." },
  { id: "bliska", nazwa: "Bliska", opis: "Mocne zbliżenie z boku, duże postacie." }, { id: "daleka", nazwa: "Daleka", opis: "Z boku i z daleka, widać pół boiska." },
  { id: "szeroka", nazwa: "Szeroka", opis: "Skośnie z góry, widać najwięcej kolegów." }, { id: "klasyczna", nazwa: "Klasyczna", opis: "Nisko z boku, przy samej linii." },
  { id: "dynamiczna", nazwa: "Dynamiczna", opis: "Tuż za piłką, przybliża się przy dryblingu." }, { id: "taktyczna", nazwa: "Taktyczna", opis: "Stromo z góry, całe ustawienie." },
  { id: "srodek", nazwa: "Ze środka", opis: "Stoi na wysokości połowy i tylko się obraca." }, { id: "wzdluz", nazwa: "Wzdłuż boiska", opis: "Zza pleców drużyny, od bramki do bramki." },
  { id: "zlotu", nazwa: "Z lotu ptaka", opis: "Bardzo wysoko, prawie pionowo w dół." },
];
export const DOMYSLNA: UstawieniaKamery = { id: "transmisja", wys: 10, zoom: 10 }, DOMYSLNY_ZAWODNIK: UstawieniaZawodnika = { wl: false, wys: 10, zoom: 10, szyb: 10, kol: 6 };

// ——— pamięć wyboru: osobno 11, hala i plaża, osobno kamera zawodnika ———
const KLUCZ = "dziewiatka:kamery", kl = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)), liczba = (x: unknown, z: number) => (typeof x === "number" && Number.isFinite(x) ? kl(x, 0, 20) : z);
type Zapis = Partial<Record<Dysc, { g?: Partial<UstawieniaKamery>; z?: Partial<UstawieniaZawodnika> }>>;
const zapis = (): Zapis => { try { return JSON.parse(window.localStorage.getItem(KLUCZ) ?? "{}") as Zapis; } catch { return {}; } };
export function wczytajKamery(d: Dysc): { g: UstawieniaKamery; z: UstawieniaZawodnika } { const q = zapis()[d] ?? {}, id = KAMERY.some((k) => k.id === q.g?.id) ? q.g!.id! : "transmisja"; return { g: { id, wys: liczba(q.g?.wys, 10), zoom: liczba(q.g?.zoom, 10) }, z: { wl: q.z?.wl === true, wys: liczba(q.z?.wys, 10), zoom: liczba(q.z?.zoom, 10), szyb: liczba(q.z?.szyb, 10), kol: liczba(q.z?.kol, 6) } }; }
export function zapiszKamery(d: Dysc, g: UstawieniaKamery, z: UstawieniaZawodnika): void { try { window.localStorage.setItem(KLUCZ, JSON.stringify({ ...zapis(), [d]: { g, z } })); } catch { /* prywatna karta: wybór działa do końca meczu */ } }

// ——— widoki z boku: liczby dla każdej dyscypliny ———
interface Boczna { /** wysokość */ H: number; /** za bliższą linią boczną [m] */ za: number; /** poziomy kąt widzenia [°] */ fov: number; /** cel w głąb: stała (do dalszej linii) i udział piłki */ c0: number; kz: number; /** 0 — stoi i obraca się */ jazda?: number; /** idzie też w głąb boiska za piłką */ gl?: number; /** stoi za akcją i patrzy ukosem [m] */ skos?: number; /** przybliżenie, gdy piłka jest prowadzona wolno */ drybling?: number }
const BOCZNE: Record<Dysc, Record<Exclude<IdKamery, "transmisja" | "wzdluz">, Boczna>> = {
  "11": { meczowa: { H: 27, za: 46, fov: 27, c0: -5, kz: 0.3 }, bliska: { H: 24, za: 60, fov: 16, c0: -1.5, kz: 0.62 }, daleka: { H: 40, za: 68, fov: 28, c0: -6, kz: 0.2 }, szeroka: { H: 46, za: 34, fov: 46, c0: -2, kz: 0.35 }, klasyczna: { H: 14.5, za: 28, fov: 34, c0: -4, kz: 0.42 }, dynamiczna: { H: 13, za: 24, fov: 50, c0: -3, kz: 1, gl: 1, skos: 5, drybling: 0.8 }, taktyczna: { H: 64, za: -4, fov: 58, c0: -2, kz: 0.45, gl: 0.3 }, srodek: { H: 26, za: 48, fov: 23, c0: -2, kz: 0.45, jazda: 0 }, zlotu: { H: 76, za: -22, fov: 50, c0: 0, kz: 0.6, gl: 0.6 } },
  futsal: { meczowa: { H: 6, za: 5.4, fov: 55, c0: -0.8, kz: 0.35 }, bliska: { H: 6.4, za: 6.2, fov: 43, c0: -0.4, kz: 0.55 }, daleka: { H: 8.4, za: 9.5, fov: 68, c0: -1.6, kz: 0.2 }, szeroka: { H: 10.8, za: 5, fov: 76, c0: -0.6, kz: 0.3 }, klasyczna: { H: 3.3, za: 2.6, fov: 66, c0: -1.2, kz: 0.45 }, dynamiczna: { H: 4.4, za: 8.6, fov: 62, c0: -1, kz: 1, gl: 1, skos: 2, drybling: 0.82 }, taktyczna: { H: 13.5, za: -2, fov: 82, c0: -0.4, kz: 0.4, gl: 0.3 }, srodek: { H: 6.8, za: 6.4, fov: 48, c0: -0.6, kz: 0.45, jazda: 0 }, zlotu: { H: 17, za: -6.5, fov: 80, c0: 0, kz: 0.6, gl: 0.6 } },
  plaza: { meczowa: { H: 7.6, za: 10, fov: 52, c0: -1, kz: 0.35 }, bliska: { H: 8.4, za: 13, fov: 41, c0: -0.5, kz: 0.55 }, daleka: { H: 11.5, za: 17, fov: 62, c0: -2, kz: 0.2 }, szeroka: { H: 14.5, za: 9, fov: 70, c0: -0.6, kz: 0.3 }, klasyczna: { H: 4.2, za: 4.2, fov: 64, c0: -1.6, kz: 0.45 }, dynamiczna: { H: 5, za: 10, fov: 60, c0: -1.2, kz: 1, gl: 1, skos: 2.2, drybling: 0.82 }, taktyczna: { H: 19, za: -2, fov: 78, c0: -0.4, kz: 0.4, gl: 0.3 }, srodek: { H: 8.6, za: 13, fov: 47, c0: -0.6, kz: 0.45, jazda: 0 }, zlotu: { H: 25, za: -8.5, fov: 72, c0: 0, kz: 0.6, gl: 0.6 } },
};
/** wzdłuż boiska: ile za piłką, wysokość, kąt, ile przed piłkę patrzy */ const WZDLUZ: Record<Dysc, [number, number, number, number]> = { "11": [27, 15, 58, 12], futsal: [9.5, 5.2, 74, 4.5], plaza: [11, 6, 70, 5] };
/** kamera zawodnika: odległość, wysokość, poziomy kąt widzenia, jak daleko przed niego patrzy */ const ZA_PLECAMI: Record<Dysc, [number, number, number, number]> = { "11": [5.4, 2.55, 82, 11], futsal: [4.5, 2.25, 86, 7.5], plaza: [4.9, 2.4, 84, 8.5] };
/** wysokość bramki [m] */ const BRAMKA_Y: Record<Dysc, number> = { "11": 2.44, futsal: 2, plaza: 2.2 };

const mWys = (w: number) => (w < 10 ? 0.62 + 0.038 * w : 1 + 0.05 * (w - 10)), mZoom = (z: number) => (z < 10 ? 1.4 - 0.04 * z : 1 - 0.032 * (z - 10));
const RAD = Math.PI / 180, zawin = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), gladko = (x: number) => { const t = kl(x, 0, 1); return t * t * (3 - 2 * t); };
/** sprężyna bez przeregulowania */ class Spr { x = 0; v = 0; ustaw(x: number) { this.x = x; this.v = 0; } krok(c: number, om: number, dt: number): number { const e = Math.exp(-om * dt), d = this.x - c, t = (this.v + om * d) * dt; this.x = c + (d + t) * e; this.v = (this.v - om * t) * e; return this.x; } }

export interface StanKamer { /** kamera transmisji z reżysera (już wygładzona) */ uj: Ujecie; pilka: V3; vPilki: V3; /** w którą stronę obrazu atakuje moja drużyna */ kier: 1 | -1; /** prowadzony zawodnik: miejsce, kierunek ciała, prędkość, czy ma piłkę */ ster: { id: string; x: number; z: number; hx: number; hz: number; vx: number; vz: number; mam: boolean } | null; aspekt: number }

export class KameryGry {
  g: UstawieniaKamery; z: UstawieniaZawodnika; /** panel wyboru otwarty: gra biegnie wolno, żeby było widać podgląd */ panel = false;
  /** wnętrze hali [m]: ściana za kamerą TV, naprzeciw, za bramkami i dach (ustawia budowa hali) */ static sala: { X: number; Zs: number; Zn: number; H: number } | null = null;
  /** dokąd patrzy kamera po ziemi (x, z) — do gałki; null: kamera transmisji, gałka jak na boisku */ kier: [number, number] | null = null;
  /** w tej klatce obraz daje kamera zawodnika */ zPlecow = false;
  private nr = -9; private id = ""; private ax = new Spr(); private az = new Spr(); private ay = new Spr(); private zb = new Spr(); private kor = new Spr(); private kat = new Spr(); private px = new Spr(); private pz = new Spr(); private bok = new Spr(); private kto = "";
  constructor(readonly d: Dysc) { const q = wczytajKamery(d); this.g = q.g; this.z = q.z; }
  zapisz() { zapiszKamery(this.d, this.g, this.z); }
  private fovPion(poziomy: number, aspekt: number) { return (2 * Math.atan(Math.tan((poziomy * RAD) / 2) / aspekt)) / RAD; }

  /** Kadr na tę klatkę albo null — obraz daje kamera transmisji. `nr` — numer klatki: po przerwie (powtórka, scenka) kamera staje od razu na miejscu. */
  kadr(s: StanKamer, dt: number, nr: number): Ujecie | null {
    const co = this.z.wl && s.ster ? "zawodnik" : this.g.id, ciecie = nr - this.nr > 2 || co !== this.id; this.nr = nr; this.id = co; this.zPlecow = false; this.kier = null; dt = Math.min(dt, 0.1);
    if (co === "zawodnik") { this.zPlecow = true; return this.zawodnik(s, dt, ciecie); }
    if (co === "transmisja") { if (this.g.wys === 10 && this.g.zoom === 10) return null; const u = s.uj, t = Math.tan((u.fov * RAD) / 2) * mZoom(this.g.zoom); return this.wHali({ rodzaj: u.rodzaj, poz: [u.poz[0], u.poz[1] * mWys(this.g.wys), u.poz[2]], cel: u.cel, fov: (2 * Math.atan(t)) / RAD }); }
    return co === "wzdluz" ? this.wzdluz(s, dt, ciecie) : this.boczna(s, BOCZNE[this.d][co], dt, ciecie);
  }

  /** punkt, za którym idzie kamera: piłka z wyprzedzeniem w stronę lotu */
  private kotwica(s: StanKamer, dt: number, ciecie: boolean, wyp: number, omX = 4.6, omZ = 3.6) {
    const m = this.d === "11" ? 7 : 2.3, tx = s.pilka[0] + kl(s.vPilki[0] * wyp, -m, m), tz = s.pilka[2] + kl(s.vPilki[2] * wyp * 0.6, -m, m) * 0.6, ty = Math.max(0, s.pilka[1] - (this.d === "11" ? 5 : 2.6));
    if (ciecie) { this.ax.ustaw(tx); this.az.ustaw(tz); this.ay.ustaw(ty); this.kor.ustaw(0); } else { this.ax.krok(tx, omX, dt); this.az.krok(tz, omZ, dt); this.ay.krok(ty, 3, dt); }
  }
  private boczna(s: StanKamer, q: Boczna, dt: number, ciecie: boolean): Ujecie {
    this.kotwica(s, dt, ciecie, 0.32); const H = this.pulap(q.H * mWys(this.g.wys)), wolno = q.drybling ? 1 - gladko((Math.hypot(s.vPilki[0], s.vPilki[2]) - 3) / 6) : 0, tz = q.drybling ? 1 + (q.drybling - 1) * wolno : 1; if (ciecie) this.zb.ustaw(tz); else this.zb.krok(tz, 1.4, dt);
    const D = this.sciana(HZ + q.za + (q.gl ?? 0) * (this.az.x - (q.gl === 1 ? HZ : 0))), tan = Math.tan((q.fov * RAD) / 2) * mZoom(this.g.zoom) * this.zb.x, cz0 = q.c0 + this.az.x * q.kz, odl = Math.hypot(H, D - cz0), pol = tan * odl;
    // za linią bramkową widać tylko tyle, żeby bramka nie weszła pod gałkę ani przyciski
    const lim = Math.max(0, HX - 0.42 * pol), jazda = q.jazda ?? 1, cx = kl(this.ax.x, -lim, lim), kx = jazda ? cx - s.kier * (q.skos ?? 0) : 0, celX = jazda ? cx + s.kier * (q.skos ?? 0) * 0.45 : kl(this.ax.x, -HX * 0.94, HX * 0.94);
    return this.naPilke({ rodzaj: "tv", poz: [kx, H, D], cel: [celX, this.ay.x * 0.5, cz0], fov: this.fovPion((2 * Math.atan(tan)) / RAD, s.aspekt) }, s, dt, ciecie);
  }
  private wzdluz(s: StanKamer, dt: number, ciecie: boolean): Ujecie {
    this.kotwica(s, dt, ciecie, 0.3, 4, 3.4); const [L, H0, fov, przod] = WZDLUZ[this.d], k = s.kier, H = this.pulap(H0 * mWys(this.g.wys)), tan = Math.tan((fov * RAD) / 2) * mZoom(this.g.zoom), sala = KameryGry.sala, mx = this.d === "futsal" && sala ? sala.X - 0.8 : HX + (this.d === "11" ? 20 : 12);
    const x = kl(this.ax.x - k * L, -mx, mx), z = this.az.x * 0.55; return this.naPilke({ rodzaj: "tv", poz: [x, H, z], cel: [Math.abs(this.ax.x + k * przod) > HX ? k * HX : this.ax.x + k * przod, this.ay.x * 0.5, this.az.x * 0.8], fov: this.fovPion((2 * Math.atan(tan)) / RAD, s.aspekt) }, s, dt, ciecie);
  }
  /** Piłka zostaje w środkowych 84% wysokości kadru: gdy uciekłaby z obrazu (wybicie, przerzut), kamera pochyla się za nią. */
  private naPilke(u: Ujecie, s: StanKamer, dt: number, ciecie: boolean): Ujecie {
    const [x, y, z] = u.poz, dx = u.cel[0] - x, dz = u.cel[2] - z, n = Math.hypot(dx, dz) || 1, ex = dx / n, ez = dz / n, wzdl = Math.max(1, (s.pilka[0] - x) * ex + (s.pilka[2] - z) * ez), aP = Math.atan2(y - s.pilka[1], wzdl), a0 = Math.atan2(y - u.cel[1], n), pol = (u.fov * RAD * 0.84) / 2, chce = kl(aP - a0, -9, 9), brak = chce > pol ? chce - pol : chce < -pol ? chce + pol : 0; if (ciecie) this.kor.ustaw(brak); else this.kor.krok(brak, 6, dt);
    const a = kl(a0 + this.kor.x, -0.6, 1.5), r = 30; this.kier = [ex, ez]; return this.wHali({ ...u, cel: [x + ex * Math.cos(a) * r, y - Math.sin(a) * r, z + ez * Math.cos(a) * r] });
  }

  /** Za plecami prowadzonego: piłka zawsze w kadrze, bramka rywala razem z nią, kiedy tylko się da. Z piłką kamera patrzy na bramkę i lekko w stronę biegu, bez piłki — na piłkę. */
  private zawodnik(s: StanKamer, dt: number, ciecie: boolean): Ujecie {
    const q = s.ster!, [L0, H0, fov, przod] = ZA_PLECAMI[this.d], nowy = ciecie || q.id !== this.kto; this.kto = q.id; const L = L0 * (1.34 - 0.034 * this.z.zoom), v = Math.hypot(q.vx, q.vz);
    if (nowy) { this.px.ustaw(q.x); this.pz.ustaw(q.z); this.bok.ustaw(0); } else { this.px.krok(q.x, 13, dt); this.pz.krok(q.z, 13, dt); }
    const bx = s.pilka[0] - q.x, bz = s.pilka[2] - q.z, db = Math.hypot(bx, bz), kG = Math.atan2(-q.z, s.kier * HX - q.x), kB = Math.atan2(bz, bx), polF = (fov * RAD) / 2; let cel: number;
    const zPilka = q.mam || db < 1.6; if (zPilka) { const kB2 = v > 1.4 ? Math.atan2(q.vz, q.vx) : Math.atan2(q.hz, q.hx); cel = kG + kl(zawin(kB2 - kG) * 0.2, -0.5, 0.5); }
    else { const roz = zawin(kG - kB); cel = kB + kl(roz * 0.5, -polF * 0.62, polF * 0.62); if (db < 5) cel = kG + zawin(cel - kG) * gladko((db - 1.2) / 3.8); }
    if (nowy) this.kat.ustaw(cel); else { const om = 1.7 + 0.24 * this.z.szyb, t = this.kat.x + zawin(cel - this.kat.x); this.kat.krok(t, om, dt); this.kat.v = kl(this.kat.v, -2.9, 2.9); }
    const a = this.kat.x, ex = Math.cos(a), ez = Math.sin(a), px = -ez, pz = ex, vb = q.vx * px + q.vz * pz; if (!nowy) this.bok.krok(kl(vb * 0.012 * this.z.kol, -0.9, 0.9), 2.6, dt);
    let x = this.px.x - ex * L - px * this.bok.x, z = this.pz.x - ez * L - pz * this.bok.x, y = H0 * (0.7 + 0.03 * this.z.wys + (this.z.wys > 10 ? 0.045 * (this.z.wys - 10) : 0)); const x0 = x, z0 = z, sala = this.d === "futsal" ? KameryGry.sala : null;
    // przy linii i w rogu: kamera nie wchodzi w ścianę, bandę ani ławkę — podchodzi bliżej i trochę wyżej
    const gx = sala ? sala.X - 0.7 : HX + (this.d === "11" ? 5.5 : 4), gzP = sala ? sala.Zs - 0.7 : HZ + (this.d === "11" ? 3.6 : 3), gzT = sala ? sala.Zn - 0.7 : gzP; x = kl(x, -gx, gx); z = kl(z, -gzT, gzP); y += Math.hypot(x - x0, z - z0) * 0.55;
    if (Math.abs(x) > HX - 0.6 && Math.abs(z) < (this.d === "11" ? 5.2 : 3.6)) y = Math.max(y, BRAMKA_Y[this.d] + 0.95); // za bramką patrzy ponad poprzeczką
    const unies = kl(s.pilka[1] - 2.5, 0, 14) * (db < 45 ? 0.55 : 0.3); if (nowy) this.ay.ustaw(unies); else this.ay.krok(unies, 3.4, dt); const tx = this.px.x + ex * przod, tz = this.pz.x + ez * przod; this.kier = [ex, ez];
    return { rodzaj: "tv", poz: [x, y, z], cel: [tx, 0.75 + this.ay.x, tz], fov: this.fovPion(fov, s.aspekt) };
  }

  private pulap(H: number): number { const q = this.d === "futsal" ? KameryGry.sala : null; return q ? Math.min(H, q.H - 0.9) : H; }
  private sciana(D: number): number { const q = this.d === "futsal" ? KameryGry.sala : null; return q ? Math.min(D, q.Zs - 0.7) : D; }
  private wHali(u: Ujecie): Ujecie { const q = this.d === "futsal" ? KameryGry.sala : null; if (!q) return u; const [x, y, z] = u.poz; u.poz = [kl(x, 0.7 - q.X, q.X - 0.7), Math.min(y, q.H - 0.9), kl(z, 0.7 - q.Zn, q.Zs - 0.7)]; return u; }
  /** Gałka względem kamery: w górę — tam, gdzie patrzy obraz. */
  galka(jx: number, jy: number): [number, number] { const k = this.kier; return k ? [-k[1] * jx - k[0] * jy, k[0] * jx - k[1] * jy] : [jx, jy]; }
}

const mecze = new Map<Dysc, KameryGry>();
/** Kamery tej dyscypliny: jeden stan dla sceny i dla panelu. */ export const kameryMeczu = (d: Dysc): KameryGry => { let k = mecze.get(d); if (!k) mecze.set(d, (k = new KameryGry(d))); return k; };

const V = new THREE.Vector3();
/** Piłka poza kadrem kamery zawodnika: strzałka przy krawędzi obrazu i odległość. */
export function strzalkaPilki(host: HTMLElement | null, k: KameryGry, kam: THREE.PerspectiveCamera, pilka: readonly number[], ster: { x: number; z: number } | null, W: number, H: number, wolno: boolean): void {
  const rodzic = host?.parentElement; if (!rodzic) return; let el = rodzic.querySelector<HTMLElement>('[data-testid="strzalka-pilki"]'); const chce = wolno && k.zPlecow && !!ster; if (!el) { if (!chce) return; el = document.createElement("div"); el.dataset.testid = "strzalka-pilki"; el.style.cssText = "position:absolute;left:0;top:0;pointer-events:none;opacity:0;transition:opacity .15s;z-index:3;width:44px;height:44px;margin:-22px 0 0 -22px"; el.innerHTML = '<svg width="44" height="44" viewBox="-22 -22 44 44"><g><path d="M20 0L6 -9V9z" fill="#fff" stroke="#071019" stroke-width="2" stroke-linejoin="round"/></g><circle r="8.5" fill="#fff" stroke="#071019" stroke-width="2"/><path d="M0-3.6 3.4-1.1 2.1 2.9H-2.1L-3.4-1.1z" fill="#071019"/></svg><div style="position:absolute;left:-8px;right:-8px;top:36px;text-align:center;font:800 11px system-ui,sans-serif;color:#fff;text-shadow:0 1px 3px #000,0 0 2px #000"></div>'; rodzic.appendChild(el); }
  if (!chce) { if (el.style.opacity !== "0") el.style.opacity = "0"; return; } V.set(pilka[0], pilka[1], pilka[2]).applyMatrix4(kam.matrixWorldInverse); const zTylu = V.z > -0.1; let nx = V.x, ny = V.y; if (!zTylu) { V.applyMatrix4(kam.projectionMatrix); nx = V.x; ny = V.y; } const wK = !zTylu && Math.abs(nx) < 0.97 && Math.abs(ny) < 0.95; if (wK) { if (el.style.opacity !== "0") el.style.opacity = "0"; return; }
  if (zTylu) { const n = Math.abs(nx) + 1e-3; ny = -0.25; nx = Math.sign(nx || 1) * Math.max(1, n); } const m = Math.max(Math.abs(nx) / 0.9, Math.abs(ny) / 0.72, 1e-3), x = ((nx / m + 1) / 2) * W, y = ((1 - ny / m) / 2) * H, kat = Math.atan2(-(ny / m) * H, (nx / m) * W); el.style.transform = `translate(${x.toFixed(0)}px,${y.toFixed(0)}px)`; (el.querySelector("g") as SVGGElement).setAttribute("transform", `rotate(${((kat * 180) / Math.PI).toFixed(0)})`);
  const od = Math.round(Math.hypot(pilka[0] - ster!.x, pilka[2] - ster!.z)), t = el.lastElementChild as HTMLElement; if (t.textContent !== `${od} m`) t.textContent = `${od} m`; el.style.opacity = "0.95";
}
