// STEROWANIE PALCEM NA PLAŻY — te same przyciski, prostszy zestaw i własne zasady: na nierównym piasku gra się w powietrzu. Podanie na kilka metrów idzie dołem, dalsze
// samo leci na klatkę; „górą” — na głowę albo pod przewrotkę. STRZAŁ do lecącej piłki: tyłem do bramki przewrotka, przodem wolej; do leżącej — z piasku.
// ZWÓD bez gałki podbija piłkę do góry (potem wolej). Obrona: PRESSING i WŚLIZG jak w hali. Wolny bije sfaulowany, bez muru. Bramkarz rzuca, gdzie pokazuje gałka.
import { CZAS_WYJSCIA, podwoj, doWykonawcy, gotowyDoWznowienia } from "../polecenia";
import { obrocKu } from "../../../../../src/ui/mecz3d/rdzen/ciala";
import { BY, BZ, H, HX, HZ, kl, lin, rampa, znak, type P2, type Strona } from "../model";
import { tempoGalki, type Polecenie, type Wejscie } from "../wejscie";
import type { Plan, Zaw } from "../stan";
import type { GraPlazy } from "./gra";
import { chwilaKopu, jakiPodStrzal } from "../../ruch/dojazd";
import { klad, naWysokosci, podnies, wslizg, zwod } from "./mechanika";
import { doPilki, naciska, podania } from "./si";
import { wolaZwodu } from "../wolaZwodu";

