// 30 — Życie po 35 (2.0.6 B). Czynny piłkarz 35+ (i jego koledzy w kadrze menedżera) dostaje propozycje „na później”:
// drużyna oldbojów (rozgrywki 35+), halówka (futsal), plażówka, grupa dzieci w klubowej akademii (wymóg: licencja
// trenerska — kurs z punktu 18), praca w klubie. Wybrane opcje przechodzą do ścieżek po karierze (koniecKariery:
// rekreacja / trener) — nie dublujemy ścieżek 2.0.5, tylko je zasilamy. Te same funkcje w obu trybach.
import type { StanGry, Zawodnik } from "../types";
import { dodajImpuls } from "../szatnia/nastroj";
import { licencjaTrenera } from "../koniecKariery/sciezki";
import { cl, dataB, decydujeGracz, dzienB, klubZ, logB, losB, osobaB, osobaBOdczyt, pelne } from "./stan";
import { tekstB } from "./rozmowy";
import type { OpcjaPo35, OsobaB } from "./typy";

export const WIEK_PO35 = 35;
export const OPCJE_PO35: Record<OpcjaPo35, { nazwa: string; opis: (miasto: string) => string }> = {
  oldboje: { nazwa: "Oldboje", opis: (m) => `drużyna oldbojów z miasta ${m} szuka zawodnika 35+ do ligi oldbojów — mecze w niedziele, trzecia połowa przy grillu` },
  futsal: { nazwa: "Halówka (futsal)", opis: (m) => `drużyna futsalowa z hali w mieście ${m} chce go na zimę` },
  plaza: { nazwa: "Plażówka", opis: () => "drużyna piłki plażowej zaprasza na letnie turnieje na piasku" },
  dzieci: { nazwa: "Trener dzieci", opis: (m) => `akademia z miasta ${m} szuka trenera grupy skrzatów lub żaków (dwa razy w tygodniu)` },
  praca: { nazwa: "Praca w klubie", opis: () => "prezes proponuje etat kierownika drużyny albo koordynatora grup młodzieżowych po zakończeniu gry" },
};
const KAT_DZIECI = ["skrzaty (do 7 lat)", "żaki (8–9 lat)", "orliki (10–11 lat)"];

/** Czy osoba może prowadzić grupę dzieci (licencja z kursu PZPN zdobyta w karierze). */
export const mozeTrenowacDzieci = (o: OsobaB) => !!licencjaTrenera(o.uprawnienia);

export function wybierzPo35(s: StanGry, zid: string, op: OpcjaPo35): string {
  const z = s.zawodnicy[zid]; const o = osobaB(s, zid); if (!z || !o.po35) return "Brak propozycji.";
  if (!o.po35.oferty.includes(op)) return "Ta propozycja nie jest aktualna.";
  if (o.po35.wybrane.includes(op)) return "Już się zgodziłeś.";
  if (op === "dzieci" && !mozeTrenowacDzieci(o)) return "Do prowadzenia grupy potrzebna licencja trenerska — najpierw kurs (zakładka Kurs PZPN).";
  o.po35.wybrane.push(op);
  if (op === "dzieci") o.po35.grupaDzieci = { kat: losB(s, "kat", zid).wybierz(KAT_DZIECI), dzieci: losB(s, "dz", zid).int(10, 18), od: dzienB(s), treningi: 0 };
  logB(s, o, 30, "🤝", `${pelne(z)} mówi „tak”: ${OPCJE_PO35[op].nazwa.toLowerCase()}.`, 1);
  return `Zgoda: ${OPCJE_PO35[op].nazwa}.`;
}

/** Wybór do ścieżki „rekreacja” po karierze (koniecKariery): to, na co zawodnik zgodził się jeszcze grając. */
export function rekreacjaZPo35(s: StanGry, zid: string): string | undefined {
  const w = osobaBOdczyt(s, zid)?.po35?.wybrane ?? [];
  return w.includes("oldboje") ? "oldbojów" : w.includes("futsal") ? "futsal w lidze halowej" : w.includes("plaza") ? "piłkę plażową" : undefined;
}

export function po35Dnia(s: StanGry, z: Zawodnik, o: OsobaB): void {
  if ((z.wiek ?? 0) < WIEK_PO35 - 1) return;
  const dt = dataB(s); const m = dt.getMonth() + 1, dd = dt.getDate(), dT = dt.getDay();
  const miasto = klubZ(s, z)?.miasto ?? "rodzinnego";
  const p = (o.po35 ??= { oferty: [], wybrane: [], oldbojeMecze: 0 });
  // propozycje: 1 września i 1 marca
  if (dd === 1 && (m === 9 || m === 3) && z.wiek >= WIEK_PO35) {
    const r = losB(s, "po35", z.id, s.sezon, m);
    const wolne = (Object.keys(OPCJE_PO35) as OpcjaPo35[]).filter((x) => !p.oferty.includes(x));
    if (!wolne.length) return;
    const op = r.wybierz(wolne); p.oferty.push(op);
    logB(s, o, 30, "📞", tekstB(s, "po35", `po35|${z.id}|${s.sezon}|${m}`, { imie: pelne(z), oferta: OPCJE_PO35[op].opis(miasto) }), 2);
    if (!decydujeGracz(s, z.id)) {
      const chce = op === "dzieci" ? mozeTrenowacDzieci(o) && r.szansa(0.6) : r.szansa(op === "praca" ? 0.3 : 0.45);
      if (chce) wybierzPo35(s, z.id, op);
    }
  }
  // oldboje: niedziele kwiecień–październik, gdy brak meczu ligowego tego dnia (model: co druga niedziela)
  if (p.wybrane.includes("oldboje") && dT === 0 && m >= 4 && m <= 10 && (dzienB(s) / 7) % 2 < 1) {
    const r = losB(s, "oldb", z.id, dzienB(s)); p.oldbojeMecze++;
    const g = r.int(0, 2);
    z.kondycja = cl((z.kondycja ?? 100) - 4, 0, 100);
    if (r.szansa(0.3)) logB(s, o, 30, "🍺", `Oldboje: ${r.int(2, 6)}:${r.int(1, 5)}${g ? `, ${g} ${g === 1 ? "gol" : "gole"}` : ""} — a potem grill i wspomnienia.`, 1);
  }
  // grupa dzieci: środy i piątki
  const gd = p.grupaDzieci;
  if (gd && (dT === 3 || dT === 5) && !(m === 7 || m === 8)) {
    gd.treningi++;
    if (gd.treningi % 6 === 1) { logB(s, o, 30, "🧒", tekstB(s, "dzieci", `dz|${z.id}|${gd.treningi}`, { imie: pelne(z), kat: gd.kat, dzieci: gd.dzieci }), 1); dodajImpuls(s, z, 1, -1, 4); }
    z.morale = cl(z.morale + 0.3, 0, 100);
  }
}
