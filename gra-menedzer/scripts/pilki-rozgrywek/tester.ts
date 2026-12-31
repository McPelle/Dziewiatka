// Tester piłek rozgrywek (PL1, 2.2.0): każda liga, puchar i superpuchar 16 związków, rozgrywki centralne, UEFA, hala i plaża mają własną
// piłkę z marką gry i czystym herbem; jedna umowa związku; zmiana piłki sama po awansie, spadku i w pucharze; ta sama w obu trybach.
//   npx tsx scripts/pilki-rozgrywek/tester.ts
import { podpisDna } from "../../src/engine/pilkaRozgrywek/dna";
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze (zaślepki react-native)
import { SCIEZKI } from "../../src/data/sciezki";
import { ZPN } from "../../src/engine/zpn";
import { nowaGra } from "../../src/engine/swiat";
import { zpnLigi, tozsamoscLigi, tozsamoscPucharuOkregowego, tozsamoscPucharuPolski, tozsamoscPucharuZpn, tozsamoscSuperpucharu, tozsamoscUefa, type TozsamoscRozgrywek } from "../../src/engine/realizmMeczu/oprawaRozgrywek";
import { PILKI, pilkaRozgrywek, type PilkaMeczu } from "../../src/engine/pilkaRozgrywek";
import { maMalarza } from "../../src/engine/pilkaRozgrywek/malowanie";
import { MARKA } from "../../src/engine/generatorKorkow/marki";
import { kluczUmowy, pilkaDlaMeczu, pilkaDlaTozsamosci, pilkaFP, umowaPilki } from "../../src/engine/pilki";
import type { StanGry } from "../../src/engine/types";
import { spawnSync } from "node:child_process";

