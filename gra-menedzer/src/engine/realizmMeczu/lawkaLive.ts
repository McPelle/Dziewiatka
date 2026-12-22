// Ławka i trener w meczu na żywo: kartki dla osób funkcyjnych (Przepis 12 IFAB od 2019/20 — żółta/czerwona dla członków
// sztabu; gdy winnego nie da się wskazać, kartkę dostaje pierwszy trener), reakcje ławek na gole i decyzje sędziego,
// trener gracza na trybunach (czerwona kartka w meczu albo kara zakazu ławki z generatora dyscypliny).
// Zdarzenia strefy technicznej z generatorUbioru/lawka.ts (zdarzenieStrefy — deterministyczne) — tu tylko kontekst
// emocji (wynik, czerwone, derby, sporne decyzje) i słowa dopasowane do obsady (sędzia techniczny albo sam główny).
import { zdarzenieStrefy, NAZWA_ROLI_SZTABU } from "../generatorUbioru";
import { Los } from "../generatorSwiata/los";
import { krotkiKartkiSztabu, POWODY_SZTABU } from "../przepisyIfab/sztab";
import { dopKlubu } from "../odmiana";
import type { Komentarz, MeczLive } from "../meczNaZywo";
import type { StanGry } from "../types";
import type { OprawaSzczebla, StanRealizmu } from "./typy";

/** Czy trener gracza odbywa w tym meczu karę zakazu ławki (mecz ligowy, kara nałożona we wcześniejszej kolejce). */
export function zakazLawkiTeraz(s: StanGry, m: MeczLive): boolean {
  if (m.puchar) return false;
  try {
    const D = (s as StanGry & { dyscyplina?: { trener?: { zakaz: number; odKolejki: number } } }).dyscyplina;
    return (D?.trener?.zakaz ?? 0) > 0 && (D?.trener?.odKolejki ?? -1) < s.kolejka; // stan generatora dyscypliny (bez importu — brak cykli)
  } catch { return false; }
}

const imieTrenera = (s: StanGry, klubId: string) => {
  if (klubId === s.mojKlub) return s.trener ? `trener ${s.trener}` : "trener";
  const k = s.kluby[klubId]; return k?.trenerNazwisko ? `trener ${k.trenerImie ? `${k.trenerImie} ` : ""}${k.trenerNazwisko}` : "trener";
};

