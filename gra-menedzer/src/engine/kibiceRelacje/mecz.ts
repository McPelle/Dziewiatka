// Łatka 1.9 — wpływ relacji kibiców na mecz (oba tryby: wołane ze wspólnego silnika kolejki engine/sezon.ts i z modułu
// bezpieczeństwa). Zgoda/układ: wspólny doping, mieszane sektory, transparent przyjaźni, mniejsze ryzyko, mniej policji
// i ochrony ponad minimum ustawowe. Kosa: mecz podwyższonego ryzyka, więcej policji i stewardów (ludzie świata), wyższa
// kategoria. Deterministycznie (ziarno z sezonu, kolejki i klubów). Incydenty nigdy nie są przypisywane grupom kibiców.
import { Los } from "../generatorKibicow/los";
import { osobaSwiata } from "../ludzieSwiata/odczyt";
import { dopKlubu, imieINazwisko, zKlubem } from "../odmiana";
import type { Klub, StanGry } from "../types";
import { nazwaGrupyNaFlage, relacjaKlubow } from "./siec";
import { zapewnijKibiceRelacji } from "./stan";
import { NAZWA_KATEGORII, type ProfilKibicowMeczu } from "./typy";

const imie = (o?: { imie: string; nazwisko: string }) => (o ? `${o.imie} ${o.nazwisko}` : undefined);

/** Profil kibicowski meczu gospodarz–gość (pierwsze drużyny; rezerwy i kluby bez danych — zwykły mecz). */
export function profilKibicowMeczu(s: StanGry, domId: string, goscId: string): ProfilKibicowMeczu {
  const kd = s.kluby[domId], kg = s.kluby[goscId];
  const rel = kd && kg ? relacjaKlubow(s, domId, goscId) : null;
  const los = new Los(`kr|${s.sezon}|${s.kolejka}|${domId}|${goscId}`);
  const baza = kd ? 45 + Math.round((kd.renoma ?? 0.5) * 20) + (kd.poziom <= 2 ? 8 : kd.poziom <= 4 ? 3 : -4) : 50;
  const ludzie = kd ? {
    kierownikOchrony: imie(osobaSwiata(s, domId, "kierownikOchrony")),
    steward: imie(osobaSwiata(s, domId, "steward", los.int(0, 3))),
    policjant: imie(osobaSwiata(s, domId, "policjant", los.int(0, 3))),
    rzecznik: imie(osobaSwiata(s, domId, "rzecznikPolicji")),
  } : {};
  const p: ProfilKibicowMeczu = { relacja: rel, kategoria: 2, ryzyko: 1, policja: 1, stewardzi: 1, frekwencja: 1, goscie: 1, atmosfera: baza, wspolnyDoping: false, mieszaneSektory: false, ludzie };
  if (!rel || !kd || !kg) return p;
  if (rel.typ === "kosa") {
    Object.assign(p, { kategoria: 3, ryzyko: 1.6, policja: 1.8, stewardzi: 1.25, frekwencja: 1.06, goscie: 1.15, atmosfera: Math.min(100, baza + 25) });
    return p;
  }
  const zgoda = rel.typ === "zgoda", sojusz = !!rel.sojusz;
  Object.assign(p, {
    kategoria: 1, ryzyko: zgoda ? 0.35 : 0.5, policja: zgoda ? 0.5 : 0.6, stewardzi: zgoda ? 0.85 : 0.9,
    frekwencja: sojusz ? 1.08 : zgoda ? 1.05 : 1.04, goscie: zgoda ? 1.5 : 1.3, atmosfera: Math.min(100, baza + (zgoda ? 20 : 14) + (sojusz ? 5 : 0)),
    wspolnyDoping: zgoda || sojusz, mieszaneSektory: true,
  });
  const ga = nazwaGrupyNaFlage(kd.nazwa), gb = nazwaGrupyNaFlage(kg.nazwa);
  p.transparent = sojusz && rel.sojusz!.length >= 3 ? rel.sojusz!.join(" • ")
    : ga && gb ? `${ga} & ${gb}` : `${kd.nazwa} & ${kg.nazwa} — ${zgoda ? "zgoda" : "układ"}`;
  return p;
}

/** Plan służb z profilu: mnożniki dla engine/bezpieczenstwo.planZabezpieczenia (stewardzi nigdy poniżej minimum). */
export function sluzbyMeczu(s: StanGry, kd: Klub, kg: Klub | undefined): { policja: number; stewardzi: number; ryzyko: number; kosa: boolean } {
  if (!kg) return { policja: 1, stewardzi: 1, ryzyko: 1, kosa: false };
  const p = profilKibicowMeczu(s, kd.id, kg.id);
  return { policja: p.policja, stewardzi: p.stewardzi, ryzyko: p.ryzyko, kosa: p.kategoria === 3 };
}

