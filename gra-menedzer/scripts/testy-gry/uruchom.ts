// Generator testów gry — przechodzi grę headless na prawdziwym silniku i wyłapuje błędy.
//   npx tsx scripts/testy-gry/uruchom.ts [--sezony N] [--kariery K] [--szybko] [--ziarno Z] [--rownolegle P]
//        [--scenariusz "<kod>[,<kod>…]"] [--wyjscie <katalog>] [--limit-zawieszenia <s>] [--prog-dnia <ms>]
//        [--przegladarka] [--tylko-przegladarka] [--url <adres>] [--dist <katalog builda>] [--html <plik>] [--z-3d] [--zapis <plik.json>]
// Każda kariera to osobny proces (kariera.ts) — zawieszenie wykrywa strażnik (brak pulsu przez --limit-zawieszenia s).
import "./srodowisko";
import { spawn } from "node:child_process";
import os from "node:os";
import path from "node:path";
import fs from "node:fs";
import { scenariusze, kodScenariusza, zKodu, wojewodztwa, type Scenariusz } from "./scenariusze";
import { zapiszRaport, komendaOdtworzenia, type Przebieg } from "./raport";
import type { WynikKariery, Opcje } from "./kariera";

const argv = process.argv.slice(2);
const arg = (n: string, d?: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : d; };
const flaga = (n: string) => argv.includes(`--${n}`);
if (flaga("pomoc") || flaga("help")) { console.log(fs.readFileSync(path.join(__dirname, "README.md"), "utf8")); process.exit(0); }

const szybko = flaga("szybko");
const sezony = Number(arg("sezony", szybko ? "1" : "3"));
const W = wojewodztwa().length;
const ileKarier = Number(arg("kariery", String(szybko ? Math.min(6, W) : W)));
const ziarno = Number(arg("ziarno", String(Date.now() % 100000)));
const rownolegle = Math.max(1, Number(arg("rownolegle", String(Math.max(1, Math.min(os.cpus().length - 1, 6))))));
const limitZawieszenia = Number(arg("limit-zawieszenia", "180")) * 1000;
const wyjscie = path.resolve(arg("wyjscie", process.env.TESTY_GRY_WYJSCIE ?? path.join(os.tmpdir(), "dziewiatka-testy-gry"))!);
const opcje: Opcje = { sezony, szybko, progDniaMs: Number(arg("prog-dnia", "4000")) };
const tylkoPrzegl = flaga("tylko-przegladarka");

const lista: Scenariusz[] = tylkoPrzegl ? [] : arg("scenariusz") ? arg("scenariusz")!.split(",").map((k, i) => zKodu(k.trim(), i)) : scenariusze(ileKarier, ziarno);
const TSX = path.join(__dirname, "..", "..", "node_modules", ".bin", "tsx");
const KARIERA = path.join(__dirname, "kariera.ts");

function uruchomKariere(sc: Scenariusz): Promise<{ wynik?: WynikKariery; awaria?: { opis: string; ostatniPuls?: unknown } }> {
  return new Promise((ok) => {
    const kod = kodScenariusza(sc);
    const p = spawn(TSX, [KARIERA, kod, JSON.stringify(opcje)], { cwd: path.join(__dirname, "..", ".."), env: { ...process.env, NODE_OPTIONS: "--max-old-space-size=3072" } });
    let bufor = "", wynik: WynikKariery | undefined, ostatniPuls: unknown, stderr = "";
    let strażnik = setTimeout(zawieszenie, limitZawieszenia);
    function zawieszenie() { p.kill("SIGKILL"); ok({ awaria: { opis: `zawieszenie: brak postępu przez ${limitZawieszenia / 1000} s (proces zabity)`, ostatniPuls } }); }
    p.stdout.on("data", (d: Buffer) => {
      bufor += d.toString();
      let i: number;
      while ((i = bufor.indexOf("\n")) >= 0) {
        const linia = bufor.slice(0, i); bufor = bufor.slice(i + 1);
        if (!linia.startsWith("@@")) continue;
        try {
          const o = JSON.parse(linia.slice(2));
          if (o.typ === "puls") { ostatniPuls = o; clearTimeout(strażnik); strażnik = setTimeout(zawieszenie, limitZawieszenia); }
          if (o.typ === "wynik") wynik = o.wynik;
        } catch { /* niepełna linia */ }
      }
    });
    p.stderr.on("data", (d: Buffer) => { stderr = (stderr + d.toString()).slice(-4000); });
    p.on("exit", (code, sig) => {
      clearTimeout(strażnik);
      if (wynik) ok({ wynik });
      else if (sig !== "SIGKILL") ok({ awaria: { opis: `proces zakończony bez wyniku (kod ${code}, sygnał ${sig}): ${stderr.trim().split("\n").slice(-12).join("\n")}`, ostatniPuls } });
    });
  });
}

