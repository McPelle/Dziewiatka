#!/usr/bin/env node
// node narzedzia/test-jakosci.mjs [--co=11,futsal,plaza] — jakość z Ustawień gry (localStorage dz_profil) w nowym meczu na iPhonie Pro Max (956 × 440, gęstość 3): Słaby, Średni, Wysoki i 4K mają dać cztery
// różne rozdzielczości obrazu, rosnąco, a „Auto” tyle co 4K. Czyta wielkość płótna i celu, do którego rysuje się scena, zaraz po ich utworzeniu, więc jedna próba trwa kilkanaście sekund.
import { bezObrazu, otworz, UA } from "./przegladarka.mjs";
const arg = (n, d) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d, HASH = { 11: "tylko=scena&para=Lech Poznań|Śląsk Wrocław", futsal: "tylko=hala&dysc=futsal", plaza: "tylko=hala&dysc=plaza" }, zle = [];
for (const co of arg("co", "11,futsal,plaza").split(",")) { const w = {};
  for (const u of ["slaby", "sredni", "wysoki", "ultra", "auto"]) {
    const s = await otworz({ hash: HASH[co], ua: UA.iphone, okno: { width: 956, height: 440 }, dpr: 3, przed: { f: (q) => localStorage.setItem("dz_profil", q), a: u }, start: (p) => p.addInitScript(bezObrazu) });
    await s.p.waitForFunction(() => window.__startSceny && [...document.querySelectorAll("canvas")].some((c) => c.width > 900 && c.height > 400), null, { timeout: 240000, polling: 200 }).catch(() => zle.push(`${co} ${u}: mecz nie ruszył`)); await s.p.waitForTimeout(600);
    w[u] = await s.p.evaluate(() => { const c = [...document.querySelectorAll("canvas")].sort((a, b) => b.width * b.height - a.width * a.height)[0]; return c ? [c.width, c.height] : [0, 0]; }); await s.zamknij(); }
  const px = (u) => w[u][0] * w[u][1]; console.log(`${co}: ` + Object.entries(w).map(([u, [a, b]]) => `${u} ${a}×${b} (${(a * b / 1e6).toFixed(2)} mln)`).join(" · "));
  if (!(px("slaby") > 3e5 && px("slaby") < px("sredni") && px("sredni") < px("wysoki") && px("wysoki") < px("ultra"))) zle.push(`${co}: rozdzielczości nie rosną`); if (px("auto") !== px("ultra")) zle.push(`${co}: Auto ${w.auto} ≠ 4K ${w.ultra}`); }
console.log(zle.length ? `✗ ${zle.join(" · ")}` : "✓ jakość z ustawień działa w nowym meczu: cztery różne rozdzielczości"); process.exit(zle.length ? 1 : 0);
