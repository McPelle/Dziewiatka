// Paczka P2 (zasada 40) — oprawa „Do boju Polsko” wygląda jak prawdziwa: wierne odwzorowanie MOTYWU i UKŁADU biało-czerwonej
// oprawy kibiców reprezentacji z hasłem — płótno w dwóch poziomych polach jak flaga państwowa (biel u góry, czerwień u dołu),
// hasło wielkimi, grubymi literami przez oba pola („DO BOJU” czerwienią na bieli, „POLSKO” bielą na czerwieni), las
// biało-czerwonych flag na kijach w sektorze i szaliki w górze. Wykonanie graficzne nasze (canvas z warstw) — bez godła,
// logotypów związku, cudzych zdjęć i znaków towarowych; bez pirotechniki (mecze kadr: regulaminy UEFA/FIFA i ustawa
// o bezpieczeństwie imprez masowych). Jedno źródło dla wędrującej oprawy klubów (wedrujaca.ts) i dla kibiców kadry
// w meczach reprezentacji (oprawy.ts → planOpraw) — oba tryby kariery i ekran reprezentacji. Czysty TS (bez DOM).
// Luka: dokładne wymiary i układ konkretnej, historycznej oprawy z tym hasłem nie są opisane w oficjalnych źródłach
// (PZPN, UEFA) — odwzorowany jest motyw i układ (flaga + hasło), nie konkretny pokaz.
// 2.2.0: na meczach kadry oprawy są różne (losowane z meczu, dwie w jednym meczu nigdy takie same). WZÓR: jesień 2025 (sport.fakt.pl, niezalezna.pl) —
// orzeł w koronie z hasłem „Do boju Polsko!”, płótno 70 × 35 m i 300 biało-czerwonych flag na kijach; biało-czerwona kartoniada na Narodowym
// powtarza się od lat (pl.soccerway.com). MODEL: pozostałe hasła i ich układ. Orzeł jest naszym rysunkiem (malowaneMotywy), nie wzorem godła ani znakiem związku.
import type { OprawaGen, OprawaRender, WarstwaOprawy } from "../generatorKibicow/typy";
import { haszProjektu } from "./straznik";
import { hasz } from "../generatorKibicow/los";

export const HASLO_DO_BOJU = "Do boju Polsko";
/** Biel i czerwień flagi państwowej (barwy RP w zapisie RGB stosowanym w grze — jak w strojach kadry). */
export const BIEL = "#ffffff", CZERWIEN = "#dc143c";

/** Warstwy płótna „Do boju Polsko”: flagi na kijach (rekwizyty 3D w młynie, pod płótnem), dwa pola flagi, hasło przez oba pola. */
export function warstwyDoBojuPolsko(flagNaKijach = 120, zPasem = false): WarstwaOprawy[] {
  if (zPasem) return [ // pod spodem pas dolny i szaliki (wędrująca) — hasło wyżej, w widocznej części pól
    { typ: "flagi", ile: flagNaKijach, kolory: [BIEL, CZERWIEN], machanie: 0.85 },
    { typ: "tlo", uklad: "polowy", kolory: [BIEL, CZERWIEN] },
    { typ: "napis", tekst: "DO BOJU", x: 0.5, y: 0.25, wys: 0.38, kolor: CZERWIEN, czcionka: "blok" },
    { typ: "napis", tekst: "POLSKO", x: 0.5, y: 0.625, wys: 0.24, kolor: BIEL, czcionka: "blok" },
  ];
  return [
    { typ: "flagi", ile: flagNaKijach, kolory: [BIEL, CZERWIEN], machanie: 0.85 },
    { typ: "tlo", uklad: "polowy", kolory: [BIEL, CZERWIEN] },
    { typ: "napis", tekst: "DO BOJU", x: 0.5, y: 0.26, wys: 0.42, kolor: CZERWIEN, czcionka: "blok" },
    { typ: "napis", tekst: "POLSKO", x: 0.5, y: 0.75, wys: 0.44, kolor: BIEL, czcionka: "blok" },
  ];
}

/** Render oprawy „Do boju Polsko” (sektorówka na całą szerokość młyna, rozwijana od dołu). */
export function renderDoBojuPolsko(podpis: string, pasDolny?: OprawaRender["pasDolny"], szer = 50): OprawaRender {
  return { wersja: 1, miejsce: "mlyn", szer, wys: 11, animacja: "rozwin_od_dolu", czas: 180, podpis, warstwy: warstwyDoBojuPolsko(120, !!pasDolny), pasDolny };
}

