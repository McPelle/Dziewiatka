// Sesja 7 (2.1.24): spiker hali (futsal) i plaży przez nagłośnienie obiektu — ta sama droga co spiker stadionu 11 × 11 (177ea8d8d).
// Łańcuch w grze: engine/spiker/meczFP.spikerMeczuFP → spikerObiektuFP (nagłośnienie wg szczebla: hala — pełne w dwóch najwyższych
// ligach, niżej skromne; plaża — skromne) → ui/futsalPlaza/spikerFP → ui/spiker.powiedzSpiker → opcjeGlosuSpikera (naglosnienie)
// → mow(„spiker”) → silnik głosów: zObiektem — obiekt z pogłosu dźwięku meczu (dzwiekFP.startDzwiekuFP → dzwiekMeczu: profilStadionu,
// rt60Przy → ustawPoglosObiektu) → generator.obiektZPoglosu → parametryWypowiedzi: akustyka „stadion” + paSpikera (barwa, echo).
// Test bez Web Audio i bez modeli: te same funkcje czyste, które składa gra. Sprawdza każdą drużynę lig hali (Ekstraklasa…III liga ZPN)
// i plaży (Ekstraklasa, 1 Liga), w nowej grze i po zarejestrowaniu spikera (rejestr spikerów FP).
//   npx tsx scripts/glosy/spiker_fp_naglosnienie.ts
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { ligaFP } from "../../src/engine/futsalPlaza/liga";
import { spikerMeczuFP, zarejestrujSpikeraFP } from "../../src/engine/spiker";
import { startDzwiekuFP } from "../../src/ui/futsalPlaza/dzwiekFP";
import { profilStadionu, rt60Przy } from "../../src/ui/dzwiek/profil";
import { obiektZPoglosu, paSpikera, parametryWypowiedzi, profilGlosu } from "../../src/ui/glosy/generator";
import type { StanGry } from "../../src/engine/types";

