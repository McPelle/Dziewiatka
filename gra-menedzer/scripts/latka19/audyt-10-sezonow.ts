// Sesja 7 (24.12): audyt unikalności osób po 10 sezonach PRAWDZIWYCH dni gry (duplikaty rodzą się w ciągu sezonu, nie tylko
// na przełomie). Nowa gra, ziarno 4242, ścieżka krakow-i; dwie kariery: menedżer i zawodnik (kreator 2.0).
//   npx tsx scripts/latka19/audyt-10-sezonow.ts [--kariera menedzer|zawodnik|przejecie] [--sezony 10]
// „przejecie” — szybki przypadek: przejęcie klubu z innej ligi w 3. dniu gry (prezes, ludzie świata i życie nowego klubu).
// Bez --kariera: obie kariery, każda w osobnym procesie (świeże moduły silnika), równolegle.
// Po każdym przełomie: duplikatyOsob (liczba, przykłady, gdzie), powtórzenia DNA; z każdego imiennika obie osoby (gdzie, id,
// kiedy pierwszy raz widziana w świecie — dzień gry). Wynik: 0 imienników wśród osób generowanych i 0 powtórzeń DNA.
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { spawn } from "node:child_process";
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import { rozpocznijKariere, przejmijKlub, wolneKlubyDlaZwolnionego } from "../../src/engine/sezon";
import { performance } from "node:perf_hooks";
import { dalejDzien } from "../../src/engine/dzien";
import { duplikatyOsob } from "../../src/engine/osobyGenerowane/unikalnosc";
import { zbierz, klucz, type Wpis } from "../../src/engine/osobyGenerowane/indeks";
import { wczytajDaneGry } from "../../src/ui/zapis";
import { wlascicielKlubu } from "../../src/engine/generatorFinansow";
import type { StanGry } from "../../src/engine/types";

const arg = (n: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : undefined; };
// 10 sezonów dni gry: kilkanaście–kilkadziesiąt minut na karierę (limit 40 min — wtedy --sezony 6)
const SEZ = Number(arg("--sezony")) || 10;
const KARIERA = arg("--kariera");
const log = console.log; const cisza = <T>(f: () => T) => { console.log = () => {}; try { return f(); } finally { console.log = log; } };

