// KROK 1 „stroje A–Z ULTRA” — audyt strojów Z POLA i BRAMKARSKICH (komplety 1–3) dla 100% drużyn gry:
// reprezentacje (Polska i rywale: kadra A + wszystkie młodzieżowe), kluby od Ekstraklasy do klasy C, rezerwy, kluby pucharów UEFA.
// Dla każdej drużyny: czy ma 3 komplety z pola i 3 bramkarskie (osobne od z pola), czy bramkarz nie koliduje z drużynami
// i sędziami (Przepisy gry IFAB, prawidło 4: bramkarz w barwach odróżniających go od pozostałych zawodników i sędziów;
// PZPN IX/140 § 13 ust. 3) — w samej drużynie i w meczach (wszystkie pary w każdej lidze, UEFA × Ekstraklasa, Polska × rywale,
// rywale między sobą), oraz skąd są barwy: „źródło” (URL źródła w danych drużyny), „dane” (oryginał z danych zbiorczych repo —
// infoboksy/karty klubów, bez URL drużyny) albo „model” (nasz komplet z barw klubu — w danych oznaczony jako bez źródła).
//
//   npx tsx scripts/stroje-ultra/audyt.ts [--raport <katalog>]   → RAPORT_STROJE.md + RAPORT_STROJE.csv; kod 1 = czerwony
//
// Czerwony: brak kompletu (z pola lub bramkarskiego), bramkarski = komplet z pola, w drużynie komplet z pola, do którego
// żaden bramkarski nie kontrastuje, albo w meczu bramkarz zlewa się z którąkolwiek drużyną lub z sędzią.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export type Zrodlo = "zrodlo" | "dane" | "model";
export interface WierszAudytu {
  druzyna: string; grupa: string; pole: number; br: number; poleZ: Zrodlo[]; brZ: Zrodlo[];
  /** komplety z pola, do których żaden bramkarski nie kontrastuje (nazwa) */ bezBr: string[];
  /** bramkarski identyczny z kompletem z pola */ brJakPole: boolean;
  uwagi: string[];
}
export interface WynikAudytu { wiersze: WierszAudytu[]; mecze: { grupa: string; par: number; kolizjeBr: string[]; kolizjeSedzia: string[] }[]; czerwone: string[] }

export const GRUPY = ["reprezentacje", "Ekstraklasa", "I liga", "II liga", "III liga", "IV liga", "V liga + okręgówka", "klasa A", "klasa B", "klasa C", "rezerwy", "UEFA"] as const;
const grupaLigi = (n: string): string =>
  /ekstraklasa/i.test(n) ? "Ekstraklasa" : /betclic 1|^I liga/i.test(n) ? "I liga" : /betclic 2|^II liga/i.test(n) ? "II liga" : /betclic 3|^III liga/i.test(n) ? "III liga"
    : /^IV liga/i.test(n) ? "IV liga" : /^V liga|okręgow/i.test(n) ? "V liga + okręgówka" : /klasa a/i.test(n) ? "klasa A" : /klasa b/i.test(n) ? "klasa B" : /klasa c/i.test(n) ? "klasa C" : "inne";
const REZ = /\s(II|III|IV)(?=\s|$)/;

