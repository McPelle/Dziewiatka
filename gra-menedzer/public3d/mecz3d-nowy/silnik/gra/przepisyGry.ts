// Przepisy, które zmieniają bieg gry i nie są samym faulem, autem ani spalonym: kartka pokazana dopiero w przerwie (korzyść), piłka odbita od sędziego i rzut sędziowski, drugi kontakt wznawiającego, gol prosto z rzutu
// sędziowskiego, ręka, symulowanie, za mała odległość przy wolnym, kolega na spalonym przed bramkarzem. Wspólne dla 11, hali i plaży; różnice są w tabeli NA.
// Źródła: IFAB Laws of the Game 2026/27, Przepisy 5, 8, 9, 11, 12, 13; Futsal Laws of the Game 2025/26 i Beach Soccer Laws of the Game 2024/25, Przepisy 5, 8, 9, 12, 13.
// MODEL: częstości (engine/przepisyIfab: NA_MECZ, POWODY_ZOLTEJ) — takich statystyk nikt nie publikuje. O tym, czy do czegoś dojdzie, decyduje to, co dzieje się z piłką i ludźmi na boisku.
import { predkosc, R } from "../../../../src/ui/mecz3d/rdzen/pilka";
import { BY, BZ, H, HX, HZ, KARNY, kl, lin, rampa, um, type Cialo, type Strona } from "./model";
import { gwizdekZaPodanie } from "./podanieDoBramkarza";
import { czekaNaPiasek, gwizdekStrefy } from "./strefaWolnego";
import { krokProtestu, porzucProtest } from "./protest";
import type { StanMeczu, Zaw } from "./stan";

/** powody kartek — dokładnie te zdania, po których raport meczu i komisja rozpoznają przewinienie (engine/przepisyIfab/sytuacje) */
export const POWOD = {
  dogso: "pozbawienie rywala realnej szansy na bramkę", dogsoKarny: "pozbawienie szansy na bramkę przy próbie gry piłką (w polu karnym — żółta)", ostre: "ostre wejście zagrażające zdrowiu rywala", brutalny: "brutalny faul",
  obiecujaca: "faul taktyczny — zatrzymanie obiecującej akcji", zTylu: "faul od tyłu", nierozwazny: "nierozważny atak na rywala", uporczywe: "uporczywe przewinienia", odleglosc: "niezachowanie odległości przy stałym fragmencie",
  symulacja: "symulowanie", reka: "zagranie ręką przerywające obiecującą akcję", rekaDogso: "zagranie ręką pozbawiające realnej szansy na bramkę", koszulka: "zdjęcie koszulki przy celebracji gola", wejscie: "wejście na boisko bez zgody sędziego", odepchniecie: "odepchnięcie rywala po gwizdku", uderzenie: "uderzenie rywala",
  protesty: "okazywanie niezadowolenia słowem lub czynem", slowa: "obraźliwe lub obelżywe słowa", naCzas: "opóźnianie wznowienia gry",
} as const;
/** kartka, której nie pokazuje się w chwili przewinienia */ export interface DoKartki { z: Zaw; kartka: 1 | 2; powod: string; /** zapisał ją już silnik meczu (koszulka po golu) — na boisku tylko ją widać */ zapisana?: boolean }
/** Czy wolno dać mu żółtą. W meczu z zapisu ligi (hala, plaża) tylko wtedy, gdy drużyna ma jeszcze kartkę w zapisie, a on nie ma żadnej: druga to czerwona, a czerwone są z zapisu (gra/kartkiLigi.ts). */
export const wolnoZolta = (g: StanMeczu, z: Zaw): boolean => !g.scen || (g.zolteLigi[z.sd] > 0 && !z.zolte);
const dys = (g: StanMeczu) => (g.mala ?? "11") as "11" | "futsal" | "plaza";

/** Liczby dyscyplin: [rywale od piłki przy rzucie sędziowskim, ręka przy bloku: szansa poza polem i we własnym polu, ile z nich to przewinienie poza polem i w polu, symulowanie na jeden nieudany odbiór, sędzia każe grać dalej zamiast kartki, za blisko przy wolnym (na jeden rzut wolny), wznawiający zapomina się i dotyka piłki drugi raz (na jedną taką okazję), przypadkowa ręka atakującego pod bramką (na przyjęcie na wysokości rąk), faul w ataku bez gwizdka (na odbiór na połowie rywala), odwet kolegi faulowanego (na faul)] */
const NA = {
  "11": { odstep: 4.3, reka: 0.16, rekaPole: 0.06, zla: 0.62, zlaPole: 0.34, udaje: 0.025, puszcza: 0.4, blisko: 0.006, zapomni: 0.025, rekaAtak: 0.14, faulAtak: 0.13, odwet: 0.009 },
  futsal: { odstep: 2.3, reka: 0.05, rekaPole: 0.02, zla: 0.6, zlaPole: 0.3, udaje: 0.005, puszcza: 0.4, blisko: 0, zapomni: 0.01, rekaAtak: 0, faulAtak: 0, odwet: 0.006 },
  plaza: { odstep: 2.3, reka: 0.05, rekaPole: 0.02, zla: 0.6, zlaPole: 0.3, udaje: 0.005, puszcza: 0.4, blisko: 0, zapomni: 0.01, rekaAtak: 0, faulAtak: 0, odwet: 0.006 },
};
/** zmiana liczb w testach strojenia */ export const przepisyStroj = NA;

