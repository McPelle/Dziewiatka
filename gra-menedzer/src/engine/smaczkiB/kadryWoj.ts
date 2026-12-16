// 21 — Kadry wojewódzkie i młodzieżowe (Kadra ZPN) (2.0.6 B). Reprezentacje wojewódzkich związków:
//  • U-15 — rozgrywki reprezentacji ZPN w 4 grupach regionalnych po 4 związki (układ grup wg terminarza PZPN 2025/26),
//    cztery turnieje: wrzesień, październik, kwiecień, maj (terminy 2026/27 — model wg poprzedniego sezonu),
//  • U-13 — Puchar im. Kazimierza Górskiego (16 związków, faza grupowa jesienią i wiosną, finał w czerwcu),
//  • 16–19 lat — konsultacje szkoleniowe (model: dwie w sezonie; regulaminów nie znaleziono).
// Powołania: ranking rocznika w województwie (umiejętności, potencjał, minuty) — ta sama funkcja w obu trybach.
import type { StanGry, Zawodnik } from "../types";
import { ZPN16 } from "../generatorDyscypliny/organy";
import { cl, dataB, isoB, logB, losB, pelne } from "./stan";
import { tekstB } from "./rozmowy";
import type { OsobaB } from "./typy";

export const GRUPY_U15: string[][] = [
  ["pomorskie", "kujawsko-pomorskie", "warmińsko-mazurskie", "podlaskie"],
  ["mazowieckie", "świętokrzyskie", "lubelskie", "łódzkie"],
  ["śląskie", "małopolskie", "opolskie", "podkarpackie"],
  ["zachodniopomorskie", "dolnośląskie", "lubuskie", "wielkopolskie"],
];
/** Terminy turniejów (miesiąc 0–11, dzień startu piątku przybliżony: n-ty piątek miesiąca). */
const TURNIEJE_U15 = [{ m: 8, n: 3, nazwa: "I turniej reprezentacji ZPN U-15" }, { m: 9, n: 1, nazwa: "II turniej reprezentacji ZPN U-15" }, { m: 3, n: 2, nazwa: "III turniej reprezentacji ZPN U-15" }, { m: 4, n: 3, nazwa: "IV turniej reprezentacji ZPN U-15" }];
const TURNIEJE_U13 = [{ m: 9, n: 4, nazwa: "Puchar im. Kazimierza Górskiego — faza grupowa (jesień)" }, { m: 3, n: 4, nazwa: "Puchar im. Kazimierza Górskiego — faza grupowa (wiosna)" }, { m: 5, n: 2, nazwa: "Puchar im. Kazimierza Górskiego — turniej finałowy" }];
const KONSULTACJE = [{ m: 9, n: 4, nazwa: "konsultacja szkoleniowa kadry ZPN" }, { m: 2, n: 3, nazwa: "konsultacja szkoleniowa kadry ZPN" }];

function ntyPiatek(rok: number, m: number, n: number): Date { const d = new Date(rok, m, 1); const off = (5 - d.getDay() + 7) % 7; return new Date(rok, m, 1 + off + (n - 1) * 7); }
export const zpnWoj = (woj?: string) => ZPN16.find((x) => x.woj === woj) ?? ZPN16.find((x) => x.woj === "małopolskie")!;
/** Wiek „rocznikowy”: ile lat kończy zawodnik w roku zakończenia sezonu. */
export const wiekRocznika = (s: StanGry, z: Zawodnik) => z.wiek + (dataB(s).getMonth() >= 6 ? 1 : 0);
export function kategoriaKadryWoj(s: StanGry, z: Zawodnik): "U-13" | "U-15" | "16-19" | null {
  const w = wiekRocznika(s, z);
  return w <= 13 ? "U-13" : w <= 15 ? "U-15" : w <= 19 ? "16-19" : null;
}
/** Ranking rocznika w województwie (miejsce 1 = najlepszy). Kandydaci: zawodnicy klubów z województwa w tym samym roczniku. */
export function rankingWoj(s: StanGry, z: Zawodnik): { miejsce: number; z: number; limit: number } {
  const woj = z.klubId ? s.kluby[z.klubId]?.woj : undefined; const rocz = wiekRocznika(s, z);
  const ocena = (x: Zawodnik) => x.umiej * 1 + (x.potencjal ?? x.umiej) * 0.45 + (x.jun?.m ?? 0) * 0.15;
  const pula = Object.values(s.zawodnicy).filter((x) => x.klubId && s.kluby[x.klubId]?.woj === woj && wiekRocznika(s, x) === rocz && x.poz === z.poz);
  const o = ocena(z); const miejsce = 1 + pula.filter((x) => x.id !== z.id && (ocena(x) > o || (ocena(x) === o && x.id < z.id))).length;
  return { miejsce, z: pula.length, limit: z.poz === "BR" ? 2 : z.poz === "OBR" || z.poz === "POM" ? 6 : 4 };
}

