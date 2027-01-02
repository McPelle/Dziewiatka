// Próba z innymi wartościami oddawania pamięci karty, bez nowej budowy: --ludzie=60 (po ilu sekundach schodzą osoby poza kadrem), --najdluzej=30 (najdłuższe czekanie porządków; stała w zbudowanym pliku gry podmieniona w locie, pliki na dysku nietknięte),
// --wlosy=3000 (po ilu ms schodzą pełne włosy osób poza kadrem). Wołać w `start` otworz(), przed wejściem na stronę.
import { readdirSync, readFileSync } from "node:fs";
export async function wartosciPamieci(p, log = console.log) {
  const arg = (n, d) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d, N = Number(arg("najdluzej", "0")), W = arg("wlosy", ""), L = arg("ludzie", "");
  if (L !== "") await p.addInitScript((n) => { globalThis.__ludziePozaKadrem = n; }, Number(L)); if (W !== "") await p.addInitScript((n) => { globalThis.__wlosyPozaKadrem = n; }, Number(W)); if (!N) return;
  const D = `${process.env.MECZ_GRA ?? "gra-proba"}/k`, wz = /\?14:240\}/, f = readdirSync(D).find((x) => x.endsWith(".js") && wz.test(readFileSync(`${D}/${x}`, "utf8"))); if (!f) throw new Error("nie ma stałej NAJDLUZEJ w zbudowanej grze"); const tresc = readFileSync(`${D}/${f}`, "utf8").replace(wz, `?14:${N}}`);
  await p.route(`**/k/${f}*`, (r) => { log(`wartości pamięci: osoby ${L || "jak w grze"}, porządki najdłużej ${N} s (${f}), włosy ${W || "jak w grze"}`); return r.fulfill({ contentType: "text/javascript; charset=utf-8", body: tresc }); });
}