export async function audytStrojow(opcje: { mecze?: boolean } = {}): Promise<WynikAudytu> {
  const meczeTak = opcje.mecze !== false;
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const { STROJE_BRAMKARZY } = await import("../../src/data/strojeBramkarzy");
  const { WERYFIKACJA_STROJOW_2627, prawdziwyWRejestrze } = await import("../../src/data/strojeWeryfikacja");
  const SD = await import("../../src/ui/strojeDane");
  const { zrodloBarw } = await import("../../src/data/barwy");
  const { kity, zlewaSieBr, zlewaSie, dobierzStroje, SEDZIA, roznicaKolorow } = SD;
  type Kit = import("../../src/ui/strojeDane").Kit;
  const wiersze: WierszAudytu[] = [], czerwone: string[] = [], mecze: WynikAudytu["mecze"] = [];
  const klucz = (k: { baza: string; dodatek: string; wzor: string; spodenki?: string }) => [k.baza, k.dodatek, k.wzor, k.spodenki ?? ""].join("|").toLowerCase();
  /** wspólne kontrole drużyny (Kit-y w formacie gry) */
  const kontrola = (druzyna: string, grupa: string, pole: Kit[], br: Kit[], poleZ: Zrodlo[], brZ: Zrodlo[]) => {
    const w: WierszAudytu = { druzyna, grupa, pole: pole.length, br: br.length, poleZ, brZ, bezBr: [], brJakPole: false, uwagi: [] };
    w.brJakPole = br.some((b) => pole.some((p) => klucz(b) === klucz(p)));
    for (const p of pole) if (!br.some((b) => !zlewaSieBr(b, p))) w.bezBr.push(p.nazwa || "?");
    if (w.pole < 3) czerwone.push(`${druzyna} (${grupa}): komplety z pola ${w.pole}/3`);
    if (w.br < 3) czerwone.push(`${druzyna} (${grupa}): komplety bramkarskie ${w.br}/3`);
    if (w.brJakPole) czerwone.push(`${druzyna} (${grupa}): komplet bramkarski identyczny z kompletem z pola`);
    if (w.bezBr.length) czerwone.push(`${druzyna} (${grupa}): żaden bramkarski nie kontrastuje z kompletem „${w.bezBr.join(", ")}”`);
    wiersze.push(w); return w;
  };
  /** mecz: bramkarze vs obie drużyny i sędzia (Prawidło 4) */
  const sprawdzMecz = (opis: string, pd: Kit, pg: Kit, bd: Kit, bg: Kit, s: Kit | null, m: WynikAudytu["mecze"][number]) => {
    m.par++;
    for (const [b, kto] of [[bd, "gospodarzy"], [bg, "gości"]] as const) {
      if (zlewaSieBr(b, pd) || zlewaSieBr(b, pg)) m.kolizjeBr.push(`${opis}: bramkarz ${kto} (${b.baza}) zlewa się z drużyną (${pd.baza}/${pg.baza})`);
      if (s && zlewaSie(b, s)) m.kolizjeSedzia.push(`${opis}: bramkarz ${kto} (${b.baza}) zlewa się z sędzią (${s.baza})`);
    }
  };

  // ——— kluby polskie: najwyższa liga klubu (wszystkie ścieżki województw) ———
  const ligaKlubu = new Map<string, { i: number; liga: string }>();
  const ligi = new Map<string, { nazwy: string[]; poziom: number; kolegium?: string }>();
  const { kolegiumZWoj } = await import("../../src/engine/generatorSedziow/stroje");
  const { zKompletemSedziow } = await import("../../src/ui/three/strojSedziego3d");
  for (const sc of SCIEZKI) sc.ligi.forEach((l, i) => {
    const nazwy = l.kluby.map((k) => k.nazwa);
    const kl = `${l.nazwa}|${[...nazwy].sort().join(",")}`;
    if (!ligi.has(kl)) ligi.set(kl, { nazwy, poziom: i + 1, kolegium: sc.nazwa.split(/[\s—-]+/).map((x) => kolegiumZWoj(x.replace("Dolny", "Dolnośląskie"))).find(Boolean) });
    for (const n of nazwy) { const b = ligaKlubu.get(n); if (!b || i < b.i) ligaKlubu.set(n, { i, liga: l.nazwa }); }
  });
  const zrodlaPl = (nazwa: string, k: ReturnType<typeof kity>): [Zrodlo[], Zrodlo[]] => {
    const baza = nazwa.replace(REZ, "");
    const rej = WERYFIKACJA_STROJOW_2627[nazwa] ?? WERYFIKACJA_STROJOW_2627[baza];
    const brDane = STROJE_BRAMKARZY[nazwa] ?? STROJE_BRAMKARZY[baza] ?? [];
    const poleZ = k.pole.map((x, i): Zrodlo => (!x.prawdziwy ? "model" : rej && prawdziwyWRejestrze(rej.pole[i]) && rej.zrodla.length ? "zrodlo" : "dane"));
    const brRej = rej ? rej.br.filter(prawdziwyWRejestrze).length : 0;
    let j = 0;
    const brZ = k.bramkarz.map((x): Zrodlo => { if (!x.prawdziwy) return "model"; const d = brDane[j++]; return (d?.zrodlo || j <= brRej) && (rej?.zrodla.length || d?.zrodlo) ? "zrodlo" : "dane"; });
    return [poleZ, brZ];
  };
  for (const [n, { liga }] of [...ligaKlubu].sort((a, b) => a[1].i - b[1].i || a[0].localeCompare(b[0], "pl"))) {
    const k = kity({ nazwa: n });
    const [pz, bz] = zrodlaPl(n, k);
    const w = kontrola(n, REZ.test(n) ? "rezerwy" : grupaLigi(liga), k.pole, k.bramkarz, pz, bz); w.uwagi.push(liga);
    const zb = zrodloBarw(n); if (zb === "inne") w.uwagi.push("barwy klubu bez źródła (z nazwy)"); else if (zb === "herb") w.uwagi.push("barwy klubu z herbu");
  }
  if (meczeTak) {
    const per = new Map<string, WynikAudytu["mecze"][number]>();
    for (const [klL, { nazwy, poziom, kolegium }] of ligi) {
      const g = grupaLigi(klL.split("|")[0]);
      const m = per.get(g) ?? { grupa: g, par: 0, kolizjeBr: [], kolizjeSedzia: [] }; per.set(g, m);
      for (const a of nazwy) for (const b of nazwy) {
        if (a === b) continue;
        // jak mecz na żywo / 3D (MeczNaZywo): dobór strojów, potem komplet sędziów z rozgrywek (kolegium ZPN / PZPN) razem z bramkarzami
        const st = zKompletemSedziow(dobierzStroje({ nazwa: a } as never, { nazwa: b } as never, "dom"), klL.split("|")[0], poziom, undefined, false, kolegium, 2026);
        sprawdzMecz(`${a} – ${b}`, st.dom.pole, st.gosc.pole, st.dom.br, st.gosc.br, st.sedzia, m);
      }
    }
    mecze.push(...per.values());
  }

  // ——— kluby pucharów UEFA (wszystkie kluby bazy: każdy może zagrać w kolejnych sezonach symulacji) ———
  const { klubyEuropejskie } = await import("../../src/data/kluby-europejskie");
  const { zarejestrujStrojeEuro } = await import("../../src/engine/klubyEuropejskieRealne/gosc");
  const euro = klubyEuropejskie();
  for (const e of euro) zarejestrujStrojeEuro(e.nazwa, e.stroje);
  SD.wyczyscPamiecKitow();
  for (const e of euro) {
    const k = kity({ nazwa: e.nazwa });
    const url = !!e.zrodla?.some((z) => /^https?:/.test(z) && !/data\/europa-kluby/.test(z));
    const z = (x: Kit): Zrodlo => (!x.prawdziwy ? "model" : url && e.stroje ? "zrodlo" : "dane");
    kontrola(e.nazwa, "UEFA", k.pole, k.bramkarz, k.pole.map(z), k.bramkarz.map(z)).uwagi.push(e.kraj);
  }
  if (meczeTak) {
    const m = { grupa: "UEFA", par: 0, kolizjeBr: [] as string[], kolizjeSedzia: [] as string[] };
    const ekstra = [...ligaKlubu].filter(([, v]) => v.i === 0).map(([n]) => n);
    for (const e of euro) for (const p of ekstra) for (const [a, b] of [[e.nazwa, p], [p, e.nazwa]]) {
      const st = zKompletemSedziow(dobierzStroje({ nazwa: a } as never, { nazwa: b } as never, "dom"), "", 1, "Liga Mistrzów", false, undefined, 2026);
      sprawdzMecz(`${a} – ${b}`, st.dom.pole, st.gosc.pole, st.dom.br, st.gosc.br, st.sedzia, m);
    }
    // kluby UEFA między sobą: każdy z 8 sąsiadami w rankingu (próbka par spoza Polski)
    for (let i = 0; i < euro.length; i++) for (let d = 1; d <= 8; d++) {
      const a = euro[i].nazwa, b = euro[(i + d) % euro.length].nazwa;
      const st = zKompletemSedziow(dobierzStroje({ nazwa: a } as never, { nazwa: b } as never, "dom"), "", 1, "Liga Mistrzów", false, undefined, 2026);
      sprawdzMecz(`${a} – ${b}`, st.dom.pole, st.gosc.pole, st.dom.br, st.gosc.br, st.sedzia, m);
    }
    mecze.push(m);
  }

  // ——— reprezentacje: Polska (komplety 2026 wszystkich kategorii) ———
  const GR = await import("../../src/engine/generatorReprezentacji/stroje");
  const RZ = await import("../../src/engine/reprezentacjeZagraniczne");
  const { bramkarzeZ, strojeMeczuZ } = await import("../../src/ui/reprezentacje/strojeReprezentacji");
  const SKM = await import("../../src/ui/reprezentacje/strojeKadryMecz");
  const kitR = (k: { nazwa: string; baza: string; dodatek: string; wzor: string; spodenki?: string; getry?: string }): Kit => ({ nazwa: k.nazwa, baza: k.baza, dodatek: k.dodatek, wzor: k.wzor as Kit["wzor"], ...(k.wzor !== "jednolity" && k.wzor !== "pasy" && k.wzor !== "rekaw" ? { wzor: "jednolity", wzorSvg: k.wzor as Kit["wzorSvg"] } : {}), spodenki: k.spodenki, getry: k.getry });
  const zPew = (p: string): Zrodlo => (p === "V" || p === "V2" || p === "NV" ? "zrodlo" : "model");
  for (const kat of Object.keys(GR.STROJE_KADR) as (keyof typeof GR.STROJE_KADR)[]) {
    const pole = GR.kompletyPola(kat), br = GR.kompletyBramkarzy(kat);
    const w = kontrola(`Polska ${kat === "A" ? "(kadra A)" : kat}`, "reprezentacje", pole.map(kitR), br.map(kitR), pole.map((k) => zPew(k.pewnosc)), br.map((k) => zPew(k.pewnosc)));
    if (pole.some((k) => k.pewnosc === "NV") || br.some((k) => k.pewnosc === "NV")) w.uwagi.push("część kompletów z pojedynczego źródła (niepotwierdzone)");
  }
  // ——— reprezentacje rywali: każda kategoria z danymi ———
  await RZ.krajeZ();
  const { wczytajStrojeRywali } = await import("../../src/engine/reprezentacjeZagraniczne/stroje"); await wczytajStrojeRywali();
  const kraje = await RZ.krajeZ();
  const mR = { grupa: "reprezentacje", par: 0, kolizjeBr: [] as string[], kolizjeSedzia: [] as string[] };
  const listy = new Map<string, { r: import("../../src/engine/reprezentacjeZagraniczne").ReprezentacjaZ; kat: import("../../src/engine/reprezentacjeZagraniczne").KatZ }[]>();
  for (const kraj of kraje) {
    const r = RZ.reprezentacjaZTeraz(kraj)!;
    for (const kat of RZ.KATEGORIE_Z) {
      if (!r.kategorie[kat]) continue;
      const pole = RZ.kompletyZ(r, kat), br = bramkarzeZ(kraj, pole, kat);
      const z = (x: { zrodlo: string; zKadryA?: boolean }): Zrodlo => (x.zrodlo === "generowany" ? "model" : "dane");
      // Polska — wiersze z kompletów 2026 PZPN (wyżej); jej dane świata biorą udział w meczach rywali między sobą
      if (kraj !== "Polska") {
        const w = kontrola(`${kraj} ${kat === "A" ? "(kadra A)" : kat}`, "reprezentacje", pole.map(kitR), br.map(kitR), pole.map(z), br.map(z));
        if (pole.some((x) => x.zKadryA)) w.uwagi.push("część kompletów jak kadra A");
      }
      (listy.get(kat) ?? listy.set(kat, []).get(kat)!).push({ r, kat });
    }
  }
  if (meczeTak) {
    // Polska × każdy rywal (u siebie i na wyjeździe) — ten sam dobór co mecz kadry (kompletNaMecz + strojeMeczuKadry)
    for (const [kat, l] of listy) for (const { r } of l) for (const plDom of [true, false]) {
      const w = GR.kompletNaMecz(kat as never, r.kraj, plDom);
      const m = { d: 0, dom: plDom ? "Polska" : r.kraj, gosc: plDom ? r.kraj : "Polska", kat, stroje: { pl: w.pole.id, gk: w.bramkarz.id, rywal: w.rywalKomplet } } as never;
      const baza = { dom: { pole: kitR(w.pole), br: kitR(w.bramkarz) }, gosc: { pole: kitR(w.pole), br: kitR(w.bramkarz) }, sedzia: SEDZIA[0], wyborDom: [0, 0], wyborGosc: [0, 0], kolizja: false, uwagi: [] } as import("../../src/ui/strojeDane").StrojeMeczu;
      const st = SKM.strojeMeczuKadry(m, baza);
      sprawdzMecz(`${plDom ? "Polska" : r.kraj} – ${plDom ? r.kraj : "Polska"} (${kat})`, st.dom.pole, st.gosc.pole, st.dom.br, st.gosc.br, st.sedzia, mR);
    }
    // rywale między sobą (mecze świata): każdy z 6 sąsiadami w kategorii
    for (const [kat, l] of listy) for (let i = 0; i < l.length; i++) for (let d = 1; d <= 6 && d < l.length; d++) {
      const a = l[i].r, b = l[(i + d) % l.length].r;
      const st = strojeMeczuZ({ r: a, kraj: a.kraj }, { r: b, kraj: b.kraj }, kat as never);
      if (!st) { czerwone.push(`${a.kraj} – ${b.kraj} (${kat}): brak strojów meczu`); continue; }
      sprawdzMecz(`${a.kraj} – ${b.kraj} (${kat})`, kitR(st.dom), kitR(st.gosc), kitR(st.brDom), kitR(st.brGosc), null, mR);
    }
    mecze.push(mR);
  }
  void roznicaKolorow;
  for (const m of mecze) { for (const t of m.kolizjeBr) czerwone.push(t); for (const t of m.kolizjeSedzia) czerwone.push(t); }
  return { wiersze, mecze, czerwone };
}

