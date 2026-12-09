// Harness arkusza kołnierzy (przeglądarka): miniatury stroj3d (ten sam GLSL co mecz — kolnierz3d.ts) z kadrem na dekolt.
// Lista: ?lista=lista.json (scripts/kolnierze/lista.ts). Wynik: window.__arkusz = { gotowe, arkusze: dataURL[], bledy }.
import { stroj3dTeraz } from "../../src/ui/three/stroj3d";
import { portret3dTeraz } from "../../src/ui/three/twarz3d";

type Poz = { opis: string; baza: string; dodatek: string; wzor: string; kod: string; tekst: string };
const w = window as unknown as { __arkusz: { gotowe: boolean; arkusze: string[]; bledy: string[]; n: number } };
w.__arkusz = { gotowe: false, arkusze: [], bledy: [], n: 0 };
const KOL = 4, KW = 300, KH = 250, NA = 24;
const obraz = (u: string) => new Promise<HTMLImageElement>((ok, zle) => { const i = new Image(); i.onload = () => ok(i); i.onerror = zle; i.src = u; });
function zawin(g: CanvasRenderingContext2D, t: string, x: number, y: number, max: number, lh: number) {
  let l = ""; for (const s of t.split(" ")) { const n = l ? l + " " + s : s; if (g.measureText(n).width > max && l) { g.fillText(l, x, y); y += lh; l = s; } else l = n; } if (l) g.fillText(l, x, y);
}
(async () => {
  const q = new URLSearchParams(location.search);
  const lista: Poz[] = await (await fetch(q.get("lista") ?? "lista.json")).json();
  for (let a = 0; a < lista.length; a += NA) {
    const cz = lista.slice(a, a + NA), wier = Math.ceil(cz.length / KOL);
    const c = document.createElement("canvas"); c.width = KOL * KW; c.height = wier * KH; const g = c.getContext("2d")!;
    g.fillStyle = "#0f1a2e"; g.fillRect(0, 0, c.width, c.height);
    for (let i = 0; i < cz.length; i++) {
      const p = cz[i], x = (i % KOL) * KW, y = Math.floor(i / KOL) * KH;
      try {
        const u = await stroj3dTeraz({ baza: p.baza, dodatek: p.dodatek, wzor: p.wzor, kolnierz: p.kod, tylkoKoszulka: true, piksele: 1100 });
        if (!u) throw new Error("brak obrazu");
        const im = await obraz(u), sx = im.width * 0.3, sy = im.height * 0.0, sw = im.width * 0.4, sh = sw * 0.62;
        g.drawImage(im, sx, sy, sw, sh, x + 4, y + 4, KW - 8, (KW - 8) * 0.62);
      } catch (e) { w.__arkusz.bledy.push(`${p.opis}: ${String(e)}`); }
      g.fillStyle = "#e8eef8"; g.font = "bold 11px sans-serif"; zawin(g, p.opis, x + 6, y + 196, KW - 12, 12);
      g.fillStyle = "#9fb3cc"; g.font = "10px sans-serif"; zawin(g, p.tekst, x + 6, y + 222, KW - 12, 11);
      w.__arkusz.n++;
    }
    w.__arkusz.arkusze.push(c.toDataURL("image/png"));
  }
  // portrety (twarz3d): ten sam kołnierz na koszulce portretu — co 4. pozycja listy, 12 sztuk
  const por = lista.filter((_, i) => i % 4 === 0).slice(0, 12);
  if (por.length) {
    const c = document.createElement("canvas"); c.width = KOL * KW; c.height = Math.ceil(por.length / KOL) * KH; const g = c.getContext("2d")!;
    g.fillStyle = "#0f1a2e"; g.fillRect(0, 0, c.width, c.height);
    for (let i = 0; i < por.length; i++) {
      const p = por[i], x = (i % KOL) * KW, y = Math.floor(i / KOL) * KH;
      try {
        const u = await portret3dTeraz({ seed: `kol${i}`, wiek: 26, kraj: "Polska", stroj: { baza: p.baza, dodatek: p.dodatek, wzor: p.wzor, kolnierz: p.kod } });
        if (!u) throw new Error("brak portretu");
        const im = await obraz(u), sk = Math.min((KW - 8) / im.width, 200 / im.height);
        g.drawImage(im, x + (KW - im.width * sk) / 2, y + 2, im.width * sk, im.height * sk);
      } catch (e) { w.__arkusz.bledy.push(`portret ${p.opis}: ${String(e)}`); }
      g.fillStyle = "#e8eef8"; g.font = "bold 10px sans-serif"; zawin(g, p.opis, x + 6, y + 214, KW - 12, 11);
      g.fillStyle = "#9fb3cc"; g.font = "9px sans-serif"; zawin(g, p.tekst, x + 6, y + 236, KW - 12, 10);
    }
    w.__arkusz.arkusze.push(c.toDataURL("image/png"));
  }
  w.__arkusz.gotowe = true;
})().catch((e) => { w.__arkusz.bledy.push(String(e)); w.__arkusz.gotowe = true; });
