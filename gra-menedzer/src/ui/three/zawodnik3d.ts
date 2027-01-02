// Zawodnik 3D z przegubami (biodra, kolana, ramiona) — animacja biegu, strzału, wślizgu, rzutu bramkarza i cieszynki.
// Stroje: koszulka/spodenki/getry w barwach klubu, numer na plecach, osobny strój bramkarza; kolor skóry i włosów z nasionka.
import { pora, oddechKroku, poraP, miejsce, KROKOWE } from "../mecz2/silnik/obraz/szybkieWczytanie";
const kL0_ = miejsce(), kL1_ = miejsce(), kL2_ = miejsce(), kL3_ = miejsce(), kL4_ = miejsce(), kL5_ = miejsce(), kL6_ = miejsce(), kL7_ = miejsce(), kL8_ = miejsce(), kL9_ = miejsce(), kL10_ = miejsce();
import * as THREE from "three";
import { doswietl } from "../mecz2/silnik/obraz/swiatloOdbite";
import { krokStrojuPodglad } from "../mecz2/silnik/obraz/ruchStroju";
import { krojKolnierza3d, krojKolnierza3dKroki } from "./krojKolnierza3d";
import { dlugiRekaw3d, dlugiRekaw3dKroki } from "./rekawDlugi3d";
import { kolorLamowki, nalozBieliznePostaci, nalozRekawice3d, nalozRekawice3dKroki } from "./bielizna3d";
import { akcesoria3D, nalozAkcesoriaPostaci, type Akcesoria3D } from "./akcesoria3d";
import { bandazOsoby3d, bandazOsoby3dKroki, nalozSprzetOsoby, nalozSprzetOsobyKroki } from "./sprzet3d";
import { akcesoriaZawodnika } from "../../engine/generatorKorkow/akcesoria";
import { animujModel, dodajFalowanie, klatkaRig, stworzModel, stworzModelKroki, ustawLod, type Rig } from "./pilkarzModel";
import { ochraniaczeKolan, czapkaBramkarza } from "../ubior3d";
import { ujednolicSkore } from "./skoraJednolita";
import { EMOCJE, ustawTwarz, ustawTwarzKroki, type OsobaTwarzy, type TwarzModelu } from "./twarzModelu";

export interface Twarz3D { usta: THREE.Mesh; brwi: [THREE.Mesh, THREE.Mesh]; oczy: [THREE.Mesh, THREE.Mesh]; glowa: THREE.Object3D }
export interface Postac { /** P16: wizem mowy z życia postaci (krokZycia) — usta postaci proceduralnej w rytm głosu */ mowaW?: { szczeka: number; rozciag: number; zacisk: number; t: number } | null; twarz?: Twarz3D; g: THREE.Group; uda: [THREE.Object3D, THREE.Object3D]; lydki: [THREE.Object3D, THREE.Object3D]; ramiona: [THREE.Object3D, THREE.Object3D]; tulow: THREE.Object3D; faza: number; poza: "bieg" | "strzal" | "przyjecieKlatka" | "przyjecieUdo" | "przyjeciePodeszwa" | "zwod" | "zwrot" | "wybicie" | "radosc" | "rzut" | "stoi" | "lezy" | "podanie" | "glowka" | "wslizg" | "aut" | "siedzi" | "klaszcze" | "mowi" | "sluchaSiedzi" | "siedziSmutny" | "siedziRadosc" | "rekeSkrzyz" | "przyStole" | "mowiPrzyStole" | "podpis" | "trzymaSzal" | "siedziRekeSkrzyz"; pozaT: number; vS?: number; ostPoza?: string; przejT?: number; snap?: number[]; rig?: Rig; kierParady?: number; /** twarz modelu (morfy, mimika) */ twarzM?: TwarzModelu | null; emocjaT?: string }
const SKORA = [0xf1c9a5, 0xe8b48c, 0xd29b74, 0xb07a52, 0x7a4e30, 0x4e3220];
const WLOSY = [0x2b1d12, 0x4a3020, 0x8a6a3a, 0xc9a35a, 0x111111, 0x6b4a2a];

