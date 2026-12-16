// Koniec kariery (2.0.5) — życie po karierze postaci gracza (StanGry.poKarierze). Ta sama osoba (DNA, wygląd, historia)
// wybiera ścieżkę: trener (kursy PZPN → praca → kariera menedżera), dyrektor, skaut, ekspert TV, agent (egzamin FIFA),
// działacz/prezes, sędzia (kurs kolegium ZPN), rekreacja, wyjście z piłki. Świat liczy się dalej tym samym silnikiem
// (dzien.ts/sezon.ts); tu tylko postęp ścieżki — deterministycznie (rzut z osoby, ścieżki, sezonu).
import type { StanGry, Zawodnik } from "../types";
import { dataBiezaca } from "../dzien";
import { wymaganaLicencja } from "../licencje";
import { limitWieku } from "../generatorSedziow/wiek";
import type { KlasaSedziego } from "../generatorSedziow/typy";
import { zpnZnany } from "../zpn";
import { STACJE_TV } from "../generatorTransmisji/media";
import { rzut } from "./decyzja";
import { KOLEJNOSC_SCIEZEK, SCIEZKI, licencjaTrenera, nastepnyKurs, rolaWSztabie, stazZawodniczy, wagiSciezek, wejdzDoSztabu } from "./sciezki";
import { EGZAMIN_AGENTA, KURSY_TRENERA, NAZWA_LIC, RANGA_LIC, WAZNOSC_LICENCJI, type KodLicencji } from "./zasady";
import { tekstSciezki } from "./rozmowy";
import { uprawnieniaKariery } from "../smaczkiB/kursy"; // 2.0.6 B: licencje z kursów zrobionych jeszcze w trakcie gry
import { rekreacjaZPo35 } from "../smaczkiB/po35"; // 2.0.6 B: oldboje / halówka / plażówka wybrane po 35. roku życia
import type { PodsumowanieKariery, SciezkaPoKarierze, StanPoKarierze, WpisOsi } from "./typy";

const data = (s: StanGry) => { const d = dataBiezaca(s); return `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.${d.getFullYear()}`; };
const dzien = (s: StanGry) => s.licznikDni ?? 0;
const PROG_EGZAMINU = 0.88; // model: zdawalność egzaminu końcowego kursu (luka: brak statystyk PZPN)

/** Początek życia po karierze (wołane przy zakończeniu kariery postaci gracza). */
export function rozpocznijPoKarierze(s: StanGry, z: Zawodnik, p: PodsumowanieKariery, poziomy?: Record<number, number>): StanPoKarierze {
  const pk: StanPoKarierze = { wersja: 1, zawodnik: JSON.parse(JSON.stringify(z)), podsumowanie: p, ...(poziomy ? { poziomy: { ...poziomy } } : {}), koniecSezon: s.sezon, koniecDzien: dzien(s), historiaSciezek: [], uprawnienia: uprawnieniaKariery(s, z.id), os: [] };
  s.poKarierze = pk;
  return pk;
}
export const stanPoKarierze = (s: StanGry): StanPoKarierze | undefined => s.poKarierze;

function wpis(s: StanGry, pk: StanPoKarierze, ikona: string, tekst: string, rodzaj: WpisOsi["rodzaj"]) { pk.os.push({ sezon: s.sezon, data: data(s), ikona, tekst, rodzaj }); }

