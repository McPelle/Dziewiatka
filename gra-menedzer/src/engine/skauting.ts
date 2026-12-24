import { LIMIT_JUNIOROW } from "./juniorzy";
// Rozbudowany scouting talentów — serce pracy skauta. Wysyłanie w regiony świata,
// odkrywanie ukrytych, młodych, bezklubowych talentów; ściąganie zgodne z przepisami FIFA/PZPN.
import { ostatniKlub, zapiszTransfer } from "./rejestrTransferow";
import { mglaRaportu } from "./trudnosc/haki";
import { blokadaZgloszenia } from "./kadryLimity/zgloszenie";
import { wycenaTransferowa } from "./rynekTransferowy/wycena";
import { dopiszDodatek, pasujeZlecenie } from "./skautingZlecenia/filtry";
import { los, losInt, szansa, wybierz, odm } from "./losuj";
import { generujKariere, KADRA, kontraktTyp, nowyZawodnik, pensjaDla, przejscieDoKlubu , nadajNumerNowemu } from "./swiat";
import { rozwinAtrybuty } from "./atrybuty";
import { poziomSztabu } from "./sztab";
import { NARODOWOSCI, narodowoscKraju } from "../data/narodowosci";
import { IMIONA, NAZWISKA } from "../data/nazwy";
import type { StanGry, Zawodnik } from "./types";
import { profilujTalent } from "./generatorTalentow";

import { ETYKIETA_POZ, KAT_POZ, POZ_WAGI } from "../data/pozycje";
import { DEF_UM, mocneSlabe, um } from "./umiejetnosci";
import { dzisiaj } from "./urazy";
import { koniecUmowy, zakresUmiej } from "./swiat";
import { wojKlubu } from "./regiony";
import { liczbaSieci, najlepszyWolny, poMisjiSkauta, poziomSkautaSieci, premiaKontaktow, siecSkautow, skautMisji } from "./poprawkiGracza/siecSkautow";
import type { FiltrSkauta, MisjaSkauta, PozycjaSzczegolowa, RaportSkauta } from "./types";
import { imieINazwisko } from "./odmiana";
import { bezImiennika } from "./osobyGenerowane/realne";

/** Regiony skautingu: nazwa → lista krajów (undefined dla Polski). „Moje województwo" = sieć lokalnych skautów (C4). */
export const REGIONY_SKAUT = ["Moje województwo", "Polska", "Europa Zachodnia", "Europa Środk.-Wsch.", "Ameryka Płd.", "Afryka"] as const;
export type RegionSkaut = (typeof REGIONY_SKAUT)[number];

const KRAJE_REGIONU: Record<RegionSkaut, string[] | null> = {
  "Moje województwo": null,
  "Polska": null,
  "Europa Zachodnia": ["Hiszpania", "Portugalia", "Francja", "Niemcy", "Szwecja"],
  "Europa Środk.-Wsch.": ["Ukraina", "Czechy", "Słowacja", "Chorwacja", "Serbia", "Litwa"],
  "Ameryka Płd.": ["Brazylia", "Argentyna"],
  "Afryka": ["Nigeria", "Senegal"],
};

/** Koszt wyjazdu skautingowego (dalej = drożej), skalowany poziomem klubu. */
export function kosztMisji(s: StanGry, region: RegionSkaut): number {
  const baza = region === "Moje województwo" ? 0.45 : region === "Polska" ? 1 : region.startsWith("Europa") ? 2.2 : 4;
  const poziomKlubu = s.kluby[s.mojKlub].poziom;
  const mn = poziomKlubu <= 1 ? 40 : poziomKlubu <= 3 ? 14 : poziomKlubu <= 5 ? 4 : 1.2;
  return Math.max(500, Math.round((baza * mn * 1000) / 100) * 100);
}

/** Czas misji w kolejkach (stare misje / przybliżenie). */
function czasMisji(region: RegionSkaut): number {
  return region === "Moje województwo" ? 1 : region === "Polska" ? 2 : region.startsWith("Europa") ? 3 : 4;
}
/** Realny czas misji w DNIACH: zasięg (województwo — dojazdy na mecze w okolicy; Polska — kilka województw; zagranica —
 *  wyjazd, turnieje młodzieżowe), poziom skauta (lepszy szybciej trafia na właściwych ludzi), cel (zawodnicy z klubów =
 *  obejrzenie kilku meczów ligowych) i specjalizacja. Zwraca też liczbę obejrzanych meczów (dokładność raportu). */
export function planMisji(s: StanGry, region: RegionSkaut, f?: FiltrSkauta): { dni: number; mecze: number } {
  const lvl = poziomSztabu(s, "skaut") || 1;
  const [a, b] = region === "Moje województwo" ? [5, 9] : region === "Polska" ? [12, 20] : region.startsWith("Europa") ? [16, 26] : [24, 38];
  let dni = (a + b) / 2 * (1.18 - lvl * 0.06);
  if (f?.cel === "kluby") dni += region === "Moje województwo" ? 4 : 7; // trzeba zobaczyć kilka meczów (weekendy)
  const sp = s.kluby[s.mojKlub]?.sztab?.skaut?.specjalizacja;
  if ((sp === "region" && region === "Moje województwo") || (sp === "zagranica" && !["Moje województwo", "Polska"].includes(region))) dni *= 0.85;
  dni = Math.max(3, Math.round(dni));
  // obejrzane mecze z BAZOWEGO czasu misji (2.1.22): lepszy/wyspecjalizowany skaut wraca szybciej, ale ogląda tyle samo
  // meczów (sprawniej organizuje wyjazdy) — nigdy mniej niż słabszy (wcześniej liczone ze skróconych dni)
  const mecze = Math.max(1, Math.round(dniBazoweMisji(region, f) / (region === "Moje województwo" ? 3 : region === "Polska" ? 4 : 5)));
  return { dni, mecze };
}
/** Czy misja się skończyła (dni wg kalendarza; stare misje — kolejki). */
function misjaGotowa(s: StanGry, m: { kolejkiDo: number; dzienDo?: number }): boolean {
  return m.dzienDo != null ? dzis(s) >= m.dzienDo : s.kolejka >= m.kolejkiDo;
}
const dzis = (s: StanGry) => dzisiaj(s);
/** Ile dni do powrotu skauta (UI). */
export function dniDoPowrotu(s: StanGry, m: MisjaSkauta): number { return m.dzienDo != null ? Math.max(0, m.dzienDo - dzis(s)) : Math.max(0, m.kolejkiDo - s.kolejka) * 7; }

