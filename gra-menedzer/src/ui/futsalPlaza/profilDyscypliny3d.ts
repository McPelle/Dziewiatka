// 2.1.19 (sesja 3) — profil dyscypliny dla wspólnej sceny meczu 3D (MeczGrany3D, sesja 4): futsal w hali i piłka plażowa na arenie grają
// tym samym potokiem co 11 × 11 (gracze, sędziowie, kamera, światło, fizyka) — różnice wyłącznie z Przepisów Gry i z obiektu. Ten plik daje
// scenie dane: boisko i znaki, bramki, strefy zmian i ławki, stolik sędziego mierzącego czas, skład, sędziów, czas gry, piłkę i podłoże,
// ustawienia kamer. Scena: stadionFP(obiekt, lekka) zamiast zbudujStadion, wymiary i składy z profilu, gestSedziego → gestStudia.
//
// Źródła (README „Profil dyscypliny 3D”): Przepisy Gry w Futsal FIFA 2025/26 — 1 (boisko, znaki, strefa zmian), 2 (piłka: obwód 62–64 cm,
// masa 400–440 g, ciśnienie 0,6–0,9 atm, odbicie z 2 m: 50–65 cm), 3 (5 zawodników, w tym bramkarz; zmiany hokejowe bez limitu), 6 (sędzia,
// drugi sędzia; trzeci sędzia i sędzia mierzący czas), 7 (2 × 20 min czystej gry, time-out 1 na połowę), 13 (faule akumulowane);
// Przepisy Gry w Piłkę Nożną Plażową FIFA 2024/25 — 1, 2 (obwód 68–70 cm, masa 400–440 g, ciśnienie 0,375–0,6 atm), 3, 6, 7 (3 × 12 min).
// Protokół (rezerwowi): engine/futsalPlaza/przepisyMeczu PROTOKOL. MODEL: podłoże plaży (odbicie, toczenie), ustawienia kamer, położenia ławek.
import { PRZEPIS_1 } from "../../engine/futsalPlaza/obiekty";
import { PROTOKOL, ROZSTRZYGNIECIE } from "../../engine/futsalPlaza/przepisyMeczu";
import type { Dyscyplina } from "../../engine/futsalPlaza/typy";
import { stadionFP, type StadionFP } from "./stadionFP";
import type { Obiekt } from "./obiekt3dBudowa";
import { oprawaRozgrywekFP, type FazaFP } from "../../engine/futsalPlaza/oprawaTV";
import { rangaPrzedmeczuPlazy, type RangaPrzedmeczu } from "../mecz3d/przedmecz/plan";
import type { LigaFP } from "../../engine/futsalPlaza/typy";

type V3 = [number, number, number];
/** Prostokąt na ziemi (x0..x1 wzdłuż boiska, z0..z1 w poprzek; +z — strona ławek i kamery TV). */
export interface Strefa { x0: number; x1: number; z0: number; z1: number }
export interface UstawienieKamery { poz: V3; cel: V3; fov: number; opis: string }