/** Ścieżki z warunkami i rekomendacją (wagi tej samej funkcji, którą świat wybiera ścieżki emerytom AI). */
export function sciezkiDostepne(s: StanGry): { sciezka: SciezkaPoKarierze; nazwa: string; ikona: string; opis: string; dostepna: boolean; warunek: string; pasuje: number }[] {
  const pk = s.poKarierze; if (!pk) return [];
  const z = pk.zawodnik;
  const w = wagiSciezek(z, pk.podsumowanie.najwyzszyPoziom || 9, !!pk.podsumowanie.ceremonia?.zasluzony);
  const max = Math.max(...Object.values(w));
  return KOLEJNOSC_SCIEZEK.map((sc) => {
    let dostepna = true, warunek = "";
    if (sc === "trener") { const n = nastepnyKurs(pk.uprawnienia, staz(s), s.sezon); warunek = n ? `${KURSY_TRENERA[n.kod].nazwa}: ${n.powod}${n.czekajDo ? ` (od ${n.czekajDo} r.)` : ""}` : "masz UEFA Pro"; }
    if (sc === "sedzia") { const lim = limitWieku({ klasa: "B", rola: "glowny" } as never, zpnZnany(s.sciezka)?.kod); dostepna = lim == null || z.wiek <= lim - 8; /* model: kilka sezonów gwizdania przed granicą wieku kolegium */ warunek = dostepna ? "kurs sędziowski kolegium ZPN, start od klasy B" : `granica wieku kolegium (${lim} lat) — za późno na start`; }
    if (sc === "agent") warunek = `egzamin FIFA: ${EGZAMIN_AGENTA.pytania} pytań, ${EGZAMIN_AGENTA.minuty} minut, próg ${Math.round(EGZAMIN_AGENTA.prog * 100)}%`;
    if (sc === "ekspertTV") warunek = pk.podsumowanie.najwyzszyPoziom && pk.podsumowanie.najwyzszyPoziom <= 4 ? "stacje sportowe i regionalne radio" : "lokalne radio i transmisje klubowe";
    return { sciezka: sc, ...SCIEZKI[sc], dostepna, warunek, pasuje: Math.round((w[sc] / max) * 100) / 100 };
  });
}

function staz(s: StanGry) { const pk = s.poKarierze!; return stazZawodniczy(s, pk.zawodnik, pk.poziomy); }

/** Gracz wybiera ścieżkę (można ją później zmienić — uprawnienia zostają). Zwraca opis pierwszego kroku. */
export function wybierzSciezke(s: StanGry, sc: SciezkaPoKarierze): string {
  const pk = s.poKarierze; if (!pk) throw new Error("Brak kariery zakończonej.");
  const opcja = sciezkiDostepne(s).find((x) => x.sciezka === sc);
  if (!opcja?.dostepna) throw new Error(`Ścieżka niedostępna: ${opcja?.warunek ?? sc}`);
  const otw = pk.historiaSciezek.find((h) => h.do == null); if (otw) otw.do = s.sezon;
  pk.sciezka = sc; pk.sciezkaOd = s.sezon; pk.praca = undefined;
  if (pk.kurs && !pk.kurs.kod.startsWith("lic-")) pk.kurs = undefined; // kurs trenerski trwa dalej, inne kroki przepadają
  const z = pk.zawodnik; const nr = (pk.nrZdarzenia = (pk.nrZdarzenia ?? 0) + 1);
  const k = s.kluby[s.mojKlub];
  let opis = "";
  if (sc === "trener") opis = zapiszNaKurs(s) ?? "Masz już najwyższą licencję — czas na pracę w klubie.";
  else if (sc === "dyrektor" || sc === "skaut") {
    const rola = rolaWSztabie(sc, z)!;
    const id = k ? wejdzDoSztabu(s, { ...z, wiek: z.wiek }, rola, k, { mecze: pk.podsumowanie.kluby.find((x) => x.klub === k.nazwa)?.mecze, legenda: pk.podsumowanie.historiaKlubu.legenda }) : null;
    const nazwaR = sc === "dyrektor" ? "dyrektorem sportowym" : "skautem";
    pk.praca = { rola: sc === "dyrektor" ? "dyrektor sportowy" : "skaut", klub: id ? k.nazwa : undefined, od: s.sezon, opis: id ? `${k.nazwa}` : "praca na zlecenie (kilka klubów regionu)" };
    opis = tekstSciezki(s, z, sc, { rola: nazwaR, klubP: k?.nazwa ?? "klubu z regionu" }, nr);
    if (sc === "dyrektor") pk.kurs = { kod: "cfm", nazwa: "Program UEFA CFM (zarządzanie w piłce)", startDzien: dzien(s), dni: 40 * 7, koszt: 0, sezon: s.sezon };
  } else if (sc === "ekspertTV") {
    const p = pk.podsumowanie.najwyzszyPoziom || 9;
    const stacja = p <= 2 ? STACJE_TV[Math.floor(rzut(`tv|${z.id}`) * STACJE_TV.length)] : p <= 5 ? `Radio Sygnał ${k?.miasto ?? ""}`.trim() : `transmisje klubu ${k?.nazwa ?? ""}`.trim();
    const lig = p <= 2 ? "Ekstraklasy" : p <= 4 ? "lig centralnych" : "lig regionalnych";
    pk.praca = { rola: "ekspert", klub: stacja, od: s.sezon, opis: `ekspert: ${stacja}` };
    opis = tekstSciezki(s, z, sc, { stacja, lig }, nr);
  } else if (sc === "agent") {
    const dni = dniDoEgzaminuAgenta(s);
    pk.kurs = { kod: "agent", nazwa: "Egzamin FIFA na licencję agenta", startDzien: dzien(s), dni, koszt: 0, sezon: s.sezon };
    opis = tekstSciezki(s, z, sc, {}, nr);
  } else if (sc === "dzialacz") {
    pk.praca = { rola: "członek zarządu", klub: k?.nazwa, od: s.sezon, opis: `zarząd klubu ${k?.nazwa ?? ""}` };
    opis = tekstSciezki(s, z, sc, { klubP: k?.nazwa ?? "klubu" }, nr);
  } else if (sc === "sedzia") {
    pk.kurs = { kod: "sedzia", nazwa: "Kurs sędziowski kolegium ZPN", startDzien: dzien(s), dni: 12 * 7, koszt: 0, sezon: s.sezon };
    opis = tekstSciezki(s, z, sc, {}, nr);
  } else if (sc === "rekreacja") {
    const r = rekreacjaZPo35(s, z.id) ?? ["oldbojów", "futsal w lidze halowej", "piłkę plażową"][Math.floor(rzut(`rekreacja|${z.id}|${s.sezon}`) * 3)];
    pk.praca = { rola: "rekreacja", od: s.sezon, opis: r };
    opis = tekstSciezki(s, z, sc, { rekreacja: r }, nr);
  } else {
    const praca = ["otwiera szkółkę bramkarską dla dzieci w weekendy", "wraca do zawodu wyuczonego", "prowadzi rodzinny warsztat", "zostaje nauczycielem wychowania fizycznego"][Math.floor(rzut(`praca|${z.id}`) * 4)];
    pk.praca = { rola: "poza piłką", od: s.sezon, opis: praca };
    opis = tekstSciezki(s, z, sc, { praca }, nr);
  }
  pk.historiaSciezek.push({ sciezka: sc, od: s.sezon, do: null, opis });
  wpis(s, pk, SCIEZKI[sc].ikona, opis, "sciezka");
  return opis;
}

