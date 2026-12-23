// Sponsor sprzętowy zawodnika (2.0.4): oferty marek (fikcyjne marki generatora korków — generatorKorkow/marki.ts — albo
// lokalny sklep sportowy z niższych lig), umowa z ratą miesięczną i premiami (gol, powołanie do kadry), obowiązki (sesje
// zdjęciowe, wpisy z marką), upomnienia i kary, zerwanie (kara dla zawodnika; marka zrywa po trzech naruszeniach).
// Umowa trafia do generatora korków (ustawUmoweSprzetowa): zawodnik gra w butach marki, a umowa z edycją sygnowaną daje
// korki z jego nazwiskiem (te same, które rysuje 3D i karta „Sprzęt”). Pieniądze — portfel zawodnika (kontrakty/portfel.ts).
// Kariera zawodnika: decyduje gracz. Kariera menedżera: decyduje agent zawodnika (AI) — menedżer widzi umowę w profilu.
import type { StanGry, Zawodnik } from "../types";
import { MARKI, type Marka } from "../generatorKorkow/marki";
import { sklepLokalny, ustawUmoweSprzetowa, wyczyscUmowySprzetowe } from "../generatorKorkow/buty";
import { portfelZawodnika } from "../kontrakty/portfel";
import { wiadomoscSponsora } from "../generatorRozmow/rozglos";
import { zl } from "../losuj";
import { cl, dataTxt, decydujeGracz, dzienR, dzisIso, losR, logR, nowyIdR, osobaR, poziomMediow, stanRozglosu } from "./stan";
import { faktyOsoby, opublikujWpis } from "./media";
import type { OfertaSponsoraR, OsobaR, UmowaSponsoraR } from "./typy";
import { charakterZawodnika, SPONSOR_CHARAKTERU } from "../tozsamosc/rdzen"; // 2.1.10: showman i nagrody celu kariery

/** Roczna kwota umowy wg szczebla mediów zawodnika (1 = Ekstraklasa … 9+ = klasa B/C), przy popularności 50. */
const BAZA_KWOTY = [360000, 120000, 42000, 16000, 7000, 3600, 1800, 1100, 700, 450];
const WIEK_SPONSORA = 15;

/** Wpływ do portfela zawodnika bez osobnej wiadomości (rata, premia). */
function wplata(s: StanGry, zid: string, kwota: number) {
  if (!(kwota > 0)) return;
  const p = portfelZawodnika(s, zid); p.saldo += kwota;
  const w = p.sezony.find((x) => x.sezon === s.sezon) ?? (p.sezony.push({ sezon: s.sezon, pensje: 0, premie: 0, inne: 0 }), p.sezony[p.sezony.length - 1]);
  w.inne += kwota;
}
/** Potrącenie z portfela — nigdy poniżej zera. Zwraca potrąconą kwotę. */
function potracenie(s: StanGry, zid: string, kwota: number): number {
  const p = portfelZawodnika(s, zid); const k = Math.max(0, Math.min(Math.round(kwota), Math.floor(p.saldo))); p.saldo -= k; return k;
}

