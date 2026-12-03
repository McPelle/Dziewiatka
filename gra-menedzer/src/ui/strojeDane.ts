// Komplety strojów klubów (3 dla zawodników z pola + 3 bramkarskie) i dobór na mecz bez kolizji kolorów —
// tak jak przed meczem robi sędzia: gospodarz gra w wybranym komplecie, gość zakłada taki, który się nie zlewa,
// bramkarze muszą się różnić od obu drużyn, a sędzia zakłada kolor różny od wszystkich.
import type { Klub } from "../engine/types";
import { barwyKlubu, barwyWyjazdowe, hashNazwy, odcien } from "./barwy";
import { STROJE_BRAMKARZY } from "../data/strojeBramkarzy";
import { STROJE_KLUBOW } from "../data/stroje";

export type Wzor = "jednolity" | "pasy" | "rekaw";
/** Komplet. `wzor` (3 wzory) czyta też portret (Twarz.tsx); `wzorSvg` to bogatszy wzór grafiki stroju (StrojSvg.tsx), a
 *  `spodenki`/`getry` — kolory z danych strojów (gdy brak: spodenki w drugim kolorze, getry w kolorze koszulki). */
export interface Kit { baza: string; dodatek: string; wzor: Wzor; nazwa: string; wzorSvg?: "poziome" | "szarfa" | "polowki"; spodenki?: string; getry?: string; /** krój kołnierza z danych ("okragly" | "v" | "polo" | "stojka"); brak — dobierany */ kolnierz?: string; /** kolor numerów, kołnierza, rękawy z danych */ wyglad?: import("./three/wzorStroju").WygladKompletu }

// Paleta typowych barw bramkarskich (producenci co sezon: neon, zieleń, róż, czerń, pomarańcz, fiolet, turkus, szarość…)
const PALETA_BR: [string, string][] = [["#1b8a3a", "#0c3d1a"], ["#f1c40f", "#1a1a1a"], ["#d81b60", "#ffffff"], ["#111111", "#f1c40f"], ["#ff7a00", "#1a1a1a"], ["#6a1b9a", "#e1bee7"], ["#00a5a8", "#003d3e"], ["#7f8c8d", "#212121"], ["#c6ff00", "#1a1a1a"], ["#1565c0", "#bbdefb"], ["#b71c1c", "#ffcdd2"], ["#ff4081", "#1a1a1a"], ["#004d40", "#a7ffeb"], ["#ffffff", "#111111"]];
/** Stroje bramkarskie: prawdziwe (z danych), a jeśli ich brak — 3 różne komplety dobrane do barw klubu (kontrast z polem). */
function strojeBramkarza(nazwa: string, dom: string, wyj: string): Kit[] {
  const baza = nazwa.replace(/\s+(II|III|IV)(?=\s|$)/, "");
  const real = STROJE_BRAMKARZY[nazwa] ?? STROJE_BRAMKARZY[baza];
  const nazwy = ["BR domowy", "BR wyjazdowy", "BR trzeci"];
  const h = hashNazwy(baza);
  const kand = PALETA_BR.filter(([c]) => roznicaKolorow(c, dom) > 160 && roznicaKolorow(c, wyj) > 160);
  const lista = kand.length >= 3 ? kand : PALETA_BR;
  const wybrane: [string, string][] = [];
  for (let i = 0; wybrane.length < 3 && i < lista.length * 2; i++) { const c = lista[(h + i * 5) % lista.length]; if (!wybrane.some((w) => w[0] === c[0] || roznicaKolorow(w[0], c[0]) < 120)) wybrane.push(c); }
  while (wybrane.length < 3) wybrane.push(PALETA_BR[(h + wybrane.length * 3) % PALETA_BR.length]);
  const wz: Wzor[] = ["rekaw", "jednolity", "rekaw"];
  const gen: Kit[] = wybrane.map(([b, d], i) => ({ baza: b, dodatek: d, wzor: ((h >>> (i + 1)) % 3 === 0 ? "jednolity" : wz[i]), nazwa: nazwy[i] }));
  if (!real?.length) return gen;
  // prawdziwe komplety najpierw; brakujące uzupełnia generator (kolor wyraźnie inny niż prawdziwe)
  const wynik: Kit[] = real.slice(0, 3).map((r) => ({ baza: r.baza, dodatek: r.dodatek, wzor: r.wzor, nazwa: r.nazwa, ...kolorySpodenek(r as { spodenki?: string; getry?: string }) }));
  for (const g of gen) { if (wynik.length >= 3) break; if (!wynik.some((w) => roznicaKolorow(w.baza, g.baza) < 120)) wynik.push({ ...g, nazwa: nazwy[wynik.length] }); }
  for (const c of PALETA_BR) { if (wynik.length >= 3) break; if (!wynik.some((w) => roznicaKolorow(w.baza, c[0]) < 120)) wynik.push({ baza: c[0], dodatek: c[1], wzor: "jednolity", nazwa: nazwy[wynik.length] }); }
  return wynik;
}

