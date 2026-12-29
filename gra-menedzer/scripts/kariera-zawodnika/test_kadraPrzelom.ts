// 2.1.28: przełom sezonu w karierze zawodnika — klub postaci (prowadzi go trener AI) zaczyna sezon z pełną kadrą i 2 bramkarzami, postać zostaje;
// w karierze menedżera klub gracza bez zmian (o kadrze decyduje gracz).
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import fs from "node:fs"; import path from "node:path";
import { performance } from "node:perf_hooks";
import type { StanGry } from "../../src/engine/types";
import { swiatDlaKreatora, klubyStartowe, propozycjeTwarzy, stworzKariereZawodnika, dalejDzienZawodnika, mojZawodnik, kzStan, type TypStartu } from "../../src/engine/karieraZawodnika";
import { przygotujZTekstu } from "../../src/ui/zapis";
import { parametryTwarzy } from "../../src/ui/three/twarzParametry";
import { starzenieTwarzy } from "../../src/engine/generatorStarzenia";
import { ustawWygladOsoby } from "../../src/engine/wygladOsoby";
import { zakresUmiej } from "../../src/engine/zakresUmiej";
import { gotoweUstawienie, tylkoZmiany, wartosciBazowe } from "../../src/ui/zawodnik/wygladSchemat";
import { przelomKadrAI } from "../../src/engine/aktualizacjaSwiata";
import { uzupelnijKadreAI } from "../../src/engine/sezon";

let zle = 0; const ok = (w: boolean, o: string) => { if (!w) zle++; console.log(`${w ? "✓" : "✗"} ${o}`); };
ustawZiarno(2027);
const s: StanGry = swiatDlaKreatora("krakow-i");
const kl = klubyStartowe(s, "amator")[0];
stworzKariereZawodnika(s, { imie: "Tomasz", nazwisko: "Kadrowy", dataUr: `15.03.${s.sezon - 23}`, pozS: "SO", noga: "prawa", wzrost: 181, start: "amator", klubId: kl.klubId });
const id = kzStan(s).zawodnikId, k = s.kluby[s.mojKlub];
const braki = (st: StanGry) => { const c = st.kluby[st.mojKlub]; const zost = [id, ...c.zawodnicy.filter((x) => x !== id && st.zawodnicy[x].poz !== "BR")].slice(0, 11); for (const x of c.zawodnicy) if (!zost.includes(x)) { st.zawodnicy[x].klubId = null; } c.zawodnicy = zost; };
const men = JSON.parse(JSON.stringify(s)) as StanGry; delete (men as { karieraZawodnika?: unknown }).karieraZawodnika;
braki(s); ok(k.zawodnicy.length === 11, "przygotowanie: 11 zawodników, bez bramkarza");
przelomKadrAI(s, uzupelnijKadreAI);
const br = k.zawodnicy.filter((x) => s.zawodnicy[x].poz === "BR").length;
ok(k.zawodnicy.length >= 16 && br >= 2, `kariera zawodnika: po przełomie ${k.zawodnicy.length} zawodników, ${br} bramkarzy`);
ok(k.zawodnicy.includes(id) && s.zawodnicy[id].klubId === k.id, "postać gracza zostaje w klubie");
braki(men); przelomKadrAI(men, uzupelnijKadreAI);
ok(men.kluby[men.mojKlub].zawodnicy.length === 11, `kariera menedżera: klub gracza bez zmian (${men.kluby[men.mojKlub].zawodnicy.length})`);
console.log(zle ? `${zle} błędów` : "OK"); process.exit(zle ? 1 : 0);
