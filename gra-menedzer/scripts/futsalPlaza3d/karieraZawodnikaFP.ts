// 2.1.20 (sesja 3, KONTROLA 152): kariera zawodnika (gracz) w hali i na plaży przez 3 sezony — ta sama ścieżka dnia co w 11 × 11
// (dalejDzienZawodnika → futsalPlazaDnia): oferty, zgody klubu, dołączenie, mecze, statystyki, historia; bez wyjątków i undefined/NaN.
// Uruchomienie: npx tsx scripts/futsalPlaza3d/karieraZawodnikaFP.ts (ok. 3–5 min). Kod wyjścia 1 przy błędzie.
import { ustawZiarno } from "../testy-gry/srodowisko";
(async () => {
  const { swiatKariery } = await import("../latka19/scenariusz"); const FP = await import("../../src/engine/futsalPlaza"); const FS = await import("../../src/engine/futsalPlaza/stan");
  const { dalejDzienZawodnika } = await import("../../src/engine/karieraZawodnika/dzien");
  ustawZiarno(7); const s: any = swiatKariery(2026, "zawodnik"); const zid = s.karieraZawodnika.zawodnikId; const z: any = s.zawodnicy[zid];
  const ZLE = /\bundefined\b|\bNaN\b|\[object Object\]/; let oferty = 0, przyjete = 0, wyj = 0, zle = 0, prosby = 0; const widziane = new Set<string>(); const odp = new Map<string, number>();
  for (let d = 0; d < 365 * 3; d++) {
    try { if (s.koniecSezonu) s.koniecSezonu = true; dalejDzienZawodnika(s); } catch (e) { wyj++; if (wyj < 3) console.log("wyjątek:", (e as Error).message.slice(0, 160)); }
    const o: any = FS.odczytFP(s)?.osoby?.[zid]; if (!o) continue;
    for (const of of o.oferty ?? []) if (!widziane.has(of.id)) { widziane.add(of.id); oferty++; if (!o.udzial[of.dysc]) { const t = FP.przyjmijOferteFP(s, zid, of.id); przyjete++; const k = t.split(" ").slice(0, 3).join(" "); odp.set(k, (odp.get(k) ?? 0) + 1); } }
    // gracz jak w panelu: przy aktywnym udziale bez prawa gry (np. zgoda wygasła z nowym sezonem) — „Poproś klub o zgodę”
    for (const dd of ["futsal", "plaza"] as const) { const u = o.udzial[dd]; if (!u || u.do) continue; const up = FP.uprawnienie(s, z, dd, u.druzyna); if (!up.moze && up.potrzebnaZgoda && o.zgody[dd]?.status !== "wniosek") { FP.poprosOZgode(s, zid, dd); prosby++; } }
        if (d % 30 === 0) { try { const w = FP.widokFP(s, zid); if (ZLE.test(JSON.stringify(w))) zle++; } catch (e) { wyj++; } }
  }
  const o: any = FS.odczytFP(s)?.osoby?.[zid] ?? { udzial: {}, historia: [], kadry: [] };
  const wpisy = [...Object.values(o.udzial), ...o.historia] as any[]; const mecze = wpisy.reduce((a, u) => a + (u?.mecze ?? 0), 0), gole = wpisy.reduce((a, u) => a + (u?.gole ?? 0), 0);
  console.log(`zawodnik ${z.imie} ${z.nazwisko} (${z.wiek} l., ${s.kluby[z.klubId]?.nazwa ?? "bez klubu"}), sezony ${s.sezon - 2026 + 1}`);
  console.log(`oferty ${oferty}, decyzje ${przyjete} (${[...odp.entries()].map(([k, v]) => `${k}… ×${v}`).join("; ")})`);
  console.log(`udziały teraz: ${Object.keys(o.udzial).join(", ") || "—"}, historia ${o.historia.length}, mecze FP ${mecze}, gole ${gole}, kadry ${o.kadry?.length ?? 0}, wyjątki ${wyj}, widok z undefined/NaN ${zle}, prośby o zgodę ${prosby}`);
  for (const u of wpisy) console.log("  wpis:", JSON.stringify({ d: u.dysc, dr: u.druzyna, liga: u.ligaKey, sez: u.sezon, m: u.mecze, opu: u.opuszczone, upr: u.uprawnionyOd, od: u.od, do: u.do }));
  if (wyj || zle || !oferty) process.exitCode = 1;
})();
