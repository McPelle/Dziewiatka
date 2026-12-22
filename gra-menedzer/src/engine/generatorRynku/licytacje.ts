// Licytacje: kilka klubów zabiega o jednego zawodnika. Przebieg w dniach kalendarza:
//   sondaż (skauci, telefony do agenta → prawdziwe plotki) → oferty (kwota + klauzule, każdy klub osobno)
//   → rozstrzygnięcie: klub sprzedający bierze najlepszą „wartość” oferty (gotówka teraz > raty; sell-on i bonusy
//   liczone częściowo), zawodnik/agent wybiera spośród akceptowalnych (agent „wyżej” — wyższa liga, „region” — blisko domu).
// Amator: zamiast licytacji kwot — zgoda klubu (deklaracja gry) i ekwiwalent; licytacja „o zawodnika” dotyczy wtedy tylko
// tego, do którego klubu pójdzie. O zawodnika GRACZA licytacja kończy się serią ofert w zakładce Transfery (decyzja gracza).
import { ligaKlubuZawodnika } from "../sezon";
import { realnyTransfer } from "../rynekRealia";
import { blokadaZgloszenia } from "../kadryLimity/zgloszenie";
import { ekwiwalentPZPN } from "../sezon";
import { chronieniZawodnicy, wartosc, zakresUmiej } from "../swiat";
import { dopKlubu, dopOsoby, zKlubu, bierOsoby } from "../odmiana";
import { zl } from "../losuj";
import { profilAgenta } from "./agenci";
import { jestAmatorem } from "./amatorzy";
import { koncowkaOkna, oknoSzczebla } from "./okna";
import { pozyskanyWTymSezonie } from "../aktualizacjaSwiata"; // #78: klub AI nie odsprzedaje świeżo pozyskanego
import { pelne, dodajPlotke, rozstrzygnijPlotki, tekstLicytacji, tekstZainteresowania, zrodloPlotki, kwotaPlotki } from "./plotki";
import { losRynku, type Rng } from "./los";
import { stanRynku, wiesc } from "./stan";
import { kwotaAI, warunkiAI, wykonajTransferAI, type WarunkiAI } from "./umowy";
import type { Licytacja, OfertaLic, StanRynku } from "./typy";
import type { Klub, StanGry, Zawodnik } from "../types";
import { czTer } from "../audyt2026/rodzaj";
import { opisWarunku } from "../przepisyTransferowe/warunkowe";
import { badaniaTransferuAI } from "../przepisyTransferowe/badania";
import { mnoznikSprzedazy, potrzebaSprzedazy, wagaSprzedazyZPotrzeby } from "../przepisyTransferowe/sprzedaz";

const aktywnyKlub = (k?: Klub) => !!k && !k.pozaLiga && !k.pozaPiramida && !k.wycofany && !k.rezerwaDla;
const wMojejLidze = (s: StanGry, k?: Klub) => !!k && k.poziom === s.kluby[s.mojKlub]?.poziom;

/** Czy zawodnik „robi” rynek na swoim szczeblu (wyróżnia się, młody talent albo ostatni rok umowy przy dobrej formie). */
function wyrozniaSie(s: StanGry, z: Zawodnik, k: Klub): number {
  const [lo, hi] = zakresUmiej(k.poziom);
  let w = 0;
  if (z.umiej >= hi - 3) w += 2 + (z.umiej - (hi - 3)) * 0.4;
  if (z.wiek <= 21 && z.potencjal >= hi + 3) w += 2;
  if (z.kontraktDo === s.sezon && z.umiej >= (lo + hi) / 2) w += 1;
  if (z.forma >= 2) w += 0.5;
  if ((z.wystawiony ?? 0) > 0) w += 2;
  if (z.prosiOTransfer) w += 1;
  return w;
}

/** Zainteresowane kluby (realne kierunki: wyżej / ten sam szczebel; rynek regionalny niżej). */
function chetni(s: StanGry, z: Zawodnik, sprz: Klub, r: Rng, ile: number): Klub[] {
  const bazowa = kwotaAI(s, z, sprz, sprz);
  const kand = Object.values(s.kluby).filter((k) => aktywnyKlub(k) && k.id !== sprz.id && k.id !== s.mojKlub
    && k.poziom >= sprz.poziom - 2 && k.poziom <= sprz.poziom && !blokadaZgloszenia(s, k.id, z) /* kadryLimity */
    && (sprz.poziom <= 4 || (k.woj ?? "") === (sprz.woj ?? "")) // od V ligi w dół rynek jest regionalny (ten sam ZPN)
    && k.kasa > bazowa * 0.8 && !!oknoSzczebla(s, k.poziom)
    && realnyTransfer(s, z, sprz, k) === "kupno");
  const out: Klub[] = [];
  for (let i = 0; i < ile && kand.length; i++) {
    const k = r.wazone(kand, (x) => (x.poziom < sprz.poziom ? 2.2 : 1) * ((x.woj ?? "") === (sprz.woj ?? "") ? 2 : 1) * (0.6 + x.renoma));
    if (!k) break;
    out.push(k); kand.splice(kand.indexOf(k), 1);
  }
  return out;
}

