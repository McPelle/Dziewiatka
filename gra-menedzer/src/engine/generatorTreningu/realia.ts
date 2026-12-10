// Realia treningu wg szczebla: koszty obiektów (wynajem hali / balonu / sali gimnastycznej / sztucznego boiska,
// oświetlenie po zmroku), regulamin wewnętrzny drużyny (kary za spóźnienia — w amatorach „do skarbonki drużyny”,
// u zawodowców do kasy klubu), otwarty trening dla kibiców, zawodnicy na testach, smaczki szatni.
// Ceny orientacyjne z cenników gminnych ośrodków sportu i hal pneumatycznych (2024–2026): hala/balon na pełne boisko
// 350–700 zł/h, sala gimnastyczna 80–180 zł/h, sztuczne boisko pełnowymiarowe 200–400 zł/h, orlik — bezpłatnie
// (rezerwacja w gminie), oświetlenie boiska 60–150 zł za wieczór.
import type { StanGry, Zawodnik } from "../types";
import { raportTestu } from "../testy";
import { losZ, wez, type Los } from "./los";
import { stanTreningu } from "./stan";
import type { DzienTreningu } from "./typy";
import { odm } from "../losuj";
import { ksieguj } from "../ksiegaFinansow/ksiega"; // łatka 1.6: kategorie księgi (wcześniej „Pozostałe”)

const skr = (z: Zawodnik) => (z.imie ? `${z.imie[0]}. ${z.nazwisko}` : z.nazwisko);

/** Koszt obiektów dnia (zł) i opis — klub zawodowy trenuje u siebie bez opłat. */
export function kosztObiektow(s: StanGry, plan: DzienTreningu, r: Los): { zl: number; opis: string[] } {
  const k = s.kluby[s.mojKlub];
  if (plan.szczebel === "pro" || !plan.sesje.length) return { zl: 0, opis: [] };
  let zl = 0; const opis: string[] = [];
  for (const ses of plan.sesje) {
    const h = Math.max(1, Math.round(ses.min / 60 * 2) / 2);
    const kod = ses.miejsce.kod;
    if (kod === "hala") { const c = Math.round((350 + r() * 300) * h / 10) * 10; zl += c; opis.push(`wynajem hali pneumatycznej (${h} h): ${c} zł`); }
    else if (kod === "sala") { const c = Math.round((80 + r() * 90) * h / 10) * 10; zl += c; opis.push(`wynajem sali gimnastycznej: ${c} zł`); }
    else if (kod === "sztuczne" && plan.szczebel === "amator" && k.murawa !== "sztuczna") { const c = Math.round((200 + r() * 180) * h / 10) * 10; zl += c; opis.push(`wynajem sztucznego boiska: ${c} zł`); }
    else if (plan.ciemno && (kod === "stadion" || kod === "boczne" || kod === "baza") && ses.typ === "boisko") { const c = Math.round((60 + r() * 80) / 10) * 10; zl += c; opis.push(`prąd za oświetlenie: ${c} zł`); }
  }
  return { zl, opis };
}

/** Kara z regulaminu wewnętrznego za spóźnienie (zł) wg szczebla. */
export function karaZaSpoznienie(poziom: number, min: number): number {
  if (poziom <= 2) return min >= 15 ? 2000 : 1000;
  if (poziom <= 3) return min >= 15 ? 800 : 400;
  if (poziom <= 5) return min >= 15 ? 200 : 100;
  return min >= 15 ? 50 : 20;
}

