// Nowy mecz 3D do grania (public3d/mecz3d-nowy) wpięty w obie kariery: MeczNaZywo → ta ramka → wynik wraca do MeczLive.
// Rozmowa z ramką: window.postMessage, tylko ten sam adres. Opis pól: public3d/mecz3d-nowy/app.js, część „most do Dziewiątki”.
import { useEffect } from "react";
import { barwyKlubu } from "../data/barwy";
import { ksztaltStadionu } from "../data/ksztaltyStadionow";
import type { MeczLive } from "../engine/meczNaZywo";
import type { StanGry, Zawodnik } from "../engine/types";
import { uriHerbu } from "./Herb";
import { wyglad3D } from "./three/zawodnik3d";

const LINIA: Record<string, number> = { BR: 0, OBR: 1, POM: 2, NAP: 3 };
const SCIEZKI = ["3d/mecz3d-nowy/index.html", "public3d/mecz3d-nowy/index.html", "mecz3d-nowy/index.html"];
const hex = (k: string | undefined, z: string) => (/^#[0-9a-f]{6}$/i.test(k ?? "") ? k! : z).slice(1).toLowerCase();
const jasny = (h: string) => { const n = parseInt(h, 16); return 0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255) > 140; };

/** Nowy mecz 3D wchodzi w 2.3.0 razem z wyborem w ustawieniach; do tego czasu przycisk jest ukryty. */
export const NOWY_MECZ_3D_WLACZONY: boolean = false;
export const nowyMecz3DMozliwy = (m: MeczLive, zawodnikId?: string): boolean => NOWY_MECZ_3D_WLACZONY && typeof document !== "undefined" && typeof window !== "undefined" && m.min === 0 && !m.koniec && (!zawodnikId || m[m.moja].naBoisku.includes(zawodnikId));

type Wpis = [string, number, number, number, Record<string, number>, string, unknown?];
/** 7. pole: ten sam wygląd co w meczu 3D gry (twarz z DNA, skóra, włosy, zarost, budowa, akcesoria). */
function wpis(z: Zawodnik, poziom: number): Wpis {
  const a = z.atrybuty, u = z.umiej ?? 50, w = (x: number | undefined) => Math.round(x ?? u);
  return [z.nazwisko, LINIA[z.poz] ?? 2, z.numer, z.wzrost ?? 181, { szyb: w(a?.szy), przysp: w(a?.prz ?? a?.szy), zwin: w(a?.dry), sila: w(a?.fiz), rown: w(a?.fiz), wytrz: w(z.kondycja), skocz: w(a?.fiz), strz: w(a?.str), pod: w(a?.pod), drb: w(a?.dry), obr: w(a?.obr), bram: w(a?.br) }, z.id, JSON.parse(JSON.stringify(wyglad3D(z, { poziom })))];
}
interface Stroj { koszulka?: string; dodatek?: string; wzor?: string; spodenki?: string; getry?: string }
const WZOR: Record<string, number> = { jednolity: 0, pasy: 1, rekaw: 2 };

function druzyna(s: StanGry, m: MeczLive, strona: "dom" | "gosc", stroj: Stroj | undefined) {
  const L = m[strona], k = s.kluby[L.klubId], [b1, b2] = barwyKlubu(k.nazwa), c1 = hex(stroj?.koszulka, b1), c2 = hex(stroj?.dodatek, b2);
  const xi = L.naBoisku.map((id) => s.zawodnicy[id]).filter(Boolean).map((z) => wpis(z, m.poziom)).sort((a, b) => a[1] - b[1]), lawka = L.lawka.map((id) => s.zawodnicy[id]).filter(Boolean).map((z) => wpis(z, m.poziom));
  const n = (l: number) => xi.filter((x) => x[1] === l).length, form = ["4-3-3", "4-4-2", "4-2-3-1", "3-5-2"].includes(L.formacja) ? L.formacja : n(1) <= 3 ? "3-5-2" : n(3) >= 3 ? "4-3-3" : n(3) === 1 ? "4-2-3-1" : "4-4-2";
  const ovr = Math.round(xi.reduce((q, x) => q + (s.zawodnicy[x[5]]?.umiej ?? 50), 0) / Math.max(1, xi.length)), zr = uriHerbu(k); // ten sam herb co w grze (także z nazwy i własny)
  return { nazwa: k.nazwa, skrot: k.skrot, c1, c2, wz: WZOR[stroj?.wzor ?? ""] ?? 0, sp: hex(stroj?.spodenki, `#${c1}`), ge: hex(stroj?.getry, `#${c1}`), g1: jasny(c1) ? "1b2340" : "f4f4f2", g2: c1, ovr, form, sklad: [...xi, ...lawka], herb: zr ? new URL(zr, document.baseURI).href : undefined };
}

interface WynikRamki { gole: [number, number]; karne?: [boolean[], boolean[]]; bramki: { strona: 0 | 1; id?: string; asysta?: string; min: number; typ: "gol" | "karny" | "samoboj" }[]; kartki: { strona: 0 | 1; id?: string; min: number; typ: "zolta" | "czerwona" }[]; zmiany: { strona: 0 | 1; wchodzi?: string; schodzi?: string; min: number }[]; zawodnicy: { id?: string; ocena: number }[]; statystyki: { strz: number; cel: number; rozne: number; faule: number; spal: number; pos: number; xg: number }[] }

