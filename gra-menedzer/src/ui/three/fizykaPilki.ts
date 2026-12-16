// Fizyka piłki meczowej: tor lotu z grawitacją, oporem powietrza i efektem Magnusa (podkręcenie), kozłowanie z tłumieniem
// i toczenie z oporem toczenia zależnym od murawy i pogody. Zagrania z silnika (podanie, przerzut, strzał) są „celowane”:
// prędkość startowa liczona metodą strzałów (kilka symulacji tym samym modelem fizyki), więc piłka dociera tam, gdzie chce
// silnik meczu, ale porusza się zgodnie z fizyką. Po strzale / odbiciu piłka jest wolna: symulacja cannon-es (słupki, poprzeczka,
// siatka, murawa) — odbicia od obramowania i wpadanie do siatki wynikają z kolizji.
import * as CANNON from "cannon-es";
import * as THREE from "three";

export interface WarunkiMurawy { sztuczna?: boolean; mokro?: boolean; snieg?: boolean; zuzycie?: number;
  /** łatka 1.11.1: mróz — zmarznięta, twarda murawa: piłka wyżej i szybciej odbija się, krócej hamuje */ mroz?: boolean;
  /** łatka 1.11.1: wiatr [m/s] w układzie sceny (x wzdłuż boiska, z w poprzek) — dryf przy dalekich podaniach i strzałach */ wiatr?: { x: number; z: number } }

/** Promień piłki w scenie (powiększona dla czytelności z kamery TV; fizyka w tej skali). */
export const R_PILKI = 0.2;
type Powierzchnia3D = "slupek" | "poprzeczka" | "siatka" | "murawa";
const G = 9.81;
const DT = 1 / 120;

export interface ParametryFizyki { toczenie: number; odbicie: number; tarcieOdbicia: number; opor: number; magnus: number; /** wiatr [m/s] (opór liczony względem powietrza) */ wx?: number; wz?: number }
export function parametryMurawy(w: WarunkiMurawy): ParametryFizyki {
  let toczenie = w.sztuczna ? 0.05 : 0.065; // współczynnik oporu toczenia (× g)
  let odbicie = w.sztuczna ? 0.62 : 0.58, tarcieOdbicia = 0.16;
  if (w.mokro) { toczenie *= 0.7; odbicie *= 0.82; tarcieOdbicia = 0.08; } // mokra murawa: piłka „ucieka”, niżej się odbija
  if (w.snieg) { toczenie *= 2.2; odbicie *= 0.55; tarcieOdbicia = 0.3; }
  else if (w.mroz) { toczenie *= 0.85; odbicie = Math.min(0.78, odbicie * 1.18); tarcieOdbicia = 0.1; } // twarda, zmarznięta murawa: „kangur”
  toczenie *= 1 + (w.zuzycie ?? 0) * 0.5; odbicie *= 1 - (w.zuzycie ?? 0) * 0.15;
  return { toczenie, odbicie, tarcieOdbicia, opor: 0.0135, magnus: 0.0028, wx: w.wiatr?.x ?? 0, wz: w.wiatr?.z ?? 0 };
}

