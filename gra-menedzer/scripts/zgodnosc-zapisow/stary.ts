// Krok 1 kontroli zgodności zapisów: tworzy zapis kariery na STAREJ wersji gry (kod z worktree wydanej wersji).
//   npx tsx scripts/zgodnosc-zapisow/stary.ts --kod <worktree>/gra-menedzer --szczebel III --dni 90 --ziarno 2026 --wyj <katalog>
// Uruchamiany przez uruchom.ts (proces potomny, cwd = katalog starej gry). Wszystkie moduły gry są importowane dynamicznie
// z katalogu --kod, więc zapis powstaje dokładnie tym silnikiem, który ma gracz w wydanej wersji (gh-pages).
// Wynik: <wyj>/<id>.json (tekst zapisu jak autozapis gry: JSON.stringify(stan)) i <id>.meta.json (migawka do porównania).
import fs from "node:fs";
import path from "node:path";

type Arg = Record<string, string>;
const arg: Arg = {};
for (let i = 2; i < process.argv.length; i++) { const a = process.argv[i]; if (a.startsWith("--")) arg[a.slice(2)] = process.argv[i + 1] ?? ""; }
const KOD = path.resolve(arg.kod ?? ".");
const SZCZEBEL = arg.szczebel ?? "III";
const DNI = arg.dni ?? "60";            // liczba dni albo „koniec” (do końca sezonu — wczytanie w nowym kodzie zaczyna od przejścia sezonu)
const ZIARNO = Number(arg.ziarno ?? 2026) >>> 0;
const WYJ = path.resolve(arg.wyj ?? ".");
const ID = arg.id ?? `${SZCZEBEL}-${DNI}-${ZIARNO}`;

/** Wzorce nazw lig dla szczebli (nazwy z danych gry — także z nazwami sponsorów). */
export const SZCZEBLE: Record<string, RegExp> = {
  E: /Ekstraklasa/i,
  "1L": /(^|\s)1\. Liga/i,
  "2L": /(^|\s)2\. Liga/i,
  III: /3\. Liga|III liga/i,
  IV: /IV liga|4\. Liga/i,
  okr: /okręgow|V liga|5\. Liga/i,
  A: /Klasa A/i,
  B: /Klasa B/i,
  C: /Klasa C/i,
};

const imp = async <T = Record<string, unknown>>(p: string): Promise<T> => (await import(path.join(KOD, p))) as T;