function dniDoEgzaminuAgenta(s: StanGry): number {
  const d = dataBiezaca(s); let cel = new Date(d.getFullYear(), 3, 15);
  if (cel.getTime() - d.getTime() < 30 * 86400000) cel = new Date(d.getFullYear() + 1, 3, 15); // sesja raz w roku (model), zapisy min. miesiąc wcześniej
  return Math.max(30, Math.round((cel.getTime() - d.getTime()) / 86400000));
}

/** Zapis na kolejny kurs trenerski (null — brak dostępnego kursu; tekst — opis). */
export function zapiszNaKurs(s: StanGry): string | null {
  const pk = s.poKarierze; if (!pk) return null;
  if (pk.kurs) return `W toku: ${pk.kurs.nazwa}.`;
  const n = nastepnyKurs(pk.uprawnienia, staz(s), s.sezon);
  if (!n) return null;
  if (n.czekajDo) return `Kolejny kurs (${KURSY_TRENERA[n.kod].nazwa}) możliwy od ${n.czekajDo} r. — ${n.powod}.`;
  const K = KURSY_TRENERA[n.kod];
  pk.kurs = { kod: `lic-${n.kod}`, nazwa: K.nazwa, startDzien: dzien(s), dni: K.tygodnie * 7, koszt: K.koszt, sezon: s.sezon };
  const t = tekstSciezki(s, pk.zawodnik, "trener", { kurs: K.nazwa }, (pk.nrZdarzenia = (pk.nrZdarzenia ?? 0) + 1));
  wpis(s, pk, "🎓", `${K.nazwa} — ${n.powod}.`, "sciezka");
  return t;
}