// ——— kartki ———
/** Przepis 12 na dużym boisku: czy i za co jest kartka za ten faul. `obiecujaca` — przerwana obiecująca akcja: gdy sędzia puści korzyść, tej kartki nie ma. */
export function kartkaZaFaul(g: StanMeczu, z: Zaw, o: Zaw, q: { wslizg: boolean; zTylu: boolean; karny: boolean; sam: boolean; wGlab: number }): { kartka: 0 | 1 | 2; powod: string; obiecujaca: boolean } {
  const los = g.los, agr = um(z.u.agr), w = (kartka: 0 | 1 | 2, powod = "", obiecujaca = false) => ({ kartka, powod, obiecujaca }), sila = H(z.c.v[0] - o.c.v[0], z.c.v[1] - o.c.v[1]);
  if (q.sam && !q.karny) return w(2, POWOD.dogso);
  if (q.wslizg && los.szansa(0.05 * (q.zTylu ? 2 : 1) * lin(0.5, 1.6, agr) * rampa(sila, 3, 7.5))) return w(2, q.zTylu ? POWOD.brutalny : POWOD.ostre); // nadmierna siła
  if (q.sam) return w(1, POWOD.dogsoKarny);
  const ma = z.zolte ? 0.35 : 1; /* kto ma już żółtą, uważa, a sędzia z drugą się nie spieszy (MODEL: czerwone ok. 0,2 na mecz) */ if (q.wslizg && los.szansa((q.zTylu ? 0.6 : 0.4) * ma)) return w(1, q.zTylu ? POWOD.zTylu : POWOD.nierozwazny);
  const obiecuje = q.wGlab < -14; if (los.szansa((0.15 + 0.14 * agr + (obiecuje ? 0.08 : 0)) * ma)) return obiecuje && !q.wslizg ? w(1, POWOD.obiecujaca, true) : w(1, z.st.fau >= 4 ? POWOD.uporczywe : q.zTylu ? POWOD.zTylu : POWOD.nierozwazny);
  return z.st.fau >= 4 && !z.zolte && los.szansa(0.35) ? w(1, POWOD.uporczywe) : w(0);
}
/** Przepis 12 w hali i na plaży (poza meczem z zapisu ligi). Realna szansa: blisko, w biegu na bramkę i z piłką przy nodze, a do tego w hali bramka niestrzeżona albo więcej atakujących niż broniących z bramkarzem; na plaży nikogo z pola między faulowanym a bramkarzem. Próba gry piłką w polu karnym to tylko żółta. */
export function kartkaZaFaulMala(g: StanMeczu, z: Zaw, o: Zaw, q: { karny: boolean; zTylu: boolean; baza: number }): { kartka: 0 | 1 | 2; powod: string } {
  const los = g.los, D = g.dr[z.sd], k = -D.kier, [x, y] = o.c.p, b = g.b.p, dg = H(HX * k - x, y), idzie = (o.c.v[0] * (HX * k - x) - o.c.v[1] * y) / (dg || 1) > 1.2, przed = (p: Zaw) => p !== z && p.c.p[0] * k > x * k - 0.4, br = g.bramkarz(z.sd); let sam = dg < (g.mala === "plaza" ? 11 : 12) && idzie && H(b[0] - x, b[2] - y) < 1.6;
  if (sam && g.mala === "plaza") sam = !g.na(z.sd).some((p) => !p.br && przed(p) && g.odl(p, x, y) < 7); else if (sam) { const strzeze = !!br && g.wPolu(br.c.p[0], br.c.p[1], z.sd) && Math.abs(br.c.p[1] - (b[2] * (HX - Math.abs(br.c.p[0]))) / Math.max(0.5, HX - b[0] * k)) < 1.6, broni = g.na(z.sd).filter((p) => przed(p) && (!p.br || strzeze)).length, atak = g.na(o.sd).filter((p) => !p.br && p.c.p[0] * k > x * k - 2).length; sam = !strzeze || atak > broni; }
  if (sam && !q.karny) return { kartka: 2, powod: POWOD.dogso }; if (sam) return { kartka: 1, powod: POWOD.dogsoKarny }; return los.szansa((q.baza + 0.1 * um(z.u.agr) + (q.zTylu ? 0.08 : 0)) * (z.zolte ? 0.35 : 1)) ? { kartka: 1, powod: z.st.fau >= 4 ? POWOD.uporczywe : q.zTylu ? POWOD.zTylu : POWOD.nierozwazny } : { kartka: 0, powod: "" };
}
/** Przepisy 5.3 i 12: po korzyści i po radości kartka idzie przy najbliższej przerwie w grze. Woła `przerwa` każdego silnika. */
export function zalegleKartki(g: StanMeczu, cicho = false): void {
  for (const k of g.doKartki.splice(0)) { g.zd.push({ r: "kartka", kto: k.z, kartka: k.kartka, powod: k.powod, ...(cicho ? { cicho } : {}), ...(k.zapisana ? { zapisana: true } : {}) }); if (k.kartka === 2) { k.z.poza = true; if (g.ster === k.z) g.ster = null; } if (g.nast) g.nast.czas = Math.max(g.nast.czas, 2.4); }
}

