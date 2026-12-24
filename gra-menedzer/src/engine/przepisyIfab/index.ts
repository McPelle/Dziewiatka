// Przepisy Gry IFAB w logice meczu (P1–P4): rzut sędziowski (Przepis 8.2), procedura rzutu karnego z powtórką (Przepis 14),
// rzuty wolne pośrednie (Przepisy 12.2 i 13) i bramka bezpośrednio z wrzutu / z rzutu od bramki do własnej siatki (Przepisy 15 i 16).
// JEDEN moduł dla meczu symulowanego (engine/mecz.ts) i meczu na żywo / oglądanego / tła (engine/meczNaZywo.ts) — wszystkie
// 4 kariery. Czyste funkcje: losowanie tylko haszem z klucza meczu (strumień RNG obu silników bez zmian), bez stanu gry,
// bez rozróżniania trybów. Treść przepisów i częstotliwości — README.md obok.
import { h32, u01 } from "../generatorKorkow/kolory";

export type WynikKopniecia = "gol" | "obrona" | "pudlo";
export type NaruszenieKarnego =
  | "bramkarzZLinii"      // bramkarz przed kopnięciem schodzi obiema stopami z linii bramkowej (14.1)
  | "wbiegniecieObroncy"  // zawodnik drużyny broniącej wbiega w pole karne / bliżej niż 9,15 m
  | "wbiegniecieAtak"     // partner wykonawcy wbiega przed kopnięciem
  | "obieDruzyny"         // naruszenie zawodników obu drużyn
  | "podwojneDotkniecie"  // przypadkowe dotknięcie piłki obiema stopami / odbicie od nogi zakrocznej (14.2, 2025/26)
  | "zwod";               // niedozwolony zwód po zakończeniu rozbiegu
export type SkutekKarnego = "uznany" | "powtorka" | "posredni" | "bezSkutku";

export interface KopniecieKarnego { wynik: WynikKopniecia; naruszenie?: NaruszenieKarnego; skutek: SkutekKarnego; /** kartka z tego naruszenia (zwód; bramkarz — kolejne zejście z linii) */ kartka?: "strzelec" | "bramkarz"; ostrzezenie?: boolean }
export interface PrzebiegKarnego {
  kopniecia: KopniecieKarnego[];
  /** ostateczny wynik: gol / obroniony / pudło / rzut wolny pośredni dla obrońców (gol nieuznany albo pudło po naruszeniu strzelca) */
  koniec: WynikKopniecia | "posredni";
  gol: boolean;
  /** kartki z procedury: strzelec za zwód, bramkarz za kolejne zejście z linii (pierwsze — ostrzeżenie) */
  kartki: { kto: "strzelec" | "bramkarz"; powod: string }[];
  ostrzezenieBramkarza: boolean;
}

/** Model gry (brak oficjalnych statystyk częstości): prawdopodobieństwo UKARANEGO naruszenia przy jednym kopnięciu. */
export const NARUSZENIA_KARNEGO: Record<NaruszenieKarnego, number> = {
  bramkarzZLinii: 0.02,          // z VAR ×2 (system półautomatyczny / powtórki łatwiej wychwytują wyjście bramkarza)
  wbiegniecieObroncy: 0.01,
  wbiegniecieAtak: 0.01,
  obieDruzyny: 0.002,
  podwojneDotkniecie: 0.002,
  zwod: 0.002,
};
/** Średnia skuteczność karnego w silniku meczu na żywo (pGolKarnego ≈ 0,76) i odsetek obron (0,16) — do meczu symulowanego. */
export const P_GOL_KARNEGO = 0.76, P_OBRONA_KARNEGO = 0.16;

const KOLEJNOSC: NaruszenieKarnego[] = ["bramkarzZLinii", "wbiegniecieObroncy", "wbiegniecieAtak", "obieDruzyny", "podwojneDotkniecie", "zwod"];

/** Przepis 14.2 — skutek naruszenia przed wprowadzeniem piłki do gry, zależnie od tego, czy piłka wpadła do bramki. */
export function skutekNaruszenia(n: NaruszenieKarnego, wynik: WynikKopniecia): SkutekKarnego {
  const gol = wynik === "gol";
  switch (n) {
    case "bramkarzZLinii": return gol ? "uznany" : wynik === "obrona" ? "powtorka" : "bezSkutku"; // pudło obok bramki — bez powtórki (naruszenie nie miało wpływu)
    case "wbiegniecieObroncy": return gol ? "uznany" : "powtorka";
    case "wbiegniecieAtak": return gol ? "powtorka" : "posredni";
    case "obieDruzyny": return "powtorka";
    case "podwojneDotkniecie": return gol ? "powtorka" : "posredni";
    case "zwod": return "posredni"; // bez względu na wynik + napomnienie strzelca
  }
}