/** Trzeci komplet: w niższych ligach zwykle kolor uzupełniający barw klubu (drugi kolor herbu) albo czerń/szarość. */
function trzeciKomplet(nazwa: string, p: string, d: string): Kit {
  const h = hashNazwy(nazwa);
  if (roznicaKolorow(d, "#ffffff") > 120 && roznicaKolorow(d, p) > 150) return { baza: d, dodatek: p, wzor: "jednolity", nazwa: "Trzeci" };
  const opcje: [string, string][] = [["#111111", p], ["#3b3f45", p], [odcien(p, -0.35), d]];
  const [b, a] = opcje[h % opcje.length];
  return { baza: b, dodatek: a, wzor: h % 2 ? "rekaw" : "jednolity", nazwa: "Trzeci" };
}

export function kity(klub: Klub): { pole: Kit[]; bramkarz: Kit[] } {
  const [p, d] = barwyKlubu(klub.nazwa);
  const wzorPole: Wzor = hashNazwy(klub.nazwa) % 3 === 0 ? "pasy" : hashNazwy(klub.nazwa) % 3 === 1 ? "rekaw" : "jednolity";
  // kluby bez danych o strojach: część domowych kompletów jednolitych dostaje klasyczny wzór polskich boisk (obręcze / szarfa)
  const hz = hashNazwy(klub.nazwa) >>> 4;
  const wzorSvg: Kit["wzorSvg"] = wzorPole === "jednolity" ? (hz % 5 === 0 ? "poziome" : hz % 5 === 1 ? "szarfa" : undefined) : undefined;
  const gen: Kit[] = [
    { baza: p, dodatek: d, wzor: wzorPole, nazwa: "Domowy", ...(wzorSvg ? { wzorSvg } : {}) },
    { baza: barwyWyjazdowe(klub.nazwa)[0], dodatek: barwyWyjazdowe(klub.nazwa)[1], wzor: "rekaw", nazwa: "Wyjazdowy" },
    trzeciKomplet(klub.nazwa, p, d),
  ];
  // prawdziwe komplety z pola (rezerwy — jak pierwsza drużyna); brakujące uzupełnia generator z barw klubu
  const bazaN = klub.nazwa.replace(/\s+(II|III|IV)(?=\s|$)/, "");
  const real = STROJE_KLUBOW[klub.nazwa] ?? STROJE_KLUBOW[bazaN];
  const pole: Kit[] = real?.length ? real.slice(0, 3).map((r) => ({ baza: r.baza, dodatek: r.dodatek, wzor: r.wzor, nazwa: r.nazwa, ...kolorySpodenek(r) })) : [];
  for (const g of gen) { if (pole.length >= 3) break; if (!pole.some((x) => roznicaKolorow(x.baza, g.baza) < 110)) pole.push(g); }
  for (const c of ["#ffffff", "#111111", "#7f8c8d"]) { if (pole.length >= 3) break; if (!pole.some((x) => roznicaKolorow(x.baza, c) < 110)) pole.push({ baza: c, dodatek: p, wzor: "jednolity", nazwa: "Trzeci" }); }
  const dom = pole[0]?.baza ?? p, wyj = pole[1]?.baza ?? barwyWyjazdowe(klub.nazwa)[0];
  return { pole, bramkarz: strojeBramkarza(klub.nazwa, dom, wyj) };
}

function kolorySpodenek(r: { spodenki?: string; getry?: string; kolnierz?: string }): Pick<Kit, "spodenki" | "getry" | "kolnierz"> {
  return { ...(r.spodenki ? { spodenki: r.spodenki } : {}), ...(r.getry ? { getry: r.getry } : {}), ...(r.kolnierz ? { kolnierz: r.kolnierz } : {}) };
}

