// KAPITANOWIE — hierarchia opaski w KAŻDYM klubie gry: kapitan, wicekapitan, 3. kapitan.
//
// • Stan początkowy klubów Ekstraklasy, 1. i 2. Ligi 2026/27 — prawdziwi kapitanowie (src/data/kapitanowieRealni.ts, budowane przez
//   scripts/kapitanowie/pobierz.py + buduj.py); nazwiska dopasowywane do kadry klubu w grze — kto odszedł, wypada z hierarchii.
// • Pozostałe kluby (III liga i niżej, rezerwy) i luki w danych — AI: staż w klubie, wiek, charakter/przywództwo (atrybut prz,
//   cechy lider/weteran/profesjonalista/nerwowy), OVR na tle kadry, wychowanek, znajomość polskiego, wypożyczenie, prośba o transfer.
// • Klub gracza: gracz wybiera wszystkie trzy role (ui/KapitanowieWybor.tsx); s.kapitan = rola 1 (zgodność ze starymi zapisami).
// • Mecz: opaskę nosi NAJWYŻSZY w hierarchii zawodnik na boisku; po zmianie / czerwonej kartce / urazie kapitana przechodzi na
//   kolejnego (przekazanieOpaski). Gdy na boisku nie ma nikogo z hierarchii — zawodnik z najwyższą oceną kapitańską.
// • Przed meczem: losowanie monetą przez kapitanów (losowanieKapitanow) — Przepisy Gry IFAB, Przepis 8.1: drużyna, która wygra
//   losowanie, wybiera bramkę, którą atakuje w 1. połowie, ALBO rozpoczęcie gry; druga drużyna dostaje to, czego nie wybrał
//   zwycięzca; w 2. połowie drużyny zmieniają strony, a rozpoczyna drużyna, która nie rozpoczynała 1. połowy (Przepis 8.1).
//   Dogrywka — nowe losowanie (Przepis 7.5 / 8). Zwyczaj: monetę wywołuje kapitan gości. W pucharach i meczach o stawkę
//   kapitanowie wymieniają proporczyki. Protokół „tylko kapitan rozmawia z sędzią” — w rozgrywkach PZPN/ZPN obowiązuje zawsze (Postanowienia
//   PZPN do Przepisów Gry 2026/27, art. 3 pkt 3: tylko kapitan, tylko w przerwie w grze), w FIFA/UEFA od 1.07.2027 (IFAB 2026/27;
//   engine/przepisyGry2026 — tylkoKapitanObowiazuje): gdy kapitanem
//   jest bramkarz, drużyna wskazuje zawodnika z pola do rozmów z sędzią.
// Czysty TypeScript: deterministyczny (hash z id klubów, sezonu, kolejki), bez Math.random. Teksty bez źródeł.
import { KAPITANOWIE_REALNI } from "../../data/kapitanowieRealni";
import type { StanGry, Zawodnik } from "../types";
import { formy } from "../generatorAkcji/osoby";
import { charakterZawodnika, KAPITAN_CHARAKTERU } from "../tozsamosc/rdzen"; // 2.1.10: charakter (lider / cichy / porywczy / showman)

export const NAZWA_ROLI = ["Kapitan", "Wicekapitan", "3. kapitan"] as const;
export const ROLI_DOP = ["kapitana", "wicekapitana", "trzeciego kapitana"] as const;
export type RolaKapitana = 0 | 1 | 2;

// ——— narzędzia ———
function hash(t: string): number { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
const wybierzH = <T,>(arr: readonly T[], klucz: string): T => arr[hash(klucz) % arr.length];
export const normNazwy = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[łŁ]/g, "l").replace(/[øØ]/g, "o").toLowerCase().replace(/[^a-z]+/g, " ").trim();
const pelne = (z: Zawodnik) => `${z.imie ? `${z.imie} ` : ""}${z.nazwisko}`.trim();
const krotko = (z: Zawodnik | undefined) => (z ? (z.imie ? `${z.imie[0]}. ${z.nazwisko}` : z.nazwisko) : "?");

/** Ile pełnych sezonów zawodnik jest w obecnym klubie (z historii kariery; brak wpisu = od tego sezonu). */
export function stazWKlubie(s: StanGry, z: Zawodnik): number {
  const nazwa = z.klubId ? s.kluby[z.klubId]?.nazwa : undefined;
  const w = (z.kariera ?? []).filter((k) => k.do === null && !k.wypozyczenie && (!nazwa || k.klub === nazwa || k.klub === z.klubId))[0];
  return w ? Math.max(0, s.sezon - w.od) : 0;
}