/** Oprawa kibiców reprezentacji Polski na meczu kadry (sektor gospodarzy albo goście). `nr` — kolejny pokaz w świecie meczu. */
export function oprawaKadryPolski(sezon: number, rywal: string, sektor: "gospodarzy" | "gosci", nr = 1): OprawaGen {
  const podpis = `kadra|do-boju|${sezon}|${rywal}|${sektor}|${nr}`;
  const render = renderDoBojuPolsko(podpis, undefined, sektor === "gosci" ? 20 : 56);
  if (sektor === "gosci") { render.miejsce = "klatka"; render.wys = 3.4; }
  const hasz = haszProjektu({ rodzaj: "sektorowka", motyw: "do-boju-polsko", haslo: HASLO_DO_BOJU, uklad: "polowy", kolory: [BIEL, CZERWIEN], render, pirotechnika: false, wedrujaca: podpis });
  return {
    id: podpis, klub: "Polska", rodzaj: "sektorowka", motyw: "🇵🇱 biało-czerwona flaga z hasłem", haslo: HASLO_DO_BOJU, uklad: "polowy",
    okazja: "mecz reprezentacji", kolory: [BIEL, CZERWIEN], herb: false, sezon, pirotechnika: false, obrazliwa: false,
    opis: `Kibice reprezentacji rozwijają biało-czerwoną sektorówkę — biel u góry, czerwień u dołu, przez oba pola hasło „${HASLO_DO_BOJU.toUpperCase()}”; w sektorze las biało-czerwonych flag na kijach, szaliki w górze.`,
    render, okazje: ["wielki_mecz"], motywy: [], hasz, skala: "wielka", elementy: ["sektorówka", "flagi", "szaliki"],
  };
}

type RodzajKadry = "do-boju" | "orzel" | "kartony" | "flagi" | "szaliki";
const HASLA_KADRY = ["Do boju Polsko", "Biało-czerwoni", "Polska biało-czerwoni", "Razem dla Polski", "Jeszcze Polska nie zginęła", "Cała Polska z wami"] as const;
/** Pokazy meczu z rywala, sezonu i miejsca: pierwszy zawsze z hasłem „Do boju Polsko” (decyzja gracza, zasada 40) — jako flaga, orzeł albo kartoniada,
 *  następny innego rodzaju i z innym hasłem. Ten sam mecz zawsze taki sam. */
