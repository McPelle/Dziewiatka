// Licencje trenerskie UEFA (C → B → A → PRO): doświadczenie daje prawo zapisu, licencję zdobywa się na płatnym kursie
// (kilka miesięcy, egzamin). Liga wymaga odpowiedniej licencji — bez niej: prowadzenie warunkowe w trakcie kursu albo kara.
import type { StanGry } from "./types";
import { typLigi, type TypLigi } from "./regulyZpn";
import { zpnZnany } from "./zpn";
import { dataGry } from "./extranet";

import { ODSTEP_KURSOW, STAZ_B } from "./koniecKariery/staleKursow";
import { SZCZEBEL_P21, TERMIN_ZASTEPSTWA_DNI, terminP21, wystarcza } from "./uprawnieniaTrenera"; // P112 // P111: te same zasady kursów co po karierze zawodnika
export type Licencja = "C" | "B" | "A" | "PRO";
const RANGA: Record<Licencja, number> = { C: 0, B: 1, A: 2, PRO: 3 };
export const KURSY: Record<Exclude<Licencja, "C">, { koszt: number; tygodnie: number; pkt: number; opis: string }> = {
  B: { koszt: 9000, tygodnie: 16, pkt: 4, opis: "Kurs UEFA B — szkoła trenerów ZPN: zajęcia weekendowe, staż w klubie, egzamin praktyczny." },
  A: { koszt: 18000, tygodnie: 24, pkt: 9, opis: "Kurs UEFA A — PZPN: moduły w Szkole Trenerów, staż w klubie centralnym, praca dyplomowa." },
  PRO: { koszt: 45000, tygodnie: 40, pkt: 16, opis: "Kurs UEFA Pro — elita: staże zagraniczne, analityka, zarządzanie sztabem; egzamin przed komisją." },
};
/** Wymagana licencja wg typu ligi (uchwały PZPN/ZPN): Ekstraklasa, I liga — UEFA Pro; II i III liga — UEFA A;
 *  IV liga — UEFA B; V liga / okręgówka — UEFA B; klasy A, B, C — UEFA C. Typ z nazwy ligi (numer szczebla różni się między województwami). */
/** Wymagania wojewódzkich ZPN, gdy regulamin 2026/27 podaje je wprost (tabela „skrócone przepisy gry”, pkt 12) — mają
 *  pierwszeństwo przed wartościami ogólnymi. K-PZPN: Załącznik nr 5 do Regulaminu 2026/27 (IV liga UEFA A, okręgowa UEFA B,
 *  klasy A i B Grassroots C ≈ C w grze); WMZPN: Regulaminy rozgrywek 2026/27 (IV liga i okręgowa UEFA B, klasa A UEFA C).
 *  Raport zgodności: scripts/zgodnosc. */
const LIC_ZPN: Partial<Record<string, Partial<Record<TypLigi, Licencja>>>> = {
  KP: { IV: "A", OKR: "B", A: "C", B: "C" },
  WM: { IV: "B", OKR: "B", A: "C" },
  // WZPN: Regulamin rozgrywek seniorów 2026/27 § 14 ust. 1 (IV liga, Piąta liga, okręgowa UEFA B; klasa A Grassroots C/UEFA C; klasa B UEFA C/Animator)
  WLKP: { IV: "B", V: "B", OKR: "B", A: "C", B: "C" },
  // LZPN: Regulamin seniorskich rozgrywek 2026/27, zał. 2A pkt 12 (IV liga UEFA A, okręgowa UEFA B, klasy A i B UEFA C / animator)
  LUBL: { IV: "A", OKR: "B", A: "C", B: "C" },
};
export function wymaganaLicencja(poziom: number, nazwaLigi?: string, sciezka?: string): Licencja {
  const typ = nazwaLigi ? typLigi(nazwaLigi) : null;
  const zpn = typ && poziom >= 5 ? zpnZnany(sciezka) : undefined;
  const wg = zpn ? LIC_ZPN[zpn.kod]?.[typ!] : undefined;
  if (wg) return wg;
  if (typ === "A" || typ === "B" || typ === "C") return "C";
  if (typ === "IV" || typ === "V" || typ === "OKR") return "B";
  return poziom <= 2 ? "PRO" : poziom <= 4 ? "A" : poziom <= 6 ? "B" : "C";
}
export function punktyDorobku(s: StanGry): number {
  const h = s.historia ?? []; return h.length + h.filter((x) => x.wynik === "awans" || x.wynik === "mistrz").length * 2 + h.filter((x) => x.wynik === "mistrz").length * 3;
}
export function nastepnaLicencja(s: StanGry): Exclude<Licencja, "C"> | null { const l = (s.trenerLicencja ?? "C") as Licencja; return l === "C" ? "B" : l === "B" ? "A" : l === "A" ? "PRO" : null; }