/** Junior z akademii (nie w kadrze seniorów) — marki płacą mu ułamek stawki seniora. */
const akademia = (s: StanGry, z: Zawodnik) => !!z.klubId && !s.kluby[z.klubId]?.zawodnicy.includes(z.id);
const zaok = (x: number) => (x >= 10000 ? Math.round(x / 1000) * 1000 : Math.round(x / 100) * 100);
/** Nowa oferta (czysta z ziarna): marka z udziałów rynkowych (elita / pro / niżej) albo sklep lokalny, kwota z szczebla i popularności. */
export function nowaOferta(s: StanGry, z: Zawodnik, o: OsobaR, klucz: string): OfertaSponsoraR {
  const r = losR(s, "sponsor", z.id, klucz);
  const p = poziomMediow(s, z); const idx = p <= 1 ? 0 : p <= 3 ? 1 : 2;
  const lokalny = p >= 7 ? r.szansa(0.85) : p >= 5 && o.pop < 45 && r.szansa(0.55);
  const kadraA = /^Polska$/.test(z.reprezentant ?? "") || /U-21/.test(z.reprezentant ?? "");
  let marka: Marka | null = null;
  if (!lokalny) marka = r.wazone(MARKI.filter((m) => m.segment !== "dzieciecy" && m.linie.length), (m) => m.udzial[idx] + 0.2) ?? MARKI[0];
  const nazwa = lokalny ? sklepLokalny(z.klubId ?? z.id).replace(/^„(.*)”$/, "Sklep „$1”") : marka!.nazwa;
  const kw = zaok(BAZA_KWOTY[Math.min(9, p - 1)] * (0.5 + o.pop / 100) * (0.85 + r.f() * 0.3) * (z.reprezentant ? 1.4 : 1) * (lokalny ? 0.35 : 1) * (akademia(s, z) ? 0.35 : 1) * SPONSOR_CHARAKTERU[charakterZawodnika(z)] * (1 + (z.tozsamosc?.bonusSponsor ?? 0) / 100));
  const sygnowana = !lokalny && ((o.pop >= 65 && p <= 3) || kadraA);
  const sezony = r.int(1, z.wiek < 18 ? 2 : 3);
  return {
    id: nowyIdR(s, "s"), d: dzienR(s), wazna: dzienR(s) + 21, marka: nazwa, markaId: marka?.id ?? null, lokalny,
    kwotaRok: kw, premiaGol: zaok(kw / (lokalny ? 60 : 30)), premiaKadra: zaok(kw / 12), par: lokalny ? 2 : p <= 2 ? 10 : 6, sygnowana,
    sesje: lokalny ? 1 : r.int(2, p <= 3 ? 4 : 3), postyMies: lokalny ? 1 : r.int(1, 2), kara: zaok(kw * (lokalny ? 0.25 : 0.5)), sezony,
    list: wiadomoscSponsora(s, { ...faktyOsoby(s, z), marka: nazwa, markaD: lokalny ? `sklepu ${nazwa.replace(/^Sklep /, "")}` : undefined, markaN: lokalny ? `sklepem ${nazwa.replace(/^Sklep /, "")}` : undefined, ziarno: `spO|${z.id}|${klucz}` }, "oferta"),
  };
}
/** Ocena oferty przez agenta (AI): pieniądze i premie, minus ryzyko kary i obowiązki. */
export const ocenaOferty = (of: Pick<OfertaSponsoraR, "kwotaRok" | "premiaGol" | "premiaKadra" | "kara" | "sesje" | "postyMies" | "sygnowana">) =>
  of.kwotaRok + of.premiaGol * 4 + of.premiaKadra - of.kara * 0.15 - (of.sesje + of.postyMies * 4) * Math.min(200, of.kwotaRok * 0.03) + (of.sygnowana ? of.kwotaRok * 0.1 : 0);

/** Co dwa tygodnie: oferty marek (częstsze dla popularnych i grających wyżej). Agent (AI) przyjmuje najlepszą od razu. */
export function ofertyDnia(s: StanGry, z: Zawodnik, o: OsobaR) {
  const d = dzienR(s);
  o.oferty = o.oferty.filter((x) => { if (x.wazna >= d) return true; if (decydujeGracz(s, z.id)) logR(s, o, "⌛", `Oferta ${x.marka} wygasła bez odpowiedzi.`, 1); return false; });
  if (z.wiek < WIEK_SPONSORA || o.oferty.length) return;
  const wolny = !o.sponsor || o.sponsor.do <= s.sezon && (dataMies(s) >= 4 && dataMies(s) <= 7);
  if (!wolny || d - (o.ostOferta ?? -99) < 14) return;
  if (d - (o.ostDoliczenia ?? -99) < 14) return; // losowanie najwyżej co dwa tygodnie
  o.ostDoliczenia = d;
  if (d - (o.ostOferta ?? -99) < 50) return; // po ofercie marki rynek milknie na ok. 7 tygodni
  const p = poziomMediow(s, z);
  const szansa = cl((o.pop - 15) / 90 + (p <= 3 ? 0.15 : 0) + (z.reprezentant ? 0.2 : 0), 0.03, 0.75) * (akademia(s, z) ? 0.5 : 1);
  if (!losR(s, "ofertaSz", z.id, d).szansa(szansa)) return;
  o.ostOferta = d;
  const of = nowaOferta(s, z, o, String(d));
  o.oferty.push(of);
  if (decydujeGracz(s, z.id)) logR(s, o, "✉️", `Oferta sprzętowa: ${of.marka} — ${zl(of.kwotaRok)} rocznie (zakładka „Sponsor”).`, 2);
  else { const best = [...o.oferty].sort((a, b) => ocenaOferty(b) - ocenaOferty(a))[0]; if (best && ocenaOferty(best) > 0) przyjmijOferteSponsora(s, z.id, best.id); }
}
const dataMies = (s: StanGry) => Number(dzisIso(s).slice(5, 7));

