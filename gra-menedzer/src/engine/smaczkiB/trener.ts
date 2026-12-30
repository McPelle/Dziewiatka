// 17 — Trener personalny / indywidualne treningi (2.0.6 B). Zawodnik wynajmuje trenera (specjalizacja, jakość, koszt
// miesięczny), ustala liczbę sesji w tygodniu. Skutki: rozwój wybranych umiejętności (z limitem potencjału — ten sam
// `rozwinUmiejetnosc` co trening klubowy), koszt kondycji, przy nadmiarze — ryzyko urazu i uwagi sztabu klubu (w klubach
// centralnych sesje trzeba uzgadniać). Oba tryby: gracz decyduje o sobie, AI — o zawodnikach kadry (ta sama funkcja).
import type { StanGry, Zawodnik } from "../types";
import { potracZPortfela } from "../kontrakty/portfel"; // saldo nigdy poniżej zera (wspólne potrącenie)
import { rozwinUmiejetnosc, um, type KluczUm } from "../umiejetnosci";
import { dodajImpuls } from "../szatnia/nastroj";
import { losujUraz, nadajUraz } from "../urazy";
import { NAZWISKA, IMIONA } from "../../data/nazwy";
import { imiennikRealnej } from "../osobyGenerowane/bariera";
import { zl } from "../losuj";
import { cl, dataB, decydujeGracz, dzienB, klubZ, logB, losB, pelne, pensjaMies, osobaB } from "./stan";
import { tekstB } from "./rozmowy";
import type { OfertaTrenera, OsobaB, SpecTrenera } from "./typy";

export const SPEC: Record<SpecTrenera, { nazwa: string; klucze: KluczUm[]; cwiczenia: string[]; haslo: string }> = {
  motoryka: { nazwa: "przygotowanie motoryczne", klucze: ["wytrz", "sila", "przysp"], cwiczenia: ["interwały 15/15 na bieżni", "przysiady ze sztangą i skoki na skrzynię", "sanki z obciążeniem na 20 metrów"], haslo: "Silne nogi, mocny korpus — reszta przyjdzie sama" },
  szybkosc: { nazwa: "szybkość i dynamika", klucze: ["szyb", "przysp", "zwin"], cwiczenia: ["starty z różnych pozycji", "drabinka koordynacyjna i zmiany kierunku", "sprinty pod górkę"], haslo: "Pierwsze pięć metrów decyduje o wszystkim" },
  technika: { nazwa: "technika indywidualna", klucze: ["tech", "przyj", "dryb", "podK"], cwiczenia: ["przyjęcie kierunkowe pod presją", "żonglerka i prowadzenie słabszą nogą", "ściana i tysiąc podań"], haslo: "Piłka ma być przyklejona do buta" },
  prewencja: { nazwa: "prewencja urazów", klucze: ["rown", "spraw"], cwiczenia: ["ćwiczenia nordyckie i stabilizacja", "trening równowagi na poduszkach", "mobilność bioder i kostek"], haslo: "Najlepszy zawodnik to zdrowy zawodnik" },
  bramkarz: { nazwa: "trening bramkarski", klucze: ["ref", "jeden", "nogi", "chwyt"], cwiczenia: ["seria strzałów z pięciu metrów", "wyjścia jeden na jeden", "gra nogami pod pressingiem"], haslo: "Bramkarz zaczyna akcję, nie tylko ją kończy" },
  mentalny: { nazwa: "trening mentalny", klucze: ["opan", "konc", "dec"], cwiczenia: ["wizualizacja rzutu karnego", "oddech i rutyna przed meczem", "analiza decyzji z wideo"], haslo: "Mecz wygrywa się najpierw w głowie" },
};
const KOSZT: Record<SpecTrenera, number> = { motoryka: 900, szybkosc: 900, technika: 800, prewencja: 1000, bramkarz: 850, mentalny: 1200 };

