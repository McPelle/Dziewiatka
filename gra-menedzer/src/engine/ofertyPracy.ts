// Oferty pracy dla trenera — realistycznie (PZPN): zasięg szczebli zależny od dorobku i licencji UEFA,
// oferty w trakcie sezonu (kluby szukające ratunku) i po sezonie, termin ważności, negocjacje, rozmowa z zarządem
// (kontroferta), odrzucenie, zgoda klubu na rozmowy i odstępne przy zmianie w trakcie umowy.
import { los, losInt, szansa, tasuj, wybierz, zl } from "./losuj";
import { tabelaLigi } from "./swiat";
import { wymaganaLicencja } from "./licencje";
import { przejmijKlub, wartoscKontraktuTrenera, wiadomosc } from "./sezon";
import { dopKlubu, narzKlubu, zKlubem } from "./odmiana";
import type { Klub, StanGry } from "./types";
import { czKlubu } from "./audyt2026/rodzaj";
import { liczbaOfertPracy, ofertyBezSukcesu, szansaOfertyPracy } from "./trudnosc/haki";

export type OfertaTrenera = NonNullable<StanGry["ofertyTrenera"]>[number];
/** Umowa trenera wg szczebla klubu (jak u zawodników): zawodowa do II ligi, półzawodowa III–IV, amatorska niżej. */
const typUmowy = (s: StanGry) => { const p = s.kluby[s.mojKlub]?.poziom ?? 9; return p <= 3 ? "zawodowy" : p <= 5 ? "polprofesjonalny" : "amator"; };
const LIC_RANGA: Record<string, number> = { C: 0, B: 1, A: 2, PRO: 3 };
const PAM = (s: StanGry) => ((s as unknown as { _ofertyPam?: { wSezonie?: number; sezon?: number; przeciek?: boolean } })._ofertyPam ??= {});

/** Dorobek trenera (tytuły, awanse) — buduje renomę na rynku trenerskim. */
export function dorobekTrenera(s: StanGry): number {
  return (s.trenerKariera ?? []).reduce((a, w) => a + w.tytuly + w.awanse, 0);
}

/** Ma licencję wymaganą przez PZPN/ZPN do prowadzenia drużyny w lidze klubu? */
export function licencjaPozwala(s: StanGry, k: Klub): boolean {
  const wym = wymaganaLicencja(k.poziom, s.ligi[k.poziom - 1]?.nazwa, s.sciezka);
  return LIC_RANGA[s.trenerLicencja ?? "C"] >= LIC_RANGA[wym];
}

/** Najwyższy szczebel (najniższy numer poziomu), z którego realnie może przyjść oferta. */
export function najwyzszyMozliwy(s: StanGry, sukces: number): number {
  const P = s.kluby[s.mojKlub]?.poziom ?? s.ligi.length;
  // standardowo 1 szczebel wyżej; wyjątkowy sezon (mistrzostwo, puchar) lub bogaty dorobek — 2 szczeble
  let skok = 1 + (sukces >= 2 || dorobekTrenera(s) >= 3 ? 1 : 0);
  // szczebel centralny (II liga i wyżej) tylko dla trenerów z IV ligi lub wyżej; Ekstraklasa — z I/II ligi
  let cel = Math.max(1, P - skok);
  if (P >= 5 && cel <= 3) cel = 4;
  if (P >= 4 && cel <= 1) cel = 2;
  return cel;
}

function kandydaci(s: StanGry, odP: number, doP: number): Klub[] {
  const moj = s.kluby[s.mojKlub];
  return Object.values(s.kluby).filter((k) => k.id !== s.mojKlub && !k.rezerwaDla && !k.pozaLiga && !k.pozaPiramida && !k.wycofany
    && k.poziom >= odP && k.poziom <= doP && s.ligi[k.poziom - 1]?.kluby.includes(k.id) && licencjaPozwala(s, k)
    && (k.poziom < moj.poziom || k.renoma > moj.renoma + 0.06 || (k.poziom > moj.poziom && k.kasa > moj.kasa * 1.5)));
}

function pozycja(s: StanGry, k: Klub): { m: number; z: number } {
  const l = s.ligi[k.poziom - 1]; if (!l) return { m: 0, z: 0 };
  const t = tabelaLigi(s, l); return { m: t.findIndex((w) => w.klubId === k.id) + 1, z: t.length };
}

/** Odstępne za trenera z ważną umową (klauzula w kontrakcie) — płaci nowy klub. */
function odstepne(s: StanGry): number {
  const lata = Math.max(0, (s.trenerKontraktDo ?? s.sezon) - s.sezon) + 1;
  if (typUmowy(s) === "amator" || !s.trenerPensja) return 0;
  return Math.round((s.trenerPensja * Math.min(1, lata * 0.5)) / 100) * 100;
}

