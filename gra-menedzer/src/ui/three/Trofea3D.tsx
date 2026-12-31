import { wojKlubu } from "../../engine/regiony";
// Gablota trofeów (3D) — puchary za mistrzostwa, awanse i puchary, medale za wyróżnienia, tabliczki z sezonami;
// Feta (3D) — po awansie / mistrzostwie / pucharze: drużyna na murawie, kapitan podnosi puchar, konfetti, fajerwerki, doping.
import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import * as THREE from "three";
import { medal, rodzajTrofeum, trofeum, type Trofeum } from "./zasobyBlender";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import type { Historia, Klub, StanGry, WpisTrofeum } from "../../engine/types";
import { kity } from "../strojeDane";
import { lekkaGrafika } from "./Stadion3DWidok";
import { swiatla, uproscMaterialy, zbudujStadion } from "./stadion3d";
import { kompletSceny } from "../ubior3d";
import { ladujModele } from "./pilkarzModel";
import { producentKlubu } from "../../engine/generatorReklamStroju/sponsorzyKlubu";
import { ladujZasobyOtoczenia } from "./zasobyBlender";
import { cieszSie, konfettiPaski, medalNaSzyi, miejscaFety, rozstawBramkarzy, trzymajPuchar, WSTEGA_MEDALU, WYS_STOPNI } from "./pucharWDloniach";
import { strojeSceny } from "./strojSceny";
import { opaskaNaBoisku } from "../../engine/kapitanowie";
import { animuj, minka, stworzPostac, wyglad3D, type Postac } from "./zawodnik3d";
import { reakcjaTrybun, startDzwieku } from "./dzwiek";
import { mow } from "./glos";
import { kompilujWTle } from "../stabilnosc/kompilacja";
import { startujScene } from "./renderer/scenaZywa";
import { KadrSceny, kluczKadruSceny } from "../leniwe/kadrTla";
import { kolorRekawaProjektu } from "./wzorStroju";
import { opaskaKapitana3D, opaskaKlubowa } from "./wyglad3d2110";
import { opaskaSceny } from "../naszywkiObraz"; // G41: opaska z rozgrywek jak w meczu

