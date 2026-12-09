// Wieści z lig (skrzynka wiadomości; kronika klubów to osobny moduł generatorSwiata): raz na kolejkę 0–2 wiadomości z innych lig (centralnych i regionu), wybrane wg „newsowości”.
// Zasada: prawdziwe kluby (k.prawdziwy) dostają WYŁĄCZNIE neutralne, sportowe fakty wyliczone ze stanu gry
// (lider, serie, pogromy, król strzelców, przesądzony awans, karuzela trenerska). Zdarzenia pozaboiskowe
// (licencja z nadzorem, zmiana właściciela, kara punktowa, zamknięty stadion) — tylko kluby wygenerowane przez grę.
import { nazwaLigi } from "../../data/nazwyLigOficjalne";
import { tabelaLigi } from "../swiat";
import { strefyTabeli } from "../sezon";
import { zpnGracza } from "../zpn";
import type { Klub, Liga, StanGry } from "../types";
import { rng, type Rng } from "./los";
import { firma, kwota, zl } from "./teksty";
import type { Kontekst, StanRezysera } from "./typy";
import { narzKlubu, imieINazwisko } from "../odmiana";
import { ukaranyKlub, czTer } from "../audyt2026/rodzaj";

interface News { waga: number; tekst: string; klucz: string; po?: () => void }
const fikcyjny = (k: Klub | undefined, s: StanGry) => !!k && !k.prawdziwy && !k.wlasny && k.id !== s.mojKlub && !k.rezerwaDla;
const odm = (n: number, a: string, b: string, c: string) => `${n} ${n === 1 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? b : c}`;

/** Wołane codziennie; publikuje raz na rozegraną kolejkę (dzień po meczu). */
export function kronikaSwiata(c: Kontekst, st: StanRezysera, wiad: (t: string) => void): void {
  const s = c.s;
  const znacznik = s.sezon * 100 + s.kolejka;
  if (c.okres || s.kolejka === 0 || st.pamiec.kronikaKol === znacznik) return;
  st.pamiec.kronikaKol = znacznik;
  const r = rng(`kronika|${s.mojKlub}|${znacznik}`);
  const moja = s.ligi.find((l) => l.kluby.includes(c.k.id));
  const news: News[] = [];
  for (const liga of s.ligi) {
    if (!liga.kluby.length) continue;
    const mojaL = liga === moja;
    const zasieg = mojaL ? 1 : liga.poziom <= 3 ? 0.55 : 0.8; // region bliżej niż ligi centralne
    const pref = mojaL ? "W naszej lidze" : liga.poziom <= 3 ? `${nazwaLigi(liga.nazwa)}` : `Z boisk regionu (${nazwaLigi(liga.nazwa)})`;
    for (const n of newsyLigi(s, st, liga, pref, r, mojaL)) news.push({ ...n, waga: n.waga * zasieg });
  }
  // Karuzela trenerska — zbiorczo, raz na ok. miesiąc (pojedyncze zwolnienia w Twojej lidze ogłasza już sezon.ts)
  const kar = karuzela(s, st, moja);
  if (kar) news.push(kar);
  // Wybór: max 2 na kolejkę, bez dwóch z tej samej ligi, z progiem (cisza też jest realna)
  const wybrane: News[] = [];
  for (const n of r.tasuj(news).sort((a, b) => b.waga - a.waga)) {
    if (wybrane.length >= 2 || n.waga < 1) break;
    if (st.pamiec[`kr:${n.klucz}`]) continue;
    if (wybrane.some((w) => w.klucz.split("|")[1] === n.klucz.split("|")[1])) continue;
    if (!r.szansa(Math.min(0.9, n.waga / 4))) continue;
    wybrane.push(n);
  }
  for (const n of wybrane) { st.pamiec[`kr:${n.klucz}`] = s.sezon; n.po?.(); wiad(n.tekst); }
}

