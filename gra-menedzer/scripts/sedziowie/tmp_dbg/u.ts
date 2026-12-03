import { obsadaUefa, wczytajSedziowUefa } from "../../../src/engine/generatorSedziow/uefa";
void (async () => { await wczytajSedziowUefa();
for (let i = 0; i < 40; i++) { const ob = obsadaUefa({ rozgrywki: "LM", etap: "Faza ligowa", krajDom: "Hiszpania", krajGosc: "Anglia", klucz: "t" + i })!;
 const z = [ob.glowny, ...ob.asystenci, ob.czwarty, ob.varSedzia, ob.avarSedzia].filter(Boolean).map((x) => `${x!.imie} ${x!.nazwisko}`);
 if (new Set(z).size !== z.length) console.log(ob.kraj, z); }})();