function teksturaNumeru(nr: number, kolor: string, tlo: string, nazwisko?: string): THREE.CanvasTexture {
  const c = document.createElement("canvas"); c.width = 128; c.height = 128; const g = c.getContext("2d")!;
  g.fillStyle = tlo; g.fillRect(0, 0, 128, 128);
  g.fillStyle = kolor; g.textAlign = "center";
  if (nazwisko) { g.font = "bold 16px Arial"; g.fillText(nazwisko.toUpperCase().slice(0, 11), 64, 26); }
  g.font = "bold 72px Arial"; g.textBaseline = "middle"; g.fillText(String(nr), 64, 76);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const kontrast = (hex: string) => { const c = new THREE.Color(hex); return c.r * 0.3 + c.g * 0.59 + c.b * 0.11 > 0.55 ? "#111111" : "#ffffff"; };

export function stworzPostac(o: { /** słabszy telefon: nadruk piersi kompletu (piersKoszulki) */ piers?: import("./piersKoszulki").PiersKoszulki; /** 2.2.0: dziecko (eskorta, podający) — bez sprzętu z DNA (sprzet3d) */ dziecko?: boolean; /** plan 9.6: prawdziwe ubranie osoby spoza drużyn (odziez4k) */ ubranie?: import("./odziez4k").OdziezOsoby; /** 2.1.23 (S3, za zgodą S5): bramkarz hali i plaży — miękkie ochraniacze kolan (kolor) i czapka bramkarza (kolor); brak = wygląd bez zmian */ ochraniaczeKolan?: string; czapkaBramkarza?: string; /** 2.1.10 */ krojNapisu?: import("../../engine/wygladDodatki").KrojNapisu; akcesoria?: Akcesoria3D | null; budowa?: BudowaCiala; skocz?: number; sponsor?: string; projekt?: import("./pilkarzModel").ProjektTekstura; sponsorzy?: import("../sponsorzyStroju").SponsorzyStroju; twarzOs?: OsobaTwarzy; bezTwarzy?: boolean; dna?: number; rola?: import("../../engine/dna").RolaOsoby; osoba?: string; skora?: string; wlosy?: string; lysy?: boolean; styl?: number; zarost?: boolean; siwy?: boolean; twarz?: boolean; koszulka: string; dodatek?: string; spodenki: string; getry: string; nr: number; nazwisko?: string; seed: number; sedzia?: boolean; /** 1.6.3: partner techniczny (znak na piersi sędziego) */ producent?: string; /** 1.6.3: odzież klubowa sztabu */ odziez?: import("./pilkarzModel").OdziezSztabu3d; wzor?: "pasy" | "rekaw" | "jednolity"; model?: boolean; lekka?: boolean; /** 2.1.20 (sesja 5): poziom szczegółu postaci 4K (0 bliski, 1 średni, 2 daleki) — pilkarzModel.OpcjeModelu.lod */ lod?: 0 | 1 | 2; naszywka?: boolean | { gora: string; linie: [string, string]; kolor: string }; dlugiRekaw?: boolean; lajkry?: string; skarpety?: string; /** łatka 1.4: getry cięte + skarpety antypoślizgowe / klasyczne; taśma na skarpecie */ skarpetyStyl?: import("../../engine/kompletMeczowy/getry").StylSkarpet; skarpetyTasma?: boolean; /** 2.1.14 */ skarpetyMarka?: string; /** 2.1.14: kolor bandaża (Ubior.bandaz.kolor = warstwa termo) */ bandazKolor?: string; termo?: string; rekawiczki?: string; rekawiceBr?: { akcent?: string; dlon?: string; napis?: string; kroj?: import("../../engine/generatorKorkow/akcesoria").KrojRekawic; detale?: import("../../engine/generatorKorkow/akcesoria").DetaleRekawic }; rekawiceMarka?: string; cywil?: boolean; napis?: string; napisKolor?: string; /** sesja 7: numer kamizelki służb (pod napisem) */ napisNr?: string; /** kolor butów (np. sztab: buty treningowe) — brak = korki z ziarna */ buty?: string; /** korki3d: akcent cholewki, rodzaj kołków (null — bez kołków) */ butyAkcent?: string; korki?: import("./korki3d").RodzajKorkow | null; /** 2.1.20: plaża (Przepis 4 BSWW) — boso: bez butów, getrów, skarpet i ochraniaczy; opaski na kostkę dozwolone */ boso?: boolean }): Postac {
  let kob = false; if (o.model && !o.bezTwarzy && (o.ubranie || o.rola === "sedzia")) { try { const pt = parametryTwarzy(uzupelnijOsobe(o.twarzOs ?? { dna: o.dna, seed: o.osoba ?? `seed:${o.seed}`, rola: o.rola })); kob = pt.plec === "K" && !pt.dziecko; /* dziewczynka ma sylwetkę dziecka, nie dorosłej kobiety */ } catch { /* bez danych — sylwetka męska */ } }
  if ((globalThis as { __pieczeLekko?: boolean }).__pieczeLekko) o = { ...o, lekka: true } as typeof o;
  if (o.model) {
    const md = stworzModel({ ...o, ...(kob ? { kobieta: true } : {}), ...(o.ubranie ? { ubranie: { ...o.ubranie, kobieta: kob } } : {}), skora: o.skora, wlosy: o.siwy ? "#a7a7a2" : o.wlosy });
    if (md) {
      const atrapa = () => new THREE.Object3D(); // stawy zastąpione szkieletem — gesty przez gest() (celowanie kośćmi ramion)
      const bark = (x: number) => { const b = new THREE.Object3D(); b.position.set(x, 1.5, 0); md.g.add(b); return b; }; // zgodność ze starym API; rekwizyty: wDloni()
      const tul = new THREE.Object3D(); tul.position.y = 1.0; md.g.add(tul);
      const cien = new THREE.Mesh(new THREE.CircleGeometry(0.42, 28), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25, depthWrite: false }));
      cien.rotation.x = -Math.PI / 2; cien.position.y = 0.015; md.g.add(cien);
      { const sy = md.g.userData.sylwetka as { szer: number } | undefined; if (sy) cien.scale.set(sy.szer, sy.szer * 0.92, 1); } // cień szerszy u masywnych (skala postaci już w g)
      const uda: [THREE.Object3D, THREE.Object3D] = [atrapa(), atrapa()], lydki: [THREE.Object3D, THREE.Object3D] = [atrapa(), atrapa()], ramiona: [THREE.Object3D, THREE.Object3D] = [bark(-0.22), bark(0.22)];
      // twarz z DNA osoby (ta sama co na portrecie): morfy kształtu, karnacja, włosy, mimika i mruganie
      let twarzM: TwarzModelu | null = null;
      if (!o.bezTwarzy) { try { twarzM = ustawTwarz(md.g, o.twarzOs ?? { dna: o.dna, seed: o.osoba ?? `seed:${o.seed}`, rola: o.rola }); } catch { twarzM = null; } }
      if (twarzM) { md.g.userData.twarz = twarzM; if (twarzM.zywa) twarzM.zywa.rig = md.rig; } // twarz żywa: zadyszka i pot z wysiłku postaci
      // jedna skóra na całym ciele (łatka 1.6, skoraJednolita.ts): dekolt, przedramiona, dłonie i łydka nad opuszczonym getrem —
      // ten sam mnożnik karnacji, ta sama funkcja ożywienia co twarz i uda, ta sama szorstkość (także bez twarzy z DNA)
      ujednolicSkore(md.g);
      const lekkoP = !!(globalThis as { __pieczeLekko?: boolean }).__pieczeLekko; if (!lekkoP) nalozBieliznePostaci(md.g); // łatka 1.6.2: lajkry na udzie, termo/golf przy szyi (bielizna3d) — po twarzy, na jej materiale skóry
      if (!lekkoP) nalozAkcesoriaPostaci(md.g); // P6: opaska na nadgarstek i taśma kinezjologiczna (akcesoria3d) — też na materiale skóry po twarzy
      if (!lekkoP) try { md.g.userData.sprzetP21 = nalozSprzetOsoby(md.rig, { ...o, getry: o.getry, rola: o.rola ?? (o.sedzia ? "sedzia" : undefined) }); } catch { /* model bez szkieletu */ } // P21: koszulka, tejpy, opaska na włosy, getry nad kolano (kreator)
      if (md.rig && (o.ochraniaczeKolan || o.czapkaBramkarza)) { try { if (o.ochraniaczeKolan) ochraniaczeKolan(md.rig, o.ochraniaczeKolan); if (o.czapkaBramkarza) czapkaBramkarza(md.rig, o.czapkaBramkarza); } catch { /* model bez szkieletu */ } } // 2.1.23: Przepis 4 hali / plaży (opcjonalne)
      if (o.dlugiRekaw && !o.cywil && !o.lekka) try { dlugiRekaw3d(md.g, `#${kolorLamowki(o.koszulka, o.dodatek).getHexString()}`, !!(o.rekawiczki || o.rekawiceBr), false); } catch { /* model bez rąk 4K */ } // 2.2.0: długi rękaw bez szwu, z mankietem
      if (!lekkoP) try { nalozRekawice3d(md.g); } catch { /* model bez dłoni 4K */ } // 2.2.0: rękawica jako bryła z mankietem
      if (o.dlugiRekaw && !o.lekka) try { bandazOsoby3d(md.rig, { ...o, getry: o.getry, rola: o.rola ?? (o.sedzia ? "sedzia" : undefined) }); } catch { /* model bez dłoni 4K */ } // 2.3.0: bandaż pod mankietem
      if (!o.lekka && !o.cywil) try { const ds = (o.projekt?.tex.image as { dataset?: { kolnierzKod?: string } } | undefined)?.dataset, fl = md.rig?.falowanie; krojKolnierza3d(md.g, ds?.kolnierzKod || (o as { kolnierz?: string }).kolnierz, fl ? (m) => dodajFalowanie(m, fl) : undefined); } catch { /* sam ściągacz */ } // 2.2.0: krój kołnierza kompletu
      ustawLod(md.g, o.lod ?? 0); // 2.1.20: poziom szczegółu po złożeniu (twarz, karty włosów, bielizna, sprzęt należą do poziomu 0)
      doswietl(md.g); return { g: md.g, uda, lydki, ramiona, tulow: tul, faza: (o.seed % 100) / 15, poza: "stoi", pozaT: 0, rig: md.rig, twarzM };
    }
  }
  const g = new THREE.Group();
  const skora = new THREE.MeshStandardMaterial({ color: o.skora ?? SKORA[o.seed % 3], roughness: 0.7 });
  const kosz = new THREE.MeshStandardMaterial({ color: o.koszulka, roughness: 0.75 });
  const spod = new THREE.MeshStandardMaterial({ color: o.spodenki, roughness: 0.8 });
  const getr = new THREE.MeshStandardMaterial({ color: o.getry, roughness: 0.8 });
  const but = new THREE.MeshStandardMaterial({ color: o.seed % 3 === 0 ? 0xffffff : o.seed % 3 === 1 ? 0x111111 : 0xff5522, roughness: 0.4 });
  // tułów (koszulka) + numer z tyłu
  const tulow = new THREE.Group(); tulow.position.y = 1.0; g.add(tulow);
  const korpus = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.42, 4, 10), kosz); korpus.position.y = 0.32; korpus.scale.set(1.15, 1, 0.75); korpus.castShadow = true; tulow.add(korpus);
  const numer = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), new THREE.MeshStandardMaterial({ map: teksturaNumeru(o.nr, kontrast(o.koszulka), o.koszulka, o.nazwisko), roughness: 0.8 }));
  numer.position.set(0, 0.36, -0.158); numer.rotation.y = Math.PI; if (o.nr > 0) tulow.add(numer); // trener, sędziowie, kibice — bez numeru
  const dod = new THREE.MeshStandardMaterial({ color: o.dodatek ?? o.spodenki, roughness: 0.75 });
  if (o.wzor === "pasy") for (let i = -1; i <= 1; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.52, 0.315), dod); p.position.set(i * 0.13, 0.33, 0); tulow.add(p); }
  { const kol = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.018, 6, 14), dod); kol.rotation.x = Math.PI / 2; kol.position.y = 0.68; tulow.add(kol); } // kołnierzyk w kolorze dodatku
  // atletyczna sylwetka: szersze barki (kopuły w kolorze koszulki), zwężenie w pasie
  for (const sx of [-1, 1]) { const bark = new THREE.Mesh(new THREE.SphereGeometry(0.105, 10, 8), kosz); bark.position.set(sx * 0.21, 0.57, 0); bark.scale.set(1, 0.85, 0.9); bark.castShadow = true; tulow.add(bark); }
  korpus.scale.set(1.22, 1, 0.78);
  if (o.nr > 0) { const nrP = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.11), new THREE.MeshStandardMaterial({ map: teksturaNumeru(o.nr, kontrast(o.koszulka), o.koszulka), roughness: 0.8, transparent: true })); nrP.position.set(0.075, 0.5, 0.162); tulow.add(nrP); } // mały numer na piersi
  const szyja = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.1), skora); szyja.position.y = 0.72; tulow.add(szyja);
  const glowa = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 12), skora); glowa.position.y = 0.88; glowa.scale.set(0.95, 1.08, 1); glowa.castShadow = true; tulow.add(glowa);
  // fryzura wg stylu (0 krótkie, 1 bardzo krótkie, 2 dłuższe z przedziałkiem, 3 łysy, 4 kręcone), siwienie z wiekiem, zarost
  const kolW = o.siwy ? "#a7a7a2" : o.wlosy ?? WLOSY[(o.seed >>> 2) % WLOSY.length];
  const matW = new THREE.MeshStandardMaterial({ color: kolW, roughness: 0.9 });
  const zasieg = o.styl === 1 ? 0.34 : o.styl === 2 ? 0.5 : o.styl === 4 ? 0.42 : 0.3 + (o.seed % 4) * 0.06;
  const wl = new THREE.Mesh(new THREE.SphereGeometry(o.styl === 4 ? 0.15 : o.styl === 1 ? 0.133 : 0.137, 14, 10, 0, Math.PI * 2, 0, Math.PI * zasieg), matW);
  wl.visible = !o.lysy; wl.position.y = 0.9; wl.rotation.x = -0.25; tulow.add(wl);
  if (o.styl === 4 && !o.lysy) for (let i = 0; i < 7; i++) { const k = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 5), matW); const a = (i / 7) * Math.PI * 2; k.position.set(Math.cos(a) * 0.1, 0.97 + (i % 2) * 0.03, Math.sin(a) * 0.1 - 0.02); tulow.add(k); }
  if (o.styl === 2 && !o.lysy) { const tyl = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.13, 10, 1, true, Math.PI * 0.6, Math.PI * 0.8), matW); tyl.position.set(0, 0.84, -0.02); tyl.rotation.y = Math.PI; tulow.add(tyl); }
  if (o.zarost) { const br = new THREE.Mesh(new THREE.SphereGeometry(0.134, 12, 8, Math.PI * 0.15, Math.PI * 0.7, Math.PI * 0.64, Math.PI * 0.24), new THREE.MeshStandardMaterial({ color: kolW, roughness: 1 })); br.position.y = 0.88; br.scale.set(0.96, 1.08, 1.02); tulow.add(br); }
  // twarz z mimiką (zbliżenia: rozmowy, konferencje, szatnia)
  let twarz: Twarz3D | undefined;
  if (o.twarz) {
    const czarny = new THREE.MeshStandardMaterial({ color: 0x1a1410, roughness: 0.5 });
    const bialko = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
    const oko = (x: number) => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), bialko); b.position.set(x, 0.905, 0.112); const z = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), czarny); z.position.set(0, 0, 0.014); b.add(z); tulow.add(b); return b; };
    const brew = (x: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.009, 0.01), new THREE.MeshStandardMaterial({ color: WLOSY[(o.seed >>> 2) % WLOSY.length] })); m.position.set(x, 0.945, 0.118); tulow.add(m); return m; };
    const usta = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.007, 6, 16, Math.PI), new THREE.MeshStandardMaterial({ color: 0x8a3a3a }));
    usta.position.set(0, 0.835, 0.118); usta.rotation.z = Math.PI; tulow.add(usta);
    const nos = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.05, 8), skora); nos.rotation.x = Math.PI / 2; nos.position.set(0, 0.875, 0.135); tulow.add(nos);
    twarz = { usta, brwi: [brew(-0.045), brew(0.045)], oczy: [oko(-0.045), oko(0.045)], glowa };
  }
  // spodenki
  const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.21, 0.26, 12), spod); sp.position.y = 0.95; sp.scale.z = 0.75; sp.castShadow = true; g.add(sp);
  for (const sx of [-1, 1]) { const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.25, 0.08), dod); lamp.position.set(sx * 0.2, 0.95, 0); g.add(lamp); } // lampasy
  // nogi: udo (pivot w biodrze) → łydka (pivot w kolanie)
  const noga = (x: number): [THREE.Object3D, THREE.Object3D] => {
    const biodro = new THREE.Group(); biodro.position.set(x, 0.92, 0); g.add(biodro);
    const udoSk = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.3, 3, 8), skora); udoSk.position.y = -0.24; udoSk.castShadow = true; biodro.add(udoSk); // udo (skóra)
    const udo = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.088, 0.16, 10), spod); udo.position.y = -0.07; udo.castShadow = true; biodro.add(udo); // nogawka spodenek
    const kolano = new THREE.Group(); kolano.position.y = -0.45; biodro.add(kolano);
    const lyd = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.05, 0.36, 10), getr); lyd.position.y = -0.2; lyd.castShadow = true; kolano.add(lyd); // łydka zwężająca się ku kostce
    const mank = new THREE.Mesh(new THREE.CylinderGeometry(0.079, 0.077, 0.05, 10), dod); mank.position.y = -0.03; kolano.add(mank); // mankiet getrów pod kolanem
    const stopa = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.06, 0.2), but); stopa.position.set(0, -0.415, 0.03); stopa.castShadow = true; kolano.add(stopa);
    const czubek = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), but); czubek.scale.set(0.95, 0.6, 1.2); czubek.position.set(0, -0.42, 0.13); kolano.add(czubek);
    const pasek = new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.012, 0.12), new THREE.MeshStandardMaterial({ color: o.seed % 3 === 0 ? 0x111111 : 0xffffff })); pasek.position.set(0, -0.39, 0.05); kolano.add(pasek); // pasek na korku
    const podeszwa = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.015, 0.26), new THREE.MeshStandardMaterial({ color: 0x222222 })); podeszwa.position.set(0, -0.448, 0.06); kolano.add(podeszwa);
    return [biodro, kolano];
  };
  const [u1, k1] = noga(-0.1), [u2, k2] = noga(0.1);
  // ręce (pivot w barku)
  const reka = (x: number) => {
    const bark = new THREE.Group(); bark.position.set(x, 0.58, 0); tulow.add(bark);
    const r1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.22, 3, 8), o.wzor === "rekaw" ? dod : kosz); r1.position.y = -0.14; bark.add(r1);
    const r2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.22, 3, 8), skora); r2.position.y = -0.4; bark.add(r2);
    const mankR = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.035, 10), dod); mankR.position.y = -0.26; bark.add(mankR); // mankiet rękawka
    const dlon = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), skora); dlon.position.y = -0.56; dlon.scale.set(0.9, 1.1, 0.8); bark.add(dlon);
    return bark;
  };
  const ramiona: [THREE.Object3D, THREE.Object3D] = [reka(-0.27), reka(0.27)];
  // cień kontaktowy (miękka plamka pod stopami — „miękkie cienie")
  const cien = new THREE.Mesh(new THREE.CircleGeometry(0.42, 28), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false }));
  cien.rotation.x = -Math.PI / 2; cien.position.y = 0.015; g.add(cien);
  g.scale.setScalar(1.05 + ((o.seed >>> 3) % 5) * 0.025); // wzrost 1,72–1,92 m
  return { twarz, g, uda: [u1, u2], lydki: [k1, k2], ramiona, tulow, faza: (o.seed % 100) / 15, poza: "stoi", pozaT: 0 };
}
/** stworzPostac w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function stworzPostacKroki(o: { /** 2.2.0: dziecko (eskorta, podający) — bez sprzętu z DNA (sprzet3d) */ dziecko?: boolean; /** plan 9.6: prawdziwe ubranie osoby spoza drużyn (odziez4k) */ ubranie?: import("./odziez4k").OdziezOsoby; /** 2.1.23 (S3, za zgodą S5): bramkarz hali i plaży — miękkie ochraniacze kolan (kolor) i czapka bramkarza (kolor); brak = wygląd bez zmian */ ochraniaczeKolan?: string; czapkaBramkarza?: string; /** 2.1.10 */ krojNapisu?: import("../../engine/wygladDodatki").KrojNapisu; akcesoria?: Akcesoria3D | null; budowa?: BudowaCiala; skocz?: number; sponsor?: string; projekt?: import("./pilkarzModel").ProjektTekstura; sponsorzy?: import("../sponsorzyStroju").SponsorzyStroju; twarzOs?: OsobaTwarzy; bezTwarzy?: boolean; dna?: number; rola?: import("../../engine/dna").RolaOsoby; osoba?: string; skora?: string; wlosy?: string; lysy?: boolean; styl?: number; zarost?: boolean; siwy?: boolean; twarz?: boolean; koszulka: string; dodatek?: string; spodenki: string; getry: string; nr: number; nazwisko?: string; seed: number; sedzia?: boolean; /** 1.6.3: partner techniczny (znak na piersi sędziego) */ producent?: string; /** 1.6.3: odzież klubowa sztabu */ odziez?: import("./pilkarzModel").OdziezSztabu3d; wzor?: "pasy" | "rekaw" | "jednolity"; model?: boolean; lekka?: boolean; /** 2.1.20 (sesja 5): poziom szczegółu postaci 4K (0 bliski, 1 średni, 2 daleki) — pilkarzModel.OpcjeModelu.lod */ lod?: 0 | 1 | 2; naszywka?: boolean | { gora: string; linie: [string, string]; kolor: string }; dlugiRekaw?: boolean; lajkry?: string; skarpety?: string; /** łatka 1.4: getry cięte + skarpety antypoślizgowe / klasyczne; taśma na skarpecie */ skarpetyStyl?: import("../../engine/kompletMeczowy/getry").StylSkarpet; skarpetyTasma?: boolean; /** 2.1.14 */ skarpetyMarka?: string; /** 2.1.14: kolor bandaża (Ubior.bandaz.kolor = warstwa termo) */ bandazKolor?: string; termo?: string; rekawiczki?: string; rekawiceBr?: { akcent?: string; dlon?: string; napis?: string; kroj?: import("../../engine/generatorKorkow/akcesoria").KrojRekawic; detale?: import("../../engine/generatorKorkow/akcesoria").DetaleRekawic }; rekawiceMarka?: string; cywil?: boolean; napis?: string; napisKolor?: string; /** sesja 7: numer kamizelki służb (pod napisem) */ napisNr?: string; /** kolor butów (np. sztab: buty treningowe) — brak = korki z ziarna */ buty?: string; /** korki3d: akcent cholewki, rodzaj kołków (null — bez kołków) */ butyAkcent?: string; korki?: import("./korki3d").RodzajKorkow | null; /** 2.1.20: plaża (Przepis 4 BSWW) — boso: bez butów, getrów, skarpet i ochraniaczy; opaski na kostkę dozwolone */ boso?: boolean }): Promise<Postac> {
  let kob = false; if (pora()) await oddechKroku(); if (o.model && !o.bezTwarzy && (o.ubranie || o.rola === "sedzia")) { if (pora()) await oddechKroku(); try { if (pora()) await oddechKroku(); const pt = parametryTwarzy(uzupelnijOsobe(o.twarzOs ?? { dna: o.dna, seed: o.osoba ?? `seed:${o.seed}`, rola: o.rola })); if (pora()) await oddechKroku(); kob = pt.plec === "K" && !pt.dziecko; /* dziewczynka ma sylwetkę dziecka, nie dorosłej kobiety */ } catch { /* bez danych — sylwetka męska */ } }
  if (pora()) await oddechKroku(); if ((globalThis as { __pieczeLekko?: boolean }).__pieczeLekko) o = { ...o, lekka: true } as typeof o;
  if (pora()) await oddechKroku(); if (o.model) {
    if (pora()) await oddechKroku(); const md = (await stworzModelKroki({ ...o, ...(kob ? { kobieta: true } : {}), ...(o.ubranie ? { ubranie: { ...o.ubranie, kobieta: kob } } : {}), skora: o.skora, wlosy: o.siwy ? "#a7a7a2" : o.wlosy }));
    if (pora()) await oddechKroku(); if (md) {
      if (pora()) await oddechKroku(); const atrapa = () => new THREE.Object3D(); // stawy zastąpione szkieletem — gesty przez gest() (celowanie kośćmi ramion)
      if (pora()) await oddechKroku(); const bark = (x: number) => { const b = new THREE.Object3D(); b.position.set(x, 1.5, 0); md.g.add(b); return b; }; // zgodność ze starym API; rekwizyty: wDloni()
      if (pora()) await oddechKroku(); const tul = new THREE.Object3D(); if (pora()) await oddechKroku(); tul.position.y = 1.0; if (pora()) await oddechKroku(); md.g.add(tul);
      if (pora()) await oddechKroku(); const cien = new THREE.Mesh(new THREE.CircleGeometry(0.42, 28), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25, depthWrite: false }));
      if (pora()) await oddechKroku(); cien.rotation.x = -Math.PI / 2; if (pora()) await oddechKroku(); cien.position.y = 0.015; if (pora()) await oddechKroku(); md.g.add(cien);
      if (pora()) await oddechKroku(); { if (pora()) await oddechKroku(); const sy = md.g.userData.sylwetka as { szer: number } | undefined; if (pora()) await oddechKroku(); if (sy) cien.scale.set(sy.szer, sy.szer * 0.92, 1); } // cień szerszy u masywnych (skala postaci już w g)
      if (pora()) await oddechKroku(); const uda: [THREE.Object3D, THREE.Object3D] = [atrapa(), atrapa()], lydki: [THREE.Object3D, THREE.Object3D] = [atrapa(), atrapa()], ramiona: [THREE.Object3D, THREE.Object3D] = [bark(-0.22), bark(0.22)];
      // twarz z DNA osoby (ta sama co na portrecie): morfy kształtu, karnacja, włosy, mimika i mruganie
      if (pora()) await oddechKroku(); let twarzM: TwarzModelu | null = null;
      if (pora()) await oddechKroku(); if (!o.bezTwarzy) { if (pora()) await oddechKroku(); try { if (pora()) await oddechKroku(); twarzM = (await ustawTwarzKroki(md.g, o.twarzOs ?? { dna: o.dna, seed: o.osoba ?? `seed:${o.seed}`, rola: o.rola })); } catch { if (pora()) await oddechKroku(); twarzM = null; } }
      if (pora()) await oddechKroku(); if (twarzM) { if (pora()) await oddechKroku(); md.g.userData.twarz = twarzM; if (pora()) await oddechKroku(); if (twarzM.zywa) twarzM.zywa.rig = md.rig; } // twarz żywa: zadyszka i pot z wysiłku postaci
      // jedna skóra na całym ciele (łatka 1.6, skoraJednolita.ts): dekolt, przedramiona, dłonie i łydka nad opuszczonym getrem —
      // ten sam mnożnik karnacji, ta sama funkcja ożywienia co twarz i uda, ta sama szorstkość (także bez twarzy z DNA)
      if (pora()) await oddechKroku(); ujednolicSkore(md.g);
      if (pora()) await oddechKroku(); const lekkoP = !!(globalThis as { __pieczeLekko?: boolean }).__pieczeLekko; if (pora()) await oddechKroku(); if (!lekkoP) nalozBieliznePostaci(md.g); // łatka 1.6.2: lajkry na udzie, termo/golf przy szyi (bielizna3d) — po twarzy, na jej materiale skóry
      if (pora()) await oddechKroku(); if (!lekkoP) nalozAkcesoriaPostaci(md.g); // P6: opaska na nadgarstek i taśma kinezjologiczna (akcesoria3d) — też na materiale skóry po twarzy
      if (pora()) await oddechKroku(); if (!lekkoP) try { if (pora()) await oddechKroku(); md.g.userData.sprzetP21 = (await nalozSprzetOsobyKroki(md.rig, { ...o, getry: o.getry, rola: o.rola ?? (o.sedzia ? "sedzia" : undefined) })); } catch { /* model bez szkieletu */ } // P21: koszulka, tejpy, opaska na włosy, getry nad kolano (kreator)
      if (pora()) await oddechKroku(); if (md.rig && (o.ochraniaczeKolan || o.czapkaBramkarza)) { if (pora()) await oddechKroku(); try { if (pora()) await oddechKroku(); if (o.ochraniaczeKolan) ochraniaczeKolan(md.rig, o.ochraniaczeKolan); if (pora()) await oddechKroku(); if (o.czapkaBramkarza) czapkaBramkarza(md.rig, o.czapkaBramkarza); } catch { /* model bez szkieletu */ } } // 2.1.23: Przepis 4 hali / plaży (opcjonalne)
      if (pora()) await oddechKroku(); if (o.dlugiRekaw && !o.cywil && !o.lekka) try { if (pora()) await oddechKroku(); (await dlugiRekaw3dKroki(md.g, `#${kolorLamowki(o.koszulka, o.dodatek).getHexString()}`, !!(o.rekawiczki || o.rekawiceBr), false)); } catch { /* model bez rąk 4K */ } // 2.2.0: długi rękaw bez szwu, z mankietem
      if (pora()) await oddechKroku(); if (!lekkoP) try { if (pora()) await oddechKroku(); (await nalozRekawice3dKroki(md.g)); } catch { /* model bez dłoni 4K */ } // 2.2.0: rękawica jako bryła z mankietem
      if (pora()) await oddechKroku(); if (o.dlugiRekaw && !o.lekka) try { if (pora()) await oddechKroku(); (await bandazOsoby3dKroki(md.rig, { ...o, getry: o.getry, rola: o.rola ?? (o.sedzia ? "sedzia" : undefined) })); } catch { /* model bez dłoni 4K */ } // 2.3.0: bandaż pod mankietem
      if (pora()) await oddechKroku(); if (!o.lekka && !o.cywil) try { if (pora()) await oddechKroku(); const ds = (o.projekt?.tex.image as { dataset?: { kolnierzKod?: string } } | undefined)?.dataset, fl = md.rig?.falowanie; if (pora()) await oddechKroku(); (await krojKolnierza3dKroki(md.g, ds?.kolnierzKod || (o as { kolnierz?: string }).kolnierz, fl ? (m) => dodajFalowanie(m, fl) : undefined)); } catch { /* sam ściągacz */ } // 2.2.0: krój kołnierza kompletu
      if (pora()) await oddechKroku(); ustawLod(md.g, o.lod ?? 0); // 2.1.20: poziom szczegółu po złożeniu (twarz, karty włosów, bielizna, sprzęt należą do poziomu 0)
      if (pora()) await oddechKroku(); doswietl(md.g); if (pora()) await oddechKroku(); return { g: md.g, uda, lydki, ramiona, tulow: tul, faza: (o.seed % 100) / 15, poza: "stoi", pozaT: 0, rig: md.rig, twarzM };
    }
  }
  if (pora()) await oddechKroku(); const g = new THREE.Group();
  if (pora()) await oddechKroku(); const skora = new THREE.MeshStandardMaterial({ color: o.skora ?? SKORA[o.seed % 3], roughness: 0.7 });
  if (pora()) await oddechKroku(); const kosz = new THREE.MeshStandardMaterial({ color: o.koszulka, roughness: 0.75 });
  if (pora()) await oddechKroku(); const spod = new THREE.MeshStandardMaterial({ color: o.spodenki, roughness: 0.8 });
  if (pora()) await oddechKroku(); const getr = new THREE.MeshStandardMaterial({ color: o.getry, roughness: 0.8 });
  if (pora()) await oddechKroku(); const but = new THREE.MeshStandardMaterial({ color: o.seed % 3 === 0 ? 0xffffff : o.seed % 3 === 1 ? 0x111111 : 0xff5522, roughness: 0.4 });
  // tułów (koszulka) + numer z tyłu
  if (pora()) await oddechKroku(); const tulow = new THREE.Group(); if (pora()) await oddechKroku(); tulow.position.y = 1.0; if (pora()) await oddechKroku(); g.add(tulow);
  if (pora()) await oddechKroku(); const korpus = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.42, 4, 10), kosz); if (pora()) await oddechKroku(); korpus.position.y = 0.32; if (pora()) await oddechKroku(); korpus.scale.set(1.15, 1, 0.75); if (pora()) await oddechKroku(); korpus.castShadow = true; if (pora()) await oddechKroku(); tulow.add(korpus);
  if (pora()) await oddechKroku(); const numer = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), new THREE.MeshStandardMaterial({ map: teksturaNumeru(o.nr, kontrast(o.koszulka), o.koszulka, o.nazwisko), roughness: 0.8 }));
  if (pora()) await oddechKroku(); numer.position.set(0, 0.36, -0.158); if (pora()) await oddechKroku(); numer.rotation.y = Math.PI; if (pora()) await oddechKroku(); if (o.nr > 0) tulow.add(numer); // trener, sędziowie, kibice — bez numeru
  if (pora()) await oddechKroku(); const dod = new THREE.MeshStandardMaterial({ color: o.dodatek ?? o.spodenki, roughness: 0.75 });
  if (pora()) await oddechKroku(); if (o.wzor === "pasy") for (let i = -1; i <= 1; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.52, 0.315), dod); if (poraP(kL0_)) await oddechKroku(); p.position.set(i * 0.13, 0.33, 0); if (poraP(kL1_)) await oddechKroku(); tulow.add(p); }
  if (pora()) await oddechKroku(); { if (pora()) await oddechKroku(); const kol = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.018, 6, 14), dod); if (pora()) await oddechKroku(); kol.rotation.x = Math.PI / 2; if (pora()) await oddechKroku(); kol.position.y = 0.68; if (pora()) await oddechKroku(); tulow.add(kol); } // kołnierzyk w kolorze dodatku
  // atletyczna sylwetka: szersze barki (kopuły w kolorze koszulki), zwężenie w pasie
  if (pora()) await oddechKroku(); for (const sx of [-1, 1]) { if (poraP(kL5_)) await oddechKroku();  const bark = new THREE.Mesh(new THREE.SphereGeometry(0.105, 10, 8), kosz); if (poraP(kL2_)) await oddechKroku(); bark.position.set(sx * 0.21, 0.57, 0); if (poraP(kL3_)) await oddechKroku(); bark.scale.set(1, 0.85, 0.9); bark.castShadow = true; if (poraP(kL4_)) await oddechKroku(); tulow.add(bark); }
  if (pora()) await oddechKroku(); korpus.scale.set(1.22, 1, 0.78);
  if (pora()) await oddechKroku(); if (o.nr > 0) { if (pora()) await oddechKroku(); const nrP = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.11), new THREE.MeshStandardMaterial({ map: teksturaNumeru(o.nr, kontrast(o.koszulka), o.koszulka), roughness: 0.8, transparent: true })); if (pora()) await oddechKroku(); nrP.position.set(0.075, 0.5, 0.162); if (pora()) await oddechKroku(); tulow.add(nrP); } // mały numer na piersi
  if (pora()) await oddechKroku(); const szyja = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.1), skora); if (pora()) await oddechKroku(); szyja.position.y = 0.72; if (pora()) await oddechKroku(); tulow.add(szyja);
  if (pora()) await oddechKroku(); const glowa = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 12), skora); if (pora()) await oddechKroku(); glowa.position.y = 0.88; if (pora()) await oddechKroku(); glowa.scale.set(0.95, 1.08, 1); if (pora()) await oddechKroku(); glowa.castShadow = true; if (pora()) await oddechKroku(); tulow.add(glowa);
  // fryzura wg stylu (0 krótkie, 1 bardzo krótkie, 2 dłuższe z przedziałkiem, 3 łysy, 4 kręcone), siwienie z wiekiem, zarost
  if (pora()) await oddechKroku(); const kolW = o.siwy ? "#a7a7a2" : o.wlosy ?? WLOSY[(o.seed >>> 2) % WLOSY.length];
  if (pora()) await oddechKroku(); const matW = new THREE.MeshStandardMaterial({ color: kolW, roughness: 0.9 });
  if (pora()) await oddechKroku(); const zasieg = o.styl === 1 ? 0.34 : o.styl === 2 ? 0.5 : o.styl === 4 ? 0.42 : 0.3 + (o.seed % 4) * 0.06;
  if (pora()) await oddechKroku(); const wl = new THREE.Mesh(new THREE.SphereGeometry(o.styl === 4 ? 0.15 : o.styl === 1 ? 0.133 : 0.137, 14, 10, 0, Math.PI * 2, 0, Math.PI * zasieg), matW);
  if (pora()) await oddechKroku(); wl.visible = !o.lysy; if (pora()) await oddechKroku(); wl.position.y = 0.9; if (pora()) await oddechKroku(); wl.rotation.x = -0.25; if (pora()) await oddechKroku(); tulow.add(wl);
  if (pora()) await oddechKroku(); if (o.styl === 4 && !o.lysy) for (let i = 0; i < 7; i++) { const k = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 5), matW); const a = (i / 7) * Math.PI * 2; if (poraP(kL6_)) await oddechKroku(); k.position.set(Math.cos(a) * 0.1, 0.97 + (i % 2) * 0.03, Math.sin(a) * 0.1 - 0.02); if (poraP(kL7_)) await oddechKroku(); tulow.add(k); }
  if (pora()) await oddechKroku(); if (o.styl === 2 && !o.lysy) { if (pora()) await oddechKroku(); const tyl = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.13, 10, 1, true, Math.PI * 0.6, Math.PI * 0.8), matW); if (pora()) await oddechKroku(); tyl.position.set(0, 0.84, -0.02); if (pora()) await oddechKroku(); tyl.rotation.y = Math.PI; if (pora()) await oddechKroku(); tulow.add(tyl); }
  if (pora()) await oddechKroku(); if (o.zarost) { if (pora()) await oddechKroku(); const br = new THREE.Mesh(new THREE.SphereGeometry(0.134, 12, 8, Math.PI * 0.15, Math.PI * 0.7, Math.PI * 0.64, Math.PI * 0.24), new THREE.MeshStandardMaterial({ color: kolW, roughness: 1 })); if (pora()) await oddechKroku(); br.position.y = 0.88; if (pora()) await oddechKroku(); br.scale.set(0.96, 1.08, 1.02); if (pora()) await oddechKroku(); tulow.add(br); }
  // twarz z mimiką (zbliżenia: rozmowy, konferencje, szatnia)
  if (pora()) await oddechKroku(); let twarz: Twarz3D | undefined;
  if (pora()) await oddechKroku(); if (o.twarz) {
    if (pora()) await oddechKroku(); const czarny = new THREE.MeshStandardMaterial({ color: 0x1a1410, roughness: 0.5 });
    if (pora()) await oddechKroku(); const bialko = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
    if (pora()) await oddechKroku(); const oko = (x: number) => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), bialko); b.position.set(x, 0.905, 0.112); const z = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), czarny); z.position.set(0, 0, 0.014); b.add(z); tulow.add(b); return b; };
    if (pora()) await oddechKroku(); const brew = (x: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.009, 0.01), new THREE.MeshStandardMaterial({ color: WLOSY[(o.seed >>> 2) % WLOSY.length] })); m.position.set(x, 0.945, 0.118); tulow.add(m); return m; };
    if (pora()) await oddechKroku(); const usta = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.007, 6, 16, Math.PI), new THREE.MeshStandardMaterial({ color: 0x8a3a3a }));
    if (pora()) await oddechKroku(); usta.position.set(0, 0.835, 0.118); if (pora()) await oddechKroku(); usta.rotation.z = Math.PI; if (pora()) await oddechKroku(); tulow.add(usta);
    if (pora()) await oddechKroku(); const nos = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.05, 8), skora); if (pora()) await oddechKroku(); nos.rotation.x = Math.PI / 2; if (pora()) await oddechKroku(); nos.position.set(0, 0.875, 0.135); if (pora()) await oddechKroku(); tulow.add(nos);
    if (pora()) await oddechKroku(); twarz = { usta, brwi: [brew(-0.045), brew(0.045)], oczy: [oko(-0.045), oko(0.045)], glowa };
  }
  // spodenki
  if (pora()) await oddechKroku(); const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.21, 0.26, 12), spod); if (pora()) await oddechKroku(); sp.position.y = 0.95; if (pora()) await oddechKroku(); sp.scale.z = 0.75; if (pora()) await oddechKroku(); sp.castShadow = true; if (pora()) await oddechKroku(); g.add(sp);
  if (pora()) await oddechKroku(); for (const sx of [-1, 1]) { if (poraP(kL10_)) await oddechKroku();  const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.25, 0.08), dod); if (poraP(kL8_)) await oddechKroku(); lamp.position.set(sx * 0.2, 0.95, 0); if (poraP(kL9_)) await oddechKroku(); g.add(lamp); } // lampasy
  // nogi: udo (pivot w biodrze) → łydka (pivot w kolanie)
  if (pora()) await oddechKroku(); const noga = (x: number): [THREE.Object3D, THREE.Object3D] => {
    const biodro = new THREE.Group(); biodro.position.set(x, 0.92, 0); g.add(biodro);
    const udoSk = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.3, 3, 8), skora); udoSk.position.y = -0.24; udoSk.castShadow = true; biodro.add(udoSk); // udo (skóra)
    const udo = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.088, 0.16, 10), spod); udo.position.y = -0.07; udo.castShadow = true; biodro.add(udo); // nogawka spodenek
    const kolano = new THREE.Group(); kolano.position.y = -0.45; biodro.add(kolano);
    const lyd = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.05, 0.36, 10), getr); lyd.position.y = -0.2; lyd.castShadow = true; kolano.add(lyd); // łydka zwężająca się ku kostce
    const mank = new THREE.Mesh(new THREE.CylinderGeometry(0.079, 0.077, 0.05, 10), dod); mank.position.y = -0.03; kolano.add(mank); // mankiet getrów pod kolanem
    const stopa = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.06, 0.2), but); stopa.position.set(0, -0.415, 0.03); stopa.castShadow = true; kolano.add(stopa);
    const czubek = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), but); czubek.scale.set(0.95, 0.6, 1.2); czubek.position.set(0, -0.42, 0.13); kolano.add(czubek);
    const pasek = new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.012, 0.12), new THREE.MeshStandardMaterial({ color: o.seed % 3 === 0 ? 0x111111 : 0xffffff })); pasek.position.set(0, -0.39, 0.05); kolano.add(pasek); // pasek na korku
    const podeszwa = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.015, 0.26), new THREE.MeshStandardMaterial({ color: 0x222222 })); podeszwa.position.set(0, -0.448, 0.06); kolano.add(podeszwa);
    return [biodro, kolano];
  };
  if (pora()) await oddechKroku(); const [u1, k1] = noga(-0.1), [u2, k2] = noga(0.1);
  // ręce (pivot w barku)
  if (pora()) await oddechKroku(); const reka = (x: number) => {
    const bark = new THREE.Group(); bark.position.set(x, 0.58, 0); tulow.add(bark);
    const r1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.22, 3, 8), o.wzor === "rekaw" ? dod : kosz); r1.position.y = -0.14; bark.add(r1);
    const r2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.22, 3, 8), skora); r2.position.y = -0.4; bark.add(r2);
    const mankR = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.035, 10), dod); mankR.position.y = -0.26; bark.add(mankR); // mankiet rękawka
    const dlon = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), skora); dlon.position.y = -0.56; dlon.scale.set(0.9, 1.1, 0.8); bark.add(dlon);
    return bark;
  };
  if (pora()) await oddechKroku(); const ramiona: [THREE.Object3D, THREE.Object3D] = [reka(-0.27), reka(0.27)];
  // cień kontaktowy (miękka plamka pod stopami — „miękkie cienie")
  if (pora()) await oddechKroku(); const cien = new THREE.Mesh(new THREE.CircleGeometry(0.42, 28), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false }));
  if (pora()) await oddechKroku(); cien.rotation.x = -Math.PI / 2; if (pora()) await oddechKroku(); cien.position.y = 0.015; if (pora()) await oddechKroku(); g.add(cien);
  if (pora()) await oddechKroku(); g.scale.setScalar(1.05 + ((o.seed >>> 3) % 5) * 0.025); // wzrost 1,72–1,92 m
  if (pora()) await oddechKroku(); return { twarz, g, uda: [u1, u2], lydki: [k1, k2], ramiona, tulow, faza: (o.seed % 100) / 15, poza: "stoi", pozaT: 0 };
}

