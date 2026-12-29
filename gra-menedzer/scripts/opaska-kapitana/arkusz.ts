// Arkusz opaski kapitana (sesja 7, G41) — z MODUŁÓW GRY, nie rysowany ręcznie: świat gry (nowaGra), naszywki (naszywkaMeczu /
// naszywkiDlaRozgrywek jak futsalPlaza.naszywkiFP), opaska (strojMeczu → edycje.opaskaKapitana → znakiOpaski) i tekstura opaski
// z gry (three/wyglad3d2110.teksturaOpaskiKapitana — ta sama, którą dostaje mecz 3D, 360°, zdjęcie i Stroje).
// Uruchamia: node scripts/opaska-kapitana/arkusz.mjs (esbuild + Chrome bez okna). Wynik: window.__arkusz (JPEG data URL).
import { naszywkiDlaRozgrywek } from "../../src/engine/generatorNaszywek";
import { opaskaKapitana } from "../../src/engine/generatorBrandinguLig/edycje";
import { regulaOpaski } from "../../src/engine/generatorBrandinguLig/opaskaPrzepisy";
import { opaskaNaRekaw } from "../../src/engine/generatorNaszywek/rekawy";
import { strojMeczu, naszywkiProjektu, znakiOpaski } from "../../src/ui/naszywkiObraz";
import { teksturaOpaskiKapitana, type OpaskaKapitana3D } from "../../src/ui/three/wyglad3d2110";
import { herbKadryUri, KOMPLETY_2026 } from "../../src/engine/generatorReprezentacji/stroje";
import { barwyNarodowe } from "../../src/engine/generatorBrandinguLig/opaskaKlubowa";
import { kontrast, luminancja } from "../../src/engine/generatorNaszywek/rekawy";
import { kity } from "../../src/ui/strojeDane";
import { kolorRekawa } from "../../src/engine/generatorUbioru";
import type { PomiarPlanu } from "../../src/ui/three/opaskaZnaki";
import { wczytajHerbyFederacji } from "../../src/ui/reprezentacje/herbFederacji";
import { HERBY_FUTSAL } from "../../src/data/herbyFutsal";
import { tonWTon } from "../../src/engine/generatorBrandinguLig/opaskaKlubowa";
import type { StanGry } from "../../src/engine/types";
import { obwodkaHaftu, rysujZnakBezTla } from "../../src/ui/naszywkiWektorowe";

