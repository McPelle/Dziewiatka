// EW1 (2.4.0): układ ekranów wejścia do gry — start „Trzy światy” i menu „Noc meczowa”. Czyste funkcje (bez react-native), sprawdza je scripts/wejscie/tester.ts:
// żaden napis poniżej 11 px, cele dotyku co najmniej 44 px, nic nie wychodzi poza ekran od iPhone'a SE po 4K. Wymiary w px efektywnych (po skali z ds/responsywnosc).
export type TypWejscia = "szeroki" | "niski" | "pion";
export type Punkt = [number, number];

/** szeroki — komputer i tablet poziomo; niski — telefon poziomo; pion — telefon i tablet pionowo. */
export const typWejscia = (W: number, H: number): TypWejscia => (W > H * 1.05 && W >= 560 ? (H < 560 ? "niski" : "szeroki") : "pion");
const zakres = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), px = (v: number) => Math.round(v * 2) / 2;

export interface UkladMenu {
  typ: TypWejscia;
  /** odstęp od brzegu i między kaflami */ margines: number; odstep: number; gora: number;
  logo: { tarcza: number; napis: number };
  /** okrągły przycisk muzyki i dźwięków */ okragly: number;
  /** szerokość kolumny z kaflami */ kolumna: number; kolumnyKafli: 2 | 4;
  /** karta „Kontynuuj”: herb, nazwa klubu, podpis, przycisk ▶ */ glowna: { wys: number; herb: number; nad: number; nazwa: number; pod: number; graj: number; wciecie: number };
  /** wysokości rzędów kafli i pismo */ kafel: { wys1: number; wys2: number; pismo1: number; pismo2: number; pod: number };
  /** rząd małych przycisków */ maly: { wys: number; pismo: number };
  /** obraz zawodnika (proporcje 1080 × 1500), od dołu i środka ekranu; w pionie `dol` = odległość od dołu ekranu */ zawodnik: { szer: number; wys: number; srodek: number; dol: number };
  /** wysokość bloku: karta główna, kafle, małe przyciski */ blok: number;
  /** w pionie: miejsce pod blokiem w pierwszym widoku (życzenie świąteczne widać całe, nie przecięte brzegiem ekranu) */ spod: number;
}
export const PROPORCJE_ZAWODNIKA = 1080 / 1500;

