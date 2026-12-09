// Test regresji: awans z dolnej połowy tabeli klasy B, gdy wyżej są drużyny rezerw bez prawa awansu (błąd zgłoszony przez testy gry,
// kontrola „awanse-spadki”: Sokół Buczkowice z 9. miejsca klasy B Bielsko-Biała, Lechia Mysłowice z 8. miejsca klasy B Katowice).
// Przyczyna: rezerwy nie mogą grać w klasie pierwszego zespołu ani wyżej — prawo awansu i baraży przechodzi na kolejne drużyny
// tabeli (zgodne z regulaminem). Silnik zapisuje takie awanse w rejestrze generatorAwansowSpadkow/awanseSpozaStrefy i wysyła
// graczowi wyjaśnienie; kontrola testów gry odróżnia je od błędu.
//
//   npx tsx scripts/awanse-spoza-strefy/tester.ts [--sezony 3]
//
// Część 1 — regresja: klasa B Bielsko-Biała z trzema zablokowanymi rezerwami na miejscach 2–4 (mini-baraż 2.–5. przesuwa się na
//   miejsca 5–8); szukamy ziarna, w którym baraż wygrywa drużyna z dolnej połowy, i sprawdzamy: wpis w rejestrze (rezerwy),
//   miejsce po pominięciu rezerw w strefie, wiadomość dla gracza, brak błędu kontroli; kontrola negatywna — bez rejestru kontrola
//   MUSI zgłosić błąd (czyli nadal łapie prawdziwe awanse z dolnej połowy).
// Część 2 — kilka sezonów na ścieżkach Śląska (Bielsko-Biała, Katowice) i innych województw z graczem w Ekstraklasie, III lidze
//   i klasie B: kontrola „awanse-spadki” bez błędów.
import "../testy-gry/srodowisko";
import { ustawZiarno, przywrocLosowosc } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra, silaKlubu } from "../../src/engine/swiat";
import { nowySezon, rozpocznijKariere } from "../../src/engine/sezon";
import { AWANSE_SPOZA_STREFY } from "../../src/engine/generatorAwansowSpadkow/awanseSpozaStrefy";
import { INWARIANTY, migawka } from "../testy-gry/inwarianty";
import type { StanGry } from "../../src/engine/types";

const argv = process.argv.slice(2);
const SEZONY = Number(argv[argv.indexOf("--sezony") + 1] || 3) || 3;
const log = console.log;
console.log = () => {}; console.warn = () => {};
const bledy: string[] = [];
const ok = (w: boolean, opis: string) => { if (!w) bledy.push(opis); log(`${w ? "  ✓" : "  ✗"} ${opis}`); };
const inw = INWARIANTY.find((x) => x.id === "awanse-spadki")!;
const kontrola = (s: StanGry, przed: ReturnType<typeof migawka>) => inw.sprawdz({ s, przed, start: { rozmiary: [] }, pamiec: {}, tryb: "kariera" });

/** Ustawia wyniki tak, by tabela ligi miała zadaną kolejność (lepszy zawsze wygrywa 2:0). */
function ustawTabele(s: StanGry, i: number, kolejnosc: string[]) {
  const l = s.ligi[i]; const rank = new Map(kolejnosc.map((id, k) => [id, k]));
  l.wyniki = l.terminarz.map((k) => k.map(([dom, gosc]) => (rank.get(dom)! < rank.get(gosc)! ? { dom, gosc, gd: 2, gg: 0 } : { dom, gosc, gd: 0, gg: 2 })));
}
function tabeleWgSily(s: StanGry, szum: number) {
  s.ligi.forEach((l, i) => { const w = new Map(l.kluby.map((id) => [id, silaKlubu(s, id) + Math.random() * szum])); ustawTabele(s, i, [...l.kluby].sort((a, b) => w.get(b)! - w.get(a)!)); });
}
const koniecSezonu = (s: StanGry) => { s.kolejka = Math.max(...s.ligi.map((l) => l.terminarz.length)); s.koniecSezonu = true; };