/** Płynny obrót w stronę kąta `cel` (najkrótszą drogą). */
export function obrocDo(g: THREE.Object3D, cel: number, dt: number, szybkosc = 10) {
  let d = cel - g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d));
  g.rotation.y += d * (1 - Math.exp(-dt * szybkosc));
}

const STAWY = (p: Postac) => [p.uda[0].rotation, p.uda[1].rotation, p.lydki[0].rotation, p.lydki[1].rotation, p.ramiona[0].rotation, p.ramiona[1].rotation, p.tulow.rotation];
const PRZEJSCIE = 0.18;

/** Animacja postaci: v = prędkość (m/s), dt = czas klatki. Prędkość jest wygładzana, a zmiana pozy (bieg → strzał → radość…)
 *  przechodzi płynnie (krótkie przenikanie ze starej pozy do nowej), w miejscu — oddech i lekkie przestępowanie. */
export function animuj(p: Postac, vSur: number, dt: number) {
  p.vS = (p.vS ?? vSur) + (vSur - (p.vS ?? vSur)) * (1 - Math.exp(-dt * 7)); const v = p.vS;
  p.pozaT = Math.max(0, p.pozaT - dt);
  if (p.pozaT <= 0 && p.poza !== "lezy") p.poza = v > 0.4 ? "bieg" : "stoi";
  if (p.rig) { krokStrojuPodglad(p); for (const o of [p.tulow, ...p.ramiona, ...p.uda, ...p.lydki]) o.rotation.set(0, 0, 0); animujModel(p.rig, p.poza, v, dt, (p.kierParady ?? 1) < 0); if (p.poza !== "radosc") p.g.position.y = 0; return; } // gesty sceny ustawiane po animuj() działają tylko w tej klatce
  const grupaPozy = p.poza === "stoi" ? "bieg" : p.poza;
  if (p.ostPoza !== undefined && p.ostPoza !== grupaPozy) { p.snap = STAWY(p).flatMap((r) => [r.x, r.y, r.z]); p.snap.push(p.g.position.y); p.przejT = PRZEJSCIE; }
  p.ostPoza = grupaPozy;
  const [u1, u2] = p.uda, [k1, k2] = p.lydki, [r1, r2] = p.ramiona;
  p.tulow.rotation.y = 0;
  if (p.poza === "bieg" || p.poza === "stoi") {
    p.faza += dt * (4 + Math.min(v, 9) * 1.15);
    const amp = Math.min(1, v / 6) * 0.9, spok = 1 - Math.min(1, v / 1.2);
    u1.rotation.x = Math.sin(p.faza) * amp; u2.rotation.x = -Math.sin(p.faza) * amp;
    k1.rotation.x = Math.max(0, -Math.sin(p.faza + 0.6)) * amp * 1.4 + 0.06; k2.rotation.x = Math.max(0, Math.sin(p.faza + 0.6)) * amp * 1.4 + 0.06;
    const oddech = Math.sin(p.faza * 0.38) * spok;
    r1.rotation.x = -Math.sin(p.faza) * amp * 0.8 + oddech * 0.04; r2.rotation.x = Math.sin(p.faza) * amp * 0.8 + oddech * 0.04;
    r1.rotation.z = -0.12 - spok * 0.05; r2.rotation.z = 0.12 + spok * 0.05;
    p.tulow.rotation.x = Math.min(0.25, v * 0.03) + oddech * 0.025; p.tulow.rotation.y = Math.sin(p.faza) * 0.14 * amp;
    p.tulow.rotation.z = Math.sin(p.faza * 0.19) * 0.03 * spok; // przenoszenie ciężaru w miejscu
    p.g.position.y = Math.abs(Math.sin(p.faza)) * 0.05 * amp;
  } else if (p.poza === "strzal") {
    const t = 1 - p.pozaT / 0.45; // zamach i uderzenie prawą nogą
    u2.rotation.x = t < 0.5 ? 0.9 * t * 2 : 0.9 - (t - 0.5) * 2 * 2.1; k2.rotation.x = t < 0.5 ? 1.2 : Math.max(0, 1.2 - (t - 0.5) * 4);
    u1.rotation.x = 0.1; k1.rotation.x = 0.2; r1.rotation.z = -0.9; r2.rotation.z = 0.5; p.tulow.rotation.x = -0.1;
  } else if (p.poza === "radosc") {
    p.faza += dt * 10;
    r1.rotation.x = Math.PI * 0.95 + Math.sin(p.faza) * 0.1; r2.rotation.x = Math.PI * 0.95 - Math.sin(p.faza) * 0.1; r1.rotation.z = -0.3; r2.rotation.z = 0.3;
    u1.rotation.x = Math.sin(p.faza) * 0.6; u2.rotation.x = -Math.sin(p.faza) * 0.6; k1.rotation.x = 0.3; k2.rotation.x = 0.3;
    p.g.position.y = Math.abs(Math.sin(p.faza * 0.5)) * 0.25; p.tulow.rotation.x = -0.15;
  } else if (p.poza === "rzut") {
    const t = 1 - p.pozaT / 0.7; // rzut bramkarza w bok
    p.tulow.rotation.z = Math.sin(t * Math.PI * 0.5) * 1.3 * ((p.kierParady ?? 1) > 0 ? -1 : 1); r1.rotation.z = -2.6; r2.rotation.z = 2.6;
    p.g.position.y = Math.sin(t * Math.PI) * 0.5;
  } else if (p.poza === "lezy") {
    p.tulow.rotation.x = -1.45; u1.rotation.x = -0.2; u2.rotation.x = 0.3; p.g.position.y = 0.02;
  }
  // przenikanie ze starej pozy (gładka zmiana zamiast skoku)
  if (p.przejT && p.przejT > 0 && p.snap) {
    const w0 = 1 - p.przejT / PRZEJSCIE, w = w0 * w0 * (3 - 2 * w0);
    STAWY(p).forEach((r, i) => { r.x = p.snap![i * 3] + (r.x - p.snap![i * 3]) * w; r.y = p.snap![i * 3 + 1] + (r.y - p.snap![i * 3 + 1]) * w; r.z = p.snap![i * 3 + 2] + (r.z - p.snap![i * 3 + 2]) * w; });
    p.g.position.y = p.snap[21] + (p.g.position.y - p.snap[21]) * w;
    p.przejT -= dt;
  }
}