/** Koszulka zdjęta po golu (Przepis 12): zawsze żółta, pokazana po radości. Druga żółta oznacza czerwoną. */
export function kartkaZaKoszulke(g: StanMeczu, z: Zaw, zapisana: boolean): void { const druga = ++z.zolte > 1; g.doKartki.push({ z, kartka: druga ? 2 : 1, powod: POWOD.koszulka, ...(zapisana ? { zapisana } : {}) }); g.licz("~koszulka po golu"); }

// ——— sędzia na drodze piłki, rzut sędziowski ———
/** Piłka w grze trafia sędziego (Przepis 9): odbija się od niego jak od ciała. Co dalej, rozstrzyga `poSedzim`. */
export function pilkaWSedziego(g: StanMeczu): void {
  const L = g.sedziowieNaBoisku, b = g.b; if (!L || g.wl || g.trzyma || g.seria || b.p[1] > 1.88 || (g.odSedziego && g.t - g.odSedziego.t < 1)) return;
  for (const c of L) {
    const x = b.p[0] - c.p[0], z = b.p[2] - c.p[1], d = H(x, z), y = b.p[1]; if (d > 0.5 || Math.abs(c.p[0]) > HX || Math.abs(c.p[1]) > HZ) continue; if (d > (y < 0.85 ? 0.2 : 0.26) + R * 0.8) continue;
    const nx = x / (d || 1), nz = z / (d || 1), vn = (b.v[0] - c.v[0]) * nx + (b.v[2] - c.v[1]) * nz; if (vn > -1.5) continue; if (y < 0.7 && g.los.szansa(0.25)) { g.odSedziego = { t: g.t, sd: -1, x: b.p[0], z: b.p[2], ost: g.ost }; return; } /* przeszła między nogami */
    b.v = [b.v[0] - 1.45 * vn * nx, Math.abs(b.v[1]) * 0.4 + g.los.n() * 1.2, b.v[2] - 1.45 * vn * nz]; b.v[0] *= 0.72; b.v[2] *= 0.72; b.w = [0, 0, 0]; b.ziemia = false; g.odSedziego = { t: g.t, sd: (g.ost?.sd ?? 0) as Strona, x: b.p[0], z: b.p[2], ost: g.ost }; g.nrDotk++; g.torT = -1; g.strzal = null; g.adresat = null; g.podawal = null; g.licz("~piłka w sędziego"); g.zd.push({ r: "wSedziego", kto: g.ost }); return;
  }
}
/** Rzut sędziowski (Przepis 8): w polu karnym piłkę dostaje bramkarz, gdzie indziej zawodnik drużyny, która ostatnia jej dotykała; pozostali 4 m od piłki (hala i plaża: 2 m). */
export function rzutSedziowski(g: StanMeczu, powod: string, sd: Strona, x: number, z: number): void {
  const b = g.b.p, pole = ([0, 1] as const).find((s) => g.wPolu(b[0], b[2], s) || g.wPolu(x, z, s)), br = pole !== undefined ? g.bramkarz(pole) : undefined, X = kl(x, -HX + 1.5, HX - 1.5), Z = kl(z, -HZ + 1, HZ - 1);
  g.licz("~rzut sędziowski"); g.zd.push({ r: "sedziowski", sd: br ? br.sd : sd, x: X, z: Z, pole: !!br, powod }, { r: "gwizdek" }); g.przerwa("sedziowski", br ? br.sd : sd, X, Z, 1.7, false, br);
}
/** Kto na rzut sędziowski stoi za blisko albo idzie za blisko (bez wyznaczonego miejsca szedł na swoją pozycję przez środek koła), odsuwa się na przepisową odległość. Także wtedy, gdy sędzia trzyma już piłkę. */
export function odstepSedziowski(g: StanMeczu): void { const n = g.nast ?? (g.faza === "wznowienie" ? g.wzn : null); if (n?.typ !== "sedziowski") return; const od = NA[dys(g)].odstep;
  for (const q of g.zaw) { if (q.poza || q === n.kto) continue; const p = q.c.p, cel = g.cele.get(q.id) ?? (g.faza === "wznowienie" ? q.c.cel : p); const wx = cel[0] - p[0], wy = cel[1] - p[1], u = kl(((n.x - p[0]) * wx + (n.z - p[1]) * wy) / (wx * wx + wy * wy || 1), 0, 1); if (H(p[0] + wx * u - n.x, p[1] + wy * u - n.z) >= od) continue; /* ani cel, ani droga do niego nie wchodzi w koło */ /* najbliższy punkt koła od strony, po której teraz jest: nie przechodzi obok piłki */ const x = p[0] - n.x, y = p[1] - n.z, d = H(x, y); g.cele.set(q.id, [n.x + (d > 0.1 ? x / d : -g.dr[q.sd].kier) * od, kl(n.z + (d > 0.1 ? y / d : 0) * od, -HZ + 0.5, HZ - 0.5)]); } }
