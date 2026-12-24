// Pomocniki zdarzeń klubowych: kwoty wg szczebla, osoby klubu, goście z DNA (sołtys, radny, legenda, malarz…),
// zawodnicy (sprawy prywatne TYLKO zawodników generowanych — nigdy prawdziwych), firmy i media (wymyślone).
import { firmaLokalna } from "../../generatorFinansow";
import { dopOsoby, zKlubem, imieINazwisko } from "../../odmiana";
import { faktyKlubu, mediaKlubu, type MediaKlubu } from "../../generatorSwiata/fakty";
import type { Los } from "../../generatorSwiata/los";
import { Los as LosK } from "../../generatorSwiata/los";
import { nowaOsoba, potocznie as potSw } from "../../generatorSwiata/osoby";
import { indeksImion } from "../../osobyGenerowane/indeks";
import type { Zawodnik } from "../../types";
import { kwota, skalaKwot, zl } from "../kontekst";
import type { OsobaKlubu, RolaZycia } from "../typy";
import type { XZ } from "./typy";

export { zl, kwota };
export const duza = (t: string) => (t ? t.charAt(0).toUpperCase() + t.slice(1) : t);
/** Forma czasownika wg płci: cz(o, "przyszedł", "przyszła"). */
export const cz = (o: { plec?: "M" | "K" } | undefined, m: string, k: string) => (o?.plec === "K" ? k : m);
/** Kwota przeliczona ze skali klasy A (baza) na szczebel klubu. */
export const kw = (x: XZ, baza: number) => kwota(baza * skalaKwot(x.c.poziom) / 0.6);
export const odmL = (n: number, a: string, b: string, c: string) => { const m10 = n % 10, m100 = n % 100; return `${n} ${n === 1 ? a : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? b : c}`; };

export const gora = (x: XZ) => x.c.szczebel === "elita" || x.c.szczebel === "centralny";
export const dol = (x: XZ) => x.c.szczebel === "gminny" || x.c.szczebel === "regionalny";
export const amator = (x: XZ) => x.c.poziom >= 5;
export const wies = (x: XZ) => x.u.gmina.wies;

export const rola = (x: XZ, r: RolaZycia) => x.osoby.find((o) => o.rola === r);
export function ktos(x: XZ, role: RolaZycia[], los: Los): OsobaKlubu | undefined {
  const t = x.osoby.filter((o) => role.includes(o.rola)); return t.length ? los.z(t) : undefined;
}
export const pelne = (o: { imie: string; nazwisko: string }) => `${o.imie} ${o.nazwisko}`;
export const prezes = (x: XZ) => rola(x, "prezes") ?? rola(x, "wlasciciel");
/** „prezes Nowak” albo „pan Heniu” — jak mówi się w klubie. */
export const pot = (o: OsobaKlubu | undefined, zast: string) => (o ? o.potocznie : zast);

/** Zawodnik z kadry; `prywatne` = sprawy prywatne (ślub, dziecko, wpis) — tylko zawodnicy generowani przez grę. */
export function zaw(x: XZ, los: Los, f?: (z: Zawodnik) => boolean, prywatne = true): Zawodnik | undefined {
  const cdz = x.st.cdz ?? {};
  const swiezy = (z: Zawodnik) => !x.kod || (cdz[`p:${x.kod}:${z.id}`] ?? -9999) + 365 <= x.dzien; // ta sama sprawa — najwyżej raz w roku
  const t = x.kadra.filter((z) => (!prywatne || !z.realny) && swiezy(z) && (!f || f(z)));
  return t.length ? los.z(t) : undefined;
}
export const zawId = (x: XZ, id: string | number | undefined) => x.kadra.find((z) => z.id === id) ?? (id != null ? x.s.zawodnicy[String(id)] : undefined);
export const pz = (z: Zawodnik) => imieINazwisko(z); // Audyt 2026 r6: pseudonimy bez podwójnej spacji

