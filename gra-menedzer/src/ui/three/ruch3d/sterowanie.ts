// SILNIK RUCHU 1.7 — sterowanie zawodnikiem między celem z symulacji a postacią 3D (czysty moduł, bez three.js).
// Symulacja meczu podaje tylko punkt docelowy (ustawienie w bloku, dobieg do piłki, krycie). Dawniej postać „jechała” do celu
// z prędkością proporcjonalną do odległości (wieczne pełzanie 0,2–0,5 m/s przy każdym przesunięciu bloku — stopy ślizgały się
// w pozie stania), obracała się wykładniczo w miejscu bez kroków (obrót „kartonu” za piłką) i przełączała tryb patrzenia
// (na piłkę / w kierunku biegu) na jednym progu prędkości. Tu:
//  • ruszanie i zatrzymanie z histerezą (strefa martwa: drobne korekty celu nie wprawiają w ruch, zatrzymanie jest zdecydowane);
//  • profil hamowania „dojazdowego” v = √(2·a·d) — zawodnik dobiega i staje, zamiast pełznąć wykładniczo;
//  • przyspieszenie malejące z prędkością (start szybki, rozpędzanie do sprintu dłuższe), osobne hamowanie, ograniczone
//    przyspieszenie dośrodkowe (zakręt po łuku o promieniu zależnym od prędkości — sprinter nie skręca w miejscu);
//  • obrót ciała sprężyną krytycznie tłumioną z limitem prędkości kątowej zależnym od prędkości biegu;
//  • tryb ciała z histerezą: przodem do kierunku biegu / przodem do piłki (bieg tyłem, krok dostawny) — bez migotania.
// Wynik: nowa prędkość, kąt ciała, prędkość kątowa i lokalny kierunek ruchu (przód/bok) dla mieszania lokomocji.

export interface StanRuchu {
  vx: number; vz: number; /** kąt ciała (rad, jak rotation.y: 0 = +Z) */ kat: number; om: number;
  /** w ruchu (histereza strefy martwej) */ ruch: boolean; /** 1 = ciało zwrócone do celu patrzenia (bieg tyłem/bokiem), 0 = w kierunku biegu */ patrzy: number;
}
export const nowyStanRuchu = (kat = 0): StanRuchu => ({ vx: 0, vz: 0, kat, om: 0, ruch: false, patrzy: 1 });

export interface OpcjeRuchu {
  /** maks. prędkość [m/s] */ vmax: number;
  /** kąt, w który zawodnik chce patrzeć, gdy stoi lub cofa się (zwykle na piłkę) */ patrz: number;
  /** wolno biec tyłem / bokiem przodem do piłki (obrońca cofający się, zawodnik przesuwający się w bloku) */ tylem?: boolean;
  /** bezwładność z masy (sylwetka3d: 1 = typowa, > 1 ciężsi wolniej ruszają i hamują) */ bezwl?: number;
  /** wolne tempo (koniec meczu, karne) — mnożnik prędkości */ wolno?: number;
  /** strefa martwa [m]: start ruchu powyżej, zatrzymanie poniżej `stop` */ start?: number; stop?: number;
  /** trwa akcja z nogą na piłce (strzał, podanie, przyjęcie, główka): klip stoi w miejscu albo robi krok — ciało zwalnia do
   *  tej prędkości ostrym hamowaniem (noga postawna), zamiast sunąć w pełnym biegu pod stojącym klipem („łyżwy”) */ akcja?: number;
}

const zawin = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const A_HAM = 6.5, A_START = 5.2, A_BOK = 7.5;

/** Jeden krok sterowania. `dx, dz` — wektor do celu; `dt` — krok czasu gry (0 = pauza: tylko obrót i wygaszanie).
 *  Zwraca przesunięcie w tym kroku (do dodania do pozycji postaci). */
