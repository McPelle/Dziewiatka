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
import { barwyKlubu } from "../../src/data/barwy";
import { herbKadryUri } from "../../src/engine/generatorReprezentacji/stroje";
import { HERBY_FUTSAL } from "../../src/data/herbyFutsal";
import { tonWTon } from "../../src/engine/generatorBrandinguLig/opaskaKlubowa";
import type { StanGry } from "../../src/engine/types";

type Wiersz = { tytul: string; op: OpaskaKapitana3D; rekaw: string; status: string };
// stan świata z Node (stanArkusza.ts — nowaGra + rozpocznijKariere), bo w przeglądarce dane gry wczytuje ui/zapis
const s: StanGry = await (await fetch(new URL("stan.json", import.meta.url))).json();
const po = (n: string) => Object.keys(s.kluby).find((id) => s.kluby[id].nazwa === n);
const naPoziomie = (p: number) => s.ligi.find((l) => l.poziom === p)?.kluby[0];
const barwy = (id: string) => (s.kluby[id] as { barwyWlasne?: [string, string] }).barwyWlasne ?? barwyKlubu(s.kluby[id].nazwa);
const wiersze: Wiersz[] = [];
function zKlubu(tytul: string, id: string | undefined, mecz?: unknown, data?: Date) {
  if (!id) { wiersze.push({ tytul: `${tytul} — brak klubu w świecie`, op: { kolor: "#444444", napis: "?" }, rekaw: "#888888", status: "—" }); return; }
  const sm = strojMeczu(s, mecz as never, id, { bezEdycji: true, data });
  const k = sm.opaski(true)!.kapitan!; const rekaw = barwy(id)[0];
  wiersze.push({ tytul: `${tytul}: ${s.kluby[id].nazwa} — ${sm.naszywki.rozgrywki.nazwa}`, op: k, rekaw, status: `${sm.kapitan.status} · ${sm.kapitan.regula}` });
}
const lech = po("Lech Poznań"), cra = po("Cracovia"), pod = po("Podhale Nowy Targ"), hut = po("Hutnik Kraków");
zKlubu("Ekstraklasa", lech); zKlubu("Ekstraklasa", cra);
zKlubu("1. Liga", naPoziomie(2)); zKlubu("2. Liga", hut ?? naPoziomie(3)); zKlubu("3. Liga", naPoziomie(4)); zKlubu("Podhale", pod);
zKlubu("IV liga", naPoziomie(5)); zKlubu("Klasa B", naPoziomie(8));
zKlubu("STS Puchar Polski", pod ?? naPoziomie(4), "STS Puchar Polski — 1/16 finału");
zKlubu("UEFA eliminacje", lech, "Liga Konferencji UEFA — 2. runda eliminacji");
zKlubu("UEFA faza ligowa", lech, "Liga Konferencji UEFA — Faza ligowa");
zKlubu("11 listopada", cra, undefined, new Date(2026, 10, 11));
// kadra: Polska (eliminacje MŚ — UEFA/FIFA), herb jak na koszulce (herbKadryUri)
{ const id = lech!; const sm = strojMeczu(s, { rodzaj: "reprezentacja", repr: "eliminacjeMS", kraj: "POL", nazwa: "Eliminacje MŚ 2030" } as never, id, { bezEdycji: true, herbOpaski: herbKadryUri() });
  wiersze.push({ tytul: `Kadra: Polska — ${sm.naszywki.rozgrywki.nazwa}`, op: sm.opaski(true)!.kapitan!, rekaw: "#ffffff", status: `${sm.kapitan.status} · ${sm.kapitan.regula}` }); }
