// Akustyka meczu: pogłos zależny od wielkości i zadaszenia stadionu (profil z pojemności — data/pojemnosci.ts →
// klub.pojemnosc), od wypełnienia (ludzie pochłaniają) i od pogody z generatorPogody:
//  • deszcz — szum kropel maskuje ogon pogłosu, mokre powietrze szybciej gasi wysokie w dali (ciemniej),
//  • wiatr — porywy rozmywają dyskretne echo (turbulencja), „niosą” dźwięk (kołysanie źródeł), gaszą wysokie,
//  • śnieg — pokrywa i płatki pochłaniają: krótszy, ciemny pogłos (słynna „cisza po śniegu”),
//  • mgła — wilgoć: ciemniej w dali; mróz — powietrze suche, ale wolniejszy dźwięk (echo później),
//  • temperatura — prędkość dźwięku c = 331,3 + 0,606·T przesuwa echo od trybuny naprzeciw.
import { zakres } from "../dsp";
import { rt60Przy, type ProfilStadionu } from "../profil";
import type { Akustyka, PogodaDzwieku } from "./typy";

export function akustykaMeczu(p: ProfilStadionu, widzow: number, pg: PogodaDzwieku): Akustyka {
  const zap = zakres(widzow / Math.max(1, p.pojemnosc), 0, 1);
  const wiatr = zakres(pg.wiatrKmh / 50, 0, 1.4), poryw = zakres((pg.porywyKmh - pg.wiatrKmh) / 40, 0, 1);
  const pada = pg.kod === "deszcz" || pg.kod === "sztorm" ? zakres(0.3 + pg.opadMm / 15, 0.3, 1.2) : 0;
  const snieg = pg.kod === "snieg" ? 1 : 0, mgla = pg.kod === "mgla" ? 1 : zakres(pg.mgla / 2, 0, 1);
  let rt = rt60Przy(p, zap);
  rt *= 1 - 0.32 * snieg * (1 - p.dach * 0.6); // śnieg na otwartych trybunach pochłania, pod dachem mniej
  rt *= 1 - 0.1 * pada; // ogon tonie w szumie deszczu (efektywnie krótszy)
  const ciemno = zakres(0.2 * pada + 0.35 * snieg + 0.15 * mgla + 0.12 * wiatr, 0, 0.7);
  const lpPoglosu = 9500 * (1 - ciemno) * (0.75 + 0.25 * (1 - p.ciemnosc));
  const mokro = zakres(1 - 0.18 * pada - 0.25 * snieg - 0.12 * wiatr + 0.15 * p.dach * (1 - zap), 0.45, 1.25);
  const powietrze = 1 + 0.25 * pada + 0.2 * mgla + 0.3 * wiatr + 0.15 * snieg;
  const c = 331.3 + 0.606 * zakres(pg.temp, -25, 40);
  const echo = zakres(1 - 0.55 * Math.max(wiatr, poryw) - 0.2 * pada, 0.25, 1);
  const kolysanie = (wiatr * 2.5 + poryw * 3) * (1 - p.dach * 0.7);
  const opis = [
    rt >= 2 ? "misa z dachem — długi, gęsty pogłos" : rt >= 1 ? "średni obiekt — słyszalny pogłos trybun" : "otwarte boisko — krótki pogłos, echo od budynków",
    pada > 0 ? "deszcz maskuje ogon i gasi dal" : "", snieg ? "śnieg pochłania — głucho" : "", wiatr > 0.5 ? "wiatr rozmywa echo i niesie dźwięk" : "", mgla > 0.4 ? "mgła — przytłumiona dal" : "",
  ].filter(Boolean).join("; ");
  return { rt60: Math.max(0.25, rt), mokro, lpPoglosu, powietrze, kolysanie, c, echo, opis };
}

/** Profil dla odpowiedzi impulsowej z poprawką pogody (pogłos z ConvolverNode / splot w mikserze offline). */
export function profilPogody(p: ProfilStadionu, a: Akustyka, zap: number): ProfilStadionu {
  const bazowy = rt60Przy(p, zap), mn = bazowy > 0 ? a.rt60 / bazowy : 1;
  return {
    ...p,
    rt60Pusty: p.rt60Pusty * mn,
    ciemnosc: zakres(p.ciemnosc + (1 - a.lpPoglosu / 9500) * 0.5, 0, 0.95),
    echo: { ...p.echo, t: p.echo.t * (343 / a.c), g: p.echo.g * a.echo },
  };
}
