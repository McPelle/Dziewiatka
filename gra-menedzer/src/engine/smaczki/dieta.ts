// Punkt 2 — dieta i sen. Plan żywienia (swobodna, zbilansowana, sportowa, redukcja, masa) i docelowa liczba godzin snu;
// sen faktyczny = cel minus to, co go zabiera (praca zmianowa, dojazdy, nauka i matura, małe dzieci, nocne wyjścia, stres).
// Dług snu i nawyki → regeneracja (kondycja), forma, podatność na urazy, waga (wspólny model wagi budowaGra: z.waga /
// z.wagaMeczowa), atrybuty wytrzymałości i sprawności, koszt jedzenia i suplementów (portfel). Dietetyk klubu pomaga.
import { kondycjaZSufitem } from "../generatorOkresuPrzygotowawczego/przygotowanie";
import type { StanGry, Zawodnik } from "../types";
import { cechaOsoby, cl, decydujeGraczKlub, logS, losS, niedawno, odczytSmaczkow } from "./stan";
import { ustawZrodloSnu } from "../generatorTreningu/obciazenia"; // P64
import { SEN } from "./zasady";
import { nowaDecyzja } from "./decyzje";
import { ksiegujS, naUtrzymaniu, zastosujSkutki } from "./wplyw";
import { slotyOsoby, tekstS } from "./rozmowy";
import { zarejestrujSmaczek, type KontekstDnia, type KontekstOsoby } from "./rejestr";
import type { DietaS, OsobaS, PlanDiety } from "./typy";
import { um } from "../umiejetnosci";
import { personelOdczyt } from "../generatorSztabu/stan";
import { stanRodziny } from "../generatorKarier/zycie";

export const PLANY_DIETY: Record<PlanDiety, { nazwa: string; opis: string; reg: number; waga: number; koszt: number }> = {
  swobodna: { nazwa: "Swobodna", opis: "Co pod ręką: bułka na stacji, obiad u mamy, fast food po meczu.", reg: -0.35, waga: 0.12, koszt: 900 },
  zbilansowana: { nazwa: "Zbilansowana", opis: "Regularne posiłki, warzywa, mniej słodyczy.", reg: 0.1, waga: 0, koszt: 1150 },
  sportowa: { nazwa: "Sportowa (plan dietetyka)", opis: "Węglowodany pod obciążenie, białko po treningu, nawodnienie, posiłek przed meczem.", reg: 0.4, waga: -0.03, koszt: 1550 },
  redukcja: { nazwa: "Redukcja wagi", opis: "Deficyt kaloryczny pod kontrolą — waga w dół, regeneracja nieco słabsza.", reg: -0.1, waga: -0.3, koszt: 1250 },
  masa: { nazwa: "Budowanie masy", opis: "Nadwyżka kalorii i więcej białka — siła rośnie, szybkość może ucierpieć.", reg: 0.15, waga: 0.25, koszt: 1650 },
};
/** Potrzeba snu wg wieku (zalecenia: nastolatki 8–10 h, dorośli ≥ 7 h). */
export const potrzebaSnu = (wiek: number) => (wiek < 18 ? (SEN.nastolatekMin + SEN.nastolatekMax) / 2 : SEN.doroslyOpt);

function initDieta(s: StanGry, z: Zawodnik, o: OsobaS) {
  const prof = um(z, "prof") / 100; const r = losS(s, "dieta-init", z.id);
  const pro = z.kontraktTyp === "zawodowy";
  const plan: PlanDiety = pro ? (prof > 0.55 ? "sportowa" : "zbilansowana") : prof > 0.7 ? "zbilansowana" : r.f() < 0.55 ? "swobodna" : "zbilansowana";
  const d: DietaS = { plan, sen: Math.round(potrzebaSnu(z.wiek) * 2) / 2, senOst: potrzebaSnu(z.wiek) - 0.5, jakosc: Math.round(30 + prof * 50 + r.f() * 15), suple: pro ? "certyfikowane" : "brak", dlugSnu: 2 };
  o.dieta = d;
}

/** Ile snu zabierają dziś inne sprawy (godziny). */
export function przeszkodySnu(s: StanGry, z: Zawodnik, o: OsobaS, c: KontekstDnia): { h: number; powod: string } {
  let h = 0; let powod = "";
  const dodaj = (x: number, p: string) => { if (x > 0.05) { h += x; if (!powod || x > 0.6) powod = p; } };
  if (o.praca?.etat === "zmiany" && (c.d + (cechaOsoby(z, "zmiana") * 7 | 0)) % 7 < 2) dodaj(1.6, "nocne zmiany w pracy");
  if (o.praca && o.praca.etat !== "brak" && c.dow >= 1 && c.dow <= 5) dodaj(0.3, "wczesne wstawanie do pracy");
  if (o.dojazd.minuty > 35 && c.trening) dodaj((o.dojazd.minuty - 35) / 45, "długie dojazdy na treningi");
  if (o.stres > 30) dodaj((o.stres - 30) / 60, o.szkola && !o.szkola.ukonczona ? "nauka i nerwy przed egzaminami" : "nerwy i myśli przed snem");
  if (z.bio) { const rd = stanRodziny(z, z.bio); if (rd.dzieci.length) dodaj(Math.min(1, rd.dzieci.length * 0.45), "małe dziecko budzi się w nocy"); }
  if ((c.dow === 5 || c.dow === 6) && losS(s, "noc", z.id, c.d).f() < o.prywatne.noc / 260) dodaj(2.2, "późne wyjście ze znajomymi");
  return { h, powod: powod || "codzienne sprawy" };
}