// ——— raport dla gracza ———
const opisZ = (z: Zrodlo[]) => { const c = (x: Zrodlo) => z.filter((y) => y === x).length; return [c("zrodlo") && `${c("zrodlo")} oryg.+źródło`, c("dane") && `${c("dane")} oryg. (dane zbiorcze)`, c("model") && `${c("model")} nasz model`].filter(Boolean).join(", "); };
const typ = (w: WierszAudytu) => { const z = [...w.poleZ, ...w.brZ]; return z.every((x) => x === "model") ? "nasz model (bez źródła)" : z.every((x) => x !== "model") ? "oryginał" : "oryginał + nasz model"; };
export function raport(w: WynikAudytu, dir: string, naprawione: Record<string, string[]> = {}, opisNapraw: string[] = []): void {
  const L: string[] = [];
  L.push("# Stroje A–Z — raport (KROK 1 „stroje ULTRA”)", "", `Stan danych gry z ${new Date().toISOString().slice(0, 10)}. Każda drużyna gry ma 3 komplety z pola (domowy, wyjazdowy, trzeci) i 3 bramkarskie (Bramkarski 1–3).`,
    "Legenda źródeł: **oryg.+źródło** — barwy z oryginału, adres źródła zapisany w danych drużyny (sklep klubu, strona związku/producenta, artykuł o strojach sezonu); **oryg. (dane zbiorcze)** — barwy z oryginału z danych zbiorczych gry (karty klubów, infoboksy), bez adresu dla tej drużyny; **nasz model** — komplet zaprojektowany przez grę w barwach klubu/flagi, w danych oznaczony „bez źródła” (nie udaje oryginału). Wygląd rysunku zawsze nasz, bez logo producentów i sponsorów.", "",
    "## Podsumowanie", "", "| Grupa | Drużyn | Z pola 1–3 komplet | Bramkarskie 1–3 komplet | Wszystkie 6 z oryginału | Z oryginału ze źródłem (≥1 komplet z URL) | Bez źródła (wszystkie 6 to nasz model) | Naprawiono w tym kroku |", "|---|---:|---:|---:|---:|---:|---:|---:|");
  for (const g of GRUPY) {
    const x = w.wiersze.filter((r) => r.grupa === g); if (!x.length) continue;
    const all = (r: WierszAudytu) => [...r.poleZ, ...r.brZ];
    L.push(`| ${g} | ${x.length} | ${x.filter((r) => r.pole >= 3).length} | ${x.filter((r) => r.br >= 3).length} | ${x.filter((r) => all(r).every((z) => z !== "model")).length} | ${x.filter((r) => all(r).includes("zrodlo")).length} | ${x.filter((r) => all(r).every((z) => z === "model")).length} | ${naprawione[g]?.length ?? 0} |`);
  }
  const sumK = (f: (z: Zrodlo) => boolean) => w.wiersze.reduce((a, r) => a + [...r.poleZ, ...r.brZ].filter(f).length, 0);
  L.push("", `Razem: **${w.wiersze.length} drużyn**, ${w.wiersze.length * 6} kompletów — oryg.+źródło **${sumK((z) => z === "zrodlo")}**, oryg. (dane zbiorcze) **${sumK((z) => z === "dane")}**, nasz model **${sumK((z) => z === "model")}**.`, "");
  L.push("## Kontrola przepisów (IFAB prawidło 4, PZPN IX/140 § 13 ust. 3)", "", "| Grupa meczów | Sprawdzonych par | Bramkarz zlewa się z drużyną | Bramkarz zlewa się z sędzią |", "|---|---:|---:|---:|");
  for (const m of w.mecze) L.push(`| ${m.grupa} | ${m.par} | ${m.kolizjeBr.length} | ${m.kolizjeSedzia.length} |`);
  L.push("", "Pary: w każdej lidze polskiej wszystkie mecze (gospodarz–gość), każdy klub UEFA z każdym klubem Ekstraklasy (u siebie i na wyjeździe) i z 8 sąsiadami w rankingu, Polska z każdym rywalem w każdej kategorii (u siebie i na wyjeździe), rywale z 6 sąsiadami w kategorii. W każdej drużynie dodatkowo: do każdego kompletu z pola co najmniej jeden bramkarski, który się z nim nie zlewa.", "");
  if (opisNapraw.length) {
    L.push("## Co naprawiono w tym kroku", "", ...opisNapraw.map((t) => `- ${t}`), "");
    for (const [g, l] of Object.entries(naprawione)) if (l.length) L.push(`**${g}** — ${l.length} drużyn: ${l.slice().sort((a, b) => a.localeCompare(b, "pl")).join(", ")}.`, "");
  }
  L.push(`## Wykryte problemy (${w.czerwone.length})`, "");
  if (!w.czerwone.length) L.push("Brak — wszystkie drużyny mają komplety 1–3 z pola i bramkarskie, bramkarz w żadnym sprawdzonym meczu nie zlewa się z drużyną ani sędzią.");
  else for (const t of w.czerwone.slice(0, 300)) L.push(`- ${t}`);
  const tab = (tyt: string, f: (r: WierszAudytu) => boolean) => {
    const x = w.wiersze.filter(f); if (!x.length) return;
    L.push("", `## ${tyt} (${x.length})`, "", "| Drużyna | Grupa | Z pola 1–3 | Bramkarz 1–3 | Oryginał + źródło / nasz model |", "|---|---|---|---|---|");
    for (const r of x) L.push(`| ${r.druzyna} | ${r.grupa} | ${r.pole}/3 (${opisZ(r.poleZ)}) | ${r.br}/3 (${opisZ(r.brZ)}) | ${typ(r)}${r.uwagi.length > 1 ? ` — ${r.uwagi.slice(1).join("; ")}` : ""} |`);
  };
  tab("Reprezentacja Polski", (r) => r.druzyna.startsWith("Polska"));
  tab("Reprezentacje rywali", (r) => r.grupa === "reprezentacje" && !r.druzyna.startsWith("Polska"));
  tab("PKO BP Ekstraklasa", (r) => r.grupa === "Ekstraklasa");
  tab("Betclic 1. Liga", (r) => r.grupa === "I liga");
  tab("Kluby pucharów UEFA", (r) => r.grupa === "UEFA");
  tab("Drużyny z problemem", (r) => r.pole < 3 || r.br < 3 || r.brJakPole || r.bezBr.length > 0);
  L.push("", "Pełna lista wszystkich drużyn (II liga … klasa C, rezerwy): `RAPORT_STROJE.csv` obok tego pliku.", "");
  writeFileSync(join(dir, "RAPORT_STROJE.md"), L.join("\n"));
  const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
  const C = ["druzyna;grupa;liga_kraj;z_pola;bramkarskie;z_pola_zrodla;bramkarskie_zrodla;typ;problem"];
  for (const r of w.wiersze) C.push([r.druzyna, r.grupa, r.uwagi[0] ?? "", `${r.pole}/3`, `${r.br}/3`, r.poleZ.join("|"), r.brZ.join("|"), typ(r), [r.pole < 3 && "brak z pola", r.br < 3 && "brak bramkarskich", r.brJakPole && "BR = pole", r.bezBr.length && `bez BR do: ${r.bezBr.join(",")}`].filter(Boolean).join(" / ")].map((x) => esc(String(x))).join(";"));
  writeFileSync(join(dir, "RAPORT_STROJE.csv"), C.join("\n") + "\n");
}

