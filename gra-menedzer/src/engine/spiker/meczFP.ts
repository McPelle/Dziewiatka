// 2.1.23 (spiker FP) — spiker zawodów w meczu 3D hali (futsal) i plaży: TEN SAM moduł co 11 × 11 (osoba z osoba.ts, własne zwroty,
// repertuar dopingu i podpis z przebieg.ts, KwestiaSpikera → ui/spiker/powiedzSpiker: głos roli „spiker” z nagłośnieniem w pogłosie
// obiektu, napisy NapisySpikera). Kwestie dopasowane do zasad dyscypliny (źródła tylko tu, w komentarzu):
// • futsal — FIFA Futsal Laws of the Game 2025/26: Przepis 3 (5 zawodników, w tym bramkarz, + rezerwowi; zmiany lotne bez
//   zgłaszania sędziemu, w strefie zmian), Przepis 5–6 (dwóch sędziów, trzeci sędzia i mierzący czas), Przepis 7 (2 × 20 minut,
//   zegar zatrzymywany — czas czystej gry, bez doliczonego czasu; jeden time-out 1 min na drużynę w każdej połowie), Przepis 13
//   (faule akumulowane — od 6. faulu drużyny w połowie rzut wolny bez muru z drugiego punktu karnego, 10 m);
// • plaża — Beach Soccer Laws of the Game 2024/25: Przepis 7 (3 tercje po 12 minut), Przepis 10 (mecz nie kończy się remisem:
//   dogrywka 3 minuty, potem rzuty z punktu karnego).
// Zasada 11 × 11 (Mecz3D / MeczNaZywo): spiker gospodarza ogłasza tylko gole gospodarzy (numer i imię → trybuny nazwisko); informacje
// porządkowe (time-out, faule akumulowane, przerwa) — dla obu drużyn, rzeczowo. Dane wyłącznie z silnika hali (planRelacjiFP — te same
// czasy goli i time-outów co relacja; MinutaFP — faule akumulowane, okres, nosiciel gola). Wybór wariantu jak w 11 × 11 (hasz DNA
// spikera + klucz meczu), bez losowania świata.
// MODEL: spiker NIE ogłasza zmian lotnych (w futsalu zmiany są nieograniczone i odbywają się w biegu — zachowawczo żadnej, także
// w przerwie); „ostatnia minuta” połowy / tercji zamiast doliczonego czasu; frekwencja w 2. połowie (30. minuta) / 3. tercji (26.);
// strzelec znany tylko dla gola z sekwencji minuty (scena ma jedno zagranie z golem na minutę) — inaczej nazwa drużyny.
import type { StanGry, Zawodnik } from "../types";
import type { LigaFP, MeczFP } from "../futsalPlaza/typy";
import type { MinutaFP } from "../futsalPlaza/minutaFP";
import { planRelacjiFP, RE_PRZERWY_NA_ZADANIE, type PlanRelacjiFP } from "../futsalPlaza/relacja";
import { obsadaFP } from "../futsalPlaza/sedziowie";
import { haszDna, losDna } from "../dna";
import { dopKlubu } from "../odmiana";
import { dopKraju, kodKraju } from "../generatorSwiataReprezentacji/kraje";
const dopDruzyny = (n: string): string => { const wiek = / U-?\d+$/.exec(n)?.[0] ?? "", kod = kodKraju(wiek ? n.slice(0, -wiek.length) : n); return kod ? dopKraju(kod) + wiek : dopKlubu(n); };
import { spikerObiektuFP, type SpikerKlubu } from "./osoba";
import { podpis, repertuar, type KwestiaSpikera } from "./przebieg";

/** Mecz hali / plaży u spikera: liga, kolejka, para, nazwy [gospodarze, goście], obiekt gospodarzy, widzowie, kadry z protokołu. */
export interface MeczSpikeraFP {
  L: LigaFP; kol: number; m: MeczFP; nazwy: [string, string]; obiekt?: string; widzow?: number;
  /** kadry z prawdziwych osób (skladMeczowyFP: piątka — bramkarz pierwszy, ławka); brak → spiker bez nazwisk zawodników */ kadry?: [{ piatka: string[]; lawka: string[] }, { piatka: string[]; lawka: string[] }];
}

/** Pola minuty silnika hali, które czyta spiker (MinutaFP i jej wejście sceny — mecz3d/mostFP). */
export interface MinutaSpikeraFP { sek: readonly MinutaFP["sek"][number][]; fauleAkum: [number, number]; okres: number;
  /** 2.1.24 (sesja 3: planRzutow10mFP): rzuty z 10 m tej minuty — spiker ogłasza tylko rzut grany w scenie (widoczny) */ rzuty10m?: readonly { sd: 0 | 1; widoczny: boolean }[] }
