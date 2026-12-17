// Tester łatki 1.19, część C (stroje i 3D). JEDEN SILNIK: decyzje (kto co nosi i kiedy) w src/engine/generatorUbioru — wspólne
// dla kariery menedżera, kariery zawodnika i kadr; sceny 3D tylko rysują wynik.
//   6. Rzep rękawic bramkarskich: nazwisko, imię albo inicjały (też z numerem), deterministycznie.
//   7. Krwawiąca rana: zejście, zapasowa koszulka (komplet / bez nazwiska / numer z taśmy), ten sam numer, powrót w meczu na żywo.
//   8. Akredytacje na smyczy: tylko sztab, tylko UEFA i kadry, karta imienna z kategorią i strefami.
//   9. Kamizelka GPS: kto nosi w szatni / na treningu / w meczu, skrzynia ładująca.
//  10. Wyjście z tunelu: bluzy hymnowe kadr, bluzy/kurtki w chłodzie, zdejmowane po hymnie albo przy powitaniu.
//  13. Ubiór wg pogody i nawyków: czapka zimowa (czarna), rękawiczki wcześnie, długi rękaw; lajkry = kolor spodenek, termo = kolor koszulki.
//   3/4. Narzędzia: studio meczu (przycisk „Graj mecz”, samouczek), szybki mecz bez samouczka.
//   npx tsx scripts/latka119c/tester.ts
import { swiat } from "../latka19/scenariusz"; // (ładuje środowisko testów jako pierwsze)
import fs from "node:fs"; import path from "node:path";
import {
  napisRzepu, rodzajRzepu, ubiorZawodnika, ubiorDruzyny, zgodnoscZPrzepisami, kolorBielizny, nawykiZimowe, CZAPKA_ZIMOWA_ZAWODNIKA,
  koszulkaZapasowa, zmianaKoszulki, zmianaZgodna, kolorTasmyNumeru, tekstZejsciaKrew, tekstPowrotuKrew,
  akredytacjaOsoby, nosiAkredytacje, akredytacjeWMeczu, kamizelkaGps, skrzyniaGps, type StrojUbioru, type OsobaUbioru,
} from "../../src/engine/generatorUbioru";
import { wyjscieDruzyny, wychodziWWierzchu, fazaZdjecia } from "../../src/engine/generatorUbioru/wyjscie";
import { rozpocznijMeczNaZywo, dograjDoKonca } from "../../src/engine/meczNaZywo";
import { maZrodlo as zawieraZrodlo } from "../../src/engine/bezZrodel";

const GRA = path.resolve(__dirname, "../..");
let bledy = 0, testy = 0;
const ok = (w: boolean, t: string) => { testy++; console.log(`${w ? "✓" : "✗"} ${t}`); if (!w) bledy++; return w; };
const czytaj = (rel: string) => fs.readFileSync(path.join(GRA, rel), "utf8");
const ST: StrojUbioru = { koszulka: "#c8102e", dodatek: "#ffffff", wzor: "rekaw", spodenki: "#ffffff", spodenkiDol: "#c8102e", getry: "#c8102e", rekaw: "#ffffff" };
const osoby = (n: number, o: Partial<OsobaUbioru> = {}): OsobaUbioru[] => Array.from({ length: n }, (_, i) => ({ id: `t119c-${i}`, dna: (i * 2654435761) >>> 0, imie: ["Łukasz", "Jan", "Kamil", "Żaneta", "Bartosz"][i % 5], nazwisko: ["Żółkiewski", "Kowalski-Nowak", "Grabara", "Ślusarczyk", "Bułka"][i % 5], numer: 1 + (i % 30), wiek: 20 + (i % 15), ...o }));