/** Szczegóły hali i plaży (sesja 3): strefy zmian, ławki, stolik, skład, czas, kamery — dodatek do profilu sesji 4. */
export interface SzczegolyDyscypliny3D {
  dysc: Dyscyplina;
  /** pole gry (m) — z obiektu, w przedziałach Przepisu 1 */ boisko: { dl: number; szer: number; linie: number; wyobrazone: boolean };
  /** bramka: szerokość × wysokość wewnątrz, słupek, głębokość siatki (u góry, przy ziemi) */ bramka: { szer: number; wys: number; slupek: number; glebGora: number; glebDol: number };
  /** pole karne: futsal — łuk r 6 m od słupków; plaża — prostokąt 9 m (linia wyobrażona); punkty karne od linii bramkowej */ poleKarne: { ksztalt: "luk" | "prostokat"; r: number; punkty: number[] };
  /** strefy zmian: futsal — przed ławką drużyny, 5 m od linii środkowej, 5 m długości; plaża — 2,5 m po obu stronach środka, strona ławek */ strefyZmian: { dom: Strefa; gosc: Strefa };
  /** ławki (rząd siedzisk) i stolik sędziego mierzącego czas — tak jak stoją w obiekcie (hala3d / arena3d) */ lawki: { dom: { x0: number; x1: number; z: number }; gosc: { x0: number; x1: number; z: number } }; stolik: V3;
  /** skład: na boisku (z bramkarzem), rezerwowi w protokole, zmiany hokejowe (lotne) bez limitu */ sklad: { naBoisku: number; rezerwowiMax: number; zmianyLotne: true; limitZmian: null };
  /** obsada: role sędziów na boisku i przy stoliku (scena dobiera postacie sędziów; klipy gestów — gestSedziego) */ sedziowie: { naBoisku: ("sedzia" | "drugi")[]; przyStoliku: ("trzeci" | "czas")[] };
  /** czas gry: okresy czystej gry (zegar zatrzymywany), time-outy, dogrywka, faule akumulowane */ czas: { okresy: number; minut: number; czystyCzas: true; timeoutNaPolowe: number; dogrywka: number[]; fauleAkumulowane: number | null };
  /** piłka (Przepis 2) */ pilka: { obwod: [number, number]; masa: [number, number]; cisnienieAtm: [number, number]; odbicieZ2m?: [number, number] };
  /** podłoże do fizyki piłki: współczynnik odbicia (e = √(h₂ / h₁) z badania odbicia z Przepisu 2 — futsal; plaża MODEL), toczenie (MODEL) */ podloze: { rodzaj: "parkiet" | "piasek"; odbicie: number; toczenie: number };
  /** strój wg Przepisu 4 i regulaminów (audyt strojów 2.1.20 — README „Stroje wg dyscypliny”); `model` — opcje dla stworzModel (sesja 5) */
  stroj: StrojDyscypliny;
  /** ustawienia kamer (kadry jak Gra B: N4 01:38 — niska przy linii środkowej; TV — operator Mecz3D, wariant małego boiska) */ kamery: { tv: UstawienieKamery; niska: UstawienieKamery };
}