const K = (tekst: string, emocje = 0.3, po = 400): KwestiaSpikera => ({ kto: "spiker", tekst: tekst.replace(/\s+/g, " ").trim(), emocje, po });
const C = (tekst: string, po = 250): KwestiaSpikera => ({ kto: "kibice", tekst, emocje: 1, po });
const cz = <T,>(r: () => number, t: readonly T[]) => t[Math.floor(r() * t.length) % t.length];
const imieNaz = (z?: Zawodnik) => (z ? `${z.imie} ${z.nazwisko}`.trim() : "");
const idFP = (M: MeczSpikeraFP) => `${M.L.key}|${M.kol}|${M.m.a}|${M.m.b}`;
const los = (M: MeczSpikeraFP, sp: SpikerKlubu, t: string) => losDna(haszDna(`spiker-kw:${sp.dna}|${idFP(M)}|${t}`));
const _plan = new WeakMap<object, PlanRelacjiFP>();
const plan = (s: StanGry, M: MeczSpikeraFP) => { let p = _plan.get(M.m); if (!p) { p = planRelacjiFP(s, M.L, M.kol, M.m); _plan.set(M.m, p); } return p; };
const fut = (M: MeczSpikeraFP) => M.L.dysc === "futsal";
const okresMin = (M: MeczSpikeraFP) => (fut(M) ? 20 : 12);
const PORZ = ["pierwszej", "drugiej", "trzeciej"];
const czesc = (M: MeczSpikeraFP, k: number) => `${PORZ[k - 1] ?? `${k}.`} ${fut(M) ? "połowy" : "tercji"}`;
/** Zwroty 11 × 11 mówią o „stadionie” — w hali i na arenie plażowej ten sam zwrot o obiekcie (zwrot bez dopasowania — pominięty). */
const obiektowo = (t: string, M: MeczSpikeraFP): string | undefined => {
  const h = fut(M); const x = t.replace(/Cały stadion/g, h ? "Cała hala" : "Cała arena").replace(/ten stadion/g, h ? "ta hala" : "ta arena").replace("{kd}", M.nazwy[0]);
  return /stadion/i.test(x) ? undefined : x;
};
const zwrotFP = (M: MeczSpikeraFP, sp: SpikerKlubu, rodzaj: "doping" | "brawa", r: () => number) => { const rep = repertuar(sp, rodzaj).map((t) => obiektowo(t, M)).filter((t): t is string => !!t); return rep.length ? cz(r, rep) : ""; };
/** Stan meczu po sekundzie `t` (gole z planu relacji — te same co w scenie i w wyniku ligi). */
const stanDo = (s: StanGry, M: MeczSpikeraFP, t: number): [number, number] => { const g = plan(s, M).gole.filter((x) => x.t < t); const a = g.filter((x) => x.kto === M.m.a).length; return [a, g.length - a]; };
const wynik = (M: MeczSpikeraFP, st: [number, number]) => `${M.nazwy[0]} ${st[0]}, ${M.nazwy[1]} ${st[1]}`;

/** Spiker meczu = spiker obiektu gospodarzy (ta sama osoba przy każdym meczu drużyny u siebie). */
export const spikerMeczuFP = (s: StanGry, M: MeczSpikeraFP): SpikerKlubu => spikerObiektuFP(s, `${M.L.dysc}|${M.nazwy[0]}`, { nazwa: M.nazwy[0], dysc: M.L.dysc, poziom: M.L.poziom });

/** Przed meczem: powitanie, format gry wg przepisów dyscypliny, składy (5 + rezerwowi; gospodarze — numer i imię, trybuny nazwisko),
 *  sędziowie, wyjście drużyn. `odzew` — trybuny odkrzykują nazwiska (są widzowie). */