/** Nowe licytacje dnia (w otwartych oknach poszczególnych szczebli). */
export function noweLicytacjeDnia(s: StanGry): void {
  const st = stanRynku(s);
  if (st.lic.filter((l) => l.faza !== "koniec").length >= 14) return;
  const r = losRynku(s, st, "licytacje");
  const poziomy = s.ligi.map((l) => l.poziom).filter((p) => !!oknoSzczebla(s, p));
  if (!poziomy.length) return;
  const ile = r.int(0, 2) + (poziomy.some((p) => koncowkaOkna(s, p)) ? 1 : 0);
  const chron = chronieniZawodnicy(s);
  const zajeci = new Set(st.lic.filter((l) => l.faza !== "koniec").map((l) => l.z));
  for (let i = 0; i < ile; i++) {
    const p = r.wazone(poziomy, (x) => [6, 5, 4, 3, 2.5, 2, 1.5, 1, 1][x - 1] ?? 1)!;
    const kluby = (s.ligi[p - 1]?.kluby ?? []).map((id) => s.kluby[id]).filter((k) => aktywnyKlub(k) && k.zawodnicy.length > 17);
    if (!kluby.length) continue;
    const sprz = r.wazone(kluby, (k) => 1 + 3 * potrzebaSprzedazy(s, k).st)!; // 2.1.20 (P78): klub w potrzebie częściej wystawia zawodników
    const gr = sprz.id === s.mojKlub;
    const kand = sprz.zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && !z.macierzysty && !z.przyszlyKlub && !zajeci.has(z.id) && (gr || (!chron.has(z.id) && !pozyskanyWTymSezonie(s, z))));
    const z = r.wazone(kand, (x) => wyrozniaSie(s, x, sprz) + (gr ? 0 : wagaSprzedazyZPotrzeby(s, sprz, x)));
    if (!z) continue;
    if (gr && (s.oferty.some((o) => o.zawodnikId === z.id) || r.szansa(0.5))) continue; // gracz i tak dostaje oferty tygodniowo
    const kl = chetni(s, z, sprz, r, r.wazone([1, 2, 3, 4], (x) => [5, 4, 2, 0.7][x - 1])!);
    if (!kl.length) continue;
    const dzis = s.licznikDni ?? 0;
    const lic: Licytacja = { id: `l${dzis.toString(36)}${st.n.toString(36)}`, z: z.id, sprz: sprz.id, start: dzis, rozstrz: dzis + r.int(4, 9), kl: kl.map((k) => k.id), of: [], faza: "sondaz", ...(gr ? { gr: true } : {}) };
    st.lic.push(lic); zajeci.add(z.id);
    // prawdziwa plotka z sondażu (nie zawsze — część transferów dzieje się „po cichu”)
    if (r.szansa(sprz.poziom <= 3 ? 0.75 : 0.4)) {
      const { zr, w } = zrodloPlotki(sprz.poziom, r, true);
      const t = kl.length >= 2 && r.szansa(0.5) ? tekstLicytacji(s, z, kl.map((k) => k.nazwa), r) : tekstZainteresowania(s, z, kl[0], r, true, "sondaz");
      const pl = dodajPlotke(s, { z: z.id, t, zr, p: true, lic: lic.id, w, ...(gr ? { moj: true } : {}) });
      if (gr) wiesc(s, "g", `🗞 ${pl.zr[0].toUpperCase()}${pl.zr.slice(1)}: ${pl.t}`);
    }
  }
}

/** Wartość oferty w oczach sprzedającego (gotówka teraz najważniejsza). */
function wartoscOferty(s: StanGry, z: Zawodnik, o: OfertaLic): number {
  const raty = Math.max(1, o.raty ?? 1);
  return o.kw * (1 - 0.035 * (raty - 1)) + ((o.ods ?? 0) / 100) * wartosc(z) * 0.3 + (o.bon ?? 0) * 0.4;
}