/** Strój zawodnika wg dyscypliny (Przepis 4 FIFA + regulaminy PZPN / UEFA). Pola „MODEL” — wybór gry tam, gdzie przepisy milczą. */
export interface StrojDyscypliny {
  /** futsal: obuwie obowiązkowe („Footwear”, rodzaj nieokreślony — podeszwa halowa bez kołków: MODEL); plaża: „Footwear is not permitted” */ obuwie: "halowe" | "boso";
  /** opcje modelu postaci (pilkarzModel.OpcjeModelu): plaża — bose stopy; futsal — podeszwa IC (bez kołków) */ model: { boso?: true; korki?: "IC" };
  /** getry i ochraniacze: futsal obowiązkowe (ochraniacze zakryte getrami; taśma w kolorze getra), plaża — brak */ getry: boolean; ochraniacze: boolean;
  /** plaża: elastyczne opaski na stopach dozwolone, jeśli nie zakrywają całej pięty ani palców (PZPN: „boso lub w miękkich ściągaczach”) */ opaskiStop: boolean;
  /** koszulka z rękawem, spodenki (plaża: nie podwijane) */ koszulkaZRekawem: true;
  /** warstwy termo: podkoszulek w kolorze rękawa (albo dokładnie jego wzór), spodenki/legginsy w kolorze spodenek — jeden kolor w drużynie */ termo: { podkoszulek: "kolor rękawa"; spodenki: "kolor spodenek" };
  /** bramkarz (Przepis 4 pkt 3–4: FIFA Futsal Laws 2025/26 s. 38–39; FIFA Beach Soccer Laws 2024/25 s. 38–39):
   *  barwy różne od zawodników i sędziów (pkt 3); „Goalkeepers may wear trousers” — długie spodnie dozwolone w obu dyscyplinach (pkt 4);
   *  „Non-dangerous protective equipment – for example, gloves, headgear, facemasks and knee and arm protectors made of soft,
   *  lightweight padded material – is permitted” — rękawice i miękkie ochraniacze kolan dozwolone (nie obowiązkowe) w obu (pkt 4);
   *  ochraniacze kolan w kolorze spodenek/spodni, a gdy się nie da — czarne lub białe (wszystkie w jednym kolorze);
   *  czapka bramkarza („goalkeepers' caps”) wymieniona tylko w przepisach plażowych (futsal: nakrycie głowy „head cover” — czarne lub w kolorze koszulki) */
  bramkarz: { inneBarwy: true; dlugieSpodnie: true; czapka: boolean; rekawice: "dozwolone"; ochraniaczeKolan: "dozwolone"; kolorOchraniaczy: "kolor spodenek/spodni albo czarne/białe" };
  /** opaska kapitana: wydana przez organizatora albo jednokolorowa (może mieć „C”) */ kapitan: "opaska";
  /** numery: stałe na sezon/turniej, 1–99 (Futsal Ekstraklasa art. 32.2; UEFA Futsal CL art. 37.01 — „1” tylko bramkarz); zgodne z protokołem */ numery: { od: 1; do: 99; jedynkaBramkarz: boolean };
  /** rezerwowi w znacznikach (bib) innego koloru niż obie drużyny */ znacznikRezerwowych: true;
  /** biżuteria zakazana (taśma na biżuterii też); miękkie ochraniacze kolan i łokci dozwolone (w kolorze rękawa/spodenek albo czarne/białe) */ bizuteria: false; ochraniaczeMiekkie: true;
}
/** Profil dyscypliny dla obiektu meczu (wymiary pola z obiektu: obiektDruzyny / Obiekt 3D). */
export function szczegolyDyscypliny3d(dysc: Dyscyplina, dl: number, szer: number): SzczegolyDyscypliny3D {
  const fut = dysc === "futsal"; const L = dl, S = szer;
  if (fut) {
    const P = PRZEPIS_1.futsal, Z = P.znaki;
    const zona = (sx: -1 | 1): Strefa => ({ x0: sx < 0 ? -(Z.zmianaOd + Z.zmianaDl) : Z.zmianaOd, x1: sx < 0 ? -Z.zmianaOd : Z.zmianaOd + Z.zmianaDl, z0: S / 2, z1: S / 2 + 1 });
    const xs = Z.zmianaOd + Z.zmianaDl / 2, zL = S / 2 + 1 + 0.5 + 0.25; // hala3d: ławka (9 siedzisk co 0,575 m) przed strefą zmian, rząd 1,75 m od linii
    const odb = [0.5, 0.65].map((h) => Math.sqrt(h / 2)); // Przepis 2: odbicie 50–65 cm z 2 m
    return {
      dysc, boisko: { dl: L, szer: S, linie: P.linie, wyobrazone: false },
      bramka: { szer: P.bramka[0], wys: P.bramka[1], slupek: P.slupek, glebGora: P.siatka.glebGora, glebDol: P.siatka.glebDol },
      poleKarne: { ksztalt: "luk", r: P.poleKarneR, punkty: P.punktyKarne },
      strefyZmian: { dom: zona(-1), gosc: zona(1) },
      lawki: { dom: { x0: -xs - 2.3, x1: -xs + 2.3, z: zL }, gosc: { x0: xs - 2.3, x1: xs + 2.3, z: zL } }, stolik: [0, 0.75, S / 2 + 2.1],
      sklad: { naBoisku: PROTOKOL.futsal.naBoisku, rezerwowiMax: PROTOKOL.futsal.rezerwowiMax, zmianyLotne: true, limitZmian: null },
      sedziowie: { naBoisku: ["sedzia", "drugi"], przyStoliku: ["trzeci", "czas"] },
      czas: { okresy: 2, minut: 20, czystyCzas: true, timeoutNaPolowe: 1, dogrywka: ROZSTRZYGNIECIE.futsal.dogrywka, fauleAkumulowane: 5 },
      pilka: { obwod: [0.62, 0.64], masa: [0.4, 0.44], cisnienieAtm: [0.6, 0.9], odbicieZ2m: [0.5, 0.65] },
      podloze: { rodzaj: "parkiet", odbicie: Math.round(((odb[0] + odb[1]) / 2) * 1000) / 1000, toczenie: 0.02 },
      // Przepis 4 Futsal FIFA 2025/26: koszulka z rękawem, spodenki, getry, ochraniacze (zakryte getrami), obuwie; PZPN — Regulamin Futsal Ekstraklasy art. 32
    stroj: { obuwie: "halowe", model: { korki: "IC" }, getry: true, ochraniacze: true, opaskiStop: false, koszulkaZRekawem: true, termo: { podkoszulek: "kolor rękawa", spodenki: "kolor spodenek" },
      bramkarz: { inneBarwy: true, dlugieSpodnie: true, czapka: false, rekawice: "dozwolone", ochraniaczeKolan: "dozwolone", kolorOchraniaczy: "kolor spodenek/spodni albo czarne/białe" }, kapitan: "opaska", numery: { od: 1, do: 99, jedynkaBramkarz: true }, znacznikRezerwowych: true, bizuteria: false, ochraniaczeMiekkie: true },
    kamery: { tv: { poz: [0, 7, S / 2 + 6.5], cel: [0, 0, 0], fov: 30, opis: "TV — galeria nad trybuną po stronie ławek (wewnątrz hali)" }, niska: { poz: [0, 3.2, S / 2 + 3.6], cel: [0, 2.2, -S / 2], fov: 42, opis: "niska przy linii środkowej (N4 01:38)" } },
    };
  }
  const P = PRZEPIS_1.plaza, Z = P.znaki;
  const zL = S / 2 + 2.6; // arena3d: rząd foteli wiaty 2,6 m od linii; 10 miejsc co 0,58 m od x = ±4
  const dlL = 9 * 0.58;
  return {
    dysc, boisko: { dl: L, szer: S, linie: P.linie, wyobrazone: true },
    bramka: { szer: P.bramka[0], wys: P.bramka[1], slupek: P.slupek, glebGora: P.siatka.glebGora, glebDol: P.siatka.glebDol },
    poleKarne: { ksztalt: "prostokat", r: P.poleKarne, punkty: [P.poleKarne] },
    // strefa zmian plaży: odcinek linii bocznej po stronie ławek między znacznikami 2,5 m od środka (Przepis 1) — obie drużyny
    strefyZmian: { dom: { x0: -Z.zmiana, x1: 0, z0: S / 2, z1: S / 2 + 1 }, gosc: { x0: 0, x1: Z.zmiana, z0: S / 2, z1: S / 2 + 1 } },
    lawki: { dom: { x0: -(4 + dlL), x1: -4, z: zL }, gosc: { x0: 4, x1: 4 + dlL, z: zL } }, stolik: [0, 0.74, S / 2 + 1.6],
    sklad: { naBoisku: PROTOKOL.plaza.naBoisku, rezerwowiMax: PROTOKOL.plaza.rezerwowiMax, zmianyLotne: true, limitZmian: null },
    sedziowie: { naBoisku: ["sedzia", "drugi"], przyStoliku: ["trzeci", "czas"] },
    czas: { okresy: 3, minut: 12, czystyCzas: true, timeoutNaPolowe: 0, dogrywka: ROZSTRZYGNIECIE.plaza.dogrywka, fauleAkumulowane: null },
    pilka: { obwod: [0.68, 0.7], masa: [0.4, 0.44], cisnienieAtm: [0.375, 0.6] },
    podloze: { rodzaj: "piasek", odbicie: 0.2, toczenie: 0.35 }, // MODEL: piasek ≥ 40 cm wytraca odbicie i toczenie (brak liczb w przepisach)
    // Przepis 4 Beach Soccer FIFA 2024/25: „Footwear is not permitted”, opaski elastyczne bez pełnego zakrycia pięty i palców; PZPN — Regulamin Rozgrywek Piłki Plażowej 2026 (boso lub w miękkich ściągaczach)
    stroj: { obuwie: "boso", model: { boso: true }, getry: false, ochraniacze: false, opaskiStop: true, koszulkaZRekawem: true, termo: { podkoszulek: "kolor rękawa", spodenki: "kolor spodenek" },
      bramkarz: { inneBarwy: true, dlugieSpodnie: true, czapka: true, rekawice: "dozwolone", ochraniaczeKolan: "dozwolone", kolorOchraniaczy: "kolor spodenek/spodni albo czarne/białe" }, kapitan: "opaska", numery: { od: 1, do: 99, jedynkaBramkarz: false }, znacznikRezerwowych: true, bizuteria: false, ochraniaczeMiekkie: true },
    kamery: { tv: { poz: [0, 9, S / 2 + 13], cel: [0, 0, 0], fov: 30, opis: "TV — podest nad trybuną po stronie ławek (operatorTV, małe boisko)" }, niska: { poz: [0, 3.2, S / 2 + 3.6], cel: [0, 2.2, -S / 2], fov: 42, opis: "niska przy linii środkowej (N4 01:38)" } },
  };
}

