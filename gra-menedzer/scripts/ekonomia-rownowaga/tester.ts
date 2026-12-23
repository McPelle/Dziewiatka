// Tester równowagi ekonomii: gracz („Dalej” — bez decyzji) vs porównywalne kluby AI tej samej ligi.
// Jeden sezon (dni + przełom sezonu) na kilku szczeblach i ziarnach. Księga operacji (engine/ksiegaFinansow) rozbija wynik
// na kategorie; porównujemy WYNIK OPERACYJNY (przychody − koszty bez transferów i bez „nadwyżki na inwestycje” AI —
// to decyzje o wydawaniu pieniędzy, a nie przewaga z kodu — i bez nagród, które zależą od wyniku sportowego: zwycięstwo
// w Pucharze Polski to +5 mln zł, a nagrody AI liczy ten sam kod) z 3 klubami AI najbliższymi pod względem budżetu planu
// i wpływów z biletów (frekwencja). Różnica normalizowana budżetem planu gracza.
//   npx tsx scripts/ekonomia-rownowaga/tester.ts [--ziarna 2026,7,42] [--szczeble 1,4,B] [--sciezka krakow-i] [--diag] [--prog 0.2] [--prog-sredniej 0.1]
import "../testy-gry/srodowisko";
import { ustawZiarno } from "../testy-gry/srodowisko";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const tys = (x: number) => `${x >= 0 ? "+" : "−"}${Math.abs(Math.round(x / 1000)).toLocaleString("pl-PL")} tys.`;