const rgb = (hex: string) => { const h = hex.replace("#", ""); const v = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; };
/** Różnica kolorów (0–~765) ważona jak ludzkie oko. */
export function roznicaKolorow(a: string, b: string): number {
  const [r1, g1, b1] = rgb(a), [r2, g2, b2] = rgb(b);
  const rm = (r1 + r2) / 2;
  return Math.sqrt((2 + rm / 256) * (r1 - r2) ** 2 + 4 * (g1 - g2) ** 2 + (2 + (255 - rm) / 256) * (b1 - b2) ** 2);
}
/** Czy dwa komplety się zlewają (koszulki zbyt podobne). */
export function zlewaSie(a: Kit, b: Kit): boolean {
  const g = (k: Kit) => (k.wzor === "pasy" ? [k.baza, k.dodatek] : [k.baza]);
  const d = Math.min(...g(a).flatMap((x) => g(b).map((y) => roznicaKolorow(x, y))));
  return d < 150;
}
export interface StrojeMeczu { dom: { pole: Kit; br: Kit }; gosc: { pole: Kit; br: Kit }; sedzia: Kit; wyborDom: [number, number]; wyborGosc: [number, number]; kolizja: boolean; uwagi: string[] }

/**
 * Dobór strojów wg uchwały PZPN IX/140 § 13 (i art. 6 regulaminu 1./2./3. Ligi):
 * ust. 1 — gospodarz gra w barwach klubowych i zawiadamia gościa o strojach; gość musi to uwzględnić;
 * ust. 2 — gdy mimo to stroje są podobne, na polecenie sędziego zmienia gospodarz, a karę dyscyplinarną ponosi gość;
 * ust. 3 — koszulka bramkarza musi kontrastować z koszulkami obu drużyn (inaczej zmienia bramkarz);
 * sędzia — koszulka odmienna od wszystkich (dostarcza gospodarz).
 * `moj` = wybór gracza [pole, bramkarz] dla jego drużyny.
 */
export function dobierzStroje(dom: Klub, gosc: Klub, mojaStrona: "dom" | "gosc", moj?: [number, number]): StrojeMeczu {
  const kd = kity(dom), kg = kity(gosc);
  const uwagi: string[] = [];
  const wolny = (lista: Kit[], zajete: Kit[], start = 0) => {
    for (let i = 0; i < lista.length; i++) { const j = (start + i) % lista.length; if (!zajete.some((z) => zlewaSie(lista[j], z))) return j; }
    return -1;
  };
  // gospodarz ogłasza strój (gracz-gospodarz wybiera sam, AI — strój domowy)
  let d0 = mojaStrona === "dom" ? moj?.[0] ?? 0 : 0;
  // gość dobiera strój, który się nie zlewa (gracz-gość: jego wybór, jeśli dozwolony)
  let g0 = mojaStrona === "gosc" && moj && !zlewaSie(kg.pole[moj[0]], kd.pole[d0]) ? moj[0] : wolny(kg.pole, [kd.pole[d0]], mojaStrona === "gosc" ? moj?.[0] ?? 1 : 1);
  let kolizja = false;
  if (g0 < 0) {
    // § 13 ust. 2: gość nie ma odmiennego kompletu → gospodarz zmienia na polecenie sędziego, karę płaci gość
    kolizja = true; g0 = 0;
    const nd = wolny(kd.pole, [kg.pole[0]], d0 + 1);
    d0 = nd >= 0 ? nd : d0;
    uwagi.push(`⚠ Kolizja strojów: ${gosc.nazwa} nie przywiózł kompletu w innych barwach. Na polecenie sędziego ${dom.nazwa} zmienia stroje — odpowiedzialność dyscyplinarną ponosi drużyna gości.`);
  }
  const pola = [kd.pole[d0], kg.pole[g0]];
  // § 13 ust. 3: bramkarze kontrastują z obiema drużynami (i ze sobą nawzajem)
  const brOk = (k: Kit) => !pola.some((p) => zlewaSie(k, p));
  let d1 = mojaStrona === "dom" && moj && brOk(kd.bramkarz[moj[1]]) ? moj[1] : wolny(kd.bramkarz, pola);
  if (d1 < 0) d1 = 0;
  let g1 = mojaStrona === "gosc" && moj && brOk(kg.bramkarz[moj[1]]) && !zlewaSie(kg.bramkarz[moj[1]], kd.bramkarz[d1]) ? moj[1] : wolny(kg.bramkarz, [...pola, kd.bramkarz[d1]], 1);
  if (g1 < 0) g1 = 1;
  if (mojaStrona === "gosc" && moj && g1 !== moj[1]) uwagi.push("🧤 Koszulka Twojego bramkarza nie kontrastowała z drużynami — bramkarz zmienił ją na polecenie sędziego.");
  const wszystkie = [kd.pole[d0], kg.pole[g0], kd.bramkarz[d1], kg.bramkarz[g1]];
  // Stroje sędziowskie PZPN (dostawca ZINA, model TERRA): czarny z limonkowymi, żółty neon z czarnymi, turkusowy z czarnymi,
  // pomarańczowy z turkusowymi wstawkami; spodenki czarne. Cały zespół sędziowski w tym samym kolorze (Postanowienia PZPN art. 5).
  const SEDZIA: Kit[] = [
    { baza: "#141414", dodatek: "#b5f23a", wzor: "rekaw", nazwa: "czarny" }, { baza: "#e6f52a", dodatek: "#141414", wzor: "rekaw", nazwa: "żółty neon" },
    { baza: "#16b6b0", dodatek: "#141414", wzor: "rekaw", nazwa: "turkusowy" }, { baza: "#ff7a1a", dodatek: "#16b6b0", wzor: "rekaw", nazwa: "pomarańczowy" },
  ];
  const sedzia = SEDZIA.find((k) => !wszystkie.some((w) => zlewaSie(k, w))) ?? SEDZIA[0];
  return { dom: { pole: kd.pole[d0], br: kd.bramkarz[d1] }, gosc: { pole: kg.pole[g0], br: kg.bramkarz[g1] }, sedzia, wyborDom: [d0, d1], wyborGosc: [g0, g1], kolizja, uwagi };
}
/** Które komplety może wybrać gracz (pole i bramkarz) — z powodem blokady. */
export function dostepneStroje(dom: Klub, gosc: Klub, mojaStrona: "dom" | "gosc", wybranePole: number): { pole: (string | null)[]; br: (string | null)[] } {
  const kd = kity(dom), kg = kity(gosc);
  const moje = mojaStrona === "dom" ? kd : kg;
  const pole = moje.pole.map((k) => {
    if (mojaStrona === "gosc" && zlewaSie(k, kd.pole[0])) return "zlewa się ze strojem gospodarza (to gość musi się dostosować)";
    if (mojaStrona === "dom" && kg.pole.every((g) => zlewaSie(k, g))) return "rywal nie ma kompletu w innych barwach — sędzia kazałby zmienić";
    return null;
  });
  const st = dobierzStroje(dom, gosc, mojaStrona, [wybranePole, 0]);
  const pola = [st.dom.pole, st.gosc.pole];
  const br = moje.bramkarz.map((k) => (pola.some((p) => zlewaSie(k, p)) ? "nie kontrastuje z koszulkami drużyn" : null));
  return { pole, br };
}