function dzienDiety(s: StanGry, z: Zawodnik, o: OsobaS, c: KontekstDnia, k: KontekstOsoby) {
  const d = o.dieta; const plan = PLANY_DIETY[d.plan] ?? PLANY_DIETY.zbilansowana;
  const potrzeba = potrzebaSnu(z.wiek);
  const prz = przeszkodySnu(s, z, o, c);
  const r = losS(s, "sen", z.id, c.d);
  const sen = cl(d.sen - prz.h + (r.f() - 0.5) * 0.8, 3.5, 11);
  // dług snu nie rośnie bez końca: organizm część odrabia sam (drzemki, dłuższy sen w wolne dni) — ok. 8% dziennie (model);
  // bez tego stały niedobór 0,3 h/dobę dawał po dwóch miesiącach dług 25+ h i ciągły spadek kondycji tylko u śledzonej osoby
  d.dlugSnu = cl(d.dlugSnu * 0.92 + Math.max(0, potrzeba - sen) - Math.max(0, sen - potrzeba) * 0.6, 0, 30);
  d.senOst = Math.round((d.senOst * 6 + sen) / 7 * 10) / 10;
  // dietetyk w klubie (personel) podnosi jakość nawyków; koszt jedzenia ponad „normalne” (plan) — codziennie z portfela
  let dietetyk = false; try { dietetyk = z.klubId === s.mojKlub && !!personelOdczyt(s)?.osoby.some((x) => x.rola === "dietetyk"); } catch { dietetyk = false; }
  const celJak = (d.plan === "sportowa" ? 80 : d.plan === "swobodna" ? 25 : 55) + (dietetyk ? 10 : 0) + um(z, "prof") / 10;
  d.jakosc = cl(Math.round((d.jakosc + (celJak - d.jakosc) * 0.02) * 10) / 10, 0, 100);
  // na utrzymaniu rodziców: z własnej kieszeni tylko to, co ponad zwykłe domowe posiłki
  ksiegujS(o, c.iso, "jedzenie", -Math.round((naUtrzymaniu(z, o) ? Math.max(40, plan.koszt - 950) : plan.koszt) / 30));
  if (d.suple !== "brak" && c.dzienMies === 1) ksiegujS(o, c.iso, "suplementy", d.suple === "certyfikowane" ? -120 : -60);
  // regeneracja: dzień po dniu (kondycja), raz w tygodniu forma i podatność
  const reg = plan.reg + (d.jakosc - 50) / 160 - Math.min(2, d.dlugSnu / 6) * 0.5;
  z.kondycja = kondycjaZSufitem(s, z, cl(Math.round((z.kondycja + reg) * 10) / 10, 0, 100)); // sesja 5 (L1): przyrost do sufitu z przygotowania
  if (c.tydzien) {
    const forma = d.dlugSnu > 9 ? -0.2 : d.dlugSnu < 3 && d.jakosc > 55 ? 0.06 : 0;
    zastosujSkutki(s, z, o, { forma, podatnosc: d.dlugSnu > 12 ? 0.006 : d.dlugSnu < 3 && d.jakosc > 60 ? -0.003 : 0 }, c.iso, "dieta");
    // waga: wspólne pola budowaGra (z.waga / z.wagaMeczowa)
    if (z.waga && z.wagaMeczowa) {
      const delta = plan.waga + (z.waga > z.wagaMeczowa + 3 && d.plan === "sportowa" ? -0.2 : 0) + (r.f() - 0.5) * 0.2;
      z.waga = Math.round(cl(z.waga + delta, z.wagaMeczowa - 8, z.wagaMeczowa + 15) * 10) / 10;
    }
  }
  if (c.nowyMiesiac) {
    // atrybuty: dobre nawyki przez miesiąc → wytrzymałość i sprawność; masa → siła
    if (d.dlugSnu < 4 && d.jakosc > 60) zastosujSkutki(s, z, o, { atr: { wytrz: 0.18, spraw: 0.12 } }, c.iso, "dieta");
    if (d.plan === "masa") zastosujSkutki(s, z, o, { atr: { sila: 0.25 } }, c.iso, "dieta");
    if (z.waga && z.wagaMeczowa && Math.abs(z.waga - z.wagaMeczowa) >= 2.5 && !niedawno(s, o, "waga", 50)) {
      const ocena = z.waga > z.wagaMeczowa ? "Za dużo — szybkość i zwrotność na tym cierpią." : "Za mało — brakuje siły w starciach.";
      logS(s, o, "dieta", "⚖️", tekstS(s, "dieta_waga", `${z.id}|${c.d}`, slotyOsoby(z, { waga: z.waga.toFixed(1).replace(".", ","), wagaM: z.wagaMeczowa.toFixed(1).replace(".", ","), ocena, dietetyk: dietetyk ? "dietetyczki klubu" : "trenera przygotowania" })), 2);
      zastosujSkutki(s, z, o, { forma: -0.15, stres: 3 }, c.iso, "dieta");
    } else if (d.dlugSnu < 3 && d.jakosc > 70 && !niedawno(s, o, "dietaDobrze", 80)) {
      logS(s, o, "dieta", "🥗", tekstS(s, "dieta_dobrze", `${z.id}|${c.d}`, slotyOsoby(z, { dietetyk: dietetyk ? "Dietetyczka klubu" : "Trener" })), 1);
    }
  }
  if (d.dlugSnu > 9 && !niedawno(s, o, "sen", 21)) {
    logS(s, o, "dieta", "😴", tekstS(s, "dieta_sen", `${z.id}|${c.d}`, slotyOsoby(z, { sen: d.senOst.toFixed(1).replace(".", ","), powod: prz.powod })), 2);
  }
  // pokusa po meczu (decyzja osobista)
  if (k.mecz && !niedawno(s, o, "pokusa", 28, false) && r.f() < 0.22) {
    o.ost.pokusa = c.d;
    nowaDecyzja(s, z, o, { kod: "dieta", rodzaj: "pokusa", tytul: "Jedzenie po meczu", opis: tekstS(s, "dieta_pokusa", `${z.id}|${c.d}`, slotyOsoby(z, { kolega: undefined })), dni: 1, opcje: [
      { kod: "z druzyna", tekst: "Jem z drużyną — integracja też się liczy", skutki: { morale: 3, forma: -0.05, kasa: -45 } },
      { kod: "plan", tekst: "Trzymam się planu: ryż, kurczak, woda", skutki: { forma: 0.05, morale: -1, kondycja: 2 } },
      { kod: "pol", tekst: "Pół porcji, a jutro dłuższe rozbieganie", skutki: { morale: 2, kondycja: -2 } },
    ] });
  }
}