/** Hala i plaża: czekający przy wznowieniu drepczą w miejscu, ale nie bliżej piłki, niż wolno — rywale 5 m, przy rzucie sędziowskim wszyscy 2 m (Przepisy 8, 13, 15, 17). */
export function pozaKolem(g: StanMeczu, z: Zaw, x: number, y: number): [number, number] { const w = g.wzn; if (!w || (w.typ !== "sedziowski" && (z.sd === w.sd || w.typ === "odBramki" || w.typ === "srodek"))) return [x, y]; const min = w.typ === "sedziowski" ? NA[dys(g)].odstep - 0.1 : 5.05, dx = x - w.x, dy = y - w.z, d = H(dx, dy) || 1; return d >= min ? [x, y] : [w.x + (dx / d) * min, w.z + (dy / d) * min]; }
/** Obiecująca akcja: piłka na połowie rywala, a między nią a bramką najwyżej dwóch obrońców. */
const obiecuje = (g: StanMeczu, sd: Strona): boolean => { const k = g.dr[sd].kier, x = g.b.p[0] * k; return x > HX * 0.3 && g.na((1 - sd) as Strona).filter((q) => !q.br && q.c.p[0] * k > x).length <= (g.mala ? 1 : 2); };
/** Przepis 9: po odbiciu od sędziego gra się zatrzymuje, gdy piłkę przejęła druga drużyna, zaczęła się obiecująca akcja albo piłka wpadła do bramki. */
function poSedzim(g: StanMeczu): boolean {
  const q = g.odSedziego; if (!q) return false; if (q.sd < 0) { if (g.t - q.t > 0.6) g.odSedziego = null; return false; } const s = q.sd as Strona, o = g.wl ?? g.trzyma; if (!o) { if (g.t - q.t > 3) g.odSedziego = null; return false; }
  g.odSedziego = null; if (o.sd === s && !obiecuje(g, s)) return false; rzutSedziowski(g, o.sd === s ? "piłka odbiła się od sędziego i zaczęła się z tego groźna akcja" : "piłka odbiła się od sędziego i zmieniła posiadanie", s, q.x, q.z); return true;
}

// ——— drugi kontakt wznawiającego ———
const sam = (g: StanMeczu, z: Zaw) => { const q = g.zWzn; return q && q.kto === z && q.typ !== "rekaBr" && q.typ !== "sedziowski" /* po rzucie sędziowskim wolno prowadzić dalej */ && g.ost === z && g.tKop === q.t ? q : null; };
/** Kto wznawiał, nie może zagrać piłki drugi raz, zanim dotknie jej ktoś inny (Przepisy 8 i 13–17), więc ją odpuszcza. SI zapomina się rzadko; graczowi gra w tym pomaga zawsze. */
export function musiOdpuscic(g: StanMeczu, z: Zaw): boolean { if (g.strefa && czekaNaPiasek(g, z)) return true; const q = sam(g, z); if (!q || g.t - q.t < 0.1) return false; q.zapomni ??= !g.palec(z) && g.los.szansa(NA[dys(g)].zapomni); return !q.zapomni; }
/** Woła silnik, zanim zapisze dotknięcie piłki. */
export function dotykaPonownie(g: StanMeczu, z: Zaw): void { const q = sam(g, z); if (q && g.faza === "gra" && !g.seria && g.t - q.t > 0.25) g.drugi = z; }
function drugiKontakt(g: StanMeczu, z: Zaw): boolean {
  const [x, , y] = g.b.p, o = g.najblizszy(x, y, (1 - z.sd) as Strona).z ?? g.na((1 - z.sd) as Strona)[0]; if (!o) return false; g.licz("~drugi kontakt"); g.zd.push({ r: "faul", kto: z, ofiara: o, kartka: 0, karny: false, x, z: y, posredni: true, rodzaj: "drugiKontakt" }, { r: "gwizdek" }); g.przerwa("wolny", o.sd, kl(x, -HX + 1, HX - 1), kl(y, -HZ + 0.6, HZ - 0.6), 1.3, true); return true;
}

// ——— ręka ———
/** Przepis 12.1: zablokowana piłka trafia obrońcę w rękę. Ręka przy ciele — gra dalej. Ręka, która powiększa obrys ciała — wolny bezpośredni, we własnym polu karny. Zwraca, czy był gwizdek. */
export function rekaPrzyBloku(g: StanMeczu, z: Zaw, strzal: boolean): boolean {
  const T = NA[dys(g)], y = g.b.p[1] - (z.c.y ?? 0), lezy = z.a?.r === "wslizg", [x, , w] = g.b.p; if (z.br || g.seria || g.faza !== "gra" || g.losStrzalu === "gol" || (lezy ? y > 0.6 : y < 0.72 || y > 1.62)) return false; const pole = g.wPolu(x, w, z.sd);
  if (!g.los.szansa(pole ? T.rekaPole : T.reka)) return false; const zla = g.los.szansa((pole ? T.zlaPole : T.zla) * (lezy ? 0.5 /* ręka, którą się podpiera */ : 1)), D = g.dr[z.sd], o = g.kopnal && g.kopnal.sd !== z.sd ? g.kopnal : g.najblizszy(x, w, (1 - z.sd) as Strona).z; if (!zla || !o) { g.licz("~ręka przy ciele"); g.zd.push({ r: "reka", kto: z, x, z: w }); return false; }
  const blisko = H(-HX * D.kier - x, w) < (g.mala ? 10 : 22), kartka: 0 | 1 | 2 = g.scen ? 0 : pole ? 0 /* niecelowa, w polu karnym: od 2024/25 bez kartki */ : strzal || blisko ? (g.los.szansa(0.6) ? 1 : 0) : 0; let kk: 0 | 1 | 2 = kartka; if (kk === 1 && ++z.zolte > 1) kk = 2;
  D.st.faule++; z.st.fau++; if (g.mala === "futsal") g.akum[z.sd]++; g.licz(pole ? "~ręka: karny" : "~ręka: wolny"); g.zd.push({ r: "faul", kto: z, ofiara: o, kartka: kk, karny: pole, x, z: w, rodzaj: "reka", powod: POWOD.reka }, { r: "gwizdek" }); const k = -D.kier;
  g.przerwa(pole ? "karny" : "wolny", o.sd, pole ? k * (HX - KARNY) : kl(x, -HX + 1, HX - 1), pole ? 0 : kl(w, -HZ + 0.6, HZ - 0.6), kk ? 2.4 : 1.4); if (kk === 2) g.wyklucz(z); return true;
}

