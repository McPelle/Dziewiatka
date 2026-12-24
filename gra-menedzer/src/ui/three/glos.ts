// Polski głos (wbudowana synteza mowy przeglądarki/telefonu). Każda postać mówi głosem swojej płci:
// zawodnicy, komentator, spiker, dziennikarze — męski; dziennikarki — damski; trener — wg imienia.
// Gra wykrywa wszystkie polskie głosy w urządzeniu (na iPhonie można dograć więcej: Ustawienia → Dostępność →
// Treść mówiona → Głosy → Polski) i przydziela je postaciom na stałe; dodatkowo każda postać ma własną
// wysokość i tempo mowy, więc nawet przy 1–2 głosach brzmi wiele różnych osób. Brak męskiego głosu →
// męski ton uzyskany z dostępnego głosu przez wyraźne obniżenie wysokości.
//
// NOWY SILNIK (src/ui/glosy/, README tam): gdy gracz pobrał „Głosy gry” (Więcej → Głosy), mow() mówi neuronowymi
// polskimi głosami (Piper/VITS w Web Workerze) przez GENERATOR GŁOSÓW — każda osoba ma własny, stały głos z DNA
// (płeć, wiek, wysokość, barwa/formanty, tempo, chrypka, oddech, nosowość, akcent regionalny), rola nadaje charakter
// (komentator, spiker z pogłosem stadionu, dziennikarz, chór kibiców), emocje i intonacja zmieniają wykonanie.
// Bez pobranych modeli / bez WASM: głos systemowy jak dotąd, ale wysokość i tempo z tego samego generatora.
import { czyWyciszony } from "./dzwiek";
import { tekstZAliasami } from "../../data/aliasyNazwKlubow";
import { nadajMowe } from "./zywePostacie/sygnalMowy";
import { parametryWebSpeech, profilGlosu, rozsunGlos, type RolaGlosu } from "../glosy/generator";
import { glosyAktywne, osobaGlosu, silnikGlosow, wlasnyGlos, glosnoscGlosow } from "../glosy/stan";

export type Rola = "dziennikarz" | "trener" | "komentator" | "zawodnik" | "spiker" | "prezes" | "sztab" | "kibic" | "kibice" | "sedzia" | "tlumacz";
export type Plec = "M" | "K";
let wylaczony = typeof window !== "undefined" && window.localStorage?.getItem("dz_glos") === "0";
const MESKIE = /krzysztof|marek|jan\b|adam|piotr|tomasz|paweł|pawel|michał|michal|jakub|andrzej|male|mężczyzna|man\b|darek|zbigniew|grzegorz/i;
const DAMSKIE = /zosia|ewa|paulina|agata|maja|anna|female|kobieta|woman|alicja|joanna|magda|kasia|katarzyna|monika|ola\b/i;
let glosy: { M: SpeechSynthesisVoice[]; K: SpeechSynthesisVoice[]; nieznane: SpeechSynthesisVoice[] } = { M: [], K: [], nieznane: [] };

function wczytajGlosy() {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  const pl = window.speechSynthesis.getVoices().filter((v) => v.lang?.toLowerCase().startsWith("pl"));
  glosy = { M: [], K: [], nieznane: [] };
  for (const v of pl) (MESKIE.test(v.name) ? glosy.M : DAMSKIE.test(v.name) ? glosy.K : glosy.nieznane).push(v);
  // „ulepszone/premium" głosy na początek — brzmią najnaturalniej
  const jakosc = (v: SpeechSynthesisVoice) => (/premium|enhanced|ulepszon|neural/i.test(v.name) ? 0 : 1);
  glosy.M.sort((a, b) => jakosc(a) - jakosc(b)); glosy.K.sort((a, b) => jakosc(a) - jakosc(b));
}
if (typeof window !== "undefined" && window.speechSynthesis) { wczytajGlosy(); window.speechSynthesis.onvoiceschanged = () => wczytajGlosy(); }

