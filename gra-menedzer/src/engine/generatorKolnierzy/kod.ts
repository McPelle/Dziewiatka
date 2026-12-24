// Kod tekstowy kołnierza (pole `Kit.kolnierz` — płynie przez wszystkie ścieżki strojów bez nowych pól), normalizacja,
// geometria (lustro GLSL z ui/three/kolnierz3d.ts) i krój bazowy dla układu przodu (ukladPiersi).
//
// Format: "K1.<typ>.<szer>.<glab>.<guziki>.<pasy>.<uklad>.<lam>.<wst>.<gladki>.<gs>.<c1>.<c2>.<c3>.<c4>" — liczby całkowite (mm),
// kolory bez „#” (6 znaków hex). Stare dane ("okragly" | "v" | "polo" | "stojka" | "guzik") dalej działają (normalizujKolnierz).
import { KOD_TYPU, TYPY_KROJU, type KrojBazowy, type OpisKolnierza, type TypKroju } from "./typy";

export const PREFIKS_KODU = "K1.";
export const jestKodemKolnierza = (k: unknown): k is string => typeof k === "string" && k.startsWith(PREFIKS_KODU);

const hex6 = (h: string) => { const x = h.replace("#", "").toLowerCase(); return (x.length === 3 ? x.split("").map((c) => c + c).join("") : x.slice(0, 6)).padEnd(6, "0"); };

/** Rodziny krojów (zależności parametrów). */
export const RODZINA_V: TypKroju[] = ["V", "zakladka", "sznurowany", "szpicWstawka"];
export const Z_LISTWA: TypKroju[] = ["polo", "henley", "stojka"];
const maGlab = (t: TypKroju) => RODZINA_V.includes(t) || Z_LISTWA.includes(t) || t === "wyciecie";

/** Zeruje parametry bez znaczenia dla danego kroju — dwa opisy wyglądające tak samo mają ten sam kod (odcisk). */
export function normalizuj<T extends OpisKolnierza>(o: T): T {
  const t = o.typ, r = { ...o };
  if (!maGlab(t)) r.glab = 0;
  if (t !== "polo" && t !== "henley") r.guziki = 0;
  if (!r.guziki) r.gs = 0;
  if (r.pasy === 0 || r.pasy === 3) r.uklad = 0;
  const uzC2 = r.pasy >= 1 || t === "sznurowany" || r.wst > 0 || r.gs === 2;
  const uzC3 = r.pasy >= 2 || r.lam || t === "szpicWstawka" || r.wst > 0;
  if (!uzC2) r.c2 = "000000"; if (!uzC3) r.c3 = "000000"; if (r.wst !== 1) r.c4 = "000000";
  r.c1 = hex6(r.c1); if (uzC2) r.c2 = hex6(r.c2); if (uzC3) r.c3 = hex6(r.c3); if (r.wst === 1) r.c4 = hex6(r.c4);
  return r;
}

export function koduj(o: OpisKolnierza): string {
  const n = normalizuj(o);
  return PREFIKS_KODU + [KOD_TYPU[n.typ], n.szer, n.glab, n.guziki, n.pasy, n.uklad, n.lam ? 1 : 0, n.wst, n.gladki ? 1 : 0, n.gs, n.c1, n.c2, n.c3, n.c4].join(".");
}

const pam = new Map<string, OpisKolnierza | null>();
export function dekoduj(kod: string | undefined): OpisKolnierza | null {
  if (!jestKodemKolnierza(kod)) return null;
  const z = pam.get(kod); if (z !== undefined) return z;
  const p = kod.slice(PREFIKS_KODU.length).split(".");
  let w: OpisKolnierza | null = null;
  if (p.length === 14) {
    const n = (i: number) => Number(p[i]) || 0;
    const typ = TYPY_KROJU[n(0)];
    if (typ) w = { typ, szer: n(1), glab: n(2), guziki: n(3), pasy: n(4), uklad: n(5), lam: n(6) === 1, wst: (n(7) & 3) as OpisKolnierza["wst"], gladki: n(8) === 1, gs: n(9), c1: "#" + p[10], c2: "#" + p[11], c3: "#" + p[12], c4: "#" + p[13] };
  }
  if (pam.size > 5000) pam.clear();
  pam.set(kod, w);
  return w;
}

// ——— geometria: LUSTRO funkcji kolnierz3dP z ui/three/kolnierz3d.ts (zmiana tu = zmiana tam; tester porównuje) ———
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const fract = (x: number) => x - Math.floor(x);
/** Parametry shadera: P = (szer m, glab m, guziki, styl guzików), typ — kod kroju. */
export function parametryP(o: Pick<OpisKolnierza, "typ" | "szer" | "glab" | "guziki" | "gs">): [number, number, number, number] {
  return [o.szer / 1000, o.glab / 1000, o.guziki, o.gs];
}
/** Kołnierz w punkcie siatki modelu (metry, przodem do +Z): [odległość od krawędzi otworu w głąb dzianiny (<0 — otwór),
 *  szerokość ściągacza, listwa 0/1, detal (0..1 guzik; 2 sznurowanie; 3 wstawka trójkątna; 4 zakładka; 5 szew koperty)]. */