/** Przepis 12.1: gol zdobyty zaraz po tym, jak piłka dotknęła ręki strzelca, jest nieważny, nawet gdy ręka była przypadkowa. Samo takie dotknięcie nie jest przewinieniem, więc gra toczy się dalej. */
export function rekaAtakujacego(g: StanMeczu, z: Zaw): void {
  const q = g.spornyAtak; if (q && (q.co === "reka" ? q.z !== z : q.z.sd !== z.sd)) g.spornyAtak = null; /* ktoś inny dotknął piłki */
  const y = g.b.p[1] - (z.c.y ?? 0), k = g.dr[z.sd].kier, [x, , w] = g.b.p; if (g.mala || g.spornyAtak || z.br || g.seria || g.faza !== "gra" || g.ost === z || y < 0.8 || y > 1.6 || HX - x * k > 20 || Math.abs(w) > 18 || !g.los.szansa(NA["11"].rekaAtak)) return;
  g.licz("~ręka strzelca"); g.spornyAtak = { co: "reka", z, x, y: w, t: g.t };
}
/** Faul atakującego przy odbiorze, którego sędzia nie dostrzegł: rywal leży, gra toczy się dalej, a gol z tej akcji sprawdza VAR. */
export function faulAtakujacego(g: StanMeczu, z: Zaw, o: Zaw): boolean {
  const k = g.dr[z.sd].kier; if (g.mala || g.seria || o.br || z.br || o.c.p[0] * k < 4 || !g.los.szansa(NA["11"].faulAtak)) return false;
  g.licz("~faul w ataku bez gwizdka"); g.spornyAtak = { co: "faul", z, o, x: o.c.p[0], y: o.c.p[1], t: g.t }; g.upadek(o, 2.1); g.zd.push({ r: "przeoczony", kto: z, ofiara: o, atak: true }); return true;
}

// ——— symulowanie ———
/** Przepis 12: po minięciu obrońcy atakujący kładzie się bez kontaktu. Sędzia daje kartkę i wolny pośredni (plaża: z własnej połowy — wolny ze środka boiska) albo pokazuje, żeby grać dalej. Zwraca, czy był upadek. */
export function symuluje(g: StanMeczu, o: Zaw, z: Zaw): boolean {
  const T = NA[dys(g)], k = g.dr[o.sd].kier, [x, y] = o.c.p; if (g.seria || g.palec(o) || o.br || x * k < (g.mala ? -HX : HX * 0.35) || !g.los.szansa(T.udaje * (g.wPolu(x, y, z.sd) ? 2.5 : 1))) return false; g.upadek(o, 2.3);
  if (g.los.szansa(T.puszcza) || !wolnoZolta(g, o)) { g.licz("~symulowanie: gramy dalej"); g.zd.push({ r: "udaje", kto: o, ofiara: z }); return true; } o.zolte++; const kk: 1 | 2 = o.zolte > 1 ? 2 : 1, srodek = g.mala === "plaza" && x * k < 0; g.licz("~symulowanie: kartka"); g.zd.push({ r: "faul", kto: o, ofiara: z, kartka: kk, karny: false, x, z: y, rodzaj: "symulacja", powod: POWOD.symulacja, posredni: g.mala !== "plaza", ...(srodek ? { zeSrodka: true } : {}) }, { r: "gwizdek" });
  g.przerwa("wolny", z.sd, srodek ? 0 : kl(x, -HX + 1, HX - 1), srodek ? 0 : kl(y, -HZ + 0.6, HZ - 0.6), 2.4, g.mala !== "plaza"); if (kk === 2) g.wyklucz(o); return true;
}