async function main() {
  const { nowaGra } = await import("../../src/engine/swiat");
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const { rozpocznijKariere, przejmijKlub, wolneKlubyDlaZwolnionego, mojaLiga, nowySezon } = await import("../../src/engine/sezon");
  const { dalejDzien } = await import("../../src/engine/dzien");
  const { budzetKlubu } = await import("../../src/engine/generatorFinansow");
  const K = await import("../../src/engine/ksiegaFinansow");
  const ziarna = arg("--ziarna", "2026,7,42").split(",").map(Number);
  const szczeble = arg("--szczeble", "1,4,B").split(",");
  const sciezkaId = arg("--sciezka", "krakow-i");
  // Progi (uzasadnienie w README): pojedynczy sezon jest szumem (miejsce w tabeli → bilety i TV, dobór 3 klubów AI),
// więc na jedno ziarno dopuszczamy 20% budżetu, a ŚREDNIA szczebla (przewaga systemowa) musi być w 10%.
  const prog = Number(arg("--prog", "0.2")), progSredniej = Number(arg("--prog-sredniej", "0.1"));
  const diag = process.argv.includes("--diag");
  const sc = SCIEZKI.find((x) => x.id === sciezkaId);
  if (!sc) { console.log(`brak ścieżki ${sciezkaId}`); process.exit(1); }
  const roznice: { szczebel: string; d: number; wynik: number }[] = [];
  let bledy = 0;
  // Każdy przypadek (szczebel × ziarno) w OSOBNYM procesie: generatory trzymają stan modułów między karierami (pamięć
  // ostatnio użytych treści, liczniki), więc w jednym przebiegu wynik szczebla zależał od tego, co liczono przed nim —
  // klasa A sama: −0,7%, po szczeblach 5–7: −8,9% (łatka 1.5). `--wspolny-proces` przywraca stary tryb.
  const jeden = arg("--jeden", "");
  if (!jeden && !process.argv.includes("--wspolny-proces")) {
    const { spawnSync } = await import("node:child_process");
    const reszta = process.argv.slice(2).filter((a, i, l) => !["--ziarna", "--szczeble"].includes(a) && !["--ziarna", "--szczeble"].includes(l[i - 1]));
    for (const sz of szczeble) for (const ziarno of ziarna) {
      const r = spawnSync("npx", ["tsx", process.argv[1], "--jeden", `${sz}:${ziarno}`, ...reszta], { encoding: "utf8", maxBuffer: 64 << 20 });
      const linie = (r.stdout ?? "").split("\n");
      const w = linie.find((l) => l.startsWith("@@WYNIK "));
      console.log(linie.filter((l) => !l.startsWith("@@WYNIK ") && !/^(✓|✗) (Szczebel|równowaga|błędy)/.test(l) && l.trim()).join("\n"));
      if (!w) { bledy++; console.log(`✗ [${ziarno}] szczebel ${sz}: proces bez wyniku (kod ${r.status})\n${(r.stderr ?? "").slice(-2000)}`); continue; }
      const x = JSON.parse(w.slice(8)) as { d: number; wynik: number; bledy: number };
      bledy += x.bledy; roznice.push({ szczebel: sz, d: x.d, wynik: x.wynik });
    }
  }
  const przypadki = jeden ? [jeden.split(":")] : process.argv.includes("--wspolny-proces") ? szczeble.flatMap((sz) => ziarna.map((z) => [sz, String(z)])) : [];
  for (const [sz, zz] of przypadki) { const ziarno = Number(zz);
    ustawZiarno(ziarno);
    const s = nowaGra("Tester Ekonomii", sc);
    const kluby = Object.values(s.kluby).filter((k) => !k.rezerwaDla && !k.pozaPiramida && !k.pozaLiga);
    const poziom = sz === "B" ? s.ligi.findIndex((l) => /klasa b/i.test(l.nazwa ?? "")) + 1 : Number(sz);
    const kandydaci = kluby.filter((k) => k.poziom === poziom);
    const klub = poziom === 1 ? (kandydaci.find((k) => k.nazwa === "Górnik Zabrze") ?? kandydaci[0]) : kandydaci[ziarno % Math.max(1, kandydaci.length)];
    if (!klub) { console.log(`✗ [${ziarno}] szczebel ${sz}: brak klubu`); bledy++; continue; }
    rozpocznijKariere(s, klub.id);
    const D = diag ? K.wlaczDiagnostykeKsiegi() : null;
    let zw = 0;
    for (let i = 0; i < 560 && !s.koniecSezonu; i++) {
      if (s.zwolniony) { const w = wolneKlubyDlaZwolnionego(s); if (!w.length) break; przejmijKlub(s, w[0]); zw++; continue; }
      dalejDzien(s);
    }
    const liga = mojaLiga(s);
    const ks = K.stanKsiegi(s);
    // AI: sumy sezonu z księgi + zmiana kasy na przełomie sezonu (premie za awans, Młodzieżowiec 2.0, oddłużenia)
    const przed: Record<string, number> = {}; for (const id of liga.kluby) przed[id] = s.kluby[id].kasa;
    const sumyAI: Record<string, K.Sumy> = {}; for (const id of liga.kluby) if (id !== s.mojKlub && ks.kluby[id]) sumyAI[id] = JSON.parse(JSON.stringify(ks.kluby[id].sumy));
    const plan: Record<string, { budzet: number; bilety: number }> = {};
    for (const id of liga.kluby) { const b = budzetKlubu(s, s.kluby[id]); plan[id] = { budzet: b.przychodyRazem, bilety: b.biletyPlan }; }
    const mojId = s.mojKlub;
    const frek = s.frekwencjaSezonu; const sumaWidzow = frek?.klubId === mojId ? frek.suma : 0; const meczeDom = frek?.mecze ?? 0;
    const murawaSezonu = diag && s.murawa?.budzet ? JSON.parse(JSON.stringify(s.murawa.budzet)) as { wydano: number; podgrzewanie: number; pozycje: Record<string, number> } : null; // diag: z czego składa się „Utrzymanie obiektu i murawy” gracza
    const sumyGraczaPrzed: K.Sumy = JSON.parse(JSON.stringify(ks.kluby[mojId]?.sumy ?? {})), ligaPrzed = liga.nazwa;
    nowySezon(s);
    const h = K.stanKsiegi(s).historia.find((x) => x.klubId === mojId);
    if (!h) { console.log(`✗ [${ziarno}] ${liga.nazwa}: brak podsumowania sezonu w historii księgi`); bledy++; continue; }
    for (const id of Object.keys(sumyAI)) { const d = s.kluby[id].kasa - przed[id]; if (d) { const t = (sumyAI[id].nagrody ??= [0, 0]); if (d > 0) t[0] += d; else t[1] -= d; } }
    const operacyjny = (sumy: K.Sumy) => { const r = K.razem(sumy); const t = sumy.transfery ?? [0, 0]; const inw = sumy.inwestycje ?? [0, 0]; const kap = sumy.kapital ?? [0, 0]; /* 2.1.26: podwyższenie kapitału = finansowanie, nie wynik operacyjny */ const n = sumy.nagrody ?? [0, 0]; return r.wynik - (kap[0] - kap[1]) - (t[0] - t[1]) - (inw[0] - inw[1]) - (n[0] - n[1]); };
    // spójność księgi: suma kategorii = zmiana kasy
    const rG = K.razem(h.sumy);
    const spojna = Math.abs(rG.wynik - (h.koniec - h.start)) <= Math.max(1000, Math.abs(h.koniec - h.start) * 1e-5); // zaokrąglenia groszy
    if (!spojna) { bledy++; console.log(`✗ księga niespójna: ${rG.wynik} vs ${h.koniec - h.start}`); }
    // porównywalne kluby AI: najbliższe budżetem planu i biletami (frekwencja)
    const pg = plan[mojId];
    const ai = Object.keys(sumyAI).map((id) => ({ id, odl: Math.abs(Math.log(plan[id].budzet / pg.budzet)) + 0.5 * Math.abs(Math.log(Math.max(1, plan[id].bilety) / Math.max(1, pg.bilety))) })).sort((a, b) => a.odl - b.odl).slice(0, 3);
    // przełom sezonu gracza (premia samorządu i właściciela za awans/cel, Młodzieżowiec 2.0, rozliczenie planu) liczony
    // jak u AI: zależy od wyniku sportowego, więc wypada z wyniku operacyjnego (wcześniej u gracza zostawał w „dotacjach”
    // i „właścicielu”, a u AI szedł do „nagród” — awans gracza w okręgówce dawał mu +30–40% budżetu przewagi)
    const opG = operacyjny(sumyGraczaPrzed);
    const opAI = ai.reduce((a, x) => a + operacyjny(sumyAI[x.id]), 0) / Math.max(1, ai.length);
    const wszyscyAI = Object.values(sumyAI).map(operacyjny).sort((a, b) => a - b);
    const mediana = wszyscyAI[Math.floor(wszyscyAI.length / 2)] ?? 0;
    const d = (opG - opAI) / Math.max(1, pg.budzet);
    const wynikG = opG / Math.max(1, pg.budzet);
    roznice.push({ szczebel: sz, d, wynik: wynikG });
    const ok = Math.abs(d) <= prog && spojna;
    const bledyPrzed = bledy;
    if (!ok) bledy++;
    console.log(`${ok ? "✓" : "✗"} [${ziarno}] ${h.liga}: ${h.nazwa}${zw ? ` (zwolnienia: ${zw})` : ""} — budżet planu ${tys(pg.budzet)}; wynik operacyjny gracza ${tys(opG)} (${(wynikG * 100).toFixed(1)}% budżetu), porównywalne AI ${tys(opAI)} (${ai.map((x) => s.kluby[x.id].nazwa).join(", ")}), mediana AI ${tys(mediana)} → różnica ${(d * 100).toFixed(1)}% budżetu`);
    if (jeden) console.log(`@@WYNIK ${JSON.stringify({ d, wynik: wynikG, bledy: bledy - bledyPrzed + (spojna ? 0 : 1) })}`);
    const kat = new Set<string>([...Object.keys(h.sumy), ...ai.flatMap((x) => Object.keys(sumyAI[x.id]))]);
    const wiersze: string[] = [];
    for (const k of K.KATEGORIE) {
      if (!kat.has(k)) continue;
      const g = h.sumy[k] ?? [0, 0];
      const a = ai.reduce((acc, x) => { const t = sumyAI[x.id][k] ?? [0, 0]; return [acc[0] + t[0] / ai.length, acc[1] + t[1] / ai.length]; }, [0, 0]);
      wiersze.push(`    ${K.NAZWA_KATEGORII[k].padEnd(44)} gracz ${tys(g[0]).padStart(14)} ${tys(-g[1]).padStart(14)} | AI ${tys(a[0]).padStart(14)} ${tys(-a[1]).padStart(14)}`);
    }
    console.log(wiersze.join("\n"));
    // łatka 1.6: udział „Pozostałych” w obrocie gracza (wpływy + wydatki wszystkich kategorii) — cel ≤ 3%
    { const ob = K.KATEGORIE.reduce((a, k) => a + (h.sumy[k]?.[0] ?? 0) + (h.sumy[k]?.[1] ?? 0), 0); const ine = (h.sumy.inne?.[0] ?? 0) + (h.sumy.inne?.[1] ?? 0);
      console.log(`    „Pozostałe” gracza: ${(ine / Math.max(1, ob) * 100).toFixed(1)}% obrotu (${tys(ine)} z ${tys(ob)})`); }
    { const pr = K.KATEGORIE.map((k) => { const a = h.sumy[k] ?? [0, 0], b = sumyGraczaPrzed[k] ?? [0, 0]; return [k, (a[0] - b[0]) - (a[1] - b[1])] as const; }).filter(([, v]) => Math.abs(v) >= 500);
      console.log(`    przełom sezonu gracza (${ligaPrzed} → ${h.liga}): ${pr.map(([k, v]) => `${k} ${tys(v)}`).join(" · ") || "—"}`); }
    if (sumaWidzow > 0) { const och = D?.gracz.get("kosztyMeczowe:ochrona") ?? 0; const skl = (h.sumy.sklep?.[0] ?? 0) - (h.sumy.sklep?.[1] ?? 0); console.log(`    frekwencja gracza: ${Math.round(sumaWidzow / Math.max(1, meczeDom))} na mecz (${meczeDom} u siebie); ochrona ${(-och / sumaWidzow).toFixed(2)} zł/widz; sklep netto ${(skl / sumaWidzow).toFixed(2)} zł/widz`); }
    if (D) {
      const top = (m: Map<string, number>, n: number) => [...m.entries()].sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, n).map(([e, v]) => `${e} ${tys(v)}`).join(" · ");
      console.log(`    diag gracz: ${top(D.gracz, 14)}`);
      console.log(`    diag AI (suma ligi): ${top(D.ai, 8)}`);
      if (murawaSezonu) console.log(`    diag murawa gracza: wydano ${tys(murawaSezonu.wydano)} + podgrzewanie ${tys(murawaSezonu.podgrzewanie)} — ${Object.entries(murawaSezonu.pozycje).sort((x, y) => y[1] - x[1]).slice(0, 10).map(([k, v]) => `${k} ${tys(v)}`).join(" · ")}`);
    }
  }
  const sr = (l: number[]) => l.length ? l.reduce((a, x) => a + x, 0) / l.length : 0;
  if (jeden) process.exit(0);
  for (const sz of szczeble) { const p = roznice.filter((x) => x.szczebel === sz); const l = p.map((x) => x.d); const okS = Math.abs(sr(l)) <= progSredniej; if (!okS) bledy++; console.log(`${okS ? "✓" : "✗"} Szczebel ${sz}: średnia różnica gracz–AI ${(sr(l) * 100).toFixed(1)}% budżetu (n=${l.length}, próg ${progSredniej * 100}%); wynik sezonu gracza średnio ${(sr(p.map((x) => x.wynik)) * 100).toFixed(1)}% budżetu`); }
  console.log(bledy ? `✗ błędy: ${bledy}` : "✓ równowaga w progu");
  process.exit(bledy ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
