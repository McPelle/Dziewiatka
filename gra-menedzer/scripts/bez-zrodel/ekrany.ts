// TEST EKRANÓW „BEZ ŹRÓDEŁ” — Playwright (Chromium) przechodzi główne ekrany gry i sprawdza TEKST STRONY pod kątem
// zakazanych wzorców (scripts/bez-zrodel/wzorce.ts: URL-e, nazwy serwisów, „źródło”, „infobox”, „potwierdzone”,
// kody techniczne, przypisy „art. 26.02” / „§ 13 ust. 1” / „uchwała IX/140”).
//   npx tsx scripts/bez-zrodel/ekrany.ts --url http://localhost:PORT/ [--wyjscie katalog] [--dni N] [--pelny]
// Tryb SZYBKI (domyślny, kilka minut): 4 dni gry, jedno przejście zakładek i „Więcej”, mniej kliknięć w każdym ekranie.
// Tryb PEŁNY (--pelny, ok. 25–30 min): 12 dni, w każdym ekranie do 14–30 kliknięć, drugie przejście wszystkiego po dniach gry.
// Trasa: menu → Nowa kariera → Ekstraklasa → klub → zakładki (Klub, Skład, Tabela, Mecze, Transfery, Więcej) → każda pozycja
// „Więcej” (puchary, europejskie puchary, reprezentacje, stroje, akademia, sztab, życie klubu, encyklopedia…) i w każdej
// klikane zakładki/wiersze (krótkie przyciski, bez akcji zmieniających grę) → kilkanaście dni „Dalej” → wiadomości i
// zakładki jeszcze raz. Ekran licencji („Licencje i autorzy zdjęć” — atrybucja wymagana przez CC BY-SA/ODbL) pomijany.
// Kod wyjścia 0 = zero trafień i brak błędów strony.
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { WYJATKI, WZORCE } from "./wzorce";