/** Stan piłki do integracji. */
interface Stan { p: THREE.Vector3; v: THREE.Vector3; w: THREE.Vector3 }
const _a = new THREE.Vector3(), _m = new THREE.Vector3();
/** Jeden krok fizyki (półjawny Euler): grawitacja, opór ∝ v², Magnus ∝ ω×v, kontakt z murawą (odbicie / toczenie). */
function krok(s: Stan, f: ParametryFizyki, dt: number) {
  const nadZiemia = s.p.y > R_PILKI + 0.003 || s.v.y > 0.05;
  const sp = s.v.length();
  _a.set(0, nadZiemia ? -G : 0, 0);
  if (nadZiemia && (f.wx || f.wz)) { // opór względem powietrza (wiatr): piłka w locie dryfuje z wiatrem — wyraźnie przy dalekich zagraniach
    const rx = s.v.x - (f.wx ?? 0), rz = s.v.z - (f.wz ?? 0), sr = Math.hypot(rx, s.v.y, rz);
    _a.x -= f.opor * sr * rx; _a.y -= f.opor * sr * s.v.y; _a.z -= f.opor * sr * rz;
    if (sp > 0.01) _a.add(_m.crossVectors(s.w, s.v).multiplyScalar(f.magnus));
  } else if (sp > 0.01) {
    _a.addScaledVector(s.v, -f.opor * sp); // opór powietrza
    if (nadZiemia) _a.add(_m.crossVectors(s.w, s.v).multiplyScalar(f.magnus)); // efekt Magnusa
  }
  if (!nadZiemia && sp > 0.01) { const vh = Math.hypot(s.v.x, s.v.z); if (vh > 1e-3) { const dec = Math.min(vh / dt, f.toczenie * G); _a.x -= (s.v.x / vh) * dec; _a.z -= (s.v.z / vh) * dec; } }
  s.v.addScaledVector(_a, dt);
  s.p.addScaledVector(s.v, dt);
  if (s.p.y < R_PILKI) {
    s.p.y = R_PILKI;
    if (s.v.y < -0.8) { s.v.y = -s.v.y * f.odbicie; s.v.x *= 1 - f.tarcieOdbicia; s.v.z *= 1 - f.tarcieOdbicia; s.w.multiplyScalar(0.6); } // kozioł
    else s.v.y = 0;
  }
  // rotacja: na ziemi toczenie bez poślizgu (ω = v/r), w powietrzu powolne wygasanie podkręcenia
  if (!nadZiemia) s.w.set(s.v.z / R_PILKI, s.w.y * 0.98, -s.v.x / R_PILKI); else s.w.multiplyScalar(1 - 0.08 * dt);
}

export interface Zagranie {
  /** Pozycje piłki co DT (od startu do T + krótki wybieg po przyjęciu). */
  tor: Float32Array; n: number; T: number; vKon: THREE.Vector3; wStart: THREE.Vector3;
}

/** Symulacja do czasu T (zwraca pozycję i prędkość końcową). */
function symuluj(p0: THREE.Vector3, v0: THREE.Vector3, w0: THREE.Vector3, T: number, f: ParametryFizyki, zapisz?: number[]) {
  const s: Stan = { p: p0.clone(), v: v0.clone(), w: w0.clone() };
  const n = Math.max(1, Math.round(T / DT));
  for (let i = 0; i < n; i++) { krok(s, f, DT); if (zapisz) zapisz.push(s.p.x, s.p.y, s.p.z); }
  return s;
}

/**
 * Zagranie celowane: z `a` do `b` (b.y = wysokość piłki na końcu) w czasie T, z łukiem (h = wysokość szczytu nad prostą)
 * i podkręceniem (krec: −1/0/1, w bok). Metoda strzałów: 6 iteracji korekty prędkości startowej.
 */