/** Rozliczenie realiów dnia: koszty, kary, testowani, otwarty trening, smaczki. Zmienia kasę klubu i morale. */
export function realiaDnia(s: StanGry, plan: DzienTreningu, obecni: Zawodnik[], klucz: string): string[] {
  const k = s.kluby[s.mojKlub];
  const st = stanTreningu(s);
  const r = losZ("realia", s.mojKlub, klucz);
  const w: string[] = [];
  // koszty obiektów
  const ko = kosztObiektow(s, plan, r);
  if (ko.zl > 0) { k.kasa -= ko.zl; ksieguj(s, k.id, -ko.zl, "obiekt"); st.tydz.koszt += ko.zl; w.push(`💸 Koszty zajęć: ${ko.opis.join(", ")}.`); }
  // kary regulaminowe za spóźnienia
  if (st.sezonKar !== s.sezon) { st.sezonKar = s.sezon; st.karySezon = {}; }
  for (const sp of plan.spoznieni.slice(0, 3)) {
    const z = s.zawodnicy[sp.id]; if (!z) continue;
    const kara = karaZaSpoznienie(k.poziom, sp.min);
    const recydywa = (st.karySezon[z.id] ?? 0) > 0;
    st.karySezon[z.id] = (st.karySezon[z.id] ?? 0) + kara; st.tydz.kary += kara;
    z.morale = Math.max(0, z.morale - 1);
    if (plan.szczebel === "amator") w.push(`🐷 ${skr(z)}: ${kara} zł do skarbonki drużyny za spóźnienie${recydywa ? " — znowu! Skarbnik już nawet nie komentuje" : ""}. Z kasy drużyny pójdzie na grilla po sezonie.`);
    else { if (plan.szczebel === "pro") { k.kasa += kara; ksieguj(s, k.id, kara, "kary"); } w.push(`📕 ${skr(z)}: kara ${kara.toLocaleString("pl")} zł z regulaminu wewnętrznego za spóźnienie${recydywa ? " (kolejne w sezonie — rozmowa z trenerem)" : ""}.`); }
  }
  // zawodnicy na testach — trenują z drużyną
  for (const id of (k.testowani ?? []).slice(0, 2)) {
    const z = s.zawodnicy[id]; if (!z || r() > 0.5) continue;
    const t = raportTestu(z);
    w.push(`🧪 Na zajęciach testowany ${skr(z)} (${z.wiek} l.)${t ? ` — ${t}` : ""}.`);
  }
  // otwarty trening dla kibiców (zaplanowany w centrum treningowym)
  if (st.otwarty != null && st.otwarty <= (s.licznikDni ?? 0) && st.otwarty > (s.licznikDni ?? 0) - 7 && plan.sesje.some((x) => x.typ === "boisko")) {
    st.otwarty = -1 - (s.licznikDni ?? 0); // wykorzystany (ujemny = dzień otwarcia, blokada na 28 dni)
    const ile = k.poziom <= 2 ? 1500 + Math.floor(r() * 3500) : k.poziom <= 4 ? 150 + Math.floor(r() * 400) : 30 + Math.floor(r() * 90);
    s.zaufanieKibicow = Math.min(100, (s.zaufanieKibicow ?? 60) + (k.poziom <= 4 ? 3 : 2));
    for (const z of obecni) z.morale = Math.min(100, z.morale + 1);
    w.push(`🎟 Otwarty trening: ok. ${ile.toLocaleString("pl")} kibiców${k.poziom <= 4 ? " na trybunach" : " przy barierkach"}. ${wez(r, ["Po zajęciach autografy i zdjęcia z dziećmi ze szkółki.", "Najmłodsi kibice dostali piłki z podpisami drużyny.", "Brawa po każdym golu w gierce — chłopaki grali jak w meczu.", "Kapitan podziękował kibicom przez megafon, a trener pozwolił dzieciakom wbiec na boisko na koniec."])}`);
  } else if (plan.szczebel === "amator" && r() < 0.06) {
    w.push(`👴 ${wez(r, ["Pod płotem jak zwykle kilku stałych bywalców — komentują każde podanie głośniej niż trener.", "Na ławce przy boisku prezes z wójtem — przyszli „tylko popatrzeć”.", "Na trening przyszedł były zawodnik klubu z synem — mały dostał piłkę i biegał z drużyną przy rozgrzewce."])}`);
  }
  return w;
}

/** Zaplanuj otwarty trening (najbliższe zajęcia). Raz na 28 dni. */
export function zaplanujOtwartyTrening(s: StanGry): string | null {
  const st = stanTreningu(s);
  const dzis = s.licznikDni ?? 0;
  if (st.otwarty != null && st.otwarty < 0 && dzis - (-1 - st.otwarty) < 28) return `Otwarty trening był niedawno — następny możliwy za ${odm(28 - (dzis - (-1 - st.otwarty)), "dzień", "dni", "dni")}.`;
  if (st.otwarty != null && st.otwarty >= dzis - 7 && st.otwarty >= 0) return "Otwarty trening jest już zaplanowany na najbliższe zajęcia.";
  st.otwarty = dzis;
  return null;
}
export function otwartyZaplanowany(s: StanGry): boolean { const st = s.planTreningu; return !!st && st.otwarty != null && st.otwarty >= 0 && st.otwarty >= (s.licznikDni ?? 0) - 7; }
