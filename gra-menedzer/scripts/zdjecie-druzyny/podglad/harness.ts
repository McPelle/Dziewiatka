import stan from "./stan.json";
import { rzedyZdjecia } from "../../../src/ui/ZdjecieDruzyny";
import { wejscieZdjecia3D } from "../../../src/ui/zdjecie/opis";
import { zdjecie3D, ostatnieCzasy, przygotujZdjecie3D, sluchajPodgladu } from "../../../src/ui/zdjecie/zdjecie3d";
const q = new URLSearchParams(location.search);
(async () => {
  const s: any = stan.stan, z: any = stan.zdjecie;
  const w = Number(q.get("w") ?? 354), dpr = Math.min(2, window.devicePixelRatio || 1);
  if (q.get("rozgrzej")) { przygotujZdjecie3D(undefined, 0); await new Promise((r) => setTimeout(r, Number(q.get("rozgrzej")))); }
  (window as any).start = performance.now();
  const t0 = performance.now();
  const we = wejscieZdjecia3D(s, z, rzedyZdjecia(z), w * dpr);
  // podgląd bez naszywkiObraz (zaślepka) nie ma opaski z regulaminu — tu przykładowa, żeby sprawdzić generator rękawów
  if (!we.opaskaKapitana && q.get("opaska") !== "0") we.opaskaKapitana = { kapitan: { kolor: "#ffd400", napis: "C" } };
  let podgladMs: number | null = null;
  const odepnij = sluchajPodgladu(we, () => { podgladMs ??= Math.round(performance.now() - t0); }); // render progresywny (okno czeka)
  const u = await zdjecie3D(we); odepnij();
  const t1 = performance.now();
  const im = document.createElement("img"); im.src = u ?? ""; im.style.width = w + "px"; document.body.appendChild(im);
  await new Promise((r) => (im.complete ? r(0) : (im.onload = r)));
  (window as any).wynik = { ms: Math.round(t1 - t0), czasy: ostatnieCzasy.wartosc, wym: [we.szer, we.wys], podgladMs, opaska: we.opaskaKapitana ?? null, kapitan: [...we.przod, ...we.srodek, ...we.tyl].some((m: any) => m.typ === "zawodnik" && m.o.kapitan) };
  (window as any).gotowe = true;
})().catch((e) => { (window as any).wynik = { blad: String(e && e.stack || e) }; (window as any).gotowe = true; });
