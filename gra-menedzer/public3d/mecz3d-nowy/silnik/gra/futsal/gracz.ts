// STEROWANIE PALCEM W HALI — te same przyciski co w 11 × 11, prostszy zestaw i własne zasady: na małym boisku steruje się tym, kto ma piłkę albo jest
// najbliżej akcji; bez gałki piłka stoi pod podeszwą; podanie po ziemi idzie do kolegi wskazanego gałką, „górą” — podcięta nad obroną, „prostopadłe” — w wolne
// miejsce przed kolegą; strzał: lekko wewnętrzną, mocniej podbiciem, pod naciskiem szpicem (siła = pasek, za mocno idzie nad bramkę).
// Obrona: PRESSING biegnie między rywala a bramkę i sam dziobie piłkę, WŚLIZG — blok w torze strzału albo wejście po piłkę (nieudane to faul, a szósty w połowie
// daje rzut z 10 m). Wznowienia: 4 sekundy na decyzję, potem gra zespół. Bramkarz z piłką w rękach rzuca tam, gdzie pokazuje gałka.
import { CZAS_WYJSCIA, podwoj, doWykonawcy, gotowyDoWznowienia } from "../polecenia";
import { obrocKu } from "../../../../../src/ui/mecz3d/rdzen/ciala";
import { BY, BZ, H, HX, HZ, kl, lin, rampa, znak, type P2, type Strona } from "../model";
import { tempoGalki, type Polecenie, type Wejscie } from "../wejscie";
import type { Plan, Zaw } from "../stan";
import type { GraHali } from "./gra";
import { chwilaKopu } from "../../ruch/dojazd";
import { klad, wslizg, zwod } from "./mechanika";
import { doPilki, naciska, podania, przejdzie } from "./si";
import { poParkiecie } from "./fizyka";
import { wolaZwodu } from "../wolaZwodu";
import { zacznijPodbicie } from "../../ruch/zwody";

