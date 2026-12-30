// GENERATOR OŚRODKA TRENINGOWEGO (czysta logika, bez three.js) — co stoi w bazie klubu i gdzie: boiska (naturalne, sztuczne,
// hybrydowe, małe gry, orlik), budynki (kontener, barak, szatnia, budynek klubowy, centrum treningowe, siłownia, internat,
// hala pneumatyczna), parking, ogrodzenie, maszty, wieża do nagrywania treningów, sprzęt rozstawiony na dzisiejsze zajęcia
// (pachołki, talerzyki, tyczki, manekiny muru, bramki przenośne, piłki, drabinki, płotki, rebounder) i otoczenie (wieś, miasto).
// Wejście: szczebel klubu, poziom obiektu „Boiska treningowe” (obiekty.baza 0–5), akademia (1–5), rodzaj murawy, trwające
// budowy (projekt bazy) i data gry — deterministycznie z DNA klubu, bez Math.random. Działa dla każdego klubu (także AI).
// Realia: od klasy C (boisko gminne z kontenerem i bramkami z rur) do Ekstraklasy (centrum z kilkoma płytami, w tym
// podgrzewaną hybrydą, boiskiem ze sztuczną trawą z certyfikatem FIFA Quality Pro, halą pneumatyczną na zimę, odnową,
// internatem akademii i osłonami na ogrodzeniu przy treningach zamkniętych). Program „Moje Boisko – Orlik 2012” (2604 orliki,
// boisko 30 × 62 m) — kluby niższych lig zimą trenują na orliku przy szkole (generatorTreningu.miejsca).
import type { Klub, StanGry } from "../types";
import { losSiatki } from "./siatki";
import { dopKlubu } from "../odmiana";
import { wMiejscowosci } from "../audyt2026/miejsce";

export type Nawierzchnia = "naturalna" | "hybrydowa" | "sztuczna" | "wytarta";
export interface BoiskoOsrodka {
  id: string; nazwa: string; rodzaj: Nawierzchnia; dl: number; sz: number; x: number; z: number;
  swiatla: boolean; pilkochwyty: boolean; ogrodzone: boolean; podgrzewane?: boolean;
  /** linie małych gier (żółte/niebieskie) na sztucznej trawie */ linieMalych?: boolean;
  /** rozmiar bramek: pełne 7,32 × 2,44, juniorskie 5 × 2, małe 3 × 2 */ bramki: "pelne" | "juniorskie" | "male" | "rury";
  /** siatki w bramkach treningowych (na wsi często brak) */ siatki: boolean;
  /** hala pneumatyczna (balon) nad boiskiem zimą */ hala?: boolean;
  wBudowie?: boolean; certyfikat?: string; akademia?: boolean;
}
export type RodzajBudynku = "kontener" | "barak" | "szatnia" | "klubowy" | "centrum" | "silownia" | "internat" | "wiata" | "magazyn" | "trybunka" | "portiernia" | "wieza" | "odnowa";
export interface BudynekOsrodka { rodzaj: RodzajBudynku; nazwa: string; x: number; z: number; w: number; d: number; h: number; pietra: number; rot?: number; przeszklony?: boolean; herb?: boolean }
export type RodzajSprzetu = "pacholek" | "talerzyk" | "tyczka" | "manekin" | "bramkaPrzenosna" | "minibramka" | "pilka" | "workPilek" | "drabinka" | "plotek" | "rebounder" | "kamizelki" | "bidon"
  | "maszynaPilek" | "murMechaniczny" | "stojakGPS" | "tablicaTaktyczna" | "sanki" | "opona" | "malowarka";