/** Oferty po sezonie — tylko gdy wyniki były dobre. Zastępuje dawne „top kluby kraju” realnym zasięgiem. */
export function ofertyPoSezonie(s: StanGry, opt: { wynik: string; puchar: boolean; miejsce: number; liczba: number }) {
  s.ofertyTrenera = [];
  if (s.zwolniony) return;
  const dobrze = opt.wynik === "mistrz" || opt.wynik === "awans" || opt.puchar || opt.miejsce <= Math.max(2, Math.ceil(opt.liczba * 0.25)) || s.zarzad >= 75;
  if (!dobrze && !ofertyBezSukcesu(s)) return; // trudnosc: na Łatwym wystarcza dobra opinia zarządu
  const sukces = (opt.wynik === "mistrz" ? 2 : opt.wynik === "awans" ? 1 : 0) + (opt.puchar ? 1 : 0);
  const moj = s.kluby[s.mojKlub];
  const odP = najwyzszyMozliwy(s, sukces), doP = Math.min(s.ligi.length, moj.poziom + 1);
  const lista = tasuj(kandydaci(s, odP, doP)).sort((a, b) => a.poziom - b.poziom).slice(0, liczbaOfertPracy(s, sukces >= 2 ? 3 : 2)); // trudnosc: więcej ofert na Łatwym, mniej na trudniejszych
  for (const k of lista) dodajOferte(s, k, "latem");
}

function dodajOferte(s: StanGry, k: Klub, kiedy: "teraz" | "latem") {
  const moj = s.kluby[s.mojKlub];
  let pensja = wartoscKontraktuTrenera(k.poziom, k.renoma);
  if (k.poziom > moj.poziom) pensja = Math.round(pensja * los(1.4, 1.9) / 100) * 100; // bogaty klub z niższej ligi przebija stawkę
  const o: OfertaTrenera = { klubId: k.id, sezon: kiedy === "teraz" ? s.sezon : s.sezon + 1, pensja, lata: k.poziom <= 3 ? losInt(1, 3) : losInt(1, 2), kiedy, wazneDo: kiedy === "teraz" ? s.kolejka + 1 : 1 /* SIL-019: oferta „latem” ważna do 2. kolejki NOWEGO sezonu */, odstepne: kiedy === "teraz" ? odstepne(s) : 0 };
  (s.ofertyTrenera ??= []).push(o);
  const p = pozycja(s, k);
  const opis = kiedy === "teraz" && p.m ? ` (${p.m}. miejsce na ${p.z} — zarząd szuka ratunku po zwolnieniu trenera)` : "";
  wiadomosc(s, `📨 ${k.nazwa} — ${s.ligi[k.poziom - 1]?.nazwa}${opis} — chce Cię zatrudnić: ${zl(o.pensja)}/sezon, umowa na ${o.lata} ${o.lata === 1 ? "sezon" : "sezony"}. Odpowiedź do ${o.wazneDo! + 1}. kolejki (Pulpit → Oferty pracy).`);
}