/** Mimika: emocja −1 (złość/smutek) … 0 (neutralnie) … +1 (radość). `mowi` = ruch ust. Mruganie co kilka sekund. */
export function minka(p: Postac, emocja: number, t: number, mowi = false) {
  const tw = p.twarz; if (!tw) return;
  const e = Math.max(-1, Math.min(1, emocja));
  // usta: łuk w górę (uśmiech) albo w dół (smutek/złość), skala przy mówieniu
  tw.usta.rotation.z = e >= 0 ? Math.PI : 0;
  tw.usta.position.y = e >= 0 ? 0.84 : 0.825;
  // P16: usta w rytm głosu (sylaby z mowa3d przez krokZycia, ostatnie ~0,25 s), bez sygnału — dawne „kłapanie” z flagi mówi
  const w = p.mowaW && performance.now() - p.mowaW.t < 250 ? p.mowaW : null;
  if (w) tw.usta.scale.set((0.8 + Math.abs(e) * 0.3) * (0.85 + w.rozciag * 0.45 - w.zacisk * 0.3), (0.3 + Math.abs(e) * 0.5) * (0.55 + w.szczeka * 2.2), 1);
  else tw.usta.scale.set(0.8 + Math.abs(e) * 0.5, (0.3 + Math.abs(e) * 0.9) * (mowi ? 0.7 + Math.abs(Math.sin(t * 14)) * 0.8 : 1), 1);
  // brwi: zmarszczone przy złości, uniesione przy radości
  tw.brwi[0].rotation.z = e < 0 ? -0.35 * -e : 0.1 * e; tw.brwi[1].rotation.z = -tw.brwi[0].rotation.z;
  tw.brwi[0].position.y = tw.brwi[1].position.y = 0.945 + e * 0.008;
  const mrug = (t % 3.7) < 0.12 ? 0.15 : 1; tw.oczy[0].scale.y = tw.oczy[1].scale.y = mrug;
}