export function kolnierzPunkt(typ: number, P: [number, number, number, number], x: number, y: number, z: number, bezElipsy = false): [number, number, number, number] {
  const kat = Math.atan2(x, z - 0.02), ak = Math.abs(kat);
  const az = z > 0.02 ? 0.071 : 0.068;
  const e = Math.hypot(x / 0.074, (z - 0.02) / az);
  const dE = bezElipsy ? -1 : (e - 1) * 0.072;
  const yEdge = 1.586 + 0.036 * ss(0, 1.5, ak) - 0.010 * ss(1.8, 3.1, ak);
  let dist = Math.max(dE, yEdge - y);
  const przod = z >= 0.03, ax = Math.abs(x), w = P[0], gl = 0 * P[1]; // 2.1.18 (wymóg gracza): zawsze zapięty pod szyję
  let det = 0, list = 0, guz = 0;
  if (przod && ax < 0.075) {
    if (gl > 0 && (typ === 1 || typ === 5 || typ === 8 || typ === 9)) { // 2.1.18: gl = 0 — wyłączona
      const vE = 1.586 - gl * (1 - ax / 0.075), dV = (vE - y) * 0.8;
      if (typ === 9) {
        const dH = 1.586 - gl * 0.55 - y, dT = Math.max(dV, dH);
        if (dV < 0 && dH > 0) det = 3;
        dist = Math.min(dist, dT);
      } else if (typ === 5) {
        const sL = (1.586 - gl * (1 + x / 0.075) - y) * 0.8;
        if (x > 0 && sL >= 0 && sL < w && dV < w) { dist = sL; det = 4; } else dist = Math.min(dist, dV);
      } else {
        dist = Math.min(dist, dV);
        if (typ === 8 && dist < 0 && y > 1.586 - gl + 0.004 && y < 1.58) {
          const s1 = fract((y + ax * 1.2) / 0.012);
          if (Math.abs(s1 - 0.5) > 0.36) { dist = 0.0003; det = 2; }
        }
      }
    }
    if (gl > 0 && typ === 10 && ax < 0.012) dist = Math.min(dist, (1.586 - gl * (1 - ax / 0.012) - y) * 0.7);
    // 2.1.18: mandaryn bez rozcięcia (dawniej szczelina 0.0035 m)
    if (typ === 7 && dist > 0 && dist < w && ax < w * 1.3 && Math.abs(x - (dist - w * 0.5) * 1.2) < 0.0008) det = 5;
    if ((typ === 2 || typ === 3 || typ === 4) && dist > 0) {
      const dol = 1.586 - gl;
      list = 0 * (ax < 0.013 && y >= dol ? 1 : 0); // 2.1.18: bez listwy
      const ng = P[2];
      if (ng > 0.5) {
        const top = typ === 2 ? 1.562 : 1.556, sp = Math.min(0.026, (top - dol - 0.008) / Math.max(ng - 1, 1));
        let d = 1;
        for (let i = 0; i < 3; i++) if (i < ng) d = Math.min(d, Math.hypot(x, y - (top - i * sp)));
        guz = 0 * (1 - ss(0.0034, 0.0046, d)); // 2.1.18: bez guzików
      }
    }
  }
  return [dist, w, list, det > 0 ? det : guz];
}

// ——— krój bazowy (ukladPiersi.KOLNIERZ_PRZOD — te same liczby; tester sprawdza zgodność z ui/three/ukladPiersi.ts) ———
export const KOPERTY: Record<KrojBazowy, { otwor: number; sciagacz: number; listwa?: number; polSzer: number }> = {
  okragly: { otwor: 1.586, sciagacz: 0.013, polSzer: 0.075 }, V: { otwor: 1.514, sciagacz: 0.014, polSzer: 0.075 },
  polo: { otwor: 1.586, sciagacz: 0.024, listwa: 1.505, polSzer: 0.075 }, stojka: { otwor: 1.586, sciagacz: 0.02, listwa: 1.505, polSzer: 0.075 },
  guzik: { otwor: 1.586, sciagacz: 0.013, listwa: 1.536, polSzer: 0.075 },
};
/** = ukladPiersi.brzegKolnierza (kopia — silnik nie importuje UI). */
export function brzegKoperty(kroj: KrojBazowy, x: number): number {
  const k = KOPERTY[kroj], ax = Math.abs(x);
  if (ax >= k.polSzer) return 1.6;
  let y = (kroj === "V" ? 1.586 - 0.072 * (1 - ax / k.polSzer) : k.otwor) - k.sciagacz;
  if (k.listwa && ax < 0.013) y = Math.min(y, k.listwa);
  return y;
}
/** Najniższy punkt kołnierza (ściągacz + szew, listwa, guziki, detale) nad x z przodu — zachowawczo (bez elipsy szyi). */
export function brzegOpisu(o: OpisKolnierza, x: number): number {
  const P = parametryP(o), t = KOD_TYPU[o.typ];
  let najn = 1.62;
  for (let y = 1.62; y > 1.44; y -= 0.0005) {
    const [d, w, l, det] = kolnierzPunkt(t, P, x, y, 0.1, true);
    if ((d >= 0 && d < w + 0.0024) || l > 0.5 || det > 0.01) najn = y;
  }
  return najn;
}
const KOLEJNOSC_BAZ: KrojBazowy[] = ["okragly", "guzik", "stojka", "polo", "V"];
/** Dawne kroje kolnierz3d.ts (te, na których stoi ukladPiersi i jego tester) jako opisy. */
export const KROJE_BAZOWE: Record<KrojBazowy, OpisKolnierza> = (() => {
  const o = (typ: TypKroju, szer: number, glab: number, guziki: number): OpisKolnierza => ({ typ, szer, glab, guziki, pasy: 0, uklad: 0, lam: false, wst: 0, gladki: false, gs: 0, c1: "#000000", c2: "#000000", c3: "#000000", c4: "#000000" });
  return { okragly: o("okragly", 13, 0, 0), V: o("V", 14, 72, 0), polo: o("polo", 24, 81, 2), guzik: o("henley", 13, 50, 1), stojka: o("stojka", 20, 81, 0) };
})();
const XS: number[] = []; for (let x = -0.074; x <= 0.0741; x += 0.002) XS.push(x);
let brzegiBaz: Record<KrojBazowy, number[]> | null = null;
const pamB = new Map<string, KrojBazowy | null>();
/** Krój bazowy dla układu przodu: pierwszy dawny krój (od najwyżej sięgającego), którego narysowany kształt zawiera cały
 *  kołnierz (ściągacz, listwa, guziki, detale) — układ herbu/śliniaka liczony dla bazy nie wejdzie na nowy krój. null — brak. */
