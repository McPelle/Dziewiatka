// Kto transmituje mecz i kto komentuje — zależnie od szczebla. Wszystkie stacje i kanały są WYMYŚLONE (albo opisowe:
// „stream klubowy X”, „profil klubu X”). Komentatorzy są generowani deterministycznie z ziarna (stacja + sezon + mecz),
// więc ta sama stacja ma stałą ekipę w sezonie, a pary zmieniają się między meczami.
import { haszDna, losDna } from "../dna";
import { imiennikRealnej } from "../osobyGenerowane/bariera";
import { dopKlubu } from "../odmiana";
import { szczebelPoziomu } from "../obsadaSedziowska";
import { zpnSciezki } from "../zpn";
import { IMIONA, NAZWISKA } from "../../data/nazwy";
import type { StanGry } from "../types";
import type { CharakterE, CharakterS, Ekipa, Glos, Medium } from "./typy";

export const STACJE_TV = ["Murawa Sport", "Kanał Stadion", "TV Narożnik"];
const SLOWA_RADIA = ["Sygnał", "Przystań", "Zakątek", "Dolina", "Zagajnik", "Echo", "Wiatrak", "Most"]; // tylko wymyślone (bez nazw prawdziwych stacji)

const POW_S: Record<CharakterS, string[]> = {
  emocjonalny: ["Trzymajcie mnie!", "Ludzie kochani, co tu się dzieje!", "No nie wierzę własnym oczom!", "Serce mi zaraz wyskoczy!"],
  rzeczowy: ["Liczby nie kłamią.", "Fakty są takie, a nie inne.", "Sucha statystyka, ale wymowna.", "Zapiszmy to w notesie."],
  poeta: ["Futbol pisze najlepsze scenariusze.", "Piłka ma swoją duszę.", "To jest poezja w korkach.", "Na takie chwile czeka się całą jesień."],
  gawedziarz: ["Jak mawiał stary kierownik: piłka jest okrągła, a bramki są dwie.", "Pamiętam taki mecz, dawno temu…", "Jedna anegdota, szybciutko.", "Ech, piękne czasy wracają."],
};
const POW_E: Record<CharakterE, string[]> = {
  taktyk: ["Wszystko zaczyna się od ustawienia.", "Proszę spojrzeć na odległości między liniami.", "Tu nie ma przypadku, to jest schemat.", "Kluczem jest druga piłka."],
  zrzeda: ["Za moich czasów to było nie do pomyślenia.", "Ja tego nie kupuję.", "Dzisiejsza piłka, panie redaktorze…", "Trener by mnie za to zdjął w przerwie."],
  luzak: ["Spokojnie, jeszcze nic się nie stało.", "Kawa stygnie, a tu się dzieje.", "Ja to lubię, takie granie.", "Byle do przodu!"],
  byly_napastnik: ["Napastnik żyje z goli i z niczego więcej.", "W polu karnym nie ma czasu na myślenie.", "Pierwszy dotyk — to wszystko.", "Trzeba być tam, gdzie spadnie piłka."],
  byly_bramkarz: ["Bramkarz to najsamotniejsza pozycja na boisku.", "Ja zawsze patrzę najpierw na ustawienie bramkarza.", "Przy słupku stoi się z głową, nie z nogami.", "Rękawice nie bronią same."],
};
const ROLE_E: Record<CharakterE, string[]> = {
  taktyk: ["trener z licencją UEFA A", "analityk i były asystent trenera", "trener, wykładowca szkoły trenerów"],
  zrzeda: ["były obrońca, dziś ekspert", "weteran ligowych boisk", "były kapitan, dziś felietonista"],
  luzak: ["były pomocnik, dziś ekspert", "były skrzydłowy i dusza towarzystwa", "były zawodnik, dziś trener młodzieży"],
  byly_napastnik: ["były napastnik, król strzelców sprzed lat", "były snajper ligowy", "były napastnik, dziś skaut"],
  byly_bramkarz: ["były bramkarz, dziś trener bramkarzy", "legenda między słupkami", "były golkiper, dziś ekspert"],
};