function newsyLigi(s: StanGry, st: StanRezysera, liga: Liga, pref: string, r: Rng, mojaL: boolean): News[] {
  const out: News[] = [];
  const t = tabelaLigi(s, liga); if (t.length < 4) return out;
  const n = Math.max(1, liga.terminarz.length); const rr = s.kolejka - 1; const zostalo = n - s.kolejka;
  const L = (id: string) => s.kluby[id]?.nazwa ?? "?";
  const lid = liga.nazwa;
  // 1) nowy lider
  const lider = t[0].klubId; const stary = st.pamiec[`lider:${lid}`];
  const idx = (id: string) => Number(id.replace(/\D/g, "")) || 0;
  if (s.kolejka >= 4 && stary != null && stary !== idx(lider) && t[0].pkt > t[1].pkt && lider !== s.mojKlub)
    out.push({ waga: mojaL ? 3 : 2.2, klucz: `lider|${lid}|${lider}|${s.kolejka}`, tekst: `🔝 ${pref}: zmiana lidera — na czele ${L(lider)} (${t[0].pkt} pkt, ${t[0].w}-${t[0].r}-${t[0].p}), ${t[0].pkt - t[1].pkt} pkt przewagi nad ${narzKlubu(L(t[1].klubId))}.` });
  st.pamiec[`lider:${lid}`] = idx(lider);
  // 2) przesądzony awans / mistrzostwo
  const sf = strefyTabeli(s, liga.poziom, t.length);
  if (zostalo >= 1 && t[0].pkt - t[1].pkt > zostalo * 3 && lider !== s.mojKlub && !s.kluby[lider]?.rezerwaDla && !/\sII(\s|$)/.test(L(lider)) && (sf.awans >= 1 || liga.poziom === 1))
    out.push({ waga: 4, klucz: `pewny|${lid}|${lider}|${s.sezon}`, tekst: `🏆 ${pref}: ${L(lider)} ${liga.poziom === 1 ? "mistrzem Polski" : "z zapewnionym awansem"} na ${odm(zostalo, "kolejkę", "kolejki", "kolejek")} przed końcem — przewaga ${t[0].pkt - t[1].pkt} pkt jest już nie do odrobienia.` });
  // 3) serie
  for (const w of t) {
    const k = s.kluby[w.klubId]; if (!k || k.id === s.mojKlub) continue; const se = k.seria ?? 0;
    if (se >= 6) out.push({ waga: 1.2 + (se - 6) * 0.4, klucz: `seriaZ|${lid}|${k.id}|${Math.floor(se / 3)}`, tekst: `🔥 ${pref}: ${k.nazwa} ${czTer(k.nazwa, "wygrywa", "wygrywają")} ${odm(se, "mecz", "mecze", "meczów")} z rzędu — ${t.indexOf(w) + 1}. miejsce w tabeli.` });
    if (se <= -6) out.push({ waga: 1 + (-se - 6) * 0.3, klucz: `seriaP|${lid}|${k.id}|${Math.floor(-se / 3)}`, tekst: `🧊 ${pref}: ${k.nazwa} ${czTer(k.nazwa, "przegrywa", "przegrywają")} ${odm(-se, "mecz", "mecze", "meczów")} z rzędu${fikcyjny(k, s) ? " — w klubie mówi się o zmianie trenera" : ""}.` });
  }
  // 4) pogrom kolejki
  const wyn = (liga.wyniki[rr] ?? []).filter((w) => !w.walkower && w.dom !== s.mojKlub && w.gosc !== s.mojKlub).sort((a, b) => Math.abs(b.gd - b.gg) - Math.abs(a.gd - a.gg))[0];
  if (wyn && Math.abs(wyn.gd - wyn.gg) >= (liga.poziom <= 3 ? 4 : 6))
    out.push({ waga: 1.4 + Math.abs(wyn.gd - wyn.gg) * 0.15, klucz: `pogrom|${lid}|${rr}`, tekst: `💥 ${pref}: pogrom kolejki — ${L(wyn.dom)} ${wyn.gd}:${wyn.gg} ${L(wyn.gosc)}.` });
  // 5) król strzelców — progi
  const strzelcy = liga.kluby.flatMap((id) => s.kluby[id]?.zawodnicy ?? []).map((id) => s.zawodnicy[id]).filter((z) => z && z.klubId !== s.mojKlub);
  const krol = strzelcy.sort((a, b) => b.gole - a.gole)[0];
  const prog = [30, 25, 20, 15].find((p) => krol && krol.gole >= p);
  if (krol && prog && (liga.poziom <= 3 ? prog >= 15 : prog >= 20))
    out.push({ waga: 1.6, klucz: `krol|${lid}|${krol.id}|${prog}`, tekst: `⚽ ${pref}: ${imieINazwisko(krol)} (${L(krol.klubId!)}) ma już ${odm(krol.gole, "gola", "gole", "goli")} w sezonie — prowadzi w klasyfikacji strzelców.` });
  // 6) zdarzenia pozaboiskowe — wyłącznie kluby wygenerowane przez grę
  if (liga.poziom >= 3 && s.kolejka >= 3 && zostalo >= 3) {
    const fik = liga.kluby.map((id) => s.kluby[id]).filter((k) => fikcyjny(k, s));
    const k = r.wazone(fik, (x) => (x.kasa < 0 ? 4 : 0.4) * (1.3 - x.renoma));
    if (k && r.szansa(0.12)) out.push(pozaboiskowe(s, k, pref, r, lid));
  }
  return out;
}