export interface SprzetOsrodka { rodzaj: RodzajSprzetu; x: number; z: number; rot: number; kolor?: string }
export type Ogrodzenie = "brak" | "siatkaNiska" | "siatka" | "panele" | "panele+oslony" | "mur";
export interface PlanOsrodka {
  nazwa: string; szczebel: "wies" | "amator" | "regionalny" | "centralny" | "elita";
  poziomBazy: number; akademia: number;
  boiska: BoiskoOsrodka[]; budynki: BudynekOsrodka[]; sprzet: SprzetOsrodka[];
  parking: { x: number; z: number; w: number; d: number; miejsc: number; auta: number; nawierzchnia: "asfalt" | "kostka" | "szuter" | "trawa"; bus?: boolean };
  ogrodzenie: Ogrodzenie; obwod: [number, number, number, number];
  maszty: [number, number][];
  otoczenie: "wies" | "miasteczko" | "miasto"; drzewa: number;
  brama: boolean; flagi: boolean;
  budowa?: { x: number; z: number; w: number; d: number; co: string };
  /** zajęcia, pod które rozstawiono sprzęt */ sesja: string;
  /** elementy do legendy (✓ jest / 🔒 przybędzie z rozbudową) */ legenda: { nazwa: string; jest: boolean; wymog?: string }[];
  ciekawostki: string[];
}

/** Efektywny poziom bazy: obiekt „Boiska treningowe” + minimum wynikające ze szczebla (klub Ekstraklasy zawsze ma ośrodek). */
export function poziomBazy(klub: Pick<Klub, "poziom" | "obiekty">): number {
  const b = Math.max(0, Math.min(5, klub.obiekty?.baza ?? 0));
  const min = klub.poziom <= 1 ? 3 : klub.poziom <= 2 ? 2 : klub.poziom <= 4 ? 1 : 0;
  return Math.max(b, min);
}
export function szczebelOsrodka(poziom: number): PlanOsrodka["szczebel"] { return poziom >= 8 ? "wies" : poziom >= 6 ? "amator" : poziom >= 4 ? "regionalny" : poziom >= 2 ? "centralny" : "elita"; }

const SESJE = ["rondo i gierki", "stałe fragmenty", "szybkość i koordynacja", "wykończenie akcji", "gra na małej przestrzeni", "trening bramkarzy"] as const;
type Sesja = (typeof SESJE)[number];
const SESJA_TRENINGU: Partial<Record<string, Sesja>> = { stale: "stałe fragmenty", szybkosc: "szybkość i koordynacja", kondycja: "szybkość i koordynacja", wykonczenie: "wykończenie akcji", atak: "wykończenie akcji", podania: "rondo i gierki", technika: "rondo i gierki", zgranie: "gra na małej przestrzeni", bramkarski: "trening bramkarzy", drybling: "szybkość i koordynacja" };

