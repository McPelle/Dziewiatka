import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
// P18 — tester asystenta przepisów „Dlaczego?” (src/engine/przepisyDlaczego.ts, UI: src/ui/DlaczegoPrzepisu.tsx):
//   npx tsx scripts/przepisy-dlaczego/tester.ts
//  1) każdy kod przepisu ma wyjaśnienie: nazwa przepisu, „dlaczego”, „co zrobić” i źródło (w kodzie);
//  2) prosty język: 1–3 zdania razem, zdanie ≤ 30 słów, bez przypisów/numerów artykułów w tekście dla gracza (bezZrodel);
//  3) liczby w tekstach = stałe silnika (8 Polaków, limity wypożyczeń, młodzieżowiec, spoza UE, kartki, licencja, ławka);
//  4) PRAWDZIWE komunikaty blokad (brakPolakow, blokadaOdejsciaPolaka, blokadaZgloszenia, limitWypozyczenPro, bledySkladu,
//     przepisyMeczu, wymogiPrzedMeczem) i teksty blokad z kodu (okno, zakaz rejestracji, licencja) dostają wyjaśnienie;
//  5) te same teksty w karierze menedżera i zawodnika (zapisy 2.1.18 z DZ_STARE_ZAPISY albo <tmp>/dz-stare-zapisy).
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import zlib from "node:zlib";
import * as Z from "../../src/ui/zapis";
import { DLACZEGO_PRZEPISY, dlaczegoPrzepis, kodyPrzepisow, type KodPrzepisu } from "../../src/engine/przepisyDlaczego";
import { bezZrodel, maZrodlo } from "../../src/engine/bezZrodel";
import { MIN_POLAKOW, brakPolakow, blokadaOdejsciaPolaka, limitSpozaUE } from "../../src/engine/mecz";
import { blokadaZgloszenia } from "../../src/engine/kadryLimity/zgloszenie";
import { przepisyKadry } from "../../src/engine/kadryLimity/przepisy";
import { LIMIT_KRAJOWY, LIMIT_KRAJOWY_PARA, LIMIT_FIFA_JEDEN_KLUB, limitWypozyczenPro } from "../../src/engine/rynekTransferowy/przepisy";
import { bledySkladu, przepisyMeczu } from "../../src/engine/generatorTaktyki";
import { rezerwowiWProtokole } from "../../src/engine/generatorTaktyki/przepisy";
import { wymogMlodziezowca } from "../../src/engine/swiat";
import { PAUZA_ZA_NAPOMNIENIA } from "../../src/engine/generatorDyscypliny/przepisy";
import { TERMIN_ZASTEPSTWA_DNI } from "../../src/engine/uprawnieniaTrenera";
import { wymaganaLicencja } from "../../src/engine/licencje";
import { wymogiPrzedMeczem } from "../../src/engine/asystentPrzepisow";
import type { Klub, StanGry, Zawodnik } from "../../src/engine/types";

ustawZiarno(18);
let bledy = 0, oki = 0;
const ok = (warunek: boolean, opis: string) => { if (warunek) { oki++; return; } bledy++; console.log(`✗ ${opis}`); };
const cisza = <T,>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };

// ——— 1–2: słownik ———
const KODY = Object.keys(DLACZEGO_PRZEPISY) as KodPrzepisu[];
const WYMAGANE: KodPrzepisu[] = ["mlodziezowiec", "spozaUe", "polacy", "kartki", "zgloszenie", "zakazRejestracji", "wypozyczenia", "okno", "licencja", "zmiany", "protokol"];
const zdania = (t: string) => t.split(/(?<=[^\d\s][.!?])\s+(?=[A-ZĄĆĘŁŃÓŚŹŻ])/) /* „1. Lidze” to nie koniec zdania */ .filter((x) => x.trim());
const slowa = (t: string) => t.split(/\s+/).filter((x) => /[\p{L}\d]/u.test(x)).length;
for (const k of WYMAGANE) ok(!!DLACZEGO_PRZEPISY[k], `brak wyjaśnienia dla kodu ${k}`);
for (const k of KODY) {
  const w = DLACZEGO_PRZEPISY[k];
  ok(w.kod === k, `${k}: pole kod = ${w.kod}`);
  ok(!!w.przepis && !!w.dlaczego && !!w.coZrobic, `${k}: puste pole tekstu`);
  ok(/PZPN|IFAB|FIFA|UEFA|RESA|R123|Regulamin|regulamin|uchwał/.test(w.zrodlo), `${k}: źródło bez podstawy (${w.zrodlo})`);
  const zd = [...zdania(w.dlaczego), ...zdania(w.coZrobic)];
  ok(zd.length >= 1 && zd.length <= 3, `${k}: ${zd.length} zdań (1–3)`);
  ok(zdania(w.coZrobic).length === 1, `${k}: „co zrobić” to nie jedno zdanie`);
  for (const z of zd) ok(slowa(z) <= 30, `${k}: za długie zdanie (${slowa(z)} słów): ${z}`);
  ok(slowa(w.przepis) <= 8, `${k}: za długa nazwa przepisu`);
  for (const t of [w.przepis, w.dlaczego, w.coZrobic]) ok(!maZrodlo(t) && bezZrodel(t) === t, `${k}: przypis/źródło w tekście dla gracza: ${t}`);
}

// ——— 3: liczby w tekstach = stałe silnika ———
const T = (k: KodPrzepisu) => `${DLACZEGO_PRZEPISY[k].dlaczego} ${DLACZEGO_PRZEPISY[k].coZrobic}`;
ok(T("polacy").includes(`co najmniej ${MIN_POLAKOW} `), `polacy: tekst ≠ MIN_POLAKOW ${MIN_POLAKOW}`);
ok(T("wypozyczenia").includes(`najwyżej ${LIMIT_KRAJOWY} `) && T("wypozyczenia").includes(`najwyżej ${LIMIT_KRAJOWY_PARA} `), "wypożyczenia: tekst ≠ LIMIT_KRAJOWY / PARA");
ok(LIMIT_FIFA_JEDEN_KLUB < LIMIT_KRAJOWY_PARA && /niższy limit FIFA/.test(T("wypozyczenia")), "wypożyczenia: limit FIFA nie jest niższy");
ok(wymogMlodziezowca(1) === 0 && wymogMlodziezowca(2) === 1 && wymogMlodziezowca(3) === 2 && wymogMlodziezowca(4) === 2, "młodzieżowiec: wymóg szczebli ≠ tekst (0/1/2/2)");
ok(limitSpozaUE(1) >= 99 && [2, 3, 4].every((p) => limitSpozaUE(p) === 2), "spoza UE: limit szczebli ≠ tekst (brak/2/2/2)");
ok([4, 8].every((n) => PAUZA_ZA_NAPOMNIENIA.pauza(n) === 1) && [12, 16].every((n) => PAUZA_ZA_NAPOMNIENIA.pauza(n) === 2) && PAUZA_ZA_NAPOMNIENIA.pauza(3) === 0, "kartki: progi pauz ≠ tekst");
ok(T("licencja").includes(`${TERMIN_ZASTEPSTWA_DNI} dni`) && wymaganaLicencja(2) === "PRO", "licencja: termin zastępstwa / UEFA Pro w 1. Lidze ≠ tekst");

// ——— 4: teksty blokad z kodu silnika (okno, zakaz, licencja, wypożyczenia zagraniczne) ———
const SRC = path.join(__dirname, "../../src/engine");
const pliki: string[] = []; const chodz = (d: string) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) chodz(p); else if (/\.ts$/.test(e.name)) pliki.push(p); } }; chodz(SRC);
const POCZATKI = /^(?:Okno transferowe|Limit wypożyczeń|Limit FIFA|Zakaz (?:rejestracji|transferów)|Kadra pełna|Limit kadry|W zespole musi|Po tym odejściu|Nie zgłosisz|Wykup zarejestrujesz w oknie|⏳ \$\{[^}]*\} wymaga od pierwszego trenera)/;
let zKodu = 0;
for (const p of pliki) {
  if (p.endsWith("przepisyDlaczego.ts")) continue;
  const t = fs.readFileSync(p, "utf8");
  for (const m of t.matchAll(/return\s+(?:\{[^`"]*powod:\s*)?(["`])((?:(?!\1).){8,400})\1/g)) {
    if (!POCZATKI.test(m[2])) continue; zKodu++;
    ok(kodyPrzepisow(m[2].replace(/\$\{[^}]*\}/g, "8")).length > 0, `${path.relative(SRC, p)}: komunikat bez „Dlaczego?”: ${m[2].slice(0, 90)}`);
  }
}
ok(zKodu >= 12, `za mało komunikatów blokad z kodu (${zKodu})`);