/** Postęp licytacji: składanie ofert, rozstrzygnięcia. */
export function postepLicytacji(s: StanGry): void {
  const st = stanRynku(s);
  const dzis = s.licznikDni ?? 0;
  for (const l of st.lic) {
    if (l.faza === "koniec") continue;
    const z = s.zawodnicy[l.z], sprz = s.kluby[l.sprz];
    if (!z || !sprz || z.klubId !== sprz.id) { l.faza = "koniec"; l.wyn = "zostaje"; rozstrzygnijPlotki(s, l.id, false); continue; }
    const r = losRynku(s, st, `lic|${l.id}`);
    const okno = !!oknoSzczebla(s, sprz.poziom);
    // oferty: każdy zainteresowany składa swoją między 2. dniem a rozstrzygnięciem
    for (const kid of l.kl) {
      if (l.of.some((o) => o.k === kid)) continue;
      const k = s.kluby[kid]; if (!k) continue;
      if (dzis - l.start < 2 || !r.szansa(0.45 + (dzis >= l.rozstrz - 1 ? 1 : 0))) continue;
      const presja = 0.85 + r.f() * 0.3 + 0.07 * (l.kl.length - 1);
      const w: WarunkiAI | null = l.gr && jestAmatorem(z) // amator gracza: decyzję o zgodzie podejmuje gracz — oferta to ekwiwalent / „porozumienie”
        ? { kwota: z.wiek <= 23 ? ekwiwalentPZPN(z.wiek, k.poziom, s.ligi[k.poziom - 1]?.nazwa ?? "", ligaKlubuZawodnika(s, z)) || r.int(2, 10) * 100 : r.int(0, 10) * 100, typ: "kupno" }
        : warunkiAI(s, z, sprz, k, r, presja);
      if (!w) continue; // amator: klub macierzysty nie chce nawet rozmawiać
      l.of.push({ k: kid, kw: w.kwota, ...(w.ods ? { ods: w.ods } : {}), ...(w.bonus ? { bon: w.bonus.kwota, bw: w.bonus.war, ...(w.bonus.prog ? { bp: w.bonus.prog } : {}) } : {}), ...(w.raty ? { raty: w.raty } : {}), dz: dzis });
      l.faza = "oferty";
    }
    const czas = dzis >= l.rozstrz || !okno || koncowkaOkna(s, sprz.poziom);
    if (!czas) continue;
    if (l.gr) { doOfertGracza(s, l, z, sprz); continue; }
    rozstrzygnij(s, l, z, sprz, r);
  }
  // sprzątanie: zakończone starsze niż 21 dni
  st.lic = st.lic.filter((l) => l.faza !== "koniec" || dzis - l.rozstrz < 21);
}

