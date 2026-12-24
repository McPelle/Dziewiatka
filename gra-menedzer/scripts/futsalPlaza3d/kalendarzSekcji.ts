// 2.1.20 (sesja 3, KONTROLA 151): kalendarz zawodnika w kilku sekcjach naraz (11 × 11 + III liga futsalu ZPN + 1 Liga plażowa) przez 2 sezony —
// liczba dni z więcej niż jednym meczem (cel: 0). Uruchomienie: npx tsx scripts/futsalPlaza3d/kalendarzSekcji.ts (ok. 2–3 min). Kod wyjścia 1 przy kolizji.
import { ustawZiarno } from "../testy-gry/srodowisko";
(async () => { const { swiatKariery } = await import("../latka19/scenariusz"); const FP = await import("../../src/engine/futsalPlaza"); const FS = await import("../../src/engine/futsalPlaza/stan"); const { dalejDzien } = await import("../../src/engine/dzien"); const { nowySezon } = await import("../../src/engine/sezon");
  ustawZiarno(5); const s: any = swiatKariery(4321, "menedzer"); s.okres = undefined;
  const Z = await import("../../src/engine/futsalPlaza/zgoda"); const z: any = s.kluby[s.mojKlub].zawodnicy.map((id: string) => s.zawodnicy[id]).find((x: any) => x && x.wiek >= 20 && x.wiek <= 30 && x.poz !== "BR");
  { const o0: any = FS.osobaFP(s, z.id); const sez = Z.sezonDaty(new Date(2026, 8, 1)); for (const d of ["futsal", "plaza"]) for (const r of [sez, sez + 1, sez + 2]) o0.zgody[d] = { status: "udzielona", klubId: z.klubId, sezon: r, dzien: 0 }; o0.klauzula = "dozwolone"; }
  if (!z) { console.log("brak zawodnika"); return; } const o: any = FS.osobaFP(s, z.id); const k = s.kluby[z.klubId];
  console.log("zawodnik", z.id, k.nazwa, k.poziom, "kontrakt", z.kontraktTyp);
  const sum = () => { const fp = [...Object.values(o.udzial), ...o.historia].reduce((a: number, u: any) => a + (u?.mecze ?? 0), 0); return { fp, m11: (z.mecze ?? 0) + (z.meczeSezon ?? 0) }; };
  let kol = 0, dni = 0, mFP = 0, m11 = 0, dniObu = 0; let p = sum();
  for (let d = 0; d < 730; d++) {
    { const sez = Z.sezonDaty(new Date(s.sezon, 8, 1)); for (const dd of ["futsal", "plaza"]) o.zgody[dd] = { status: "udzielona", klubId: z.klubId, sezon: sez, dzien: 0 }; }
    if (!o.udzial.futsal) { const L = FP.ligaFP(s, "fZPN", s.sezon, k.woj); o.oferty = [{ id: "f" + d, dysc: "futsal", druzyna: L.druzyny[1].nazwa, miasto: L.druzyny[1].miasto, ligaKod: "fZPN", ligaNazwa: L.nazwa, poziom: 4, zwrot: 50, d: 0 }]; FP.przyjmijOferteFP(s, z.id, "f" + d); }
    if (!o.udzial.plaza) { o.oferty = [{ id: "p" + d, dysc: "plaza", druzyna: "Sand Team", miasto: k.miasto ?? "", ligaKod: "pI", ligaNazwa: "1 Liga", poziom: 2, zwrot: 50, d: 0 }]; FP.przyjmijOferteFP(s, z.id, "p" + d); }
    try { if (s.koniecSezonu) nowySezon(s); dalejDzien(s); } catch (e) { console.log("wyjątek", (e as Error).message.slice(0, 120)); }
    const n = sum(); const dfp = n.fp - p.fp, d11 = n.m11 - p.m11; mFP += dfp; m11 += Math.max(0, d11);
    if (dfp + Math.max(0, d11) > 1) kol++; if (dfp > 0 && d11 > 0) dniObu++; p = n; dni++; }
  console.log(`dni ${dni}, mecze FP ${mFP}, mecze 11×11 ${m11}, dni z >1 meczem ${kol} (w tym FP i 11×11 tego samego dnia ${dniObu}), udziały: ${Object.keys(o.udzial).join(",")}, historia ${o.historia.length}`); if (kol > 0) process.exitCode = 1; })();