function pozaboiskowe(s: StanGry, k: Klub, pref: string, r: Rng, lid: string): News {
  const organ = k.poziom <= 4 ? "PZPN" : zpnGracza(s).skrot;
  const rodzaj = r.wazone(["licencja", "wlasciciel", "kara", "stadion"] as const, (x) => (x === "licencja" ? (k.poziom <= 5 ? 2 : 0) : x === "kara" ? (k.kasa < 0 ? 2 : 0.3) : x === "stadion" ? (k.poziom <= 5 ? 0.8 : 0) : 1)) ?? "wlasciciel";
  const klucz = `poza|${lid}|${k.id}|${rodzaj}|${s.sezon}`;
  if (rodzaj === "licencja") return { waga: 2, klucz, tekst: `📑 ${pref}: Komisja ds. Licencji ${organ} przyznała ${k.nazwa} licencję z nadzorem finansowym — klub musi co kwartał przedstawiać zaświadczenia o braku zaległości.` };
  if (rodzaj === "kara") return { waga: 2.4, klucz, tekst: `⚖️ ${pref}: ${k.nazwa} ${ukaranyKlub(k.nazwa)} odjęciem punktu za nieuregulowane zobowiązania wobec zawodników (decyzja Komisji Dyscyplinarnej ${organ}).`, po: () => { k.karaPunktowa = (k.karaPunktowa ?? 0) + 1; } };
  if (rodzaj === "stadion") return { waga: 1.6, klucz, tekst: `🏟 ${pref}: ${k.nazwa} rozegra najbliższy mecz u siebie bez publiczności — inspekcja ${organ} zakwestionowała stan techniczny trybuny i oświetlenia ewakuacyjnego.`, po: () => { k.sankcje = { ...(k.sankcje ?? {}), stadionZamkniety: Math.max(1, k.sankcje?.stadionZamkniety ?? 0) }; } };
  const f = firma(s, k.poziom <= 2 ? "zawodowy" : k.poziom <= 4 ? "polzawodowy" : "amatorski", r, k.miasto); const kw = kwota((k.poziom <= 4 ? 400000 : 60000) * (0.5 + r.f()));
  return { waga: 1.8, klucz, tekst: `💼 ${pref}: zmiana właściciela w ${k.nazwa} — większościowy pakiet przejmuje ${f.nazwa} (${f.branza}). Nowy właściciel zapowiada ${zl(kw)} na wzmocnienia i „awans w ciągu dwóch sezonów”.`, po: () => { k.wlasciciel = "inwestor"; k.kasa += kw; } };
}

function karuzela(s: StanGry, st: StanRezysera, moja: Liga | undefined): News | null {
  const lista = (st.karuzela ??= []);
  const dopisz = (wpis: string, klub: string) => { const i = lista.findIndex((x) => x.startsWith(klub + " — ")); if (i >= 0) lista.splice(i, 1); lista.push(wpis); };
  for (const liga of s.ligi) {
    if (liga === moja) continue;
    for (const id of liga.kluby) {
      const k = s.kluby[id]; if (!k) continue;
      const h = haszNazwy(`${k.trenerImie ?? ""} ${k.trenerNazwisko ?? ""}`); const kl = `tr:${id}`;
      if (st.pamiec[kl] != null && st.pamiec[kl] !== h && k.trenerNazwisko) dopisz(`${k.nazwa} — ${[k.trenerImie, k.trenerNazwisko].filter(Boolean).join(" ")}, ${nazwaLigi(liga.nazwa)}`, k.nazwa); // audyt r7: bez nawiasu w nawiasie („Klasa A, Grupa 2 (Kielce II)”)
      st.pamiec[kl] = h;
    }
  }
  if (lista.length < 2 || s.kolejka - (st.pamiec.karuzelaKol ?? -99) < 4) return null;
  const tekst = `🔁 Karuzela trenerska w innych ligach — nowi szkoleniowcy: ${lista.slice(-6).join("; ")}.`;
  return { waga: 1.5 + lista.length * 0.3, klucz: `karuzela|kar|${s.sezon}|${s.kolejka}`, tekst, po: () => { st.karuzela = []; st.pamiec.karuzelaKol = s.kolejka; } };
}
function haszNazwy(t: string): number { let h = 7; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0; return h; }
