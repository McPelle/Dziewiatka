// Miejsca w biografii: realna miejscowość rodzinna z regionu klubu (z danych gry i współrzędnych),
// odległości, miejscownik nazw miejscowości („w Bochni”) i dopełniacz krajów („z Ukrainy”).
// Działa automatycznie dla nowych województw: pula miejscowości to miasta klubów w świecie gry + baza współrzędnych.
import { MIASTA, wspolrzedneMiasta } from "../../data/miasta";
import { MIASTA_DODATKOWE } from "../../data/miastaDodatkowe";
import { wojKlubu } from "../regiony";
import type { Klub, StanGry } from "../types";

export interface Miejscowosc { nazwa: string; lat: number; lon: number; woj?: string; klubPoziom?: number }

export interface IndeksMiejsc {
  miejsca: Miejscowosc[];
  poNazwie: Map<string, Miejscowosc>;
  /** Kluby wg miasta (do pierwszego klubu juniorskiego). */
  klubyMiasta: Map<string, Klub[]>;
  /** Kluby szczebla centralnego (akademie). */
  duze: Klub[];
}

const PODEJRZANE = /\(|\d|^[a-ząćęłńóśźż]/;
const ULICA = /^[A-ZŁŚŻŹĆ][a-ząćęłńóśźż]+(ska|cka|zka)$/; // pojedyncze słowo jak „Beskidzka” — raczej ulica/dzielnica niż miejscowość

export function indeksMiejsc(s: StanGry): IndeksMiejsc {
  const poNazwie = new Map<string, Miejscowosc>();
  const klubyMiasta = new Map<string, Klub[]>();
  const duze: Klub[] = [];
  const dodaj = (nazwa: string, wsp: [number, number] | undefined, woj?: string, poz?: number) => {
    if (!nazwa || !wsp || PODEJRZANE.test(nazwa)) return;
    const b = poNazwie.get(nazwa);
    if (b) { if (!b.woj && woj) b.woj = woj; if (poz != null) b.klubPoziom = Math.min(b.klubPoziom ?? 99, poz); return; }
    poNazwie.set(nazwa, { nazwa, lat: wsp[0], lon: wsp[1], woj, klubPoziom: poz });
  };
  for (const k of Object.values(s.kluby ?? {})) {
    if (!k || k.pozaLiga) continue;
    const woj = wojKlubu(k);
    const m = (k.miasto ?? "").trim();
    if (!m) continue;
    dodaj(m, wspolrzedneMiasta(m, woj), woj, k.poziom);
    if (!k.rezerwaDla) { const t = klubyMiasta.get(m) ?? []; t.push(k); klubyMiasta.set(m, t); }
    if (k.poziom <= 2 && !k.rezerwaDla) duze.push(k);
  }
  for (const [n, w] of Object.entries(MIASTA)) dodaj(n, w);
  for (const [n, w] of Object.entries(MIASTA_DODATKOWE)) if (!ULICA.test(n)) dodaj(n, w);
  return { miejsca: [...poNazwie.values()], poNazwie, klubyMiasta, duze };
}

export function km(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const R = 6371, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

export function polozenieKlubu(ix: IndeksMiejsc, k: Klub | undefined): Miejscowosc | undefined {
  if (!k) return undefined;
  const p = ix.poNazwie.get(k.miasto);
  if (p) return p;
  const w = wspolrzedneMiasta(k.miasto, wojKlubu(k));
  return w ? { nazwa: k.miasto, lat: w[0], lon: w[1], woj: wojKlubu(k) } : undefined;
}

/**
 * Miejscowość rodzinna Polaka: im niższa liga, tym bliżej klubu (B-klasa — sąsiednie wsie, Ekstraklasa — cała Polska).
 * `r` — deterministyczny los z ziarna osoby.
 */
export function wybierzMiejscowosc(ix: IndeksMiejsc, k: Klub | undefined, poziom: number, r: () => number): Miejscowosc | undefined {
  const baza = polozenieKlubu(ix, k);
  const wojK = k ? wojKlubu(k) : undefined;
  // lokalny chłopak z miasta klubu (w niższych ligach najczęściej)
  const zMiasta = poziom >= 7 ? 0.42 : poziom >= 5 ? 0.3 : poziom >= 3 ? 0.14 : 0.06;
  if (baza && r() < zMiasta) return baza;
  if (!baza) {
    const tego = ix.miejsca.filter((m) => wojK && m.woj === wojK);
    return tego.length ? tego[Math.floor(r() * tego.length)] : k ? { nazwa: k.miasto, lat: 0, lon: 0, woj: wojK } : undefined;
  }
  const promien = poziom >= 8 ? 22 : poziom >= 6 ? 35 : poziom >= 5 ? 55 : poziom >= 4 ? 90 : poziom >= 3 ? 160 : 9999;
  // lepsze kluby ściągają ludzi z daleka — ale nawet w Ekstraklasie połowa to „swoi” z województwa
  const daleko = poziom <= 2 ? r() < 0.5 : poziom <= 4 ? r() < 0.15 : r() < 0.03;
  const kand: [Miejscowosc, number][] = [];
  const maxDLat = (promien + 0.5) / 111.19; // odległość po kuli ≥ różnica szerokości — tańsze odrzucenie dalekich (scripts/wydajnosc)
  for (const m of ix.miejsca) {
    if (m === baza) continue;
    if (!daleko && Math.abs(m.lat - baza.lat) > maxDLat) continue;
    const d = km(baza, m);
    if (daleko) { if (d > 40 && (m.klubPoziom ?? 9) <= 8) kand.push([m, 1]); continue; }
    if (d > promien) continue;
    if (wojK && m.woj && m.woj !== wojK && poziom >= 5) continue; // niższe ligi — swoje województwo
    // bliżej = częściej; większe ośrodki (z klubem wyżej) nieco częściej
    const w = 1 / (1 + d / 12) * (m.klubPoziom != null ? 1 + (9 - m.klubPoziom) * 0.08 : 0.8);
    kand.push([m, w]);
  }
  if (!kand.length) return baza;
  let suma = 0; for (const [, w] of kand) suma += w;
  let x = r() * suma;
  for (const [m, w] of kand) { x -= w; if (x <= 0) return m; }
  return kand[kand.length - 1][0];
}

/** Pierwszy klub juniorski: prawdziwy klub z danych gry w tej miejscowości albo tuż obok (≤ 12 km). */
export function klubZMiejscowosci(ix: IndeksMiejsc, m: Miejscowosc | undefined, r: () => number): Klub | undefined {
  if (!m) return undefined;
  const tu = (ix.klubyMiasta.get(m.nazwa) ?? []).filter((k) => k.poziom >= 4);
  if (tu.length) return tu[Math.floor(r() * tu.length)];
  if (!m.lat) return undefined;
  let best: Klub | undefined, bd = 12;
  for (const [miasto, kl] of ix.klubyMiasta) {
    const p = ix.poNazwie.get(miasto); if (!p) continue;
    if (Math.abs(p.lat - m.lat) > 0.11) continue; // > 12 km po szerokości — na pewno dalej niż bd
    const d = km(m, p);
    if (d < bd) { const c = kl.filter((k) => k.poziom >= 5); if (c.length) { bd = d; best = c[Math.floor(r() * c.length)]; } }
  }
  return best;
}

/** Najbliższa akademia klubu szczebla centralnego (Ekstraklasa / I liga). */
export function najblizszaAkademia(ix: IndeksMiejsc, m: Miejscowosc | undefined, r: () => number): Klub | undefined {
  if (!ix.duze.length) return undefined;
  if (!m || !m.lat) return ix.duze[Math.floor(r() * ix.duze.length)];
  const z = ix.duze.map((k) => [k, polozenieKlubu(ix, k)] as const).filter(([, p]) => !!p).map(([k, p]) => [k, km(m, p!)] as const).sort((a, b) => a[1] - b[1]);
  if (!z.length) return undefined;
  // czasem nie najbliższa, tylko druga/trzecia (skauci jeżdżą szeroko)
  const i = r() < 0.7 ? 0 : Math.min(z.length - 1, 1 + Math.floor(r() * 2));
  return z[i][0];
}

// ——— Miejscownik miejscowości („w Bochni”, „we Wrocławiu”) ———
const MS: Record<string, string> = {
  Warszawa: "Warszawie", Kraków: "Krakowie", Łódź: "Łodzi", Wrocław: "Wrocławiu", Poznań: "Poznaniu", Gdańsk: "Gdańsku", Szczecin: "Szczecinie",
  Bydgoszcz: "Bydgoszczy", Lublin: "Lublinie", Białystok: "Białymstoku", Gdynia: "Gdyni", Częstochowa: "Częstochowie", Radom: "Radomiu",
  Toruń: "Toruniu", Kielce: "Kielcach", Rzeszów: "Rzeszowie", Olsztyn: "Olsztynie", Opole: "Opolu", Bochnia: "Bochni", Gorlice: "Gorlicach",
  Limanowa: "Limanowej", Wieliczka: "Wieliczce", Skawina: "Skawinie", Zakopane: "Zakopanem", Sopot: "Sopocie", Rumia: "Rumi", Reda: "Redzie",
  Wejherowo: "Wejherowie", Kartuzy: "Kartuzach", Kościerzyna: "Kościerzynie", Tczew: "Tczewie", Malbork: "Malborku", Słupsk: "Słupsku",
  Elbląg: "Elblągu", Ełk: "Ełku", Suwałki: "Suwałkach", Łomża: "Łomży", Legnica: "Legnicy", Wałbrzych: "Wałbrzychu", Zabrze: "Zabrzu",
  Bytom: "Bytomiu", Gliwice: "Gliwicach", Katowice: "Katowicach", Chorzów: "Chorzowie", Tychy: "Tychach", Sosnowiec: "Sosnowcu", Rybnik: "Rybniku",
  Koszalin: "Koszalinie", Kołobrzeg: "Kołobrzegu", Stargard: "Stargardzie", Świnoujście: "Świnoujściu", Police: "Policach", Nysa: "Nysie",
  Brzeg: "Brzegu", Kluczbork: "Kluczborku", Głogów: "Głogowie", Lubin: "Lubinie", Grudziądz: "Grudziądzu", Włocławek: "Włocławku",
  Inowrocław: "Inowrocławiu", Puck: "Pucku", Hel: "Helu", Lębork: "Lęborku", Bytów: "Bytowie", Chojnice: "Chojnicach", Człuchów: "Człuchowie",
  Ustka: "Ustce", Miastko: "Miastku", Żukowo: "Żukowie", Czersk: "Czersku", Brusy: "Brusach", Gniew: "Gniewie", Sztum: "Sztumie", Kwidzyn: "Kwidzynie",
  Pelplin: "Pelplinie", Tarnów: "Tarnowie", Brzesko: "Brzesku", Oświęcim: "Oświęcimiu", Myślenice: "Myślenicach", Wadowice: "Wadowicach",
  Andrychów: "Andrychowie", Chrzanów: "Chrzanowie", Olkusz: "Olkuszu", Miechów: "Miechowie", Proszowice: "Proszowicach", Dąbrowa: "Dąbrowie",
  "Nowy Sącz": "Nowym Sączu", "Nowy Targ": "Nowym Targu", "Stary Sącz": "Starym Sączu", "Bielsko-Biała": "Bielsku-Białej", "Jelenia Góra": "Jeleniej Górze",
  "Zielona Góra": "Zielonej Górze", "Gorzów Wielkopolski": "Gorzowie Wielkopolskim", "Stalowa Wola": "Stalowej Woli", "Starogard Gdański": "Starogardzie Gdańskim",
  "Pruszcz Gdański": "Pruszczu Gdańskim", "Nowy Staw": "Nowym Stawie", "Nowa Wieś": "Nowej Wsi", "Stara Wieś": "Starej Wsi", "Wielka Wieś": "Wielkiej Wsi",
  Mszana: "Mszanie", "Mszana Dolna": "Mszanie Dolnej", Tymbark: "Tymbarku", Jordanów: "Jordanowie", Sułkowice: "Sułkowicach", Zielonki: "Zielonkach",
  Niepołomice: "Niepołomicach", Nieciecza: "Niecieczy", Mielec: "Mielcu", Kalisz: "Kaliszu", Płock: "Płocku", Siedlce: "Siedlcach", Pruszków: "Pruszkowie", Chełm: "Chełmie", Krosno: "Krośnie", Gniezno: "Gnieźnie", Leszno: "Lesznie", Tarnobrzeg: "Tarnobrzegu",
  Jarosław: "Jarosławiu", Przemyśl: "Przemyślu", Sanok: "Sanoku", Zamość: "Zamościu", Łęczna: "Łęcznej", Puławy: "Puławach", Kęty: "Kętach", Słomniki: "Słomnikach",
};
const MS_TRUDNE = /(owa|ewa|ska|cka|zka|na|ra|ia|ja)$/;

function slowoMs(w: string): string | null {
  if (MS[w]) return MS[w];
  if (/ów$/.test(w)) return w.slice(0, -2) + "owie"; // Lubaczów → Lubaczowie (ó → o)
  if (/(ice|yce)$/.test(w)) return w.slice(0, -1) + "ach";
  if (/(ki|ny|ry|wy|ty|dy|ły)$/.test(w)) return null; // liczba mnoga różnie
  if (/ń$/.test(w)) return w.slice(0, -1) + "niu";
  if (/[^aeiouyąęó]ek$/.test(w)) return w.slice(0, -2) + "ku"; // Chełmek → Chełmku, Rożek → Rożku
  if (/(sk|ck|k|g)$/.test(w)) return w + "u";
  if (/(cz|sz|rz|ż|dz|j)$/.test(w)) return w + "u";
  if (/(in|yn|on|an)$/.test(w)) return w + "ie";
  if (/aw$/.test(w)) return w + "iu";
  if (/ew$/.test(w)) return w + "ie";
  if (/(sno|zno|sło|zło)$/.test(w)) return null;
  if (/(ko|no|wo|to)$/.test(w)) return w.slice(0, -1) + (/(ko)$/.test(w) ? "u" : "ie");
  if (/m$/.test(w)) return w + "iu";
  if (/(ec)$/.test(w)) return null;
  if (MS_TRUDNE.test(w)) return null;
  if (/ca$/.test(w)) return w.slice(0, -1) + "y";
  if (/(ła|ta|da|wa|ba|pa|ma|sa|za|fa)$/.test(w)) return null;
  return null;
}

/** „w Bochni” / „we Wrocławiu”; gdy odmiana niepewna — „w miejscowości X” (poprawnie i bez ryzyka błędu). */
export function wMiejscowosci(m: string): string {
  let ms: string | null = MS[m] ?? null;
  if (!ms && !/\s|-/.test(m)) ms = slowoMs(m);
  if (!ms) return `w miejscowości ${m}`;
  return (/^[WwFf][^aeiouyąęó]/.test(ms) ? "we " : "w ") + ms;
}

// ——— Kraje: dopełniacz („z Ukrainy”) ———
const KRAJ_D: Record<string, string> = {
  Niemcy: "Niemiec", Czechy: "Czech", Węgry: "Węgier", Włochy: "Włoch", Komory: "Komorów", "Stany Zjednoczone": "Stanów Zjednoczonych",
  Angola: "Angoli", Chile: "Chile", Mali: "Mali", Kongo: "Konga", Kosowo: "Kosowa", "Burkina Faso": "Burkina Faso", Cypr: "Cypru",
  "Demokratyczna Republika Kongo": "Demokratycznej Republiki Konga", "Republika Zielonego Przylądka": "Republiki Zielonego Przylądka",
  "Wybrzeże Kości Słoniowej": "Wybrzeża Kości Słoniowej", "Wyspy Świętego Tomasza i Książęca": "Wysp Świętego Tomasza i Książęcej",
  "Bośnia i Hercegowina": "Bośni i Hercegowiny", "Irlandia Północna": "Irlandii Północnej", "Macedonia Północna": "Macedonii Północnej",
  "Gwinea Bissau": "Gwinei Bissau", Gwinea: "Gwinei", Erytrea: "Erytrei", Białoruś: "Białorusi", Wenezuela: "Wenezueli",
};
export function zKraju(kraj: string): string {
  if (KRAJ_D[kraj]) return `z ${KRAJ_D[kraj]}`;
  const w = kraj;
  let d: string | null = null;
  if (/ia$/.test(w)) d = w.slice(0, -1) + "i";
  else if (/ja$/.test(w)) d = w.slice(0, -1) + "i";
  else if (/[kgl]a$/.test(w)) d = w.slice(0, -1) + "i";
  else if (/a$/.test(w)) d = w.slice(0, -1) + "y";
  else if (/[bcdfhjklmnprstwzł]$/.test(w)) d = w + "u";
  return d ? `z ${d}` : `z kraju: ${kraj}`;
}