/** Ocena kapitańska zawodnika w swoim klubie (im wyżej, tym bardziej naturalny kapitan) + powody (do UI). */
export function ocenaKapitanska(s: StanGry, z: Zawodnik, klubId: string): { wynik: number; powody: string[] } {
  const k = s.kluby[klubId]; const powody: string[] = [];
  const kadra = (k?.zawodnicy ?? []).map((id) => s.zawodnicy[id]).filter(Boolean);
  const sr = kadra.length ? kadra.reduce((a, b) => a + b.umiej, 0) / kadra.length : z.umiej;
  const prz = z.atrybuty?.prz ?? (z.umiej * 0.5 + z.wiek);
  let w = prz * 0.9;
  if (prz >= 70) powody.push("urodzony przywódca");
  const st = stazWKlubie(s, z); w += Math.min(st, 9) * 1.7; if (st >= 4) powody.push(`${st} ${st >= 5 ? "lat" : "lata"} w klubie`);
  if (k && z.wychowanek && (z.wychowanek === k.nazwa || z.wychowanek === k.id)) { w += 5; powody.push("wychowanek"); }
  w += z.wiek < 20 ? -14 : z.wiek < 23 ? -6 : z.wiek < 26 ? 0 : z.wiek <= 33 ? 4 : 2;
  if (z.wiek >= 29) powody.push("doświadczenie");
  w += (z.umiej - sr) * 0.35; if (z.umiej - sr >= 6) powody.push("jeden z liderów sportowych");
  if (z.cechy?.includes("lider")) { w += 14; powody.push("lider szatni"); }
  if (z.cechy?.includes("weteran")) w += 4;
  if (z.cechy?.includes("profesjonalista")) { w += 3; powody.push("profesjonalista"); }
  if (z.cechy?.includes("nerwowy")) { w -= 6; powody.push("bywa nerwowy"); }
  if (!z.cechy?.includes("lider") && !z.cechy?.includes("nerwowy")) { const ch = charakterZawodnika(z); w += KAPITAN_CHARAKTERU[ch]; if (ch === "lider") powody.push("charakter lidera"); else if (ch === "porywczy") powody.push("porywczy charakter"); }
  if (z.kraj && z.kraj !== "Polska" && (z.polski ?? 0) < 40) { w -= 7; powody.push("słabo mówi po polsku"); }
  if (z.macierzysty) { w -= 12; powody.push("tylko wypożyczony"); }
  if (z.prosiOTransfer) { w -= 9; powody.push("chce odejść"); }
  w += ((z.morale ?? 65) - 65) * 0.05;
  if (z.kontuzja > 6) w -= 3;
  return { wynik: w, powody };
}

/** Prawdziwa hierarchia z danych (klub po nazwie) dopasowana do kadry klubu w grze — tylko ci, którzy wciąż są w klubie. */
export function realniKapitanowie(s: StanGry, klubId: string): string[] {
  const k = s.kluby[klubId]; const dane = k ? KAPITANOWIE_REALNI[k.nazwa] : undefined; if (!dane?.length) return [];
  const kadra = k!.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean);
  const out: string[] = [];
  for (const n of dane) {
    if (!n) { out.push(""); continue; }
    const nn = normNazwy(n); const czl = nn.split(" "); const nazw = czl[czl.length - 1];
    const z = kadra.find((x) => normNazwy(pelne(x)) === nn)
      ?? kadra.find((x) => normNazwy(x.nazwisko) === nn || normNazwy(x.imie ?? "") === nn) // pseudonimy (np. Nono)
      ?? kadra.find((x) => normNazwy(x.nazwisko) === nazw && (!x.imie || czl.length < 2 || normNazwy(x.imie)[0] === czl[0][0]));
    out.push(z && !out.includes(z.id) ? z.id : "");
  }
  return out;
}

/** Ranking AI (bez wskazanych) — najlepsi kandydaci na opaskę. */
export function rankingKapitanski(s: StanGry, klubId: string, pomin: string[] = []): string[] {
  const k = s.kluby[klubId]; if (!k) return [];
  return k.zawodnicy.filter((id) => s.zawodnicy[id] && !pomin.includes(id))
    .map((id) => ({ id, w: ocenaKapitanska(s, s.zawodnicy[id], klubId).wynik }))
    .sort((a, b) => b.w - a.w || a.id.localeCompare(b.id)).map((x) => x.id);
}

