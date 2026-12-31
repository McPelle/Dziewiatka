// 2.2.0: STRÓJ MECZOWY POZA BOISKIEM (szatnia, prezentacja, feta, ceremonie) — ten sam komplet co w meczu: herb, producent, sponsorzy, naszywki rozgrywek na koszulce i rękawach
// (naszywkiObraz.strojMeczu → wzorStroju.malujProjekt / malujRekawy, jak mecz3d/ubiorPostaci.projektKompletu). Dotąd te sceny pokazywały gładką koszulkę bez herbu, a bramkarza w stroju z pola.
import * as THREE from "three";
import type { Klub, StanGry, Zawodnik } from "../../engine/types";
import { lekkaGrafika } from "../leniwe/grafika";
import { HERBY } from "../../data/herby";
import { kluczHerbu } from "../Herb";
import { uriObrazka } from "./Konferencja3D";
import { strojMeczu } from "../naszywkiObraz";
import { sponsorzyStroju } from "../sponsorzyStroju";
import { kity, type Kit } from "../strojeDane";
import { napisyProjektu } from "./nadrukKoszulki";
import type { ProjektTekstura } from "./pilkarzModel";
import { malujProjekt, malujRekawy, projektZOpcji, wlaczRekawy } from "./wzorStroju";
import type { Postac } from "./zawodnik3d";

export interface StrojSceny { kit: Kit; opcje: { projekt?: ProjektTekstura }; poBudowie: (p: Postac) => void }
/** Stroje drużyny na scenę: zawodnik z pola i bramkarz (`br: false` — wszyscy w stroju z pola, np. prezentacja transferu). `mecz` — rozgrywki naszywek (domyślnie najbliższa liga klubu), `komplet` — wybrany komplet meczu (szatnia: także wyjazdowy). */
export function strojeSceny(s: StanGry, klub: Klub, mecz?: unknown, komplet?: { pole: Kit; br: Kit }): (z: Pick<Zawodnik, "poz">) => StrojSceny {
  const K = kity(klub), gotowe = new Map<boolean, StrojSceny>();
  return (z) => {
    const br = z.poz === "BR" && !!K.bramkarz[0]; const juz = gotowe.get(br); if (juz) return juz; const kit = komplet ? (br ? komplet.br : komplet.pole) : br ? K.bramkarz[0] : K.pole[0]; let w: StrojSceny = { kit, opcje: {}, poBudowie: () => undefined };
    if (!lekkaGrafika() && typeof document !== "undefined") try {
      const sm = strojMeczu(s, (mecz ?? null) as never, klub.id, { bezEdycji: true, kit: { baza: kit.baza, dodatek: kit.dodatek, wzor: kit.wzor } }), plotno = () => { const c = document.createElement("canvas"), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { c, t }; }, A = plotno(), R = plotno(), pt: ProjektTekstura = { tex: A.t, gotowe: { value: 0 } };
      const pr = projektZOpcji({ baza: kit.baza, dodatek: kit.dodatek, wzor: (kit.wzor ?? "jednolity") as never, spodenki: kit.spodenki ?? kit.dodatek, getry: kit.getry ?? kit.baza, kolnierz: (kit as { kolnierz?: string }).kolnierz as never, bramkarz: br, sponsorzy: sponsorzyStroju(s, klub), naszywki: sm.projekt, herb: sm.herb ?? klub.herbWlasny ?? uriObrazka(HERBY[kluczHerbu(klub) ?? ""]) ?? null });
      pt.napisy = napisyProjektu(pr); pr.nazwisko = " "; // numer i nazwisko maluje tkanina każdej osoby (nadrukKoszulki), jak w meczu
      void Promise.all([malujProjekt(pr, 256, A.c, { rekawy: "osobno" }), malujRekawy(pr, 256, R.c, { opaska3d: true, opaskiDrugie3d: true })]).then(() => { A.t.needsUpdate = R.t.needsUpdate = true; pt.gotowe.value = 1; }).catch(() => undefined);
      w = { kit, opcje: { projekt: pt }, poBudowie: (p) => { if (p.rig?.stroj) wlaczRekawy(p.rig.stroj.kosz, R.t, pt.gotowe, { poz: "vPozM", kotwica: "diffuseColor.rgb = mix(cT, cP, przod);" }); } };
    } catch { /* dane klubu bez stroju — goły komplet */ }
    gotowe.set(br, w); return w;
  };
}