export function zagraj(a: THREE.Vector3, b: THREE.Vector3, T: number, h: number, krec: number, f: ParametryFizyki,
  /** rotacja z silnika (silnikSymulacja3d.rotacjaZagrania): wPion — rad/s wokół osi pionowej (zastępuje krec), gorna — + górna / − wsteczna
   *  (rad/s, oś pozioma prostopadła do lotu), knuckle — strzał bez rotacji: nieregularne „pływanie” piłki w locie */
  rot?: { wPion?: number; gorna?: number; knuckle?: boolean },
  /** łatka 1.11.1: liczba [0,1) z klucza zagrania (mechanika/los) — „pływanie” knuckleballa bez Math.random (determinizm) */ ziarno?: number): Zagranie {
  const d = new THREE.Vector3().subVectors(b, a), dh = Math.hypot(d.x, d.z);
  const w0 = new THREE.Vector3();
  if (rot?.wPion != null && dh > 1) w0.set(0, rot.wPion, 0);
  else if (krec && dh > 1) { w0.set(0, krec * Math.min(45, 10 + dh * 1.2), 0); } // oś pionowa → łuk w bok
  if (rot?.gorna && dh > 1) { const ox = -d.z / dh, oz = d.x / dh; w0.x += ox * rot.gorna; w0.z += oz * rot.gorna; } // ŷ × kierunek: + górna (piłka nurkuje), − wsteczna (wisi)
  // łatka 1.11.1: wiatr w zagraniu celowanym — tylko składowa boczna (widoczny dryf, 60%: przy murawie wieje słabiej), bez składowej
  // wzdłuż lotu (pod wiatr metoda strzałów wymagałaby > 45 m/s przy przerzucie 80 m, a silnik mówi, że podanie doszło)
  if ((f.wx || f.wz) && dh > 1) { const ux = d.x / dh, uz = d.z / dh, wx = f.wx ?? 0, wz = f.wz ?? 0, wl = wx * ux + wz * uz; f = { ...f, wx: (wx - wl * ux) * 0.6, wz: (wz - wl * uz) * 0.6 }; }
  // pierwsze przybliżenie: parabola przez szczyt h
  const v0 = new THREE.Vector3(d.x / T, 0, d.z / T);
  const naZiemi = h < 0.3 && b.y <= R_PILKI + 0.05 && a.y <= R_PILKI + 0.05;
  if (naZiemi) { const k = 1 + 0.5 * f.toczenie * G * T / Math.max(0.1, dh / T); v0.x *= k; v0.z *= k; }
  else v0.y = (b.y - a.y) / T + 0.5 * G * T;
  if (!naZiemi && h > 0) v0.y = Math.max(v0.y, Math.sqrt(2 * G * h));
  for (let it = 0; it < 6; it++) {
    const s = symuluj(a, v0, w0, T, f);
    const e = new THREE.Vector3().subVectors(b, s.p);
    if (e.lengthSq() < 0.0004) break;
    v0.x += (e.x / T) * 0.95; v0.z += (e.z / T) * 0.95; if (!naZiemi) v0.y += (e.y / T) * 0.95;
  }
  const pts: number[] = [];
  const kon = symuluj(a, v0, w0, T, f, pts);
  if (rot?.knuckle && dh > 8) { // knuckleball: boczne i pionowe drgania rosnące z dystansem, punkt końcowy bez zmian (sin(πu) = 0 na końcach)
    const z0 = ziarno ?? Math.random(), n = pts.length / 3, ox = -d.z / dh, oz = d.x / dh, A = Math.min(0.55, dh * 0.018), fz = 1.3 + z0 * 0.8, ph = ((z0 * 7919) % 1) * 6.28;
    for (let i = 0; i < n; i++) { const u = i / Math.max(1, n - 1), e = Math.sin(Math.PI * u) ** 2, o = e * u * A * Math.sin(u * fz * 2 * Math.PI + ph); // obwiednia sin² — na końcu toru bez odchyłki i bez bocznej prędkości (piłka trafia tam, gdzie chce silnik)
      pts[i * 3] += ox * o; pts[i * 3 + 2] += oz * o; pts[i * 3 + 1] = Math.max(R_PILKI, pts[i * 3 + 1] + e * u * A * 0.4 * Math.sin(u * fz * 3 * Math.PI + ph * 1.7)); } // łatka 1.11.1: nigdy pod murawą
  }
  return { tor: new Float32Array(pts), n: pts.length / 3, T, vKon: kon.v.clone(), wStart: w0 };
}
/** Pozycja na torze w chwili t (interpolacja). */
export function naTorze(z: Zagranie, t: number, out: THREE.Vector3) {
  const x = Math.max(0, Math.min(z.n - 1, (t / DT) - 1)), i = Math.floor(x), j = Math.min(z.n - 1, i + 1), u = x - i;
  return out.set(z.tor[i * 3] + (z.tor[j * 3] - z.tor[i * 3]) * u, z.tor[i * 3 + 1] + (z.tor[j * 3 + 1] - z.tor[i * 3 + 1]) * u, z.tor[i * 3 + 2] + (z.tor[j * 3 + 2] - z.tor[i * 3 + 2]) * u);
}