/** Hierarchia kapitanów klubu [kapitan, wicekapitan, 3. kapitan] — zapisana (gracz/AI/realna) z lukami uzupełnionymi przez AI.
 *  Nie zmienia stanu (bezpieczne w renderze). */
export function hierarchiaKapitanow(s: StanGry, klubId: string): string[] {
  const k = s.kluby[klubId]; if (!k) return [];
  const jest = (id: string) => !!id && k.zawodnicy.includes(id) && !!s.zawodnicy[id];
  const zapis = s.kapitanowie?.[klubId];
  const baza = zapis ? [...zapis] : realniKapitanowie(s, klubId);
  // klub gracza: kapitan wybrany w profilu zawodnika (s.kapitan) zawsze na czele
  if (klubId === s.mojKlub && s.kapitan && jest(s.kapitan) && baza[0] !== s.kapitan) { const i = baza.indexOf(s.kapitan); if (i >= 0) baza.splice(i, 1); baza.unshift(s.kapitan); }
  // role zachowują pozycje: luki (odejście, brak danych) zapełniają kolejni w hierarchii, potem AI
  const out: string[] = [];
  for (const id of baza) if (jest(id) && !out.includes(id)) out.push(id);
  if (out.length < 3) for (const id of rankingKapitanski(s, klubId, out)) { if (out.length >= Math.min(3, k.zawodnicy.length)) break; out.push(id); }
  return out.slice(0, 3);
}

/** Utrwala hierarchię klubu w stanie gry (i s.kapitan dla klubu gracza). */
export function utrwalKapitanow(s: StanGry, klubId: string): string[] {
  const h = hierarchiaKapitanow(s, klubId);
  (s.kapitanowie ??= {})[klubId] = h;
  if (klubId === s.mojKlub) s.kapitan = h[0] ?? null;
  return h;
}

/** Gracz wyznacza rolę (id = null → „auto”: rolę obejmuje kolejny w hierarchii / wybór AI). */
export function ustawKapitana(s: StanGry, klubId: string, rola: RolaKapitana, id: string | null): string[] {
  const h = hierarchiaKapitanow(s, klubId).filter((x) => x !== id);
  if (id) h.splice(Math.min(rola, h.length), 0, id);
  else h.splice(rola, 1);
  const nowa = h.slice(0, 3);
  (s.kapitanowie ??= {})[klubId] = nowa;
  if (klubId === s.mojKlub) s.kapitan = nowa[0] ?? null;
  return utrwalKapitanow(s, klubId);
}

/** Rola zawodnika w hierarchii klubu (0 kapitan, 1 wice, 2 trzeci) albo -1. */
export const rolaKapitana = (s: StanGry, klubId: string, id: string) => hierarchiaKapitanow(s, klubId).indexOf(id);

/** Nowy sezon / po oknie: kluby AI uzupełniają hierarchię (kapitan odszedł → wicekapitan awansuje, AI dobiera 3.). */
export function kapitanowieNowySezon(s: StanGry): void {
  if (!s.kapitanowie) return;
  for (const kid of Object.keys(s.kapitanowie)) { if (!s.kluby[kid]) { delete s.kapitanowie[kid]; continue; } utrwalKapitanow(s, kid); }
}

// ——— mecz: opaska ———
/** Kto nosi opaskę: najwyższy w hierarchii na boisku; gdy nikogo z hierarchii — najwyższa ocena kapitańska wśród grających. */
export function opaskaNaBoisku(s: StanGry, klubId: string, naBoisku: string[]): string | null {
  if (!naBoisku.length) return null;
  const h = hierarchiaKapitanow(s, klubId).find((id) => naBoisku.includes(id));
  if (h) return h;
  return naBoisku.filter((id) => s.zawodnicy[id]).map((id) => ({ id, w: ocenaKapitanska(s, s.zawodnicy[id], klubId).wynik }))
    .sort((a, b) => b.w - a.w || a.id.localeCompare(b.id))[0]?.id ?? null;
}

/** W trakcie meczu (zmiana / czerwona kartka / uraz kapitana): opaskę zakłada zawodnik z NAJWIĘKSZYM PRZYWÓDZTWEM (atrybut prz)
 *  spośród zostających na boisku (decyzja gracza); remis — wyżej w hierarchii klubu, potem ocena kapitańska. */
