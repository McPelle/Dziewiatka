// Wydajność nowego meczu 3D: profile urządzeń i regulator jakości (czysty TS — test w scripts/mecz3d, użycie w scenie).
// Profil „iPhone 17 Pro Max · 4K” celuje w 60 kl./s przy pełnej jakości; słabe telefony same schodzą w dół — PŁYNNIE:
// najpierw rozdzielczość renderowania (krok 5%, bez skoku obrazu), dopiero potem szczeble jakości (cienie, tłum, trawa, efekty),
// z histerezą (w dół po 1 s przekroczenia budżetu, w górę po 4 s zapasu), żeby obraz nie „pompował”.
// Pamięć Safari: każdy szczebel ma limit tekstur (MB) — sceny KTX2/Basis ładują warianty zgodnie z nim.

export type NazwaProfilu = "iphone17promax" | "iphone" | "android" | "slaby" | "komputer" | "iphoneSlaby";
export interface SzczebelJakosci {
  nazwa: string;
  /** cienie: 0 brak, 1 tylko słońce 1024, 2 słońce 2048 + kontakt pod zawodnikami */ cienie: 0 | 1 | 2;
  /** liczba kibiców (instancje) */ tlum: number;
  /** gęstość trawy 3D (0 = sama tekstura) */ trawa: number;
  /** efekty: blask reflektorów, głębia ostrości w zbliżeniach */ bloom: boolean; dof: boolean;
  /** maks. rozmiar tekstur postaci (px) i limit pamięci tekstur (MB) */ tekstury: 1024 | 2048 | 4096; pamiecMB: number;
}
export const SZCZEBLE: SzczebelJakosci[] = [
  { nazwa: "minimalna", cienie: 0, tlum: 1500, trawa: 0, bloom: false, dof: false, tekstury: 1024, pamiecMB: 180 },
  { nazwa: "niska", cienie: 1, tlum: 4000, trawa: 0, bloom: false, dof: false, tekstury: 1024, pamiecMB: 260 },
  { nazwa: "średnia", cienie: 1, tlum: 9000, trawa: 0.4, bloom: true, dof: false, tekstury: 2048, pamiecMB: 380 },
  { nazwa: "wysoka", cienie: 2, tlum: 16000, trawa: 0.7, bloom: true, dof: true, tekstury: 2048, pamiecMB: 520 },
  { nazwa: "4K", cienie: 2, tlum: 26000, trawa: 1, bloom: true, dof: true, tekstury: 4096, pamiecMB: 760 },
];
export interface ProfilUrzadzenia { nazwa: NazwaProfilu; opis: string; celKl: number; szczebelStartowy: number; skalaMax: number; skalaMin: number; /** maks. piksele renderowania (szer × wys) */ pikseleMax: number }
export const PROFILE: Record<NazwaProfilu, ProfilUrzadzenia> = {
  iphone17promax: { nazwa: "iphone17promax", opis: "iPhone 17 Pro Max · 4K · 60 kl./s", celKl: 60, szczebelStartowy: 4, skalaMax: 1, skalaMin: 0.6, pikseleMax: 3840 * 2160 },
  iphone: { nazwa: "iphone", opis: "iPhone · 60 kl./s", celKl: 60, szczebelStartowy: 3, skalaMax: 1, skalaMin: 0.55, pikseleMax: 2556 * 1179 },
  // najsłabszy wspierany iPhone (SE 2./3. gen., XR/11 — A12–A13, 3–4 GB, WebGL2): start „niska”, rozdzielczość ≤ ekranu natywnego
  iphoneSlaby: { nazwa: "iphoneSlaby", opis: "iPhone SE/XR · 60 kl./s", celKl: 60, szczebelStartowy: 1, skalaMax: 0.85, skalaMin: 0.5, pikseleMax: 1792 * 828 },
  android: { nazwa: "android", opis: "Android · 60 kl./s", celKl: 60, szczebelStartowy: 2, skalaMax: 1, skalaMin: 0.5, pikseleMax: 2400 * 1080 },
  slaby: { nazwa: "slaby", opis: "słaby telefon · 30 kl./s", celKl: 30, szczebelStartowy: 1, skalaMax: 0.8, skalaMin: 0.45, pikseleMax: 1600 * 720 },
  komputer: { nazwa: "komputer", opis: "komputer · 60 kl./s", celKl: 60, szczebelStartowy: 3, skalaMax: 1, skalaMin: 0.6, pikseleMax: 3840 * 2160 },
};

