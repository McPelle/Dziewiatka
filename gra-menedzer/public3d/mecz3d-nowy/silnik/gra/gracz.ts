// Sterowanie palcem: gałka prowadzi zawodnika (z pomocą przy dojściu do piłki), przyciski z siłą i kierunkiem kopią naprawdę.
// Polecenie wydane chwilę za wcześnie czeka w buforze (pierwsza piłka). Zmiana zawodnika: przy podaniu, w obronie i przyciskiem.
import { szybkoGracz } from "./przepisyGry";
import type { Gra, Plan, TypZagrania, Zaw } from "./gra";
import { chwilaKopu } from "../ruch/dojazd";
import { doPilki } from "./siBezPilki";
import { szansaDojscia, wprowadzenie } from "./siPilka";
import { BZ, H, HX, HZ, kl, lin, podanieZiemia, rampa, znak, type Strona } from "./model";
import { CZAS_WYJSCIA, podwoj, doWykonawcy, gotowyDoWznowienia } from "./polecenia";
import { obrocKu } from "../../../../src/ui/mecz3d/rdzen/ciala";

export { PROG_SPRINTU, tempoGalki, type Polecenie, type Wejscie } from "./wejscie";
import { tempoGalki, type Polecenie, type Wejscie } from "./wejscie";
import { wolaZwodu } from "./wolaZwodu";
import { zacznijPodbicie } from "../ruch/zwody";