// ——— hala i plaża: zmiennik za wcześnie na boisku, piłka w suficie ———
/** Przepis 3.7: zmiennik wbiegł, zanim kolega opuścił boisko. Żółta dla zmiennika i rzut wolny: w hali pośredni z miejsca piłki, na plaży z miejsca piłki albo ze środka, gdy piłka była na połowie winnych. */
export function zaWczesnie(g: StanMeczu, z: Zaw): void {
  const [x, , y] = g.b.p, r = (1 - z.sd) as Strona, kk: 1 | 2 = ++z.zolte > 1 ? 2 : 1, gra = g.faza === "gra", srodek = g.mala === "plaza" && x * g.dr[z.sd].kier < 0, o = g.najblizszy(x, y, r).z ?? g.na(r)[0]; g.licz("~zmiennik za wcześnie"); if (!gra || !o) { g.zd.push({ r: "kartka", kto: z, kartka: kk, powod: POWOD.wejscie }); if (kk === 2) g.wyklucz(z); return; }
  g.zd.push({ r: "faul", kto: z, ofiara: o, kartka: kk, karny: false, x, z: y, rodzaj: "wejscie", powod: POWOD.wejscie, posredni: g.mala !== "plaza", ...(srodek ? { zeSrodka: true } : {}) }, { r: "gwizdek" }); g.przerwa("wolny", r, srodek ? 0 : kl(x, -HX + 1, HX - 1), srodek ? 0 : kl(y, -HZ + 0.6, HZ - 0.6), 2.4, g.mala !== "plaza"); if (kk === 2) g.wyklucz(z);
}
/** Przepis 3.8 (IFAB 2026/27): kto musi czekać na zgodę sędziego, a wraca bez niej, dostaje żółtą. Wpłynął na grę — wolny bezpośredni z tego miejsca (we własnym polu karnym karny); nie wpłynął — pośredni z miejsca piłki. Korzyść rywala ma pierwszeństwo. */
function krokBezZgody(g: StanMeczu): boolean {
  const q = g.bezZgody; if (!q) return false; const z = q.z, [bx, , by] = g.b.p, r = (1 - z.sd) as Strona; if (z.poza) { g.bezZgody = null; return false; } const kartka = (): 1 | 2 => (++z.zolte > 1 ? 2 : 1);
  if (g.faza !== "gra") { if (g.faza === "stop") { g.bezZgody = null; const kk = kartka(); g.zd.push({ r: "kartka", kto: z, kartka: kk, powod: POWOD.wejscie }); if (g.nast) g.nast.czas = Math.max(g.nast.czas, 2.4); if (kk === 2) g.wyklucz(z); } return false; }
  const d = g.odl(z, bx, by), wplywa = g.wl === z || g.trzyma === z || (g.ost === z && g.t - q.od > 0.2) || (d < 2.5 && g.wl?.sd === r), ile = g.t - q.od; if (!wplywa && (ile < 2.4 || (g.wl?.sd === r && Math.abs(bx - HX * g.dr[r].kier) < 25 && ile < 8))) return false;
  const o = g.najblizszy(bx, by, r).z ?? g.na(r)[0]; if (!o) return false; g.bezZgody = null; const kk = kartka(), x = wplywa ? z.c.p[0] : bx, y = wplywa ? z.c.p[1] : by, karny = wplywa && g.wPolu(x, y, z.sd); g.licz(`~powrót bez zgody: ${wplywa ? "wpływ na grę" : "bez wpływu"}`);
  g.zd.push({ r: "faul", kto: z, ofiara: o, kartka: kk, karny, x, z: y, rodzaj: "bezZgody", powod: POWOD.wejscie, ...(wplywa ? {} : { posredni: true }) }, { r: "gwizdek" }); g.przerwa(karny ? "karny" : "wolny", r, karny ? -g.dr[z.sd].kier * (HX - KARNY) : kl(x, -HX + 1, HX - 1), karny ? 0 : kl(y, -HZ + 0.6, HZ - 0.6), 2.4, !wplywa); if (kk === 2) g.wyklucz(z); return true;
}
/** spód dźwigarów hali [m]; wpisuje obraz, gdy hala już stoi (obraz/hale.ts). MODEL dla testów bez obrazu: 8,5 m */ export const SUFIT = { wys: 8.5 };
/** Futsal, Przepis 9.3: piłka trafiła w sufit — wrzut nogą dla rywali drużyny, która ostatnia jej dotknęła, z linii bocznej najbliżej tego miejsca. */
function sufit(g: StanMeczu): boolean {
  const b = g.b; if (g.mala !== "futsal" || b.p[1] < SUFIT.wys || b.v[1] <= 0) return false; const [x, , y] = b.p, sd = (g.ost ? 1 - g.ost.sd : 0) as Strona; b.p[1] = SUFIT.wys; b.v = [b.v[0] * 0.7, -b.v[1] * 0.45, b.v[2] * 0.7]; g.licz("~sufit"); g.zd.push({ r: "sufit", kto: g.ost, x, z: y }, { r: "gwizdek" }, { r: "aut", sd, strzelec: null }); g.przerwa("aut", sd, kl(x, -HX + 0.4, HX - 0.4), (y < 0 ? -1 : 1) * HZ, 1.5); return true;
}

