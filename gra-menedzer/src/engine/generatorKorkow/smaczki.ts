// Smaczki sprzętowe: kontrola obuwia przez sędziego (IFAB Prawo 4), zgubiony but w akcji, zmiana butów w przerwie,
// kontrakty butowe (premia, wymóg, zamalowanie na czarno przy sporze), szczęśliwe buty, buty z debiutu do kolekcji,
// aukcja charytatywna, edycja na derby, junior w butach po bracie, sklep-sponsor, pęcherze po nowych butach.
// Wiadomości do skrzynki klubu gracza (dodajWiadomosc) — rzadko (średnio 1–2 w miesiącu), bez powtórek w krótkim oknie.
import type { StanGry } from "../types";
import { dodajWiadomosc } from "../skrzynka";
import { dopOsoby } from "../odmiana";
import { odmSlowo } from "../losuj";
import { h32, u01, wybierz } from "./kolory";
import { NAZWA_MATERIALU } from "./marki";
import { NAZWA_PODESZWY, type SprzetButow, type ButyNaMecz, type WarunkiMeczuSprzetu } from "./typy";
import { opisSpodu, rejestrujKlubSprzetu, sprzetZRejestru, wariantButa, akcesoriaZawodnika, butyNaMecz } from "./index";

export interface ZdarzenieSprzetu { kod: string; tekst: string; zawodnikId?: string }

/** Kontrola sprzętu przed meczem (IFAB Prawo 4: obowiązkowe obuwie i nagolenniki, zakaz sprzętu niebezpiecznego i biżuterii).
 *  W Ekstraklasie — sędzia techniczny/asystent w tunelu, w ligach okręgowych — sędzia w szatni lub przy wyjściu na boisko. */
export function kontrolaObuwia(druzyna: { id: string; nazwisko: string; buty: SprzetButow; mecz: ButyNaMecz; bizuteria?: string[] }[], poziom: number, klucz: string): ZdarzenieSprzetu[] {
  const out: ZdarzenieSprzetu[] = [];
  const gdzie = poziom <= 2 ? "w tunelu" : poziom <= 4 ? "przed wyjściem z szatni" : "przy linii, zawodnicy podnoszą stopy jak u kowala";
  out.push({ kod: "kontrola", tekst: `Sędzia ${gdzie} sprawdza korki i nagolenniki${poziom >= 5 ? " — kilku zawodników przeciera kołki o trawę" : ""}.` });
  for (const z of druzyna) {
    const x = u01(`${klucz}|kontr|${z.id}`);
    if (z.mecz.podeszwa === "SG" && z.buty.zuzycie.poziom > 0.6 && x < 0.35) out.push({ kod: "ostryWkret", zawodnikId: z.id, tekst: `${z.nazwisko}: sędzia wyczuwa ostrą krawędź startego wkrętu — wymiana kołka kluczem przed wyjściem (sprzęt niebezpieczny).` });
    else if (z.buty.zuzycie.stan === "sklejone" && x < 0.25) out.push({ kod: "tasma", zawodnikId: z.id, tekst: `${z.nazwisko} ma buty sklejone taśmą — sędzia ogląda je dłużej, ale dopuszcza: nic nie wystaje.` });
    if (z.bizuteria?.length && x > 0.82) out.push({ kod: "bizuteria", zawodnikId: z.id, tekst: `${z.nazwisko} musi zdjąć ${({ "obrączka": "obrączkę" } as Record<string, string>)[z.bizuteria[0]] ?? z.bizuteria[0]} — przepisy nie pozwalają nawet zakleić biżuterii taśmą.` });
    if (z.mecz.dopasowanie === "zle" && x < 0.5) out.push({ kod: "zlePodeszwy", zawodnikId: z.id, tekst: `${z.nazwisko} wychodzi w złych butach (${NAZWA_PODESZWY[z.mecz.podeszwa]}) — kierownik szuka zapasowej pary w torbie.` });
  }
  return out;
}

/** Zgubiony but w akcji (IFAB 4: zawodnik może grać do najbliższej przerwy w grze; gol zdobyty w tym czasie jest ważny). */
export function zgubionyBut(nazwisko: string, klucz: string): string {
  return wybierz([
    `${nazwisko} gubi but w walce o piłkę — gra w samej skarpecie, aż piłka wyjdzie z gry.`,
    `Zsunął się but ${nazwisko}! Kończy akcję w skarpecie — przepisy na to pozwalają do najbliższej przerwy w grze.`,
    `${nazwisko} zostaje bez buta po starciu, ale dogrywa akcję do końca. But zakłada dopiero, gdy piłka wyjdzie na aut.`,
  ], klucz);
}