/** Rykoszet od ciała zawodnika (łatka 1.11.1): odbicie składowej normalnej (normalna pozioma n od zawodnika do piłki)
 *  ze sprężystością ciała ~0,3, tarcie styczne, odchylenie ±`rozrzut` rad (z klucza — deterministycznie). Zwraca nową prędkość. */
export function rykoszet(v: { x: number; y: number; z: number }, nx: number, nz: number, jitter = 0.5, e = 0.32, rozrzut = 0.35) {
  const nl = Math.hypot(nx, nz) || 1; nx /= nl; nz /= nl;
  const vn = v.x * nx + v.z * nz;
  let x = v.x, z = v.z, y = v.y;
  if (vn < 0) { x -= (1 + e) * vn * nx; z -= (1 + e) * vn * nz; }
  const tx = x - (x * nx + z * nz) * nx, tz = z - (x * nx + z * nz) * nz; x -= tx * 0.25; z -= tz * 0.25; // tarcie styczne (koszulka, noga)
  const a = (jitter - 0.5) * 2 * rozrzut, c = Math.cos(a), s = Math.sin(a);
  return { x: x * c - z * s, y: Math.abs(y) * 0.5 + Math.hypot(x, z) * 0.12 * jitter, z: x * s + z * c };
}

/** Wolna piłka (po strzale, odbiciu, obronie): świat cannon-es z murawą, słupkami, poprzeczkami i siatkami obu bramek. */
/** Kształt siatki bramki z `bramka.userData.siatka` (siatkaBramki.ts / engine/osrodek/siatki): sposób napięcia i głębokość u góry / u dołu (m). */
export interface KsztaltSiatki { napiecie?: string; glebGora?: number; glebDol?: number }
/** Zachowanie siatki wg napięcia: odbicie i tarcie piłki oraz siła wybrzuszenia (1 = dawny box). Luźny worek „chmurka” gasi piłkę i faluje najmocniej. */
export const NAPIECIE_SIATKI: Record<string, { odbicie: number; tarcie: number; wybrzuszenie: number; /** część prędkości, którą siatka zabiera przy kontakcie */ pochlania: number }> = {
  box: { odbicie: 0.1, tarcie: 0.85, wybrzuszenie: 1, pochlania: 0.65 },
  trapez: { odbicie: 0.07, tarcie: 0.88, wybrzuszenie: 1.2, pochlania: 0.7 },
  szpilki: { odbicie: 0.05, tarcie: 0.9, wybrzuszenie: 1.35, pochlania: 0.72 },
  chmurka: { odbicie: 0.02, tarcie: 0.95, wybrzuszenie: 1.8, pochlania: 0.85 },
};
export const napiecieSiatki = (k?: KsztaltSiatki) => NAPIECIE_SIATKI[k?.napiecie ?? "box"] ?? NAPIECIE_SIATKI.box;