export function opaskaPoPrzywodztwie(s: StanGry, klubId: string, naBoisku: string[]): string | null {
  const h = hierarchiaKapitanow(s, klubId);
  const r = (id: string) => { const i = h.indexOf(id); return i < 0 ? 9 : i; };
  return naBoisku.filter((id) => s.zawodnicy[id]).map((id) => { const z = s.zawodnicy[id]; return { id, p: z.atrybuty?.prz ?? (z.umiej * 0.5 + z.wiek), r: r(id), w: ocenaKapitanska(s, z, klubId).wynik }; })
    .sort((a, b) => b.p - a.p || a.r - b.r || b.w - a.w || a.id.localeCompare(b.id))[0]?.id ?? null;
}

/** Zawodnik z pola do rozmów z sędzią, gdy kapitanem na boisku jest bramkarz (protokół „tylko kapitan” — w PZPN/ZPN zawsze,
 *  w FIFA/UEFA od 1.07.2027: engine/przepisyGry2026.tylkoKapitanObowiazuje). */
export function rozmowcaZSedzia(s: StanGry, klubId: string, naBoisku: string[], opaska: string | null): string | null {
  if (!opaska || s.zawodnicy[opaska]?.poz !== "BR") return opaska;
  return opaskaNaBoisku(s, klubId, naBoisku.filter((id) => s.zawodnicy[id]?.poz !== "BR"));
}

export interface ZespolZOpaska { klubId: string; naBoisku: string[]; opaska?: string; /** 2.1.26: kapitan chwilowo poza boiskiem (rana, opieka) — odzyska opaskę po powrocie */ opaskaPowrot?: string }

/** 2.1.26 [stroje] (decyzja koordynatora, Przepis 3/5 IFAB — drużyna zawsze z kapitanem na boisku): kapitan schodzi CHWILOWO
 *  (krwawiąca rana, minuta poza boiskiem po opiece) — opaskę na ten czas zakłada następny z kolejności kapitanów klubu wśród
 *  zostających (opaskaNaBoisku); kapitan ją odzyskuje po powrocie (powrotKapitana). Bez losowania — strumień RNG meczu bez zmian.
 *  Wołać PO zdjęciu zawodnika z naBoisku. */
export function chwilowoBezKapitana(s: StanGry, z: ZespolZOpaska, schodzi: string): void {
  if (z.opaska !== schodzi) return;
  const nowy = opaskaNaBoisku(s, z.klubId, z.naBoisku.filter((id) => id !== schodzi));
  if (!nowy) return;
  if (!z.opaskaPowrot) z.opaskaPowrot = schodzi; // pierwszy (właściwy) kapitan — zastępca, który też chwilowo zejdzie, nie nadpisze
  z.opaska = nowy;
}
/** 2.1.26: zawodnik wrócił na boisko po chwilowym zejściu — jeśli to kapitan, odzyskuje opaskę. Wołać PO dodaniu do naBoisku. */
export function powrotKapitana(z: ZespolZOpaska, wraca: string): void {
  if (z.opaskaPowrot !== wraca || !z.naBoisku.includes(wraca)) return;
  z.opaska = wraca; z.opaskaPowrot = undefined;
}
/** Po zejściu zawodnika (zmiana / czerwona / uraz): jeśli nosił opaskę — przechodzi na następnego. Zwraca tekst komentarza albo null. */
export function przekazanieOpaski(s: StanGry, z: ZespolZOpaska, schodzi: string, powod: "zmiana" | "czerwona" | "uraz", klucz = ""): string | null {
  if (z.opaskaPowrot === schodzi) z.opaskaPowrot = undefined; // 2.1.26: kapitan poza boiskiem zmieniony / wyrzucony — nie wróci po opaskę
  if (z.opaska && z.opaska !== schodzi && z.naBoisku.includes(z.opaska)) return null;
  const nowy = opaskaPoPrzywodztwie(s, z.klubId, z.naBoisku.filter((id) => id !== schodzi)); const stary = z.opaska; z.opaska = nowy ?? undefined;
  if (!nowy || !stary || nowy === stary) return null;
  const r = rolaKapitana(s, z.klubId, nowy); const kto = r >= 1 ? `${NAZWA_ROLI[r].toLowerCase()} ${krotko(s.zawodnicy[nowy])}` : krotko(s.zawodnicy[nowy]);
  const st = krotko(s.zawodnicy[stary]); const stD = formy(s.zawodnicy[stary]).D; const kl = `${klucz}|${schodzi}|${nowy}`;
  const t = powod === "czerwona"
    ? wybierzH([`©️ Kapitan wyrzucony z boiska — opaskę po ${stD} przejmuje ${kto}.`, `©️ ${st} schodzi z czerwoną kartką, opaskę kapitańską zakłada ${kto}.`], kl)
    : powod === "uraz"
      ? wybierzH([`©️ ${st} nie da rady grać dalej — przed zejściem oddaje opaskę, teraz nosi ją ${kto}.`, `©️ Kontuzjowany kapitan schodzi, opaskę przejmuje ${kto}.`], kl)
      : wybierzH([`©️ ${st} schodzi, opaskę kapitańską przejmuje ${kto}.`, `©️ Zmiana kapitana na boisku: opaskę po ${stD} zakłada ${kto}.`, `©️ Opaska wędruje dalej — od teraz nosi ją ${kto}.`], kl);
  const bramkarz = s.zawodnicy[nowy]?.poz === "BR" && (s.kluby[z.klubId]?.poziom ?? 9) <= 3;
  const roz = bramkarz ? rozmowcaZSedzia(s, z.klubId, z.naBoisku, nowy) : null;
  return roz && roz !== nowy ? `${t} Kapitanem jest bramkarz, więc do rozmów z sędzią drużyna wskazuje ${formy(s.zawodnicy[roz]).D}.` : t;
}

