// PK126: liczba meczów i goli oraz OVR takie same w menu kariery, profilu zawodnika i historii.
//   npx tsx scripts/zgodnosc-ekranow/liczby.ts <krakow-i|pomorskie-gdansk> <amator|akademiaU17> [dni]
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { swiatDlaKreatora, klubyStartowe, stworzKariereZawodnika, dalejDzienZawodnika, statystykiSezonu, profilZawodnika } from "../../src/engine/karieraZawodnika";
import { bilansSezonu } from "../../src/engine/sezonZawodnika";
const [sc, start, dni] = [process.argv[2] ?? "krakow-i", (process.argv[3] ?? "amator") as "amator" | "akademiaU17", Number(process.argv[4] ?? 130)];
const log = console.log; console.log = () => {}; console.warn = () => {};
ustawZiarno(9100);
const s = swiatDlaKreatora(sc); const kl = klubyStartowe(s, start); const k = start === "amator" ? kl[0] : kl[Math.floor(kl.length / 3)];
stworzKariereZawodnika(s, { imie: "Stanisław", nazwisko: "Licznikowy", dataUr: `01.03.${s.sezon - (start === "amator" ? 19 : 15)}`, pozS: start === "amator" ? "NAP" : "SP", noga: "prawa", wzrost: 180, start, klubId: k.klubId });
let zle = 0, spr = 0; const pr: string[] = [];
for (let i = 0; i < dni && !s.koniecSezonu; i++) {
  dalejDzienZawodnika(s); const p = profilZawodnika(s), z = s.zawodnicy[p.id], a = statystykiSezonu(s).suma, b = bilansSezonu(s, z); spr++;
  const w = `dzień ${i}: menu ${a.mecze} m/${a.gole} g · profil ${b.mecze} m/${b.gole} g · licznik ${z.mecze}/${z.gole} · OVR ${p.ovr} / ${z.umiej.toFixed(2)}`;
  if (a.mecze !== b.mecze || a.gole !== b.gole || Math.floor(p.ovr) !== Math.floor(z.umiej)) { zle++; if (pr.length < 5 || i === dni - 1) pr.push(w); } else if (i % 40 === 39) log("  zgodne, " + w);
}
log(`${sc}/${start}: dni ${spr}, niezgodnych ${zle}`); pr.forEach((x) => log("❌ " + x)); process.exit(zle ? 1 : 0);
