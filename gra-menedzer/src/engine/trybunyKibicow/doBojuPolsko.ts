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
import { opisSceny } from "../generatorKibicow/scena";
import { POZY_ORLA, projektyKadry, UKLADY_ORLA, type ProjektKadry } from "./wzoryKadry";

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

/** Pokazy meczu: pierwszy zawsze z hasłem „Do boju Polsko” (decyzja gracza, zasada 40), drugi innego rodzaju z pieśnią. `nr` — numer meczu kadry w karierze (wzoryKadry): kolejne mecze nie powtarzają
 *  rodzaju, układu, pozy orła, pisma i stylu. Bez numeru — stały wybór z meczu. */
export function planKadryPolski(sezon: number, rywal: string, sektor: "gospodarzy" | "gosci", ile: number, los = "", nr?: number): OprawaGen[] {
  const dom = sektor === "gospodarzy", P = projektyKadry(nr ?? hasz(`kadra:${sezon}:${rywal}:${sektor}:${los}`) % 720, dom, HASLO_DO_BOJU), l = P.map((p, i) => pokazKadry(p, sezon, rywal, dom, i + 1)); return ile < 2 ? [l[0]] : l;
}
function pokazKadry(p: ProjektKadry, sezon: number, rywal: string, dom: boolean, nr: number): OprawaGen {
  const r = p.rodzaj, sektor = dom ? "gospodarzy" : "gosci", podpis = `kadra|${r === "flagi" ? "las-flag" : r}|${sezon}|${rywal}|${sektor}|${nr}|${p.klucz.replace(/\|/g, ".")}`, /* „kadra|flagi” to flaga kraju rywala */ N = p.haslo.toUpperCase();
  const flagi: WarstwaOprawy = { typ: "flagi", ile: dom ? 300 : 90, kolory: [BIEL, CZERWIEN], machanie: 0.85 }, tlo: WarstwaOprawy = { typ: "tlo", uklad: "polowy", kolory: [BIEL, CZERWIEN] }, napis: WarstwaOprawy = { typ: "napis", tekst: N, x: 0.5, y: 0.5, wys: 0.4, kolor: BIEL, czcionka: "blok" }, poza = POZY_ORLA[p.poza], flaga = { pole: p.pole, odwrotnie: p.odwrotnie, pismo: p.pismo, obrys: p.obrys };
  const D = { "do-boju": { rodzaj: "sektorowka", motyw: "🇵🇱 biało-czerwona flaga z hasłem", anim: "rozwin_od_dolu", szer: 56, wys: 24, el: ["sektorówka", "flagi", "szaliki"], opis: `Kibice reprezentacji rozwijają biało-czerwoną sektorówkę z hasłem „${N}”; w sektorze las biało-czerwonych flag na kijach, szaliki w górze.`, w: [flagi, tlo, napis], sc: { styl: 0, tow: [], flaga } },
    orzel: { rodzaj: "sektorowka", motyw: `🦅 biały orzeł: ${poza}`, anim: "rozwin_od_dolu", szer: 56, wys: 28, el: ["sektorówka", "flagi", "szaliki"], opis: `Przez cały sektor rozwija się sektorówka z białym orłem (${poza}) i hasłem „${N}”, dookoła las biało-czerwonych flag.`,
      w: [flagi, tlo, { typ: "motyw", ksztalt: "zwierze", emoji: "🦅", opis: p.poza ? `orzeł, poza ${p.poza}` : "biały orzeł w koronie", x: 0.5, y: 0.4, rozmiar: 0.7, kolor: BIEL }, napis], sc: { styl: p.styl, tow: [], uklad: UKLADY_ORLA[p.uklad], poza: p.poza } },
    kartony: { rodzaj: "kartoniada", motyw: "🇵🇱 biało-czerwona kartoniada", anim: "podnies", szer: 70, wys: 12, el: ["kartoniada", "szaliki"], opis: `Na hymn cała trybuna podnosi biało-czerwone kartony: przez sektor biegnie wielki napis „${N}”.`, w: [{ typ: "kartony", kolumny: 150, wiersze: 26, wzor: "napis", kolory: p.odwrotnie ? [CZERWIEN, BIEL] : [BIEL, CZERWIEN], tekst: p.haslo, pole: p.pole }], sc: undefined },
    flagi: { rodzaj: "flagi_na_kijach", motyw: "🇵🇱 las biało-czerwonych flag", anim: "machaj", szer: 50, wys: 9, el: ["flagi", "transparent", "szaliki"], opis: `Setki biało-czerwonych flag na kijach w ruchu przez całą zwrotkę, nad płotem transparent „${N}”.`, w: [flagi, napis], sc: { styl: p.las, tow: [], flaga } },
    szaliki: { rodzaj: "szaliki", motyw: "🧣 biało-czerwone szaliki", anim: "statyczna", szer: 50, wys: 9, el: ["szaliki", "transparent"], opis: `Cały sektor rozciąga nad głowami biało-czerwone szaliki, nad płotem transparent „${N}”.`, w: [{ typ: "szaliki", kolory: [BIEL, CZERWIEN], uklad: "rozpiete" }, napis], sc: { styl: p.las, tow: [], flaga } } }[r] as { rodzaj: OprawaGen["rodzaj"]; motyw: string; anim: OprawaRender["animacja"]; szer: number; wys: number; el: string[]; opis: string; w: WarstwaOprawy[]; sc?: OprawaRender["scena"] };
  if (p.sc) { // wielka scena w barwach narodowych (rysunek jak u klubów: malowanaScena, malowaneStyle)
    const orl: WarstwaOprawy = { typ: "motyw", ksztalt: "zwierze", emoji: "🦅", opis: p.poza && p.poza !== 5 && p.poza !== 6 /* same szpony i samo skrzydło są nieczytelne obok postaci */ ? `orzeł, poza ${p.poza}` : "biały orzeł w koronie", x: 0.5, y: 0.4, rozmiar: 0.7, kolor: BIEL };
    D.w = [flagi, tlo, orl, napis]; D.wys = 28; D.sc = { styl: 0, tow: [], wielka: p.sc, klub: "POLSKA" }; D.motyw = r === "orzel" ? "🦅 wielka scena z białym orłem" : "🇵🇱 wielka biało-czerwona scena"; D.opis = `Przez cały sektor rozwija się biało-czerwona sektorówka: ${opisSceny(p.sc)}, z hasłem „${N}”, dookoła las biało-czerwonych flag.`; }
  const render: OprawaRender = { wersja: 1, miejsce: dom ? "mlyn" : "klatka", szer: dom ? D.szer : 20, wys: dom ? D.wys : 3.4, animacja: D.anim, czas: 180, podpis, warstwy: D.w, ...(D.sc ? { scena: D.sc } : {}) };
  const hp = haszProjektu({ rodzaj: D.rodzaj, motyw: `kadra-${r}`, haslo: p.haslo, uklad: "polowy", kolory: [BIEL, CZERWIEN], render, pirotechnika: false, wedrujaca: podpis });
  return { id: podpis, klub: "Polska", rodzaj: D.rodzaj, motyw: D.motyw, haslo: p.haslo, uklad: "polowy", okazja: "mecz reprezentacji", kolory: [BIEL, CZERWIEN], herb: false, sezon, pirotechnika: false, obrazliwa: false, opis: D.opis, render, okazje: ["wielki_mecz"], motywy: [], hasz: hp, skala: "wielka", elementy: D.el };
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