/** Pula miast z województwa klubu gracza (kluby regionalnych szczebli V liga→klasa B + własne miasto). */
function miastaRegionu(s: StanGry): string[] {
  const pula: string[] = [];
  const moj = s.kluby[s.mojKlub];
  if (moj?.miasto) pula.push(moj.miasto);
  for (const liga of s.ligi) { if (liga.poziom < 5) continue; for (const id of liga.kluby) { const m = s.kluby[id]?.miasto; if (m) pula.push(m); } }
  return pula;
}

/** Wysyła skauta w region (wymaga zatrudnionego skauta). */
export function wyslijSkauta(s: StanGry, region: RegionSkaut): string | null {
  const lvl = poziomSztabu(s, "skaut");
  if (!lvl) return "Najpierw zatrudnij skauta w sztabie szkoleniowym.";
  if (s.skauting) return `Skaut jest już na misji (${s.skauting.region}).`;
  const koszt = kosztMisji(s, region);
  const moj = s.kluby[s.mojKlub];
  if (moj.kasa < koszt) return `Brakuje ${koszt.toLocaleString("pl")} zł na wyjazd skautingowy.`;
  moj.kasa -= koszt;
  s.skauting = { region, kolejkiDo: s.kolejka + czasMisji(region), dzienDo: dzis(s) + planMisji(s, region).dni };
  return null;
}

/** „Odmłodzenie” atrybutów do wieku: −2,2 OVR za każdy rok poniżej 17 (młodszy = surowszy). */
const odmlodzenie = (wiek: number) => -Math.max(0, 17 - wiek) * 2.2;

/** Generuje jeden ukryty talent z regionu (bezklubowy, młody, wysoki potencjał). `wiekCel` (misja z filtrem): widełki
 *  wieku — wiek jest docelowy PRZED dopasowaniem atrybutów, więc OVR i potencjał odpowiadają wiekowi (2.1.22). */
function talent(s: StanGry, region: RegionSkaut, lvl: number, wiekCel?: { od: number; do: number }): Zawodnik {
  const poz = wybierz(KADRA);
  const z = nowyZawodnik(s, losInt(4, 6), poz, { mlody: true }); // surowy młodzik
  // narodowość wg regionu (nadpisuje wygenerowaną)
  const kraje = KRAJE_REGIONU[region];
  if (!kraje) { z.kraj = undefined; Object.assign(z, bezImiennika(wybierz(IMIONA), wybierz(NAZWISKA), () => wybierz(IMIONA), () => wybierz(NAZWISKA))); }
  else { const nk = wybierz(kraje); const n = NARODOWOSCI.find((x) => x.kraj === nk)!; z.kraj = n.kraj; Object.assign(z, bezImiennika(wybierz(n.imiona), wybierz(n.nazwiska), () => wybierz(n.imiona), () => wybierz(n.nazwiska))); } // nie imiennik prawdziwej osoby
  // Skauting regionalny (C4): lokalny chłopak z miasta w województwie klubu — zawsze Polak, z „pochodzeniem".
  if (region === "Moje województwo") { const pula = miastaRegionu(s); if (pula.length) z.pochodzenie = wybierz(pula); }
  // wiek: wielu bardzo młodych (wypatrzeni od 10 r.ż.) + nastolatkowie; lokalni raczej nastolatkowie
  let wiek = region === "Moje województwo" ? losInt(15, 18) : szansa(0.35) ? losInt(10, 14) : losInt(15, 18);
  if (wiekCel) wiek = Math.max(Math.max(10, wiekCel.od), Math.min(wiekCel.do, wiek)); // widełki filtra misji
  if (odmlodzenie(wiek) < 0) rozwinAtrybuty(z, odmlodzenie(wiek)); // młodszy = surowszy overall
  z.wiek = wiek;
  // potencjał talentu — wysoki sufit, rośnie z poziomem skauta
  z.potencjal = Math.min(94, Math.max(z.potencjal, Math.round(z.umiej + los(14, 26) + lvl * 2)));
  z.klubId = null; z.kontraktTyp = "amator"; z.pensja = 0; z.kariera = []; z.numer = 0;
  z.kontuzja = 0; z.zawieszenie = 0;
  if (!kraje) profilujTalent(s, z, region === "Moje województwo" ? s.kluby[s.mojKlub] : undefined, "skaut"); // generatorTalentow: miejscowość, szkółka/UKS, profil rozwoju
  return z;
}

/** Jeśli misja dobiegła końca — generuje odkrycia (wołane co kolejkę). Stara pojedyncza misja (`s.skauting`) jest
 *  przenoszona przez `misje()` do listy, więc wszystko (raporty, „odkrycie życia”) dzieje się w `zakonczMisjeFiltr`. */
export function zakonczMisjeJesliCzas(s: StanGry): void {
  zakonczMisjeFiltr(s);
}

/** Bazowy czas misji w dniach — środek widełek regionu (+ mecze ligowe dla celu „kluby”), BEZ skrócenia za poziom skauta
 *  i specjalizację. Z niego liczą się obejrzane mecze i szansa „odkrycia życia” (czas pracy w terenie). */
function dniBazoweMisji(region: RegionSkaut, f?: FiltrSkauta): number {
  const [a, b] = region === "Moje województwo" ? [5, 9] : region === "Polska" ? [12, 20] : region.startsWith("Europa") ? [16, 26] : [24, 38];
  return (a + b) / 2 + (f?.cel === "kluby" ? (region === "Moje województwo" ? 4 : 7) : 0);
}

/** „Odkrycie życia” (MODEL GRY, 2.1.22): ~1 na sezon na kraj przy skaucie poziomu 5 pracującym w nim cały sezon,
 *  proporcjonalnie mniej przy słabszym (× lvl/5), 0 bez skauta. Szansa na misję = lvl/5 × dni bazowe / DNI_SEZONU_SKAUTA;
 *  lepszy skaut wraca szybciej (×(1,18 − 0,06·lvl)), więc w ciągłej pracy wychodzi ≈ 1,1 (lvl 5) … 0,18 (lvl 1) na sezon.
 *  Limit: najwyżej jedno odkrycie życia na kraj talentu na sezon (`s.perelkiSkauta`). */
