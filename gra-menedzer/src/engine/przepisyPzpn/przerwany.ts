// Mecz przerwany przez sędziego i dokończony w innym terminie.
// Źródła (tylko w kodzie): Regulamin rozgrywek 1., 2. i 3. Ligi 2026/27 (uchwała VI/78 Zarządu PZPN) art. 8 —
// spotkanie przerwane przed upływem regulaminowego czasu z przyczyn niezależnych od organizatora, klubów i kibiców
// należy dokończyć w najbliższym możliwym terminie; przy niekorzystnej pogodzie lub sile wyższej (awaria światła,
// zalanie boiska, opady śniegu) — gdy warunki pozwalają, w dniu następnym przy świetle dziennym (decyzję może wtedy podjąć
// delegat/obserwator); koszty dokończenia (noclegi sędziów, obserwatora, delegata, drużyny gości) ponosi gospodarz;
// dokończenie wg uchwały IX/140 (organizacja rozgrywek) — gra od minuty przerwania, z wynikiem z chwili przerwania
// (tak samo opisuje to regulamin ligi futsalu PZPN; w IX/140 dokładnego brzmienia nie odczytano).
// Na szczeblu ZPN o dokończeniu decyduje wydział gier związku (regulaminy ZPN odsyłają do IX/140).
// Wynik meczu w silniku liczy się bez zmian — gra opisuje go jako złożony z dwóch części (do przerwania i dokończenie).
import { ksieguj } from "../ksiegaFinansow/ksiega";
import { dataGry } from "../extranet";
import { obsadaCentralna, szczebelPoziomu } from "../obsadaSedziowska";
import { zwiazekGracza } from "../generatorDyscypliny/organy";
import type { StanGry, Wynik } from "../types";
import { hasz, przepisyStan, type MeczPrzerwany } from "./typy";
import { zKlubem } from "../odmiana";

const KOSZT_DOKONCZENIA = [60000, 30000, 15000, 8000, 3000, 1500, 900, 600, 400, 300];

function powodPrzerwania(miesiac: number, maSwiatlo: boolean, l: number): string | null {
  const mozliwe: string[] = [];
  if (miesiac >= 5 && miesiac <= 9) mozliwe.push("burza z wyładowaniami nad stadionem");
  if (miesiac >= 10 || miesiac <= 2) mozliwe.push("gęsta mgła — sędzia nie widział bramek z koła środkowego");
  if (miesiac >= 11 || miesiac <= 3) mozliwe.push("intensywne opady śniegu — linie boiska niewidoczne");
  if (miesiac >= 4 && miesiac <= 10) mozliwe.push("ulewa — woda stanęła na murawie, piłka przestała się toczyć");
  if (maSwiatlo && (miesiac >= 9 || miesiac <= 4)) mozliwe.push("awaria oświetlenia — zgasła część masztów");
  return mozliwe.length ? mozliwe[Math.floor(l * mozliwe.length)] : null;
}

/** Wynik do chwili przerwania (gole ze zdarzeń meczu, ograniczone wynikiem końcowym). */
function wynikDoMinuty(w: Wynik, min: number): [number, number] {
  let d = 0, g = 0;
  for (const z of w.zdarzenia ?? []) if ((z.typ === "gol" || z.typ === "samoboj") && z.min <= min) { if (z.klubId === w.dom) d++; else if (z.klubId === w.gosc) g++; }
  return [Math.min(d, w.gd), Math.min(g, w.gg)];
}

/** Po meczu gracza (kolejka r): rzadko sędzia przerywa spotkanie; dokończenie następnego dnia albo w najbliższym terminie. */
export function meczPrzerwanyPoKolejce(s: StanGry, w: Wynik | undefined, r: number): string[] {
  const k = s.kluby[s.mojKlub]; if (!w || !k || w.walkower || w.anulowany) return [];
  const st = przepisyStan(s);
  if ((st.przerwane ?? []).some((p) => p.sezon === s.sezon && p.kolejka === r)) return [];
  const l = hasz("przerwany", s.sezon, r, w.dom, w.gosc);
  if (l > 0.005) return []; // ok. 0,5% meczów — w sezonie zdarza się rzadko
  const dom = w.dom === s.mojKlub;
  const gosp = s.kluby[w.dom];
  const d = dataGry(s); const miesiac = d.getMonth() + 1;
  const powod = powodPrzerwania(miesiac, !!gosp?.oswietlenie, hasz("powod", s.sezon, r));
  if (!powod) return [];
  const minuta = 20 + Math.floor(hasz("min", s.sezon, r, w.dom) * 66);
  const [pd, pg] = wynikDoMinuty(w, minuta);
  const sz = szczebelPoziomu(s, k.poziom);
  const organ = obsadaCentralna(sz) ? "Departament Rozgrywek Krajowych PZPN" : `Wydział Gier ${zwiazekGracza(s).dop}`;
  // pogoda i awaria światła: zwykle dzień następny przy świetle dziennym; gdy warunki nie pozwalają — najbliższy wolny termin
  const dokonczenie = hasz("dzien", s.sezon, r) < 0.7 ? "następnego dnia przy świetle dziennym" : "w najbliższym wolnym terminie (środa)";
  const koszt = dom ? KOSZT_DOKONCZENIA[Math.min(KOSZT_DOKONCZENIA.length - 1, k.poziom - 1)] : 0;
  if (koszt) { k.kasa -= koszt; ksieguj(s, k.id, -koszt, "kosztyMeczowe"); } // księga (1.4.2): dokończenie meczu
  const rywal = s.kluby[dom ? w.gosc : w.dom]?.nazwa ?? "rywal";
  const p: MeczPrzerwany = { sezon: s.sezon, kolejka: r, rywal, dom, minuta, powod, wynikPrzerwania: `${pd}:${pg}`, wynikKoncowy: `${w.gd}:${w.gg}`, dokonczenie, koszt, organ };
  (st.przerwane ??= []).unshift(p); st.przerwane = st.przerwane.slice(0, 20);
  return [`⛈ Mecz ${zKlubem(rywal)} przerwany w ${minuta}. minucie (${powod}) przy wyniku ${pd}:${pg}. ${organ} zarządził dokończenie ${dokonczenie} — od minuty przerwania, z zachowaniem wyniku. Po dokończeniu: ${w.gd}:${w.gg}.${koszt ? ` Jako gospodarz pokrywacie koszty dokończenia (noclegi sędziów, delegata i gości): ${koszt.toLocaleString("pl-PL")} zł.` : ""}`];
}