const kop = (r: number, pGol: number, pObr: number): WynikKopniecia => (r < pGol ? "gol" : r < pGol + pObr ? "obrona" : "pudlo");

/** Przebieg rzutu karnego w trakcie meczu (nie seria po dogrywce). `pierwszy` — wynik pierwszego kopnięcia z silnika meczu;
 *  powtórki losowane haszem z tą samą skutecznością. Najwyżej 3 kopnięcia. */
export function przebiegKarnego(klucz: string, pierwszy: WynikKopniecia, o: { pGol: number; pObrona: number; var: boolean }): PrzebiegKarnego {
  const kopniecia: KopniecieKarnego[] = []; const kartki: PrzebiegKarnego["kartki"] = []; let ostrzezenie = false;
  let wynik = pierwszy;
  for (let i = 0; i < 3; i++) {
    const r = u01(`${klucz}|nar|${i}`); let acc = 0, nar: NaruszenieKarnego | undefined;
    for (const n of KOLEJNOSC) { acc += NARUSZENIA_KARNEGO[n] * (n === "bramkarzZLinii" && o.var ? 2 : 1); if (r < acc) { nar = n; break; } }
    if (i === 2) nar = undefined; // trzecie kopnięcie bez naruszeń (model: sędzia i zawodnicy po dwóch powtórkach)
    const sk: SkutekKarnego = nar ? skutekNaruszenia(nar, wynik) : wynik === "gol" ? "uznany" : "bezSkutku";
    const k: KopniecieKarnego = { wynik, ...(nar ? { naruszenie: nar } : {}), skutek: sk };
    if (nar === "zwod") { k.kartka = "strzelec"; kartki.push({ kto: "strzelec", powod: "niedozwolony zwód przy rzucie karnym" }); }
    if (nar === "bramkarzZLinii" && sk === "powtorka") { if (ostrzezenie) { k.kartka = "bramkarz"; kartki.push({ kto: "bramkarz", powod: "ponowne opuszczenie linii przy rzucie karnym" }); } else { ostrzezenie = true; k.ostrzezenie = true; } }
    kopniecia.push(k);
    if (sk !== "powtorka") break;
    wynik = kop(u01(`${klucz}|pow|${i}`), o.pGol, o.pObrona);
  }
  const ost = kopniecia[kopniecia.length - 1];
  const koniec = ost.skutek === "posredni" ? "posredni" : ost.wynik;
  return { kopniecia, koniec, gol: koniec === "gol", kartki, ostrzezenieBramkarza: ostrzezenie };
}

/** Mecz symulowany zna tylko ostateczny wynik karnego (gol z planu goli albo karny niewykorzystany) — przebieg losowany
 *  warunkowo (odrzucanie) z TEGO SAMEGO modelu co mecz na żywo, więc rozkład naruszeń i powtórek jest ten sam. */
export function przebiegKarnegoZWynikiem(klucz: string, gol: boolean, war: boolean): PrzebiegKarnego {
  for (let t = 0; t < 40; t++) {
    const k = `${klucz}|t${t}`;
    const p = przebiegKarnego(k, kop(u01(`${k}|1`), P_GOL_KARNEGO, P_OBRONA_KARNEGO), { pGol: P_GOL_KARNEGO, pObrona: P_OBRONA_KARNEGO, var: war });
    if (p.gol === gol) return p;
  }
  return { kopniecia: [{ wynik: gol ? "gol" : "pudlo", skutek: gol ? "uznany" : "bezSkutku" }], koniec: gol ? "gol" : "pudlo", gol, kartki: [], ostrzezenieBramkarza: false };
}
/** Mecz symulowany: czy obok wykorzystanego karnego drużyna miała też karny niewykorzystany (stosunek pudło+obrona : gol
 *  w modelu meczu na żywo ≈ 0,24 : 0,76) — zwraca jego minutę albo null. Wynik meczu bez zmian — tylko procedura (powtórki, pośrednie). */
