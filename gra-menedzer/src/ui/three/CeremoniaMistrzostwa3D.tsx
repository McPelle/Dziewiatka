// Ceremonia wręczenia pucharu za mistrzostwo ligi w 3D (generatorAwansowSpadkow): scena na murawie po ostatnim meczu —
// podest z banerem ligi, drużyna w stroju meczowym (projekt kompletu i sponsorzy ze Studia strojów 3D: wzorStroju + sponsorzyStroju),
// trener i prezes. Przebieg: dekoracja medalami (przedstawiciel związku zawiesza medale po kolei), wręczenie pucharu kapitanowi,
// kapitan unosi puchar (poza „trzymaSzal” — puchar między dłońmi modelu), drużyna świętuje (klip „radosc” — osobiste cieszynki
// ze Studia ruchu wg DNA zawodnika), konfetti w barwach klubu, sztuczne ognie i flesze. Bez WebGL — komponent nic nie rysuje.
import { opcjeSztabuSceny } from "../ubiorSztabu3d";
import { postacOsoby } from "./osoby3d";
import { zapamietajWiek } from "../../engine/generatorStarzenia";
import { wiekTreneraGracza, dnaTreneraGracza } from "../wiekOsoby";
import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import * as THREE from "three";
import type { Klub, StanGry } from "../../engine/types";
import { budowaTreneraGracza } from "../../engine/budowaGra";
import { kity } from "../strojeDane";
import { sponsorzyStroju } from "../sponsorzyStroju";
import { kompletSceny } from "../ubior3d";
import { animuj, gest, grajPoze, idzModel, obrocDo, stworzPostac, wyglad3D, type Postac } from "./zawodnik3d";
import { koscRig, ladujModele, modeleGotowe } from "./pilkarzModel";
import { ladujRuchStudio } from "./ruchStudio";
import { kolorRekawaProjektu } from "./wzorStroju";
import { opaskaKapitana3D, opaskaKlubowa } from "./wyglad3d2110";
import { opaskaSceny } from "../naszywkiObraz"; // G41: opaska z rozgrywek jak w meczu
import { startujScene } from "./renderer/scenaZywa";
import { KadrSceny, kluczKadruSceny } from "../leniwe/kadrTla";
import { lekkaGrafika } from "../leniwe/grafika";
import { utworzHerb3D } from "./herb3d";
import { strojeSceny } from "./strojSceny";
import { cieszSie, jasnyMetal, konfettiPaski, medalNaSzyi, miejscaFety, rozstawBramkarzy, trzymajPuchar, WSTEGA_MEDALU } from "./pucharWDloniach";
import { ladujZasobyOtoczenia, rodzajTrofeum, trofeum } from "./zasobyBlender";
import { wojKlubu } from "../../engine/regiony";

export type KolorMedalu = "złote" | "srebrne" | "brązowe";
const KOLOR_MEDALU: Record<KolorMedalu, number> = { "złote": 0xd4af37, "srebrne": 0xc0c0c8, "brązowe": 0xb07040 };

/** Puchar (bryła obrotowa z uchwytami) na cokole — srebrny z pozłacanym brzegiem. */
function puchar(): THREE.Group {
  const g = new THREE.Group();
  const profil = [[0, 0], [0.09, 0], [0.09, 0.03], [0.05, 0.05], [0.035, 0.12], [0.03, 0.2], [0.07, 0.24], [0.12, 0.3], [0.14, 0.38], [0.135, 0.42], [0.12, 0.42]]
    .map(([x, y]) => new THREE.Vector2(x, y));
  const srebro = new THREE.MeshStandardMaterial({ color: 0xdfe3e8, metalness: 0.95, roughness: 0.18 });
  const zloto = new THREE.MeshStandardMaterial({ color: 0xe0b040, metalness: 1, roughness: 0.25 });
  g.add(new THREE.Mesh(new THREE.LatheGeometry(profil, 32), srebro));
  const brzeg = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.008, 8, 32), zloto); brzeg.rotation.x = Math.PI / 2; brzeg.position.y = 0.42; g.add(brzeg);
  for (const s of [-1, 1]) { const u = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.01, 8, 16, Math.PI * 1.2), srebro); u.position.set(s * 0.15, 0.33, 0); u.rotation.z = s > 0 ? -Math.PI * 0.6 : Math.PI * 1.6; g.add(u); }
  const cokol = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.06, 24), new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.6 })); cokol.position.y = -0.03; g.add(cokol);
  return g;
}