// ——— Część 1: regresja (klasa B Bielsko-Biała) ———
log("▶ Część 1: klasa B — śląska (Bielsko-Biała), rezerwy na miejscach 2–4");
const scB = SCIEZKI.find((x) => x.nazwa === "Śląskie — Bielsko-Biała")!;
let znaleziono = false;
for (let ziarno = 1; ziarno <= 40 && !znaleziono; ziarno++) {
  ustawZiarno(ziarno);
  const s = nowaGra("Regresja", scB);
  const iB = s.ligi.length - 1, iA = iB - 1;
  const B = s.ligi[iB].kluby, A = s.ligi[iA].kluby;
  const k = (id: string) => s.kluby[id];
  // rezerwy, których pierwszy zespół gra w klasie A (nie mogą do niej awansować) — pierwsze zespoły w środku tabeli klasy A
  const zablokowane = B.filter((id) => k(id).rezerwaDla && A.includes(k(id).rezerwaDla!));
  const wolne = B.filter((id) => !k(id).rezerwaDla);
  if (zablokowane.length < 3 || wolne.length < 5) { ok(false, `dane klasy B Bielsko-Biała: za mało rezerw/klubów (${zablokowane.length}/${wolne.length})`); break; }
  const gracz = wolne[0];
  rozpocznijKariere(s, gracz);
  tabeleWgSily(s, 30);
  const pierwsze = new Set(zablokowane.map((id) => k(id).rezerwaDla!));
  const tA = [...A].sort((a, b) => Number(pierwsze.has(a)) - Number(pierwsze.has(b)));
  const srodek = Math.floor(A.length / 2) - 1;
  const bezP = tA.filter((id) => !pierwsze.has(id));
  ustawTabele(s, iA, [...bezP.slice(0, srodek), ...tA.filter((id) => pierwsze.has(id)), ...bezP.slice(srodek)]);
  const reszta = B.filter((id) => id !== gracz && !zablokowane.slice(0, 3).includes(id));
  const kolej = [gracz, ...zablokowane.slice(0, 3), ...reszta.filter((id) => !k(id).rezerwaDla), ...reszta.filter((id) => k(id).rezerwaDla)];
  ustawTabele(s, iB, kolej);
  koniecSezonu(s);
  const przed = migawka(s);
  const tabB = przed.ligi[iB].tabela;
  nowySezon(s);
  const awans = tabB.filter((id) => k(id).poziom === iB);
  const zDolnej = awans.filter((id) => tabB.indexOf(id) + 1 > Math.ceil(tabB.length / 2));
  if (!zDolnej.length) continue;
  znaleziono = true;
  const id = zDolnej[0], p = tabB.indexOf(id) + 1;
  log(`  ziarno ${ziarno}: awans ${awans.map((x) => `${k(x).nazwa} (${tabB.indexOf(x) + 1}.)`).join(", ")}`);
  const wpis = AWANSE_SPOZA_STREFY.wpisy.find((w) => w.id === id);
  ok(!!wpis && wpis.powod === "rezerwy", `rejestr: ${k(id).nazwa} z ${p}. miejsca — przyczyna „rezerwy” (${wpis?.powod ?? "brak wpisu"})`);
  ok(!!wpis && wpis.pominieteRezerwy.length === 3 && p - wpis.pominieteRezerwy.length <= 5, `po pominięciu rezerw miejsce ${p - (wpis?.pominieteRezerwy.length ?? 0)} ≤ 5 (mistrz + mini-baraż 2.–5.)`);
  // audyt r7: nowySezon potrafi dodać > 60 wiadomości (skrzynka trzyma 60 najnowszych) — wiadomość mogła wypaść ze skrzynki;
  // treść wysłana graczowi zostaje w rejestrze (wpis.wyjasnienie)
  const wiad = s.wiadomosci.find((w) => w.tekst.includes(k(id).nazwa) && w.tekst.includes("rezerw")) ?? (wpis?.wyjasnienie && wpis.wyjasnienie !== "silnik" ? { tekst: wpis.wyjasnienie } : undefined);
  ok(!!wiad, `wiadomość dla gracza: ${wiad?.tekst.slice(0, 220) ?? "brak"}`);
  ok(!!wiad && !/§|art\.|uchwał|IX\/140|https?:/.test(wiad.tekst), "wiadomość bez źródeł i numerów przepisów");
  const wyn = kontrola(s, przed).filter((x) => !x.startsWith("[ostrzeżenie]"));
  ok(wyn.length === 0, `kontrola „awanse-spadki” bez błędów${wyn.length ? `: ${wyn.join(" | ")}` : ""}`);
  const zapas = AWANSE_SPOZA_STREFY.wpisy.splice(0);
  const neg = kontrola(s, przed);
  AWANSE_SPOZA_STREFY.wpisy.push(...zapas);
  ok(neg.some((x) => x.startsWith("AWANS z dolnej połowy")), "kontrola negatywna: bez rejestru awans z dolnej połowy jest zgłaszany jako błąd");
}
ok(znaleziono, "znaleziono przypadek awansu z dolnej połowy (baraż wygrany przez drużynę z miejsc 7–8)");
przywrocLosowosc();

// ——— Część 2: kilka sezonów (Ekstraklasa, III liga, klasa B) ———
log(`▶ Część 2: ${SEZONY} sezony, gracz w Ekstraklasie / III lidze / klasie B`);
const sciezki = ["Śląskie — Bielsko-Biała", "Śląskie — Katowice"].map((n) => SCIEZKI.find((x) => x.nazwa === n)!)
  .concat(SCIEZKI.filter((x) => /Małopolska|Dolnośląskie|Podkarpackie/.test(x.nazwa)).slice(0, 2));
const poziomy: [string, (s: StanGry) => number][] = [["Ekstraklasa", () => 0], ["III liga", () => 3], ["klasa B", (s) => s.ligi.length - 1]];
let przejsc = 0, spozaStrefy = 0;
const powody: Record<string, number> = {};
for (const [n, sc] of sciezki.entries()) {
  const [nazwaP, poz] = poziomy[n % poziomy.length];
  ustawZiarno(1000 + n);
  const s = nowaGra("Regresja", sc);
  rozpocznijKariere(s, s.ligi[poz(s)].kluby[0]);
  for (let se = 0; se < SEZONY; se++) {
    tabeleWgSily(s, 40);
    koniecSezonu(s);
    const przed = migawka(s);
    nowySezon(s);
    przejsc++;
    for (const w of AWANSE_SPOZA_STREFY.wpisy) { spozaStrefy++; powody[w.powod] = (powody[w.powod] ?? 0) + 1; }
    const wyn = kontrola(s, przed).filter((x) => !x.startsWith("[ostrzeżenie]"));
    ok(wyn.length === 0, `${sc.nazwa} (gracz: ${nazwaP}), sezon ${przed.sezon}/${przed.sezon + 1}: kontrola bez błędów${wyn.length ? ` — ${wyn.slice(0, 3).join(" | ")}` : ""}`);
  }
}
log(`  przejść sezonu: ${przejsc}, awansów spoza strefy zgodnych z regulaminem: ${spozaStrefy} (${Object.entries(powody).map(([k, v]) => `${k} ${v}`).join(", ") || "—"})`);
przywrocLosowosc();
log(bledy.length ? `\n❌ Błędy: ${bledy.length}` : "\n✅ Błędy: 0");
process.exit(bledy.length ? 1 : 0);