function rozstrzygnij(s: StanGry, l: Licytacja, z: Zawodnik, sprz: Klub, r: Rng): void {
  l.faza = "koniec";
  const ask = kwotaAI(s, z, sprz, sprz) * (z.umiej >= zakresUmiej(sprz.poziom)[1] - 3 && (z.kontraktDo ?? 0) > s.sezon + 1 ? 1.2 : 1) * mnoznikSprzedazy(s, sprz, z); // 2.1.20 (P78): klub w potrzebie sprzedaje taniej
  const akcept = l.of.filter((o) => { const k = s.kluby[o.k]; return k && !!oknoSzczebla(s, k.poziom) && !!oknoSzczebla(s, sprz.poziom) /* #78: rejestracja tylko w oknie obu szczebli */ && k.kasa >= o.kw / Math.max(1, o.raty ?? 1) && (jestAmatorem(z) || wartoscOferty(s, z, o) >= ask * 0.9); })
    .sort((a, b) => wartoscOferty(s, z, b) - wartoscOferty(s, z, a));
  if (!akcept.length) {
    l.wyn = "zostaje"; rozstrzygnijPlotki(s, l.id, false);
    if (l.of.length && wMojejLidze(s, sprz)) wiesc(s, "l", `🚫 ${pelne(z)} zostaje w klubie ${sprz.nazwa} — ${l.of.length > 1 ? "żadna z ofert nie była wystarczająca" : `oferta ${dopKlubu(s.kluby[l.of[0].k]?.nazwa ?? "klubu")} za niska`}.`);
    return;
  }
  // wybór zawodnika/agenta wśród ofert w granicach 10% najlepszej
  const najl = wartoscOferty(s, z, akcept[0]);
  const bliskie = akcept.filter((o) => wartoscOferty(s, z, o) >= najl * 0.9);
  const interes = z.agent ? profilAgenta(z.agent).interes : "wyzej";
  const wyb = r.wazone(bliskie, (o) => { const k = s.kluby[o.k]!; return 1 + (interes === "wyzej" ? (sprz.poziom - k.poziom) * 1.5 : 0) + (interes === "region" && (k.woj ?? "") === (sprz.woj ?? "") ? 2 : 0) + (interes === "pieniadze" ? (o.kw / Math.max(1, najl)) * 2 : 0) + k.renoma; }) ?? bliskie[0];
  const kupiec = s.kluby[wyb.k]!;
  const w: WarunkiAI = { kwota: wyb.kw, typ: jestAmatorem(z) ? (wyb.kw > 0 && z.wiek <= 23 ? "ekwiwalent" : wyb.kw > 0 ? "zgoda" : "wolny") : wyb.kw > 0 ? "kupno" : "wolny", ...(wyb.ods ? { ods: wyb.ods } : {}), ...(wyb.raty ? { raty: wyb.raty } : {}), ...(wyb.bon ? { bonus: { kwota: wyb.bon, war: wyb.bw ?? "mecze", prog: wyb.bw === "awans" || wyb.bw === "kadra" ? undefined : wyb.bp ?? 15 } } : {}) };
  { const b = badaniaTransferuAI(s, z, kupiec.id, w.kwota, `lic|${l.id}`); // 2.1.18 (P54): badania przed rejestracją
    if (!b) { l.wyn = "zostaje"; rozstrzygnijPlotki(s, l.id, false); if (wMojejLidze(s, sprz) || wMojejLidze(s, kupiec)) wiesc(s, "l", `🩺 ${kupiec.nazwa} ${czTer(kupiec.nazwa, "rezygnuje", "rezygnują")} z ${dopOsoby(z)} po badaniach medycznych.`); return; }
    w.kwota = b.kwota; }
  wykonajTransferAI(s, z, sprz, kupiec, w, r);
  l.wyn = kupiec.id; rozstrzygnijPlotki(s, l.id, true);
  const glosny = wyb.kw >= 400_000 || l.of.length >= 3;
  const dod = [wyb.ods ? `${wyb.ods}% od następnego transferu` : "", wyb.raty ? `w ${wyb.raty} ratach` : "", wyb.bon ? `bonus ${zl(wyb.bon)} ${opisWarunku({ war: wyb.bw ?? "mecze", prog: wyb.bp })}` : ""].filter(Boolean).join(", ");
  const t = `🔨 ${l.of.length >= 2 ? `Licytację o ${bierOsoby(z)} (${l.of.length} ${l.of.length >= 5 ? "ofert" : "oferty"}) wygrywa ${kupiec.nazwa}` : `${pelne(z)} przechodzi ${zKlubu(sprz.nazwa)} do ${dopKlubu(kupiec.nazwa)}`} — ${wyb.kw > 0 ? kwotaPlotki(wyb.kw).replace(/^ok\. /, "") : "bez kwoty odstępnego"}${dod ? ` (${dod})` : ""}.`;
  if (wMojejLidze(s, sprz) || wMojejLidze(s, kupiec)) wiesc(s, "l", t); else if (glosny) wiesc(s, "sw", t);
}

/** Licytacja o zawodnika gracza: oferty trafiają do s.oferty (decyzja w zakładce Transfery). */
function doOfertGracza(s: StanGry, l: Licytacja, z: Zawodnik, sprz: Klub): void {
  l.faza = "koniec"; l.wyn = "gracz";
  const of = l.of.filter((o) => s.kluby[o.k] && !s.oferty.some((x) => x.zawodnikId === z.id && x.klubId === o.k));
  if (!of.length) { rozstrzygnijPlotki(s, l.id, false); return; }
  for (const o of of) s.oferty.push({ zawodnikId: z.id, klubId: o.k, kwota: o.kw, waznaDo: s.kolejka + 2, odDnia: s.licznikDni, licytacja: l.id,
    ...(o.ods ? { odsprzedazProc: o.ods } : {}), ...(o.bon ? { bonus: { kwota: o.bon, war: o.bw ?? "mecze", ...(o.bw === "awans" || o.bw === "kadra" ? {} : { prog: o.bp ?? 15 }) } } : {}) });
  const naj = [...of].sort((a, b) => b.kw - a.kw)[0];
  wiesc(s, "g", of.length >= 2
    ? `🔨 Licytacja o ${bierOsoby(z)}: ${of.length} ${of.length >= 5 ? "ofert" : "oferty"} (${of.map((o) => s.kluby[o.k]!.nazwa).join(", ")}) — najwyższa ${zl(naj.kw)}. Decyzja w zakładce Transfery.`
    : `📨 ${s.kluby[naj.k]!.nazwa} ${czTer(s.kluby[naj.k]!.nazwa, "składa", "składają")} ofertę za ${pelne(z)}: ${zl(naj.kw)}${naj.ods ? ` + ${naj.ods}% od następnego transferu` : ""}${naj.bon ? ` + bonus ${zl(naj.bon)}` : ""}. Decyzja w zakładce Transfery.`, true);
}

export type { StanRynku };
