// Wpisy kalendarza miesiąca (mecze, pauzy, okna transferowe, baraże, święta, życie klubu, kolejne sezony, kadry, okres
// przygotowawczy z obozem i sparingami, budowy, negocjacje) — JEDNA funkcja dla kariery menedżera i zawodnika
// (KalendarzMiesiac w obu trybach; scripts/kalendarz-zawodnika i parytet-trybow porównują jej wynik dla tego samego świata).
import { dateKolejki, kalendarzSzczebla, oknoTransferowe } from "../engine/kalendarz";
import { dataOkresu } from "../engine/okres";
import { ileKolejek, kalMojejLigi } from "../engine/sezon";
import type { StanGry } from "../engine/types";
import type { MeczKarty } from "./mecz/KartaMeczu";
import { przepisyLigi } from "../engine/generatorAwansowSpadkow";
import { terminyBarazy } from "../engine/generatorAwansowSpadkow/wydarzenia";
import { nazwaLigi } from "../data/nazwyLigOficjalne";
import { godzinaMeczuRealna } from "../engine/generatorZywegoSwiata/godziny";
import { swietaRoku } from "../engine/generatorZywegoSwiata/pora";
import { kalendarzKlubu, terminyZdarzen } from "../engine/generatorZyciaKlubu";
import { wpisyKadrKalendarza } from "../engine/reprezentacjeKlubu";
import { terminySztabu } from "../engine/generatorSztabu/sztabWGrze";

export const kluczKalendarza = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
/** Przewijanie kalendarza: miesiąc o `o` dalej/wcześniej (‹ › o 1, « » o 12 — kolejne lata bez ograniczeń; test: scripts/latka119a). */
export const przesunMiesiac = (d: Date, o: number) => new Date(d.getFullYear(), d.getMonth() + o, 1);
/** mecz → dotknięcie otwiera kartę meczu (relacja / zapowiedź); sparing → karta sparingu (KalendarzMiesiac: kartaSparingu) */
export type WpisKalendarza = { ikona: string; tekst: string; kolor?: string; mecz?: MeczKarty; sparing?: NonNullable<StanGry["okres"]>["sparingi"][number] };
/** Kolory wpisów — paleta UI (K ze styl.ts) podawana przez komponent; moduł zostaje bez zależności od stylów. */
export interface KoloryKalendarza { zielony: string; czerwony: string; akcent: string; szary: string }