export const glosDostepny = () => typeof window !== "undefined" && (!!window.speechSynthesis || glosyAktywne());
export const glosWlaczony = () => !wylaczony;
export function ustawGlos(w: boolean) { wylaczony = !w; try { window.localStorage.setItem("dz_glos", w ? "1" : "0"); } catch { /* */ } if (!w) zamilknij(); }
export function zamilknij() { try { window.speechSynthesis?.cancel(); } catch { /* */ } if (glosyAktywne()) void silnikGlosow().then((m) => m.zatrzymaj()).catch(() => undefined); }
/** Ile głosów męskich/damskich wykryto (do informacji w ustawieniach). */
export function liczbaGlosow() { wczytajGlosy(); return { M: glosy.M.length, K: glosy.K.length, inne: glosy.nieznane.length }; }

/** Płeć po polskim imieniu (żeńskie kończą się zwykle na „-a", wyjątki męskie: Kuba, Barnaba, Bonawentura…). */
export function plecZImienia(imie?: string): Plec {
  if (!imie) return "M";
  const i = imie.trim().split(/\s+/)[0].toLowerCase();
  if (/^(kuba|barnaba|bonawentura|jarema|kosma|dyzma|zawisza|bodzia|sasza|misza|nikita|luca|andrea)$/.test(i)) return "M";
  return i.endsWith("a") ? "K" : "M";
}
const hash = (t: string) => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

/**
 * Wypowiedź na głos.
 * `kto` — stały identyfikator mówiącego (imię i nazwisko / redakcja) → zawsze ten sam głos, wysokość i tempo.
 * `plec` — płeć mówiącego (domyślnie wg roli: dziennikarz losowo wg `kto`, reszta męska).
 */