// Strój na portrecie: zawsze aktualny klub (po transferze automatycznie nowy komplet). Pole → 1. strój, bramkarz → 1. strój
// bramkarski. Junior z akademii → komplet treningowy klubu (odwrócone barwy). Bez klubu / testowany → losowa koszulka
// treningowa z nasionka (każdy chodzi w czymś innym, jak na prawdziwych testach i obozach dla bezrobotnych).
const TRENINGOWE: [string, string][] = [["#1d2536", "#ffffff"], ["#3a3f47", "#ff7a00"], ["#0f4c81", "#ffffff"], ["#2e7d32", "#ffffff"], ["#b71c1c", "#111111"], ["#f5f5f5", "#1d2536"], ["#6a1b9a", "#ffffff"], ["#ffb300", "#111111"], ["#00838f", "#ffffff"], ["#212121", "#c6ff00"]];
export function strojPortretu(s: { kluby: Record<string, Klub>; juniorzy?: string[]; mojKlub?: string }, z: { id: string; klubId?: string | null; poz?: string; wiek?: number }): Kit {
  const k = z.klubId ? s.kluby[z.klubId] : undefined;
  if (k) {
    const kt = kity(k);
    if (z.klubId === s.mojKlub && s.juniorzy?.includes(z.id)) { const p = kt.pole[0]; return { baza: p.dodatek, dodatek: p.baza, wzor: "jednolity", nazwa: "treningowy" }; }
    return (z.poz === "BR" ? kt.bramkarz[0] : kt.pole[0]) ?? kt.pole[0];
  }
  let h = 0; for (const c of z.id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const [b, d] = TRENINGOWE[h % TRENINGOWE.length];
  return { baza: b, dodatek: d, wzor: h % 3 === 0 ? "rekaw" : "jednolity", nazwa: "treningowy" };
}