// ——— przed meczem: losowanie ———
export interface Losowanie {
  wywoluje: "dom" | "gosc"; moneta: "orzeł" | "reszka"; wygral: "dom" | "gosc"; wybor: "bramka" | "rozpoczecie";
  /** kto rozpoczyna 1. połowę (2. połowę — druga drużyna) */ rozpoczyna: "dom" | "gosc";
  /** strona boiska, którą atakują gospodarze w 1. połowie (wg trybun/zegara — do 3D i komentarza) */ domAtakuje: "lewo" | "prawo";
  kapitanDom: string | null; kapitanGosc: string | null; proporczyki: boolean; teksty: string[];
}
export interface KontekstLosowania { poziom: number; puchar?: boolean; derby?: boolean; wiatr?: boolean; slonce?: boolean; dogrywka?: boolean; sedzia?: string; klucz?: string }

/** Losowanie stron/rozpoczęcia przez kapitanów (Przepis 8.1) — deterministyczne dla meczu. */
export function losowanieKapitanow(s: StanGry, domId: string, goscId: string, xiDom: string[], xiGosc: string[], k: KontekstLosowania): Losowanie {
  const kd = opaskaNaBoisku(s, domId, xiDom), kg = opaskaNaBoisku(s, goscId, xiGosc);
  const kl = `los|${s.sezon}|${s.kolejka}|${domId}|${goscId}|${k.dogrywka ? "d" : "m"}|${k.klucz ?? ""}`;
  const h = hash(kl);
  const wywoluje: "dom" | "gosc" = k.dogrywka && (h >>> 3) & 1 ? "dom" : "gosc"; // zwyczaj: monetę wywołuje kapitan gości
  const moneta: "orzeł" | "reszka" = (h >>> 5) & 1 ? "orzeł" : "reszka";
  const trafil = ((h >>> 7) & 1) === 1;
  const wygral: "dom" | "gosc" = trafil ? wywoluje : wywoluje === "dom" ? "gosc" : "dom";
  // zwycięzca zwykle wybiera bramkę (wiatr, słońce, „w drugiej połowie na swój sektor”), rzadziej rozpoczęcie
  const pBramka = 0.72 + (k.wiatr ? 0.15 : 0) + (k.slonce ? 0.06 : 0);
  const wybor: "bramka" | "rozpoczecie" = ((h >>> 9) % 1000) / 1000 < Math.min(0.95, pBramka) ? "bramka" : "rozpoczecie";
  const rozpoczyna: "dom" | "gosc" = wybor === "rozpoczecie" ? wygral : wygral === "dom" ? "gosc" : "dom";
  const domAtakuje: "lewo" | "prawo" = (h >>> 13) & 1 ? "lewo" : "prawo";
  const proporczyki = !!k.puchar || k.poziom <= 2 || ((h >>> 17) % 10 < 3);
  const nk = (id: string | null) => krotko(id ? s.zawodnicy[id] : undefined);
  const nazwa = (sd: "dom" | "gosc") => s.kluby[sd === "dom" ? domId : goscId]?.nazwa ?? "";
  const kapW = wygral === "dom" ? kd : kg;
  const teksty: string[] = [];
  const sedziaMs = k.sedzia ? `sędzim ${k.sedzia}` : "sędzi", sedziaN = k.sedzia ? `sędzią ${k.sedzia}` : "sędzią";
  if (!k.dogrywka) {
    teksty.push(wybierzH([
      `🪙 Kapitanowie przy ${sedziaMs} w kole środkowym: ${nk(kd)} (${nazwa("dom")}) i ${nk(kg)} (${nazwa("gosc")}).`,
      `🪙 W kole środkowym ${nk(kd)} i ${nk(kg)} z ${sedziaN} — losowanie stron.`,
    ], kl + "a"));
    if (proporczyki) teksty.push(wybierzH([`Wymiana proporczyków i uścisk dłoni kapitanów.`, `Kapitanowie wymieniają się proporczykami klubowymi, zdjęcie z sędziami.`], kl + "p"));
  } else teksty.push(`🪙 Przed dogrywką ponowne losowanie — kapitanowie ${nk(kd)} i ${nk(kg)} znów u sędziego.`);
  const pow = wybor === "rozpoczecie" ? "bierze rozpoczęcie gry"
    : k.wiatr ? "wybiera stronę z wiatrem w plecy" : k.slonce ? "wybiera bramkę — w pierwszej połowie rywal gra pod słońce"
      : wygral === "dom" && k.poziom <= 4 ? wybierzH(["wybiera bramkę — w drugiej połowie chce atakować pod swoją trybuną", "wybiera stronę, by po przerwie grać w kierunku własnych kibiców"], kl + "b")
        : wybierzH(["wybiera bramkę", "zostaje przy stronie, na której się rozgrzewał", "wybiera stronę boiska"], kl + "b");
  teksty.push(`Sędzia podrzuca monetę, ${nk(wywoluje === "dom" ? kd : kg)} woła „${trafil ? moneta : moneta === "orzeł" ? "reszka" : "orzeł"}”, wypada ${moneta} — losowanie wygrywa ${nazwa(wygral)}. ${nk(kapW)} ${pow}; ${wybor === "rozpoczecie" ? `${nazwa(wygral === "dom" ? "gosc" : "dom")} wybiera stronę.` : `rozpoczyna ${nazwa(rozpoczyna)}.`}`);
  return { wywoluje, moneta, wygral, wybor, rozpoczyna, domAtakuje, kapitanDom: kd, kapitanGosc: kg, proporczyki, teksty };
}