if (!KARIERA) {
  // obie kariery równolegle, każda w swoim procesie
  let zle = 0;
  const uruchom = (k: string) => new Promise<void>((ok) => {
    const p = spawn("npx", ["tsx", __filename, "--kariera", k, "--sezony", String(SEZ)], { stdio: ["ignore", "pipe", "inherit"] });
    p.stdout.on("data", (b: Buffer) => process.stdout.write(b.toString().split("\n").map((l) => (l ? `[${k}] ${l}` : l)).join("\n")));
    p.on("close", (c) => { if (c) zle++; ok(); });
  });
  Promise.all([uruchom("menedzer"), uruchom("zawodnik"), uruchom("przejecie")]).then(() => { console.log(zle ? `BŁĄD — kariery z duplikatami: ${zle}` : "OK — audyt 10 sezonów: każda osoba unikalna"); if (zle) process.exitCode = 1; });
} else {
  (async () => {
    await wczytajDaneGry();
    const sc = SCIEZKI.find((x) => x.id === "krakow-i")!;
    let zwolnien = 0; let s: StanGry; let dzien: (st: StanGry) => void; let przelom: (st: StanGry) => void;
    if (KARIERA === "przejecie") {
      // szybki przypadek przejęcia klubu (jak po zwolnieniu / ofercie): klub właściciela-inwestora z innej ligi, bez obsadzonych
      // ludzi świata — prezes, ludzie świata i życie nowego klubu rodzą się w tej chwili (sesja 7: imiennicy stewarda i ultrasa)
      s = cisza(() => { ustawZiarno(4242); const m = nowaGra("Trener Audytu", sc) as StanGry; rozpocznijKariere(m, m.ligi[2].kluby[0]); for (let i = 0; i < 3; i++) dalejDzien(m); return m; });
      const L = (s as unknown as { ludzieSwiata?: { zakresy?: Record<string, number> } }).ludzieSwiata?.zakresy ?? {};
      const cel = Object.values(s.kluby).find((k) => k.id !== s.mojKlub && wlascicielKlubu(k) === "inwestor" && L[`k:${k.id}`] == null && !k.rezerwaDla && !k.pozaPiramida && !k.pozaLiga);
      dzien = (st) => { dalejDzien(st); }; przelom = (st) => { dalejDzien(st); };
      if (cel) { cisza(() => przejmijKlub(s, cel.id)); log(`przejęcie klubu ${cel.nazwa} (${cel.id}, poziom ${cel.poziom})`); }
    } else if (KARIERA === "zawodnik") {
      const kz = await import("../../src/engine/karieraZawodnika");
      s = cisza(() => {
        ustawZiarno(4242); const s0 = kz.swiatDlaKreatora(sc.id); const kl = kz.klubyStartowe(s0, "amator")[0];
        return kz.stworzKariereZawodnika(s0, { imie: "Jan", nazwisko: "Audytowy", dataUr: `01.03.${s0.sezon - 18}`, pozS: "SP", noga: "prawa", wzrost: 180, start: "amator", klubId: kl.klubId });
      });
      dzien = (st) => { kz.dalejDzienZawodnika(st); };
      przelom = (st) => { st.koniecSezonu = true; kz.dalejDzienZawodnika(st); };
    } else {
      // jak interfejs (NowaGra.tsx): świat → start kariery w wybranym klubie (rozpocznijKariere: kadry rywali, akademia, sędziowie…)
      s = cisza(() => { ustawZiarno(4242); const m = nowaGra("Trener Audytu", sc) as StanGry; rozpocznijKariere(m, m.ligi[2].kluby[0]); return m; });
      // zwolnienie trenera: jak gracz — przejmuje pierwszy wolny klub (nowa kadra, sztab, akademia; dalej ta sama kariera)
      dzien = (st) => { dalejDzien(st); if (st.zwolniony) { const w = wolneKlubyDlaZwolnionego(st); if (w.length) { przejmijKlub(st, w[0]); zwolnien++; } } };
      przelom = (st) => { dalejDzien(st); }; // przełom jak w interfejsie: „Dalej” po ostatniej kolejce (przelomSezonuMenedzera)
    }
    // pierwsze pojawienie się osoby (tożsamość z indeksu: DNA albo miejsce w stanie) — „kiedy powstała”
    const narodziny = new Map<string, string>(); let chwila = "start";
    // historia imion tożsamości (ta sama osoba — to samo DNA — pod innym imieniem: zmiana imienia istniejącej osoby)
    const imiona = new Map<string, string>(), historia = new Map<string, string[]>();
    const opis = (w: Wpis) => { const o = w.o as { id?: string; funkcja?: string; rola?: string; dna?: number };
      return `${w.gdzie}${o.funkcja ? `/${o.funkcja}` : o.rola ? `/${o.rola}` : ""} id=${o.id ?? w.id} dna=${typeof o.dna === "number" ? o.dna >>> 0 : "—"} (od: ${narodziny.get(w.id) ?? "?"}${historia.get(w.id) ? `; imię: ${historia.get(w.id)!.slice(-3).join("; ")}` : ""})`; };
    const realny = (w: Wpis) => (w.o as { realny?: boolean }).realny === true;
    const pary = new Map<string, string>(); // klucz pary → kiedy wykryta pierwszy raz
    const przegladaj = () => {
      const wpisy = zbierz(s as unknown as Record<string, unknown>, Infinity);
      const po = new Map<string, Wpis[]>();
      for (const w of wpisy) { if (!narodziny.has(w.id)) narodziny.set(w.id, chwila);
        if (w.id.startsWith("d:")) { const n = klucz(w.o), b = imiona.get(w.id); if (b === undefined) imiona.set(w.id, n); else if (b !== n && !(historia.get(w.id) ?? []).includes(`${chwila}: ${b} → ${n}`)) { const h = historia.get(w.id) ?? []; h.push(`${chwila}: ${b} → ${n}`); historia.set(w.id, h); imiona.set(w.id, n); } } const k = klucz(w.o); const g = po.get(k); if (g) { if (!g.some((x) => x.id === w.id)) g.push(w); } else po.set(k, [w]); }
      const dup: { k: string; g: Wpis[] }[] = [];
      for (const [k, g] of po) if (g.length > 1 && !g.every(realny)) { dup.push({ k, g }); const kl = `${k}|${g.map((x) => x.id).sort().join("|")}`; if (!pary.has(kl)) pary.set(kl, chwila); }
      return dup;
    };
    przegladaj();
    let suma = 0, sumaDna = 0, dniMax = 0, srodek = 0, wypisane = 0; const t0 = performance.now(); let sezonow = 0;
    const raport = (t: string) => {
      const d = duplikatyOsob(s); const dup = przegladaj();
      log(`${t} (sezon ${s.sezon}, ${Math.round((performance.now() - t0) / 60000)} min): osób ${d.osob}, imienników ${d.duplikaty}, powtórzeń DNA ${d.dnaDuplikaty}${d.przyklady.length ? ` — np. ${d.przyklady.join(", ")}` : ""}`);
      for (const { k, g } of dup.slice(0, 12)) log(`   ${k} [wykryto: ${pary.get(`${k}|${g.map((x) => x.id).sort().join("|")}`)}]: ${g.map(opis).join("  ↔  ")}`);
      if (dup.length > 12) log(`   … i ${dup.length - 12} więcej`);
      return d;
    };
    if (KARIERA === "przejecie") { const d0 = raport("po przejęciu klubu"); for (let i = 0; i < 5; i++) cisza(() => dzien(s)); const d1 = raport("po 5 dniach w nowym klubie");
      const zle = d0.duplikaty + d0.dnaDuplikaty + d1.duplikaty + d1.dnaDuplikaty; log(zle ? "BŁĄD — duplikaty osób" : "OK — każda osoba unikalna"); process.exitCode = zle ? 1 : 0; return; }
    { const d0 = raport("start (po utworzeniu kariery, przed 1. dniem)"); suma = d0.duplikaty; sumaDna = d0.dnaDuplikaty; }
    try {
      for (let p = 1; p <= SEZ; p++) {
        let i = 0;
        for (; i < 520 && !s.koniecSezonu; i++) { chwila = `S${s.sezon} d${i}`; cisza(() => dzien(s)); if (i % 7 === 0) { const dup = przegladaj(); srodek = Math.max(srodek, dup.length);
          // imiennicy widoczni w trakcie sezonu (po zakończonym dniu — tak, jak ogląda ich gracz)
          for (const { k, g } of dup) { const kl = `${k}|${g.map((x) => x.id).sort().join("|")}`; if (pary.get(kl) === chwila && wypisane++ < 30) log(`   w sezonie ${chwila}: ${k}: ${g.map(opis).join("  ↔  ")}`); } } }
        dniMax = Math.max(dniMax, i);
        chwila = `przełom ${p}`; cisza(() => przelom(s));
        for (let j = 0; j < 3; j++) { chwila = `S${s.sezon} po przełomie d${j}`; cisza(() => dzien(s)); }
        const d = raport(`przełom ${p} po ${i} dniach`); sezonow = p;
        suma = Math.max(suma, d.duplikaty); sumaDna = Math.max(sumaDna, d.dnaDuplikaty);
      }
    } catch (e) { log(`PRZERWANE: ${(e as Error).stack?.split("\n").slice(0, 4).join(" | ")}`); suma = Math.max(suma, 1); }
    log(`${KARIERA}: ${sezonow}/${SEZ} sezonów (do ${dniMax} dni w sezonie), ${Math.round((performance.now() - t0) / 60000)} min — największa liczba imienników po przełomie: ${suma}, powtórzeń DNA: ${sumaDna}; w trakcie sezonu (co 7 dni) najwięcej: ${srodek}${zwolnien ? `; zwolnienia trenera (przejęty nowy klub): ${zwolnien}` : ""}`);
    suma = Math.max(suma, srodek);
    log(suma + sumaDna ? "BŁĄD — duplikaty osób" : "OK — każda osoba unikalna");
    process.exitCode = suma + sumaDna ? 1 : 0;
  })();
}