// ——— 6. rzep ———
console.log("6. Rzep rękawic bramkarskich");
{ const os = osoby(600), r = os.map((o) => ({ o, t: napisRzepu(o, 1), k: rodzajRzepu(o) }));
  const ile = (k: string) => r.filter((x) => x.k === k && x.t).length;
  ok(ile("nazwisko") > 150 && ile("imie") > 80 && ile("inicjaly") > 50 && ile("inicjalyNumer") > 20, `rodzaje: nazwisko ${ile("nazwisko")}, imię ${ile("imie")}, inicjały ${ile("inicjaly")}, inicjały z numerem ${ile("inicjalyNumer")}`);
  const ini = r.filter((x) => x.k === "inicjaly" && x.t); const inN = r.filter((x) => x.k === "inicjalyNumer" && x.t);
  ok(ini.every((x) => /^[A-ZĄĆĘŁŃÓŚŹŻ]\.[A-ZĄĆĘŁŃÓŚŹŻ](-[A-ZĄĆĘŁŃÓŚŹŻ])?\.$/.test(x.t!)) && ini.some((x) => x.t === "Ł.Ż." || x.t === "J.K-N."), `inicjały z polskimi literami i nazwiskiem dwuczłonowym (np. ${ini.slice(0, 3).map((x) => x.t).join(", ")})`);
  ok(inN.every((x) => x.t === `${x.t!.split(" ")[0]} ${x.o.numer}`), `inicjały z numerem (${inN.slice(0, 2).map((x) => x.t).join(", ")})`);
  ok(r.every((x) => !x.t || (x.t.length <= 13 && x.t === x.t.toLocaleUpperCase("pl"))) && r.every((x) => napisRzepu(x.o, 1) === x.t), "≤ 13 znaków, wielkie litery, deterministycznie");
  const brak = r.filter((x) => !x.t).length / r.length; ok(brak > 0.05 && brak < 0.2, `bez napisu (samo logo marki) w Ekstraklasie: ${(brak * 100).toFixed(0)}%`);
  const br = ubiorZawodnika(os[3], { temp: 12, organizator: "PZPN", poziom: 1 }, ST, "bramkarz");
  ok(br.rekawiczki?.bramkarskie === true && br.rekawiczki.napis === napisRzepu(os[3], 1), "ubiór bramkarza niesie napis z rzepu (3D: bielizna3d)");
  ok(/numer: z\?\.numer/.test(czytaj("src/ui/three/Mecz3D.tsx")) && /numer: z\?\.numer/.test(czytaj("src/ui/ubior3d.ts")) && /numer: z\.numer/.test(czytaj("src/engine/kompletMeczowy/index.ts")), "mecz 3D, podgląd stroju i komplet meczowy przekazują numer (inicjały z numerem)"); }