export function kwestiePrzedmeczoweFP(s: StanGry, M: MeczSpikeraFP, o: { odzew: boolean } = { odzew: true }): KwestiaSpikera[] {
  const sp = spikerMeczuFP(s, M), r = los(M, sp, "powitanie"), [A, B] = M.nazwy, h = fut(M);
  const out: KwestiaSpikera[] = [];
  const gdzie = M.obiekt ? ` Gramy dziś w obiekcie ${M.obiekt}.` : "";
  out.push(K(`${cz(r, ["Dzień dobry Państwu!", "Witamy serdecznie!", "Drodzy kibice!"])} Przy mikrofonie ${sp.imie} ${sp.nazwisko}. ${(M as { etap?: string }).etap ? `Witamy na meczu: ${M.L.nazwa}, ${(M as { etap?: string }).etap}.` : `Witamy na meczu ${M.kol + 1}. kolejki — ${M.L.nazwa}.`} ${A} podejmuje drużynę ${B}.${gdzie}`, 0.5, 0));
  out.push(K(h ? "Gramy dwie połowy po dwadzieścia minut czystej gry — zegar zatrzymuje się przy każdej przerwie w grze."
    : "Gramy trzy tercje po dwanaście minut. Ten mecz nie może skończyć się remisem — w razie remisu dogrywka, a potem rzuty karne.", 0.2, 500));
  const os = (ids: string[]) => ids.map((id) => s.zawodnicy[id]).filter((z): z is Zawodnik => !!z);
  const lista = (zz: Zawodnik[]) => zz.map((z) => `${z.numer ?? ""} ${imieNaz(z)}`.trim()).join(", ");
  if (M.kadry) {
    const [kd, kg] = M.kadry, g5 = os(kg.piatka), gl = os(kg.lawka), d5 = os(kd.piatka), dl = os(kd.lawka);
    if (g5.length) out.push(K(`Skład drużyny gości, ${B}: ${lista(g5)}.${gl.length ? ` Rezerwowi: ${lista(gl)}.` : ""}`, 0.1, 600));
    if (d5.length) {
      out.push(K(cz(r, [`A teraz pierwsza piątka gospodarzy! ${A}!`, "Proszę Państwa, pierwsza piątka naszej drużyny!", `Piątka ${dopDruzyny(A)} — pomóżcie mi!`]), 0.6, 800));
      for (const z of d5) { out.push(K(`Z numerem ${z.numer ?? ""}… ${z.imie}…`, 0.6, 300)); if (o.odzew) out.push(C(`${z.nazwisko}!`)); }
      if (dl.length) out.push(K(`Na ławce rezerwowych: ${lista(dl)}.`, 0.3, 500));
    }
  }
  try { const ob = obsadaFP(s, M.L, M.kol, M.m.a, M.m.b); // sędziowie plażowi i futsalu (Przepisy 5–6); klasa ZPN — bez nazwisk w danych
    if (ob.klasa !== "ZPN") out.push(K(`Sędziują ${ob.sedzia} i ${ob.drugi}${ob.trzeci ? `, trzeci sędzia — ${ob.trzeci}` : ""}${ob.czas ? `, czas mierzy ${ob.czas}` : ""}.`, 0.1, 500)); } catch { /* bez obsady */ }
  const dop = zwrotFP(M, sp, "doping", r);
  out.push(K(`${h ? "Proszę Państwa — drużyny wychodzą na parkiet!" : "Proszę Państwa — drużyny wychodzą na piasek!"} ${dop}`, 0.8, 300));
  return out;
}