async function main() {
  const t0 = Date.now();
  const srod = await imp<{ ustawZiarno: (z: number) => void; przywrocLosowosc: () => void }>("scripts/testy-gry/srodowisko.ts"); // MUSI być pierwsze (zaślepki react-native)
  const { SCIEZKI } = await imp<{ SCIEZKI: { id: string }[] }>("src/data/sciezki.ts");
  const { nowaGra } = await imp<{ nowaGra: (n: string, sc: unknown) => any }>("src/engine/swiat.ts");
  const { dalejDzien } = await imp<{ dalejDzien: (s: any) => void }>("src/engine/dzien.ts");
  const { startKariery } = await imp<{ startKariery: (sc: unknown) => any }>("scripts/testy-gry/kariera.ts");
  const { Bot } = await imp<{ Bot: new (z: number) => { dzien: (s: any) => void; bledy: { akcja: string; komunikat: string }[] } }>("scripts/testy-gry/bot.ts");
  const { migawka } = await imp<{ migawka: (s: any) => any }>("scripts/testy-gry/inwarianty.ts");
  const konsola: string[] = [];
  const stary = { warn: console.warn, error: console.error, log: console.log };
  console.warn = (...a: unknown[]) => { if (konsola.length < 30) konsola.push("warn: " + a.map(String).join(" ").slice(0, 300)); };
  console.error = (...a: unknown[]) => { if (konsola.length < 30) konsola.push("error: " + a.map(String).join(" ").slice(0, 300)); };
  console.log = (...a: unknown[]) => process.stderr.write(a.join(" ") + "\n");

  // ścieżka, w której jest dany szczebel (od ścieżki wskazanej ziarnem)
  const re = SZCZEBLE[SZCZEBEL]; if (!re) throw new Error(`Nieznany szczebel ${SZCZEBEL} (znane: ${Object.keys(SZCZEBLE).join(", ")})`);
  let sciezka = "", poziom = 0;
  for (let i = 0; i < SCIEZKI.length && !sciezka; i++) {
    const sc = SCIEZKI[(ZIARNO + i * 7) % SCIEZKI.length];
    srod.ustawZiarno(ZIARNO);
    const sonda = nowaGra("Sonda", sc);
    const idx = (sonda.ligi as { nazwa: string }[]).findIndex((l) => re.test(l.nazwa));
    if (idx >= 0) { sciezka = sc.id; poziom = idx + 1; }
  }
  if (!sciezka) throw new Error(`Żadna ścieżka nie ma szczebla ${SZCZEBEL}`);
  const s = startKariery({ nr: 0, ziarno: ZIARNO, woj: "", sciezkaId: sciezka, poziom, typ: "istniejacy", tryb: "kariera", klubIdx: ZIARNO % 7 });
  srod.ustawZiarno(ZIARNO);
  const bot = new Bot(ZIARNO);
  const bledy: string[] = [];
  let dni = 0;
  const limit = DNI === "koniec" ? 600 : Number(DNI);
  while (dni < limit && !s.koniecSezonu) {
    bot.dzien(s);
    for (const b of bot.bledy.splice(0)) bledy.push(`bot ${b.akcja}: ${b.komunikat}`);
    try { dalejDzien(s); } catch (e) { bledy.push(`dalejDzien: ${(e as Error).message}`); s.dzien = Math.min(6, (s.dzien ?? 0) + 1); }
    dni++;
  }
  srod.przywrocLosowosc();
  const tekst = JSON.stringify(s);
  const m = migawka(s);
  const k = s.kluby[s.mojKlub];
  const mojaLiga = s.ligi[k.poziom - 1];
  const mojeMecze = (mojaLiga?.wyniki ?? []).flat().filter((w: any) => w && (w.dom === s.mojKlub || w.gosc === s.mojKlub)).length;
  const meta = {
    id: ID, szczebel: SZCZEBEL, ziarno: ZIARNO, dniStare: dni, kod: KOD,
    klub: k.nazwa, klubId: s.mojKlub, liga: mojaLiga?.nazwa, sciezka: s.sciezka, trener: s.trener,
    sezon: s.sezon, kolejka: s.kolejka, dzien: s.dzien ?? 0, licznikDni: s.licznikDni ?? 0, koniecSezonu: !!s.koniecSezonu, okres: s.okres?.rodzaj ?? null,
    kasa: k.kasa, kadra: k.zawodnicy.length, mojeMecze, wiadomosci: s.wiadomosci?.length ?? 0, historia: s.historia?.length ?? 0,
    rozmiarKB: Math.round(tekst.length / 1024), bledy: bledy.slice(0, 20), konsola, czasMs: Date.now() - t0,
    // migawka starego silnika (Set → tablica) — nowy kod porównuje z nią stan po wczytaniu (inwariant „zapis-wczytanie”)
    migawka: { ...m, kluby: [...m.kluby] },
  };
  fs.mkdirSync(WYJ, { recursive: true });
  fs.writeFileSync(path.join(WYJ, `${ID}.json`), tekst);
  fs.writeFileSync(path.join(WYJ, `${ID}.meta.json`), JSON.stringify(meta));
  Object.assign(console, stary);
  process.stdout.write("@@" + JSON.stringify({ ...meta, migawka: undefined }) + "\n");
}

main().catch((e) => { process.stdout.write("@@" + JSON.stringify({ id: ID, blad: String((e as Error)?.stack ?? e).slice(0, 1500) }) + "\n"); process.exit(1); });
