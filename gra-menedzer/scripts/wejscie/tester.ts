// EW1: układ ekranu startowego i menu na setkach rozmiarów okna (czyste funkcje z src/ui/wejscie/uklad.ts, bez przeglądarki).
//   npx tsx scripts/wejscie/tester.ts
// Start: trzy kadry zakrywają ekran bez szpar, logo i napis mieszczą się nad dolnym brzegiem. Menu: pismo co najmniej 11 px, cele dotyku co najmniej 44 px, kolumna i blok kafli mieszczą się w bezpiecznej strefie,
// głowa zawodnika nie chowa się pod logo ani za kaflami. Pełny sprawdzian z przeglądarką: scripts/wejscie/podglad.mjs --test.
import { obliczUklad } from "../../src/ui/ds/responsywnoscProgi";
import { pismoKarty, PROPORCJE_ZAWODNIKA, sezonTxt, ukladMenu, ukladStartu, type Punkt } from "../../src/ui/wejscie/uklad";

let zle = 0, ile = 0; const ok = (w: boolean, n: string) => { ile++; if (!w) { zle++; if (zle < 40) console.log("✗ " + n); } };
const wSrodku = (p: Punkt, o: Punkt[]) => { let w = false; for (let i = 0, j = o.length - 1; i < o.length; j = i++) { const [xi, yi] = o[i], [xj, yj] = o[j]; if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) w = !w; } return w; };
const BEZ = { gora: 0, dol: 0, lewo: 0, prawo: 0 }, IPH = { gora: 59, dol: 34, lewo: 0, prawo: 0 }, IPHP = { gora: 0, dol: 21, lewo: 59, prawo: 59 };
const okna: [string, number, number, typeof BEZ][] = []; for (const [w, h] of [[320, 568], [360, 640], [375, 667], [390, 844], [412, 915], [430, 932], [440, 956], [600, 960], [744, 1133], [820, 1180], [1024, 1366]]) { const t = w < 560; okna.push(["pion", w, h, t && h > 800 ? IPH : t ? { ...BEZ, gora: 20 } : { ...BEZ, gora: 24, dol: 20 }], ["poziom", h, w, t && h > 800 ? IPHP : BEZ]); }
for (const [w, h] of [[1280, 720], [1366, 768], [1440, 900], [1536, 864], [1680, 1050], [1920, 1080], [1920, 1200], [2560, 1080], [2560, 1440], [3440, 1440], [3840, 2160], [5120, 2880]]) { const u = obliczUklad(w, h, true, false); okna.push(["komputer", u.szer, u.wys, BEZ]); }
let z = 11; const los = () => ((z = (z * 1103515245 + 12345) >>> 0) / 4294967296); for (let i = 0; i < 400; i++) { const w = 320 + los() * 2100, h = 360 + los() * 1100; okna.push(["losowe", Math.round(w), Math.round(h), BEZ]); }
for (const okazja of [false, true]) for (const [n, W, H, B] of okna) {
  const op = `${n} ${W}×${H}${okazja ? " z życzeniem" : ""}`, u = ukladMenu(W, H, B, okazja), s = ukladStartu(W, H), dotyk = n !== "komputer";
  // start
  const pion = s.typ === "pion", doY = pion ? 0.7 : 1; let szpary = 0; for (let i = 1; i < 40; i++) for (let j = 1; j < 40; j++) { const x = (W * i) / 40, y = (H * doY * j) / 40; if (!s.panele.some((p) => wSrodku([x - p.x, y - p.y], p.obrys))) szpary++; } ok(!szpary, `${op}: start ma ${szpary} dziur między kadrami`);
  const wysL = s.logo.pion ? s.logo.tarcza * 1.9 : s.logo.tarcza * 1.2; ok(s.logo.dol + wysL < H * 0.62 && s.tekst.dol + s.tekst.pismo * 1.3 <= s.logo.dol + 1, `${op}: logo i napis startu`); ok(s.logo.pion ? s.logo.napis <= W * 0.92 : s.logo.napis + s.logo.tarcza * 1.3 <= W * 0.95, `${op}: logo szersze niż ekran`); ok(s.tekst.pismo >= 15, `${op}: napis startu ${s.tekst.pismo} px`);
  // menu
  const g = u.glowna, k = u.kafel, pisma = [g.nad, g.nazwa, g.pod, k.pismo1, k.pismo2, k.pod, u.maly.pismo]; ok(Math.min(...pisma) >= 11, `${op}: pismo ${Math.min(...pisma)} px`);
  let rosnie = 0; for (const [t, p] of [["Cracovia", "PKO BP Ekstraklasa · sezon 2026"], ["Jagiellonia Białystok", "PKO BP Ekstraklasa · sezon 2026"], ["Bruk-Bet Termalica Nieciecza", "PKO BP Ekstraklasa · sezon 2026"], ["Bartłomiej Wdowiarski-Konieczny", "Jagiellonia Białystok · PKO BP Ekstraklasa · sezon 3"]]) { const f = pismoKarty(g, u.kolumna, t, p), wysK = f.nad * 1.2 + f.nazwa * 1.12 * f.wiersze + f.pod * 1.3 * f.wierszePod + 4; ok(f.nazwa >= (u.kolumna < 330 ? 15 : 18) && f.pod >= 11, `${op}: karta „${t}” pismo ${f.nazwa} / ${f.pod}`); ok(wysK <= g.wys + (u.typ === "niski" ? 24 : 14), `${op}: karta „${t}” wyższa o ${(wysK - g.wys).toFixed(0)} px`); rosnie = Math.max(rosnie, wysK + 10 - g.wys); }
  ok(Math.min(g.graj, g.wys, k.wys1, k.wys2, u.maly.wys, u.okragly) >= (dotyk ? 44 : 40), `${op}: cel dotyku`); const szerKafla = (u.kolumna - (u.kolumnyKafli - 1) * u.odstep) / u.kolumnyKafli, szerMalego = (u.kolumna - 2 * u.odstep) / 3; ok(szerKafla >= 88 && szerMalego >= 84, `${op}: wąski kafel ${szerKafla.toFixed(0)} / ${szerMalego.toFixed(0)}`);
  ok(u.margines * 2 + u.kolumna <= W - B.lewo - B.prawo + 0.5, `${op}: kolumna szersza niż bezpieczna strefa`); const naglowek = u.gora + Math.max(u.logo.tarcza * 1.2, u.okragly); ok(u.logo.tarcza * 1.22 + u.logo.napis + u.okragly * 2.2 + u.margines * 2 <= (u.typ === "niski" ? u.kolumna + 2 * u.margines : W - B.lewo - B.prawo), `${op}: logo wchodzi na przyciski dźwięku`);
  if (H >= 360 && !(n === "losowe" && u.typ === "pion" && H < 560)) ok(naglowek + u.blok + rosnie + 4 <= H - B.gora - B.dol, `${op}: kafle nie mieszczą się w pierwszym widoku (${Math.round(naglowek + u.blok + rosnie)} z ${H - B.gora - B.dol})`);
  if (u.typ === "niski" && H >= 360 && W >= 640) ok(u.fakt >= 55, `${op}: „Czy wiesz” nie mieści trzech wierszy nad dolnym brzegiem (${u.fakt} px)`);
  const q = u.zawodnik; ok(Math.abs(q.szer / q.wys - PROPORCJE_ZAWODNIKA) < 0.01, `${op}: proporcje zdjęcia`); if (u.typ === "pion" && H >= 560) { const czubek = H - q.dol - q.wys * 0.885; ok(czubek >= B.gora + u.gora - 2, `${op}: głowa pod wyspą`); ok(q.szer <= W * 1.12, `${op}: zawodnik szerszy niż ekran`); }
  if (u.typ !== "pion") { const glowaL = q.srodek - q.szer * 0.12; ok(glowaL >= B.lewo + u.margines + u.kolumna - 2, `${op}: głowa za kaflami`); ok(q.srodek + q.szer * 0.12 <= W, `${op}: głowa poza ekranem`); }
}
ok(sezonTxt(2026) === "2026/27" && sezonTxt(2099) === "2099/00" && sezonTxt(3) === "2029/30", "sezon słownie");
console.log(`ekrany wejścia: ${okna.length} rozmiarów, ${ile} sprawdzeń\nWYNIK: ${zle ? zle + " błędów" : "OK"}`); process.exit(zle ? 1 : 0);