export function karnyNiewykorzystany(klucz: string): number | null { return u01(`${klucz}|niew`) < (1 - P_GOL_KARNEGO) / P_GOL_KARNEGO ? 1 + (h32(`${klucz}|mn`) % 90) : null; }

/** Czy przebieg karnego wymaga wpisu (było naruszenie z jakimkolwiek skutkiem poza „bez skutku”). */
export const karnyZPrzepisem = (p: PrzebiegKarnego) => p.kopniecia.some((k) => k.naruszenie && k.skutek !== "bezSkutku");

const NARUSZENIE_TXT: Record<NaruszenieKarnego, string> = {
  bramkarzZLinii: "bramkarz wcześniej zszedł z linii bramkowej",
  wbiegniecieObroncy: "obrońca wbiegł w pole karne przed strzałem",
  wbiegniecieAtak: "partner strzelca wbiegł w pole karne przed strzałem",
  obieDruzyny: "zawodnicy obu drużyn wbiegli w pole karne przed strzałem",
  podwojneDotkniecie: "strzelec przypadkowo dotknął piłki dwa razy (poślizg, piłka odbiła się od drugiej nogi)",
  zwod: "niedozwolony zwód po zakończeniu rozbiegu",
};
/** Teksty procedury karnego: komentarz (linia na kopnięcie z naruszeniem) i krótki wpis do przebiegu meczu. */
export function tekstyKarnego(p: PrzebiegKarnego, o: { strzelec: string; bramkarz: string; obroncy: string }): { komentarz: string[]; krotki: string } {
  const kom: string[] = []; const czesci: string[] = [];
  p.kopniecia.forEach((k, i) => {
    if (!k.naruszenie || k.skutek === "bezSkutku") return;
    const co = k.wynik === "gol" ? "piłka w siatce" : k.wynik === "obrona" ? `${o.bramkarz} broni` : "pudło";
    const nar = NARUSZENIE_TXT[k.naruszenie];
    const sk = k.skutek === "powtorka" ? "rzut karny zostanie POWTÓRZONY" : k.skutek === "posredni" ? `${k.wynik === "gol" ? "gol nieuznany — " : ""}rzut wolny pośredni dla ${o.obroncy}` : "gol uznany";
    const kartka = k.kartka === "strzelec" ? ` ${o.strzelec} napomniany żółtą kartką.` : k.kartka === "bramkarz" ? ` ${o.bramkarz} z żółtą kartką za kolejne wyjście.` : k.ostrzezenie ? ` ${o.bramkarz} dostaje ostrzeżenie.` : "";
    kom.push(`🟰 ${i ? `Powtórka #${i}: ` : ""}${co}, ale sędzia gwiżdże — ${nar}: ${sk}.${kartka}`);
    czesci.push(k.skutek === "powtorka" ? `powtórka (${nar.split(" (")[0]})` : k.skutek === "posredni" ? `rzut wolny pośredni (${nar.split(" (")[0]})` : `gol uznany mimo naruszenia (${nar.split(" (")[0]})`);
  });
  const fin = p.koniec === "gol" ? "gol" : p.koniec === "obrona" ? "obroniony" : p.koniec === "pudlo" ? "niewykorzystany" : "bez gola";
  return { komentarz: kom, krotki: `rzut karny (${o.strzelec}): ${czesci.join(", ")} — ${fin}` };
}

// ——— zdarzenia minuty: rzut sędziowski, rzuty wolne pośrednie, bramka z wrzutu / rzutu od bramki ———
export type KodPrzepisu =
  | "rzutSedziowski"     // Przepis 8.2 (bez urazu: piłka trafiła sędziego i zmieniła posiadanie, obca piłka, uszkodzona piłka)
  | "pGraNiebezpieczna" | "pPrzeszkadzanie" | "pZwrotna" | "pZWrzutu" | "pPonowneDotkniecie" // Przepis 12.2 → rzut wolny pośredni (13)
  | "wrzutDoBramki" | "wrzutDoWlasnej" | "rzutOdBramkiDoWlasnej" // Przepisy 15 i 16
  // 2.1.20 (dopisane NA KOŃCU — wcześniejsze kody mają te same progi hasza, więc dotychczasowe zdarzenia meczu się nie zmieniają)
  | "korzyscPowrot"      // P6 — Przepis 5.3: korzyść nie nastąpiła w ciągu kilku sekund → powrót do przewinienia
  | "rekaObrys" | "rekaNaturalna" // P9 — Przepis 12.1: ręka powiększająca obrys ciała (rzut wolny bezpośredni) / ręka przy ciele, nie karana
  | "spalonyBramkarz" | "spalonyCelowe" | "spalonyStaly" // P10 — Przepis 11: przeszkadzanie bramkarzowi, celowe zagranie obrońcy, brak spalonego ze stałego fragmentu
  | "osobaZZewnatrz" | "wejscieBezZgody"; // P17 — Przepis 3.9: osoba z zewnątrz na boisku, zawodnik wraca bez zgody sędziego
export interface ZdarzenieMinuty { kod: KodPrzepisu; /** 0 = gospodarze, 1 = goście: drużyna, która gra dalej (dostaje piłkę / wznowienie) */ dla: 0 | 1; wariant: number; polePrzyBramce: boolean }

/** Model gry — średnio na mecz (brak oficjalnych statystyk; wartości konserwatywne, opis w README). */
export const NA_MECZ: Record<KodPrzepisu, number> = {
  rzutSedziowski: 0.25,
  pGraNiebezpieczna: 0.45, pPrzeszkadzanie: 0.2, pZwrotna: 0.03, pZWrzutu: 0.01, pPonowneDotkniecie: 0.01,
  wrzutDoBramki: 0.005, wrzutDoWlasnej: 0.001, rzutOdBramkiDoWlasnej: 0.0005,
  korzyscPowrot: 0.25, rekaObrys: 0.5, rekaNaturalna: 0.4, spalonyBramkarz: 0.05, spalonyCelowe: 0.15, spalonyStaly: 0.3, osobaZZewnatrz: 0.01, wejscieBezZgody: 0.01,
};
/** Przepis IFAB, którego dotyczy kod (P18 — asystent przepisów w relacji). */
export const PRZEPIS_KODU: Record<KodPrzepisu, number> = {
  rzutSedziowski: 8, pGraNiebezpieczna: 12, pPrzeszkadzanie: 12, pZwrotna: 12, pZWrzutu: 12, pPonowneDotkniecie: 12,
  wrzutDoBramki: 15, wrzutDoWlasnej: 15, rzutOdBramkiDoWlasnej: 16,
  korzyscPowrot: 5, rekaObrys: 12, rekaNaturalna: 12, spalonyBramkarz: 11, spalonyCelowe: 11, spalonyStaly: 11, osobaZZewnatrz: 3, wejscieBezZgody: 3,
};
export const KODY = Object.keys(NA_MECZ) as KodPrzepisu[];
/** Klucz minuty — ten sam schemat w obu silnikach (połowa i minuta zegara), więc ten sam mecz ma te same zdarzenia minut. */
export const kluczMinuty = (dom: string, gosc: string, sezon: number, kolejka: number, polowa: number, min: number) => `ifab|${dom}|${gosc}|${sezon}|${kolejka}|${polowa}|${min}`;

/** Zdarzenia przepisów w danej minucie gry (zwykle brak; najwyżej jedno). */
export function zdarzeniaMinuty(klucz: string): ZdarzenieMinuty | null {
  const r = h32(`${klucz}|z`) / 4294967296; let acc = 0; // pełna rozdzielczość hasza (rzadkie zdarzenia ~1e-5 na minutę)
  for (const k of KODY) {
    acc += NA_MECZ[k] / 90; if (r >= acc) continue;
    const dla = (h32(`${klucz}|d`) & 1) as 0 | 1, wariant = h32(`${klucz}|w`) % 1000;
    return { kod: k, dla, wariant, polePrzyBramce: k === "rzutSedziowski" ? u01(`${klucz}|pk`) < 0.2 : k === "pZwrotna" || k === "pZWrzutu" || k === "pPonowneDotkniecie" };
  }
  return null;
}

/** Przepis 8.2 — uraz bez przewinienia: sędzia przerwał grę przy piłce w grze → wznowienie rzutem sędziowskim (model: 35% urazów). */
export function rzutSedziowskiPoUrazie(klucz: string): { dla: "bramkarz" | "ostatni"; dlaDruzynyUrazu: boolean } | null {
  if (u01(`${klucz}|rsu`) >= 0.35) return null;
  return { dla: u01(`${klucz}|rsp`) < 0.2 ? "bramkarz" : "ostatni", dlaDruzynyUrazu: u01(`${klucz}|rsd`) < 0.5 };
}

/** Przepis 13.2 — rzut wolny pośredni: piłka wbita bezpośrednio do bramki bez dotknięcia innego zawodnika → rzut od bramki. */
export const posredniWprostDoBramki = (z: ZdarzenieMinuty) => z.kod.startsWith("p") && z.wariant % 100 < (z.polePrzyBramce ? 12 : 2);

/** Tekst komentarza i krótki wpis do przebiegu meczu. `dla` — nazwa drużyny wznawiającej (dopełniacz), `ryw` — drugiej
 *  (dopełniacz), `zaw` — zawodnik, który popełnił przewinienie / wykonywał wrzut (mianownik), `gk` — bramkarz. */
export function tekstZdarzenia(z: ZdarzenieMinuty, o: { dla: string; ryw: string; zaw: string; gk: string; gkDla: string }): { komentarz: string; krotki: string } {
  const wprost = posredniWprostDoBramki(z);
  const posr = (opis: string, kr: string) => ({
    komentarz: `🟦 ${opis} — sędzia unosi rękę: RZUT WOLNY POŚREDNI dla ${o.dla}.${wprost ? " Strzał prosto do siatki bez dotknięcia innego zawodnika — gol nieuznany, rzut od bramki." : ""}`,
    krotki: `rzut wolny pośredni dla ${o.dla} — ${kr}${wprost ? " (strzał wprost do bramki — gol nieuznany)" : ""}`,
  });
  switch (z.kod) {
    case "rzutSedziowski": {
      const pow = ["piłka odbiła się od sędziego i zmieniła posiadanie", "na boisko wpadła druga piłka", "piłka straciła powietrze"][z.wariant % 3];
      return z.polePrzyBramce
        ? { komentarz: `⚪ Sędzia przerywa grę — ${pow}. RZUT SĘDZIOWSKI w polu karnym: piłka dla bramkarza (${o.gkDla}), reszta zawodników co najmniej 4 m od piłki.`, krotki: `rzut sędziowski — piłka dla bramkarza (${o.gkDla}): ${pow}` }
        : { komentarz: `⚪ Sędzia przerywa grę — ${pow}. RZUT SĘDZIOWSKI dla ${o.dla} (ostatnio przy piłce), rywale co najmniej 4 m od piłki.`, krotki: `rzut sędziowski dla ${o.dla}: ${pow}` };
    }
    case "pGraNiebezpieczna": return posr(`${o.zaw} gra niebezpiecznie — noga wysoko przy głowie rywala, bez kontaktu`, "gra niebezpieczna");
    case "pPrzeszkadzanie": return posr(`${o.zaw} zastawia drogę rywalowi bez walki o piłkę i bez kontaktu`, "przeszkadzanie bez kontaktu");
    case "pZwrotna": return posr(`${o.gk} łapie w polu karnym piłkę celowo podaną nogą przez partnera`, "bramkarz złapał podanie nogą od partnera");
    case "pZWrzutu": return posr(`${o.gk} łapie w rękach piłkę wprost z wrzutu partnera`, "bramkarz złapał piłkę z wrzutu partnera");
    case "pPonowneDotkniecie": return posr(`${o.gk} wypuszcza piłkę i znowu chwyta ją w ręce, zanim dotknął jej inny zawodnik`, "bramkarz ponownie dotknął piłki rękami");
    case "korzyscPowrot": return { komentarz: `👐 Sędzia puścił korzyść po faulu ${o.zaw} (${o.ryw}), ale drużyna ${o.dla} nie zdołała jej wykorzystać — po kilku sekundach wraca do przewinienia: RZUT WOLNY dla ${o.dla}.`, krotki: `korzyść nie nastąpiła — sędzia wrócił do przewinienia, rzut wolny dla ${o.dla}` };
    case "rekaObrys": return { komentarz: `✋ ${o.zaw} blokuje piłkę ręką odsuniętą od tułowia — ręka powiększa obrys ciała: RZUT WOLNY BEZPOŚREDNI dla ${o.dla}.`, krotki: `zagranie ręką (ręka powiększała obrys ciała) — rzut wolny bezpośredni dla ${o.dla}` };
    case "rekaNaturalna": return { komentarz: `✋ Piłka po rykoszecie trafia ${o.zaw} w rękę przyciśniętą do ciała — ręka w naturalnej pozycji, sędzia każe grać dalej.`, krotki: `piłka w rękę przy ciele (${o.zaw}) — bez przewinienia, gra toczy się dalej` };
    case "spalonyBramkarz": return { komentarz: `🚩 Strzał ${o.ryw} — zawodnik na pozycji spalonej stoi tuż przed bramkarzem i zasłania mu piłkę: przeszkadzanie rywalowi, SPALONY. Rzut wolny pośredni dla ${o.dla}.`, krotki: `spalony — zawodnik na pozycji spalonej zasłonił bramkarzowi pole widzenia; rzut wolny pośredni dla ${o.dla}` };
    case "spalonyCelowe": return { komentarz: `🚩 Chorągiewka w górze, ale ${o.zaw} celowo zagrał piłkę nogą — po celowym zagraniu obrońcy nie ma spalonego, sędzia każe grać dalej.`, krotki: `bez spalonego — piłka po celowym zagraniu obrońcy (${o.zaw})` };
    case "spalonyStaly": { const sf = ["wrzutu", "rzutu rożnego", "rzutu od bramki"][z.wariant % 3];
      return { komentarz: `🚩 Napastnik ${o.dla} przyjmuje piłkę bezpośrednio z ${sf} za linią obrony — z ${sf} nie ma spalonego, gra toczy się dalej.`, krotki: `bez spalonego — piłka otrzymana bezpośrednio z ${sf}` }; }
    case "osobaZZewnatrz": return { komentarz: `🚷 Kibic wbiega na boisko — sędzia przerywa grę, porządkowi wyprowadzają intruza. Osoba z zewnątrz nie dotknęła piłki: RZUT SĘDZIOWSKI dla ${o.dla}.`, krotki: `osoba z zewnątrz na boisku — gra przerwana, rzut sędziowski dla ${o.dla}` };
    case "wejscieBezZgody": return { komentarz: `🟨 ${o.zaw} wraca na boisko po opatrzeniu bez zgody sędziego i włącza się do gry — gwizdek, napomnienie i RZUT WOLNY POŚREDNI dla ${o.dla}.`, krotki: `wejście na boisko bez zgody sędziego (${o.zaw}) — napomnienie, rzut wolny pośredni dla ${o.dla}` };
    case "wrzutDoBramki": return { komentarz: `↗️ Długi wrzut ${o.ryw}: ${o.zaw} wrzuca piłkę wprost do siatki, nikt jej nie dotknął — z wrzutu nie można zdobyć bramki: gol NIEUZNANY, RZUT OD BRAMKI dla ${o.dla}.`, krotki: `gol bezpośrednio z wrzutu nieuznany — rzut od bramki dla ${o.dla}` };
    case "wrzutDoWlasnej": return { komentarz: `↩️ Wrzut ${o.ryw} do własnego bramkarza mija wszystkich i wpada do siatki — samobój z wrzutu się nie liczy: RZUT ROŻNY dla ${o.dla}.`, krotki: `wrzut wprost do własnej bramki nieuznany — rzut rożny dla ${o.dla}` };
    case "rzutOdBramkiDoWlasnej": return { komentarz: `↩️ Rzut od bramki ${o.ryw}: piłka zawija i wpada do własnej siatki — bramki samobójczej z rzutu od bramki nie ma: RZUT ROŻNY dla ${o.dla}.`, krotki: `rzut od bramki do własnej siatki nieuznany — rzut rożny dla ${o.dla}` };
  }
}
/** Czy wznowieniem jest rzut rożny (liczony w statystykach meczu). */
export const rozneZdarzenia = (z: ZdarzenieMinuty): boolean => z.kod === "wrzutDoWlasnej" || z.kod === "rzutOdBramkiDoWlasnej";

/** Teksty rzutu sędziowskiego po urazie (Przepis 8.2). */
export function tekstRzutuPoUrazie(r: NonNullable<ReturnType<typeof rzutSedziowskiPoUrazie>>, o: { druzyna: string; gkDla: string }): { komentarz: string; krotki: string } {
  return r.dla === "bramkarz"
    ? { komentarz: `⚪ Po opatrzeniu zawodnika gra wznowiona RZUTEM SĘDZIOWSKIM w polu karnym — piłka dla bramkarza (${o.gkDla}), pozostali co najmniej 4 m.`, krotki: `rzut sędziowski po urazie — piłka dla bramkarza (${o.gkDla})` }
    : { komentarz: `⚪ Sędzia przerwał grę z powodu urazu (bez przewinienia) — RZUT SĘDZIOWSKI dla ${o.druzyna}, rywale co najmniej 4 m od piłki.`, krotki: `rzut sędziowski po urazie dla ${o.druzyna}` };
}