/** Wpisy do skrzynki przed meczem klubu gracza (kategoria, służby, doping, transparent). Puste dla zwykłego meczu. */
export function wiadomosciPrzedMeczem(s: StanGry, domId: string, goscId: string, p: ProfilKibicowMeczu, o: { policja?: number; stewardzi?: number; widzowie: number; gosci: number }): string[] {
  const kd = s.kluby[domId], kg = s.kluby[goscId]; if (!kd || !kg || !p.relacja || o.widzowie <= 0) return [];
  const out: string[] = [];
  const L = p.ludzie;
  if (p.kategoria === 3) {
    out.push(`🚓 Kategoria meczu: ${NAZWA_KATEGORII[3]} — kosa kibiców ${dopKlubu(kd.nazwa)} i ${dopKlubu(kg.nazwa)}.`
      + `${o.stewardzi ? ` Stewardów: ${o.stewardzi}${L.kierownikOchrony ? ` (kieruje ${L.kierownikOchrony})` : ""}.` : ""}`
      + `${o.policja ? ` Policja: ${o.policja} funkcjonariuszy${L.policjant ? `, przy sektorze gości m.in. ${L.policjant}` : ""}.` : ""}`
      + `${L.rzecznik ? ` Rzecznik policji ${L.rzecznik} apeluje o spokojny doping.` : ""}`
      + ` Osobne wejścia, eskorta kibiców gości, zakaz sprzedaży alkoholu.`);
  } else {
    const typ = p.relacja.typ === "zgoda" ? "zgoda" : "układ";
    out.push(`🤝 Mecz przyjaźni — ${typ} kibiców ${dopKlubu(kd.nazwa)} i ${dopKlubu(kg.nazwa)}${p.relacja.sojusz ? ` (sojusz: ${p.relacja.sojusz.join(", ")})` : ""}.`
      + ` ${p.wspolnyDoping ? "Wspólny doping obu sektorów" : "Wzajemne pozdrowienia z trybun"}, mieszane sektory${o.gosci ? ` — ${o.gosci.toLocaleString("pl")} gości także na trybunach gospodarzy` : ""}.`
      + `${p.transparent ? ` Na płocie transparent przyjaźni „${p.transparent}”.` : ""}`
      + `${o.policja != null ? ` Policja: ${o.policja} funkcjonariuszy, ` : " "}mniej ochrony przy płocie${L.kierownikOchrony ? ` (${L.kierownikOchrony})` : ""}.`);
  }
  return out;
}

/** Po meczu (oba tryby, każdy mecz świata): liczniki; klub gracza — nastrój trybun po wyniku z kosą. */
export function poMeczuKibicow(s: StanGry, domId: string, goscId: string, gd: number, gg: number, p: ProfilKibicowMeczu): string[] {
  if (!p.relacja) return [];
  const st = zapewnijKibiceRelacji(s);
  if (p.kategoria === 3) st.mecze.kosy++; else st.mecze.zgody++;
  const moj = domId === s.mojKlub || goscId === s.mojKlub; if (!moj || p.kategoria !== 3) return [];
  const my = domId === s.mojKlub ? gd : gg, oni = domId === s.mojKlub ? gg : gd;
  const rywal = s.kluby[domId === s.mojKlub ? goscId : domId];
  const d = my > oni ? 3 : my < oni ? -3 : 0;
  if (d) s.zaufanieKibicow = Math.max(0, Math.min(100, (s.zaufanieKibicow ?? 60) + d));
  return [my > oni ? `📣 Wygrana ${rywal ? zKlubem(rywal.nazwa) : "z rywalem"} — z kosą wygrywa się podwójnie. Trybuny śpiewają do późnej nocy, zaufanie kibiców rośnie.`
    : my < oni ? `😠 Porażka w meczu z kosą boli kibiców najbardziej — gwizdy po końcowym gwizdku, zaufanie trybun spada.`
    : `🤝 Remis w meczu podwyższonego ryzyka — kibice niezadowoleni, ale bez dramatu.`];
}

/** Gwizdy dla zawodników, którzy przeszli do klubu z kosą — przy meczu tych dwóch klubów (składy z silnika meczu). */
export function gwizdyZaTransfer(s: StanGry, domId: string, goscId: string, sklady: string[]): string[] {
  const st = zapewnijKibiceRelacji(s); const out: string[] = []; const wSkladzie = new Set(sklady);
  for (const t of st.transfery) {
    if (!wSkladzie.has(t.z) || !((t.od === domId && t.do === goscId) || (t.od === goscId && t.do === domId))) continue;
    const z = s.zawodnicy[t.z]; if (!z || z.klubId !== t.do) continue;
    const dawny = s.kluby[t.od]; if (!dawny) continue;
    const los = new Los(`gw|${s.sezon}|${s.kolejka}|${t.z}`);
    out.push(`😤 Gwizdy kibiców ${dopKlubu(dawny.nazwa)} przy każdym kontakcie z piłką ${imieINazwisko(z)} — byłemu zawodnikowi nie wybaczono przejścia do klubu z kosą. Na płocie transparent „${los.jeden(TRANSPARENTY_TRANSFER)}”.`);
    if (out.length >= 2) break;
  }
  return out;
}
/** Neutralne hasła (bez wulgaryzmów, polityki i obrażania). */
export const TRANSPARENTY_TRANSFER = ["Barw się nie zmienia", "Pamiętamy", "Wybrałeś drugą stronę", "Nasze barwy, nie twoje", "Klub ponad wszystko"];