export function zdarzeniaKalendarza(s: StanGry, dzis: Date, K: KoloryKalendarza): Map<string, WpisKalendarza[]> {
  const klucz = kluczKalendarza;
  const k = s.kluby[s.mojKlub];
  const liga = s.ligi[k.poziom - 1];
  const m = new Map<string, WpisKalendarza[]>();
  const dodaj = (d: Date, w: WpisKalendarza) => { const x = klucz(d); m.set(x, [...(m.get(x) ?? []), w]); };
  const n = ileKolejek(s);
  const kal = kalendarzSzczebla(liga?.nazwa ?? "", liga?.poziom ?? 1);
  for (let kol = 0; kol < (liga?.terminarz.length ?? 0); kol++) {
    const para = liga.terminarz[kol].find(([a, b]) => a === s.mojKlub || b === s.mojKlub);
    const d = dateKolejki(s.sezon, n, kol, kal);
    if (!para) { dodaj(d, { ikona: "⏸", tekst: `${kol + 1}. kolejka — pauza` }); continue; }
    // dzień meczu (sobota/niedziela) jak w planie tygodnia
    let h = 0; for (const c of para[0]) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const dzien = (h + (liga.poziom <= 3 ? kol : 0)) % 2 === 0 ? 5 : 6;
    const sob = new Date(d); void dzien; // data meczu = data kolejki (tak samo liczy plan tygodnia)
    const dom = para[0] === s.mojKlub, rywal = s.kluby[dom ? para[1] : para[0]];
    const w = liga.wyniki[kol]?.find((x) => x && (x.dom === s.mojKlub || x.gosc === s.mojKlub));
    const wynik = w ? ` — ${w.gd}:${w.gg}` : "";
    let godzM = ""; try { const g = godzinaMeczuRealna(s, para[0], kol, sob); godzM = ` · ${g.godz}${g.swiatla ? " (pod światłami)" : ""}`; } catch { /* bez godziny */ }
    dodaj(sob, { mecz: { dom: para[0], gosc: para[1], wynik: w ?? null, liga, kolejka: kol, rozgrywki: nazwaLigi(liga.nazwa) }, ikona: dom ? "🏟" : "🚌", tekst: `${kol + 1}. kolejka${godzM}: ${dom ? "u siebie z" : "na wyjeździe:"} ${rywal?.nazwa ?? "?"}${wynik}`, kolor: w ? (dom ? (w.gd > w.gg ? K.zielony : w.gd < w.gg ? K.czerwony : K.akcent) : (w.gg > w.gd ? K.zielony : w.gg < w.gd ? K.czerwony : K.akcent)) : undefined });
    if (oknoTransferowe(s.sezon, n, kol, false, k.poziom, kalMojejLigi(s)).otwarte && !oknoTransferowe(s.sezon, n, kol + 1, false, k.poziom, kalMojejLigi(s)).otwarte) dodaj(sob, { ikona: "🔒", tekst: "Ostatni tydzień okna transferowego" });
  }
  for (const b of wpisyBarazyKalendarz(s)) dodaj(b.data, { ikona: b.ikona, tekst: b.tekst, kolor: K.akcent }); // generatorAwansowSpadkow: baraże
  // święta państwowe i kościelne (terminarz amatorów, długie weekendy) — generatorZywegoSwiata/pora
  for (let r = s.sezon; r <= s.sezon + 4; r++) for (const sw of swietaRoku(r)) dodaj(sw.data, { ikona: "🎌", tekst: `${sw.nazwa} — ${sw.uwaga}`, kolor: K.szary });
  // życie klubu (generatorZyciaKlubu): walne/zgromadzenie, jubileusz, terminy urzędowe, stałe daty i zaplanowane łańcuchy zdarzeń
  for (const sz of [s.sezon, s.sezon + 1]) for (const w of kalendarzKlubu(s, s.mojKlub, sz)) { const [r, mm, dd] = w.data.split("-").map(Number); dodaj(new Date(r, mm - 1, dd), { ikona: "🏛", tekst: w.tytul, kolor: w.waga >= 3 ? K.akcent : K.szary }); }
  for (const w of terminyZdarzen(s, s.sezon, s.sezon + 1)) dodaj(w.data, { ikona: w.ikona, tekst: w.tekst, kolor: K.szary });
  // kolejne sezony: planowe terminy kolejek (wg kalendarza szczebla) — pary po losowaniu terminarza
  for (let dz = 1; dz <= 3; dz++) {
    for (let kol = 0; kol < n; kol++) {
      const d = dateKolejki(s.sezon + dz, n, kol, kal);
      if (!m.has(klucz(d))) dodaj(d, { ikona: "⚽", tekst: `${kol + 1}. kolejka sezonu ${s.sezon + dz}/${String((s.sezon + dz + 1) % 100).padStart(2, "0")} (planowo; rywal po losowaniu terminarza)`, kolor: K.szary });
    }
  }
  // reprezentacje (engine/reprezentacjeKlubu): okna FIFA wg kalendarza FIFA 2026–2030, powołania i powroty zawodników klubu
  // (wszystkie federacje), mecze Polski, turnieje finałowe kadr A
  try {
    const dI = `${dzis.getFullYear()}-${String(dzis.getMonth() + 1).padStart(2, "0")}-${String(dzis.getDate()).padStart(2, "0")}`;
    for (const w of wpisyKadrKalendarza(s, dI)) { const [r, mm, dd] = w.data.split("-").map(Number); dodaj(new Date(r, mm - 1, dd), { ikona: w.ikona, tekst: w.tekst, kolor: w.waga >= 3 ? K.akcent : w.waga === 1 ? K.szary : undefined }); }
  } catch { /* brak danych reprezentacji — kalendarz bez wpisów kadr */ }
  if (s.okres) {
    const o = s.okres;
    for (let d = 0; d < o.dniUrlopu + o.dniPrzygotowan; d++) {
      const dt = dataOkresu(s, d);
      if (d === 0) dodaj(dt, { ikona: "🏖", tekst: `Początek ${o.rodzaj === "lato" ? "letniego" : "zimowego"} okresu — urlop` });
      if (d === o.dniUrlopu) dodaj(dt, { ikona: "🏃", tekst: "Start przygotowań" });
    }
    if (o.oboz) for (let d = 0; d < o.oboz.dni; d++) dodaj(dataOkresu(s, o.oboz.od + d), { ikona: "⛺", tekst: d === 0 ? "Obóz — wyjazd" : "Obóz" });
    for (const sp of o.sparingi) dodaj(dataOkresu(s, sp.dzien), { ikona: "🤝", tekst: `Sparing: ${sp.rywal}${sp.wynik ? ` — ${sp.wynik}` : ""}`, sparing: sp });
  }
  // sztab i personel (łatka 1.15, generatorSztabu/sztabWGrze): egzaminy kursów, staże, końce umów, decyzje, pauza trenera, urodziny
  try { for (const w of terminySztabu(s, dzis)) dodaj(w.data, { ikona: w.ikona, tekst: w.tekst, kolor: w.waga >= 3 ? K.akcent : w.waga === 1 ? K.szary : undefined }); } catch { /* stary zapis bez personelu */ }
  for (const b of s.budowy ?? []) { const d = new Date(dzis); d.setDate(d.getDate() + Math.max(0, b.dniRazem + b.opoznienie - b.dniMinelo)); dodaj(d, { ikona: "🏗", tekst: `Planowany odbiór: ${b.nazwa}` }); }
  for (const ng of s.negocjacje ?? []) if (ng.odpowiedz < 1e6 && ng.etap !== "zakonczona" && ng.etap !== "zerwana") {
    const d = new Date(dzis); d.setDate(d.getDate() + Math.max(0, ng.odpowiedz - (s.licznikDni ?? 0)));
    const z = s.zawodnicy[ng.zawodnikId]; dodaj(d, { ikona: "📨", tekst: `Odpowiedź w negocjacjach: ${z?.imie} ${z?.nazwisko}` });
  }
  return m;
}