export class WolnaPilka {
  swiat: CANNON.World; cialo: CANNON.Body; aktywna = false; private akum = 0;
  /** łatka 1.8: kontakt wolnej piłki (dźwięk, komentarz): powierzchnia, pozycja, prędkość [m/s] */ onKontakt?: (p: Powierzchnia3D, x: number, y: number, z: number, v: number) => void;
  /** łatka 1.11.1: rykoszety od zawodników — scena wpisuje co klatkę pozycje (x, z) postaci na boisku (n par) */ zawodnicy?: { n: number; xz: Float32Array };
  /** łatka 1.11.1: rykoszet od zawodnika: indeks w `zawodnicy`, prędkość przed [m/s] */ onRykoszet?: (i: number, v: number) => void;
  private rykT = 0; private rykN = 0;
  private DL: number; private mPilka: CANNON.Material; private siatkiCial: Record<number, CANNON.Body[]> = { [-1]: [], [1]: [] }; private mSiatek = new Map<string, CANNON.Material>();
  /** siatka „trzyma” piłkę: po kontakcie z siatką prędkość gaszona (wg napięcia), w bramce piłka nie wytacza się z powrotem */ private wSiatce = 0; private pochlonieta = 0; private pochlOst = 0; private pochlNap = new Map<CANNON.Material, number>();
  constructor(DL: number, warunki: WarunkiMurawy) {
    const f = parametryMurawy(warunki); this.DL = DL;
    this.swiat = new CANNON.World({ gravity: new CANNON.Vec3(0, -G, 0) });
    this.swiat.allowSleep = true;
    const mPilka = new CANNON.Material("pilka"), mMurawa = new CANNON.Material("murawa"), mSlupek = new CANNON.Material("slupek"), mSiatka = new CANNON.Material("siatka");
    this.mPilka = mPilka; this.mSiatek.set("", mSiatka);
    this.swiat.addContactMaterial(new CANNON.ContactMaterial(mPilka, mMurawa, { friction: 0.35 + f.toczenie, restitution: f.odbicie }));
    this.swiat.addContactMaterial(new CANNON.ContactMaterial(mPilka, mSlupek, { friction: 0.1, restitution: 0.72 }));
    this.swiat.addContactMaterial(new CANNON.ContactMaterial(mPilka, mSiatka, { friction: 0.9, restitution: 0.05 }));
    const ziemia = new CANNON.Body({ mass: 0, material: mMurawa, shape: new CANNON.Plane() }); ziemia.quaternion.setFromEuler(-Math.PI / 2, 0, 0); this.swiat.addBody(ziemia);
    // bramki: słupki (r 0,06), poprzeczka, siatka (tył, boki, dach) — szer. 7,32 m, wys. 2,44 m, głęb. 2 m
    for (const sx of [-1, 1]) {
      const x0 = sx * DL / 2;
      for (const z of [-3.66, 3.66]) { const s = new CANNON.Body({ mass: 0, material: mSlupek, shape: new CANNON.Cylinder(0.06, 0.06, 2.44, 10) }); s.position.set(x0, 1.22, z); this.swiat.addBody(s); }
      const pop = new CANNON.Body({ mass: 0, material: mSlupek, shape: new CANNON.Cylinder(0.06, 0.06, 7.32, 10) }); pop.quaternion.setFromEuler(Math.PI / 2, 0, 0); pop.position.set(x0, 2.44, 0); this.swiat.addBody(pop);
      const sciana = (hx: number, hy: number, hz: number, x: number, y: number, z: number) => { const b = new CANNON.Body({ mass: 0, material: mSiatka, shape: new CANNON.Box(new CANNON.Vec3(hx, hy, hz)) }); b.position.set(x, y, z); this.swiat.addBody(b); this.siatkiCial[sx].push(b); };
      sciana(0.05, 1.3, 3.8, x0 + sx * 2.05, 1.3, 0); // tył siatki
      sciana(1.0, 1.3, 0.05, x0 + sx * 1.0, 1.3, -3.72); sciana(1.0, 1.3, 0.05, x0 + sx * 1.0, 1.3, 3.72); // boki
      sciana(1.0, 0.05, 3.8, x0 + sx * 1.0, 2.5, 0); // dach
    }
    this.cialo = new CANNON.Body({ mass: 0.43, material: mPilka, shape: new CANNON.Sphere(R_PILKI), linearDamping: 0.08, angularDamping: 0.25 });
    this.cialo.allowSleep = true; this.cialo.sleepSpeedLimit = 0.05;
    this.pochlNap.set(mSiatka, NAPIECIE_SIATKI.box.pochlania);
    // łatka 1.11.1: domyślnie GRUBE ścianki siatki także bez kształtu ze sceny (cienki box 10 cm przepuszczał mocne strzały i spadające piłki)
    this.ustawSiatke(-1, {}); this.ustawSiatke(1, {});
    this.cialo.addEventListener("collide", (e: { body: CANNON.Body }) => { const pc = e.body.material ? this.pochlNap.get(e.body.material) : undefined; if (pc !== undefined) { this.pochlonieta = Math.max(this.pochlonieta, pc); this.pochlOst = pc; this.wSiatce = 1.2; }
      // łatka 1.8: kontakt dla dźwięku i komentarza (słupek / poprzeczka / siatka / murawa) — tylko odczyt, fizyka bez zmian
      if (this.onKontakt) { const mat = e.body.material, v = this.cialo.velocity.length(), p = this.cialo.position;
        const rodz: Powierzchnia3D | null = mat === mSlupek ? (p.y > 2.2 ? "poprzeczka" : "slupek") : mat === mMurawa ? "murawa" : pc !== undefined ? "siatka" : null;
        if (rodz) try { this.onKontakt(rodz, p.x, p.y, p.z, v); } catch { /* */ } } });
  }
  /** Siatka bramki po stronie `strona` (−1 lewa, 1 prawa) wg kształtu ze sceny: tył skośny od głębokości u góry do głębokości u dołu,
   *  dach i boki tej głębokości; odbicie/tarcie wg napięcia (napięta odbija trochę, luźny worek gasi piłkę). Brak kształtu = dawny box 2 m. */
  ustawSiatke(strona: -1 | 1, k: KsztaltSiatki) {
    const nap = k.napiecie ?? "box", par = napiecieSiatki(k), luz = nap === "chmurka" ? 0.25 : 0; // worek: piłka wchodzi głębiej
    const Dg = Math.max(0.8, Math.min(3.5, k.glebGora ?? 2)) + luz, Dd = Math.max(0.8, Math.min(3.5, k.glebDol ?? 2)) + luz;
    let mat = this.mSiatek.get(nap);
    if (!mat) { mat = new CANNON.Material("siatka_" + nap); this.mSiatek.set(nap, mat); this.pochlNap.set(mat, par.pochlania); this.swiat.addContactMaterial(new CANNON.ContactMaterial(this.mPilka, mat, { friction: par.tarcie, restitution: par.odbicie })); }
    for (const b of this.siatkiCial[strona]) this.swiat.removeBody(b);
    const nowe: CANNON.Body[] = [], x0 = strona * this.DL / 2, H = 2.44, D = Math.max(Dg, Dd);
    const dodaj = (hx: number, hy: number, hz: number, x: number, y: number, z: number, rotZ = 0) => { const b = new CANNON.Body({ mass: 0, material: mat, shape: new CANNON.Box(new CANNON.Vec3(hx, hy, hz)) }); b.position.set(x, y, z); if (rotZ) b.quaternion.setFromEuler(0, 0, rotZ); this.swiat.addBody(b); nowe.push(b); };
    // ścianki GRUBE (T = 0,3 m) na zewnątrz: wewnętrzna powierzchnia tam, gdzie siatka; strzał 35–45 m/s nie przelatuje przez nie
    // między krokami fizyki (dawne 10 cm przepuszczały mocne strzały w górne rogi — piłka uciekała za bramkę)
    const T = 0.3, L = Math.hypot(H, Dd - Dg), kat = Math.atan2(-strona * (Dg - Dd), H), nx = Math.cos(kat); // tył: od (Dg, H) do (Dd, 0)
    dodaj(T, L / 2 + 0.3, 3.67 + T, x0 + strona * ((Dg + Dd) / 2 + T / Math.max(0.5, nx)), H / 2, 0, kat);
    // boki: od tyłu słupka (łatka 1.11.1: wcześniej wystawały 30 cm przed linię bramkową — piłka obok słupka odbijała się od „ściany” siatki)
    const bx0 = 0.07, bhx = (D + T - bx0) / 2;
    dodaj(bhx, 1.3 + T, T, x0 + strona * (bx0 + bhx), 1.3, -(3.67 + T)); dodaj(bhx, 1.3 + T, T, x0 + strona * (bx0 + bhx), 1.3, 3.67 + T);
    dodaj(Dg / 2, 0.12, 3.67 + T, x0 + strona * (Dg / 2 + 0.12), 2.45 + 0.12, 0); // dach: płyta 24 cm za poprzeczką (łatka 1.11.1: grubszy dach wystawał przed linię i nad poprzeczkę — piłka nad bramką odbijała się od „ściany”)
    this.siatkiCial[strona] = nowe;
  }
  /** Uwolnienie piłki z pozycją i prędkością (oraz rotacją). */
  wypusc(p: THREE.Vector3, v: THREE.Vector3, w?: THREE.Vector3) {
    if (!this.aktywna) { this.swiat.addBody(this.cialo); this.aktywna = true; }
    this.cialo.position.set(p.x, Math.max(R_PILKI, p.y), p.z); this.cialo.velocity.set(v.x, v.y, v.z);
    this.cialo.angularVelocity.set(w?.x ?? 0, w?.y ?? 0, w?.z ?? 0); this.cialo.wakeUp(); this.akum = 0; this.wSiatce = 0; this.pochlonieta = 0; this.pochlOst = 0; this.rykT = 0.2; this.rykN = 0; // tuż po uwolnieniu bez rykoszetu od kopiącego/bramkarza
  }
  zatrzymaj() { if (this.aktywna) { this.swiat.removeBody(this.cialo); this.aktywna = false; } }
  /** Krok symulacji (stały krok 1/120 s); zwraca pozycję i kwaternion do sceny. */
  krok(dt: number, pos: THREE.Vector3, quat: THREE.Quaternion) {
    if (!this.aktywna) return;
    this.akum = Math.min(0.1, this.akum + dt);
    while (this.akum >= DT) {
      // łatka 1.11.1: szybka piłka — podkroki (słupek r 6 cm + piłka 20 cm: przy 30 m/s krok 1/120 s to 25 cm — piłka „przeskakiwała” słupek)
      const vv = this.cialo.velocity.length(), nk = vv > 24 ? 4 : vv > 12 ? 2 : 1;
      for (let k = 0; k < nk; k++) this.swiat.step(DT / nk);
      this.akum -= DT;
      const v = this.cialo.velocity, p = this.cialo.position;
      this.rykT -= DT;
      if (this.zawodnicy && this.rykT <= 0 && p.y < 1.9 && v.lengthSquared() > 4) { // rykoszet od ciała (walec r 0,3 m + piłka)
        const zz = this.zawodnicy, RR = 0.3 + R_PILKI;
        for (let i = 0; i < zz.n; i++) { const dx = p.x - zz.xz[i * 2], dz = p.z - zz.xz[i * 2 + 1], dd = dx * dx + dz * dz;
          if (dd < RR * RR && dx * v.x + dz * v.z < 0) { const sp0 = v.length(), r = rykoszet(v, dx, dz, ((this.rykN++ * 0.6180339) % 1));
            v.set(r.x, r.y, r.z); const l = Math.sqrt(dd) || 1; p.x = zz.xz[i * 2] + (dx / l) * RR; p.z = zz.xz[i * 2 + 1] + (dz / l) * RR; this.rykT = 0.25;
            try { this.onRykoszet?.(i, sp0); } catch { /* */ } break; } }
      }
      if (this.pochlonieta > 0) { const k = 1 - this.pochlonieta; v.x *= k; v.z *= k; if (v.y > 0) v.y *= k; this.pochlonieta = 0; } // siatka przejmuje energię strzału
      if (this.wSiatce > 0) { this.wSiatce -= DT; // piłka w siatce: oczka ciągną ją i hamują (nie wytacza się z bramki)
        if (this.wSiatce > 1.05 && v.x * p.x < 0) v.x *= 1 - this.pochlOst * 0.5; // tuż po kontakcie siatka nie „wystrzeliwuje” piłki z powrotem (korekta penetracji)
        if (Math.abs(p.x) > this.DL / 2 - 0.1 && Math.abs(p.z) < 3.75 && p.y < 2.5) { const t = Math.exp(-6 * DT); v.x *= t; v.z *= t; this.cialo.angularVelocity.scale(t, this.cialo.angularVelocity); } }
    }
    const p = this.cialo.position, q = this.cialo.quaternion;
    if (p.y < R_PILKI) { p.y = R_PILKI; if (this.cialo.velocity.y < 0) this.cialo.velocity.y = 0; } // łatka 1.11.1: miękki kontakt cannon-es nie wciska piłki w murawę
    pos.set(p.x, p.y, p.z); quat.set(q.x, q.y, q.z, q.w);
  }
  predkosc(out: THREE.Vector3) { const v = this.cialo.velocity; return out.set(v.x, v.y, v.z); }
}
