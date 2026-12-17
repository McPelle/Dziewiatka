// Przyjęcie juniora do akademii (#24): nikt nie „dołącza od ręki”. Zanim chłopak wejdzie na trening i do protokołu
// meczu ligi juniorów, klub potrzebuje:
//  • pisemnej zgody rodziców (opiekunów prawnych) — deklaracja członkowska / karta zgłoszenia małoletniego, zgoda RODO
//    i na wizerunek; rodzice mogą odmówić (szkoła, dojazdy, inna akademia);
//  • orzeczenia lekarskiego o zdolności do uprawiania piłki nożnej (rozporządzenie MZ w sprawie orzekania o zdolności
//    do uprawiania danego sportu przez dzieci i młodzież do 21 r.ż. — badania w poradni medycyny sportowej bezpłatne
//    w ramach NFZ; do 16 lat część badań co 6 miesięcy — tak jak w extranet.ts); czasem skierowanie na dodatkowe
//    badania (EKG/ECHO serca), rzadko przeciwwskazanie;
//  • karty zawodnika w Extranecie (potwierdzenie do klubu przez ZPN) — bez niej junior nie jest uprawniony do gry.
// UPROSZCZENIA GRY (szacunki): rodzice 1–5 dni (za granicą 6–14), poradnia NFZ 5–14 dni, kluby szczebla centralnego
// badają u siebie (1–3 dni, 250 zł), dodatkowe badania +7–12 dni, potwierdzenie w Extranecie 1–3 dni. W trakcie junior
// jest na liście akademii, ale nie można go powołać do pierwszego zespołu.
import { dataGry, nrDnia, dataZNr } from "../extranet";
import { imieINazwisko, dopOsoby } from "../odmiana";
import { przytnijSkrzynke } from "../skrzynka";
import { zpnSciezki } from "../zpn";
import { rodzinaJuniora } from "../akademia/zawodnik";
import type { StanGry, Zawodnik } from "../types";
import { rng, stanPK, stanPKJesli, wariant, type PrzyjecieAkademii } from "./stan";

const wiad = (s: StanGry, t: string) => { s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: t }); przytnijSkrzynke(s); };
const dzis = (s: StanGry) => { try { return nrDnia(dataGry(s)); } catch { return 0; } };

/** Zgłoszenie kandydata (hak w miejscach, gdzie junior trafia do akademii). Junior już jest na liście akademii —
 *  proces może go z niej usunąć (odmowa). `kanal` — skąd przyszedł (do komunikatów). */
export function rozpocznijPrzyjecie(s: StanGry, z: Zawodnik, kanal: string): void {
  const st = stanPK(s); const d = dzis(s);
  if (st.przyjecia[z.id]) return;
  const r = rng(`przyj|${z.id}|${d}`);
  const rod = rodzinaJuniora(s, z);
  const zwloka = rod.typ === "rodzice za granicą" ? 6 + Math.floor(r() * 9) : 1 + Math.floor(r() * 5);
  st.przyjecia[z.id] = { etap: "rodzice", kanal, od: d, termin: d + zwloka, koszt: 0 };
  wiad(s, `📝 ${imieINazwisko(z)} (${z.wiek} l.) — zanim zostanie zawodnikiem akademii: pisemna zgoda rodziców${rod.typ === "rodzice za granicą" ? " (rodzice pracują za granicą — dokumenty pocztą)" : ""}, badania w poradni medycyny sportowej i karta w Extranecie.`);
}
/** Czy junior jest jeszcze w trakcie przyjęcia (nieuprawniony, bez powołania do seniorów). */
export function wTrakciePrzyjecia(s: StanGry, id: string): PrzyjecieAkademii | undefined {
  const p = stanPKJesli(s)?.przyjecia[id];
  return p && p.etap !== "przyjety" && p.etap !== "odmowa" ? p : undefined;
}
export function opisPrzyjecia(p: PrzyjecieAkademii): string {
  const t = dataZNr(p.termin);
  return p.etap === "rodzice" ? `czeka na zgodę rodziców (do ${t})` : p.etap === "badania" ? `badania w poradni medycyny sportowej: ${t}` : p.etap === "dodatkowe" ? `dodatkowe badania serca (EKG/ECHO): ${t}` : p.etap === "extranet" ? `karta w Extranecie — potwierdzenie do ${t}` : p.etap === "przyjety" ? "przyjęty" : `nie dołączył: ${p.powod ?? ""}`;
}
/** Blokada powołania do pierwszego zespołu w trakcie przyjęcia (hak: juniorzy.promujJuniora). */
export function blokadaPowolania(s: StanGry, id: string): string | null {
  const p = wTrakciePrzyjecia(s, id); if (!p) return null;
  const z = s.zawodnicy[id];
  return `${z ? imieINazwisko(z) : "Junior"} jeszcze nie jest zawodnikiem klubu — ${opisPrzyjecia(p)}.`;
}

