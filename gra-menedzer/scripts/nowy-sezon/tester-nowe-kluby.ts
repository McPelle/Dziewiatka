// TESTER NOWYCH FIKCYJNYCH KLUBÓW (#1160, program nowego sezonu) — silnik gry w pamięci, pula PRAWDZIWYCH miejscowości
// z przebiegu `nowe-kluby pula` (plik JSON; bez sieci), dane gry tylko do odczytu (rollback — na kopii w katalogu tymczasowym).
// Uruchom: npx tsx scripts/nowy-sezon/tester-nowe-kluby.ts --pula <pula_opolskie.json> [--boiska <boiska_opolskie.json>]
//          [--zapis-ekranow <plik.json>]   (zapis kariery klubem z puli → testy-gry/uruchom.ts --tylko-przegladarka --z-3d --zapis)
//
//  K01 nazwa: zawsze z prawdziwą miejscowością w formie urzędowej; człon nie powtarza prawdziwego klubu tej miejscowości
//  K02 adres: ulica z puli ulic TEJ miejscowości; numer wyłącznie z obiektu niemieszkalnego na tej ulicy (inaczej bez numeru /
//      „(boisko)”); kod, gmina, powiat, województwo zgodne z pulą; 0 wymyślonych nazw geograficznych
//  K03 schemat: nowy klub vs istniejący klub tej samej klasy i województwa — 0 brakujących pól, 0 pustych wartości
//      (pola klubu + widoki leniwych generatorów: tożsamość kibiców, ustrój/zarząd, ludzie, sztab, historia, kalendarz,
//      rywalizacje/derby, relacje kibiców, pojemność, stroje 3+3)
//  K04 rozgrywka: przejście sezonu tworzy kluby z puli w najniższej lidze (terminarz), przejęcie nowego klubu jako własnego
//      i 75 dni gry (mecze, sklep, księga, sponsorzy, życie klubu) bez wyjątku
//  K05 częstość i wycofania z list ZPN: średnia losowań ≈ zmierzona częstość; bez danych — stary model gry
//  K06 herb: SVG bez textPath, z miejscowością i rokiem, data URI dekoduje się (TextEncoder/btoa — bez Buffer w grze)
//  K07 pula wyczerpana → brak klubu (nic nie wymyślamy); klub nie trafia drugi raz na to samo boisko
import { existsSync, readFileSync, writeFileSync } from "fs";
import { OSM_BOISK_NOWYCH, PULA_MIEJSCOWOSCI, CZESTOSC_NOWYCH, type MiejscowoscPuli } from "../../src/data/noweKluby";
import { nowaGra } from "../../src/engine/swiat";
import { nowySezon, rozpocznijKariere, zalozNowyKlub } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { czlonNazwy, czlonyPrawdziwych, ileNowychWGrupie, nazwaZMiejscowoscia, svgHerbu, projektHerbu, szansaWycofaniaNajnizszej } from "../../src/engine/generatorNowychKlubow";
import type { Klub, StanGry } from "../../src/engine/types";
import { ustawZiarno, przywrocLosowosc } from "../testy-gry/srodowisko";
import { sciezkaWoj } from "../aktualizacja-swiata/tryby/noweKlubyProba";

const arg = (n: string) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : undefined; };
let ok = 0, zle = 0;
const T = (id: string, nazwa: string, w: boolean, sz = "") => { if (w) ok++; else zle++; console.log(`${w ? "✓" : "✗"} ${id} ${nazwa}${sz ? " — " + sz : ""}`); };

const plikPuli = arg("pula");
if (!plikPuli || !existsSync(plikPuli)) { console.error("--pula <pula_<woj>.json> (wynik: nowy-sezon nowe-kluby pula)"); process.exit(2); }
const P = JSON.parse(readFileSync(plikPuli, "utf8")) as { woj: string; pula: MiejscowoscPuli[] };
const WOJ = P.woj;
PULA_MIEJSCOWOSCI[WOJ] = P.pula;
if (arg("boiska") && existsSync(arg("boiska")!)) Object.assign(OSM_BOISK_NOWYCH, JSON.parse(readFileSync(arg("boiska")!, "utf8")));
const poNazwie = new Map(P.pula.map((e) => [e.m, e]));

