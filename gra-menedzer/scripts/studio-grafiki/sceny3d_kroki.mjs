// Kroki studia grafiki dla scen 3D poza meczem: ROZMOWA (profil zawodnika → Porozmawiaj), BIURO (menu główne po zapisie
// kariery), KONFERENCJA (konferencja przedmeczowa wstrzyknięta przez hak pomiaru __dz). Używane przez sceny3d.mjs
// i studio.mjs (--tylko …,sceny3d). Wymaga: window.__dzPomiar = true przed startem (addInitScript) i licznika rysowania
// (../studio-meczu/urzadzenia.mjs: licznikRysowania) — wtedy każda scena ma wywołania rysowania i trójkąty na klatkę.
import { odczytRysowania } from "../studio-meczu/urzadzenia.mjs";

/** `p` — strona z rozpoczętą karierą (pulpit klubu). `zrzut(nazwa)` zapisuje zrzut strony. Zwraca pomiary scen. */
export async function krokiScen3d(p, { zrzut, czekaj = (ms) => p.waitForTimeout(ms), log = console.log } = {}) {
  const wyniki = {};
  const klik = async (t, limit = 10000) => { try { const el = p.getByText(t).first(); await el.waitFor({ state: "visible", timeout: limit }); await el.scrollIntoViewIfNeeded().catch(() => {}); await el.click({ timeout: 5000 }); await czekaj(1200); return true; } catch { log("  ⚠ brak:", t); return false; } };
  const scena = async (n) => { await czekaj(1500); await zrzut(n); wyniki[n] = await odczytRysowania(p, 4000); log("  ", n, JSON.stringify(wyniki[n])); };
  // ROZMOWA
  await klik("Skład");
  const cel = await p.evaluate(() => { const el = [...document.querySelectorAll('[role="button"], [tabindex="0"]')].find((e) => { const t = e.innerText || ""; const r = e.getBoundingClientRect(); return r.top > 120 && r.height > 30 && r.height < 120 && /\b(BR|ŚO|LO|PO|ŚP|ŚPD|ŚPO|LP|PP|N|LS|PS)\b/.test(t); });
    if (!el) return null; el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect(); return { x: r.left + r.width * 0.4, y: r.top + r.height / 2 }; });
  if (cel) { await p.mouse.click(cel.x, cel.y); await czekaj(6000); if (await klik("Porozmawiaj", 20000)) { await czekaj(9000); await scena("sceny3d_rozmowa"); } }
  // BIURO: zapis kariery, przeładowanie → menu główne ze sceną biura trenera
  await p.evaluate(async () => { const d = window.__dz; const s = d?.stan(); if (s) await d.zapisz(s); });
  await czekaj(1500); await p.reload(); await czekaj(15000); await scena("sceny3d_biuro");
  // KONFERENCJA: powrót do kariery i konferencja przedmeczowa
  await klik("Kontynuuj"); await czekaj(5000);
  await p.evaluate(() => { const d = window.__dz; const s = d?.stan(); if (!s) return;
    s.konferencja = { typ: "przed", media: "prasa", nr: 1, ile: 3, kontekst: "Przed meczem", pytanie: "Jak drużyna czuje się przed sobotnim spotkaniem?", kolejne: [],
      opcje: [{ tekst: "Jesteśmy gotowi, chcemy wygrać.", morale: 1, zarzad: 0, odzew: "Pewność siebie." }, { tekst: "Szanujemy rywala.", morale: 0, zarzad: 0, odzew: "Spokój." }] };
    d.odswiez(); });
  await czekaj(12000); await scena("sceny3d_konferencja");
  return wyniki;
}