const ODMOWY = [
  "rodzice wybrali akademię bliżej domu",
  "rodzice: „najpierw szkoła — może za rok”",
  "rodzice nie dadzą rady z dowozami na treningi",
  "chłopak dostał propozycję z innej akademii i rodzice ją przyjęli",
  "mama nie podpisała — boi się kontuzji",
];
function usun(s: StanGry, z: Zawodnik): void {
  const k = s.kluby[s.mojKlub];
  if (k) k.juniorzy = (k.juniorzy ?? []).filter((x) => x !== z.id);
  if (z.klubId === s.mojKlub) z.klubId = null;
  delete s.zawodnicy[z.id];
}

/** Codziennie: kolejne etapy przyjęć. */
export function dzienPrzyjec(s: StanGry): void {
  const st = stanPKJesli(s); if (!st) return;
  const d = dzis(s); if (!d) return;
  const k = s.kluby[s.mojKlub];
  for (const [id, p] of Object.entries(st.przyjecia)) {
    const z = s.zawodnicy[id];
    if (!z || !k || !(k.juniorzy ?? []).includes(id)) { delete st.przyjecia[id]; continue; }
    if (p.etap === "przyjety" || p.etap === "odmowa") { if (d - p.od > 60) delete st.przyjecia[id]; continue; }
    if (d < p.termin) continue;
    const r = rng(`przyj|${id}|${p.etap}|${p.od}`);
    if (p.etap === "rodzice") {
      const rod = rodzinaJuniora(s, z);
      const pOdm = (rod.typ === "nadopiekuńcza mama" ? 0.18 : rod.typ === "rodzice za granicą" ? 0.12 : 0.05) + (rod.km >= 35 && !rod.internat ? 0.1 : 0);
      if (r() < pOdm) { p.etap = "odmowa"; p.powod = rod.km >= 35 && !rod.internat && r() < 0.6 ? `${rod.km} km do klubu — rodzice nie dadzą rady z dowozami` : wariant(s, "przyj-odm", ODMOWY, r); wiad(s, `👪 ${imieINazwisko(z)} (${z.wiek} l., ${p.kanal}) nie dołączy do akademii: ${p.powod}.`); usun(s, z); continue; }
      const centralny = (k.poziom ?? 9) <= 3;
      p.etap = "badania"; p.termin = d + (centralny ? 1 + Math.floor(r() * 3) : 5 + Math.floor(r() * 10));
      if (centralny) { p.koszt = 250; k.kasa -= 250; }
      continue;
    }
    if (p.etap === "badania" || p.etap === "dodatkowe") {
      if (p.etap === "badania" && r() < 0.04) { p.etap = "dodatkowe"; p.termin = d + 7 + Math.floor(r() * 6); wiad(s, `🩺 ${imieINazwisko(z)} (kandydat do akademii): lekarz kieruje na dodatkowe badania serca (EKG wysiłkowe, ECHO) — przyjęcie wstrzymane do wyników.`); continue; }
      if (p.etap === "dodatkowe" && r() < 0.15) { p.etap = "odmowa"; p.powod = "kardiolog nie dopuścił do wyczynowego uprawiania sportu"; wiad(s, `💔 ${imieINazwisko(z)}: ${p.powod}. Rodzice dziękują klubowi — chłopak zostanie przy rekreacji.`); usun(s, z); continue; }
      p.etap = "extranet"; p.termin = d + 1 + Math.floor(r() * 3);
      continue;
    }
    if (p.etap === "extranet") {
      p.etap = "przyjety";
      wiad(s, `✅ ${imieINazwisko(z)} (${z.wiek} l., ${z.poz}) oficjalnie w akademii: zgoda rodziców, orzeczenie lekarskie (ważne ${z.wiek < 16 ? "6 miesięcy" : "rok"}) i karta potwierdzona przez ${zpnSciezki(s.sciezka).skrot} w Extranecie.${p.koszt ? ` Badania w klubie: ${p.koszt} zł.` : " Badania w poradni medycyny sportowej — bez kosztów (NFZ)."}`);
    }
  }
}

/** Liczba kandydatów w toku (UI Akademii). */
export const przyjeciaWToku = (s: StanGry): { z: Zawodnik; p: PrzyjecieAkademii }[] =>
  Object.entries(stanPKJesli(s)?.przyjecia ?? {}).map(([id, p]) => ({ z: s.zawodnicy[id], p })).filter((x) => x.z && x.p.etap !== "przyjety" && x.p.etap !== "odmowa");

void dopOsoby;