/** Postęp dnia po karierze (kursy, egzaminy). Zwraca wpisy dla raportu dnia. */
export function postepDniaPoKarierze(s: StanGry): string[] {
  const pk = s.poKarierze; if (!pk?.kurs) return [];
  const k = pk.kurs; if (dzien(s) < k.startDzien + k.dni) return [];
  const z = pk.zawodnik; const out: string[] = [];
  const proba = pk.uprawnienia.filter((u) => u.kod === `nzal-${k.kod}`).length;
  const prog = k.kod === "agent" ? 0.62 : PROG_EGZAMINU;
  const zdal = rzut(`egzamin|${z.id}|${k.kod}|${k.sezon}|${proba}`) < prog || proba >= 2; // dwie poprawki (uchwała PZPN § 1 ust. 7)
  pk.kurs = undefined;
  if (!zdal) {
    pk.uprawnienia.push({ kod: `nzal-${k.kod}`, nazwa: `${k.nazwa} — egzamin niezaliczony`, od: s.sezon });
    pk.kurs = { ...k, startDzien: dzien(s), dni: k.kod === "agent" ? dniDoEgzaminuAgenta(s) : 60 }; // poprawka
    out.push(`📝 ${k.nazwa}: egzamin niezaliczony — poprawka za ${k.kod === "agent" ? "rok (następna sesja FIFA)" : "dwa miesiące"}.`);
  } else if (k.kod.startsWith("lic-")) {
    const kod = KURSY_TRENERA[k.kod.slice(4) as keyof typeof KURSY_TRENERA].daje;
    pk.uprawnienia.push({ kod: `lic-${kod}`, nazwa: `Licencja ${NAZWA_LIC[kod]}`, od: s.sezon, data: data(s), wazneDo: s.sezon + WAZNOSC_LICENCJI });
    out.push(`🎓 Dyplom i licencja ${NAZWA_LIC[kod]}! Ważna ${WAZNOSC_LICENCJI} lata.`);
    wpis(s, pk, "🎓", `Licencja ${NAZWA_LIC[kod]}.`, "uprawnienie");
  } else if (k.kod === "agent") {
    pk.uprawnienia.push({ kod: "agent-fifa", nazwa: "Licencja agenta piłkarskiego FIFA", od: s.sezon, data: data(s) });
    pk.praca = { rola: "agent", od: s.sezon, opis: "agent piłkarski z licencją FIFA" };
    out.push("💼 Egzamin FIFA zdany — licencja agenta piłkarskiego (coroczna opłata i doszkalanie)."); wpis(s, pk, "💼", "Licencja agenta FIFA.", "uprawnienie");
  } else if (k.kod === "sedzia") {
    pk.uprawnienia.push({ kod: "sedzia-B", nazwa: "Sędzia klasy B", od: s.sezon, data: data(s) });
    pk.praca = { rola: "sędzia", od: s.sezon, opis: "sędzia klasy B" };
    out.push("🟨 Kurs sędziowski zaliczony — pierwsze mecze w klasie B."); wpis(s, pk, "🟨", "Sędzia klasy B.", "uprawnienie");
  } else if (k.kod === "cfm") {
    pk.uprawnienia.push({ kod: "uefa-cfm", nazwa: "Certyfikat UEFA CFM", od: s.sezon, data: data(s) });
    out.push("🗂 Certyfikat zarządzania w piłce (UEFA CFM)."); wpis(s, pk, "🗂", "Certyfikat UEFA CFM.", "uprawnienie");
  }
  return out;
}