/** Rozpoznanie profilu z danych przeglądarki (UA, ekran, rdzenie, pamięć). iPhone 17 Pro Max: ekran 440×956 pt × 3. */
export function wykryjProfil(o: { ua: string; szer: number; wys: number; dpr: number; rdzenie?: number; pamiecGB?: number; /** WEBGL_debug_renderer_info: UNMASKED_RENDERER */ gpu?: string }): NazwaProfilu {
  const ios = /iPhone|iPad/.test(o.ua), andr = /Android/.test(o.ua);
  // najsłabszy wspierany Android: GPU klasy Mali-G52/G51/G57 MC1–2, Adreno 5xx/6x0 niskie, PowerVR; 3–4 GB RAM
  if (andr && o.gpu && /Mali-G5[1-7]|Mali-T|Adreno \(TM\) (5\d\d|6[01]\d)|PowerVR/i.test(o.gpu)) return "slaby";
  const krotszy = Math.min(o.szer, o.wys), dluzszy = Math.max(o.szer, o.wys);
  if (ios) {
    if (krotszy >= 440 && dluzszy >= 956 && o.dpr >= 3) return "iphone17promax";
    // SE 2./3. gen. (375×667 pt @2) i XR/11 (414×896 pt @2) — ekrany @2× z A12–A13 (Apple, specyfikacje techniczne modeli)
    if (o.dpr <= 2 && ((krotszy === 375 && dluzszy === 667) || (krotszy === 414 && dluzszy === 896))) return "iphoneSlaby";
    return "iphone";
  }
  if (andr) return (o.rdzenie ?? 4) <= 4 || (o.pamiecGB ?? 4) <= 4 ? "slaby" : "android";
  return (o.rdzenie ?? 8) <= 2 ? "slaby" : "komputer";
}

/** Bok mapy cieni słońca: 4096 na szczeblu 4K, 2048 wysoka, 1024 niżej. iPhone/iPad najwyżej 2048 — mapa 4096 z buforem głębi to
 *  128 MB pamięci karty (2048: 32 MB), a Safari zamyka stronę po przekroczeniu limitu (zgłoszenie gracza 25.12, iPhone Pro Max). */
export const bokMapyCieni = (j: SzczebelJakosci, ios: boolean): number => (j.nazwa === "4K" && !ios ? 4096 : j.cienie > 1 ? 2048 : 1024);

/** Próbki MSAA celu kompozytora. Ekran z gęstością ≥ 2,5 — nigdy: decyduje gęstość EKRANU, nie chwilowa gęstość renderu. Do 2.1.25
 *  regulator, schodząc z rozdzielczością przy spadku płynności (×3 → ×2,4), włączał tu MSAA ×4: +222 MB w chwili przeciążenia. */
export const probkiMsaaEkranu = (dprEkranu: number, gestoscRenderu: number, probki: number): number => (dprEkranu >= 2.5 || gestoscRenderu >= 2.5 ? 0 : probki);

/** O ile szczebli niżej zacząć mecz 3D po awarii strony w meczu (czarna skrzynka: strona zginęła na ekranie „mecz”). Każda awaria
 *  tej samej wersji gry z 14 dni = szczebel niżej; awarie starszych wersji z 3 dni = razem najwyżej jeden. Czysta funkcja. */
export function obnizkaPoAwariach(historia: readonly { kiedy: number; przyczyna: string; poprzednia?: { ekran?: string | null; wersja?: string } }[], wersja: string | undefined, teraz: number): number {
  const DOBA = 86_400_000, awarie = historia.filter((r) => r.przyczyna === "awaria" && /mecz/.test(r.poprzednia?.ekran ?? ""));
  const te = awarie.filter((r) => r.poprzednia?.wersja === wersja && teraz - r.kiedy < 14 * DOBA).length;
  const stare = awarie.some((r) => r.poprzednia?.wersja !== wersja && teraz - r.kiedy < 3 * DOBA) ? 1 : 0;
  return te + stare;
}
/** Profil z niższym szczeblem startowym (i sufitem regulatora); najniżej „niska” — chyba że profil sam zaczyna niżej. */
export const profilPoAwariach = (p: ProfilUrzadzenia, o: number): ProfilUrzadzenia =>
  o > 0 ? { ...p, szczebelStartowy: Math.max(Math.min(1, p.szczebelStartowy), p.szczebelStartowy - o) } : p;

/** Wybór gracza z Ustawień → Grafika (słaby / średni / wysoki / 4K) jako sufit meczu: może profil urządzenia tylko obniżyć. Do 2.2.0 mecz w ogóle nie
 *  czytał tego ustawienia — iPhone Pro Max rysował w 4K (560 MB karty) także na „Słabym” i Safari zamykało grę. „auto” = bez zmian. */