async function main() {
  const t0 = Date.now();
  const przebieg: Przebieg = { start: new Date().toISOString(), czasMs: 0, opcje: { ...opcje, kariery: lista.length, rownolegle }, ziarno, kariery: [], zawieszenia: [] };
  if (lista.length) console.log(`▶ Testy gry: ${lista.length} karier × ${sezony} sez., ${rownolegle} równolegle, ziarno ${ziarno}. Raport: ${wyjscie}`);
  let nast = 0, gotowe = 0;
  const robotnik = async () => {
    while (nast < lista.length) {
      const sc = lista[nast++];
      const r = await uruchomKariere(sc);
      gotowe++;
      if (r.wynik) {
        przebieg.kariery.push(r.wynik);
        const w = r.wynik; const bl = w.problemy.filter((x) => x.waga === "blad"), os_ = w.problemy.filter((x) => x.waga === "ostrzezenie");
        console.log(`[${gotowe}/${lista.length}] ${bl.length ? "❌" : os_.length ? "⚠️ " : "✅"} ${w.opisStartu} — ${w.sezonyRozegrane}/${sezony} sez., ${w.dniRozegrane} dni, błędy ${bl.length}, ostrzeżenia ${os_.length}, dzień śr. ${w.czasy.srDniaMs} ms (max ${w.czasy.maxDniaMs}), zapis ${w.rozmiaryKB.at(-1) ?? "?"} KB${w.przerwana ? ` ⛔ ${w.przerwana}` : ""}`);
        for (const b of bl.slice(0, 4)) console.log(`      ❌ ${b.rodzaj}: ${b.opis.slice(0, 180)}`);
        if (bl.length) console.log(`      ↻ ${komendaOdtworzenia(w.kod, sezony)}`);
      } else {
        przebieg.zawieszenia.push({ kod: kodScenariusza(sc), opis: r.awaria!.opis, ostatniPuls: r.awaria!.ostatniPuls });
        console.log(`[${gotowe}/${lista.length}] 💥 ${sc.woj} poziom ${sc.poziom} (${sc.typ}): ${r.awaria!.opis.slice(0, 300)}\n      ↻ ${komendaOdtworzenia(kodScenariusza(sc), sezony)}`);
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(rownolegle, lista.length) }, robotnik));
  przebieg.kariery.sort((a, b) => a.scenariusz.nr - b.scenariusz.nr);
  if (flaga("przegladarka") || tylkoPrzegl) {
    const { testPrzegladarki } = await import("./przegladarka");
    console.log("▶ Tryb przeglądarkowy (Playwright)…");
    przebieg.przegladarka = await testPrzegladarki({ url: arg("url"), dist: arg("dist"), html: arg("html"), wyjscie, ziarno, z3d: flaga("z-3d"), zapis: arg("zapis") });
    console.log(`   ekranów ${przebieg.przegladarka.ekrany.length}, nieudanych ${przebieg.przegladarka.ekrany.filter((e) => !e.ok).length}, błędów JS ${przebieg.przegladarka.bledy.length}`);
    for (const b of przebieg.przegladarka.bledy.slice(0, 8)) console.log(`      ❌ [${b.ekran}] ${b.tekst.split("\n")[0].slice(0, 200)}`);
  }
  przebieg.czasMs = Date.now() - t0;
  const pliki = zapiszRaport(przebieg, wyjscie);
  const bledow = przebieg.kariery.reduce((a, w) => a + w.problemy.filter((x) => x.waga === "blad").length, 0) + przebieg.zawieszenia.length + (przebieg.przegladarka?.bledy.length ?? 0);
  console.log(`■ Gotowe w ${Math.round(przebieg.czasMs / 1000)} s — błędów: ${bledow}. Raport: ${pliki.html}`);
  process.exitCode = bledow ? 1 : 0;
}
main().catch((e) => { console.error(e); process.exit(2); });