/** Oferty trenerów w okolicy (3 na sezon) — deterministyczne: osoba + sezon. */
export function ofertyTrenerow(s: StanGry, z: Zawodnik): OfertaTrenera[] {
  const r = losB(s, "trenerOf", z.id, s.sezon); const k = klubZ(s, z); const p = k?.poziom ?? 9;
  const specy: SpecTrenera[] = (z.poz === "BR" ? ["bramkarz", "prewencja", "mentalny", "motoryka"] : ["motoryka", "szybkosc", "technika", "prewencja", "mentalny"]) as SpecTrenera[];
  return r.tasuj(specy).slice(0, 3).map((spec) => {
    const jakosc = cl(r.int(1, 3) + (p <= 3 ? 2 : p <= 5 ? 1 : 0), 1, 5);
    let imie = r.wybierz(IMIONA); const nazwisko = r.wybierz(NAZWISKA);
    for (let p = 0; p < 20 && imiennikRealnej(imie, nazwisko); p++) imie = r.wybierz(IMIONA); // nie imiennik prawdziwego piłkarza ani trenera
    return { imie, nazwisko, spec, jakosc, koszt: Math.round(KOSZT[spec] * (0.6 + jakosc * 0.25) / 50) * 50, miasto: k?.miasto ?? "" };
  });
}

/** Zatrudnienie trenera (gracz albo AI). */
export function zatrudnijTrenera(s: StanGry, zid: string, idx: number, sesjeTydz = 2): string {
  const z = s.zawodnicy[zid]; const o = osobaB(s, zid);
  if (!o.ofertyTrenera.length) o.ofertyTrenera = ofertyTrenerow(s, z);
  const of = o.ofertyTrenera[idx]; if (!of) return "Brak takiej oferty.";
  if (o.trener) zwolnijTrenera(s, zid);
  const k = klubZ(s, z);
  const zgoda = !k || k.poziom >= 4 || losB(s, "zgodaTr", zid, s.sezon, of.spec).szansa(of.spec === "mentalny" || of.spec === "prewencja" ? 0.9 : 0.6);
  o.trener = { imie: of.imie, nazwisko: of.nazwisko, spec: of.spec, jakosc: of.jakosc, koszt: of.koszt, od: dzienB(s), sesjeTydz: cl(Math.round(sesjeTydz), 1, 3), sesje: 0, zgodaKlubu: zgoda, uwagi: 0 };
  logB(s, o, 17, "🏋️", tekstB(s, "trener_start", `tr|${zid}|${dzienB(s)}`, { trener: `${of.imie} ${of.nazwisko}`, spec: SPEC[of.spec].nazwa, haslo: SPEC[of.spec].haslo }), 2);
  return `Trener personalny: ${of.imie} ${of.nazwisko} (${SPEC[of.spec].nazwa}), ${zl(of.koszt)} miesięcznie, ${o.trener.sesjeTydz}× w tygodniu.${zgoda ? "" : " Sztab klubu nie jest zachwycony — trzeba uważać na obciążenia."}`;
}
export function zwolnijTrenera(s: StanGry, zid: string): string {
  const o = osobaB(s, zid); const t = o.trener; if (!t) return "Nie masz trenera personalnego.";
  o.historiaTrenerow.unshift({ nazwa: `${t.imie} ${t.nazwisko}`, spec: t.spec, od: t.od, do: dzienB(s), sesje: t.sesje }); if (o.historiaTrenerow.length > 8) o.historiaTrenerow.length = 8;
  o.trener = undefined; return `Koniec współpracy z trenerem ${t.imie} ${t.nazwisko} (${t.sesje} sesji).`;
}
export function ustawSesje(s: StanGry, zid: string, n: number): string { const o = osobaB(s, zid); if (!o.trener) return "Brak trenera."; o.trener.sesjeTydz = cl(Math.round(n), 1, 3); return `Sesje indywidualne: ${o.trener.sesjeTydz}× w tygodniu.`; }