export const DNI_SEZONU_SKAUTA = 300;
export function szansaOdkryciaZycia(lvl: number, dniBazowe: number): number {
  return lvl > 0 ? Math.min(1, (Math.min(5, lvl) / 5) * dniBazowe / DNI_SEZONU_SKAUTA) : 0;
}

/** Dojrzewanie obserwowanych talentów co sezon (starzeją się i rozwijają). */
export function dojrzewanieTalentow(s: StanGry): void {
  const lista = (s.odkryci ?? []).filter((id) => s.zawodnicy[id] && !s.zawodnicy[id].klubId); // podpisani starzeją się już w pętli sezonu
  for (const id of lista) {
    const z = s.zawodnicy[id];
    if (!z) continue;
    if (!s.wiekUr) z.wiek++; // engine/urodziny: po migracji wiek rośnie w dniu urodzin
    rozwinAtrybuty(z, z.wiek <= 19 ? los(2, 5) : los(0, 2));
  }
  // usuń z watchlisty za starych (>23) lub znikniętych
  s.odkryci = lista.filter((id) => s.zawodnicy[id] && s.zawodnicy[id].wiek <= 23);
}

/** Minimalny wiek podpisania wg przepisów (FIFA art. 19 + PZPN): Polak 15, obcokrajowiec z UE 16, spoza UE 18. */
export function wiekMinimalny(z: Zawodnik): number {
  if (!z.kraj) return 15;
  return narodowoscKraju(z.kraj)?.ue ? 16 : 18;
}

/** Ściąga odkryty talent do akademii/kadry — tylko jeśli wiek zgodny z przepisami. */
export function sciagnijTalent(s: StanGry, id: string): string | null {
  const z = s.zawodnicy[id];
  const moj = s.kluby[s.mojKlub];
  if (!z || !(s.odkryci ?? []).includes(id)) return "Ten talent nie jest już dostępny.";
  const doAkademii = z.wiek <= 19; // U-19 (rocznikowo do 19 lat) — miejsce w akademii, nie w kadrze pierwszego zespołu
  const ileJun = (moj.juniorzy ?? []).filter((id) => s.zawodnicy[id]).length;
  if (doAkademii && ileJun >= LIMIT_JUNIOROW) return `Akademia jest pełna (${ileJun}/${LIMIT_JUNIOROW}) — zwolnij lub promuj juniora, żeby zrobić miejsce.`;
  if (!doAkademii) { const bl = blokadaZgloszenia(s, moj.id, z); if (bl) return `Ma już ${odm(z.wiek, "rok", "lata", "lat")} — nie może trafić do akademii (U-19), a do pierwszego zespołu go nie zgłosisz. ${bl}`; } // kadryLimity
  const minW = !z.kraj || z.kraj === "Polska" ? 0 : wiekMinimalny(z); // Polak — rejestracja amatorska w akademii w każdym wieku (kontrakt zawodowy od 15 lat)
  if (z.wiek < minW) {
    const powod = !z.kraj ? "przepisy PZPN (pierwszy kontrakt od 15 lat)" : narodowoscKraju(z.kraj)?.ue ? "(UE: od 16 lat)" : "(spoza UE: od 18 lat)";
    return `${imieINazwisko(z)} ma dopiero ${z.wiek} lat — ${powod}. Na razie go obserwujecie; podpiszecie, gdy dorośnie.`;
  }
  z.klubId = moj.id;
  z.kontraktTyp = doAkademii ? "amator" : moj.poziom <= 3 ? "polprofesjonalny" : "amator";
  z.kontraktDo = koniecUmowy(s, 3, z.wiek); // SIL-005
  z.pensja = doAkademii ? 0 : Math.round(pensjaDla(z.umiej, moj.poziom, s) * 0.5);
  if (doAkademii) moj.juniorzy = [...(moj.juniorzy ?? []), z.id]; else moj.zawodnicy.push(z.id);
  { const skad = ostatniKlub(z); z.kariera = generujKariere(s, z, moj.nazwa); zapiszTransfer(s, z, skad, moj.nazwa, "skauting"); }
  przejscieDoKlubu(s, z, moj.nazwa);
  if (!doAkademii) nadajNumerNowemu(s, moj, z);
  s.odkryci = (s.odkryci ?? []).filter((x) => x !== id);
  s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: `🌟 ${imieINazwisko(z)} (${z.wiek} l., ${z.poz}, pot. ${Math.floor(z.potencjal)}) ${doAkademii ? "dołącza do akademii" : "dołącza do kadry pierwszego zespołu"}!` });
  return null;
}

// ═══════════════════════ SIEĆ SKAUTÓW (rozbudowa) ═══════════════════════
// Misje z filtrem: cel (talenty / zawodnicy z klubów / wolni), dokładna pozycja BR→DN, wiek, min. OVR i potencjał,
// szczebel lig, wygasający kontrakt, noga, limit ceny. Wynik = RAPORTY z przedziałem oceny (dokładność rośnie z
// poziomem skauta, jego specjalizacją i liczbą obserwacji), mocnymi/słabymi stronami, rekomendacją A–D względem
// Twojej kadry i statusem prawnym (FIFA art. 19, ekwiwalent PZPN, wygasający kontrakt — art. 18 ust. 3 RSTP).

export const POZYCJE_SKAUT: PozycjaSzczegolowa[] = ["BR", "LO", "SO", "PO", "LWA", "PWA", "DP", "SP", "LP", "PP", "OP", "LS", "PS", "NAP", "DN"];
export const SPECJALIZACJE_SKAUTA = ["młodzież", "seniorzy", "bramkarze", "zagranica", "region"] as const;
export const FILTR_DOMYSLNY: FiltrSkauta = { cel: "talenty", pozycja: "dowolna", wiekOd: 15, wiekDo: 19, minOvr: 0, minPot: 0, szczebel: "wszystkie", kontrakt: "dowolny", noga: "dowolna", maxCena: 0 };

/** Ile misji naraz może prowadzić sieć skautów (główny skaut + jego ludzie). */
export function limitMisji(s: StanGry): number { return limitMisjiGlownego(s) + liczbaSieci(s); } // + każdy skaut sieci (poprawkiGracza/siecSkautow) — jedna misja
/** Misje prowadzone przez głównego skauta sztabu i jego ludzi (wg poziomu). */
export function limitMisjiGlownego(s: StanGry): number { const l = poziomSztabu(s, "skaut"); return l <= 0 ? 0 : l <= 2 ? 1 : l <= 4 ? 2 : 3; }

