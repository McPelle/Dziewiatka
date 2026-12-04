#!/usr/bin/env node
// Generator macierzy ujęć menu: dla wszystkich kombinacji (szczebel × pora dnia × dzień w grze × pogoda × okno/przerwa)
// wypisuje listę ujęć z reżysera (src/ui/menu/rezyser.ts) i sprawdza pokrycie: czy każde ujęcie występuje w jakimś
// kontekście, czy pętla nie jest pusta, czy pierwsze ujęcie jest w gabinecie (scena gotowa od razu) i czy ujęcia „pory”
// pojawiają się tylko o swojej porze. Wynik: tabela w konsoli + macierz.html (do studia).
//   node scripts/studio-grafiki/generatory/macierzUjec.mjs [katalog_wyjścia]
import { execFileSync } from "node:child_process"; import fs from "node:fs"; import path from "node:path"; import os from "node:os";
const GRA = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../..");
const WY = process.argv[2] || os.tmpdir(); fs.mkdirSync(WY, { recursive: true });
const plik = path.join(os.tmpdir(), `rezyser_${process.pid}.mjs`);
execFileSync(path.join(GRA, "node_modules/.bin/esbuild"), [path.join(GRA, "src/ui/menu/rezyser.ts"), "--bundle", "--format=esm", "--platform=node", `--outfile=${plik}`, "--log-level=error"]);
const { planUjec } = await import(plik); fs.rmSync(plik);
const PORY = ["swit", "ranek", "dzien", "zachod", "zmierzch", "noc"], DNI = ["zwykly", "przedmeczowy", "meczowy", "poMeczu", "wolny"], SZ = ["wies", "maly", "sredni", "pelny"];
const POGODA = [{ deszcz: false, snieg: false }, { deszcz: true, snieg: false }, { deszcz: false, snieg: true }];
const uzyte = new Map(), bledy = []; let n = 0; const wiersze = [];
for (const szczebel of SZ) for (const pora of PORY) for (const dzien of DNI) for (const pg of POGODA) for (const okno of [false, true]) for (const lekka of [false, true]) {
  const k = { pora, dzien, zima: pg.snieg, przerwaZimowa: pg.snieg && dzien === "wolny", oknoTransferowe: okno, ...pg, szczebel, oswietlenie: szczebel !== "wies", lekka };
  const lista = planUjec(k); n++;
  for (const u of lista) uzyte.set(u.id, (uzyte.get(u.id) ?? 0) + 1);
  if (!lista.length) bledy.push(`pusta pętla: ${JSON.stringify(k)}`);
  if (lista[0]?.scena !== "biuro") bledy.push(`pierwsze ujęcie poza gabinetem: ${JSON.stringify(k)}`);
  if (lista.some((u) => u.id === "jupitery") && !["zmierzch", "zachod"].includes(pora)) bledy.push(`jupitery o porze ${pora}`);
  if (lista.some((u) => u.id === "wschod") && pora !== "swit") bledy.push(`wschód o porze ${pora}`);
  if (lista.some((u) => u.id === "wiata") && szczebel !== "wies") bledy.push(`wiata na szczeblu ${szczebel}`);
  if (!lekka && !okno && pg.deszcz === false && pg.snieg === false) wiersze.push([szczebel, pora, dzien, lista.map((u) => u.id).join(" → "), lista.reduce((a, u) => a + u.czas, 0)]);
}
const WSZYSTKIE = ["biurko", "okno", "deszczNaSzybie", "sniegZaOknem", "telefonOkna", "programMeczowy", "przelot", "trybuny", "tunel", "wschod", "greenkeeper", "kibice", "pustePoMeczu", "jupitery", "nocneBoisko", "wiata", "zimaBoisko"];
for (const id of WSZYSTKIE) if (!uzyte.has(id)) bledy.push(`ujęcie nigdy nie występuje: ${id}`);
console.log(`kontekstów: ${n}`); console.log([...uzyte].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k}: ${v}`).join("\n"));
console.log(bledy.length ? `BŁĘDY (${bledy.length}):\n${[...new Set(bledy)].slice(0, 20).join("\n")}` : "OK — pokrycie pełne");
fs.writeFileSync(path.join(WY, "macierz.html"), `<!doctype html><meta charset="utf-8"><style>body{font:13px system-ui;background:#0b1018;color:#e8edf3}td{padding:3px 8px;border-bottom:1px solid #223}</style><h1>Macierz ujęć menu</h1><p>${n} kontekstów · ${bledy.length ? `<b style="color:#f66">${bledy.length} błędów</b>` : "pokrycie pełne"}</p><table><tr><th>szczebel</th><th>pora</th><th>dzień</th><th>pętla</th><th>s</th></tr>${wiersze.map((w) => `<tr>${w.map((x) => `<td>${x}</td>`).join("")}</tr>`).join("")}</table>`);
process.exit(bledy.length ? 1 : 0);
