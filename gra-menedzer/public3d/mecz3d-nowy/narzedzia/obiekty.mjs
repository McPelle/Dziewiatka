#!/usr/bin/env node
// node narzedzia/obiekty.mjs --plik=arkusz.jpg [--dysc=futsal|plaza] [--ligi=fEkstra,f1] [--nr=0,1,2,3] [--kamera=tv|rog|gora] [--fov=44] [--kol=3] — same hale albo areny (bez meczu) na jednym arkuszu: nazwa, układ, wywołania, trójkąty, czas budowy.
import fs from "node:fs"; import path from "node:path"; import { execFileSync } from "node:child_process"; import { otworz, UA } from "./przegladarka.mjs"; const arg = (n, d) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d;
const s = await otworz({ hash: `tylko=obiekty&dysc=${arg("dysc", "futsal")}&nr=${arg("nr", "0,1,2,3,4,5")}&kamera=${arg("kamera", "tv")}&ludzie=${arg("ludzie", "0.8")}&fov=${arg("fov", "0")}${arg("ligi", "") ? `&ligi=${arg("ligi", "")}` : ""}`, ua: UA.iphone, okno: { width: 640, height: 300 } });
await s.p.waitForFunction(() => window.__obiekty, null, { timeout: 900000, polling: 300 }).catch(() => undefined); const w = (await s.p.evaluate(() => window.__obiekty)) ?? [], plik = path.resolve(arg("plik", "/tmp/obiekty.jpg")), kat = `${plik}.kadry`; fs.mkdirSync(kat, { recursive: true });
w.forEach((q, i) => { fs.writeFileSync(path.join(kat, `${i}.jpg`), Buffer.from(q.obraz.split(",")[1], "base64")); console.log(i, q.druzyna, "·", q.nazwa, "·", q.pojemnosc, "miejsc ·", q.uklad ?? "-", "·", q.wywolania, "wywołań ·", Math.round(q.trojkaty / 1000), "tys. ·", q.ms, "ms"); });
if (w.length) execFileSync("python3", ["-c", `
import sys
from PIL import Image, ImageDraw, ImageFont
kat, plik, kol, n = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]); op = sys.argv[5:]
im = [Image.open(f"{kat}/{i}.jpg").convert("RGB") for i in range(n)]; w, h = 640, int(640 * im[0].height / im[0].width); A = Image.new("RGB", (w * kol, h * ((n + kol - 1) // kol))); d = ImageDraw.Draw(A)
try: f = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 15)
except Exception: f = None
for i, q in enumerate(im):
    x, y = (i % kol) * w, (i // kol) * h; A.paste(q.resize((w, h), Image.LANCZOS), (x, y)); d.rectangle((x, y, x + 8 + d.textlength(op[i], font=f), y + 21), fill=(12, 16, 22)); d.text((x + 4, y + 2), op[i], fill=(255, 255, 255), font=f)
A.save(plik, quality=80)
`, kat, plik, arg("kol", "3"), String(w.length), ...w.map((q, i) => `${i} ${q.druzyna.slice(0, 26)} · ${q.pojemnosc}`)], { stdio: "inherit" });
console.log("błędy", s.bledy.length, s.bledy.slice(0, 3).join(" | ").slice(0, 600)); await s.zamknij(); process.exit(0);
