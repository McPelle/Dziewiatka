// 2.1.24 (tunel i szpaler, PLAN_MECZ3D pkt 3 i 5): sekwencja przedmeczowa nowej sceny meczu (MeczGrany3D) — JEDNA wersja dla
// stadionu 11 × 11, hali futsalu i areny plażowej (różnice z obiektu: plan.obiektPrzedmeczu). Własna mini-pętla z własną kamerą
// przed startem pętli meczu: kamera w tunelu za plecami drużyn → wyjście na płytę (sędziowie, kapitanowie, dzieci z eskortą,
// drużyny; belka z herbami) → szeroko, drużyny idą na miejsca → szpaler: szereg twarzą do kamery głównej i przejazd kamery wzdłuż
// zawodników → oba składy → cięcie do pierwszego gwizdka (kamera wraca do reżysera). Pominięcie: dotknięcie (pointerdown na window).
// Nie dotyka odgrywacza ani silnika (bez rnd(), bez Math.random): wynik meczu i losowania bez zmian.
import * as THREE from "three";
import { asystenciLosowania, klatkaAsystentow, koniecLosowania } from "../../mecz2/silnik/obraz/usciskiPrzedmeczu";
import { brylaTunelu, kameraPrzedmeczu, obiektPrzedmeczu, planPrzedmeczu, polozenie, spoczynekSedziego, type Dyscyplina3D, type PlanPrzedmeczu, type Punkt, type RangaPrzedmeczu } from "./plan";
import { nocSceny, przycinanieKorytarza, tunelWidoczny, zbudujTunel, zwolnijTunel } from "./tunel";
import { UJECIA_BLISKIE, eskortaPlanu, klatkaUczestnikow } from "./szpaler";
import { warstwaPrzedmeczu, type DaneBelki } from "./belka";
import { animuj, type Postac } from "../../three/zawodnik3d";
import { czyEskorta } from "../../three/realizm3d/eskorta3d";
import { oprawaRozgrywek } from "../../../engine/realizmMeczu/oprawaRozgrywek";
import type { MeczLive } from "../../../engine/meczNaZywo";
import type { StanGry, Zawodnik } from "../../../engine/types";
import { kolejnoscWyjscia } from "../../three/realizm3d/wyjscieDruzyn";
import { S_KAP, S_REF, idzDoCelu, kadrLosowania, monetaLosowania, proporczykiLosowania, scenaLosowania3D } from "../../three/realizm3d/losowanie3d";
import type { Losowanie } from "../../../engine/kapitanowie";
import type { WarunkiOsoby } from "../../ubiorOsob";
import { zacznijPrzedmecz } from "./flaga";
// 2.1.25: JEDNA flaga „trwa przedmecz” (nakładki oprawy TV milczą) — lekki plik bez three.js, tu tylko eksport dla wygody
export { trwaPrzedmecz, useTrwaPrzedmecz, subskrybujPrzedmecz } from "./flaga";

