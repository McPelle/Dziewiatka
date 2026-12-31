// 1.6.4: harness oznaczeń odzieży — sędzia (znak partnera technicznego), sztab z ławki Mecz3D (te same wywołania co Mecz3D:
// ubiorSztabuKlubu → opcjePostaciSztabu(ub, { marka: producentKlubu, herb, nazwa }) → stworzPostac), prawdziwe sceny Szatnia3D
// i Konferencja3D. Parametry: ?scena=sedzia|sztab|szatnia|konferencja, &kontekst=ekstra|zpn|uefa (sędzia), &poziom=N (szczebel
// klubu — od niego zależy ubiór trenera: Ekstraklasa płaszcz/garnitur bez oznaczeń, niżej dres/kurtka z oznaczeniami), &tyl=1.
import { CeremoniaPucharu3D } from "../../src/ui/CeremoniaPucharu3D";
import { CeremoniaMistrzostwa3D } from "../../src/ui/three/CeremoniaMistrzostwa3D";
import { Feta3D } from "../../src/ui/three/Trofea3D";
import { createRoot } from "react-dom/client";
import { View } from "react-native";
import * as THREE from "three";
import stan from "../zdjecie-druzyny/podglad/stan.json";
import { stworzPostac } from "../../src/ui/three/zawodnik3d";
import { ladujModele } from "../../src/ui/three/pilkarzModel";
import { opcjePostaciSztabu, ubiorSztabuKlubu } from "../../src/ui/ubiorSztabu3d";
import { producentKlubu } from "../../src/engine/generatorReklamStroju/sponsorzyKlubu";
import { kontekstMeczu, wybierzKomplet } from "../../src/engine/generatorSedziow/stroje";
import { parametrySedziego3d } from "../../src/ui/three/strojSedziego3d";
import { HERBY } from "../../src/data/herby";
import { kluczHerbu } from "../../src/ui/Herb";
import { Konferencja3D, uriObrazka } from "../../src/ui/three/Konferencja3D";
import { Szatnia3D } from "../../src/ui/three/Szatnia3D";
import { kity } from "../../src/ui/strojeDane";

const q = new URLSearchParams(location.search);
const s: any = (stan as any).stan;
const k0 = s.kluby[s.mojKlub]; const klub = { ...k0, poziom: +(q.get("poziom") ?? k0.poziom) }; s.kluby[klub.id] = klub;
const scena = q.get("scena") ?? "sztab";
const W = window.innerWidth, H = window.innerHeight;
const st: any = (window as any).__harness = { gotowe: false, opis: "" };

