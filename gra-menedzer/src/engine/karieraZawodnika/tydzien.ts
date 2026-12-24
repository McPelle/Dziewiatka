// P113 (2.1.18): „Mój tydzień” — tygodniowe podsumowanie kariery zawodnika (trening, minuty, noty, rozwój), tak bogate jak
// raport asystenta menedżera (generatorTreningu/tydzien.ts: raportTygodnia). Jedno źródło liczb:
//  • mecze — dziennik meczów kariery (kz.mecze; ten sam zapis dla meczu symulowanego „Dalej” i granego na żywo:
//    oba przechodzą przez dalejDzienZawodnika → zapiszMecz), więc kariera symulowana i grana dostają ten sam raport;
//  • trening drużyny — raport tygodnia generatora treningów klubu (ten sam, który dostaje menedżer: st.raporty);
//  • obciążenie — rekord obciążeń zawodnika (st.obc: ACWR, wellness, sen) — ten sam co w profilu u menedżera;
//  • rozwój — OVR i umiejętności szczegółowe (migawka na początku tygodnia → teraz, jak w raporcie menedżera).
// Żadnych nowych mechanik: moduł tylko liczy i opisuje to, co silnik już policzył.
import type { StanGry, Zawodnik } from "../types";
import { DEF_UM, KLUCZE_UM, detale, type KluczUm } from "../umiejetnosci";
import { stanTreninguOdczyt, acwr } from "../generatorTreningu/stan";
import { pl } from "../generatorTreningu/los";
import type { AktywnoscDnia, MeczZawodnika, RaportDnia, StanKarieryZawodnika } from "./typy";
import { nazwaFokusu } from "./trening";

/** Stan zawodnika w chwili (początek / koniec tygodnia). */
export interface MigawkaTygodnia { umiej: number; at?: string; forma: number; kondycja: number; morale: number }
/** Licznik bieżącego tygodnia (kz.tydz) — tylko liczby dnia, bez kopii stanu świata. */
export interface LicznikTygodniaZawodnika {
  k: string;                 // klucz tygodnia: poniedziałek rrrr-mm-dd
  od: string;                // dd.mm.rrrr (pierwszy dzień liczony)
  m0: MigawkaTygodnia;       // stan na początku tygodnia
  dni: number;               // dni policzone
  treningi: number;          // dni zajęć z drużyną
  jedn1na1: number;          // treningi 1:1 wykonane
  odpoczynki: number;
  przyrost1na1: number;      // suma przyrostu OVR z 1:1 (raport dnia)
  fokusy: Record<string, number>;
  urazy: number;             // nowe urazy w tygodniu
  kontuzja0: number;         // dni kontuzji przed dniem (wykrywa nowy uraz)
}
/** Gotowy raport tygodnia (kz.raportyTyg, najnowszy pierwszy, max 8). */
export interface RaportTygodniaZawodnika {
  k: string; od: string; do: string; tytul: string; wpisy: string[];
  liczby: { mecze: number; xi: number; zLawki: number; lawka: number; minuty: number; gole: number; asysty: number; kartki: number; srNota: number | null; treningi: number; jedn1na1: number; dOvr: number; urazy: number };
}