/** AI zawodnika: czy wynająć trenera (zarobki, ambicja, profesjonalizm) — raz na początku przygotowań. */
function decyzjaAI(s: StanGry, z: Zawodnik, o: OsobaB) {
  if (o.trener || decydujeGracz(s, z.id) || !s.okres || s.okres.dzien !== 2) return;
  const r = losB(s, "trAI", z.id, s.sezon, s.okres.rodzaj);
  const stac = pensjaMies(z) >= 6000;
  const chec = (um(z, "ambic") - 50) / 100 + (z.cechy?.includes("profesjonalista") ? 0.25 : 0) + (stac ? 0.15 : -0.3);
  if (r.szansa(cl(0.08 + chec, 0, 0.6))) { o.ofertyTrenera = ofertyTrenerow(s, z); zatrudnijTrenera(s, z.id, 0, stac ? 2 : 1); }
}

export function trenerDnia(s: StanGry, z: Zawodnik, o: OsobaB): void {
  decyzjaAI(s, z, o);
  if (!o.ofertyTrenera.length || (dataB(s).getMonth() === 6 && dataB(s).getDate() === 1)) o.ofertyTrenera = ofertyTrenerow(s, z);
  const t = o.trener; if (!t) return;
  const d = dataB(s);
  // opłata miesięczna (1. dnia miesiąca) — z portfela, gdy zawodnik go prowadzi (kariera zawodnika)
  if (d.getDate() === 1) potracZPortfela(s, z.id, t.koszt);
  // sesje: wtorek, czwartek, sobota (1–3 w tygodniu), gdy zdrowy i nie na urlopie
  const dzTyg = (d.getDay() + 6) % 7; const dni = [1, 3, 5].slice(0, t.sesjeTydz);
  if (!dni.includes(dzTyg) || z.kontuzja > 0 || (s.okres && s.okres.dzien < s.okres.dniUrlopu)) return;
  t.sesje++;
  const sp = SPEC[t.spec]; const r = losB(s, "sesja", z.id, dzienB(s));
  const delta = 0.035 + t.jakosc * 0.012;
  for (const k of sp.klucze) rozwinUmiejetnosc(z, k, delta * (0.7 + r.f() * 0.6));
  if (t.spec === "prewencja" && z.podatnosc) z.podatnosc = Math.max(0.8, Math.round((z.podatnosc - 0.002) * 1000) / 1000);
  if (t.spec === "mentalny") dodajImpuls(s, z, 1, -1, 7);
  z.kondycja = cl(z.kondycja - (t.spec === "mentalny" ? 0 : 1.2 + t.sesjeTydz * 0.3), 0, 100);
  if (r.szansa(0.25)) logB(s, o, 17, "💪", tekstB(s, "trener_sesja", `ses|${z.id}|${dzienB(s)}`, { spec: sp.nazwa, cwiczenie: r.wybierz(sp.cwiczenia) }));
  // przeciążenie: brak zgody sztabu + 3 sesje lub niska kondycja → uwagi, a przy zmęczeniu — uraz
  const k = klubZ(s, z);
  if (!t.zgodaKlubu && k && k.poziom <= 3 && (t.sesjeTydz >= 3 || z.kondycja < 70) && r.szansa(0.2)) {
    t.uwagi++; logB(s, o, 17, "⚠️", tekstB(s, "trener_konflikt", `trk|${z.id}|${dzienB(s)}`, {}), 2);
    if (t.uwagi >= 3 && !decydujeGracz(s, z.id)) t.sesjeTydz = 1;
  }
  if (t.spec !== "mentalny" && z.kondycja < 55 && r.szansa(0.02 * t.sesjeTydz)) {
    const u = losujUraz(s, z, { lekki: true }); nadajUraz(s, z, u.typ, Math.min(u.dni, 14));
    logB(s, o, 17, "🤕", `Za dużo pracy — ${u.typ} na sesji indywidualnej (${Math.min(u.dni, 14)} dni przerwy).`, 3);
  }
}