export function krojBazowy(o: OpisKolnierza): KrojBazowy | null {
  const kl = `${o.typ}.${o.szer}.${o.glab}.${o.guziki}`;
  const z = pamB.get(kl); if (z !== undefined) return z;
  if (!brzegiBaz) { const b = {} as Record<KrojBazowy, number[]>; for (const k of KOLEJNOSC_BAZ) b[k] = XS.map((x) => brzegOpisu(KROJE_BAZOWE[k], x)); brzegiBaz = b; }
  const b = XS.map((x) => brzegOpisu(o, x));
  const w = KOLEJNOSC_BAZ.find((k) => XS.every((_, i) => b[i] >= brzegiBaz![k][i] - 0.0005)) ?? null;
  pamB.set(kl, w);
  return w;
}
/** Krój bazowy z kodu albo ze starej nazwy (wzorStroju.normalizujKolnierz). */
export function krojBazowyZKodu(k: string | undefined): KrojBazowy | undefined {
  const o = dekoduj(k); if (!o) return undefined;
  return krojBazowy(o) ?? (RODZINA_V.includes(o.typ) ? "V" : "stojka");
}

// ——— opis słowny (okno 360°, sklep kibica, tester) ———
const NAZWA: Record<TypKroju, string> = {
  okragly: "okrągły kołnierz", V: "dekolt w serek", polo: "kołnierzyk polo", henley: "okrągły kołnierz z listwą na guziki", stojka: "stójka z listwą",
  zakladka: "serek z zakładką", mandaryn: "stójka mandaryńska", kopertowy: "kołnierz kopertowy", sznurowany: "sznurowany dekolt retro",
  szpicWstawka: "serek z trójkątną wstawką", wyciecie: "okrągły kołnierz z wycięciem", podwojny: "podwójny ściągacz",
};
const LICZ = ["", "jednym", "dwoma", "trzema"];
export function opisSlowny(o: OpisKolnierza, nazwaKoloru: (hex: string) => string = (h) => h): string {
  const cz: string[] = [NAZWA[o.typ]];
  if (o.typ === "V") cz[0] = o.glab >= 60 ? "głęboki dekolt w serek" : "płytki dekolt w serek";
  if (o.guziki) cz.push(`na ${o.guziki === 1 ? "jeden guzik" : o.guziki + " guziki"}`);
  cz.push(`ściągacz ${nazwaKoloru(o.c1)}${o.gladki ? " gładki" : " prążkowany"}${o.szer >= 16 && o.typ !== "polo" ? ", szeroki" : ""}`);
  if (o.pasy) cz.push(`z ${LICZ[o.pasy]} ${o.pasy === 1 ? "paskiem" : "paskami"} (${[o.c2, o.c3, o.c2].slice(0, o.pasy).map(nazwaKoloru).join(", ")})`);
  if (o.lam) cz.push(`lamówka ${nazwaKoloru(o.c3)}`);
  if (o.typ === "szpicWstawka") cz.push(`wstawka ${nazwaKoloru(o.c3)}`);
  if (o.typ === "sznurowany") cz.push(`sznurowanie ${nazwaKoloru(o.c2)}`);
  if (o.wst === 1) cz.push("flaga na karku"); else if (o.wst === 2) cz.push("taśma w barwach na karku"); else if (o.wst === 3) cz.push("napis na karku");
  return cz.join(", ");
}