// ——— za blisko przy wolnym ———
/** Przepis 13.2 i 12: przy wolnym ktoś staje tuż przed piłką i nie pozwala szybko zagrać — kartka i cofa się na swoje miejsce. Woła `przerwa` dużego boiska, gdy miejsca są już rozdane. */
export function zaBlisko(g: StanMeczu): void {
  g.blisko = null; const n = g.nast; if (n?.typ !== "wolny" || g.seria || g.doKartki.length || !g.los.szansa(NA[dys(g)].blisko)) return; const k = g.dr[n.sd].kier, q = g.na((1 - n.sd) as Strona).filter((z) => !z.br && !g.palec(z) && z.stun <= 0 && g.odl(z, n.x, n.z) < 14).sort((a, b) => g.odl(a, n.x, n.z) - g.odl(b, n.x, n.z))[0]; if (!q || (q.zolte && !g.los.szansa(0.2)) /* z żółtą na koncie nikt nie ryzykuje */) return;
  const x = HX * k - n.x, y = -n.z, d = H(x, y) || 1, c = g.cele.get(q.id) ?? [n.x + (x / d) * 9.6, n.z + (y / d) * 9.6]; g.blisko = { z: q, t: 2.1, cel: [c[0], c[1]] }; g.cele.set(q.id, [n.x + (x / d) * 2.1, n.z + (y / d) * 2.1]); n.czas = Math.max(n.czas, 2.4);
}
function krokBlisko(g: StanMeczu): void { const q = g.blisko, n = g.nast; if (!q || !n) return; if (q.t > 0 && g.tFazy >= q.t) { q.t = -1; q.z.zolte++; const kk: 1 | 2 = q.z.zolte > 1 ? 2 : 1; g.licz("~za blisko przy wolnym"); g.zd.push({ r: "kartka", kto: q.z, kartka: kk, powod: POWOD.odleglosc }); n.czas = Math.max(n.czas, g.tFazy + 2.6); g.cele.set(q.z.id, q.cel); if (kk === 2) g.wyklucz(q.z); } }

// ——— szybki wolny ———
/** Przepis 13.3: poszkodowani mogą zagrać od razu, nie czekając na 9,15 m. SI robi to, gdy ktoś stoi przy piłce, a przed nim są wolni koledzy; do bramki jest za daleko na strzał i nikt nie dostaje kartki. Woła `przerwa` dużego boiska. */
export function szybkiWolny(g: StanMeczu): void {
  const n = g.nast; if (n?.typ !== "wolny" || g.seria || g.blisko || g.czl === n.sd || n.czas > 1.35) return; const k = g.dr[n.sd].kier, dg = H(HX * k - n.x, n.z); if (dg < 30 || n.x * k < -HX * 0.5) return;
  const swoi = g.na(n.sd).filter((z) => !z.br && z.stun <= 0 && z.a?.r !== "upadek"), z = swoi.map((q) => ({ q, d: g.odl(q, n.x, n.z) })).sort((a, b) => a.d - b.d)[0]; if (!z || z.d > 7) return; const wolni = swoi.filter((q) => q !== z.q && q.c.p[0] * k > n.x * k + 5 && g.odl(q, n.x, n.z) < 38 && g.najblizszy(q.c.p[0], q.c.p[1], (1 - n.sd) as Strona).d > 3.5).length;
  if (!wolni || !g.los.szansa(wolni > 1 ? 0.3 : 0.12)) return; n.kto = z.q; n.szybko = true; n.czas = 0.4 + z.d * 0.12; g.cele.set(z.q.id, [n.x - k * 0.8, n.z]); g.licz("~szybki wolny");
}
/** Gracz zagrywa szybko zwykłym przyciskiem podania, zanim przerwa się skończy. Zwraca, czy polecenie poszło na szybki wolny. */
export function szybkoGracz(g: StanMeczu, p: { b: string; sila: number }): boolean {
  const n = g.nast; if (g.faza !== "stop" || n?.typ !== "wolny" || g.czl !== n.sd || g.seria || g.blisko || g.doKartki.length || !/^(podanie|gora|prostopadle|prostopadleGora)$/.test(p.b)) return false; if (n.szybko) return true; const z = g.na(n.sd).filter((q) => !q.br && q.stun <= 0 && q.a?.r !== "upadek").sort((a, b) => g.odl(a, n.x, n.z) - g.odl(b, n.x, n.z))[0]; if (!z || g.odl(z, n.x, n.z) > 9 || n.czas > 3.5) return false;
  n.kto = z; n.szybko = true; n.czas = Math.min(n.czas, g.tFazy + 0.15 + g.odl(z, n.x, n.z) * 0.1); g.cele.set(z.id, [n.x - g.dr[n.sd].kier * 0.8, n.z]); g.bufor = { akcja: p as NonNullable<StanMeczu["bufor"]>["akcja"], do: g.t + 4 }; g.licz("~szybki wolny gracza"); return true;
}

// ——— gol nieważny ———
/** Przepis 11.2: w chwili strzału kolega na spalonym stoi między piłką a bramkarzem i go zasłania albo mu przeszkadza. Woła duże boisko przy strzale (lista spalonych jest już policzona). */
export function zaslaniaBramkarza(g: StanMeczu, sd: Strona): Zaw | null {
  const br = g.bramkarz((1 - sd) as Strona), b = g.b.p; if (!br || !g.naSpalonym.length) return null; const x = br.c.p[0] - b[0], z = br.c.p[1] - b[2], d = H(x, z); if (d < 3) return null;
  return g.naSpalonym.find((q) => { const a = q.c.p[0] - b[0], c = q.c.p[1] - b[2], w = (a * x + c * z) / d, bok = Math.abs(a * z - c * x) / d; return w > 0.5 && w < d && d - w < 7 && bok < 0.55; }) ?? null;
}
/** Gol, którego przepisy nie uznają, choć piłka jest w siatce: prosto od sędziego (Przepis 9) albo z rzutu sędziowskiego, zanim piłki dotknął ktoś drugi (Przepis 8). `gwizdek` — gra wznowiona rzutem sędziowskim; `zBoku` — jak po wyjściu za linię. */
export function golNiewazny(g: StanMeczu): "gwizdek" | "zBoku" | null {
  const q = g.odSedziego; if (q && q.sd >= 0 && g.ost === q.ost) { g.odSedziego = null; rzutSedziowski(g, "piłka wpadła do bramki prosto od sędziego", q.sd as Strona, q.x, q.z); return "gwizdek"; } return g.rzutS ? "zBoku" : null;
}

