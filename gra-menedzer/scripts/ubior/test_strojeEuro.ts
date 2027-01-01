// 2.4.0 (SK1): prawdziwe stroje klubów europejskich — żaden klub bez stroju ze źródła, wpisy ręczne (dopelnienia.json) mają źródło i datę i są
// w danych gry, a każdy wzór z danych umie narysować koszulka 3D, rysunek stroju i mały znaczek w telewizji.
import fs from "fs";
import path from "path";
import { klubyEuropejskie } from "../../src/data/kluby-europejskie";
import { STROJE_RYWALI } from "../../src/data/reprezentacje-zagraniczne/stroje";
import { kompletyPola, kompletyBramkarzy } from "../../src/engine/klubyEuropejskieRealne";
import { strojeEuroDoGry } from "../../src/engine/klubyEuropejskieRealne/gosc";

import { pelnyWzor } from "../../src/ui/strojeDane";
import { PAS_PIERSI, ukladPiersi } from "../../src/ui/three/ukladPiersi";

export function sprawdzStrojeEuro(ok: (w: boolean, opis: string) => void): string {
  let dobrze = 0, zle2 = 0; const test = (nazwa: string, w: boolean, info = ""): void => { w ? dobrze++ : zle2++; ok(w, w || !info ? nazwa : `${nazwa} — ${info}`); };
  { // SK1: białe „rękawy” tylko potwierdzone zdjęciem (dopelnienia.json) — z Wikipedii wchodziło białe tło obrazka rękawa; kadry: biel tylko, gdy podaje ją infobox albo strój ułożył generator
    const dop = JSON.parse(fs.readFileSync(path.resolve(__dirname, "../kluby-europejskie/dopelnienia.json"), "utf8")), bialy = (h?: string): boolean => !!h && [1, 3, 5].every((i) => parseInt(h.slice(i, i + 2), 16) > 225);
    const zle = klubyEuropejskie().flatMap((k) => (["domowy", "wyjazdowy", "trzeci"] as const).filter((r) => { const x = k.stroje?.[r]; return x?.wzor === "rekawy" && bialy(x.kolor2) && dop[k.id]?.stroje?.v?.[r]?.wzor !== "rekawy"; }).map((r) => `${k.nazwa} ${r}`));
    test("białe rękawy klubów Europy tylko ze zdjęcia", !zle.length, zle.slice(0, 6).join(", "));
    const kadry = Object.entries(STROJE_RYWALI).flatMap(([n, o]) => Object.values(o).flat().filter((x) => { const y = x as { wzor?: string; kolor2?: string; rekawy?: string; generowany?: unknown }; return y.wzor === "rekawy" && bialy(y.kolor2) && !bialy(y.rekawy) && !y.generowany; }).map(() => n));
    test("białe rękawy kadr tylko z infoboksu", !kadry.length, kadry.slice(0, 6).join(", "));
    // pełny wzór dochodzi na boisko: obręcze, szarfa, połówki i szachownica ginęły, bo sceny brały uproszczony `wzor` (pasy / rękaw / jednolity)
    const sceny = ["mecz3d/MeczGrany3D.tsx", "mecz3d/ubiorPostaci.ts", "three/Mecz3D.tsx", "three/strojSceny.ts", "three/otoczenieNowejSceny/ludzie.ts"].filter((f) => { const kod = fs.readFileSync(path.resolve(__dirname, "../../src/ui", f), "utf8"); return !/pelnyWzor\(|wzorSvg \?\?|wzorSvg: \(kz/.test(kod) || /projektZOpcji\(\{[^\n]*wzor: \(?k(?:it)?\.(?:kit\.)?wzor\b/.test(kod); });
    test("sceny 3D malują pełny wzór koszulki", !sceny.length, sceny.join(", "));
    const bezWzoru = klubyEuropejskie().filter((k) => { const d = k.stroje?.domowy; if (!d?.wzor || d.wzor === "gladki") return false; const g = strojeEuroDoGry(k.stroje).pole[0]; return pelnyWzor(g as { wzor?: string; wzorSvg?: string }) === "jednolity"; });
    test("wzór domowej koszulki klubów Europy nie ginie w słowniku strojów gry", !bezWzoru.length, bezWzoru.slice(0, 6).map((k) => k.nazwa).join(", "));
    const wz = (kraj: string): string | undefined => (STROJE_RYWALI[kraj]?.A?.[0] as { wzor?: string } | undefined)?.wzor; // poprawki_strojow.json nałożone (po buduj.py trzeba uruchomić popraw_rekawy.py)
    test("kadry w swoich wzorach: Chorwacja szachownica, Argentyna pasy, Hiszpania rękawy", wz("Chorwacja") === "kratka" && wz("Argentyna") === "pasy" && wz("Hiszpania") === "rekawy");
    const celtic = klubyEuropejskie().find((k) => k.id === "SCO-celtic")?.stroje?.domowy; test("Celtic w poziome biało-zielone pasy", celtic?.wzor === "pasyPoziome" && bialy(celtic.koszulka));
  }
  const G = path.resolve(__dirname, "../.."), czytaj = (p: string) => fs.readFileSync(path.join(G, p), "utf8");
  const K = klubyEuropejskie(), po = new Map(K.map((k) => [k.id, k]));
  const bez = K.filter((k) => !kompletyPola(k.stroje).length).map((k) => k.nazwa);
  test("stroje Europy: każdy klub ma co najmniej jeden strój ze źródła", !bez.length, bez.join(", "));
  const jednostka = /^(gmina|powiat|rejon|obwód|okręg|dystrykt|city of|hrabstwo)\b|\b(kommun[ea]?|kommuna|municipality|county)$|shire$/i; // siedziba to miasto, nie jednostka administracyjna
  const zleM = K.filter((k) => k.miasto && (jednostka.test(k.miasto) || k.miasto === "Perth and Kinross")).map((k) => `${k.nazwa}: ${k.miasto}`);
  test("kluby Europy: miasto, a nie gmina, powiat czy hrabstwo", !zleM.length, zleM.join(", "));
  const zleP = K.filter((k) => /^or\b|\bor the\b|^,|"|,$/i.test(k.przydomek ?? "")).map((k) => `${k.nazwa}: ${k.przydomek}`);
  test("kluby Europy: przydomek bez resztek z tabeli", !zleP.length, zleP.join(", "));
  const wzory = new Set<string>(), zle: string[] = [];
  for (const k of K) for (const c of [...kompletyPola(k.stroje), ...kompletyBramkarzy(k.stroje)]) {
    wzory.add(c.wzor);
    if (![c.baza, c.dodatek, c.spodenki, c.getry].every((h) => /^#[0-9a-f]{6}$/i.test(h))) zle.push(`${k.nazwa}: barwa`);
  }
  test("stroje Europy: same poprawne barwy", !zle.length, zle.slice(0, 5).join(", "));
  const d3 = czytaj("src/ui/three/wzorStroju.ts"), svg = czytaj("src/ui/StrojSvg.tsx"), tv = czytaj("src/ui/realizm/oprawaTV/wspolne.tsx");
  const bezRys = [...wzory].filter((w) => w !== "jednolity" && w !== "rekaw" && w !== "gradient" && !(d3.includes(`case "${w}"`) && svg.includes(`wz === "${w}"`) && tv.includes(`wz === "${w}"`)));
  test("stroje Europy: każdy wzór z danych umie narysować koszulka 3D, rysunek i znaczek TV", !bezRys.length, bezRys.join(", "));
  const dop = JSON.parse(czytaj("scripts/kluby-europejskie/dopelnienia.json")) as Record<string, { stroje?: { v: Record<string, unknown>; zr: string[]; data: string } }>;
  const bl: string[] = []; let n = 0;
  for (const [id, w] of Object.entries(dop)) {
    const s = w?.stroje; if (!s || id.startsWith("_")) continue; n++;
    const k = po.get(id); if (!k) { bl.push(`${id}: nie ma klubu`); continue; }
    if (!s.zr.length || !s.zr.every((z) => z.startsWith("https://")) || !/^\d{4}-\d\d-\d\d$/.test(s.data)) bl.push(`${id}: źródło lub data`);
    for (const r of ["domowy", "wyjazdowy", "trzeci", "bramkarz"] as const) if (s.v[r] && !k.stroje?.[r]) bl.push(`${id}: ${r} nie trafił do gry (uruchom dopelnij.py)`);
    const gra = strojeEuroDoGry(k.stroje), ile = (["domowy", "wyjazdowy", "trzeci"] as const).filter((r) => k.stroje?.[r]).length;
    if (gra.pole.length !== ile || gra.bramkarz.length !== (k.stroje?.bramkarz?.length ?? 0)) bl.push(`${id}: liczba kompletów w grze`);
  }
  test(`stroje Europy: ${n} wpisów ręcznych ma źródło z datą i jest w grze`, n >= 19 && !bl.length, bl.slice(0, 6).join(", "));
  // pas przez pierś bez sponsora: numer z przodu w całości pod pasem (na pasie ginął — numer i pas bywają w tej samej barwie)
  const naPasie = ["okragly", "V", "polo", "stojka"].filter((kolnierz) => { const q = ukladPiersi({ kolnierz, wzor: "pasPiers", herb: "x", naszywki: { prawy: [], lewy: [], nadHerbem: [], numerPrzod: true } } as never).numer; return !q || q.cy + q.h / 2 > PAS_PIERSI.y - PAS_PIERSI.pol || q.cy - q.h / 2 < 1.1; });
  test("stroje Europy: numer z przodu pod pasem przez pierś", !naPasie.length, naPasie.join(", "));
  return `stroje klubów europejskich: ${dobrze} dobrze, ${zle2} źle`;
}
