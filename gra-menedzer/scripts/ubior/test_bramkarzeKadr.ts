// 2.4.0 (SK1): prawdziwe stroje bramkarskie kadr sprawdzone NA MECZU (Przepis 4): wybrany bramkarski nie zlewa się z własnym strojem z pola, ze strojem rywala z pola
// i ze strojem sędziów; bramkarz od bramkarza różni się, gdy tylko się da. Wszystkie pary kadr ze źródłem, próbka z kadrami bez źródeł i mecze Polski.   npx tsx scripts/ubior/tester.ts bramkarzeKadr
import { BRAMKARSKIE_KADR } from "../../src/data/reprezentacje-zagraniczne/bramkarskie";
import { krajeZ, reprezentacjaZ, kompletyZ, type KompletGry, type ReprezentacjaZ } from "../../src/engine/reprezentacjeZagraniczne";
import { kompletNaMecz, type MeczR } from "../../src/engine/generatorReprezentacji";
import { wczytajStrojeRywali } from "../../src/engine/reprezentacjeZagraniczne/stroje";
import { strojeMeczuKadry } from "../../src/ui/reprezentacje/strojeKadryMecz";
import { bramkarzeZ, kitZKompletuGry, strojeMeczuZ } from "../../src/ui/reprezentacje/strojeReprezentacji";
import { SEDZIA, zlewaSie, zlewaSieBr, type Kit, type StrojeMeczu } from "../../src/ui/strojeDane";
import { zKompletemSedziow } from "../../src/ui/three/strojSedziego3d";

export async function sprawdzBramkarzeKadr(ok: (w: boolean, opis: string) => void): Promise<string> {
  const wszystkie = await krajeZ(), zr = Object.keys(BRAMKARSKIE_KADR);
  for (const k of zr) ok(wszystkie.includes(k), `bramkarskie: nie ma kadry „${k}”`);
  for (const [k, L] of Object.entries(BRAMKARSKIE_KADR)) ok(L.length >= 1 && L.length <= 3 && L.every(([b, d, s, g]) => [b, d, s, g].every((h) => /^#[0-9a-f]{6}$/.test(h))), `bramkarskie ${k}: barwy`);
  const bez = wszystkie.filter((k) => !BRAMKARSKIE_KADR[k] && k !== "Polska"), probka = bez.filter((_, i) => i % 9 === 0), R = new Map<string, ReprezentacjaZ | null>();
  for (const k of [...zr, ...probka]) R.set(k, await reprezentacjaZ(k));
  let mecze = 0, zapas = 0, brBr = 0, brBrMozna = 0, sedz = 0, realne = 0;
  const graj = (a: string, b: string) => {
    const m = strojeMeczuZ({ r: R.get(a) ?? null, kraj: a }, { r: R.get(b) ?? null, kraj: b }, "A"); if (!m) { ok(false, `${a} – ${b}: brak strojów`); return; } mecze++;
    const K = (k: KompletGry): Kit => kitZKompletuGry(k);
    const st: StrojeMeczu = { dom: { pole: K(m.dom), br: K(m.brDom) }, gosc: { pole: K(m.gosc), br: K(m.brGosc) }, sedzia: SEDZIA[0], wyborDom: [0, 0], wyborGosc: [0, 0], kolizja: false, uwagi: [] }, s = zKompletemSedziow(st, "", 1, undefined, true);
    for (const [kto, br] of [[a, s.dom.br], [b, s.gosc.br]] as const) {
      ok(!zlewaSieBr(br, s.dom.pole) && !zlewaSieBr(br, s.gosc.pole), `${a} – ${b}: bramkarz (${kto}) ${br.baza} zlewa się z drużyną`);
      ok(!zlewaSie(s.sedzia, br), `${a} – ${b}: bramkarz (${kto}) ${br.baza} zlewa się z sędziami ${s.sedzia.baza}`); if (/zapasow/i.test(br.nazwa)) zapas++; }
    if (s.dom.br.baza !== st.dom.br.baza || s.gosc.br.baza !== st.gosc.br.baza) sedz++;
    realne += +(m.brDom.zrodlo === "realny") + +(m.brGosc.zrodlo === "realny");
    if (zlewaSieBr(s.gosc.br, s.dom.br)) { brBr++; // dopuszczone tylko, gdy żadna para kompletów obu bramkarzy nie daje różnicy
      const pole = [s.dom.pole, s.gosc.pole], wolne = (k: string) => bramkarzeZ(k, kompletyZ(R.get(k)!, "A"), "A").map(K).filter((x) => !pole.some((p) => zlewaSieBr(x, p)) && !zlewaSie(s.sedzia, x));
      if (wolne(a).some((x) => wolne(b).some((y) => !zlewaSieBr(y, x)))) { brBrMozna++; ok(false, `${a} – ${b}: bramkarze w podobnych strojach (${s.dom.br.baza}, ${s.gosc.br.baza}), choć da się tego uniknąć`); } }
  };
  for (const a of zr) for (const b of zr) if (a !== b) graj(a, b);
  for (const a of zr) for (const b of probka) { graj(a, b); graj(b, a); }
  ok(mecze >= zr.length * (zr.length - 1) + 2 * zr.length * probka.length, `meczów ${mecze}`);
  // mecze Polski idą inną drogą (strojeMeczuKadry): u siebie i na wyjeździe z każdą kadrą ze źródłem i z próbką
  await wczytajStrojeRywali(); let polska = 0;
  for (const r of [...zr, ...probka]) for (const uSiebie of [true, false]) { const w = kompletNaMecz("A" as never, r, uSiebie);
    const m = { dom: uSiebie ? "Polska" : r, gosc: uSiebie ? r : "Polska", kat: "A", stroje: { pl: w.pole.id, gk: w.bramkarz.id, rywal: w.rywalKomplet } } as unknown as MeczR, pusty = { pole: kitZKompletuGry({ nazwa: "", baza: "#000000", dodatek: "#000000", wzor: "jednolity", spodenki: "#000000", getry: "#000000" }) };
    const s = strojeMeczuKadry(m, { dom: { pole: pusty.pole, br: pusty.pole }, gosc: { pole: pusty.pole, br: pusty.pole }, sedzia: SEDZIA[0], wyborDom: [0, 0], wyborGosc: [0, 0], kolizja: false, uwagi: [] }); polska++;
    for (const br of [s.dom.br, s.gosc.br]) { ok(!zlewaSieBr(br, s.dom.pole) && !zlewaSieBr(br, s.gosc.pole), `Polska – ${r} (${uSiebie ? "dom" : "wyjazd"}): bramkarz ${br.baza} zlewa się z drużyną`); ok(!zlewaSie(s.sedzia, br), `Polska – ${r}: bramkarz ${br.baza} zlewa się z sędziami`); }
    ok(!zlewaSieBr(s.gosc.br, s.dom.br), `Polska – ${r} (${uSiebie ? "dom" : "wyjazd"}): bramkarze w podobnych strojach (${s.dom.br.baza}, ${s.gosc.br.baza})`); }
  const n = Object.values(BRAMKARSKIE_KADR).reduce((s, L) => s + L.length, 0);
  return `BRAMKARSKIE KADR: ${zr.length} kadr, ${n} kompletów ze źródła; ${mecze} meczów kadr i ${polska} Polski, prawdziwy strój bramkarza ${realne}×, zapasowa koszulka ${zapas}×, zmiana przez sędziów ${sedz}×, podobni bramkarze ${brBr}× (do uniknięcia ${brBrMozna})`;
}
