// 24 — Wyjazdy na mecze (2.0.6 B): odległość drogowa (data/miasta: odlegloscDrogowa), środek transportu wg szczebla
// (autokar klubowy, bus, prywatne auta, w Ekstraklasie na najdalsze wyjazdy czarter), nocleg przed meczem na dalekich
// trasach, zbiórka, posiłek przedmeczowy, miejsce w autokarze (starszyzna z tyłu, najmłodsi przy sprzęcie), czym zajmuje
// się drużyna w drodze. Skutek: długa podróż bez noclegu zabiera kondycję. Oba tryby — te same wyjazdy dla każdej osoby.
import type { StanGry, Zawodnik } from "../types";
import { odlegloscDrogowa } from "../../data/miasta";
import { rng } from "../generatorWydarzen/los";
import { najblizszeMecze } from "../statystykiLigowe/kartki";
import { stazWKlubie } from "../kapitanowie";
import { cl, dataB, decydujeGracz, logB, losB, pelne, txtB, wSeniorach } from "./stan";
import { tekstB } from "./rozmowy";
import type { OsobaB, WyjazdB } from "./typy";

export interface PlanWyjazdu { rywal: string; km: number; godz: number; transport: string; nocleg: boolean; zbiorka: string; posilek: string; zmeczenie: number }

/** Plan wyjazdu klubu na mecz z rywalem (deterministyczny: klub, rywal, sezon). */
export function planWyjazdu(s: StanGry, klubId: string, rywalId: string): PlanWyjazdu | null {
  const k = s.kluby[klubId], r = s.kluby[rywalId]; if (!k || !r) return null;
  const km = Math.max(5, odlegloscDrogowa(k.miasto, r.miasto, k.woj, r.woj));
  const los = rng(`wyjazd|${klubId}|${rywalId}|${s.sezon}`); // plan klubu — niezależny od ziarna kariery (ten sam w każdym świecie)
  const p = k.poziom;
  const czarter = p === 1 && km >= 500 && los.szansa(0.3);
  const transport = czarter ? "lot czarterowy i autokar z lotniska" : p <= 3 ? "klubowy autokar" : p <= 5 ? (los.szansa(0.6) ? "wynajęty autokar" : "dwa busy klubowe") : km > 60 ? "bus i kilka prywatnych aut" : "prywatne auta (zrzutka na paliwo)";
  const predkosc = czarter ? 250 : /autokar/.test(transport) ? 70 : 75;
  const godz = Math.round((km / predkosc) * 10) / 10;
  const nocleg = !czarter && ((p <= 3 && km >= 350) || (p === 4 && km >= 300 && los.szansa(0.5)));
  const godzMeczu = p <= 2 ? 18 : p <= 4 ? 16 : 15;
  const wyjazdH = Math.max(6, Math.floor(godzMeczu - godz - 3));
  const zbiorka = nocleg ? "dzień wcześniej o 14:00" : `${wyjazdH}:${los.szansa(0.5) ? "00" : "30"}`;
  const posilek = p <= 3 ? los.wybierz(["makaron z kurczakiem i ryż 3,5 godziny przed meczem", "omlet, owsianka i makaron w hotelu", "ryż, indyk i warzywa na parze"]) : p <= 6 ? los.wybierz(["obiad w przydrożnym barze — schabowy zakazany przez trenera", "kanapki i banany w autokarze", "makaron w pizzerii przy trasie"]) : los.wybierz(["kanapki z domu", "batoniki i woda ze stacji benzynowej", "obiad u mamy kapitana przed wyjazdem"]);
  const zmeczenie = nocleg || czarter ? 0 : godz >= 5 ? 4 : godz >= 3 ? 2 : 0;
  return { rywal: r.nazwa, km, godz, transport, nocleg, zbiorka, posilek, zmeczenie };
}
/** Miejsce w autokarze: starszyzna (30+ lub kilka sezonów w klubie) z tyłu, najmłodsi z przodu przy sprzęcie. */
export function miejsceWAutokarze(s: StanGry, z: Zawodnik): string {
  if (z.wiek >= 30 || stazWKlubie(s, z) >= 4 || z.cechy?.includes("lider")) return "ostatni rząd — starszyzna drużyny";
  if (z.wiek <= 20) return "z przodu, przy torbach ze sprzętem (najmłodsi noszą piłki)";
  return "środek autokaru";
}

export function wyjazdyDnia(s: StanGry, z: Zawodnik, o: OsobaB): void {
  if (s.okres || !z.klubId || !wSeniorach(s, z) || z.kontuzja > 0) return;
  const d = dataB(s); if (d.getDay() !== 5 && d.getDay() !== 6) return; // w piątek (nocleg) albo w dniu meczu
  const m = najblizszeMecze(s, z.klubId, 1)[0]; if (!m || m.dom || m.kolejka !== s.kolejka) return;
  const klucz = `${s.sezon}|${m.kolejka}`;
  if (o.wyjazdy.some((w) => w.data.endsWith(klucz))) return;
  const p = planWyjazdu(s, z.klubId, m.rywal); if (!p) return;
  if (d.getDay() === 5 && !p.nocleg) return;
  const miejsce = miejsceWAutokarze(s, z); o.miejsceAutokar = miejsce;
  const w: WyjazdB = { data: `${txtB(d)} ${klucz}`, rywal: p.rywal, km: p.km, godz: p.godz, transport: p.transport, nocleg: p.nocleg, posilek: p.posilek, miejsce, zmeczenie: p.zmeczenie };
  const maxW = decydujeGracz(s, z.id) ? 20 : 4; o.wyjazdy.unshift(w); if (o.wyjazdy.length > maxW) o.wyjazdy.length = maxW;
  if (p.zmeczenie) z.kondycja = cl(z.kondycja - p.zmeczenie, 0, 100);
  const r = losB(s, "wyjTxt", z.id, klucz);
  const godzTxt = p.godz >= 1 ? `${String(p.godz).replace(".", ",")} h` : `${Math.round(p.godz * 60)} min`;
  logB(s, o, 24, "🚌", tekstB(s, "wyjazd", `wyj|${z.id}|${klucz}`, {
    godzina: p.zbiorka, transport: p.transport, km: p.km, rywalD: s.kluby[m.rywal]?.miasto || p.rywal, rywalN: p.rywal, czas: godzTxt,
    miejsceTxt: /autokar/.test(p.transport) ? `${pelne(z)}: ${miejsce}.` : "",
    noclegTxt: p.nocleg ? "Nocleg w hotelu przed meczem, odprawa wieczorem w sali konferencyjnej." : p.zmeczenie ? "Długa droga — nogi ciężkie po wyjściu z autokaru." : "",
    posilek: p.posilek, zajecie: r.wybierz(["starszyzna gra w karty", "ktoś śpi z kapturem na głowie", "słuchają muzyki w słuchawkach", "analiza rywala na tabletach", "kierownik puszcza stare skróty meczów"]),
  }), p.zmeczenie >= 4 || p.nocleg ? 2 : 1);
}