/** Migracja starej pojedynczej misji do listy. */
function misje(s: StanGry): MisjaSkauta[] {
  s.misjeSkautow ??= [];
  if (s.skauting) { s.misjeSkautow.push({ id: `m${s.licznikId++}`, region: s.skauting.region, kolejkiDo: s.skauting.kolejkiDo, ...(s.skauting.dzienDo != null ? { dzienDo: s.skauting.dzienDo } : {}), filtr: { ...FILTR_DOMYSLNY }, koszt: 0 }); s.skauting = undefined; }
  // stare zapisy: kolejki → dni (7 dni na kolejkę od dziś)
  for (const m of s.misjeSkautow) if (m.dzienDo == null) { m.dzienDo = dzis(s) + Math.max(0, m.kolejkiDo - s.kolejka) * 7; m.mecze ??= Math.max(1, m.kolejkiDo - s.kolejka); }
  return s.misjeSkautow;
}
export const aktywneMisje = (s: StanGry) => misje(s);

/** Koszt misji z filtrem: cel „kluby" (oglądanie meczów ligowych) i wąski filtr wieku = drożej; dokładna pozycja nic nie kosztuje. */
export function kosztMisjiFiltr(s: StanGry, region: RegionSkaut, f: FiltrSkauta): number {
  const b = kosztMisji(s, region);
  const mn = f.cel === "kluby" ? 1.35 : f.cel === "wolni" ? 0.8 : 1;
  return Math.max(400, Math.round((b * mn) / 100) * 100);
}
/** Czas misji: zawodnicy z klubów wymagają obejrzenia kilku meczów (+1 kolejka). */
export function czasMisjiFiltr(region: RegionSkaut, f: FiltrSkauta): number { return czasMisji(region) + (f.cel === "kluby" ? 1 : 0); }

/** Wysłanie misji z filtrem. */
export function wyslijMisje(s: StanGry, region: RegionSkaut, f: FiltrSkauta, skautId?: string): string | null {
  const lvl = poziomSztabu(s, "skaut");
  if (!lvl && !siecSkautow(s).length) return "Najpierw zatrudnij skauta w sztabie szkoleniowym (albo skauta sieci).";
  if (s.koniecSezonu) return "Sezon się skończył — misje skautów wyślesz po starcie nowego sezonu (okres przygotowawczy też się liczy).";
  const lista = misje(s);
  if (lista.length >= limitMisji(s)) return `Wszyscy skauci są w terenie (${lista.length}/${limitMisji(s)}). Lepszy skaut = większa sieć (lvl 3: 2 misje, lvl 5: 3) — albo zatrudnij skautów sieci.`;
  // kto jedzie: wskazany skaut sieci, główny skaut (jeśli ma wolne „ręce”), inaczej najlepszy wolny skaut sieci
  let wykonawca: string | undefined;
  if (skautId) { if ((s.misjeSkautow ?? []).some((m) => m.skautId === skautId)) return "Ten skaut jest już w terenie."; if (!siecSkautow(s).some((x) => x.id === skautId)) return "Nie ma takiego skauta w sieci."; wykonawca = skautId; }
  else if (lista.filter((m) => !m.skautId).length >= limitMisjiGlownego(s)) { const w = najlepszyWolny(s, region, f); if (!w) return "Wszyscy skauci są w terenie."; wykonawca = w.id; }
  if (f.cel === "kluby" && region !== "Moje województwo" && region !== "Polska") return "Zawodników z klubów obserwujesz w polskich ligach (Moje województwo / Polska). Za granicę wysyłaj po talenty lub wolnych.";
  if (f.wiekOd > f.wiekDo) return "Wiek „od” nie może być większy niż „do”.";
  const koszt = kosztMisjiFiltr(s, region, f);
  const moj = s.kluby[s.mojKlub];
  if (moj.kasa < koszt) return `Brakuje ${koszt.toLocaleString("pl")} zł na misję.`;
  moj.kasa -= koszt;
  const nK = s.ligi[(s.kluby[s.mojKlub]?.poziom ?? 1) - 1]?.terminarz.length ?? 30;
  const pl = planMisji(s, region, f);
  lista.push({ id: `m${(s.licznikId++).toString(36)}`, region, kolejkiDo: Math.min(nK - 1, s.kolejka + czasMisjiFiltr(region, f)), dzienDo: dzis(s) + pl.dni, mecze: pl.mecze, filtr: { ...f, ...(f.pozycje ? { pozycje: [...f.pozycje] } : {}) }, koszt, ...(wykonawca ? { skautId: wykonawca } : {}) });
  return null;
}
export function odwolajMisje(s: StanGry, id: string) { s.misjeSkautow = misje(s).filter((m) => m.id !== id); }

/** Bonus specjalizacji skauta do dokładności/liczby znalezisk. */
function bonusSpecjalizacji(s: StanGry, m: MisjaSkauta): number {
  const sp = s.kluby[s.mojKlub]?.sztab?.skaut?.specjalizacja;
  if (!sp) return 0;
  const f = m.filtr;
  if (sp === "młodzież" && f.wiekDo <= 21) return 1;
  if (sp === "seniorzy" && f.wiekOd >= 21) return 1;
  if (sp === "bramkarze" && f.pozycja === "BR") return 1.5;
  if (sp === "zagranica" && !["Moje województwo", "Polska"].includes(m.region)) return 1;
  if (sp === "region" && m.region === "Moje województwo") return 1;
  return 0;
}

/** Czy zawodnik pasuje do filtra (bez celu/regionu). */
function pasuje(s: StanGry, z: Zawodnik, f: FiltrSkauta): boolean {
  if (z.wiek < f.wiekOd || z.wiek > f.wiekDo) return false;
  if (f.pozycje?.length) { if (!f.pozycje.some((p) => z.pozS === p || (z.pozycjeDodatkowe ?? []).includes(p))) return false; } // kilka pozycji szczegółowych (np. ŚO + LO)
  else if (f.pozycja !== "dowolna" && z.pozS !== f.pozycja && !(z.pozycjeDodatkowe ?? []).includes(f.pozycja)) return false;
  if (f.noga !== "dowolna" && z.noga && z.noga !== f.noga && z.noga !== "obie") return false;
  if (z.umiej < f.minOvr || z.potencjal < f.minPot) return false; // dokładnie w wybranych widełkach
  if ((f.maxOvr ?? 0) > 0 && z.umiej > f.maxOvr!) return false;
  if ((f.maxPot ?? 0) > 0 && z.potencjal > f.maxPot!) return false;
  if (f.maxCena > 0 && wycenaTransferowa(s, z) > f.maxCena * 1.1) return false;
  if (f.kontrakt === "wygasajacy" && z.klubId && (z.kontraktDo ?? 0) > s.sezon) return false;
  if ((f.status && f.status !== "dowolny") || f.kraj || f.minDopasowanie) return pasujeZlecenie(s, z, f); // skautingZlecenia (#1157 B)
  return true;
}