/** Ustawienia (UI): plan diety, sen, suplementy — sprawy „klubowe” (menedżer dla kadry, gracz dla swojej postaci). */
export function ustawDiete(s: StanGry, o: OsobaS, zid: string, x: { plan?: PlanDiety; sen?: number; suple?: DietaS["suple"] }): string | null {
  if (!decydujeGraczKlub(s, zid)) return "O diecie tego zawodnika decyduje on sam i jego klub.";
  if (x.plan && PLANY_DIETY[x.plan]) o.dieta.plan = x.plan;
  if (x.sen != null) o.dieta.sen = cl(Math.round(x.sen * 2) / 2, 6, 10.5);
  if (x.suple) o.dieta.suple = x.suple;
  return null;
}

// P64 (2.1.20): sen z planu diety i snu zasila ankietę wellness monitoringu obciążeń (generatorTreningu/obciazenia) —
// wellness → ryzyko urazu (P53) i regeneracja; kondycja dzień po dniu — jak dotąd (dzienDiety).
ustawZrodloSnu((s, z) => { const o = odczytSmaczkow(s)?.osoby[z.id]; return o?.dieta ? o.dieta.senOst : null; });
/** P64: regeneracja między meczami — dieta, sen, dług snu i dzienny wpływ na kondycję (ta sama formuła co dzienDiety). */
export function regeneracjaZawodnika(s: StanGry, zid: string): { plan: string; jakosc: number; sen: number; potrzeba: number; dlugSnu: number; kondycjaDzien: number; decyduje: boolean } | null {
  const o = odczytSmaczkow(s)?.osoby[zid]; const z = s.zawodnicy[zid]; if (!o?.dieta || !z) return null;
  const d = o.dieta; const plan = PLANY_DIETY[d.plan] ?? PLANY_DIETY.zbilansowana;
  const reg = plan.reg + (d.jakosc - 50) / 160 - Math.min(2, d.dlugSnu / 6) * 0.5;
  return { plan: plan.nazwa, jakosc: Math.round(d.jakosc), sen: d.senOst, potrzeba: potrzebaSnu(z.wiek), dlugSnu: Math.round(d.dlugSnu * 10) / 10, kondycjaDzien: Math.round(reg * 100) / 100, decyduje: decydujeGraczKlub(s, zid) };
}
zarejestrujSmaczek({ kod: "dieta", nazwa: "Dieta i sen", ikona: "🥗", punkt: 2, init: initDieta, dzien: dzienDiety });
