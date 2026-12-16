// Prezentacja nowego zawodnika — scenariusz dialogów (prezes, trener, zawodnik, tłumacz, dziennikarze, kibice) ze smaczkami:
// podpis kontraktu, wybór numeru, żonglerka na murawie, całowanie herbu, szalik od kibiców, pierwsze słowa po polsku,
// wychowanek / powrót do klubu / rekord transferowy, pytanie o derby, przejęzyczenie prezesa, zdjęcie z szalikiem.
import { jestDerby } from "./derby";
import { jezykZawodnika, NAZWA_JEZYKA, polski, tlumaczDla, wypowiedz, type Kat } from "./jezyki";
import type { StanGry, Zawodnik } from "./types";
import { zKlubu } from "./odmiana";
import { generatorPrezentacji, linieKontraktu, prezesKlubu, wiadomoscPrezentacjiGen } from "./generatorRozmow/kontrakty";

export type KtoMowi = "prezes" | "trener" | "zawodnik" | "tlumacz" | "dziennikarz" | "kibic" | "narrator";
export interface LiniaPrezentacji { kto: KtoMowi; tekst: string; tlumaczenie?: string; glos?: string; akcja?: "podpis" | "zonglerka" | "herb" | "szalik" | "flesz" | "selfie" }

/** Prezes klubu (wygenerowany, stały dla klubu) — wspólny z rozmowami kontraktowymi (generatorRozmow/kontrakty). */
export { prezesKlubu };

const POWODY_NUMERU: Record<number, string> = { 1: "Jedynka to bramkarz — tak było zawsze.", 4: "Czwórka jak mój ojciec, grał w obronie w okręgówce.", 7: "Siódemka — numer skrzydłowych z charakterem.", 8: "Ósemka, bo lubię być wszędzie na boisku.", 9: "Dziewiątka. Jestem tu po to, żeby strzelać.", 10: "Dziesiątka to odpowiedzialność. Wiem, ile ten numer znaczy dla kibiców.", 11: "Jedenastka — mój szczęśliwy numer od juniorów.", 23: "Dwudziestka trójka — data urodzenia mojej córki." };

/** Scenariusz prezentacji (kolejne kwestie; zawodnik-cudzoziemiec mówi w swoim języku, tłumacz tłumaczy). 2.0.2: kwestie
 *  z generatora rozmów (scena, prezes, trener, zawodnik, dziennikarze, kibice — warianty z faktów), cały scenariusz unikalny
 *  w zapisie gry (rejestr „prezentacja”); ten sam w karierze menedżera i w karierze zawodnika (po transferze). */
