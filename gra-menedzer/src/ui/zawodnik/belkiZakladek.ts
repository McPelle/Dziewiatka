// Belki zakładek kariery zawodnika (łatka 1.16, #69) — te same nagłówki co w karierze menedżera: karta-belka
// ds/ekrany NaglowekZakladki (barwy klubu, kafel ikony, nadtytuł wersalikami, tytuł, pasek 2–4 liczb). Tu TYLKO dane
// (czysta funkcja bez react-native — sprawdza ją tester parytetu, sekcja 25); rysuje KarieraZawodnika.tsx.
// Liczby wyłącznie z silnika wspólnego dla obu trybów (karieraZawodnika/selektory, kontrakty, rozglos) — bez własnych reguł.
import { ovrTxt } from "../format";
import { naMiesiac } from "../../engine/przepisyKadrowe/pensje"; // punkt 43 (#19): pensje w zł/mies.
import type { StanGry } from "../../engine/types";
import { profilZawodnika, decyzjaTrenera, statystykiSezonu, statystykiKariery, dziennikZawodnika } from "../../engine/karieraZawodnika/selektory";
import { kzStan, mojZawodnik } from "../../engine/karieraZawodnika/wspolne";
import { portfelZawodnika } from "../../engine/kontrakty/portfel";
import { ofertyZawodnika } from "../../engine/kontrakty/oferty";
import { mandatAgenta } from "../../engine/kontrakty/agent";
import { NAZWA_TYPU, typKontraktu } from "../../engine/kontrakty/przepisy";
import { widokMediow, widokSponsora, widokKadry } from "../../engine/rozglos";
import { kwotaSkrot } from "../ds/kwota";
import { DZIALY_ZAWODNIKA, MENU_ZAWODNIKA, MENU_PO_KARIERZE, type ZakZawodnika } from "../ds/menuKariery";

export interface LiczbaBelki { e: string; v: string | number; kolor?: string }
export interface BelkaZakladki { nadtytul: string; tytul: string; podtytul?: string; ikona: string; statystyki: LiczbaBelki[] }

const ZIELONY = "#3fd47f", ZOLTY = "#ffce47", CZERWONY = "#ff6470";
const PL = (x: number, m = 1) => x.toFixed(m).replace(".", ",");
/** forma ze znakiem, bez „−0,0” */
const formaTxt = (x: number) => { const r = Math.round(x * 10) / 10; return r > 0 ? `+${PL(r)}` : r < 0 ? PL(r).replace("-", "−") : "0,0"; };
const sezonTxt = (r: number) => `${r}/${String((r + 1) % 100).padStart(2, "0")}`;
const liczba = (n: number) => (n >= 1e6 ? `${PL(n / 1e6)} mln` : n >= 1e4 ? `${Math.round(n / 1000)} tys.` : String(n));
const STATUS: Record<string, [string, string]> = { XI: ["XI", ZIELONY], lawka: ["Ławka", ZOLTY], pozaKadra: ["Poza", "#ff9f43"], kontuzja: ["Uraz", CZERWONY], zawieszenie: ["Pauza", CZERWONY], zaMlody: ["Młody", "#9db0c6"], niedostepny: ["—", CZERWONY] };
/** Zakładki, które mają już własny nagłówek wspólny z menedżerem (Tabela = ten sam ekran Tabela z belką ligi). */
export const ZAKLADKI_Z_WLASNA_BELKA: ZakZawodnika[] = ["tabela"];

function nazwaIIkona(zak: ZakZawodnika): [string, string] {
  const d = DZIALY_ZAWODNIKA.find((x) => x.key === zak); if (d) return [d.nazwa, d.ikona];
  const m = [...MENU_ZAWODNIKA, ...MENU_PO_KARIERZE].find((x) => x[0] === zak); if (m) return [m[2], m[1]];
  return [zak, "⚽"];
}

