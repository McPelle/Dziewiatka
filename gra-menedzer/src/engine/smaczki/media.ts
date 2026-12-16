// Punkt 14 — lokalne media (fikcyjne): tygodnik powiatowy (relacje z ocenami w skali szkolnej, jedenastka kolejki), profil
// klubu w serwisie Kibicownik (głosowanie na zawodnika meczu, piłkarz miesiąca), lokalne radio (rozmowa na żywo — decyzja
// o tonie), serwis internetowy. Im niższy szczebel, tym ważniejsze lokalne media. Wpływ: popularność (wspólny rozgłos 2.0.4),
// morale, zaufanie trenera (ton wywiadu). Zawodnik meczu i piłkarz miesiąca liczeni z całej kadry (niezależnie od trybu).
import type { StanGry, Zawodnik } from "../types";
import { logS, losS, niedawno, poziomOsoby, stanSmaczkow } from "./stan";
import { nowaDecyzja } from "./decyzje";
import { zastosujSkutki } from "./wplyw";
import { slotyOsoby, tekstS } from "./rozmowy";
import { zarejestrujSmaczek, type KontekstDnia, type KontekstOsoby } from "./rejestr";
import { mediaKlubu } from "./nazwy";
import type { KlubS, OsobaS } from "./typy";
import { odm } from "../losuj";

/** Ocena w skali szkolnej (1–6) z noty meczowej (1–10). */
export const ocenaSzkolna = (nota: number) => (nota >= 8.5 ? 6 : nota >= 7.5 ? 5 : nota >= 6.5 ? 4 : nota >= 5.5 ? 3 : nota >= 4.5 ? 2 : 1);
const TYTULY_DOBRE = ["{nazwisko} pociągnął zespół", "Popis {nazwiskoD}", "{nazwisko} nie do zatrzymania", "Weekend należał do {nazwiskoD}", "{nazwisko} bohaterem kolejki"];
const TYTULY_SLABE = ["Ciężkie popołudnie {nazwiskoD}", "{nazwisko} poniżej oczekiwań", "Kibice czekają na przebudzenie {nazwiskoD}"];
const POZ: Record<string, string> = { BR: "bramka", OBR: "obrona", POM: "pomoc", NAP: "atak" };

function initMedia(_s: StanGry, _z: Zawodnik, o: OsobaS) { o.media = { artykuly: [], jedenastki: 0, glosyKibicow: 0, zawodnikMeczu: 0 }; o.lokalnie = o.lokalnie ?? { udzial: [], kampy: 0, turnieje: 0 }; }

function dzienMediow(s: StanGry, z: Zawodnik, o: OsobaS, c: KontekstDnia, k: KontekstOsoby) {
  const kl = z.klubId ? s.kluby[z.klubId] : undefined; if (!kl) return;
  const md = mediaKlubu(kl); const r = losS(s, "media", z.id, c.d);
  const lok = k.poziom >= 4 ? 1 : 0.45; // waga lokalnych mediów
  const m = k.mecz;
  if (m && m.nota != null) {
    const nota = m.nota; const ocena = ocenaSzkolna(nota);
    const wyroznia = nota >= 7.5 || m.gole > 0, slabo = nota <= 5;
    if ((wyroznia && r.f() < 0.4 * lok) || (slabo && r.f() < 0.15 * lok)) {
      const sz = r.wybierz(wyroznia ? TYTULY_DOBRE : TYTULY_SLABE);
      const tytul = sz.replace("{nazwiskoD}", z.nazwisko).replace("{nazwisko}", z.nazwisko);
      o.media.artykuly.unshift({ d: c.d, data: c.iso, tytul, ocena, medium: md.gazeta }); if (o.media.artykuly.length > 25) o.media.artykuly.length = 25;
      logS(s, o, "media", "📰", tekstS(s, "media_artykul", `${z.id}|${c.d}`, slotyOsoby(z, { gazeta: md.gazeta, tytul, ocena })), wyroznia ? 2 : 1);
      zastosujSkutki(s, z, o, wyroznia ? { pop: 2 * lok, morale: 2 } : { pop: -1, morale: -2, stres: 3 }, c.iso, "media");
    }
    if (nota >= 7.5 && r.f() < 0.5 * lok) {
      o.media.jedenastki++;
      logS(s, o, "media", "⭐", tekstS(s, "media_jedenastka", `${z.id}|${c.d}`, slotyOsoby(z, { gazeta: md.gazeta, poz: POZ[z.poz] ?? "pomoc" })), 1);
      zastosujSkutki(s, z, o, { pop: 1, morale: 1 }, c.iso, "media");
    }
    // zawodnik meczu wg kibiców (z ocen całej drużyny z protokołu)
    const kz = zawodnikMeczuKibicow(s, z.klubId!);
    if (kz && kz.zid === z.id) {
      o.media.zawodnikMeczu++; o.media.glosyKibicow += kz.glosy;
      logS(s, o, "media", "👍", tekstS(s, "media_fanpage", `${z.id}|${c.d}`, slotyOsoby(z, { fanpage: md.fanpage, glosy: odm(kz.glosy, "głos", "głosy", "głosów") })), 1);
      zastosujSkutki(s, z, o, { pop: 2, morale: 2 }, c.iso, "media");
    }
  }
  // radio: rozmowa na żywo (popularni, raz na ok. 2 miesiące)
  if (c.dow === 2 && !niedawno(s, o, "radio", 60, false) && r.f() < 0.05 * lok + (z.reprezentant ? 0.05 : 0)) {
    o.ost.radio = c.d;
    nowaDecyzja(s, z, o, { kod: "media", rodzaj: "radio", tytul: "Rozmowa w lokalnym radiu", opis: tekstS(s, "media_radio", `${z.id}|${c.d}`, slotyOsoby(z, { radio: md.radio })), dni: 2, opcje: [
      { kod: "skromnie", tekst: "Skromnie: drużyna, trener, praca", skutki: { pop: 2, relTrener: 2 } },
      { kod: "pewnie", tekst: "Pewnie: celujemy w awans", skutki: { pop: 4, stres: 4, relTrener: -1 } },
      { kod: "odmowa", tekst: "Odmawiam — nie lubię mikrofonów", skutki: { pop: -1 } },
    ] });
  }
  void poziomOsoby;
}