/** Trofeum z Blendera przeskalowane do gabloty (puchary w gablocie ok. 0,6 m). */
function zBlendera(t: Trofeum, skala: number): THREE.Object3D | null { const o = trofeum(t); if (!o) return null; o.scale.setScalar(skala); return o; }
function puchar(kolor: number, skala = 1): THREE.Group {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: kolor, metalness: 0.95, roughness: 0.18 });
  const czasza = new THREE.Mesh(new THREE.LatheGeometry([0, 0.02, 0.1, 0.16, 0.19, 0.2, 0.2].map((x, i) => new THREE.Vector2(x, i * 0.06))), m); czasza.position.y = 0.32;
  const noga = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.24, 12), m); noga.position.y = 0.18;
  const podst = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.08, 16), new THREE.MeshStandardMaterial({ color: 0x2b1d12, roughness: 0.5 })); podst.position.y = 0.04;
  for (const sx of [-1, 1]) { const ucho = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.015, 8, 16, Math.PI), m); ucho.position.set(sx * 0.2, 0.5, 0); ucho.rotation.z = sx > 0 ? -Math.PI / 2 : Math.PI / 2; g.add(ucho); }
  g.add(czasza, noga, podst); g.scale.setScalar(skala); return g;
}
function tabliczka(tekst: string): THREE.Mesh {
  const c = document.createElement("canvas"); c.width = 256; c.height = 64; const x = c.getContext("2d")!;
  x.fillStyle = "#c9a85a"; x.fillRect(0, 0, 256, 64); x.fillStyle = "#2b1d12"; x.font = "bold 22px Arial"; x.textAlign = "center"; x.fillText(tekst.slice(0, 22), 128, 40);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.1), new THREE.MeshStandardMaterial({ map: t, metalness: 0.6, roughness: 0.3 }));
}
/** Oprawiony dyplom (tytuł bez ustalonej formy nagrody — neutralny, bez logo). */
function dyplom(tekst: string): THREE.Group {
  const g = new THREE.Group();
  const c = document.createElement("canvas"); c.width = 256; c.height = 320; const x = c.getContext("2d")!;
  x.fillStyle = "#f3ead2"; x.fillRect(0, 0, 256, 320); x.strokeStyle = "#b08d3c"; x.lineWidth = 8; x.strokeRect(14, 14, 228, 292);
  x.fillStyle = "#3a2a14"; x.textAlign = "center"; x.font = "bold 26px Georgia"; x.fillText("DYPLOM", 128, 70);
  x.font = "18px Georgia"; const slowa = tekst.split(" "); let linia = "", y = 120;
  for (const w of slowa) { if (x.measureText(linia + w).width > 200) { x.fillText(linia, 128, y); linia = ""; y += 26; } linia += w + " "; }
  x.fillText(linia, 128, y);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const rama = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.38, 0.02), new THREE.MeshStandardMaterial({ color: 0x3b2614, roughness: 0.5 }));
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.34), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 })); pl.position.z = 0.011;
  const grp = new THREE.Group(); grp.add(rama, pl); grp.position.y = 0.2; grp.rotation.x = -0.12; g.add(grp); return g;
}
/** Obiekt 3D dla wpisu trofeum z systemu nagród. */
function obiektTrofeum(t: WpisTrofeum): THREE.Object3D {
  if (t.model3d) {
    const sk = t.model3d === "ekstraklasa" ? 1.0 : t.model3d === "pp" ? 1.05 : t.model3d === "statuetka" ? 0.9 : 0.85;
    const o = zBlendera(t.model3d, sk); if (o) return o;
    if (t.forma !== "medale") return puchar(t.forma === "patera" ? 0xc0c0c8 : 0xd4af37, t.kod === "pp-zdobywca" || t.kod === "ekstraklasa-1" ? 1.5 : 1.1);
  }
  if (t.medal) { const g = new THREE.Group(); const mb = medal(t.medal, /ekstraklasa/i.test(t.rozgrywki) ? "#1b2a5c" : "#c8102e"); if (mb) { mb.scale.setScalar(2.4); mb.position.y = 0.14; g.add(mb); return g; } }
  return dyplom(t.nazwa);
}
const krotko = (t: WpisTrofeum) => `${t.kod === "pp-zdobywca" ? "Puchar Polski" : t.kod === "ekstraklasa-1" ? "Mistrz Polski" : t.kod === "superpuchar" ? "Superpuchar" : t.kod === "liga1-awans" || t.kod === "zpn-awans" || t.kod === "hist-awans" ? "Awans" : t.forma === "medale" && t.medal ? (t.medal === "srebrny" ? "Wicemistrz" : t.medal === "brazowy" ? "3. miejsce" : "Medal") : t.kod.startsWith("pp-") ? "Puchar ZPN" : "Mistrz"} ${t.sezon}/${String((t.sezon + 1) % 100).padStart(2, "0")}`;

function startSceny(el: HTMLElement, nazwa: string, klucz: string, buduj: (scena: THREE.Scene, cam: THREE.PerspectiveCamera) => (t: number, dt: number) => void, bloom: number, naBrak: () => void, obraz: { prog: number; ekspozycja: number } = { prog: 0.92, ekspozycja: 1 }): () => void {
  const lekka = lekkaGrafika(), zBloomem = !lekka && bloom > 0;
  // P9: renderer z fabryki (WebGPU/WebGL) + prerender kadru + bateria; bloom (EffectComposer) = scena tylko WebGL
  return startujScene(el, { nazwa, kadr: klucz, antialias: !lekka && !zBloomem, tylkoWebGL: zBloomem || lekka }, (sz) => {
    const renderer = sz.renderer;
    const W = () => el.clientWidth || 360, H = () => el.clientHeight || 220;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lekka ? 1 : 2)); renderer.setSize(W(), H()); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = obraz.ekspozycja;
    renderer.shadowMap.enabled = !lekka;
    const scena = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(42, W() / H(), 0.1, 900);
    const krok = buduj(scena, cam);
    if (lekka) { renderer.shadowMap.enabled = false; uproscMaterialy(scena); }
    const composer = zBloomem ? new EffectComposer(renderer, new THREE.WebGLRenderTarget(W() * renderer.getPixelRatio(), H() * renderer.getPixelRatio(), { type: THREE.HalfFloatType, samples: 4 })) : null; // 2.2.0: wygładzanie krawędzi także pod poświatą (bez niego czarne kropki na getrach, sznurówkach i nogawkach)
    if (composer) { composer.addPass(new RenderPass(scena, cam)); composer.addPass(new UnrealBloomPass(new THREE.Vector2(W(), H()), bloom, 0.4, obraz.prog)); /* P9 r2: próg 0,92 — świecą reflektory i fajerwerki, nie białe stroje */ composer.addPass(new OutputPass()); }
    let raf = 0, t = 0, ost = performance.now(), stop = false;
    const petla = () => {
      raf = requestAnimationFrame(petla); const n = performance.now();
      if (!sz.czyRysowac(n)) { ost = n; return; }
      const dt = Math.min(0.05, (n - ost) / 1000); ost = n; t += dt; krok(t, dt);
      if (composer) { composer.render(dt); sz.poKlatce(); } else sz.klatka(scena, cam);
    };
    const go = () => { if (!stop) raf = requestAnimationFrame(petla); };
    let tKompilacji: ReturnType<typeof setTimeout> | undefined;
    { let ruszyl = false; const raz = () => { if (!ruszyl && !stop) { ruszyl = true; clearTimeout(tKompilacji); go(); } };
        tKompilacji = setTimeout(raz, 2000); // iPhone: gdy kompilacja w tle się nie kończy — startujemy i tak (jak dawniej)
        if (sz.u.tryb === "webgl") kompilujWTle(renderer, scena, cam, () => stop).then(raz, raz); else raz(); } // WebGPU kompiluje przy pierwszej klatce
    const resize = () => { renderer.setSize(W(), H()); composer?.setSize(W(), H()); cam.aspect = W() / H(); cam.updateProjectionMatrix(); };
    window.addEventListener("resize", resize); setTimeout(resize, 60);
    return () => { stop = true; clearTimeout(tKompilacji); cancelAnimationFrame(raf); window.removeEventListener("resize", resize); sz.zwolnij(scena, composer ?? undefined); };
  }, naBrak);
}