/** Gość spoza klubu z DNA (trwały klucz) — zapisywany w s.zycieKlubu.goscie (strażnik unikalności DNA). */
/** Dopełniacz imienia i nazwiska gościa („imię Jana Wieczorka”, „u sołtyski Anny Kowalskiej”). */
const dopK1 = (w: string, nazw: boolean) => (nazw && /(ska|cka|dzka)$/.test(w) ? `${w.slice(0, -1)}iej` : /ia$/.test(w) ? `${w.slice(0, -1)}i` : /[kgljc]a$/.test(w) ? `${w.slice(0, -1)}i` : /a$/.test(w) ? `${w.slice(0, -1)}y` : w);
const dopImM = (w: string) => (/[^aeiouyąęó][e]k$/.test(w) && !/^(Hen|Fry)/.test(w) ? `${w.slice(0, -2)}ka` : dopOsoby({ imie: w, nazwisko: "" }).trim()); // Leszek → Leszka, Marek → Marka
export const dop = (g: { imie: string; nazwisko: string; plec?: "M" | "K" }) => (g.plec === "K" ? `${dopK1(g.imie, false)} ${g.nazwisko.split("-").map((n) => dopK1(n, true)).join("-")}` : `${dopImM(g.imie)} ${dopOsoby({ imie: "", nazwisko: g.nazwisko })}`.trim());
export interface Gosc { id: string; imie: string; nazwisko: string; plec: "M" | "K"; pelne: string; potocznie: string; dna: number }
export function gosc(x: XZ, rolaG: string, nr: string | number = 0, o: { plec?: "M" | "K"; wiek?: [number, number] } = {}): Gosc {
  const id = `${x.k.id}:zycie:gosc:${rolaG}:${nr}`;
  const los = new LosK("gosc", id);
  const [a, b] = o.wiek ?? [32, 66];
  const plec = o.plec ?? (los.szansa(rolaG === "soltys" || rolaG === "radny" ? 0.35 : 0.25) ? "K" : "M");
  const rokUr = x.s.sezon - los.int(a, b);
  let os = nowaOsoba(los, id, { rokUr, plec, woj: x.c.woj, miasto: x.c.miasto });
  const st = x.st; st.goscie ??= [];
  // sesja 7 (24.12, unikalność przy narodzinach): gość już zapisany (st.goscie) — to samo imię co w zapisie (także gdy strażnik je
  // poprawił); nowy gość omija imiona zajęte w indeksie świata, zanim trafi do wiadomości (wcześniej przejście unikalności na koniec
  // dnia przemianowywało go po tym, jak gracz już przeczytał jego imię)
  // st.osoby (migawka pod strażnikiem) ma pierwszeństwo: tam przejście unikalności zapisuje imię, gdy gość ustąpił osobie stałej
  // urodzonej tego samego dnia — st.goscie dostaje to samo imię (jedna osoba w obu listach)
  const wGosciach = st.goscie.find((q) => q.id === id), wOsobach = st.osoby?.find((q) => q.id === id);
  const byl = wOsobach ?? wGosciach;
  if (wGosciach && wOsobach && (wGosciach.imie !== wOsobach.imie || wGosciach.nazwisko !== wOsobach.nazwisko || wGosciach.dna !== wOsobach.dna)) { wGosciach.imie = wOsobach.imie; wGosciach.nazwisko = wOsobach.nazwisko; wGosciach.dna = wOsobach.dna; }
  if (byl) os = { ...os, imie: byl.imie, nazwisko: byl.nazwisko, dna: byl.dna };
  else { const ind = indeksImion(x.s), ja = `d:${os.dna >>> 0}`, dna = os.dna;
    for (let p = 0; p < 16; p++) { const kto = ind.get(`${os.imie} ${os.nazwisko}`); if (kto === undefined || kto === ja) break; os = { ...nowaOsoba(new LosK("gosc-wolne", id, p), `${id}#w${p}`, { rokUr, plec, woj: x.c.woj, miasto: x.c.miasto }), dna }; } }
  const g: Gosc = { id, imie: os.imie, nazwisko: os.nazwisko, plec: os.plec, pelne: `${os.imie} ${os.nazwisko}`, potocznie: potSw(os), dna: os.dna };
  if (!st.goscie.some((q) => q.id === id)) { st.goscie.unshift({ id, imie: g.imie, nazwisko: g.nazwisko, rola: rolaG, dna: g.dna }); if (st.goscie.length > 60) st.goscie.length = 60; }
  return g;
}

export const firma = (x: XZ, ...klucz: (string | number)[]) => firmaLokalna(x.k.id, "zd", ...klucz);
const _media = new WeakMap<object, Map<string, MediaKlubu>>();
export function media(x: XZ): MediaKlubu {
  let m = _media.get(x.s); if (!m) { m = new Map(); _media.set(x.s, m); }
  // sesja 2: klucz ze wszystkich wejść mediów (szczebel, nazwa, miasto) — dawniej samo id: po awansie gra bez przerwy pisała
  // w mediach sprzed awansu, a po wczytaniu (nowa pamięć) w mediach nowego szczebla
  const kl = `${x.k.id}|${x.k.poziom}|${x.k.nazwa}|${x.k.miasto}`;
  let r = m.get(kl);
  if (!r) { r = mediaKlubu(x.s, faktyKlubu(x.s, x.k)); m.set(kl, r); }
  return r;
}
/** „gminy Kołbaskowo” / „miasta Opola” — dopełniacz nazwy samorządu z kontekstu. */
export const gminaD = (x: XZ) => x.c.gmina.replace(/^Gmina i Miasto /, "gminy i miasta ").replace(/^Gmina /, "gminy ").replace(/^Miasto /, "miasta ");
/** wyraz „stowarzyszenie”/„spółka”/„klub” do zdań o władzach */
export const podmiot = (x: XZ) => (x.u.spolka ? "spółka" : x.u.forma === "uks" ? "klub" : "stowarzyszenie");
export const stoMinus = (n: number) => Math.max(0, Math.min(100, n));
export const roku = (x: XZ) => x.c.data.getFullYear();
export const sezonT = (x: XZ) => `${x.s.sezon}/${String((x.s.sezon + 1) % 100).padStart(2, "0")}`;
/** Kwota obiadu/upominku itp. — „po ludzku” zaokrąglona, jako tekst. */
export const zlx = (x: XZ, baza: number) => zl(kw(x, baza));
/** „z Wisłą Kraków” / „ze Stalą Mielec” — rywal najbliższego meczu z przyimkiem (albo „z rywalem”). */
export const zRywalem = (x: XZ) => (x.c.rywal ? zKlubem(x.c.rywal) : "z rywalem");