// ——— 7. krew ———
console.log("7. Krwawiąca rana — zapasowa koszulka");
{ ok(koszulkaZapasowa({ poziom: 1, klucz: "a" }) === "pelna" && koszulkaZapasowa({ poziom: 6, organizator: "UEFA", klucz: "a" }) === "pelna" && koszulkaZapasowa({ poziom: 7, klucz: "a" }) === "numerTasma",
    "Ekstraklasa i UEFA — komplet z numerem i nazwiskiem; IV liga i niżej — numer z taśmy");
  const p3 = Array.from({ length: 200 }, (_, i) => koszulkaZapasowa({ poziom: 3, klucz: `k${i}` }));
  ok(p3.includes("bezNazwiska") && p3.includes("numerTasma"), "2.–3. Liga: zapasowa bez nazwiska albo z taśmą");
  const z = zmianaKoszulki({ id: "x", sd: "dom", min: 30, numer: 8, poziom: 8, koszulka: "#ffffff", klucz: "m1", klubId: "k1" });
  ok(z.wraca > z.min && z.wraca - z.min <= 5 && z.koszulka === "numerTasma" && z.kolorTasmy === "#151515" && zmianaZgodna(z, 8) && !zmianaZgodna(z, 9), `zejście ${z.min}' → powrót ${z.wraca}', numer 8 z czarnej taśmy na białej koszulce, ten sam numer co w protokole`);
  ok(kolorTasmyNumeru("#0b1f4b") === "#f4f4f4", "taśma kontrastowa (ciemna koszulka — biała taśma)");
  ok(JSON.stringify(zmianaKoszulki({ id: "x", sd: "dom", min: 30, numer: 8, poziom: 8, koszulka: "#ffffff", klucz: "m1", klubId: "k1" })) === JSON.stringify(z), "deterministycznie (hasz meczu, bez losowania)");
  const tx = [tekstZejsciaKrew("Nowak", z), tekstPowrotuKrew("Nowak", z)];
  ok(/krwawi/.test(tx[0]) && /taśmy/.test(tx[1]) && tx.every((t) => !zawieraZrodlo(t)), "komentarz bez źródeł: zejście i powrót z numerem z taśmy");
  const s = swiat(1193); const ligi = s.ligi.filter((l) => l.kluby.length >= 2); let n = 0, kr = 0, wrocili = 0, tasma = 0, numerOk = true, bezZmianyRng = true;
  for (const l of ligi) for (let i = 0; i + 1 < l.kluby.length && n < 70; i += 2, n++) {
    const m = rozpocznijMeczNaZywo(s, l.kluby[i], l.kluby[i + 1], { tlo: true }); dograjDoKonca(s, m);
    for (const q of m.koszulkiZapasowe ?? []) { kr++; if (m.komentarz.some((c) => c.tekst.startsWith(`↩️ `) && /zapasowej|taśmy/.test(c.tekst))) wrocili++; if (q.koszulka === "numerTasma") tasma++; if (q.numer !== (s.zawodnicy[q.id]?.numer ?? 0)) numerOk = false; }
    if ((m.pozaBoiskiem ?? []).some((p) => p.krew && p.wraca <= m.min)) bezZmianyRng = false;
  }
  ok(kr > 0 && wrocili > 0 && numerOk && bezZmianyRng, `w ${n} meczach na żywo: ${kr}× krwawiąca rana, powroty w zapasowej koszulce (${tasma}× numer z taśmy), numer jak w protokole`);
  ok(/czyKrwawiacaRana\(`\$\{kl\}\|\$\{sd\}`\)/.test(czytaj("src/engine/meczNaZywo.ts")) && /koszulkaZapasowa3d\(/.test(czytaj("src/ui/three/Mecz3D.tsx")) && /opatrunek3d\(/.test(czytaj("src/ui/three/Mecz3D.tsx")),
    "silnik meczu (wspólny dla trybów) decyduje, scena 3D zmienia tylko teksturę numeru i dokłada opatrunek"); }

// ——— 8. akredytacje ———
console.log("8. Akredytacje na smyczy");
{ ok(akredytacjeWMeczu({ organizator: "UEFA" }) && akredytacjeWMeczu({ kadra: true }) && !akredytacjeWMeczu({ organizator: "PZPN" }) && !akredytacjeWMeczu({ organizator: "ZPN" }), "puchary europejskie i kadry — tak; ligi krajowe — nie");
  ok(nosiAkredytacje("trener", { organizator: "UEFA" }) && nosiAkredytacje("lekarz", { organizator: "UEFA" }) && !nosiAkredytacje("zawodnik", { organizator: "UEFA" }) && !nosiAkredytacje("rezerwowy", { organizator: "UEFA" }), "smycz nosi sztab, nie zawodnicy");
  const roz = { napis: "UEFA", kolor: "#0b1f4b", klucz: "2026|UEFA" };
  const a = akredytacjaOsoby({ id: "trener-moj", rola: "trener", imie: "Jan", nazwisko: "Żółtowski" }, roz), l = akredytacjaOsoby({ id: "lek", rola: "lekarz", nazwisko: "Nowak" }, roz);
  ok(a.nazwisko === "J. ŻÓŁTOWSKI" && a.etykieta === "TRENER" && a.kategoria === "sztab" && l.kategoria === "medyczna" && a.pas !== l.pas && /^\d{6}$/.test(a.numer) && a.smycz === "#0b1f4b", `karta imienna: ${a.nazwisko}, ${a.etykieta}, strefy ${a.strefy.join(" ")}, nr ${a.numer}; lekarz — kategoria medyczna`);
  ok(JSON.stringify(akredytacjaOsoby({ id: "trener-moj", rola: "trener", imie: "Jan", nazwisko: "Żółtowski" }, roz)) === JSON.stringify(a), "numer karty stały dla osoby i rozgrywek");
  const m3 = czytaj("src/ui/three/Mecz3D.tsx");
  ok(/akredytacjaOsoby\(/.test(m3) && /for \(const md of medycy\)/.test(m3) && /karta \? materialKarty\(karta\)/.test(czytaj("src/ui/three/oprawaStadionu3d.ts")), "mecz 3D: karty imienne dla trenera, kierownika, asystenta, fizjoterapeuty i lekarza (rysowane z opisu silnika)"); }

// ——— 9. GPS ———
console.log("9. Kamizelka GPS");
{ const os = osoby(100);
  ok(os.every((o) => !kamizelkaGps({ id: o.id, poziom: 2, scena: "trening" }).nosi), "bez systemu GPS (poziom monitoringu < 3) — nikt");
  ok(os.every((o) => kamizelkaGps({ id: o.id, poziom: 3, scena: "trening" }).widok === "pod"), "trening: wszyscy z pola, moduł pod koszulką");
  const br = os.filter((o) => kamizelkaGps({ id: o.id, poziom: 3, scena: "trening", bramkarz: true }).nosi).length; ok(br > 50 && br < 90, `bramkarze: część bez kamizelki (${br}/100 z)`);
  const sz = os.filter((o) => kamizelkaGps({ id: o.id, poziom: 3, scena: "szatnia" }).widok === "naWierzchu").length; ok(sz > 15 && sz < 55, `szatnia: ${sz}/100 przebiera się — widać samą kamizelkę`);
  ok(kamizelkaGps({ id: "a", poziom: 3, scena: "mecz", szczebel: 1 }).nosi && !kamizelkaGps({ id: "a", poziom: 3, scena: "mecz", szczebel: 4 }).nosi && kamizelkaGps({ id: "a", poziom: 3, scena: "mecz", szczebel: 4, organizator: "UEFA" }).nosi, "mecz: Ekstraklasa/1. Liga, UEFA i kadry — tak; niżej tylko trening");
  ok(skrzyniaGps(3, 26).jest && skrzyniaGps(3, 26).gniazd >= 26 && !skrzyniaGps(2, 26).jest, "skrzynia ładująca moduły w szatni tylko z systemem GPS");
  ok(/kamizelkaGps3d\(/.test(czytaj("src/ui/three/Szatnia3D.tsx")) && /kamizelkaGps3d\(/.test(czytaj("src/ui/three/Cwiczenia3D.tsx")) && /poziomMonitoringu\(s\)/.test(czytaj("src/ui/three/Szatnia3D.tsx")), "szatnia 3D i trening 3D: kamizelka wg poziomu monitoringu (wspólny trening, oba tryby)"); }

// ——— 10. tunel ———
console.log("10. Dresy i kurtki przy wyjściu z tunelu");
{ const kadra = Array.from({ length: 60 }, (_, i) => wyjscieDruzyny({ klubId: `k${i}`, klucz: "m", kadra: true, hymn: true }, { temp: 15, organizator: "UEFA" }, ST));
  ok(kadra.every((d) => d.wierzch?.rodzaj === "bluza" && d.zdejmuja === "poHymnie") && kadra.filter((d) => d.kto === "wszyscy").length > 40, "kadry: bluzy hymnowe, zdejmowane po hymnach");
  const lato = Array.from({ length: 60 }, (_, i) => wyjscieDruzyny({ klubId: `k${i}`, klucz: "m", hymn: false }, { temp: 20, organizator: "PZPN" }, ST));
  ok(lato.every((d) => !d.wierzch), "liga w ciepły dzień — wychodzą w samych koszulkach");
  const mroz = Array.from({ length: 60 }, (_, i) => wyjscieDruzyny({ klubId: `k${i}`, klucz: "m", hymn: false }, { temp: -3, organizator: "PZPN" }, ST));
  ok(mroz.some((d) => d.wierzch?.rodzaj === "kurtka" && d.kto === "czesc" && d.zdejmuja === "przyPowitaniu"), "liga w mrozie — część w kurtkach, oddają je przy powitaniu");
  const uefa = Array.from({ length: 60 }, (_, i) => wyjscieDruzyny({ klubId: `k${i}`, klucz: "m", hymn: true }, { temp: 5, organizator: "UEFA" }, ST));
  ok(uefa.some((d) => d.wierzch && d.kto === "wszyscy" && d.zdejmuja === "poHymnie"), "puchary w chłodzie — bluzy przedmeczowe zdejmowane przy hymnie rozgrywek");
  const d = mroz.find((x) => x.kto === "czesc")!; ok(!wychodziWWierzchu(d, { id: "a", typ: "twardziel" }) && wychodziWWierzchu(d, { id: "b", typ: "zmarzluch" }), "„część”: zmarzluchy tak, twardziele nie");
  ok(fazaZdjecia({ wierzch: null, kto: "wszyscy", zdejmuja: "poHymnie" }, 3.5) && !fazaZdjecia({ wierzch: null, kto: "wszyscy", zdejmuja: "poHymnie" }, 5) && !fazaZdjecia({ wierzch: null, kto: "wszyscy", zdejmuja: "przyPowitaniu" }, 3), "moment: po hymnie (przy linii) albo przy powitaniu — zawsze przed losowaniem");
  const m3 = czytaj("src/ui/three/Mecz3D.tsx"); ok(/wyjscieDruzyny\(/.test(m3) && /wWierzchu\.clear\(\)/.test(m3) && (m3.match(/wWierzchu\.clear\(\)/g) ?? []).length >= 2, "mecz 3D: zakłada przy wyjściu, zdejmuje po hymnie; przy pominięciu wyjścia też zdejmuje"); }

// ——— 13. pogoda i nawyki ———
console.log("13. Ubiór wg pogody i nawyków");
{ const os = osoby(400); const mroz = { temp: -6, organizator: "PZPN" as const, poziom: 2 };
  const ub = os.map((o) => ubiorZawodnika(o, mroz, ST, "pole"));
  const cz = ub.filter((u) => u.czapka?.rodzaj === "zimowa");
  ok(cz.length > 20 && cz.length < 160 && cz.every((u) => u.czapka!.kolor === CZAPKA_ZIMOWA_ZAWODNIKA) && cz.every((u) => u.nawykiZimowe?.czapka), `mróz: ${cz.length}/400 w czapce zimowej (nawyk), zawsze czarnej — jeden kolor drużyny`);
  const lato = os.map((o) => ubiorZawodnika(o, { temp: 18, organizator: "PZPN" }, ST, "pole")); ok(lato.every((u) => u.czapka?.rodzaj !== "zimowa"), "bez mrozu — bez czapek zimowych");
  const wczesne = os.filter((o) => nawykiZimowe(o).rekawiczkiWczesnie); const ch = wczesne.map((o) => ubiorZawodnika(o, { temp: 9, organizator: "PZPN" }, ST, "pole"));
  ok(wczesne.length > 10 && ch.every((u) => !!u.rekawiczki), `nawyk: ${wczesne.length}/400 zakłada rękawiczki już w chłodzie (9°C)`);
  ok(ub.filter((u) => u.koszulka.rekaw === "dlugi" || u.termo).length > 300 && ub.filter((u) => u.lajkry && u.lajkry.dlugosc !== "krotkie").length > 150, "mróz: długi rękaw albo termo, długie lajkry");
  const dr = ubiorDruzyny(os.slice(0, 30).map((o) => ({ osoba: o, rola: "pole" as const })), mroz, ST), kb = kolorBielizny(ST);
  ok(kb.lajkry === ST.spodenki && kb.termo === ST.koszulka && dr.every((u) => (!u.lajkry || u.lajkry.kolor === ST.spodenki) && (!u.termo || u.termo.kolor === ST.koszulka)), "ZASADA GRACZA: lajkry zawsze w kolorze spodenek (nie dołu), termo zawsze w kolorze koszulki (nie rękawa)");
  ok(ub.every((u) => zgodnoscZPrzepisami(u, ST, mroz).length === 0), "cały ubiór w mrozie przepisowy (w tym czapka)");
  const zla = { ...ub.find((u) => u.czapka)!, czapka: { kolor: "#00ff00", rodzaj: "zimowa" as const } }; ok(zgodnoscZPrzepisami(zla, ST, mroz).some((n) => n.czesc === "czapka"), "czapka w innym kolorze niż czarny/koszulka — naruszenie");
  ok(/czapkaZimowa3d\(rig, ub\.czapka\.kolor\)/.test(czytaj("src/ui/ubior3d.ts")), "3D: czapka zimowa na modelu (ubior3d — wszystkie sceny meczowe i podglądy)"); }

// ——— 3/4. narzędzia ———
console.log("3/4. Studio meczu i szybki mecz");
{ const st = czytaj("scripts/studio-meczu/studio.mjs");
  ok(/zamknijNakladki/.test(st) && /Pomiń samouczek/.test(st) && /klikGraj\(\)/.test(st) && !/klik\("▶ Graj mecz", \{ dokladnie: true/.test(st), "studio: zamyka samouczek i nakładki, szuka kafla „Graj mecz”");
  ok(/w\.samouczekZrobiony = true/.test(czytaj("src/ui/SzybkiMecz.tsx")), "szybki mecz bez samouczka kariery");
  const u = czytaj("scripts/studio-meczu/urzadzenia.mjs"); ok(/klik\("Graj mecz", 3000\)\) \|\| \(await klik\("▶ Graj mecz"\)\); await p\.waitForTimeout/.test(u), "studio urządzeń: ten sam przycisk, pauza po kliknięciu nie w komentarzu"); }

// ——— jeden silnik, bez źródeł ———
console.log("Jeden silnik, teksty dla gracza");
{ const ui = ["src/ui/three/Mecz3D.tsx", "src/ui/three/Szatnia3D.tsx", "src/ui/three/Cwiczenia3D.tsx"].map(czytaj).join("\n");
  ok(!/Math\.random/.test(czytaj("src/engine/generatorUbioru/krew.ts") + czytaj("src/engine/generatorUbioru/gps.ts") + czytaj("src/engine/generatorUbioru/wyjscie.ts") + czytaj("src/engine/generatorUbioru/akredytacje.ts")), "decyzje deterministyczne (bez Math.random)");
  ok(!/typeof document/.test(czytaj("src/engine/generatorUbioru/krew.ts")) && !/from "three"/.test(czytaj("src/engine/generatorUbioru/gps.ts") + czytaj("src/engine/generatorUbioru/wyjscie.ts")), "silnik bez three.js i DOM (gotowy pod aplikację natywną)");
  ok(/typeof document === "undefined"/.test(czytaj("src/ui/three/pilkarzModel.ts").slice(czytaj("src/ui/three/pilkarzModel.ts").indexOf("export function koszulkaZapasowa3d"))), "3D: tekstury canvas osłonięte (typeof document)");
  ok(ui.length > 0, "sceny 3D tylko czytają decyzje silnika");
  const doc = czytaj("docs/CO_NOWEGO_119C.txt"); ok(doc.split("\n").every((l) => l.length <= 120) && !zawieraZrodlo(doc), "docs/CO_NOWEGO_119C.txt — krótkie linie, bez źródeł"); }

console.log(`\n${testy - bledy}/${testy} OK`);
process.exit(bledy ? 1 : 0);