function osoba(r: () => number): { imie: string; nazwisko: string } {
  let im = IMIONA[Math.floor(r() * IMIONA.length)];
  const nz = NAZWISKA[Math.floor(r() * NAZWISKA.length)];
  for (let p = 0; p < 12 && imiennikRealnej(im, nz); p++) im = IMIONA[Math.floor(r() * IMIONA.length)]; // nie imiennik prawdziwej osoby
  return { imie: im, nazwisko: nz };
}

/** Szczebel → medium (deterministycznie, dla okręgówki zależnie od klubu gospodarza). */
export function mediumMeczu(s: StanGry, domId: string, goscId: string): Medium {
  const p = Math.min(s.kluby[domId]?.poziom ?? 9, s.kluby[goscId]?.poziom ?? 9);
  const sz = szczebelPoziomu(s, p);
  switch (sz) {
    case "ekstraklasa": return "tv";
    case "1liga": return "region";
    case "2liga": case "3liga": return "stream";
    case "4liga": case "5liga": return "radio";
    case "okregowa": return haszDna(`okr:${domId}`) % 3 === 0 ? "tekst" : "radio";
    case "A": return "tekst";
    default: return "kibic";
  }
}

export function ekipaMeczu(s: StanGry, domId: string, goscId: string, ziarno: number, wymuszona?: { medium: Medium; stacja: string; format: string }): Ekipa {
  const medium = wymuszona?.medium ?? mediumMeczu(s, domId, goscId);
  const kd = s.kluby[domId];
  const woj = kd.woj ?? (kd.poziom >= 4 ? zpnSciezki(s.sciezka).woj ?? "" : ""); // ligi centralne bez zapisanego województwa — pasmo ogólne
  const Woj = woj ? woj.split("-").map((w) => w[0].toUpperCase() + w.slice(1)).join("-") : "Regionalne";
  // ekipa stacji stała w sezonie: ziarno stacji + numer pary z ziarna meczu
  let stacja: string, format: string, nasz: string | null = null;
  switch (medium) {
    case "tv": stacja = STACJE_TV[haszDna(`tv:${s.sezon}`) % STACJE_TV.length]; format = "transmisja na żywo"; break;
    case "region": stacja = `Pasmo ${Woj}`; format = "regionalna telewizja, transmisja na żywo"; break;
    case "stream": stacja = `stream klubowy ${dopKlubu(kd.nazwa)}`; format = "transmisja internetowa"; nasz = domId; break;
    case "radio": stacja = `Radio ${SLOWA_RADIA[haszDna(`radio:${kd.miasto}`) % SLOWA_RADIA.length]} ${kd.miasto}`; format = "relacja radiowa na żywo"; break;
    case "tekst": stacja = `profil klubu ${kd.nazwa}`; format = "relacja tekstowa minuta po minucie"; nasz = domId; break;
    default: stacja = `live z telefonu spod barierki (${kd.miasto})`; format = "nagranie kibica"; nasz = domId;
  }
  if (wymuszona) { stacja = wymuszona.stacja; format = wymuszona.format; nasz = /^stream klubowy/.test(stacja) ? domId : null; } // puchar: stacja rundy
  const rs = losDna(haszDna(`${stacja}:${s.sezon}:s:${ziarno % (medium === "tv" ? 4 : 2)}`));
  const re = losDna(haszDna(`${stacja}:${s.sezon}:e:${(ziarno >>> 3) % (medium === "tv" ? 4 : 2)}`));
  const chS = (["emocjonalny", "rzeczowy", "poeta", "gawedziarz"] as CharakterS[])[Math.floor(rs() * 4)];
  const chE = (["taktyk", "zrzeda", "luzak", "byly_napastnik", "byly_bramkarz"] as CharakterE[])[Math.floor(re() * 5)];
  const os = osoba(rs), oe = osoba(re);
  const rolaS = medium === "tv" || medium === "region" ? "sprawozdawca" : medium === "stream" ? "spiker i rzecznik klubu" : medium === "radio" ? "redaktor sportowy" : medium === "tekst" ? "admin profilu" : "kibic z telefonem";
  const rolaE = medium === "tekst" ? "komentarze kibiców pod relacją" : medium === "kibic" ? "szwagier obok na ławce" : medium === "radio" ? `gość w studiu — ${ROLE_E[chE][Math.floor(re() * 3)]}` : medium === "stream" ? `wychowanek klubu, ${ROLE_E[chE][Math.floor(re() * 3)]}` : ROLE_E[chE][Math.floor(re() * 3)];
  const s1: Glos = { ...os, rola: rolaS, charakter: chS, powiedzonko: POW_S[chS][Math.floor(rs() * POW_S[chS].length)] };
  const e1: Glos = { ...oe, rola: rolaE, charakter: chE, powiedzonko: POW_E[chE][Math.floor(re() * POW_E[chE].length)] };
  if (medium === "kibic") e1.imie = ["Mirek", "Zbyszek", "Heniek", "Darek", "Waldek", "Rysiek"][Math.floor(re() * 6)];
  return { medium, stacja, format, s: s1, e: e1, nasz };
}

