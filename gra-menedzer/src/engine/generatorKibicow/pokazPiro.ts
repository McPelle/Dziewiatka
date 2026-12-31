// G38 (2.4.0): oprawa jako przedstawienie z kolejnością — najpierw płótno, potem fajerwerki, dym i race. Styl zależy od klubu, siła od rangi meczu, a gęsty dym zatrzymuje grę.
// ŹRÓDŁA (odczyt 31.12.2026): kolejność — sportowefakty.wp.pl/1286507 (Górnik, „baner… dziesiątki rac, a nad stadionem fajerwerki. Gęsty dym szybko spowił murawę”, przerwa krótka), 1187574 (Tychy: race i fajerwerki, dym, przerwa kilkanaście minut),
// 1217782 (Jagiellonia: płótno, żółty dym, potem race i przerwa), 1223077 (Śląsk, grudzień 2025: płótno, race, potem fajerwerki i kilka minut przerwy). Kary: zawszepomorze.pl (Arka 15 i 60 tys. zł), weszlo.com (Widzew 50 tys. zł i zakaz wyjazdu po ok. 10 min przerwy), trojmiasto.pl (Lechia 100 tys. zł: recydywa i długa przerwa).
// Jak często: raport PZPN o bezpieczeństwie 2021/22 (radiokielce.pl, plik „organizacja bezpieczeństwo DOiBI”) — pirotechnika na 14% meczów, przerwy w grze na 5,2%, głównie przez nią: przerywa mniej więcej co trzeci pokaz.
// MODEL: który klub ma jaki styl, ile sztuk, długość przerwy w minutach. Sam obraz — bez opisu środków.
import type { Los } from "./los";
import { hasz } from "./los";
import type { PirotechnikaOprawy, TypOkazji } from "./typy";
/** Minuty przerwy w grze przez dym z tej oprawy. */
export const przerwaPokazu = (o: object): number => (o as { render?: { pirotechnika?: PirotechnikaOprawy } }).render?.pirotechnika?.przerwa ?? 0;
export type StylPokazu = "race" | "dym" | "fajerwerki" | "stroboskopy";
/** Ulubiony sposób pokazu klubu: stały przez całą karierę. */
export const stylPokazu = (klub: string): StylPokazu => (["race", "race", "dym", "fajerwerki", "race", "stroboskopy", "dym"] as const)[hasz(`pokaz:${klub}`) % 7];
/** Ranga meczu 0…1 dla pokazu. */
export const rangaMeczu = (typ: TypOkazji, opis: string, poziom: number) => Math.min(1, (/^finał/i.test(opis) ? 1 : { derby: 0.9, mistrzostwo: 1, awans: 0.8, jubileusz: 0.8, wielki_mecz: 0.7, puchar: 0.6, zgoda: 0.5, pozegnanie_legendy: 0.4, start_sezonu: 0.45, koniec_sezonu: 0.45, utrzymanie: 0.5, pamiec: 0, prezentacja: 0.25 }[typ]) * (poziom <= 2 ? 1 : poziom <= 4 ? 0.75 : 0.45));
/** Uzupełnia pirotechnikę oprawy o fajerwerki, kolejność i przerwę w grze. */
export function ulozPokaz(L: Los, p: PirotechnikaOprawy, o: { klub: string; ranga: number; kibice: number; sila: number; barwa: string; gosc: boolean }): PirotechnikaOprawy {
  const st = stylPokazu(o.klub), duzo = o.kibice >= 900 && o.sila > 0.4, r = { ...p };
  if (st === "race") r.race = Math.min(120, Math.round(r.race * 1.3)); if (st === "dym" && L.szansa(0.8)) r.dym = o.barwa; if (st === "stroboskopy" && o.sila > 0.3) r.stroboskopy = true;
  if (duzo && !o.gosc && L.szansa((st === "fajerwerki" ? 0.75 : 0.28) * (0.35 + o.ranga))) r.fajerwerki = L.int(6, 9) + Math.round(o.ranga * L.int(3, 9));
  r.kolej = [...(r.fajerwerki ? ["fajerwerki" as const] : []), ...(r.dym ? ["dym" as const] : []), "race"];
  // im więcej dymu, tym częściej sędzia czeka, aż boisko będzie widać
  const gest = r.race / 80 + (r.dym ? 0.4 : 0) + (r.fajerwerki ?? 0) / 16; if (gest > 0.35 && L.szansa(Math.min(0.62, gest * 0.15))) r.przerwa = Math.min(7, L.int(1, 2) + Math.round(gest * L.int(0, 2)));
  return r;
}