const SUFIT_GRACZA: Record<string, { szczebel: number; dpr: number }> = { slaby: { szczebel: 1, dpr: 1.75 }, sredni: { szczebel: 2, dpr: 2.25 }, wysoki: { szczebel: 3, dpr: 2.6 } };
export function profilWgGracza(p: ProfilUrzadzenia, wybor: string, dpr: number): ProfilUrzadzenia {
  const s = SUFIT_GRACZA[wybor]; if (!s) return p;
  const skalaMax = +Math.min(p.skalaMax, s.dpr / Math.max(1, dpr)).toFixed(3);
  return { ...p, szczebelStartowy: Math.min(p.szczebelStartowy, s.szczebel), skalaMax, skalaMin: Math.min(p.skalaMin, skalaMax) };
}

export interface StanRegulatora { szczebel: number; skala: number; srMs: number; p95: number; kl: number; zmiany: number; historia: number[] }
/** Regulator: wołać co klatkę z czasem klatki [ms]. Zwraca true, gdy zmienił szczebel albo skalę (scena przelicza). */
export class RegulatorJakosci {
  readonly st: StanRegulatora;
  private nad = 0; private pod = 0; private okno: number[] = [];
  constructor(readonly profil: ProfilUrzadzenia) {
    this.st = { szczebel: profil.szczebelStartowy, skala: profil.skalaMax, srMs: 1000 / profil.celKl, p95: 1000 / profil.celKl, kl: profil.celKl, zmiany: 0, historia: [] };
  }
  get budzet() { return 1000 / this.profil.celKl; }
  get jakosc(): SzczebelJakosci { return SZCZEBLE[this.st.szczebel]; }
  klatka(ms: number): boolean {
    const s = this.st; this.okno.push(ms); if (this.okno.length > 90) this.okno.shift();
    s.srMs += (ms - s.srMs) * 0.08; s.kl = 1000 / s.srMs;
    if (this.okno.length >= 30) { const v = [...this.okno].sort((a, b) => a - b); s.p95 = v[Math.floor(v.length * 0.95)]; }
    const b = this.budzet;
    // budżet z zapasem na vsync (iOS: klatka 16,7 ms; > 18 ms = zgubiona)
    if (s.srMs > b * 1.08 || s.p95 > b * 1.6) { this.nad += ms; this.pod = 0; } else if (s.srMs < b * 0.78 && s.p95 < b * 1.1) { this.pod += ms; this.nad = 0; } else { this.nad = Math.max(0, this.nad - ms); this.pod = Math.max(0, this.pod - ms); }
    if (this.nad > 1000) { this.nad = 0; return this.zmien(-1); }
    if (this.pod > 4000) { this.pod = 0; return this.zmien(1); }
    return false;
  }
  private zmien(k: -1 | 1): boolean {
    const s = this.st, p = this.profil;
    if (k < 0) {
      if (s.skala > p.skalaMin + 0.001) s.skala = Math.max(p.skalaMin, +(s.skala - 0.05).toFixed(2)); // najpierw rozdzielczość
      else if (s.szczebel > 0) { s.szczebel--; s.skala = Math.min(p.skalaMax, s.skala + 0.15); } // szczebel niżej, część rozdzielczości wraca
      else return false;
    } else {
      if (s.skala < p.skalaMax - 0.001) s.skala = Math.min(p.skalaMax, +(s.skala + 0.05).toFixed(2));
      else if (s.szczebel < p.szczebelStartowy) { s.szczebel++; s.skala = Math.max(p.skalaMin, s.skala - 0.1); }
      else return false;
    }
    s.zmiany++; s.historia.push(s.szczebel * 100 + Math.round(s.skala * 100)); if (s.historia.length > 50) s.historia.shift();
    return true;
  }
  /** Rozmiar bufora renderowania dla płótna [px CSS] przy danym DPR — z limitem pikseli profilu. */
  rozmiar(szer: number, wys: number, dpr: number): { w: number; h: number; ratio: number } {
    let ratio = dpr * this.st.skala;
    const px = szer * wys * ratio * ratio; if (px > this.profil.pikseleMax) ratio *= Math.sqrt(this.profil.pikseleMax / px);
    return { w: Math.round(szer * ratio), h: Math.round(wys * ratio), ratio };
  }
  opis(): string { return `${this.profil.opis} · jakość ${this.jakosc.nazwa} · ${Math.round(this.st.skala * 100)}%`; }
}
