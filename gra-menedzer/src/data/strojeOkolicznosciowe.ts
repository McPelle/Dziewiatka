// Prawdziwe stroje okolicznościowe: klub zakłada je tylko w meczu, na który je przygotował. Poza nim taki komplet nie jest zwykłym trzecim strojem.
// Źródła (odczyt 2.01.2027):
//  · Górnik Zabrze, Barbórka: debiut w meczu ligowym z Wisłą Płock 27.11.2026 na swoim stadionie — footyheadlines.com/1583536015; zdjęcia z meczu: gornikzabrze.pl (mecz barbórkowy, galeria).
//  · Cracovia, strój papieski: „worn exclusively” w meczu z Legią 17.10.2026 u siebie — footyheadlines.com/7631417529.
//  · Lech Poznań, 70. rocznica Czerwca 1956 (ciemny granat, kremowe zdobienia): Superpuchar 16.07.2026 z Górnikiem — lechpoznan.pl/news,6,…,47811.html. Mecz sprzed początku gry, więc nie wraca.
//  · Raków „Ave Racovia” (105 lat), Wisła Kraków 120 lat: koszulki są, ale nie znaleziono meczu, w którym zespół je nosił — LUKA, nie zakładamy. Zielona koszulka Rakowa pokazana 18.12.2026, po ostatnim meczu jesieni (z wyniku wyszukiwania, 2.01.2027).
//  · Legia 110 lat: to zwykły wyjazdowy i trzeci komplet sezonu (data/stroje.ts).
// Terminarz gry nie powtarza prawdziwych par, więc zostaje termin i własny stadion, a przeciwnik jest z gry — MODEL.
import type { StanGry } from "../engine/types";
import { dataGry } from "../engine/extranet";
import { rokJesieni } from "../engine/kalendarz";

export interface StrojOkolicznosciowy { klub: string; /** nazwa kompletu w data/stroje.ts */ komplet: RegExp; okazja: string; rok: number; /** dni [miesiąc, dzień], w których wypada ten jeden mecz u siebie */ od: [number, number]; do: [number, number] }
export const STROJE_OKOLICZNOSCIOWE: StrojOkolicznosciowy[] = [
  { klub: "Górnik Zabrze", komplet: /Barbórk/, okazja: "mecz barbórkowy", rok: 2026, od: [11, 24], do: [12, 6] },
  { klub: "Cracovia", komplet: /dedykowany/, okazja: "rocznica wyboru Jana Pawła II", rok: 2026, od: [10, 12], do: [10, 20] },
];
const MMDD = (d: Date): number => (d.getMonth() + 1) * 100 + d.getDate();
/** Czy komplet o tej nazwie z danych jest okolicznościowy (nie do zwykłych meczów). */
export const okolicznosciowy = (klub: string, nazwaKompletu: string): StrojOkolicznosciowy | undefined => STROJE_OKOLICZNOSCIOWE.find((x) => x.klub === klub && x.komplet.test(nazwaKompletu));
/** Strój okolicznościowy gospodarza w meczu ligowym tego dnia (pierwszy mecz u siebie w terminie). */
export function okazjaGospodarza(nazwa: string, data: Date): StrojOkolicznosciowy | undefined {
  return STROJE_OKOLICZNOSCIOWE.find((x) => x.klub === nazwa && data.getFullYear() === x.rok && MMDD(data) >= x.od[0] * 100 + x.od[1] && MMDD(data) <= x.do[0] * 100 + x.do[1]);
}
let mecz: { dom: string; gosc: string; x: StrojOkolicznosciowy } | null = null;
/** Woła silnik przy starcie meczu: tylko liga, tylko gospodarz z tą okazją w tym terminie. Wszystkie ekrany dobierają potem stroje tej pary tak samo. */
export function ustawOkazjeMeczu(s: StanGry, domId: string, goscId: string, towarzyski = false): void {
  mecz = null; const dom = s.kluby[domId], gosc = s.kluby[goscId]; if (towarzyski || !dom || !gosc || dom.poziom !== gosc.poziom || rokJesieni(s.sezon) !== 2026 || !STROJE_OKOLICZNOSCIOWE.some((x) => x.klub === dom.nazwa)) return;
  const kol = s.ligi[dom.poziom - 1]?.terminarz?.[s.kolejka] as unknown, para = JSON.stringify(kol ?? []); if (!para.includes(JSON.stringify(domId)) || !para.includes(JSON.stringify(goscId))) return; // puchar i sparing: zwykłe stroje
  const x = okazjaGospodarza(dom.nazwa, dataGry(s)); if (x) mecz = { dom: dom.nazwa, gosc: gosc.nazwa, x };
}
export const okazjaMeczu = (dom: string, gosc: string): StrojOkolicznosciowy | null => (mecz && mecz.dom === dom && mecz.gosc === gosc ? mecz.x : null);