/** Sprzęt rozstawiony na boisku pod dzisiejsze zajęcia (pozycje względem środka boiska bx,bz). */
function rozstawSprzet(sesja: Sesja, b: BoiskoOsrodka, r: () => number, ile: number, kol: string): SprzetOsrodka[] {
  const o: SprzetOsrodka[] = []; const { x: bx, z: bz, dl, sz } = b;
  const dodaj = (rodzaj: RodzajSprzetu, x: number, z: number, rot = 0, kolor?: string) => { if (o.length < ile) o.push({ rodzaj, x: bx + x, z: bz + z, rot, kolor }); };
  const pach = ["#ff7a00", "#f2d21b", "#2f7dd1", "#e23a3a"];
  if (sesja === "rondo i gierki") { // 3 kwadraty na rondo z talerzyków + kamizelki
    for (let k = 0; k < 3; k++) { const cx = -dl * 0.3 + k * dl * 0.3, cz = -sz * 0.18; for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; dodaj("talerzyk", cx + Math.cos(a) * 6, cz + Math.sin(a) * 6, 0, pach[k]); } }
    for (const sx of [-1, 1]) for (const sz2 of [-1, 1]) dodaj("minibramka", sx * dl * 0.22, sz * 0.2 + sz2 * 9, sx > 0 ? Math.PI : 0);
  } else if (sesja === "stałe fragmenty") { // mur z manekinów 9,15 m od piłki + piłki na łuku pola karnego
    for (const k of [-1, 1]) { const px = k * (dl / 2 - 21), pz = k * 4; const kx = k * (dl / 2) - px, kz = -pz, L = Math.hypot(kx, kz); for (let i = 0; i < 5; i++) dodaj("manekin", px + (kx / L) * 9.15 + (-kz / L) * (i - 2) * 0.62, pz + (kz / L) * 9.15 + (kx / L) * (i - 2) * 0.62, Math.atan2(kx, kz)); for (let i = 0; i < 6; i++) dodaj("pilka", px + (r() - 0.5) * 3, pz + (r() - 0.5) * 3); }
    for (let i = 0; i < 6; i++) dodaj("pilka", dl / 2 - 0.5, sz / 2 - 0.5 - i * 0.3); // przy chorągiewce — rzuty rożne
  } else if (sesja === "szybkość i koordynacja") { // drabinki, płotki, slalom z tyczek
    for (let k = 0; k < 3; k++) { dodaj("drabinka", -dl * 0.3, -sz * 0.25 + k * 6, Math.PI / 2); for (let i = 0; i < 6; i++) dodaj("plotek", -dl * 0.15 + i * 1.2, -sz * 0.25 + k * 6, Math.PI / 2); }
    for (let k = 0; k < 2; k++) for (let i = 0; i < 8; i++) dodaj("tyczka", dl * 0.05 + i * 1.8, -sz * 0.1 + k * 7 + (i % 2) * 0.8, 0, k ? "#f2d21b" : "#e23a3a");
    for (let i = 0; i < 6; i++) dodaj("pacholek", dl * 0.25 + (i % 3) * 5, sz * 0.1 + Math.floor(i / 3) * 10, 0, pach[0]);
  } else if (sesja === "wykończenie akcji") { // tyczki-obrońcy przed polem karnym, rebounder, piłki
    for (const k of [-1, 1]) { for (let i = 0; i < 4; i++) dodaj("tyczka", k * (dl / 2 - 24), -6 + i * 4, 0, "#f2d21b"); dodaj("rebounder", k * (dl / 2 - 30), 14, k > 0 ? -Math.PI / 2 : Math.PI / 2); for (let i = 0; i < 8; i++) dodaj("pilka", k * (dl / 2 - 30) + (r() - 0.5) * 4, -14 + (r() - 0.5) * 4); }
  } else if (sesja === "gra na małej przestrzeni") { // boisko 40 × 30 wyznaczone pachołkami, 2 bramki przenośne 5 × 2
    for (let i = 0; i < 14; i++) { const t = i / 14, p = t * 140; const [x, z] = p < 40 ? [-20 + p, -15] : p < 70 ? [20, -15 + (p - 40)] : p < 110 ? [20 - (p - 70), 15] : [-20, 15 - (p - 110)]; dodaj("pacholek", x, z, 0, pach[1]); }
    dodaj("bramkaPrzenosna", -21, 0, 0); dodaj("bramkaPrzenosna", 21, 0, Math.PI);
  } else { // trening bramkarzy: minibramki, piłki, manekin zasłaniający
    for (let i = 0; i < 10; i++) dodaj("pilka", -dl / 2 + 11 + (r() - 0.5) * 2, (i - 5) * 0.6);
    dodaj("manekin", -dl / 2 + 6, 1, Math.PI / 2); dodaj("rebounder", -dl / 2 + 14, -8, -Math.PI / 2);
    for (let i = 0; i < 4; i++) dodaj("talerzyk", -dl / 2 + 2 + i, 0, 0, pach[2]);
  }
  // zawsze: worek z piłkami, bidony i kamizelki przy ławce
  dodaj("workPilek", -6, -sz / 2 - 1.6); dodaj("kamizelki", -3, -sz / 2 - 1.6, 0, kol);
  for (let i = 0; i < 6; i++) dodaj("bidon", 2 + i * 0.35, -sz / 2 - 1.5);
  return o;
}

/** Sprzęt stały według szczebla (paczka 5): maszyna do podań i mechaniczny mur tylko w zawodowstwie, kamizelki GPS
 * od I ligi (i tam, gdzie baza ≥ 3), sanki do sprintów z obciążeniem, a w niższych ligach opony, malowarka do linii i tablica na sztaludze. */