import { parametryTwarzy, uzupelnijOsobe } from "./twarzParametry";
import { kolorSkory3D, kolorWlosow3D, lysyModel } from "./twarzModelu";
import type { Zawodnik } from "../../engine/types";
import { dnaOsoby } from "../../engine/dna";
import type { BudowaCiala } from "../../engine/budowa";
import { budowaZawodnika } from "../../engine/budowaGra";
import { um } from "../../engine/umiejetnosci";
/** Kolor skóry i włosów 3D zgodny z portretem zawodnika w grze (karnacja wg kraju). */
export function wyglad3D(z?: Zawodnik, ctx: { poziom?: number } = {}): { akcesoria?: Akcesoria3D | null; budowa?: BudowaCiala; skocz?: number;  twarzOs?: OsobaTwarzy; dna?: number; rola?: "zawodnik" | "bramkarz"; osoba?: string; skora?: string; wlosy?: string; lysy?: boolean; styl?: number; zarost?: boolean; siwy?: boolean } {
  if (!z) return {};
  // jedno źródło prawdy: parametry twarzy z DNA (twarzParametry.ts) — te same co portret 3D i twarz modelu (karnacja, włosy, łysienie, zarost)
  const twarzOs: OsobaTwarzy = { dna: dnaOsoby("zawodnik", z.id, z.dna), seed: z.imie + z.nazwisko, wiek: z.wiek, kraj: z.kraj, rola: z.poz === "BR" ? "bramkarz" : "zawodnik", cechy: z.twarz, ...(z.realny ? { realna: true } : {}) }; // cechy realnych tylko dla z.realny
  const p = parametryTwarzy(twarzOs);
  const hex = (c: THREE.Color) => "#" + c.getHexString(THREE.SRGBColorSpace);
  // budowa ciała (wzrost/waga/BMI/somatotyp) — te same liczby co w profilu zawodnika (engine/budowaGra); poziom ligi, gdy scena go zna
  let budowa: BudowaCiala | undefined, skocz: number | undefined;
  try { budowa = budowaZawodnika(z, ctx.poziom); } catch { budowa = undefined; }
  try { skocz = um(z, "skocz"); } catch { skocz = undefined; }
  return { budowa, skocz, twarzOs, dna: twarzOs.dna, rola: twarzOs.rola as "zawodnik" | "bramkarz", osoba: z.id, skora: hex(kolorSkory3D(p)), wlosy: hex(kolorWlosow3D(p)), lysy: lysyModel(p),
    styl: [0, 1, 2, 3, 4, 2, 2, 2][p.fryzura] ?? 0, zarost: p.zarost >= 2 && p.zarost <= 4, siwy: false /* siwizna już w kolorze włosów */,
    // P6 (punkty 11–12): osobiste akcesoria z DNA (te same co karta sprzętu 2D) — opaska, kinezjo, nacięte getry
    akcesoria: (() => { try { return akcesoria3D(akcesoriaZawodnika({ id: z.id, dna: z.dna, wiek: z.wiek, poziom: ctx.poziom, bramkarz: z.poz === "BR" }, { sezon: 0 })); } catch { return null; } })() };
}

