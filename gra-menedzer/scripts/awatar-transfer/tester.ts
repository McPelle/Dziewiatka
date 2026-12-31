// Tester: barwy awatara/portretu po transferze (src/ui/strojOsoby.ts) i numer na koszulce (src/engine/koszulkaTransferu.ts).
//   npx tsx scripts/awatar-transfer/tester.ts [katalog_zrzutow]
// Przeprowadza: kupno (zmiana klubu), wypożyczenie, powrót z wypożyczenia, wolny transfer, zespół rezerw, junior akademii,
// powołanie do kadry, sztab — i sprawdza kolory zwracane przez funkcje portretu (TwarzZawodnika/propsStroju liczą z nich).
// Zrzuty „przed / po” (SVG: koszulka portretu w barwach, herb-klub, numer, klucz pamięci) zapisuje do katalogu z argumentu.
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze (zaślepki)
import fs from "node:fs";
import path from "node:path";
import { nowaGra, przejscieDoKlubu, nadajNumerNowemu } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { strojZawodnikaTeraz, strojSztabu, herbZKluczem, pierwszaDruzyna } from "../../src/ui/strojOsoby";
import { kity } from "../../src/ui/strojeDane";
import { wariantyNumeru } from "../../src/engine/koszulkaTransferu";
import { scenariuszPrezentacji, wiadomoscPrezentacji } from "../../src/engine/prezentacja";
import type { Klub, StanGry, Zawodnik } from "../../src/engine/types";

ustawZiarno(20261203);
const log = console.log; console.warn = () => {}; console.log = () => {};
const katalog = process.argv[2] ?? path.join(__dirname, "zrzuty");
fs.mkdirSync(katalog, { recursive: true });
let bledy = 0;
const ok = (w: boolean, t: string) => { if (w) log(`  ✅ ${t}`); else { bledy++; log(`  ❌ ${t}`); } };

const s: StanGry = nowaGra("Tester");
const ek = s.ligi[0].kluby.map((id) => s.kluby[id]);
rozpocznijKariere(s, ek[0].id);
const moj = s.kluby[s.mojKlub];
const inne = ek.filter((k) => k.id !== moj.id);
const [A, B, C] = inne;