function sprzetSzczebla(sz: PlanOsrodka["szczebel"], p: number, b: number, g: BoiskoOsrodka, r: () => number): { sprzet: SprzetOsrodka[]; legenda: PlanOsrodka["legenda"]; ciek: string[] } {
  const o: SprzetOsrodka[] = [], leg: PlanOsrodka["legenda"] = [], ciek: string[] = [];
  const { x: bx, z: bz, dl, sz: sw } = g, zaLinia = bz - sw / 2 - 1.9; // między linią a ogrodzeniem, obok ławek (x = ±9 m, szer. 5 m)
  const add = (rodzaj: RodzajSprzetu, x: number, z: number, rot = 0, kolor?: string) => o.push({ rodzaj, x: bx + x, z: zaLinia === z ? z : bz + z, rot, kolor });
  const zawod = sz === "elita" || sz === "centralny";
  const maszyny = sz === "elita" ? 2 : sz === "centralny" && (p <= 2 || b >= 3) ? 1 : 0;
  for (let i = 0; i < maszyny; i++) add("maszynaPilek", (i ? -1 : 1) * (dl / 2 - 30), sw / 2 - 10 - i * 6, i ? 0 : Math.PI);
  leg.push({ nazwa: "Maszyna do podań i dośrodkowań", jest: maszyny > 0, wymog: "I liga lub baza poz. 3" });
  const mur = sz === "elita" || (sz === "centralny" && b >= 4);
  if (mur) add("murMechaniczny", -(dl / 2 - 20.5), -4, 0);
  leg.push({ nazwa: "Mechaniczny mur do rzutów wolnych", jest: mur, wymog: "baza poz. 4" });
  const gps = p <= 2 || (zawod && b >= 3);
  if (gps) add("stojakGPS", 5.2, zaLinia, 0);
  leg.push({ nazwa: "Kamizelki GPS na stojaku z ładowarką", jest: gps, wymog: "I liga lub baza poz. 3" });
  const tablica = sz !== "wies";
  if (tablica) add("tablicaTaktyczna", -13, zaLinia, 0, sz === "amator" ? "#d9dccf" : "#eef0f2");
  const sanki = sz === "elita" ? 4 : sz === "centralny" ? 2 : sz === "regionalny" && b >= 2 ? 1 : 0;
  for (let i = 0; i < sanki; i++) add("sanki", -dl * 0.1 + i * 3, sw / 2 - 2.5, Math.PI / 2, i % 2 ? "#e23a3a" : "#1d2228");
  if (sanki) leg.push({ nazwa: `Sanki do sprintów z obciążeniem (${sanki})`, jest: true });
  const opony = sz === "wies" ? 3 + Math.floor(r() * 3) : sz === "amator" ? 4 : sz === "regionalny" ? 4 : 0;
  for (let i = 0; i < opony; i++) add("opona", dl * 0.18 + i * 1.6, sw / 2 - 4 + (i % 2) * 0.7, 0, "#1d1f22");
  if (opony) leg.push({ nazwa: "Stare opony do skipów i wieloskoków", jest: true });
  const malowarka = p >= 4;
  if (malowarka) add("malowarka", -dl / 2 - 3, sw / 2 + 2.5, 0.4);
  if (malowarka) leg.push({ nazwa: "Malowarka do linii (wapno lub farba)", jest: true });
  if (sz === "elita") ciek.push("Maszyna do podań posyła dośrodkowania raz za razem z tej samej strefy, aż napastnik ma dość.");
  if (mur) ciek.push("Mechaniczny mur skacze sam, na sygnał z pilota — wykonawca rzutów wolnych ćwiczy przeciw „żywemu” murowi bez ryzyka kontuzji.");
  if (gps) ciek.push("Kamizelki GPS ładują się na stojaku przy ławce — trener przygotowania motorycznego widzi przebiegnięte metry jeszcze w trakcie zajęć.");
  if (opony) ciek.push("Stare opony z warsztatu sponsora służą do skipów i wieloskoków — w niższych ligach to najtańsza siłownia.");
  if (malowarka && sz !== "regionalny") ciek.push("Linie maluje gospodarz obiektu malowarką z wapnem w dniu meczu — po deszczu trzeba poprawiać w przerwie.");
  return { sprzet: o, legenda: leg, ciek };
}