/** Kogo prowadzi gracz: ten, kto ma albo zaraz dostanie piłkę; w obronie — najbliższy akcji (nie częściej niż co 0,9 s). */
function wybierz(g: GraHali, z: Zaw | null): Zaw | null {
  const sd = g.czl!, D = g.dr[sd], o = g.wl, bx = g.b.p[0], bz = g.b.p[2], br = g.trzyma; if (br?.br && br.sd === sd && !g.tylko) return br; /* piłka w rękach naszego bramkarza: to nim rzucasz, więc pierścień i nazwisko są przy nim (jak na dużym boisku); po wyrzucie przechodzą na odbiorcę */ if (!z || z.poza || (z.br && o !== z)) z = g.najblizszy(bx, bz, sd, null, false).z; if (!z || g.tylko) return z;
  if (o && o.sd === sd && o !== z) return o; if (!o && g.adresat?.sd === sd && !g.adresat.br && g.adresat !== z && g.nrZmiany !== g.nrDotk) { g.nrZmiany = g.nrDotk; return g.adresat; }
  if (g.posiada !== sd && g.t - g.tZmiany > 0.9 && !z.a) { const n = D.press; if (n && n !== z && !n.br && g.odl(z, bx, bz) > Math.max(4, g.odl(n, bx, bz) * 1.9)) { g.tZmiany = g.t; return n; } } return z;
}
export function krokGracza(g: GraHali, we: Wejscie, dt: number) {
  const D = g.dr[g.czl!], m = H(we.x, we.z), o = g.wl, z = (g.ster = wybierz(g, g.ster)); if (!z) return; const c = z.c, w = g.faza === "wznowienie" ? g.wzn : null;
  if (g.wzn?.typ === "karny" && g.wzn.sd !== g.czl && (g.faza === "wznowienie" || g.t - g.tKop < 0.12)) { if (Math.abs(we.z) > 0.35) g.wyborBr = we.z > 0 ? 1 : -1; if (g.faza === "wznowienie") return; } // karny rywala: gałką wybierasz stronę rzutu bramkarza
  if (g.seria && g.faza === "gra") { if (!z.a) g.wSerii(z); return; } // Przepis 10.3: w serii reszta drużyny zostaje na miejscu
  if (w?.kto === z && !w.rozb) { const karny = w.typ === "karny", x = karny ? HX * D.kier - c.p[0] : we.x, y = karny ? we.z * BZ - c.p[1] : we.z, n = H(x, y); if (karny || m > 0.2) obrocKu(c, x / n, y / n, kl(8 * dt, 0, 1)); w.cel = m > 0.2 ? [we.x, we.z] : [0, 0]; }
  if (g.faza === "gra" && z.stun <= 0 && (!z.a || z.a.r === "zwod") && g.trzyma !== z) {
    g.reczny = true; const leci = !o && !g.trzyma, moja = leci && (g.adresat === z || (g.adresat?.sd !== z.sd && D.press === z));
    if (we.odbior && o && o.sd !== z.sd) { naciska(g, D, z, o, true); c.cel = [c.cel[0] + we.x * 0.6, c.cel[1] + we.z * 0.6]; }
    else if (moja && (m < 0.15 || we.odbior)) doPilki(g, z);
    else if (m < 0.15) { c.celV = 0; c.cel = [c.p[0], c.p[1]]; z.pil = 0.6; if (o !== z) g.patrz(z, 5 * dt); } // z piłką: stoi z podeszwą na piłce
    else { let x = we.x / m, y = we.z / m; if (moja) { const px = z.prz.x - c.p[0], pz = z.prz.z - c.p[1], n = H(px, pz) || 1; if (px * x + pz * y > -0.2 * n) { x = x * 0.3 + (px / n) * 0.7; y = y * 0.3 + (pz / n) * 0.7; } } g.idz(z, c.p[0] + x * 6, c.p[1] + y * 6, c.vMax * (we.sprint ? 1 : tempoGalki(m)) * (o === z ? 0.93 : 1), 1); } // pomoc w dojściu do podania
  }
  if (g.trzyma === z && z.br && !z.a && m > 0.2) { c.celV = 0; obrocKu(c, we.x / m, we.z / m, kl(6 * dt, 0, 1)); } // celuje: staje i obraca się tam, gdzie pokazuje gałka
  for (const p of we.polecenia) polecenie(g, z, p, we);
  const b = g.bufor; if (!b) return; if (g.t > b.do) { g.bufor = null; return; } if (gotowyDoWznowienia(g, g.ster)) { g.bufor = null; zagraj(g, g.ster!, b.akcja, we, false); } else if (g.wl === z && !z.a) { g.bufor = null; zagraj(g, z, b.akcja, we, z.trzymaOd < 0.12); }
  else if (g.adresat === z && !z.a && g.faza === "gra" && g.b.p[1] < 0.75) { const s = g.spotkanie(z); if (s.t < 0.5 && s.d < 1.3) { const pl = planGracza(g, z, b.akcja, we), K = pl && chwilaKopu(g, z, "futsal", [pl.cel[0], pl.cel[2]], { od: 0.12, do: 0.3, maxY: 0.95 }); if (pl && K) { g.bufor = null; g.kopnij(z, { ...pl, zPierwszej: true, noga: K.noga, wolej: K.p[1] > 0.34 }, K.za); } } } // z pierwszej piłki: zamach zaczyna się, zanim piłka dojdzie
}
/** „Podaj!” (kariera: gracz prowadzi jednego zawodnika): podnosi rękę i woła, a kolega z piłką gra do niego, jeśli widzi drogę. Przycisk mówi, jak: po ziemi, górą albo na wolne pole. */
function wolaPodaj(g: GraHali, o: Zaw, z: Zaw, p: Polecenie): void {
  g.zd.push({ r: "wola", kto: z }); if (o.a && o.a.r !== "zwod" && o.a.r !== "przyjecie") return; const gora = p.b === "gora" || p.b === "prostopadleGora", wolne = p.b.startsWith("prostopadle"), L = podania(g, o, g.presja(o)).filter((q) => q.plan.odbiorca === z.id).map((q) => ({ q, w: q.p + (gora && q.plan.typ === "gora" ? 0.3 : 0) + (wolne && q.plan.typ === "prostopadle" ? 0.3 : 0) })).sort((a, b) => b.w - a.w)[0]; if (!L || L.q.p < 0.34) return; if (o.a) o.a = null; o.tDec = 0.3; g.kopnij(o, { ...L.q.plan, p: L.q.p });
}
function polecenie(g: GraHali, z0: Zaw, p: Polecenie, we: Wejscie) {
  const z = doWykonawcy(g, z0, p); if (!z) return;
  const o = g.wl, br = g.bramkarz(z.sd); if (p.b === "zmiana") return zmien(g, z); if (p.b === "podwojenie") return void podwoj(g, z); if (p.b === "wyjscie") { g.wyjscieDo[z.sd] = g.t + CZAS_WYJSCIA; return; } if (g.tylko && g.faza === "gra" && !g.trzyma && o && o !== z && o.sd === z.sd && /^(podanie|gora|prostopadle|prostopadleGora)$/.test(p.b)) return wolaPodaj(g, o, z, p);
  if (p.b === "zwod") { if (o === z) { const w = wolaZwodu(z, p, we, () => g.los.n()); if (w.rodzaj === "miejsce" && w.trudny && !z.niesie && g.presja(z) < 0.3 && g.b.p[1] < 0.35 && g.wolny(z)) { const a = zacznijPodbicie(g, z, "futsal", (x, y) => Math.abs(x) < HX - 0.5 && Math.abs(y) < HZ - 0.5); if (a) { z.a = a; z.dotk = z.fD = 0; return; } } zwod(g, z, w.strona, w.cofa, w.trudny, w.rodzaj); } return; }
  if (p.b === "wslizg") { if (g.faza !== "gra" || (o && o.sd === z.sd)) return; const a = o?.a; if (a?.r === "kop" && !a.zrobione && a.plan) { const x = a.plan.cel[0] - g.b.p[0], y = a.plan.cel[2] - g.b.p[2], n = H(x, y) || 1, L = kl(((z.c.p[0] - g.b.p[0]) * x + (z.c.p[1] - g.b.p[2]) * y) / n + 0.2, 0.6, 4); klad(g, z, g.b.p[0] + (x / n) * L, g.b.p[2] + (y / n) * L); } else wslizg(g, z); return; }
  if (p.b === "oslona") { if (o === z) { const r = g.najblizszy(z.c.p[0], z.c.p[1], (1 - z.sd) as Strona, null, false).z; if (r) { const x = z.c.p[0] - r.c.p[0], y = z.c.p[1] - r.c.p[1], n = H(x, y) || 1; g.idz(z, z.c.p[0] + (x / n) * 1.5, z.c.p[1] + (y / n) * 1.5, 1.4, 1); } } return; } // plecami do rywala, piłka pod podeszwą po drugiej stronie
  if (br && g.trzyma === br && !br.a && (g.faza === "gra" || g.wzn?.gotowy)) { const pl = planGracza(g, br, p, we); if (pl) g.kopnij(br, pl); return; }
  if (o === z || (g.faza === "wznowienie" && g.wzn?.kto === z && g.wzn.gotowy)) { if (z.a?.r === "zwod") z.a = null; if (!z.a) zagraj(g, z, p, we, false); else if (z.a.r !== "kop") g.bufor = { akcja: p, do: g.t + (g.faza === "gra" ? 0.9 : 2.5) }; /* wstaje albo przyjmuje: polecenie czeka, aż skończy */ } else if (g.faza === "gra") g.bufor = { akcja: p, do: g.t + 0.9 };
}
const zagraj = (g: GraHali, z: Zaw, p: Polecenie, we: Wejscie, pierwsza: boolean, za?: number) => { const pl = planGracza(g, z, p, we); if (pl) g.kopnij(z, pierwsza ? { ...pl, zPierwszej: true, wolej: g.b.p[1] > 0.45 } : pl, za); };
/** Kolega w stronę gałki: kąt, odległość wg siły paska i czysta droga po parkiecie. */
function adresat(g: GraHali, z: Zaw, ux: number, uz: number, chce: number): Zaw | null {
  const x0 = g.trzyma === z ? z.c.p[0] : g.b.p[0], z0 = g.trzyma === z ? z.c.p[1] : g.b.p[2]; let n: Zaw | null = null, bs = 1e9; for (const m of g.dr[z.sd].z) { if (m === z || m.poza || m.stun > 0.4) continue; const x = m.c.p[0] + m.c.v[0] * 0.25 - x0, y = m.c.p[1] + m.c.v[1] * 0.25 - z0, L = H(x, y); if (L < 1.4) continue; const a = Math.acos(kl((x * ux + y * uz) / L, -1, 1)); if (a > 1.2 || (m.br && (a > 0.4 || !g.mozeDoBr[z.sd]))) continue; const s = a * 5 + Math.abs(L - chce) * 0.3 - przejdzie(g, z.sd, x0, z0, m.c.p[0], m.c.p[1], poParkiecie(L).T) * 1.6; if (s < bs) { bs = s; n = m; } } return n;
}
/** Zagranie z tego przycisku, siły i gałki — bez losu i bez wykonania (to samo czyta hud, żeby zaznaczyć adresata). */
export function planGracza(g: GraHali, z: Zaw, p: Polecenie, we: Pick<Wejscie, "x" | "z">): Plan | null {
  const k = g.dr[z.sd].kier, m = H(we.x, we.z), ux = m > 0.2 ? we.x / m : z.c.h[0], uz = m > 0.2 ? we.z / m : z.c.h[1], s = kl(p.sila, 0, 1), bx = g.b.p[0], bz = g.b.p[2], w = g.faza === "wznowienie" ? g.wzn : null, wPole = (x: number, y: number): P2 => [kl(x, -HX + 0.4, HX - 0.4), kl(y, -HZ + 0.4, HZ - 0.4)];
  if (z.br && g.trzyma === z) { const daleko = p.b !== "podanie", q = adresat(g, z, ux, uz, daleko ? 12 + 14 * s : 4 + 12 * s), L = daleko ? 9 + 15 * s : 4 + 9 * s, c = q ? [q.c.p[0] + q.c.v[0] * 0.3, q.c.p[1] + q.c.v[1] * 0.3] : wPole(z.c.p[0] + ux * L, z.c.p[1] + uz * L); return { typ: "wyrzut", cel: [c[0], daleko ? 0.9 : 0.12, c[1]], odbiorca: q?.id, sila: 0.35 + 0.4 * s }; }
  const strzal = p.b === "strzal" || p.b === "technicznie" || p.b === "podcinka", zAutu = w?.typ === "aut" || w?.typ === "rozny" || w?.typ === "srodek";
  if (strzal && !zAutu) {
    if (bx * k < -HX * 0.3 && !w) { const c = wPole(bx + ux * (9 + 9 * s), bz + uz * (9 + 9 * s)); return { typ: "wybicie", styl: "szpic", cel: [c[0], 0.4, c[1]], sila: 0.5 + 0.4 * s }; } // spod własnej bramki: wybicie
    const br = g.bramkarz((1 - z.sd) as Strona), dg = H(HX * k - bx, bz), tz = Math.abs(we.z) > 0.18 ? znak(we.z) * lin(BZ * 0.3, BZ * 0.88, rampa(Math.abs(we.z), 0.18, 0.8)) : (br && br.c.p[1] > bz * 0.08 ? -1 : 1) * BZ * 0.68;
    if (p.b === "podcinka") return { typ: "podcinka", cel: [HX * k, BY * 0.6, tz * 0.5], sila: 0.4 }; const lekki = p.b === "technicznie" || s < 0.32;
    return { typ: "strzal", styl: lekki ? "wewn" : g.presja(z) > 0.6 || dg < 5 ? "szpic" : "podbicie", cel: [HX * k, lekki ? 0.14 : 0.2 + s * s * 1.25 + Math.max(0, s - 0.92) * 5, tz], sila: kl(0.25 + 0.75 * s, 0.25, 1) };
  }
  const gora = p.b === "gora" || p.b === "prostopadleGora" || strzal, przod = p.b === "prostopadle" || p.b === "prostopadleGora", chce = gora ? 5 + 13 * s : 2.5 + 13 * s, q = adresat(g, z, ux, uz, chce); if (!q) { const c = wPole(bx + ux * chce, bz + uz * chce); return { typ: gora ? "gora" : "podanie", cel: [c[0], gora ? 0.6 : 0.1, c[1]], sila: 0.45 }; }
  if (przod) { const L = 1.8 + 4 * s, x = k * 0.85 + ux * 0.4, y = uz * 0.5 - q.c.p[1] * 0.02, n = H(x, y) || 1, c = wPole(q.c.p[0] + (x / n) * L + q.c.v[0] * 0.25, q.c.p[1] + (y / n) * L + q.c.v[1] * 0.25); return { typ: gora ? "gora" : "prostopadle", cel: [c[0], gora ? 0.7 : 0.1, c[1]], odbiorca: q.id, sila: 0.5, moc: 1 }; }
  const c = wPole(q.c.p[0] + q.c.v[0] * 0.3, q.c.p[1] + q.c.v[1] * 0.3), L = H(c[0] - bx, c[1] - bz); return gora && L > 3.5 ? { typ: "gora", cel: [c[0], 0.9, c[1]], odbiorca: q.id, sila: 0.4 } : { typ: "podanie", cel: [c[0], 0.1, c[1]], odbiorca: q.id, sila: 0.5, moc: 1 + 0.35 * kl(s - rampa(L, 3, 16), -0.35, 0.7) };
}
/** Następny zawodnik: kolejny najbliższy piłce (nie bramkarz). */
function zmien(g: GraHali, z: Zaw) { if (g.tylko || (g.wl && g.wl.sd === z.sd)) return; const [bx, , bz] = g.b.p, l = g.dr[z.sd].z.filter((q) => !q.poza && !q.br && q !== z).sort((a, b) => g.odl(a, bx, bz) - g.odl(b, bx, bz)); if (l[0]) { g.ster = l[0]; g.tZmiany = g.t; } }