export function scenariuszPrezentacji(s: StanGry, z: Zawodnik, kwota?: number): LiniaPrezentacji[] {
  const k = s.kluby[s.mojKlub];
  const out: LiniaPrezentacji[] = [];
  const wychowanek = (z.kariera ?? []).slice(0, -1).some((w) => w.klub === k.nazwa); // wcześniej grał już w tym klubie
  const pochodzi = (z.kariera ?? []).filter((w) => w.klub !== k.nazwa).slice(-1)[0]?.klub;
  const rekord = (kwota ?? 0) > 0 && (kwota ?? 0) >= Math.max(20000, (k.kasa ?? 0) * 0.25);
  const rola = z.poz === "BR" ? "da nam spokój w bramce" : z.poz === "OBR" ? "uszczelni obronę" : z.poz === "POM" ? "doda jakości w środku pola" : "da nam bramki";
  const jezyk = jezykZawodnika(z);
  // derby
  const kand = Object.values(s.kluby).filter((r) => r.id !== k.id && Math.abs(r.poziom - k.poziom) <= 1).map((r) => ({ r, n: jestDerby(s, k.id, r.id) })).filter((x) => x.n);
  const der = kand.find((x) => x.n!.startsWith("Derby") || x.n!.startsWith("Święta") || x.n!.startsWith("Wielkie")) ?? kand[0];
  const G0 = generatorPrezentacji(s, z, k, { rolaTxt: rola, pochodzi: pochodzi ?? null, jezykD: NAZWA_JEZYKA[jezyk]?.replace(/i$/, "iego") ?? null, derby: der?.n ?? null, rywal: der?.r.nazwa ?? null, numer: z.numer || null });
  const T = G0.tekst, r = G0.r;
  const zaw = (tekst: string, kat: Kat): void => {
    const w = wypowiedz(s, z, tekst, { kat });
    const obcy = w.jezyk !== "pl" && w.poziom === "obcy";
    out.push({ kto: "zawodnik", tekst: w.tekst, tlumaczenie: obcy ? undefined : w.tlumaczenie, glos: w.glos });
    if (obcy) out.push({ kto: "tlumacz", tekst: `${w.tlumaczNazwa ? `${w.tlumaczNazwa}: ` : ""}${w.tlumaczenie ?? tekst}` }); // tłumaczy dokładnie to, co powiedział
  };
  // prezes (czasem przekręca nazwisko)
  const przekret = r() < 0.15 ? z.nazwisko.slice(0, -2) + (z.nazwisko.endsWith("ski") ? "cki" : "ak") : null;
  out.push({ kto: "narrator", tekst: T("prez_sala"), akcja: "flesz" });
  const intro = T("prez_intro");
  out.push({ kto: "prezes", tekst: przekret ? intro.replace(new RegExp(`${z.nazwisko}!$`), `${przekret}!`) : intro });
  if (przekret) out.push({ kto: "narrator", tekst: `😅 Sala w śmiech — prezes poprawia się: „${z.nazwisko}, oczywiście ${z.nazwisko}!”` });
  if (rekord) out.push({ kto: "prezes", tekst: T("prez_rekord") });
  if (wychowanek) out.push({ kto: "prezes", tekst: T(z.wychowanek === k.nazwa ? "prez_wychowanek" : "prez_powrot") });
  out.push({ kto: "narrator", tekst: T("prez_podpis"), akcja: "podpis" });
  // trener
  out.push({ kto: "trener", tekst: T("prez_trener") });
  if (polski(z) < 25 && tlumaczDla(s, jezyk)) out.push({ kto: "trener", tekst: T("prez_tlumacz") });
  // zawodnik
  zaw(T(z.wiek <= 20 ? "prez_zaw_mlody" : "prez_zaw"), "dziekuje");
  if (pochodzi && !wychowanek) { out.push({ kto: "dziennikarz", tekst: T("prez_pyt_skad") }); zaw(T("prez_zaw_skad"), "postaram"); }
  // numer
  const nr = z.numer ?? 0; const wyb = z.koszulka?.wybor?.klubId === k.id ? z.koszulka.wybor : undefined; // engine/koszulkaTransferu
  const powod = wyb?.powod === "powrot" ? `To mój numer. Grałem tu z nim i cieszę się, że na mnie czekał.`
    : wyb?.powod === "wariant" && wyb.preferowany && wyb.zajetyPrzez ? `Chciałem ${wyb.preferowany}, ale nosi go ${wyb.zajetyPrzez}. Nie będę nikomu zabierał — biorę ${nr}.`
    : wyb?.powod === "wariant" && wyb.preferowany ? `${wyb.preferowany} jest zastrzeżony po legendzie klubu. Szacunek — biorę ${nr}.`
    : wyb?.powod === "komplet" && wyb.preferowany ? `Grałem z ${wyb.preferowany}, ale tu jest jeden komplet do 22. Kierownik dał mi ${nr} i tyle.`
    : POWODY_NUMERU[nr] ?? (nr ? `${nr}? Był wolny, a ja nie jestem przesądny.` : "Numer wybiorę po rozmowie z kitmanem.");
  out.push({ kto: "dziennikarz", tekst: nr ? T("prez_pyt_numer") : "Dlaczego numer jeszcze nieznany?" });
  zaw(powod, "ok");
  if (der) { out.push({ kto: "dziennikarz", tekst: T("prez_pyt_derby") }); zaw(T("prez_zaw_derby"), "derby"); }
  // pierwsze słowa po polsku
  if (polski(z) < 25) out.push({ kto: "narrator", tekst: T("prez_polski") });
  // smaczki na murawie
  out.push({ kto: "narrator", tekst: T("prez_murawa"), akcja: "zonglerka" });
  out.push({ kto: "kibic", tekst: T("prez_szalik"), akcja: "szalik" });
  out.push({ kto: "narrator", tekst: T("prez_herb"), akcja: "herb" });
  if (r() < 0.6) out.push({ kto: "narrator", tekst: T("prez_selfie"), akcja: "selfie" });
  return linieKontraktu(s, G0.ziarno, out);
}

/** Wiadomość „Oficjalnie” po przyjściu zawodnika do Twojego klubu: pozowanie z koszulką nowego klubu (numer, nazwisko,
 *  wypożyczenie / powrót / wolny transfer). Wołane z UI przy wykryciu nowego zawodnika w kadrze (Prezentacja.tsx nowiWKlubie).
 *  2.0.2: tekst z generatora (rejestr „prezentacja”) — stały dla zawodnika i dnia, więc UI może pytać kilka razy. */
export function wiadomoscPrezentacji(s: StanGry, z: Zawodnik | undefined): string | null {
  const k = s.kluby[s.mojKlub]; if (!z || !k) return null;
  const kar = z.kariera ?? [];
  const powrot = kar.slice(0, -1).some((w) => w.klub === k.nazwa);
  const wyp = !!z.macierzysty && z.macierzysty !== k.id ? s.kluby[z.macierzysty] : undefined;
  const skad = kar.filter((w) => w.klub !== k.nazwa).slice(-1)[0]?.klub;
  const jak = wyp ? `wypożyczony ${zKlubu(wyp.nazwa)}` : powrot ? "wraca do klubu" : skad ? `przychodzi ${zKlubu(skad)}` : "dołącza do kadry";
  return wiadomoscPrezentacjiGen(s, z, k, jak);
}