/** Dane belki zakładki kariery zawodnika (null = zakładka ma własny wspólny nagłówek). Bez zmian stanu. */
export function belkaZakladkiZawodnika(s: StanGry, zak: ZakZawodnika): BelkaZakladki | null {
  if (ZAKLADKI_Z_WLASNA_BELKA.includes(zak)) return null;
  const kz = kzStan(s); const klub = s.kluby[s.mojKlub];
  const z = s.zawodnicy[kz.zawodnikId] ?? s.poKarierze?.zawodnik ?? mojZawodnik(s); // po karierze: ta sama osoba
  const [nazwa, ikona] = nazwaIIkona(zak);
  const sez = sezonTxt(s.sezon);
  const sumaSez = () => statystykiSezonu(s).suma;
  const nota = (n: number | null) => ({ v: n != null ? PL(n, 2) : "—", kolor: n == null ? undefined : n >= 7 ? ZIELONY : n >= 6 ? ZOLTY : CZERWONY });
  const druzyna = kz.druzyna === "seniorzy" ? "Seniorzy" : kz.druzyna === "U17" ? "U-17" : "U-19";
  const baza = { nadtytul: `Sezon ${sez}`, tytul: nazwa, podtytul: `${klub?.nazwa ?? ""} · ${druzyna}`, ikona };
  switch (zak) {
    case "wiecej": {
      const p = portfelZawodnika(s, z.id);
      return { nadtytul: "Centrum zawodnika", tytul: `${z.imie} ${z.nazwisko}`, podtytul: "Wszystkie działy w jednym miejscu", ikona: "⋯",
        statystyki: [{ e: "Działy", v: DZIALY_ZAWODNIKA.length }, { e: "Portfel", v: kwotaSkrot(p.saldo), kolor: p.saldo < 0 ? CZERWONY : ZIELONY }, { e: "Sezon", v: sez }] };
    }
    case "kalendarz": case "mecze": {
      const t = sumaSez();
      return { ...baza,
        statystyki: [{ e: "Mecze", v: t.mecze }, { e: zak === "mecze" ? "Minuty" : "W XI", v: zak === "mecze" ? t.minuty : t.wXI }, { e: "Gole", v: t.gole }, { e: "Śr. nota", ...nota(t.srNota) }] };
    }
    case "zawodnik": {
      const p = profilZawodnika(s);
      return { ...baza, nadtytul: p.pozycja, tytul: "Mój zawodnik", podtytul: `${p.status} · ${p.liga}`,
        statystyki: [{ e: "OVR", v: ovrTxt(p.ovr), kolor: ZOLTY }, { e: "Forma", v: formaTxt(p.forma), kolor: p.forma > 0.3 ? ZIELONY : p.forma < -0.3 ? CZERWONY : undefined },
          { e: "Kondycja", v: `${p.kondycja}%`, kolor: p.kondycja >= 85 ? ZIELONY : p.kondycja >= 65 ? ZOLTY : CZERWONY }, { e: "Wartość", v: kwotaSkrot(p.wartoscRynkowa.zl) }] };
    }
    case "szatnia": {
      const d = decyzjaTrenera(s); const [st, kol] = STATUS[d.status] ?? ["—", undefined as unknown as string];
      return { ...baza, podtytul: `Trener ${d.trener} · ${klub?.nazwa ?? ""}`,
        statystyki: [{ e: "Status", v: st, kolor: kol }, { e: "Hierarchia", v: d.rywaleNaPozycji ? `${d.miejsceWHierarchii}/${d.rywaleNaPozycji}` : "—" }, { e: "Morale", v: Math.round(z.morale) }, { e: "Forma", v: formaTxt(z.forma) }] };
    }
    case "kontrakt": {
      const p = portfelZawodnika(s, z.id); const of = ofertyZawodnika(s, z.id).filter((o) => !["zrealizowana", "odrzucona", "wygasla"].includes(o.etap));
      return { ...baza, podtytul: `${NAZWA_TYPU[typKontraktu(z)]} · ${klub?.nazwa ?? ""}`,
        statystyki: [{ e: "Pensja/mies.", v: z.pensja ? kwotaSkrot(naMiesiac(s, z.pensja, z.klubId ? s.kluby[z.klubId]?.poziom : undefined)) : "—" }, { e: "Portfel", v: kwotaSkrot(p.saldo), kolor: p.saldo < 0 ? CZERWONY : ZIELONY }, { e: "Oferty", v: of.length, kolor: of.length ? ZOLTY : undefined }, { e: "Agent", v: mandatAgenta(s, z) ? "Tak" : "Nie" }] };
    }
    case "media": {
      const w = widokMediow(s, z.id);
      return { ...baza, podtytul: w ? `${w.serwis} · ${w.handle}` : baza.podtytul,
        statystyki: w ? [{ e: "Obserwujący", v: liczba(w.obs) }, { e: "Popularność", v: w.pop, kolor: w.pop >= 60 ? ZIELONY : w.pop >= 30 ? ZOLTY : undefined }, { e: "Fan-klub", v: w.fanklub ? liczba(w.fanklub.czlonkowie) : "—" }] : [] };
    }
    case "sponsor": {
      const w = widokSponsora(s, z.id); const u = w?.umowa;
      return { ...baza, podtytul: u ? u.marka : "Bez umowy sprzętowej",
        statystyki: u ? [{ e: "Kwota/rok", v: kwotaSkrot(u.kwotaRok) }, { e: "Wypłacono", v: kwotaSkrot(u.wyplacono) }, { e: "Naruszenia", v: `${u.naruszenia}/3`, kolor: u.naruszenia ? CZERWONY : undefined }] : [] };
    }
    case "kadra": {
      const w = widokKadry(s, z.id);
      return { ...baza, podtytul: w ? w.status.tekst : baza.podtytul, statystyki: [] };
    }
    case "dziennik": {
      const k = statystykiKariery(s).suma;
      return { ...baza, statystyki: [{ e: "Wpisy", v: dziennikZawodnika(s, 999).length }, { e: "Mecze", v: k.mecze }, { e: "Gole", v: k.gole }, { e: "Śr. nota", ...nota(k.srNota) }] };
    }
    case "poKarierze": {
      const k = statystykiKariery(s).suma;
      return { ...baza, nadtytul: "Kariera zakończona", podtytul: `${z.imie} ${z.nazwisko} · ${z.wiek} l.`, statystyki: [{ e: "Mecze", v: k.mecze }, { e: "Gole", v: k.gole }, { e: "Asysty", v: k.asysty }, { e: "Śr. nota", ...nota(k.srNota) }] };
    }
    default: {
      const t = sumaSez();
      return { ...baza, statystyki: [{ e: "Wiek", v: z.wiek }, { e: "Mecze", v: t.mecze }, { e: "Gole", v: t.gole }] };
    }
  }
}