type Wiersz = { tytul: string; op: OpaskaKapitana3D; rekaw: string; status: string; kontrola?: string[]; d3?: { id: string; kit: { baza: string; dodatek: string; wzor: string } } };
// stan świata z Node (stanArkusza.ts — nowaGra + rozpocznijKariere), bo w przeglądarce dane gry wczytuje ui/zapis
const s: StanGry = await (await fetch(new URL("stan.json", import.meta.url))).json();
const po = (n: string) => Object.keys(s.kluby).find((id) => s.kluby[id].nazwa === n);
const naPoziomie = (p: number) => s.ligi.find((l) => l.poziom === p)?.kluby[0];
const kitKlubu = (id: string) => kity(s.kluby[id] as never).pole[0];
const rekawKitu = (k: { baza: string; dodatek: string; wzor: string; wyglad?: { rekawy?: { kolor?: string } } }) => kolorRekawa({ koszulka: k.baza, dodatek: k.dodatek, wzor: k.wzor, spodenki: k.baza, getry: k.baza, rekaw: k.wyglad?.rekawy?.kolor } as never);
const wiersze: Wiersz[] = []; const kontrole: string[] = [];
await wczytajHerbyFederacji(); // prawdziwe herby związków (w grze ładowane leniwie — jak EmblematFederacji)
function zKlubu(tytul: string, id: string | undefined, mecz?: unknown, data?: Date, d3?: string) {
  if (!id) { wiersze.push({ tytul: `${tytul} — brak klubu w świecie`, op: { kolor: "#444444", napis: "?" }, rekaw: "#888888", status: "—" }); return; }
  const sm = strojMeczu(s, mecz as never, id, { bezEdycji: true, data });
  const k = sm.opaski(true)!.kapitan!; const kit = kitKlubu(id); const rekaw = rekawKitu(kit);
  // (2) znak na opasce = naszywka prawego rękawu TEGO meczu (projekt.prawy[0] ← naszywkaMeczu)
  const zgodny = !k.znaki?.znakR || k.znaki.znakR.uri === sm.projekt.prawy[0]?.uri;
  kontrole.push(`${zgodny ? "OK" : "BŁĄD"} znak=rękaw: ${s.kluby[id].nazwa} / ${sm.naszywki.rozgrywki.nazwa} — ${sm.naszywki.naszywki.find((n) => n.miejsce === "rekawPrawy")?.nazwa ?? "bez naszywki rękawu"}`);
  wiersze.push({ tytul: `${tytul}: ${s.kluby[id].nazwa} — ${sm.naszywki.rozgrywki.nazwa}`, op: k, rekaw, status: `${sm.kapitan.status} · ${sm.kapitan.regula} · rękaw: ${sm.naszywki.naszywki.find((n) => n.miejsce === "rekawPrawy")?.nazwa ?? "—"}`,
    ...(d3 ? { d3: { id: d3, kit: { baza: kit.baza, dodatek: kit.dodatek, wzor: kit.wzor } } } : {}) });
}
const lech = po("Lech Poznań"), cra = po("Cracovia"), pod = po("Podhale Nowy Targ"), hut = po("Hutnik Kraków"), chr = po("Chrobry Głogów");
zKlubu("Ekstraklasa", lech, undefined, undefined, "lech_ekstraklasa"); zKlubu("Ekstraklasa", cra, undefined, undefined, "cracovia_ekstraklasa");
zKlubu("1. Liga", chr ?? naPoziomie(2)); zKlubu("2. Liga", hut ?? naPoziomie(3)); zKlubu("Podhale", pod);
zKlubu("IV liga", naPoziomie(5)); zKlubu("Klasa B", naPoziomie(8));
zKlubu("STS Puchar Polski", pod ?? naPoziomie(4), "STS Puchar Polski — 1/16 finału");
zKlubu("UEFA eliminacje", lech, "Liga Konferencji UEFA — 2. runda eliminacji");
zKlubu("UEFA faza ligowa", lech, "Liga Konferencji UEFA — Faza ligowa", undefined, "lech_uefa_faza");
zKlubu("11 listopada", cra, undefined, new Date(2026, 10, 11));
// kadry: herb z gry (strojMeczu → herbKadry: Polska herbKadryUri() jak na koszulce, inne — herb związku), barwy narodowe (barwyNarodowe)
for (const [kraj, repr, nazwa, kat, d3] of [["POL", "towarzyski", "Mecz towarzyski", "A", ""], ["POL", "eliminacjeMS", "Eliminacje MŚ 2030", "A", "polska_elms"], ["POL", "ligaNarodow", "Liga Narodów UEFA", "A", ""],
  ["POL", "turniejMS", "Mistrzostwa Świata FIFA — turniej finałowy", "A", ""], ["GER", "eliminacjeME", "Eliminacje ME 2028", "A", ""], ["ESP", "ligaNarodow", "Liga Narodów UEFA", "A", ""], ["POL", "eliminacjeU21", "Eliminacje ME U-21", "U21", ""]] as const) {
  const sm = strojMeczu(s, { rodzaj: "reprezentacja", repr, kraj, kat, nazwa } as never, lech!, { bezEdycji: true });
  const k = sm.opaski(true)!.kapitan!; const b = barwyNarodowe(kraj)!;
  if (kraj === "POL") kontrole.push(`${k.znaki?.herb?.uri === herbKadryUri() || (!k.znaki?.herb && sm.kapitan.regula === "kadraFifaFinal") ? "OK" : "BŁĄD"} godło=koszulka: Polska ${repr} — ${k.znaki?.herb ? "herbKadryUri()" : "bez herbu (przepis)"}`);
  const kit = kraj === "POL" ? KOMPLETY_2026[0] : { baza: b[0], dodatek: b[1], wzor: "jednolity" };
  wiersze.push({ tytul: `Kadra ${kraj === "POL" ? "Polska" : kraj}${kat !== "A" ? ` ${kat}` : ""} — ${nazwa}`, op: k, rekaw: kraj === "POL" ? rekawKitu(kit as never) : b[0], status: `${sm.kapitan.status} · ${sm.kapitan.regula} · barwy ${b.join("/")}`,
    ...(d3 ? { d3: { id: d3, kit: { baza: kit.baza, dodatek: kit.dodatek, wzor: kit.wzor } } } : {}) });
}
// futsal i plaża — naszywka jak futsalPlaza/umowy.naszywkiFP (naszywkiDlaRozgrywek, nazwaLigi „futsal:…”), herb sekcji z HERBY_FUTSAL
for (const [d, nazwa, druzyna, kol] of [["futsal", "Futsal Ekstraklasa", "Constract Olsztyn", ["#e30613", "#ffffff"]], ["plaza", "Ekstraklasa piłki plażowej", "Lech Poznań", ["#003b8e", "#ffffff"]]] as const) {
  const r = { rodzaj: "liga" as const, nazwa, poziom: 5, nazwaLigi: `${d}:${d === "futsal" ? "fEkstra" : "pEkstra"}|${s.sezon}|pl`, organizator: "PZPN" as const, sezon: s.sezon };
  const nm = naszywkiDlaRozgrywek(s as never, r, `fp:${d}:0`);
  const kap = opaskaKapitana(nm.rozgrywki, { barwy: [kol[0], kol[1]], druzyna: { id: `fp:${d}`, nazwa: druzyna } });
  const a = (HERBY_FUTSAL as Record<string, unknown>)[druzyna]; const hu = typeof a === "string" ? a : (a as { default?: string; uri?: string } | undefined)?.uri ?? (a as { default?: string } | undefined)?.default;
  const zn = znakiOpaski(kap, naszywkiProjektu(nm), hu ?? (d === "plaza" && lech ? strojMeczu(s, undefined as never, lech).opaski(true)?.kapitan?.znaki?.herb?.uri : undefined));
  wiersze.push({ tytul: `${d === "futsal" ? "Futsal" : "Plaża"}: ${druzyna} — ${nazwa}`, op: { kolor: kap.kolor, napis: kap.napis, obwodka: kap.obwodka, znak: kap.znak, znaki: zn, tlo: kap.tlo }, rekaw: kol[0], status: `${kap.status} · ${kap.regula}` });
}
// ten sam klub przed i po awansie (3. → 2. Liga)
{ const lg = s.ligi.find((l) => l.poziom === 4)!; const id = lg.kluby[0];
  zKlubu("Przed awansem", id);
  const l3 = s.ligi.find((l) => l.poziom === 3)!; lg.kluby = lg.kluby.filter((x) => x !== id); l3.kluby.push(id); s.kluby[id].poziom = 3;
  zKlubu("Po awansie", id); }