/** Warunki dnia do losowania stron (wiatr / słońce z prognozy meczu gospodarza) — ten sam odczyt w obu silnikach. */
export function warunkiLosowania(s: StanGry, domId: string): { wiatr: boolean; slonce: boolean } {
  const pr = s.prognoza, kd = s.kluby[domId];
  const pog = pr && kd && pr.sezon === s.sezon && pr.kolejka === s.kolejka && pr.miasto === kd.miasto ? (pr.final ?? pr.p).kod : "";
  return { wiatr: pog === "wiatr" || pog === "sztorm", slonce: pog === "slonce" || pog === "upal" };
}
/** Wpis losowania do raportu meczu (Wynik.zdarzenia, typ „przepis”, min. 0) — mecz symulowany i na żywo, Przepis 8.1:
 *  zwycięzca losowania wybiera bramkę albo rozpoczęcie; 2. połowę rozpoczyna drużyna, która nie rozpoczynała 1. */
export function wpisLosowania(s: StanGry, domId: string, goscId: string, l: Losowanie): { klubId: string; zawodnikId: string; opis: string } {
  const nazwa = (sd: "dom" | "gosc") => s.kluby[sd === "dom" ? domId : goscId]?.nazwa ?? "";
  const druga: "dom" | "gosc" = l.rozpoczyna === "dom" ? "gosc" : "dom";
  return { klubId: l.wygral === "dom" ? domId : goscId, zawodnikId: (l.wygral === "dom" ? l.kapitanDom : l.kapitanGosc) ?? "",
    opis: `Losowanie monetą (Przepis 8.1) wygrywa ${nazwa(l.wygral)} — ${l.wybor === "bramka" ? "wybiera bramkę" : "bierze rozpoczęcie"}; 1. połowę rozpoczyna ${nazwa(l.rozpoczyna)}, 2. — ${nazwa(druga)}` };
}