/** Generuje zawodnika pasującego do filtra (talent / wolny) z regionu. */
function generujPasujacego(s: StanGry, region: RegionSkaut, m: MisjaSkauta, lvl: number): Zawodnik {
  const f = m.filtr;
  const pozS: PozycjaSzczegolowa = f.pozycje?.length ? wybierz(f.pozycje) : f.pozycja !== "dowolna" ? f.pozycja : wybierz(POZYCJE_SKAUT);
  const kat = KAT_POZ[pozS];
  const moj = s.kluby[s.mojKlub];
  let z: Zawodnik;
  if (f.cel === "talenty") {
    // 2.1.22: wiek z widełek filtra idzie do talent() — atrybuty i potencjał liczą się już dla wieku docelowego (wcześniej
    // wiek przycinano PO „odmłodzeniu”: 15-latek z atrybutami 10-latka); zamiana kategorii pozycji też odmładza do tego wieku
    z = talent(s, region, lvl, { od: f.wiekOd, do: f.wiekDo });
    if (z.poz !== kat) { const nz = nowyZawodnik(s, losInt(4, 6), kat, { mlody: true }); Object.assign(nz, { imie: z.imie, nazwisko: z.nazwisko, kraj: z.kraj, pochodzenie: z.pochodzenie, wiek: z.wiek, klubId: null, kontraktTyp: "amator", pensja: 0, kariera: [], numer: 0, kontuzja: 0, zawieszenie: 0 }); delete s.zawodnicy[z.id]; z = nz; if (odmlodzenie(z.wiek) < 0) rozwinAtrybuty(z, odmlodzenie(z.wiek)); z.potencjal = Math.min(94, Math.round(z.umiej + los(14, 26) + lvl * 2)); }
  } else {
    // wolny zawodnik (bez kontraktu): poziom wokół szczebla klubu
    const pz = Math.max(1, Math.min(9, moj.poziom + (szansa(0.3) ? -1 : szansa(0.3) ? 1 : 0)));
    z = nowyZawodnik(s, pz, kat, { wiek: losInt(Math.max(17, f.wiekOd), Math.max(Math.max(17, f.wiekOd), Math.min(36, f.wiekDo))) });
    const kraje = KRAJE_REGIONU[region];
    if (kraje) { const nk = wybierz(kraje); const n = NARODOWOSCI.find((x) => x.kraj === nk)!; z.kraj = n.kraj; z.imie = wybierz(n.imiona); z.nazwisko = wybierz(n.nazwiska); }
    z.klubId = null; z.kontraktTyp = "amator"; z.pensja = 0; z.numer = 0;
    if (!s.wolni.includes(z.id)) s.wolni.push(z.id);
  }
  z.pozS = pozS;
  if (f.kraj && f.kraj !== "Polska" && z.kraj !== f.kraj) { const n = NARODOWOSCI.find((x) => x.kraj === f.kraj); if (n) { z.kraj = n.kraj; z.imie = wybierz(n.imiona); z.nazwisko = wybierz(n.nazwiska); } } // zlecenie: wybrany kraj
  if (f.noga !== "dowolna") z.noga = f.noga;
  // dostosuj do minimalnych progów (skaut szukał właśnie takich)
  // dostosuj do widełek filtra — zawodnik MUSI się w nich mieścić (skaut szukał właśnie takich)
  const maxO = (f.maxOvr ?? 0) > 0 ? f.maxOvr! : 99, maxP = (f.maxPot ?? 0) > 0 ? f.maxPot! : 95;
  const celO = Math.min(maxO, Math.max(f.minOvr, Math.min(maxO, z.umiej))) + (f.minOvr > z.umiej ? los(0, Math.max(0, Math.min(4, maxO - f.minOvr))) : 0);
  // najpierw potencjał (sufit rozwoju) w widełkach i nie niższy niż docelowy OVR, potem obecne umiejętności
  const potLo = Math.max(f.minPot, Math.ceil(celO)), potHi = Math.max(potLo, maxP);
  if (z.potencjal < potLo || z.potencjal > potHi) z.potencjal = Math.min(potHi, potLo + losInt(0, Math.max(0, Math.min(8, potHi - potLo))));
  for (let i = 0; i < 20 && z.umiej < celO - 0.5; i++) rozwinAtrybuty(z, Math.max(0.5, celO - z.umiej));
  for (let i = 0; i < 20 && z.umiej > maxO + 0.5; i++) rozwinAtrybuty(z, -Math.max(0.5, z.umiej - maxO));
  z.potencjal = Math.max(z.potencjal, Math.ceil(z.umiej));
  return z;
}

