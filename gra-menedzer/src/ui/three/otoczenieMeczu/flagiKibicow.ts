// OTOCZENIE MECZU 3D — flagi kibiców (wydzielone 1:1 ze starej sceny three/Mecz3D, 2.1.24): jedna flaga (płótno z prawdziwym
// wyglądem flagi z engine/flagi → ui/flagaRysunek: napis, barwy, układ pól, symbol, herb) falująca w shaderze i oflagowanie
// trybun meczu (płot młyna, barierka trybuny głównej, zgody/układy, klatka gości, flagi na kijach). Używają: stara scena Mecz3D
// i hak otoczenia nowej sceny (three/otoczenieNowejSceny). Zachowanie i pozycje — bez zmian względem Mecz3D.
import { podobneBarwy } from "../../../data/barwy";
import * as THREE from "three";
import type { MeczLive } from "../../../engine/meczNaZywo";
import type { Flaga } from "../../../engine/flagi";
import { tekstZAliasami } from "../../../data/aliasyNazwKlubow";
import { rysujFlage, proporcjaFlagi, naFontyFlag, naHerbFlagi } from "../../flagaRysunek";
import { plotnaBarierki, plotnaMlyna, type OpcjePlocien, type PlotnaMeczu, flagaEkipy } from "./plotnaMlyna";
import { czytelnaZObuStron, type Obrys } from "../zasoby/naTrybunie";

/** Flaga kibiców: płótno w proporcji flagi (płot 4:1, transparent 6:1, sektorówka / flaga na kiju 1,5:1), falująca na wietrze
 *  i przy dopingu (wspólny czas `uFlagi`). Bez `f` — dawna flaga z napisem w barwach (k1, k2), `druga` — flaga zgody pół na pół. */
