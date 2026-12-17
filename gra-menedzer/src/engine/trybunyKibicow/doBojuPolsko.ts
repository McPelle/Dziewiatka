// Paczka P2 (zasada 40) — oprawa „Do boju Polsko” wygląda jak prawdziwa: wierne odwzorowanie MOTYWU i UKŁADU biało-czerwonej
// oprawy kibiców reprezentacji z hasłem — płótno w dwóch poziomych polach jak flaga państwowa (biel u góry, czerwień u dołu),
// hasło wielkimi, grubymi literami przez oba pola („DO BOJU” czerwienią na bieli, „POLSKO” bielą na czerwieni), las
// biało-czerwonych flag na kijach w sektorze i szaliki w górze. Wykonanie graficzne nasze (canvas z warstw) — bez godła,
// logotypów związku, cudzych zdjęć i znaków towarowych; bez pirotechniki (mecze kadr: regulaminy UEFA/FIFA i ustawa
// o bezpieczeństwie imprez masowych). Jedno źródło dla wędrującej oprawy klubów (wedrujaca.ts) i dla kibiców kadry
// w meczach reprezentacji (oprawy.ts → planOpraw) — oba tryby kariery i ekran reprezentacji. Czysty TS (bez DOM).
// Luka: dokładne wymiary i układ konkretnej, historycznej oprawy z tym hasłem nie są opisane w oficjalnych źródłach
// (PZPN, UEFA) — odwzorowany jest motyw i układ (flaga + hasło), nie konkretny pokaz.
import type { OprawaGen, OprawaRender, WarstwaOprawy } from "../generatorKibicow/typy";
import { haszProjektu } from "./straznik";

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

/** Oprawa kibiców reprezentacji rywala (flagi na kijach i szaliki w barwach flagi kraju — bez haseł i symboli). */
export function oprawaKadryRywala(kraj: string, kolory: [string, string], sezon: number, sektor: "gospodarzy" | "gosci"): OprawaGen {
  const podpis = `kadra|flagi|${sezon}|${kraj}|${sektor}`;
  const render: OprawaRender = { wersja: 1, miejsce: sektor === "gosci" ? "klatka" : "mlyn", szer: sektor === "gosci" ? 18 : 44, wys: sektor === "gosci" ? 3.2 : 9, animacja: "machaj", czas: 150, podpis,
    warstwy: [{ typ: "flagi", ile: 160, kolory: [kolory[0], kolory[1]], machanie: 0.8 }] };
  const hasz = haszProjektu({ rodzaj: "flagi_na_kijach", motyw: "kadra-flagi", haslo: kraj, uklad: "srodek", kolory: [kolory[0], kolory[1]], render, pirotechnika: false, wedrujaca: podpis });
  return { id: podpis, klub: kraj, rodzaj: "flagi_na_kijach", motyw: "🏳️ flagi kraju na kijach", haslo: kraj, uklad: "srodek", okazja: "mecz reprezentacji", kolory: [kolory[0], kolory[1]], herb: false, sezon,
    pirotechnika: false, obrazliwa: false, opis: `Kibice reprezentacji (${kraj}) machają flagami na kijach w barwach kraju.`, render, okazje: ["wielki_mecz"], motywy: [], hasz, skala: "duża", elementy: ["flagi", "szaliki"] };
}