/** Kontrast „C” zmierzony na teksturze: piksele litery (kolor „C”) i pierścień wokół litery wokół niej (obwódka albo tło) —
 *  najniższy kontrast do najjaśniejszego/najciemniejszego piksela pierścienia; tło dalej (poza obwódką) — tylko podgląd. */
function zmierzC(im: HTMLCanvasElement, p: PomiarPlanu | undefined): { min: number; jasny: string; ciemny: string } | null {
  if (!p?.ramkaC) return null;
  const q = im.getContext("2d", { willReadFrequently: true } as CanvasRenderingContext2DSettings)!; const m = 16;
  const x0 = Math.max(0, Math.floor(p.ramkaC[0]) - m), y0 = Math.max(0, Math.floor(p.ramkaC[1]) - m), x1 = Math.min(im.width, Math.ceil(p.ramkaC[2]) + m), y1 = Math.min(im.height, Math.ceil(p.ramkaC[3]) + m);
  const w = x1 - x0, h = y1 - y0; const d = q.getImageData(x0, y0, w, h).data; const hex = (i: number) => "#" + [d[i], d[i + 1], d[i + 2]].map((v) => v.toString(16).padStart(2, "0")).join("");
  const dist = new Float32Array(w * h).fill(1e9);
  // maska litery: ta sama litera, macierz i krój co na teksturze (pomiar planu), na pustym płótnie
  const mk = document.createElement("canvas"); mk.width = w; mk.height = h; const mq = mk.getContext("2d", { willReadFrequently: true } as CanvasRenderingContext2DSettings)!;
  if (p.litera) { const L = p.litera; mq.setTransform(L.m[0], L.m[1], L.m[2], L.m[3], L.m[4] - x0, L.m[5] - y0); mq.font = L.font; mq.textAlign = "center"; mq.textBaseline = "middle"; mq.fillStyle = "#fff"; mq.fillText(L.napis, L.cx, 0); }
  const md = mq.getImageData(0, 0, w, h).data;
  for (let i = 0; i < w * h; i++) if (md[i * 4 + 3] > 127) dist[i] = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (x) dist[i] = Math.min(dist[i], dist[i - 1] + 1); if (y) dist[i] = Math.min(dist[i], dist[i - w] + 1); if (x && y) dist[i] = Math.min(dist[i], dist[i - w - 1] + 1.414); if (y && x < w - 1) dist[i] = Math.min(dist[i], dist[i - w + 1] + 1.414); }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; if (x < w - 1) dist[i] = Math.min(dist[i], dist[i + 1] + 1); if (y < h - 1) dist[i] = Math.min(dist[i], dist[i + w] + 1); if (x < w - 1 && y < h - 1) dist[i] = Math.min(dist[i], dist[i + w + 1] + 1.414); if (y < h - 1 && x) dist[i] = Math.min(dist[i], dist[i + w - 1] + 1.414); }
  let min = 99, jasny = "#000000", ciemny = "#ffffff";
  const r1 = p.litera?.obwodkaPx ? Math.max(3, p.litera.obwodkaPx - 2) : 12; // z obwódką — pierścień w obwódce (to ona jest tłem „C”), bez — tło do 12 px
  for (let i = 0; i < w * h; i++) if (dist[i] >= 2 && dist[i] <= r1) { const c = hex(i * 4), k = kontrast(c, p.kolorNapisu); if (k < min) min = k; if (luminancja(c) > luminancja(jasny)) jasny = c; if (luminancja(c) < luminancja(ciemny)) ciemny = c; }
  return { min, jasny, ciemny };
}
const doDataUri = async (u: string | undefined) => { if (!u || u.startsWith("data:")) return u; try { const b = await (await fetch(u)).blob(); return await new Promise<string>((ok) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.readAsDataURL(b); }); } catch { return u; } };

