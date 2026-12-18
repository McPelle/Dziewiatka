// Tester 2.0.0 — edytor wyglądu zawodnika: zapis i wczytanie zachowują wygląd 1:1 (pola edytora, parametry twarzy w kilku wiekach,
// geny starzenia, postura/zwyczaje z profilu DNA), strażnik unikalności (ten sam wygląd u dwóch osób → przesunięcie deterministyczne),
// gotowe ustawienia (losuj / twarz / ciało / rodzic) są deterministyczne i w zakresach, wpływ budowy na atrybuty łagodny (±2).
//   npx tsx scripts/kariera-zawodnika/test_wyglad.ts
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { swiatDlaKreatora, klubyStartowe, propozycjeTwarzy, stworzKariereZawodnika, mojZawodnik } from "../../src/engine/karieraZawodnika";
import { przygotujZTekstu } from "../../src/ui/zapis";
import { parametryTwarzy } from "../../src/ui/three/twarzParametry";
import { genyStarzenia, starzenieTwarzy } from "../../src/engine/generatorStarzenia";
import { profilWygladu } from "../../src/engine/dna";
import { odciskWygladu, unikalnyWyglad, ustawWygladOsoby, wplywWygladu, wygladOsoby } from "../../src/engine/wygladOsoby";
import { POLA_WYGLADU, gotoweUstawienie, tylkoZmiany, wartosciBazowe } from "../../src/ui/zawodnik/wygladSchemat";

const bledy: string[] = [];
const ok = (w: boolean, opis: string) => { if (!w) bledy.push(opis); else console.log(`✓ ${opis}`); };
const json = (x: unknown) => JSON.stringify(x, (_k, v) => (typeof v === "number" ? Math.round(v * 1e6) / 1e6 : v));

ustawZiarno(2026);
const s = swiatDlaKreatora("krakow-i");
const kl = klubyStartowe(s, "amator")[0];
const dna = propozycjeTwarzy(s, 1, "wyglad")[0];
const baza = wartosciBazowe(dna, 183);
const v = gotoweUstawienie("losuj", dna, baza, 3, 183);
Object.assign(v, { fryzura: 5, kolorWlosow: 10, zarost: 3, siwienieOd: 29, lysienie: 0.85, lysienieOd: 24, wzorSiwienia: 1, tatuaze: 3, okulary: 3, waga: 82, somatotyp: 2, nogi: 1.04, rece: 1.05, korki: 2, rekaw: 3, getry: 3 /* P21: opuszczone */, cieszynka: 4 });
const wyg = tylkoZmiany(v, baza);
ok(Object.keys(wyg.v).length > 40, `edytor: ${Object.keys(wyg.v).length} pól różnych od DNA (z ${POLA_WYGLADU.length})`);
stworzKariereZawodnika(s, { imie: "Wiktor", nazwisko: "Wyglądowy", dataUr: "01.03.2005", pozS: "NAP", noga: "lewa", wzrost: 183, start: "amator", klubId: kl.klubId, dna, wyglad: wyg });
const z = mojZawodnik(s);
ok(!!z.wyglad && json(z.wyglad.v) === json({ ...wyg.v, noga: 1 }), "zawodnik ma zapisany wygląd z kreatora (+ noga)");
ok(z.waga === 82, `waga z edytora (${z.waga} kg)`);

const WIEKI = [18, 25, 32, 38, 44, 50, 60];
const migawka = () => ({
  p: WIEKI.map((w) => parametryTwarzy({ dna: z.dna!, seed: z.imie + z.nazwisko, wiek: w, rola: w >= 55 ? "trener" : "zawodnik" })),
  g: genyStarzenia(z.dna!, { plec: "M" }), prof: profilWygladu(z.dna!, "zawodnik"),
});
const przed = migawka();
ok(przed.g.startSiwienia === 29 && Math.abs(przed.g.norwoodMaks - (1 + 0.85 * 6)) < 1e-9 && przed.g.wzorSiwienia === 1, "geny starzenia z kreatora w formacie generatora (siwienie 29 l., Norwood 6,1, pasmo)");
ok(przed.p[0].fryzura3d === "kreconeM" && przed.p[0].tatuaze === 2 /* „oba przedramiona” */, `fryzura i tatuaż z edytora (${przed.p[0].fryzura3d}, tatuaż ${przed.p[0].tatuaze})`);
ok(przed.p[6].okulary === 2, `poza boiskiem (trener 60 l.) grube oprawki z edytora (okulary ${przed.p[6].okulary})`);
ok(przed.p[5].siwizna > przed.p[2].siwizna && przed.p[2].siwizna > 0, `siwienie z wiekiem wg genu (32 l.: ${przed.p[2].siwizna.toFixed(2)}, 50 l.: ${przed.p[5].siwizna.toFixed(2)})`);
ok(przed.prof.zwyczaje.cieszynka === 4 && przed.prof.zwyczaje.getry === 1 && przed.prof.ruch.lewonozny, "zwyczaje z edytora w profilu DNA (cieszynka, getry, lewa noga)");

