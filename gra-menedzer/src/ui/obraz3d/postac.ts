// Obrazy 3D — strój NA ZAWODNIKU jako jednorazowy obraz (kawałek leniwy: tylko przez import() z obrazPostaci.ts).
// Ta sama postać co w meczu i w oknie 360° (pilkarzModel → zawodnik3d.stworzPostac): twarz, karnacja, wzrost i sylwetka z DNA,
// poza „stoi” ze studia ruchu; komplet z projektu stroju (wzorStroju.malujProjekt + malujRekawy + wlaczRekawy — herb, producent,
// sponsorzy, naszywki rozgrywek, nazwisko i numer, opaski, edycje) — publiczne API agenta strojów: każda zmiana jego nadruków
// (ostre tekstury, atlas, decale) trafia tu sama. Światło studyjne jak w 360° (klucz z cieniem, wypełnienie, kontra), cienie
// własne postaci (ręce na tułowiu, koszulka na spodenkach). Tło przezroczyste — bez plamy cienia na podłodze (decyzja gracza).
// Render na wspólnym rendererze offscreen (renderer.ts) — kontekst zwalniany zaraz po pracy.
import { parametryAktywne } from "../jakosc4k/profil";
import * as THREE from "three";
import { ladujModelPilkarza } from "../three/pilkarzModel";
import { stworzPostac, ustawPozeZdjecia, wyglad3D } from "../three/zawodnik3d";
import { drugaOpaska3D, kolorRekawaProjektu, malujProjekt, malujRekawy, projektZOpcji, wlaczRekawy } from "../three/wzorStroju";
import { opaskaKapitana3D } from "../three/wyglad3d2110";
import "../three/sprzatanie"; // bezpieczne compileAsync
import { opcjeModeluUbioru, ubiorPodgladu, warstwyPoUtworzeniu } from "../ubior3d";
import { rozluznijRece } from "../stroj360/poza360";
import { oddajZasoby, oddechPracy, otoczenieObrazow, poZwolnieniu, przygotujRender, ustawRozmiar, zRendererem } from "./renderer";
import { zamrozKsztalty } from "./zamrozKsztalty";
import { kopiaKlatki, plotnoDoBloba, pokrycie, PROG_PUSTEGO } from "./pamiec";
import { poGpu } from "./gpu";
import type { OpcjePostaci3D } from "./typy";

const hasz = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const klatka = () => new Promise<void>((ok) => (typeof requestAnimationFrame !== "undefined" ? requestAnimationFrame(() => ok()) : setTimeout(ok, 16)));

// Ostatnia postać czeka na następne zdjęcie tylko dla materiałów: trzymają skompilowane shadery (three.js kasuje program z ostatnim materiałem), więc kolejne komplety klubu nie kompilują skóry i stroju
// od nowa. Tekstury, siatki i cienie schodzą z karty zaraz po zdjęciu (2.3.0, pamięć telefonu).
let trzymana: { scena: THREE.Scene; post: ReturnType<typeof stworzPostac> | null; mat: Set<object> } | null = null;
function odloz(): void { const t = trzymana; trzymana = null; if (!t) return; try { t.post?.twarzM?.zwolnij(); } catch { /* */ } for (const m of t.mat) if (!(m as THREE.Material).userData?.wspolny) (m as THREE.Material).dispose(); t.scena.clear(); }
poZwolnieniu(odloz);
/** Bok panelu nadruków (atlas ma dwa w boku, 0,95 m koszulki na panel). Metr koszulki na zdjęciu to ok. 0,49 jego wysokości w px (960×1280: 625 px), więc panel ma zawsze więcej szczegółu niż obraz. */
const bokPanelu = (szer: number, slaby: boolean): number => (slaby ? (szer >= 900 ? 768 : 512) : szer >= 500 ? 1024 : 768);

/** Mapy dobrane do kadru. (1) Kafel porów skóry (1024 px, powtórzony 16 razy na ciele) ma na zdjęciu ok. 9 tekseli na piksel, więc karta i tak czytała dopiero jego 3. pomniejszenie: idzie od razu 256 px
 *  (11 → 0,7 MB, ten sam obraz). (2) „Słaby”: mapa koloru skóry 2048 px w połowie boku (21 → 5 MB): na rękach 360–480 tekseli na metr, na twarzy 820. Oryginały zostają dla innych scen. */