export function krokGracza(g: Gra, we: Wejscie, dt: number) {
  const sd = g.czl!, D = g.dr[sd], m = H(we.x, we.z), o = g.wl; let z = g.ster; if (!z || z.poza) { if (g.tylko) return; z = g.ster = g.najblizszy(g.b.p[0], g.b.p[2], sd, null, false).z; if (!z) return; }
  if (g.wzn?.typ === "karny" && g.wzn.sd !== sd && (g.faza === "wznowienie" || g.t - g.tKop < 0.12)) { if (Math.abs(we.z) > 0.35) g.wyborBr = we.z > 0 ? 1 : -1; if (g.faza === "wznowienie") return; } // karny rywala: gałką wybierasz stronę rzutu bramkarza
  if (g.seria && g.faza === "gra") { if (!z.a) g.wSerii(z); return; } // Przepis 10.3: w serii reszta drużyny zostaje na miejscu
  if (g.faza === "wznowienie" && g.wzn?.kto === z) { const w = g.wzn, zBliska = w.typ === "karny" || (w.typ === "wolny" && w.dg <= 35); if (zBliska) { const x = HX * D.kier - z.c.p[0], y = we.z * 3 - z.c.p[1], n = H(x, y); if (!w.rozb) obrocKu(z.c, x / n, y / n, 7 * dt); w.cel = m > 0.2 ? [we.x, we.z] : [0, 0]; } else if (m > 0.2) { obrocKu(z.c, we.x / m, we.z / m, 7 * dt); w.cel = [we.x, we.z]; } }
  if (g.faza === "gra") {
    if (we.odbior && !o && !g.tylko && g.adresat && g.adresat.sd !== sd && g.kopnal?.sd !== sd && g.nrDotk !== g.nrZmiany) { // pressing: rywal podaje — od razu przejmij zawodnika najbliżej odbiorcy
      g.nrZmiany = g.nrDotk; const a = g.adresat, n = g.najblizszy(a.prz.x, a.prz.z, sd, null, false); if (n.z && n.z !== z && n.d < g.odl(z, a.prz.x, a.prz.z) * 0.75 && !z.a) { z = g.ster = n.z; g.tZmiany = g.t; } }
    if ((!o || o.sd !== sd) && !g.tylko && !(g.adresat && g.adresat.sd === sd) && g.t - g.tZmiany > 1.2) { const n = D.press && D.press !== z ? D.press : null; if (n && g.odl(z, g.b.p[0], g.b.p[2]) > Math.max(9, g.odl(n, g.b.p[0], g.b.p[2]) * 2.2) && !z.a) { z = g.ster = n; g.tZmiany = g.t; } } // w obronie: zawodnik najbliżej akcji
    const wolny = z.stun <= 0 && (!z.a || z.a.r === "zwod" || z.a.r === "przyjecie"), c = z.c;
    if (wolny && !z.br) {
      const leci = !o && g.adresat === z;
      if (we.odbior && o && o.sd !== sd && !o.br) { g.reczny = true; const od = g.odl(z, o.c.p[0], o.c.p[1]), ux = -HX * D.kier - o.c.p[0], uz = -o.c.p[1], n = H(ux, uz) || 1, le = kl(od * 0.11, 0.05, 0.6), st = od > 3 ? 0.8 : 0.3; g.idz(z, o.c.p[0] + o.c.v[0] * le + (ux / n) * st + we.x * 0.6, o.c.p[1] + o.c.v[1] * le + (uz / n) * st + we.z * 0.6, od > 3 || we.sprint ? 9.8 : H(o.c.v[0], o.c.v[1]) + 1.8); if (z.tDec <= 0) { const q = g.okazjaOdbioru(z, o); const zTylu = z.c.h[0] * o.c.h[0] + z.c.h[1] * o.c.h[1] > 0.5 && (o.c.p[0] - z.c.p[0]) * o.c.h[0] + (o.c.p[1] - z.c.p[1]) * o.c.h[1] > 0; if (q.d < 1.35 && (q.zasl || zTylu ? q.d < 0.8 && q.odO > 0.85 : q.odO > 0.6 || q.d < 0.6)) { g.odbierz(z); z.tDec = 0.95; } } } // trzymany PRESSING: naciska i czeka na dobry moment — nie wchodzi w plecy, gdy rywal zasłania piłkę
      else if (we.odbior && !o && g.adresat && g.adresat.sd !== sd) { g.reczny = true; const a = g.adresat, T = Math.max(0.1, a.prz.t), moje = z.prz.t < a.prz.t - 0.1; g.idz(z, moje ? z.prz.x : a.prz.x - D.kier * 0.6 + we.x * 0.5, moje ? z.prz.z : a.prz.z + we.z * 0.5, 9.8); void T; } // piłka w drodze do rywala: przetnij albo dobiegnij do odbiorcy
      else if (m < 0.15) { if (leci || (!o && D.press === z)) { g.reczny = true; doPilki(g, z); } else { g.reczny = o === z || !!o; if (o === z || o) { c.celV = 0; c.cel = [c.p[0], c.p[1]]; } } }
      else { g.reczny = true; let x = we.x / m, y = we.z / m; if (leci) { const px = z.prz.x - c.p[0], pz = z.prz.z - c.p[1], n = H(px, pz) || 1; if (px * x + pz * y > -0.2 * n) { x = x * 0.3 + (px / n) * 0.7; y = y * 0.3 + (pz / n) * 0.7; } if (z.prz.y > 1.2) { doPilki(g, z); x = NaN; } } // pomoc w dojściu do podania
        if (Number.isFinite(x)) { g.idz(z, c.p[0] + x * 12, c.p[1] + y * 12, c.vMax * (we.sprint ? 1 : tempoGalki(m)) * (o === z ? 0.94 : 1), 1); } }
    } else if (z.br) g.reczny = g.trzyma === z && false;
  }
  for (const p of we.polecenia) if (!szybkoGracz(g, p)) polecenie(g, z, p, we); // wolny zagrany od razu, zanim rywale się ustawią
  const b = g.bufor; if (b && g.t > b.do) g.bufor = null; else if (b && g.ster && (g.wl === g.ster || g.trzyma === g.ster || gotowyDoWznowienia(g, g.ster)) && !g.ster.a) { g.bufor = null; wykonaj(g, g.ster, b.akcja, we, g.ster.trzymaOd < 0.12); }
  else if (b && g.ster && g.adresat === g.ster && !g.ster.a && !g.wl && !g.trzyma && g.faza === "gra" && !g.naSpalonym.includes(g.ster)) { /* z pierwszej piłki: zamach zaczyna się, zanim piłka dojdzie */ const z = g.ster, s = g.spotkanie(z); if (s.t < 0.6 && s.d < 1.5) { const pl = planZagrania(g, z, b.akcja, we), K = pl && chwilaKopu(g, z, "11", [pl.cel[0], pl.cel[2]], { od: 0.14, do: 0.36 }); if (pl && K) { g.bufor = null; g.kopnij(z, { ...pl, zPierwszej: true, noga: K.noga, wolej: K.p[1] > 0.34 }, K.za); } } }
  else if (b && g.ster?.a?.r === "glowka" && !g.ster.a.zrobione && !g.ster.a.plan) { g.ster.a.plan = { typ: b.akcja.b === "strzal" ? "strzal" : "gora", cel: [HX * D.kier, 1, we.z * 3], sila: b.akcja.sila }; g.bufor = null; }
}
function polecenie(g: Gra, z0: Zaw, p: Polecenie, we: Wejscie) {
  const z = doWykonawcy(g, z0, p); if (!z) return;
  const sd = z.sd, o = g.wl; if (p.b === "zmiana") return zmien(g); if (p.b === "podwojenie") return void podwoj(g, z); if (p.b === "wyjscie") { g.wyjscieDo[sd] = g.t + CZAS_WYJSCIA; return; } if (p.b === "zwod") { if (o === z) { const w = wolaZwodu(z, p, we, () => g.los.n()); if (w.rodzaj === "miejsce" && w.trudny && !z.niesie && g.presja(z) < 0.35 && g.b.p[1] < 0.35 && g.wolny(z)) { /* przytrzymany na luzie: podbija piłkę i żongluje */ const a = zacznijPodbicie(g, z, "11", (x, y) => Math.abs(x) < HX - 1 && Math.abs(y) < HZ - 1); if (a) { z.a = a; z.dotk = z.fD = 0; return; } } g.zwod(z, w.strona, w.cofa, w.trudny, w.rodzaj); } return; } if (p.b === "wslizg") { if (g.faza === "gra" && (!o || o.sd !== sd)) g.wslizg(z); return; } if (p.b === "oslona") { if (o === z) z.c.celV = Math.min(z.c.celV, 2); return; }
  const moze = o === z || (g.trzyma === z && (g.faza === "wznowienie" ? g.wzn!.gotowy : z.trzymaOd > 0.35)) || (g.faza === "wznowienie" && g.wzn?.kto === z && g.wzn.gotowy);
  if (moze) { if (!z.a || z.a.r === "zwod") { if (z.a) z.a = null; wykonaj(g, z, p, we, false); } else if (z.a.r !== "kop" && z.a.r !== "glowka") g.bufor = { akcja: p, do: g.t + (g.faza === "gra" && g.trzyma !== z ? 1.1 : 2.5) }; } /* wstaje po faulu, łapie albo przyjmuje piłkę: polecenie czeka, aż skończy (dotąd przepadało) */ else if (g.tylko && o && o.sd === sd && o !== z && p.b !== "strzal" && !o.a) { g.zd.push({ r: "wola", kto: z }); if (szansaDojscia(g, sd, o.c.p[0], o.c.p[1], z.c.p[0], z.c.p[1], g.odl(z, o.c.p[0], o.c.p[1]) / 12) > 0.45) g.kopnij(o, { typ: p.b === "prostopadle" ? "prostopadle" : g.odl(z, o.c.p[0], o.c.p[1]) > 26 ? "gora" : "podanie", cel: p.b === "prostopadle" ? [kl(z.c.p[0] + g.dr[sd].kier * 11, -HX + 3, HX - 3), 0.11, z.c.p[1]] : [z.c.p[0], 0.11, z.c.p[1]], odbiorca: z.id, sila: 0.4 }); } // „podaj!” w karierze zawodnika
  else if (g.faza === "gra") g.bufor = { akcja: p, do: g.t + 1.1 };
}
/** Adresat podania: stożek wokół gałki, odległość wg siły, czysta droga; w uliczkę — kto biegnie za obronę. */
function adresat(g: Gra, z: Zaw, ux: number, uz: number, sila: number, typ: TypZagrania): Zaw | null {
  const k = g.dr[z.sd].kier, chce = typ === "gora" ? 14 + sila * 34 : typ === "prostopadle" ? 6 + sila * 14 : 7 + sila * 31, bx = g.b.p[0], bz = g.b.p[2]; let n: Zaw | null = null, bs = 1e9; const wrz = (typ === "gora" || typ === "dosrodkowanie") && Math.abs(bz) > 13 && bx * k > HX - 30;
  for (const m of g.dr[z.sd].z) { if (m === z || m.poza) continue; const x = m.c.p[0] + m.c.v[0] * 0.45 - bx, y = m.c.p[1] + m.c.v[1] * 0.45 - bz, L = H(x, y); if (L < 3) continue; const a = Math.acos(kl((x * ux + y * uz) / L, -1, 1)); if (a > 1.25 && !wrz) continue; let s = a * 14 + Math.abs(L - chce) * 0.34 + (m.br ? 11 : 0) + (1 - szansaDojscia(g, z.sd, bx, bz, m.c.p[0], m.c.p[1], podanieZiemia(L, g.op).T, typ === "podanie")) * 5; if (typ === "prostopadle") s -= m.c.p[0] * k * 0.12 + (m.bieg ? 4 : 0); if (wrz && m.c.p[0] * k > HX - 18 && Math.abs(m.c.p[1]) < 14) s -= 26; if (s < bs) { bs = s; n = m; } } return n;
}
/** Siła paska, która wypada na tę odległość podania po ziemi (0,9 s przytrzymania = 1). */
const silaNa = (L: number) => kl((L - 7) / 31, 0, 1);
/** Zagranie z tego przycisku, siły i gałki — bez losu i bez wykonania (to samo czyta hud, żeby zaznaczyć adresata). null: piłkę wprowadza bramkarz.
 *  Pasek siły: strzał 60–110 km/h i coraz wyżej (przeładowany idzie nad bramkę, lekki to techniczny po ziemi), podanie — bliżej i lżej albo
 *  dalej i mocniej (za mocne ucieka, za lekkie można przeciąć), dośrodkowanie — bliższy słupek, środek, dalszy słupek. */