const MAKS_RAPORTOW = 8;
const pad = (n: number) => String(n).padStart(2, "0");
/** Klucz tygodnia: poniedziałek tygodnia daty (rrrr-mm-dd). */
export function kluczTygodnia(d: Date): string { const p = new Date(d); p.setDate(p.getDate() - ((p.getDay() + 6) % 7)); return `${p.getFullYear()}-${pad(p.getMonth() + 1)}-${pad(p.getDate())}`; }
const dataDdMm = (d: Date) => `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
const zDdMm = (t: string) => { const [d, m, r] = t.split(".").map(Number); return new Date(r, m - 1, d); };
const kluczZDdMm = (t: string) => kluczTygodnia(zDdMm(t));

export function migawkaTygodnia(z: Zawodnik): MigawkaTygodnia { return { umiej: z.umiej, at: z.at, forma: z.forma, kondycja: z.kondycja, morale: z.morale }; }
const nowyLicznik = (k: string, od: string, m0: MigawkaTygodnia, kontuzja0: number): LicznikTygodniaZawodnika => ({ k, od, m0, dni: 0, treningi: 0, jedn1na1: 0, odpoczynki: 0, przyrost1na1: 0, fokusy: {}, urazy: 0, kontuzja0 });

/** Wołane na początku dnia (przed dalejDzien): czy ten dzień zaczyna nowy tydzień — zwraca licznik do zamknięcia. */
export function otworzTydzien(kz: StanKarieryZawodnika, z: Zawodnik, data: Date): LicznikTygodniaZawodnika | null {
  const k = kluczTygodnia(data);
  if (kz.tydz?.k === k) return null;
  const stary = kz.tydz ?? null;
  kz.tydz = nowyLicznik(k, dataDdMm(data), migawkaTygodnia(z), z.kontuzja);
  return stary;
}

/** Wołane po dniu: dopisuje dzień do licznika (trening drużyny, zajęcia 1:1, odpoczynek, nowy uraz). */
export function dopiszDzien(kz: StanKarieryZawodnika, z: Zawodnik, r: RaportDnia, akt: AktywnoscDnia, treningDruzyny: boolean) {
  const t = kz.tydz; if (!t) return;
  t.dni++;
  if (treningDruzyny && !r.mecz) t.treningi++;
  if (r.trening) {
    if (akt.rodzaj === "odpoczynek") t.odpoczynki++;
    else if (akt.rodzaj === "trening1na1" && !/niemożliwy|fizjoterapeut|nic nie dał/.test(r.trening.opis)) {
      t.jedn1na1++; t.przyrost1na1 += r.trening.przyrostOvr;
      const f = nazwaFokusu(akt.fokus); t.fokusy[f] = (t.fokusy[f] ?? 0) + 1;
    }
  }
  if (z.kontuzja > 0 && t.kontuzja0 === 0) t.urazy++;
  t.kontuzja0 = z.kontuzja;
}

const ROLA_TXT: Record<MeczZawodnika["rola"], string> = { XI: "w pierwszym składzie", zLawki: "z ławki", lawka: "cały mecz na ławce", pozaKadra: "poza kadrą", niedostepny: "niedostępny" };
const STATUS_TXT: Record<string, string> = { XI: "pierwszy skład", lawka: "ławka rezerwowych", pozaKadra: "poza kadrą meczową", kontuzja: "kontuzja", zawieszenie: "zawieszenie", zaMlody: "za młody na seniorów", niedostepny: "niedostępny" };
const odmJedn = (n: number, a: string, b: string, c: string) => (n === 1 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? b : c);

/** Zamyka tydzień: raport z licznika, dziennika meczów, treningu klubu i rekordu obciążeń. Czysta wobec świata (pisze tylko kz.raportyTyg). */
export function zamknijTydzien(s: StanGry, kz: StanKarieryZawodnika, z: Zawodnik, t: LicznikTygodniaZawodnika, m1: MigawkaTygodnia): RaportTygodniaZawodnika | null {
  if (!t.dni) return null;
  const pocz = zDdMm(t.od); const kon = new Date(zDdMm(t.k.split("-").reverse().join("."))); kon.setDate(kon.getDate() + 6);
  const mecze = kz.mecze.filter((m) => kluczZDdMm(m.data) === t.k).reverse(); // chronologicznie
  const zagrane = mecze.filter((m) => m.minuty > 0);
  const noty = zagrane.map((m) => m.nota).filter((x): x is number => x != null);
  const L = {
    mecze: zagrane.length, xi: mecze.filter((m) => m.rola === "XI").length, zLawki: mecze.filter((m) => m.rola === "zLawki").length, lawka: mecze.filter((m) => m.rola === "lawka").length,
    minuty: zagrane.reduce((a, m) => a + m.minuty, 0), gole: zagrane.reduce((a, m) => a + m.gole, 0), asysty: zagrane.reduce((a, m) => a + m.asysty, 0), kartki: zagrane.reduce((a, m) => a + m.kartki, 0),
    srNota: noty.length ? Math.round((noty.reduce((a, x) => a + x, 0) / noty.length) * 100) / 100 : null,
    treningi: t.treningi, jedn1na1: t.jedn1na1, dOvr: Math.round((m1.umiej - t.m0.umiej) * 100) / 100, urazy: t.urazy,
  };
  const w: string[] = [];
  // trening
  w.push(`🗓 ${t.treningi} ${odmJedn(t.treningi, "dzień zajęć", "dni zajęć", "dni zajęć")} z drużyną · ${t.jedn1na1} ${odmJedn(t.jedn1na1, "trening", "treningi", "treningów")} 1:1${t.odpoczynki ? ` · ${t.odpoczynki} ${odmJedn(t.odpoczynki, "dzień", "dni", "dni")} odpoczynku` : ""}.`);
  const fok = Object.entries(t.fokusy).sort((a, b) => b[1] - a[1]);
  if (fok.length) w.push(`🎯 Indywidualnie: ${fok.map(([f, n]) => `${f.toLowerCase()} (${n}×)`).join(", ")}${t.przyrost1na1 > 0.005 ? ` — przyrost z zajęć 1:1: +${pl(t.przyrost1na1, 2)} OVR` : ""}.`);
  // raport tygodnia klubu (ten sam generator treningów co u menedżera): co trenowała drużyna
  const st = stanTreninguOdczyt(s);
  const rk = st?.raporty.find((x) => x.k.endsWith(t.k.replace(/-/g, "")));
  if (rk) for (const lin of rk.wpisy) if (/^(🎯 Najwięcej|🔎 Fokus|⚽ Stałe)/u.test(lin)) w.push(lin.replace(/^🎯 Najwięcej pracowaliśmy/u, "🏋 Drużyna najwięcej pracowała").replace(/^⚽ Stałe/u, "🏋 Stałe"));
  // obciążenie zawodnika
  const ob = st?.obc[z.id];
  if (ob) w.push(`📊 Obciążenie: stosunek ostrego do przewlekłego ${pl(acwr(ob), 2)} · wellness ${Math.round(ob.w)}/100 · sen ${pl(ob.sen / 10)} h.`);
  // mecze
  if (mecze.length) {
    w.push(`⚽ Mecze: ${L.mecze}/${mecze.length} rozegrane (${L.xi} od początku, ${L.zLawki} z ławki${L.lawka ? `, ${L.lawka} na ławce` : ""}) · ${L.minuty} min${L.gole ? ` · gole: ${L.gole}` : ""}${L.asysty ? ` · asysty: ${L.asysty}` : ""}${L.kartki ? ` · kartki: ${L.kartki}` : ""}.`);
    for (const m of mecze) w.push(`   • ${m.data.slice(0, 5)} ${m.rozgrywki}: ${m.dom ? "" : "@ "}${m.rywal} ${m.wynik} — ${ROLA_TXT[m.rola]}${m.minuty ? `, ${m.minuty} min` : ""}${m.nota != null ? `, nota ${pl(m.nota)}` : ""}${m.gole ? `, ⚽×${m.gole}` : ""}${m.asysty ? `, 🅰×${m.asysty}` : ""}.`);
    if (L.srNota != null) { const naj = zagrane.filter((m) => m.nota != null).sort((a, b) => b.nota! - a.nota!)[0]; w.push(`⭐ Średnia nota tygodnia ${pl(L.srNota, 2)}${noty.length > 1 && naj ? ` · najlepszy występ: ${naj.rywal} (${pl(naj.nota!)})` : ""}.`); }
  } else w.push("⚽ Bez meczu w tym tygodniu.");
  // rozwój
  const zm: { k: KluczUm; d: number }[] = [];
  if (t.m0.at && m1.at && t.m0.at !== m1.at) {
    const a0 = detale({ at: t.m0.at } as Zawodnik), a1 = detale({ at: m1.at } as Zawodnik);
    for (let i = 0; i < KLUCZE_UM.length; i++) { const kk = KLUCZE_UM[i]; if (DEF_UM[kk].grupa === "ukr") continue; const d = a1[i] - a0[i]; if (Math.abs(d) >= 0.05) zm.push({ k: kk, d }); }
  }
  const up = zm.filter((x) => x.d > 0).sort((a, b) => b.d - a.d).slice(0, 3), dn = zm.filter((x) => x.d < 0).sort((a, b) => a.d - b.d).slice(0, 2);
  w.push(`📈 Rozwój: OVR ${Math.floor(t.m0.umiej)} → ${Math.floor(m1.umiej)} (${L.dOvr >= 0 ? "+" : "−"}${pl(Math.abs(L.dOvr), 2)})${up.length ? ` · najbardziej poprawione: ${up.map((x) => `${DEF_UM[x.k].nazwa.toLowerCase()} +${pl(x.d, 1)}`).join(", ")}` : ""}${dn.length ? ` · spadki: ${dn.map((x) => `${DEF_UM[x.k].nazwa.toLowerCase()} −${pl(-x.d, 1)}`).join(", ")}` : ""}.`);
  const zn = (a: number, b: number, d = 0) => `${pl(a, d)} → ${pl(b, d)}`;
  w.push(`💪 Forma ${zn(t.m0.forma, m1.forma, 1)} · kondycja ${zn(t.m0.kondycja, m1.kondycja)}% · morale ${zn(t.m0.morale, m1.morale)}.`);
  if (t.urazy) w.push(`🤕 Nowy uraz w tym tygodniu${z.kontuzja > 0 ? ` — przerwa jeszcze ok. ${z.kontuzja} ${odmJedn(z.kontuzja, "dzień", "dni", "dni")}` : ""}.`);
  const d = kz.ostatniaDecyzja;
  if (d) w.push(`🧑‍🏫 U trenera (${d.trener}): ${STATUS_TXT[d.status] ?? d.status}${d.pozycja ? ` · pozycja ${d.pozycja}` : ""}${d.rywaleNaPozycji ? ` · ${d.miejsceWHierarchii}. wybór z ${d.rywaleNaPozycji + 1}` : ""}.`);
  const tytul = `Mój tydzień ${dataDdMm(pocz).slice(0, 5)}–${dataDdMm(kon).slice(0, 5)}`;
  const rap: RaportTygodniaZawodnika = { k: t.k, od: t.od, do: dataDdMm(kon), tytul, wpisy: w, liczby: L };
  (kz.raportyTyg ??= []).unshift(rap);
  if (kz.raportyTyg.length > MAKS_RAPORTOW) kz.raportyTyg.length = MAKS_RAPORTOW;
  return rap;
}

/** Jedna linijka do raportu dnia (poniedziałek). */
export function linijkaTygodnia(r: RaportTygodniaZawodnika): string {
  const L = r.liczby;
  return `📋 ${r.tytul}: ${L.treningi} dni zajęć, ${L.jedn1na1}× 1:1, ${L.mecze ? `${L.mecze} ${odmJedn(L.mecze, "mecz", "mecze", "meczów")} · ${L.minuty} min${L.srNota != null ? ` · śr. nota ${pl(L.srNota, 2)}` : ""}` : "bez meczu"} · OVR ${L.dOvr >= 0 ? "+" : "−"}${pl(Math.abs(L.dOvr), 2)}. Pełny raport — Profil › Mój tydzień.`;
}

/** Raporty tygodniowe (najnowszy pierwszy). */
export const raportyTygodnia = (s: StanGry): RaportTygodniaZawodnika[] => s.karieraZawodnika?.raportyTyg ?? [];