/** Zmiana butów w przerwie (deszcz: FG → SG; „śliska murawa”). */
export function zmianaWPrzerwie(nazwisko: string, z: ButyNaMecz, klucz: string): string | null {
  if (!z.drugaPara) return null;
  return wybierz([`W przerwie ${nazwisko} zmienia lane korki na wkręty — murawa po deszczu zrobiła się śliska.`, `${nazwisko} wychodzi na drugą połowę w innych butach: wkręty zamiast lanych.`, `Kitman podaje ${nazwisko} drugą parę — wkręty na mokrą trawę.`], klucz);
}

/** Opis sprzętu do karty zawodnika (sekcja „Sprzęt”). */
export function opisSprzetu(b: SprzetButow): { wiersze: [string, string][]; smaczki: string[] } {
  const k = b.kontrakt, w: [string, string][] = [
    ["Buty", b.model], ["Krój", `${wariantButa(b).opis}, ${NAZWA_MATERIALU[b.material]}`], ["Podeszwa", opisSpodu(b, b.szafka[0] ?? "FG")], ["Kolorystyka", b.kolorystyka.nazwa],
    ["Pary w szafce", b.szafka.map((p) => NAZWA_PODESZWY[p]).join(", ")], ["Stan", `${b.zuzycie.opis} (${b.zuzycie.mecze ? `ok. ${b.zuzycie.mecze} ${odmSlowo(b.zuzycie.mecze, "mecz", "mecze", "meczów")}` : "jeszcze bez meczu"})`],
    ["Cena katalogowa", `${b.cena} zł`], ["Umowa", k.opis],
  ];
  if (b.personalizacja) w.push(["Personalizacja", `${b.personalizacja.tekst} (${b.personalizacja.miejsce === "pieta" ? "haft na pięcie" : b.personalizacja.miejsce === "jezyk" ? "na języku buta" : "na boku"})`]);
  const s: string[] = [];
  if (b.szczesliwe) s.push("Przesądny: gra w „szczęśliwych butach” i nie odda ich, dopóki się nie rozpadną.");
  if (b.poBracie) s.push("Gra w butach po starszym bracie — o numer za duże, z watą w nosku.");
  if (b.zawszeWkrety) s.push("Zawsze wkręty, nawet na suchej murawie — „lepiej trzymają przy zwrotach”.");
  if (k.spor) s.push("Spór z producentem: buty innej marki zamalowane czarnym markerem, logo zaklejone.");
  if (b.kolorystyka.edycja === "sygnowana") s.push("Edycja sygnowana jego nazwiskiem — sprzedawana w sklepach w krótkiej serii.");
  if (k.rodzaj === "sklepLokalny") s.push(`Buty od lokalnego sponsora: ${k.sklep}.`);
  return { wiersze: w, smaczki: s };
}