/** Gablota z trofeami kariery. */
export function Gablota3D({ historia, woj, trofea: wpisy }: { historia: Historia[]; woj?: string; trofea?: WpisTrofeum[] }) {
  const wojG = woj;
  const host = useRef<any>(null);
  const [brak3D, setBrak3D] = useState(false);
  const klKadru = kluczKadruSceny("gablota", wpisy?.length ?? historia.length);
  useEffect(() => {
    const el = host.current as HTMLElement | null; if (!el || typeof document === "undefined") return;
    {
      return startSceny(el, "trofea", klKadru, (scena, cam) => {
        scena.background = new THREE.Color(0x1a120c);
        scena.add(new THREE.HemisphereLight(0xfff3e0, 0x2a1a10, 0.6));
        const sp = new THREE.SpotLight(0xfff1d6, 30, 12, 0.7, 0.5, 1.2); sp.position.set(0, 4, 3); sp.target.position.set(0, 1.2, 0); scena.add(sp, sp.target);
        const drewno = new THREE.MeshStandardMaterial({ color: 0x4a2f1b, roughness: 0.45 });
        const tyl = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.2, 0.1), new THREE.MeshStandardMaterial({ color: 0x2a1a10, roughness: 0.8 })); tyl.position.set(0, 1.6, -0.45); scena.add(tyl);
        for (const y of [0.05, 1.05, 2.05, 3.1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.08, 0.9), drewno); p.position.set(0, y, 0); scena.add(p); }
        for (const x of [-2.2, 2.2]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.2, 0.9), drewno); b.position.set(x, 1.6, 0); scena.add(b); }
        const szyba = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 3.1), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.08, roughness: 0, metalness: 0, clearcoat: 1 })); szyba.position.set(0, 1.6, 0.46); scena.add(szyba);
        const trofea = wpisy?.length ? wpisy.filter((t) => !t.juniorzy).map((t) => ({ obj: obiektTrofeum(t), tekst: krotko(t) })) : historia.flatMap((h) => {
          const sez = `${h.sezon}/${String((h.sezon + 1) % 100).padStart(2, "0")}`;
          const out: { obj: THREE.Object3D; tekst: string }[] = [];
          if (h.wynik === "mistrz") out.push({ obj: zBlendera(rodzajTrofeum(h.liga, "mistrz", wojG), 1.0) ?? puchar(0xd4af37, 1.5), tekst: `Mistrz ${sez}` });
          else if (h.wynik === "awans") out.push({ obj: zBlendera(rodzajTrofeum(h.liga, "awans", wojG), 0.8) ?? puchar(0xc0c0c8, 1.1), tekst: `Awans ${sez}` });
          // medale PZPN za podium Ekstraklasy (granatowa wstęga ligi)
          if (/ekstraklasa/i.test(h.liga) && (h.miejsce === 2 || h.miejsce === 3)) { const g = new THREE.Group(); const mb = medal(h.miejsce === 2 ? "srebrny" : "brazowy", "#1b2a5c"); if (mb) { mb.scale.setScalar(2.4); mb.position.y = 0.14; g.add(mb); out.push({ obj: g, tekst: `${h.miejsce === 2 ? "Wicemistrz" : "3. miejsce"} ${sez}` }); } }
          if (h.puchar) out.push({ obj: zBlendera(rodzajTrofeum(h.liga, h.puchar, wojG), h.puchar === "glowny" ? 1.05 : 0.8) ?? puchar(h.puchar === "glowny" ? 0xd4af37 : 0xcd7f32, h.puchar === "glowny" ? 1.6 : 1.0), tekst: h.puchar === "glowny" ? `Puchar Polski ${sez}` : `Puchar ZPN ${sez}` });
          for (const w of (h.wyroznienia ?? []).slice(0, 2)) { const g = new THREE.Group(); const mb = medal("zloty", "#c8102e"); if (mb) { mb.scale.setScalar(2.2); mb.position.y = 0.12; g.add(mb); } else { const med = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.02, 20), new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.9, roughness: 0.25 })); med.rotation.x = Math.PI / 2; med.position.y = 0.2; g.add(med); } out.push({ obj: g, tekst: w.replace(/^\S+\s/, "").slice(0, 20) }); }
          return out;
        });
        if (!trofea.length) { const pusta = tabliczka("Miejsce na pierwsze trofeum"); pusta.position.set(0, 1.4, 0.2); pusta.scale.setScalar(2.5); scena.add(pusta); }
        trofea.slice(-15).forEach(({ obj, tekst }, i) => {
          const polka = Math.floor(i / 5), kol = i % 5;
          const x = -1.7 + kol * 0.85, y = 0.09 + polka * 1.0;
          obj.position.set(x, y, 0); scena.add(obj);
          const tab = tabliczka(tekst); tab.position.set(x, y + 0.04, 0.42); scena.add(tab);
        });
        cam.position.set(0, 1.6, 4.4); cam.lookAt(0, 1.4, 0);
        return (t) => { cam.position.x = Math.sin(t * 0.25) * 0.8; cam.lookAt(0, 1.4, 0); sp.intensity = 28 + Math.sin(t * 2) * 2; };
      }, 0.35, () => setBrak3D(true));
    }
  }, [historia.length, wpisy?.length]);
  if (brak3D) return <KadrSceny klucz={klKadru} proporcja={16 / 10} statyczny />;
  return <View ref={host} style={{ width: "100%", aspectRatio: 16 / 10, backgroundColor: "#1a120c", borderRadius: 12, overflow: "hidden" }} />;
}