ustawZiarno(220);
let zle = 0, ok = 0; const spr = (w: boolean, t: string) => { if (w) ok++; else { zle++; if (zle < 60) console.log(`✗ ${t}`); } };
const wyglad = (p: PilkaMeczu) => `${p.wzor}|${p.barwy.baza}|${p.barwy.p1}|${p.barwy.p2}|${p.barwy.p3}`, herb = (p: PilkaMeczu) => JSON.stringify(p.herby ?? []);
const cechy = (p: PilkaMeczu) => `${wyglad(p)}|${p.dna ? podpisDna(p.dna) : "zdjęcie"}`; // wygląd z genami
const naZwiazek = new Map<string, { marki: Map<string, Set<string>>; p: Map<string, PilkaMeczu> }>(), rej = (kod: string) => { let x = naZwiazek.get(kod); if (!x) naZwiazek.set(kod, (x = { marki: new Map(), p: new Map() })); return x; };
const dobra = (n: string, p: PilkaMeczu, mian?: string, pod?: string) => {
  spr(p.oficjalna, `${n}: własna piłka rozgrywek (jest ${p.id})`); spr(!!MARKA[p.marka.id as keyof typeof MARKA], `${n}: marka z gry (${p.marka.id})`);
  spr((p.herby ?? []).length > 0, `${n}: znak na piłce`); spr(maMalarza(p.wzor), `${n}: wzór na poziomie piłek ze zdjęć (${p.wzor})`);
  if (mian) { const h = p.herby ?? []; spr(JSON.stringify(h[h.length - 1]) === JSON.stringify({ nazwa: mian }) && h.length === (pod ? 2 : 1), `${n}: herb podokręgu (${pod ?? "brak"}) i związku „${mian}” (jest ${herb(p)})`); spr(!p.napis, `${n}: bez napisu (${p.napis})`); }
};
// 1. LIGI wszystkich ścieżek
const ligi = new Map<string, number>(); for (const s of SCIEZKI) s.ligi.forEach((l, i) => { if (!ligi.has(l.nazwa)) ligi.set(l.nazwa, i + 1); });
for (const [n, poz] of ligi) {
  const kod = zpnLigi(n); // liga bez województwa w nazwie: związek z kontekstu ścieżki
  const zs = poz <= 4 ? [undefined] : kod ? Object.values(ZPN).filter((z) => z.kod === (typeof kod === "string" ? kod : (kod as { kod: string }).kod)) : Object.values(ZPN);
  spr(zs.length > 0, `${n}: związek rozpoznany`);
  for (const z of zs) { const t = tozsamoscLigi(n, poz, false, z), p = pilkaRozgrywek(t, { nazwa: "Gospodarz" }); dobra(n, p, z?.mian, /_pod_/.test(t.plikLogo ?? "") ? t.plikLogo : undefined); if (z) { const r = rej(z.kod); if (!r.marki.has(p.marka.id)) r.marki.set(p.marka.id, new Set()); r.marki.get(p.marka.id)!.add(`${poz}`); r.p.set(`liga:${p.id}`, p); } }
}
// 2. PUCHARY I SUPERPUCHARY związków oraz podokręgów
for (const z of Object.values(ZPN)) {
  const liga = [...rej(z.kod).p.values()];
  spr(liga.length > 0, `${z.mian}: ma ligi z piłką`);
  const pu = pilkaRozgrywek(tozsamoscPucharuZpn(z, "Półfinał"), {}), fi = pilkaRozgrywek(tozsamoscPucharuZpn(z, "Finał"), {}), po = pilkaRozgrywek(tozsamoscPucharuOkregowego(z, "Testowy"), {}), su = pilkaRozgrywek(tozsamoscSuperpucharu(z), {});
  for (const [n, p] of [["puchar", pu], ["finał pucharu", fi], ["puchar podokręgu", po], ["superpuchar", su]] as const) dobra(`${z.mian} — ${n}`, p, z.mian);
  spr(new Set([...liga, pu, su].map(wyglad)).size === new Set([...liga, pu, su].map((p) => p.id)).size, `${z.mian}: liga, puchar i superpuchar — różne piłki`);
  spr(wyglad(pu) !== wyglad(su) && liga.every((l) => wyglad(l) !== wyglad(pu) && wyglad(l) !== wyglad(su)), `${z.mian}: puchar i superpuchar inne niż liga`);
  spr(rej(z.kod).marki.size <= 2, `${z.mian}: najwyżej dwie umowy (IV–V liga, klasy niższe) — ${[...rej(z.kod).marki.keys()].join(", ")}`);
  spr(rej(z.kod).marki.has(pu.marka.id) && pu.marka.id === su.marka.id && po.marka.id === pu.marka.id, `${z.mian}: puchary z marką związku (${pu.marka.id}/${su.marka.id})`);
}
{ const w = Object.values(PILKI).filter((d) => d.id.startsWith("zpn:")); const m = new Map<string, string>(); for (const d of w) { const k = `${d.wzor}|${d.barwy.p1}|${d.barwy.p2}|${d.barwy.p3}`; spr(!m.has(k), `${d.id} i ${m.get(k)}: ta sama piłka`); m.set(k, d.id); } }
{ const g = (k: string, o: string) => (pilkaRozgrywek(tozsamoscPucharuOkregowego(Object.values(ZPN).find((z) => z.kod === k)!, o), {}).herby ?? []).length; spr(g("PKR", "Krosno") === 2, "podkarpacki podokręg Krosno: własny herb"); spr(g("LUB", "Krosno") === 1, "lubuskie Krosno: bez herbu podkarpackiego podokręgu"); }
// 3. CENTRALNE I UEFA
{ const c: [string, TozsamoscRozgrywek][] = [["STS PP", tozsamoscPucharuPolski("1/8")], ["STS PP finał", tozsamoscPucharuPolski("final")], ["Superpuchar", tozsamoscSuperpucharu()], ["LM", tozsamoscUefa("LM", "liga" as never)], ["LE", tozsamoscUefa("LE", "liga" as never)], ["LK", tozsamoscUefa("LK", "liga" as never)], ["Ekstraklasa", tozsamoscLigi("Ekstraklasa", 1)], ["1. liga", tozsamoscLigi("I liga", 2)]];
  const p = c.map(([n, t]) => { const q = pilkaRozgrywek(t, {}); dobra(n, q); return q; }); spr(new Set(p.map(wyglad)).size === p.length, "centralne i UEFA: każda piłka inna");
  const l = [2, 3, 4].map((i) => pilkaRozgrywek(tozsamoscLigi([...ligi].find(([, q]) => q === i)![0], i), {})); spr(new Set(l.map(wyglad)).size === 1, "1., 2. i 3. liga: ta sama piłka"); spr(new Set(l.map(herb)).size === 3, "1., 2. i 3. liga: każda ze swoim znakiem"); }
// 4. HALA (rozmiar 4) I PLAŻA (rozmiar 5)
{ const w = new Map<string, string>(); for (const [d, po, f] of [["futsal", 1, "liga"], ["futsal", 2, "liga"], ["futsal", 3, "liga"], ["futsal", 1, "puchar"], ["futsal", 1, "superpuchar"], ["plaza", 1, "liga"], ["plaza", 2, "liga"], ["plaza", 1, "final"], ["plaza", 1, "puchar"]] as const) { const p = pilkaFP({ dysc: d, poziom: po, nazwa: "x", klucz: "x", faza: f }), n = `${d} ${po} ${f}`; dobra(n, p); spr(p.rozmiar === (d === "futsal" ? 4 : 5), `${n}: rozmiar ${p.rozmiar}`); if (p.id !== "futsal:puchar") { spr(!w.has(wyglad(p)), `${n}: ta sama piłka co ${w.get(wyglad(p))}`); w.set(wyglad(p), n); } }
  for (const z of Object.values(ZPN)) { const p = pilkaFP({ dysc: "futsal", poziom: 4, nazwa: "x", klucz: `futsal|${z.woj}` }); dobra(`futsal ${z.woj}`, p, z.mian); spr(p.rozmiar === 4, `futsal ${z.woj}: rozmiar 4`); } }