/** Co tydzień: oferty w trakcie sezonu, zgoda na rozmowy, przecieki do mediów, wygasanie ofert. */
export function tydzienOfert(s: StanGry, r: number, n: number) {
  const moj = s.kluby[s.mojKlub]; if (!moj || s.zwolniony) return;
  const pam = PAM(s); if (pam.sezon !== s.sezon) { pam.sezon = s.sezon; pam.wSezonie = 0; }
  // wygasanie
  const przed = s.ofertyTrenera ?? [];
  for (const o of przed) if (o.kiedy === "latem" && o.sezon === s.sezon && (o.wazneDo ?? 0) > 1) o.wazneDo = 1; // SIL-019: stare zapisy
  const wazne = przed.filter((o) => o.obecny || o.wazneDo == null || o.wazneDo >= s.kolejka + 1);
  for (const o of przed) if (!wazne.includes(o)) { const k = s.kluby[o.klubId]; wiadomosc(s, `⌛ Oferta ${dopKlubu(k?.nazwa ?? "klubu")} wygasła — klub zatrudnił innego trenera.`); }
  s.ofertyTrenera = wazne;
  // nowe oferty w trakcie sezonu (kluby po zwolnieniu trenera), najwyżej 2 w sezonie i 1 naraz
  if (r < 3 || r > n - 4 || (pam.wSezonie ?? 0) >= 2 || (s.ofertyTrenera ?? []).some((o) => o.kiedy === "teraz")) return;
  const t = tabelaLigi(s, s.ligi[moj.poziom - 1]); const m = t.findIndex((w) => w.klubId === moj.id) + 1;
  const forma = (m && m <= Math.max(2, Math.ceil(t.length * 0.2)) ? 0.035 : m <= t.length / 2 ? 0.01 : 0) + ((moj.seria ?? 0) >= 4 ? 0.02 : 0) + Math.min(0.02, dorobekTrenera(s) * 0.005);
  if (!szansa(szansaOfertyPracy(s, forma))) return; // trudnosc
  const odP = najwyzszyMozliwy(s, 0), doP = Math.min(s.ligi.length, moj.poziom + 1);
  const kand = kandydaci(s, odP, doP).filter((k) => { const p = pozycja(s, k); return p.m > p.z / 2; }); // w trakcie sezonu dzwonią kluby w kryzysie
  if (!kand.length) return;
  const k = wybierz(kand); pam.wSezonie = (pam.wSezonie ?? 0) + 1;
  // umowa zawodowa/półzawodowa: klub musi poprosić o zgodę na rozmowy (bez niej — nielegalne podchody)
  if (typUmowy(s) !== "amator") wiadomosc(s, `☎️ ${k.nazwa} ${czKlubu(k.nazwa, "zwrócił", "zwrócili")} się do zarządu ${dopKlubu(moj.nazwa)} o zgodę na rozmowy z Tobą — masz ważną umowę, więc bez zgody klubu nie wolno im negocjować.`);
  dodajOferte(s, k, "teraz");
  if (szansa(0.45)) { pam.przeciek = true; s.zaufanieKibicow = Math.max(0, (s.zaufanieKibicow ?? 60) - 2); wiadomosc(s, `📰 Lokalne media: „Trener ${dopKlubu(moj.nazwa)} na celowniku ${dopKlubu(k.nazwa)}!” — kibice niespokojni, czekają na Twoją decyzję.`); }
}

/** Przyjęcie oferty (w trakcie sezonu: odstępne płaci nowy klub, asystent przejmuje drużynę do czasu zatrudnienia następcy). */
export function przyjmijOferte(s: StanGry, idx: number): string | null {
  const o = s.ofertyTrenera?.[idx]; if (!o) return "Oferta wygasła.";
  const klub = s.kluby[o.klubId]; if (!klub) return "Klub już niedostępny.";
  if (o.obecny) { s.ofertyTrenera = []; s.trenerPensja = o.pensja; if (o.lata) s.trenerKontraktDo = s.sezon + o.lata - 1; wiadomosc(s, `✍️ Zostajesz w ${narzKlubu(klub.nazwa)} — nowa umowa ${zl(o.pensja)}/sezon.`); return null; }
  if (!licencjaPozwala(s, klub)) return `${klub.nazwa}: wymagana licencja UEFA ${wymaganaLicencja(klub.poziom, s.ligi[klub.poziom - 1]?.nazwa, s.sciezka)} — PZPN nie zatwierdzi umowy.`;
  const stary = s.kluby[s.mojKlub];
  if (o.kiedy === "teraz") {
    if (o.odstepne) { stary.kasa += o.odstepne; wiadomosc(s, `💼 ${klub.nazwa} ${czKlubu(klub.nazwa, "zapłacił", "zapłacili")} ${dopKlubu(stary.nazwa)} ${zl(o.odstepne)} odstępnego za rozwiązanie Twojej umowy.`); }
    wiadomosc(s, `👋 Pożegnanie ${zKlubem(stary.nazwa)} w trakcie sezonu — drużynę do czasu zatrudnienia następcy poprowadzi asystent. Część kibiców czuje się zawiedziona.`);
  }
  s.ofertyTrenera = []; s.propozycjaTrenera = undefined;
  przejmijKlub(s, o.klubId);
  s.trenerPensja = o.pensja;
  if (o.lata) s.trenerKontraktDo = s.sezon + o.lata - 1;
  wiadomosc(s, `✍️ Umowa ${zKlubem(klub.nazwa)} (${s.ligi[klub.poziom - 1]?.nazwa}) podpisana i zgłoszona w Extranecie. ${o.kiedy === "teraz" ? `Obejmujesz drużynę od razu — ${(() => { const p = pozycja(s, klub); return p.m ? `${p.m}. miejsce w tabeli` : "środek sezonu"; })()}.` : "Nowy rozdział w karierze trenerskiej!"}`);
  return null;
}