// ——— 4–5: prawdziwe komunikaty w dwóch karierach ———
const KAT = process.env.DZ_STARE_ZAPISY || path.join(os.tmpdir(), "dz-stare-zapisy");
const wczytaj = (k: "menedzer" | "zawodnik"): StanGry | null => {
  const p = path.join(KAT, `2.1.18-${k}.json.gz`); if (!fs.existsSync(p)) return null;
  return cisza(() => Z.zapisZTekstu(zlib.gunzipSync(fs.readFileSync(p)).toString("utf8"))) as StanGry;
};
function komunikaty(s: StanGry): Record<string, string | null> {
  const wszyscy = Object.values(s.zawodnicy).filter((z) => z.klubId && s.kluby[z.klubId] && !s.kluby[z.klubId].rezerwaDla);
  const polacy = wszyscy.filter((z) => (!z.kraj || z.kraj === "Polska") && z.wiek >= 24 && z.wiek <= 30 && z.poz !== "BR" && !z.kontuzja && !z.zawieszenie && !s.niedostepni[z.id]);
  const baza = s.kluby[s.mojKlub] ?? Object.values(s.kluby).find((k) => k.poziom === 3)!;
  const fake = (id: string, poziom: number, zaw: string[]): Klub => { const k = { ...baza, id, nazwa: `Test ${id}`, poziom, zawodnicy: zaw } as Klub; delete (k as { kraj?: string }).kraj; s.kluby[id] = k; return k; };
  const out: Record<string, string | null> = {};
  // 8 Polaków
  fake("__p18a", 3, polacy.slice(0, 5).map((z) => z.id));
  out.brakPolakow = brakPolakow(s, "__p18a");
  out.odejsciePolaka = blokadaOdejsciaPolaka(s, "__p18a", polacy[0]);
  // limit kadry / zgłoszenie
  const lim = przepisyKadry(s, 3).limit;
  fake("__p18b", 3, wszyscy.slice(0, lim).map((z) => z.id));
  out.kadra = blokadaZgloszenia(s, "__p18b", wszyscy[lim + 5]);
  // limit wypożyczeń (krajowy, zawodowcy > 21 lat)
  const pro = wszyscy.filter((z) => z.wiek >= 24 && z.kontraktTyp !== "amator" && !z.macierzysty).slice(0, LIMIT_KRAJOWY + 1);
  fake("__p18c", 2, []); fake("__p18d", 2, []);
  pro.slice(0, LIMIT_KRAJOWY).forEach((z, i) => { z.macierzysty = i < LIMIT_KRAJOWY_PARA ? "__p18d" : z.klubId; z.klubId = "__p18c"; });
  out.wypozyczenia = limitWypozyczenPro(s, "__p18c", "__p18d", pro[LIMIT_KRAJOWY], "do");
  // skład: młodzieżowiec, spoza UE, ławka
  const br = wszyscy.find((z) => z.poz === "BR" && (!z.kraj || z.kraj === "Polska") && z.wiek >= 24 && !z.kontuzja && !z.zawieszenie && !s.niedostepni[z.id])!;
  const mlodzi = wszyscy.filter((z) => (!z.kraj || z.kraj === "Polska") && z.wiek <= 19 && z.poz !== "BR" && !z.kontuzja && !z.zawieszenie && !s.niedostepni[z.id]).slice(0, 3);
  const pole = polacy.slice(5, 15); pole.slice(0, 3).forEach((z) => { z.kraj = "Brazylia"; });
  const lawka = polacy.slice(15, 26);
  fake("__p18e", 3, [br, ...pole, ...mlodzi, ...lawka].map((z) => z.id));
  const xi = [br, ...pole].map((z) => z.id);
  const b = bledySkladu(s, "__p18e", xi, lawka.map((z) => z.id));
  out.skladMlodziezowiec = b.find((x) => /młodzieżowców/.test(x)) ?? null;
  out.skladSpozaUe = b.find((x) => /spoza UE/.test(x)) ?? null;
  out.skladLawka = b.find((x) => /^ławka/.test(x)) ?? null;
  const pm = cisza(() => przepisyMeczu(s, s.kluby[s.mojKlub]?.zawodnicy.slice(0, 11) ?? [], [], false));
  out.przepisyZmiany = pm.find((x) => x.startsWith("Zmiany:")) ?? null;
  out.przepisyMlodziezowiec = pm.find((x) => x.startsWith("Młodzieżowiec:")) ?? null;
  const wm = wymogiPrzedMeczem(s);
  out.wymogiZmiany = wm[0] ?? null; out.wymogiCudzoziemcy = wm[1] ?? null;
  return out;
}
const OCZEKIWANE: Record<string, KodPrzepisu> = { brakPolakow: "polacy", odejsciePolaka: "polacy", kadra: "zgloszenie", wypozyczenia: "wypozyczenia",
  skladMlodziezowiec: "mlodziezowiec", skladSpozaUe: "spozaUe", skladLawka: "protokol", przepisyZmiany: "zmiany", przepisyMlodziezowiec: "mlodziezowiec",
  wymogiZmiany: "zmiany", wymogiCudzoziemcy: "spozaUe" };