/** Raport skauta: przedział oceny (dokładność = poziom skauta + specjalizacja + obserwacje). */
export function sporzadzRaport(s: StanGry, z: Zawodnik, lvl: number, bonus = 0, obs = 1): RaportSkauta {
  const w = mglaRaportu(s, Math.max(0, Math.round(9 - lvl * 1.3 - bonus * 1.5 - (obs - 1) * 2))); // engine/trudnosc (#1159): mgła wiedzy skautów wg poziomu
  const wp = Math.max(1, Math.round(w * 1.4 + (z.wiek <= 17 ? 3 : z.wiek <= 20 ? 1 : 0)));
  const off = () => los(-w / 2, w / 2); // skaut może się mylić także co do środka przedziału
  const o = z.umiej + off(), p = z.potencjal + off();
  const kl = (x: number) => Math.max(1, Math.min(99, Math.round(x)));
  const mocne: string[] = [], slabe: string[] = [];
  { // umiejętności szczegółowe (lepszy skaut = więcej konkretów)
    const ms = mocneSlabe(z, lvl >= 4 ? 3 : 2);
    for (const k of ms.mocne) if (um(z, k) >= z.umiej + 3) mocne.push(DEF_UM[k].nazwa.toLowerCase());
    for (const k of ms.slabe) if (um(z, k) <= z.umiej - 5) slabe.push(DEF_UM[k].nazwa.toLowerCase());
    if (lvl >= 3) { const sl = um(z, "slabN"); if (sl >= 4) mocne.push(`obunożny (słabsza noga ${Math.round(sl)}/5)`); else if (sl <= 1) slabe.push("gra praktycznie jedną nogą"); }
  }
  for (const c of z.cechy ?? []) { if (["snajper", "lider", "mur", "szybki", "egzekutor", "bigmecz", "talent"].includes(c)) mocne.push(`cecha: ${c}`); if (["nerwowy", "kontuzjogenny"].includes(c) && lvl >= 3) slabe.push(`cecha: ${c}`); }
  // porównanie z kadrą na tej samej pozycji (kategorii)
  const moj = s.kluby[s.mojKlub];
  const naPoz = moj.zawodnicy.map((id) => s.zawodnicy[id]).filter((x) => x && x.poz === z.poz).sort((x, y) => y.umiej - x.umiej);
  const lider = naPoz[0]?.umiej ?? 0, drugi = naPoz[1]?.umiej ?? 0;
  const [lo, hi] = zakresUmiej(moj.poziom);
  const sred = (kl(o - w) + kl(o + w)) / 2, potS = (kl(p - wp) + kl(p + wp)) / 2;
  const ocena: RaportSkauta["ocena"] = sred >= lider + 3 || (potS >= hi + 10 && z.wiek <= 19) ? "A" : sred >= drugi || (potS >= hi + 4 && z.wiek <= 21) ? "B" : sred >= lo ? "C" : "D";
  const uwagi: string[] = [];
  if (z.klubId && z.klubId !== s.mojKlub) {
    const k = s.kluby[z.klubId];
    uwagi.push(`${k?.nazwa ?? "klub"} (${k?.poziom ?? "?"}. szczebel) · kontrakt do ${z.kontraktDo ?? "?"}${z.kontraktTyp === "amator" ? " (amator — bez kwoty odstępnego)" : ""}`);
    if (k && k.poziom < moj.poziom - 1) uwagi.push(`Mało realny: gra ${moj.poziom - k.poziom} szczeble wyżej — zejdzie niżej tylko za wyraźnie lepsze warunki.`);
    if ((z.kontraktDo ?? 0) <= s.sezon) uwagi.push("Kontrakt wygasa po sezonie — umowa wstępna możliwa (w ostatnich 6 miesiącach umowy).");
  } else uwagi.push("Bez przynależności klubowej — można podpisać także poza oknem (wolny zawodnik, rejestracja w Extranecie PZPN).");
  const minW = wiekMinimalny(z);
  if (z.wiek < minW) uwagi.push(`Za młody na kontrakt: ${minW} lat (${!z.kraj ? "PZPN" : "przepisy FIFA"}). Można obserwować i trenować w akademii.`);
  else if (z.wiek < 18) uwagi.push("Niepełnoletni — umowa maks. 3 lata, zgoda rodziców/opiekunów.");
  if (z.wiek <= 23 && z.kariera?.length) uwagi.push("U-23: przy podpisie ekwiwalent za wyszkolenie dla poprzedniego klubu (uchwała PZPN).");
  if (z.kraj && z.kraj !== "Polska" && !narodowoscKraju(z.kraj)?.ue) uwagi.push("Spoza UE — wymagane zezwolenie na pracę i certyfikat ITC (transfer międzynarodowy).");
  else if (z.kraj && z.kraj !== "Polska") uwagi.push("Z UE — certyfikat ITC z federacji macierzystej (transfer międzynarodowy).");
  if ((z.kontuzja ?? 0) > 0) uwagi.push(`Aktualnie kontuzjowany (${z.kontuzja} kol.).`);
  if (z.wiek <= 21 && z.potencjal >= hi + 8 && szansa(0.45)) { const kon = Object.values(s.kluby).filter((k) => k.poziom < moj.poziom && k.poziom <= 3 && !k.pozaLiga); if (kon.length) uwagi.push(`👀 Na trybunach widziano też skautów ${wybierz(kon).nazwa} — trzeba działać szybko.`); }
  if ((z.urazy ?? 0) >= 3) uwagi.push(`🩺 Historia urazów (${z.urazy}) — przed podpisem warto zlecić szczegółowe badania.`);
  if (z.cechy?.includes("profesjonalista")) uwagi.push("💼 Opinia trenerów: profesjonalista, sam zostaje po treningach.");
  return {
    zId: z.id, sezon: s.sezon, kolejka: s.kolejka, obs,
    ovrMin: kl(o - w), ovrMax: kl(o + w), potMin: kl(Math.max(o, p - wp)), potMax: kl(Math.max(o + w, p + wp)),
    ocena, mocne, slabe, uwagi,
    cena: z.klubId ? Math.round(wycenaTransferowa(s, z) / 1000) * 1000 : 0, // rynekTransferowy/wycena
    pensja: pensjaDla(z.umiej, moj.poziom, s),
  };
}

/** Ponowna obserwacja (zawęża przedział). Koszt: 1/3 misji regionalnej. */
export function obserwujPonownie(s: StanGry, zId: string): string | null {
  const r = s.raportySkauta?.[zId]; const z = s.zawodnicy[zId];
  const lvl = poziomSztabu(s, "skaut");
  if (!lvl) return "Potrzebny skaut w sztabie.";
  if (!r || !z) return "Brak raportu.";
  if (r.kolejka === s.kolejka && r.sezon === s.sezon) return "Skaut już go dziś oglądał — kolejna obserwacja po następnym meczu.";
  const koszt = Math.max(200, Math.round(kosztMisji(s, "Moje województwo") / 3 / 100) * 100);
  const moj = s.kluby[s.mojKlub]; if (moj.kasa < koszt) return `Brakuje ${koszt} zł.`;
  moj.kasa -= koszt;
  s.raportySkauta![zId] = sporzadzRaport(s, z, lvl, 0, r.obs + 1);
  return null;
}