/** Kwestie minuty `min` sceny (MinutaFP silnika hali; `przed` — poprzednia minuta, do progów fauli akumulowanych). */
export function kwestieMinutyFP(s: StanGry, M: MeczSpikeraFP, min: number, w: MinutaSpikeraFP, przed?: MinutaSpikeraFP): KwestiaSpikera[] {
  const sp = spikerMeczuFP(s, M), P = plan(s, M), om = okresMin(M), t0 = min * 60, t1 = t0 + 60, [A, B] = M.nazwy, h = fut(M);
  const out: KwestiaSpikera[] = [];
  // przerwa po połowie / tercji — wynik po zakończonej części
  if (min > 0 && min % om === 0 && min < P.czas / 60) { const k = min / om, r = los(M, sp, `przerwa|${k}`);
    out.push(K(`Koniec ${czesc(M, k)}. ${wynik(M, stanDo(s, M, t0))}.${k === 1 && h ? ` ${cz(r, ["Zapraszamy do bufetu.", "Za chwilę druga połowa.", "Zapraszamy na drugą połowę."])}` : ""}`, 0.3, 0)); }
  // gole gospodarzy (jak 11 × 11): numer i imię strzelca z sekwencji minuty, gdy osoba znana; inaczej nazwa drużyny
  const goleT = P.gole.filter((g) => g.t >= t0 && g.t < t1);
  const swoi = new Set(M.kadry ? [...M.kadry[0].piatka, ...M.kadry[0].lawka] : []);
  const nos = w.sek.find((x) => x.zdarzenie === "gol")?.nosnik; let strzelec = nos && swoi.has(nos) ? s.zawodnicy[nos] : undefined;
  for (const g of goleT) {
    if (g.kto !== M.m.a) continue;
    const nr = P.gole.indexOf(g), r = los(M, sp, `gol|${nr}`), st = stanDo(s, M, g.t + 1);
    out.push(K(obiektowo(sp.zwroty.gol, M) ?? "Bramka!", 0.95, out.length ? 600 : 0));
    if (strzelec) {
      const z = strzelec; strzelec = undefined;
      out.push(K(`Bramkę dla ${dopDruzyny(A)} zdobył zawodnik z numerem ${z.numer ?? ""}…`, 0.9, 300));
      const razy = sp.styl === "showman" || sp.styl === "kibic" ? 3 : sp.styl === "rzeczowy" ? 1 : 2;
      for (let i = 0; i < razy; i++) { out.push(K(`${z.imie}…`, 0.95, 250)); out.push(C(`${z.nazwisko}!`)); }
    } else out.push(K(cz(r, [`Bramka dla drużyny ${A}!`, `Gol dla ${dopDruzyny(A)}!`]), 0.9, 300));
    out.push(K(`Stan meczu: ${wynik(M, st)}.`, 0.2, 900));
  }
  if (h) {
    // time-out (Przepis 7 — z planu relacji, te same minuty co w relacji i komentarzu)
    for (const x of P.wpisy) { const mm = x.t >= t0 && x.t < t1 ? RE_PRZERWY_NA_ZADANIE.exec(x.tekst) : null;
      if (mm) out.push(K(`Przerwa na żądanie drużyny ${mm[1]}. Jedna minuta.`, 0.2, out.length ? 700 : 0)); }
    // faule akumulowane (Przepis 13) — progi 5. i 6. faulu drużyny w połowie, z MinutaFP
    for (const j of [0, 1] as const) {
      const pop = przed && przed.okres === w.okres ? przed.fauleAkum[j] : 0, teraz = w.fauleAkum[j], kto = M.nazwy[j], rywal = M.nazwy[1 - j];
      // 6. faul: od teraz każdy kolejny to przedłużony rzut karny (DFKSAF); sam rzut — dopiero gdy scena go gra (rzuty10m, widoczny)
      if (pop < 6 && teraz >= 6) out.push(K(`Szósty faul akumulowany drużyny ${kto} w tej połowie. Za każdy kolejny faul — przedłużony rzut karny dla drużyny ${rywal}.`, 0.4, out.length ? 700 : 0));
      else if (pop < 5 && teraz === 5) out.push(K(`Piąty faul akumulowany drużyny ${kto} w tej połowie.`, 0.2, out.length ? 700 : 0));
    }
    for (const r of w.rzuty10m ?? []) if (r.widoczny) out.push(K(`Przedłużony rzut karny dla drużyny ${M.nazwy[r.sd]} — rzut wolny z dziesięciu metrów, bez muru.`, 0.45, out.length ? 700 : 0));
  }
  // czas czystej gry: futsal i plaża nie mają doliczonego czasu — ostatnia minuta części (MODEL)
  if ((min + 1) % om === 0) out.push(K(`Ostatnia minuta ${czesc(M, (min + 1) / om)}.`, 0.4, out.length ? 700 : 0));
  // frekwencja
  if ((M.widzow ?? 0) > 0 && min === (h ? 30 : 26)) { const n = Math.round(M.widzow ?? 0), r = los(M, sp, "frekwencja");
    const liczba = `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ")} ${n === 1 ? "widz" : "widzów"}`;
    out.push(K(`${cz(r, [`Frekwencja ${h ? "w hali" : "na arenie"}: ${liczba}.`, `Mecz ogląda dziś ${liczba}.`])} ${zwrotFP(M, sp, "brawa", r)}`, 0.3, out.length ? 700 : 0)); }
  return out;
}

/** Koniec meczu: plaża — remis po trzech tercjach zapowiada dogrywkę i karne (Przepis 10); wynik (z karnymi), pożegnanie, podpis. */
export function kwestieKoncaFP(s: StanGry, M: MeczSpikeraFP): KwestiaSpikera[] {
  const sp = spikerMeczuFP(s, M), st = stanDo(s, M, Infinity), out: KwestiaSpikera[] = [];
  if (!fut(M) && st[0] === st[1]) out.push(K("Po trzech tercjach remis. W piłce plażowej nie ma remisów — dogrywka trzy minuty, a jeśli nadal remis, rzuty karne.", 0.5, 0));
  const kr = M.m.roz === "karne" && M.m.karne ? `, w rzutach karnych ${M.m.karne[0]} do ${M.m.karne[1]}` : M.m.roz === "dogr" ? ", po dogrywce" : "";
  const wygr = M.m.roz === "karne" && M.m.karne ? M.m.karne[0] > M.m.karne[1] : M.m.ga > M.m.gb;
  out.push(K(`Koniec meczu! ${wynik(M, [M.m.ga, M.m.gb])}${kr}.`, wygr ? 0.8 : 0.2, out.length ? 800 : 0));
  out.push(K(`${obiektowo(sp.zwroty.pozegnanie, M) ?? ""} ${podpis(sp)}`, 0.3, 800));
  return out;
}