// 5. AWANS, SPADEK, PUCHAR i oba tryby — na prawdziwym stanie gry
{ const s: StanGry = nowaGra("Tester Piłek", SCIEZKI[0]), k = s.kluby[s.mojKlub] ?? Object.values(s.kluby).find((x) => x.poziom === s.ligi.length)!; const gra = (st: StanGry, poziom: number, puchar?: string) => pilkaDlaMeczu(st, { dom: { klubId: k.id }, gosc: { klubId: k.id }, poziom, puchar: puchar ? { nazwa: puchar } : undefined } as never);
  const start = k.poziom, idxStart = start - 1, przenies = (na: number) => { const z = k.poziom - 1; s.ligi[z].kluby = s.ligi[z].kluby.filter((x) => x !== k.id); s.ligi[na - 1].kluby.push(k.id); k.poziom = na; };
  const seria: string[] = []; for (let p = s.ligi.length; p >= 1; p--) { przenies(p); const b = gra(s, p), spodz = tozsamoscLigi(s.ligi[p - 1].nazwa, p, false, Object.values(ZPN).find((z) => z.mian === (b.herby?.slice(-1)[0] as { nazwa?: string } | undefined)?.nazwa)); spr(b.id === pilkaRozgrywek(spodz, { nazwa: k.nazwa }).id, `awans na poziom ${p}: piłka ligi „${s.ligi[p - 1].nazwa}” (${b.id})`); seria.push(`${b.id}|${herb(b)}`); }
  spr(new Set(seria).size >= 5, `awanse od najniższej klasy do Ekstraklasy zmieniają piłkę (${new Set(seria).size} różnych)`);
  const wDol: string[] = []; for (let p = 1; p <= s.ligi.length; p++) { przenies(p); const b = gra(s, p); wDol.unshift(`${b.id}|${herb(b)}`); } spr(JSON.stringify(wDol) === JSON.stringify(seria), "spadki: te same piłki w odwrotnej kolejności");
  przenies(start); const l0 = gra(s, start), pp = gra(s, start, "STS Puchar Polski — 1/16 finału"); spr(l0.id !== pp.id, `puchar w tygodniu ligowym: inna piłka (${l0.id} / ${pp.id})`); spr(gra(s, start).id === l0.id, "po pucharze wraca piłka ligi");
  spr(JSON.stringify(gra({ ...s, tryb: "zawodnik" } as never, start)) === JSON.stringify(gra({ ...s, tryb: "menedzer" } as never, start)), "ta sama piłka w obu trybach"); void idxStart; }