/** Wpisy do kalendarza: etapy baraży ligi gracza (po ostatniej kolejce) i jego mecze barażowe na żywo z wynikiem
 *  (dogrywka, rzuty karne). Hak w zdarzeniaKalendarza (KalendarzMiesiac w obu trybach). */
export function wpisyBarazyKalendarz(s: StanGry): { data: Date; ikona: string; tekst: string }[] {
  const k = s.kluby[s.mojKlub]; const liga = k ? s.ligi[k.poziom - 1] : undefined; if (!liga) return [];
  let p: ReturnType<typeof przepisyLigi>; try { p = przepisyLigi(s, liga.poziom); } catch { return []; }
  const n = ileKolejek(s); const ost = dateKolejki(s.sezon, n, Math.max(0, liga.terminarz.length - 1), kalendarzSzczebla(liga.nazwa, liga.poziom));
  const out = [...terminyBarazy(ost, p.baraze.oAwans).map((x) => ({ ...x, ikona: "⚔️", tekst: `Baraże o awans: ${x.tekst}` })),
    ...terminyBarazy(ost, p.baraze.oUtrzymanie).map((x) => ({ ...x, ikona: "🛡", tekst: `Baraż o utrzymanie: ${x.tekst}` }))];
  const b = s.barazeGracza?.sezon === s.sezon ? s.barazeGracza : null;
  if (b) b.mecze.forEach((m, i) => { const d = new Date(ost); d.setDate(d.getDate() + 4 + i * 3);
    out.push({ data: d, ikona: "🔥", tekst: `${b.nazwa} — ${m.runda}${m.noga ? ` (${m.noga}. mecz)` : ""}: ${s.kluby[m.dom]?.nazwa ?? m.dom} — ${s.kluby[m.gosc]?.nazwa ?? m.gosc}${m.wynik ? ` ${m.wynik}` : " (na żywo z pulpitu)"}` }); });
  return out;
}