// ——— kształt uzgodniony z sesją 4 (MeczGrany3D i rdzeń meczu: jedna ścieżka 11 × 11 / futsal / plaża) ———
export type DyscyplinaMeczu3D = "11x11" | "futsal" | "plaza";
export interface ProfilDyscypliny3D {
  dyscyplina: DyscyplinaMeczu3D;
  /** m, z przepisów (FIFA Futsal / Beach Soccer Laws, Przepis 1) — z obiektu */ boisko: { dl: number; sz: number };
  bramka: { szer: number; wys: number; glebokosc: number; slupek: number };
  /** zawodników na boisku na drużynę (z bramkarzem) */ naStrone: number;
  /** r, masa (Przepis 2); e — odbicie od nawierzchni, mu — tarcie, crr — opór toczenia */ pilka: { r: number; masa: number; e: number; mu: number; crr: number };
  sedziowie: { id: string; rola: "glowny" | "drugi" | "trzeci" | "asystent" | "czasowy" | "techniczny" }[];
  obiekt: (lekka: boolean) => StadionFP;
  gestSedziego?: (wpis: unknown) => string | undefined;
  /** kamera TV: wysokość, odległość od osi boiska, fov przy środku i przy bramce (operatorTV — wariant małego boiska) */
  kamera: { wys: number; odl: number; fovPoz: number; wysPrzyBramce: number; odlPrzyBramce: number; fovPrzyBramce: number };
  /** przepis i artykuł dla każdej liczby */ zrodla: string;
  /** sesja 3: strefy zmian, ławki, stolik, skład, czas, piłka i podłoże ze źródłami */ szczegoly?: SzczegolyDyscypliny3D;
  /** 2.1.20: opcje postaci dla stworzModel / pilkarzModel (Przepis 4): plaża { boso: true }, futsal { korki: "IC" } — scena łączy je z opcjami zawodnika */ modelPostaci?: StrojDyscypliny["model"];
}
/** Profil meczu hali / plaży dla rdzenia meczu sesji 4. „11x11” wypełnia rdzeń sesji 4 swoimi stałymi (PRZEPIS_1, BRAMKA, kamera) — tu go nie ma. */
export function profilDyscypliny3d(dysc: "futsal" | "plaza", o: { obiekt: Obiekt }): ProfilDyscypliny3D {
  const ob = o.obiekt; const d = szczegolyDyscypliny3d(dysc, ob.dl, ob.szer); const fut = dysc === "futsal";
  const r = (d.pilka.obwod[0] + d.pilka.obwod[1]) / 2 / (2 * Math.PI), masa = Math.round((d.pilka.masa[0] + d.pilka.masa[1]) / 2 * 1000) / 1000;
  const tv = d.kamery.tv; const fovB = 30 + Math.min(12, (ob.dl / 2) * 0.12); // fovBazowy (operatorTV, rusztowanie) przy bramce
  return {
    dyscyplina: dysc, boisko: { dl: ob.dl, sz: ob.szer },
    bramka: { szer: d.bramka.szer, wys: d.bramka.wys, glebokosc: d.bramka.glebDol, slupek: d.bramka.slupek },
    naStrone: d.sklad.naBoisku,
    pilka: { r: Math.round(r * 10000) / 10000, masa, e: d.podloze.odbicie, mu: fut ? 0.5 : 0.8, crr: d.podloze.toczenie },
    sedziowie: [{ id: "s1", rola: "glowny" }, { id: "s2", rola: "drugi" }, { id: "s3", rola: "trzeci" }, { id: "s4", rola: "czasowy" }],
    obiekt: (lekka) => stadionFP(ob, lekka),
    gestSedziego: (wpis) => (typeof wpis === "string" ? stadionFP.gest(dysc, wpis) : undefined),
    kamera: { wys: tv.poz[1], odl: tv.poz[2], fovPoz: tv.fov, wysPrzyBramce: tv.poz[1], odlPrzyBramce: tv.poz[2], fovPrzyBramce: Math.round(fovB * 10) / 10 },
    zrodla: fut
      ? "boisko, bramka, słupek: Futsal LotG 2025/26 P1; głębokość siatki: P1 (≥ 1 m przy ziemi); naStrone: P3; piłka r, masa: P2 (obwód 62–64 cm, 400–440 g); e: P2 (odbicie z 2 m 50–65 cm → √(h₂/h₁)); mu, crr: MODEL; sędziowie: P6; kamera: operatorTV (Mecz3D), MODEL położenia"
      : "boisko, bramka, słupek: Beach Soccer LotG 2024/25 P1; głębokość siatki: producent (MODEL); naStrone: P3; piłka r, masa: P2 (obwód 68–70 cm, 400–440 g); e, mu, crr: MODEL (piasek); sędziowie: P6; kamera: operatorTV (Mecz3D), MODEL położenia",
    szczegoly: d, modelPostaci: d.stroj.model,
  };
}


/** 2.1.27 (G44): wyjście drużyn na plaży wg rozgrywek meczu — ranga (plan.rangaPrzedmeczuPlazy: poziom ligi, faza, kadra), barwy zawodów
 *  z oprawy rozgrywek (oprawaTV.PALETA plaży — własne barwy, bez marek) i nazwa rozgrywek na płótnie nad wylotem. Futsal — null. */
export function wyjsciePlazyFP(L: Pick<LigaFP, "dysc" | "poziom" | "nazwa">, o: { faza?: FazaFP; kadra?: boolean } = {}): { ranga: RangaPrzedmeczu; barwy: [string, string]; nazwa: string } | null {
  if (L.dysc !== "plaza") return null;
  const faza = o.faza ?? "liga", op = oprawaRozgrywekFP({ dysc: "plaza", poziom: L.poziom ?? 1, nazwa: L.nazwa, faza });
  return { ranga: rangaPrzedmeczuPlazy({ poziom: L.poziom, faza, kadra: o.kadra }), barwy: [op.paleta.tlo, op.paleta.akcent], nazwa: /plaż/i.test(L.nazwa) ? L.nazwa : `${L.nazwa} — piłka plażowa` };
}