/** Zawodnik meczu w głosowaniu kibiców (najwyższa nota z protokołu ostatniego meczu klubu + los z ziarna). */
export function zawodnikMeczuKibicow(s: StanGry, klubId: string): { zid: string; glosy: number } | null {
  const l = s.ligi.find((x) => x.kluby.includes(klubId));
  const rp = s.relacjaPuchar;
  const w = (rp && rp.licznik === s.licznikDni && (rp.w.dom === klubId || rp.w.gosc === klubId) ? rp.w : undefined)
    ?? l?.wyniki[Math.max(0, s.kolejka - 1)]?.find((x) => x.dom === klubId || x.gosc === klubId);
  const oc = w?.oceny; if (!oc?.length) return null;
  const naj = [...oc].sort((a, b) => b.ocena - a.ocena || (a.id < b.id ? -1 : 1))[0];
  const r = losS(s, "fanpage", klubId, s.licznikDni ?? 0);
  return { zid: naj.id, glosy: Math.round(40 + naj.ocena * 18 + r.f() * 90) };
}

/** Piłkarz miesiąca wg kibiców (profil klubu): przyrost meczów/goli/asyst całej kadry w miesiącu — niezależnie od trybu. */
function klubMedia(s: StanGry, klubId: string, ks: KlubS, c: KontekstDnia) {
  const k = s.kluby[klubId]; if (!k) return;
  ks.media ??= mediaKlubu(k);
  if (!c.nowyMiesiac && ks.snapMies) return;
  const dane: Record<string, [number, number, number]> = {};
  for (const id of k.zawodnicy) { const z = s.zawodnicy[id]; if (z) dane[id] = [z.meczeKariera ?? 0, z.goleKariera ?? 0, z.asysty]; }
  const stary = ks.snapMies; const m = c.iso.slice(0, 7);
  if (stary && stary.m !== m) {
    let best: { zid: string; p: number } | null = null;
    for (const [id, [mk, gk, as]] of Object.entries(dane)) {
      const p0 = stary.dane[id]; if (!p0) continue;
      const dm = mk - p0[0]; if (dm < 2) continue;
      const p = (gk - p0[1]) * 3 + Math.max(0, as - p0[2]) * 2 + dm + losS(s, "pm", id, m).f();
      if (!best || p > best.p) best = { zid: id, p };
    }
    if (best) {
      const z = s.zawodnicy[best.zid]!; const glosy = Math.round(60 + best.p * 25);
      ks.pilkarzMiesiaca.unshift({ m: stary.m, zid: best.zid, kto: `${z.imie} ${z.nazwisko}`, glosy }); if (ks.pilkarzMiesiaca.length > 24) ks.pilkarzMiesiaca.length = 24;
      const o = stanSmaczkow(s).osoby[best.zid];
      if (o) { logS(s, o, "media", "🏅", `Piłkarz miesiąca według kibiców (${ks.media.fanpage}): ${z.imie} ${z.nazwisko} — ${odm(glosy, "głos", "głosy", "głosów")}. Pamiątkowa grafika i oklaski przed meczem.`, 2); zastosujSkutki(s, z, o, { pop: 3, morale: 3 }, c.iso, "media"); }
    }
  }
  ks.snapMies = { m, dane };
}

zarejestrujSmaczek({ kod: "media", nazwa: "Lokalne media", ikona: "📰", punkt: 14, init: initMedia, dzien: dzienMediow, klub: klubMedia });