const doKadru = new Map<THREE.Texture, THREE.Texture>();
poZwolnieniu(() => { for (const t of doKadru.values()) { const c = t.image as HTMLCanvasElement; if (typeof c?.getContext === "function") c.width = c.height = 1; } doKadru.clear(); });
const kafel = (t: THREE.Texture | null): boolean => { const i = t?.image as { width?: number; data?: unknown } | undefined; return !!t && !!(t as THREE.DataTexture).isDataTexture && i?.width === 1024 && i.data instanceof Uint8Array && t.repeat.x >= 8; };
function pomniejszKafel(t: THREE.Texture): THREE.Texture {
  let n = doKadru.get(t); if (n) return n; const { width: W, height: H, data: D } = t.image as { width: number; height: number; data: Uint8Array }, k = 4, w = W / k, h = H / k, o = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 4; c++) { let s = 0; for (let b = 0; b < k; b++) for (let a = 0; a < k; a++) s += D[((y * k + b) * W + x * k + a) * 4 + c]; o[(y * w + x) * 4 + c] = Math.round(s / (k * k)); }
  n = t.clone(); n.source = new THREE.Source({ data: o, width: w, height: h }); n.needsUpdate = true; doKadru.set(t, n); return n;
}
function polowaBoku(t: THREE.Texture): THREE.Texture {
  let n = doKadru.get(t); if (n) return n; const i = t.image as CanvasImageSource & { width: number; height: number }, c = document.createElement("canvas"); c.width = i.width / 2; c.height = i.height / 2; const g = c.getContext("2d"); if (!g) return t;
  g.imageSmoothingQuality = "high"; g.drawImage(i, 0, 0, c.width, c.height); n = t.clone(); n.source = new THREE.Source(c); n.needsUpdate = true; doKadru.set(t, n); return n;
}
function mapyDoKadru(korzen: THREE.Object3D, slaby: boolean): void {
  korzen.traverse((x) => { const mm = (x as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined; for (const m of (!mm ? [] : Array.isArray(mm) ? mm : [mm]) as THREE.MeshStandardMaterial[]) {
    if (kafel(m.normalMap)) m.normalMap = pomniejszKafel(m.normalMap!); if (kafel(m.roughnessMap)) m.roughnessMap = pomniejszKafel(m.roughnessMap!);
    if (slaby && m.map && /skora/i.test(m.map.name) && ((m.map.image as { width?: number } | undefined)?.width ?? 0) >= 2048) m.map = polowaBoku(m.map); } });
}

/** Renderuje postać w stroju → Blob (WebP, w Safari PNG) z przezroczystym tłem. null — brak WebGL / modelu. */
export async function renderujPostac(o: OpcjePostaci3D): Promise<{ blob: Blob; czasy: Record<string, number> } | null> {
  const czasy: Record<string, number> = {}; let t = performance.now(); const odc = (n: string) => { const x = performance.now(); czasy[n] = Math.round(x - t); t = x; };
  const okModel = await ladujModelPilkarza(); odc("model");
  const p = projektZOpcji(o.stroj), slaby = parametryAktywne().profil === "slaby";
  const klatkaObrazu = await zRendererem("postac", async (r) => {
    // nadruki maluje dopiero praca (dotąd płótna 2048² czekały w pamięci razem z kolejką, także przy otwartym oknie 360°)
    const R = bokPanelu(o.szer, slaby), plotno = document.createElement("canvas"), plotnoR = document.createElement("canvas"), scena = new THREE.Scene(), mat = new Set<object>(); let post: ReturnType<typeof stworzPostac> | null = null;
    const tex = new THREE.CanvasTexture(plotno); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const texR = new THREE.CanvasTexture(plotnoR); texR.colorSpace = THREE.SRGBColorSpace; texR.anisotropy = 8;
    try {
      try { await malujProjekt(p, R, plotno, { rekawy: "osobno" }); await malujRekawy(p, R / 2, plotnoR, { opaska3d: true, opaskiDrugie3d: true }); } catch { /* projekt z kolorów */ }
      odc("projekt"); await oddechPracy();
      r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
      scena.environment = otoczenieObrazow(r); scena.environmentIntensity = 0.5;
      // światło studyjne (jak okno 360°): klucz z lewej-góry z cieniem, wypełnienie z prawej, kontra od tyłu, półsfera
      const kl = new THREE.DirectionalLight(0xfff4e6, 2.2); kl.position.set(-0.9, 4.2, 1.6); kl.castShadow = true;
      kl.shadow.mapSize.set(1024, 1024); Object.assign(kl.shadow.camera, { left: -1.1, right: 1.1, top: 2.2, bottom: -0.4, near: 0.5, far: 8 });
      kl.shadow.bias = -0.0008; kl.shadow.normalBias = 0.02; kl.shadow.radius = 4;
      scena.add(kl); scena.add(kl.target); kl.target.position.set(0, 0.9, 0);
      const sw = (x: number, y: number, z: number, c: number, i: number) => { const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); scena.add(l); };
      sw(2.0, 1.4, 1.8, 0xdfe8ff, 0.75); sw(0.4, 2.2, -2.6, 0xffffff, 1.35); sw(-2.2, 0.8, -1.2, 0xffe9d0, 0.45);
      scena.add(new THREE.HemisphereLight(0xe4ebf5, 0x2c3038, 0.55));

      const br = !!p.bramkarz;
      const w = o.zawodnik ? wyglad3D(o.zawodnik, { poziom: o.poziom }) : { osoba: o.osoba ?? `manekin:${p.baza}${p.dodatek}`, rola: br ? ("bramkarz" as const) : ("zawodnik" as const) };
      const seed = hasz(o.zawodnik?.id ?? o.osoba ?? p.baza) % 997;
      // ubiór z generatora ubioru (ten sam co w meczu 3D i oknie 360°): nawyk z DNA + pogoda (termo w kolorze rękawa, lajkry w kolorze
      // spodenek, rękawiczki), komplet meczowy nóg (getry zrolowane / do kolana / nad kolano, taśma, nagolennik pod getrem, buty)
      const ub = ubiorPodgladu({ pogoda: o.pogoda ?? "lato", zawodnik: o.zawodnik, osoba: o.osoba, poziom: o.poziom }, p);
      const { nazwisko: _bezN, ...warstwy } = opcjeModeluUbioru(ub);
      post = stworzPostac({ ...w, koszulka: p.baza, dodatek: p.dodatek, wzor: "jednolity", spodenki: p.spodenki, getry: p.getry, nr: 0, nazwisko: p.nazwisko, seed, model: okModel,
        projekt: { tex, gotowe: { value: 1 } }, ...warstwy });
      await oddechPracy(); // 2.1.23: oddech między krokami (budowa postaci, warstwy, kadr) — ten sam obraz, krótsze zadania
      const kosz = post.rig?.stroj?.kosz;
      if (kosz) wlaczRekawy(kosz, texR, { value: 1 }, { poz: "vPozM", kotwica: "diffuseColor.rgb = mix(cT, cP, przod);" });
      try { warstwyPoUtworzeniu(post.rig, ub); } catch { /* model bez rig */ }
      try { if (post.rig) opaskaKapitana3D(post.rig, p.opaski?.kapitan ?? null, false, kolorRekawaProjektu(p), drugaOpaska3D(p)); } catch { /* model bez rig */ } // 2.1.15: opaska kapitana 3D
      try { ustawPozeZdjecia(post, "stoi", (seed % 100) / 100); rozluznijRece(post, seed); } catch { /* postać proceduralna */ }
      if (parametryAktywne().profil !== "slaby") post.twarzM?.zywa?.wymusLod(2); // 2.1.26 (G50): jedna postać z bliska — pełny poziom twarzy (obraz z jednego renderu)
      await oddechPracy();
      const post1 = post; post.g.traverse((x) => {
        const m = x as THREE.Mesh; if (!m.isMesh) return;
        if (m.geometry instanceof THREE.CircleGeometry && !m.userData?.czesc) { m.visible = false; return; } // plama cienia pod stopami
        if (m.userData?.czesc) { m.castShadow = true; m.receiveShadow = true; }
      });
      scena.add(post.g); post.g.rotation.y = o.kat ?? 0.32; // lekko z boku: bryła sylwetki i naszywka na rękawie
      post.g.updateMatrixWorld(true);
      odc("postac");
      await oddechPracy();
      // kadr: cała postać (od korków po czubek głowy) z niewielkim marginesem (Box3 ze skóry — ten sam kadr co dotąd)
      const box = new THREE.Box3().setFromObject(post.g);
      await oddechPracy();
      const wysP = Math.max(1.4, Math.min(2.3, box.max.y - Math.min(0, box.min.y)));
      const W = o.szer, H = o.wys, aspekt = W / H;
      const kam = new THREE.PerspectiveCamera(22, aspekt, 0.1, 40);
      const polT = Math.tan(THREE.MathUtils.degToRad(kam.fov / 2));
      const polWys = Math.max(wysP * 0.54, 0.6 / aspekt);
      const d = polWys / polT;
      const cy = wysP * 0.5;
      kam.position.set(0, cy + d * 0.06, d); kam.lookAt(0, cy, 0); kam.updateProjectionMatrix();
      ustawRozmiar(r, W, H);
      // twarz i mimika dochodzą przez kilka klatek (tekstury twarzy, wizerunek gracza)
      await klatka(); await klatka(); await oddechPracy();
      mapyDoKadru(post1.g, slaby);
      zamrozKsztalty(r, scena, kam, post1.g); // poza i kształt osoby złożone na procesorze: ok. 110 MB mniej na karcie i drugie tyle w JS, ten sam obraz
      post1.g.traverse((x) => { const mm = (x as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined; for (const m of !mm ? [] : Array.isArray(mm) ? mm : [mm]) mat.add(m); });
      await przygotujRender(r, scena, kam); await oddechPracy(); // 2.1.23: tekstury, shadery i siatki w krótkich zadaniach (dotąd do 2 s naraz)
      // utrata kontekstu w trakcie pracy (iOS zabiera kontekst przy braku pamięci) — render nic nie narysował: bez obrazu
      // (inaczej pusta klatka trafiłaby do pamięci obrazów i IndexedDB na stałe — zgłoszenie 1.4: pusty strój wyjazdowy KSZO)
      if (r.getContext().isContextLost()) throw new Error("kontekst WebGL utracony");
      r.render(scena, kam);
      odc("render");
      await poGpu(r.getContext()); odc("gpu"); // odczyt klatki dopiero, gdy GPU ją narysowało (P19: bez sekundowego zadania)
      if (r.getContext().isContextLost()) throw new Error("kontekst WebGL utracony");
      return await kopiaKlatki(r.domElement);
    } finally {
      scena.environment = null; odloz(); trzymana = { scena, post, mat };
      oddajZasoby((x) => mat.has(x)); ustawRozmiar(r, 2, 2); // karta i bufor obrazu wolne od razu; zostają mapa otoczenia i shadery
      plotno.width = plotno.height = 1; plotnoR.width = plotnoR.height = 1; // pamięć płócien od razu
    }
  });
  if (!klatkaObrazu) return null;
  // pusta klatka (brak postaci: kontekst, kamera w NaN, wyjątek w shaderze) — nie zapisujemy, UI zostaje przy rysunku 2D
  const pk = pokrycie(klatkaObrazu); czasy.pokrycie = Math.round(pk * 1000) / 10;
  if (pk >= 0 && pk < PROG_PUSTEGO) { klatkaObrazu.width = klatkaObrazu.height = 1; return null; }
  // kodowanie (WebP/PNG) poza rendererem — kontekst już wolny
  const blob = await plotnoDoBloba(klatkaObrazu, true, 0.92);
  klatkaObrazu.width = klatkaObrazu.height = 1; odc("eksport");
  return blob ? { blob, czasy } : null;
}
export { odciskProjektu } from "./odcisk";