/** 2.2.0: zawodnik hali / plaży spoza kadry gracza (drużyny AI mają same identyfikatory) — stała osoba z DNA identyfikatora: ta sama twarz i budowa
 *  na boisku, na ławce i w portrecie oprawy (dnaOsoby). Bez tego wszyscy dostawali ten sam domyślny wygląd. */
export { osobaBezKadry } from "../../engine/futsalPlaza/osobaBezKadry"; // wspólna z grafikami TV hali i plaży

/** Sceny z modelem (szatnia, rozmowa, konferencja, prezentacja): zapętlony klip z Blendera jako poza postaci.
 *  `faza` (0–1) przesuwa klip, żeby sąsiedzi nie ruszali się identycznie. Postać proceduralna (bez modelu) — bez zmian. */
export function grajPoze(p: Postac, poza: Postac["poza"], dt: number, faza = 0) {
  p.poza = poza; p.pozaT = 1; animuj(p, 0, dt);
  const r = p.rig; if (!r || !r.jednorazowa || p.g.userData.klip === r.jednorazowa) return;
  p.g.userData.klip = r.jednorazowa; const a = r.akcje[r.jednorazowa]; if (a) a.time = (faza % 1) * a.getClip().duration;
}
/** Poza do zdjęcia (zdjęcie drużyny, plakat, okładka) — także do pojedynczego renderu bez pętli animacji. */
export type PozaZdjecia = "stoi" | "rekeZaPlecami" | "rekeNaBiodrach" | "rekeWKieszeniach" | "rekeSkrzyz" | "siedzi" | "siedziRekeSkrzyz" | "trzymaSzal";
/** Ustawia pozę NATYCHMIAST (wagi klipów bez przenikania + przeliczenie szkieletu): postać nie stoi w pozie T/A nawet wtedy,
 *  gdy scena renderuje jedną klatkę zaraz po stworzPostac. `faza` (0–1) — przesunięcie klipu, żeby sąsiedzi nie byli identyczni.
 *  Siedzenie: siedzisko na wysokości WYS_SIEDZISKA × skala postaci (p.g.scale.y), jak w Rozmowa3D/Konferencja3D.
 *  Kolejne klatki (onBeforeRender → klatkaRig) animują dalej spokojne oddychanie i mikroruchy tej pozy. */