export interface KontekstPrzedmeczu {
  host: HTMLElement; scena: THREE.Scene; kamera: THREE.PerspectiveCamera; rysuj: () => void; W: () => number; H: () => number;
  dyscyplina: Dyscyplina3D; boisko: { dl: number; sz: number };
  /** id zawodników na boisku [gospodarze, goście] (kolejność składu), kapitanowie, zawodnik silnika (rytuały; hala — brak), id sędziów */
  druzyny: [readonly string[], readonly string[]]; kapitanowie: [string | null, string | null]; zawodnik: (id: string) => Zawodnik | undefined; sedziowie: readonly string[];
  postacie: Map<string, Postac>; sedziowie3d: Map<string, Postac>;
  /** koszulki dzieci z eskorty (akademia gospodarzy) albo false — bez eskorty */ eskorta: [string, string] | false;
  /** 2.1.25: dzieci z eskorty — model podającego piłki (lekki profil, warunki ubioru); model: false — zapasowa sylwetka */ eskortaModel?: { lekka?: boolean; warunki?: WarunkiOsoby; model?: boolean };
  /** 2.1.25: losowanie stron z silnika (m.losowanie; kapitanowie z losowania albo z opaski) i barwy proporczyków [gospodarze, goście] */
  losowanie?: { los: Losowanie; stroje: [{ baza: string; dodatek: string }, { baza: string; dodatek: string }] } | null;
  /** 2.1.25: powitanie spikera (realizm3d/powitanieSpikera — ten sam kod co stara scena) */ powitanie?: () => void;
  /** 2.1.25: motyw przedmeczowy (ui/hymnPrzedmeczu — ten sam co ekran „Rozpocznij mecz”); zwraca zatrzymanie */ hymn?: () => () => void;
  /** 2.1.25: fazy dla haków sceny (mecz3d/haki: wywolajHakiFazy) — „wyjscie” po zbudowaniu postaci przy wyjściu z tunelu, „hymn” przy
   *  motywie w szpalerze (sesja 5: bluzy przedmeczowe zakładane / zdejmowane) */ faza?: (f: "wyjscie" | "hymn") => void;
  /** 2.1.25: piłka rdzenia odłożona przy losowaniu (S4 odgrywacz.odlozPilke) — współrzędne WYŚWIETLANIA (jak stara scena: −0,35; −1,5),
   *  scena przelicza je przez flip(); tylko przed pierwszym gwizdkiem */ odlozPilke?: (x: number, z: number) => void;
  belka: DaneBelki;
  /** 2.1.27 (plaża, G44): wyjście wg rozgrywek — ranga (plan.rangaPrzedmeczuPlazy), barwy zawodów [płótno, pas] i nazwa (napis nad wylotem);
   *  bez — ranga „krotszy” w barwach gospodarzy */ plaza?: { ranga: RangaPrzedmeczu; barwy: [string, string]; nazwa: string } | null;
  /** 2.1.27: wysokość piasku areny (stadionFP: grupa.userData.terenPiasku) — podest tunelu i mata leżą na piasku */ teren?: (x: number, z: number) => number;
  /** 2.1.27 (plaża): rezerwowi [gospodarze, goście] i budowa ich postaci na czas przedmeczu (ten sam strój co w meczu — scena); bez — tylko piątki */
  rezerwowi?: { ids: [readonly string[], readonly string[]]; postac: (id: string, sd: 0 | 1) => Postac | null | undefined } | null;
  /** 2.1.27: bramkarze na boisku [gospodarze, goście] — miejsce w kolumnie na plaży (plan.kolumnaPlazy) */ bramkarze?: [string | null, string | null];
  /** 2.1.26: pora meczu (tunel: nocą ciemniejsze wnętrze i mocniejszy blask lamp); bez — z tła sceny */ noc?: boolean;
  /** start sekwencji (czas trwania [s]) — np. plansza rozgrywek na bandach LED */ start?: (T: number) => void;
  /** co klatkę: oprawa obiektu (łuk wejściowy, baner koła — `wyjscie` w skali 10 → 0 jak w starej scenie), LED, cień słońca za kadrem */
  klatkaSceny?: (czas: number, wyjscie: number, dt: number, cel: [number, number, number]) => void;
  /** 2.1.26 (usterki 26.12, pkt 5): ekspozycja i blask kadru jak w meczu — funkcja sceny S4 `ekspozycjaKadru(poz, cel, blisko, ms)`
   *  (MeczGrany3D, 8d8b147f5: zbliżenia ciemniej, wyższy próg bloomu); jedno miejsce stałych, przedmecz tylko woła co klatkę */
  /** 2.1.26 (profil przedmeczu, pomiar S3 25.12): LOD postaci jak w pętli meczu (MeczGrany3D.lodyPostaci — wysokość na ekranie, te same
   *  progi) w każdej klatce przedmeczu; `dodatkowe` — dzieci z eskorty (model). Bez tego wszystkie postacie zostawały w pełnym LOD 0 */
  lod?: (dodatkowe?: readonly Postac[]) => void;
  /** 2.1.26: lokalne płaszczyzny przycinania renderera (renderer.localClippingEnabled) — przycinanieKorytarza na czas przedmeczu */
  przycinanie?: (on: boolean) => void;
  ekspozycja?: (poz: [number, number, number], cel: [number, number, number], blisko: boolean, ms: number) => void;
  /** HUD meczu (tabelka, joystick, przyciski) — schowany na czas przedmeczu */ hud?: (widoczny: boolean) => void;
  /** pierwsza narysowana klatka (zdjęcie kurtyny) */ gotowa?: () => void;
  /** stały czas na klatkę (narzędzia) */ czasNaKlatke?: () => number | undefined;
  /** pauza (scena ukryta pod ekranem przedmeczowym, tempo 0) — czas stoi, bez rysowania */ stoi: () => boolean;
  anulowano: () => boolean;
}