/** Najdalsze podanie po piasku [m] — dalej piłka hamuje na nierównościach, więc leci. */
const DOLEM = 5.5;
function wybierz(g: GraPlazy, z: Zaw | null): Zaw | null {
  const sd = g.czl!, D = g.dr[sd], o = g.wl, bx = g.b.p[0], bz = g.b.p[2], br = g.trzyma; if (br?.br && br.sd === sd && !g.tylko) return br; /* piłka w rękach naszego bramkarza: to nim rzucasz, więc pierścień i nazwisko są przy nim (jak na dużym boisku); po wyrzucie przechodzą na odbiorcę */ if (!z || z.poza || (z.br && o !== z)) z = g.najblizszy(bx, bz, sd, null, false).z; if (!z || g.tylko) return z;
  if (o && o.sd === sd && o !== z && !o.br) return o; if (!o && g.adresat?.sd === sd && !g.adresat.br && g.adresat !== z && g.nrZmiany !== g.nrDotk) { g.nrZmiany = g.nrDotk; return g.adresat; }
  if (g.posiada !== sd && g.t - g.tZmiany > 1 && !z.a) { const n = D.press; if (n && n !== z && !n.br && g.odl(z, bx, bz) > Math.max(5, g.odl(n, bx, bz) * 1.9)) { g.tZmiany = g.t; return n; } } return z;
}
/** Zamiar wobec lecącej piłki: z przycisku (strzał czeka w buforze) albo spokojne przyjęcie. */
function zamiar(g: GraPlazy, z: Zaw) { const b = g.bufor?.akcja.b, k = g.dr[z.sd].kier, nr = g.nrDotk; if (b === "strzal" || b === "technicznie") { const tylem = z.c.h[0] * k < 0.25, wysoko = !!naWysokosci(g, 1.5); z.zam = wysoko && tylem ? { nr, co: "przewrotka", y: 1.5 } : wysoko && H(HX * k - g.b.p[0], g.b.p[2]) < 6.5 ? { nr, co: "glowa", y: Math.min(z.wzrost / 100 + 0.1, 1.98) } : { nr, co: "wolej", y: 0.68 }; } else if (z.zam?.nr !== nr) z.zam = { nr, co: "przyjecie", y: 0.95 }; }
export function krokGracza(g: GraPlazy, we: Wejscie, dt: number) {
  const D = g.dr[g.czl!], m = H(we.x, we.z), o = g.wl, z = (g.ster = wybierz(g, g.ster)); if (!z) return; const c = z.c, w = g.faza === "wznowienie" ? g.wzn : null;
  if (g.wzn?.typ === "karny" && g.wzn.sd !== g.czl && (g.faza === "wznowienie" || g.t - g.tKop < 0.12)) { if (Math.abs(we.z) > 0.35) g.wyborBr = we.z > 0 ? 1 : -1; if (g.faza === "wznowienie") return; } // karny rywala: gałką wybierasz stronę rzutu bramkarza
  if (g.seria && g.faza === "gra") { if (!z.a) g.wSerii(z); return; } // Przepis 10.3: w serii reszta drużyny zostaje na miejscu
  if (w?.kto === z && !w.rozb) { const strz = w.typ === "karny" || w.typ === "wolny", x = strz ? HX * D.kier - c.p[0] : we.x, y = strz ? we.z * BZ - c.p[1] : we.z, n = H(x, y); if (strz || m > 0.2) obrocKu(c, x / n, y / n, kl(7 * dt, 0, 1)); w.cel = m > 0.2 ? [we.x, we.z] : [0, 0]; }
  if (g.faza === "gra" && z.stun <= 0 && (!z.a || z.a.r === "zwod") && g.trzyma !== z) {
    g.reczny = true; const leci = !o && !g.trzyma, moja = leci && (g.adresat === z || (g.adresat?.sd !== z.sd && D.press === z)), gora = g.b.p[1] > 0.7 || g.b.v[1] > 1.5;
    if (we.odbior && o && o.sd !== z.sd) { naciska(g, D, z, o, true); c.cel = [c.cel[0] + we.x * 0.7, c.cel[1] + we.z * 0.7]; }
    else if (moja && (m < 0.15 || we.odbior || gora)) { if (gora) zamiar(g, z); const byl = z.a, b = g.bufor; doPilki(g, z, g.adresat === z); const a = z.a as Zaw["a"]; if (a && a !== byl && a.r === "kop" && a.plan) { if (b) celuj(g, a.plan, z, b.akcja, we); g.bufor = null; } } // do górnej piłki biegnie sam: liczy się czas i wysokość
    else if (m < 0.15) { c.celV = 0; c.cel = [c.p[0], c.p[1]]; z.pil = 0.5; if (o !== z) g.patrz(z, 4 * dt); }
    else { let x = we.x / m, y = we.z / m; if (moja) { const px = z.prz.x - c.p[0], pz = z.prz.z - c.p[1], n = H(px, pz) || 1; if (px * x + pz * y > -0.2 * n) { x = x * 0.3 + (px / n) * 0.7; y = y * 0.3 + (pz / n) * 0.7; } } g.idz(z, c.p[0] + x * 6, c.p[1] + y * 6, c.vMax * (we.sprint ? 1 : tempoGalki(m)) * (o === z ? (z.niesie ? 0.6 : 0.9) : 1), 1); }
  }
  if (g.trzyma === z && z.br && !z.a && m > 0.2) { c.celV = 0; obrocKu(c, we.x / m, we.z / m, kl(6 * dt, 0, 1)); } // celuje: staje i obraca się tam, gdzie pokazuje gałka
  for (const p of we.polecenia) polecenie(g, z, p, we);
  const b = g.bufor; if (b && g.t > b.do) g.bufor = null; else if (b && gotowyDoWznowienia(g, g.ster)) { g.bufor = null; zagraj(g, g.ster!, b.akcja, we, false); } else if (b && g.wl === z && !z.a) { g.bufor = null; zagraj(g, z, b.akcja, we, z.trzymaOd < 0.12); } else if (b && g.adresat === z && !z.a && !g.wl && !g.trzyma && g.faza === "gra" && !(z.zam?.nr === g.nrDotk && z.zam.co !== "przyjecie")) { /* z pierwszej piłki: zamach zaczyna się, zanim piłka dojdzie */ const s = g.spotkanie(z); if (s.t < 0.6 && s.d < 1.3) { const pl = planGracza(g, z, b.akcja, we), K = pl && chwilaKopu(g, z, "plaza", [pl.cel[0], pl.cel[2]], { od: 0.16, do: 0.36 }); if (pl && K) { g.bufor = null; z.zongl = null; g.kopnij(z, { ...pl, zPierwszej: true, noga: K.noga, wolej: K.p[1] > 0.34 }, K.za); } } }
}
/** Strzał z powietrza: kierunek i wysokość z gałki i paska, reszta (chwila i miejsce uderzenia) z lotu piłki. */
function celuj(g: GraPlazy, pl: Plan, z: Zaw, p: Polecenie, we: Pick<Wejscie, "x" | "z">) { const q = planGracza(g, z, p, we); if (q && q.typ === "strzal") { pl.cel = [...q.cel]; pl.sila = kl(pl.sila * 0.4 + q.sila * 0.6, 0.3, 1); } }
/** „Podaj!” (kariera: gracz prowadzi jednego zawodnika): podnosi rękę i woła, a kolega z piłką gra do niego, jeśli widzi drogę. Przycisk mówi, jak: po ziemi, górą albo na wolne pole. */
function wolaPodaj(g: GraPlazy, o: Zaw, z: Zaw, p: Polecenie): void {
  g.zd.push({ r: "wola", kto: z }); if (o.a && o.a.r !== "zwod" && o.a.r !== "przyjecie") return; const gora = p.b === "gora" || p.b === "prostopadleGora", wolne = p.b.startsWith("prostopadle"), L = podania(g, o, g.presja(o)).filter((q) => q.plan.odbiorca === z.id).map((q) => ({ q, w: q.p + (gora && q.plan.typ === "gora" ? 0.3 : 0) + (wolne && q.plan.typ === "prostopadle" ? 0.3 : 0) })).sort((a, b) => b.w - a.w)[0]; if (!L || L.q.p < 0.3) return; if (o.a) o.a = null; o.tDec = 0.3; g.kopnij(o, { ...L.q.plan, p: L.q.p });
}
function polecenie(g: GraPlazy, z0: Zaw, p: Polecenie, we: Wejscie) {
  const z = doWykonawcy(g, z0, p); if (!z) return;
  const o = g.wl, br = g.bramkarz(z.sd), m = H(we.x, we.z); if (p.b === "zmiana") return zmien(g, z); if (p.b === "podwojenie") return void podwoj(g, z); if (p.b === "wyjscie") { g.wyjscieDo[z.sd] = g.t + CZAS_WYJSCIA; return; } if (g.tylko && g.faza === "gra" && !g.trzyma && o && o !== z && o.sd === z.sd && /^(podanie|gora|prostopadle|prostopadleGora)$/.test(p.b)) return wolaPodaj(g, o, z, p);
  if (p.b === "zwod") { if (o !== z) return; if (m < 0.2 && !p.palec && !z.niesie && g.b.p[1] < 0.35) return podnies(g, z); const w = wolaZwodu(z, p, we, () => g.los.n()); zwod(g, z, w.strona, w.cofa, w.trudny, w.rodzaj); return; }
  if (p.b === "wslizg") { if (g.faza !== "gra" || (o && o.sd === z.sd)) return; const a = o?.a; if (a?.r === "kop" && !a.zrobione && a.plan && a.plan.styl !== "przewrotka") { const x = a.plan.cel[0] - g.b.p[0], y = a.plan.cel[2] - g.b.p[2], n = H(x, y) || 1, L = kl(((z.c.p[0] - g.b.p[0]) * x + (z.c.p[1] - g.b.p[2]) * y) / n + 0.2, 0.6, 3.5); klad(g, z, g.b.p[0] + (x / n) * L, g.b.p[2] + (y / n) * L); } else wslizg(g, z); return; }
  if (p.b === "oslona") { if (o === z) { const r = g.najblizszy(z.c.p[0], z.c.p[1], (1 - z.sd) as Strona, null, false).z; if (r) { const x = z.c.p[0] - r.c.p[0], y = z.c.p[1] - r.c.p[1], n = H(x, y) || 1; g.idz(z, z.c.p[0] + (x / n) * 1.5, z.c.p[1] + (y / n) * 1.5, 1.1, 1); } } return; }
  if (br && g.trzyma === br && !br.a && (g.faza === "gra" || g.wzn?.gotowy)) { const pl = planGracza(g, br, p, we); if (pl) g.kopnij(br, pl); return; }
  if (o === z && z.niesie && !z.a && g.faza === "gra" && (p.b === "strzal" || p.b === "technicznie")) { const pl = planGracza(g, z, p, we); if (pl) { /* w żonglerce: gałka do tyłu — przewrotka, w bok — nożyce, do przodu albo puszczona — wolej */ const k = g.dr[z.sd].kier, n = H(we.x, we.z), w = n > 0.35 ? (we.x * k) / n : null; z.chce = { rodzaj: w === null ? jakiPodStrzal(g, z, "plaza") : w < -0.4 ? "przewrotka" : w < 0.5 ? (z.u.tech > 68 && z.u.skocz > 60 ? "nozyceLot" : "nozyceMiejsce") : "wolejWprost", plan: pl, do: g.t + 1.3 }; } return; }
  if (o === z || (g.faza === "wznowienie" && g.wzn?.kto === z && g.wzn.gotowy)) { if (z.a?.r === "zwod") z.a = null; if (!z.a) zagraj(g, z, p, we, false); else if (z.a.r !== "kop") g.bufor = { akcja: p, do: g.t + (g.faza === "gra" ? 1.3 : 2.5) }; /* wstaje albo przyjmuje: polecenie czeka, aż skończy */ } else if (g.faza === "gra") g.bufor = { akcja: p, do: g.t + 1.3 };
}
const zagraj = (g: GraPlazy, z: Zaw, p: Polecenie, we: Wejscie, pierwsza: boolean) => { const pl = planGracza(g, z, p, we); if (!pl) return; const wPowietrzu = g.b.p[1] > 0.35; g.kopnij(z, { ...pl, ...(pierwsza ? { zPierwszej: true } : {}), ...(wPowietrzu ? { wolej: true } : {}) }); };
function adresat(g: GraPlazy, z: Zaw, ux: number, uz: number, chce: number): Zaw | null {
  const x0 = g.trzyma === z ? z.c.p[0] : g.b.p[0], z0 = g.trzyma === z ? z.c.p[1] : g.b.p[2]; let n: Zaw | null = null, bs = 1e9; for (const m of g.dr[z.sd].z) { if (m === z || m.poza || m.stun > 0.6) continue; const x = m.c.p[0] + m.c.v[0] * 0.4 - x0, y = m.c.p[1] + m.c.v[1] * 0.4 - z0, L = H(x, y); if (L < 1.8) continue; const a = Math.acos(kl((x * ux + y * uz) / L, -1, 1)); if (a > 1.2 || (m.br && (a > 0.4 || !g.mozeDoBr[z.sd]))) continue; const wolny = g.najblizszy(m.c.p[0], m.c.p[1], (1 - z.sd) as Strona).d, s = a * 6 + Math.abs(L - chce) * 0.26 - rampa(wolny, 0.6, 3.2) * 1.2; if (s < bs) { bs = s; n = m; } } return n;
}
export function planGracza(g: GraPlazy, z: Zaw, p: Polecenie, we: Pick<Wejscie, "x" | "z">): Plan | null {
  const k = g.dr[z.sd].kier, m = H(we.x, we.z), ux = m > 0.2 ? we.x / m : z.c.h[0], uz = m > 0.2 ? we.z / m : z.c.h[1], s = kl(p.sila, 0, 1), bx = g.b.p[0], bz = g.b.p[2], w = g.faza === "wznowienie" ? g.wzn : null, wPole = (x: number, y: number): P2 => [kl(x, -HX + 0.7, HX - 0.7), kl(y, -HZ + 0.7, HZ - 0.7)];
  if (z.br && g.trzyma === z) { const L = p.b === "podanie" ? 5 + 11 * s : 12 + 16 * s, q = adresat(g, z, ux, uz, L), c = q ? [q.c.p[0] + q.c.v[0] * 0.5, q.c.p[1] + q.c.v[1] * 0.5] : wPole(z.c.p[0] + ux * L, z.c.p[1] + uz * L); return { typ: "wyrzut", cel: [c[0], 1.3, c[1]], odbiorca: q?.id, sila: 0.4 + 0.3 * s }; }
  const strzal = p.b === "strzal" || p.b === "technicznie" || p.b === "podcinka", zAutu = w?.typ === "aut" || w?.typ === "rozny" || w?.typ === "srodek";
  if (strzal && !zAutu) {
    if (bx * k < -HX * 0.45 && !w) { const c = wPole(bx + ux * (12 + 10 * s), bz + uz * (12 + 10 * s)); return { typ: "wybicie", cel: [c[0], 0.4, c[1]], sila: 0.55 + 0.35 * s }; }
    const br = g.bramkarz((1 - z.sd) as Strona), tz = Math.abs(we.z) > 0.18 ? znak(we.z) * lin(BZ * 0.3, BZ * 0.88, rampa(Math.abs(we.z), 0.18, 0.8)) : (br && br.c.p[1] > bz * 0.08 ? -1 : 1) * BZ * 0.66; if (p.b === "podcinka") return { typ: "podcinka", cel: [HX * k, 1.2, tz * 0.5], sila: 0.4 };
    return { typ: "strzal", styl: "podbicie", cel: [HX * k, 0.28 + s * s * 1.3 + Math.max(0, s - 0.92) * 5, tz], sila: kl(0.28 + 0.72 * s, 0.28, 1) };
  }
  const gora = p.b === "gora" || p.b === "prostopadleGora" || strzal, przod = p.b === "prostopadle" || p.b === "prostopadleGora", chce = gora ? 5 + 16 * s : 2.5 + 14 * s, q = adresat(g, z, ux, uz, chce); let x: number, y: number; if (q) { x = q.c.p[0] + q.c.v[0] * 0.5; y = q.c.p[1] + q.c.v[1] * 0.5; if (przod) { x += k * (2 + 4 * s); y += uz * 1.5; } } else { x = bx + ux * chce; y = bz + uz * chce; } const c = wPole(x, y), L = H(c[0] - bx, c[1] - bz);
  return !gora && L < DOLEM ? { typ: "podanie", cel: [c[0], 0.11, c[1]], odbiorca: q?.id, sila: 0.4 } : { typ: "gora", cel: [c[0], gora ? 1.6 : 1.3, c[1]], odbiorca: q?.id, sila: 0.5 };
}
function zmien(g: GraPlazy, z: Zaw) { if (g.tylko || (g.wl && g.wl.sd === z.sd)) return; const [bx, , bz] = g.b.p, l = g.dr[z.sd].z.filter((q) => !q.poza && !q.br && q !== z).sort((a, b) => g.odl(a, bx, bz) - g.odl(b, bx, bz)); if (l[0]) { g.ster = l[0]; g.tZmiany = g.t; } }