export function kadryWojDnia(s: StanGry, z: Zawodnik, o: OsobaB): void {
  const kat = kategoriaKadryWoj(s, z); if (!kat || !z.klubId || z.kontuzja > 0) return;
  const d = dataB(s); if (d.getDay() !== 5) return; // ogłoszenia w piątek — start turnieju / konsultacji
  const lista = kat === "U-15" ? TURNIEJE_U15 : kat === "U-13" ? TURNIEJE_U13 : KONSULTACJE;
  const t = lista.find((x) => isoB(ntyPiatek(d.getFullYear(), x.m, x.n)) === isoB(d)); if (!t) return;
  const woj = s.kluby[z.klubId]?.woj; const zpn = zpnWoj(woj);
  const rk = rankingWoj(s, z);
  const kw = (o.kadraWoj ??= { kat, zpn: zpn.mian, powolania: 0, mecze: 0, gole: 0, turnieje: [], obserwacja: 0 });
  kw.kat = kat; kw.zpn = zpn.mian;
  kw.obserwacja = cl(Math.round(100 - (rk.miejsce - 1) * (100 / Math.max(4, rk.limit * 3))), 0, 100);
  if (rk.miejsce > rk.limit) { if (rk.miejsce <= rk.limit * 2 && losB(s, "kwObs", z.id, isoB(d)).szansa(0.3)) logB(s, o, 21, "👀", `Trener kadry ${zpn.dop} ogląda mecz — ${pelne(z)} jest na liście obserwowanych (${rk.miejsce}. miejsce w roczniku na pozycji).`); return; }
  kw.powolania++; kw.ostatnie = `${t.nazwa} (${d.getDate()}.${d.getMonth() + 1})`; kw.turnieje.unshift(t.nazwa); if (kw.turnieje.length > 12) kw.turnieje.length = 12;
  z.morale = cl(z.morale + 3, 0, 100);
  logB(s, o, 21, "🎽", tekstB(s, "kadraWoj_powolanie", `kw|${z.id}|${isoB(d)}`, { imie: pelne(z), zpn: zpn.dop, turniej: t.nazwa }), 2);
  if (kat === "16-19") return; // konsultacje — bez meczów o punkty
  // mecze turnieju: trzy mecze z rywalami z grupy (U-15) albo z losowymi związkami (U-13)
  const grupa = GRUPY_U15.find((g) => g.includes(zpn.woj)) ?? GRUPY_U15[0];
  const rywale = (kat === "U-15" ? grupa.filter((w) => w !== zpn.woj) : losB(s, "u13", z.id, isoB(d)).tasuj(ZPN16.filter((x) => x.woj !== zpn.woj).map((x) => x.woj)).slice(0, 3));
  const r = losB(s, "kwMecz", z.id, isoB(d));
  for (const w of rywale) {
    const a = r.int(0, 4), b = r.int(0, 3); const gra = r.szansa(0.8);
    const gol = gra && r.szansa(z.poz === "NAP" ? 0.35 : z.poz === "POM" ? 0.2 : z.poz === "OBR" ? 0.07 : 0) ? 1 : 0;
    if (gra) kw.mecze++; kw.gole += gol;
    logB(s, o, 21, "⚽", tekstB(s, "kadraWoj_mecz", `kwm|${z.id}|${isoB(d)}|${w}`, { turniej: t.nazwa, zpnK: zpn.mian, rywal: zpnWoj(w).mian, wynik: `${a + gol}:${b}`, gol: gol ? ` — gol: ${pelne(z)}` : gra ? "" : " (na ławce)" }));
  }
}
