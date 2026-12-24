// Sesja 7: audyt powtórzeń fraz w dialogach (rozmowy, konferencje, media, szatnia… — wszystko przez rejestr rozmów) — miara jak
// audyt komentarza sesji 3 (zdania ≥ 30 znaków): powtórzenia tego samego zdania w sezonie i to samo zdanie u różnych rozmów
// (ziaren = osoba/sytuacja) przez 10 sezonów, w obu trybach.
//   npx tsx scripts/dialogi/powtorzenia10.ts [--sezony 10] [--top 15]
import { symuluj, type Tryb } from "../latka167/symulacja";
import { sluchajTekstowRozmow } from "../../src/engine/generatorRozmow/rejestr";
const arg = (k: string, d: number) => { const i = process.argv.indexOf(k); return i > 0 ? Number(process.argv[i + 1]) || d : d; };
const SEZ = arg("--sezony", 10), TOP = arg("--top", 15);
const zdania = (t: string) => t.split(/(?<=[.!?…])\s+|\n+/).map((z) => z.trim()).filter((z) => z.length >= 30);
// liczby, nazwiska i daty różnią zdania tylko pozornie — szkielet: cyfry → #, wyrazy z wielkiej litery w środku zdania → X
const szkielet = (z: string) => z.replace(/\d+([.,]\d+)?/g, "#").replace(/(?<=\S\s)[A-ZĄĆĘŁŃÓŚŹŻ][\wąćęłńóśźż-]+/g, "X");
(async () => {
  const wyniki: Record<string, unknown> = {};
  for (const tryb of ["menedzer", "zawodnik"] as Tryb[]) {
    const wpisy: { sys: string; ziarno: string; sezon: number; z: string; sz: string }[] = [];
    const stop = sluchajTekstowRozmow((sys, ziarno, tekst, s) => { for (const z of zdania(tekst)) wpisy.push({ sys, ziarno, sezon: s.sezon, z, sz: szkielet(z) }); });
    await symuluj(tryb, { sezony: SEZ, ziarno: 1919 });
    stop();
    const sys = [...new Set(wpisy.map((w) => w.sys))];
    console.log(`\n${tryb}: ${wpisy.length} zdań ≥ 30 zn. z ${sys.length} systemów`);
    const tab: Record<string, { zdan: number; powtSez: number; powtSzkSez: number; miedzyRozm: number; maks: number; przyklad: string }> = {};
    for (const sy of sys) {
      const w = wpisy.filter((x) => x.sys === sy);
      let powtSez = 0, powtSzkSez = 0;
      const sezony = [...new Set(w.map((x) => x.sezon))];
      for (const se of sezony) { const ws = w.filter((x) => x.sezon === se); powtSez += ws.length - new Set(ws.map((x) => x.z)).size; powtSzkSez += ws.length - new Set(ws.map((x) => x.sz)).size; }
      const ziarnaZd = new Map<string, Set<string>>(); for (const x of w) { const k = ziarnaZd.get(x.z) ?? new Set(); k.add(x.ziarno); ziarnaZd.set(x.z, k); }
      let miedzy = 0, maks = 0, przyklad = ""; for (const [z, k] of ziarnaZd) { if (k.size > 1) miedzy++; if (k.size > maks) { maks = k.size; przyklad = z; } }
      tab[sy] = { zdan: w.length, powtSez: +(powtSez / Math.max(1, sezony.length)).toFixed(1), powtSzkSez: +(powtSzkSez / Math.max(1, sezony.length)).toFixed(1), miedzyRozm: miedzy, maks, przyklad: przyklad.slice(0, 110) };
    }
    console.table(Object.fromEntries(Object.entries(tab).sort((a, b) => b[1].powtSez - a[1].powtSez).map(([k, v]) => [k, { zdan: v.zdan, "powt/sezon": v.powtSez, "szkielet/sezon": v.powtSzkSez, "zdań u ≥2 rozmów": v.miedzyRozm, "maks rozmów": v.maks }])));
    // najczęstsze zdania (do dopisania wariantów)
    const ile = new Map<string, number>(); for (const x of wpisy) ile.set(`${x.sys}|${x.sz}`, (ile.get(`${x.sys}|${x.sz}`) ?? 0) + 1);
    console.log("najczęstsze szkielety:"); for (const [k, n] of [...ile].sort((a, b) => b[1] - a[1]).slice(0, TOP)) console.log(`  ${n}× ${k.slice(0, 150)}`);
    wyniki[tryb] = tab;
  }
})();