/** Przedział z raportu w widełkach filtra: skaut może się mylić o kilka punktów, ale środek oceny nie wypada poza wybrane progi. */
function dopasujDoFiltra(r: RaportSkauta, f: FiltrSkauta): RaportSkauta {
  const przesun = (lo: number, hi: number, min: number, max: number): [number, number] => {
    let c = (lo + hi) / 2; const pol = (hi - lo) / 2;
    if (min > 0 && c < min) c = min + Math.min(2, pol / 2);
    if (max > 0 && c > max) c = max - Math.min(2, pol / 2);
    let a = Math.round(c - pol), b = Math.round(c + pol);
    if (min > 0) a = Math.max(a, min - 3); if (max > 0) b = Math.min(b, max + 3);
    return [Math.max(1, a), Math.min(99, Math.max(a, b))];
  };
  const [o1, o2] = przesun(r.ovrMin, r.ovrMax, f.minOvr, f.maxOvr ?? 0);
  const [p1, p2] = przesun(r.potMin, r.potMax, f.minPot, f.maxPot ?? 0);
  return { ...r, ovrMin: o1, ovrMax: o2, potMin: Math.max(p1, o1), potMax: Math.max(p2, o2) };
}

/** Zakończenie misji z filtrem — tworzy raporty. Wołane co kolejkę (z zakonczMisjeJesliCzas). */
function zakonczMisjeFiltr(s: StanGry): void {
  const lista = misje(s);
  const lvlGl = poziomSztabu(s, "skaut") || 1;
  for (const m of [...lista]) {
    if (!misjaGotowa(s, m)) continue;
    s.misjeSkautow = (s.misjeSkautow ?? []).filter((x) => x.id !== m.id);
    const region = m.region as RegionSkaut;
    const sk = skautMisji(s, m); // skaut sieci (poprawkiGracza) — własny poziom, region, specjalizacja i kontakty
    const lvl = sk ? poziomSkautaSieci(sk, region, m.filtr) : lvlGl;
    const bonus = sk ? 0 : bonusSpecjalizacji(s, m);
    const ile = 2 + Math.round(lvl * 0.9 + bonus) + (region === "Moje województwo" ? 1 : 0) + (sk ? premiaKontaktow(sk) : 0);
    if (sk) poMisjiSkauta(s, sk);
    const znalezieni: Zawodnik[] = [];
    const f = m.filtr;
    if (f.cel === "kluby") {
      const moj = s.kluby[s.mojKlub]; const mojWoj = wojKlubu(moj);
      const ok = (k: (typeof s.kluby)[string]) => k.id !== s.mojKlub && !k.pozaLiga && !k.rezerwaDla &&
        (f.szczebel === "wszystkie" ? Math.abs(k.poziom - moj.poziom) <= 2 : f.szczebel === "moj" ? k.poziom === moj.poziom : f.szczebel === "wyzej" ? k.poziom < moj.poziom && k.poziom >= moj.poziom - 2 : k.poziom > moj.poziom && k.poziom <= moj.poziom + 2) &&
        (region !== "Moje województwo" || (k.poziom >= 4 && wojKlubu(k) === mojWoj) || k.miasto === moj.miasto);
      const pula = Object.values(s.kluby).filter(ok).flatMap((k) => k.zawodnicy).map((id) => s.zawodnicy[id]).filter((z) => z && pasuje(s, z, f));
      // skaut ocenia „na oko" — lepszy skaut częściej trafia w najlepszych
      pula.sort((a, b) => (b.umiej + (f.wiekDo <= 21 ? b.potencjal - b.umiej : 0) + los(-12 + lvl * 2, 12 - lvl * 2)) - (a.umiej + (f.wiekDo <= 21 ? a.potencjal - a.umiej : 0) + los(-12 + lvl * 2, 12 - lvl * 2)));
      znalezieni.push(...pula.slice(0, ile));
    } else {
      if (f.cel === "wolni") znalezieni.push(...s.wolni.map((id) => s.zawodnicy[id]).filter((z) => z && pasuje(s, z, f) && !z.test).slice(0, Math.ceil(ile / 2)));
      while (znalezieni.length < ile) { const z = generujPasujacego(s, region, m, lvl); znalezieni.push(z); if (f.cel === "talenty") { s.odkryci ??= []; if (!s.odkryci.includes(z.id)) s.odkryci.push(z.id); } }
    }
    // „Odkrycie życia” (poprawka 2.1.22 — wcześniej martwy kod w zakonczMisjeJesliCzas): najlepszy z nowych talentów dostaje
    // +4–8 potencjału (w widełkach filtra, maks. 99), raport już z podbitym potencjałem. Poziom: skaut sieci albo etat (0 = brak).
    if (f.cel === "talenty" && znalezieni.length) {
      const lvlP = sk ? lvl : poziomSztabu(s, "skaut");
      if (szansa(szansaOdkryciaZycia(lvlP, dniBazoweMisji(region, f)))) {
        const gem = [...znalezieni].sort((a, b) => b.potencjal - a.potencjal)[0];
        const kraj = gem.kraj ?? "Polska", sufit = Math.min(99, (f.maxPot ?? 0) > 0 ? f.maxPot! : 99);
        s.perelkiSkauta ??= {};
        if (s.perelkiSkauta[kraj] !== s.sezon && gem.potencjal < sufit) {
          s.perelkiSkauta[kraj] = s.sezon;
          gem.potencjal = Math.min(sufit, Math.round(gem.potencjal) + losInt(4, 8));
          s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: `💎 Odkrycie życia! ${region === "Moje województwo" ? "Lokalny skaut wypatrzył wyjątkowy talent z regionu" : `Skaut wypatrzył wyjątkowy talent (${region})`}: ${imieINazwisko(gem)} (${gem.wiek} l., ${gem.poz}, pot. ${Math.floor(gem.potencjal)}). Zakontraktuj, zanim zrobią to inni.` });
        }
      }
    }
    s.raportySkauta ??= {};
    for (const z of znalezieni) { const r = dopasujDoFiltra(sporzadzRaport(s, z, lvl, bonus, Math.min(4, Math.max(1, Math.round((m.mecze ?? 1) / 2)))), f); dopiszDodatek(s, z, r, lvl, m.mecze ?? 1); s.raportySkauta[z.id] = r; } // więcej obejrzanych meczów = węższy przedział; dodatek: skautingZlecenia
    const najl = [...znalezieni].sort((a, b) => b.potencjal - a.potencjal)[0];
    const opis = `${f.pozycje?.length ? f.pozycje.map((p) => ETYKIETA_POZ[p]).join(", ") : f.pozycja === "dowolna" ? "wszystkie pozycje" : ETYKIETA_POZ[f.pozycja]}, ${f.wiekOd}–${f.wiekDo} l.`;
    s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: znalezieni.length
      ? `🔎 Raport ${sk ? `skauta ${imieINazwisko(sk)}` : "skauta"} (${region}, ${f.cel === "kluby" ? "zawodnicy z klubów" : f.cel === "wolni" ? "wolni zawodnicy" : "talenty"}: ${opis}) — ${znalezieni.length} nazwisk. Najciekawszy: ${imieINazwisko(najl)}. Sztab → Skauting → Raporty.`
      : `🔎 Skaut wrócił z „${region}” (${opis}) — nikt nie spełnił kryteriów. Poluzuj filtr (wiek, OVR, cena).` });
  }
  przytnijTalenty(s);
  // limit raportów: 60 najnowszych
  const r = s.raportySkauta ?? {};
  const ids = Object.keys(r);
  if (ids.length > 60) for (const id of ids.sort((a, b) => (r[a].sezon * 100 + r[a].kolejka) - (r[b].sezon * 100 + r[b].kolejka)).slice(0, ids.length - 60)) delete r[id];
  for (const id of Object.keys(r)) if (!s.zawodnicy[id]) delete r[id];
}
export function usunRaport(s: StanGry, zId: string) { if (s.raportySkauta) delete s.raportySkauta[zId]; }

