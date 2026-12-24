// Scena pomiaru wydajności AI 3D (60 migawek, 22 zawodników, sędziowie) — wynik do pliku JSON (argument 1, domyślnie katalog tymczasowy).
const R = new URL("../../..", import.meta.url).pathname.replace(/\/$/, "");
const { ustawZiarno } = await import(R + "/scripts/testy-gry/srodowisko");
const { nowaGra } = await import(R + "/src/engine/swiat");
const { autoSklad } = await import(R + "/src/engine/mecz");
const { rozpocznijMeczNaZywo } = await import(R + "/src/engine/meczNaZywo");
const { zDruzyny, h01 } = await import(R + "/src/engine/aiZawodnika3d/model");
const { intencjaTaktyczna3D } = await import(R + "/src/engine/taktykaZespolu/mecz3d");
const { zespolSedziowski3D } = await import(R + "/src/engine/aiSedziow3d");
const { decyzjeTicku } = await import(R + "/src/engine/aiZawodnika3d/decyzje");
const fs = await import("node:fs"); const os = await import("node:os"); const path = await import("node:path");
const PLIK = process.argv[2] ?? path.join(os.tmpdir(), "wydajnosc-ai3d.json");
ustawZiarno(7); const s = nowaGra("Bench"); s.mojKlub = s.ligi[0].kluby[0];
const [a, b] = s.ligi[0].kluby.slice(1, 3); const xa = autoSklad(s, a, "4-3-3"), xb = autoSklad(s, b, "4-4-2");
const ml = rozpocznijMeczNaZywo(s, a, b); ml.tlo = true; const zes = zespolSedziowski3D(s, ml);
const mig: any[] = [];
for (let i = 0; i < 60; i++) {
  const bx = 8 + h01("bx" + i) * 92, by = 4 + h01("by" + i) * 60;
  const pos = (sd: 0 | 1, ids: string[], f: string, kl: string, ryw: string) => { const kier = sd === 0 ? 1 : -1; const pil = sd === 0 ? { x: bx, y: by } : { x: 105 - bx, y: 68 - by };
    return intencjaTaktyczna3D(s, { klubId: kl, rywalId: ryw, naBoisku: ids, naBoiskuRywala: sd === 0 ? xb : xa, formacja: f, nastawienie: "zrownowazone", pilka: pil, faza: sd === 0 ? "atak" : "obrona" }).zawodnicy.map((z: any) => ({ id: z.id, p: zDruzyny([z.cel.x, z.cel.y], kier as 1 | -1, 105, 68), v: [0, 0], kondycja: 85 })); };
  const d0 = pos(0, xa, "4-3-3", a, b), d1 = pos(1, xb, "4-4-2", b, a); if (i % 2) d0[9].sterowany = true; const pil = zDruzyny([bx, by], 1, 105, 68);
  mig.push({ t: i * 0.3, min: 10, polowa: 1, ziarno: "bench", pilka: { p: [pil[0], pil[1], 0], v: [0, 0, 0], wlasciciel: d0[9].id }, posiada: 0, posiadanieOd: i * 0.3 - 2,
    druzyny: [{ klubId: a, kier: 1, formacja: "4-3-3", nastawienie: "zrownowazone", zawodnicy: d0 }, { klubId: b, kier: -1, formacja: "4-4-2", nastawienie: "zrownowazone", zawodnicy: d1 }] });
}
let t = performance.now(); for (let k = 0; k < 3; k++) for (const m of mig) decyzjeTicku(s, m); console.log("node ms/tick zawodnicy:", ((performance.now() - t) / 180).toFixed(3));
fs.writeFileSync(PLIK, JSON.stringify({ s, mig, zes }));
console.log("zapisano", (fs.statSync(PLIK).size / 1e6).toFixed(1), "MB");