function planSesji(s: StanGry, u: UmowaSponsoraR) {
  const dzis = new Date(`${dzisIso(s)}T12:00:00`); const koniec = new Date(dzis.getMonth() >= 6 ? dzis.getFullYear() + 1 : dzis.getFullYear(), 5, 20, 12);
  const L = Math.max(14, Math.round((koniec.getTime() - dzis.getTime()) / 864e5));
  u.sesjeDni = Array.from({ length: u.sesje }, (_, i) => dzienR(s) + Math.round(((i + 1) * L) / (u.sesje + 1)));
  u.sezonSesji = s.sezon;
}
function umowaDoKorkow(zid: string, u: UmowaSponsoraR | undefined) {
  if (!u) { ustawUmoweSprzetowa(zid, null); return; }
  ustawUmoweSprzetowa(zid, {
    rodzaj: u.lokalny ? "sklepLokalny" : u.sygnowana ? "gwiazda" : "sprzetowyPremia", marka: u.markaId, sklep: u.lokalny ? u.marka : undefined, premia: u.kwotaRok, par: u.par,
    od: u.od, do: u.do, wymog: !u.lokalny, spor: false, sygnowana: u.sygnowana,
    opis: u.lokalny ? `${u.marka}: ${u.par} pary butów na sezon i ${zl(u.kwotaRok)} rocznie` : `umowa indywidualna z marką ${u.marka}: ${u.par} par na sezon, ${zl(u.kwotaRok)} rocznie${u.sygnowana ? ", edycja sygnowana nazwiskiem" : ""}`,
  });
}
/** Generator korków czyta umowy z modułowej mapy — po wczytaniu zapisu i co dzień odtwarzamy ją ze stanu gry. */
export function synchronizujSprzet(s: StanGry) {
  wyczyscUmowySprzetowe();
  const st = (s as StanGry & { rozglos?: { osoby: Record<string, OsobaR> } }).rozglos; if (!st) return;
  for (const o of Object.values(st.osoby)) if (o.sponsor) umowaDoKorkow(o.zid, o.sponsor);
}

export function przyjmijOferteSponsora(s: StanGry, zid: string, oid: string): string | null {
  const z = s.zawodnicy[zid]; if (!z) return "Brak zawodnika.";
  const o = osobaR(s, z); const of = o.oferty.find((x) => x.id === oid);
  if (!of) return "Oferta już nieaktualna.";
  if (o.sponsor && o.sponsor.do > s.sezon) return `Masz ważną umowę z ${o.sponsor.marka} — najpierw ją zakończ albo zerwij.`;
  if (o.sponsor) koniecUmowy(s, z, o, "wygasła");
  const { wazna: _w, list: _l, d: _d, ...reszta } = of; void _w; void _l; void _d;
  const u: UmowaSponsoraR = { ...reszta, od: s.sezon, do: s.sezon + of.sezony - 1, odData: dataTxt(s), sesjeDni: [], sezonSesji: s.sezon, sesjeOdbyte: 0, mies: dzisIso(s).slice(0, 7), postyWMies: 0, naruszenia: 0, wyplacono: 0, premie: 0, kary: 0 };
  planSesji(s, u);
  o.sponsor = u; o.oferty = [];
  umowaDoKorkow(zid, u);
  o.pop = cl(o.pop + 1, 0, 100);
  logR(s, o, "✍️", `${wiadomoscSponsora(s, { ...faktyOsoby(s, z), ziarno: `spP|${zid}|${u.id}` }, "podpis")} (umowa: ${zl(u.kwotaRok)} rocznie do sezonu ${u.do}/${String((u.do + 1) % 100).padStart(2, "0")}${u.sygnowana ? ", edycja sygnowana korków" : ""}).`, 3);
  return null;
}
export function odrzucOferteSponsora(s: StanGry, zid: string, oid: string): string | null {
  const z = s.zawodnicy[zid]; if (!z) return "Brak zawodnika.";
  const o = osobaR(s, z); const i = o.oferty.findIndex((x) => x.id === oid); if (i < 0) return "Oferta już nieaktualna.";
  const [of] = o.oferty.splice(i, 1); logR(s, o, "✖", `Odrzucona oferta: ${of.marka}.`, 1); return null;
}
function koniecUmowy(s: StanGry, z: Zawodnik, o: OsobaR, jak: string) {
  const u = o.sponsor; if (!u) return;
  o.histSponsor.unshift({ marka: u.marka, od: u.od, do: Math.min(u.do, s.sezon), koniec: jak }); if (o.histSponsor.length > 12) o.histSponsor.length = 12;
  o.sponsor = undefined; umowaDoKorkow(z.id, undefined);
}
/** Zerwanie umowy przez zawodnika: kara z umowy z portfela (nie da się zerwać, gdy w portfelu brakuje na karę). */
export function zerwijUmoweSponsora(s: StanGry, zid: string): string | null {
  const z = s.zawodnicy[zid]; if (!z) return "Brak zawodnika.";
  const o = osobaR(s, z); const u = o.sponsor; if (!u) return "Nie masz umowy sponsorskiej.";
  const p = portfelZawodnika(s, zid);
  if (p.saldo < u.kara) return `Kara za zerwanie to ${zl(u.kara)}, a w portfelu masz ${zl(Math.max(0, Math.floor(p.saldo)))}.`;
  const k = potracenie(s, zid, u.kara); u.kary += k;
  const ponownie = (o.histSponsor ?? []).some((h) => h.marka === u.marka && h.koniec === "zerwana przez zawodnika"); // druga umowa z tą samą marką — inny tekst
  logR(s, o, "✂️", `${ponownie ? "Ponownie zerwana umowa" : "Zerwana umowa"} z ${u.marka} — kara ${zl(k)}.`, 3);
  o.pop = cl(o.pop - 1, 0, 100);
  koniecUmowy(s, z, o, "zerwana przez zawodnika");
  return null;
}