export function mow(tekst: string, rola: Rola, o: { przerwij?: boolean; emocje?: number; /** 2.1.18: nagłośnienie spikera (filtr głosu) */ naglosnienie?: "pelne" | "skromne" | "megafon"; kto?: string; plec?: Plec; jezyk?: string; /** intonacja z emocji kwestii (generator rozmów): przesunięcie wysokości i tempa */ intonacja?: { ton?: number; tempo?: number }; /** DNA osoby (engine/dna) — głos spójny z wyglądem */ dna?: number; wiek?: number; /** województwo/okręg — akcent regionalny */ region?: string } = {}) {
  // aliasy nazw klubów (data/aliasyNazwKlubow): głos czyta nazwę wyświetlaną (Tłuchowia), nie klucz z danych
  const czysty = tekstZAliasami(tekst).replace(/[„"”]/g, "").replace(/[⚽🟨🟥🔄🚑📺🗣📋⏱🏁⏸❗🧤😱🥅📣🎵👕⚠⚖️▶🚩]/gu, "").replace(/\s+/g, " ").trim();
  if (!czysty) return;
  // sceny 3D (zywePostacie/sygnalMowy): usta postaci w rytm wypowiedzi — także przy wyłączonym głosie (tempo tekstu)
  const tempoM = 1 + (o.intonacja?.tempo ?? 0) * 2;
  if (wylaczony || czyWyciszony() || !glosDostepny()) { nadajMowe({ typ: "start", rola, kto: o.kto, tekst: czysty, tempo: tempoM, dzwiek: false }); return; }
  // generator głosów: stały profil osoby (chór kibiców podawany dotąd jako „spiker” z kto „kibice-…”)
  const rolaG: RolaGlosu = rola === "spiker" && /^kibic/.test(o.kto ?? "") ? "kibice" : rola;
  const os = osobaGlosu(o.kto); // znana osoba ze stanu gry (trener gracza, własna kadra): DNA, wiek, region
  const profil = rozsunGlos(profilGlosu(rolaG, { kto: o.kto ?? rola, dna: o.dna ?? os?.dna, plec: o.plec, wiek: o.wiek ?? os?.wiek, region: o.region ?? os?.region, wlasny: wlasnyGlos(o.kto) }));
  if (glosyAktywne() && (!o.jezyk || o.jezyk.startsWith("pl"))) {
    nadajMowe({ typ: "start", rola, kto: o.kto, tekst: czysty, tempo: tempoM, dzwiek: true });
    void silnikGlosow().then((m) => { if (!m.mowNeuronowo(czysty, rolaG, profil, { przerwij: o.przerwij, emocje: o.emocje, intonacja: o.intonacja, naglosnienie: o.naglosnienie })) mowSystemowo(czysty, rola, o, profil, rolaG); })
      .catch(() => mowSystemowo(czysty, rola, o, profil, rolaG));
    return;
  }
  mowSystemowo(czysty, rola, o, profil, rolaG);
}

function mowSystemowo(czysty: string, rola: Rola, o: Parameters<typeof mow>[2] & object, profil: ReturnType<typeof profilGlosu>, rolaG: RolaGlosu) {
  if (!glosDostepny()) return;
  try {
    if (!glosy.M.length && !glosy.K.length && !glosy.nieznane.length) wczytajGlosy();
    if (o.przerwij) window.speechSynthesis.cancel();
    const h = hash(o.kto ?? rola);
    const plec: Plec = profil.plec; // płeć z generatora (dziennikarki, lekarki, kibicki — stałe dla osoby)
    const u = new SpeechSynthesisUtterance(czysty);
    u.lang = "pl-PL";
    let pula = plec === "M" ? glosy.M : glosy.K;
    let awaryjna = [...glosy.nieznane, ...(plec === "M" ? glosy.K : glosy.M)];
    // cudzoziemiec: głos w jego języku (też przy łamanym polskim — brzmi z obcym akcentem)
    if (o.jezyk && !o.jezyk.startsWith("pl")) {
      u.lang = o.jezyk;
      const obce = window.speechSynthesis.getVoices().filter((v) => v.lang?.toLowerCase().startsWith(o.jezyk!.slice(0, 2).toLowerCase()));
      const m = obce.filter((v) => MESKIE.test(v.name) || /daniel|thomas|jorge|diego|luca|yuri|xander|male/i.test(v.name));
      pula = plec === "M" && m.length ? m : obce; awaryjna = obce;
    }
    const g = pula.length ? pula[h % pula.length] : awaryjna[h % Math.max(1, awaryjna.length)];
    if (g) u.voice = g;
    // brak głosu tej płci → przestrój dostępny (męski: dużo niżej; damski: wyżej)
    const zastepczy = !pula.length;
    const bazaTonu = plec === "M" ? (zastepczy ? 0.55 : 0.92) : (zastepczy ? 1.3 : 1.05);
    // indywidualny ton i tempo z generatora głosów (ten sam profil co w głosach neuronowych); brak głosu tej płci → przestrojenie
    const ws = parametryWebSpeech(profil, rolaG, { emocje: o.emocje, intonacja: o.intonacja, naglosnienie: o.naglosnienie });
    u.pitch = Math.max(0.1, Math.min(2, ws.pitch * bazaTonu / (plec === "M" ? 0.92 : 1.05)));
    u.rate = ws.rate;
    u.volume = Math.max(0, Math.min(1, ws.volume * glosnoscGlosow())); // 2.1.19: głośność z profilu głosu × suwak głosów (sesja 3)
    // synchronizacja ust w scenach 3D: start (od razu i ponownie, gdy głos naprawdę ruszy), granice słów, koniec
    const zd = { rola, kto: o.kto, tekst: czysty, tempo: u.rate, dzwiek: true };
    nadajMowe({ typ: "start", ...zd });
    u.onstart = () => nadajMowe({ typ: "start", ...zd });
    u.onboundary = (e) => { if (e.name === "word" || e.name === undefined) nadajMowe({ typ: "slowo", ...zd, znak: e.charIndex }); };
    u.onend = () => nadajMowe({ typ: "koniec", ...zd });
    window.speechSynthesis.speak(u);
  } catch { /* brak syntezy mowy */ }
}