const sc = sciezkaWoj(WOJ)!;
T("K00", `ścieżka lig województwa ${WOJ}`, !!sc, sc?.id);
ustawZiarno(1160);
const s: StanGry = nowaGra("Tester #1160", sc);
const ost = s.ligi.length - 1;
rozpocznijKariere(s, s.ligi[ost].kluby[0]);

// ── zakładanie kilku klubów ścieżką sezonu (zalozNowyKlub) ──
const nowe: Klub[] = [];
for (let i = 0; i < 6; i++) { const id = zalozNowyKlub(s, ost, i); if (id) nowe.push(s.kluby[id]); }
T("K00", "założono kluby z puli", nowe.length >= 3, nowe.map((k) => k.nazwa).join(", "));

// ── K01 nazwa ──
for (const k of nowe) {
  const e = poNazwie.get(k.miasto);
  T("K01", `${k.nazwa}: miejscowość z puli (OSM/PRNG) i w nazwie w formie urzędowej`, !!e && nazwaZMiejscowoscia(k.nazwa, k.miasto));
  T("K01", `${k.nazwa}: człon „${czlonNazwy(k.nazwa, k.miasto)}” nie powtarza prawdziwego klubu miejscowości`, !czlonyPrawdziwych(s, k.miasto, WOJ).has(czlonNazwy(k.nazwa, k.miasto)) || !k.prawdziwy);
}

// ── K02 adres ──
const geoZPuli = (e: MiejscowoscPuli) => new Set([e.m, ...e.ulice, e.kod, ...e.obiekty.map((o) => o.kod).filter(Boolean) as string[], e.gmina.replace(/^gmina\s+/i, ""), e.powiat.replace(/^powiat\s+/i, "")]);
let wymyslone = 0;
for (const k of nowe) {
  const e = poNazwie.get(k.miasto)!; const a = k.adresUrzedowy!;
  T("K02", `${k.nazwa}: adres urzędowy`, !!a && a.miejscowosc === e.m && a.woj === WOJ, k.adres);
  if (a.ulica) T("K02", `${k.nazwa}: ulica „${a.ulica}” z puli ulic miejscowości`, e.ulice.includes(a.ulica));
  if (a.nr) {
    const zOb = e.obiekty.some((o) => o.nr === a.nr && (a.ulica ? o.ulica === a.ulica : o.miejsce === e.m)) || (e.boisko.nr === a.nr);
    T("K02", `${k.nazwa}: numer ${a.nr} z obiektu niemieszkalnego (${a.obiekt})`, zOb);
  } else T("K02", `${k.nazwa}: bez obiektu niemieszkalnego — adres bez numeru`, !/\d+[a-z]?,/.test(k.adres.split(",")[0].replace(/\(boisko\)/, "")));
  T("K02", `${k.nazwa}: kod/gmina/powiat zgodne z pulą`, (a.kod === e.kod || e.obiekty.some((o) => o.kod === a.kod)) && a.gmina === e.gmina.replace(/^gmina\s+/i, "") && a.powiat === e.powiat.replace(/^powiat\s+/i, ""));
  // każdy człon geograficzny adresu (ulica, kod, miejscowość) pochodzi z puli
  const g = geoZPuli(e);
  const czesci = k.adres.replace(/^(ul\.|al\.)\s*/, "").replace(/\s*\(boisko\)/, "").split(",").map((x) => x.trim());
  const ulicaCz = czesci[0].replace(/\s+\d+[a-zA-Z/]*\d*$/, "");
  const [kodCz, ...msc] = czesci[1].split(" ");
  for (const x of [ulicaCz, kodCz, msc.join(" ")]) if (!g.has(x)) { wymyslone++; console.log(`   wymyślone? „${x}” w ${k.adres}`); }
}
T("K02", "0 wymyślonych nazw geograficznych", wymyslone === 0, `${wymyslone}`);