/** P111 (2.1.18): wspólne zasady kolejnego kursu dla kariery menedżera i byłego zawodnika (koniecKariery/sciezki: nastepnyKurs).
 *  Uchwała PZPN V/75 (tekst jednolity, 02.2025): kolejny kurs nie wcześniej niż rok po dyplomie poprzedniego (§ 30 dla UEFA B,
 *  analogicznie § 14–15 UEFA A i § 5–7 UEFA Pro — `ODSTEP_KURSOW`); były zawodnik z 5 sezonami na III lidze lub wyżej startuje
 *  od UEFA B bez dorobku trenerskiego (§ 30). Dorobek trenerski (pkt) to model gry dla pozostałych. */
export function warunekKursu(s: StanGry): { cel: Exclude<Licencja, "C">; czekajDo?: number; dorobekWymagany: boolean } | null {
  const cel = nastepnaLicencja(s); if (!cel) return null;
  const ma = (s.trenerLicencja ?? "C") as Licencja; const dyplom = s.trenerDyplomy?.[ma];
  const czekajDo = dyplom != null && dyplom + ODSTEP_KURSOW > s.sezon ? dyplom + ODSTEP_KURSOW : undefined;
  const bylyZawodnikB = cel === "B" && (s.trenerStaz?.doIII ?? 0) >= STAZ_B.lat;
  return { cel, ...(czekajDo ? { czekajDo } : {}), dorobekWymagany: !bylyZawodnikB };
}

export function zapiszNaKurs(s: StanGry): string | null {
  const cel = nastepnaLicencja(s); if (!cel) return "Masz już najwyższą licencję UEFA Pro.";
  if (s.kursLicencji) return "Już jesteś na kursie.";
  const w = warunekKursu(s)!;
  if (w.czekajDo) return `Kurs UEFA ${cel === "PRO" ? "Pro" : cel} możliwy od sezonu ${w.czekajDo}/${String((w.czekajDo + 1) % 100).padStart(2, "0")} — co najmniej rok po dyplomie poprzedniej licencji.`;
  const k = KURSY[cel]; if (w.dorobekWymagany && punktyDorobku(s) < k.pkt) return `Za mały dorobek trenerski (${punktyDorobku(s)}/${k.pkt} pkt — sezony, awanse, tytuły).`;
  const klub = s.kluby[s.mojKlub]; if (klub.kasa < k.koszt) return "Klub nie ma środków na opłacenie kursu.";
  klub.kasa -= k.koszt; s.kursLicencji = { cel, pozostalo: k.tygodnie };
  return null;
}
/** Jeden tydzień kursu licencyjnego (i egzamin na końcu). SIL-084: wołane co kolejkę i co 7 dni okresu przygotowawczego. */
export function tydzienKursu(s: StanGry): string | null {
  const kurs = s.kursLicencji; if (!kurs) return null;
  kurs.pozostalo--;
  if (kurs.pozostalo <= 0) {
    if (Math.random() < 0.88) { s.trenerLicencja = kurs.cel; s.trenerLicencjaOd = s.sezon; (s.trenerDyplomy ??= {})[kurs.cel] = s.sezon; s.kursLicencji = undefined; return `🎓 Egzamin zdany! Masz licencję trenerską UEFA ${kurs.cel}.`; }
    kurs.pozostalo = 4; return `📝 Egzamin na UEFA ${kurs.cel} niezdany — poprawka za 4 tygodnie.`;
  }
  return null;
}
/** Licencja trenerska wygasła? Konwencja Trenerska PZPN 2025 (uchwała V/64), art. 31 ust. 2: licencja ważna trzy lata
 *  kalendarzowe, nie dłużej niż do 31 grudnia trzy lata po wydaniu — przyznana/przedłużona w sezonie `od` → do 31.12.(od+3). */