type Wpis = { kod: string; tekst: string; wazna?: boolean };
/** Wiadomości sprzętowe dnia dla klubu gracza (najwyżej jedna; ~5% dni). Deterministyczne z daty. */
export function wiadomosciSprzetu(s: StanGry, data: Date): Wpis | null {
  const k = s.kluby[s.mojKlub]; if (!k?.zawodnicy?.length) return null;
  const dz = Math.floor(data.getTime() / 86400000), klucz = `${s.mojKlub}|${dz}`;
  if (u01(klucz + "|wiad") > 0.05) return null;
  rejestrujKlubSprzetu(s as never, s.mojKlub, data);
  const ids = k.zawodnicy.filter((id) => s.zawodnicy[id]);
  if (!ids.length) return null;
  const z = s.zawodnicy[ids[h32(klucz + "|kto") % ids.length]], nz = `${z.imie} ${z.nazwisko}`;
  const b = sprzetZRejestru({ id: z.id, dna: z.dna, wiek: z.wiek, poziom: k.poziom, umiej: z.umiej, imie: z.imie, nazwisko: z.nazwisko, kraj: z.kraj, poz: z.poz }, { sezon: s.sezon, data });
  const ms = data.getMonth(), m = b.marka.nazwa;
  const kandydaci: Wpis[] = [];
  if (b.kontrakt.rodzaj !== "brak" && b.kontrakt.marka && b.kontrakt.od === s.sezon && ms >= 6 && ms <= 8) kandydaci.push({ kod: "kontrakt", tekst: `👟 ${nz} podpisał umowę sprzętową z marką ${m} (do ${b.kontrakt.do}/${String((b.kontrakt.do + 1) % 100).padStart(2, "0")}). ${b.kontrakt.premia ? "W umowie jest też premia gotówkowa." : "W umowie są pary butów na cały sezon."}` });
  if (b.kontrakt.spor) kandydaci.push({ kod: "spor", tekst: `👟 ${nz} gra w butach zamalowanych na czarno — trwa spór z producentem o warunki przedłużenia umowy.` });
  if (b.zuzycie.stan === "nowe" && u01(klucz + "|pech") < 0.5) kandydaci.push({ kod: "pecherze", tekst: `🩹 ${nz} rozchodzi nowe ${b.model} — fizjoterapeuta zakleja pęcherze na piętach plastrami.` });
  if (b.szczesliwe) kandydaci.push({ kod: "szczesliwe", tekst: `👟 ${nz} wciąż w swoich „szczęśliwych butach” — kierownik drużyny skleja je taśmą przed każdym meczem.` });
  if (b.poBracie) kandydaci.push({ kod: "brat", tekst: `👟 ${nz} gra w butach po starszym bracie. Trener mówi, że „kiedyś dostanie własne, jak strzeli pięć goli”.` });
  if (b.kontrakt.rodzaj === "sklepLokalny") kandydaci.push({ kod: "sklep", tekst: `🏪 ${b.kontrakt.sklep}: nowe buty dla ${dopOsoby(z)} — w zamian baner przy boisku i zdjęcie do lokalnej gazety.` });
  if (ms === 0) kandydaci.push({ kod: "aukcja", tekst: `❤️ ${nz} przekazał podpisane buty meczowe na aukcję charytatywną — licytacja przekroczyła ${Math.round(3 + u01(klucz) * (k.poziom <= 2 ? 40 : 6))} tys. zł.` });
  if (b.kontrakt.rodzaj.startsWith("sprzetowy") && b.od.pakiet > 0 && u01(klucz + "|pak") < 0.4) kandydaci.push({ kod: "pakiet", tekst: `📦 W szatni nowe pudełka: ${m} przysłał zawodnikom kolekcję „${b.kolorystyka.nazwa.replace(/^kolekcja „|”$/g, "")}”.` });
  if ((z.meczeKariera ?? 0) === 1 && z.wiek <= 21) kandydaci.push({ kod: "debiut", tekst: `🏆 Rodzice ${dopOsoby(z)} zachowają buty z jego debiutu — trafią do gabloty obok pierwszej koszulki meczowej.` });
  // pamięć: bez powtórki tej samej sprawy tego zawodnika w ostatnich wiadomościach skrzynki
  const ostatnie = (s.wiadomosci ?? []).slice(0, 60).map((x) => x.tekst);
  const wolne = kandydaci.filter((c) => !ostatnie.some((x) => x === c.tekst || (x.includes(z.nazwisko) && x.slice(0, 2) === c.tekst.slice(0, 2))));
  if (!wolne.length) return null;
  return wolne[h32(klucz + "|wyb") % wolne.length];
}

/** Hak dnia (dzien.ts): wiadomość sprzętowa do skrzynki. */
export function dzienSprzetu(s: StanGry, data: Date): void {
  const w = wiadomosciSprzetu(s, data);
  if (w) dodajWiadomosc(s, w.tekst, w.wazna);
}

/** Zdarzenia przedmeczowe dla drużyny (kontrola + druga para przy deszczu + edycja derby). */
export function przedmeczSprzetu(s: StanGry, klubId: string, w: WarunkiMeczuSprzetu, klucz: string, derby = false): ZdarzenieSprzetu[] {
  const k = s.kluby[klubId]; if (!k) return [];
  rejestrujKlubSprzetu(s as never, klubId);
  const lista = (k.zawodnicy ?? []).map((id) => s.zawodnicy[id]).filter(Boolean).slice(0, 18).map((z) => {
    const os = { id: z.id, dna: z.dna, wiek: z.wiek, poziom: k.poziom, umiej: z.umiej, imie: z.imie, nazwisko: z.nazwisko, kraj: z.kraj, poz: z.poz };
    const b = sprzetZRejestru(os, { derby, barwy: k.barwyWlasne }); return { id: z.id, nazwisko: z.nazwisko, buty: b, mecz: butyNaMecz(b, w), bizuteria: akcesoriaZawodnika(os, { sezon: s.sezon }).bizuteria };
  });
  const out = kontrolaObuwia(lista, k.poziom, klucz);
  for (const z of lista) { const t = zmianaWPrzerwie(z.nazwisko, z.mecz, klucz + z.id); if (t) { out.push({ kod: "drugaPara", zawodnikId: z.id, tekst: `${z.nazwisko} ma w torbie drugą parę — wkręty na wypadek deszczu.` }); break; } }
  if (derby) { const d = lista.find((z) => z.buty.kolorystyka.edycja === "derby"); if (d) out.push({ kod: "derby", zawodnikId: d.id, tekst: `${d.nazwisko} wychodzi na derby w butach w barwach klubu — specjalna para od producenta.` }); }
  return out;
}