/** Czy grać przedmecz: początek meczu, nie powtórka ani narzędzia (zrzuty na stałym kroku czasu); localStorage dz_przedmecz:
 *  „1” — zawsze (zrzuty sekwencji), „0” — nigdy. */
export function czyPrzedmecz(o: { min: number; koniec: boolean; narzedzia: boolean }): boolean {
  let lk: string | null = null; try { lk = typeof localStorage !== "undefined" ? localStorage.getItem("dz_przedmecz") : null; } catch { lk = null; }
  if (lk === "0") return false; if (lk === "1") return o.min === 0 && !o.koniec;
  return o.min === 0 && !o.koniec && !o.narzedzia;
}

/** Dzieci z eskorty (realizm3d/eskorta3d: Ekstraklasa, I i II liga, puchary; hala i plaża — bez) → koszulki akademii gospodarzy. */
export const eskortaMeczu = (jedenastki: boolean, poziom: number, puchar: boolean, widzowie: number, barwy: [string, string]): [string, string] | false =>
  jedenastki && czyEskorta(poziom, { puchar, widzowie }) ? barwy : false;

/** Podpis nad belką: rozgrywki i faza z oprawy rozgrywek („PKO BP EKSTRAKLASA · 15. KOLEJKA”); hala / plaża — dyscyplina. */
export function podpisBelki(s: StanGry, m: MeczLive, d: Dyscyplina3D, /** 2.1.27: hala / plaża — nazwa rozgrywek z danych gry */ rozgrywki?: string): string {
  if (d !== "11") return rozgrywki ? rozgrywki.toUpperCase() : d === "futsal" ? "FUTSAL" : "PIŁKA NOŻNA PLAŻOWA";
  try { const o = oprawaRozgrywek(s, m); return [o.krotka || o.nazwa.toUpperCase(), o.faza].filter(Boolean).join(" · "); } catch { return ""; }
}

/** Plan dla kontekstu (też dla testów i diagnostyki). */
export const planKontekstu = (k: Pick<KontekstPrzedmeczu, "dyscyplina" | "boisko" | "druzyny" | "kapitanowie" | "zawodnik" | "sedziowie" | "eskorta" | "losowanie"> & Partial<Pick<KontekstPrzedmeczu, "plaza" | "rezerwowi" | "bramkarze">>): PlanPrzedmeczu =>
  planPrzedmeczu(obiektPrzedmeczu(k.dyscyplina, k.boisko, k.plaza?.ranga), k.druzyny, k.kapitanowie, (ids, kap) => kolejnoscWyjscia(ids, kap, k.zawodnik), k.sedziowie, !!k.eskorta, !!kapitanowieLosowania(k),
    { rezerwowi: k.rezerwowi?.ids, bramkarze: k.bramkarze });

/** Kapitanowie losowania (jak w starej scenie: z m.losowanie, gdy są na boisku, inaczej z opaski) i sędzia główny — albo null. */
export function kapitanowieLosowania(k: Pick<KontekstPrzedmeczu, "druzyny" | "kapitanowie" | "sedziowie" | "losowanie">): { dom: string; gosc: string; S: string } | null {
  const l = k.losowanie?.los; if (!l) return null;
  const dom = l.kapitanDom && k.druzyny[0].includes(l.kapitanDom) ? l.kapitanDom : k.kapitanowie[0], gosc = l.kapitanGosc && k.druzyny[1].includes(l.kapitanGosc) ? l.kapitanGosc : k.kapitanowie[1];
  const S = k.sedziowie.includes("S") ? "S" : k.sedziowie[0];
  return dom && gosc && S ? { dom, gosc, S } : null;
}

/** Środek czoła kolumn (kapitanowie / pierwsi zawodnicy) w chwili t — za nim idzie kamera w ujęciu „tunel”. 2.1.26: wydzielone (test). */
export function srodekCzola(p: PlanPrzedmeczu): (t: number) => Punkt {
  // 2.1.27 (kadry plaży: pusta od środka głowa przy dolnej krawędzi kadru): czoło = pierwszy z KAŻDEJ kolumny (wcześniej dwaj pierwsi z listy —
  // obaj z kolumny gospodarzy, więc kamera stała w ich kolumnie, między plecami kolejnych zawodników); teraz między kolumnami
  const czolo = ([0, 1] as const).map((sd) => p.uczestnicy.find((u) => u.kol === sd && (u.rola === "kapitan" || u.rola === "zawodnik"))).filter((u): u is NonNullable<typeof u> => !!u);
  return (t: number): Punkt => { if (!czolo.length) return p.ob.wylot; let x = 0, z = 0; for (const u of czolo) { const q = polozenie(u, p.ob.v, t); x += q.x; z += q.z; } return [x / czolo.length, z / czolo.length]; };
}