/** Menu: `W`×`H` — całe okno, `B` — strefy, w których nic nie stoi (wcięcie, wyspa, pasek domowy), `okazja` — pod kaflami stoi dziś życzenie. */
export function ukladMenu(W: number, H: number, B: { gora: number; dol: number; lewo: number; prawo: number } = { gora: 0, dol: 0, lewo: 0, prawo: 0 }, okazja = false): UkladMenu {
  const typ = typWejscia(W, H), wW = W - B.lewo - B.prawo, wH = H - B.gora - B.dol;
  if (typ === "szeroki") {
    const k = zakres(Math.min(W / 1920, wH / 1080), 0.5, 2), margines = px(Math.max(24, 80 * k)), odstep = px(Math.max(10, 20 * k)), kolumna = px(Math.min(900 * k, wW * 0.52));
    const glowna = { wys: px(176 * k), herb: px(122 * k), nad: px(Math.max(11.5, 20 * k)), nazwa: px(62 * k), pod: px(Math.max(12, 22 * k)), graj: px(Math.max(44, 90 * k)), wciecie: px(34 * k) };
    const kafel = { wys1: px(226 * k), wys2: px(140 * k), pismo1: px(Math.max(18, 38 * k)), pismo2: px(Math.max(17, 34 * k)), pod: px(Math.max(11.5, 17.5 * k)) }, maly = { wys: px(Math.max(44, 58 * k)), pismo: px(Math.max(12.5, 20 * k)) };
    const wys = px(H * 1.0), szer = px(wys * PROPORCJE_ZAWODNIKA), prawaKolumny = B.lewo + margines + kolumna, srodek = px(Math.max(prawaKolumny + szer * 0.36, (prawaKolumny + W - B.prawo) / 2));
    return { typ, margines, odstep, gora: px(Math.max(12, 34 * k)), logo: { tarcza: px(78 * k), napis: px(330 * k) }, okragly: px(Math.max(44, 58 * k)), kolumna, kolumnyKafli: 2, glowna, kafel, maly, zawodnik: { szer, wys, srodek, dol: 0 }, blok: glowna.wys + kafel.wys1 + kafel.wys2 + maly.wys + odstep * 3, spod: 0 };
  }
  if (typ === "niski") {
    const k = zakres(Math.min(wW / 726, wH / 369), 0.8, 1.4), margines = px(12 * k), odstep = px(8 * k), kolumna = px(Math.min(wW * 0.67, 470 * k));
    const glowna = { wys: px(84 * k), herb: px(60 * k), nad: px(Math.max(11, 11 * k)), nazwa: px(28 * k), pod: px(Math.max(11.5, 12 * k)), graj: px(Math.max(44, 46 * k)), wciecie: px(14 * k) };
    const kafel = { wys1: px(94 * k), wys2: px(94 * k), pismo1: px(16 * k), pismo2: px(16 * k), pod: 11.5 }, maly = { wys: 44, pismo: px(Math.max(11.5, 12.5 * k)) }, wys = px(H * 1.04), szer = px(wys * PROPORCJE_ZAWODNIKA), prawaKolumny = B.lewo + margines + kolumna;
    return { typ, margines, odstep, gora: px(8 * k), logo: { tarcza: px(34 * k), napis: px(150 * k) }, okragly: 44, kolumna, kolumnyKafli: 4, glowna, kafel, maly, zawodnik: { szer, wys, srodek: px((prawaKolumny + W - B.prawo) / 2), dol: 0 }, blok: glowna.wys + kafel.wys1 + maly.wys + odstep * 2, spod: 0 };
  }
  const k = zakres(Math.min(W / 430, wH / 700), 0.72, 1.5), margines = px(Math.max(12, 16 * k)), odstep = px(10 * k), kolumna = px(Math.min(wW - 2 * margines, 640));
  const glowna = { wys: px(112 * k), herb: px(78 * k), nad: px(Math.max(11, 12 * k)), nazwa: px(36 * k), pod: px(Math.max(12, 13 * k)), graj: px(Math.max(44, 50 * k)), wciecie: px(16 * k) };
  const kafel = { wys1: px(130 * k), wys2: px(Math.max(56, 74 * k)), pismo1: px(21 * k), pismo2: px(20 * k), pod: px(Math.max(11, 12 * k)) }, maly = { wys: 44, pismo: px(Math.max(11, 12.5 * k)) };
  const blok = glowna.wys + kafel.wys1 + kafel.wys2 + maly.wys + odstep * 3, spod = okazja && wH >= 760 ? 46 : 14, dolBloku = B.dol + spod, goraBloku = H - dolBloku - blok, gora = px(Math.max(4, 8 * k));
  // zawodnik stoi nad kaflami: czubek głowy pod logo, dół zdjęcia schowany za kartą „Kontynuuj”
  const dol = H - goraBloku - px(64 * k), wys = px(zakres(H - dol - B.gora - gora - px(8 * k), 150, W * 1.5)), szer = px(wys * PROPORCJE_ZAWODNIKA);
  return { typ, margines, odstep, gora, logo: { tarcza: px(38 * k), napis: px(168 * k) }, okragly: 44, kolumna, kolumnyKafli: 2, glowna, kafel, maly, zawodnik: { szer, wys, srodek: px(W / 2), dol: px(dol) }, blok, spod };
}

/** Pismo złotej karty: nazwa klubu albo zawodnika w jednym wierszu lub dwóch (łamana tylko między słowami) — to, co da większe litery i zostawi oddech od ramki (na małym telefonie karta rośnie najwyżej o kilkanaście px); podpis w jednym wierszu, jeśli zmieści się od 11 px. */
export function pismoKarty(g: UkladMenu["glowna"], kolumna: number, tytul: string, pod: string, nad = ""): { nazwa: number; wiersze: 1 | 2; pod: number; wierszePod: 1 | 2; nad: number; odstepNad: number } {
  const ZNAK = 0.485, ZNAK_POD = 0.545, miejsce = kolumna - 3.5 * g.wciecie - g.herb - g.graj, s = tytul.split(/\s+/), jedenPod = miejsce / (ZNAK_POD * Math.max(1, pod.length)), wierszePod = jedenPod >= 11 ? 1 : 2, fPod = wierszePod === 1 ? Math.min(g.pod, jedenPod) : g.pod;
  let naj = tytul.length; for (let i = 1; i < s.length; i++) naj = Math.min(naj, Math.max(s.slice(0, i).join(" ").length, s.slice(i).join(" ").length)); // najdłuższy wiersz przy najlepszym podziale na dwa
  const jeden = Math.min(g.nazwa, miejsce / (ZNAK * tytul.length)), dwa = Math.min(g.nazwa * 0.86, Math.max(18.5, (g.wys * 0.88 - g.nad * 1.25 - fPod * 1.3 * wierszePod - 4) / 2.24), miejsce / (ZNAK * naj)), wiersze = jeden >= dwa || naj === tytul.length ? 1 : 2;
  const fNad = Math.max(12.5, g.nad * 1.14), odstepNad = zakres(miejsce / (Math.max(1, nad.length) * fNad) - 0.46, 0.02, 0.15); // napis nad nazwą wąskim pismem w jednym wierszu: litery rozsunięte tyle, ile jest miejsca
  return { nazwa: px(Math.max(15, wiersze === 1 ? jeden : dwa)), wiersze, pod: Math.floor(fPod * 10) / 10, wierszePod, nad: fNad, odstepNad: Math.floor(odstepNad * fNad * 10) / 10 };
}