const KLASY_SEDZIEGO: KlasaSedziego[] = ["B", "A", "okregowa", "4liga", "3liga"];
/** Przełom sezonu po karierze: awanse sędziego, awans działacza na prezesa, wpisy osi czasu. Zwraca wpisy. */
export function postepSezonuPoKarierze(s: StanGry): string[] {
  const pk = s.poKarierze; if (!pk?.sciezka) return [];
  const z = pk.zawodnik; const out: string[] = [];
  z.wiek = pk.podsumowanie.wiekKoniec + (s.sezon - pk.koniecSezon); // osoba się starzeje (wiek sezonowy)
  if (pk.sciezka === "sedzia") {
    const u = pk.uprawnienia.filter((x) => x.kod.startsWith("sedzia-")).pop();
    if (u) {
      const i = KLASY_SEDZIEGO.indexOf(u.kod.slice(7) as KlasaSedziego);
      const nast = KLASY_SEDZIEGO[i + 1];
      const lim = nast ? limitWieku({ klasa: nast, rola: "glowny" } as never, zpnZnany(s.sciezka)?.kod) : null;
      if (nast && (lim == null || z.wiek < lim - 1) && rzut(`sedzia|${z.id}|${s.sezon}`) < 0.3) {
        pk.uprawnienia.push({ kod: `sedzia-${nast}`, nazwa: `Sędzia: ${nast === "okregowa" ? "klasa okręgowa" : nast === "4liga" ? "IV liga" : nast === "3liga" ? "III liga" : `klasa ${nast}`}`, od: s.sezon });
        out.push(`🟨 Awans sędziowski: ${pk.uprawnienia[pk.uprawnienia.length - 1].nazwa}.`); wpis(s, pk, "🟨", out[out.length - 1], "uprawnienie");
      }
    }
  }
  if (pk.sciezka === "dzialacz" && pk.praca?.rola === "członek zarządu" && s.sezon - (pk.sciezkaOd ?? s.sezon) >= 3 && rzut(`prezes|${z.id}|${s.sezon}`) < 0.35) {
    pk.praca = { ...pk.praca, rola: "prezes", od: s.sezon, opis: `prezes klubu ${pk.praca.klub ?? ""}`.trim() };
    out.push(`🏛 Walne zebranie wybiera ${z.imie} ${z.nazwisko} na prezesa klubu.`); wpis(s, pk, "🏛", out[out.length - 1], "praca");
  }
  // ważność licencji trenerskiej: 3 lata, potem doszkalanie (konferencje) — tu: przedłużenie automatyczne przy pracy w piłce
  for (const x of pk.uprawnienia) if (x.kod.startsWith("lic-") && x.wazneDo != null && x.wazneDo < s.sezon && pk.sciezka !== "wyjscie") { x.wazneDo = s.sezon + WAZNOSC_LICENCJI; out.push(`📚 ${x.nazwa}: doszkalanie zaliczone — licencja przedłużona.`); }
  return out;
}

/** Licencja trenerska postaci gracza (do przejścia w karierę menedżera). */
export function licencjaPoKarierze(s: StanGry): KodLicencji | null { return s.poKarierze ? licencjaTrenera(s.poKarierze.uprawnienia)?.kod ?? null : null; }

/** Oferty pracy trenera dla byłego zawodnika: kluby, których liga wymaga licencji ≤ posiadanej. Najpierw dawne kluby
 *  (propozycja klubu), potem kluby z ligi o najwyższym dostępnym szczeblu w województwie ścieżki (deterministycznie). */
export function ofertyTrenera(s: StanGry, ile = 6): { klubId: string; klub: string; liga: string; wymagana: KodLicencji; dawny: boolean }[] {
  const lic = licencjaPoKarierze(s); if (!lic) return [];
  const pk = s.poKarierze!;
  const dawne = new Set(pk.podsumowanie.kluby.map((x) => x.klub));
  const out: { klubId: string; klub: string; liga: string; wymagana: KodLicencji; dawny: boolean; w: number }[] = [];
  for (const l of s.ligi) for (const id of l.kluby) {
    const k = s.kluby[id]; if (!k || k.rezerwaDla || k.pozaLiga || k.wycofany) continue;
    const wym = wymaganaLicencja(l.poziom, l.nazwa, s.sciezka) as KodLicencji;
    if (RANGA_LIC[wym] > RANGA_LIC[lic]) continue;
    const dawny = dawne.has(k.nazwa);
    out.push({ klubId: id, klub: k.nazwa, liga: l.nazwa, wymagana: wym, dawny, w: (dawny ? 2 : 0) + rzut(`oferta|${pk.zawodnik.id}|${s.sezon}|${id}`) - l.poziom * 0.05 });
  }
  return out.sort((a, b) => b.w - a.w).slice(0, ile).map(({ w: _w, ...x }) => x);
}

/** Opis kursu w toku (dla UI). */
export function opisKursu(s: StanGry): string | null {
  const k = s.poKarierze?.kurs; if (!k) return null;
  const zostalo = Math.max(0, k.startDzien + k.dni - dzien(s));
  return `${k.nazwa} — ${zostalo ? `do egzaminu ${zostalo} dni` : "egzamin dziś"}`;
}
