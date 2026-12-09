// Jeden sezon kariery klubem z pucharów UEFA („Dalej”): czy działa monitoring wskaźnika kosztów kadry UEFA
// (ostrzeżenia, rozliczenie na przełomie, wpis w historii księgi, limit listy A).
//   npx tsx scripts/ekonomia-rownowaga/uefaKariera.ts [--ziarno 2026] [--klub "Lech Poznań"] [--placa 1.0]
// --placa: mnożnik pensji kadry na starcie (np. 3 — wymusza przekroczenie 70% i sprawdza karę).
import "../testy-gry/srodowisko";
import { ustawZiarno } from "../testy-gry/srodowisko";
const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
async function main() {
  const { nowaGra } = await import("../../src/engine/swiat");
  const { rozpocznijKariere, nowySezon } = await import("../../src/engine/sezon");
  const { dalejDzien } = await import("../../src/engine/dzien");
  const { graWEuropie, limitListyA, wskaznikZSum } = await import("../../src/engine/ksiegaFinansow/uefaKosztyKadry");
  ustawZiarno(Number(arg("--ziarno", "2026")));
  const s = nowaGra("Tester UEFA");
  const nazwy = arg("--klub", "Lech Poznań,Legia Warszawa,Jagiellonia Białystok,Raków Częstochowa,Pogoń Szczecin").split(",");
  const klub = nazwy.map((n) => Object.values(s.kluby).find((k) => k.nazwa === n)).find(Boolean)!;
  rozpocznijKariere(s, klub.id);
  const placa = Number(arg("--placa", "1"));
  if (placa !== 1) for (const id of klub.zawodnicy) { const z = s.zawodnicy[id] as { pensja?: number }; if (z?.pensja) z.pensja = Math.round(z.pensja * placa); }
  let wEuropie = false;
  for (let i = 0; i < 560 && !s.koniecSezonu && !s.zwolniony; i++) { dalejDzien(s); wEuropie ||= graWEuropie(s); }
  const kk = s.ksiega?.kluby[s.mojKlub];
  const w = kk ? wskaznikZSum(kk.sumy) : null;
  const sezon = s.sezon;
  if (s.koniecSezonu) nowySezon(s);
  const wpis = s.uefaKoszty?.find((x) => x.sezon === sezon);
  const msg = s.wiadomosci.filter((x) => /wskaźnik kosztów kadry|Monitoring UEFA/i.test(x.tekst)).map((x) => `  · ${x.tekst.slice(0, 220)}`);
  console.log(`${klub.nazwa}: w pucharach UEFA: ${wEuropie ? "tak" : "nie"}; wskaźnik przed przełomem ${w ? Math.round(w.wskaznik) : "—"}%`);
  console.log(`wpis UEFA: ${JSON.stringify(wpis ?? null)}`);
  console.log(`historia księgi: wskaźnik ${s.ksiega?.historia.find((h) => h.sezon === sezon)?.wskaznikKadry ?? "—"}; limit listy A w nowym sezonie: ${limitListyA(s, s.mojKlub)}`);
  console.log(msg.length ? msg.join("\n") : "  (brak komunikatów UEFA)");
  const ok = !wEuropie || !!wpis;
  console.log(ok ? "✓ monitoring UEFA zadziałał" : "✗ klub grał w Europie, a brak rozliczenia wskaźnika");
  process.exit(ok ? 0 : 1);
}
main().catch((e) => { console.error(e); process.exit(1); });