/** Wpisy ławki w bieżącej minucie. */
export function wpisyLawki(s: StanGry, m: MeczLive, R: StanRealizmu, op: OprawaSzczebla | undefined, minTxt: string): Komentarz[] {
  const out: Komentarz[] = [];
  if (m.karne) return out;
  const L = new Los("lawka", m.dom.klubId, m.gosc.klubId, s.sezon, s.kolejka, m.polowa, m.min);
  const klucz = `${s.sezon}:${s.kolejka}:${m.dom.klubId}:${m.gosc.klubId}`;
  const techniczny = !!op?.techniczny;
  // start: trener gracza na trybunach (kara)
  if (m.polowa === 1 && m.min === 1 && !R.uzyte.includes("lawka:kara") && zakazLawkiTeraz(s, m)) {
    R.uzyte.push("lawka:kara"); R.trenerNaTrybunach = "kara";
    out.push({ min: minTxt, typ: "taktyka", strona: m.moja, tekst: `🪑 Trener ${s.trener ?? ""} odbywa karę zakazu ławki — mecz ogląda z trybuny, drużynę z linii prowadzi asystent. Okrzyki z ławki niedostępne; zmiany przekazujesz asystentowi przez kierownika drużyny.`.replace("Trener  ", "Trener ") });
  }
  // nowe gole: reakcja ławek (rzadko — nie każdy gol)
  for (let i = R.wid.gole; i < m.gole.length; i++) {
    const g = m.gole[i]; const strzelil = g.klubId, stracil = strzelil === m.dom.klubId ? m.gosc.klubId : m.dom.klubId;
    if (L.szansa(0.45)) {
      const roz = (strzelil === m.dom.klubId ? m.gd - m.gg : m.gg - m.gd);
      const t = roz === 0 ? `🙌 Cała ławka ${dopKlubu(s.kluby[strzelil].nazwa)} wybiega do linii — wyrównanie! ${imieTrenera(s, strzelil)} zaciska pięści.` :
        roz === 1 && m.min >= 80 ? `🙌 Ławka ${dopKlubu(s.kluby[strzelil].nazwa)} wpada na boisko, sędzia${techniczny ? " techniczny" : ""} odsyła rezerwowych do strefy.` :
        L.z([`🧥 ${imieTrenera(s, stracil)} rzuca notesem o ławkę, asystent coś mu tłumaczy.`, `🧥 ${imieTrenera(s, stracil)} od razu woła obrońców do linii i pokazuje, jak mają się ustawić.`, `🙌 Rezerwowi ${dopKlubu(s.kluby[strzelil].nazwa)} skaczą w strefie rozgrzewki.`]);
      out.push({ min: minTxt, typ: "taktyka", tekst: t.replace(/^(\S+) (\p{Ll})/u, (_, a, b) => `${a} ${b.toUpperCase()}`) });
    }
  }
  R.wid.gole = m.gole.length;
  // strefa techniczna: kartki dla sztabu (obie ławki)
  if (!m.koniec && R.ileLawki < 4) {
    const spornie = m.komentarz.slice(0, 4).some((c) => c.typ === "var" || /sporn|kontrowers|protest/i.test(c.tekst));
    for (const z of [m.dom, m.gosc]) {
      const roz = z === m.dom ? m.gd - m.gg : m.gg - m.gd;
      if (z.klubId === s.mojKlub && R.trenerNaTrybunach) continue; // gracz nie stoi przy linii
      const czerw = m.kartki.filter((k) => k.klubId === z.klubId && k.typ === "czerwona" && m.min - k.min <= 3).length;
      const emocje = Math.min(1, 0.35 + (roz < 0 && roz >= -1 ? 0.25 : 0) + (czerw ? 0.3 : 0) + (m.bezp?.derby ? 0.15 : 0) + (spornie ? 0.3 : 0) + (m.min >= 75 ? 0.1 : 0));
      const zd = zdarzenieStrefy(klucz, z.klubId, m.polowa * 1000 + m.min, emocje);
      if (!zd) continue;
      if (R.kartkiSztabu.some((k) => k.klubId === z.klubId && k.typ === "czerwona" && (k.kto === zd.kto))) continue;
      const kto = zd.kto === "trener" ? imieTrenera(s, z.klubId) : NAZWA_ROLI_SZTABU[zd.kto];
      const druga = zd.typ === "zolta" && R.kartkiSztabu.some((k) => k.klubId === z.klubId && k.kto === zd.kto && k.typ === "zolta");
      const typ = druga ? "czerwona" as const : zd.typ;
      const powod = L.z([...POWODY_SZTABU[typ]]); // P7: wspólne powody z meczem symulowanym (przepisyIfab/sztab)
      R.kartkiSztabu.push({ min: m.min, klubId: z.klubId, kto: zd.kto, typ, powod, ...(druga ? { dwieZolte: true } : {}) }); R.ileLawki++;
      const kl = dopKlubu(s.kluby[z.klubId].nazwa);
      const wzywa = techniczny ? "Sędzia techniczny wzywa głównego do ławki" : "Sędzia podbiega do ławki";
      const tekst = typ === "upomnienie" ? `🗣 ${wzywa} ${kl} — ustne upomnienie (${powod}).`
        : typ === "zolta" ? `🟨 ${wzywa} ${kl}: żółta kartka dla ${zd.kto === "trener" ? "trenera" : NAZWA_ROLI_SZTABU[zd.kto].replace(/^asystent/, "asystenta")} — ${powod}.`
        : `🟥 ${druga ? "Druga żółta, w konsekwencji czerwona" : "Czerwona kartka"} dla ${zd.kto === "trener" ? "trenera" : NAZWA_ROLI_SZTABU[zd.kto].replace(/^asystent/, "asystenta")} ${kl} (${powod}) — ${kto} musi opuścić strefę techniczną i dokończy mecz z trybun.`;
      out.push({ min: minTxt, typ: "kartka", strona: z === m.dom ? "dom" : "gosc", tekst });
      if (typ !== "upomnienie" && (zd.kto === "trener" || zd.kto === "asystent")) (m.przepisy ??= []).push({ min: m.polowa === 1 ? Math.min(45, m.min) : m.min, klubId: z.klubId, zawodnikId: "", opis: krotkiKartkiSztabu(typ, zd.kto, kl, powod) }); // P7: protokół (relacja 4 karier)
      if (typ === "czerwona" && zd.kto === "trener" && z.klubId === s.mojKlub) { R.trenerNaTrybunach = "czerwona"; out.push({ min: minTxt, typ: "taktyka", strona: m.moja, tekst: "🪑 Jesteś na trybunach — okrzyki z linii niedostępne, zmiany przekazuje asystent. Wydział Dyscypliny zajmie się sprawą po meczu." }); }
    }
  }
  // reakcja ławki rywala na decyzję VAR / sporną sytuację (opis, bez kartki)
  if (!m.koniec && R.ileLawki < 6 && m.komentarz[0]?.min === minTxt && m.komentarz[0]?.typ === "var" && L.szansa(0.5)) {
    out.push({ min: minTxt, typ: "taktyka", tekst: L.z(["📺 Obie ławki stoją przy linii i patrzą w stronę sędziego — czekają na decyzję.", "📺 Asystent trenera pokazuje coś na tablecie, trener rozkłada ręce."]) });
    R.ileLawki++;
  }
  return out;
}