const kariery: [string, StanGry | null][] = [["menedżer", wczytaj("menedzer")], ["zawodnik", wczytaj("zawodnik")]];
const wyniki: Record<string, Record<string, string>> = {};
for (const [nazwa, s] of kariery) {
  ok(!!s, `${nazwa}: brak zapisu 2.1.18 w ${KAT}`); if (!s) continue;
  if (nazwa === "zawodnik") ok(!!s.karieraZawodnika, "zapis zawodnika nie jest karierą zawodnika");
  ok(przepisyKadry(s, 1).listaA?.max === 25 && T("zgloszenie").includes("najwyżej 25 "), `${nazwa}: lista A Ekstraklasy ≠ 25 z tekstu`);
  const k = komunikaty(s); wyniki[nazwa] = {};
  for (const [klucz, kod] of Object.entries(OCZEKIWANE)) {
    const t = k[klucz];
    if (klucz === "przepisyMlodziezowiec" && !t) continue; // UEFA / reprezentacja — bez linii o młodzieżowcu
    ok(!!t, `${nazwa}/${klucz}: silnik nie dał komunikatu`); if (!t) continue;
    const kody = kodyPrzepisow(t);
    ok(kody.includes(kod), `${nazwa}/${klucz}: „${t.slice(0, 90)}” → [${kody.join(",")}], oczekiwano ${kod}`);
    ok(kody.length > 0 && dlaczegoPrzepis(t).every((w) => w === DLACZEGO_PRZEPISY[w.kod]), `${nazwa}/${klucz}: wyjaśnienie spoza słownika`);
    wyniki[nazwa][klucz] = JSON.stringify(dlaczegoPrzepis(t).filter((w) => w.kod === kod));
  }
}
if (wyniki["menedżer"] && wyniki["zawodnik"]) for (const klucz of Object.keys(wyniki["menedżer"])) if (wyniki["zawodnik"][klucz])
  ok(wyniki["menedżer"][klucz] === wyniki["zawodnik"][klucz], `${klucz}: inne „Dlaczego?” w karierze menedżera i zawodnika`);
// komunikaty, które NIE są przepisem — bez „Dlaczego?”
for (const t of ["📨 Oferta wysłana do klubu.", "Brakuje na opłatę (100 zł).", "✓ Zapisano skład „A”.", "Klub nie ma środków na opłacenie kursu."]) ok(kodyPrzepisow(t).length === 0, `fałszywe „Dlaczego?”: ${t}`);
ok(rezerwowiWProtokole({ kluby: {} } as unknown as StanGry, "uefa") === 12 && T("protokol").includes("UEFA 12"), "protokół: UEFA 12 ≠ tekst");

console.log(`${bledy ? "✗" : "✓"} przepisy-dlaczego: ${oki} ✓, ${bledy} ✗ (kodów ${KODY.length}, komunikatów z kodu ${zKodu})`);
process.exit(bledy ? 1 : 0);