export function ustawPozeZdjecia(p: Postac, poza: PozaZdjecia, faza = 0) {
  const r = p.rig, y0 = p.g.position.y; // animuj() zeruje wysokość — postać na podeście/ławce zostaje na swoim miejscu
  const klip = poza === "rekeZaPlecami" || poza === "rekeNaBiodrach" || poza === "rekeWKieszeniach" ? "stoi" : poza;
  if (!r) { if (klip === "stoi") { p.poza = "stoi"; p.pozaT = 0; animuj(p, 0, 0); } else grajPoze(p, klip, 0, faza); p.g.position.y = y0; return; }
  r.rece = poza === "rekeZaPlecami" ? "zaPlecami" : poza === "rekeNaBiodrach" ? "biodra" : poza === "rekeWKieszeniach" ? "kieszenie" : undefined;
  if (klip === "stoi") idzModel(p, 0, 0.016); else grajPoze(p, klip, 0.016, faza);
  // bez przenikania: docelowy klip z wagą 1, pozostałe wyłączone — pierwsza klatka już w pozie
  const cel = r.akcje[klip];
  for (const [n, a] of Object.entries(r.akcje)) {
    a.stopFading();
    if (a === cel) { a.enabled = true; a.play(); a.setEffectiveWeight(1); a.time = (faza % 1) * a.getClip().duration; }
    else if (n !== klip) a.setEffectiveWeight(0);
  }
  p.g.position.y = y0;
  r.ost = performance.now() / 1000; r.dtZal = 0; klatkaRig(r);
  p.g.updateMatrixWorld(true);
}
/** Model: chód/stanie wg prędkości (klipy stoi/trucht) — wyjście z pozy sceny. */
export function idzModel(p: Postac, v: number, dt: number) { p.poza = "stoi"; p.pozaT = 0; p.g.userData.klip = undefined; animuj(p, v, dt); }
/** Model: skręt tułowia i głowy o `kat` (rad, + w lewo postaci) nałożony na animację — przez korekty postawy rigu. */
export function skretGlowy(p: Postac, kat: number) {
  const r = p.rig; if (!r) return;
  const baza: Map<THREE.Object3D, THREE.Quaternion> = p.g.userData.postawa0 ?? (p.g.userData.postawa0 = new Map(r.postawa.map(([k, q]) => [k, q.clone()])));
  for (const [k, q] of r.postawa) {
    const udzial = k.name === "neck_01" ? 0.6 : k.name === "spine_03" ? 0.4 : 0; if (!udzial) continue;
    q.copy(baza.get(k)!).multiply(_qSkret.setFromAxisAngle(_osY, kat * udzial));
  }
}
const _qSkret = new THREE.Quaternion(), _osY = new THREE.Vector3(0, 1, 0);