/** Wynik z boiska trafia do MeczLive; tabelę, statystyki i konsekwencje liczy dalej silnik kariery (dalejDzien / zakonczMeczZawodnika). */
export function zastosujWynik(m: MeczLive, w: WynikRamki): void {
  const L = [m.dom, m.gosc] as const, id = (n: 0 | 1) => L[n].klubId, pol = (min: number) => (min > 45 ? 2 : 1) as 1 | 2;
  [m.gd, m.gg] = w.gole; m.min = 90; m.polowa = 2; m.koniec = true;
  m.gole = w.bramki.filter((b) => b.id).map((b) => ({ min: b.min, pol: pol(b.min), klubId: id(b.strona), strzelec: b.id!, asysta: b.asysta, typ: b.typ }));
  m.kartki = w.kartki.filter((k) => k.id).map((k) => ({ min: k.min, pol: pol(k.min), klubId: id(k.strona), id: k.id!, typ: k.typ, opis: "faul" }));
  for (const k of w.kartki) if (k.id) { const z = L[k.strona]; if (k.typ === "zolta") z.zolte.push(k.id); else { z.czerwoni.push(k.id); z.naBoisku = z.naBoisku.filter((x) => x !== k.id); } }
  for (const z of w.zmiany) if (z.wchodzi && z.schodzi) { const q = L[z.strona]; q.naBoisku = q.naBoisku.map((x) => (x === z.schodzi ? z.wchodzi! : x)); q.lawka = q.lawka.filter((x) => x !== z.wchodzi); q.zagrali.push(z.wchodzi); q.zmiany++; m.zmianyLog.push({ min: z.min, pol: pol(z.min), klubId: q.klubId, wchodzi: z.wchodzi, schodzi: z.schodzi, powod: "decyzja trenera" }); }
  const [a, b] = w.statystyki, S = m.staty; S.strz = [a.strz, b.strz]; S.celne = [Math.max(a.cel, m.gd), Math.max(b.cel, m.gg)]; S.rozne = [a.rozne, b.rozne]; S.faule = [a.faule, b.faule]; S.spalone = [a.spal, b.spal]; S.xg = [a.xg, b.xg]; S.posD = a.pos; S.posN = a.pos + b.pos;
  for (const z of w.zawodnicy) if (z.id) m.oceny[z.id] = z.ocena;
  if (w.karne) m.karne = { ...(m.karne ?? {}), d: w.karne[0], g: w.karne[1] } as MeczLive["karne"];
  m.komentarz.unshift({ min: "90'", typ: "info", tekst: `Koniec meczu rozegranego w nowym 3D: ${m.gd}:${m.gg}.` });
}

export function NowyMecz3D({ s, m, stroje, zawodnikId, puchar, pogoda, onWynik, onZamknij, onBlad }: { s: StanGry; m: MeczLive; stroje: unknown; zawodnikId?: string; puchar?: boolean; pogoda?: string; onWynik: () => void; onZamknij: () => void; onBlad: () => void }) {
  useEffect(() => {
    let ramka: HTMLIFrameElement | null = null, wynik: WynikRamki | null = null, zyje = true; const st = (stroje ?? {}) as { dom?: Stroj; gosc?: Stroj };
    const naWiadomosc = (e: MessageEvent) => {
      if (!ramka || e.origin !== window.location.origin || e.source !== ramka.contentWindow) return; const d = e.data as { typ?: string } & WynikRamki;
      if (d?.typ === "dz3d:gotowy") {
        const kd = s.kluby[m.dom.klubId], dom = druzyna(s, m, "dom", st.dom), gosc = druzyna(s, m, "gosc", st.gosc), ja = m.moja === "dom" ? dom : gosc, slot = zawodnikId ? ja.sklad.findIndex((x) => x[5] === zawodnikId) : -1;
        ramka.contentWindow?.postMessage({ typ: "dz3d:mecz", id: `${m.dom.klubId}-${m.gosc.klubId}`, druzyny: [dom, gosc], strona: m.moja === "dom" ? 0 : 1, szczebel: kd.poziom, liga: s.ligi[kd.poziom - 1]?.nazwa ?? "", puchar: !!puchar, slot: slot > 0 ? slot : null, pogoda: pogoda === "deszcz" ? 1 : pogoda === "snieg" ? 2 : 0, stadion: { nazwa: kd.stadion, pojemnosc: kd.pojemnosc, ksztalt: ksztaltStadionu(kd.nazwa) } }, window.location.origin);
      } else if (d?.typ === "dz3d:wynik") wynik = d;
      else if (d?.typ === "dz3d:zamknij") { if (wynik) { zastosujWynik(m, wynik); onWynik(); } else onZamknij(); }
      else if (d?.typ === "dz3d:blad") onBlad();
    };
    window.addEventListener("message", naWiadomosc);
    void (async () => {
      for (const p of SCIEZKI) { const r = await fetch(p, { method: "HEAD" }).catch(() => null); if (!r?.ok || !zyje) continue; ramka = document.createElement("iframe"); ramka.src = `${p}#most`; ramka.title = "Mecz 3D"; ramka.allow = "autoplay; fullscreen"; ramka.style.cssText = "position:fixed;inset:0;width:100%;height:100%;border:0;z-index:2147483000;background:#0a120c"; document.body.appendChild(ramka); return; }
      if (zyje) onBlad();
    })();
    return () => { zyje = false; window.removeEventListener("message", naWiadomosc); ramka?.remove(); };
    // ramka żyje przez cały mecz — pola wejścia czytamy raz, na starcie
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}