export function licencjaWygasla(s: StanGry): boolean {
  const od = s.trenerLicencjaOd ?? s.sezon;
  if (s.sezon > od + 3) return true;
  if (s.sezon < od + 3) return false;
  try { return dataGry(s).getFullYear() > od + 3; } catch { return false; }
}
/** Tydzień: postęp kursu, egzamin; ostrzeżenia / kary za brak wymaganej licencji. */
export function tydzienLicencji(s: StanGry): string | null {
  const klub = s.kluby[s.mojKlub]; if (!klub) return null;
  // P112: I liga — Podręcznik licencyjny PZPN, P.08 (UEFA Pro) i P.21: trener bez wymaganej licencji (awans, wygaśnięcie)
  // → klub ma 10 dni na powierzenie funkcji osobie z uprawnieniami; po terminie sankcja co kolejkę (wysokość — model), także
  // w trakcie kursu (źródło nie przewiduje wyjątku „w trakcie kursu”). Asystent z licencją wpisany jako trener — bez sankcji.
  {
    const wym0 = wymaganaLicencja(klub.poziom, s.ligi[klub.poziom - 1]?.nazwa, s.sciezka), ma0 = (s.trenerLicencja ?? "C") as Licencja;
    const figurant = !!(s.personel?.figurant && s.personel.klubId === s.mojKlub);
    if (klub.poziom === SZCZEBEL_P21 && (!wystarcza(ma0, wym0) || licencjaWygasla(s)) && !figurant) {
      const dz = s.licznikDni ?? 0;
      if (!s.brakLicencji || s.brakLicencji.wym !== wym0) s.brakLicencji = { od: dz, wym: wym0 };
      const t = terminP21(s.brakLicencji.od, dz);
      const kurs = s.kursLicencji ? tydzienKursu(s) : null;
      if (!t.poTerminie) {
        if (s.brakLicencji.info) return kurs;
        s.brakLicencji.info = true;
        return `⏳ ${s.ligi[klub.poziom - 1]?.nazwa ?? "Liga"} wymaga od pierwszego trenera licencji UEFA ${wym0 === "PRO" ? "Pro" : wym0}. Klub ma ${TERMIN_ZASTEPSTWA_DNI} dni, by powierzyć tę funkcję osobie z uprawnieniami (np. asystentowi z licencją jako trenerowi w protokole) — potem Komisja ds. Licencji Klubowych nakłada sankcje.${kurs ? " " + kurs : ""}`;
      }
      const kara = [20000, 12000, 6000, 3000, 1500, 800, 400, 300, 200][Math.min(8, klub.poziom - 1)];
      klub.kasa -= kara;
      return `⚖️ Komisja ds. Licencji Klubowych: minął termin ${TERMIN_ZASTEPSTWA_DNI} dni, a pierwszy trener nie ma licencji UEFA ${wym0 === "PRO" ? "Pro" : wym0} — kara ${kara.toLocaleString("pl")} zł za mecz.${kurs ? " " + kurs : ""}`;
    } else if (s.brakLicencji) delete s.brakLicencji;
  }
  if (s.kursLicencji) return tydzienKursu(s);
  const wym = wymaganaLicencja(klub.poziom, s.ligi[klub.poziom - 1]?.nazwa, s.sciezka), ma = (s.trenerLicencja ?? "C") as Licencja;
  // Ważność licencji: 3 lata, przedłużenie po doszkalaniu (konferencja szkoleniowa) — po wygaśnięciu jak brak licencji
  const od = (s.trenerLicencjaOd ??= s.sezon);
  if (licencjaWygasla(s)) {
    if (s.kolejka === 1) return `🪪 Twoja licencja UEFA ${ma} wygasła (ważna do 31.12.${od + 3} r.). Zbierz 15 pkt doszkalania (konferencje, warsztaty, szkolenia online — Kariera trenera → Profil); wniosek po terminie idzie w trybie nadzwyczajnym z wyższą opłatą — inaczej Komisja Licencyjna nałoży kary.`;
    if (s.kolejka % 4 === 0 && s.kolejka > 0) { const kara = [20000, 12000, 6000, 3000, 1500, 800, 400, 300, 200][Math.min(8, klub.poziom - 1)]; klub.kasa -= kara; return `⚖️ Komisja Licencyjna: licencja trenera wygasła 31.12.${od + 3} r., brak doszkalania — kara ${kara.toLocaleString("pl")} zł.`; }
    return null;
  }
  if (s.sezon === od + 3 && s.kolejka === 1) return `🪪 31.12.${od + 3} r. kończy się ważność Twojej licencji UEFA ${ma}. Przedłużenie o kolejne 3 lata wymaga 15 pkt doszkalania (konferencja 3 pkt, kursokonferencja PZPN 5 pkt, warsztaty i konferencja online 2 pkt, webinar 1 pkt); wniosek do 20 grudnia — później tryb nadzwyczajny z wyższą opłatą.`;
  // Bez dorobku nie można zapisać się na kurs — wtedy ZPN pozwala prowadzić drużynę warunkowo (z trenerem z licencją w sztabie), bez kar.
  const cel = nastepnaLicencja(s); const mozeKurs = !!cel && punktyDorobku(s) >= KURSY[cel].pkt;
  if (RANGA[ma] < RANGA[wym] && !mozeKurs) {
    if (s.kolejka === 1) return `📋 Liga wymaga licencji UEFA ${wym}, a Ty masz ${ma}. Prowadzisz zespół warunkowo — zbierz dorobek (sezony, awanse), by zapisać się na kurs.`;
    return null;
  }
  if (RANGA[ma] < RANGA[wym] && cel && klub.kasa < KURSY[cel].koszt) return null; // klub nie stać na kurs — prowadzenie warunkowe bez kary
  if (RANGA[ma] < RANGA[wym] && s.personel?.figurant && s.personel.klubId === s.mojKlub) return null; // asystent z licencją wpisany jako trener w protokole (generatorSztabu: ryzyko kontroli liczy sam)
  if (RANGA[ma] < RANGA[wym] && s.kolejka % 4 === 0 && s.kolejka > 0) {
    const kara = [20000, 12000, 6000, 3000, 1500, 800, 400, 300, 200][Math.min(8, klub.poziom - 1)];
    klub.kasa -= kara; return `⚖️ Komisja Licencyjna: liga wymaga licencji UEFA ${wym}, a Ty masz ${ma} i nie jesteś na kursie — kara ${kara.toLocaleString("pl")} zł. Zapisz się na kurs (Sztab → Licencja).`;
  }
  return null;
}