let nrZrzutu = 0;
function zrzut(etap: string, z: Zawodnik, kontekst?: Parameters<typeof strojZawodnikaTeraz>[2]) {
  const st = strojZawodnikaTeraz(s, z, kontekst);
  const k = st.kit;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="200" viewBox="0 0 360 200">
<rect width="360" height="200" fill="#1a2330"/>
<path d="M40,190 L40,95 L80,70 L110,62 Q130,80 150,62 L180,70 L220,95 L220,190 Z" fill="${k.baza}" stroke="#000" stroke-opacity=".3"/>
${k.wzor === "pasy" ? [70, 110, 150, 190].map((x) => `<rect x="${x - 8}" y="66" width="16" height="124" fill="${k.dodatek}" opacity=".9"/>`).join("") : ""}
${k.wzor === "rekaw" ? `<path d="M40,190 L40,95 L60,82 L66,190 Z M220,190 L220,95 L200,82 L194,190 Z" fill="${k.dodatek}"/>` : ""}
<path d="M110,62 Q130,84 150,62" stroke="${k.dodatek}" stroke-width="5" fill="none"/>
<circle cx="130" cy="40" r="26" fill="#e3b08b"/>
<text x="130" y="140" font-family="Arial" font-weight="bold" font-size="36" text-anchor="middle" fill="${k.dodatek}">${z.numer || ""}</text>
<text x="236" y="40" font-family="Arial" font-size="12" fill="#fff">${etap}</text>
<text x="236" y="60" font-family="Arial" font-size="11" fill="#cfd8e3">${(st.klubStroju?.nazwa ?? "bez klubu").slice(0, 20)}</text>
<text x="236" y="78" font-family="Arial" font-size="10" fill="#9fb0c3">${st.rodzaj} · ${k.baza}/${k.dodatek}</text>
<text x="236" y="96" font-family="Arial" font-size="9" fill="#7f8fa3">${st.klucz.slice(0, 22)}</text>
</svg>`;
  fs.writeFileSync(path.join(katalog, `${String(++nrZrzutu).padStart(2, "0")}_${etap.replace(/[^a-z0-9ąćęłńóśźż]+/gi, "_")}.svg`), svg);
  return st;
}
function przenies(z: Zawodnik, z0: Klub | undefined, cel: Klub, wyp?: Klub) {
  if (z0) z0.zawodnicy = z0.zawodnicy.filter((x) => x !== z.id);
  z.klubId = cel.id; cel.zawodnicy.push(z.id);
  if (wyp) { z.macierzysty = wyp.id; z.wypozyczenieDo = s.sezon; }
  przejscieDoKlubu(s, z, cel.nazwa); nadajNumerNowemu(s, cel, z);
}
/** OD42: model 3D (mecz, szatnia, trening, prezentacja, rozmowa, ceremonie) ubiera zawodnika kompletem klubu, w którego kadrze jest — musi to być ten sam klub i te same barwy co na awatarze i karcie. */
function model3D(etap: string, z: Zawodnik, k: Klub) {
  const w = Object.values(s.kluby).filter((q) => q.zawodnicy.includes(z.id)), st = strojZawodnikaTeraz(s, z), kit = kitPola(k, z);
  ok(w.length === 1 && w[0].id === k.id && z.klubId === k.id, `${etap}: w kadrze tylko ${k.nazwa} (model 3D wychodzi w tej drużynie)`);
  ok(st.klubStroju?.id === pierwszaDruzyna(s, k).id && st.kit.baza === kit.baza && st.kit.dodatek === kit.dodatek && st.kit.wzor === kit.wzor, `${etap}: awatar, karta i model 3D w tym samym komplecie (${kit.baza}/${kit.dodatek})`);
}
const kitPola = (k: Klub, z: Zawodnik) => (z.poz === "BR" ? kity(pierwszaDruzyna(s, k)).bramkarz[0] : kity(pierwszaDruzyna(s, k)).pole[0]);

log("\n① Kupno: zawodnik A → Twój klub");
const z = s.zawodnicy[A.zawodnicy.find((id) => s.zawodnicy[id].poz === "NAP") ?? A.zawodnicy[0]];
// kolizja numeru: ktoś w Twoim klubie nosi jego numer
const kolega = s.zawodnicy[moj.zawodnicy.find((id) => s.zawodnicy[id].numer !== z.numer)!];
kolega.numer = z.numer;
const przed = zrzut("przed_transferem", z);
ok(przed.kit.baza === kitPola(A, z).baza, `przed: barwy ${A.nazwa} (${przed.kit.baza})`);
const nrPrzed = z.numer;
przenies(z, A, moj);
const po = zrzut("po_kupnie", z);
ok(po.kit.baza === kitPola(moj, z).baza, `po: barwy ${moj.nazwa} (${po.kit.baza})`);
model3D("kupno", z, moj);
ok(po.klucz !== przed.klucz, "klucz pamięci portretu zmienił się (stary obraz nie wisi)");
ok(z.numer !== nrPrzed && z.numer >= 1 && z.numer <= 99, `numer zajęty przez kolegę → nowy ${z.numer} (był ${nrPrzed}; warianty: ${wariantyNumeru(nrPrzed).join(", ")})`);
ok(!moj.zawodnicy.some((id) => id !== z.id && s.zawodnicy[id].numer === z.numer), "bez duplikatu numeru w kadrze");
log(`     wiadomość: ${s.wiadomosci.find((w) => w.tekst.startsWith("👕"))?.tekst ?? "(brak)"}`);
log(`     prezentacja: ${wiadomoscPrezentacji(s, z)}`);
const numerLinia = scenariuszPrezentacji(s, z).find((l, i, a) => a[i - 1]?.tekst.startsWith("Dlaczego numer"));
log(`     odpowiedź o numer: „${numerLinia?.tekst}”`);
const h1 = herbZKluczem("data:image/png;base64,AAAA", po, s.sezon), h2 = herbZKluczem(h1, { klubStroju: A }, s.sezon);
ok(!!h1 && !!h2 && h1 !== h2 && h2.startsWith("data:image/png;base64,AAAA#"), `herb z kluczem klub+sezon (${h1?.slice(-14)} → ${h2?.slice(-14)})`);
const nrMoj = z.numer;

log("\n② Wypożyczenie: Twój klub → B");
przenies(z, moj, B, moj);
const wyp = zrzut("na_wypozyczeniu", z);
ok(wyp.kit.baza === kitPola(B, z).baza, `wypożyczony gra w barwach ${B.nazwa} (${wyp.kit.baza})`);
model3D("wypożyczenie", z, B);
ok(z.kariera[z.kariera.length - 1].wypozyczenie === true, "etap kariery oznaczony jako wypożyczenie");

log("\n③ Powrót z wypożyczenia: B → Twój klub");
const pre = s.wiadomosci.length;
z.macierzysty = undefined; z.wypozyczenieDo = undefined;
przenies(z, B, moj);
const pow = zrzut("po_powrocie", z);
ok(pow.kit.baza === kitPola(moj, z).baza, `po powrocie znów barwy ${moj.nazwa}`);
model3D("powrót", z, moj);
ok(z.numer === nrMoj || moj.zawodnicy.some((id) => id !== z.id && s.zawodnicy[id].numer === nrMoj), `odzyskał dawny numer ${nrMoj} (jest ${z.numer})`);
log(`     wiadomości: ${s.wiadomosci.slice(0, s.wiadomosci.length - pre + 1).map((w) => w.tekst).join(" | ")}`);

log("\n④ Sprzedaż do C i powrót po latach do Twojego klubu");
przenies(z, moj, C);
zrzut("po_sprzedazy", z);
ok(strojZawodnikaTeraz(s, z).kit.baza === kitPola(C, z).baza, `barwy ${C.nazwa}`);
model3D("sprzedaż", z, C);
s.sezon += 3;
przenies(z, C, moj);
zrzut("powrot_po_latach", z);
log(`     ciekawostka: ${s.wiadomosci.find((w) => /Powrót|wraca/.test(w.tekst))?.tekst ?? "(brak)"}`);
ok(s.wiadomosci.some((w) => /Powrót|Powrót do domu/.test(w.tekst)), "ciekawostka „powrót” w skrzynce");

log("\n⑤ Wolny agent i weteran bez klubu");
moj.zawodnicy = moj.zawodnicy.filter((x) => x !== z.id); z.klubId = null;
const wolny = zrzut("wolny_agent", z);
ok(wolny.rodzaj === "treningowy" || wolny.rodzaj === "cywilny", `bez klubu: ${wolny.opis} (${wolny.kit.baza})`);
ok(!wolny.herbKlubu && !wolny.sponsor, "bez herbu i sponsora");
const wet = strojZawodnikaTeraz(s, { ...z, wiek: 37 });
ok(wet.rodzaj === "cywilny", `weteran 37 l. bez klubu: ${wet.opis}`);

log("\n⑥ Zespół rezerw — strój pierwszej drużyny");
const rez = Object.values(s.kluby).find((k) => k.rezerwaDla && s.kluby[k.rezerwaDla] && k.zawodnicy.length);
if (rez) {
  const zr = s.zawodnicy[rez.zawodnicy[0]]; const st = zrzut("rezerwy", zr);
  ok(st.klubStroju?.id === rez.rezerwaDla && st.kit.baza === kitPola(s.kluby[rez.rezerwaDla!], zr).baza, `${rez.nazwa} gra w stroju ${s.kluby[rez.rezerwaDla!].nazwa}`);
} else log("  ⚠️  brak zespołu rezerw w świecie testowym");

log("\n⑦ Junior akademii — strój akademii");
const jid = (moj.juniorzy ?? [])[0];
if (jid) { const st = zrzut("akademia", s.zawodnicy[jid]); ok(st.rodzaj === "akademia" && st.herbKlubu, `${st.opis} (${st.kit.baza}/${st.kit.dodatek})`); }
else log("  ⚠️  akademia pusta");

log("\n⑧ Powołanie — strój reprezentacji");
const pl = s.zawodnicy[moj.zawodnicy.find((id) => s.zawodnicy[id].poz !== "BR")!];
const plBr = s.zawodnicy[moj.zawodnicy.find((id) => s.zawodnicy[id].poz === "BR")!];
const kad = zrzut("kadra_polski", pl, { rodzaj: "kadra", kraj: "Polska", kat: "A" });
ok(kad.rodzaj === "kadra" && kad.kit.baza.toLowerCase() === "#ffffff" && !kad.sponsor, `Polska A: ${kad.kit.baza}/${kad.kit.dodatek}, bez reklam`);
const cz = strojZawodnikaTeraz(s, pl, { rodzaj: "kadra", kraj: "Czechy", kat: "A" });
ok(cz.rodzaj === "kadra" && cz.kit.baza !== kad.kit.baza, `Czechy A: ${cz.kit.baza}`);
ok(strojZawodnikaTeraz(s, pl).rodzaj !== "kadra", "poza kontekstem kadry — strój klubu");
const kbr = zrzut("kadra_bramkarz", plBr, { rodzaj: "kadra", kraj: "Polska", kat: "A" });
ok(kbr.kit.baza !== kad.kit.baza, `bramkarz kadry w bramkarskim: ${kbr.kit.baza}`);

log("\n⑨ Sztab i trener");
const t1 = strojSztabu(s, moj.id, "trener-moj", "trener"), t2 = strojSztabu(s, A.id, "trener-moj", "trener"), t0 = strojSztabu(s, null, "trener-moj");
ok(t1.klucz !== t2.klucz && t1.herbKlubu, `trener po zmianie klubu: ${t1.kit.baza} → ${t2.kit.baza}`);
ok(t0.rodzaj === "cywilny", "bez klubu — cywilny");

log("\n⑩ Amatorzy: komplet 1–22");
const am = Object.values(s.kluby).find((k) => k.poziom >= 8 && k.zawodnicy.length >= 10 && !k.pozaLiga);
if (am) { const za = s.zawodnicy[B.zawodnicy[1]]; za.numer = 77; przenies(za, B, am); ok(za.numer >= 1 && za.numer <= 22, `${za.imie} ${za.nazwisko} z 77 → ${za.numer} w ${am.nazwa} (${za.koszulka?.wybor?.tekst ?? "-"})`); }

log("\n⑪ Sceny 3D: strój z bieżącego klubu, liczony przy budowie sceny");
{ const UI = path.join(__dirname, "../../src/ui"), pliki = ["three/Szatnia3D.tsx", "three/Konferencja3D.tsx", "three/Prezentacja3D.tsx", "three/Rozmowa3D.tsx", "three/Cwiczenia3D.tsx", "three/Trofea3D.tsx", "three/CeremoniaMistrzostwa3D.tsx", "CeremoniaPucharu3D.tsx"];
  const zle = pliki.filter((f) => { const t = fs.readFileSync(path.join(UI, f), "utf8"); return !/kity\(\s*\w+[^)]*\)|strojZawodnikaTeraz\(|gr\.kit\b|kitBr : kit\b/.test(t) || /new Map<[^>]*>\(\)[^\n]*(kit|stroj)/i.test(t); });
  ok(!zle.length, `${pliki.length} scen bierze komplet bieżącego klubu (kity, strojZawodnikaTeraz albo komplet grupy treningowej), bez pamięci stroju po zawodniku${zle.length ? ` — sprawdź: ${zle.join(", ")}` : ""}`); }

log(`\nZrzuty: ${katalog} (${nrZrzutu} plików)`);
log(bledy ? `\n❌ BŁĘDY: ${bledy}` : "\n✅ Wszystko OK");
process.exit(bledy ? 1 : 0);