// ——— rysunek arkusza ———
const SZ = 1900, WYS_W = 230, NAGL = 70;
const c = document.createElement("canvas"); c.width = SZ; c.height = NAGL + wiersze.length * WYS_W + 20; const g = c.getContext("2d")!;
g.fillStyle = "#11151c"; g.fillRect(0, 0, c.width, c.height);
g.fillStyle = "#fff"; g.font = "700 26px Arial"; g.fillText("Opaska kapitana G41 — wzór gracza: tło w barwach drużyny + herb (znak wodny), na wierzchu „C” i znak rozgrywek — arkusz z modułów gry (2.1.27)", 20, 34);
g.font = "15px Arial"; g.fillStyle = "#aab"; g.fillText("kolumny: tekstura płasko (cały obwód) · zewnętrzna strona ramienia na rękawie z bliska · symulacja rozmiaru z kamery meczowej (ok. 12 i 6 px wysokości opaski, powiększone ×4 bez wygładzania) — tylko rozmiar; render 3D: opaska_kapitana_3d.jpg", 20, 58);
const d3: { id: string; tytul: string; kit: { baza: string; dodatek: string; wzor: string }; kap: OpaskaKapitana3D }[] = [];
async function main() {
  for (let i = 0; i < wiersze.length; i++) {
    const w = wiersze[i], y = NAGL + i * WYS_W;
    const nr = opaskaNaRekaw({ ...w.op, znak: w.op.znak ?? w.op.znaki }, w.rekaw);
    const o: OpaskaKapitana3D = { ...w.op, kolor: nr.kolor, kolor2: nr.kolor2, obwodkaNapisu: nr.obwodkaNapisu, kolorNapisu: nr.kolorNapisu, krawedz: nr.krawedz, obwodka: nr.obwodka, znak: w.op.znak ? { ...w.op.znak, kolor: nr.kolor === w.op.kolor ? w.op.znak.kolor : tonWTon(nr.kolor, 0.1) } : undefined };
    const t = teksturaOpaskiKapitana(o)!; await (t.userData.gotowa as Promise<unknown> | undefined);
    const im = t.image as HTMLCanvasElement;
    const pm = (t.userData.pomiar as (() => PomiarPlanu | undefined) | undefined)?.(); const mc = zmierzC(im, pm);
    if (mc) kontrole.push(`${mc.min >= 4.5 ? "OK" : "BŁĄD"} „C” ${mc.min.toFixed(2)}:1 (pierścień wokół litery: najjaśniejszy ${mc.jasny}, najciemniejszy ${mc.ciemny}) — ${w.tytul}`);
    if (w.d3) d3.push({ id: w.d3.id, tytul: w.tytul, kit: w.d3.kit, kap: { ...w.op, znaki: w.op.znaki ? { ...w.op.znaki, ...(w.op.znaki.herb ? { herb: { ...w.op.znaki.herb, uri: (await doDataUri(w.op.znaki.herb.uri))! } } : {}), ...(w.op.znaki.znakR ? { znakR: { ...w.op.znaki.znakR, uri: (await doDataUri(w.op.znaki.znakR.uri))!, ...(w.op.znaki.znakR.warianty ? { warianty: await Promise.all(w.op.znaki.znakR.warianty.map(async (x) => ({ ...x, uri: (await doDataUri(x.uri))! }))) } : {}) } } : {}) } : undefined } });
    // tekstura jest w układzie UV (lustro + odwrócenie w pionie) — do oglądania obrót o 180°
    const prosto = document.createElement("canvas"); prosto.width = im.width; prosto.height = im.height; const q = prosto.getContext("2d")!; q.translate(im.width, im.height); q.scale(-1, -1); q.drawImage(im, 0, 0);
    g.fillStyle = "#fff"; g.font = "700 17px Arial"; g.fillText(w.tytul, 20, y + 22); g.font = "14px Arial"; g.fillStyle = "#9cf"; g.fillText(`${w.status} · rękaw ${w.rekaw} · tło ${nr.kolor}${nr.kolor2 ? `/${nr.kolor2}` : " (jedna barwa — przepis)"} · do rękawu ${nr.kontrast.toFixed(2)}${nr.krawedz ? ` + krawędź ${nr.kontrastKrawedzi?.toFixed(1)}` : ""} · „C” ${mc ? `${mc.min.toFixed(1)}:1` : "—"}${nr.obwodkaNapisu ? " (obwódka)" : ""}`, 20, y + 42);
    // 1. płasko: cały obwód 1000×125
    g.drawImage(prosto, 20, y + 55, 1000, 125); g.strokeStyle = "#555"; g.strokeRect(20, y + 55, 1000, 125);
    // 2. na rękawie z bliska: wycinek zewnętrznej strony (u 0,10–0,40 → po obrocie 0,60–0,90), w proporcjach (sx), na tle rękawa
    const x0 = 1040, sw = 470, sh = 170; g.fillStyle = w.rekaw; g.fillRect(x0, y + 50, sw, sh);
    const u0 = 0.6, u1 = 0.9, srcW = (u1 - u0) * prosto.width, dh = 100, dw = Math.min(sw - 20, srcW / prosto.height * dh / 1.4);
    g.drawImage(prosto, u0 * prosto.width, 0, srcW, prosto.height, x0 + (sw - dw) / 2, y + 50 + (sh - dh) / 2, dw, dh);
    const gr = g.createLinearGradient(x0 + (sw - dw) / 2, 0, x0 + (sw + dw) / 2, 0); gr.addColorStop(0, "rgba(0,0,0,0.35)"); gr.addColorStop(0.5, "rgba(255,255,255,0.04)"); gr.addColorStop(1, "rgba(0,0,0,0.35)");
    g.fillStyle = gr; g.fillRect(x0 + (sw - dw) / 2, y + 50 + (sh - dh) / 2, dw, dh); // walec ramienia
    // 3. kamera: ta sama scena (rękaw + opaska) zmniejszona do 12 i 6 px wysokości opaski, powiększona ×4 bez wygładzania
    let xx = 1530;
    for (const px of [12, 6]) {
      const k = px / dh, mw = Math.max(2, Math.round(sw * k)), mh = Math.max(2, Math.round(sh * k));
      const m = document.createElement("canvas"); m.width = mw; m.height = mh; const mq = m.getContext("2d")!; mq.imageSmoothingQuality = "high"; mq.drawImage(c, x0, y + 50, sw, sh, 0, 0, mw, mh);
      g.imageSmoothingEnabled = false; g.drawImage(m, xx, y + 60, mw * 4, mh * 4); g.imageSmoothingEnabled = true;
      g.fillStyle = "#aab"; g.font = "12px Arial"; g.fillText(`${px} px`, xx, y + 60 + mh * 4 + 14); xx += mw * 4 + 14;
    }
  }
  Object.assign(window, { __kontrole: kontrole, __kap3d: d3 });
  (window as unknown as { __arkusz: string }).__arkusz = c.toDataURL("image/jpeg", 0.9);
}
// ——— sesja 7 (gracz 25.12): arkusz „naszywka rękawu = znak na opasce, 1:1” — INIT {"__tryb1do1":true}, STAN2=<ścieżka innego woj.> ———
// Lech i Cracovia (Ekstraklasa) + po 2 kluby z IV ligi, klasy B i PP ZPN z dwóch województw (STAN2=ścieżka1,ścieżka2). Naszywka rysowana jak w grze
// (wzorStroju: rysujZnakBezTla + obwodkaHaftu wg rękawu), opaska — tekstura z gry (teksturaOpaskiKapitana), plik obu — z strojMeczu.
async function arkusz1do1() {
  const swiaty: StanGry[] = []; for (const f of ["stan2.json", "stan3.json"]) { try { const r = await fetch(new URL(f, import.meta.url)); if (r.ok) swiaty.push(await r.json()); } catch { /* bez świata */ } }
  type W1 = { tytul: string; W: StanGry; id: string; mecz?: string };
  const lista: W1[] = [];
  if (lech) lista.push({ tytul: "Ekstraklasa (mistrz)", W: s, id: lech }); if (cra) lista.push({ tytul: "Ekstraklasa", W: s, id: cra });
  for (const W of swiaty.length ? swiaty : [s]) { // ligi ZPN i PP ZPN — światy prawdziwych ścieżek (województwo z danych), nie świat domyślny
    const lg = (p: number) => W.ligi.find((l) => (p === 8 ? /Klasa B/i.test(l.nazwa) : l.poziom === p)); // klasa B — po nazwie (szczebel różny w województwach)
    const woj = (id: string) => { const k = W.kluby[id] as { przynaleznosc?: { woj?: string }; woj?: string }; return k.przynaleznosc?.woj ?? k.woj ?? ""; };
    for (const [p, t] of [[5, "IV liga"], [8, "Klasa B"]] as const) for (const id of (lg(p)?.kluby ?? []).slice(0, 2)) lista.push({ tytul: `${t} (${woj(id)})`, W, id });
    for (const id of [lg(5)?.kluby[2], lg(8)?.kluby[2]].filter((x): x is string => !!x)) lista.push({ tytul: `PP ZPN (${woj(id)})`, W, id, mecz: "Puchar Polski (ZPN) — 1. runda" });
  }
  const WY = 196, NG = 76; const C = document.createElement("canvas"); C.width = 1900; C.height = NG + lista.length * WY + 20; const G = C.getContext("2d")!;
  G.fillStyle = "#11151c"; G.fillRect(0, 0, C.width, C.height); G.fillStyle = "#fff"; G.font = "700 26px Arial";
  G.fillText("Naszywka prawego rękawu = znak rozgrywek na opasce kapitana, 1:1 — jedne rozgrywki, jeden znak (arkusz z modułów gry, 2.1.27)", 20, 34);
  G.font = "15px Arial"; G.fillStyle = "#aab"; G.fillText("kolumny: naszywka na rękawie (jak wzorStroju: plik + obwódka haftu wg tkaniny) · opaska płasko (tekstura z gry) · opaska na rękawie z bliska · plik naszywki / plik znaku opaski", 20, 60);
  const wczytaj = (u: string) => new Promise<HTMLImageElement | null>((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = u; });
  const plikRoz = new Map<string, Set<string>>(); const nazwaPliku = (u?: string) => (!u ? "—" : u.startsWith("data:") ? `data:… (${u.length} zn.)` : u.split("/").pop()!);
  for (let i = 0; i < lista.length; i++) {
    const { tytul, W, id, mecz } = lista[i]; const y = NG + i * WY;
    const sm = strojMeczu(W, mecz as never, id, { bezEdycji: true }); const k = sm.opaski(true)!.kapitan!;
    const kit = kity(W.kluby[id] as never).pole[0]; const rekaw = rekawKitu(kit);
    const n = sm.projekt.prawy[0]; const zn = k.znaki?.znakR?.uri; const roz = `${sm.naszywki.rozgrywki.rodzaj}|${sm.naszywki.rozgrywki.rodzaj === "pucharZPN" ? "" : sm.naszywki.rozgrywki.nazwaLigi ?? ""}|${/\(([^)]+)\)/.exec(tytul.replace(" (mistrz)", ""))?.[1] ?? ""}`;
    const zgodny = !!n && zn === n.uri; kontrole.push(`${zgodny ? "OK" : "BŁĄD"} naszywka = opaska: ${W.kluby[id].nazwa} / ${sm.naszywki.rozgrywki.nazwa} — ${nazwaPliku(n?.uri)}`);
    const zb = plikRoz.get(sm.naszywki.rozgrywki.nazwa + "|" + roz) ?? new Set<string>(); if (zn) zb.add(zn); plikRoz.set(sm.naszywki.rozgrywki.nazwa + "|" + roz, zb);
    G.fillStyle = "#fff"; G.font = "700 17px Arial"; G.fillText(`${tytul}: ${W.kluby[id].nazwa} — ${sm.naszywki.rozgrywki.nazwa}`, 20, y + 22);
    G.font = "14px Arial"; G.fillStyle = zgodny ? "#8f8" : "#f88"; G.fillText(`rękaw: ${sm.naszywki.naszywki.find((x) => x.miejsce === "rekawPrawy")?.nazwa ?? "—"} · plik naszywki ${nazwaPliku(n?.uri)} · plik znaku opaski ${nazwaPliku(zn)} · ${zgodny ? "TEN SAM PLIK" : "RÓŻNE"}`, 20, y + 42);
    // 1. naszywka na rękawie (kwadrat tkaniny 150 × 130)
    G.fillStyle = rekaw; G.fillRect(20, y + 54, 170, 130);
    if (n) { const im = await wczytaj(n.uri); if (im) { let h = 92, w = h * n.prop; if (w > 150) { w = 150; h = w / n.prop; } rysujZnakBezTla(G, im, 20 + (170 - w) / 2, y + 54 + (130 - h) / 2, w, h, n.pole ? null : obwodkaHaftu(n.kolor, rekaw), !!n.pole); } }
    // 2. opaska płasko i 3. na rękawie z bliska (jak w głównym arkuszu)
    const nr = opaskaNaRekaw({ ...k, znak: k.znak ?? k.znaki }, rekaw);
    const o: OpaskaKapitana3D = { ...k, kolor: nr.kolor, kolor2: nr.kolor2, obwodkaNapisu: nr.obwodkaNapisu, kolorNapisu: nr.kolorNapisu, krawedz: nr.krawedz, obwodka: nr.obwodka, znak: k.znak ? { ...k.znak, kolor: nr.kolor === k.kolor ? k.znak.kolor : tonWTon(nr.kolor, 0.1) } : undefined };
    const t = teksturaOpaskiKapitana(o)!; await (t.userData.gotowa as Promise<unknown> | undefined); const im = t.image as HTMLCanvasElement;
    const pr = document.createElement("canvas"); pr.width = im.width; pr.height = im.height; const q = pr.getContext("2d")!; q.translate(im.width, im.height); q.scale(-1, -1); q.drawImage(im, 0, 0);
    G.drawImage(pr, 210, y + 64, 880, 110); G.strokeStyle = "#555"; G.strokeRect(210, y + 64, 880, 110);
    const x0 = 1110, sw = 470, sh = 140; G.fillStyle = rekaw; G.fillRect(x0, y + 50, sw, sh);
    const u0 = 0.6, u1 = 0.9, srcW = (u1 - u0) * pr.width, dh = 96, dw = Math.min(sw - 20, srcW / pr.height * dh / 1.4);
    G.drawImage(pr, u0 * pr.width, 0, srcW, pr.height, x0 + (sw - dw) / 2, y + 50 + (sh - dh) / 2, dw, dh);
    const gr = G.createLinearGradient(x0 + (sw - dw) / 2, 0, x0 + (sw + dw) / 2, 0); gr.addColorStop(0, "rgba(0,0,0,0.35)"); gr.addColorStop(0.5, "rgba(255,255,255,0.04)"); gr.addColorStop(1, "rgba(0,0,0,0.35)");
    G.fillStyle = gr; G.fillRect(x0 + (sw - dw) / 2, y + 50 + (sh - dh) / 2, dw, dh);
    G.fillStyle = "#aab"; G.font = "13px Arial"; G.fillText(`opaska ${nr.kolor}${nr.kolor2 ? `/${nr.kolor2}` : ""} · rękaw ${rekaw}`, 1600, y + 80); G.fillText(`${sm.kapitan.regula} · ${sm.kapitan.status}`, 1600, y + 100);
  }
  for (const [r, z] of plikRoz) kontrole.push(`${z.size <= 1 ? "OK" : "BŁĄD"} jeden znak na rozgrywki: ${r.split("|")[0]} — ${z.size} plik(i)`);
  Object.assign(window, { __kontrole: kontrole, __kap3d: [] });
  (window as unknown as { __arkusz: string }).__arkusz = C.toDataURL("image/jpeg", 0.9);
}
((window as unknown as { __tryb1do1?: boolean }).__tryb1do1 ? arkusz1do1() : main()).catch((e) => { (window as unknown as { __blad: string }).__blad = String(e?.stack ?? e); });