/** Plan ośrodka treningowego klubu. `s` — świat (dla klubu gracza: trwające budowy, data, ukierunkowanie treningu). */
export function planOsrodka(s: Pick<StanGry, "mojKlub" | "sezon"> & Partial<Pick<StanGry, "budowy" | "trening" | "kolejka">> | null, klub: Klub, barwy: [string, string] = ["#c8102e", "#ffffff"]): PlanOsrodka {
  const r = losSiatki("osrodek:" + klub.nazwa);
  const p = klub.poziom, sz = szczebelOsrodka(p), b = poziomBazy(klub), a = Math.max(1, Math.min(5, klub.akademia ?? 1));
  const moj = !!s && s.mojKlub === klub.id;
  const budowa = moj ? (s!.budowy ?? []).find((x) => x.cel.rodzaj === "obiekt" && x.cel.typ === "baza") : undefined;
  const boiska: BoiskoOsrodka[] = [], budynki: BudynekOsrodka[] = [], maszty: [number, number][] = [];
  const legenda: PlanOsrodka["legenda"] = [], ciek: string[] = [];
  let bud: PlanOsrodka["budowa"];
  const miasto = klub.miasto || "";
  const wies = (sz === "wies" && b <= 1) || (sz === "amator" && b === 0); // klub z klasy A–C, który rozbudował bazę, dostaje prawdziwe boiska
  const nazwa = sz === "elita" || b >= 4 ? `Centrum Treningowe ${dopKlubu(klub.nazwa)}` : b >= 2 ? `Ośrodek treningowy ${dopKlubu(klub.nazwa)}` : wies ? `Boisko ${miasto ? wMiejscowosci(miasto) : "gminne"}` : `Boiska przy stadionie ${dopKlubu(klub.nazwa)}`;

  if (wies) {
    // ——— klasa A–C: jedno boisko gminne, kontener albo barak, wiata, bramki z rur ———
    const rodz: Nawierzchnia = b >= 1 ? "naturalna" : "wytarta";
    boiska.push({ id: "g", nazwa: b >= 1 ? "Boisko główne" : "Boisko gminne (wytarte pola bramkowe)", rodzaj: rodz, dl: 96, sz: 58, x: 0, z: 0, swiatla: false, pilkochwyty: r() < 0.6, ogrodzone: r() < 0.5, bramki: r() < 0.5 ? "rury" : "pelne", siatki: r() < 0.55 });
    const kontener = b === 0 && r() < 0.6;
    budynki.push(kontener
      ? { rodzaj: "kontener", nazwa: "Kontener-szatnia (gospodarze i goście na zmianę)", x: -22, z: -42, w: 6, d: 2.5, h: 2.6, pietra: 1 }
      : { rodzaj: "barak", nazwa: "Barak z szatniami i „bufetem”", x: -22, z: -43, w: 14, d: 6, h: 3.2, pietra: 1 });
    budynki.push({ rodzaj: "wiata", nazwa: "Wiata dla kibiców", x: 10, z: -36, w: 18, d: 3, h: 2.6, pietra: 1 });
    budynki.push({ rodzaj: "magazyn", nazwa: "Szopa na kosiarkę i bramki", x: -36, z: -40, w: 4, d: 3, h: 2.4, pietra: 1 });
    if (p <= 7 || r() < 0.4) { boiska.push({ id: "o", nazwa: "Orlik przy szkole (zimą)", rodzaj: "sztuczna", dl: 62, sz: 30, x: 96, z: -6, swiatla: true, pilkochwyty: true, ogrodzone: true, bramki: "juniorskie", siatki: true }); }
    ciek.push(b === 0 ? "Bramki z pomalowanych rur, siatkę zakładają przed meczem i zdejmują po — żeby nikt nie ukradł." : "Boisko kosi społecznie prezes z synem, wapno do linii z gminnego magazynu.");
    if (r() < 0.5) ciek.push("Za płotem pasą się krowy sąsiada — piłka wybita za płot to pięć minut przerwy.");
    legenda.push({ nazwa: boiska[0].nazwa, jest: true }, { nazwa: budynki[0].nazwa, jest: true }, { nazwa: "Orlik w zimie", jest: boiska.length > 1 }, { nazwa: "Boisko ze sztuczną nawierzchnią", jest: false, wymog: "baza poz. 2" });
  } else {
    // ——— od okręgówki wzwyż: siatka boisk wzdłuż alei z budynkami ———
    const glowneRodz: Nawierzchnia = sz === "elita" ? "hybrydowa" : b >= 1 ? "naturalna" : "wytarta";
    boiska.push({ id: "A", nazwa: sz === "elita" ? "Boisko nr 1 — hybryda z podgrzewaniem" : "Główne boisko treningowe", rodzaj: glowneRodz, dl: 105, sz: 68, x: -70, z: -42, swiatla: b >= 2, pilkochwyty: b >= 1, ogrodzone: b >= 1, podgrzewane: sz === "elita", bramki: "pelne", siatki: true, certyfikat: undefined });
    const sztuczne = b >= 2 || sz === "centralny";
    if (sztuczne) boiska.push({ id: "B", nazwa: "Boisko ze sztuczną nawierzchnią", rodzaj: "sztuczna", dl: 105, sz: 68, x: 70, z: -42, swiatla: b >= 3 || p <= 3, pilkochwyty: true, ogrodzone: true, linieMalych: true, bramki: "pelne", siatki: true, certyfikat: p <= 2 ? "FIFA Quality Pro" : "FIFA Quality", hala: b >= 5 });
    if (b >= 4) boiska.push({ id: "C", nazwa: sz === "elita" ? "Boisko nr 3 — trawa naturalna (pierwsza drużyna)" : "Drugie boisko z naturalną trawą", rodzaj: "naturalna", dl: 105, sz: 68, x: -70, z: 44, swiatla: b >= 5, pilkochwyty: true, ogrodzone: true, bramki: "pelne", siatki: true });
    if (a >= 2) boiska.push({ id: "D", nazwa: "Boisko akademii (9-osobowe)", rodzaj: a >= 4 ? "sztuczna" : "naturalna", dl: 68, sz: 50, x: 60, z: 44, swiatla: a >= 4, pilkochwyty: a >= 3, ogrodzone: true, bramki: "juniorskie", siatki: true, akademia: true });
    if (b >= 3) boiska.push({ id: "E", nazwa: "Boisko do małych gier i bramkarzy", rodzaj: "sztuczna", dl: 40, sz: 30, x: 120, z: 44, swiatla: true, pilkochwyty: true, ogrodzone: true, bramki: "male", siatki: true, linieMalych: true });
    if (a >= 5) boiska.push({ id: "F", nazwa: "Orlik akademii", rodzaj: "sztuczna", dl: 62, sz: 30, x: 108, z: 100, swiatla: true, pilkochwyty: true, ogrodzone: true, bramki: "juniorskie", siatki: true, akademia: true });
    if (budowa) { // projekt bazy w toku: kolejny element powstaje na placu budowy
      const nast = [[-70, -42, 112, 76, "modernizacja głównego boiska (drenaż, ogrodzenie)"], [70, -42, 110, 74, "boisko ze sztuczną nawierzchnią"], [0, -18, 20, 26, "siłownia i boisko do małych gier"], [-70, 44, 110, 74, "drugie boisko naturalne i centrum treningowe"], [70, -42, 112, 76, "hala pneumatyczna i odnowa"]] as const;
      const [x, z, w, d, co] = nast[Math.min(4, b)];
      for (const bo of boiska) if (Math.abs(bo.x - x) < 2 && Math.abs(bo.z - z) < 2) bo.wBudowie = true;
      bud = { x, z, w, d, co };
    }
    for (const bo of boiska) if (bo.swiatla && bo.dl >= 60) for (const sx of [-1, 1]) for (const sz2 of [-1, 1]) maszty.push([bo.x + sx * (bo.dl / 2 + 5), bo.z + sz2 * (bo.sz / 2 + 5)]);
    // budynki w alei
    if (b === 0) budynki.push({ rodzaj: "kontener", nazwa: "Kontenery-szatnie", x: 0, z: -60, w: 6, d: 2.5, h: 2.6, pietra: 1 }, { rodzaj: "kontener", nazwa: "Kontener sprzętowy", x: 0, z: -56.6, w: 6, d: 2.5, h: 2.6, pietra: 1 });
    else if (sz === "elita" || b >= 4) budynki.push({ rodzaj: "centrum", nazwa: "Centrum treningowe (szatnie, odnowa, sala odpraw, biura)", x: 0, z: -58, w: 26, d: 14, h: 8, pietra: 2, przeszklony: true, herb: true });
    else if (b >= 2) budynki.push({ rodzaj: "klubowy", nazwa: "Budynek klubowy (szatnie, magazyn, gabinet fizjoterapii)", x: 0, z: -58, w: 18, d: 11, h: 6.6, pietra: 2, herb: true });
    else budynki.push({ rodzaj: "szatnia", nazwa: "Parterowy budynek szatni", x: 0, z: -58, w: 14, d: 9, h: 3.6, pietra: 1 });
    if (b >= 3) budynki.push({ rodzaj: "silownia", nazwa: "Siłownia i sala motoryczna", x: 0, z: -18, w: 16, d: 22, h: 6, pietra: 1, przeszklony: true });
    if (sz === "elita" || b >= 5) budynki.push({ rodzaj: "odnowa", nazwa: "Odnowa biologiczna (basen, krioterapia)", x: 0, z: 6, w: 12, d: 16, h: 5, pietra: 1, przeszklony: true });
    if (a >= 3) budynki.push({ rodzaj: "internat", nazwa: "Internat akademii", x: 0, z: 30, w: 16, d: 12, h: 9, pietra: 3 });
    budynki.push({ rodzaj: "magazyn", nazwa: "Magazyn sprzętu i garaż kosiarek", x: 0, z: -73, w: 10, d: 6, h: 3.4, pietra: 1 });
    if (b >= 1 && p <= 6) budynki.push({ rodzaj: "trybunka", nazwa: "Trybunka dla rodziców i skautów", x: -70, z: -80, w: 30, d: 4, h: 1.8, pietra: 1 });
    if (b >= 3 || p <= 2) budynki.push({ rodzaj: "wieza", nazwa: "Wieża z kamerą do nagrywania treningów", x: -70, z: -84.5, w: 2.4, d: 2.4, h: 9, pietra: 1 });
    // legenda: co jest i co przybędzie
    legenda.push(
      { nazwa: boiska[0].nazwa + (boiska[0].swiatla ? " + oświetlenie" : ""), jest: true },
      { nazwa: "Boisko ze sztuczną nawierzchnią", jest: sztuczne, wymog: "baza poz. 2" },
      { nazwa: "Boisko do małych gier i bramkarzy", jest: b >= 3, wymog: "baza poz. 3" },
      { nazwa: "Siłownia i sala motoryczna", jest: b >= 3, wymog: "baza poz. 3" },
      { nazwa: "Drugie boisko naturalne", jest: b >= 4, wymog: "baza poz. 4" },
      { nazwa: "Centrum treningowe", jest: sz === "elita" || b >= 4, wymog: "baza poz. 4" },
      { nazwa: "Hala pneumatyczna (trening zimą)", jest: b >= 5, wymog: "baza poz. 5" },
      { nazwa: "Boisko akademii", jest: a >= 2, wymog: "akademia poz. 2" },
      { nazwa: "Internat akademii", jest: a >= 3, wymog: "akademia poz. 3" },
      { nazwa: "Orlik akademii", jest: a >= 5, wymog: "akademia poz. 5" },
    );
    if (sz === "elita") ciek.push("Hybryda: naturalna trawa przeszyta sztucznymi włóknami — płyta wytrzymuje kilka treningów dziennie i nie robi się w niej błoto.");
    if (sztuczne) ciek.push(`Sztuczna trawa z certyfikatem ${p <= 2 ? "FIFA Quality Pro" : "FIFA Quality"} — bez niego nie wolno na niej grać meczów o punkty na szczeblu centralnym.`);
    if (b >= 5) ciek.push("Zimą nad sztucznym boiskiem staje balon hali pneumatycznej — trening przy −15°C w krótkim rękawku.");
    if (p <= 2) ciek.push("Treningi zamknięte: na ogrodzeniu zielone osłony, żeby nikt z telefonem nie podglądał stałych fragmentów przed derbami.");
    if (b >= 3) ciek.push("Kamera na wieży nagrywa każdy trening — analityk tnie klipy na odprawę jeszcze tego samego popołudnia.");
  }

  // ——— sprzęt na dzisiejsze zajęcia ———
  const dzienK = (s?.kolejka ?? 0) + (s?.sezon ?? 0) * 7;
  const sesja: Sesja = SESJA_TRENINGU[(moj ? s?.trening : "") ?? ""] ?? SESJE[(Math.floor(r() * 6) + dzienK) % SESJE.length];
  const glowne = boiska[0];
  const limit = sz === "wies" ? 24 : sz === "amator" ? 40 : sz === "regionalny" ? 70 : 110;
  const sprzet = rozstawSprzet(wies && b === 0 && sesja === "stałe fragmenty" ? "rondo i gierki" : sesja, glowne, r, limit, barwy[0]);
  // bramki przenośne odstawione przy linii bocznej + na boisku akademii pachołki
  if (!wies) { const B = boiska.find((x) => x.id === "B") ?? glowne; for (let i = 0; i < (b >= 2 ? 4 : 2); i++) sprzet.push({ rodzaj: "bramkaPrzenosna", x: B.x - 20 + i * 8, z: B.z + B.sz / 2 + 3.5, rot: Math.PI / 2 }); }
  const stale = sprzetSzczebla(sz, p, b, glowne, losSiatki("sprzet:" + klub.nazwa)); sprzet.push(...stale.sprzet); legenda.push(...stale.legenda); ciek.push(...stale.ciek); // osobny los: reszta ośrodka bez zmian w starych karierach
  const D = boiska.find((x) => x.akademia); if (D) for (let i = 0; i < 10; i++) sprzet.push({ rodzaj: "talerzyk", x: D.x - 15 + i * 3, z: D.z + (i % 2 ? 4 : -4), rot: 0, kolor: "#f2d21b" });

  // ——— parking, ogrodzenie, otoczenie ———
  const miejsc = wies ? 8 : 10 + b * 10 + (sz === "elita" ? 40 : 0);
  const zakres = boiska.reduce<[number, number, number, number]>((z, x) => [Math.min(z[0], x.x - x.dl / 2 - 8), Math.min(z[1], x.z - x.sz / 2 - 8), Math.max(z[2], x.x + x.dl / 2 + 8), Math.max(z[3], x.z + x.sz / 2 + 8)], [-30, -70, 30, 40]);
  const parking: PlanOsrodka["parking"] = wies
    ? { x: 24, z: -46, w: 26, d: 12, miejsc, auta: 3 + Math.floor(r() * 5), nawierzchnia: r() < 0.5 ? "trawa" : "szuter" }
    : { x: 30, z: -100, w: Math.min(100, Math.max(30, Math.ceil(miejsc / 2) * 2.6 + 6)), d: 16, miejsc, auta: Math.round(miejsc * (0.45 + r() * 0.35)), nawierzchnia: b >= 3 ? "asfalt" : b >= 1 ? "kostka" : "szuter", bus: b >= 2 || p <= 4 };
  parking.auta = Math.min(parking.auta, 2 * Math.floor((parking.w - 6) / 2.6));
  zakres[1] = Math.min(zakres[1], parking.z - parking.d / 2 - 6);
  for (const bu of budynki) { zakres[0] = Math.min(zakres[0], bu.x - bu.w / 2 - 4); zakres[1] = Math.min(zakres[1], bu.z - bu.d / 2 - 4); zakres[2] = Math.max(zakres[2], bu.x + bu.w / 2 + 4); zakres[3] = Math.max(zakres[3], bu.z + bu.d / 2 + 4); }
  if (!wies && (sz === "elita" || b >= 4)) budynki.push({ rodzaj: "portiernia", nazwa: "Portiernia ze szlabanem", x: 9, z: zakres[1] - 4, w: 4, d: 3, h: 3, pietra: 1 }); // przy bramie wjazdowej (ogrodzenie 10 m za zakresem)
  const ogrodzenie: Ogrodzenie = wies ? (r() < 0.5 ? "siatkaNiska" : "brak") : p <= 2 ? "panele+oslony" : b >= 3 ? "panele" : b >= 1 ? "siatka" : "siatkaNiska";
  const otoczenie: PlanOsrodka["otoczenie"] = wies ? "wies" : p <= 3 ? "miasto" : "miasteczko";
  ciek.push(`Na dziś: ${sesja}.`);
  return {
    nazwa, szczebel: sz, poziomBazy: b, akademia: a, boiska, budynki, sprzet, parking, ogrodzenie, obwod: zakres, maszty, otoczenie,
    drzewa: wies ? 60 : sz === "elita" ? 50 : 70, brama: !wies && b >= 1, flagi: b >= 2 || p <= 3, budowa: bud, sesja, legenda, ciekawostki: ciek,
  };
}