// 6. UMOWY: 80 sezonów — jedna marka organizatora naraz, przez umowę ta sama marka, a piłka co sezon nowa (PL7), po końcu przedłużenie albo nowa marka
{ const s: StanGry = nowaGra("Tester Piłek", SCIEZKI[0]), t0 = s.sezon; let zmian = 0, przedl = 0;
  const z3 = Object.values(ZPN), poprz = new Map<string, { m: string; w: string; nr: string }>();
  for (let r = 2026; r < 2106; r++) { s.sezon = r;
    for (const z of z3) { const lg = [...ligi].filter(([n, q]) => q > 4 && zpnLigi(n)?.kod === z.kod).map(([n, q]) => pilkaDlaTozsamosci(s, tozsamoscLigi(n, q, false, z))), pu = pilkaDlaTozsamosci(s, tozsamoscPucharuZpn(z, "Półfinał")), su = pilkaDlaTozsamosci(s, tozsamoscSuperpucharu(z)), po = pilkaDlaTozsamosci(s, tozsamoscPucharuOkregowego(z, "x")), fu = pilkaFP({ dysc: "futsal", poziom: 4, nazwa: "x", klucz: `futsal|${z.woj}`, sezon: r });
      const nizsze = z.kod === "MAZ" ? 2 : 1; const mm = new Set([...lg, pu, su, po, fu].map((p) => p.marka.id)); spr(mm.size <= nizsze, `${r} ${z.kod}: marki ${[...mm].join(", ")}`);
      spr(wyglad(pu) !== wyglad(su) && lg.every((l) => wyglad(l) !== wyglad(pu) && wyglad(l) !== wyglad(su)), `${r} ${z.kod}: liga, puchar i superpuchar różne`); spr([...lg, pu, su].every((p) => !p.napis && (p.herby ?? []).length > 0 && maMalarza(p.wzor)), `${r} ${z.kod}: herb, bez napisu, bogaty wzór`);
      const q = poprz.get(z.kod), u = umowaPilki(kluczUmowy(pu.id, z.kod)!, PILKI[`zpn:${z.kod}:puchar`].producent, r), nr = `${u.nr}`; spr(u.od <= r && r <= u.do && u.do - u.od <= 3, `${r} ${z.kod}: umowa ${u.od}–${u.do}`);
      if (q) { spr(q.w !== cechy(pu), `${r} ${z.kod}: ta sama piłka co sezon wcześniej`); if (q.nr === nr) spr(q.m === pu.marka.id, `${r} ${z.kod}: marka zmieniła się w trakcie umowy`); else { if (q.m === pu.marka.id) przedl++; else zmian++; } } poprz.set(z.kod, { m: pu.marka.id, w: cechy(pu), nr }); }
    const c = [2, 3, 4].map((i) => pilkaDlaTozsamosci(s, tozsamoscLigi([...ligi].find(([, q]) => q === i)![0], i))); spr(new Set(c.map((p) => p.marka.id)).size === 1, `${r}: 1.–3. liga — jedna umowa`); spr(new Set(c.map(cechy)).size === (r <= 2026 ? 1 : 3), `${r}: 1.–3. liga — ${r <= 2026 ? "prawdziwa wspólna piłka" : "każda liga ma własną piłkę"}`);
    { const pp = pilkaDlaTozsamosci(s, tozsamoscPucharuPolski("1/8")), pf = pilkaDlaTozsamosci(s, tozsamoscPucharuPolski("final")), sp = pilkaDlaTozsamosci(s, tozsamoscSuperpucharu()), ek = pilkaDlaTozsamosci(s, tozsamoscLigi("Ekstraklasa", 1)); spr(pp.marka.id === sp.marka.id && pf.marka.id === pp.marka.id, `${r}: Puchar i Superpuchar Polski — jedna umowa (${pp.marka.id}/${pf.marka.id}/${sp.marka.id})`); spr(pp.marka.id !== ek.marka.id && pp.marka.id !== c[0].marka.id, `${r}: Puchar Polski — inna marka niż ligi (${pp.marka.id})`);
      const [lm, le, lk] = (["LM", "LE", "LK"] as const).map((u) => pilkaDlaTozsamosci(s, tozsamoscUefa(u, "ligowa")).marka.id); spr(le === lk && lm !== le, `${r}: LM osobno, LE i LK razem (${lm}/${le}/${lk})`); }
    const h = ([["futsal", 2, "liga"], ["futsal", 3, "liga"], ["futsal", 1, "puchar"], ["futsal", 1, "superpuchar"]] as const).map(([d, p, f]) => pilkaFP({ dysc: d, poziom: p, nazwa: "x", klucz: "x", faza: f, sezon: r }).marka.id); spr(new Set(h).size === 1, `${r}: hala PZPN — jedna marka`); if (r < 2030) spr(h[0] === "mirello", `${r}: hala PZPN — umowa do 2030`);
    const b = ([["plaza", 1, "liga"], ["plaza", 2, "liga"], ["plaza", 1, "puchar"], ["plaza", 1, "final"]] as const).map(([d, p, f]) => pilkaFP({ dysc: d, poziom: p, nazwa: "x", klucz: "x", faza: f, sezon: r }).marka.id); spr(new Set(b).size === 1, `${r}: plaża — jedna marka`); }
  spr(zmian > 40 && przedl > 40, `przetargi: ${zmian} zmian marki, ${przedl} przedłużeń`); console.log(`  80 sezonów × 16 związków: ${zmian} zmian marki, ${przedl} przedłużeń`); s.sezon = t0; }
spr(spawnSync("node", ["scripts/pilki-rozgrywek/buduj_worker.mjs", "--sprawdz"], { encoding: "utf8" }).status === 0, "wątek roboczy piłki 4K nieaktualny — node scripts/pilki-rozgrywek/buduj_worker.mjs"); // PL8
console.log(zle ? `✗ błędów: ${zle}, dobrych: ${ok}` : `✓ piłki rozgrywek: ${ok} sprawdzeń, lig ${ligi.size}, błędy: 0`); process.exit(zle ? 1 : 0);