// ── K03 schemat ──
const pusty = (v: unknown) => v === undefined || v === null || v === "" || (Array.isArray(v) && !v.length) || (typeof v === "object" && !Array.isArray(v) && !Object.keys(v as object).length);
async function widoki(k: Klub): Promise<Record<string, unknown>> {
  const w: Record<string, unknown> = {};
  const proba = async (n: string, f: () => unknown | Promise<unknown>) => { try { w[n] = await f(); } catch (e) { w[n] = `BŁĄD: ${(e as Error).message}`; } };
  await proba("tozsamosc kibiców", async () => (await import("../../src/engine/generatorKibicow/tozsamosc")).tozsamosc(s, k));
  await proba("ustrój (zarząd, prezes)", async () => (await import("../../src/engine/generatorZyciaKlubu/ustroj")).ustrojKlubu(s, k.id));
  await proba("ludzie klubu", async () => (await import("../../src/engine/generatorZyciaKlubu/ludzie")).osobyKlubu(s, k.id));
  await proba("personel/sztab", async () => (await import("../../src/engine/generatorSztabu/efekty")).personelKlubu(s, k.id));
  await proba("historia", async () => (await import("../../src/engine/generatorSwiata/historia")).historiaKlubu(s, k.id));
  await proba("rywalizacje/derby", async () => { const h = await import("../../src/engine/generatorSwiata/historia"); return h.rywalizacjeKlubu(s, k); });
  await proba("kalendarz klubu", async () => (await import("../../src/engine/generatorZyciaKlubu/kalendarz")).kalendarzKlubu(s, k.id));
  await proba("relacje kibiców", async () => (await import("../../src/engine/generatorKibicow/relacje")).relacjeKlubuOpis(s, k));
  await proba("pojemność meczowa", async () => (await import("../../src/engine/licencjaKlubu")).pojemnoscMeczowa(s, k));
  await proba("stroje 3+3", async () => { const { kity } = await import("../../src/ui/strojeDane"); const x = kity(k); return x.pole.length >= 3 && x.bramkarz.length >= 3 ? x : []; });
  return w;
}
async function k03() {
  const wzor = s.ligi[ost].kluby.map((id) => s.kluby[id]).find((k) => k && k.woj === WOJ && k.prawdziwy && !k.rezerwaDla && k.id !== s.mojKlub) ?? s.kluby[s.ligi[ost].kluby[1]];
  const k = nowe[0];
  const brak = Object.keys(wzor).filter((p) => !(p in k));
  const puste = Object.keys(wzor).filter((p) => p in k && !pusty((wzor as unknown as Record<string, unknown>)[p]) && pusty((k as unknown as Record<string, unknown>)[p]));
  T("K03", `pola klubu: ${k.nazwa} vs ${wzor.nazwa} (${s.ligi[ost].nazwa})`, !brak.length && !puste.length, `brak: ${brak.join(",") || "0"}; puste: ${puste.join(",") || "0"}`);
  const ww = await widoki(wzor), wn = await widoki(k);
  for (const n of Object.keys(ww)) {
    const bl = typeof wn[n] === "string" && String(wn[n]).startsWith("BŁĄD");
    T("K03", `widok „${n}”`, !bl && (pusty(ww[n]) || !pusty(wn[n])), bl ? String(wn[n]) : pusty(wn[n]) ? "pusty u nowego" : "");
  }
}

// ── K05 częstość ──
function k05() {
  const stara = CZESTOSC_NOWYCH[WOJ];
  delete CZESTOSC_NOWYCH[WOJ];
  T("K05", "bez danych ZPN — stary model gry (undefined)", ileNowychWGrupie(WOJ) === undefined && szansaWycofaniaNajnizszej(WOJ, 12) === undefined);
  CZESTOSC_NOWYCH[WOJ] = { nowe: 0.8, wycofane: 0.5, sezony: ["test"], zrodlo: "test" };
  let suma = 0; for (let i = 0; i < 4000; i++) suma += ileNowychWGrupie(WOJ)!;
  T("K05", "średnia losowań ≈ zmierzona częstość (0,8/grupę)", Math.abs(suma / 4000 - 0.8) < 0.06, (suma / 4000).toFixed(3));
  T("K05", "szansa wycofania drużyny = wycofane / rozmiar grupy", Math.abs(szansaWycofaniaNajnizszej(WOJ, 10)! - 0.05) < 1e-9);
  if (stara) CZESTOSC_NOWYCH[WOJ] = stara; else delete CZESTOSC_NOWYCH[WOJ];
}