function studio(budowa: (sc: THREE.Scene) => { cel: THREE.Vector3; od: THREE.Vector3 }) {
  const c = document.createElement("canvas"); document.getElementById("root")!.appendChild(c);
  const r = new THREE.WebGLRenderer({ canvas: c, antialias: true }); r.setPixelRatio(window.devicePixelRatio); r.setSize(W, H); r.outputColorSpace = THREE.SRGBColorSpace;
  const sc = new THREE.Scene(); sc.background = new THREE.Color("#4a5560");
  sc.add(new THREE.HemisphereLight(0xffffff, 0x445544, 1.6)); const d = new THREE.DirectionalLight(0xffffff, 2.2); d.position.set(1.5, 3, 4); sc.add(d);
  const d2 = new THREE.DirectionalLight(0xffffff, 1.2); d2.position.set(-1, 2.5, -4); sc.add(d2);
  const { cel, od } = budowa(sc); const cam = new THREE.PerspectiveCamera(30, W / H, 0.05, 50); cam.position.copy(od); cam.lookAt(cel);
  let n = 0; const petla = () => { r.render(sc, cam); if (++n === 90) st.gotowe = true; requestAnimationFrame(petla); }; petla();
}
async function start() {
  const tyl = q.get("tyl") === "1";
  if (scena === "sedzia") {
    await ladujModele();
    const kont = q.get("kontekst") ?? "ekstra";
    const ctx = kont === "uefa" ? kontekstMeczu("Liga Mistrzów", 1, "Liga Mistrzów") : kont === "zpn" ? kontekstMeczu("Klasa A", 7, undefined, false, "Małopolski ZPN") : kontekstMeczu("Ekstraklasa", 1);
    const k = wybierzKomplet(ctx, ["#c8102e", "#ffffff"]); st.opis = `${k.nazwa} · partner techniczny: ${k.producent}`;
    studio((sc) => { const p = stworzPostac({ rola: "sedzia" as any, osoba: "sedzia-" + kont, sedzia: true, nr: 0, seed: 7, model: true, ...parametrySedziego3d(k, false) } as any); sc.add(p.g);
      return { cel: new THREE.Vector3(0, 1.36, 0), od: new THREE.Vector3(0.05, 1.42, 1.75) }; });
  } else if (scena === "sztab") {
    await ladujModele();
    const herb = klub.herbWlasny ?? uriObrazka((HERBY as any)[kluczHerbu(klub) ?? ""]);
    const odz = { marka: producentKlubu(s, klub), herb, nazwa: klub.nazwa }; // jak Mecz3D.odzSd
    st.opis = `${klub.nazwa} (poziom ${klub.poziom}) · producent: ${odz.marka}`;
    studio((sc) => {
      ([["trener", "trener-moj", 0], ["kierownik", "kierownik-moj", 0]] as const).filter(([rola]) => rola === (q.get("osoba") ?? "trener")).forEach(([rola, id, x], i) => { i = rola === "trener" ? 0 : 1;
        const ub = ubiorSztabuKlubu(s, klub, rola as any, id); const p = stworzPostac({ rola: i ? "sztab" : "trener", osoba: id, koszulka: "#1d2536", spodenki: "#1d2536", getry: "#1d2536", nr: 0, seed: 21 + i, model: true, cywil: true, ...opcjePostaciSztabu(ub, odz) } as any);
        p.g.position.x = x; if (tyl) p.g.rotation.y = Math.PI; sc.add(p.g); st.opis += ` · ${rola}: ${ub.gora}`;
      });
      return { cel: new THREE.Vector3(0, 1.25, 0), od: new THREE.Vector3(0, 1.32, 2.2) };
    });
  } else {
    const kit = kity(klub).pole[0], kitBr = kity(klub).br?.[0] ?? kit;
    const zaw = (klub.zawodnicy ?? []).slice(0, 11);
    if (scena === "ceremonia") s.kluby.finalista = { ...klub, id: "finalista", nazwa: "Lech Poznań", rezerwaId: undefined }; // świat podglądu ma jeden klub
    if (scena === "feta" || scena === "ceremonia" || scena === "mistrz") s.taktyka ??= { sklad: [] };
    const el = scena === "feta" ? <Feta3D s={s} klub={klub} tytul="Puchar Polski" />
      : scena === "ceremonia" ? <CeremoniaPucharu3D s={s} zwyciezca={klub.id} finalista="finalista" rodzaj="pp" wynik="2:1" onZamknij={() => undefined} przewin={+(q.get("przewin") ?? 0)} />
      : scena === "mistrz" ? <CeremoniaMistrzostwa3D s={s} klub={klub} liga="Ekstraklasa" przewin={+(q.get("przewin") ?? 0)} />
      : scena === "szatnia"
      ? <Szatnia3D s={s} klub={klub} zawodnicy={zaw} kit={kit as any} kitBr={kitBr as any} nastroj={0} mowi={false} przed={false} />
      : <Konferencja3D klub={klub} marka={producentKlubu(s, klub)} sponsorzy={(s.sponsorzy ?? []).map((x: any) => x.nazwa)} typ="przed" nastroj={0} nrPytania={1} nrOdpowiedzi={0} trenerDna={s.trenerDna} poziom={klub.poziom} />;
    st.opis = `${klub.nazwa} (poziom ${klub.poziom}) · producent: ${producentKlubu(s, klub)}`;
    createRoot(document.getElementById("root")!).render(<View style={{ width: W, height: H }}>{el}</View>);
    setTimeout(() => { st.gotowe = true; }, +(q.get("czekaj") ?? 16000));
  }
}
start();