export function flagaKibicow(uFlagi: { value: number }, tekst: string, k1: string, k2: string, w: number, druga?: [string, string], f?: Flaga, herbUri?: string): THREE.Mesh {
  const prop = f ? Math.min(6, Math.max(1.5, proporcjaFlagi(f))) : 4; // płot 4:1, transparent 6:1, sektorówka / flaga na kiju 1,5:1
  const c = document.createElement("canvas"); c.width = 384; c.height = Math.round(384 / prop); const g = c.getContext("2d")!;
  if (f) rysujFlage(g, f, 384, c.height); else {
  g.fillStyle = k1; g.fillRect(0, 0, 384, 96); g.fillStyle = k2; g.fillRect(0, 0, 384, 16); g.fillRect(0, 80, 384, 16);
  if (druga) { g.fillStyle = druga[0]; g.fillRect(192, 0, 192, 96); g.fillStyle = druga[1]; g.fillRect(192, 0, 192, 16); g.fillRect(192, 80, 192, 16); g.fillStyle = "#ffffff"; g.fillRect(189, 0, 6, 96); } // flaga zgody — pół na pół
  const jasny = new THREE.Color(k1); g.fillStyle = jasny.r * 0.3 + jasny.g * 0.59 + jasny.b * 0.11 > 0.55 ? "#111" : "#fff";
  // 2.1.24: napis flagi bez ucinania po 24 znakach (krój zmniejszany do szerokości płótna)
  { const tf = tekstZAliasami(tekst); let px = tf.length > 16 ? 28 : 38; g.font = `bold ${px}px Arial`; while (g.measureText(tf).width > 368 && px > 16) { px -= 1; g.font = `bold ${px}px Arial`; }
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(tf, 192, 50, 368); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  let herbIm: HTMLImageElement | null = null;
  if (f) naFontyFlag(f, () => { rysujFlage(g, f, 384, c.height, herbIm); t.needsUpdate = true; });
  if (f) naHerbFlagi(f, herbUri, (im) => { herbIm = im; rysujFlage(g, f, 384, c.height, im); t.needsUpdate = true; }); // herb klubu z assets zamiast tarczy // krój gotyk/pędzel: odrysuj po wczytaniu fontu
  // flaga falująca na wietrze / przy dopingu (wierzchołki przesuwane w shaderze, wspólny czas)
  const mf = new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide });
  mf.onBeforeCompile = (sh) => { sh.uniforms.uCzasF = uFlagi; sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float uCzasF;").replace("#include <begin_vertex>", `#include <begin_vertex>
float fw = (position.x / ${w.toFixed(2)} + 0.5); transformed.z += sin(uCzasF * 3.1 + position.x * 2.2 + position.y * 1.5) * 0.09 * fw + sin(uCzasF * 5.3 + position.x * 4.0) * 0.03 * fw; transformed.y += sin(uCzasF * 2.0 + position.x) * 0.03 * fw;`); };
  mf.customProgramCacheKey = () => "flaga" + w.toFixed(2);
  czytelnaZObuStron(mf); // napis czytelny także od tyłu (kamera TV za barierką trybuny głównej)
  return new THREE.Mesh(new THREE.PlaneGeometry(w, w / prop, 10, 2), mf);
}

export interface OpcjeOflagowania {
  m: Pick<MeczLive, "kultura" | "wsparcie" | "zgodaMecz">; DL: number; SZ: number; uFlagi: { value: number };
  herbDom?: string; herbGosc?: string; /** młyn gospodarzy (obrys trybuny) */ obrysMlyna: () => Obrys | undefined; sektorGosci: boolean; /** strona sektora gości: 1 — x > 0, −1 — x < 0 */ zg?: number;
  /** limit (telefon, profil lekki): flag na płocie i barierce gospodarzy / flag na kijach w młynie; brak = jak w Mecz3D */ maks?: { plot?: number; kije?: number };
  /** 2.2.0: młyn i klatka gości z ciągłą ścianą płócien i ludźmi przy kijach (plotnaMlyna); brak albo bez tłumu — dawne oflagowanie barierki */ plotna?: Omit<OpcjePlocien, "dom" | "gosc" | "uCzas" | "DL" | "SZ"> & { barwyDom: [string, string]; barwyGosc: [string, string]; klubDom: string; klubGosc: string; miastoDom?: string; miastoGosc?: string; /** herb klubu po nazwie (płótna przyjaciół) */ herbKlubu?: (nazwa: string) => string | undefined }; naPlotna?: (p: PlotnaMeczu) => void;
}

/** ZG3: przyjaciele w tych samych barwach co gospodarze — ich płótno i szaliki mają odwrócone tło, żeby było je widać. */
const odroznij = (k: [string, string], swoje: [string, string]): [string, string] => (podobneBarwy(k[0], swoje[0]) ? [k[1], k[0]] : k);
/** Oflagowanie trybun: flagi dzielnic, fanklubów i grup — gospodarze za bramką i wzdłuż trybuny głównej, goście na płocie klatki;
 *  zgody / układy, flagi na kijach w młynie i w klatce gości. Dodaje do `cel` (scena); zwraca dodane obiekty. */
export function oflagujTrybuny(cel: THREE.Object3D, o: OpcjeOflagowania): THREE.Object3D[] {
  const { m, DL, SZ, uFlagi, herbDom, herbGosc, obrysMlyna, sektorGosci } = o, zg = o.zg ?? 1; const dodane: THREE.Object3D[] = [];
  const add = (x: THREE.Object3D) => { cel.add(x); dodane.push(x); };
  const flagaMesh = (tekst: string, k1: string, k2: string, w: number, druga?: [string, string], f?: Flaga, herbUri?: string) => flagaKibicow(uFlagi, tekst, k1, k2, w, druga, f, herbUri);
  if (!m.kultura) return dodane;
  if (o.plotna) { const q = o.plotna, zg = (l: { nazwa: string; kolory: [string, string] }[] | undefined): Flaga[] => (l ?? []).map((w) => flagaEkipy(w.nazwa, odroznij(w.kolory, l === (m.wsparcie?.gosc as never) ? q.barwyGosc : q.barwyDom))), naKiju = (l: { nazwa: string; kolory: [string, string] }[] | undefined, gosc: boolean) => (l ?? []).map((w, nr) => { const k = odroznij(w.kolory, gosc ? q.barwyGosc : q.barwyDom); return { gosc, nr, flaga: flagaEkipy(w.nazwa, k, true) }; }), wg = (t: (f: Flaga) => boolean, l: Flaga[]) => [...l.filter(t), ...l.filter((f) => !t(f))];
    /* mecz zgody: jeden płot, płótna obu klubów na przemian; klatka gości pusta */ const razem = !!m.zgodaMecz, naPrzemian: Flaga[] = []; if (razem) for (let i = 0; i < Math.max(m.kultura.dom.flagi.length, m.kultura.gosc.flagi.length); i++) for (const f of [m.kultura.dom.flagi[i], m.kultura.gosc.flagi[i]]) if (f) naPrzemian.push(f); /* wspólne płótno obu klubów wisi pierwsze, za nim flagi przyjaciół (układ trójstronny) */ if (razem) { const kr = (n: string) => (n.split(" ").filter((w) => w.length > 2)[0] ?? n).toUpperCase(), [a, b] = [kr(q.klubDom), kr(q.klubGosc)], i = naPrzemian.findIndex((f) => f.typ === "zgoda" && f.tekst.includes(a) && f.tekst.includes(b)), w = i >= 0 ? naPrzemian.splice(i, 1)[0] : { tekst: `${a} – ${b}`, typ: "zgoda" as const, kolory: q.barwyDom, kolory2: q.barwyGosc }; naPrzemian.unshift(w); const inni = new Map([...(m.wsparcie?.dom ?? []), ...(m.wsparcie?.gosc ?? [])].map((x) => [x.nazwa, x])); naPrzemian.splice(3, 0, ...zg([...inni.values()].slice(0, 3) as never)); }
    const pm = plotnaMlyna(cel, { stadion: q.stadion, lekki: q.lekki, ziarno: q.ziarno, DL, SZ, uCzas: uFlagi, herbKlubu: q.herbKlubu, ekipy: [...naKiju(m.wsparcie?.dom as never, false), ...(razem ? [] : naKiju(m.wsparcie?.gosc as never, true))], dom: { flagi: razem ? naPrzemian : [...m.kultura.dom.flagi.slice(0, 2), ...zg(m.wsparcie?.dom as never), ...m.kultura.dom.flagi.slice(2)] /* flagi obecnych ekip przed flagami innych zgód */, ...(razem ? { goscie: { flagi: new Set(m.kultura.gosc.flagi), herb: herbGosc } } : {}), barwy: q.barwyDom, klub: q.klubDom, miasto: q.miastoDom, herb: herbDom }, gosc: sektorGosci && !razem ? { flagi: ((l, z) => [...l.slice(0, 1), ...z.slice(0, 1), ...l.slice(1), ...z.slice(1)])(wg((f) => f.typ === "ekipa", m.kultura.gosc.flagi), zg(m.wsparcie?.gosc as never)) /* PK46: flaga przyjaciół zaraz za główną, płot gości jest krótki */, barwy: q.barwyGosc, klub: q.klubGosc, miasto: q.miastoGosc, herb: herbGosc } : undefined });
    if (pm) { dodane.push(...pm.obiekty); o.naPlotna?.(pm); return dodane; } }
  // mały obiekt bez młyna (klasa A i B): 1–3 płótna zawieszone na barierce boiska od strony widzów, wiązane do rury (1,05 m)
  if (o.plotna && m.kultura.dom.flagi.length <= 9) { const q = o.plotna, pm = plotnaBarierki(cel, { stadion: q.stadion, lekki: q.lekki, ziarno: q.ziarno, DL, SZ, uCzas: uFlagi, dom: { flagi: m.kultura.dom.flagi, barwy: q.barwyDom, klub: q.klubDom, herb: herbDom } }); if (pm) { dodane.push(...pm.obiekty); o.naPlotna?.(pm); return dodane; } }
  const fd = o.maks?.plot != null ? m.kultura.dom.flagi.slice(0, o.maks.plot) : m.kultura.dom.flagi;
  // płot młyna za bramką (2 rzędy po 15) + barierka trybuny głównej (2 rzędy po 20)
  fd.forEach((f, i) => {
    const fl = flagaMesh(f.tekst, f.kolory[0], f.kolory[1], 3.6, f.kolory2, f.wyglad?.ks === "kij" || f.wyglad?.ks === "sektorowka" ? { ...f, wyglad: { ...f.wyglad, ks: "plot" } } : f, herbDom); // na płocie: wygląd prawdziwej flagi w proporcji płotu
    const zaBramka = i % 3 !== 2, nr = zaBramka ? Math.floor(i / 3) * 2 + (i % 3) : Math.floor(i / 3);
    if (zaBramka) { const rz = Math.floor(nr / 15), poz = nr % 15; fl.position.set(zg * (-DL / 2 - 6.6 - rz * 0.6), 1.2 + rz * 1.15, -28 + poz * 4); fl.rotation.y = (zg * Math.PI) / 2; }
    else { const rz = Math.floor(nr / 20), poz = nr % 20; fl.position.set(-42 + poz * 4.4, 1.15 + rz * 1.15, SZ / 2 + 6.3 + rz * 0.6); fl.rotation.y = Math.PI; }
    add(fl);
  });
  // flagi zgód / układów obok flag klubów (klatka gości: na drugim rzędzie płotu; gospodarze: na barierce za bramką)
  (m.wsparcie?.gosc ?? []).slice(0, 4).forEach((w, i) => { const fl = flagaMesh(w.nazwa.toUpperCase(), w.kolory[0], w.kolory[1], 3); fl.position.set(zg * (DL / 2 - 12.5 + i * 3.3), 2.6, -SZ / 2 - 5.5); add(fl); });
  (m.wsparcie?.dom ?? []).slice(0, 8).forEach((w, i) => { const fl = flagaMesh(w.nazwa.toUpperCase(), w.kolory[0], w.kolory[1], 3.4); fl.position.set(zg * (-DL / 2 - 6.9), 3.6, -14 + i * 4); fl.rotation.y = (zg * Math.PI) / 2; add(fl); });
  // PK37/PK41: główna flaga klubu wisi na wyjeździe zawsze jako pierwsza, dalej flagi miejscowości i grup; drugi rząd płotu, o ile nie zajęły go zgody
  const gf = m.kultura.gosc.flagi, zajete = Math.min(4, (m.wsparcie?.gosc ?? []).length), ileG = Math.min(o.maks?.plot ?? 99, 4 + 4 - zajete);
  if (sektorGosci) [...gf.slice(0, 1), ...gf.slice(1).filter((f) => f.typ === "ekipa").slice(0, 2), ...gf.slice(1).filter((f) => f.typ !== "ekipa" && f.typ !== "zgoda")].slice(0, ileG).forEach((f, i) => {
    const fl = flagaMesh(f.tekst, f.kolory[0], f.kolory[1], 3, f.kolory2, f.wyglad?.ks === "plot" || !f.wyglad?.ks ? f : { ...f, wyglad: { ...f.wyglad!, ks: "plot" } }, herbGosc); if (i < 4) fl.position.set(zg * (DL / 2 - 12.5 + i * 3.3), 1.5, -SZ / 2 - 5.4); else fl.position.set(zg * (DL / 2 - 12.5 + (zajete + i - 4) * 3.3), 2.6, -SZ / 2 - 5.5); add(fl);
  });
  // flagi na kijach: prawdziwe flagi (najpierw te odczytane jako „na kiju”, potem ekipy i grupy) w młynie i w klatce gości
  const naKij = (fl: Flaga[], ile: number) => [...fl.filter((f) => f.wyglad?.ks === "kij"), ...fl.filter((f) => f.wyglad?.ks !== "kij" && f.typ !== "zgoda")].slice(0, ile)
    .map((f) => ({ ...f, wyglad: { u: f.wyglad?.u ?? "obszycie", k: f.wyglad?.k ?? [f.kolory[0], f.kolory[1]], n: f.wyglad?.n, sym: f.wyglad?.sym, font: f.wyglad?.font, ks: "kij" as const } }));
  const kijMat = new THREE.MeshLambertMaterial({ color: 0x2a2a2a });
  const flagaNaKiju = (f: Flaga, x: number, y: number, z: number, rotY: number, herbUri?: string) => {
    const g = new THREE.Group(), kij = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.6, 6), kijMat); kij.position.y = 1.3; g.add(kij);
    const fl = flagaMesh(f.tekst, f.kolory[0], f.kolory[1], 1.5, f.kolory2, f, herbUri); fl.position.set(0.77, 2.15, 0); g.add(fl);
    g.position.set(x, y, z); g.rotation.y = rotY; add(g);
  };
  const obM = obrysMlyna();
  naKij(m.kultura.dom.flagi, Math.min(o.maks?.kije ?? 99, m.kultura.dom.realne ? 8 : 4)).forEach((f, i) => {
    const t = 0.25 + (i % 2) * 0.3; // dwa „piętra” młyna
    if (obM && Math.abs(obM.srX) > DL / 2) flagaNaKiju(f, (zg > 0 ? obM.max.x - t * (obM.max.x - obM.min.x) : obM.min.x + t * (obM.max.x - obM.min.x)), obM.min.y + t * (obM.max.y - obM.min.y) + 0.4, obM.min.z + ((i + 0.5) / 8) * (obM.max.z - obM.min.z), (zg * Math.PI) / 2, herbDom);
    else flagaNaKiju(f, zg * (-DL / 2 - 9 - (i % 2) * 2), 2 + (i % 2) * 1.2, -14 + i * 4, (zg * Math.PI) / 2, herbDom);
  });
  if (sektorGosci) naKij(m.kultura.gosc.flagi, Math.min(o.maks?.kije ?? 99, 2)).forEach((f, i) => flagaNaKiju(f, zg * (DL / 2 - 11 + i * 6), 2.2, -SZ / 2 - 7, 0, herbGosc));
  return dodane;
}