export interface PanelStartu {
  /** prostokąt panelu na ekranie */ x: number; y: number; w: number; h: number;
  /** ukośny obrys w układzie panelu */ obrys: Punkt[];
  /** złote krawędzie (od–do) w układzie panelu */ linie: [Punkt, Punkt][];
  /** dokąd odjeżdża przy wejściu do menu (część szerokości i wysokości ekranu) */ odjazd: Punkt;
  /** które miejsce obrazu zostaje w kadrze, gdy panel ma inne proporcje niż obraz (object-position) */ kadr: string;
}
export interface UkladStartu { typ: TypWejscia; panele: PanelStartu[]; linia: number; logo: { tarcza: number; napis: number; pion: boolean; dol: number }; tekst: { pismo: number; dol: number } }

/** Start: trzy ukośne kadry — obok siebie na szerokim ekranie, jeden pod drugim na telefonie w pionie. Sąsiednie panele zachodzą na siebie o ukos, więc nie ma szpar. */
export function ukladStartu(W: number, H: number): UkladStartu {
  const typ = typWejscia(W, H);
  if (typ !== "pion") {
    const a = W / 3, sk = Math.min(0.111 * H, a * 0.28), k = typ === "niski" ? zakres(H / 720, 0.5, 0.8) : zakres(Math.min(W / 1920, H / 1080), 0.5, 2);
    const panele = [0, 1, 2].map((i): PanelStartu => {
      const x = i ? i * a - sk / 2 : 0, p = i < 2 ? (i + 1) * a + sk / 2 : W, w = p - x, l = i ? sk : 0, r = i < 2 ? sk : 0; // l, r: ukos z lewej i z prawej
      return { x, y: 0, w, h: H, obrys: [[l, 0], [w, 0], [w - r, H], [0, H]], linie: i < 2 ? [[[w, 0], [w - r, H]]] : [], odjazd: i === 0 ? [-0.45, 0] : i === 1 ? [0, -1.05] : [0.45, 0], kadr: "50% 50%" }; });
    return { typ, panele, linia: Math.max(2.5, 5 * k), logo: { tarcza: px(158 * k), napis: px(640 * k), pion: false, dol: px(typ === "niski" ? 78 * k + 14 : 158 * k) }, tekst: { pismo: px(Math.max(15, 30 * k)), dol: px(typ === "niski" ? 14 : 62 * k) } };
  }
  const h = 0.249 * H, sk = Math.min(0.102 * W, h * 0.3), k = zakres(Math.min(W / 430, H / 780), 0.7, 1.3);
  const panele = [0, 1, 2].map((i): PanelStartu => {
    const y = i ? i * h - sk / 2 : 0, d = (i + 1) * h + sk / 2, hh = d - y, g = i ? sk : 0; // górna i dolna krawędź wyżej z prawej strony
    return { x: 0, y, w: W, h: hh, obrys: [[0, g], [W, 0], [W, hh - sk], [0, hh]], linie: [[[0, hh], [W, hh - sk]]], odjazd: [i === 1 ? 1.05 : -1.05, 0], kadr: ["50% 50%", "50% 0%", "50% 80%"][i] }; }); // tablet: niski, szeroki kadr — głowa halowca w całości, przewrotka z plaży nad tarczą
  return { typ, panele, linia: Math.max(2, 3 * k), logo: { tarcza: px(92 * k), napis: px(318 * k), pion: true, dol: px(84 * k) }, tekst: { pismo: px(Math.max(15, 20 * k)), dol: px(36 * k) } };
}
/** Obrys do CSS clip-path. */
export const obrysCss = (o: Punkt[]): string => `polygon(${o.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(", ")})`;