export function planZagrania(g: Gra, z: Zaw, p: Polecenie, we: Pick<Wejscie, "x" | "z">): Plan | null {
  const D = g.dr[z.sd], k = D.kier, m = H(we.x, we.z), ux = m > 0.2 ? we.x / m : z.c.h[0], uz = m > 0.2 ? we.z / m : z.c.h[1], w = g.faza === "wznowienie" ? g.wzn : null, bx = g.b.p[0], bz = g.b.p[2], s = kl(p.sila, 0, 1), cel = (L: number): [number, number, number] => [kl(bx + ux * L, -HX + 1, HX - 1), 0.11, kl(bz + uz * L, -HZ + 1, HZ - 1)];
  if (z.br && g.trzyma === z) return p.b === "strzal" || p.b === "gora" ? { typ: "wykop", cel: cel(34 + 24 * s), sila: 0.9 } : null;
  let b = p.b; if (w?.typ === "aut") { const o = adresat(g, z, ux, uz, s * 0.6, "podanie"); return { typ: "aut", cel: o ? [o.c.p[0], 0.5, o.c.p[1]] : cel(8 + 16 * s), odbiorca: o?.id, sila: s }; } if ((w?.typ === "rozny" || w?.typ === "odBramki") && (b === "strzal" || b === "gora")) b = "gora"; if (w?.typ === "wolny" && b === "strzal" && w.dg < 32) b = "technicznie"; // wolny z bliska: podkręcona piłka nad murem
  if (b === "strzal" || b === "technicznie" || b === "podcinka") { const ax = bx * k; if (ax < -14 && !w) return { typ: "wybicie", cel: cel(26 + 22 * s), sila: 0.8 };
    const br = g.bramkarz((1 - z.sd) as Strona), tz = Math.abs(we.z) > 0.18 ? znak(we.z) * lin(1.4, BZ - 0.42, rampa(Math.abs(we.z), 0.18, 0.8)) : (br && br.c.p[1] > bz * 0.1 ? -1 : 1) * 2.7, um2 = 0.88 + 0.17 * kl((z.u.sila + z.u.tech) / 200, 0, 1), lekki = b === "strzal" && !w && s < 0.3;
    return { typ: b === "podcinka" ? "podcinka" : b === "technicznie" || lekki ? "technicznie" : "strzal", cel: [HX * k, w?.typ === "karny" ? 0.25 + s * 1.7 : w?.typ === "wolny" ? 1.05 + s * 1 : 0.18 + s * s * 1.6 + Math.max(0, s - 0.9) * 2, tz], sila: kl(0.3 + 0.7 * s, 0.3, 1), v: b === "podcinka" ? undefined : (w?.typ === "wolny" ? lin(19, 28, s) : lin(14.5, 30.5, s ** 0.85)) * um2, ryzyko: w ? kl(0.5 * rampa(Math.abs(we.z), 0.6, 1) + 0.7 * rampa(s, 0.55, 1), 0, 1) : undefined }; }
  const bok = Math.abs(bz) > 13 && bx * k > HX - 30, typ: TypZagrania = b === "gora" ? (bok ? "dosrodkowanie" : "gora") : b === "podanie" ? "podanie" : "prostopadle";
  if (typ === "dosrodkowanie") { const st = znak(bz), q = rampa(s, 0.15, 1), cz = st * lin(BZ + 0.9, -BZ - 3.6, q), cx = (HX - lin(5.2, 9, Math.sin(q * Math.PI * 0.75))) * k; let o: Zaw | undefined, bs = 1e9; for (const n of D.z) if (n !== z && !n.poza && !n.br) { const d = H(n.c.p[0] + n.c.v[0] * 0.8 - cx, n.c.p[1] + n.c.v[1] * 0.8 - cz); if (d < bs) { bs = d; o = n; } } // siła = zasięg: bliższy słupek → środek → dalszy słupek; lekko dociągnięte do najbliższego kolegi
    const c = o && bs < 12 ? kl(2.2 / Math.max(2.2, bs), 0, 0.6) : 0; return { typ, cel: [lin(cx, o ? o.c.p[0] + o.c.v[0] * 0.8 : cx, c), 2, lin(cz, o ? o.c.p[1] + o.c.v[1] * 0.8 : cz, c)], odbiorca: bs < 12 ? o?.id : undefined, sila: s }; }
  const o = adresat(g, z, ux, uz, s, typ), wplyw = g.pomoc > 0 ? 1 : 0.7, moc = (L: number) => 1 + wplyw * kl((s - silaNa(L)) * 0.5, -0.17, 0.34);
  if (g.pomoc > 0 && !w && (typ === "podanie" || typ === "prostopadle")) { // częściowa: kierunek z gałki, lekko dociągnięty do kolegi; ręczna: kierunek i siła tylko od gracza
    const L = typ === "podanie" ? 5 + s * 31 : 12 + s * 24; if (g.pomoc === 2 || !o) return { typ, cel: cel(L), sila: 0.2 + 0.7 * s, ...(typ === "prostopadle" ? { v: 9 + s * 10 } : {}) };
    const T = podanieZiemia(g.odl(o, bx, bz), g.op).T, tx = o.c.p[0] + o.c.v[0] * T - bx + (typ === "prostopadle" ? k * (5 + s * 9) : 0), tz = o.c.p[1] + o.c.v[1] * T - bz, d = H(tx, tz) || 1, mx = ux * 0.6 + (tx / d) * 0.4, mz = uz * 0.6 + (tz / d) * 0.4, n = H(mx, mz) || 1; return { typ, cel: [kl(bx + (mx / n) * d, -HX + 1, HX - 1), 0.11, kl(bz + (mz / n) * d, -HZ + 1, HZ - 1)], sila: 0.4, moc: moc(d), ...(typ === "prostopadle" ? { odbiorca: o.id } : {}) };
  }
  if (typ === "prostopadle" && o) { const L = 6 + s * 12; let rx = k * 0.9 + ux * 0.5, rz = uz * 0.55 - o.c.p[1] * 0.007; const n = H(rx, rz) || 1; rx /= n; rz /= n; return { typ, cel: [kl(o.c.p[0] + rx * L + o.c.v[0] * 0.4, -HX + 3, HX - 3), 0.11, kl(o.c.p[1] + rz * L + o.c.v[1] * 0.4, -HZ + 2, HZ - 2)], odbiorca: o.id, sila: b === "prostopadleGora" ? 0.9 : 0.5, moc: lin(0.94, 1.12, s) }; }
  if (typ === "gora" && o) { const x = o.c.p[0] - bx, y = o.c.p[1] - bz, L = H(x, y) || 1, d = (kl(14 + s * 34 - L, -10, 12) * 0.75) / L; return { typ, cel: [kl(o.c.p[0] + x * d, -HX + 1, HX - 1), 0.11, kl(o.c.p[1] + y * d, -HZ + 1, HZ - 1)], odbiorca: o.id, sila: s, obok: [x * d, y * d] }; } // górna: zasięg z siły — za mocna przelatuje, za lekka spada przed kolegą
  return { typ, cel: o ? [o.c.p[0], 0.11, o.c.p[1]] : cel(typ === "podanie" ? 6 + s * 27 : 16 + s * 34), odbiorca: o?.id, sila: 0.4, moc: o ? moc(H(o.c.p[0] - bx, o.c.p[1] - bz)) : 1 };
}
export function wykonaj(g: Gra, z: Zaw, p: Polecenie, we: Wejscie, zPierwszej: boolean) { const plan = planZagrania(g, z, p, we); if (plan) g.kopnij(z, { ...plan, zPierwszej }); else wprowadzenie(g, z); }
function zmien(g: Gra) { const sd = g.czl!, k = g.dr[sd].kier; if (g.tylko || (g.wl && g.wl.sd === sd)) return; const x = g.b.p[0], y = g.b.p[2], l = g.na(sd).filter((z) => !z.br && z !== g.ster && z.stun < 0.3).sort((a, b) => koszt(a) - koszt(b)); function koszt(z: Zaw) { return g.odl(z, x, y) + (z.c.p[0] * k > x * k + 1 ? 6 : 0); } if (l[0]) { g.ster = l[0]; g.tZmiany = g.t; } }
