// Przyśpiewki na trybunach: dobór do sytuacji (wynik, derby/kosa, zgoda). Zasada 40: na trybunę trafiają tylko teksty
// dopuszczone filtrem treści (generatorKibicow/tekst.ts) — maskowanie zostaje jako siatka bezpieczeństwa.
import { PRZYSPIEWKI } from "../data/przyspiewki";
import type { Klub } from "./types";
import { dopMiasta, maskuj, trescDozwolona } from "./generatorKibicow/tekst";
import { daneDopingu, realnaPrzyspiewka } from "./generatorKibicow/doping";
import { Los } from "./generatorKibicow/los";
import { przyNowejGrze } from "./resetModulow";
import { rnd } from "./losuj"; // P43: losowość meczu z ziarnem (poza meczem — Math.random)

const WULGARNE = /\b(s?kurw\w*|chuj\w*|huj\w*|wy?pierd\w*|spierd\w*|pierd\w*|jeb\w*|zajeb\w*|wyjeb\w*|pojeb\w*|pizd\w*|cip\w*|dziwk\w*|cwel\w*|pedał\w*|pedal\w*|ciot\w*|kutas\w*|fiut\w*|dup[aąey]\w*|szmat\w*|gówn\w*|gown\w*|sraj\w*|srać\w*)/giu;
/** Wulgaryzmy wykropkowane: „k…a" (pierwsza i ostatnia litera). */
export function cenzura(t: string): string {
  return maskuj(t); // wspólne maskowanie generatora kibiców: „k***a”
}
/** Wersja do odczytu głosem — wulgaryzmy pominięte. */
export const doGlosu = (t: string) => t.replace(WULGARNE, "…").replace(/\p{L}*\*{2,}\p{L}*/gu, "…");

const dla = (k: Klub) => daneDopingu(k.nazwa)?.przyspiewki ?? [];

/** Przyśpiewka pasująca do chwili: na rywala (derby/kosa), zgodowa, albo doping/okrzyk/miasto. Zwraca tekst ocenzurowany lub null. */
const _ostatnie = new Map<string, Set<string>>();
przyNowejGrze(() => _ostatnie.clear()); // łatka 1.19 (pkt 21): bez pamięci poprzedniej gry (niedawne przyśpiewki)
export function przyspiewka(k: Klub, rywal: Klub, o: { derby: boolean; zgoda: boolean; kosa?: boolean; wynik: number }): string | null {
  // tylko przyśpiewki dopuszczone przez filtr treści generatora kibiców (zasada 40: bez wulgaryzmów, przemocy, policji,
  // narkotyków, polityki, religii i obelg, bez urwanych fragmentów); „na rywala” — wyłącznie te o DZISIEJSZYM rywalu
  const ost = (_ostatnie.get(k.nazwa) ?? new Set<string>()); _ostatnie.set(k.nazwa, ost);
  const t = realnaPrzyspiewka(new Los(Math.floor(rnd() * 4294967296)), k, rywal, { wynik: o.wynik, min: 0, derby: o.derby, zgoda: o.zgoda, kosa: o.kosa }, ost);
  if (ost.size > 10) ost.delete(ost.values().next().value as string); // bez powtórek tej samej pieśni w krótkim odstępie
  return t;
}
export const hymnKlubu = (k: Klub) => PRZYSPIEWKI[k.nazwa]?.hymn;
export const ilePrzyspiewek = (k: Klub) => dla(k).length;

const krot = (k: Klub) => k.nazwa.split(" ").filter((w) => w.length > 2 && !/^(KS|MKS|GKS|LKS|LZS|TS|SKS|KP|MZKS|ZKS|FC|II|III|Sp)$/.test(w))[0] ?? k.nazwa;
/** Gniazdowy (prowadzący młyn) wymyśla przyśpiewkę NA POCZEKANIU — pod sytuację w meczu. Wulgaryzmy wykropkowane. */
export function improwizacja(k: Klub, r: Klub, c: { wynik: number; min: number; strzelec?: string; bramkarzRywala?: string; sedzia?: string; derby?: boolean; przerwa?: boolean }): string {
  const K = krot(k), R = krot(r), M = k.miasto, MR = r.miasto;
  const pula: string[] = [];
  if (c.strzelec) pula.push(`${c.strzelec}, ${c.strzelec} — strzela nam gola, ${c.strzelec}!`, `Kto strzelił bramkę? ${c.strzelec}! Kto tu rządzi? ${K}!`, `Ole, ole, ${c.strzelec} — cała trybuna śpiewa dla ciebie!`);
  if (c.bramkarzRywala && c.wynik > 0) pula.push(`${c.bramkarzRywala}, ${c.bramkarzRywala}, gdzie ty masz ręce?`, `Bramkarz gości — dziurawy jak sito!`);
  if (c.sedzia) pula.push(`Sędzia, sędzia, gdzie masz gwizdek? Kalosz nie sędzia!`, `${c.sedzia} — okulary kup sobie!`);
  if (c.przerwa) pula.push(`Druga połowa — gramy dla miasta! Dawaj, ${K}, jeszcze raz!`, `Czterdzieści pięć minut — zostaw serce na murawie!`);
  if (c.wynik > 0) pula.push(`Prowadzi ${K}, a ${R} płacze!`, `${R}, ${R}, jedziecie do domu z niczym!`, `Jeszcze jeden, jeszcze jeden — ${K}!`);
  else if (c.wynik < 0) pula.push(`${K} walczy, ${K} gra — my jesteśmy z wami do końca!`, `Nie poddawać się! Całe miasto jest z wami!`, `Chłopaki, podnieście głowy — jeszcze wszystko przed nami!`);
  else pula.push(`Dalej, ${K}, strzel tego gola!`, `${M}, ${M}, ${M} — tylko ${K}!`, `Hej, ${K}, my jesteśmy z wami!`);
  if (c.derby) pula.push(`${R} to wieś, ${M} to stolica!`, ...(dopMiasta(MR) ? [`Kto nie skacze, ten z ${dopMiasta(MR)}!`] : []), `${R}, ${R}, nic was nie słychać!`);
  if (c.min >= 85 && c.wynik >= 0) pula.push(`Ostatnie minuty — wszyscy razem, głośniej!`, `Jeszcze chwila — ${K} do końca!`);
  const czyste = pula.filter(trescDozwolona); // zasada 40: improwizacja też przez filtr treści (np. przydomek klubu)
  return cenzura((czyste.length ? czyste : pula)[Math.floor(rnd() * (czyste.length || pula.length))]);
}
