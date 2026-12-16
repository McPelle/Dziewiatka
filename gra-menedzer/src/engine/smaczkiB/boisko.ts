// 26 — Pogoda, stan boiska, odwołane mecze i walkowery z perspektywy zawodnika (2.0.6 B). Rozbudowa istniejących
// mechanizmów (bez dublowania): pogoda dnia — engine/pogoda (pogodaDniaKlubu), przełożenia z powodu aury i zaległe mecze
// — sezon.ts (`s.zaleglosc`), walkowery — wyniki ligi (`walkower`) i generatorDyscypliny. Tu: co to znaczy dla zawodnika
// (dzień bez meczu, środowy zaległy mecz, trening na sztucznej murawie / w balonie zimą, ryzyko urazu na zmarzniętym
// gruncie w klubach bez podgrzewanej płyty, dobór obuwia), wpisy w dzienniku. Oba tryby — te same zdarzenia.
import type { StanGry, Zawodnik } from "../types";
import { pogodaDniaKlubu } from "../pogoda/index";
import { losujUraz, nadajUraz } from "../urazy";
import { dataB, dzienB, logB, losB, pelne, wSeniorach } from "./stan";
import { tekstB } from "./rozmowy";
import type { OsobaB } from "./typy";
import { przyNowejGrze } from "../resetModulow";

let memo: { k: string; v: { tGrunt: number; opis: string } | null } = { k: "", v: null };
przyNowejGrze(() => { memo = { k: "", v: null }; }); // łatka 1.19 (pkt 21): bez pamięci poprzedniej gry (pogoda dnia klubu)
/** Pogoda dnia w mieście klubu (pamięć na jeden dzień i klub — kadra liczy ją raz). */
function pogodaB(s: StanGry, klubId: string): { tGrunt: number; opis: string } | null {
  const k = `${klubId}|${s.sezon}|${dzienB(s)}|${s.kolejka}|${s.dzien ?? 0}|${(s as { ziarnoPogody?: number }).ziarnoPogody ?? 0}`;
  if (memo.k !== k) { let v: { tGrunt: number; opis: string } | null = null; try { const p = pogodaDniaKlubu(s, klubId); v = { tGrunt: p.tGrunt, opis: p.opis }; } catch { /* pogoda niedostępna */ } memo = { k, v }; }
  return memo.v;
}
/** Rada na obuwie i nawierzchnię (UI): mróz → sztuczna murawa/balon i buty AG/TF; deszcz → wkręty (SG). */
export function radaNawierzchni(tGrunt: number, opis: string): string {
  if (tGrunt <= -2) return "zmarznięty grunt — trening na sztucznej murawie albo w balonie, buty na sztuczną trawę (AG/TF), dłuższa rozgrzewka";
  if (/deszcz|ulew|burz/i.test(opis)) return "mokra, miękka płyta — korki wkręcane (SG), krótkie podania po ziemi";
  if (/upał|skwar/i.test(opis)) return "upał — nawadnianie, przerwy na schłodzenie, lżejsze zajęcia";
  return "dobre warunki — zwykłe korki (FG)";
}

export function boiskoDnia(s: StanGry, z: Zawodnik, o: OsobaB): void {
  const k = z.klubId ? s.kluby[z.klubId] : undefined; if (!k || !wSeniorach(s, z)) return;
  // przełożony mecz klubu (sezon.ts: zaległość rośnie przy przełożeniu z powodu aury)
  const zal = z.klubId === s.mojKlub ? (s.zaleglosc ?? 0) : 0;
  if (o.zalegl != null && zal > o.zalegl) {
    const opis = pogodaB(s, k.id)?.opis ?? "płyta nie nadaje się do gry";
    logB(s, o, 26, "🌧", tekstB(s, "boisko_przelozony", `prz|${z.id}|${s.sezon}|${s.kolejka}|${zal}`, { imie: pelne(z), warunki: opis }), 2);
  }
  o.zalegl = zal;
  // walkower w ostatniej kolejce ligi zawodnika
  const lg = s.ligi[k.poziom - 1]; const kol = s.kolejka - 1;
  const w = kol >= 0 ? lg?.wyniki?.[kol]?.find((x) => (x.dom === k.id || x.gosc === k.id) && x.walkower) : undefined;
  if (w) {
    const klucz = `wo|${s.sezon}|${kol}`;
    if (!o.swieta.includes(klucz)) { o.swieta.push(klucz); logB(s, o, 26, "🏳️", tekstB(s, "boisko_walkower", `wo|${z.id}|${s.sezon}|${kol}`, { imie: pelne(z) }), 2); }
  }
  // zimą: trening na zmarzniętym gruncie
  const d = dataB(s); if (d.getMonth() >= 3 && d.getMonth() <= 9) return;
  if (s.okres && s.okres.dzien < s.okres.dniUrlopu) return;
  const p = pogodaB(s, k.id); if (!p) return; const tg = p.tGrunt, opis = p.opis;
  if (tg > -2) return;
  const r = losB(s, "zima", z.id, dzienB(s));
  if (r.szansa(0.12)) logB(s, o, 26, "🥶", `${tekstB(s, "boisko_zima", `zim|${z.id}|${dzienB(s)}`, { imie: pelne(z) })} (${opis})`);
  const podgrzewana = k.poziom <= 2;
  if (!podgrzewana && z.kontuzja <= 0 && r.szansa(tg <= -6 ? 0.004 : 0.002)) {
    const u = losujUraz(s, z, { lekki: true, murawa: "sztuczna" }); const dni = Math.min(u.dni, 12); nadajUraz(s, z, u.typ, dni);
    logB(s, o, 26, "🤕", `Zmarznięta płyta: ${u.typ} na treningu — ${dni} dni przerwy.`, 3);
  }
}
