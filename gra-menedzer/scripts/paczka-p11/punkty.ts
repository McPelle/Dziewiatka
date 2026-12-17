// Paczka P11 (pkt 42c) — krok 1: punkty twarzy ze zdjęć-wzorów (detektor gry, ten sam co P8 i kreatory) zapisane do pamięci
// narzędzia (scratchpad/p11_cache, poza repozytorium): punkty (478 × x,y,z w kadrze 640 px) + kadr JPEG 640 px do pomiaru
// kolorów (włosy, skóra, zarost). Do gry nic z tego nie trafia — tylko liczby wyliczone dalej (cechy.ts, ksztalt.ts).
//   npx tsx scripts/paczka-p11/punkty.ts [--od-nowa] [--tylko id1,id2]
import fs from "node:fs";
import path from "node:path";
import { detekcja } from "../paczka-p8/twarze";
import { odchylenieZPunktow } from "../../src/engine/skanerTwarzy";
import { dopasuj, indeksOsobGry, sedziowiePzpn, wczytajKatalog } from "../paczka-p8/osoby";
import { KAT, P11, PLIK_PUNKTOW, KADRY, type ZapisPunktow } from "./wspolne";

const arg = (n: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : undefined; };

async function main() {
  fs.mkdirSync(KADRY, { recursive: true });
  const kat = wczytajKatalog(KAT); const ix = indeksOsobGry(), sedz = sedziowiePzpn();
  const tylko = arg("--tylko")?.split(",");
  const zap: Record<string, ZapisPunktow> = process.argv.includes("--od-nowa") || !fs.existsSync(PLIK_PUNKTOW) ? {} : JSON.parse(fs.readFileSync(PLIK_PUNKTOW, "utf8"));
  const cel = kat.filter((k) => dopasuj(k, ix, sedz).rodzaj !== "pomin" && (tylko ? tylko.includes(k.id) : true))
    .filter((k) => { const z = zap[k.id]; return tylko || !z || z.bajty !== fs.statSync(path.join(KAT, k.plik_lokalny)).size; });
  console.log(`zdjęcia do detekcji: ${cel.length}`);
  if (!cel.length) return;
  const { otworz } = await import("../latka1171/przegladarka");
  const Jimp = require("jimp-compact");
  const p = await otworz(); await p.wywolaj("przygotuj");
  let n = 0; const t0 = Date.now();
  try {
    for (const k of cel) {
      const bajty = fs.statSync(path.join(KAT, k.plik_lokalny)).size;
      try {
        const { det, powod } = await detekcja(p as never, path.join(KAT, k.plik_lokalny));
        if (!det) { zap[k.id] = { bajty, ok: false, powod }; }
        else {
          const buf = Buffer.from(det.rgba, "base64");
          const im = new Jimp({ data: buf, width: det.szer, height: det.wys });
          fs.writeFileSync(path.join(KADRY, k.id + ".jpg"), await im.quality(90).getBufferAsync("image/jpeg"));
          zap[k.id] = { bajty, ok: true, r: det.szer, pk: det.punkty.map((x) => Math.round(x * 10)), yaw: Math.round(odchylenieZPunktow(det.punkty) * 100) / 100,
            mim: Object.fromEntries(["jawOpen", "mouthSmileLeft", "mouthSmileRight", "eyeBlinkLeft", "eyeBlinkRight", "browInnerUp", "mouthPucker"].map((m) => [m, Math.round((det.mimika[m] ?? 0) * 100) / 100])) };
        }
      } catch (e) { zap[k.id] = { bajty, ok: false, powod: "błąd: " + String((e as Error).message).slice(0, 80) }; }
      if (++n % 25 === 0) { fs.writeFileSync(PLIK_PUNKTOW, JSON.stringify(zap)); console.log(`  ${n}/${cel.length} (${Math.round((Date.now() - t0) / n)} ms/zdjęcie)`); }
    }
  } finally { await p.zamknij(); fs.writeFileSync(PLIK_PUNKTOW, JSON.stringify(zap)); }
  console.log(`gotowe: ${Object.values(zap).filter((z) => z.ok).length} z punktami → ${P11}`);
}
void main().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