export function planKadryPolski(sezon: number, rywal: string, sektor: "gospodarzy" | "gosci", ile: number, los = ""): OprawaGen[] {
  const h = hasz(`kadra:${sezon}:${rywal}:${sektor}:${los}`), dom = sektor === "gospodarzy", P1: RodzajKadry[] = dom ? ["do-boju", "orzel", "kartony"] : ["do-boju"], r1 = P1[h % P1.length], R = (dom ? ["orzel", "kartony", "flagi", "szaliki"] as const : ["flagi", "szaliki"] as const).filter((x) => x !== r1), r2 = R[Math.floor(h / 7) % R.length];
  const pierwszy = r1 === "do-boju" ? oprawaKadryPolski(sezon, rywal, sektor, 1) : pokazKadry(r1, HASLO_DO_BOJU, sezon, rywal, sektor, 1, h);
  return ile < 2 ? [pierwszy] : [pierwszy, pokazKadry(r2, HASLA_KADRY[1 + (Math.floor(h / 31) % (HASLA_KADRY.length - 1))], sezon, rywal, sektor, 2, h)];
}
function pokazKadry(r: Exclude<RodzajKadry, "do-boju">, haslo: string, sezon: number, rywal: string, sektor: "gospodarzy" | "gosci", nr: number, h: number): OprawaGen {
  const podpis = `kadra|${r === "flagi" ? "las-flag" : r}|${sezon}|${rywal}|${sektor}|${nr}`, /* „kadra|flagi” to flaga kraju rywala */ dom = sektor === "gospodarzy", N = haslo.toUpperCase(), flagi: WarstwaOprawy = { typ: "flagi", ile: dom ? 300 : 90, kolory: [BIEL, CZERWIEN], machanie: 0.85 };
  const kNapis = haslo === HASLO_DO_BOJU ? haslo : h % 2 ? "" : "Polska";
  const D = { orzel: { rodzaj: "sektorowka", motyw: "🦅 biały orzeł w koronie", uklad: "polowy", anim: "rozwin_od_dolu", szer: 56, wys: 28, el: ["sektorówka", "flagi", "szaliki"], opis: `Przez cały sektor rozwija się sektorówka z białym orłem w koronie i hasłem „${N}”, dookoła las biało-czerwonych flag.`,
      w: [flagi, { typ: "tlo", uklad: "polowy", kolory: [BIEL, CZERWIEN] }, { typ: "motyw", ksztalt: "zwierze", emoji: "🦅", opis: "biały orzeł w koronie", x: 0.5, y: 0.4, rozmiar: 0.7, kolor: BIEL }, { typ: "napis", tekst: N, x: 0.5, y: 0.88, wys: 0.16, kolor: BIEL, czcionka: "blok" }] },
    kartony: { rodzaj: "kartoniada", motyw: "🇵🇱 biało-czerwona kartoniada", uklad: "polowy", anim: "podnies", szer: 70, wys: 12, el: ["kartoniada", "szaliki"], opis: kNapis ? `Na hymn cała trybuna podnosi kartony: na czerwieni wielki biały napis „${kNapis.toUpperCase()}”.` : "Na hymn cała trybuna podnosi kartony: biel u góry, czerwień u dołu.",
      w: [kNapis ? { typ: "kartony", kolumny: 150, wiersze: 26, wzor: "napis", kolory: [CZERWIEN, BIEL], tekst: kNapis } : { typ: "kartony", kolumny: 150, wiersze: 26, wzor: "polowy", kolory: [BIEL, CZERWIEN] }] },
    flagi: { rodzaj: "flagi_na_kijach", motyw: "🇵🇱 las biało-czerwonych flag", uklad: "polowy", anim: "machaj", szer: 50, wys: 9, el: ["flagi", "szaliki"], opis: "Setki biało-czerwonych flag na kijach w ruchu przez całą zwrotkę pieśni.", w: [flagi] },
    szaliki: { rodzaj: "szaliki", motyw: "🧣 biało-czerwone szaliki", uklad: "pasy_poziom", anim: "statyczna", szer: 50, wys: 9, el: ["szaliki"], opis: "Cały sektor rozciąga nad głowami biało-czerwone szaliki.", w: [{ typ: "szaliki", kolory: [BIEL, CZERWIEN], uklad: "rozpiete" }] } }[r] as { rodzaj: OprawaGen["rodzaj"]; motyw: string; uklad: OprawaGen["uklad"]; anim: OprawaRender["animacja"]; szer: number; wys: number; el: string[]; opis: string; w: WarstwaOprawy[] };
  const zHaslem = r === "orzel", render: OprawaRender = { wersja: 1, miejsce: dom ? "mlyn" : "klatka", szer: dom ? D.szer : 20, wys: dom ? D.wys : 3.4, animacja: D.anim, czas: 180, podpis, warstwy: D.w }, h2 = zHaslem ? haslo : r === "kartony" ? kNapis : "";
  const hp = haszProjektu({ rodzaj: D.rodzaj, motyw: `kadra-${r}`, haslo: h2, uklad: D.uklad, kolory: [BIEL, CZERWIEN], render, pirotechnika: false, wedrujaca: podpis });
  return { id: podpis, klub: "Polska", rodzaj: D.rodzaj, motyw: D.motyw, haslo: h2, uklad: D.uklad, okazja: "mecz reprezentacji", kolory: [BIEL, CZERWIEN], herb: false, sezon, pirotechnika: false, obrazliwa: false, opis: D.opis, render, okazje: ["wielki_mecz"], motywy: [], hasz: hp, skala: "wielka", elementy: D.el };
}

/** Oprawa kibiców reprezentacji rywala (flagi na kijach i szaliki w barwach flagi kraju — bez haseł i symboli). */
export function oprawaKadryRywala(kraj: string, kolory: [string, string], sezon: number, sektor: "gospodarzy" | "gosci"): OprawaGen {
  const podpis = `kadra|flagi|${sezon}|${kraj}|${sektor}`;
  const render: OprawaRender = { wersja: 1, miejsce: sektor === "gosci" ? "klatka" : "mlyn", szer: sektor === "gosci" ? 18 : 44, wys: sektor === "gosci" ? 3.2 : 9, animacja: "machaj", czas: 150, podpis,
    warstwy: [{ typ: "flagi", ile: 160, kolory: [kolory[0], kolory[1]], machanie: 0.8 }] };
  const hasz = haszProjektu({ rodzaj: "flagi_na_kijach", motyw: "kadra-flagi", haslo: kraj, uklad: "srodek", kolory: [kolory[0], kolory[1]], render, pirotechnika: false, wedrujaca: podpis });
  return { id: podpis, klub: kraj, rodzaj: "flagi_na_kijach", motyw: "🏳️ flagi kraju na kijach", haslo: kraj, uklad: "srodek", okazja: "mecz reprezentacji", kolory: [kolory[0], kolory[1]], herb: false, sezon,
    pirotechnika: false, obrazliwa: false, opis: `Kibice reprezentacji (${kraj}) machają flagami na kijach w barwach kraju.`, render, okazje: ["wielki_mecz"], motywy: [], hasz, skala: "duża", elementy: ["flagi", "szaliki"] };
}