const GRA = join(__dirname, "../..");
const bledy: string[] = []; const sprawdz = (w: boolean, o: string) => { if (!w) bledy.push(o); console.log(`${w ? "✔" : "✘"} ${o}`); };
ustawZiarno(2124);
const s = nowaGra("Trener Testowy", SCIEZKI.find((x) => x.id === "krakow-i") ?? SCIEZKI[0]) as StanGry;
const LIGI = ["fEkstra", "fI", "fII", "fZPN", "pEkstra", "pI"];
// hala z wymiarami jak w scenie (stadionFP.akustyka) — wystarczy jedna: nagłośnienie zależy od szczebla, echo od geometrii
const HALA = { hala: { dl: 44, sz: 26, wys: 11 }, pojemnosc: 2000, nazwaHali: "Hala testowa" };
// opcje głosu dokładnie jak ui/spiker/glosSpikera.opcjeGlosuSpikera (moduł ciągnie mow/Web Speech — tu bez przeglądarki)
const zrodloOpcji = readFileSync(join(GRA, "src/ui/spiker/glosSpikera.ts"), "utf8"), zrodloSilnika = readFileSync(join(GRA, "src/ui/glosy/silnik.ts"), "utf8");
sprawdz(/naglosnienie: sp\.naglosnienie/.test(zrodloOpcji) && /obiekt: obiektZPoglosu\(p\)/.test(zrodloSilnika) && /powiedzSpiker\(/.test(readFileSync(join(GRA, "src/ui/futsalPlaza/spikerFP.ts"), "utf8")),
  "hak podpięty: spiker FP → powiedzSpiker → opcjeGlosuSpikera (naglosnienie) → silnik głosów (obiektZPoglosu z pogłosu obiektu)");
const wynik: Record<string, { ile: number; ng: Set<string>; echo: number; db: Set<number> }> = {};
for (const rejestr of [false, true]) for (const kod of LIGI) {
  let L; try { L = ligaFP(s, kod, s.sezon, "małopolskie"); } catch (e) { sprawdz(false, `${kod}: liga niedostępna (${(e as Error).message})`); continue; }
  const fut = L.dysc === "futsal", oczek = fut && L.poziom <= 2 ? "pelne" : "skromne";
  const w = (wynik[`${kod}${rejestr ? "+rejestr" : ""}`] = { ile: 0, ng: new Set<string>(), echo: 0, db: new Set<number>() });
  let zle = 0;
  L.druzyny.forEach((d, a) => {
    if (rejestr) zarejestrujSpikeraFP(s, `${L.dysc}|${d.nazwa}`);
    const sp = spikerMeczuFP(s, { L, kol: 0, m: { a, b: a } as never, nazwy: [d.nazwa, "Goście"] });
    w.ile++; w.ng.add(String(sp.naglosnienie));
    if (sp.naglosnienie !== oczek) zle++;
    // dźwięk meczu hali / plaży → pogłos obiektu (jak dzwiekMeczu.przebudujPoglos → ustawPoglosObiektu)
    const widzow = 300, p = profilStadionu(startDzwiekuFP(L, [d.nazwa, "Goście"], widzow, 800, fut ? HALA : undefined));
    const obiekt = obiektZPoglosu({ rt60: rt60Przy(p, widzow / p.pojemnosc), otwarte: !!p.stanowiskoOtwarte, odleglosc: p.odleglosc, pojemnosc: p.pojemnosc, hala: !!p.hala });
    const glos = profilGlosu("spiker", { kto: sp.kto, dna: sp.dna, plec: sp.plec, wiek: sp.wiek });
    const wy = parametryWypowiedzi(glos, "spiker", { emocje: 0.6, naglosnienie: sp.naglosnienie, obiekt, intonacja: sp.glos });
    const bez = parametryWypowiedzi(glos, "spiker", { emocje: 0.6, naglosnienie: sp.naglosnienie, intonacja: sp.glos });
    const pa = wy.dsp.pa;
    if (!pa || wy.dsp.akustyka !== "stadion" || JSON.stringify(pa) !== JSON.stringify(paSpikera(sp.naglosnienie ?? "pelne", obiekt)) || bez.dsp.pa) zle++;
    if (!!obiekt.hala !== fut || !obiekt.otwarte) zle++; // hala — IR hali; plaża — plener (stolik i głośniki przy boisku)
    if (pa?.echo.length) w.echo++; // hala: echo robi odpowiedź impulsowa hali; plener bez trybuny naprzeciw — bez echa trybun
    if (fut && pa?.rodzaj !== "pelne") zle++; // głośniki pod dachem hali
    w.db.add(wy.dsp.poziomDb);
  });
  sprawdz(zle === 0 && w.ile > 0 && w.echo === 0, `${rejestr ? "po rejestracji — " : ""}${L.nazwa} (${fut ? "hala" : "plaża"}, poziom ${L.poziom}): ${w.ile} spikerów, nagłośnienie ${[...w.ng].join("/")} (oczekiwane ${oczek}), głos przez nagłośnienie obiektu (${fut ? "IR hali" : "plener"}), poziom ${[...w.db].join("/")} dB`);
}
// pełne (hale dwóch najwyższych lig) głośniej niż skromne (niższe ligi, plaża) — barwa i poziom różne wg szczebla
const dbP = [...(wynik.fEkstra?.db ?? [])][0], dbS = [...(wynik.fZPN?.db ?? [])][0], dbPl = [...(wynik.pEkstra?.db ?? [])][0];
sprawdz(dbP > dbS && dbP > dbPl, `poziom nagłośnienia wg szczebla: Futsal Ekstraklasa ${dbP} dB > III liga ${dbS} dB, plaża ${dbPl} dB`);
console.log(bledy.length ? `BŁĘDY: ${bledy.length}` : "Wszystko OK."); if (bledy.length) process.exitCode = 1;