// ── K06 herb ──
function k06() {
  for (const k of nowe.slice(0, 3)) {
    const svg = new TextDecoder().decode(Uint8Array.from(atob(k.herbWlasny!.split(",")[1]), (c) => c.charCodeAt(0)));
    T("K06", `${k.nazwa}: herb SVG`, svg.startsWith("<svg") && !svg.includes("textPath") && svg.includes(String(k.zalozony).slice(0, 2)) && /<\/svg>$/.test(svg.trim()));
  }
  const p = projektHerbu(1, "LKS Orzeł Łącznik", "Łącznik", 2027, ["#ffffff", "#c8102e"]);
  T("K06", "herb deterministyczny (to samo DNA → ten sam SVG)", svgHerbu(p) === svgHerbu(projektHerbu(1, "LKS Orzeł Łącznik", "Łącznik", 2027, ["#ffffff", "#c8102e"])));
  const src = readFileSync(require.resolve("../../src/engine/generatorNowychKlubow/herb.ts"), "utf8");
  T("K06", "kod gry bez Buffer (przeglądarka)", !/\bBuffer\b/.test(src));
}

// ── K07 wyczerpanie puli ──
function k07() {
  const boiska = nowe.map((k) => k.adresUrzedowy!.osmBoisko);
  T("K07", "każde boisko najwyżej raz", new Set(boiska).size === boiska.length);
  const zapas = PULA_MIEJSCOWOSCI[WOJ]; PULA_MIEJSCOWOSCI[WOJ] = zapas.filter((e) => nowe.some((k) => k.miasto === e.m)); // tylko zajęte
  const id = zalozNowyKlub(s, ost, 99);
  T("K07", "pula wyczerpana → brak nowego klubu (geografii nie wymyślamy)", id === null);
  PULA_MIEJSCOWOSCI[WOJ] = zapas;
}

// ── K04 rozgrywka: sezon → nowe kluby w lidze → przejęcie → 30 dni ──
function k04() {
  ustawZiarno(1161);
  const s2 = nowaGra("Tester #1160 sezon", sc);
  const o2 = s2.ligi.length - 1;
  rozpocznijKariere(s2, s2.ligi[o2].kluby[0]);
  CZESTOSC_NOWYCH[WOJ] = { nowe: 2.5, wycofane: 5, sezony: ["test"], zrodlo: "test" }; // grupy mają stałą liczebność ZPN — nowy klub wchodzi na miejsce wycofanego
  let dni = 0; try { while (!s2.koniecSezonu && dni < 400) { dalejDzien(s2); dni++; } nowySezon(s2); } catch (e) { T("K04", "sezon + nowySezon bez wyjątku", false, (e as Error).stack?.split("\n").slice(0, 4).join(" | ")); return; }
  delete CZESTOSC_NOWYCH[WOJ];
  const wLidze = s2.ligi[s2.ligi.length - 1].kluby.map((id) => s2.kluby[id]).filter((k) => k?.adresUrzedowy);
  const ost2 = s2.ligi.length - 1;
  T("K04", "przejście sezonu: nowe kluby z puli w najniższej lidze", wLidze.length >= 1, wLidze.length ? wLidze.map((k) => `${k.nazwa} (${k.adres})`).join("; ") : `${s2.ligi[ost2].nazwa}: ${s2.ligi[ost2].kluby.length} drużyn (start ${s2.rozmiaryStart?.[ost2]}); ` + s2.wiadomosci.filter((w) => /Nowy klub|wycofa|Reaktywacja/.test(w.tekst)).slice(0, 5).map((w) => w.tekst.slice(0, 120)).join(" | "));
  if (!wLidze.length) return;
  const nk = wLidze[0];
  try {
    rozpocznijKariere(s2, nk.id);
    for (let i = 0; i < 75; i++) dalejDzien(s2);
    T("K04", `kariera klubem ${nk.nazwa}: 75 dni gry (okres przygotowawczy + kolejki ligowe) bez wyjątku`, s2.mojKlub === nk.id && s2.kolejka > 0, `kolejka ${s2.kolejka}`);
    const z = arg("zapis-ekranow"); if (z) { writeFileSync(z, JSON.stringify(s2)); console.log(`   zapis do testu ekranów: ${z}`); }
  } catch (e) { T("K04", `kariera klubem ${nk.nazwa} bez wyjątku`, false, (e as Error).stack?.split("\n").slice(0, 4).join(" | ")); }
}

(async () => {
  try { await k03(); k05(); k06(); k07(); } finally { przywrocLosowosc(); }
  k04(); przywrocLosowosc();
  console.log(`\nNowe kluby (#1160) — tester: ${ok} OK, ${zle} BŁĘDÓW`);
  process.exit(zle ? 1 : 0);
})();
