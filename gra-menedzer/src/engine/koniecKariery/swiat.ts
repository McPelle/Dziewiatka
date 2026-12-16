// Koniec kariery (2.0.5) — emerytury świata (wołane z sezon.ts: nowySezon dla KAŻDEGO klubu): pożegnanie i ceremonia
// w klubie gracza, wybór ścieżki po karierze (ta sama funkcja wag co propozycje dla postaci gracza), wejście byłego
// zawodnika do sztabu klubu gracza (trener juniorów / trener bramkarzy akademii, skaut, dyrektor sportowy) i archiwum.
// W karierze zawodnika „klub gracza” = klub postaci, więc koledzy z drużyny odchodzą według tych samych reguł.
import { notujEmeryture } from "../kronikaSwiata/stan";
import type { Klub, StanGry, Zawodnik } from "../types";
import { imieINazwisko, dopOsoby } from "../odmiana";
import { odm } from "../losuj";
import { ustawWygladOsoby } from "../wygladOsoby";
import { rzut } from "./decyzja";
import { ceremoniaPozegnania, dorobekKariery, dorobekWKlubie, statusZasluzonego } from "./ceremonia";
import { rolaWSztabie, sciezkaAI, SCIEZKI, wejdzDoSztabu } from "./sciezki";
import type { OcenaKonca, PowodKonca } from "./typy";

const POWOD: Record<string, PowodKonca> = { wiek: "wiek", kontuzje: "kontuzje", forma: "forma", oferty: "brakOfert", rodzina: "rodzina" };
const OPIS_POWODU: Record<PowodKonca, string> = { wybor: "decyzja zawodnika", wiek: "wiek", kontuzje: "kontuzje", forma: "spadek formy", brakOfert: "brak ofert", rodzina: "sprawy rodzinne i praca", orzeczenie: "orzeczenie lekarza", propozycjaKlubu: "propozycja klubu" };

/** Zawodnik świata kończy karierę (już usunięty z kadry przez sezon.ts). Zwraca wiadomości dla gracza (klub gracza). */
export function emeryturaSwiata(s: StanGry, z: Zawodnik, k: Klub, o: OcenaKonca): string[] {
  const moj = k.id === s.mojKlub;
  notujEmeryture(s, z, k); // łatka 1.13: kronika żywego świata (przegląd po sezonie)
  const powod: PowodKonca = o.twardy === "orzeczenie" ? "orzeczenie" : POWOD[o.glowny] ?? "wiek";
  const st = statusZasluzonego(z, k);
  const poziomMax = Math.min(k.poziom, ...(z.kariera ?? []).map((w) => Object.values(s.kluby).find((x) => x.nazwa === w.klub)?.poziom ?? 99));
  const sciezka = sciezkaAI(z, poziomMax, st.zasluzony, s.sezon);
  const c = dorobekKariery(z), w = dorobekWKlubie(z, k);
  const out: string[] = [];
  let doSztabu: string | undefined;
  if (moj) {
    const bramki = z.poz !== "BR" && c.gole > 0 ? `, ${odm(c.gole, "gol", "gole", "goli")}` : "";
    const dorobek = c.mecze > 0 ? ` W karierze ${odm(c.mecze, "mecz", "mecze", "meczów")}${bramki} w ${c.klubow} ${c.klubow === 1 ? "klubie" : "klubach"}.` : "";
    out.push(st.legenda
      ? `🎖 ${imieINazwisko(z)} (${z.wiek} l., ${z.poz}) kończy karierę — ${z.wychowanek === k.nazwa ? "wychowanek i legenda klubu" : "legenda"}.${dorobek} Powód: ${OPIS_POWODU[powod]}. Dziękujemy!`
      : `👋 ${imieINazwisko(z)} (${z.wiek} l., ${z.poz}) zakończył piłkarską karierę (${OPIS_POWODU[powod]}).${dorobek}`);
    const cer = ceremoniaPozegnania(s, z, k);
    if (cer.meczPozegnalny) {
      s.zaufanieKibicow = Math.min(100, (s.zaufanieKibicow ?? 60) + (st.legenda ? 8 : 3));
      out.push(`🎇 Mecz pożegnalny ${dopOsoby(z)} przy kompletnych trybunach.${cer.zastrzezonyNumer ? ` Numer ${cer.zastrzezonyNumer} zostaje zastrzeżony.` : ""}`, ...cer.opisy);
    }
    // nowy etap: były zawodnik w sztabie klubu (ten sam personel co u menedżera)
    const rola = rolaWSztabie(sciezka, z);
    if (rola) {
      const id = wejdzDoSztabu(s, z, rola, k, { mecze: w.mecze, od: w.od || undefined, legenda: st.legenda });
      if (id) { doSztabu = rola; out.push(`🤝 ${imieINazwisko(z)} zostaje w klubie — ${rola === "skaut" ? "jako skaut" : rola === "dyrektorSportowy" ? "jako dyrektor sportowy" : rola === "bramkarzyAkademii" ? "jako trener bramkarzy w akademii" : "jako trener w akademii (łącznik z pierwszą drużyną)"}. Znajdziesz go w sztabie.`); }
    }
    if (!doSztabu && st.legenda && z.wychowanek === k.nazwa && (k.akademia ?? 1) < 5 && rzut(`akademia|${z.id}|${s.sezon}`) < 0.6) {
      k.akademia = (k.akademia ?? 1) + 1;
      out.push(`🎓 ${imieINazwisko(z)} zostaje w klubie jako trener-wychowanek w akademii — poziom szkolenia młodzieży rośnie.`);
    }
    if (!doSztabu && sciezka !== "wyjscie" && sciezka !== "rekreacja") out.push(`➡ ${imieINazwisko(z)}: nowa droga — ${SCIEZKI[sciezka].nazwa.toLowerCase()}.`);
  }
  (s.emerytury ??= []).push({ id: z.id, imie: z.imie, nazwisko: z.nazwisko, dna: z.dna, wiek: z.wiek, poz: z.poz, klub: k.nazwa, klubId: k.id, poziom: k.poziom, sezon: s.sezon, powod, sciezka, mecze: c.mecze, zasluzony: st.zasluzony, ...(doSztabu ? { doSztabu } : {}) });
  if (s.emerytury.length > 400) s.emerytury = s.emerytury.slice(-400);
  return out;
}

/** Migracja (wczytanie zapisu): stare zapisy bez pól 2.0.5 działają; wygląd z edytora byłego zawodnika wraca do rejestru. */
export function migrujKoniecKariery(s: StanGry): void {
  const pk = s.poKarierze;
  if (pk) {
    pk.historiaSciezek ??= []; pk.uprawnienia ??= []; pk.os ??= [];
    if (pk.zawodnik?.wyglad && pk.zawodnik.dna != null) ustawWygladOsoby(pk.zawodnik.dna, pk.zawodnik.wyglad);
  }
  if (s.emerytury && s.emerytury.length > 400) s.emerytury = s.emerytury.slice(-400);
}