// zapis → wyczyszczenie rejestrów (jak nowe uruchomienie gry) → wczytanie
const tekst = JSON.stringify(s);
ustawWygladOsoby(z.dna!, null);
ok(!wygladOsoby(z.dna!), "rejestr wyglądu wyczyszczony przed wczytaniem");
const w = przygotujZTekstu(tekst);
const z2 = w.zawodnicy[z.id];
ok(json(z2.wyglad) === json(z.wyglad), "wczytany zawodnik: pola wyglądu 1:1");
const po = migawka();
ok(json(po.p) === json(przed.p), `parametry twarzy po wczytaniu 1:1 (${WIEKI.join("/")} l.)`);
ok(json(po.g) === json(przed.g), "geny starzenia po wczytaniu 1:1");
ok(json(po.prof) === json(przed.prof), "profil DNA (postura, ruch, zwyczaje) po wczytaniu 1:1");
ok(starzenieTwarzy(z.dna!, 50, { plec: "M" }).norwood > 4, "łysienie po wczytaniu nadal z genów kreatora");

// strażnik unikalności: ten sam wygląd u innej osoby → małe przesunięcie deterministyczne
const inny = unikalnyWyglad(z.wyglad!, (dna ^ 0x1234) >>> 0, [z.wyglad]);
const inny2 = unikalnyWyglad(z.wyglad!, (dna ^ 0x1234) >>> 0, [z.wyglad]);
ok(odciskWygladu(inny) !== odciskWygladu(z.wyglad) && json(inny) === json(inny2), "kolizja wyglądu → deterministyczne przesunięcie (inny odcisk, powtarzalnie)");
const roz = Math.max(...Object.keys(inny.v).filter((k) => k.startsWith("m_")).map((k) => Math.abs(inny.v[k] - z.wyglad!.v[k])));
ok(roz <= 0.041, `przesunięcie małe (maks. ${roz.toFixed(3)})`);

// gotowe ustawienia: deterministyczne i w zakresach
for (const r of ["losuj", "twarz", "cialo", "rodzic"] as const) {
  const a = gotoweUstawienie(r, dna, baza, 7, 180), b = gotoweUstawienie(r, dna, baza, 7, 180);
  const poza = POLA_WYGLADU.filter((p) => !p.opcje && (a[p.id] < p.min! - 1e-9 || a[p.id] > p.max! + 1e-9)).map((p) => p.id);
  const pozaO = POLA_WYGLADU.filter((p) => p.opcje && !(a[p.id] >= 0 && a[p.id] < p.opcje.length)).map((p) => p.id);
  ok(json(a) === json(b) && !poza.length && !pozaO.length, `gotowe „${r}”: powtarzalne, w zakresach${poza.length || pozaO.length ? ` (poza: ${[...poza, ...pozaO].join(",")})` : ""}`);
}
const wp = wplywWygladu(z.wyglad, false);
ok(Object.values(wp.atrybuty).every((x) => Math.abs(x!) <= 2) && wp.opisy.length > 0, `wpływ budowy łagodny: ${JSON.stringify(wp.atrybuty)}`);

if (bledy.length) { for (const b of bledy) console.log(`✗ ${b}`); console.log(`\nBŁĘDY: ${bledy.length}`); process.exit(1); }
console.log("\nOK — wygląd z kreatora zapisuje się i wczytuje 1:1");