/** Procedura przed serią rzutów karnych (Przepis 10.2, 2.1.21 — P23): (1) sędzia rzuca monetą, by wybrać bramkę (chyba że
 *  względy bezpieczeństwa albo stan boiska — wtedy wybiera sam; w grze: bramka przed sektorem gości jest pomijana, gdy są
 *  kibice gości); (2) drugi rzut monetą — kapitan, który wygra, decyduje, czy jego drużyna strzela pierwsza czy druga.
 *  Deterministyczne dla meczu (hasz), wspólne dla meczu na żywo i symulowanego. `xi` — składy na boisku (kapitanowie). */
export interface ProceduraKarnych {
  pierwszy: "dom" | "gosc"; wygral: "dom" | "gosc"; wywoluje: "dom" | "gosc"; moneta: "orzeł" | "reszka";
  bramka: "gospodarzy" | "gosci"; bramkaZBezpieczenstwa: boolean; kapitanDom: string | null; kapitanGosc: string | null;
  tekst: string; teksty: string[];
}
export function losowanieKarnych(s: StanGry, domId: string, goscId: string, klucz = "", xi?: { dom: string[]; gosc: string[]; sektorGosci?: boolean }): ProceduraKarnych {
  const h = hash(`karne|${s.sezon}|${s.kolejka}|${domId}|${goscId}|${klucz}`);
  const kd = xi ? opaskaNaBoisku(s, domId, xi.dom) : null, kg = xi ? opaskaNaBoisku(s, goscId, xi.gosc) : null;
  const nazwa = (sd: "dom" | "gosc") => s.kluby[sd === "dom" ? domId : goscId]?.nazwa ?? "";
  const nk = (sd: "dom" | "gosc") => { const id = sd === "dom" ? kd : kg; return id ? `${krotko(s.zawodnicy[id])} (${nazwa(sd)})` : `kapitan ${nazwa(sd) ? `drużyny ${nazwa(sd)}` : ""}`.trim(); };
  // 1. bramka: rzut monetą sędziego; przy sektorze gości za jedną z bramek sędzia (bezpieczeństwo) wybiera drugą
  const bramkaZBezpieczenstwa = !!xi?.sektorGosci && ((h >>> 21) & 1) === 1;
  const bramka: "gospodarzy" | "gosci" = bramkaZBezpieczenstwa ? "gospodarzy" : (h >>> 1) & 1 ? "gospodarzy" : "gosci";
  // 2. rzut monetą o kolejność: wywołuje kapitan gości (zwyczaj), zwycięzca prawie zawsze strzela pierwszy
  const wywoluje: "dom" | "gosc" = "gosc";
  const moneta: "orzeł" | "reszka" = (h >>> 5) & 1 ? "orzeł" : "reszka";
  const trafil = ((h >>> 7) & 1) === 1;
  const wygral: "dom" | "gosc" = trafil ? wywoluje : "dom";
  const sam = ((h >>> 3) % 10) < 8;
  const pierwszy = sam ? wygral : wygral === "dom" ? "gosc" : "dom";
  const teksty = [
    bramkaZBezpieczenstwa ? `🥅 Sędzia ze względów bezpieczeństwa wyznacza bramkę przy trybunie gospodarzy (z dala od sektora gości).`
      : `🥅 Pierwszy rzut monetą — sędzia wybiera bramkę: seria przy trybunie ${bramka === "gospodarzy" ? "gospodarzy" : "za bramką od strony gości"}.`,
    `🪙 Drugi rzut monetą: ${nk(wywoluje)} woła „${trafil ? moneta : moneta === "orzeł" ? "reszka" : "orzeł"}”, wypada ${moneta} — wygrywa ${nazwa(wygral)} i ${sam ? "decyduje, że strzela jako pierwszy" : "oddaje pierwszy strzał rywalowi"}.`,
  ];
  return { pierwszy, wygral, wywoluje, moneta, bramka, bramkaZBezpieczenstwa, kapitanDom: kd, kapitanGosc: kg, teksty,
    tekst: `🪙 Losowanie przed karnymi wygrywa ${nazwa(wygral)} — ${sam ? "strzela jako pierwszy" : "oddaje pierwszy strzał rywalowi"}.` };
}