/** Odegranie przedmeczu; kończy się (resolve) po sekwencji, po pominięciu albo przy zwolnieniu sceny. */
export function odegrajPrzedmecz(k: KontekstPrzedmeczu): Promise<void> {
  const p = planKontekstu(k);
  const koniecFlagi = zacznijPrzedmecz(); // nakładki oprawy TV milczą od budowy sekwencji (także pod ekranem przedmeczowym)
  const eskorta = k.eskorta ? eskortaPlanu(p, k.eskorta, k.scena, k.eskortaModel) : null;
  // losowanie stron: moneta, proporczyki i choreografia ze starej sceny (realizm3d/losowanie3d)
  const kapL = p.losowanie ? kapitanowieLosowania(k) : null, losD = kapL && k.losowanie ? k.losowanie : null;
  const moneta = losD ? monetaLosowania(k.scena) : null, proporczyki = losD?.los.proporczyki ? proporczykiLosowania(losD.stroje, k.scena) : null;
  const cialoLos = (id: string | undefined) => (id === kapL?.S ? k.sedziowie3d.get(id ?? "") : k.postacie.get(id ?? ""));
  const choreo = losD && moneta ? scenaLosowania3D({ los: losD.los, moneta, proporczyki, dl: k.boisko.dl, kapitan: (sd) => cialoLos(sd === "dom" ? kapL?.dom : kapL?.gosc),
    idzDo: (pc, cel, v, dtL, patrz) => idzDoCelu(pc, cel, v, dtL, patrz, animuj), naPozycje: (pc, _id, _v, dtL) => animuj(pc, 0, dtL) }) : null;
  const pominLos = new Set<string>(kapL ? [kapL.dom, kapL.gosc, kapL.S, ...asystenciLosowania(k.sedziowie3d, kapL.S)] : []);
  let losStart = false, powitano = false, stopHymn: (() => void) | null = null, hymnBylo = false;
  const warstwa = warstwaPrzedmeczu(k.host, k.belka);
  const tab = k.host.parentElement?.querySelector<HTMLElement>('[data-testid="tabelka-wyniku"]') ?? null; const tabWid = tab?.style.visibility ?? "";
  if (tab) tab.style.visibility = "hidden"; k.hud?.(false);
  // narzędzia (zrzuty sekwencji, dz_przedmecz = 1): window.__przedmecz — plan, bieżący czas i ujęcie, ustawienie czasu (stop-klatka)
  const narz: { T: number; t: number; uj: string; kolejnosc: string[]; ujecia: PlanPrzedmeczu["ujecia"]; stop?: number; pomin: () => void } = { T: p.T, t: 0, uj: "", ujecia: p.ujecia, kolejnosc: [...p.uczestnicy].sort((a, b) => a.nr - b.nr).map((u) => `${u.rola}:${u.id}`), pomin: () => undefined };
  let test = false; try { test = localStorage.getItem("dz_przedmecz") === "1"; } catch { /* */ }
  if (test) (window as unknown as { __przedmecz?: typeof narz }).__przedmecz = narz;
  const srodek = srodekCzola(p);
  // 2.1.26: bryła korytarza na całą drogę kamery w ujęciu „tunel” (plan.brylaTunelu: długość i szerokość) — bez kadrów zza drzwi szatni
  const bryla = brylaTunelu(p, srodek), tunel = zbudujTunel(p.ob, k.belka.barwy[0], nocSceny(k.scena, k.noc), bryla.dl, bryla.szer,
    { barwy: k.plaza?.barwy ?? [k.belka.barwy[0], "#f2c230"], nazwa: k.plaza?.nazwa ?? "", teren: k.teren }); if (tunel) k.scena.add(tunel);
  // 2.1.27 (plaża): mata z wylotu do linii bocznej (widoczna przez cały przedmecz), postacie na podeście i macie (podloze), rezerwowi
  const mata = tunel?.userData.mata as THREE.Mesh | undefined; if (mata) k.scena.add(mata);
  const podloze = tunel?.userData.podloze as ((x: number, z: number) => number | null) | undefined, brama = !!p.ob.brama;
  const rez3d = new Map<string, Postac>(); if (k.rezerwowi) for (const u of p.uczestnicy) if (u.rezerwowy && u.kol !== -1) { try { const pc = k.rezerwowi.postac(u.id, u.kol); if (pc) { rez3d.set(u.id, pc); if (!pc.g.parent) k.scena.add(pc.g); } } catch { /* bez postaci rezerwowego */ } }
  const postacieP = rez3d.size ? new Map([...k.postacie, ...rez3d]) : k.postacie, dodatkoweLod = [...(eskorta?.postacie ?? []), ...rez3d.values()];
  const przyc = tunel ? przycinanieKorytarza(k.scena, tunel, k.przycinanie) : null; // 2.1.26: hala / stadion nie wchodzi do korytarza
  k.start?.(p.T);
  // postacie (zawodnicy, sędziowie, dzieci) zbudowane i ustawione w tunelu — faza „wyjscie” dla haków (S5: bluzy w chłodzie / opadzie)
  try { k.faza?.("wyjscie"); } catch { /* hak nie zatrzymuje przedmeczu */ }
  return new Promise<void>((ok) => {
    let t = 0, ost = performance.now(), raf = 0, koniec = false, klatki = 0;
    const zakoncz = () => {
      if (koniec) return; koniec = true; koniecLosowania(); cancelAnimationFrame(raf); window.removeEventListener("pointerdown", pomin);
      przyc?.zdejmij(); if (tunel) zwolnijTunel(tunel);
      for (const pc of rez3d.values()) pc.g.removeFromParent(); // rezerwowi tylko na przedmecz (w meczu — ławka obiektu)
      eskorta?.zwolnij();
      for (const x of [moneta, ...(proporczyki ?? [])]) if (x) { k.scena.remove(x); x.geometry.dispose(); const mt = x.material as THREE.MeshStandardMaterial; mt.map?.dispose(); mt.dispose(); }
      stopHymn?.(); stopHymn = null; koniecFlagi();
      if (tab) tab.style.visibility = tabWid; k.hud?.(true);
      // sędziowie spoza boiska (czwarty, mierzący czas) zostają przy linii, nie w szeregu — trzech na boisku przejmie AI sędziów
      p.uczestnicy.filter((u) => u.rola === "sedzia").forEach((u, i) => { const pc = k.sedziowie3d.get(u.id); if (pc) { const [x, z] = spoczynekSedziego(p.ob, i); pc.g.position.set(x, 0, z); pc.g.rotation.y = i < 3 ? 0 : Math.PI; } });
      try { k.klatkaSceny?.(performance.now() / 1000, 0, 0, [0, 0, 0]); } catch { /* */ }
      // cięcie do meczu: czarna zasłona schodzi w 0,4 s już nad pierwszą klatką pętli meczu
      warstwa.belka(false); warstwa.zaciemnij(1); setTimeout(() => { warstwa.zaciemnij(0); setTimeout(warstwa.zdejmij, 450); }, 60);
      ok();
    };
    const pomin = () => { if (klatki > 0) zakoncz(); }; window.addEventListener("pointerdown", pomin); narz.pomin = zakoncz;
    const krok = () => {
      if (koniec) return;
      if (k.anulowano()) { zakoncz(); return; }
      raf = requestAnimationFrame(krok);
      const teraz = performance.now(), ms = teraz - ost; ost = teraz;
      if (k.stoi()) return;
      const dt = k.czasNaKlatke?.() ?? Math.min(0.05, ms / 1000);
      t = narz.stop ?? t + (klatki ? dt : 0); narz.t = t;
      if (t >= p.T && narz.stop === undefined) { zakoncz(); return; }
      const kam = kameraPrzedmeczu(p, t, srodek); narz.uj = kam.uj;
      // 2.1.25: powitanie spikera (drużyny wychodzą), motyw przedmeczowy w szeregu (cichnie przed losowaniem / z cięciem do gwizdka)
      if (!powitano && t >= p.powitanie && narz.stop === undefined) { powitano = true; try { k.powitanie?.(); } catch { /* bez spikera */ } }
      if (!hymnBylo && t >= p.hymn[0] && t < p.hymn[1] && narz.stop === undefined) { hymnBylo = true; try { stopHymn = k.hymn?.() ?? null; } catch { stopHymn = null; } try { k.faza?.("hymn"); } catch { /* */ } }
      if (stopHymn && t >= p.hymn[1]) { stopHymn(); stopHymn = null; }
      if (eskorta && !eskorta.model) eskorta.widoczne(!UJECIA_BLISKIE.includes(kam.uj)); // zapasowa sylwetka dzieci — tylko w planie dalekim
      const tL = p.losowanie && kam.uj === "losowanie" ? t - p.losowanie[0] : -1;
      if (tL >= 0 && kapL && choreo) {
        if (!losStart) { losStart = true; choreo.reset(); // cięcie montażowe: sędzia i kapitanowie już w kole środkowym (reszta w szeregu, za kamerą)
          try { k.odlozPilke?.(0, 0); } catch { /* */ } // piłka za sędzią — nie zasłania monety i dłoni w zbliżeniu (stara scena)
          for (const [id, poz, ry] of [[kapL.S, S_REF, 0], [kapL.dom, S_KAP.dom, Math.PI / 2], [kapL.gosc, S_KAP.gosc, -Math.PI / 2]] as const) { const pc = cialoLos(id); if (pc) { pc.g.visible = true; pc.g.position.copy(poz); pc.g.rotation.y = ry; } } }
        const S = cialoLos(kapL.S), kd = cialoLos(kapL.dom), kg = cialoLos(kapL.gosc);
        if (S) choreo.klatka(S, null, tL, dt); if (kd) choreo.klatka(kd, "dom", tL, dt, kapL.dom); if (kg) choreo.klatka(kg, "gosc", tL, dt, kapL.gosc); klatkaAsystentow(k.sedziowie3d, kapL.S, tL, (pc) => animuj(pc, 0, dt));
        const kl = kadrLosowania(tL, moneta?.position.y ?? 0, k.boisko.sz); kam.poz = kl.poz; kam.cel = kl.cel;
      }
      // z wysoka korytarz za trybuną byłby widać jako bryła — tylko w ujęciach przy wylocie; 2.1.26: i tylko z kamery po stronie boiska
      // albo w korytarzu (tunelWidoczny — zgłoszenie S5: kamera za ścianą tunelu widziała czarny prostokąt od murawy ponad dach)
      if (tunel) tunel.visible = brama || ((kam.uj === "tunel" || kam.uj === "wyjscie") && tunelWidoczny(tunel, k.kamera.position)); // 2.1.27: brama plaży stoi przez cały przedmecz
      przyc?.ustaw(kam.uj === "tunel" && !!tunel?.visible);
      klatkaUczestnikow(p, { postacie: postacieP, sedziowie: k.sedziowie3d, eskorta, zawodnik: k.zawodnik, podloze }, t, teraz / 1000, dt,
        // 2.1.26 (usterki 26.12, pkt 6): rytuał przy linii (przeżegnanie — dłoń przy twarzy, klaśnięcie, machanie) tylko w szerokim
        // planie obu składów; w przejeździe kamery wzdłuż szeregu (twarze z bliska) wszyscy stoją, ręce wzdłuż ciała
        kam.uj === "sklad", tL >= 0 ? pominLos : undefined);
      const c = k.kamera; c.position.set(...kam.poz); c.lookAt(...kam.cel);
      try { k.lod?.(dodatkoweLod.length ? dodatkoweLod : undefined); } catch { /* bez LOD — pełne postacie */ }
      const asp = k.W() / k.H(); if (Math.abs(c.fov - kam.fov) > 0.01 || Math.abs(c.aspect - asp) > 0.001) { c.fov = kam.fov; c.aspect = asp; c.updateProjectionMatrix(); }
      // ekspozycja kadru (S4): plany bliskie (tunel, wyjście, szpaler, losowanie) — twarze; inne — decyduje odległość kamery
      try { k.ekspozycja?.(kam.poz, kam.cel, UJECIA_BLISKIE.includes(kam.uj) || tL >= 0, ms); } catch { /* bez ekspozycji kadru */ }
      try { k.klatkaSceny?.(teraz / 1000, Math.max(0.01, 10 * (1 - t / p.T)), dt, kam.cel); } catch { /* */ }
      warstwa.belka(t >= p.belka[0] && t < p.belka[1]);
      warstwa.zaciemnij(narz.stop === undefined ? Math.max(0, (t - (p.T - 0.5)) / 0.5) : 0);
      k.rysuj(); klatki++;
      if (klatki === 1) k.gotowa?.();
    };
    raf = requestAnimationFrame(krok);
  });
}
