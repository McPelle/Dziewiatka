// Plan dźwięku meczu z żywego stanu gry — korzysta z istniejących generatorów zamiast liczyć od zera:
//  • generatorKibicow: atmosferaMeczu (głośność, nastrój), relacjaMeczu (zgoda → wspólny doping, kosa/derby),
//  • generatorPogody: warunkiMeczuKlubu (wiatr, porywy, opad, temperatura, mgła o godzinie meczu),
//  • generatorSedziow: obsadaNaMecz (sędzia główny: DNA + styl → gwizdek),
//  • profil stadionu (pojemność z data/pojemnosci.ts przez klub.pojemnosc, trybuny z projektTrybuny), kultura trybun (flagi.ts).
// Każdy generator w osobnym try/catch — brak danych = rozsądna wartość domyślna (stare zapisy, kluby bez danych).
import type { StanGry } from "../../../engine/types";
import { atmosferaMeczu, relacjaMeczu } from "../../../engine/generatorKibicow";
import { warunkiMeczuKlubu } from "../../../engine/generatorPogody";
import { obsadaNaMecz } from "../../../engine/generatorSedziow";
import { kulturaTrybun } from "../../../engine/flagi";
import { dnaOsoby } from "../../../engine/dna";
import { profilStadionu, type KodPogody } from "../profil";
import { planDopingu } from "./dopingRytm";
import { stronaSektoraGosci } from "../../../data/ksztaltyStadionow";
import { stylGwizdka } from "./sedzia";
import type { PlanDzwieku } from "./typy";
import { dnaTreneraGracza } from "../../wiekOsoby";

const KODY: KodPogody[] = ["slonce", "pochmurno", "wiatr", "deszcz", "sztorm", "snieg", "mroz", "mgla", "upal"];
const proba = <T,>(f: () => T, d: T): T => { try { return f() ?? d; } catch { return d; } };

/** DNA trenera klubu: trener gracza (s.trenerDna), trener AI (klub.trenerDna z zapewnijDna) albo trwały klucz klubu. */
function dnaTrenera(s: StanGry, klubId: string): number {
  const k = s.kluby[klubId] as { trenerDna?: number } | undefined;
  if (klubId === s.mojKlub) return dnaTreneraGracza(s);
  return k?.trenerDna ?? dnaOsoby("trener", `klub:${klubId}`);
}

export interface MeczDoPlanu { dom: { klubId: string }; gosc: { klubId: string }; sektorGosci?: number; puchar?: { nazwa: string }; bezp?: { derby: boolean }; min?: number; gd?: number; gg?: number }
export interface OpcjePlanu { widzow: number; pogoda?: string; godz?: string; noc?: boolean }

export function planDzwieku(s: StanGry, m: MeczDoPlanu, o: OpcjePlanu): PlanDzwieku {
  const kd = s.kluby[m.dom.klubId], kg = s.kluby[m.gosc.klubId];
  const klucz = `${kd.id}:${kd.stadion ?? kd.nazwa}`;
  const tr = kd.trybuny ?? [];
  const zadaszenie = tr.length ? (tr.some((t) => t.zadaszenie === "pelne") ? "pelne" : tr.some((t) => t.zadaszenie !== "brak") ? "czesciowe" : "brak") : (kd.poziom <= 1 ? "pelne" : kd.poziom <= 3 ? "czesciowe" : "brak");
  const widzow = Math.max(0, Math.round(o.widzow));
  const gosci = Math.min(widzow, Math.max(0, Math.round(m.sektorGosci ?? 0)));
  // pogoda o godzinie meczu (generatorPogody); kod z widoku meczu ma pierwszeństwo (prognoza mogła się zmienić)
  const w = proba(() => warunkiMeczuKlubu(s, kd.id, { zTerminem: false }), null);
  const kod = (KODY.includes(o.pogoda as KodPogody) ? o.pogoda : w?.kod ?? "slonce") as KodPogody;
  const pogoda = { kod, wiatrKmh: w?.dzien.wiatr ?? (kod === "wiatr" || kod === "sztorm" ? 35 : 10), porywyKmh: w?.dzien.porywy ?? 20, opadMm: w?.dzien.opad ?? (kod === "deszcz" ? 6 : 0), temp: w?.temp ?? 12, mgla: w?.dzien.mgla ?? (kod === "mgla" ? 2 : 0) };
  const rel = proba(() => relacjaMeczu(s, kd, kg), { typ: "neutralna" as const, napiecie: 0.2, wspolnyDoping: false });
  const atm = proba(() => atmosferaMeczu(s, kd, kg, { widzowie: widzow, wynik: (m.gd ?? 0) - (m.gg ?? 0), min: m.min ?? 0, pogoda: kod, relacja: rel }), { glosnosc: 40, nastroj: "wsparcie", napiecie: 0.2 } as { glosnosc: number; nastroj: string; napiecie: number });
  const kul = proba(() => kulturaTrybun(s, kd), null);
  const p = profilStadionu({ klucz, pojemnosc: kd.pojemnosc, poziom: kd.poziom, zadaszenie, nazwaKlubu: kd.nazwa, miasto: kd.miasto, mlyn: kul?.gniazdowy, zapal: kul?.pirotechnika });
  const doping = planDopingu({ klucz: kd.id, nazwa: kd.nazwa, tempo: p.tempo, mlyn: p.mlyn, beben: p.beben, bebny: p.bebny, widzow, gosci, kluczGosci: kg?.id, nazwaGosci: kg?.nazwa, nastroj: atm.nastroj, glosnosc: atm.glosnosc, relacja: rel.typ });
  // sędzia główny z obsady (DNA + styl z generatorSedziow)
  const ob = proba(() => obsadaNaMecz(s, kd.id, kg.id, { puchar: m.puchar ? (/Puchar Polski/i.test(m.puchar.nazwa) ? "polski" : "woj") : undefined, derby: !!m.bezp?.derby }), null);
  const sedzia = { ...stylGwizdka(ob?.glowny.dna ?? `sedzia:${s.sezon}:${s.kolejka}:${kd.id}`, ob?.glowny.styl ?? {}), klucz: ob ? `sedzia:${ob.glowny.dna}` : `sedzia:${s.sezon}:${s.kolejka}:${kd.id}` };
  const godzS = o.godz ?? w?.godz ?? "15:00", [hh, mm] = godzS.split(":").map((x) => Number(x) || 0);
  const data = w ? new Date(w.nr * 86400000) : new Date(Date.UTC(2026, 8, 12));
  return {
    klucz, pojemnosc: kd.pojemnosc, poziom: kd.poziom, widzow, gosci, mlynZa: stronaSektoraGosci(kd.nazwa) === "W" ? "zaBramkaP" : "zaBramkaL", zadaszenie, nazwaKlubu: kd.nazwa,
    trybuny: tr.map((t) => ({ strona: t.strona, sektor: t.sektor, miejsca: t.miejsca, zadaszenie: t.zadaszenie })),
    pogoda, atmosfera: { glosnosc: atm.glosnosc, nastroj: atm.nastroj, napiecie: atm.napiecie, relacja: rel.typ }, doping, sedzia,
    // głos trenera = DNA trenera (sztab „trener” albo trwały klucz klubu)
    trenerzy: { dom: `trener:${dnaTrenera(s, kd.id)}`, gosc: `trener:${dnaTrenera(s, kg.id)}` },
    godzina: hh + mm / 60, dzienTygodnia: data.getUTCDay(), miesiac: data.getUTCMonth(), noc: !!o.noc,
  };
}