/** Krążek medalu (wstążkę na koszulce układa medalNaSzyi). */
function medal(kolor: KolorMedalu): THREE.Group {
  const g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: KOLOR_MEDALU[kolor], metalness: 1, roughness: 0.25 }); mat.name = "krazek";
  const krazek = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.006, 20), mat); krazek.rotation.x = Math.PI / 2; g.add(krazek); return g;
}

export type PropsCeremoniiMistrza = { s: StanGry; klub: Klub; liga: string; kolor?: KolorMedalu; zPucharem?: boolean; /** podgląd: ile sekund ceremonii pominąć na starcie */ przewin?: number };

export function CeremoniaMistrzostwa3D({ s, klub, liga, kolor = "złote", zPucharem = true, przewin = 0 }: PropsCeremoniiMistrza) {
  const host = useRef<HTMLElement | null>(null);
  const [model, setModel] = useState(modeleGotowe());
  const [brak3D, setBrak3D] = useState(false);
  const klKadru = kluczKadruSceny("ceremonia-mistrzostwa", klub.id);
  useEffect(() => {
    let ok = true; void ladujRuchStudio().catch(() => false); // cieszynki i gesty ze Studia ruchu (gdy paczka gotowa)
    if (model) return;
    const t = setTimeout(() => ok && setModel(true), 5000);
    Promise.all([ladujModele(), ladujZasobyOtoczenia().catch(() => undefined)]).finally(() => { if (ok) setModel(true); }); // 2.2.0: razem z trofeami — puchar tej ligi, nie zapasowa bryła
    return () => { ok = false; clearTimeout(t); };
  }, []);
  useEffect(() => {
    const el = host.current;
    if (!model || !el || typeof document === "undefined") return;
    return startujScene(el, { nazwa: "ceremonia-mistrzostwa", kadr: klKadru, antialias: true, tylkoWebGL: lekkaGrafika() }, (sz) => { // P9: fabryka WebGPU/WebGL + prerender + bateria
    const renderer = sz.renderer;
    const W = () => el.clientWidth || 360, H = () => el.clientHeight || 220;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5)); renderer.setSize(W(), H());
    const scena = new THREE.Scene(); scena.background = new THREE.Color(0x0b1020); scena.fog = new THREE.Fog(0x0b1020, 14, 34);
    scena.add(new THREE.HemisphereLight(0xdde8ff, 0x3a4a30, 1.7));
    const reflektor = new THREE.SpotLight(0xffffff, 60, 30, 0.5, 0.5); reflektor.position.set(0, 9, 6); reflektor.target.position.set(0, 0.5, 0); scena.add(reflektor, reflektor.target);
    const przod = new THREE.DirectionalLight(0xfff4e6, 1.9); przod.position.set(-3, 6, 9); scena.add(przod); // 2.2.0: światło sceny od frontu (było za ciemno, żeby poznać twarze)
    const flesz = new THREE.PointLight(0xffffff, 0, 25); flesz.position.set(0, 2, 5); scena.add(flesz);
    const ogien = new THREE.PointLight(0xffaa44, 0, 40); ogien.position.set(0, 8, -8); scena.add(ogien);
    const kit = kity(klub).pole[0];
    // murawa w pasy (koszona w dwóch kierunkach)
    const mc = document.createElement("canvas"); mc.width = 512; mc.height = 512; const mg = mc.getContext("2d")!;
    for (let i = 0; i < 8; i++) { mg.fillStyle = i % 2 ? "#2f7a34" : "#38893c"; mg.fillRect(0, i * 64, 512, 64); }
    const mt = new THREE.CanvasTexture(mc); mt.colorSpace = THREE.SRGBColorSpace; mt.wrapS = mt.wrapT = THREE.RepeatWrapping; mt.repeat.set(3, 3);
    const murawa = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), new THREE.MeshLambertMaterial({ map: mt })); murawa.rotation.x = -Math.PI / 2; scena.add(murawa);
    // podest i baner: „MISTRZ …” + sezon
    const podest = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.3, 2.2), new THREE.MeshStandardMaterial({ color: 0x20242c, roughness: 0.7 })); podest.position.set(0, 0.15, 0); scena.add(podest);
    const bc = document.createElement("canvas"); bc.width = 1024; bc.height = 256; const bg = bc.getContext("2d")!;
    const gr = bg.createLinearGradient(0, 0, 1024, 0); gr.addColorStop(0, kit.baza); gr.addColorStop(1, `#${new THREE.Color(kit.baza).lerp(new THREE.Color(kit.dodatek ?? "#ffffff"), 0.3).getHexString()}`); // 2.2.0: napis czytelny na całej szerokości (biały na białym końcu gradientu znikał)
    const napis = (x: string, px: number, py: number) => { bg.strokeText(x, px, py, 990); bg.fillText(x, px, py, 990); };
    bg.strokeStyle = "rgba(0,0,0,0.7)"; bg.lineJoin = "round"; bg.lineWidth = 9;
    bg.fillStyle = gr; bg.fillRect(0, 0, 1024, 256); bg.fillStyle = "rgba(0,0,0,0.45)"; bg.fillRect(0, 150, 1024, 106);
    bg.fillStyle = "#ffffff"; bg.textAlign = "center"; bg.font = "bold 76px Arial"; napis(`${kolor === "złote" ? "MISTRZ" : kolor === "srebrne" ? "WICEMISTRZ" : "BRĄZ"} · ${klub.nazwa.toUpperCase()}`.slice(0, 34), 512, 110);
    bg.font = "bold 46px Arial"; napis(`${liga} · ${s.sezon}/${String((s.sezon + 1) % 100).padStart(2, "0")}`.slice(0, 48), 512, 222);
    const bt = new THREE.CanvasTexture(bc); bt.colorSpace = THREE.SRGBColorSpace;
    const baner = new THREE.Mesh(new THREE.PlaneGeometry(8, 2), new THREE.MeshBasicMaterial({ map: bt, color: 0xdddddd })); baner.position.set(0, 2.9, -2.2); scena.add(baner);
    // P18: herb mistrza jako metalowa bryła 3D po obu stronach banera (herb3d.ts — ten sam herb co w UI; jedna bryła w pamięci)
    const metalHerbu = kolor === "złote" ? "zloty" : "srebrny";
    const herby3d = [-1, 1].map((sx) => { const h = utworzHerb3D(scena, { klub }, { rozmiar: 1.5, wariant: metalHerbu, obrot: 0.5 * sx }); h.grupa.position.set(sx * 4.75, 2.9, -2.1); return h; });
    // projekt kompletu (Studio strojów 3D) + sponsorzy klubu
    const sponsorzy = sponsorzyStroju(s, klub);
    const stroj = strojeSceny(s, klub);
    // 2.2.0: ludzie stoją NA podeście (animuj/grajPoze ustawiają wysokość 0 — bez tej grupy cała drużyna była po kolana w podeście)
    const naPodescie = new THREE.Group(); naPodescie.position.y = 0.3; scena.add(naPodescie);
    // drużyna: 11 zawodników z największą liczbą meczów, kapitan w środku
    const kadra = klub.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean).sort((a, b) => (b.mecze ?? 0) - (a.mecze ?? 0) || b.umiej - a.umiej).filter((z, _i, L) => z.poz !== "BR" || z === L.find((x) => x.poz === "BR")).sort((a, b) => +(b.poz === "BR") - +(a.poz === "BR")).slice(0, 11); // pierwszy bramkarz zawsze w grupie, w swoim stroju
    const kapId = klub.id === s.mojKlub && s.kapitan && kadra.some((z) => z.id === s.kapitan) ? s.kapitan : [...kadra].sort((a, b) => b.wiek - a.wiek)[0]?.id;
    const kapitanZ = kadra.find((z) => z.id === kapId), ustawieni = [...(kapitanZ ? [kapitanZ] : []), ...rozstawBramkarzy(kadra.filter((z) => z.id !== kapId), (z) => z.poz === "BR")];
    const zaw: { p: Postac; id: string; x: number }[] = [];
    ustawieni.forEach((z, i) => {
      const x = i === 0 ? 0 : (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 0.62;
      const sc = stroj(z), kit = sc.kit, ks = kompletSceny(z, kit, { poziom: klub.poziom, producent: sponsorzy.producent });
      const p = stworzPostac({ ...wyglad3D(z, { poziom: klub.poziom }), ...ks.opcje, ...sc.opcje, twarz: true, koszulka: kit.baza, dodatek: kit.dodatek, wzor: kit.wzor, spodenki: kit.spodenki ?? kit.dodatek ?? kit.baza, getry: kit.getry ?? kit.baza, nr: z.numer ?? 0, nazwisko: z.nazwisko,
        seed: [...z.id].reduce((a, ch) => a + ch.charCodeAt(0) * 7, 0), model: true });
      p.g.position.set(x, 0, -0.2 - Math.abs(x) * 0.08); p.g.rotation.y = -x * 0.05; naPodescie.add(p.g); zaw.push({ p, id: z.id, x });
      ks.warstwy(p.rig); sc.poBudowie(p);
      if (z.id === kapId && p.rig) try { opaskaKapitana3D(p.rig, opaskaKlubowa(kit, { id: klub.id, nazwa: klub.nazwa }, opaskaSceny(s, klub.id)), false, kolorRekawaProjektu({ wzor: kit.wzor ?? "jednolity", baza: kit.baza, dodatek: kit.dodatek ?? kit.baza })); } catch { /* model bez rig */ } // 2.1.15: opaska kapitana 3D
    });
    zapamietajWiek(dnaTreneraGracza(s), wiekTreneraGracza(s)); // łatka 1.6.6: twarz trenera gracza starzeje się z sezonami (jak portret)
    const trener = stworzPostac({ dna: dnaTreneraGracza(s), budowa: budowaTreneraGracza(s), rola: "trener", osoba: "trener-moj", twarz: true, ...opcjeSztabuSceny(s, klub, "trener", "trener-moj"), nr: 0, seed: 21, model: true, cywil: true }); // 2.1.12: ubiór sztabu z jednego źródła
    trener.g.position.set(3.45, 0, 0.35); trener.g.rotation.y = -0.5; naPodescie.add(trener.g);
    // przedstawiciel związku (dekoruje medalami) — osoba z trwałym id, z którego wynika DNA
    const dzialacz = postacOsoby("prezes", `dzialacz-zpn-${klub.id}`, {}, { twarz: true, seed: 4242, siwy: true }, false); // 2.1.12: ubiór osoby z jednego źródła
    dzialacz.g.position.set(-3.5, 0, 0.6); naPodescie.add(dzialacz.g);
    // medale (pojawiają się po kolei) i puchar
    const medale: THREE.Group[] = [];
    const kap = zaw[0];
    const wzorTrofeum = zPucharem ? trofeum(rodzajTrofeum(liga, "mistrz", wojKlubu(klub))) : null; // 2.2.0: prawdziwe trofeum tej ligi (to samo co w gablocie)
    const cup = wzorTrofeum ?? puchar(); if (!wzorTrofeum) cup.scale.setScalar(1.6); jasnyMetal(cup); const yCup = wzorTrofeum ? 0 : 0.1; cup.position.set(-3.6, 0.75 + yCup, 0.6); cup.visible = zPucharem; scena.add(cup);
    const stolik = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.75, 0.6), new THREE.MeshStandardMaterial({ color: 0xf2f2f2 })); stolik.position.set(-3.6, 0.375, 0.6); scena.add(stolik);
    // konfetti w barwach klubu + iskry sztucznych ogni
    const konfetti = konfettiPaski(scena, [kit.baza, kit.dodatek ?? "#ffffff", 0xe0b030], 1500, { x: 9, y: 6, z: 7, srodek: [0, 1] }); konfetti.siatka.visible = false;
    const grupa = miejscaFety(Math.max(0, zaw.length - 1)); // miejsca w zwartej grupie za kapitanem po wzniesieniu
    const cam = new THREE.PerspectiveCamera(42, W() / H(), 0.1, 80);
    let t = 0, ost = performance.now(), raf = 0, fleszT = 0, ogienT = 2;
    const T_MEDALE = 1.2, CO_MEDAL = 0.55, T_KONIEC = T_MEDALE + zaw.length * CO_MEDAL, T_PUCHAR = T_KONIEC + 3.3, T_UNIES = T_PUCHAR + 2.6; // 2.2.0: czas na dojście do stolika i z powrotem
    const dzL = koscRig(dzialacz.rig, "hand_l"), dzP = koscRig(dzialacz.rig, "hand_r"), vA = new THREE.Vector3(), vB = new THREE.Vector3();
    const krok = (dt: number) => {
      t += dt;
      const ileMedali = Math.max(0, Math.min(zaw.length, Math.floor((t - T_MEDALE) / CO_MEDAL) + 1));
      // przedstawiciel związku idzie wzdłuż szeregu z medalami, potem wraca po puchar
      const cel = t < T_MEDALE ? -3.5 : t < T_KONIEC ? (zaw[Math.min(zaw.length - 1, ileMedali)]?.x ?? 0) - 0.1 : t < T_PUCHAR ? -3.1 : t < T_UNIES + 0.5 ? (zPucharem ? -0.6 : -3.1) : -3.2;
      const dx = cel - dzialacz.g.position.x, idzie = Math.abs(dx) > 0.05; dzialacz.g.position.x += Math.sign(dx) * Math.min(Math.abs(dx), dt * 2.2);
      // 2.2.0: idzie przodem, przy medalach i pucharze stoi twarzą do zawodników (dotąd szedł bokiem, twarzą do kamery), potem odchodzi na bok
      const xD = dzialacz.g.position.x, niesie = zPucharem && t > T_PUCHAR && t <= T_UNIES;
      obrocDo(dzialacz.g, idzie ? Math.sign(dx) * Math.PI / 2 : t < T_MEDALE ? 0 : t < T_KONIEC ? Math.PI : t < T_PUCHAR ? -Math.PI / 2 : Math.atan2((kap?.x ?? 0) - xD, -0.8), dt, 7);
      if (dzialacz.rig) { if (idzie) idzModel(dzialacz, 1.4, dt); else grajPoze(dzialacz, t > T_UNIES ? "klaszcze" : "stoi", dt); } else animuj(dzialacz, idzie ? 1.4 : 0, dt);
      gest(dzialacz, 0, [0.22, -0.45, 0.85], niesie ? 1 : 0); gest(dzialacz, 1, [-0.22, -0.45, 0.85], niesie ? 1 : 0); // puchar niesiony oburącz przed sobą
      for (const [i, z] of zaw.entries()) {
        const swietuje = t > T_UNIES && i > 0;
        if (t > T_UNIES && zPucharem) { const q = i ? grupa[i - 1] : { x: 0, z: 0.45, obrot: 0 }, k = Math.min(1, dt * 4), g = z.p.g; g.position.x += (q.x - g.position.x) * k; g.position.z += (q.z + 0.2 - g.position.z) * k; g.rotation.y += (q.obrot - g.rotation.y) * k; } // zwarta grupa za kapitanem
        if (i === 0 && t > T_UNIES && zPucharem) { if (!trzymajPuchar(z.p, cup, scena, dt, t)) grajPoze(z.p, "trzymaSzal", dt); }
        else if (swietuje && zPucharem && cieszSie(z.p, i - 1, t, dt)) { /* ręce w górze, objęcia */ }
        else if (swietuje) { if (z.p.poza !== "radosc" || z.p.pozaT <= 0.05) { z.p.poza = "radosc"; z.p.pozaT = 1.6 + (i % 3) * 0.3; } animuj(z.p, 0, dt); }
        else if (t > T_UNIES) grajPoze(z.p, "klaszcze", dt, i * 0.13);
        else grajPoze(z.p, i < ileMedali ? "klaszcze" : "stoi", dt, i * 0.17);
        if (i < ileMedali && !medale[i]) medalNaSzyi(z.p, (medale[i] = medal(kolor)), /ekstraklasa/i.test(liga) ? WSTEGA_MEDALU : "#c8102e");
      }
      if (trener.rig) grajPoze(trener, t > T_UNIES ? "klaszcze" : "stoi", dt); else animuj(trener, 0, dt);
      // puchar: na stoliku → w rękach działacza → kapitan → nad głową
      if (zPucharem && kap) {
        if (t > T_UNIES && kap.p.rig) { /* w dłoniach kapitana (trzymajPuchar wyżej) — ten sam chwyt co na fecie i w finale pucharu */ }
        else if (t > T_UNIES) cup.position.set(kap.x, 2.6 + Math.sin(t * 3) * 0.05, 0);
        else if (t > T_PUCHAR) {
          if (dzL && dzP) { dzialacz.g.updateMatrixWorld(true); dzL.getWorldPosition(vA); dzP.getWorldPosition(vB); cup.position.copy(vA).add(vB).multiplyScalar(0.5); cup.position.y -= 0.06; } else cup.position.set(xD + 0.3, 1.3, 0.6);
          cup.rotation.y = dzialacz.g.rotation.y;
        }
      }
      konfetti.siatka.visible = t > T_UNIES;
      if (konfetti.siatka.visible) {
        konfetti.krok(t, dt);
        ogienT -= dt; if (ogienT <= 0) { ogienT = 0.6 + Math.random() * 1.4; ogien.intensity = 90; ogien.color.setHSL(Math.random(), 0.8, 0.6); ogien.position.set((Math.random() - 0.5) * 16, 7 + Math.random() * 4, -10); }
      }
      ogien.intensity *= 0.9;
      for (const h of herby3d) h.klatka(dt);
      fleszT -= dt; if (fleszT <= 0) { fleszT = 0.15 + Math.random() * (t > T_PUCHAR ? 0.35 : 1.2); flesz.intensity = 16; flesz.position.set((Math.random() - 0.5) * 7, 1.4 + Math.random(), 4 + Math.random() * 2); }
      flesz.intensity *= 0.8;
      // kamera: najazd na szereg w czasie dekoracji, potem zbliżenie na kapitana i powolny objazd
      const ob = t > T_UNIES ? Math.sin((t - T_UNIES) * 0.3) * 0.5 : 0; // przed grupą — nigdy za plecami
      const dist = t > T_UNIES ? 5.2 : t > T_PUCHAR + 1.1 ? 4.6 : 7.5; // zbliżenie, gdy puchar jest już blisko kapitana
      const cx = t < T_PUCHAR + 1.1 && t > T_MEDALE ? dzialacz.g.position.x * 0.5 : 0;
      cam.position.set(cx + Math.sin(ob) * dist, 1.9 + (t > T_UNIES ? 0.6 : 0), Math.cos(ob) * dist); cam.lookAt(cx * 0.8, 1.5, 0);
    };
    for (let i = 0; i < przewin * 20; i++) krok(0.05);
    const petla = () => { raf = requestAnimationFrame(petla); const n = performance.now(), dt = Math.min(0.05, (n - ost) / 1000); ost = n; krok(dt); if (sz.czyRysowac(performance.now())) sz.klatka(scena, cam); };
    raf = requestAnimationFrame(petla);
    const resize = () => { renderer.setSize(W(), H()); cam.aspect = W() / H(); cam.updateProjectionMatrix(); };
    window.addEventListener("resize", resize); setTimeout(resize, 60);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); for (const h of herby3d) h.zwolnij(); sz.zwolnij(scena); };
    }, () => setBrak3D(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [klub.id, model, kolor]);
  if (brak3D) return <KadrSceny klucz={klKadru} proporcja={16 / 10} statyczny />;
  return <View ref={host as never} style={{ width: "100%", aspectRatio: 16 / 10, backgroundColor: "#0b1020", borderRadius: 12, overflow: "hidden" }} />;
}