/** Premia za powołanie (kadra.ts). */
export function premiaKadrowa(s: StanGry, z: Zawodnik, o: OsobaR, kat: string) {
  const u = o.sponsor; if (!u?.premiaKadra) return;
  wplata(s, z.id, u.premiaKadra); u.premie += u.premiaKadra; u.wyplacono += u.premiaKadra;
  logR(s, o, "💰", `Premia od ${u.marka} za powołanie (${kat === "A" ? "kadra A" : kat.replace(/^U(\d)/, "U-$1")}): ${zl(u.premiaKadra)}.`, 1);
}
/** Premia za gole (po meczu). */
export function premiaZaGole(s: StanGry, z: Zawodnik, o: OsobaR, gole: number) {
  const u = o.sponsor; if (!u?.premiaGol || gole <= 0) return;
  const k = u.premiaGol * gole; wplata(s, z.id, k); u.premie += k; u.wyplacono += k;
}

/** Dzień umowy: rata za miesiąc (z karą za brak wpisów), sesje zdjęciowe, wpisy agenta, koniec umowy. */
export function sponsorDnia(s: StanGry, z: Zawodnik, o: OsobaR, naKadrze: boolean) {
  const u = o.sponsor; if (!u) return;
  if (s.sezon > u.do) { logR(s, o, "📄", `Umowa z ${u.marka} wygasła.`, 2); koniecUmowy(s, z, o, "wygasła"); return; }
  const mies = dzisIso(s).slice(0, 7);
  if (mies !== u.mies) {
    const rata = Math.round(u.kwotaRok / 12);
    let kara = 0;
    if (u.postyWMies < u.postyMies) {
      u.naruszenia++; kara = Math.round(rata * 0.25);
      logR(s, o, "⚠️", wiadomoscSponsora(s, { ...faktyOsoby(s, z), ziarno: `spU|${z.id}|${u.mies}` }, "upomnienie") + ` (potrącenie ${zl(kara)}).`, 2);
    }
    wplata(s, z.id, rata - kara); u.wyplacono += rata - kara; u.kary += kara;
    u.mies = mies; u.postyWMies = 0;
    if (u.naruszenia >= 3) { logR(s, o, "✂️", wiadomoscSponsora(s, { ...faktyOsoby(s, z), ziarno: `spZ|${z.id}|${mies}` }, "zerwanie"), 3); koniecUmowy(s, z, o, "zerwana przez markę"); return; }
  }
  if (u.sezonSesji !== s.sezon) planSesji(s, u);
  const d = dzienR(s);
  if (u.sesjeDni.length && u.sesjeDni[0] <= d) {
    if (z.kontuzja > 0 || naKadrze) u.sesjeDni[0] = d + 4; // przełożona: uraz albo zgrupowanie
    else { u.sesjeDni.shift(); u.sesjeOdbyte++; o.pop = cl(o.pop + 0.5, 0, 100); logR(s, o, "📸", wiadomoscSponsora(s, { ...faktyOsoby(s, z), ziarno: `spS|${z.id}|${d}` }, "sesja"), 1); }
  }
  // agent prowadzi profil: wpisy z marką w drugiej połowie miesiąca, jeśli brakuje
  if (o.autoMedia && u.postyWMies < u.postyMies && Number(dzisIso(s).slice(8, 10)) >= 18 && !o.wpisy.some((w) => w.wlasny && w.d === d)) opublikujWpis(s, z.id, "marka", true);
}

export interface WidokSponsora { umowa: UmowaSponsoraR | null; oferty: OfertaSponsoraR[]; historia: OsobaR["histSponsor"]; gracz: boolean; saldo: number; sesjeDoKonca: number; wiek: boolean }
export function widokSponsora(s: StanGry, zid: string): WidokSponsora | null {
  const z = s.zawodnicy[zid]; if (!z) return null;
  const o = stanRozglosu(s).osoby[zid];
  return { umowa: o?.sponsor ?? null, oferty: o?.oferty ?? [], historia: o?.histSponsor ?? [], gracz: decydujeGracz(s, zid), saldo: Math.floor(s.kontrakty?.portfele?.[zid]?.saldo ?? 0), sesjeDoKonca: o?.sponsor?.sesjeDni.length ?? 0, wiek: z.wiek >= WIEK_SPONSORA };
}
