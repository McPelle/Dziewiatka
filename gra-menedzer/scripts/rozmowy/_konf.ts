import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere, zagrajKolejke } from "../../src/engine/sezon";
import { konferencjaPrzed } from "../../src/engine/konferencje";
import { zapamietajOdpowiedzKonf } from "../../src/engine/generatorRozmow/konferencja";
const cisza = <T>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
const poz = Number(process.argv[2] ?? 3);
const s = cisza(() => { const s = nowaGra("Jan Kowalski"); rozpocznijKariere(s, s.ligi[poz - 1].kluby[2]); for (let i = 0; i < 3; i++) zagrajKolejke(s); s.konferencja = undefined; return s; });
for (let n = 0; n < 4; n++) {
  const k = s.kluby[s.mojKlub]; const liga = s.ligi[k.poziom - 1];
  const para = liga.terminarz[s.kolejka]?.find(([a, b]) => a === s.mojKlub || b === s.mojKlub)!;
  const ryw = para[0] === s.mojKlub ? para[1] : para[0];
  let p = null; for (let t = 0; t < 30 && !p; t++) p = konferencjaPrzed(s, ryw, false);
  console.log(`\n=== KONFERENCJA kolejka ${s.kolejka} vs ${s.kluby[ryw].nazwa} ===`);
  p!.pytania.forEach((q, i) => {
    if (q.scena) console.log("  🎬", q.scena);
    console.log(`  [${q.kontekst}] ${q.dziennikarz?.imie} ${q.dziennikarz?.nazwisko} (${q.dziennikarz?.redakcja}; ${q.dziennikarz?.opis}): „${q.pytanie}”${q.wspomnienie ? "  📒" : ""}`);
    for (const o of q.opcje) console.log(`     → ${o.tekst}${o.unik ? " [unik]" : ""}  📰 ${o.naglowek ?? ""}${o.dopytanie ? `\n        🔁 ${o.dopytanie.pytanie}` : ""}`);
    const wyb = (i + n) % q.opcje.length;
    zapamietajOdpowiedzKonf(s, q, wyb);
    if (i === p!.pytania.length - 1) console.log("   odzew:", q.opcje[wyb].odzew);
  });
  cisza(() => zagrajKolejke(s)); s.konferencja = undefined;
}