// ——— odwet po faulu ———
/** Przepis 12, gwałtowne zachowanie i odepchnięcie po gwizdku: kolega faulowanego rusza do winnego. Żółta, przy uderzeniu czerwona; gra i tak stoi, więc wznowienie się nie zmienia. W hali i na plaży tylko, gdy liga ma jeszcze kartkę tej drużyny. */
export function odwet(g: StanMeczu, z: Zaw, o: Zaw, ostry: boolean): void {
  const n = g.nast; g.odwet = null; if (!n || g.seria || g.korzysc || z.poza || z.br) return; const q = g.na(o.sd).filter((x) => x !== o && !x.br && x.stun <= 0 && !x.a && !g.palec(x) && g.odl(x, z.c.p[0], z.c.p[1]) < (g.mala ? 9 : 15)).sort((a, b) => g.odl(a, z.c.p[0], z.c.p[1]) - g.odl(b, z.c.p[0], z.c.p[1]))[0]; if (!q || !g.los.szansa(NA[dys(g)].odwet * lin(0.4, 1.8, um(q.u.agr)) * (ostry ? 4 : 1))) return;
  const czerwona = g.los.szansa(0.25) || q.zolte > 0; if (g.scen && (czerwona || g.zolteLigi[q.sd] <= 0)) return; const t = 1 + g.odl(q, z.c.p[0], z.c.p[1]) / 4.5 + (ostry ? 1.6 : 0.6); g.odwet = { kto: q, komu: z, t, kartka: czerwona ? 2 : 1, cel: g.cele.get(q.id) ?? null }; n.czas = Math.max(n.czas, t + 4); g.licz(czerwona ? "~odwet: czerwona" : "~odwet: żółta"); g.zd.push({ r: "odwet", kto: q, komu: z, t });
}
function krokOdwetu(g: StanMeczu): void {
  const q = g.odwet, n = g.nast; if (!q || !n) return; const a = q.kto, b = q.komu, dx = a.c.p[0] - b.c.p[0], dy = a.c.p[1] - b.c.p[1], d = H(dx, dy) || 1; if (q.t > 0) { g.cele.set(a.id, [b.c.p[0] + (dx / d) * 0.55, b.c.p[1] + (dy / d) * 0.55]); a.pil = 0.8; }
  if (q.t > 0 && g.tFazy >= q.t) { q.t = -1; if (q.cel) g.cele.set(a.id, q.cel); if (q.kartka === 1 && !wolnoZolta(g, a)) return; if (q.kartka === 1) a.zolte++; if (d < 1.6) { b.c.v[0] -= (dx / d) * 1.5; b.c.v[1] -= (dy / d) * 1.5; } const kk: 1 | 2 = q.kartka === 2 || a.zolte > 1 ? 2 : 1; n.czas = Math.max(n.czas, g.tFazy + 3); g.zd.push({ r: "kartka", kto: a, kartka: kk, powod: q.kartka === 2 && a.zolte < 2 ? POWOD.uderzenie : POWOD.odepchniecie }); if (kk === 2) g.wyklucz(a); }
}

/** Jeden krok przepisów: silnik woła go po ruchu piłki. Zwraca, czy był gwizdek. */
export function krokPrzepisow(g: StanMeczu): boolean {
  if (g.bezZgody && krokBezZgody(g)) return true;
  if (g.faza === "stop") { g.rekaOdKolegi = [false, false]; g.zlePodanie = null; krokBlisko(g); krokOdwetu(g); if (g.protest) krokProtestu(g); return false; } if (g.protest) porzucProtest(g); if (g.zlePodanie && gwizdekZaPodanie(g)) return true; if (g.zleStrefa && gwizdekStrefy(g)) return true; g.odwet = null; if (g.faza !== "gra" || g.seria) { g.drugi = null; return false; } if (g.rzutS && g.ost && g.ost !== g.rzutS) g.rzutS = null;
  { const w = g.wl, q = w && !g.drugi ? sam(g, w) : null; if (q && g.t - q.t > 0.3) g.drugi = w; } /* zagrał i poprowadził sam */
  if (g.drugi) { const z = g.drugi; g.drugi = null; if (drugiKontakt(g, z)) return true; } return sufit(g) || poSedzim(g);
}
/** Piłka leci jak strzał do bramki: pomocnicze dla sędziego, który schodzi z linii. */
export const leciDoBramki = (g: StanMeczu): boolean => { const b = g.b, s = Math.sign(b.v[0]) || 1, t = (HX * s - b.p[0]) / (b.v[0] || 1e-6); return predkosc(b) > 8 && t > 0 && t < 2 && Math.abs(b.p[2] + b.v[2] * t) < BZ + 1 && b.p[1] + b.v[1] * t - 4.9 * t * t < BY + 1; };
/** Środek ciała sędziego w układzie silnika (pole `sedziowieNaBoisku`). */
export type SedziaNaBoisku = Cialo;