export function krokRuchu(s: StanRuchu, dx: number, dz: number, dt: number, o: OpcjeRuchu, wyj = { x: 0, z: 0 }) {
  const dist = Math.hypot(dx, dz), bz = o.bezwl ?? 1, start = o.start ?? 0.55, stop = o.stop ?? 0.12;
  let sp = Math.hypot(s.vx, s.vz);
  wyj.x = wyj.z = 0;
  if (dt > 0) {
    // strefa martwa z histerezą: stojący rusza dopiero przy wyraźnym przesunięciu celu, biegnący staje blisko celu
    if (!s.ruch && dist > start) s.ruch = true;
    else if (s.ruch && dist < stop && sp < 0.45) s.ruch = false;
    // prędkość docelowa: profil dojazdu (stała droga hamowania), nie liniowa w odległości — bez wiecznego pełzania
    const vDoj = Math.sqrt(2 * (A_HAM * 0.55) * Math.max(0, dist - stop * 0.5));
    const vCel = s.ruch ? Math.min(o.vmax * (o.wolno ?? 1), vDoj, o.akcja ?? 99) : 0;
    const cx = dist > 1e-4 ? (dx / dist) * vCel : 0, cz = dist > 1e-4 ? (dz / dist) * vCel : 0;
    // rozkład zmiany prędkości: wzdłuż obecnego kierunku (przyspieszenie / hamowanie) i w poprzek (zakręt)
    let ex = cx - s.vx, ez = cz - s.vz;
    if (sp > 0.3) {
      const ux = s.vx / sp, uz = s.vz / sp, wzd = ex * ux + ez * uz;
      let pop = -ex * uz + ez * ux; // składowa poprzeczna (dodatnia w lewo od kierunku biegu)
      const aWzd = wzd > 0 ? A_START * Math.max(0.28, 1 - sp / Math.max(4, o.vmax * 1.08)) / bz : (o.akcja != null && sp > o.akcja ? 14 : A_HAM) / Math.sqrt(bz);
      const wzdL = Math.max(-aWzd * dt, Math.min(aWzd * dt, wzd));
      // zakręt: przyspieszenie dośrodkowe ograniczone (szybciej = szerszy łuk); przy zawróceniu najpierw hamuje
      const aBok = A_BOK / bz * (wzd < -sp * 0.5 ? 0.6 : 1);
      pop = Math.max(-aBok * dt, Math.min(aBok * dt, pop));
      ex = ux * wzdL - uz * pop; ez = uz * wzdL + ux * pop;
    } else {
      const l = Math.hypot(ex, ez), lim = (A_START / bz) * dt;
      if (l > lim) { ex *= lim / l; ez *= lim / l; }
    }
    s.vx += ex; s.vz += ez; sp = Math.hypot(s.vx, s.vz);
    if (sp < 0.03 && !s.ruch) { s.vx = s.vz = 0; sp = 0; }
    // przesunięcie: nie dalej niż do celu (bez przeskakiwania i drgań wokół punktu)
    const krok = Math.min(dist + 0.02, sp * dt);
    if (sp > 1e-4) { wyj.x = (s.vx / sp) * krok; wyj.z = (s.vz / sp) * krok; }
  }
  return wyj;
}

/** Kąt ciała: w biegu w kierunku ruchu, w staniu i przy cofaniu — na piłkę (z histerezą trybu). `dtR` — czas rzeczywisty sceny
 *  (obrót trwa także w pauzie gry). Zwraca prędkość kątową [rad/s] (do kroków w miejscu i pochylenia w łuku). */
export function obrotCiala(s: StanRuchu, dtR: number, o: OpcjeRuchu) {
  if (dtR <= 0) return s.om;
  const sp = Math.hypot(s.vx, s.vz), kRuch = Math.atan2(s.vx, s.vz);
  const roz = Math.abs(zawin(kRuch - o.patrz));
  // tryb: biegnący szybko — przodem do biegu; wolno i „pod prąd” względem piłki — przodem do piłki (tyłem / bokiem)
  let celP: number;
  if (sp < 0.9) celP = 1;
  else if (o.tylem && sp < 4.4 && roz > 1.75) celP = 1;
  else if (o.tylem && sp < 3.2 && roz > 1.05) celP = s.patrzy > 0.5 ? 1 : roz > 1.35 ? 1 : 0; // krok dostawny (histereza)
  else if (sp > 1.6 || roz < 0.6) celP = 0;
  else celP = s.patrzy > 0.5 ? 1 : 0; // pas przejściowy — zostaje poprzedni tryb
  s.patrzy += (celP - s.patrzy) * (1 - Math.exp(-dtR * 5));
  // cel: mieszanie kątów (najkrótszą drogą)
  const cel = kRuch + zawin(o.patrz - kRuch) * s.patrzy;
  // sprężyna krytycznie tłumiona + limit prędkości kątowej (stojący obraca się szybko drobnymi krokami, sprinter — łukiem)
  const err = zawin(cel - s.kat), k = 70, c = 2 * Math.sqrt(k);
  s.om += (k * err - c * s.om) * Math.min(dtR, 0.05);
  const omMax = 7.5 - Math.min(1, sp / 8) * 4.3;
  s.om = Math.max(-omMax, Math.min(omMax, s.om));
  s.kat = zawin(s.kat + s.om * dtR);
  if (Math.abs(err) < 0.004 && Math.abs(s.om) < 0.05) { s.kat = zawin(cel); s.om = 0; }
  return s.om;
}

/** Lokalny kierunek ruchu względem ciała: przod = cos, bok = sin (+ w lewo postaci, jak oś +X modelu). */
export function kierunekLokalny(s: StanRuchu) {
  const sp = Math.hypot(s.vx, s.vz); if (sp < 1e-3) return { przod: 1, bok: 0, v: 0 };
  const c = Math.cos(s.kat), sn = Math.sin(s.kat);
  return { przod: (s.vx * sn + s.vz * c) / sp, bok: (s.vx * c - s.vz * sn) / sp, v: sp };
}