/** Podpis głosu do wyświetlenia w relacji. */
export function podpisGlosu(ek: Ekipa, kto: "s" | "e"): string {
  const g = kto === "s" ? ek.s : ek.e;
  if (ek.medium === "tekst") return kto === "s" ? "📱 Admin" : "💬 Komentarze";
  if (ek.medium === "kibic") return kto === "s" ? `📹 ${g.imie}` : `🧢 Szwagier ${g.imie}`;
  return `${kto === "s" ? "🎙" : "🎧"} ${g.nazwisko}`;
}

/** Grafika stacji na obraz meczu (logo „w rogu” + belka rozgrywek): stała dla stacji (kolory z ziarna nazwy), z nazwą rundy pucharu. */
export interface GrafikaStacji { skrot: string; stacja: string; tlo: string; akcent: string; belka?: string; live: boolean }
const PALETA_TV: [string, string][] = [["#0d2a5c", "#ffd200"], ["#7a0d16", "#ffffff"], ["#0f3d2a", "#9cff57"], ["#1b1b1b", "#ff7a00"], ["#2b0f4d", "#25d0ff"]];
export function grafikaStacji(ek: Pick<Ekipa, "medium" | "stacja" | "format">, rozgrywki?: string): GrafikaStacji | null {
  if (ek.medium === "tekst" || ek.medium === "radio") return null; // relacja tekstowa / radio — bez obrazu stacji
  const [tlo, akcent] = PALETA_TV[haszDna(`grafika:${ek.stacja}`) % PALETA_TV.length];
  const czyste = ek.stacja.replace(/^(stream klubowy|profil klubu|live z telefonu.*)\s*/i, "").trim();
  const skrot = ek.medium === "kibic" ? "📹 LIVE" : ek.medium === "stream" && /^stream klubowy/i.test(ek.stacja) ? `${czyste.split(/\s+/).map((w) => w[0]).join("").slice(0, 4).toUpperCase()} TV` : ek.stacja.split(/\s+/).map((w) => (w.length <= 3 ? w : w[0])).join("").toUpperCase().slice(0, 5);
  const belka = rozgrywki ? rozgrywki.replace(/^STS Puchar Polski — /, "STS PUCHAR POLSKI · ").replace(/^Puchar Polski \(ZPN\) — /, "PUCHAR POLSKI ZPN · ").toUpperCase() : undefined;
  return { skrot, stacja: ek.stacja, tlo, akcent, belka, live: true };
}