/** Gest ręką: 0 = prawa, 1 = lewa; `kier` — kierunek ramienia w układzie postaci (x w lewo postaci, y w górę, z do przodu).
 *  Model z Blendera: kości ramienia i przedramienia celują w ten kierunek po animacji (bez skręcania tułowia).
 *  Postać proceduralna: obrót stawu barku. Wołać co klatkę PO animuj() (gest trwa jedną klatkę). */
export function gest(p: Postac, reka: 0 | 1, kier: [number, number, number], w = 1) {
  if (p.rig) { const c = (p.rig.cele ??= {}); const v = new THREE.Vector3(...kier); if (reka === 0) { c.r = v; c.wr = w; } else { c.l = v; c.wl = w; } return; }
  const [x, y, z] = kier, L = Math.hypot(x, y, z) || 1;
  const r = p.ramiona[reka];
  r.rotation.z = Math.asin(Math.max(-1, Math.min(1, x / L))) * w;
  r.rotation.x = Math.atan2(-z, -y) * w;
}
/** Rekwizyt w dłoni (0 = prawa, 1 = lewa). Model: dziecko kości dłoni (oś +Y kości wzdłuż palców), postać proceduralna: przy dłoni stawu barku. */
export function wDloni(p: Postac, reka: 0 | 1, ob: THREE.Object3D, wzdluz = 0.08) {
  const k = p.rig?.kosci[reka === 0 ? "hand_r" : "hand_l"];
  if (k) { ob.position.y += wzdluz; k.add(ob); return; }
  ob.position.y -= 0.56 + wzdluz; p.ramiona[reka].add(ob);
}
/** Rekwizyt na głowie (kask, kaptur). */
export function naGlowie(p: Postac, ob: THREE.Object3D) {
  const k = p.rig?.korzen.getObjectByName("head");
  if (k) { ob.position.y += 0.1; k.add(ob); return; }
  ob.position.y += 0.93; p.tulow.add(ob);
}

/** Styl osoby (postura, mechanika ruchu, maniery) — postać z modelu; proceduralna nie ma. */
export const stylPostaci = (p: Postac) => p.rig?.styl;
/** Zgięta ręka: ramię w kierunku `ramie`, przedramię w kierunku `przedr` (układ postaci). Tylko model. */
export function gestZgiety(p: Postac, reka: 0 | 1, ramie: [number, number, number], przedr: [number, number, number], w = 1) {
  if (!p.rig) { gest(p, reka, ramie, w); return; }
  const c = (p.rig.cele ??= {}); const a = new THREE.Vector3(...ramie), b = new THREE.Vector3(...przedr);
  if (reka === 0) { c.r = a; c.rp = b; c.wr = w; } else { c.l = a; c.lp = b; c.wl = w; }
}
/** Pochylenie tułowia na tę klatkę (zmęczenie: ręce na kolanach, poprawianie getrów). */
export function pochyl(p: Postac, kat: number) { if (p.rig) p.rig.pochylenie = kat; else p.tulow.rotation.x = kat; }

/** Mimika postaci (model z twarzą): nazwa z EMOCJE (gol, radosc, kartka, krzyk, porazka, zmeczenie, zdziwienie, skupienie, bol, neutralna).
 *  Bez ponownego ustawiania tej samej emocji co klatkę. */
export function emocja(p: Postac, nazwa: keyof typeof EMOCJE | string, czas = 0.3) {
  if (!p.twarzM || p.emocjaT === nazwa) return; p.emocjaT = nazwa; p.twarzM.ustawEmocje(EMOCJE[nazwa] ?? {}, czas);
}

KROKOWE.stworzPostac = stworzPostacKroki as never;