/** Analiza najbliższego rywala (skaut + analityk): ustawienie, groźni zawodnicy, forma. Daje bonus taktyczny w tym meczu. */
export function analizaRywala(s: StanGry): string | null {
  const lvlS = poziomSztabu(s, "skaut"), lvlA = poziomSztabu(s, "analityk");
  if (!lvlS && !lvlA) return "Potrzebny skaut albo analityk w sztabie.";
  const moj = s.kluby[s.mojKlub];
  const liga = s.ligi.find((l) => l.kluby.includes(s.mojKlub));
  const para = liga?.terminarz[s.kolejka]?.find(([a, b]) => a === s.mojKlub || b === s.mojKlub);
  if (!para) return "Brak najbliższego meczu ligowego.";
  const rId = para[0] === s.mojKlub ? para[1] : para[0];
  if (s.raportRywala?.klubId === rId && s.raportRywala.kolejka === s.kolejka && s.raportRywala.sezon === s.sezon) return "Raport o tym rywalu już jest.";
  const koszt = Math.max(150, Math.round(kosztMisji(s, "Moje województwo") / 4 / 50) * 50);
  if (moj.kasa < koszt) return `Brakuje ${koszt} zł na wyjazd na mecz rywala.`;
  moj.kasa -= koszt;
  const r = s.kluby[rId];
  const kadra = r.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean).sort((a, b) => b.umiej - a.umiej);
  const tekst: string[] = [`📋 ${r.nazwa}: siła ~${Math.round(kadra.slice(0, 11).reduce((a, z) => a + z.umiej, 0) / Math.max(1, Math.min(11, kadra.length)))} OVR (Twoja: ~${Math.round(moj.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean).sort((a, b) => b.umiej - a.umiej).slice(0, 11).reduce((a, z) => a + z.umiej, 0) / 11)}).`];
  const grozni = kadra.filter((z) => z.poz === "NAP" || z.poz === "POM").slice(0, 2);
  if (grozni.length) tekst.push(`⚠️ Najgroźniejsi: ${grozni.map((z) => `${imieINazwisko(z)} (${z.pozS ?? z.poz}, ${odm(z.gole, "gol", "gole", "goli")})`).join(", ")}.`);
  const br = kadra.find((z) => z.poz === "BR"); if (br && lvlS + lvlA >= 3) tekst.push(`🧤 Bramkarz: ${imieINazwisko(br)} — ${br.umiej >= (kadra[5]?.umiej ?? 0) ? "pewny punkt" : "słabszy punkt, strzelać z dystansu"}.`);
  const kontuz = kadra.filter((z) => z.kontuzja > 0 || z.zawieszenie > 0).slice(0, 3);
  if (kontuz.length) tekst.push(`🚑 Nie zagrają: ${kontuz.map((z) => `${z.imie} ${z.nazwisko}`).join(", ")}.`);
  const seria = r.seria ?? 0; tekst.push(seria > 1 ? `📈 W formie (${odm(seria, "wygrana", "wygrane", "wygranych")} z rzędu).` : seria < -1 ? `📉 Bez formy (${odm(-seria, "porażka", "porażki", "porażek")} z rzędu).` : "➖ Forma w normie.");
  tekst.push(`🎯 Przewaga taktyczna w tym meczu: +${(1 + (lvlS + lvlA) * 0.4).toFixed(1).replace(".", ",")}% skuteczności.`);
  s.raportRywala = { klubId: rId, sezon: s.sezon, kolejka: s.kolejka, tekst };
  return null;
}
/** Mnożnik z raportu o rywalu (mecz bieżącej kolejki). */
export function bonusRaportuRywala(s: StanGry, klubId: string, rywalId: string): number {
  const r = s.raportRywala;
  if (klubId !== s.mojKlub || !r || r.klubId !== rywalId || r.sezon !== s.sezon || r.kolejka !== s.kolejka) return 1;
  return 1 + (1 + (poziomSztabu(s, "skaut") + poziomSztabu(s, "analityk")) * 0.4) / 100;
}

/** Nowy sezon: misje w terenie kończą się na starcie (licznik kolejek wraca do zera), lista talentów i raporty są przycinane. */
export function skautingNowySezon(s: StanGry): void {
  for (const m of s.misjeSkautow ?? []) { m.kolejkiDo = 0; m.dzienDo = undefined; }
  przytnijTalenty(s);
}
/** Lista talentów maks. 30; starszych niż 23 lata i niepodpisanych usuwamy z gry (nie są w puli wolnych, nie mają raportu). */
export function przytnijTalenty(s: StanGry): void {
  const r = s.raportySkauta ?? {};
  const usun = (id: string) => { const z = s.zawodnicy[id]; if (z && !z.klubId && !s.wolni.includes(id) && !r[id]) delete s.zawodnicy[id]; };
  s.odkryci = (s.odkryci ?? []).filter((id) => { const z = s.zawodnicy[id]; if (!z || z.klubId) return false; if (z.wiek > 23) { usun(id); return false; } return true; });
  if (s.odkryci.length > 30) { s.odkryci.sort((a, b) => (s.zawodnicy[b]?.potencjal ?? 0) - (s.zawodnicy[a]?.potencjal ?? 0)); for (const id of s.odkryci.slice(30)) usun(id); s.odkryci = s.odkryci.slice(0, 30); }
}