/** Feta po sukcesie: drużyna na murawie, kapitan z pucharem, konfetti, fajerwerki, doping i spiker. */
export function Feta3D({ s, klub, tytul, model }: { s: StanGry; klub: Klub; tytul: string; model?: string | null }) {
  const host = useRef<any>(null);
  const [brak3D, setBrak3D] = useState(false);
  const klKadru = kluczKadruSceny("feta", klub.id);
  // 2.2.0: najpierw modele postaci i trofea (jak szatnia i ceremonia mistrzostwa) — feta otwarta bez wcześniejszego meczu 3D budowała się z kukiełek i zapasowego pucharu
  const [gotowe, setGotowe] = useState(false);
  useEffect(() => { let ok = true; const t = setTimeout(() => ok && setGotowe(true), 8000); void Promise.allSettled([ladujModele(), ladujZasobyOtoczenia()]).then(() => { if (ok) setGotowe(true); }); return () => { ok = false; clearTimeout(t); }; }, []);
  useEffect(() => {
    const el = host.current as HTMLElement | null; if (!gotowe || !el || typeof document === "undefined") return;
    startDzwieku(1); setTimeout(() => reakcjaTrybun("gol", true), 400); setTimeout(() => mow(`${tytul}! ${klub.nazwa}!`, "spiker", { kto: `spiker-${klub.nazwa}`, plec: "M" }), 1200);
    {
      return startSceny(el, "feta", klKadru, (scena, cam) => {
        const noc = true;
        swiatla(scena, noc, false, lekkaGrafika());
        const stad = zbudujStadion(s, klub, { noc, snieg: false, deszcz: false, widzowie: klub.pojemnosc, lekka: lekkaGrafika() });
        scena.add(stad.grupa);
        const kit = kity(klub).pole[0];
        const stroj = strojeSceny(s, klub, /polski/i.test(tytul) ? "STS Puchar Polski — Finał" : undefined);
        const gracze: Postac[] = [], zbudowani: string[] = [];
        const kadra = s.taktyka.sklad.length ? s.taktyka.sklad.slice(0, 11) : [...klub.zawodnicy.filter((id) => s.zawodnicy[id]?.poz === "BR").slice(0, 1), ...klub.zawodnicy.filter((id) => s.zawodnicy[id] && s.zawodnicy[id].poz !== "BR").slice(0, 10)]; // bez zapisanego składu: jeden bramkarz i dziesięciu z pola
        kadra.forEach((id, i) => {
          const z = s.zawodnicy[id]; if (!z) return;
          const sc = stroj(z), kit = sc.kit, ks = kompletSceny(z, kit, { poziom: klub.poziom, producent: producentKlubu(s, klub) });
          const p = stworzPostac({ ...wyglad3D(z, { poziom: klub.poziom }), ...ks.opcje, ...sc.opcje, twarz: true, koszulka: kit.baza, dodatek: kit.dodatek, wzor: kit.wzor, spodenki: kit.spodenki ?? kit.dodatek, getry: kit.getry ?? kit.baza, nr: z.numer, nazwisko: z.nazwisko, seed: i * 37 + 11, model: true });
          ks.warstwy(p.rig); sc.poBudowie(p);
          scena.add(p.g); gracze.push(p); zbudowani.push(id); // miejsce w grupie — niżej, gdy wiadomo, kto jest kapitanem
        });
        const iKap = (() => { try { return zbudowani.indexOf(opaskaNaBoisku(s, klub.id, zbudowani) ?? ""); } catch { return 0; } })(), kapitan = gracze[Math.max(0, iKap)]; // 2.2.0: puchar i opaska u kapitana, nie u pierwszego ze składu (bramkarza)
        if (kapitan?.rig) try { opaskaKapitana3D(kapitan.rig, opaskaKlubowa(kit, { id: klub.id, nazwa: klub.nazwa }, opaskaSceny(s, klub.id, /polski/i.test(tytul) ? "STS Puchar Polski — Finał" as never : undefined)), lekkaGrafika(), kolorRekawaProjektu({ wzor: kit.wzor ?? "jednolity", baza: kit.baza, dodatek: kit.dodatek ?? kit.baza })); } catch { /* model bez rig */ } // 2.1.15: opaska kapitana 3D
        const lg = s.ligi?.find?.((l: any) => l.kluby?.includes?.(klub.id))?.nazwa ?? "";
        const rodz = /polski/i.test(tytul) ? rodzajTrofeum(lg, "glowny") : /^puchar/i.test(tytul) ? rodzajTrofeum(lg, "region", wojKlubu(klub)) : rodzajTrofeum(lg, /awans/i.test(tytul) ? "awans" : "mistrz", wojKlubu(klub));
        const cup = (model ? zBlendera(model, 1.6) : null) ?? zBlendera(rodz, 1.6) ?? puchar(0xd4af37, 2.2);
        // 2.2.0: zwarta grupa na dwóch stopniach za kapitanem (jak na prawdziwej dekoracji), medale na szyi
        const Z0 = 2.4, koledzy = rozstawBramkarzy(gracze.filter((p) => p !== kapitan), (p) => s.zawodnicy[zbudowani[gracze.indexOf(p)]]?.poz === "BR"), miejsca = miejscaFety(koledzy.length), matS = new THREE.MeshStandardMaterial({ color: 0x8d939b, roughness: 0.8 }), matP = new THREE.MeshStandardMaterial({ color: kit.baza, roughness: 0.75 });
        for (const [sz2, y, gl, zs] of [[4.6, WYS_STOPNI[0], 2.3, -0.35], [4.2, WYS_STOPNI[1], 1.2, -0.95]] as const) { const st = new THREE.Mesh(new THREE.BoxGeometry(sz2, y, gl), matS); st.position.set(0, y / 2, Z0 + zs); st.receiveShadow = true; const pas = new THREE.Mesh(new THREE.BoxGeometry(sz2 + 0.01, 0.05, 0.01), matP); pas.position.set(0, y - 0.05, Z0 + zs + gl / 2 + 0.004); scena.add(st, pas); }
        koledzy.forEach((p, i) => { const q = miejsca[i]; p.g.position.set(q.x, q.y, Z0 + q.z); p.g.rotation.y = q.obrot; });
        if (kapitan) { kapitan.g.position.set(0, WYS_STOPNI[0], Z0 + 0.35); if (!kapitan.rig) { cup.position.set(0, 1.25, 0.1); kapitan.tulow.add(cup); } }
        let bezMedali = [...gracze]; /* plik medali doczytuje się po budynkach — zawieszane, gdy już jest */ const medale = () => { bezMedali = bezMedali.filter((p) => { const md = medal("zloty", WSTEGA_MEDALU); if (md) medalNaSzyi(p, md, WSTEGA_MEDALU); return !md; }); };
        const konfetti = konfettiPaski(scena, [kit.baza, kit.dodatek, 0xe0b030], lekkaGrafika() ? 700 : 2600, { x: 11, y: 6.5, z: 9, srodek: [0, Z0 + 1] });
        // fajerwerki: rozbłyski nad trybunami
        const fajerwerki: { p: THREE.Points; t: number }[] = [];
        const wystrzel = () => {
          const m = 160, ps = new Float32Array(m * 3), v: THREE.Vector3[] = [];
          const sx = (Math.random() - 0.5) * 60, sy = 25 + Math.random() * 15, sz = -30 + Math.random() * 10;
          for (let i = 0; i < m; i++) { ps.set([sx, sy, sz], i * 3); v.push(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(6 + Math.random() * 4)); }
          const g2 = new THREE.BufferGeometry(); g2.setAttribute("position", new THREE.BufferAttribute(ps, 3)); (g2 as any).v = v;
          const pt = new THREE.Points(g2, new THREE.PointsMaterial({ color: [0xff4040, 0xffd700, 0x40c0ff, 0xffffff][Math.floor(Math.random() * 4)], size: 0.6, transparent: true }));
          scena.add(pt); fajerwerki.push({ p: pt, t: 0 });
        };
        cam.position.set(0, 2.2, 10.5); cam.lookAt(0, 1.45, Z0);
        let doStrzalu = 0;
        return (t, dt) => {
          if (kapitan && !trzymajPuchar(kapitan, cup, scena, dt, t)) { kapitan.poza = "radosc"; kapitan.pozaT = 0.2; animuj(kapitan, 0, dt); kapitan.ramiona[0].rotation.x = kapitan.ramiona[1].rotation.x = -3.0; minka(kapitan, 1, t); }
          koledzy.forEach((p, i) => { if (cieszSie(p, i, t, dt, miejsca[i].y)) return; p.poza = "radosc"; p.pozaT = 0.2; animuj(p, 0, dt); p.g.position.y = miejsca[i].y + Math.abs(Math.sin(t * 6 + i)) * 0.35; minka(p, 1, t + i); });
          if (bezMedali.length && t > 0.9) medale(); konfetti.krok(t, dt);
          doStrzalu -= dt; if (doStrzalu <= 0) { wystrzel(); doStrzalu = 0.6 + Math.random() * 0.8; }
          for (const f of [...fajerwerki]) {
            f.t += dt; const pa = f.p.geometry.getAttribute("position") as THREE.BufferAttribute; const v = (f.p.geometry as any).v as THREE.Vector3[];
            for (let i = 0; i < pa.count; i++) pa.setXYZ(i, pa.getX(i) + v[i].x * dt, pa.getY(i) + v[i].y * dt - f.t * dt * 3, pa.getZ(i) + v[i].z * dt);
            pa.needsUpdate = true; (f.p.material as THREE.PointsMaterial).opacity = Math.max(0, 1 - f.t / 2.2);
            if (f.t > 2.2) { scena.remove(f.p); fajerwerki.splice(fajerwerki.indexOf(f), 1); }
          }
          stad.aktualizuj(t, 1);
          { const k = Math.sin(t * 0.2) * 0.55, d = 8; cam.position.set(Math.sin(k) * d, 2.1 + Math.sin(t * 0.3) * 0.4, Z0 + Math.cos(k) * d); cam.lookAt(0, 1.45, Z0); } // kamera chodzi przed grupą — nigdy za plecami
        };
      }, 0.22, () => setBrak3D(true), { prog: 1.6, ekspozycja: 0.78 }); // 2.2.0: poświata tylko z reflektorów i fajerwerków (próg ponad biel stroju w świetle), ciemniejsza ekspozycja — białe getry i linie zachowują szczegół
    }
  }, [klub.id, gotowe]);
  if (brak3D) return <KadrSceny klucz={klKadru} proporcja={9 / 12} statyczny />;
  return <View ref={host} style={{ width: "100%", aspectRatio: 9 / 12, backgroundColor: "#0b1226", borderRadius: 12, overflow: "hidden" }} />;
}
