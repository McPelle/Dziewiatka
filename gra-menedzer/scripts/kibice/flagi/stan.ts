// Stan pokrycia prawdziwymi grupami / fanklubami / flagami kibiców — każdy klub gry, per województwo i szczebel.
// npx tsx scripts/kibice/flagi/stan.ts [plik.json]   (rezerwy dziedziczą po pierwszej drużynie)
// grupy = ultras/ekipy (grupyKibicow.ts lub flagiKibicow.ts), fankluby, flagi = napisy flag innych niż nazwy grup
// (hasła, nazwy klubu/dzielnic z oryginalnych flag), wygląd = flaga z układem/kolorami odczytanymi ze źródła.
import { writeFileSync } from "fs";
import { SCIEZKI } from "../../../src/data/sciezki";
import { wojKlubu, wojSciezki } from "../../../src/engine/regiony";
import { GRUPY_KIBICOW } from "../../../src/data/grupyKibicow";
import { flagiRealneKlubu, pierwszaDruzyna, wczytajFlagiKibicow } from "../../../src/engine/flagiRealne";

const SZ = ["1 Ekstraklasa", "2 I liga", "3 II liga", "4 III liga", "5 IV liga", "6 V liga/okręgowa", "7 okręgowa/A", "8 A/B", "9 B", "10 C"];
(async () => {
  await wczytajFlagiKibicow();
  const kluby = new Map<string, { miasto: string; poziom: number; woj?: string }>();
  for (const sc of SCIEZKI) {
    const ws = wojSciezki(sc.nazwa);
    sc.ligi.forEach((l, i) => { for (const k of l.kluby) { const st = kluby.get(k.nazwa); if (!st) kluby.set(k.nazwa, { miasto: k.miasto, poziom: i + 1, woj: i >= 4 ? ws : undefined }); else { if (i + 1 < st.poziom) st.poziom = i + 1; if (!st.woj && i >= 4 && ws) st.woj = ws; } } });
  }
  type L = { n: number; grupy: number; fankluby: number; flagi: number; wyglad: number; realne: number };
  const nowy = (): L => ({ n: 0, grupy: 0, fankluby: 0, flagi: 0, wyglad: 0, realne: 0 });
  const woj: Record<string, L & { sz: Record<string, L> }> = {}, szcz: Record<string, L> = {}, suma = nowy();
  const lista: Record<string, string[]> = {};
  for (const [n, k] of kluby) {
    const g = GRUPY_KIBICOW[n] ?? (pierwszaDruzyna(n) ? GRUPY_KIBICOW[pierwszaDruzyna(n)!] : undefined);
    const f = flagiRealneKlubu(n) ?? [];
    const c = {
      grupy: !!(g?.ultras?.length || g?.chuligani?.length || f.some((x) => x.typ === "ekipa" || x.typ === "grupa")),
      fankluby: !!(g?.fanklub?.length || f.some((x) => x.typ === "fanklub")),
      flagi: !!(g?.flagi?.length || f.some((x) => x.typ !== "ekipa" && x.typ !== "grupa" && x.typ !== "fanklub")),
      wyglad: f.some((x) => !!x.u || !!x.k),
    };
    const realne = c.grupy || c.fankluby || c.flagi;
    const w = wojKlubu({ nazwa: n, miasto: k.miasto, woj: k.woj }) ?? "?";
    const W = (woj[w] ??= { ...nowy(), sz: {} }), S = (W.sz[SZ[k.poziom - 1]] ??= nowy()), Z = (szcz[SZ[k.poziom - 1]] ??= nowy());
    for (const L of [W, S, Z, suma]) { L.n++; for (const p of ["grupy", "fankluby", "flagi", "wyglad"] as const) if (c[p]) L[p]++; if (realne) L.realne++; }
    if (realne) (lista[w] ??= []).push(n);
  }
  const p = (a: number, b: number) => `${String(b ? Math.round((100 * a) / b) : 0).padStart(3)}%`;
  const wiersz = (nz: string, L: L) => `${nz.padEnd(24)} ${String(L.n).padStart(5)}  grupy ${p(L.grupy, L.n)}  fankluby ${p(L.fankluby, L.n)}  flagi ${p(L.flagi, L.n)}  wygląd ${p(L.wyglad, L.n)}  jakakolwiek ${p(L.realne, L.n)} (${L.realne})`;
  console.log(`klubów w grze: ${kluby.size}\n\n== województwa ==`);
  for (const [w, L] of Object.entries(woj).sort((a, b) => a[0].localeCompare(b[0], "pl"))) console.log(wiersz(w, L));
  console.log("\n== szczeble ==");
  for (const [s, L] of Object.entries(szcz).sort()) console.log(wiersz(s, L));
  console.log("\n" + wiersz("RAZEM", suma));
  if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify({ suma, szczeble: szcz, wojewodztwa: woj, kluby: lista }, null, 1));
})();