if (process.argv[1] && /stroje-ultra[\\/]audyt\.ts$/.test(process.argv[1])) {
  console.warn = () => {};
  const argv = process.argv.slice(2), i = argv.indexOf("--raport"), dir = i >= 0 ? argv[i + 1] : undefined;
  // --przed <plik.json>: lista drużyn z kolizjami przed naprawą (zrzut audytu na starym kodzie) — kolumna „Naprawiono”
  const prz = argv.indexOf("--przed"), przed = prz >= 0 ? JSON.parse(readFileSync(argv[prz + 1], "utf8")) as { lista: Record<string, string[]> } : null;
  const naprawione: Record<string, string[]> = przed?.lista ?? {};
  void audytStrojow().then((w) => {
    for (const g of GRUPY) { const x = w.wiersze.filter((r) => r.grupa === g); if (x.length) console.log(`  ${g.padEnd(20)} ${String(x.length).padStart(5)} drużyn · z pola 3/3: ${x.filter((r) => r.pole >= 3).length} · BR 3/3: ${x.filter((r) => r.br >= 3).length} · bez źródła: ${x.filter((r) => [...r.poleZ, ...r.brZ].every((z) => z === "model")).length}`); }
    for (const m of w.mecze) console.log(`  mecze ${m.grupa.padEnd(20)} par ${m.par} · BR×drużyna ${m.kolizjeBr.length} · BR×sędzia ${m.kolizjeSedzia.length}`);
    console.log(`  barwy klubów: z herbu ${w.wiersze.filter((r) => r.uwagi.includes("barwy klubu z herbu")).length}, bez źródła (z nazwy) ${w.wiersze.filter((r) => r.uwagi.includes("barwy klubu bez źródła (z nazwy)")).length}`);
    const inne = w.wiersze.filter((r) => r.grupa === "inne"); if (inne.length) console.log(`  (inne grupy: ${inne.length}: ${inne.slice(0, 5).map((r) => r.uwagi[0]).join(", ")})`);
    if (dir) raport(w, dir, naprawione, przed ? [
      "Mecze reprezentacji Polski (scena 3D meczu kadry): bramkarz rywala grał dotąd w zapasowym komplecie bramkarskim Polski i nie był sprawdzany z koszulkami drużyn — teraz gra w swoich kompletach bramkarskich, dobranych tak, by odróżniał się od obu drużyn i od bramkarza Polski; bramkarz Polski też jest sprawdzany (zapasowa koszulka, gdy żaden z 3 nie pasuje); sędziowie dobierani do strojów kadr.",
      "Mecze reprezentacji świata (rywale między sobą, podgląd kadry): bramkarz wybierany tym samym progiem co w meczach klubów (wzór, dodatek, rękawy — nie sama barwa koszulki); gdy żaden z 3 kompletów nie kontrastuje z obiema drużynami — zapasowa koszulka bramkarska.",
      "Dane: każdy komplet zaprojektowany przez grę (z pola, bramkarski, zapasowy) ma w danych znacznik „bez źródła” (Kit.bezZrodla) — nie udaje oryginału; w UI źródeł nie pokazujemy.",
    ] : []);
    console.log(`${w.czerwone.length ? "✗" : "✓"} czerwonych: ${w.czerwone.length}`); for (const t of w.czerwone.slice(0, 40)) console.log(`    ${t}`);
    process.exit(w.czerwone.length ? 1 : 0);
  });
}