/** Odrzucenie oferty — zarząd i kibice doceniają lojalność (szczególnie gdy sprawa trafiła do mediów). */
export function odrzucOferte(s: StanGry, idx: number): string | null {
  const o = s.ofertyTrenera?.[idx]; if (!o) return "Oferta wygasła.";
  const klub = s.kluby[o.klubId]; const moj = s.kluby[s.mojKlub]; const pam = PAM(s);
  s.ofertyTrenera = (s.ofertyTrenera ?? []).filter((_, i) => i !== idx);
  if (o.obecny) { wiadomosc(s, `Odrzuciłeś propozycję ${dopKlubu(moj.nazwa)} — po sezonie umowa wygaśnie.`); return null; }
  s.zarzad = Math.min(100, s.zarzad + 2);
  s.zaufanieKibicow = Math.min(100, (s.zaufanieKibicow ?? 60) + (pam.przeciek ? 4 : 1)); pam.przeciek = false;
  for (const id of moj.zawodnicy) { const z = s.zawodnicy[id]; if (z) z.morale = Math.min(100, z.morale + 1); }
  wiadomosc(s, `🙅 Odrzuciłeś ofertę ${dopKlubu(klub?.nazwa ?? "klubu")}. Zarząd ${dopKlubu(moj.nazwa)} docenia lojalność, a szatnia odetchnęła — trener zostaje.`);
  return null;
}

/** Negocjacje: jedna runda — klub podnosi stawkę i wydłuża umowę, trzyma swoje „ostatnie słowo” albo się wycofuje. */
export function negocjujOferte(s: StanGry, idx: number): string {
  const o = s.ofertyTrenera?.[idx]; if (!o) return "Oferta wygasła.";
  const klub = s.kluby[o.klubId];
  if (o.negocjowana) return `${klub?.nazwa}: „To nasza ostatnia propozycja.”`;
  o.negocjowana = true;
  const x = Math.random();
  if (x < 0.55) { const nowa = Math.round(o.pensja * los(1.08, 1.2) / 100) * 100; o.pensja = nowa; o.lata = Math.min(3, (o.lata ?? 1) + (szansa(0.5) ? 1 : 0)); return `${klub?.nazwa} podnosi ofertę: ${zl(nowa)}/sezon, umowa na ${o.lata} ${o.lata === 1 ? "sezon" : "sezony"}.`; }
  if (x < 0.8) return `${klub?.nazwa} nie zmienia warunków: „${zl(o.pensja)} to nasza ostatnia propozycja.”`;
  s.ofertyTrenera = (s.ofertyTrenera ?? []).filter((_, i) => i !== idx);
  wiadomosc(s, `🚪 ${klub?.nazwa} ${czKlubu(klub?.nazwa ?? "", "wycofał", "wycofali")} ofertę po Twoich żądaniach — zatrudnią kogoś innego.`);
  return `${klub?.nazwa} ${czKlubu(klub?.nazwa ?? "", "wycofał", "wycofali")} ofertę.`;
}

/** Rozmowa z zarządem obecnego klubu: kontroferta (podwyżka, dłuższa umowa), jeśli zarząd Cię ceni. */
export function rozmowaZZarzadem(s: StanGry, idx: number): string {
  const o = s.ofertyTrenera?.[idx]; if (!o) return "Oferta wygasła.";
  if (o.kontra) return "Zarząd już przedstawił swoją kontrofertę.";
  o.kontra = true;
  const moj = s.kluby[s.mojKlub];
  if (s.zarzad >= 55 && moj.kasa > 0) {
    const nowa = Math.round(Math.max(s.trenerPensja ?? 0, o.pensja * (moj.poziom > (s.kluby[o.klubId]?.poziom ?? 99) ? 0.8 : 1.02)) / 100) * 100;
    s.trenerPensja = nowa; s.trenerKontraktDo = Math.max(s.trenerKontraktDo ?? s.sezon, s.sezon + 1);
    return `Zarząd ${dopKlubu(moj.nazwa)} chce Cię zatrzymać: podwyżka do ${zl(nowa)}/sezon i umowa do ${s.trenerKontraktDo}. Nowe warunki już obowiązują — ofertę możesz nadal przyjąć albo odrzucić.`;
  }
  if (s.zarzad < 40) return `Zarząd ${dopKlubu(moj.nazwa)}: „Nie będziemy Cię zatrzymywać.” — sygnał, że Twoja pozycja w klubie słabnie.`;
  return `Zarząd ${dopKlubu(moj.nazwa)} prosi o zostanie, ale nie stać go na podwyżkę. Decyzja należy do Ciebie.`;
}