// futsal i plaża — naszywka jak futsalPlaza/umowy.naszywkiFP (naszywkiDlaRozgrywek, nazwaLigi „futsal:…”), herb sekcji z HERBY_FUTSAL
for (const [d, nazwa, druzyna, kol] of [["futsal", "Futsal Ekstraklasa", "Constract Olsztyn", ["#e30613", "#ffffff"]], ["plaza", "Ekstraklasa piłki plażowej", "Lech Poznań", ["#003b8e", "#ffffff"]]] as const) {
  const r = { rodzaj: "liga" as const, nazwa, poziom: 5, nazwaLigi: `${d}:${d === "futsal" ? "fEkstra" : "pEkstra"}|${s.sezon}|pl`, organizator: "PZPN" as const, sezon: s.sezon };
  const nm = naszywkiDlaRozgrywek(s as never, r, `fp:${d}:0`);
  const kap = opaskaKapitana(nm.rozgrywki, { barwy: [kol[0], kol[1]], druzyna: { id: `fp:${d}`, nazwa: druzyna } });
  const a = (HERBY_FUTSAL as Record<string, unknown>)[druzyna]; const hu = typeof a === "string" ? a : (a as { default?: string; uri?: string } | undefined)?.uri ?? (a as { default?: string } | undefined)?.default;
  const zn = znakiOpaski(kap, naszywkiProjektu(nm), hu ?? (d === "plaza" && lech ? strojMeczu(s, undefined as never, lech).opaski(true)?.kapitan?.znaki?.herb?.uri : undefined));
  wiersze.push({ tytul: `${d === "futsal" ? "Futsal" : "Plaża"}: ${druzyna} — ${nazwa}`, op: { kolor: kap.kolor, napis: kap.napis, obwodka: kap.obwodka, znak: kap.znak, znaki: zn }, rekaw: kol[0], status: `${kap.status} · ${kap.regula}` });
}
// ten sam klub przed i po awansie (3. → 2. Liga)
{ const lg = s.ligi.find((l) => l.poziom === 4)!; const id = pod && s.kluby[pod].poziom === 4 ? pod : lg.kluby[0];
  zKlubu("Przed awansem", id);
  const l3 = s.ligi.find((l) => l.poziom === 3)!; lg.kluby = lg.kluby.filter((x) => x !== id); l3.kluby.push(id); s.kluby[id].poziom = 3;
  zKlubu("Po awansie", id); }

// ——— rysunek arkusza ———
const SZ = 1900, WYS_W = 230, NAGL = 70;
const c = document.createElement("canvas"); c.width = SZ; c.height = NAGL + wiersze.length * WYS_W + 20; const g = c.getContext("2d")!;
g.fillStyle = "#11151c"; g.fillRect(0, 0, c.width, c.height);
g.fillStyle = "#fff"; g.font = "700 26px Arial"; g.fillText("Opaska kapitana G41 — arkusz z modułów gry (sesja 7, 25.12.2026)", 20, 34);
g.font = "15px Arial"; g.fillStyle = "#aab"; g.fillText("kolumny: tekstura płasko (cały obwód) · zewnętrzna strona ramienia na rękawie z bliska · symulacja rozmiaru z kamery meczowej (ok. 12 i 6 px wysokości opaski, powiększone ×4 bez wygładzania) — tylko rozmiar, bez renderu 3D", 20, 58);
async function main() {
  for (let i = 0; i < wiersze.length; i++) {
    const w = wiersze[i], y = NAGL + i * WYS_W;
    const nr = opaskaNaRekaw({ ...w.op, znak: w.op.znak ?? w.op.znaki }, w.rekaw);
    const o: OpaskaKapitana3D = { ...w.op, kolor: nr.kolor, kolorNapisu: nr.kolorNapisu, krawedz: nr.krawedz, obwodka: nr.obwodka, znak: w.op.znak ? { ...w.op.znak, kolor: nr.kolor === w.op.kolor ? w.op.znak.kolor : tonWTon(nr.kolor, 0.1) } : undefined };
    const t = teksturaOpaskiKapitana(o)!; await (t.userData.gotowa as Promise<unknown> | undefined);
    const im = t.image as HTMLCanvasElement;
    // tekstura jest w układzie UV (lustro + odwrócenie w pionie) — do oglądania obrót o 180°
    const prosto = document.createElement("canvas"); prosto.width = im.width; prosto.height = im.height; const q = prosto.getContext("2d")!; q.translate(im.width, im.height); q.scale(-1, -1); q.drawImage(im, 0, 0);
    g.fillStyle = "#fff"; g.font = "700 17px Arial"; g.fillText(w.tytul, 20, y + 22); g.font = "14px Arial"; g.fillStyle = "#9cf"; g.fillText(`status: ${w.status} · rękaw ${w.rekaw} · opaska ${nr.kolor} · kontrast do rękawu ${nr.kontrast.toFixed(2)}${nr.krawedz ? " (krawędź)" : ""}`, 20, y + 42);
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
  (window as unknown as { __arkusz: string }).__arkusz = c.toDataURL("image/jpeg", 0.9);
}
main().catch((e) => { (window as unknown as { __blad: string }).__blad = String(e?.stack ?? e); });