const arg = (n: string, d?: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const URL_GRY = arg("--url");
const WY = path.resolve(arg("--wyjscie", "/tmp/bez-zrodel-ekrany")!);
const PELNY = process.argv.includes("--pelny");
const DNI = +(arg("--dni", PELNY ? "12" : "4")!);
if (!URL_GRY) { console.error("Użycie: npx tsx scripts/bez-zrodel/ekrany.ts --url http://localhost:PORT/"); process.exit(2); }
fs.mkdirSync(WY, { recursive: true });

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function playwright(): any {
  const req = createRequire(__filename);
  try { return req("playwright"); } catch { /* globalny */ }
  return req(path.join(execSync("npm root -g").toString().trim(), "playwright"));
}

/** Zakazane fragmenty w tekście strony (z wyjątkami gry: plotki, nazwy własne, finanse). */
function trafienia(tekst: string): { rodzaj: string; linia: string }[] {
  const out: { rodzaj: string; linia: string }[] = [];
  for (let linia of tekst.split(/\n+/)) {
    for (const [, re] of WYJATKI) linia = linia.replace(new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g"), " ");
    for (const [rodzaj, re] of WZORCE) if (re.test(linia)) { out.push({ rodzaj, linia: linia.trim().slice(0, 200) }); break; }
  }
  return out;
}

// Przyciski, których test NIE klika (zmieniają stan gry, zamykają, kupują, wychodzą).
const NIE_KLIKAJ = /^(Zamknij|‹|✕|Wstecz|Wróć|Menu|Dalej|Rozegraj|Sprzedaj|Zwolnij|Kup|Usuń|Zapisz|Podpisz|Wycofaj|Zatrudnij|Odrzuć|Akceptuj|Przyjmij|Negocjuj|Nowa|Wczytaj|Kontynuuj|Licencje|Muzyka|Sklep|Graj|Start|Wyślij|Zgłoś|Zmień|Przedłuż|Rozwiąż|Wypożycz|Zaproponuj|Oferta|Zaakceptuj|Tak|Nie|Anuluj|Resetuj|Pomiń|Obejrzyj|Trenuj|Zbuduj|Rozbuduj)/i;

(async () => {
  const { chromium } = playwright();
  const b = await chromium.launch({ headless: true, args: ["--disable-dev-shm-usage"] });
  const ctx = await b.newContext({ viewport: { width: 414, height: 860 }, locale: "pl-PL", serviceWorkers: "block" });
  await ctx.addInitScript(() => { try { localStorage.setItem("dz_3d", "0"); } catch { /* */ } }); // 3D wyłączone (SwiftShader bywa niestabilny), tekst ten sam
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let p: any;
  const bledy: string[] = [];
  const nowaStrona = async () => {
    p = await ctx.newPage();
    p.on("pageerror", (e: Error) => bledy.push(e.message)); p.on("dialog", (d: { accept(): Promise<void> }) => d.accept().catch(() => {}));
  };
  await nowaStrona();
  const zapisz = () => fs.writeFileSync(path.join(WY, "ekrany.json"), JSON.stringify({ odwiedzone, wyniki, bledy, pominiete }, null, 1));
  const wyniki: { ekran: string; rodzaj: string; linia: string }[] = []; const odwiedzone: string[] = [];
  const widziane = new Set<string>();
  const pominiete: string[] = []; // pozycje „Więcej”, do których test nie dotarł (pokrycie — cisza ≠ sukces)
  const skanuj = async (ekran: string) => {
    const t: string = await p.evaluate(() => document.body.innerText).catch(() => "");
    odwiedzone.push(ekran);
    for (const x of trafienia(t)) { const k = x.rodzaj + "|" + x.linia; if (widziane.has(k)) continue; widziane.add(k); wyniki.push({ ekran, ...x }); console.log(`  ✗ [${x.rodzaj}] ${ekran}: ${x.linia}`); }
    zapisz();
  };
  const zamknijNakladki = async () => {
    for (let i = 0; i < 4; i++) {
      const konf = p.getByText(/^Odmów dalszych odpowiedzi/).first();
      if (await konf.isVisible().catch(() => false)) { await konf.click({ timeout: 2000 }).catch(() => {}); await p.waitForTimeout(300); continue; }
      const n = p.getByText(/^(Pomiń samouczek|Rozumiem|OK)$/).last();
      if (!(await n.isVisible().catch(() => false))) return;
      await n.click({ timeout: 2000 }).catch(() => {}); await p.waitForTimeout(300);
    }
  };
  const zamknijModal = async () => {
    for (let i = 0; i < 3; i++) {
      await p.keyboard.press("Escape").catch(() => {});
      const z = p.getByText(/^(Zamknij|✕|‹ Wstecz|Wróć|‹ Menu)$/).last();
      if (await z.isVisible().catch(() => false)) { await z.click({ timeout: 2000 }).catch(() => {}); await p.waitForTimeout(250); } else return;
    }
  };
  const zakladka = async (z: string) => { await zamknijNakladki(); const l = p.getByText(new RegExp(`^${z}$`)).last(); await l.click({ timeout: 8000 }).catch(() => {}); await p.waitForTimeout(500); };
  /** Klika krótkie przyciski/zakładki bieżącego widoku (bez akcji z NIE_KLIKAJ) i skanuje po każdym kliknięciu. */
  const przeklikaj = async (ekran: string, ile = 18) => {
    const kandydaci: string[] = await p.evaluate(() => {
      const out: string[] = [];
      for (const el of Array.from(document.querySelectorAll('[tabindex="0"], [role="button"], [role="tab"]'))) {
        const t = (el as HTMLElement).innerText?.trim() ?? "";
        const r = (el as HTMLElement).getBoundingClientRect();
        if (t && t.length <= 34 && !t.includes("\n") && r.width > 0 && r.height > 0) out.push(t);
      }
      return [...new Set(out)];
    }).catch(() => []);
    let n = 0;
    for (const t of kandydaci) {
      if (n >= ile || !/[\p{L}\d]/u.test(t) || NIE_KLIKAJ.test(t.replace(/^[^\p{L}‹✕]+/u, ""))) continue; // same symbole (⟲, ＋) = akcje, nie zakładki
      const el = p.getByText(t, { exact: true }).first();
      if (!(await el.isVisible().catch(() => false))) continue;
      await el.click({ timeout: 2500 }).catch(() => {}); await p.waitForTimeout(450); n++;
      await skanuj(`${ekran} › ${t}`);
    }
  };

  await p.goto(URL_GRY, { timeout: 120000 });
  await p.getByText("Nowa kariera").first().waitFor({ timeout: 120000 });
  await skanuj("menu");
  await p.getByText("Nowa kariera").first().click(); await p.waitForTimeout(800); await skanuj("nowa kariera");
  await p.getByText(/Ekstraklasa/).first().click().catch(() => {}); await p.waitForTimeout(1000); await skanuj("wybór klubu");
  await p.getByText("Wybierz ›").nth(2).click({ timeout: 30000 }); await p.getByText(/^Skład$/).first().waitFor({ timeout: 60000 });
  await zamknijNakladki();

  /** Po awarii karty (np. brak pamięci przy ciężkim ekranie): nowa karta, gra z autozapisu („Kontynuuj”). */
  const wznow = async (etap: string) => {
    await p.close().catch(() => {}); await nowaStrona();
    await p.goto(URL_GRY, { timeout: 120000 });
    await p.getByText(/^(Kontynuuj|Wczytaj)/).first().click({ timeout: 60000 }).catch(() => {});
    await p.getByText(/^Skład$/).first().waitFor({ timeout: 60000 }).catch(() => {});
    await zamknijNakladki(); console.log(`  (wznowiono kartę: ${etap})`);
  };
  const zakladki = async (etap: string) => {
    for (const z of ["Klub", "Skład", "Tabela", "Mecze", "Transfery"]) { await zakladka(z); await skanuj(`${etap}: ${z}`); await przeklikaj(`${etap}: ${z}`, PELNY ? 10 : 4); await zamknijModal(); await zakladka(z); }
  };
  await zakladki("start");
  const POZYCJE = ["Puchar", "Reprezentacje", "Stroje", "Akademia", "Sztab", "Trening", "Finanse", "Życie klubu", "Sponsorzy", "Historia transferów",
    "Dziennik kariery", "Muzeum klubu", "Mój klub", "Kariera trenera", "Wszystkie ligi", "Encyklopedia", "Album kart", "Zdjęcia drużyny"];
  const wiecej = async (etap: string) => {
    for (const poz of POZYCJE) {
      if (p.isClosed()) await wznow(etap);
      try {
      await zakladka("Więcej");
      let el = p.getByText(poz, { exact: true }).first();
      if (!(await el.isVisible().catch(() => false))) { // utknęliśmy w podekranie (np. edytor stroju) — zamknij, a w ostateczności wznów kartę
        await zamknijModal(); await zakladka("Więcej"); el = p.getByText(poz, { exact: true }).first();
        if (!(await el.isVisible().catch(() => false))) { await wznow(etap); await zakladka("Więcej"); el = p.getByText(poz, { exact: true }).first(); }
        if (!(await el.isVisible().catch(() => false))) { pominiete.push(`${etap}: ${poz}`); console.log(`  ! nie znaleziono pozycji „${poz}” (${etap})`); continue; }
      }
      await el.click({ timeout: 4000 }).catch(() => {}); await p.waitForTimeout(1200);
      await skanuj(`${etap}: Więcej › ${poz}`);
      const duze = poz === "Reprezentacje" || poz === "Puchar" || poz === "Encyklopedia";
      await przeklikaj(`${etap}: Więcej › ${poz}`, PELNY ? (duze ? 30 : 14) : (duze ? 16 : 5));
      await zamknijModal();
      } catch (e) { bledy.push(`${etap}: ${poz}: ${(e as Error).message.split("\n")[0]}`); console.log(`  ! ${etap}: ${poz}: ${(e as Error).message.split("\n")[0]}`); await wznow(etap); }
    }
  };
  await wiecej("start");
  // kilkanaście dni gry → wiadomości, mecze, raporty
  await zakladka("Klub");
  for (let i = 0; i < DNI; i++) {
    await zamknijNakladki();
    const d = p.getByText(/^(Dalej ›|⚽ Rozegraj mecz ›|🏆 Rozegraj mecz pucharowy ›)/).first();
    if (!(await d.isVisible().catch(() => false))) { await zamknijModal(); await zakladka("Klub"); continue; }
    await d.click({ timeout: 5000 }).catch(() => {}); await p.waitForTimeout(700); await skanuj(`dzień ${i + 1}`);
  }
  await zamknijModal();
  if (PELNY) { await zakladki("po dniach"); await wiecej("po dniach"); }
  else for (const z of ["Klub", "Mecze"]) { await zakladka(z); await skanuj(`po dniach: ${z}`); } // wiadomości i raporty po dniach gry

  zapisz();
  console.log(`Ekrany odwiedzone: ${odwiedzone.length} (zapis: ${path.join(WY, "ekrany.json")})`);
  if (bledy.length) console.log(`Błędy strony: ${bledy.slice(0, 5).join(" | ")}`);
  if (pominiete.length) console.log(`Pominięte pozycje „Więcej”: ${pominiete.join(", ")}`);
  const zaMalo = pominiete.length > 3; // pojedyncze pozycje bywają ukryte (np. zależne od klubu); więcej = test nie przeszedł ekranów
  console.log(`BEZ ŹRÓDEŁ (ekrany, tryb ${PELNY ? "pełny" : "szybki"}): ${wyniki.length} trafień, błędów strony: ${bledy.length}, ekranów: ${odwiedzone.length}, pominiętych pozycji: ${pominiete.length}.`);
  await b.close();
  process.exit(wyniki.length || bledy.length || zaMalo ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(3); });
